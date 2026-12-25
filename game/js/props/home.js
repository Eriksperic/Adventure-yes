// The rest of the other house, piece by piece: what stood in the hall, the bathroom, the living room, the bedrooms and the cellar.
// Everything is built facing +Z with its back at -Z, like every other prop. Every export here is a prop.
import { Shaper, finish, rounded, dim, lerp, smooth, rand, PI, TAU } from './shapes.js';
import { lamp } from './fixtures.js';

const PINE = 'pine_orange', BLACK = 0x18181b, WHITE = 0xece8de, FLAT = [-PI / 2, 0, 0], OUT = [PI / 2, 0, 0];
const end = (b, name, ground = 0.15) => finish(b.done({ ground, name }));
const box = (b, w, h, d, x, y, z, color, o = {}) => b.box({ size: [w, h, d], at: [x, y, z], faces: 'xXYyZ', color, ...o });
const knob = (b, x, y, z, color, r = 0.016) => b.cylinder({ r, rTop: r * 0.75, h: 0.014, sides: 6, at: [x, y, z], rot: OUT, color });
const cushion = (b, x, y, z, s, color, rot = [0, 0, 0], o = {}) => b.lathe([[0, -0.07], [s * 0.5, -0.045], [s * 0.56, 0], [s * 0.5, 0.045], [0, 0.07]], { sides: 8, pow: 5, at: [x, y, z], rot: [PI / 2 + rot[0], rot[1], rot[2]], color, ...o });
/** Hanging cloth: pleats across, straight down. */
const drape = (b, x0, x1, y0, y1, z, { tex = null, color = 0xffffff, folds = 4, deep = 0.03, m = 0.8, ...o } = {}) => b.surf(folds * 4, 3, (u, v) => [lerp(x0, x1, u) , lerp(y0, y1, v), z + Math.sin(u * TAU * folds) * deep * lerp(1, 0.6, v)], { tex, color, w: (x1 - x0) * 1.5, h: y1 - y0, doubleSide: true, shade: (p, u, v) => 0.82 + 0.18 * Math.sin(u * TAU * folds + 0.6), ...o });
/** Leaves standing up out of a pot. */
const sprout = (b, x, y, z, n, h, spread, color) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rand(i), r = spread * (0.6 + 0.6 * rand(i + 3)), H = h * (0.7 + 0.5 * rand(i + 7)), s = Math.sin(a), c = Math.cos(a); b.face([[x, y, z], [x + s * r * 0.5 + c * 0.02, y + H * 0.7, z + c * r * 0.5 - s * 0.02], [x + s * r, y + H, z + c * r], [x + s * r * 0.5 - c * 0.02, y + H * 0.7, z + c * r * 0.5 + s * 0.02]], { w: 0.05, h: 0.1, color: i % 2 ? color : dim(color, 0.75), doubleSide: true }); } };
const pot = (b, x, y, z, r, h, color) => b.lathe([[r * 0.75, 0], [r, h], [r * 0.85, h], [0, h * 0.85, 0x2c2018]], { sides: 8, at: [x, y, z], color });
/** Glass that does not quite show you: dim, with the light of the room lying across it. */
const mirrorGlass = (b, w, h, y, z, o = {}) => b.quad({ size: [w, h], at: [0, y, z], seg: [3, 4], color: 0x94a0a4, emissive: 0.45, shade: (p, u, v) => 0.62 + 0.5 * Math.max(0, 1 - Math.abs(u + v * 0.6 - 0.8) * 2.2), ...o });
const lit = (g, meshes, on, o) => { const l = lamp(g, meshes, { on, ...o }); return finish(g, { states: { on: l.set }, update: l.update }); };
// in small pieces, like the floor under it: the corners are rounded to whole pixels, and a large piece would dip below the boards
const flatRug = (b, w, d, tex, o = {}) => b.quad({ size: [w, d], at: [0, 0.014, 0], rot: FLAT, seg: [Math.ceil(w / 0.18), Math.ceil(d / 0.18)], tex, ...o });
const fringe = (b, w, d, color) => { for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.quad({ size: [0.05, 0.012], at: [s * (w / 2 + 0.02), 0.005, lerp(-d / 2 + 0.03, d / 2 - 0.03, i / 8)], rot: FLAT, color }); };

// ---- hall ---------------------------------------------------------------------------------------------------------

/** Long pine dresser under the round mirror: a cupboard, and more drawers than anybody needs. */
export function home_dresser(rig) {
  const b = new Shaper(rig), w = 1.0, h = 0.9, f = 0.185, c = 0xe8c8a0;
  box(b, w - 0.04, h - 0.09, 0.38, 0, 0.06, -0.01, 0xc8a480, { faces: 'xXZ', tex: PINE }); box(b, w, 0.03, 0.42, 0, h - 0.03, 0, 0xf4dcb8, { tex: PINE }); box(b, w - 0.02, 0.06, 0.39, 0, 0, 0, 0xb08c68, { faces: 'xXZ', tex: PINE });
  box(b, 0.27, 0.72, 0.014, -0.33, 0.09, f, c, { tex: PINE }); box(b, 0.17, 0.6, 0.008, -0.33, 0.15, f + 0.01, 0xd0a880, { tex: PINE }); knob(b, -0.23, 0.48, f + 0.014, 0x9c5c28);
  for (let i = 0; i < 5; i++) for (const s of [0, 1]) { const x = 0 + s * 0.315, y = 0.09 + i * 0.146; box(b, 0.3, 0.134, 0.014, x, y, f, c, { tex: PINE }); knob(b, x, y + 0.067, f + 0.014, 0x9c5c28); }
  b.lathe([[0.03, 0], [0.034, 0.14], [0.012, 0.19], [0.014, 0.22, 0x2c2c30], [0, 0.22, 0x2c2c30]], { sides: 7, at: [-0.12, h, -0.08], color: 0xe4e4e0 }); b.lathe([[0.022, 0], [0.024, 0.1], [0.01, 0.13, 0x18181c], [0, 0.15, 0x18181c]], { sides: 6, at: [-0.02, h, -0.05], color: 0x5c3c20 }); b.lathe([[0.02, 0], [0.02, 0.09], [0, 0.1, 0xc8b060]], { sides: 6, at: [-0.2, h, -0.02], color: 0x34302c });
  b.lathe([[0.04, 0], [0.1, 0.03], [0.09, 0.03], [0, 0.01]], { sides: 9, at: [-0.32, h, 0.02], color: 0x9cb494 }); box(b, 0.14, 0.035, 0.07, 0.18, h, 0.03, BLACK, { rot: [0, 0.4, 0] }); box(b, 0.05, 0.025, 0.12, 0.36, h, 0.06, 0x3c342c, { rot: [0, -0.5, 0] }); box(b, 0.18, 0.004, 0.13, 0.32, h, -0.08, 0xe8e4d8, { rot: [0, 0.2, 0], faces: 'Y' });
  return end(b, 'home_dresser', 0.2);
}
/** A round mirror without a frame. */
export function home_round_mirror(rig) {
  const b = new Shaper(rig), r = 0.33;
  b.lathe([[r, 0], [r, 0.008], [r - 0.012, 0.012, 0xc8d4d4], [0, 0.0125]], { sides: 20, rot: OUT, color: 0x94a0a4, emissive: 0.4, shade: (p) => 0.75 + 0.35 * Math.sin((p.x + p.y) * 5 + 1) }); return end(b, 'home_round_mirror', 0);
}
export function home_runner(rig, { size: [w, d] = [2.4, 0.72] } = {}) { const b = new Shaper(rig); flatRug(b, d, w, 'rug_runner'); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.quad({ size: [0.012, 0.05], at: [lerp(-d / 2 + 0.03, d / 2 - 0.03, i / 8), 0.005, s * (w / 2 + 0.02)], rot: FLAT, color: 0xc8c0a8 }); return end(b, 'home_runner', 0); }
/** Small oval frame with something dark in it. */
export function home_oval(rig) {
  const b = new Shaper(rig); b.lathe([[0.1, 0], [0.1, 0.012], [0.075, 0.018], [0.07, 0.01, 0x3c342c], [0, 0.0105, 0x4c4438]], { sides: 12, sz: 1.35, rot: OUT, color: 0x1c1814 }); return end(b, 'home_oval', 0);
}
/** Mirror in a pine frame, with a round lamp on each side. */
export function home_hall_mirror(rig, { on = true } = {}) {
  const b = new Shaper(rig), w = 0.46, h = 0.62; for (const s of [-1, 1]) { box(b, 0.05, h, 0.02, s * (w / 2 - 0.025), -h / 2, 0.01, 0xe8c090, { tex: PINE, faces: 'xXZyY' }); box(b, 0.07, 0.07, 0.03, s * 0.36, -0.06, 0.015, 0xb08c50); }
  for (const s of [-1, 1]) box(b, w - 0.1, 0.05, 0.02, 0, s > 0 ? h / 2 - 0.05 : -h / 2, 0.01, 0xe8c090, { tex: PINE }); mirrorGlass(b, w - 0.1, h - 0.1, 0, 0.008);
  const g = b.done({ name: 'home_hall_mirror' }), l = new Shaper(rig); for (const s of [-1, 1]) l.lathe([[0.02, -0.06, 0xf0c890], [0.055, -0.02, 0xffecc8], [0.055, 0.03, 0xfff4dc], [0, 0.07, 0xffe8c0]], { sides: 9, at: [s * 0.36, 0.02, 0.075], emissive: 1 });
  const m = l.build().children[0]; g.add(m); return lit(g, [m], on);
}
export function home_vase(rig) { // dried roses
  const b = new Shaper(rig); b.lathe([[0.04, 0], [0.055, 0.06], [0.03, 0.15], [0.038, 0.18]], { sides: 8, color: 0xb8c0b4, doubleSide: true });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, x = Math.sin(a) * 0.07, z = Math.cos(a) * 0.05, y = 0.3 + rand(i) * 0.08; b.tube([[0, 0.14, 0], [x, y, z]], 0.004, { sides: 3, color: 0x4c5430 }); b.lathe([[0, -0.02], [0.025, 0], [0.018, 0.025], [0, 0.02]], { sides: 6, at: [x, y, z], color: i % 2 ? 0x8c2430 : 0xb04c50 }); }
  return end(b, 'home_vase', 0);
}

// ---- farstu ---------------------------------------------------------------------------------------------------------

/** White cupboards to the ceiling, with cords to pull them open by. */
export function home_tall_cupboard(rig, { width = 1.7, height = 2.47 } = {}) { // built into the wall: from the room it is only doors
  const b = new Shaper(rig), n = 3, w = width / n; box(b, width, height, 0.05, 0, 0, 0, 0xd8d2c4, { faces: 'xXYZ' });
  for (let i = 0; i < n; i++) { const x = -width / 2 + w * (i + 0.5); for (const [y, h] of [[0.08, 0.92], [1.015, 1.0], [2.03, height - 2.05]]) { box(b, w - 0.012, h, 0.012, x, y, 0.031, WHITE); box(b, w - 0.12, h - 0.12, 0.008, x, y + 0.06, 0.041, 0xd0cabc); box(b, w - 0.16, h - 0.16, 0.006, x, y + 0.08, 0.048, 0xf0ece2); } }
  for (const x of [-w / 2 - 0.05, -w / 2 + 0.05, w / 2 + 0.05]) b.tube([[x, 1.14, 0.045], [x, 1.12, 0.07], [x, 1.05, 0.07]], 0.007, { sides: 3, color: 0x8c7c5c });
  return end(b, 'home_tall_cupboard', 0.2);
}
export function home_baskets(rig, { size = 1 } = {}) {
  const b = new Shaper(rig); [[0.26 * size, 0.24], [0.24 * size, 0.22], [0.2 * size, 0.18]].reduce((y, [r, h], i) => { b.lathe([[r * 0.85, 0], [r, h - 0.03], [r * 1.02, h, 0x6c4828]], { sides: 10, pow: 3, at: [0, y, 0], tex: 'wicker', color: [0xffffff, 0xe0d0b8, 0xf8e8d0][i] }); b.lathe([[r, 0], [r * 0.6, 0.012], [0, 0.015]], { sides: 10, pow: 3, at: [0, y + h - 0.01, 0], tex: 'wicker', color: 0xb09c84 }); return y + h; }, 0); return end(b, 'home_baskets');
}
/** A white box with buttons that asks for a number. */
export function home_keypad(rig) { const b = new Shaper(rig); box(b, 0.12, 0.16, 0.025, 0, -0.08, 0.0125, WHITE); b.quad({ size: [0.08, 0.025], at: [0, 0.045, 0.027], color: 0x4c6048, emissive: 0.3 }); for (let i = 0; i < 9; i++) b.quad({ size: [0.017, 0.013], at: [-0.026 + (i % 3) * 0.026, 0.01 - ((i / 3) | 0) * 0.022, 0.028], color: 0x9c988c }); b.quad({ size: [0.007, 0.007], at: [0.045, 0.045, 0.028], color: 0x50e060, emissive: 1 }); return end(b, 'home_keypad', 0); }
export function home_mat(rig, { size: [w, d] = [0.7, 0.45], color = 0x34302c } = {}) { const b = new Shaper(rig); b.quad({ size: [w, d], at: [0, 0.01, 0], rot: FLAT, seg: [Math.ceil(w / 0.24), 2], tex: 'blanket_grey', color, uv: 'tile' }); return end(b, 'home_mat', 0); }
export function home_shoes(rig, { pairs = 4 } = {}) {
  const b = new Shaper(rig); for (let i = 0; i < pairs * 2; i++) { const x = (i - pairs + 0.5) * 0.115 + ((i >> 1) % 2) * 0.01, c = [0x1c1a1c, 0x6c2024, 0x4c3828, 0x2c3444][(i >> 1) % 4], t = (rand(i) - 0.5) * 0.25, tall = (i >> 1) % 2; b.box({ size: [0.08, tall ? 0.2 : 0.075, 0.1], at: [x, 0, -0.07], rot: [0, t, 0], faces: 'xXYzZ', color: c }); b.box({ size: [0.08, 0.055, 0.17], at: [x + Math.sin(t) * 0.05, 0, 0.055], rot: [0, t, 0], taper: 0.8, faces: 'xXYzZ', color: c }); } return end(b, 'home_shoes', 0.05);
}

