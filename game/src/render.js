// STARMAW's renderer: every pixel the game draws. A deep-space field with a
// three-layer starfield and soft nebulae; the Maw a glowing orb with a rotating
// toothed ring; motes as warm gold light; wraiths as red shards with one bright
// eye. The HUD keeps the arcade contract: score across the top, lives in the
// corner, the wave number opposite, and a game over that shows the final score.

import { FIELD, PLAYER, MOTE, PULSE, WAVE, COLORS } from './config.js';
import { makeRng } from './random.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_OVER } from './world.js';
const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
const MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace';

// The starfield is set dressing: fixed stars from a fixed seed, so every frame
// and every screenshot shows the same sky.
const sky = (() => {
  const rng = makeRng(20261201);
  const stars = [];
  for (let i = 0; i < 170; i += 1) {
    stars.push({
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      r: 0.6 + rng() * 1.7,
      layer: Math.floor(rng() * 3),
      phase: rng() * Math.PI * 2,
    });
  }
  const nebulae = [
    { x: 240, y: 210, r: 330, color: COLORS.nebulaA },
    { x: 1030, y: 480, r: 380, color: COLORS.nebulaB },
    { x: 760, y: 130, r: 260, color: COLORS.nebulaC },
    { x: 420, y: 620, r: 300, color: COLORS.nebulaB },
  ];
  return { stars, nebulae };
})();

