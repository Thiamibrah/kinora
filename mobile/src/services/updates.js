// Mises à jour à distance (EAS Update).
//
// Par défaut, une mise à jour téléchargée ne s'applique qu'au lancement
// SUIVANT, ce qui la rend invisible et déroutante. Ici, au démarrage, on
// vérifie, on télécharge et on relance l'app tout de suite si une nouvelle
// version existe : la correction est visible dès la première ouverture.
//
// Dans Expo Go et en développement, les mises à jour sont désactivées : tout
// est ignoré sans erreur.
import * as Updates from 'expo-updates';

/** Cherche une mise à jour ; si elle existe, la télécharge et relance l'app. */
export async function applyUpdateIfAvailable() {
  if (__DEV__ || !Updates.isEnabled) return { status: 'disabled' };
  try {
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) return { status: 'up-to-date' };
    await Updates.fetchUpdateAsync();
    await Updates.reloadAsync(); // l'app redémarre sur la nouvelle version
    return { status: 'reloading' };
  } catch (e) {
    // Pas de réseau, serveur d'Expo indisponible… on garde la version actuelle.
    return { status: 'error', message: e?.message ?? String(e) };
  }
}

/** Ce qui tourne sur le téléphone, pour l'afficher dans « Moi ». */
export function currentVersionInfo() {
  return {
    enabled: Updates.isEnabled && !__DEV__,
    channel: Updates.channel,
    runtime: Updates.runtimeVersion,
    // « intégrée » = la version d'origine de l'APK ; sinon, une mise à jour reçue.
    source: Updates.isEmbeddedLaunch ? 'intégrée à l’APK' : 'mise à jour reçue',
    date: Updates.createdAt,
    id: Updates.updateId ? Updates.updateId.slice(0, 8) : null,
  };
}
