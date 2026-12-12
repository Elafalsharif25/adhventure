import { api } from "../api.js";

const $ = (id) => document.getElementById(id);
const childId = new URLSearchParams(location.search).get("child");

const formatDate = (iso) =>
  new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

function metricCard(value, label) {
  const div = document.createElement("div");
  div.className = "metric";
  div.innerHTML = `<div class="value"></div><div class="label"></div>`;
  div.querySelector(".value").textContent = value;
  div.querySelector(".label").textContent = label;
  return div;
}

function drawChart(trials) {
  // Chart.js is loaded from /vendor/chart.umd.js (see results.html).
  new Chart($("rt-chart"), {
    type: "line",
    data: {
      labels: trials.map((t) => t.trialNo),
      datasets: [{
        label: "Response time (ms)",
        data: trials.map((t) => t.responseTime), // null = missed or too early
        borderColor: "#5b3fa8",
        backgroundColor: "#5b3fa8",
        spanGaps: false,
        tension: 0,
      }],
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { title: { display: true, text: "Star number" } },
        y: { title: { display: true, text: "Milliseconds" }, beginAtZero: true },
      },
    },
  });
}

async function init() {
  if (!childId) {
    $("error").textContent = "Please choose a child profile first.";
    $("error").classList.remove("hidden");
    return;
  }
  try {
    const { child, sessions } = await api.childSessions(childId);
    $("title").textContent = `${child.name}'s results`;
    const completed = sessions
      .filter((s) => s.status === "COMPLETED")
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt));

    if (completed.length === 0) {
      $("play-link").href = `/game.html?child=${childId}`;
      $("no-results").classList.remove("hidden");
      return;
    }

    const latest = completed[0];
    const r = latest.results[0];
    $("latest-date").textContent = `· ${formatDate(latest.completedAt)}`;
    $("metrics").append(
      metricCard(`${Math.round(r.accuracy * 100)}%`, "Stars caught (accuracy)"),
      metricCard(`${r.meanResponseTime} ms`, "Average response time"),
      metricCard(`${r.rtVariability} ms`, "Response consistency (lower is steadier)"),
      metricCard(r.omissionErrors, "Missed stars"),
      metricCard(r.commissionErrors, "Pressed too early"),
      metricCard(r.finalLevel, "Final difficulty level"),
    );
    drawChart(r.trials);

    for (const s of completed) {
      const m = s.results[0];
      const row = document.createElement("tr");
      for (const cell of [formatDate(s.completedAt), `${Math.round(m.accuracy * 100)}%`,
        `${m.meanResponseTime} ms`, `${m.rtVariability} ms`, m.omissionErrors, m.commissionErrors, m.finalLevel]) {
        const td = document.createElement("td");
        td.textContent = cell;
        row.appendChild(td);
      }
      $("history").appendChild(row);
    }
    $("results").classList.remove("hidden");
  } catch (err) {
    $("error").textContent = err.status === 404 ? "This child profile no longer exists." : err.message;
    $("error").classList.remove("hidden");
  }
}

init();
