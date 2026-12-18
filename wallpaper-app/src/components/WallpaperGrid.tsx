import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ReactElement } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Wallpaper } from '../lib/catalog';
import { classify } from '../lib/resolution';
import { openViewer } from '../lib/viewerSession';
import { colors } from '../theme';
import { ErrorView } from './ErrorView';

const COLS = 3;
const GAP = 4;

type Props = {
  items: Wallpaper[];
  loading?: boolean;
  refreshing?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  onRetry?: () => void;
  header?: ReactElement;
  empty?: ReactElement;
};

export function WallpaperGrid({ items, loading, refreshing, error, onRefresh, onRetry, header, empty }: Props) {
  const { width } = useWindowDimensions();
  const tileW = (width - GAP * (COLS + 1)) / COLS;
  const tileH = (tileW * 16) / 9;

  return (
    <FlatList
      data={items}
      keyExtractor={(w) => w.id}
      numColumns={COLS}
      contentContainerStyle={{ padding: GAP / 2, paddingBottom: 24 }}
      ListHeaderComponent={header}
      onRefresh={onRefresh}
      refreshing={Boolean(refreshing)}
      initialNumToRender={18}
      windowSize={7}
      removeClippedSubviews
      renderItem={({ item, index }) => (
        <Pressable
          style={{ margin: GAP / 2 }}
          accessibilityRole="imagebutton"
          accessibilityLabel={`Open wallpaper ${item.tags.slice(0, 2).join(', ')}`}
          onPress={() => {
            openViewer(items, index);
            router.push('/viewer');
          }}
        >
          <Image
            source={item.thumb}
            style={{ width: tileW, height: tileH, borderRadius: 10, backgroundColor: item.avgColor }}
            contentFit="cover"
            transition={200}
            recyclingKey={item.id}
            cachePolicy="memory-disk"
          />
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{classify(item.width, item.height) ?? 'HD'}</Text>
          </View>
        </Pressable>
      )}
      ListFooterComponent={
        error ? (
          <ErrorView message={error} onRetry={onRetry} />
        ) : loading && items.length === 0 ? (
          <ActivityIndicator color={colors.accent} style={{ margin: 24 }} />
        ) : undefined
      }
      ListEmptyComponent={!loading && !error ? empty : undefined}
    />
  );
}

const styles = StyleSheet.create({
  badge: { position: 'absolute', top: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 2 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
});
