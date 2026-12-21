// The phone around the game: fullscreen, landscape, a screen that stays awake, and a Back button that does not end the dream.
// Everything here may be missing or refused, and then quietly does nothing.

const quiet = async (fn) => { try { const v = await fn(); return v ?? true; } catch { return false; } };
const RETRY_MS = 2000, GIVE_UP = 3;

export class Immersive {
  constructor(win = window) {
    this.win = win; this.doc = win.document;
    this.wanted = false; // the player is in the game and did not turn fullscreen off
    this.awake = false; this.lock = null; this.refused = 0; this.lastTry = -1e9;
    this.doc.addEventListener('visibilitychange', () => { if (this.awake && this.doc.visibilityState === 'visible') this._keepAwake(); });
  }

  get isFullscreen() { return !!this.doc.fullscreenElement || !!this.win.matchMedia?.('(display-mode: fullscreen)').matches; }
  get canFullscreen() { return !!this.doc.documentElement?.requestFullscreen && this.doc.fullscreenEnabled !== false; }

  /** Call from a user gesture. Desktops keep their window; the settings screen can still switch. */
  async enter() {
    const touch = (this.win.navigator.maxTouchPoints ?? 0) > 0;
    this.awake = true;
    // Both are started before the first await, while the gesture still counts.
    const wake = this._keepAwake(), full = touch ? this._fullscreen() : Promise.resolve(false);
    if (touch) this.wanted = true;
    const fullscreen = await full, landscape = touch && (await quiet(() => this._landscape()));
    return { fullscreen, landscape: landscape !== false, wakeLock: await wake };
  }

  /** Tell it about every press or tap: puts back what the phone has taken away. */
  gesture() {
    if (this.awake && !this.lock) this._keepAwake();
    if (!this.wanted || this.isFullscreen || this.refused >= GIVE_UP || this.win.performance.now() - this.lastTry < RETRY_MS) return;
    this._fullscreen().then((ok) => ok && quiet(() => this._landscape()));
  }

  async toggleFullscreen() {
    if (this.doc.fullscreenElement) { this.wanted = false; await quiet(() => this.doc.exitFullscreen()); return false; }
    this.wanted = true; this.refused = 0;
    const ok = await this._fullscreen();
    if (ok) await quiet(() => this._landscape());
    return ok;
  }

  _landscape() { if (!this.win.screen?.orientation?.lock) throw new Error('no orientation lock'); return this.win.screen.orientation.lock('landscape'); }

  async _fullscreen() {
    if (this.isFullscreen) return true;
    if (!this.canFullscreen) return false;
    this.lastTry = this.win.performance.now();
    const ok = (await quiet(() => this.doc.documentElement.requestFullscreen({ navigationUI: 'hide' }))) !== false;
    this.refused = ok ? 0 : this.refused + 1;
    return ok;
  }

  async _keepAwake() {
    if (this.lock) return true;
    if (this._asking) return this._asking;
    this._asking = (async () => {
      const lock = await quiet(() => { if (!this.win.navigator.wakeLock) throw new Error('no wake lock'); return this.win.navigator.wakeLock.request('screen'); });
      this._asking = null;
      if (!lock || lock === true) return false;
      this.lock = lock;
      lock.addEventListener('release', () => { if (this.lock === lock) this.lock = null; });
      return true;
    })();
    return this._asking;
  }
}

/**
 * Keeps one extra history entry in front of the page, so that Back (the phone's, or a controller's B or Back that Android turns into it)
 * comes to us instead of leaving. With `mayLeave` (the title screen) a second Back within `grace` ms does leave.
 */
export class BackGuard {
  constructor(win, onBack, { onWarn = () => {}, grace = 2600 } = {}) {
    this.win = win; this.mayLeave = false; this.timer = 0;
    win.addEventListener('popstate', () => {
      if (this.armed) return;
      if (this.mayLeave) { onWarn(); clearTimeout(this.timer); this.timer = setTimeout(() => this.arm(), grace); return; }
      this.arm(); onBack();
    });
  }
  get mayLeave() { return this._mayLeave; }
  set mayLeave(on) { this._mayLeave = on; if (!on && this.used) this.arm(); }
  get armed() { return !!this.win.history?.state?.houseGuard; }
  /** Best called from a user gesture: Chrome skips entries that a page added on its own. */
  arm() {
    clearTimeout(this.timer); this.used = true;
    if (this.armed) return;
    try { this.win.history.pushState({ houseGuard: true }, ''); } catch { /* no history here */ }
  }
}

let shared = null;
/** The one Immersive of this page. */
export const immersive = () => (shared ??= new Immersive(window));
/** Fullscreen, landscape and wake lock. Call from a user gesture. Never throws. @returns {Promise<{fullscreen, landscape, wakeLock}>} */
export const enterImmersive = () => immersive().enter();
