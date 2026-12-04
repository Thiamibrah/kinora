// Importe les lots de fiches VALIDÉS (prisma/seed/discover/*.json) dans le
// catalogue. Relançable sans risque : une fiche est retrouvée par son slug
// (« mus-001 ») et mise à jour au lieu d'être dupliquée.
//   npm run db:discover
const fs = require("node:fs");
const path = require("node:path");
const prisma = require("../src/config/prisma");

const DIR = path.join(__dirname, "..", "prisma", "seed", "discover");

async function main() {
  const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();
  let count = 0;
  for (const file of files) {
    const lot = JSON.parse(fs.readFileSync(path.join(DIR, file), "utf8"));
    for (const f of lot.fiches) {
      const data = {
        category: f.category, kind: f.kind, title: f.title, creator: f.creator ?? null,
        year: f.year ?? null, genres: f.genres ?? [], description: f.description, context: f.context ?? null,
        imageUrl: f.image?.url ?? null, imageCredit: f.image?.credit ?? null,
        active: f.active ?? true,
      };
      await prisma.discovery.upsert({ where: { slug: f.id }, create: { slug: f.id, ...data }, update: data });
      count += 1;
    }
    console.log(`${file} : ${lot.fiches.length} fiches`);
  }
  console.log(`Catalogue à jour : ${count} fiches.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
