import { getProjects, createProject, deleteProject, updateProject } from './storage.js';
import { decodeProject, encodeProject } from './m15w.js';

const grid = document.getElementById('projects-grid') || document.getElementById('projects');
const newBtn = document.getElementById('btn-new-project') || document.getElementById('new-project');
const importBtn = document.getElementById('import-btn');
const importFile = document.getElementById('import-file');
const searchBtn = document.getElementById('search-btn') || document.querySelector('.tools button.tool:not(#import-btn)');

const overlay = document.getElementById('overlay');
const dialogClose = document.getElementById('dialog-close');
const projectNameInput = document.getElementById('project-name');
const fieldError = document.getElementById('field-error');
const createBtn = document.getElementById('create-btn');

let openDropdownId = null;
let searchQuery = '';
let searchInputEl = null;

function showToast(msg) {
  const toastEl = document.getElementById('toast');
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toastEl.classList.remove('show'), 3000);
}

function ensureSearchInput() {
  if (searchInputEl || !searchBtn || !searchBtn.parentElement) return searchInputEl;
  const wrap = document.createElement('div');
  wrap.className = 'home-search-wrap';
  wrap.style.display = 'none';
  wrap.style.alignItems = 'center';
  wrap.style.gap = '6px';

  const input = document.createElement('input');
  input.type = 'search';
  input.id = 'home-search-input';
  input.placeholder = 'Search projects...';
  input.autocomplete = 'off';
  input.setAttribute('aria-label', 'Search projects');
  input.style.height = '48px';
  input.style.border = '4px solid #000000';
  input.style.padding = '0 10px';
  input.style.fontSize = '18px';
  input.style.background = '#ffffff';
  input.style.color = '#000000';

  input.addEventListener('input', () => {
    searchQuery = input.value.trim().toLowerCase();
    render();
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      input.value = '';
      searchQuery = '';
      wrap.style.display = 'none';
      render();
    }
  });

  wrap.appendChild(input);
  searchBtn.parentElement.insertBefore(wrap, searchBtn);
  searchInputEl = input;
  return input;
}

function toggleSearch() {
  const input = ensureSearchInput();
  if (!input) {
    showToast('Coming soon ya... Wait check for some updates my friend :)');
    return;
  }
  const wrap = input.parentElement;
  const isOpen = wrap.style.display !== 'none';
  if (isOpen) {
    input.value = '';
    searchQuery = '';
    wrap.style.display = 'none';
    render();
  } else {
    wrap.style.display = 'flex';
    input.focus();
  }
}

function openCreateDialog() {
  if (!overlay) {
    handleNewProject('Untitled');
    return;
  }
  overlay.hidden = false;
  if (fieldError) fieldError.hidden = true;
  if (projectNameInput) {
    projectNameInput.classList.remove('invalid');
    projectNameInput.value = '';
    projectNameInput.focus();
  }
}

function closeCreateDialog() {
  if (!overlay) return;
  overlay.hidden = true;
  if (fieldError) fieldError.hidden = true;
  if (projectNameInput) projectNameInput.classList.remove('invalid');
}

function submitCreateDialog() {
  const rawName = projectNameInput ? projectNameInput.value.trim() : '';
  if (!rawName) {
    if (fieldError) fieldError.hidden = false;
    if (projectNameInput) {
      projectNameInput.classList.add('invalid');
      projectNameInput.focus();
    }
    return;
  }
  closeCreateDialog();
  handleNewProject(rawName);
}

