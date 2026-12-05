const codeGenerator = javascript.javascriptGenerator;
const CODE_ORDER = javascript.Order;

codeGenerator.INFINITE_LOOP_TRAP = "await engine.tick();\n";
codeGenerator.addReservedWords("engine");

function variableName(block, field) {
  const id = block.getFieldValue(field);
  const name = codeGenerator.getVariableName(id);
  return "engine.vars[" + JSON.stringify(name) + "]";
}

function localVariableName(block, name) {
  const map = block.workspace.getVariableMap();
  const variable = map.getVariable(name) || map.createVariable(name);
  return codeGenerator.getVariableName(variable.getId());
}

function valueCode(block, name, fallback) {
  return codeGenerator.valueToCode(block, name, CODE_ORDER.NONE) || fallback;
}

function quote(value) {
  return JSON.stringify(String(value));
}

function handlerFunction(body, params) {
  return "async function(" + (params || "") + ") {\n" + body + "}";
}

const forBlock = codeGenerator.forBlock;



forBlock.sprite_position = function (block) {
  return "engine.setPosition(" + variableName(block, "VAR") + ", " + valueCode(block, "X", "0") + ", " + valueCode(block, "Y", "0") + ");\n";
};

forBlock.sprite_follow = function (block) {
  return "engine.follow(" + variableName(block, "VAR") + ", " + variableName(block, "TARGET") + ");\n";
};

forBlock.sprite_set_z = function (block) {
  return "engine.setProp(" + variableName(block, "VAR") + ", " + quote("z") + ", " + valueCode(block, "VALUE", "0") + ");\n";
};

forBlock.game_camera_follow = function (block) {
  return "engine.cameraFollow(" + variableName(block, "VAR") + ");\n";
};

forBlock.game_set_background_image = function (block) {
  return "engine.setBackgroundImage(" + quote(block.getFieldValue("IMAGE")) + ");\n";
};

forBlock.game_tilemap = function (block) {
  return "engine.setTilemap(" + quote(block.getFieldValue("IMAGE")) + ", 16);\n";
};

forBlock.kind_define = function (block) {
  return "engine.defineKind(" + quote(block.getFieldValue("KIND")) + ");\n";
};

forBlock.list_create = function (block) {
  const name = block.getFieldValue("NAME").replace(/[^a-zA-Z0-9_$]/g, "") || "items";
  return "engine.createList(" + quote(name) + ");\n";
};

forBlock.list_add = function (block) {
  const name = block.getFieldValue("NAME").replace(/[^a-zA-Z0-9_$]/g, "") || "items";
  return "engine.listAdd(" + quote(name) + ", " + valueCode(block, "VALUE", "null") + ");\n";
};

forBlock.list_get = function (block) {
  const name = block.getFieldValue("NAME").replace(/[^a-zA-Z0-9_$]/g, "") || "items";
  return ["engine.listGet(" + quote(name) + ", " + valueCode(block, "INDEX", "0") + ")", CODE_ORDER.FUNCTION_CALL];
};

forBlock.list_length = function (block) {
  const name = block.getFieldValue("NAME").replace(/[^a-zA-Z0-9_$]/g, "") || "items";
  return ["engine.listLength(" + quote(name) + ")", CODE_ORDER.FUNCTION_CALL];
};

forBlock.sprite_create = function (block) {
  return (
    variableName(block, "VAR") +
    " = engine.createSprite(" +
    quote(block.getFieldValue("IMAGE")) +
    ", " +
    quote(block.getFieldValue("KIND")) +
    ");\n"
  );
};

forBlock.sprite_set = function (block) {
  return (
    "engine.setProp(" +
    variableName(block, "VAR") +
    ", " +
    quote(block.getFieldValue("PROP")) +
    ", " +
    valueCode(block, "VALUE", "0") +
    ");\n"
  );
};

forBlock.sprite_change = function (block) {
  return (
    "engine.changeProp(" +
    variableName(block, "VAR") +
    ", " +
    quote(block.getFieldValue("PROP")) +
    ", " +
    valueCode(block, "VALUE", "0") +
    ");\n"
  );
};

forBlock.sprite_get = function (block) {
  const code =
    "engine.getProp(" +
    variableName(block, "VAR") +
    ", " +
    quote(block.getFieldValue("PROP")) +
    ")";
  return [code, CODE_ORDER.FUNCTION_CALL];
};

forBlock.sprite_set_flag = function (block) {
  return (
    "engine.setFlag(" +
    variableName(block, "VAR") +
    ", " +
    quote(block.getFieldValue("FLAG")) +
    ", " +
    valueCode(block, "VALUE", "false") +
    ");\n"
  );
};

forBlock.sprite_destroy = function (block) {
  return "engine.destroy(" + variableName(block, "VAR") + ");\n";
};


forBlock.sprite_on_click = function (block, generator) {
  const sprite = localVariableName(block, "sprite");
  const body = "var " + sprite + " = _a;\n" + generator.statementToCode(block, "DO");
  return (
    "engine.onSpriteClick(" +
    quote(block.getFieldValue("KIND")) +
    ", " +
    handlerFunction(body, "_a") +
    ");\n"
  );
};

