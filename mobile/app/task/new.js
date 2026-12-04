// Nouvelle tâche (ou nouvelle sous-tâche si l'URL porte ?parentId=…).
import { StyleSheet, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Screen from '../../src/components/Screen';
import TaskForm from '../../src/features/tasks/TaskForm';
import { useApi } from '../../src/services/useApi';
import { colors, space, type } from '../../src/theme/tokens';

export default function NewTask() {
  const call = useApi();
  const { parentId } = useLocalSearchParams();

  async function create(body) {
    const { task } = await call('/tasks', {
      method: 'POST',
      body: { ...body, ...(parentId ? { parentId: Number(parentId) } : {}) },
    });
    if (parentId) router.back();
    else router.replace(`/task/${task.id}`);
  }

  return (
    <Screen>
      <Text style={styles.title}>{parentId ? 'Nouvelle sous-tâche' : 'Nouvelle tâche'}</Text>
      <TaskForm submitTitle="Créer" onSubmit={create} onCancel={() => router.back()} isSubtask={!!parentId} />
    </Screen>
  );
}

const styles = StyleSheet.create({ title: { ...type.hero, color: colors.text, marginTop: space.xl } });
