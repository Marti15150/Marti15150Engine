const grid = document.getElementById("projects");
const overlay = document.getElementById("overlay");
const dialogInput = document.getElementById("project-name");
const dialogError = document.getElementById("field-error");
const importInput = document.getElementById("import-file");
const confirmOverlay = document.getElementById("confirm-overlay");
const confirmName = document.getElementById("confirm-name");

let openMenu = null;
let pendingDelete = null;

function closeMenu() {
  if (openMenu) {
    openMenu.hidden = true;
    openMenu = null;
  }
}

function toggleMenu(menu) {
  if (openMenu === menu) {
    closeMenu();
    return;
  }
  closeMenu();
  menu.hidden = false;
  openMenu = menu;
}

function askDelete(project) {
  pendingDelete = project;
  confirmName.textContent = project.name;
  confirmOverlay.hidden = false;
  document.getElementById("confirm-cancel").focus();
}

function closeConfirm() {
  confirmOverlay.hidden = true;
  pendingDelete = null;
}

function deleteProject() {
  if (!pendingDelete) return;
  const id = pendingDelete.id;
  const projects = loadProjects().filter((p) => p.id !== id);
  if (!saveProjects(projects)) {
    showMessage("Could not delete the project");
    return;
  }
  closeConfirm();
  renderProjects();
  showMessage("Project deleted");
}

function createProjectCard(project) {
  const wrap = document.createElement("div");
  wrap.className = "project";

  const card = document.createElement("button");
  card.type = "button";
  card.className = "card card-project";

  const puzzle = document.createElement("img");
  puzzle.className = "puzzle";
  puzzle.src = "assets/icons/puzzle.png";
  puzzle.alt = "";

  const name = document.createElement("span");
  name.className = "name";
  name.textContent = project.name;

  const date = document.createElement("span");
  date.className = "date";
  date.textContent = formatDate(new Date(project.created));

  card.append(puzzle, name, date);
  card.addEventListener("click", () => openEditor(project.id));

  const dots = document.createElement("button");
  dots.type = "button";
  dots.className = "card-menu-btn";
  dots.setAttribute("aria-label", "Project options");

  const dotsIcon = document.createElement("img");
  dotsIcon.className = "px";
  dotsIcon.src = "assets/icons/dots.png";
  dotsIcon.width = 6;
  dotsIcon.height = 21;
  dotsIcon.alt = "";
  dots.appendChild(dotsIcon);

  const menu = document.createElement("div");
  menu.className = "card-menu";
  menu.hidden = true;

  const deleteItem = document.createElement("button");
  deleteItem.type = "button";
  deleteItem.className = "menu-item";
  deleteItem.textContent = "Delete";
  menu.appendChild(deleteItem);

  dots.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleMenu(menu);
  });

  menu.addEventListener("click", (e) => e.stopPropagation());

  deleteItem.addEventListener("click", () => {
    closeMenu();
    askDelete(project);
  });

  wrap.append(card, dots, menu);
  return wrap;
}

function renderProjects() {
  closeMenu();
  grid.querySelectorAll(".project").forEach((el) => el.remove());
  loadProjects()
    .slice()
    .sort((a, b) => b.created - a.created)
    .forEach((project) => grid.appendChild(createProjectCard(project)));
}

function openDialog() {
  dialogInput.value = "";
  dialogInput.classList.remove("invalid");
  dialogError.hidden = true;
  overlay.hidden = false;
  dialogInput.focus();
}

function closeDialog() {
  overlay.hidden = true;
}

function createProject() {
  const name = dialogInput.value.trim();
  if (!name) {
    dialogInput.classList.add("invalid");
    dialogError.hidden = false;
    dialogInput.focus();
    return;
  }
  const project = {
    id: createId(),
    name: name,
    created: Date.now(),
    data: newProjectData()
  };
  const projects = loadProjects();
  projects.push(project);
  if (!saveProjects(projects)) {
    showMessage("Could not save the project in this browser");
    return;
  }
  closeDialog();
  openEditor(project.id);
}

function importProject(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let imported = null;
    try {
      imported = decodeProject(String(reader.result));
    } catch (e) {
      showMessage("This is not a .m15w project file");
      return;
    }
    const projects = loadProjects();
    projects.push({
      id: createId(),
      name: imported.name,
      created: Date.now(),
      data: imported.data
    });
    if (!saveProjects(projects)) {
      showMessage("Could not save the project in this browser");
      return;
    }
    renderProjects();
    showMessage("Project imported");
  };
  reader.readAsText(file);
}

function initHome() {
  document.getElementById("new-project").addEventListener("click", openDialog);
  document.getElementById("dialog-close").addEventListener("click", closeDialog);
  document.getElementById("create-btn").addEventListener("click", createProject);
  document.getElementById("import-btn").addEventListener("click", () => importInput.click());

  document.getElementById("confirm-close").addEventListener("click", closeConfirm);
  document.getElementById("confirm-cancel").addEventListener("click", closeConfirm);
  document.getElementById("confirm-delete").addEventListener("click", deleteProject);

  importInput.addEventListener("change", () => {
    const file = importInput.files[0];
    importInput.value = "";
    if (file) importProject(file);
  });

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeDialog();
  });

  confirmOverlay.addEventListener("click", (e) => {
    if (e.target === confirmOverlay) closeConfirm();
  });

  dialogInput.addEventListener("input", () => {
    dialogInput.classList.remove("invalid");
    dialogError.hidden = true;
  });

  dialogInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") createProject();
  });

  document.addEventListener("click", closeMenu);

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!confirmOverlay.hidden) {
      closeConfirm();
    } else if (!overlay.hidden) {
      closeDialog();
    } else {
      closeMenu();
    }
  });
}
