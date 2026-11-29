const homeView = document.getElementById("home-view");
const editorView = document.getElementById("editor-view");

function showHome() {
  closeDialog();
  editorView.hidden = true;
  homeView.hidden = false;
  document.body.className = "home-mode";
  document.title = "Marti15150 Web Engine";
  renderProjects();
}

function showEditor(current) {
  homeView.hidden = true;
  editorView.hidden = false;
  document.body.className = "editor-mode";
  loadEditor(current);
}

function route() {
  const hash = window.location.hash;
  if (hash.indexOf("#editor-") === 0) {
    const current = findProject(hash.slice("#editor-".length));
    if (current) {
      showEditor(current);
      return;
    }
    window.location.replace("#home");
    return;
  }
  showHome();
}

initHome();
initEditor();
bindSoon();
window.addEventListener("hashchange", route);
route();
