// The rest of the other house: hall, bathroom, living room, bedrooms and cellar. Measured from scans and photographs, painted by hand.
import { Px, rng, noise, smooth, mix, ramp } from './paint.js';

const add = (c, v, r = 1, g = 1, b = 1) => { c[0] += v * r; c[1] += v * g; c[2] += v * b; };
const TAU = Math.PI * 2;

/** Grain running up the image, for painted doors and planks. */
const grain = (p, r, w, h, k = 6, cols = 30) => { const n = noise(r, cols, 3); return p.each((c, x, y) => add(c, n(x / w, y / h) * k, 1, 0.92, 0.7)); };

// ---- floors and walls

export function floor_tile_brown() {
  const r = rng('halltile'), p = new Px(64, 64, 0x7c5a40, { wrap: true }), n = noise(r, 14), tone = Array.from({ length: 16 }, () => r.range(-9, 9));
  p.each((c, x, y) => { add(c, tone[(y >> 4) * 4 + (x >> 4)] + n(x / 64, y / 64) * 7, 1, 0.9, 0.75); if (x % 16 < 1 || y % 16 < 1) { c[0] = 74; c[1] = 60; c[2] = 48; } else if (x % 16 < 2 || y % 16 < 2) add(c, 9); });
  return p.out({ colors: 14, dither: 0.5 });
}
export function floor_chequer() { // cream and red-brown, set square
  const r = rng('chequer'), p = new Px(64, 64, 0, { wrap: true }), n = noise(r, 16);
  p.each((c, x, y) => { const k = ((x >> 4) + (y >> 4)) % 2 ? [204, 190, 160] : [122, 66, 44]; const v = n(x / 64, y / 64) * 7; c[0] = k[0] + v; c[1] = k[1] + v; c[2] = k[2] + v; if (x % 16 < 1 || y % 16 < 1) { c[0] = 140; c[1] = 124; c[2] = 100; } });
  return p.out({ colors: 14, dither: 0.5 });
}
export function tile_white() {
  const r = rng('whitetile'), p = new Px(64, 64, 0xe8e4d8, { wrap: true }), tone = Array.from({ length: 16 }, () => r.range(-4, 4));
  p.each((c, x, y) => { add(c, tone[(y >> 4) * 4 + (x >> 4)] + (15 - (y % 16)) * 0.5); if (x % 16 < 1 || y % 16 < 1) { c[0] = 176; c[1] = 170; c[2] = 156; } else if (x % 16 < 2 || y % 16 < 2) add(c, 8); });
  return p.out({ colors: 10, dither: 0.4 });
}
export function tile_brown_row() { // the one row where every other tile is dark
  const r = rng('brownrow'), p = new Px(32, 16, 0xe8e4d8, { wrap: true }), n = noise(r, 8);
  p.each((c, x, y) => { if (x >= 16) { c[0] = 58; c[1] = 30; c[2] = 26; add(c, n(x / 32, y / 16) * 9 + (y < 4 ? 8 : 0)); } else add(c, (15 - y) * 0.5); if (x % 16 < 1 || y < 1) { c[0] = 176; c[1] = 170; c[2] = 156; } });
  return p.out({ colors: 10, dither: 0.3 });
}
export function border_scroll() {
  const p = new Px(64, 32, 0xbca888, { wrap: true, ss: 2 }), B = 0x7c5c40, L = 0x98785c;
  for (let i = 0; i < 2; i++) { const x = i * 32; p.path([], B); for (let t = 0; t < 1; t += 0.01) { const a = t * TAU * 1.4, r = 9 * (1 - t); p.ellipse(x + 12 + Math.cos(a) * r, 17 + Math.sin(a) * r, 1.1, 1.1, B, 0.8); p.ellipse(x + 26 - Math.cos(a) * r * 0.6, 13 + Math.sin(a) * r * 0.6, 0.9, 0.9, L, 0.8); } p.ellipse(x + 19, 24, 3.4, 1.8, L, 0.8, 0.5).ellipse(x + 30, 22, 3, 1.6, B, 0.7, -0.6); }
  p.rect(0, 0, 64, 2, 0x8c6c50).rect(0, 30, 64, 2, 0x8c6c50);
  return p.out({ colors: 12, dither: 0.4 });
}
export function parquet() { // strips of honey oak, three to a board, never lining up
  const r = rng('parquet'), W = 128, p = new Px(W, W, 0xc88c44, { wrap: true }), n = noise(r, 6, 64);
  for (let j = 0; j < 16; j++) for (let i = 0, x = (j * 29) % 32; i < 4; i++) { const v = r.range(-16, 16); p.rect(x + i * 32, j * 8, 32, 8, mix(0xc88c44, v > 0 ? 0xe8b468 : 0x8c5420, Math.abs(v) / 40)); p.rect(x + i * 32, j * 8, 1, 8, 0x7c4c20, 0.45); }
  for (let j = 0; j < 16; j++) p.rect(0, j * 8, W, 1, 0x7c4c20, j % 3 ? 0.25 : 0.55);
  p.each((c, x, y) => add(c, n(x / W, y / W) * 7, 1, 0.9, 0.6));
  return p.out({ colors: 20, dither: 0.6 });
}
export function plaster_pink() { // woodchip with a blush in it, combed downwards
  const r = rng('plaster'), p = new Px(64, 64, 0xe2d0c0, { wrap: true }), n = noise(r, 32, 5), slow = noise(r, 3);
  p.each((c, x, y) => add(c, n(x / 64, y / 64) * 5 + slow(x / 64, y / 64) * 4 + (r() - 0.5) * 4, 1, 0.95, 0.9));
  for (let i = 0; i < 50; i++) p.rect(r.int(0, 63), r.int(0, 63), 1, r.int(2, 5), i % 2 ? 0xd4b4a4 : 0xf2e6d8, 0.4);
  return p.out({ colors: 12, dither: 0.6 });
}
export function wallpaper_plain() {
  const r = rng('plainpaper'), p = new Px(32, 32, 0xd8ccb4, { wrap: true }), n = noise(r, 5);
  p.each((c, x, y) => add(c, n(x / 32, y / 32) * 6 + (r() - 0.5) * 8, 1, 0.96, 0.85)); return p.out({ colors: 10, dither: 0.6 });
}
export function wallpaper_leaf() { // big leaves drawn with one line, on stalks that wander
  const p = new Px(128, 128, 0xd4c8ac, { wrap: true, ss: 2 }), L = 0xa8987c, F = 0xc2b494;
  const leaf = (x, y, s, a, full) => {
    const c = Math.cos(a), n = Math.sin(a), at = (u, v) => [x + (u * c - v * n) * s, y + (u * n + v * c) * s], edge = (k) => Array.from({ length: 13 }, (_, i) => { const t = i / 12; return at(k * 0.34 * Math.sin(Math.PI * t ** 0.8), -t); });
    const R = edge(1), l = edge(-1); if (full) p.poly([...R, ...l.reverse()], F, 0.9); else l.reverse();
    const line = (P) => P.slice(1).forEach((q, i) => p.limb(...P[i], 0.42, ...q, 0.42, L)); line(R); line(l); line([at(0, 0.12), at(0, -0.92)]);
    for (const t of [0.3, 0.5, 0.7]) for (const k of [-1, 1]) line([at(0, -t + 0.1), at(k * 0.2, -t - 0.08)]);
  };
  for (const [x, y, s, a, f] of [[18, 40, 30, -0.3, 1], [44, 62, 28, 0.5, 0], [72, 38, 32, 0.15, 0], [100, 60, 30, -0.45, 1], [120, 30, 26, 0.4, 0], [24, 104, 32, 0.35, 0], [54, 122, 30, -0.35, 1], [84, 100, 30, 0.4, 0], [110, 124, 32, -0.1, 0]]) leaf(x, y, s, a, f);
  return p.out({ colors: 12, dither: 0.4 });
}
export function wallpaper_navy() {
  const p = new Px(64, 64, 0x222a44, { wrap: true, ss: 2 }), C = 0x34405c, D = 0x4c5470;
  for (const [x, y] of [[16, 16], [48, 48]]) { for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; p.ellipse(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5, 2.6, C, 1, a); } p.ellipse(x, y, 2.4, 2.4, D); }
  for (const [x, y] of [[48, 16], [16, 48]]) for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.78; p.limb(x, y, 0.8, x + Math.cos(a) * 9, y + Math.sin(a) * 9, 0.5, C).ellipse(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 2, 2, D, 0.7); }
  return p.out({ colors: 8, dither: 0.3 });
}
export function cellar_floor() {
  const r = rng('cellarfloor'), p = new Px(64, 64, 0x9c9078, { wrap: true }), a = noise(r, 4), b = noise(r, 18);
  p.each((c, x, y) => { const v = a(x / 64, y / 64); add(c, v * 16 + b(x / 64, y / 64) * 8 + (r() - 0.5) * 6, 1, 0.92, 0.72); }); return p.out({ colors: 16, dither: 0.6 });
}
export function cellar_wall() { // limewash over concrete, yellow where the damp has been
  const r = rng('cellarwall'), p = new Px(64, 64, 0xe4d8bc, { wrap: true }), a = noise(r, 3), b = noise(r, 14, 26);
  p.each((c, x, y) => { const v = smooth(0.0, 0.95, a(x / 64, y / 64)); add(c, b(x / 64, y / 64) * 7 + (r() - 0.5) * 5); add(c, -v * 17, 0.7, 0.9, 1.5); }); return p.out({ colors: 16, dither: 0.6 });
}

