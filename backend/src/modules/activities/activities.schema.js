const { z } = require("zod");
const { TYPE_KEYS } = require("./activityTypes.registry");

const id = z.coerce.number().int().positive();

const activityFields = {
  name: z.string().trim().min(1, "Donne un nom à l'activité.").max(80),
  description: z.string().trim().max(500).nullable(),
  type: z.enum(TYPE_KEYS),
  categoryId: id.nullable(),
  frequencyCount: z.number().int().min(1).max(31),
  frequencyUnit: z.enum(["day", "week", "month"]),
  reminderAfterDays: z.number().int().min(1).max(365).nullable(),
  priority: z.enum(["low", "normal", "high"]),
  isSensitive: z.boolean(),
  // Sprint 3 : rappel de l'activité.
  reminderEnabled: z.boolean(),
  reminderTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure au format HH:MM.").nullable(),
  reminderMessage: z.string().trim().max(140).nullable(),
};

const createActivity = z.object({
  ...activityFields,
  description: activityFields.description.optional(),
  type: activityFields.type.default("generic"),
  categoryId: activityFields.categoryId.optional(),
  frequencyCount: activityFields.frequencyCount.default(1),
  frequencyUnit: activityFields.frequencyUnit.default("week"),
  reminderAfterDays: activityFields.reminderAfterDays.optional(),
  priority: activityFields.priority.default("normal"),
  isSensitive: activityFields.isSensitive.optional(),
  reminderEnabled: activityFields.reminderEnabled.default(true),
  reminderTime: activityFields.reminderTime.optional(),
  reminderMessage: activityFields.reminderMessage.optional(),
});

const updateActivity = z
  .object({ ...activityFields, status: z.enum(["active", "paused", "archived"]) })
  .partial()
  .refine((d) => Object.keys(d).length > 0, "Aucun champ à modifier.");

const listQuery = z.object({
  // "active,paused" par défaut : les archivées sont rangées à part.
  status: z
    .string()
    .default("active,paused")
    .transform((s) => s.split(","))
    .pipe(z.array(z.enum(["active", "paused", "archived"]))),
});

const createLog = z.object({
  status: z.enum(["done", "skipped"]).default("done"),
  // Par défaut : maintenant. On peut saisir une séance passée (jusqu'à 1 an).
  doneAt: z.coerce.date().optional(),
  data: z.record(z.unknown()).default({}),
});

const logsQuery = z.object({ limit: z.coerce.number().int().min(1).max(100).default(30) });

const createCategory = z.object({ name: z.string().trim().min(1).max(40) });

module.exports = {
  idParams: z.object({ id }),
  logParams: z.object({ id, logId: id }),
  createActivity,
  updateActivity,
  listQuery,
  createLog,
  logsQuery,
  createCategory,
};
