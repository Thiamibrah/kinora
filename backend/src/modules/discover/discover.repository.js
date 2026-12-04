const prisma = require("../../config/prisma");

const DAY_MS = 86_400_000;

function getPreferences(userId) {
  return prisma.userPreference.upsert({ where: { userId: Number(userId) }, create: { userId: Number(userId) }, update: {} });
}

function updatePreferences(userId, data) {
  return prisma.userPreference.upsert({
    where: { userId: Number(userId) },
    create: { userId: Number(userId), ...data },
    update: data,
  });
}

/** Propositions du jour, avec leur fiche et les gestes déjà faits. */
function assignmentsOfDay(userId, day) {
  return prisma.discoveryAssignment.findMany({
    where: { userId: Number(userId), day },
    include: { discovery: true, interactions: { select: { type: true } } },
    orderBy: { id: "asc" },
  });
}

/** Fiches actives d'une catégorie jamais proposées à cet utilisateur. */
function candidates(userId, category) {
  return prisma.discovery.findMany({
    where: { category, active: true, assignments: { none: { userId: Number(userId) } } },
  });
}

/** Gestes de l'année écoulée, avec la fiche concernée (pour le profil de goûts). */
function interactionsForProfile(userId, now) {
  return prisma.discoveryInteraction.findMany({
    where: { userId: Number(userId), createdAt: { gte: new Date(now - 365 * DAY_MS) } },
    select: { type: true, createdAt: true, assignment: { select: { discovery: { select: { genres: true, creator: true } } } } },
  });
}

function recentAssignments(userId, sinceDay) {
  return prisma.discoveryAssignment.findMany({
    where: { userId: Number(userId), day: { gte: sinceDay } },
    select: { discovery: { select: { genres: true } } },
  });
}

/** Crée la proposition ; null si elle existe déjà (deux appels simultanés). */
async function createAssignment(data) {
  try {
    return await prisma.discoveryAssignment.create({ data });
  } catch (e) {
    if (e.code === "P2002") return null; // contrainte unique : déjà proposée
    throw e;
  }
}

function findAssignment(userId, id) {
  return prisma.discoveryAssignment.findFirst({ where: { id: Number(id), userId: Number(userId) } });
}

function addInteraction(userId, assignmentId, type) {
  return prisma.discoveryInteraction.create({ data: { userId: Number(userId), assignmentId: Number(assignmentId), type } });
}

function savedStates(userId, discoveryIds) {
  return prisma.savedDiscovery.findMany({ where: { userId: Number(userId), discoveryId: { in: discoveryIds } } });
}

function save(userId, discoveryId, list) {
  return prisma.savedDiscovery.upsert({
    where: { userId_discoveryId_list: { userId: Number(userId), discoveryId: Number(discoveryId), list } },
    create: { userId: Number(userId), discoveryId: Number(discoveryId), list },
    update: {},
  });
}

function unsave(userId, discoveryId, list) {
  return prisma.savedDiscovery.deleteMany({ where: { userId: Number(userId), discoveryId: Number(discoveryId), list } });
}

function listSaved(userId, list) {
  return prisma.savedDiscovery.findMany({
    where: { userId: Number(userId), list },
    include: { discovery: true },
    orderBy: { createdAt: "desc" },
  });
}

module.exports = {
  getPreferences,
  updatePreferences,
  assignmentsOfDay,
  candidates,
  interactionsForProfile,
  recentAssignments,
  createAssignment,
  findAssignment,
  addInteraction,
  savedStates,
  save,
  unsave,
  listSaved,
};
