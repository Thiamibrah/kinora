// Découvertes : règles v1 (pures) puis parcours API.
const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const rules = require("../src/modules/discover/rules/v1");
const { resetDatabase, prisma } = require("./helpers/db");

const NOW = new Date("2026-12-02T10:00:00Z");
const item = (id, genres, creator = `Artiste ${id}`) => ({ id, genres, creator, title: `Fiche ${id}`, category: "music" });

// --- Règles v1 -------------------------------------------------------------------

test("profil : favori pèse plus qu'un j'aime, et s'efface avec le temps", () => {
  const p = rules.buildProfile([
    { type: "saved", createdAt: NOW, discovery: { genres: ["trap"], creator: "Future" } },
    { type: "liked", createdAt: NOW, discovery: { genres: ["soul"], creator: null } },
    { type: "liked", createdAt: new Date(NOW - 60 * 86_400_000), discovery: { genres: ["jazz"], creator: null } },
  ], NOW);
  assert.equal(p.genres.get("trap"), 2);
  assert.equal(p.genres.get("soul"), 1);
  assert.equal(p.genres.get("jazz"), 0.5); // 60 jours = une demi-vie
});

test("« pas pour moi » écarte l'artiste pendant 90 jours", () => {
  const p = rules.buildProfile([{ type: "not_interested", createdAt: NOW, discovery: { genres: ["pop"], creator: "Post Malone" } }], NOW);
  const pick = rules.pickForCategory({
    candidates: [item(1, ["pop"], "Post Malone")], profile: p, recentGenres: new Set(), exploreRatio: 0, seed: "s",
  });
  assert.equal(pick, null);
});

test("proche des goûts : le genre apprécié l'emporte ; exploration : le genre inconnu", () => {
  const p = rules.buildProfile([{ type: "saved", createdAt: NOW, discovery: { genres: ["neo-soul"], creator: null } }], NOW);
  const cands = [item(1, ["trap"]), item(2, ["neo-soul"])];
  const exploit = rules.pickForCategory({ candidates: cands, profile: p, recentGenres: new Set(), exploreRatio: 0, seed: "s" });
  assert.equal(exploit.slot, "exploit");
  assert.equal(exploit.item.id, 2);
  assert.match(exploit.reason, /neo-soul/);
  const explore = rules.pickForCategory({ candidates: cands, profile: p, recentGenres: new Set(), exploreRatio: 1, seed: "s" });
  assert.equal(explore.slot, "explore");
  assert.equal(explore.item.id, 1);
});

test("tirage stable : même graine, même résultat", () => {
  assert.equal(rules.stableRandom("1:2026-12-02:music"), rules.stableRandom("1:2026-12-02:music"));
  assert.notEqual(rules.stableRandom("1:2026-12-02:music"), rules.stableRandom("1:2026-12-03:music"));
});

// --- API ---------------------------------------------------------------------------

beforeEach(resetDatabase);
after(() => prisma.$disconnect());

async function seedCatalogue(n) {
  for (let i = 1; i <= n; i++) {
    await prisma.discovery.create({
      data: { slug: `mus-${i}`, category: "music", kind: "album", title: `Album ${i}`, creator: `Artiste ${i}`, genres: [i % 2 ? "trap" : "soul"], description: "…" },
    });
  }
}
async function newUser(email) {
  const res = await request(app).post("/api/v1/auth/register").send({ email, password: "motdepasse-solide", displayName: "D" });
  return { Authorization: `Bearer ${res.body.token}` };
}

test("aujourd'hui : 3 fiches musique, toutes différentes, stables dans la journée, avec liens", async () => {
  await seedCatalogue(5);
  const auth = await newUser("d1@example.com");
  const a = await request(app).get("/api/v1/discover/today").set(auth);
  assert.equal(a.status, 200);
  assert.equal(a.body.items.length, 3); // 3 par jour en musique ; les autres catégories sont vides
  assert.equal(new Set(a.body.items.map((i) => i.discovery.id)).size, 3);
  assert.ok(a.body.exhausted.includes("Lecture"));
  const b = await request(app).get("/api/v1/discover/today").set(auth);
  assert.equal(b.body.items[0].assignmentId, a.body.items[0].assignmentId); // pas de nouveau tirage
  assert.deepEqual(a.body.items[0].discovery.links.map((l) => l.label), ["Spotify", "Deezer", "YouTube Music"]);
  assert.match(a.body.items[0].discovery.links[0].url, /open\.spotify\.com\/search\//);
});

test("gestes : favori et plus tard rangent la fiche ; retirer d'une liste", async () => {
  await seedCatalogue(1);
  const auth = await newUser("d2@example.com");
  const { body } = await request(app).get("/api/v1/discover/today").set(auth);
  const it = body.items[0];
  await request(app).post(`/api/v1/discover/${it.assignmentId}/interactions`).set(auth).send({ type: "saved" }).expect(204);
  await request(app).post(`/api/v1/discover/${it.assignmentId}/interactions`).set(auth).send({ type: "later" }).expect(204);

  const fav = await request(app).get("/api/v1/discover/saved?list=favorite").set(auth);
  assert.equal(fav.body.items.length, 1);
  const again = await request(app).get("/api/v1/discover/today").set(auth);
  assert.deepEqual(again.body.items[0].saved, { favorite: true, later: true });
  assert.deepEqual(again.body.items[0].reactions.sort(), ["later", "saved"]);

  await request(app).delete(`/api/v1/discover/saved/${it.discovery.id}?list=later`).set(auth).expect(204);
  assert.equal((await request(app).get("/api/v1/discover/saved?list=later").set(auth)).body.items.length, 0);
});

test("anti-répétition : une fiche proposée ne revient jamais (contrainte en base)", async () => {
  await seedCatalogue(1);
  const auth = await newUser("d3@example.com");
  const first = await request(app).get("/api/v1/discover/today").set(auth);
  const user = await prisma.user.findUnique({ where: { email: "d3@example.com" } });
  await assert.rejects(
    prisma.discoveryAssignment.create({
      data: { userId: user.id, discoveryId: first.body.items[0].discovery.id, day: new Date("2026-12-03"), slot: "exploit", score: 0, rulesVersion: "v1" },
    })
  );
});

test("préférences : couper la musique la retire du jour ; exploration bornée à 60 %", async () => {
  await seedCatalogue(2);
  const auth = await newUser("d4@example.com");
  const p = await request(app).patch("/api/v1/discover/preferences").set(auth).send({ categories: ["reading"], exploreRatio: 0.4 });
  assert.equal(p.status, 200);
  assert.equal(p.body.preferences.exploreRatio, 0.4);
  assert.equal((await request(app).get("/api/v1/discover/today").set(auth)).body.items.length, 0);
  assert.equal((await request(app).patch("/api/v1/discover/preferences").set(auth).send({ exploreRatio: 0.9 })).status, 400);
});

test("isolation : impossible de réagir à la découverte d'un autre", async () => {
  await seedCatalogue(2);
  const alice = await newUser("da@example.com");
  const bob = await newUser("db@example.com");
  const { body } = await request(app).get("/api/v1/discover/today").set(alice);
  const res = await request(app).post(`/api/v1/discover/${body.items[0].assignmentId}/interactions`).set(bob).send({ type: "saved" });
  assert.equal(res.status, 404);
  assert.equal((await request(app).get("/api/v1/discover/saved").set(bob)).body.items.length, 0);
});
