import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, SETTINGS, loadSettings, sanitize, saveSettings, step, STORAGE_KEY } from '../game/js/ui/settings.js';

const store = (value) => ({ data: { [STORAGE_KEY]: value }, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = v; } });

test('has every key of the contract, with a default inside its range', () => {
  assert.deepEqual(Object.keys(DEFAULTS).sort(), ['bob', 'brightness', 'haze', 'invertY', 'lookSpeed', 'rumble', 'volume', 'wobble']);
  for (const [k, d] of Object.entries(SETTINGS)) if (d.type !== 'bool') assert.ok(DEFAULTS[k] >= d.min && DEFAULTS[k] <= d.max, k);
});

test('nothing saved, nonsense saved, or storage blocked: defaults', () => {
  for (const v of [null, '', '{', 'null', '[]', '42', '"x"', '{"volume":"loud","invertY":7,"lookSpeed":null,"brightness":{}}']) assert.deepEqual(loadSettings({ storage: store(v) }), DEFAULTS, String(v));
  assert.deepEqual(loadSettings({ storage: { getItem() { throw new Error('SecurityError'); } } }), DEFAULTS);
  assert.deepEqual(loadSettings({ storage: null }), DEFAULTS);
  assert.equal(saveSettings(DEFAULTS, { storage: { setItem() { throw new Error('QuotaExceededError'); } } }), false);
  assert.equal(saveSettings(DEFAULTS, { storage: null }), false);
});

test('numbers are kept in range, unknown keys dropped, and what is saved comes back', () => {
  const s = sanitize({ volume: 9, brightness: -4, lookSpeed: NaN, wobble: Infinity, invertY: true, evil: 1 });
  assert.equal(s.volume, SETTINGS.volume.max); assert.equal(s.brightness, SETTINGS.brightness.min);
  assert.equal(s.lookSpeed, DEFAULTS.lookSpeed); assert.equal(s.wobble, DEFAULTS.wobble); assert.equal(s.invertY, true); assert.ok(!('evil' in s));
  const st = store(null);
  assert.equal(saveSettings({ ...DEFAULTS, volume: 0.3, invertY: true }, { storage: st }), true);
  assert.deepEqual(loadSettings({ storage: st }), { ...DEFAULTS, volume: 0.3, invertY: true });
});

test('defaults follow prefers-reduced-motion, a saved choice does not', () => {
  assert.deepEqual([loadSettings({ storage: null, reducedMotion: true }).bob, loadSettings({ storage: null, reducedMotion: true }).wobble], [0, 0]);
  assert.equal(loadSettings({ storage: store('{"bob":0.5}'), reducedMotion: true }).bob, 0.5);
});

test('step: moves by one notch without drifting, stops at the ends, flips switches', () => {
  let v = SETTINGS.volume.min;
  for (let i = 0; i < 50; i++) v = step('volume', v, 1);
  assert.equal(v, SETTINGS.volume.max);
  v = step('volume', v, -1); assert.equal(v, 0.9);
  assert.equal(step('volume', 0, -1), 0); assert.equal(step('volume', 0.5, 0), 0.5);
  assert.equal(step('invertY', false, 1), true); assert.equal(step('invertY', true, 1), true); assert.equal(step('invertY', true, -1), false);
  assert.equal(step('invertY', true, 0), false, 'A flips it');
  for (const k of Object.keys(SETTINGS)) if (SETTINGS[k].type !== 'bool') { let x = SETTINGS[k].min, n = 0; while (x < SETTINGS[k].max && n < 40) { x = step(k, x, 1); n++; } assert.ok(n <= 20, `${k} takes ${n} presses`); }
});
