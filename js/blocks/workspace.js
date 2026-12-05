const CATEGORIES = [
  { name: "Sprites", color: BLOCK_COLORS.sprites, icon: "assets/icons/sprites.png" },
  { name: "Controller", color: BLOCK_COLORS.controller, icon: "assets/icons/categories/controller.png" },
  { name: "Game", color: BLOCK_COLORS.game, icon: "assets/icons/categories/game.png" },
  { name: "Info", color: BLOCK_COLORS.info, icon: "assets/icons/categories/info.png" },
  { name: "Loops", color: BLOCK_COLORS.loops, icon: "assets/icons/categories/loops.png" },
  { name: "Logic", color: BLOCK_COLORS.logic, icon: "assets/icons/categories/logic.png" },
  { name: "Variables", color: BLOCK_COLORS.variables, icon: "assets/icons/categories/variables.png" },
  { name: "Math", color: BLOCK_COLORS.math, icon: "assets/icons/categories/math.png" }
];

const DEFAULT_VARIABLES = ["mySprite", "sprite", "otherSprite"];
const SAVE_DELAY = 400;

const blocksHost = document.getElementById("blockly-div");
const tabList = document.getElementById("tab-list");
const promptOverlay = document.getElementById("prompt-overlay");
const promptTitle = document.getElementById("prompt-title");
const promptInput = document.getElementById("prompt-input");

let blocksWorkspace = null;
let blocksReady = null;
let blocksProjectId = null;
let blocksLoading = false;
let saveTimer = null;
let activeCategory = null;
let promptCallback = null;

function numberShadow(value) {
  return { shadow: { type: "math_number", fields: { NUM: value } } };
}

function toolboxBlock(type, inputs, extra) {
  const entry = { kind: "block", type: type };
  if (inputs) entry.inputs = inputs;
  return Object.assign(entry, extra || {});
}

function buildToolbox() {
  const category = (name, color, contents) => ({
    kind: "category",
    name: name,
    colour: color,
    contents: contents
  });
  return {
    kind: "categoryToolbox",
    contents: [
      category("Sprites", BLOCK_COLORS.sprites, [
        toolboxBlock("sprite_create"),
        toolboxBlock("sprite_set", { VALUE: numberShadow(0) }),
        toolboxBlock("sprite_change", { VALUE: numberShadow(1) }),
        toolboxBlock("sprite_get"),
        toolboxBlock("sprite_position", { X: numberShadow(80), Y: numberShadow(60) }),
        toolboxBlock("sprite_follow"),
        toolboxBlock("sprite_set_z", { VALUE: numberShadow(0) }),
        toolboxBlock("kind_define"),
        toolboxBlock("sprite_set_flag", {
          VALUE: { shadow: { type: "logic_boolean", fields: { BOOL: "TRUE" } } }
        }),
        toolboxBlock("sprite_destroy"),
        toolboxBlock("sprite_on_overlap", null, { fields: { KIND_B: "Food" } }),
        toolboxBlock("sprite_on_click")
      ]),
      category("Controller", BLOCK_COLORS.controller, [
        toolboxBlock("controller_move", { VX: numberShadow(100), VY: numberShadow(100) }),
        toolboxBlock("controller_on_button"),
        toolboxBlock("controller_is_pressed"),
        toolboxBlock("pointer_x"),
        toolboxBlock("pointer_y"),
        toolboxBlock("pointer_is_down")
      ]),
      category("Game", BLOCK_COLORS.game, [
        toolboxBlock("game_camera_follow"),
        toolboxBlock("game_set_background_image"),
        toolboxBlock("game_tilemap"),
        toolboxBlock("game_on_update"),
        toolboxBlock("game_on_update_interval", { MS: numberShadow(500) }),
        toolboxBlock("game_over"),
        toolboxBlock("game_background")
      ]),
      category("Info", BLOCK_COLORS.info, [
        toolboxBlock("info_set_score", { VALUE: numberShadow(0) }),
        toolboxBlock("info_change_score", { VALUE: numberShadow(1) }),
        toolboxBlock("info_score"),
        toolboxBlock("info_set_life", { VALUE: numberShadow(3) }),
        toolboxBlock("info_change_life", { VALUE: numberShadow(-1) }),
        toolboxBlock("info_life")
      ]),
      category("Loops", BLOCK_COLORS.loops, [
        toolboxBlock("loop_forever"),
        toolboxBlock("game_on_start"),
        toolboxBlock("loop_pause", { MS: numberShadow(500) }),
        toolboxBlock("controls_repeat_ext", { TIMES: numberShadow(4) }),
        toolboxBlock("controls_whileUntil"),
        toolboxBlock("controls_for", {
          FROM: numberShadow(0),
          TO: numberShadow(4),
          BY: numberShadow(1)
        }),
        toolboxBlock("controls_flow_statements"),
        toolboxBlock("list_create"),
        toolboxBlock("list_add"),
        toolboxBlock("list_get", { INDEX: numberShadow(0) }),
        toolboxBlock("list_length")
      ]),
      category("Logic", BLOCK_COLORS.logic, [
        toolboxBlock("controls_if"),
        toolboxBlock("controls_if", null, { extraState: { hasElse: true } }),
        toolboxBlock("logic_compare", { A: numberShadow(0), B: numberShadow(0) }),
        toolboxBlock("logic_operation"),
        toolboxBlock("logic_negate"),
        toolboxBlock("logic_boolean")
      ]),
      { kind: "category", name: "Variables", colour: BLOCK_COLORS.variables, custom: "VARIABLE" },
      category("Math", BLOCK_COLORS.math, [
        toolboxBlock("math_number"),
        toolboxBlock("math_arithmetic", { A: numberShadow(1), B: numberShadow(1) }),
        toolboxBlock("math_random_int", { FROM: numberShadow(0), TO: numberShadow(10) }),
        toolboxBlock("math_modulo", { DIVIDEND: numberShadow(64), DIVISOR: numberShadow(10) })
      ])
    ]
  };
}

