// STARMAW's world: the whole simulation in one place. The Maw eats light motes to
// build a chain multiplier; wraiths hunt it in waves; the pulse reaps every wraith
// the ring touches, and one pulse that catches many pays a combo — so the richest
// play is to let the dark close in before you spend the pulse. Everything random
// comes from state.rng, which is what makes the screenshot scenes reproducible.

import { FIELD, PLAYER, MOTE, WRAITH, PULSE, WAVE, EXTRA_LIFE_SCORES, COLORS } from './config.js';
import { range, pointIn } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function wraithCountForWave(wave) {
  return Math.min(WAVE.firstCount + WAVE.countPerWave * (wave - 1), WAVE.maxCount);
}

export function wraithSpeedForWave(wave) {
  return Math.min(WRAITH.baseSpeed + WRAITH.speedPerWave * (wave - 1), WRAITH.maxSpeed);
}

export function createWorld(rng) {
  const state = {
    rng,
    screen: SCREEN_TITLE,
    time: 0,
    score: 0,
    best: 0,
    lives: PLAYER.startLives,
    wave: 0,
    chainSteps: 0,
    chainTimer: 0,
    player: {
      x: FIELD.width / 2, y: FIELD.height / 2 + 40,
      vx: 0, vy: 0, angle: -Math.PI / 2,
      invulnerable: 0, pulseCooldown: 0,
    },
    motes: [],
    wraiths: [],
    pulses: [],
    particles: [],
    floaters: [],
    toSpawn: 0,
    spawnTimer: 0,
    moteTimer: 0,
    phase: 'rest',
    phaseTimer: 0,
    nextLifeIndex: 0,
    shake: 0,
    shakeX: 0,
    shakeY: 0,
    flash: 0,
    events: [],
    stats: { eaten: 0, reaped: 0 },
    overSeconds: 0,
  };
  for (let i = 0; i < 6; i += 1) spawnMote(state, true);
  return state;
}

export function startRun(state) {
  state.screen = SCREEN_PLAY;
  state.score = 0;
  state.lives = PLAYER.startLives;
  state.wave = 0;
  state.chainSteps = 0;
  state.chainTimer = 0;
  state.wraiths = [];
  state.pulses = [];
  state.particles = [];
  state.floaters = [];
  state.nextLifeIndex = 0;
  state.stats = { eaten: 0, reaped: 0 };
  const p = state.player;
  p.x = FIELD.width / 2;
  p.y = FIELD.height / 2 + 40;
  p.vx = 0;
  p.vy = 0;
  p.invulnerable = 0;
  p.pulseCooldown = 0;
  if (state.motes.length < 5) for (let i = 0; i < 5; i += 1) spawnMote(state, true);
  beginWave(state);
  state.events.push({ type: 'start' });
}

function beginWave(state) {
  state.wave += 1;
  state.toSpawn = wraithCountForWave(state.wave);
  state.spawnTimer = 0.4;
  state.phase = 'banner';
  state.phaseTimer = WAVE.bannerSeconds;
  state.events.push({ type: 'wave', wave: state.wave });
}

function spawnMote(state, anywhere = false) {
  const rng = state.rng;
  let pos = pointIn(rng, FIELD.width, FIELD.height - FIELD.hudHeight, 46);
  pos.y += FIELD.hudHeight;
  if (!anywhere) {
    // Never materialise on top of the Maw: it should swim to its food.
    for (let tries = 0; tries < 6 && Math.hypot(pos.x - state.player.x, pos.y - state.player.y) < 130; tries += 1) {
      pos = pointIn(rng, FIELD.width, FIELD.height - FIELD.hudHeight, 46);
      pos.y += FIELD.hudHeight;
    }
  }
  state.motes.push({
    x: pos.x, y: pos.y,
    vx: range(rng, -14, 14), vy: range(rng, -10, 10),
    radius: MOTE.radius,
    age: 0, life: MOTE.lifeSeconds,
    phase: range(rng, 0, Math.PI * 2),
  });
}

