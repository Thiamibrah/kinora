import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, layout, space } from '../theme/tokens';

/**
 * Conteneur de base de chaque écran : fond brun-noir avec un halo chaud en
 * haut (comme sur la planche d'inspiration), marges, zone sûre et défilement.
 *   <Screen> ...contenu... </Screen>
 */
export default function Screen({ children, scroll = true }) {
  const Body = scroll ? ScrollView : View;
  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.screenGlow} style={styles.glow} pointerEvents="none" />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Body
          style={styles.body}
          contentContainerStyle={scroll ? styles.content : undefined}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </Body>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 340 },
  safe: { flex: 1 },
  body: { flex: 1 },
  content: { paddingHorizontal: layout.screenPadding, paddingBottom: space.xxxl, gap: space.lg },
});
