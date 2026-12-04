// Règles de recommandation, VERSION 1. Fonctions pures (ni base ni réseau) :
// on peut les tester, les expliquer, et un jour écrire une v2 à comparer.
//
// 1. Profil de goûts : chaque geste donne un poids aux genres et à l'artiste
//    de la fiche, et ce poids s'efface avec le temps (demi-vie 60 jours).
// 2. Chaque jour et pour chaque catégorie active, on tire « exploration » avec
//    la probabilité exploreRatio (30 % au départ), sinon « proche des goûts ».
//    Le tirage est déterministe (même utilisateur + même jour = même résultat).
// 3. Proche des goûts : la fiche au meilleur score (affinité − répétition des
//    genres vus cette semaine). Exploration : la fiche aux genres les moins
//    connus. Jamais une fiche déjà proposée, ni un artiste « pas pour moi ».
const crypto = require("node:crypto");

const VERSION = "v1";
const HALF_LIFE_DAYS = 60;
const SIGNAL = { saved: 2, later: 1.5, liked: 1, opened_link: 0.5, skipped: -0.3, not_interested: -2 };
const BLOCK_DAYS = 90; // « pas pour moi » écarte l'artiste pendant 90 jours

const key = (s) => String(s).trim().toLowerCase();

/** Profil : { genres: Map, creators: Map, blockedCreators: Set } */
function buildProfile(interactions, now) {
  const genres = new Map();
  const creators = new Map();
  const blockedCreators = new Set();
  for (const it of interactions) {
    const ageDays = (now - it.createdAt) / 86_400_000;
    const w = (SIGNAL[it.type] ?? 0) * Math.pow(0.5, ageDays / HALF_LIFE_DAYS);
    for (const g of it.discovery.genres) genres.set(key(g), (genres.get(key(g)) ?? 0) + w);
    if (it.discovery.creator) {
      const c = key(it.discovery.creator);
      creators.set(c, (creators.get(c) ?? 0) + w);
      if (it.type === "not_interested" && ageDays < BLOCK_DAYS) blockedCreators.add(c);
    }
  }
  return { genres, creators, blockedCreators };
}

/** Nombre pseudo-aléatoire stable entre 0 et 1, tiré d'un texte. */
function stableRandom(text) {
  return crypto.createHash("sha256").update(text).digest().readUInt32BE(0) / 0xffffffff;
}

function affinity(item, profile) {
  const g = item.genres.reduce((s, x) => s + (profile.genres.get(key(x)) ?? 0), 0);
  const c = item.creator ? profile.creators.get(key(item.creator)) ?? 0 : 0;
  return g + 0.5 * c;
}

/** Combien de genres de la fiche l'utilisateur n'a encore jamais croisés. */
function novelty(item, profile) {
  return item.genres.filter((x) => !profile.genres.has(key(x))).length / Math.max(1, item.genres.length);
}

/**
 * Choisit la fiche du jour pour UNE catégorie.
 * @param candidates fiches actives de la catégorie, jamais proposées à cet utilisateur
 * @param recentGenres genres proposés ces 7 derniers jours (diversité)
 * @returns {{ item, slot, score, reason } | null}
 */
function pickForCategory({ candidates, profile, recentGenres, exploreRatio, seed }) {
  const allowed = candidates.filter((c) => !(c.creator && profile.blockedCreators.has(key(c.creator))));
  if (allowed.length === 0) return null;

  const slot = stableRandom(`${seed}:slot`) < exploreRatio ? "explore" : "exploit";
  const repeat = (c) => c.genres.filter((g) => recentGenres.has(key(g))).length * 0.5;
  // Petit bruit stable : départage les ex æquo sans toujours prendre la même fiche.
  const jitter = (c) => stableRandom(`${seed}:${c.id}`) * 0.01;

  const scored = allowed.map((c) => ({
    item: c,
    score: slot === "explore" ? novelty(c, profile) - repeat(c) * 0.2 + jitter(c) : affinity(c, profile) - repeat(c) + jitter(c),
  }));
  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];
  return { item: best.item, slot, score: Number(best.score.toFixed(4)), reason: explain(best.item, slot, profile) };
}

/** Phrase « Pourquoi je vois ça ? », honnête : elle dit ce que la règle a utilisé. */
function explain(item, slot, profile) {
  if (slot === "explore") return "Exploration : un horizon que tu n'as pas encore beaucoup parcouru.";
  const liked = item.genres.filter((g) => (profile.genres.get(key(g)) ?? 0) > 0);
  if (liked.length) return `Proche de tes goûts : tu apprécies ${liked.slice(0, 2).join(" et ")}.`;
  return "Sélection du jour. KINORA apprendra tes goûts à partir de tes réactions.";
}

module.exports = { VERSION, SIGNAL, buildProfile, pickForCategory, stableRandom, affinity, explain };
