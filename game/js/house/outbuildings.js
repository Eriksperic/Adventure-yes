// What stands round the house: the red cottage straight ahead of the porch, the well, the neighbours, the steps up to the front
// door, and the apple tree that has lain down. Same directions as in outside.js; every one of them is where the air photograph has it.
import { Shaper, PI, TAU, lerp, rand, dim } from '../props/shapes.js';

const WHITE = 0xe4e0d8, GLASS = 0x2c3850, TILE = { tex: 'roof_tile' };

/** How far down the ground is. It is flat behind the house, and falls away towards the road. Straight between z = -4, -8, -10 and -20. */
const SLOPE = [[-4, 0], [-8, -0.35], [-10, -0.6], [-20, -1.2]];
export function groundY(z) {
  if (z >= SLOPE[0][0]) return 0;
  for (let i = 1; i < SLOPE.length; i++) if (z >= SLOPE[i][0]) return lerp(SLOPE[i - 1][1], SLOPE[i][1], (z - SLOPE[i - 1][0]) / (SLOPE[i][0] - SLOPE[i - 1][0]));
  return SLOPE.at(-1)[1];
}

/** A wall with a gable, on z = 0 facing +z. */
const gable = (b, w, eave, ridge, o) => b.poly([[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, eave, 0], [0, ridge, 0], [-w / 2, eave, 0]], o);

/** A window with a white frame and bars, on z = 0 facing +z. `y` is its lower edge. */
function pane(b, x, y, w, h, cols, rows, matrix) {
  b.box({ size: [w, h, 0.06], at: [x, y, 0.02], matrix, color: WHITE }); const W = w - 0.24, H = h - 0.24;
  b.quad({ size: [W, H], at: [x, y + h / 2, 0.056], matrix, color: GLASS });
  for (let i = 1; i < cols; i++) b.box({ size: [0.045, H, 0.012], at: [x - W / 2 + (W * i) / cols, y + 0.12, 0.062], faces: 'xXZ', matrix, color: WHITE });
  for (let i = 1; i < rows; i++) b.box({ size: [W, 0.045, 0.012], at: [x, y + 0.1 + (H * i) / rows, 0.066], faces: 'yYZ', matrix, color: WHITE });
}

/** A lattice for something to climb, wider at the top. */
function trellis(b, x, y, z, h, top, foot, matrix) {
  for (const k of [-0.5, 0, 0.5]) b.face([[x + k * foot - 0.03, y, z], [x + k * foot + 0.03, y, z], [x + k * top + 0.03, y + h, z], [x + k * top - 0.03, y + h, z]], { w: 0.04, h, doubleSide: true, matrix, color: WHITE });
  for (let i = 0; i < 8; i++) { const t = (i + 0.3) / 7.6; b.quad({ size: [lerp(foot, top, t) + 0.08, 0.04], at: [x, y + h * t, z + 0.012], matrix, color: WHITE }); }
}

