// Une ligne de tâche : cercle à cocher, titre, échéance, projet, sous-tâches.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, space, type } from '../../theme/tokens';
import { dueLabel, PRIORITY_COLOR } from './format';

export function CheckCircle({ done, onPress, size = 24 }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="checkbox" accessibilityState={{ checked: done }}
      style={[styles.check, { width: size, height: size, borderRadius: size / 2 }, done && styles.checkDone]}>
      {done ? <Text style={styles.tick}>✓</Text> : null}
    </Pressable>
  );
}

export default function TaskRow({ task, onToggle, onPress }) {
  const done = task.status === 'done';
  const due = dueLabel(task);
  const meta = [
    due,
    task.project?.name,
    task.subtaskCount ? `${task.subtaskDone}/${task.subtaskCount}` : null,
  ].filter(Boolean);

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <CheckCircle done={done} onPress={onToggle} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.title, done && styles.titleDone]} numberOfLines={2}>{task.title}</Text>
        {meta.length ? (
          <Text style={[styles.meta, task.overdue && { color: colors.accent }]} numberOfLines={1}>{meta.join(' · ')}</Text>
        ) : null}
      </View>
      {!done && task.priority !== 'normal' ? (
        <View style={[styles.prio, { backgroundColor: PRIORITY_COLOR[task.priority] }]} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md,
    borderBottomWidth: 1, borderBottomColor: colors.hairline,
  },
  check: { borderWidth: 1.6, borderColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  checkDone: { backgroundColor: colors.accent, borderColor: colors.accent },
  tick: { color: colors.onAccent, fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 15 },
  title: { ...type.body, color: colors.text },
  titleDone: { color: colors.faint, textDecorationLine: 'line-through' },
  meta: { ...type.small, color: colors.muted },
  prio: { width: 8, height: 8, borderRadius: 4 },
});
