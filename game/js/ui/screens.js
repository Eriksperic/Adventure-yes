// The screens that take the player's attention. Each has .el, .update(dt, input) and closes itself with ui.close(this, value).
import { choice, el, focusOn, glyph, scrollCue } from './dom.js';
import { moveJournalFocus } from './logic.js';
import { HOUSE, paintDusk, toCanvas } from './pixelart.js';
import { SETTINGS, notches, saveSettings, step } from './settings.js';

const DIRS = ['up', 'down', 'left', 'right'];
const direction = (input) => { for (const d of DIRS) if (input.pressed(d)) return d; return null; };

/** A button-with-its-glyph along the bottom of a screen; also works as a tap target. */
const hint = (action, label, onTap) => choice('hint', onTap, glyph(action), el('span.hint-label', {}, label));

// ---- title

export class TitleScreen {
  constructor(ui, { hasSave = false, backdrop = true, outside = false }) {
    this.ui = ui; this.hasSave = hasSave; this.index = 0; this.t = 0; this.lit = 0; this.next = 16;
    this.sky = el('div.title-sky', { 'aria-hidden': 'true' });
    this.options = hasSave ? ['Continue', 'Start over'].map((label, i) => choice('menu-item', () => { this.index = i; this._choose(); }, label)) : [];
    const ask = el('p.title-ask', {}, el('span.for-gamepad', {}, 'Press ', glyph('interact')), el('span.for-keyboard', {}, 'Press Enter'), el('span.for-touch', {}, 'Tap'));
    this.el = el(`section.screen.title${backdrop ? '' : '.is-bare'}${outside ? '.is-outside' : ''}`, { 'aria-label': 'The House' },
      this.sky, el('h1.title-name', {}, 'The House'), hasSave ? el('div.title-menu', {}, ...this.options) : ask);
    if (!hasSave) this.el.addEventListener('click', () => this.ui.canTap(this) && this._choose());
    this.slow = true; // fades in and out slowly
    if (backdrop) this.resize();
    focusOn(this.options, 0);
  }

  /** Paints the evening at the UI's pixel size: once dark, and once per window with its light on. */
  resize() {
    if (this.el.classList.contains('is-bare')) return;
    const { columns: w, lines: h } = this.ui;
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.lights = HOUSE.windows.map(() => null);
    this.sky.replaceChildren(this._paint(-1));
    this._light(this.lit);
  }

  _paint(lit) { const c = toCanvas(paintDusk(this.w, this.h, { lit })), u = this.ui.unit; c.style.width = `${this.w * u}px`; c.style.height = `${this.h * u}px`; return c; }

  _light(n) {
    if (n >= 0 && !this.lights[n]) { this.lights[n] = this._paint(n); this.lights[n].className = 'title-light'; this.sky.append(this.lights[n]); void this.lights[n].offsetWidth; }
    this.lights.forEach((c, i) => c?.classList.toggle('is-lit', i === n));
  }

  update(dt, input) {
    this.t += dt;
    if (this.lights && !this.ui.calm && this.t > this.next) { // now and then the light moves to another room
      if (this.lit >= 0) { this.last = this.lit; this.lit = -1; this.next = this.t + 3.5; } else { this.lit = (this.last + 1 + Math.floor(Math.random() * 2)) % HOUSE.windows.length; this.next = this.t + 14 + Math.random() * 10; }
      this._light(this.lit);
    }
    const d = direction(input);
    if (d && this.hasSave) { const i = d === 'left' || d === 'up' ? 0 : 1; if (i !== this.index) { this.index = i; focusOn(this.options, i); this.ui.sound('ui_move'); } }
    if (input.pressed('interact') || (!this.hasSave && input.pressed('journal'))) this._choose();
  }

  _choose() {
    focusOn(this.options, this.index);
    if (!this.hasSave) { this.ui.sound('ui_select'); return this.ui.close(this, 'new'); }
    if (this.index === 0) { this.ui.sound('ui_select'); return this.ui.close(this, 'continue'); }
    this.ui.ask('Start over? What you found will be gone.', 'Keep it', 'Start over').then((yes) => { if (yes) this.ui.close(this, 'new'); });
  }
}

// ---- a question with two answers; the first is the safe one

export class AskScreen {
  constructor(ui, text, no, yes) {
    this.ui = ui; this.index = 0; this.overlay = true;
    this.options = [no, yes].map((label, i) => choice('menu-item', () => this._choose(i === 1), label));
    this.el = el('section.screen.ask', { role: 'alertdialog', 'aria-label': text }, el('div.panel.ask-box', {}, el('p', {}, text), el('div.ask-row', {}, ...this.options)));
    focusOn(this.options, 0);
  }
  update(dt, input) {
    const d = direction(input);
    if (d) { const i = d === 'left' || d === 'up' ? 0 : 1; if (i !== this.index) { this.index = i; focusOn(this.options, i); this.ui.sound('ui_move'); } }
    if (input.pressed('back')) this._choose(false);
    else if (input.pressed('interact')) this._choose(this.index === 1);
  }
  _choose(yes) { this.ui.sound('ui_select'); this.ui.close(this, yes); }
}

