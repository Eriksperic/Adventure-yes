// Pictures of places: the view out of the windows, and the family snapshots.
// Drawn at 3x and shrunk, the way the real ones were scanned and crushed down to a texture page.
import { Px, rng, noise, mix, ramp, rgb, scale, smooth, clamp } from './paint.js';

const S = 3;

/**
 * This house, seen from the street. Drawn into a 100 x 58 box at (x, y), scaled by s. Same painter for the window view,
 * the photo and the calendar, so it is recognisably one place. `pal` = { wall, shade, roof, roofD, trim, door, glass, curtain, dark }.
 */
export function house(p, x, y, s, pal, { lit = false, lamp = false, garage = true } = {}) {
  const T = (pts) => pts.map(([a, b]) => [x + a * s, y + b * s]), R = (a, b, w, h, c, k = 1) => p.poly(T([[a, b], [a + w, b], [a + w, b + h], [a, b + h]]), c, k);
  // chimney
  R(46, 0, 6, 14, pal.brick); R(45, 0, 8, 1.5, pal.shade);
  if (garage) {
    R(62, 33, 38, 25, pal.wall); p.poly(T([[59, 34], [66, 21], [97, 21], [104, 34]]), pal.roof); R(60, 33, 43, 1.6, pal.trim);
    R(68, 40, 26, 18, pal.trim); for (let i = 0; i < 4; i++) { R(68, 40 + i * 4.5, 26, 0.6, pal.shade); for (let k = 0; k < 4; k++) R(69.5 + k * 6.3, 41.4 + i * 4.5, 4.6, 2, pal.garage ?? pal.wall, 0.6); }
  }
  // main body, siding, roof
  R(0, 26, 64, 32, pal.wall); for (let i = 0; i < 9; i++) R(0, 28.5 + i * 3.3, 64, 0.5, pal.shade, 0.45);
  p.poly(T([[-4, 27], [10, 6], [54, 6], [68, 27]]), pal.roof);
  for (let i = 1; i < 6; i++) p.poly(T([[-4 + i * 2.4, 27 - i * 3.6], [68 - i * 2.4, 27 - i * 3.6], [68 - i * 2.4, 27.5 - i * 3.6], [-4 + i * 2.4, 27.5 - i * 3.6]]), pal.roofD, 0.5);
  R(-4, 26, 72, 1.8, pal.trim); R(0, 27.8, 64, 2.2, pal.shade, 0.6);
  // the upstairs window, in its own little gable
  p.poly(T([[22, 12], [32, 3], [42, 12]]), pal.roofD); R(24, 11, 16, 13, pal.wall); p.poly(T([[24, 11.5], [32, 4.5], [40, 11.5]]), pal.wall);
  const win = (a, b, w, h, on) => {
    R(a - 1, b - 1, w + 2, h + 2, pal.trim); R(a, b, w, h, on ? pal.lamp : pal.glass);
    if (!on) p.poly(T([[a, b + h], [a, b + h * 0.4], [a + w * 0.7, b], [a + w, b], [a + w, b + h * 0.2]]), pal.sheen, 0.45);
    R(a, b, w * 0.2, h, on ? pal.lampD : pal.curtain, 0.8); R(a + w * 0.8, b, w * 0.2, h, on ? pal.lampD : pal.curtain, 0.8);
    R(a + w / 2 - 0.4, b, 0.8, h, pal.trim); R(a, b + h / 2 - 0.4, w, 0.8, pal.trim);
  };
  win(28, 13, 8, 8.5, lit); win(6, 35, 17, 11, lamp); win(45, 35, 12, 10, false);
  // front door, step, porch lamp
  R(29.5, 35.5, 10, 22.5, pal.trim); R(30.5, 36.5, 8, 21.5, pal.door); R(32, 38.5, 5, 4, pal.glass); R(37, 47.5, 0.9, 1.2, pal.lamp); R(28, 56.5, 13, 2.5, pal.shade);
  R(42, 40, 1.6, 2.4, pal.dark);
}

const DAYPAL = { wall: 0xe3cfb0, shade: 0xb79d86, roof: 0x9c7f78, roofD: 0x876c69, trim: 0xf3e6d0, door: 0x8d5550, glass: 0x9fa9ae, sheen: 0xf6dcb8, curtain: 0xe6cfa6, brick: 0xb07f6c, lamp: 0xffe6a0, lampD: 0xeabf74, dark: 0x6d5a52 };
const NIGHTPAL = { wall: 0x47528a, shade: 0x313a68, roof: 0x232848, roofD: 0x1d2140, trim: 0x5f6ba0, door: 0x2c2c50, glass: 0x1c2244, sheen: 0x5c6c9e, curtain: 0x2b3259, brick: 0x2f335a, lamp: 0xffd98a, lampD: 0xe89a4c, dark: 0x1c2040 };

function tree(p, r, x, y, w, h, cols, n = 26) {
  p.limb(x, y, w * 0.05, x, y - h * 0.6, w * 0.03, cols[0]);
  for (let i = 0; i < n; i++) { const a = r() * 6.28, q = Math.sqrt(r()), cx = x + Math.cos(a) * q * w * 0.4, cy = y - h * 0.66 + Math.sin(a) * q * h * 0.28; p.ellipse(cx, cy, w * r.range(0.1, 0.2), h * r.range(0.06, 0.12), cols[1 + Math.min(cols.length - 2, Math.floor(clamp((y - h * 0.4 - cy) / (h * 0.55)) * (cols.length - 1)))], 0.85); }
}

