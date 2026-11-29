import { CATEGORIES } from './categories.js';
import { getBlocksByCategory, getBlockGraphicPath } from './blocks.js';
import { getProject, updateProject } from './storage.js';

const params = new URLSearchParams(window.location.search);
const projectId = params.get('project');
let project = getProject(projectId);

if (!project) {
  window.location.replace('./index.html');
  throw new Error('Project not found; redirecting to home.');
}

const titleEl = document.getElementById('project-title');
const tabsEl = document.getElementById('category-tabs');
const workspaceEl = document.querySelector('.workspace');
const canvas = document.getElementById('sim-canvas');
const ctx = canvas.getContext('2d');

const playBtn = document.getElementById('btn-play');
const stopBtn = document.getElementById('btn-stop');
const restartBtn = document.getElementById('btn-restart');

titleEl.textContent = project.name;
titleEl.title = 'Click to rename';

function commitTitle() {
  const next = titleEl.textContent.trim();
  if (!next) {
    titleEl.textContent = project.name;
    return;
  }
  if (next !== project.name) {
    project = updateProject(project.id, { name: next });
  }
}

titleEl.addEventListener('blur', commitTitle);
titleEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    titleEl.blur();
  } else if (e.key === 'Escape') {
    titleEl.textContent = project.name;
    titleEl.blur();
  }
});

let activeCategory = CATEGORIES[0].id;
let scriptsByCategory =
  project.scripts && typeof project.scripts === 'object' ? { ...project.scripts } : {};

function getCurrentScript() {
  if (!Array.isArray(scriptsByCategory[activeCategory])) {
    scriptsByCategory[activeCategory] = [];
  }
  return scriptsByCategory[activeCategory];
}

function saveScripts() {
  project = updateProject(project.id, { scripts: scriptsByCategory });
}

// Simulation state
const simState = {
  running: true,
  bgColor: '#000000',
  tilemap: false,
  cameraFollow: false,
  score: 0,
  life: 3,
  splashText: '',
  gameOver: false,
  controlsEnabled: false,
  controlSpeed: 100,
  vars: { speed: 80, item: 0 },
  sprite: {
    active: true,
    x: 68,
    y: 48,
    w: 16,
    h: 16,
    vx: 45,
    vy: 0,
    ay: 0,
    bounce: true,
    color: '#3b82f6',
    sayText: '',
  },
  lastLog: 'Simulator initialized',
  frameCount: 0,
};

const heldKeys = new Set();
let lastFrameTime = performance.now();

function updateSimButtons() {
  playBtn.classList.toggle('is-running', simState.running);
  playBtn.setAttribute('aria-pressed', String(simState.running));
  stopBtn.setAttribute('aria-pressed', String(!simState.running));

  const badge = document.getElementById('sim-status-badge');
  if (badge) {
    badge.textContent = simState.running ? 'RUNNING' : 'PAUSED';
    badge.classList.toggle('running', simState.running);
    badge.classList.toggle('stopped', !simState.running);
  }
}

function applyBlockAction(block) {
  const act = block.action || {};
  simState.lastLog = block.label;

  switch (act.type) {
    case 'spawn_sprite':
      simState.sprite = {
        active: true,
        x: act.x ?? 80,
        y: act.y ?? 60,
        w: 16,
        h: 16,
        vx: act.vx ?? 0,
        vy: act.vy ?? 0,
        ay: simState.sprite.ay,
        bounce: simState.sprite.bounce,
        color: act.color ?? '#2563eb',
        sayText: '',
      };
      break;
    case 'set_pos':
      simState.sprite.active = true;
      simState.sprite.x = act.x ?? 80;
      simState.sprite.y = act.y ?? 60;
      break;
    case 'set_vx':
      simState.sprite.active = true;
      simState.sprite.vx = act.vx ?? 0;
      break;
    case 'set_vy':
      simState.sprite.active = true;
      simState.sprite.vy = act.vy ?? 0;
      break;
    case 'set_bounce':
      simState.sprite.bounce = Boolean(act.bounce);
      break;
    case 'say':
      simState.sprite.active = true;
      simState.sprite.sayText = act.text || '';
      break;
    case 'destroy_sprite':
      simState.sprite.active = false;
      break;
    case 'set_controls':
      simState.controlsEnabled = Boolean(act.enabled);
      simState.controlSpeed = act.speed ?? 100;
      break;
    case 'button_a':
      simState.sprite.active = true;
      simState.sprite.vy = -85;
      simState.score += 1;
      break;
    case 'button_b':
      simState.sprite.active = true;
      simState.sprite.color = simState.sprite.color === '#3b82f6' ? '#ef4444' : '#3b82f6';
      simState.sprite.sayText = 'B!';
      break;
    case 'on_start':
      simState.splashText = 'Start!';
      break;
    case 'on_update':
      simState.frameCount += 1;
      break;
    case 'change_score':
      simState.score += act.delta ?? 1;
      break;
    case 'set_life':
      simState.life = act.life ?? 3;
      break;
    case 'splash':
      simState.splashText = act.text || '';
      break;
    case 'game_over':
      simState.gameOver = true;
      simState.splashText = 'GAME OVER';
      break;
    case 'set_bg':
      simState.bgColor = act.color || '#000000';
      break;
    case 'set_tilemap':
      simState.tilemap = Boolean(act.enabled);
      break;
    case 'camera_follow':
      simState.cameraFollow = Boolean(act.enabled);
      break;
    case 'set_gravity':
      simState.sprite.ay = act.ay ?? 0;
      break;
    case 'set_var':
      simState.vars[act.name] = act.value;
      break;
    case 'change_var':
      simState.vars[act.name] = (simState.vars[act.name] ?? 0) + (act.delta ?? 0);
      break;
    case 'reset_round':
      simState.score = 0;
      simState.life = 3;
      simState.gameOver = false;
      simState.splashText = '';
      simState.sprite.active = true;
      simState.sprite.x = 68;
      simState.sprite.y = 48;
      simState.sprite.vx = 0;
      simState.sprite.vy = 0;
      simState.sprite.sayText = '';
      break;
    default:
      break;
  }
}

