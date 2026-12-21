// A bathroom mirror that is a little behind. It keeps the last half second of reflections in a ring of small
// render targets and always shows an old one, so everything in it is late: you, the light going off, the water.
import * as THREE from 'three';
import { globals, MAX_LIGHTS } from './material.js';
import { Px, rng, noise, clamp, smooth } from './paint.js';

const RATE = 20, WIDE = 104; // captures per second, reflection width in pixels

/** R: how readily each spot fogs (a hand has wiped the middle). G: runs. B: silvering gone at the edges. */
function glassMask(w, h) {
  const r = rng('mirror'), p = new Px(w, h, 0), n = noise(r, 4, 5), m = noise(r, 14, 18), fine = noise(r, 30, 38);
  p.each((c, x, y) => {
    const u = x / w, v = y / h, e = Math.min(u, 1 - u, v, 1 - v);
    let wipe = 0; // one slow arc of a palm, a second pass under it
    for (const [cx, cy, R, th] of [[0.3, 1.02, 0.62, 0.13], [0.42, 1.12, 0.5, 0.1]]) { const d = Math.abs(Math.hypot((u - cx) * 0.8, v - cy) - R); wipe = Math.max(wipe, smooth(th, th * 0.55, d + m(u, v) * 0.02) * smooth(0.02, 0.14, e)); }
    c[0] = clamp(0.34 + n(u, v) * 0.14 + m(u, v) * 0.06 - smooth(0.2, 0, e) * 0.2 + wipe * 0.42) * 255;
    c[1] = 0;
    c[2] = clamp(smooth(0.055, 0.0, e + n(v, u) * 0.03 + fine(u, v) * 0.012)) * 255;
  });
  for (let i = 0; i < 9; i++) { let x = r.range(4, w - 4), y = r.range(h * 0.2, h * 0.6); for (const end = y + r.range(8, h * 0.4); y < end; y++) { p.rect(x, y, 1, 1, (X, Y) => { const o = (Math.min(h - 1, Y | 0) * w + (X | 0)) * 4; return [p.d[o], 220, p.d[o + 2]]; }); if (r() < 0.15) x += r() < 0.5 ? -1 : 1; } }
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w * 4; x++) data[(h - 1 - y) * w * 4 + x] = p.d[y * w * 4 + x];
  const t = new THREE.DataTexture(data, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

const _eye = new THREE.Vector3(), _turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), _dir = new THREE.Vector3();

