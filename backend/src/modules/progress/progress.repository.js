// Lectures pour les statistiques personnelles (rien n'est écrit ici).
const prisma = require("../../config/prisma");

/** Séances « faites » depuis `since` (toutes activités de l'utilisateur). */
function doneLogsSince(userId, since) {
  return prisma.activityLog.findMany({
    where: { userId: Number(userId), status: "done", doneAt: { gte: since } },
    select: { activityId: true, doneAt: true, activity: { select: { name: true, type: true } } },
  });
}

function tasksCompletedBetween(userId, from, to) {
  return prisma.task.count({ where: { userId: Number(userId), status: "done", completedAt: { gte: from, lt: to } } });
}

/** Gestes Découvrir depuis `since`, avec la catégorie de la fiche. */
function discoverInteractionsSince(userId, since) {
  return prisma.discoveryInteraction.findMany({
    where: { userId: Number(userId), createdAt: { gte: since } },
    select: { type: true, assignment: { select: { discovery: { select: { category: true } } } } },
  });
}

function discoveriesShownSince(userId, sinceDay) {
  return prisma.discoveryAssignment.count({ where: { userId: Number(userId), day: { gte: sinceDay } } });
}

module.exports = { doneLogsSince, tasksCompletedBetween, discoverInteractionsSince, discoveriesShownSince };
