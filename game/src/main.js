// STARMAW's boot and frame loop. Two ways in: a screenshot scene (?shot=...),
// which builds one deterministic frame and stops, and the live game, which runs
// a requestAnimationFrame loop, turns the world's events into sound, and starts
// a run the moment Enter is pressed on the title or game-over screen.

import { createInput, bindPointer } from './input.js';
import { createWorld, startRun, stepWorld, SCREEN_PLAY } from './world.js';
import { renderGame } from './render.js';
import { makeRng } from './random.js';
import { buildShotScene } from './shots.js';
import {
  unlockAudio, soundEat, soundPulse, soundReap, soundHit,
  soundWave, soundExtraLife, soundGameOver, soundStart,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

function playEvent(event) {
  switch (event.type) {
    case 'eat': soundEat(event.chainSteps); break;
    case 'pulse': soundPulse(); break;
    case 'reap': soundReap(event.combo); break;
    case 'hit': soundHit(); break;
    case 'wave': soundWave(); break;
    case 'life': soundExtraLife(); break;
    case 'over': soundGameOver(); break;
    case 'start': soundStart(); break;
    default: break;
  }
}

if (shotName) {
  const seed = Number(params.get('seed') ?? 1) || 1;
  const state = buildShotScene(shotName, seed);
  renderGame(ctx, state);
  status.textContent = `STARMAW screenshot scene ${shotName}: score ${state.score}, wave ${state.wave}, lives ${state.lives}.`;
  window.__shotReady = true;
} else {
  const input = createInput();
  bindPointer(input, canvas, (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height),
    };
  });
  window.addEventListener('keydown', unlockAudio);
  canvas.addEventListener('pointerdown', unlockAudio);

  const state = createWorld(makeRng((Date.now() % 2147483646) + 1));
  let last = performance.now();
  let announced = '';

  function frame(now) {
    const dt = Math.min(0.033, Math.max(0.0005, (now - last) / 1000));
    last = now;
    if (input.takeConfirm() && state.screen !== SCREEN_PLAY) startRun(state);
    const axes = input.axes();
    stepWorld(state, dt, {
      x: axes.x,
      y: axes.y,
      pulse: input.takePulse(),
      pointer: input.pointer,
    });
    for (const event of state.events) playEvent(event);
    state.events.length = 0;
    renderGame(ctx, state);
    const line = state.screen === SCREEN_PLAY
      ? `STARMAW: score ${state.score}, lives ${state.lives}, wave ${state.wave}.`
      : `STARMAW: ${state.screen}. Score ${state.score}.`;
    if (line !== announced) {
      announced = line;
      status.textContent = line;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
