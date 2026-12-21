// The player's hands: gamepad, touch and keyboard/mouse behind one small interface.
//   input.update(dt) once per frame, first; then read .move, .look and .pressed(action).
import { ActionState, SOURCE } from './actions.js';
import { KEYS, Keys } from './keys.js';
import { clamp, curveVector } from './math.js';
import { Pads } from './pads.js';
import { TouchTracker, TouchView } from './touch.js';

const PAD_YAW = 2.5, PAD_PITCH = 1.7; // radians per second at full tilt
const RUSH = 0.35, RUSH_AFTER = 0.35, RUSH_IN = 0.5; // turning speeds up a little when the stick is kept at its rim
const KEY_YAW = 1.9, KEY_PITCH = 1.3;
const DRAG = 0.0052; // radians per CSS px for a finger: half a phone screen is a good quarter turn
const MOUSE = 0.0042;
const CLICK_PX = 5;

export class Input {
  /**
   * @param {object} o
   * @param {EventTarget} o.surface the element that receives looking and walking touches and mouse drags (the canvas)
   * @param {HTMLElement|null} o.touchRoot where the on-screen controls are drawn: same size as the surface, on top of it
   * @param {object} o.settings live settings: lookSpeed, invertY, rumble are read every frame
   */
  constructor({ surface, touchRoot = null, settings, win = globalThis.window }) {
    this.surface = surface; this.settings = settings; this.win = win;
    this.move = { x: 0, y: 0 }; // y = 1 is forward
    this.look = { x: 0, y: 0 }; // radians this frame, +x right, +y up
    this.onDeviceChange = null;
    this.actions = new ActionState();
    this.pads = new Pads(() => win.navigator.getGamepads?.() ?? null);
    this.keys = new Keys();
    this.tracker = new TouchTracker();
    this.canTouch = (win.navigator.maxTouchPoints ?? 0) > 0;
    this.device = this.canTouch && win.matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'keyboard';
    this._fallback = this.device; // what to go back to when a pad disappears
    this._padUsed = true; // false after a key press on a desktop, until the pad is used again
    this._reader = null;
    this._wanted = true; this._screen = false; this.touchVisible = false;
    this._vel = { x: 0, y: 0 }; this._v = { x: 0, y: 0 }; this._rim = 0;
    this._stickDir = null;
    this._mouse = { down: false, x: 0, y: 0, sx: 0, sy: 0, far: 0, dx: 0, dy: 0 };
    this._padBack = this._phoneBack = -1e9;
    this._abort = new AbortController();
    this.view = touchRoot ? new TouchView(touchRoot, (action, on) => { if (this.device === 'touch' || !on) this.actions.set(action, SOURCE.touch, on); }) : null;
    this._listen();
    this._applyVisible();
  }

  // ---- what the game reads

  pressed(action) { return this.actions.pressed(action); }
  held(action) { return this.actions.held(action); }

  setTouchVisible(on) { this._wanted = !!on; if (!on) this._dropTouches(); this._applyVisible(); }

  /** strength 0..1. Uses the pad's motors, or the phone's when playing by touch. */
  rumble(strength = 0.5, ms = 60) {
    const k = clamp(strength, 0, 1) * clamp(Number(this.settings?.rumble ?? 1), 0, 1);
    if (!(k > 0) || !(ms > 0)) return;
    try {
      if (this.device === 'gamepad') {
        const pad = this._reader?.pad;
        const motor = pad?.vibrationActuator ?? pad?.hapticActuators?.[0];
        if (motor?.playEffect) motor.playEffect('dual-rumble', { startDelay: 0, duration: ms, weakMagnitude: k, strongMagnitude: k * 0.6 })?.catch?.(() => {});
        else motor?.pulse?.(k, ms)?.catch?.(() => {});
      } else if (this.device === 'touch' && this.win.navigator.userActivation?.hasBeenActive !== false) this.win.navigator.vibrate?.(Math.max(8, Math.round(ms * k)));
    } catch { /* no motors */ }
  }

  // ---- for the UI

  /** A screen opened or closed: hides the touch controls. Fingers already down are kept, so a thumb on the stick walks on afterwards. */
  setScreenOpen(on) { this._screen = !!on; this._applyVisible(); }
  consumeAll() { this.actions.consumeAll(); }
  setHint(on) { this.view?.hint(!!on); }
  /** The phone's own Back button. Some Androids report a pad's B as Back as well: whichever comes first counts, once. */
  systemBack() { const t = this.win.performance.now(); if (t - this._padBack > 500) { this._phoneBack = t; this.actions.press('back'); } }

