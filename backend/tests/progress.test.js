// Progrès : comptes de la période, comparaison, série par jour, à reprendre, isolation.
const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { resetDatabase, prisma } = require("./helpers/db");

beforeEach(resetDatabase);
after(() => prisma.$disconnect());

const DAY = 24 * 60 * 60 * 1000;
const ago = (d) => new Date(Date.now() - d * DAY).toISOString();
let n = 0;
async function newUser() {
  n += 1;
  const r = await request(app).post("/api/v1/auth/register").send({ email: `p${n}@example.com`, password: "motdepasse-solide", displayName: "P" });
  return { Authorization: `Bearer ${r.body.token}` };
}
const post = (auth, url, body) => request(app).post(`/api/v1${url}`).set(auth).send(body);

test("semaine : séances, comparaison, jours actifs, série et classement", async () => {
  const auth = await newUser();
  const lecture = (await post(auth, "/activities", { name: "Lecture", type: "reading" })).body.activity.id;
  const sport = (await post(auth, "/activities", { name: "Course", type: "workout" })).body.activity.id;
  const r = { bookTitle: "L'Enfant noir", pagesRead: 10 };
  const w = { kind: "course", durationMin: 30 };
  await post(auth, `/activities/${lecture}/logs`, { data: r });
  await post(auth, `/activities/${lecture}/logs`, { doneAt: ago(1), data: r });
  await post(auth, `/activities/${sport}/logs`, { doneAt: ago(1), data: w });
  await post(auth, `/activities/${sport}/logs`, { doneAt: ago(9), data: w }); // semaine précédente
  await post(auth, `/activities/${sport}/logs`, { status: "skipped" }); // ne compte pas

  const res = await request(app).get("/api/v1/progress?period=week").set(auth);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.sessions, { count: 3, previous: 1 });
  assert.equal(res.body.activeDays, 2);
  assert.equal(res.body.series.length, 7);
  assert.equal(res.body.series.at(-1).count, 1); // aujourd'hui
  assert.equal(res.body.series.at(-2).count, 2); // hier
  assert.deepEqual(res.body.topActivities.map((a) => [a.name, a.count]), [["Lecture", 2], ["Course", 1]]);
});

test("mois : 30 jours, la séance d'il y a 9 jours compte", async () => {
  const auth = await newUser();
  const id = (await post(auth, "/activities", { name: "Course", type: "workout" })).body.activity.id;
  await post(auth, `/activities/${id}/logs`, { doneAt: ago(9), data: { kind: "marche", durationMin: 20 } });
  const res = await request(app).get("/api/v1/progress?period=month").set(auth);
  assert.equal(res.body.series.length, 30);
  assert.equal(res.body.sessions.count, 1);
});

test("à reprendre et tâches terminées", async () => {
  const auth = await newUser();
  const id = (await post(auth, "/activities", { name: "Coran", type: "quran", reminderAfterDays: 2 })).body.activity.id;
  await post(auth, `/activities/${id}/logs`, { doneAt: ago(5), data: { pages: 3 } });
  const paused = (await post(auth, "/activities", { name: "Guitare" })).body.activity.id;
  await request(app).patch(`/api/v1/activities/${paused}`).set(auth).send({ status: "paused" });
  const t = (await post(auth, "/tasks", { title: "Passeport" })).body.task.id;
  await request(app).patch(`/api/v1/tasks/${t}`).set(auth).send({ status: "done" });

  const res = await request(app).get("/api/v1/progress").set(auth);
  assert.deepEqual(res.body.toResume.map((a) => a.name).sort(), ["Coran", "Guitare"]);
  assert.equal(res.body.tasks.done, 1);
});

test("isolation : les statistiques ne mélangent jamais deux comptes ; sans jeton → 401", async () => {
  const a = await newUser();
  const b = await newUser();
  const id = (await post(a, "/activities", { name: "Lecture" })).body.activity.id;
  await post(a, `/activities/${id}/logs`, { data: {} });
  assert.equal((await request(app).get("/api/v1/progress").set(b)).body.sessions.count, 0);
  assert.equal((await request(app).get("/api/v1/progress")).status, 401);
  assert.equal((await request(app).get("/api/v1/progress?period=year").set(a)).status, 400);
});
