// The way down to the cellar: a narrow shaft with a wooden stair that turns a corner, and the passage at the foot of it.
// Three rooms in a row, listed top to bottom in the layout: the head of the stair, the shaft under the kitchen, the passage.
import { TEXTURE_METRES } from '../ps1/textures.js';
import { cuts, plane, SINK } from './shell.js';

const LIP = 0.035, NOSE = 0.02, HALF = Math.PI / 2;

/** Where the steps are. Every number counts risers from the top: flight one runs east, `turn` wedges go round the corner, the rest run north. */
export function cellarPlan({ from, corner: [cx, cz], to, drop, steps, first, turn }) {
  const last = steps - first - turn, up = drop / steps, a = (cx - from) / (first - 1), c = (cz - to) / last;
  return { from, cx, cz, to, drop, steps, first, turn, last, up, a, c };
}

/** Height of the floor: a ramp through the steps, as on the other stairs. */
export function cellarFloor(def) {
  const { from, cx, cz, first, turn, steps, up, a, c } = cellarPlan(def), bottom = first + turn;
  return (x, z) => {
    let n; // risers gone down so far
    if (z < cz) n = bottom + (cz - z) / c;
    else if (x < cx) n = (x - from) / a + 1;
    else n = first + (Math.atan2(x - cx, Math.max(1e-6, z - cz)) / HALF) * turn;
    return -up * Math.min(steps, Math.max(0, n));
  };
}

export function cellarWalls({ rooms }) {
  const [[ax0, ax1, az0, az1], [bx0, bx1], [cx0, cx1, cz0, cz1]] = rooms.map((r) => r.bounds), T = 0.6;
  const box = (id, minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ, id: `wall_${id}` });
  return [
    box('head_W', ax0 - T, ax0, az0 - T, az1 + T), box('head_S', ax0 - T, ax1 + T, az1, az1 + T), box('shaft_E', bx1, bx1 + T, cz1, az1 + T),
    box('shaft_W', ax0 - T, bx0, cz1, az0), box('foot_S', cx0 - T, bx0, cz1, cz1 + T), box('foot_S2', bx1, cx1 + T, cz1, cz1 + T),
    box('foot_N', cx0 - T, cx1 + T, cz0 - T, cz0), box('foot_W', cx0 - T, cx0, cz0 - T, cz1 + T), box('foot_E', cx1, cx1 + T, cz0 - T, cz1 + T),
  ];
}

const fall = (d, k, reach) => { const t = Math.min(1, Math.max(0, 1 - d / reach)); return 1 - k * t * t; };