  // ---- once per frame

  update(dt) {
    dt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.1);
    const reader = this.pads.update(dt);
    if (reader !== this._reader) { this._reader = reader; this._letGoOfPad(); this._padUsed = true; }
    if (reader?.active) this._padUsed = true;
    this._setDevice(reader && this._padUsed ? 'gamepad' : this._fallback);
    this.move.x = this.move.y = this.look.x = this.look.y = 0;
    if (reader) this._readPad(reader, dt);
    if (this.device === 'touch') this._readTouch();
    if (this.device !== 'gamepad') this._readKeys(dt);
    const m = Math.hypot(this.move.x, this.move.y);
    if (m > 1) { this.move.x /= m; this.move.y /= m; }
    const speed = clamp(Number(this.settings?.lookSpeed ?? 1) || 1, 0.05, 5);
    this.look.x *= speed; this.look.y *= this.settings?.invertY ? -speed : speed;
    this.actions.tick(dt);
    if (this.touchVisible) this.view?.update(this.tracker);
  }

  _readPad(r, dt) {
    const a = this.actions;
    if (r.back && !a.held('back')) { this._padBack = this.win.performance.now(); if (this._padBack - this._phoneBack < 300) a.hold('back', SOURCE.pad); }
    a.set('interact', SOURCE.pad, r.interact); a.set('back', SOURCE.pad, r.back); a.set('journal', SOURCE.pad, r.journal);
    a.set('up', SOURCE.pad, r.up); a.set('down', SOURCE.pad, r.down); a.set('left', SOURCE.pad, r.left); a.set('right', SOURCE.pad, r.right);
    this._stickToDirection(r.move);
    if (this.device !== 'gamepad') return;
    this.move.x = r.move.x; this.move.y = r.move.y;
    const v = this._v, tilt = Math.hypot(r.look.x, r.look.y);
    v.x = r.look.x; v.y = r.look.y; curveVector(v);
    this._rim = tilt > 0.97 ? Math.min(RUSH_AFTER + RUSH_IN, this._rim + dt) : 0;
    const rush = 1 + RUSH * clamp((this._rim - RUSH_AFTER) / RUSH_IN, 0, 1);
    this._ease(v.x * rush * PAD_YAW, v.y * PAD_PITCH, dt);
  }

  /** Eases the turning speed: takes the grain out of the stick, but stops quickly. */
  _ease(yaw, pitch, dt) {
    const v = this._vel, k = 1 - Math.exp(-dt / (yaw === 0 && pitch === 0 ? 0.02 : 0.035));
    v.x += (yaw - v.x) * k; v.y += (pitch - v.y) * k;
    if (yaw === 0 && Math.abs(v.x) < 0.01) v.x = 0;
    if (pitch === 0 && Math.abs(v.y) < 0.01) v.y = 0;
    this.look.x += v.x * dt; this.look.y += v.y * dt;
  }

  /** The left stick doubles as a d-pad: on past 0.6, off below 0.35, one direction at a time. */
  _stickToDirection({ x, y }) {
    const ax = Math.abs(x), ay = Math.abs(y), m = Math.max(ax, ay);
    let d = this._stickDir;
    if (m < 0.35) d = null;
    else if (m > 0.6) { const side = ax > ay * (d === 'left' || d === 'right' ? 0.8 : 1.25); d = side ? (x > 0 ? 'right' : 'left') : y > 0 ? 'up' : 'down'; }
    if (d === this._stickDir) return;
    if (this._stickDir) this.actions.set(this._stickDir, SOURCE.stick, false);
    if (d) this.actions.set(d, SOURCE.stick, true);
    this._stickDir = d;
  }

  _readTouch() {
    const t = this.tracker, v = t.readStick(this._v);
    this.move.x += v.x; this.move.y += v.y;
    this.look.x += t.dx * DRAG; this.look.y -= t.dy * DRAG;
    t.dx = t.dy = 0;
  }

  _readKeys(dt) {
    const k = this.keys, m = this._mouse;
    this.move.x += k.move.x; this.move.y += k.move.y;
    this._ease(k.look.x * KEY_YAW, k.look.y * KEY_PITCH, dt);
    this.look.x += m.dx * MOUSE; this.look.y -= m.dy * MOUSE;
    m.dx = m.dy = 0;
  }

  // ---- devices

  _setDevice(d) {
    if (d === this.device) return;
    this.device = d;
    if (d !== 'touch') this._dropTouches();
    this._applyVisible();
    this.onDeviceChange?.(d);
  }

  _applyVisible() {
    this.touchVisible = this.device === 'touch' && this._wanted && !this._screen;
    this.view?.show(this.touchVisible);
  }

  _letGoOfPad() {
    this.actions.releaseSource(SOURCE.pad); this.actions.releaseSource(SOURCE.stick);
    this._stickDir = null; this._vel.x = this._vel.y = 0; this._rim = 0;
  }

  _dropTouches() { this.tracker.clear(); this.actions.releaseSource(SOURCE.touch); }

  _letGoOfAll() {
    this.keys.clear(); this.actions.releaseSource(SOURCE.key);
    this._dropTouches(); // a pad is polled, so it cannot get stuck, and letting go here would press its held buttons again
    this._vel.x = this._vel.y = 0;
    this._mouse.down = false; this._mouse.dx = this._mouse.dy = 0;
  }

  _listen() {
    const { win, surface } = this, doc = win.document, signal = this._abort.signal;
    const on = (target, type, fn, passive = true) => target.addEventListener(type, fn, { signal, passive });
    const now = () => win.performance.now();

    on(win, 'keydown', (e) => {
      const k = KEYS[e.code];
      if (!k || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? '')) return;
      e.preventDefault();
      if (e.repeat || (this._reader && this.canTouch)) return; // Android also sends a pad's buttons as key presses
      this._padUsed = false; this._fallback = 'keyboard';
      this.keys.set(e.code, true); this.actions.set(k[0], SOURCE.key, false); this.actions.set(k[0], SOURCE.key, true);
    }, false);
    on(win, 'keyup', (e) => {
      const k = KEYS[e.code];
      if (!k || !this.keys.down.has(e.code)) return;
      this.keys.set(e.code, false);
      if (!this.keys.holds(k[0])) this.actions.set(k[0], SOURCE.key, false);
    });

    const release = () => this._letGoOfAll();
    on(win, 'blur', release); on(win, 'pagehide', release);
    on(doc, 'visibilitychange', () => { if (doc.visibilityState === 'hidden') release(); });

    // Touching anywhere, menus included, makes this a touch game unless a pad is connected.
    on(win, 'touchstart', () => { this._fallback = 'touch'; if (!this._reader) this._setDevice('touch'); }, true, true); // capture: before the surface sees it
    const each = (e, fn) => {
      if (e.cancelable) e.preventDefault();
      if (!this.touchVisible && !this._screen) return;
      const r = surface.getBoundingClientRect();
      for (let i = 0; i < e.changedTouches.length; i++) { const t = e.changedTouches[i]; fn(t.identifier, t.clientX - r.left, t.clientY - r.top, r.width); }
    };
    on(surface, 'touchstart', (e) => { this.tracker.keepOnly(e.touches); each(e, (id, x, y, w) => this.tracker.start(id, x, y, now(), w)); }, false);
    on(surface, 'touchmove', (e) => each(e, (id, x, y) => this.tracker.move(id, x, y)), false);
    on(surface, 'touchend', (e) => each(e, (id) => { if (this.tracker.end(id, now()) === 'tap' && this.touchVisible) this.actions.press('interact'); }), false);
    on(surface, 'touchcancel', (e) => each(e, (id) => this.tracker.cancel(id)), false);

    const m = this._mouse;
    on(surface, 'mousedown', (e) => {
      if (e.button !== 0) return;
      this._padUsed = false; this._fallback = 'keyboard';
      m.down = true; m.x = m.sx = e.clientX; m.y = m.sy = e.clientY; m.far = 0;
    });
    on(win, 'mousemove', (e) => {
      if (!m.down) return;
      if (e.buttons === 0) { m.down = false; return; } // released outside the window
      m.dx += e.clientX - m.x; m.dy += e.clientY - m.y; m.x = e.clientX; m.y = e.clientY;
      m.far = Math.max(m.far, Math.hypot(m.x - m.sx, m.y - m.sy));
    });
    on(win, 'mouseup', () => { if (m.down && m.far < CLICK_PX) this.actions.press('interact'); m.down = false; });

    // no long-press menu, text selection, dragging of images or pinch zoom
    for (const type of ['contextmenu', 'selectstart', 'dragstart', 'gesturestart']) on(win, type, (e) => e.preventDefault(), false);
  }

  dispose() { this._abort.abort(); this._letGoOfAll(); this._letGoOfPad(); this.view?.dispose(); }
}
