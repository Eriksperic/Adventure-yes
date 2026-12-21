// One-off pictures mapped 0..1 on a single quad: doors, screens, paper, dials, and the alpha cut-outs.
import { Px, rng, noise, mix, ramp, rgb, scale, smooth, clamp } from './paint.js';
import { wood, OAK, FRIDGE, add } from './art-surfaces.js';
import { house } from './art-scenes.js';

// ---------------------------------------------------------------- doors (one whole door per image)

/** Raised panel, light from the upper left. */
function panel(p, x, y, w, h, D, L) {
  p.rect(x, y, w, 1, D, 0.7).rect(x, y, 1, h, D, 0.6).rect(x, y + h - 1, w, 1, L, 0.8).rect(x + w - 1, y, 1, h, L, 0.6);
  p.rect(x + 1, y + 1, w - 2, 1, D, 0.35).rect(x + 1, y + 1, 1, h - 2, D, 0.3);
  p.rect(x + 3, y + 3, w - 6, 1, L, 0.7).rect(x + 3, y + 3, 1, h - 6, L, 0.5).rect(x + 3, y + h - 4, w - 6, 1, D, 0.45).rect(x + w - 4, y + 3, 1, h - 6, D, 0.4);
}
export function door_white() {
  const r = rng('door'), p = new Px(64, 128, 0xd6ccb7), n = noise(r, 3, 6), brush = noise(r, 40, 6);
  p.each((c, x, y) => add(c, n(x / 64, y / 128) * 3 + brush(x / 64, y / 128) * 3 + (r() - 0.5) * 2.5));
  const D = 0x94876f, L = 0xf4ecda;
  for (const [y, h] of [[8, 20], [35, 44], [86, 34]]) for (const x of [9, 35]) panel(p, x, y, 20, h, D, L);
  p.rect(0, 0, 64, 1, L, 0.6).rect(0, 127, 64, 1, 0x7a6d58, 0.8).rect(0, 0, 1, 128, L, 0.5).rect(63, 0, 1, 128, D, 0.7);
  for (const x of [5, 58]) p.glow(x, 66, 7, 13, 0xa08a62, 0.32, 1); // years of hands (either side, so it can be hung both ways)
  p.rect(0, 118, 64, 9, 0x9c8e76, 0.14); for (let i = 0; i < 8; i++) p.rect(r.int(2, 56), r.int(116, 126), r.int(2, 6), 1, 0x8d7f69, 0.45);
  return p.out({ colors: 16, dither: 0.6 });
}
export function door_front() {
  const src = wood('front', [0x4c2a20, 0x66392a, 0x7c4934, 0x935d43], { rings: 8, wander: 1.5 }), p = new Px(64, 128, 0);
  p.each((c, x, y) => { const i = ((x % 64) * 64 + (y % 64)) * 4; c[0] = src.d[i]; c[1] = src.d[i + 1]; c[2] = src.d[i + 2]; });
  const D = 0x2e1812, L = 0xb98262;
  // fan light: five panes of evening
  p.ellipse(32, 30, 23, 21, D, 0.9); p.rect(8, 30, 48, 22, (x, y) => { const i = ((x % 64 | 0) * 64 + (y % 64 | 0)) * 4; return [src.d[i], src.d[i + 1], src.d[i + 2]]; });
  for (let y = 10; y < 30; y++) for (let x = 10; x < 54; x++) {
    const u = (x - 31.5) / 21, v = (y - 30) / 19, q = Math.hypot(u, v); if (q > 1) continue;
    const a = Math.atan2(-v, u) / Math.PI, bar = Math.abs(((a * 5) % 1 + 1) % 1 - 0.5) > 0.44 || (q > 0.36 && q < 0.43) || y === 29;
    p.rect(x, y, 1, 1, bar || q < 0.36 ? 0x3b2018 : ramp([0xf3c98c, 0xf8dfae, 0xe8c4a0], (y - 10) / 20 + ((x * 7 + y * 13) % 5) * 0.03));
  }
  for (const x of [9, 35]) { panel(p, x, 38, 20, 36, D, L); panel(p, x, 82, 20, 36, D, L); }
  p.frame(0, 0, 64, 128, D, 0.7); p.rect(1, 1, 62, 1, L, 0.4); p.rect(0, 121, 64, 6, 0xb28d4e).rect(0, 121, 64, 1, 0xe3c67e).rect(0, 126, 64, 1, 0x6d4f28); // kick plate
  return p.out({ colors: 20, dither: 0.6 });
}
export function door_closet() {
  // louvred bifold
  const r = rng('closet'), p = new Px(64, 128, 0xcfc3aa), n = noise(r, 3, 6), D = 0x8a7a60, L = 0xeee4cd;
  p.each((c, x, y) => add(c, n(x / 64, y / 128) * 4 + (r() - 0.5) * 3));
  for (const x0 of [0, 32]) {
    p.rect(x0, 0, 1, 128, L, 0.7).rect(x0 + 31, 0, 1, 128, 0x5d4f3b, 0.9);
    for (const [y0, h] of [[7, 52], [66, 54]]) {
      p.rect(x0 + 5, y0, 22, h, 0x6d5e47);
      for (let y = y0; y < y0 + h; y += 4) p.rect(x0 + 5, y, 22, 1, L).rect(x0 + 5, y + 1, 22, 1, 0xd5c9b0).rect(x0 + 5, y + 2, 22, 1, 0xb3a58a);
      p.rect(x0 + 5, y0 - 1, 22, 1, D).rect(x0 + 4, y0, 1, h, D).rect(x0 + 27, y0, 1, h, L);
    }
  }
  p.rect(0, 0, 64, 1, L).rect(0, 127, 64, 1, 0x6d5e47);
  for (const x of [28, 35]) { p.ellipse(x + 0.5, 63, 2, 2, 0x6d5e47); p.rect(x, 61, 2, 2, 0xf1e8d2); }
  return p.out({ colors: 14, dither: 0.5 });
}