function runScriptSequence(blocks) {
  blocks.forEach((b) => applyBlockAction(b));
}

function resetSim(autoStart = true) {
  simState.running = autoStart;
  simState.bgColor = '#000000';
  simState.tilemap = false;
  simState.cameraFollow = false;
  simState.score = 0;
  simState.life = 3;
  simState.splashText = '';
  simState.gameOver = false;
  simState.controlsEnabled = false;
  simState.controlSpeed = 100;
  simState.vars = { speed: 80, item: 0 };
  simState.sprite = {
    active: true,
    x: 68,
    y: 48,
    w: 16,
    h: 16,
    vx: 45,
    vy: 0,
    ay: 0,
    bounce: true,
    color: '#3b82f6',
    sayText: '',
  };
  simState.lastLog = 'Simulator reset';
  updateSimButtons();
}

function stepSim(dt) {
  if (!simState.running || simState.gameOver) return;
  simState.frameCount += 1;

  const sp = simState.sprite;
  if (!sp.active) return;

  if (simState.controlsEnabled) {
    let dx = 0;
    let dy = 0;
    if (heldKeys.has('ArrowLeft') || heldKeys.has('KeyA')) dx -= 1;
    if (heldKeys.has('ArrowRight') || heldKeys.has('KeyD')) dx += 1;
    if (heldKeys.has('ArrowUp') || heldKeys.has('KeyW')) dy -= 1;
    if (heldKeys.has('ArrowDown') || heldKeys.has('KeyS')) dy += 1;
    sp.vx = dx * simState.controlSpeed;
    sp.vy = dy * simState.controlSpeed;
  }

  sp.vy += sp.ay * dt;
  sp.x += sp.vx * dt;
  sp.y += sp.vy * dt;

  if (sp.bounce) {
    if (sp.x < 0) {
      sp.x = 0;
      sp.vx = Math.abs(sp.vx);
    } else if (sp.x + sp.w > canvas.width) {
      sp.x = canvas.width - sp.w;
      sp.vx = -Math.abs(sp.vx);
    }
    if (sp.y < 14) {
      sp.y = 14;
      sp.vy = Math.abs(sp.vy);
    } else if (sp.y + sp.h > canvas.height) {
      sp.y = canvas.height - sp.h;
      sp.vy = -Math.abs(sp.vy);
    }
  } else {
    sp.x = Math.max(0, Math.min(canvas.width - sp.w, sp.x));
    sp.y = Math.max(14, Math.min(canvas.height - sp.h, sp.y));
  }
}

