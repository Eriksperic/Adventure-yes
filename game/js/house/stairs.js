// The stairwell: two landings, steps between them with a carpet runner, sloping skirting and a handrail.
import { MeshBuilder } from '../ps1/kit.js';
import { TEXTURE_METRES } from '../ps1/textures.js';
import { board, cuts, plane, runs, skirting, SKIRTING, CELL, SINK } from './shell.js';

const NOSE = 0.025, LIP = 0.035; // how far a tread overhangs its riser, and how thick its edge is
const MARGIN = 0.17; // painted wood either side of the runner

/** Height of the floor: a ramp through the steps, so walking up is a glide and not a rattle. */
export function stairFloor({ bottomZ, topZ, rise }) {
  return (x, z) => rise * Math.min(1, Math.max(0, (bottomZ - z) / (bottomZ - topZ)));
}

export function buildStairs(b, room, { bottomZ, topZ, rise, steps }, openings, { trim, shade }) {
  const [x0, x1, z0, z1] = room.bounds, run = (bottomZ - topZ) / steps, up = rise / steps, tex = room.floor, m = TEXTURE_METRES[tex];
  const xs = cuts(x0, x1, [x0 + MARGIN, x1 - MARGIN]), hidden = bottomZ - run * (steps - 1); // the last tread is simply the top landing
  plane(b, { xs, zs: cuts(bottomZ, z1), y: 0, up: true, tex, shade: shade.floor });
  plane(b, { xs, zs: cuts(z0, hidden), y: rise, up: true, tex, shade: shade.floor });

  // Strips across the stairs: wood, runner, wood, on the same cut lines as the landings.
  const strips = xs.slice(1).map((c, i) => (i === 0 || i === xs.length - 2 ? [xs[i], c, 'baseboard', 0.86] : [xs[i], c, tex, 1]));
  let v = 0; // the runner's pattern flows down over the steps
  for (let i = 1; i <= steps; i++) {
    const z = bottomZ - run * (i - 1), y = up * i, back = z - run;
    for (const [a, c, t, dim] of strips) {
      const color = t === tex ? 0xffffff : trim, uv = (q0, q1) => (t === tex ? [a / m, q0 / m, c / m, q1 / m] : [0, 0.2, 0.3, 0.4]);
      const piece = (low, high, q0, q1, s0, s1) => b.face([[a, ...low], [c, ...low], [c, ...high], [a, ...high]], { w: 1, h: 1, tex: t, color, uvRect: uv(q0, q1), shade: (p, s, k) => dim * (k ? s1 : s0) });
      piece([y - up - (i === 1 ? SINK : 0), z], [y - LIP, z], v, v + up - LIP, 0.78, 0.62); // riser, darkest under the lip
      piece([y - LIP, z], [y - LIP, z + NOSE], 0, NOSE, 0.5, 0.5); // underside of the lip
      piece([y - LIP, z + NOSE], [y, z + NOSE], v + up - LIP, v + up, 0.95, 1);
      if (i < steps) piece([y, z + NOSE], [y, back], v + up, v + up + run + NOSE, 1, 0.68);
      else piece([y, z + NOSE], [y, z], v + up, v + up + NOSE, 1, 1);
    }
    v += up + run;
  }

  // Skirting: level on the landings, sloping between. The slope is chosen to meet the level boards exactly at their top edge.
  const slope = up / run, over = 0.08, line = (z) => up + (bottomZ - z) * slope; // line through the lips
  const foot = bottomZ + (up + over - SKIRTING.height) / slope, head = bottomZ - (rise + SKIRTING.height - over - up) / slope;
  const south = openings.filter((o) => o.side === 'S'), north = openings.filter((o) => o.side === 'N'), o = { color: trim };
  for (const [a, c] of runs(x0, x1, south)) skirting(b, 'S', z1, a, c, 0, o);
  for (const [a, c] of runs(x0, x1, north)) skirting(b, 'N', z0, a, c, rise, o);
  for (const [side, x, n] of [['W', x0, 1], ['E', x1, -1]]) {
    skirting(b, side, x, foot, z1, 0, o);
    skirting(b, side, x, z0, head, rise, o);
    const p = (z, dy, d) => [x + n * d, line(z) + dy, z], len = Math.hypot(foot - head, line(head) - line(foot)), D = SKIRTING.depth;
    const [l, r] = n > 0 ? [foot, head] : [head, foot], seg = [Math.round(len / CELL) + 1, 1], uv = (t0, t1) => [0, t0, len, t1];
    b.face([p(l, -0.32, D), p(r, -0.32, D), p(r, over, D), p(l, over, D)], { w: len, h: 0.4, seg, tex: 'baseboard', color: trim, uvRect: uv(0, 1) });
    b.face([p(l, over, D), p(r, over, D), p(r, over, -0.018), p(l, over, -0.018)], { w: len, h: D, seg, tex: 'baseboard', color: trim, uvRect: uv(0.5, 0.6) });
  }

  // Handrail on the right as you climb.
  const railX = x1 - 0.075, above = 0.82, from = bottomZ + 0.12, to = hidden - 0.12, angle = Math.atan(slope), length = (from - to) / Math.cos(angle);
  const wood = { tex: 'wood_dark', color: 0xe0d0c0 };
  b.box({ size: [0.05, 0.045, length], at: [railX, (line(from) + line(to)) / 2 + above, (from + to) / 2], rot: [angle, 0, 0], seg: CELL, ...wood });
  for (const z of [from - 0.03, to + 0.03]) b.box({ size: [0.075, 0.045, 0.05], at: [x1 - 0.0375, line(z) + above + 0.002, z], rot: [angle, 0, 0], faces: 'xYyzZ', ...wood });
  for (let i = 0; i < 4; i++) {
    const z = from - ((from - to) * (i + 0.5)) / 4;
    b.box({ size: [0.075, 0.014, 0.03], at: [x1 - 0.0375, line(z) + above - 0.045, z], faces: 'xyYzZ', tex: 'brass' });
    b.box({ size: [0.014, 0.05, 0.03], at: [railX, line(z) + above - 0.045, z], faces: 'xXzZ', tex: 'brass' });
  }
}
