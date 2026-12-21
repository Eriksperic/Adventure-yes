// Stick maths. Pure functions; results go into `out` so nothing is allocated per frame.

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** Radial dead zone: 0 inside `inner`, 1 from `outer` outward, direction unchanged. */
export function radialDeadZone(x, y, inner, outer, out) {
  const m = Math.hypot(x, y);
  if (!(m > inner)) { out.x = 0; out.y = 0; return out; } // also catches NaN
  const k = Math.min(1, (m - inner) / (outer - inner)) / m;
  out.x = x * k; out.y = y * k;
  return out;
}

/** Response curve for 0..1: `soft` of it cubic (slow near the centre), the rest linear. */
export const curve = (m, soft = 0.72) => m * (1 - soft) + m * m * m * soft;

/** Applies `curve` to a vector's length. */
export function curveVector(v, soft) {
  const m = Math.hypot(v.x, v.y);
  if (m > 0) { const k = curve(Math.min(1, m), soft) / m; v.x *= k; v.y *= k; }
  return v;
}
