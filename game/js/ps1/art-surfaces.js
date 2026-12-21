// Tiling surfaces: wallpaper, carpet, lino, wood, cloth, metal. Each painter returns { width, height, data }.
// Rule of thumb here: big surfaces stay within a narrow value range, or they boil when nearest-sampled at 240 lines.
import { Px, rng, noise, mix, ramp, rgb, scale, smooth, clamp, lerp } from './paint.js';

const TAU = Math.PI * 2;
const add = (c, v, kr = 1, kg = 1, kb = 1) => { c[0] += v * kr; c[1] += v * kg; c[2] += v * kb; };

/** Slow blotches of age: shifts toward tobacco yellow where the noise is high. */
function age(p, r, amount = 1) {
  const n = noise(r, 3), m = noise(r, 7);
  return p.each((c, x, y) => { const v = (n(x / p.w, y / p.h) * 0.6 + m(x / p.w, y / p.h) * 0.4) * 7 * amount; c[0] += v * 0.6; c[1] += v * 0.35; c[2] -= Math.abs(v) * 0.5; });
}
/** Paper / cloth tooth: one or two levels of fixed-pattern noise. */
const tooth = (p, r, k) => p.each((c) => add(c, (r() - 0.5) * 2 * k));

// ---------------------------------------------------------------- wallpaper

// Right half of a damask medallion; column 0 is the axis. '#' body, '+' lit, '-' shaded.
const DAMASK = [
  '#',
  '##',
  '+#',
  '+-#',
  '+-##......#',
  '#+-#....###',
  '.#+#...##-##',
  '..##..##.-##',
  '#..#..#..-#',
  '##.##.##.##..#',
  '###.#..###..##',
  '+##.##....###',
  '+-##.##.###-#',
  '+-+#..###--##',
  '+-+##...###',
  '+-+-#+##....##',
  '+-+##.-###.##+',
  '+-+#...-####-',
  '+-##.##..--##',
  '+##.##+#...-#',
  '##..#-.##.##',
  '#..##..+###',
  '..##..##--',
  '.##..##',
  '##..##+#',
  '#..##-.#',
  '..###..#',
  '.##-#.##',
  '.#..###',
  '.##',
  '..#',
];

let hallPalette = null;
function hallPaper(odd) {
  const r = rng('hall'), p = new Px(64, 64, 0xcdb88a, { wrap: true });
  // broad tone-on-tone stripe under the damask, soft edges
  p.each((c, x) => add(c, Math.cos(((x - 15.5) / 32) * TAU) * -5, 1, 1, 0.8));
  const key = { '#': rgb(0xb79c69), '+': rgb(0xdac89c), '-': rgb(0xa48a5b) };
  for (let col = 0; col < 2; col++) for (let row = 0; row < 2; row++) {
    const cx = 15 + col * 32, y0 = row * 32 + col * 16, turned = odd && col === 1 && row === 0; // the one you only half notice
    p.stamp(cx, y0, DAMASK, key, { a: 0.8, flipY: turned });
    p.stamp(cx + 1 - 14, y0, DAMASK.map((s) => s.padEnd(14, '.')), key, { a: 0.8, flipX: true, flipY: turned });
  }
  tooth(p, r, 2.2); age(p, r);
  // paper seam
  p.rect(63, 0, 1, 64, 0xa8905f, 0.22); p.rect(0, 0, 1, 64, 0xe0d0a8, 0.22);
  return p;
}
export function wallpaper_hall() { const o = hallPaper(false).out({ colors: 14, dither: 0.7 }); hallPalette = o.palette; return o; }
export function wallpaper_hall_b() { if (!hallPalette) wallpaper_hall(); return hallPaper(true).out({ palette: hallPalette, dither: 0.7 }); }

const SPRIG = [
  '....rr.....',
  '...rRRr....',
  '...rRPRr...',
  '....rRr.g..',
  '.g...s.gG..',
  '.Gg..sgG...',
  '..Gg.sg....',
  '...ggs..p..',
  '.....s.pPp.',
  '..p..s.gp..',
  '.pPpgsg....',
  '..pg.s.....',
  '.....sg....',
  '......s....',
];