function view(night, lamp = false) {
  const r = rng('view'), W = 128, H = 128, p = new Px(W, H, 0, { ss: S }), n = noise(r, 3, 5), hz = 74;
  const sky = night ? [0x0c1130, 0x141b44, 0x212b60, 0x34427c] : [0xb9b6c8, 0xdcc3bf, 0xf2d3b0, 0xf9e2b8];
  const pal = night ? NIGHTPAL : DAYPAL, haze = night ? 0x2a3568 : 0xf6dcb6;
  p.each((c, x, y) => { const k = ramp(sky, y / hz + n(x / W, y / H) * 0.05); c[0] = k[0]; c[1] = k[1]; c[2] = k[2]; });
  if (night) { for (let i = 0; i < 16; i++) p.rect(r.int(4, 124), r.int(4, 40), 0.7, 0.7, 0x8f9cd0, r.range(0.3, 0.9)); } else {
    p.glow(98, 58, 62, 46, 0xfff0c8, 0.8, 1); // where the sun would be
    for (let i = 0; i < 7; i++) p.glow(r.range(0, 128), r.range(8, 40), r.range(18, 38), r.range(2, 4), 0xffeede, 0.35);
  }
  // roofs further back, already half gone
  for (const [x, w] of [[-6, 34], [30, 26], [92, 30], [118, 30]]) p.poly([[x, hz + 4], [x, hz - 6], [x + w * 0.25, hz - 13], [x + w * 0.75, hz - 13], [x + w, hz - 6], [x + w, hz + 4]], mix(night ? 0x222a56 : 0xc9b0ac, haze, 0.55));
  const far = night ? [0x1a2148, 0x1a2148, 0x202852, 0x26305c] : [0xb9a59c, 0xbfae9c, 0xcdbda2, 0xdccba8];
  tree(p, r, 20, hz + 4, 34, 40, far); tree(p, r, 112, hz + 4, 30, 34, far); tree(p, r, 84, hz + 2, 20, 24, far, 14);
  // ground: their lawn, the road, our lawn
  const g = (y0, y1, a, b) => p.rect(0, y0, W, y1 - y0, (x, y) => mix(a, b, clamp((y - y0) / (y1 - y0))));
  if (night) { g(hz, 92, 0x26305a, 0x222b50); g(92, 95, 0x3a4470, 0x343e68); g(95, 107, 0x1d2346, 0x1a2040); g(107, 110, 0x343e68, 0x2c3560); g(110, H, 0x1b2444, 0x141b36); } else { g(hz, 92, 0xdccfa4, 0xc8c49a); g(92, 95, 0xe9dcc6, 0xdccdb6); g(95, 107, 0xc0b0a8, 0xaea09c); g(107, 110, 0xe0d2bc, 0xd0c0aa); g(110, H, 0xbdbc90, 0xa3a67c); }
  p.poly([[79, 91], [96, 91], [104, 95], [80, 95]], night ? 0x3a4470 : 0xdccfba); p.poly([[49, 90], [53, 90], [53, 94], [46, 94]], night ? 0x3a4470 : 0xe4d6be); // drive, path
  house(p, 27, 45, 0.78, pal, { lit: night, lamp });
  // hedge line, mailbox, lamp post, wires
  const bush = night ? [0x1a2146, 0x212a54] : [0x9aa37c, 0xb1b58c];
  for (const [x, w] of [[29, 5], [35, 4], [41, 4], [62, 4], [67, 4]]) { p.ellipse(x, 89.5, w, 3.4, bush[0]); p.ellipse(x - 0.6, 88.6, w * 0.7, 2, bush[1]); }
  p.rect(56, 89, 0.9, 5, night ? 0x20264c : 0x8b7768).rect(54.6, 87, 4.4, 2.6, night ? 0x2b3260 : 0x9c8a80);
  const pole = night ? 0x161c3e : 0xa58f88;
  p.rect(116, 26, 1.7, 70, pole).rect(109, 30, 15, 1.1, pole);
  for (const [a, b] of [[30, 34], [31, 40]]) for (let x = 0; x < 128; x += 0.34) { const t = x / 116, y = a + (b - a) * 4 * t * (1 - t) * 0.8; p.rect(x, y - (x > 116 ? (x - 116) * 0.1 : 0), 0.34, 0.4, pole, 0.75); }
  if (night) { p.glow(52, 58.5, 13, 11, 0xffb860, 0.4, 1.6); p.rect(51.6, 55, 0.8, 7, 0x8a5a44, 0.8).rect(48.8, 58, 6.3, 0.8, 0x8a5a44, 0.8); p.glow(52, 90, 16, 5, 0xc89058, 0.22, 1); p.rect(0, 46, W, 50, haze, 0.08); } else {
    p.rect(0, 40, W, 58, (x, y) => rgb(haze), 0.16); p.glow(100, 66, 70, 30, 0xffeec2, 0.5, 1); p.glow(64, 96, 90, 14, haze, 0.35, 1);
  }
  if (lamp) { // everything but the lit window is painted 0.7 as bright; the pane makes up for it, so the window outshines the sky
    p.each((c) => { c[0] *= 0.7; c[1] *= 0.7; c[2] *= 0.7; });
    p.glow(38.4, 76.6, 9, 8, 0xffb860, 0.35, 1.5); p.rect(34, 72, 8.8, 9, 0xffeea0).rect(38.1, 72, 0.7, 9, 0xc89860).rect(34, 76.2, 8.8, 0.7, 0xc89860);
  } // somebody home
  p.blur(0.5);
  return p.out({ colors: night ? 24 : 32, dither: 0.8 });
}
export const window_day = () => view(false);
export const window_day_lit = () => view(false, true);
export const window_night = () => view(true);

// ---------------------------------------------------------------- snapshots

const PW = 128, PH = 96, EDGE = 5; // print size, white border
const snapshot = (fill) => new Px(PW, PH, fill, { ss: S });

/** The pin. Tight, repeated, over nothing but the face: the hair and the ears are left alone. */
function scratch(p, r, cx, cy, rad) {
  if (rad < 2) { p.px(cx, cy, 0xf0e4d0).px(cx + 1, cy - 1, 0xe2cfb4, 0.8); return; } // too far away for more than a prick
  // rubbed first: colour gone, a little print still showing
  for (let y = Math.floor(-rad * 1.2); y <= rad * 1.2; y++) for (let x = -Math.ceil(rad); x <= rad; x++) { const q = Math.hypot(x / rad, y / (rad * 1.15)); if (q < 1 && r() < 1.5 - q * 0.9) p.px(cx + x, cy + y, r.pick([0xdcc6a8, 0xd2b696, 0xe4d4ba]), 0.9); }
  const lean = r.range(-1.1, -0.35), n = Math.round(5 + rad * 1.3);
  for (let i = 0; i < n; i++) {
    const wild = r() < 0.22, a = lean + (wild ? r.range(0.9, 1.9) : r.range(-0.3, 0.3)), o = r.range(-0.95, 0.95) * rad, reach = rad * Math.sqrt(1 - (o / rad) ** 2 * 0.8), l0 = reach * r.range(0.6, 1.5), l1 = reach * r.range(0.6, 1.5);
    const mx = cx - Math.sin(a) * o, my = cy + Math.cos(a) * o * 1.15, x0 = mx - Math.cos(a) * l0, y0 = my - Math.sin(a) * l0, x1 = mx + Math.cos(a) * l1, y1 = my + Math.sin(a) * l1, b = r.range(-1.2, 1.2);
    const pts = [[x0, y0], [mx - Math.sin(a) * b, my + Math.cos(a) * b], [x1, y1]];
    p.path(pts.map(([x, y]) => [x + 1, y + 1]), 0xa88a70, 0.4); p.path(pts, r.pick([0xf4ead8, 0xeadac2, 0xe4d2b6]), 0.9);
  }
}