function renderSim() {
  ctx.fillStyle = simState.bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (simState.tilemap) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= canvas.width; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(canvas.width, y + 0.5);
      ctx.stroke();
    }
  }

  const sp = simState.sprite;
  if (sp.active) {
    const drawX = Math.round(sp.x);
    const drawY = Math.round(sp.y);
    ctx.fillStyle = sp.color;
    ctx.fillRect(drawX, drawY, sp.w, sp.h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(drawX + 0.5, drawY + 0.5, sp.w - 1, sp.h - 1);

    if (sp.sayText) {
      ctx.font = '8px monospace';
      const textW = Math.min(90, Math.max(24, ctx.measureText(sp.sayText).width + 6));
      const bx = Math.max(2, Math.min(canvas.width - textW - 2, drawX - 4));
      const by = Math.max(14, drawY - 13);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx, by, textW, 11);
      ctx.strokeStyle = '#0f172a';
      ctx.strokeRect(bx + 0.5, by + 0.5, textW - 1, 10);
      ctx.fillStyle = '#0f172a';
      ctx.fillText(sp.sayText, bx + 3, by + 8);
    }
  }

  // HUD bar (Score & Lives)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(0, 0, canvas.width, 12);
  ctx.fillStyle = '#ffffff';
  ctx.font = '8px monospace';
  ctx.fillText(`SCORE:${simState.score}`, 4, 9);
  ctx.fillText(`LIFE:${simState.life}`, canvas.width - 42, 9);

  if (simState.splashText) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(20, 44, canvas.width - 40, 22);
    ctx.strokeStyle = '#ff7f27';
    ctx.strokeRect(20.5, 44.5, canvas.width - 41, 21);
    ctx.fillStyle = '#ffffff';
    ctx.font = '9px monospace';
    ctx.fillText(simState.splashText, 28, 58);
  }
}

function renderBlockElement(block, options = {}) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'visual-block';
  const cat = CATEGORIES.find((c) => c.id === block.category);
  el.style.setProperty('--block-bg', cat ? cat.color : '#3b82f6');
  el.style.backgroundImage = `url("${getBlockGraphicPath(block)}")`;
  el.title = block.summary || block.label;

  const icon = document.createElement('img');
  icon.className = 'visual-block-icon';
  icon.src = cat ? cat.icon : './assets/icons/categories/sprites.png';
  icon.alt = '';

  const label = document.createElement('span');
  label.className = 'visual-block-label';
  label.textContent = block.label;

  el.append(icon, label);

  if (options.showKind) {
    const badge = document.createElement('span');
    badge.className = 'visual-block-badge';
    badge.textContent = block.kind;
    el.appendChild(badge);
  }

  if (options.onClick) {
    el.addEventListener('click', options.onClick);
  }
  return el;
}

