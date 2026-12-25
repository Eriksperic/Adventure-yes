// The rest of the other house, piece by piece: what stood in the hall, the bathroom, the living room, the bedrooms and the cellar.
// Everything is built facing +Z with its back at -Z, like every other prop. Every export here is a prop.
import { Shaper, finish, rounded, dim, lerp, smooth, rand, PI, TAU } from './shapes.js';
import { lamp } from './fixtures.js';
import { old_radiator } from './old.js';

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
/** What lies flat on the floor is drawn as if a little nearer, so that vertex jitter does not push the boards up through it. */
const onFloor = (g) => { g.traverse((o) => { if (o.isMesh) Object.assign(o.material, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); }); return g; };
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
export function home_runner(rig, { size: [w, d] = [2.4, 0.72] } = {}) { const b = new Shaper(rig); flatRug(b, d, w, 'rug_runner'); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.quad({ size: [0.012, 0.05], at: [lerp(-d / 2 + 0.03, d / 2 - 0.03, i / 8), 0.005, s * (w / 2 + 0.02)], rot: FLAT, color: 0xc8c0a8 }); return onFloor(end(b, 'home_runner', 0)); }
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
export function home_mat(rig, { size: [w, d] = [0.7, 0.45], color = 0x34302c } = {}) { const b = new Shaper(rig); b.quad({ size: [w, d], at: [0, 0.01, 0], rot: FLAT, seg: [Math.ceil(w / 0.24), 2], tex: 'blanket_grey', color, uv: 'tile' }); return onFloor(end(b, 'home_mat', 0)); }
export function home_shoes(rig, { pairs = 4 } = {}) {
  const b = new Shaper(rig); for (let i = 0; i < pairs * 2; i++) { const x = (i - pairs + 0.5) * 0.115 + ((i >> 1) % 2) * 0.01, c = [0x1c1a1c, 0x6c2024, 0x4c3828, 0x2c3444][(i >> 1) % 4], t = (rand(i) - 0.5) * 0.25, tall = (i >> 1) % 2; b.box({ size: [0.08, tall ? 0.2 : 0.075, 0.1], at: [x, 0, -0.07], rot: [0, t, 0], faces: 'xXYzZ', color: c }); b.box({ size: [0.08, 0.055, 0.17], at: [x + Math.sin(t) * 0.05, 0, 0.055], rot: [0, t, 0], taper: 0.8, faces: 'xXYzZ', color: c }); } return end(b, 'home_shoes', 0.05);
}

// ---- bathroom -------------------------------------------------------------------------------------------------------

