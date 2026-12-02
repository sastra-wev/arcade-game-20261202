// The screenshot scenes behind ?shot=title|play|pulse|over&seed=N. Each one plays
// the real rules forward from a fresh world at a fixed step, steered by a simple
// autopilot, so the frame is what a short game really looks like and the same
// seed always gives the same frame. The play pilot is careful and lives; the
// over pilot swims straight at the nearest wraith, and dies as a hurried
// player does.

import { createWorld, startRun, stepWorld, SCREEN_OVER } from './world.js';
import { makeRng } from './random.js';

const STEP = 1 / 60;
const IDLE = { x: 0, y: 0, pulse: false, pointer: { down: false, x: 0, y: 0 } };

function wraithsInRange(state, distance) {
  const p = state.player;
  let count = 0;
  for (const w of state.wraiths) {
    if (w.warn > 0) continue;
    if (Math.hypot(w.x - p.x, w.y - p.y) < distance) count += 1;
  }
  return count;
}

/** The careful pilot: flee anything close, otherwise swim to the nearest mote, pulse a crowd. */
function pilotInput(state) {
  const p = state.player;
  let fleeX = 0;
  let fleeY = 0;
  for (const w of state.wraiths) {
    if (w.warn > 0) continue;
    const dx = p.x - w.x;
    const dy = p.y - w.y;
    const d = Math.hypot(dx, dy);
    if (d < 175 && d > 0) {
      const s = (175 - d) / 175;
      fleeX += (dx / d) * s;
      fleeY += (dy / d) * s;
    }
  }
  let seekX = 0;
  let seekY = 0;
  let best = Infinity;
  for (const mote of state.motes) {
    const d = Math.hypot(mote.x - p.x, mote.y - p.y);
    if (d < best) {
      best = d;
      seekX = mote.x - p.x;
      seekY = mote.y - p.y;
    }
  }
  if (best > 0 && best !== Infinity) {
    seekX /= best;
    seekY /= best;
  }
  // Keep off the walls a little, so the frame reads as open water.
  let wallX = 0;
  let wallY = 0;
  if (p.x < 150) wallX = 0.7;
  if (p.x > 1130) wallX = -0.7;
  if (p.y < 190) wallY = 0.7;
  if (p.y > 640) wallY = -0.7;
  let ax = fleeX * 2.4 + seekX * 0.85 + wallX;
  let ay = fleeY * 2.4 + seekY * 0.85 + wallY;
  const len = Math.hypot(ax, ay);
  if (len > 1) {
    ax /= len;
    ay /= len;
  }
  // Pulse a crowd — or, when a wave is down to its last hunter, that one too,
  // so the pilot never kites a lone wraith forever.
  const inRange = wraithsInRange(state, 178);
  const lastOne = state.toSpawn === 0 && state.wraiths.length === 1 && inRange >= 1;
  return {
    x: ax, y: ay,
    pulse: p.pulseCooldown <= 0 && (inRange >= 2 || lastOne),
    pointer: { down: false, x: 0, y: 0 },
  };
}

/** The doomed pilot: straight at the nearest wraith, never a pulse. */
function doomedInput(state) {
  const p = state.player;
  let ax = 0;
  let ay = 0;
  let best = Infinity;
  for (const w of state.wraiths) {
    if (w.warn > 0) continue;
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < best) {
      best = d;
      ax = (w.x - p.x) / (d || 1);
      ay = (w.y - p.y) / (d || 1);
    }
  }
  return { x: ax, y: ay, pulse: false, pointer: { down: false, x: 0, y: 0 } };
}

function run(state, seconds, inputFor) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(state, STEP, inputFor(state));
    state.events.length = 0;
    if (state.screen === SCREEN_OVER) break;
  }
}

/** Build the world for one screenshot scene, already stepped to its frame. */
export function buildShotScene(name, seed) {
  const state = createWorld(makeRng(seed));
  if (name === 'title') {
    run(state, 2.6, () => IDLE);
    return state;
  }
  startRun(state);
  state.events.length = 0;
  if (name === 'play') {
    run(state, 40, pilotInput);
    return state;
  }
  if (name === 'pulse') {
    // Play until a crowd is in reach, fire, and freeze a breath later with the
    // ring still crossing the field.
    for (let i = 0; i < 45 / STEP; i += 1) {
      const crowded = wraithsInRange(state, 182) >= 3 && state.player.pulseCooldown <= 0;
      stepWorld(state, STEP, { ...pilotInput(state), pulse: crowded });
      state.events.length = 0;
      if (crowded) {
        run(state, 0.19, pilotInput);
        return state;
      }
      if (state.screen === SCREEN_OVER) break;
    }
    return state;
  }
  if (name === 'over') {
    // A real run first — thirty seconds of honest play — then the pilot loses
    // its nerve and swims at the dark, so the panel shows a score worth seeing.
    run(state, 30, pilotInput);
    run(state, 150, doomedInput);
    // Settle: step directly, since run() stops the moment the screen is 'over'.
    for (let i = 0; i < Math.round(1.3 / STEP); i += 1) {
      stepWorld(state, STEP, IDLE);
      state.events.length = 0;
    }
    return state;
  }
  run(state, 8, pilotInput);
  return state;
}
