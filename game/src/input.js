// Keyboard and pointer input. Held keys give steering and movement state;
// one-shot presses (jump, slide, dash, rescue, confirm, pause, mute,
// restart) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_SLIDE = 8;
export const ACTION_DASH = 16;
export const ACTION_RESCUE = 32;
export const ACTION_MUTE = 64;
export const ACTION_RESTART = 128;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const JUMP = new Set(['ArrowUp', 'KeyW', 'Space']);
const SLIDE = new Set(['ArrowDown', 'KeyS']);
const DASH = new Set(['ShiftLeft', 'ShiftRight']);
const RESCUE = new Set(['KeyE']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const RESTART = new Set(['KeyR']);

export function createInput(canvas) {
  let left = false;
  let right = false;
  let slideHeld = false;
  let dashHeld = false;
  let actions = 0;
  let pointer = { x: 0, y: 0, clicked: false };

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) { left = true; event.preventDefault(); return; }
    if (RIGHT.has(event.code)) { right = true; event.preventDefault(); return; }
    if (JUMP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_JUMP;
      if (event.code === 'Space') actions |= ACTION_CONFIRM;
      event.preventDefault();
      return;
    }
    if (SLIDE.has(event.code)) {
      slideHeld = true;
      if (!event.repeat) actions |= ACTION_SLIDE;
      event.preventDefault();
      return;
    }
    if (DASH.has(event.code)) {
      dashHeld = true;
      if (!event.repeat) actions |= ACTION_DASH;
      event.preventDefault();
      return;
    }
    if (RESCUE.has(event.code)) { if (!event.repeat) actions |= ACTION_RESCUE; return; }
    if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; return; }
    if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; return; }
    if (MUTE.has(event.code)) { if (!event.repeat) actions |= ACTION_MUTE; return; }
    if (RESTART.has(event.code)) { if (!event.repeat) actions |= ACTION_RESTART; return; }
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (SLIDE.has(event.code)) slideHeld = false;
    else if (DASH.has(event.code)) dashHeld = false;
  });
  window.addEventListener('blur', () => {
    left = false; right = false; slideHeld = false; dashHeld = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top, clicked: true };
    actions |= ACTION_CONFIRM;
  });
  // Clicking anywhere also jumps while running: mouse-only players can play.
  canvas.addEventListener('pointerdown', () => { actions |= ACTION_JUMP; });

  return {
    // -1 for left, 1 for right, 0 for neither or both.
    steer() { return (right ? 1 : 0) - (left ? 1 : 0); },
    slideHeld() { return slideHeld; },
    dashHeld() { return dashHeld; },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    // The last pointer-down in CSS pixels relative to the canvas, if any.
    takePointer() {
      const p = pointer;
      pointer = { x: p.x, y: p.y, clicked: false };
      return p;
    },
  };
}
