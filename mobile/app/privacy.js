// Mes données : ce que KINORA garde, l'export complet, et la suppression du compte.
import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Screen from '../src/components/Screen';
import Header from '../src/components/Header';
import Button from '../src/components/Button';
import TextField from '../src/components/TextField';
import { ErrorState } from '../src/components/States';
import { useAuth } from '../src/features/auth/AuthProvider';
import { fieldErrors } from '../src/features/auth/fieldErrors';
import { useApi } from '../src/services/useApi';
import { colors, gradients, radius, space, type } from '../src/theme/tokens';

const KEPT = [
  ['Ton compte', 'prénom, e-mail, fuseau ; le mot de passe n’est gardé que sous forme d’empreinte illisible'],
  ['Tes activités et séances', 'y compris les données propres à chaque type (pages, durée, livre…)'],
  ['Tes rappels', 'réglages et historique de tes réactions'],
  ['Tes tâches et projets', ''],
  ['Tes découvertes', 'ce qui t’a été proposé et tes gestes (j’aime, favori…)'],
];

export default function Privacy() {
  const { user, deleteAccount } = useAuth();
  const call = useApi();
  const [exporting, setExporting] = useState(false);
  const [exportInfo, setExportInfo] = useState(null);
  const [exportError, setExportError] = useState(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  async function exportData() {
    setExporting(true);
    setExportError(null);
    try {
      const data = await call('/me/export');
      const c = data.counts;
      setExportInfo(`${c.activities} activités, ${c.sessions} séances, ${c.tasks} tâches, ${c.discoveries} découvertes.`);
      // Feuille de partage Android : enregistre dans un fichier, envoie par e-mail ou WhatsApp…
      await Share.share({ title: 'Mes données KINORA', message: JSON.stringify(data, null, 2) });
    } catch (e) {
      setExportError(e.message);
    } finally {
      setExporting(false);
    }
  }

  async function remove() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount({ currentPassword: password, confirm });
      // Déconnecté : la navigation revient toute seule à l'écran de connexion.
    } catch (e) {
      setDeleteError(e);
      setDeleting(false);
    }
  }

  const errs = fieldErrors(deleteError);
  return (
    <Screen>
      <Button title="← Retour" variant="ghost" onPress={() => router.back()} />
      <Header title="Mes données" subtitle="Elles t'appartiennent." showActions={false} />

      <LinearGradient colors={gradients.card} style={styles.block}>
        <Text style={styles.blockTitle}>Ce que KINORA garde</Text>
        {KEPT.map(([what, detail]) => (
          <Text key={what} style={styles.body}>• {what}{detail ? <Text style={styles.small}> — {detail}</Text> : null}</Text>
        ))}
        <Text style={styles.small}>
          Mesures d'usage anonymes : {user.consentAnalytics ? 'acceptées' : 'refusées'} (réglable dans Moi). Les activités protégées n'y figurent jamais.
        </Text>
      </LinearGradient>

      <LinearGradient colors={gradients.card} style={styles.block}>
        <Text style={styles.blockTitle}>Exporter mes données</Text>
        <Text style={styles.small}>Un fichier texte (JSON) avec tout ce qui précède, à garder ou envoyer où tu veux.</Text>
        <Button title="Exporter" variant="secondary" onPress={exportData} loading={exporting} />
        {exportInfo ? <Text style={styles.ok}>{exportInfo}</Text> : null}
        {exportError ? <ErrorState message={exportError} /> : null}
      </LinearGradient>

      <LinearGradient colors={gradients.cardAccent} style={[styles.block, styles.danger]}>
        <Text style={[styles.blockTitle, { color: colors.danger }]}>Supprimer mon compte</Text>
        <Text style={styles.body}>
          Tout est effacé tout de suite et définitivement : activités, séances, rappels, tâches, découvertes. Personne ne pourra le récupérer, pas même toi.
        </Text>
        <Text style={styles.small}>Pense à exporter tes données avant.</Text>
        <View style={{ gap: space.md }}>
          <TextField label="Mot de passe actuel" value={password} onChangeText={setPassword}
            error={errs.currentPassword} secureTextEntry autoComplete="current-password" />
          <TextField label="Tape SUPPRIMER pour confirmer" value={confirm} onChangeText={setConfirm}
            error={errs.confirm} autoCapitalize="characters" />
        </View>
        {deleteError && !deleteError.details ? <ErrorState message={deleteError.message} /> : null}
        <Button title="Supprimer définitivement" variant="danger" onPress={remove} loading={deleting}
          disabled={!password || confirm !== 'SUPPRIMER'} />
      </LinearGradient>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { borderRadius: radius.card, borderWidth: 1, borderColor: colors.hairline, padding: space.lg, gap: space.md },
  danger: { borderColor: 'rgba(217,112,94,0.4)' },
  blockTitle: { ...type.heading, color: colors.text },
  body: { ...type.body, color: colors.text },
  small: { ...type.small, color: colors.muted },
  ok: { ...type.small, color: colors.success },
});
