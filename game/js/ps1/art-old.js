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
/** The ceiling's boards run the other way, wall to wall. */
export function pine_ceiling() {
  const src = boards('oldtop', 8, 0xd4a868, { gap: 0x946838, contrast: 0.8, spread: 9 }), p = new Px(128, 128, 0, { wrap: true });
  p.each((c, x, y) => { const i = ((x | 0) * 128 + (y | 0)) * 4; c[0] = src.d[i]; c[1] = src.d[i + 1]; c[2] = src.d[i + 2]; });
  return p.out({ colors: 18, dither: 0.6 });
}
export const pine_orange = () => boards('oldpine', 4, 0xc48238, { gap: 0x844a18, knots: 6, spread: 8 }).out({ colors: 18, dither: 0.6 });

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
  const r = rng('oldtile'), p = new Px(64, 64, 0x1a2219, { wrap: true }), n = noise(r, 22), tone = Array.from({ length: 16 }, () => r.range(-5, 6));
  p.each((c, x, y) => { add(c, tone[(y >> 4) * 4 + (x >> 4)] + n(x / 64, y / 64) * 7, 0.8, 1, 0.75); const q = Math.hypot((x % 16) - 8.5, (y % 16) - 8.5); if (Math.abs(q - 4.5) < 0.8 || (q < 6 && (x % 16 === 8 || y % 16 === 8))) add(c, 6); if (x % 16 < 1 || y % 16 < 1) { c[0] = 92; c[1] = 88; c[2] = 70; } else if (x % 16 < 2 || y % 16 < 2) add(c, 9); });
  return p.out({ colors: 12, dither: 0.5 });
}

export function wallpaper_old() { // painted woodchip, yellowed by cooking
  const r = rng('oldwall'), p = new Px(64, 64, 0xd6c8b0, { wrap: true }), slow = noise(r, 4);
  p.each((c, x, y) => add(c, slow(x / 64, y / 64) * 5 + (r() - 0.5) * 5, 1, 0.96, 0.85));
  for (let i = 0; i < 70; i++) { const x = r.int(0, 63), y = r.int(0, 63), w = r.int(1, 3); p.rect(x, y, w, 1, 0xe4d8c2, 0.5).rect(x, y + 1, w, 1, 0xb4a286, 0.35); }
  return p.out({ colors: 12, dither: 0.6 });
}

export function wallpaper_old_hall() { // beige, and a little darker than the kitchen
  const r = rng('hallwall'), p = new Px(64, 64, 0xb09678, { wrap: true }), slow = noise(r, 4), n = noise(r, 16);
  p.each((c, x, y) => add(c, slow(x / 64, y / 64) * 7 + n(x / 64, y / 64) * 4 + (r() - 0.5) * 4, 1, 0.92, 0.8));
  return p.out({ colors: 12, dither: 0.6 });
}
export const ceiling_hall = () => { const r = rng('halltop'), p = new Px(32, 32, 0x4c4030, { wrap: true }), n = noise(r, 6); p.each((c, x, y) => add(c, n(x / 32, y / 32) * 6)); return p.out({ colors: 8, dither: 0.6 }); };

