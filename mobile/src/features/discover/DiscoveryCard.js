// Carte « affiche » d'une découverte : la vraie image (pochette, affiche,
// photo) quand elle existe, sinon un dégradé à la couleur de la catégorie ;
// un voile sombre garde le titre lisible ; puis raison, gestes et liens.
import { useState } from 'react';
import { ImageBackground, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Chip from '../../components/Chip';
import { colors, fonts, radius, space, type } from '../../theme/tokens';

const POSTER = {
  music: ['#C2602C', '#5E2A16', '#140B07'],
  reading: ['#B9A98C', '#5A4C38', '#14110D'],
  tech: ['#3E5C55', '#1E2B28', '#0E1110'],
  culture: ['#8C6A3A', '#3D2C17', '#120D08'],
  inspiration: ['#C99A4B', '#6B4A1E', '#151008'],
  cinema: ['#9C3E2E', '#45190F', '#120807'],
  world: ['#2E8C9A', '#164650', '#0A1416'],
};

const ACTIONS = [
  ['liked', "J'aime"],
  ['saved', 'Favori'],
  ['later', 'Plus tard'],
  ['not_interested', 'Pas pour moi'],
];

export default function DiscoveryCard({ item, onReact }) {
  const d = item.discovery;
  const done = new Set(item.reactions);
  if (item.saved.favorite) done.add('saved');
  if (item.saved.later) done.add('later');
  const [imageFailed, setImageFailed] = useState(false);
  const image = d.image && !imageFailed ? d.image : null;

  const content = (
    <>
      <View style={styles.top}>
        <Text style={styles.kicker}>{d.categoryLabel} · {d.kind}</Text>
        <Text style={styles.slot}>{item.slot === 'explore' ? 'Exploration' : 'Pour toi'}</Text>
      </View>
      <View>
        <Text style={styles.title}>{d.title}</Text>
        {d.creator ? <Text style={styles.creator}>{d.creator}{d.year ? ` · ${d.year}` : ''}</Text> : null}
      </View>
    </>
  );

  return (
    <View style={styles.wrap}>
      {image ? (
        <ImageBackground source={{ uri: image.url }} style={styles.posterBox} resizeMode="cover"
          onError={() => setImageFailed(true)} accessibilityLabel={`Image : ${d.title}`}>
          {/* Voile du transparent (haut) au sombre (bas) : le titre reste lisible sur toute image. */}
          <LinearGradient colors={['rgba(19,17,15,0.35)', 'rgba(19,17,15,0.15)', 'rgba(19,17,15,0.92)']} style={styles.poster}>
            {content}
          </LinearGradient>
        </ImageBackground>
      ) : (
        <LinearGradient colors={POSTER[d.category] ?? POSTER.music} style={styles.poster}>
          {content}
        </LinearGradient>
      )}
      {image?.credit ? <Text style={styles.credit} numberOfLines={1}>{image.credit}</Text> : null}

      <View style={styles.body}>
        <Text style={styles.reason}>{item.reason}</Text>
        <Text style={styles.text}>{d.description}</Text>
        {d.context ? <Text style={styles.context}>{d.context}</Text> : null}
        <View style={styles.genres}>
          {d.genres.map((g) => <Text key={g} style={styles.genre}>{g}</Text>)}
        </View>

        <View style={styles.row}>
          {ACTIONS.map(([t, label]) => (
            <Chip key={t} label={done.has(t) ? `✓ ${label}` : label} selected={done.has(t)} onPress={() => onReact(item, t)} />
          ))}
        </View>

        <View style={styles.row}>
          {d.links.map((l) => (
            <Pressable key={l.label} style={styles.link}
              onPress={() => { onReact(item, 'opened_link', { silent: true }); Linking.openURL(l.url); }}>
              <Text style={styles.linkText}>{l.label} ↗</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.card, overflow: 'hidden', borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.surface },
  posterBox: { height: 320, backgroundColor: colors.surface2 },
  poster: { height: 320, padding: space.lg + 2, justifyContent: 'space-between' },
  credit: { ...type.small, fontSize: 10, color: colors.faint, paddingHorizontal: space.lg + 2, paddingTop: space.sm },
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  kicker: { ...type.label, color: 'rgba(244,238,226,0.85)' },
  slot: { ...type.label, color: '#F4EEE2', borderWidth: 1, borderColor: 'rgba(244,238,226,0.4)', borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  title: { fontFamily: fonts.display, fontSize: 36, lineHeight: 38, color: '#F4EEE2' },
  creator: { fontFamily: fonts.bodyBold, fontSize: 15, color: '#F4EEE2', marginTop: 4 },
  body: { padding: space.lg + 2, gap: space.md },
  reason: { ...type.small, color: colors.accent },
  text: { ...type.body, color: colors.text },
  context: { ...type.small, color: colors.muted },
  genres: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  genre: { ...type.label, color: colors.faint, textTransform: 'none', borderWidth: 1, borderColor: colors.line, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  link: { paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.pill, backgroundColor: 'rgba(241,234,223,0.06)' },
  linkText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text },
});
