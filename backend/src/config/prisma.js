// Client Prisma unique pour toute l'application (un « singleton »).
// Seuls les fichiers *.repository.js ont le droit de l'importer.
const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const env = require("./env");

// Prisma 7 parle à Postgres via un adaptateur explicite (@prisma/adapter-pg).
const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL,
  ssl: env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined,
});

const prisma = new PrismaClient({ adapter });

module.exports = prisma;
