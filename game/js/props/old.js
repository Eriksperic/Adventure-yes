// The other kitchen: furniture measured from a 3D scan of a real room, rebuilt as plain low-poly shapes.
// Where the scan had holes (under the table, behind the glass, the ceiling) this is a guess.
import { Shaper, finish, rounded, dim, lerp, rand, smooth, PI, TAU } from './shapes.js';
import { chair } from './kitchen.js';
import { mug } from './living.js';

const Y = 'cabinet_yellow', PANEL = { uvRect: [0, 0, 1, 1] }, EDGE = { uvRect: [0.03, 0.2, 0.1, 0.8] };
const WHITE = 0xe8e0cc, IRON = 0x2c2622, PINE = 'pine_orange';

/** Yellow front between x0..x1, y0..y1 on plane z. handle: 'l' | 'r' (upright, near that edge) or 'm' (lying, a drawer). low = handle at the bottom (wall cupboards). */
function front(b, x0, x1, y0, y1, z, handle, low = false) {
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2;
  b.box({ size: [w, h, 0.02], at: [cx, y0, z + 0.01], tex: Y, faces: 'xXYyZ', color: dim(0xffffff, 0.95 + rand(x0 * 9 + y0 * 5) * 0.07), ...EDGE, per: { Z: PANEL } });
  const f = z + 0.02, H = (pts) => b.tube(pts, 0.007, { sides: 4, color: IRON });
  if (handle === 'm') { const y = (y0 + y1) / 2, k = Math.min(0.05, w * 0.2); H([[cx - k, y + 0.012, f], [cx - k * 0.6, y - 0.008, f + 0.022], [cx + k * 0.6, y - 0.008, f + 0.022], [cx + k, y + 0.012, f]]); }
  else if (handle) { const x = handle === 'l' ? x0 + 0.045 : x1 - 0.045, y = low ? y0 + 0.13 : y1 - 0.13; H([[x, y - 0.05, f], [x, y - 0.03, f + 0.022], [x, y + 0.03, f + 0.022], [x, y + 0.05, f]]); }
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
  const S = { x0: -0.92, x1: -0.4, z0: -0.16, z1: 0.18 }, steel = 0x6c6a68;
  const top = (x0, x1, z0, z1, n, color, o = {}) => b.face([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], { w: x1 - x0, h: z1 - z0, seg: [n, 1], color, shade: (p) => lerp(0.62, 1.05, smooth(-0.3, 0.1, p.z)) * (0.92 + 0.12 * Math.sin(p.x * 7)), ...o });
  for (const [z0, z1] of [[back, S.z0], [S.z0, S.z1], [S.z1, 0.3]]) { top(L, S.x0, z0, z1, 2, steel); top(S.x1, 0.42, z0, z1, 3, steel); }
  top(S.x0, S.x1, back, S.z0, 1, steel); top(S.x0, S.x1, S.z1, 0.3, 1, steel); top(1.08, R, back, 0.3, 1, 0xd4c8ac, { tex: 'counter' });
  for (const [x0, x1, c] of [[L, 0.42, 0x8c8a86], [1.08, R, 0xb8a888]]) b.box({ size: [x1 - x0, 0.04, 0.015], at: [(x0 + x1) / 2, y - 0.04, 0.2925], faces: 'xXZy', color: c });
  b.basin({ at: [(S.x0 + S.x1) / 2, y + 0.003, 0.01], outer: [0.55, 0.37], inner: [0.45, 0.28], innerPow: 5, sides: 14, rings: [[0.97, -0.02], [0.9, -0.17]], color: 0xa8a8a2, rim: { color: 0xc4c2ba }, bowl: { color: 0x8c8e8a } });

  // tiles
  b.quad({ size: [R - L, 0.54], at: [0, y + 0.25, back + 0.004], seg: [6, 1], tex: 'tile_green', uv: 'tile' });

  // stove
  const sx = 0.75, e = 0xf0ece0;
  b.box({ size: [0.6, 0.86, 0.56], at: [sx, 0.02, -0.02], faces: 'xXZ', color: 0xe0dccc }); b.box({ size: [0.56, 0.03, 0.5], at: [sx, 0, -0.02], faces: 'xXZ', color: 0x1c1816 });
  b.box({ size: [0.62, 0.035, 0.59], at: [sx, 0.88, -0.002], faces: 'xXYZ', color: e }); b.quad({ size: [0.54, 0.47], at: [sx, 0.92, -0.03], rot: [-PI / 2, 0, 0], color: 0x1a1a1e });
  for (const [x, z, r] of [[-0.13, 0.07, 0.085], [0.13, 0.08, 0.07], [-0.13, -0.15, 0.07], [0.13, -0.14, 0.09]]) b.lathe([[r, 0], [r - 0.008, 0.0004]], { sides: 12, at: [sx + x, 0.926, z], color: 0x5c5a5c });
  b.box({ size: [0.6, 0.1, 0.02], at: [sx, 0.77, 0.268], faces: 'xXYyZ', color: e });
  for (let i = 0; i < 6; i++) b.cylinder({ r: 0.018, rTop: 0.014, h: 0.018, sides: 6, at: [sx - 0.22 + i * 0.088, 0.82, 0.278], rot: [PI / 2, 0, 0], color: 0xd4d0c4 });
  b.box({ size: [0.59, 0.5, 0.02], at: [sx, 0.25, 0.268], faces: 'xXYyZ', color: e }); b.quad({ size: [0.47, 0.32], at: [sx, 0.48, 0.288], seg: [2, 3], color: 0x241c18, shade: (p, u, v) => 0.8 + v * 1.4 });
  b.tube([[sx - 0.25, 0.71, 0.276], [sx - 0.24, 0.71, 0.296], [sx + 0.24, 0.71, 0.296], [sx + 0.25, 0.71, 0.276]], 0.009, { sides: 4, color: 0xf4f0e4 });
  b.box({ size: [0.59, 0.19, 0.018], at: [sx, 0.045, 0.268], faces: 'xXYyZ', color: 0xe4e0d2 });

  // wall cupboards up to the ceiling
  const uz = 0.03, u0 = 1.42, u1 = 2.495;
  carcass(b, L, 0.41, u0, u1, back, uz, 'xXyZ'); carcass(b, 1.09, R, u0, 2.13, back, uz, 'xXyZ');
  front(b, -1.54, -1.09, u0 + 0.05, u1 - 0.02, uz, 'r', true); front(b, -1.07, -0.62, u0 + 0.05, u1 - 0.02, uz, 'l', true);
  front(b, -0.58, -0.11, u0 + 0.05, u1 - 0.02, uz, 'r', true); front(b, -0.09, 0.38, u0 + 0.05, u1 - 0.02, uz, 'l', true); front(b, 1.12, 1.54, u0 + 0.03, 2.11, uz, 'l', true);
  b.box({ size: [0.5, 0.03, 0.06], at: [-0.75, u0 - 0.028, -0.05], faces: 'xXyZ', color: 0xfff4dc, emissive: 0.8 }); // the strip light over the sink
  // spices, in a pine box with real shelves in front of the painted jars
  b.quad({ size: [0.66, 0.63], at: [0.75, 1.815, -0.13], tex: 'spice_rack' });
  for (const s of [-1, 1]) b.box({ size: [0.02, 0.63, 0.33], at: [0.75 + s * 0.33, 1.5, -0.135], faces: 'xXZ', tex: PINE, color: 0xd8c0a8 });
  for (const f of [0.021, 0.27, 0.52, 0.77]) b.box({ size: [0.64, 0.014, 0.1], at: [0.75, 1.5 + 0.63 * f - 0.012, -0.08], faces: 'yYZ', tex: PINE });
  b.box({ size: [1.17, 0.37, 0.33], at: [0.99, 2.13, -0.135], faces: 'xyZ', tex: 'pine_boards', color: 0xe8c8a0 });
  b.lathe([[0, 0], [0.13, 0.004], [0.15, 0.03], [0.142, 0.03], [0.125, 0.012], [0, 0.012]], { sides: 12, at: [0.73, 2.32, uz + 0.002], rot: [PI / 2, 0, 0], color: 0x7c4826 }); b.box({ size: [0.03, 0.05, 0.012], at: [0.73, 2.46, uz + 0.008], color: 0x5c3820 });
  // hood
  b.box({ size: [0.67, 0.075, 0.46], at: [0.75, 1.42, -0.07], faces: 'xXYyZ', color: 0xb4b0a6 }); b.quad({ size: [0.6, 0.03], at: [0.75, 1.458, 0.162], color: 0x4c4844 });
  for (const [x, c] of [[0.5, 0xe0dcd0], [0.99, 0x141212]]) b.cylinder({ r: 0.02, h: 0.012, sides: 8, at: [x, 1.458, 0.161], rot: [PI / 2, 0, 0], color: c });
  b.quad({ size: [0.3, 0.12], at: [0.75, 1.4185, -0.05], rot: [PI / 2, 0, 0], color: 0xfff0c8, emissive: 0.9 });

  // washing-up on the left, bottles in the middle, coffee on the right
  b.box({ size: [0.42, 0.012, 0.3], at: [-1.28, y, -0.08], color: 0x9ca09c }); for (const z of [-0.2, 0.05]) b.tube([[-1.48, y + 0.1, z], [-1.08, y + 0.1, z]], 0.006, { sides: 3, color: 0xc4c8c4 });
  [0, 1, 2].forEach((i) => plate(b, [-1.42 + i * 0.06, y + 0.125, -0.08], [0, 0, -PI / 2 + 0.2], 0.115, [0xe8e4d8, 0xd8dcdc, 0xe4dcc8][i])); b.lathe([[0.08, 0.012], [0.06, 0.06], [0, 0.07]], { sides: 9, at: [-1.17, y, -0.05], color: 0xb4bcbc });
  b.cylinder({ r: 0.033, h: 0.115, sides: 8, at: [-1.24, y, 0.2], color: 0x2c4484 }); // a can
  b.lathe([[0.045, 0], [0.045, 0.12], [0.04, 0.12]], { sides: 8, at: [-0.99, y, -0.23], color: 0xb0b0a8 });
  const teal = 0x2c8c84; b.lathe([[0.07, 0], [0.075, 0.1], [0.05, 0.13], [0, 0.13]], { sides: 9, at: [0.17, y, -0.12], color: teal }); b.tube([[0.11, y + 0.05, -0.1], [0.03, y + 0.11, -0.07], [-0.03, y + 0.2, -0.05]], (t) => lerp(0.02, 0.01, t), { sides: 5, color: teal }); b.tube([[0.17, y + 0.12, -0.12], [0.2, y + 0.2, -0.13], [0.26, y + 0.16, -0.14], [0.24, y + 0.05, -0.13]], 0.009, { sides: 4, color: teal });
  for (const [x, z, h, c, t] of [[-0.05, -0.22, 0.2, 0xc05028, 0xe8e0d0], [0.03, -0.24, 0.17, 0xd0d4c8, 0x3c6cac], [0.3, -0.22, 0.24, 0x28301c, 0x1c1814]]) b.lathe([[0.03, 0], [0.032, h * 0.65], [0.012, h * 0.82, t], [0.013, h, t], [0, h, t]], { sides: 7, at: [x, y, z], color: c });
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
  b.box({ size: [w, 0.04, 0.6], at: [0, y - 0.04, 0], tex: 'counter', color: 0xe0d8c0, faces: 'xXYyZ' });
  b.box({ size: [0.44, 0.24, 0.33], at: [-0.1, y + 0.01, -0.08], color: 0x2a2826 }); b.quad({ size: [0.29, 0.17], at: [-0.15, y + 0.13, 0.093], color: 0x121012 }); b.quad({ size: [0.1, 0.2], at: [0.065, y + 0.13, 0.093], color: 0x6c6862 }); b.quad({ size: [0.075, 0.03], at: [0.065, y + 0.2, 0.099], color: 0x4cc07c, emissive: 0.7 });
  for (let i = 0; i < 4; i++) b.box({ size: [0.2 - i * 0.01, 0.014, 0.26], at: [-0.08 + rand(i) * 0.02, y + 0.25 + i * 0.014, -0.08], rot: [0, rand(i + 4) * 0.2, 0], color: [0xd8d0c0, 0x8c9ca8, 0xe0d8c8, 0xb8685c][i] });
  b.box({ size: [0.11, 0.17, 0.12], at: [0.2, y, -0.02], color: 0xe4e0d4 }); b.cylinder({ r: 0.014, h: 0.01, sides: 7, at: [0.2, y + 0.06, 0.041], rot: [PI / 2, 0, 0], color: 0xc87020 }); // toaster, on end
  for (const [x, h, c] of [[0.285, 0.28, 0x7c4420], [0.315, 0.33, 0x9c6430]]) b.box({ size: [0.02, h, 0.2], at: [x, y, -0.1], rot: [0, 0, 0.05], color: c });
  carcass(b, -w / 2, w / 2, 1.34, 2.1, -0.3, 0.05, 'xXyYZ'); front(b, -0.335, -0.005, 1.37, 2.08, 0.05, 'r', true); front(b, 0.005, 0.335, 1.37, 2.08, 0.05, 'l', true);
  return finish(b.done({ ground: 0.25, name: 'old_cupboard' }));
}

