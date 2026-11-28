// Save the Flock — the rules and state, with no drawing and no browser
// in it. step() advances one fixed step and returns what happened as bit
// flags plus a list of sound names, so the caller can react without the
// world knowing about screens or sound. Nothing here allocates after
// createWorld returns, and nothing reads the clock: the seed drives it.
import {
  FIELD, HEARTS, PLAYER, RUN, SCORE, SPAWN, TOTAL_METRES, ZONES, COMBO,
} from './config.js';
import { createPlayer } from './player.js';
import { createFlock } from './flock.js';
import { createFarmer } from './farmer.js';
import { createHazards, hazardBox, overlaps, clearsHazard, HAZARD_DEFS } from './hazards.js';

export const EVENT_HIT = 1;
export const EVENT_RESCUE = 2;
export const EVENT_CORN = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_CAUGHT = 16;
export const EVENT_DODGE = 32;
export const EVENT_FEATHER = 64;
export const EVENT_PIE = 128;
export const EVENT_GRAB = 256;
export const EVENT_LUNGE = 512;
export const EVENT_MUD = 1024;

export function createWorld(random) {
  const player = createPlayer();
  const flock = createFlock();
  const farmer = createFarmer();
  const hazards = createHazards(random);
  const pens = [];
  const pickups = [];
  const state = {
    distance: 0, // metres run
    scroll: 0, // total px scrolled
    score: 0,
    combo: 0,
    bestCombo: 0,
    hearts: HEARTS,
    shield: false,
    escaped: false,
    caught: false,
    reason: '',
    elapsed: 0,
    zoneIndex: 0,
    spawnTimer: 1.1,
    nextPenAt: SPAWN.firstPenAt,
    onMud: false,
    rescued: 0,
    dodges: 0,
    cornEaten: 0,
    speed: RUN.baseSpeed,
    flash: 0, // red hurt flash, 1 -> 0
    banner: '', // floating "RESCUED!" text, set by events
    bannerT: 0,
  };

  function zoneIndexFor(distance) {
    if (distance < 1000) return 0;
    if (distance < 2000) return 1;
    return 2;
  }

  function zone() {
    return ZONES[state.zoneIndex];
  }

  function mult() {
    return 1 + Math.min(state.combo, COMBO.cap) * COMBO.step;
  }

  function reset() {
    player.reset();
    flock.reset();
    farmer.reset();
    hazards.reset();
    pens.length = 0;
    pickups.length = 0;
    state.distance = 0;
    state.scroll = 0;
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.hearts = HEARTS;
    state.shield = false;
    state.escaped = false;
    state.caught = false;
    state.reason = '';
    state.elapsed = 0;
    state.zoneIndex = 0;
    state.spawnTimer = 1.1;
    state.nextPenAt = SPAWN.firstPenAt;
    state.onMud = false;
    state.rescued = 0;
    state.dodges = 0;
    state.cornEaten = 0;
    state.speed = RUN.baseSpeed;
    state.flash = 0;
    state.banner = '';
    state.bannerT = 0;
  }

  function addFollower(silent) {
    const ok = flock.add(state.distance, random());
    if (!ok) return false;
    state.rescued += 1;
    state.combo += COMBO.perRescue;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    state.score += Math.round(SCORE.rescue * mult());
    state.banner = silent ? '' : 'RESCUED! +1 TO THE FLOCK';
    state.bannerT = 1.6;
    return true;
  }

  function spawnPickup(x) {
    const roll = random();
    let kind = 'corn';
    if (roll < SPAWN.pieChance) kind = 'pie';
    else if (roll < SPAWN.pieChance + SPAWN.featherChance) kind = 'feather';
    const air = random() < 0.4;
    pickups.push({
      kind,
      x,
      y: air ? FIELD.groundY - 190 : FIELD.groundY - 52,
      bob: random() * Math.PI * 2,
      taken: false,
    });
  }

  function spawnPen(x) {
    pens.push({ x, rescued: false, passed: false, wobble: random() * Math.PI * 2 });
  }

  function hurt(events, sounds) {
    // A hit costs a follower while the flock lasts; only a lone turkey
    // loses a heart. A feather shield absorbs the whole hit instead.
    state.combo = 0;
    state.flash = 1;
    if (state.shield) {
      state.shield = false;
      sounds.push('feather');
      return events;
    }
    if (flock.count() > 0) {
      const lost = flock.loseLast();
      if (lost) farmer.onGrab(lost);
      sounds.push('hit');
      return events | EVENT_HIT | EVENT_GRAB;
    }
    state.hearts -= 1;
    sounds.push('hit');
    if (state.hearts <= 0) {
      state.caught = true;
      state.reason = 'caught';
      return events | EVENT_HIT | EVENT_CAUGHT;
    }
    return events | EVENT_HIT;
  }

  function step(dt, input, harmless) {
    let events = 0;
    const sounds = [];
    state.elapsed += dt;
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2);
    if (state.bannerT > 0) state.bannerT -= dt;

    // Player actions.
    let jumped = null;
    if (input.jump) jumped = player.jump();
    if (jumped === 'jump') sounds.push('jump');
    else if (jumped === 'double') sounds.push('doubleJump');
    if (input.slide || input.slideHeld) {
      if (player.slide()) sounds.push('slide');
    }
    if (input.dash) {
      if (player.dash()) sounds.push('dash');
    }

    const steer = input.steer || 0;
    const stepSound = player.step(dt, steer, state.onMud);
    if (stepSound === 'step' && !harmless) sounds.push('step');

    // Scroll speed from steering, dash and mud.
    const speedMult = player.speedMult(steer, state.onMud);
    const scroll = RUN.baseSpeed * speedMult * dt;
    state.speed = RUN.baseSpeed * speedMult;
    state.scroll += scroll;
    const metres = scroll / 18;
    if (!harmless) {
      state.distance += metres;
      state.score += metres * (SCORE.perMetre + flock.count() * SCORE.perFollowerMetre) * mult();
    }
    state.zoneIndex = zoneIndexFor(state.distance);

    // Followers trail the leader.
    flock.step(dt, player.p.x, player.p.y + PLAYER.height - 62, state.speed);

    // Spawning.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const interval = Math.max(
        SPAWN.minInterval,
        SPAWN.baseInterval - state.zoneIndex * SPAWN.intervalPerZone,
      );
      state.spawnTimer = interval * (0.75 + random() * 0.5);
      if (random() < SPAWN.cornChance) spawnPickup(1350);
      else hazards.spawn(state.zoneIndex, 1350);
    }
    if (!harmless && state.distance >= state.nextPenAt) {
      spawnPen(1400);
      state.nextPenAt += SPAWN.penEveryMetres;
    }

    // Move pens and pickups with the world.
    for (let i = pens.length - 1; i >= 0; i -= 1) {
      const pen = pens[i];
      pen.x -= scroll;
      pen.wobble += dt * 3;
      if (pen.x + 120 < -80) { pens.splice(i, 1); continue; }
      if (!pen.rescued && !harmless) {
        const near = pen.x < player.p.x + 260 && pen.x + 110 > player.p.x - 60;
        if (input.rescue && near) {
          pen.rescued = true;
          if (addFollower()) { events |= EVENT_RESCUE; sounds.push('gobble'); }
        } else if (pen.x + 110 < player.p.x + 10) {
          // Ran past the pen: the door swings open on its own.
          pen.rescued = true;
          pen.passed = true;
          if (addFollower()) { events |= EVENT_RESCUE; sounds.push('gobble'); }
        }
      }
    }
    for (let i = pickups.length - 1; i >= 0; i -= 1) {
      const pk = pickups[i];
      pk.x -= scroll;
      pk.bob += dt * 4;
      if (pk.x < -60) { pickups.splice(i, 1); continue; }
      if (harmless || pk.taken) continue;
      const box = player.hitBox();
      const pb = { x: pk.x - 18, y: pk.y - 18 + Math.sin(pk.bob) * 3, width: 36, height: 36 };
      if (!overlaps(box, pb)) continue;
      pk.taken = true;
      if (pk.kind === 'corn') {
        state.cornEaten += 1;
        state.score += Math.round(SCORE.corn * mult());
        events |= EVENT_CORN;
        sounds.push('corn');
      } else if (pk.kind === 'feather') {
        state.shield = true;
        events |= EVENT_FEATHER;
        sounds.push('feather');
      } else {
        state.hearts = Math.min(HEARTS, state.hearts + 1);
        events |= EVENT_PIE;
        sounds.push('pie');
      }
      pickups.splice(i, 1);
    }

    // Hazards move, bite and get dodged.
    hazards.step(dt, scroll);
    const box = player.hitBox();
    let cleanDodge = false;
    let stumbled = false;
    let inMud = false;
    for (const h of hazards.list) {
      const def = HAZARD_DEFS[h.kind];
      if (h.kind === 'mud') {
        const mb = hazardBox(h);
        if (box.y + box.height >= FIELD.groundY - 12 && box.x + box.width > mb.x && box.x < mb.x + mb.width) {
          inMud = true;
          if (!h.mudDone && player.p.onGround) {
            h.mudDone = true;
            farmer.mudSlow();
            events |= EVENT_MUD;
          }
        }
        continue;
      }
      if (!h.passed && h.x + h.w < player.p.x) {
        h.passed = true;
        if (!h.hitDone && !harmless) {
          cleanDodge = true;
          state.combo += COMBO.perDodge;
          if (state.combo > state.bestCombo) state.bestCombo = state.combo;
          state.dodges += 1;
          state.score += Math.round(SCORE.dodge * mult());
          events |= EVENT_DODGE;
        }
      }
      if (harmless || h.hitDone || player.p.invulnerable > 0) continue;
      if (!hazards.isDangerous(h)) continue;
      if (!overlaps(box, hazardBox(h))) continue;
      if (clearsHazard(h, box, player.p)) continue;
      h.hitDone = true;
      stumbled = true;
      events = hurt(events, sounds);
      player.p.invulnerable = PLAYER.invulnerable;
      if (state.caught) break;
    }
    state.onMud = inMud;

    // Bram's chase resolves after the hazards: a lunge, a grab, or a catch.
    const farmerEvent = farmer.step(dt, cleanDodge, stumbled, player.p.x);
    if (farmerEvent === 'lunge') {
      events |= EVENT_LUNGE;
      sounds.push('sting');
    } else if (farmerEvent === 'grab') {
      if (flock.count() > 0) {
        const lost = flock.loseLast();
        if (lost) farmer.onGrab(lost);
        state.combo = 0;
        events |= EVENT_GRAB;
        sounds.push('grab');
      } else if (!harmless) {
        state.caught = true;
        state.reason = 'caught';
        events |= EVENT_CAUGHT;
        sounds.push('grab');
      }
    }
    player.p.facingPanic = farmer.urgency() > 0.55 || farmer.isLunging();

    // Escape: the kitchen window, then the dawn woods.
    if (!harmless && !state.escaped && !state.caught && state.distance >= TOTAL_METRES) {
      state.escaped = true;
      state.score += SCORE.escapeBonus;
      events |= EVENT_ESCAPED;
      sounds.push('win');
    }
    if (state.caught && !sounds.includes('lose')) sounds.push('lose');

    return { events, sounds };
  }

  reset();
  return {
    state, player, flock, farmer, hazards, pens, pickups,
    reset, step, zone, mult, addFollower,
  };
}

