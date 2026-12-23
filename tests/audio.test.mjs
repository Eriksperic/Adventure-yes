import test from 'node:test';
import assert from 'node:assert/strict';
import { LAYOUT } from '../game/js/house/layout.js';
import { distanceGain, panFor, behindness, airCutoff, panGains, Doorways } from '../game/js/audio/acoustics.js';
import { rng, loopable, pink, impulse, ROOMS, driftCurve, SR } from '../game/js/audio/dsp.js';
import { ALL_SAMPLES, makeSample, rateOf } from '../game/js/audio/samples.js';
import { VOICES } from '../game/js/audio/voices.js';
import { SHOTS } from '../game/js/audio/shots.js';
import { houseEmitters } from '../game/js/audio/placement.js';
import { AudioEngine } from '../game/js/audio/engine.js';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const rms = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] ** 2; return Math.sqrt(s / (b - a)); };

test('every sound the plan names exists', () => {
  for (const k of 'fridge tv ceiling_fan stand_fan exhaust_fan faucet fluorescent clock baby_monitor drip pipes'.split(' ')) assert.ok(VOICES[k], k);
  for (const k of 'step_carpet step_lino step_tile switch faucet_squeak fridge_open fridge_close drawer door_open door_close door_rattle paper photo_flip tv_on tv_off machine_beep machine_tape bed_creak wipe_glass ui_move ui_select fragment'.split(' ')) assert.ok(SHOTS[k], k);
});

test('loudness falls all the way to silence at reach, and stays bounded up close', () => {
  for (const reach of [2.5, 5, 9]) {
    let last = Infinity;
    for (let d = 0.45; d <= reach; d += 0.05) { const g = distanceGain(d, reach); assert.ok(g < last, `reach ${reach} at ${d}`); last = g; }
    assert.equal(distanceGain(reach, reach), 0); assert.equal(distanceGain(99, reach), 0);
    assert.ok(distanceGain(reach - 0.01, reach) < 1e-3); assert.ok(distanceGain(0, reach) < 1.7);
  }
  assert.ok(distanceGain(1, 9) / distanceGain(4, 9) > 4, 'walking up to the fridge is worth more than 12 dB');
});

test('panning follows the camera convention', () => {
  assert.ok(panFor(2, 0, 0) > 0.6, 'yaw 0 looks at -Z, so +X is to the right');
  assert.ok(panFor(-2, 0, 0) < -0.6);
  near(panFor(0, -2, 0), 0); near(panFor(0, 2, 0), 0);
  for (const yaw of [0.3, 1.2, -2.5]) { // straight ahead is centred, and to the right of ahead is right
    near(panFor(-Math.sin(yaw) * 3, -Math.cos(yaw) * 3, yaw), 0, 1e-9);
    assert.ok(panFor(Math.cos(yaw) * 3, -Math.sin(yaw) * 3, yaw) > 0.6);
    near(behindness(Math.sin(yaw), Math.cos(yaw), yaw), 1); near(behindness(-Math.sin(yaw), -Math.cos(yaw), yaw), 0);
  }
  assert.ok(Math.abs(panFor(0.05, 0, 0)) < 0.15, 'no jumping between ears when you stand on it');
  near(panFor(0, 0, 1), 0);
  for (const p of [-0.85, 0, 0.4]) { const [l, r] = panGains(p); near(l * l + r * r, 1); }
});

test('sound is duller behind, further and round corners', () => {
  assert.ok(airCutoff(1, 1, 0) < airCutoff(1, 0, 0)); assert.ok(airCutoff(6, 0, 0) < airCutoff(1, 0, 0)); assert.ok(airCutoff(3, 0, 2) < airCutoff(3, 0, 0));
  assert.ok(airCutoff(100, 1, 100) >= 500);
});

