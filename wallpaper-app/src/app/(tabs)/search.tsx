import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { WallpaperGrid } from '../../components/WallpaperGrid';
import SUGGESTIONS from '../../data/searchSuggestions.json';
import { searchCatalog } from '../../lib/catalog';
import { useCatalog } from '../../lib/CatalogContext';
import { colors } from '../../theme';

export default function SearchScreen() {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const { catalog, loading, error, retry } = useCatalog();
  const results = useMemo(() => (catalog && query ? searchCatalog(catalog, query) : []), [catalog, query]);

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
          <Pressable onPress={() => submit('')} hitSlop={10} accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>
      {query ? (
        <WallpaperGrid
          items={results}
          loading={loading}
          error={catalog ? null : error}
          onRetry={retry}
          header={results.length > 0 ? <Text style={styles.count}>{results.length} wallpapers</Text> : undefined}
          empty={<Text style={styles.empty}>No wallpapers found for “{query}”. Try another word.</Text>}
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
  count: { color: colors.muted, paddingHorizontal: 8, paddingBottom: 8, fontSize: 13 },
  suggest: { paddingHorizontal: 16 },
  suggestTitle: { color: colors.muted, fontWeight: '600', marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { color: colors.text },
  empty: { color: colors.muted, textAlign: 'center', padding: 32 },
});