// ---- something held close to the eyes

const TURN = 0.6, TURN_STEPS = 12;

export class ExamineScreen {
  constructor(ui, { pixels, title = '', back = '', frame = back ? 'photo' : 'none' }) {
    this.ui = ui; this.pixels = pixels; this.k = 0; this.to = 0; this.seen = false; this.canTurn = !!back;
    this.canvas = toCanvas(pixels, el('canvas', { role: 'img', 'aria-label': title || 'A picture' }));
    this.front = el(`div.card-side.card-front.is-${frame}`, {}, this.canvas);
    this.back = el('div.card-side.card-back', {}, el('p', {}, back));
    this.card = choice('card', () => (this.canTurn ? this._turn() : this._down()), this.front, this.canTurn ? this.back : null);
    this.el = el('section.screen.examine', { role: 'dialog', 'aria-label': title || 'Looking closely' },
      el('div.card-place', {}, this.card),
      el('div.foot', {}, el('span.foot-title', {}, title), this.canTurn ? hint('interact', 'Turn over', () => this._turn()) : null, hint('back', 'Put down', () => this._down())));
    this.resize(); this._pose();
  }

  /** The largest size at which every picture pixel is a whole number of screen pixels. */
  resize() {
    const { unit, lines, columns, dpr } = this.ui, { width, height } = this.pixels;
    const px = unit * dpr, room = Math.min((lines - 62) * px / height, (columns - 90) * px / width), k = Math.max(1, Math.floor(room)) / dpr;
    this.canvas.style.width = `${width * k}px`; this.canvas.style.height = `${height * k}px`;
  }

  update(dt, input) {
    if (this.k !== this.to) {
      const d = dt / TURN;
      this.k = this.to > this.k ? Math.min(this.to, this.k + d) : Math.max(this.to, this.k - d);
      this._pose();
    }
    if (input.pressed('back')) this._down();
    else if (input.pressed('interact')) { if (this.canTurn) this._turn(); else this._down(); }
  }

  _turn() { this.to = this.to ? 0 : 1; this.seen = true; if (this.ui.calm) { this.k = this.to; this._pose(); } this.ui.sound('photo_flip'); }
  _down() { this.ui.sound('paper'); this.ui.close(this, { flipped: this.seen }); }

  /** Turns in coarse steps, like something animated at 20 frames per second. */
  _pose() {
    const e = this.k * this.k * (3 - 2 * this.k), a = (Math.round(e * TURN_STEPS) / TURN_STEPS) * 180;
    this.card.style.transform = a ? `rotateY(${a}deg)` : '';
    this.card.classList.toggle('is-back', a > 90);
  }
}

// ---- journal

export class JournalScreen {
  constructor(ui, entries) {
    this.ui = ui; this.entries = entries; this.shown = -1;
    const n = entries.length;
    this.focus = n ? { area: 'list', index: n - 1 } : { area: 'foot', index: 2 };
    this.items = entries.map((e, i) => choice('menu-item.hand', () => this._go({ area: 'list', index: i }), e.title));
    this.list = el('div.journal-list', { role: 'list' }, ...this.items);
    this.text = el('p.hand', { 'aria-live': 'polite' }); this.page = el('div.journal-page', {}, this.text);
    this.left = el('div.panel.journal-left', {}, this.list); this.right = el('div.journal-right', {}, this.page);
    this.cues = [scrollCue(this.left, this.list), scrollCue(this.right, this.page)];
    this.feet = [choice('menu-item', () => this._settings(), 'Settings'), choice('menu-item', () => this._leave(), 'Return to title'), hint('back', 'Close', () => this._close())];
    this.feet[2].classList.add('menu-item');
    this.el = el('section.screen.journal', { role: 'dialog', 'aria-label': 'Journal' },
      n ? this.left : null,
      n ? this.right : el('div.journal-empty', {}, el('p.hand', {}, 'Nothing yet.'), el('p', {}, 'What you find in the house is kept here.')),
      el('div.foot', {}, ...this.feet));
    this.fresh = true; this._show();
  }

  update(dt, input) {
    if (this.fresh) { this.fresh = false; if (this.focus.area === 'list') this.items[this.focus.index].scrollIntoView({ block: 'nearest' }); for (const mark of this.cues) mark(); }
    if (input.pressed('back') || input.pressed('journal')) return this._close();
    if (input.pressed('interact')) { if (this.focus.area === 'foot') [() => this._settings(), () => this._leave(), () => this._close()][this.focus.index](); return; }
    const d = direction(input);
    if (!d) return;
    if (this.focus.area === 'list' && (d === 'left' || d === 'right')) { this.page.scrollTop += (d === 'right' ? 3 : -3) * 20 * this.ui.unit; return; }
    this._go(moveJournalFocus(this.focus, d, this.entries.length, this.feet.length));
  }

  _go(f) {
    if (f.area !== this.focus.area || f.index !== this.focus.index) this.ui.sound('ui_move');
    this.focus = f; this._show();
    if (f.area === 'list') this.items[f.index].scrollIntoView({ block: 'nearest' });
  }

