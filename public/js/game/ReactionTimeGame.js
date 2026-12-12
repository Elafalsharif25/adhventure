import { MiniGame } from "./MiniGame.js";
import { DifficultyEngine } from "./DifficultyEngine.js";

// Reaction-Time mini-game (FR4.1): a star appears after a short random wait,
// and the child must click, tap, or press the space bar as fast as possible.
//  - answer while the star is shown  -> HIT (response time recorded)
//  - no answer before the window ends -> OMISSION (missed response)
//  - answer before the star appears   -> COMMISSION (responding too early)
//
// The game does not touch the page directly. It talks to a `view` object,
// and the clock and timers are passed in, so the same class runs in the
// browser and in the unit tests.
export class ReactionTimeGame extends MiniGame {
  constructor({
    view,
    totalTrials = 20,
    difficultyEngine = new DifficultyEngine(),
    now = () => performance.now(),
    setTimer = (fn, ms) => setTimeout(fn, ms),
    clearTimer = (id) => clearTimeout(id),
    random = Math.random,
    onFinish = () => {},
  }) {
    super("REACTION_TIME", difficultyEngine);
    if (!view) throw new Error("ReactionTimeGame needs a view to draw on.");
    this.view = view;
    this.totalTrials = totalTrials;
    this.now = now;
    this.setTimer = setTimer;
    this.clearTimer = clearTimer;
    this.random = random;
    this.onFinish = onFinish;
    this.state = "IDLE"; // IDLE -> WAITING -> TARGET -> ... -> FINISHED
    this.targetStartTime = null;
    this.timerId = null;
  }

  // Harder levels give less time to respond and a smaller star.
  static responseWindowFor(level) {
    return 1500 - (level - 1) * 90; // level 1: 1500 ms ... level 10: 690 ms
  }

  static targetSizeFor(level) {
    return 120 - (level - 1) * 8; // level 1: 120 px ... level 10: 48 px
  }

  start() {
    this.view.updateProgress(0, this.totalTrials, this.level);
    this.nextTrial();
  }

  nextTrial() {
    if (this.trials.length >= this.totalTrials) {
      this.finish();
      return;
    }
    this.state = "WAITING";
    const wait = 800 + Math.floor(this.random() * 1200); // 0.8 to 2 s
    this.timerId = this.setTimer(() => this.showTarget(), wait);
  }

  showTarget() {
    this.state = "TARGET";
    this.view.showTarget(ReactionTimeGame.targetSizeFor(this.level), this.random(), this.random());
    this.targetStartTime = this.now(); // start timing
    this.timerId = this.setTimer(
      () => this.handleResponse(false), // no response in time
      ReactionTimeGame.responseWindowFor(this.level)
    );
  }

  // Called by the page when the child clicks, taps, or presses space.
  respond() {
    if (this.state === "WAITING") {
      this.clearTimer(this.timerId);
      this.recordResponse(null, false, "COMMISSION");
      this.view.showFeedback("early");
      this.afterTrial();
    } else if (this.state === "TARGET") {
      this.handleResponse(true);
    }
    // In IDLE or FINISHED, extra presses are ignored.
  }

  handleResponse(responded) {
    if (this.targetStartTime === null) return; // target already handled
    this.clearTimer(this.timerId);
    const responseTime = responded ? Math.round(this.now() - this.targetStartTime) : null;
    this.targetStartTime = null;
    this.view.hideTarget();
    this.recordResponse(responseTime, responded, responded ? "HIT" : "OMISSION");
    this.view.showFeedback(responded ? "hit" : "miss");
    this.afterTrial();
  }

  afterTrial() {
    this.state = "BETWEEN";
    this.view.updateProgress(this.trials.length, this.totalTrials, this.level);
    this.nextTrial();
  }

  finish() {
    this.state = "FINISHED";
    this.onFinish(this.getResult(), this.trials);
  }

  // Stops all timers, for example when the child leaves the page.
  stop() {
    this.clearTimer(this.timerId);
    this.state = "FINISHED";
  }
}
