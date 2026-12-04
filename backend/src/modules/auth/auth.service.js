// Règles métier des comptes : inscription, connexion, déconnexion partout,
// mot de passe oublié, profil.
const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const AppError = require("../../utils/AppError");
const repo = require("./auth.repository");
const tokens = require("./token.service");
const mail = require("../mail/mail.service");

const BCRYPT_COST = 12; // ~250 ms par hash : lent pour un attaquant, invisible pour un humain
const RESET_CODE_TTL_MIN = 15;
const RESET_MAX_ATTEMPTS = 5;
const RESET_MAX_PER_HOUR = 3;

// Hash bcrypt « factice » : sert à faire le même travail quand l'e-mail n'existe
// pas, pour que le temps de réponse ne révèle pas si un compte existe.
const DUMMY_HASH = bcrypt.hashSync("kinora-dummy-password", BCRYPT_COST);

function sha256(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

function session(user) {
  return { token: tokens.signAccessToken(user), user: tokens.toPublicUser(user) };
}

async function register({ email, password, displayName, timezone, consentAnalytics }) {
  if (await repo.findUserByEmail(email)) {
    throw new AppError(409, "EMAIL_TAKEN", "Un compte existe déjà avec cette adresse.");
  }
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const user = await repo.createUser({
    email,
    passwordHash,
    displayName,
    consentAnalytics: consentAnalytics ?? false,
    ...(timezone ? { timezone } : {}),
  });
  return session(user);
}

async function login({ email, password }) {
  const user = await repo.findUserByEmail(email);
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  // Même message que l'e-mail soit inconnu ou le mot de passe faux.
  if (!user || !ok) {
    throw new AppError(401, "INVALID_CREDENTIALS", "E-mail ou mot de passe incorrect.");
  }
  return session(user);
}

async function logoutAll(userId) {
  await repo.incrementTokenVersion(userId);
}

/**
 * Envoie un code à 6 chiffres si le compte existe. Répond TOUJOURS la même
 * chose, qu'il existe ou non (sinon on pourrait tester quelles adresses ont un compte).
 */
async function forgotPassword({ email }) {
  const user = await repo.findUserByEmail(email);
  if (!user) return;

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  if ((await repo.countRecentPasswordResets(user.id, oneHourAgo)) >= RESET_MAX_PER_HOUR) return;

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  await repo.createPasswordReset({
    userId: user.id,
    codeHash: sha256(code),
    expiresAt: new Date(Date.now() + RESET_CODE_TTL_MIN * 60 * 1000),
  });
  await mail.send({
    to: user.email,
    subject: "Ton code KINORA",
    text: `Ton code pour choisir un nouveau mot de passe : ${code}\nIl est valable ${RESET_CODE_TTL_MIN} minutes.\nSi tu n'as rien demandé, ignore ce message.`,
  });
}

async function resetPassword({ email, code, newPassword }) {
  const invalid = new AppError(400, "INVALID_RESET_CODE", "Code invalide ou expiré.");
  const user = await repo.findUserByEmail(email);
  if (!user) throw invalid;

  const reset = await repo.findActivePasswordReset(user.id, new Date());
  if (!reset || reset.attempts >= RESET_MAX_ATTEMPTS) throw invalid;

  // Comparaison à temps constant des empreintes.
  const given = Buffer.from(sha256(code), "hex");
  const expected = Buffer.from(reset.codeHash, "hex");
  if (!crypto.timingSafeEqual(given, expected)) {
    await repo.incrementResetAttempts(reset.id);
    throw invalid;
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
  const [, updated] = await repo.applyPasswordReset({ resetId: reset.id, userId: user.id, passwordHash });
  return session(updated);
}

async function getMe(userId) {
  const user = await repo.findUserById(userId);
  if (!user) throw new AppError(404, "USER_NOT_FOUND", "Compte introuvable.");
  return tokens.toPublicUser(user);
}

async function updateMe(userId, changes) {
  const user = await repo.updateUser(userId, changes);
  return tokens.toPublicUser(user);
}

/** Vérifie le mot de passe actuel : exigé avant de changer l'e-mail ou le mot de passe. */
async function requireCurrentPassword(userId, password) {
  const user = await repo.findUserById(userId);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(400, "WRONG_PASSWORD", "Mot de passe actuel incorrect.", [
      { field: "currentPassword", message: "Mot de passe actuel incorrect." },
    ]);
  }
  return user;
}

/**
 * Nouveau mot de passe. Comme pour « mot de passe oublié », tous les autres
 * appareils sont déconnectés (tokenVersion + 1) ; ce téléphone reçoit un
 * nouveau jeton et reste connecté.
 */
async function changePassword(userId, { currentPassword, newPassword }) {
  await requireCurrentPassword(userId, currentPassword);
  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
  const user = await repo.updateUser(userId, { passwordHash, tokenVersion: { increment: 1 } });
  return session(user);
}

/** Nouvelle adresse e-mail, protégée par le mot de passe actuel. */
async function changeEmail(userId, { email, currentPassword }) {
  const user = await requireCurrentPassword(userId, currentPassword);
  if (email === user.email) return tokens.toPublicUser(user);
  if (await repo.findUserByEmail(email)) {
    throw new AppError(409, "EMAIL_TAKEN", "Un compte existe déjà avec cette adresse.", [
      { field: "email", message: "Un compte existe déjà avec cette adresse." },
    ]);
  }
  return tokens.toPublicUser(await repo.updateUser(userId, { email }));
}

module.exports = { register, login, logoutAll, forgotPassword, resetPassword, getMe, updateMe, changePassword, changeEmail };
