import { CATEGORIES } from '../data/categories';

/**
 * The app's wallpapers come from one catalog.json made by wallpaper-gen.
 * Image addresses follow a fixed pattern: <base>w/<id>/<file>.
 */

export type DownloadSize = '4k' | '1440' | '1080';

export type Wallpaper = {
  id: string;
  category: string;
  /** Size of the largest (4K) file. */
  width: number;
  height: number;
  avgColor: string;
  tags: string[];
  /** Small image for grids. */
  thumb: string;
  /** Full-screen preview (the 1080p file). */
  preview: string;
  files: Record<DownloadSize, string>;
};

export type CatalogCategory = { id: string; count: number; cover: Wallpaper };

export type Catalog = {
  generated: string;
  categories: CatalogCategory[];
  items: Wallpaper[];
  byCategory: Map<string, Wallpaper[]>;
  byId: Map<string, Wallpaper>;
};

export const DOWNLOAD_SIZES: { key: DownloadSize; label: string; width: number }[] = [
  { key: '4k', label: '4K', width: 2160 },
  { key: '1440', label: '1440p', width: 1440 },
  { key: '1080', label: '1080p', width: 1080 },
];

/** Pixel size of a download, from the full size of the wallpaper. */
export function sizeOf(w: Wallpaper, size: DownloadSize): { width: number; height: number } {
  const target = DOWNLOAD_SIZES.find((s) => s.key === size)!.width;
  if (target >= w.width) return { width: w.width, height: w.height };
  return { width: target, height: Math.round((w.height * target) / w.width) };
}

export type CatalogErrorCode = 'NO_URL' | 'NETWORK' | 'HTTP' | 'BAD_DATA';

const MESSAGES: Record<CatalogErrorCode, string> = {
  NO_URL: 'The wallpaper address is not set. Add EXPO_PUBLIC_CATALOG_URL to wallpaper-app/.env and restart.',
  NETWORK: "Couldn't connect. Check your internet connection and try again.",
  HTTP: 'The wallpaper server had a problem. Please try again.',
  BAD_DATA: 'The wallpaper list could not be read. Please try again later.',
};

export class CatalogError extends Error {
  code: CatalogErrorCode;
  constructor(code: CatalogErrorCode) {
    super(MESSAGES[code]);
    this.code = code;
  }
}

type RawItem = { id: string; c: string; w: number; h: number; col?: string; t?: unknown };
type RawCatalog = {
  version: number;
  generated?: string;
  files: Record<string, string>;
  categories: { id: string; count: number; cover: string }[];
  items: RawItem[];
};

const ID = /^[a-z0-9-]{1,64}$/;
const FILE = /^[a-z0-9.]{1,32}$/;
const HEX = /^#[0-9a-f]{6}$/i;

export function normalizeBase(base: string): string {
  return base.endsWith('/') ? base : `${base}/`;
}

/** Validate a downloaded catalog and turn it into wallpapers with full addresses. */
export function parseCatalog(data: unknown, base: string): Catalog {
  const raw = data as RawCatalog;
  if (!raw || raw.version !== 1 || !Array.isArray(raw.items) || !Array.isArray(raw.categories) || !raw.files) {
    throw new CatalogError('BAD_DATA');
  }
  const names = { thumb: raw.files.thumb, '1080': raw.files['1080'], '1440': raw.files['1440'], '4k': raw.files['4k'] };
  if (!Object.values(names).every((n) => typeof n === 'string' && FILE.test(n))) throw new CatalogError('BAD_DATA');

  const root = normalizeBase(base);
  const known = new Set(CATEGORIES.map((c) => c.id));
  const items: Wallpaper[] = [];
  for (const it of raw.items) {
    if (!it || typeof it.id !== 'string' || !ID.test(it.id) || !known.has(it.c)) continue;
    if (!(it.w > 0 && it.h > 0)) continue;
    const dir = `${root}w/${it.id}/`;
    items.push({
      id: it.id,
      category: it.c,
      width: it.w,
      height: it.h,
      avgColor: typeof it.col === 'string' && HEX.test(it.col) ? it.col : '#14141A',
      tags: Array.isArray(it.t) ? it.t.filter((t): t is string => typeof t === 'string').slice(0, 20) : [],
      thumb: dir + names.thumb,
      preview: dir + names['1080'],
      files: { '4k': dir + names['4k'], '1440': dir + names['1440'], '1080': dir + names['1080'] },
    });
  }

  const byId = new Map(items.map((w) => [w.id, w]));
  const byCategory = new Map<string, Wallpaper[]>();
  for (const w of items) {
    if (!byCategory.has(w.category)) byCategory.set(w.category, []);
    byCategory.get(w.category)!.push(w);
  }
  const categories: CatalogCategory[] = [];
  for (const c of CATEGORIES) {
    const list = byCategory.get(c.id);
    if (!list?.length) continue;
    const listed = raw.categories.find((x) => x?.id === c.id);
    categories.push({ id: c.id, count: list.length, cover: (listed && byId.get(listed.cover)) || list[0] });
  }
  return { generated: typeof raw.generated === 'string' ? raw.generated : '', categories, items, byCategory, byId };
}

export async function fetchCatalogJson(
  base: string | undefined = process.env.EXPO_PUBLIC_CATALOG_URL,
  fetchFn: typeof fetch = fetch
): Promise<unknown> {
  if (!base) throw new CatalogError('NO_URL');
  let res: Response;
  try {
    res = await fetchFn(`${normalizeBase(base)}catalog.json`, { headers: { Accept: 'application/json' } });
  } catch {
    throw new CatalogError('NETWORK');
  }
  if (!res.ok) throw new CatalogError('HTTP');
  try {
    return await res.json();
  } catch {
    throw new CatalogError('BAD_DATA');
  }
}

// Search ---------------------------------------------------------------------

const SYNONYMS = new Map<string, string>([
  ['gray', 'grey'],
  ['color', 'colour'],
  ['colors', 'colour'],
  ['northern lights', 'aurora'],
  ['galaxies', 'galaxy'],
]);

function searchText(w: Wallpaper): string {
  const title = CATEGORIES.find((c) => c.id === w.category)?.title ?? '';
  return `${title} ${w.category} ${w.tags.join(' ')}`.toLowerCase();
}

/** Split a query into words, with simple spelling and plural fixes. */
export function queryTerms(query: string): string[] {
  let q = query.toLowerCase().trim();
  for (const [from, to] of SYNONYMS) if (from.includes(' ')) q = q.split(from).join(to);
  return q
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((t) => SYNONYMS.get(t) ?? t);
}

/** Wallpapers whose category or tags contain every word of the query. */
export function searchCatalog(catalog: Catalog, query: string): Wallpaper[] {
  const terms = queryTerms(query);
  if (terms.length === 0) return [];
  return catalog.items.filter((w) => {
    const text = searchText(w);
    return terms.every((t) => text.includes(t) || (t.length > 3 && t.endsWith('s') && text.includes(t.slice(0, -1))));
  });
}
