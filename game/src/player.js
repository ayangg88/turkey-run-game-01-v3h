// Gobble the turkey: position, vertical physics, slide, dash and the
// sprint meter. The world scrolls past; the player mostly stays near
// baseX and nudges left/right to change speed.
import { FIELD, PLAYER, RUN } from './config.js';

export function createPlayer() {
  const p = {
    x: PLAYER.baseX,
    y: FIELD.groundY - PLAYER.height,
    vy: 0,
    width: PLAYER.width,
    height: PLAYER.height,
    onGround: true,
    jumps: 0, // jumps used since leaving the ground (max 2)
    sliding: 0, // seconds of slide left
    slideCooldown: 0,
    dashing: 0,
    dashCooldown: 0,
    sprint: RUN.sprintMax,
    invulnerable: 0,
    squash: 0, // squash-and-stretch timer, 1 = just landed
    stepTimer: 0,
    facingPanic: false,
  };

  function reset() {
    p.x = PLAYER.baseX;
    p.y = FIELD.groundY - PLAYER.height;
    p.vy = 0;
    p.onGround = true;
    p.jumps = 0;
    p.sliding = 0;
    p.slideCooldown = 0;
    p.dashing = 0;
    p.dashCooldown = 0;
    p.sprint = RUN.sprintMax;
    p.invulnerable = 0;
    p.squash = 0;
    p.stepTimer = 0;
  }

  // Returns 'jump' | 'double' | null so the caller can play the sound.
  function jump() {
    if (p.sliding > 0) p.sliding = 0;
    if (p.onGround) {
      p.vy = -PLAYER.jumpVel;
      p.onGround = false;
      p.jumps = 1;
      return 'jump';
    }
    if (p.jumps < 2) {
      p.vy = -PLAYER.doubleJumpVel;
      p.jumps = 2;
      return 'double';
    }
    return null;
  }

  function slide() {
    if (!p.onGround || p.slideCooldown > 0) return false;
    p.sliding = PLAYER.slideTime;
    p.slideCooldown = PLAYER.slideTime + 0.25;
    return true;
  }

  function dash() {
    if (p.dashing > 0 || p.dashCooldown > 0 || p.sprint < RUN.dashCost) return false;
    p.sprint -= RUN.dashCost;
    p.dashing = RUN.dashTime;
    p.dashCooldown = RUN.dashTime + 0.35;
    return true;
  }

  function heightNow() {
    return p.sliding > 0 ? PLAYER.slideHeight : PLAYER.height;
  }

  function step(dt, steer, onMud) {
    // Horizontal nudge: LEFT slows the run (and the scroll), RIGHT speeds it.
    const target = PLAYER.baseX + steer * 130;
    p.x += (target - p.x) * Math.min(1, dt * 6);
    if (p.x < PLAYER.minX) p.x = PLAYER.minX;
    if (p.x > PLAYER.maxX) p.x = PLAYER.maxX;

    if (p.sliding > 0) p.sliding = Math.max(0, p.sliding - dt);
    if (p.slideCooldown > 0) p.slideCooldown -= dt;
    if (p.dashing > 0) p.dashing -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.invulnerable > 0) p.invulnerable = Math.max(0, p.invulnerable - dt);
    if (p.squash > 0) p.squash = Math.max(0, p.squash - dt * 3);

    // Sprint refills over time, faster while standing still-ish.
    if (p.dashing <= 0) p.sprint = Math.min(RUN.sprintMax, p.sprint + RUN.sprintRefill * dt);

    // Vertical physics.
    if (!p.onGround) {
      p.vy += PLAYER.gravity * dt;
      p.y += p.vy * dt;
      const floor = FIELD.groundY - heightNow();
      if (p.y >= floor) {
        p.y = floor;
        p.vy = 0;
        p.onGround = true;
        p.jumps = 0;
        p.squash = 1;
      }
    }
    // Footstep timing while running on the ground.
    if (p.onGround && p.sliding <= 0) {
      p.stepTimer -= dt * (onMud ? 0.6 : 1);
      if (p.stepTimer <= 0) {
        p.stepTimer = 0.32;
        return 'step';
      }
    }
    return null;
  }

  // Current scroll multiplier from steering, dash and mud.
  function speedMult(steer, onMud) {
    let m = steer < 0 ? RUN.slowMult : steer > 0 ? RUN.fastMult : 1;
    if (p.dashing > 0) m *= RUN.dashMult;
    if (onMud) m *= RUN.mudMult;
    return m;
  }

  // The turkey's collision box: narrower than the art so near-misses feel fair.
  function hitBox() {
    const h = heightNow();
    return {
      x: p.x + 8,
      y: p.y + (PLAYER.height - h),
      width: p.width - 16,
      height: h,
    };
  }

  return { p, reset, jump, slide, dash, heightNow, step, speedMult, hitBox };
}
