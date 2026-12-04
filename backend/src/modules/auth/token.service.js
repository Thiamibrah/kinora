// Jetons JWT et forme « publique » d'un utilisateur.
const jwt = require("jsonwebtoken");
const env = require("../../config/env");

/**
 * Le jeton contient l'id (sub) et la tokenVersion du moment. requireAuth
 * compare cette version à celle de la base : si elle a augmenté depuis
 * (déconnexion partout, nouveau mot de passe), le jeton est refusé.
 */
function signAccessToken(user) {
  return jwt.sign({ sub: String(user.id), tv: user.tokenVersion }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

/** Renvoie le contenu du jeton, ou null s'il est invalide ou expiré. */
function verifyAccessToken(token) {
  try {
    return jwt.verify(token, env.JWT_SECRET);
  } catch {
    return null;
  }
}

/** Ce qu'on a le droit de renvoyer au client : jamais le hash du mot de passe. */
function toPublicUser(user) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    timezone: user.timezone,
    consentAnalytics: user.consentAnalytics,
    createdAt: user.createdAt,
  };
}

module.exports = { signAccessToken, verifyAccessToken, toPublicUser };