function exportProjectFile(p) {
  try {
    const content = encodeProject(p);
    const blob = new Blob([content], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (p.name || 'project').replace(/[^a-zA-Z0-9_-]+/g, '_') || 'project';
    a.href = url;
    a.download = `${safeName}.m15w`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Exported ${safeName}.m15w`);
  } catch {
    showToast('Could not export project.');
  }
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.card-project-wrap')) {
    if (openDropdownId !== null) {
      openDropdownId = null;
      render();
    }
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && overlay && !overlay.hidden) {
    closeCreateDialog();
  }
});

if (dialogClose) {
  dialogClose.addEventListener('click', closeCreateDialog);
}

if (overlay) {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeCreateDialog();
  });
}

if (createBtn) {
  createBtn.addEventListener('click', submitCreateDialog);
}

if (projectNameInput) {
  projectNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitCreateDialog();
    }
  });
}

if (searchBtn) {
  searchBtn.removeAttribute('data-soon');
  searchBtn.addEventListener('click', toggleSearch);
}

if (importBtn && importFile) {
  importBtn.addEventListener('click', () => {
    importFile.value = '';
    importFile.click();
  });

  importFile.addEventListener('change', async () => {
    const file = importFile.files && importFile.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const decoded = decodeProject(text);
      const created = createProject(decoded.name);
      updateProject(created.id, {
        name: decoded.name,
        scripts: decoded.scripts || {},
        data: decoded.data || { blocks: [], scripts: {} },
      });
      render();
      showToast(`Imported "${decoded.name}"`);
    } catch {
      showToast('Invalid .m15w project file.');
    }
  });
}

function render() {
  if (!grid) return;
  const allProjects = getProjects();
  const projects = searchQuery
    ? allProjects.filter((p) => String(p.name || '').toLowerCase().includes(searchQuery))
    : allProjects;

  grid.innerHTML = '';

  for (const p of projects) {
    const wrap = document.createElement('div');
    wrap.className = 'card-project-wrap';

    const link = document.createElement('a');
    link.className = 'card card-project';
    link.href = `./editor.html?project=${encodeURIComponent(p.id)}`;

    const title = document.createElement('span');
    title.className = 'card-project-title';
    title.textContent = p.name;

    link.appendChild(title);
    wrap.appendChild(link);

    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'card-menu-btn';
    menuBtn.setAttribute('aria-label', `Options for ${p.name}`);
    menuBtn.setAttribute('aria-expanded', String(openDropdownId === p.id));
    menuBtn.innerHTML = '<img src="./assets/icons/menu-dots.png" alt="">';
    menuBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openDropdownId = openDropdownId === p.id ? null : p.id;
      render();
    });
    wrap.appendChild(menuBtn);

    if (openDropdownId === p.id) {
      const dropdown = document.createElement('div');
      dropdown.className = 'card-dropdown';
      dropdown.setAttribute('role', 'menu');

      const expBtn = document.createElement('button');
      expBtn.type = 'button';
      expBtn.className = 'card-dropdown-item';
      expBtn.setAttribute('role', 'menuitem');
      expBtn.style.color = '#000000';
      expBtn.innerHTML = '<img src="./assets/icons/import.png" alt=""><span>Export .m15w</span>';
      expBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        exportProjectFile(p);
        openDropdownId = null;
        render();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'card-dropdown-item';
      delBtn.setAttribute('role', 'menuitem');
      delBtn.innerHTML = '<img src="./assets/icons/delete.png" alt=""><span>Delete project</span>';
      delBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        deleteProject(p.id);
        openDropdownId = null;
        render();
      });

      dropdown.append(expBtn, delBtn);
      wrap.appendChild(dropdown);
    }

    grid.appendChild(wrap);
  }

  const newCard = document.createElement('button');
  newCard.type = 'button';
  newCard.className = 'card card-new';
  newCard.id = 'btn-new-project';
  newCard.setAttribute('aria-label', 'New project');

  const plus = document.createElement('span');
  plus.className = 'card-new-plus';
  plus.setAttribute('aria-hidden', 'true');
  plus.textContent = '+';

  newCard.appendChild(plus);
  newCard.addEventListener('click', () => {
    if (overlay) openCreateDialog();
    else handleNewProject('Untitled');
  });
  grid.appendChild(newCard);
}

function handleNewProject(name = 'Untitled') {
  const created = createProject(name);
  window.location.href = `./editor.html?project=${encodeURIComponent(created.id)}`;
}

if (newBtn) {
  newBtn.addEventListener('click', () => {
    if (overlay) openCreateDialog();
    else handleNewProject('Untitled');
  });
}

render();
