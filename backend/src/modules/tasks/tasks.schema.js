const { z } = require("zod");

const id = z.coerce.number().int().positive();

// Jour au format AAAA-MM-JJ, et qui existe vraiment (pas de 31 février).
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date au format AAAA-MM-JJ.")
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    // Date invalide (mois 13) → NaN ; date qui « déborde » (31 février → 3 mars) → autre jour.
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
  }, "Cette date n'existe pas.");

const taskFields = {
  title: z.string().trim().min(1, "Donne un titre à la tâche.").max(140),
  notes: z.string().trim().max(1000).nullable(),
  category: z.string().trim().max(40).nullable(),
  priority: z.enum(["low", "normal", "high"]),
  dueOn: day.nullable(),
  projectId: id.nullable(),
};

const createTask = z.object({
  ...taskFields,
  notes: taskFields.notes.optional(),
  category: taskFields.category.optional(),
  priority: taskFields.priority.default("normal"),
  dueOn: taskFields.dueOn.optional(),
  projectId: taskFields.projectId.optional(),
  parentId: id.optional(), // sous-tâche de cette tâche
});

const updateTask = z
  .object({ ...taskFields, status: z.enum(["todo", "in_progress", "done"]) })
  .partial()
  .refine((d) => Object.keys(d).length > 0, "Aucun champ à modifier.");

const listQuery = z.object({
  status: z.enum(["open", "done", "all"]).default("open"),
  projectId: id.optional(),
});

const projectBody = z.object({ name: z.string().trim().min(1, "Donne un nom au projet.").max(80) });

module.exports = { idParams: z.object({ id }), createTask, updateTask, listQuery, projectBody };
