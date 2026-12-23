// The other kitchen. A real room, measured from a 3D scan and painted again by hand: pine, yellow doors, dark green tiles.
import { Px, rng, noise, smooth } from './paint.js';

const add = (c, v, r = 1, g = 1, b = 1) => { c[0] += v * r; c[1] += v * g; c[2] += v * b; };

/** Pine boards running up the image, `count` across, each with its own tone, grain and a knot or two. */
function boards(seed, count, base, { gap = 0x6b4420, knots = 7, contrast = 1, spread = 14 } = {}) {
  const r = rng(seed), W = 128, p = new Px(W, W, base, { wrap: true }), w = W / count, n = noise(r, 26, 3), m = noise(r, 60, 5);
  const tone = Array.from({ length: count }, () => r.range(-spread, spread)), warm = Array.from({ length: count }, () => r.range(-4, 4));
  const spots = Array.from({ length: knots }, () => [(r.int(0, count - 1) + r.range(0.35, 0.65)) * w, r.range(0, W)]);
  p.each((c, x, y) => {
    const i = Math.floor(x / w); let bend = 0;
    for (const [kx, ky] of spots) { const dy = Math.min(Math.abs(y - ky), W - Math.abs(y - ky)), dx = x - kx; if (Math.abs(dx) < w) bend += Math.exp(-(dy * dy) / 60) * Math.sign(dx || 1) * 2.5; }
    const u = (x + bend + i * 37) / W;
    add(c, tone[i] + (n(u, y / W) * 13 + m(u, y / W) * 7) * contrast, 1, 0.92, 0.66); add(c, warm[i], 1, 0, -1);
  });
  for (const [x, y] of spots) p.ellipse(x, y, 2.2, 3, 0x9a5c28, 0.75).ellipse(x, y, 1.1, 1.6, 0x5c3214, 0.9);
  for (let i = 0; i < count; i++) p.rect(i * w, 0, 1, W, gap, 0.7).rect(i * w + 1, 0, 1, W, 0xffe0a0, 0.16);
  return p;
}
export const pine_floor = () => {
  const p = boards('oldfloor', 8, 0xcc9650), r = rng('oldnails');
  for (let i = 0; i < 8; i++) { const y = r.int(0, 127); p.rect(i * 16, y, 16, 1, 0x6b4420, 0.6); }
  return p.out({ colors: 20, dither: 0.6 });
};
export const pine_boards = () => boards('oldceil', 8, 0xcc9850, { gap: 0x8a5c28, contrast: 0.8, spread: 9 }).out({ colors: 18, dither: 0.6 });
export const pine_orange = () => boards('oldpine', 4, 0xba6a26, { gap: 0x7c4014, knots: 6, spread: 8 }).out({ colors: 18, dither: 0.6 });

/** One yellow-stained door: flat frame, raised panel. Fits any cupboard front. */
export function cabinet_yellow() {
  const r = rng('oldcab'), p = new Px(64, 64, 0xd6a544), n = noise(r, 30, 3), m = noise(r, 4);
  p.each((c, x, y) => { const rail = (y < 9 || y >= 55) && x >= 9 && x < 55, u = rail ? y : x, v = rail ? x : y; add(c, n(u / 64, v / 64) * 9 + m(x / 64, y / 64) * 6, 1, 0.92, 0.6); });
  const D = 0x80551a, L = 0xf6d284;
  p.frame(0, 0, 64, 64, D, 0.7).rect(1, 1, 62, 1, L, 0.6).rect(1, 1, 1, 62, L, 0.45);
  p.frame(9, 9, 46, 46, D, 0.65).rect(10, 54, 44, 1, L, 0.7).rect(54, 10, 1, 44, L, 0.6);
  p.frame(12, 12, 40, 40, L, 0.55).rect(12, 51, 40, 1, D, 0.5).rect(51, 12, 1, 40, D, 0.45);
  return p.out({ colors: 16, dither: 0.6 });
}

export function tile_green() {
  const r = rng('oldtile'), p = new Px(64, 64, 0x26301f, { wrap: true }), n = noise(r, 22), tone = Array.from({ length: 16 }, () => r.range(-5, 6));
  p.each((c, x, y) => { add(c, tone[(y >> 4) * 4 + (x >> 4)] + n(x / 64, y / 64) * 8, 0.8, 1, 0.7); if (x % 16 < 1 || y % 16 < 1) { c[0] = 104; c[1] = 102; c[2] = 78; } else if (x % 16 < 2 || y % 16 < 2) add(c, 15); });
  return p.out({ colors: 12, dither: 0.5 });
}

