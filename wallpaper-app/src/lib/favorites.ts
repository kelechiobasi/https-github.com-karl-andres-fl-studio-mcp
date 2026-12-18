import AsyncStorage from '@react-native-async-storage/async-storage';
import { Wallpaper } from './pexels';

export const FAVORITES_KEY = 'favorites:v1';

export function toggle(list: Wallpaper[], w: Wallpaper): Wallpaper[] {
  return list.some((x) => x.id === w.id) ? list.filter((x) => x.id !== w.id) : [w, ...list];
}

export async function loadFavorites(): Promise<Wallpaper[]> {
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Wallpaper[]) : [];
  } catch {
    return [];
  }
}

export async function saveFavorites(list: Wallpaper[]): Promise<void> {
  await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
}
