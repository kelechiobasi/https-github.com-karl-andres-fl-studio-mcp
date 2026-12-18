import {
  CatalogError,
  DOWNLOAD_SIZES,
  fetchCatalogJson,
  normalizeBase,
  parseCatalog,
  queryTerms,
  searchCatalog,
  sizeOf,
} from '../catalog';

const base = 'http://10.0.0.5:8080/';

const raw = {
  version: 1,
  generated: '2026-12-18T00:00:00Z',
  files: { thumb: 'thumb.webp', '1080': '1080.jpg', '1440': '1440.jpg', '4k': '4k.jpg' },
  categories: [
    { id: 'cars', count: 2, cover: 'cars-001' },
    { id: 'space', count: 1, cover: 'space-001' },
  ],
  items: [
    { id: 'cars-001', c: 'cars', w: 2160, h: 4680, col: '#112233', t: ['red', 'sports car', 'studio'] },
    { id: 'cars-002', c: 'cars', w: 2160, h: 4680, col: '#001122', t: ['blue', 'coupe'] },
    { id: 'space-001', c: 'space', w: 2160, h: 4680, col: '#000000', t: ['galaxy', 'stars'] },
  ],
};

describe('normalizeBase', () => {
  it('adds a trailing slash when missing', () => {
    expect(normalizeBase('http://a/b')).toBe('http://a/b/');
    expect(normalizeBase('http://a/b/')).toBe('http://a/b/');
  });
});

describe('parseCatalog', () => {
  it('builds wallpapers with full URLs for every file and the cover', () => {
    const cat = parseCatalog(raw, base);
    expect(cat.items).toHaveLength(3);
    const w = cat.byId.get('cars-001')!;
    expect(w.thumb).toBe('http://10.0.0.5:8080/w/cars-001/thumb.webp');
    expect(w.preview).toBe('http://10.0.0.5:8080/w/cars-001/1080.jpg');
    expect(w.files['4k']).toBe('http://10.0.0.5:8080/w/cars-001/4k.jpg');
    expect(w.avgColor).toBe('#112233');
    expect(cat.categories.find((c) => c.id === 'cars')!.cover.id).toBe('cars-001');
    expect(cat.byCategory.get('cars')!.map((x) => x.id)).toEqual(['cars-001', 'cars-002']);
  });

  it('refuses the wrong shape or version', () => {
    expect(() => parseCatalog({ version: 2, files: raw.files, categories: [], items: [] }, base)).toThrow(CatalogError);
    expect(() => parseCatalog({ version: 1, files: { thumb: '../x' }, categories: [], items: [] }, base)).toThrow(CatalogError);
    expect(() => parseCatalog(null, base)).toThrow(CatalogError);
  });

  it('drops items with bad ids, unknown categories or non-positive sizes', () => {
    const bad = {
      ...raw,
      items: [
        { id: '../hack', c: 'cars', w: 2160, h: 4680 },
        { id: 'cars-003', c: 'unknown-cat', w: 2160, h: 4680 },
        { id: 'cars-004', c: 'cars', w: 0, h: 10 },
        { id: 'cars-005', c: 'cars', w: 2160, h: 4680 },
      ],
    };
    const cat = parseCatalog(bad, base);
    expect(cat.items.map((x) => x.id)).toEqual(['cars-005']);
  });

  it('skips categories with no items and falls back when the cover is missing', () => {
    const r2 = { ...raw, categories: [{ id: 'cars', count: 1, cover: 'missing' }], items: raw.items.filter((i) => i.c === 'cars') };
    const cat = parseCatalog(r2, base);
    expect(cat.categories.map((c) => c.id)).toEqual(['cars']);
    expect(cat.categories[0].cover.id).toBe('cars-001');
  });

  it('keeps categories in CATEGORIES order, not the file order', () => {
    const r2 = { ...raw, categories: [{ id: 'space', count: 1, cover: 'space-001' }, { id: 'cars', count: 2, cover: 'cars-001' }] };
    const cat = parseCatalog(r2, base);
    expect(cat.categories.map((c) => c.id)).toEqual(['cars', 'space']);
  });

  it('uses a safe placeholder for a bad colour', () => {
    const cat = parseCatalog({ ...raw, items: [{ id: 'cars-x', c: 'cars', w: 100, h: 200, col: 'not-a-colour' }] }, base);
    expect(cat.items[0].avgColor).toBe('#14141A');
  });
});

