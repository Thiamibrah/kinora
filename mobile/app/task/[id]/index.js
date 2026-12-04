// Détail d'une tâche : statut, échéance, notes, sous-tâches, actions.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Screen from '../../../src/components/Screen';
import Button from '../../../src/components/Button';
import Card from '../../../src/components/Card';
import Chip from '../../../src/components/Chip';
import { ErrorState, Skeleton } from '../../../src/components/States';
import TaskRow, { CheckCircle } from '../../../src/features/tasks/TaskRow';
import { dueLabel } from '../../../src/features/tasks/format';
import { PRIORITY_LABEL } from '../../../src/features/activities/format';
import { useApi, useFetch } from '../../../src/services/useApi';
import { colors, space, type } from '../../../src/theme/tokens';

const STATUS = [['todo', 'À faire'], ['in_progress', 'En cours'], ['done', 'Terminée']];

export default function TaskDetail() {
  const { id } = useLocalSearchParams();
  const call = useApi();
  const { data, error, loading, reload } = useFetch(`/tasks/${id}`);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  const t = data?.task;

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
  const setStatus = (status, taskId = id) =>
    act(async () => {
      await call(`/tasks/${taskId}`, { method: 'PATCH', body: { status } });
      await reload();
    });
  const remove = () =>
    act(async () => {
      await call(`/tasks/${id}`, { method: 'DELETE' });
      router.back();
    });

  if (loading && !t) return <Screen><Skeleton height={220} /></Screen>;
  if (error) return <Screen><ErrorState message={error.message} onRetry={reload} /></Screen>;
  if (!t) return null;
  const due = dueLabel(t);

  return (
    <Screen>
      <Button title="← Retour" variant="ghost" onPress={() => router.back()} />
      {t.parent ? (
        <Text style={styles.label} onPress={() => router.replace(`/task/${t.parent.id}`)}>SOUS-TÂCHE DE · {t.parent.title}</Text>
      ) : t.project ? <Text style={styles.label}>{t.project.name.toUpperCase()}</Text> : null}

      <View style={styles.titleRow}>
        <CheckCircle size={30} done={t.status === 'done'} onPress={() => setStatus(t.status === 'done' ? 'todo' : 'done')} />
        <Text style={[styles.title, t.status === 'done' && styles.done]}>{t.title}</Text>
      </View>
      <Text style={[styles.small, t.overdue && { color: colors.accent }]}>
        {[due ?? 'Sans échéance', `priorité ${PRIORITY_LABEL[t.priority].toLowerCase()}`].join(' · ')}
      </Text>

      <View style={styles.wrap}>
        {STATUS.map(([k, l]) => <Chip key={k} label={l} selected={t.status === k} onPress={() => setStatus(k)} />)}
      </View>

      {t.notes ? <Card><Text style={styles.body}>{t.notes}</Text></Card> : null}

      {!t.parentId ? (
        <>
          <Text style={styles.section}>
            Sous-tâches{t.subtaskCount ? ` · ${t.subtaskDone}/${t.subtaskCount}` : ''}
          </Text>
          {t.subtasks.map((s) => (
            <TaskRow key={s.id} task={s} onToggle={() => setStatus(s.status === 'done' ? 'todo' : 'done', s.id)}
              onPress={() => router.push(`/task/${s.id}`)} />
          ))}
          <Button title="+ Ajouter une sous-tâche" variant="secondary" onPress={() => router.push(`/task/new?parentId=${t.id}`)} />
          {t.status !== 'done' && t.subtaskCount > t.subtaskDone ? (
            <Text style={styles.small}>Terminer la tâche terminera aussi ses sous-tâches ouvertes.</Text>
          ) : null}
        </>
      ) : null}

      <Text style={styles.section}>Gérer</Text>
      <Button title="Modifier" variant="secondary" onPress={() => router.push(`/task/${t.id}/edit`)} />
      {confirmDelete ? (
        <Card>
          <Text style={styles.body}>
            Supprimer « {t.title} »{t.subtaskCount ? ` et ses ${t.subtaskCount} sous-tâches` : ''} ? C'est définitif.
          </Text>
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
  label: { ...type.label, color: colors.muted, marginTop: space.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  title: { ...type.hero, color: colors.text, flex: 1 },
  done: { color: colors.faint, textDecorationLine: 'line-through' },
  section: { ...type.heading, color: colors.text, marginTop: space.md },
  body: { ...type.body, color: colors.text },
  small: { ...type.small, color: colors.muted },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