/** Red boards, white corners, a turquoise door round the left side: the cottage the photograph of the house was taken from. */
export function cottage({ b, spruce, crowns }) {
  const m = Shaper.matrix([17.4, 0, 9.65], [0, -1.688, 0]), side = m.clone().multiply(Shaper.matrix([-2.1, 0, -2], [0, -PI / 2, 0]));
  const w = 4.2, d = 4.0, up = 0.3, eave = 3.1, ridge = 4.75, wood = { tex: 'timber_red' }, raised = m.clone().multiply(Shaper.matrix([0, 0.3, 0]));
  gable(b, w, eave, ridge, { matrix: raised, ...wood });
  b.box({ size: [w, eave, d], at: [0, up, -d / 2], faces: 'xX', matrix: m, ...wood }); b.box({ size: [w - 0.3, up, d - 0.3], at: [0, 0, -d / 2], faces: 'xXZ', matrix: m, color: 0x14121a }); // dark underneath
  for (const s of [-1, 1]) {
    for (const z of [-0.12, -d + 0.12]) b.cylinder({ r: 0.14, h: up, sides: 6, at: [s * 1.95, 0, z], matrix: m, color: 0x9c9890 }); // it stands on stones
    b.box({ size: [0.26, eave + 0.05, 0.26], at: [s * (w / 2 - 0.1), up - 0.04, -0.1], faces: 'xXZ', matrix: m, color: WHITE });
    const over = 0.42, run = w / 2 + over, y0 = up + eave - (ridge - eave) * (over / (w / 2)) + 0.06, y1 = up + ridge + 0.06, A = [[s * run, y0, 0.35], [s * run, y0, -d - 0.3], [0, y1, -d - 0.3], [0, y1, 0.35]], F = s > 0 ? A : [A[1], A[0], A[3], A[2]], len = Math.hypot(run, y1 - y0);
    b.face(F, { w: d + 0.65, h: len, seg: [6, 4], matrix: m, ...TILE }); b.face([F[1], F[0], F[3], F[2]].map(([x, y, z]) => [x, y - 0.09, z]), { w: 1, h: 1, matrix: m, color: 0x4c4040 });
    b.box({ size: [len, 0.26, 0.05], at: [(s * run) / 2, (y0 + y1) / 2 - 0.2, 0.37], rot: [0, 0, -s * Math.atan2(y1 - y0, run)], matrix: m, color: WHITE }); // the white board along the gable
  }
  pane(b, 0.25, 1.62, 1.5, 1.05, 3, 2, m); pane(b, 0.2, 3.05, 1.0, 1.2, 2, 3, m); trellis(b, -1.2, 0.5, 0.04, 1.75, 0.8, 0.34, m);
  // the door, and what hangs beside it
  b.box({ size: [1.02, 2.0, 0.05], at: [-0.35, up + 0.06, 0.015], matrix: side, color: WHITE }); b.box({ size: [0.76, 1.84, 0.03], at: [-0.35, up + 0.08, 0.045], matrix: side, color: 0x5cc0cc }); b.quad({ size: [0.13, 0.13], at: [-0.35, up + 1.5, 0.064], rot: [0, 0, PI / 4], matrix: side, color: GLASS });
  b.box({ size: [1.5, 0.1, 0.6], at: [-0.35, 0.2, 0.33], matrix: side, color: 0x5c5450 }); b.box({ size: [1.5, 0.1, 0.4], at: [-0.45, 0.05, 0.75], matrix: side, color: 0x5c5450 });
  b.box({ size: [0.2, 0.32, 0.16], at: [-0.2, 2.72, 0.09], matrix: side, color: 0x8c3430 }); b.box({ size: [0.26, 0.05, 0.24], at: [-0.2, 3.04, 0.1], matrix: side, color: WHITE }); // for a bird
  // a sundial, with nothing to tell
  b.box({ size: [0.24, 0.85, 0.24], at: [1.15, 0, 2.7], taper: 1.25, matrix: m, color: WHITE }); b.cylinder({ r: 0.09, h: 0.16, sides: 6, at: [1.15, 0.85, 2.7], matrix: m, color: 0x20202c });
  for (const r of [0, 1.2]) b.tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * TAU, x = Math.cos(a) * 0.3; return [x * Math.cos(r), Math.sin(a) * 0.3, x * Math.sin(r)]; }), 0.012, { sides: 3, caps: false, at: [1.15, 1.3, 2.7], matrix: m, color: 0x30303c }); b.tube([[0.9, 1.12, 2.7], [1.42, 1.5, 2.7]], 0.018, { sides: 3, matrix: m, color: 0x30303c });
  for (let i = 0; i < 7; i++) { const a = i * 0.9, x = 1.1 + Math.sin(a) * 0.62, z = 2.75 + Math.cos(a) * 0.5; for (let k = 0; k < 3; k++) b.quad({ size: [0.5, 0.5], at: [x, 0.2, z], rot: [0, k * 1.05 + i, 0], tex: 'leaf_spray', uv: 'fit', alphaTest: 0.5, doubleSide: true, matrix: m, color: 0xb4cc84 }); }
  stone(b, 13.9, 7.9, 0.4, 0.3, 3, 0x9c8c74); stone(b, 20.6, 3.1, 1.25, 1.25, 1, 0x80847c); stone(b, 22.6, 4.2, 0.9, 0.9, 6, 0x70746c);
  spruce(23.6, 7.2, 7, 1.25, 0x5c7c64); crowns.push([19.4, 2, 9.9, 2.2, 2.4]);
}

