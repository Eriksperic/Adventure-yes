// A circle moving among axis-aligned boxes. Every move is swept to the exact time of contact,
// so no step is ever large enough to tunnel, and there is nothing to jitter: blocked means still.
const SKIN = 1e-4; // stay this far outside, so float error can never put us inside

const hit = { t: 0, nx: 0, nz: 0 };

/** Outward normal and distance from the box surface to the point. A centre inside the box gives a negative distance. */
const near = { d: 0, nx: 0, nz: 0 };
function closest(x, z, b) {
  const ox = x < b.minX ? x - b.minX : x > b.maxX ? x - b.maxX : 0;
  const oz = z < b.minZ ? z - b.minZ : z > b.maxZ ? z - b.maxZ : 0;
  if (ox || oz) {
    near.d = Math.hypot(ox, oz); near.nx = ox / near.d; near.nz = oz / near.d;
    return near;
  }
  const w = x - b.minX, e = b.maxX - x, n = z - b.minZ, s = b.maxZ - z, m = Math.min(w, e, n, s);
  near.d = -m; near.nx = m === w ? -1 : m === e ? 1 : 0; near.nz = near.nx ? 0 : m === n ? -1 : 1;
  return near;
}

function enter(t, nx, nz) { if (t >= 0 && t < hit.t) { hit.t = t; hit.nx = nx; hit.nz = nz; } }

/** First contact of the moving circle with one box, kept in `hit` if it is the earliest so far. */
function sweep(x, z, dx, dz, b, R) {
  // Nowhere near it?
  if (Math.min(x, x + dx) > b.maxX + R || Math.max(x, x + dx) < b.minX - R || Math.min(z, z + dz) > b.maxZ + R || Math.max(z, z + dz) < b.minZ - R) return;
  const c = closest(x, z, b);
  if (c.d <= R) { // already touching: only movement into it is blocked
    if (dx * c.nx + dz * c.nz < 0) enter(0, c.nx, c.nz);
    return;
  }
  // The flat sides, pushed out by R.
  if (dx) {
    const right = dx > 0, t = ((right ? b.minX - R : b.maxX + R) - x) / dx, at = z + dz * t;
    if (at >= b.minZ && at <= b.maxZ) enter(t, right ? -1 : 1, 0);
  }
  if (dz) {
    const down = dz > 0, t = ((down ? b.minZ - R : b.maxZ + R) - z) / dz, at = x + dx * t;
    if (at >= b.minX && at <= b.maxX) enter(t, 0, down ? -1 : 1);
  }
  // The rounded corners.
  const aa = dx * dx + dz * dz;
  for (let i = 0; i < 4; i++) {
    const cx = i & 1 ? b.maxX : b.minX, cz = i & 2 ? b.maxZ : b.minZ;
    const ox = x - cx, oz = z - cz, h = ox * dx + oz * dz, disc = h * h - aa * (ox * ox + oz * oz - R * R);
    if (h >= 0 || disc < 0) continue;
    const t = (-h - Math.sqrt(disc)) / aa;
    enter(t, (ox + dx * t) / R, (oz + dz * t) / R);
  }
}

/**
 * Move a circle of `radius` from `pos` by (dx, dz), sliding along whatever it meets.
 * @param {{x:number,z:number}} pos not modified
 * @param {{minX,maxX,minZ,maxZ}[]} colliders
 * @param {{x:number,z:number}} [out] reused as the result when given
 */
export function slide(pos, dx, dz, colliders, radius, out = { x: 0, z: 0 }) {
  let { x, z } = pos;
  const R = radius + SKIN;
  // Something may have moved onto us (the sliding wall upstairs): step out first.
  for (let pass = 0; pass < 6; pass++) {
    let moved = false;
    for (const b of colliders) {
      const c = closest(x, z, b);
      if (c.d >= radius) continue;
      x += c.nx * (R - c.d); z += c.nz * (R - c.d); moved = true;
    }
    if (!moved) break;
  }
  let px = 0, pz = 0; // normal of the previous contact
  for (let i = 0; i < 5 && (dx || dz); i++) {
    hit.t = 1; hit.nx = hit.nz = 0;
    for (const b of colliders) sweep(x, z, dx, dz, b, R);
    x += dx * hit.t; z += dz * hit.t;
    if (hit.t >= 1) break;
    const { nx, nz } = hit, left = 1 - hit.t;
    dx *= left; dz *= left;
    const into = dx * nx + dz * nz;
    dx -= into * nx; dz -= into * nz;
    if (dx * px + dz * pz < -1e-12) break; // wedged between two surfaces
    px = nx; pz = nz;
  }
  out.x = x; out.z = z;
  return out;
}
