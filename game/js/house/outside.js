// The garden at midnight, and the house standing in it. The title screen looks at it from outside; from the kitchen and the
// dining room you look out into the same garden, so what is behind the glass is where it should be.
// Everything is measured from two photographs and one picture from the air. Here the long wall lies on z = 0 facing +Z, the gable with the porch on x = 0
// facing +X, and y = 0 is the grass. There are no lamps: the moon is baked into the vertex colours.
import * as THREE from 'three';
import { Shaper, PI, TAU, lerp, smooth, rand, dim } from '../props/shapes.js';
import { LightRig } from '../ps1/material.js';

const EYE = [26.9, 6.6, 10.25], YAW = 1.46, PITCH = -0.122, FOCAL = 1756, WIDE = 59.3; // the photograph is 2000 x 923; WIDE is degrees across
const L = 13.65, W = 8.25, EAVE = 3.17, RIDGE = 5.0, OUT = 0.47, SIDE = 0.37, MID = -W / 2;
const PORCH = { x: 4.1, z: -5.2, post: 3.8, floor: 0.34 };
const WHITE = 0xe4e0d8, FLAT = [-PI / 2, 0, 0];
const roofY = (z) => RIDGE - (Math.abs(z - MID) * (RIDGE - EAVE)) / (W / 2 + OUT);
const porchY = (x) => lerp(3.05, 2.4, x / PORCH.x);

/** What pixel (px, py) of the photograph shows, if it is d metres away: [x, y, z]. */
const seen = (px, py, d) => { const t = Math.atan((px - 1000) / FOCAL), a = YAW - t; return [EYE[0] - Math.sin(a) * d, EYE[1] + d * Math.cos(t) * Math.tan(PITCH + Math.atan((461.5 - py) / FOCAL)), EYE[2] - Math.cos(a) * d]; };

/** One garden being built. `facing` is where it will be looked at from; `fine` 0..1 says how carefully; `keep` leaves out what cannot be seen. */
function plot(rig, facing, fine, keep = () => true) {
  const b = new Shaper(rig), crowns = []; // crowns: [x, y, z, rx, ry], for shadows, and so that leaves know which way is out
  const box = (w, h, d, x, y, z, color, o = {}) => b.box({ size: [w, h, d], at: [x, y, z], color, ...o });
  const blob = (x, y, z, rx, ry, color, { gold = false, sides = 8, rings = 5, cards = 7, card = rx * 0.75 } = {}, i = crowns.length) => {
    if (!keep(x, z)) return;
    crowns.push([x, y, z, rx, ry]); sides = Math.round(lerp(6, sides, fine)); rings = Math.round(lerp(4, rings, fine)); cards = Math.round(cards * lerp(0.6, 1, fine));
    const tex = gold ? 'leaf_gold' : 'leaf_mass', turn = Math.atan2(facing[0] - x, facing[1] - z);
    b.surf(sides, rings, (u, v) => { const a = u * TAU, t = (v - 0.5) * PI, k = 1 + 0.13 * Math.sin((u % 1) * TAU * 3 + i * 2.1 + v * 7) * Math.cos(t), c = Math.cos(t) * k; return [x + Math.sin(a) * c * rx, y + Math.sin(t) * ry * (0.95 + 0.1 * rand(i)), z + Math.cos(a) * c * rx]; }, { tex, color, w: rx * 5, h: ry * 3 });
    for (let j = 0; j < cards; j++) { const a = (j / cards) * TAU + rand(i * 9 + j), t = rand(i * 5 + j * 3) * 1.9 - 0.75, c = Math.cos(t), s = card * (0.8 + 0.5 * rand(i + j * 7)); b.quad({ size: [s, s], at: [x + Math.sin(a) * c * rx * 0.98, y + Math.sin(t) * ry, z + Math.cos(a) * c * rx * 0.98], rot: [0, turn + (rand(i + j) - 0.5) * 0.9, a], tex: gold ? 'spray_gold' : 'leaf_spray', uv: 'fit', alphaTest: 0.5, doubleSide: true, color }); }
  };
  /** A tall tree: bare trunk below, leaves above. */
  const tree = (x, z, h, wide, color, { trunk = 0x6c645c, from = 0.42, n = 4, thick = 1 } = {}) => {
    if (!keep(x, z)) return;
    const s = Math.abs(x * 7.3 + z * 3.1); b.tube([[x, -0.1, z], [x + 0.25 * Math.sin(s), h * 0.4, z], [x, h * 0.8, z]], (t) => lerp(0.24, 0.08, t) * (h / 14) * thick, { sides: 5, color: trunk, caps: false });
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rand(s + i), r = i ? wide * 0.5 : 0; blob(x + Math.sin(a) * r, i ? h * lerp(from + 0.06, 0.74, rand(s + i * 3)) : h * 0.82, z + Math.cos(a) * r, wide * (i ? 0.6 : 0.55), h * (i ? 0.17 : 0.18), dim(color, 0.8 + 0.3 * rand(s + i)), { sides: 7, rings: 4, cards: 5, card: 2 }); }
  };
  const spruce = (x, z, h, wide, color = 0x7c9c84) => { if (!keep(x, z)) return; const n = fine > 0.5 ? 6 : 4; b.tube([[x, 0, z], [x, h * 0.3, z]], 0.12, { sides: 4, color: 0x4c4038 }); for (let i = 0; i < n; i++) { const y = h * (0.05 + (0.78 / (n - 1)) * i), r = wide * (1 - i / (n + 0.4)); b.lathe([[r, y], [r * 0.3, y + h * 0.2], [0, y + h * 0.215]], { sides: 7, at: [x, 0, z], phase: i, tex: 'leaf_mass', color: dim(color, 0.8 + 0.06 * i) }); } crowns.push([x, h * 0.35, z, wide * 0.6, h * 0.35]); };
  return { rig, b, box, blob, tree, spruce, crowns, fine, keep };
}

const DOME = [-4, -2]; // the middle of what the windows see
const roadAt = (x) => -24.7 - 0.08 * x; // the near edge of the road