function spawnWraith(state) {
  const rng = state.rng;
  const side = Math.floor(rng() * 4);
  let x = 0;
  let y = 0;
  if (side === 0) { x = range(rng, 30, FIELD.width - 30); y = FIELD.hudHeight + 24; }
  if (side === 1) { x = range(rng, 30, FIELD.width - 30); y = FIELD.height - 24; }
  if (side === 2) { x = 24; y = range(rng, FIELD.hudHeight + 30, FIELD.height - 30); }
  if (side === 3) { x = FIELD.width - 24; y = range(rng, FIELD.hudHeight + 30, FIELD.height - 30); }
  state.wraiths.push({
    x, y,
    heading: Math.atan2(state.player.y - y, state.player.x - x),
    speed: wraithSpeedForWave(state.wave) * range(rng, 0.85, 1.15),
    radius: WRAITH.radius,
    warn: WRAITH.spawnWarnSeconds,
    wobble: range(rng, 0, Math.PI * 2),
    dead: false,
  });
}

export function burst(state, x, y, color, count, speed, life = 0.55, size = 3) {
  const rng = state.rng;
  for (let i = 0; i < count; i += 1) {
    if (state.particles.length > 420) return;
    const a = rng() * Math.PI * 2;
    const s = speed * range(rng, 0.25, 1);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      age: 0, life: life * range(rng, 0.6, 1.25),
      color, size: size * range(rng, 0.6, 1.4),
    });
  }
}

function floater(state, x, y, text, color, size = 20) {
  state.floaters.push({ x, y, text, color, size, age: 0, life: 0.95 });
}

function addScore(state, points, x, y, label, color = COLORS.gold) {
  state.score += points;
  if (label) floater(state, x, y, label, color);
  while (state.nextLifeIndex < EXTRA_LIFE_SCORES.length && state.score >= EXTRA_LIFE_SCORES[state.nextLifeIndex]) {
    state.nextLifeIndex += 1;
    state.lives += 1;
    floater(state, state.player.x, state.player.y - 44, '1UP', '#7dff9a', 26);
    state.events.push({ type: 'life' });
  }
}

export function firePulse(state) {
  const p = state.player;
  if (p.pulseCooldown > 0 || state.screen !== SCREEN_PLAY) return false;
  p.pulseCooldown = PULSE.cooldownSeconds;
  state.pulses.push({ x: p.x, y: p.y, radius: PLAYER.radius, combo: 0, reapedIds: new Set() });
  burst(state, p.x, p.y, COLORS.pulse, 14, 210, 0.4, 2.5);
  state.events.push({ type: 'pulse' });
  return true;
}

function reapWraith(state, wraith, pulse) {
  wraith.dead = true;
  pulse.combo += 1;
  state.stats.reaped += 1;
  const points = WRAITH.baseScore * pulse.combo;
  burst(state, wraith.x, wraith.y, COLORS.wraithBody, 16, 240, 0.6, 3.2);
  burst(state, wraith.x, wraith.y, COLORS.pulse, 8, 150, 0.45, 2.2);
  addScore(state, points, wraith.x, wraith.y - 18,
    pulse.combo > 1 ? `+${points} x${pulse.combo}` : `+${points}`, COLORS.pulse);
  state.events.push({ type: 'reap', combo: pulse.combo });
  state.shake = Math.max(state.shake, 2.2);
}

function bitePlayer(state, wraith) {
  wraith.dead = true;
  state.lives -= 1;
  state.chainSteps = 0;
  state.chainTimer = 0;
  state.player.invulnerable = PLAYER.invulnerableSeconds;
  state.shake = 11;
  state.flash = 0.55;
  burst(state, state.player.x, state.player.y, COLORS.danger, 26, 300, 0.7, 3.6);
  state.events.push({ type: 'hit' });
  if (state.lives <= 0) {
    state.screen = SCREEN_OVER;
    state.overSeconds = 0;
    state.best = Math.max(state.best, state.score);
    burst(state, state.player.x, state.player.y, COLORS.mawGlow, 60, 380, 1.1, 4);
    // The hunt ends with the Maw: the surviving wraiths scatter into sparks
    // instead of hanging frozen over the game-over panel.
    for (const other of state.wraiths) {
      if (!other.dead) burst(state, other.x, other.y, COLORS.wraithBody, 8, 170, 0.6, 2.6);
      other.dead = true;
    }
    state.pulses = [];
    state.events.push({ type: 'over' });
  }
}

