// Small deterministic helpers so the same prompt list comes out every time.

/** FNV-1a 32-bit hash of a string. */
export function hash32(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Mulberry32 pseudo-random generator seeded from a string. Returns floats in [0, 1). */
export function rngFor(key) {
  let a = hash32(key);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A shuffled copy of `list`, the same every time for the same key. */
export function shuffled(list, key) {
  const out = list.slice();
  const rand = rngFor(key);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A positive 31-bit image seed derived from an id. */
export function seedFor(id) {
  return (hash32(`seed:${id}`) % 2147483646) + 1;
}
