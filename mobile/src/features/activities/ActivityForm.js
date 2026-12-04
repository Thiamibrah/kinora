// Formulaire d'activité, partagé par « Nouvelle activité » et « Modifier ».
//   <ActivityForm initial={activity} lockType submitTitle="Enregistrer" onSubmit={async (body) => …} />
// onSubmit reçoit le corps prêt à envoyer à l'API ; s'il lève une erreur,
// elle s'affiche dans le formulaire (sous le bon champ si possible).
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import TextField from '../../components/TextField';
import { ErrorState, Skeleton } from '../../components/States';
import { fieldErrors } from '../auth/fieldErrors';
import { frequencyLabel } from './format';
import { useFetch } from '../../services/useApi';
import { colors, radius, space, type } from '../../theme/tokens';

const UNITS = [['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois']];
const PRIORITIES = [['low', 'Basse'], ['normal', 'Normale'], ['high', 'Haute']];
const REMINDER_TIMES = [[null, 'Habituelle'], ['07:00', '07:00'], ['12:00', '12:00'], ['18:00', '18:00'], ['20:00', '20:00']];

export default function ActivityForm({ initial, lockType = false, submitTitle, onSubmit, onCancel }) {
  const types = useFetch('/activity-types');
  const cats = useFetch('/activity-categories');

  const [typeKey, setTypeKey] = useState(initial?.type ?? 'generic');
  const [name, setName] = useState(initial?.name ?? '');
  const [categoryId, setCategoryId] = useState(initial?.category?.id ?? null);
  const [count, setCount] = useState(initial?.frequencyCount ?? 1);
  const [unit, setUnit] = useState(initial?.frequencyUnit ?? 'week');
  const [delay, setDelay] = useState(initial?.reminderAfterDays ? String(initial.reminderAfterDays) : '');
  const [priority, setPriority] = useState(initial?.priority ?? 'normal');
  const [sensitive, setSensitive] = useState(initial?.isSensitive ?? false);
  const [reminderEnabled, setReminderEnabled] = useState(initial?.reminderEnabled ?? true);
  const [reminderTime, setReminderTime] = useState(initial?.reminderTime ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Nouvelle activité : un type sensible (Coran) coche la protection (décision 6).
  // On ne le fait qu'au CHANGEMENT de type, pas au premier affichage d'une
  // activité existante (son réglage actuel est respecté).
  const typeIsSensitive = types.data?.types.find((t) => t.key === typeKey)?.sensitive;
  const lastType = useRef(initial ? typeKey : null);
  useEffect(() => {
    if (typeIsSensitive === undefined || lastType.current === typeKey) return;
    lastType.current = typeKey;
    setSensitive(typeIsSensitive);
  }, [typeKey, typeIsSensitive]);

  function pickType(t) {
    setTypeKey(t.key);
    if (!name || types.data.types.some((x) => x.label === name)) setName(t.key === 'generic' ? '' : t.label);
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        name,
        ...(lockType ? {} : { type: typeKey }),
        categoryId,
        frequencyCount: count,
        frequencyUnit: unit,
        reminderAfterDays: delay ? Number(delay) : null,
        priority,
        isSensitive: sensitive,
        reminderEnabled,
        reminderTime,
      });
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  if (!types.data) return <Skeleton height={200} />;
  const errs = fieldErrors(error);

  return (
    <>
      <Text style={styles.label}>Type{lockType ? ' (fixé : des séances existent déjà)' : ''}</Text>
      <View style={styles.wrap}>
        {types.data.types
          .filter((t) => !lockType || t.key === typeKey)
          .map((t) => (
            <Chip key={t.key} label={t.label} selected={typeKey === t.key} onPress={lockType ? undefined : () => pickType(t)} />
          ))}
      </View>

      <TextField label="Nom" value={name} onChangeText={setName} error={errs.name} placeholder="Ex. Lecture du soir" />

      <Text style={styles.label}>Catégorie</Text>
      <View style={styles.wrap}>
        <Chip label="Aucune" selected={categoryId === null} onPress={() => setCategoryId(null)} />
        {cats.data?.categories.map((c) => (
          <Chip key={c.id} label={c.name} selected={categoryId === c.id} onPress={() => setCategoryId(c.id)} />
        ))}
      </View>

      <Text style={styles.label}>Rythme souhaité · {frequencyLabel(count, unit)}</Text>
      <View style={styles.row}>
        <Button title="−" variant="secondary" onPress={() => setCount(Math.max(1, count - 1))} />
        <Text style={styles.count}>{count}</Text>
        <Button title="+" variant="secondary" onPress={() => setCount(Math.min(31, count + 1))} />
        <Text style={styles.small}>fois par</Text>
      </View>
      <View style={styles.wrap}>
        {UNITS.map(([k, l]) => <Chip key={k} label={l} selected={unit === k} onPress={() => setUnit(k)} />)}
      </View>

      <TextField
        label="À reprendre après combien de jours sans séance ? (facultatif)"
        value={delay}
        onChangeText={(v) => setDelay(v.replace(/\D/g, ''))}
        keyboardType="number-pad"
        maxLength={3}
        error={errs.reminderAfterDays}
        placeholder="Laisser vide : calculé d'après le rythme"
      />

      <Text style={styles.label}>Priorité</Text>
      <View style={styles.wrap}>
        {PRIORITIES.map(([k, l]) => <Chip key={k} label={l} selected={priority === k} onPress={() => setPriority(k)} />)}
      </View>

      <Pressable style={styles.toggle} onPress={() => setSensitive(!sensitive)} accessibilityRole="switch"
        accessibilityState={{ checked: sensitive }}>
        <View style={{ flex: 1, gap: space.xs }}>
          <Text style={styles.body}>◆ Activité protégée</Text>
          <Text style={styles.small}>Exclue des statistiques anonymes : seul « une activité a été faite » est compté.</Text>
        </View>
        <Switch value={sensitive} onValueChange={setSensitive}
          trackColor={{ true: colors.accent, false: colors.surface2 }} thumbColor={colors.text} />
      </Pressable>

      <Pressable style={styles.toggle} onPress={() => setReminderEnabled(!reminderEnabled)} accessibilityRole="switch"
        accessibilityState={{ checked: reminderEnabled }}>
        <View style={{ flex: 1, gap: space.xs }}>
          <Text style={styles.body}>Me rappeler si je m'arrête</Text>
          <Text style={styles.small}>Une notification douce quand l'activité devient « à reprendre ». Jamais tous les jours.</Text>
        </View>
        <Switch value={reminderEnabled} onValueChange={setReminderEnabled}
          trackColor={{ true: colors.accent, false: colors.surface2 }} thumbColor={colors.text} />
      </Pressable>
      {reminderEnabled ? (
        <View style={styles.wrap}>
          {REMINDER_TIMES.map(([v, l]) => <Chip key={l} label={l} selected={reminderTime === v} onPress={() => setReminderTime(v)} />)}
        </View>
      ) : null}

      {error && !error.details ? <ErrorState message={error.message} /> : null}
      <Button title={submitTitle} onPress={submit} loading={busy} disabled={!name.trim()} />
      <Button title="Annuler" variant="ghost" onPress={onCancel} />
    </>
  );
}

const styles = StyleSheet.create({
  label: { ...type.label, color: colors.muted, marginTop: space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  count: { ...type.title, color: colors.text, minWidth: 32, textAlign: 'center' },
  body: { ...type.body, color: colors.text },
  small: { ...type.small, color: colors.muted },
  toggle: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg,
    borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface,
  },
});