function stepPlayer(state, dt, input) {
  const p = state.player;
  let ax = input.x;
  let ay = input.y;
  if (input.pointer && input.pointer.down) {
    const dx = input.pointer.x - p.x;
    const dy = input.pointer.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 12) { ax = dx / d; ay = dy / d; }
  }
  const len = Math.hypot(ax, ay);
  if (len > 0) {
    ax /= Math.max(1, len);
    ay /= Math.max(1, len);
    p.vx += ax * PLAYER.accel * dt;
    p.vy += ay * PLAYER.accel * dt;
  } else {
    const damp = Math.exp(-PLAYER.friction * dt);
    p.vx *= damp;
    p.vy *= damp;
  }
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > PLAYER.maxSpeed) {
    p.vx = (p.vx / speed) * PLAYER.maxSpeed;
    p.vy = (p.vy / speed) * PLAYER.maxSpeed;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  const r = PLAYER.radius;
  if (p.x < r) { p.x = r; p.vx = Math.max(0, p.vx); }
  if (p.x > FIELD.width - r) { p.x = FIELD.width - r; p.vx = Math.min(0, p.vx); }
  if (p.y < FIELD.hudHeight + r) { p.y = FIELD.hudHeight + r; p.vy = Math.max(0, p.vy); }
  if (p.y > FIELD.height - r) { p.y = FIELD.height - r; p.vy = Math.min(0, p.vy); }
  if (speed > 24) {
    const target = Math.atan2(p.vy, p.vx);
    let diff = target - p.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    p.angle += diff * Math.min(1, dt * 14);
  }
  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (p.pulseCooldown > 0) p.pulseCooldown -= dt;
  // A faint engine trail while the Maw moves.
  if (speed > 60 && state.particles.length < 420) {
    state.particles.push({
      x: p.x - Math.cos(p.angle) * r, y: p.y - Math.sin(p.angle) * r,
      vx: -p.vx * 0.12, vy: -p.vy * 0.12,
      age: 0, life: 0.34, color: COLORS.mawGlow, size: 2.4,
    });
  }
}

function stepPlay(state, dt, input) {
  stepPlayer(state, dt, input);
  if (input.pulse) firePulse(state);

  if (state.chainTimer > 0) {
    state.chainTimer -= dt;
    if (state.chainTimer <= 0) state.chainSteps = 0;
  }

  // Wave flow: banner, then arrivals, then a rest beat when the field is clear.
  if (state.phaseTimer > 0) state.phaseTimer -= dt;
  if (state.toSpawn > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnWraith(state);
      state.toSpawn -= 1;
      const gap = WAVE.spawnSeconds - state.wave * 0.045;
      state.spawnTimer = Math.max(WAVE.spawnSecondsFloor, gap);
    }
  } else if (state.wraiths.length === 0 && state.phase !== 'rest') {
    addScore(state, WAVE.clearBonus, state.player.x, state.player.y - 52, `WAVE CLEAR +${WAVE.clearBonus}`, '#7dff9a');
    state.phase = 'rest';
    state.phaseTimer = WAVE.restSeconds;
  } else if (state.phase === 'rest' && state.phaseTimer <= 0) {
    beginWave(state);
  }

  // Motes: drift, age, and keep the field stocked.
  state.moteTimer -= dt;
  if (state.moteTimer <= 0) {
    state.moteTimer = MOTE.spawnSeconds;
    if (state.motes.length < MOTE.onFieldMax) spawnMote(state);
  }
  for (const mote of state.motes) {
    mote.age += dt;
    mote.x += mote.vx * dt;
    mote.y += mote.vy * dt;
  }
  state.motes = state.motes.filter((m) => m.age < m.life);

  // Eating: close enough to the Maw's mouth is eaten.
  const p = state.player;
  for (const mote of state.motes) {
    if (mote.age >= mote.life) continue;
    if (Math.hypot(mote.x - p.x, mote.y - p.y) < PLAYER.radius + mote.radius + 5) {
      mote.age = mote.life; // consumed; the filter below removes it
      state.stats.eaten += 1;
      if (state.chainTimer > 0) state.chainSteps = Math.min(state.chainSteps + 1, MOTE.chainMaxSteps);
      else state.chainSteps = 0;
      state.chainTimer = MOTE.chainWindowSeconds;
      const mult = 1 + state.chainSteps * MOTE.chainStep;
      const points = Math.round((MOTE.baseScore + (state.wave - 1) * MOTE.waveScoreBonus) * mult);
      burst(state, mote.x, mote.y, COLORS.moteGlow, 10, 150, 0.45, 2.6);
      addScore(state, points, mote.x, mote.y - 14, `+${points}`);
      state.events.push({ type: 'eat', chainSteps: state.chainSteps });
    }
  }
  state.motes = state.motes.filter((m) => m.age < m.life);

  // Pulses: expand, reap what the front crosses, fade at full reach.
  for (const pulse of state.pulses) {
    pulse.radius += PULSE.expandSpeed * dt;
    for (const wraith of state.wraiths) {
      if (wraith.dead || wraith.warn > 0 || pulse.reapedIds.has(wraith)) continue;
      const d = Math.hypot(wraith.x - pulse.x, wraith.y - pulse.y);
      if (Math.abs(d - pulse.radius) <= WRAITH.radius + PULSE.bandWidth / 2) {
        pulse.reapedIds.add(wraith);
        reapWraith(state, wraith, pulse);
      }
    }
  }
  state.pulses = state.pulses.filter((pulse) => pulse.radius <= PULSE.maxRadius);

  // Wraiths: warn, then hunt with a limited turn so a good pilot can slip past.
  for (const wraith of state.wraiths) {
    if (wraith.warn > 0) { wraith.warn -= dt; continue; }
    const want = Math.atan2(p.y - wraith.y, p.x - wraith.x);
    let diff = want - wraith.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const turn = Math.max(-WRAITH.turnRate * dt, Math.min(WRAITH.turnRate * dt, diff));
    wraith.heading += turn;
    wraith.wobble += dt * 3.1;
    const wob = Math.sin(wraith.wobble) * 0.35;
    wraith.x += Math.cos(wraith.heading + wob * 0.4) * wraith.speed * dt;
    wraith.y += Math.sin(wraith.heading + wob * 0.4) * wraith.speed * dt;
    if (p.invulnerable <= 0 && Math.hypot(wraith.x - p.x, wraith.y - p.y) < PLAYER.radius + wraith.radius - 3) {
      bitePlayer(state, wraith);
      if (state.screen !== SCREEN_PLAY) return;
    }
  }
  state.wraiths = state.wraiths.filter((w) => !w.dead);
}

