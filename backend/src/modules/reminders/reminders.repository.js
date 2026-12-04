const prisma = require("../../config/prisma");

/** Préférences de l'utilisateur, créées avec les valeurs par défaut si absentes. */
function getOrCreatePreferences(userId) {
  return prisma.userPreference.upsert({
    where: { userId: Number(userId) },
    create: { userId: Number(userId) },
    update: {},
  });
}

function updatePreferences(userId, data) {
  return prisma.userPreference.upsert({
    where: { userId: Number(userId) },
    create: { userId: Number(userId), ...data },
    update: data,
  });
}

function activeActivities(userId) {
  return prisma.activity.findMany({ where: { userId: Number(userId), status: "active" } });
}

function findActivity(userId, id) {
  return prisma.activity.findFirst({ where: { id: Number(id), userId: Number(userId) } });
}

function setSnooze(activityId, snoozedUntil) {
  return prisma.activity.update({ where: { id: Number(activityId) }, data: { snoozedUntil } });
}

function createEvent(userId, activityId, kind) {
  return prisma.reminderEvent.create({
    data: { userId: Number(userId), activityId: activityId == null ? null : Number(activityId), kind },
  });
}

function listEvents(userId, limit) {
  return prisma.reminderEvent.findMany({
    where: { userId: Number(userId) },
    orderBy: { occurredAt: "desc" },
    take: limit,
    include: { activity: { select: { id: true, name: true } } },
  });
}

module.exports = {
  getOrCreatePreferences,
  updatePreferences,
  activeActivities,
  findActivity,
  setSnooze,
  createEvent,
  listEvents,
};