export function home_bath(rig) {
  const b = new Shaper(rig), w = 1.6, d = 0.72, h = 0.54, blue = 0x8cb8d0, f = d / 2;
  b.quad({ size: [w, h - 0.03], at: [0, (h - 0.03) / 2, f - 0.01], seg: [4, 2], tex: 'tile_white', uv: 'tile' }); for (const s of [-1, 1]) b.quad({ size: [d, h - 0.03], at: [s * (w / 2 - 0.005), (h - 0.03) / 2, 0], rot: [0, (s * PI) / 2, 0], tex: 'tile_white', uv: 'tile' });
  b.basin({ outer: [w, d], inner: [w - 0.16, d - 0.16], innerPow: 4, sides: 18, at: [0, h, 0], rings: [[0.97, -0.06], [0.9, -0.34], [0.8, -0.38]], color: blue, bowl: { color: 0x94c0d4 } }); box(b, w, 0.035, 0.012, 0, h - 0.035, f - 0.004, blue, { faces: 'ZyY' });
  // the grating it drains through, a plug on a chain, and what stands in the corner under the mixer
  b.quad({ size: [0.26, 0.09], at: [-0.34, 0.055, f - 0.004], color: 0x8c8c88 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.quad({ size: [0.045, 0.014], at: [-0.43 + i * 0.06, 0.032 + j * 0.024, f - 0.001], color: 0x2c2c2c });
  b.tube([[-0.72, h + 0.16, 0.04], [-0.69, h + 0.02, 0.06], [-0.6, h - 0.28, 0.02]], 0.003, { sides: 3, color: 0x9c9c98 });
  for (const [x, z, hh, c, lid] of [[-0.75, -0.2, 0.2, 0x1c68a4, 0x1c5488], [-0.75, -0.3, 0.17, 0xe8e4dc, 0x24489c], [-0.68, -0.31, 0.18, 0xece8e0, 0x24489c]]) b.lathe([[0.028, 0], [0.032, hh * 0.78], [0.02, hh * 0.86, lid], [0.02, hh, lid], [0, hh, lid]], { sides: 7, sz: 0.7, at: [x, h, z], color: c });
  // a towel over the edge, with hearts on it
  const T = { tex: 'towel_hearts', w: 0.27, h: 0.4, doubleSide: true, uv: 'fit' }; b.surf(4, 6, (u, v) => { const t = 1 - v; return [-0.31 + u * 0.27, t < 0.16 ? h - 0.1 + t * 0.68 : t < 0.38 ? h + 0.012 : h + 0.012 - (t - 0.38) * 0.42, t < 0.16 ? f - 0.095 : t < 0.38 ? lerp(f - 0.095, f + 0.012, (t - 0.16) / 0.22) : f + 0.014 + 0.005 * Math.sin(u * 9)]; }, T);
  const C = 0xb8bcbc; b.tube([[-w / 2, 2.0, f - 0.06], [w / 2, 2.0, f - 0.06]], 0.011, { sides: 5, color: C });
  drape(b, 0.4, 0.78, 0.28, 1.99, f - 0.06, { color: 0xe4e4dc, folds: 5, deep: 0.035 }); for (let i = 0; i < 5; i++) b.tube([[0.42 + i * 0.08, 0.32, f - 0.012], [0.44 + i * 0.076, 1.9, f - 0.028]], 0.005, { sides: 3, color: 0x5c605c });
  return end(b, 'home_bath', 0.12);
}
/** One mixer for both: it sits on the wall between the basin and the bath, with a long spout that swings from one to the other. y = 0 is the floor. */
export function home_mixer(rig) {
  const b = new Shaper(rig), C = 0xb8bcbc, D = 0x8c9090, y = 1.09; for (const x of [-0.075, 0.075]) { b.cylinder({ r: 0.034, rTop: 0.026, h: 0.014, sides: 9, at: [x, y, 0.001], rot: OUT, caps: 't', color: C }); b.cylinder({ r: 0.015, h: 0.06, sides: 6, at: [x, y, 0.01], rot: OUT, color: D }); }
  b.box({ size: [0.2, 0.05, 0.055], at: [0, y - 0.025, 0.09], color: C, taper: 0.85 }); b.lathe([[0, 0], [0.026, 0.012], [0.028, 0.035], [0, 0.055]], { sides: 8, at: [0.05, y, 0.112], rot: OUT, color: 0xd8dcdc }); b.tube([[0.05, y - 0.01, 0.15], [0.055, y - 0.07, 0.16], [0.05, y - 0.12, 0.15]], 0.007, { sides: 4, color: C }); b.cylinder({ r: 0.017, h: 0.03, sides: 6, at: [-0.03, y, 0.115], rot: OUT, caps: 't', color: D });
  b.tube([[-0.04, y - 0.02, 0.09], [-0.045, y - 0.07, 0.1], [-0.12, y - 0.14, 0.2], [-0.14, y - 0.165, 0.22], [-0.142, y - 0.19, 0.222]], 0.011, { sides: 6, color: C }); // the spout
  b.tube([[0.0, y + 0.02, 0.09], [0.0, y + 0.13, 0.09], [0.03, y + 0.16, 0.1], [0.06, y + 0.11, 0.12], [0.1, y - 0.2, 0.17], [0.13, y - 0.58, 0.17], [0.09, y - 0.62, 0.15], [0.02, y - 0.38, 0.13], [-0.05, y - 0.04, 0.13], [-0.055, y + 0.02, 0.12]], 0.008, { sides: 4, color: 0x9c9c98 }); // the hose
  b.tube([[-0.055, y + 0.02, 0.115], [0.0, y + 0.065, 0.1], [0.08, y + 0.085, 0.09]], (t) => 0.011 + 0.01 * t, { sides: 6, color: C }); // and the shower, laid across the top
  b.cylinder({ r: 0.02, h: 0.008, sides: 7, at: [0.2, 1.27, 0.001], rot: OUT, caps: 't', color: D }); b.tube([[0.2, 1.27, 0.008], [0.2, 1.255, 0.035], [0.2, 1.275, 0.045]], 0.005, { sides: 4, color: C }); return end(b, 'home_mixer', 0);
}
export function home_basin(rig) { // straight at the back, round at the front, hung on the wall over one white pipe; everything anybody uses stands along the back of it
  const b = new Shaper(rig), h = 0.82, C = 0xb8bcbc, W = 0xf0e8d8, z = -0.155;
  b.basin({ outer: [0.51, 0.42], inner: [0.39, 0.26], offset: [0.01, 0.045], outerPow: 3, innerPow: 2.3, sides: 18, at: [0, h, 0], rings: [[0.9, -0.05], [0.5, -0.1]], tex: 'porcelain', color: 0xfcf4e4 }); b.lathe([[0.06, -0.19], [0.2, -0.12], [0.25, -0.03], [0.255, 0]], { sides: 14, pow: 3, sz: 0.82, at: [0, h, 0], color: W });
  box(b, 0.52, 0.036, 0.11, 0, h - 0.03, z, W, { faces: 'xXyYZ' }); b.cylinder({ r: 0.026, h: 0.003, sides: 8, at: [0.01, h - 0.094, 0.05], caps: 't', color: C }); b.quad({ size: [0.05, 0.007], at: [0.0, h - 0.026, -0.07], rot: [-0.4, 0, 0], color: 0x4c4438 });
  b.tube([[0, h - 0.18, 0], [0, 0.42, 0], [0, 0.3, -0.1], [0, 0, -0.1]], 0.026, { sides: 7, color: 0xf0ece2 }); b.lathe([[0.034, 0], [0.034, 0.07]], { sides: 7, at: [0, 0.4, 0], color: 0xdcd8cc });
  const y = h + 0.006; b.surf(3, 2, (u, v) => [-0.222 + (u - 0.5) * (0.03 + 0.025 * v), y + 0.015 + v * 0.115, z - 0.012 + Math.sin(u * PI) * 0.028 * (1 - v)], { color: 0x2468c4, doubleSide: true, w: 0.05, h: 0.12 }); b.cylinder({ r: 0.015, h: 0.018, sides: 6, at: [-0.222, y, z + 0.004], color: WHITE }); // a tube
  b.lathe([[0.034, 0], [0.043, 0.014], [0.038, 0.014], [0, 0.004]], { sides: 9, at: [-0.165, y, z + 0.01], color: 0x7c7870 }); b.box({ size: [0.05, 0.016, 0.034], at: [-0.165, y + 0.01, z + 0.01], rot: [0.1, 0.5, 0], color: 0xd8d0c0, per: { Y: { color: 0x2c4c94 } } }); // matches in a dish
  b.lathe([[0.022, 0], [0.023, 0.06], [0.01, 0.075, WHITE], [0.01, 0.09, WHITE], [0, 0.092, WHITE]], { sides: 7, at: [-0.075, y, z + 0.005], color: 0xd8b444 }); box(b, 0.04, 0.01, 0.014, -0.085, y + 0.092, z + 0.005, WHITE);
  box(b, 0.075, 0.012, 0.03, 0.06, y, z + 0.02, 0xe8f0f0, { rot: [0, 0.25, 0] }); box(b, 0.075, 0.018, 0.034, 0.06, y + 0.012, z + 0.02, 0x2ca4b4, { rot: [0, 0.25, 0] });
  b.lathe([[0.03, 0], [0.042, 0.03], [0.038, 0.085], [0.014, 0.115], [0.016, 0.115, 0xb88430], [0.014, 0.14, 0xb88430], [0, 0.142, 0xb88430]], { sides: 9, sz: 0.8, at: [0.17, y, z], color: 0x8cc4b4 }); b.box({ size: [0.016, 0.014, 0.045], at: [0.17, y + 0.14, z + 0.012], color: 0xc89038 });
  // two cups in a bent white pipe
  const q = h + 0.3; b.tube([[-0.14, q, -0.2], [-0.135, q, -0.12], [-0.09, q, -0.075], [0.09, q, -0.075], [0.135, q, -0.12], [0.14, q, -0.2]], 0.014, { sides: 6, color: 0xece4d4 }); for (const s of [-1, 1]) { b.cylinder({ r: 0.03, h: 0.01, sides: 8, at: [s * 0.14, q, -0.209], rot: OUT, caps: 't', color: 0xe4dccc }); b.lathe([[0.03, -0.05], [0.034, 0.045], [0.03, 0.045], [0, 0.0]], { sides: 8, at: [s * 0.06, q, -0.128], color: 0xf0e8d8 }); }
  for (const [x, dx, c, t] of [[-0.075, -0.06, 0xa8b0ac, 0x4ca45c], [-0.055, 0.0, 0xd8d0c4, 0xb83c34], [-0.045, 0.03, 0xe8e4d8, 0xe8e4d8], [0.05, -0.01, 0x7ca0b8, 0x7ca0b8], [0.07, 0.03, 0xa4a8a0, 0x4c9c4c]]) { b.tube([[x, q + 0.01, -0.13], [x + dx * 0.7, q + 0.09, -0.13]], 0.005, { sides: 3, color: t }); b.tube([[x + dx * 0.7, q + 0.09, -0.13], [x + dx, q + 0.14, -0.13]], 0.005, { sides: 3, color: c }); } b.cylinder({ r: 0.013, h: 0.15, sides: 6, at: [0.0, q - 0.09, -0.12], color: 0x20222c }); b.cylinder({ r: 0.006, h: 0.06, sides: 5, at: [0.0, q + 0.06, -0.12], caps: 't', color: WHITE });
  return end(b, 'home_basin', 0.12);
}
export function home_mirror_cabinet(rig) { // varnished pine, two doors with glass in them, and a cornice
  const b = new Shaper(rig), w = 0.8, h = 0.58, W = PINE, L = 0xa08c74; box(b, w, h, 0.13, 0, -h / 2, 0.065, 0x8c785c, { tex: W, faces: 'xXyYZ' }); b.box({ size: [w + 0.03, 0.045, 0.14], at: [0, h / 2, 0.074], taper: 1.03, tex: W, color: L });
  for (const s of [-1, 1]) { const x = s * w / 4, d = w / 2 - 0.006; b.quad({ size: [d - 0.12, h - 0.15], at: [x, 0.02, 0.133], seg: [2, 4], color: 0x94a0a4, emissive: 0.45, shade: (p, u, v) => 0.62 + 0.5 * Math.max(0, 1 - Math.abs(u * 0.5 + (s > 0 ? 0.5 : 0) + v * 0.6 - 0.8) * 2.2) });
    for (const t of [-1, 1]) box(b, 0.06, h - 0.01, 0.012, x + t * (d / 2 - 0.03), -h / 2 + 0.005, 0.136, L, { tex: W }); box(b, d - 0.12, 0.055, 0.012, x, h / 2 - 0.06, 0.136, L, { tex: W }); box(b, d - 0.12, 0.09, 0.012, x, -h / 2 + 0.005, 0.136, L, { tex: W }); box(b, 0.12, 0.022, 0.006, x - s * 0.03, -h / 2 + 0.035, 0.144, 0x1c1410); }
  return end(b, 'home_mirror_cabinet', 0);
}
export function home_hooks(rig) {
  const b = new Shaper(rig); box(b, 0.32, 0.05, 0.015, 0, 0, 0.0075, WHITE); for (let i = 0; i < 3; i++) knob(b, -0.11 + i * 0.11, 0.025, 0.015, 0x9c9888, 0.012);
  drape(b, -0.15, 0.13, -1.02, -0.02, 0.05, { color: 0x6c5c68, folds: 2, deep: 0.018, tex: 'towel_check' }); drape(b, -0.05, 0.155, -0.72, 0.02, 0.088, { color: 0x482038, folds: 2, deep: 0.016 }); return end(b, 'home_hooks', 0);
}
/** A step to stand on, for whoever does not reach the tap. Sawn out of one board, with a slot to carry it by. */
export function home_step_stool(rig) {
  const b = new Shaper(rig), o = { tex: 'pine_boards', color: 0xc89860 }; box(b, 0.42, 0.022, 0.2, 0, 0.198, 0, 0, { ...o, faces: 'xXyYzZ' }); for (const s of [-1, 1]) b.box({ size: [0.022, 0.198, 0.18], at: [s * 0.17, 0, 0], ...o, color: 0xa87c48 }); box(b, 0.32, 0.05, 0.018, 0, 0.09, 0, 0, { ...o, color: 0xa87c48, faces: 'zZ' });
  b.poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU, c = Math.cos(a); return [Math.sign(c) * 0.035 + c * 0.014, 0.2215, -Math.sin(a) * 0.014]; }), { color: 0x34302c }); return end(b, 'home_step_stool', 0.15);
}
/** A drain in the floor: a round white lid full of square holes. */
export function home_floor_drain(rig) {
  const b = new Shaper(rig); b.quad({ size: [0.24, 0.2], at: [0, 0.006, 0], rot: FLAT, color: 0xd8d0bc }); b.cylinder({ r: 0.088, h: 0.004, sides: 14, at: [0, 0.007, 0], caps: 't', color: 0xe8e4d8 }); for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j < 11) b.quad({ size: [0.011, 0.011], at: [i * 0.021, 0.0135, j * 0.021], rot: FLAT, color: 0x24221f }); return end(b, 'home_floor_drain', 0);
}
/** Two rolls of paper on a chrome stand. */
export function home_roll_stand(rig) {
  const b = new Shaper(rig), C = 0xb0b4b4, roll = (o) => { b.cylinder({ r: 0.055, h: 0.095, sides: 10, caps: 'tb', color: 0xece8dc, ...o }); }; roll({ at: [0, 0.02, 0] }); roll({ at: [-0.05, 0.3, 0.03], rot: [0, 0, -PI / 2] }); b.cylinder({ r: 0.018, h: 0.002, sides: 7, at: [0, 0.1165, 0], caps: 't', color: 0x3c342c });
  for (const y of [0.012, 0.09]) b.tube(Array.from({ length: 11 }, (_, i) => [Math.sin((i / 10) * TAU) * 0.066, y, Math.cos((i / 10) * TAU) * 0.066]), 0.004, { sides: 3, color: C }); b.tube([[0, 0.0, -0.066], [0, 0.34, -0.066], [0, 0.36, -0.03], [0.06, 0.3, 0.03], [-0.06, 0.3, 0.03]], 0.005, { sides: 4, color: C }); return end(b, 'home_roll_stand', 0.2);
}
export function home_toilet_brush(rig) { const b = new Shaper(rig); b.lathe([[0.045, 0], [0.055, 0.05], [0.05, 0.1], [0.04, 0.1], [0, 0.06]], { sides: 9, color: 0x7c68a0 }); b.lathe([[0.02, 0.06], [0.034, 0.09], [0.03, 0.12], [0, 0.125]], { sides: 8, color: 0xe4e0d4 }); b.cylinder({ r: 0.007, h: 0.27, sides: 5, at: [0, 0.11, 0], color: 0x6c5890 }); return end(b, 'home_toilet_brush', 0.2); }
export function home_red_towel(rig) { const b = new Shaper(rig); knob(b, 0, 0.0, 0, 0xa8a89c, 0.014); drape(b, -0.068, 0.068, -0.62, 0.015, 0.045, { color: 0xb41c28, folds: 2, deep: 0.02 }); return end(b, 'home_red_towel', 0); }
/** The clock over the bathroom door. It agrees with the others. */
export function home_door_clock(rig) {
  const b = new Shaper(rig), r = 0.118; b.lathe([[r, 0], [r + 0.006, 0.014], [r - 0.006, 0.032], [r - 0.026, 0.026], [r - 0.028, 0.012]], { sides: 16, rot: OUT, color: 0x18181c }); b.poly(Array.from({ length: 16 }, (_, i) => [-Math.sin((i / 16) * TAU) * 0.093, Math.cos((i / 16) * TAU) * 0.093, 0.014]), { tex: 'clock_face', fit: [0, 0, 0.19, 0.19] });
  const h = (turn, L, w) => b.quad({ size: [w, L], at: [Math.sin(turn * TAU) * L * 0.4, Math.cos(turn * TAU) * L * 0.4, 0.019], rot: [0, 0, -turn * TAU], color: 0x1c1814 }); h(3.78 / 12, 0.052, 0.009); h(47 / 60, 0.08, 0.006); return end(b, 'home_door_clock', 0);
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

/** The long side of a black corner sofa, with three pale cushions, two dark ones and a roll for the neck. `turn` makes the short end that comes out along the wall. */
export function home_sofa(rig, { width = 2.9, depth = 0.95, turn = false } = {}) {
  const b = new Shaper(rig), c = 0x2c2c32, o = { tex: 'fabric_couch' }, z = depth / 2;
  box(b, width, 0.24, depth, 0, 0.06, 0, c, { ...o, faces: 'xXzZ' }); box(b, width - 0.1, 0.06, depth - 0.1, 0, 0, 0, 0x101012, { faces: 'xXzZ' });
  if (turn) { b.box({ size: [width - 0.2, 0.16, depth], at: [-0.1, 0.29, 0], taper: 0.95, color: dim(c, 1.25), ...o }); box(b, 0.12, 0.6, depth, width / 2 - 0.06, 0.06, 0, c, { ...o, faces: 'xXYzZ' }); b.box({ size: [0.2, 0.44, depth - 0.3], at: [width / 2 - 0.2, 0.41, -0.14], rot: [0, 0, -0.14], taper: 0.92, color: dim(c, 1.15), ...o }); return end(b, 'home_sofa', 0.25); }
  const n = 3, w = (width - 0.24) / n; b.box({ size: [0.24, 0.6, depth], at: [-width / 2 + 0.12, 0, 0], taper: 0.94, color: dim(c, 1.1), ...o });
  for (let i = 0; i < n; i++) { const x = -width / 2 + 0.24 + w * (i + 0.5); b.box({ size: [w - 0.01, 0.16, depth - 0.26], at: [x, 0.29, 0.12], taper: 0.95, color: dim(c, 1.25), ...o }); b.box({ size: [w - 0.02, 0.44, 0.2], at: [x, 0.4, -z + 0.17], rot: [-0.14, 0, 0], taper: 0.9, color: dim(c, 1.15), ...o }); }
  box(b, width, 0.62, 0.1, 0, 0.06, -z + 0.05, c, { ...o, faces: 'xXYzZ' });
  for (const x of [-0.44, 0.44]) { b.surf(6, 7, (u, v) => { const t = v * 3.5; return [x + (u - 0.5) * 0.36, t < 0.5 ? 0.462 : t < 1.5 ? 0.462 + (t - 0.5) * 0.41 : t < 2 ? 0.875 : 0.875 - (t - 2) * 0.12, t < 0.5 ? -z + 0.56 - t * 0.26 : t < 1.5 ? -z + 0.43 - (t - 0.5) * 0.12 : -z + 0.31 - (t - 1.5) * 0.13]; }, { color: (u) => (Math.round(u * 6) % 2 ? 0xe4dccc : 0xf0e8d8), w: 0.36, h: 0.7, doubleSide: true }); for (let i = 0; i < 10; i++) b.quad({ size: [0.012, 0.05], at: [x - 0.165 + i * 0.0366, 0.458, -z + 0.585], rot: [-1.35, 0, (rand(i) - 0.5) * 0.4], color: 0xe8e0d0 }); } // two white throws with a fringe
  [[-0.92, 0.1, 0], [0.0, -0.05, 0], [0.98, 0.18, -0.2]].forEach(([x, t, y], i) => cushion(b, x, 0.64, -z + 0.44, 0.42, [0xf0e4cc, 0xf8ecd4, 0xf0e4cc][i], [-0.35, y, t], { tex: 'cushion_lines', w: 0.42 * 3 }));
  cushion(b, -0.72, 0.62, -z + 0.54, 0.44, 0x64708c, [-0.4, 0, -0.16], { ...o }); cushion(b, 0.86, 0.98, -z + 0.17, 0.44, 0x64708c, [-0.12, 0, -0.05], { ...o }); b.lathe([[0, -0.2], [0.07, -0.19], [0.085, 0], [0.07, 0.19], [0, 0.2]], { sides: 9, at: [0.04, 0.925, -z + 0.18], rot: [0, 0, PI / 2], color: 0x24242a });
  return end(b, 'home_sofa', 0.25);
}
/** A low black table, as round as an egg, with a cloth across it and a lantern with no light in it. */
export function home_coffee_table(rig) {
  const b = new Shaper(rig), K = 0x26242a, y = 0.46; b.lathe([[0.5, -0.03], [0.55, -0.02], [0.55, 0], [0.54, 0.003], [0, 0.0035]], { sides: 24, sz: 0.565, at: [0, y - 0.004, 0], color: K, shade: (p) => 0.9 + 0.35 * Math.max(0, Math.sin(p.x * 4 + p.z * 5 + 0.6)) }); b.lathe([[0, 0.0035], [0.5, -0.03]].reverse(), { sides: 14, sz: 0.565, at: [0, y - 0.034, 0], color: 0x141416 });
  b.lathe([[0, 0], [0.38, 0], [0.38, 0.018], [0, 0.0185]], { sides: 18, sz: 0.565, at: [0, 0.15, 0], color: K }); for (const s of [-1, 1]) for (const t of [-1, 1]) b.surf(1, 4, (u, v) => { const bow = 0.05 * (2 * v - 1) ** 2; return [s * (0.27 + bow) + (u - 0.5) * 0.09 * (s * t), v * (y - 0.03), t * (0.16 + bow * 0.7) + (u - 0.5) * 0.05]; }, { color: 0x1c1c20, w: 0.1, h: 0.4, doubleSide: true });
  const Y = y + 0.004, dia = (x, r, c, up) => b.poly([[x - r, Y + up, 0], [x, Y + up, r * 0.8], [x + r, Y + up, 0], [x, Y + up, -r * 0.8]], { color: c }); b.box({ size: [0.3, 0.002, 0.13], at: [0, Y - 0.002, 0], faces: 'Y', color: 0xe8e0cc }); for (const x of [-0.2, 0.2]) { dia(x, 0.155, 0xece4d0, 0.003); dia(x, 0.095, 0x8c8478, 0.006); dia(x, 0.075, 0xece4d0, 0.009); dia(x, 0.035, 0xd09488, 0.012); } for (const x of [-0.07, 0.07]) dia(x, 0.03, 0xd89c90, 0.006);
  box(b, 0.085, 0.012, 0.085, 0, Y + 0.004, 0, 0x18181c); b.cylinder({ r: 0.005, h: 0.12, sides: 4, at: [0, Y + 0.01, 0], color: 0x18181c }); box(b, 0.085, 0.006, 0.085, 0, Y + 0.13, 0, 0x18181c, { faces: 'xXyYzZ' }); for (const s of [-1, 1]) for (const t of [-1, 1]) box(b, 0.008, 0.1, 0.008, s * 0.036, Y + 0.136, t * 0.036, 0x18181c); for (let i = 0; i < 4; i++) for (const k of [-1, 1]) b.quad({ size: [0.007, 0.115], at: [Math.sin(i * PI / 2) * 0.036, Y + 0.186, Math.cos(i * PI / 2) * 0.036], rot: [0, i * PI / 2, k * 0.62], color: 0x202024, doubleSide: true }); b.cylinder({ r: 0.02, h: 0.03, sides: 7, at: [0, Y + 0.137, 0], color: 0xd8d4c8, caps: 't' });
  box(b, 0.13, 0.014, 0.1, 0.1, 0.169, 0.06, 0x8c5c48, { rot: [0, 0.4, 0] }); return end(b, 'home_coffee_table', 0.15);
}
/** Armchair on a swivel foot: a high shell with wings, buttoned inside, with fat arms and a seat gone darker than the rest. */
export function home_armchair(rig, { color = 0xa08468 } = {}) {
  const b = new Shaper(rig), c = color, T = 'fabric_couch', K = 0x2c2420, dip = (u, v) => Math.cos(u * PI * 4) * Math.cos(v * PI * 4), o = { tex: null };
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; b.tube([[0, 0.07, 0], [Math.sin(a) * 0.15, 0.05, Math.cos(a) * 0.15], [Math.sin(a) * 0.31, 0.014, Math.cos(a) * 0.31]], 0.014, { sides: 4, color: K }); } b.cylinder({ r: 0.022, h: 0.16, sides: 7, at: [0, 0.05, 0], color: K });
  b.lathe([[0.12, 0.2], [0.3, 0.23], [0.34, 0.33], [0.33, 0.37]], { sides: 14, pow: 4, sz: 0.95, color: dim(c, 0.9), ...o }); b.lathe([[0.29, 0.36], [0.31, 0.4, 0x6c5040], [0.27, 0.45, 0x7c5c48], [0, 0.465, 0x70503e]], { sides: 14, pow: 4, sz: 0.95, at: [0, 0, 0.045], color: 0x5c4034 });
  const back = (u, v, k) => { const a = (u - 0.5) * 2, w = lerp(0.31, 0.335, Math.sin(v * PI * 0.8)) - 0.07 * v ** 5; return [a * w, lerp(0.34, 1.04, v) - 0.05 * a ** 4 * v ** 2, -0.2 - 0.15 * v + 0.17 * a * a * (1 - 0.35 * v) - k]; };
  b.surf(10, 9, (u, v) => { const p = back(u, v, 0); p[2] += 0.05 + 0.014 * dip(u, v) - 0.05 * Math.max(Math.abs(u - 0.5) * 2, v) ** 6; return p; }, { color: c, w: 0.6, h: 0.7, shade: (p, u, v) => 0.88 + 0.16 * dip(u, v) }); b.surf(8, 5, (u, v) => back(1 - u, v, 0.045), { color: dim(c, 0.8), w: 0.6, h: 0.7 });
  b.surf(12, 1, (u, v) => { const t = u < 0.25 ? [0, u * 4] : u < 0.75 ? [(u - 0.25) * 2, 1] : [1, (1 - u) * 4], p = back(t[0], t[1], v * 0.045); return p; }, { color: dim(c, 1.06), w: 1.8, h: 0.05, doubleSide: true });
  for (const s of [-1, 1]) { b.surf(7, 6, (u, v) => { const a = v * PI * 1.15 - 0.4, r = 0.062 + 0.012 * Math.cos(u * PI * 6), z = lerp(-0.15, 0.29, u); return [s * (0.315 + Math.cos(a) * r), 0.52 - 0.05 * u * u + Math.sin(a) * r, z]; }, { color: dim(c, 1.05), w: 0.45, h: 0.2, doubleSide: true, shade: (p, u) => 0.92 + 0.1 * Math.cos(u * PI * 6) }); b.surf(3, 2, (u, v) => [s * lerp(0.32, 0.365, v), lerp(0.28, 0.54, v), lerp(-0.2, 0.29, u)], { color: dim(c, 0.85), w: 0.5, h: 0.25, doubleSide: true }); b.surf(1, 2, (u, v) => [s * lerp(0.25, 0.372, u), lerp(0.28, 0.53, v), 0.292 + 0.01 * v], { color: dim(c, 0.98), w: 0.1, h: 0.2, doubleSide: true }); }
  return end(b, 'home_armchair');
}
export function home_footstool(rig) { const b = new Shaper(rig), o = { tex: 'fabric_couch' }; b.box({ size: [0.58, 0.18, 0.54], at: [0, 0.05, 0], color: 0x3c4858, ...o }); b.lathe([[0.292, 0], [0.305, 0.03], [0.305, 0.12], [0.285, 0.155], [0, 0.165]], { sides: 16, pow: 9, sz: 0.94, at: [0, 0.23, 0], color: 0x64748c, ...o }); for (const s of [-1, 1]) for (const t of [-1, 1]) box(b, 0.12, 0.05, 0.08, s * 0.2, 0, t * 0.21, 0x101012, { faces: 'xXzZ' }); return end(b, 'home_footstool'); }
export function home_rug(rig, { size: [w, d] = [1.8, 1.15], tex = 'rug_shag', edge = null } = {}) { const b = new Shaper(rig); flatRug(b, w, d, tex, tex === 'rug_shag' ? { uv: 'tile' } : {}); if (edge) fringe(b, w, d, edge); return onFloor(end(b, 'home_rug', 0)); }
/** An open corner of a fireplace: a white hood leaning up into the ceiling against the step in the wall, a brown stone shelf round two sides, bricks, and a black stove with two bowed doors. */
export function home_fireplace(rig, { on = true } = {}) {
  const b = new Shaper(rig), P = 0xece4d4, K = 0x26262a, T = 'brick_fire', w = 1.1, d = 0.77, z0 = -d / 2, S = 0x4c2c24;
  const slabAt = (x0, x1, y0, y1, zf, color, o = {}) => box(b, x1 - x0, y1 - y0, zf - z0, (x0 + x1) / 2, y0, (zf + z0) / 2, color, { faces: 'xXyYZ', ...o });
  // hearth: white below, tiles on it, their edges bright
  slabAt(-0.53, 0.53, 0, 0.2, d / 2 - 0.02, P, { faces: 'xXZ' }); slabAt(-w / 2, w / 2, 0.2, 0.265, d / 2, 0xffffff, { tex: T, faces: 'xXyZ' }); b.quad({ size: [w, d], at: [0, 0.265, 0], rot: FLAT, seg: [4, 3], tex: 'floor_tile_brown', color: 0xd8c0a0, uv: 'tile' });
  // stove
  const F = [[-0.44, -0.16], [-0.27, 0.06], [-0.14, 0.11], [0, 0.128], [0.14, 0.11], [0.27, 0.06], [0.44, -0.16]]; for (let i = 0; i < 6; i++) { const [x, z] = F[i], [X, Z] = F[i + 1], rib = i === 0 || i === 5; b.face([[x, 0.266, z], [X, 0.266, Z], [X, 0.77, Z], [x, 0.77, z]], { w: 0.2, h: 0.5, color: rib ? 0x121214 : 0x3c3c40 });
    if (rib) for (let k = 0; k < 11; k++) { const y = 0.3 + k * 0.043, n = 0.008, s = i ? 1 : -1; b.face([[x + s * n, y, z + n], [X + s * n, y, Z + n], [X + s * n, y + 0.014, Z + n], [x + s * n, y + 0.014, z + n]], { w: 0.2, h: 0.02, color: 0x5c5c62 }); }
    else b.face([[x, 0.72, z + 0.012], [X, 0.72, Z + 0.012], [X, 0.775, Z + 0.012], [x, 0.775, z + 0.012]], { w: 0.2, h: 0.05, color: 0x2c2c30 }); }
  knob(b, 0.0, 0.36, 0.134, 0x18181a, 0.013); slabAt(-w / 2, -w / 2 + 0.06, 0.265, 0.8, -0.26, 0xffffff, { tex: T, faces: 'xXZ' }); box(b, 0.06, 0.535, 0.2, w / 2 - 0.035, 0.265, 0.07, 0xffffff, { tex: T, faces: 'xXzZ' }); box(b, w - 0.12, 0.53, 0.01, 0, 0.266, z0 + 0.012, 0x1c1a18, { faces: 'Z' });
  // lintel of bricks, white over it, and the shelf
  slabAt(-w / 2, w / 2 - 0.02, 0.8, 0.868, 0.3, 0xffffff, { tex: T }); slabAt(-w / 2 + 0.015, w / 2 - 0.02, 0.868, 1.04, 0.29, P, { faces: 'xXZ' }); slabAt(-w / 2 - 0.015, w / 2 - 0.0, 1.04, 1.085, 0.33, S);
  // the hood: straight against the wall on the right, leaning in on the left and in front
  const at = (y) => { const t = (y - 1.085) / 1.41; return [lerp(-0.34, 0.14, t), lerp(0.15, -0.05, t)]; }, R = w / 2 - 0.004, side = { color: P, w: 0.8, h: 1.4, seg: [2, 5], shade: (p) => 0.95 + 0.04 * Math.sin(p.y * 9 + p.x * 7) }, [a, A] = at(1.085), [q, Q] = at(2.495);
  b.face([[a, 1.085, A], [R, 1.085, A], [R, 2.495, Q], [q, 2.495, Q]], side); b.face([[a, 1.085, z0], [a, 1.085, A], [q, 2.495, Q], [q, 2.495, z0]], { ...side, color: dim(P, 0.92) }); b.face([[R, 1.085, A], [R, 1.085, z0], [R, 2.495, z0], [R, 2.495, Q]], side);
  const y = 1.4, m = Shaper.matrix([0.16, y, at(y)[1] + 0.004], [-Math.atan2(0.2, 1.41), 0, 0]); b.poly(Array.from({ length: 11 }, (_, i) => [Math.cos((i / 10) * PI) * 0.115, 0.04 + Math.sin((i / 10) * PI) * 0.1, 0]).concat([[-0.115, 0, 0], [0.115, 0, 0]]), { matrix: m, color: 0x141416 }); for (let i = 0; i < 9; i++) { const e = ((i + 0.5) / 9) * PI, c = Math.cos(e), s = Math.sin(e); b.face([[c * 0.03 + s * 0.004, 0.012 + s * 0.03, 0.006], [c * 0.1 + s * 0.005, 0.02 + s * 0.1, 0.006], [c * 0.1 - s * 0.005, 0.02 + s * 0.1, 0.006], [c * 0.03 - s * 0.004, 0.012 + s * 0.03, 0.006]], { matrix: m, w: 0.1, h: 0.1, color: 0x4c4c50, doubleSide: true }); } b.poly(Array.from({ length: 6 }, (_, i) => [Math.cos((i / 5) * PI) * 0.045, 0.012 + Math.sin((i / 5) * PI) * 0.03, 0.009]), { matrix: m, color: 0x2c2c30 });
  // what stands on it: glasses for candles, matches, a small dark frame, and a tile with a red house among birches
  const Y = 1.085, G = { opacity: 0.6, transparent: true, emissive: 0.2 }; for (const [x, z] of [[-0.43, -0.12], [-0.44, 0.02], [-0.08, 0.24], [0.22, 0.24]]) { b.lathe([[0.022, 0], [0.018, 0.012], [0.036, 0.05]], { sides: 7, at: [x, Y, z], color: 0xc8d0d0, doubleSide: true, ...G }); b.cylinder({ r: 0.02, h: 0.012, sides: 7, at: [x, Y + 0.02, z], caps: 't', color: 0xf0ece0 }); }
  box(b, 0.055, 0.02, 0.035, -0.26, Y, 0.23, 0xd8c8a0, { per: { Y: { color: 0x3c6cac } } }); box(b, 0.07, 0.085, 0.02, -0.1, Y, 0.175, 0x3c2c24, { rot: [-0.1, 0, 0] }); b.tube([[-0.36, Y + 0.018, 0.1], [-0.34, Y + 0.018, 0.17]], 0.016, { sides: 5, color: 0x1c1c1e });
  const M = Shaper.matrix([0.38, Y, 0.21], [-0.2, 0, 0]); box(b, 0.14, 0.14, 0.012, 0, 0, 0, 0x2c3c24, { matrix: M }); for (const [x, yy, W, h, c] of [[0, 0.1, 0.12, 0.05, 0x8cb4dc], [0, 0.045, 0.12, 0.062, 0x5c7c3c], [0.01, 0.055, 0.05, 0.03, 0x7c3c30], [0, 0.02, 0.12, 0.02, 0x4c78ac], [-0.045, 0.075, 0.007, 0.1, 0xdcd8c8], [0.05, 0.075, 0.007, 0.1, 0xdcd8c8], [-0.045, 0.108, 0.034, 0.03, 0x3c5c28], [0.05, 0.108, 0.026, 0.03, 0x3c5c28]].entries().map(([i, r]) => [r[0], r[1], r[2], r[3], r[4], i])) b.quad({ size: [W, h], at: [x, yy, 0.0085 + 0.0016 * ([0.1, 0.045, 0.055, 0.02, 0.075, 0.108].indexOf(yy) + (x > 0.04 ? 0.3 : 0))], matrix: M, color: c });
  b.lathe([[0.045, 0], [0.05, 0.025], [0.03, 0.045], [0.022, 0.05, 0x9c9c98], [0.018, 0.065, 0x9c9c98], [0, 0.06, 0xe8e4d8]], { sides: 8, at: [0.44, 0.266, 0.27], color: 0x7c5444 }); for (const [x, z, t, c] of [[0.17, 0.25, 0.3, 0xb8a894], [0.12, 0.27, -0.2, 0x24304c]]) b.lathe([[0.035, 0], [0.04, 0.02], [0, 0.032]], { sides: 7, sz: 1.9, at: [x, 0.266, z], rot: [0, t, 0], color: c }); // a stone, and the gloves
  const g = b.done({ ground: 0.1, name: 'home_fireplace' }), f = new Shaper(rig); // a fire that has been let go down
  for (const s of [-1, 1]) { const x0 = s < 0 ? -0.24 : 0.025, x1 = x0 + 0.215, zz = (x) => 0.136 - 0.95 * x * x * (0.7 + 0.35 * Math.abs(x) * 3); f.surf(3, 4, (u, v) => { const x = lerp(x0, x1, u); return [x, 0.36 + v * 0.33, zz(x) + 0.004]; }, { color: 0xff8c34, emissive: 1, w: 0.2, h: 0.3, shade: (p, u, v) => 0.12 + 0.75 * Math.max(0, 1 - v * 1.9) * (0.6 + 0.4 * Math.sin(u * 9 + s)) }); }
  const mesh = f.build().children[0], { uColor } = mesh.material.uniforms, base = (mesh.userData.baseColor ??= uColor.value.clone()), st = { on, level: on ? 1 : 0, t: 0 }; g.add(mesh); g.userData.glow = st.level;
  return finish(g, { states: { on: (v) => { st.on = !!v; } }, update: (dt) => {
    st.t += dt; st.level += ((st.on ? 1 : 0) - st.level) * Math.min(1, dt * 2);
    const k = st.level * (0.82 + 0.1 * Math.sin(st.t * 3.1) + 0.08 * Math.sin(st.t * 7.7 + 1)); // breathing, more than burning
    base.setScalar(0.12 + 0.88 * k); uColor.value.copy(base); g.userData.glow = k;
  } });
}
/** Where the wall steps out into the room beside the fire. */
export function home_wall_step(rig, { size: [w, d] = [0.5, 0.9], height = 2.495 } = {}) {
  const b = new Shaper(rig); b.quad({ size: [d, height], at: [-w / 2, height / 2, 0], rot: [0, -PI / 2, 0], seg: [4, 8], tex: 'plaster_pink', uv: 'tile' }); b.quad({ size: [w, height], at: [0, height / 2, -d / 2], rot: [0, PI, 0], seg: [2, 8], tex: 'plaster_pink', uv: 'tile' });
  box(b, 0.012, 0.075, d, -w / 2 - 0.006, 0, 0, 0xb08058, { faces: 'xYz' }); return end(b, 'home_wall_step', 0);
}
/** Birch in a tall black rack, and on top of it a black tray with a hoop, for carrying the next lot. There are newspapers in it. */
export function home_logs(rig) {
  const b = new Shaper(rig), h = 0.98, z = 0.13; for (const x of [-1, 1]) for (const s of [-1, 1]) b.box({ size: [0.016, h, 0.016], at: [x * 0.13, 0, s * z], color: BLACK }); for (const y of [0.05, h - 0.012]) box(b, 0.277, 0.014, 0.277, 0, y, 0, BLACK, { faces: 'xXyYzZ' });
  for (const s of [-1, 1]) for (const [y0, y1] of [[0.06, 0.5], [0.5, 0.96]]) for (const k of [-1, 1]) b.tube([[s * 0.134, y0, -k * z], [s * 0.134, y1, k * z]], 0.005, { sides: 3, caps: false, color: BLACK });
  b.box({ size: [0.235, 0.76, 0.24], at: [0, 0.065, 0], color: 0x6c4c30, per: { Z: { tex: 'firewood', uv: 'fit', color: 0xffffff }, X: { tex: 'pine_boards', color: 0xb89878 }, x: { tex: 'pine_boards', color: 0xb89878 } } }); for (let i = 0; i < 4; i++) b.cylinder({ r: 0.028, h: 0.23, sides: 5, at: [-0.085 + i * 0.057, 0.845 + 0.01 * (i % 2), -0.115], rot: OUT, caps: 't', color: [0x8c6444, 0xa87c54][i % 2] });
  b.surf(8, 1, (u, v) => { const a = (u - 0.5) * 2; return [a * 0.155, h + 0.012 + 0.075 * a * a, lerp(0.1, -0.1, v)]; }, { color: 0x202024, w: 0.4, h: 0.2, doubleSide: true }); b.tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * PI; return [Math.cos(a) * 0.15, h + 0.085 + Math.sin(a) * 0.27, 0]; }), 0.006, { sides: 4, color: BLACK });
  for (const [x, y, t, r, c] of [[-0.02, 0.028, 0.15, 0.1, 0xb8b0a0], [0.01, 0.045, 0.1, -0.12, 0xd8d0c0], [0.0, 0.058, 0.08, 0.2, 0xf0ece0]]) b.box({ size: [0.2, 0.012, 0.15], at: [x, h + y, 0], rot: [0, r, t], color: c }); return end(b, 'home_logs');
}
export function home_log_basket(rig) {
  const b = new Shaper(rig), W = 'wicker', o = { tex: W, color: 0xc0a898 }; for (const s of [-1, 1]) b.box({ size: [0.36, 0.25, 0.016], at: [0, 0.0, s * 0.12], rot: [s * 0.08, 0, 0], ...o }); box(b, 0.34, 0.02, 0.24, 0, 0.01, 0, 0x4c3828, { faces: 'xXYzZ' }); for (const s of [-1, 1]) b.tube([[s * 0.17, 0.02, -0.12], [s * 0.17, 0.13, 0], [s * 0.17, 0.02, 0.12]], 0.008, { sides: 4, color: 0x5c4430 });
  for (let i = 0; i < 8; i++) b.box({ size: [0.3 + 0.08 * rand(i), 0.03, 0.035], at: [0.02 * (rand(i + 4) - 0.5), 0.03 + Math.floor(i / 4) * 0.045 + 0.01 * rand(i), -0.075 + (i % 4) * 0.05], rot: [0.3 * rand(i), 0.24 * (rand(i + 9) - 0.5), 0.1 * (rand(i + 2) - 0.5)], color: [0xd8b080, 0x8c6444, 0xe0c090, 0x9c7450][i % 4] });
  b.tube(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI; return [0, 0.16 + Math.sin(a) * 0.24, Math.cos(a) * 0.14]; }), 0.013, { sides: 5, color: 0x7c6048 }); return end(b, 'home_log_basket');
}
export function home_fire_irons(rig) { const b = new Shaper(rig); b.box({ size: [0.2, 0.03, 0.16], at: [0, 0, 0], color: BLACK }); b.tube([[0, 0.02, 0], [0, 0.66, 0]], 0.009, { sides: 4, color: 0x24242a }); box(b, 0.18, 0.012, 0.02, 0, 0.6, 0, 0x24242a); for (const [x, w] of [[-0.075, 0.05], [0, 0.02], [0.075, 0.06]]) { b.tube([[x, 0.12, 0.03], [x, 0.7, 0.03]], 0.006, { sides: 3, color: 0x34343a }); box(b, w, 0.1, 0.02, x, 0.05, 0.03, 0x1c1c20); } return end(b, 'home_fire_irons', 0); }
/** On the wall by the fire. `dance`: two children in red clay who will not let go of each other. Otherwise a piece of dark wood with a candle on it. */
export function home_plaque(rig, { dance = false } = {}) {
  const b = new Shaper(rig);
  if (dance) {
    box(b, 0.17, 0.34, 0.02, 0, -0.17, 0.01, 0x8c4c30); const z = 0.021, bit = (x, y, w, h, c, t = 0, k = 0) => b.box({ size: [w, h, 0.012 + k], at: [x, y - h / 2, z + 0.005 + k / 2], rot: [0, 0, t], color: c });
    for (const [x, y] of [[-0.05, 0.135], [-0.03, 0.15], [0.045, 0.03], [0.02, 0.035]]) bit(x, y, 0.018, 0.018, 0xb41c24, 0.78); for (const [y, n] of [[0.11, 4], [0.075, 5]]) for (let i = 0; i < n; i++) bit((i - (n - 1) / 2) * 0.024 + 0.01, y, 0.016, 0.02, 0x5c301c, 0, -0.006); // letters, once
    bit(-0.035, -0.045, 0.035, 0.05, 0xe8e0d0, 0.1); bit(-0.035, -0.085, 0.045, 0.04, 0x1c1c20); bit(-0.035, 0.0, 0.034, 0.036, 0xa86844, 0, 0.004); bit(-0.036, 0.018, 0.04, 0.012, 0xb41c24, 0.1, 0.006); bit(-0.045, -0.125, 0.012, 0.04, 0xe8e0d0); bit(-0.022, -0.125, 0.012, 0.04, 0xe8e0d0);
    bit(0.032, -0.06, 0.044, 0.07, 0xb4242c, -0.12, 0.002); bit(0.036, -0.005, 0.034, 0.034, 0xb87850, 0, 0.004); bit(0.04, 0.012, 0.04, 0.016, 0xd8b450, -0.2, 0.006); bit(0.022, -0.115, 0.011, 0.034, 0xe8e0d0); bit(0.042, -0.115, 0.011, 0.034, 0xe8e0d0); bit(0.0, 0.0, 0.05, 0.011, 0xa86844, 0.5, 0.006); bit(0.0, -0.045, 0.05, 0.011, 0xb87850, -0.2, 0.008); return end(b, 'home_plaque', 0);
  }
  box(b, 0.2, 0.36, 0.025, 0, -0.18, 0.0125, 0x6c3420, { shade: (p) => 0.85 + 0.2 * Math.sin(p.y * 40 + p.x * 30) }); box(b, 0.05, 0.36, 0.02, 0.09, -0.18, 0.03, 0x5c2818); b.box({ size: [0.09, 0.012, 0.05], at: [-0.02, -0.08, 0.05], color: BLACK }); b.cylinder({ r: 0.015, h: 0.08, sides: 6, at: [-0.02, -0.068, 0.05], color: 0xf0ecdc }); return end(b, 'home_plaque', 0);
}
/** A pale globe on a bracket. It is not lit; the wire hangs down behind the firewood. */
export function home_globe_lamp(rig) {
  const b = new Shaper(rig), C = 0xe0d4c4; b.cylinder({ r: 0.05, h: 0.012, sides: 10, at: [0, 0, 0.001], rot: OUT, caps: 't', color: C }); b.tube([[0, 0, 0.01], [0, -0.02, 0.05], [0, 0.03, 0.08]], 0.007, { sides: 4, color: C }); b.lathe([[0, -0.05], [0.04, -0.035], [0.055, 0], [0.045, 0.034], [0.035, 0.036], [0, 0.02, 0x8c8478]], { sides: 10, at: [0, 0.075, 0.09], rot: [0.5, 0, 0], color: 0xe4d8c8 }); b.tube([[0, -0.03, 0.05], [0.02, -0.12, 0.03], [-0.01, -0.2, 0.012], [0, -0.42, 0.006]], 0.004, { sides: 3, color: 0xece4d4 }); return end(b, 'home_globe_lamp', 0);
}
/** Magazines in a basket with two hoops. The newest is a few years old. */
export function home_magazines(rig) {
  const b = new Shaper(rig), c = 0x9c5c34, arc = (z, h, w) => b.tube(Array.from({ length: 8 }, (_, i) => { const a = (i / 7) * PI; return [Math.cos(a) * w, 0.12 + Math.sin(a) * h, z]; }), 0.008, { sides: 4, color: c }); for (const s of [-1, 1]) { b.box({ size: [0.24, 0.18, 0.012], at: [0, 0.05, s * 0.075], rot: [s * 0.22, 0, 0], tex: 'wicker', color: 0xe0a880 }); b.tube([[-0.13, 0.0, s * 0.1], [-0.13, 0.13, s * 0.07], [0.13, 0.13, s * 0.07], [0.13, 0.0, s * 0.1]], 0.008, { sides: 4, color: c }); arc(s * 0.012, 0.22, 0.125); }
  [[-0.045, 0.25, 0xd8dce4], [-0.03, 0.27, 0xb82c34], [0.03, 0.24, 0xe8dcc0], [0.044, 0.25, 0xd0c8b8], [0.058, 0.22, 0xb0a894]].forEach(([z, h, C], i) => b.box({ size: [0.19, h, 0.01], at: [0.01 * (i % 3 - 1), 0.05, z], rot: [z * 3, 0, 0.05 * (i % 2 ? 1 : -1)], color: C })); b.box({ size: [0.24, 0.012, 0.14], at: [0, 0.04, 0], color: dim(c, 0.7) }); return end(b, 'home_magazines');
}
/** A red dustpan with a long handle, left where it was last used. */
export function home_dustpan(rig) {
  const b = new Shaper(rig), R = 0xa81c34; box(b, 0.24, 0.012, 0.2, 0, 0, 0, R, { faces: 'xXYzZ' }); b.quad({ size: [0.24, 0.02], at: [0, 0.014, 0.09], rot: FLAT, color: 0x6c7478 }); b.surf(8, 1, (u, v) => { const a = u * PI; return [Math.cos(a) * 0.12, 0.01 + v * 0.07 * Math.sin(a) ** 0.6, 0.02 - Math.sin(a) * 0.12]; }, { color: R, doubleSide: true, w: 0.4, h: 0.07 });
  b.tube([[0, 0.05, -0.03], [0.0, 0.72, -0.075]], 0.008, { sides: 4, color: 0xa8a49c }); b.tube([[0.022, 0.08, -0.02], [0.012, 0.7, -0.07]], 0.007, { sides: 4, color: 0xa8a49c }); box(b, 0.055, 0.13, 0.03, 0.01, 0.05, -0.025, R); box(b, 0.055, 0.025, 0.03, 0.006, 0.6, -0.068, 0xd8242c); b.tube([[0.0, 0.7, -0.074], [0.0, 0.88, -0.085]], 0.016, { sides: 6, color: 0xd0203c }); return end(b, 'home_dustpan', 0.1);
}
export function home_thermometer(rig) { const b = new Shaper(rig); box(b, 0.042, 0.15, 0.006, 0, 0, 0.003, 0xe8e0dc); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) b.quad({ size: [0.01, 0.004], at: [s * 0.012, 0.035 + i * 0.014, 0.0072], color: 0x4c4440 }); b.quad({ size: [0.004, 0.08], at: [0, 0.06, 0.0072], color: 0xc83434 }); b.quad({ size: [0.009, 0.009], at: [0, 0.018, 0.0075], color: 0xb81c28 }); return end(b, 'home_thermometer', 0); }
/** Two glass balls on red ribbon from brass hooks in the ceiling of the window, each with a candle that has not been lit. */
export function home_glass_balls(rig, { gap = 0.37, out = 0.3 } = {}) {
  const b = new Shaper(rig), z = -out, B = 0x7c6438; for (const s of [-1, 1]) { const x = s * gap; b.lathe([[0, -0.012], [0.03, -0.006], [0.034, 0]], { sides: 9, at: [x, 0, z], color: B }); b.tube([[x, -0.008, z], [x - 0.004, -0.035, z], [x + 0.008, -0.05, z], [x + 0.016, -0.036, z]], 0.004, { sides: 4, color: B });
    b.quad({ size: [0.014, 0.4], at: [x, -0.24, z], color: 0xb81420, doubleSide: true }); b.quad({ size: [0.012, 0.07], at: [x + 0.012, -0.075, z + 0.002], rot: [0, 0, 0.3], color: 0x9c1018, doubleSide: true }); b.cylinder({ r: 0.024, h: 0.016, sides: 7, at: [x, -0.536, z], caps: 't', color: 0xf0ece0 });
    b.lathe([[0.022, -0.055], [0.046, -0.03], [0.053, 0], [0.04, 0.034], [0.01, 0.052], [0, 0.054]], { sides: 10, at: [x, -0.495, z], color: 0xc8d4d8, opacity: 0.32, transparent: true, emissive: 0.3, doubleSide: true }); for (let i = 0; i < 3; i++) b.quad({ size: [0.004, 0.034], at: [x - 0.012, -0.478, z + 0.054], rot: [0, 0, (i * PI) / 3], color: 0xf0f0ec }); }
  return end(b, 'home_glass_balls', 0);
}
/** The radiator under the bay window, back in its niche. z = 0 is the wall. */
export function home_bay_radiator(rig) { const g = old_radiator(rig, { width: 1.8, tall: 0.62 }); for (const m of g.children) m.position.z -= 0.125; return g; }
/**
 * What stands on the stone in the bay window: two lamps held up by cats, with a kitten under each, a shell, a lid that has lost
 * its bowl, a red cloth, and two ladies in white who have never spoken. y = 0 is the stone, z = 0 the wall; the glass is at -0.6.
 */
