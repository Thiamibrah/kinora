// Accueil, d'après la planche d'inspiration :
//   en-tête (salutation, cloche, avatar) → semaine en un coup d'œil →
//   deux tuiles (séances 7 j, régularité) → à reprendre → fil des séances.
// Toutes les données viennent d'un seul appel : GET /home.
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Screen from '../../src/components/Screen';
import Header from '../../src/components/Header';
import Card from '../../src/components/Card';
import Button from '../../src/components/Button';
import Gauge from '../../src/components/Gauge';
import RhythmStrip from '../../src/components/RhythmStrip';
import { EmptyState, ErrorState, Skeleton } from '../../src/components/States';
import { useAuth } from '../../src/features/auth/AuthProvider';
import { resumeMessage } from '../../src/features/activities/format';
import TaskRow from '../../src/features/tasks/TaskRow';
import { dayLine, greeting } from '../../src/features/home/greeting';
import { useApi, useFetch } from '../../src/services/useApi';
import { colors, fonts, radius, space, type } from '../../src/theme/tokens';

const WEEKDAY = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

function todayLabel() {
  return new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

// La semaine en un coup d'œil : jour, date, et un point par activité pratiquée.
function WeekRow({ week }) {
  return (
    <View style={styles.week}>
      {week.map((d, i) => {
        const date = new Date(`${d.day}T12:00:00Z`);
        const today = i === week.length - 1;
        return (
          <View key={d.day} style={styles.weekDay}>
            <Text style={styles.weekName}>{WEEKDAY[date.getUTCDay()]}</Text>
            <View style={[styles.weekNum, today && styles.weekToday]}>
              <Text style={[styles.weekNumText, today && { color: colors.onAccent }]}>{date.getUTCDate()}</Text>
            </View>
            <View style={styles.dots}>
              {Array.from({ length: Math.min(d.count, 4) }, (_, k) => <View key={k} style={styles.dot} />)}
            </View>
          </View>
        );
      })}
    </View>
  );
}

// Mini-histogramme des 7 jours (barres fines, aujourd'hui en ambre).
function Bars({ week }) {
  const max = Math.max(1, ...week.map((d) => d.count));
  return (
    <View style={styles.bars}>
      {week.map((d, i) => (
        <View key={d.day} style={[styles.bar, { height: 6 + (d.count / max) * 38 },
          i === week.length - 1 ? { backgroundColor: colors.accent } : null]} />
      ))}
    </View>
  );
}

export default function Home() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useFetch('/home');
  const upcoming = useFetch('/tasks/upcoming');
  const call = useApi();
  // L'heure est relue à chaque rechargement de l'écran (useFetch recharge quand
  // on revient sur l'Accueil) : « Bonjour » devient « Bonsoir » sans redémarrer.
  const now = new Date();
  const hello = greeting(now, user.displayName);

  async function toggleTask(t) {
    try {
      await call(`/tasks/${t.id}`, { method: 'PATCH', body: { status: t.status === 'done' ? 'todo' : 'done' } });
    } catch {
      // réseau coupé : la liste rechargée montrera l'état réel
    }
    upcoming.reload();
  }

  return (
    <Screen>
      <Header kicker={hello.hello} title={hello.name} subtitle={todayLabel()} />
      {data ? <Text style={styles.dayLine}>{dayLine(data.summary, upcoming.data?.tasks, now)}</Text> : null}

      {loading && !data ? (
        <>
          <Skeleton height={70} />
          <View style={styles.tiles}><View style={{ flex: 1 }}><Skeleton height={150} /></View><View style={{ flex: 1 }}><Skeleton height={150} /></View></View>
        </>
      ) : null}
      {error ? <ErrorState message={error.message} onRetry={reload} /> : null}

      {data ? (
        <>
          <WeekRow week={data.week} />

          <View style={styles.tiles}>
            <Card style={styles.tile} onPress={() => router.push('/progress')}>
              <Text style={styles.tileTitle}>Séances</Text>
              <Text style={styles.big}>{data.summary.doneLast7Days}</Text>
              <Bars week={data.week} />
              <Text style={styles.small}>ces 7 derniers jours</Text>
            </Card>
            <Card style={styles.tile}>
              <Text style={styles.tileTitle}>Régularité</Text>
              <View style={{ alignItems: 'center' }}><Gauge value={data.summary.regularity} size={124} /></View>
              <Text style={styles.small}>
                {data.summary.regularity == null ? 'aucune activité' : `${data.summary.activeCount - data.summary.attentionCount} / ${data.summary.activeCount} dans leur rythme`}
              </Text>
            </Card>
          </View>

          {data.summary.activeCount === 0 ? (
            <Card>
              <EmptyState
                title="Ton rythme commence ici"
                message="Lecture, sport, Coran, apprentissage… à la fréquence que tu choisis."
                actionTitle="Ajouter une activité"
                onAction={() => router.push('/activity/new')}
              />
            </Card>
          ) : null}

          {data.attention.length > 0 ? <Text style={styles.section}>À reprendre</Text> : null}
          {data.attention.map((a) => (
            <Card key={a.id} accent onPress={() => router.push(`/activity/${a.id}`)}>
              <Text style={[styles.label, { color: colors.accent }]}>{a.isSensitive ? '◆ ' : ''}{a.typeLabel}</Text>
              <Text style={styles.name}>{a.name}</Text>
              <Text style={styles.small}>{resumeMessage(a)}</Text>
              <RhythmStrip days={a.strip} />
              <View style={{ marginTop: space.xs }}>
                <Button title="Enregistrer une séance" onPress={() => router.push(`/activity/${a.id}/log`)} />
              </View>
            </Card>
          ))}

          {upcoming.data?.tasks.length ? (
            <>
              <View style={styles.between}>
                <Text style={styles.section}>Prochaines tâches</Text>
                <Text style={styles.link} onPress={() => router.push('/tasks')}>Tout voir</Text>
              </View>
              {upcoming.data.tasks.map((t) => (
                <TaskRow key={t.id} task={t} onToggle={() => toggleTask(t)} onPress={() => router.push(`/task/${t.id}`)} />
              ))}
            </>
          ) : null}

          {data.recent.length > 0 ? <Text style={styles.section}>Dernières séances</Text> : null}
          {data.recent.map((l, i) => {
            const d = new Date(l.doneAt);
            return (
              <View key={l.id} style={styles.tlRow}>
                <Text style={styles.tlTime}>{d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</Text>
                <View style={styles.tlRail}>
                  <View style={styles.tlNode} />
                  {i < data.recent.length - 1 ? <View style={styles.tlLine} /> : null}
                </View>
                <View style={styles.tlBody}>
                  <Text style={styles.tlMeta}>{d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} · {l.activity.typeLabel}</Text>
                  <Text style={styles.tlName} numberOfLines={1}>{l.activity.name}</Text>
                </View>
              </View>
            );
          })}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { ...type.heading, color: colors.text, marginTop: space.sm },
  dayLine: { ...type.body, color: colors.text, marginTop: -space.xs },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  link: { ...type.small, color: colors.accent },
  label: { ...type.label },
  name: { ...type.title, color: colors.text },
  small: { ...type.small, color: colors.muted },

  week: { flexDirection: 'row', justifyContent: 'space-between' },
  weekDay: { alignItems: 'center', gap: 6, flex: 1 },
  weekName: { ...type.small, color: colors.faint },
  weekNum: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  weekToday: { backgroundColor: colors.accent },
  weekNumText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text },
  dots: { flexDirection: 'row', gap: 3, height: 6 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.accent, opacity: 0.85 },

  tiles: { flexDirection: 'row', gap: space.md },
  tile: { flex: 1, minHeight: 168, justifyContent: 'space-between' },
  tileTitle: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  big: { fontFamily: fonts.bodyBold, fontSize: 40, lineHeight: 44, color: colors.accent },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 44 },
  bar: { flex: 1, borderRadius: radius.pill, backgroundColor: colors.line },

  tlRow: { flexDirection: 'row', gap: space.md, minHeight: 58 },
  tlTime: { ...type.small, color: colors.faint, width: 42, paddingTop: 2 },
  tlRail: { alignItems: 'center', width: 14 },
  tlNode: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.bg, marginTop: 4 },
  tlLine: { flex: 1, width: 1.5, backgroundColor: colors.line, marginTop: 4 },
  tlBody: { flex: 1, gap: 2, paddingBottom: space.md },
  tlMeta: { ...type.small, color: colors.faint },
  tlName: { ...type.heading, color: colors.text },
});