// ---------------------------------------------------------------- glass and screens

export function window_frosted() {
  // fluted glass: the outdoors smeared into vertical ribs
  const r = rng('frost'), p = new Px(64, 64, 0), blob = noise(r, 3, 4), rib = 6.4;
  p.each((c, x, y) => {
    const f = (x % rib) / rib, u = (Math.floor(x / rib) + (1 - f) * 1.6) * rib / 64; // each rib shows the scene flipped and widened
    const v = y / 64 + blob(u, y / 64) * 0.16, k = ramp([0xdfe6dc, 0xe9ead6, 0xc3cfb4, 0x9db399], v), s = 0.88 + Math.sin(f * Math.PI) * 0.17;
    c[0] = k[0] * s; c[1] = k[1] * s; c[2] = k[2] * s + 4; add(c, (r() - 0.5) * 7);
    if (f < 0.14) add(c, -16); else if (f > 0.3 && f < 0.45) add(c, 12);
  });
  return p.out({ colors: 16, dither: 0.8 });
}

/** Rounded picture tube mask: 0 inside, 1 in the dark corners. */
const tube = (x, y, w, h) => { const u = Math.abs((x + 0.5) / w * 2 - 1), v = Math.abs((y + 0.5) / h * 2 - 1); return smooth(0.94, 1.12, (u ** 5 + v ** 5) ** 0.2 * 1.0 + (u * v) ** 4 * 0.2); };
export function screen_off() {
  const r = rng('off'), p = new Px(64, 48, 0x2b322f);
  p.each((c, x, y) => { const u = x / 64 - 0.5, v = y / 48 - 0.5; add(c, 14 - Math.hypot(u, v) * 40, 0.9, 1, 0.95); });
  p.poly([[40, 8], [53, 10], [52, 23], [39, 21]], 0x9d9a80, 0.42); p.poly([[46, 8.6], [47, 8.8], [46, 22], [45, 22]], 0x2b322f, 0.8); p.poly([[39, 14], [53, 16], [53, 17], [39, 15]], 0x2b322f, 0.8); // the window behind you
  p.poly([[0, 37], [64, 35], [64, 48], [0, 48]], 0x5a4f42, 0.3); // the floor
  p.poly([[12, 23], [36, 22], [36, 32], [12, 33]], 0x6d6a50, 0.5).poly([[10, 32], [38, 31], [39, 39], [9, 40]], 0x5c5842, 0.6).poly([[8, 27], [12, 27], [12, 40], [8, 40]], 0x767257, 0.5).poly([[36, 26], [40, 26], [40, 39], [36, 39]], 0x4e4b39, 0.6).rect(24, 23, 1, 10, 0x20241e, 0.5).rect(12, 32, 24, 1, 0x20241e, 0.4); // the couch, with nobody on it
  p.each((c, x, y) => { const k = tube(x, y, 64, 48); for (let i = 0; i < 3; i++) c[i] *= 1 - k * 0.85; add(c, (r() - 0.5) * 3); });
  return p.out({ colors: 14, dither: 0.8 });
}
function staticFrame(k) {
  // snow, with roll bars, and somewhere behind it a station that is only just out of range
  const r = rng(`snow${k}`), w = 80, h = 60, p = new Px(w, h, 0), ghost = new Px(w, h, 0x808080), row = noise(r, 2, 15);
  house(ghost, 16, 16, 0.5, { wall: 0xc0c0c0, shade: 0x808080, roof: 0x505050, roofD: 0x404040, trim: 0xe0e0e0, door: 0x303030, glass: 0x404040, sheen: 0x909090, curtain: 0xa0a0a0, brick: 0x606060, lamp: 0xffffff, lampD: 0xffffff, dark: 0x202020 });
  const bar = (k * 17 + 9) % h;
  for (let y = 0; y < h; y++) {
    const tear = Math.round(row(0.3, y / h) * 3 + (Math.abs(y - bar) < 3 ? 6 : 0)); let run = 0, v = 0;
    for (let x = 0; x < w; x++) {
      if (run-- <= 0) { run = r() < 0.72 ? 0 : r.int(1, 3); v = r() ** 1.25; } // snow comes in short horizontal dashes
      const g = (ghost.d[(y * w + clamp(x + tear, 0, w - 1)) * 4] - 128) / 128, d = Math.min(Math.abs(y - bar), h - Math.abs(y - bar)), band = d < 7 ? (1 - d / 7) * 0.24 : 0;
      const q = (0.2 + v * 0.58 + g * 0.1 + band) * (1 - tube(x, y, w, h) * 0.9) * (y % 2 ? 0.9 : 1) * 255;
      p.rect(x, y, 1, 1, [q * 0.92, q * 0.98, q * 1.08]);
    }
  }
  return p.out({ palette: [0x080c12, 0x1c2430, 0x343f4e, 0x515d6c, 0x707e8c, 0x93a1ac, 0xb9c4ca, 0xe2ebec].map(rgb), dither: 0.3 });
}
export const tv_static_0 = () => staticFrame(0);
export const tv_static_1 = () => staticFrame(1);
export const tv_static_2 = () => staticFrame(2);
export const tv_static_3 = () => staticFrame(3);