export function stone(b, x, z, r, h, k, color) {
  b.surf(7, 3, (u, v) => { const a = u * TAU, t = (v * PI) / 2, q = 1 + 0.2 * Math.sin((u % 1) * TAU * 2 + k) + 0.16 * Math.sin((u % 1) * TAU * 3 + v * 7 + k); return [x + Math.sin(a) * Math.cos(t) * r * q, Math.sin(t) * h - 0.05, z + Math.cos(a) * Math.cos(t) * r * q * 0.85]; }, { color, w: 1, h: 1, flat: true });
}

/** The well: a low block of concrete with a lid somebody painted blue, a hatch in the lid, and a padlock on the hatch. */
export function well({ b }) {
  const m = Shaper.matrix([12.6, 0, -7.25], [0, -2.94, 0]), at = (x, y, z) => m.clone().multiply(Shaper.matrix([x, y, z])), LID = 0x5c84d0, RIM = 0x34549c, IRON = 0x20283c;
  b.box({ size: [1.6, 0.44, 1.88], at: [0, -0.05, 0], faces: 'xXzZ', matrix: m, color: 0x90a4c0, seg: 0.5, shade: (p) => 0.78 + 0.5 * Math.max(0, p.y) + 0.07 * Math.sin(p.x * 9 + p.z * 7) });
  b.box({ size: [1.68, 0.075, 1.96], at: [0, 0.39, 0], faces: 'xXzZy', matrix: m, color: RIM }); b.quad({ size: [1.68, 1.96], at: [0, 0.465, 0], rot: [-PI / 2, 0, 0], seg: [3, 3], matrix: m, color: LID, shade: (p) => 0.94 + 0.08 * Math.sin(p.x * 5 + p.z * 3) });
  const h = at(-0.14, 0.465, -0.11); b.box({ size: [0.78, 0.012, 0.7], matrix: h, color: IRON, faces: 'xXzZY' }); b.box({ size: [0.73, 0.022, 0.65], matrix: h, color: 0x6c94dc, faces: 'xXzZY' });
  for (const x of [-0.22, 0.22]) b.box({ size: [0.05, 0.05, 0.13], at: [x, 0, 0.34], matrix: h, color: IRON, faces: 'xXzZY' }); b.box({ size: [0.04, 0.05, 0.12], at: [0, 0, -0.34], matrix: h, color: IRON, faces: 'xXzZY' }); b.box({ size: [0.05, 0.04, 0.035], at: [0.04, 0.02, -0.36], matrix: h, color: 0xb89c58, faces: 'xXzZY' });
  b.box({ size: [0.09, 0.12, 0.07], at: [-0.6, 0.465, -0.72], matrix: m, color: IRON, faces: 'xXzZY' }); b.tube([[-0.6, 0.58, -0.72], [-0.6, 0.78, -0.72], [-0.56, 0.84, -0.72], [-0.44, 0.84, -0.72]], 0.02, { sides: 4, matrix: m, color: IRON }); // the pipe it breathes through
  b.tube([[0.5, 0.46, -0.02], [0.5, 0.72, -0.02]], 0.012, { sides: 3, matrix: m, color: IRON }); b.tube([[0.42, 0.72, -0.02], [0.58, 0.72, -0.02]], 0.014, { sides: 3, matrix: m, color: IRON });
  b.cylinder({ r: 0.12, rTop: 0.1, h: 0.24, sides: 7, at: [1.05, 0, 0.7], matrix: m, color: 0x347c74 }); b.tube([[1.15, 0.05, 0.72], [1.34, 0.28, 0.76]], 0.02, { sides: 3, matrix: m, color: 0x347c74 }); // a watering can
}

