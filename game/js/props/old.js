// The other kitchen: furniture measured from a 3D scan of a real room, rebuilt as plain low-poly shapes.
// Where the scan had holes (under the table, behind the glass, the ceiling) this is a guess.
import { Shaper, finish, rounded, dim, lerp, rand, smooth, PI, TAU } from './shapes.js';
import { mug } from './living.js';
import { pantry_shelves } from '../ps1/art-old.js';

const PANTRY = pantry_shelves.boards;
const Y = 'cabinet_yellow', PANEL = { uvRect: [0, 0, 1, 1] }, EDGE = { uvRect: [0.03, 0.2, 0.1, 0.8] };
const WHITE = 0xe8e0cc, IRON = 0x2c2622, PINE = 'pine_orange';

/** Yellow front between x0..x1, y0..y1 on plane z. handle: 'l' | 'r' (upright, near that edge) or 'm' (lying, a drawer). low = handle at the bottom (wall cupboards). */
function front(b, x0, x1, y0, y1, z, handle, low = false) {
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2;
  b.box({ size: [w, h, 0.02], at: [cx, y0, z + 0.01], tex: Y, faces: 'xXYyZ', color: dim(0xffffff, 0.95 + rand(x0 * 9 + y0 * 5) * 0.07), ...EDGE, per: { Z: PANEL } });
  const f = z + 0.02, H = (pts) => { b.tube(pts, 0.0085, { sides: 4, color: IRON }); for (const p of [pts[0], pts[3]]) b.box({ size: [0.026, 0.026, 0.008], at: [p[0], p[1] - 0.013, f + 0.004], faces: 'xXYyZ', color: 0x6c5630 }); };
  if (handle === 'm') { const y = (y0 + y1) / 2, k = Math.min(0.058, w * 0.2); H([[cx - k, y + 0.012, f], [cx - k * 0.6, y - 0.008, f + 0.022], [cx + k * 0.6, y - 0.008, f + 0.022], [cx + k, y + 0.012, f]]); }
  else if (handle) { const x = handle === 'l' ? x0 + 0.045 : x1 - 0.045, y = low ? y0 + 0.13 : y1 - 0.13; H([[x, y - 0.062, f], [x, y - 0.035, f + 0.026], [x, y + 0.035, f + 0.026], [x, y + 0.062, f]]); }
}
const drawers = (b, x0, x1, y0, y1, n, z) => { const h = (y1 - y0) / n; for (let i = 0; i < n; i++) front(b, x0, x1, y0 + h * i + 0.006, y0 + h * (i + 1) - 0.006, z, 'm'); };
const carcass = (b, x0, x1, y0, y1, z0, z1, faces = 'xXZ', o = {}) => b.box({ size: [x1 - x0, y1 - y0, z1 - z0], at: [(x0 + x1) / 2, y0, (z0 + z1) / 2], faces, color: WHITE, seg: 0.6, ...o });
const plate = (b, at, rot, r = 0.11, color = 0xe8e4d8) => b.lathe([[r * 0.55, 0], [r, 0.014], [r * 0.95, 0.018], [r * 0.5, 0.006], [0, 0.006]], { sides: 10, at, rot, color, doubleSide: true });

