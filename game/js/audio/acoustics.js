// Where sound goes: distance, direction and doorways. Pure maths, and nothing here allocates per call.

/** Loudness at a distance: 1 at one metre, a little more up close, exactly 0 at `reach` and beyond. */
export function distanceGain(d, reach) {
  if (d >= reach) return 0;
  const near = Math.max(d, 0.45), x = d / reach;
  return (2.18 / (1 + (near / 0.9) ** 1.6)) * (1 - x * x * x) ** 2;
}

/** -1 left .. 1 right for something at (dx, dz) from a listener facing yaw. Never fully in one ear, and centred when on top of you. */
export function panFor(dx, dz, yaw, distance = Math.hypot(dx, dz)) {
  const flat = Math.hypot(dx, dz);
  if (flat < 1e-6) return 0;
  return ((dx * Math.cos(yaw) - dz * Math.sin(yaw)) / flat) * 0.85 * (distance / (distance + 0.35));
}

/** 0 in front .. 1 directly behind. */
export function behindness(dx, dz, yaw) {
  const flat = Math.hypot(dx, dz);
  return flat < 1e-6 ? 0 : Math.max(0, (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / flat);
}

/** Low-pass for a sound: duller far away, behind you, and around corners. */
export const airCutoff = (d, behind, bend) => Math.max(500, (10500 / (1 + d * 0.14)) * (1 - 0.4 * behind) / (1 + bend * 1.6));

/** How much is lost going around a corner; bend is the detour in metres. */
export const cornerGain = (bend) => 1 / (1 + bend * 0.45);

/** Equal-power gains for a pan position. This is what StereoPannerNode does; used by the tests and the dev page. */
export const panGains = (pan) => { const a = ((pan + 1) * Math.PI) / 4; return [Math.cos(a), Math.sin(a)]; };

/**
 * Doorways of one space. Sound from another room arrives through the archway, not through the wall.
 * route(fromX, fromZ, toX, toZ, out) fills out = { x, z, distance, bend }: where it seems to come from,
 * the length of the way there (flat), and how much longer that is than a straight line.
 */
export class Doorways {
  constructor(space) {
    this.rooms = space?.rooms ?? [];
    const arches = (space?.arches ?? []).map((a) => ({ ...a, mid: (a.from + a.to) / 2, lo: a.center - a.width / 2, hi: a.center + a.width / 2 }));
    const index = (id) => this.rooms.findIndex((r) => r.id === id);
    this.px = new Float64Array(arches.length + 2); this.pz = new Float64Array(arches.length + 2);
    this.table = this.rooms.map((_, start) => { // shortest list of archways from each room to each other room
      const ways = this.rooms.map(() => null), queue = [start];
      ways[start] = [];
      while (queue.length) {
        const at = queue.shift();
        for (const a of arches) {
          const [p, q] = a.between.map(index), next = p === at ? q : q === at ? p : -1;
          if (next >= 0 && !ways[next]) { ways[next] = [...ways[at], a]; queue.push(next); }
        }
      }
      return ways;
    });
  }

  roomAt(x, z) {
    let best = -1, near = Infinity;
    for (let i = 0; i < this.rooms.length; i++) {
      const b = this.rooms[i].bounds;
      const d = Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - z, 0, z - b[3]));
      if (d < near) { near = d; best = i; }
    }
    return best;
  }

  route(fx, fz, tx, tz, out) {
    const direct = Math.hypot(tx - fx, tz - fz);
    out.x = tx; out.z = tz; out.distance = direct; out.bend = 0;
    if (this.rooms.length < 2) return out;
    const ways = this.table[this.roomAt(fx, fz)]?.[this.roomAt(tx, tz)];
    if (!ways?.length) return out;
    // Pull a string tight from here to there: each doorway point slides along its opening until nothing moves.
    const px = this.px, pz = this.pz, n = ways.length;
    px[0] = fx; pz[0] = fz; px[n + 1] = tx; pz[n + 1] = tz;
    for (let i = 0; i < n; i++) { const a = ways[i]; px[i + 1] = a.axis === 'x' ? a.mid : a.center; pz[i + 1] = a.axis === 'x' ? a.center : a.mid; }
    for (let pass = n === 1 ? 1 : 6; pass--;) for (let i = 1; i <= n; i++) {
      const a = ways[i - 1], alongX = a.axis === 'x', along = alongX ? px : pz, across = alongX ? pz : px;
      const run = along[i + 1] - along[i - 1], k = Math.abs(run) < 1e-6 ? 0 : Math.min(1, Math.max(0, (a.mid - along[i - 1]) / run));
      across[i] = Math.min(a.hi, Math.max(a.lo, across[i - 1] + (across[i + 1] - across[i - 1]) * k));
    }
    let length = 0;
    for (let i = 1; i <= n + 1; i++) length += Math.hypot(px[i] - px[i - 1], pz[i] - pz[i - 1]);
    const bend = length - direct;
    if (bend > 1e-6) { // otherwise the line of sight is clear
      out.distance = length; out.bend = bend;
      out.x = px[1]; out.z = pz[1];
    }
    return out;
  }
}