export function buildCellar(b, room, layout, openings, trim) {
  const p = cellarPlan(layout.winder), { from, cx, cz, to, drop, steps, first, turn, last, up, a, c } = p, floor = cellarFloor(layout.winder);
  const [x0, x1, z0, z1] = room.bounds, h = room.height, tex = room.wall, m = TEXTURE_METRES[tex], index = layout.rooms.indexOf(room);
  const low = -drop - SINK, slope = layout.winder.slope, W = 'pine_boards'; // slope: height of the ceiling over the shaft at either end
  const lid = (x, z) => (index === 1 ? slope[1] + ((slope[0] - slope[1]) * (z - to)) / (cz - to) : h);
  const shade = (q) => fall(q.y - floor(q.x, q.z), 0.3, 0.5) * fall(lid(q.x, q.z) - q.y, 0.35, 0.8);
  // A wall from (ax, az) to (bx, bz), left to right as seen from inside, down past the steps and up to `top`.
  const upright = (ax, az, bx, bz, top, { bottom = low, holes = [] } = {}) => {
    const L = Math.hypot(bx - ax, bz - az), us = cuts(0, L, holes.flatMap((o) => [o.u0, o.u1])), at = (u) => [ax + ((bx - ax) * u) / L, az + ((bz - az) * u) / L], T = typeof top === 'function' ? top : () => top;
    const levels = cuts(0, 1, [], 0.26), hole = holes[0];
    for (let i = 0; i + 1 < us.length; i++) {
      const [px, pz] = at(us[i]), [qx, qz] = at(us[i + 1]), ys = hole ? cuts(bottom, T(px, pz), [hole.y0, hole.y1]) : null;
      for (let j = 0; j + 1 < (ys ?? levels).length; j++) {
        const Y = (x, z, k) => (ys ? ys[k] : bottom + (T(x, z) - bottom) * levels[k]), mid = (us[i] + us[i + 1]) / 2;
        if (hole && mid > hole.u0 && mid < hole.u1 && ys[j] >= hole.y0 - 1e-6 && ys[j + 1] <= hole.y1 + 1e-6) continue;
        const l0 = Y(px, pz, j), l1 = Y(px, pz, j + 1), r0 = Y(qx, qz, j), r1 = Y(qx, qz, j + 1);
        b.face([[px, l0, pz], [qx, r0, qz], [qx, r1, qz], [px, l1, pz]], { w: 1, h: 1, tex, shade, uvRect: [us[i] / m, l0 / m, us[i + 1] / m, l1 / m] });
      }
    }
  };
  const holeOn = (side, u) => openings.filter((o) => o.side === side).map((o) => { const v = [u(o.u0), u(o.u1)].sort((s, t) => s - t); return { u0: v[0], u1: v[1], y0: o.y0 - 0.1, y1: o.y1 }; });
  const wood = { w: 1, h: 1, tex: W };
  // One step: outline of the tread (counter-clockwise from above, its front edge last to first), and the riser under that front edge.
  const step = (pts, y, l, r) => {
    b.face(pts.length === 3 ? [...pts.map(([x, z]) => [x, y, z]), [pts[0][0], y, pts[0][1]]] : pts.map(([x, z]) => [x, y, z]), { ...wood, uvRect: [0.02, 0, 0.4, 1], color: 0xf0c890, shade: (q, s, t) => 0.8 + 0.2 * Math.abs(t - 0.5) * 2 }); // worn in the middle
    b.face([[l[0], y - up, l[1]], [r[0], y - up, r[1]], [r[0], y - LIP, r[1]], [l[0], y - LIP, l[1]]], { ...wood, uvRect: [0.3, 0, 0.5, 1], color: 0xd8a060, shade: (q, s, t) => 0.9 - 0.35 * t });
    b.face([[l[0], y - LIP, l[1]], [r[0], y - LIP, r[1]], [r[0], y, r[1]], [l[0], y, l[1]]], { ...wood, uvRect: [0.6, 0, 0.64, 1], color: 0xffdca8 });
  };
  // Behind every edge where walls with different joints meet: a strip of the same colour, so rounding cannot open a crack into the dark.
  const backing = (x, z, nx, nz, y0, y1) => { const k = Math.hypot(nx, nz), u = nx / k, v = nz / k, X = x - u * 0.013, Z = z - v * 0.013, w = 0.012; b.face([[X - v * w, y0, Z + u * w], [X + v * w, y0, Z - u * w], [X + v * w, y1, Z - u * w], [X - v * w, y1, Z + u * w]], { w: 1, h: 1, seg: [1, 4], tex, uvRect: [0.4, 0.4, 0.42, 1], color: 0xc8c0b0 }); };

  if (index === 0) {
    upright(0, z1, 0, z0, h, { holes: holeOn('W', (z) => z1 - z), bottom: -up - 0.02 });
    upright(x0, z0, cx, z0, h); upright(cx, z0, x1, z0, h, { bottom: slope[0] }); // over the way down
    upright(x1, z0, x1, z1, h); upright(x1, z1, x0, z1, h);
    plane(b, { xs: cuts(x0, x1, [cx]), zs: cuts(z0, z1), y: h, up: false, tex, shade: (q) => fall(Math.min(q.x - x0, x1 - q.x, q.z - z0, z1 - q.z), 0.3, 0.6) });
    backing(cx, z0, 1, 1, low, h); backing(x1, z0, -1, 0, low, h);
    // the landing, then two or three straight steps; seen from below, the front of each looks east
    step([[x0, z1], [from, z1], [from, z0], [x0, z0]], 0, [from, z1], [from, z0]);
    for (let i = 1; i < first; i++) { const l = from + a * (i - 1), r = from + a * i; step([[l, z1], [r, z1], [r, z0], [l, z0]], -up * i, [r, z1], [r, z0]); }
    // and the wedges, cut where their edges meet the outer walls
    const rim = (t) => { const X = x1 - cx, Z = z1 - cz, s = Math.sin(t), k = Math.cos(t), r = Math.min(s > 1e-9 ? X / s : 1e9, k > 1e-9 ? Z / k : 1e9); return [cx + s * r, cz + k * r]; };
    const corner = Math.atan2(x1 - cx, z1 - cz);
    for (let i = 0; i < turn; i++) {
      const t0 = (i / turn) * HALF, t1 = ((i + 1) / turn) * HALF, P = rim(t0), Q = rim(t1), y = -up * (first + i), over = t0 < corner - 1e-6 && t1 > corner + 1e-6;
      step(over ? [[cx, cz], P, [x1, z1], Q] : [[cx, cz], P, Q], y, Q, [cx, cz]);
    }
    // a black pipe to hold on to
    const rail = (x, z, n) => [x, -up * n + 0.92, z];
    const pts = [rail(from, z1 - 0.06, 0.6), rail(cx, z1 - 0.06, first), rail(x1 - 0.1, z1 - 0.06, first + turn * 0.42), rail(x1 - 0.06, z1 - 0.14, first + turn * 0.5), rail(x1 - 0.06, cz, first + turn)];
    for (let i = 0; i + 1 < pts.length; i++) bar(b, pts[i], pts[i + 1], 0.016, 0x34302c);
  } else if (index === 1) {
    upright(x0, z1, x0, z0, lid); upright(x1, z0, x1, z1, lid);
    b.face([[x0, slope[1], z0], [x1, slope[1], z0], [x1, slope[0], z1], [x0, slope[0], z1]], { w: x1 - x0, h: z1 - z0, seg: [2, 2], tex, shade: () => 0.8 });
    for (let i = 0; i < last; i++) { const s = cz - c * i, n = s - c; step([[x0, s], [x1, s], [x1, n], [x0, n]], -up * (first + turn + i), [x1, n], [x0, n]); }
    bar(b, [x1 - 0.06, -up * (first + turn) + 0.92, cz], [x1 - 0.06, -drop + 0.95, to + 0.05], 0.016, 0x34302c);
  } else {
    const y0 = -drop, xs = cuts(x0, x1, layout.rooms[1].bounds.slice(0, 2)), zs = cuts(z0, z1), [sx0, sx1] = layout.rooms[1].bounds;
    const dark = (q) => fall(Math.min(q.x - x0, x1 - q.x, q.z - z0, z1 - q.z), 0.35, 0.6);
    upright(x0, z0, x1, z0, h, { holes: holeOn('N', (x) => x - x0) }); upright(x1, z0, x1, z1, h); upright(x0, z1, x0, z0, h);
    upright(x1, z1, sx1, z1, h); upright(sx0, z1, x0, z1, h); if (slope[1] < h - 1e-6) upright(sx1, z1, sx0, z1, h, { bottom: slope[1] });
    plane(b, { xs, zs, y: y0, up: true, tex: room.floor, shade: dark }); plane(b, { xs, zs, y: h, up: false, tex, shade: dark });
    backing(sx0, z1, 1, -1, low, h); backing(sx1, z1, -1, -1, low, h);
    b.box({ size: [sx1 - sx0, 0.012, 0.22], at: [(sx0 + sx1) / 2, y0, z1 - 0.11], faces: 'zZYxX', color: 0x5c6c4c }); // a green sill at the foot
  }
}

/** A square bar between two points. */
function bar(b, A, B, r, color) {
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], flat = Math.hypot(d[0], d[2]) || 1e-6, L = Math.hypot(flat, d[1]);
  const s = [-d[2] / flat, 0, d[0] / flat], u = [(-d[0] * d[1]) / (flat * L), flat / L, (-d[2] * d[1]) / (flat * L)]; // sideways, and up
  const at = (P, i, j) => P.map((v, k) => v + s[k] * i * r + u[k] * j * r);
  for (const [i0, j0, i1, j1] of [[1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1], [1, -1, 1, 1]]) b.face([at(A, i1, j1), at(A, i0, j0), at(B, i0, j0), at(B, i1, j1)], { w: r, h: L, color });
}