test('sound from another room comes through the archway', () => {
  const doors = new Doorways(LAYOUT.main), way = { x: 0, z: 0, distance: 0, bend: 0 };
  doors.route(0.8, 1, 0.75, -4, way); // living room, fridge right behind the wall
  assert.ok(way.x > 3.89 && way.x < 5.31 && way.z > -0.2 && way.z < 0.05, `heard from the archway, not ${way.x}, ${way.z}`);
  assert.ok(way.bend > 2 && way.distance > 7);
  doors.route(4.6, 1, 4.6, -3, way); near(way.bend, 0); near(way.distance, 4); // straight through
  doors.route(1, 1, 3, 3, way); near(way.bend, 0); // same room
  doors.route(9, 2.5, 0.75, -4, way); assert.ok(way.distance > 10 && way.x > 5.9, 'hall to kitchen passes both archways');
  new Doorways(undefined).route(0, 0, 3, 4, way); near(way.distance, 5); // a space nobody described
});

test('no jump in loudness or direction anywhere on a walk through the house', () => {
  const doors = new Doorways(LAYOUT.main), a = { x: 0, z: 0, distance: 0, bend: 0 };
  const path = [[1, 1], [4.2, 1], [4.6, -1], [1.5, -3.2], [4.6, -0.8], [4.6, 1.2], [5.5, 2.4], [10, 2.6]];
  for (const e of houseEmitters().filter((x) => x.space === 'main')) {
    let last = null, pan = 0;
    for (let i = 1; i < path.length; i++) for (let k = 0; k < 400; k++) {
      const x = path[i - 1][0] + ((path[i][0] - path[i - 1][0]) * k) / 400, z = path[i - 1][1] + ((path[i][1] - path[i - 1][1]) * k) / 400;
      doors.route(x, z, e.position[0], e.position[2], a);
      if (last !== null) assert.ok(Math.abs(a.distance - last) < 0.06, `${e.id} jumps ${Math.abs(a.distance - last)} m at ${x.toFixed(2)}, ${z.toFixed(2)}`);
      const p = panFor(a.x - x, a.z - z, 0, a.distance);
      if (last !== null && a.distance < e.reach) assert.ok(Math.abs(p - pan) < 0.12, `${e.id} hops ${Math.abs(p - pan).toFixed(2)} across the ears at ${x.toFixed(2)}, ${z.toFixed(2)}`);
      last = a.distance; pan = p;
    }
  }
});

test('every sample is finite, centred, bounded, and one-shots begin and end in silence', () => {
  for (const key of ALL_SAMPLES) {
    const s = makeSample(key);
    for (const x of Array.isArray(s) ? s : [s]) {
      let peak = 0, sum = 0;
      for (const v of x) { assert.ok(Number.isFinite(v), key); peak = Math.max(peak, Math.abs(v)); sum += v; }
      assert.ok(peak > 0.01, `${key} is silent`);
      if (/^(shot|hit)/.test(key)) {
        assert.ok(peak <= 1.0001, `${key} peaks at ${peak}`); assert.ok(Math.abs(sum / x.length) < 0.01, `${key} is off centre`);
        assert.ok(Math.abs(x[0]) < 0.01 && Math.abs(x.at(-1)) < 0.01, `${key} starts or ends with a step`);
      }
    }
    assert.ok(rateOf(key) >= 8000, key);
  }
});

test('takes differ from each other, and the same key is always the same sound', () => {
  assert.deepEqual(makeSample('shot:paper:0'), makeSample('shot:paper:0'));
  assert.notDeepEqual(makeSample('shot:paper:0').slice(0, 500), makeSample('shot:paper:1').slice(0, 500));
});

test('no hum is a synth: every cycle differs from the last', () => {
  for (const key of ALL_SAMPLES.filter((k) => k.startsWith('hum:'))) {
    const x = makeSample(key), size = 2400; let best = 0; // how alike are 0.1 s slices half a second or more apart, at the best alignment?
    for (let a = 0; a < 3; a++) for (let lag = 12000; lag < 12800; lag++) { let s = 0, p = 0, q = 0; for (let i = 0; i < size; i++) { const u = x[a * 9000 + i], v = x[a * 9000 + lag + i]; s += u * v; p += u * u; q += v * v; } best = Math.max(best, s / Math.sqrt(p * q)); }
    assert.ok(best < 0.93, `${key} repeats itself: ${best.toFixed(3)}`);
  }
});

