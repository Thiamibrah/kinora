// Enregistrer une séance. Le formulaire est construit à partir des `fields`
// du type, envoyés par le serveur (GET /activity-types) : un nouveau type
// ajouté côté serveur apparaît ici sans modifier l'application.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Screen from '../../../src/components/Screen';
import Button from '../../../src/components/Button';
import Chip from '../../../src/components/Chip';
import TextField from '../../../src/components/TextField';
import { ErrorState, Skeleton } from '../../../src/components/States';
import { fieldErrors } from '../../../src/features/auth/fieldErrors';
import { useApi, useFetch } from '../../../src/services/useApi';
import { requestReminderSync } from '../../../src/services/notifications';
import { colors, space, type } from '../../../src/theme/tokens';

export default function LogSession() {
  const { id } = useLocalSearchParams();
  const call = useApi();
  const activity = useFetch(`/activities/${id}`);
  const types = useFetch('/activity-types');
  const [values, setValues] = useState({});
  const [daysAgo, setDaysAgo] = useState(0); // 0 = aujourd'hui, 1 = hier…
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const a = activity.data?.activity;
  const fields = types.data?.types.find((t) => t.key === a?.type)?.fields ?? [];

  // Pratique : pour un livre, on propose le dernier titre saisi.
  const lastData = a?.logs.find((l) => l.status === 'done')?.data ?? {};

  async function submit(status) {
    setBusy(true);
    setError(null);
    const data = {};
    for (const f of fields) {
      const raw = values[f.key] ?? (f.key === 'bookTitle' ? lastData.bookTitle ?? '' : '');
      if (raw === '') continue;
      data[f.key] = f.kind === 'int' ? Number(raw) : raw;
    }
    try {
      // Séance d'hier ou d'avant-hier : même heure que maintenant, N jours plus tôt.
      const doneAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
      await call(`/activities/${id}/logs`, { method: 'POST', body: { status, doneAt, data } });
      requestReminderSync(); // la séance repousse le prochain rappel
      router.back();
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  if (!a || !types.data) return <Screen><Skeleton height={200} /></Screen>;
  const errs = fieldErrors(error);

  return (
    <Screen>
      <Text style={styles.label}>{a.typeLabel.toUpperCase()}</Text>
      <Text style={styles.title}>{a.name}</Text>
      <View style={styles.days}>
        {["Aujourd'hui", 'Hier', 'Avant-hier'].map((label, n) => (
          <Chip key={label} label={label} selected={daysAgo === n} onPress={() => setDaysAgo(n)} />
        ))}
      </View>

      {fields.map((f) => (
        <TextField
          key={f.key}
          label={f.label}
          value={values[f.key] ?? (f.key === 'bookTitle' ? lastData.bookTitle ?? '' : '')}
          onChangeText={(v) => setValues({ ...values, [f.key]: f.kind === 'int' ? v.replace(/\D/g, '') : v })}
          keyboardType={f.kind === 'int' ? 'number-pad' : 'default'}
          error={errs[`data.${f.key}`]}
        />
      ))}

      {error && !error.details ? <ErrorState message={error.message} /> : null}
      <Button title="Enregistrer" onPress={() => submit('done')} loading={busy} />
      <Button title="Pas aujourd'hui" variant="secondary" onPress={() => submit('skipped')} disabled={busy} />
      <Button title="Annuler" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { ...type.label, color: colors.accent, marginTop: space.xl },
  title: { ...type.hero, color: colors.text },
  days: { flexDirection: 'row', gap: space.sm },
});
