// Construit l'application Express SANS la démarrer : les tests importent `app`
// et l'interrogent directement avec supertest, sans ouvrir de port.
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const env = require("./config/env");
const routes = require("./routes");
const notFound = require("./middlewares/notFound");
const errorHandler = require("./middlewares/errorHandler");

const app = express();

// En ligne (Render), les requêtes passent par un proxy : sans ce réglage,
// tous les utilisateurs auraient la même adresse IP (celle du proxy) et la
// limite d'essais de connexion s'appliquerait à tout le monde à la fois.
if (env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(helmet()); // en-têtes HTTP de sécurité
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json({ limit: "100kb" })); // refuse les corps trop gros

app.use("/api/v1", routes);

app.use(notFound); // aucune route n'a répondu → 404
app.use(errorHandler); // toujours en dernier

module.exports = app;