function drawBackground(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, COLORS.spaceTop);
  grad.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const neb of sky.nebulae) {
    const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
    g.addColorStop(0, neb.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
  }
  for (const star of sky.stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(state.time * (0.6 + star.layer * 0.5) + star.phase);
    ctx.globalAlpha = (0.25 + star.layer * 0.3) * twinkle;
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMote(ctx, state, mote) {
  const dying = mote.life - mote.age < 2;
  if (dying && Math.sin(state.time * 16 + mote.phase) > 0.2) return; // last-seconds blink
  const scale = 1 + 0.16 * Math.sin(state.time * 3.2 + mote.phase);
  const r = mote.radius * scale;
  const halo = ctx.createRadialGradient(mote.x, mote.y, 0, mote.x, mote.y, r * 3.1);
  halo.addColorStop(0, 'rgba(255, 181, 46, 0.55)');
  halo.addColorStop(1, 'rgba(255, 181, 46, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(mote.x, mote.y, r * 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.moteGlow;
  ctx.beginPath();
  ctx.arc(mote.x, mote.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.moteCore;
  ctx.beginPath();
  ctx.arc(mote.x, mote.y, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

function drawWraith(ctx, state, wraith) {
  ctx.save();
  ctx.translate(wraith.x, wraith.y);
  if (wraith.warn > 0) {
    // Fair warning: a dashed ring and a ghost of the shard before it can bite.
    const t = 1 - wraith.warn / 0.6;
    ctx.globalAlpha = 0.35 + 0.4 * t;
    ctx.strokeStyle = COLORS.danger;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, wraith.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.25 + 0.45 * t;
  }
  ctx.rotate(wraith.heading);
  const r = wraith.radius;
  ctx.beginPath();
  ctx.moveTo(r + 5, 0);
  ctx.lineTo(-r * 0.4, -r * 0.62);
  ctx.lineTo(-r - 4, -r * 1.05);
  ctx.lineTo(-r * 0.55, 0);
  ctx.lineTo(-r - 4, r * 1.05);
  ctx.lineTo(-r * 0.4, r * 0.62);
  ctx.closePath();
  ctx.fillStyle = COLORS.wraithDark;
  ctx.fill();
  ctx.strokeStyle = COLORS.wraithBody;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = COLORS.wraithEye;
  ctx.beginPath();
  ctx.arc(r * 0.25, 0, 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx, state) {
  const p = state.player;
  if (state.screen === SCREEN_OVER) return; // the Maw is gone; its burst says so
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.invulnerable > 0 && Math.sin(state.time * 22) > 0) ctx.globalAlpha = 0.35;
  const r = PLAYER.radius;
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 3.4);
  halo.addColorStop(0, 'rgba(25, 211, 255, 0.5)');
  halo.addColorStop(1, 'rgba(25, 211, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 3.4, 0, Math.PI * 2);
  ctx.fill();
  // The toothed maw ring, forever turning.
  ctx.strokeStyle = COLORS.mawGlow;
  ctx.lineWidth = 4;
  const teeth = 9;
  for (let i = 0; i < teeth; i += 1) {
    const a0 = state.time * 1.7 + (i / teeth) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 3, a0, a0 + 0.42);
    ctx.stroke();
  }
  const core = ctx.createRadialGradient(-4, -5, 1, 0, 0, r);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.45, COLORS.mawCore);
  core.addColorStop(1, COLORS.mawRing);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  // The mouth: a dark wedge facing the way the Maw swims.
  ctx.rotate(p.angle);
  ctx.fillStyle = 'rgba(3, 20, 34, 0.88)';
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.arc(2, 0, r * 0.62, -0.62, 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Pulse charge: a thin arc that fills as the next pulse readies.
  const ready = 1 - Math.max(0, p.pulseCooldown) / PULSE.cooldownSeconds;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.strokeStyle = ready >= 1 ? COLORS.pulse : 'rgba(125, 249, 255, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER.radius + 10, -Math.PI / 2, -Math.PI / 2 + ready * Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawPulse(ctx, pulse) {
  const t = pulse.radius / PULSE.maxRadius;
  ctx.save();
  ctx.globalAlpha = 0.9 * (1 - t * 0.75);
  ctx.strokeStyle = COLORS.pulse;
  ctx.lineWidth = PULSE.lineWidth * (1 - t * 0.5);
  ctx.shadowColor = COLORS.pulse;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 0.1 * (1 - t);
  ctx.fillStyle = COLORS.pulse;
  ctx.beginPath();
  ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, state) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    ctx.font = `700 ${f.size}px ${MONO}`;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 6, 18, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.hudHeight);
  ctx.fillStyle = 'rgba(125, 249, 255, 0.25)';
  ctx.fillRect(0, FIELD.hudHeight - 1, FIELD.width, 1);

  // Lives, top-left corner: one small maw per life left.
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 24, 20);
  for (let i = 0; i < state.lives; i += 1) {
    const x = 34 + i * 26;
    const y = 42;
    const g = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, 9);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, COLORS.mawCore);
    g.addColorStop(1, COLORS.mawRing);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 8.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Score across the top, centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('SCORE', FIELD.width / 2, 20);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = `700 30px ${MONO}`;
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 52);
  if (state.chainSteps > 0) {
    const mult = (1 + state.chainSteps * MOTE.chainStep).toFixed(2).replace(/\.?0+$/, '');
    ctx.fillStyle = COLORS.gold;
    ctx.font = `700 15px ${MONO}`;
    ctx.fillText(`CHAIN x${mult}`, FIELD.width / 2, FIELD.hudHeight + 24);
  }

  // Wave, top-right corner, with the best score beneath it.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('WAVE', FIELD.width - 24, 20);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = `700 30px ${MONO}`;
  ctx.fillText(state.wave > 0 ? String(state.wave) : '—', FIELD.width - 24, 52);
  if (state.best > 0) {
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = `600 12px ${MONO}`;
    ctx.fillText(`BEST ${state.best}`, FIELD.width - 24, FIELD.hudHeight + 24);
  }
  ctx.restore();
}