// ---- bathroom -------------------------------------------------------------------------------------------------------

/** Pale blue bath behind white tiles, the mixer and its hose on the wall, and a curtain with birches on it. */
export function home_bath(rig) {
  const b = new Shaper(rig), w = 1.6, d = 0.72, h = 0.54, blue = 0xa4c4d0;
  b.quad({ size: [w, h - 0.03], at: [0, (h - 0.03) / 2, d / 2 - 0.01], seg: [4, 2], tex: 'tile_white', uv: 'tile' }); for (const s of [-1, 1]) b.quad({ size: [d, h - 0.03], at: [s * (w / 2 - 0.005), (h - 0.03) / 2, 0], rot: [0, (s * PI) / 2, 0], tex: 'tile_white', uv: 'tile' });
  b.basin({ outer: [w, d], inner: [w - 0.16, d - 0.16], innerPow: 4, sides: 18, at: [0, h, 0], rings: [[0.97, -0.06], [0.9, -0.34], [0.8, -0.38]], color: blue, bowl: { color: 0xb4d0d8 } }); box(b, w, 0.035, 0.012, 0, h - 0.035, d / 2 - 0.004, blue, { faces: 'ZyY' });
  // mixer, hose, shower on its rail: on the short wall at the left end, clear of the window
  const C = 0xb8bcbc, x = -w / 2 + 0.03; b.cylinder({ r: 0.02, h: 0.26, sides: 7, at: [x, 0.78, 0.13], rot: [-PI / 2, 0, 0], caps: 'tb', color: C }); b.tube([[x, 0.77, 0], [x + 0.05, 0.73, 0], [x + 0.15, 0.71, 0]], 0.013, { sides: 5, color: C });
  b.tube([[x, 0.76, -0.1], [x + 0.03, 0.62, -0.2], [x + 0.02, 0.7, -0.29], [x, 1.3, -0.28], [x + 0.03, 1.72, -0.25]], 0.008, { sides: 4, color: C }); b.tube([[x - 0.02, 1.0, -0.25], [x - 0.02, 1.95, -0.25]], 0.009, { sides: 5, color: C }); b.lathe([[0.012, 0], [0.04, 0.05], [0, 0.055]], { sides: 8, at: [x + 0.03, 1.74, -0.25], rot: [0, 0, -2.2], color: C });
  // what stands on the edge
  for (const [x, hh, c] of [[0.2, 0.17, 0xd8d4c8], [0.27, 0.14, 0x4c8c9c], [0.34, 0.19, 0x7c9c4c]]) b.lathe([[0.024, 0], [0.026, hh * 0.75], [0.01, hh * 0.85, WHITE], [0, hh, WHITE]], { sides: 6, at: [x, h, -d / 2 + 0.04], color: c });
  b.tube([[-w / 2, 2.0, d / 2 - 0.06], [w / 2, 2.0, d / 2 - 0.06]], 0.011, { sides: 5, color: C });
  drape(b, 0.4, 0.78, 0.28, 1.99, d / 2 - 0.06, { color: 0xe4e4dc, folds: 5, deep: 0.035 }); for (let i = 0; i < 5; i++) b.tube([[0.42 + i * 0.08, 0.32, d / 2 - 0.012], [0.44 + i * 0.076, 1.9, d / 2 - 0.028]], 0.005, { sides: 3, color: 0x5c605c });
  return end(b, 'home_bath', 0.12);
}
export function home_basin(rig) { // hung on the wall, on one white pipe; the spout of the bath reaches over to it
  const b = new Shaper(rig), h = 0.82, C = 0xb8bcbc;
  b.basin({ outer: [0.56, 0.42], inner: [0.45, 0.28], offset: [0, 0.03], outerPow: 3.4, innerPow: 2.4, sides: 16, at: [0, h, 0], rings: [[0.92, -0.05], [0.5, -0.11]], tex: 'porcelain' }); b.lathe([[0.06, -0.19], [0.2, -0.12], [0.275, -0.03], [0.28, 0]], { sides: 14, pow: 3.2, sz: 0.75, at: [0, h, 0], color: 0xf4f0e8 });
  b.tube([[0, h - 0.18, 0], [0, 0.42, 0], [0, 0.3, -0.1], [0, 0, -0.1]], 0.026, { sides: 7, color: 0xf0ece2 }); b.lathe([[0.034, 0], [0.034, 0.07]], { sides: 7, at: [0, 0.4, 0], color: 0xdcd8cc }); b.cylinder({ r: 0.014, h: 0.012, sides: 6, at: [0, h, -0.15], caps: 't', color: C });
  b.tube([[0.28, h + 0.13, -0.17], [0.2, h + 0.15, -0.1], [0.12, h + 0.13, -0.04], [0.11, h + 0.07, -0.03]], 0.012, { sides: 5, color: C });
  box(b, 0.17, 0.014, 0.08, 0.02, h + 0.31, -0.16, WHITE); b.lathe([[0.024, 0], [0.028, 0.09], [0.024, 0.09]], { sides: 7, at: [-0.02, h + 0.324, -0.16], color: 0x7ca4b0 }); for (const [x, c] of [[-0.03, 0xc83c3c], [-0.01, 0x3c6cb0]]) b.tube([[x, h + 0.35, -0.16], [x + (x + 0.02) * 2, h + 0.47, -0.15]], 0.005, { sides: 3, color: c });
  return end(b, 'home_basin', 0.12);
}
export function home_mirror_cabinet(rig) { // dark wood, two doors with glass in them, and a cornice
  const b = new Shaper(rig), w = 0.8, h = 0.58, W = 'wood_dark', L = 0xd0b098; box(b, w, h, 0.13, 0, -h / 2, 0.065, 0xb09078, { tex: W, faces: 'xXyYZ' }); b.box({ size: [w + 0.03, 0.045, 0.14], at: [0, h / 2, 0.074], taper: 1.03, tex: W, color: L });
  for (const s of [-1, 1]) { const x = s * w / 4, d = w / 2 - 0.006; b.quad({ size: [d - 0.12, h - 0.15], at: [x, 0.02, 0.133], seg: [2, 4], color: 0x94a0a4, emissive: 0.45, shade: (p, u, v) => 0.62 + 0.5 * Math.max(0, 1 - Math.abs(u * 0.5 + (s > 0 ? 0.5 : 0) + v * 0.6 - 0.8) * 2.2) });
    for (const t of [-1, 1]) box(b, 0.06, h - 0.01, 0.012, x + t * (d / 2 - 0.03), -h / 2 + 0.005, 0.136, L, { tex: W }); box(b, d - 0.12, 0.055, 0.012, x, h / 2 - 0.06, 0.136, L, { tex: W }); box(b, d - 0.12, 0.09, 0.012, x, -h / 2 + 0.005, 0.136, L, { tex: W }); box(b, 0.12, 0.022, 0.006, x - s * 0.03, -h / 2 + 0.035, 0.144, 0x1c1410); }
  return end(b, 'home_mirror_cabinet', 0);
}
export function home_hooks(rig) {
  const b = new Shaper(rig); box(b, 0.32, 0.05, 0.015, 0, 0, 0.0075, WHITE); for (let i = 0; i < 3; i++) knob(b, -0.11 + i * 0.11, 0.025, 0.015, 0x9c9888, 0.012);
  drape(b, -0.155, -0.02, -0.78, 0.02, 0.055, { color: 0x24283c, folds: 2, deep: 0.018, tex: 'towel' }); drape(b, 0.01, 0.15, -0.6, 0.02, 0.05, { color: 0x4c545c, folds: 2, deep: 0.018, tex: 'towel' }); return end(b, 'home_hooks', 0);
}
/** A rack for drying things over the bath, folded flat; and the dish for the soap under it. y = 0 is the rack's top. */
export function home_drying_rack(rig) {
  const b = new Shaper(rig), C = 0x9c9c94; box(b, 0.17, 0.03, 0.03, 0, -0.03, 0.02, 0xb8b8b0); for (let i = 0; i < 5; i++) b.tube([[(i - 2) * 0.036, -0.02, 0.05 + (i % 2) * 0.02], [(i - 2) * 0.026, -0.68, 0.03 + (i % 2) * 0.012]], 0.005, { sides: 3, color: C }); for (const y of [-0.3, -0.66]) box(b, 0.14, 0.012, 0.02, 0, y, 0.03, C);
  b.lathe([[0.03, -0.05], [0.09, -0.015], [0.1, 0], [0.08, -0.005], [0, -0.02]], { sides: 10, sz: 0.5, at: [-0.16, -0.88, 0.055], color: 0xf0ece2 }); b.lathe([[0.03, 0], [0.034, 0.012], [0, 0.02]], { sides: 7, at: [-0.16, -0.895, 0.055], color: 0x9cc4b0 }); return end(b, 'home_drying_rack', 0);
}
/** On the sill of the bathroom window: a tub with something dark in it, cloth flowers in a clay pot, a glass for a candle, and a jar with a red lid. Behind the wall's face. */
export function home_bath_sill(rig) {
  const b = new Shaper(rig), z = -0.12, glass = { opacity: 0.45, transparent: true, emissive: 0.15 };
  b.cylinder({ r: 0.034, h: 0.026, sides: 9, at: [-0.19, 0.004, z], color: 0x1c1a20 }); b.cylinder({ r: 0.04, rTop: 0.045, h: 0.05, sides: 9, at: [-0.19, 0.003, z], caps: '', color: 0xc0c8cc, doubleSide: true, ...glass });
  b.lathe([[0.027, 0], [0.036, 0.052], [0.041, 0.052], [0.042, 0.064], [0.034, 0.064], [0.032, 0.056], [0, 0.056]], { sides: 10, at: [-0.07, 0.004, z], color: 0xb45c34 });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.03 + 0.05 * rand(i + 2), x = -0.07 + Math.sin(a) * r * 1.35, y = 0.115 + 0.07 * rand(i + 5), d = z + Math.cos(a) * r * 0.5, c = [0xd85c80, 0xe0c860, 0xd0587c, 0xf0ecdc, 0x8070c8][i % 5]; b.tube([[-0.07, 0.06, z], [x, y, d]], 0.003, { sides: 3, caps: false, color: 0x38502c });
    for (let k = 0; k < 5; k++) { const t = (k / 5) * TAU + i, s = 0.024, p = (u, v) => [x + Math.cos(t + u) * v, y + Math.sin(t + u) * v, d + 0.008 * (i % 3) + v * 0.35]; b.face([p(0, 0.002), p(-0.5, s * 0.8), p(0, s * 1.25), p(0.5, s * 0.8)], { w: s, h: s, doubleSide: true, color: dim(c, 0.85 + 0.2 * rand(k + i)) }); } b.box({ size: [0.009, 0.009, 0.006], at: [x, y - 0.004, d + 0.012 + 0.008 * (i % 3)], color: 0x504028 }); }
  for (let i = 0; i < 8; i++) { const a = i * 0.8, x = -0.07 + Math.sin(a) * 0.055, d = z + Math.cos(a) * 0.035; b.face([[-0.07, 0.066, z], [x - 0.018, 0.078, d], [x * 1.0 + Math.sin(a) * 0.025, 0.07 + 0.02 * rand(i), d], [x + 0.018, 0.092, d]], { w: 0.05, h: 0.05, doubleSide: true, color: dim(0x3c5c38, 0.8 + 0.4 * rand(i)) }); }
  b.surf(12, 4, (u, v) => { const a = u * TAU, r = [0.022, 0.046, 0.05, 0.044, 0.036][Math.round(v * 4)], q = (Math.round(u * 12) + Math.round(v * 4)) % 2 ? 1 : 0.92; return [0.06 + Math.sin(a) * r * q, 0.004 + v * 0.072, z + Math.cos(a) * r * q]; }, { flat: true, doubleSide: true, color: 0xd0dce4, ...glass, opacity: 0.55, shade: (p, u, v) => 0.75 + 0.35 * rand(Math.floor(u * 12) + Math.floor(v * 4) * 13) });
  b.lathe([[0.026, 0], [0.036, 0.02], [0.037, 0.055], [0.029, 0.076]], { sides: 10, at: [0.175, 0.004, z + 0.01], doubleSide: true, color: 0xc4d0d4, ...glass }); b.cylinder({ r: 0.034, h: 0.013, sides: 10, at: [0.175, 0.08, z + 0.01], caps: 'tb', color: 0xa02834 });
  return end(b, 'home_bath_sill', 0);
}

// ---- living room ----------------------------------------------------------------------------------------------------

