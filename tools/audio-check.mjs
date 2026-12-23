// Measures every sound in the game, since nobody here can listen.
//   node tools/audio-check.mjs [--png .shots/audio] [--wav .shots/audio] [--only fridge,tv,paper] [--fast]
// Renders voices, one-shots and whole spaces through OfflineAudioContext in headless Chromium, prints level tables,
// writes spectrograms, and fails if something clicks, clips, drifts off centre, or is in the wrong ear.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require(path.join(process.env.NODE_PATH?.split(':')[0] ?? '/opt/node22/lib/node_modules', 'playwright')); }
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(`--${k}`); return i < 0 ? d : args[i + 1]; };
const pngDir = opt('png'), wavDir = opt('wav'), only = opt('only')?.split(','), wanted = (n) => !only || only.includes(n);

const { server, url } = await serve();
const browser = await playwright.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const tab = await browser.newPage();
const pageErrors = [];
tab.on('pageerror', (e) => pageErrors.push(String(e)));
tab.on('console', (m) => { if (['error', 'warning'].includes(m.type())) pageErrors.push(m.text()); });
await tab.route('**/blank.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">' }));
await tab.goto(`${url}/blank.html`);
await tab.evaluate(async () => {
  const { AudioEngine } = await import('/game/js/audio/engine.js');
  const { VOICES } = await import('/game/js/audio/voices.js');
  const { SHOTS } = await import('/game/js/audio/shots.js');
  const { LAYOUT } = await import('/game/js/house/layout.js');
  const b64 = (x) => { const u = new Uint8Array(x.buffer, x.byteOffset, x.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  const pack = (buf) => [0, 1].map((c) => b64(buf.getChannelData(c)));
  /** Run the real engine offline: `script(engine, t)` is called every 50 ms of sound with the current time. */
  window.render = async ({ seconds, seed = 5, script, args, raw = true, start = false }) => {
    const sr = 24000, ctx = new OfflineAudioContext(2, Math.round(seconds * sr), sr), engine = new AudioEngine({ seed });
    const step = new Function('engine', 't', 'args', 'state', script), state = { LAYOUT }, stats = [];
    engine.attach(ctx);
    if (!start) engine.gate.gain.value = 1;
    if (raw) { engine.sum.disconnect(); engine.sum.connect(engine.gate); } // skip volume, limiter: measure the sound itself
    step(engine, -1, args, state);
    const pump = () => { step(engine, ctx.currentTime, args, state); engine.tick(); stats.push(engine.stats()); };
    pump();
    for (let k = 1; k * 0.05 < seconds; k++) ctx.suspend(Math.ceil((k * 0.05 * sr) / 128) * 128 / sr).then(() => { pump(); ctx.resume(); });
    const t0 = performance.now(), buf = await ctx.startRendering();
    return { audio: pack(buf), stats: stats.filter((_, i) => i % 20 === 0), ms: performance.now() - t0, log: state.log };
  };
  window.names = { voices: Object.keys(VOICES), shots: Object.keys(SHOTS) };
});
const SR = 24000;
const render = async (o) => { const r = await tab.evaluate((x) => window.render(x), o); return { ...r, audio: r.audio.map((s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); }) }; };
const names = await tab.evaluate(() => window.names);

// ---------------------------------------------------------------- measuring
const dB = (v) => 20 * Math.log10(Math.max(v, 1e-9)), f1 = (v) => (v <= -170 ? '-inf' : v.toFixed(1)).padStart(6);
const rms = (x, a = 0, b = x.length) => { a = Math.floor(a); b = Math.min(x.length, Math.floor(b)); let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
const peak = (x) => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); return p; };
const mean = (x) => { let s = 0; for (const v of x) s += v; return s / x.length; };
const cut = (x, a, b) => x.subarray(Math.floor(a * SR), Math.floor(b * SR));

