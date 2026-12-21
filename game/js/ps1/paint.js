// A tiny software paintbox for the procedural textures. No canvas, no three.js: plain arrays, so it runs under node.
// Work in floating-point RGB, then `out()` squeezes the result into a small 15-bit palette with ordered dithering,
// which is what a 1995 artist's palette-reduction tool did to scanned and hand-painted art.

export const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const asRgb = (c) => (typeof c === 'number' ? rgb(c) : c);
/** Mix two colours (0xrrggbb or [r,g,b]). */
export const mix = (a, b, t) => { a = asRgb(a); b = asRgb(b); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
export const scale = (c, k) => { c = asRgb(c); return [c[0] * k, c[1] * k, c[2] * k]; };
/** Colour ramp: ramp([c0, c1, c2], t) with t in 0..1. */
export const ramp = (stops, t) => { const f = clamp(t) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f)); return mix(stops[i], stops[i + 1], f - i); };

/** Deterministic random stream from a string. */
export function rng(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const f = () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(f.range(a, b + 1));
  f.pick = (list) => list[Math.floor(f() * list.length)];
  return f;
}

/** Periodic value noise, -1..1: noise(u, v) repeats every 1 in both axes. nx, ny = lattice cells per repeat. */
export function noise(r, nx, ny = nx) {
  const g = Float32Array.from({ length: nx * ny }, () => r() * 2 - 1);
  return (u, v) => {
    const x = (u - Math.floor(u)) * nx, y = (v - Math.floor(v)) * ny, i = Math.floor(x), j = Math.floor(y);
    const s = (x - i) ** 2 * (3 - 2 * (x - i)), t = (y - j) ** 2 * (3 - 2 * (y - j));
    const a = g[(j % ny) * nx + (i % nx)], b = g[(j % ny) * nx + ((i + 1) % nx)], c = g[((j + 1) % ny) * nx + (i % nx)], d = g[((j + 1) % ny) * nx + ((i + 1) % nx)];
    return lerp(lerp(a, b, s), lerp(c, d, s), t);
  };
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

// 3x5 capitals, digits and a few marks: five rows of three bits each
const FONT = {
  0: '757', 1: '262227', 2: '717', 3: '', A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644',
  Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', ' ': '00000', ':': '02020', '.': '00002', '-': '00700', '/': '11244', '+': '02720',
};
Object.assign(FONT, { 0: '75557', 1: '26227', 2: '71747', 3: '71317', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717' });

// Lower case as somebody writes it, for the few notes that can be read: rows 0-1 ascenders, 2-5 body, 6-7 descenders
const HAND = {
  a: '000 000 011 101 101 011', b: '100 100 110 101 101 110', c: '000 000 011 100 100 011', d: '001 001 011 101 101 011', e: '000 000 010 101 110 011', f: '011 010 111 010 010 010',
  g: '000 000 011 101 101 011 001 110', h: '100 100 110 101 101 101', i: '1 0 1 1 1 1', k: '100 100 101 110 110 101', l: '1 1 1 1 1 1', n: '000 000 110 101 101 101', o: '000 000 010 101 101 010',
  p: '000 000 110 101 101 110 100 100', r: '000 000 101 110 100 100', s: '000 000 011 100 001 110', t: '010 010 111 010 010 001', u: '000 000 101 101 101 011', w: '00000 00000 10101 10101 10101 01010', y: '000 000 101 101 101 011 001 110', "'": '1 1', '.': '0 0 0 0 0 1', ' ': '00',
};

export class Px {
  /** ss > 1 = supersampled: draw in logical units on a finer grid, then .down(). wrap = drawing wraps around the edges (tiling). */
  constructor(w, h, fill = 0x000000, { ss = 1, wrap = false, alpha = 1 } = {}) {
    Object.assign(this, { w, h, ss, wrap, W: w * ss, H: h * ss });
    this.d = new Float32Array(this.W * this.H * 4);
    const c = asRgb(fill);
    for (let i = 0; i < this.d.length; i += 4) { this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = alpha; }
  }

  /** One device pixel. Colour may be a function (x, y) in logical units, for patterned fills. */
  _dot(X, Y, c, a) {
    if (this.wrap) { X = ((X % this.W) + this.W) % this.W; Y = ((Y % this.H) + this.H) % this.H; } else if (X < 0 || Y < 0 || X >= this.W || Y >= this.H) return;
    if (typeof c === 'function') { c = c(X / this.ss, Y / this.ss); if (!c) return; }
    if (typeof c === 'number') c = rgb(c);
    const i = (Y * this.W + X) * 4, d = this.d;
    if (d[i + 3] === 0) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; return; }
    d[i] += (c[0] - d[i]) * a; d[i + 1] += (c[1] - d[i + 1]) * a; d[i + 2] += (c[2] - d[i + 2]) * a; d[i + 3] = Math.max(d[i + 3], a);
  }

  px(x, y, c, a = 1) { return this.rect(Math.round(x), Math.round(y), 1, 1, c, a); }

  rect(x, y, w, h, c, a = 1) {
    if (typeof c === 'number') c = rgb(c);
    const s = this.ss, x1 = Math.round((x + w) * s), y1 = Math.round((y + h) * s);
    for (let Y = Math.round(y * s); Y < y1; Y++) for (let X = Math.round(x * s); X < x1; X++) this._dot(X, Y, c, a);
    return this;
  }

  /** Outline one unit thick. */
  frame(x, y, w, h, c, a = 1) { return this.rect(x, y, w, 1, c, a).rect(x, y + h - 1, w, 1, c, a).rect(x, y + 1, 1, h - 2, c, a).rect(x + w - 1, y + 1, 1, h - 2, c, a); }

  poly(pts, c, a = 1) {
    if (typeof c === 'number') c = rgb(c);
    const s = this.ss, P = pts.map(([x, y]) => [x * s, y * s]);
    const y0 = Math.floor(Math.min(...P.map((p) => p[1]))), y1 = Math.ceil(Math.max(...P.map((p) => p[1])));
    for (let Y = this.wrap ? y0 : Math.max(0, y0); Y < (this.wrap ? y1 : Math.min(this.H, y1)); Y++) {
      const cy = Y + 0.5, xs = [];
      for (let i = 0; i < P.length; i++) {
        const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length];
        if ((ay <= cy) !== (by <= cy)) xs.push(ax + ((cy - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let X = Math.ceil(xs[i] - 0.5); X < xs[i + 1] - 0.5; X++) this._dot(X, Y, c, a);
    }
    return this;
  }

  ellipse(cx, cy, rx, ry, c, a = 1, rot = 0) {
    if (typeof c === 'number') c = rgb(c);
    const s = this.ss, R = Math.max(rx, ry), co = Math.cos(rot), si = Math.sin(rot);
    for (let Y = Math.floor((cy - R) * s); Y <= (cy + R) * s; Y++) for (let X = Math.floor((cx - R) * s); X <= (cx + R) * s; X++) {
      const x = (X + 0.5) / s - cx, y = (Y + 0.5) / s - cy, u = (x * co + y * si) / rx, v = (y * co - x * si) / ry;
      if (u * u + v * v <= 1) this._dot(X, Y, c, a);
    }
    return this;
  }

  /** Capsule with two radii. */
  limb(x0, y0, r0, x1, y1, r1, c, a = 1) {
    if (typeof c === 'number') c = rgb(c);
    const s = this.ss, R = Math.max(r0, r1), dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1e-6;
    for (let Y = Math.floor((Math.min(y0, y1) - R) * s); Y <= (Math.max(y0, y1) + R) * s; Y++) for (let X = Math.floor((Math.min(x0, x1) - R) * s); X <= (Math.max(x0, x1) + R) * s; X++) {
      const x = (X + 0.5) / s, y = (Y + 0.5) / s, t = clamp(((x - x0) * dx + (y - y0) * dy) / L), r = lerp(r0, r1, t);
      if ((x - x0 - dx * t) ** 2 + (y - y0 - dy * t) ** 2 <= r * r) this._dot(X, Y, c, a);
    }
    return this;
  }

  /** Soft-edged blob of light or shadow. */
  glow(cx, cy, rx, ry, c, a = 1, pow = 1) {
    if (typeof c === 'number') c = rgb(c);
    const s = this.ss;
    for (let Y = Math.floor((cy - ry) * s); Y <= (cy + ry) * s; Y++) for (let X = Math.floor((cx - rx) * s); X <= (cx + rx) * s; X++) {
      const u = ((X + 0.5) / s - cx) / rx, v = ((Y + 0.5) / s - cy) / ry, q = 1 - u * u - v * v;
      if (q > 0) this._dot(X, Y, c, a * q ** pow);
    }
    return this;
  }

  /** Crisp one-pixel line (logical pixels). */
  line(x0, y0, x1, y1, c, a = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    for (let e = dx + dy; ;) {
      this.rect(x0, y0, 1, 1, c, a);
      if (x0 === x1 && y0 === y1) return this;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }

  path(pts, c, a = 1) { for (let i = 0; i + 1 < pts.length; i++) this.line(...pts[i], ...pts[i + 1], c, a); return this; }

  /** Stamp hand-drawn pixels: rows of characters, `key` maps characters to colours (anything unmapped is skipped). */
  stamp(x, y, rows, key, { flipX = false, flipY = false, a = 1 } = {}) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (key[ch] !== undefined) this.rect(x + (flipX ? row.length - 1 - i : i), y + (flipY ? rows.length - 1 - j : j), 1, 1, key[ch], a);
    }));
    return this;
  }

  text(x, y, str, c, a = 1) {
    [...str].forEach((ch, i) => [...(FONT[ch] ?? '00000')].forEach((bits, j) => { for (let k = 0; k < 3; k++) if (bits & (4 >> k)) this.rect(x + i * 4 + k, y + j, 1, 1, c, a); }));
    return this;
  }

  /** Legible handwriting. y is the top of the ascenders. */
  hand(r, x, y, str, c, a = 1) {
    let slip = 0;
    for (const ch of str) {
      const g = HAND[ch].split(' '); if (ch === ' ') slip = r.int(0, 1);
      g.forEach((bits, j) => [...bits].forEach((b, i) => { if (b === '1') this.rect(x + i, y + j + slip, 1, 1, c, a); }));
      x += g[0].length + 1;
    }
    return x;
  }

  /** Handwriting too small to read: one "word" of roughly w pixels sitting on baseline y. Returns its end x. */
  scrawl(r, x, y, w, c, a = 1) {
    let up = r() < 0.5;
    for (let i = 0; i < w; i++) {
      const tall = r() < 0.2, low = !tall && r() < 0.1;
      const top = tall ? 3 : up ? 1 : 0, bot = low ? 2 : 0;
      this.rect(x + i, y - top, 1, tall || low ? top + bot + 1 : 1, c, a);
      if (r() < 0.45) this.rect(x + i, y - (up ? 0 : 1), 1, 1, c, a * 0.6);
      if (r() < 0.7) up = !up;
    }
    return x + w;
  }

  /** fn(c, x, y): mutate c = [r, g, b, a] in place. x, y in logical units. */
  each(fn) {
    const c = [0, 0, 0, 0], d = this.d;
    for (let Y = 0, i = 0; Y < this.H; Y++) for (let X = 0; X < this.W; X++, i += 4) {
      c[0] = d[i]; c[1] = d[i + 1]; c[2] = d[i + 2]; c[3] = d[i + 3];
      fn(c, X / this.ss, Y / this.ss);
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3];
    }
    return this;
  }

  /** Box blur in logical units, optionally only a band of rows [y0, y1). */
  blur(radius, y0 = 0, y1 = this.h) {
    const R = Math.max(1, Math.round(radius * this.ss)), { W, H, d } = this, a = Math.round(y0 * this.ss), b = Math.round(y1 * this.ss);
    for (const [n, m, step, line] of [[W, H, 4, W * 4], [H, W, W * 4, 4]]) {
      const buf = new Float32Array(n);
      for (let j = 0; j < m; j++) for (let k = 0; k < 3; k++) {
        const o = j * line + k; let sum = 0;
        for (let i = 0; i < n; i++) buf[i] = d[o + i * step];
        const at = (i) => buf[Math.min(n - 1, Math.max(0, i))];
        for (let i = -R; i <= R; i++) sum += at(i);
        for (let i = 0; i < n; i++) { const Y = step === 4 ? j : i; if (Y >= a && Y < b) d[o + i * step] = sum / (2 * R + 1); sum += at(i + R + 1) - at(i - R); }
      }
    }
    return this;
  }

  /** Resolve supersampling. */
  down() {
    if (this.ss === 1) return this;
    const s = this.ss, o = new Px(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) for (let k = 0; k < 4; k++) {
      let v = 0;
      for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) v += this.d[((y * s + j) * this.W + x * s + i) * 4 + k];
      o.d[(y * this.w + x) * 4 + k] = v / (s * s);
    }
    return o;
  }

  /**
   * Reduce to a small palette with 4x4 ordered dithering. `palette` reuses one from another texture.
   * alphaLevels: 1 = on/off alpha, n = that many steps. keep: small accents the palette search would average away.
   */
  out({ colors = 16, dither = 0.6, palette = null, alphaLevels = 1, keep = [] } = {}) {
    if (this.ss > 1) return this.down().out({ colors, dither, palette, alphaLevels, keep });
    const { w, h, d } = this, n = w * h, data = new Uint8Array(n * 4);
    palette = palette ? palette.map((c) => c.map(to15)) : [...makePalette(d, colors - keep.length), ...keep.map((c) => rgb(c).map(to15))];
    // dither strength follows how far apart the palette's neighbours are
    let gap = 0;
    for (const p of palette) { let best = 1e9; for (const q of palette) if (q !== p) best = Math.min(best, dist(p, q)); gap += best < 1e9 ? Math.sqrt(best) : 0; }
    gap = (gap / palette.length) * dither;
    for (let i = 0; i < n; i++) {
      const o = BAYER[((Math.floor(i / w) & 3) << 2) | (i % w & 3)] * gap, a = Math.round(clamp(d[i * 4 + 3]) * alphaLevels) / alphaLevels;
      const r = d[i * 4] + o, g = d[i * 4 + 1] + o, b = d[i * 4 + 2] + o;
      let best = 1e9, c = palette[0];
      for (const p of palette) { const e = (p[0] - r) ** 2 * 0.8 + (p[1] - g) ** 2 * 1.2 + (p[2] - b) ** 2 * 0.6; if (e < best) { best = e; c = p; } }
      data[i * 4] = c[0]; data[i * 4 + 1] = c[1]; data[i * 4 + 2] = c[2]; data[i * 4 + 3] = Math.round(a * 255);
    }
    return { width: w, height: h, data, palette };
  }
}

