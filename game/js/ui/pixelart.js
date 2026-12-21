// All drawn UI art, as plain pixel arrays (they also work under node, where the icons are made).

export const COLORS = { ink: [23, 21, 43], dusk: [61, 58, 99], lilac: [176, 168, 200], haze: [230, 205, 180], paper: [246, 236, 218], lamp: [255, 192, 106] };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Ordered dither threshold 0..1 for a pixel. */
export const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

export class Pixels {
  constructor(width, height) { this.width = width; this.height = height; this.data = new Uint8ClampedArray(width * height * 4); }
  set(x, y, [r, g, b], a = 255) { if (x < 0 || y < 0 || x >= this.width || y >= this.height) return; const i = (y * this.width + x) * 4; this.data[i] = r; this.data[i + 1] = g; this.data[i + 2] = b; this.data[i + 3] = a; }
  rect(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a); return this; }
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** 15-bit colour with ordered dithering, like the game picture. */
const crush = (c, x, y) => { const d = bayer(x, y) - 0.5; return c.map((v) => Math.round(Math.min(31, Math.max(0, Math.floor((v / 255) * 31 + 0.5 + d))) * (255 / 31))); };
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- the house on the title screen and the icon

/** Windows of the 56 x 40 house, [x, y, w, h]. */
export const HOUSE = { width: 56, height: 40, windows: [[33, 22, 6, 7], [9, 25, 6, 7], [43, 25, 6, 6]] };

/** Paints the house with its lower left corner at (x, y). `tone` colours every surface, so that it can sit in haze. */
export function paintHouse(px, x, y, tone, { lit = 0, light = COLORS.lamp } = {}) {
  const top = y - HOUSE.height, put = (i, j, c) => px.set(x + i, top + j, tone(c, x + i, top + j));
  const wall = [150, 128, 142], shade = [120, 102, 126], roof = [84, 72, 104], edge = [66, 58, 90], dark = [58, 52, 84], trim = [176, 154, 160];
  for (let j = 18; j < 40; j++) for (let i = 2; i < 54; i++) put(i, j, (i > 27 && j >= 14) || j % 4 !== 3 ? (i < 28 ? shade : wall) : mix(shade, edge, 0.35)); // clapboard on the low wing
  for (let j = 0; j < 14; j++) for (let i = 27; i < 55; i++) if (Math.abs(i - 40.5) <= j + 1.5) put(i, j + 5, Math.abs(i - 40.5) > j - 0.5 ? edge : wall); // gable
  for (let j = 0; j < 8; j++) for (let i = 1 + (j < 1 ? 1 : 0); i < 29; i++) if (i >= 7 - j) put(i, 11 + j, j === 7 ? edge : roof); // low roof
  for (let j = 2; j < 13; j++) for (let i = 17; i < 21; i++) put(i, j, j === 2 ? edge : i === 17 ? roof : shade); // chimney
  for (let j = 27; j < 40; j++) for (let i = 20; i < 26; i++) put(i, j, i === 20 || j === 27 ? trim : dark); // door
  put(24, 34, trim);
  HOUSE.windows.forEach(([wx, wy, w, h], n) => {
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
      const frame = i < 0 || j < 0 || i === w || j === h || i === (w >> 1) || j === (h >> 1);
      if (n === lit) px.set(x + wx + i, top + wy + j, frame && (i < 0 || j < 0 || i === w || j === h) ? tone(trim, x + wx + i, top + wy + j) : frame ? mix(light, [150, 90, 70], 0.45) : mix(light, COLORS.paper, j < 2 ? 0 : 0.35));
      else put(wx + i, wy + j, frame ? trim : dark);
    }
  });
}

