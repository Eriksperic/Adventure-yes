import test from 'node:test';
import assert from 'node:assert/strict';
import { Input } from '../game/js/input/input.js';
import { TouchTracker, STICK_RADIUS } from '../game/js/input/touch.js';
import { ev, fakePad, fakeSurface, fakeWindow, setButtons, touch } from './input-helpers.mjs';

const F = 1 / 60;
function setup(opts = {}, settings = {}) {
  const win = fakeWindow(opts), surface = fakeSurface(win);
  const input = new Input({ surface, touchRoot: null, settings: { lookSpeed: 1, invertY: false, rumble: 1, ...settings }, win });
  const frame = (n = 1, dt = F) => { for (let i = 0; i < n; i++) { win.now += dt * 1000; input.update(dt); } };
  const key = (type, code, extra) => { const e = ev(type, { code, ...extra }); win.dispatchEvent(e); return e; };
  const touches = (type, changed, all = changed) => { const e = ev(type, { changedTouches: changed, touches: all }); win.dispatchEvent(e); surface.dispatchEvent(e); return e; };
  return { win, surface, input, frame, key, touches };
}

// ---- keyboard and mouse

test('keyboard: WASD walks, arrows look, E and Enter interact', () => {
  const { input, frame, key } = setup();
  assert.equal(input.device, 'keyboard');
  key('keydown', 'KeyW'); key('keydown', 'KeyD'); frame();
  assert.ok(Math.abs(Math.hypot(input.move.x, input.move.y) - 1) < 1e-9, 'diagonals are not faster');
  assert.ok(input.move.x > 0 && input.move.y > 0);
  key('keyup', 'KeyW'); key('keyup', 'KeyD'); key('keydown', 'ArrowRight'); frame(20);
  assert.deepEqual({ ...input.move }, { x: 0, y: 0 });
  assert.ok(input.look.x > 0.01 && input.look.y === 0);
  key('keyup', 'ArrowRight'); frame(30); assert.equal(input.look.x, 0);
  key('keydown', 'KeyE'); frame(); assert.equal(input.pressed('interact'), true); frame(); assert.equal(input.pressed('interact'), false);
  key('keydown', 'Escape'); frame(); assert.equal(input.pressed('back'), true);
  assert.equal(key('keydown', 'Tab').defaultPrevented, true); frame(); assert.equal(input.pressed('journal'), true);
});

test('keyboard: auto-repeat, browser shortcuts and typing in a field are left alone', () => {
  const { input, frame, key } = setup();
  key('keydown', 'KeyE'); frame(); key('keydown', 'KeyE', { repeat: true }); frame();
  assert.equal(input.pressed('interact'), false);
  assert.equal(key('keydown', 'KeyD', { ctrlKey: true }).defaultPrevented, false); frame();
  assert.equal(input.move.x, 0);
  assert.equal(key('keydown', 'F5').defaultPrevented, false);
});

test('losing focus or hiding the page releases every key', () => {
  for (const lose of [(w) => w.dispatchEvent(ev('blur')), (w) => { w.document.visibilityState = 'hidden'; w.document.dispatchEvent(ev('visibilitychange')); }]) {
    const { win, input, frame, key } = setup();
    key('keydown', 'KeyW'); key('keydown', 'ArrowLeft'); frame(10);
    lose(win); frame();
    assert.deepEqual({ ...input.move }, { x: 0, y: 0 }); assert.equal(input.look.x, 0);
    frame(120); assert.equal(input.pressed('left'), false);
  }
});

test('a pad button held while the page loses focus is not pressed a second time', () => {
  const { win, input, frame } = setup(); win.pads[0] = fakePad({ pressed: [0] }); frame(2);
  win.dispatchEvent(ev('blur')); frame(); assert.equal(input.pressed('interact'), false);
});

test('mouse: drag looks, a click without moving interacts', () => {
  const { win, surface, input, frame } = setup();
  surface.dispatchEvent(ev('mousedown', { button: 0, clientX: 400, clientY: 200 }));
  win.dispatchEvent(ev('mousemove', { buttons: 1, clientX: 450, clientY: 180 })); frame();
  assert.ok(input.look.x > 0.05 && input.look.y > 0);
  frame(); assert.equal(input.look.x, 0, 'look is per frame, not a rate');
  win.dispatchEvent(ev('mouseup', { clientX: 450, clientY: 180 })); frame();
  assert.equal(input.pressed('interact'), false);
  win.dispatchEvent(ev('mousemove', { buttons: 0, clientX: 500, clientY: 180 })); frame(); assert.equal(input.look.x, 0);
  surface.dispatchEvent(ev('mousedown', { button: 0, clientX: 400, clientY: 200 })); win.dispatchEvent(ev('mouseup', { clientX: 401, clientY: 200 })); frame();
  assert.equal(input.pressed('interact'), true);
});

// ---- gamepad

