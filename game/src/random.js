// VOLT VAULT — random.js
// One job: a tiny seeded RNG (mulberry32) so screenshot presets and
// wave layouts are reproducible, plus small helpers built on it.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// A point inside the arena, at least `away` px from (x, y).
export function pointAway(rng, x, y, away, w, h, margin = 50) {
  for (let tries = 0; tries < 24; tries++) {
    const px = range(rng, margin, w - margin);
    const py = range(rng, margin, h - margin);
    const dx = px - x;
    const dy = py - y;
    if (dx * dx + dy * dy >= away * away) return { x: px, y: py };
  }
  return { x: range(rng, margin, w - margin), y: range(rng, margin, h - margin) };
}
