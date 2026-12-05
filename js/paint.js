const paintOverlay = document.getElementById("paint-overlay");
const paintCanvas = document.getElementById("paint-canvas");
const paintContext = paintCanvas.getContext("2d");
const paintPalette = document.getElementById("paint-palette");
const paintColorInput = document.getElementById("paint-color");
const paintNameInput = document.getElementById("paint-name");
const paintModeSelect = document.getElementById("paint-mode");
const paintSizeSelect = document.getElementById("paint-size");

const PALETTE = [
  "#000000", "#ffffff", "#e74c3c", "#e67e22", "#f1c40f", "#2ecc71",
  "#3498db", "#9b59b6", "#e84393", "#7f8c8d", "#1abc9c", "#fd79a8",
  "#636e72", "#b2bec3", "#00b894", "#0984e3", "#6c5ce7", "#dfe6e9"
];

let painting = false;
let paintTool = "pencil";
let paintColor = "#ffffff";
let paintCallback = null; // optional: called with saved name after Done
let lastPaintedName = "";

function nextImageName() {
  const existing = Object.keys((typeof customImages !== "undefined" && customImages) || {});
  let n = 1;
  while (existing.indexOf("Image" + n) >= 0) n += 1;
  if (typeof project !== "undefined" && project && project.data && project.data.images) {
    while (Object.prototype.hasOwnProperty.call(project.data.images, "Image" + n)) n += 1;
  }
  return "Image" + n;
}


function parseSize(value) {
  if (String(value).includes("x")) {
    const parts = String(value).split("x").map(Number);
    return { w: parts[0] || 160, h: parts[1] || 120 };
  }
  const n = Number(value) || 16;
  return { w: n, h: n };
}

function displaySize(w, h) {
  const max = 320;
  const scale = Math.min(max / w, max / h, 16);
  paintCanvas.style.width = Math.round(w * scale) + "px";
  paintCanvas.style.height = Math.round(h * scale) + "px";
}

function setCanvasSize(w, h, keep) {
  let image = null;
  if (keep) {
    try {
      image = paintContext.getImageData(0, 0, paintCanvas.width, paintCanvas.height);
    } catch (e) {}
  }
  paintCanvas.width = w;
  paintCanvas.height = h;
  paintContext.imageSmoothingEnabled = false;
  paintContext.clearRect(0, 0, w, h);
  if (image) paintContext.putImageData(image, 0, 0);
  displaySize(w, h);
}

function pixelFromEvent(event) {
  const rect = paintCanvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * paintCanvas.width);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * paintCanvas.height);
  return {
    x: Math.max(0, Math.min(paintCanvas.width - 1, x)),
    y: Math.max(0, Math.min(paintCanvas.height - 1, y))
  };
}

function getPixel(x, y) {
  const d = paintContext.getImageData(x, y, 1, 1).data;
  return [d[0], d[1], d[2], d[3]];
}

function sameColor(a, b) {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
}

function hexToRgba(hex) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

function floodFill(sx, sy, fillHex) {
  const w = paintCanvas.width;
  const h = paintCanvas.height;
  const img = paintContext.getImageData(0, 0, w, h);
  const data = img.data;
  const target = getPixel(sx, sy);
  const fill = hexToRgba(fillHex);
  if (sameColor(target, fill)) return;
  const stack = [[sx, sy]];
  const seen = new Uint8Array(w * h);
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const i = y * w + x;
    if (seen[i]) continue;
    const o = i * 4;
    const cur = [data[o], data[o + 1], data[o + 2], data[o + 3]];
    if (!sameColor(cur, target)) continue;
    seen[i] = 1;
    data[o] = fill[0];
    data[o + 1] = fill[1];
    data[o + 2] = fill[2];
    data[o + 3] = fill[3];
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  paintContext.putImageData(img, 0, 0);
}

function applyTool(event) {
  const { x, y } = pixelFromEvent(event);
  if (paintTool === "pencil") {
    paintContext.fillStyle = paintColor;
    paintContext.fillRect(x, y, 1, 1);
  } else if (paintTool === "eraser") {
    paintContext.clearRect(x, y, 1, 1);
  } else if (paintTool === "fill") {
    floodFill(x, y, paintColor);
  } else if (paintTool === "picker") {
    const p = getPixel(x, y);
    if (p[3] === 0) return;
    const hex =
      "#" +
      [p[0], p[1], p[2]]
        .map((v) => v.toString(16).padStart(2, "0"))
        .join("");
    paintColor = hex;
    paintColorInput.value = hex;
  }
}

function setTool(tool) {
  paintTool = tool;
  document.querySelectorAll(".paint-tool").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tool === tool);
  });
}

function buildPalette() {
  paintPalette.innerHTML = "";
  PALETTE.forEach((color) => {
    const sw = document.createElement("button");
    sw.type = "button";
    sw.className = "paint-swatch";
    sw.style.background = color;
    sw.title = color;
    sw.addEventListener("click", () => {
      paintColor = color;
      paintColorInput.value = color;
    });
    paintPalette.appendChild(sw);
  });
}

function applyModeDefaults(mode, forceSize) {
  if (mode === "background") {
    paintSizeSelect.value = "160x120";
  } else if (mode === "tilemap") {
    paintSizeSelect.value = "160x120";
  } else {
    if (!paintSizeSelect.value || paintSizeSelect.value === "160x120") {
      paintSizeSelect.value = "16";
    }
  }
  if (!paintNameInput.value.trim()) {
    paintNameInput.value = nextImageName();
  }
  if (!forceSize) {
    const { w, h } = parseSize(paintSizeSelect.value);
    setCanvasSize(w, h, false);
  }
}


