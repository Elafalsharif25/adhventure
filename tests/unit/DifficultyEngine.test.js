import { test } from "node:test";
import assert from "node:assert/strict";
import { DifficultyEngine } from "../../public/js/game/DifficultyEngine.js";

// Builds `total` trials of which `correct` are correct.
const trials = (correct, total) =>
  Array.from({ length: total }, (_, i) => ({ isCorrect: i < correct }));

const engine = new DifficultyEngine();

test("UT10: success rate above 80% raises the level by one", () => {
  assert.equal(engine.adjustLevel(3, trials(9, 10)), 4); // 90%
});

test("UT11: success rate below 70% lowers the level by one", () => {
  assert.equal(engine.adjustLevel(3, trials(5, 10)), 2); // 50%
});

test("UT12: success rate between 70% and 80% keeps the level", () => {
  assert.equal(engine.adjustLevel(3, trials(7, 10)), 3); // 70%
  assert.equal(engine.adjustLevel(3, trials(8, 10)), 3); // 80%
});

test("UT13: fewer than 10 trials keeps the level", () => {
  assert.equal(engine.adjustLevel(3, trials(9, 9)), 3);
});

test("UT14: the level stays between 1 and 10", () => {
  assert.equal(engine.adjustLevel(10, trials(10, 10)), 10);
  assert.equal(engine.adjustLevel(1, trials(0, 10)), 1);
});

test("UT15: only the last 10 trials are used for the success rate", () => {
  // 10 old wrong answers followed by 10 correct answers -> 100%
  const list = [...trials(0, 10), ...trials(10, 10)];
  assert.equal(engine.getSuccessRate(list), 1);
});
