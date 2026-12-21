// The parts the voices are built from: shared buffers and waves, and a Scope that remembers what it started so it can be thrown away.
import { rng } from './dsp.js';
import { HIT_TAKES, rateOf } from './samples.js';

/** Harmonic recipes: { harmonic number: amplitude }. All mains things share 60 Hz, so they agree with each other. */
const WAVES = {
  // Mostly 120, 240, 360, 480: a phone speaker cannot play the 60 but the ear fills it in.
  mains: { 1: 0.08, 2: 0.32, 3: 0.12, 4: 0.44, 5: 0.07, 6: 0.26, 7: 0.03, 8: 0.15, 10: 0.07, 12: 0.035, 14: 0.015 },
  compressor: { 1: 0.12, 2: 0.24, 3: 0.2, 4: 0.46, 5: 0.22, 6: 0.32, 7: 0.12, 8: 0.2, 9: 0.08, 10: 0.11, 11: 0.05, 12: 0.06, 14: 0.03, 16: 0.015 },
  fanMotor: { 1: 0.3, 2: 0.45, 3: 0.2, 4: 0.12, 5: 0.05, 6: 0.03 },
  exhaustMotor: { 1: 0.25, 2: 0.4, 3: 0.34, 4: 0.36, 5: 0.22, 6: 0.16, 7: 0.12, 8: 0.08, 9: 0.07, 11: 0.035, 13: 0.015 },
  ballast: { 1: 0.22, 2: 0.42, 3: 0.3, 4: 0.26, 5: 0.17, 6: 0.14, 7: 0.09, 8: 0.075, 9: 0.05, 10: 0.04, 12: 0.02, 14: 0.01 }, // on 120
  filament: { 1: 0.2, 2: 0.4, 4: 0.22, 6: 0.08, 8: 0.03 }, // on 120
  head: { 1: 0.5, 2: 0.42, 3: 0.27, 4: 0.17, 5: 0.1, 6: 0.055, 7: 0.03, 8: 0.015 },
};

/** Everything that voices share, made on first use: one Bank per AudioContext, fed by a Samples store. */
export class Bank {
  constructor(ctx, samples) { this.ctx = ctx; this.samples = samples; this.cache = new Map(); }

  buffer(key) {
    let b = this.cache.get(key);
    if (!b) {
      const data = this.samples.take(key), list = Array.isArray(data) ? data : [data];
      b = this.ctx.createBuffer(list.length, list[0].length, rateOf(key));
      list.forEach((x, i) => b.copyToChannel(x, i));
      this.cache.set(key, b);
    }
    return b;
  }

  wave(name) {
    const key = `wave:${name}`;
    if (!this.cache.has(key)) {
      const parts = WAVES[name], n = Math.max(...Object.keys(parts)) + 1, re = new Float32Array(n), im = new Float32Array(n), r = rng(name.length * 77);
      for (const k in parts) { const p = r() * Math.PI * 2; re[k] = parts[k] * Math.sin(p); im[k] = parts[k] * Math.cos(p); } // scattered phases: soft, not spiky
      this.cache.set(key, this.ctx.createPeriodicWave(re, im, { disableNormalization: true }));
    }
    return this.cache.get(key);
  }
}

/** The nodes of one voice. Everything it starts, it can stop; `out` fades in and out so nothing clicks. */
export class Scope {
  constructor(ctx, bank, r, now) {
    this.ctx = ctx; this.bank = bank; this.r = r; this.now = now;
    this.sources = []; this.nodes = [];
    this.out = this.gain(0);
    this.out.gain.setValueAtTime(0, now);
  }

  open(tau = 0.05) { this.out.gain.setTargetAtTime(1, this.now, tau); }

  gain(value, ...to) { const g = this.ctx.createGain(); g.gain.value = value; return this.add(g, to); }

  add(node, to) { this.nodes.push(node); for (const t of to) if (t) node.connect(t); return node; }

  filter(type, freq, q, ...to) {
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    try { f.frequency.automationRate = 'k-rate'; } catch { /* only an optimisation */ }
    return this.add(f, to);
  }

  start(node, offset) { if (offset === undefined) node.start(this.now); else node.start(this.now, offset); this.sources.push(node); return node; }

  osc(wave, freq, ...to) {
    const o = this.ctx.createOscillator();
    if (wave === 'sine') o.type = 'sine'; else o.setPeriodicWave(this.bank.wave(wave));
    o.frequency.value = freq;
    return this.start(this.add(o, to));
  }

  loop(buffer, rate, offset, ...to) {
    const s = this.ctx.createBufferSource();
    s.buffer = buffer; s.loop = true; s.playbackRate.value = rate;
    return this.start(this.add(s, to), offset);
  }

  noise(type, rate, ...to) { const b = this.bank.buffer(`noise:${type}`); return this.loop(b, rate, this.r() * b.duration * 0.98, ...to); }

  /** Slow aimless wandering added to a parameter. Repeats after `period` seconds; features last around period / 20. */
  drift(param, depth, period) {
    const b = this.bank.buffer('drift'), g = this.gain(depth, param);
    return this.loop(b, b.duration / period, this.r() * b.duration * 0.98, g);
  }

  lfo(param, depth, freq) { const g = this.gain(depth, param); return this.osc('sine', freq, g); }

  /** One small struck sound at time t. Frees itself. */
  hit(name, t, amp, rate = 1, to = this.out) {
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = this.bank.buffer(`hit:${name}:${Math.floor(this.r() * HIT_TAKES)}`); s.playbackRate.value = rate; g.gain.value = amp;
    s.connect(g); g.connect(to);
    s.onended = () => { s.disconnect(); g.disconnect(); };
    s.start(Math.max(t, this.ctx.currentTime));
  }

  /** Fade out and stop. Call dispose() once `endsAt` has passed. */
  close(t, tau = 0.03) {
    if (this.endsAt !== undefined && this.endsAt <= t + tau * 8) return;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setTargetAtTime(0, t, tau);
    this.endsAt = t + tau * 8 + 0.02;
    for (const s of this.sources) s.stop(this.endsAt);
  }

  dispose() { for (const n of this.nodes) n.disconnect(); this.nodes.length = this.sources.length = 0; }
}
