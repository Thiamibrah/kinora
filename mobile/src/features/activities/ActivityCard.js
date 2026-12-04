// Carte d'une activité : nom, rythme, dernière séance, pellicule.
import { StyleSheet, Text, View } from 'react-native';
import Card from '../../components/Card';
import RhythmStrip from '../../components/RhythmStrip';
import { colors, space, type } from '../../theme/tokens';
import { frequencyLabel, sinceLabel } from './format';

export default function ActivityCard({ activity, onPress }) {
  const tag = activity.needsAttention
    ? { text: 'À REPRENDRE', color: colors.accent }
    : activity.status === 'paused'
      ? { text: 'EN PAUSE', color: colors.muted }
      : { text: (activity.category?.name ?? activity.typeLabel).toUpperCase(), color: colors.muted };

  return (
    <Card onPress={onPress}>
      <View style={styles.top}>
        <Text style={[styles.label, { color: tag.color }]}>
          {activity.isSensitive ? '◆ ' : ''}
          {tag.text}
        </Text>
        <Text style={styles.small}>{sinceLabel(activity.daysSinceLast)}</Text>
      </View>
      <Text style={styles.name}>{activity.name}</Text>
      <Text style={styles.small}>{frequencyLabel(activity.frequencyCount, activity.frequencyUnit)}</Text>
      <View style={{ marginTop: space.xs }}>
        <RhythmStrip days={activity.strip} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { ...type.label },
  name: { ...type.title, color: colors.text },
  small: { ...type.small, color: colors.muted },
});
