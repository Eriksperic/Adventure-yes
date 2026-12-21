// Dust in the light. One draw call; all movement happens in the vertex shader.
// A mote is only as bright as the light it is passing through, so they gather in window light and vanish in corners.
import * as THREE from 'three';
import { globals, MAX_LIGHTS } from './material.js';
import { rng } from './paint.js';

export class DustMotes {
  /**
   * bounds: { min: [x, y, z], max: [x, y, z] }, or [minX, maxX, minZ, maxZ] like the layout, floor to `height`.
   * Settable any time: .strength (0..1.5), .speed (0 = hanging still).
   */
  constructor({ rig, bounds, count = 120, height = 2.4 }) {
    const [[x0, y0, z0], [x1, y1, z1]] = Array.isArray(bounds) ? [[bounds[0], 0.05, bounds[2]], [bounds[1], height, bounds[3]]] : [bounds.min, bounds.max];
    const r = rng('motes'), at = new Float32Array(count * 3), odd = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) { at.set([r(), r(), r()], i * 3); odd.set([r.range(-1, 1), r.range(-1, 1), r.range(0.35, 1), r() * 6.28], i * 4); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('odd', new THREE.BufferAttribute(odd, 4));
    this.strength = 1; this.speed = 1;
    this.uniforms = { ...rig.uniforms, uResolution: globals.uResolution, uMin: { value: new THREE.Vector3(x0, y0, z0) }, uSpan: { value: new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0) }, uClock: { value: 0 }, uStrength: { value: 1 } };
    this.object = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec4 odd; uniform vec3 uMin, uSpan, uAmbient; uniform vec2 uResolution, uFogRange; uniform float uClock, uStrength;
        uniform vec4 uLightPos[${MAX_LIGHTS}]; uniform vec3 uLightColor[${MAX_LIGHTS}]; uniform vec4 uLightBounds[${MAX_LIGHTS}];
        varying vec3 vC;
        void main(){
          float t = uClock;
          vec3 drift = vec3(odd.x * 0.022, -0.009 - 0.012 * odd.z, odd.y * 0.018) * t; // metres: sideways, and very slowly down
          vec3 sway = vec3(sin(t * 0.31 * odd.z + odd.w), sin(t * 0.23 + odd.w * 2.0) * 0.6, cos(t * 0.27 * odd.z + odd.w * 1.7)) * 0.09;
          vec3 f = fract(position + drift / uSpan);
          vec3 p = uMin + f * uSpan + sway;
          vec3 e = min(f, 1.0 - f) * uSpan; // fade at the edges, so nobody sees one wrap around
          float a = clamp(min(e.x, min(e.y, e.z)) * 5.0, 0.0, 1.0);
          vec3 light = uAmbient * 0.18;
          for (int i = 0; i < ${MAX_LIGHTS}; i++) {
            float att = clamp(1.0 - distance(uLightPos[i].xyz, p) / (uLightPos[i].w * 0.8), 0.0, 1.0); vec4 b = uLightBounds[i];
            light += uLightColor[i] * att * att * 1.5 * step(b.x, p.x) * step(p.x, b.y) * step(b.z, p.z) * step(p.z, b.w);
          }
          vec4 v = viewMatrix * vec4(p, 1.0); float d = length(v.xyz);
          a *= smoothstep(0.25, 0.7, d) * (1.0 - smoothstep(2.5, 6.0, d) * 0.85);
          a *= 0.45 + 0.55 * sin(t * (0.5 + odd.z * 0.7) + odd.w * 3.0); // turning, catching it, losing it
          vC = light * light * max(a, 0.0) * (0.35 + 0.4 * odd.z) * uStrength;
          gl_Position = projectionMatrix * v;
          gl_PointSize = max(1.0, floor(uResolution.y / 240.0 * (d < 1.1 ? 2.0 : 1.0)));
        }`,
      fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(min(vC, vec3(0.55)), 1.0); }',
    }));
    this.object.frustumCulled = false; this.object.renderOrder = 10;
  }

  update(dt) { this.uniforms.uClock.value += dt * this.speed; this.uniforms.uStrength.value = this.strength; }

  dispose() { this.object.geometry.dispose(); this.object.material.dispose(); }
}