/** The whole south wall: worktop with the sink, stove, tiles, hood, spice shelf and wall cupboards. 3.15 m wide, 0.6 deep. */
export function old_range(rig) {
  const b = new Shaper(rig), L = -1.575, R = 1.575, back = -0.3, zf = 0.262, y = 0.9;
  for (const [x0, x1] of [[L, 0.42], [1.08, R]]) {
    b.box({ size: [x1 - x0, 0.09, 0.5], at: [(x0 + x1) / 2, 0, -0.04], faces: 'xXZ', color: 0x4c2c18 });
    carcass(b, x0, x1, 0.09, 0.86, back, zf);
  }
  drawers(b, -1.52, -1.08, 0.6, 0.83, 3, zf); front(b, -1.52, -1.08, 0.12, 0.58, zf, 'r');
  front(b, -1.05, -0.68, 0.12, 0.7, zf, 'r'); front(b, -0.66, -0.29, 0.12, 0.7, zf, 'l');
  front(b, -0.26, 0, 0.12, 0.83, zf, 'r'); drawers(b, 0.03, 0.39, 0.12, 0.83, 6, zf);
  drawers(b, 1.12, 1.53, 0.56, 0.83, 3, zf); front(b, 1.12, 1.53, 0.12, 0.54, zf, 'l');
  b.surf(3, 5, (u, v) => [lerp(-0.12, -0.02, u) + (1 - v) * (u - 0.5) * 0.08, lerp(0.22, 0.8, v), zf + 0.03 + Math.sin(u * TAU) * 0.007], { tex: 'towel', color: 0xd8d4cc, w: 0.12, h: 0.55 }); // a towel over the handle

  // steel worktop with a sink in it, laminate on the far side of the stove
  const S = { x0: -0.98, x1: -0.42, z0: -0.16, z1: 0.18 }, steel = 0x4a474a;
  const top = (x0, x1, z0, z1, n, color, o = {}) => b.face([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], { w: x1 - x0, h: z1 - z0, seg: [n * 2, 2], color, shade: (p) => lerp(0.62, 1.05, smooth(-0.3, 0.1, p.z)) * (0.95 + 0.28 * Math.sin(p.x * 5 + p.z * 4)), ...o });
  for (const [z0, z1] of [[back, S.z0], [S.z0, S.z1], [S.z1, 0.3]]) { top(L, S.x0, z0, z1, 2, steel); top(S.x1, 0.42, z0, z1, 3, steel); }
  top(S.x0, S.x1, back, S.z0, 1, steel); top(S.x0, S.x1, S.z1, 0.3, 1, steel); top(1.08, R, back, 0.3, 1, 0xd4c8ac, { tex: 'counter' });
  for (const [x0, x1, c] of [[L, 0.42, 0x5c5856], [1.08, R, 0xb8a888]]) b.box({ size: [x1 - x0, 0.044, 0.02], at: [(x0 + x1) / 2, y - 0.042, 0.29], faces: 'xXYZy', color: c });
  for (const [x, w] of [[-0.825, 0.34], [-0.53, 0.25]]) b.basin({ at: [x, y + 0.003, 0.01], outer: [w, 0.37], inner: [w - 0.06, 0.3], innerPow: 5, sides: 12, rings: [[0.97, -0.02], [0.9, -0.17]], color: 0xa8a8a2, rim: { color: 0x8c8a86 }, bowl: { color: 0x9c9c98 } });

  // tiles
  b.quad({ size: [R - L, 0.54], at: [0, y + 0.25, back + 0.004], seg: [6, 1], tex: 'tile_green', uv: 'tile' });
  for (const s of [-1, 1]) { // the tiles turn both corners, under a strip of pine
    b.quad({ size: [0.6, 0.42], at: [s * 1.564, y + 0.21, 0], rot: [0, -s * PI / 2, 0], seg: [3, 2], tex: 'tile_green', uv: 'tile' });
    b.box({ size: [0.022, 0.1, 0.62], at: [s * 1.563, y + 0.42, 0], faces: 'xXyYZ', tex: PINE });
  }
  b.box({ size: [0.012, 0.05, 0.1], at: [-1.552, y + 0.435, 0.16], color: 0xe4dcc4 }); for (const z of [0.135, 0.185]) b.box({ size: [0.006, 0.02, 0.026], at: [-1.545, y + 0.45, z], color: 0x3c3830 });
  b.tube([[-1.545, y + 0.45, 0.2], [-1.54, y + 0.2, 0.27], [-1.54, y + 0.1, 0.25], [-1.53, y + 0.36, 0.05], [-1.5, y + 0.42, -0.06], [-1.45, y + 0.3, -0.1]], 0.006, { sides: 3, color: 0xe8e0d0 });
  b.box({ size: [0.05, 0.13, 0.12], at: [1.535, y + 0.29, 0.1], taper: 1.6, color: 0xa86430 }); b.cylinder({ r: 0.012, h: 0.012, sides: 6, at: [1.556, y + 0.47, 0.22], rot: [0, 0, PI / 2], color: 0x2c2420 }); // filter papers

  // stove
  const sx = 0.75, e = 0xf0ece0;
  b.box({ size: [0.6, 0.86, 0.56], at: [sx, 0.02, -0.02], faces: 'xXZ', color: 0xe0dccc }); b.box({ size: [0.56, 0.03, 0.5], at: [sx, 0, -0.02], faces: 'xXZ', color: 0x1c1816 });
  b.box({ size: [0.62, 0.035, 0.59], at: [sx, 0.88, -0.002], faces: 'xXYZ', color: e }); b.quad({ size: [0.54, 0.47], at: [sx, 0.92, -0.03], rot: [-PI / 2, 0, 0], color: 0x1a1a1e });
  for (const [x, z, r] of [[-0.13, 0.07, 0.085], [0.13, 0.08, 0.07], [-0.13, -0.15, 0.07], [0.13, -0.14, 0.09]]) b.lathe([[r, 0], [r - 0.008, 0.0004]], { sides: 12, at: [sx + x, 0.926, z], color: 0x5c5a5c });
  b.box({ size: [0.6, 0.1, 0.02], at: [sx, 0.77, 0.268], faces: 'xXYyZ', color: e });
  for (let i = 0; i < 6; i++) b.cylinder({ r: 0.023, rTop: 0.018, h: 0.022, sides: 7, at: [sx - 0.24 + i * 0.075 + (i > 1 ? 0.1 : 0), 0.82, 0.278], rot: [PI / 2, 0, 0], color: 0xc4c0b4 });
  b.box({ size: [0.59, 0.5, 0.02], at: [sx, 0.25, 0.268], faces: 'xXYyZ', color: e }); b.quad({ size: [0.47, 0.32], at: [sx, 0.48, 0.288], seg: [2, 3], color: 0x241c18, shade: (p, u, v) => 0.8 + v * 1.4 });
  b.tube([[sx - 0.25, 0.71, 0.276], [sx - 0.24, 0.71, 0.296], [sx + 0.24, 0.71, 0.296], [sx + 0.25, 0.71, 0.276]], 0.009, { sides: 4, color: 0xf4f0e4 });
  b.box({ size: [0.59, 0.19, 0.018], at: [sx, 0.045, 0.268], faces: 'xXYyZ', color: 0xe4e0d2 });

  // wall cupboards up to the ceiling
  const uz = 0.03, u0 = 1.42, u1 = 2.495;
  carcass(b, L, 0.41, u0, u1, back, uz, 'xXyZ'); carcass(b, 1.09, R, u0, 2.13, back, uz, 'xXyZ');
  front(b, -1.54, -1.09, u0 + 0.05, u1 - 0.02, uz, 'r', true); front(b, -1.07, -0.62, u0 + 0.05, u1 - 0.02, uz, 'l', true);
  front(b, -0.58, -0.11, u0 + 0.05, u1 - 0.02, uz, 'r', true); front(b, -0.09, 0.38, u0 + 0.05, u1 - 0.02, uz, 'l', true); front(b, 1.12, 1.54, u0 + 0.03, 2.11, uz, 'l', true);
  for (const [x0, x1] of [[L, -0.98], [-0.42, 0.41], [1.09, R]]) b.surf(Math.round((x1 - x0) * 14), 1, (u, v) => [lerp(x0, x1, u), lerp(u0 - 0.05 - 0.006 * Math.cos(u * (x1 - x0) * 44), u0 + 0.004, v), uz + 0.012], { color: 0xd8a848, w: x1 - x0, h: 0.05 }); // a wavy edge
  b.box({ size: [0.56, 0.055, 0.03], at: [-0.7, u0 - 0.05, uz - 0.004], faces: 'xXyYZ', color: 0xece6d8 }); b.cylinder({ r: 0.018, h: 0.004, sides: 8, at: [-0.6, u0 - 0.022, uz + 0.012], rot: [PI / 2, 0, 0], color: 0xc4bcac }); b.box({ size: [0.022, 0.03, 0.008], at: [-0.5, u0 - 0.037, uz + 0.014], color: 0xd8b0a0 });
  b.box({ size: [0.5, 0.012, 0.05], at: [-0.7, u0 - 0.03, -0.06], faces: 'xXyZ', color: 0xfff4dc, emissive: 0.8 }); // the strip light over the sink
  b.cylinder({ r: 0.028, h: 0.24, sides: 7, at: [0.19, u0 - 0.045, -0.02], rot: [0, 0, PI / 2], color: 0xece6da }); // paper
  // spices, in a pine box with real shelves in front of the painted jars
  b.quad({ size: [0.66, 0.63], at: [0.75, 1.815, -0.13], tex: 'spice_rack' });
  for (const s of [-1, 1]) b.box({ size: [0.02, 0.63, 0.33], at: [0.75 + s * 0.33, 1.5, -0.135], faces: 'xXZ', tex: PINE, color: 0xd8c0a8 });
  for (const f of [0.021, 0.27, 0.52, 0.77]) b.box({ size: [0.64, 0.014, 0.1], at: [0.75, 1.5 + 0.63 * f - 0.012, -0.08], faces: 'yYZ', tex: PINE });
  b.box({ size: [1.17, 0.37, 0.33], at: [0.99, 2.13, -0.135], faces: 'xyZ', tex: 'pine_boards', color: 0xf4e0c4 });
  b.lathe([[0, 0], [0.13, 0.004], [0.155, 0.045], [0.146, 0.045, 0x54301c], [0.12, 0.012, 0x5c341c], [0, 0.012, 0x744424]], { sides: 12, at: [0.77, 2.315, uz + 0.002], rot: [PI / 2, 0, 0], color: 0x84502c }); b.box({ size: [0.03, 0.05, 0.012], at: [0.77, 2.46, uz + 0.008], color: 0x5c3820 });
  // hood
  b.box({ size: [0.67, 0.075, 0.46], at: [0.75, 1.42, -0.07], faces: 'xXYyZ', color: 0xccc6b8 }); b.quad({ size: [0.67, 0.012], at: [0.75, 1.426, 0.166], color: 0x2c2826 }); b.quad({ size: [0.03, 0.02], at: [0.62, 1.458, 0.166], color: 0x34302c });
  for (const [x, c] of [[0.5, 0xe0dcd0], [0.99, 0x141212]]) b.cylinder({ r: 0.02, h: 0.012, sides: 8, at: [x, 1.458, 0.161], rot: [PI / 2, 0, 0], color: c });
  b.quad({ size: [0.3, 0.12], at: [0.75, 1.4185, -0.05], rot: [PI / 2, 0, 0], color: 0xfff0c8, emissive: 0.9 });

  // washing-up on the left, bottles in the middle, coffee on the right
  b.box({ size: [0.42, 0.012, 0.3], at: [-1.28, y, -0.08], color: 0x9ca09c }); for (const z of [-0.2, 0.05]) b.tube([[-1.48, y + 0.1, z], [-1.08, y + 0.1, z]], 0.006, { sides: 3, color: 0xc4c8c4 });
  [0, 1, 2].forEach((i) => plate(b, [-1.42 + i * 0.06, y + 0.125, -0.08], [0, 0, -PI / 2 + 0.2], 0.115, [0xe8e4d8, 0xd8dcdc, 0xe4dcc8][i])); b.lathe([[0.08, 0.012], [0.06, 0.06], [0, 0.07]], { sides: 9, at: [-1.17, y, -0.05], color: 0xb4bcbc });
  b.cylinder({ r: 0.033, h: 0.115, sides: 8, at: [-1.24, y, 0.2], color: 0x2c4484 }); // a can
  b.lathe([[0.045, 0], [0.045, 0.12], [0.04, 0.12]], { sides: 8, at: [-0.99, y, -0.23], color: 0xb0b0a8 });
  const teal = 0x208c84; b.lathe([[0.08, 0], [0.092, 0.05], [0.09, 0.12], [0.06, 0.155], [0, 0.155]], { sides: 9, at: [0.17, y, -0.12], color: teal }); b.tube([[0.11, y + 0.05, -0.1], [0.03, y + 0.11, -0.07], [-0.03, y + 0.2, -0.05]], (t) => lerp(0.02, 0.01, t), { sides: 5, color: teal }); b.tube([[0.19, y + 0.14, -0.12], [0.23, y + 0.21, -0.13], [0.3, y + 0.16, -0.14], [0.26, y + 0.05, -0.13]], 0.009, { sides: 4, color: teal });
  for (const [x, z, h, c, t] of [[-0.09, -0.21, 0.21, 0x30342c, 0xd04028], [0.02, -0.24, 0.17, 0xd0d4c8, 0xe8e4d8], [0.13, -0.25, 0.25, 0xd8d8cc, 0xb8bcb8], [0.33, -0.22, 0.24, 0x1c1e18, 0x141210]]) b.lathe([[0.03, 0], [0.032, h * 0.65], [0.012, h * 0.82, t], [0.013, h, t], [0, h, t]], { sides: 7, at: [x, y, z], color: c });
  b.box({ size: [0.05, 0.05, 0.004], at: [-0.09, y + 0.045, -0.177], color: 0xd8802c }); b.box({ size: [0.08, 0.035, 0.05], at: [-0.24, y, -0.2], color: 0x4c7cb8 }); b.box({ size: [0.17, 0.05, 0.11], at: [-0.24, y, 0.14], rot: [0, 0.3, 0], faces: 'xXYZz', color: 0x9ca4a4, per: { Y: { color: 0x7c8484 } } }); // washing-up things
  const K = 0x201e20, cx = 1.36; b.box({ size: [0.2, 0.03, 0.24], at: [cx, y, -0.1], color: K }); b.box({ size: [0.2, 0.3, 0.09], at: [cx, y + 0.03, -0.18], color: K }); b.box({ size: [0.2, 0.09, 0.22], at: [cx, y + 0.25, -0.11], faces: 'xXyYZ', color: 0x2a282a });
  b.lathe([[0.055, 0], [0.072, 0.05], [0.05, 0.12], [0.054, 0.135]], { sides: 9, at: [cx, y + 0.032, -0.05], color: 0x3a2418 }); b.lathe([[0, 0.12], [0.05, 0.12]].reverse(), { sides: 9, at: [cx, y + 0.034, -0.05], color: 0x1c1a1a }); b.quad({ size: [0.02, 0.012], at: [cx + 0.06, y + 0.018, 0.021], color: 0xff5030, emissive: 1 }); // still on
  b.lathe([[0.04, 0], [0.045, 0.13], [0.04, 0.13]], { sides: 8, at: [1.16, y, -0.2], color: 0xa8a49c }); for (const [x, h, c] of [[-0.02, 0.26, 0xb08850], [0.01, 0.29, 0xd8c020], [0.025, 0.24, 0x343034]]) b.tube([[1.16 + x * 0.5, y + 0.08, -0.2], [1.16 + x * 2, y + h, -0.215]], 0.008, { sides: 4, color: c });
  // things on hooks along the tiles
  b.surf(2, 2, (u, v) => [-0.92 + (u - 0.5) * 0.11 * (1.2 - v * 0.7), y + 0.27 + v * 0.17, back + 0.02 + u * 0.01], { color: 0xb4c038, w: 0.1, h: 0.17 });
  for (const [x, r, c] of [[-0.72, 0.03, 0xd0ccc0], [-0.56, 0.045, 0x242428], [-0.38, 0.028, 0xb8b8b0]]) { b.tube([[x, y + 0.46, back + 0.02], [x, y + 0.31, back + 0.02]], 0.005, { sides: 3, color: 0x24201e }); b.lathe([[r, 0], [r * 0.7, 0.015], [0, 0.018]], { sides: 8, at: [x, y + 0.29, back + 0.012], rot: [PI / 2, 0, 0], color: c }); }
  return finish(b.done({ ground: 0.25, name: 'old_range' }));
}

