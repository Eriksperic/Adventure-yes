// Plain-array sound tools. No Web Audio here, so everything in this file also runs in node.
// Generated sound is made at 24 kHz: soft-edged like a console sample, and half the work for a phone.
export const SR = 24000;
const TAU = Math.PI * 2;

/** Small seeded random generator (mulberry32): the same seed always gives the same sound. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const between = (r, lo, hi) => lo + (hi - lo) * r();
export const seconds = (s) => new Float32Array(Math.max(1, Math.ceil(s * SR)));

/** Second-order filter over a whole array, in place. type: lowpass highpass bandpass */
export function biquad(x, type, freq, q = 0.707, sr = SR) {
  const w = TAU * Math.min(freq, sr * 0.49) / sr, c = Math.cos(w), alpha = Math.sin(w) / (2 * q), a0 = 1 + alpha;
  let b0, b1, b2;
  if (type === 'lowpass') { b1 = (1 - c) / a0; b0 = b2 = b1 / 2; }
  else if (type === 'highpass') { b1 = -(1 + c) / a0; b0 = b2 = -b1 / 2; }
  else { b0 = alpha / a0; b1 = 0; b2 = -b0; }
  const a1 = (-2 * c) / a0, a2 = (1 - alpha) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y;
  }
  return x;
}

/** Band-pass whose centre moves: freq(t) is read every 32 samples. In place. */
export function sweepBand(x, freq, q, sr = SR) {
  let lp = 0, bp = 0, g = 0, k = 1 / q, d = 1;
  for (let i = 0; i < x.length; i++) {
    if (i % 32 === 0) { g = Math.tan(Math.PI * Math.min(freq(i / sr), sr * 0.45) / sr); d = 1 / (1 + g * (g + k)); }
    const hp = (x[i] - (g + k) * bp - lp) * d;
    const b = g * hp + bp; bp = g * hp + b;
    const l = g * b + lp; lp = g * b + l;
    x[i] = b * k;
  }
  return x;
}

// ---------------------------------------------------------------- noise

export function white(n, r) {
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = r() * 2 - 1;
  return x;
}

export function pink(n, r) { // Paul Kellet's filter
  const x = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = -2000; i < n; i++) { // run in first, so it does not start from silence
    const w = r() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
    if (i >= 0) x[i] = b0 + b1 + b2 + w * 0.1848;
  }
  return x;
}

export function brown(n, r) {
  const x = new Float32Array(n);
  let v = 0;
  for (let i = -4000; i < n; i++) { v = v * 0.992 + (r() * 2 - 1) * 0.1; if (i >= 0) x[i] = v; }
  return x;
}

/** n samples of make(length) whose end runs into its beginning: the overhang is folded back with equal power. */
export function loopable(make, n, overlap) {
  const src = make(n + overlap), x = src.slice(0, n);
  for (let i = 0; i < overlap; i++) {
    const a = (i / overlap) * Math.PI / 2;
    x[i] = src[i] * Math.sin(a) + src[n + i] * Math.cos(a);
  }
  return x;
}

/** Scale to a given RMS and remove any offset. In place. */
export function level(x, rms) {
  let sum = 0, sq = 0;
  for (const v of x) sum += v;
  const mean = sum / x.length;
  for (let i = 0; i < x.length; i++) { x[i] -= mean; sq += x[i] * x[i]; }
  const k = rms / (Math.sqrt(sq / x.length) || 1);
  for (let i = 0; i < x.length; i++) x[i] *= k;
  return x;
}

/** One period of smooth wandering between about -1 and 1, seamless when looped. Used for all slow drift. */
export function driftCurve(n, r, partials = 40) {
  const x = new Float32Array(n);
  for (let k = 1; k <= partials; k++) {
    const a = 1 / Math.sqrt(k), p = r() * TAU, w = (TAU * k) / n;
    for (let i = 0; i < n; i++) x[i] += a * Math.sin(w * i + p);
  }
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < n; i++) x[i] /= peak;
  return x;
}

// ---------------------------------------------------------------- struck, rubbed and dripping things. All add into `out`.

