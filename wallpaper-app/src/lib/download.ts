import { Alert, Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { Album, Asset, requestPermissionsAsync } from 'expo-media-library';
import { Wallpaper } from './pexels';

const ALBUM = 'Wallpapers';

/** Downloads the full-resolution original and saves it to the device's photo library. */
export async function saveWallpaper(w: Wallpaper): Promise<boolean> {
  const perm = await requestPermissionsAsync(true, ['photo']);
  if (!perm.granted) {
    Alert.alert('Permission needed', 'Allow photo access in Settings so wallpapers can be saved to your gallery.');
    return false;
  }
  try {
    const dest = new File(Paths.cache, `wallpaper-${w.id}.jpg`);
    const file = await File.downloadFileAsync(w.original, dest, { idempotent: true });
    const asset = await Asset.create(file.uri);
    try {
      const album = await Album.get(ALBUM);
      if (album) await album.add([asset]);
      else await Album.create(ALBUM, [asset]);
    } catch {
      // Album access can need extra permission; the photo is already saved.
    }
    Alert.alert(
      'Saved',
      Platform.OS === 'android'
        ? 'Saved to your gallery. Open it in Photos, tap ⋮ → "Use as" → Wallpaper.'
        : 'Saved to Photos. Open it, tap Share → "Use as Wallpaper".'
    );
    return true;
  } catch {
    Alert.alert('Download failed', 'Check your connection and try again.');
    return false;
  }
}