/** Base cupboard with the microwave, and a wall cupboard over it. */
export function old_cupboard(rig) {
  const b = new Shaper(rig), w = 0.7, y = 0.88;
  b.box({ size: [w - 0.02, 0.08, 0.5], at: [0, 0, -0.03], faces: 'xXZ', color: 0x4c2c18 }); carcass(b, -w / 2, w / 2, 0.08, 0.84, -0.3, 0.262);
  front(b, -0.325, -0.01, 0.68, 0.82, 0.262, 'm'); front(b, 0.01, 0.325, 0.68, 0.82, 0.262, 'm'); front(b, -0.325, -0.01, 0.11, 0.66, 0.262, 'r'); front(b, 0.01, 0.325, 0.11, 0.66, 0.262, 'l');
  b.box({ size: [w, 0.04, 0.6], at: [0, y - 0.04, 0], color: 0xd4ccbc, seg: 0.2, shade: (p) => 0.92 + 0.1 * Math.sin(p.x * 23 + p.z * 17), faces: 'xXYyZ' }); b.box({ size: [0.2, 0.02, 0.05], at: [0.16, y - 0.062, 0.285], tex: PINE, color: 0xb09070 });
  b.box({ size: [0.44, 0.24, 0.33], at: [-0.1, y + 0.01, -0.08], color: 0x2a2826 }); b.quad({ size: [0.29, 0.17], at: [-0.15, y + 0.13, 0.093], color: 0x121012 }); b.quad({ size: [0.1, 0.2], at: [0.065, y + 0.13, 0.093], color: 0x6c6862 }); b.quad({ size: [0.075, 0.03], at: [0.065, y + 0.2, 0.099], color: 0x4cc07c, emissive: 0.7 });
  for (let i = 0; i < 4; i++) b.box({ size: [0.2 - i * 0.01, 0.014, 0.26], at: [-0.08 + rand(i) * 0.02, y + 0.25 + i * 0.014, -0.08], rot: [0, rand(i + 4) * 0.2, 0], color: [0xd8d0c0, 0x8c9ca8, 0xe0d8c8, 0xb8685c][i] });
  b.box({ size: [0.12, 0.2, 0.16], at: [0.19, y, 0.0], color: 0xece8dc }); for (const yy of [0.09, 0.13]) b.box({ size: [0.03, 0.014, 0.006], at: [0.19, y + yy, 0.082], color: 0xb0a898 }); b.cylinder({ r: 0.014, h: 0.01, sides: 7, at: [0.19, y + 0.05, 0.081], rot: [PI / 2, 0, 0], color: 0xc87020 }); // toaster, on end
  for (const [x, h, c] of [[0.285, 0.28, 0x7c4420], [0.315, 0.33, 0x9c6430]]) b.box({ size: [0.02, h, 0.2], at: [x, y, -0.1], rot: [0, 0, 0.05], color: c });
  carcass(b, -w / 2, w / 2, 1.34, 2.1, -0.3, 0.05, 'xXyYZ'); b.surf(10, 1, (u, v) => [lerp(-w / 2, w / 2, u), lerp(1.295 - 0.006 * Math.cos(u * 31), 1.345, v), 0.062], { color: 0xd8a848, w, h: 0.05 }); front(b, -0.335, -0.005, 1.37, 2.08, 0.05, 'r', true); front(b, 0.005, 0.335, 1.37, 2.08, 0.05, 'l', true);
  return finish(b.done({ ground: 0.25, name: 'old_cupboard' }));
}

/** Tall white fridge with a cupboard over it. It hums. */
export function old_fridge(rig) {
  const b = new Shaper(rig), w = 0.6, c = 0xdcdcd4, M = 'metal_fridge';
  b.box({ size: [0.64, 2.495, 0.02], at: [0, 0, -0.28], faces: 'Z', color: 0x54483c });
  b.box({ size: [w, 1.72, 0.54], at: [0, 0.05, -0.02], faces: 'xXYZ', tex: M, color: 0xd8dce0, seg: 0.6 }); b.box({ size: [w - 0.04, 0.05, 0.48], at: [0, 0, -0.02], faces: 'xXZ', color: 0x1c1a18 });
  b.slab(w, 1.62, 0.015, 0.025, { at: [0, 0.07, 0.25], tex: M, color: 0xe0e4e8, seg: [2, 4], swell: 0.01 });
  b.box({ size: [w, 0.07, 0.03], at: [0, 1.7, 0.255], faces: 'xXYyZ', color: c }); b.quad({ size: [0.28, 0.028], at: [0, 1.735, 0.277], color: 0x2c2c30 }); b.quad({ size: [0.02, 0.01], at: [-0.08, 1.735, 0.283], color: 0xff4030, emissive: 1 });
  b.box({ size: [0.03, 1.6, 0.012], at: [-0.275, 0.08, 0.276], color: 0xb8bab4 });
  for (const [x, y, s, col, t] of [[-0.13, 1.54, 0.1, 0x4c4c80, 0.05], [0.0, 1.44, 0.035, 0xc49c94, 0.7], [0.14, 1.52, 0.04, 0x5c3428, -0.3], [0.1, 1.39, 0.06, 0xd8b868, -0.1], [-0.1, 1.45, 0.04, 0x34302c, 0.1]]) b.box({ size: [s, s * 0.7, 0.006], at: [x, y, 0.288], rot: [0, 0, t], color: col });
  carcass(b, -0.32, 0.32, 1.8, 2.495, -0.3, 0.262, 'xXyZ'); front(b, -0.3, 0.3, 1.83, 2.47, 0.262, 'l', true);
  return finish(b.done({ ground: 0.2, name: 'old_fridge' }));
}