// ---- the ground
function ground({ b, fine, keep }) {
  const lines = (stops, last) => [...stops.flatMap(([from, to, step]) => Array.from({ length: Math.round((to - from) / step) }, (_, i) => from + i * step)), last], k = fine > 0.5 ? 1 : 2;
  const xs = lines([[-128, -48, 16], [-48, -16, 4], [-16, 12, k], [12, 44, 4]], 44), zs = lines([[-152, -56, 16], [-56, -16, 4], [-16, 16, k], [16, 40, 4]], 40), near = fine < 0.5;
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
    const [x0, x1, z0, z1] = [xs[i], xs[i + 1], zs[j], zs[j + 1]], x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    if (near && (Math.hypot(x - DOME[0], z - DOME[1]) > 48 || !keep(x, z) || (x < 0 && z < -1 && z > -8))) continue; // not to be seen from any window
    const field = z < roadAt(x) - 6, under = smooth(12, 15, z + 0.12 * x) * smooth(16, 8, x);
    b.face([[x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]], { w: x1 - x0, h: z1 - z0, tex: field ? 'grass_field' : 'grass_lawn', uvRect: [x0 / 2.2, -z1 / 2.2, x1 / 2.2, -z0 / 2.2], color: field ? 0xffffff : 0xe0e8c8, shade: (p) => (0.86 + 0.14 * Math.sin(p.x * 0.7 + Math.sin(p.z * 0.5) * 2)) * (1 - 0.6 * under) });
  }
}

// ---- the house, from outside
function house({ b, box }) {
  const brick = { tex: 'brick_wall' }, top = roofY(0) - 0.02;
  box(L + 0.1, 0.03, 0.75, -L / 2, 0, 0.4, 0x685c54, { faces: 'XxYZ' }); // the gravel along the wall
  b.face([[-L, 0, 0], [0, 0, 0], [0, top, 0], [-L, top, 0]], { w: L, h: top, seg: [26, 8], ...brick });
  b.face([[0, 0, 0], [0, 0, -W], [0, 3.05, -W], [0, 3.05, 0]], { w: W, h: 3.05, seg: [17, 7], ...brick });
  for (let i = 0; i < 16; i++) { const z0 = (-W * i) / 16, z1 = (-W * (i + 1)) / 16; b.poly([[0, 3.05, z0], [0, 3.05, z1], [0, roofY(z1), z1], [0, roofY(z0), z0]], brick); }
  box(L + 0.06, 0.32, 0.03, -L / 2, 0, 0.015, 0x4c4c50, { seg: 1.2 }); box(0.03, 0.32, W + 0.04, 0.015, 0, MID, 0x4c4c50, { seg: 1.2 });
  for (const s of [1, -1]) {
    const e = MID + s * (W / 2 + OUT), A = [[-L - SIDE, EAVE, e], [SIDE, EAVE, e], [SIDE, RIDGE, MID], [-L - SIDE, RIDGE, MID]], len = Math.hypot(RIDGE - EAVE, W / 2 + OUT), low = ([x, y, z]) => [x, y - 0.12, z];
    b.face(s > 0 ? A : [A[1], A[0], A[3], A[2]], { w: L + SIDE * 2, h: len, seg: [28, 9], tex: 'roof_tile' });
    b.face(s > 0 ? [A[1], A[0], A[3], A[2]].map(low) : A.map(low), { w: 1, h: 1, color: 0x6c6058 }); // underside
    const tilt = Math.atan2(RIDGE - EAVE, W / 2 + OUT); for (const x of [SIDE + 0.012, -L - SIDE - 0.012]) b.box({ size: [0.03, 0.24, len + 0.02], at: [x, (EAVE + RIDGE) / 2 - 0.2, (e + MID) / 2], rot: [s * tilt, 0, 0], color: WHITE }); // white boards along the gable
    b.tube([[-L - SIDE, EAVE - 0.07, e + s * 0.06], [SIDE, EAVE - 0.07, e + s * 0.06]], 0.06, { sides: 5, color: 0x54605c });
  }
  for (let i = 0; i < 40; i++) b.box({ size: [0.37, 0.08, 0.22], at: [-L - SIDE + 0.18 + i * 0.36, RIDGE - 0.02, MID], taper: 0.75, color: i % 2 ? 0xc06040 : 0xb05438 });
  b.tube([[-1.7, EAVE - 0.12, OUT], [-1.45, 2.85, 0.1], [-0.35, 2.55, 0.1], [-0.3, 0.1, 0.1]], 0.05, { sides: 5, color: 0x54605c }); b.tube([[-L + 0.1, EAVE - 0.1, OUT], [-L + 0.1, 2.8, 0.1], [-L + 0.1, 0.1, 0.1]], 0.05, { sides: 5, color: 0x54605c });
  // chimney, its red sheet metal, the cowl, and an aerial nobody has used for years
  const cx = -5.3; box(1.5, 1.25, 0.9, cx, 4.65, MID, 0xffffff, brick); box(1.64, 0.08, 1.04, cx, 5.88, MID, 0x3c3838); box(1.7, 0.18, 1.2, cx, 4.74, MID, 0xb04c30); box(0.9, 0.12, 0.6, cx - 1.7, 4.68, MID + 0.6, 0xb04c30, { rot: [0.37, 0, 0] });
  b.lathe([[0.2, 0], [0.2, 0.6], [0.28, 0.66], [0.25, 0.95], [0.12, 1.12], [0, 1.15]], { sides: 7, at: [cx - 0.2, 5.94, MID], color: 0x5c4c48 }); b.tube([[cx + 0.4, 5.9, MID], [cx + 0.4, 7.9, MID]], 0.022, { sides: 3, color: 0x888c94 });
  // the bedroom window and the kitchen window; no others on this side. Dark, all of them.
  const pane = { color: 0x4c5c78, shade: (p, u, v) => 0.6 + 0.4 * Math.max(0, 1 - Math.abs(u + v * 0.8 - 0.9) * 1.6) };
  for (const [x, w] of [[-10.49, 1.17], [-6.26, 1.42]]) { const y = 1.34, h = 1.2; box(w + 0.14, h + 0.14, 0.05, x, y - 0.07, 0.02, WHITE); b.quad({ size: [w, h], at: [x, y + h / 2, 0.05], seg: [2, 3], ...pane }); box(0.09, h, 0.03, x, y, 0.055, WHITE); box(w + 0.32, 0.13, 0.18, x, y - 0.2, 0.08, WHITE); }
  for (const x of [-10.1, -3.25]) { box(0.78, 0.3, 0.05, x, 0.02, 0.03, WHITE); b.quad({ size: [0.64, 0.2], at: [x, 0.17, 0.06], color: 0x242a38 }); for (const s of [-1, 1]) box(0.05, 0.16, 0.5, x + s * 0.5, 0, 0.28, 0x7c5c48); }
  // the dining room, out to the porch: two windows side by side, and the door next to them with glass in the top half
  const g = (z, y, w, h, o = pane) => b.quad({ size: [w, h], at: [0.055, y + h / 2, z], rot: [0, PI / 2, 0], seg: [2, 3], ...o }), rim = (z, y, w, h, c = WHITE) => b.box({ size: [0.05, h, w], at: [0.02, y, z], color: c });
  rim(-2.42, 1.22, 1.62, 1.36); g(-2.05, 1.32, 0.66, 1.16); g(-2.79, 1.32, 0.66, 1.16); b.box({ size: [0.16, 0.08, 1.7], at: [0.08, 1.18, -2.42], color: WHITE });
  rim(-3.66, PORCH.floor, 0.86, 2.2); g(-3.66, 1.46, 0.52, 0.92); g(-3.66, 0.5, 0.56, 0.74, { color: 0xb8b4a8 });
  b.lathe([[0.0, 0], [0.3, 0.04], [0.45, 0.11]], { sides: 12, at: [0.2, 3.55, -7.1], rot: [0.15, 0, -PI / 2 + 0.2], inside: true, doubleSide: true, color: 0xe0e4e8 }); b.tube([[0, 3.4, -7.1], [0.25, 3.5, -7.1]], 0.03, { sides: 4, color: 0x888c94 });
  box(0.1, 0.12, 0.08, -5.06, 1.9, 0.05, 0xd8d8d0); b.tube([[-5.04, 1.9, 0.03], [-4.75, 0.35, 0.03]], 0.012, { sides: 3, color: 0x8c6c54 }); // a tap, and its hose
  b.cylinder({ r: 0.11, h: 0.34, sides: 7, at: [-0.95, 0, 0.42], rot: [0.5, 0, 0], color: 0xc86440 });
}

