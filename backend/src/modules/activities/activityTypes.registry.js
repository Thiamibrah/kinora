// Registre des TYPES d'activités. C'est ici, et seulement ici, qu'on déclare ce
// qu'une séance enregistre pour chaque type.
//
// Ajouter un type = ajouter une entrée. Pas de migration : les données d'une
// séance sont stockées en JSON (activity_logs.data) et validées par les
// `fields` du type. L'application mobile reçoit ces mêmes `fields` (GET
// /activity-types) et construit le formulaire toute seule.
//
// Un champ : { key, label, kind: "int" | "text", required, min, max }.
// summarize(logs) : chiffres clés affichés sur la fiche, calculés à partir des
// séances « faites » des 30 derniers jours (de la plus récente à la plus ancienne).
const { z } = require("zod");

const sum = (logs, key) => logs.reduce((total, l) => total + (Number(l.data?.[key]) || 0), 0);
const sessions = (logs) => ({ label: "Séances (30 j)", value: String(logs.length) });

const TYPES = {
  generic: {
    label: "Autre",
    sensitive: false,
    fields: [{ key: "note", label: "Note (facultative)", kind: "text", required: false, max: 500 }],
    summarize: (logs) => [sessions(logs)],
  },
  quran: {
    label: "Lecture du Coran",
    sensitive: true, // décision 6
    fields: [
      { key: "pages", label: "Pages lues", kind: "int", required: true, min: 1, max: 604 },
      { key: "surah", label: "Sourate (facultatif)", kind: "int", required: false, min: 1, max: 114 },
    ],
    summarize: (logs) => [{ label: "Pages (30 j)", value: String(sum(logs, "pages")) }, sessions(logs)],
  },
  reading: {
    label: "Lecture",
    sensitive: false,
    fields: [
      { key: "bookTitle", label: "Livre", kind: "text", required: true, max: 120 },
      { key: "pagesRead", label: "Pages lues", kind: "int", required: true, min: 1, max: 2000 },
      { key: "currentPage", label: "Page atteinte (facultatif)", kind: "int", required: false, min: 1, max: 10000 },
      { key: "totalPages", label: "Nombre de pages du livre (facultatif)", kind: "int", required: false, min: 1, max: 10000 },
    ],
    summarize: (logs) => {
      const last = logs[0]?.data ?? {};
      const progress = last.currentPage
        ? `p. ${last.currentPage}${last.totalPages ? ` / ${last.totalPages}` : ""}`
        : "—";
      return [
        { label: "Livre en cours", value: last.bookTitle ?? "—" },
        { label: "Progression", value: progress },
        { label: "Pages (30 j)", value: String(sum(logs, "pagesRead")) },
      ];
    },
  },
  workout: {
    label: "Sport",
    sensitive: false,
    fields: [
      { key: "kind", label: "Séance (course, marche, foot…)", kind: "text", required: true, max: 60 },
      { key: "durationMin", label: "Durée (minutes)", kind: "int", required: true, min: 1, max: 600 },
    ],
    summarize: (logs) => [{ label: "Minutes (30 j)", value: String(sum(logs, "durationMin")) }, sessions(logs)],
  },
  learning: {
    label: "Apprentissage",
    sensitive: false,
    fields: [
      { key: "topic", label: "Sujet", kind: "text", required: true, max: 120 },
      { key: "durationMin", label: "Durée (minutes)", kind: "int", required: true, min: 1, max: 600 },
    ],
    summarize: (logs) => [{ label: "Minutes (30 j)", value: String(sum(logs, "durationMin")) }, sessions(logs)],
  },
};

const TYPE_KEYS = Object.keys(TYPES);

/** Construit le schéma Zod d'une séance à partir des `fields` du type. */
function logDataSchema(typeKey) {
  const shape = {};
  for (const f of TYPES[typeKey].fields) {
    let s =
      f.kind === "int"
        ? z.number({ invalid_type_error: "Nombre attendu." }).int("Nombre entier attendu.").min(f.min).max(f.max)
        : z.string().trim().min(f.required ? 1 : 0, "Champ obligatoire.").max(f.max);
    if (!f.required) s = s.optional();
    shape[f.key] = s;
  }
  return z.object(shape); // les clés inconnues sont retirées
}

/** Ce que l'API publie pour l'application (sans les fonctions). */
function publicTypes() {
  return TYPE_KEYS.map((key) => ({
    key,
    label: TYPES[key].label,
    sensitive: TYPES[key].sensitive,
    fields: TYPES[key].fields,
  }));
}

module.exports = { TYPES, TYPE_KEYS, logDataSchema, publicTypes };
