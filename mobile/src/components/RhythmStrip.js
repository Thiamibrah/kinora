// La pellicule : 30 fines images, une par jour, allumées quand l'activité a eu
// lieu ce jour-là. Aujourd'hui est la dernière à droite.
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme/tokens';

export default function RhythmStrip({ days, height = 16 }) {
  const count = days.filter(Boolean).length;
  return (
    <View
      style={[styles.row, { height }]}
      accessible
      accessibilityLabel={`${count} jour${count > 1 ? 's' : ''} pratiqué${count > 1 ? 's' : ''} sur les 30 derniers`}
    >
      {days.map((done, i) => (
        <View key={i} style={[styles.frame, done && styles.done]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 2 },
  frame: { flex: 1, borderRadius: 1.5, backgroundColor: colors.line },
  done: { backgroundColor: colors.accent },
});
