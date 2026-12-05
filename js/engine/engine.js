const SCREEN_W = 160;
const SCREEN_H = 120;
const STEP = 1 / 60;
const STOP_SIGNAL = { stopped: true };

const KEY_MAP = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  KeyZ: "A",
  Space: "A",
  KeyX: "B",
  Enter: "B"
};

const SPRITE_PROPS = ["x", "y", "z", "vx", "vy", "width", "height"];
const SPRITE_SET_PROPS = ["x", "y", "z", "vx", "vy"];
const SPRITE_FLAGS = ["stayInScreen", "bounceOnWall"];

class Sprite {
  constructor(id, imageId, kind) {
    this.id = id;
    this.kind = kind;
    this.image = getImage(imageId);
    this.width = (this.image && (this.image.naturalWidth || this.image.width)) || 16;
    this.height = (this.image && (this.image.naturalHeight || this.image.height)) || 16;
    this.x = SCREEN_W / 2;
    this.y = SCREEN_H / 2;
    this.vx = 0;
    this.vy = 0;
    this.stayInScreen = false;
    this.bounceOnWall = false;
    this.control = null;
    this.destroyed = false;
  }

  overlaps(other) {
    return (
      Math.abs(this.x - other.x) * 2 < this.width + other.width &&
      Math.abs(this.y - other.y) * 2 < this.height + other.height
    );
  }
}

class Engine {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.ctx.imageSmoothingEnabled = false;
    this.hooks = hooks || {};
    this.runId = 0;
    this.running = false;
    this.frameHandle = null;
    this.lastTime = 0;
    this.accumulator = 0;
    this.lastYield = 0;
    this.nextSpriteId = 1;
    this.reset();
    this.render();

