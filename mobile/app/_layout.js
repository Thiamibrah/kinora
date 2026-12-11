// Disposition racine : s'exécute avant tout écran.
// 1. charge les polices (écran de démarrage natif pendant ce temps) ;
// 2. affiche le loader KINORA tant que l'on vérifie la connexion, et au moins
//    1,6 s pour que l'animation ait le temps d'être vue ;
// 3. aiguille : connecté → onglets ; pas connecté → écrans (auth).
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif';
import { Manrope_400Regular, Manrope_500Medium, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { IBMPlexMono_400Regular } from '@expo-google-fonts/ibm-plex-mono';
import AppLoader from '../src/components/AppLoader';
import { AuthProvider, useAuth } from '../src/features/auth/AuthProvider';
import ReminderSync from '../src/features/reminders/ReminderSync';
import { applyUpdateIfAvailable } from '../src/services/updates';
import { colors } from '../src/theme/tokens';

SplashScreen.preventAutoHideAsync();
const MIN_LOADER_MS = 1600;

function Navigation() {
  const { ready, user } = useAuth();
  const [fontsLoaded, fontError] = useFonts({
    InstrumentSerif_400Regular_Italic,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_700Bold,
    IBMPlexMono_400Regular,
  });
  const fontsDone = fontsLoaded || fontError;
  const [minTimeDone, setMinTimeDone] = useState(false);
  const [loaderGone, setLoaderGone] = useState(false);

  // Au démarrage : appliquer tout de suite une mise à jour à distance s'il y en a une.
  useEffect(() => {
    applyUpdateIfAvailable();
  }, []);

  // Dès que les polices sont là, on remplace l'écran natif par notre loader.
  useEffect(() => {
    if (!fontsDone) return;
    SplashScreen.hideAsync();
    const t = setTimeout(() => setMinTimeDone(true), MIN_LOADER_MS);
    return () => clearTimeout(t);
  }, [fontsDone]);

  const appReady = fontsDone && ready && minTimeDone;
  // Laisse au fondu (450 ms) le temps de finir avant de retirer le loader.
  useEffect(() => {
    if (!appReady) return;
    const t = setTimeout(() => setLoaderGone(true), 500);
    return () => clearTimeout(t);
  }, [appReady]);

  if (!fontsDone) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {ready ? (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade_from_bottom' }}>
          {/* Stack.Protected : ces écrans n'existent que si guard est vrai.
              Se connecter ou se déconnecter bascule automatiquement de l'un à l'autre. */}
          <Stack.Protected guard={!!user}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="activity/new" options={{ presentation: 'modal' }} />
            <Stack.Screen name="activity/[id]/index" />
            <Stack.Screen name="activity/[id]/log" options={{ presentation: 'modal' }} />
            <Stack.Screen name="activity/[id]/edit" options={{ presentation: 'modal' }} />
            <Stack.Screen name="task/new" options={{ presentation: 'modal' }} />
            <Stack.Screen name="task/[id]/index" />
            <Stack.Screen name="task/[id]/edit" options={{ presentation: 'modal' }} />
            <Stack.Screen name="discover/saved" />
            <Stack.Screen name="discover/settings" />
            <Stack.Screen name="progress" />
            <Stack.Screen name="profile" />
            <Stack.Screen name="privacy" />
            <Stack.Screen name="reminders" />
            <Stack.Screen name="design-system" />
          </Stack.Protected>
          <Stack.Protected guard={!user}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
      ) : null}
      {ready && user ? <ReminderSync /> : null}
      {!loaderGone ? <AppLoader visible={!appReady} /> : null}
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Navigation />
    </AuthProvider>
  );
}
