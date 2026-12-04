// Onglet « Moi », version sprint 0 : vitrine du design system, pour valider
// l'apparence des composants directement sur ton téléphone.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Screen from '../src/components/Screen';
import Button from '../src/components/Button';
import Card from '../src/components/Card';
import TextField from '../src/components/TextField';
import { EmptyState, ErrorState, Skeleton } from '../src/components/States';
import { colors, radius, space, type } from '../src/theme/tokens';

const SWATCHES = ['bg', 'surface', 'surface2', 'text', 'accent', 'success', 'danger'];

export default function Me() {
  const [pages, setPages] = useState('4');
  const [book, setBook] = useState('');

  return (
    <Screen>
      <Text style={styles.title}>Design system</Text>

      <Text style={styles.label}>Couleurs</Text>
      <View style={styles.swatches}>
        {SWATCHES.map((name) => (
          <View key={name} style={[styles.swatch, { backgroundColor: colors[name] }]} />
        ))}
      </View>

      <Text style={styles.label}>Typographie</Text>
      <Text style={styles.hero}>Lecture du Coran</Text>
      <Text style={styles.heading}>Titre de section</Text>
      <Text style={styles.body}>Texte courant, lisible et calme.</Text>
      <Text style={styles.mono}>6 jours · 4 pages</Text>

      <Text style={styles.label}>Boutons</Text>
      <Button title="Enregistrer la séance" onPress={() => {}} />
      <Button title="Reporter" variant="secondary" onPress={() => {}} />
      <Button title="En cours…" loading onPress={() => {}} />
      <Button title="Supprimer" variant="danger" onPress={() => {}} />

      <Text style={styles.label}>Champs</Text>
      <TextField label="Pages lues" value={pages} onChangeText={setPages} keyboardType="number-pad" />
      <TextField label="Livre" value={book} onChangeText={setBook} error={book ? null : 'Indique le titre du livre.'} />

      <Text style={styles.label}>Carte</Text>
      <Card onPress={() => {}}>
        <Text style={[styles.mono, { color: colors.accent }]}>À REPRENDRE · 6 JOURS</Text>
        <Text style={styles.cardTitle}>Lecture</Text>
        <Text style={styles.small}>3 fois par semaine</Text>
      </Card>

      <Text style={styles.label}>États</Text>
      <Card>
        <Skeleton width="50%" />
        <Skeleton />
      </Card>
      <EmptyState title="Aucune activité" message="Ajoute ce que tu veux entretenir." actionTitle="Ajouter" onAction={() => {}} />
      <ErrorState message="Serveur injoignable. Vérifie ta connexion." onRetry={() => {}} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...type.hero, color: colors.text, marginTop: space.xl },
  label: { ...type.label, color: colors.muted, marginTop: space.md },
  swatches: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  swatch: { width: 40, height: 40, borderRadius: radius.field, borderWidth: 1, borderColor: colors.line },
  hero: { ...type.title, color: colors.text },
  heading: { ...type.heading, color: colors.text },
  body: { ...type.body, color: colors.text },
  small: { ...type.small, color: colors.muted },
  mono: { ...type.label, color: colors.muted, textTransform: 'none' },
  cardTitle: { ...type.title, color: colors.text },
});
