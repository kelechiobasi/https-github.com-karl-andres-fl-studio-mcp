import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { ResFilter } from '../lib/resolution';
import { colors } from '../theme';

const OPTIONS: { value: ResFilter; label: string }[] = [
  { value: 'all', label: 'All HD' },
  { value: '1440p', label: '1440p+' },
  { value: '4K', label: '4K only' },
];

export function ResFilterBar({ value, onChange }: { value: ResFilter; onChange: (v: ResFilter) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {OPTIONS.map((o) => {
        const active = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={[styles.chip, active && styles.active]}>
            <Text style={[styles.label, active && styles.activeLabel]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingHorizontal: 12, paddingVertical: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  active: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  label: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  activeLabel: { color: colors.text },
});