/** Tall white fridge with a cupboard over it. It hums. */
export function old_fridge(rig) {
  const b = new Shaper(rig), w = 0.6, c = 0xdcdcd4, M = 'metal_fridge';
  b.box({ size: [0.64, 2.495, 0.02], at: [0, 0, -0.28], faces: 'Z', color: 0x54483c });
  b.box({ size: [w, 1.72, 0.54], at: [0, 0.05, -0.02], faces: 'xXYZ', tex: M, color: 0xd8dce0, seg: 0.6 }); b.box({ size: [w - 0.04, 0.05, 0.48], at: [0, 0, -0.02], faces: 'xXZ', color: 0x1c1a18 });
  b.slab(w, 1.62, 0.015, 0.025, { at: [0, 0.07, 0.25], tex: M, color: 0xe0e4e8, seg: [2, 4], swell: 0.01 });
  b.box({ size: [w, 0.07, 0.03], at: [0, 1.7, 0.255], faces: 'xXYyZ', color: c }); b.quad({ size: [0.28, 0.028], at: [0, 1.735, 0.277], color: 0x2c2c30 }); b.quad({ size: [0.02, 0.01], at: [-0.08, 1.735, 0.283], color: 0x60ff70, emissive: 1 });
  b.box({ size: [0.022, 0.4, 0.02], at: [0.26, 0.95, 0.283], color: 0xc4c4bc });
  for (const [x, y, s, col, t] of [[-0.12, 1.5, 0.09, 0x34508c, 0.05], [0.04, 1.47, 0.03, 0xc8a0a0, 0], [0.13, 1.45, 0.05, 0xd8c078, -0.1], [-0.02, 1.4, 0.035, 0xb03428, 0.2]]) b.box({ size: [s, s * 0.7, 0.006], at: [x, y, 0.288], rot: [0, 0, t], color: col });
  carcass(b, -0.32, 0.32, 1.8, 2.495, -0.3, 0.262, 'xXyZ'); front(b, -0.3, 0.3, 1.83, 2.47, 0.262, 'l', true);
  return finish(b.done({ ground: 0.2, name: 'old_fridge' }));
}

