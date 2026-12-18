import { Stack, useLocalSearchParams } from 'expo-router';
import { Text, View, StyleSheet } from 'react-native';
import { ErrorView } from '../../components/ErrorView';
import { WallpaperGrid } from '../../components/WallpaperGrid';
import { CATEGORIES } from '../../data/categories';
import { useCatalog } from '../../lib/CatalogContext';
import { colors } from '../../theme';

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const category = CATEGORIES.find((c) => c.id === id);
  const { catalog, loading, refreshing, error, refresh, retry } = useCatalog();

  if (!category) return <ErrorView message="Category not found." />;
  const items = catalog?.byCategory.get(category.id) ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: category.title }} />
      <WallpaperGrid
        items={items}
        loading={loading}
        refreshing={refreshing}
        error={catalog ? null : error}
        onRefresh={refresh}
        onRetry={retry}
        empty={<Text style={styles.empty}>No wallpapers here yet. Pull down to check for new ones.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.muted, textAlign: 'center', padding: 32 },
});