const dist = (p, q) => (p[0] - q[0]) ** 2 * 0.8 + (p[1] - q[1]) ** 2 * 1.2 + (p[2] - q[2]) ** 2 * 0.6;
const to15 = (v) => { const q = Math.round(clamp(v, 0, 255) / 255 * 31); return (q << 3) | (q >> 2); };

/** Median cut, then a few k-means steps, then snap to 15-bit colour. */
function makePalette(d, count) {
  const pts = [];
  const step = Math.max(1, Math.floor(d.length / 4 / 6000)); // enough samples, bounded cost
  for (let i = 0; i < d.length; i += 4 * step) if (d[i + 3] > 0.02) pts.push([d[i], d[i + 1], d[i + 2]]);
  if (!pts.length) return [[0, 0, 0]];
  const boxes = [pts];
  const range = (b) => { let best = -1, axis = 0; for (let k = 0; k < 3; k++) { let lo = 1e9, hi = -1e9; for (const p of b) { if (p[k] < lo) lo = p[k]; if (p[k] > hi) hi = p[k]; } if (hi - lo > best) { best = hi - lo; axis = k; } } return [best, axis]; };
  while (boxes.length < count) {
    let pick = -1, score = 0.5, axis = 0;
    boxes.forEach((b, i) => { const [s, k] = range(b), v = s * b.length ** 0.35; if (b.length > 1 && s > 0.5 && v > score) { score = v; pick = i; axis = k; } });
    if (pick < 0) break;
    const b = boxes[pick].sort((p, q) => p[axis] - q[axis]), mid = b.length >> 1;
    boxes.splice(pick, 1, b.slice(0, mid), b.slice(mid));
  }
  let pal = boxes.map(mean);
  for (let it = 0; it < 4; it++) {
    const sum = pal.map(() => [0, 0, 0, 0]);
    for (const p of pts) { let best = 1e9, k = 0; for (let i = 0; i < pal.length; i++) { const e = dist(p, pal[i]); if (e < best) { best = e; k = i; } } const s = sum[k]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; }
    pal = pal.map((p, i) => (sum[i][3] ? [sum[i][0] / sum[i][3], sum[i][1] / sum[i][3], sum[i][2] / sum[i][3]] : p));
  }
  const seen = new Map();
  for (const p of pal) { const q = p.map(to15); seen.set(q.join(), q); }
  return [...seen.values()];
}
function mean(b) { const s = [0, 0, 0]; for (const p of b) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; } return s.map((v) => v / b.length); }