/** Open shelves from floor to ceiling, full. */
export function old_pantry(rig) {
  const b = new Shaper(rig), w = 0.7, h = 2.49;
  b.quad({ size: [w - 0.06, h - 0.06], at: [0, h / 2, 0.02], seg: [1, 5], tex: 'pantry_shelves', shade: (p, u, v) => 0.75 + 0.25 * Math.sin(u * PI) });
  for (const s of [-1, 1]) b.box({ size: [0.05, h, 0.58], at: [s * (w / 2 - 0.025), 0, -0.01], faces: 'xXZ', tex: s > 0 ? 'pine_boards' : null, color: s > 0 ? 0xf0d8a0 : WHITE, seg: 0.8 });
  b.box({ size: [w - 0.1, 0.06, 0.2], at: [0, 0, 0.12], faces: 'YZ', color: 0x9c8460 }); b.box({ size: [w - 0.1, 0.05, 0.56], at: [0, h - 0.05, 0], faces: 'yZ', color: WHITE });
  for (const y of [18, 34, 50, 66, 82, 98, 114]) b.box({ size: [w - 0.1, 0.018, 0.2], at: [0, 0.03 + (h - 0.06) * (1 - y / 128) - 0.018, 0.12], faces: 'yYZ', color: 0xe4dccc });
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
  b.box({ size: [0.2, 0.025, 0.2], at: [-0.03, y, 0], color: 0x18181a }); b.box({ size: [0.4, 0.32, 0.12], at: [-0.03, y + 0.03, 0.03], color: 0x222226, taper: 0.97 }); b.box({ size: [0.28, 0.24, 0.16], at: [-0.03, y + 0.06, -0.1], color: 0x1a1a1c });
  b.surf(3, 3, (u, v) => [-0.03 + (u - 0.5) * 0.34, y + 0.065 + v * 0.25, 0.09 + 0.01 * Math.sin(u * PI) * Math.sin(v * PI)], { tex: 'screen_off', uv: 'fit' });
  b.box({ size: [0.24, 0.08, 0.28], at: [0.31, y, -0.02], color: 0xb0aca0 }); for (let i = 0; i < 4; i++) b.box({ size: [0.21, 0.01, 0.26], at: [0.31, y + 0.08 + i * 0.01, -0.02], rot: [0, (rand(i) - 0.5) * 0.15, 0], color: i % 2 ? 0xe8e4d8 : 0xc8ccd0 });
  b.cylinder({ r: 0.035, h: 0.09, sides: 7, at: [-0.36, y, -0.02], color: 0x4c4440 }); for (let i = 0; i < 3; i++) b.tube([[-0.36, y + 0.05, -0.02], [-0.38 + i * 0.02, y + 0.17, -0.02 + rand(i) * 0.02]], 0.005, { sides: 3, color: [0xc83c2c, 0x3c5cac, 0xd8c8a0][i] });
  // hutch
  const Y0 = 1.39, H = 0.46, z = -0.08, d = 0.24;
  b.box({ size: [w - 0.02, H, 0.012], at: [0, Y0, -0.19], faces: 'Z', tex: PINE, color: 0x8c7058 });
  for (const s of [-1, 1]) b.box({ size: [0.03, H, d], at: [s * 0.425, Y0, z], faces: 'xXZ', tex: PINE, color: c });
  b.box({ size: [w, 0.025, d + 0.02], at: [0, Y0 - 0.01, z], faces: 'xXYyZ', tex: PINE, color: c }); b.box({ size: [w + 0.02, 0.03, d + 0.03], at: [0, Y0 + H, z + 0.002], faces: 'xXYyZ', tex: PINE, color: 0xfff0dc }); b.box({ size: [0.82, 0.014, 0.18], at: [0, Y0 + H * 0.5, z - 0.01], tex: PINE, faces: 'yYZ', color: c });
  for (let i = 0; i < 14; i++) b.lathe([[0.022, 0], [0.028, 0.09 + rand(i) * 0.04], [0.024, 0.09 + rand(i) * 0.04]], { sides: 5, at: [-0.36 + (i % 7) * 0.12, Y0 + (i < 7 ? 0.02 : H * 0.5 + 0.015), z - 0.01 + rand(i + 20) * 0.03], color: [0xb8c8c8, 0xd0d8d4, 0xa8b8bc][i % 3] });
  for (const s of [-1, 1]) { // glass doors
    const x = s * 0.215, fz = 0.045; for (const k of [-1, 1]) b.box({ size: [0.045, H - 0.02, 0.018], at: [x + k * 0.18, Y0 + 0.01, fz], tex: PINE, color: c }); for (const yy of [Y0 + 0.01, Y0 + H - 0.055]) b.box({ size: [0.315, 0.045, 0.016], at: [x, yy, fz], faces: 'yYZ', tex: PINE, color: c });
    b.quad({ size: [0.32, H - 0.09], at: [x, Y0 + H / 2, fz], tex: 'glass', opacity: 0.22, color: 0xe8f0f0 }); b.cylinder({ r: 0.012, h: 0.014, sides: 6, at: [s * 0.035, Y0 + H / 2, fz + 0.008], rot: [PI / 2, 0, 0], color: 0x8c4c18 });
  }
  const T = Y0 + H + 0.03; b.lathe([[0.04, 0], [0.09, 0.07], [0.085, 0.07], [0, 0.02]], { sides: 9, at: [0.28, T, z], color: 0x3c4440 }); b.lathe([[0.05, 0], [0.06, 0.05], [0.03, 0.1], [0.035, 0.12]], { sides: 8, at: [-0.02, T, z], color: 0xc0c4b8 }); b.lathe([[0.04, 0], [0.05, 0.06], [0.02, 0.09], [0, 0.1]], { sides: 7, at: [-0.28, T, z], color: 0x4c3424 });
  return finish(b.done({ ground: 0.25, name: 'old_sideboard' }));
}

