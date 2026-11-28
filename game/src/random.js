// A small seeded random generator (mulberry32): the same seed gives the
// same run, which is what makes the screenshot scenes repeatable.
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A deterministic integer in [min, max] from the same generator.
export function intBetween(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

export function weighted(random, entries) {
  let total = 0;
  for (const [w] of entries) total += w;
  let roll = random() * total;
  for (const [w, value] of entries) {
    roll -= w;
    if (roll <= 0) return value;
  }
  return entries[entries.length - 1][1];
}
