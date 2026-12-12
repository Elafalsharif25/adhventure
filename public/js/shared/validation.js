// Input rules shared by the page and the server, so a child profile is
// checked twice: once before sending and again before saving (FR2.1, FR2.2).
export const MIN_AGE = 6;
export const MAX_AGE = 12;

// Returns an object of error messages; an empty object means the input is valid.
export function validateChild(input) {
  const errors = {};
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const age = Number(input?.age);

  if (name.length === 0) {
    errors.name = "Please enter the child's name.";
  } else if (!/^[\p{L} ]{2,30}$/u.test(name)) {
    errors.name = "The name must be 2 to 30 letters (Arabic or English).";
  }

  if (input?.age === undefined || input?.age === null || String(input.age).trim() === "") {
    errors.age = "Please enter the child's age.";
  } else if (!Number.isInteger(age)) {
    errors.age = "The age must be a whole number.";
  } else if (age < MIN_AGE || age > MAX_AGE) {
    errors.age = `ADHVENTURE is designed for children aged ${MIN_AGE} to ${MAX_AGE}.`;
  }

  return errors;
}

// Checks a mini-game result before the server saves it.
export function validateResult(body) {
  const errors = [];
  const result = body?.result;
  const trials = body?.trials;
  if (!result || typeof result !== "object") errors.push("result is missing");
  if (!Array.isArray(trials) || trials.length === 0) errors.push("trials must be a non-empty list");
  if (result && !["REACTION_TIME", "WORKING_MEMORY", "GO_NO_GO"].includes(result.gameType)) {
    errors.push("gameType is not valid");
  }
  if (Array.isArray(trials)) {
    const badTrial = trials.find(
      (t) => !["HIT", "OMISSION", "COMMISSION"].includes(t?.responseType) ||
        (t.responseTime !== null && !(Number.isFinite(t.responseTime) && t.responseTime >= 0))
    );
    if (badTrial) errors.push("one or more trials are not valid");
  }
  return errors;
}