// ---- the porch
function porch({ b, box }) {
  const { x: X, z: Z, post: P, floor: F } = PORCH, len = 0.15 - Z;
  for (const [up, tex, y] of [[true, 'roof_corrugated', 0], [false, null, -0.06]]) { const Q = [[X, porchY(X) + y, 0.15], [X, porchY(X) + y, Z], [0, porchY(0) + y, Z], [0, porchY(0) + y, 0.15]]; b.face(up ? Q : [Q[1], Q[0], Q[3], Q[2]], { w: len, h: X, seg: [12, 7], tex, color: tex ? 0xffffff : 0x7c746c }); }
  for (let i = 0; i < 6; i++) { const z = -0.1 - i * 0.98; b.face([[0, porchY(0) - 0.16, z], [X, porchY(X) - 0.16, z], [X, porchY(X) - 0.05, z], [0, porchY(0) - 0.05, z]], { w: X, h: 0.11, doubleSide: true, color: 0xa8a094 }); } // rafters
  b.box({ size: [0.06, 0.1, len], at: [X, porchY(X) - 0.1, (Z + 0.15) / 2], color: 0x34343a }); b.face([[0, porchY(0) - 0.12, 0.16], [X, porchY(X) - 0.12, 0.16], [X, porchY(X), 0.16], [0, porchY(0), 0.16]], { w: X, h: 0.12, color: 0x8c8880 });
  box(P, F, -Z, P / 2, 0, Z / 2, 0x7c746c, { faces: 'XYZ', seg: 0.9 });
  for (const [x, z, s] of [[0.08, 0, 0.12], [1.75, 0, 0.12], [P, 0, 0.2], [P, -2.6, 0.12], [P, Z + 0.1, 0.12]]) box(s, porchY(x) - 0.08, s, x, 0, z, WHITE);
  const boards = (n, at, rot) => { for (let i = 0; i < n; i++) b.box({ size: [0.14, 1.0 + 0.012 * rand(i), 0.025], at: at(i), rot: [0, rot, 0], faces: 'xXYZz', color: dim(WHITE, 0.82 + 0.18 * rand(i * 3)) }); };
  boards(24, (i) => [0.22 + i * 0.152, 0.06, 0.08], 0); boards(33, (i) => [P + 0.09, 0.06, -0.08 - i * 0.152], PI / 2); box(P, 0.05, 0.14, P / 2, 1.06, 0.06, WHITE); box(0.14, 0.05, -Z, P + 0.07, 1.06, Z / 2, WHITE);
  for (const [x, z] of [[1.5, -1.0], [2.7, -1.5], [2.9, -3.4]]) { const c = 0x34343c, m = Shaper.matrix([x, F, z], [0, rand(x) * 2 - 2.2, 0]); b.box({ size: [0.52, 0.05, 0.5], at: [0, 0.4, 0], matrix: m, color: c }); b.box({ size: [0.52, 0.5, 0.05], at: [0, 0.44, -0.24], rot: [-0.12, 0, 0], matrix: m, color: c }); for (const s of [-1, 1]) b.box({ size: [0.05, 0.62, 0.48], at: [s * 0.25, 0, 0], matrix: m, faces: 'xXYZz', color: c }); }
  b.cylinder({ r: 0.45, h: 0.04, sides: 10, at: [2.05, F + 0.66, -2.1], caps: 'tb', color: 0x4c4c54 }); b.cylinder({ r: 0.04, h: 0.66, sides: 5, at: [2.05, F, -2.1], color: 0x4c4c54 });
}

