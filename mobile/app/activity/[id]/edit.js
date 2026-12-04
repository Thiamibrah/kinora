// Modifier une activité existante. Le type est verrouillé dès qu'une séance
// existe (le serveur le refuse aussi : 409 TYPE_LOCKED).
import { StyleSheet, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Screen from '../../../src/components/Screen';
import { ErrorState, Skeleton } from '../../../src/components/States';
import ActivityForm from '../../../src/features/activities/ActivityForm';
import { useApi, useFetch } from '../../../src/services/useApi';
import { requestReminderSync } from '../../../src/services/notifications';
import { reminderConfirmation, say } from '../../../src/services/voice';
import { colors, space, type } from '../../../src/theme/tokens';

export default function EditActivity() {
  const { id } = useLocalSearchParams();
  const call = useApi();
  const { data, error, reload } = useFetch(`/activities/${id}`);
  const a = data?.activity;

  async function save(body) {
    const { activity } = await call(`/activities/${id}`, { method: 'PATCH', body });
    requestReminderSync();
    // Le rappel a été activé ou modifié : KINORA confirme à voix haute.
    if (a && (body.reminderEnabled !== a.reminderEnabled || body.reminderTime !== a.reminderTime
      || body.reminderAfterDays !== a.reminderAfterDays || body.frequencyCount !== a.frequencyCount
      || body.frequencyUnit !== a.frequencyUnit)) {
      say(reminderConfirmation(activity));
    }
    router.back();
  }

  return (
    <Screen>
      <Text style={styles.title}>Modifier</Text>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : null}
      {!a ? <Skeleton height={200} /> : (
        <ActivityForm
          initial={a}
          lockType={a.logs.length > 0}
          submitTitle="Enregistrer"
          onSubmit={save}
          onCancel={() => router.back()}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ title: { ...type.hero, color: colors.text, marginTop: space.xl } });
