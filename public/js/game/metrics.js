// Turns the list of trials of one mini-game into the performance
// metrics saved in MiniGameResult (class diagram, Figure 6).
export function calculateMetrics(gameType, trials, finalLevel) {
  if (!Array.isArray(trials) || trials.length === 0) {
    throw new Error("Cannot calculate metrics: the mini-game has no trials.");
  }

  // Only answered trials have a response time.
  const times = trials
    .filter((t) => t.responseType === "HIT")
    .map((t) => t.responseTime);

  const mean = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
  const sd = times.length
    ? Math.sqrt(times.reduce((s, t) => s + (t - mean) ** 2, 0) / times.length)
    : 0;

  return {
    gameType,
    totalTrials: trials.length,
    accuracy: round(trials.filter((t) => t.isCorrect).length / trials.length, 2),
    meanResponseTime: Math.round(mean),   // milliseconds
    rtVariability: Math.round(sd),        // standard deviation in ms
    omissionErrors: trials.filter((t) => t.responseType === "OMISSION").length,
    commissionErrors: trials.filter((t) => t.responseType === "COMMISSION").length,
    finalLevel,
  };
}

function round(value, digits) {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}