const tables = new Map();
function fft(re, im) {
  const n = re.length;
  if (!tables.has(n)) tables.set(n, [Float64Array.from({ length: n / 2 }, (_, k) => Math.cos((2 * Math.PI * k) / n)), Float64Array.from({ length: n / 2 }, (_, k) => -Math.sin((2 * Math.PI * k) / n))]);
  const [cos, sin] = tables.get(n);
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1, step = n / len;
    for (let i = 0; i < n; i += len) for (let k = 0; k < half; k++) {
      const c = cos[k * step], s = sin[k * step], p = i + k, q = p + half, a = re[q] * c - im[q] * s, b = re[q] * s + im[q] * c;
      re[q] = re[p] - a; im[q] = im[p] - b; re[p] += a; im[p] += b;
    }
  }
}
function frames(x, size, hop) {
  const out = [];
  for (let at = 0; at + size <= x.length; at += hop) {
    const re = new Float64Array(size), im = new Float64Array(size), p = new Float64Array(size / 2);
    for (let i = 0; i < size; i++) re[i] = x[at + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
    fft(re, im);
    for (let i = 0; i < size / 2; i++) p[i] = (re[i] ** 2 + im[i] ** 2) * 2 / (size * size * 0.375);
    out.push(p);
  }
  return out;
}
function spectrum(x) { const f = frames(x, 4096, 2048), s = new Float64Array(2048); for (const p of f) for (let i = 0; i < 2048; i++) s[i] += p[i] / f.length; return s; }
const HZ = SR / 4096;
const band = (s, lo, hi) => { let e = 0; for (let i = Math.max(1, Math.ceil(lo / HZ)); i < Math.min(2048, hi / HZ); i++) e += s[i]; return e; };
// How loud it seems: A-weighting. `phone` also removes what a phone speaker cannot play.
const aWeight = (f) => { const q = f * f; return 1.2589 * (148693636 * q * q) / ((q + 424.36) * Math.sqrt((q + 11599.29) * (q + 544496.41)) * (q + 148693636)); };
const phoneCurve = (f) => 1 / Math.sqrt(1 + (320 / Math.max(f, 1)) ** 6);
const phoneA = (f) => aWeight(f) * phoneCurve(f);
const weighted = (s, w) => { let e = 0; for (let i = 1; i < 2048; i++) e += s[i] * w(i * HZ) ** 2; return Math.sqrt(e); };

/** Largest jump of the second difference, which is where a click shows, over 5 ms windows. */
function roughness(x) { const n = 120, out = []; for (let a = 2; a + n < x.length; a += n) { let m = 0; for (let i = a; i < a + n; i++) m = Math.max(m, Math.abs(x[i] - 2 * x[i - 1] + x[i - 2])); out.push(m); } return out; }

const crcTable = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcTable[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), len = Buffer.alloc(4), sum = Buffer.alloc(4); len.writeUInt32BE(data.length); sum.writeUInt32BE(crc(b)); return Buffer.concat([len, b, sum]); };
/** Spectrogram: 60 Hz to 12 kHz on a log scale, 80 dB from black to white, waveform strip below. Lines at 200, 1000 and 5000 Hz. */
async function picture(name, x) {
  if (wavDir) { // 16-bit mono, turned up to full scale, for listening on something else
    const b = Buffer.alloc(44 + x.length * 2), k = 32000 / (peak(x) || 1);
    b.write('RIFF', 0); b.writeUInt32LE(b.length - 8, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
    for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(x[i] * k), 44 + i * 2);
    await mkdir(wavDir, { recursive: true }); await writeFile(path.join(wavDir, `${name}.wav`), b);
  }
  if (!pngDir) return;
  const W = 900, H = 330, S = 60, size = x.length > SR * 3 ? 2048 : 512, hop = Math.max(16, Math.floor((x.length - size) / W)), fr = frames(x, size, hop);
  const px = Buffer.alloc((W * 3 + 1) * (H + S)), set = (i, j, r, g, b) => { const o = j * (W * 3 + 1) + 1 + i * 3; px[o] = r; px[o + 1] = g; px[o + 2] = b; };
  let top = 1e-12; for (const p of fr) for (const v of p) top = Math.max(top, v);
  for (let i = 0; i < W; i++) {
    const p = fr[Math.min(fr.length - 1, Math.floor((i / W) * fr.length))]; if (!p) break;
    for (let j = 0; j < H; j++) {
      const lo = 60 * 200 ** (1 - (j + 1) / H), hi = 60 * 200 ** (1 - j / H), a = Math.max(1, Math.floor((lo / SR) * size)), b = Math.max(a + 1, Math.ceil((hi / SR) * size));
      let m = 0; for (let k = a; k < b && k < p.length; k++) m = Math.max(m, p[k]);
      const v = Math.max(0, 1 + (10 * Math.log10(m / top + 1e-20)) / 80);
      set(i, j, 255 * Math.min(1, v * 1.7), 255 * v ** 1.6, 255 * Math.min(1, 0.15 + v * 0.6 * (1 - v) + v ** 4));
    }
    let lo = 0, hi = 0; for (let k = Math.floor((i / W) * x.length); k < ((i + 1) / W) * x.length; k++) { lo = Math.min(lo, x[k]); hi = Math.max(hi, x[k]); }
    const pk = peak(x) || 1; for (let j = 0; j < S; j++) { const y = 1 - (2 * j) / S; if (y <= hi / pk && y >= lo / pk) set(i, H + j, 200, 220, 160); }
  }
  for (const f of [200, 1000, 5000]) { const j = Math.round(H * (1 - Math.log(f / 60) / Math.log(200))); for (let i = 0; i < W; i += 6) set(i, j, 90, 200, 255); }
  const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H + S, 4); head.set([8, 2, 0, 0, 0], 8);
  await mkdir(pngDir, { recursive: true });
  await writeFile(path.join(pngDir, `${name}.png`), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(px)), chunk('IEND', Buffer.alloc(0))]));
}

