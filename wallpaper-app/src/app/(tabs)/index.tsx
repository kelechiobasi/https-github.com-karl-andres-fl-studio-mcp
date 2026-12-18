import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { ComponentProps, useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { PexelsCredit } from '../../components/PexelsCredit';
import { CATEGORIES } from '../../data/categories';
import { loadCovers } from '../../lib/covers';
import { colors, tileTints } from '../../theme';

const GAP = 10;

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const tileW = (width - GAP * 3) / 2;
  const [covers, setCovers] = useState<Record<string, string>>({});

  useFocusEffect(
    useCallback(() => {
      loadCovers().then(setCovers);
    }, [])
  );

  return (
    <FlatList
      data={CATEGORIES}
      keyExtractor={(c) => c.id}
      numColumns={2}
      contentContainerStyle={{ padding: GAP / 2, paddingBottom: 24 }}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Pick a vibe</Text>
          <Text style={styles.sub}>HD, 1440p & 4K phone wallpapers — new ones every scroll.</Text>
          <View style={{ marginTop: 8, marginLeft: -12 }}>
            <PexelsCredit />
          </View>
        </View>
      }
      renderItem={({ item, index }) => (
        <Pressable
          style={[styles.tile, { width: tileW, height: tileW * 1.25, margin: GAP / 2, backgroundColor: tileTints[index % tileTints.length] }]}
          onPress={() => router.push({ pathname: '/category/[id]', params: { id: item.id } })}
        >
          {covers[item.id] && <Image source={covers[item.id]} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />}
          <View style={styles.shade} />
          <Ionicons name={item.icon as ComponentProps<typeof Ionicons>['name']} size={26} color="#fff" />
          <Text style={styles.tileTitle}>{item.title}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: GAP / 2, paddingTop: 8, paddingBottom: 12 },
  title: { color: colors.text, fontSize: 26, fontWeight: '800' },
  sub: { color: colors.muted, marginTop: 4, fontSize: 14 },
  tile: { borderRadius: 16, overflow: 'hidden', justifyContent: 'flex-end', padding: 14, gap: 6 },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.35)' },
  tileTitle: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
