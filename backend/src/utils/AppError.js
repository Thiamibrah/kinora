/**
 * Erreur « prévue » : une situation métier connue (ressource absente, données
 * invalides, accès refusé). Un service la lance avec `throw`, et le middleware
 * errorHandler la transforme en réponse JSON propre.
 *
 *   throw new AppError(404, "ACTIVITY_NOT_FOUND", "Activité introuvable.");
 *
 * - status  : code HTTP renvoyé au client
 * - code    : identifiant stable, que l'application mobile peut tester
 * - message : phrase lisible par un humain (en français)
 * - details : informations complémentaires facultatives (ex. champs invalides)
 */
class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

module.exports = AppError;