// ---- left out in the garden
function yard({ b, box }) {
  const up = (t) => [-3.23 - 0.95 * t, 1.85 * t, 1.38 - 1.3 * t]; for (const s of [-0.21, 0.21]) b.tube([[up(0)[0] + s, 0, up(0)[2]], [up(1)[0] + s, up(1)[1], up(1)[2]]], 0.045, { sides: 4, color: 0xa0948c }); for (let i = 1; i < 8; i++) { const p = up(i / 8); box(0.42, 0.04, 0.08, p[0], p[1], p[2], 0xa8a098); } // ladder
  const R = [1.35, 1.95]; for (const x of R) { b.tube([[x, 0, 1.25], [x + 0.05, 1.45, 1.05]], 0.022, { sides: 4, color: WHITE }); b.tube([[x + 0.05, 1.45, 1.05], [x + 0.45, 0, 0.75]], 0.018, { sides: 3, color: WHITE }); } b.tube([[1.0, 1.45, 1.05], [2.4, 1.45, 1.05]], 0.018, { sides: 3, color: WHITE }); // where the washing hangs
  for (let i = 0; i < 4; i++) box(0.5, 0.52 - i * 0.03, 0.1, 3.0, 0, 0.42 + i * 0.12, i % 2 ? 0xb45034 : 0xc85c3c, { rot: [-0.12, 0.1, 0] }); // roof tiles that were left over
  b.surf(12, 6, (u, v) => { const a = u * TAU, k = v < 0.7 ? 1 - 0.1 * v : lerp(0.93, 0, (v - 0.7) / 0.3), f = 1 + 0.07 * Math.sin(a * 5 + v * 3), s = Math.sin(a), c = Math.cos(a), q = (Math.abs(s) ** 4 + Math.abs(c) ** 4) ** -0.25; return [5.3 + s * q * 0.5 * k * f, Math.min(0.95, v * 1.35) + 0.05 * Math.sin(a * 2 + 1) * v, 2.3 + c * q * 0.75 * k * f]; }, { color: 0x4c6850, w: 3, h: 1.4, flat: true }); // something under a tarpaulin
  b.box({ size: [0.5, 0.05, 0.7], at: [5.35, 0.98, 2.4], rot: [0.05, 0.3, -0.4], color: 0xc8ccd4 });
  { const m = Shaper.matrix([9.7, 0, -2.3], [0, 0.75, 0]), c = 0x586468; b.box({ size: [0.62, 0.26, 0.85], at: [0, 0.42, 0], taper: 1.25, faces: 'xXzZ', matrix: m, color: c }); b.quad({ size: [0.66, 0.9], at: [0, 0.6, 0], rot: FLAT, matrix: m, color: 0x4c3c34 }); b.cylinder({ r: 0.18, h: 0.08, sides: 9, at: [0.04, 0.18, 0.62], rot: [0, 0, PI / 2], caps: 'tb', matrix: m, color: 0x202024 }); for (const s of [-1, 1]) { b.tube([[s * 0.2, 0.2, 0.62], [s * 0.26, 0.42, 0.1], [s * 0.28, 0.55, -0.95]], 0.02, { sides: 4, matrix: m, color: 0x9ca0a4 }); b.tube([[s * 0.25, 0.42, -0.2], [s * 0.27, 0, -0.35]], 0.018, { sides: 4, matrix: m, color: 0x9ca0a4 }); } }
  { const m = Shaper.matrix([8.5, 0, -3.9], [0, 1.2, 0]), c = 0x2c2c34; b.box({ size: [0.55, 0.05, 0.52], at: [0, 0.42, 0], matrix: m, color: c }); b.box({ size: [0.55, 0.55, 0.05], at: [0, 0.46, -0.25], rot: [-0.15, 0, 0], matrix: m, color: c }); for (const s of [-1, 1]) b.box({ size: [0.05, 0.64, 0.5], at: [s * 0.27, 0, 0], matrix: m, color: c }); } // a chair under the apple tree
  b.tube([[-12.5, 0, 6.2], [-12.55, 0.9, 6.2], [-12.45, 1.8, 6.15], [-12.5, 2.3, 5.95], [-12.4, 2.7, 5.5]], 0.05, { sides: 4, color: 0xd8d0c0 }); b.tube([[-12.5, 0.75, 6.2], [-12.5, 1.1, 5.8], [-12.5, 1.15, 5.4]], 0.035, { sides: 4, color: 0xd8d0c0 }); // a forked branch, stuck in the lawn on purpose
  for (const [x, z, r, h, c, k] of [[-25.8, 7.0, 1.35, 1.25, 0x94948c, 1], [-26.6, 4.4, 1.2, 1.2, 0x5c6054, 4], [2.9, 12.9, 0.75, 0.8, 0x74706c, 8]]) b.surf(7, 3, (u, v) => { const a = u * TAU, t = (v * PI) / 2, q = 1 + 0.2 * Math.sin((u % 1) * TAU * 2 + k) + 0.16 * Math.sin((u % 1) * TAU * 3 + v * 7 + k); return [x + Math.sin(a) * Math.cos(t) * r * q, Math.sin(t) * h * (1 + 0.1 * Math.sin((u % 1) * TAU + k) * (1 - v)), z + Math.cos(a) * Math.cos(t) * r * q]; }, { color: c, w: 3, h: 2, flat: true }); // boulders
  b.surf(8, 1, (u, v) => [9.6 + v * 0.9, 0.12 + 0.05 * Math.sin(u * TAU * 4), 8.3 + u * 1.5], { color: 0xa8b0bc, w: 1, h: 1, doubleSide: true, flat: true }); // a sheet of tin
}

