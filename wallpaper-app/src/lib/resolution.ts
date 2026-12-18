export type ResLabel = '4K' | '1440p' | '1080p';

/** Label an image by its short side. Returns null below 1080p. */
export function classify(width: number, height: number): ResLabel | null {
  const short = Math.min(width, height);
  if (short >= 2160) return '4K';
  if (short >= 1440) return '1440p';
  if (short >= 1080) return '1080p';
  return null;
}