forBlock.pointer_x = function () {
  return ["engine.pointerX()", CODE_ORDER.FUNCTION_CALL];
};

forBlock.pointer_y = function () {
  return ["engine.pointerY()", CODE_ORDER.FUNCTION_CALL];
};

forBlock.pointer_is_down = function () {
  return ["engine.pointerIsDown()", CODE_ORDER.FUNCTION_CALL];
};

forBlock.sprite_on_overlap = function (block, generator) {
  const sprite = localVariableName(block, "sprite");
  const other = localVariableName(block, "otherSprite");
  const body =
    "var " + sprite + " = _a;\nvar " + other + " = _b;\n" + generator.statementToCode(block, "DO");
  return (
    "engine.onOverlap(" +
    quote(block.getFieldValue("KIND_A")) +
    ", " +
    quote(block.getFieldValue("KIND_B")) +
    ", " +
    handlerFunction(body, "_a, _b") +
    ");\n"
  );
};

forBlock.controller_move = function (block) {
  return (
    "engine.moveWithButtons(" +
    variableName(block, "VAR") +
    ", " +
    valueCode(block, "VX", "0") +
    ", " +
    valueCode(block, "VY", "0") +
    ");\n"
  );
};

forBlock.controller_on_button = function (block, generator) {
  return (
    "engine.onButton(" +
    quote(block.getFieldValue("BUTTON")) +
    ", " +
    quote(block.getFieldValue("ACTION")) +
    ", " +
    handlerFunction(generator.statementToCode(block, "DO")) +
    ");\n"
  );
};

forBlock.controller_is_pressed = function (block) {
  return ["engine.isPressed(" + quote(block.getFieldValue("BUTTON")) + ")", CODE_ORDER.FUNCTION_CALL];
};

forBlock.game_on_start = function (block, generator) {
  return "engine.onStart(" + handlerFunction(generator.statementToCode(block, "DO")) + ");\n";
};

forBlock.game_on_update = function (block, generator) {
  return "engine.onUpdate(" + handlerFunction(generator.statementToCode(block, "DO")) + ");\n";
};

forBlock.game_on_update_interval = function (block, generator) {
  return (
    "engine.onUpdateInterval(" +
    valueCode(block, "MS", "500") +
    ", " +
    handlerFunction(generator.statementToCode(block, "DO")) +
    ");\n"
  );
};

forBlock.game_over = function (block) {
  return "engine.gameOver(" + (block.getFieldValue("RESULT") === "win") + ");\n";
};

forBlock.game_background = function (block) {
  return "engine.setBackground(" + quote(block.getFieldValue("COLOR")) + ");\n";
};

forBlock.info_set_score = function (block) {
  return "engine.setScore(" + valueCode(block, "VALUE", "0") + ");\n";
};

forBlock.info_change_score = function (block) {
  return "engine.changeScore(" + valueCode(block, "VALUE", "0") + ");\n";
};

forBlock.info_score = function () {
  return ["engine.getScore()", CODE_ORDER.FUNCTION_CALL];
};

forBlock.info_set_life = function (block) {
  return "engine.setLife(" + valueCode(block, "VALUE", "0") + ");\n";
};

forBlock.info_change_life = function (block) {
  return "engine.changeLife(" + valueCode(block, "VALUE", "0") + ");\n";
};

forBlock.info_life = function () {
  return ["engine.getLife()", CODE_ORDER.FUNCTION_CALL];
};

forBlock.loop_forever = function (block, generator) {
  return "engine.onForever(" + handlerFunction(generator.statementToCode(block, "DO")) + ");\n";
};

forBlock.loop_pause = function (block) {
  return "await engine.pause(" + valueCode(block, "MS", "0") + ");\n";
};

function generateProgram(workspace) {
  codeGenerator.init(workspace);
  let code = "";
  workspace.getTopBlocks(true).forEach((block) => {
    if (HAT_BLOCK_TYPES.indexOf(block.type) >= 0) {
      code += codeGenerator.blockToCode(block);
    }
  });
  code = codeGenerator.finish(code);

  const names = [];
  const seen = {};
  function addName(n) {
    if (!n || seen[n]) return;
    seen[n] = true;
    names.push(n);
  }
  const map = workspace.getVariableMap && workspace.getVariableMap();
  if (map && map.getAllVariables) {
    map.getAllVariables().forEach((v) => {
      const id = v.getId ? v.getId() : v.id;
      try {
        addName(codeGenerator.getVariableName(id));
      } catch (e) {}
    });
  }
  let m;
  const assignRe = /(?:^|\n)\s*([A-Za-z_$][\w$]*)\s*=\s*engine\.createSprite/g;
  while ((m = assignRe.exec(code))) addName(m[1]);

  names.forEach((n) => {
    const re = new RegExp(
      "(^|\n)\s*(?:var|let|const)\s+" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\s*;\s*",
      "g"
    );
    code = code.replace(re, "$1");
  });
  if (names.length) {
    code = "var " + names.join(", ") + ";\n" + code;
  }
  return code;
}