// ---- the side the living room and the front door are on: a path, fruit trees, the road, and then fields
function front(p) {
  const { b, box, blob, tree, fine } = p, strip = (from, to, wide, y, color, n, o = {}) => { // a flat band along the ground, wide on either side of the line
    const dx = to[0] - from[0], dz = to[1] - from[1], l = Math.hypot(dx, dz), nx = (-dz / l) * wide, nz = (dx / l) * wide; b.face([[from[0] + nx, y, from[1] + nz], [to[0] + nx, y, to[1] + nz], [to[0] - nx, y, to[1] - nz], [from[0] - nx, y, from[1] - nz]], { w: l, h: wide * 2, seg: [n, 1], color, shade: (q) => 0.88 + 0.12 * Math.sin(q.x * 3.1 + q.z * 2.3), ...o });
  };
  const x0 = -44, x1 = 36, mid = (x) => roadAt(x) - 3; strip([x0, mid(x0)], [x1, mid(x1)], 3, 0.08, 0xa0989c, 20);
  for (const e of [0.35, 5.65]) for (let x = x0; x < x1; x += 3) strip([x, roadAt(x) - e], [x + 1.4, roadAt(x + 1.4) - e], 0.07, 0.1, 0xe8e4e0, 1); // broken lines along both edges
  strip([-7.4, -10.3], [-7.9, -24.2], 0.85, 0.05, 0xb89c90, 12); for (const s of [-1, 1]) strip([-7.4 + s * 0.95, -10.8], [-7.9 + s * 0.95, -24], 0.1, 0.07, 0x7c5c50, 10); // from the front door to the road
  for (let i = 0; i < 9; i++) { const t = i / 8, x = lerp(-9.6, -19, t); b.box({ size: [i > 4 ? 0.6 : 1.35, 0.085, 1.2], at: [x, 0.01 + i * 0.006 + (i > 4 ? 0.05 * (i - 4) : 0), -10.4 + 3.2 * t * t], rot: [0, 0.35 * t, 0], color: 0xd0ccc0 }); } // pale stones round the corner, and a few steps
  // the roof over the front door
  { const y = 2.75, Q = [[-10.2, y, -10.5], [-6.7, y, -10.5], [-6.7, y + 0.42, -8.3], [-10.2, y + 0.42, -8.3]]; b.face([Q[1], Q[0], Q[3], Q[2]], { w: 3.5, h: 2.2, seg: [6, 4], tex: 'roof_tile' }); b.face(Q.map(([x, h, z]) => [x, h - 0.1, z]), { w: 1, h: 1, color: 0x7c746c }); for (const x of [-10.2, -6.7]) { b.box({ size: [0.05, 0.2, 2.25], at: [x, y + 0.05, -9.4], rot: [0.19, 0, 0], color: WHITE }); box(0.12, y - 0.05, 0.12, x + (x < -8 ? 0.15 : -0.15), 0, -10.3, WHITE); } box(3.4, 0.3, 2, -8.45, 0, -9.3, 0x9c9488); }
  // old fruit trees, more branch than leaf
  const fruit = (x, z, r, s) => { b.tube([[x, -0.1, z], [x + 0.15, 1.1, z]], 0.16, { sides: 5, color: 0x6c5c50, caps: false }); for (let i = 0; i < 6; i++) { const a = i * 1.047 + rand(s + i) * 0.6, k = r * (0.75 + 0.35 * rand(s + i * 3)), X = (t, d = 0) => [x + 0.15 + Math.sin(a + d) * k * t, z + Math.cos(a + d) * k * t], [ax, az] = X(0.45), [bx, bz] = X(1, 0.25), [cx, cz] = X(0.85, -0.45); b.tube([[x + 0.15, 1.0, z], [ax, 1.9, az], [bx, 2.5 + rand(s + i), bz]], (t) => lerp(0.09, 0.025, t), { sides: 4, color: 0x74645c, caps: false }); b.tube([[ax, 1.9, az], [cx, 3.0 + 0.6 * rand(i + s), cz]], 0.03, { sides: 3, color: 0x74645c, caps: false }); if (i % 2) blob(bx, 2.7 + rand(s + i), bz, 0.75, 0.45, 0x98a878, { sides: 6, rings: 3, cards: 6, card: 0.9 }); } };
  fruit(-1.8, -20.5, 2.7, 3); fruit(-13.9, -19.2, 2.3, 14); tree(-24.8, -13.1, 8, 2.8, 0xb0bc9c, { n: 4, from: 0.25 });
  for (const [x, z, r] of [[-5.8, -12.5, 0.7], [-9.6, -12.7, 0.65], [-13.2, -14, 0.4], [-15.8, -13.7, 0.4]]) { b.cylinder({ r, h: 0.09, sides: 9, at: [x, 0, z], color: 0x6c4c40 }); blob(x, 0.22, z, r * 0.7, 0.25, 0xa0a880, { sides: 6, rings: 3, cards: 3, card: 0.45 }); } // round flower beds
  for (let i = 0; i < 7; i++) if (i !== 4) blob(-0.4 + i * 1.35, 0.7, -13.4 + 0.5 * Math.sin(i * 2), 0.95, 0.75 + 0.35 * rand(i + 4), 0x7c9874, { cards: 6, card: 0.9 }); // a hedge that lost one of its bushes
  b.cylinder({ r: 0.62, h: 0.55, sides: 10, at: [2.7, 0, -6.8], color: 0x74746c }); b.cylinder({ r: 0.68, h: 0.07, sides: 10, at: [2.7, 0.55, -6.8], color: 0xb0b8b8 }); // something round with a lid
  if (fine > 0.5) return; // the rest is out of the title picture
  // towards the neighbours: something blue, a little shed, a vegetable patch, and the end of a big house
  b.box({ size: [2.0, 0.7, 1.6], at: [12.5, 0, -7.4], rot: [0, 0.35, 0], taper: 0.85, color: 0x4c6cb0 });
  { const m = Shaper.matrix([20.3, 0, -10.8], [0, 0.72, 0]); b.box({ size: [2.1, 2.1, 3.6], at: [0, 0, 0], matrix: m, color: 0x8c4c3c }); for (const s of [-1, 1]) { b.box({ size: [1.35, 0.07, 3.9], at: [s * 0.58, 2.32, 0], rot: [0, 0, -s * 0.5], matrix: m, color: 0x5c4c48 }); b.poly([[-1.05, 2.1, s * 1.8], [1.05, 2.1, s * 1.8], [0, 2.7, s * 1.8]], { matrix: m, color: 0x8c4c3c, doubleSide: true }); for (const k of [-1, 1]) b.box({ size: [1.35, 0.14, 0.05], at: [k * 0.58, 2.28, s * 1.96], rot: [0, 0, -k * 0.5], matrix: m, color: WHITE }); } b.box({ size: [0.8, 1.8, 0.04], at: [0, 0.05, 1.82], matrix: m, color: WHITE }); }
  blob(14.8, 1.0, -12.3, 1.7, 1.2, 0x8c9474, { cards: 9, card: 1.1 }); blob(18.6, 0.7, -13.8, 1.1, 0.8, 0xa08c74, { cards: 6, card: 0.9 });
  box(4.4, 0.06, 8.6, 18.8, 0, -20.6, 0x74604c, { rot: [0, 0.75, 0] });
  { const X = 30, A = -20, B = -10, h = 5.6, c = 0x787470; b.face([[X, 0, B], [X, 0, A], [X, h, A], [X, h, B]], { w: 10, h, seg: [5, 3], color: c, doubleSide: true }); b.poly([[X, h, B], [X, h, A], [X, h + 3, (A + B) / 2]], { color: c, doubleSide: true }); b.face([[X, 0, B], [X, h, B], [X + 9, h, B], [X + 9, 0, B]], { w: 9, h, color: c, doubleSide: true }); for (const s of [A, B]) { const m = (A + B) / 2, e = s + Math.sign(s - m) * 0.5; b.face([[X - 0.5, h - 0.3, e], [X + 9, h - 0.3, e], [X + 9, h + 3, m], [X - 0.5, h + 3, m]], { w: 9.5, h: 6, color: 0x4c4444, doubleSide: true }); } for (const z of [-17.4, -12.6]) for (const y of [1.1, 3.8]) { b.box({ size: [0.05, 1.45, 1.3], at: [X - 0.03, y, z], color: WHITE }); b.box({ size: [0.05, 1.25, 1.1], at: [X - 0.06, y + 0.1, z], color: 0x3c4860 }); } }
}