/** Print the negative: faded blacks, colour drift, vignette, grain, scratches, border. */
function develop(p, r, { faces = [], warm = [1.05, 0.98, 0.86], fade = 0.16, leak = null, colors = 40 } = {}) {
  p.blur(0.34);
  p = p.down();
  const g = noise(r, 40, 30), slow = noise(r, 3), grain = r;
  p.each((c, x, y) => {
    const u = (x - PW / 2) / (PW / 2), v = (y - PH / 2) / (PH / 2), vig = 1 - smooth(0.55, 1.9, u * u + v * v) * 0.42, k = g(x / PW, y / PH) * 5 + (grain() - 0.5) * 7 + slow(x / PW, y / PH) * 5;
    const lum = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, lift = [0x7a, 0x55, 0x52];
    for (let i = 0; i < 3; i++) { let q = (c[i] + (lum - c[i]) * 0.2) * vig * warm[i] + k; q = q + (lift[i] - q) * fade * (1 - clamp(q / 255)) * 1.6 + fade * 26; c[i] = q; }
  });
  if (leak) p.glow(...leak);
  for (const [x, y, rad] of faces) scratch(p, r, x, y, rad);
  // white border, thumbed corners
  p.rect(0, 0, PW, EDGE - 1, 0xe9dfcb).rect(0, PH - EDGE + 1, PW, EDGE - 1, 0xe9dfcb).rect(0, 0, EDGE - 1, PH, 0xe9dfcb).rect(PW - EDGE + 1, 0, EDGE - 1, PH, 0xe9dfcb);
  p.frame(EDGE - 1, EDGE - 1, PW - 2 * EDGE + 2, PH - 2 * EDGE + 2, 0xb8a68e, 0.5); p.frame(0, 0, PW, PH, 0xc0ae92, 0.7);
  const L = r() < 0.5, T = r() < 0.5, k = r.int(7, 14), X = (v) => (L ? v : PW - 1 - v), Y = (v) => (T ? v : PH - 1 - v);
  p.glow(X(3), Y(2), r.range(9, 15), r.range(8, 12), 0xb39468, 0.4, 1); p.glow(PW - 1 - X(3), PH - 1 - Y(r.range(5, 60)), 7, 12, 0xb39468, 0.3, 1);
  p.line(X(k), Y(0), X(0), Y(k - 2), 0xfaf3e4, 0.75).line(X(k + 1), Y(0), X(0), Y(k - 1), 0x9c8568, 0.5); // a corner that was bent once
  return p.out({ colors, dither: 0.42 });
}

const SKIN = 0xd9a684, SKIN_D = 0xb67f64;

/**
 * Someone standing. (x, y) between the feet, h total height. Deliberately ageless: middling proportions, plain clothes.
 * o: { top, legs, hair, long, shoes, skirt, armL, armR } arms are [elbow dx, dy, hand dx, dy] in head-units from the shoulder.
 */
function stand(p, x, y, h, o) {
  const u = h / 6.6, sh = y - h + u * 1.42, hip = y - h * 0.47, legs = o.legs, W = u * 0.86, D = (c) => scale(c, 0.78);
  p.glow(x + u * 0.8, y + u * 0.05, u * 2.4, u * 0.35, 0x2c2a20, 0.45, 0.8);
  // legs or skirt
  if (o.skirt) {
    for (const s of [-1, 1]) p.limb(x + s * u * 0.34, y - u * 1.7, u * 0.25, x + s * u * 0.36, y - u * 0.25, u * 0.17, SKIN_D);
    p.poly([[x - W * 0.82, hip - u * 0.5], [x + W * 0.82, hip - u * 0.5], [x + W * 1.28, y - u * 1.45], [x - W * 1.28, y - u * 1.45]], legs); p.poly([[x + W * 0.2, hip], [x + W * 0.8, hip], [x + W * 1.28, y - u * 1.45], [x + W * 0.4, y - u * 1.45]], D(legs), 0.7);
  } else for (const s of [-1, 1]) { p.limb(x + s * u * 0.36, hip, u * 0.46, x + s * u * 0.42, y - u * 0.3, u * 0.27, s > 0 ? D(legs) : legs); }
  for (const s of [-1, 1]) p.ellipse(x + s * u * 0.45, y - u * 0.1, u * 0.36, u * 0.17, o.shoes ?? 0x5a4840);
  // torso
  p.poly([[x - W * 1.05, sh + u * 0.15], [x - W * 0.6, sh - u * 0.16], [x + W * 0.6, sh - u * 0.16], [x + W * 1.05, sh + u * 0.15], [x + W * 0.92, hip + u * 0.12], [x - W * 0.92, hip + u * 0.12]], o.top);
  p.poly([[x + W * 0.3, sh], [x + W * 1.05, sh + u * 0.15], [x + W * 0.92, hip + u * 0.12], [x + W * 0.45, hip + u * 0.12]], D(o.top), 0.7);
  // arms
  for (const [s, arm] of [[-1, o.armL ?? [-0.3, 1.25, -0.12, 2.4]], [1, o.armR ?? [0.3, 1.25, 0.12, 2.4]]]) {
    const ax = x + s * W * 0.95, ay = sh + u * 0.22, ex = ax + arm[0] * u, ey = ay + arm[1] * u, hx = ax + arm[2] * u, hy = ay + arm[3] * u, c = s > 0 ? D(o.top) : scale(o.top, 0.92);
    p.limb(ax, ay, u * 0.31, ex, ey, u * 0.25, c); p.limb(ex, ey, u * 0.24, hx, hy, u * 0.19, o.short ? SKIN : c); p.ellipse(hx, hy + u * 0.1, u * 0.2, u * 0.24, SKIN);
  }
  // neck, head, hair
  const hx = x + (o.tilt ?? 0) * u, hy = y - h + u * 0.62;
  p.rect(x - u * 0.2, sh - u * 0.5, u * 0.4, u * 0.55, SKIN_D);
  if (o.long) p.poly([[hx - u * 0.6, hy - u * 0.2], [hx + u * 0.6, hy - u * 0.2], [hx + u * 0.72, hy + u * 1.05], [hx - u * 0.72, hy + u * 1.05]], D(o.hair));
  p.ellipse(hx, hy, u * 0.47, u * 0.6, SKIN); p.ellipse(hx + u * 0.18, hy + u * 0.05, u * 0.28, u * 0.5, SKIN_D, 0.5);
  p.ellipse(hx, hy - u * 0.28, u * 0.55, u * 0.4, o.hair); if (!o.long) { p.ellipse(hx - u * 0.42, hy - u * 0.02, u * 0.13, u * 0.3, o.hair); p.ellipse(hx + u * 0.42, hy - u * 0.02, u * 0.13, u * 0.3, o.hair); }
  p.ellipse(hx - u * 0.15, hy - u * 0.42, u * 0.25, u * 0.12, 0xffe6b8, 0.22);
  return [hx, hy + u * 0.16, u * 0.42];
}

