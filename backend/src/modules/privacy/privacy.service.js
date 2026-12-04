// Tes données t'appartiennent : tu peux toutes les emporter (export) et tout
// effacer (suppression du compte).
const bcrypt = require("bcryptjs");
const AppError = require("../../utils/AppError");
const repo = require("./privacy.repository");
const authRepository = require("../auth/auth.repository");
const tokens = require("../auth/token.service");

const CONFIRM_WORD = "SUPPRIMER";

/** Export complet, lisible et réimportable plus tard. Jamais le hash du mot de passe. */
async function exportData(user, now = new Date()) {
  const d = await repo.exportAll(user.id);
  const sessions = d.activities.reduce((n, a) => n + a.logs.length, 0);
  return {
    format: "kinora-export",
    version: 1,
    exportedAt: now.toISOString(),
    counts: {
      activities: d.activities.length,
      sessions,
      tasks: d.tasks.length,
      projects: d.projects.length,
      discoveries: d.assignments.length,
      saved: d.saved.length,
    },
    account: tokens.toPublicUser(d.user), // sans passwordHash ni tokenVersion
    preferences: d.preferences && { ...d.preferences, userId: undefined },
    categories: d.categories.map((c) => ({ id: c.id, name: c.name })),
    activities: d.activities.map(({ userId, ...a }) => ({
      ...a,
      logs: a.logs.map(({ userId: _u, activityId: _a, ...l }) => l),
    })),
    reminderEvents: d.reminderEvents.map(({ userId, ...e }) => e),
    projects: d.projects.map(({ userId, ...p }) => p),
    tasks: d.tasks.map(({ userId, ...t }) => ({ ...t, dueOn: t.dueOn ? t.dueOn.toISOString().slice(0, 10) : null })),
    discoveries: d.assignments.map((a) => ({
      day: a.day.toISOString().slice(0, 10),
      slot: a.slot,
      fiche: a.discovery,
      gestes: d.interactions.filter((i) => i.assignmentId === a.id).map((i) => ({ type: i.type, at: i.createdAt })),
    })),
    saved: d.saved.map((s) => ({ list: s.list, fiche: s.discovery, at: s.createdAt })),
  };
}

/**
 * Suppression DÉFINITIVE et immédiate (décision 10) : mot de passe actuel +
 * le mot « SUPPRIMER » tapé à la main, pour éviter tout accident.
 */
async function deleteAccount(user, { currentPassword, confirm }) {
  if (confirm !== CONFIRM_WORD) {
    throw new AppError(400, "CONFIRMATION_REQUIRED", `Tape ${CONFIRM_WORD} pour confirmer.`, [
      { field: "confirm", message: `Tape ${CONFIRM_WORD} en majuscules.` },
    ]);
  }
  const account = await authRepository.findUserById(user.id);
  if (!account || !(await bcrypt.compare(currentPassword, account.passwordHash))) {
    throw new AppError(400, "WRONG_PASSWORD", "Mot de passe actuel incorrect.", [
      { field: "currentPassword", message: "Mot de passe actuel incorrect." },
    ]);
  }
  await repo.deleteUser(user.id);
}

module.exports = { exportData, deleteAccount, CONFIRM_WORD };
