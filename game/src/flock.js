// The rescued flock: a snake-style follower line behind Gobble. Each
// follower springs toward the spot the turkey (or the follower ahead of
// it) occupied a moment ago, so the line wobbles and stretches like a
// real conga line of panicked turkeys.
import { FIELD, MAX_FOLLOWERS } from './config.js';

export function createFlock() {
  // Followers are plain objects: {x, y, tx, ty, bob, hue, rescuedAt}.
  const list = [];

  function reset() {
    list.length = 0;
  }

  function count() {
    return list.length;
  }

  function add(distance, seed) {
    if (list.length >= MAX_FOLLOWERS) return false;
    const last = list[list.length - 1];
    const anchorX = last ? last.x : 300;
    const anchorY = last ? last.y : FIELD.groundY - 62;
    list.push({
      x: anchorX - 68,
      y: anchorY,
      tx: anchorX - 68,
      ty: anchorY,
      bob: seed * Math.PI * 2,
      hue: seed,
      rescuedAt: distance,
      pop: 1, // spawn pop animation, 1 -> 0
    });
    return true;
  }

  // The last follower is the one Bram grabs.
  function loseLast() {
    return list.pop() || null;
  }

  function step(dt, leaderX, leaderY, speed) {
    let aheadX = leaderX;
    let aheadY = leaderY;
    for (let i = 0; i < list.length; i += 1) {
      const f = list[i];
      // Target: 68 px behind and slightly below the one ahead, with a
      // gentle vertical bob so the line feels alive.
      f.tx = aheadX - 68;
      f.ty = aheadY + Math.sin(f.bob) * 4;
      const k = Math.min(1, dt * (5 + i * 0.4));
      f.x += (f.tx - f.x) * k;
      f.y += (f.ty - f.y) * k;
      f.bob += dt * (6 + speed * 0.004);
      if (f.pop > 0) f.pop = Math.max(0, f.pop - dt * 2.5);
      aheadX = f.x;
      aheadY = f.y;
    }
  }

  // Where the tail end of the line is, for the farmer's grab target.
  function tailPos() {
    const f = list[list.length - 1];
    if (!f) return null;
    return { x: f.x, y: f.y };
  }

  return { list, reset, count, add, loseLast, step, tailPos };
}
