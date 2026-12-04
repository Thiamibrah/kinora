// Modifier une tâche.
import { StyleSheet, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Screen from '../../../src/components/Screen';
import { ErrorState, Skeleton } from '../../../src/components/States';
import TaskForm from '../../../src/features/tasks/TaskForm';
import { useApi, useFetch } from '../../../src/services/useApi';
import { colors, space, type } from '../../../src/theme/tokens';

export default function EditTask() {
  const { id } = useLocalSearchParams();
  const call = useApi();
  const { data, error, reload } = useFetch(`/tasks/${id}`);
  const task = data?.task;

  async function save(body) {
    await call(`/tasks/${id}`, { method: 'PATCH', body });
    router.back();
  }

  return (
    <Screen>
      <Text style={styles.title}>Modifier</Text>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : null}
      {!task ? <Skeleton height={200} /> : (
        <TaskForm initial={task} isSubtask={!!task.parentId} submitTitle="Enregistrer" onSubmit={save} onCancel={() => router.back()} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ title: { ...type.hero, color: colors.text, marginTop: space.xl } });
