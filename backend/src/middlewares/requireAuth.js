// Protège une route : exige un jeton valide dans l'en-tête
//   Authorization: Bearer <jeton>
// et place l'utilisateur dans req.user pour la suite.
const AppError = require("../utils/AppError");
const tokens = require("../modules/auth/token.service");
const authRepository = require("../modules/auth/auth.repository");

async function requireAuth(req, res, next) {
  const unauthorized = new AppError(401, "UNAUTHORIZED", "Connexion requise.");

  const [scheme, token] = (req.get("Authorization") || "").split(" ");
  if (scheme !== "Bearer" || !token) return next(unauthorized);

  const payload = tokens.verifyAccessToken(token); // null si signature fausse ou expiré
  if (!payload) return next(unauthorized);

  const user = await authRepository.findUserById(payload.sub);
  // Compte supprimé, ou jeton émis avant une « déconnexion partout ».
  if (!user || user.tokenVersion !== payload.tv) return next(unauthorized);

  req.user = { id: user.id, timezone: user.timezone };
  next();
}

module.exports = requireAuth;
