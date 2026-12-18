import AsyncStorage from '@react-native-async-storage/async-storage';
import { CatalogError } from '../catalog';
import { getCatalog, resetCatalogMemory, STORAGE_KEY, TTL_MS } from '../catalogStore';

const base = 'http://10.0.0.5:8080/';
const data = {
  version: 1,
  generated: '2026-12-18T00:00:00Z',
  files: { thumb: 'thumb.webp', '1080': '1080.jpg', '1440': '1440.jpg', '4k': '4k.jpg' },
  categories: [{ id: 'cars', count: 1, cover: 'cars-001' }],
  items: [{ id: 'cars-001', c: 'cars', w: 2160, h: 4680 }],
};

beforeEach(() => {
  AsyncStorage.clear();
  resetCatalogMemory();
});

function counter(body: unknown) {
  let n = 0;
  const fn = async () => {
    n++;
    return body;
  };
  return { fn, calls: () => n };
}

describe('getCatalog', () => {
  it('fetches once and keeps the result in memory', async () => {
    const f = counter(data);
    await getCatalog({ base, fetchJson: f.fn });
    await getCatalog({ base, fetchJson: f.fn });
    expect(f.calls()).toBe(1);
  });

  it('saves to AsyncStorage so a fresh start uses it without the network', async () => {
    const f = counter(data);
    await getCatalog({ base, fetchJson: f.fn });
    const stored = JSON.parse((await AsyncStorage.getItem(STORAGE_KEY))!);
    expect(stored.base).toBe(base);
    expect(stored.data.items[0].id).toBe('cars-001');

    resetCatalogMemory();
    const f2 = counter(data);
    const cat = await getCatalog({ base, fetchJson: f2.fn });
    expect(f2.calls()).toBe(0);
    expect(cat.items[0].id).toBe('cars-001');
  });

  it('fetches again once the stored copy is older than TTL_MS', async () => {
    const f1 = counter(data);
    const t0 = 1_000_000;
    await getCatalog({ base, fetchJson: f1.fn, now: t0 });
    resetCatalogMemory();
    const f2 = counter(data);
    await getCatalog({ base, fetchJson: f2.fn, now: t0 + TTL_MS + 1 });
    expect(f2.calls()).toBe(1);
  });

  it('refetches when force is true', async () => {
    const f = counter(data);
    await getCatalog({ base, fetchJson: f.fn });
    await getCatalog({ base, fetchJson: f.fn, force: true });
    expect(f.calls()).toBe(2);
  });

  it('falls back to an older saved copy when the server is down', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ t: 0, base, data }));
    const f = async () => {
      throw new CatalogError('NETWORK');
    };
    const cat = await getCatalog({ base, fetchJson: f, now: TTL_MS + 1 });
    expect(cat.items[0].id).toBe('cars-001');
  });

  it('does not fall back when no base URL is set', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ t: 0, base, data }));
    const f = async () => {
      throw new CatalogError('NO_URL');
    };
    await expect(getCatalog({ base: '', fetchJson: f })).rejects.toMatchObject({ code: 'NO_URL' });
  });

  it('ignores a saved copy whose base URL has changed', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ t: Date.now(), base: 'http://old/', data }));
    const f = counter(data);
    await getCatalog({ base, fetchJson: f.fn });
    expect(f.calls()).toBe(1);
  });
});
