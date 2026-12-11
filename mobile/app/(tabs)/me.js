// Onglet « Moi » : un profil, pas une liste de boutons.
//   1. en-tête : grand avatar, prénom, e-mail, ancienneté ;
//   2. trois chiffres des 30 derniers jours (ce que tu as entretenu) ;
//   3. un menu en lignes (icône · titre · détail · ›) regroupé par thème ;
//   4. compte et confidentialité (mesures anonymes réglables ici) ;
//   5. session : se déconnecter, ici ou partout.
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Screen from '../../src/components/Screen';
import Button from '../../src/components/Button';
import Icon from '../../src/components/Icon';
import { ErrorState, Skeleton } from '../../src/components/States';
import { useAuth } from '../../src/features/auth/AuthProvider';
import { useFetch } from '../../src/services/useApi';
import { applyUpdateIfAvailable, currentVersionInfo } from '../../src/services/updates';
import { colors, fonts, gradients, radius, space, type } from '../../src/theme/tokens';

function memberSince(iso) {
  if (!iso) return '';
  return `Avec KINORA depuis ${new Date(iso).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}`;
}

/** Une ligne de menu : icône dans une pastille, titre, détail, et › ou un interrupteur. */
function Row({ icon, title, detail, onPress, right, danger = false, last = false }) {
  const content = (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <View style={[styles.rowIcon, danger && { backgroundColor: 'rgba(217,112,94,0.12)' }]}>
        <Icon name={icon} size={19} color={danger ? colors.danger : colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, danger && { color: colors.danger }]}>{title}</Text>
        {detail ? <Text style={styles.rowDetail} numberOfLines={1}>{detail}</Text> : null}
      </View>
      {right ?? (onPress ? <Icon name="chevronRight" size={18} color={colors.faint} /> : null)}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => pressed && { opacity: 0.6 }}>
      {content}
    </Pressable>
  );
}

/** Un groupe de lignes sur un fond « verre ». */
function Group({ title, children }) {
  return (
    <View style={{ gap: space.sm }}>
      <Text style={styles.groupTitle}>{title}</Text>
      <LinearGradient colors={gradients.card} style={styles.group}>{children}</LinearGradient>
    </View>
  );
}

