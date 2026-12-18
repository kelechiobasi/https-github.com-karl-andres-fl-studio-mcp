export type Category = { id: string; title: string; query: string; icon: string };

/** Pexels search queries. Lookalike themes only — no branded movie/game/anime IP. */
export const CATEGORIES: Category[] = [
  { id: 'cars', title: 'Cars', query: 'car', icon: 'car-sport' },
  { id: 'supercars', title: 'Supercars', query: 'supercar', icon: 'speedometer' },
  { id: 'cinematic', title: 'Cinematic', query: 'cinematic moody', icon: 'film' },
  { id: 'gaming', title: 'Gaming Setups', query: 'gaming setup rgb', icon: 'game-controller' },
  { id: 'anime', title: 'Anime-style Landscapes', query: 'dreamy landscape pastel sky', icon: 'color-palette' },
  { id: 'neon', title: 'Neon / Cyberpunk', query: 'neon city night', icon: 'flash' },
  { id: 'space', title: 'Space', query: 'galaxy stars night sky', icon: 'planet' },
  { id: 'nature', title: 'Nature', query: 'nature forest', icon: 'leaf' },
  { id: 'mountains', title: 'Mountains', query: 'mountains', icon: 'triangle' },
  { id: 'ocean', title: 'Ocean', query: 'ocean waves', icon: 'water' },
  { id: 'city', title: 'Cities at Night', query: 'city skyline night', icon: 'business' },
  { id: 'abstract', title: 'Abstract', query: 'abstract colorful', icon: 'shapes' },
  { id: 'amoled', title: 'Dark / AMOLED', query: 'dark black minimal', icon: 'moon' },
  { id: 'minimal', title: 'Minimal', query: 'minimalist', icon: 'remove' },
  { id: 'animals', title: 'Animals', query: 'wild animals', icon: 'paw' },
  { id: 'architecture', title: 'Architecture', query: 'architecture', icon: 'grid' },
  { id: 'sunsets', title: 'Sunsets', query: 'sunset', icon: 'sunny' },
  { id: 'rain', title: 'Rain & Moody', query: 'rain window moody', icon: 'rainy' },
  { id: 'flowers', title: 'Flowers', query: 'flowers', icon: 'flower' },
  { id: 'textures', title: 'Textures', query: 'texture pattern', icon: 'layers' },
];