// ---- trees and bushes, each where the photograph has it
const BUSHES = [ // px, py, half width and half height in pixels, metres away, colour, gold?
  [345, 360, 105, 125, 21, 0xffe0a0, 1], [420, 470, 90, 85, 22, 0xfff0a8, 1], [150, 290, 50, 60, 25, 0xe8d8a0, 1], [690, 425, 38, 50, 24, 0xfff0a0, 1], [560, 215, 95, 75, 28, 0xffb090, 1], [720, 570, 75, 75, 22, 0xe0b088, 1], [40, 600, 70, 95, 17, 0xd8a078, 1],
  [180, 440, 90, 140, 25, 0xa8c890], [500, 330, 90, 115, 28.5, 0xc8d898], [680, 330, 125, 115, 30, 0xa0b888], [765, 420, 95, 130, 31, 0xb0c890], [600, 480, 150, 110, 27, 0x98b080], [420, 620, 180, 90, 20, 0x98b078], [600, 610, 125, 70, 21, 0xb0b880], [120, 730, 140, 110, 16, 0x889868],
  [480, 790, 185, 115, 17, 0xe0f0a0], [690, 820, 100, 85, 16.5, 0xd8e898], [330, 840, 90, 80, 16, 0xd0e090],
];
const EDGE = [[14, 20], [9, 22], [3, 21], [-3, 20], [-9, 19], [-15, 18], [-21, 16], [-27, 12], [-31, 6], [-33, 0], [-33, -6], [-32, -12], [-30, -17], [-28, -22]]; // where the forest starts
function plants(p) {
  const { b, blob, tree, spruce, fine } = p;
  for (const [px, py, w, h, d, color, gold] of BUSHES) { const [x, y, z] = seen(px, py, d), k = d / FOCAL; blob(x, y, z, w * k, h * k, color, { gold: !!gold, cards: 13, card: Math.min(1.5, 0.45 + w * k * 0.5) }); if (y > 2.5 && p.keep(x, z)) b.tube([[x, 0, z], [x + 0.1, y, z]], 0.07, { sides: 4, color: 0x5c5048, caps: false }); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; blob(-2.7 + Math.sin(a) * 1.0, 0.75 + 0.22 * (i % 3), 9.7 + Math.cos(a) * 0.95, 1.05, 0.62, 0x7ca484, { cards: 8, card: 0.9 }); } // a juniper, wider than it is high
  EDGE.forEach(([x, z], i) => {
    const h = lerp(20, 12, smooth(9, 13, i)) * (0.9 + 0.25 * rand(i + 3)), birch = i % 3 === 1;
    tree(x, z, h, 3.4 + rand(i), [0x9cac84, 0xb0bc84, 0x8ca47c, 0xa8a878][i % 4], { trunk: birch ? 0xc8c8c0 : 0x74685c, thick: birch ? 0.7 : 1, n: fine > 0.5 ? 5 : 4 });
    if (fine > 0.5) tree(x * 1.13 - 2, z * 1.1 + 5, h * 1.05, 4, 0x788c6c, { n: 4, from: 0.3 }); blob(x * 0.95 + rand(i) * 2, 0.9, z * 0.95 - 0.6, 2.1 + rand(i + 1), 1.5 + 1.6 * rand(i + 2), [0xa0b890, 0xb8c498, 0x8ca884][i % 3], { cards: 7, card: 1.5 }); if (i % 2) spruce(x * 1.04 - 1, z * 1.04 + 3, h * 0.62, 2.3);
  });
  // behind them it is only dark
  for (let i = 0; i + 1 < EDGE.length; i++) { const [P, Q] = [EDGE[i], EDGE[i + 1]].map(([x, z]) => [x * 1.16 - 2, z * 1.16 + 4]), top = (j) => (j > 11 ? 9 : j > 10 ? 12 : 17); b.face([[P[0], 0, P[1]], [Q[0], 0, Q[1]], [Q[0], top(i + 1), Q[1]], [P[0], top(i), P[1]]], { w: 7, h: 17, seg: [2, 3], doubleSide: true, tex: 'leaf_mass', color: 0x788878 }); }
  // the big pine and its neighbours, close by on the left
  const trunk = (px, d, r, h, c, lean = 0) => { const [x, , z] = seen(px, 461, d); b.tube([[x, -0.1, z], [x + lean, h, z]], (t) => lerp(r, r * 0.7, t), { sides: 7, color: c, caps: false }); return [x, z]; };
  const [ax, az] = trunk(232, 22, 0.25, 15, 0xb87850), [gx, gz] = trunk(12, 21, 0.24, 15, 0x9c9c94); for (const [x, z] of [[ax, az], [gx, gz]]) { blob(x, 15, z, 3, 1.8, 0x8ca47c, { cards: 6, card: 2 }); blob(x + 1.6, 13, z + 0.6, 2, 1.1, 0x80986c, { cards: 4, card: 1.6 }); }
  for (const [px, d, r, h, c] of [[722, 40, 0.15, 24, 0xe4e4dc], [905, 57, 0.19, 24, 0xc8c8c0], [318, 34, 0.16, 22, 0xc0c0b8], [118, 30, 0.1, 22, 0xb0b0a8], [150, 33, 0.12, 22, 0x8c8478], [592, 42, 0.13, 24, 0x98948c]]) trunk(px, d, r, h, c, 0.3);
  { const [x, z] = [-27.3, 1.7], c = 0xa8a098, T = (P, r0, r1) => b.tube(P.map(([s, y, t = 0]) => [x + t, y, z - s]), (t) => lerp(r0, r1, t), { sides: 5, color: c, caps: false }); T([[-0.7, -0.1], [-1.7, 2.4], [-2.7, 4.8], [-2.9, 7.5], [-2.2, 11]], 0.3, 0.12); T([[0.2, -0.1], [0.8, 2.6], [1.9, 4.6], [3.9, 6.6], [6.6, 9], [8, 12]], 0.28, 0.08); T([[1.9, 4.6], [1.9, 7], [1.2, 10]], 0.16, 0.08); T([[-2.7, 4.8], [-4, 6.6], [-4.4, 9]], 0.13, 0.05); for (const [s, y, r, ry] of [[-3.6, 9.2, 2.6, 1.7], [-1.6, 11.6, 2.6, 1.9], [1.4, 9.8, 2.2, 1.6], [4.6, 11.8, 3, 2], [7.4, 10, 2.5, 1.7], [3.4, 8, 1.4, 0.9]]) blob(x, y, z - s, r, ry, 0xb8c494, { cards: 12, card: 1.7 }); } // the old one that grew in two directions
  // the apple tree
  const tx = 8.3, tz = -3.1, S = 1.3, across = [Math.cos(1.1), -Math.sin(1.1)], at = (s, y, t = 0) => [tx + (across[0] * s + Math.sin(1.1) * t) * S, y * S, tz + (across[1] * s + Math.cos(1.1) * t) * S];
  for (const P of [[at(0, 0), at(-0.1, 0.7), at(-0.9, 1.4), at(-2, 1.9)], [at(-0.1, 0.65), at(0.6, 1.3), at(2, 1.7), at(3, 1.8)], [at(-0.1, 0.7), at(0.1, 1.7), at(0.3, 2.6)]]) b.tube(P, (t) => lerp(0.16, 0.06, t), { sides: 5, color: 0x6c5c50, caps: false });
  for (const [s, y, t, r, ry] of [[-2.1, 1.6, 0.1, 0.95, 0.75], [-1.4, 2.1, -0.4, 1.0, 0.8], [-1.1, 1.35, 0.5, 0.9, 0.7], [-0.3, 2.3, 0.1, 1.05, 0.8], [0.2, 1.65, 0.7, 1.0, 0.75], [0.8, 2.35, -0.3, 0.95, 0.75], [1.5, 1.95, 0.3, 1.05, 0.85], [2.4, 1.75, 0, 1.0, 0.75], [2.95, 1.45, 0.2, 0.75, 0.6]]) blob(...at(s, y, t), r * S, ry * S, s < 0 ? 0xb4c89c : 0xa8c08c, { cards: 13, card: 0.95 });
  for (let i = 0; i < Math.round(130 * lerp(0.4, 1, fine)); i++) { const x = lerp(2, 13, rand(i)), z = lerp(-6, 9, rand(i + 200) ** 1.4); if (x > PORCH.x || z > 0.5) b.quad({ size: [0.1, 0.07], at: [x, 0.02, z], rot: [-PI / 2, 0, rand(i + 50) * 6], color: i % 3 ? 0xe0c860 : 0xc89848 }); }
}

