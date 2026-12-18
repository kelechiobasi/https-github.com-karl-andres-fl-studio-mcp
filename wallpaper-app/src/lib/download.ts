import { Alert, Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { DownloadSize, Wallpaper } from './catalog';
import { fileNameFor } from './fileName';

/**
 * Downloads the wallpaper at the chosen size and saves it to the photo gallery.
 *
 * Asks for save-only access and never names the "photo" permission: on Android that
 * would mean reading the whole library, which Expo Go refuses and Google Play restricts.
 * For the same reason it doesn't sort photos into an album (that needs read access).
 */
export async function saveWallpaper(w: Wallpaper, size: DownloadSize): Promise<boolean> {
  try {
    const perm = await requestPermissionsAsync(true);
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow Vivid Walls to save photos (in your phone Settings) to download wallpapers.');
      return false;
    }
  } catch {
    Alert.alert('Saving unavailable', "This phone didn't let the app save photos.");
    return false;
  }

  const url = w.files[size];
  try {
    const dest = new File(Paths.cache, fileNameFor(`${w.id}-${size}`, url));
    const file = await File.downloadFileAsync(url, dest, { idempotent: true });
    await Asset.create(file.uri);
    try {
      file.delete();
    } catch {
      // Cache files are cleared by the system eventually.
    }
    Alert.alert(
      'Saved to your gallery',
      Platform.OS === 'android'
        ? 'Open it in your Gallery or Photos app, tap ⋮ and choose "Set as wallpaper" (or "Use as").'
        : 'Open it in Photos, tap Share → "Use as Wallpaper".'
    );
    return true;
  } catch {
    Alert.alert('Download failed', 'Check your connection and try again.');
    return false;
  }
}