/** Seven-segment digit, w x h, thickness t. */
function seg(p, x, y, w, h, t, ch, on, off) {
  const S = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }[ch], m = Math.floor((h - t) / 2);
  const R = { a: [t, 0, w - 2 * t, t], g: [t, m, w - 2 * t, t], d: [t, h - t, w - 2 * t, t], f: [0, t, t, m - t], b: [w - t, t, t, m - t], e: [0, m + t, t, h - m - 2 * t], c: [w - t, m + t, t, h - m - 2 * t] };
  for (const k of 'abcdefg') p.rect(x + R[k][0], y + R[k][1], R[k][2], R[k][3], S.includes(k) ? on : off);
}
export function alarm_clock() {
  const p = new Px(64, 32, 0x1a0c0c), on = 0xff4a30, off = 0x2c1212;
  p.each((c, x, y) => add(c, 8 - Math.hypot((x - 32) / 32, (y - 16) / 16) * 9, 1, 0.5, 0.5));
  p.glow(33, 16, 32, 16, 0x7c1c12, 0.55, 1);
  seg(p, 13, 6, 11, 19, 3, '3', on, off); seg(p, 32, 6, 11, 19, 3, '4', on, off); seg(p, 47, 6, 11, 19, 3, '7', on, off);
  p.rect(27, 11, 3, 3, on).rect(27, 18, 3, 3, on); p.rect(5, 7, 3, 2, off).rect(5, 22, 3, 2, on); p.rect(4, 3, 40, 1, 0x6a3a34, 0.35); // PM
  return p.out({ colors: 10, dither: 0.3 });
}
export function microwave_panel() {
  const r = rng('micro'), p = new Px(48, 80, 0x4a453e), n = noise(r, 4);
  p.each((c, x, y) => add(c, n(x / 48, y / 80) * 3)); p.frame(0, 0, 48, 80, 0x2f2b26).rect(1, 1, 46, 1, 0x6b655b);
  p.rect(4, 5, 40, 15, 0x101a17).frame(4, 5, 40, 15, 0x26231f);
  const on = 0x7df0c0, off = 0x16241f; p.glow(24, 12, 20, 8, 0x1f5a48, 0.6, 1);
  [[7, '1'], [15, '2'], [27, '0'], [35, '0']].forEach(([x, d]) => seg(p, x, 7, 6, 11, 1, d, on, off)); p.rect(24, 10, 1, 1, on).rect(24, 14, 1, 1, on);
  const key = (x, y, w, c, t) => { p.rect(x, y, w, 7, c).rect(x, y, w, 1, scale(c, 1.2)).rect(x, y + 6, w, 1, scale(c, 0.7)); if (t) p.text(x + ((w - t.length * 4 + 1) >> 1), y + 1, t, 0x38332c); };
  '123456789'.split('').forEach((t, i) => key(5 + (i % 3) * 13, 24 + Math.floor(i / 3) * 9, 12, 0xb7ad99, t));
  key(5, 51, 12, 0x8f9c94); key(18, 51, 12, 0xb7ad99, '0'); key(31, 51, 12, 0x8f9c94);
  key(5, 62, 18, 0xa8705c); key(25, 62, 18, 0x7f9a80); p.rect(8, 65, 12, 1, 0xe4c8b8).rect(28, 65, 12, 1, 0xd8e4d0);
  p.rect(12, 73, 24, 2, 0x8b8374); p.rect(44, 40, 3, 1, 0x7a6a50, 0.6);
  return p.out({ colors: 20, dither: 0.3 });
}

// ---------------------------------------------------------------- paper