/** Someone sitting at a table or on a couch: from the lap up. (x, y) is the centre of the lap line. */
function bust(p, x, y, u, o) {
  const D = (c) => scale(c, 0.76), W = u * 0.95, sh = y - u * 2.1, tilt = (o.tilt ?? 0) * u;
  p.poly([[x - W * 1.1, y], [x - W * 1.12, sh + u * 0.3], [x - W * 0.55, sh - u * 0.1], [x + W * 0.55, sh - u * 0.1], [x + W * 1.12, sh + u * 0.3], [x + W * 1.1, y]], o.top);
  p.poly([[x + W * 0.35, y], [x + W * 0.4, sh], [x + W * 1.12, sh + u * 0.3], [x + W * 1.1, y]], D(o.top), 0.6);
  if (o.stripe) for (let k = 0; k < 4; k++) p.rect(x - W, sh + u * (0.45 + k * 0.42), W * 2, u * 0.13, o.stripe, 0.8);
  if (o.collar) p.poly([[x - W * 0.4, sh - u * 0.12], [x, sh + u * 0.42], [x + W * 0.4, sh - u * 0.12]], o.collar);
  const hx = x + tilt, hy = sh - u * 0.82;
  p.rect(x - u * 0.22 + tilt * 0.4, sh - u * 0.42, u * 0.44, u * 0.5, SKIN_D);
  if (o.long) p.poly([[hx - u * 0.6, hy - u * 0.2], [hx + u * 0.6, hy - u * 0.2], [hx + u * 0.78, hy + u * 1.1], [hx - u * 0.78, hy + u * 1.1]], D(o.hair));
  p.ellipse(hx, hy, u * 0.5, u * 0.63, SKIN); p.ellipse(hx + u * 0.2, hy + u * 0.05, u * 0.3, u * 0.52, SKIN_D, 0.45);
  p.ellipse(hx, hy - u * 0.32, u * 0.6, u * 0.42, o.hair);
  if (!o.long) { p.ellipse(hx - u * 0.47, hy, u * 0.13, u * 0.3, o.hair); p.ellipse(hx + u * 0.47, hy, u * 0.13, u * 0.3, o.hair); }
  p.ellipse(hx - u * 0.2, hy - u * 0.5, u * 0.26, u * 0.12, 0xffe6b8, 0.25);
  return [hx, hy + u * 0.16, u * 0.44];
}

// Each snapshot can be printed without its people: the frames upstairs. Same negative, a little more faded.
const BLANK = { warm: [1.0, 0.99, 0.92], fade: 0.24 };

