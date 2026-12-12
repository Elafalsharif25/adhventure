// DifficultyEngine keeps the child's recent success rate inside the
// target range (70% to 80%) by moving the level up or down (FR6.1, FR6.2).
// It runs in the browser, so gameplay is never delayed by the network (NFR2.3).
export class DifficultyEngine {
  constructor({ targetMin = 0.7, targetMax = 0.8, windowSize = 10, minLevel = 1, maxLevel = 10 } = {}) {
    this.targetMin = targetMin;   // lower limit of the target range
    this.targetMax = targetMax;   // upper limit of the target range
    this.windowSize = windowSize; // number of recent trials checked
    this.minLevel = minLevel;
    this.maxLevel = maxLevel;
  }

  // Share of correct answers in the last `windowSize` trials.
  getSuccessRate(trials) {
    const recent = trials.slice(-this.windowSize);
    if (recent.length === 0) return 0;
    const correct = recent.filter((t) => t.isCorrect).length;
    return correct / recent.length;
  }

  // Returns the level to use for the next trial.
  adjustLevel(level, trials) {
    if (trials.length < this.windowSize) {
      return level; // not enough trials yet
    }
    const rate = this.getSuccessRate(trials);
    if (rate > this.targetMax) {
      return Math.min(level + 1, this.maxLevel); // FR6.1
    }
    if (rate < this.targetMin) {
      return Math.max(level - 1, this.minLevel); // FR6.2
    }
    return level; // inside the target range
  }
}
