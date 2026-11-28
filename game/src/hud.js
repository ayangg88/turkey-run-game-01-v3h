// The HUD: a top bar (flock count BIG with turkey icons, score, combo,
// distance remaining, hearts, zone name) and a bottom bar (sprint meter,
// zone progress, farmer gap meter with Bram's face). Drawn from the
// renderer's text helper so it shares the font cache.
import { FIELD, TOTAL_METRES } from './config.js';

function fmt(n) {
  return Math.floor(n).toLocaleString('en-US');
}

export function drawHud(renderer, world, best, muted) {
  const { state } = world;
  const pal = renderer.zonePalette(state.escaped ? 3 : state.zoneIndex);
  const ctx = renderer.ctx;
  const text = renderer.text;

  // Top bar.
  ctx.fillStyle = 'rgba(10,8,16,0.62)';
  ctx.fillRect(0, 0, FIELD.width, 86);
  // Flock count, BIG, with turkey icons.
  text('🐔', 24, 52, 40, '#fff', 'left');
  text(`FLOCK ${world.flock.count()}`, 72, 56, 40, '#ffd23f', 'left', '900');
  text(`SCORE ${fmt(state.score)}`, 300, 42, 28, '#fff', 'left', '800');
  text(`BEST ${fmt(best)}`, 300, 70, 18, pal.muted, 'left');
  if (state.combo >= 2) {
    text(`COMBO x${(1 + Math.min(state.combo, 20) * 0.25).toFixed(2)}`, 570, 42, 24, '#ff9f1c', 'left', '900');
    text(`${state.combo} clean in a row`, 570, 70, 18, pal.muted, 'left');
  }
  const left = Math.max(0, TOTAL_METRES - state.distance);
  text(`${fmt(left)} m LEFT`, 920, 42, 28, '#fff', 'center', '800');
  const z = world.zone();
  text(`${z.name} — ${z.sub}`, 920, 70, 18, pal.muted, 'center');
  // Hearts.
  for (let i = 0; i < 3; i += 1) {
    const hx = FIELD.width - 40 - i * 40;
    text(i < state.hearts ? '♥' : '♡', hx, 52, 36, i < state.hearts ? '#ef476f' : 'rgba(255,255,255,0.35)', 'center');
  }
  text(state.shield ? 'SHIELD UP' : 'no shield', FIELD.width - 24, 78, 16, state.shield ? '#8ecae6' : pal.muted, 'right');
  if (muted) text('MUTED (M)', FIELD.width - 24, 100, 14, pal.muted, 'right');
  // Small "caught" warning when Bram lunges.
  if (world.farmer.isLunging()) {
    text('BRAM LUNGES!', FIELD.width / 2, 130, 30, '#ff5d3a', 'center', '900');
  }

  // Bottom bar.
  ctx.fillStyle = 'rgba(10,8,16,0.62)';
  ctx.fillRect(0, FIELD.height - 58, FIELD.width, 58);
  // Sprint meter.
  text('SPRINT  (SHIFT = dash)', 24, FIELD.height - 34, 16, '#fff', 'left', '700');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(24, FIELD.height - 26, 220, 12);
  ctx.fillStyle = world.player.p.sprint > 38 ? '#8ecae6' : '#ffb703';
  ctx.fillRect(24, FIELD.height - 26, 220 * (world.player.p.sprint / 100), 12);
  // Zone progress.
  const prog = Math.min(1, state.distance / TOTAL_METRES);
  const barX = FIELD.width / 2 - 190;
  text('SAVE THE FLOCK', FIELD.width / 2, FIELD.height - 34, 16, '#fff', 'center', '700');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(barX, FIELD.height - 26, 380, 12);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(barX, FIELD.height - 26, 380 * prog, 12);
  const marks = ['FARMYARD', 'BARN', 'KITCHEN', 'WOODS'];
  for (let i = 0; i < 4; i += 1) {
    text(marks[i], barX + (i / 3) * 380, FIELD.height - 6, 11, pal.muted, 'center');
  }
  // Farmer gap meter.
  const gap = world.farmer.f.gap;
  const gx = FIELD.width - 268;
  const hot = gap < 25;
  text(hot ? 'BRAM IS CLOSE!' : 'FARMER GAP', gx, FIELD.height - 34, 16, hot ? '#ff5d3a' : '#fff', 'left', '800');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(gx, FIELD.height - 26, 200, 12);
  ctx.fillStyle = hot ? '#ff5d3a' : gap < 50 ? '#ffb703' : '#7ba24b';
  ctx.fillRect(gx, FIELD.height - 26, 200 * (gap / 100), 12);
  text('🧑‍🌾', gx + 208, FIELD.height - 14, 22, '#fff', 'left');
}