/** A birthday, indoors, on the flash. Seven candles. One plate has nobody behind it. */
function birthday(people) {
  const r = rng('photo0'), p = snapshot(0xcdbb90);
  for (let x = 0; x < PW; x += 6) p.rect(x, 0, 1, 62, 0xb8a87e, 0.7); // the kitchen paper
  for (let x = 6; x < PW; x += 18) for (let y = 3; y < 60; y += 5) p.ellipse(x + Math.sin(y * 0.4) * 1.6 + (y % 2 ? 1.6 : -1.6), y, 1.3, 0.9, 0x8f9a6c, 0.8);
  p.rect(84, 6, 30, 32, 0xe8dcc0).rect(86, 8, 26, 28, 0x46506e).rect(86, 8, 26, 28, (x, y) => (y < 14 + Math.sin(x) ? rgb(0xc7a56a) : null)).rect(98.4, 8, 1, 28, 0xe8dcc0); // window, already dark
  p.glow(103, 20, 5, 6, 0xffffff, 0.75, 1.4); // the flash, caught in it
  for (const [x, y, c] of [[14, 15, 0xc25a4c], [23, 10, 0xd9b04c], [31, 17, 0x6d8fa8]]) { for (let t = 0; t < 20; t++) p.rect(x + (20 - x) * (t / 20) * 0.8, y + 7 + t * 1.8, 0.4, 1.8, 0xe8e0d0, 0.8); p.ellipse(x, y, 5.6, 7, c); p.ellipse(x + 1.4, y + 1.5, 3.8, 5, scale(c, 0.8), 0.6); p.ellipse(x - 2, y - 3, 1.2, 1.7, 0xfff4e0, 0.85); }
  for (const [x, y] of people ? [[38, 22], [65, 18], [89, 25]] : [[89, 25]]) p.glow(x + 5, y + 14, 15, 22, 0x4a3a2c, 0.5, 0.7); // hard shadows on the wall
  const faces = !people ? [] : [bust(p, 34, 62, 10.5, { top: 0xa8504a, hair: 0x5a3b28, stripe: 0xe0cfa8, tilt: 0.12 }), bust(p, 62, 61, 11.5, { top: 0x5f7f92, hair: 0x7d5a38, long: true, collar: 0xe6dcc8, tilt: -0.06 })];
  if (!people) for (const x of [25, 52]) { p.rect(x, 34, 2.4, 30, 0x7d5836).rect(x + 19, 34, 2.4, 30, 0x7d5836).rect(x, 34, 21, 4, 0x8f6840).rect(x, 43, 21, 3, 0x8f6840); for (let k = 0; k < 4; k++) p.rect(x + 4.5 + k * 4, 38, 1.4, 24, 0x7d5836); }
  // the empty chair
  p.rect(82, 34, 2.4, 30, 0x7d5836).rect(101, 34, 2.4, 30, 0x7d5836).rect(82, 34, 21, 4, 0x8f6840).rect(82, 43, 21, 3, 0x8f6840); for (let k = 0; k < 4; k++) p.rect(86.5 + k * 4, 38, 1.4, 24, 0x7d5836);
  // table
  p.poly([[8, 62], [116, 60], [140, 98], [-14, 98]], 0xe5dcc8); p.poly([[8, 62], [116, 60], [118, 62.6], [6, 64.6]], 0xfff8e6, 0.7);
  for (let k = -6; k < 15; k++) p.poly([[14 + k * 8, 62], [17 + k * 8, 62], [8 + (k * 13), 98], [3 + (k * 13), 98]], 0xc97a70, 0.4);
  for (const [y, h] of [[66, 1.6], [73, 2.2], [82, 3]]) p.rect(0, y, PW, h, 0xc97a70, 0.4);
  const plate = (x, y, k) => { p.ellipse(x + 0.8, y + 0.9, 8.4 * k, 3 * k, 0x5a4a3c, 0.35); p.ellipse(x, y, 8.4 * k, 2.9 * k, 0xf4efe2); p.ellipse(x, y, 5.6 * k, 1.8 * k, 0xddd6c6); };
  plate(30, 70, 0.95); plate(94, 69, 0.95); plate(18, 84, 1.25); plate(104, 84, 1.25);
  p.poly([[26, 69.5], [32, 67], [34, 70], [28, 71]], 0x8a5638); // one slice gone already
  for (const [x, y, c] of [[43, 65, 0xc25a4c], [85, 64, 0xd9b04c], [116, 74, 0x6d8fa8]]) { p.poly([[x - 2.6, y - 3], [x + 2.6, y - 3], [x + 2, y + 4], [x - 2, y + 4]], c); p.ellipse(x, y - 3, 2.6, 0.9, scale(c, 1.25)); }
  // cake
  p.ellipse(63, 80.5, 19, 5.6, 0x6a5444, 0.4); p.ellipse(62, 79, 18, 5.2, 0xf1eadb); p.rect(48, 68, 28, 9.5, 0xd8a88e).rect(67, 68, 9, 9.5, 0xb9846e, 0.5); p.ellipse(62, 77.5, 14, 4, 0xd8a88e); p.rect(48, 72, 28, 1.4, 0xb8655c); p.ellipse(62, 68, 14, 4, 0xfbf3e4);
  for (let k = 0; k <= 14; k++) p.ellipse(48 + k * 2, 68 + Math.sqrt(Math.max(0, 1 - ((k - 7) / 7) ** 2)) * 4, 1.3, 1.2, 0xd68f84);
  for (const [x, y, c] of [[52, 67, 0x9fc0c8], [55.4, 65.2, 0xd68f84], [59, 68.8, 0xd6b45c], [62, 64.8, 0x9fc0c8], [65, 68.8, 0xd68f84], [68.6, 65.2, 0xd6b45c], [72, 67, 0x9fc0c8]]) { p.rect(x - 0.5, y - 6, 1, 6, c); p.glow(x, y - 8, 3, 4, 0xffc860, 0.55, 1.3); p.ellipse(x, y - 7.6, 0.8, 1.7, 0xfff6cc); }
  if (people) p.poly([[128, 40], [119, 46], [112, 60], [117, 76], [128, 82]], 0x6e7550).ellipse(121, 38, 8, 10, 0x4e3626); // someone at the edge of the frame, turned away
  p.glow(62, 58, 60, 42, 0xfff2d0, 0.16, 1);
  return develop(p, r, people ? { faces, warm: [1.06, 0.99, 0.86] } : BLANK);
}
export const photo_0 = () => birthday(true);
export const photo_blank_0 = () => birthday(false);

/** Out front. photo_1 has two people in it and photo_blank has not. */
function frontYard(r, people) {
  const p = snapshot(0xbfc9cc), n = noise(r, 6, 4);
  p.each((c, x, y) => { const k = ramp([0xa9bcc6, 0xccd2cc, 0xe9dcc0], y / 46 + n(x / PW, y / PH) * 0.1); [c[0], c[1], c[2]] = k; });
  tree(p, r, 6, 60, 40, 56, [0x6a5a44, 0x66744c, 0x7f8a58, 0x9aa068, 0xb3b27c], 34); tree(p, r, 124, 58, 30, 40, [0x6a5a44, 0x66744c, 0x7f8a58, 0x9aa068], 24);
  p.rect(0, 57, PW, 39, (x, y) => mix(0xa9ac6e, 0x7d8a50, clamp((y - 57) / 34)));
  house(p, 15, 4, 0.96, { wall: 0xdcc8a4, shade: 0xa88f74, roof: 0x7c5f56, roofD: 0x6a504a, trim: 0xf2e8d2, door: 0x84443e, glass: 0x5f6d76, sheen: 0xdbe2da, curtain: 0xd8c294, brick: 0xa46c56, lamp: 0xffe6a0, lampD: 0xeabf74, dark: 0x4c4038 });
  p.poly([[44, 60], [51, 60], [58, 96], [28, 96]], 0xcabda4); p.poly([[80, 60], [106, 60], [132, 78], [100, 78]], 0xc2b6a0);
  for (const [x, w] of [[16, 6], [24, 5], [31, 5], [60, 5], [68, 5], [75, 4]]) { p.ellipse(x, 58, w, 4.4, 0x5f6c44); p.ellipse(x - 1, 56.6, w * 0.7, 2.6, 0x7f8a56); }
  for (let i = 0; i < 260; i++) { const y = 60 + r() ** 1.4 * 36; p.rect(r() * PW, y, 0.5 + (y - 58) * 0.03, 1 + (y - 58) * 0.05, r() < 0.5 ? 0x8f9a5a : 0x6b7844, 0.45); }
  const faces = [], box = (x, y, w, h) => { p.poly([[x, y - h], [x + w, y - h], [x + w, y], [x, y]], 0xb48a5a); p.poly([[x + w, y - h], [x + w + 3, y - h - 2.4], [x + w + 3, y - 2.4], [x + w, y]], 0x8a6640); p.poly([[x, y - h], [x + 3, y - h - 2.4], [x + w + 3, y - h - 2.4], [x + w, y - h]], 0xcfa878); p.rect(x + w / 2 - 0.8, y - h, 1.6, h * 0.4, 0xdcc49c); };
  box(88, 72, 9, 7); box(98.5, 74, 7.5, 6); box(89.5, 63.6, 7, 5); // still to be carried in
  if (people) {
    // long light from the left, and whoever held the camera
    for (const x of [53, 72]) p.poly([[x - 3, 86], [x + 3, 86], [x + 46, 78], [x + 44, 75.5]], 0x3f4a2c, 0.42);
    faces.push(stand(p, 53, 87, 49, { top: 0xb9786a, legs: 0x5b6478, hair: 0x6a4a30, armR: [0.5, 1.15, 0.95, 2.1], tilt: 0.12 }));
    faces.push(stand(p, 72, 88, 46.5, { top: 0xdccfae, legs: 0x7d8f8c, hair: 0x8a6a44, long: true, skirt: true, armL: [-0.5, 1.2, -0.85, 2.05], tilt: -0.1 }));
  }
  return [p, faces];
}
export function photo_1() {
  const r = rng('photo1'), [p, faces] = frontYard(r, true);
  p.poly([[84, 96], [87, 88], [91, 84.5], [96, 84.5], [100, 88], [104, 96]], 0x353d26, 0.5); // the photographer's own shadow
  return develop(p, r, { faces, warm: [1.07, 0.99, 0.82], leak: [128, 40, 30, 60, 0xf0a060, 0.45, 1] });
}
export function photo_blank() {
  const r = rng('photo1'), [p] = frontYard(r, false);
  return develop(p, r, { ...BLANK, leak: [128, 40, 30, 60, 0xf0a060, 0.45, 1] });
}