/** The pear tree between the well and the playhouse: it forks low down, has been sawn at more than once, and is grey with lichen. */
export function pearTree({ b, blob }) {
  const X = 14.75, Z = -8.4, at = (x, y, z) => [X + x, y, Z + z], bark = 0x746c64, pale = 0xa4a49c, T = (P, r0, r1, sides = 5, color = bark) => b.tube(P, (t) => lerp(r0, r1, t), { sides, color, caps: false });
  T([at(0, -0.1, 0), at(0.03, 0.5, 0.02), at(0.02, 1.15, 0)], 0.3, 0.23, 7);
  T([at(0, 1.05, 0), at(-0.3, 1.9, -0.25), at(-0.55, 2.7, -0.45), at(-1.2, 3.25, -0.7), at(-2.1, 3.3, -0.9)], 0.18, 0.06, 6); T([at(0.02, 1.0, 0), at(0.3, 1.9, 0.3), at(0.5, 2.7, 0.55), at(1.1, 3.35, 0.9), at(1.9, 3.6, 1.0)], 0.17, 0.06, 6);
  T([at(-0.5, 2.6, -0.4), at(-0.2, 3.5, -0.9), at(0.3, 4.2, -1.1)], 0.09, 0.03, 4, pale); T([at(-0.35, 2.0, -0.28), at(-1.1, 2.1, 0.3), at(-1.9, 1.75, 0.7)], 0.08, 0.025, 4, pale); T([at(0.4, 2.4, 0.45), at(1.0, 2.3, -0.4), at(1.8, 2.0, -0.7)], 0.08, 0.025, 4, pale); T([at(0.9, 3.15, 0.8), at(0.7, 4.0, 1.1), at(0.2, 4.5, 1.0)], 0.07, 0.025, 4, pale);
  [[-2.0, 3.35, -0.9], [0.3, 4.2, -1.0], [-1.7, 1.95, 0.6], [1.7, 2.15, -0.65], [0.3, 4.4, 1.0], [1.8, 3.7, 1.0]].forEach(([x, y, z], i) => { const n = 5; for (let k = 0; k < n; k++) b.quad({ size: [0.95, 0.8], at: at(x + (rand(i * 7 + k) - 0.5) * 0.9, y + (rand(i * 5 + k + 2) - 0.5) * 0.5, z + (rand(i * 3 + k + 9) - 0.5) * 0.9), rot: [0, k * 1.26 + i, 0.3 * k], tex: 'leaf_spray', uv: 'fit', alphaTest: 0.5, doubleSide: true, color: k % 3 ? 0xb4cc7c : 0xf0ece0 }); });
}

/** An engine that once ran something, bolted down in the grass under its own little roof of rusty sheet. */
export function engine({ b }) {
  const m = Shaper.matrix([16.6, 0, -7.2], [0, 0.75, 0]), R = 0x744430, IRON = 0x4c342c; b.cylinder({ r: 1.0, h: 0.03, sides: 9, at: [16.6, 0, -7.2], color: 0x74684c });
  for (const s of [-1, 1]) { for (const z of [-0.5, 0.5]) b.box({ size: [0.05, 0.86, 0.05], at: [s * 0.36, 0, z], faces: 'xXzZ', matrix: m, color: IRON }); const F = [[s * 0.62, 0.8, 0.72], [s * 0.62, 0.8, -0.72], [0, 1.04, -0.72], [0, 1.04, 0.72]]; b.face(s > 0 ? F : [F[1], F[0], F[3], F[2]], { w: 1.4, h: 0.7, seg: [4, 2], matrix: m, doubleSide: true, color: s > 0 ? 0x9c6048 : 0x7c7c60, shade: (p) => 0.88 + 0.16 * Math.sin(p.x * 11 + p.z * 5) }); }
  b.box({ size: [0.05, 0.05, 1.5], at: [0.1, 1.04, 0], rot: [0, 0.3, 0], matrix: m, faces: 'xXzZY', color: R }); b.box({ size: [0.05, 0.05, 1.3], at: [-0.12, 1.03, 0], rot: [0, -0.35, 0], matrix: m, faces: 'xXzZY', color: IRON });
  b.box({ size: [0.34, 0.4, 0.4], at: [0.05, 0, 0.18], matrix: m, faces: 'xXzZY', color: IRON }); b.cylinder({ r: 0.17, h: 0.3, sides: 8, at: [0.05, 0.52, 0.02], rot: [PI / 2, 0, 0], caps: 'tb', matrix: m, color: R });
  const ring = (r, z, k) => { b.tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * TAU; return [Math.cos(a) * r, 0.42 + Math.sin(a) * r, z]; }), 0.028, { sides: 4, caps: false, matrix: m, color: k }); for (let i = 0; i < 3; i++) { const a = i * 1.05 + 0.3; b.tube([[Math.cos(a) * r, 0.42 + Math.sin(a) * r, z], [-Math.cos(a) * r, 0.42 - Math.sin(a) * r, z]], 0.016, { sides: 3, caps: false, matrix: m, color: k }); } }; ring(0.36, -0.62, R);
}

