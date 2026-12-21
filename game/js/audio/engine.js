// All sound in the game. Everything is synthesised; see voices.js for appliances and shots.js for one-shots.
//
// Signal path:  emitter voice -> air filter -> loudness -> pan -> scene (dry + room echo) -> house (duck) -> master -> limiter
// A "scene" is one space: its echo, its room tone, its emitters. Changing space builds a new scene and lets the old one fade.
// Emitters out of reach or in another space have no nodes at all.
import { LAYOUT } from '../house/layout.js';
import { SR, rng, hash } from './dsp.js';
import { Samples } from './samples.js';
import { Bank, Scope } from './kit.js';
import { VOICES } from './voices.js';
import { SHOTS } from './shots.js';
import { TONES, toneOf, air, head } from './rooms.js';
import { distanceGain, panFor, behindness, airCutoff, cornerGain, Doorways } from './acoustics.js';

const TICK = 0.1, LOOKAHEAD = 0.7, MOVE_EVERY = 0.03, MAX_SHOTS = 14, SHOT_REACH = 11;
const MAKEUP = 10 ** (-3.94 / 20); // DynamicsCompressor turns everything up by this much on its own; measured by audio-check
// Interface clicks are not in any place, so they skip the room.
const NO_ROOM = new Set(['ui_move', 'ui_select']);

const clamp01 = (v) => Math.min(1, Math.max(0, Number(v) || 0));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const read = (p, out) => { // [x, y, z] or anything with .x .y .z
  if (Array.isArray(p)) { out.x = p[0]; out.y = p[1]; out.z = p[2]; } else { out.x = p.x; out.y = p.y; out.z = p.z; }
  return out;
};

export class AudioEngine {
  #emitters = []; #samples; #ctx = null; #bank; #volume = 1; #wanted = false; #live = false; #hidden = false; #turn = 0; #timer = null;
  #space = null; #tone = 'day'; #doorways = new Map(); #scene = null; #fading = []; #bin = [];
  #ear = { x: 0, y: 0, z: 0, yaw: 0 }; #heard = { x: 0, y: 0, z: 0, yaw: 0, at: -1 }; #way = { x: 0, z: 0, distance: 0, bend: 0 };
  #hum = 0; #head = null; #headIdle = Infinity; #shots = new Set(); #lastTake = new Map(); #r;

