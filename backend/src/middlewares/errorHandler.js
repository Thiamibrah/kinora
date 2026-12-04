// Point de sortie UNIQUE de toutes les erreurs de l'API.
// Express 5 transmet automatiquement ici les erreurs levées dans les routes,
// y compris dans les fonctions async : pas besoin de try/catch partout.
const AppError = require("../utils/AppError");

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // 1. Erreur prévue par notre code : on renvoie ce qu'elle décrit.
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }

  // 2. Corps JSON mal formé (express.json n'a pas pu le lire).
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: { code: "INVALID_JSON", message: "Le corps de la requête n'est pas un JSON valide." },
    });
  }

  // 3. Erreur imprévue : on la journalise côté serveur (sans le corps de la
  //    requête, qui peut contenir un mot de passe) et on renvoie un message
  //    générique : jamais de détail technique au client.
  console.error(`[erreur] ${req.method} ${req.originalUrl}`, err);
  return res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Une erreur inattendue est survenue." },
  });
}

module.exports = errorHandler;
