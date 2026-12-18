import AsyncStorage from '@react-native-async-storage/async-storage';
import { DOWNLOAD_SIZES, DownloadSize } from './catalog';

/** Remembers which download size the person picked last time. */
const KEY = 'downloadSize:v1';
export const DEFAULT_SIZE: DownloadSize = '4k';

export async function loadDownloadSize(): Promise<DownloadSize> {
  try {
    const v = await AsyncStorage.getItem(KEY);
    return DOWNLOAD_SIZES.some((s) => s.key === v) ? (v as DownloadSize) : DEFAULT_SIZE;
  } catch {
    return DEFAULT_SIZE;
  }
}

export async function saveDownloadSize(size: DownloadSize): Promise<void> {
  await AsyncStorage.setItem(KEY, size);
}
