// Vide toutes les tables entre deux tests, pour que chaque test parte d'une
// base propre et ne dépende pas de l'ordre d'exécution.
const prisma = require("../../src/config/prisma");

// Catégories système créées par la migration 20261124120000_activites : le
// TRUNCATE les efface (cascade depuis users), on les remet à l'identique.
const SYSTEM_CATEGORIES = [
  "Spiritualité",
  "Lecture",
  "Apprentissage",
  "Sport et bien-être",
  "Musique",
  "Productivité",
  "Développement personnel",
];

async function resetDatabase() {
  // Garde-fou : on ne vide JAMAIS une autre base que celle de test (par exemple
  // si un test est lancé sans `npm test`, avec le DATABASE_URL du .env).
  const [{ name }] = await prisma.$queryRaw`SELECT current_database()::text AS name`;
  if (!name.endsWith("_test")) throw new Error(`Refus de vider « ${name} » : ce n'est pas une base de test.`);

  const rows = await prisma.$queryRaw`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (rows.length > 0) {
    const tables = rows.map((r) => `"public"."${r.tablename}"`).join(", ");
    await prisma.$executeRawUnsafe(`TRUNCATE ${tables} RESTART IDENTITY CASCADE`);
  }
  await prisma.activityCategory.createMany({ data: SYSTEM_CATEGORIES.map((name) => ({ name })) });
}

module.exports = { resetDatabase, prisma };
