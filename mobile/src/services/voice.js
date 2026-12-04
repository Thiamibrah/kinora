// La voix de KINORA (synthèse vocale du téléphone, via expo-speech) :
// gratuite, hors ligne, en français.
//
// Quand KINORA parle (décision 12) :
//  - à l'enregistrement d'un rappel : il confirme ce qu'il a compris ;
//  - quand un rappel arrive pendant que l'app est ouverte, ou quand on ouvre
//    l'app en touchant le rappel : il le lit.
// Il ne parle JAMAIS du contenu d'une activité protégée (décision 6 et 8).
// On peut le faire taire dans Rappels → « Voix de KINORA » (réglage gardé sur
// ce téléphone).
import * as Speech from 'expo-speech';
import * as SecureStore from 'expo-secure-store';

const KEY = 'kinora.voice';
let enabled = null; // lu une fois, puis gardé en mémoire

export async function isVoiceEnabled() {
  if (enabled === null) enabled = (await SecureStore.getItemAsync(KEY)) !== 'off';
  return enabled;
}

export async function setVoiceEnabled(value) {
  enabled = value;
  await SecureStore.setItemAsync(KEY, value ? 'on' : 'off');
  if (!value) await Speech.stop();
}

/** Dit un texte, si la voix est activée. Coupe la phrase précédente. */
export async function say(text, { force = false } = {}) {
  if (!text || (!force && !(await isVoiceEnabled()))) return;
  await Speech.stop();
  Speech.speak(text, { language: 'fr-FR', rate: 0.95, pitch: 1.0 });
}

/** « vers 8 heures », « vers 18 heures 30 » : l'heure dite comme on la parle. */
function spokenTime(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return `vers ${h} heure${h > 1 ? 's' : ''}${m ? ` ${m}` : ''}`;
}

/**
 * Phrase de confirmation après l'enregistrement d'une activité avec rappel.
 * @param activity la vue renvoyée par l'API (attentionAfterDays, reminderTime…)
 */
export function reminderConfirmation(activity) {
  if (!activity?.reminderEnabled) return null;
  if (activity.isSensitive) return "C'est noté. Si tu t'arrêtes, je te ferai signe discrètement.";
  const days = activity.attentionAfterDays;
  const when = activity.reminderTime ? spokenTime(activity.reminderTime) : 'à ton heure habituelle';
  return `C'est noté. Si « ${activity.name} » s'arrête plus de ${days} jour${days > 1 ? 's' : ''}, je te le rappellerai, ${when}.`;
}

/** Ce qu'on lit d'une notification de rappel (le texte est déjà neutre pour une activité protégée). */
export function readNotification(content) {
  if (!content?.body) return null;
  return content.title && content.title !== 'KINORA' ? `${content.title}. ${content.body}` : content.body;
}
