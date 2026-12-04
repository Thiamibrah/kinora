// Règles métier des tâches :
// - une sous-tâche appartient à une tâche principale, sur UN seul niveau ;
// - une sous-tâche suit le projet de sa tâche principale ;
// - terminer une tâche principale termine ses sous-tâches encore ouvertes ;
//   terminer toutes les sous-tâches ne termine PAS la tâche principale
//   (c'est l'utilisateur qui décide qu'elle est finie) ;
// - « en retard » = échéance avant aujourd'hui, dans le fuseau de l'utilisateur.
const AppError = require("../../utils/AppError");
const { localDay } = require("../../utils/days");
const repo = require("./tasks.repository");

const taskNotFound = () => new AppError(404, "TASK_NOT_FOUND", "Tâche introuvable.");
const projectNotFound = () => new AppError(404, "PROJECT_NOT_FOUND", "Projet introuvable.");

/** Date (colonne DATE) → "AAAA-MM-JJ" ; et l'inverse pour l'écriture. */
const toDay = (date) => (date ? date.toISOString().slice(0, 10) : null);
const fromDay = (day) => (day ? new Date(`${day}T00:00:00Z`) : day); // garde null tel quel

function toView(task, today) {
  const dueOn = toDay(task.dueOn);
  const open = task.status !== "done";
  const view = {
    id: task.id,
    title: task.title,
    notes: task.notes,
    category: task.category,
    priority: task.priority,
    status: task.status,
    dueOn,
    overdue: open && dueOn !== null && dueOn < today, // comparer "AAAA-MM-JJ" = comparer les dates
    dueToday: open && dueOn === today,
    completedAt: task.completedAt,
    parentId: task.parentId,
    project: task.project ?? null,
    createdAt: task.createdAt,
  };
  if (task.subtasks) {
    view.subtasks = task.subtasks.map((s) => toView(s, today));
    view.subtaskCount = task.subtasks.length;
    view.subtaskDone = task.subtasks.filter((s) => s.status === "done").length;
  }
  if (task.parent) view.parent = task.parent;
  return view;
}

async function requireTask(userId, id) {
  const task = await repo.findTask(userId, id);
  if (!task) throw taskNotFound();
  return task;
}

async function checkProject(userId, projectId) {
  if (projectId == null) return;
  if (!(await repo.findProject(userId, projectId))) {
    throw new AppError(400, "PROJECT_NOT_FOUND", "Projet introuvable.");
  }
}

// --- Projets -----------------------------------------------------------------

async function listProjects(user) {
  const rows = await repo.listProjects(user.id);
  return rows.map((p) => ({ id: p.id, name: p.name, openTasks: p._count.tasks }));
}

async function createProject(user, { name }) {
  if (await repo.findProjectByName(user.id, name)) {
    throw new AppError(409, "PROJECT_EXISTS", "Un projet porte déjà ce nom.");
  }
  const p = await repo.createProject(user.id, name);
  return { id: p.id, name: p.name, openTasks: 0 };
}

async function renameProject(user, id, { name }) {
  const project = await repo.findProject(user.id, id);
  if (!project) throw projectNotFound();
  const other = await repo.findProjectByName(user.id, name);
  if (other && other.id !== project.id) throw new AppError(409, "PROJECT_EXISTS", "Un projet porte déjà ce nom.");
  const p = await repo.renameProject(project.id, name);
  return { id: p.id, name: p.name };
}

/** Supprime le projet ; ses tâches restent, sans projet. */
async function deleteProject(user, id) {
  const project = await repo.findProject(user.id, id);
  if (!project) throw projectNotFound();
  await repo.deleteProject(project.id);
}

// --- Tâches ------------------------------------------------------------------

async function listTasks(user, query, now = new Date()) {
  const today = localDay(now, user.timezone);
  return (await repo.listTasks(user.id, query)).map((t) => toView(t, today));
}

async function upcoming(user, now = new Date()) {
  const today = localDay(now, user.timezone);
  return (await repo.upcomingTasks(user.id, 3)).map((t) => toView(t, today));
}

async function getTask(user, id, now = new Date()) {
  return toView(await requireTask(user.id, id), localDay(now, user.timezone));
}

async function createTask(user, input, now = new Date()) {
  const { parentId, ...data } = input;
  let projectId = data.projectId ?? null;

  if (parentId) {
    const parent = await repo.findTask(user.id, parentId);
    if (!parent) throw new AppError(400, "PARENT_NOT_FOUND", "Tâche principale introuvable.");
    if (parent.parentId) {
      throw new AppError(400, "SUBTASK_DEPTH", "Une sous-tâche ne peut pas avoir elle-même de sous-tâches.");
    }
    projectId = parent.projectId; // la sous-tâche suit le projet de sa tâche principale
  } else {
    await checkProject(user.id, projectId);
  }

  const created = await repo.createTask(user.id, {
    ...data,
    projectId,
    parentId: parentId ?? null,
    dueOn: fromDay(data.dueOn) ?? null,
  });
  return getTask(user, created.id, now);
}

async function updateTask(user, id, changes, now = new Date()) {
  const task = await requireTask(user.id, id);
  const data = { ...changes };
  const options = {};

  if ("dueOn" in changes) data.dueOn = fromDay(changes.dueOn);

  if ("projectId" in changes) {
    if (task.parentId) {
      throw new AppError(400, "SUBTASK_PROJECT", "Une sous-tâche suit le projet de sa tâche principale.");
    }
    await checkProject(user.id, changes.projectId);
    options.moveSubtasksTo = changes.projectId;
  }

  if (changes.status && changes.status !== task.status) {
    if (changes.status === "done") {
      data.completedAt = now;
      if (!task.parentId) options.completeSubtasks = now;
    } else {
      data.completedAt = null; // rouverte
    }
  }

  await repo.updateTask(task.id, data, options);
  return getTask(user, task.id, now);
}

async function deleteTask(user, id) {
  const task = await requireTask(user.id, id);
  await repo.deleteTask(task.id);
}

module.exports = {
  listProjects,
  createProject,
  renameProject,
  deleteProject,
  listTasks,
  upcoming,
  getTask,
  createTask,
  updateTask,
  deleteTask,
};
