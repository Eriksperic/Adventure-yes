// The house from the garden, at midnight. Only the title screen goes out here.
// Proportions and viewpoint are worked out from one photograph: the long wall lies on z = 0 facing +Z, the gable with the porch
// on x = 0 facing +X. There are no lamps; the moon is behind you, and its light and shadows are baked into the vertex colours.
import * as THREE from 'three';
import { Shaper, PI, TAU, lerp, smooth, rand, dim } from '../props/shapes.js';
import { LightRig } from '../ps1/material.js';

const EYE = [14.2, 4.98, 9.44], YAW = 0.885, PITCH = -0.155, WIDE = 56.6; // degrees across; the height follows the screen
const L = 9.4, W = 8.57, EAVE = 2.71, RIDGE = 4.34, OUT = 0.56, SIDE = 0.35, MID = -W / 2;
const MOON = new THREE.Vector3(0.34, 0.6, 0.72).normalize(), MOONLIGHT = [0.56, 0.75, 1.1], NIGHT = [0.115, 0.155, 0.28];
const WHITE = 0xe4e0d8, FLAT = [-PI / 2, 0, 0];
const roofY = (z) => RIDGE - (Math.abs(z - MID) * (RIDGE - EAVE)) / (W / 2 + OUT);
const porchY = (x) => lerp(2.6, 2.08, x / 2.9);

/** A place on the lawn: d metres away, in the direction of column u (0..1) of the picture. */
const spot = (u, d) => { const t = Math.atan((u - 0.5) * 2 * Math.tan((WIDE / 2) * (PI / 180))), a = YAW - t; return [EYE[0] - Math.sin(a) * d, EYE[2] - Math.cos(a) * d]; };
/** How high something d metres away must be to reach row v (0 = top) of the photograph. */
const reach = (v, d) => EYE[1] + d * Math.tan(PITCH + Math.atan((0.5 - v) * 2 * 0.2486));

