import { Stack } from 'expo-router';
import { colors } from '../../src/theme/tokens';

// Premier écran affiché quand on n'est pas connecté.
export const unstable_settings = { anchor: 'sign-in' };

// Écrans accessibles sans être connecté : connexion, inscription, mot de passe oublié.
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}
