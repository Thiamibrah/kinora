// Parcours complet des comptes, par de vraies requêtes HTTP sur la base de test.
const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const mail = require("../src/modules/mail/mail.service");
const { resetDatabase, prisma } = require("./helpers/db");

const AMINATA = { email: "Aminata@Example.com", password: "motdepasse-solide", displayName: "Aminata" };

beforeEach(async () => {
  await resetDatabase();
  mail.outbox.length = 0;
});
after(() => prisma.$disconnect());

async function register(body = AMINATA) {
  return request(app).post("/api/v1/auth/register").send(body);
}
const bearer = (token) => ({ Authorization: `Bearer ${token}` });

test("inscription : renvoie un jeton et l'utilisateur, sans le hash", async () => {
  const res = await register();
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, "aminata@example.com"); // mis en minuscules
  assert.equal(res.body.user.timezone, "Africa/Conakry");
  assert.equal(res.body.user.consentAnalytics, false);
  assert.equal(res.body.user.passwordHash, undefined);
});

test("inscription : e-mail déjà pris → 409, mot de passe trop court → 400", async () => {
  await register();
  const dup = await register({ ...AMINATA, email: "aminata@example.com" });
  assert.equal(dup.status, 409);
  assert.equal(dup.body.error.code, "EMAIL_TAKEN");

  const weak = await register({ ...AMINATA, email: "autre@example.com", password: "court" });
  assert.equal(weak.status, 400);
  assert.equal(weak.body.error.details[0].field, "password");
});

test("connexion : bon mot de passe → jeton ; mauvais ou e-mail inconnu → même erreur 401", async () => {
  await register();
  const ok = await request(app).post("/api/v1/auth/login").send({ email: "AMINATA@example.com", password: AMINATA.password });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);

  const wrong = await request(app).post("/api/v1/auth/login").send({ email: AMINATA.email, password: "mauvais-mdp-123" });
  const unknown = await request(app).post("/api/v1/auth/login").send({ email: "inconnu@example.com", password: "peu-importe-123" });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.body.error.message, unknown.body.error.message);
});

test("/me : exige un jeton valide", async () => {
  const { body } = await register();
  assert.equal((await request(app).get("/api/v1/me")).status, 401);
  assert.equal((await request(app).get("/api/v1/me").set(bearer("faux.jeton.123"))).status, 401);

  const me = await request(app).get("/api/v1/me").set(bearer(body.token));
  assert.equal(me.status, 200);
  assert.equal(me.body.user.displayName, "Aminata");
});

test("PATCH /me : modifie le profil, refuse un fuseau inconnu", async () => {
  const { body } = await register();
  const ok = await request(app).patch("/api/v1/me").set(bearer(body.token)).send({ displayName: "Ami", consentAnalytics: true });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.user.displayName, "Ami");
  assert.equal(ok.body.user.consentAnalytics, true);

  const bad = await request(app).patch("/api/v1/me").set(bearer(body.token)).send({ timezone: "Mars/Olympus" });
  assert.equal(bad.status, 400);
});

test("déconnexion partout : l'ancien jeton est refusé, un nouveau fonctionne", async () => {
  const { body } = await register();
  assert.equal((await request(app).post("/api/v1/auth/logout-all").set(bearer(body.token))).status, 204);
  assert.equal((await request(app).get("/api/v1/me").set(bearer(body.token))).status, 401);

  const again = await request(app).post("/api/v1/auth/login").send({ email: AMINATA.email, password: AMINATA.password });
  assert.equal((await request(app).get("/api/v1/me").set(bearer(again.body.token))).status, 200);
});

test("isolation : chacun ne voit que son propre compte", async () => {
  const a = await register();
  const b = await register({ email: "binta@example.com", password: "autre-mot-de-passe", displayName: "Binta" });
  const meA = await request(app).get("/api/v1/me").set(bearer(a.body.token));
  const meB = await request(app).get("/api/v1/me").set(bearer(b.body.token));
  assert.equal(meA.body.user.email, "aminata@example.com");
  assert.equal(meB.body.user.email, "binta@example.com");
});