export function buildOutside() {
  const rig = new LightRig({ ambient: 0xffffff, fogColor: 0x18203a, fogNear: 26, fogFar: 170 }), b = new Shaper(rig), sky = new Shaper(rig);
  const crowns = []; // [x, y, z, rx, ry]: for shadows, and so that leaves know which way is out
  const box = (w, h, d, x, y, z, color, o = {}) => b.box({ size: [w, h, d], at: [x, y, z], color, ...o });

  // ---- the ground
  const lines = (stops) => stops.flatMap(([from, to, step]) => Array.from({ length: Math.round((to - from) / step) }, (_, i) => from + i * step));
  const xs = [...lines([[-120, -40, 16], [-40, -12, 4], [-12, 12, 1], [12, 24, 4]]), 24], zs = [...lines([[-150, -54, 16], [-54, -14, 4], [-14, 10, 1], [10, 18, 4]]), 18];
  const field = (x, z) => smooth(-10.6, -12.4, z + 0.05 * x) * smooth(-34, -24, x + z * 0.2);
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
    const [x0, x1, z0, z1] = [xs[i], xs[i + 1], zs[j], zs[j + 1]], f = field((x0 + x1) / 2, (z0 + z1) / 2);
    if (x0 > -L && x1 <= 0 && z0 >= -W && z1 <= 0) continue; // under the house
    b.face([[x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]], { w: x1 - x0, h: z1 - z0, tex: f > 0.5 ? 'grass_field' : 'grass_lawn', uvRect: [x0 / 2.2, -z1 / 2.2, x1 / 2.2, -z0 / 2.2], color: f > 0.5 ? 0xffffff : 0xe0e8c8, shade: (p) => 0.86 + 0.14 * Math.sin(p.x * 0.7 + Math.sin(p.z * 0.5) * 2) });
  }
  b.box({ size: [L + 0.1, 0.03, 0.6], at: [-L / 2, 0, 0.32], color: 0x685c54, faces: 'XxYZ' }); // the gravel along the wall

  // ---- walls
  const brick = { tex: 'brick_wall' };
  b.face([[-L, 0, 0], [0, 0, 0], [0, 2.95, 0], [-L, 2.95, 0]], { w: L, h: 2.95, seg: [19, 8], ...brick });
  b.face([[0, 0, 0], [0, 0, -W], [0, 2.6, -W], [0, 2.6, 0]], { w: W, h: 2.6, seg: [17, 6], ...brick });
  for (let i = 0; i < 16; i++) { const z0 = (-W * i) / 16, z1 = (-W * (i + 1)) / 16; b.poly([[0, 2.6, z0], [0, 2.6, z1], [0, roofY(z1), z1], [0, roofY(z0), z0]], brick); }
  box(L + 0.06, 0.34, 0.03, -L / 2, 0, 0.015, 0x4c4c50, { seg: 1.2 }); box(0.03, 0.34, W + 0.04, 0.015, 0, MID, 0x4c4c50, { seg: 1.2 });

  // ---- roof
  for (const s of [1, -1]) {
    const e = MID + s * (W / 2 + OUT), A = [[-L - SIDE, EAVE, e], [SIDE, EAVE, e], [SIDE, RIDGE, MID], [-L - SIDE, RIDGE, MID]], len = Math.hypot(RIDGE - EAVE, W / 2 + OUT);
    b.face(s > 0 ? A : [A[1], A[0], A[3], A[2]], { w: L + SIDE * 2, h: len, seg: [20, 9], tex: 'roof_tile' });
    b.face(s > 0 ? [A[1], A[0], A[3], A[2]].map(([x, y, z]) => [x, y - 0.12, z]) : A.map(([x, y, z]) => [x, y - 0.12, z]), { w: 1, h: 1, color: 0x6c6058 }); // underside
    // white boards along the gable, a dark gutter along the eaves
    const tilt = Math.atan2(RIDGE - EAVE, W / 2 + OUT); for (const x of [SIDE + 0.012, -L - SIDE - 0.012]) b.box({ size: [0.03, 0.2, len + 0.02], at: [x, (EAVE + RIDGE) / 2 - 0.17, (e + MID) / 2], rot: [s * tilt, 0, 0], color: WHITE });
    b.tube([[-L - SIDE, EAVE - 0.06, e + s * 0.05], [SIDE, EAVE - 0.06, e + s * 0.05]], 0.055, { sides: 5, color: 0x54605c });
  }
  for (let i = 0; i < 28; i++) b.box({ size: [0.37, 0.07, 0.2], at: [-L - SIDE + 0.18 + i * 0.36, RIDGE - 0.02, MID], taper: 0.75, color: i % 2 ? 0xc06040 : 0xb05438 });
  for (const x of [-L + 0.1, -0.16]) b.tube([[x, EAVE - 0.1, OUT], [x, 2.35, 0.08], [x, 0.1, 0.08]], 0.045, { sides: 5, color: 0x54605c });
  // chimney, its red sheet metal, the cowl, and an aerial nobody has used for years
  box(1.3, 1.1, 0.8, -3.9, 4.0, MID, 0xffffff, brick); box(1.42, 0.07, 0.92, -3.9, 5.08, MID, 0x3c3838); box(1.5, 0.16, 1.05, -3.9, 4.08, MID, 0xb04c30); box(0.8, 0.12, 0.5, -5.2, 4.12, MID + 0.45, 0xb04c30, { rot: [0.33, 0, 0] });
  b.lathe([[0.16, 0], [0.16, 0.5], [0.22, 0.55], [0.2, 0.78], [0.1, 0.92], [0, 0.95]], { sides: 7, at: [-4.05, 5.12, MID], color: 0x5c4c48 }); b.tube([[-3.45, 5.1, MID], [-3.45, 6.6, MID]], 0.02, { sides: 3, color: 0x888c94 });

  // ---- windows: dark, every one of them
  const pane = (w, h) => { const g = { color: 0x4c5c78, shade: (p, u, v) => 0.6 + 0.4 * Math.max(0, 1 - Math.abs(u + v * 0.8 - 0.9) * 1.6) }; return g; };
  const long = (x, y, w, h) => { box(w + 0.12, h + 0.12, 0.05, x, y - 0.06, 0.02, WHITE); b.quad({ size: [w, h], at: [x, y + h / 2, 0.05], seg: [2, 3], ...pane(w, h) }); box(0.05, h, 0.03, x, y, 0.055, WHITE); box(w + 0.26, 0.09, 0.16, x, y - 0.14, 0.07, WHITE); };
  long(-7.12, 1.18, 0.86, 0.98); long(-4.24, 1.18, 0.86, 0.98);
  for (const x of [-6.6, -2.15]) { box(0.52, 0.27, 0.05, x, 0.03, 0.03, WHITE); b.quad({ size: [0.42, 0.18], at: [x, 0.17, 0.06], color: 0x242a38 }); }
  const side = (z, y, w, h) => { b.box({ size: [0.05, h + 0.12, w + 0.12], at: [0.02, y - 0.06, z], color: WHITE }); b.quad({ size: [w, h], at: [0.05, y + h / 2, z], rot: [0, PI / 2, 0], seg: [2, 3], ...pane(w, h) }); b.box({ size: [0.04, h, 0.05], at: [0.055, y, z], color: WHITE }); };
  side(-1.95, 0.98, 1.1, 0.95); side(-6.6, 0.98, 1.1, 0.95); b.box({ size: [0.05, 2.0, 0.85], at: [0.02, 0.2, -3.75], color: 0x7c6450 });

  // ---- porch
  const pz = -5.3, seg = 7; for (const [k, tex, y] of [[1, 'roof_corrugated', 0], [-1, null, -0.05]]) { const P = [[2.95, porchY(2.95) + y, 0.12], [2.95, porchY(2.95) + y, pz], [0, porchY(0) + y, pz], [0, porchY(0) + y, 0.12]]; b.face(k > 0 ? P : [P[1], P[0], P[3], P[2]], { w: 5.42, h: 3, seg: [12, seg], tex, color: tex ? 0xffffff : 0x544c48 }); }
  b.box({ size: [0.05, 0.09, 5.42], at: [2.95, porchY(2.95) - 0.09, (pz + 0.12) / 2], color: 0x34343a }); b.face([[0, porchY(0) - 0.1, 0.13], [2.95, porchY(2.95) - 0.1, 0.13], [2.95, porchY(2.95), 0.13], [0, porchY(0), 0.13]], { w: 3, h: 0.1, color: 0x8c8880 });
  box(2.7, 0.16, 5.2, 1.35, 0, pz / 2, 0x645c58, { faces: 'XYZ', seg: 0.9 });
  for (const [x, z] of [[0.08, 0], [1.25, 0], [2.62, 0], [2.62, -1.75], [2.62, -3.5], [2.62, pz + 0.1]]) box(0.1, porchY(x) - 0.06, 0.1, x, 0, z, WHITE);
  const boards = (n, at, rot) => { for (let i = 0; i < n; i++) b.box({ size: [0.138, 0.92 + 0.012 * rand(i), 0.025], at: at(i), rot: [0, rot, 0], faces: 'xXYZ', color: dim(WHITE, 0.86 + 0.14 * rand(i * 3)) }); };
  boards(17, (i) => [0.2 + i * 0.148, 0.08, 0.06], 0); boards(24, (i) => [2.69, 0.08, -0.08 - i * 0.148], PI / 2); box(2.66, 0.05, 0.12, 1.33, 1.0, 0.04, WHITE); box(0.12, 0.05, 3.7, 2.66, 1.0, -1.8, WHITE);
  for (const [x, z] of [[0.9, -1.0], [1.7, -2.4]]) { box(0.5, 0.05, 0.5, x, 0.56, z, 0x202024); box(0.5, 0.5, 0.05, x, 0.6, z - 0.24, 0x202024); for (const s of [-1, 1]) box(0.05, 0.42, 0.5, x + s * 0.23, 0.16, z, 0x202024); }
  b.lathe([[0.0, 0], [0.24, 0.03], [0.36, 0.09]], { sides: 12, at: [0.16, 2.89, -7.45], rot: [0.15, 0, -PI / 2 + 0.2], sz: 1, inside: true, doubleSide: true, color: 0xe0e4e8 }); b.tube([[0, 2.75, -7.45], [0.2, 2.85, -7.45]], 0.025, { sides: 4, color: 0x888c94 });

  // ---- left out in the garden
  const up = (t) => [-2.32 - 0.5 * t, 1.95 * t, 1.1 - 1.02 * t]; for (const s of [-0.2, 0.2]) b.tube([[up(0)[0] + s, 0, up(0)[2]], [up(1)[0] + s, up(1)[1], up(1)[2]]], 0.035, { sides: 4, color: 0xa0948c }); for (let i = 1; i < 8; i++) { const p = up(i / 8); box(0.4, 0.035, 0.07, p[0], p[1], p[2], 0xa8a098); } // ladder
  for (const x of [0.95, 1.75]) { b.tube([[x, 0, 0.95], [x, 1.35, 0.8]], 0.022, { sides: 4, color: WHITE }); b.tube([[x - 0.25, 1.32, 0.8], [x + 0.3, 1.32, 0.8]], 0.018, { sides: 3, color: WHITE }); } b.tube([[0.95, 1.32, 0.8], [1.75, 1.32, 0.8]], 0.016, { sides: 3, color: WHITE }); b.tube([[0.95, 1.25, 0.8], [1.75, 0.05, 0.92]], 0.014, { sides: 3, color: WHITE }); // where the washing hangs
  for (let i = 0; i < 3; i++) box(0.42, 0.42 - i * 0.03, 0.09, 2.5, 0, 0.36 + i * 0.1, i % 2 ? 0xb45034 : 0xc85c3c, { rot: [-0.12, 0.1, 0] }); // roof tiles that were left over
  b.surf(12, 6, (u, v) => { const a = u * TAU, k = v < 0.7 ? 1 - 0.1 * v : lerp(0.93, 0, (v - 0.7) / 0.3), f = 1 + 0.07 * Math.sin(a * 5 + v * 3), s = Math.sin(a), c = Math.cos(a), q = (Math.abs(s) ** 4 + Math.abs(c) ** 4) ** -0.25; return [3.15 + s * q * 0.72 * k * f, Math.min(0.82, v * 1.17) + 0.05 * Math.sin(a * 2 + 1) * v, 1.75 + c * q * 0.4 * k * f]; }, { color: 0x4c6850, w: 3, h: 1.4, flat: true }); // something under a tarpaulin
  b.box({ size: [0.55, 0.04, 0.42], at: [3.1, 0.86, 1.78], rot: [0.12, 0.2, 0.1], color: 0xb8bcc4 });
  { const m = Shaper.matrix([6.05, 0, -1.85], [0, 0.75, 0]), c = 0x586468; b.box({ size: [0.62, 0.26, 0.85], at: [0, 0.42, 0], taper: 1.25, faces: 'xXzZ', matrix: m, color: c }); b.quad({ size: [0.66, 0.9], at: [0, 0.6, 0], rot: FLAT, matrix: m, color: 0x4c3c34 }); b.cylinder({ r: 0.18, h: 0.08, sides: 9, at: [0.04, 0.18, 0.62], rot: [0, 0, PI / 2], caps: 'tb', matrix: m, color: 0x202024 }); for (const s of [-1, 1]) { b.tube([[s * 0.2, 0.2, 0.62], [s * 0.26, 0.42, 0.1], [s * 0.28, 0.55, -0.95]], 0.02, { sides: 4, matrix: m, color: 0x9ca0a4 }); b.tube([[s * 0.25, 0.42, -0.2], [s * 0.27, 0, -0.35]], 0.018, { sides: 4, matrix: m, color: 0x9ca0a4 }); } } // wheelbarrow

  // ---- trees
  const blob = (x, y, z, rx, ry, color, { sides = 9, rings = 5, cards = 7, card = 1 } = {}, i = crowns.length) => {
    crowns.push([x, y, z, rx, ry]);
    b.surf(sides, rings, (u, v) => { const a = u * TAU, t = (v - 0.5) * PI, k = 1 + 0.13 * Math.sin((u % 1) * TAU * 3 + i * 2.1 + v * 7) * Math.cos(t), c = Math.cos(t) * k; return [x + Math.sin(a) * c * rx, y + Math.sin(t) * ry * (0.95 + 0.1 * rand(i)), z + Math.cos(a) * c * rx]; }, { tex: 'leaf_mass', color, w: rx * 5, h: ry * 3 });
    for (let j = 0; j < cards; j++) { const a = (j / cards) * TAU + rand(i * 9 + j), t = rand(i * 5 + j * 3) * 1.9 - 0.75, c = Math.cos(t), s = card * (0.8 + 0.5 * rand(i + j * 7)); b.quad({ size: [s, s], at: [x + Math.sin(a) * c * rx * 0.98, y + Math.sin(t) * ry, z + Math.cos(a) * c * rx * 0.98], rot: [0, YAW + (rand(i + j) - 0.5) * 0.9, a], tex: 'leaf_spray', uv: 'fit', alphaTest: 0.5, doubleSide: true, color }); }
  };
  /** Broad tree whose top reaches row v of the photograph in column u, d metres off. */
  const tree = (u, d, v, wide, color, trunk = 0x4c443c) => {
    const [x, z] = spot(u, d), h = reach(v, d), n = 5, s = u * 91 + d; b.tube([[x, 0, z], [x + 0.2, h * 0.4, z], [x, h * 0.8, z]], (t) => lerp(0.26, 0.08, t) * (h / 9), { sides: 5, color: trunk, caps: false });
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rand(s + i), r = i ? wide * 0.5 : 0, y = i ? h * lerp(0.36, 0.66, rand(s + i * 3)) : h * 0.74, ry = i ? h * 0.24 : h * 0.26; blob(x + Math.sin(a) * r, y, z + Math.cos(a) * r, wide * (i ? 0.56 : 0.5), ry, dim(color, 0.85 + 0.3 * rand(s + i)), { sides: 7, rings: 4, cards: 5, card: h * 0.2 }); }
  };
  const spruce = (u, d, v, wide, color = 0x7c9c84) => { const [x, z] = spot(u, d), h = reach(v, d), n = 6; b.tube([[x, 0, z], [x, h * 0.3, z]], 0.12, { sides: 4, color: 0x4c4038 }); for (let i = 0; i < n; i++) { const y = h * (0.05 + 0.155 * i), r = wide * (1 - i / (n + 0.4)); b.lathe([[r, y], [r * 0.3, y + h * 0.2], [0, y + h * 0.215]], { sides: 7, at: [x, 0, z], phase: i, tex: 'leaf_mass', color: dim(color, 0.8 + 0.06 * i) }); } crowns.push([x, h * 0.35, z, wide * 0.6, h * 0.35]); };
  // the old tree that leans, at the left
  { const [x, z] = spot(0.028, 33); b.tube([[x, -0.1, z], [x + 0.9, 3.2, z - 0.6], [x + 1.5, 6.5, z - 1.4], [x + 3.2, 9.5, z - 2.6], [x + 4.4, 12, z - 4]], (t) => lerp(0.52, 0.2, t), { sides: 6, color: 0x9c948c, caps: false }); b.tube([[x + 1.6, 6.6, z - 1.5], [x + 0.6, 9.4, z - 1.2], [x - 0.6, 12, z - 1]], 0.2, { sides: 5, color: 0x948c84, caps: false }); b.tube([[x + 1.2, 5.2, z - 1], [x + 4.4, 5.9, z - 4], [x + 7, 7.2, z - 6.4]], (t) => lerp(0.17, 0.05, t), { sides: 4, color: 0x948c84, caps: false }); }
  for (const [u, d, v, w, c] of [[0.0, 42, -0.25, 5, 0x9cac84], [0.09, 44, -0.2, 5, 0x8ca47c], [0.17, 38, -0.12, 4.4, 0x9cb07c], [0.25, 41, -0.1, 5, 0x8ca074], [0.33, 40, -0.06, 4.6, 0xa0a87c], [0.41, 39, 0.0, 4.4, 0x98a47c], [0.485, 40, -0.02, 4, 0x88a07c], [0.55, 41, 0.1, 3.8, 0xb09878], [0.605, 44, 0.24, 3.4, 0xa89c78]]) tree(u, d, v, w, c);
  for (const [u, d, v, w] of [[0.115, 32, 0.3, 2.3], [0.15, 34, 0.24, 2.4], [0.07, 35, 0.36, 2.2], [0.2, 36, 0.33, 2.2], [0.64, 47, 0.26, 2.2]]) spruce(u, d, v, w);
  for (const [u, d, v, w, c] of [[0.665, 70, 0.17, 4, 0xa4ac84], [0.705, 74, 0.2, 4, 0x98ac84], [0.76, 70, 0.2, 5, 0x8ca47c], [0.83, 66, 0.12, 5.2, 0x90a880], [0.875, 68, 0.13, 5.4, 0x88a078], [0.925, 70, 0.17, 5, 0x98a87c], [0.985, 64, 0.12, 5, 0x90a47c]]) tree(u, d, v, w, c);
  for (let i = 0; i < 17; i++) { const [x, z] = spot(0.62 + i * 0.026, 60 + 3 * rand(i)); blob(x, 1.2, z, 2.6, 1.7 + rand(i), 0x8c9c74, { sides: 6, rings: 3, cards: 2, card: 2 }); } // the hedge beyond the field
  for (const [u, d, r, c] of [[0.905, 25, 1.3, 0xc8a864], [0.95, 26, 1.6, 0x9cb07c], [0.99, 24, 1.5, 0x94ac74], [0.93, 21, 1.0, 0xb8a468], [0.02, 30, 1.2, 0x8ca47c]]) { const [x, z] = spot(u, d); blob(x, r * 0.7, z, r, r * 0.9, c, { card: 0.9 }); }
  // the apple tree in front
  const ax = 5.42, az = -2.4, across = [Math.cos(YAW), -Math.sin(YAW)], at = (s, y, t = 0) => [ax + across[0] * s + Math.sin(YAW) * t, y, az + across[1] * s + Math.cos(YAW) * t];
  for (const P of [[at(0, 0), at(-0.1, 0.7), at(-0.9, 1.4), at(-2, 1.9)], [at(-0.1, 0.65), at(0.6, 1.3), at(2, 1.7), at(3, 1.8)], [at(-0.1, 0.7), at(0.1, 1.7), at(0.3, 2.6)]]) b.tube(P, (t) => lerp(0.13, 0.05, t), { sides: 5, color: 0x6c5c50, caps: false });
  for (const [s, y, t, r, ry] of [[-2.35, 1.6, 0.1, 0.95, 0.75], [-1.5, 2.15, -0.4, 1.0, 0.85], [-1.2, 1.35, 0.5, 0.9, 0.7], [-0.3, 2.45, 0.1, 1.05, 0.9], [0.2, 1.65, 0.7, 1.0, 0.75], [0.8, 2.5, -0.3, 0.95, 0.75], [1.5, 1.95, 0.3, 1.05, 0.85], [2.4, 1.75, 0, 1.0, 0.75], [2.95, 1.45, 0.2, 0.75, 0.6], [0.45, 3.05, -0.1, 0.6, 0.5]]) blob(...at(s, y, t), r, ry, s < 0 ? 0xb4c89c : 0xa8c08c, { cards: 13, card: 0.72 });
  for (let i = 0; i < 90; i++) { const [x, , z] = at((rand(i) - 0.4) * 8, 0, (rand(i + 200) - 0.25) * 5); if (x > 3 && z < 7) b.quad({ size: [0.09, 0.06], at: [x, 0.02, z], rot: [-PI / 2, 0, rand(i + 50) * 6], color: i % 3 ? 0xe0c860 : 0xc89848 }); }

  // ---- beyond
  for (let i = 0; i < 13; i++) { const p = spot(0.48 + i * 0.045, 125), q = spot(0.48 + (i + 1) * 0.045, 125), h = reach(0.135, 125); b.face([[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]], { w: 1, h: 1, tex: 'tree_line', uvRect: [i * 0.5, 0, i * 0.5 + 0.5, 1], alphaTest: 0.5, color: 0xa8bca4 }); }
  const heaven = (a, y) => [EYE[0] - Math.sin(a) * 190, y, EYE[2] - Math.cos(a) * 190], span = 1.5;
  sky.surf(20, 9, (u, v) => heaven(YAW + span - u * span * 2, lerp(-6, 150, v ** 1.6)), { w: 1, h: 1, fog: 0, emissive: 1, color: (u, v) => { const t = v ** 1.2, streak = 0.05 * Math.max(0, Math.sin(v * 26 + u * 5)) * (1 - v), mix = (a, c) => Math.round(255 * Math.min(1, lerp(a, c, Math.min(1, t * 1.7)) + streak)); return (mix(0.2, 0.035) << 16) | (mix(0.26, 0.05) << 8) | mix(0.42, 0.14); } });
  for (let i = 0; i < 170; i++) { const a = YAW + (rand(i) - 0.5) * 2.2, [x, , z] = heaven(a, 0), k = 0.96, y = 9 + 75 * rand(i + 300) ** 2.2, s = 0.4 + 0.3 * rand(i + 90) ** 5; sky.quad({ size: [s, s], at: [lerp(EYE[0], x, k), y, lerp(EYE[2], z, k)], rot: [0, a, 0], fog: 0, emissive: 1, color: dim([0xe8ecff, 0xffffff, 0xfff0dc][i % 3], 0.35 + 0.65 * rand(i + 40)) }); }
  { const d = 150, [x, z] = spot(0.939, d), y = reach(0.05, d); sky.lathe([[0.25, -1.5], [0.9, -0.5], [1.15, 0.3], [0.8, 1.05], [0, 1.35]], { sides: 8, at: [x, y, z], fog: 0, emissive: 1, color: 0x10162a }); sky.box({ size: [0.4, 0.4, 0.4], at: [x, y - 2.3, z], fog: 0, emissive: 1, color: 0x10162a }); } // a balloon, a very long way up for this time of night

  const scene = new THREE.Scene(), land = b.build(); scene.background = new THREE.Color(0x18203a); moonlight(land, crowns); scene.add(sky.build(), land);
  scene.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); });
  const camera = new THREE.PerspectiveCamera(28, 2, 0.5, 400); camera.rotation.order = 'YXZ';
  return {
    scene, camera,
    resize(aspect) { camera.aspect = aspect; camera.fov = (2 * Math.atan(Math.tan((WIDE / 2) * (PI / 180)) / aspect) * 180) / PI; camera.updateProjectionMatrix(); },
    /** As if whoever is looking were breathing. */
    drift(t) { camera.position.set(EYE[0] + Math.sin(t * 0.11) * 0.28, EYE[1] + Math.sin(t * 0.17) * 0.06, EYE[2] - Math.sin(t * 0.11) * 0.22); camera.rotation.set(PITCH + Math.sin(t * 0.13) * 0.003, YAW + Math.sin(t * 0.11) * 0.006, 0); },
  };
}