export function wallpaper_living() {
  // Regency stripe in dusty rose and cream, hairlines either side, a sprig climbing every other cream band
  const r = rng('living'), p = new Px(64, 64, 0xdccbb0, { wrap: true });
  for (const x of [0, 32]) {
    p.rect(x, 0, 14, 64, 0xc3a38f); p.rect(x + 6, 0, 2, 64, 0xcbad99);
    p.rect(x - 2, 0, 1, 64, 0xb99a7c); p.rect(x + 15, 0, 1, 64, 0xb99a7c);
    for (let y = 0; y < 64; y += 2) { p.rect(x, y, 1, 1, 0xb58f82); p.rect(x + 13, y + 1, 1, 1, 0xb58f82); }
  }
  const key = { r: rgb(0xb98075), R: rgb(0xc99488), P: rgb(0xdcb0a0), g: rgb(0x98a183), G: rgb(0xaeb494), s: rgb(0x8d9474), p: rgb(0xb59aa6), P2: 0 };
  p.stamp(18, 4, SPRIG, key, { a: 0.85 }); p.stamp(18, 36, SPRIG, key, { a: 0.85, flipX: true });
  p.stamp(50, 20, SPRIG, key, { a: 0.85, flipX: true }); p.stamp(50, 52, SPRIG, key, { a: 0.85 });
  tooth(p, r, 2); age(p, r);
  return p.out({ colors: 18, dither: 0.6 });
}

const BUD = ['.rr..', 'rRPr.', 'rRRr.', '.rrg.', '..g.g', '.gg..'];
export function wallpaper_bed() {
  // powder blue, dotted trellis, one rosebud in each diamond: could be anybody's room
  const r = rng('bed'), p = new Px(64, 64, 0xb6c1c8, { wrap: true });
  for (let i = 0; i < 64; i++) for (const s of [1, -1]) for (const o of [0, 32]) {
    if (i % 2 === 0) p.rect(i, s * i + o, 1, 1, 0xd3d7d2, 0.9); else p.rect(i, s * i + o, 1, 1, 0xa7b3bc, 0.5);
  }
  for (const [x, y] of [[0, 0], [32, 0], [16, 16], [48, 16], [0, 32], [32, 32], [16, 48], [48, 48]]) { p.rect(x - 1, y, 3, 1, 0xdfe0d6); p.rect(x, y - 1, 1, 3, 0xdfe0d6); }
  const key = { r: rgb(0xb98d95), R: rgb(0xcfa5a6), P: rgb(0xe4c8bf), g: rgb(0x8fa394) };
  [[14, 0], [46, 0], [30, 16], [62, 16], [14, 32], [46, 32], [30, 48], [62, 48]].forEach(([x, y], i) => p.stamp(x, y - 3, BUD, key, { a: 0.9, flipX: i % 2 > 0 }));
  tooth(p, r, 2); age(p, r, 0.8);
  return p.out({ colors: 14, dither: 0.6 });
}

export function wallpaper_kitchen() {
  // cream with ticking lines and an ivy garland running up it
  const r = rng('kitchen'), p = new Px(64, 64, 0xe2d8b8, { wrap: true });
  for (let x = 0; x < 64; x += 8) p.rect(x + 3, 0, 1, 64, 0xcfc7a4, 0.8);
  for (const x of [0, 31]) { p.rect(x, 0, 1, 64, 0xa9b39a, 0.7); p.rect(x + 2, 0, 1, 64, 0xa9b39a, 0.35); }
  const leaf = ['.g.g.', 'gGgGg', 'gGGGg', '.gGd.', '..d..'], key = { g: rgb(0x8c9f76), G: rgb(0xa9b78d), d: rgb(0x74866a) };
  for (const [cx, ph] of [[16, 0], [48, Math.PI]]) for (let y = 0; y < 64; y++) {
    const x = cx + Math.round(Math.sin((y / 64) * TAU * 2 + ph) * 4);
    p.rect(x, y, 1, 1, 0x8a8a62);
    if (y % 8 === 2) p.stamp(x + 1, y - 3, leaf, key, { a: 0.95 });
    if (y % 8 === 6) p.stamp(x - 5, y - 3, leaf, key, { a: 0.95, flipX: true });
    if (y % 16 === 12) { p.rect(x + 3, y, 2, 2, 0xb8705a); p.rect(x + 3, y, 1, 1, 0xd29a7c); }
  }
  tooth(p, r, 2); age(p, r, 1.4); // years of frying
  return p.out({ colors: 16, dither: 0.6 });
}