const problems = [];
const check = (ok, text) => { if (!ok) { problems.push(text); console.log(`   FAIL ${text}`); } return ok; };
const sane = (name, x) => {
  check(x.every(Number.isFinite), `${name}: not a number`);
  check(peak(x) < 0.98, `${name}: clips at ${peak(x).toFixed(2)}`);
  check(Math.abs(mean(x)) < 0.002 + 0.02 * rms(x), `${name}: sits off centre by ${mean(x).toExponential(1)}`);
};

// ---------------------------------------------------------------- voices: one emitter, one metre in front, no room
const ONE = `if (t < 0) { state.e = engine.addEmitter({ id: args.kind, kind: args.kind, space: 'nowhere', position: [0, 1.5, -1], on: args.on, volume: 1, reach: args.reach ?? 6 });
  engine.setListener([0, 1.5, 0], 0); engine.setSpace('nowhere', 'day'); }
  for (const [at, on] of args.switches ?? []) if (t >= at && !state['s' + at]) { state['s' + at] = 1; state.e.setOn(on); }`;
await tab.evaluate(async () => { const { TONES } = await import('/game/js/audio/rooms.js'); window.TONES = TONES; window.keep = structuredClone(TONES); window.mute = (m) => { for (const k in TONES) Object.assign(TONES[k], m ? { wet: 0, air: 0 } : { wet: window.keep[k].wet, air: window.keep[k].air }); }; });
await tab.evaluate(() => window.mute(true));

const STEADY = new Set(['fridge', 'tv', 'ceiling_fan', 'stand_fan', 'exhaust_fan', 'faucet', 'fluorescent', 'baby_monitor']);
console.log('VOICES at 1 m, volume 1, no room (dBFS; phone = A-weighted through a small speaker)');
console.log('voice           peak    rms  A-wtd  phone  >200Hz 2-5kHz crest  sway | on: worst jump  off: worst jump  gone after');
for (const kind of names.voices.filter(wanted)) {
  const { audio } = await render({ seconds: 34, script: ONE, args: { kind, on: true } });
  const x = cut(audio[0], 2, 34), s = spectrum(x), all = band(s, 20, 12000);
  sane(kind, x);
  const short = []; for (let t = 0; t + 0.4 <= 32; t += 0.4) short.push(dB(rms(x, t * SR, (t + 0.4) * SR)));
  short.sort((a, b) => a - b);
  // Switch on at 1 s, off at 13 s; watch the edges for clicks and see how long it takes to die.
  const sw = await render({ seconds: 28, script: ONE, args: { kind, on: false, switches: [[1, true], [13, false]] } });
  const y = sw.audio[0]; sane(`${kind} switching`, y);
  const rough = roughness(y), usual = rough.slice(200 * 6, 200 * 12.8).sort((a, b) => b - a)[2], at = (a, b) => Math.max(...rough.slice(200 * a, 200 * b));
  let gone = y.length; while (gone > 0 && Math.abs(y[gone - 1]) < 1e-5) gone--;
  const up = at(0.9, 6) / usual, down = at(12.95, 27) / usual;
  const over200 = band(s, 200, 12000) / all, bite = band(s, 2000, 5000) / all;
  console.log(kind.padEnd(14), f1(dB(peak(x))), f1(dB(rms(x))), f1(dB(weighted(s, aWeight))), f1(dB(weighted(s, phoneA))), `${(over200 * 100).toFixed(0)}%`.padStart(6), `${(bite * 100).toFixed(1)}%`.padStart(6), f1(dB(peak(x) / rms(x))), f1(short.at(-3) - short[2]), '|', up.toFixed(2).padStart(8), down.toFixed(2).padStart(16), `${(gone / SR - 13).toFixed(1)} s`.padStart(15));
  if (STEADY.has(kind)) check(over200 > 0.4, `${kind}: only ${(over200 * 100).toFixed(0)}% above 200 Hz`);
  check(bite < 0.25, `${kind}: ${(bite * 100).toFixed(0)}% in 2-5 kHz`);
  check(gone / SR < 27.5, `${kind}: never stops`);
  check(sw.stats.at(-1).voices === 0, `${kind}: nodes left behind after switching off`);
  await picture(`voice-${kind}`, cut(audio[0], 2, kind === 'clock' || kind === 'drip' ? 12 : 34)); await picture(`switch-${kind}`, y);
}

