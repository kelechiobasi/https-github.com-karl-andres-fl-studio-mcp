import { Linking, Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme';

/** Pexels API terms: show a prominent link to Pexels wherever API results appear. */
export function PexelsCredit() {
  return (
    <Pressable onPress={() => Linking.openURL('https://www.pexels.com')} hitSlop={8} style={styles.wrap} accessibilityRole="link">
      <Text style={styles.text}>
        Photos provided by <Text style={styles.link}>Pexels</Text>
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 12, paddingBottom: 6 },
  text: { color: colors.muted, fontSize: 12 },
  link: { color: colors.text, fontWeight: '700', textDecorationLine: 'underline' },
});
