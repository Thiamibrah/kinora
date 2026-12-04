// Réglages Découvrir : catégories actives et part d'exploration.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Screen from '../../src/components/Screen';
import Header from '../../src/components/Header';
import Button from '../../src/components/Button';
import Chip from '../../src/components/Chip';
import { ErrorState, Skeleton } from '../../src/components/States';
import { useApi, useFetch } from '../../src/services/useApi';
import { colors, space, type } from '../../src/theme/tokens';

const RATIOS = [0, 0.15, 0.3, 0.45, 0.6];

export default function DiscoverSettings() {
  const call = useApi();
  const { data, error, reload } = useFetch('/discover/preferences');
  const [actionError, setActionError] = useState(null);
  const p = data?.preferences;

  async function update(body) {
    setActionError(null);
    try {
      await call('/discover/preferences', { method: 'PATCH', body });
      await reload();
    } catch (e) {
      setActionError(e.message);
    }
  }

  const toggle = (key) => {
    const active = p.categories.filter((c) => c.active).map((c) => c.key);
    update({ categories: active.includes(key) ? active.filter((k) => k !== key) : [...active, key] });
  };

  return (
    <Screen>
      <Button title="← Retour" variant="ghost" onPress={() => router.back()} />
      <Header title="Découvrir" subtitle="Ce que tu reçois chaque jour." showActions={false} />
      {error ? <ErrorState message={error.message} onRetry={reload} /> : null}
      {!p ? <Skeleton height={160} /> : (
        <>
          <Text style={styles.label}>Catégories</Text>
          <View style={styles.row}>
            {p.categories.map((c) => <Chip key={c.key} label={c.label} selected={c.active} onPress={() => toggle(c.key)} />)}
          </View>

          <Text style={styles.label}>Exploration · {Math.round(p.exploreRatio * 100)} %</Text>
          <View style={styles.row}>
            {RATIOS.map((r) => <Chip key={r} label={`${Math.round(r * 100)} %`} selected={Math.abs(p.exploreRatio - r) < 0.001} onPress={() => update({ exploreRatio: r })} />)}
          </View>
          <Text style={styles.small}>
            La part des découvertes choisies hors de tes goûts habituels, pour élargir l'horizon. Le reste est proche de ce que tu aimes.
          </Text>
        </>
      )}
      {actionError ? <ErrorState message={actionError} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  label: { ...type.label, color: colors.muted, marginTop: space.sm },
  small: { ...type.small, color: colors.muted },
});
