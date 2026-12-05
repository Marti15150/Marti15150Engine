const IMAGE_IDS = ["hero", "enemy", "coin", "heart", "ball", "block"];
const IMAGE_DIR = "assets/sprites/";
const imageCache = {};
let customImages = {};

function setCustomImages(images) {
  customImages = images || {};
  Object.keys(imageCache).forEach((key) => {
    if (customImages[key]) delete imageCache[key];
  });
}

function getImage(id) {
  const name = String(id || "");
  if (customImages[name]) {
    if (!imageCache[name]) {
      const img = new Image();
      img.src = customImages[name];
      imageCache[name] = img;
    }
    return imageCache[name];
  }
  if (IMAGE_IDS.indexOf(name) >= 0) {
    if (!imageCache[name]) {
      const img = new Image();
      img.src = IMAGE_DIR + name + ".png";
      imageCache[name] = img;
    }
    return imageCache[name];
  }
  if (!imageCache.__empty) {
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 16;
    imageCache.__empty = canvas;
  }
  return imageCache.__empty;
}

function getImageSrc(id) {
  const name = String(id || "");
  if (customImages[name]) return customImages[name];
  if (IMAGE_IDS.indexOf(name) >= 0) return IMAGE_DIR + name + ".png";
  return "";
}

function allImageNames() {
  const names = IMAGE_IDS.slice();
  Object.keys(customImages || {}).forEach((n) => {
    if (names.indexOf(n) < 0) names.push(n);
  });
  return names;
}

function registerBuiltinImage(name) {
  const id = String(name || "").replace(/[^a-zA-Z0-9_-]/g, "");
  if (!id) return;
  if (IMAGE_IDS.indexOf(id) < 0) IMAGE_IDS.push(id);
  delete imageCache[id];
  getImage(id);
}

function preloadImages() {
  IMAGE_IDS.forEach(getImage);
}

preloadImages();
