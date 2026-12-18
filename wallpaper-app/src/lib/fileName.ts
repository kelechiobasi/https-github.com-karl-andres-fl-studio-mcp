/** Gallery file name for a wallpaper, keeping the original image format (jpeg/png/webp). */
export function fileNameFor(id: string, url: string): string {
  const ext = url.split('?')[0].match(/\.(jpe?g|png|webp)$/i)?.[1]?.toLowerCase() ?? 'jpg';
  return `vivid-walls-${id}.${ext}`;
}
