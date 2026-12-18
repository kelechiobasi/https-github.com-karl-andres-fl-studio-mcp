import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { PexelsCredit } from '../../components/PexelsCredit';
import { ResFilterBar } from '../../components/ResFilterBar';
import { WallpaperGrid } from '../../components/WallpaperGrid';
import { ResFilter } from '../../lib/resolution';
import { useWallpaperFeed } from '../../lib/useWallpaperFeed';
import { colors } from '../../theme';

const SUGGESTIONS = ['purple aesthetic', 'sports car', 'northern lights', 'japan street', 'waterfall', 'desert', 'snow', 'lightning', 'retro', 'gold'];

export default function SearchScreen() {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ResFilter>('all');
  const feed = useWallpaperFeed(query);

  const submit = (q: string) => {
    setText(q);
    setQuery(q.trim());
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={styles.bar}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => submit(text)}
          placeholder="Search wallpapers…"
          placeholderTextColor={colors.muted}
          returnKeyType="search"
          autoCorrect={false}
        />
        {text.length > 0 && (
          <Pressable onPress={() => submit('')} hitSlop={10}>
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>
      {query ? (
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
          empty={<Text style={styles.empty}>No HD wallpapers found for “{query}”. Try another word.</Text>}
        />
      ) : (
        <View style={styles.suggest}>
          <Text style={styles.suggestTitle}>Try</Text>
          <View style={styles.chips}>
            {SUGGESTIONS.map((s) => (
              <Pressable key={s} style={styles.chip} onPress={() => submit(s)}>
                <Text style={styles.chipText}>{s}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 12, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.card },
  input: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 12 },
  suggest: { paddingHorizontal: 16 },
  suggestTitle: { color: colors.muted, fontWeight: '600', marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { color: colors.text },
  empty: { color: colors.muted, textAlign: 'center', padding: 32 },
});
