// Progrès : la semaine ou le mois en un coup d'œil. Informer et encourager,
// jamais culpabiliser : on compare à la période d'avant sans juger.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Screen from '../src/components/Screen';
import Header from '../src/components/Header';
import Button from '../src/components/Button';
import Card from '../src/components/Card';
import Chip from '../src/components/Chip';
import { ErrorState, Skeleton } from '../src/components/States';
import { sinceLabel } from '../src/features/activities/format';
import { useFetch } from '../src/services/useApi';
import { colors, fonts, radius, space, type } from '../src/theme/tokens';

const WEEKDAY = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

/** Phrase de comparaison douce : « 3 de plus que la semaine d'avant ». */
function compare(now, before, unit) {
  if (now === before) return `autant que ${unit}`;
  const d = Math.abs(now - before);
  return now > before ? `${d} de plus que ${unit}` : `${d} de moins que ${unit} — chaque séance compte`;
}

function Bars({ series }) {
  const max = Math.max(1, ...series.map((s) => s.count));
  const few = series.length <= 7;
  return (
    <View style={styles.bars}>
      {series.map((s, i) => {
        const d = new Date(`${s.day}T12:00:00Z`);
        const last = i === series.length - 1;
        return (
          <View key={s.day} style={styles.barCol}>
            {few && s.count ? <Text style={styles.barNum}>{s.count}</Text> : null}
            <View style={[styles.bar, { height: 4 + (s.count / max) * 96 }, s.count === 0 && styles.barEmpty, last && styles.barToday]} />
            {few ? <Text style={styles.barDay}>{WEEKDAY[d.getUTCDay()]}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

export default function Progress() {
  const [period, setPeriod] = useState('week');
  const { data, error, loading, reload } = useFetch(`/progress?period=${period}`);
  const unit = period === 'week' ? 'la semaine d’avant' : 'le mois d’avant';
  const maxTop = Math.max(1, ...(data?.topActivities ?? []).map((a) => a.count));

  return (
    <Screen>
      <Button title="← Retour" variant="ghost" onPress={() => router.back()} />
      <Header title="Progrès" subtitle="Ce que tu as entretenu." showActions={false} />
      <View style={styles.row}>
        <Chip label="7 jours" selected={period === 'week'} onPress={() => setPeriod('week')} />
        <Chip label="30 jours" selected={period === 'month'} onPress={() => setPeriod('month')} />
      </View>

      {loading && !data ? <Skeleton height={240} /> : null}
      {error ? <ErrorState message={error.message} onRetry={reload} /> : null}

      {data ? (
        <>
          <View style={styles.tiles}>
            <Card style={styles.tile}>
              <Text style={styles.tileLabel}>Séances</Text>
              <Text style={styles.big}>{data.sessions.count}</Text>
              <Text style={styles.small}>{compare(data.sessions.count, data.sessions.previous, unit)}</Text>
            </Card>
            <Card style={styles.tile}>
              <Text style={styles.tileLabel}>Jours actifs</Text>
              <Text style={styles.big}>{data.activeDays}<Text style={styles.of}> / {data.days}</Text></Text>
              <Text style={styles.small}>jours avec au moins une séance</Text>
            </Card>
          </View>

          <Card>
            <Text style={styles.tileLabel}>Séances par jour</Text>
            <Bars series={data.series} />
          </Card>

          <Text style={styles.section}>Les plus pratiquées</Text>
          {data.topActivities.length === 0 ? <Text style={styles.small}>Aucune séance sur la période pour l'instant.</Text> : null}
          {data.topActivities.map((a) => (
            <View key={a.id} style={styles.topRow}>
              <View style={styles.topText}>
                <Text style={styles.body} numberOfLines={1}>{a.name}</Text>
                <Text style={styles.small}>{a.typeLabel}</Text>
              </View>
              <View style={styles.track}><View style={[styles.fill, { width: `${(a.count / maxTop) * 100}%` }]} /></View>
              <Text style={styles.count}>{a.count}</Text>
            </View>
          ))}

          {data.toResume.length ? (
            <>
              <Text style={styles.section}>À reprendre quand tu veux</Text>
              {data.toResume.map((a) => (
                <Text key={a.id} style={styles.body} onPress={() => router.push(`/activity/${a.id}`)}>
                  {a.name} <Text style={styles.small}>· {a.status === 'paused' ? 'en pause' : sinceLabel(a.daysSinceLast)}</Text>
                </Text>
              ))}
            </>
          ) : null}

          <Text style={styles.section}>Tâches</Text>
          <Text style={styles.body}>
            {data.tasks.done} terminée{data.tasks.done > 1 ? 's' : ''} <Text style={styles.small}>· {compare(data.tasks.done, data.tasks.previous, unit)}</Text>
          </Text>

          <Text style={styles.section}>Découvertes</Text>
          <Text style={styles.small}>{data.discover.shown} proposées sur la période.</Text>
          {data.discover.byCategory.map((c) => (
            <Text key={c.category} style={styles.body}>
              {c.label} <Text style={styles.small}>· {c.liked} j'aime · {c.saved} favori{c.saved > 1 ? 's' : ''} · {c.later} plus tard</Text>
            </Text>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm },
  tiles: { flexDirection: 'row', gap: space.md },
  tile: { flex: 1 },
  tileLabel: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  big: { fontFamily: fonts.bodyBold, fontSize: 40, lineHeight: 46, color: colors.accent },
  of: { fontSize: 18, color: colors.muted },
  section: { ...type.heading, color: colors.text, marginTop: space.md },
  body: { ...type.body, color: colors.text },
  small: { ...type.small, color: colors.muted },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 130, marginTop: space.sm },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  bar: { width: '100%', borderRadius: radius.pill, backgroundColor: colors.accentDeep },
  barEmpty: { backgroundColor: colors.line },
  barToday: { backgroundColor: colors.accent },
  barNum: { ...type.small, fontSize: 11, color: colors.muted },
  barDay: { ...type.small, fontSize: 11, color: colors.faint },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  topText: { width: 120 },
  track: { flex: 1, height: 8, borderRadius: radius.pill, backgroundColor: colors.surface2, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.accent },
  count: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text, width: 28, textAlign: 'right' },
});
