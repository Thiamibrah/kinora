// Démarre réellement le serveur HTTP. Les tâches planifiées (rappels) seront
// lancées ici au sprint 3.
const app = require("./app");
const env = require("./config/env");
const prisma = require("./config/prisma");

const server = app.listen(env.PORT, () => {
  console.log(`KINORA API sur http://localhost:${env.PORT}/api/v1 (${env.NODE_ENV})`);
});

// Arrêt propre (Ctrl+C) : on ferme les connexions à la base.
async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