function renderWorkspace() {
  const catObj = CATEGORIES.find((c) => c.id === activeCategory) || CATEGORIES[0];
  const paletteBlocks = getBlocksByCategory(activeCategory);
  const currentScript = getCurrentScript();

  workspaceEl.innerHTML = `
    <img class="workspace-corner top-left" src="./assets/images/ui/corner-bracket.png" alt="">
    <img class="workspace-corner top-right" src="./assets/images/ui/corner-bracket.png" alt="">
    <img class="workspace-corner bottom-left" src="./assets/images/ui/corner-bracket.png" alt="">
    <img class="workspace-corner bottom-right" src="./assets/images/ui/corner-bracket.png" alt="">
    <div class="workspace-split">
      <section class="palette-pane" aria-label="Block palette">
        <div class="palette-head">
          <div class="palette-title-wrap">
            <img src="${catObj.icon}" alt="">
            <span class="palette-title">${catObj.label} Blocks</span>
          </div>
          <span class="palette-count">${paletteBlocks.length}</span>
        </div>
        <div class="palette-list" id="palette-list"></div>
      </section>
      <section class="script-pane" aria-label="Active workspace script">
        <div class="script-head">
          <span class="script-title">Workspace Script (${currentScript.length})</span>
          <button type="button" class="script-clear-btn" id="btn-clear-script">
            <img src="./assets/icons/delete.png" alt="">
            <span>Clear</span>
          </button>
        </div>
        <div class="script-list" id="script-list"></div>
      </section>
    </div>
  `;

  const paletteList = document.getElementById('palette-list');
  paletteBlocks.forEach((block) => {
    const blockBtn = renderBlockElement(block, {
      showKind: true,
      onClick: () => {
        currentScript.push({
          instanceId: `${block.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          blockId: block.id,
        });
        saveScripts();
        applyBlockAction(block);
        renderWorkspace();
      },
    });
    paletteList.appendChild(blockBtn);
  });

  const scriptList = document.getElementById('script-list');
  if (currentScript.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'script-empty';
    empty.textContent = `Click any ${catObj.label} block on the left to add it to your script and test it in the simulator.`;
    scriptList.appendChild(empty);
  } else {
    currentScript.forEach((item, idx) => {
      const blockDef = getBlocksByCategory(activeCategory).find((b) => b.id === item.blockId);
      if (!blockDef) return;

      const row = document.createElement('div');
      row.className = 'script-item';

      const blockNode = renderBlockElement(blockDef, {
        onClick: () => applyBlockAction(blockDef),
      });

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'script-remove-btn';
      removeBtn.title = 'Remove block';
      removeBtn.setAttribute('aria-label', `Remove ${blockDef.label}`);
      removeBtn.innerHTML = '<img src="./assets/icons/delete.png" alt="">';
      removeBtn.addEventListener('click', () => {
        currentScript.splice(idx, 1);
        saveScripts();
        renderWorkspace();
      });

      row.append(blockNode, removeBtn);
      scriptList.appendChild(row);
    });
  }

  const clearBtn = document.getElementById('btn-clear-script');
  clearBtn.addEventListener('click', () => {
    scriptsByCategory[activeCategory] = [];
    saveScripts();
    renderWorkspace();
  });
}

function renderTabs() {
  tabsEl.innerHTML = '';
  for (const cat of CATEGORIES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tab' + (cat.id === activeCategory ? ' active' : '');
    btn.style.setProperty('--cat-color', cat.color);
    btn.style.setProperty('--cat-tint', cat.tint);
    btn.setAttribute('aria-pressed', String(cat.id === activeCategory));

    const bar = document.createElement('span');
    bar.className = 'tab-bar';
    bar.setAttribute('aria-hidden', 'true');

    const img = document.createElement('img');
    img.src = cat.icon;
    img.alt = '';

    const label = document.createElement('span');
    label.textContent = cat.label;

    btn.append(bar, img, label);
    btn.addEventListener('click', () => {
      activeCategory = cat.id;
      renderTabs();
      renderWorkspace();
    });
    tabsEl.appendChild(btn);
  }
}

playBtn.addEventListener('click', () => {
  simState.running = true;
  simState.gameOver = false;
  updateSimButtons();
  const currentBlocks = getCurrentScript()
    .map((item) => getBlocksByCategory(activeCategory).find((b) => b.id === item.blockId))
    .filter(Boolean);
  runScriptSequence(currentBlocks);
});

stopBtn.addEventListener('click', () => {
  simState.running = false;
  updateSimButtons();
});

restartBtn.addEventListener('click', () => {
  resetSim(true);
  const currentBlocks = getCurrentScript()
    .map((item) => getBlocksByCategory(activeCategory).find((b) => b.id === item.blockId))
    .filter(Boolean);
  runScriptSequence(currentBlocks);
});

// D-pad & A/B simulator button support
document.querySelectorAll('.dpad-btn').forEach((btn) => {
  const dir = btn.dataset.dir;
  const keyMap = {
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
  };
  const keyName = keyMap[dir];
  if (!keyName) return;

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    heldKeys.add(keyName);
    simState.controlsEnabled = false;
    simState.sprite.active = true;
    if (dir === 'left') simState.sprite.vx = -simState.controlSpeed;
    if (dir === 'right') simState.sprite.vx = simState.controlSpeed;
    if (dir === 'up') simState.sprite.vy = -simState.controlSpeed;
    if (dir === 'down') simState.sprite.vy = simState.controlSpeed;
  });

  const releaseDir = () => {
    heldKeys.delete(keyName);
    if ((dir === 'left' || dir === 'right') && !heldKeys.has('ArrowLeft') && !heldKeys.has('ArrowRight')) {
      simState.sprite.vx = 0;
    }
    if ((dir === 'up' || dir === 'down') && !heldKeys.has('ArrowUp') && !heldKeys.has('ArrowDown')) {
      simState.sprite.vy = 0;
    }
  };

  btn.addEventListener('pointerup', releaseDir);
  btn.addEventListener('pointerleave', releaseDir);
  btn.addEventListener('pointercancel', releaseDir);
});

const btnA = document.querySelector('.ab-btn.a');
const btnB = document.querySelector('.ab-btn.b');
if (btnA) {
  btnA.addEventListener('click', () => {
    simState.sprite.active = true;
    simState.sprite.vy = -85;
    simState.score += 1;
  });
}
if (btnB) {
  btnB.addEventListener('click', () => {
    simState.sprite.active = true;
    simState.sprite.color = simState.sprite.color === '#3b82f6' ? '#ef4444' : '#3b82f6';
    simState.sprite.sayText = 'B!';
  });
}

window.addEventListener('keydown', (e) => {
  if (document.activeElement === titleEl) return;
  heldKeys.add(e.code);
});

window.addEventListener('keyup', (e) => {
  heldKeys.delete(e.code);
});

function loop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  stepSim(dt);
  renderSim();
  requestAnimationFrame(loop);
}

renderTabs();
renderWorkspace();
updateSimButtons();
requestAnimationFrame(loop);
