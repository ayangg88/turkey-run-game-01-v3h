// The screenshot scenes behind ?shot=title|play-farmyard|play-kitchen|
// escaped. Each one plays the real rules forward from a fresh world for
// a fixed number of steps, steered by a simple autopilot (jump the
// jump-hazards, slide the slide-hazards, dash when Bram gets close), so
// the frame is what a real game looks like and the same seed always
// gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { HAZARD_DEFS, hazardBox } from './hazards.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './screens.js';

const TITLE_SECONDS = 4;
const FARM_SECONDS = 15;
const KITCHEN_SECONDS = 7;

function autopilot(world) {
  const p = world.player.p;
  const box = world.player.hitBox();
  let nearest = null;
  let nearestX = Infinity;
  for (const h of world.hazards.list) {
    if (h.kind === 'mud') continue;
    if (h.x > box.x - 40 && h.x < nearestX) {
      nearestX = h.x;
      nearest = h;
    }
  }
  const input = { steer: 0, jump: false, slide: false, slideHeld: false, dash: false, rescue: false };
  if (!nearest) return input;
  const dist = nearest.x - box.x;
  const def = HAZARD_DEFS[nearest.kind];
  if (def.clear === 'jump' || def.clear === 'either') {
    if (dist < 250 && p.onGround) input.jump = true;
    if (dist < 120 && !p.onGround && p.jumps < 2) input.jump = true;
  }
  if (def.clear === 'slide' && dist < 230) {
    input.slide = true;
    input.slideHeld = true;
  }
  if (world.farmer.f.gap < 20 && world.player.p.sprint > 45) input.dash = true;
  // Free a pen when one is close ahead.
  for (const pen of world.pens) {
    if (!pen.rescued && pen.x < p.x + 240 && pen.x > p.x - 40) input.rescue = true;
  }
  return input;
}

function runFor(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const result = world.step(STEP, autopilot(world), false);
    if (result.events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
}

// Steer the title backdrop: Gobble idles at the fence while the flock
// parades behind him, so the title frame is never empty.
export function titleBackdrop(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, { steer: 0 }, true);
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'play-farmyard') {
    runFor(world, FARM_SECONDS);
    // A long follower line and a pen about to be freed, right in frame.
    while (world.flock.count() < 5) world.addFollower(true);
    world.pens.push({ x: 980, rescued: false, passed: false, wobble: 0 });
    world.pickups.push({ kind: 'corn', x: 760, y: FIELD.groundY - 52, bob: 0, taken: false });
    world.pickups.push({ kind: 'corn', x: 820, y: FIELD.groundY - 52, bob: 1, taken: false });
    world.state.score = Math.max(world.state.score, 5004);
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score), bestDist: Math.floor(world.state.distance) };
  }
  if (name === 'play-kitchen') {
    world.state.distance = 2280;
    world.state.nextPenAt = 2600;
    runFor(world, KITCHEN_SECONDS);
    while (world.flock.count() < 4) world.addFollower(true);
    // Oven bursting, knife swinging, Bram mid-lunge grabbing the tail.
    world.hazards.spawn(2, 900);
    const oven = world.hazards.list[world.hazards.list.length - 1];
    oven.kind = 'oven';
    oven.w = 96; oven.h = 120; oven.y = FIELD.groundY - 120;
    oven.active = true; oven.t = 0.2;
    world.hazards.spawn(2, 1000);
    const knife = world.hazards.list[world.hazards.list.length - 1];
    knife.kind = 'knife';
    knife.w = 30; knife.h = 150; knife.y = 40; knife.phase = 1.2;
    world.farmer.f.gap = 9;
    world.farmer.f.state = 'lunge';
    world.farmer.f.x = world.player.p.x - 120;
    world.state.score = Math.max(world.state.score, 12840);
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score), bestDist: Math.floor(world.state.distance) };
  }
  if (name === 'escaped') {
    runFor(world, 6);
    while (world.flock.count() < 6) world.addFollower(true);
    world.state.distance = 3000;
    world.state.escaped = true;
    world.state.score = 28460;
    world.state.bestCombo = 12;
    world.state.dodges = 87;
    world.state.cornEaten = 24;
    world.state.rescued = 6;
    return { screen: SCREEN_ESCAPED, best: 28460, bestDist: 3000 };
  }
  if (name === 'caught') {
    runFor(world, 20);
    world.state.caught = true;
    return { screen: SCREEN_CAUGHT, best: Math.floor(world.state.score), bestDist: Math.floor(world.state.distance) };
  }
  // Default: the title over a live farmyard backdrop.
  for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
    world.step(STEP, { steer: 0 }, true);
  }
  while (world.flock.count() < 3) world.addFollower(true);
  return { screen: SCREEN_TITLE, best: 12400, bestDist: 1840 };
}
