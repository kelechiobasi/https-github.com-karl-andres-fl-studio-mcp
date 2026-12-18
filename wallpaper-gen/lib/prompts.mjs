// Turns the category ingredients into a fixed, ordered list of prompts.
//
// Items are ordered subject by subject: the first 25 of a category cover all 25
// subjects once, the next 25 cover them again with other lighting, colours and
// framing, and so on. A pilot run can take the first few of each category and
// still see every kind of scene.

import { CATEGORIES } from './categories.mjs';
import { seedFor, shuffled } from './rng.mjs';

export const DEFAULT_PER_CATEGORY = 100;

const splitTags = (text) =>
  (text ?? '')
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

/** Pick entry `round` from a list shuffled once per subject. */
function pickForSubject(list, key, round) {
  const order = shuffled(list, key);
  return order[round % order.length];
}

/** Build the prompt items for one category. */
export function expandCategory(cat, count = DEFAULT_PER_CATEGORY) {
  const items = [];
  const total = cat.subjects.length;
  for (let i = 0; i < count; i++) {
    const s = i % total;
    const round = Math.floor(i / total);
    const [subject, subjectTags, opts = {}] = cat.subjects[s];
    const key = `${cat.id}:${s}`;

    const lightClass = opts.time ?? cat.defaultTime ?? 'any';
    const lightPool = cat.lights[lightClass];
    if (!lightPool) throw new Error(`${cat.id}: subject ${s} uses missing light class "${lightClass}"`);
    const [lightText, lightTags] = opts.light ? [opts.light, ''] : pickForSubject(lightPool, `light:${key}`, round);

    let paletteText = '';
    let paletteTags = '';
    if (typeof opts.palette === 'string') paletteText = opts.palette;
    else if (opts.palette !== false && cat.palettes) [paletteText, paletteTags] = pickForSubject(cat.palettes, `palette:${key}`, round);

    // Framings are a list, or lists keyed by light class with a `default`.
    // A subject can pin one framing (a string) or bring its own list.
    const framingPool = Array.isArray(cat.framings) ? cat.framings : cat.framings[lightClass] ?? cat.framings.default;
    const framing =
      typeof opts.framing === 'string' ? opts.framing : pickForSubject(opts.framing ?? framingPool, `framing:${key}`, round);
    const medium = opts.medium ?? pickForSubject(cat.medium, `medium:${key}`, round);

    const id = `${cat.id}-${String(i + 1).padStart(3, '0')}`;
    const prompt = [`${medium} of ${subject}.`, framing, lightText, paletteText, cat.finish, cat.exclude]
      .filter(Boolean)
      .join(' ');
    const tags = [...new Set([...splitTags(subjectTags), ...splitTags(lightTags), ...splitTags(paletteTags)])];

    items.push({ id, category: cat.id, index: i, subject: s, seed: seedFor(id), prompt, tags });
  }
  return items;
}

/** Build prompt items for every category (or the ids in `only`). */
export function buildPrompts({ perCategory = DEFAULT_PER_CATEGORY, only } = {}) {
  const cats = only ? CATEGORIES.filter((c) => only.includes(c.id)) : CATEGORIES;
  return cats.flatMap((cat) => expandCategory(cat, perCategory));
}

/**
 * Interleave categories so a run makes progress on every category at once:
 * the first item of each category, then the second of each, and so on.
 */
export function interleave(items) {
  const byCat = new Map();
  for (const item of items) {
    if (!byCat.has(item.category)) byCat.set(item.category, []);
    byCat.get(item.category).push(item);
  }
  const lists = [...byCat.values()];
  const out = [];
  for (let i = 0; out.length < items.length; i++) {
    for (const list of lists) if (i < list.length) out.push(list[i]);
  }
  return out;
}
