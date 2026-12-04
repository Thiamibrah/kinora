import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, gradients, layout, radius, space } from '../theme/tokens';

/**
 * Bouton unique de l'application, en quatre variantes :
 *   primary (dégradé ambre, une seule action principale par écran),
 *   secondary (verre sombre), ghost (discret), danger (suppression).
 *   <Button title="Enregistrer la séance" onPress={save} loading={saving} />
 */
export default function Button({ title, onPress, variant = 'primary', loading = false, disabled = false }) {
  const v = variants[variant];
  const inactive = disabled || loading;
  const content = loading ? <ActivityIndicator color={v.text.color} /> : <Text style={[styles.text, v.text]}>{title}</Text>;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [styles.outer, pressed && styles.pressed, inactive && styles.inactive]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={gradients.button} style={styles.base}>{content}</LinearGradient>
      ) : (
        <View style={[styles.base, v.box]}>{content}</View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outer: { borderRadius: radius.pill },
  base: {
    minHeight: layout.minTouch + 8,
    borderRadius: radius.pill,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  text: { fontFamily: fonts.bodyBold, fontSize: 15, letterSpacing: 0.2 },
  pressed: { opacity: 0.88, transform: [{ scale: 0.985 }] },
  inactive: { opacity: 0.45 },
});

const variants = {
  primary: { text: { color: colors.onAccent } },
  secondary: {
    box: { backgroundColor: 'rgba(241, 234, 223, 0.06)', borderWidth: 1, borderColor: colors.hairline },
    text: { color: colors.text },
  },
  ghost: { box: { backgroundColor: 'transparent' }, text: { color: colors.muted } },
  danger: { box: { borderWidth: 1, borderColor: colors.danger }, text: { color: colors.danger } },
};