/** Round table under a white cloth, with what is left of an evening. */
export function old_table(rig) {
  const b = new Shaper(rig), y = 0.74, R = 0.5, n = 20;
  b.surf(n * 2, 2, (u, v) => { const a = u * TAU, wave = 1 + (1 - v) * 0.05 * Math.sin(a * 9); const r = lerp(R * wave, R - 0.01, v); return [Math.sin(a) * r, lerp(y - 0.2 - 0.015 * Math.sin(a * 5), y, v), Math.cos(a) * r]; }, { color: 0xe4e4d4, w: 3, h: 0.2, shade: (p, u, v) => 0.8 + 0.1 * Math.sin(u * TAU * 9) + 0.12 * v });
  b.lathe([[R - 0.01, y], [R * 0.5, y + 0.0005], [0, y + 0.001]], { sides: n, color: 0xeeeee0 });
  b.lathe([[0.05, 0.03], [0.04, 0.3], [0.045, 0.72]], { sides: 7, tex: PINE }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b.tube([[Math.sin(a) * 0.33, 0.0155, Math.cos(a) * 0.33], [Math.sin(a) * 0.15, 0.09, Math.cos(a) * 0.15], [0, 0.2, 0]], 0.022, { sides: 4, tex: PINE }); }
  mug(b, [-0.2, y, 0.1], 0xd8d0bc, 1); mug(b, [0.16, y, -0.22], 0x7c3c30, 4);
  b.box({ size: [0.2, 0.014, 0.12], at: [-0.12, y, -0.3], rot: [0, 0.4, 0], tex: PINE, color: 0xffd8a8 }); // breadboard
  b.lathe([[0.034, 0], [0.036, 0.12, 0x2c2826], [0.02, 0.15]], { sides: 7, at: [0.07, y, -0.36], color: 0xb8a888 }); b.box({ size: [0.13, 0.08, 0.09], at: [0.26, y, -0.3], rot: [0, -0.3, 0], color: 0xf0ece0 }); // candle, napkins
  plate(b, [0.2, y, 0.24], [0, 0, 0], 0.12, 0xe0c890); for (let i = 0; i < 9; i++) b.box({ size: [0.05, 0.012, 0.03], at: [0.2 + (rand(i) - 0.5) * 0.12, y + 0.012 + rand(i + 9) * 0.016, 0.24 + (rand(i + 30) - 0.5) * 0.12], rot: [rand(i) - 0.5, i, 0], color: i % 2 ? 0xd8842c : 0xe0a040 });
  b.box({ size: [0.14, 0.002, 0.1], at: [0.02, y, 0.0], rot: [0, 0.5, 0], color: 0xfaf8f0 }); b.tube([[-0.02, y + 0.007, 0.07], [0.1, y + 0.007, 0.03]], 0.005, { sides: 4, color: 0x24304c }); // a note not yet written
  return finish(b.done({ ground: 0.2, name: 'old_table' }));
}