export function home_bay_sill(rig, { on = true } = {}) {
  const b = new Shaper(rig), LAMPS = [[-0.36, -0.43], [0.27, -0.36]], up = (k, P) => P.map(([r, y, ...c]) => [r * k, y * k, ...c]), D = 0x24282a;
  for (const [x, z] of LAMPS) { const k = 1.65, q = 0.012, P = (Q) => b.poly(Q.map(([u, v]) => [x + u * k, v * k, z + q]), { color: 0x1c2022, doubleSide: true }), T = (Q, r) => b.tube(Q.map(([u, v]) => [x + u * k, v * k, z + q]), r, { sides: 3, color: 0x1c2022 });
    b.lathe(up(k, [[0.04, 0], [0.038, 0.01], [0.02, 0.02], [0, 0.024]]), { sides: 10, at: [x, 0, z], color: 0x34383a }); b.cylinder({ r: 0.006, h: 0.28, sides: 5, at: [x, 0.03, z], color: D });
    P([[-0.032, 0.112], [-0.028, 0.086], [-0.01, 0.08], [0.012, 0.086], [0.03, 0.1], [0.026, 0.126], [0.004, 0.148], [-0.018, 0.142]]); P([[0.012, 0.088], [0.03, 0.074], [0.042, 0.072], [0.058, 0.076], [0.05, 0.09], [0.03, 0.104]]); P([[0.046, 0.086], [0.056, 0.086], [0.053, 0.096]]); // head down, looking at the little one
    T([[-0.026, 0.1], [-0.03, 0.08], [-0.044, 0.07], [-0.058, 0.074], [-0.06, 0.086]], 0.006); P([[0.002, 0.022], [0.016, 0.022], [0.019, 0.044], [0.008, 0.052], [0.0, 0.042]]); P([[0.004, 0.048], [0.018, 0.048], [0.02, 0.064], [0.012, 0.058], [0.004, 0.064]]); T([[0.002, 0.026], [-0.012, 0.028], [-0.014, 0.04]], 0.004); }
  { const x = 0.68, z = -0.22; pot(b, x, 0.012, z, 0.075, 0.125, 0xb8602c); b.lathe([[0.07, 0], [0.09, 0.02], [0.08, 0.02], [0, 0.008]], { sides: 9, at: [x, 0, z], color: 0xa85424 }); // one big leaf, and two small ones
    for (const [dx, h, t] of [[0.0, 0.24, 0.1], [-0.06, 0.09, -1.3], [0.05, 0.09, 1.5]]) b.surf(2, 5, (u, v) => { const w = 0.05 * Math.sin(PI * (0.12 + 0.86 * v)) ** 0.7; return [x + dx * v + Math.sin(t) * h * v + (u - 0.5) * 2 * w * Math.cos(t), 0.12 + Math.cos(t * v) * h * v, z + 0.02 * v + 0.018 * Math.cos((u - 0.5) * PI)]; }, { color: 0x4c7c2c, doubleSide: true, w: 0.08, h: 0.24 }); }
  pot(b, 0.82, 0, -0.12, 0.05, 0.08, 0xdcd0c4); sprout(b, 0.82, 0.07, -0.12, 7, 0.1, 0.05, 0x4c6c34);
  { const x = -0.74, z = -0.2, at = (t) => [x + 0.2 * t, 0.13 + 0.38 * t, z - 0.04 * t]; b.lathe([[0.06, 0], [0.085, 0.06], [0.082, 0.14], [0.072, 0.14], [0, 0.12, 0x2c2018]], { sides: 10, at: [x, 0, z], color: 0x3c4c94 }); b.tube([[x, 0.1, z], at(0.5), at(1)], 0.007, { sides: 4, color: 0x4c3c28 }); // a rubber plant, leaning in to look
    for (let i = 0; i < 17; i++) { const t = 0.08 + i / 17, [X, y, Z] = at(t), a = i * 2.4, L = 0.115 - 0.03 * t, c = Math.cos(a), s = Math.sin(a) * 0.6, lift = 0.1 + 0.7 * t; b.face([[X, y, Z], [X + c * L * 0.5 + s * 0.03, y + L * lift * 0.4 - 0.024, Z + s * L * 0.5], [X + c * L, y + L * lift, Z + s * L], [X + c * L * 0.5 - s * 0.03, y + L * lift * 0.6 + 0.024, Z + s * L * 0.5]], { w: 0.06, h: 0.06, doubleSide: true, color: [0x3c5830, 0x4c4430, 0x5c7c38, 0x34502c][i % 4] }); } }
  const cloth = (r, c, y) => b.poly([0, 1, 2, 3].map((i) => { const a = -0.08 + (i * PI) / 2; return [0.03 + Math.sin(a) * r, y, -0.225 + Math.cos(a) * r]; }), { color: c }); cloth(0.215, 0x9c2028, 0.003); cloth(0.165, 0xe8dcc8, 0.006); cloth(0.075, 0x9c2028, 0.009); for (let i = 0; i < 12; i++) { const s = i >> 2, t = ((i % 4) + 0.5) / 4, a = -0.08 + (s * PI) / 2, c = a + PI / 2, r = 0.122, X = lerp(Math.sin(a), Math.sin(c), t) * r, Z = lerp(Math.cos(a), Math.cos(c), t) * r; b.quad({ size: [0.03, 0.009], at: [0.03 + X, 0.0085, -0.225 + Z], rot: [-PI / 2, 0, i * 1.1], color: 0xb0484c }); }
  b.lathe([[0.03, 0], [0.066, 0.03], [0.07, 0.066], [0.062, 0.076], [0.056, 0.07], [0, 0.03, 0x4c7c60]], { sides: 12, sz: 0.62, at: [0.02, 0.012, -0.36], color: 0x84bc98, shade: (p) => 0.84 + 0.24 * Math.abs(Math.sin(p.x * 60)) }); b.lathe([[0.012, 0], [0.018, 0.012], [0, 0.026]], { sides: 6, at: [0.085, 0.045, -0.36], rot: [0, 0, -PI / 2], color: 0x84bc98 });
  b.lathe([[0.062, 0], [0.058, 0.014], [0.03, 0.026], [0.012, 0.03], [0.016, 0.042], [0, 0.045]], { sides: 11, at: [-0.14, 0, -0.39], color: 0xa49088 });
  for (const [x, z, h, t] of [[0.42, -0.45, 0.2, 0.2], [0.54, -0.42, 0.19, -0.3]]) { b.lathe([[0.044, 0], [0.03, h * 0.3], [0.014, h * 0.54], [0.021, h * 0.7], [0.008, h * 0.78], [0.014, h * 0.86, 0xe8c8b0], [0.034, h * 0.91], [0.016, h * 0.94], [0.014, h], [0, h]], { sides: 8, at: [x, 0, z], color: 0xf0ece0 }); for (const s of [-1, 1]) b.tube([[x + s * 0.018, h * 0.68, z], [x + s * 0.034, h * 0.56, z + 0.01], [x + s * 0.012 + t * 0.02, h * (s * t > 0 ? 0.7 : 0.5), z + 0.026]], 0.005, { sides: 3, color: 0xf0ece0 }); b.quad({ size: [0.012, 0.01], at: [x, h * 0.48, z + 0.03], color: 0xe0a04c }); }
  box(b, 0.26, 0.022, 0.04, -0.62, 0, -0.42, 0xe4e0d4); for (let k = 0; k < 3; k++) b.tube(Array.from({ length: 8 }, (_, i) => { const a = (i / 7) * TAU; return [-0.5 + Math.cos(a) * (0.075 - k * 0.012) + 0.02 * k, 0.006 + k * 0.006, -0.31 + Math.sin(a) * (0.03 + k * 0.012)]; }), 0.004, { sides: 3, color: 0x1c1c20 }); b.tube([[-0.36, 0.01, -0.38], [-0.4, 0.006, -0.3], [-0.47, 0.006, -0.26]], 0.004, { sides: 3, color: 0x1c1c20 }); box(b, 0.055, 0.016, 0.022, -0.42, 0, -0.27, 0x18181c); // leads
  b.tube([[0.27, 0.01, -0.31], [0.2, 0.006, -0.27], [0.17, 0.006, -0.32], [0.1, 0.006, -0.46], [-0.4, 0.006, -0.52]], 0.004, { sides: 3, color: 0xe4e0d4 }); box(b, 0.05, 0.015, 0.02, 0.19, 0, -0.29, 0xece8dc);
  const g = b.done({ name: 'home_bay_sill' }), l = new Shaper(rig); for (const [x, z] of LAMPS) l.lathe([[0.104, 0.262, 0x545c4c], [0.1, 0.274, 0xb8b870], [0.076, 0.33, 0xf4ecac], [0.052, 0.385, 0xd8d498], [0.049, 0.397, 0x545c4c]], { sides: 14, at: [x, 0, z], emissive: 1, doubleSide: true }).lathe([[0, 0.33], [0.045, 0.375], [0, 0.38]], { sides: 8, at: [x, 0, z], emissive: 1, color: 0xfffbe8 }); const m = [...l.build().children]; g.add(...m); return lit(g, m, on);
}
export function home_round_stool(rig) { const b = new Shaper(rig), c = 0x84583c, W = 'wood_dark'; b.lathe([[0.15, 0], [0.165, 0.02], [0.15, 0.045], [0, 0.048]], { sides: 11, at: [0, 0.56, 0], tex: W, color: 0xe0b898 }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.78; b.tube([[Math.sin(a) * 0.16, 0, Math.cos(a) * 0.16], [Math.sin(a) * 0.1, 0.57, Math.cos(a) * 0.1]], 0.014, { sides: 5, color: c }); const e = a + PI / 2; b.tube([[Math.sin(a) * 0.14, 0.2, Math.cos(a) * 0.14], [Math.sin(e) * 0.14, 0.2, Math.cos(e) * 0.14]], 0.009, { sides: 4, color: c }); } return end(b, 'home_round_stool'); }
/** Long curtains either side of a window on a black rod. y = 0 is the rod; `loops` for tab tops. */
export function home_curtains(rig, { width = 1.4, wide = 0.45, drop = 2.0, tex = null, color = 0xffffff, loops = false } = {}) {
  const b = new Shaper(rig), R = width / 2 + wide * 0.75, z = 0.085; b.tube([[-R, 0, z], [R, 0, z]], 0.011, { sides: 5, color: BLACK }); for (const s of [-1, 1]) { b.cylinder({ r: 0.022, rTop: 0.002, h: 0.06, sides: 5, at: [s * R, 0, z], rot: [0, 0, -s * PI / 2], color: BLACK }); box(b, 0.014, 0.014, z, s * (R - 0.04), -0.007, z / 2, BLACK, { faces: 'xXyY' }); }
  for (const s of [-1, 1]) { const x = s * (width / 2 + wide * 0.22); drape(b, x - wide / 2, x + wide / 2, -drop, loops ? -0.07 : 0.012, z, { tex, color, folds: 5, deep: 0.03, emissive: 0.06 }); if (loops) for (let i = 0; i < 5; i++) box(b, 0.035, 0.09, 0.03, x + (i - 2) * wide * 0.22, -0.075, z, color, { faces: 'xXzZ' }); }
  return end(b, 'home_curtains', 0);
}
/** A deep sill with things on it. `kind`: 'flag' or 'plants'. */
export function home_sill(rig, { width = 1.5, depth = 0.15, kind = 'plants' } = {}) {
  const b = new Shaper(rig), z = depth / 2; box(b, width, 0.03, depth, 0, -0.03, z, 0xe4dcc8);
  if (kind === 'flag') { box(b, 0.05, 0.012, 0.05, 0.22, 0, z, 0x8c6040); b.cylinder({ r: 0.003, h: 0.2, sides: 4, at: [0.22, 0.01, z], color: 0xe8e4d8 }); b.quad({ size: [0.075, 0.05], at: [0.26, 0.18, z], color: 0x2c5ca0, doubleSide: true }); for (const q of [-1, 1]) { b.quad({ size: [0.075, 0.01], at: [0.26, 0.18, z + q * 0.0015], rot: [0, q < 0 ? PI : 0, 0], color: 0xe8c43c }); b.quad({ size: [0.01, 0.05], at: [0.248, 0.18, z + q * 0.0022], rot: [0, q < 0 ? PI : 0, 0], color: 0xe8c43c }); } b.lathe([[0.02, 0], [0.026, 0.06], [0.022, 0.06], [0, 0.03]], { sides: 7, at: [0.33, 0, z], color: 0x3c8c68 }); for (const [x, h] of [[-0.012, 0.13], [0.012, 0.15]]) { b.cylinder({ r: 0.003, h, sides: 3, at: [0.33 + x, 0.03, z], color: 0x4c7c34 }); b.lathe([[0.006, 0], [0.018, 0.015], [0.014, 0.036], [0, 0.03]], { sides: 6, at: [0.33 + x, h + 0.03, z], color: 0xc82c34 }); } }
  else [-0.3, -0.02, 0.27].forEach((x, i) => { pot(b, x * width / 0.9, 0, z, 0.045, 0.08, WHITE); sprout(b, x * width / 0.9, 0.07, z, 8, 0.14 + i * 0.05, 0.05, [0x3c5c30, 0x5c7c3c, 0x34543c][i]); });
  return end(b, 'home_sill', 0);
}
/** A big flat black screen on glass shelves full of black boxes. The legs are chrome. The leads all go the same way, over the edge. */
export function home_tv(rig) {
  const b = new Shaper(rig), G = { opacity: 0.88, transparent: true }; for (const y of [0.05, 0.27, 0.5]) b.poly([[-0.4, y + 0.008, 0.2], [0.4, y + 0.008, 0.2], [0.575, y + 0.008, 0.06], [0.575, y + 0.008, -0.14], [0.4, y + 0.008, -0.2], [-0.4, y + 0.008, -0.2], [-0.575, y + 0.008, -0.14], [-0.575, y + 0.008, 0.06]], { color: 0x14181c }).surf(1, 1, (u, v) => [lerp(-0.4, 0.4, u), y - 0.006 + v * 0.014, 0.2], { color: 0x3c4c4c, w: 0.8, h: 0.014 }); for (const y of [0.05, 0.27, 0.5]) for (const s of [-1, 1]) b.surf(1, 1, (u, v) => [s * lerp(s > 0 ? 0.4 : 0.575, s > 0 ? 0.575 : 0.4, u), y - 0.006 + v * 0.014, s > 0 ? lerp(0.2, 0.06, u) : lerp(0.06, 0.2, u)], { color: 0x34403f, w: 0.2, h: 0.014 });
  for (const s of [-1, 1]) for (const z of [-0.13, 0.12]) b.cylinder({ r: 0.022, h: 0.5, sides: 8, at: [s * 0.44, 0, z], color: (z, y) => 0xb0b4b4, shade: (p) => 0.6 + 0.65 * Math.max(0, Math.sin(p.x * 70 + p.z * 40)) });
  box(b, 0.4, 0.06, 0.28, 0.16, 0.279, 0, 0xa4a4a4); box(b, 0.36, 0.05, 0.26, 0.17, 0.34, 0, 0x8c8c90); box(b, 0.36, 0.008, 0.004, 0.16, 0.305, 0.142, 0x24282c); box(b, 0.2, 0.02, 0.12, -0.26, 0.279, 0.04, 0x24242a, { rot: [0, 0.3, 0] }); box(b, 0.3, 0.045, 0.22, 0.2, 0.059, 0, 0x1c1c20); box(b, 0.24, 0.07, 0.2, -0.26, 0.059, 0, 0x9c9c98);
  box(b, 0.42, 0.018, 0.22, 0, 0.509, 0, 0x9ca0a4); box(b, 0.12, 0.07, 0.05, 0, 0.527, -0.04, 0x80848a); b.box({ size: [1.12, 0.65, 0.05], at: [0, 0.59, -0.02], color: 0x1c1c20 }); b.box({ size: [0.8, 0.46, 0.05], at: [0, 0.68, -0.07], taper: 0.94, color: 0x18181a, faces: 'xXyYz' }); b.quad({ size: [1.05, 0.56], at: [0, 0.925, 0.0065], seg: [4, 3], color: 0x20283a, shade: (p, u, v) => 0.6 + 0.8 * u * v }); b.quad({ size: [0.012, 0.008], at: [0.5, 0.605, 0.008], color: 0xff4030, emissive: 1 }); b.box({ size: [0.05, 0.03, 0.05], at: [0.46, 0.509, 0.11], color: 0x18181c }); b.quad({ size: [0.02, 0.01], at: [0.46, 0.524, 0.137], color: 0x48f078, emissive: 1 });
  for (const [x, c, k] of [[0.3, 0xece8dc, 0], [0.24, 0x1c1c20, 0.03], [0.34, 0xe4e0d4, -0.03]]) b.tube([[x, 0.56, -0.12], [x + 0.06, 0.52, -0.2], [x + 0.12 + k, 0.24, -0.215], [x + 0.08 + k, 0.03, -0.2], [x - 0.08, 0.008, -0.17 + k]], 0.005, { sides: 3, color: c }); return end(b, 'home_tv');
}
/** Half a glass bowl on the wall. The light goes up. */
export function home_uplight(rig, { on = true } = {}) {
  const b = new Shaper(rig); box(b, 0.1, 0.02, 0.05, 0, -0.105, 0.025, 0xd0c8b8); b.tube([[0, -0.09, 0.01], [0.005, -0.26, 0.008], [0, -0.45, 0.008]], 0.004, { sides: 3, color: 0xe4dccc }); const g = b.done({ name: 'home_uplight' }), l = new Shaper(rig);
  l.surf(10, 4, (u, v) => { const a = PI * (1 - u), r = Math.sin((0.12 + 0.88 * v) * PI / 2); return [Math.cos(a) * 0.16 * r, -0.1 + 0.13 * (1 - Math.cos(v * PI / 2)), 0.004 + Math.sin(a) * 0.12 * r]; }, { emissive: 1, doubleSide: true, color: (u, v) => (v > 0.6 ? 0xfffaf0 : 0xfff0d0) }); const m = l.build().children[0]; g.add(m); return lit(g, [m], on);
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
/** The desk that fills the corner behind the television, cut off slantwise, with whatever has been put down on it for now: an orange box of newspapers, a blue tub, a silver machine with its lead wound on top. x is along the wall it backs on to, and the corner is at +x. */
export function home_corner_desk(rig) {
  const b = new Shaper(rig), w = 0.95, d = 0.87, y = 0.74, X = w / 2, Z = d / 2, c = 0xf0944c, e = 0xd07c3c, o = { tex: PINE, color: c }; const top = [[-X, -Z], [-X, -Z + 0.34], [X - 0.34, Z], [X, Z], [X, -Z]];
  b.poly(top.map(([x, z]) => [x, y, z]), o); b.poly([...top].reverse().map(([x, z]) => [x, y - 0.028, z]), { color: 0x4c2c18 }); for (let i = 0; i < 3; i++) { const [x, z] = top[i], [p, q] = top[i + 1]; b.face([[x, y - 0.028, z], [p, y - 0.028, q], [p, y, q], [x, y, z]], { w: 0.4, h: 0.03, color: e }); }
  b.box({ size: [0.022, y - 0.028, 0.32], at: [-X + 0.03, 0, -Z + 0.165], ...o, color: e }); b.box({ size: [0.32, y - 0.028, 0.022], at: [X - 0.165, 0, Z - 0.03], ...o, color: e }); box(b, 0.3, 0.02, 0.26, X - 0.16, 0.3, Z - 0.17, 0, { ...o, faces: 'xXYzZ' }); b.quad({ size: [w - 0.04, 0.34], at: [0, y - 0.2, -Z + 0.015], ...o, color: dim(e, 0.7) });
  box(b, 0.3, 0.24, 0.24, -X + 0.22, 0, -Z + 0.17, 0xa88058); box(b, 0.3, 0.06, 0.26, -X + 0.22, 0.245, -Z + 0.17, 0x9c1c30, { rot: [0.06, 0, 0] });
  // orange, with two flaps up, and papers in it
  const M = Shaper.matrix([0.12, y, -Z + 0.19], [0, 0.22, 0]), O = 0xd85420; b.box({ size: [0.32, 0.2, 0.25], matrix: M, faces: 'xXzZ', color: O }); b.face([[-0.16, 0.0, 0.1265], [0.0, 0.0, 0.1265], [-0.16, 0.19, 0.1265]].concat([[-0.16, 0.19, 0.1265]]).slice(0, 4), { matrix: M, w: 0.1, h: 0.1, color: 0x24262c }); b.quad({ size: [0.12, 0.09], at: [0.1, 0.06, 0.127], matrix: M, color: 0xd0ccc0 }); b.box({ size: [0.3, 0.012, 0.23], at: [0, 0.17, 0], matrix: M, faces: 'Y', color: 0xe0d8c4 }); b.box({ size: [0.2, 0.014, 0.16], at: [0.01, 0.182, 0.0], rot: [0.1, 0.35, 0], matrix: M, color: 0xb8a48c }); b.box({ size: [0.12, 0.012, 0.09], at: [-0.03, 0.2, 0.02], rot: [0.1, 0.6, 0], matrix: M, color: 0x5c4c40 });
  for (const [p, r, W] of [[[0, 0.2, 0.125], [0.25, 0, 0], 0.32], [[0.16, 0.2, 0], [0, PI / 2, 0], 0.25], [[-0.16, 0.2, 0], [0, PI / 2, 0], 0.25]]) b.quad({ size: [W, 0.1], at: [p[0], p[1] + 0.05, p[2]], rot: r, matrix: M, color: p[0] ? 0xc89c6c : O, doubleSide: true });
  // blue
  const B = Shaper.matrix([X - 0.18, y, Z - 0.29], [0, PI / 2, 0]), U = 0x2454b8; b.box({ size: [0.42, 0.2, 0.26], taper: 1.1, matrix: B, faces: 'xXzZ', color: U }); b.quad({ size: [0.42, 0.26], at: [0, 0.16, 0], rot: FLAT, matrix: B, color: 0x343840 }); for (const s of [-1, 1]) { b.box({ size: [0.48, 0.018, 0.014], at: [0, 0.196, s * 0.146], matrix: B, faces: 'xXyYzZ', color: 0x2c64cc }); } b.lathe([[0.09, 0], [0.1, 0.02], [0, 0.04]], { sides: 9, sz: 0.7, at: [0.08, 0.165, 0.02], matrix: B, color: 0xb0a898 }); for (let i = 0; i < 4; i++) b.box({ size: [0.09, 0.05, 0.07], at: [-0.13 + 0.06 * (i % 2), 0.16 + 0.018 * i, 0.04 - 0.05 * (i >> 1)], rot: [0.4 * rand(i), i, 0.3], matrix: B, color: [0xd8dce0, 0xc0c8d0, 0xe8e8e8, 0xb8bcc8][i] });
  const R = Shaper.matrix([0.02, y, 0.07], [0, 0.75, 0]); b.box({ size: [0.3, 0.045, 0.22], matrix: R, color: 0xa8acb0 }); for (const x of [-0.06, 0.05]) b.quad({ size: [0.07, 0.018], at: [x, 0.022, 0.1115], matrix: R, color: 0x18181c }); for (let k = 0; k < 2; k++) b.tube(Array.from({ length: 10 }, (_, i) => { const a = (i / 9) * TAU; return [0.02 + Math.sin(a) * (0.08 - k * 0.02), 0.052 + k * 0.007, Math.cos(a) * (0.075 - k * 0.012)]; }), 0.005, { sides: 3, matrix: R, color: 0x1c1c20 });
  return end(b, 'home_corner_desk', 0.15);
}
/** A small table with a lace cloth, in the corner nobody can reach, and a lamp with a green shade that is always on. */
export function home_lamp_table(rig, { on = true } = {}) {
  const b = new Shaper(rig), y = 0.78; for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; b.tube([[Math.sin(a) * 0.2, 0.01, Math.cos(a) * 0.2], [Math.sin(a) * 0.09, 0.22, Math.cos(a) * 0.09], [0, 0.3, 0]], 0.014, { sides: 4, color: 0x34241c }); } b.lathe([[0.025, 0.28], [0.045, 0.4], [0.02, 0.5], [0.04, 0.64], [0.02, y]], { sides: 7, color: 0x3c2820 });
  b.lathe([[0.24, 0], [0.25, 0.015], [0, 0.02]], { sides: 14, at: [0, y, 0], color: 0xf0ecdc }); b.surf(28, 1, (u, v) => { const a = u * TAU, q = 0.252 + 0.012 * v; return [Math.sin(a) * q, y + 0.012 - v * (0.055 + 0.03 * Math.abs(Math.sin(a * 7))), Math.cos(a) * q]; }, { color: 0xe8e4d4, doubleSide: true, w: 1.5, h: 0.08 });
  b.lathe([[0.05, 0], [0.03, 0.02], [0.045, 0.07], [0.018, 0.12], [0.03, 0.16], [0.012, 0.2]], { sides: 8, at: [0, y + 0.02, 0], color: 0xece8dc }); b.tube([[-0.16, y, -0.14], [-0.16, y + 0.62, -0.14]], 0.01, { sides: 4, color: 0xd8d4c8 }); for (const [h, t] of [[0.18, 0.5], [0.56, -0.2]]) { const m = Shaper.matrix([-0.16, y + h, -0.14], [0, t, 0]); b.cylinder({ r: 0.045, rTop: 0.055, h: 0.13, sides: 8, at: [0, 0, 0.0], rot: OUT, matrix: m, color: 0xe0dcd0 }); b.cylinder({ r: 0.048, h: 0.004, sides: 8, at: [0, 0, 0.131], rot: OUT, caps: 't', matrix: m, color: 0x2c2c30 }); } // two spots on a pole, unplugged
  const g = b.done({ name: 'home_lamp_table', ground: 0.1 }), l = new Shaper(rig); l.lathe([[0.1, 0, 0x8cc434], [0.085, 0.08, 0xc8f060], [0.065, 0.14, 0x9cd040]], { sides: 12, at: [0, y + 0.2, 0], emissive: 1, doubleSide: true, shade: (p) => 0.86 + 0.14 * Math.sin(Math.atan2(p.x, p.z) * 24) }); const m = l.build().children[0]; g.add(m); return lit(g, [m], on);
}
/** A ball of paper flowers round one bulb, like something that would blow away if you breathed. */
export function home_dandelion(rig, { on = true } = {}) {
  const b = new Shaper(rig), r = 0.2, y0 = -0.42, N = 34; b.lathe([[0.012, -0.115], [0.034, -0.1], [0.045, -0.04], [0.045, 0]], { sides: 9, color: 0xece4d8 }); b.tube([[0, -0.1, 0], [0, y0 + 0.1, 0]], 0.004, { sides: 3, color: 0xe0d8c8 });
  const g = b.done({ name: 'home_dandelion' }), l = new Shaper(rig); l.lathe([[0, -0.07], [0.055, -0.04], [0.065, 0], [0.05, 0.045], [0, 0.06]], { sides: 8, at: [0, y0, 0], emissive: 1, color: 0xfff8d8 });
  for (let i = 0; i < N; i++) { const h = 1 - (2 * (i + 0.5)) / N, a = i * 2.39996, q = Math.sqrt(1 - h * h), n = [Math.cos(a) * q, h, Math.sin(a) * q], u = [-Math.sin(a), 0, Math.cos(a)], v = [n[1] * u[2], n[2] * u[0] - n[0] * u[2], -n[1] * u[0]], P = 7, tone = dim(0xffecc4, 0.72 + 0.28 * rand(i));
    for (let k = 0; k < P; k++) { const t = (k / P) * TAU + rand(i) * 2, c = Math.cos(t), s = Math.sin(t), p = (R, out, side) => { const x = c * R - s * side, z = s * R + c * side; return [0, 1, 2].map((j) => (j === 1 ? y0 : 0) + n[j] * (r + out) + u[j] * x + v[j] * z); }; l.face([p(0.01, 0, -0.004), p(0.074, 0.028, -0.008), p(0.074, 0.028, 0.008), p(0.01, 0, 0.004)], { w: 0.07, h: 0.01, emissive: 1, doubleSide: true, color: k % 2 ? tone : dim(tone, 0.86) }); } }
  const m = [...l.build().children]; g.add(...m); return lit(g, m, on);
}

