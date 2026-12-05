const BLOCK_COLORS = {
  sprites: "#4B7BEC",
  controller: "#D54322",
  game: "#8854D0",
  info: "#CF3F94",
  loops: "#20BF6B",
  logic: "#45AAF2",
  variables: "#FA8231",
  math: "#A55EEA"
};

const BACKGROUND_COLORS = [
  ["black", "#000000"],
  ["white", "#ffffff"],
  ["red", "#e74c3c"],
  ["orange", "#e67e22"],
  ["yellow", "#f1c40f"],
  ["green", "#2ecc71"],
  ["blue", "#3498db"],
  ["purple", "#9b59b6"],
  ["pink", "#e84393"],
  ["gray", "#7f8c8d"],
  ["sky", "#87ceeb"],
  ["grass", "#27ae60"]
];

let customKinds = ["Player", "Projectile", "Food", "Enemy"];

function KIND_OPTIONS() {
  const opts = customKinds.map((k) => [k, k]);
  opts.push(["+ Add new kind...", "__add_kind__"]);
  return opts;
}

function addCustomKind(name) {
  const k = String(name || "").trim().replace(/[^a-zA-Z0-9_]/g, "");
  if (!k) return null;
  if (customKinds.indexOf(k) < 0) customKinds.push(k);
  if (typeof project !== "undefined" && project) {
    const data = Object.assign({}, project.data || {});
    data.kinds = customKinds.slice();
    const updated = updateProject(project.id, { data: data });
    if (updated) project = updated;
  }
  return k;
}


const IMAGE_OPTIONS = function () {
  const names = (typeof allImageNames === "function") ? allImageNames() : Object.keys(customImages || {});
  const opts = names.length ? names.map((id) => [id, id]) : [["(empty)", ""]];
  opts.push(["+ New image...", "__new_image__"]);
  return opts;
};


const PROP_OPTIONS = [
  ["x", "x"],
  ["y", "y"],
  ["vx", "vx"],
  ["vy", "vy"],
  ["z", "z"]
];

const PROP_READ_OPTIONS = PROP_OPTIONS.concat([
  ["width", "width"],
  ["height", "height"]
]);

const FLAG_OPTIONS = [
  ["stay in screen", "stayInScreen"],
  ["bounce on wall", "bounceOnWall"]
];

const BUTTON_OPTIONS = [
  ["A", "A"],
  ["B", "B"],
  ["left", "left"],
  ["right", "right"],
  ["up", "up"],
  ["down", "down"],
  ["space", "space"],
  ["enter", "enter"],
  ["shift", "shift"],
  ["ctrl", "ctrl"],
  ["alt", "alt"],
  ["q", "q"],
  ["e", "e"],
  ["w", "w"],
  ["a", "a"],
  ["s", "s"],
  ["d", "d"],
  ["up arrow", "up"],
  ["down arrow", "down"],
  ["left arrow", "left"],
  ["right arrow", "right"]
];

const spriteVar = { type: "field_variable", name: "VAR", variable: "mySprite" };

