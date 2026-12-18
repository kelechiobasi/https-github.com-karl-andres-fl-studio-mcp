export type Category = { id: string; title: string; icon: string };

/**
 * The app's categories, in display order. Ids match wallpaper-gen's categories
 * (wallpaper-gen/lib/categories.mjs). Lookalike themes only: no branded movie,
 * game or anime IP.
 */
export const CATEGORIES: Category[] = [
  { id: 'cars', title: 'Cars', icon: 'car-sport' },
  { id: 'supercars', title: 'Supercars', icon: 'speedometer' },
  { id: 'cinematic', title: 'Cinematic', icon: 'film' },
  { id: 'gaming', title: 'Gaming Setups', icon: 'game-controller' },
  { id: 'anime', title: 'Anime-style Landscapes', icon: 'color-palette' },
  { id: 'neon', title: 'Neon / Cyberpunk', icon: 'flash' },
  { id: 'space', title: 'Space', icon: 'planet' },
  { id: 'nature', title: 'Nature', icon: 'leaf' },
  { id: 'mountains', title: 'Mountains', icon: 'triangle' },
  { id: 'ocean', title: 'Ocean', icon: 'water' },
  { id: 'city', title: 'Cities at Night', icon: 'business' },
  { id: 'abstract', title: 'Abstract', icon: 'shapes' },
  { id: 'amoled', title: 'Dark / AMOLED', icon: 'moon' },
  { id: 'minimal', title: 'Minimal', icon: 'remove' },
  { id: 'animals', title: 'Animals', icon: 'paw' },
  { id: 'architecture', title: 'Architecture', icon: 'grid' },
  { id: 'sunsets', title: 'Sunsets', icon: 'sunny' },
  { id: 'rain', title: 'Rain & Moody', icon: 'rainy' },
  { id: 'flowers', title: 'Flowers', icon: 'flower' },
  { id: 'textures', title: 'Textures', icon: 'layers' },
];
