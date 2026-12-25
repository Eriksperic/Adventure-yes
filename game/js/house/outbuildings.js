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

/** The well: somebody painted it blue. Planks round it, and a lid in two halves. */
export function well({ b }) {
  const m = Shaper.matrix([12.6, 0, -7.3], [0, 0.72, 0]), w = 1.9, d = 1.6, h = 0.72;
  b.box({ size: [w - 0.04, h, d - 0.04], at: [0, 0, 0], faces: 'xXzZ', matrix: m, color: 0x2c4890 });
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) b.box({ size: [w / 8 - 0.03, h + 0.01, 0.04], at: [-w / 2 + (w * (i + 0.5)) / 8, 0, (s * d) / 2], faces: 'xXzZY', matrix: m, color: dim(0x5078c8, 0.85 + 0.2 * rand(i + s * 3)) });
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) b.box({ size: [0.04, h + 0.01, d / 7 - 0.03], at: [(s * w) / 2, 0, -d / 2 + (d * (i + 0.5)) / 7], faces: 'xXzZY', matrix: m, color: dim(0x5078c8, 0.85 + 0.2 * rand(i + s * 5)) });
  for (const s of [-1, 1]) { b.box({ size: [w / 2 + 0.12, 0.06, d + 0.22], at: [s * (w / 4 + 0.02), h + 0.12, 0], rot: [0, 0, -s * 0.22], matrix: m, color: s > 0 ? 0x5c88d4 : 0x5480cc }); b.box({ size: [0.07, 0.05, 0.4], at: [s * 0.55, h + 0.14, 0], rot: [0, 0, -s * 0.22], matrix: m, color: 0x282c38 }); }
}

/** The big red house next door, its grey roof bent once on the way up; its shed; and a smaller building by the road. */
export function neighbours({ b, box, blob }) {
  { const m = Shaper.matrix([33.4, 0, -10.4], [0, -0.644, 0]), l = 8.6, w = 5.8, wood = { tex: 'timber_red' }, P = [[w / 2 + 0.3, 2.75], [w / 2 - 0.75, 5.1], [0, 6.3]];
    b.box({ size: [l, 3, w], at: [0, 0, 0], faces: 'xXzZ', matrix: m, ...wood });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 2; i++) { const [[z0, y0], [z1, y1]] = [P[i], P[i + 1]], A = [[-l / 2 - 0.3, y0, s * z0], [l / 2 + 0.3, y0, s * z0], [l / 2 + 0.3, y1, s * z1], [-l / 2 - 0.3, y1, s * z1]]; b.face(s > 0 ? A : [A[1], A[0], A[3], A[2]], { w: l, h: Math.hypot(z1 - z0, y1 - y0), seg: [6, 2], matrix: m, tex: 'roof_corrugated', color: 0xc0b4ac }); }
      const e = [[s * l / 2, 3, w / 2], [s * l / 2, 3, -w / 2], [s * l / 2, 5.0, -w / 2 + 0.75], [s * l / 2, 6.2, 0], [s * l / 2, 5.0, w / 2 - 0.75]]; b.poly(s > 0 ? e : e.reverse(), { matrix: m, ...wood });
      const end = m.clone().multiply(Shaper.matrix([(s * l) / 2, 0, 0], [0, (s * PI) / 2, 0])); pane(b, 0, 3.5, 0.95, 1.2, 2, 3, end); for (const x of [-1.5, 1.5]) pane(b, x, 1.1, 1.0, 1.3, 2, 3, end);
    }
    for (const x of [-2.9, 2.9]) pane(b, x, 1.1, 1.0, 1.3, 2, 3, m.clone().multiply(Shaper.matrix([0, 0, w / 2]))); b.box({ size: [0.7, 1.5, 0.6], at: [0.6, 5.6, 0], matrix: m, color: 0xa4583c }); }
  for (const [x, z, r, w, h, l, roof] of [[20.3, -10.8, 0.72, 2.1, 2.1, 3.6, 0x74605c], [29, -20.2, 0.5, 3, 2.3, 4.4, 0x7c7470]]) {
    const m = Shaper.matrix([x, 0, z], [0, r, 0]), up = h + w * 0.28; b.box({ size: [w, h, l], at: [0, 0, 0], faces: 'xXzZ', matrix: m, tex: 'timber_red' });
    for (const s of [-1, 1]) { b.box({ size: [w * 0.66, 0.07, l + 0.3], at: [s * w * 0.29, h + w * 0.1, 0], rot: [0, 0, -s * 0.5], matrix: m, color: roof }); const T = [[-w / 2, h, (s * l) / 2], [w / 2, h, (s * l) / 2], [0, up, (s * l) / 2]]; b.poly(s > 0 ? T : T.reverse(), { matrix: m, tex: 'timber_red' }); b.box({ size: [0.06, 0.07, 0.03], at: [0, up - 0.1, s * (l / 2 + 0.16)], matrix: m, color: WHITE }); }
  }
  b.cylinder({ r: 1.1, h: 0.05, sides: 9, at: [16.6, 0, -7.2], color: 0xa89878 }); box(0.95, 0.16, 0.95, 16.6, 0, -7.2, 0x24222a, { rot: [0, 0.75, 0] }); // sand, and a dark square lid in the middle of it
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
