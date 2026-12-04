// Connexion. Premier écran pour quelqu'un qui n'est pas connecté.
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Link } from 'expo-router';
import Screen from '../../src/components/Screen';
import Button from '../../src/components/Button';
import TextField from '../../src/components/TextField';
import { ErrorState } from '../../src/components/States';
import { useAuth } from '../../src/features/auth/AuthProvider';
import { fieldErrors } from '../../src/features/auth/fieldErrors';
import { colors, fonts, space, type } from '../../src/theme/tokens';

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password); // en cas de succès, la navigation bascule toute seule
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  const errs = fieldErrors(error);
  return (
    <Screen>
      <Text style={styles.brand}>KINORA</Text>
      <Text style={styles.hero}>Content de te revoir.</Text>
      <TextField label="Adresse e-mail" value={email} onChangeText={setEmail} error={errs.email}
        keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      <TextField label="Mot de passe" value={password} onChangeText={setPassword} error={errs.password}
        secureTextEntry autoComplete="current-password" textContentType="password" />
      {error && !error.details ? <ErrorState message={error.message} /> : null}
      <Button title="Se connecter" onPress={submit} loading={busy} disabled={!email || !password} />
      <Link href="/forgot" style={styles.link}>Mot de passe oublié ?</Link>
      <Link href="/register" style={styles.link}>Pas encore de compte ? <Text style={styles.accent}>Créer un compte</Text></Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { ...type.label, color: colors.accent, marginTop: space.xxxl },
  hero: { ...type.hero, color: colors.text, marginBottom: space.md },
  link: { ...type.body, color: colors.muted, textAlign: 'center', paddingVertical: space.xs },
  accent: { color: colors.accent, fontFamily: fonts.bodyBold },
});
