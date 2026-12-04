// LE CŒUR DES RAPPELS : une fonction pure (pas de base, pas de réseau), donc
// facile à tester. Elle reçoit les activités et les préférences, et renvoie la
// liste des notifications à programmer dans les prochains jours.
//
// Aujourd'hui (option A), c'est le téléphone qui programme ces notifications.
// Le jour où le serveur les enverra lui-même (option B), la tâche planifiée
// appellera cette même fonction : les règles ne changent pas.
//
// Règles :
//  1. Une activité est rappelée le PREMIER jour où elle devient « à reprendre »
//     (dernière séance + seuil + 1), à son heure de rappel (ou l'heure par défaut).
//  2. Heures silencieuses : une heure qui tombe dedans est décalée à leur fin.
//  3. Un seul rappel par période d'inactivité : si ce moment est déjà passé,
//     le rappel a déjà eu lieu → on ne le reprogramme pas (pas de harcèlement).
//  4. « Reporter » : aucun rappel avant snoozedUntil (ce qui crée un nouveau moment).
//  5. Au plus N rappels par jour : les suivants glissent au lendemain, les
//     activités prioritaires passent d'abord.
//  6. Activité protégée : le texte visible sur l'écran verrouillé ne dit rien
//     de l'activité (« Un moment pour toi aujourd'hui ? »).
const { localDay, dayNumber, daysBetween, dayFromNumber, minutesOf, zonedTimeToUtc } = require("../../utils/days");
const { attentionThreshold } = require("../activities/activities.service");

const PRIORITY_RANK = { high: 0, normal: 1, low: 2 };

function isQuiet(hhmm, quietStart, quietEnd) {
  const t = minutesOf(hhmm);
  const s = minutesOf(quietStart);
  const e = minutesOf(quietEnd);
  if (s === e) return false; // pas d'heures silencieuses
  return s < e ? t >= s && t < e : t >= s || t < e; // la plage peut passer minuit (22:00 → 07:00)
}

function message(activity, at, timezone) {
  if (activity.isSensitive) {
    return { title: "KINORA", body: "Un moment pour toi aujourd'hui ?" };
  }
  if (activity.reminderMessage) return { title: activity.name, body: activity.reminderMessage };
  if (!activity.lastDoneAt) return { title: activity.name, body: "Prête à commencer ? Quelques minutes suffisent." };
  const days = daysBetween(activity.lastDoneAt, at, timezone);
  return { title: activity.name, body: `${days} jours depuis ta dernière séance. Quelques minutes aujourd'hui ?` };
}

/**
 * @returns {{ id, activityId, at, title, body }[]} triées par date
 */
function planReminders({ activities, prefs, now, timezone, horizonDays = 14 }) {
  if (!prefs.remindersEnabled) return [];
  const today = dayNumber(localDay(now, timezone));

  const candidates = activities
    .filter((a) => a.status === "active" && a.reminderEnabled)
    .map((a) => {
      const base = a.lastDoneAt ?? a.createdAt;
      let time = a.reminderTime ?? prefs.defaultReminderTime;
      if (isQuiet(time, prefs.quietStart, prefs.quietEnd)) time = prefs.quietEnd;
      return { a, day: dayNumber(localDay(base, timezone)) + attentionThreshold(a) + 1, time };
    })
    .sort((x, y) => x.day - y.day || PRIORITY_RANK[x.a.priority] - PRIORITY_RANK[y.a.priority] || minutesOf(x.time) - minutesOf(y.time));

  const perDay = new Map();
  const plan = [];
  for (const candidate of candidates) {
    const { a, time } = candidate;
    let { day } = candidate;
    const at = (d) => zonedTimeToUtc(dayFromNumber(d), time, timezone);

    // Règle 4 : pas avant la fin du report.
    if (a.snoozedUntil && at(day) < a.snoozedUntil) {
      day = dayNumber(localDay(a.snoozedUntil, timezone));
      if (at(day) < a.snoozedUntil) day += 1;
    }
    // Règle 3 : moment déjà passé → déjà rappelé.
    if (at(day) <= now) continue;
    // Règle 5 : journée pleine → lendemain.
    while ((perDay.get(day) ?? 0) >= prefs.maxRemindersPerDay) day += 1;
    if (day > today + horizonDays) continue;

    perDay.set(day, (perDay.get(day) ?? 0) + 1);
    const when = at(day);
    plan.push({ id: `a${a.id}-${dayFromNumber(day)}`, activityId: a.id, at: when.toISOString(), ...message(a, when, timezone) });
  }
  return plan.sort((x, y) => x.at.localeCompare(y.at));
}

module.exports = { planReminders, isQuiet };