const SKY = (v, u = 0) => { const t = Math.min(1, v ** 1.2 * 1.7), streak = 0.05 * Math.max(0, Math.sin(v * 26 + u * 5)) * (1 - v), m = (a, c) => Math.round(255 * Math.min(1, lerp(a, c, t) + streak)); return (m(0.2, 0.035) << 16) | (m(0.26, 0.05) << 8) | m(0.42, 0.14); };
const GLOW = { fog: 0, emissive: 1 };
const still = (o) => o.traverse((m) => { m.matrixAutoUpdate = false; m.updateMatrix(); });

/** The title picture: the whole house, from where the photograph was taken. */
export function buildOutside() {
  const rig = new LightRig({ ambient: 0xffffff, fogColor: 0x18203a, fogNear: 34, fogFar: 190 }), p = plot(rig, [EYE[0], EYE[2]], 1), sky = new Shaper(rig), { b, tree, blob } = p;
  ground(p); house(p); porch(p); yard(p); plants(p); front(p);
  for (const [px, py, d, w, c] of [[1545, 70, 64, 3, 0x88a07c], [1640, 165, 64, 3.6, 0xb09878], [1715, 205, 66, 3.6, 0xa89c78], [1775, 235, 86, 4, 0x98a47c], [1850, 262, 82, 5, 0x98ac84], [1905, 285, 80, 5, 0xa4ac84], [1965, 270, 78, 5, 0x8ca47c], [2030, 280, 74, 5, 0x98a87c]]) { const [x, h, z] = seen(px, py, d); tree(x, z, h, w, c, { from: 0.2, n: 5 }); }
  for (let i = 0; i < 12; i++) { const [x, , z] = seen(1700 + i * 34, 461, 90 + 3 * rand(i)); blob(x, 1.4, z, 2.8, 2 + rand(i), 0x8c9c74, { sides: 6, rings: 3, cards: 2, card: 2 }); } // the hedge beyond the field
  for (let i = 0; i < 12; i++) { const q = seen(1300 + i * 75, 238, 135), r = seen(1375 + i * 75, 238, 135); b.face([[q[0], 0, q[2]], [r[0], 0, r[2]], [r[0], q[1], r[2]], [q[0], q[1], q[2]]], { w: 1, h: 1, tex: 'tree_line', uvRect: [i * 0.5, 0, i * 0.5 + 0.5, 1], alphaTest: 0.5, color: 0xa8bca4 }); }
  const heaven = (a, y) => [EYE[0] - Math.sin(a) * 190, y, EYE[2] - Math.cos(a) * 190], span = 1.5;
  sky.surf(20, 9, (u, v) => heaven(YAW + span - u * span * 2, lerp(-6, 150, v ** 1.6)), { w: 1, h: 1, ...GLOW, color: (u, v) => SKY(v, u) });
  for (let i = 0; i < 170; i++) { const a = YAW + (rand(i) - 0.5) * 2.2, [x, , z] = heaven(a, 0), y = 9 + 75 * rand(i + 300) ** 2.2, s = 0.4 + 0.3 * rand(i + 90) ** 5; sky.quad({ size: [s, s], at: [lerp(EYE[0], x, 0.96), y, lerp(EYE[2], z, 0.96)], rot: [0, a, 0], ...GLOW, color: dim([0xe8ecff, 0xffffff, 0xfff0dc][i % 3], 0.35 + 0.65 * rand(i + 40)) }); }
  { const [x, y, z] = seen(1880, 60, 150); sky.lathe([[0.25, -1.5], [0.9, -0.5], [1.15, 0.3], [0.8, 1.05], [0, 1.35]], { sides: 8, at: [x, y, z], ...GLOW, color: 0x10162a }); sky.box({ size: [0.4, 0.4, 0.4], at: [x, y - 2.3, z], ...GLOW, color: 0x10162a }); } // a balloon, a very long way up for this time of night

  const scene = new THREE.Scene(), land = b.build(); scene.background = new THREE.Color(0x18203a);
  moonlight(land, p.crowns, { moon: [0.64, 0.6, 0.4], light: [0.6, 0.8, 1.15], night: [0.115, 0.155, 0.28] }); scene.add(sky.build(), land); still(scene);
  const camera = new THREE.PerspectiveCamera(28, 2, 0.5, 400); camera.rotation.order = 'YXZ';
  return {
    scene, camera,
    resize(aspect) { camera.aspect = aspect; camera.fov = (2 * Math.atan(Math.tan((WIDE / 2) * (PI / 180)) / aspect) * 180) / PI; camera.updateProjectionMatrix(); },
    /** As if whoever is looking were breathing. */
    drift(t) { camera.position.set(EYE[0] + Math.sin(t * 0.17) * 0.12, EYE[1] + Math.sin(t * 0.17) * 0.06, EYE[2] - Math.sin(t * 0.11) * 0.36); camera.rotation.set(PITCH + Math.sin(t * 0.13) * 0.003, YAW + Math.sin(t * 0.11) * 0.006, 0); },
  };
}

/** Indoors, x = 3.5 is the outside of the kitchen wall, z = -3.95 that of the dining room wall, and the floor is 45 cm above the grass. */
const INDOORS = { x: 3.5, y: -0.45, z: -3.95 };
const views = {};
/**
 * What you look out on, in the coordinates of the rooms: 'kitchen' (the lawn and the forest) or 'living' (the porch from the
 * dining room, and the road from the living room). One for a whole space, so that two rooms never draw it twice. Each is built
 * once. The camera sees 60 m, so the sky hangs at 48. The moon stands behind the house, or everything facing you would be black.
 */
