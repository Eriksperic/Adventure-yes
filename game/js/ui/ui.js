// Everything drawn over the picture. ui.update(dt) once per frame, right after input.update(dt).
import { el, glyph } from './dom.js';
import { BackGuard, immersive } from './device.js';
import { Typewriter, captionSeconds, unitFor } from './logic.js';
import { sprite } from './pixelart.js';
import { AskScreen, ExamineScreen, JournalScreen, TitleScreen } from './screens.js';
import { DEFAULTS } from './settings.js';

const TAP_GUARD = 0.22; // seconds a new screen ignores taps, so that a double tap does not reach through it
const NUDGE = ['interact', 'back', 'journal', 'up', 'down', 'left', 'right'];

export class UI {
  /**
   * @param {HTMLElement} root a full-screen element above the canvas and the touch controls
   * @param {{input: import('../input/input.js').Input, settings: object}} o settings are changed in place (and saved) by the settings screen
   */
  constructor(root, { input, settings = { ...DEFAULTS } }) {
    this.root = root; this.input = input; this.settings = settings;
    this.onSound = null; // (name) => {}: ui_move, ui_select, paper, photo_flip
    this.onSettings = null; // (key, value) => {} after a setting changed
    this.immersive = immersive();
    this.stack = []; this._hold = false; this._late = false; this._updating = false;
    this._prompt = ''; this._caption = null; this._toast = null; this._fade = { now: 0, from: 0, to: 0, t: 1, len: 1, done: null };
    this._calm = matchMedia('(prefers-reduced-motion: reduce)');
    this._portrait = matchMedia('(orientation: portrait) and (pointer: coarse)');

    root.classList.add('ui');
    document.documentElement.style.setProperty('--panel', sprite('panel'));
    document.documentElement.style.setProperty('--key', sprite('key'));
    document.documentElement.style.setProperty('--arrow', sprite('arrow'));
    document.documentElement.style.setProperty('--disc', sprite('disc'));
    this.fadeEl = el('div.fade');
    this.verbEl = el('span.prompt-text'); this.promptEl = el('div.prompt', {}, glyph('interact'), this.verbEl);
    this.reticle = el('div.reticle', { 'aria-hidden': 'true' });
    this.hud = el('div.hud', {}, this.reticle, this.promptEl);
    this.screensEl = el('div.screens');
    this.typed = el('span'); this.rest = el('span.untyped'); this.captionEl = el('p.caption', { 'aria-hidden': 'true' }, this.typed, this.rest);
    this.spoken = el('p.spoken', { role: 'status' });
    this.toastEl = el('p.toast', { role: 'status' });
    const phone = el('i.rotate-phone'); phone.style.backgroundImage = sprite('phone');
    this.rotateEl = el('div.rotate', {}, phone, el('p', {}, 'Turn your phone sideways'));
    this.rotateEl.addEventListener('click', () => this.immersive.enter()); // with rotation locked, a tap can still turn the picture
    root.append(this.fadeEl, this.hud, this.screensEl, this.captionEl, this.spoken, this.toastEl, this.rotateEl);

    this.guard = new BackGuard(window, () => input.systemBack(), { onWarn: () => this.toast('Back once more to leave') });
    const gesture = () => { if (this._begun) { this.guard.arm(); this.immersive.gesture(); } };
    for (const type of ['pointerup', 'keydown']) window.addEventListener(type, gesture, { capture: true, passive: true });
    this._gesture = gesture;

    const resize = () => this._resize();
    window.addEventListener('resize', resize); screen.orientation?.addEventListener?.('change', resize);
    this._resize();
  }

  /** True while something has the player's attention, and through the frame in which it closes. */
  get modal() { return this.stack.length > 0 || this._hold || this.blocked; }
  /** Portrait on a phone: only the "turn your phone" screen is shown. */
  get blocked() { return this._portrait.matches; }
  get calm() { return this._calm.matches; }

  _resize() {
    const w = innerWidth, h = innerHeight;
    if (!w || !h) return;
    this.dpr = devicePixelRatio || 1; this.unit = unitFor(w, h, this.dpr);
    this.columns = Math.ceil(w / this.unit); this.lines = Math.ceil(h / this.unit);
    document.documentElement.style.setProperty('--u', `${this.unit}px`);
    for (const s of this.stack) s.resize?.();
  }

  // ---- screens

  /** hasSave adds Continue. `backdrop: false` leaves your own scene visible instead of the painted evening. */
  title({ hasSave = false, backdrop = true, outside = false } = {}) {
    while (this.stack.length) this.close(this.stack[this.stack.length - 1]);
    this.setPrompt(null); this.caption(null);
    this.guard.mayLeave = true; this._begun = true;
    return this.open(new TitleScreen(this, { hasSave, backdrop, outside })).then((choice) => { this.guard.mayLeave = false; this.immersive.enter(); return choice; });
  }

  /** A turns it over (when it has a back), B puts it down. @returns {Promise<{flipped: boolean}>} flipped: the back was seen */
  examine({ pixels, title, back, frame }) { this.setPrompt(null); return this.open(new ExamineScreen(this, { pixels, title, back, frame })); }

  /** @returns {Promise<'close' | 'title'>} */
  journal(entries = []) { this.setPrompt(null); return this.open(new JournalScreen(this, entries)); }

  /** A question. Resolves true for the second answer. */
  ask(text, no, yes) { return this.open(new AskScreen(this, text, no, yes)); }

