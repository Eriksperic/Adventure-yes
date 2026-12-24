// Between two spaces: a single door in the dark, opening as you drift through it. The old loading door.
import * as THREE from 'three';
import { LightRig } from '../ps1/material.js';
import { MeshBuilder } from '../ps1/kit.js';
import { DOOR } from './layout.js';
import { standingFrame, swingingDoor } from './parts.js';

const DARK = 2.3, DONE = 2.6; // seconds
const START_Z = 3.15, TRAVEL = 3.5; // far enough back to see the whole door, and out the other side
const BLACK = 0x000000, GLOW = 0xffe6bc;
const NIGHT = new Set(['hall2', 'bed2', 'stairs']);
const STYLES = { front: { frame: 0xb89878 }, white: { frame: 0xf0e8dc }, closet: { frame: 0xf0e4d4 }, old: { frame: 0xf0e8dc }, pine: { frame: 0xd8b888 }, cellar: { frame: 0x8c7448 }, glass: { frame: 0xf0e8dc } };

const smooth = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

export class DoorTransition {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(BLACK);
    this.camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.04, 20);
    this.active = false;
    /** Colour of the screen at 'dark': fade the new space in from this. */
    this.coverColor = BLACK;
    this.rig = new LightRig({ ambient: 0, fogColor: BLACK, fogNear: 5, fogFar: 10 });
    this._key = this.rig.addLight({ id: 'key', position: [0.7, 2.3, 2.4], radius: 6.5 });
    this._spill = this.rig.addLight({ id: 'spill', position: [0, 1.1, -0.5], color: GLOW, radius: 3.2, intensity: 0 });
    this._t = 0; this._dark = false; this._sets = new Map();
    for (const style in STYLES) this._set(style); // now, not in the middle of the first door
    // Draw at the right shape whatever the screen is, without anyone having to remember to say so.
    this.scene.onBeforeRender = (renderer, scene, camera, target) => {
      const w = target?.width ?? renderer.domElement.width, h = target?.height ?? renderer.domElement.height;
      if (Math.abs(camera.aspect - w / h) > 1e-4) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
    };
  }

  _set(style) {
    if (!STYLES[style]) throw new Error(`Unknown door style: ${style}`);
    if (!this._sets.has(style)) {
      const root = new THREE.Group(), b = new MeshBuilder(this.rig), leaves = swingingDoor(this.rig, style);
      standingFrame(b, { color: STYLES[style].frame });
      for (const leaf of leaves) leaf.position.z = -0.06;
      root.add(b.build(), ...leaves);
      const glow = style === 'closet' ? this._closetLight() : null; if (glow) root.add(glow);
      root.visible = false; this.scene.add(root);
      this._sets.set(style, { root, leaves, glow });
    }
    return this._sets.get(style);
  }

  /** A room with nothing in it but light. Black walls, unseen against the black, keep it inside the doorway. */
  _closetLight() {
    const b = new MeshBuilder(this.rig), w = DOOR.width / 2, h = DOOR.height, lit = { emissive: 1, uv: 'fit' };
    const middle = (p, s, t) => 0.55 + 0.45 * Math.sin(Math.PI * s) * Math.sin(Math.PI * (0.15 + 0.7 * t));
    b.quad({ size: [5, 3], at: [0, 1.5, -2], seg: [10, 6], color: GLOW, ...lit, shade: middle });
    b.quad({ size: [5, 2], at: [0, 0, -1.04], rot: [-Math.PI / 2, 0, 0], seg: [10, 4], color: 0xe0a868, ...lit, shade: (p, s, t) => 0.45 + 0.5 * t * Math.sin(Math.PI * s) });
    const wall = { color: 0, fog: 0, emissive: 0 };
    for (const s of [-1, 1]) b.quad({ size: [6, 8], at: [s * (w + 0.03 + 3), 0, -0.02], ...wall });
    b.quad({ size: [2 * w + 0.1, 3], at: [0, h + 0.03 + 1.5, -0.02], ...wall });
    b.quad({ size: [2 * w + 0.1, 3], at: [0, -1.5, -0.02], ...wall });
    const glow = b.build(); glow.name = 'glow';
    return glow;
  }

  /**
   * @param {'front'|'white'|'closet'} style
   * @param {{toward?: string}} [o] id of the space being entered. Tints the light; only the way into 'empty' (or a closet with no `toward`) is lit from behind.
   */
  start(style, { toward } = {}) {
    const set = this._set(style);
    for (const s of this._sets.values()) s.root.visible = s === set;
    this._current = set; this._t = 0; this._dark = false; this.active = true;
    this._lit = style === 'closet' && (toward === undefined || toward === 'empty');
    this.coverColor = this._lit ? GLOW : BLACK;
    this.scene.background.set(BLACK);
    if (set.glow) set.glow.visible = this._lit;
    this._key.color.set(NIGHT.has(toward) ? 0x98a4e0 : 0xffdcb4);
    this._pose();
  }

  /** Go straight to the dark. The next update reports it. */
  skip() { if (this.active) this._t = Math.max(this._t, this._dark ? DONE : DARK); }

  /** @returns {'running'|'dark'|'done'} 'dark' exactly once, when the old space can be swapped for the new one */
  update(dt) {
    if (!this.active) return 'done';
    this._t += Math.max(0, dt || 0);
    if (!this._dark && this._t >= DARK) {
      this._t = DARK; this._dark = true; this._pose();
      this._current.root.visible = false;
      this.scene.background.set(this.coverColor);
      return 'dark';
    }
    if (this._t >= DONE) { this.active = false; return 'done'; }
    if (!this._dark) this._pose();
    return 'running';
  }

  _pose() {
    const t = this._t, k = t / DARK, { leaves } = this._current, c = this.camera;
    // A slow approach that gathers a little as the way opens.
    c.position.set(0.1 * (1 - k) + 0.08 * smooth(0.5, 1.6, t), 1.16 + 0.24 * k + 0.012 * Math.sin(t * 2.4), START_Z - TRAVEL * (0.3 * k + 0.7 * k * k));
    c.rotation.set(0.01 - 0.03 * k, 0.05 * (1 - k), 0.006 * Math.sin(t * 1.3), 'YXZ');
    const swing = smooth(0.5, 1.95, t), up = smooth(0, 0.5, t), u = this.rig.uniforms;
    for (const leaf of leaves) leaf.rotation.y = leaf.userData.swing * swing * 1.75; // away from us
    this._key.intensity = 1.5 * up;
    this._spill.intensity = this._lit ? 1.3 * swing : 0;
    u.uAmbient.value.setHex(0x383440).multiplyScalar(up);
    // At the end the dark, or the light, closes over everything.
    const close = smooth(1.75, DARK - 0.02, t);
    u.uFogColor.value.set(this.coverColor);
    u.uFogRange.value.set(5 * (1 - close) - 0.1, 10 * (1 - close) + 0.01);
    this.rig.update();
  }
}