describe('sizeOf', () => {
  const w = parseCatalog(raw, base).byId.get('cars-001')!;
  it('scales to the target width, keeping the aspect ratio', () => {
    expect(sizeOf(w, '4k')).toEqual({ width: 2160, height: 4680 });
    expect(sizeOf(w, '1440')).toEqual({ width: 1440, height: 3120 });
    expect(sizeOf(w, '1080')).toEqual({ width: 1080, height: 2340 });
  });
  it('never upscales', () => {
    const small = parseCatalog({ ...raw, items: [{ id: 's', c: 'cars', w: 1200, h: 2600 }] }, base).items[0];
    expect(sizeOf(small, '4k')).toEqual({ width: 1200, height: 2600 });
  });
  it('has one entry per DownloadSize', () => {
    expect(DOWNLOAD_SIZES.map((s) => s.key)).toEqual(['4k', '1440', '1080']);
  });
});

describe('searchCatalog', () => {
  const cat = parseCatalog(raw, base);
  it('matches on tags and the category title', () => {
    expect(searchCatalog(cat, 'red').map((x) => x.id)).toEqual(['cars-001']);
    expect(searchCatalog(cat, 'Cars').map((x) => x.id).sort()).toEqual(['cars-001', 'cars-002']);
    expect(searchCatalog(cat, 'galaxy').map((x) => x.id)).toEqual(['space-001']);
  });
  it('needs every word of the query to match', () => {
    expect(searchCatalog(cat, 'red car').map((x) => x.id)).toEqual(['cars-001']);
    expect(searchCatalog(cat, 'red galaxy').map((x) => x.id)).toEqual([]);
  });
  it('handles common plural and spelling variants', () => {
    expect(searchCatalog(cat, 'galaxies').map((x) => x.id)).toEqual(['space-001']);
    expect(searchCatalog(cat, 'stars').map((x) => x.id)).toEqual(['space-001']);
  });
  it('returns [] for an empty query', () => {
    expect(searchCatalog(cat, '')).toEqual([]);
    expect(searchCatalog(cat, '   ')).toEqual([]);
  });
});

describe('queryTerms', () => {
  it('splits, lowercases and maps synonyms', () => {
    expect(queryTerms('Red Cars!')).toEqual(['red', 'cars']);
    expect(queryTerms('gray')).toEqual(['grey']);
    expect(queryTerms('northern lights')).toEqual(['aurora']);
  });
});

describe('fetchCatalogJson', () => {
  const makeRes = (init: { ok: boolean; status?: number; body?: unknown; throwOnJson?: boolean }) =>
    ({
      ok: init.ok,
      status: init.status ?? (init.ok ? 200 : 500),
      json: () => (init.throwOnJson ? Promise.reject(new Error('bad')) : Promise.resolve(init.body ?? {})),
    } as unknown as Response);

  it('throws NO_URL when nothing is set', async () => {
    await expect(fetchCatalogJson(undefined, (() => Promise.resolve(makeRes({ ok: true }))) as typeof fetch)).rejects.toMatchObject({ code: 'NO_URL' });
  });
  it('turns a thrown fetch into a NETWORK error', async () => {
    const f = (() => Promise.reject(new Error('offline'))) as unknown as typeof fetch;
    await expect(fetchCatalogJson(base, f)).rejects.toMatchObject({ code: 'NETWORK' });
  });
  it('turns a non-ok response into an HTTP error', async () => {
    const f = (() => Promise.resolve(makeRes({ ok: false, status: 503 }))) as unknown as typeof fetch;
    await expect(fetchCatalogJson(base, f)).rejects.toMatchObject({ code: 'HTTP' });
  });
  it('turns bad JSON into a BAD_DATA error', async () => {
    const f = (() => Promise.resolve(makeRes({ ok: true, throwOnJson: true }))) as unknown as typeof fetch;
    await expect(fetchCatalogJson(base, f)).rejects.toMatchObject({ code: 'BAD_DATA' });
  });
  it('returns the parsed body on success and asks for catalog.json', async () => {
    let asked = '';
    const f = ((url: string) => {
      asked = url;
      return Promise.resolve(makeRes({ ok: true, body: raw }));
    }) as unknown as typeof fetch;
    await expect(fetchCatalogJson(base, f)).resolves.toMatchObject({ version: 1 });
    expect(asked).toBe('http://10.0.0.5:8080/catalog.json');
  });
});
