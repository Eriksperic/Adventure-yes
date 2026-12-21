// Everything between the scene and the glass of the television.
//   scene at 240 lines -> ghost (a little of the last frame) -> quarter-size blur (haze)
//   -> grade + 15-bit colour + ordered dither at 240 lines -> upscale with a whisper of scanline.
// Only the last pass runs at screen size, and it is one texture read.
import * as THREE from 'three';
import { globals } from './material.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const MAX_OUTPUT_LINES = 1080; // never shade more than this, whatever the phone's screen

const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms, vertexShader: VERT, fragmentShader });

const GHOST = /* glsl */ `
uniform sampler2D tScene, tPrev; uniform float uKeep; varying vec2 vUv;
void main(){ vec3 c = texture2D(tScene, vUv).rgb, p = texture2D(tPrev, vUv).rgb;
  // bright things linger, like phosphor; dark things do not smear
  float k = uKeep * (0.55 + 0.45 * smoothstep(0.1, 0.8, max(p.r, max(p.g, p.b))));
  vec3 d = p - c; d *= step(2.5 / 255.0, abs(d)); // let the last few levels go, or an 8-bit target never forgets
  gl_FragColor = vec4(c + d * k, 1.0); }`;

const BLUR = /* glsl */ `
uniform sampler2D tSrc; uniform vec2 uStep; uniform float uKnee; varying vec2 vUv;
vec3 s(float o){ vec3 c = texture2D(tSrc, vUv + uStep * o).rgb; return c * mix(1.0, 0.2 + 1.25 * smoothstep(0.25, 0.95, dot(c, vec3(0.3, 0.59, 0.11))), uKnee); }
void main(){ gl_FragColor = vec4(s(0.0) * 0.204 + (s(1.41) + s(-1.41)) * 0.18 + (s(3.29) + s(-3.29)) * 0.13 + (s(5.2) + s(-5.2)) * 0.063 + (s(7.2) + s(-7.2)) * 0.025, 1.0); }`;

const GRADE = /* glsl */ `
uniform sampler2D tScene, tHaze; uniform vec2 uSize; uniform vec3 uTint; uniform float uDither, uBrightness, uHaze, uVignette; varying vec2 vUv;
float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
void main(){
  vec3 c = texture2D(tScene, vUv).rgb, h = texture2D(tHaze, vUv).rgb;
  // haze: light spills over its edges, and the air between lifts the blacks
  vec3 screen = 1.0 - (1.0 - clamp(c, 0.0, 1.0)) * (1.0 - min(h, 1.0) * 0.72);
  c = mix(c, mix(screen, h, 0.22), uHaze);
  c *= uTint;
  vec2 q = vUv * 2.0 - 1.0; float v = dot(q * vec2(0.86, 1.0), q * vec2(0.86, 1.0));
  c *= 1.0 - uVignette * smoothstep(0.25, 2.0, v) * vec3(0.86, 1.0, 0.94); // corners fall off toward rose, not black
  c = pow(max(c, 0.0), vec3(1.0 / uBrightness)); // brightness opens the shadows first: that is what a phone in daylight needs
  vec2 px = floor(vUv * uSize);
  float b = bayer2(px * 0.5) * 0.25 + bayer2(px) + 0.03125 - 0.5;
  c = floor(c * 31.0 + 0.5 + b * uDither) / 31.0;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`;

const PRESENT = /* glsl */ `
uniform sampler2D tFrame; uniform vec2 uSize; uniform float uSharp, uScan; varying vec2 vUv;
void main(){
  // nearest-neighbour, but the seams between pixels are antialiased, so 4.5x zoom does not give uneven pixels
  vec2 p = vUv * uSize, f = fract(p) - 0.5; float flat_ = 0.5 - 0.5 / uSharp; vec2 e = (f - clamp(f, -flat_, flat_)) * uSharp + 0.5;
  vec3 c = texture2D(tFrame, (floor(p) + e) / uSize).rgb;
  c *= 1.0 - uScan * (0.5 + 0.5 * cos(f.y * 6.28318 + 3.14159)) * (1.0 - 0.5 * c.g); // darkest between the lines
  gl_FragColor = vec4(c, 1.0); }`;

