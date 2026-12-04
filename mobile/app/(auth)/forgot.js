// Mot de passe oublié, en deux étapes sur le même écran :
// 1. l'utilisateur donne son e-mail → le serveur envoie un code à 6 chiffres ;
// 2. il saisit le code et son nouveau mot de passe → il est connecté.
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Link } from 'expo-router';
import Screen from '../../src/components/Screen';
import Button from '../../src/components/Button';
import TextField from '../../src/components/TextField';
import { ErrorState } from '../../src/components/States';
import { useAuth } from '../../src/features/auth/AuthProvider';
import { fieldErrors } from '../../src/features/auth/fieldErrors';
import { api } from '../../src/services/api';
import { colors, space, type } from '../../src/theme/tokens';

export default function Forgot() {
  const { resetPassword } = useAuth();
  const [step, setStep] = useState('email'); // 'email' puis 'code'
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function run(action) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  const sendCode = () =>
    run(async () => {
      await api('/auth/password/forgot', { method: 'POST', body: { email } });
      setStep('code');
    });

  const confirm = () => run(() => resetPassword({ email, code, newPassword }));

  const errs = fieldErrors(error);
  return (
    <Screen>
      <Text style={styles.hero}>Nouveau mot de passe</Text>
      {step === 'email' ? (
        <>
          <Text style={styles.lead}>Indique ton adresse : on t'envoie un code à 6 chiffres.</Text>
          <TextField label="Adresse e-mail" value={email} onChangeText={setEmail} error={errs.email}
            keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
          {error && !error.details ? <ErrorState message={error.message} /> : null}
          <Button title="Recevoir un code" onPress={sendCode} loading={busy} disabled={!email} />
        </>
      ) : (
        <>
          <Text style={styles.lead}>
            Si un compte existe pour {email}, un code vient d'être envoyé. Il est valable 15 minutes.
          </Text>
          <TextField label="Code reçu" value={code} onChangeText={setCode} error={errs.code}
            keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" />
          <TextField label="Nouveau mot de passe (10 caractères minimum)" value={newPassword}
            onChangeText={setNewPassword} error={errs.newPassword} secureTextEntry autoComplete="new-password" />
          {error && !error.details ? <ErrorState message={error.message} /> : null}
          <Button title="Valider" onPress={confirm} loading={busy} disabled={code.length !== 6 || newPassword.length < 10} />
          <Button title="Renvoyer un code" variant="ghost" onPress={sendCode} />
        </>
      )}
      <Link href="/sign-in" style={styles.link}>Retour à la connexion</Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { ...type.hero, color: colors.text, marginTop: space.xxxl },
  lead: { ...type.body, color: colors.muted },
  link: { ...type.body, color: colors.muted, textAlign: 'center', paddingVertical: space.xs },
});
