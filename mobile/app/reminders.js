// Réglages des rappels : activation, heure par défaut, heures silencieuses,
// plafond quotidien, prochains rappels prévus, historique, essai.
import { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import Screen from '../src/components/Screen';
import Header from '../src/components/Header';
import Card from '../src/components/Card';
import Button from '../src/components/Button';
import Chip from '../src/components/Chip';
import { ErrorState, Skeleton } from '../src/components/States';
import { requestReminderSync, sendTestNotification } from '../src/services/notifications';
import { isVoiceEnabled, say, setVoiceEnabled } from '../src/services/voice';
import { useApi, useFetch } from '../src/services/useApi';
import { colors, space, type } from '../src/theme/tokens';

const TIMES = ['07:00', '08:00', '12:00', '18:00', '20:00'];
const QUIET_START = ['21:00', '22:00', '23:00'];
const QUIET_END = ['06:00', '07:00', '08:00'];
const EVENT_LABEL = { opened: 'ouvert', snoozed: 'reporté', dismissed: 'écarté' };

const fmt = (iso) => new Date(iso).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function Reminders() {
  const call = useApi();
  const prefs = useFetch('/me/preferences');
  const plan = useFetch('/reminders/plan');
  const history = useFetch('/reminders/history');
  const [error, setError] = useState(null);
  const [testState, setTestState] = useState(null);
  const [voiceOn, setVoiceOn] = useState(null);
  useEffect(() => {
    isVoiceEnabled().then(setVoiceOn);
  }, []);

  async function toggleVoice(value) {
    setVoiceOn(value);
    await setVoiceEnabled(value);
    if (value) say('Voix activée.');
  }

  const p = prefs.data?.preferences;

  async function update(changes) {
    setError(null);
    try {
      await call('/me/preferences', { method: 'PATCH', body: changes });
      await Promise.all([prefs.reload(), plan.reload()]);
      requestReminderSync();
    } catch (e) {
      setError(e.message);
    }
  }

  async function test() {
    const result = await sendTestNotification();
    setTestState(result.message);
  }

  return (
    <Screen>
      <Button title="← Retour" variant="ghost" onPress={() => router.back()} />
      <Header title="Rappels" subtitle="Moins, mais au bon moment." showActions={false} />
      {!p ? <Skeleton height={200} /> : (
        <>
          <Card>
            <View style={styles.between}>
              <View style={{ flex: 1 }}>
                <Text style={styles.body}>Rappels activés</Text>
                <Text style={styles.small}>Seulement quand une activité attend depuis trop longtemps.</Text>
              </View>
              <Switch value={p.remindersEnabled} onValueChange={(v) => update({ remindersEnabled: v })}
                trackColor={{ true: colors.accent, false: colors.surface2 }} thumbColor={colors.text} />
            </View>
          </Card>

          <Card>
            <View style={styles.between}>
              <View style={{ flex: 1 }}>
                <Text style={styles.body}>Voix de KINORA</Text>
                <Text style={styles.small}>
                  Confirme tes rappels et les lit quand ils arrivent. Ne dit jamais le nom d'une activité protégée.
                </Text>
              </View>
              <Switch value={voiceOn ?? true} onValueChange={toggleVoice}
                trackColor={{ true: colors.accent, false: colors.surface2 }} thumbColor={colors.text} />
            </View>
            <Button title="Écouter la voix" variant="ghost" onPress={() => say('Bonjour, je suis KINORA. Je te rappellerai ce qui compte, au bon moment.', { force: true })} />
          </Card>

          <Text style={styles.label}>Heure habituelle</Text>
          <View style={styles.wrap}>
            {TIMES.map((t) => <Chip key={t} label={t} selected={p.defaultReminderTime === t} onPress={() => update({ defaultReminderTime: t })} />)}
          </View>

          <Text style={styles.label}>Heures silencieuses · {p.quietStart} → {p.quietEnd}</Text>
          <View style={styles.wrap}>
            {QUIET_START.map((t) => <Chip key={t} label={`dès ${t}`} selected={p.quietStart === t} onPress={() => update({ quietStart: t })} />)}
          </View>
          <View style={styles.wrap}>
            {QUIET_END.map((t) => <Chip key={t} label={`jusqu'à ${t}`} selected={p.quietEnd === t} onPress={() => update({ quietEnd: t })} />)}
          </View>

          <Text style={styles.label}>Au plus par jour</Text>
          <View style={styles.wrap}>
            {[1, 2, 3, 5].map((n) => <Chip key={n} label={`${n} rappel${n > 1 ? 's' : ''}`} selected={p.maxRemindersPerDay === n} onPress={() => update({ maxRemindersPerDay: n })} />)}
          </View>
        </>
      )}
      {error ? <ErrorState message={error} /> : null}

      <Text style={styles.section}>Prochains rappels</Text>
      {plan.data?.notifications.length === 0 ? <Text style={styles.small}>Aucun rappel prévu : tout est dans le rythme.</Text> : null}
      {plan.data?.notifications.slice(0, 6).map((n) => (
        <View key={n.id} style={styles.row}>
          <Text style={styles.time}>{fmt(n.at)}</Text>
          <Text style={styles.body} numberOfLines={1}>{n.title === 'KINORA' ? '◆ Activité protégée' : n.title}</Text>
        </View>
      ))}

      <Text style={styles.section}>Historique</Text>
      {history.data?.events.length === 0 ? <Text style={styles.small}>Rien pour l'instant.</Text> : null}
      {history.data?.events.slice(0, 10).map((e) => (
        <View key={e.id} style={styles.row}>
          <Text style={styles.time}>{fmt(e.occurredAt)}</Text>
          <Text style={styles.body} numberOfLines={1}>{e.activity?.name ?? '—'} · {EVENT_LABEL[e.kind]}</Text>
        </View>
      ))}

      <Button title="Envoyer une notification d'essai" variant="secondary" onPress={test} />
      {testState ? <Text style={styles.small}>{testState}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { ...type.heading, color: colors.text, marginTop: space.md },
  label: { ...type.label, color: colors.muted, marginTop: space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  between: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  body: { ...type.body, color: colors.text, flexShrink: 1 },
  small: { ...type.small, color: colors.muted },
  row: { flexDirection: 'row', gap: space.md, alignItems: 'center', paddingVertical: space.xs, borderBottomWidth: 1, borderBottomColor: colors.hairline },
  time: { ...type.small, color: colors.accent, width: 130 },
});