/** A kitchen chair, with a jacket over its back or not. */
export function old_chair(rig, { jacket = false } = {}) {
  const g = chair(rig); if (!jacket) return g;
  const b = new Shaper(rig), c = 0x1c2030;
  for (const s of [1, -1]) b.surf(6, 5, (u, v) => { const U = (u - 0.5) * 2 * s, w = lerp(0.2, 0.17, v), hang = s > 0 ? 0.42 : 0.08; return [U * w * (1 + 0.04 * Math.sin(v * 9)), lerp(hang, 0.92, v) - 0.02 * U * U, (s > 0 ? -0.12 + 0.06 * (1 - U * U) : -0.205 - 0.055 * (1 - U * U) * (1 - v * 0.6)) - 0.06 * v * (s > 0 ? 1 : 0) + 0.01 * Math.sin(U * 7 + v * 3) * (s > 0 ? 1 : 0.6)]; }, { color: c, w: 0.4, h: 0.6, shade: (p, u, v) => 0.8 + 0.35 * v + 0.2 * Math.sin(u * 14) });
  b.quad({ size: [0.34, 0.05], at: [0, 0.915, -0.2], rot: [-PI / 2, 0, 0], color: 0x262c40 });
  for (const s of [-1, 1]) b.tube([[s * 0.17, 0.86, -0.19], [s * 0.2, 0.62, -0.17], [s * 0.2, 0.36, -0.16]], (t) => lerp(0.035, 0.028, t), { sides: 5, color: dim(c, 1.2) });
  b.quad({ size: [0.08, 0.05], at: [0.04, 0.6, -0.268], rot: [0, PI, 0.3], color: 0xd87820 });
  for (const m of [...b.done().children]) g.add(m);
  return g;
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
  b.box({ size: [0.28, 0.09, 0.17], at: [0, 0.477, -0.08], color: 0xd8d4c8, per: { Z: { color: 0x54585c } } });
  return finish(b.done({ ground: 0.12, name: 'old_stool' }));
}

