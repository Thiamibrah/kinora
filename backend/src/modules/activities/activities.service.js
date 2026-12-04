// Règles métier des activités : rythme, « à reprendre », pellicule, séances.
const AppError = require("../../utils/AppError");
const { DAY_MS, localDay, dayNumber, daysBetween } = require("../../utils/days");
const repo = require("./activities.repository");
const { TYPES, logDataSchema, publicTypes } = require("./activityTypes.registry");

const PERIOD_DAYS = { day: 1, week: 7, month: 30 };
const STRIP_DAYS = 30;
const PRIORITY_RANK = { high: 0, normal: 1, low: 2 };

const notFound = () => new AppError(404, "ACTIVITY_NOT_FOUND", "Activité introuvable.");

/**
 * Nombre de jours sans séance au-delà duquel une activité est « à reprendre ».
 * - Si l'utilisateur a fixé un délai (reminderAfterDays), c'est lui.
 * - Sinon, l'écart normal entre deux séances, arrondi au-dessus :
 *   chaque jour → 1 ; 3 fois/semaine → 7/3 = 2,33 → 3 ; 1 fois/semaine → 7.
 * L'activité devient « à reprendre » quand on DÉPASSE ce seuil.
 */
function attentionThreshold(activity) {
  return activity.reminderAfterDays ?? Math.ceil(PERIOD_DAYS[activity.frequencyUnit] / activity.frequencyCount);
}

/** Pellicule : 30 booléens, du plus ancien au plus récent (aujourd'hui en dernier). */
function rhythmStrip(doneLogs, now, timezone) {
  const today = dayNumber(localDay(now, timezone));
  const doneDays = new Set(doneLogs.map((l) => dayNumber(localDay(l.doneAt, timezone))));
  return Array.from({ length: STRIP_DAYS }, (_, i) => doneDays.has(today - (STRIP_DAYS - 1 - i)));
}

/** Forme envoyée à l'application pour une activité. */
function toView(activity, doneLogs, now, timezone) {
  const threshold = attentionThreshold(activity);
  const daysSinceLast = activity.lastDoneAt ? daysBetween(activity.lastDoneAt, now, timezone) : null;
  // Jamais pratiquée : on compte depuis sa création.
  const idleDays = daysSinceLast ?? daysBetween(activity.createdAt, now, timezone);
  return {
    id: activity.id,
    name: activity.name,
    description: activity.description,
    type: activity.type,
    typeLabel: TYPES[activity.type]?.label ?? activity.type,
    category: activity.category ?? null,
    frequencyCount: activity.frequencyCount,
    frequencyUnit: activity.frequencyUnit,
    reminderAfterDays: activity.reminderAfterDays,
    attentionAfterDays: threshold,
    priority: activity.priority,
    status: activity.status,
    isSensitive: activity.isSensitive,
    reminderEnabled: activity.reminderEnabled,
    reminderTime: activity.reminderTime,
    reminderMessage: activity.reminderMessage,
    snoozedUntil: activity.snoozedUntil,
    lastDoneAt: activity.lastDoneAt,
    daysSinceLast,
    needsAttention: activity.status === "active" && idleDays > threshold,
    strip: rhythmStrip(doneLogs, now, timezone),
    createdAt: activity.createdAt,
  };
}

function toLogView(log) {
  return { id: log.id, status: log.status, doneAt: log.doneAt, data: log.data };
}

async function viewsFor(user, activities, now) {
  const since = new Date(now.getTime() - (STRIP_DAYS + 1) * DAY_MS);
  const logs = await repo.doneLogsSince(user.id, activities.map((a) => a.id), since);
  return activities.map((a) =>
    toView(a, logs.filter((l) => l.activityId === a.id), now, user.timezone)
  );
}

async function requireActivity(userId, id) {
  const activity = await repo.findActivity(userId, id);
  if (!activity) throw notFound();
  return activity;
}

async function checkCategory(userId, categoryId) {
  if (categoryId == null) return;
  if (!(await repo.findCategory(userId, categoryId))) {
    throw new AppError(400, "CATEGORY_NOT_FOUND", "Catégorie introuvable.");
  }
}

// --- Types et catégories ----------------------------------------------------

function listTypes() {
  return publicTypes();
}

async function listCategories(user) {
  const rows = await repo.listCategories(user.id);
  return rows.map((c) => ({ id: c.id, name: c.name, isSystem: c.userId === null }));
}

async function createCategory(user, { name }) {
  if (await repo.findCategoryByName(user.id, name)) {
    throw new AppError(409, "CATEGORY_EXISTS", "Cette catégorie existe déjà.");
  }
  const c = await repo.createCategory(user.id, name);
  return { id: c.id, name: c.name, isSystem: false };
}

// --- Activités --------------------------------------------------------------

async function listActivities(user, statuses, now = new Date()) {
  return viewsFor(user, await repo.listActivities(user.id, statuses), now);
}

async function getActivity(user, id, now = new Date()) {
  const activity = await requireActivity(user.id, id);
  const [view] = await viewsFor(user, [activity], now);
  const since = new Date(now.getTime() - STRIP_DAYS * DAY_MS);
  const recentDone = await repo.doneLogsSince(user.id, [activity.id], since);
  const logs = await repo.listLogs(activity.id, 20);
  return {
    ...view,
    summary: TYPES[activity.type]?.summarize(recentDone) ?? [],
    logs: logs.map(toLogView),
  };
}

