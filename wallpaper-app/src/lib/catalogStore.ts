import AsyncStorage from '@react-native-async-storage/async-storage';
import { Catalog, CatalogError, fetchCatalogJson, parseCatalog } from './catalog';

/**
 * Keeps the catalog for the session and a copy on the device, so the app opens
 * instantly and still works offline with the wallpapers it has seen.
 * A saved copy younger than TTL_MS is used without asking the server.
 */
export const STORAGE_KEY = 'catalog:v1';
export const TTL_MS = 6 * 60 * 60 * 1000;

type Saved = { t: number; base: string; data: unknown };

let memory: { base: string; catalog: Catalog; t: number } | null = null;

export function resetCatalogMemory(): void {
  memory = null;
}

async function readSaved(): Promise<Saved | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const v = raw ? (JSON.parse(raw) as Saved) : null;
    return v && typeof v.t === 'number' && typeof v.base === 'string' ? v : null;
  } catch {
    return null;
  }
}

type Options = {
  force?: boolean;
  now?: number;
  base?: string;
  fetchJson?: (base: string | undefined) => Promise<unknown>;
};

export async function getCatalog({
  force = false,
  now = Date.now(),
  base = process.env.EXPO_PUBLIC_CATALOG_URL ?? '',
  fetchJson = fetchCatalogJson,
}: Options = {}): Promise<Catalog> {
  if (!force && memory && memory.base === base && now - memory.t < TTL_MS) return memory.catalog;

  const saved = await readSaved();
  const usable = saved && saved.base === base ? saved : null;
  if (!force && usable && now - usable.t < TTL_MS) {
    try {
      const catalog = parseCatalog(usable.data, base);
      memory = { base, catalog, t: usable.t };
      return catalog;
    } catch {
      // Fall through to a fresh download.
    }
  }

  try {
    const data = await fetchJson(base || undefined);
    const catalog = parseCatalog(data, base);
    memory = { base, catalog, t: now };
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ t: now, base, data } satisfies Saved)).catch(() => {});
    return catalog;
  } catch (e) {
    // Offline or server trouble: an older saved copy is better than nothing.
    if (usable && !(e instanceof CatalogError && e.code === 'NO_URL')) {
      try {
        const catalog = parseCatalog(usable.data, base);
        memory = { base, catalog, t: usable.t };
        return catalog;
      } catch {
        // Saved copy is unusable too.
      }
    }
    throw e;
  }
}
