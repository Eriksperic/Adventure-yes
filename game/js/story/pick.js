// What is the player looking at? Forgiving, so it works with a thumb stick at 427x240.

/** Distance along the ray to an axis-aligned box, or Infinity. Inside the box counts as 0. */
export function rayBox(o, d, b) {
  let t0 = 0, t1 = Infinity;
  for (const k of ['x', 'y', 'z']) {
    if (Math.abs(d[k]) < 1e-8) { if (o[k] < b.min[k] || o[k] > b.max[k]) return Infinity; continue; }
    let a = (b.min[k] - o[k]) / d[k], c = (b.max[k] - o[k]) / d[k];
    if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, c);
    if (t0 > t1) return Infinity;
  }
  return t0;
}

/** True if a wall (2D collider, full height) lies between two points. */
export function blocked(o, p, walls) {
  const dx = p.x - o.x, dz = p.z - o.z;
  for (const w of walls) {
    let t0 = 0, t1 = 1, hit = true;
    for (const [s, v, lo, hi] of [[o.x, dx, w.minX, w.maxX], [o.z, dz, w.minZ, w.maxZ]]) {
      if (Math.abs(v) < 1e-8) { if (s < lo || s > hi) { hit = false; break; } continue; }
      let a = (lo - s) / v, c = (hi - s) / v;
      if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c);
      if (t0 > t1) { hit = false; break; }
    }
    if (hit && t0 < 0.97) return true;
  }
  return false;
}

/**
 * @param targets [{ box: {min, max}, center, range?, priority? }]
 * Small things win over the big things they sit on: among everything the (padded) ray hits, take the one whose
 * centre is closest to the crosshair, with a bonus for higher priority.
 */
export function pickTarget(origin, dir, targets, { range = 1.9, pad = 0.07 } = {}) {
  let best = null, bestScore = Infinity;
  const box = { min: {}, max: {} };
  for (const t of targets) {
    if (t.enabled === false) continue;
    for (const k of ['x', 'y', 'z']) { box.min[k] = t.box.min[k] - pad; box.max[k] = t.box.max[k] + pad; }
    const dist = rayBox(origin, dir, box);
    if (dist > (t.range ?? range)) continue;
    const vx = t.center.x - origin.x, vy = t.center.y - origin.y, vz = t.center.z - origin.z, len = Math.hypot(vx, vy, vz) || 1;
    const angle = Math.acos(Math.min(1, Math.max(-1, (vx * dir.x + vy * dir.y + vz * dir.z) / len)));
    const score = angle - (t.priority ?? 0) * 0.6;
    if (score < bestScore) { best = t; bestScore = score; }
  }
  return best;
}
