// Integration tests: the Express routes together with the store,
// using a temporary data file so the real data is never touched.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { JsonStore } from "../../src/store.js";

let app;
let store;
beforeEach(() => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "adhv-")), "db.json");
  store = new JsonStore(file);
  app = createApp(store);
});

const sampleResult = {
  result: { gameType: "REACTION_TIME", accuracy: 1, meanResponseTime: 400, rtVariability: 0,
    omissionErrors: 0, commissionErrors: 0, finalLevel: 1, totalTrials: 1 },
  trials: [{ trialNo: 1, responseTime: 400, isCorrect: true, responseType: "HIT", difficultyLevel: 1 }],
};

test("IT01: a valid child profile is saved (201)", async () => {
  const res = await request(app).post("/api/children").send({ name: " Sara ", age: 8 });
  assert.equal(res.status, 201);
  assert.equal(res.body.name, "Sara");
  assert.equal(store.listChildren().length, 1);
});

test("IT02: an invalid age is rejected by the server and not saved (400)", async () => {
  const res = await request(app).post("/api/children").send({ name: "Sara", age: 15 });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.age);
  assert.equal(store.listChildren().length, 0);
});

test("IT03: a broken JSON body returns a clear 400 error", async () => {
  const res = await request(app).post("/api/children")
    .set("Content-Type", "application/json").send("{name: Sara");
  assert.equal(res.status, 400);
  assert.match(res.body.error, /not valid JSON/);
});

test("IT04: a session cannot start without a child profile", async () => {
  const res = await request(app).post("/api/sessions").send({ childId: "unknown" });
  assert.equal(res.status, 400);
});

test("IT05: a mini-game result is saved and the session is completed", async () => {
  const child = (await request(app).post("/api/children").send({ name: "Sara", age: 8 })).body;
  const session = (await request(app).post("/api/sessions").send({ childId: child.childId })).body;
  assert.equal(session.status, "IN_PROGRESS");

  const res = await request(app).post(`/api/sessions/${session.sessionId}/results`).send(sampleResult);
  assert.equal(res.status, 201);
  assert.equal(res.body.status, "COMPLETED");

  const list = (await request(app).get(`/api/children/${child.childId}/sessions`)).body;
  assert.equal(list.sessions[0].results[0].meanResponseTime, 400);
});

test("IT06: an invalid result is rejected (400)", async () => {
  const child = (await request(app).post("/api/children").send({ name: "Sara", age: 8 })).body;
  const session = (await request(app).post("/api/sessions").send({ childId: child.childId })).body;
  const res = await request(app).post(`/api/sessions/${session.sessionId}/results`)
    .send({ result: { gameType: "CHESS" }, trials: [] });
  assert.equal(res.status, 400);
});

test("IT07: deleting a child also deletes the child's sessions (FR2.4)", async () => {
  const child = (await request(app).post("/api/children").send({ name: "Sara", age: 8 })).body;
  await request(app).post("/api/sessions").send({ childId: child.childId });
  const res = await request(app).delete(`/api/children/${child.childId}`);
  assert.equal(res.status, 204);
  assert.equal(store.sessionsOf(child.childId).length, 0);
});
