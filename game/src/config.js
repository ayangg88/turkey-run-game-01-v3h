// Save the Flock — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 600 };
export const STEP = 1 / 60;
export const TOTAL_METRES = 3000;
export const PX_PER_METRE = 18;
export const MAX_FOLLOWERS = 8;

export const PLAYER = {
  baseX: 300,
  minX: 170,
  maxX: 460,
  width: 64,
  height: 78,
  slideHeight: 40,
  jumpVel: 980,
  doubleJumpVel: 880,
  gravity: 2700,
  slideTime: 0.55,
  invulnerable: 1.4,
};

export const RUN = {
  baseSpeed: 520, // px per second of world scroll
  slowMult: 0.72, // holding LEFT
  fastMult: 1.22, // holding RIGHT
  dashMult: 1.65,
  dashCost: 38,
  dashTime: 0.5,
  sprintMax: 100,
  sprintRefill: 13, // per second
  mudMult: 0.55,
};

export const FARMER = {
  startGap: 62, // 0 = on top of the turkey, 100 = far behind
  lungeAt: 10,
  resetGap: 46,
  hitCost: 18,
  mudCost: 7,
  dodgeGain: 2.2,
  drift: 0.55, // gap lost per second just for running
  catchGap: 4, // gap at which a lunge with no followers ends the run
};

export const HEARTS = 3;

export const COMBO = { perDodge: 1, perRescue: 2, step: 0.25, cap: 20 };

export const SCORE = {
  perMetre: 4,
  perFollowerMetre: 2, // each follower adds this per metre
  rescue: 250,
  corn: 25,
  dodge: 15,
  escapeBonus: 2000,
};

export const ZONES = [
  { name: 'FARMYARD', sub: 'DAY', from: 0, to: 1000 },
  { name: 'BARN', sub: 'DUSK', from: 1000, to: 2000 },
  { name: 'KITCHEN', sub: 'NIGHT', from: 2000, to: 3000 },
  { name: 'DAWN WOODS', sub: 'FREEDOM', from: 3000, to: 99999 },
];

export const PALETTE = {
  farm: {
    skyTop: '#f7b267', skyMid: '#f4845f', skyLow: '#e76f51',
    sun: '#fff3b0', hillFar: '#c98a3d', hillNear: '#a86a2c',
    ground: '#8a5a2b', groundTop: '#b07a3e', fence: '#6b4423',
    panel: 'rgba(43,26,12,0.88)', text: '#fff3d6', muted: '#e8c98f',
    accent: '#ffb703', danger: '#ef476f',
  },
  barn: {
    skyTop: '#5b3a5e', skyMid: '#8a4b3c', skyLow: '#c97b3d',
    sun: '#ffd9a0', hillFar: '#6b3a2e', hillNear: '#4e2a22',
    ground: '#5e3a20', groundTop: '#7d5230', fence: '#3f2415',
    panel: 'rgba(30,16,10,0.88)', text: '#ffe9c9', muted: '#d9a878',
    accent: '#ffb703', danger: '#ef476f',
  },
  kitchen: {
    skyTop: '#141a3a', skyMid: '#232a5e', skyLow: '#3d2b63',
    sun: '#f4f1de', hillFar: '#2c2350', hillNear: '#1d1838',
    ground: '#241a33', groundTop: '#3a2c52', fence: '#17102a',
    panel: 'rgba(12,10,26,0.90)', text: '#f4f1de', muted: '#b8a8d9',
    accent: '#ff9f1c', danger: '#ff5d3a',
  },
  woods: {
    skyTop: '#ffd89e', skyMid: '#ffb26b', skyLow: '#ff8c69',
    sun: '#fff8d6', hillFar: '#7a9e4b', hillNear: '#4e7a35',
    ground: '#5d7a35', groundTop: '#7ba24b', fence: '#3d5224',
    panel: 'rgba(24,40,14,0.88)', text: '#f2ffe0', muted: '#c9e39a',
    accent: '#ffd23f', danger: '#ef476f',
  },
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'save-the-flock.best';
export const BEST_DIST_KEY = 'save-the-flock.best-dist';

// Hazard pacing: seconds between spawns shrink as the run goes on, and the
// kitchen throws the nastiest mix. Pens appear about every 380 m.
export const SPAWN = {
  baseInterval: 1.35,
  minInterval: 0.62,
  intervalPerZone: 0.16,
  penEveryMetres: 380,
  firstPenAt: 260,
  cornChance: 0.42,
  featherChance: 0.07,
  pieChance: 0.06,
};

