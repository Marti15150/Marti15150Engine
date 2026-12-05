const simToggle = document.getElementById("sim-toggle");
const simToggleIcon = document.getElementById("sim-toggle-icon");
const simCanvas = document.getElementById("sim-canvas");
const previewOverlay = document.getElementById("preview-overlay");
const previewFrame = document.getElementById("preview-frame");
const previewCanvas = document.getElementById("preview-canvas");
const previewPlayIcon = document.getElementById("preview-play-icon");

const PREVIEW_WIDTH = 292;
const PREVIEW_HEIGHT = 277;

let running = false;
let previewLoop = null;

const engine = new Engine(simCanvas, {
  onEnd: () => setRunning(false),
  onError: (message) => {
    setRunning(false);
    showMessage("Error: " + message);
  }
});

function setRunning(value) {
  running = value;
  simToggleIcon.src = running ? "assets/icons/stop.png" : "assets/icons/play.png";
  simToggle.setAttribute("aria-label", running ? "Stop" : "Start");
  if (previewPlayIcon) {
    previewPlayIcon.src = running ? "assets/icons/stop.png" : "assets/icons/play.png";
  }
  const previewPlay = document.getElementById("preview-play");
  if (previewPlay) previewPlay.setAttribute("aria-label", running ? "Stop" : "Playtest");
}

function startGame() {
  let code = "";
  try {
    code = generateCode();
  } catch (e) {
    console.error(e);
    showMessage("Could not read the blocks");
    return;
  }
  setRunning(true);
  try {
    engine.run(code);
  } catch (e) {
    console.error(e);
    setRunning(false);
    showMessage("Error: " + e.message);
  }
}

function stopGame() {
  engine.stop();
  setRunning(false);
}

function restartGame() {
  stopGame();
  startGame();
}

function resetGame() {
  engine.clear();
  setRunning(false);
}

function toggleGame() {
  if (running) {
    stopGame();
  } else {
    startGame();
  }
}

function fitPreview() {
  const scale = Math.min(
    (window.innerWidth * 0.82) / PREVIEW_WIDTH,
    (window.innerHeight * 0.82) / PREVIEW_HEIGHT
  );
  previewFrame.style.transform = "scale(" + scale.toFixed(3) + ")";
}

function drawPreview() {
  const ctx = previewCanvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
  ctx.drawImage(simCanvas, 0, 0);
  previewLoop = requestAnimationFrame(drawPreview);
}


function previewPointer(e) {
  if (!running) return;
  e.preventDefault();
  const rect = previewCanvas.getBoundingClientRect();
  const sx = ((e.clientX - rect.left) / rect.width) * simCanvas.width;
  const sy = ((e.clientY - rect.top) / rect.height) * simCanvas.height;
  const simRect = simCanvas.getBoundingClientRect();
  const clientX = simRect.left + (sx / simCanvas.width) * simRect.width;
  const clientY = simRect.top + (sy / simCanvas.height) * simRect.height;
  engine.onPointer({
    type: e.type,
    clientX: clientX,
    clientY: clientY,
    pointerId: e.pointerId,
    preventDefault: function () {}
  });
}

function openPreview() {
  previewOverlay.hidden = false;
  fitPreview();
  drawPreview();
}

function closePreview() {
  previewOverlay.hidden = true;
  cancelAnimationFrame(previewLoop);
}

function initSimulator() {
  previewCanvas.style.touchAction = "none";
  ["pointerdown", "pointermove", "pointerup", "pointercancel"].forEach((type) => {
    previewCanvas.addEventListener(type, previewPointer);
  });
  simToggle.addEventListener("click", () => {
    toggleGame();
    simToggle.blur();
  });
  document.getElementById("sim-restart").addEventListener("click", (e) => {
    restartGame();
    e.currentTarget.blur();
  });
  document.getElementById("sim-preview").addEventListener("click", openPreview);
  document.getElementById("preview-close").addEventListener("click", closePreview);
  document.getElementById("preview-play").addEventListener("click", toggleGame);
  document.getElementById("preview-restart").addEventListener("click", restartGame);

  previewOverlay.addEventListener("click", (e) => {
    if (e.target === previewOverlay) closePreview();
  });

  window.addEventListener("resize", () => {
    if (!previewOverlay.hidden) fitPreview();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !previewOverlay.hidden) closePreview();
  });
}
