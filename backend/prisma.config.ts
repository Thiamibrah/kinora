// Configuration lue par la commande `prisma` (migrations, generate).
// Fichier .ts imposé par Prisma 7 ; c'est le seul fichier TypeScript du projet.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});