function openPainter(opts) {
  opts = opts || {};
  paintCallback = opts.onSave || null;
  const mode = opts.mode || "sprite";
  paintModeSelect.value = mode;
  if (opts.name) {
    paintNameInput.value = opts.name;
  } else if (!opts.existing) {
    paintNameInput.value = nextImageName();
  }
  applyModeDefaults(mode, !!opts.existing || !!opts.name);

  paintContext.imageSmoothingEnabled = false;
  paintContext.clearRect(0, 0, paintCanvas.width, paintCanvas.height);

  if (opts.existing) {
    const img = new Image();
    img.onload = () => {
      setCanvasSize(img.naturalWidth || 16, img.naturalHeight || 16, false);
      paintContext.drawImage(img, 0, 0);
    };
    img.src = opts.existing;
  }

  paintOverlay.hidden = false;
}

function closePainter() {
  paintOverlay.hidden = true;
  paintCallback = null;
}

function savePaintedImage() {
  try {
    const raw = (paintNameInput && paintNameInput.value) ? paintNameInput.value : "";
    let name = String(raw).trim().replace(/[^a-zA-Z0-9_-]/g, "");
    if (!name) name = nextImageName();
    if (typeof project === "undefined" || !project || !project.id) {
      showMessage("Open a project first");
      return;
    }
    if (!project.data || typeof project.data !== "object") {
      project.data = typeof newProjectData === "function" ? newProjectData() : { blocks: [] };
    }
    let dataUrl = "";
    try {
      dataUrl = paintCanvas.toDataURL("image/png");
    } catch (e) {
      showMessage("Could not export the image");
      return;
    }
    if (!dataUrl || dataUrl.length < 32) {
      showMessage("Could not export the image");
      return;
    }
    const images = Object.assign({}, project.data.images || {});
    images[name] = dataUrl;
    const data = Object.assign({}, project.data, { images: images });
    let updated = updateProject(project.id, { data: data });
    if (!updated) {
      project.data = data;
      setCustomImages(images);
      lastPaintedName = name;
      const cb = paintCallback;
      paintCallback = null;
      if (cb) {
        try { cb(name); } catch (e) { console.error(e); }
      }
      closePainter();
      if (typeof refreshBlocksImageFields === "function") refreshBlocksImageFields();
      if (typeof renderAssetsGrid === "function") renderAssetsGrid();
      showMessage("Image kept in session (storage full or project missing): " + name);
      return;
    }
    project = updated;
    setCustomImages(images);
    lastPaintedName = name;
    const cb = paintCallback;
    paintCallback = null;
    if (cb) {
      try { cb(name); } catch (e) { console.error(e); }
    }
    if (typeof blocksWorkspace !== "undefined" && blocksWorkspace) {
      try {
        blocksWorkspace.getAllBlocks(false).forEach((block) => {
          block.inputList.forEach((input) => {
            input.fieldRow.forEach((field) => {
              if (field && field.getOptions) {
                try { field.getOptions(false); } catch (e) {}
              }
            });
          });
        });
      } catch (e) {}
    }
    closePainter();
    if (typeof refreshBlocksImageFields === "function") refreshBlocksImageFields();
    if (typeof renderAssetsGrid === "function") renderAssetsGrid();
    showMessage("Image saved: " + name);
  } catch (e) {
    console.error(e);
    showMessage("Could not save image");
  }
}

function initPainter() {
  buildPalette();
  setTool("pencil");

  document.getElementById("paint-open").addEventListener("click", () => openPainter({ mode: "sprite" }));
  document.getElementById("paint-close").addEventListener("click", closePainter);
  const paintSaveBtn = document.getElementById("paint-save");
  paintSaveBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    savePaintedImage();
  });
  paintSaveBtn.addEventListener("pointerdown", function (e) {
    e.stopPropagation();
  });
  const paintDialog = paintOverlay.querySelector(".paint-dialog");
  if (paintDialog) {
    paintDialog.addEventListener("click", function (e) { e.stopPropagation(); });
  }
  document.getElementById("paint-clear").addEventListener("click", () => {
    paintContext.clearRect(0, 0, paintCanvas.width, paintCanvas.height);
  });

  document.querySelectorAll(".paint-tool").forEach((btn) => {
    btn.addEventListener("click", () => setTool(btn.dataset.tool));
  });

  paintColorInput.addEventListener("input", () => {
    paintColor = paintColorInput.value;
  });

  paintModeSelect.addEventListener("change", () => {
    applyModeDefaults(paintModeSelect.value, false);
  });

  paintSizeSelect.addEventListener("change", () => {
    const { w, h } = parseSize(paintSizeSelect.value);
    setCanvasSize(w, h, true);
  });

  paintCanvas.addEventListener("pointerdown", (event) => {
    painting = true;
    paintCanvas.setPointerCapture(event.pointerId);
    applyTool(event);
  });
  paintCanvas.addEventListener("pointermove", (event) => {
    if (painting && (paintTool === "pencil" || paintTool === "eraser")) applyTool(event);
  });
  paintCanvas.addEventListener("pointerup", () => {
    painting = false;
  });
  paintCanvas.addEventListener("pointercancel", () => {
    painting = false;
  });

  paintOverlay.addEventListener("click", (event) => {
    if (event.target === paintOverlay) closePainter();
  });
  setCanvasSize(16, 16, false);
}