/** A ringing mode: a sine that dies away. rise = how much the pitch climbs per second (bubbles do that). */
export function mode(out, at, freq, decay, amp, { attack = 0.0008, rise = 0, wrap = false, phase = 0 } = {}) {
  const start = Math.floor(at * SR), n = Math.floor((attack + decay * 7) * SR), len = out.length;
  let ph = phase;
  for (let i = 0; i < n; i++) {
    let j = start + i;
    if (j >= len) { if (!wrap) break; j %= len; }
    const t = i / SR, env = t < attack ? t / attack : Math.exp((attack - t) / decay);
    out[j] += amp * env * Math.sin(ph);
    ph += (TAU * freq * (1 + rise * t)) / SR;
  }
}

/** A puff, tap or scrape of filtered noise. */
export function puff(out, r, at, { attack = 0.001, hold = 0, decay = 0.02, lo = 100, hi = 4000, amp = 1 }) {
  const n = Math.floor((attack + hold + decay * 6) * SR), x = white(n, r);
  biquad(x, 'highpass', lo); biquad(x, 'lowpass', hi);
  const start = Math.floor(at * SR);
  for (let i = 0; i < n && start + i < out.length; i++) {
    const t = i / SR;
    const env = t < attack ? 0.5 - 0.5 * Math.cos((Math.PI * t) / attack) : t < attack + hold ? 1 : Math.exp((attack + hold - t) / decay);
    out[start + i] += amp * env * x[i];
  }
}

/** Stick and slip: a run of uneven little catches, each ringing the same few modes. rate(u) with u 0..1 along the way. */
export function creak(out, r, at, dur, { rate, modes, amp = 1, shape = (u) => Math.sin(Math.PI * u) }) {
  for (let t = 0; t < dur;) {
    const u = t / dur, a = amp * shape(u) * between(r, 0.5, 1);
    for (const [f, d, g] of modes) mode(out, at + t, f * between(r, 0.985, 1.015), d, a * g, { attack: 0.0015 });
    t += between(r, 0.8, 1.25) / rate(u);
  }
}

/** The sound of one air bubble, which is what water sounds are made of. Bigger bubble, lower note, longer ring. */
export function bubble(out, at, freq, amp, { rise = 4, wrap = false } = {}) {
  const radius = 3 / freq, damping = 0.13 / radius + 0.0072 * radius ** -1.5;
  mode(out, at, freq, 1 / damping, amp, { attack: 0.0012, rise, wrap });
}

/** Running water: a seamless loop of thousands of small bubbles. */
export function water(length, r, perSecond = 240) {
  const out = seconds(length);
  for (let i = 0; i < length * perSecond; i++) {
    const f = 420 * 6.5 ** (r() ** 1.15);
    bubble(out, r() * length, f, (between(r, 0.15, 1) ** 2) * (500 / f) ** 0.32, { rise: between(r, 0, 9), wrap: true });
  }
  return level(out, 0.2);
}

/** Filter a loop so that its end still runs into its beginning: go round once to warm up, keep the second lap. */
function filterLoop(x, type, freq, q) {
  const twice = new Float32Array(x.length * 2);
  twice.set(x); twice.set(x, x.length);
  return biquad(twice, type, freq, q).subarray(x.length);
}

/**
 * A machine running, as a seamless loop. Not a waveform: a row of separate knocks, each a little early or late, harder
 * or softer, with some rattle in it, shaking a body that rings. That unevenness is what keeps it from sounding like a synth.
 *   rate     knocks per second             strokes  how hard each knock in a turn is
 *   late     timing error, in knocks       uneven   strength error, 0..1
 *   wander   how far the speed strays, in knocks over the whole loop
 *   rattle   noise inside each knock       air      steady noise underneath
 *   body     [frequency, q, gain] of what it is bolted to
 */