test('gamepad: sticks, one press per push, look scales with time and settings', () => {
  const { win, input, frame } = setup();
  win.pads[1] = fakePad({ index: 1, axes: [0, -1, 1, 0] }); frame(30);
  assert.equal(input.device, 'gamepad'); assert.equal(input.move.y, 1);
  const perFrame = input.look.x; assert.ok(perFrame > 0.02 && perFrame < 0.08, `${perFrame} rad per frame`);
  input.settings.lookSpeed = 2; frame(); assert.ok(Math.abs(input.look.x / perFrame - 2) < 0.05);
  frame(1, 5); assert.ok(input.look.x < 0.8, 'a long hitch does not whip the camera round');
  setButtons(win.pads[1], 0); frame(); assert.equal(input.pressed('interact'), true); frame(); assert.equal(input.pressed('interact'), false);
});

test('gamepad: invert Y flips only the vertical', () => {
  const { win, input, frame } = setup({}, { invertY: true });
  win.pads[0] = fakePad({ axes: [0, 0, 0.8, -0.8] }); frame(10);
  assert.ok(input.look.x > 0 && input.look.y < 0);
});

test('gamepad: left stick and d-pad both give directions, with repeat, on the dominant axis', () => {
  const { win, input, frame } = setup();
  win.pads[0] = fakePad({ axes: [0.3, 1, 0, 0] }); frame();
  assert.deepEqual([input.pressed('down'), input.pressed('right')], [true, false]);
  let n = 0; for (let i = 0; i < 60; i++) { frame(); n += input.pressed('down'); } assert.ok(n >= 4);
  win.pads[0].axes = [0, 0.5, 0, 0]; frame(); win.pads[0].axes = [0, 0.7, 0, 0]; frame();
  assert.equal(input.pressed('down'), false, 'a wobble near the threshold is not a second press');
  win.pads[0].axes = [0, 0, 0, 0]; frame(); setButtons(win.pads[0], 12); frame(); assert.equal(input.pressed('up'), true);
});

test('unplugging mid-walk: movement stops at once, the device changes, touch comes back', () => {
  const { win, input, frame } = setup({ touchPoints: 5 });
  const seen = []; input.onDeviceChange = (d) => seen.push(d);
  assert.equal(input.device, 'touch'); assert.equal(input.touchVisible, true);
  win.pads[0] = fakePad({ axes: [0, -1, 1, 0], pressed: [0] }); frame(20);
  assert.equal(input.device, 'gamepad'); assert.equal(input.touchVisible, false);
  win.pads[0] = null; frame();
  assert.deepEqual({ ...input.move }, { x: 0, y: 0 }); assert.deepEqual({ ...input.look }, { x: 0, y: 0 });
  assert.equal(input.device, 'touch'); assert.equal(input.touchVisible, true); assert.equal(input.held('interact'), false);
  win.pads[2] = fakePad({ index: 2 }); frame();
  assert.deepEqual(seen, ['gamepad', 'touch', 'gamepad']);
});

test('a connected pad wins over touch', () => {
  const { win, input, frame, touches } = setup({ touchPoints: 5 });
  touches('touchstart', [touch(1, 100, 300)]); touches('touchmove', [touch(1, 100, 200)]); frame();
  assert.ok(input.move.y > 0.9);
  win.pads[0] = fakePad(); frame(2);
  assert.equal(input.move.y, 0, 'the finger that was walking no longer counts');
  touches('touchstart', [touch(2, 700, 200)]); touches('touchmove', [touch(2, 800, 200)]); touches('touchend', [touch(2, 800, 200)], []); frame();
  assert.equal(input.look.x, 0); assert.equal(input.device, 'gamepad'); assert.equal(input.pressed('interact'), false);
});

test('on a phone, key events that shadow the pad do not press twice', () => {
  const { win, input, frame, key } = setup({ touchPoints: 5 });
  win.pads[0] = fakePad({ pressed: [0] }); frame(); assert.equal(input.pressed('interact'), true);
  key('keydown', 'Enter'); frame(); assert.equal(input.pressed('interact'), false); assert.equal(input.device, 'gamepad');
});

test('on a desktop, keyboard and pad can take turns', () => {
  const { win, input, frame, key } = setup();
  win.pads[0] = fakePad(); frame(); assert.equal(input.device, 'gamepad');
  key('keydown', 'KeyW'); frame(); assert.equal(input.device, 'keyboard'); assert.equal(input.move.y, 1);
  key('keyup', 'KeyW'); setButtons(win.pads[0], 0); frame(); assert.equal(input.device, 'gamepad');
});

test('one B that Android reports as both a button and Back counts once, in either order', () => {
  for (const phoneFirst of [true, false]) {
    const { win, input, frame } = setup({ touchPoints: 5 }); win.pads[0] = fakePad(); frame(40);
    let n = 0; const count = (k) => { for (let i = 0; i < k; i++) { frame(); n += input.pressed('back'); } };
    if (phoneFirst) { input.systemBack(); count(2); setButtons(win.pads[0], 1); count(5); } else { setButtons(win.pads[0], 1); count(5); input.systemBack(); count(2); }
    assert.equal(n, 1); setButtons(win.pads[0]); count(60); assert.equal(n, 1);
    setButtons(win.pads[0], 1); count(3); assert.equal(n, 2); setButtons(win.pads[0]); count(60);
    input.systemBack(); count(2); assert.equal(n, 3, 'and the phone button on its own still works');
  }
});

