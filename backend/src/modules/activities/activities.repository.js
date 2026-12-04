// Accès à la base pour les activités. TOUTES les requêtes filtrent par userId :
// un utilisateur ne peut ni lire ni modifier l'activité d'un autre.
const prisma = require("../../config/prisma");

const withCategory = { category: { select: { id: true, name: true } } };

// --- Catégories -------------------------------------------------------------

function listCategories(userId) {
  return prisma.activityCategory.findMany({
    where: { OR: [{ userId: null }, { userId: Number(userId) }] },
    orderBy: [{ userId: { sort: "asc", nulls: "first" } }, { name: "asc" }],
  });
}

function findCategory(userId, id) {
  return prisma.activityCategory.findFirst({
    where: { id: Number(id), OR: [{ userId: null }, { userId: Number(userId) }] },
  });
}

function findCategoryByName(userId, name) {
  return prisma.activityCategory.findFirst({
    where: { name, OR: [{ userId: null }, { userId: Number(userId) }] },
  });
}

function createCategory(userId, name) {
  return prisma.activityCategory.create({ data: { userId: Number(userId), name } });
}

// --- Activités --------------------------------------------------------------

function listActivities(userId, statuses) {
  return prisma.activity.findMany({
    where: { userId: Number(userId), status: { in: statuses } },
    include: withCategory,
    orderBy: [{ createdAt: "asc" }],
  });
}

function findActivity(userId, id) {
  return prisma.activity.findFirst({ where: { id: Number(id), userId: Number(userId) }, include: withCategory });
}

function createActivity(userId, data) {
  return prisma.activity.create({ data: { ...data, userId: Number(userId) }, include: withCategory });
}

function updateActivity(id, data) {
  return prisma.activity.update({ where: { id: Number(id) }, data, include: withCategory });
}

function deleteActivity(id) {
  return prisma.activity.delete({ where: { id: Number(id) } });
}

// --- Séances ----------------------------------------------------------------

function countLogs(activityId) {
  return prisma.activityLog.count({ where: { activityId: Number(activityId) } });
}

/** Séances « faites » depuis `since` pour une liste d'activités (pellicules). */
function doneLogsSince(userId, activityIds, since) {
  return prisma.activityLog.findMany({
    where: { userId: Number(userId), activityId: { in: activityIds }, status: "done", doneAt: { gte: since } },
    orderBy: { doneAt: "desc" },
  });
}

function listLogs(activityId, limit) {
  return prisma.activityLog.findMany({
    where: { activityId: Number(activityId) },
    orderBy: { doneAt: "desc" },
    take: limit,
  });
}

function findLog(activityId, logId) {
  return prisma.activityLog.findFirst({ where: { id: Number(logId), activityId: Number(activityId) } });
}

/**
 * Enregistre une séance. Si elle est « faite » et plus récente que la dernière
 * connue, met aussi à jour activity.lastDoneAt — dans la même transaction.
 */
function createLog(activity, { status, doneAt, data }) {
  return prisma.$transaction(async (tx) => {
    const log = await tx.activityLog.create({
      data: { activityId: activity.id, userId: activity.userId, status, doneAt, data },
    });
    if (status === "done" && (!activity.lastDoneAt || doneAt > activity.lastDoneAt)) {
      await tx.activity.update({ where: { id: activity.id }, data: { lastDoneAt: doneAt } });
    }
    return log;
  });
}

/** Supprime une séance et recalcule lastDoneAt à partir de celles qui restent. */
function deleteLog(activityId, logId) {
  return prisma.$transaction(async (tx) => {
    await tx.activityLog.delete({ where: { id: Number(logId) } });
    const latest = await tx.activityLog.findFirst({
      where: { activityId: Number(activityId), status: "done" },
      orderBy: { doneAt: "desc" },
    });
    await tx.activity.update({ where: { id: Number(activityId) }, data: { lastDoneAt: latest?.doneAt ?? null } });
  });
}

/** Dernières séances « faites » de l'utilisateur, toutes activités confondues. */
function recentLogs(userId, limit) {
  return prisma.activityLog.findMany({
    where: { userId: Number(userId), status: "done" },
    orderBy: { doneAt: "desc" },
    take: limit,
    include: { activity: { select: { id: true, name: true, type: true } } },
  });
}

module.exports = {
  listCategories,
  findCategory,
  findCategoryByName,
  createCategory,
  listActivities,
  findActivity,
  createActivity,
  updateActivity,
  deleteActivity,
  countLogs,
  doneLogsSince,
  listLogs,
  findLog,
  createLog,
  deleteLog,
  recentLogs,
};
