// Things set into walls: doors, archways, windows and their curtains. All are built in the wall's own frame:
// origin at the given position on the wall, +x to the right as you face it, +y up, +z into the room.
import * as THREE from 'three';
import { MeshBuilder } from '../ps1/kit.js';
import { ps1Material } from '../ps1/material.js';
import { getTexture } from '../ps1/textures.js';
import { DOOR } from './layout.js';
import { board, SINK, TUCK } from './shell.js';

export const CASING = 0.08; // width of the trim around doors and archways
const PROUD = 0.025; // how far casing stands out from the wall
const DOORSTEP = 0x7a5a40;
const DEEP = 0.08; // depth of a door recess
export const LEAF_Z = -0.035; // the door itself sits a little inside the wall

/** Makes a mesh of pure light: added over what is already drawn, and never fighting the floor it lies on. */
function glowing(mesh) {
  mesh.name = 'beams'; mesh.renderOrder = 2;
  Object.assign(mesh.material, { blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  return mesh;
}

// ---- doors

/** What to cut out of the wall for a door: up to 2 cm under its casing. `u` is its position along the wall. */
export function doorOpening(side, u, y = 0, width = DOOR.width) {
  const half = width / 2 + CASING - TUCK;
  return { side, u0: u - half, u1: u + half, y0: y, y1: y + DOOR.height + CASING - TUCK };
}

const grounded = (y) => (p) => (p.y < y + 0.15 ? 0.72 : 1);

export function doorFrame(b, matrix, { color, y = 0, width = DOOR.width } = {}) {
  const w = width / 2, h = DOOR.height, o = { matrix, color, shade: grounded(y) };
  board(b, [w, -SINK, -DEEP], [w + CASING, h, PROUD], { along: 'y', faces: 'ZxX', ...o });
  board(b, [-w - CASING, -SINK, -DEEP], [-w, h, PROUD], { along: 'y', faces: 'ZxX', ...o });
  board(b, [-w - CASING, h, -DEEP], [w + CASING, h + CASING, PROUD], { faces: 'ZyYxX', ...o });
  board(b, [-w, -SINK, -DEEP], [w, 0.012, 0.03], { faces: 'ZY', ...o, color: DOORSTEP, shade: null });
}

const DOOR_TEXTURE = { front: 'door_front', white: 'door_white', closet: 'door_closet', old: 'door_old', pine: 'door_pine', cellar: 'door_cellar', glass: 'door_glass' };
const PAIR = new Set(['closet', 'glass']);

/** A small round pull, for closets. */
function pull(b, x, z, matrix) {
  const brass = { tex: 'brass', rot: [Math.PI / 2, 0, 0], matrix, sides: 6 };
  b.cylinder({ r: 0.01, h: 0.018, at: [x, 1.03, z], caps: '', ...brass });
  b.cylinder({ r: 0.011, rTop: 0.02, h: 0.012, at: [x, 1.03, z + 0.014], caps: '', ...brass });
  b.cylinder({ r: 0.02, rTop: 0.011, h: 0.01, at: [x, 1.03, z + 0.026], ...brass });
}

/** The handle on the side facing +z, at about a metre, on the right; closets are a pair of doors with a pull each. `z` is the face of the door. */
export function doorHandle(b, style, { matrix = null, z = LEAF_Z, side = 1 } = {}) {
  if (PAIR.has(style)) { for (const s of [-1, 1]) pull(b, s * 0.047, z, matrix); return; }
  const x = side * (DOOR.width / 2 - 0.075), rot = [Math.PI / 2, 0, 0], brass = { tex: 'brass', rot, matrix };
  b.cylinder({ r: 0.034, rTop: 0.03, h: 0.01, sides: 8, at: [x, 1, z], ...brass, color: 0xd8c8a8 });
  b.cylinder({ r: 0.012, h: 0.03, sides: 5, at: [x, 1, z + 0.008], caps: '', ...brass, color: 0xb0a080 });
  b.cylinder({ r: 0.018, rTop: 0.034, h: 0.02, sides: 8, at: [x, 1, z + 0.032], caps: '', ...brass });
  b.cylinder({ r: 0.034, rTop: 0.02, h: 0.018, sides: 8, at: [x, 1, z + 0.052], ...brass });
  if (style === 'front') { // a deadbolt above
    b.cylinder({ r: 0.028, rTop: 0.024, h: 0.012, sides: 8, at: [x, 1.14, z], ...brass, color: 0xd8c8a8 });
    b.box({ size: [0.012, 0.034, 0.014], at: [x, 1.123, z + 0.018], tex: 'brass', matrix });
  }
}

/** The closed door in a wall: the thing you aim at. `gap` lifts it to let light out underneath. */
export function doorLeaf(rig, style, { gap = 0, width = DOOR.width } = {}) {
  const b = new MeshBuilder(rig), y0 = gap || -0.02, y1 = DOOR.height + 0.03;
  b.quad({ size: [width + 0.06, y1 - y0], at: [0, (y0 + y1) / 2, LEAF_Z], seg: [2, 4], tex: DOOR_TEXTURE[style], shade: (p, s, t) => (t < 0.01 ? 0.8 : t > 0.99 ? 0.82 : 1) });
  doorHandle(b, style);
  if (gap) b.quad({ size: [DOOR.width + 0.02, gap + 0.02], at: [0, gap / 2, LEAF_Z - 0.015], color: 0xffc070, emissive: 1, fog: 0.12, uv: 'fit' });
  return b.build();
}

/** Lamplight spilling out under a door and across the floor. Unlike the walls it is not lost in the fog, so it can be seen from the far end. */
export function doorSpill(rig, matrix) {
  const b = new MeshBuilder(rig), w = DOOR.width / 2 - 0.02, reach = 1.3, wide = w + 0.3;
  b.face([[-wide, 0.024, reach], [wide, 0.024, reach], [w, 0.024, 0.03], [-w, 0.024, 0.03]], {
    w: 1, h: 1, seg: [4, 5], matrix, color: 0xff9a48, emissive: 1, opacity: 1, transparent: true, fog: 0, uv: 'fit',
    shade: (p, s, t) => 0.55 * t * t * t * Math.sin(Math.PI * (0.1 + 0.8 * s)),
  });
  return glowing(b.build().children[0]);
}

/**
 * Free-standing door leaves with thickness, both faces and edges: one, or two for a closet. Each has its origin at its
 * hinge, at the back, so it opens clear of the frame. userData.swing is the sign of rotation.y that opens it away from +z.
 */
export function swingingDoor(rig, style) {
  const pair = PAIR.has(style), w = DOOR.width / (pair ? 2 : 1), h = DOOR.height, T = pair ? 0.03 : 0.045, tex = DOOR_TEXTURE[style];
  return (pair ? [1, -1] : [1]).map((hand) => { // 1: hinged on the left
    const b = new MeshBuilder(rig), matrix = MeshBuilder.matrix([(hand * w) / 2, 0, T]), back = MeshBuilder.matrix([(hand * w) / 2, 0, 0], [0, Math.PI, 0]);
    const uvRect = !pair ? [0, 0, 1, 1] : hand > 0 ? [0, 0, 0.5, 1] : [0.5, 0, 1, 1], seg = [pair ? 2 : 4, 8];
    b.quad({ size: [w, h], at: [0, h / 2, 0], seg, tex, matrix, uvRect });
    b.quad({ size: [w, h], at: [0, h / 2, 0], seg, tex, matrix: back, uvRect });
    b.box({ size: [w, h, T], at: [0, 0, -T / 2], faces: 'xXYy', seg: h / 8, tex: style === 'front' ? 'wood_dark' : 'baseboard', matrix, uvRect: [0, 0.4, 0.05, 0.6] });
    if (pair) { const x = hand * (w / 2 - 0.047); pull(b, x, 0, matrix); pull(b, -x, 0, back); } else { doorHandle(b, style, { matrix, z: 0 }); doorHandle(b, style, { matrix: back, z: 0, side: -1 }); }
    const leaf = b.build();
    leaf.name = 'leaf'; leaf.position.x = (-hand * DOOR.width) / 2; leaf.userData.swing = hand;
    return leaf;
  });
}

/** Casing on both sides of a free-standing door frame, open in the middle. */
export function standingFrame(b, { color, depth = 0.14 } = {}) {
  const w = DOOR.width / 2, h = DOOR.height, z0 = -depth / 2, z1 = depth / 2, o = { color, cell: 0.35 };
  board(b, [w, 0, z0], [w + CASING, h, z1], { along: 'y', faces: 'ZzxX', ...o });
  board(b, [-w - CASING, 0, z0], [-w, h, z1], { along: 'y', faces: 'ZzxX', ...o });
  board(b, [-w - CASING, h, z0], [w + CASING, h + CASING, z1], { faces: 'ZzyYxX', ...o });
}

// ---- archways

const THICK = 0.15;

/** The two holes an archway needs, one in each room's wall. `at` maps a room id to the side of it the arch is on. */
export function archOpening(arch, side) {
  const half = arch.width / 2 + CASING - TUCK;
  return { side, u0: arch.center - half, u1: arch.center + half, y0: arch.sill ? arch.sill - CASING + TUCK : 0, y1: arch.height + CASING - TUCK };
}

export function archway(b, arch, { color } = {}) {
  const mid = (arch.from + arch.to) / 2, w = arch.width / 2, h = arch.height, z = THICK / 2 + PROUD, foot = arch.sill ?? -SINK;
  const matrix = arch.axis === 'z' ? MeshBuilder.matrix([arch.center, 0, mid]) : MeshBuilder.matrix([mid, 0, arch.center], [0, Math.PI / 2, 0]);
  const o = { matrix, color, shade: grounded(0) };
  board(b, [w, foot, -z], [w + CASING, h, z], { along: 'y', faces: 'ZzxX', ...o });
  board(b, [-w - CASING, foot, -z], [-w, h, z], { along: 'y', faces: 'ZzxX', ...o });
  board(b, [-w - CASING, h, -z], [w + CASING, h + CASING, z], { faces: 'ZzyYxX', ...o });
  if (arch.sill) { board(b, [-w - CASING, foot - CASING, -z], [w + CASING, foot, z], { faces: 'ZzyYxX', ...o }); return; }
  board(b, [-w, -SINK, -z - 0.005], [w, 0.012, z + 0.005], { faces: 'ZzY', ...o, color: DOORSTEP, shade: null });
  if (arch.square) return;
  // Cut corners turn the doorway into an arch.
  const c = 0.2, d = THICK / 2 - 0.005, flat = { tex: 'baseboard', color, matrix, uvRect: [0, 0.4, 0.2, 0.6], w: c, h: c };
  for (const s of [-1, 1]) {
    const top = [s * w, h, 0], low = [s * w, h - c, 0], side = [s * (w - c), h, 0], at = (p, q) => [p[0], p[1], q];
    const front = s > 0 ? [low, top, side] : [low, side, top];
    b.face([...front.map((p) => at(p, d)), at(front[0], d)], flat);
    b.face([at(front[0], -d), at(front[2], -d), at(front[1], -d), at(front[0], -d)], flat);
    const under = s > 0 ? [at(low, d), at(side, d), at(side, -d), at(low, -d)] : [at(low, -d), at(side, -d), at(side, d), at(low, d)];
    b.face(under, { ...flat, shade: () => 0.86 });
  }
}

// ---- windows

const SILL = 0.035, PANE_Z = -0.1, REVEAL = 0.12, WCASING = 0.07;

export function windowOpening(def, side) {
  if (def.bay) { const [w, h] = def.size; return { side, u0: def.pos[2] - w / 2 + TUCK, u1: def.pos[2] + w / 2 - TUCK, y0: 0, y1: def.pos[1] + h / 2 - TUCK }; } // open to the floor: the radiator stands in under the stone
  if (def.deep) { const u = side === 'N' || side === 'S' ? def.pos[0] : def.pos[2], [w, h] = def.size; return { side, u0: u - w / 2, u1: u + w / 2, y0: def.pos[1] - h / 2, y1: def.pos[1] + h / 2 }; }
  const u = side === 'N' || side === 'S' ? def.pos[0] : def.pos[2], half = def.size[0] / 2 + WCASING - TUCK, h = def.size[1] / 2;
  return { side, u0: u - half, u1: u + half, y0: def.pos[1] - h - TUCK, y1: def.pos[1] + h + WCASING - TUCK };
}

/** Glazing: how many panes across and down. */
const panes = ({ size: [W, H], view, panes: given }) => given ?? (view === 'frosted' ? [1, 1] : [Math.max(2, Math.round(W / 0.6)), H > 0.8 ? 2 : 1]);

/** A small window at the far end of a thick wall: a white recess that narrows on the way out, and tiles where the sill is. */
function deepWindow(b, matrix, { size: [W, H], deep: D }) {
  const w = W / 2 + 0.004, h = H / 2 + 0.004, i = w - 0.049, t = h - 0.059, u = -h + 0.015, g = 0.036, o = { matrix, color: 0xf4f4f4 }, fade = (p, s, v) => 0.8 + 0.2 * v;
  b.face([[-w, -h, 0], [-i, u, -D], [-i, t, -D], [-w, h, 0]], { w: D, h: H, ...o, shade: (p, s) => 0.72 + 0.2 * s }); b.face([[i, u, -D], [w, -h, 0], [w, h, 0], [i, t, -D]], { w: D, h: H, ...o, shade: (p, s) => 1 - 0.2 * s });
  b.face([[-i, t, -D], [i, t, -D], [w, h, 0], [-w, h, 0]], { w: W, h: D, ...o, shade: fade });
  b.face([[-w, -h, 0], [w, -h, 0], [i, u, -D], [-i, u, -D]], { w: W, h: D, matrix, color: 0xf4ece4, shade: fade }); // glazed tiles, dark joints
  for (const x of [-0.31, 0.02, 0.34]) b.face([[x * W - 0.004, -h + 0.002, 0], [x * W + 0.004, -h + 0.002, 0], [x * W * 0.84 + 0.003, u + 0.002, -D], [x * W * 0.84 - 0.003, u + 0.002, -D]], { w: 0.01, h: D, matrix, color: 0x342c28 });
  board(b, [-w, -h - 0.018, 0], [w, -h, 0.012], { faces: 'ZYyxX', matrix, color: 0xd0b890 });
  for (const [m, z0, z1, c] of [[0, -D, -D + 0.02, 0.92], [g, -D - 0.02, -D + 0.008, 1]]) { // the frame, and the casement inside it
    const x = i - m, y1 = t - m, y0 = u + m, q = { matrix, tex: 'plastic_white', color: 0xffffff, shade: () => c }; board(b, [-x, y1 - g, z0], [x, y1, z1], { faces: 'Zy', ...q }); board(b, [-x, y0, z0], [x, y0 + g, z1], { faces: 'ZY', ...q });
    board(b, [-x, y0 + g, z0], [-x + g, y1 - g, z1], { along: 'y', faces: 'ZX', ...q }); board(b, [x - g, y0 + g, z0], [x, y1 - g, z1], { along: 'y', faces: 'Zx', ...q });
  }
  for (const s of [-1, 1]) b.box({ size: [0.012, 0.05, 0.014], at: [s * (i - g), u + 0.09, -D + 0.02], matrix, color: 0x9098a0 }); // catches
}

/** A plain hinged window standing in its frame, w by h, its foot in the middle at the origin. `catches`: sides (-1, 1) with two little oval ones; `handle`: a side with a lever halfway up. */
function casement(b, matrix, w, h, { color, catches = [], handle = 0, past = [0, 0] }) { // `past`: how far the frame runs on to the left and right, behind what it meets
  const x = w / 2, o = { matrix, color, tex: 'plastic_white' };
  for (const [m, r, z0, z1, k] of [[0, 0.052, -0.05, 0, 0.94], [0.04, 0.045, -0.04, 0.012, 1.04]]) {
    const X = x - m, y0 = m, y1 = h - m, q = { ...o, shade: () => k }, e = m ? 0 : 0.02, l = -X - (m ? 0 : past[0]), g = X + (m ? 0 : past[1]);
    board(b, [l, y1 - r, z0], [g, y1 + e, z1], { faces: 'Zy', ...q }); board(b, [l, y0 - e, z0], [g, y0 + r, z1], { faces: 'ZY', ...q });
    board(b, [l, y0 + r, z0], [-X + r, y1 - r, z1], { along: 'y', faces: 'ZX', ...q }); board(b, [X - r, y0 + r, z0], [g, y1 - r, z1], { along: 'y', faces: 'Zx', ...q });
  }
  const steel = { matrix, color: 0xa8a49c };
  for (const s of catches) for (const t of [0.2, 0.8]) b.box({ size: [0.018, 0.05, 0.022], at: [s * (x - 0.035), h * t, 0.012], ...steel });
  if (handle) { b.box({ size: [0.022, 0.06, 0.012], at: [handle * (x - 0.02), h * 0.46, 0.012], ...steel }); b.box({ size: [0.018, 0.13, 0.016], at: [handle * (x - 0.02), h * 0.46 - 0.1, 0.03], ...steel }); }
}

/**
 * A bay: the wall opens, and the window stands `bay.depth` further out, two casements in front (`bay.front` wide) and one
 * slantwise on each side. A deep stone board across the whole of it, and under the board room for a radiator.
 */
function bayWindow(b, matrix, { size: [W, H], pos: [, Y], bay: { depth: D, front } }, color) {
  const w = W / 2, f = front / 2, J = 0.13, lo = -H / 2, hi = H / 2, floor = -Y, white = { matrix, color: 0xf0e8d8 };
  const soft = (p, u, v) => 0.72 + 0.28 * v;
  // the ceiling of it, in strips, so that light and fog have corners to work with
  for (let i = 0; i < 4; i++) { const x = (t) => -1 + t * 0.5, a = x(i), c = x(i + 1); b.face([[a * f, hi, -D], [c * f, hi, -D], [c * w, hi, 0], [a * w, hi, 0]], { w: 0.5, h: D, seg: [1, 2], ...white, shade: soft }); }
  for (const s of [-1, 1]) { const T = [[s * f, hi, -D], [s * w, hi, -J], [s * w, hi, 0]]; b.face([...(s > 0 ? T : [T[0], T[2], T[1]]), T[0]], { w: 0.4, h: D, ...white, shade: () => 0.88 }); }
  for (const s of [-1, 1]) { const [n, m] = s < 0 ? [0, -J] : [-J, 0]; b.face([[s * w, lo, n], [s * w, lo, m], [s * w, hi, m], [s * w, hi, n]], { w: J, h: H, ...white, shade: () => 0.9 }); }
  // the board: two slabs that do not quite meet, their front edge out over the radiator
  const lip = 0.02, stone = { matrix, tex: 'stone_sill', color: 0xffffff };
  for (const s of [-1, 1]) { const [a, c] = s < 0 ? [-1, 0] : [0, 1], m = [a, (a + c) / 2, c]; for (let i = 0; i < 2; i++) b.face([[m[i] * w, lo, lip], [m[i + 1] * w, lo, lip], [m[i + 1] * f, lo, -D], [m[i] * f, lo, -D]], { w: 0.5, h: 0.62, seg: [1, 2], ...stone, uvRect: [m[i], 0, m[i + 1], 0.62], shade: (p, u, v) => 1 - 0.12 * v }); }
  for (const s of [-1, 1]) { const T = [[s * w, lo, lip], [s * w, lo, -J], [s * f, lo, -D]]; b.face([...(s > 0 ? T : [T[0], T[2], T[1]]), T[0]], { w: 0.3, h: 0.5, ...stone, shade: () => 0.9 }); }
  b.box({ size: [W, 0.045, 0.02], at: [0, lo - 0.045, lip / 2], faces: 'Z', ...stone, color: 0xd8d0c0 }); b.box({ size: [0.006, 0.045, 0.002], at: [0, lo - 0.045, lip + 0.001], faces: 'Z', matrix, color: 0x6c6458 });
  // under it
  const back = -0.17, top = lo - 0.045, wall = { matrix, tex: 'plaster_pink', w: W, h: top - floor };
  b.face([[-w, floor, back], [w, floor, back], [w, top, back], [-w, top, back]], { ...wall, seg: [3, 2], uv: 'tile', shade: (p, u, v) => 0.62 - 0.2 * v }); for (const s of [-1, 1]) { const [n, m] = s < 0 ? [0, back] : [back, 0]; b.face([[s * w, floor, n], [s * w, floor, m], [s * w, top, m], [s * w, top, n]], { ...wall, w: 0.17, uv: 'tile', shade: () => 0.6 }); }
  b.face([[-w, top, back], [w, top, back], [w, top, lip], [-w, top, lip]], { w: W, h: 0.2, matrix, color: 0x6c6458 }); b.face([[-w, floor, 0.0], [w, floor, 0.0], [w, floor, back], [-w, floor, back]], { w: W, h: 0.17, seg: [3, 1], matrix, tex: 'parquet', uv: 'tile', shade: () => 0.55 });
  // the glass stands in these
  const L = Math.hypot(w - f, D - J), turn = Math.atan2(D - J, w - f), set = (x, z, yaw) => matrix.clone().multiply(MeshBuilder.matrix([x, lo, z], [0, yaw, 0]));
  for (const s of [-1, 1]) { casement(b, set(s * f / 2, -D, 0), f, H, { color, handle: s < 0 ? 1 : 0, past: s < 0 ? [0.02, 0] : [0, 0.02] }); casement(b, set(s * (w + f) / 2, -(D + J) / 2, -s * turn), L, H, { color, catches: [s < 0 ? 1 : -1], past: [0.02, 0.02] }); }
  b.box({ size: [0.06, H, 0.01], at: [0, lo, -D - 0.02], faces: 'Z', matrix, color: 0xc8bca8 }); // behind the crack where the two in front meet
}

export function windowFrame(b, matrix, def, { color } = {}) {
  if (def.bay) { bayWindow(b, matrix, def, color); return; }
  if (def.deep) { deepWindow(b, matrix, def); return; }
  const [W, H] = def.size, w = W / 2, h = H / 2, o = { matrix, color };
  board(b, [w, -h, -REVEAL], [w + WCASING, h, 0.022], { along: 'y', faces: 'ZxX', ...o });
  board(b, [-w - WCASING, -h, -REVEAL], [-w, h, 0.022], { along: 'y', faces: 'ZxX', ...o });
  board(b, [-w - WCASING, h, -REVEAL], [w + WCASING, h + WCASING, 0.022], { faces: 'ZyYxX', ...o });
  if (def.door) board(b, [-w - WCASING, -h - WCASING, -REVEAL], [w + WCASING, -h, 0.022], { faces: 'ZyYxX', ...o }); // glass in a door has no sill
  else {
    board(b, [-w - WCASING - 0.03, -h - SILL, -REVEAL], [w + WCASING + 0.03, -h, 0.07], { faces: 'ZYyxX', ...o });
    board(b, [-w - WCASING, -h - SILL - 0.06, 0], [w + WCASING, -h - SILL, 0.014], { faces: 'ZyxX', ...o, shade: () => 0.85 });
  }
  // Sash and glazing bars, seen against the light. Pieces butt together, so none overlap.
  const post = def.post ?? 0, r = post ? 0.06 : 0.035, z0 = -0.07, z1 = -0.045, bar = post || 0.022, dim = { ...o, shade: () => (post ? 1.15 : 0.8) }; // post: two casements meeting at a wide middle
  board(b, [-w, h - r, z0], [w, h, z1], { faces: 'Zy', ...dim });
  board(b, [-w, -h, z0], [w, -h + r, z1], { faces: 'ZY', ...dim });
  board(b, [-w, -h + r, z0], [-w + r, h - r, z1], { along: 'y', faces: 'ZX', ...dim });
  board(b, [w - r, -h + r, z0], [w, h - r, z1], { along: 'y', faces: 'Zx', ...dim });
  const [cols, rows] = panes(def);
  let left = -w + r;
  for (let i = 1; i <= cols; i++) {
    const x = i === cols ? w - r : -w + (W * i) / cols - bar / 2;
    for (let j = 1; j < rows; j++) { const y = -h + (H * j) / rows; board(b, [left, y - bar / 2, z0], [x, y + bar / 2, z1], { faces: 'Zy', ...dim }); }
    if (i < cols) board(b, [x, -h + r, z0], [x + bar, h - r, z1], { along: 'y', faces: 'ZxX', ...dim });
    left = x + bar;
  }
}

const VIEW = { depth: 9, size: 13, eye: 1.45, horizon: 0.38 }; // the picture is `size` metres square, with its horizon at eye height

/**
 * The world outside, painted on the pane but placed `VIEW.depth` metres behind it: the texture is shifted and scaled
 * for the camera's position, so it slides behind the glazing bars as you walk by. Costs one quad.
 */
export function windowPane(rig, def) {
  const [w, h] = def.size, frosted = def.view === 'frosted', name = `window_${def.view}`;
  const mirrored = (n) => { const t = getTexture(n).clone(); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.needsUpdate = true; return t; };
  const map = frosted ? getTexture(name) : mirrored(name);
  const material = ps1Material({ rig, map, emissive: 1, fog: frosted ? 0.3 : 0.2 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.02, h + 0.02), material);
  mesh.name = 'pane'; mesh.userData.tex = name;
  if (def.view === 'day') { const lit = mirrored('window_day_lit'); mesh.userData.setNeighbour = (home) => { material.uniforms.map.value = home ? lit : map; }; }
  mesh.position.set(def.pos[0] + Math.sin(def.yaw) * PANE_Z, def.pos[1], def.pos[2] + Math.cos(def.yaw) * PANE_Z);
  mesh.rotation.y = def.yaw;
  if (frosted) return mesh;
  const u = material.uniforms, W = w + 0.02, H = h + 0.02, front = new THREE.Vector3(Math.sin(def.yaw), 0, Math.cos(def.yaw));
  u.uTime = { value: 1 }; // makes uScroll a plain offset
  u.uAffine = { value: 0 };
  mesh.onBeforeRender = (renderer, scene, camera) => {
    const e = camera.matrixWorld.elements, dx = e[12] - mesh.position.x, dz = e[14] - mesh.position.z;
    const away = Math.max(0.05, dx * front.x + dz * front.z), k = VIEW.depth / away;
    const cx = dx * front.z - dz * front.x, cy = e[13] - def.pos[1]; // camera, along the pane and above its centre
    const rx = (W * (1 + k)) / VIEW.size, ry = (H * (1 + k)) / VIEW.size;
    u.uRepeat.value.set(rx, ry);
    u.uScroll.value.set(0.5 - rx / 2 - (cx * k) / VIEW.size, VIEW.horizon - ry / 2 - (cy * k) / VIEW.size + (def.pos[1] - VIEW.eye) / VIEW.size);
    material.uniformsNeedUpdate = true;
  };
  return mesh;
}

/**
 * What the window lets in: a patch of light on the floor for each pane, and faint sheets of it hanging in the air between.
 * The sun is low in the south-west, so only south and west windows get any; the moon is wherever it likes. Added on top of
 * the picture, so its colour is its strength. Returns null when there is nothing to show.
 */
export function windowBeams(rig, def, side) {
  const night = def.view === 'night';
  if (def.beams === false) return null; // brighter inside than out
  if (!night && (def.view !== 'day' || !'SW'.includes(side))) return null;
  const [dx, dz] = night ? [Math.sin(def.yaw) + 0.2, Math.cos(def.yaw)] : [0.72, -0.95]; // drift per metre of fall
  const [W, H] = def.size, [cols, rows] = panes(def), low = def.pos[1] - H / 2, right = [Math.cos(def.yaw), -Math.sin(def.yaw)];
  const clear = def.curtains ? 0.6 : 0.96, rim = 0.03, b = new MeshBuilder(rig), o = { w: 1, h: 1, opacity: 1, transparent: true, emissive: 1, fog: 0, doubleSide: true, uv: 'fit' };
  const color = night ? 0x5868b0 : 0xffb868, dim = (k) => () => k;
  const at = (u, y) => [def.pos[0] + right[0] * u, y, def.pos[2] + right[1] * u];
  const land = (u, y) => { const p = at(u, y); return [p[0] + dx * y, 0.024, p[2] + dz * y]; }; // just above any rug
  for (let i = 0; i < cols; i++) {
    const u0 = Math.max((-W * clear) / 2, -W / 2 + (W * i) / cols + rim), u1 = Math.min((W * clear) / 2, -W / 2 + (W * (i + 1)) / cols - rim);
    if (u1 - u0 < 0.05) continue;
    for (let j = 0; j < rows; j++) {
      const y0 = low + (H * j) / rows + rim, y1 = low + (H * (j + 1)) / rows - rim;
      b.face([land(u0, y0), land(u1, y0), land(u1, y1), land(u0, y1)], { ...o, seg: [2, 2], color, shade: dim(0.34 - 0.06 * j) });
    }
    for (const u of [u0 * 0.7 + u1 * 0.3, u0 * 0.3 + u1 * 0.7]) // fades in away from the glass, and is gone by the floor
      b.face([at(u, low), land(u, low), land(u, low + H), at(u, low + H)], { ...o, seg: [4, 1], color, shade: (p, s) => (night ? 0.045 : 0.07) * (s ? 1.25 * (1 - s) : 0) });
  }
  const mesh = b.build().children[0];
  return glowing(mesh);
}

/** Curtains on a rod: long ones for low windows, short ones over counters and beds. userData.sway(t) stirs them. */
export function curtains(rig, matrix, def, { color = 0xffffff, glow = 0.3 } = {}) {
  const [W, H] = def.size, long = def.pos[1] - H / 2 < 0.95, ext = long ? 0.16 : 0.05, b = new MeshBuilder(rig);
  const top = H / 2 + WCASING + 0.05, bottom = long ? 0.05 - def.pos[1] : -H / 2 - 0.09, z = 0.115, fold = 0.026;
  const half = W / 2 + ext, wide = ext + W * (long ? 0.2 : 0.17), n = Math.max(4, Math.round(wide / 0.07)), rows = long ? 5 : 3;
  const panel = (from, width, count, y0, y1, nrows) => {
    for (let i = 0; i < count; i++) {
      const x0 = from + (width * i) / count, x1 = from + (width * (i + 1)) / count, s = i & 1 ? 1 : -1;
      b.face([[x0, y0, z - fold * s], [x1, y0, z + fold * s], [x1, y1, z + fold * s * 0.6], [x0, y1, z - fold * s * 0.6]], {
        w: 1, h: 1, seg: [1, nrows], matrix, tex: 'curtain', color, emissive: glow, doubleSide: true,
        uvRect: [(x0 - from) / 0.45, y0 / 0.6, (x1 - from) / 0.45, y1 / 0.6], shade: (p, a, t) => (s > 0 ? 0.84 : 1) * (0.86 + 0.14 * a) * (t > 0.95 ? 0.85 : 1),
      });
    }
  };
  panel(-half, wide, n, bottom, top, rows);
  panel(half - wide, wide, n, bottom, top, rows);
  if (!long) panel(-half + wide, 2 * (half - wide), Math.round((2 * (half - wide)) / 0.09), top - 0.2, top, 1); // a little valance
  const group = b.build(), mesh = group.children[0], pos = mesh.geometry.attributes.position, rest = Float32Array.from(pos.array);
  pos.setUsage(THREE.DynamicDrawUsage);
  // Push along the room normal by how far each vertex hangs below the rod.
  const nx = Math.sin(def.yaw), nz = Math.cos(def.yaw), topY = def.pos[1] + top, drop = top - bottom;
  mesh.name = 'curtains';
  mesh.userData.sway = (t) => {
    const a = pos.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = rest[i], y = rest[i + 1], q = rest[i + 2], k = (topY - y) / drop, along = x * nz - q * nx;
      const s = k * k * (long ? 0.022 : 0.012) * (Math.sin(t * 0.7 + along * 2.1) + 0.5 * Math.sin(t * 1.13 + along * 4.7 + 1));
      a[i] = x + nx * s; a[i + 2] = q + nz * s;
    }
    pos.needsUpdate = true;
  };
  return mesh;
}

/** The curtain rod belongs with the room's other trim. */
export function curtainRod(b, matrix, def, { color } = {}) {
  const [W, H] = def.size, long = def.pos[1] - H / 2 < 0.95, half = W / 2 + (long ? 0.22 : 0.065), y = H / 2 + WCASING + 0.055, z = 0.115;
  b.cylinder({ r: 0.011, h: half * 2, sides: 5, at: [half, y, z], rot: [0, 0, Math.PI / 2], caps: '', matrix, tex: 'baseboard', color });
  for (const s of [-1, 1]) {
    if (long) b.box({ size: [0.04, 0.04, 0.04], at: [s * half, y - 0.02, z], rot: [0, Math.PI / 4, 0], faces: 'xXyYzZ', matrix, tex: 'baseboard', color });
    b.box({ size: [0.016, 0.016, z], at: [s * (half - 0.03), y - 0.02, z / 2], faces: 'xXyY', matrix, tex: 'baseboard', color });
  }
}
