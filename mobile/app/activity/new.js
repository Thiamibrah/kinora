// Créer une activité (le formulaire est dans ActivityForm, partagé avec « Modifier »).
import { StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import Screen from '../../src/components/Screen';
import ActivityForm from '../../src/features/activities/ActivityForm';
import { useApi } from '../../src/services/useApi';
import { requestReminderSync } from '../../src/services/notifications';
import { reminderConfirmation, say } from '../../src/services/voice';
import { colors, space, type } from '../../src/theme/tokens';

export default function NewActivity() {
  const call = useApi();

  async function create(body) {
    const { activity } = await call('/activities', { method: 'POST', body });
    requestReminderSync();
    say(reminderConfirmation(activity)); // « C'est noté… » si un rappel est activé
    router.replace(`/activity/${activity.id}`);
  }

  return (
    <Screen>
      <Text style={styles.title}>Nouvelle activité</Text>
      <ActivityForm submitTitle="Créer l'activité" onSubmit={create} onCancel={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({ title: { ...type.hero, color: colors.text, marginTop: space.xl } });
