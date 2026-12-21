// The one who walks. First-person body: position on the floor, a head above it, and feet you can hear.
import * as THREE from 'three';
import { slide } from './house/collide.js';

export const RADIUS = 0.28;
const SPEED = 1.7; // metres per second
const GRIP = 7; // how quickly speed follows the stick, per second
const STRIDE = 0.86; // metres per footstep
const PITCH = 1.35;
const MAX_DT = 0.1;
const NO_WALLS = [];

/** Fraction of the way there after dt, at `rate` per second. The same however dt is cut up. */
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

export class Player {
  constructor(camera) {
    this.camera = camera;
    camera.rotation.order = 'YXZ';
    this.position = new THREE.Vector3(); // feet
    this.yaw = 0; this.pitch = 0;
    this.eyeHeight = 1.55; // eases toward the current space's
    this.enabled = true;
    this.settings = { bob: 1 }; // true/false or 0..1
    /** Called with the surface underfoot: 'carpet' | 'lino' | 'tile'. */
    this.onStep = () => {};
    this._vx = 0; this._vz = 0;
    this._phase = 0.5; // in footsteps; a foot lands at each whole number
    this._gait = 0; // 0 standing .. 1 walking
    this._slope = 0; this._surface = 'carpet'; this._breath = 0;
    this._next = { x: 0, z: 0 };
  }

  /** Metres per second along the floor. */
  get speed() { return Math.hypot(this._vx, this._vz); }

  teleport({ pos, yaw = this.yaw }) {
    this.position.set(pos[0], pos[1], pos[2]);
    this.yaw = yaw; this.pitch = 0;
    this._vx = this._vz = this._gait = this._slope = 0; this._phase = 0.5;
    this._place();
  }

  update(dt, { move, look }, space) {
    dt = Math.min(MAX_DT, Math.max(0, dt || 0));
    let mx = 0, my = 0;
    if (this.enabled) {
      this.yaw -= look.x;
      this.pitch = Math.min(PITCH, Math.max(-PITCH, this.pitch + look.y));
      const over = Math.max(1, Math.hypot(move.x, move.y));
      mx = move.x / over; my = move.y / over;
    }
    if (dt > 0) { this._walk(dt, mx, my, space); this._breath += dt; }
    this._place();
  }

  _walk(dt, mx, my, space) {
    const p = this.position, sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), climb = 1 + 0.6 * this._slope;
    // The speed we are settling toward, and the exact distance covered while settling.
    const tx = (SPEED / climb) * (cos * mx - sin * my), tz = (SPEED / climb) * (-sin * mx - cos * my);
    const k = ease(GRIP, dt), dx = tx * dt + ((this._vx - tx) * k) / GRIP, dz = tz * dt + ((this._vz - tz) * k) / GRIP;
    this._vx += (tx - this._vx) * k; this._vz += (tz - this._vz) * k;
    if (!mx && !my && this.speed < 0.004) this._vx = this._vz = 0;

    const to = slide(p, dx, dz, space ? space.colliders : NO_WALLS, RADIUS, this._next), ax = to.x - p.x, az = to.z - p.z, gone = Math.hypot(ax, az);
    if (Math.abs(ax - dx) + Math.abs(az - dz) > 1e-6) { // something was in the way: lose the speed that went into it
      const limit = Math.min(1, (this.speed * dt) / Math.max(gone, 1e-9)) / dt;
      this._vx = ax * limit; this._vz = az * limit;
    }
    const before = space ? space.floorY(p.x, p.z) : 0, floor = space ? space.floorY(to.x, to.z) : 0;
    p.x = to.x; p.z = to.z;
    p.y += (floor - p.y) * ease(14, dt);
    if (gone > 1e-5) this._slope += (Math.abs(floor - before) / gone - this._slope) * ease(8, dt);

    const room = space && space.roomAt(p.x, p.z);
    if (room) this._surface = room.step;
    if (space) this.eyeHeight += (space.layout.eyeHeight - this.eyeHeight) * ease(1.6, dt);

    // Shorter steps on the stairs. A little shuffle of less than a foot makes no sound.
    this._gait += (Math.min(1, gone / dt / (SPEED * 0.6)) - this._gait) * ease(6, dt);
    if (this._gait < 0.03) this._phase = 0.5;
    const was = Math.floor(this._phase);
    this._phase += (gone * (1 + 0.6 * this._slope)) / STRIDE;
    if (Math.floor(this._phase) > was) this.onStep(this._surface);
  }

  _place() {
    const p = this.position, bob = Number(this.settings.bob) || 0, w = this._gait * bob;
    const up = -0.02 * w * Math.cos(this._phase * Math.PI * 2) + 0.0035 * (bob - w) * Math.sin(this._breath * 1.3);
    const side = 0.014 * w * Math.sin(this._phase * Math.PI);
    this.camera.position.set(p.x + Math.cos(this.yaw) * side, p.y + this.eyeHeight + up, p.z - Math.sin(this.yaw) * side);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }
}
