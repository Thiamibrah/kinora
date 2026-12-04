// Listes Favoris / Plus tard.
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Screen from '../../src/components/Screen';
import Header from '../../src/components/Header';
import Button from '../../src/components/Button';
import Card from '../../src/components/Card';
import Chip from '../../src/components/Chip';
import { EmptyState, ErrorState, Skeleton } from '../../src/components/States';
import { useApi, useFetch } from '../../src/services/useApi';
import { colors, space, type } from '../../src/theme/tokens';

export default function Saved() {
  const params = useLocalSearchParams();
  const [list, setList] = useState(params.list === 'later' ? 'later' : 'favorite');
  const call = useApi();
  const { data, error, loading, reload } = useFetch(`/discover/saved?list=${list}`);
  const [actionError, setActionError] = useState(null);

  async function remove(id) {
    try {
      await call(`/discover/saved/${id}?list=${list}`, { method: 'DELETE' });
      await reload();
    } catch (e) {
      setActionError(e.message);
    }
  }

  return (
    <Screen>
      <Button title="← Retour" variant="ghost" onPress={() => router.back()} />
      <Header title={list === 'favorite' ? 'Favoris' : 'Plus tard'} showActions={false} />
      <View style={styles.row}>
        <Chip label="Favoris" selected={list === 'favorite'} onPress={() => setList('favorite')} />
        <Chip label="Plus tard" selected={list === 'later'} onPress={() => setList('later')} />
      </View>
      {loading && !data ? <Skeleton height={120} /> : null}
      {error ? <ErrorState message={error.message} onRetry={reload} /> : null}
      {actionError ? <ErrorState message={actionError} /> : null}
      {data && data.items.length === 0 ? (
        <EmptyState title="Liste vide" message="Touche « Favori » ou « Plus tard » sur une découverte pour la ranger ici." />
      ) : null}
      {data?.items.map(({ discovery: d }) => (
        <Card key={d.id}>
          <Text style={styles.label}>{d.categoryLabel} · {d.kind}</Text>
          <Text style={styles.title}>{d.title}</Text>
          {d.creator ? <Text style={styles.small}>{d.creator}{d.year ? ` · ${d.year}` : ''}</Text> : null}
          <View style={styles.row}>
            {d.links.map((l) => <Chip key={l.label} label={`${l.label} ↗`} onPress={() => Linking.openURL(l.url)} />)}
            <Chip label="Retirer" onPress={() => remove(d.id)} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  label: { ...type.label, color: colors.muted },
  title: { ...type.title, color: colors.text },
  small: { ...type.small, color: colors.muted },
});