async function createActivity(user, input, now = new Date()) {
  await checkCategory(user.id, input.categoryId);
  const activity = await repo.createActivity(user.id, {
    ...input,
    // Décision 6 : un type sensible (Coran) est protégé par défaut.
    isSensitive: input.isSensitive ?? TYPES[input.type].sensitive,
  });
  const [view] = await viewsFor(user, [activity], now);
  return view;
}

async function updateActivity(user, id, changes, now = new Date()) {
  const activity = await requireActivity(user.id, id);
  if (changes.type && changes.type !== activity.type && (await repo.countLogs(activity.id)) > 0) {
    // Les séances déjà saisies ont la forme de l'ancien type : on ne change pas.
    throw new AppError(409, "TYPE_LOCKED", "Le type ne peut plus changer : des séances sont déjà enregistrées.");
  }
  await checkCategory(user.id, changes.categoryId);
  const updated = await repo.updateActivity(activity.id, changes);
  const [view] = await viewsFor(user, [updated], now);
  return view;
}

async function deleteActivity(user, id) {
  const activity = await requireActivity(user.id, id);
  await repo.deleteActivity(activity.id);
}

// --- Séances ----------------------------------------------------------------

async function createLog(user, id, { status, doneAt, data }, now = new Date()) {
  const activity = await requireActivity(user.id, id);
  if (activity.status === "archived") {
    throw new AppError(409, "ACTIVITY_ARCHIVED", "Cette activité est archivée. Réactive-la pour enregistrer une séance.");
  }

  const when = doneAt ?? now;
  if (when.getTime() > now.getTime() + 5 * 60 * 1000) {
    throw new AppError(400, "VALIDATION_ERROR", "Certaines données sont invalides.", [
      { field: "doneAt", message: "La date ne peut pas être dans le futur." },
    ]);
  }
  if (when.getTime() < now.getTime() - 365 * DAY_MS) {
    throw new AppError(400, "VALIDATION_ERROR", "Certaines données sont invalides.", [
      { field: "doneAt", message: "Au plus un an en arrière." },
    ]);
  }

  // Les données d'une séance « faite » sont validées par le type ; une séance
  // « passée » n'en porte pas.
  let cleanData = {};
  if (status === "done") {
    const result = logDataSchema(activity.type).safeParse(data);
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ field: `data.${i.path.join(".")}`, message: i.message }));
      throw new AppError(400, "VALIDATION_ERROR", "Certaines données sont invalides.", details);
    }
    cleanData = result.data;
  }

  const log = await repo.createLog(activity, { status, doneAt: when, data: cleanData });
  return toLogView(log);
}

async function listLogs(user, id, limit) {
  const activity = await requireActivity(user.id, id);
  return (await repo.listLogs(activity.id, limit)).map(toLogView);
}

async function deleteLog(user, id, logId) {
  const activity = await requireActivity(user.id, id);
  if (!(await repo.findLog(activity.id, logId))) {
    throw new AppError(404, "LOG_NOT_FOUND", "Séance introuvable.");
  }
  await repo.deleteLog(activity.id, logId);
}

// --- Accueil ----------------------------------------------------------------

async function home(user, now = new Date()) {
  const views = await viewsFor(user, await repo.listActivities(user.id, ["active"]), now);
  const attention = views
    .filter((v) => v.needsAttention)
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || (b.daysSinceLast ?? 9999) - (a.daysSinceLast ?? 9999));
  const recent = await repo.recentLogs(user.id, 5);
  const doneLast7Days = views.reduce((n, v) => n + v.strip.slice(-7).filter(Boolean).length, 0);
  // Les 7 derniers jours (aujourd'hui en dernier) : nombre d'activités pratiquées chaque jour.
  const today = dayNumber(localDay(now, user.timezone));
  const week = Array.from({ length: 7 }, (_, i) => ({
    day: new Date((today - 6 + i) * DAY_MS).toISOString().slice(0, 10),
    count: views.reduce((n, v) => n + (v.strip[STRIP_DAYS - 7 + i] ? 1 : 0), 0),
  }));
  // Régularité : part des activités actives qui sont dans leur rythme (pas « à reprendre »).
  const regularity = views.length ? Math.round(((views.length - attention.length) / views.length) * 100) : null;
  return {
    summary: { activeCount: views.length, attentionCount: attention.length, doneLast7Days, regularity },
    week,
    attention,
    recent: recent.map((l) => ({
      id: l.id,
      doneAt: l.doneAt,
      activity: { id: l.activity.id, name: l.activity.name, typeLabel: TYPES[l.activity.type]?.label ?? l.activity.type },
    })),
  };
}

module.exports = {
  attentionThreshold,
  rhythmStrip,
  listTypes,
  listCategories,
  createCategory,
  listActivities,
  getActivity,
  createActivity,
  updateActivity,
  deleteActivity,
  createLog,
  listLogs,
  deleteLog,
  home,
};
