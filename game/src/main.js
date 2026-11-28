// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. Screens:
// title, play, paused, escaped, caught.
//
// ?seed=N fixes the run. ?shot=title|play-farmyard|play-kitchen|escaped
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, BEST_DIST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import {
  ACTION_CONFIRM, ACTION_DASH, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE,
  ACTION_RESCUE, ACTION_RESTART, ACTION_SLIDE, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { drawHud } from './hud.js';
import {
  SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
  drawScreen, hitButton, toLogical,
} from './screens.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest(key) {
  try {
    return Number.parseInt(window.localStorage.getItem(key) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Storage can be off: the best then lasts this visit only.
  }
}

function playSounds(sounds) {
  for (const s of sounds) {
    if (typeof audio[s] === 'function') audio[s]();
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    if (scene.screen === SCREEN_PLAY) {
      drawHud(renderer, world, scene.best, false);
    }
    if (scene.screen !== SCREEN_PLAY) {
      drawScreen(renderer, world, scene.screen, scene.best, scene.bestDist);
    }
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest(BEST_KEY);
  let bestDist = readBest(BEST_DIST_KEY);
  let accumulator = 0;
  let last = performance.now();
  let titleTime = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Running. Free the flock, dodge the farmer.');
  }

  function endRun(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT;
    if (world.state.score > best) {
      best = Math.floor(world.state.score);
      saveBest(BEST_KEY, best);
    }
    if (world.state.distance > bestDist) {
      bestDist = Math.floor(world.state.distance);
      saveBest(BEST_DIST_KEY, bestDist);
    }
    announce(escaped
      ? `Escaped! Score ${Math.floor(world.state.score)}. Best ${best}.`
      : `Caught. Score ${Math.floor(world.state.score)}. Best ${best}.`);
  }

  // Actions are taken once per frame and threaded through: handleActions
  // owns confirm/pause/mute/restart/clicks, step() owns the moves.
  function handleActions(actions) {
    const ptr = input.takePointer();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (ptr.clicked) {
      const logical = toLogical(renderer, ptr.x, ptr.y);
      const hit = hitButton(screen, logical.x, logical.y);
      if (hit === 'start' || hit === 'again') { audio.click(); startGame(); return; }
      if (hit === 'resume') { audio.click(); screen = SCREEN_PLAY; return; }
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_ESCAPED || screen === SCREEN_CAUGHT)) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_ESCAPED || screen === SCREEN_CAUGHT)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step(actions) {
    if (screen === SCREEN_TITLE) {
      titleTime += STEP;
      world.step(STEP, { steer: 0 }, true);
      return;
    }
    const result = world.step(STEP, {
      steer: input.steer(),
      jump: Boolean(actions & ACTION_JUMP),
      slide: Boolean(actions & ACTION_SLIDE),
      slideHeld: input.slideHeld(),
      dash: Boolean(actions & ACTION_DASH),
      rescue: Boolean(actions & ACTION_RESCUE),
    }, false);
    playSounds(result.sounds);
    if (result.events & EVENT_ESCAPED) endRun(true);
    else if (result.events & EVENT_CAUGHT) endRun(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    handleActions(actions);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      // One-shot presses (jump, slide, dash, rescue) fire on the first
      // fixed step only, never once per catch-up step.
      let once = actions;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(once);
        once = 0;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen);
    if (screen === SCREEN_PLAY) drawHud(renderer, world, best, audio.isMuted());
    else if (screen !== SCREEN_TITLE) drawScreen(renderer, world, screen, best, bestDist);
    else drawScreen(renderer, world, screen, best, bestDist);
  }

  // Leaving the tab pauses a running game rather than letting Bram close in unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // Test/automation handle: the world and the current screen, read-only
  // for play-tests. Harmless in normal play.
  window.__game = { world, screen: () => screen, start: startGame };

  announce('Save the Flock. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

