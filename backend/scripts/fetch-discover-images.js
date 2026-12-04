// Cherche un visuel pour chaque fiche des lots (prisma/seed/discover/*.json)
// qui n'en a pas encore, et l'écrit DANS le lot (champ `image`), pour qu'il
// soit relu, versionné et réimporté par `npm run db:discover`.
//
// Sources, sans clé d'API :
//  - albums : Cover Art Archive (pochettes liées à MusicBrainz) ;
//  - le reste : l'image principale de l'article Wikipédia (français, puis anglais).
// Rien de personnel n'est envoyé : seulement le titre et l'artiste/auteur.
//   npm run db:images            (puis npm run db:discover)
const fs = require("node:fs");
const path = require("node:path");

const DIR = path.join(__dirname, "..", "prisma", "seed", "discover");
const UA = "KINORA/0.1 (prototype d'application personnelle)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Wikipédia limite le débit (erreur 429) : on attend et on réessaie, de plus en plus longtemps.
async function getJson(url, attempt = 0) {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
  if (res.status === 429 && attempt < 4) {
    await sleep(5000 * 2 ** attempt);
    return getJson(url, attempt + 1);
  }
  if (!res.ok) return null;
  return res.json();
}

/** Image de l'article EXACT indiqué dans la fiche (« fr|Kyoto ») : pas de recherche, pas d'erreur d'homonyme. */
async function wikiByTitle(hint) {
  const [lang, title] = hint.split("|");
  const summary = await getJson(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`);
  const src = summary?.thumbnail?.source;
  if (!src) return null;
  return { url: src.replace(/\/(\d+)px-/, "/640px-"), credit: `Image : Wikipédia (${lang}) — « ${summary.title} »` };
}

/** Pochette d'album via MusicBrainz (groupe de parutions) + Cover Art Archive. */
async function albumCover(f) {
  const q = `releasegroup:"${f.title.replace(/"/g, "")}" AND artist:"${(f.creator ?? "").replace(/"/g, "")}"`;
  const mb = await getJson(`https://musicbrainz.org/ws/2/release-group/?fmt=json&limit=3&query=${encodeURIComponent(q)}`);
  await sleep(1100); // MusicBrainz demande au plus une requête par seconde
  const rg = mb?.["release-groups"]?.find((g) => g.score >= 90);
  if (!rg) return null;
  const url = `https://coverartarchive.org/release-group/${rg.id}/front-500`;
  const head = await fetch(url, { method: "HEAD", headers: { "User-Agent": UA }, redirect: "follow" });
  return head.ok ? { url, credit: "Pochette : Cover Art Archive / MusicBrainz" } : null;
}

/** Image principale d'un article Wikipédia, trouvé par recherche de titre. */
async function wikipediaImage(query, lang) {
  const search = await getJson(`https://${lang}.wikipedia.org/w/rest.php/v1/search/title?limit=1&q=${encodeURIComponent(query)}`);
  const key = search?.pages?.[0]?.key;
  if (!key) return null;
  const summary = await getJson(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(key)}`);
  const src = summary?.thumbnail?.source;
  if (!src) return null;
  // Vignette d'environ 640 px de large plutôt que l'image d'origine (plus légère).
  const url = src.replace(/\/(\d+)px-/, "/640px-");
  return { url, credit: `Image : Wikipédia (${lang}) — « ${summary.title} »` };
}

function wikiQuery(f) {
  if (f.category === "inspiration") return f.creator; // une citation : le portrait de l'auteur
  if (f.category === "reading" || f.category === "cinema") return f.title.replace(/\s*\(.*\)$/, "");
  return f.title;
}

async function findImage(f) {
  if (f.category === "music" && f.kind === "album") {
    const cover = await albumCover(f);
    if (cover) return cover;
  }
  // Article indiqué dans la fiche : fiable. Recherche par titre : seulement en
  // dernier recours, car elle peut tomber sur un homonyme (« Moonlight » →
  // le clair de lune au lieu du film) — à vérifier à la main.
  if (f.wiki) return wikiByTitle(f.wiki);
  const q = wikiQuery(f);
  if (!q) return null;
  return (await wikipediaImage(q, "fr")) ?? (await wikipediaImage(q, "en"));
}

async function main() {
  let found = 0;
  let missing = 0;
  for (const file of fs.readdirSync(DIR).filter((x) => x.endsWith(".json")).sort()) {
    const full = path.join(DIR, file);
    const lot = JSON.parse(fs.readFileSync(full, "utf8"));
    let changed = false;
    for (const f of lot.fiches) {
      if (f.image?.url) continue;
      try {
        const img = await findImage(f);
        if (img) {
          f.image = img;
          changed = true;
          found += 1;
          console.log(`✓ ${f.id} ${f.title.slice(0, 50)}`);
        } else {
          missing += 1;
          console.log(`· ${f.id} ${f.title.slice(0, 50)} : aucune image`);
        }
      } catch (e) {
        missing += 1;
        console.log(`! ${f.id} : ${e.message}`);
      }
      await sleep(1500); // rester sous les limites de débit de Wikipédia
    }
    if (changed) fs.writeFileSync(full, JSON.stringify(lot, null, 2) + "\n");
  }
  console.log(`Images trouvées : ${found}, sans image : ${missing}.`);
}

main();
