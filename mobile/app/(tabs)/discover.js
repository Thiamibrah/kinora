// Découvrir : les fiches du jour en CARROUSEL — une carte à la fois, on glisse
// vers la gauche pour la suivante (la carte d'après dépasse un peu sur le bord
// pour montrer qu'il y a une suite). Points et compteur en dessous.
import { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import Screen from '../../src/components/Screen';
import Header from '../../src/components/Header';
import Button from '../../src/components/Button';
import { EmptyState, ErrorState, Skeleton } from '../../src/components/States';
import DiscoveryCard from '../../src/features/discover/DiscoveryCard';
import { useApi, useFetch } from '../../src/services/useApi';
import { colors, fonts, layout, space, type } from '../../src/theme/tokens';

const PEEK = 28; // largeur visible de la carte suivante
const GAP = space.md;

export default function Discover() {
  const call = useApi();
  const { data, error, loading, reload } = useFetch('/discover/today');
  const [actionError, setActionError] = useState(null);
  const [index, setIndex] = useState(0);
  const listRef = useRef(null);
  const { width } = useWindowDimensions();

  // Largeur d'une carte : l'écran moins les marges et le bout de la suivante.
  const cardWidth = width - layout.screenPadding * 2 - PEEK;
  const step = cardWidth + GAP;
  const items = data?.items ?? [];

  async function react(item, kind, { silent = false } = {}) {
    setActionError(null);
    try {
      await call(`/discover/${item.assignmentId}/interactions`, { method: 'POST', body: { type: kind } });
      if (!silent) await reload();
    } catch (e) {
      if (!silent) setActionError(e.message);
    }
  }

  const goTo = (i) => listRef.current?.scrollToOffset({ offset: i * step, animated: true });

  return (
    <Screen>
      <Header title="Découvrir" subtitle="Une sélection chaque jour." />
      <View style={styles.row}>
        <Button title="Favoris" variant="secondary" onPress={() => router.push('/discover/saved?list=favorite')} />
        <Button title="Plus tard" variant="secondary" onPress={() => router.push('/discover/saved?list=later')} />
        <Button title="Réglages" variant="ghost" onPress={() => router.push('/discover/settings')} />
      </View>

      {loading && !data ? <Skeleton height={420} /> : null}
      {error ? <ErrorState message={error.message} onRetry={reload} /> : null}
      {actionError ? <ErrorState message={actionError} /> : null}

      {data && items.length === 0 ? (
        <EmptyState title="Rien de nouveau aujourd'hui" message="Le catalogue de tes catégories est épuisé pour l'instant. De nouvelles fiches arrivent par lots." />
      ) : null}

      {items.length ? (
        <>
          <View style={styles.counterRow}>
            <Text style={styles.counter}>{Math.min(index + 1, items.length)} / {items.length}</Text>
            <Text style={styles.hint}>Glisse pour la suivante →</Text>
          </View>

          {/* La liste sort des marges de l'écran (marginHorizontal négatif) pour
              que les cartes glissent jusqu'au bord. */}
          <FlatList
            ref={listRef}
            data={items}
            keyExtractor={(it) => String(it.assignmentId)}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={step}
            decelerationRate="fast"
            disableIntervalMomentum
            style={{ marginHorizontal: -layout.screenPadding }}
            contentContainerStyle={{ paddingHorizontal: layout.screenPadding, gap: GAP }}
            onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / step))}
            renderItem={({ item }) => (
              <View style={{ width: cardWidth }}>
                <DiscoveryCard item={item} onReact={react} />
              </View>
            )}
          />

          <View style={styles.dots}>
            {items.map((it, i) => (
              <Pressable key={it.assignmentId} onPress={() => goTo(i)} hitSlop={6}
                accessibilityLabel={`Découverte ${i + 1}`}>
                <View style={[styles.dot, i === index && styles.dotActive]} />
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      {data?.exhausted.length ? (
        <Text style={styles.small}>Pas encore de fiches pour : {data.exhausted.join(', ')}.</Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  counterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  counter: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text },
  hint: { ...type.small, color: colors.faint },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, flexWrap: 'wrap' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.line },
  dotActive: { width: 18, backgroundColor: colors.accent },
  small: { ...type.small, color: colors.muted },
});
