import AsyncStorage from '@react-native-async-storage/async-storage';

/** Remembers a cover image per category so home tiles show real wallpapers without extra API calls. */
const KEY = 'covers:v1';

export async function loadCovers(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export async function saveCover(categoryId: string, url: string): Promise<void> {
  const covers = await loadCovers();
  if (covers[categoryId] === url) return;
  await AsyncStorage.setItem(KEY, JSON.stringify({ ...covers, [categoryId]: url }));
}
