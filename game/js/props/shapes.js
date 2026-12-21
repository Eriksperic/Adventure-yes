// Shapes the plain kit does not have: chamfered extrusions, lathes, curved cloth, tubes and basins.
// Everything still lands in MeshBuilder batches, so one prop stays a handful of draw calls.
import * as THREE from 'three';
import { MeshBuilder } from '../ps1/kit.js';
import { TEXTURE_METRES } from '../ps1/textures.js';

export const PI = Math.PI, TAU = PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Multiply a 0xrrggbb colour by k. */
export const dim = (hex, k) => (Math.min(255, (hex >> 16) * k) << 16) | (Math.min(255, ((hex >> 8) & 255) * k) << 8) | Math.min(255, (hex & 255) * k);
/** Deterministic 0..1 noise, so a prop always looks the same. */
export const rand = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

const _c = new THREE.Color();
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class Shaper extends MeshBuilder {
  /**
   * Curved sheet. fn(u, v) -> [x, y, z] for u, v in 0..1; the front is du x dv. Normals are smooth unless `flat`.
   * w, h (metres) drive tiling when uv is not 'fit'. shade(p, u, v) as in the kit. color may be a function (u, v) -> hex.
   */
  surf(nu, nv, fn, { w = 1, h = 1, flat = false, matrix = null, at, rot, shade = null, uvRect = null, ...o } = {}) {
    if (at || rot) matrix = matrix ? matrix.clone().multiply(MeshBuilder.matrix(at, rot)) : MeshBuilder.matrix(at, rot);
    if (flat) {
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const u0 = i / nu, u1 = (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv;
        this.face([fn(u0, v0), fn(u1, v0), fn(u1, v1), fn(u0, v1)], { w: w / nu, h: h / nv, matrix, shade: shade && ((p, s, t) => shade(p, lerp(u0, u1, s), lerp(v0, v1, t))), ...o, uvRect: o.uv === 'fit' ? [u0, v0, u1, v1] : null });
      }
      return this;
    }
    const b = this._batch(o), start = b.pos.length / 3, p = new THREE.Vector3(), n = new THREE.Vector3();
    const m = o.tex ? TEXTURE_METRES[o.tex] : 1, [a0, b0, a1, b1] = uvRect ?? (o.uv === 'fit' ? [0, 0, 1, 1] : [0, 0, w / m, h / m]);
    const nm = matrix ? new THREE.Matrix3().getNormalMatrix(matrix) : null, e = 0.01;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, u0 = Math.max(0, u - e), u1 = Math.min(1, u + e), v0 = Math.max(0, v - e), v1 = Math.min(1, v + e);
      p.set(...fn(u, v));
      n.set(...cross(sub(fn(u1, v), fn(u0, v)), sub(fn(u, v1), fn(u, v0))));
      if (n.lengthSq() < 1e-16) { const q = clamp(v, 0.03, 0.97), r = clamp(u, 0.03, 0.97); n.set(...cross(sub(fn(Math.min(1, r + e), q), fn(r - e, q)), sub(fn(r, Math.min(1, q + e)), fn(r, q - e)))); }
      n.normalize();
      if (matrix) { p.applyMatrix4(matrix); n.applyMatrix3(nm).normalize(); }
      _c.set((typeof o.color === 'function' ? o.color(u, v) : o.color) ?? 0xffffff);
      const k = shade ? shade(p, u, v) : 1;
      b.pos.push(p.x, p.y, p.z); b.nor.push(n.x, n.y, n.z); b.uv.push(lerp(a0, a1, u), lerp(b0, b1, v)); b.col.push(_c.r * k, _c.g * k, _c.b * k);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = start + j * (nu + 1) + i, d = a + nu + 1; b.idx.push(a, a + 1, d + 1, a, d + 1, d); }
    return this;
  }

  /**
   * Convex outline [[x, y], ...], counter-clockwise seen from the front, extruded along Z (z -depth/2 .. depth/2).
   * front/back scale the outline at that end. caps: any of 'fb'.
   */
  extrude(pts, depth, { front = 1, back = 1, caps = 'f', at, rot, matrix = null, cap = {}, side = {}, skip = [], ...o } = {}) {
    let mat = MeshBuilder.matrix(at, rot); if (matrix) mat = matrix.clone().multiply(mat);
    const z = depth / 2, n = pts.length, F = (p) => [p[0] * front, p[1] * front, z], B = (p) => [p[0] * back, p[1] * back, -z];
    for (let i = 0; i < n; i++) {
      if (skip.includes(i)) continue;
      const a = pts[i], b = pts[(i + 1) % n];
      this.face([F(a), B(a), B(b), F(b)], { w: depth, h: Math.hypot(a[0] - b[0], a[1] - b[1]), matrix: mat, ...o, ...side });
    }
    if (caps.includes('f')) this.poly(pts.map(F), { matrix: mat, ...o, ...cap });
    if (caps.includes('b')) this.poly(pts.map(B).reverse(), { matrix: mat, ...o, ...cap });
    return this;
  }

  /** Flat convex polygon, counter-clockwise from the front, planar texture coordinates. fit = [cx, cy, w, h] stretches one picture over that rectangle. */
  poly(pts, { matrix = null, shade = null, fit = null, ...o } = {}) {
    const b = this._batch(o), V = pts.map((p) => new THREE.Vector3(...p)), start = b.pos.length / 3, m = o.tex ? TEXTURE_METRES[o.tex] : 1;
    const n = new THREE.Vector3();
    for (let i = 0; i < V.length; i++) { const a = V[i], c = V[(i + 1) % V.length]; n.x += (a.y - c.y) * (a.z + c.z); n.y += (a.z - c.z) * (a.x + c.x); n.z += (a.x - c.x) * (a.y + c.y); }
    n.normalize();
    const ax = Math.abs(n.x), ay = Math.abs(n.y), uvOf = (p) => (ay > 0.7 ? [p.x, -p.z] : ax > 0.7 ? [-p.z, p.y] : [p.x, p.y]), uvs = V.map(fit ? (p) => [((p.x - fit[0]) / fit[2] + 0.5) * m, ((p.y - fit[1]) / fit[3] + 0.5) * m] : uvOf);
    if (matrix) { for (const p of V) p.applyMatrix4(matrix); n.transformDirection(matrix); }
    _c.set(o.color ?? 0xffffff);
    V.forEach((p, i) => { const k = shade ? shade(p, 0, 0) : 1; b.pos.push(p.x, p.y, p.z); b.nor.push(n.x, n.y, n.z); b.uv.push(uvs[i][0] / m, uvs[i][1] / m); b.col.push(_c.r * k, _c.g * k, _c.b * k); });
    for (let i = 1; i < V.length - 1; i++) b.idx.push(start, start + i, start + i + 1);
    return this;
  }

  /**
   * Turned shape around +Y. profile = [[radius, y, colour?], ...] bottom to top (outside faces out).
   * sx, sz squash it into an ellipse; pow > 2 squares it off; faceted by default like a real low-poly model, `round` for smooth normals.
   */
  lathe(profile, { sides = 8, at, rot, matrix = null, sx = 1, sz = 1, pow = 2, inside = false, round = true, phase = 0, color, shade = null, ...o } = {}) {
    let mat = MeshBuilder.matrix(at, rot); if (matrix) mat = matrix.clone().multiply(mat);
    const P = (i, r, y) => { const a = ((i % sides) / sides) * TAU + phase, s = Math.sin(a), c = Math.cos(a), k = pow === 2 ? 1 : (Math.abs(s) ** pow + Math.abs(c) ** pow) ** (-1 / pow); return [s * r * k * sx, y, c * r * k * sz]; };
    const nm = new THREE.Matrix3().getNormalMatrix(mat), p = new THREE.Vector3(), n = new THREE.Vector3(), sgn = inside ? -1 : 1;
    for (let j = 0; j < profile.length - 1; j++) {
      const [r0, y0, c0] = profile[j], [r1, y1, c1] = profile[j + 1], L = Math.hypot(r1 - r0, y1 - y0);
      if (L < 1e-9) continue;
      const opt = { ...o, w: (TAU * Math.max(r0, r1)) / sides, h: L, matrix: mat, color: c0 ?? color };
      if (!round) {
        for (let i = 0; i < sides; i++) {
          let q = [P(i, r0, y0), P(i + 1, r0, y0), P(i + 1, r1, y1), P(i, r1, y1)];
          if (r0 < 1e-6) q = [q[0], q[2], q[3], q[0]]; // a point at the bottom: D == A keeps the kit's normal valid
          if (inside) q = r0 < 1e-6 ? [q[0], q[2], q[1], q[0]] : [q[1], q[0], q[3], q[2]];
          if (r1 < 1e-6) q = [q[0], q[1], q[2], q[0]];
          this.face(q, { ...opt, shade });
        }
        continue;
      }
      const b = this._batch(o), start = b.pos.length / 3, m = o.tex ? TEXTURE_METRES[o.tex] : 1, nr = (y1 - y0) / L, ny = (r0 - r1) / L;
      for (const [r, y, cc, v] of [[r0, y0, c0 ?? color, 0], [r1, y1, c0 ?? color, L]]) for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * TAU + phase;
        p.set(...P(i, r, y)).applyMatrix4(mat);
        n.set((Math.sin(a) * nr) / sx, ny, (Math.cos(a) * nr) / sz).multiplyScalar(sgn).applyMatrix3(nm).normalize();
        _c.set(cc ?? 0xffffff); const k = shade ? shade(p, i / sides, v) : 1;
        b.pos.push(p.x, p.y, p.z); b.nor.push(n.x, n.y, n.z); b.uv.push(((i / sides) * TAU * Math.max(r0, r1)) / m, (y0 + v) / m); b.col.push(_c.r * k, _c.g * k, _c.b * k);
      }
      for (let i = 0; i < sides; i++) {
        const a = start + i, d = a + sides + 1;
        const t = inside ? [a + 1, a, d, a + 1, d, d + 1] : [a, a + 1, d + 1, a, d + 1, d];
        if (r0 > 1e-6) b.idx.push(t[0], t[1], t[2]);
        if (r1 > 1e-6 || inside) b.idx.push(t[3], t[4], t[5]);
        else if (r0 <= 1e-6) b.idx.push(t[3], t[4], t[5]);
      }
    }
    return this;
  }

  /** Door or lid lying in XY, standing on y = 0: rounded outline, square edge of depth T, soft shoulder up to a flat tessellated front at T + swell. */
  slab(w, h, r, T, { swell = 0.016, inset = 0.045, seg = [4, 4], back = false, matrix = null, at, rot, edge = {}, ...o } = {}) {
    let mat = MeshBuilder.matrix(at, rot); if (matrix) mat = matrix.clone().multiply(mat);
    const steps = 2, out = rounded(w, h, r, { base: true, steps }), x = w / 2 - inset, y0 = inset, y1 = h - inset, z = T + swell;
    this.extrude(out, T, { at: [0, 0, T / 2], matrix: mat, caps: back ? 'b' : '', ...o, ...edge });
    const q = [[x, y0], [x, y1], [-x, y1], [-x, y0]], n = steps + 1;
    out.forEach((p, i) => { const j = (i + 1) % out.length, a = q[Math.floor(i / n)], c = q[Math.floor(j / n)], P = out[j]; // corner points share one inner corner
      this.face(a === c ? [[...a, z], [...p, T], [...P, T], [...a, z]] : [[...p, T], [...P, T], [...c, z], [...a, z]], { w: 0.2, h: 0.05, matrix: mat, ...o }); });
    this.quad({ size: [x * 2 + inset, y1 - y0 + inset], at: [0, h / 2, T - 0.002], matrix: mat, ...o, uv: 'tile' }); // same colour behind the seams, where vertex snapping would open pinholes
    return this.quad({ size: [x * 2, y1 - y0], at: [0, h / 2, z], seg, matrix: mat, ...o, uv: 'tile' });
  }

  /** Bent pipe through points. r may be a function of 0..1 along it. */
  tube(pts, r, { sides = 4, caps = true, at, rot, matrix = null, ...o } = {}) {
    let mat = MeshBuilder.matrix(at, rot); if (matrix) mat = matrix.clone().multiply(mat);
    const V = pts.map((p) => new THREE.Vector3(...p)), R = typeof r === 'function' ? r : () => r, rings = [];
    const up = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), T = new THREE.Vector3();
    V.forEach((p, i) => {
      T.subVectors(V[Math.min(V.length - 1, i + 1)], V[Math.max(0, i - 1)]).normalize();
      if (i === 0) { up.set(0, 1, 0); if (Math.abs(T.y) > 0.8) up.set(0, 0, 1); }
      X.crossVectors(up, T).normalize(); Y.crossVectors(T, X); up.copy(Y); // carry the frame along so the tube never twists
      const rad = R(i / (V.length - 1)), ring = [];
      for (let k = 0; k < sides; k++) { const a = ((k + 0.5) / sides) * TAU; ring.push(new THREE.Vector3().copy(p).addScaledVector(X, Math.cos(a) * rad).addScaledVector(Y, Math.sin(a) * rad).toArray()); }
      rings.push(ring);
    });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) {
      const k1 = (k + 1) % sides, L = V[i].distanceTo(V[i + 1]);
      this.face([rings[i][k], rings[i][k1], rings[i + 1][k1], rings[i + 1][k]], { w: 0.05, h: L, matrix: mat, ...o });
    }
    if (caps) { this.poly([...rings[0]].reverse(), { matrix: mat, ...o }); this.poly(rings.at(-1), { matrix: mat, ...o }); }
    return this;
  }

  /**
   * Sink or tub: a flat rim with a superellipse hole and a bowl that sinks into it. Origin at the rim's centre.
   * outer/inner = [w, d]; outerPow squares the rim's outline (99 = rectangle); rings = [[scale, y], ...] from the rim inwards.
   */
  basin({ outer, inner, offset = [0, 0], outerPow = 99, innerPow = 3, sides = 16, rings, rim = {}, bowl = {}, matrix = null, at, rot, ...o }) {
    let mat = MeshBuilder.matrix(at, rot); if (matrix) mat = matrix.clone().multiply(mat);
    const P = (i, w, d, pow, ox = 0, oz = 0) => { const a = (i / sides) * TAU, s = Math.sin(a), c = Math.cos(a), k = pow > 50 ? 1 / Math.max(Math.abs(s), Math.abs(c)) : (Math.abs(s) ** pow + Math.abs(c) ** pow) ** (-1 / pow); return [ox + (s * k * w) / 2, oz + (c * k * d) / 2]; };
    const V = ([x, z], y) => [x, y, z];
    for (let i = 0; i < sides; i++) {
      const a = P(i, ...outer, outerPow), b = P(i + 1, ...outer, outerPow), c = P(i, ...inner, innerPow, ...offset), d = P(i + 1, ...inner, innerPow, ...offset);
      this.face([V(a, 0), V(b, 0), V(d, 0), V(c, 0)], { w: 0.1, h: 0.1, matrix: mat, ...o, ...rim });
    }
    const all = [[1, 0], ...rings], depth = -rings.at(-1)[1];
    this.surf(sides, all.length - 1, (u, v) => {
      const f = v * (all.length - 1), j = Math.min(all.length - 2, Math.floor(f)), t = f - j, s = lerp(all[j][0], all[j + 1][0], t), y = lerp(all[j][1], all[j + 1][1], t);
      const a = u * TAU, sn = Math.sin(a), cs = Math.cos(a), k = (Math.abs(sn) ** innerPow + Math.abs(cs) ** innerPow) ** (-1 / innerPow);
      return [offset[0] + (sn * k * inner[0] * s) / 2, y, offset[1] + (cs * k * inner[1] * s) / 2];
    }, { w: inner[0] * 2, h: depth * 2, matrix: mat, shade: (p, u, v) => lerp(0.98, 0.72, v), ...o, ...bowl });
    const last = all.at(-1);
    this.poly(Array.from({ length: sides }, (_, i) => V(P(i, inner[0] * last[0], inner[1] * last[0], innerPow, ...offset), last[1])), { matrix: mat, shade: () => 0.74, ...o, ...bowl });
    return this;
  }

  /**
   * Merge, then bake a little light into the vertex colours: undersides dark, sides a touch darker than tops, and
   * (ground) the last centimetres above the floor in shadow, so furniture sits on the carpet rather than hovering.
   */
  done({ ground = 0, name = '' } = {}) {
    const g = this.build();
    g.name = name;
    for (const m of g.children) {
      dropEmptyTriangles(m.geometry);
      const { position: p, normal: n, color: c } = m.geometry.attributes;
      if (m.material.uniforms.uEmissive.value > 0.5) continue;
      for (let i = 0; i < p.count; i++) {
        const ny = n.getY(i);
        let k = ny > 0.5 ? 1.04 : ny < -0.5 ? 0.62 : lerp(0.86, 0.95, Math.abs(n.getZ(i)));
        if (ground) k *= lerp(0.55, 1, smooth(-0.05, ground, p.getY(i)));
        c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
      }
    }
    return g;
  }
}

