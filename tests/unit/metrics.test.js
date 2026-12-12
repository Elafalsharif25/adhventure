import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateMetrics } from "../../public/js/game/metrics.js";

const t = (responseTime, responseType) => ({
  responseTime, responseType, isCorrect: responseType === "HIT",
});

test("UT16: metrics are calculated from the trials", () => {
  const trials = [t(300, "HIT"), t(500, "HIT"), t(400, "HIT"), t(null, "OMISSION")];
  const r = calculateMetrics("REACTION_TIME", trials, 2);
  assert.equal(r.accuracy, 0.75);
  assert.equal(r.meanResponseTime, 400);
  assert.equal(r.rtVariability, 82); // population SD of 300, 500, 400
  assert.equal(r.finalLevel, 2);
});

test("UT17: omission and commission errors are counted separately", () => {
  const trials = [t(350, "HIT"), t(null, "OMISSION"), t(null, "OMISSION"), t(null, "COMMISSION")];
  const r = calculateMetrics("REACTION_TIME", trials, 1);
  assert.equal(r.omissionErrors, 2);
  assert.equal(r.commissionErrors, 1);
  assert.equal(r.meanResponseTime, 350); // missed trials are not in the average
});

test("UT18: a game with no correct answers does not divide by zero", () => {
  const r = calculateMetrics("REACTION_TIME", [t(null, "OMISSION")], 1);
  assert.equal(r.meanResponseTime, 0);
  assert.equal(r.accuracy, 0);
});

test("UT19: a game with no trials raises an error", () => {
  assert.throws(() => calculateMetrics("REACTION_TIME", [], 1), /no trials/);
});
