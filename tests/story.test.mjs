import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState, visitChanges } from '../game/js/story/state.js';
import { FRAGMENTS, FRAGMENTS_BEFORE_SLEEP, PHOTO_BACKS } from '../game/js/story/fragments.js';
import { pickTarget, blocked } from '../game/js/story/pick.js';

const memory = (init = {}) => ({ d: { ...init }, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); } });
const KEY = 'the-house/save';

test('fragments are noticed once and survive a reload', () => {
  const store = memory(), s = new GameState(store);
  assert.equal(s.notice('faucet'), true);
  assert.equal(s.notice('faucet'), false);
  const again = new GameState(store);
  assert.equal(again.load(), true);
  assert.deepEqual(again.fragments, ['faucet']);
  assert.equal(GameState.hasSave(store), true);
});

test('there is something to continue even if it could not be stored', () => {
  const angry = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } }, s = new GameState(angry);
  s.load(); assert.equal(s.begun, false);
  s.notice('tv'); assert.equal(s.begun, true);
  s.reset(); assert.equal(s.begun, false);
  s.sleep(); assert.equal(s.begun, true);
});

test('corrupt, foreign or unavailable saves start a new game', () => {
  for (const bad of ['{', 'null', '[]', '7', '{"version":99}', '{"version":1,"fragments":"x","switches":[1],"visit":-3}']) {
    const s = new GameState(memory({ [KEY]: bad })); s.load();
    assert.deepEqual([s.fragments, s.switches, s.visit], [[], {}, 1], bad);
  }
  const s = new GameState(memory({ [KEY]: '{"version":1,"fragments":["faucet","gone","faucet","constructor"],"visit":2}' })); s.load();
  assert.deepEqual(s.fragments, ['faucet']);
  const angry = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  const a = new GameState(angry); assert.equal(a.load(), false); a.notice('tv'); assert.equal(a.has('tv'), true);
  assert.equal(new GameState(null).load(), false);
});

test('sleep needs enough fragments, keeps the journal and resets the house', () => {
  const s = new GameState(memory());
  const ids = Object.keys(FRAGMENTS);
  for (const id of ids.slice(0, FRAGMENTS_BEFORE_SLEEP - 1)) s.notice(id);
  assert.equal(s.tired, false);
  s.notice(ids[FRAGMENTS_BEFORE_SLEEP - 1]);
  assert.equal(s.tired, true);
  s.setSwitch('tv', false); s.sleep();
  assert.deepEqual([s.visit, s.switches, s.journal().length], [2, {}, FRAGMENTS_BEFORE_SLEEP]);
});

test('enough fragments exist without ever going upstairs', () => {
  const upstairs = ['upstairs', 'blank_photos', 'transmitter'];
  assert.ok(Object.keys(FRAGMENTS).length - upstairs.length >= FRAGMENTS_BEFORE_SLEEP + 6);
});

test('visit 1 leaves the house as laid out, later visits differ', () => {
  assert.deepEqual([visitChanges(1).bedsSwapped, visitChanges(1).blankPhoto, visitChanges(1).faucet], [false, null, 'faucet']);
  for (let v = 1; v < 12; v++) assert.notDeepEqual(visitChanges(v), visitChanges(v + 1));
  for (let v = 2; v < 12; v++) assert.ok(visitChanges(v).blankPhoto in PHOTO_BACKS);
});

const target = (id, min, max, extra = {}) => ({ id, box: { min: { x: min[0], y: min[1], z: min[2] }, max: { x: max[0], y: max[1], z: max[2] } }, center: { x: (min[0] + max[0]) / 2, y: (min[1] + max[1]) / 2, z: (min[2] + max[2]) / 2 }, ...extra });

test('picks the small thing on top of the big thing, only within reach', () => {
  const counter = target('counter', [-1.5, 0, -2], [1.5, 0.9, -1.4]), tap = target('tap', [-0.1, 0.9, -1.9], [0.1, 1.2, -1.6]);
  const o = { x: 0, y: 1.5, z: 0 }, len = Math.hypot(0.5, 1.7), d = { x: 0, y: -0.5 / len, z: -1.7 / len };
  assert.equal(pickTarget(o, d, [counter, tap], { range: 2.2 }).id, 'tap');
  assert.equal(pickTarget(o, d, [counter, tap], { range: 0.5 }), null);
  assert.equal(pickTarget(o, { x: 0, y: 0, z: 1 }, [counter, tap]), null);
});

test('walls block reach', () => {
  const wall = [{ minX: -1, maxX: 1, minZ: -1.1, maxZ: -1 }];
  assert.equal(blocked({ x: 0, z: 0 }, { x: 0, z: -2 }, wall), true);
  assert.equal(blocked({ x: 0, z: 0 }, { x: 0, z: -0.5 }, wall), false);
  assert.equal(blocked({ x: 3, z: 0 }, { x: 3, z: -2 }, wall), false);
});
