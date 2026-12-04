// Rappels : règles du plan (fonction pure) puis routes de l'API.
const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { planReminders, isQuiet } = require("../src/modules/reminders/reminderPlan");
const { zonedTimeToUtc } = require("../src/utils/days");
const { resetDatabase, prisma } = require("./helpers/db");

const TZ = "Africa/Conakry"; // UTC+0, sans heure d'été : les heures se lisent directement
const PREFS = { remindersEnabled: true, defaultReminderTime: "08:00", quietStart: "22:00", quietEnd: "07:00", maxRemindersPerDay: 3 };
const NOW = new Date("2026-11-24T10:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

let nextId = 1;
function activity(overrides = {}) {
  return {
    id: nextId++, name: "Coran", status: "active", priority: "normal", isSensitive: false,
    frequencyCount: 1, frequencyUnit: "week", reminderAfterDays: 5,
    reminderEnabled: true, reminderTime: null, reminderMessage: null, snoozedUntil: null,
    lastDoneAt: new Date("2026-11-22T09:00:00Z"), createdAt: new Date("2026-11-01T09:00:00Z"),
    ...overrides,
  };
}
const plan = (activities, prefs = PREFS, now = NOW) => planReminders({ activities, prefs, now, timezone: TZ });

// --- Fuseaux ------------------------------------------------------------------

test("heure locale → UTC : Conakry (UTC+0) et Paris (UTC+1 en hiver)", () => {
  assert.equal(zonedTimeToUtc("2026-11-25", "08:00", "Africa/Conakry").toISOString(), "2026-11-25T08:00:00.000Z");
  assert.equal(zonedTimeToUtc("2026-11-25", "08:00", "Europe/Paris").toISOString(), "2026-11-25T07:00:00.000Z");
  assert.equal(zonedTimeToUtc("2026-07-01", "08:00", "Europe/Paris").toISOString(), "2026-07-01T06:00:00.000Z");
});

test("heures silencieuses : plage qui passe minuit", () => {
  assert.equal(isQuiet("23:00", "22:00", "07:00"), true);
  assert.equal(isQuiet("06:59", "22:00", "07:00"), true);
  assert.equal(isQuiet("07:00", "22:00", "07:00"), false);
  assert.equal(isQuiet("13:00", "12:00", "14:00"), true);
});

// --- Règles du plan -----------------------------------------------------------

test("règle 1 : rappel le premier jour « à reprendre », à l'heure par défaut", () => {
  // Dernière séance le 22, seuil 5 → à reprendre le 28 (22 + 5 + 1).
  const [r] = plan([activity()]);
  assert.equal(r.at, "2026-11-28T08:00:00.000Z");
  assert.equal(r.title, "Coran");
  assert.match(r.body, /6 jours depuis ta dernière séance/);
});

test("règle 2 : une heure dans les heures silencieuses est décalée à leur fin", () => {
  const [r] = plan([activity({ reminderTime: "23:30" })]);
  assert.equal(r.at, "2026-11-28T07:00:00.000Z");
});

test("règle 3 : moment déjà passé → pas de nouveau rappel (un seul par période)", () => {
  // Dernière séance le 10 : le rappel était dû le 16, il est passé.
  assert.equal(plan([activity({ lastDoneAt: new Date("2026-11-10T09:00:00Z") })]).length, 0);
});

test("règle 4 : reporter crée un nouveau moment, après la fin du report", () => {
  const a = activity({ lastDoneAt: new Date("2026-11-10T09:00:00Z"), snoozedUntil: new Date(NOW.getTime() + DAY) });
  const [r] = plan([a]);
  assert.equal(r.at, "2026-11-26T08:00:00.000Z"); // report jusqu'au 25 à 10 h → 8 h passé → le 26
});

test("règle 5 : au plus N par jour, la priorité haute d'abord, le reste glisse au lendemain", () => {
  const prefs = { ...PREFS, maxRemindersPerDay: 2 };
  const list = [
    activity({ name: "A", priority: "low" }),
    activity({ name: "B", priority: "high" }),
    activity({ name: "C" }),
  ];
  const r = plan(list, prefs);
  assert.deepEqual(r.map((x) => [x.title, x.at.slice(0, 10)]), [
    ["B", "2026-11-28"],
    ["C", "2026-11-28"],
    ["A", "2026-11-29"],
  ]);
});

test("règle 6 : activité protégée → texte neutre sur l'écran verrouillé", () => {
  const [r] = plan([activity({ isSensitive: true, name: "Lecture du Coran" })]);
  assert.equal(r.title, "KINORA");
  assert.doesNotMatch(r.body, /Coran/);
});

test("désactivé, en pause ou rappels coupés → rien", () => {
  assert.equal(plan([activity({ reminderEnabled: false })]).length, 0);
  assert.equal(plan([activity({ status: "paused" })]).length, 0);
  assert.equal(plan([activity()], { ...PREFS, remindersEnabled: false }).length, 0);
});

test("jamais pratiquée : comptée depuis la création, message d'encouragement", () => {
  const [r] = plan([activity({ lastDoneAt: null, createdAt: new Date("2026-11-24T09:00:00Z"), reminderAfterDays: 2 })]);
  assert.equal(r.at, "2026-11-27T08:00:00.000Z");
  assert.match(r.body, /Prête à commencer/);
});

// --- API ----------------------------------------------------------------------

beforeEach(resetDatabase);
after(() => prisma.$disconnect());

async function newUser(email) {
  const res = await request(app).post("/api/v1/auth/register").send({ email, password: "motdepasse-solide", displayName: "Test" });
  return { Authorization: `Bearer ${res.body.token}` };
}

test("préférences : valeurs par défaut puis modification", async () => {
  const auth = await newUser("p@example.com");
  const get = await request(app).get("/api/v1/me/preferences").set(auth);
  assert.deepEqual(get.body.preferences, PREFS);
  const patch = await request(app).patch("/api/v1/me/preferences").set(auth).send({ quietStart: "21:00", maxRemindersPerDay: 2 });
  assert.equal(patch.body.preferences.quietStart, "21:00");
  const bad = await request(app).patch("/api/v1/me/preferences").set(auth).send({ quietEnd: "25:00" });
  assert.equal(bad.status, 400);
});

test("plan, report et historique de bout en bout", async () => {
  const auth = await newUser("r@example.com");
  const created = await request(app).post("/api/v1/activities").set(auth)
    .send({ name: "Course", type: "workout", reminderAfterDays: 2, reminderTime: "18:30" });
  const id = created.body.activity.id;
  assert.equal(created.body.activity.reminderTime, "18:30");

  const p = await request(app).get("/api/v1/reminders/plan").set(auth);
  assert.equal(p.status, 200);
  assert.equal(p.body.notifications.length, 1);
  assert.equal(p.body.notifications[0].activityId, id);
  assert.match(p.body.notifications[0].at, /T18:30:00/);

  const s = await request(app).post(`/api/v1/activities/${id}/reminder/snooze`).set(auth).send({ days: 7 });
  assert.equal(s.status, 200);
  const p2 = await request(app).get("/api/v1/reminders/plan").set(auth);
  assert.ok(new Date(p2.body.notifications[0].at) >= new Date(s.body.snoozedUntil));

  await request(app).post("/api/v1/reminders/events").set(auth).send({ activityId: id, kind: "opened" }).expect(204);
  const h = await request(app).get("/api/v1/reminders/history").set(auth);
  assert.deepEqual(h.body.events.map((e) => e.kind), ["opened", "snoozed"]);
  assert.equal(h.body.events[0].activity.name, "Course");
});

test("isolation : impossible de reporter l'activité d'un autre", async () => {
  const alice = await newUser("alice@example.com");
  const bob = await newUser("bob@example.com");
  const { body } = await request(app).post("/api/v1/activities").set(alice).send({ name: "Coran", type: "quran" });
  const res = await request(app).post(`/api/v1/activities/${body.activity.id}/reminder/snooze`).set(bob).send({ days: 1 });
  assert.equal(res.status, 404);
  const ev = await request(app).post("/api/v1/reminders/events").set(bob).send({ activityId: body.activity.id, kind: "opened" });
  assert.equal(ev.status, 404);
  assert.equal((await request(app).get("/api/v1/reminders/plan").set(bob)).body.notifications.length, 0);
});