// ---- doors

export function door_cellar() { // olive, painted often
  const r = rng('cellardoor'), p = new Px(64, 128, 0x7c6e44), D = 0x4c4224, L = 0xa89868; grain(p, r, 64, 128, 7, 20);
  for (const [y, h] of [[8, 44], [58, 16], [80, 40]]) p.frame(10, y, 44, h, D, 0.75).rect(11, y + h, 44, 1, L, 0.7).rect(54, y + 1, 1, h, L, 0.6).frame(13, y + 3, 38, h - 6, D, 0.35);
  p.rect(0, 0, 1, 128, L, 0.5).rect(63, 0, 1, 128, D, 0.7); return p.out({ colors: 14, dither: 0.5 });
}
export function door_glass() { // a pair, white, with tall panes of hammered glass
  const r = rng('glassdoor'), p = new Px(128, 128, 0xe8e0d0), D = 0x9c907c, L = 0xfaf4e8;
  for (const x of [0, 64]) {
    p.rect(x + 13, 14, 38, 92, (u, v) => mix(mix(0x5c5238, 0x343428, v / 128), 0x9c8c60, r() * 0.35)).frame(x + 12, 13, 40, 94, D, 0.8).frame(x + 10, 11, 44, 98, L, 0.7);
    p.rect(x, 0, 1, 128, D, 0.8).rect(x + 63, 0, 1, 128, D, 0.5);
  }
  return p.out({ colors: 20, dither: 0.4 });
}

