// Inscription : prénom, e-mail, mot de passe, et le choix (facultatif) des
// mesures d'usage anonymes, désactivé par défaut.
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Link } from 'expo-router';
import Screen from '../../src/components/Screen';
import Button from '../../src/components/Button';
import TextField from '../../src/components/TextField';
import { ErrorState } from '../../src/components/States';
import { useAuth } from '../../src/features/auth/AuthProvider';
import { fieldErrors } from '../../src/features/auth/fieldErrors';
import { colors, radius, space, type } from '../../src/theme/tokens';

export default function Register() {
  const { signUp } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      // Le fuseau du téléphone (ex. Africa/Conakry) sert au calcul des rappels.
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      await signUp({ displayName, email, password, timezone, consentAnalytics: consent });
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  const errs = fieldErrors(error);
  return (
    <Screen>
      <Text style={styles.hero}>Ton espace, rien qu'à toi.</Text>
      <TextField label="Prénom" value={displayName} onChangeText={setDisplayName} error={errs.displayName}
        autoComplete="given-name" />
      <TextField label="Adresse e-mail" value={email} onChangeText={setEmail} error={errs.email}
        keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <TextField label="Mot de passe (10 caractères minimum)" value={password} onChangeText={setPassword}
        error={errs.password} secureTextEntry autoComplete="new-password" />

      <Pressable style={styles.consent} onPress={() => setConsent(!consent)} accessibilityRole="switch"
        accessibilityState={{ checked: consent }}>
        <View style={{ flex: 1, gap: space.xs }}>
          <Text style={styles.consentTitle}>Mesures d'usage anonymes</Text>
          <Text style={styles.consentText}>
            Facultatif. Aide à améliorer les recommandations. Jamais le contenu de tes activités.
          </Text>
        </View>
        <Switch value={consent} onValueChange={setConsent}
          trackColor={{ true: colors.accent, false: colors.surface2 }} thumbColor={colors.text} />
      </Pressable>

      {error && !error.details ? <ErrorState message={error.message} /> : null}
      <Button title="Créer mon compte" onPress={submit} loading={busy}
        disabled={!displayName || !email || password.length < 10} />
      <Link href="/sign-in" style={styles.link}>J'ai déjà un compte</Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { ...type.hero, color: colors.text, marginTop: space.xxxl, marginBottom: space.md },
  consent: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg,
    borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface,
  },
  consentTitle: { ...type.body, color: colors.text },
  consentText: { ...type.small, color: colors.muted },
  link: { ...type.body, color: colors.muted, textAlign: 'center', paddingVertical: space.xs },
});