    window.addEventListener("keydown", (e) => this.onKey(e, true));
    window.addEventListener("keyup", (e) => this.onKey(e, false));
    this.onPointer = this.onPointer.bind(this);
    this.canvas.style.touchAction = "none";
    this.canvas.addEventListener("pointerdown", this.onPointer);
    this.canvas.addEventListener("pointermove", this.onPointer);
    this.canvas.addEventListener("pointerup", this.onPointer);
    this.canvas.addEventListener("pointercancel", this.onPointer);
    this.loop = this.loop.bind(this);
  }

  reset() {
    this.sprites = [];
    this.startHandlers = [];
    this.foreverHandlers = [];
    this.updateHandlers = [];
    this.intervalHandlers = [];
    this.buttonHandlers = [];
    this.overlapHandlers = [];
    this.touching = new Set();
    this.pressed = {};
    this.pointer = { x: 0, y: 0, isDown: false, justPressed: false, justReleased: false };
    this.clickHandlers = [];
    this.background = "#000000";
    this.backgroundImage = null;
    this.tilemap = null;
    this.camera = { x: 0, y: 0, target: null };
    this.score = 0;
    this.life = 3;
    this.showScore = false;
    this.showLife = false;
    this.over = null;
    this.definedKinds = new Set(["Player", "Enemy", "Food", "Projectile"]);
    this.lists = {};
    this.vars = {};
  }

  clear() {
    this.stop();
    this.reset();
    this.render();
  }

  run(code) {
    this.stop();
    this.reset();
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    const main = new AsyncFunction("engine", code);
    this.runId += 1;
    this.running = true;
    this.lastYield = performance.now();
    const api = new GameApi(this, this.runId);
    const run = this.runId;

    this.lastTime = performance.now();
    this.accumulator = 0;
    this.frameHandle = requestAnimationFrame(this.loop);

    Promise.resolve()
      .then(() => main(api))
      .then(async () => {
        if (run !== this.runId) return;
        for (const fn of this.startHandlers) {
          if (run !== this.runId) return;
          await this.launch(fn, []);
        }
        if (run !== this.runId) return;
        this.foreverHandlers.forEach((fn) => this.startForever(fn, run));
      })
      .catch((e) => this.handleError(e, run));
    this.render();
  }

  stop() {
    this.runId += 1;
    this.running = false;
    if (this.frameHandle) cancelAnimationFrame(this.frameHandle);
    this.frameHandle = null;
  }

  finish() {
    this.stop();
    this.render();
    if (this.hooks.onEnd) this.hooks.onEnd();
  }

  handleError(e, run) {
    if (e === STOP_SIGNAL || run !== this.runId) return;
    console.error(e);
    this.stop();
    this.render();
    if (this.hooks.onError) this.hooks.onError(e && e.message ? e.message : String(e));
  }

  launch(fn, args) {
    const run = this.runId;
    return Promise.resolve()
      .then(() => fn.apply(null, args))
      .catch((e) => this.handleError(e, run));
  }

  launchOnce(handler, args) {
    if (handler.busy) return;
    handler.busy = true;
    this.launch(handler.fn, args).then(() => {
      handler.busy = false;
    });
  }

  startForever(fn, run) {
    const loopForever = async () => {
      while (run === this.runId && !this.over) {
        await fn();
        await new Promise((resolve) => setTimeout(resolve, 16));
      }
    };
    loopForever().catch((e) => this.handleError(e, run));
  }

  loop(now) {
    if (!this.running) return;
    const elapsed = Math.min(0.1, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.accumulator += elapsed;
    while (this.accumulator >= STEP && this.running) {
      this.step(STEP);
      this.accumulator -= STEP;
    }
    this.render();
    if (this.running) this.frameHandle = requestAnimationFrame(this.loop);
  }

  step(dt) {
    this.sprites.forEach((s) => {
      if (s.control) {
        const dx = (this.pressed.right ? 1 : 0) - (this.pressed.left ? 1 : 0);
        const dy = (this.pressed.down ? 1 : 0) - (this.pressed.up ? 1 : 0);
        if (s.control.vx) s.vx = dx * s.control.vx;
        if (s.control.vy) s.vy = dy * s.control.vy;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      this.applyWalls(s);
    });

    if (this.camera.target && !this.camera.target.destroyed) {
      this.camera.x = this.camera.target.x;
      this.camera.y = this.camera.target.y;
    }
    this.checkOverlaps();

    this.updateHandlers.forEach((h) => this.launchOnce(h, []));
    this.intervalHandlers.forEach((h) => {
      h.elapsed += dt * 1000;
      if (h.elapsed >= h.ms) {
        h.elapsed = 0;
        this.launchOnce(h, []);
      }
    });

    this.sprites = this.sprites.filter((s) => !s.destroyed);
    this.pointer.justPressed = false;
    this.pointer.justReleased = false;
  }

  applyWalls(s) {
    const halfW = s.width / 2;
    const halfH = s.height / 2;
    if (s.bounceOnWall) {
      if (s.x < halfW) {
        s.x = halfW;
        s.vx = Math.abs(s.vx);
      } else if (s.x > SCREEN_W - halfW) {
        s.x = SCREEN_W - halfW;
        s.vx = -Math.abs(s.vx);
      }
      if (s.y < halfH) {
        s.y = halfH;
        s.vy = Math.abs(s.vy);
      } else if (s.y > SCREEN_H - halfH) {
        s.y = SCREEN_H - halfH;
        s.vy = -Math.abs(s.vy);
      }
    }
    if (s.stayInScreen) {
      s.x = Math.min(SCREEN_W - halfW, Math.max(halfW, s.x));
      s.y = Math.min(SCREEN_H - halfH, Math.max(halfH, s.y));
    }
  }

  checkOverlaps() {
    this.overlapHandlers.forEach((h, index) => {
      this.sprites.forEach((a) => {
        if (a.destroyed || a.kind !== h.kindA) return;
        this.sprites.forEach((b) => {
          if (b.destroyed || b === a || b.kind !== h.kindB) return;
          const key = index + ":" + a.id + ":" + b.id;
          if (a.overlaps(b)) {
            if (!this.touching.has(key)) {
              this.touching.add(key);
              this.launch(h.fn, [a, b]);
            }
          } else {
            this.touching.delete(key);
          }
        });
      });
    });
  }


  canvasToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * SCREEN_W;
    const y = ((clientY - rect.top) / rect.height) * SCREEN_H;
    const camX = this.camera && this.camera.target && !this.camera.target.destroyed
      ? Math.round(this.camera.x - SCREEN_W / 2)
      : 0;
    const camY = this.camera && this.camera.target && !this.camera.target.destroyed
      ? Math.round(this.camera.y - SCREEN_H / 2)
      : 0;
    return { x: x + camX, y: y + camY, screenX: x, screenY: y };
  }

  spriteAt(worldX, worldY) {
    let hit = null;
    this.sprites.forEach((s) => {
      if (s.destroyed) return;
      const halfW = s.width / 2;
      const halfH = s.height / 2;
      if (worldX >= s.x - halfW && worldX <= s.x + halfW && worldY >= s.y - halfH && worldY <= s.y + halfH) {
        if (!hit || (s.z || 0) >= (hit.z || 0)) hit = s;
      }
    });
    return hit;
  }

  onPointer(e) {
    if (!this.running) return;
    e.preventDefault();
    const pos = this.canvasToWorld(e.clientX, e.clientY);
    this.pointer.x = pos.x;
    this.pointer.y = pos.y;
    if (e.type === "pointerdown") {
      this.pointer.isDown = true;
      this.pointer.justPressed = true;
      try { this.canvas.setPointerCapture(e.pointerId); } catch (err) {}
      const hit = this.spriteAt(pos.x, pos.y);
      this.clickHandlers.forEach((h) => {
        if (h.kind && (!hit || hit.kind !== h.kind)) return;
        this.launch(h.fn, hit ? [hit] : []);
      });
      if (hit) {
        this.pressed.A = true;
        this.buttonHandlers.forEach((h) => {
          if (h.button === "A" && h.action === "pressed") this.launch(h.fn, []);
        });
      }
    } else if (e.type === "pointermove") {
      if (this.pointer.isDown) {
        this.pointer.x = pos.x;
        this.pointer.y = pos.y;
      }
    } else if (e.type === "pointerup" || e.type === "pointercancel") {
      if (this.pointer.isDown) {
        this.pointer.isDown = false;
        this.pointer.justReleased = true;
        if (this.pressed.A) {
          this.pressed.A = false;
          this.buttonHandlers.forEach((h) => {
            if (h.button === "A" && h.action === "released") this.launch(h.fn, []);
          });
        }
      }
    }
  }

  onKey(e, down) {
    const aliases = { space: "A", enter: "B", shift: "shift", control: "ctrl", ctrl: "ctrl", alt: "alt", arrowleft: "left", arrowright: "right", arrowup: "up", arrowdown: "down", " ": "A" };
    const mapped = KEY_MAP[e.code] || aliases[String(e.key || "").toLowerCase()] || null;
    const raw = e.key && e.key.length === 1 ? e.key.toLowerCase() : String(e.key || "").toLowerCase();
    const buttons = Array.from(new Set([mapped, raw].filter(Boolean)));
    if (!buttons.length || !this.running) return;
    const target = e.target;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
    e.preventDefault();
    if (e.repeat) return;
    const action = down ? "pressed" : "released";
    const changed = buttons.filter((button) => !!this.pressed[button] !== down);
    buttons.forEach((button) => { this.pressed[button] = down; });
    if (!changed.length || this.over) return;
    this.buttonHandlers.forEach((h) => {
      if (buttons.includes(h.button) && h.action === action) this.launch(h.fn, []);
    });
  }

  gameOver(win) {
    if (this.over) return;
    this.over = { win: !!win };
    this.finish();
  }

  render() {
    const ctx = this.ctx;
    ctx.fillStyle = this.background;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    const camX = this.camera && this.camera.target && !this.camera.target.destroyed
      ? Math.round(this.camera.x - SCREEN_W / 2)
      : 0;
    const camY = this.camera && this.camera.target && !this.camera.target.destroyed
      ? Math.round(this.camera.y - SCREEN_H / 2)
      : 0;

    function sourceSize(img) {
      if (!img) return { w: 0, h: 0 };
      const w = img.naturalWidth || img.width || 0;
      const h = img.naturalHeight || img.height || 0;
      return { w: w, h: h };
    }

    if (this.backgroundImage) {
      const sz = sourceSize(this.backgroundImage);
      if (sz.w) ctx.drawImage(this.backgroundImage, 0, 0, SCREEN_W, SCREEN_H);
    }

    if (this.tilemap && this.tilemap.image) {
      const img = this.tilemap.image;
      const sz = sourceSize(img);
      if (sz.w) ctx.drawImage(img, -camX, -camY);
    }

    this.sprites.forEach((s) => {
      if (s.destroyed) return;
      const img = s.image;
      if (!img) return;
      const sz = sourceSize(img);
      if (sz.w) {
        s.width = sz.w;
        s.height = sz.h;
      }
      if (!sz.w) return;
      if (img.complete === false) return;
      ctx.drawImage(img, Math.round(s.x - s.width / 2 - camX), Math.round(s.y - s.height / 2 - camY));
    });

    if (this.showScore) {
      const text = String(this.score);
      const x = SCREEN_W - 2 - tinyTextWidth(text, 1);
      drawTinyText(ctx, text, x + 1, 3, "#000000", 1);
      drawTinyText(ctx, text, x, 2, "#ffffff", 1);
    }

    if (this.showLife) {
      drawTinyHeart(ctx, 3, 3, "#000000");
      drawTinyHeart(ctx, 2, 2, "#ee3b4a");
      drawTinyText(ctx, String(this.life), 9, 3, "#000000", 1);
      drawTinyText(ctx, String(this.life), 8, 2, "#ffffff", 1);
    }

    if (this.over) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      const title = this.over.win ? "YOU WIN!" : "GAME OVER";
      const tx = Math.round((SCREEN_W - tinyTextWidth(title, 2)) / 2);
      drawTinyText(ctx, title, tx, 46, this.over.win ? "#ffd32a" : "#ee3b4a", 2);
      if (this.showScore) {
        const line = "SCORE " + this.score;
        const lx = Math.round((SCREEN_W - tinyTextWidth(line, 1)) / 2);
        drawTinyText(ctx, line, lx, 64, "#ffffff", 1);
      }
    }
  }
}

