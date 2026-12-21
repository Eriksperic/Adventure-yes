// Gamepads. Chrome's `standard` mapping is trusted. Pads that report no mapping are read by watching how each axis behaves:
// a stick rests near 0, a trigger rests at -1 or +1, a hat rests outside -1..1.
import { radialDeadZone } from './math.js';

const DEAD = { move: [0.16, 0.92], look: [0.13, 0.95] };
const CALIBRATE = 0.12; // seconds of watching the axes before an unmapped right stick is believed
const PINNED = 3; // seconds an unproven axis may sit perfectly still at its limit before it is taken for a trigger
const NOT_PADS = /finger|fpc|keyboard|mouse|consumer control|system control|\btouchpad$/i;

export function isGamepad(pad) {
  if (!pad || pad.connected === false || !pad.axes || !pad.buttons) return false;
  if (pad.mapping === 'standard') return true;
  return pad.axes.length >= 2 && pad.buttons.length >= 4 && !NOT_PADS.test(pad.id ?? '');
}

const held = (pad, i) => { const b = pad.buttons[i]; return b ? b.pressed === true || b.value > 0.5 : false; };
const near0 = (v) => v < 0.25 && v > -0.25;

/** Learns which axes of an unmapped pad are the right stick. */
class AxisWatcher {
  constructor(n) {
    this.n = n; this.age = 0;
    this.resting = new Uint8Array(n).fill(1); // 1 while every calibration sample has been far from 0
    this.trigger = new Uint8Array(n);
    this.hat = new Uint8Array(n);
    this.stick = new Uint8Array(n); // proven: moved, came back to the middle and stayed there
    this.twoSided = new Uint8Array(n); // moved smoothly below 0: not a trigger
    this.moved = new Uint8Array(n);
    this.last = new Float32Array(n); this.calm = new Float32Array(n); this.pinned = new Float32Array(n);
    this.rx = -1; this.ry = -1; this.mayHide = false;
    this.candidates = [[2, 3], [2, 5], [3, 4]].filter(([a, b]) => a < n && b < n);
  }

  watch(axes, dt) {
    const first = this.age === 0, calibrating = this.age < CALIBRATE;
    this.age += dt;
    for (let i = 2; i < this.n; i++) {
      const v = axes[i], was = first ? v : this.last[i], a = v < 0 ? -v : v;
      if (a > 1.05) this.hat[i] = 1;
      if (calibrating) { if (a < 0.5) this.resting[i] = 0; this.trigger[i] = this.resting[i]; this.last[i] = v; continue; }
      const same = v - was < 0.004 && was - v < 0.004;
      if (!this.moved[i] && !same) {
        this.moved[i] = 1;
        // Triggers that read 0 until first touched, then jump to their real rest position. Only looked for when the pad seemed to have none.
        if (this.mayHide && was === 0 && v < -0.7) this.trigger[i] = 1;
      }
      if (!this.trigger[i] && v < -0.3 && v > -0.9) this.twoSided[i] = 1;
      this.calm[i] = near0(v) ? this.calm[i] + dt : 0;
      if (this.calm[i] > 0.4 && this.moved[i]) { this.stick[i] = 1; this.trigger[i] = 0; }
      this.pinned[i] = same && a > 0.95 ? this.pinned[i] + dt : 0;
      if (this.pinned[i] > PINNED && !this.stick[i]) this.trigger[i] = 1;
      this.last[i] = v;
    }
    let best = -1;
    this.rx = this.ry = -1;
    if (calibrating) { this.mayHide = this.n >= 6 && !this.trigger.includes(1); return; }
    for (const [x, y] of this.candidates) {
      if (this.trigger[x] || this.trigger[y] || this.hat[x] || this.hat[y]) continue;
      const score = this.twoSided[x] + this.twoSided[y];
      if (score > best) { best = score; this.rx = x; this.ry = y; }
    }
  }
}

/** Turns one pad into named, dead-zoned values. Call read() once per frame. */
export class PadReader {
  constructor(pad) {
    this.index = pad.index; this.id = pad.id; this.pad = pad;
    this.standard = pad.mapping === 'standard';
    this.move = { x: 0, y: 0 }; // y = 1 is forward
    this.look = { x: 0, y: 0 }; // y = 1 is up
    this.interact = this.back = this.journal = this.up = this.down = this.left = this.right = false;
    this.active = false; // touched this frame
    this.watcher = this.standard ? null : new AxisWatcher(pad.axes.length);
  }

  read(pad, dt) {
    this.pad = pad;
    const { axes, buttons } = pad, n = buttons.length;
    radialDeadZone(axes[0], axes[1], DEAD.move[0], DEAD.move[1], this.move);
    let rx = 2, ry = 3;
    if (this.watcher) { this.watcher.watch(axes, dt); rx = this.watcher.rx; ry = this.watcher.ry; }
    radialDeadZone(rx < 0 ? 0 : axes[rx], ry < 0 ? 0 : axes[ry], DEAD.look[0], DEAD.look[1], this.look);
    this.move.y = 0 - this.move.y; this.look.y = 0 - this.look.y; // 0 - y, so that rest is 0 and not -0

    this.interact = held(pad, 0); this.back = held(pad, 1);
    const long = this.standard || n > 11;
    this.journal = long ? held(pad, 9) || held(pad, 8) : held(pad, 7) || held(pad, 6);
    this.up = held(pad, 12); this.down = held(pad, 13); this.left = held(pad, 14); this.right = held(pad, 15);
    if (this.watcher) this._hats(axes, n);

    let any = this.move.x !== 0 || this.move.y !== 0 || this.look.x !== 0 || this.look.y !== 0 || this.up || this.down || this.left || this.right;
    for (let i = 0; i < n && !any; i++) any = held(pad, i);
    this.active = any;
    return this;
  }

  _hats(axes, buttonCount) {
    const w = this.watcher;
    if (axes.length >= 10 && w.hat[9] && axes[9] <= 1.05) { // one axis, eight positions clockwise from up in steps of 2/7
      const d = Math.round((axes[9] + 1) * 3.5);
      this.up = d === 7 || d === 0 || d === 1; this.right = d >= 1 && d <= 3; this.down = d >= 3 && d <= 5; this.left = d >= 5 && d <= 7;
    } else if (buttonCount < 16 && (axes.length === 8 || axes.length === 9) && !w.trigger[6] && !w.trigger[7]) {
      this.left = axes[6] < -0.5; this.right = axes[6] > 0.5; this.up = axes[7] < -0.5; this.down = axes[7] > 0.5;
    }
  }
}

/** All connected pads. `active` is the reader of the one in use, or null. */
export class Pads {
  constructor(getGamepads) { this.get = getGamepads; this.readers = []; this.active = null; }

  update(dt) {
    let list = null;
    try { list = this.get(); } catch { /* blocked by a permissions policy */ }
    const n = list ? list.length : 0;
    let current = null, idle = null, used = null;
    for (let i = 0; i < Math.max(n, this.readers.length); i++) {
      const pad = i < n ? list[i] : null;
      if (!isGamepad(pad)) { this.readers[i] = null; continue; }
      let r = this.readers[i];
      if (!r || r.id !== pad.id || r.standard !== (pad.mapping === 'standard') || (r.watcher && r.watcher.n !== pad.axes.length)) r = this.readers[i] = new PadReader(pad);
      r.read(pad, dt);
      if (r === this.active) current = r;
      if (r.active && !used) used = r;
      if (r.standard && !idle) idle = r; // a pad without mapping might be anything, so it has to be used first
    }
    this.active = current?.active ? current : used ?? current ?? idle;
    return this.active;
  }
}