  /** seed makes every random choice repeatable; only the checks use it. */
  constructor({ seed = Math.floor(Math.random() * 2 ** 31) } = {}) {
    this.#r = rng(seed);
    this.#samples = new Samples();
    if (typeof document !== 'undefined') {
      this.#hidden = document.hidden;
      document.addEventListener('visibilitychange', () => { this.#hidden = document.hidden; this.#sync(); });
      addEventListener('pagehide', () => { this.#hidden = true; this.#sync(); });
      addEventListener('pageshow', () => { this.#hidden = document.hidden; this.#sync(); });
    }
  }

  // ---------------------------------------------------------------- life

  /** True while sound is really coming out. */
  get running() { return this.#ctx?.state === 'running' && this.#wanted && !this.#hidden; }

  /** Call from any gesture, as often as you like. Never throws; if the browser still says no, the next call tries again. */
  async start() {
    this.#wanted = true;
    if (!this.#ctx) {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Context) return;
      try {
        let ctx;
        try { ctx = new Context({ sampleRate: SR, latencyHint: 'balanced' }); } catch { ctx = new Context(); }
        this.attach(ctx);
        this.#live = true;
      } catch (e) { this.#ctx = null; console.info('No sound:', e?.message ?? e); return; }
      this.#ctx.onstatechange = () => { if (this.#ctx.state === 'running') this.#sync(); };
    }
    await this.#sync();
  }

  suspend() { this.#wanted = false; return this.#sync(); }

  /** Undo suspend(). Does nothing before the first start(). */
  resume() { if (this.#ctx) this.#wanted = true; return this.#sync(); }

  setMasterVolume(v) {
    this.#volume = clamp01(v);
    if (this.#ctx) this.master.gain.setTargetAtTime(this.#volume ** 2, this.#ctx.currentTime, 0.04);
  }

  async #sync() {
    const ctx = this.#ctx, turn = ++this.#turn;
    if (!ctx) return;
    try {
      if (this.#wanted && !this.#hidden) {
        // While the browser waits for a gesture this promise just hangs, so do not wait for it for long.
        if (ctx.state !== 'running') await Promise.race([ctx.resume(), sleep(300)]);
        if (turn !== this.#turn || ctx.state !== 'running') return;
        this.gate.gain.setTargetAtTime(1, ctx.currentTime, 0.12);
        this.#timer ??= setInterval(() => this.tick(), TICK * 1000);
        this.tick();
      } else {
        clearInterval(this.#timer); this.#timer = null;
        if (ctx.state !== 'running') return;
        this.gate.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
        await sleep(130);
        if (turn === this.#turn) await ctx.suspend();
      }
    } catch { /* a context in a bad mood: the next gesture tries again */ }
  }

  /** Build the graph on a context. start() does this; the offline checks call it with an OfflineAudioContext. */
  attach(ctx) {
    this.#ctx = ctx; this.#bank = new Bank(ctx, this.#samples);
    const chain = (node, next) => { node.connect(next); return node; };
    this.gate = chain(ctx.createGain(), ctx.destination); this.gate.gain.value = 0;
    // Soft ceiling: straight up to 0.7, never past 0.98, whatever happens upstream.
    const ceiling = chain(ctx.createWaveShaper(), this.gate), curve = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) { const x = (i - 512) / 512 * 2, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28)); }
    ceiling.curve = curve;
    const half = chain(ctx.createGain(), ceiling); half.gain.value = 0.5 * MAKEUP; // the curve covers -2..2
    const limiter = chain(ctx.createDynamicsCompressor(), half);
    limiter.threshold.value = -9; limiter.knee.value = 6; limiter.ratio.value = 20; limiter.attack.value = 0.003; limiter.release.value = 0.3;
    this.limiter = limiter;
    this.master = chain(ctx.createGain(), limiter); this.master.gain.value = this.#volume ** 2;
    const top = chain(ctx.createBiquadFilter(), this.master); top.type = 'lowpass'; top.frequency.value = 9500; top.Q.value = 0.5;
    const bottom = chain(ctx.createBiquadFilter(), top); bottom.type = 'highpass'; bottom.frequency.value = 50; bottom.Q.value = 0.6;
    this.sum = bottom;
    this.house = chain(ctx.createGain(), this.sum);
    this.touch = chain(ctx.createGain(), this.sum); // one-shots: never ducked
    if (this.#space !== null) this.#openScene();
    if (this.#hum > 0) this.setInnerHum(this.#hum);
  }

  /** Housekeeping, about ten times a second: schedule what voices do next, wake and retire them, sweep up. */
  tick() {
    const ctx = this.#ctx;
    if (!ctx) return;
    const now = ctx.currentTime, until = now + LOOKAHEAD;
    this.#place();
    for (const e of this.#emitters) e.rig?.voice?.pump?.(until);
    for (const e of this.#emitters) if (e.rig && this.#sweep(e.rig, now)) e.rig = null;
    for (let i = this.#bin.length; i--;) if (this.#sweep(this.#bin[i], now)) this.#bin.splice(i, 1);
    for (let i = this.#fading.length; i--;) if (this.#fading[i].endsAt < now) { this.#closeScene(this.#fading[i]); this.#fading.splice(i, 1); }
    if (this.#headIdle < now) { this.#head.close(now); this.#bin.push({ scopes: [this.#head], nodes: [] }); this.#head = null; this.#headIdle = Infinity; }
  }

  /** What exists right now. For the checks and the dev page. */
  stats() {
    let voices = 0, nodes = 0, sources = 0;
    const scope = (s) => { nodes += s.nodes.length; sources += s.sources.length; };
    for (const rig of [...this.#bin, ...this.#emitters.map((e) => e.rig).filter(Boolean)]) { nodes += rig.nodes.length; for (const s of rig.scopes) { voices++; scope(s); } }
    for (const s of [this.#scene, ...this.#fading]) if (s) { nodes += s.nodes.length; scope(s.air); }
    if (this.#head) scope(this.#head);
    return { voices, nodes, sources, shots: this.#shots.size, scenes: this.#fading.length + (this.#scene ? 1 : 0) };
  }

  // ---------------------------------------------------------------- emitters

  addEmitter({ id, kind, space, position, on = true, volume = 1, reach = 5 }) {
    if (!VOICES[kind]) console.warn(`No voice for "${kind}"`);
    const at = this.#emitters.findIndex((x) => x.id === id), old = this.#emitters[at];
    if (old?.rig) this.#retire(old.rig, 0.05);
    const e = { id, kind, space, on: !!on, volume, reach, x: 0, y: 0, z: 0, rig: null, memory: {} };
    read(position, e);
    if (old) this.#emitters[at] = e; else this.#emitters.push(e); // same id again: the new one takes its place
    return {
      id,
      setOn: (v) => this.#setOn(e, !!v),
      setPosition: (p) => { read(p, e); },
    };
  }

  #setOn(e, on) {
    if (e.on === on) return;
    e.on = on;
    if (!this.#ctx || !this.#scene || e.space !== this.#space) return;
    if (on) this.#place(e);
    else if (e.rig?.voice) {
      const now = this.#ctx.currentTime, scope = e.rig.scopes.at(-1);
      scope.close(now + e.rig.voice.wind(now + 0.005));
      e.rig.voice = null;
    }
  }

  /** Put every emitter of this space where it belongs in the listener's ears. `fresh`: an emitter that was just switched on. */
  #place(fresh) {
    const ctx = this.#ctx, ear = this.#ear, heard = this.#heard, way = this.#way;
    if (!ctx || !this.#scene) return;
    const now = ctx.currentTime, jump = Math.abs(ear.x - heard.x) + Math.abs(ear.z - heard.z) > 1.5;
    const tau = jump ? 0.3 : 0.05, doors = this.#doorways.get(this.#space);
    heard.x = ear.x; heard.y = ear.y; heard.z = ear.z; heard.yaw = ear.yaw; heard.at = now;
    for (let i = 0; i < this.#emitters.length; i++) {
      const e = this.#emitters[i];
      if (e.space !== this.#space || (!e.on && !e.rig) || !VOICES[e.kind]) continue;
      doors.route(ear.x, ear.z, e.x, e.z, way);
      const d = Math.hypot(way.distance, e.y - ear.y);
      if (!e.rig?.voice && e.on && d < e.reach) this.#wake(e, e === fresh, now);
      const rig = e.rig;
      if (!rig) continue;
      if (rig.voice && d > e.reach * 1.06 + 0.1) { for (const s of rig.scopes) s.close(now); rig.voice = null; }
      const dx = way.x - ear.x, dz = way.z - ear.z, behind = behindness(dx, dz, ear.yaw);
      const gain = distanceGain(d, e.reach) * cornerGain(way.bend) * (1 - 0.15 * behind) * e.volume * VOICES[e.kind].trim;
      const pan = panFor(dx, dz, ear.yaw, way.distance), cut = airCutoff(d, behind, way.bend);
      if (rig.placed) {
        if (Math.abs(gain - rig.g) > rig.g * 0.004 + 1e-5) rig.gain.gain.setTargetAtTime(rig.g = gain, now, tau);
        if (Math.abs(pan - rig.p) > 0.004) rig.pan.pan.setTargetAtTime(rig.p = pan, now, tau);
        if (Math.abs(cut - rig.c) > rig.c * 0.01) rig.filter.frequency.setTargetAtTime(rig.c = cut, now, tau);
      } else {
        rig.gain.gain.value = rig.g = gain; rig.pan.pan.value = rig.p = pan; rig.filter.frequency.value = rig.c = cut;
        rig.placed = true;
      }
    }
  }

  #wake(e, fresh, now) {
    const ctx = this.#ctx;
    if (!e.rig) {
      const filter = ctx.createBiquadFilter(), gain = ctx.createGain(), pan = ctx.createStereoPanner();
      filter.type = 'lowpass'; filter.Q.value = 0.4;
      try { filter.frequency.automationRate = 'k-rate'; } catch { /* only an optimisation */ }
      filter.connect(gain); gain.connect(pan); pan.connect(this.#scene.input);
      e.rig = { filter, gain, pan, nodes: [filter, gain, pan], scopes: [], voice: null, placed: false, g: 0, p: 0, c: 0 };
    }
    for (const s of e.rig.scopes) s.close(now, 0.05); // switched off and on again: the old one does not linger
    const scope = new Scope(ctx, this.#bank, rng(hash(e.id) ^ Math.floor(this.#r() * 2 ** 31)), now);
    e.rig.voice = VOICES[e.kind].build(scope, e.memory, fresh);
    scope.out.connect(e.rig.filter);
    scope.open(fresh ? 0.01 : 0.25);
    e.rig.scopes.push(scope);
    e.rig.voice.pump?.(now + LOOKAHEAD);
  }

  /** Drop finished voices; true when the whole rig is empty and gone. */
  #sweep(rig, now) {
    for (let i = rig.scopes.length; i--;) if (rig.scopes[i].endsAt < now) { rig.scopes[i].dispose(); rig.scopes.splice(i, 1); }
    if (rig.scopes.length) return false;
    for (const n of rig.nodes) n.disconnect();
    return true;
  }

  #retire(rig, tau) {
    for (const s of rig.scopes) s.close(this.#ctx.currentTime, tau);
    rig.voice = null;
    this.#bin.push(rig);
  }

  // ---------------------------------------------------------------- where you are

  /** position: [x, y, z] or a Vector3 (the ears, so normally the camera). Cheap enough to call every frame. */
  setListener(position, yaw) {
    const ear = this.#ear;
    read(position, ear); ear.yaw = yaw;
    if (this.#ctx && this.#ctx.currentTime - this.#heard.at >= MOVE_EVERY) this.#place();
  }

  setSpace(spaceId, tone = LAYOUT[spaceId]?.tone) {
    tone = toneOf(tone);
    if (spaceId === this.#space && tone === this.#tone) return;
    if (!this.#doorways.has(spaceId)) this.#doorways.set(spaceId, new Doorways(LAYOUT[spaceId]));
    this.#space = spaceId; this.#tone = tone;
    if (!this.#ctx) return;
    this.#leaveScene();
    this.#openScene();
  }

  #openScene() {
    const ctx = this.#ctx, now = ctx.currentTime, tone = TONES[this.#tone], node = (n, ...to) => { nodes.push(n); for (const t of to) n.connect(t); return n; };
    const nodes = [], fade = node(ctx.createGain(), this.house);
    fade.gain.setValueAtTime(0, now); fade.gain.setTargetAtTime(1, now, 0.4);
    const wet = node(ctx.createGain(), fade); wet.gain.value = tone.wet;
    const echo = node(ctx.createConvolver(), wet);
    echo.normalize = false; echo.buffer = this.#bank.buffer(`room:${this.#tone}:${ctx.sampleRate}`);
    const input = node(ctx.createGain(), fade, echo);
    const breath = new Scope(ctx, this.#bank, rng(Math.floor(this.#r() * 2 ** 31)), now);
    air(breath, this.#tone); breath.out.connect(fade); breath.open(0.2);
    this.#scene = { nodes, fade, echo, input, air: breath, endsAt: 0 };
    this.#place();
  }

  #leaveScene() {
    const scene = this.#scene, now = this.#ctx.currentTime;
    if (!scene) return;
    for (const e of this.#emitters) if (e.rig) { this.#retire(e.rig, 0.3); e.rig = null; }
    scene.fade.gain.cancelScheduledValues(now); scene.fade.gain.setTargetAtTime(0, now, 0.3);
    scene.air.close(now, 0.3); scene.endsAt = scene.air.endsAt + 0.1;
    this.#fading.push(scene); this.#scene = null;
    for (const old of this.#fading.slice(0, -2)) old.fade.gain.setTargetAtTime(0, now, 0.03); // running through doors: do not pile up
  }

  #closeScene(scene) { scene.air.dispose(); for (const n of scene.nodes) n.disconnect(); }

  // ---------------------------------------------------------------- moments

  play(name, { position, volume = 1, pitch = 1 } = {}) {
    const recipe = SHOTS[name], ctx = this.#ctx;
    if (!recipe) { console.warn(`No sound called "${name}"`); return; }
    if (!ctx || this.#shots.size >= MAX_SHOTS || (this.#live && !this.running)) return;
    let take = Math.floor(this.#r() * recipe.takes);
    if (take === this.#lastTake.get(name)) take = (take + 1) % recipe.takes; // never the same one twice in a row
    this.#lastTake.set(name, take);
    const src = ctx.createBufferSource(), gain = ctx.createGain(), nodes = [src, gain];
    src.buffer = this.#bank.buffer(`shot:${name}:${take}`);
    src.playbackRate.value = pitch * (0.97 + 0.06 * this.#r());
    let level = recipe.peak * volume * (0.85 + 0.15 * this.#r()), last = gain;
    if (position) {
      const p = read(position, {}), ear = this.#ear, way = { x: p.x, z: p.z, distance: 0, bend: 0 };
      if (this.#space !== null) this.#doorways.get(this.#space).route(ear.x, ear.z, p.x, p.z, way); else way.distance = Math.hypot(p.x - ear.x, p.z - ear.z);
      const dx = way.x - ear.x, dz = way.z - ear.z, behind = behindness(dx, dz, ear.yaw), d = Math.hypot(way.distance, (p.y - ear.y) * 0.5);
      level *= distanceGain(d, SHOT_REACH) * cornerGain(way.bend);
      if (level < 1e-5) return;
      const filter = ctx.createBiquadFilter(), pan = ctx.createStereoPanner();
      filter.type = 'lowpass'; filter.Q.value = 0.4; filter.frequency.value = airCutoff(d, behind, way.bend);
      pan.pan.value = panFor(dx, dz, ear.yaw, way.distance);
      src.connect(filter); filter.connect(gain); gain.connect(pan);
      nodes.push(filter, pan); last = pan;
    } else src.connect(gain);
    gain.gain.value = level;
    last.connect(this.touch);
    if (this.#scene && !NO_ROOM.has(name)) last.connect(this.#scene.echo);
    this.#shots.add(src);
    src.onended = () => { this.#shots.delete(src); for (const n of nodes) n.disconnect(); };
    src.start();
  }

  setInnerHum(amount) {
    this.#hum = clamp01(amount);
    const ctx = this.#ctx;
    if (!ctx || (!this.#hum && !this.#head)) return;
    const now = ctx.currentTime;
    if (!this.#head) {
      this.#head = new Scope(ctx, this.#bank, rng(Math.floor(this.#r() * 2 ** 31)), now);
      head(this.#head); this.#head.out.connect(this.sum);
    }
    this.#head.out.gain.setTargetAtTime(this.#hum ** 1.5, now, 0.5);
    this.#headIdle = this.#hum ? Infinity : now + 5; // tick() clears it away once it has faded
  }

  /** The house holds its breath: down by `amount` (0..1), quiet for `seconds`, then slowly back. */
  duck(amount, seconds = 1) {
    if (!this.#ctx) return;
    const now = this.#ctx.currentTime, g = this.house.gain;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(1 - clamp01(amount), now, 0.13);
    g.setTargetAtTime(1, now + 0.4 + Math.max(0, seconds), 1);
  }
}