/** September 1995. The first was a Friday. Crossed off through Thursday the 14th, and then not. */
export const CALENDAR = { year: 1995, month: 9, first: 5, days: 30, last: 14 };
export function calendar() {
  const r = rng('calendar'), p = new Px(96, 128, 0xe6dcc4), n = noise(r, 4);
  // picture: a lake at the end of summer
  p.rect(4, 6, 88, 46, (x, y) => ramp([0x8fa6b4, 0xc9c4b8, 0xf0cfa0], (y - 6) / 24)); p.glow(62, 28, 26, 13, 0xffeec4, 0.8);
  p.rect(4, 6, 88, 46, (x, y) => { const h = 25 - Math.max(0, 9 - Math.abs(x - 24) * 0.42) - Math.max(0, 7 - Math.abs(x - 47) * 0.4) - Math.max(0, 6 - Math.abs(x - 83) * 0.35); return y > h && y < 31 ? mix(0x7e8a98, 0xc0b4a8, clamp((y - h) / 10)) : null; });
  p.rect(4, 31, 88, 21, (x, y) => mix(ramp([0xe2c49c, 0x96a4a4, 0x5f7680], (y - 31) / 20), 0xfff0cc, (Math.sin(y * 2.4 + Math.sin(x * 0.4)) > 0.6 && Math.abs(x - 62) < 5 + (y - 31) * 0.5) ? 0.55 : 0));
  p.rect(4, 29, 88, 3, (x) => rgb(r() < 0.5 ? 0x5f6a54 : 0x6f7658)); for (let x = 4; x < 26; x += 2) { const h = r.int(5, 12); for (let k = 0; k < h; k++) p.rect(Math.max(4, x - (k * 0.18)), 31 - h + k, 1 + k * 0.36, 1, k % 3 ? 0x46553f : 0x586848); }
  p.poly([[58, 52], [63, 41], [66, 41], [71, 52]], 0x8a6c50); for (let y = 42; y < 52; y += 2) p.rect(62 - (y - 41) * 0.4, y, 5 + (y - 41) * 0.8, 1, 0x5e4634, 0.7); // a jetty
  p.frame(4, 6, 88, 46, 0x9c8c70, 0.8);
  // grid
  p.rect(4, 55, 88, 9, 0x9a5448); const t = 'SEPTEMBER 1995'; p.text(20, 57, t, 0xf4e8d0);
  'SMTWTFS'.split('').forEach((c, i) => p.text(9 + i * 12.5, 67, c, i ? 0x7d705c : 0xa85a4c));
  const X = (c) => 4 + Math.round(c * 12.6), Y = (w) => 74 + w * 10, ink = 0x5a5044;
  for (let i = 0; i <= 7; i++) p.rect(Math.min(91, X(i)), 74, 1, 50, 0xb4a58a, 0.8); for (let i = 0; i <= 5; i++) p.rect(4, Y(i), 88, 1, 0xb4a58a, 0.8);
  for (let d = 1; d <= CALENDAR.days; d++) {
    const k = CALENDAR.first + d - 1, x = X(k % 7), y = Y(Math.floor(k / 7)), s = String(d);
    const j = () => r.int(-1, 1);
    if (d <= CALENDAR.last) { p.line(x + 2 + j(), y + 1, x + 11 + j(), y + 9, 0x7088b8, 0.9); p.line(x + 11 + j(), y + 1 + (j() > 0 ? 1 : 0), x + 2 + j(), y + 9, 0x7088b8, 0.9); }
    p.text(x + (s.length > 1 ? 3 : 5), y + 3, s, k % 7 ? ink : 0xa85a4c);
  }
  p.each((c, x, y) => add(c, n(x / 96, y / 128) * 4 + (r() - 0.5) * 3, 1, 0.98, 0.85));
  for (let x = 6; x < 92; x += 4) p.rect(x, 1, 2, 3, 0x6d675c).rect(x, 0, 2, 1, 0xb8b2a4); // wire
  p.rect(47, 4, 2, 2, 0x4a3a2c); p.poly([[96, 119], [96, 128], [86, 128]], 0xb9aa8a); p.line(86, 127, 95, 118, 0x8c7c60, 0.8); // corner curling
  return p.out({ colors: 32, dither: 0.4, keep: [0x7088b8] });
}

export function clock_face() {
  // No hands painted: they are geometry.
  const r = rng('clock'), p = new Px(64, 64, 0x5a3b28), n = noise(r, 4);
  p.ellipse(32, 32, 31, 31, 0x7d5638).ellipse(32, 32, 29, 29, 0x3c271b).ellipse(32, 32, 28, 28, 0xe6dbbf);
  p.each((c, x, y) => { const q = Math.hypot(x - 31.5, y - 31.5); if (q < 28) add(c, n(x / 64, y / 64) * 5 - smooth(20, 28, q) * 16 - (x + y - 64) * 0.12, 1, 1, 0.9); });
  for (let k = 0; k < 60; k++) { const a = (k / 60) * Math.PI * 2, R = 26, big = k % 5 === 0; p.px(31.5 + Math.sin(a) * R, 31.5 - Math.cos(a) * R, big ? 0x3a2c22 : 0x9c8d74); if (big) p.px(31.5 + Math.sin(a) * (R - 1), 31.5 - Math.cos(a) * (R - 1), 0x3a2c22); }
  for (let k = 1; k <= 12; k++) { const a = (k / 12) * Math.PI * 2, s = String(k), w = s.length * 4 - 1; p.text(Math.round(32 + Math.sin(a) * 20.5 - w / 2), Math.round(32 - Math.cos(a) * 20.5 - 2.5), s, 0x3a2c22); }
  p.rect(26, 40, 12, 1, 0xa89878, 0.7).rect(28, 42, 8, 1, 0xa89878, 0.5); p.rect(31, 31, 2, 2, 0x3a2c22); // maker's name, worn off
  return p.out({ colors: 16, dither: 0.4 });
}

export function book_spines() {
  const r = rng('books'), p = new Px(128, 48, 0x2a1d16);
  const cloth = [0x7c4038, 0x4e5e52, 0x3f4c68, 0x9a7c48, 0x6a4a5a, 0x8c8470, 0x5c4030, 0xa3654a, 0x71807c, 0xb5a27c, 0x39302c];
  let x = 1;
  while (x < 126) {
    if (r() < 0.05 && x < 110) { // a leaner
      const c = r.pick(cloth), h = 36; p.poly([[x + 6, 48 - h], [x + 11, 48 - h + 2], [x + 6, 48], [x, 48]], c); p.line(x + 7, 50 - h, x + 1, 47, scale(c, 1.25)); x += 12; continue;
    }
    if (r() < 0.12 && x < 112) { // tapes
      for (let k = 0; k < r.int(2, 3) && x < 122; k++, x += 5) { p.rect(x, 16, 4, 32, 0x231f1e).rect(x, 16, 4, 1, 0x4a4442).rect(x + 1, 20, 2, 22, 0xd8ceb6).rect(x + 1, 23, 1, r.int(6, 14), 0x5a6a94, 0.8); } continue;
    }
    const w = Math.min(r.int(3, 9), 127 - x), h = r.int(27, 43), y = 48 - h, c = scale(r.pick(cloth), r.range(0.88, 1.12)), band = r.pick([0xd9c28a, 0xe0d6c0, 0x2e241c]);
    p.rect(x, y, w, h, c).rect(x, y, 1, h, scale(c, 1.22)).rect(x + w - 1, y, 1, h, scale(c, 0.65)).rect(x, y, w, 1, scale(c, 1.35));
    if (w > 4) {
      const k = r.int(0, 3);
      if (k !== 1) p.rect(x, y + 4, w, 1, band, 0.85).rect(x, y + 6, w, 1, band, 0.6).rect(x, 42, w, 1, band, 0.8);
      if (k === 1) p.rect(x + 1, y + 6, w - 2, 9, band, 0.9);
      const m = x + (w >> 1); for (let j = y + 9; j < y + 9 + h * 0.42; j++) if (r() < 0.75) p.rect(m - (r() < 0.5 ? 1 : 0), j, r() < 0.5 ? 2 : 1, 1, k === 1 && j < y + 15 ? scale(c, 0.8) : band, 0.8); // titles, sideways
    } else p.rect(x + 1, y + 7, Math.max(1, w - 2), h * 0.4, band, 0.55);
    x += w + (r() < 0.12 ? 1 : 0);
  }
  p.rect(0, 0, 128, 48, (X, Y) => (Y < 14 ? rgb(0x120b08) : null), 0.3).rect(0, 47, 128, 1, 0x1a110c, 0.8);
  return p.out({ colors: 28, dither: 0.3 });
}