test("mot de passe oublié : code par e-mail, nouveau mot de passe, anciens jetons invalidés", async () => {
  const { body } = await register();

  // Même réponse pour une adresse inconnue (on ne révèle pas qui a un compte).
  const unknown = await request(app).post("/api/v1/auth/password/forgot").send({ email: "inconnu@example.com" });
  const known = await request(app).post("/api/v1/auth/password/forgot").send({ email: AMINATA.email });
  assert.equal(unknown.status, 200);
  assert.deepEqual(unknown.body, known.body);
  assert.equal(mail.outbox.length, 1);

  const code = mail.outbox[0].text.match(/\d{6}/)[0];
  const wrongCode = code === "000000" ? "111111" : "000000";
  const bad = await request(app).post("/api/v1/auth/password/reset").send({ email: AMINATA.email, code: wrongCode, newPassword: "nouveau-mdp-solide" });
  assert.equal(bad.status, 400);

  const ok = await request(app).post("/api/v1/auth/password/reset").send({ email: AMINATA.email, code, newPassword: "nouveau-mdp-solide" });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);

  // Le code ne sert qu'une fois, l'ancien jeton est mort, l'ancien mot de passe aussi.
  const reuse = await request(app).post("/api/v1/auth/password/reset").send({ email: AMINATA.email, code, newPassword: "encore-un-autre-mdp" });
  assert.equal(reuse.status, 400);
  assert.equal((await request(app).get("/api/v1/me").set(bearer(body.token))).status, 401);
  const oldPw = await request(app).post("/api/v1/auth/login").send({ email: AMINATA.email, password: AMINATA.password });
  assert.equal(oldPw.status, 401);
});

test("changer de mot de passe : mot de passe actuel exigé, autres appareils déconnectés", async () => {
  const { body } = await register();
  const bad = await request(app).post("/api/v1/me/password").set(bearer(body.token))
    .send({ currentPassword: "pas-le-bon-mdp", newPassword: "nouveau-mdp-solide" });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error.details[0].field, "currentPassword");

  const ok = await request(app).post("/api/v1/me/password").set(bearer(body.token))
    .send({ currentPassword: AMINATA.password, newPassword: "nouveau-mdp-solide" });
  assert.equal(ok.status, 200);
  assert.equal((await request(app).get("/api/v1/me").set(bearer(body.token))).status, 401); // ancien jeton mort
  assert.equal((await request(app).get("/api/v1/me").set(bearer(ok.body.token))).status, 200); // nouveau jeton valable
  const login = await request(app).post("/api/v1/auth/login").send({ email: AMINATA.email, password: "nouveau-mdp-solide" });
  assert.equal(login.status, 200);
});

test("changer d'e-mail : mot de passe exigé, adresse déjà prise refusée", async () => {
  const { body } = await register();
  await register({ email: "binta@example.com", password: "autre-mot-de-passe", displayName: "Binta" });
  const taken = await request(app).post("/api/v1/me/email").set(bearer(body.token))
    .send({ email: "binta@example.com", currentPassword: AMINATA.password });
  assert.equal(taken.status, 409);
  const wrong = await request(app).post("/api/v1/me/email").set(bearer(body.token))
    .send({ email: "neuf@example.com", currentPassword: "faux-mot-de-passe" });
  assert.equal(wrong.status, 400);
  const ok = await request(app).post("/api/v1/me/email").set(bearer(body.token))
    .send({ email: "Neuf@Example.com", currentPassword: AMINATA.password });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.user.email, "neuf@example.com");
});

test("mot de passe oublié : bloqué après 5 codes faux", async () => {
  await register();
  await request(app).post("/api/v1/auth/password/forgot").send({ email: AMINATA.email });
  const code = mail.outbox[0].text.match(/\d{6}/)[0];
  const wrongCode = code === "000000" ? "111111" : "000000";
  for (let i = 0; i < 5; i++) {
    await request(app).post("/api/v1/auth/password/reset").send({ email: AMINATA.email, code: wrongCode, newPassword: "nouveau-mdp-solide" });
  }
  const res = await request(app).post("/api/v1/auth/password/reset").send({ email: AMINATA.email, code, newPassword: "nouveau-mdp-solide" });
  assert.equal(res.status, 400); // même le bon code ne passe plus
});
