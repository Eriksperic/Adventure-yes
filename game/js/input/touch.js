// Touch: a stick that appears under the left thumb, dragging to look everywhere else, quick taps, and two buttons.
import { radialDeadZone } from './math.js';
import { sprite } from '../ui/pixelart.js';

export const STICK_RADIUS = 52; // CSS px from the middle to full speed
const STICK_SIDE = 0.45; // the left part of the screen that walks
const TAP_MS = 260, TAP_PX = 12;

/** Follows fingers. No DOM. Coordinates are CSS px relative to the play area. */
export class TouchTracker {
  constructor() { this.stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }; this.eye = { id: null, x: 0, y: 0, sx: 0, sy: 0, t: 0, far: 0 }; this.dx = 0; this.dy = 0; }

  get stickActive() { return this.stick.id !== null; }

  start(id, x, y, now, width) {
    if (x < width * STICK_SIDE && this.stick.id === null) Object.assign(this.stick, { id, x, y, ox: x, oy: y });
    else if (this.eye.id === null) Object.assign(this.eye, { id, x, y, sx: x, sy: y, t: now, far: 0 });
  }

  move(id, x, y) {
    const s = this.stick, e = this.eye;
    if (id === s.id) {
      s.x = x; s.y = y;
      const dx = x - s.ox, dy = y - s.oy, d = Math.hypot(dx, dy);
      if (d > STICK_RADIUS) { s.ox = x - (dx / d) * STICK_RADIUS; s.oy = y - (dy / d) * STICK_RADIUS; } // the base trails behind the thumb
    } else if (id === e.id) {
      this.dx += x - e.x; this.dy += y - e.y; e.x = x; e.y = y;
      e.far = Math.max(e.far, Math.hypot(x - e.sx, y - e.sy));
    }
  }

  /** @returns {'tap' | null} */
  end(id, now) {
    if (id === this.stick.id) { this.stick.id = null; return null; }
    if (id !== this.eye.id) return null;
    this.eye.id = null;
    return now - this.eye.t < TAP_MS && this.eye.far < TAP_PX ? 'tap' : null;
  }

  cancel(id) { if (id === this.stick.id) this.stick.id = null; if (id === this.eye.id) this.eye.id = null; }

  /** Drop fingers the browser no longer reports (a missed touchend must not leave the player walking). */
  keepOnly(touches) {
    let s = false, e = false;
    for (let i = 0; i < touches.length; i++) { if (touches[i].identifier === this.stick.id) s = true; if (touches[i].identifier === this.eye.id) e = true; }
    if (!s) this.stick.id = null;
    if (!e) this.eye.id = null;
  }

  clear() { this.stick.id = this.eye.id = null; this.dx = this.dy = 0; }

  readStick(out) {
    const s = this.stick;
    if (s.id === null) { out.x = 0; out.y = 0; return out; }
    radialDeadZone((s.x - s.ox) / STICK_RADIUS, (s.y - s.oy) / STICK_RADIUS, 0.16, 0.96, out);
    out.y = 0 - out.y;
    return out;
  }
}

/** The drawn controls. `onButton(action, down)` fires for the two buttons. */
export class TouchView {
  constructor(root, onButton) {
    const doc = root.ownerDocument;
    this.root = root;
    this.el = doc.createElement('div');
    this.el.className = 'touch';
    this.el.innerHTML = '<div class="touch-stick"><i class="touch-ring"></i><i class="touch-nub"></i></div>';
    this.stick = this.el.firstChild; this.nub = this.el.querySelector('.touch-nub');
    this.stick.querySelector('.touch-ring').style.backgroundImage = sprite('ring');
    this.nub.style.backgroundImage = sprite('nub');
    this.buttons = ['interact', 'journal'].map((action) => {
      const b = doc.createElement('div');
      b.className = `touch-button touch-${action}`;
      b.setAttribute('role', 'button'); b.setAttribute('aria-label', action === 'interact' ? 'Touch what you are looking at' : 'Open the journal');
      const art = doc.createElement('i'); art.style.backgroundImage = sprite(action === 'interact' ? 'hand' : 'book');
      b.append(art);
      const set = (down) => (e) => { if (e.cancelable) e.preventDefault(); b.classList.toggle('is-down', down); onButton(action, down); };
      b.addEventListener('touchstart', set(true), { passive: false });
      b.addEventListener('touchend', set(false), { passive: false });
      b.addEventListener('touchcancel', set(false), { passive: false });
      this.el.append(b);
      return b;
    });
    root.append(this.el);
    this.shown = null; this.wasActive = null; this.x = this.y = this.nx = this.ny = -1;
  }

  show(on) { if (on !== this.shown) { this.shown = on; this.el.classList.toggle('is-shown', on); if (!on) for (const b of this.buttons) b.classList.remove('is-down'); } }

  /** Brighten the interact button while there is something to touch. */
  hint(on) { this.buttons[0].classList.toggle('is-ready', on); }

  update(tracker) {
    const s = tracker.stick, active = s.id !== null;
    if (active !== this.wasActive) { this.wasActive = active; this.stick.classList.toggle('is-active', active); if (!active) { this.stick.style.transform = this.nub.style.transform = ''; this.x = -1; } }
    if (!active) return;
    const nx = Math.round(s.x - s.ox), ny = Math.round(s.y - s.oy);
    if (s.ox !== this.x || s.oy !== this.y) { this.x = s.ox; this.y = s.oy; this.stick.style.transform = `translate(${Math.round(s.ox)}px, ${Math.round(s.oy)}px)`; }
    if (nx !== this.nx || ny !== this.ny) { this.nx = nx; this.ny = ny; this.nub.style.transform = `translate(${nx}px, ${ny}px)`; }
  }

  dispose() { this.el.remove(); }
}
