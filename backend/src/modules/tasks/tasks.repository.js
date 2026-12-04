// Accès à la base pour les tâches et projets. TOUTES les requêtes filtrent
// par userId : personne ne voit ni ne modifie les tâches d'un autre.
const prisma = require("../../config/prisma");

const OPEN = { not: "done" };
const project = { select: { id: true, name: true } };
const subtasks = { orderBy: { createdAt: "asc" } };
// Échéance la plus proche d'abord (sans échéance à la fin), puis priorité haute
// d'abord (l'énumération est déclarée low < normal < high).
const byDue = [{ dueOn: { sort: "asc", nulls: "last" } }, { priority: "desc" }, { createdAt: "asc" }];

// --- Projets -----------------------------------------------------------------

function listProjects(userId) {
  return prisma.project.findMany({
    where: { userId: Number(userId) },
    orderBy: { name: "asc" },
    include: { _count: { select: { tasks: { where: { status: OPEN, parentId: null } } } } },
  });
}

function findProject(userId, id) {
  return prisma.project.findFirst({ where: { id: Number(id), userId: Number(userId) } });
}

function findProjectByName(userId, name) {
  return prisma.project.findFirst({ where: { userId: Number(userId), name } });
}

function createProject(userId, name) {
  return prisma.project.create({ data: { userId: Number(userId), name } });
}

function renameProject(id, name) {
  return prisma.project.update({ where: { id: Number(id) }, data: { name } });
}

function deleteProject(id) {
  return prisma.project.delete({ where: { id: Number(id) } });
}

// --- Tâches ------------------------------------------------------------------

/** Tâches principales (pas les sous-tâches), avec leurs sous-tâches. */
function listTasks(userId, { status, projectId }) {
  return prisma.task.findMany({
    where: {
      userId: Number(userId),
      parentId: null,
      ...(status === "open" ? { status: OPEN } : status === "done" ? { status: "done" } : {}),
      ...(projectId ? { projectId: Number(projectId) } : {}),
    },
    orderBy: status === "done" ? [{ completedAt: "desc" }] : byDue,
    include: { project, subtasks },
  });
}

function upcomingTasks(userId, limit) {
  return prisma.task.findMany({
    where: { userId: Number(userId), parentId: null, status: OPEN },
    orderBy: byDue,
    take: limit,
    include: { project, subtasks },
  });
}

function findTask(userId, id) {
  return prisma.task.findFirst({
    where: { id: Number(id), userId: Number(userId) },
    include: { project, subtasks, parent: { select: { id: true, title: true } } },
  });
}

function createTask(userId, data) {
  return prisma.task.create({ data: { ...data, userId: Number(userId) } });
}

/**
 * Modifie une tâche. Options, dans la même transaction :
 * - completeSubtasks : terminer aussi ses sous-tâches encore ouvertes ;
 * - moveSubtasksTo   : déplacer ses sous-tâches dans le même projet.
 */
function updateTask(id, data, { completeSubtasks = null, moveSubtasksTo } = {}) {
  return prisma.$transaction(async (tx) => {
    const task = await tx.task.update({ where: { id: Number(id) }, data });
    if (completeSubtasks) {
      await tx.task.updateMany({
        where: { parentId: Number(id), status: OPEN },
        data: { status: "done", completedAt: completeSubtasks },
      });
    }
    if (moveSubtasksTo !== undefined) {
      await tx.task.updateMany({ where: { parentId: Number(id) }, data: { projectId: moveSubtasksTo } });
    }
    return task;
  });
}

function deleteTask(id) {
  return prisma.task.delete({ where: { id: Number(id) } }); // sous-tâches supprimées en cascade
}

module.exports = {
  listProjects,
  findProject,
  findProjectByName,
  createProject,
  renameProject,
  deleteProject,
  listTasks,
  upcomingTasks,
  findTask,
  createTask,
  updateTask,
  deleteTask,
};
