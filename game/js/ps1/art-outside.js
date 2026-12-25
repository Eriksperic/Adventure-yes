// What the house is made of on the outside, for the title screen. Painted as in daylight; the moon is in the vertex colours.
import { Px, rng, noise, smooth, mix } from './paint.js';

const add = (c, v, r = 1, g = 1, b = 1) => { c[0] += v * r; c[1] += v * g; c[2] += v * b; };

export function brick_wall() { // red-brown brick, pale mortar, no two rows alike
  const r = rng('housebrick'), p = new Px(64, 64, 0xb0a090, { wrap: true }), tones = [0xa4583c, 0xb4664a, 0x945038, 0xbc7252, 0x8c4a38];
  for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) p.rect(i * 16 + (j % 2) * 8, j * 8, 15, 7, mix(r.pick(tones), 0xa86048, r.range(0.1, 0.7)));
  p.each((c) => add(c, (r() - 0.5) * 16, 1, 0.8, 0.7)); return p.out({ colors: 16, dither: 0.4 });
}
export function roof_tile() { // red concrete tiles: a round and a hollow, and the shadow under each row
  const r = rng('rooftile'), p = new Px(64, 64, 0xc85838, { wrap: true }), n = noise(r, 6);
  p.each((c, x, y) => { const u = (x % 16) / 16, v = (y % 32) / 32; add(c, Math.sin(u * Math.PI * 2) * 30 + n(x / 64, y / 64) * 9 + (r() - 0.5) * 8 - (v > 0.86 ? 74 : 0) + (v < 0.1 ? 14 : 0), 1, 0.62, 0.5); });
  return p.out({ colors: 16, dither: 0.4 });
}
export function roof_corrugated() { // grey fibre cement, with moss in it
  const r = rng('corrugated'), p = new Px(64, 64, 0x8c8a88, { wrap: true }), n = noise(r, 7), m = noise(r, 16);
  p.each((c, x, y) => { add(c, Math.sin((x / 8) * Math.PI * 2) * 34 + n(x / 64, y / 64) * 14 + (r() - 0.5) * 12); add(c, -26 * smooth(0.2, 0.7, m(x / 64, y / 64)), 1, 0.8, 1.1); }); return p.out({ colors: 14, dither: 0.5 });
}
export function timber_red() { // old boards under a red paint that is mostly iron
  const r = rng('timberred'), p = new Px(64, 64, 0x983430, { wrap: true }), n = noise(r, 5), tone = Array.from({ length: 8 }, () => r.range(-10, 10));
  p.each((c, x, y) => { const j = y >> 3, e = y % 8; add(c, tone[j] + n(x / 64, y / 64) * 8 + (r() - 0.5) * 10 - (e === 7 ? 52 : 0) + (e === 0 ? 9 : 0), 1, 0.42, 0.4); }); return p.out({ colors: 14, dither: 0.4 });
}
export function grass_lawn() {
  const r = rng('lawn'), p = new Px(64, 64, 0x55803a, { wrap: true }), n = noise(r, 5), m = noise(r, 13);
  p.each((c, x, y) => add(c, n(x / 64, y / 64) * 12 + m(x / 64, y / 64) * 10, 0.9, 1, 0.6)); for (let i = 0; i < 420; i++) { const x = r.range(0, 64), y = r.range(0, 64); p.rect(x, y, 1, r.pick([1, 2, 2]), r.pick([0x6c9848, 0x44682e, 0x7ca454, 0x3c5c2a]), 0.7); }
  return p.out({ colors: 14, dither: 0.4 });
}
export function grass_field() { // uncut, and gone to straw
  const r = rng('field'), p = new Px(64, 64, 0xb4a068, { wrap: true }), n = noise(r, 6);
  p.each((c, x, y) => add(c, n(x / 64, y / 64) * 12)); for (let i = 0; i < 380; i++) p.rect(r.range(0, 64), r.range(0, 64), 1, r.pick([2, 3, 4]), r.pick([0xccb87c, 0x9c8854, 0xbcac78, 0x8c8050]), 0.7);
  return p.out({ colors: 12, dither: 0.4 });
}
export function leaf_mass() { // leaves behind leaves
  const r = rng('leafmass'), p = new Px(64, 64, 0x2c4424, { wrap: true });
  for (let i = 0; i < 330; i++) { const k = i / 330; p.ellipse(r.range(0, 64), r.range(0, 64), r.range(1.4, 2.8), r.range(0.8, 1.5), mix(mix(0x2c4826, 0x7c9c5c, k), r.pick([0x587c40, 0x7c9c5c, 0x4c6c3c]), 0.45), 1, r.range(-1.3, 1.3)); }
  return p.out({ colors: 14, dither: 0.3 });
}
export function leaf_spray() { // the ragged edge of a tree, cut out
  const r = rng('leafspray'), p = new Px(64, 64, 0x3c5830, { alpha: 0 });
  for (let i = 0; i < 190; i++) { const a = r.range(0, 6.283), d = 29 * Math.sqrt(r()) * (0.75 + 0.25 * Math.sin(a * 5 + 1)); p.ellipse(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, r.range(1.6, 3), r.range(0.9, 1.6), mix(0x34502a, 0x94ac6c, r()), 1, r.range(-1.4, 1.4)); }
  return p.out({ colors: 12, dither: 0 });
}
export function leaf_gold() { // a maple in September
  const r = rng('leafgold'), p = new Px(64, 64, 0x54481c, { wrap: true });
  for (let i = 0; i < 330; i++) { const k = i / 330; p.ellipse(r.range(0, 64), r.range(0, 64), r.range(1.4, 2.8), r.range(0.8, 1.5), mix(mix(0x5c501c, 0xe0b048, k), r.pick([0xc89838, 0xa89840, 0xd8a040]), 0.45), 1, r.range(-1.3, 1.3)); }
  return p.out({ colors: 14, dither: 0.3 });
}
export function spray_gold() {
  const r = rng('spraygold'), p = new Px(64, 64, 0x74601c, { alpha: 0 });
  for (let i = 0; i < 190; i++) { const a = r.range(0, 6.283), d = 29 * Math.sqrt(r()) * (0.75 + 0.25 * Math.sin(a * 5 + 1)); p.ellipse(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, r.range(1.6, 3), r.range(0.9, 1.6), mix(0x6c581c, 0xe8b850, r()), 1, r.range(-1.4, 1.4)); }
  return p.out({ colors: 12, dither: 0 });
}
export function tree_line() { // far away: spruce tops against the sky, cut out
  const r = rng('treeline'), p = new Px(128, 32, 0x40583c, { alpha: 0, wrap: true });
  p.rect(0, 15, 128, 17, 0x384c34); for (let i = 0; i < 46; i++) { const x = r.range(0, 128), h = r.range(12, 25), w = h * r.range(0.16, 0.24), c = mix(0x344a32, 0x587050, r()); if (r() < 0.7) p.poly([[x - w, 32], [x, 32 - h], [x + w, 32]], c); else p.ellipse(x, 32 - h * 0.55, w * 1.5, h * 0.42, c); }
  return p.out({ colors: 10, dither: 0 });
}
