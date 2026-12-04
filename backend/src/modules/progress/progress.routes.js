const { Router } = require("express");
const { z } = require("zod");
const validate = require("../../middlewares/validate");
const requireAuth = require("../../middlewares/requireAuth");
const service = require("./progress.service");

const router = Router();
router.use("/progress", requireAuth);

// GET /progress?period=week|month : séances, jours actifs, activités les plus
// pratiquées, à reprendre, tâches terminées, gestes Découvrir.
router.get(
  "/progress",
  validate({ query: z.object({ period: z.enum(["week", "month"]).default("week") }) }),
  async (req, res) => res.json(await service.summary(req.user, req.valid.query.period))
);

module.exports = router;