/** Ribbed radiator on the wall under the window. */
export function old_radiator(rig, { width = 1.3 } = {}) {
  const b = new Shaper(rig), n = Math.round(width / 0.065), c = 0xdcd2bc;
  b.box({ size: [width - 0.02, 0.5, 0.03], at: [0, 0.16, -0.01], faces: 'xXYZ', color: dim(c, 0.7) });
  for (let i = 0; i < n; i++) b.extrude(rounded(0.045, 0.56, 0.018, { base: true }), 0.09, { at: [-width / 2 + (i + 0.5) * (width / n), 0.13, 0.005], front: 0.92, color: i % 2 ? c : dim(c, 0.96) });
  for (const s of [-1, 1]) b.cylinder({ r: 0.011, h: 0.2, sides: 5, at: [s * (width / 2 - 0.04), 0, 0], color: 0xb8ac94 });
  return finish(b.done({ ground: 0.2, name: 'old_radiator' }));
}

/** Stone sill's worth of small things: a tin, two pots, a white dish. Hangs on the window wall just under the glass. */
export function old_sill(rig) {
  const b = new Shaper(rig); b.box({ size: [1.5, 0.03, 0.15], at: [0, -0.03, 0.075], faces: 'xXYyZ', color: 0x8c7c68 });
  b.lathe([[0.06, 0], [0.07, 0.03], [0.05, 0.05], [0, 0.055]], { sides: 9, at: [-0.52, 0, 0.075], sx: 1.05, color: 0xa4a8a4 }); b.lathe([[0.04, 0], [0.055, 0.08], [0.045, 0.08]], { sides: 8, at: [-0.14, 0, 0.075], color: 0xb42424 }); b.lathe([[0.045, 0], [0.06, 0.09], [0.05, 0.09]], { sides: 8, at: [0.3, 0, 0.075], color: 0xe8e4d8 });
  for (const [x, k, c] of [[-0.14, 7, 0x3c5c2c], [0.3, 11, 0x54783c]]) for (let i = 0; i < k; i++) { const a = (i / k) * TAU, r = 0.05 + rand(i) * 0.015; b.face([[x, 0.07, 0.075], [x + Math.sin(a) * r * 0.5 + 0.012, 0.13, 0.075 + Math.cos(a) * r * 0.5], [x + Math.sin(a) * r, 0.17 - rand(i + 3) * 0.04, 0.075 + Math.cos(a) * r], [x + Math.sin(a) * r * 0.5 - 0.012, 0.13, 0.075 + Math.cos(a) * r * 0.5]], { w: 0.05, h: 0.1, color: dim(c, 0.8 + rand(i + 7) * 0.4), doubleSide: true }); }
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

/** A black cat, cut out of plywood, that hangs by its paws. */
export function old_cat(rig) {
  const b = new Shaper(rig), c = 0x14120f, z = 0.012, o = { color: c, doubleSide: true };
  b.lathe([[0.045, 0], [0.04, 0.012], [0, 0.013]], { sides: 9, at: [0.01, 0.13, 0.002], rot: [PI / 2, 0, 0], color: c });
  for (const s of [-1, 1]) b.poly([[0.01 + s * 0.04, 0.15, z], [0.01 + s * 0.038, 0.205, z], [0.01 + s * 0.006, 0.17, z]], o);
  b.surf(2, 6, (u, v) => { const w = 0.035 + 0.022 * Math.sin(v * PI * 0.9); return [(u - 0.5) * 2 * w + 0.025 * Math.sin(v * 3), lerp(-0.12, 0.11, v), z]; }, { ...o, w: 0.1, h: 0.2 });
  b.tube([[0.01, -0.1, z], [0.04, -0.17, z], [0.01, -0.24, z], [-0.04, -0.25, z]], (t) => lerp(0.012, 0.006, t), { sides: 4, color: c });
  for (const s of [-1, 1]) b.tube([[0.02 * s + 0.01, 0.08, z], [0.055 * s, 0.17, z], [0.05 * s, 0.24, z]], 0.01, { sides: 4, color: c });
  for (const s of [-1, 1]) b.quad({ size: [0.012, 0.008], at: [0.01 + s * 0.016, 0.135, 0.016], color: 0xd8c040, emissive: 0.6 });
  return finish(b.done({ name: 'old_cat' }));
}

/** Shelf with postcards, a white towel with hearts on it, something red beside it. */
export function old_towels(rig) {
  const b = new Shaper(rig);
  b.box({ size: [0.42, 0.02, 0.12], at: [0, 0, 0.06], faces: 'xXyYZ', tex: PINE }); [0x8ca0b0, 0xd8ccb0, 0x34404c, 0xa06c50].forEach((c, i) => b.box({ size: [0.08, 0.1 - (i % 2) * 0.02, 0.006], at: [-0.14 + i * 0.095, 0.02, 0.05 + (i % 2) * 0.02], rot: [-0.12, 0, 0], color: c }));
  const cloth = (x, w, y0, z, color, k) => b.surf(8, 4, (u, v) => [x + (u - 0.5) * w * lerp(1.06, 0.94, v), lerp(y0, -0.02, v), z + Math.sin(u * k) * 0.012 * (1.3 - v)], { color, w, h: -y0, shade: (p, u, v) => 0.9 + 0.12 * Math.sin(u * k + 1) });
  cloth(-0.18, 0.12, -0.72, 0.045, 0xa01c24, 11); cloth(0.19, 0.08, -0.66, 0.04, 0x20222c, 9); cloth(0.03, 0.3, -0.76, 0.075, 0xe8e2d4, 17);
  for (const y of [-0.08, -0.7]) b.quad({ size: [0.28, 0.008], at: [0.03, y, 0.093], color: 0x2c2826 });
  for (let i = 0; i < 4; i++) { const x = -0.075 + i * 0.07, y = -0.6; b.poly([[x, y - 0.02, 0.094], [x + 0.02, y + 0.005, 0.094], [x + 0.011, y + 0.016, 0.094], [x, y + 0.008, 0.094], [x - 0.011, y + 0.016, 0.094], [x - 0.02, y + 0.005, 0.094]], { color: 0x201c1c }); }
  return finish(b.done({ name: 'old_towels' }));
}

/** Breadboard on a nail. */
export function old_board(rig) {
  const b = new Shaper(rig); b.extrude(rounded(0.19, 0.27, 0.03, { steps: 2 }), 0.018, { at: [0, 0, 0.0095], tex: PINE, color: 0xffe0b0 }); b.quad({ size: [0.07, 0.02], at: [0, 0.105, 0.0195], color: 0x5c3418 });
  return finish(b.done({ name: 'old_board' }));
}

/** So this is where the coats went. */
export function old_coats(rig) {
  const b = new Shaper(rig); b.box({ size: [1.2, 0.09, 0.02], at: [0, 0, 0.01], faces: 'xXyYZ', tex: PINE, color: 0xb09078 });
  [[-0.45, 0x1c1e28, 1.05, 0.3], [-0.2, 0x3c3428, 0.8, 0.26], [0.08, 0x202020, 1.15, 0.32], [0.33, 0xc8a820, 0.75, 0.24], [0.5, 0x40202a, 0.62, 0.16]].forEach(([x, c, L, w], i) => {
    b.tube([[x, 0.05, 0.02], [x, 0.04, 0.06], [x, 0.065, 0.075]], 0.006, { sides: 3, color: 0xa89058 });
    b.surf(8, 5, (u, v) => { const a = (u - 0.5) * PI, k = lerp(1, 0.28, smooth(0.72, 1, v)); return [x + Math.sin(a) * w * 0.5 * k, lerp(-L, 0.03, v), 0.015 + Math.cos(a) * lerp(0.1, 0.05, v) + Math.sin(u * 15 + i) * 0.01 * (1 - v)]; }, { color: c, w, h: L, shade: (p, u, v) => 0.8 + 0.3 * Math.sin(u * 15 + i) * (1 - v * 0.6) + 0.15 * v });
  });
  return finish(b.done({ name: 'old_coats' }));
}

export function old_extinguisher(rig) {
  const b = new Shaper(rig), c = 0xb01c18;
  b.lathe([[0.07, 0], [0.075, 0.03], [0.075, 0.36], [0.05, 0.42], [0.02, 0.44], [0.02, 0.48, 0x24201e], [0, 0.48, 0x24201e]], { sides: 9, color: c }); b.box({ size: [0.03, 0.03, 0.12], at: [0, 0.47, 0.03], color: 0x24201e }); b.tube([[0.02, 0.46, 0], [0.09, 0.4, 0.01], [0.085, 0.14, 0.03]], 0.009, { sides: 4, color: 0x1c1a18 }); b.quad({ size: [0.08, 0.13], at: [0, 0.22, 0.0765], color: 0xe0d8c4 });
  return finish(b.done({ ground: 0.1, name: 'old_extinguisher' }));
}
