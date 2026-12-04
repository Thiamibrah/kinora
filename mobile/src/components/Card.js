import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, radius, space } from '../theme/tokens';

/**
 * Carte « vitrée » : léger dégradé, bord fin translucide, grands coins arrondis.
 *   <Card>…</Card>                 carte simple
 *   <Card accent>…</Card>          carte mise en avant (halo ambre)
 *   <Card onPress={…}>…</Card>     carte touchable
 */
export default function Card({ children, onPress, accent = false, style }) {
  const inner = (
    <LinearGradient colors={accent ? gradients.cardAccent : gradients.card} style={[styles.card, accent && styles.accent, style]}>
      {children}
    </LinearGradient>
  );
  if (!onPress) return <View style={styles.shadow}>{inner}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => [styles.shadow, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}>
      {inner}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: radius.card,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: space.lg + 2,
    gap: space.sm,
    overflow: 'hidden',
  },
  accent: { borderColor: 'rgba(227, 154, 76, 0.28)' },
});
