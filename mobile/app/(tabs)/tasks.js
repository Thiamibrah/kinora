// Tâches : ajout rapide, filtres (à faire / terminées, par projet) et sections
// par échéance (en retard, aujourd'hui, cette semaine, plus tard, sans échéance).
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Screen from '../../src/components/Screen';
import Header from '../../src/components/Header';
import Button from '../../src/components/Button';
import Chip from '../../src/components/Chip';
import TextField from '../../src/components/TextField';
import { EmptyState, ErrorState, Skeleton } from '../../src/components/States';
import TaskRow from '../../src/features/tasks/TaskRow';
import { groupTasks } from '../../src/features/tasks/format';
import { useApi, useFetch } from '../../src/services/useApi';
import { colors, space, type } from '../../src/theme/tokens';

export default function Tasks() {
  const call = useApi();
  const [showDone, setShowDone] = useState(false);
  const [projectId, setProjectId] = useState(null);
  const [quick, setQuick] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const query = `/tasks?status=${showDone ? 'done' : 'open'}${projectId ? `&projectId=${projectId}` : ''}`;
  const { data, error: loadError, loading, reload } = useFetch(query);
  const projects = useFetch('/projects');
  const tasks = data?.tasks ?? [];

  async function run(action) {
    setError(null);
    try {
      await action();
      await reload();
    } catch (e) {
      setError(e.message);
    }
  }

  // Ajout rapide : juste un titre (dans le projet affiché, s'il y en a un).
  async function quickAdd() {
    setBusy(true);
    await run(() => call('/tasks', { method: 'POST', body: { title: quick, ...(projectId ? { projectId } : {}) } }));
    setQuick('');
    setBusy(false);
  }

  const toggle = (t) =>
    run(() => call(`/tasks/${t.id}`, { method: 'PATCH', body: { status: t.status === 'done' ? 'todo' : 'done' } }));

  return (
    <Screen>
      <Header title="Tâches" subtitle="Ce qui se fait une fois." />

      <View style={styles.quick}>
        <View style={{ flex: 1 }}>
          <TextField label="Ajout rapide" value={quick} onChangeText={setQuick} placeholder="Une chose à faire…"
            returnKeyType="done" onSubmitEditing={() => quick.trim() && quickAdd()} />
        </View>
        <Button title="+" onPress={quickAdd} loading={busy} disabled={!quick.trim()} />
      </View>

      <View style={styles.wrap}>
        <Chip label="À faire" selected={!showDone} onPress={() => setShowDone(false)} />
        <Chip label="Terminées" selected={showDone} onPress={() => setShowDone(true)} />
      </View>
      {projects.data?.projects.length ? (
        <View style={styles.wrap}>
          <Chip label="Tous les projets" selected={projectId === null} onPress={() => setProjectId(null)} />
          {projects.data.projects.map((p) => (
            <Chip key={p.id} label={`${p.name} · ${p.openTasks}`} selected={projectId === p.id} onPress={() => setProjectId(p.id)} />
          ))}
        </View>
      ) : null}

      {loading && !data ? <Skeleton height={160} /> : null}
      {loadError ? <ErrorState message={loadError.message} onRetry={reload} /> : null}
      {error ? <ErrorState message={error} /> : null}

      {data && tasks.length === 0 ? (
        showDone ? (
          <EmptyState title="Rien de terminé ici" message="Les tâches que tu coches arrivent dans cette liste." />
        ) : (
          <EmptyState title="Rien à faire pour l'instant" message="Note ici ce qui se fait une fois : un papier, un achat, un appel." />
        )
      ) : null}

      {showDone
        ? tasks.map((t) => <TaskRow key={t.id} task={t} onToggle={() => toggle(t)} onPress={() => router.push(`/task/${t.id}`)} />)
        : groupTasks(tasks).map((g) => (
            <View key={g.key}>
              <Text style={[styles.section, g.key === 'late' && { color: colors.accent }]}>{g.title}</Text>
              {g.items.map((t) => (
                <TaskRow key={t.id} task={t} onToggle={() => toggle(t)} onPress={() => router.push(`/task/${t.id}`)} />
              ))}
            </View>
          ))}

      <Button title="Nouvelle tâche détaillée" variant="secondary" onPress={() => router.push('/task/new')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  quick: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  section: { ...type.label, color: colors.muted, marginTop: space.md },
});
