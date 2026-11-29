const M15W_FORMAT = "m15w";
const M15W_VERSION = 1;

function fallbackProjectData() {
  return { blocks: [], scripts: {} };
}

function textToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToText(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function reverseText(text) {
  return text.split("").reverse().join("");
}

export function encodeProject(project) {
  const baseData = typeof newProjectData === "function" ? newProjectData() : fallbackProjectData();
  const payload = {
    format: M15W_FORMAT,
    version: M15W_VERSION,
    project: {
      name: String(project?.name || "Untitled").trim().slice(0, 30) || "Untitled",
      data: project?.data && typeof project.data === "object" ? project.data : baseData,
      scripts: project?.scripts && typeof project.scripts === "object" ? project.scripts : {},
    }
  };
  return reverseText(textToBase64(JSON.stringify(payload)));
}

export function decodeProject(text) {
  const payload = JSON.parse(base64ToText(reverseText(String(text || "").trim())));
  if (!payload || payload.format !== M15W_FORMAT || !payload.project) {
    throw new Error("Not a m15w file");
  }
  const name = String(payload.project.name || "").trim().slice(0, 30);
  if (!name) {
    throw new Error("Project has no name");
  }
  const baseData = typeof newProjectData === "function" ? newProjectData() : fallbackProjectData();
  const data = payload.project.data && typeof payload.project.data === "object"
    ? payload.project.data
    : baseData;
  const scripts =
    payload.project.scripts && typeof payload.project.scripts === "object" && !Array.isArray(payload.project.scripts)
      ? payload.project.scripts
      : {};
  return { name, data, scripts };
}
