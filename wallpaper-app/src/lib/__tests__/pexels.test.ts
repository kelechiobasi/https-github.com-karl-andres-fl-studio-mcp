import { buildUrl, fetchPhotos, mergeUnique, toWallpaper, PexelsError, PexelsPhoto, Wallpaper } from '../pexels';

const photo = (over: Partial<PexelsPhoto> = {}): PexelsPhoto => ({
  id: 1,
  width: 3000,
  height: 4500,
  url: 'https://www.pexels.com/photo/1/',
  photographer: 'Ana',
  photographer_url: 'https://www.pexels.com/@ana',
  avg_color: '#222222',
  src: {
    original: 'https://images.pexels.com/1/orig.jpg',
    large2x: 'https://images.pexels.com/1/l2x.jpg',
    large: 'https://images.pexels.com/1/l.jpg',
    medium: 'https://images.pexels.com/1/m.jpg',
    portrait: 'https://images.pexels.com/1/p.jpg',
  },
  ...over,
});

const okResponse = (body: unknown) =>
  Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) } as Response);

describe('toWallpaper', () => {
  it('maps a portrait high-res photo', () => {
    const w = toWallpaper(photo())!;
    expect(w).toMatchObject({ id: '1', res: '4K', photographer: 'Ana', pageUrl: 'https://www.pexels.com/photo/1/' });
    expect(w.original).toBe('https://images.pexels.com/1/orig.jpg');
    expect(w.thumb).toBe('https://images.pexels.com/1/orig.jpg?auto=compress&cs=tinysrgb&h=650');
  });
  it('drops landscape photos', () => {
    expect(toWallpaper(photo({ width: 4000, height: 3000 }))).toBeNull();
  });
  it('drops low resolution photos', () => {
    expect(toWallpaper(photo({ width: 800, height: 1200 }))).toBeNull();
  });
});

describe('buildUrl', () => {
  it('requests portrait, large, 40 per page', () => {
    const u = new URL(buildUrl('neon city', 3));
    expect(u.origin + u.pathname).toBe('https://api.pexels.com/v1/search');
    expect(u.searchParams.get('query')).toBe('neon city');
    expect(u.searchParams.get('page')).toBe('3');
    expect(u.searchParams.get('per_page')).toBe('40');
    expect(u.searchParams.get('orientation')).toBe('portrait');
    expect(u.searchParams.get('size')).toBe('large');
  });
});

describe('fetchPhotos', () => {
  it('throws NO_KEY when key missing', async () => {
    await expect(fetchPhotos('cars', 1, jest.fn(), '')).rejects.toMatchObject({ code: 'NO_KEY' });
  });
  it('sends the key and filters results', async () => {
    const f = jest.fn(() =>
      okResponse({ photos: [photo(), photo({ id: 2, width: 500, height: 900 })], next_page: 'x' })
    );
    const r = await fetchPhotos('cars', 1, f as unknown as typeof fetch, 'KEY');
    expect((f.mock.calls[0] as unknown[])[1]).toEqual({ headers: { Authorization: 'KEY' } });
    expect(r.items.map((i) => i.id)).toEqual(['1']);
    expect(r.hasMore).toBe(true);
  });
  it('reports no more pages when next_page is absent', async () => {
    const f = jest.fn(() => okResponse({ photos: [] }));
    const r = await fetchPhotos('cars', 9, f as unknown as typeof fetch, 'KEY');
    expect(r.hasMore).toBe(false);
  });
  it('maps 429 to RATE_LIMIT', async () => {
    const f = jest.fn(() => Promise.resolve({ ok: false, status: 429 } as Response));
    await expect(fetchPhotos('cars', 1, f as unknown as typeof fetch, 'KEY')).rejects.toMatchObject({ code: 'RATE_LIMIT' });
  });
  it('maps 401 to NO_KEY', async () => {
    const f = jest.fn(() => Promise.resolve({ ok: false, status: 401 } as Response));
    await expect(fetchPhotos('cars', 1, f as unknown as typeof fetch, 'KEY')).rejects.toMatchObject({ code: 'NO_KEY' });
  });
  it('maps thrown fetch to NETWORK', async () => {
    const f = jest.fn(() => Promise.reject(new Error('offline')));
    const err = await fetchPhotos('cars', 1, f as unknown as typeof fetch, 'KEY').catch((e) => e);
    expect(err).toBeInstanceOf(PexelsError);
    expect(err.code).toBe('NETWORK');
  });
});

describe('mergeUnique', () => {
  it('keeps order and drops duplicate ids', () => {
    const a = [{ id: '1' }, { id: '2' }] as Wallpaper[];
    const b = [{ id: '2' }, { id: '3' }] as Wallpaper[];
    expect(mergeUnique(a, b).map((w) => w.id)).toEqual(['1', '2', '3']);
  });
});