function drawWaveBanner(ctx, state) {
  if (state.screen !== SCREEN_PLAY || state.phase !== 'banner') return;
  const t = 1 - Math.max(0, state.phaseTimer) / WAVE.bannerSeconds;
  const alpha = t < 0.15 ? t / 0.15 : t > 0.7 ? Math.max(0, (1 - t) / 0.3) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = `800 64px ${FONT}`;
  ctx.shadowColor = COLORS.mawGlow;
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#eafcff';
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.font = `600 17px ${FONT}`;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(state.wave === 1 ? 'eat the light · do not let them touch you' : 'they come faster now', FIELD.width / 2, 282);
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  const cx = FIELD.width / 2;
  ctx.font = `800 118px ${FONT}`;
  ctx.shadowColor = COLORS.mawGlow;
  ctx.shadowBlur = 44;
  const grad = ctx.createLinearGradient(0, 150, 0, 270);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, COLORS.mawCore);
  grad.addColorStop(1, COLORS.mawRing);
  ctx.fillStyle = grad;
  ctx.fillText('STARMAW', cx, 252);
  ctx.shadowBlur = 0;
  ctx.font = `600 21px ${FONT}`;
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('E A T   T H E   L I G H T   ·   P U L S E   T H E   D A R K', cx, 300);

  ctx.font = `400 18px ${FONT}`;
  ctx.fillStyle = COLORS.hudText;
  const lines = [
    'Swim with WASD or the arrow keys — or hold the mouse and the Maw follows.',
    'Eat gold motes to build your CHAIN. Wraiths hunt you in waves.',
    'SPACE or click: spend your PULSE. The ring reaps every wraith it crosses —',
    'one pulse, many kills, pays a combo. Let them close in… if you dare.',
    'Three lives. A bonus life at 1,500 · 4,000 · 8,000.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, cx, 372 + i * 27));

  if (state.time % 1.15 < 0.85) {
    ctx.font = `700 24px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS ENTER', cx, 580);
  }
  ctx.font = `400 13px ${FONT}`;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('an original arcade game · one screen · no mercy', cx, 668);
  ctx.restore();
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 3, 10, 0.74)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  const cx = FIELD.width / 2;
  ctx.font = `800 84px ${FONT}`;
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 36;
  ctx.fillStyle = '#ffd9e0';
  ctx.fillText('GAME OVER', cx, 238);
  ctx.shadowBlur = 0;
  ctx.font = `600 18px ${FONT}`;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('the maw goes dark', cx, 276);

  ctx.fillStyle = COLORS.hudDim;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('FINAL SCORE', cx, 348);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 64px ${MONO}`;
  ctx.fillText(String(state.score).padStart(6, '0'), cx, 416);
  ctx.font = `600 18px ${MONO}`;
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(`WAVE ${state.wave}   ·   BEST ${Math.max(state.best, state.score)}`, cx, 458);
  ctx.font = `400 15px ${FONT}`;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`${state.stats.eaten} motes eaten · ${state.stats.reaped} wraiths reaped`, cx, 488);

  if (state.overSeconds > 0.6 && state.overSeconds % 1.15 < 0.85) {
    ctx.font = `700 22px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS ENTER TO REAP AGAIN', cx, 566);
  }
  ctx.restore();
}

function drawDamageFlash(ctx, state) {
  if (state.flash <= 0) return;
  const g = ctx.createRadialGradient(
    FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.32,
    FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.78,
  );
  g.addColorStop(0, 'rgba(255, 40, 70, 0)');
  g.addColorStop(1, `rgba(255, 40, 70, ${0.5 * state.flash})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

/** Draw one whole frame: field, then entities, then the HUD and any screen over it. */
export function renderGame(ctx, state) {
  ctx.save();
  ctx.translate(state.shakeX, state.shakeY);
  drawBackground(ctx, state);
  for (const mote of state.motes) drawMote(ctx, state, mote);
  for (const pulse of state.pulses) drawPulse(ctx, pulse);
  for (const wraith of state.wraiths) drawWraith(ctx, state, wraith);
  // No Maw on the title screen: it sat in the middle of the instructions.
  if (state.screen !== SCREEN_TITLE) drawPlayer(ctx, state);
  drawParticles(ctx, state);
  drawFloaters(ctx, state);
  ctx.restore();
  drawDamageFlash(ctx, state);
  if (state.screen !== SCREEN_TITLE) drawHud(ctx, state);
  drawWaveBanner(ctx, state);
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (state.screen === SCREEN_OVER) drawGameOver(ctx, state);
}
