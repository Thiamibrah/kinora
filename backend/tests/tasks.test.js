// Tâches et projets. ÉCRIT LE 02/12 SANS AVOIR PU ÊTRE LANCÉ (PC infecté,
// Defender coupé) : à exécuter avec `npm test` une fois le PC nettoyé.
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
  const res = await request(app)
    .post("/api/v1/auth/register")
    .send({ email: `t${n}@example.com`, password: "motdepasse-solide", displayName: `T${n}` });
  return { Authorization: `Bearer ${res.body.token}` };
}
const post = (auth, url, body) => request(app).post(`/api/v1${url}`).set(auth).send(body);
const patch = (auth, url, body) => request(app).patch(`/api/v1${url}`).set(auth).send(body);
const get = (auth, url) => request(app).get(`/api/v1${url}`).set(auth);

function dayOffset(days) {
  // Le compte de test est en Africa/Conakry (UTC+0) : jour UTC = jour local.
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

test("créer une tâche : valeurs par défaut, échéance, en retard / aujourd'hui", async () => {
  const auth = await newUser();
  const a = await post(auth, "/tasks", { title: "Renouveler le passeport" });
  assert.equal(a.status, 201);
  assert.equal(a.body.task.status, "todo");
  assert.equal(a.body.task.priority, "normal");
  assert.equal(a.body.task.dueOn, null);

  const late = await post(auth, "/tasks", { title: "Payer la facture", dueOn: dayOffset(-2) });
  assert.equal(late.body.task.overdue, true);
  const today = await post(auth, "/tasks", { title: "Appeler Kindia", dueOn: dayOffset(0) });
  assert.equal(today.body.task.dueToday, true);
  assert.equal(today.body.task.overdue, false);
});

test("dates refusées : format faux, jour inexistant", async () => {
  const auth = await newUser();
  assert.equal((await post(auth, "/tasks", { title: "x", dueOn: "02/12/2026" })).status, 400);
  assert.equal((await post(auth, "/tasks", { title: "x", dueOn: "2026-02-31" })).status, 400);
  assert.equal((await post(auth, "/tasks", { title: "x", dueOn: "2026-13-01" })).status, 400);
});

test("liste : échéance la plus proche d'abord, sans échéance à la fin", async () => {
  const auth = await newUser();
  await post(auth, "/tasks", { title: "Sans date" });
  await post(auth, "/tasks", { title: "Dans 5 jours", dueOn: dayOffset(5) });
  await post(auth, "/tasks", { title: "Demain", dueOn: dayOffset(1) });
  const res = await get(auth, "/tasks");
  assert.deepEqual(res.body.tasks.map((t) => t.title), ["Demain", "Dans 5 jours", "Sans date"]);
  const up = await get(auth, "/tasks/upcoming");
  assert.equal(up.body.tasks.length, 3);
});

test("sous-tâches : un seul niveau, suivent le projet de la tâche principale", async () => {
  const auth = await newUser();
  const proj = await post(auth, "/projects", { name: "KINORA" });
  const parent = await post(auth, "/tasks", { title: "Catalogue Discover", projectId: proj.body.project.id });
  const sub = await post(auth, "/tasks", { title: "Musique (12 fiches)", parentId: parent.body.task.id });
  assert.equal(sub.status, 201);
  assert.equal(sub.body.task.project.id, proj.body.project.id);
  assert.equal(sub.body.task.parent.id, parent.body.task.id);

  const subsub = await post(auth, "/tasks", { title: "Trop profond", parentId: sub.body.task.id });
  assert.equal(subsub.status, 400);
  assert.equal(subsub.body.error.code, "SUBTASK_DEPTH");

  // Dans la liste, seule la tâche principale apparaît, avec ses sous-tâches.
  const list = await get(auth, "/tasks");
  assert.equal(list.body.tasks.length, 1);
  assert.equal(list.body.tasks[0].subtaskCount, 1);
});

test("terminer : la tâche principale termine ses sous-tâches ; rouvrir efface la date", async () => {
  const auth = await newUser();
  const parent = await post(auth, "/tasks", { title: "Déménager" });
  const id = parent.body.task.id;
  const s1 = await post(auth, "/tasks", { title: "Cartons", parentId: id });
  await post(auth, "/tasks", { title: "Camion", parentId: id });

  // Terminer une sous-tâche ne termine pas la tâche principale.
  await patch(auth, `/tasks/${s1.body.task.id}`, { status: "done" });
  let p = await get(auth, `/tasks/${id}`);
  assert.equal(p.body.task.status, "todo");
  assert.equal(p.body.task.subtaskDone, 1);

  const done = await patch(auth, `/tasks/${id}`, { status: "done" });
  assert.ok(done.body.task.completedAt);
  assert.equal(done.body.task.subtaskDone, 2);
  assert.equal((await get(auth, "/tasks")).body.tasks.length, 0);
  assert.equal((await get(auth, "/tasks?status=done")).body.tasks.length, 1);

  const reopened = await patch(auth, `/tasks/${id}`, { status: "todo" });
  assert.equal(reopened.body.task.completedAt, null);
});

test("projets : nom unique, filtre, suppression sans perdre les tâches", async () => {
  const auth = await newUser();
  const proj = await post(auth, "/projects", { name: "Stage" });
  assert.equal((await post(auth, "/projects", { name: "Stage" })).status, 409);
  const t = await post(auth, "/tasks", { title: "Rapport", projectId: proj.body.project.id });
  await post(auth, "/tasks", { title: "Courses" });

  const filtered = await get(auth, `/tasks?projectId=${proj.body.project.id}`);
  assert.deepEqual(filtered.body.tasks.map((x) => x.title), ["Rapport"]);
  assert.equal((await get(auth, "/projects")).body.projects[0].openTasks, 1);

  await request(app).delete(`/api/v1/projects/${proj.body.project.id}`).set(auth).expect(204);
  const kept = await get(auth, `/tasks/${t.body.task.id}`);
  assert.equal(kept.status, 200);
  assert.equal(kept.body.task.project, null);
});

test("supprimer une tâche supprime ses sous-tâches", async () => {
  const auth = await newUser();
  const parent = await post(auth, "/tasks", { title: "Voyage" });
  const sub = await post(auth, "/tasks", { title: "Billets", parentId: parent.body.task.id });
  await request(app).delete(`/api/v1/tasks/${parent.body.task.id}`).set(auth).expect(204);
  assert.equal((await get(auth, `/tasks/${sub.body.task.id}`)).status, 404);
});

test("isolation : tâches et projets d'un autre utilisateur invisibles et intouchables", async () => {
  const alice = await newUser();
  const bob = await newUser();
  const proj = await post(alice, "/projects", { name: "Privé" });
  const task = await post(alice, "/tasks", { title: "Secret", projectId: proj.body.project.id });
  const id = task.body.task.id;

  assert.equal((await get(bob, `/tasks/${id}`)).status, 404);
  assert.equal((await patch(bob, `/tasks/${id}`, { status: "done" })).status, 404);
  assert.equal((await request(app).delete(`/api/v1/tasks/${id}`).set(bob)).status, 404);
  assert.equal((await post(bob, "/tasks", { title: "x", parentId: id })).status, 400);
  assert.equal((await post(bob, "/tasks", { title: "x", projectId: proj.body.project.id })).status, 400);
  assert.equal((await get(bob, "/tasks")).body.tasks.length, 0);
  assert.equal((await get(bob, "/projects")).body.projects.length, 0);
});