test('rumble scales with the setting and is silent without hardware', () => {
  const { win, input, frame } = setup();
  assert.doesNotThrow(() => input.rumble(1, 100));
  const played = [];
  win.pads[0] = fakePad({ vibrationActuator: { playEffect: (type, o) => { played.push([type, o]); return Promise.reject(new Error('nope')); } } }); frame();
  input.rumble(0.5, 80); assert.equal(played[0][0], 'dual-rumble'); assert.equal(played[0][1].duration, 80); assert.ok(played[0][1].weakMagnitude > 0);
  input.settings.rumble = 0; input.rumble(1, 80); assert.equal(played.length, 1);
});

// ---- touch

test('touch: walk, look and tap at the same time', () => {
  const { input, frame, touches } = setup({ touchPoints: 5 });
  const a = touch(1, 120, 300), b = touch(2, 700, 200);
  assert.equal(touches('touchstart', [a]).defaultPrevented, true); touches('touchstart', [b], [a, b]);
  const a2 = touch(1, 120, 300 - STICK_RADIUS), b2 = touch(2, 760, 190);
  touches('touchmove', [a2, b2]); frame();
  assert.ok(input.move.y > 0.99 && input.look.x > 0.1 && input.look.y > 0);
  frame(); assert.ok(input.move.y > 0.99, 'a resting thumb keeps walking'); assert.equal(input.look.x, 0);
  touches('touchend', [b2], [a2]);
  const c = touch(3, 800, 150); touches('touchstart', [c], [a2, c]); touches('touchend', [c], [a2]); frame();
  assert.equal(input.pressed('interact'), true); assert.ok(input.move.y > 0.99);
  touches('touchcancel', [a2], []); frame(); assert.equal(input.move.y, 0);
});

test('touch: a finger the browser forgot to report as lifted is dropped', () => {
  const t = new TouchTracker();
  t.start(1, 100, 300, 0, 900); t.move(1, 100, 200);
  t.keepOnly([{ identifier: 7 }]); assert.equal(t.stickActive, false);
});

test('touch: the stick floats, follows the thumb past its rim, and has a dead middle', () => {
  const t = new TouchTracker(), out = { x: 0, y: 0 };
  t.start(1, 200, 300, 0, 900);
  t.move(1, 203, 301); assert.deepEqual({ ...t.readStick(out) }, { x: 0, y: 0 });
  t.move(1, 200 + STICK_RADIUS * 3, 300); assert.equal(t.readStick(out).x, 1);
  t.move(1, 200 + STICK_RADIUS * 3 - STICK_RADIUS, 300); assert.ok(Math.abs(t.readStick(out).x) < 0.05, 'turning back responds at once');
});

test('touch: only short, still touches are taps', () => {
  const t = new TouchTracker();
  t.start(1, 700, 200, 0, 900); assert.equal(t.end(1, 120), 'tap');
  t.start(1, 700, 200, 0, 900); assert.equal(t.end(1, 600), null);
  t.start(1, 700, 200, 0, 900); t.move(1, 740, 200); t.move(1, 700, 200); assert.equal(t.end(1, 120), null);
  t.start(1, 100, 200, 0, 900); assert.equal(t.end(1, 120), null, 'not on the walking side');
});

test('touching the screen on a laptop with a touch screen switches to touch', () => {
  const { input, frame, touches } = setup({ touchPoints: 5, coarse: false });
  assert.equal(input.device, 'keyboard');
  touches('touchstart', [touch(1, 700, 200)]); frame(); assert.equal(input.device, 'touch');
});

test('setTouchVisible(false) hides the controls and lets go', () => {
  const { input, frame, touches } = setup({ touchPoints: 5 });
  touches('touchstart', [touch(1, 100, 300)]); touches('touchmove', [touch(1, 100, 200)]); frame();
  input.setTouchVisible(false); frame(); assert.equal(input.move.y, 0); assert.equal(input.touchVisible, false);
  input.setTouchVisible(true); assert.equal(input.touchVisible, true);
});

test('a thumb kept on the stick while a photo is open keeps walking afterwards', () => {
  const { input, frame, touches } = setup({ touchPoints: 5 });
  touches('touchstart', [touch(1, 100, 300)]); touches('touchmove', [touch(1, 100, 200)]); frame();
  input.setScreenOpen(true); assert.equal(input.touchVisible, false); frame(3); input.setScreenOpen(false); frame();
  assert.ok(input.move.y > 0.9);
});

test('dispose stops listening', () => {
  const { input, frame, key } = setup();
  input.dispose(); key('keydown', 'KeyW'); frame(); assert.equal(input.move.y, 0);
});
