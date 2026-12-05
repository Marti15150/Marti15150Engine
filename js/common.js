const STORAGE_KEY = "m15150-projects";
const SOON_MESSAGE = "Coming soon ya... Wait check for some updates my friend :)";

const toastEl = document.getElementById("toast");
let toastTimer = null;

function showMessage(text) {
  toastEl.textContent = text;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3000);
}

function showSoon() {
  showMessage(SOON_MESSAGE);
}

function bindSoon() {
  document.querySelectorAll("[data-soon]").forEach((el) => {
    el.addEventListener("click", showSoon);
  });
}

function loadProjects() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function saveProjects(projects) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    return true;
  } catch (e) {
    return false;
  }
}

function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function newProjectData() {
  return { blocks: [], images: {}, kinds: [] };
}

function findProject(id) {
  return loadProjects().find((p) => p.id === id) || null;
}

function updateProject(id, changes) {
  const projects = loadProjects();
  let index = projects.findIndex((p) => p.id === id);
  if (index < 0) {
    if (typeof project !== "undefined" && project && project.id === id) {
      projects.push(Object.assign({}, project, changes, { id: id }));
      index = projects.length - 1;
    } else {
      return null;
    }
  } else {
    projects[index] = Object.assign({}, projects[index], changes);
  }
  if (!saveProjects(projects)) return null;
  return projects[index];
}

function formatDate(date) {
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return d + "." + m + "." + date.getFullYear();
}

function openEditor(id) {
  window.location.hash = "editor-" + id;
}