export function gingham() {
  const p = new Px(32, 32, 0xe4d2c4, { wrap: true });
  p.each((c, x, y) => { const k = (x % 8 < 4) + (y % 8 < 4); if (k) { const t = k === 2 ? 0.95 : 0.5; c[0] += (150 - c[0]) * t; c[1] += (30 - c[1]) * t; c[2] += (42 - c[2]) * t; } if ((x + y) % 2) add(c, -6); });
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
function jars(p, r, x0, x1, base, tall, kinds, gaps = 0.18, labels = [0xd8cfb8]) {
  for (let x = x0; x < x1 - 3;) {
    const w = r.int(4, 6), h = Math.round(tall * r.range(0.7, 1)), [body, lid] = r.pick(kinds);
    if (x + w > x1) break;
    p.rect(x, base - h, w, h, body).rect(x, base - h, w, 2, lid).rect(x + 1, base - h + 4, w - 2, Math.max(2, h - 8), r.pick(labels), 0.85).rect(x, base - h + 2, 1, h - 2, 0xffffff, 0.2).rect(x + w - 1, base - h, 1, h, 0x000000, 0.35);
    p.rect(x + 1, base - h + 4 + r.int(0, 2), w - 2, 1, r.pick([0x8c2c20, 0x2c4c7c, 0x3c6c3c, 0x2a2420]));
    x += w + (r() < gaps ? r.int(3, 9) : 1);
  }
}
const SPICE = [[0x4c2c18, 0x1c1a1c], [0x7c4a20, 0x1c1a1c], [0x5c6430, 0x1c1a1c], [0x8c2e18, 0x26242a], [0xc09a40, 0xc8c4b8], [0xd8d4c8, 0xb0a898]];
export function spice_rack() {
  const r = rng('spice'), p = new Px(96, 96, 0x9c5420), n = noise(r, 3, 40);
  p.each((c, x, y) => add(c, n(x / 96, y / 96) * 10 - 10, 1, 0.8, 0.5));
  for (const [y, rows] of [[22, []], [46, [[4, 40, 15], [55, 63, 15], [76, 84, 11]]], [70, [[4, 11, 14], [27, 90, 15]]], [93, [[16, 24, 14], [33, 41, 13], [45, 92, 17]]]]) {
    p.rect(0, y - 22, 96, 5, 0x2c1408, 0.5); for (const [a, b, tall] of rows) jars(p, r, a, b, y, tall, SPICE, 0.05, [0x2c3860, 0xd89868, 0x34584c, 0xc8a878, 0xd8d0c0, 0x5c2c24]);
    if (y === 22) p.ellipse(47, 17, 5, 5, 0x4a3018).rect(42, 11, 10, 2, 0x8c6a34).limb(52, 16, 1.5, 60, 13, 1.5, 0x4a3018).rect(80, 11, 9, 11, 0xd8d4c8).rect(80, 11, 9, 2, 0x7c7468).rect(82, 15, 5, 3, 0x8c8474); // a mortar, a jar of sugar
    p.rect(0, y, 96, 2, 0xd88c44); }
  return p.out({ colors: 24, dither: 0.5 });
}

const PANTRY = [2.12, 1.72, 1.5, 1.25, 1.0, 0.8, 0.42]; // shelf heights in metres; the prop puts its boards where these say
export function pantry_shelves() { // everything nobody has room for: this is only what stands at the back
  const r = rng('pantry'), p = new Px(64, 128, 0x8c7c68, {}), n = noise(r, 4, 8), row = (y) => Math.round(128 * (1 - (y - 0.03) / 2.43));
  p.each((c, x, y) => add(c, n(x / 64, y / 128) * 6));
  const G = [
    [[0x54646c, 0x9ca4a4], [0xb08430, 0xd8c890]], [[0x3c6c9c, 0xc8d4dc], [0x54241c, 0xc83c30], [0xd8d4c8, 0x5c8c4c]],
    [[0x4c2028, 0x8c6440], [0x7c5428, 0xd0a048], [0x26262c, 0x50545c]], [[0x3c6c3c, 0xd8dccc], [0x5c3c24, 0xa88458], [0xd0a828, 0xe8d060]],
    [[0x1e3464, 0xc8d0d8], [0x5c1c20, 0x982c2c], [0x241c1c, 0x6c5c50], [0xa86c1c, 0xe0b048]], [[0x6c5434, 0x2c6c64]],
    [[0x302c30, 0x5c4c6c], [0x8c8c88, 0xb8b8b0]], [[0x1c1816, 0x3c3028], [0x20281c, 0x6c5c30], [0x4c1814, 0x8c2c20]],
  ];
  [...PANTRY.map(row), 127].forEach((y, i) => {
    const top = i ? row(PANTRY[i - 1]) + 2 : 0; p.rect(0, top, 64, Math.min(6, y - top), 0x1c120a, 0.5);
    jars(p, r, 2, 62, y, Math.min(11, y - top - 1), G[i]);
    p.rect(0, top, 64, y - top, 0x1c140c, 0.3); // in the shade of what is in front
    if (i < 7) p.rect(0, y, 64, 2, 0xe4dccc);
  });
  return p.out({ colors: 32, dither: 0.5 });
}
pantry_shelves.boards = PANTRY;

export function poster_moto() { // a race somebody went to
  const p = new Px(64, 88, 0xe2bc68, { ss: 3 }), Y = 0xf0a818, K = 0x28201c, R = 0xd84820;
  p.glow(32, 34, 26, 30, Y, 1).rect(6, 6, 34, 2.4, K, 0.85).rect(6, 10, 14, 2, K, 0.7);
  // leaning hard to the right, coming straight at you
  p.limb(17, 55, 4.2, 25, 40, 4.6, K).limb(18, 54, 1.6, 24.5, 41, 2, 0x8c6c40); p.limb(37, 50, 3, 42, 38, 4, K);
  p.limb(24, 42, 1.4, 34, 25, 1.4, K).limb(28, 45, 1.2, 38, 28, 1.2, K).ellipse(37, 38, 7, 6, K).ellipse(38, 39, 3, 2.4, 0x8c7040);
  p.poly([[31, 22], [38, 12], [50, 13], [54, 23], [47, 31], [37, 31]], R).poly([[41, 14], [45, 14], [43, 29], [39, 29]], 0xf0dcb0, 0.8);
  p.limb(34, 20, 3, 27, 25, 2, R).limb(52, 20, 3, 47, 31, 2, R).limb(23, 23, 1, 46, 33, 1, K).limb(46, 30, 3.4, 41, 43, 2.4, 0x4c3c30);
  p.ellipse(32, 31, 5, 5.6, 0xeee0c0).text(29.5, 28.5, '7', K); p.ellipse(50, 10, 5, 5, 0xe8c030).poly([[46, 10], [53, 12], [51, 15], [46, 13]], K);
  p.poly([[8, 60], [15, 60], [20, 69], [25, 60], [32, 60], [23, 75], [16, 75]], R).poly([[33, 75], [33, 60], [39, 60], [44.5, 68], [50, 60], [56, 60], [56, 75], [50.5, 75], [50.5, 68], [44.5, 75], [38.5, 68], [38.5, 75]], R);
  const o = p.down(); o.text(14, 77, 'MOTOCROSS', K).rect(20, 84, 28, 1, K, 0.6);
  return o.out({ colors: 16, dither: 0.4, keep: [R, K] });
}

export function clock_green() { // an egg timer's idea of a clock. It has stopped where the other one has.
  const p = new Px(32, 40, 0x84a674, { ss: 3 });
  p.each((c, x, y) => add(c, smooth(0, 40, y) * -18)); p.rect(0, 0, 32, 1, 0xb4cc84, 0.8).rect(0, 39, 32, 1, 0x3c5024);
  p.poly(Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [16 + Math.cos(a) * 12.5, 16 + Math.sin(a) * 12.5]; }), 0xd89434).ellipse(16, 16, 8, 8, 0x8eae7c);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.ellipse(16 + Math.sin(a) * 10, 16 - Math.cos(a) * 10, 0.9, 0.9, 0x4c2c10); }
  const hand = (t, L, w) => { const a = t * Math.PI * 2; p.limb(16, 16, w, 16 + Math.sin(a) * L, 16 - Math.cos(a) * L, w * 0.6, 0x2c2010); };
  hand(3.78 / 12, 5.5, 1.1); hand(47 / 60, 9, 0.8); p.ellipse(16, 16, 1.6, 1.6, 0xd8b060);
  p.ellipse(16, 34, 6, 3.4, 0x20261c).ellipse(16, 34.3, 2.4, 1.8, 0xb8b8a8);
  return p.out({ colors: 14, dither: 0.3 });
}