export const photo_blank_1 = photo_blank;

/** The couch, evening. Somebody asleep on it, small enough to leave half of it over, or just curled up. */
function asleep(people) {
  const r = rng('photo2'), p = snapshot(0xc09c84);
  for (let x = 0; x < PW; x += 14) p.rect(x, 0, 7, 60, 0xa67f70).rect(x + 7, 0, 0.7, 60, 0x8e6c58);
  p.rect(88, 8, 26, 20, 0x6a4a30).rect(90, 10, 22, 16, 0xb9b08c).rect(90, 19, 22, 7, 0x7d8a5c).poly([[92, 20], [98, 14], [104, 20]], 0x8f7a72); // a picture of somewhere
  p.rect(0, 74, PW, 22, 0xa08a6c); for (let i = 0; i < 300; i++) p.rect(r() * PW, 74 + r() * 22, 1.2, 0.8, r() < 0.5 ? 0xb29c7c : 0x8c7658, 0.4);
  const plaid = (x, y) => { const f = (t) => { t = ((t % 13) + 13) % 13; return t < 4 ? 0x7c6450 : t < 5 ? 0xd4b88c : t < 8.6 ? 0x8a8a64 : t < 9.4 ? 0xb0644a : 0xae946e; }; return mix(f(x), f(y), 0.5); };
  p.glow(66, 44, 52, 34, 0x3a2a22, 0.4, 0.6);
  p.poly([[14, 34], [20, 29], [110, 29], [116, 34], [116, 60], [14, 60]], plaid); p.rect(64.5, 30, 1, 28, 0x3e2e24, 0.6); // back
  p.poly([[18, 56], [112, 56], [116, 70], [14, 70]], plaid); p.rect(16, 56, 98, 1.5, 0xe6cfa2, 0.3); p.rect(14, 69, 102, 11, plaid).rect(14, 69, 102, 11, 0x4a382c, 0.45).rect(14, 69, 102, 1.4, 0x3e2e24, 0.6); p.rect(64.5, 57, 1, 13, 0x3e2e24, 0.6);
  for (const x of [4, 108]) { p.poly([[x, 46], [x + 4, 42], [x + 14, 42], [x + 17, 46], [x + 17, 80], [x, 80]], plaid); p.rect(x + 13, 46, 4, 34, 0x2e221c, 0.3); }
  p.rect(8, 80, 5, 4, 0x3e2a1c).rect(114, 80, 5, 4, 0x3e2a1c); p.rect(4, 82, 120, 3, 0x3c2e22, 0.35);
  p.rect(18, 51, 94, 5, 0x3e2e24, 0.22).rect(18, 54, 94, 2, 0x3e2e24, 0.3).rect(17, 56, 96, 4, 0xf0dcb4, 0.16);
  // cushion at the end, a head's worth of dent in it
  p.glow(32, 57, 15, 5, 0x3a2a20, 0.45, 0.8); p.poly([[20, 46], [25, 42], [42, 45], [45, 55], [39, 60], [21, 59]], 0x8fa3b0); p.poly([[20, 46], [25, 42], [42, 45], [38, 48], [24, 48]], 0xb2c2c8, 0.7);
  const faces = [], wool = (x, y) => mix(((x + y * 0.3) % 9) < 1.4 ? 0xe0d2ae : ((x + y * 0.3) % 9) < 5 ? 0x6f7f9c : 0x7f8fa6, y > 57 ? 0x3e465c : 0xc4ccd0, y > 57 ? 0.25 : clamp((52 - y) / 22));
  if (people) {
    p.glow(60, 58, 34, 7, 0x2e2018, 0.5, 0.8);
    p.ellipse(89, 57.6, 4.2, 2.6, 0xe6dccb).ellipse(92, 58.4, 2.8, 2, 0xd4c8b4); // socks
    p.poly([[42, 54], [44, 47], [50, 43.5], [58, 43.6], [66, 41.4], [73, 42.6], [80, 48], [87, 54], [90, 58], [88, 61], [80, 60.5], [76, 68], [66, 70], [54, 67.5], [47, 61], [42, 59]], wool);
    p.poly([[66, 41.4], [73, 42.6], [80, 48], [87, 54], [90, 58], [82, 57], [74, 50]], 0x3e465c, 0.28); p.poly([[50, 52], [64, 50], [76, 54], [70, 56.6], [56, 56]], 0x3e465c, 0.22); // knees drawn up
    for (let x = 53; x < 77; x += 2) p.rect(x, 68 - Math.abs(x - 65) * 0.12, 0.8, 2.6, 0xd8caa6); // fringe
    p.limb(44, 52, 3.2, 47, 58, 2.8, 0x9a6a5c); p.limb(47, 58, 2.6, 46.4, 66, 2, 0x8a5c50); p.ellipse(46.4, 69, 1.7, 2.3, SKIN); // one arm has slipped off the edge
    p.ellipse(34, 49.5, 6.4, 5.6, 0x74502f, 1, 0.2); p.ellipse(36, 51.4, 4.9, 4.4, SKIN, 1, 0.3); p.ellipse(32.4, 46.8, 5.4, 3, 0x7f5a36, 1, -0.3); p.ellipse(31, 45.6, 2.4, 1, 0xffe6b8, 0.22);
    faces.push([36.4, 51.8, 3.9]);
  } else { p.poly([[80, 40], [92, 38.6], [96, 56], [94, 66], [82, 66]], wool); p.poly([[88, 39], [92, 38.6], [96, 56], [94, 66], [89, 66]], 0x3e465c, 0.25); } // folded over the back, afterwards
  for (const [x, y] of [[62, 86], [69, 86.6]]) { p.ellipse(x + 1, y + 1.4, 4, 1.4, 0x2e2018, 0.5); p.ellipse(x, y, 3.4, 1.7, 0x5c4234); p.ellipse(x - 0.8, y - 0.6, 1.7, 0.8, 0x2c1f18); } // shoes, put side by side
  p.glow(120, 26, 60, 60, 0xffdca0, 0.5, 1); p.glow(0, 56, 52, 60, 0x90a8d0, 0.42, 1); // lamp one side, television the other
  return develop(p, r, people ? { faces, warm: [1.08, 1.02, 0.94], fade: 0.12 } : BLANK);
}
export const photo_2 = () => asleep(true);
export const photo_blank_2 = () => asleep(false);