export default function Me() {
  const { user, signOut, signOutEverywhere, updateProfile } = useAuth();
  const progress = useFetch('/progress?period=month');
  const home = useFetch('/home');
  const [confirming, setConfirming] = useState(false);
  const version = currentVersionInfo();
  const [updateState, setUpdateState] = useState(null);

  async function checkUpdate() {
    setUpdateState('Recherche…');
    const r = await applyUpdateIfAvailable(); // relance l'app si une mise à jour existe
    if (r.status === 'up-to-date') setUpdateState('Tu as la dernière version');
    if (r.status === 'error') setUpdateState(`Échec : ${r.message}`);
  }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const initial = (user.displayName ?? '?').trim().charAt(0).toUpperCase();
  const stats = progress.data && home.data
    ? [
        [progress.data.sessions.count, 'séances', '30 derniers jours'],
        [progress.data.activeDays, 'jours actifs', 'sur 30'],
        [home.data.summary.activeCount, 'activités', 'en cours'],
      ]
    : null;

  async function toggleConsent(value) {
    setError(null);
    try {
      await updateProfile({ consentAnalytics: value });
    } catch (e) {
      setError(e.message);
    }
  }

  async function everywhere() {
    setBusy(true);
    setError(null);
    try {
      await signOutEverywhere();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <Screen>
      {/* 1. En-tête */}
      <View style={styles.hero}>
        <Pressable onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Modifier mes informations">
          <LinearGradient colors={['#F0B16A', '#C2602C', '#7A3416']} style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </LinearGradient>
        </Pressable>
        <Text style={styles.name}>{user.displayName}</Text>
        <Text style={styles.email}>{user.email}</Text>
        <Text style={styles.since}>{memberSince(user.createdAt)}</Text>
        <Text style={styles.edit} onPress={() => router.push('/profile')}>Modifier mes informations</Text>
      </View>

      {/* 2. Trois chiffres */}
      {stats ? (
        <Pressable onPress={() => router.push('/progress')} style={styles.stats} accessibilityRole="button"
          accessibilityLabel="Voir mes progrès">
          {stats.map(([value, label, hint], i) => (
            <View key={label} style={[styles.stat, i > 0 && styles.statBorder]}>
              <Text style={styles.statValue}>{value}</Text>
              <Text style={styles.statLabel}>{label}</Text>
              <Text style={styles.statHint}>{hint}</Text>
            </View>
          ))}
        </Pressable>
      ) : <Skeleton height={92} />}

      {/* 3. Mon espace */}
      <Group title="Mon espace">
        <Row icon="chart" title="Progrès" detail="Semaine et mois, activités les plus pratiquées" onPress={() => router.push('/progress')} />
        <Row icon="bell" title="Rappels" detail="Heures calmes, heure habituelle, historique" onPress={() => router.push('/reminders')} />
        <Row icon="heart" title="Favoris et Plus tard" detail="Tes découvertes gardées" onPress={() => router.push('/discover/saved?list=favorite')} />
        <Row icon="sliders" title="Préférences Découvrir" detail="Catégories et part d'exploration" onPress={() => router.push('/discover/settings')} last />
      </Group>

      {/* 4. Compte et confidentialité */}
      <Group title="Compte et confidentialité">
        <Row icon="user" title="Informations personnelles" detail="Prénom, e-mail, mot de passe" onPress={() => router.push('/profile')} />
        <Row icon="globe" title="Fuseau horaire" detail={user.timezone} onPress={() => router.push('/profile')} />
        <Row
          icon="shield"
          title="Mesures d'usage anonymes"
          detail={user.consentAnalytics ? 'Acceptées. Jamais le contenu de tes activités.' : 'Refusées. Rien n’est mesuré.'}
          right={
            <Switch value={user.consentAnalytics} onValueChange={toggleConsent}
              trackColor={{ true: colors.accent, false: colors.surface2 }} thumbColor={colors.text} />
          }
        />
        <Row icon="shield" title="Mes données" detail="Ce qui est gardé, export, suppression du compte" onPress={() => router.push('/privacy')} last />
      </Group>

      {/* 5. Session */}
      <Group title="Session">
        <Row icon="logout" title="Se déconnecter" detail="De ce téléphone seulement" onPress={signOut} />
        <Row icon="logout" title="Se déconnecter partout" detail="Sur tous tes appareils" danger
          onPress={() => setConfirming(true)} last />
      </Group>

      {/* Confirmation dans la page (pas de boîte de dialogue système). */}
      {confirming ? (
        <LinearGradient colors={gradients.cardAccent} style={styles.confirm}>
          <Text style={styles.body}>Déconnecter KINORA sur tous tes appareils, y compris celui-ci ?</Text>
          <Button title="Oui, partout" variant="danger" onPress={everywhere} loading={busy} />
          <Button title="Annuler" variant="ghost" onPress={() => setConfirming(false)} />
        </LinearGradient>
      ) : null}
      {error ? <ErrorState message={error} /> : null}

      <Text style={styles.footer} onPress={() => router.push('/design-system')}>
        KINORA 0.1 · Your life, in motion.
      </Text>
      {/* Quelle version tourne, et vérification manuelle des mises à jour. */}
      <Text style={styles.footer}>
        {version.enabled
          ? `Version ${version.source}${version.id ? ` · ${version.id}` : ''}${version.date ? ` · ${version.date.toLocaleDateString('fr-FR')}` : ''}`
          : 'Mises à jour à distance inactives (Expo Go)'}
      </Text>
      {version.enabled ? (
        <Button title={updateState ?? 'Chercher une mise à jour'} variant="ghost" onPress={checkUpdate} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: space.xxl, gap: 4 },
  avatar: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  avatarText: { fontFamily: fonts.display, fontSize: 52, lineHeight: 60, color: colors.onAccent },
  name: { ...type.hero, color: colors.text, textAlign: 'center' },
  email: { ...type.body, color: colors.muted },
  since: { ...type.small, color: colors.faint },
  edit: { ...type.small, color: colors.accent, paddingVertical: space.xs, marginTop: 2 },

  stats: {
    flexDirection: 'row', borderRadius: radius.card, borderWidth: 1, borderColor: colors.hairline,
    backgroundColor: 'rgba(241,234,223,0.04)', paddingVertical: space.lg,
  },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statBorder: { borderLeftWidth: 1, borderLeftColor: colors.hairline },
  statValue: { fontFamily: fonts.bodyBold, fontSize: 28, lineHeight: 32, color: colors.accent },
  statLabel: { ...type.small, color: colors.text },
  statHint: { ...type.small, fontSize: 11, color: colors.faint },

  groupTitle: { ...type.small, color: colors.muted, marginTop: space.sm, marginLeft: space.xs },
  group: { borderRadius: radius.card, borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, minHeight: 60 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.hairline },
  rowIcon: {
    width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(227,154,76,0.12)',
  },
  rowTitle: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  rowDetail: { ...type.small, color: colors.muted },

  confirm: { borderRadius: radius.card, borderWidth: 1, borderColor: 'rgba(217,112,94,0.4)', padding: space.lg, gap: space.sm },
  body: { ...type.body, color: colors.text },
  footer: { ...type.small, color: colors.faint, textAlign: 'center', marginTop: space.md },
});
