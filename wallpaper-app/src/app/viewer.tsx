import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorView } from '../components/ErrorView';
import { saveWallpaper } from '../lib/download';
import { useFavorites } from '../lib/FavoritesContext';
import { getViewerSession } from '../lib/viewerSession';

export default function ViewerScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [{ items, index: start }] = useState(getViewerSession);
  const [index, setIndex] = useState(start);
  const [chrome, setChrome] = useState(true);
  const [saving, setSaving] = useState(false);
  const { isFav, toggleFav } = useFavorites();

  if (items.length === 0) {
    return (
      <View style={[styles.root, { justifyContent: 'center' }]}>
        <ErrorView message="Nothing to show." onRetry={() => router.back()} />
      </View>
    );
  }

  const current = items[Math.min(index, items.length - 1)];
  const fav = isFav(current.id);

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
          <Pressable onPress={() => setChrome((c) => !c)}>
            <Image
              source={item.full}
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
            <Pressable style={styles.round} onPress={() => router.back()} hitSlop={8}>
              <Ionicons name="chevron-back" size={24} color="#fff" />
            </Pressable>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {current.res} · {current.width}×{current.height}
              </Text>
            </View>
          </View>

          <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>
            <Pressable onPress={() => Linking.openURL(current.pageUrl)}>
              <Text style={styles.credit}>
                Photo by <Text style={styles.creditName}>{current.photographer}</Text> on Pexels
              </Text>
            </Pressable>
            <View style={styles.actions}>
              <Pressable style={styles.round} onPress={() => toggleFav(current)}>
                <Ionicons name={fav ? 'heart' : 'heart-outline'} size={24} color={fav ? '#FF5C7A' : '#fff'} />
              </Pressable>
              <Pressable
                style={styles.primary}
                disabled={saving}
                onPress={async () => {
                  setSaving(true);
                  try {
                    await saveWallpaper(current);
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                {saving ? <ActivityIndicator color="#fff" /> : <Ionicons name="download-outline" size={20} color="#fff" />}
                <Text style={styles.primaryText}>{saving ? 'Saving…' : 'Download'}</Text>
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
  credit: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
  creditName: { fontWeight: '700', textDecorationLine: 'underline' },
  actions: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  primary: { flex: 1, height: 48, borderRadius: 24, backgroundColor: '#7C5CFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