/** Sheet of paper with a soft shadow line at its edges. */
function paper(w, h, base, r, wear = 1) {
  const p = new Px(w, h, base), n = noise(r, 3, 4);
  p.each((c, x, y) => add(c, n(x / w, y / h) * 6 * wear + (r() - 0.5) * 4, 1, 0.97, 0.8));
  p.rect(0, 0, w, 1, 0xffffff, 0.35).rect(0, h - 1, w, 1, 0x6b5a40, 0.4).rect(w - 1, 0, 1, h, 0x6b5a40, 0.35);
  return p;
}
function writing(p, r, x0, x1, y0, y1, step, ink, { ragged = 0.35, a = 0.9 } = {}) {
  for (let y = y0; y <= y1; y += step) { const end = x1 - r() * ragged * (x1 - x0); for (let x = x0 + (r() < 0.3 ? 1 : 0); x < end - 3;) x = p.scrawl(r, x, y + (r() < 0.2 ? 1 : 0), r.int(3, 10), ink, a) + 2; }
}
export function note_a() { // yellow legal pad
  const r = rng('note_a'), p = paper(64, 80, 0xe5d58e, r); p.rect(0, 0, 64, 7, 0x8a4a40).rect(0, 7, 64, 1, 0x6a3830); for (let i = 0; i < 26; i++) p.rect(i * 2.5, 7 + (i % 3 === 0 ? 1 : 0), 1, 1, 0xe5d58e);
  for (let y = 16; y < 80; y += 7) p.rect(0, y, 64, 1, 0x9db0b4, 0.6); p.rect(10, 8, 1, 72, 0xc77a6c, 0.7);
  writing(p, r, 13, 60, 15, 52, 7, 0x36406c); writing(p, r, 34, 58, 64, 64, 7, 0x36406c, { ragged: 0.1 });
  p.rect(0, 40, 64, 1, 0xb09a58, 0.55).rect(0, 41, 64, 1, 0xf6eab4, 0.55); return p.out({ colors: 20, dither: 0.4 });
}
export function note_b() { // torn out of a ring binder, folded in four
  const r = rng('note_b'), p = paper(64, 80, 0xe4ddcb, r);
  for (let y = 12; y < 80; y += 6) p.rect(0, y, 64, 1, 0xa8b8c4, 0.6); for (const y of [12, 40, 68]) p.ellipse(4.5, y, 1.8, 1.8, 0x5c4c3c);
  writing(p, r, 9, 60, 17, 29, 6, 0x4c4640, { ragged: 0.5 }); p.path([[10, 34], [36, 36], [18, 35], [44, 35], [28, 37], [40, 36]], 0x4c4640, 0.9); // thought better of it
  writing(p, r, 9, 46, 47, 47, 6, 0x4c4640, { ragged: 0.1 });
  p.rect(31, 0, 1, 80, 0xb8ab94, 0.6).rect(32, 0, 1, 80, 0xf8f3e6, 0.6).rect(0, 39, 64, 1, 0xb8ab94, 0.6).rect(0, 40, 64, 1, 0xf8f3e6, 0.6);
  for (let x = 0; x < 64; x++) { const h = r.int(0, 2); p.rect(x, 80 - h, 1, h, 0xb8ab94); } return p.out({ colors: 16, dither: 0.4 });
}
export function note_c() { // the back of an envelope: tap, fridge door, hall light, fan, say goodnight. All ticked but the last.
  const r = rng('note_c'), p = paper(80, 56, 0xd8c6a2, r);
  p.line(0, 0, 40, 22, 0xb8a47e, 0.8).line(79, 0, 40, 22, 0xb8a47e, 0.8).line(0, 1, 40, 23, 0xe8dabb, 0.6).line(79, 1, 40, 23, 0xe8dabb, 0.6);
  p.ellipse(67, 42, 9, 8, 0xa88a60, 0.3).ellipse(67, 42, 7.6, 6.6, 0xd8c6a2, 0.85); // a cup stood here
  ['tap', 'fridge door', 'hall light', 'fan', 'say goodnight'].forEach((t, i) => {
    const y = 4 + i * 10; p.hand(r, 15 + (i % 2), y, t, 0x3a3444);
    if (i < 4) { const x = 5 + r.int(0, 1); p.line(x, y + 4, x + 2, y + 6, 0x8a3e38).line(x + 2, y + 6, x + 6, y, 0x8a3e38); }
  });
  return p.out({ colors: 16, dither: 0.4, keep: [0x8a3e38] });
}

