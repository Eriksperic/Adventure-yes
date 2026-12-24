// Room shells: walls with openings, floors, ceilings, skirting, rails.
//
// Vertices snap to a coarse grid on screen, so two surfaces that meet must share exact vertices or a crack flickers
// between them. Every surface of a room is therefore cut along the same x, y and z lines. Where trim covers a joint
// instead, the wall runs 2 cm in behind it, and no further, so there is nothing for the depth buffer to fight over.
import { MeshBuilder } from '../ps1/kit.js';
import { TEXTURE_METRES } from '../ps1/textures.js';

export const CELL = 0.75; // coarsest tessellation, metres
export const TUCK = 0.02; // how far walls run behind trim
export const SINK = 0.08; // how far upright things run on below the floor: a crack along their foot then shows more of them
export const SKIRTING = { height: 0.1, depth: 0.015 };

/** Which wall something with this yaw hangs on. It faces into the room, so its wall is behind it. */
export const sideOf = (yaw) => (Math.abs(Math.sin(yaw)) > 0.5 ? (Math.sin(yaw) > 0 ? 'W' : 'E') : Math.cos(yaw) > 0 ? 'N' : 'S');

/** Sorted cut positions from a to b: every value in `at`, extra ones near the ends for corner shading, no gap over `max`. */
export function cuts(a, b, at = [], max = CELL) {
  const set = [a, b, ...at.filter((v) => v > a + 1e-4 && v < b - 1e-4)];
  for (const v of [a + 0.32, b - 0.32]) if (set.every((w) => Math.abs(w - v) > 0.16) && v > a && v < b) set.push(v);
  set.sort((p, q) => p - q);
  const out = [a];
  for (let i = 1; i < set.length; i++) {
    const from = set[i - 1], n = Math.max(1, Math.ceil((set[i] - from) / max - 0.05));
    if (set[i] - from < 1e-4) continue;
    for (let j = 1; j < n; j++) out.push(from + ((set[i] - from) * j) / n);
    out.push(set[i]);
  }
  return out;
}

const shadow = (d, strength, reach) => { const k = Math.max(0, 1 - d / reach); return 1 - strength * k * k; };

/** Baked softness: darker into the corners, along the ceiling and (when `grounded`) the floor. */
export function roomShade([x0, x1, z0, z1], height, grounded = true) {
  const floor = (p) => shadow(Math.min(p.x - x0, x1 - p.x), 0.42, 0.7) * shadow(Math.min(p.z - z0, z1 - p.z), 0.42, 0.7);
  return {
    floor, trim: (p) => Math.sqrt(floor(p)),
    wall: (side) => (p) => {
      const u = side === 'N' || side === 'S' ? Math.min(p.x - x0, x1 - p.x) : Math.min(p.z - z0, z1 - p.z);
      return shadow(u, 0.42, 0.75) * shadow(height - p.y, 0.4, 0.8) * (grounded ? shadow(p.y, 0.32, 0.6) : 1);
    },
    ceiling: (p) => shadow(Math.min(p.x - x0, x1 - p.x), 0.34, 0.8) * shadow(Math.min(p.z - z0, z1 - p.z), 0.34, 0.8),
  };
}

/** One wall as a grid of cells, leaving out those inside an opening. u runs along x or z; `openings` are { u0, u1, y0, y1 }. */
export function wall(b, { side, plane, us, ys, openings = [], tex, shade, color, fitY = null }) {
  const V = fitY ? (y) => (y - fitY[0]) / fitY[1] : (y) => y / TEXTURE_METRES[tex]; // fitY [from, height]: one picture stretched over that height
  const m = TEXTURE_METRES[tex], flip = side === 'S' || side === 'W', alongX = side === 'N' || side === 'S';
  const first = us[0], last = us[us.length - 1], P = (u, y) => (alongX ? [u, y, plane] : [plane, y, u]);
  for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
    const u = (us[i] + us[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2;
    if (openings.some((o) => u > o.u0 && u < o.u1 && y > o.y0 && y < o.y1)) continue;
    const [l, r] = flip ? [us[i + 1], us[i]] : [us[i], us[i + 1]]; // left and right as seen from inside
    const s = (v) => (flip ? last - v : v - first) / m;
    b.face([P(l, ys[j]), P(r, ys[j]), P(r, ys[j + 1]), P(l, ys[j + 1])], { w: 1, h: 1, tex, color, shade, uvRect: [s(l), V(ys[j]), s(r), V(ys[j + 1])] });
  }
}

/** A floor (up = true) or ceiling at height y, on the same cut lines as the walls. */
export function plane(b, { xs, zs, y, up, tex, shade, color }) {
  const m = TEXTURE_METRES[tex];
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
    const [a, c] = up ? [zs[j + 1], zs[j]] : [zs[j], zs[j + 1]];
    b.face([[xs[i], y, a], [xs[i + 1], y, a], [xs[i + 1], y, c], [xs[i], y, c]], { w: 1, h: 1, tex, color, shade, uvRect: [xs[i] / m, (up ? -a : a) / m, xs[i + 1] / m, (up ? -c : c) / m] });
  }
}

const AXES = { x: 0, y: 1, z: 2 };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * A piece of trim: box from [x0,y0,z0] to [x1,y1,z1] with its texture running along the `along` axis and fitted across it,
 * so one painted board profile serves skirting, casings, sills and rails. faces as in MeshBuilder.box.
 */
