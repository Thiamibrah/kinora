// Lit et vérifie les variables d'environnement UNE fois, au démarrage.
// Si une variable obligatoire manque, le serveur refuse de démarrer avec un
// message clair, plutôt que de planter plus tard au milieu d'une requête.
require("dotenv").config();
const { z } = require("zod");

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(8),
  // Durée de validité d'un jeton (format jsonwebtoken : "30d", "12h"…).
  JWT_EXPIRES_IN: z.string().default("30d"),
  // console : les e-mails s'affichent dans le terminal (développement) ;
  // mock : gardés en mémoire pour les tests. Un vrai fournisseur viendra plus tard.
  MAIL_PROVIDER: z.enum(["console", "mock"]).default("console"),
  DB_SSL: z.enum(["true", "false"]).default("false"),
  CORS_ORIGIN: z.string().default("*"),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const missing = parsed.error.issues.map((i) => `${i.path.join(".")} : ${i.message}`).join("\n  ");
  throw new Error(`Configuration invalide (voir .env.example) :\n  ${missing}`);
}

module.exports = parsed.data;