export function tile_bath() {
  const r = rng('tilebath'), p = new Px(64, 64, 0xb4b0a0, { wrap: true });
  const flower = ['..pp....', '.pPPp...', '.pPPp.p.', '..pp.pPp', '..g...p.', '...g.g..', '.gg.g...', '...gg...', '...g....'], key = { p: rgb(0xb98f8c), P: rgb(0xd0aca2), g: rgb(0x7f9c88) };
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = i * 16, y = j * 16, k = 1 + (r() - 0.5) * 0.045, body = scale(0xbccdc0, k);
    p.rect(x, y, 15, 15, body);
    p.each((c, X, Y) => { if (X >= x + 1 && X < x + 14 && Y >= y + 1 && Y < y + 14) add(c, ((x + 7 - X) + (y + 7 - Y)) * 0.45); }); // glaze pools toward one corner
    p.rect(x, y, 15, 1, scale(body, 1.09)).rect(x, y, 1, 15, scale(body, 1.07)).rect(x, y + 14, 15, 1, scale(body, 0.9)).rect(x + 14, y, 1, 15, scale(body, 0.92));
    p.rect(x + 2, y + 2, 2, 1, 0xdfe9de, 0.55).rect(x + 2, y + 3, 1, 1, 0xdfe9de, 0.45);
    if (i === 1 && j === 2) p.stamp(x + 4, y + 3, flower, key, { a: 0.85 });
  }
  const n = noise(r, 9);
  p.each((c, x, y) => { if (x % 16 === 15 || y % 16 === 15) add(c, n(x / 64, y / 64) * 12, 1, 0.95, 0.7); }); // grout, not evenly clean
  return p.out({ colors: 16, dither: 0.5, keep: [0xb98f8c, 0xd0aca2] });
}

// ---------------------------------------------------------------- floors

/** Cut pile: soft two-pixel tufts, a slow mottling, and the nap laid in alternating vacuum passes. */
function carpet(seed, base, { streak = 5, pile = 7, bands = 2, tint = [1, 1, 1] } = {}) {
  const r = rng(seed), p = new Px(64, 64, base, { wrap: true });
  const clump = noise(r, 13), slow = noise(r, 4), edge = noise(r, 5, 10);
  p.each((c, x, y) => {
    const u = x / 64, v = y / 64;
    const pass = Math.sin((u + edge(u, v) * 0.035) * TAU * bands), nap = clamp(pass * 5, -1, 1) * streak; // brushed one way, then the other
    add(c, clump(u, v) * pile * 0.55 + slow(u, v) * 3 + nap + (r() - 0.5) * pile * 0.5, ...tint);
  });
  // tufts, in loose brick rows: a lit crown and the dark it leaves underneath
  for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 3) {
    const X = x + ((y >> 1) % 2) + (r() < 0.3 ? 1 : 0), k = r.range(0.4, 1.5) * pile / 255;
    p.rect(X, y, 2, 1, 0xffffff, k * 1.1).rect(X + (r() < 0.5 ? 0 : 1), y + 1, 2, 1, 0x000000, k * 1.2);
  }
  return p;
}
export const carpet_living = () => carpet('cl', 0xb29f84).out({ colors: 10, dither: 0.6 });
export const carpet_hall = () => carpet('ch', 0x9c8170, { streak: 4, bands: 1 }).out({ colors: 10, dither: 0.6 });
export const carpet_bed = () => carpet('cb', 0x8f93a0, { streak: 4, tint: [1, 0.95, 0.9] }).out({ colors: 10, dither: 0.6 });
export function stair_carpet() {
  const p = carpet('sc', 0x7f4a42, { streak: 0, pile: 6 });
  const fleur = ['...o...', '..oOo..', '..oOo..', 'oo.o.oo', 'o.ooo.o', '..oOo..', '...o...', '..ooo..'], key = { o: rgb(0xa8805a), O: rgb(0xbf9a6c) };
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) p.stamp(i * 16 + 4 + (j % 2) * 8, j * 16 + 4, fleur, key, { a: 0.6 });
  return p.out({ colors: 12, dither: 0.6 });
}

