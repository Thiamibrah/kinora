// Rappels, option A (décision 7) : le SERVEUR calcule le plan (GET
// /reminders/plan, avec toutes les règles), le TÉLÉPHONE programme des
// notifications locales à partir de ce plan. Fonctionne dans Expo Go.
//
// Le plan est reprogrammé entièrement à chaque synchronisation : à l'ouverture
// de l'app, au retour au premier plan, après une séance, après un réglage.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const CHANNEL = 'rappels';
export const CATEGORY = 'rappel';
export const ACTION_LOG = 'log';
export const ACTION_SNOOZE = 'snooze';

// Une notification qui arrive pendant que l'app est ouverte s'affiche quand même.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

// Canal Android utilisé pour programmer : le nôtre s'il a pu être créé, sinon
// celui qu'Expo fournit par défaut (undefined). Dans Expo Go, la création du
// canal a échoué chez nous (« NullPointerException » côté Android) : un échec
// de préparation ne doit JAMAIS empêcher de programmer les rappels.
let channelId;
let setupDone = false;
async function setup() {
  if (setupDone) return;
  setupDone = true;
  if (Platform.OS === 'android') {
    try {
      // Réglages réduits au strict nécessaire (la couleur de LED était en cause possible).
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Rappels d’activités',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
      channelId = CHANNEL;
    } catch (e) {
      console.warn('[rappels] canal Android non créé, canal par défaut utilisé :', e?.message);
    }
  }
  try {
    // Deux boutons sous la notification. Ils ouvrent l'app : c'est le seul moyen
    // fiable, dans Expo Go, que notre code s'exécute pour traiter le report.
    await Notifications.setNotificationCategoryAsync(CATEGORY, [
      { identifier: ACTION_LOG, buttonTitle: 'Enregistrer', options: { opensAppToForeground: true } },
      { identifier: ACTION_SNOOZE, buttonTitle: 'Reporter 1 jour', options: { opensAppToForeground: true } },
    ]);
  } catch (e) {
    console.warn('[rappels] boutons de notification indisponibles :', e?.message);
  }
}

const withChannel = (trigger) => (channelId ? { ...trigger, channelId } : trigger);

/** Demande l'autorisation si besoin. Renvoie true si les notifications sont permises. */
export async function ensurePermission({ ask = true } = {}) {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!ask || !current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/**
 * Reprogramme tous les rappels d'après le plan du serveur.
 * @param call  fonction de useApi() (ajoute le jeton)
 * @returns {{ permission: boolean, scheduled: number }}
 */
export async function syncReminders(call, { ask = false } = {}) {
  await setup();
  if (!(await ensurePermission({ ask }))) return { permission: false, scheduled: 0 };
  const { notifications } = await call('/reminders/plan');
  await Notifications.cancelAllScheduledNotificationsAsync();
  const now = Date.now();
  for (const n of notifications) {
    if (new Date(n.at).getTime() <= now) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: n.id,
      content: { title: n.title, body: n.body, data: { activityId: n.activityId }, categoryIdentifier: CATEGORY },
      trigger: withChannel({ type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(n.at) }),
    });
  }
  return { permission: true, scheduled: notifications.length };
}

/**
 * Notification d'essai dans 5 secondes (pour vérifier que tout marche).
 * @returns {{ ok: boolean, message: string }} — jamais d'exception : l'écran affiche le message.
 */
export async function sendTestNotification() {
  try {
    await setup();
    if (!(await ensurePermission())) {
      return { ok: false, message: 'Notifications refusées : autorise-les dans les réglages Android (Expo Go).' };
    }
    await Notifications.scheduleNotificationAsync({
      content: { title: 'KINORA', body: 'Ceci est un rappel d’essai. Tout fonctionne.', data: {} },
      trigger: withChannel({ type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5 }),
    });
    return { ok: true, message: 'Notification d’essai dans 5 secondes.' };
  } catch (e) {
    return { ok: false, message: `Échec de la notification d'essai : ${e?.message ?? 'erreur inconnue'}` };
  }
}

// --- « Resynchroniser » depuis n'importe quel écran ----------------------------
// ReminderSync (monté une fois, dans app/_layout.js) s'enregistre ici ; un écran
// qui vient de changer quelque chose appelle requestReminderSync().
let syncer = null;
export function registerReminderSyncer(fn) {
  syncer = fn;
  return () => {
    if (syncer === fn) syncer = null;
  };
}
export function requestReminderSync() {
  syncer?.();
}