// ---- cloth

export function rug_runner() { // stripes across, blue-grey and cream
  const r = rng('runner'), p = new Px(32, 128, 0x8c98a0, { wrap: true }), C = [[0x34405c, 6], [0xc8c4b0, 5], [0x6c7c8c, 7], [0x28304c, 3], [0xb0a890, 6], [0x8494a0, 5]];
  for (let y = 0, i = 0; y < 128; i++) { const [c, h] = C[i % 6]; p.rect(0, y, 32, h, c); y += h; }
  const n = noise(r, 16, 64); p.each((c, x, y) => add(c, n(x / 32, y / 128) * 14 + (((x + y) % 2) ? 5 : -5))); return p.out({ colors: 18, dither: 0.4 });
}
export function rug_rag() { // everybody's old shirts
  const r = rng('rag2'), p = new Px(128, 48, 0x6c6c64); for (let x = 0; x < 128; x += 2) p.rect(x, 0, 2, 48, r.pick([0x7c7c70, 0x6c6e62, 0x8c8c80, 0x5c5e54, 0x98968a]));
  for (let x = 5; x < 128; x += 15) p.rect(x, 0, 4, 48, x % 2 ? 0xa86c38 : 0xb08048).rect(x + 5, 0, 1, 48, 0xd0c8b0, 0.7);
  const n = noise(r, 50, 24); p.each((c, x, y) => add(c, n(x / 128, y / 48) * 20 + (y % 2 ? 6 : -6))); return p.out({ colors: 18, dither: 0.4 });
}
export function rug_flowers() {
  const p = new Px(96, 64, 0x16161a, { ss: 2 }), W = 0xd4d0c4, G = 0x8c8c84;
  const flower = (x, y, s, c, turn) => { for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + turn; p.ellipse(x + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.6, s * 0.44, s * 0.27, c, 1, a); p.limb(x + Math.cos(a) * s * 0.3, y + Math.sin(a) * s * 0.3, 0.5, x + Math.cos(a) * s * 0.8, y + Math.sin(a) * s * 0.8, 0.3, 0x3c3c3c); } p.ellipse(x, y, s * 0.16, s * 0.16, 0x16161a); };
  flower(18, 18, 15, W, 0.2); flower(48, 12, 9, G, 0.7); flower(80, 20, 13, W, 1.1); flower(34, 48, 12, G, 0.4); flower(62, 46, 16, W, 0.9); flower(88, 52, 8, G, 0.1); flower(10, 52, 8, W, 0.5);
  return p.out({ colors: 10, dither: 0.3 });
}
export function rug_shag() {
  const r = rng('shag'), p = new Px(32, 32, 0x3a3c3e, { wrap: true }); for (let i = 0; i < 260; i++) p.rect(r.int(0, 31), r.int(0, 31), 1, r.int(1, 3), r.pick([0x24262a, 0x54585a, 0x74787a, 0x303236]), 0.8); return p.out({ colors: 8, dither: 0.3 });
}
export function curtain_flowers() {
  const r = rng('flowercurtain'), p = new Px(64, 64, 0xe4d8c4, { wrap: true, ss: 2 }), C = [0x6c2c28, 0x8c4430, 0x54545c, 0xb07840, 0x4c2c34, 0x7c7468];
  [[8, 8, 7], [26, 4, 5], [44, 10, 8], [60, 22, 6], [16, 24, 6], [34, 24, 7], [6, 40, 7], [24, 42, 6], [48, 38, 7], [36, 54, 7], [14, 58, 5], [58, 54, 7]].forEach(([x, y, s], i) => {
    const c = C[i % 6]; p.limb(x, y, 0.5, x + 2, y + s * 1.7, 0.5, 0x5c5844);
    if (i % 3 === 2) { for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; p.limb(x, y, 0.7, x + Math.cos(a) * s * 0.8, y + Math.sin(a) * s * 0.8, 0.9, c); } } else { p.ellipse(x, y, s * 0.75, s * 0.7, c).ellipse(x, y, s * 0.45, s * 0.42, 0xd8c0a0, 0.55).ellipse(x, y, s * 0.2, s * 0.2, c); }
  });
  [[18, 6, 4], [34, 12, 4], [54, 12, 4], [6, 26, 4], [25, 31, 4], [47, 25, 5], [15, 48, 4], [37, 43, 4], [60, 42, 5], [26, 56, 4], [48, 60, 4], [4, 54, 4]].forEach(([x, y, s], i) => { const c = C[(i * 5 + 2) % 6]; if (i % 2) { for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; p.limb(x, y, 0.5, x + Math.cos(a) * s * 0.9, y + Math.sin(a) * s * 0.9, 0.8, c); } } else p.ellipse(x, y, s * 0.8, s * 0.65, c).ellipse(x, y, s * 0.35, s * 0.3, 0xd8c0a0, 0.6); });
  return p.out({ colors: 16, dither: 0.4 });
}
export function curtain_fern() {
  const p = new Px(64, 64, 0xe4e4e0, { wrap: true, ss: 2 }), C = [0x7c8ca4, 0xa4b0c0];
  [[16, 60, 0.15], [44, 34, -0.2], [30, 24, 0.3], [58, 62, 0.05]].forEach(([x, y, a], i) => { for (let t = 0; t < 26; t += 2) { const X = x + Math.sin(a) * t, Y = y - Math.cos(a) * t, L = 7 * Math.sin(((t + 3) / 30) * Math.PI); for (const k of [-1, 1]) p.limb(X, Y, 0.8, X + k * L, Y - L * 0.5, 0.4, C[i % 2]); } });
  return p.out({ colors: 10, dither: 0.4 });
}
export function blind_stars() { // it is always the middle of the night in here
  const r = rng('blindstars'), p = new Px(64, 64, 0x1c2c64, { wrap: true }), n = noise(r, 8); p.each((c, x, y) => add(c, n(x / 64, y / 64) * 5 + (y % 2 ? 2 : -2)));
  for (const [x, y, s] of [[8, 10, 2], [30, 5, 1], [52, 14, 2], [20, 28, 1], [42, 32, 2], [60, 40, 1], [10, 46, 2], [32, 54, 2], [52, 58, 1]]) { p.px(x, y, 0xe8d468); for (let k = 1; k <= s; k++) for (const [a, b] of [[k, 0], [-k, 0], [0, k], [0, -k]]) p.px(x + a, y + b, 0xd0b850, 1 - k * 0.3); }
  return p.out({ colors: 10, dither: 0.3, keep: [0xe8d468] });
}
export function blanket_grey() { const r = rng('wool'), p = new Px(32, 32, 0x5c5e5c, { wrap: true }); p.each((c, x, y) => add(c, (((x + y) >> 1) % 2 ? 7 : -7) + (r() - 0.5) * 12)); return p.out({ colors: 8, dither: 0.3 }); }
export function wicker() { const r = rng('wicker'), p = new Px(32, 32, 0x8c6440, { wrap: true }); p.each((c, x, y) => { const k = ((x >> 2) + (y >> 2)) % 2, e = k ? y % 4 : x % 4; add(c, (e === 0 ? -34 : e === 3 ? -12 : 14) + (r() - 0.5) * 14, 1, 0.85, 0.65); }); return p.out({ colors: 12, dither: 0.4 }); }