export function lino_kitchen() {
  // embossed vinyl pretending to be stone tile, with brown flecks and small clay-coloured insets
  const r = rng('lino'), p = new Px(64, 64, 0xc3ab85, { wrap: true }), n = noise(r, 6), m = noise(r, 20);
  p.each((c, x, y) => { const v = n(x / 64, y / 64) * 7 + m(x / 64, y / 64) * 5; add(c, v, 1, 0.95, 0.8); });
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) p.rect(i * 32 + 1, j * 32 + 1, 31, 31, scale(0xc3ab85, 1 + (r() - 0.5) * 0.12), 0.4);
  for (let i = 0; i < 190; i++) { const x = r.int(0, 63), y = r.int(0, 63), c = r.pick([0x8f7350, 0xa3875f, 0xa3875f, 0xdccaa6]); p.rect(x, y, r() < 0.4 ? 2 : 1, 1, c, 0.65); }
  for (const o of [0, 32]) { p.rect(o, 0, 1, 64, 0x99805c, 0.75).rect(o + 1, 0, 1, 64, 0xd6c29c, 0.5).rect(0, o, 64, 1, 0x99805c, 0.75).rect(0, o + 1, 64, 1, 0xd6c29c, 0.5); }
  for (const x of [0, 32]) for (const y of [0, 32]) for (let k = -4; k <= 4; k++) { const w = 4 - Math.abs(k); p.rect(x - w, y + k, w * 2 + 1, 1, k === -4 || k === 4 ? 0x7e6147 : 0xa27557); p.rect(x - w, y + k, 1, 1, 0x7e6147); p.rect(x + w, y + k, 1, 1, 0x7e6147); }
  return p.out({ colors: 16, dither: 0.5 });
}

export function tile_floor_bath() {
  // little octagons with slate dots
  const r = rng('floorbath'), p = new Px(64, 64, 0xa3a496, { wrap: true });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = i * 16, y = j * 16, body = scale(0xc9cabb, 1 + (r() - 0.5) * 0.06);
    p.poly([[x + 5, y + 1], [x + 12, y + 1], [x + 16, y + 5], [x + 16, y + 12], [x + 12, y + 16], [x + 5, y + 16], [x + 1, y + 12], [x + 1, y + 5]], body);
    p.rect(x + 5, y + 1, 7, 1, scale(body, 1.07)).rect(x + 5, y + 15, 7, 1, scale(body, 0.93));
    for (let k = -3; k <= 3; k++) { const w = 3 - Math.abs(k); p.rect(x - w, y + k, w * 2 + 1, 1, k < 0 ? 0x748488 : 0x66777c); }
  }
  const n = noise(r, 6); p.each((c, x, y) => add(c, n(x / 64, y / 64) * 5 + (r() - 0.5) * 4, 1, 0.98, 0.85));
  return p.out({ colors: 12, dither: 0.5 });
}

export function ceiling() {
  // popcorn: raised crumbs, each with a lit side and a shadow
  const r = rng('ceiling'), p = new Px(64, 64, 0xd3c8b2, { wrap: true }), n = noise(r, 4);
  p.each((c, x, y) => add(c, n(x / 64, y / 64) * 3, 1, 1, 0.8));
  for (let i = 0; i < 430; i++) {
    const x = r.int(0, 63), y = r.int(0, 63), big = r() < 0.35;
    p.rect(x, y + 1, big ? 2 : 1, 1, 0xb9ad95, 0.75);
    p.rect(x, y, big ? 2 : 1, 1, 0xe3dac6, 0.8);
    if (big) p.rect(x + 1, y, 1, 1, 0xeee6d4, 0.8);
  }
  return p.out({ colors: 8, dither: 0.4 });
}

// ---------------------------------------------------------------- wood, paint

/** Flat-sawn veneer, grain along x. `rings` whole grain lines per repeat keeps it seamless. */
function wood(seed, stops, { rings = 7, wander = 1.3, pores = 70, size = 64, contrast = 1 } = {}) {
  const r = rng(seed), p = new Px(size, size, 0, { wrap: true });
  const bend = noise(r, 2, 1), wob = noise(r, 4, 7), fine = noise(r, 5, size), hue = noise(r, 2, 5), heart = r();
  p.each((c, x, y) => {
    const u = x / size, v = y / size, a = v * rings + bend(u, 0) * wander * 0.4 + wob(u, v) * 0.2 + Math.cos((u - heart) * TAU) * wander * 0.42 * Math.exp(-(((v - 0.5) / 0.26) ** 2)); // the arches of a flat-sawn board
    const f = a - Math.floor(a), late = f ** 2.2 * (f > 0.93 ? (1 - f) / 0.07 : 1); // slow darkening through the season, then a sharp edge
    const t = clamp(0.62 - late * 0.55 * contrast + fine(u, v) * 0.16 + hue(u, v) * 0.14);
    const k = ramp(stops, t); c[0] = k[0]; c[1] = k[1]; c[2] = k[2];
  });
  for (let i = 0; i < pores; i++) p.rect(r.int(0, size), r.int(0, size), r.int(2, 6), 1, stops[0], 0.35);
  return p;
}
const DARK = [0x33211a, 0x4a3024, 0x5e3f2e, 0x74513a], OAK = [0x8a5f35, 0xa97a48, 0xc09158, 0xd1a86e];
export const wood_dark = () => wood('dark', DARK, { rings: 8, wander: 0.8, contrast: 0.7 }).out({ colors: 12, dither: 0.6 });
export const wood_light = () => wood('oak', OAK, { rings: 7, wander: 1.4, pores: 130, contrast: 0.75 }).out({ colors: 12, dither: 0.6 });