/** The kit builds triangles as quads with two corners in one place; throw the empty halves away. */
function dropEmptyTriangles(geo) {
  const p = geo.attributes.position, idx = geo.index.array, out = [];
  const same = (a, b) => Math.abs(p.getX(a) - p.getX(b)) + Math.abs(p.getY(a) - p.getY(b)) + Math.abs(p.getZ(a) - p.getZ(b)) < 1e-7;
  for (let i = 0; i < idx.length; i += 3) if (!same(idx[i], idx[i + 1]) && !same(idx[i + 1], idx[i + 2]) && !same(idx[i], idx[i + 2])) out.push(idx[i], idx[i + 1], idx[i + 2]);
  geo.setIndex(out);
}

/**
 * Give a group the shared prop interface. states = { name: (value) => {} }; unknown states are ignored,
 * so the story layer can call set() on anything. set() returns true when the prop knew the state.
 */
export function finish(group, { states = {}, update = null, parts = {} } = {}) {
  group.userData.states = Object.keys(states);
  group.userData.set = (state, value) => { const f = Object.hasOwn(states, state) ? states[state] : null; if (f) f(value); return !!f; };
  group.userData.parts = parts;
  if (update) group.userData.update = update;
  return group;
}

/** Rectangle outline with cut corners, centred on (0, 0) or standing on y = 0. Counter-clockwise from the lower right. */
export function rounded(w, h, r, { base = false, steps = 1, top = r, bottom = r } = {}) {
  const pts = [], y0 = base ? h / 2 : 0, x = w / 2, y = h / 2;
  const corner = (cx, cy, rad, a0) => { if (!rad) { pts.push([cx, cy + y0]); return; } const sx = Math.sign(cx), sy = Math.sign(cy); for (let i = 0; i <= steps; i++) { const a = a0 + (i / steps) * (PI / 2); pts.push([cx - sx * rad + Math.cos(a) * rad, cy - sy * rad + Math.sin(a) * rad + y0]); } };
  corner(x, -y, bottom, -PI / 2); corner(x, y, top, 0); corner(-x, y, top, PI / 2); corner(-x, -y, bottom, PI);
  return pts;
}

/**
 * Brightness of a mesh. The game highlights things by scaling uColor from userData.baseColor and puts that back afterwards,
 * so the current value is always recorded there: a light that went out while you looked at it must not come back when you look away.
 */
export const tint = (mesh, k) => { (mesh.userData.baseColor ??= new THREE.Color()).setScalar(k); mesh.material.uniforms.uColor.value.setScalar(k); };
export const glow = (mesh, emissive, k = 1) => { mesh.material.uniforms.uEmissive.value = emissive; tint(mesh, k); };

/** Speed that follows its target with inertia; frame-rate independent. */
export class Spinner {
  constructor(max, up = 1.2, down = 2.6) { this.max = max; this.up = up; this.down = down; this.speed = 0; this.angle = 0; this.on = false; }
  set(on, instant = false) { this.on = !!on; if (instant) this.speed = this.on ? this.max : 0; }
  update(dt) {
    const target = this.on ? this.max : 0;
    this.speed += (target - this.speed) * (1 - Math.exp(-dt / (this.on ? this.up : this.down)));
    if (!this.on && this.speed < this.max * 0.012) this.speed = 0;
    this.angle = (this.angle + this.speed * dt) % TAU;
    return this.angle;
  }
  get level() { return this.speed / this.max; }
}
