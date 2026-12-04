// Limite le nombre de requêtes par adresse IP sur les routes sensibles
// (connexion, inscription, mot de passe oublié) pour freiner la force brute.
const { rateLimit } = require("express-rate-limit");
const env = require("../config/env");

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // fenêtre de 15 minutes
  limit: 20, // 20 essais par IP et par fenêtre
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => env.NODE_ENV === "test", // les tests enchaînent les connexions
  handler: (req, res) =>
    res.status(429).json({
      error: { code: "TOO_MANY_REQUESTS", message: "Trop d'essais. Réessaie dans quelques minutes." },
    }),
});

module.exports = { authLimiter };