export function gardenView(kind = 'kitchen') {
  const road = kind === 'living';
  if (!views[kind]) {
    const rig = new LightRig({ ambient: 0xffffff, fogColor: 0x18203a, fogNear: 14, fogFar: 75 }), p = plot(rig, [-3, road ? -5 : 0], 0, road ? (x, z) => x > -2 || z < -8 : (x, z) => z > -3), sky = new Shaper(rig), C = DOME, R = 48, around = (a, r = R) => [C[0] + Math.sin(a) * r, C[1] + Math.cos(a) * r];
    ground(p); porch(p); yard(p); plants(p); if (road) front(p);
    for (let i = 0; i < 5; i++) p.tree(30 + 3 * rand(i), 15 - i * 5, 8 + 4 * rand(i + 5), 3.6, [0x8ca47c, 0xa8a878, 0x98ac84][i % 3], { from: 0.2, n: 3 }); // the far side of the lawn, which no photograph shows
    const [from, to] = road ? [-0.1, 5.1] : [-1.6, 2], n = 14, high = (a) => (a > 2.4 ? 3.6 : 7); // low beyond the fields
    for (let i = 0; i < n; i++) { const a = lerp(from, to, i / n), c = lerp(from, to, (i + 1) / n), [x0, z0] = around(c, R - 2), [x1, z1] = around(a, R - 2); p.b.face([[x0, 0, z0], [x1, 0, z1], [x1, high((a + c) / 2), z1], [x0, high((a + c) / 2), z0]], { w: 1, h: 1, doubleSide: true, tex: 'tree_line', uvRect: [i * 0.6, 0, i * 0.6 + 0.6, 1], alphaTest: 0.5, color: 0xa8bca4 }); }
    sky.surf(16, 6, (u, v) => { const e = 1.5 * v ** 1.5, [x, z] = around(lerp(to, from, u), R * Math.cos(e)); return [x, R * Math.sin(e) - 1, z]; }, { w: 1, h: 1, ...GLOW, doubleSide: true, color: (u, v) => SKY(v, u) });
    for (let i = 0; i < 90; i++) { const a = lerp(from, to, rand(i)), e = 0.13 + 0.7 * rand(i + 300) ** 1.5, [x, z] = around(a, (R - 1) * Math.cos(e)), s = 0.12 + 0.12 * rand(i + 9) ** 4; sky.quad({ size: [s, s], at: [x, (R - 1) * Math.sin(e), z], rot: [0, a + PI, 0], ...GLOW, color: dim(0xe8ecff, 0.4 + 0.6 * rand(i + 40)) }); }
    const land = p.b.build(); moonlight(land, p.crowns, { moon: road ? [-0.25, 0.8, 0.4] : [-0.3, 0.8, -0.42], light: [0.6, 0.8, 1.15], night: [0.13, 0.175, 0.31] });
    views[kind] = [...sky.build().children, ...land.children];
  }
  const g = new THREE.Group(); g.name = 'garden'; for (const m of views[kind]) { const c = new THREE.Mesh(m.geometry, m.material); c.userData.tex = m.userData.tex; g.add(c); }
  g.position.set(INDOORS.x, INDOORS.y, INDOORS.z); g.rotation.y = PI / 2; still(g); return g; // +Z out there is +X in here
}

/** Is this point inside something that stops moonlight? 0..1; leaves let some through. */
function shut(x, y, z, crowns) {
  if (z > -W && z < 0 && x > -L && x < 0 && y < roofY(z) - 0.02) return 1;
  if (z > -W - OUT && z < OUT && x > -L - SIDE && x < SIDE && Math.abs(y - roofY(z) + 0.06) < 0.12) return 1;
  if (x > 0 && x < PORCH.x && z > PORCH.z && z < 0.15 && Math.abs(y - porchY(x) + 0.03) < 0.1) return 1;
  let k = 0;
  for (const [cx, cy, cz, rx, ry] of crowns) { const u = (x - cx) / rx, v = (y - cy) / ry, w = (z - cz) / rx; if (u * u + v * v + w * w < 0.85) k += 0.16; }
  return k;
}

/** Bake the moon into the vertex colours: what faces it, what is shaded from it, and the blue that comes from everywhere. */
function moonlight(group, crowns, { moon, light, night }) {
  const M = new THREE.Vector3(...moon).normalize(), p = new THREE.Vector3(), n = new THREE.Vector3(), near = [];
  for (const m of group.children) {
    const { position: P, normal: N, color: C } = m.geometry.attributes, leaves = /^(leaf|spray)/.test(m.userData.tex ?? '');
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i);
      if (leaves) { let best = 1e9; for (const [x, y, z, rx, ry] of crowns) { const u = (p.x - x) / rx, v = (p.y - y) / ry, w = (p.z - z) / rx, d = u * u + v * v + w * w; if (d < best) { best = d; n.set(u, v, w); } } n.normalize(); }
      let open = 1; const face = Math.max(0, n.dot(M)), far = Math.hypot(p.x + 3, p.z - 4) > 32;
      if (face > 0 && !far) { // only what the ray to the moon can meet
        near.length = 0; for (const c of crowns) { const u = c[0] - p.x, v = c[1] - p.y, w = c[2] - p.z, t = Math.max(0, Math.min(9, u * M.x + v * M.y + w * M.z)), q = Math.max(c[3], c[4]); if ((u - t * M.x) ** 2 + (v - t * M.y) ** 2 + (w - t * M.z) ** 2 < q * q) near.push(c); }
        const byHouse = p.x < 10 && p.x > -L - 8 && p.z < 9 && p.z > -W - 8; if (near.length || byHouse) for (let s = leaves ? 0.7 : 0.12; s < 9 && open > 0.02; s += s < 1 ? 0.12 : 0.35) open -= shut(p.x + n.x * 0.05 + M.x * s, p.y + n.y * 0.05 + M.y * s, p.z + n.z * 0.05 + M.z * s, near);
      }
      const lit = m.userData.tex === 'tree_line' ? 0.12 : face * Math.max(0, open), // so far off that it is all one
        under = 0.72 + 0.28 * n.y, low = leaves ? 0.7 + 0.3 * smooth(0, 3, p.y) : 1;
      C.setXYZ(i, C.getX(i) * (night[0] * under + light[0] * lit) * low, C.getY(i) * (night[1] * under + light[1] * lit) * low, C.getZ(i) * (night[2] * under + light[2] * lit) * low);
    }
  }
}