/** Wax crayon: broken coverage, never quite inside the line. */
function crayon(p, r, x0, y0, x1, y1, w, c) {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) * 1.5));
  for (let i = 0; i <= n; i++) for (let k = 0; k < w; k++) if (r() < 0.8) p.px(x0 + ((x1 - x0) * i) / n + k - w / 2 + r.range(-0.4, 0.4), y0 + ((y1 - y0) * i) / n + r.range(-0.5, 0.5), c, r.range(0.55, 0.95));
}
export function drawing() {
  const r = rng('drawing'), p = paper(96, 72, 0xe9e2d0, r), L = (pts, w, c) => { for (let i = 0; i + 1 < pts.length; i++) crayon(p, r, ...pts[i], ...pts[i + 1], w, c); };
  for (let i = 0; i < 15; i++) L([[2 + i * 6.3, 2], [6 + i * 6.3, 8 + r() * 3]], 2, 0x7fa0c4);
  for (let i = 0; i < 24; i++) L([[1 + i * 4, 70], [3 + i * 4, 61 + r() * 3]], 2, 0x6f9a54);
  for (let y = 33; y < 60; y += 2) L([[17, y], [49, y + 1]], 1, 0xd0a45c); // the house, coloured in
  L([[15, 32], [15, 61], [51, 61], [51, 32], [15, 32]], 2, 0x6a4632); L([[11, 33], [33, 13], [55, 33]], 3, 0xa84c40); for (let i = 0; i < 9; i++) L([[33 - i * 2.2, 17 + i * 1.9], [33 + i * 2.2, 17 + i * 1.9]], 1, 0xc0685a);
  L([[29, 61], [29, 47], [37, 47], [37, 61]], 2, 0x5a4a86); p.rect(35, 54, 1, 1, 0xe4b440);
  for (const [x, y] of [[19, 36], [41, 36], [19, 49], [41, 49]]) { p.rect(x, y, 7, 6, 0xf0dc84); L([[x, y], [x + 6, y], [x + 6, y + 6], [x, y + 6], [x, y]], 1, 0x3f5c88); L([[x + 3, y], [x + 3, y + 6]], 1, 0x3f5c88); } // four windows, all lit
  for (let a = 0; a < 6.3; a += 0.5) L([[86 + Math.cos(a) * 5, 13 + Math.sin(a) * 5], [86 + Math.cos(a) * 9, 13 + Math.sin(a) * 9]], 1, 0xe4b440); p.ellipse(86, 13, 4.6, 4.6, 0xe9c04c, 0.85);
  // and one person, too big for the door
  const x = 70; p.ellipse(x, 27, 5.4, 5.6, 0xe6c0a0, 0.85); L([[x - 6, 25], [x - 4, 21], [x, 20], [x + 4, 21], [x + 6, 25]], 3, 0x5e4030);
  for (let i = 0; i < 9; i++) L([[x - 5 - i * 0.2, 35 + i * 1.9], [x + 5 + i * 0.2, 34.5 + i * 1.9]], 2, 0xb0524c); // jumper, scribbled in
  L([[x - 5, 37], [x - 11, 45]], 2, 0xb0524c); L([[x + 5, 37], [x + 12, 43]], 2, 0xb0524c); p.ellipse(x - 12, 46.5, 1.8, 1.8, 0xe6c0a0); p.ellipse(x + 13, 44.5, 1.8, 1.8, 0xe6c0a0);
  for (const s of [-3, 3]) { L([[x + s, 53], [x + s * 1.2, 66]], 4, 0x4c6484); L([[x + s * 1.2 - 1, 67], [x + s * 1.2 + 3, 67]], 2, 0x4a3a34); }
  p.rect(48, 0, 1, 72, 0xc4b89e, 0.6).rect(49, 0, 1, 72, 0xf8f3e6, 0.5); return p.out({ colors: 28, dither: 0.35 });
}
export function fridge_notes() {
  // the fridge door itself, papered over; the ground matches metal_fridge
  const r = rng('fnotes'), p = new Px(128, 128, FRIDGE), n = noise(r, 4), m = noise(r, 64); p.each((c, x, y) => add(c, n(x / 128, y / 128) * 3 + m(x / 128, y / 128) * 4, 1, 1, 0.85));
  const slip = (x, y, w, h, c, { ink = 0x4a4a5c, step = 6, mag = 0xa8504a, lines = true, tilt = 0 } = {}) => {
    const q = new Px(w, h, c); q.rect(0, 0, w, 1, 0xffffff, 0.4).rect(0, h - 1, w, 1, 0x000000, 0.18); if (lines) writing(q, r, 3, w - 2, 9, h - 4, step, ink, { ragged: 0.45, a: 0.7 });
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.rect(x + i - Math.round((j - h / 2) * tilt) + 1, y + j + Math.round((i - w / 2) * tilt) + 1, 1, 1, 0x3c3428, 0.22);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; p.rect(x + i - Math.round((j - h / 2) * tilt), y + j + Math.round((i - w / 2) * tilt), 1, 1, [q.d[k], q.d[k + 1], q.d[k + 2]]); }
    p.ellipse(x + w / 2, y + 2, 2.4, 2.4, scale(mag, 0.7)).ellipse(x + w / 2 - 0.4, y + 1.6, 1.8, 1.8, mag).px(x + w / 2 - 1, y + 1, 0xfff0e0, 0.8);
  };
  slip(8, 10, 30, 30, 0xe4dcc8, { tilt: 0.05 }); slip(44, 6, 26, 26, 0xe5d27c, { tilt: -0.07, mag: 0x4c7a8c }); slip(78, 12, 40, 28, 0xdfe0d4, { mag: 0x6a8a54 });
  slip(48, 38, 24, 24, 0xd9a8a0, { tilt: 0.08, mag: 0xd9b04c }); slip(12, 56, 26, 26, 0xe5d27c, { tilt: 0.06, mag: 0x6a8a54 }); slip(80, 46, 30, 44, 0xe8e0cc, { tilt: -0.04, step: 6, mag: 0xa8504a });
  slip(44, 68, 28, 34, 0xc9d4d4, { tilt: -0.05, mag: 0xd9b04c }); slip(10, 88, 32, 28, 0xe4dcc8, { tilt: -0.08, mag: 0x4c7a8c }); slip(82, 96, 24, 24, 0xe5d27c, { tilt: 0.07 }); slip(56, 108, 20, 14, 0xe8e0cc, { step: 4, mag: 0x6a8a54 });
  slip(66, 26, 20, 20, 0xe5d27c, { tilt: 0.1, mag: 0x8a6a9c });
  slip(20, 40, 44, 34, 0xefe8d6, { lines: false, mag: 0xa8504a }); ['back late.', "don't", 'wait up.'].forEach((t, i) => p.hand(r, 24, 46 + i * 9, t, 0x35354e, 0.95)); // the only one you can read
  for (const [x, y, w, h] of [[112, 100, 7, 1], [112, 100, 1, 5], [118, 122, 5, 1]]) p.rect(x, y, w, h, 0xbab096, 0.8); // tape that held something once
  return p.out({ colors: 28, dither: 0.35 });
}

