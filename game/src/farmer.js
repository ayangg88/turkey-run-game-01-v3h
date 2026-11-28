// Farmer Bram: the gap meter, the chase, the lunge and the grab.
// Gap runs 0..100. Stumbles close it, clean dodges open it. When it hits
// the lunge line Bram sprints forward; if he reaches the line he snatches
// the last follower — or, with no followers left, the run is over.
import { FARMER, FIELD } from './config.js';

export function createFarmer() {
  const f = {
    gap: FARMER.startGap,
    state: 'chase', // 'chase' | 'lunge' | 'retreat'
    lungeT: 0,
    x: -160,
    y: FIELD.groundY - 96,
    bob: 0,
    grabbed: null, // the follower he is carrying, if any
    flash: 0,
  };

  function reset() {
    f.gap = FARMER.startGap;
    f.state = 'chase';
    f.lungeT = 0;
    f.x = -160;
    f.grabbed = null;
    f.flash = 0;
  }

  // Where Bram stands on screen: gap 100 puts him off the left edge,
  // gap 0 puts his net right behind the turkey.
  function chaseX() {
    return 300 - 60 - (f.gap / 100) * 420;
  }

  // Returns 'lunge' the moment a lunge begins, so the caller can sting.
  function step(dt, cleanDodge, stumbled, playerX) {
    if (f.flash > 0) f.flash -= dt;
    if (f.state === 'chase') {
      f.gap -= FARMER.drift * dt;
      if (cleanDodge) f.gap += FARMER.dodgeGain;
      if (stumbled) f.gap -= FARMER.hitCost;
      if (f.gap > 100) f.gap = 100;
      if (f.gap <= FARMER.lungeAt) {
        f.state = 'lunge';
        f.lungeT = 0;
        return 'lunge';
      }
      f.x += (chaseX() - f.x) * Math.min(1, dt * 2.2);
    } else if (f.state === 'lunge') {
      f.lungeT += dt;
      // Bram sprints from wherever he was to just behind the turkey.
      const target = playerX - 78;
      f.x += (target - f.x) * Math.min(1, dt * 9);
      if (f.lungeT > 0.55) {
        f.state = 'retreat';
        f.lungeT = 0;
        return 'grab';
      }
    } else {
      // Retreat: he jogs back off-screen with his prize, gap reopening.
      f.gap += 55 * dt;
      f.x += (chaseX() - f.x) * Math.min(1, dt * 2.5);
      if (f.gap >= FARMER.resetGap) {
        f.state = 'chase';
        f.grabbed = null;
      }
    }
    f.bob += dt * (f.state === 'lunge' ? 22 : 9);
    return null;
  }

  function mudSlow() {
    f.gap -= FARMER.mudCost;
    if (f.gap < 0) f.gap = 0;
  }

  function onGrab(follower) {
    f.grabbed = follower;
    f.flash = 0.4;
  }

  // 0..1 urgency for the HUD and Gobble's panicked face.
  function urgency() {
    return Math.max(0, Math.min(1, 1 - f.gap / 55));
  }

  function isLunging() {
    return f.state === 'lunge';
  }

  return { f, reset, step, mudSlow, onGrab, chaseX, urgency, isLunging };
}