/** Is this point inside something that stops moonlight? 0..1; leaves let some through. */
function shut(x, y, z, crowns) {
  if (z > -W && z < 0 && x > -L && x < 0 && y < roofY(z) - 0.02) return 1;
  if (z > -W - OUT && z < OUT && x > -L - SIDE && x < SIDE && Math.abs(y - roofY(z) + 0.06) < 0.12) return 1;
  if (x > 0 && x < 2.95 && z > -5.3 && z < 0.12 && Math.abs(y - porchY(x) + 0.03) < 0.1) return 1;
  let k = 0;
  for (const [cx, cy, cz, rx, ry] of crowns) { const u = (x - cx) / rx, v = (y - cy) / ry, w = (z - cz) / rx; if (u * u + v * v + w * w < 0.85) k += 0.16; }
  return k;
}

/** Bake the moon into the vertex colours: what faces it, what is shaded from it, and the blue that comes from everywhere. */
function moonlight(group, crowns) {
  const p = new THREE.Vector3(), n = new THREE.Vector3(), near = crowns.filter(([x, , z]) => Math.hypot(x - EYE[0], z - EYE[2]) < 40);
  for (const m of group.children) {
    const { position: P, normal: N, color: C } = m.geometry.attributes, leaves = /^leaf/.test(m.userData.tex ?? '');
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i);
      if (leaves) { let best = 1e9; for (const [x, y, z, rx, ry] of crowns) { const u = (p.x - x) / rx, v = (p.y - y) / ry, w = (p.z - z) / rx, d = u * u + v * v + w * w; if (d < best) { best = d; n.set(u, v, w); } } n.normalize(); }
      let open = 1; const face = Math.max(0, n.dot(MOON)), far = Math.hypot(p.x - EYE[0], p.z - EYE[2]) > 48;
      if (face > 0 && !far) for (let s = leaves ? 0.7 : 0.12; s < 9 && open > 0.02; s += s < 1 ? 0.12 : 0.3) open -= shut(p.x + n.x * 0.05 + MOON.x * s, p.y + n.y * 0.05 + MOON.y * s, p.z + n.z * 0.05 + MOON.z * s, near);
      const lit = face * Math.max(0, open), under = 0.72 + 0.28 * n.y, low = leaves ? 0.75 + 0.25 * smooth(0, 3, p.y) : 1;
      C.setXYZ(i, C.getX(i) * (NIGHT[0] * under + MOONLIGHT[0] * lit) * low, C.getY(i) * (NIGHT[1] * under + MOONLIGHT[1] * lit) * low, C.getZ(i) * (NIGHT[2] * under + MOONLIGHT[2] * lit) * low);
    }
  }
}
