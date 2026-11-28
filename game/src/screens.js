// Title, pause and end screens: big panels over the live field, with
// clickable buttons (keyboard works too). Buttons are fixed logical
// rectangles; hitButton() answers which one a logical point lands on.
import { FIELD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_ESCAPED = 'escaped';
export const SCREEN_CAUGHT = 'caught';

const BUTTONS = {
  title: { id: 'start', x: FIELD.width / 2 - 190, y: 528, w: 380, h: 62 },
  escaped: { id: 'again', x: FIELD.width / 2 - 190, y: 540, w: 380, h: 62 },
  caught: { id: 'again', x: FIELD.width / 2 - 190, y: 540, w: 380, h: 62 },
  paused: { id: 'resume', x: FIELD.width / 2 - 190, y: 420, w: 380, h: 62 },
};

export function hitButton(screen, lx, ly) {
  const b = BUTTONS[screen];
  if (!b) return null;
  if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) return b.id;
  return null;
}

// Convert a pointer position in CSS pixels to logical playfield coords.
export function toLogical(renderer, cssX, cssY) {
  const ratio = window.devicePixelRatio || 1;
  const px = cssX * ratio;
  const py = cssY * ratio;
  return {
    x: (px - renderer.view.x) / renderer.view.scale,
    y: (py - renderer.view.y) / renderer.view.scale,
  };
}

function panel(renderer, x, y, w, h, pal) {
  const ctx = renderer.ctx;
  ctx.fillStyle = pal.panel;
  renderer.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 3;
  renderer.roundRect(x, y, w, h, 18);
  ctx.stroke();
}

function button(renderer, b, label, pal) {
  const ctx = renderer.ctx;
  ctx.fillStyle = pal.accent;
  renderer.roundRect(b.x, b.y, b.w, b.h, 14);
  ctx.fill();
  renderer.text(label, b.x + b.w / 2, b.y + 42, 30, '#2b1a0c', 'center', '900');
}

function fmt(n) {
  return Math.floor(n).toLocaleString('en-US');
}

export function drawScreen(renderer, world, screen, best, bestDist) {
  const pal = renderer.zonePalette(screen === SCREEN_ESCAPED ? 3 : world.state.zoneIndex);
  const text = renderer.text;
  const { state } = world;

  if (screen === SCREEN_TITLE) {
    // A little flock parade across the title backdrop.
    panel(renderer, 190, 96, 900, 500, pal);
    text('SAVE THE FLOCK', FIELD.width / 2, 168, 64, '#ffd23f', 'center', '900');
    text("A Turkey's Great Escape", FIELD.width / 2, 214, 30, pal.accent, 'center', '800');
    text('Gobble must run 3,000 m — farmyard, barn, kitchen —', FIELD.width / 2, 268, 22, pal.text, 'center');
    text('and free every penned turkey on the way out.', FIELD.width / 2, 298, 22, pal.text, 'center');
    text('Each rescue joins your line: more followers, more points —', FIELD.width / 2, 334, 22, pal.text, 'center');
    text('but Bram grabs the LAST turkey in line when he catches up.', FIELD.width / 2, 364, 22, pal.text, 'center');
    text('← → / A D  speed      ↑ / SPACE  jump (twice = double-jump)', FIELD.width / 2, 412, 20, pal.muted, 'center');
    text('↓ / S  slide      SHIFT  dash      E  free a pen      P  pause      M  mute', FIELD.width / 2, 442, 20, pal.muted, 'center');
    text('Dodge fences, knives, ovens and steam — chain clean dodges to cool Bram down.', FIELD.width / 2, 472, 20, pal.muted, 'center');
    button(renderer, BUTTONS.title, '▶  START THE RUN', pal);
    if (bestDist > 0) {
      text(`Best run: ${fmt(bestDist)} m  •  Best score: ${fmt(best)}`, FIELD.width / 2, 626, 20, pal.muted, 'center');
    } else {
      text('Farmer Bram is already reaching for his net…', FIELD.width / 2, 626, 20, pal.muted, 'center');
    }
    return;
  }

  if (screen === SCREEN_PAUSED) {
    panel(renderer, 340, 220, 600, 280, pal);
    text('PAUSED', FIELD.width / 2, 310, 56, '#ffd23f', 'center', '900');
    text('The flock waits for you. Bram does not.', FIELD.width / 2, 360, 22, pal.text, 'center');
    text('Press P to resume', FIELD.width / 2, 398, 20, pal.muted, 'center');
    button(renderer, BUTTONS.paused, '▶  RESUME', pal);
    return;
  }

  if (screen === SCREEN_ESCAPED) {
    panel(renderer, 190, 84, 900, 520, pal);
    text('ESCAPED!', FIELD.width / 2, 168, 72, '#ffd23f', 'center', '900');
    text('Gobble bursts through the kitchen window into the dawn woods —', FIELD.width / 2, 222, 24, pal.text, 'center');
    text('the whole remaining flock free at last!', FIELD.width / 2, 254, 24, pal.text, 'center');
    text(`SCORE  ${fmt(state.score)}`, FIELD.width / 2, 322, 36, '#fff', 'center', '900');
    text(
      `Rescued ${state.rescued} turkeys  •  Flock home: ${world.flock.count()}  •  Best combo x${(1 + Math.min(state.bestCombo, 20) * 0.25).toFixed(2)}`,
      FIELD.width / 2, 372, 22, pal.text, 'center',
    );
    text(
      `Distance 3,000 m of 3,000 m  •  Clean dodges ${state.dodges}  •  Corn ${state.cornEaten}`,
      FIELD.width / 2, 404, 22, pal.text, 'center',
    );
    text(`Best score ${fmt(best)}`, FIELD.width / 2, 436, 20, pal.muted, 'center');
    text('Press R to run again', FIELD.width / 2, 512, 22, pal.accent, 'center', '800');
    button(renderer, BUTTONS.escaped, '↻  RUN AGAIN  (R)', pal);
    return;
  }

  if (screen === SCREEN_CAUGHT) {
    panel(renderer, 190, 84, 900, 520, pal);
    text('CAUGHT!', FIELD.width / 2, 168, 72, '#ef476f', 'center', '900');
    text('Farmer Bram holds the platter. Thanksgiving is cancelled', FIELD.width / 2, 222, 24, pal.text, 'center');
    text('for Gobble — this time.', FIELD.width / 2, 254, 24, pal.text, 'center');
    text(`SCORE  ${fmt(state.score)}`, FIELD.width / 2, 322, 36, '#fff', 'center', '900');
    text(
      `Rescued ${state.rescued} turkeys  •  Distance ${fmt(state.distance)} m of 3,000 m  •  Best combo x${(1 + Math.min(state.bestCombo, 20) * 0.25).toFixed(2)}`,
      FIELD.width / 2, 372, 22, pal.text, 'center',
    );
    text(`Clean dodges ${state.dodges}  •  Corn ${state.cornEaten}`, FIELD.width / 2, 404, 22, pal.text, 'center');
    text(`Best score ${fmt(best)}`, FIELD.width / 2, 436, 20, pal.muted, 'center');
    text('Press R to try again', FIELD.width / 2, 512, 22, pal.accent, 'center', '800');
    button(renderer, BUTTONS.caught, '↻  TRY AGAIN  (R)', pal);
  }
}