// ---- the fire, and what is outside

export function brick_fire() { const r = rng('firebrick'), p = new Px(32, 32, 0xb4642c, { wrap: true }); p.each((c, x, y) => { const j = y >> 3, X = (x + (j % 2) * 8) % 32; add(c, [8, -10, 2, 12][(X >> 4) + (j % 2) * 2] + (r() - 0.5) * 14, 1, 0.8, 0.6); if (X % 16 < 1 || y % 8 < 1) { c[0] = 196; c[1] = 172; c[2] = 140; } }); return p.out({ colors: 14, dither: 0.4 }); }
export function firewood() { // split birch, end on
  const r = rng('firewood'), p = new Px(64, 128, 0x1c120c, { ss: 2 });
  for (let j = 0; j < 14; j++) for (let i = 0; i < 6; i++) {
    const x = i * 12 + (j % 2) * 6 - 2, y = j * 9.4 + 4, a = r.range(-0.6, 0.6), s = r.range(5.4, 6.8), c = r.pick([0xd8a468, 0xc88c50, 0xe4b87c, 0xb87840]), k = r.pick([3, 4, 4, 5]);
    const P = Array.from({ length: k }, (_, q) => { const t = a + (q / k) * TAU; return [x + Math.cos(t) * s, y + Math.sin(t) * s * 0.8]; });
    p.poly(P, 0x5c3c24).poly(P.map(([u, v]) => [x + (u - x) * 0.82, y + (v - y) * 0.82]), c).limb(x - 1, y, 0.35, x + s * 0.4, y + 1, 0.3, 0x8c5830);
  }
  return p.out({ colors: 14, dither: 0.4 });
}
/** Spruce, pine and a few birches, right up to the garden, at the hour when they turn into one thing. */
export function window_forest() {
  const r = rng('forest'), W = 128, p = new Px(W, W, 0, { ss: 2 }), hz = 79, n = noise(r, 4, 6);
  p.each((c, x, y) => { const k = ramp([0x2c3c64, 0x445480, 0x74789c, 0xa8949c, 0xb89c94], y / hz + n(x / W, y / W) * 0.06); c[0] = k[0]; c[1] = k[1]; c[2] = k[2]; });
  const spruce = (x, base, h, c) => { p.limb(x, base, h * 0.015, x, base - h, 0.2, c); for (let t = 0; t < 1; t += 2.2 / h) { const w = h * 0.17 * t ** 0.85 * r.range(0.75, 1.1), y = base - h * (1 - t * 0.93); p.poly([[x, y - h * 0.05], [x + w, y + h * 0.03], [x - w, y + h * 0.03]], c); } };
  const pine = (x, base, h, trunk, c) => { p.limb(x, base, h * 0.018, x + r.range(-2, 2), base - h, h * 0.008, trunk); for (let i = 0; i < 12; i++) p.ellipse(x + r.range(-0.13, 0.13) * h, base - h * r.range(0.68, 1.02), h * r.range(0.05, 0.09), h * r.range(0.025, 0.045), c); };
  for (let x = -4; x < 134; x += r.range(3, 6)) spruce(x, hz + 3, r.range(24, 40), mix(0x44506c, 0x5c6480, r()));
  for (let x = -3; x < 134; x += r.range(6, 11)) (r() < 0.65 ? spruce(x, hz + 6, r.range(38, 58), mix(0x28344c, 0x34405a, r())) : pine(x, hz + 6, r.range(44, 60), 0x584848, 0x2c3a4c));
  p.rect(0, hz + 3, W, W - hz, (x, y) => mix(0x343c48, 0x20282c, smooth(hz, 118, y)));
  for (const x of [8, 40, 57, 93, 119]) spruce(x + r.range(-3, 3), hz + 14, r.range(62, 86), mix(0x121c26, 0x1a2630, r()));
  pine(74, hz + 15, 76, 0x4c3430, 0x18242c); pine(24, hz + 14, 70, 0x443030, 0x16222a);
  for (const [x, h] of [[49, 66], [106, 72]]) { p.limb(x, hz + 15, 1.1, x + 1.5, hz + 15 - h, 0.5, 0xb8b4b8); for (let i = 0; i < 9; i++) p.rect(x - 0.6 + r.range(0, 1), hz + 12 - i * 7 + r.range(-2, 2), 1.1, 0.8, 0x24262c); for (let i = 0; i < 14; i++) { const y = hz + 10 - h * r.range(0.45, 1), s = r.range(-9, 9); p.limb(x + 1, y, 0.35, x + 1 + s, y - Math.abs(s) * 0.7, 0.15, 0x3c3c48); } }
  for (let i = 0; i < 60; i++) p.ellipse(r.range(0, W), hz + r.range(12, 48), r.range(2, 6), r.range(0.6, 1.6), r.pick([0x283028, 0x1c2424, 0x384038]), 0.6);
  p.rect(0, 52, W, 40, 0x7c809c, 0.1); p.blur(0.4);
  return p.out({ colors: 32, dither: 0.7 });
}
