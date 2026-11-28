// Hazards: fences and hay bales (jump), hay carts and low beams (slide),
// rolling pumpkins (jump or slide), mud patches (slow, no hit), swinging
// carving knives, oven doors bursting fire and boiling pots with steam
// jets (all timed — jump the burst). Every hazard is telegraphed: a
// flash, a label and a visible wind-up before it can hurt.
import { FIELD } from './config.js';
import { weighted } from './random.js';

// kind: what clears it — 'jump', 'slide' or 'either'. 'mud' only slows.
export const HAZARD_DEFS = {
  fence: { w: 46, h: 72, clear: 'jump', label: 'JUMP!' },
  bale: { w: 74, h: 66, clear: 'jump', label: 'JUMP!' },
  cart: { w: 116, h: 60, clear: 'slide', label: 'SLIDE!' },
  beam: { w: 96, h: 40, clear: 'slide', label: 'SLIDE!' },
  pumpkin: { w: 56, h: 56, clear: 'either', label: 'JUMP!' },
  mud: { w: 170, h: 14, clear: 'mud', label: 'MUD!' },
  knife: { w: 30, h: 150, clear: 'jump', label: 'KNIFE!' },
  oven: { w: 96, h: 120, clear: 'jump', label: 'OVEN!' },
  steam: { w: 84, h: 150, clear: 'jump', label: 'STEAM!' },
};

const ZONE_TABLES = [
  // farmyard
  [[3, 'fence'], [3, 'bale'], [2, 'cart'], [2, 'pumpkin'], [2, 'mud']],
  // barn
  [[2, 'fence'], [2, 'bale'], [3, 'cart'], [3, 'beam'], [2, 'pumpkin'], [1, 'mud']],
  // kitchen
  [[2, 'cart'], [3, 'beam'], [3, 'knife'], [3, 'oven'], [3, 'steam'], [1, 'pumpkin']],
];

export function createHazards(random) {
  const list = [];

  function reset() {
    list.length = 0;
  }

  function spawn(zoneIndex, x) {
    const table = ZONE_TABLES[Math.min(zoneIndex, 2)];
    const kind = weighted(random, table);
    const def = HAZARD_DEFS[kind];
    const h = {
      kind,
      x,
      w: def.w,
      h: def.h,
      y: FIELD.groundY - def.h,
      phase: random() * Math.PI * 2,
      t: 0,
      passed: false,
      hitDone: false,
      // Timed hazards run their own cycle; others are always "on".
      cycle: kind === 'oven' ? 2.4 : kind === 'steam' ? 2.2 : kind === 'knife' ? 1.8 : 0,
      active: kind === 'oven' || kind === 'steam' ? false : true,
      spin: 0,
    };
    if (kind === 'mud') h.y = FIELD.groundY - 6;
    if (kind === 'beam') h.y = FIELD.groundY - 96; // bar hangs low; slide under it
    if (kind === 'knife') h.y = 40; // hangs from above, blade swings down
    list.push(h);
    return h;
  }

  // A timed hazard is dangerous only in its active window.
  function isDangerous(h) {
    if (h.kind === 'oven') return h.active;
    if (h.kind === 'steam') return h.active;
    if (h.kind === 'knife') return Math.abs(Math.sin(h.phase)) > 0.45;
    return true;
  }

  function step(dt, scroll) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const h = list[i];
      h.x -= scroll;
      h.t += dt;
      h.spin += dt * (h.kind === 'pumpkin' ? 9 : 0);
      if (h.kind === 'knife') h.phase += dt * 2.6;
      if (h.kind === 'oven') {
        const c = h.t % h.cycle;
        const was = h.active;
        h.active = c < 0.9;
        if (h.active && !was) h.burst = true;
      }
      if (h.kind === 'steam') {
        const c = h.t % h.cycle;
        h.active = c < 1.0;
      }
      if (h.x + h.w < -80) list.splice(i, 1);
    }
  }

  return { list, reset, spawn, step, isDangerous };
}

// Does the player's box overlap this hazard's dangerous part?
export function hazardBox(h) {
  if (h.kind === 'beam') return { x: h.x + 4, y: h.y, width: h.w - 8, height: h.h };
  // A hay cart is a bed on wheels: the bed hangs low, a sliding turkey
  // ducks under it, a standing one clips it.
  if (h.kind === 'cart') return { x: h.x + 4, y: FIELD.groundY - 62, width: h.w - 8, height: 20 };
  if (h.kind === 'knife') {
    // The blade tip sweeps down as the pendulum swings.
    const swing = Math.sin(h.phase) * 70;
    return { x: h.x + swing, y: h.y + 60, width: 26, height: 120 };
  }
  if (h.kind === 'oven') return { x: h.x + 6, y: FIELD.groundY - 132, width: h.w - 12, height: 132 };
  if (h.kind === 'steam') return { x: h.x + 14, y: FIELD.groundY - 150, width: h.w - 28, height: 150 };
  if (h.kind === 'mud') return { x: h.x, y: FIELD.groundY - 10, width: h.w, height: 10 };
  return { x: h.x + 4, y: h.y, width: h.w - 8, height: h.h };
}

// Would this player clear the hazard right now? A jump clears 'jump'
// hazards when the player's feet are above the hazard's top; a slide
// clears 'slide' hazards; 'either' takes both. Timed hazards only bite
// in their active window.
export function clearsHazard(h, box, player) {
  const def = HAZARD_DEFS[h.kind];
  if (def.clear === 'mud') return true;
  const feet = box.y + box.height;
  const top = hazardBox(h).y;
  if (def.clear === 'jump' || def.clear === 'either') {
    if (!player.onGround && feet < top + 14) return true;
  }
  if (def.clear === 'slide' || def.clear === 'either') {
    if (player.sliding > 0) return true;
  }
  return false;
}

export function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}
