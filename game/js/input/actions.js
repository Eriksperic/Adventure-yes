// Which actions are held, pressed this frame, or repeating. Several devices can hold the same action at once.

export const ACTIONS = ['interact', 'back', 'journal', 'up', 'down', 'left', 'right'];
const INDEX = Object.fromEntries(ACTIONS.map((a, i) => [a, i]));
const FIRST_DIRECTION = INDEX.up;

export const SOURCE = { pad: 1, stick: 2, key: 4, touch: 8 };
export const REPEAT = { delay: 0.42, every: 0.12 };

export class ActionState {
  constructor() {
    const n = ACTIONS.length;
    this._held = new Uint8Array(n); // bitmask of SOURCE
    this._queued = new Uint8Array(n); // edges since the last tick
    this._pressed = new Uint8Array(n); // visible this frame
    this._locked = new Uint8Array(n); // held when a screen changed: silent until released
    this._timer = new Float32Array(n);
  }

  /** Report whether `source` holds `action`. Call on every event or every poll. */
  set(action, source, on) {
    const i = INDEX[action], was = this._held[i] & source;
    if (on && !was) { this._held[i] |= source; this._locked[i] = 0; this._queued[i] = 1; this._timer[i] = REPEAT.delay; }
    else if (!on && was) { this._held[i] &= ~source; if (!this._held[i]) this._locked[i] = 0; }
  }

  /** Mark as held without a press: the button was already answered in another way. */
  hold(action, source) { this._held[INDEX[action]] |= source; }

  /** A press with no release, such as a tap. */
  press(action) { this._queued[INDEX[action]] = 1; }

  held(action) { return this._held[INDEX[action]] !== 0; }
  pressed(action) { return this._pressed[INDEX[action]] === 1; }

  /** Start a frame. */
  tick(dt) {
    for (let i = 0; i < ACTIONS.length; i++) {
      this._pressed[i] = this._queued[i];
      this._queued[i] = 0;
      if (i < FIRST_DIRECTION || !this._held[i] || this._locked[i] || this._pressed[i]) continue;
      this._timer[i] -= dt;
      if (this._timer[i] <= 0) { this._pressed[i] = 1; this._timer[i] = REPEAT.every; }
    }
  }

  /** Swallow everything: this frame's presses, waiting ones, and the repeats of whatever is still held. */
  consumeAll() {
    this._pressed.fill(0); this._queued.fill(0);
    for (let i = 0; i < ACTIONS.length; i++) this._locked[i] = this._held[i] ? 1 : 0;
  }

  releaseSource(source) { for (let i = 0; i < ACTIONS.length; i++) { this._held[i] &= ~source; if (!this._held[i]) this._locked[i] = 0; } }
}