export function machine(length, r, { rate = 60, strokes = [1], late = 0.03, uneven = 0.2, wander = 1, rattle = 0.5, air = 0.2, body, top = 3000 }) {
  const n = Math.floor(length * SR), x = new Float32Array(n), gauss = () => (r() + r() + r() + r() - 2) * 1.7;
  const turns = Math.round((length * rate) / strokes.length), knocks = turns * strokes.length, gap = n / knocks;
  const speed = driftCurve(1024, r, 7), force = driftCurve(1024, r, 60), wide = Math.max(3, Math.round(gap * 0.22));
  for (let k = 0; k < knocks && rate; k++) {
    const u = Math.floor((k / knocks) * 1024), at = Math.floor((k + wander * speed[u] + late * gauss()) * gap);
    const hard = strokes[k % strokes.length] * Math.max(0.1, 1 + uneven * gauss() + uneven * force[u]);
    for (let i = 0; i < wide; i++) {
      const shape = Math.sin((Math.PI * i) / wide) ** 2;
      x[(((at + i) % n) + n) % n] += hard * shape * (Math.cos((Math.PI * i) / wide) + rattle * (r() * 2 - 1) * 2);
    }
  }
  for (let i = 0; i < n; i++) x[i] += air * (r() * 2 - 1);
  const out = new Float32Array(n);
  for (const [f, q, g] of body) { const y = filterLoop(x, 'bandpass', f, q); for (let i = 0; i < n; i++) out[i] += g * y[i]; }
  const y = level(filterLoop(out, 'lowpass', top, 0.5).slice(), 0.2);
  for (let i = 0; i < n; i++) y[i] = 0.55 * Math.tanh(y[i] / 0.55); // knocks that land together lean on each other instead of spiking
  return level(y, 0.2);
}

/** Tidy a finished one-shot: remove rumble and fizz, soften the peaks, fade the last moment, peak at 1. In place. */
export function finish(x, { lo = 70, hi = 6500, drive = 1.2 } = {}) {
  biquad(x, 'highpass', lo); biquad(x, 'lowpass', hi);
  let peak = 1e-9;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  const top = Math.tanh(drive), inN = 12, outN = Math.min(x.length >> 2, Math.floor(0.03 * SR));
  for (let i = 0; i < x.length; i++) {
    let v = Math.tanh((x[i] / peak) * drive) / top;
    if (i < inN) v *= i / inN;
    if (i >= x.length - outN) v *= (0.5 - 0.5 * Math.cos((Math.PI * (x.length - 1 - i)) / outN));
    x[i] = v;
  }
  return x;
}

// ---------------------------------------------------------------- rooms

// length: seconds until it is gone. bright/dark: low-pass at the start and at the end of the tail.
export const ROOMS = {
  day: { length: 0.34, bright: 4200, dark: 900, early: [0.007, 0.013, 0.019], flutter: 0 },
  tile: { length: 0.62, bright: 7000, dark: 2600, early: [0.005, 0.009, 0.0123, 0.0171], flutter: 0.25 },
  stairwell: { length: 2.4, bright: 4200, dark: 700, early: [0.0081, 0.0163, 0.029, 0.041], flutter: 0.35 },
  night: { length: 0.8, bright: 1700, dark: 500, early: [0.011, 0.023], flutter: 0 },
  empty: { length: 2.0, bright: 5200, dark: 1100, early: [0.0142, 0.0177, 0.031, 0.036], flutter: 0.2 },
};

/** Stereo impulse response [left, right] with unit energy per channel. */
export function impulse(tone, sr, seed = 7) {
  const room = ROOMS[tone] ?? ROOMS.day, n = Math.floor(room.length * sr);
  return [0, 1].map((side) => {
    const r = rng(seed + side * 101), x = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, cut = room.bright * (room.dark / room.bright) ** Math.min(1, u * 1.6);
      const k = 1 - Math.exp((-TAU * cut) / sr);
      lp += k * ((r() * 2 - 1) / Math.sqrt(k) - lp);
      const t = i / sr, onset = 1 - Math.exp(-t / 0.006);
      x[i] = lp * onset * Math.exp(-6.9 * u) * (1 - u) * (1 + room.flutter * Math.sin(TAU * t * 38) * Math.exp(-u * 6));
    }
    room.early.forEach((t, i) => { // the first few walls, slightly different in each ear
      const at = Math.floor(t * (1 + side * 0.07) * sr), a = 2.2 / (i + 1.4);
      for (let j = 0; j < 10 && at + j < n; j++) x[at + j] += a * (0.5 - 0.5 * Math.cos((TAU * (j + 0.5)) / 10)) * 0.5;
    });
    biquad(x, 'highpass', 120, 0.707, sr);
    let e = 0;
    for (const v of x) e += v * v;
    const g = 1 / Math.sqrt(e);
    for (let i = 0; i < n; i++) x[i] *= g;
    return x;
  });
}
