// Accès à la base pour le module auth. Aucune règle métier ici.
const prisma = require("../../config/prisma");

function findUserByEmail(email) {
  return prisma.user.findUnique({ where: { email } });
}

function findUserById(id) {
  return prisma.user.findUnique({ where: { id: Number(id) } });
}

function createUser(data) {
  return prisma.user.create({ data });
}

function updateUser(id, data) {
  return prisma.user.update({ where: { id: Number(id) }, data });
}

// +1 sur tokenVersion : tous les jetons déjà émis deviennent invalides.
function incrementTokenVersion(id) {
  return prisma.user.update({ where: { id: Number(id) }, data: { tokenVersion: { increment: 1 } } });
}

function createPasswordReset(data) {
  return prisma.passwordReset.create({ data });
}

// Dernière demande encore utilisable (non utilisée, non expirée).
function findActivePasswordReset(userId, now) {
  return prisma.passwordReset.findFirst({
    where: { userId: Number(userId), usedAt: null, expiresAt: { gt: now } },
    orderBy: { createdAt: "desc" },
  });
}

function countRecentPasswordResets(userId, since) {
  return prisma.passwordReset.count({ where: { userId: Number(userId), createdAt: { gte: since } } });
}

function incrementResetAttempts(id) {
  return prisma.passwordReset.update({ where: { id: Number(id) }, data: { attempts: { increment: 1 } } });
}

// Changement de mot de passe + code consommé + déconnexion partout, en une
// seule transaction : soit tout réussit, soit rien ne change.
function applyPasswordReset({ resetId, userId, passwordHash }) {
  return prisma.$transaction([
    prisma.passwordReset.update({ where: { id: Number(resetId) }, data: { usedAt: new Date() } }),
    prisma.user.update({
      where: { id: Number(userId) },
      data: { passwordHash, tokenVersion: { increment: 1 } },
    }),
  ]);
}

module.exports = {
  findUserByEmail,
  findUserById,
  createUser,
  updateUser,
  incrementTokenVersion,
  createPasswordReset,
  findActivePasswordReset,
  countRecentPasswordResets,
  incrementResetAttempts,
  applyPasswordReset,
};
