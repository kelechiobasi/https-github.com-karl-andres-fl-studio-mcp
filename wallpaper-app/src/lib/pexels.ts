import { classify, ResLabel } from './resolution';

export type PexelsPhoto = {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  avg_color: string | null;
  src: { original: string; large2x: string; large: string; medium: string; portrait: string };
};

export type Wallpaper = {
  id: string;
  width: number;
  height: number;
  res: ResLabel;
  thumb: string;
  full: string;
  original: string;
  photographer: string;
  photographerUrl: string;
  pageUrl: string;
  avgColor: string;
};

export type PexelsErrorCode = 'NO_KEY' | 'RATE_LIMIT' | 'HTTP' | 'NETWORK';

const MESSAGES: Record<PexelsErrorCode, string> = {
  NO_KEY: 'No valid Pexels API key. Add EXPO_PUBLIC_PEXELS_API_KEY to wallpaper-app/.env and restart.',
  RATE_LIMIT: 'Too many requests right now. Please try again shortly.',
  HTTP: 'The wallpaper service had a problem. Please try again.',
  NETWORK: "Couldn't connect. Check your internet connection and try again.",
};

export class PexelsError extends Error {
  code: PexelsErrorCode;
  constructor(code: PexelsErrorCode) {
    super(MESSAGES[code]);
    this.code = code;
  }
}

export const PER_PAGE = 40;

export function buildUrl(query: string, page: number): string {
  const params = new URLSearchParams({
    query,
    page: String(page),
    per_page: String(PER_PAGE),
    orientation: 'portrait',
    size: 'large',
  });
  return `https://api.pexels.com/v1/search?${params.toString()}`;
}

export function toWallpaper(p: PexelsPhoto): Wallpaper | null {
  if (p.height <= p.width) return null;
  const res = classify(p.width, p.height);
  if (!res) return null;
  // Grid thumbnails and full-screen previews are resized by the Pexels CDN;
  // "original" is the true full-resolution file used for downloads.
  const thumb = `${p.src.original}?auto=compress&cs=tinysrgb&h=650`;
  const full = `${p.src.original}?auto=compress&cs=tinysrgb&h=2400`;
  return {
    id: String(p.id),
    width: p.width,
    height: p.height,
    res,
    thumb,
    full,
    original: p.src.original,
    photographer: p.photographer,
    photographerUrl: p.photographer_url,
    pageUrl: p.url,
    avgColor: p.avg_color ?? '#111111',
  };
}

export async function fetchPhotos(
  query: string,
  page: number,
  fetchFn: typeof fetch = fetch,
  apiKey: string | undefined = process.env.EXPO_PUBLIC_PEXELS_API_KEY
): Promise<{ items: Wallpaper[]; hasMore: boolean }> {
  if (!apiKey) throw new PexelsError('NO_KEY');
  let res: Response;
  try {
    res = await fetchFn(buildUrl(query, page), { headers: { Authorization: apiKey } });
  } catch {
    throw new PexelsError('NETWORK');
  }
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new PexelsError('NO_KEY');
    if (res.status === 429) throw new PexelsError('RATE_LIMIT');
    throw new PexelsError('HTTP');
  }
  const body = (await res.json()) as { photos?: PexelsPhoto[]; next_page?: string };
  const items = (body.photos ?? []).map(toWallpaper).filter((w): w is Wallpaper => w !== null);
  return { items, hasMore: Boolean(body.next_page) };
}

export function mergeUnique(a: Wallpaper[], b: Wallpaper[]): Wallpaper[] {
  const seen = new Set(a.map((w) => w.id));
  return [...a, ...b.filter((w) => !seen.has(w.id) && (seen.add(w.id), true))];
}