  open(screen) {
    const below = this.stack[this.stack.length - 1];
    if (below && !screen.overlay) below.el.classList.add('is-covered');
    this.stack.push(screen); screen.age = 0;
    screen.el.classList.toggle('is-slow', !!screen.slow);
    this.screensEl.append(screen.el);
    // Taps are refused by the element itself while it is new or on its way out.
    screen.el.addEventListener('click', (e) => { if (!this.canTap(screen)) { e.stopPropagation(); e.preventDefault(); } }, true);
    void screen.el.offsetWidth; screen.el.classList.add('is-open');
    this._changed();
    return new Promise((resolve) => { screen.resolve = resolve; });
  }

  canTap(screen) { return screen === this.stack[this.stack.length - 1] && screen.age > TAP_GUARD && !this.blocked; }

  close(screen, value) {
    const i = this.stack.indexOf(screen);
    if (i < 0) return;
    this.stack.splice(i, 1);
    const top = this.stack[this.stack.length - 1];
    if (top) { top.el.classList.remove('is-covered'); top.age = 0; }
    screen.el.classList.remove('is-open'); screen.el.classList.add('is-leaving');
    setTimeout(() => screen.el.remove(), screen.slow ? 1700 : 400);
    this._hold = true;
    if (!this._updating) this._late = true; // closed by a tap between two frames: stay modal through the next one
    this._changed();
    screen.resolve(value);
  }

  _changed() {
    this.input.consumeAll(); this.input.setScreenOpen(this.stack.length > 0);
    this.root.classList.toggle('has-screen', this.stack.length > 0);
  }

  sound(name) { this.onSound?.(name); }

  // ---- small things

  /** { verb, label } | null. Cheap enough to call every frame. */
  setPrompt(p) {
    const text = p ? [p.verb, p.label].filter(Boolean).join(' ') : '';
    if (text === this._prompt) return;
    this._prompt = text;
    if (text) this.verbEl.textContent = text;
    this.hud.classList.toggle('has-prompt', !!text);
    this.input.setHint(!!text);
  }

  /** False while the picture plays by itself: no crosshair then. */
  setWalking(on) { if (on !== this._walking) { this._walking = on; this.hud.classList.toggle('is-still', !on); } }

  /** One line, low on the screen. Types on, stays `seconds` (or long enough to read), fades. A new one replaces it; null clears. */
  caption(text, seconds) {
    this._caption?.resolve();
    if (!text) { this._caption = null; this.captionEl.classList.remove('is-on'); return Promise.resolve(); }
    const type = new Typewriter(text);
    if (this.calm) type.finish();
    return new Promise((resolve) => {
      this._caption = { type, drawn: -1, left: captionSeconds(text, seconds), resolve };
      this.spoken.textContent = text; this.captionEl.classList.add('is-on'); this._drawCaption();
    });
  }

  _drawCaption() {
    const c = this._caption;
    if (c.drawn === c.type.shown) return;
    c.drawn = c.type.shown; this.typed.textContent = c.type.text.slice(0, c.drawn); this.rest.textContent = c.type.text.slice(c.drawn);
  }

  /** A short note in the corner. `action` adds the button that goes with it. */
  toast(text, seconds = 3.2, action = null) { this._toast = seconds; this.toastEl.replaceChildren(text, ...(action ? [glyph(action)] : [])); this.toastEl.classList.add('is-on'); }

  /** Covers the picture (not captions or screens). fade(1, 2) to black, fade(0, 2) back. A new fade takes over from a running one. */
  fade(opacity, seconds = 1, color = null) {
    const f = this._fade;
    f.done?.();
    if (color !== null) this.fadeEl.style.backgroundColor = typeof color === 'number' ? `#${color.toString(16).padStart(6, '0')}` : color;
    f.from = f.now; f.to = Math.min(1, Math.max(0, opacity)); f.t = 0; f.len = Math.max(0, seconds);
    return new Promise((resolve) => { f.done = resolve; if (f.len === 0) this._runFade(0); });
  }

  _runFade(dt) {
    const f = this._fade;
    if (!f.done) return;
    f.t = f.len ? Math.min(1, f.t + dt / f.len) : 1;
    f.now = f.from + (f.to - f.from) * f.t;
    this.fadeEl.style.opacity = f.now; this.fadeEl.style.visibility = f.now ? 'visible' : 'hidden';
    if (f.t === 1) { const done = f.done; f.done = null; done(); }
  }

  // ---- once per frame

  update(dt) {
    dt = Math.min(0.1, Math.max(0, dt || 0));
    this._updating = true;
    this._hold = this._late; this._late = false;
    const { input } = this;
    if (input.device !== this._device) { this._device = input.device; this.root.dataset.device = input.device; }
    if (NUDGE.some(this._isPressed ??= (a) => input.pressed(a))) this._gesture(); // a controller press counts as a gesture in Chrome
    if (this.blocked) {
      if (input.pressed('interact')) this.immersive.enter();
    } else {
      this._runFade(dt);
      const top = this.stack[this.stack.length - 1];
      if (top) { top.age += dt; top.update(dt, input); }
      const c = this._caption;
      if (c) {
        if (!c.type.done) { c.type.update(dt); this._drawCaption(); }
        else if ((c.left -= dt) <= 0) { this._caption = null; this.captionEl.classList.remove('is-on'); c.resolve(); }
      }
      if (this._toast !== null && (this._toast -= dt) <= 0) { this._toast = null; this.toastEl.classList.remove('is-on'); }
    }
    this._updating = false;
  }
}