/** Open shelves from floor to ceiling, full. */
export function old_pantry(rig) {
  const b = new Shaper(rig), w = 0.7, h = 2.49;
  b.quad({ size: [w - 0.06, h - 0.06], at: [0, h / 2, 0.02], seg: [1, 5], tex: 'pantry_shelves', shade: (p, u, v) => 0.75 + 0.25 * Math.sin(u * PI) });
  for (const s of [-1, 1]) b.box({ size: [0.05, h, 0.58], at: [s * (w / 2 - 0.025), 0, -0.01], faces: 'xXZ', tex: s > 0 ? 'pine_boards' : null, color: s > 0 ? 0xf0d8a0 : WHITE, seg: 0.8 });
  b.box({ size: [w - 0.1, 0.06, 0.2], at: [0, 0, 0.12], faces: 'YZ', color: 0x9c8460 }); b.box({ size: [w - 0.1, 0.05, 0.56], at: [0, h - 0.05, 0], faces: 'yZ', color: WHITE });
  for (const y of PANTRY) b.box({ size: [w - 0.1, 0.018, 0.2], at: [0, y - 0.018, 0.12], faces: 'yYZ', color: 0xe4dccc });
  const box = (x, y, z, sx, sy, sz, color, band, turn = 0) => { b.box({ size: [sx, sy, sz], at: [x, y, z], rot: [0, turn, 0], faces: 'xXYZ', color: dim(color, 0.8) }); if (band) b.box({ size: [sx * 0.8, sy * 0.3, 0.004], at: [x + Math.sin(turn) * (sz / 2 + 0.003), y + sy * 0.38, z + Math.cos(turn) * (sz / 2 + 0.003)], rot: [0, turn, 0], faces: 'Z', color: dim(band, 0.8) }); };
  const jar = (x, y, z, r, hh, color, lid) => { const L = dim(lid, 0.8); b.lathe([[r, 0], [r, hh * 0.8], [r * 0.85, hh * 0.84, L], [r * 0.85, hh, L], [0, hh, L]], { sides: 6, at: [x, y, z], color: dim(color, 0.8) }); };
  const [a, c, d, e, f, g, k] = PANTRY;
  // a plastic basket with a round tin in it, and a yellow packet
  b.box({ size: [0.26, 0.13, 0.15], at: [-0.13, a, 0.12], faces: 'xXYZ', color: 0x8498a4, per: { Y: { color: 0x3c444c } } }); for (let i = 0; i < 3; i++) b.box({ size: [0.23, 0.008, 0.004], at: [-0.13, a + 0.035 + i * 0.03, 0.198], faces: 'Z', color: 0x54646f });
  b.lathe([[0.085, 0], [0.085, 0.035], [0, 0.04]], { sides: 9, at: [-0.14, a + 0.09, 0.12], rot: [0.9, 0, 0], color: 0xd8ccb0 }); box(0.18, a, 0.12, 0.14, 0.15, 0.1, 0xd89c28, 0x6c3c18); box(0.17, a + 0.15, 0.12, 0.17, 0.05, 0.1, 0xc0b8a8);
  jar(-0.23, c, 0.12, 0.03, 0.11, 0x30282c, 0xb8342c); jar(-0.155, c, 0.14, 0.032, 0.13, 0x4c5c50, 0xc83c30); box(-0.08, c, 0.13, 0.06, 0.18, 0.05, 0x4888c0, 0xe4ecf0, 0.15); box(0.0, c, 0.13, 0.07, 0.14, 0.05, 0xa0b0c8, 0x40588c, -0.2); box(0.12, c, 0.13, 0.055, 0.2, 0.07, 0xe0b820, 0xb03820); box(0.18, c, 0.13, 0.05, 0.19, 0.07, 0xdcdccc, 0x4c8c50);
  box(-0.24, d, 0.14, 0.09, 0.16, 0.09, 0x1c1e24, 0, 0.1); b.lathe([[0, 0], [0.045, 0], [0.045, 0.11], [0, 0.112, 0xd0d0c8]], { sides: 8, at: [-0.14, d + 0.046, 0.1], rot: [PI / 2, 0, 0], color: 0x9ca0a0 }); box(-0.03, d, 0.13, 0.09, 0.13, 0.06, 0x54242c, 0xb89058, -0.15); box(0.08, d, 0.13, 0.08, 0.12, 0.06, 0x7c4c24, 0xd8b050, 0.2); box(0.19, d, 0.12, 0.09, 0.1, 0.07, 0x402420, 0xc88c34);
  jar(-0.25, e, 0.15, 0.028, 0.08, 0xe0c030, 0xe8d468); box(-0.18, e, 0.13, 0.055, 0.15, 0.06, 0x5c9854, 0xdce4cc); box(-0.105, e, 0.13, 0.075, 0.17, 0.06, 0xe0e0d4, 0x3c8048); box(-0.03, e, 0.13, 0.05, 0.16, 0.06, 0x6c4428); jar(0.04, e, 0.14, 0.03, 0.07, 0x7888a0, 0xb8c0c8); box(0.12, e, 0.13, 0.06, 0.11, 0.05, 0xdcb42c, 0x5c3c18, 0.2); box(0.2, e, 0.13, 0.06, 0.13, 0.05, 0xd8a824, 0xf0e0a0, -0.25);
  for (const y of [0, 0.06]) box(-0.18, f + y, 0.12, 0.13, 0.058, 0.08, 0x24407c, 0xc8d4dc); jar(-0.075, f, 0.14, 0.036, 0.06, 0x201c1c, 0x2c2828); jar(0.0, f, 0.13, 0.03, 0.1, 0x8c2428, 0xc8b8a0); jar(0.07, f, 0.13, 0.032, 0.11, 0x241a1c, 0x1c1c1c); jar(0.15, f, 0.13, 0.036, 0.11, 0xc88c28, 0xe0c878); box(0.21, f, 0.13, 0.1, 0.02, 0.1, 0xd4501c);
  for (let i = 0; i < 8; i++) box(-0.2 + i * 0.06, g, 0.13, 0.054, 0.125, 0.08, i % 3 ? 0x94784c : 0x846a40, 0x347870); // the same carton, eight times
  box(-0.25, k, 0.13, 0.07, 0.26, 0.12, 0xe4e4dc, 0x7c8088);
  b.box({ size: [0.09, 0.17, 0.08], at: [-0.155, k, 0.14], rot: [0, 0.2, 0.16], faces: 'xXYZ', color: 0x6cac3c }); b.box({ size: [0.1, 0.03, 0.09], at: [-0.155, k, 0.14], rot: [0, 0.2, 0], faces: 'xXYZ', color: 0xe0e4d8 }); jar(-0.075, k, 0.12, 0.04, 0.1, 0xd4d4cc, 0xe8e8e0); // an iron, stood on its end
  b.lathe([[0.062, 0, 0x1c1c1e], [0.064, 0.05, 0x1c1c1e], [0.064, 0.055], [0.056, 0.12], [0.03, 0.18], [0, 0.195]], { sides: 9, at: [0.03, k, 0.13], color: 0x8c8078 }); // a kettle like an egg
  b.lathe([[0.068, 0], [0.072, 0.14], [0.074, 0.142, 0x1c1c1c], [0.074, 0.16, 0x1c1c1c], [0.06, 0.2, 0xc8c8c0], [0, 0.205, 0xc8c8c0]], { sides: 9, at: [0.185, k, 0.12], color: 0xc4b498 });
  b.lathe([[0.045, 0], [0.045, 0.08, 0xd8541c], [0.045, 0.14, 0xe0dcd0], [0.014, 0.21, 0xd8c8a8], [0.016, 0.215, 0x5c94d0], [0.016, 0.24, 0x5c94d0], [0, 0.24, 0x5c94d0]], { sides: 7, at: [-0.14, 0.06, 0.16], color: 0xe08c20 });
  b.box({ size: [0.24, 0.1, 0.12], at: [0.07, 0.06, 0.15], faces: 'xXYZ', color: 0xc8c8c0 }); for (let i = 0; i < 4; i++) jar(-0.02 + i * 0.06, 0.1, 0.15, 0.027, 0.09, 0x283038, 0x8c9498); jar(0.24, 0.06, 0.14, 0.03, 0.25, 0x3c2c14, 0xc8a040); box(-0.24, 0.06, 0.13, 0.09, 0.16, 0.1, 0x9c3c24);
  return finish(b.done({ ground: 0.2, name: 'old_pantry' }));
}

/** Pine sideboard with a small dead television on it, and a glass-fronted cupboard on the wall above. */
export function old_sideboard(rig) {
  const b = new Shaper(rig), w = 0.9, y = 0.93, c = 0xf4e4d0;
  b.box({ size: [w - 0.03, 0.85, 0.36], at: [0, 0.05, -0.01], faces: 'xXZ', tex: PINE, color: 0xd0b8a0 }); for (const s of [-1, 1]) b.box({ size: [0.06, 0.05, 0.34], at: [s * 0.39, 0, -0.01], tex: PINE, color: 0x9c8068 });
  b.box({ size: [w, 0.03, 0.4], at: [0, y - 0.03, 0], faces: 'xXYyZ', tex: PINE, color: 0xfff0dc });
  for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.282; b.box({ size: [0.268, 0.13, 0.016], at: [x, 0.75, 0.178], faces: 'xXYyZ', tex: PINE, color: c }); b.cylinder({ r: 0.016, rTop: 0.012, h: 0.012, sides: 6, at: [x, 0.815, 0.186], rot: [PI / 2, 0, 0], color: 0xa05c20 }); }
  for (const s of [-1, 1]) { b.box({ size: [0.41, 0.63, 0.014], at: [s * 0.21, 0.09, 0.177], faces: 'xXYyZ', tex: PINE, color: c }); b.box({ size: [0.29, 0.5, 0.008], at: [s * 0.21, 0.155, 0.187], faces: 'xXYyZ', tex: PINE, color: 0xe0c8ac }); b.cylinder({ r: 0.016, rTop: 0.012, h: 0.012, sides: 6, at: [s * 0.03, 0.42, 0.184], rot: [PI / 2, 0, 0], color: 0xa05c20 }); }
  // television, off
  b.lathe([[0.12, 0], [0.11, 0.014], [0, 0.02]], { sides: 10, at: [-0.05, y, 0], color: 0x18181a }); b.box({ size: [0.07, 0.08, 0.04], at: [-0.05, y + 0.01, -0.02], color: 0x18181a }); b.box({ size: [0.47, 0.33, 0.045], at: [-0.05, y + 0.075, 0.005], color: 0x202024 });
  b.surf(3, 3, (u, v) => [-0.05 + (u - 0.5) * 0.425, y + 0.115 + v * 0.27, 0.034], { color: 0x34383c, w: 0.4, h: 0.3, shade: (p, u, v) => 0.7 + 0.5 * v * u });
  b.box({ size: [0.24, 0.07, 0.26], at: [0.31, y, -0.02], color: 0xe0dcd0, per: { Z: { color: 0x2c2c2e } } }); for (let i = 0; i < 6; i++) b.box({ size: [0.23, 0.011, 0.26], at: [0.3 + rand(i) * 0.02, y + 0.07 + i * 0.011, -0.02], rot: [0, (rand(i) - 0.5) * 0.15, 0], color: i % 2 ? 0xe8e4d8 : 0xc8ccd0 });
  b.cylinder({ r: 0.035, h: 0.09, sides: 7, at: [-0.36, y, -0.02], color: 0x4c4440 }); for (let i = 0; i < 3; i++) b.tube([[-0.36, y + 0.05, -0.02], [-0.38 + i * 0.02, y + 0.17, -0.02 + rand(i) * 0.02]], 0.005, { sides: 3, color: [0xc83c2c, 0x3c5cac, 0xd8c8a0][i] });
  for (const [x, z, w2, d2, c2, t] of [[-0.3, 0.13, 0.1, 0.07, 0xe8d45c, 0.1], [-0.36, 0.08, 0.07, 0.07, 0xe49c84, 0], [-0.2, 0.14, 0.14, 0.09, 0xe8e4d8, -0.2]]) b.box({ size: [w2, 0.006, d2], at: [x, y, z], rot: [0, t, 0], faces: 'YZxX', color: c2 });
  // hutch
  const Y0 = 1.39, H = 0.46, z = -0.08, d = 0.24;
  b.box({ size: [w - 0.02, H, 0.012], at: [0, Y0, -0.19], faces: 'Z', tex: PINE, color: 0x8c7058 });
  for (const s of [-1, 1]) b.box({ size: [0.03, H, d], at: [s * 0.425, Y0, z], faces: 'xXZ', tex: PINE, color: c });
  b.box({ size: [w, 0.025, d + 0.02], at: [0, Y0 - 0.01, z], faces: 'xXYyZ', tex: PINE, color: c }); b.box({ size: [w + 0.02, 0.03, d + 0.03], at: [0, Y0 + H, z + 0.002], faces: 'xXYyZ', tex: PINE, color: 0xfff0dc }); b.box({ size: [0.82, 0.014, 0.18], at: [0, Y0 + H * 0.5, z - 0.01], tex: PINE, faces: 'yYZ', color: c });
  for (let i = 0; i < 14; i++) b.lathe([[0.022, 0], [0.028, 0.09 + rand(i) * 0.04], [0.024, 0.09 + rand(i) * 0.04]], { sides: 5, at: [-0.36 + (i % 7) * 0.12, Y0 + (i < 7 ? 0.02 : H * 0.5 + 0.015), z - 0.01 + rand(i + 20) * 0.03], color: [0xa8aca4, 0xc0c4b8, 0x94948c][i % 3] });
  for (const s of [-1, 1]) { // glass doors
    const x = s * 0.215, fz = 0.045; for (const k of [-1, 1]) b.box({ size: [0.045, H - 0.02, 0.018], at: [x + k * 0.18, Y0 + 0.01, fz], tex: PINE, color: c }); for (const yy of [Y0 + 0.01, Y0 + H - 0.055]) b.box({ size: [0.315, 0.045, 0.016], at: [x, yy, fz], faces: 'yYZ', tex: PINE, color: c });
    b.quad({ size: [0.32, H - 0.09], at: [x, Y0 + H / 2, fz], tex: 'glass', opacity: 0.22, color: 0xe8f0f0 }); b.cylinder({ r: 0.012, h: 0.014, sides: 6, at: [s * 0.035, Y0 + H / 2, fz + 0.008], rot: [PI / 2, 0, 0], color: 0x8c4c18 });
  }
  b.surf(8, 1, (u, v) => [(u - 0.5) * 0.62, Y0 + H + 0.028 + v * 0.06 * Math.sin(u * PI) ** 0.7, 0.03], { tex: PINE, color: 0xfff0dc, w: 0.6, h: 0.06, doubleSide: true }); // curved crown
  const T = Y0 + H + 0.03; b.lathe([[0.05, 0], [0.1, 0.09], [0.094, 0.09], [0, 0.02]], { sides: 9, at: [0.29, T, z], color: 0x46504a }); b.lathe([[0.05, 0], [0.06, 0.05], [0.03, 0.1], [0.035, 0.12]], { sides: 8, at: [-0.02, T, z], color: 0xc0c4b8 }); b.lathe([[0.04, 0], [0.05, 0.06], [0.02, 0.09], [0, 0.1]], { sides: 7, at: [-0.28, T, z], color: 0x4c3424 });
  return finish(b.done({ ground: 0.25, name: 'old_sideboard' }));
}