/** The long side of a black corner sofa, with four pale cushions. `turn` makes the short end that comes out along the wall. */
export function home_sofa(rig, { width = 2.9, depth = 0.95, turn = false } = {}) {
  const b = new Shaper(rig), c = 0x2c2c32, o = { tex: 'fabric_couch' }, z = depth / 2;
  box(b, width, 0.24, depth, 0, 0.06, 0, c, { ...o, faces: 'xXzZ' }); box(b, width - 0.1, 0.06, depth - 0.1, 0, 0, 0, 0x101012, { faces: 'xXzZ' });
  if (turn) { b.box({ size: [width - 0.2, 0.16, depth], at: [-0.1, 0.29, 0], taper: 0.95, color: dim(c, 1.25), ...o }); box(b, 0.12, 0.6, depth, width / 2 - 0.06, 0.06, 0, c, { ...o, faces: 'xXYzZ' }); b.box({ size: [0.2, 0.42, depth - 0.12], at: [width / 2 - 0.2, 0.41, 0], rot: [0, 0, -0.14], taper: 0.92, color: dim(c, 1.15), ...o }); return end(b, 'home_sofa', 0.25); }
  const n = 3, w = (width - 0.24) / n; b.box({ size: [0.24, 0.6, depth], at: [-width / 2 + 0.12, 0, 0], taper: 0.94, color: dim(c, 1.1), ...o });
  for (let i = 0; i < n; i++) { const x = -width / 2 + 0.24 + w * (i + 0.5); b.box({ size: [w - 0.01, 0.16, depth - 0.26], at: [x, 0.29, 0.12], taper: 0.95, color: dim(c, 1.25), ...o }); b.box({ size: [w - 0.02, 0.44, 0.2], at: [x, 0.4, -z + 0.17], rot: [-0.14, 0, 0], taper: 0.9, color: dim(c, 1.15), ...o }); }
  box(b, width, 0.62, 0.1, 0, 0.06, -z + 0.05, c, { ...o, faces: 'xXYz' });
  for (const x of [-0.48, 0.52]) b.surf(3, 6, (u, v) => { const t = v * 3; return [x + (u - 0.5) * 0.34, t < 1 ? 0.4 + t * 0.475 : t < 1.5 ? 0.875 : 0.875 - (t - 1.5) * 0.12, t < 1 ? -z + 0.42 - t * 0.12 : -z + 0.3 - (t - 1) * 0.13]; }, { color: 0xe8e0cc, w: 0.34, h: 0.7, doubleSide: true, tex: 'towel' }); // two white throws
  [[-0.95, 0.12], [0.02, -0.06], [0.98, 0.16]].forEach(([x, t], i) => { cushion(b, x, 0.63, -z + 0.44, 0.4, [0xd8ccb4, 0xe0d4bc, 0xccbca0][i], [-0.35, 0, t]); cushion(b, [-0.8, 0.05, 0.85][i], 0.93, -z + 0.18, i === 1 ? 0.32 : 0.42, 0x3c3c44, [-0.15, 0, [0.06, 0, -0.05][i]], { tex: 'fabric_couch' }); });
  return end(b, 'home_sofa', 0.25);
}
/** Armchair on a swivel foot, buttoned at the back. */
export function home_armchair(rig, { color = 0x84664c } = {}) {
  const b = new Shaper(rig), c = color; b.lathe([[0.3, 0], [0.29, 0.03], [0.05, 0.06], [0.05, 0.22]], { sides: 10, color: 0x5c4430 });
  b.lathe([[0.2, 0.18], [0.33, 0.24], [0.35, 0.36], [0.29, 0.42], [0, 0.43]], { sides: 12, pow: 4, color: c });
  b.surf(8, 7, (u, v) => { const a = (u - 0.5) * 2, y = lerp(0.36, 1.0, v), w = 0.31 - 0.05 * v ** 3; return [a * w, y - 0.05 * a * a * v, -0.16 - 0.17 * v + 0.13 * a * a - 0.015 * Math.cos(u * 16) * Math.cos(v * 16)]; }, { color: c, w: 0.6, h: 0.7, shade: (p, u, v) => 0.82 + 0.2 * Math.cos(u * 16) * Math.cos(v * 16) });
  b.surf(8, 5, (u, v) => { const a = (0.5 - u) * 2, y = lerp(0.3, 1.0, v), w = 0.32 - 0.05 * v ** 3; return [a * w, y - 0.05 * a * a * v, -0.2 - 0.18 * v + 0.12 * a * a]; }, { color: dim(c, 0.7), w: 0.6, h: 0.7 });
  for (const s of [-1, 1]) b.tube([[s * 0.29, 0.62, -0.16], [s * 0.35, 0.56, 0], [s * 0.35, 0.52, 0.18], [s * 0.31, 0.4, 0.24]], (t) => 0.05 + 0.015 * Math.sin(t * PI), { sides: 6, color: dim(c, 1.08) });
  return end(b, 'home_armchair');
}
export function home_footstool(rig) { const b = new Shaper(rig); b.box({ size: [0.52, 0.3, 0.42], at: [0, 0.06, 0], color: 0x26262a, tex: 'fabric_couch' }); b.lathe([[0.27, 0], [0.28, 0.05], [0.2, 0.08], [0, 0.085]], { sides: 12, pow: 5, sz: 0.8, at: [0, 0.34, 0], color: 0x34343a }); box(b, 0.46, 0.06, 0.36, 0, 0, 0, 0x101010, { faces: 'xXzZ' }); return end(b, 'home_footstool'); }
export function home_rug(rig, { size: [w, d] = [1.8, 1.15], tex = 'rug_shag', edge = null } = {}) { const b = new Shaper(rig); flatRug(b, w, d, tex, tex === 'rug_shag' ? { uv: 'tile' } : {}); if (edge) fringe(b, w, d, edge); return end(b, 'home_rug', 0); }
/** White hood tapering up into the ceiling, a brown shelf, a black stove behind glass, and a hearth of brick. */
export function home_fireplace(rig, { on = true } = {}) {
  const b = new Shaper(rig), P = 0xece4d4, K = 0x1c1c1e, T = 'brick_fire', z0 = -0.475;
  const oct = (w, d, y, cut) => [[-w / 2, y, z0], [-w / 2, y, z0 + d - cut], [-w / 2 + cut, y, z0 + d], [w / 2 - cut, y, z0 + d], [w / 2, y, z0 + d - cut], [w / 2, y, z0]];
  const ring = (A, B, o) => { for (let i = 0; i < 5; i++) b.face([A[i], A[i + 1], B[i + 1], B[i]], { w: Math.hypot(A[i + 1][0] - A[i][0], A[i + 1][2] - A[i][2]), h: Math.abs(B[0][1] - A[0][1]) || 0.1, ...o }); };
  const lid = (A, o) => b.poly([...A].slice(0).map((p) => p), { ...o });
  // hearth
  ring(oct(1.3, 0.95, 0, 0.28), oct(1.3, 0.95, 0.2, 0.28), { color: P }); ring(oct(1.3, 0.95, 0.2, 0.28), oct(1.3, 0.95, 0.27, 0.28), { tex: T }); lid(oct(1.3, 0.95, 0.27, 0.28), { color: 0xa08468 });
  // stove: black, bowed, two panes, ribs either side
  ring(oct(1.0, 0.56, 0.27, 0.2), oct(1.0, 0.56, 0.78, 0.2), { color: K }); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.face([[s * 0.5, 0.33 + i * 0.07, z0 + 0.36], [s * 0.31, 0.33 + i * 0.07, z0 + 0.55], [s * 0.31, 0.36 + i * 0.07, z0 + 0.565], [s * 0.5, 0.36 + i * 0.07, z0 + 0.375]][s < 0 ? 'slice' : 'reverse'](), { w: 0.2, h: 0.03, color: 0x3c3c40 });
  for (const s of [-1, 1]) { box(b, 0.29, 0.42, 0.02, s * 0.148, 0.31, z0 + 0.572, 0x26262a); knob(b, s * 0.02, 0.5, z0 + 0.582, 0xa89c84, 0.01); }
  ring(oct(1.12, 0.72, 0.78, 0.22), oct(1.12, 0.72, 0.84, 0.22), { tex: T }); for (const s of [-1, 1]) box(b, 0.05, 0.5, 0.3, s * 0.53, 0.27, z0 + 0.15, 0xffffff, { tex: T, faces: 'xXZ' }); b.poly([...oct(1.12, 0.72, 0.78, 0.22)].reverse(), { color: 0x3c2c20 });
  ring(oct(1.2, 0.8, 0.84, 0.24), oct(1.2, 0.8, 0.99, 0.24), { color: P }); b.poly([...oct(1.2, 0.8, 0.84, 0.24)].reverse(), { color: P }); ring(oct(1.28, 0.86, 0.99, 0.26), oct(1.28, 0.86, 1.03, 0.26), { color: 0x4c2c1c }); lid(oct(1.28, 0.86, 1.03, 0.26), { color: 0x5c3424 });
  // the hood
  const A = oct(1.0, 0.62, 1.03, 0.16), B = oct(0.42, 0.34, 2.495, 0.08); for (let i = 0; i < 5; i++) b.face([A[i], A[i + 1], B[i + 1], B[i]], { w: 0.6, h: 1.46, seg: [1, 4], color: P, shade: (p, s, t) => 0.94 + 0.05 * Math.sin(p.y * 9 + p.x * 7) });
  const tilt = -Math.atan2(0.28, 1.465), y = 1.32, zv = z0 + 0.62 - (0.28 * (y - 1.03)) / 1.465; b.poly(Array.from({ length: 8 }, (_, i) => [Math.cos((i / 7) * PI) * 0.12, Math.sin((i / 7) * PI) * 0.12, 0]), { at: null, matrix: Shaper.matrix([0, y, zv + 0.006], [tilt, 0, 0]), color: K }); for (let i = 1; i < 6; i++) { const a = (i / 6) * PI; b.face([[0.01, 0.01, 0], [Math.cos(a) * 0.11 + 0.004, Math.sin(a) * 0.11, 0], [Math.cos(a) * 0.11 - 0.004, Math.sin(a) * 0.11, 0], [-0.01, 0.01, 0]], { matrix: Shaper.matrix([0, y, zv + 0.012], [tilt, 0, 0]), w: 0.1, h: 0.1, color: 0x4c4c50, doubleSide: true }); }
  // small things on the shelf
  for (const [x, w, h, c] of [[-0.42, 0.06, 0.07, 0x94a0a4], [-0.26, 0.09, 0.05, 0x34302c], [0.2, 0.09, 0.07, 0x4c4038]]) box(b, w, h, 0.05, x, 1.03, z0 + 0.7, c); box(b, 0.13, 0.1, 0.012, 0.36, 1.03, z0 + 0.64, 0xb8bcb8, { rot: [-0.2, -0.3, 0] }); b.quad({ size: [0.1, 0.07], at: [0.358, 1.08, z0 + 0.647], rot: [-0.2, -0.3, 0], tex: 'photo_blank_3' });
  const g = b.done({ ground: 0.1, name: 'home_fireplace' }), f = new Shaper(rig); // a fire that has been let go down
  for (const s of [-1, 1]) f.quad({ size: [0.21, 0.32], at: [s * 0.148, 0.52, z0 + 0.594], seg: [3, 4], color: 0xff8c34, emissive: 1, shade: (p, u, v) => 0.12 + 0.75 * Math.max(0, 1 - v * 1.9) * (0.6 + 0.4 * Math.sin(u * 9 + s)) });
  const m = f.build().children[0], { uColor } = m.material.uniforms, base = (m.userData.baseColor ??= uColor.value.clone()), st = { on, level: on ? 1 : 0, t: 0 }; g.add(m); g.userData.glow = st.level;
  return finish(g, { states: { on: (v) => { st.on = !!v; } }, update: (dt) => {
    st.t += dt; st.level += ((st.on ? 1 : 0) - st.level) * Math.min(1, dt * 2);
    const k = st.level * (0.82 + 0.1 * Math.sin(st.t * 3.1) + 0.08 * Math.sin(st.t * 7.7 + 1)); // breathing, more than burning
    base.setScalar(0.12 + 0.88 * k); uColor.value.copy(base); g.userData.glow = k;
  } });
}
export function home_logs(rig) {
  const b = new Shaper(rig), h = 1.05, z = 0.13; for (const x of [-1, 1]) for (const s of [-1, 1]) b.box({ size: [0.014, h, 0.014], at: [x * 0.13, 0, s * z], color: BLACK }); for (const y of [0.05, h - 0.02]) box(b, 0.27, 0.014, 0.27, 0, y, 0, BLACK, { faces: 'xXyYzZ' });
  b.box({ size: [0.235, 0.86, 0.24], at: [0, 0.065, 0], color: 0x6c4c30, per: { Z: { tex: 'firewood', uv: 'fit', color: 0xffffff }, X: { tex: 'pine_boards', color: 0xb89878 }, x: { tex: 'pine_boards', color: 0xb89878 } } }); b.lathe([[0.02, 0], [0.12, 0.03], [0.11, 0.03], [0, 0.01]], { sides: 8, at: [0, h, 0], color: 0x24221f }); box(b, 0.17, 0.02, 0.13, 0, h + 0.03, 0, 0xe0d8c8, { rot: [0, 0.4, 0] }); return end(b, 'home_logs');
}
export function home_log_basket(rig) { const b = new Shaper(rig); b.box({ size: [0.36, 0.26, 0.24], at: [0, 0, 0], faces: 'xXzZ', tex: 'wicker' }); b.quad({ size: [0.34, 0.22], at: [0, 0.2, 0], rot: FLAT, color: 0x2c2018 }); for (let i = 0; i < 4; i++) b.cylinder({ r: 0.035, h: 0.32, sides: 5, at: [0.16, 0.22 + (i % 2) * 0.03, -0.07 + i * 0.05], rot: [0, 0.1 * i, PI / 2], caps: 'tb', color: [0x9c7c5c, 0xc8a070][i % 2] }); b.tube([[0, 0.25, -0.11], [0, 0.42, -0.06], [0, 0.42, 0.06], [0, 0.25, 0.11]], 0.012, { sides: 4, tex: 'wicker' }); return end(b, 'home_log_basket'); }
export function home_fire_irons(rig) { const b = new Shaper(rig); b.box({ size: [0.2, 0.03, 0.16], at: [0, 0, 0], color: BLACK }); b.tube([[0, 0.02, 0], [0, 0.66, 0]], 0.009, { sides: 4, color: 0x24242a }); box(b, 0.18, 0.012, 0.02, 0, 0.6, 0, 0x24242a); for (const [x, w] of [[-0.075, 0.05], [0, 0.02], [0.075, 0.06]]) { b.tube([[x, 0.12, 0.03], [x, 0.7, 0.03]], 0.006, { sides: 3, color: 0x34343a }); box(b, w, 0.1, 0.02, x, 0.05, 0.03, 0x1c1c20); } return end(b, 'home_fire_irons', 0); }
/** An old roof tile with a candle on it. */
export function home_plaque(rig) { const b = new Shaper(rig); box(b, 0.2, 0.36, 0.025, 0, -0.18, 0.0125, 0x6c3420, { shade: (p) => 0.85 + 0.2 * Math.sin(p.y * 40 + p.x * 30) }); box(b, 0.05, 0.36, 0.02, 0.09, -0.18, 0.03, 0x5c2818); b.box({ size: [0.09, 0.012, 0.05], at: [-0.02, -0.08, 0.05], color: BLACK }); b.cylinder({ r: 0.015, h: 0.08, sides: 6, at: [-0.02, -0.068, 0.05], color: 0xf0ecdc }); return end(b, 'home_plaque', 0); }
export function home_round_stool(rig) { const b = new Shaper(rig), c = 0x84583c, W = 'wood_dark'; b.lathe([[0.15, 0], [0.165, 0.02], [0.15, 0.045], [0, 0.048]], { sides: 11, at: [0, 0.56, 0], tex: W, color: 0xe0b898 }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.78; b.tube([[Math.sin(a) * 0.16, 0, Math.cos(a) * 0.16], [Math.sin(a) * 0.1, 0.57, Math.cos(a) * 0.1]], 0.014, { sides: 5, color: c }); const e = a + PI / 2; b.tube([[Math.sin(a) * 0.14, 0.2, Math.cos(a) * 0.14], [Math.sin(e) * 0.14, 0.2, Math.cos(e) * 0.14]], 0.009, { sides: 4, color: c }); } return end(b, 'home_round_stool'); }
/** Long curtains either side of a window on a black rod. y = 0 is the rod; `loops` for tab tops. */
export function home_curtains(rig, { width = 1.4, wide = 0.45, drop = 2.0, tex = null, color = 0xffffff, loops = false } = {}) {
  const b = new Shaper(rig), R = width / 2 + wide * 0.75, z = 0.085; b.tube([[-R, 0, z], [R, 0, z]], 0.011, { sides: 5, color: BLACK }); for (const s of [-1, 1]) { b.cylinder({ r: 0.022, rTop: 0.002, h: 0.06, sides: 5, at: [s * R, 0, z], rot: [0, 0, -s * PI / 2], color: BLACK }); box(b, 0.014, 0.014, z, s * (R - 0.04), -0.007, z / 2, BLACK, { faces: 'xXyY' }); }
  for (const s of [-1, 1]) { const x = s * (width / 2 + wide * 0.22); drape(b, x - wide / 2, x + wide / 2, -drop, loops ? -0.07 : 0.012, z, { tex, color, folds: 5, deep: 0.03, emissive: 0.06 }); if (loops) for (let i = 0; i < 5; i++) box(b, 0.035, 0.09, 0.03, x + (i - 2) * wide * 0.22, -0.075, z, color, { faces: 'xXzZ' }); }
  return end(b, 'home_curtains', 0);
}
/** A deep sill with things on it. `kind`: 'lamp' or 'plants'. */
export function home_sill(rig, { width = 1.5, depth = 0.15, kind = 'plants', on = true } = {}) {
  const b = new Shaper(rig), z = depth / 2, LAMPS = [-0.28, 0.28]; box(b, width, 0.03, depth, 0, -0.03, z, 0xe4dcc8); const g0 = 0x3c5c30;
  if (kind === 'lamp') {
    for (const x of LAMPS) { b.lathe([[0.05, 0], [0.045, 0.012], [0.01, 0.03], [0.012, 0.13]], { sides: 7, at: [x, 0, z], color: 0x24242a }); b.tube([[x + 0.012, 0.03, z], [x + 0.045, 0.07, z], [x + 0.012, 0.11, z]], 0.005, { sides: 3, color: 0x24242a }); }
    pot(b, 0.6, 0, z, 0.055, 0.09, 0xb8602c); b.tube([[0.6, 0.08, z], [0.61, 0.2, z], [0.59, 0.27, z]], (t) => 0.035 - 0.015 * t, { sides: 7, color: 0x4c7c34 }); pot(b, -0.62, 0, z, 0.055, 0.1, 0x344c8c); sprout(b, -0.62, 0.09, z, 9, 0.24, 0.07, 0x4c6c38);
    b.box({ size: [0.24, 0.004, 0.12], at: [0.06, 0, z], color: 0xe8e0d0 }); for (const x of [-0.05, 0, 0.05]) b.box({ size: [0.02, 0.006, 0.12], at: [0.06 + x, 0, z], faces: 'Y', color: 0xb03c34 }); b.lathe([[0.03, 0], [0.055, 0.035], [0.045, 0.035], [0, 0.012]], { sides: 9, at: [0.07, 0.006, z], color: 0x7ca88c }); for (const [x, h] of [[0.42, 0.12], [0.48, 0.09], [-0.42, 0.08]]) b.lathe([[0.016, 0], [0.02, h * 0.6], [0.008, h * 0.75], [0.012, h * 0.9], [0, h]], { sides: 6, at: [x, 0, z], color: 0xece8dc });
  }
  else [-0.3, -0.02, 0.27].forEach((x, i) => { pot(b, x * width / 0.9, 0, z, 0.045, 0.08, WHITE); sprout(b, x * width / 0.9, 0.07, z, 8, 0.14 + i * 0.05, 0.05, [0x3c5c30, 0x5c7c3c, 0x34543c][i]); });
  const g = b.done({ name: 'home_sill' }); if (kind !== 'lamp') return finish(g);
  const l = new Shaper(rig); for (const x of LAMPS) l.lathe([[0.075, 0.12, 0xe8dc9c], [0.045, 0.2, 0xfff4cc], [0, 0.225, 0xf0e4a8]], { sides: 9, at: [x, 0, z], emissive: 1, doubleSide: true }); const m = l.build().children[0]; g.add(m); return lit(g, [m], on);
}
/** A big flat black screen on glass shelves full of black boxes. */
export function home_tv(rig) {
  const b = new Shaper(rig); for (const y of [0.05, 0.27, 0.5]) box(b, 1.15, 0.014, 0.38, 0, y, 0, 0x2c3438, { faces: 'xXyYzZ' }); for (const s of [-1, 1]) b.box({ size: [0.03, 0.51, 0.34], at: [s * 0.54, 0, 0], color: BLACK });
  box(b, 0.42, 0.07, 0.28, -0.25, 0.285, 0, 0x202024); box(b, 0.4, 0.05, 0.26, 0.26, 0.285, 0, 0x34343a); box(b, 0.42, 0.13, 0.28, 0.2, 0.065, 0, 0x1c1c20); box(b, 0.3, 0.04, 0.22, -0.3, 0.065, 0, 0x8c8c88);
  box(b, 0.36, 0.02, 0.2, 0, 0.514, 0, BLACK); box(b, 0.07, 0.08, 0.05, 0, 0.53, -0.04, BLACK); b.box({ size: [1.12, 0.65, 0.05], at: [0, 0.59, -0.02], color: 0x1c1c20 }); b.quad({ size: [1.05, 0.58], at: [0, 0.915, 0.0065], seg: [4, 3], color: 0x20283a, shade: (p, u, v) => 0.6 + 0.8 * u * v }); b.quad({ size: [0.012, 0.008], at: [0.5, 0.605, 0.008], color: 0xff4030, emissive: 1 }); return end(b, 'home_tv');
}
/** A shallow glass bowl on the wall that lights the ceiling. */
export function home_uplight(rig, { on = true } = {}) {
  const b = new Shaper(rig); box(b, 0.09, 0.05, 0.05, 0, -0.03, 0.025, 0xc8c0b0); b.tube([[0, -0.02, 0.01], [0.005, -0.2, 0.008], [0, -0.34, 0.008]], 0.004, { sides: 3, color: 0xe4dccc }); const g = b.done({ name: 'home_uplight' }), l = new Shaper(rig);
  l.surf(8, 3, (u, v) => { const a = PI * (1 - u); return [Math.cos(a) * 0.16 * v ** 0.6, -0.03 + 0.06 * v, 0.006 + Math.sin(a) * 0.1 * v ** 0.6]; }, { emissive: 1, doubleSide: true, color: 0xfff4dc }); const m = l.build().children[0]; g.add(m); return lit(g, [m], on);
}
/** Pine chair with sticks for a back. */
export function home_spindle_chair(rig, { color = 0xd8925c, seat = 0xb09ca8, clothes = false } = {}) {
  const b = new Shaper(rig), y = 0.43, o = { sides: 4, color }; b.lathe([[0.19, 0], [0.205, 0.015], [0.2, 0.035], [0, 0.035]], { sides: 10, pow: 4, at: [0, y - 0.035, 0], color }); if (seat) b.lathe([[0.18, 0], [0.175, 0.025], [0, 0.03]], { sides: 10, pow: 4, at: [0, y, 0], color: seat });
  for (const s of [-1, 1]) { b.tube([[s * 0.19, 0, 0.18], [s * 0.15, y - 0.03, 0.14]], 0.015, o); b.tube([[s * 0.18, 0, -0.19], [s * 0.15, y - 0.03, -0.15]], 0.015, o); b.tube([[s * 0.178, 0.16, 0.166], [s * 0.168, 0.16, -0.176]], 0.009, o); }
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.064; b.tube([[x * 0.9, y, -0.16], [x * 1.15, 0.84, -0.22]], i % 5 ? 0.007 : 0.012, { ...o, sides: 3 }); } b.surf(5, 1, (u, v) => [(u - 0.5) * 0.42, 0.82 + v * 0.09 - 0.02 * (u - 0.5) ** 2 * 4, -0.225 - 0.02 * Math.sin(u * PI)], { color, w: 0.4, h: 0.09, doubleSide: true });
  if (clothes) { b.surf(5, 6, (u, v) => { const t = v * 1.0; return [(u - 0.5) * 0.38, t < 0.5 ? lerp(0.48, 0.93, t * 2) : lerp(0.93, 0.5, t * 2 - 1), t < 0.5 ? -0.15 - 0.05 * t : -0.245 - 0.01 * Math.sin(u * 14)]; }, { color: 0x24303c, w: 0.4, h: 0.8, doubleSide: true }); b.lathe([[0.1, 0], [0.13, 0.05], [0.07, 0.1], [0, 0.11]], { sides: 8, at: [0.02, y + 0.03, 0.02], color: 0x38403c }); b.lathe([[0.13, 0], [0.15, 0.08], [0.08, 0.16], [0, 0.17]], { sides: 8, at: [0, 0, 0], color: 0xc8a828 }); }
  return end(b, 'home_spindle_chair');
}
/** A chair for visitors: dark, a back shaped like a vase, orange velvet. */
export function home_dining_chair(rig) {
  const b = new Shaper(rig), y = 0.44, W = 'wood_dark', c = 0xc49478, o = { sides: 4, color: 0x5c3420 }; for (const s of [-1, 1]) { b.tube([[s * 0.19, y - 0.04, 0.18], [s * 0.215, 0.32, 0.2], [s * 0.185, 0.1, 0.185], [s * 0.2, 0, 0.2]], (t) => 0.026 - 0.012 * t, o); b.tube([[s * 0.17, 0, -0.22], [s * 0.165, y, -0.19], [s * 0.185, 0.72, -0.22], [s * 0.15, 0.95, -0.26]], 0.017, o); }
  box(b, 0.44, 0.055, 0.42, 0, y - 0.055, 0, c, { tex: W, faces: 'xXyzZ' }); b.lathe([[0.25, 0], [0.24, 0.03], [0, 0.045]], { sides: 12, pow: 6, sz: 0.94, at: [0, y, 0], color: 0xc8642c, shade: (p) => 0.86 + 0.24 * rand(Math.round(p.x * 14) + Math.round(p.z * 14) * 9) });
  b.surf(4, 6, (u, v) => { const n = 0.045 + 0.035 * Math.sin(v * PI * 1.5) ** 2 + 0.03 * v ** 4; return [(u - 0.5) * 2 * n, lerp(y + 0.03, 0.92, v), -0.19 - 0.065 * v]; }, { tex: W, color: c, w: 0.15, h: 0.45, doubleSide: true }); b.surf(6, 1, (u, v) => [(u - 0.5) * 0.36, 0.91 + v * 0.055 + 0.025 * Math.cos((u - 0.5) * PI * 2) * v, -0.262], { tex: W, color: c, w: 0.36, h: 0.06, doubleSide: true }); return end(b, 'home_dining_chair');
}
/** The writing desk in the corner behind the television, and what has been put down on it for now: one red box, one blue. */
export function home_corner_desk(rig) {
  const b = new Shaper(rig), w = 1.1, d = 0.56, y = 0.74, c = 0xf0a45c, o = { tex: PINE, color: c }; box(b, w, 0.03, d, 0, y - 0.03, 0, c, { ...o, faces: 'xXyYZ' });
  for (const s of [-1, 1]) { box(b, 0.34, 0.06, d - 0.09, s * (w / 2 - 0.19), 0, 0, 0x6c4020, { faces: 'xXZ' }); box(b, 0.36, y - 0.09, d - 0.05, s * (w / 2 - 0.19), 0.06, 0, dim(c, 0.92), { ...o, faces: 'xXZ' }); for (let i = 0; i < 3; i++) { box(b, 0.31, 0.19, 0.012, s * (w / 2 - 0.19), 0.09 + i * 0.205, d / 2 - 0.018, c, o); knob(b, s * (w / 2 - 0.19), 0.185 + i * 0.205, d / 2 - 0.012, 0x8c5424); } }
  const crate = (x, z, W, H, D, t, C, dark) => { const m = Shaper.matrix([x, y, z], [0, t, 0]); b.box({ size: [W, H, D], taper: 1.08, matrix: m, faces: 'xXzZ', color: C }); b.quad({ size: [W, D], at: [0, H * 0.82, 0], rot: FLAT, matrix: m, color: 0xb8b0a0 }); b.box({ size: [W * 1.1, 0.025, 0.012], at: [0, H - 0.025, D * 0.545], matrix: m, faces: 'yYZ', color: dark }); for (let i = 0; i < 4; i++) b.box({ size: [W * 0.4, 0.012, D * 0.5], at: [W * 0.2 * (i % 2 ? 1 : -1), H * 0.84 + i * 0.012, (rand(i) - 0.5) * 0.06], rot: [0.06, i * 0.7, 0.05], matrix: m, faces: 'xXYZ', color: [0xe8e4d8, 0xd0ccc0, 0x9c9890, 0xf0ece4][i] }); };
  crate(0.29, -0.06, 0.4, 0.2, 0.3, 0.12, 0xb8482c, 0x7c2c1c); crate(-0.24, 0.0, 0.5, 0.18, 0.34, -0.06, 0x2c64c0, 0x1c3c80); return end(b, 'home_corner_desk', 0.15);
}
/** A small table with a lace cloth, in the corner nobody can reach, and a lamp with a green shade that is always on. */
export function home_lamp_table(rig, { on = true } = {}) {
  const b = new Shaper(rig), y = 0.78; for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; b.tube([[Math.sin(a) * 0.2, 0.01, Math.cos(a) * 0.2], [Math.sin(a) * 0.09, 0.22, Math.cos(a) * 0.09], [0, 0.3, 0]], 0.014, { sides: 4, color: 0x34241c }); } b.lathe([[0.025, 0.28], [0.045, 0.4], [0.02, 0.5], [0.04, 0.64], [0.02, y]], { sides: 7, color: 0x3c2820 });
  b.lathe([[0.24, 0], [0.25, 0.015], [0, 0.02]], { sides: 14, at: [0, y, 0], color: 0xf0ecdc }); b.surf(28, 1, (u, v) => { const a = u * TAU, q = 0.252 + 0.012 * v; return [Math.sin(a) * q, y + 0.012 - v * (0.055 + 0.03 * Math.abs(Math.sin(a * 7))), Math.cos(a) * q]; }, { color: 0xe8e4d4, doubleSide: true, w: 1.5, h: 0.08 });
  b.lathe([[0.05, 0], [0.03, 0.02], [0.045, 0.07], [0.018, 0.12], [0.03, 0.16], [0.012, 0.2]], { sides: 8, at: [0, y + 0.02, 0], color: 0xece8dc }); b.tube([[-0.16, y, -0.14], [-0.16, y + 0.62, -0.14]], 0.01, { sides: 4, color: 0xd8d4c8 }); for (const [h, t] of [[0.18, 0.5], [0.56, -0.2]]) { const m = Shaper.matrix([-0.16, y + h, -0.14], [0, t, 0]); b.cylinder({ r: 0.045, rTop: 0.055, h: 0.13, sides: 8, at: [0, 0, 0.0], rot: OUT, matrix: m, color: 0xe0dcd0 }); b.cylinder({ r: 0.048, h: 0.004, sides: 8, at: [0, 0, 0.131], rot: OUT, caps: 't', matrix: m, color: 0x2c2c30 }); } // two spots on a pole, unplugged
  const g = b.done({ name: 'home_lamp_table', ground: 0.1 }), l = new Shaper(rig); l.lathe([[0.1, 0, 0x8cc434], [0.085, 0.08, 0xc8f060], [0.065, 0.14, 0x9cd040]], { sides: 12, at: [0, y + 0.2, 0], emissive: 1, doubleSide: true, shade: (p) => 0.86 + 0.14 * Math.sin(Math.atan2(p.x, p.z) * 24) }); const m = l.build().children[0]; g.add(m); return lit(g, [m], on);
}
/** Plaster rose in the middle of the ceiling, and a shade with tassels hanging from it. */
export function home_tassel_lamp(rig, { on = true, rose = true, color = 0xf0dcb0 } = {}) {
  const b = new Shaper(rig); if (rose) b.lathe([[0.1, -0.05], [0.3, -0.03], [0.46, -0.012], [0.5, 0]], { sides: 16, color: 0xf0ebe0 }); else b.lathe([[0.03, -0.04], [0.05, 0]], { sides: 7, color: 0xb8b0a0 }); b.tube([[0, -0.03, 0], [0, -0.2, 0]], 0.006, { sides: 3, color: 0x8c7c64 });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; b.quad({ size: [0.05, 0.07], at: [Math.sin(a) * 0.205, -0.4, Math.cos(a) * 0.205], rot: [0, a, 0], color: i % 2 ? 0xe4d4b0 : 0xc8b48c, doubleSide: true }); }
  const g = b.done({ name: 'home_tassel_lamp' }), l = new Shaper(rig); l.lathe([[0.21, -0.37, dim(color, 0.85)], [0.17, -0.27, color], [0.07, -0.19, dim(color, 0.95)]], { sides: 12, emissive: 1, doubleSide: true }); l.lathe([[0, -0.36], [0.035, -0.32], [0, -0.26]], { sides: 6, color: 0xfffbe8, emissive: 1 }); const m = l.build().children[0]; g.add(m); return lit(g, [m], on);
}