export function wood_panel() {
  // 1970s sheet panelling nobody took down: vertical grain, grooves at uneven spacing
  const src = wood('panel', [0x5c4029, 0x755236, 0x8b6543, 0x9d7750], { rings: 9, wander: 1.6 }), p = new Px(64, 64, 0, { wrap: true });
  const cuts = [0, 14, 32, 43, 64];
  p.each((c, x, y) => {
    const k = cuts.findIndex((v) => v > x) - 1, sx = (y + k * 23) % 64, sy = (x * 2 + k * 17) % 64, i = (sy * 64 + sx) * 4, t = [1, 0.93, 1.05, 0.97][k];
    c[0] = src.d[i] * t; c[1] = src.d[i + 1] * t; c[2] = src.d[i + 2] * t;
  });
  for (const x of cuts.slice(0, 4)) p.rect(x, 0, 1, 64, 0x33231a).rect(x + 1, 0, 1, 64, 0x4b3525, 0.7).rect(x - 1, 0, 1, 64, 0xb08a60, 0.4);
  return p.out({ colors: 14, dither: 0.6 });
}

export function baseboard() {
  // Works stretched over the board or as a one-metre tile (where only the bottom rows show).
  const r = rng('base'), p = new Px(64, 32, 0xd2c8b4, { wrap: true });
  const prof = [0x8e8472, 0xf0e8d6, 0xe6ddc9, 0xb7ab95, 0xe0d7c3, 0xd9cfba, 0xc2b7a1, 0xdcd3bf];
  prof.forEach((c, y) => p.rect(0, y, 64, 1, c));
  p.rect(0, 8, 64, 17, 0xd8cfbb).rect(0, 25, 64, 1, 0xc4baa5).rect(0, 26, 64, 1, 0xe8dfcc).rect(0, 27, 64, 3, 0xd4cab5).rect(0, 30, 64, 1, 0xbcb09a).rect(0, 31, 64, 1, 0x7d7161);
  const n = noise(r, 7, 3); p.each((c, x, y) => { if (y < 30) add(c, n(x / 64, y / 32) * 4 + (r() - 0.5) * 3); });
  for (let i = 0; i < 9; i++) p.rect(r.int(0, 60), r.int(18, 29), r.int(1, 5), 1, 0x9d917d, 0.5); // shoes, vacuum cleaner
  return p.out({ colors: 12, dither: 0.5 });
}

// ---------------------------------------------------------------- cloth

export function fabric_couch() {
  // woven plaid: brown, moss and a thin rust line. Everyone's basement had it.
  const r = rng('couch'), p = new Px(64, 64, 0x9c8163, { wrap: true });
  const band = (t) => { t = ((t % 32) + 32) % 32; return t < 9 ? 0x745844 : t < 11 ? 0xb79a73 : t < 20 ? 0x7f7a58 : t < 21 ? 0xa0583f : t < 24 ? 0xb39670 : t < 25 ? 0xa0583f : 0x9c8163; };
  p.each((c, x, y) => {
    const over = (x + y) % 4 < 2, a = rgb(band(x)), b = rgb(band(y + 4)), k = mix(a, b, over ? 0.72 : 0.28), s = over ? 1.03 : 0.95;
    c[0] = k[0] * s; c[1] = k[1] * s; c[2] = k[2] * s; add(c, (r() - 0.5) * 7);
  });
  return p.out({ colors: 20, dither: 0.35 });
}