export function wallpaper_old() { // painted woodchip, yellowed by cooking
  const r = rng('oldwall'), p = new Px(64, 64, 0xd2bd98, { wrap: true }), slow = noise(r, 4);
  p.each((c, x, y) => add(c, slow(x / 64, y / 64) * 5 + (r() - 0.5) * 5, 1, 0.96, 0.85));
  for (let i = 0; i < 150; i++) { const x = r.int(0, 63), y = r.int(0, 63), w = r.int(1, 3); p.rect(x, y, w, 1, 0xe6d6b4, 0.6).rect(x, y + 1, w, 1, 0xa88e6a, 0.4); }
  return p.out({ colors: 12, dither: 0.6 });
}

export function gingham() {
  const p = new Px(32, 32, 0xe4d2c4, { wrap: true });
  p.each((c, x, y) => { const k = (x % 8 < 4) + (y % 8 < 4); if (k) { const t = k === 2 ? 0.95 : 0.5; c[0] += (164 - c[0]) * t; c[1] += (34 - c[1]) * t; c[2] += (44 - c[2]) * t; } if ((x + y) % 2) add(c, -6); });
  return p.out({ colors: 8, dither: 0.3 });
}

export function rag_rug() {
  const r = rng('ragrug'), p = new Px(64, 64, 0xb4b4aa), n = noise(r, 40, 20);
  for (let y = 0; y < 64; y += 2) p.rect(0, y, 64, 2, r.pick([0xc8c8be, 0xb4b6b0, 0xa2a8a8, 0xbcb8a8, 0xd2d0c6, 0x929a9c]));
  for (const y of [9, 24, 40, 55]) p.rect(0, y, 64, 2, 0x74848c, 0.8);
  p.each((c, x, y) => add(c, n(x / 64, y / 64) * 10 + (x % 2 ? 4 : -4)));
  return p.out({ colors: 14, dither: 0.5 });
}

/** Jars in rows. Each row: [baseline y, tallest]. */
function jars(p, r, x0, x1, base, tall, kinds) {
  for (let x = x0; x < x1 - 3;) {
    const w = r.int(4, 6), h = Math.round(tall * r.range(0.7, 1)), [body, lid] = r.pick(kinds);
    if (x + w > x1) break;
    p.rect(x, base - h, w, h, body).rect(x, base - h, w, 2, lid).rect(x + 1, base - h + 3, w - 2, Math.max(2, h - 6), 0xd8cfb8, 0.8).rect(x, base - h + 2, 1, h - 2, 0xffffff, 0.2).rect(x + w - 1, base - h, 1, h, 0x000000, 0.35);
    p.rect(x + 1, base - h + 4 + r.int(0, 2), w - 2, 1, r.pick([0x8c2c20, 0x2c4c7c, 0x3c6c3c, 0x2a2420]));
    x += w + (r() < 0.18 ? r.int(3, 9) : 1);
  }
}
const SPICE = [[0x4c2c18, 0x1c1a1c], [0x7c4a20, 0x1c1a1c], [0x5c6430, 0x1c1a1c], [0x8c2e18, 0x26242a], [0xc09a40, 0xc8c4b8], [0xd8d4c8, 0xb0a898]];
export function spice_rack() {
  const r = rng('spice'), p = new Px(96, 96, 0x9c5420), n = noise(r, 3, 40);
  p.each((c, x, y) => add(c, n(x / 96, y / 96) * 10 - 10, 1, 0.8, 0.5));
  for (const [y, tall, a, b] of [[22, 11, 34, 88], [46, 16, 3, 92], [70, 16, 8, 90], [93, 17, 4, 92]]) { p.rect(0, y - 22, 96, 5, 0x2c1408, 0.5); jars(p, r, a, b, y, tall, SPICE); p.rect(0, y, 96, 2, 0xd88c44); }
  return p.out({ colors: 24, dither: 0.5 });
}

