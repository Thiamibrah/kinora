// Export et suppression du compte.
const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { resetDatabase, prisma } = require("./helpers/db");

beforeEach(resetDatabase);
after(() => prisma.$disconnect());

let n = 0;
async function newUser() {
  n += 1;
  const email = `x${n}@example.com`;
  const r = await request(app).post("/api/v1/auth/register").send({ email, password: "motdepasse-solide", displayName: "X" });
  return { auth: { Authorization: `Bearer ${r.body.token}` }, email };
}
const post = (auth, url, body) => request(app).post(`/api/v1${url}`).set(auth).send(body);

async function fill(auth) {
  const a = (await post(auth, "/activities", { name: "Coran", type: "quran" })).body.activity.id;
  await post(auth, `/activities/${a}/logs`, { data: { pages: 4 } });
  const p = (await post(auth, "/projects", { name: "Stage" })).body.project.id;
  await post(auth, "/tasks", { title: "Rapport", projectId: p, dueOn: "2026-12-24" });
  await post(auth, "/activity-categories", { name: "Famille" });
}

test("export : toutes mes données, jamais le mot de passe", async () => {
  const { auth, email } = await newUser();
  await fill(auth);
  const res = await request(app).get("/api/v1/me/export").set(auth);
  assert.equal(res.status, 200);
  assert.equal(res.body.format, "kinora-export");
  assert.equal(res.body.account.email, email);
  assert.deepEqual(res.body.counts, { activities: 1, sessions: 1, tasks: 1, projects: 1, discoveries: 0, saved: 0 });
  assert.deepEqual(res.body.activities[0].logs[0].data, { pages: 4 });
  assert.equal(res.body.tasks[0].dueOn, "2026-12-24");
  assert.deepEqual(res.body.categories.map((c) => c.name), ["Famille"]); // pas les catégories système
  const text = JSON.stringify(res.body);
  assert.doesNotMatch(text, /passwordHash|password_hash|tokenVersion/);
});

test("suppression : confirmation et mot de passe exigés", async () => {
  const { auth } = await newUser();
  const noWord = await request(app).delete("/api/v1/me").set(auth).send({ currentPassword: "motdepasse-solide", confirm: "oui" });
  assert.equal(noWord.status, 400);
  const badPw = await request(app).delete("/api/v1/me").set(auth).send({ currentPassword: "faux", confirm: "SUPPRIMER" });
  assert.equal(badPw.status, 400);
  assert.equal((await request(app).get("/api/v1/me").set(auth)).status, 200); // toujours là
});

test("suppression : tout disparaît, l'autre compte et le catalogue restent", async () => {
  const a = await newUser();
  const b = await newUser();
  await fill(a.auth);
  await fill(b.auth);
  await prisma.discovery.create({ data: { slug: "mus-x", category: "music", kind: "album", title: "Album", genres: [], description: "…" } });
  await request(app).get("/api/v1/discover/today").set(a.auth);

  const res = await request(app).delete("/api/v1/me").set(a.auth).send({ currentPassword: "motdepasse-solide", confirm: "SUPPRIMER" });
  assert.equal(res.status, 204);
  assert.equal((await request(app).get("/api/v1/me").set(a.auth)).status, 401);
  assert.equal(await prisma.user.count({ where: { email: a.email } }), 0);

  // Plus aucune ligne orpheline : seules celles de B restent.
  const userB = await prisma.user.findUnique({ where: { email: b.email } });
  for (const model of ["activity", "activityLog", "task", "project", "discoveryAssignment"]) {
    const total = await prisma[model].count();
    const ofB = await prisma[model].count({ where: { userId: userB.id } });
    assert.equal(total, ofB, `${model} : il reste des lignes du compte supprimé`);
  }
  assert.equal(await prisma.activityCategory.count({ where: { userId: null } }), 7); // catégories système intactes
  assert.equal(await prisma.discovery.count(), 1); // catalogue partagé intact
  assert.equal((await request(app).get("/api/v1/me").set(b.auth)).status, 200);
});
