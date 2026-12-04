const { Router } = require("express");
const controller = require("./health.controller");

const router = Router();

// GET /api/v1/health : l'application mobile l'appelle pour savoir si le
// serveur et la base répondent.
router.get("/health", controller.getHealth);

module.exports = router;