Blockly.common.defineBlocksWithJsonArray([
  {
    type: "sprite_create",
    message0: "set %1 to sprite %2 of kind %3",
    args0: [
      spriteVar,
      { type: "field_dropdown", name: "IMAGE", options: IMAGE_OPTIONS },
      { type: "field_dropdown", name: "KIND", options: KIND_OPTIONS }
    ],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.sprites
  },
  {
    type: "sprite_set",
    message0: "set %1 %2 to %3",
    args0: [
      spriteVar,
      { type: "field_dropdown", name: "PROP", options: PROP_OPTIONS },
      { type: "input_value", name: "VALUE", check: "Number" }
    ],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.sprites
  },
  {
    type: "sprite_change",
    message0: "change %1 %2 by %3",
    args0: [
      spriteVar,
      { type: "field_dropdown", name: "PROP", options: PROP_OPTIONS },
      { type: "input_value", name: "VALUE", check: "Number" }
    ],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.sprites
  },
  {
    type: "sprite_get",
    message0: "%1 %2",
    args0: [
      spriteVar,
      { type: "field_dropdown", name: "PROP", options: PROP_READ_OPTIONS }
    ],
    output: "Number",
    colour: BLOCK_COLORS.sprites
  },
  {
    type: "sprite_set_flag",
    message0: "set %1 %2 to %3",
    args0: [
      spriteVar,
      { type: "field_dropdown", name: "FLAG", options: FLAG_OPTIONS },
      { type: "input_value", name: "VALUE", check: "Boolean" }
    ],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.sprites
  },
  {
    type: "sprite_destroy",
    message0: "destroy %1",
    args0: [spriteVar],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.sprites
  },
  {
    type: "sprite_position",
    message0: "set %1 position to x %2 y %3",
    args0: [
      spriteVar,
      { type: "input_value", name: "X", check: "Number" },
      { type: "input_value", name: "Y", check: "Number" }
    ],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.sprites
  },
  {
    type: "sprite_follow",
    message0: "set %1 follow %2",
    args0: [
      spriteVar,
      { type: "field_variable", name: "TARGET", variable: "otherSprite" }
    ],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.sprites
  },
  {
    type: "sprite_set_z",
    message0: "set %1 z to %2",
    args0: [
      spriteVar,
      { type: "input_value", name: "VALUE", check: "Number" }
    ],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.sprites
  },
  {
    type: "kind_define",
    message0: "set kind %1",
    args0: [{ type: "field_dropdown", name: "KIND", options: KIND_OPTIONS }],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.sprites
  },
  {
    type: "sprite_on_overlap",
    message0: "on sprite of kind %1",
    args0: [{ type: "field_dropdown", name: "KIND_A", options: KIND_OPTIONS }],
    message1: "overlaps otherSprite of kind %1",
    args1: [{ type: "field_dropdown", name: "KIND_B", options: KIND_OPTIONS }],
    message2: "%1",
    args2: [{ type: "input_statement", name: "DO" }],
    colour: BLOCK_COLORS.sprites
  },
  {
    type: "sprite_on_click",
    message0: "on sprite of kind %1 clicked",
    args0: [{ type: "field_dropdown", name: "KIND", options: KIND_OPTIONS }],
    message1: "%1",
    args1: [{ type: "input_statement", name: "DO" }],
    colour: BLOCK_COLORS.sprites
  },
  {
    type: "pointer_x",
    message0: "pointer x",
    output: "Number",
    colour: BLOCK_COLORS.controller
  },
  {
    type: "pointer_y",
    message0: "pointer y",
    output: "Number",
    colour: BLOCK_COLORS.controller
  },
  {
    type: "pointer_is_down",
    message0: "pointer is down",
    output: "Boolean",
    colour: BLOCK_COLORS.controller
  },
  {
    type: "controller_move",
    message0: "move %1 with buttons vx %2 vy %3",
    args0: [
      spriteVar,
      { type: "input_value", name: "VX", check: "Number" },
      { type: "input_value", name: "VY", check: "Number" }
    ],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.controller
  },
  {
    type: "controller_on_button",
    message0: "on %1 button %2",
    args0: [
      { type: "field_input", name: "BUTTON", text: "space" },
      {
        type: "field_dropdown",
        name: "ACTION",
        options: [
          ["pressed", "pressed"],
          ["released", "released"]
        ]
      }
    ],
    message1: "%1",
    args1: [{ type: "input_statement", name: "DO" }],
    colour: BLOCK_COLORS.controller
  },
  {
    type: "controller_is_pressed",
    message0: "%1 button is pressed",
    args0: [{ type: "field_input", name: "BUTTON", text: "space" }],
    output: "Boolean",
    colour: BLOCK_COLORS.controller
  },
  {
    type: "game_on_start",
    message0: "on start",
    message1: "%1",
    args1: [{ type: "input_statement", name: "DO" }],
    colour: BLOCK_COLORS.loops
  },
  {
    type: "game_on_update",
    message0: "on game update",
    message1: "%1",
    args1: [{ type: "input_statement", name: "DO" }],
    colour: BLOCK_COLORS.game
  },
  {
    type: "game_on_update_interval",
    message0: "on game update every %1 ms",
    args0: [{ type: "input_value", name: "MS", check: "Number" }],
    message1: "%1",
    args1: [{ type: "input_statement", name: "DO" }],
    colour: BLOCK_COLORS.game
  },
  {
    type: "game_camera_follow",
    message0: "camera follow %1",
    args0: [spriteVar],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.game
  },
  {
    type: "game_set_background_image",
    message0: "set background image to %1",
    args0: [{ type: "field_dropdown", name: "IMAGE", options: IMAGE_OPTIONS }],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.game
  },
  {
    type: "game_tilemap",
    message0: "set tilemap to tilemap %1",
    args0: [
      { type: "field_dropdown", name: "IMAGE", options: IMAGE_OPTIONS }
    ],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.game
  },
  {
    type: "game_over",
    message0: "game over %1",
    args0: [
      {
        type: "field_dropdown",
        name: "RESULT",
        options: [
          ["lose", "lose"],
          ["win", "win"]
        ]
      }
    ],
    previousStatement: null,
    colour: BLOCK_COLORS.game
  },
  {
    type: "game_background",
    message0: "set background color to %1",
    args0: [{ type: "field_dropdown", name: "COLOR", options: BACKGROUND_COLORS }],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.game
  },
  {
    type: "info_set_score",
    message0: "set score to %1",
    args0: [{ type: "input_value", name: "VALUE", check: "Number" }],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.info
  },
  {
    type: "info_change_score",
    message0: "change score by %1",
    args0: [{ type: "input_value", name: "VALUE", check: "Number" }],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.info
  },
  {
    type: "info_score",
    message0: "score",
    output: "Number",
    colour: BLOCK_COLORS.info
  },
  {
    type: "info_set_life",
    message0: "set life to %1",
    args0: [{ type: "input_value", name: "VALUE", check: "Number" }],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.info
  },
  {
    type: "info_change_life",
    message0: "change life by %1",
    args0: [{ type: "input_value", name: "VALUE", check: "Number" }],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.info
  },
  {
    type: "info_life",
    message0: "life",
    output: "Number",
    colour: BLOCK_COLORS.info
  },
  {
    type: "loop_forever",
    message0: "forever",
    message1: "%1",
    args1: [{ type: "input_statement", name: "DO" }],
    colour: BLOCK_COLORS.loops
  },
  {
    type: "loop_pause",
    message0: "pause %1 ms",
    args0: [{ type: "input_value", name: "MS", check: "Number" }],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.loops
  },
  {
    type: "list_create",
    message0: "create list %1",
    args0: [{ type: "field_input", name: "NAME", text: "items" }],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.loops
  },
  {
    type: "list_add",
    message0: "add %1 to list %2",
    args0: [
      { type: "input_value", name: "VALUE" },
      { type: "field_input", name: "NAME", text: "items" }
    ],
    previousStatement: null,
    nextStatement: null,
    colour: BLOCK_COLORS.loops
  },
  {
    type: "list_get",
    message0: "list %1 get %2",
    args0: [
      { type: "field_input", name: "NAME", text: "items" },
      { type: "input_value", name: "INDEX", check: "Number" }
    ],
    output: null,
    colour: BLOCK_COLORS.loops
  },
  {
    type: "list_length",
    message0: "length of list %1",
    args0: [{ type: "field_input", name: "NAME", text: "items" }],
    output: "Number",
    colour: BLOCK_COLORS.loops
  }
]);

const HAT_BLOCK_TYPES = [
  "sprite_on_overlap",
  "controller_on_button",
  "game_on_start",
  "game_on_update",
  "game_on_update_interval",
  "loop_forever"
];