/** Tall kitchen door, painted: a long panel with a curved top over a short one. */
export function door_old() {
  const r = rng('olddoor'), p = new Px(64, 128, 0xd6cbb6), n = noise(r, 3, 6), D = 0x948872, L = 0xf2ead8;
  p.each((c, x, y) => add(c, n(x / 64, y / 128) * 4 + (r() - 0.5) * 3));
  const curve = (x) => 13 - 5 * Math.sin(((x - 10) / 44) * Math.PI);
  for (let x = 10; x < 54; x++) p.rect(x, curve(x), 1, 1, D, 0.8).rect(x, curve(x) + 1, 1, 1, L, 0.7);
  p.rect(9, 13, 1, 67, D, 0.7).rect(54, 13, 1, 67, L, 0.8).rect(10, 79, 44, 1, L, 0.8).rect(11, 15, 1, 63, L, 0.4).rect(52, 15, 1, 63, D, 0.35);
  p.frame(9, 88, 46, 32, D, 0.65).rect(10, 119, 45, 1, L, 0.8).rect(54, 89, 1, 31, L, 0.7);
  p.rect(0, 0, 1, 128, L, 0.5).rect(63, 0, 1, 128, D, 0.7).rect(0, 120, 64, 8, 0x9c8e76, 0.15);
  return p.out({ colors: 16, dither: 0.6 });
}

