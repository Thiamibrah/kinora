// Écran de chargement affiché à l'entrée dans l'app, pendant que l'on charge
// les polices et que l'on vérifie la connexion.
// Le motif : la pellicule de rythme, dont les 30 images s'allument l'une après
// l'autre, sous le nom KINORA. Il disparaît en fondu.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, space } from '../theme/tokens';

const FRAMES = 30;

export default function AppLoader({ visible }) {
  const progress = useRef(new Animated.Value(0)).current; // 0 → FRAMES, en boucle
  const fade = useRef(new Animated.Value(1)).current;
  const rise = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.timing(rise, { toValue: 0, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const loop = Animated.loop(
      Animated.timing(progress, { toValue: FRAMES, duration: 1600, easing: Easing.inOut(Easing.quad), useNativeDriver: false })
    );
    loop.start();
    return () => loop.stop();
  }, [progress, rise]);

  useEffect(() => {
    if (!visible) Animated.timing(fade, { toValue: 0, duration: 450, useNativeDriver: true }).start();
  }, [visible, fade]);

  // Si l'attente dure, on explique : le serveur gratuit se réveille (30 à 60 s).
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(t);
  }, []);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity: fade }]} pointerEvents={visible ? 'auto' : 'none'}>
      <LinearGradient colors={['rgba(227,154,76,0.18)', 'rgba(227,154,76,0)']} style={styles.glow} />
      <Animated.View style={{ alignItems: 'center', transform: [{ translateY: rise }] }}>
        <Text style={styles.brand}>KINORA</Text>
        <Text style={styles.tagline}>Your life, in motion.</Text>
        <View style={styles.strip}>
          {Array.from({ length: FRAMES }, (_, i) => (
            <Animated.View
              key={i}
              style={[
                styles.frame,
                {
                  backgroundColor: progress.interpolate({
                    inputRange: [i, i + 1, i + 6, i + 7],
                    outputRange: [colors.line, colors.accent, colors.accent, colors.line],
                    extrapolate: 'clamp',
                  }),
                },
              ]}
            />
          ))}
        </View>
        {slow ? <Text style={styles.wait}>Le serveur se réveille, encore quelques secondes…</Text> : null}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: '55%' },
  brand: { fontFamily: fonts.display, fontSize: 64, lineHeight: 70, color: colors.text, letterSpacing: 2 },
  tagline: { fontFamily: fonts.display, fontSize: 22, color: colors.accent, marginTop: space.xs },
  strip: { flexDirection: 'row', gap: 3, height: 22, width: 220, marginTop: space.xxl },
  frame: { flex: 1, borderRadius: 1.5 },
  wait: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: space.lg, textAlign: 'center' },
});