// ---------------------------------------------------------------- cut-outs

const clear = (w, h, c, o) => new Px(w, h, c, { alpha: 0, ...o });
export function plant_leaf() {
  // stem at the bottom centre
  const r = rng('leaf'), p = clear(32, 64, 0x4c6444);
  for (let y = 2; y < 56; y++) { const t = (y - 2) / 54, w = Math.sin(Math.min(1, t * 1.06) ** 0.72 * Math.PI) ** 0.8 * 13.4, m = 15.5 + Math.sin(t * 2.2) * 1.2;
    for (let x = Math.ceil(m - w); x <= m + w; x++) { const s = (x - m) / Math.max(w, 1), vein = ((y + Math.abs(x - m) * 0.75) % 8) < 1; let c = ramp([0x35502f, 0x4c6a40, 0x66834f, 0x86995f], clamp(0.55 - s * 0.4 + (1 - t) * 0.12 + (r() - 0.5) * 0.12)); if (vein) c = mix(c, 0x9cae74, 0.45); if (Math.abs(s) > 0.86) c = mix(c, r() < 0.2 ? 0x9a7a48 : 0x3c5432, 0.6); p.rect(x, y, 1, 1, c); }
    p.rect(Math.round(m), y, 1, 1, 0xa9b780); }
  p.rect(15, 54, 2, 10, 0x6d7d4c).rect(15, 54, 1, 10, 0x8a9a62); for (let i = 0; i < 5; i++) p.px(14 + r.int(-3, 4), 2 + i, 0x9a7a48, 0.9);
  return p.out({ colors: 14, dither: 0.4 });
}
export function stars() {
  // glow-in-the-dark plastic, stuck up by someone standing on a bed. Not a real constellation; almost one.
  const r = rng('stars'), p = clear(128, 128, 0xc6e08c), G = 0xc8e48e, E = 0x8fae6a, B = 0xeaf8b8;
  const BIG = ['....o....', '....o....', '...oBo...', 'oooBBBooo', '.ooBBBoo.', '..ooBoo..', '..ooooo..', '.ooo.ooo.', '.o.....o.'], MID = ['...o...', '...o...', 'oooBooo', '.ooBoo.', '..ooo..', '.oo.oo.', '.o...o.'], SM = ['.o.', 'oBo', '.o.'];
  const key = { o: rgb(G), B: rgb(B) };
  const put = (rows, x, y) => { p.stamp(x + 1, y + 1, rows, { o: rgb(E), B: rgb(E) }); p.stamp(x, y, rows, key); };
  [[60, 22], [74, 30], [86, 27], [99, 38], [97, 54], [113, 60], [111, 44]].forEach(([x, y], i) => put(i % 3 ? MID : BIG, x, y)); // a ladle, more or less
  for (let i = 0; i < 22; i++) { const x = r.int(4, 118), y = r.int(4, 118); if (y > 18 && y < 66 && x > 54) continue; put(r() < 0.4 ? MID : SM, x, y); }
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (x * x + y * y <= 81 && (x - 4) ** 2 + (y + 2) ** 2 > 62) p.rect(28 + x, 34 + y, 1, 1, x + y < -8 ? B : G); // moon
  p.frame(84, 96, 5, 5, E, 0.4); // where one fell off
  return p.out({ palette: [G, E, B, 0x74905a].map(rgb), dither: 0 });
}
export function dust() {
  const p = clear(16, 16, 0xfff0d0); p.each((c, x, y) => { c[3] = clamp(1 - Math.hypot(x - 7.5, y - 7.5) / 7.5) ** 1.3; }); return p.out({ palette: [rgb(0xfff0d0)], dither: 0, alphaLevels: 6 });
}
export function height_marks() {
  // pencil on the door frame, base at the floor. One a year. The marks go up. The dates go down.
  const r = rng('marks'), p = clear(32, 128, 0x5c5248);
  const mark = (y, s, c, w) => { p.rect(6, y, w, 1, c, 1); p.px(6 + w, y + (r() < 0.5 ? 1 : 0), c); p.px(5, y, c); p.text(11, y - 7, s, c); };
  mark(104, '95', 0x5e5246, 18); mark(90, '94', 0x5e5246, 16); mark(77, '93', 0x4a4038, 20); mark(66, '92', 0x4a4038, 17); mark(55, '91', 0x3c4470, 19); mark(45, '90', 0x4a4038, 18); mark(36, '89', 0x4a4038, 20); mark(27, '88', 0x74382f, 21);
  return p.out({ colors: 8, dither: 0 });
}
export function carpet_dents() {
  // plan of the room that was, seen from above: couch along the top, television along the bottom, 4.2 m across
  const r = rng('dents'), W = 128, p = clear(W, W, 0x7d6c54), m = W / 4.2, D = 0x92805f, L = 0xc4b192, n = noise(r, 9);
  const alpha = new Float32Array(W * W), put = (x, y, c, a) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= W) return; const i = y * W + x; if (alpha[i]) return; alpha[i] = 1; p.d.set([...(typeof c === 'number' ? rgb(c) : c), a], i * 4); };
  const dent = (x, y, w) => { for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) if (w < 4 || (i % (w - 1)) + (j % (w - 1))) put(x - w / 2 + i, y - w / 2 + j, i < 1 || j < 1 || (i < 2 && j < 2) ? 0x7b6a50 : D, 1); for (let i = 0; i <= w; i++) { put(x - w / 2 + i, y + w / 2, L, 1); put(x + w / 2, y - w / 2 + i, L, 1); } };
  const legs = (cx, cy, w, d, k) => { for (const a of [-1, 1]) for (const b of [-1, 1]) dent(64 + (cx + (a * w) / 2) * m, 64 + (cy + (b * d) / 2) * m, k); };
  legs(0, -1.45, 1.9, 0.7, 4); legs(0, 0.05, 0.85, 0.36, 3); legs(0, 1.65, 0.9, 0.42, 4); legs(-1.4, -1.6, 0.36, 0.36, 2);
  for (const s of [-0.45, 0.45]) for (let i = 0; i < 40; i++) { const a = r() * 6.28, q = Math.sqrt(r()); put(64 + (s + Math.cos(a) * q * 0.2) * m, 64 + (-0.62 + Math.sin(a) * q * 0.12) * m, 0x94825f, 1); } // feet, in front of the couch, two places
  // where the rug kept the light off: the pile a shade deeper, its edge worn unevenly
  const x0 = 64 - 1.3 * m, x1 = 64 + 1.3 * m, y0 = 64 - 0.9 * m, y1 = 64 + 0.9 * m;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (x >= x0 && x < x1 && y >= y0 && y < y1) { const e = Math.min(x - x0, y - y0, x1 - x, y1 - y); if (e >= 1 || r() < 0.6) put(x, y, scale(0xa7957a, 1 + n(x / W, y / W) * 0.025 + (r() - 0.5) * 0.05 - (e < 2 ? 0.05 : 0)), 1); }
  return p.out({ colors: 8, dither: 0 });
}

