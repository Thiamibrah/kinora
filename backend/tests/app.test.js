// Tests du socle : santé de l'API, 404, JSON invalide, validation Zod.
const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const express = require("express");
const { z } = require("zod");
const app = require("../src/app");
const prisma = require("../src/config/prisma");
const validate = require("../src/middlewares/validate");
const errorHandler = require("../src/middlewares/errorHandler");

after(() => prisma.$disconnect());

test("GET /api/v1/health répond ok quand la base est joignable", async () => {
  const res = await request(app).get("/api/v1/health");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: "ok", database: "ok", version: "0.1.0" });
});

test("une route inconnue renvoie 404 au format d'erreur commun", async () => {
  const res = await request(app).get("/api/v1/inexistante");
  assert.equal(res.status, 404);
  assert.equal(res.body.error.code, "ROUTE_NOT_FOUND");
});

test("un JSON mal formé renvoie 400 INVALID_JSON", async () => {
  const res = await request(app)
    .post("/api/v1/health")
    .set("Content-Type", "application/json")
    .send("{ pas du json");
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "INVALID_JSON");
});

test("validate() refuse des données invalides et liste les champs", async () => {
  const mini = express();
  mini.use(express.json());
  mini.post("/t", validate({ body: z.object({ pages: z.number().int().min(1) }) }), (req, res) =>
    res.json(req.valid.body)
  );
  mini.use(errorHandler);

  const bad = await request(mini).post("/t").send({ pages: 0 });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error.code, "VALIDATION_ERROR");
  assert.equal(bad.body.error.details[0].field, "pages");

  const good = await request(mini).post("/t").send({ pages: 4, extra: "ignoré" });
  assert.equal(good.status, 200);
  assert.deepEqual(good.body, { pages: 4 }); // les champs inconnus sont retirés
});