/** The playhouse: red boards and black corners, moss on the tiles, a blue door, and a porch the size of two children. */
export function playhouse({ b }) {
  const m = Shaper.matrix([20.2, 0, -10.8], [0, -0.82, 0]), w = 1.9, back = -1.7, face = 0.75, front = 1.55, F = 0.22, eave = 1.72, ridge = 2.42, K = 0x24201e, GREY = 0x54504c, wood = { tex: 'timber_red' };
  b.box({ size: [w, eave - F, face - back], at: [0, F, (face + back) / 2], faces: 'xX', matrix: m, ...wood });
  for (const [z, s] of [[face, 1], [back, -1]]) { const P = [[-w / 2, F, z], [w / 2, F, z], [w / 2, eave, z], [0, ridge - 0.04, z], [-w / 2, eave, z]]; b.poly(s > 0 ? P : P.reverse(), { matrix: m, ...wood }); }
  for (const x of [-1, 1]) for (const z of [back, face, front - 0.06]) b.box({ size: [0.1, eave - F + 0.06, 0.1], at: [x * (w / 2 - 0.02), F, z], faces: 'xXzZ', matrix: m, color: K });
  b.box({ size: [w + 0.06, 0.08, front - face], at: [0, F - 0.08, (front + face) / 2], faces: 'xXZY', matrix: m, color: 0x8c8478 }); for (const x of [-0.8, 0.8]) for (const z of [back + 0.15, front - 0.2]) b.box({ size: [0.24, F, 0.2], at: [x, -0.04, z], faces: 'xXzZ', matrix: m, color: 0x7c5448 });
  for (const s of [-1, 1]) {
    const run = w / 2 + 0.24, y0 = eave - 0.16, A = [[s * run, y0, front + 0.2], [s * run, y0, back - 0.2], [0, ridge, back - 0.2], [0, ridge, front + 0.2]], G = s > 0 ? A : [A[1], A[0], A[3], A[2]], len = Math.hypot(run, ridge - y0);
    b.face(G, { w: front - back + 0.4, h: len, seg: [6, 3], matrix: m, ...TILE, color: 0x7c6c54 }); b.face([G[1], G[0], G[3], G[2]].map(([x, y, z]) => [x, y - 0.07, z]), { w: 1, h: 1, matrix: m, color: K }); b.box({ size: [len, 0.15, 0.04], at: [(s * run) / 2, (y0 + ridge) / 2 - 0.12, front + 0.2], rot: [0, 0, -s * Math.atan2(ridge - y0, run)], matrix: m, color: K });
    for (let i = 0; i < 4; i++) b.box({ size: [0.025, 0.6, 0.13], at: [s * (w / 2 - 0.02), F + 0.02, face + 0.16 + i * 0.16], faces: 'xXzZ', matrix: m, color: dim(GREY, 0.8 + 0.3 * rand(i + s)) }); for (let i = 0; i < 3; i++) b.box({ size: [0.15, 0.6, 0.025], at: [s * (w / 2 - 0.13 - i * 0.17), F + 0.02, front - 0.04], faces: 'xXzZ', matrix: m, color: dim(GREY, 0.8 + 0.3 * rand(i * 3 + s)) });
    b.box({ size: [0.09, 0.05, front - face], at: [s * (w / 2 - 0.02), F + 0.62, (front + face) / 2], faces: 'xXYZ', matrix: m, color: GREY }); b.box({ size: [0.5, 0.05, 0.09], at: [s * (w / 2 - 0.27), F + 0.62, front - 0.04], faces: 'xXYzZ', matrix: m, color: GREY });
  }
  b.box({ size: [0.78, 1.4, 0.03], at: [0, F, face + 0.015], faces: 'xXYZ', matrix: m, color: K }); b.box({ size: [0.62, 1.32, 0.02], at: [0, F + 0.01, face + 0.035], faces: 'xXYZ', matrix: m, color: 0x3c94d0 }); for (let i = 1; i < 5; i++) b.quad({ size: [0.62, 0.012], at: [0, F + i * 0.27, face + 0.058], matrix: m, color: 0x2c6ca0 });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.75 * Math.sqrt(rand(i)), x = 17.55 + Math.cos(a) * r, z = -9.6 + Math.sin(a) * r * 0.8, y = 0.5 * (1 - r / 0.85), t = rand(i + 40) * TAU; b.quad({ size: [0.75, 0.05], at: [x, y, z], rot: [-0.7, t, 0.25 * (rand(i + 8) - 0.5)], doubleSide: true, color: dim(0x94603c, 0.7 + 0.5 * rand(i + 3)) }); } // twigs somebody raked together
}