function buildTheme() {
  const style = (color) => ({ colourPrimary: color });
  return Blockly.Theme.defineTheme("m15w", {
    name: "m15w",
    base: Blockly.Themes.Zelos,
    blockStyles: {
      logic_blocks: style(BLOCK_COLORS.logic),
      loop_blocks: style(BLOCK_COLORS.loops),
      math_blocks: style(BLOCK_COLORS.math),
      variable_blocks: style(BLOCK_COLORS.variables),
      variable_dynamic_blocks: style(BLOCK_COLORS.variables)
    },
    fontStyle: { family: '"Marti15150 Ships", monospace', weight: "normal", size: 12 },
    componentStyles: {
      workspaceBackgroundColour: "#f8fafc",
      flyoutBackgroundColour: "#ffffff",
      flyoutOpacity: 1,
      scrollbarColour: "#cacbcc",
      scrollbarOpacity: 0.8
    }
  });
}

function buildTabs() {
  tabList.textContent = "";
  CATEGORIES.forEach((cat, index) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "tab";
    tab.dataset.category = cat.name;
    tab.style.setProperty("--tab-color", cat.color);

    const bar = document.createElement("span");
    bar.className = "tab-bar";

    const icon = document.createElement("img");
    icon.src = cat.icon;
    icon.alt = "";

    const label = document.createElement("span");
    label.className = "tab-label";
    label.textContent = cat.name;

    tab.append(bar, icon, label);
    tab.addEventListener("click", () => toggleCategory(index));
    tabList.appendChild(tab);
  });
}

function setActiveCategory(name) {
  activeCategory = name;
  tabList.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.category === name);
  });
}

function toggleCategory(index) {
  if (!blocksWorkspace) return;
  const toolbox = blocksWorkspace.getToolbox();
  if (!toolbox) return;
  const items = toolbox.getToolboxItems();
  const item = items[index];
  if (!item) return;
  if (activeCategory === CATEGORIES[index].name) {
    toolbox.clearSelection();
    setActiveCategory(null);
    return;
  }
  toolbox.setSelectedItem(item);
  setActiveCategory(CATEGORIES[index].name);
}

function showPrompt(message, defaultValue, callback) {
  promptTitle.textContent = message;
  promptInput.value = defaultValue || "";
  promptCallback = callback;
  promptOverlay.hidden = false;
  promptInput.focus();
  promptInput.select();
}

function finishPrompt(value) {
  promptOverlay.hidden = true;
  const callback = promptCallback;
  promptCallback = null;
  if (callback) callback(value);
}

function scheduleBlocksSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushBlocks, SAVE_DELAY);
}

function flushBlocks() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!blocksWorkspace || !blocksProjectId || blocksLoading) return;
  const stored = findProject(blocksProjectId);
  if (!stored) return;
  const data = Object.assign({}, stored.data || newProjectData());
  data.blocks = Blockly.serialization.workspaces.save(blocksWorkspace);
  updateProject(blocksProjectId, { data: data });
}


function forceDropdownValue(block, fieldName, value) {
  const field = block.getField(fieldName);
  if (!field) {
    try { block.setFieldValue(value, fieldName); } catch (e) {}
    return;
  }
  const original = field.doClassValidation_;
  if (typeof original === "function") {
    field.doClassValidation_ = function (v) { return v; };
  }
  try {
    if (typeof field.getOptions === "function") field.getOptions(false);
    if (typeof field.setValue === "function") field.setValue(value);
    else block.setFieldValue(value, fieldName);
  } catch (e) {
    try { block.setFieldValue(value, fieldName); } catch (e2) {}
  }
  if (typeof original === "function") field.doClassValidation_ = original;
  try {
    if (field.selectedOption) field.selectedOption = [String(value), String(value)];
    field.value_ = String(value);
  } catch (e) {}
  if (field.forceRerender) field.forceRerender();
  if (field.render_) field.render_();
  if (block.render) block.render(false);
}