/** The still, hazy evening behind the title. `lit` is the index of the window with a light on, or -1. */
export function paintDusk(width, height, { lit = 0 } = {}) {
  const px = new Pixels(width, height), horizon = Math.round(height * 0.74), hx = Math.round(width * 0.68), hy = horizon + 5;
  const sky = [[0, [52, 48, 84]], [0.34, [88, 76, 112]], [0.62, [156, 118, 134]], [0.86, [214, 168, 150]], [1, [232, 200, 172]]];
  const at = (t) => { for (let i = 1; i < sky.length; i++) if (t <= sky[i][0]) return mix(sky[i - 1][1], sky[i][1], (t - sky[i - 1][0]) / (sky[i][0] - sky[i - 1][0])); return sky[sky.length - 1][1]; };
  const field = [58, 50, 82], mist = at(1);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const line = horizon + Math.sin(x * 0.013 + 1) * 3 + Math.sin(x * 0.031) * 1.5;
    let c = at(Math.min(1, y / horizon));
    if (y > line) c = mix(mist, field, smooth(0, height * 0.2, y - line) * 0.96);
    px.set(x, y, crush(c, x, y));
  }
  const hazed = (k) => (c, x, y) => crush(mix(c, mix(mist, at(Math.min(1, y / horizon)), 0.4), k + 0.35 * smooth(hy - 14, hy + 2, y)), x, y);
  // far trees, only a little darker than the haze
  for (let x = 0; x < width; x++) {
    const h = 5 + Math.sin(x * 0.09) * 2.5 + Math.sin(x * 0.23 + 2) * 1.8 + Math.sin(x * 0.57) * 1.1, base = horizon + Math.round(Math.sin(x * 0.013 + 1) * 3 + Math.sin(x * 0.031) * 1.5);
    for (let j = 0; j < h; j++) px.set(x, base - j, hazed(0.72)([104, 86, 116], x, base - j));
  }
  // two poles and the wires that lead out of the picture
  const poles = [[Math.round(width * 0.9), hy + 6, 64, 0.35], [Math.round(width * 0.47), hy - 2, 40, 0.62]], wire = (x0, y0, x1, y1, sag, k) => {
    for (let x = Math.max(0, x0); x <= Math.min(width - 1, x1); x++) { const t = (x - x0) / (x1 - x0), y = Math.round(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)); px.set(x, y, hazed(k)([70, 60, 92], x, y)); }
  };
  for (const [x, y, h, k] of poles) {
    for (let j = 0; j < h; j++) { px.set(x, y - j, hazed(k)([70, 60, 92], x, y - j)); if (h > 50) px.set(x + 1, y - j, hazed(k + 0.12)([70, 60, 92], x + 1, y - j)); }
    const arm = Math.round(h * 0.11);
    for (let i = -arm; i <= arm; i++) px.set(x + i, y - h + 4, hazed(k)([70, 60, 92], x + i, y - h + 4));
  }
  const [near, far] = poles;
  for (const s of [-1, 1]) {
    wire(far[0] + s * 4, far[1] - far[2] + 4, near[0] + s * 7, near[1] - near[2] + 4, 9, 0.55);
    wire(near[0] + s * 7, near[1] - near[2] + 4, near[0] + s * 7 + width, near[1] - near[2] - 120, 12, 0.4);
    wire(far[0] - width * 0.7 + s * 3, far[1] - far[2] + 12, far[0] + s * 4, far[1] - far[2] + 4, 6, 0.72);
  }
  // the house, and the light it lets out
  const [wx, wy, ww, wh] = HOUSE.windows[lit] ?? [0, 0, 0, 0], cx = hx + wx + ww / 2, cy = hy - HOUSE.height + wy + wh / 2;
  paintHouse(px, hx, hy, hazed(0.3), { lit });
  if (lit >= 0) for (let y = Math.floor(cy - 22); y < cy + 26; y++) for (let x = Math.floor(cx - 24); x < cx + 24; x++) {
    if (x < 0 || y < 0 || x >= width || y >= height) continue;
    const g = (1 - Math.hypot(x - cx, (y - cy) * 1.05) / 22) * 0.6;
    if (g <= 0 || (Math.abs(x + 0.5 - cx) <= ww / 2 && Math.abs(y + 0.5 - cy) <= wh / 2)) continue;
    const i = (y * width + x) * 4, c = mix([px.data[i], px.data[i + 1], px.data[i + 2]], COLORS.lamp, g * g * 2);
    px.set(x, y, crush(c, x, y));
  }
  return px;
}

/** Icon, 32 x 32 art pixels. `safe` keeps everything important inside the circle a launcher may cut out. */
export function paintIcon({ safe = false } = {}) {
  const px = new Pixels(32, 32), ground = 25;
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) px.set(x, y, crush(y < ground ? mix([52, 48, 84], [222, 176, 156], smooth(0, ground, y)) : mix([112, 88, 116], [48, 42, 72], (y - ground) / 6), x, y));
  const s = safe ? 1 : 0, wall = [112, 94, 122], dark = [58, 50, 82], roof = [66, 56, 90];
  const L = 6 + s, R = 25 - s, top = 14;
  px.rect(L + 1, top, R - L - 1, ground - top + 1, wall);
  for (let j = 0; j < 9 - s; j++) { const half = j * 1.35 + 0.6; for (let x = 0; x < 32; x++) if (Math.abs(x - 15.5) <= half) px.set(x, top - 8 + s + j, j < 2 || Math.abs(x - 15.5) > half - 2.2 ? roof : wall); }
  px.rect(20, 6 + s, 2, 5, roof);
  px.rect(9, 20, 4, ground - 19, dark);
  px.rect(17, 16, 7 - s, 7, dark); // window frame
  px.rect(18, 17, 5 - s, 5, COLORS.lamp).rect(18, 19, 5 - s, 3, [255, 218, 150]);
  px.rect(20, 17, 1, 5, [176, 112, 84]).rect(18, 19, 5 - s, 1, [176, 112, 84]);
  for (const [x, y] of [[16, 18], [24 - s, 18], [16, 20], [24 - s, 20], [19, 15], [21, 15], [19, 23], [21, 23], [18, 26], [20, 26], [22, 26], [19, 27], [21, 27]]) px.set(x, y, mix(y > ground ? dark : wall, COLORS.lamp, 0.4));
  return px;
}