/** The big red house next door, its grey roof bent once on the way up, and a smaller building by the road. */
export function neighbours({ b, box, blob }) {
  { const m = Shaper.matrix([33.4, 0, -10.4], [0, -0.644, 0]), l = 8.6, w = 5.8, wood = { tex: 'timber_red' }, P = [[w / 2 + 0.3, 2.75], [w / 2 - 0.75, 5.1], [0, 6.3]];
    b.box({ size: [l, 3, w], at: [0, 0, 0], faces: 'xXzZ', matrix: m, ...wood });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 2; i++) { const [[z0, y0], [z1, y1]] = [P[i], P[i + 1]], A = [[-l / 2 - 0.3, y0, s * z0], [l / 2 + 0.3, y0, s * z0], [l / 2 + 0.3, y1, s * z1], [-l / 2 - 0.3, y1, s * z1]]; b.face(s > 0 ? A : [A[1], A[0], A[3], A[2]], { w: l, h: Math.hypot(z1 - z0, y1 - y0), seg: [6, 2], matrix: m, tex: 'roof_corrugated', color: 0xc0b4ac }); }
      const e = [[s * l / 2, 3, w / 2], [s * l / 2, 3, -w / 2], [s * l / 2, 5.0, -w / 2 + 0.75], [s * l / 2, 6.2, 0], [s * l / 2, 5.0, w / 2 - 0.75]]; b.poly(s > 0 ? e : e.reverse(), { matrix: m, ...wood });
      const end = m.clone().multiply(Shaper.matrix([(s * l) / 2, 0, 0], [0, (s * PI) / 2, 0])); pane(b, 0, 3.5, 0.95, 1.2, 2, 3, end); for (const x of [-1.5, 1.5]) pane(b, x, 1.1, 1.0, 1.3, 2, 3, end);
    }
    for (const x of [-2.9, 2.9]) pane(b, x, 1.1, 1.0, 1.3, 2, 3, m.clone().multiply(Shaper.matrix([0, 0, w / 2]))); b.box({ size: [0.7, 1.5, 0.6], at: [0.6, 5.6, 0], matrix: m, color: 0xa4583c }); }
  for (const [x, z, r, w, h, l, roof] of [[29, -20.2, 0.5, 3, 2.3, 4.4, 0x7c7470]]) {
    const m = Shaper.matrix([x, 0, z], [0, r, 0]), up = h + w * 0.28; b.box({ size: [w, h, l], at: [0, 0, 0], faces: 'xXzZ', matrix: m, tex: 'timber_red' });
    for (const s of [-1, 1]) { b.box({ size: [w * 0.66, 0.07, l + 0.3], at: [s * w * 0.29, h + w * 0.1, 0], rot: [0, 0, -s * 0.5], matrix: m, color: roof }); const T = [[-w / 2, h, (s * l) / 2], [w / 2, h, (s * l) / 2], [0, up, (s * l) / 2]]; b.poly(s > 0 ? T : T.reverse(), { matrix: m, tex: 'timber_red' }); b.box({ size: [0.06, 0.07, 0.03], at: [0, up - 0.1, s * (l / 2 + 0.16)], matrix: m, color: WHITE }); }
  }
  blob(14.8, 1.0, -12.3, 1.7, 1.2, 0x8c9474, { cards: 9, card: 1.1 }); blob(18.6, 0.7, -13.8, 1.1, 0.8, 0xa08c74, { cards: 6, card: 0.9 });
  box(4.4, 0.06, 8.6, 18.8, 0, -20.6, 0x74604c, { rot: [0, 0.75, 0] }); // a vegetable patch
}