const mood = (m = {}) => ({ tint: new THREE.Color(m.tint ?? 0xffffff), haze: m.haze ?? 0.6, vignette: m.vignette ?? 0.4 });

export class PS1Renderer {
  /**
   * settings (all live): dither 0..1, brightness ~0.7..1.6 (1 = as painted), haze 0..1, ghost 0..1, scanlines 0..1.
   * haze here is the player's preference; it scales the haze of the current mood.
   */
  constructor(canvas, { height = 240 } = {}) {
    this.canvas = canvas;
    this.maxOutputLines = MAX_OUTPUT_LINES; // lower it and call resize() if the phone struggles
    this.internalHeight = height;
    this.settings = { dither: 1, brightness: 1, haze: 1, ghost: 0.5, scanlines: 0.5 };
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.setPixelRatio(1);
    const rt = (filter, depthBuffer) => new THREE.WebGLRenderTarget(4, 4, { minFilter: filter, magFilter: filter, depthBuffer, generateMipmaps: false });
    this.target = rt(THREE.LinearFilter, true);
    this._ghost = [rt(THREE.LinearFilter, false), rt(THREE.LinearFilter, false)];
    this._blur = [rt(THREE.LinearFilter, false), rt(THREE.LinearFilter, false)];
    this._frame = rt(THREE.LinearFilter, false);
    this._ghostMat = pass({ tScene: { value: this.target.texture }, tPrev: { value: null }, uKeep: { value: 0 } }, GHOST);
    this._blurMat = pass({ tSrc: { value: null }, uStep: { value: new THREE.Vector2() }, uKnee: { value: 1 } }, BLUR);
    this.postMaterial = pass({ tScene: { value: null }, tHaze: { value: this._blur[1].texture }, uSize: { value: new THREE.Vector2() }, uTint: { value: new THREE.Color(1, 1, 1) }, uDither: { value: 1 }, uBrightness: { value: 1 }, uHaze: { value: 0 }, uVignette: { value: 0 } }, GRADE);
    this._presentMat = pass({ tFrame: { value: this._frame.texture }, uSize: { value: new THREE.Vector2() }, uSharp: { value: 4 }, uScan: { value: 0 } }, PRESENT);
    this.postScene = new THREE.Scene();
    this._quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMaterial);
    this._quad.frustumCulled = false;
    this.postScene.add(this._quad);
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._from = mood(); this._to = mood(); this.mood = mood(); this._moodT = 1; this._moodSeconds = 1;
    this._last = 0; this._flip = 0; this._fresh = true; this.lost = false;
    this.width = this.height = 0;
    // three.js re-uploads geometry and textures itself after a restore; the render targets' contents are gone.
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this._fresh = true; });
    this.resize();
  }

  get aspect() { return this.width / this.height; }

  /** Call when the canvas changes size. A canvas that is hidden or has no layout yet keeps its last good size. */
  resize() {
    let w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!(w > 0 && h > 0)) { if (this.width) return; w = 960; h = 432; }
    this.height = this.internalHeight;
    this.width = Math.min(this.internalHeight * 4, Math.max(2, Math.round((this.internalHeight * w) / h / 2) * 2));
    const dpr = globalThis.devicePixelRatio || 1, k = Math.min(dpr, this.maxOutputLines / h);
    this.renderer.setSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), false);
    const { width, height } = this, bw = Math.max(1, width >> 2), bh = Math.max(1, height >> 2);
    this.target.setSize(width, height); this._frame.setSize(width, height);
    for (const t of this._ghost) t.setSize(width, height);
    for (const t of this._blur) t.setSize(bw, bh);
    globals.uResolution.value.set(width, height);
    this.postMaterial.uniforms.uSize.value.set(width, height);
    this._presentMat.uniforms.uSize.value.set(width, height);
    this._zoom = (h * k) / height;
    this._presentMat.uniforms.uSharp.value = Math.max(1, this._zoom);
    this._fresh = true;
  }

  /**
   * Drift to a new mood. Omitted fields go back to their defaults.
   * @param {{ tint?: number, haze?: number, vignette?: number }} m tint multiplies the picture (0xffffff = none); haze 0..1; vignette 0..1
   */
  setMood(m, seconds = 1) {
    this._from.tint.copy(this.mood.tint); this._from.haze = this.mood.haze; this._from.vignette = this.mood.vignette;
    this._to = mood(m); this._moodT = 0; this._moodSeconds = seconds;
    if (!(seconds > 0)) this._stepMood(0);
  }

  _stepMood(dt) {
    if (this._moodT >= 1) return;
    this._moodT = this._moodSeconds > 0 ? Math.min(1, this._moodT + dt / this._moodSeconds) : 1;
    const t = this._moodT * this._moodT * (3 - 2 * this._moodT), a = this._from, b = this._to, m = this.mood;
    m.tint.lerpColors(a.tint, b.tint, t); m.haze = a.haze + (b.haze - a.haze) * t; m.vignette = a.vignette + (b.vignette - a.vignette) * t;
  }

  /** Forget the previous frame, e.g. right after a cut. */
  clearGhost() { this._fresh = true; }

  _draw(material, target) { this._quad.material = material; this.renderer.setRenderTarget(target); this.renderer.render(this.postScene, this.postCamera); }

  render(scene, camera) {
    if (this.lost || !this.width) return;
    const now = performance.now(), dt = Math.min(0.1, Math.max(0, (now - this._last) / 1000)); this._last = now;
    this._stepMood(dt);
    const s = this.settings, r = this.renderer, g = this.postMaterial.uniforms, haze = Math.min(1, Math.max(0, this.mood.haze * s.haze));
    r.setRenderTarget(this.target);
    r.render(scene, camera);

    let src = this.target;
    if (s.ghost > 0) {
      const cur = this._ghost[this._flip], prev = this._ghost[1 - this._flip], u = this._ghostMat.uniforms;
      this._flip = 1 - this._flip;
      u.tPrev.value = prev.texture;
      u.uKeep.value = this._fresh ? 0 : Math.pow(0.72 * Math.min(1, s.ghost), dt * 60 < 0.5 ? 0.5 : dt * 60); // the same trail at any frame rate
      this._draw(this._ghostMat, cur);
      src = cur; this._fresh = false;
    } else this._fresh = true;

    if (haze > 0.001) {
      const u = this._blurMat.uniforms;
      u.tSrc.value = src.texture; u.uStep.value.set(4 / this.width, 0); u.uKnee.value = 1; this._draw(this._blurMat, this._blur[0]);
      u.tSrc.value = this._blur[0].texture; u.uStep.value.set(0, 4 / this.height); u.uKnee.value = 0; this._draw(this._blurMat, this._blur[1]);
    }

    g.tScene.value = src.texture; g.uTint.value.copy(this.mood.tint); g.uHaze.value = haze; g.uVignette.value = this.mood.vignette;
    g.uDither.value = s.dither; g.uBrightness.value = Math.max(0.2, s.brightness);
    this._draw(this.postMaterial, this._frame);
    this._presentMat.uniforms.uScan.value = this._zoom >= 2 ? s.scanlines * 0.22 : 0; // needs a couple of screen pixels per line to exist at all
    this._draw(this._presentMat, null);
  }

  dispose() {
    for (const t of [this.target, this._frame, ...this._ghost, ...this._blur]) t.dispose();
    for (const m of [this.postMaterial, this._ghostMat, this._blurMat, this._presentMat]) m.dispose();
    this._quad.geometry.dispose(); this.renderer.dispose();
  }
}
