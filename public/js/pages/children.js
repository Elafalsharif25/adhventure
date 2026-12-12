import { api } from "../api.js";
import { validateChild } from "../shared/validation.js";

const form = document.getElementById("child-form");
const formNotice = document.getElementById("form-notice");
const list = document.getElementById("child-list");
const listNotice = document.getElementById("list-notice");
const empty = document.getElementById("empty");

function showFieldErrors(errors) {
  for (const field of ["name", "age"]) {
    document.getElementById(`field-${field}`).classList.toggle("invalid", Boolean(errors[field]));
    document.getElementById(`error-${field}`).textContent = errors[field] || "";
  }
}

function showNotice(el, message, type) {
  el.textContent = message;
  el.className = `notice ${type}`;
}

async function loadChildren() {
  try {
    const children = await api.listChildren();
    list.innerHTML = "";
    empty.classList.toggle("hidden", children.length > 0);
    for (const child of children) list.appendChild(renderChild(child));
    listNotice.classList.add("hidden");
  } catch (err) {
    showNotice(listNotice, err.message, "error");
  }
}

function renderChild(child) {
  const li = document.createElement("li");
  li.dataset.childId = child.childId;
  li.innerHTML = `
    <div class="avatar"></div>
    <div class="info"><strong></strong><small></small></div>
    <a class="btn" href="/game.html?child=${child.childId}">Play</a>
    <a class="btn secondary" href="/results.html?child=${child.childId}">Results</a>
    <button class="danger" type="button">Delete</button>`;
  // textContent (not innerHTML) so a name can never inject HTML.
  li.querySelector(".avatar").textContent = child.name.charAt(0).toUpperCase();
  li.querySelector("strong").textContent = child.name;
  li.querySelector("small").textContent = `Age ${child.age}`;
  li.querySelector("button.danger").addEventListener("click", () => removeChild(child));
  return li;
}

async function removeChild(child) {
  if (!confirm(`Delete ${child.name}'s profile and all of their results?`)) return;
  try {
    await api.deleteChild(child.childId);
    await loadChildren();
  } catch (err) {
    showNotice(listNotice, err.message, "error");
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = { name: form.name.value, age: form.age.value };

  // 1st check: in the browser, for instant feedback.
  const errors = validateChild(input);
  showFieldErrors(errors);
  formNotice.classList.add("hidden");
  if (Object.keys(errors).length > 0) return;

  // 2nd check: the server validates again before saving.
  const button = document.getElementById("add-btn");
  button.disabled = true;
  try {
    const child = await api.addChild(input);
    form.reset();
    showNotice(formNotice, `${child.name}'s profile was added.`, "ok");
    await loadChildren();
  } catch (err) {
    if (err.details) showFieldErrors(err.details);
    else showNotice(formNotice, err.message, "error");
  } finally {
    button.disabled = false;
  }
});

loadChildren();