// ---- dining room ----------------------------------------------------------------------------------------------------

/** A dark bench with a fringed throw over the end. */
export function home_bench(rig, { width = 1.6 } = {}) {
  const b = new Shaper(rig), c = 0x34302c, d = 0.62; for (const s of [-1, 1]) b.box({ size: [0.07, 0.62, d], at: [s * (width / 2 - 0.035), 0, 0], tex: 'wood_dark', color: 0x9c8878 }); b.box({ size: [width - 0.14, 0.26, d - 0.06], at: [0, 0.18, 0], tex: 'fabric_couch', color: c }); b.box({ size: [width - 0.14, 0.5, 0.12], at: [0, 0.42, -d / 2 + 0.09], rot: [-0.08, 0, 0], tex: 'fabric_couch', color: dim(c, 1.2) }); cushion(b, -0.45, 0.6, -0.08, 0.38, 0x7c3c34, [-0.3, 0, 0.2]);
  b.box({ size: [0.42, 0.012, d - 0.02], at: [0.5, 0.44, 0.03], tex: 'blanket_grey', color: 0xc8a8c0, faces: 'xXYZ' }); b.quad({ size: [0.42, 0.24], at: [0.5, 0.33, d / 2 - 0.012], tex: 'blanket_grey', color: 0xc8a8c0, uv: 'tile' }); for (let i = 0; i < 9; i++) b.quad({ size: [0.014, 0.08], at: [0.31 + i * 0.048, 0.17, d / 2 - 0.012], color: 0xb89cb0 }); return end(b, 'home_bench', 0.2);
}
/** The door out to the porch. The glass in its top half is a window in the wall (see layout.js); this is the rest of it. */
export function home_porch_door(rig) {
  const b = new Shaper(rig), c = 0xe4dcc8, d = 0.024; for (const s of [-1, 1]) { b.box({ size: [0.065, 2.12, 0.034], at: [s * 0.405, 0, 0.017], color: c }); b.box({ size: [0.055, 2.02, d], at: [s * 0.346, 0.02, d / 2], color: dim(c, 0.94) }); }
  b.box({ size: [0.875, 0.07, 0.036], at: [0, 2.08, 0.018], color: c }); b.box({ size: [0.64, 0.12, d], at: [0, 1.955, d / 2], color: dim(c, 0.94) }); b.box({ size: [0.64, 0.96, d], at: [0, 0.02, d / 2], color: dim(c, 0.94) });
  b.box({ size: [0.5, 0.68, 0.012], at: [0, 0.16, d + 0.004], color: dim(c, 0.84) }); b.box({ size: [0.44, 0.62, 0.014], at: [0, 0.19, d + 0.008], color: c }); b.box({ size: [0.7, 0.02, 0.07], at: [0, 0, 0.035], color: 0x6c5440 });
  b.box({ size: [0.04, 0.17, 0.012], at: [0.31, 0.97, 0.034], color: 0xa8a090 }); b.tube([[0.31, 1.08, 0.04], [0.31, 1.08, 0.075], [0.2, 1.08, 0.075]], 0.01, { sides: 5, color: 0xc8c4b8 });
  return end(b, 'home_porch_door', 0);
}
/** The long low shelf by the kitchen door: books that lean, papers nobody has sorted, and on top of it the family, with the light in the glass. */
export function home_low_shelf(rig) {
  const b = new Shaper(rig), w = 1.5, h = 1.0, d = 0.33, C = 0xe8e0d0, L = -w / 2, S = 0xa8a49c; for (const s of [-1, 1]) for (const z of [-1, 1]) b.box({ size: [0.05, 0.17, 0.05], at: [s * (w / 2 - 0.025), 0, z * (d / 2 - 0.03)], faces: 'xXzZ', color: C });
  for (const x of [L + 0.012, 0.01, -L - 0.012]) box(b, 0.024, h - 0.18, d - 0.01, x, 0.155, 0, C); box(b, w, h - 0.18, 0.012, 0, 0.155, -d / 2 + 0.006, 0xd0c8b8, { faces: 'Z' }); for (const [y, t] of [[0.15, 0.03], [0.575, 0.022], [h - 0.03, 0.03]]) box(b, y > 0.9 ? w + 0.03 : w - 0.03, t, d - (y > 0.9 ? -0.02 : 0.015), 0, y, 0, C, { faces: 'xXyYZ' }); box(b, w - 0.04, 0.06, 0.02, 0, 0.09, d / 2 - 0.02, dim(C, 0.95), { faces: 'yZ' });
  const COL = [0x5c8cc0, 0x782c3c, 0x2c3850, 0xd8c048, 0x343434, 0xc0b490, 0x2c6c50, 0xe0dccc, 0xa83c2c, 0x7898a8, 0x24304c, 0xd87c3c], books = (x, end2, y, tall, lean, k) => { for (let i = 0; x < end2; i++) { const t = 0.018 + 0.026 * rand(i * 3 + k), H = tall * (0.8 + 0.22 * rand(i * 5 + k)), a = lean * Math.min(1, i / 4); b.box({ size: [t, H, 0.19], at: [x + t / 2 + (a * H) / 2, y - Math.abs(a) * t * 0.4, 0.02], rot: [0, 0, a], faces: lean > 0 ? 'XYZ' : lean < 0 ? 'xYZ' : 'YZ', color: COL[Math.floor(rand(i * 7 + k) * 12)] }); x += t + 0.003; } };
  books(L + 0.05, -0.38, 0.185, 0.27, 0.24, 1); books(0.05, 0.3, 0.185, 0.3, 0, 11); books(0.34, 0.62, 0.185, 0.3, -0.22, 21); books(L + 0.04, -0.58, 0.6, 0.23, 0, 31); box(b, 0.17, 0.03, 0.2, -0.65, 0.84, 0.0, 0x1c1c20);
  for (let i = 0; i < 12; i++) b.box({ size: [0.019, 0.125, 0.13], at: [-0.55 + i * 0.0234, 0.597, 0.03], faces: 'YZ', color: [0xc8c8c4, 0x3c4450, 0x8c3c38, 0xd8d4c8, 0x4c7088][i % 5] }); // records, the small kind
  box(b, 0.022, 0.19, 0.16, -0.14, 0.597, 0.03, 0xe0b830); box(b, 0.12, 0.05, 0.15, -0.06, 0.597, 0.03, 0x4c98d8); b.cylinder({ r: 0.022, h: 0.15, sides: 6, at: [-0.18, 0.597, -0.02], color: 0x8c3828 }); for (const [x, y, c, r] of [[0.16, 0, 0xe8e4dc, 0.1], [0.16, 0.022, 0xd8d8d8, -0.12], [0.17, 0.042, 0xf0ece4, 0.05], [0.42, 0, 0xe08c3c, 0.2], [0.41, 0.016, 0xf0ece4, -0.1], [0.62, 0, 0x5c4c6c, 0], [0.62, 0.02, 0x343438, 0.14], [0.61, 0.04, 0x9c9088, 0]]) b.box({ size: [0.17, 0.018, 0.21], at: [x, 0.597 + y, 0.03], rot: [0, r, 0], faces: 'xXYZ', color: c }); box(b, 0.15, 0.02, 0.2, -0.13, 0.18, 0.02, 0xb8743c);
  // on top: frames, pewter, blue glass. All the pictures have the lamp in them.
  const frame = (x, w2, h2, c, t, k, z = 0.03) => { const m = Shaper.matrix([x, h + 0.004, z], [-0.2, t, 0]); b.box({ size: [w2, h2, 0.014], matrix: m, faces: 'xXYZ', color: c }); b.quad({ size: [w2 - 0.026, h2 - 0.026], at: [0, h2 / 2, 0.0085], matrix: m, tex: `photo_blank_${k}` }); b.quad({ size: [w2 * 0.3, h2 * 0.5], at: [w2 * 0.12, h2 * 0.56, 0.01], rot: [0, 0, -0.3], matrix: m, color: 0xf0e8d0, opacity: 0.35, transparent: true, emissive: 0.4 }); };
  frame(-0.54, 0.14, 0.1, 0xc09c40, 0.15, 0); frame(-0.27, 0.11, 0.16, 0x1c1c1c, 0.2, 1); frame(0.02, 0.09, 0.14, 0xa8a49c, 0, 2, 0.08); frame(0.27, 0.15, 0.2, 0xb8902c, -0.25, 3);
  b.lathe([[0.03, 0], [0.065, 0.04], [0.07, 0.07], [0.04, 0.1], [0.05, 0.11], [0, 0.13]], { sides: 7, at: [-0.39, h, -0.02], color: 0x24382c }); b.lathe([[0.04, 0], [0.035, 0.05], [0.045, 0.16], [0.07, 0.27], [0.06, 0.27], [0.03, 0.12]], { sides: 7, at: [0.0, h, -0.06], color: 0x2c6cb8, emissive: 0.12, shade: (p) => 0.75 + 0.5 * rand(Math.round(p.y * 30) + Math.round(p.x * 60)) });
  for (const [x, hh, r] of [[-0.12, 0.11, 0.036], [0.12, 0.11, 0.034], [0.42, 0.19, 0.045], [0.5, 0.18, 0.045], [0.58, 0.1, 0.028]]) b.lathe([[r * 0.8, 0], [r * 0.35, hh * 0.15], [r * 0.6, hh * 0.45], [r, hh], [r * 0.8, hh], [r * 0.4, hh * 0.5]], { sides: 6, at: [x, h, x > 0.4 ? -0.03 : 0.0], color: S, shade: (p) => 0.75 + 0.45 * Math.sin(p.x * 60 + p.y * 9) ** 2 });
  b.lathe([[0.025, 0], [0.05, 0.05], [0.055, 0.06], [0.045, 0.05], [0, 0.015]], { sides: 7, at: [0.67, h, 0.03], color: 0x8cb0dc }); b.box({ size: [0.11, 0.022, 0.03], at: [0.47, h, 0.1], rot: [0, 0.6, 0], color: 0x18181c });
  // a woven picture, hung a little too low to be seen past
  box(b, 0.13, 0.36, 0.008, 0.38, 1.27, -d / 2 + 0.008, 0x20222c); for (const [y, hh, c] of [[1.3, 0.05, 0x3c5c9c], [1.35, 0.05, 0xd0a468], [1.4, 0.06, 0x9c4c38], [1.55, 0.03, 0xd8d4c8]]) b.quad({ size: [0.1, hh], at: [0.38, y + hh / 2, -d / 2 + 0.0135], color: c });
  return end(b, 'home_low_shelf', 0.15);
}
/** A refrigerator no higher than a table, with a radio on it. */
export function home_short_fridge(rig) {
  const b = new Shaper(rig), w = 0.48, h = 0.83, M = 'metal_fridge'; box(b, w, h - 0.09, 0.46, 0, 0.05, -0.02, 0xe0dcd0, { tex: M, faces: 'xXZ' }); box(b, w - 0.05, 0.05, 0.4, 0, 0, -0.02, 0x1c1a18, { faces: 'xXZ' }); box(b, w + 0.01, 0.04, 0.5, 0, h - 0.04, 0, 0xece8dc, { faces: 'xXyYZ' });
  b.slab(w - 0.004, h - 0.12, 0.012, 0.02, { at: [0, 0.065, 0.21], tex: M, color: 0xe8e4d8, seg: [2, 3], swell: 0.008 }); box(b, 0.025, 0.15, 0.02, -w / 2 + 0.05, 0.54, 0.24, 0xb8b8b0);
  b.lathe([[0.15, 0], [0.175, 0.025, 0xb8bcc0], [0.18, 0.03], [0.175, 0.105], [0.165, 0.112, 0xb8bcc0], [0.12, 0.125, 0x2c2c30], [0, 0.125, 0x2c2c30]], { sides: 14, pow: 3.4, sz: 0.62, at: [0, h, 0.02], color: 0x1c1c20 }); b.box({ size: [0.09, 0.04, 0.012], at: [0, h + 0.045, 0.126], color: 0x3c4448 }); for (const s of [-1, 1]) b.cylinder({ r: 0.032, h: 0.012, sides: 9, at: [s * 0.1, h + 0.065, 0.118], rot: OUT, color: 0x34343a }); b.tube([[0.1, h + 0.12, -0.05], [-0.12, h + 0.34, -0.09]], 0.004, { sides: 3, color: 0xb8bcc0 });
  return end(b, 'home_short_fridge', 0.2);
}
export function home_dining_table(rig) {
  const b = new Shaper(rig), w = 1.5, d = 0.85, y = 0.74; box(b, w, 0.035, d, 0, y - 0.035, 0, 0xf0c898, { tex: 'pine_boards', faces: 'xXyYzZ' }); box(b, w - 0.16, 0.09, d - 0.16, 0, y - 0.125, 0, 0xc89868, { tex: PINE, faces: 'xXzZ' }); for (const s of [-1, 1]) for (const t of [-1, 1]) b.box({ size: [0.065, y - 0.04, 0.065], at: [s * (w / 2 - 0.09), 0, t * (d / 2 - 0.09)], tex: PINE, color: 0xe0b888 });
  b.quad({ size: [0.36, d + 0.0], at: [0, y + 0.004, 0], rot: FLAT, color: 0x9c3030 }); b.quad({ size: [0.28, d], at: [0, y + 0.007, 0], rot: FLAT, color: 0xe0d8c4 }); b.lathe([[0.07, 0], [0.16, 0.06], [0.15, 0.06], [0, 0.015]], { sides: 11, at: [0, y + 0.007, 0], color: 0x5c7c84 }); for (let i = 0; i < 4; i++) b.lathe([[0, 0], [0.035, 0.03], [0, 0.066]], { sides: 7, at: [Math.sin(i * 1.7) * 0.055, y + 0.035, Math.cos(i * 1.7) * 0.055], color: i % 2 ? 0xa83020 : 0xc88c34 });
  for (const [x, z] of [[-0.45, 0.22], [0.45, -0.22]]) b.lathe([[0.06, 0], [0.11, 0.012], [0.1, 0.014], [0, 0.006]], { sides: 11, at: [x, y, z], color: 0xe8e4d8 }); return end(b, 'home_dining_table', 0.2);
}
/** A tall clock, thin at the waist. It has been told the same time as the others. */
export function home_tall_clock(rig) {
  const b = new Shaper(rig), c = 0xb0b8b0, d = 0.24; box(b, 0.44, 0.44, d, 0, 0, 0, c); b.surf(1, 8, (u, v) => { const w = 0.15 + 0.07 * Math.sin(v * PI) ** 1.4; return [(u * 2 - 1) * w, 0.44 + v * 0.98, d / 2 - 0.02]; }, { color: dim(c, 1.05), w: 0.4, h: 1 }); for (const s of [-1, 1]) b.surf(1, 8, (u, v) => { const w = 0.15 + 0.07 * Math.sin(v * PI) ** 1.4; return [s * w, 0.44 + v * 0.98, lerp(s * (d / 2 - 0.02), -s * (d / 2 - 0.02), u)]; }, { color: dim(c, 0.9), w: 0.2, h: 1 });
  b.cylinder({ r: 0.23, h: d - 0.02, sides: 14, at: [0, 1.62, -d / 2 + 0.01], rot: OUT, color: c }); b.lathe([[0.185, 0], [0.18, 0.012], [0.165, 0.004]], { sides: 14, at: [0, 1.62, d / 2 - 0.008], rot: OUT, color: 0xb08c48 }); b.poly(Array.from({ length: 14 }, (_, i) => [Math.sin(-(i / 14) * TAU) * 0.166, 1.62 + Math.cos((i / 14) * TAU) * 0.166, d / 2 + 0.002]), { tex: 'clock_face', fit: [0, 1.62, 0.34, 0.34] }); b.surf(6, 1, (u, v) => [(u - 0.5) * 0.4, 1.83 + v * 0.13 * Math.sin(u * PI), 0], { color: dim(c, 1.1), w: 0.4, h: 0.1, doubleSide: true });
  const h = (turn, L, w) => b.quad({ size: [w, L], at: [Math.sin(turn * TAU) * L * 0.4, 1.62 + Math.cos(turn * TAU) * L * 0.4, d / 2 + 0.006], rot: [0, 0, -turn * TAU], color: 0x1c1814 }); h(3.78 / 12, 0.1, 0.012); h(47 / 60, 0.15, 0.008); return end(b, 'home_tall_clock', 0.2);
}

