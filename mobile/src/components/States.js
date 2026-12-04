// Les trois états que chaque écran doit savoir afficher (cahier des charges §9) :
// chargement, vide, erreur.
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { colors, radius, space, type } from '../theme/tokens';
import Button from './Button';

/** Squelette : un bloc gris qui « respire » à la place du contenu en chargement. */
export function Skeleton({ width = '100%', height = 14 }) {
  const opacity = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View style={[styles.skeleton, { width, height, opacity }]} />;
}

/** État vide : dit ce qui apparaîtra ici et propose la première action. */
export function EmptyState({ title, message, actionTitle, onAction }) {
  return (
    <View style={styles.center}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionTitle ? <Button title={actionTitle} variant="secondary" onPress={onAction} /> : null}
    </View>
  );
}

/** Erreur : explique ce qui s'est passé et propose de réessayer. */
export function ErrorState({ message, onRetry }) {
  return (
    <View style={styles.error}>
      <Text style={styles.errorText}>{message}</Text>
      {onRetry ? <Button title="Réessayer" variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: { borderRadius: 6, backgroundColor: colors.surface2 },
  center: { alignItems: 'stretch', gap: space.md, paddingVertical: space.xl },
  emptyTitle: { ...type.title, color: colors.text, textAlign: 'center' },
  message: { ...type.body, color: colors.muted, textAlign: 'center' },
  error: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderLeftWidth: 3,
    borderLeftColor: colors.danger,
    backgroundColor: colors.surface,
  },
  errorText: { ...type.body, color: colors.text },
});
