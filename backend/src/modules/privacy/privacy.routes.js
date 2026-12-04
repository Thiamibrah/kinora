const { Router } = require("express");
const { z } = require("zod");
const validate = require("../../middlewares/validate");
const requireAuth = require("../../middlewares/requireAuth");
const { authLimiter } = require("../../middlewares/rateLimit");
const service = require("./privacy.service");

const router = Router();

// GET /me/export : toutes mes données en JSON.
router.get("/me/export", requireAuth, async (req, res) => res.json(await service.exportData(req.user)));

// DELETE /me : supprime le compte et tout ce qui lui appartient.
router.delete(
  "/me",
  requireAuth,
  authLimiter,
  validate({ body: z.object({ currentPassword: z.string().min(1, "Indique ton mot de passe.").max(72), confirm: z.string() }) }),
  async (req, res) => {
    await service.deleteAccount(req.user, req.valid.body);
    res.status(204).end();
  }
);

module.exports = router;
