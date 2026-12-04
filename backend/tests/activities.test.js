// Activités : création, types, séances, « à reprendre », pellicule, isolation.
const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { attentionThreshold, rhythmStrip } = require("../src/modules/activities/activities.service");
const { resetDatabase, prisma } = require("./helpers/db");

beforeEach(resetDatabase);
after(() => prisma.$disconnect());

const DAY = 24 * 60 * 60 * 1000;
let n = 0;
async function newUser() {
  n += 1;
  const res = await request(app)
    .post("/api/v1/auth/register")
    .send({ email: `u${n}@example.com`, password: "motdepasse-solide", displayName: `U${n}` });
  return { Authorization: `Bearer ${res.body.token}` };
}
const create = (auth, body) => request(app).post("/api/v1/activities").set(auth).send(body);
const log = (auth, id, body) => request(app).post(`/api/v1/activities/${id}/logs`).set(auth).send(body);

// --- Règles pures (sans base) ------------------------------------------------

test("seuil « à reprendre » : délai fixé, sinon déduit du rythme", () => {
  assert.equal(attentionThreshold({ reminderAfterDays: 5, frequencyCount: 1, frequencyUnit: "day" }), 5);
  assert.equal(attentionThreshold({ reminderAfterDays: null, frequencyCount: 1, frequencyUnit: "day" }), 1);
  assert.equal(attentionThreshold({ reminderAfterDays: null, frequencyCount: 3, frequencyUnit: "week" }), 3);
  assert.equal(attentionThreshold({ reminderAfterDays: null, frequencyCount: 1, frequencyUnit: "week" }), 7);
});

test("pellicule : jours locaux du fuseau, aujourd'hui en dernier", () => {
  const now = new Date("2026-11-24T10:00:00Z");
  // 23 h 30 à Conakry (UTC+0) la veille, et une séance il y a 3 jours.
  const logs = [{ doneAt: new Date("2026-11-23T23:30:00Z") }, { doneAt: new Date(now - 3 * DAY) }];
  const strip = rhythmStrip(logs, now, "Africa/Conakry");
  assert.equal(strip.length, 30);
  assert.deepEqual(strip.slice(-4), [true, false, true, false]);
  // À Tokyo (UTC+9), 23 h 30 UTC le 23 = 8 h 30 le 24 : c'est « aujourd'hui ».
  assert.equal(rhythmStrip(logs, now, "Asia/Tokyo").at(-1), true);
});

// --- API --------------------------------------------------------------------

test("types et catégories : le registre et les catégories système sont publiés", async () => {
  const auth = await newUser();
  const types = await request(app).get("/api/v1/activity-types").set(auth);
  const quran = types.body.types.find((t) => t.key === "quran");
  assert.equal(quran.sensitive, true);
  assert.equal(quran.fields[0].key, "pages");

  const cats = await request(app).get("/api/v1/activity-categories").set(auth);
  assert.equal(cats.body.categories.length, 7);
  const mine = await request(app).post("/api/v1/activity-categories").set(auth).send({ name: "Famille" });
  assert.equal(mine.status, 201);
  const dup = await request(app).post("/api/v1/activity-categories").set(auth).send({ name: "Lecture" });
  assert.equal(dup.status, 409);
});

test("créer une activité Coran : sensible par défaut, jamais pratiquée", async () => {
  const auth = await newUser();
  const res = await create(auth, { name: "Lecture du Coran", type: "quran", frequencyCount: 1, frequencyUnit: "day", reminderAfterDays: 5 });
  assert.equal(res.status, 201);
  const a = res.body.activity;
  assert.equal(a.isSensitive, true);
  assert.equal(a.typeLabel, "Lecture du Coran");
  assert.equal(a.daysSinceLast, null);
  assert.equal(a.needsAttention, false); // créée aujourd'hui
  assert.equal(a.strip.filter(Boolean).length, 0);

  const sport = await create(auth, { name: "Course", type: "workout" });
  assert.equal(sport.body.activity.isSensitive, false);
});

test("séance : données validées par le type, lastDoneAt et pellicule mis à jour", async () => {
  const auth = await newUser();
  const { body } = await create(auth, { name: "Coran", type: "quran" });
  const id = body.activity.id;

  const bad = await log(auth, id, { data: { pages: 0 } });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error.details[0].field, "data.pages");

  const ok = await log(auth, id, { data: { pages: 4, surah: 18, inconnu: "retiré" } });
  assert.equal(ok.status, 201);
  assert.deepEqual(ok.body.log.data, { pages: 4, surah: 18 });

  const detail = await request(app).get(`/api/v1/activities/${id}`).set(auth);
  assert.equal(detail.body.activity.daysSinceLast, 0);
  assert.equal(detail.body.activity.strip.at(-1), true);
  assert.deepEqual(detail.body.activity.summary[0], { label: "Pages (30 j)", value: "4" });
  assert.equal(detail.body.activity.logs.length, 1);
});

