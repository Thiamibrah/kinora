const healthRepository = require("./health.repository");

// Renvoie l'état de l'API et de la base, sans jamais lever d'erreur :
// une base injoignable est un état à signaler, pas un plantage.
async function getStatus() {
  let database = "ok";
  try {
    await healthRepository.pingDatabase();
  } catch {
    database = "unreachable";
  }
  return { status: database === "ok" ? "ok" : "degraded", database, version: "0.1.0" };
}

module.exports = { getStatus };
