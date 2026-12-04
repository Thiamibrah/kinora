// Découvertes du jour : une fiche par catégorie active, choisie par les règles
// v1 (rules/v1.js), proposée une seule fois, et des gestes qui nourrissent le
// profil de goûts.
const AppError = require("../../utils/AppError");
const { localDay, DAY_MS } = require("../../utils/days");
const repo = require("./discover.repository");
const rules = require("./rules/v1");

const CATEGORY_LABEL = {
  music: "Musique", reading: "Lecture", tech: "Technologie", culture: "Culture générale",
  inspiration: "Inspiration", cinema: "Cinéma", world: "Monde",
};
const ALL_CATEGORIES = Object.keys(CATEGORY_LABEL);

// Fiches par jour et par catégorie : 3 en musique, 1 ailleurs → 9 par jour
// quand les 7 catégories sont actives.
const PER_DAY = { music: 3 };
const perDay = (category) => PER_DAY[category] ?? 1;

/** Liens de RECHERCHE (pas d'intégration, décision 4). */
function links(d) {
  const q = encodeURIComponent([d.title, d.creator].filter(Boolean).join(" "));
  if (d.category === "music") {
    return [
      { label: "Spotify", url: `https://open.spotify.com/search/${q}` },
      { label: "Deezer", url: `https://www.deezer.com/search/${q}` },
      { label: "YouTube Music", url: `https://music.youtube.com/search?q=${q}` },
    ];
  }
  return [{ label: "Rechercher sur le web", url: `https://www.google.com/search?q=${q}` }];
}

function toView(a, profile, saved) {
  const d = a.discovery;
  const reactions = [...new Set(a.interactions.map((i) => i.type))];
  return {
    assignmentId: a.id,
    day: a.day.toISOString().slice(0, 10),
    slot: a.slot,
    reason: rules.explain(d, a.slot, profile),
    reactions,
    saved: { favorite: saved.has(`${d.id}:favorite`), later: saved.has(`${d.id}:later`) },
    discovery: {
      id: d.id, category: d.category, categoryLabel: CATEGORY_LABEL[d.category], kind: d.kind,
      title: d.title, creator: d.creator, year: d.year, genres: d.genres,
      description: d.description, context: d.context, links: links(d),
      image: d.imageUrl ? { url: d.imageUrl, credit: d.imageCredit } : null,
    },
  };
}

async function profileFor(user, now) {
  const rows = await repo.interactionsForProfile(user.id, now);
  return rules.buildProfile(rows.map((r) => ({ type: r.type, createdAt: r.createdAt, discovery: r.assignment.discovery })), now);
}

/** Propositions du jour ; crée celles qui manquent (appel idempotent). */
async function today(user, now = new Date()) {
  const day = localDay(now, user.timezone);
  const dayDate = new Date(`${day}T00:00:00Z`);
  const prefs = await repo.getPreferences(user.id);
  const profile = await profileFor(user, now);

  const existing = await repo.assignmentsOfDay(user.id, dayDate);
  const countByCategory = new Map();
  for (const a of existing) countByCategory.set(a.discovery.category, (countByCategory.get(a.discovery.category) ?? 0) + 1);
  const missing = prefs.discoverCategories.filter((c) => (countByCategory.get(c) ?? 0) < perDay(c));

  if (missing.length) {
    const recent = await repo.recentAssignments(user.id, new Date(dayDate.getTime() - 7 * DAY_MS));
    const recentGenres = new Set(recent.flatMap((r) => r.discovery.genres.map((g) => g.toLowerCase())));
    for (const category of missing) {
      // Plusieurs fiches par jour pour une catégorie : on tire une par une,
      // chaque tirage excluant les précédents (la base l'impose de toute façon).
      for (let n = countByCategory.get(category) ?? 0; n < perDay(category); n++) {
        const pick = rules.pickForCategory({
          candidates: await repo.candidates(user.id, category),
          profile,
          recentGenres,
          exploreRatio: prefs.exploreRatio,
          seed: `${user.id}:${day}:${category}:${n}`,
        });
        if (!pick) break; // catalogue épuisé pour cette catégorie
        await repo.createAssignment({
          userId: user.id, discoveryId: pick.item.id, day: dayDate,
          slot: pick.slot, score: pick.score, rulesVersion: rules.VERSION,
        });
        // Diversité dans la journée : les genres tirés comptent comme « déjà vus ».
        for (const g of pick.item.genres) recentGenres.add(g.toLowerCase());
      }
    }
  }

  const assignments = (await repo.assignmentsOfDay(user.id, dayDate))
    .filter((a) => prefs.discoverCategories.includes(a.discovery.category));
  const saved = new Set((await repo.savedStates(user.id, assignments.map((a) => a.discoveryId))).map((s) => `${s.discoveryId}:${s.list}`));
  return {
    day,
    items: assignments.map((a) => toView(a, profile, saved)),
    // Catégories actives sans fiche disponible : l'app le dit au lieu de se taire.
    exhausted: prefs.discoverCategories.filter((c) => !assignments.some((a) => a.discovery.category === c)).map((c) => CATEGORY_LABEL[c]),
  };
}

/** Enregistre un geste ; Favori et Plus tard rangent aussi la fiche dans la liste. */
async function interact(user, assignmentId, type) {
  const a = await repo.findAssignment(user.id, assignmentId);
  if (!a) throw new AppError(404, "DISCOVERY_NOT_FOUND", "Découverte introuvable.");
  await repo.addInteraction(user.id, a.id, type);
  if (type === "saved") await repo.save(user.id, a.discoveryId, "favorite");
  if (type === "later") await repo.save(user.id, a.discoveryId, "later");
}

async function unsave(user, discoveryId, list) {
  await repo.unsave(user.id, discoveryId, list);
}

async function saved(user, list) {
  const rows = await repo.listSaved(user.id, list);
  return rows.map((s) => ({
    savedAt: s.createdAt,
    discovery: {
      id: s.discovery.id, category: s.discovery.category, categoryLabel: CATEGORY_LABEL[s.discovery.category],
      kind: s.discovery.kind, title: s.discovery.title, creator: s.discovery.creator, year: s.discovery.year,
      genres: s.discovery.genres, links: links(s.discovery),
      image: s.discovery.imageUrl ? { url: s.discovery.imageUrl, credit: s.discovery.imageCredit } : null,
    },
  }));
}

async function getPreferences(user) {
  const p = await repo.getPreferences(user.id);
  return {
    categories: ALL_CATEGORIES.map((key) => ({ key, label: CATEGORY_LABEL[key], active: p.discoverCategories.includes(key) })),
    exploreRatio: p.exploreRatio,
  };
}

async function updatePreferences(user, { categories, exploreRatio }) {
  await repo.updatePreferences(user.id, {
    ...(categories ? { discoverCategories: categories } : {}),
    ...(exploreRatio !== undefined ? { exploreRatio } : {}),
  });
  return getPreferences(user);
}

module.exports = { today, interact, unsave, saved, getPreferences, updatePreferences, ALL_CATEGORIES };
