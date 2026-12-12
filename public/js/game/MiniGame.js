import { DifficultyEngine } from "./DifficultyEngine.js";
import { calculateMetrics } from "./metrics.js";

// Abstract parent of the three mini-games. Each mini-game records its
// trials the same way, so recording and scoring live here (FR5.1-FR5.3, FR6.3).
export class MiniGame {
  constructor(gameType, difficultyEngine = new DifficultyEngine()) {
    if (new.target === MiniGame) {
      throw new TypeError("MiniGame is abstract; create a specific mini-game instead.");
    }
    this.gameType = gameType;
    this.difficultyEngine = difficultyEngine;
    this.level = difficultyEngine.minLevel;
    this.trials = [];
  }

  // Saves one trial and lets the difficulty engine choose the next level.
  recordResponse(responseTime, isCorrect, responseType) {
    const trial = {
      trialNo: this.trials.length + 1,
      responseTime,                // milliseconds, null if missed
      isCorrect,
      responseType,                // HIT, OMISSION or COMMISSION
      difficultyLevel: this.level, // level used in this trial (FR6.3)
    };
    this.trials.push(trial);
    this.level = this.difficultyEngine.adjustLevel(this.level, this.trials);
    return trial;
  }

  getResult() {
    return calculateMetrics(this.gameType, this.trials, this.level);
  }

  // Each mini-game must define how a round is played.
  start() {
    throw new Error("start() must be implemented by the mini-game.");
  }
}