export function fabric_blanket_a() {
  // patchwork: sixteen squares cut from old shirts
  const r = rng('quilt'), p = new Px(64, 64, 0xd8ccb8, { wrap: true });
  const cols = [[0x93a5b4, 0x7c90a2], [0xd9cdb6, 0xc2b196], [0xb58d88, 0xc9a69e], [0x9aa58a, 0x838f74], [0xc6b07f, 0xdac898], [0x8d86a0, 0xa49db4]];
  const order = [0, 1, 2, 3, 4, 5, 1, 0, 1, 3, 0, 4, 2, 1, 5, 1];
  order.forEach((k, n) => {
    const x = (n % 4) * 16, y = (n >> 2) * 16, [a, b] = cols[k], kind = (n * 7 + (n >> 2)) % 5;
    p.rect(x, y, 16, 16, (X, Y) => {
      const i = Math.floor(X - x), j = Math.floor(Y - y);
      const on = kind === 0 ? i % 4 < 2 : kind === 1 ? (i + j) % 5 === 0 && (i - j + 20) % 5 < 2 : kind === 2 ? (i % 4 === 1 && j % 4 === 1) : kind === 3 ? (i >> 1) % 2 === (j >> 1) % 2 : j % 5 === 0;
      return rgb(on ? b : a);
    });
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const e = Math.min(i, j, 15 - i, 15 - j); if (e < 3) p.rect(x + i, y + j, 1, 1, 0x4a4048, [0.32, 0.14, 0.05][e]); else if (i + j < 14) p.rect(x + i, y + j, 1, 1, 0xffffff, 0.06); } // puffed
  });
  for (let k = 0; k < 64; k += 16) for (let t = 1; t < 64; t += 3) { p.rect(t, k + 2, 1, 1, 0xefe6d6, 0.6).rect(k + 2, t, 1, 1, 0xefe6d6, 0.6); } // running stitch
  tooth(p, r, 3);
  return p.out({ colors: 24, dither: 0.4 });
}

export function fabric_blanket_b() {
  // heavy wool, oxblood and navy, a pale line, gone fuzzy
  const r = rng('wool'), p = new Px(64, 64, 0x7a4a45, { wrap: true }), fuzz = noise(r, 24), slow = noise(r, 3);
  const band = (t) => (t < 20 ? 0x7a4a45 : t < 22 ? 0xb8a482 : t < 32 ? 0x474c60 : t < 34 ? 0xb8a482 : t < 46 ? 0x7a4a45 : t < 52 ? 0x5e424a : 0x87564e);
  p.each((c, x, y) => {
    const k = mix(band(x), band(y), (x + y) % 2 ? 0.62 : 0.38), v = fuzz(x / 64, y / 64) * 7 + slow(x / 64, y / 64) * 5 + (r() - 0.5) * 8;
    c[0] = k[0] + v; c[1] = k[1] + v; c[2] = k[2] + v;
  });
  return p.out({ colors: 18, dither: 0.4 });
}

export function sheet() {
  const r = rng('sheet'), p = new Px(64, 64, 0xd7d2c6, { wrap: true }), a = noise(r, 3, 5), b = noise(r, 6, 4);
  for (let x = 0; x < 64; x += 8) p.rect(x, 0, 1, 64, 0xb6bfc6, 0.7).rect(x + 2, 0, 1, 64, 0xc4b6b2, 0.45); // washed-out stripe
  const fold = (u, v, k) => { const t = ((u + v * k + a(u, v) * 0.12) * 3 % 1 + 1) % 1; return (t < 0.08 ? t / 0.08 : 1 - (t - 0.08) / 0.92) ** 2; }; // sharp on one side, slack on the other
  p.each((c, x, y) => { const u = x / 64, v = y / 64; add(c, fold(u, v, 1) * 9 * clamp(0.5 + b(u, v)) - fold(v, u, -1) * 9 * clamp(0.5 - b(u, v)) + a(v, u) * 4, 1, 1, 0.94); });
  return p.out({ colors: 10, dither: 0.7 });
}

export function pillow() {
  // one pillowcase seen whole; still wraps
  const r = rng('pillow'), p = new Px(64, 64, 0xdcd6c8, { wrap: true }), n = noise(r, 4);
  for (let x = 2; x < 64; x += 6) p.rect(x, 0, 1, 64, 0xb9c0c6, 0.65);
  p.each((c, x, y) => { const u = (x - 31.5) / 32, v = (y - 31.5) / 32, e = Math.max(Math.abs(u), Math.abs(v)); add(c, 6 - smooth(0.55, 1, e) * 34 + n(x / 64, y / 64) * 6, 1, 1, 0.92); });
  p.glow(32, 35, 18, 13, 0xa59c90, 0.3, 1).glow(30, 31, 10, 6, 0xa59c90, 0.18, 1); // where a head was
  return p.out({ colors: 10, dither: 0.7 });
}

