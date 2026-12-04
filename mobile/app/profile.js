// Informations personnelles : prénom, fuseau horaire, e-mail, mot de passe.
// Chaque bloc s'enregistre séparément. L'e-mail et le mot de passe demandent
// le mot de passe actuel (si quelqu'un prend ton téléphone déverrouillé, il ne
// peut pas s'emparer du compte).
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Screen from '../src/components/Screen';
import Header from '../src/components/Header';
import Button from '../src/components/Button';
import TextField from '../src/components/TextField';
import { ErrorState } from '../src/components/States';
import { useAuth } from '../src/features/auth/AuthProvider';
import { fieldErrors } from '../src/features/auth/fieldErrors';
import { colors, gradients, radius, space, type } from '../src/theme/tokens';

/** Un bloc de formulaire avec son propre bouton, son erreur et son « Enregistré ». */
function Block({ title, hint, children, onSave, canSave, saveTitle = 'Enregistrer' }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  async function save() {
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      await onSave();
      setDone(true);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <LinearGradient colors={gradients.card} style={styles.block}>
      <Text style={styles.blockTitle}>{title}</Text>
      {hint ? <Text style={styles.small}>{hint}</Text> : null}
      {children(fieldErrors(error))}
      {error && !error.details ? <ErrorState message={error.message} /> : null}
      <Button title={saveTitle} onPress={save} loading={busy} disabled={!canSave} />
      {done && !error ? <Text style={styles.ok}>Enregistré.</Text> : null}
    </LinearGradient>
  );
}

export default function Profile() {
  const { user, updateProfile, changeEmail, changePassword } = useAuth();
  const phoneZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const [name, setName] = useState(user.displayName);
  const [email, setEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');

  return (
    <Screen>
      <Button title="← Retour" variant="ghost" onPress={() => router.back()} />
      <Header title="Informations personnelles" showActions={false} />

      <Block title="Prénom" hint="C'est ainsi que KINORA te salue."
        canSave={name.trim() && name.trim() !== user.displayName}
        onSave={() => updateProfile({ displayName: name.trim() })}>
        {(errs) => <TextField label="Prénom" value={name} onChangeText={setName} error={errs.displayName} autoComplete="given-name" />}
      </Block>

      <Block title="Fuseau horaire" hint={`Les rappels et les jours sont calculés dans ce fuseau. Actuel : ${user.timezone}.`}
        canSave={phoneZone !== user.timezone} saveTitle={`Utiliser celui du téléphone (${phoneZone})`}
        onSave={() => updateProfile({ timezone: phoneZone })}>
        {() => (phoneZone === user.timezone ? <Text style={styles.small}>Identique à celui du téléphone.</Text> : null)}
      </Block>

      <Block title="Adresse e-mail" hint={`Actuelle : ${user.email}`}
        canSave={email.trim() && emailPassword}
        onSave={async () => {
          await changeEmail({ email: email.trim(), currentPassword: emailPassword });
          setEmail('');
          setEmailPassword('');
        }}>
        {(errs) => (
          <View style={styles.fields}>
            <TextField label="Nouvelle adresse" value={email} onChangeText={setEmail} error={errs.email}
              keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
            <TextField label="Mot de passe actuel" value={emailPassword} onChangeText={setEmailPassword}
              error={errs.currentPassword} secureTextEntry autoComplete="current-password" />
          </View>
        )}
      </Block>

      <Block title="Mot de passe" hint="Tes autres appareils seront déconnectés ; celui-ci reste connecté."
        canSave={current && next.length >= 10}
        onSave={async () => {
          await changePassword({ currentPassword: current, newPassword: next });
          setCurrent('');
          setNext('');
        }}>
        {(errs) => (
          <View style={styles.fields}>
            <TextField label="Mot de passe actuel" value={current} onChangeText={setCurrent}
              error={errs.currentPassword} secureTextEntry autoComplete="current-password" />
            <TextField label="Nouveau mot de passe (10 caractères minimum)" value={next} onChangeText={setNext}
              error={errs.newPassword} secureTextEntry autoComplete="new-password" />
          </View>
        )}
      </Block>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { borderRadius: radius.card, borderWidth: 1, borderColor: colors.hairline, padding: space.lg, gap: space.md },
  blockTitle: { ...type.heading, color: colors.text },
  fields: { gap: space.md },
  small: { ...type.small, color: colors.muted },
  ok: { ...type.small, color: colors.success, textAlign: 'center' },
});
