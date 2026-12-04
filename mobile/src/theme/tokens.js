// Jetons du design system KINORA : direction « sombre chaud » (décision 5),
// d'après la planche d'inspiration : fond brun-noir, cartes vitrées à léger
// dégradé, titres en serif italique, un seul accent ambre qui « brille ».
// RÈGLE : aucun composant n'écrit une couleur, une taille ou une police en dur.

export const colors = {
  bg: '#13110F', // fond brun-noir de tous les écrans
  surface: '#1D1A17', // cartes, barres
  surface2: '#282420', // cartes surélevées, boutons secondaires
  line: '#3A342D', // bordures, séparateurs
  hairline: 'rgba(241, 234, 223, 0.07)', // bord « verre » des cartes
  text: '#F1EADF', // texte principal (ivoire)
  muted: '#A99F92', // texte secondaire
  faint: '#6E655B', // texte tertiaire, graduations
  accent: '#E39A4C', // ambre : action principale, « fait », élément actif
  accentDeep: '#B8692B', // ambre profond (dégradés)
  onAccent: '#1A0F05', // texte posé sur l'ambre
  success: '#7FB39A', // sauge : réussite discrète
  danger: '#D9705E', // erreurs et suppressions uniquement
};

// Dégradés (expo-linear-gradient), toujours du haut vers le bas.
export const gradients = {
  card: ['#26211C', '#1A1715'], // carte vitrée
  cardAccent: ['#3A2716', '#1C1712'], // carte mise en avant (à reprendre)
  screenGlow: ['rgba(227, 154, 76, 0.13)', 'rgba(227, 154, 76, 0)'], // halo chaud en haut d'écran
  button: ['#EDA75C', '#D9863A'], // bouton principal
};

// Noms tels qu'enregistrés par useFonts() dans app/_layout.js.
export const fonts = {
  display: 'InstrumentSerif_400Regular_Italic', // grands titres
  body: 'Manrope_400Regular',
  bodyMedium: 'Manrope_500Medium',
  bodyBold: 'Manrope_700Bold',
  mono: 'IBMPlexMono_400Regular', // chiffres, libellés techniques
};

// Échelle typographique.
export const type = {
  hero: { fontFamily: fonts.display, fontSize: 42, lineHeight: 46 },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32 },
  number: { fontFamily: fonts.bodyBold, fontSize: 34, lineHeight: 38 },
  heading: { fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 24 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.mono, fontSize: 11, lineHeight: 14, letterSpacing: 1, textTransform: 'uppercase' },
};

// Espacements sur une grille de 4.
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };

export const radius = { field: 14, card: 24, sheet: 32, pill: 999 };

// Marge latérale des écrans et taille minimale d'une zone tactile.
export const layout = { screenPadding: 20, minTouch: 44 };

export const motion = { enter: 280 }; // durée d'entrée d'écran, en ms