test("« à reprendre » : dernière séance au-delà du délai → signalée sur l'Accueil", async () => {
  const auth = await newUser();
  const { body } = await create(auth, { name: "Coran", type: "quran", reminderAfterDays: 5, priority: "high" });
  const id = body.activity.id;
  await log(auth, id, { doneAt: new Date(Date.now() - 6 * DAY).toISOString(), data: { pages: 2 } });

  const home = await request(app).get("/api/v1/home").set(auth);
  assert.equal(home.status, 200);
  assert.equal(home.body.summary.attentionCount, 1);
  assert.equal(home.body.attention[0].daysSinceLast, 6);
  assert.equal(home.body.recent[0].activity.name, "Coran");
  assert.equal(home.body.week.length, 7);
  assert.equal(home.body.summary.regularity, 0); // 1 activité, à reprendre

  // Une séance aujourd'hui → plus à reprendre.
  await log(auth, id, { data: { pages: 3 } });
  const after2 = await request(app).get("/api/v1/home").set(auth);
  assert.equal(after2.body.attention.length, 0);
});

test("séance passée volontairement : pas de données, ne compte pas comme faite", async () => {
  const auth = await newUser();
  const { body } = await create(auth, { name: "Course", type: "workout" });
  const res = await log(auth, body.activity.id, { status: "skipped", data: { durationMin: 30 } });
  assert.equal(res.status, 201);
  assert.deepEqual(res.body.log.data, {});
  const detail = await request(app).get(`/api/v1/activities/${body.activity.id}`).set(auth);
  assert.equal(detail.body.activity.lastDoneAt, null);
});

test("supprimer une séance recalcule la dernière date", async () => {
  const auth = await newUser();
  const { body } = await create(auth, { name: "Course", type: "workout" });
  const id = body.activity.id;
  const old = await log(auth, id, { doneAt: new Date(Date.now() - 2 * DAY).toISOString(), data: { kind: "course", durationMin: 30 } });
  const today = await log(auth, id, { data: { kind: "marche", durationMin: 20 } });
  await request(app).delete(`/api/v1/activities/${id}/logs/${today.body.log.id}`).set(auth).expect(204);
  const detail = await request(app).get(`/api/v1/activities/${id}`).set(auth);
  assert.equal(detail.body.activity.lastDoneAt, old.body.log.doneAt);
  assert.equal(detail.body.activity.daysSinceLast, 2);
});

test("dates refusées : dans le futur ou à plus d'un an", async () => {
  const auth = await newUser();
  const { body } = await create(auth, { name: "Divers" });
  const future = await log(auth, body.activity.id, { doneAt: new Date(Date.now() + DAY).toISOString() });
  const tooOld = await log(auth, body.activity.id, { doneAt: new Date(Date.now() - 400 * DAY).toISOString() });
  assert.equal(future.status, 400);
  assert.equal(tooOld.status, 400);
});

test("modifier : pause, archivage ; type verrouillé après une séance", async () => {
  const auth = await newUser();
  const { body } = await create(auth, { name: "Lecture", type: "reading" });
  const id = body.activity.id;

  const changeType = await request(app).patch(`/api/v1/activities/${id}`).set(auth).send({ type: "learning" });
  assert.equal(changeType.status, 200); // aucune séance : autorisé
  await log(auth, id, { data: { topic: "Anglais", durationMin: 15 } });
  const locked = await request(app).patch(`/api/v1/activities/${id}`).set(auth).send({ type: "reading" });
  assert.equal(locked.status, 409);

  await request(app).patch(`/api/v1/activities/${id}`).set(auth).send({ status: "archived" }).expect(200);
  const list = await request(app).get("/api/v1/activities").set(auth);
  assert.equal(list.body.activities.length, 0); // archivées masquées par défaut
  const archived = await request(app).get("/api/v1/activities?status=archived").set(auth);
  assert.equal(archived.body.activities.length, 1);
  assert.equal((await log(auth, id, { data: { topic: "x", durationMin: 5 } })).status, 409);
});

test("isolation : impossible de voir, modifier ou remplir l'activité d'un autre", async () => {
  const alice = await newUser();
  const bob = await newUser();
  const { body } = await create(alice, { name: "Coran", type: "quran" });
  const id = body.activity.id;

  assert.equal((await request(app).get(`/api/v1/activities/${id}`).set(bob)).status, 404);
  assert.equal((await request(app).patch(`/api/v1/activities/${id}`).set(bob).send({ name: "x" })).status, 404);
  assert.equal((await log(bob, id, { data: { pages: 1 } })).status, 404);
  assert.equal((await request(app).delete(`/api/v1/activities/${id}`).set(bob)).status, 404);
  assert.equal((await request(app).get("/api/v1/activities").set(bob)).body.activities.length, 0);

  // La catégorie personnelle d'Alice n'est pas utilisable par Bob.
  const cat = await request(app).post("/api/v1/activity-categories").set(alice).send({ name: "Famille" });
  const bobCreate = await create(bob, { name: "Appel", categoryId: cat.body.category.id });
  assert.equal(bobCreate.status, 400);
});

test("sans jeton : 401 sur toutes les routes d'activités", async () => {
  assert.equal((await request(app).get("/api/v1/activities")).status, 401);
  assert.equal((await request(app).get("/api/v1/home")).status, 401);
});