function handleSpecialFieldChange(event) {
  if (event.type !== Blockly.Events.BLOCK_CHANGE) return;
  if (event.element !== "field") return;
  if (blocksLoading) return;
  const block = blocksWorkspace.getBlockById(event.blockId);
  if (!block) return;
  const name = event.name;
  const value = event.newValue;

  if (value === "__new_image__") {
    const prev = event.oldValue || "";
    try { block.setFieldValue(prev, name); } catch (e) {}
    let mode = "sprite";
    if (block.type === "game_set_background_image") mode = "background";
    if (block.type === "game_tilemap") mode = "tilemap";
    openPainter({
      mode: mode,
      onSave: (imgName) => {
        forceDropdownValue(block, name, imgName);
        scheduleBlocksSave();
      }
    });
    return true;
  }

  if (value === "__add_kind__") {
    const prev = event.oldValue || "Player";
    try { block.setFieldValue(prev, name); } catch (e) {}
    showPrompt("New kind name", "", (raw) => {
      const kind = addCustomKind(raw);
      if (!kind) {
        showMessage("Enter a valid kind name");
        return;
      }
      try {
        block.setFieldValue(kind, name);
        scheduleBlocksSave();
      } catch (e) {
        console.error(e);
      }
    });
    return true;
  }
  return false;
}

function onWorkspaceEvent(event) {
  if (event.type === Blockly.Events.TOOLBOX_ITEM_SELECT) {
    const selected = blocksWorkspace && blocksWorkspace.getToolbox()
      ? blocksWorkspace.getToolbox().getSelectedItem()
      : null;
    const selectedName = selected && selected.getName ? selected.getName() : null;
    setActiveCategory(selectedName);
    return;
  }
  if (handleSpecialFieldChange(event)) return;
  if (event.isUiEvent || blocksLoading) return;
  scheduleBlocksSave();
}

function createBlocksWorkspace() {
  return document.fonts.load('14px "Marti15150 Ships"').catch(() => {}).then(() => {
    buildTabs();
    Blockly.dialog.setPrompt(showPrompt);
    blocksWorkspace = Blockly.inject(blocksHost, {
      toolbox: buildToolbox(),
      renderer: "zelos",
      theme: buildTheme(),
      media: "assets/lib/blockly/media/",
      trashcan: true,
      sounds: false,
      grid: { spacing: 24, length: 3, colour: "#e5e7ea", snap: true },
      zoom: { controls: false, wheel: false, startScale: 0.9, maxScale: 2, minScale: 0.4, scaleSpeed: 1.2 },
      move: { scrollbars: true, drag: true, wheel: true }
    });
    blocksWorkspace.addChangeListener(onWorkspaceEvent);
    return blocksWorkspace;
  });
}

function ensureBlocks() {
  if (!blocksReady) blocksReady = createBlocksWorkspace();
  return blocksReady;
}

function projectBlocksState(project) {
  const blocks = project && project.data ? project.data.blocks : null;
  return blocks && !Array.isArray(blocks) && typeof blocks === "object" ? blocks : null;
}

function loadBlocks(project) {
  return ensureBlocks().then((workspace) => {
    flushBlocks();
    blocksProjectId = null;
    blocksLoading = true;
    workspace.clear();
    const state = projectBlocksState(project);
    let failed = false;
    if (state) {
      try {
        Blockly.serialization.workspaces.load(state, workspace, { recordUndo: false });
      } catch (e) {
        console.error(e);
        workspace.clear();
        failed = true;
      }
    }
    const variableMap = workspace.getVariableMap();
    DEFAULT_VARIABLES.forEach((name) => {
      if (!variableMap.getVariable(name)) variableMap.createVariable(name);
    });
    workspace.clearUndo();
    Blockly.svgResize(workspace);
    workspace.scrollCenter();
    blocksProjectId = project.id;
    setTimeout(() => {
      blocksLoading = false;
    }, 0);
    setActiveCategory(null);
    const toolbox = workspace.getToolbox();
    if (toolbox && toolbox.getToolboxItems().length) {
      toolbox.setSelectedItem(toolbox.getToolboxItems()[0]);
      setActiveCategory(CATEGORIES[0].name);
    }
    if (failed) showMessage("Could not load the blocks of this project");
  });
}

function resizeBlocks() {
  if (blocksWorkspace) Blockly.svgResize(blocksWorkspace);
}

function undoBlocks() {
  if (blocksWorkspace) blocksWorkspace.undo(false);
}

function redoBlocks() {
  if (blocksWorkspace) blocksWorkspace.undo(true);
}

function zoomBlocks(direction) {
  if (blocksWorkspace) blocksWorkspace.zoomCenter(direction);
}

function generateCode() {
  if (!blocksWorkspace) throw new Error("The block editor is not ready yet");
  return generateProgram(blocksWorkspace);
}

function initBlocks() {
  document.getElementById("prompt-ok").addEventListener("click", () => finishPrompt(promptInput.value));
  document.getElementById("prompt-cancel").addEventListener("click", () => finishPrompt(null));
  document.getElementById("prompt-close").addEventListener("click", () => finishPrompt(null));

  promptOverlay.addEventListener("click", (e) => {
    if (e.target === promptOverlay) finishPrompt(null);
  });

  promptInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") finishPrompt(promptInput.value);
    if (e.key === "Escape") finishPrompt(null);
  });

  window.addEventListener("resize", resizeBlocks);
  window.addEventListener("beforeunload", flushBlocks);
}
