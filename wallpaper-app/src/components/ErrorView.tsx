import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.wrap}>
      <Ionicons name="alert-circle-outline" size={40} color={colors.muted} />
      <Text style={styles.text}>{message}</Text>
      {onRetry && (
        <Pressable style={styles.btn} onPress={onRetry}>
          <Ionicons name="refresh" size={16} color={colors.text} />
          <Text style={styles.btnText}>Try again</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', padding: 32, gap: 12 },
  text: { color: colors.muted, textAlign: 'center', fontSize: 15, lineHeight: 21 },
  btn: { flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: colors.accent, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 },
  btnText: { color: colors.text, fontWeight: '600' },
});