/** Round table under a white cloth, with what is left of an evening. */
export function old_table(rig) {
  const b = new Shaper(rig), y = 0.74, R = 0.5, n = 20;
  b.surf(n * 2, 2, (u, v) => { const a = u * TAU, wave = 1 + (1 - v) * 0.05 * Math.sin(a * 9); const r = lerp(R * wave, R - 0.01, v); return [Math.sin(a) * r, lerp(y - 0.2 - 0.015 * Math.sin(a * 5), y, v), Math.cos(a) * r]; }, { color: 0xe4e4d4, w: 3, h: 0.2, shade: (p, u, v) => 0.8 + 0.1 * Math.sin(u * TAU * 9) + 0.12 * v });
  b.lathe([[R - 0.01, y], [R * 0.5, y + 0.0005], [0, y + 0.001]], { sides: n, color: 0xe0e2d2 });
  b.lathe([[0.05, 0.03], [0.04, 0.3], [0.045, 0.72]], { sides: 7, tex: PINE }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b.tube([[Math.sin(a) * 0.33, 0.0155, Math.cos(a) * 0.33], [Math.sin(a) * 0.15, 0.09, Math.cos(a) * 0.15], [0, 0.2, 0]], 0.022, { sides: 4, tex: PINE }); }
  mug(b, [-0.02, y, 0.36], 0xe4e4d8, 1);
  b.surf(6, 5, (u, v) => { const a = u * TAU, r = 0.11 * Math.cos(v * PI * 0.5) * (1 + 0.25 * Math.sin(a * 3 + v * 5)); return [-0.33 + Math.sin(a) * r * 0.8, y + 0.002 + v * 0.06 * (1 + 0.4 * Math.sin(a * 2)), 0.02 + Math.cos(a) * r * 1.3]; }, { color: 0xc8d0c8, w: 0.3, h: 0.1, shade: (p, u, v) => 0.8 + 0.35 * Math.sin(u * 19 + v * 7) }); // a plastic bag
  b.box({ size: [0.2, 0.014, 0.12], at: [-0.12, y, -0.3], rot: [0, 0.4, 0], tex: PINE, color: 0xffd8a8 }); // breadboard
  b.lathe([[0.034, 0], [0.036, 0.12, 0x2c2826], [0.02, 0.15]], { sides: 7, at: [0.07, y, -0.36], color: 0xb8a888 }); for (let i = 0; i < 4; i++) b.box({ size: [0.17, 0.026, 0.12], at: [0.22 + rand(i) * 0.012, y + i * 0.026, -0.3], rot: [0, -0.3 + rand(i + 3) * 0.08, 0], color: i % 2 ? 0xe4e0d8 : 0xf4f0e8 }); // candle, napkins
  b.lathe([[0.05, 0], [0.12, 0.05], [0.112, 0.05], [0, 0.012]], { sides: 11, at: [0.3, y, 0.16], color: 0xdcc894 }); for (let i = 0; i < 12; i++) b.box({ size: [0.05, 0.01, 0.035], at: [0.3 + (rand(i) - 0.5) * 0.14, y + 0.03 + rand(i + 9) * 0.03, 0.16 + (rand(i + 30) - 0.5) * 0.14], rot: [rand(i) - 0.5, i, 0], color: i % 2 ? 0xd8842c : 0xe0a040 });
  b.box({ size: [0.14, 0.002, 0.1], at: [0.02, y, 0.0], rot: [0, 0.5, 0], color: 0xfffdf6 }); for (const x of [0.13, 0.19]) b.lathe([[0.024, 0.004], [0.017, 0.005]], { sides: 7, at: [x, y, -0.14], color: 0x24242a, doubleSide: true }); b.tube([[0.105, y + 0.006, -0.14], [0.08, y + 0.006, -0.06]], 0.003, { sides: 3, color: 0x24242a }); b.tube([[0.215, y + 0.006, -0.14], [0.2, y + 0.006, -0.05]], 0.003, { sides: 3, color: 0x24242a }); b.tube([[-0.02, y + 0.007, 0.07], [0.1, y + 0.007, 0.03]], 0.005, { sides: 4, color: 0x24304c }); // a note not yet written
  return finish(b.done({ ground: 0.2, name: 'old_table' }));
}

/** An orange pine chair with a curved rail for a back, with a jacket over it or not. */
export function old_chair(rig, { jacket = false } = {}) {
  const b = new Shaper(rig), o = { sides: 5, tex: PINE, color: 0xffe0b8 }, y = 0.44;
  b.box({ size: [0.4, 0.03, 0.39], at: [0, y - 0.03, 0], tex: PINE, color: 0xffe0b8 }); b.box({ size: [0.36, 0.025, 0.35], at: [0, y, 0.01], tex: 'seat_cloth', taper: 0.94 });
  for (const s of [-1, 1]) {
    b.tube([[s * 0.185, 0, 0.175], [s * 0.175, y - 0.02, 0.165]], 0.018, o); b.tube([[s * 0.18, 0, -0.2], [s * 0.175, y, -0.165], [s * 0.18, 0.9, -0.215]], 0.017, o);
    b.tube([[s * 0.18, 0.2, 0.17], [s * 0.178, 0.2, -0.185]], 0.01, { ...o, sides: 4 });
  }
  const rail = (y0, h) => { for (const s of [1, -1]) b.surf(5, 1, (u, v) => { const U = (u - 0.5) * 2 * s; return [U * 0.2, y0 + v * h + 0.02 * (1 - U * U) * v, -0.2 - 0.035 * (1 - U * U) - (y0 - 0.7) * 0.06 + s * 0.009]; }, { tex: PINE, color: 0xffe0b8, w: 0.4, h }); };
  rail(0.8, 0.09); rail(0.62, 0.05);
  if (jacket) {
    const c = 0x20263a;
    for (const s of [1, -1]) b.surf(6, 5, (u, v) => { const U = (u - 0.5) * 2 * s, w = lerp(0.23, 0.19, v), hang = s > 0 ? 0.47 : 0.1; return [U * w * (1 + 0.04 * Math.sin(v * 9)), lerp(hang, 0.94, v) - 0.03 * U * U, s > 0 ? -0.1 + 0.05 * (1 - U * U) - 0.1 * v + 0.01 * Math.sin(U * 7 + v * 3) : -0.24 - 0.05 * (1 - U * U) * (1 - v * 0.6)]; }, { color: c, w: 0.4, h: 0.6, shade: (p, u, v) => 0.8 + 0.35 * v + 0.2 * Math.sin(u * 14) });
    b.quad({ size: [0.38, 0.1], at: [0, 0.915, -0.2], rot: [-PI / 2, 0, 0], color: 0x2a3048 });
    for (const s of [-1, 1]) b.tube([[s * 0.19, 0.88, -0.2], [s * 0.23, 0.62, -0.18], [s * 0.22, 0.36, -0.17]], (t) => lerp(0.04, 0.03, t), { sides: 5, color: dim(c, 1.2) });
    b.face([[-0.05, 0.56, -0.05], [0.05, 0.54, -0.05], [0.07, 0.72, -0.075], [-0.01, 0.76, -0.08]], { w: 0.1, h: 0.2, color: 0xe88c20 }); // the lining
  }
  return finish(b.done({ ground: 0.15, name: 'old_chair' }));
}

export function old_rug(rig) {
  const b = new Shaper(rig); b.quad({ size: [1.3, 0.55], at: [0, 0.006, 0], rot: [-PI / 2, 0, 0], seg: [4, 2], tex: 'rag_rug' });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.quad({ size: [0.03, 0.008], at: [s * 0.665, 0.005, -0.25 + i * 0.062], rot: [-PI / 2, 0, 0], color: 0xc8c4b8 });
  return finish(b.done({ name: 'old_rug' }));
}

