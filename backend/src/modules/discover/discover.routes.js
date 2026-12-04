const { Router } = require("express");
const { z } = require("zod");
const validate = require("../../middlewares/validate");
const requireAuth = require("../../middlewares/requireAuth");
const service = require("./discover.service");

const id = z.coerce.number().int().positive();
const list = z.enum(["favorite", "later"]);
const schemas = {
  idParams: z.object({ id }),
  interaction: z.object({ type: z.enum(["liked", "saved", "later", "skipped", "not_interested", "opened_link"]) }),
  savedQuery: z.object({ list: list.default("favorite") }),
  unsave: z.object({ list }),
  prefs: z
    .object({
      categories: z.array(z.enum(service.ALL_CATEGORIES)).max(7),
      exploreRatio: z.number().min(0).max(0.6),
    })
    .partial()
    .refine((d) => Object.keys(d).length > 0, "Aucun champ à modifier."),
};

const router = Router();
router.use("/discover", requireAuth);

router.get("/discover/today", async (req, res) => res.json(await service.today(req.user)));
router.post("/discover/:id/interactions", validate({ params: schemas.idParams, body: schemas.interaction }), async (req, res) => {
  await service.interact(req.user, req.valid.params.id, req.valid.body.type);
  res.status(204).end();
});
router.get("/discover/saved", validate({ query: schemas.savedQuery }), async (req, res) =>
  res.json({ items: await service.saved(req.user, req.valid.query.list) })
);
router.delete("/discover/saved/:id", validate({ params: schemas.idParams, query: schemas.unsave }), async (req, res) => {
  await service.unsave(req.user, req.valid.params.id, req.valid.query.list);
  res.status(204).end();
});
router.get("/discover/preferences", async (req, res) => res.json({ preferences: await service.getPreferences(req.user) }));
router.patch("/discover/preferences", validate({ body: schemas.prefs }), async (req, res) =>
  res.json({ preferences: await service.updatePreferences(req.user, req.valid.body) })
);

module.exports = router;