  _show() {
    const f = this.focus, reading = f.area === 'list' ? f.index : f.last ?? this.entries.length - 1;
    focusOn(this.items, f.area === 'list' ? f.index : -1); focusOn(this.feet, f.area === 'foot' ? f.index : -1);
    this.items.forEach((e, i) => e.classList.toggle('is-open', i === reading));
    if (reading === this.shown || reading < 0) return;
    this.shown = reading; this.text.textContent = this.entries[reading].text; this.page.scrollTop = 0; this.fresh = true; // look again next frame, once laid out
    this.text.classList.remove('is-new'); void this.text.offsetWidth; this.text.classList.add('is-new');
  }

  _settings() { this._go({ area: 'foot', index: 0, last: this.shown }); this.ui.sound('ui_select'); this.ui.open(new SettingsScreen(this.ui)); }
  _leave() { this._go({ area: 'foot', index: 1, last: this.shown }); this.ui.ask('Return to the title screen?', 'Stay', 'Return').then((yes) => { if (yes) this.ui.close(this, 'title'); }); }
  _close() { this.ui.sound('paper'); this.ui.close(this, 'close'); }
}

// ---- settings: a narrow panel, so that the picture behind shows every change

export class SettingsScreen {
  constructor(ui) {
    this.ui = ui; this.index = 0;
    this.rows = Object.entries(SETTINGS).map(([key, d]) => {
      const bool = d.type === 'bool', value = el(bool ? 'span.word' : 'span.bar');
      if (!bool) value.append(...Array.from({ length: notches(key, d.min)[1] }, () => el('i')));
      const change = (dir) => (e) => { e.stopPropagation(); this._at(row.i); this._change(row, dir); };
      const parts = bool ? [value] : [choice('notch', change(-1), el('span.minus')), value, choice('notch', change(1), el('span.plus'))];
      const row = { key, value, bool, el: el('div.menu-item.row', {}, el('span.row-label', {}, d.label), el('span.row-value', {}, ...parts)) };
      if (!bool) { parts[0].setAttribute('aria-label', `Less: ${d.label}`); parts[2].setAttribute('aria-label', `More: ${d.label}`); }
      return row;
    });
    if (ui.immersive.canFullscreen) { const value = el('span.word'); this.rows.push({ value, screen: true, el: el('div.menu-item.row', {}, el('span.row-label', {}, 'Full screen'), el('span.row-value', {}, value)) }); }
    this.rows.forEach((r, i) => { r.i = i; r.el.addEventListener('click', () => { this._at(i); this._change(r, 0); }); });
    this.list = el('div.settings-list', {}, ...this.rows.map((r) => r.el));
    const box = el('div.panel.settings-box', {}, this.list);
    this.cue = scrollCue(box, this.list);
    this.el = el('section.screen.settings', { role: 'dialog', 'aria-label': 'Settings' }, box, el('div.foot', {}, hint('back', 'Back', () => this._close())));
    this.rows.forEach((r) => this._draw(r)); focusOn(this.rows.map((r) => r.el), 0);
  }

  update(dt, input) {
    if (this.cue) { this.cue(); this.cue = null; }
    const full = this.ui.immersive.isFullscreen;
    if (full !== this.full) { this.full = full; const r = this.rows.find((x) => x.screen); if (r) this._draw(r); }
    if (input.pressed('back') || input.pressed('journal')) return this._close();
    if (input.pressed('interact')) return this._change(this.rows[this.index], 0);
    const d = direction(input);
    if (d === 'up' || d === 'down') { this._at((this.index + (d === 'down' ? 1 : this.rows.length - 1)) % this.rows.length); this.ui.sound('ui_move'); }
    else if (d) this._change(this.rows[this.index], d === 'right' ? 1 : -1);
  }

  _at(i) { this.index = i; focusOn(this.rows.map((r) => r.el), i); this.rows[i].el.scrollIntoView({ block: 'nearest' }); }

  _change(row, dir) {
    if (row.screen) { if (dir === 0 || (dir > 0) !== this.ui.immersive.isFullscreen) this.ui.immersive.toggleFullscreen(); return; }
    const s = this.ui.settings, next = step(row.key, s[row.key], dir);
    if (next === s[row.key]) return;
    s[row.key] = next; saveSettings(s); this._draw(row); this.ui.sound('ui_move');
    if (row.key === 'rumble') this.ui.input.rumble(1, 120);
    this.ui.onSettings?.(row.key, next);
  }

  _draw(row) {
    if (row.screen) { row.value.textContent = this.ui.immersive.isFullscreen ? 'On' : 'Off'; return; }
    const v = this.ui.settings[row.key];
    if (row.bool) row.value.textContent = SETTINGS[row.key].words[+v];
    else { const [n] = notches(row.key, v); [...row.value.children].forEach((e, i) => e.classList.toggle('is-on', i < n)); }
  }

  _close() { this.ui.sound('ui_select'); this.ui.close(this); }
}
