let project = null;

const nameField = document.getElementById("editor-name");
const tabSearch = document.getElementById("tab-search");

function updateTitle() {
  document.title = project.name + " - Marti15150 Web Engine";
}

function filterTabs() {
  const query = tabSearch.value.trim().toLowerCase();
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.hidden = !tab.textContent.toLowerCase().includes(query);
  });
}

function loadEditor(current) {
  project = current;
  if (!project.data) {
    project = updateProject(project.id, { data: newProjectData() }) || project;
  }
  nameField.value = project.name;
  setCustomImages(project.data.images || {});
  if (Array.isArray(project.data.kinds) && project.data.kinds.length) {
    customKinds = project.data.kinds.slice();
  } else {
    customKinds = ["Player", "Projectile", "Food", "Enemy"];
  }
  tabSearch.value = "";
  filterTabs();
  updateTitle();
  loadBlocks(project);
}

function saveName() {
  const name = nameField.value.trim().slice(0, 30);
  if (!name) {
    nameField.value = project.name;
    showMessage("Write a name first");
    return;
  }
  const updated = updateProject(project.id, { name: name });
  if (!updated) {
    showMessage("Could not save the name");
    return;
  }
  project = updated;
  nameField.value = project.name;
  updateTitle();
  showMessage("Saved");
}

function safeFileName(name) {
  const cleaned = name.replace(/[\\/:*?"<>|]+/g, "_").trim();
  return cleaned || "project";
}

function downloadProject() {
  flushBlocks();
  project = findProject(project.id) || project;
  const blob = new Blob([encodeProject(project)], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = safeFileName(project.name) + ".m15w";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function initEditor() {
  document.getElementById("save-name").addEventListener("click", saveName);
  document.getElementById("download-btn").addEventListener("click", downloadProject);
  document.getElementById("undo-btn").addEventListener("click", undoBlocks);
  document.getElementById("redo-btn").addEventListener("click", redoBlocks);
  document.getElementById("zoom-out-btn").addEventListener("click", () => zoomBlocks(-1));
  document.getElementById("zoom-in-btn").addEventListener("click", () => zoomBlocks(1));

  nameField.addEventListener("keydown", (e) => {
    if (e.key === "Enter") saveName();
  });

  tabSearch.addEventListener("input", filterTabs);
  initBlocks();
  initPainter();
  initAssetsPanel();
}
