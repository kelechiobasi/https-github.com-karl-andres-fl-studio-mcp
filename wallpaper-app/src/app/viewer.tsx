import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorView } from '../components/ErrorView';
import { CATEGORIES } from '../data/categories';
import { DOWNLOAD_SIZES, DownloadSize, sizeOf } from '../lib/catalog';
import { saveWallpaper } from '../lib/download';
import { DEFAULT_SIZE, loadDownloadSize, saveDownloadSize } from '../lib/downloadSize';
import { useFavorites } from '../lib/FavoritesContext';
import { getViewerSession } from '../lib/viewerSession';

export default function ViewerScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [{ items, index: start }] = useState(getViewerSession);
  const [index, setIndex] = useState(start);
  const [chrome, setChrome] = useState(true);
  const [saving, setSaving] = useState(false);
  const [size, setSize] = useState<DownloadSize>(DEFAULT_SIZE);
  const { isFav, toggleFav } = useFavorites();

  useEffect(() => {
    loadDownloadSize().then(setSize);
  }, []);

  if (items.length === 0) {
    return (
      <View style={[styles.root, { justifyContent: 'center' }]}>
        <ErrorView message="Nothing to show." onRetry={() => router.back()} />
      </View>
    );
  }

  const current = items[Math.min(index, items.length - 1)];
  const fav = isFav(current.id);
  const picked = sizeOf(current, size);
  const label = DOWNLOAD_SIZES.find((s) => s.key === size)!.label;
  const category = CATEGORIES.find((c) => c.id === current.category)?.title ?? '';

  const pickSize = (s: DownloadSize) => {
    setSize(s);
    saveDownloadSize(s).catch(() => {});
  };

  return (
    <View style={styles.root}>
      <FlatList
        data={items}
        horizontal
        pagingEnabled
        initialScrollIndex={start}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        keyExtractor={(w) => w.id}
        showsHorizontalScrollIndicator={false}
        windowSize={3}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <Pressable onPress={() => setChrome((c) => !c)} accessibilityLabel="Show or hide buttons">
            <Image
              source={item.preview}
              placeholder={item.thumb}
              style={{ width, height, backgroundColor: item.avgColor }}
              contentFit="cover"
              transition={200}
              cachePolicy="memory-disk"
            />
          </Pressable>
        )}
      />

      {chrome && (
        <>
          <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
            <Pressable style={styles.round} onPress={() => router.back()} hitSlop={8} accessibilityLabel="Back">
              <Ionicons name="chevron-back" size={24} color="#fff" />
            </Pressable>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {label} · {picked.width}×{picked.height}
              </Text>
            </View>
          </View>

          <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.caption}>{category}</Text>
            <View style={styles.sizes} accessibilityRole="radiogroup">
              {DOWNLOAD_SIZES.map((s) => {
                const on = s.key === size;
                return (
                  <Pressable
                    key={s.key}
                    style={[styles.sizeChip, on && styles.sizeChipOn]}
                    onPress={() => pickSize(s.key)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                  >
                    <Text style={[styles.sizeText, on && styles.sizeTextOn]}>{s.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.actions}>
              <Pressable style={styles.round} onPress={() => toggleFav(current)} accessibilityLabel={fav ? 'Remove from favourites' : 'Add to favourites'}>
                <Ionicons name={fav ? 'heart' : 'heart-outline'} size={24} color={fav ? '#FF5C7A' : '#fff'} />
              </Pressable>
              <Pressable
                style={styles.primary}
                disabled={saving}
                onPress={async () => {
                  setSaving(true);
                  try {
                    await saveWallpaper(current, size);
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                {saving ? <ActivityIndicator color="#fff" /> : <Ionicons name="download-outline" size={20} color="#fff" />}
                <Text style={styles.primaryText}>{saving ? 'Saving…' : `Download ${label}`}</Text>
              </Pressable>
            </View>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  top: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16 },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  badge: { backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 },
  badgeText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, gap: 12, backgroundColor: 'rgba(0,0,0,0.35)', paddingTop: 12 },
  caption: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '600' },
  sizes: { flexDirection: 'row', gap: 8 },
  sizeChip: { flex: 1, height: 34, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' },
  sizeChipOn: { backgroundColor: '#fff', borderColor: '#fff' },
  sizeText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  sizeTextOn: { color: '#000' },
  actions: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  primary: { flex: 1, height: 48, borderRadius: 24, backgroundColor: '#7C5CFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