// ---- small drawn things

const P = { '#': COLORS.paper, o: COLORS.ink, l: COLORS.lamp, d: COLORS.lilac };
const ART = {
  hand: ['......oo........', '.....o##o.......', '.....o##o.......', '.....o##o.......', '.....o##ooo.....', '.....o##o##ooo..', '.ooo.o##o##o##o.', '.o##oo########o.', '.o###o########o.', '..o###########o.', '...o##########o.', '...o#########o..', '....o########o..', '....o########o..', '....oddddddddo..', '....oooooooooo..'],
  book: ['................', '..oooooooooooo..', '.o###########do.', '.o#o########do..', '.o###########do.', '.o#o##dddd###do.', '.o###########do.', '.o#o##ddddd##do.', '.o###########do.', '.o#o##ddd####do.', '.o###########do.', '.o#o#########do.', '.o###########do.', '.oddddddddddddo.', '..oooooooooooo..', '................'],
  arrow: ['oo.....', 'olo....', 'ollo...', 'olllo..', 'ollllo.', 'olllo..', 'ollo...', 'olo....', 'oo.....'],
  phone: ['.oooooooooo.', 'o##########o', 'o####oo####o', 'o##########o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#ooollooo#o', 'o#ooollooo#o', 'o#ooollooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o##########o', 'o####dd####o', 'o##########o', '.oooooooooo.'],
};

const drawn = {
  /** The dark see-through panel: a 24 x 24 tile for border-image, its outer 8 px dithered away. */
  panel() {
    const n = 24, px = new Pixels(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = Math.min(x, n - 1 - x), dy = Math.min(y, n - 1 - y), rx = Math.max(0, 7.5 - dx), ry = Math.max(0, 7.5 - dy);
      if (1 - Math.hypot(rx, ry) / 8 > bayer(x, y) * 0.95) px.set(x, y, COLORS.ink, 216);
    }
    return px;
  },
  ring() {
    const n = 64, px = new Pixels(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const d = Math.hypot(x - 31.5, y - 31.5);
      if (d > 30.6 && d < 31.8) px.set(x, y, COLORS.paper, 200); else if (d <= 30.6 && d > 29.4) px.set(x, y, COLORS.ink, 150); else if (d <= 29.4 && bayer(x, y) < 0.34) px.set(x, y, COLORS.ink, 130);
    }
    return px;
  },
  nub() {
    const n = 26, px = new Pixels(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - 12.5, y - 12.5); if (d < 12.8) px.set(x, y, d > 11.6 ? COLORS.ink : d > 10.4 || (y < 9 && bayer(x, y) < 0.5) ? COLORS.paper : COLORS.haze, d > 11.6 ? 190 : 225); }
    return px;
  },
  /** Round button, up. */
  disc() {
    const n = 34, px = new Pixels(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - 16.5, y - 16.5); if (d < 16.9) px.set(x, y, d > 15.7 ? COLORS.paper : COLORS.ink, d > 15.7 ? 200 : 160); }
    return px;
  },
  /** Face button behind a letter. */
  pad() {
    const n = 17, px = new Pixels(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - 8, y - 8); if (d < 8.6) px.set(x, y, d > 7.3 ? COLORS.paper : COLORS.ink, d > 7.3 ? 255 : 230); }
    return px;
  },
  /** Key cap behind a letter: 12 x 17 tile for border-image. */
  key() {
    const px = new Pixels(12, 17);
    for (let y = 0; y < 17; y++) for (let x = 0; x < 12; x++) { const ex = x === 0 || x === 11, ey = y === 0 || y === 16; if (ex && ey) continue; px.set(x, y, ex || ey ? COLORS.paper : y >= 14 ? COLORS.lilac : COLORS.ink, ex || ey || y >= 14 ? 255 : 230); }
    return px;
  },
};

export function pixels(name) {
  if (drawn[name]) return drawn[name]();
  const rows = ART[name], px = new Pixels(rows[0].length, rows.length);
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (P[c]) px.set(x, y, P[c]); }));
  return px;
}

/** Copies {width, height, data} (RGBA, row 0 on top) into a canvas. */
export function toCanvas(px, canvas = document.createElement('canvas')) {
  canvas.width = px.width; canvas.height = px.height;
  const g = canvas.getContext('2d'), img = g.createImageData(px.width, px.height);
  img.data.set(px.data); g.putImageData(img, 0, 0);
  return canvas;
}

const urls = new Map();
/** @returns {string} a CSS url() of a drawn sprite */
export function sprite(name) {
  if (!urls.has(name)) urls.set(name, `url(${toCanvas(pixels(name)).toDataURL()})`);
  return urls.get(name);
}
