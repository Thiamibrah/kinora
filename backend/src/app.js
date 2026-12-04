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

app.use(helmet()); // en-têtes HTTP de sécurité
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json({ limit: "100kb" })); // refuse les corps trop gros

app.use("/api/v1", routes);

app.use(notFound); // aucune route n'a répondu → 404
app.use(errorHandler); // toujours en dernier

module.exports = app;
