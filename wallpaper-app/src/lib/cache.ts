import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchPhotos, Wallpaper } from './pexels';

/**
 * Response cache for Pexels searches (Pexels recommends caching to stay within the API quota).
 * Every page is kept in memory for the session; first pages (opened every time someone taps a
 * category) are also kept on the device, capped at MAX_PERSISTED, so reopening the app is instant.
 */
export type PhotosPage = { items: Wallpaper[]; hasMore: boolean };
type Entry = PhotosPage & { t: number };
type IndexItem = { k: string; t: number };

export const TTL_MS = 6 * 60 * 60 * 1000;
export const MAX_PERSISTED = 40;
const PREFIX = 'pexels-cache:v1:';
const INDEX_KEY = `${PREFIX}index`;

const memory = new Map<string, Entry>();

export function resetMemoryCache(): void {
  memory.clear();
}

const keyFor = (query: string, page: number) => `${PREFIX}${page}:${query.trim().toLowerCase()}`;

function parse<T>(raw: string | null, valid: (v: unknown) => boolean): T | undefined {
  if (!raw) return undefined;
  try {
    const v: unknown = JSON.parse(raw);
    return valid(v) ? (v as T) : undefined;
  } catch {
    return undefined;
  }
}

const isEntry = (v: unknown) => {
  const e = v as Entry;
  return !!e && typeof e.t === 'number' && Array.isArray(e.items) && typeof e.hasMore === 'boolean';
};

async function persist(key: string, entry: Entry): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(entry));
  const index = (parse<IndexItem[]>(await AsyncStorage.getItem(INDEX_KEY), Array.isArray) ?? []).filter((i) => i.k !== key);
  index.push({ k: key, t: entry.t });
  index.sort((a, b) => a.t - b.t);
  const evicted = index.splice(0, Math.max(0, index.length - MAX_PERSISTED));
  if (evicted.length) await AsyncStorage.multiRemove(evicted.map((i) => i.k));
  await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(index));
}

type Options = {
  force?: boolean;
  now?: number;
  fetcher?: (query: string, page: number) => Promise<PhotosPage>;
};

export async function getPhotos(
  query: string,
  page: number,
  { force = false, now = Date.now(), fetcher = fetchPhotos }: Options = {}
): Promise<PhotosPage> {
  const key = keyFor(query, page);
  if (!force) {
    let hit = memory.get(key);
    if (!hit && page === 1) hit = parse<Entry>(await AsyncStorage.getItem(key).catch(() => null), isEntry);
    if (hit && now - hit.t < TTL_MS) {
      memory.set(key, hit);
      return { items: hit.items, hasMore: hit.hasMore };
    }
  }
  const fresh = await fetcher(query, page);
  const entry: Entry = { ...fresh, t: now };
  memory.set(key, entry);
  if (page === 1) await persist(key, entry).catch(() => {});
  return fresh;
}