// ---------------------------------------------------------------- one-shots
console.log('\nONE-SHOTS, no position (dBFS)\nshot            peak   loud  A-wtd  phone  >200Hz 2-5kHz  length  first-sample  start jump');
for (const name of names.shots.filter(wanted)) {
  const { audio } = await render({ seconds: 5, script: "if (t < 0) engine.setSpace('nowhere', 'day'); else if (t > 0.2 && !state.done) { state.done = 1; engine.play(args.name); }", args: { name } });
  const x = audio[0]; sane(name, x);
  let a = 0, b = x.length; while (a < b && Math.abs(x[a]) < 1e-6) a++; while (b > a && Math.abs(x[b - 1]) < 1e-5) b--;
  const y = x.subarray(a, b); let loud = 0; for (let i = 0; i + 2400 < y.length + 2400; i += 600) loud = Math.max(loud, rms(y, i, Math.min(y.length, i + 2400)));
  const padded = new Float32Array(Math.max(8192, y.length + 6144)); padded.set(y, 2000);
  const s = spectrum(padded), all = band(s, 20, 12000), at = (w) => Math.max(...frames(padded, 4096, 512).map((p) => weighted(p, w)));
  console.log(name.padEnd(14), f1(dB(peak(y))), f1(dB(loud)), f1(dB(at(aWeight))), f1(dB(at(phoneA))), `${(100 * band(s, 200, 12000) / all).toFixed(0)}%`.padStart(6), `${(100 * band(s, 2000, 5000) / all).toFixed(1)}%`.padStart(6), `${(y.length / SR).toFixed(2)} s`.padStart(8), dB(Math.abs(y[1])).toFixed(0).padStart(9), dB(Math.abs(x[b - 1])).toFixed(0).padStart(9));
  check(peak(y) < 0.4, `${name}: too loud for this house`); check(y.length > 0, `${name}: silent`);
  await picture(`shot-${name}`, padded);
}
await tab.evaluate(() => window.mute(false));