export function board(b, min, max, { along = 'x', faces = 'xXyYzZ', matrix = null, tex = 'baseboard', color = 0xffffff, shade = null, cell = CELL, ...o } = {}) {
  const m = TEXTURE_METRES[tex];
  for (const f of faces) {
    const n = [0, 0, 0], ni = AXES[f.toLowerCase()]; n[ni] = f === f.toLowerCase() ? -1 : 1;
    let ai = AXES[along]; if (ai === ni) ai = ni === 1 ? 0 : 1;
    const e1 = [0, 0, 0]; e1[ai] = 1;
    const e2 = cross(n, e1), vi = e2.findIndex((v) => v !== 0);
    const at = (s, t) => { const p = [0, 0, 0]; p[ni] = n[ni] > 0 ? max[ni] : min[ni]; p[ai] = s ? max[ai] : min[ai]; p[vi] = (e2[vi] > 0) === !!t ? max[vi] : min[vi]; return p; };
    const len = max[ai] - min[ai], across = max[vi] - min[vi];
    b.face([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], { w: len, h: across, seg: [Math.max(1, Math.round(len / cell)), 1], matrix, tex, color, shade, uvRect: across < 0.04 ? [0, 0.5, len / m, 0.6] : [0, 0, len / m, 1], ...o });
  }
}

/** Local frame of a wall: +x to the right seen from inside, +z into the room, origin on the floor at coordinate 0 of the wall's axis. */
export function wallFrame(side, plane, y = 0) {
  if (side === 'N') return { matrix: MeshBuilder.matrix([0, y, plane]), u: (v) => v };
  if (side === 'S') return { matrix: MeshBuilder.matrix([0, y, plane], [0, Math.PI, 0]), u: (v) => -v };
  if (side === 'W') return { matrix: MeshBuilder.matrix([plane, y, 0], [0, Math.PI / 2, 0]), u: (v) => -v };
  return { matrix: MeshBuilder.matrix([plane, y, 0], [0, -Math.PI / 2, 0]), u: (v) => v };
}

/**
 * A dark box around the outside of a room, open toward its archways. Nobody should ever see it:
 * it is what shows through a one-pixel crack, in place of the bright haze of the background.
 */
export function liner(b, { bounds, height }, open, color) {
  const gap = 0.2, [x0, x1, z0, z1] = [open.includes('W') ? 0 : -gap, open.includes('E') ? 0 : gap, open.includes('N') ? 0 : -gap, open.includes('S') ? 0 : gap].map((g, i) => bounds[i] + g);
  const y0 = -gap, y1 = height + gap, o = { w: 1, h: 1, tex: 'baseboard', color, uvRect: [0, 0.4, 1, 0.6] };
  const sides = {
    N: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], S: [[x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1]],
    W: [[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]], E: [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]],
  };
  for (const s of 'NSEW') if (!open.includes(s)) b.face(sides[s], o);
  b.face([[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]], o);
  b.face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], o);
}

/** Runs of wall [from, to] left between openings, for skirting and rails. */
export function runs(u0, u1, openings) {
  const out = []; let at = u0;
  for (const o of [...openings].sort((p, q) => p.u0 - q.u0)) { if (o.u0 > at) out.push([at, o.u0]); at = Math.max(at, o.u1); }
  if (u1 > at) out.push([at, u1]);
  return out;
}

/** A moulding along a wall between two heights, standing `depth` proud of it. Its back edge runs on just behind the wall. */
export function moulding(b, side, plane, from, to, y0, y1, depth, { faces = 'ZY', ...o } = {}) {
  const { matrix, u } = wallFrame(side, plane), a = u(from), c = u(to);
  board(b, [Math.min(a, c), y0, -0.018], [Math.max(a, c), y1, depth], { faces, matrix, ...o });
}

export function skirting(b, side, plane, from, to, y = 0, o = {}) {
  moulding(b, side, plane, from, to, y - SINK, y + SKIRTING.height, SKIRTING.depth, o);
}

/**
 * The four walls, floor and ceiling of a rectangular room.
 * openings: [{ side, u0, u1, y0, y1 }] in world coordinates. walls: which sides to build.
 */
export function buildShell(b, room, openings, { walls = 'NSEW', floor = true, skirt = true, rail = null, trim = 0xffffff, grounded = true } = {}) {
  const [x0, x1, z0, z1] = room.bounds, h = room.height, on = (s) => openings.filter((o) => o.side === s);
  const xs = cuts(x0, x1, [...on('N'), ...on('S')].flatMap((o) => [o.u0, o.u1]));
  const zs = cuts(z0, z1, [...on('E'), ...on('W')].flatMap((o) => [o.u0, o.u1]));
  const base = skirt ? SKIRTING.height - TUCK : 0;
  const ys = cuts(base, h, openings.flatMap((o) => [o.y0, o.y1]).filter((y) => y > base));
  const shade = roomShade(room.bounds, h, grounded);
  for (const side of walls) {
    const alongX = side === 'N' || side === 'S', us = alongX ? xs : zs, at = { N: z0, S: z1, W: x0, E: x1 }[side];
    wall(b, { side, plane: at, us, ys, openings: on(side), tex: room.walls?.[side] ?? room.wall, shade: shade.wall(side) });
    const low = on(side).filter((o) => o.y0 <= 0);
    if (skirt) for (const [a, c] of runs(us[0], us[us.length - 1], low)) skirting(b, side, at, a, c, 0, { color: trim, shade: shade.trim });
    if (rail) moulding(b, side, at, us[0], us[us.length - 1], rail, rail + 0.03, 0.018, { faces: 'ZYy', color: trim, shade: (p) => 0.9 * shade.ceiling(p) });
  }
  if (floor) plane(b, { xs, zs, y: 0, up: true, tex: room.floor, shade: shade.floor });
  plane(b, { xs, zs, y: h, up: false, tex: room.ceiling, shade: shade.ceiling });
  return { xs, zs, ys, shade };
}
