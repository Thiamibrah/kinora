const prisma = require("../../config/prisma");

// Requête la plus simple possible : prouve que la base répond.
async function pingDatabase() {
  await prisma.$queryRaw`SELECT 1`;
}

module.exports = { pingDatabase };
