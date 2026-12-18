import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ComponentProps, useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ErrorView } from '../../components/ErrorView';
import { CATEGORIES } from '../../data/categories';
import { useCatalog } from '../../lib/CatalogContext';
import { colors, tileTints } from '../../theme';

const GAP = 10;

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const tileW = (width - GAP * 3) / 2;
  const { catalog, error, refreshing, refresh, retry } = useCatalog();

  // Before the catalog arrives, show every category; afterwards only those with wallpapers.
  const tiles = useMemo(() => {
    if (!catalog) return CATEGORIES.map((c) => ({ ...c, cover: undefined as string | undefined, count: 0 }));
    return catalog.categories.map((cc) => ({ ...CATEGORIES.find((c) => c.id === cc.id)!, cover: cc.cover.thumb, count: cc.count }));
  }, [catalog]);

  return (
    <FlatList
      data={tiles}
      keyExtractor={(c) => c.id}
      numColumns={2}
      contentContainerStyle={{ padding: GAP / 2, paddingBottom: 24 }}
      onRefresh={refresh}
      refreshing={refreshing}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Pick a vibe</Text>
          <Text style={styles.sub}>
            {catalog
              ? `${catalog.items.length.toLocaleString()} original wallpapers in 4K, 1440p and 1080p.`
              : 'Original wallpapers in 4K, 1440p and 1080p.'}
          </Text>
          {error && !catalog && <ErrorView message={error} onRetry={retry} />}
        </View>
      }
      renderItem={({ item, index }) => (
        <Pressable
          style={[styles.tile, { width: tileW, height: tileW * 1.25, margin: GAP / 2, backgroundColor: tileTints[index % tileTints.length] }]}
          onPress={() => router.push({ pathname: '/category/[id]', params: { id: item.id } })}
          accessibilityRole="button"
          accessibilityLabel={item.title}
        >
          {item.cover && <Image source={item.cover} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} cachePolicy="memory-disk" />}
          <View style={styles.shade} />
          <Ionicons name={item.icon as ComponentProps<typeof Ionicons>['name']} size={26} color="#fff" />
          <Text style={styles.tileTitle}>{item.title}</Text>
          {item.count > 0 && <Text style={styles.count}>{item.count} wallpapers</Text>}
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: GAP / 2, paddingTop: 8, paddingBottom: 12 },
  title: { color: colors.text, fontSize: 26, fontWeight: '800' },
  sub: { color: colors.muted, marginTop: 4, fontSize: 14 },
  tile: { borderRadius: 16, overflow: 'hidden', justifyContent: 'flex-end', padding: 14, gap: 4 },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.35)' },
  tileTitle: { color: '#fff', fontSize: 17, fontWeight: '700' },
  count: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },
});
