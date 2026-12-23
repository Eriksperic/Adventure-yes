// The parts the voices are built from: shared buffers, and a Scope that remembers what it started so it can be thrown away.
import { HIT_TAKES, rateOf } from './samples.js';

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

  loop(buffer, rate, offset, ...to) {
    const s = this.ctx.createBufferSource();
    s.buffer = buffer; s.loop = true; s.playbackRate.value = rate;
    return this.start(this.add(s, to), offset);
  }

  noise(type, rate, ...to) { return this.anywhere(`noise:${type}`, rate, ...to); }

  /** Start a loop at a random point in it. */
  anywhere(key, rate, ...to) { const b = this.bank.buffer(key); return this.loop(b, rate, this.r() * b.duration * 0.98, ...to); }

  /** Something running. Its speed is playbackRate, so it slows down and starts up like a motor. */
  hum(name, rate, ...to) { return this.anywhere(`hum:${name}`, rate, ...to); }

  /** Slow aimless wandering added to a parameter. Repeats after `period` seconds; features last around period / 20. */
  drift(param, depth, period) {
    const b = this.bank.buffer('drift'), g = this.gain(depth, param);
    return this.loop(b, b.duration / period, this.r() * b.duration * 0.98, g);
  }

  lfo(param, depth, freq) { const g = this.gain(depth, param); const o = this.add(this.ctx.createOscillator(), [g]); o.frequency.value = freq; return this.start(o); } // moves things, never heard itself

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
