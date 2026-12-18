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
  it('never queries for branded IP', () => {
    const banned = /marvel|dc comics|batman|pokemon|naruto|one piece|star wars|disney|fortnite|minecraft|call of duty|dragon ball|ghibli/i;
    for (const c of CATEGORIES) expect(c.query).not.toMatch(banned);
  });
});
