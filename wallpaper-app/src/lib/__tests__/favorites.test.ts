import AsyncStorage from '@react-native-async-storage/async-storage';
import { FAVORITES_KEY, loadFavorites, saveFavorites, toggle } from '../favorites';

beforeEach(() => AsyncStorage.clear());

describe('toggle', () => {
  it('adds newest first, removes if present', () => {
    const two = toggle(toggle([], 'cars-001'), 'space-002');
    expect(two).toEqual(['space-002', 'cars-001']);
    expect(toggle(two, 'cars-001')).toEqual(['space-002']);
  });
});

describe('persistence', () => {
  it('round-trips', async () => {
    await saveFavorites(['ocean-005']);
    expect(await loadFavorites()).toEqual(['ocean-005']);
  });
  it('returns [] for nothing stored', async () => {
    expect(await loadFavorites()).toEqual([]);
  });
  it('returns [] for corrupt data and drops non-ids', async () => {
    await AsyncStorage.setItem(FAVORITES_KEY, '{not json');
    expect(await loadFavorites()).toEqual([]);
    await AsyncStorage.setItem(FAVORITES_KEY, '{"a":1}');
    expect(await loadFavorites()).toEqual([]);
    await AsyncStorage.setItem(FAVORITES_KEY, '["cars-001", 7, null]');
    expect(await loadFavorites()).toEqual(['cars-001']);
  });
});
