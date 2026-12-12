import { api } from "../api.js";
import { ReactionTimeGame } from "../game/ReactionTimeGame.js";

const STAR_SVG = `<svg viewBox="0 0 24 24"><path fill="#f2b632" stroke="#fff3c4" stroke-width=".6"
  d="M12 1.8l3.1 6.4 7 1-5.1 4.9 1.2 7-6.2-3.3-6.2 3.3 1.2-7L1.9 9.2l7-1z"/></svg>`;
const PRACTICE_TRIALS = 3;
const REAL_TRIALS = 20;

const $ = (id) => document.getElementById(id);
const childId = new URLSearchParams(location.search).get("child");
const playArea = $("play-area");
let game = null;

function show(screenId) {
  for (const id of ["screen-intro", "screen-ready", "screen-play", "screen-done"]) {
    $(id).classList.toggle("hidden", id !== screenId);
  }
}

function showError(message) {
  $("error").textContent = message;
  $("error").classList.remove("hidden");
}

// The view: the only part of the game that touches the page.
const view = {
  showTarget(size, rx, ry) {
    const star = document.createElement("div");
    star.className = "target";
    star.innerHTML = STAR_SVG;
    star.style.width = star.style.height = `${size}px`;
    star.style.left = `${15 + rx * 70}%`;
    star.style.top = `${20 + ry * 60}%`;
    playArea.appendChild(star);
  },
  hideTarget() {
    playArea.querySelectorAll(".target").forEach((el) => el.remove());
  },
  showFeedback(kind) {
    const text = { hit: "Caught it!", miss: "Too slow, the star flew away", early: "Wait for the star!" };
    const fb = $("feedback");
    fb.textContent = text[kind];
    fb.classList.add("show");
    setTimeout(() => fb.classList.remove("show"), 500);
  },
  updateProgress(done, total, level) {
    $("hud-progress").textContent = `Star ${Math.min(done + 1, total)} of ${total}`;
    $("hud-level").textContent = `Level ${level}`;
  },
};

// Input: mouse, touch, or the space bar all count as one response.
playArea.addEventListener("pointerdown", () => game?.respond());
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && !$("screen-play").classList.contains("hidden")) {
    e.preventDefault();
    game?.respond();
  }
});

function play(totalTrials, mode, onFinish) {
  $("hud-mode").textContent = mode;
  show("screen-play");
  playArea.focus();
  game = new ReactionTimeGame({ view, totalTrials, onFinish });
  game.start();
}

async function saveResult(sessionId, result, trials) {
  $("save-status").textContent = "Saving your results...";
  $("btn-retry").classList.add("hidden");
  try {
    await api.submitResult(sessionId, result, trials);
    $("save-status").textContent = "Your results were saved. Well done!";
    $("btn-results").href = `/results.html?child=${childId}`;
    $("btn-results").classList.remove("hidden");
  } catch (err) {
    // The result stays in memory, so nothing is lost if the network fails.
    $("save-status").textContent = `${err.message}`;
    $("btn-retry").classList.remove("hidden");
    $("btn-retry").onclick = () => saveResult(sessionId, result, trials);
  }
}

async function init() {
  if (!childId) {
    showError("Please choose a child profile first.");
    $("btn-practice").disabled = true;
    return;
  }
  try {
    const { child } = await api.childSessions(childId);
    $("child-name").textContent = child.name;
  } catch (err) {
    showError(err.status === 404 ? "This child profile no longer exists." : err.message);
    $("btn-practice").disabled = true;
    return;
  }

  $("star-big").innerHTML = STAR_SVG;

  // Practice round: same game, fewer stars, results are not saved.
  $("btn-practice").onclick = () => play(PRACTICE_TRIALS, "Practice", () => show("screen-ready"));

  $("btn-start").onclick = async () => {
    let session;
    try {
      session = await api.startSession(childId);
    } catch (err) {
      showError(err.message);
      return;
    }
    play(REAL_TRIALS, "Adventure", (result, trials) => {
      show("screen-done");
      saveResult(session.sessionId, result, trials);
    });
  };
}

window.addEventListener("beforeunload", () => game?.stop());
init();
