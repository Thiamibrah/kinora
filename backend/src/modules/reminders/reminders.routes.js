const { Router } = require("express");
const { z } = require("zod");
const validate = require("../../middlewares/validate");
const requireAuth = require("../../middlewares/requireAuth");
const service = require("./reminders.service");

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure au format HH:MM.");
const schemas = {
  prefs: z
    .object({
      remindersEnabled: z.boolean(),
      defaultReminderTime: hhmm,
      quietStart: hhmm,
      quietEnd: hhmm,
      maxRemindersPerDay: z.number().int().min(1).max(10),
    })
    .partial()
    .refine((d) => Object.keys(d).length > 0, "Aucun champ à modifier."),
  idParams: z.object({ id: z.coerce.number().int().positive() }),
  snooze: z.object({ days: z.union([z.literal(1), z.literal(3), z.literal(7)]) }),
  event: z.object({
    activityId: z.number().int().positive().nullable().optional(),
    kind: z.enum(["opened", "snoozed", "dismissed"]),
  }),
};

const router = Router();
router.use(["/me/preferences", "/reminders", "/activities/:id/reminder"], requireAuth);

router.get("/me/preferences", async (req, res) => res.json({ preferences: await service.getPreferences(req.user) }));
router.patch("/me/preferences", validate({ body: schemas.prefs }), async (req, res) =>
  res.json({ preferences: await service.updatePreferences(req.user, req.valid.body) })
);

router.get("/reminders/plan", async (req, res) => res.json(await service.getPlan(req.user)));
router.get("/reminders/history", async (req, res) => res.json({ events: await service.history(req.user) }));
router.post("/reminders/events", validate({ body: schemas.event }), async (req, res) => {
  await service.recordEvent(req.user, req.valid.body);
  res.status(204).end();
});

router.post("/activities/:id/reminder/snooze", validate({ params: schemas.idParams, body: schemas.snooze }), async (req, res) =>
  res.json(await service.snooze(req.user, req.valid.params.id, req.valid.body.days))
);

module.exports = router;
