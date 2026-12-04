// Progrès : ce que l'utilisateur a fait sur une période (7 ou 30 jours),
// comparé à la période d'avant. Ce sont SES statistiques : les activités
// protégées y figurent (la décision 6 ne concerne que les statistiques
// anonymes, pas ce que la personne voit d'elle-même).
//
// Ton : informer et encourager, jamais culpabiliser. Pas de « tu as raté » :
// une activité sans séance récente est « à reprendre », pas « délaissée ».
const { DAY_MS, localDay, dayNumber } = require("../../utils/days");
const repo = require("./progress.repository");
const activities = require("../activities/activities.service");
const { TYPES } = require("../activities/activityTypes.registry");

const PERIOD_DAYS = { week: 7, month: 30 };
const CATEGORY_LABEL = {
  music: "Musique", reading: "Lecture", tech: "Technologie", culture: "Culture générale",
  inspiration: "Inspiration", cinema: "Cinéma", world: "Monde",
};

async function summary(user, period = "week", now = new Date()) {
  const days = PERIOD_DAYS[period];
  const tz = user.timezone;
  const today = dayNumber(localDay(now, tz));
  const firstDay = today - days + 1; // période en cours : les `days` derniers jours, aujourd'hui compris
  const prevFirstDay = firstDay - days; // période précédente, de même longueur
  // Marge d'un jour pour couvrir tous les fuseaux ; le tri fin se fait par jour local.
  const since = new Date((prevFirstDay - 1) * DAY_MS);

  const logs = await repo.doneLogsSince(user.id, since);
  const withDay = logs.map((l) => ({ ...l, day: dayNumber(localDay(l.doneAt, tz)) }));
  const current = withDay.filter((l) => l.day >= firstDay && l.day <= today);
  const previous = withDay.filter((l) => l.day >= prevFirstDay && l.day < firstDay);

  // Séances par jour (pour le graphique), du plus ancien à aujourd'hui.
  const series = Array.from({ length: days }, (_, i) => {
    const d = firstDay + i;
    return { day: new Date(d * DAY_MS).toISOString().slice(0, 10), count: current.filter((l) => l.day === d).length };
  });

  // Activités les plus pratiquées sur la période.
  const byActivity = new Map();
  for (const l of current) {
    const e = byActivity.get(l.activityId) ?? { id: l.activityId, name: l.activity.name, typeLabel: TYPES[l.activity.type]?.label ?? l.activity.type, count: 0 };
    e.count += 1;
    byActivity.set(l.activityId, e);
  }
  const topActivities = [...byActivity.values()].sort((a, b) => b.count - a.count).slice(0, 5);

  // À reprendre : actives sans séance depuis leur délai, ou en pause.
  const views = await activities.listActivities(user, ["active", "paused"], now);
  const toResume = views
    .filter((v) => v.needsAttention || v.status === "paused")
    .map((v) => ({ id: v.id, name: v.name, status: v.status, daysSinceLast: v.daysSinceLast }));

  // Tâches terminées sur la période et la précédente (bornes en minuit UTC :
  // à Conakry, UTC+0, c'est exactement le jour local).
  const tasksDone = await repo.tasksCompletedBetween(user.id, new Date(firstDay * DAY_MS), new Date((today + 1) * DAY_MS));
  const tasksDonePrevious = await repo.tasksCompletedBetween(user.id, new Date(prevFirstDay * DAY_MS), new Date(firstDay * DAY_MS));

  // Découvrir : gestes de la période, par catégorie.
  const interactions = await repo.discoverInteractionsSince(user.id, new Date(firstDay * DAY_MS));
  const discover = {};
  for (const it of interactions) {
    const c = it.assignment.discovery.category;
    discover[c] ??= { category: c, label: CATEGORY_LABEL[c], liked: 0, saved: 0, later: 0, notInterested: 0 };
    if (it.type === "liked") discover[c].liked += 1;
    if (it.type === "saved") discover[c].saved += 1;
    if (it.type === "later") discover[c].later += 1;
    if (it.type === "not_interested") discover[c].notInterested += 1;
  }
  const shown = await repo.discoveriesShownSince(user.id, new Date(firstDay * DAY_MS));

  return {
    period,
    days,
    sessions: { count: current.length, previous: previous.length },
    activeDays: new Set(current.map((l) => l.day)).size,
    series,
    topActivities,
    toResume,
    tasks: { done: tasksDone, previous: tasksDonePrevious },
    discover: { shown, byCategory: Object.values(discover).sort((a, b) => (b.saved + b.liked) - (a.saved + a.liked)) },
  };
}

module.exports = { summary };
