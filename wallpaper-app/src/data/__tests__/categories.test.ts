import { readFileSync } from 'fs';
import { join } from 'path';
import { CATEGORIES } from '../categories';

describe('CATEGORIES', () => {
  it('has 20 categories with unique ids', () => {
    expect(CATEGORIES).toHaveLength(20);
    expect(new Set(CATEGORIES.map((c) => c.id)).size).toBe(20);
  });
  it('includes the lookalike themes', () => {
    const titles = CATEGORIES.map((c) => c.title);
    expect(titles).toEqual(expect.arrayContaining(['Cinematic', 'Gaming Setups', 'Anime-style Landscapes', 'Cars']));
  });
  it('never names branded IP', () => {
    const banned = /marvel|dc comics|batman|pokemon|naruto|one piece|star wars|disney|fortnite|minecraft|call of duty|dragon ball|ghibli/i;
    for (const c of CATEGORIES) expect(c.title).not.toMatch(banned);
  });
  it('matches the generator categories, id for id and in order', () => {
    // The generator writes these ids into catalog.json; the app drops items whose category it doesn't know.
    const src = readFileSync(join(__dirname, '../../../../wallpaper-gen/lib/categories.mjs'), 'utf8');
    const ids = [...src.matchAll(/^ {4}id: '([a-z0-9-]+)',$/gm)].map((m) => m[1]);
    const titles = [...src.matchAll(/^ {4}title: '([^']+)',$/gm)].map((m) => m[1]);
    expect(ids).toEqual(CATEGORIES.map((c) => c.id));
    expect(titles).toEqual(CATEGORIES.map((c) => c.title));
  });
});
