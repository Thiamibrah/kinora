// Liste des activités (actives et en pause), avec leur pellicule de 30 jours.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Screen from '../../src/components/Screen';
import Header from '../../src/components/Header';
import Button from '../../src/components/Button';
import Chip from '../../src/components/Chip';
import { EmptyState, ErrorState, Skeleton } from '../../src/components/States';
import ActivityCard from '../../src/features/activities/ActivityCard';
import { useFetch } from '../../src/services/useApi';
import { colors, space, type } from '../../src/theme/tokens';

export default function Activities() {
  const [showArchived, setShowArchived] = useState(false);
  const { data, error, loading, reload } = useFetch(
    showArchived ? '/activities?status=archived' : '/activities'
  );
  const list = data?.activities ?? [];

  return (
    <Screen>
      <Header title="Activités" subtitle="Ton rythme, sur 30 jours." />
      <View style={styles.filters}>
        <Chip label="En cours" selected={!showArchived} onPress={() => setShowArchived(false)} />
        <Chip label="Archivées" selected={showArchived} onPress={() => setShowArchived(true)} />
      </View>

      {loading && !data ? <Skeleton height={120} /> : null}
      {error ? <ErrorState message={error.message} onRetry={reload} /> : null}

      {data && list.length === 0 ? (
        showArchived ? (
          <EmptyState title="Rien d'archivé" message="Les activités que tu archives sont rangées ici." />
        ) : (
          <EmptyState
            title="Aucune activité pour l'instant"
            message="Ajoute ce que tu veux entretenir, à ton rythme."
          />
        )
      ) : null}

      {list.map((a) => (
        <ActivityCard key={a.id} activity={a} onPress={() => router.push(`/activity/${a.id}`)} />
      ))}

      {!showArchived ? <Button title="Nouvelle activité" variant="secondary" onPress={() => router.push('/activity/new')} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...type.hero, color: colors.text, marginTop: space.xl },
  filters: { flexDirection: 'row', gap: space.sm },
});