/** Little step stool with somebody's parcel on it. */
export function old_stool(rig) {
  const b = new Shaper(rig), c = 0xe0b478;
  for (const s of [-1, 1]) { b.tube([[s * 0.18, 0, 0.15], [s * 0.155, 0.46, -0.07]], 0.016, { sides: 4, color: c }); b.tube([[s * 0.18, 0, -0.16], [s * 0.155, 0.46, -0.1]], 0.016, { sides: 4, color: dim(c, 0.85) }); }
  b.box({ size: [0.36, 0.022, 0.18], at: [0, 0.455, -0.08], color: c }); b.box({ size: [0.36, 0.02, 0.13], at: [0, 0.22, 0.08], color: c });
  b.box({ size: [0.33, 0.1, 0.24], at: [0, 0.477, -0.05], color: 0xe8e4da }); b.box({ size: [0.22, 0.016, 0.13], at: [0.03, 0.577, -0.04], rot: [0, 0.2, 0], color: 0x343438 }); b.box({ size: [0.13, 0.05, 0.004], at: [0.07, 0.5, 0.071], color: 0x343438 }); b.box({ size: [0.09, 0.015, 0.004], at: [-0.08, 0.53, 0.071], color: 0x2c2826 }); // a hot plate, still in its box
  return finish(b.done({ ground: 0.12, name: 'old_stool' }));
}

/** Ribbed radiator on the wall under the window. */
export function old_radiator(rig, { width = 1.3 } = {}) {
  const b = new Shaper(rig); ribs(b, width, 0.56);
  return finish(b.done({ ground: 0.2, name: 'old_radiator' }));
}
function ribs(b, width, H, c = 0xe4dac8) {
  const n = Math.round(width / 0.058);
  b.box({ size: [width - 0.02, H - 0.06, 0.03], at: [0, 0.16, -0.01], faces: 'xXYZ', color: dim(c, 0.7) });
  for (let i = 0; i < n; i++) b.extrude(rounded(0.042, H, 0.018, { base: true }), 0.09, { at: [-width / 2 + (i + 0.5) * (width / n), 0.13, 0.005], front: 0.92, color: i % 2 ? c : dim(c, 0.96) });
  for (const s of [-1, 1]) b.cylinder({ r: 0.011, h: 0.2, sides: 5, at: [s * (width / 2 - 0.04), 0, 0], color: 0xb8ac94 });
}

/** Stone sill's worth of small things: a tin, two pots, a white dish. Hangs on the window wall just under the glass. */
export function old_sill(rig) {
  const b = new Shaper(rig); b.box({ size: [1.5, 0.03, 0.15], at: [0, -0.03, 0.075], faces: 'xXYyZ', color: 0xa8a08c });
  b.extrude(rounded(0.27, 0.11, 0.045, { steps: 2 }), 0.13, { at: [-0.5, 0.056, 0.07], color: 0xb0b4b4 }); b.quad({ size: [0.09, 0.035], at: [-0.5, 0.07, 0.1365], color: 0x5c6468 }); for (const s of [-1, 1]) b.lathe([[0.035, 0], [0, 0.004]], { sides: 8, at: [-0.5 + s * 0.09, 0.055, 0.136], rot: [PI / 2, 0, 0], color: 0x74787a }); // the radio
  b.box({ size: [0.05, 0.13, 0.012], at: [0, 0.4, 0.004], color: 0x4c5c64 }); b.box({ size: [0.05, 0.05, 0.05], at: [0.56, 0, 0.08], color: 0xe8e4d8 }); b.tube([[0.56, 0.03, 0.1], [0.48, 0.006, 0.12], [0.62, 0.006, 0.13], [0.7, 0.01, 0.1]], 0.005, { sides: 3, color: 0x34302c }); // a thermometer, a plug
  b.lathe([[0.04, 0], [0.055, 0.08], [0.045, 0.08]], { sides: 8, at: [-0.14, 0, 0.075], color: 0xb42424 }); b.lathe([[0.045, 0], [0.06, 0.09], [0.05, 0.09]], { sides: 8, at: [0.3, 0, 0.075], color: 0xe8e4d8 });
  for (const [x, k, c] of [[-0.14, 10, 0x2c4c24], [0.3, 12, 0x6c8c44]]) for (let i = 0; i < k; i++) { const a = (i / k) * TAU, r = 0.055 + rand(i) * 0.012; b.face([[x, 0.07, 0.075], [x + Math.sin(a) * r * 0.5 + 0.012, 0.13, 0.075 + Math.cos(a) * r * 0.5], [x + Math.sin(a) * r, 0.2 - rand(i + 3) * 0.08, 0.075 + Math.cos(a) * r], [x + Math.sin(a) * r * 0.5 - 0.012, 0.13, 0.075 + Math.cos(a) * r * 0.5]], { w: 0.05, h: 0.1, color: dim(c, 0.8 + rand(i + 7) * 0.4), doubleSide: true }); }
  return finish(b.done({ name: 'old_sill' }));
}