const FRONT = { x0: -10.05, x1: -6.7, mid: -8.35, z0: -8.32, z1: -10.0, floor: 0.32 };
/** The steps up to the front door: a grey landing, white railings, a window box, and a tiled roof on three thin posts. */
export function entrance({ b, box }) {
  const { x0, x1, mid, z0, z1, floor: F } = FRONT, w = x1 - x0, cx = (x0 + x1) / 2, G = groundY(z1), y = 2.72, back = 3.12, Z = z1 - 0.25, GREY = 0x6c6c74, BROWN = 0x4c3830;
  box(w, 0.26, z0 - z1, cx, F - 0.26, (z0 + z1) / 2, GREY, { faces: 'xXyYzZ' }); box(0.35, F - 0.26 - G + 0.1, 0.35, x0 + 0.25, G - 0.1, z1 + 0.22, GREY); box(0.35, F - 0.26 - G + 0.1, 0.35, mid - 0.1, G - 0.1, z1 + 0.22, GREY);
  const Q = [[x0 - 0.25, y, Z], [x1 + 0.25, y, Z], [x1 + 0.25, back, z0], [x0 - 0.25, back, z0]]; b.face([Q[1], Q[0], Q[3], Q[2]], { w: w + 0.5, h: 2, seg: [6, 3], tex: 'roof_tile' }); b.face(Q.map(([x, h, z]) => [x, h - 0.12, z]), { w, h: 2, seg: [6, 3], color: 0xb8b4ac, shade: (p) => 0.86 + 0.14 * Math.sign(Math.sin(p.z * 9)) });
  box(w + 0.54, 0.2, 0.05, cx, y - 0.16, Z - 0.03, WHITE); for (const x of [x0 - 0.27, x1 + 0.27]) b.face([[x, y - 0.16, Z], [x, back - 0.16, z0], [x, back + 0.02, z0], [x, y + 0.02, Z]], { w: 2, h: 0.18, doubleSide: true, color: WHITE });
  for (const x of [x0, mid, x1]) box(0.11, y - 0.1 - F, 0.11, x, F, z1 + 0.07, WHITE);
  const fence = (P, Q2, n, low = 0.1) => { // from one foot to another, with room between the boards
    const at = (t, up) => [lerp(P[0], Q2[0], t), lerp(P[1], Q2[1], t) + up, lerp(P[2], Q2[2], t)]; for (let i = 0; i < n; i++) b.face([at((i + 0.08) / n, low), at((i + 0.86) / n, low), at((i + 0.86) / n, 0.86), at((i + 0.08) / n, 0.86)], { w: 0.1, h: 0.8, doubleSide: true, color: dim(WHITE, 0.86 + 0.14 * rand(i)) });
    b.tube([at(0, 0.9), at(1, 0.9)], 0.045, { sides: 4, color: WHITE });
  };
  fence([mid, F, z1 + 0.07], [x0, F, z1 + 0.07], 11); fence([x0, F, z1 + 0.07], [x0, F, z0], 10); fence([x1, F, z1 + 0.07], [x1, F, z0], 10);
  const foot = z1 - 1.35, H = groundY(foot); for (const x of [mid, x1]) { fence([x, F, z1 + 0.02], [x, H + 0.05, foot], 9); b.box({ size: [0.09, 0.95, 0.09], at: [x, H, foot - 0.04], color: BROWN }); b.tube([[x, F - 0.06, z1], [x, H, foot]], 0.07, { sides: 4, color: BROWN }); }
  for (let i = 1; i < 6; i++) { const t = i / 6; box(x1 - mid - 0.12, 0.05, 0.27, (x1 + mid) / 2, lerp(F, H, t), lerp(z1, foot, t) - 0.05, BROWN); }
  box(1.1, 0.16, 0.18, (mid + x0) / 2 - 0.05, F + 0.72, z1 - 0.06, 0x1c1c24); for (let i = 0; i < 5; i++) b.quad({ size: [0.24, 0.2], at: [-8.75 - i * 0.24, F + 0.95, z1 - 0.06 + 0.01 * i], rot: [0, i, 0], tex: 'leaf_spray', uv: 'fit', alphaTest: 0.5, doubleSide: true, color: i % 2 ? 0xb890e0 : 0x9ca888 });
}