export function rug() {
  // the whole rug on one quad: faded machine-made Persian
  const r = rng('rug'), w = 96, h = 64, p = new Px(w, h, 0x7a3f38), B = 0x3f4a5c, C = 0xc7ae84, D = 0x5c302c;
  p.rect(0, 0, 2, h, C).rect(w - 2, 0, 2, h, C); for (let y = 0; y < h; y += 2) p.rect(0, y, 2, 1, 0x8f7a58).rect(w - 2, y, 2, 1, 0x8f7a58); // fringe
  p.frame(2, 0, w - 4, h, D).frame(4, 2, w - 8, h - 4, C, 0.8).rect(5, 3, w - 10, h - 6, B).frame(12, 10, w - 24, h - 20, C, 0.8).rect(13, 11, w - 26, h - 22, 0x7a3f38);
  const dot = (x, y) => { p.rect(x - 1, y, 3, 1, 0xa86050).rect(x, y - 1, 1, 3, 0xa86050).px(x, y, C); };
  for (let x = 9; x < w - 6; x += 8) { dot(x, 6); dot(x, h - 7); p.px(x + 4, 6, 0x7f8a78).px(x + 4, h - 7, 0x7f8a78); } for (let y = 14; y < h - 8; y += 8) { dot(8, y); dot(w - 9, y); }
  p.rect(13, 11, w - 26, h - 22, (x, y) => { // medallion and corners
    const u = Math.abs(x - 47.5), v = Math.abs(y - 31.5), q = u / 27 + v / 18, s = Math.floor(q * 11), k = Math.floor(u / 34.5 * 10 + v / 20.5 * 10);
    if (q < 1) return rgb([C, 0xa86050, B, B, C, D, 0x7f8a78, D, 0x6a4a40, C, B][s]); if (k > 15) return rgb(k === 16 ? C : B); return (x * 3 + y * 5) % 11 < 1 ? rgb(0xa87a5c) : null; });
  const n = noise(r, 6, 4), wear = noise(r, 3, 3); p.each((c, x, y) => { const t = clamp(0.22 + wear(x / w, y / h) * 0.14 + smooth(26, 0, Math.hypot(x - 48, (y - 48) * 1.2)) * 0.18); const k = mix([c[0], c[1], c[2]], 0xa8927a, t); [c[0], c[1], c[2]] = k; add(c, n(x / w, y / h) * 4 + ((y % 2) ? 3 : -3) + (r() - 0.5) * 6); });
  return p.out({ colors: 20, dither: 0.35 });
}