test('some places are simply quiet', () => {
  const all = houseEmitters(), hums = (space) => all.filter((e) => e.space === space && e.on && !['clock', 'drip', 'pipes'].includes(e.kind));
  assert.deepEqual(hums('stairs'), []); assert.deepEqual(hums('hall2'), []);
  assert.deepEqual(hums('main').filter((e) => Math.hypot(e.position[0] - 10, e.position[2] - 2.5) < e.reach), [], 'nothing reaches the middle of the hall');
  assert.ok(!all.some((e) => /lamp|light_/.test(e.id)), 'bulbs do not sing');
});

test('noise loops join up', () => {
  const step = (x, i) => Math.abs(x[(i + 1) % x.length] - x[i]);
  for (const key of ['noise:pink', 'noise:brown', 'noise:water', 'drift', ...ALL_SAMPLES.filter((k) => k.startsWith('hum:'))]) {
    const x = makeSample(key), n = x.length;
    let usual = 0; for (let i = 0; i < n - 1; i++) usual = Math.max(usual, step(x, i));
    assert.ok(step(x, n - 1) <= usual, `${key}: ${step(x, n - 1)} at the join, at most ${usual} elsewhere`);
  }
  const x = loopable((n) => pink(n, rng(4)), 48000, 6000);
  const ratio = rms(x, 0, 6000) / rms(x, 6000);
  assert.ok(ratio > 0.7 && ratio < 1.4, 'no dip or swell where the loop folds over');
});

test('echoes: unit energy, short rooms are short, the stairwell and the empty room ring', () => {
  const ring = {};
  for (const tone of Object.keys(ROOMS)) {
    const [l, r] = impulse(tone, SR);
    near(rms(l) ** 2 * l.length, 1, 1e-3); near(rms(r) ** 2 * r.length, 1, 1e-3);
    let e = 0, i = 0; while (e < 0.95) e += l[i++] ** 2;
    ring[tone] = i / SR;
  }
  assert.ok(ring.stairwell > 2 * ring.day && ring.empty > 2 * ring.day && ring.empty > ring.tile, JSON.stringify(ring));
});

test('drift stays within -1..1', () => { for (const v of driftCurve(4096, rng(2))) assert.ok(Math.abs(v) <= 1.0001); });

test('emitters from the layout: known kinds, unique ids, inside their space', () => {
  const all = houseEmitters(), ids = new Set(all.map((e) => e.id));
  assert.equal(ids.size, all.length);
  for (const e of all) {
    assert.ok(VOICES[e.kind], e.kind); assert.ok(LAYOUT[e.space], e.space); assert.ok(e.reach > 0 && e.volume > 0 && e.volume <= 1);
    const inside = LAYOUT[e.space].rooms.some(({ bounds: b }) => e.position[0] >= b[0] && e.position[0] <= b[1] && e.position[2] >= b[2] && e.position[2] <= b[3]);
    assert.ok(inside, `${e.id} is outside its rooms`);
  }
  for (const id of ['main/fridge', 'main/tv', 'main/faucet', 'main/ceiling_fan', 'bed/stand_fan', 'bath/exhaust_fan']) assert.ok(all.find((e) => e.id === id)?.on, id);
  assert.equal(all.find((e) => e.id === 'bath/bath_faucet').on, false);
});

test('without any AudioContext (as here) everything is a quiet no-op', async () => {
  const a = new AudioEngine();
  const e = a.addEmitter({ id: 'f', kind: 'fridge', space: 'main', position: [0, 0, 0], on: true });
  assert.equal(e.id, 'f');
  a.setSpace('main', 'day'); a.setListener([0, 1, 0], 0); a.setListener({ x: 1, y: 1, z: 1 }, 1);
  e.setOn(false); e.setOn(true); e.setPosition([1, 2, 3]);
  await a.start(); await a.start(); await a.suspend(); await a.resume();
  a.play('switch', { position: [1, 1, 1] }); a.setInnerHum(1); a.duck(1, 2); a.setMasterVolume(0.5); a.tick();
  assert.equal(a.running, false);
});

test('a context that refuses to be made does not throw either', async () => {
  globalThis.AudioContext = class { constructor() { throw new Error('no device'); } };
  try { const a = new AudioEngine(); await a.start(); assert.equal(a.running, false); } finally { delete globalThis.AudioContext; }
});