/** The front door, seen from inside: pale scrubbed pine, a window of four panes, one low panel and one tall. */
export function door_pine() {
  const src = boards('olddoorpine', 4, 0xc8b494, { gap: 0xb09874, knots: 4, spread: 4 }), p = new Px(64, 128, 0), D = 0x84694a, L = 0xece0c8;
  p.each((c, x, y) => { const i = ((y | 0) * 128 + ((x * 2) | 0)) * 4; c[0] = src.d[i]; c[1] = src.d[i + 1]; c[2] = src.d[i + 2]; });
  p.rect(9, 13, 46, 37, D, 0.6).rect(10, 14, 44, 35, 0xd8ccb4); for (const x of [11, 33]) for (const y of [15, 32]) p.rect(x, y, 20, 16, (u, v) => (((u * 5 + v * 3) | 0) % 11 < 2 ? 0x34404c : 0x1c242c)).rect(x + 2, y + 2, 5, 1, 0x5c6c78);
  for (const [y, h] of [[58, 16], [80, 40]]) p.frame(9, y, 46, h, D, 0.65).rect(10, y + h, 45, 1, L, 0.7).rect(55, y + 1, 1, h, L, 0.6).frame(12, y + 3, 40, h - 6, D, 0.3);
  p.rect(0, 0, 1, 128, L, 0.5).rect(63, 0, 1, 128, D, 0.7);
  return p.out({ colors: 20, dither: 0.5 });
}

export function wall_border() { // a strip of paper with leaves going round and round it
  const p = new Px(64, 16, 0xcab898, { wrap: true }), G = 0x8c7a54;
  p.each((c, x, y) => add(c, noiseless(x, y)));
  for (let x = 0; x < 64; x++) p.rect(x, 7.5 + 3 * Math.sin((x / 32) * Math.PI * 2), 1, 1, G, 0.9);
  for (let i = 0; i < 8; i++) { const x = i * 8 + 4, y = 7.5 + 3 * Math.sin((x / 32) * Math.PI * 2); p.ellipse(x, y + (i % 2 ? 3 : -3), 2, 1.3, i % 2 ? G : 0xa06c50, 0.8); }
  p.rect(0, 0, 64, 1, 0x9c8a64).rect(0, 15, 64, 1, 0x9c8a64);
  return p.out({ colors: 10, dither: 0.4 });
}
const noiseless = (x, y) => (((x * 7 + y * 13) | 0) % 5) - 2;

/** A studio portrait with the backdrop, the light and the chair, and nobody sitting there. */
export function portrait_empty() {
  const r = rng('portrait'), p = new Px(32, 40, 0x786450), n = noise(r, 4);
  p.each((c, x, y) => add(c, n(x / 32, y / 40) * 14)); p.glow(16, 15, 15, 18, 0xc8b498, 0.9);
  p.limb(10, 27, 1.2, 10, 40, 1.2, 0x34261c).limb(22, 27, 1.2, 22, 40, 1.2, 0x34261c).rect(10, 26, 13, 3, 0x4c3626).rect(10, 32, 13, 1.5, 0x4c3626);
  p.frame(0, 0, 32, 40, 0xdcd0b8, 0.8);
  return p.out({ colors: 14, dither: 0.6 });
}

export function seat_cloth() { // zigzags, washed until they nearly gave up
  const p = new Px(32, 32, 0xd8c8b4, { wrap: true }), C = [0xdcb8a4, 0xb8c4b4, 0xe4d8c0, 0xc8b0b0];
  p.each((c, x, y) => { const k = C[(((y + Math.abs((x % 16) - 8)) / 4) | 0) % 4]; c[0] = k >> 16; c[1] = (k >> 8) & 255; c[2] = k & 255; });
  return p.out({ colors: 8, dither: 0.4 });
}