export function towel() { // undyed, because props tint it
  const r = rng('towel'), p = new Px(32, 32, 0xd4ccbc, { wrap: true });
  p.each((c, x, y) => add(c, ((x + (y % 2)) % 2 ? 5 : -5) + (r() - 0.5) * 9)); // loops
  for (const [y, h, c] of [[20, 1, 0xa89d8c], [21, 4, 0xe6dfd0], [25, 1, 0xa89d8c]]) p.rect(0, y, 32, h, c);
  for (let x = 0; x < 32; x += 4) p.rect(x, 22, 2, 1, 0xbcb09c).rect(x + 1, 23, 2, 1, 0xbcb09c);
  return p.out({ colors: 10, dither: 0.4 });
}

export function curtain() {
  // unlined cotton, folds baked in, a print you can no longer make out
  const r = rng('curtain'), p = new Px(64, 64, 0xd9c49a, { wrap: true });
  const spray = ['..rr..', '.rRRr.', '.rRr.g', 'g.rgg.', '.gg...', '..g...'], key = { r: rgb(0xbd8a72), R: rgb(0xd3a68a), g: rgb(0x9a9c74) };
  for (const [x, y] of [[4, 4], [22, 14], [42, 6], [54, 24], [10, 30], [32, 36], [48, 46], [18, 52], [2, 56]]) p.stamp(x, y, spray, key, { a: 0.75 });
  const sway = noise(r, 3, 2);
  p.each((c, x, y) => { const a = (x / 64 + sway(x / 64, y / 64) * 0.012) * TAU, f = Math.sin(a * 5) * 0.5 + Math.sin(a * 3 + 1) * 0.35 + Math.sin(a * 11) * 0.18; const k = 1 + f * 0.17; c[0] *= k; c[1] *= k * (f < 0 ? 0.985 : 1); c[2] *= k * (f < 0 ? 0.97 : 1); });
  tooth(p, r, 2.5);
  return p.out({ colors: 18, dither: 0.7, keep: [0xc49478, 0xa8846a, 0x9c9c74] });
}

// ---------------------------------------------------------------- hard surfaces

function speckle(seed, w, base, { slow = 3, grain = 3, cells = 4, colors = 8 } = {}) {
  const r = rng(seed), p = new Px(w, w, base, { wrap: true }), n = noise(r, cells), m = noise(r, w / 2);
  p.each((c, x, y) => add(c, n(x / w, y / w) * slow + m(x / w, y / w) * grain + (r() - 0.5) * grain, 1, 0.99, 0.96));
  return { p, r, out: () => p.out({ colors, dither: 0.6 }) };
}
export const FRIDGE = 0xd4cbb2;
export function metal_fridge() { // almond enamel, orange-peel, a soft vertical sheen
  const { p, r } = speckle('fridge', 64, FRIDGE, { slow: 4, grain: 6 });
  p.each((c, x) => add(c, Math.cos(((x - 18) / 64) * TAU) * 5, 1, 1, 0.95));
  for (let i = 0; i < 7; i++) p.rect(r.int(0, 60), r.int(0, 63), r.int(1, 4), 1, 0xb9ad92, 0.5);
  return p.out({ colors: 9, dither: 0.6 });
}
export function plastic_beige() { return speckle('pb', 32, 0xbfae8c, { slow: 5, grain: 4 }).out(); }
export function plastic_white() { return speckle('pw', 32, 0xd8d1bd, { slow: 5, grain: 3 }).out(); } // on its way to yellow
export function porcelain() {
  const { p, out } = speckle('porc', 32, 0xdcdcd0, { slow: 5, grain: 1.5, colors: 9 });
  p.each((c, x) => add(c, Math.sin((x / 32) * TAU) * 4, 0.9, 1, 1.05));
  return out();
}

