import { StyleSheet, Text, View } from 'react-native';
import { WallpaperGrid } from '../../components/WallpaperGrid';
import { useFavorites } from '../../lib/FavoritesContext';
import { colors } from '../../theme';

export default function FavoritesScreen() {
  const { favorites } = useFavorites();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <WallpaperGrid
        items={favorites}
        empty={<Text style={styles.empty}>Tap the heart on any wallpaper to save it here.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.muted, textAlign: 'center', padding: 32, fontSize: 15 },
});
