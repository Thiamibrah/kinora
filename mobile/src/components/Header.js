// En-tête d'écran façon planche d'inspiration : grand titre en serif italique,
// sous-titre discret, et à droite la cloche (rappels) et l'avatar (Moi).
//   <Header title="Bonjour Aminata" subtitle="mardi 24 novembre" />
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from './Icon';
import { useAuth } from '../features/auth/AuthProvider';
import { colors, fonts, space, type } from '../theme/tokens';

export default function Header({ title, subtitle, kicker, showActions = true }) {
  const { user } = useAuth();
  const initial = (user?.displayName ?? '?').trim().charAt(0).toUpperCase();
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        {/* kicker : petite ligne au-dessus du titre (« Bon après-midi »). */}
        {kicker ? <Text style={styles.kicker}>{kicker}</Text> : null}
        {/* Titre toujours entier : plus il est long, plus la police est petite,
            et en dernier recours Android réduit encore pour qu'il tienne. */}
        <Text style={[styles.title, sizeFor(title)]} adjustsFontSizeToFit minimumFontScale={0.6} numberOfLines={3}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {showActions ? (
        <View style={styles.actions}>
          <Pressable style={styles.round} onPress={() => router.push('/reminders')} accessibilityLabel="Rappels">
            <Icon name="bell" size={20} color={colors.text} />
          </Pressable>
          <Pressable onPress={() => router.push('/me')} accessibilityLabel="Mon compte">
            <LinearGradient colors={['#F0B16A', '#C2602C']} style={styles.avatar}>
              <Text style={styles.initial}>{initial}</Text>
            </LinearGradient>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function sizeFor(title = '') {
  if (title.length > 26) return { fontSize: 30, lineHeight: 35 };
  if (title.length > 16) return { fontSize: 36, lineHeight: 41 };
  return null; // 42 px par défaut
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, marginTop: space.xl },
  // paddingRight : sur Android, la dernière lettre d'une police italique
  // dépasse de sa boîte et se fait couper ; ces quelques pixels la protègent.
  title: { ...type.hero, color: colors.text, paddingRight: 8 },
  subtitle: { ...type.body, color: colors.muted, marginTop: 2 },
  kicker: { fontFamily: fonts.display, fontSize: 24, lineHeight: 28, color: colors.accent, paddingRight: 8 },
  actions: { flexDirection: 'row', gap: space.sm, paddingTop: space.xs },
  round: {
    width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(241, 234, 223, 0.06)', borderWidth: 1, borderColor: colors.hairline,
  },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.display, fontSize: 24, color: colors.onAccent },
});