export class LaggingMirror {
  /** position = centre of the glass; yaw as everywhere else (front toward +Z at 0). Add `.mesh` to the scene and call `.update()` before `ps1.render()`. */
  constructor({ rig, size: [w, h], position = [0, 0, 0], yaw = 0, delay = 0.45 }) {
    Object.assign(this, { rig, w, h, delay, fog: 0, figure: null, floorY: 0, autoPlace: true });
    const tw = WIDE, th = Math.round((WIDE * h) / w / 2) * 2;
    this.frames = Array.from({ length: Math.ceil(delay * RATE) + 3 }, () => ({ time: -1, target: new THREE.WebGLRenderTarget(tw, th, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }) }));
    this.head = -1; this.time = 0; this._due = 0; this._wall = 0;
    this.camera = new THREE.PerspectiveCamera(); this.camera.rotation.order = 'YXZ';
    this.uniforms = {
      uResolution: globals.uResolution, uWobble: globals.uWobble, uFogColor: rig.uniforms.uFogColor,
      tA: { value: this.frames[0].target.texture }, tB: { value: this.frames[0].target.texture }, uMix: { value: 0 }, uFog: { value: 0 }, uLit: { value: new THREE.Vector3(1, 1, 1) }, tGlass: { value: glassMask(64, Math.round((64 * h) / w)) }, uTexel: { value: new THREE.Vector2(1 / tw, 1 / th) }, uReady: { value: 0 },
    };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 2, 3), new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: /* glsl */ `uniform vec2 uResolution; uniform float uWobble; varying vec2 vUv;
        void main(){ vUv = uv; vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vec2 grid = uResolution * 0.5;
          clip.xy = mix(clip.xy, floor(clip.xy / clip.w * grid + 0.5) / grid * clip.w, uWobble * step(0.0, clip.w)); gl_Position = clip; }`,
      fragmentShader: /* glsl */ `uniform sampler2D tA, tB, tGlass; uniform float uMix, uFog, uReady; uniform vec3 uLit, uFogColor; uniform vec2 uTexel; varying vec2 vUv;
        vec3 seen(vec2 p){ p = clamp(p, 0.0, 1.0); return mix(texture2D(tA, p).rgb, texture2D(tB, p).rgb, uMix); }
        void main(){
          vec3 g = texture2D(tGlass, vUv).rgb; vec2 p = vec2(1.0 - vUv.x, vUv.y); // left stays left
          float a = smoothstep(g.r - 0.16, g.r + 0.2, uFog * 1.06 - 0.02) * (1.0 - g.g * 0.6 * step(0.05, uFog)); // breath
          vec2 s = uTexel * (0.6 + a * 6.0);
          vec3 c = (seen(p + s * vec2(1.0, 0.4)) + seen(p + s * vec2(-0.4, 1.0)) + seen(p - s * vec2(1.0, 0.4)) + seen(p - s * vec2(-0.4, 1.0))) * 0.25;
          c = c * vec3(0.86, 0.92, 0.89) + vec3(0.012, 0.02, 0.018); // old silver, green in the depth of the glass
          vec3 mist = mix(uFogColor, vec3(0.86, 0.89, 0.88), 0.5) * uLit;
          c = mix(c, mist, a * 0.8);
          c = mix(c, vec3(0.2, 0.17, 0.13) * uLit, g.b * 0.75);
          gl_FragColor = vec4(mix(mist * 0.6, c, uReady), 1.0); }`,
    }));
    this.mesh.position.set(...position); this.mesh.rotation.y = yaw;
  }

  /** Forget everything it has seen. Happens by itself after a pause in updates. */
  reset() { this.head = -1; for (const f of this.frames) f.time = -1; }

  _light() {
    const l = this.uniforms.uLit.value, u = this.rig.uniforms, p = this.mesh.position;
    l.set(u.uAmbient.value.r, u.uAmbient.value.g, u.uAmbient.value.b);
    for (let i = 0; i < MAX_LIGHTS; i++) {
      const q = u.uLightPos.value[i], c = u.uLightColor.value[i], d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), a = clamp(1 - d / q.w) ** 2 * 0.8;
      l.addScaledVector(c, a);
    }
    l.set(Math.min(1.1, l.x), Math.min(1.1, l.y), Math.min(1.1, l.z));
  }

  _capture(ps1, scene, camera) {
    const cam = this.camera, { w, h, mesh, figure } = this;
    mesh.updateWorldMatrix(true, false);
    camera.updateWorldMatrix(true, false);
    mesh.worldToLocal(_eye.setFromMatrixPosition(camera.matrixWorld));
    const ex = _eye.x, ey = _eye.y, ez = _eye.z;
    if (ez < 0.03) return false; // behind or inside the glass
    // An eye standing behind the wall, looking back through the glass as if it were a window. The near plane is the glass.
    mesh.localToWorld(cam.position.set(ex, ey, -ez));
    mesh.getWorldQuaternion(cam.quaternion).multiply(_turn);
    const near = ez + 0.004, k = near / ez;
    cam.projectionMatrix.makePerspective((ex - w / 2) * k, (ex + w / 2) * k, (h / 2 - ey) * k, (-h / 2 - ey) * k, near, near + 30);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

    this.head = (this.head + 1) % this.frames.length;
    const f = this.frames[this.head], r = ps1.renderer, res = globals.uResolution.value, rx = res.x, ry = res.y, old = r.getRenderTarget();
    f.time = this.time;
    if (figure) {
      if (!figure.parent) scene.add(figure);
      if (this.autoPlace) { camera.getWorldDirection(_dir); figure.position.set(camera.position.x, this.floorY, camera.position.z); if (Math.hypot(_dir.x, _dir.z) > 0.01) figure.rotation.y = Math.atan2(_dir.x, _dir.z); }
      figure.visible = true;
    }
    mesh.visible = false;
    res.set(f.target.width * 2, f.target.height * 2); // snap on a finer grid: at this size the full wobble is only noise
    r.setRenderTarget(f.target); r.render(scene, cam); r.setRenderTarget(old);
    res.set(rx, ry); mesh.visible = true; if (figure) figure.visible = false;
    return true;
  }

  /** Call once per frame, before ps1.render(). `figure` (if set) stands where the camera is, and only exists in here. */
  update(ps1, scene, camera, dt) {
    if (this.figure) this.figure.visible = false;
    if (ps1.lost) { this.reset(); return; }
    const wall = performance.now(); if (wall - this._wall > 1000) this.reset(); this._wall = wall;
    this.time += dt; this._due -= dt;
    this.uniforms.uFog.value = this.fog;
    this._light();
    if (this._due <= 0 || this.head < 0) { this._capture(ps1, scene, camera); this._due = Math.max(this._due + 1 / RATE, 0); }
    // find the two captures either side of `delay` seconds ago; until there is that much past, hold the oldest
    const n = this.frames.length, want = this.time - this.delay; let a = null, b = null;
    for (let i = 0; i < n; i++) {
      const f = this.frames[(this.head - i + n * 2) % n]; if (this.head < 0 || f.time < 0) break;
      b = a ?? f; a = f; if (f.time <= want) break;
    }
    this.uniforms.uReady.value = a ? 1 : 0;
    if (!a) return;
    this.uniforms.tA.value = a.target.texture; this.uniforms.tB.value = b.target.texture;
    this.uniforms.uMix.value = b.time > a.time ? clamp((want - a.time) / (b.time - a.time)) : 0;
  }

  dispose() { for (const f of this.frames) f.target.dispose(); this.uniforms.tGlass.value.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