export function pantry_shelves() { // everything nobody has room for
  const r = rng('pantry'), p = new Px(64, 128, 0x5c4830), n = noise(r, 4, 8);
  p.each((c, x, y) => add(c, n(x / 64, y / 128) * 6));
  const G = [[0xc8b070, 0xa83020], [0x3c5c8c, 0xd8d0c0], [0xd8d0bc, 0x6c7c80], [0x8c6c3c, 0x2c2824], [0x5c7044, 0xc8c0a8], [0xb45c2c, 0xe0c060]];
  const rows = [18, 34, 50, 66, 82, 98, 114, 127];
  rows.forEach((y, i) => {
    p.rect(0, y - 15, 64, 5, 0x1c120a, 0.55);
    if (i === 0) { p.ellipse(18, y - 6, 13, 6, 0x5c7890).ellipse(18, y - 9, 11, 3, 0x2c3840).ellipse(47, y - 5, 12, 6, 0x282830).ellipse(47, y - 8, 10, 2.5, 0x484850); }
    else if (i === 4) { for (let x = 2; x < 60;) { const w = r.int(2, 4); p.rect(x, y - r.int(9, 12), w, 12, r.pick([0x7c2c24, 0x2c4460, 0xc8b88c, 0x3c5c40, 0x8c6430])); x += w; } } // cookery books
    else if (i === 6) { for (const [x, c] of [[12, 0x9ca0a0], [32, 0x2c2c30], [52, 0xb0b0a8]]) p.ellipse(x, y - 4, 9, 5, c).rect(x - 9, y - 7, 18, 1, 0xe0e0d8, 0.6); }
    else jars(p, r, 2, 62, y, 11, G);
    p.rect(0, y, 64, 2, 0xe4dccc).rect(0, y + 1, 64, 1, 0x9c9080);
  });
  return p.out({ colors: 26, dither: 0.5 });
}

export function poster_moto() { // a race somebody went to
  const p = new Px(64, 88, 0xe6d8b4, { ss: 3 }), Y = 0xe8a828, K = 0x28201c, R = 0xc83420;
  p.rect(5, 6, 54, 54, Y).glow(38, 28, 26, 26, 0xf8d468, 0.8);
  p.poly([[5, 60], [5, 50], [22, 53], [59, 43], [59, 60]], 0x9c6428);
  p.ellipse(18, 44, 8.5, 8.5, K).ellipse(18, 44, 5.5, 5.5, Y).ellipse(44, 34, 8, 8, K).ellipse(44, 34, 5.2, 5.2, Y);
  p.limb(18, 44, 1, 31, 38, 2, K).limb(44, 34, 1, 38, 22, 1.4, K).poly([[24, 33], [36, 25], [40, 29], [35, 39], [27, 41]], K).poly([[24, 32], [38, 23], [38, 28], [28, 34]], R);
  p.limb(22, 30, 3, 28, 17, 4, R).limb(28, 18, 2.4, 38, 21, 1.6, R).limb(23, 30, 3, 30, 38, 2, 0xe0d8c4).ellipse(31, 12, 4.6, 5, 0xf0ead8).rect(32, 11, 5, 3, K);
  for (const [x, y, s] of [[8, 50, 2], [11, 54, 1.5], [6, 45, 1.2], [13, 57, 2]]) p.ellipse(x, y, s, s, 0x6c4018);
  p.poly([[9, 62], [15, 62], [19, 71], [23, 62], [29, 62], [21, 77], [17, 77]], R).poly([[32, 77], [32, 62], [38, 62], [43, 69], [48, 62], [54, 62], [54, 77], [49, 77], [49, 69], [43, 75], [37, 69], [37, 77]], R);
  const o = p.down(); o.text(14, 80, 'MOTOCROSS', K);
  return o.out({ colors: 14, dither: 0.4, keep: [R, K] });
}

export function clock_green() { // an egg timer's idea of a clock. It has stopped where the other one has.
  const p = new Px(32, 40, 0x7c9a54, { ss: 3 });
  p.each((c, x, y) => add(c, smooth(0, 40, y) * -18)); p.rect(0, 0, 32, 1, 0xb4cc84, 0.8).rect(0, 39, 32, 1, 0x3c5024);
  p.poly(Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [16 + Math.cos(a) * 12.5, 16 + Math.sin(a) * 12.5]; }), 0xd89434).ellipse(16, 16, 8, 8, 0x86a65e);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.ellipse(16 + Math.sin(a) * 10, 16 - Math.cos(a) * 10, 0.9, 0.9, 0x4c2c10); }
  const hand = (t, L, w) => { const a = t * Math.PI * 2; p.limb(16, 16, w, 16 + Math.sin(a) * L, 16 - Math.cos(a) * L, w * 0.6, 0x2c2010); };
  hand(3.78 / 12, 5.5, 1.1); hand(47 / 60, 9, 0.8); p.ellipse(16, 16, 1.6, 1.6, 0xd8b060);
  p.rect(10, 32, 12, 5, 0x3c4c28).ellipse(16, 34.5, 2.6, 2, 0xc8b878);
  return p.out({ colors: 14, dither: 0.3 });
}