function stepAmbient(state, dt) {
  // Title and game-over screens stay alive behind their text: motes drift on.
  for (const mote of state.motes) {
    mote.age += dt * 0.35;
    mote.x += mote.vx * dt;
    mote.y += mote.vy * dt;
    if (mote.x < 20 || mote.x > FIELD.width - 20) mote.vx *= -1;
    if (mote.y < FIELD.hudHeight + 16 || mote.y > FIELD.height - 20) mote.vy *= -1;
  }
  if (state.motes.length < 6 && state.rng() < dt * 0.5) spawnMote(state, true);
}

function stepFx(state, dt) {
  for (const particle of state.particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= Math.exp(-2.4 * dt);
    particle.vy *= Math.exp(-2.4 * dt);
  }
  state.particles = state.particles.filter((pt) => pt.age < pt.life);
  for (const f of state.floaters) {
    f.age += dt;
    f.y -= 34 * dt;
  }
  state.floaters = state.floaters.filter((f) => f.age < f.life);
  if (state.shake > 0) {
    state.shake = Math.max(0, state.shake - dt * 26);
    state.shakeX = range(state.rng, -state.shake, state.shake);
    state.shakeY = range(state.rng, -state.shake, state.shake);
  } else {
    state.shakeX = 0;
    state.shakeY = 0;
  }
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.6);
}

/** Advance the whole world by dt seconds. input: {x, y, pulse, pointer:{down,x,y}}. */
export function stepWorld(state, dt, input) {
  state.time += dt;
  if (state.screen === SCREEN_PLAY) stepPlay(state, dt, input);
  else stepAmbient(state, dt);
  // Reaped and scattered wraiths leave the field here, not only at the end of
  // stepPlay — the bite that ends a run returns from stepPlay early.
  if (state.wraiths.some((w) => w.dead)) state.wraiths = state.wraiths.filter((w) => !w.dead);
  if (state.screen === SCREEN_OVER) state.overSeconds += dt;
  stepFx(state, dt);
}