class GameApi {
  constructor(engine, runId) {
    this.engine = engine;
    this.runId = runId;
  }

  get vars() {
    return this.alive().vars;
  }

  alive() {
    if (this.runId !== this.engine.runId) throw STOP_SIGNAL;
    return this.engine;
  }

  sprite(value) {
    this.alive();
    if (!value || !(value instanceof Sprite)) {
      throw new Error("This sprite is empty. Use the set sprite block first.");
    }
    return value;
  }

  number(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  onStart(fn) {
    this.alive().startHandlers.push(fn);
  }

  onForever(fn) {
    this.alive().foreverHandlers.push(fn);
  }

  onUpdate(fn) {
    this.alive().updateHandlers.push({ fn: fn, busy: false });
  }

  onUpdateInterval(ms, fn) {
    this.alive().intervalHandlers.push({
      fn: fn,
      ms: Math.max(1, this.number(ms)),
      elapsed: 0,
      busy: false
    });
  }

  onButton(button, action, fn) {
    this.alive().buttonHandlers.push({ button: button, action: action, fn: fn });
  }

  onOverlap(kindA, kindB, fn) {
    this.alive().overlapHandlers.push({ kindA: kindA, kindB: kindB, fn: fn });
  }

  onSpriteClick(kind, fn) {
    this.alive().clickHandlers.push({ kind: kind || "", fn: fn });
  }

  pointerX() {
    return this.alive().pointer.x;
  }

  pointerY() {
    return this.alive().pointer.y;
  }

  pointerIsDown() {
    return !!this.alive().pointer.isDown;
  }


  createSprite(imageId, kind) {
    const engine = this.alive();
    const sprite = new Sprite(engine.nextSpriteId++, imageId, kind);
    engine.sprites.push(sprite);
    return sprite;
  }

  setPosition(sprite, x, y) {
    const s = this.sprite(sprite);
    s.x = this.number(x);
    s.y = this.number(y);
  }

  follow(sprite, target) {
    const s = this.sprite(sprite);
    if (target instanceof Sprite) s.followTarget = target;
  }

  cameraFollow(sprite) {
    this.alive().camera.target = this.sprite(sprite);
  }

  setBackgroundImage(id) {
    this.alive().backgroundImage = getImage(id);
  }

  setTilemap(id, size) {
    this.alive().tilemap = { image: getImage(id), size: Math.max(4, this.number(size) || 16) };
  }

  createList(name) {
    this.alive().lists[String(name)] = [];
  }

  listAdd(name, value) {
    const engine = this.alive();
    if (!engine.lists[name]) engine.lists[name] = [];
    engine.lists[name].push(value);
  }

  listGet(name, index) {
    const list = this.alive().lists[name] || [];
    return list[Math.floor(this.number(index))];
  }

  listLength(name) {
    return (this.alive().lists[name] || []).length;
  }

  defineKind(kind) {
    this.alive().definedKinds.add(String(kind));
  }

  destroy(sprite) {
    this.sprite(sprite).destroyed = true;
  }

  moveWithButtons(sprite, vx, vy) {
    this.sprite(sprite).control = { vx: this.number(vx), vy: this.number(vy) };
  }

  setProp(sprite, prop, value) {
    if (SPRITE_SET_PROPS.indexOf(prop) < 0) return;
    this.sprite(sprite)[prop] = this.number(value);
  }

  changeProp(sprite, prop, by) {
    if (SPRITE_SET_PROPS.indexOf(prop) < 0) return;
    const s = this.sprite(sprite);
    s[prop] += this.number(by);
  }

  getProp(sprite, prop) {
    if (SPRITE_PROPS.indexOf(prop) < 0) return 0;
    return this.sprite(sprite)[prop];
  }

  setFlag(sprite, flag, on) {
    if (SPRITE_FLAGS.indexOf(flag) < 0) return;
    this.sprite(sprite)[flag] = !!on;
  }

  isPressed(button) {
    return !!this.alive().pressed[button];
  }

  setBackground(color) {
    this.alive().background = String(color);
  }

  setScore(value) {
    const e = this.alive();
    e.score = this.number(value);
    e.showScore = true;
  }

  changeScore(by) {
    const e = this.alive();
    e.score += this.number(by);
    e.showScore = true;
  }

  getScore() {
    return this.alive().score;
  }

  setLife(value) {
    const e = this.alive();
    e.life = this.number(value);
    e.showLife = true;
    if (e.life <= 0) e.gameOver(false);
  }

  changeLife(by) {
    const e = this.alive();
    e.life += this.number(by);
    e.showLife = true;
    if (e.life <= 0) e.gameOver(false);
  }

  getLife() {
    return this.alive().life;
  }

  gameOver(win) {
    this.alive().gameOver(win);
  }

  pause(ms) {
    const engine = this.alive();
    const run = this.runId;
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (run === engine.runId) {
          resolve();
        } else {
          reject(STOP_SIGNAL);
        }
      }, Math.max(0, this.number(ms)));
    });
  }

  async tick() {
    const engine = this.alive();
    if (performance.now() - engine.lastYield > 8) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      this.alive();
      engine.lastYield = performance.now();
    }
  }
}