/** The garden. Beans, sunflowers, a blue bucket. A sheet on the line, and somebody behind it. */
function garden(people) {
  const r = rng('photo3'), p = snapshot(0xc8d0cc), n = noise(r, 5, 4);
  p.each((c, x, y) => { [c[0], c[1], c[2]] = ramp([0xb4c4c8, 0xd6d8c6, 0xefe0b8], y / 34 + n(x / PW, y / PH) * 0.1); });
  tree(p, r, 108, 48, 56, 64, [0x5e4c38, 0x5c6c42, 0x75824c, 0x93995c, 0xb0ae70], 46); tree(p, r, 2, 46, 34, 40, [0x5e4c38, 0x66744a, 0x828e58, 0xa2a66c], 24);
  for (let x = -1; x < PW; x += 5) p.poly([[x, 28], [x + 2.2, 26], [x + 4.4, 28], [x + 4.4, 52], [x, 52]], mix(0x9c8468, 0x84705a, r())); p.rect(0, 33, PW, 1.4, 0x6e5a48, 0.6).rect(0, 46, PW, 1.4, 0x6e5a48, 0.6);
  p.rect(0, 50, PW, 46, (x, y) => mix(0xa6ab68, 0x76864a, clamp((y - 50) / 40)));
  for (let i = 0; i < 320; i++) { const y = 51 + r() ** 1.4 * 45; p.rect(r() * PW, y, 0.5 + (y - 50) * 0.03, 1 + (y - 50) * 0.05, r() < 0.5 ? 0x929e58 : 0x64743e, 0.45); }
  // legs under the washing, then the washing
  if (people) for (const x of [78, 85]) { p.limb(x, 58, 1.7, x, 69, 1.4, SKIN_D); p.ellipse(x - 0.6, 70, 2.5, 1.2, 0x6a5244); }
  p.glow(84, 71, 24, 3, 0x3c4426, people ? 0.5 : 0.25, 0.8);
  p.rect(53, 14, 1.8, 54, 0x8a8078).rect(49, 15, 10, 1.4, 0x8a8078); for (let x = 54; x < PW; x += 0.34) p.rect(x, 17 + Math.sin(((x - 54) / 74) * 3.1) * 3, 0.4, 0.5, 0xe8e4d8);
  const sheetOn = (x0, x1, y1, c) => { p.poly([[x0, 18.6], [(x0 + x1) / 2, 20.4], [x1, 19.6], [x1 + 1, y1 - 1], [(x0 * 2 + x1) / 3, y1 + 1.5], [x0 - 1, y1]], c); for (let k = 1; k < 6; k++) p.poly([[x0 + ((x1 - x0) * k) / 6, 20], [x0 + ((x1 - x0) * k) / 6 + 1.4, 20], [x0 + ((x1 - x0) * k) / 6 + 2.4, y1], [x0 + ((x1 - x0) * k) / 6 - 0.5, y1]], k % 2 ? 0x9aa0a0 : 0xfffaea, 0.3); };
  sheetOn(63, 97, 60, 0xe4dfd0);
  if (people) p.glow(81, 34, 7, 8.5, 0x8c8478, 0.42, 0.8).glow(82, 53, 12, 14, 0x8c8478, 0.36, 0.6); // the light comes through
  // sunflowers along the fence, heads turned to the light; bean rows up their canes
  for (const [x, y, k] of [[6, 25, 1], [15, 19, 1.15], [23, 29, 0.85]]) {
    p.limb(x + 1, 74, 0.7, x, y, 0.6, 0x5c7040); for (const [o, s] of [[16, 1], [25, -1], [34, 1]]) p.ellipse(x + s * 3.4, y + o, 3.6, 1.7, o % 2 ? 0x748a4c : 0x65793f, 1, s * -0.5);
    for (let a = 0; a < 6.28; a += 0.45) p.limb(x + Math.cos(a) * 2 * k, y + Math.sin(a) * 2 * k, 1.1 * k, x + Math.cos(a) * 5 * k, y + Math.sin(a) * 4.8 * k, 0.5, a > 2.6 && a < 5.4 ? 0xf2cc58 : 0xdca63c); p.ellipse(x, y, 2.6 * k, 2.5 * k, 0x5e4028);
  }
  p.glow(113, 86, 18, 4, 0x34381e, 0.45, 0.8);
  for (const [x0, x1] of [[100, 111], [108, 113], [118, 113.6], [126, 115]]) { p.limb(x0, 86, 0.6, x1, 42, 0.5, 0xa58a60); for (let t = 0.02; t < 0.9; t += 0.045) { const x = x0 + (x1 - x0) * t, y = 86 - 44 * t; p.ellipse(x + r.range(-2.4, 2.4), y, r.range(1.2, 2.2), r.range(0.9, 1.5), r.pick([0x5f7a40, 0x6f8c4a, 0x86a058, 0x4f6636])); if (r() < 0.3) p.rect(x + r.range(-2, 2), y, 0.7, 3.4, 0x9ab05c); } }
  // flower bed and the one kneeling
  p.ellipse(24, 78, 34, 9, 0x6a5038); p.ellipse(22, 76.6, 32, 7.4, 0x7c6046);
  for (let i = 0; i < 46; i++) { const x = r.range(-6, 54), y = r.range(69, 83); p.rect(x, y - 3, 0.7, 4, 0x5e7040); p.ellipse(x, y - 3.4, r.range(1, 1.9), r.range(0.9, 1.6), r.pick([0xc8685c, 0xe0b45c, 0xe6d6cc, 0xb27a9c, 0x73844c])); }
  const faces = [];
  if (people) {
    const x = 37, y = 76;
    p.glow(x + 5, y + 3, 20, 4, 0x34381e, 0.5, 0.8);
    p.limb(x + 5, y - 9, 5, x - 4, y, 3.6, 0x66708a); p.limb(x - 4, y, 3.2, x + 8, y + 1.4, 2.8, 0x525c74); p.ellipse(x + 10, y + 1, 2.8, 1.7, 0x7a5a42); // folded legs
    p.poly([[x + 11, y - 9], [x + 9.5, y - 21], [x + 3, y - 26], [x - 4, y - 24], [x - 5, y - 18], [x - 1, y - 7]], 0xd2a55a); p.poly([[x + 11, y - 9], [x + 9.5, y - 21], [x + 5, y - 25], [x + 4, y - 9]], 0xa67e42, 0.7);
    p.limb(x - 3, y - 21, 2.8, x - 9, y - 12, 2.2, 0xc49850); p.limb(x - 9, y - 12, 1.9, x - 13, y - 4, 1.6, SKIN); p.ellipse(x - 13.4, y - 3.4, 1.9, 1.7, SKIN);
    const hx = x - 6, hy = y - 31; faces.push([hx - 0.6, hy + 1.6, 4]); // under a hat
    p.ellipse(hx, hy, 4.7, 5.7, SKIN); p.ellipse(hx + 2.6, hy + 1, 3, 5, 0x6b4a30); p.ellipse(hx + 0.4, hy - 3.4, 9, 2.7, 0xdfc890, 1, 0.12); p.ellipse(hx + 1, hy - 5.8, 5, 3.6, 0xe9d6a4); p.poly([[hx - 4, hy - 5], [hx + 6, hy - 4], [hx + 6, hy - 2.8], [hx - 4, hy - 3.8]], 0x9a5c50);
  }
  p.ellipse(55, 85.4, 7, 2.2, 0x34381e, 0.5); p.poly([[48.6, 74], [59.4, 74], [57.6, 85], [50.4, 85]], 0x4a7db4); p.poly([[55, 74], [59.4, 74], [57.6, 85], [54.4, 85]], 0x35608f, 0.8); p.ellipse(54, 74, 5.4, 1.6, 0x78a4cc); p.ellipse(54, 74.2, 4.4, 1.1, 0x2c4c70); p.path([[49, 73], [50, 69], [54, 67], [58, 69], [59, 73]], 0xc8ccc4, 0.8); // the bucket
  p.glow(20, 6, 74, 44, 0xfff0c0, 0.42, 1);
  return develop(p, r, { ...(people ? { faces, warm: [1.04, 1.0, 0.86] } : BLANK), leak: [0, 10, 40, 34, 0xffd890, 0.35, 1] });
}
export const photo_3 = () => garden(true);
export const photo_blank_3 = () => garden(false);

