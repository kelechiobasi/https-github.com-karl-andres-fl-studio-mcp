export type ResLabel = '4K' | '1440p' | '1080p';
export type ResFilter = 'all' | ResLabel;

const RANK: Record<ResLabel, number> = { '1080p': 1, '1440p': 2, '4K': 3 };

/** Label an image by its short side. Returns null below 1080p. */
export function classify(width: number, height: number): ResLabel | null {
  const short = Math.min(width, height);
  if (short >= 2160) return '4K';
  if (short >= 1440) return '1440p';
  if (short >= 1080) return '1080p';
  return null;
}

/** The filter is a minimum: '1440p' admits 1440p and 4K. */
export function meetsFilter(label: ResLabel, filter: ResFilter): boolean {
  return filter === 'all' || RANK[label] >= RANK[filter];
}
