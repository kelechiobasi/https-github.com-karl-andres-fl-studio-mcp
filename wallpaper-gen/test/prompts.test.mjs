import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES } from '../lib/categories.mjs';
import { buildPrompts, expandCategory, interleave } from '../lib/prompts.mjs';

// Brands, real places, studios and franchises that must never appear in a prompt.
const BANNED = [
  'ferrari', 'lamborghini', 'porsche', 'bmw', 'mercedes', 'audi', 'tesla', 'nissan', 'toyota', 'ford',
  'chevrolet', 'mclaren', 'bugatti', 'koenigsegg', 'pagani', 'aston martin', 'bentley', 'rolls', 'jaguar',
  'honda', 'subaru', 'mazda', 'dodge', 'jeep', 'land rover', 'volkswagen', 'dakar', 'playstation', 'xbox',
  'nintendo', 'razer', 'alienware', 'logitech', 'corsair', 'apple', 'iphone', 'samsung', 'nasa', 'spacex',
  'ghibli', 'miyazaki', 'shinkai', 'pixar', 'disney', 'marvel', 'star wars', 'pokemon', 'naruto', 'tokyo',
  'new york', 'paris', 'london', 'eiffel', 'hong kong', 'dubai', 'shanghai', 'golden gate', 'patagonia',
  'dolomite', 'yosemite', 'fuji', 'kyoto', 'venice', 'santorini', 'iceland', 'hawaii', 'blade runner',
  'cyberpunk 2077', 'tron', 'batman', 'gotham',
];

test('every category has 25 subjects and the light classes they need', () => {
  assert.equal(CATEGORIES.length, 20);
  for (const cat of CATEGORIES) {
    assert.equal(cat.subjects.length, 25, `${cat.id} subject count`);
    for (const [, , opts = {}] of cat.subjects) {
      const cls = opts.time ?? cat.defaultTime ?? 'any';
      if (!opts.light) assert.ok(cat.lights[cls]?.length >= 4, `${cat.id}: light class ${cls} needs 4+ entries`);
    }
    if (cat.palettes) assert.ok(cat.palettes.length >= 4, `${cat.id}: needs 4+ palettes`);
  }
});

test('category ids match the app categories', async () => {
  const ids = CATEGORIES.map((c) => c.id);
  assert.deepEqual(ids, [
    'cars', 'supercars', 'cinematic', 'gaming', 'anime', 'neon', 'space', 'nature', 'mountains', 'ocean',
    'city', 'abstract', 'amoled', 'minimal', 'animals', 'architecture', 'sunsets', 'rain', 'flowers', 'textures',
  ]);
});

test('builds 100 unique prompts per category with stable ids and seeds', () => {
  const items = buildPrompts();
  assert.equal(items.length, 2000);
  assert.equal(new Set(items.map((i) => i.id)).size, 2000);
  assert.equal(new Set(items.map((i) => i.prompt)).size, 2000, 'prompts must not repeat');
  assert.equal(items[0].id, 'cars-001');
  for (const item of items) {
    assert.ok(Number.isInteger(item.seed) && item.seed > 0 && item.seed < 2 ** 31, `${item.id} seed`);
    assert.ok(item.tags.length >= 1, `${item.id} tags`);
  }
});

test('is deterministic', () => {
  assert.deepEqual(buildPrompts({ perCategory: 30 }), buildPrompts({ perCategory: 30 }));
});

test('each subject gets different lighting on each of its four uses', () => {
  for (const cat of CATEGORIES) {
    const items = expandCategory(cat, 100);
    for (let s = 0; s < 25; s++) {
      const [, , opts = {}] = cat.subjects[s];
      if (opts.light) continue;
      const uses = items.filter((i) => i.subject === s);
      assert.equal(uses.length, 4);
      const lights = new Set(uses.map((u) => cat.lights[opts.time ?? cat.defaultTime ?? 'any'].find(([t]) => u.prompt.includes(t))?.[0]));
      assert.equal(lights.size, 4, `${cat.id} subject ${s} repeats a light`);
    }
  }
});

test('prompts contain no brands, real places or franchises and stay a sensible length', () => {
  for (const item of buildPrompts()) {
    const lower = item.prompt.toLowerCase();
    for (const word of BANNED) assert.ok(!new RegExp(`\\b${word}\\b`).test(lower), `${item.id} mentions "${word}"`);
    assert.ok(item.prompt.length < 900, `${item.id} prompt is ${item.prompt.length} chars`);
    assert.match(item.prompt, /Vertical phone wallpaper\./);
    assert.match(item.prompt, /no watermark\.$/);
  }
});

test('first 25 of each category cover every subject once', () => {
  for (const cat of CATEGORIES) {
    const first = expandCategory(cat, 25);
    assert.deepEqual(first.map((i) => i.subject), [...Array(25).keys()]);
  }
});

test('interleave alternates categories', () => {
  const items = interleave(buildPrompts({ perCategory: 2 }));
  assert.deepEqual(items.slice(0, 3).map((i) => i.id), ['cars-001', 'supercars-001', 'cinematic-001']);
  assert.equal(items[20].id, 'cars-002');
  assert.equal(items.length, 40);
});

test('every search suggestion in the app matches a prompt tag or a category title', async () => {
  const { default: suggestions } = await import('../../wallpaper-app/src/data/searchSuggestions.json', { with: { type: 'json' } });
  // Same synonym rules as searchCatalog in wallpaper-app/src/lib/catalog.ts.
  const synonyms = new Map([['gray', 'grey'], ['color', 'colour'], ['colors', 'colour'], ['galaxies', 'galaxy']]);
  const multi = new Map([['northern lights', 'aurora']]);
  const items = buildPrompts();
  const titles = CATEGORIES.map((c) => c.title.toLowerCase()).join(' ');
  const tags = new Set();
  for (const it of items) for (const t of it.tags) tags.add(t);
  const text = `${titles} ${[...tags].join(' ')}`;
  for (const raw of suggestions) {
    let s = raw.toLowerCase();
    for (const [from, to] of multi) s = s.split(from).join(to);
    const terms = s.split(/[^a-z0-9]+/).filter(Boolean).map((t) => synonyms.get(t) ?? t);
    assert.ok(terms.every((t) => text.includes(t)), `suggestion "${raw}" matches no prompt tag or category title`);
  }
});
