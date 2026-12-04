const AppError = require("../utils/AppError");

// Placé après toutes les routes : si aucune n'a répondu, l'adresse n'existe pas.
function notFound(req, res, next) {
  next(new AppError(404, "ROUTE_NOT_FOUND", `Aucune route ${req.method} ${req.originalUrl}.`));
}

module.exports = notFound;
