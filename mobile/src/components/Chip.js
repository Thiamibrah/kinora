// Pastille sélectionnable (choix d'un type, d'une catégorie, d'une priorité…).
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fonts, radius, space } from '../theme/tokens';

export default function Chip({ label, selected = false, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && { opacity: 0.8 }]}
    >
      <Text style={[styles.text, selected && styles.textSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: space.md + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  selected: { borderColor: colors.accent, backgroundColor: colors.surface2 },
  text: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted },
  textSelected: { color: colors.accent },
});