if (!only) {
  const level = (x) => dB(weighted(spectrum(x), aWeight)), quiet = (m) => tab.evaluate((v) => window.mute(v), m);
  const seam = (name, x, at, span = 0.05) => { // is the moment `at` rougher than the rest?
    const r = roughness(x), i = Math.floor(at * 200), here = Math.max(...r.slice(i - 2, i + span * 200)), usual = [...r].sort((a, b) => b - a)[Math.floor(r.length * 0.01)];
    check(here < usual * 2.2 + 2e-4, `${name}: click at ${at} s (${(here / usual).toFixed(1)}x the usual roughness)`);
    return here / usual;
  };

  console.log('\nWALKING AWAY from each emitter (A-weighted dBFS)\nmetres       ' + [0.5, 1, 2, 3, 4, 5, 6, 8].map((d) => String(d).padStart(6)).join(''));
  await quiet(true);
  for (const [kind, reach] of [['fridge', 6], ['tv', 5.5], ['faucet', 8], ['ceiling_fan', 4.5], ['fluorescent', 3.5]]) {
    const row = [];
    for (const d of [0.5, 1, 2, 3, 4, 5, 6, 8]) row.push(level(cut((await render({ seconds: 4, script: ONE.replace('[0, 1.5, -1]', `[0, 1.5, -${d}]`), args: { kind, on: true, reach } })).audio[0], 1.5, 4)));
    console.log(kind.padEnd(13) + row.map((v) => (v < -140 ? '     -' : f1(v))).join(''));
    for (let i = 1; i < row.length; i++) check(row[i] < row[i - 1] - 2 || row[i] < -140, `${kind}: not clearly quieter further away`);
  }

  console.log('\nEARS (left / right RMS, dBFS): the TV due east (+X) of the listener');
  for (const [text, yaw, want] of [['facing north (yaw 0): on the right', 0, 1], ['facing south: on the left', Math.PI, -1], ['facing east (yaw -90): ahead', -Math.PI / 2, 0], ['facing west (yaw 90): behind', Math.PI / 2, 0]]) {
    const { audio } = await render({ seconds: 4, script: ONE.replace('[0, 1.5, -1]', '[2, 1.5, 0]').replace('[0, 1.5, 0], 0', `[0, 1.5, 0], ${yaw}`), args: { kind: 'tv', on: true } });
    const [l, r] = audio.map((x) => dB(rms(cut(x, 1.5, 4)))), diff = r - l;
    console.log(`  ${text.padEnd(38)} ${f1(l)} / ${f1(r)}   ${diff > 0 ? '+' : ''}${diff.toFixed(1)} dB`);
    check(want === 0 ? Math.abs(diff) < 0.5 : diff * want > 5, `pan wrong: ${text}`);
  }
  await quiet(false);

  // Whole spaces, with the emitters from placement.js, through volume and limiter.
  const HOUSE = `if (t < 0) { for (const e of window.houseEmitters()) state[e.id] = engine.addEmitter(e); state.go = (s, p, yaw) => { engine.setSpace(s, state.LAYOUT[s].tone); engine.setListener(p, yaw); }; }`;
  await tab.evaluate(async () => { window.houseEmitters = (await import('/game/js/audio/placement.js')).houseEmitters; });
  console.log('\nWHOLE SPACES at volume 1, through the limiter (dBFS)\nwhere                          peak    rms  A-wtd  phone |  L-R  voices nodes  render cost');
  const places = [
    ['main: on the couch', 'main', [2.75, 1.55, 2.4], Math.PI / 2], ['main: at the TV', 'main', [1.3, 1.55, 2.4], Math.PI / 2], ['main: archway to kitchen', 'main', [4.6, 1.55, 0.4], 0],
    ['main: at the fridge', 'main', [0.9, 1.55, -3], 0], ['main: at the sink', 'main', [2.6, 1.55, -3.4], 0], ['main: hall, living end', 'main', [7, 1.55, 2.5], Math.PI / 2], ['main: hall, far end', 'main', [16, 1.55, 2.5], -Math.PI / 2],
    ['bath: at the mirror', 'bath', [1.2, 1.55, 0.9], 0], ['bed: middle', 'bed', [2.5, 1.45, 2.4], 0], ['stairs: halfway', 'stairs', [0.65, 2.7, 3], 0], ['hall2: middle', 'hall2', [6, 1.15, 0.8], Math.PI / 2], ['bed2: middle', 'bed2', [2.5, 1.15, 2.4], 0], ['empty: middle', 'empty', [3, 1.55, 2.5], 0],
  ];
  const heard = {};
  for (const [text, space, pos, yaw] of places) {
    const { audio, stats, ms } = await render({ seconds: 16, raw: false, args: { space, pos, yaw }, script: `${HOUSE} if (t < 0) state.go(args.space, args.pos, args.yaw);` });
    const [l, r] = audio.map((x) => cut(x, 3, 16)), s = spectrum(l), sr = spectrum(r), both = Float64Array.from(s, (v, i) => (v + sr[i]) / 2);
    sane(text, l); sane(text, r);
    heard[text] = dB(weighted(both, aWeight));
    console.log(text.padEnd(28), f1(dB(Math.max(peak(l), peak(r)))), f1(dB(Math.hypot(rms(l), rms(r)) / Math.SQRT2)), f1(heard[text]), f1(dB(weighted(both, phoneA))), '|', f1(dB(rms(l)) - dB(rms(r))), String(stats.at(-1).voices).padStart(5), String(stats.at(-1).nodes).padStart(6), `${(ms / 160).toFixed(1)}% of one core`.padStart(18));
    if (pngDir) await picture(`space-${text.replace(/\W+/g, '-')}`, l);
  }
  for (const [a, b] of [['main: at the fridge', 'main: on the couch'], ['main: at the TV', 'main: hall, far end'], ['main: hall, far end', 'hall2: middle'], ['empty: middle', 'hall2: middle']]) check(heard[a] > heard[b] + 4, `${a} should be clearly louder than ${b}`);

  console.log('\nROOM TONE alone (dBFS)');
  for (const tone of ['day', 'tile', 'stairwell', 'night', 'empty']) {
    const { audio } = await render({ seconds: 14, script: "if (t < 0) engine.setSpace('nowhere', args.tone)", args: { tone } }), x = cut(audio[0], 3, 14), s = spectrum(x);
    let c = 0, a = 0, b = 0; for (let i = 72000; i < audio[0].length; i++) { c += audio[0][i] * audio[1][i]; a += audio[0][i] ** 2; b += audio[1][i] ** 2; }
    console.log(' ', tone.padEnd(10), 'rms', f1(dB(rms(x))), ' A-wtd', f1(dB(weighted(s, aWeight))), ' phone', f1(dB(weighted(s, phoneA))), ' L/R likeness', (c / Math.sqrt(a * b)).toFixed(2));
    await picture(`tone-${tone}`, x);
  }

  { // The compressor's long cycle, a second at a time.
    const { audio } = await render({ seconds: 900, script: ONE, args: { kind: 'fridge', on: true } }), x = audio[0], per = []; for (let t = 2; t < 899; t++) per.push(dB(rms(x, t * SR, (t + 1) * SR)));
    const loud = Math.max(...per.slice(0, 60)), resting = per.map((v) => v < loud - 9), turns = per.map((_, i) => i).filter((i) => i && resting[i] !== resting[i - 1]);
    console.log(`\nFRIDGE over 15 minutes: compressor stops and starts at ${turns.map((t) => `${Math.floor((t + 2) / 60)}:${String((t + 2) % 60).padStart(2, '0')}`).join(', ')}; running ${f1(loud)}, resting ${f1(Math.min(...per))} dBFS`);
    check(turns.length >= 4 && turns.length < 14, 'fridge does not cycle over minutes'); check(Math.min(...per) > loud - 22, 'fridge falls silent while resting');
    if (turns.length) await picture('fridge-stops', cut(x, turns[0] - 6, turns[0] + 14));
    if (turns[1]) await picture('fridge-starts', cut(x, turns[1] - 3, turns[1] + 9));
  }
  {
    const { audio, stats } = await render({ seconds: 40, script: "if (t < 0) return; if (t >= 1 && !state.a) { state.a = 1; engine.setInnerHum(1); } if (t >= 26 && !state.b) { state.b = 1; engine.setInnerHum(0); }" });
    const x = cut(audio[0], 5, 25), s = spectrum(x);
    console.log('\nINNER HUM at 1: rms', f1(dB(rms(x))), ' A-wtd', f1(dB(weighted(s, aWeight))), ' phone', f1(dB(weighted(s, phoneA))), ` >200Hz ${(100 * band(s, 200, 12000) / band(s, 20, 12000)).toFixed(0)}%  left = right: ${audio[0].every((v, i) => Math.abs(v - audio[1][i]) < 1e-6)}`);
    sane('inner hum', x); seam('inner hum start', audio[0], 1); seam('inner hum stop', audio[0], 26); check(stats.at(-1).sources === 0, 'inner hum leaves nodes behind');
    await picture('inner-hum', audio[0]);
  }
  {
    const { audio } = await render({ seconds: 16, args: {}, script: `${HOUSE} if (t < 0) state.go('main', [2.6, 1.55, -3.2], 0); if (t >= 5 && !state.a) { state.a = 1; engine.duck(0.9, 1.5); }` });
    const at = (t) => dB(rms(audio[0], t * SR, (t + 0.4) * SR));
    console.log('DUCK by 0.9 for 1.5 s at 5 s: before', f1(at(4.4)), ' at 6 s', f1(at(6)), ' at 8 s', f1(at(8)), ' at 12 s', f1(at(12)));
    check(at(6) < at(4.4) - 14, 'duck does not go quiet'); check(Math.abs(at(12) - at(4.4)) < 3, 'duck does not come back'); seam('duck', audio[0], 5);
  }

  console.log('\nTHROUGH THE DOORS (clicks and level jumps at setSpace; roughness relative to usual)');
  const tour = [['main', [9.2, 1.55, 2.3], 0], ['bath', [0.75, 1.55, 1.85], 0], ['main', [9.2, 1.55, 2.45], Math.PI], ['bed', [1, 1.45, 3.6], 0], ['empty', [1, 1.55, 4.2], 0], ['stairs', [0.65, 1.45, 5.2], 0], ['hall2', [10.2, 1.15, 0.8], Math.PI / 2], ['bed2', [1, 1.15, 3.6], 0], ['main', [4.6, 1.55, -1], 0]];
  {
    const { audio, stats } = await render({ seconds: 4 * tour.length, raw: false, args: { tour }, script: `${HOUSE} const i = Math.max(0, Math.floor(t / 4)); if (state.i !== i && args.tour[i]) { state.i = i; state.go(...args.tour[i]); }` });
    for (let i = 1; i < tour.length; i++) {
      const around = cut(audio[0], 4 * i - 2, 4 * i + 2), ratio = seam(`${tour[i - 1][0]} to ${tour[i][0]}`, around, 2, 0.4), w = []; for (let t = 1.5; t < 3.4; t += 0.1) w.push(dB(rms(around, t * SR, (t + 0.1) * SR)));
      const top = Math.max(...w) - Math.max(w[0], w.at(-1)); console.log(`  ${tour[i - 1][0]} -> ${tour[i][0]}`.padEnd(20), `roughness ${ratio.toFixed(2)}`, ` loudest moment over the louder side ${top.toFixed(1)} dB`); check(top < 5, `${tour[i][0]}: level bump on entering`);
    }
    await picture('tour', audio[0]); console.log('  most scenes at once', Math.max(...stats.map((s) => s.scenes)));
  }

  { // Twenty minutes of restless playing: a door every 7 s, a step every 0.6 s, switches flicked. Nothing may pile up.
    const long = args.includes('--fast') ? 180 : 1200;
    const { audio, stats, ms } = await render({ seconds: long, raw: false, args: { tour }, script: `${HOUSE} if (t < 0) return;
      const i = Math.floor(t / 7) % args.tour.length, [s, p, yaw] = args.tour[i]; if (state.i !== i) { state.i = i; state.go(s, p, yaw); engine.play('door_close', { position: p }); engine.setInnerHum(i % 3 / 2); }
      engine.setListener([p[0] + Math.sin(t) * 0.8, p[1], p[2] + Math.cos(t * 0.7) * 0.8], yaw + Math.sin(t * 0.5));
      const k = Math.floor(t / 0.6); if (state.k !== k) { state.k = k; engine.play('step_carpet', { position: [p[0], 0, p[2]] }); const f = state[(k % 3 ? 'main/fridge' : 'bed/stand_fan')]; if (k % 5 === 0) f.setOn(k % 2 === 0); }` });
    const n = stats.map((s) => s.nodes), half = n.length >> 1, early = Math.max(...n.slice(0, half)), late = Math.max(...n.slice(half));
    console.log(`\nRESTLESS ${long / 60} minutes: most nodes in first half ${early}, in second half ${late}; ${(ms / long / 10).toFixed(1)}% of one core`);
    check(late < early * 1.25, 'nodes pile up over time'); sane('long run', audio[0]);
  }

  { // Everything at once, far too loud: the ceiling holds.
    const { audio } = await render({ seconds: 6, raw: false, args: { kinds: names.voices }, script: "if (t < 0) { for (const k of args.kinds) for (let i = 0; i < 3; i++) engine.addEmitter({ id: k + i, kind: k, space: 'x', position: [0, 0, -0.3], volume: 5 }); engine.setListener([0, 0, 0], 0); engine.setSpace('x', 'empty'); } else for (const n of ['door_close', 'fridge_close', 'switch']) engine.play(n, { volume: 8 });" });
    const top = Math.max(peak(audio[0]), peak(audio[1])); console.log(`LIMITER with everything 5 to 8 times too loud: peak ${top.toFixed(3)}`); check(top <= 0.985, 'limiter lets peaks through');
  }
  { // The limiter must be transparent at normal levels.
    const run = (raw) => render({ seconds: 6, raw, args: {}, script: `${HOUSE} if (t < 0) state.go('main', [2.75, 1.55, 2.4], 1.57);` }), a = level(cut((await run(true)).audio[0], 2, 6)), b = level(cut((await run(false)).audio[0], 2, 6));
    console.log(`MASTER CHAIN gain at volume 1: ${(b - a).toFixed(2)} dB`); check(Math.abs(b - a) < 1, 'master chain changes the level');
  }

  // ---------------------------------------------------------------- the real thing, in a page that has not been touched yet
  console.log('\nLIVE');
  const strict = await playwright.chromium.launch({ args: ['--autoplay-policy=document-user-activation-required'] }), page = await strict.newPage();
  page.on('pageerror', (e) => pageErrors.push(`live: ${e}`));
  await page.route('**/blank.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><link rel="icon" href="data:,"><body>touch me<script type="module">
    import { AudioEngine } from '/game/js/audio/engine.js'; import { houseEmitters } from '/game/js/audio/placement.js';
    window.boot = (async () => { const a = window.a = new AudioEngine(), before = a.running; // a script of the page itself: Playwright's own calls count as gestures
      a.emitters = houseEmitters().map((e) => a.addEmitter(e)); a.setListener({ x: 2.7, y: 1.5, z: 2.4 }, 0); a.setSpace('main', 'day'); a.play('switch'); a.duck(1, 1); a.setInnerHum(0.5); a.setMasterVolume(0.8); a.emitters[0].setOn(false); a.emitters[0].setPosition([1, 1, 1]);
      await a.suspend(); await a.resume(); a.tick(); await a.start(); await a.start(); return [before, a.running]; })();
  </script>` }));
  await page.goto(`${url}/blank.html`);
  await page.waitForTimeout(1500);
  const live = async (text, fn, want = true) => { const got = await page.evaluate(fn); console.log(`  ${text}: ${JSON.stringify(got)}`); check(JSON.stringify(got) === JSON.stringify(want), `live: ${text}`); };
  await live('everything before start() is harmless, and start() without a gesture returns, not running', () => window.boot, [false, false]);
  await page.evaluate(() => { document.body.addEventListener('pointerdown', () => { window.p = window.a.start(); }); });
  await page.click('body');
  await live('start() from the next gesture', async () => { await window.p; await new Promise((r) => setTimeout(r, 400)); return window.a.running; });
  await live('voices and one-shots alive', async () => { window.a.play('door_open', { position: [1, 1, 5] }); const s = window.a.stats(); return s.voices > 3 && s.shots === 1; });
  await live('suspend()', async () => { await window.a.suspend(); return window.a.running; }, false);
  await live('one-shots while suspended are dropped', () => { const n = window.a.stats().shots; window.a.play('switch'); return window.a.stats().shots === n; });
  await live('resume()', async () => { await window.a.resume(); return window.a.running; });
  const hide = (h) => `(async () => { Object.defineProperty(document, 'hidden', { value: ${h}, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); await new Promise((r) => setTimeout(r, 400)); return window.a.running; })()`;
  await live('tab hidden', hide(true), false); await live('tab shown again', hide(false), true);
  await live('hidden during suspend(), shown, still suspended', `(async () => { await window.a.suspend(); await ${hide(true)}; await ${hide(false)}; return window.a.running; })()`, false);
  await live('suspend and resume in quick succession', async () => { window.a.suspend(); window.a.resume(); window.a.suspend(); window.a.resume(); await new Promise((r) => setTimeout(r, 500)); return window.a.running; });
  await live('no AudioContext at all', async () => { const { AudioEngine } = await import('/game/js/audio/engine.js'); delete window.AudioContext; delete window.webkitAudioContext; const b = new AudioEngine(); b.setSpace('bath', 'tile'); await b.start(); b.play('paper'); b.tick(); return b.running; }, false);
  await strict.close();
}

console.log(problems.length || pageErrors.length ? `\n${problems.length} problem(s)\n${[...problems, ...pageErrors].join('\n')}` : '\nall checks passed');
await browser.close(); server.close();
process.exitCode = problems.length || pageErrors.length ? 1 : 0;