/** Checked half-curtains on a rod. y = 0 is the rod. */
export function old_valance(rig) {
  const b = new Shaper(rig);
  b.tube([[-0.85, 0, 0.08], [0.85, 0, 0.08]], 0.012, { sides: 5, color: 0xc8b89c }); for (const s of [-1, 1]) { b.box({ size: [0.02, 0.03, 0.08], at: [s * 0.8, -0.015, 0.04], color: 0xa89878 }); b.lathe([[0, -0.02], [0.022, 0], [0, 0.02]], { sides: 6, at: [s * 0.86, 0, 0.08], color: 0xc8b89c }); }
  for (const [x0, x1] of [[-0.78, -0.03], [0.03, 0.78]]) {
    b.surf(20, 3, (u, v) => [lerp(x0, x1, u), lerp(-0.47 + 0.012 * Math.sin(u * 40), -0.05, v), 0.08 + Math.sin(u * TAU * 4.5) * lerp(0.032, 0.014, v)], { tex: 'gingham', w: 0.95, h: 0.42, doubleSide: true, emissive: 0.1, shade: (p, u, v) => 0.82 + 0.2 * Math.sin(u * TAU * 4.5 + 0.6) });
    for (let i = 0; i < 6; i++) { const x = lerp(x0 + 0.03, x1 - 0.03, i / 5); b.box({ size: [0.028, 0.085, 0.034], at: [x, -0.07, 0.08], faces: 'xXZz', color: 0xe8dcc8 }); }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.tube([[s * 0.86, 0.01, 0.08], [s * (0.78 - i * 0.05), 0.03 + (i % 2) * 0.03, 0.09], [s * (0.68 - i * 0.07), 0.01 + (i % 3) * 0.02, 0.1]], 0.005, { sides: 3, color: i % 2 ? 0x8c8c5c : 0xd8d0b0 }); // dried twigs
  b.lathe([[0.05, -0.56], [0.042, -0.52], [0.015, -0.5], [0, -0.5]], { sides: 8, at: [0.18, 0, 0.055], color: 0xece4d0, doubleSide: true });
  return finish(b.done({ name: 'old_valance' }));
}

export function old_poster(rig) {
  const b = new Shaper(rig), w = 0.52, h = 0.72;
  b.box({ size: [w, h, 0.018], at: [0, -h / 2, 0.009], faces: 'xXyYZ', color: 0x181614 }); b.quad({ size: [w - 0.05, h - 0.05], at: [0, 0, 0.024], color: 0xe8e0cc }); b.quad({ size: [w - 0.12, h - 0.13], at: [0, 0, 0.034], tex: 'poster_moto' });
  return finish(b.done({ name: 'old_poster' }));
}

export function old_clock(rig) {
  const b = new Shaper(rig); b.box({ size: [0.24, 0.3, 0.05], at: [0, -0.15, 0.025], faces: 'xXyYZ', color: 0x6c8848, per: { Z: { tex: 'clock_green', uv: 'fit', color: 0xffffff } } });
  return finish(b.done({ name: 'old_clock' }));
}

/** A black cat, cut out of plywood. */
export function old_cat(rig) {
  const b = new Shaper(rig), c = 0x14120f, z = 0.012, o = { color: c, doubleSide: true };
  // one long curve: ears at the top right, back bent like a bow, tail hanging
  b.poly([[0.0, 0.17, z], [0.075, 0.175, z], [0.07, 0.235, z], [0.042, 0.205, z], [0.022, 0.24, z], [0.0, 0.2, z]], o); b.lathe([[0.042, 0], [0.036, 0.01], [0, 0.011]], { sides: 9, at: [0.036, 0.165, 0.002], rot: [PI / 2, 0, 0], color: c });
  b.surf(2, 9, (u, v) => { const w = 0.028 + 0.03 * Math.sin((1 - v) ** 0.8 * PI) ** 0.8; return [0.035 - 0.035 * Math.sin(v * PI) + (u - 0.5) * 2 * w, lerp(-0.12, 0.17, v), z]; }, { ...o, w: 0.1, h: 0.2 });
  b.tube([[0.03, 0.09, z], [0.075, 0.07, z], [0.085, 0.1, z]], 0.011, { sides: 4, color: c });
  b.tube([[0.03, -0.09, z], [0.05, -0.17, z], [0.045, -0.24, z], [0.02, -0.29, z], [-0.01, -0.28, z]], (t) => lerp(0.013, 0.007, t), { sides: 4, color: c });
  return finish(b.done({ name: 'old_cat' }));
}

/** Shelf with postcards, a white towel with hearts on it, something red beside it. */
export function old_towels(rig) {
  const b = new Shaper(rig);
  b.box({ size: [0.42, 0.02, 0.12], at: [0, 0, 0.06], faces: 'xXyYZ', tex: PINE }); [0x8ca0b0, 0xd8ccb0, 0x34404c, 0xa06c50].forEach((c, i) => b.box({ size: [0.08, 0.1 - (i % 2) * 0.02, 0.006], at: [-0.14 + i * 0.095, 0.02, 0.05 + (i % 2) * 0.02], rot: [-0.12, 0, 0], color: c }));
  const cloth = (x, w, y0, z, color, k) => b.surf(8, 4, (u, v) => [x + (u - 0.5) * w * lerp(1.06, 0.94, v), lerp(y0, -0.02, v), z + Math.sin(u * k) * 0.012 * (1.3 - v)], { color, w, h: -y0, shade: (p, u, v) => 0.9 + 0.12 * Math.sin(u * k + 1) });
  cloth(-0.17, 0.15, -0.76, 0.045, 0xa81c24, 11); cloth(0.2, 0.12, -0.8, 0.04, 0x1c2030, 9); cloth(0.03, 0.32, -0.77, 0.075, 0xf0eadc, 17);
  for (const y of [-0.17, -0.73]) b.quad({ size: [0.3, 0.014], at: [0.03, y, 0.1], color: 0x2c2430 });
  for (let i = 0; i < 4; i++) { const x = -0.08 + i * 0.075, y = -0.65, z = 0.102; b.poly([[x, y - 0.035, z], [x + 0.031, y + 0.005, z], [x + 0.017, y + 0.024, z], [x, y + 0.01, z], [x - 0.017, y + 0.024, z], [x - 0.031, y + 0.005, z]], { color: 0x201c1c }); }
  return finish(b.done({ name: 'old_towels' }));
}

/** Breadboard on a nail. */
export function old_board(rig) {
  const b = new Shaper(rig); b.extrude(rounded(0.19, 0.27, 0.03, { steps: 2 }), 0.018, { at: [0, 0, 0.0095], tex: 'pine_boards', color: 0xffe8c8 }); b.quad({ size: [0.07, 0.02], at: [0, 0.105, 0.0195], color: 0x5c3418 });
  return finish(b.done({ name: 'old_board' }));
}

export function old_extinguisher(rig) {
  const b = new Shaper(rig), c = 0xb01c18;
  b.lathe([[0.07, 0], [0.075, 0.03], [0.075, 0.36], [0.05, 0.42], [0.02, 0.44], [0.02, 0.48, 0x24201e], [0, 0.48, 0x24201e]], { sides: 9, color: c }); b.box({ size: [0.03, 0.03, 0.12], at: [0, 0.47, 0.03], color: 0x24201e }); b.tube([[0.02, 0.46, 0], [0.09, 0.4, 0.01], [0.085, 0.14, 0.03]], 0.009, { sides: 4, color: 0x1c1a18 }); b.quad({ size: [0.08, 0.13], at: [0, 0.22, 0.0765], color: 0xe0d8c4 });
  return finish(b.done({ ground: 0.1, name: 'old_extinguisher' }));
}

// ---- the corridor and the cloakroom behind it

/** Pine to waist height, a rail on it, and a strip of patterned paper above. */
export function old_wainscot(rig, { width = 0.8 } = {}) {
  const b = new Shaper(rig);
  b.box({ size: [width, 1.2, 0.024], at: [0, 0.02, 0.012], faces: 'xXYZ', seg: 0.4, tex: 'pine_boards', color: 0x8c6c54 }); b.box({ size: [width, 0.03, 0.04], at: [0, 1.22, 0.02], faces: 'xXyYZ', tex: PINE, color: 0x74584c });
  b.box({ size: [width, 0.1, 0.03], at: [0, 0, 0.015], faces: 'xXYZ', tex: PINE, color: 0x74584c }); b.quad({ size: [width, 0.11], at: [0, 1.31, 0.004], seg: [2, 1], tex: 'wall_border', color: 0xa89484 });
  return finish(b.done({ name: 'old_wainscot' }));
}

/** Tall radiator with a blanket drying on it, something blue pushed down behind, and a long bag beside it. */
export function old_warm_corner(rig) {
  const b = new Shaper(rig), g = 0x4a4c46; ribs(b, 0.44, 0.96, 0x847c74);
  b.surf(6, 5, (u, v) => { const x = lerp(-0.2, 0.08, u); return [x, lerp(0.52, 1.105, v), 0.066 - 0.03 * smooth(0.93, 1, v) + 0.006 * Math.sin(u * 12)]; }, { color: g, w: 0.3, h: 0.6, shade: (p, u, v) => 0.85 + 0.15 * Math.sin(u * 12 + 1) + 0.1 * v });
  b.quad({ size: [0.28, 0.1], at: [-0.06, 1.106, -0.01], rot: [-PI / 2, 0, 0], color: g });
  b.poly([[-0.04, 1.1, -0.03], [0.24, 1.1, -0.03], [0.2, 1.17, -0.03], [0.09, 1.26, -0.03]], { color: 0x24405c, doubleSide: true });
  b.tube([[0.27, 0, 0.03], [0.275, 0.55, 0.02], [0.27, 1.02, 0]], (t) => 0.035 + 0.012 * Math.sin(t * PI), { sides: 6, color: 0x1c2440 }); b.box({ size: [0.02, 0.1, 0.01], at: [0.27, 0.5, 0.066], color: 0xc4c8d0 });
  for (const y of [0.98, 0.9]) b.lathe([[0.022, 0], [0.026, 0.05], [0, 0.056]], { sides: 7, at: [-0.255, y, 0.03], color: 0xd8d0c0 }); // the tap
  return finish(b.done({ ground: 0.15, name: 'old_warm_corner' }));
}

/** An older, darker chair than the others. */
export function old_dark_chair(rig) {
  const b = new Shaper(rig), W = 'wood_dark', y = 0.42, c = 0x9c8878;
  b.box({ size: [0.42, 0.06, 0.4], at: [0, y - 0.06, 0], tex: W, color: c }); b.box({ size: [0.36, 0.03, 0.34], at: [0, y, 0.01], taper: 0.92, color: 0x5c5850 });
  for (const s of [-1, 1]) { b.box({ size: [0.045, y, 0.045], at: [s * 0.18, 0, 0.17], tex: W, color: c }); b.box({ size: [0.045, 0.88, 0.04], at: [s * 0.18, 0, -0.18], tex: W, color: c }); b.box({ size: [0.025, 0.03, 0.32], at: [s * 0.18, 0.16, 0], tex: W, color: c }); }
  b.box({ size: [0.33, 0.24, 0.024], at: [0, 0.62, -0.18], tex: W, color: 0xb09c8c }); b.box({ size: [0.42, 0.05, 0.045], at: [0, 0.86, -0.18], tex: W, color: 0xc0ac98 }); b.box({ size: [0.33, 0.03, 0.02], at: [0, 0.16, 0.17], tex: W, color: c });
  return finish(b.done({ ground: 0.15, name: 'old_dark_chair' }));
}

/** Framed picture of any size, upright. */
export function old_frame(rig, { size = [0.2, 0.26], picture = 'portrait_empty', color = 0x4c3424, tint = 0xb8a89c } = {}) {
  const b = new Shaper(rig), [w, h] = size; b.box({ size: [w, h, 0.018], at: [0, -h / 2, 0.009], faces: 'xXyYZ', color }); b.quad({ size: [w - 0.035, h - 0.035], at: [0, 0, 0.026], tex: picture, color: tint });
  return finish(b.done({ name: 'old_frame' }));
}

/** Door with textured glass, painted shut long ago. */
export function old_glass_door(rig) {
  const b = new Shaper(rig), c = 0x9c8c78, w = 0.8, h = 2.02;
  for (const s of [-1, 1]) b.box({ size: [0.08, h + 0.08, 0.035], at: [s * (w / 2 + 0.04), 0, 0.0175], faces: 'xXYZ', color: 0xe0d6c4, seg: 0.6 }); b.box({ size: [w, 0.08, 0.035], at: [0, h, 0.0175], faces: 'yYZ', color: 0xe0d6c4 });
  for (const s of [-1, 1]) b.box({ size: [0.13, h, 0.02], at: [s * (w / 2 - 0.065), 0, 0.01], faces: 'xXZ', color: c, seg: 0.6 }); for (const [y, k] of [[0, 0.24], [0.94, 0.12], [h - 0.13, 0.13]]) b.box({ size: [w - 0.26, k, 0.02], at: [0, y, 0.01], faces: 'yYZ', color: c });
  for (const [y0, y1] of [[0.24, 0.94], [1.06, h - 0.13]]) b.surf(6, 6, (u, v) => [(u - 0.5) * (w - 0.26), lerp(y0, y1, v), 0.005], { color: 0x2c3c3c, w: 0.5, h: 0.7, emissive: 0.25, shade: (p, u, v) => 0.65 + 0.4 * rand(Math.round(u * 6) * 7 + Math.round(v * 6) * 3) });
  b.box({ size: [0.03, 0.12, 0.008], at: [0.33, 0.95, 0.024], color: 0x54483c }); b.tube([[0.33, 1.02, 0.025], [0.33, 1.02, 0.055], [0.23, 1.015, 0.055]], 0.009, { sides: 5, color: 0x74685a });
  return finish(b.done({ name: 'old_glass_door' }));
}

export function old_doormat(rig) {
  const b = new Shaper(rig); b.quad({ size: [0.95, 0.62], at: [0, 0.007, 0], rot: [-PI / 2, 0, 0], seg: [3, 2], color: 0x34383a, shade: (p) => 0.9 + 0.2 * Math.sin(p.x * 60) }); return finish(b.done({ name: 'old_doormat' }));
}

/** A soft bag left where everyone has to step over it. */
export function old_bag(rig) {
  const b = new Shaper(rig);
  b.lathe([[0.13, 0], [0.17, 0.07], [0.16, 0.15]], { sides: 10, sz: 0.75, color: 0x1c1c22 }); b.lathe([[0.165, 0.14], [0.17, 0.18], [0.12, 0.24], [0, 0.26]], { sides: 10, sz: 0.75, color: 0x9c8488 });
  b.tube([[-0.1, 0.17, 0.12], [-0.09, 0.3, 0.1], [0.02, 0.35, 0.08], [0.1, 0.28, 0.1], [0.1, 0.17, 0.12]], 0.01, { sides: 4, color: 0x24222a });
  return finish(b.done({ ground: 0.1, name: 'old_bag' }));
}

/** Pine cabinet, or a low chest with a lid. */
export function old_cabinet(rig, { size = [0.55, 0.93, 0.27], chest = false } = {}) {
  const b = new Shaper(rig), [w, h, d] = size, c = 0xa88470, f = d / 2 - 0.012;
  b.box({ size: [w - 0.03, h - 0.03, d - 0.024], at: [0, 0, 0], faces: 'xXZ', tex: PINE, color: c }); b.box({ size: [w, 0.03, d], at: [0, h - 0.03, 0], faces: 'xXYyZ', tex: PINE, color: 0xb89478 });
  if (chest) { b.box({ size: [w - 0.14, h - 0.2, 0.01], at: [0, 0.09, f + 0.005], faces: 'xXYyZ', tex: PINE, color: 0x94745c }); b.box({ size: [w - 0.1, 0.05, d - 0.1], at: [0, h, 0], color: 0x7c2028 }); b.lathe([[0.12, 0], [0.13, 0.08], [0.05, 0.16], [0, 0.16]], { sides: 8, sz: 0.8, at: [-0.08, h + 0.05, 0], color: 0x58202c }); }
  else for (const s of [-1, 1]) { b.box({ size: [w / 2 - 0.03, h - 0.12, 0.01], at: [s * w / 4, 0.05, f + 0.005], faces: 'xXYyZ', tex: PINE, color: c }); b.box({ size: [0.016, 0.016, 0.014], at: [s * 0.03, h * 0.55, f + 0.017], color: 0x8c4c18 }); }
  return finish(b.done({ ground: 0.15, name: 'old_cabinet' }));
}

/** Brass-coloured wall lamp. It is off. */
export function old_sconce(rig) {
  const b = new Shaper(rig); b.lathe([[0.04, 0], [0.035, 0.012], [0, 0.014]], { sides: 8, at: [0, 0, 0.001], rot: [PI / 2, 0, 0], color: 0x74623c }); b.tube([[0, 0, 0.012], [0, 0.03, 0.05], [0, 0.06, 0.075]], 0.007, { sides: 4, color: 0x74623c });
  b.lathe([[0.072, -0.08], [0.066, 0], [0.03, 0.06], [0, 0.065]], { sides: 9, at: [0, 0.02, 0.078], color: 0xb8a888, doubleSide: true }); return finish(b.done({ name: 'old_sconce' }));
}

/** Silver ball on a red and white cord. Somebody never took it down. */
export function old_ball(rig) {
  const b = new Shaper(rig), y = -0.38, r = 0.062, cord = [[0, 0, 0], [0.006, -0.1, 0.004], [-0.004, -0.22, 0], [0, y + r, 0]];
  cord.slice(1).forEach((p, i) => b.tube([cord[i], p], 0.004, { sides: 3, color: i % 2 ? 0xe8e0d4 : 0xb42430 }));
  b.lathe(Array.from({ length: 7 }, (_, i) => { const a = -PI / 2 + (i / 6) * PI; return [Math.cos(a) * r, y + Math.sin(a) * r]; }), { sides: 10, color: 0xb0aca0, shade: (p) => 0.65 + 0.7 * smooth(y - r, y + r, p.y) }); b.box({ size: [0.02, 0.02, 0.004], at: [0.02, y + 0.015, r - 0.008], color: 0xffffff, emissive: 0.6 });
  return finish(b.done({ name: 'old_ball' }));
}

/** So this is where the coats went: a hat shelf, a crowded rail, and a heap of boots and bags underneath. */
export function old_coats(rig) {
  const b = new Shaper(rig), w = 1.4, bk = -0.2;
  b.box({ size: [w, 0.02, 0.32], at: [0, 1.88, -0.03], faces: 'xXyYZ', color: 0xe8dcc8 }); b.tube([[-w / 2, 1.8, 0], [w / 2, 1.8, 0]], 0.011, { sides: 5, color: 0xd0b890 }); for (const s of [-1, 1]) b.box({ size: [0.02, 0.2, 0.3], at: [s * 0.69, 1.7, -0.04], color: 0xe0d4c0 });
  // on the shelf
  b.lathe([[0.15, 0], [0.14, 0.03], [0.09, 0.04], [0.085, 0.12], [0, 0.13]], { sides: 9, at: [-0.42, 1.9, -0.03], sz: 0.9, color: 0x1c1e28 }); b.lathe([[0.12, 0], [0.13, 0.06], [0.06, 0.13], [0, 0.135]], { sides: 8, at: [-0.13, 1.9, -0.03], color: 0x24242c }); b.box({ size: [0.26, 0.09, 0.2], at: [0.2, 1.9, -0.04], rot: [0, 0.2, 0], color: 0xd8d4c8, per: { Z: { color: 0x6c7c94 } } }); b.box({ size: [0.24, 0.05, 0.2], at: [0.5, 1.9, -0.04], color: 0xb8b0a4 });
  // on the rail, sideways on, the way coats hang
  [[-0.58, 0x1c2030, 0.95], [-0.47, 0x141418, 1.0], [-0.36, 0x20263a, 0.9], [-0.25, 0x18181e, 1.05], [-0.13, 0x242c40, 0.85], [-0.01, 0x1a1a20, 0.95], [0.12, 0x34302c, 0.8]].forEach(([x, c, L], i) => {
    b.tube([[x, 1.81, 0], [x, 1.76, 0]], 0.005, { sides: 3, color: 0xb0a890 }); b.box({ size: [0.014, 0.02, 0.34], at: [x, 1.735, 0], color: 0xc08848 });
    b.surf(9, 4, (u, v) => { const a = u * TAU, k = lerp(1, 0.62, smooth(0.75, 1, v)); return [x + Math.sin(a) * lerp(0.062, 0.03, v) + 0.012 * Math.sin(a * 3 + i) * (1 - v), lerp(1.74 - L, 1.745 - 0.05 * Math.abs(Math.cos(a)), v), Math.cos(a) * 0.185 * k]; }, { color: c, w: 0.6, h: L, shade: (p, u, v) => 0.85 + 0.35 * Math.sin(u * 17 + i) * (1 - v * 0.5) + 0.2 * v });
  });
  b.surf(6, 6, (u, v) => { const a = u * TAU; return [0.42 + Math.sin(a) * 0.07, lerp(0.85, 1.76, v), Math.cos(a) * 0.15 * lerp(1, 0.6, v)]; }, { color: 0xe0c820, w: 0.5, h: 0.9, emissive: 0.15, shade: (p, u, v) => 0.85 + 0.25 * Math.sin(u * 13 + v * 6) }); for (const y of [1.1, 1.35]) b.quad({ size: [0.12, 0.04], at: [0.42, y, 0.155], color: 0xe8e4d8 });
  // on the floor
  for (let i = 0; i < 9; i++) { const x = -0.58 + i * 0.14, h = 0.1 + rand(i) * 0.18, z = -0.05 + (rand(i + 5) - 0.5) * 0.12, c = [0x1c1a1c, 0x34281c, 0x20242c, 0x2c2c2c, 0x4c3828][i % 5]; b.box({ size: [0.09, h, 0.1], at: [x, 0, z - 0.04], color: c, taper: 0.9 }); b.box({ size: [0.09, 0.07, 0.2], at: [x, 0, z + 0.04], color: dim(c, 1.15), taper: 0.85 }); }
  b.lathe([[0.17, 0], [0.2, 0.2], [0.12, 0.4], [0, 0.44]], { sides: 9, sz: 0.75, at: [-0.38, 0.12, -0.02], color: 0x20202a }); b.lathe([[0.15, 0], [0.17, 0.14], [0.08, 0.3], [0, 0.32]], { sides: 9, sz: 0.8, at: [-0.02, 0.14, -0.03], color: 0x2c3450 }); b.lathe([[0.13, 0], [0.15, 0.15], [0.09, 0.28], [0, 0.3]], { sides: 8, at: [0.42, 0.13, -0.02], color: 0xc4c0b8 });
  return finish(b.done({ ground: 0.2, name: 'old_coats' }));
}

/** Wall calendar with a green edge. The page has squares and no numbers. */
export function old_calendar(rig) {
  const b = new Shaper(rig), G = 0x74883c;
  b.box({ size: [0.28, 0.27, 0.008], at: [0, 0, 0.004], faces: 'xXyYZ', color: G }); b.quad({ size: [0.24, 0.19], at: [0, 0.15, 0.014], tex: 'photo_blank_3' }); b.quad({ size: [0.07, 0.06], at: [0.115, 0.245, 0.018], color: 0x4c8cc8 });
  b.box({ size: [0.28, 0.27, 0.006], at: [0, -0.27, 0.005], faces: 'xXyYZ', color: G }); b.quad({ size: [0.25, 0.2], at: [0, -0.145, 0.014], color: 0xece6d6 });
  for (let i = 0; i < 6; i++) b.quad({ size: [0.24, 0.004], at: [0, -0.06 - i * 0.033, 0.018], color: 0xa8a494 }); for (let i = 1; i < 7; i++) b.quad({ size: [0.004, 0.17], at: [-0.12 + i * 0.034, -0.143, 0.018], color: 0xb8b4a4 });
  b.quad({ size: [0.11, 0.16], at: [0.13, -0.09, 0.022], rot: [0, 0, 0.05], color: 0xc4cc9c });
  return finish(b.done({ name: 'old_calendar' }));
}
