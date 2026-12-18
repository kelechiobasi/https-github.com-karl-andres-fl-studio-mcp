import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ErrorView } from '../../components/ErrorView';
import { PexelsCredit } from '../../components/PexelsCredit';
import { ResFilterBar } from '../../components/ResFilterBar';
import { WallpaperGrid } from '../../components/WallpaperGrid';
import { CATEGORIES } from '../../data/categories';
import { saveCover } from '../../lib/covers';
import { ResFilter } from '../../lib/resolution';
import { useWallpaperFeed } from '../../lib/useWallpaperFeed';
import { colors } from '../../theme';

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const category = CATEGORIES.find((c) => c.id === id);
  const feed = useWallpaperFeed(category?.query ?? '');
  const [filter, setFilter] = useState<ResFilter>('all');

  useEffect(() => {
    if (category && feed.items[0]) saveCover(category.id, feed.items[0].thumb).catch(() => {});
  }, [category, feed.items]);

  if (!category) return <ErrorView message="Category not found." />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: category.title }} />
      <WallpaperGrid
        items={feed.items}
        filter={filter}
        loading={feed.loading}
        refreshing={feed.refreshing}
        error={feed.error}
        onEndReached={feed.loadMore}
        onRefresh={feed.refresh}
        onRetry={feed.retry}
        header={
          <View>
            <ResFilterBar value={filter} onChange={setFilter} />
            <PexelsCredit />
          </View>
        }
      />
    </View>
  );
}