/** The beach out of season. Two lines of footprints down to the water, and one person, very far out. */
function beach(people) {
  const r = rng('photo4'), p = snapshot(0xc9ccc8), n = noise(r, 5, 9), hz = 41;
  p.each((c, x, y) => {
    let k; const v = n(x / PW, y / PH);
    if (y < hz) k = ramp([0xa4b2bc, 0xbfc6c4, 0xdcd4c0, 0xeedcbc], y / hz + v * 0.14);
    else if (y < 53) k = ramp([0xb9bcb4, 0x8f9fa0, 0x9aa8a4], (y - hz) / 12 + v * 0.2);
    else k = ramp([0xb9a88c, 0xcbb794, 0xd6c19a, 0xc4ab82], (y - 53) / 43 + v * 0.12);
    [c[0], c[1], c[2]] = k;
  });
  for (const [y, h, a] of [[45, 0.6, 0.4], [47.5, 0.8, 0.55], [50.5, 1.2, 0.8], [52.6, 1.5, 0.9]]) for (let x = 0; x < PW; x += 0.5) if (n(x / 60, y / 20) > -0.35) p.rect(x, y + Math.sin(x * 0.11 + y) * 0.7, 0.5, h, 0xf3eddc, a);
  p.rect(0, 54, PW, 4, 0x9c8f7c, 0.4); p.glow(94, 56, 46, 3, 0xf2e6cc, 0.55, 1); // wet sand holding the sky
  p.poly([[0, 34], [10, 32], [26, 38], [40, 41.5], [0, 41.5]], 0xa7a99c, 0.8); // headland
  p.poly([[128, 58], [118, 62], [104, 74], [96, 96], [128, 96]], 0xbba67e); // dune, grass
  for (let i = 0; i < 80; i++) { const x = r.range(100, 130), y = r.range(62, 98); p.limb(x, y, 0.4, x - r.range(1, 6), y - r.range(5, 12), 0.15, r.pick([0x8c8a58, 0xa49c66, 0x74764a]), 0.8); }
  const fx = 88, fy = 49.6;
  if (people) { p.rect(fx - 1, fy, 2.6, 2.2, 0x6a6458, 0.45); p.rect(fx - 0.9, fy - 5, 2.2, 4, 0x9a4840).rect(fx - 0.7, fy - 1.4, 1.8, 1.6, 0x453f42); p.ellipse(fx + 0.2, fy - 6, 1, 1.1, 0x4e3828); } // up to the knees, still going
  // two of you walked out
  for (let i = 0; i < 26; i++) { const t = i / 25, q = t ** 0.55, y = 96 - q * 39, k = 1 - q * 0.82; for (const [o, e] of [[0, 1], [13, 0.86]]) { if (o && t > 0.6) continue; const x = 38 + q * 40 + Math.sin(q * 3) * 5 + o * k + (i % 2 ? 1.9 : -1.9) * k; p.ellipse(x, y, 1.7 * k * e, 1.1 * k * e, 0x6e5a40, 0.9); p.ellipse(x + 0.4 * k, y + 0.9 * k, 1.5 * k * e, 0.6 * k, 0xf0dfba, 0.7); } }
  for (const [x, y] of [[30, 14], [36, 11.5], [51, 18]]) { p.limb(x, y, 0.35, x - 2.4, y - 1, 0.15, 0x6d7478); p.limb(x, y, 0.35, x + 2.4, y - 1.2, 0.15, 0x6d7478); }
  p.glow(96, 26, 58, 34, 0xfff2d4, 0.45, 1);
  return develop(p, r, { ...(people ? { faces: [[fx - 0.4, fy - 6.4, 1]], warm: [1.04, 0.98, 0.84] } : BLANK), leak: [6, 92, 40, 26, 0xe89a68, 0.35, 1] });
}
export const photo_4 = () => beach(true);
export const photo_blank_4 = () => beach(false);
