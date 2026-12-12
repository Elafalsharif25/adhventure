import { test } from "node:test";
import assert from "node:assert/strict";
import { validateChild } from "../../public/js/shared/validation.js";

test("UT20: a valid name and age pass (English and Arabic names)", () => {
  assert.deepEqual(validateChild({ name: "Sara", age: 8 }), {});
  assert.deepEqual(validateChild({ name: "سارة", age: "12" }), {});
});

test("UT21: ages outside 6 to 12 are rejected", () => {
  assert.match(validateChild({ name: "Omar", age: 5 }).age, /6 to 12/);
  assert.match(validateChild({ name: "Omar", age: 13 }).age, /6 to 12/);
});

test("UT22: an age that is not a whole number is rejected", () => {
  assert.match(validateChild({ name: "Omar", age: "abc" }).age, /whole number/);
  assert.match(validateChild({ name: "Omar", age: 7.5 }).age, /whole number/);
});

test("UT23: an empty or invalid name is rejected", () => {
  assert.match(validateChild({ name: "   ", age: 8 }).name, /enter/);
  assert.match(validateChild({ name: "<script>", age: 8 }).name, /letters/);
  assert.match(validateChild({ name: "Sara1", age: 8 }).name, /letters/);
});

test("UT24: a missing age is reported", () => {
  assert.match(validateChild({ name: "Sara" }).age, /enter/);
});
