// Composant invisible, monté une fois quand l'utilisateur est connecté :
// - synchronise les rappels au démarrage et à chaque retour au premier plan ;
// - réagit quand on touche une notification ou l'un de ses boutons.
import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useApi } from '../../services/useApi';
import { ACTION_SNOOZE, registerReminderSyncer, syncReminders } from '../../services/notifications';
import { readNotification, say } from '../../services/voice';

export default function ReminderSync() {
  const call = useApi();

  const sync = useCallback(async (ask = false) => {
    try {
      await syncReminders(call, { ask });
    } catch {
      // Réseau coupé : on garde les rappels déjà programmés, on réessaiera.
    }
  }, [call]);

  useEffect(() => {
    sync(true); // première fois : demande l'autorisation
    const unregister = registerReminderSyncer(() => sync(false));
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync(false);
    });
    return () => {
      unregister();
      sub.remove();
    };
  }, [sync]);

  useEffect(() => {
    async function handle(response) {
      const activityId = response.notification.request.content.data?.activityId;
      if (!activityId) return;
      try {
        if (response.actionIdentifier === ACTION_SNOOZE) {
          await call(`/activities/${activityId}/reminder/snooze`, { method: 'POST', body: { days: 1 } });
          await sync(false);
          say('Très bien, je te le rappellerai demain.');
          return;
        }
        // Ouverte depuis le rappel : KINORA le lit à voix haute.
        say(readNotification(response.notification.request.content));
        await call('/reminders/events', { method: 'POST', body: { activityId, kind: 'opened' } });
      } catch {
        // l'historique est un bonus : on ouvre l'écran même sans réseau
      }
      router.push(`/activity/${activityId}/log`);
    }
    // App fermée puis ouverte par une notification : la réponse est déjà là.
    const last = Notifications.getLastNotificationResponse();
    if (last) {
      Notifications.clearLastNotificationResponse();
      handle(last);
    }
    const sub = Notifications.addNotificationResponseReceivedListener(handle);
    // Rappel qui arrive pendant que l'app est ouverte : lu à voix haute aussi.
    const received = Notifications.addNotificationReceivedListener((n) => {
      if (n.request.content.data?.activityId) say(readNotification(n.request.content));
    });
    return () => {
      sub.remove();
      received.remove();
    };
  }, [call, sync]);

  return null;
}
