// Low-poly mesh builder. Everything added is merged into one mesh per material, so a detailed prop is 1-4 draw calls.
// Units are metres. Colours are vertex colours, so different tints of one texture still share a mesh.
import * as THREE from 'three';
import { ps1Material } from './material.js';
import { getTexture, TEXTURE_METRES } from './textures.js';

const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1), _c = new THREE.Color();

/** Surface options accepted by every shape: { tex, color, emissive, opacity, alphaTest, doubleSide, scroll, fog, uv:'tile'|'fit', shade } */
export class MeshBuilder {
  constructor(rig) { this.rig = rig; this.batches = new Map(); }

  _batch(o) {
    const key = JSON.stringify([o.tex ?? null, o.emissive ?? 0, o.opacity ?? 1, o.alphaTest ?? 0, !!o.doubleSide, o.scroll ?? 0, o.fog ?? 1, !!o.transparent]);
    if (!this.batches.has(key)) this.batches.set(key, { o, pos: [], nor: [], uv: [], col: [], idx: [] });
    return this.batches.get(key);
  }

  /** Low-level: corners [a,b,c,d] counter-clockwise seen from the front; size in metres drives tiling; seg = [across, up] subdivisions. */
  face(corners, { w, h, seg = [1, 1], matrix = null, uvRect = null, shade = null, ...o } = {}) {
    const b = this._batch(o), [A, B, C, D] = corners.map((c) => new THREE.Vector3(...c));
    if (matrix) for (const p of [A, B, C, D]) p.applyMatrix4(matrix);
    const n = new THREE.Vector3().subVectors(B, A).cross(_v.subVectors(D.equals(A) ? C : D, A)).normalize(); // D == A for triangles
    const m = o.tex ? TEXTURE_METRES[o.tex] : 1;
    const [u0, v0, u1, v1] = uvRect ?? (o.uv === 'fit' ? [0, 0, 1, 1] : [0, 0, w / m, h / m]);
    _c.set(o.color ?? 0xffffff);
    const start = b.pos.length / 3, [sx, sy] = seg;
    for (let j = 0; j <= sy; j++) for (let i = 0; i <= sx; i++) {
      const s = i / sx, t = j / sy;
      const p = new THREE.Vector3().addScaledVector(A, (1 - s) * (1 - t)).addScaledVector(B, s * (1 - t)).addScaledVector(C, s * t).addScaledVector(D, (1 - s) * t);
      const k = shade ? shade(p, s, t) : 1; // baked ambient occlusion: return 0..1
      b.pos.push(p.x, p.y, p.z); b.nor.push(n.x, n.y, n.z);
      b.uv.push(u0 + (u1 - u0) * s, v0 + (v1 - v0) * t);
      b.col.push(_c.r * k, _c.g * k, _c.b * k);
    }
    for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) {
      const a = start + j * (sx + 1) + i, d = a + sx + 1;
      b.idx.push(a, a + 1, d + 1, a, d + 1, d);
    }
    return this;
  }

  static matrix(at = [0, 0, 0], rot = [0, 0, 0]) {
    return new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(_e.set(...rot)), _one);
  }

  /**
   * Box. `at` is the centre of its BASE. `rot` is an XYZ euler about that point. taper scales the top face (1 = straight).
   * `faces` limits sides, letters from 'xXyYzZ' (lowercase = negative side). `per` overrides options per side: { Z: {tex:'tv', uv:'fit'} }.
   */
  box({ size: [w, h, d], at = [0, 0, 0], rot = [0, 0, 0], taper = 1, faces = 'xXYzZ', per = {}, seg = 0, matrix = null, ...o }) {
    let mat = MeshBuilder.matrix(at, rot);
    if (matrix) mat = matrix.clone().multiply(mat);
    const x = w / 2, z = d / 2, tx = x * taper, tz = z * taper;
    const F = {
      Z: [[[-x, 0, z], [x, 0, z], [tx, h, tz], [-tx, h, tz]], w, h], z: [[[x, 0, -z], [-x, 0, -z], [-tx, h, -tz], [tx, h, -tz]], w, h],
      X: [[[x, 0, z], [x, 0, -z], [tx, h, -tz], [tx, h, tz]], d, h], x: [[[-x, 0, -z], [-x, 0, z], [-tx, h, tz], [-tx, h, -tz]], d, h],
      Y: [[[-tx, h, tz], [tx, h, tz], [tx, h, -tz], [-tx, h, -tz]], w, d], y: [[[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]], w, d],
    };
    for (const f of faces) {
      const [c, fw, fh] = F[f];
      const s = seg ? [Math.max(1, Math.round(fw / seg)), Math.max(1, Math.round(fh / seg))] : [1, 1];
      this.face(c, { w: fw, h: fh, seg: s, matrix: mat, ...o, ...(per[f] ?? {}) });
    }
    return this;
  }

  /** Upright quad centred on `at`, facing +Z before `rot`. */
  quad({ size: [w, h], at = [0, 0, 0], rot = [0, 0, 0], seg = [1, 1], matrix = null, ...o }) {
    let mat = MeshBuilder.matrix(at, rot);
    if (matrix) mat = matrix.clone().multiply(mat);
    return this.face([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], { w, h, seg, matrix: mat, uv: 'fit', ...o });
  }

  /** Cylinder / cone / prism along +Y from its base at `at`. caps: 'tb' any subset. */
  cylinder({ r = 0.1, rTop = r, h = 1, sides = 6, at = [0, 0, 0], rot = [0, 0, 0], caps = 't', matrix = null, ...o }) {
    let mat = MeshBuilder.matrix(at, rot);
    if (matrix) mat = matrix.clone().multiply(mat);
    const P = (i, rad, y) => { const a = (i / sides) * Math.PI * 2; return [Math.sin(a) * rad, y, Math.cos(a) * rad]; };
    const fw = 2 * r * Math.sin(Math.PI / sides);
    for (let i = 0; i < sides; i++) {
      this.face([P(i, r, 0), P(i + 1, r, 0), P(i + 1, rTop, h), P(i, rTop, h)], { w: fw, h, matrix: mat, ...o });
      if (caps.includes('t') && rTop > 0) this.face([[0, h, 0], P(i, rTop, h), P(i + 1, rTop, h), [0, h, 0]], { w: rTop, h: rTop, matrix: mat, ...o });
      if (caps.includes('b')) this.face([[0, 0, 0], P(i + 1, r, 0), P(i, r, 0), [0, 0, 0]], { w: r, h: r, matrix: mat, ...o });
    }
    return this;
  }

  /** @returns {THREE.Group} one mesh per material */
  build() {
    const group = new THREE.Group();
    for (const { o, pos, nor, uv, col, idx } of this.batches.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      const mesh = new THREE.Mesh(g, ps1Material({ rig: this.rig, map: o.tex ? getTexture(o.tex) : null, vertexColors: true, emissive: o.emissive ?? 0, opacity: o.opacity ?? 1, transparent: o.transparent ?? (o.opacity ?? 1) < 1, alphaTest: o.alphaTest ?? 0, doubleSide: !!o.doubleSide, scroll: o.scroll ?? [0, 0], fog: o.fog ?? 1 }));
      mesh.userData.tex = o.tex ?? null;
      group.add(mesh);
    }
    return group;
  }
}
