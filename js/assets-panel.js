const modeCodeBtn = document.getElementById("mode-code");
const modeAssetsBtn = document.getElementById("mode-assets");
const assetsPanel = document.getElementById("assets-panel");
const assetsGrid = document.getElementById("assets-grid");
const blocklyDiv = document.getElementById("blockly-div");

function setEditorMode(mode) {
  const isAssets = mode === "assets";
  modeCodeBtn.classList.toggle("active", !isAssets);
  modeAssetsBtn.classList.toggle("active", isAssets);
  assetsPanel.hidden = !isAssets;
  blocklyDiv.style.visibility = isAssets ? "hidden" : "visible";
  if (isAssets) renderAssetsGrid();
  else if (typeof resizeBlocks === "function") resizeBlocks();
}

function refreshBlocksImageFields() {
  if (typeof blocksWorkspace === "undefined" || !blocksWorkspace) return;
  blocksWorkspace.getAllBlocks(false).forEach((block) => {
    block.inputList.forEach((input) => {
      input.fieldRow.forEach((field) => {
        if (!field || field.name !== "IMAGE") return;
        const val = field.getValue && field.getValue();
        if (val === null || val === undefined) return;
        const original = field.doClassValidation_;
        if (typeof original === "function") {
          field.doClassValidation_ = function (v) { return v; };
        }
        try {
          if (typeof field.setValue === "function") field.setValue(val);
        } catch (e) {}
        if (typeof original === "function") field.doClassValidation_ = original;
        if (field.forceRerender) field.forceRerender();
        if (field.render_) field.render_();
      });
    });
  });
  if (typeof scheduleBlocksSave === "function") scheduleBlocksSave();
}

function renderAssetsGrid() {
  if (!assetsGrid) return;
  assetsGrid.innerHTML = "";
  const names = typeof allImageNames === "function" ? allImageNames() : [];
  names.forEach((name) => {
    const isBuiltin = typeof IMAGE_IDS !== "undefined" && IMAGE_IDS.indexOf(name) >= 0 && !(customImages && customImages[name]);
    const card = document.createElement("div");
    card.className = "asset-card";
    const img = document.createElement("img");
    img.alt = name;
    img.src = typeof getImageSrc === "function" ? getImageSrc(name) : "";
    const label = document.createElement("div");
    label.className = "asset-name";
    label.textContent = name;
    const badge = document.createElement("div");
    badge.className = "asset-badge";
    badge.textContent = isBuiltin ? "built-in" : "custom";
    const actions = document.createElement("div");
    actions.className = "asset-actions";
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => {
      openPainter({
        mode: "sprite",
        name: name,
        existing: typeof getImageSrc === "function" ? getImageSrc(name) : "",
        onSave: (savedName) => {
          renderAssetsGrid();
          refreshBlocksImageFields();
          if (typeof forceDropdownValue === "function" && typeof blocksWorkspace !== "undefined" && blocksWorkspace) {
            blocksWorkspace.getAllBlocks(false).forEach((block) => {
              const field = block.getField("IMAGE");
              if (field && field.getValue && field.getValue() === name && savedName !== name) {
                forceDropdownValue(block, "IMAGE", savedName);
              }
            });
          }
        }
      });
    });
    actions.appendChild(editBtn);
    if (!isBuiltin) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", () => {
        if (!project) return;
        const images = Object.assign({}, project.data.images || {});
        delete images[name];
        const updated = updateProject(project.id, { data: Object.assign({}, project.data, { images: images }) });
        if (!updated) return;
        project = updated;
        setCustomImages(images);
        renderAssetsGrid();
        refreshBlocksImageFields();
      });
      actions.appendChild(delBtn);
    }
    card.appendChild(img);
    card.appendChild(label);
    card.appendChild(badge);
    card.appendChild(actions);
    assetsGrid.appendChild(card);
  });
}

function initAssetsPanel() {
  modeCodeBtn.addEventListener("click", () => setEditorMode("code"));
  modeAssetsBtn.addEventListener("click", () => setEditorMode("assets"));
  document.getElementById("assets-new").addEventListener("click", () => {
    openPainter({
      mode: "sprite",
      onSave: () => {
        renderAssetsGrid();
        refreshBlocksImageFields();
      }
    });
  });
}
