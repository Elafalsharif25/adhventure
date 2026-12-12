import { test } from "node:test";
import assert from "node:assert/strict";
import { ReactionTimeGame } from "../../public/js/game/ReactionTimeGame.js";
import { MiniGame } from "../../public/js/game/MiniGame.js";

// A fake clock: timers only run when the test moves time forward,
// so every test is exact and fast.
function fakeClock() {
  let time = 0;
  let timers = [];
  let nextId = 1;
  return {
    now: () => time,
    setTimer: (fn, ms) => {
      const id = nextId++;
      timers.push({ id, at: time + ms, fn });
      return id;
    },
    clearTimer: (id) => { timers = timers.filter((t) => t.id !== id); },
    advance(ms) {
      const end = time + ms;
      for (;;) {
        timers.sort((a, b) => a.at - b.at);
        const t = timers[0];
        if (!t || t.at > end) break;
        timers.shift();
        time = t.at;
        t.fn();
      }
      time = end;
    },
  };
}

// A view that only remembers what the game asked it to do.
function fakeView() {
  return {
    targetVisible: false,
    feedback: [],
    showTarget() { this.targetVisible = true; },
    hideTarget() { this.targetVisible = false; },
    showFeedback(kind) { this.feedback.push(kind); },
    updateProgress() {},
  };
}

function newGame(options = {}) {
  const clock = fakeClock();
  const view = fakeView();
  let finished = null;
  const game = new ReactionTimeGame({
    view, totalTrials: 3, random: () => 0, // random() = 0 -> every wait is 800 ms
    now: clock.now, setTimer: clock.setTimer, clearTimer: clock.clearTimer,
    onFinish: (result, trials) => { finished = { result, trials }; },
    ...options,
  });
  return { game, clock, view, finished: () => finished };
}

test("UT01: a response after the star appears is a HIT with its time in ms", () => {
  const { game, clock, view } = newGame();
  game.start();
  clock.advance(800);            // star appears
  assert.equal(view.targetVisible, true);
  clock.advance(345);            // child answers 345 ms later
  game.respond();
  assert.deepEqual(game.trials[0], {
    trialNo: 1, responseTime: 345, isCorrect: true, responseType: "HIT", difficultyLevel: 1,
  });
});

test("UT02: no response within 1500 ms is recorded as an OMISSION", () => {
  const { game, clock, view } = newGame();
  game.start();
  clock.advance(800 + 1500);
  assert.equal(game.trials[0].responseType, "OMISSION");
  assert.equal(game.trials[0].responseTime, null);
  assert.equal(game.trials[0].isCorrect, false);
  assert.equal(view.targetVisible, false);
});

test("UT03: pressing before the star appears is a COMMISSION", () => {
  const { game, clock } = newGame();
  game.start();
  clock.advance(300);            // star has not appeared yet
  game.respond();
  assert.equal(game.trials[0].responseType, "COMMISSION");
  assert.equal(game.trials[0].isCorrect, false);
});

test("UT04: the same star cannot be recorded twice", () => {
  const { game, clock } = newGame();
  game.start();
  clock.advance(800 + 200);
  game.respond();
  game.respond();                // second press goes to the next waiting period
  assert.equal(game.trials.filter((t) => t.responseType === "HIT").length, 1);
});

test("UT05: the game ends after the planned number of stars and returns the result", () => {
  const { game, clock, finished } = newGame();
  game.start();
  for (let i = 0; i < 3; i++) {
    clock.advance(800 + 400);
    game.respond();
  }
  assert.equal(game.state, "FINISHED");
  assert.equal(finished().trials.length, 3);
  assert.equal(finished().result.meanResponseTime, 400);
});

test("UT06: harder levels give less time and a smaller star", () => {
  assert.equal(ReactionTimeGame.responseWindowFor(1), 1500);
  assert.equal(ReactionTimeGame.responseWindowFor(10), 690);
  assert.ok(ReactionTimeGame.targetSizeFor(10) < ReactionTimeGame.targetSizeFor(1));
});

test("UT07: the level rises when the child catches every star", () => {
  const { game, clock } = newGame({ totalTrials: 12 });
  game.start();
  for (let i = 0; i < 11; i++) {
    clock.advance(800 + 300);
    game.respond();
  }
  assert.ok(game.level > 1);
});

test("UT08: MiniGame is abstract and cannot be created directly", () => {
  assert.throws(() => new MiniGame("X"), TypeError);
});

test("UT09: ReactionTimeGame refuses to start without a view", () => {
  assert.throws(() => new ReactionTimeGame({}), /needs a view/);
});
