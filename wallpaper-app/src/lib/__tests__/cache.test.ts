import AsyncStorage from '@react-native-async-storage/async-storage';
import { getPhotos, resetMemoryCache, TTL_MS, MAX_PERSISTED } from '../cache';
import { Wallpaper } from '../pexels';

const result = (id: string) => ({ items: [{ id } as Wallpaper], hasMore: true });

beforeEach(async () => {
  await AsyncStorage.clear();
  resetMemoryCache();
});

describe('getPhotos cache', () => {
  it('serves a repeat request from cache', async () => {
    const fetcher = jest.fn(async () => result('a'));
    await getPhotos('cars', 1, { fetcher, now: 1000 });
    const again = await getPhotos('cars', 1, { fetcher, now: 2000 });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(again.items[0].id).toBe('a');
  });

  it('refetches when forced (pull to refresh)', async () => {
    const fetcher = jest.fn(async () => result('a'));
    await getPhotos('cars', 1, { fetcher, now: 1000 });
    await getPhotos('cars', 1, { fetcher, now: 2000, force: true });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('refetches after the cache expires', async () => {
    const fetcher = jest.fn(async () => result('a'));
    await getPhotos('cars', 1, { fetcher, now: 0 });
    await getPhotos('cars', 1, { fetcher, now: TTL_MS + 1 });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('keeps first pages across app restarts, deeper pages only in memory', async () => {
    const fetcher = jest.fn(async () => result('a'));
    await getPhotos('cars', 1, { fetcher, now: 0 });
    await getPhotos('cars', 2, { fetcher, now: 0 });
    resetMemoryCache(); // simulates the app being closed and reopened
    await getPhotos('cars', 1, { fetcher, now: 10 });
    await getPhotos('cars', 2, { fetcher, now: 10 });
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('caps stored first pages, dropping the oldest', async () => {
    const fetcher = jest.fn(async () => result('a'));
    for (let i = 0; i <= MAX_PERSISTED; i++) await getPhotos(`q${i}`, 1, { fetcher, now: i });
    resetMemoryCache();
    await getPhotos('q0', 1, { fetcher, now: 100 }); // oldest: evicted, refetched
    await getPhotos(`q${MAX_PERSISTED}`, 1, { fetcher, now: 100 }); // newest: still stored
    expect(fetcher).toHaveBeenCalledTimes(MAX_PERSISTED + 2);
  });

  it('ignores corrupt stored data', async () => {
    const fetcher = jest.fn(async () => result('fresh'));
    await getPhotos('cars', 1, { fetcher, now: 0 });
    resetMemoryCache();
    const keys = await AsyncStorage.getAllKeys();
    for (const k of keys) await AsyncStorage.setItem(k, '{broken');
    const r = await getPhotos('cars', 1, { fetcher, now: 10 });
    expect(r.items[0].id).toBe('fresh');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('does not cache failures', async () => {
    const fetcher = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(result('a'));
    await expect(getPhotos('cars', 1, { fetcher, now: 0 })).rejects.toThrow('offline');
    await expect(getPhotos('cars', 1, { fetcher, now: 1 })).resolves.toEqual(result('a'));
  });
});
