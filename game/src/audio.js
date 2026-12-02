// STARMAW's sound: small synthesized effects from one WebAudio context, no audio
// files. The context is created on the first key press or click (browsers refuse
// sound before a gesture), and every call is safe when there is no context yet.

let ctx = null;
let master = null;

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

/** One oscillator note with a quick envelope; `slide` bends the pitch across the note. */
function tone({ type = 'sine', from = 440, to = null, seconds = 0.12, volume = 1, delay = 0 }) {
  if (!ctx || !master) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + seconds);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(master);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

/** A mote eaten: a bright ping that climbs with the chain multiplier. */
export function soundEat(chainSteps) {
  const base = 520 * Math.pow(1.059, Math.min(chainSteps, 10));
  tone({ type: 'sine', from: base, to: base * 1.5, seconds: 0.11, volume: 0.8 });
  tone({ type: 'triangle', from: base * 2, seconds: 0.07, volume: 0.3 });
}

/** The pulse: a falling saw sweep with a sine thump under it. */
export function soundPulse() {
  tone({ type: 'sawtooth', from: 880, to: 90, seconds: 0.32, volume: 0.7 });
  tone({ type: 'sine', from: 160, to: 40, seconds: 0.3, volume: 1 });
}

/** A wraith reaped by the pulse: a short metallic tick, higher per combo step. */
export function soundReap(combo) {
  const base = 300 + combo * 60;
  tone({ type: 'square', from: base, to: base * 0.6, seconds: 0.08, volume: 0.35 });
}

/** The Maw is bitten: a harsh descending buzz. */
export function soundHit() {
  tone({ type: 'square', from: 220, to: 55, seconds: 0.3, volume: 0.9 });
  tone({ type: 'sawtooth', from: 110, to: 30, seconds: 0.34, volume: 0.7 });
}

/** A new wave arrives: two low horn notes. */
export function soundWave() {
  tone({ type: 'triangle', from: 196, seconds: 0.16, volume: 0.8 });
  tone({ type: 'triangle', from: 294, seconds: 0.22, volume: 0.8, delay: 0.13 });
}

/** An extra life: a small rising arpeggio. */
export function soundExtraLife() {
  tone({ type: 'sine', from: 523, seconds: 0.1, volume: 0.7 });
  tone({ type: 'sine', from: 659, seconds: 0.1, volume: 0.7, delay: 0.09 });
  tone({ type: 'sine', from: 784, seconds: 0.16, volume: 0.8, delay: 0.18 });
}

export function soundGameOver() {
  tone({ type: 'triangle', from: 392, to: 380, seconds: 0.22, volume: 0.8 });
  tone({ type: 'triangle', from: 311, to: 300, seconds: 0.22, volume: 0.8, delay: 0.2 });
  tone({ type: 'triangle', from: 233, to: 110, seconds: 0.5, volume: 0.9, delay: 0.4 });
}

export function soundStart() {
  tone({ type: 'sine', from: 262, seconds: 0.09, volume: 0.7 });
  tone({ type: 'sine', from: 392, seconds: 0.09, volume: 0.7, delay: 0.08 });
  tone({ type: 'sine', from: 523, seconds: 0.14, volume: 0.8, delay: 0.16 });
}