export function counter() {
  // laminate: tan, with the boomerang ghosts of an older pattern
  const { p, r } = speckle('counter', 64, 0xb9a68c, { slow: 4, grain: 5, cells: 5 });
  for (let i = 0; i < 260; i++) p.rect(r.int(0, 63), r.int(0, 63), r() < 0.3 ? 2 : 1, 1, r.pick([0x8c765e, 0xd6c8b0, 0xa08a70, 0x9a6e58]), 0.55);
  for (let i = 0; i < 9; i++) { const x = r.int(0, 63), y = r.int(0, 63), s = r() < 0.5 ? 1 : -1; for (let k = 0; k < 6; k++) p.rect(x + k, y + s * Math.round(((k - 2.5) ** 2) / 3), 1, 1, 0xcdbba0, 0.8); }
  return p.out({ colors: 14, dither: 0.5 });
}

export function cabinet() {
  // one raised-panel honey-oak door per repeat
  const src = wood('cab', OAK, { rings: 7, wander: 1.8, pores: 90, contrast: 0.9 }), p = new Px(64, 64, 0);
  p.each((c, x, y) => { // vertical grain on stiles and panel, horizontal on rails
    const rail = (y < 10 || y >= 54) && x >= 10 && x < 54, sx = rail ? x : y, sy = rail ? y : (x + 20) % 64, i = (sy * 64 + sx) * 4;
    c[0] = src.d[i]; c[1] = src.d[i + 1]; c[2] = src.d[i + 2];
  });
  const D = 0x5f3d22, L = 0xe3c088;
  p.frame(0, 0, 64, 64, D, 0.75); p.rect(1, 1, 62, 1, L, 0.5).rect(1, 1, 1, 62, L, 0.4).rect(1, 62, 62, 1, D, 0.35).rect(62, 1, 1, 62, D, 0.35);
  p.rect(9, 9, 46, 1, D, 0.8).rect(9, 9, 1, 46, D, 0.7).rect(9, 54, 46, 1, L, 0.55).rect(54, 9, 1, 46, L, 0.45);
  p.rect(10, 10, 44, 2, D, 0.35).rect(10, 10, 2, 44, D, 0.3);
  p.rect(14, 14, 36, 1, L, 0.6).rect(14, 14, 1, 36, L, 0.5).rect(14, 49, 36, 1, D, 0.55).rect(49, 14, 1, 36, D, 0.5);
  p.glow(52, 40, 9, 14, 0x6b4a2e, 0.25, 1); // hands
  return p.out({ colors: 16, dither: 0.6 });
}

function bands(seed, w, stops, jitter) {
  const r = rng(seed), p = new Px(w, w, 0, { wrap: true }), n = noise(r, 3, 6);
  p.each((c, x, y) => { const v = y / w, k = stops[Math.floor((((v + n(x / w, v) * jitter) % 1) + 1) % 1 * stops.length)]; [c[0], c[1], c[2]] = rgb(k); });
  return p;
}
export const chrome = () => bands('chrome', 32, [0xe9ecec, 0xffffff, 0xd2d9dc, 0xa9b3b8, 0x6d767c, 0x474e55, 0x565c60, 0x8b8579, 0xb9ad98, 0xd6cdbb, 0xa9a89f, 0x8d9698, 0xb9c2c5, 0xdde2e2], 0.05).out({ colors: 14, dither: 0.4 });
export const brass = () => bands('brass', 32, [0xf3dfa0, 0xffeeb8, 0xdcbb6c, 0xb28c44, 0x7f5e2b, 0x5b411f, 0x6f5128, 0x96733a, 0xb9944e, 0xd3b265, 0xa9863f, 0xc4a052], 0.05).out({ colors: 12, dither: 0.4 });

export function glass() {
  const r = rng('glass'), p = new Px(64, 64, 0xb9cbc9, { wrap: true });
  p.each((c, x, y) => { const t = (((x + y) % 64) + 64) % 64; add(c, t > 8 && t < 18 ? 24 : t > 21 && t < 24 ? 18 : t > 40 && t < 43 ? 9 : 0); add(c, (r() - 0.5) * 3); });
  return p.out({ colors: 7, dither: 0.5 });
}

export function water() {
  // falling: bright threads that never quite join. Scrolled vertically.
  const r = rng('water'), p = new Px(32, 32, 0x9fb9c0, { wrap: true }), n = noise(r, 9, 2), m = noise(r, 16, 4);
  p.each((c, x, y) => { const v = n(x / 32, y / 32) + m(x / 32, y / 32) * 0.7; add(c, v * 34, 1, 1, 0.95); if (v > 0.85) { c[0] = 238; c[1] = 246; c[2] = 244; } });
  return p.out({ colors: 8, dither: 0.6 });
}
export { TAU, add, wood, OAK, DARK, lerp };