/** White cast iron on the gravel under the living room window: two chairs and a table. */
export function ironwork({ b }) {
  for (const [x, z, r] of [[-3.0, -9.0, -1.1], [-4.75, -9.1, 1.3]]) { const m = Shaper.matrix([x, 0, z], [0, r, 0]); b.cylinder({ r: 0.22, h: 0.04, sides: 8, at: [0, 0.42, 0], matrix: m, caps: 'tb', color: WHITE }); b.surf(6, 1, (u, v) => { const a = (u - 0.5) * 2.4; return [Math.sin(a) * 0.24, 0.46 + v * (0.18 + 0.3 * Math.cos(a * 1.1)), -0.2 * Math.cos(a) - v * 0.08]; }, { matrix: m, doubleSide: true, color: WHITE }); for (const [p, q] of [[-0.16, -0.14], [0.16, -0.14], [-0.16, 0.14], [0.16, 0.14]]) b.tube([[p, 0.42, q], [p * 1.35, 0, q * 1.35]], 0.018, { sides: 3, matrix: m, color: WHITE }); }
  b.cylinder({ r: 0.4, h: 0.04, sides: 10, at: [-3.9, 0.64, -9.05], caps: 'tb', color: WHITE }); for (let i = 0; i < 3; i++) { const a = i * 2.09; b.tube([[-3.9, 0.64, -9.05], [-3.9 + Math.sin(a) * 0.1, 0.3, -9.05 + Math.cos(a) * 0.1], [-3.9 + Math.sin(a) * 0.3, 0, -9.05 + Math.cos(a) * 0.3]], 0.02, { sides: 3, color: WHITE }); }
}

/** An apple tree so old it has lain down: somebody put a post under it, and it went on flowering. */
export function leaningTree({ b, blob }) {
  const X = -13.2, Z = -18.6, at = (s, y, t = 0) => [X - s, y, Z + t], bark = 0x7c7068, T = (P, r0, r1, sides = 6) => b.tube(P, (t) => lerp(r0, r1, t), { sides, color: bark, caps: false });
  T([at(0, -0.1), at(-0.12, 0.45), at(0.1, 0.95), at(0.6, 1.15), at(1.5, 1.22), at(2.2, 1.4)], 0.34, 0.2, 7); // up, over, and along
  T([at(2.1, 1.35), at(2.7, 1.9, 0.1), at(3.0, 2.8, 0.2), at(2.8, 3.7, 0.1)], 0.19, 0.06); T([at(1.9, 1.32), at(1.95, 2.1, -0.1), at(1.8, 3.0, -0.2), at(2.1, 3.9, -0.4)], 0.17, 0.05); T([at(0.35, 1.1), at(-0.1, 1.9, 0.2), at(-0.7, 2.7, 0.3), at(-1.5, 3.1, 0.2)], 0.16, 0.05);
  T([at(-0.4, 2.35, 0.25), at(-0.3, 3.1, 0), at(-0.6, 3.7, -0.2)], 0.09, 0.035, 5); T([at(3.0, 2.6, 0.2), at(3.8, 3.0, 0.5), at(4.5, 2.9, 0.7)], 0.09, 0.03, 5); T([at(1.85, 2.8, -0.2), at(1.1, 3.4, -0.6), at(0.6, 3.5, -1)], 0.08, 0.03, 5);
  b.box({ size: [0.11, 1.12, 0.11], at: [X - 1.6, 0, Z], color: 0x8c4838 });
  [[-1.5, 3.2, 0.3], [-0.6, 3.8, -0.2], [0.6, 3.6, -1], [2.1, 4.0, -0.4], [2.8, 3.8, 0.1], [4.4, 3.0, 0.7]].forEach(([s, y, t], i) => blob(...at(s, y, t), 0.7 + 0.15 * rand(i), 0.42, 0xb0c48c, { sides: 6, rings: 3, cards: 7, card: 0.8 }));
  for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.45 + 0.9 * Math.sqrt(rand(i)); b.quad({ size: [0.09, 0.09], at: [X + Math.sin(a) * r, 0.1, Z + Math.cos(a) * r * 0.8], rot: [-PI / 2 + 0.5, 0, i], color: 0xffffff }); } // wood anemones
}
