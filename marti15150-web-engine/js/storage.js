const STORAGE_KEY = 'arcade.projects.v1';

const DEFAULT_PROJECTS = [
  { id: 'proj-1', name: 'Untitled', scripts: {} },
];

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PROJECTS));
      return [...DEFAULT_PROJECTS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_PROJECTS];
  } catch {
    return [...DEFAULT_PROJECTS];
  }
}

function writeStore(projects) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function getProjects() {
  return readStore();
}

export function getProject(id) {
  return readStore().find((p) => p.id === id) || null;
}

export function createProject(name = 'Untitled') {
  const projects = readStore();
  const project = {
    id: `proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    scripts: {},
  };
  projects.push(project);
  writeStore(projects);
  return project;
}

export function updateProject(id, patch) {
  const projects = readStore();
  let updated = null;
  const next = projects.map((p) => {
    if (p.id !== id) return p;
    updated = { ...p, ...patch, id: p.id };
    return updated;
  });
  writeStore(next);
  return updated;
}

export function deleteProject(id) {
  const projects = readStore();
  const next = projects.filter((p) => p.id !== id);
  writeStore(next);
  return next;
}
