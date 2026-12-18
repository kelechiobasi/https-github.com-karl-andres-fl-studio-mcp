import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ReactElement, useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Wallpaper } from '../lib/pexels';
import { meetsFilter, ResFilter } from '../lib/resolution';
import { openViewer } from '../lib/viewerSession';
import { colors } from '../theme';
import { ErrorView } from './ErrorView';

const COLS = 3;
const GAP = 4;

type Props = {
  items: Wallpaper[];
  filter?: ResFilter;
  loading?: boolean;
  refreshing?: boolean;
  error?: string | null;
  onEndReached?: () => void;
  onRefresh?: () => void;
  onRetry?: () => void;
  header?: ReactElement;
  empty?: ReactElement;
};

export function WallpaperGrid({ items, filter = 'all', loading, refreshing, error, onEndReached, onRefresh, onRetry, header, empty }: Props) {
  const { width } = useWindowDimensions();
  const tileW = (width - GAP * (COLS + 1)) / COLS;
  const tileH = tileW * 16 / 9;
  const visible = useMemo(() => items.filter((w) => meetsFilter(w.res, filter)), [items, filter]);

  return (
    <FlatList
      data={visible}
      keyExtractor={(w) => w.id}
      numColumns={COLS}
      contentContainerStyle={{ padding: GAP / 2, paddingBottom: 24 }}
      ListHeaderComponent={header}
      onEndReached={onEndReached}
      onEndReachedThreshold={1.5}
      onRefresh={onRefresh}
      refreshing={Boolean(refreshing)}
      initialNumToRender={18}
      windowSize={7}
      removeClippedSubviews
      renderItem={({ item, index }) => (
        <Pressable
          style={{ margin: GAP / 2 }}
          onPress={() => {
            openViewer(visible, index);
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
            <Text style={styles.badgeText}>{item.res}</Text>
          </View>
        </Pressable>
      )}
      ListFooterComponent={
        error ? (
          <ErrorView message={error} onRetry={onRetry} />
        ) : loading ? (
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
