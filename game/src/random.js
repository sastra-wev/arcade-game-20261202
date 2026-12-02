// A tiny seeded random number generator (mulberry32). The world draws every random
// number from one of these, so a screenshot scene built from a seed is the same
// frame every time, while live play seeds from the clock.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random float in [min, max). */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Random point at least `margin` px inside a width x height box. */
export function pointIn(rng, width, height, margin) {
  return {
    x: range(rng, margin, width - margin),
    y: range(rng, margin, height - margin),
  };
}
