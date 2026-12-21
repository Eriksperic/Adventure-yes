import test from 'node:test';
import assert from 'node:assert/strict';
import { BackGuard, Immersive } from '../game/js/ui/device.js';
import { ev, fakeWindow } from './input-helpers.mjs';

const tick = () => new Promise((r) => setTimeout(r, 0));

function phone({ fail = false } = {}) {
  const win = fakeWindow({ touchPoints: 5 }), doc = win.document, log = [];
  const act = (name, fn) => (...a) => { log.push([name, ...a]); return fail ? Promise.reject(new Error(name)) : Promise.resolve(fn?.()); };
  doc.fullscreenElement = null;
  doc.documentElement = { requestFullscreen: act('fullscreen', () => { doc.fullscreenElement = doc.documentElement; }) };
  doc.exitFullscreen = act('exit', () => { doc.fullscreenElement = null; });
  win.screen = { orientation: { lock: act('lock') } };
  win.locks = [];
  win.navigator.wakeLock = { request: act('wake', () => { const l = Object.assign(new EventTarget(), { released: false, release() { this.released = true; this.dispatchEvent(ev('release')); } }); win.locks.push(l); return l; }) };
  return { win, doc, log, count: (n) => log.filter(([x]) => x === n).length };
}

test('immersive: fullscreen, then landscape, and a wake lock', async () => {
  const p = phone(), im = new Immersive(p.win);
  assert.deepEqual(await im.enter(), { fullscreen: true, landscape: true, wakeLock: true });
  assert.deepEqual(p.log.find(([n]) => n === 'lock'), ['lock', 'landscape']);
  await im.enter(); assert.equal(p.count('fullscreen'), 1, 'asking again does nothing new'); assert.equal(p.count('wake'), 1);
});

test('immersive: everything may be refused or missing', async () => {
  const none = { fullscreen: false, landscape: false, wakeLock: false };
  assert.deepEqual(await new Immersive(phone({ fail: true }).win).enter(), none);
  const bare = fakeWindow({ touchPoints: 5 }); bare.document.documentElement = {};
  assert.deepEqual(await new Immersive(bare).enter(), none);
  const thrower = phone(); thrower.doc.documentElement.requestFullscreen = () => { throw new TypeError('no'); }; thrower.win.screen.orientation.lock = () => { throw new Error('no'); }; thrower.win.navigator.wakeLock.request = () => { throw new Error('no'); };
  assert.deepEqual(await new Immersive(thrower.win).enter(), none);
});

test('immersive: the wake lock is taken again when the player returns, and not while hidden', async () => {
  const p = phone(), im = new Immersive(p.win); await im.enter();
  p.doc.visibilityState = 'hidden'; p.win.locks[0].release(); p.doc.dispatchEvent(ev('visibilitychange')); await tick();
  assert.equal(p.count('wake'), 1);
  p.doc.visibilityState = 'visible'; p.doc.dispatchEvent(ev('visibilitychange')); await tick();
  assert.equal(p.count('wake'), 2); assert.equal(p.win.locks[1].released, false);
});

test('immersive: fullscreen lost by accident returns on the next gesture, left on purpose it stays off', async () => {
  const p = phone(), im = new Immersive(p.win); await im.enter();
  p.doc.fullscreenElement = null; p.doc.dispatchEvent(ev('fullscreenchange')); p.win.now += 3000;
  im.gesture(); await tick(); assert.equal(p.count('fullscreen'), 2);
  await im.toggleFullscreen(); assert.equal(im.isFullscreen, false); p.win.now += 3000;
  im.gesture(); await tick(); assert.equal(p.count('fullscreen'), 2);
  await im.toggleFullscreen(); assert.equal(im.isFullscreen, true);
});

test('immersive: a refusing browser is not asked on every single press', async () => {
  const p = phone({ fail: true }), im = new Immersive(p.win); await im.enter();
  for (let i = 0; i < 20; i++) { p.win.now += 3000; im.gesture(); await tick(); }
  assert.ok(p.count('fullscreen') <= 4, String(p.count('fullscreen')));
});

test('immersive: desktops are not pushed into fullscreen', async () => {
  const p = phone(); p.win.navigator.maxTouchPoints = 0;
  assert.equal((await new Immersive(p.win).enter()).fullscreen, false); assert.equal(p.count('wake'), 1);
});

/** A window history with the parts that matter: entries, state, popstate on back(). */
function withHistory(win) {
  const entries = [{ page: 'other', state: null }, { page: 'game', state: null }]; let at = 1;
  win.history = { get state() { return entries[at].state; }, pushState(state) { entries.splice(++at, 9, { page: 'game', state }); } };
  win.back = () => { const from = entries[at]; at--; if (entries[at].page === from.page) win.dispatchEvent(ev('popstate', { state: entries[at].state })); };
  win.page = () => entries[at].page;
  return win;
}

test('back guard: Back never leaves the game, however often it is pressed', () => {
  const win = withHistory(fakeWindow()); let backs = 0;
  const g = new BackGuard(win, () => backs++); g.arm(); g.arm();
  for (let i = 0; i < 5; i++) { win.back(); assert.equal(win.page(), 'game'); }
  assert.equal(backs, 5);
});

test('back guard: on the title screen the first Back warns, a second one leaves', async () => {
  const win = withHistory(fakeWindow()); let warned = 0, backs = 0;
  const g = new BackGuard(win, () => backs++, { onWarn: () => warned++, grace: 30 }); g.arm(); g.mayLeave = true;
  win.back(); assert.deepEqual([warned, backs, win.page()], [1, 0, 'game']);
  await new Promise((r) => setTimeout(r, 60)); // too slow: guarded again
  win.back(); assert.deepEqual([warned, win.page()], [2, 'game']);
  win.back(); assert.equal(win.page(), 'other');
});

test('back guard: starting the game right after a warning closes the way out', () => {
  const win = withHistory(fakeWindow()), g = new BackGuard(win, () => {}); g.arm(); g.mayLeave = true;
  win.back(); g.mayLeave = false; win.back(); assert.equal(win.page(), 'game');
});

test('back guard: survives a page without history', () => { const win = fakeWindow(); assert.doesNotThrow(() => new BackGuard(win, () => {}).arm()); });
