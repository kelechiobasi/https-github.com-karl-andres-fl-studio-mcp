import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadFavorites, saveFavorites, toggle, FAVORITES_KEY } from '../favorites';
import { Wallpaper } from '../pexels';

const w = (id: string) => ({ id }) as Wallpaper;

beforeEach(() => AsyncStorage.clear());

describe('toggle', () => {
  it('adds newest first, removes if present', () => {
    const one = toggle([], w('1'));
    const two = toggle(one, w('2'));
    expect(two.map((x) => x.id)).toEqual(['2', '1']);
    expect(toggle(two, w('1')).map((x) => x.id)).toEqual(['2']);
  });
});

describe('persistence', () => {
  it('round-trips', async () => {
    await saveFavorites([w('5')]);
    expect((await loadFavorites()).map((x) => x.id)).toEqual(['5']);
  });
  it('returns [] for nothing stored', async () => {
    expect(await loadFavorites()).toEqual([]);
  });
  it('returns [] for corrupt data', async () => {
    await AsyncStorage.setItem(FAVORITES_KEY, '{not json');
    expect(await loadFavorites()).toEqual([]);
    await AsyncStorage.setItem(FAVORITES_KEY, '{"a":1}');
    expect(await loadFavorites()).toEqual([]);
  });
});