// ---- bedroom --------------------------------------------------------------------------------------------------------

/** White chest of drawers: two and two, then four wide, on round feet. A red horse on top. */
export function home_chest(rig) {
  const b = new Shaper(rig), w = 0.78, h = 1.14, f = 0.185, c = 0xeae6da; box(b, w - 0.03, h - 0.09, 0.38, 0, 0.07, -0.01, dim(c, 0.92), { faces: 'xXyZ' }); box(b, w, 0.026, 0.42, 0, h - 0.026, 0, c); for (const s of [-1, 1]) for (const z of [-0.14, 0.14]) b.lathe([[0.025, 0], [0.042, 0.03], [0.03, 0.07]], { sides: 7, at: [s * 0.33, 0, z], color: c });
  for (let i = 0; i < 2; i++) for (const s of [-1, 1]) { const y = 0.79 + i * 0.158; box(b, 0.355, 0.146, 0.014, s * 0.182, y, f, c); knob(b, s * 0.182, y + 0.073, f + 0.013, 0xf8f4ea); } for (let i = 0; i < 4; i++) { const y = 0.09 + i * 0.174; box(b, 0.72, 0.162, 0.014, 0, y, f, c); for (const s of [-1, 1]) knob(b, s * 0.23, y + 0.08, f + 0.013, 0xf8f4ea); }
  const R = 0xb42c1c; b.box({ size: [0.1, 0.05, 0.035], at: [-0.24, h + 0.045, 0.02], color: R }); for (const x of [-0.28, -0.2]) b.box({ size: [0.02, 0.05, 0.032], at: [x, h, 0.02], color: R }); b.box({ size: [0.035, 0.07, 0.028], at: [-0.2, h + 0.08, 0.02], rot: [0, 0, -0.3], color: R }); b.box({ size: [0.05, 0.028, 0.026], at: [-0.175, h + 0.13, 0.02], color: R }); box(b, 0.03, 0.02, 0.037, -0.24, h + 0.08, 0.02, 0x3c6c9c, { faces: 'YZ' });
  box(b, 0.14, 0.17, 0.014, -0.02, h, -0.04, 0x9c8c74, { rot: [-0.15, 0, 0] }); b.quad({ size: [0.1, 0.12], at: [-0.02, h + 0.085, -0.043], rot: [-0.15, 0, 0], tex: 'portrait_empty' }); b.lathe([[0.06, 0], [0.09, 0.012], [0, 0.006]], { sides: 10, at: [0.03, h, 0.1], color: 0xa8acac }); for (const [x, s, k] of [[0.2, 0.07, 0xd8d0c0], [0.29, 0.06, 0x7c8c94]]) box(b, s, s, s, x, h, 0, k); return end(b, 'home_chest');
}
/** Gold frame, lying on its side. */
export function home_gold_mirror(rig, { size: [w, h] = [0.68, 0.5] } = {}) { const b = new Shaper(rig); for (const s of [-1, 1]) { box(b, 0.055, h, 0.025, s * (w / 2 - 0.0275), -h / 2, 0.0125, 0xa88444); box(b, w - 0.11, 0.055, 0.025, 0, s > 0 ? h / 2 - 0.055 : -h / 2, 0.0125, 0xb49050); } mirrorGlass(b, w - 0.1, h - 0.1, 0, 0.01); return end(b, 'home_gold_mirror', 0); }
export function home_tall_mirror(rig) { const b = new Shaper(rig); box(b, 0.36, 1.5, 0.014, 0, 0, 0.007, 0x4c5454); mirrorGlass(b, 0.35, 1.48, 0.75, 0.024, { seg: [3, 8] }); return end(b, 'home_tall_mirror', 0); }
/** Clothes on a rail with wheels, and a duvet rolled up below. */
export function home_clothes_rail(rig) {
  const b = new Shaper(rig), w = 0.84; for (const s of [-1, 1]) { b.tube([[s * (w / 2 - 0.02), 0.05, 0], [s * (w / 2 - 0.02), 1.5, 0]], 0.013, { sides: 5, color: 0x26262a }); b.box({ size: [0.03, 0.03, 0.4], at: [s * (w / 2 - 0.02), 0.05, 0], color: 0x1c1c20 }); for (const z of [-0.18, 0.18]) b.box({ size: [0.02, 0.05, 0.045], at: [s * (w / 2 - 0.02), 0, z], color: 0x141416 }); }
  b.tube([[-w / 2, 1.5, 0], [w / 2, 1.5, 0]], 0.014, { sides: 6, color: 0xb0b4b4 }); b.tube([[-w / 2 + 0.02, 0.14, 0], [w / 2 - 0.02, 0.14, 0]], 0.011, { sides: 5, color: 0x26262a });
  [[-0.33, 0x8c2c30, 0.8, 'gingham'], [-0.25, 0x1c1c24, 0.85], [-0.17, 0x8c2c34, 0.55], [-0.09, 0x202430, 0.8], [-0.01, 0x18181c, 0.9], [0.07, 0x26262e, 0.78], [0.15, 0x141418, 0.86], [0.23, 0x2c3438, 0.8], [0.31, 0x8c9090, 0.75, 'towel']].forEach(([x, c, L, tex], i) => b.surf(8, 3, (u, v) => { const a = u * TAU, k = lerp(1, 0.55, smooth(0.7, 1, v)); return [x + Math.sin(a) * lerp(0.045, 0.02, v) + 0.008 * Math.sin(a * 3 + i) * (1 - v), lerp(1.45 - L, 1.45 - 0.06 * Math.abs(Math.cos(a)), v), Math.cos(a) * 0.19 * k]; }, { color: c, tex: tex ?? null, w: 0.5, h: L, shade: (p, u) => 0.8 + 0.25 * Math.sin(u * 19 + i) }));
  b.lathe([[0, 0], [0.13, 0.02], [0.15, 0.18], [0.13, 0.36], [0, 0.38]], { sides: 9, at: [-0.05, 0.3, 0], rot: [0, 0, -PI / 2], color: 0xe4e0d8 }); box(b, 0.2, 0.12, 0.24, -0.23, 0.155, 0, 0xb8b4a8); return end(b, 'home_clothes_rail', 0.1);
}
export function home_wardrobe(rig) { const b = new Shaper(rig), h = 1.84; box(b, 0.58, h - 0.06, 0.5, 0, 0.06, 0, 0xe0dcd0, { faces: 'xXYZ' }); box(b, 0.56, 0.06, 0.46, 0, 0, 0, 0xb8b4a8, { faces: 'xXZ' }); box(b, 0.572, h - 0.075, 0.016, 0, 0.066, 0.256, 0xece8de); box(b, 0.012, 0.16, 0.02, -0.24, 0.95, 0.27, 0xa8aca8); box(b, 0.24, 0.1, 0.2, 0.1, h, 0.05, 0x2c5c9c); b.box({ size: [0.26, 0.03, 0.2], at: [-0.12, h, 0.02], rot: [0, 0.2, 0], color: 0xd8d0c0 }); b.box({ size: [0.24, 0.02, 0.18], at: [-0.12, h + 0.03, 0.02], rot: [0, -0.1, 0], color: 0xb8b0a0 }); return end(b, 'home_wardrobe'); }
/** A brown door behind the wardrobe. It is not for going through. */
export function home_closet_door(rig, { width = 0.84 } = {}) { const b = new Shaper(rig), w = width, h = 1.98; b.quad({ size: [w - 0.12, h], at: [0, h / 2, 0.012], seg: [2, 4], tex: 'pine_boards', color: 0x94683c, uv: 'tile' }); for (const s of [-1, 1]) box(b, 0.065, h, 0.028, s * (w / 2 - 0.0325), 0, 0.014, WHITE); box(b, w, 0.065, 0.028, 0, h, 0.014, WHITE); knob(b, 0.28, 1.0, 0.014, 0xb0a070); return end(b, 'home_closet_door', 0); }
/** A blind pulled all the way down. `ruffle` adds the olive frill over it. */
export function home_blind(rig, { size: [w, h] = [1.1, 1.2], ruffle = false } = {}) {
  const b = new Shaper(rig); b.quad({ size: [w, h], at: [0, 0, 0.028], seg: [3, 3], tex: 'blind_stars', uv: 'tile', emissive: 0.12 }); b.cylinder({ r: 0.018, h: w, sides: 6, at: [w / 2, h / 2, 0.022], rot: [0, 0, PI / 2], caps: 'tb', color: 0xd8d4c8 }); box(b, w, 0.02, 0.014, 0, -h / 2 - 0.01, 0.028, 0xd8d4c8);
  if (ruffle) { b.tube([[-w / 2 - 0.08, h / 2 + 0.13, 0.05], [w / 2 + 0.08, h / 2 + 0.13, 0.05]], 0.012, { sides: 5, color: 0xc8bc9c }); b.surf(36, 3, (u, v) => [lerp(-w / 2 - 0.06, w / 2 + 0.06, u), h / 2 + lerp(-0.1, 0.19, v) + 0.012 * Math.sin(u * 50), 0.07 + Math.sin(u * 72) * 0.022 * (1.2 - v)], { color: 0x5c6430, w: 1, h: 0.3, doubleSide: true, shade: (p, u, v) => 0.78 + 0.25 * Math.sin(u * 72) }); }
  return end(b, 'home_blind', 0);
}
/** A green glass bottle, knee high, with magnolias that will never open further. */
export function home_demijohn(rig) {
  const b = new Shaper(rig); b.lathe([[0.1, 0], [0.16, 0.06], [0.165, 0.16], [0.11, 0.27], [0.035, 0.33], [0.035, 0.4], [0.042, 0.41]], { sides: 11, color: 0x1c2c24, shade: (p, u) => 0.8 + 0.6 * Math.max(0, Math.sin(u * TAU + 0.5)) ** 6 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, x = Math.sin(a) * 0.12, z = Math.cos(a) * 0.1, y = 0.66 + rand(i) * 0.18; b.tube([[0, 0.38, 0], [x * 0.4, 0.55, z * 0.4], [x, y, z]], 0.006, { sides: 3, color: 0x4c3828 }); for (let k = 0; k < 5; k++) { const t = (k / 5) * TAU, s = Math.sin(t), c = Math.cos(t); b.face([[x, y, z], [x + s * 0.035 + c * 0.02, y + 0.025, z + c * 0.035 - s * 0.02], [x + s * 0.06, y + 0.045, z + c * 0.06], [x + s * 0.035 - c * 0.02, y + 0.025, z + c * 0.035 + s * 0.02]], { w: 0.05, h: 0.05, color: 0xece4e0, doubleSide: true }); } } return end(b, 'home_demijohn');
}
/** Double bed nobody has made: white cotton, a grey wool blanket thrown over the end, and a headboard the colour of night. */
export function home_double_bed(rig, { size: [w, L] = [1.5, 2.05] } = {}) {
  const b = new Shaper(rig), z0 = -L / 2, top = 0.52; box(b, w, 0.98, 0.1, 0, 0, z0 + 0.05, 0x181c30, { faces: 'xXYZ' }); b.surf(8, 1, (u, v) => [(u - 0.5) * w, 0.55 + v * 0.42, z0 + 0.105 + 0.012 * Math.sin(v * PI)], { color: 0x202640, w, h: 0.4 }); box(b, w - 0.04, 0.3, L - 0.12, 0, 0.04, 0.05, 0x3c342c, { faces: 'xXZ' });
  const H = (x, z) => 0.03 * Math.sin(x * 5 + z * 3) + 0.022 * Math.sin(z * 9 - x * 4) + 0.03 * Math.exp(-((x + 0.35) ** 2 + (z - 0.1) ** 2) * 6);
  b.surf(12, 12, (u, v) => { const x = (u - 0.5) * (w + 0.06), z = lerp(L / 2, z0 + 0.42, v), e = Math.min(u, 1 - u, v * 1.2) * 12, r = smooth(0, 1, e); return [x, lerp(0.2, top + H(x, z), r), z]; }, { color: 0xdcd8d0, tex: 'sheet', w, h: L, shade: (p, u, v) => 0.86 + 0.16 * Math.sin(u * 23 + v * 9) * Math.sin(v * 17) });
  for (const s of [-1, 1]) cushion(b, s * 0.36, top + 0.06, z0 + 0.34, 0.6, 0xe8e4dc, [-1.25, 0, s * 0.06], { sz: 1, tex: 'pillow' });
  b.surf(9, 8, (u, v) => { const x = lerp(-w / 2 - 0.035, w * 0.22, u) + 0.06 * v, z = lerp(L / 2 - 0.03, 0.15 + 0.25 * u, v), e = Math.min(u * 9, 1), r = smooth(0, 1, e); return [x, lerp(0.26, top + 0.028 + H(x, z), r), z]; }, { tex: 'blanket_grey', w: 1.1, h: 0.9, doubleSide: true }); return end(b, 'home_double_bed', 0.2);
}
/** Bedside table and its lamp. `kind` 0: two books and a pair of scissors. 1: a radio that knows what time it is not. */
export function home_bedside(rig, { kind = 0, on = true } = {}) {
  const b = new Shaper(rig), y = 0.52; box(b, 0.38, y - 0.08, 0.32, 0, 0.05, 0, 0xc89868, { tex: PINE, faces: 'xXZ' }); box(b, 0.4, 0.03, 0.36, 0, y - 0.03, 0, 0xf0c898, { tex: PINE }); box(b, 0.36, 0.05, 0.3, 0, 0, 0, 0x5c4028, { faces: 'xXZ' }); for (const yy of [0.07, 0.29]) { box(b, 0.34, 0.19, 0.012, 0, yy, 0.166, 0xe0b080, { tex: PINE }); knob(b, 0, yy + 0.095, 0.178, 0x8c5424, 0.012); }
  const X = kind ? 0.08 : -0.06, Z = -0.06; b.lathe([[0.06, 0], [0.055, 0.015], [0.012, 0.03], [0.008, 0.06], [0.008, 0.34]], { sides: 8, at: [X, y, Z], color: 0x3c444c });
  if (kind) { box(b, 0.15, 0.1, 0.1, -0.1, y, -0.05, 0x7c8088); b.quad({ size: [0.09, 0.03], at: [-0.1, y + 0.06, 0.002], color: 0x4c8cf0, emissive: 1 }); b.tube([[-0.16, y + 0.1, -0.06], [-0.18, y + 0.32, -0.08]], 0.003, { sides: 3, color: 0xb0b4b4 }); b.lathe([[0.024, 0], [0.026, 0.12], [0.008, 0.14], [0, 0.17]], { sides: 7, at: [-0.03, y, 0.1], color: WHITE }); b.lathe([[0.03, 0], [0.03, 0.04, 0x4c4c50], [0, 0.05, 0x4c4c50]], { sides: 7, at: [0.07, y, 0.1], color: 0xd8c8b0 }); }
  else { b.box({ size: [0.2, 0.03, 0.14], at: [0.05, y, 0.08], rot: [0, 0.25, 0], color: 0x2c4c7c, per: { X: { color: 0xe8e4d4 }, Z: { color: 0xe8e4d4 } } }); b.box({ size: [0.13, 0.022, 0.19], at: [0.12, y, -0.05], rot: [0, -0.2, 0], color: 0x3c8c94 }); for (const s of [-1, 1]) { b.box({ size: [0.02, 0.008, 0.12], at: [0.04 + s * 0.012, y + 0.031, 0.06], rot: [0, s * 0.18, 0], color: 0xb0b4b8 }); b.lathe([[0.022, 0], [0.012, 0.008]], { sides: 7, at: [0.04 + s * 0.03, y + 0.031, 0.13], color: 0xe07c1c, doubleSide: true }); } }
  b.lathe([[0.105, 0.32, 0x141416], [0.05, 0.45, 0x202024]], { sides: 11, at: [X, y, Z] }); const g = b.done({ ground: 0.15, name: 'home_bedside' }), l = new Shaper(rig); l.lathe([[0.1, 0.323, 0xffe8b0], [0.047, 0.449, 0xfff4d0]], { sides: 11, inside: true, at: [X, y, Z], emissive: 1 }); l.lathe([[0, 0.33], [0.026, 0.36], [0, 0.41]], { sides: 6, at: [X, y, Z], color: 0xfffbe8, emissive: 1 }); const m = l.build().children[0]; m.userData.off = 0.3; g.add(m); return lit(g, [m], on, { off: 0.3 });
}
/** Light birch wardrobe doors set in the wall, with orange handles. */
export function home_birch_doors(rig, { width = 0.96 } = {}) {
  const b = new Shaper(rig), n = 2, w = width / n, c = 0xe8cc98, h = 2.1; for (let i = 0; i < n; i++) { const x = -width / 2 + w * (i + 0.5); box(b, w - 0.012, h, 0.022, x, 0.02, 0.011, c); for (const [y, k] of [[0.1, 0.82], [1.06, 0.98]]) { b.quad({ size: [w - 0.13, k], at: [x, y + k / 2, 0.026], color: 0xb89458 }); b.quad({ size: [w - 0.16, k - 0.03], at: [x, y + k / 2, 0.03], seg: [6, 1], color: 0xecd09c, shade: (p, u) => 0.94 + 0.06 * Math.sin(u * 40) }); } box(b, 0.022, 0.13, 0.03, x + (i ? -1 : 1) * (w / 2 - 0.04), 0.95, 0.036, 0xb8682c); } return end(b, 'home_birch_doors', 0);
}
export function home_low_bench(rig, { clothes = 0x28304c } = {}) { const b = new Shaper(rig); box(b, 0.46, 0.03, 0.27, 0, 0.36, 0, 0xf0b880, { tex: PINE, faces: 'xXyYzZ' }); for (const s of [-1, 1]) { b.box({ size: [0.03, 0.36, 0.23], at: [s * 0.18, 0, 0], tex: PINE, color: 0xd8a068 }); } if (clothes) b.surf(6, 5, (u, v) => { const r = 1 - (Math.abs(u - 0.5) * 2) ** 4; return [(u - 0.5) * 0.4, 0.39 + 0.05 * r * Math.sin(v * PI) + 0.012 * Math.sin(u * 13), (0.5 - v) * 0.26]; }, { color: clothes, w: 0.4, h: 0.3, doubleSide: true }); return end(b, 'home_low_bench'); }
/** Four white spots on a bent rail. Off: nobody uses the big light. */
export function home_spots(rig, { on = false } = {}) {
  const b = new Shaper(rig); b.lathe([[0.05, -0.03], [0.055, 0]], { sides: 9, color: 0xe4e4e0 }); b.surf(1, 12, (u, v) => [0.06 * Math.sin(v * TAU) + (u - 0.5) * 0.02, -0.05, (v - 0.5) * 0.8], { color: 0xb0b4b8, w: 0.02, h: 0.8, doubleSide: true }); for (let i = 0; i < 4; i++) { const v = (i + 0.5) / 4; b.lathe([[0.02, 0], [0.035, 0.05], [0.032, 0.1]], { sides: 8, at: [0.06 * Math.sin(v * TAU), -0.055, (v - 0.5) * 0.8], rot: [PI - 0.35, 0, i % 2 ? 0.5 : -0.5], color: 0xf0eee8 }); }
  const g = b.done({ name: 'home_spots' }), l = new Shaper(rig); for (let i = 0; i < 4; i++) { const v = (i + 0.5) / 4, m = Shaper.matrix([0.06 * Math.sin(v * TAU), -0.055, (v - 0.5) * 0.8], [PI - 0.35, 0, i % 2 ? 0.5 : -0.5]); l.lathe([[0.031, 0.098], [0, 0.1]], { sides: 8, matrix: m, color: 0xfff4dc, emissive: 1 }); } const m = l.build().children[0]; g.add(m); return lit(g, [m], on);
}

// ---- the smaller bedroom --------------------------------------------------------------------------------------------

/** Narrow bed, made, with too many squares on the blanket. */
export function home_single_bed(rig) {
  const b = new Shaper(rig), w = 0.9, L = 1.95, z = L / 2; for (const [s, h] of [[-1, 0.86], [1, 0.56]]) { box(b, w, h - 0.12, 0.035, 0, 0.12, s * (z - 0.02), 0xe0b078, { tex: PINE, faces: 'xXYzZ' }); for (const x of [-1, 1]) b.box({ size: [0.06, h + 0.05, 0.05], at: [x * (w / 2 - 0.03), 0, s * (z - 0.025)], tex: PINE, color: 0xf0c890 }); } box(b, w - 0.05, 0.16, L - 0.1, 0, 0.2, 0, 0xd0a068, { tex: PINE, faces: 'xX' }); b.box({ size: [w - 0.06, 0.14, L - 0.1], at: [0, 0.34, 0], taper: 0.98, tex: 'sheet', color: 0xe8e4dc });
  b.surf(8, 6, (u, v) => { const x = (u - 0.5) * (w + 0.02), e = smooth(0, 1, Math.min(u, 1 - u) * 9); return [x, lerp(0.24, 0.5 + 0.008 * Math.sin(v * 21 + u * 5), e), lerp(z - 0.06, -0.42, v)]; }, { tex: 'fabric_blanket_b', w: 1, h: 1.4 }); cushion(b, 0, 0.56, -z + 0.3, 0.6, 0xf0ece4, [-1.35, 0, 0], { tex: 'pillow' }); return end(b, 'home_single_bed', 0.2);
}
/** Pine table by the window, with a lamp and somebody's unfinished drawing. */
export function home_desk(rig, { on = true } = {}) {
  const b = new Shaper(rig), w = 1.0, d = 0.55, y = 0.73; box(b, w, 0.03, d, 0, y - 0.03, 0, 0xf4cc98, { tex: 'pine_boards', faces: 'xXyYzZ' }); box(b, w - 0.12, 0.09, d - 0.12, 0, y - 0.12, 0, 0xd8a870, { tex: PINE, faces: 'xXzZ' }); for (const s of [-1, 1]) for (const t of [-1, 1]) b.box({ size: [0.05, y - 0.03, 0.05], at: [s * (w / 2 - 0.05), 0, t * (d / 2 - 0.05)], tex: PINE, color: 0xe8bc84 });
  b.box({ size: [0.3, 0.003, 0.21], at: [0.05, y, 0.1], rot: [0, 0.15, 0], faces: 'Y', color: 0xf0ece0 }); b.quad({ size: [0.12, 0.09], at: [0.05, y + 0.005, 0.1], rot: [-PI / 2, 0, 0.15], color: 0x9cb0c0 }); for (const [x, c] of [[0.24, 0xc83c2c], [0.27, 0x3c6cb0], [0.3, 0xd8b030]]) b.box({ size: [0.007, 0.007, 0.16], at: [x, y, 0.08], rot: [0, x * 4 - 1, 0], color: c }); b.cylinder({ r: 0.035, h: 0.1, sides: 7, at: [0.38, y, -0.12], color: 0x5c7c84 });
  b.lathe([[0.065, 0], [0.06, 0.02], [0, 0.025]], { sides: 9, at: [-0.34, y, -0.1], color: 0x2c4468 }); b.tube([[-0.34, y + 0.02, -0.1], [-0.38, y + 0.24, -0.12], [-0.24, y + 0.38, -0.05]], 0.008, { sides: 4, color: 0x2c4468 }); b.lathe([[0.075, 0], [0.03, 0.09], [0, 0.1]], { sides: 9, at: [-0.21, y + 0.3, -0.03], color: 0x34507c, doubleSide: true });
  const g = b.done({ ground: 0.15, name: 'home_desk' }), l = new Shaper(rig); l.lathe([[0, 0.012], [0.035, 0.02], [0, 0.05]], { sides: 7, at: [-0.21, y + 0.29, -0.03], color: 0xfff0c8, emissive: 1 }); const m = l.build().children[0]; g.add(m); return lit(g, [m], on);
}
export function home_bookcase(rig) {
  const b = new Shaper(rig), w = 0.7, h = 1.3, d = 0.25; for (const s of [-1, 1]) b.box({ size: [0.022, h, d], at: [s * (w / 2 - 0.011), 0, 0], tex: PINE, color: 0xecc48c }); box(b, w - 0.04, h, 0.01, 0, 0, -d / 2 + 0.006, 0x9c7448, { faces: 'Z', tex: PINE }); for (const y of [0.05, 0.36, 0.67, 0.98, h - 0.02]) box(b, w - 0.044, 0.02, d - 0.01, 0, y, 0.002, 0xecc48c, { tex: PINE });
  for (const y of [0.38, 0.69]) b.quad({ size: [0.6, 0.24], at: [0, y + 0.12, 0.05], tex: 'book_spines' }); for (let i = 0; i < 5; i++) b.box({ size: [0.09, 0.1 + rand(i) * 0.1, 0.1], at: [-0.24 + i * 0.12, 0.07, 0.02], color: [0xb8503c, 0x4c6c9c, 0xd8b04c, 0x5c8458, 0x9c8c78][i] }); // a wooden elephant, a globe
  b.lathe([[0, -0.08], [0.057, -0.057], [0.08, 0], [0.057, 0.057], [0, 0.08]], { sides: 10, at: [-0.16, 1.11, 0], color: 0x3c6c94 }); b.box({ size: [0.1, 0.07, 0.06], at: [0.14, 1.04, 0], color: 0xb0885c }); for (const x of [0.11, 0.17]) b.box({ size: [0.025, 0.04, 0.05], at: [x, 1.0, 0], color: 0xa07848 }); b.tube([[0.19, 1.09, 0], [0.23, 1.07, 0], [0.235, 1.01, 0]], 0.012, { sides: 4, color: 0xb0885c }); return end(b, 'home_bookcase');
}

// ---- the cellar -----------------------------------------------------------------------------------------------------

export function home_shoe_shelf(rig) {
  const b = new Shaper(rig), w = 0.74, h = 1.42, d = 0.34; for (const s of [-1, 1]) b.box({ size: [0.03, h, d], at: [s * (w / 2 - 0.015), 0, 0], tex: 'wood_dark', color: 0x9c7060 }); box(b, w, h, 0.012, 0, 0, -d / 2 + 0.006, 0x2c1c14, { faces: 'Z' }); for (const y of [0.06, 0.36, 0.7, 1.04, h - 0.03]) box(b, w - 0.05, 0.025, d - 0.01, 0, y, 0, y > 1.3 ? 0x7c5848 : 0xb08050, { tex: 'wood_dark' });
  for (let i = 0; i < 12; i++) { const y = [0.085, 0.385, 0.725][(i / 4) | 0], x = -0.26 + (i % 4) * 0.17, c = [0xd8a81c, 0x24242a, 0xb0b4b8, 0x4c3828, 0x2c4c7c, 0x1c1c20][(i * 5) % 6]; b.box({ size: [0.09, 0.11, 0.1], at: [x, y, -0.02], color: c }); b.box({ size: [0.085, 0.06, 0.13], at: [x, y, 0.09], taper: 0.85, color: dim(c, 1.15) }); }
  box(b, 0.3, 0.12, 0.26, -0.15, 1.065, 0, 0xd8d4cc); box(b, 0.2, 0.16, 0.24, 0.18, 1.065, 0, 0x34383c); box(b, 0.36, 0.13, 0.16, 0.12, h - 0.005, 0, 0x1c1c1c); b.quad({ size: [0.28, 0.04], at: [0.12, h + 0.06, 0.082], color: 0xd8b820 }); b.lathe([[0.1, 0], [0.11, 0.03], [0, 0.03]], { sides: 9, at: [-0.22, h - 0.005, 0], color: 0x3c6cb0 }); return end(b, 'home_shoe_shelf', 0.2);
}
/** Blue wooden crates and what leans on them. */
export function home_crates(rig) {
  const b = new Shaper(rig), B = 0x3468a0; for (const [x, y, t] of [[0, 0, 0], [0.03, 0.31, 0.12]]) { b.box({ size: [0.56, 0.3, 0.38], at: [x, y, 0], rot: [0, t, 0], faces: 'xXzZ', color: B, shade: (p) => 0.85 + 0.2 * Math.sin(p.y * 40) }); b.box({ size: [0.5, 0.28, 0.33], at: [x, y + 0.01, 0], rot: [0, t, 0], faces: 'Y', color: 0x1c1814 }); for (const k of [0.07, 0.17]) b.quad({ size: [0.5, 0.025], at: [x + Math.sin(t) * 0.196, y + k, Math.cos(t) * 0.196], rot: [0, t, 0], color: 0x1c3450 }); } for (let i = 0; i < 4; i++) b.box({ size: [0.05, 0.03, 0.34], at: [-0.12 + i * 0.09, 0.59, 0.02], rot: [0.06, 0.2 * i, 0], color: 0x9c6c40 }); return end(b, 'home_crates', 0.1);
}
/** A grey box, a red button and a green one, and all the cables of the house. */
export function home_meter(rig) {
  const b = new Shaper(rig), G = 0xc8c0ac; box(b, 0.4, 0.26, 0.09, -0.32, 0.22, 0.045, 0xb0a890); for (let i = 0; i < 10; i++) b.cylinder({ r: 0.018, h: 0.03, sides: 7, at: [-0.47 + (i % 5) * 0.075, 0.41 - ((i / 5) | 0) * 0.07, 0.088], rot: OUT, color: 0xe8e4d8 }); b.quad({ size: [0.1, 0.05], at: [-0.32, 0.27, 0.092], color: 0x2c3030 });
  box(b, 0.2, 0.28, 0.1, 0.2, -0.16, 0.05, G); for (const [y, c] of [[0.05, 0xc82820], [-0.02, 0x2c8c4c]]) b.cylinder({ r: 0.018, h: 0.018, sides: 8, at: [0.14, y, 0.1], rot: OUT, color: c }); box(b, 0.16, 0.24, 0.12, 0.36, 0.22, 0.06, 0x5c5c58); for (let i = 0; i < 4; i++) b.tube([[-0.12 + i * 0.012, 0.3 + i * 0.012, 0.012], [0.12 + i * 0.03, 0.2 + i * 0.012, 0.012], [0.14 + i * 0.03, 0.12, 0.012]], 0.006, { sides: 3, color: 0xdcd4c0 }); for (let i = 0; i < 2; i++) b.tube([[0.34 + i * 0.02, 0.22, 0.012], [0.34 + i * 0.02, -0.7, 0.012]], 0.007, { sides: 3, color: 0xb8b09c }); box(b, 0.03, 0.2, 0.03, 0.22, -0.5, 0.015, 0x1c1c1c); box(b, 0.022, 0.05, 0.022, 0.22, -0.55, 0.015, 0xd85c1c); return end(b, 'home_meter', 0);
}
/** A round lamp like a moon that somebody hung on the wall. */
export function home_moon(rig, { on = true } = {}) { const b = new Shaper(rig); b.lathe([[0.17, 0], [0.17, 0.03]], { sides: 16, rot: OUT, color: 0xc8c0b0 }); const g = b.done({ name: 'home_moon' }), l = new Shaper(rig); l.lathe([[0.165, 0.03, 0xffe4b0], [0.13, 0.075, 0xfff4d8], [0, 0.1, 0xfffaf0]], { sides: 16, rot: OUT, emissive: 1 }); const m = l.build().children[0]; g.add(m); return lit(g, [m], on); }
export function home_bottles(rig) { const b = new Shaper(rig); for (let i = 0; i < 9; i++) { const h = 0.26 + rand(i) * 0.06, c = [0x24382c, 0x3c2c1c, 0x4c6458, 0x1c2420][i % 4]; b.lathe([[0.036, 0], [0.037, h * 0.6], [0.012, h * 0.76], [0.013, h], [0, h]], { sides: 6, at: [-0.16 + (i % 3) * 0.1 + rand(i + 4) * 0.02, 0, -0.1 + ((i / 3) | 0) * 0.09], color: c }); } b.box({ size: [0.24, 0.3, 0.2], at: [0.2, 0, -0.03], color: 0x34543c }); b.poly([[0.14, 0.1, 0.075], [0.26, 0.1, 0.075], [0.2, 0.2, 0.075]], { color: 0xe8a820 }); return end(b, 'home_bottles'); }
/** A jacket on a nail: blue and orange, with a yellow stripe. */
export function home_jacket(rig) { const b = new Shaper(rig); b.surf(10, 5, (u, v) => { const a = PI * u, k = lerp(1, 0.6, smooth(0.75, 1, v)); return [Math.cos(PI - a) * 0.21 * k, lerp(-0.72, 0.02, v), 0.004 + Math.sin(a) * 0.09 * lerp(1, 0.7, v)]; }, { color: (u, v) => (u > 0.7 ? 0xc8501c : v < 0.45 && v > 0.3 ? 0xd8b82c : 0x1c2c4c), w: 0.5, h: 0.7, shade: (p, u) => 0.85 + 0.2 * Math.sin(u * 17) }); for (const s of [-1, 1]) b.tube([[s * 0.13, -0.08, 0.05], [s * 0.21, -0.3, 0.05], [s * 0.19, -0.6, 0.055]], 0.04, { sides: 5, color: 0x24345c }); return end(b, 'home_jacket', 0); }
