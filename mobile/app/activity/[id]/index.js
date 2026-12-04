// Fiche d'une activité : chiffres clés du type, pellicule, historique, actions.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Screen from '../../../src/components/Screen';
import Button from '../../../src/components/Button';
import Card from '../../../src/components/Card';
import RhythmStrip from '../../../src/components/RhythmStrip';
import { ErrorState, Skeleton } from '../../../src/components/States';
import { frequencyLabel, logDataLabel, PRIORITY_LABEL, shortDateTime, sinceLabel } from '../../../src/features/activities/format';
import { useApi, useFetch } from '../../../src/services/useApi';
import { requestReminderSync } from '../../../src/services/notifications';
import { colors, space, type } from '../../../src/theme/tokens';

export default function ActivityDetail() {
  const { id } = useLocalSearchParams();
  const call = useApi();
  const { data, error, loading, reload } = useFetch(`/activities/${id}`);
  const types = useFetch('/activity-types');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  const a = data?.activity;
  const fields = types.data?.types.find((t) => t.key === a?.type)?.fields;

  async function act(fn) {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
    } catch (e) {
      setActionError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const setStatus = (status) => act(async () => {
    await call(`/activities/${id}`, { method: 'PATCH', body: { status } });
    requestReminderSync();
    await reload();
  });
  const remove = () => act(async () => {
    await call(`/activities/${id}`, { method: 'DELETE' });
    requestReminderSync();
    router.back();
  });
  const removeLog = (logId) => act(async () => {
    await call(`/activities/${id}/logs/${logId}`, { method: 'DELETE' });
    requestReminderSync();
    await reload();
  });
  const snooze = (days) => act(async () => {
    await call(`/activities/${id}/reminder/snooze`, { method: 'POST', body: { days } });
    requestReminderSync();
    await reload();
  });

  if (loading && !a) return <Screen><Skeleton height={240} /></Screen>;
  if (error) return <Screen><ErrorState message={error.message} onRetry={reload} /></Screen>;
  if (!a) return null;

  return (
    <Screen>
      <Button title="← Retour" variant="ghost" onPress={() => router.back()} />
      <Text style={styles.label}>
        {a.isSensitive ? '◆ PROTÉGÉE · ' : ''}{(a.category?.name ?? a.typeLabel).toUpperCase()}
      </Text>
      <Text style={styles.title}>{a.name}</Text>
      <Text style={styles.small}>
        {frequencyLabel(a.frequencyCount, a.frequencyUnit)} · priorité {PRIORITY_LABEL[a.priority].toLowerCase()} ·
        à reprendre après {a.attentionAfterDays} j
      </Text>

      <Card>
        <View style={styles.between}>
          <Text style={styles.label}>30 derniers jours</Text>
          <Text style={[styles.label, a.needsAttention && { color: colors.accent }]}>
            {a.status === 'paused' ? 'EN PAUSE' : sinceLabel(a.daysSinceLast).toUpperCase()}
          </Text>
        </View>
        <RhythmStrip days={a.strip} height={22} />
        <View style={styles.stats}>
          {a.summary.map((s) => (
            <View key={s.label} style={styles.stat}>
              <Text style={styles.statValue} numberOfLines={1}>{s.value}</Text>
              <Text style={styles.small}>{s.label}</Text>
            </View>
          ))}
        </View>
      </Card>

      {a.needsAttention && a.reminderEnabled ? (
        <View style={styles.snooze}>
          <Text style={styles.small}>Pas le moment ?</Text>
          <Button title="Reporter 1 j" variant="secondary" onPress={() => snooze(1)} />
          <Button title="3 j" variant="secondary" onPress={() => snooze(3)} />
        </View>
      ) : null}
      <Text style={styles.small}>
        {a.reminderEnabled
          ? `Rappel : après ${a.attentionAfterDays} j sans séance, ${a.reminderTime ? `vers ${a.reminderTime}` : "à l'heure habituelle"}.`
          : 'Rappel désactivé pour cette activité.'}
      </Text>
      {a.status !== 'archived' ? (
        <Button title="Enregistrer une séance" onPress={() => router.push(`/activity/${id}/log`)} />
      ) : null}

      <Text style={styles.section}>Historique</Text>
      {a.logs.length === 0 ? <Text style={styles.small}>Aucune séance pour l'instant.</Text> : null}
      {a.logs.map((l) => (
        <View key={l.id} style={styles.logRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.body}>{l.status === 'done' ? shortDateTime(l.doneAt) : `${shortDateTime(l.doneAt)} · passée`}</Text>
            {l.status === 'done' && logDataLabel(l.data, fields) ? (
              <Text style={styles.small}>{logDataLabel(l.data, fields)}</Text>
            ) : null}
          </View>
          <Button title="Retirer" variant="ghost" onPress={() => removeLog(l.id)} />
        </View>
      ))}

      <Text style={styles.section}>Gérer</Text>
      <Button title="Modifier" variant="secondary" onPress={() => router.push(`/activity/${id}/edit`)} />
      {a.status === 'active' ? <Button title="Mettre en pause" variant="secondary" onPress={() => setStatus('paused')} loading={busy} /> : null}
      {a.status !== 'active' ? <Button title="Réactiver" variant="secondary" onPress={() => setStatus('active')} loading={busy} /> : null}
      {a.status !== 'archived' ? <Button title="Archiver" variant="ghost" onPress={() => setStatus('archived')} /> : null}
      {confirmDelete ? (
        <Card>
          <Text style={styles.body}>Supprimer « {a.name} » et tout son historique ? C'est définitif.</Text>
          <Button title="Oui, supprimer" variant="danger" onPress={remove} loading={busy} />
          <Button title="Annuler" variant="ghost" onPress={() => setConfirmDelete(false)} />
        </Card>
      ) : (
        <Button title="Supprimer" variant="danger" onPress={() => setConfirmDelete(true)} />
      )}
      {actionError ? <ErrorState message={actionError} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...type.hero, color: colors.text },
  label: { ...type.label, color: colors.muted },
  section: { ...type.heading, color: colors.text, marginTop: space.md },
  body: { ...type.body, color: colors.text },
  small: { ...type.small, color: colors.muted },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  stats: { flexDirection: 'row', gap: space.md, marginTop: space.sm },
  stat: { flex: 1, gap: 2 },
  statValue: { ...type.title, color: colors.text },
  snooze: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: space.xs },
});