// ---- dining room ----------------------------------------------------------------------------------------------------

/** A chair covered all over in grey-brown cloth, on pale legs. `cloth` is what somebody has hung over the back of it. */
export function home_dining_seat(rig, { cloth = false } = {}) {
  const b = new Shaper(rig), c = 0x887868, o = { tex: null }; for (const s of [-1, 1]) { b.box({ size: [0.036, 0.36, 0.036], at: [s * 0.185, 0, 0.19], taper: 1.15, color: 0xc88c50 }); b.box({ size: [0.036, 0.36, 0.036], at: [s * 0.185, 0, -0.2], rot: [0.0, 0, 0], taper: 1.15, color: 0xb87c44 }); }
  b.box({ size: [0.44, 0.13, 0.44], at: [0, 0.34, 0.01], color: c, ...o }); b.surf(3, 5, (u, v) => [(u - 0.5) * 0.42, lerp(0.4, 1.0, v), -0.145 - 0.075 * v ** 1.6], { color: c, w: 0.42, h: 0.6, ...o }); b.surf(3, 5, (u, v) => [(0.5 - u) * 0.42, lerp(0.34, 1.0, v), -0.205 - 0.045 * v ** 1.6], { color: dim(c, 0.85), w: 0.42, h: 0.66, ...o }); for (const s of [-1, 1]) b.surf(1, 4, (u, v) => { const t = s > 0 ? u : 1 - u; return [s * 0.21, lerp(0.4, 1.0, v), lerp(-0.145 - 0.075 * v ** 1.6, -0.205 - 0.045 * v ** 1.6, t)]; }, { color: dim(c, 0.75), w: 0.07, h: 0.6 }); b.quad({ size: [0.42, 0.032], at: [0, 1.0, -0.235], rot: FLAT, color: dim(c, 1.0) });
  if (cloth) { b.surf(6, 8, (u, v) => { const t = v * 2, f = 0.008 * Math.sin(u * 20); return t < 1 ? [(u - 0.5) * 0.45, lerp(0.74, 1.012, t), -0.17 - 0.03 * t + f] : [(0.5 - (1 - u)) * 0.45, lerp(1.012, 0.7, t - 1) - 0.05 * u, -0.236 - 0.012 * (t - 1) - Math.abs(f)]; }, { tex: 'cloth_stripes', uv: 'fit', w: 0.45, h: 0.6, doubleSide: true }); }
  return end(b, 'home_dining_seat');
}
/** Black iron on a chain: a dark cup in the middle, and round it four candles in glass. */
export function home_iron_lamp(rig, { on = true } = {}) {
  const b = new Shaper(rig), K = 0x1c1a1c, y = -0.98; b.lathe([[0.045, -0.06], [0.05, -0.05], [0.05, 0]], { sides: 9, color: K }); b.tube([[0, -0.05, 0], [0, -0.55, 0]], 0.006, { sides: 4, color: 0x34302c }); b.lathe([[0.075, y + 0.02], [0.08, y + 0.13], [0.045, y + 0.16], [0.045, y + 0.26], [0.0, y + 0.265]], { sides: 10, color: K, doubleSide: true }); b.tube([[0, y + 0.26, 0], [0, -0.55, 0]], 0.004, { sides: 3, color: K });
  b.tube(Array.from({ length: 13 }, (_, i) => [Math.sin((i / 12) * TAU) * 0.27, y + 0.05, Math.cos((i / 12) * TAU) * 0.27]), 0.007, { sides: 4, color: K }); const l = new Shaper(rig); l.lathe([[0.07, y + 0.022], [0, y + 0.028]].reverse(), { sides: 10, emissive: 1, doubleSide: true, color: 0xffe4a0 }); l.lathe([[0, y - 0.0], [0.03, y + 0.03], [0, y + 0.06]], { sides: 7, emissive: 1, color: 0xfff4d0 });
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.5, x = Math.sin(a) * 0.27, z = Math.cos(a) * 0.27; b.tube([[x, y + 0.05, z], [0, -0.55, 0]], 0.003, { sides: 3, color: 0x34302c }); b.tube([[Math.sin(a) * 0.07, y + 0.05, Math.cos(a) * 0.07], [x, y + 0.05, z]], 0.006, { sides: 4, color: K }); b.lathe([[0.02, 0], [0.042, 0.012], [0.05, 0.03]], { sides: 7, at: [x * 1.08, y + 0.03, z * 1.08], color: 0xb8c4c4, opacity: 0.6, transparent: true, emissive: 0.4, doubleSide: true }); b.cylinder({ r: 0.011, h: 0.13, sides: 6, at: [x * 1.08, y + 0.045, z * 1.08], caps: 't', color: 0xf0ecdc }); }
  const g = b.done({ name: 'home_iron_lamp' }), m = [...l.build().children]; g.add(...m); return lit(g, m, on);
}
/** Iron on the wall, three sides of a triangle, and one candle in it. */
export function home_sconce(rig) { const b = new Shaper(rig), K = 0x1c1a1c; for (const s of [-1, 1]) b.tube([[0, 0.24, 0.012], [s * 0.115, -0.22, 0.02]], 0.007, { sides: 4, color: K }); b.tube([[-0.115, -0.22, 0.02], [0.115, -0.22, 0.02]], 0.007, { sides: 4, color: K }); b.tube([[0, 0.24, 0.012], [0.02, 0.28, 0.012], [-0.01, 0.29, 0.012]], 0.006, { sides: 4, color: K }); box(b, 0.05, 0.012, 0.075, 0, -0.216, 0.05, K); b.lathe([[0.018, 0], [0.022, 0.025], [0.012, 0.028], [0.012, 0.09, 0x2c2828], [0, 0.09, 0x2c2828]], { sides: 7, at: [0, -0.205, 0.06], color: K }); return end(b, 'home_sconce', 0); }
/** Pictures behind glass. `kind` 'poster': white paper, a small picture, thin black frame. 'collage': a hundred snapshots cut up, white frame. */
export function home_poster(rig, { size: [w, h] = [0.32, 0.45], kind = 'poster' } = {}) {
  const b = new Shaper(rig), many = kind === 'collage', f = many ? 0.022 : 0.02, C = many ? 0xe8e4d8 : 0x18181c; b.quad({ size: [w - 2 * f, h - 2 * f], at: [0, 0, 0.007], color: many ? 0xffffff : 0xe8e4dc, ...(many ? { tex: 'picture_collage', uv: 'fit' } : {}) }); for (const s of [-1, 1]) { box(b, f, h, 0.026, s * (w / 2 - f / 2), -h / 2, 0.013, C); box(b, w - 2 * f, f, 0.026, 0, s * (h / 2 - f / 2) - f / 2, 0.013, C); }
  if (!many) { b.quad({ size: [0.13, 0.17], at: [0, 0.045, 0.009], color: 0x7c94a4 }); b.quad({ size: [0.13, 0.06], at: [0, -0.01, 0.0105], color: 0x5c7450 }); b.lathe([[0.046, 0], [0.046, 0.001], [0.026, 0.001], [0.026, 0]], { sides: 14, at: [0, 0.06, 0.012], rot: OUT, color: 0x24303c }); for (const [y, W] of [[0.175, 0.17], [-0.075, 0.09], [-0.1, 0.05], [-0.15, 0.12]]) b.quad({ size: [W, 0.009], at: [0, y, 0.009], color: 0x8c8c88 }); }
  return end(b, 'home_poster', 0);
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
export function home_dining_table(rig) { // nearly black, a pale cloth along it, laid for two
  const b = new Shaper(rig), w = 1.6, d = 0.8, y = 0.74, W = { tex: 'wood_dark' }; box(b, w, 0.035, d, 0, y - 0.035, 0, 0x5c5450, { ...W, faces: 'xXyYzZ' }); box(b, w - 0.12, 0.08, d - 0.12, 0, y - 0.115, 0, 0x4c4440, { ...W, faces: 'xXzZ' }); for (const s of [-1, 1]) for (const t of [-1, 1]) b.box({ size: [0.075, y - 0.04, 0.075], at: [s * (w / 2 - 0.045), 0, t * (d / 2 - 0.045)], ...W, color: 0x504844 });
  b.quad({ size: [1.3, 0.3], at: [0, y + 0.004, 0], rot: FLAT, color: 0xe4dccc }); for (const s of [-1, 1]) b.quad({ size: [0.02, 0.3], at: [s * 0.6, y + 0.007, 0], rot: FLAT, color: 0xb0a490 }); b.lathe([[0.07, 0], [0.16, 0.06], [0.15, 0.06], [0, 0.015]], { sides: 11, at: [0, y + 0.007, 0], color: 0x5c7c84 }); for (let i = 0; i < 4; i++) b.lathe([[0, 0], [0.035, 0.03], [0, 0.066]], { sides: 7, at: [Math.sin(i * 1.7) * 0.055, y + 0.035, Math.cos(i * 1.7) * 0.055], color: i % 2 ? 0xa83020 : 0xc88c34 });
  for (const [x, z] of [[-0.45, 0.26], [-0.45, -0.26]]) b.lathe([[0.06, 0], [0.11, 0.012], [0.1, 0.014], [0, 0.006]], { sides: 11, at: [x, y, z], color: 0xe8e4d8 }); return end(b, 'home_dining_table', 0.2);
}
/** A tall lamp on a thin stem, for the corner. */
export function home_floor_lamp(rig, { on = true } = {}) {
  const b = new Shaper(rig), K = 0x26242a; b.lathe([[0.14, 0], [0.14, 0.014], [0.03, 0.03], [0, 0.034]], { sides: 14, color: K }); b.cylinder({ r: 0.011, h: 1.42, sides: 6, at: [0, 0.03, 0], color: K }); b.tube([[0.03, 1.42, 0.04], [0.032, 1.24, 0.045]], 0.002, { sides: 3, color: 0xb8a878 });
  const g = b.done({ name: 'home_floor_lamp' }), l = new Shaper(rig); l.lathe([[0.19, 1.36, 0xf0d8a4], [0.165, 1.5, 0xfff0c8], [0.135, 1.64, 0xf0dcb0]], { sides: 14, emissive: 1, doubleSide: true }); const m = [...l.build().children]; g.add(...m); return lit(g, m, on);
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
