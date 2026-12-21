import test from 'node:test';
import assert from 'node:assert/strict';
import { radialDeadZone, curve } from '../game/js/input/math.js';
import { PadReader, Pads, isGamepad } from '../game/js/input/pads.js';
import { fakePad, setButtons } from './input-helpers.mjs';

const F = 1 / 60;
const settle = (r, pad, frames = 30) => { for (let i = 0; i < frames; i++) r.read(pad, F); return r; };
const still = (r, msg) => assert.ok(Math.hypot(r.look.x, r.look.y) === 0, `${msg}: look ${r.look.x}, ${r.look.y}`);

test('radial dead zone: silent in the middle, full at the rim, direction kept', () => {
  const o = { x: 0, y: 0 };
  radialDeadZone(0.1, 0.08, 0.15, 0.95, o); assert.deepEqual(o, { x: 0, y: 0 });
  radialDeadZone(1, 0, 0.15, 0.95, o); assert.equal(o.x, 1);
  radialDeadZone(0.9, 0.9, 0.15, 0.95, o); assert.ok(Math.abs(Math.hypot(o.x, o.y) - 1) < 1e-9, 'a diagonal is not faster');
  radialDeadZone(0.5, 0.1, 0.15, 0.95, o); assert.ok(Math.abs(o.y / o.x - 0.2) < 1e-9, 'a slight tilt is not snapped to the axis');
  radialDeadZone(0.151, 0, 0.15, 0.95, o); assert.ok(o.x > 0 && o.x < 0.01, 'no jump at the edge');
  radialDeadZone(NaN, 0.5, 0.15, 0.95, o); assert.deepEqual(o, { x: 0, y: 0 });
});

test('the response curve is monotonic, soft near the centre, exact at the ends', () => {
  assert.equal(curve(0), 0); assert.equal(curve(1), 1);
  let last = 0;
  for (let m = 0.05; m <= 1; m += 0.05) { assert.ok(curve(m) > last); last = curve(m); }
  assert.ok(curve(0.3) < 0.15, 'fine aim');
});

test('standard mapping', () => {
  const pad = fakePad({ axes: [0, -1, 1, 0], pressed: [0, 9, 14] }), r = new PadReader(pad);
  r.read(pad, F);
  assert.deepEqual([r.move.x, r.move.y], [0, 1], 'stick up is forward');
  assert.deepEqual([r.look.x, r.look.y], [1, 0], 'stick right looks right');
  assert.deepEqual([r.interact, r.back, r.journal, r.left, r.up], [true, false, true, true, false]);
  pad.axes = [0, 0, 0, 1]; r.read(pad, F);
  assert.equal(r.look.y, -1, 'stick down looks down');
});

test('analogue buttons count as pressed past half way', () => {
  const pad = fakePad(), r = new PadReader(pad);
  pad.buttons[0].value = 0.8; r.read(pad, F); assert.equal(r.interact, true);
  pad.buttons[0].value = 0.2; r.read(pad, F); assert.equal(r.interact, false);
});

const LAYOUTS = [
  { name: 'right stick 2/3, triggers 4/5 at -1', rest: [0, 0, 0, 0, -1, -1], rx: 2, ry: 3 },
  { name: 'right stick 2/5, triggers 3/4 at -1', rest: [0, 0, 0, -1, -1, 0], rx: 2, ry: 5 },
  { name: 'right stick 2/5, triggers 3/4 at +1', rest: [0, 0, 0, 1, 1, 0], rx: 2, ry: 5 },
  { name: 'right stick 3/4, triggers 2/5 at -1, hat 6/7', rest: [0, 0, -1, 0, 0, -1, 0, 0], rx: 3, ry: 4 },
  { name: 'four axes', rest: [0, 0, 0, 0], rx: 2, ry: 3 },
  { name: 'right stick 2/3, triggers at -0.98 with noise', rest: [0.02, 0, 0.01, -0.03, -0.98, -0.99], rx: 2, ry: 3 },
];
for (const L of LAYOUTS) test(`no mapping: ${L.name}`, () => {
  const pad = fakePad({ mapping: '', axes: L.rest }), r = new PadReader(pad);
  for (let i = 0; i < 300; i++) { r.read(pad, F); still(r, `frame ${i}`); }
  const looks = (x, y) => assert.ok(Math.hypot(r.look.x - x, r.look.y - y) < 0.05, `${r.look.x}, ${r.look.y}`);
  pad.axes[L.rx] = 1; r.read(pad, F); looks(1, 0);
  pad.axes[L.rx] = L.rest[L.rx]; pad.axes[L.ry] = -1; r.read(pad, F); looks(0, 1);
  pad.axes[L.ry] = L.rest[L.ry]; r.read(pad, F); still(r, 'released');
  // pulling a trigger all the way must not turn the camera
  L.rest.forEach((v, i) => { if (Math.abs(v) > 0.9) { for (const k of [0.5, 0, -0.5, -1]) { pad.axes[i] = v * k; r.read(pad, F); still(r, `trigger ${i} at ${v * k}`); } pad.axes[i] = v; } });
});

test('no mapping: triggers that read 0 until first touched (Linux) and then rest at -1', () => {
  const pad = fakePad({ mapping: '', axes: [0, 0, 0, 0, 0, 0, 0, 0], buttons: 11 }), r = settle(new PadReader(pad), pad);
  for (const v of [-0.95, -0.4, 0.6, 1, 0.2, -1]) { pad.axes[2] = v; r.read(pad, F); still(r, `left trigger ${v}`); }
  for (let i = 0; i < 600; i++) { r.read(pad, F); still(r, 'left trigger at rest'); }
  pad.axes[3] = 0.4; r.read(pad, F); pad.axes[3] = 1; r.read(pad, F);
  assert.equal(r.look.x, 1, 'the right stick was found at 3/4');
});

test('no mapping: a trigger yanked too fast to notice cannot spin the camera for long', () => {
  const pad = fakePad({ mapping: '', axes: [0, 0, 0, 0, 0, 0] }), r = settle(new PadReader(pad), pad);
  for (const v of [0.3, 1, 0.1, -1]) { pad.axes[2] = v; r.read(pad, F); }
  settle(r, pad, 60 * 4);
  still(r, 'after four seconds');
});

test('no mapping: turning for a long time on a real stick is not mistaken for a trigger', () => {
  const pad = fakePad({ mapping: '', axes: [0, 0, 0, 0, -1, -1] }), r = settle(new PadReader(pad), pad);
  for (const v of [0.3, 0.8]) { pad.axes[2] = v; r.read(pad, F); }
  pad.axes[2] = 0; settle(r, pad, 40);
  pad.axes[2] = -1; settle(r, pad, 60 * 10);
  assert.equal(r.look.x, -1);
});

test('no mapping: a stick held over while connecting works once it has been let go', () => {
  const pad = fakePad({ mapping: '', axes: [0, 0, 1, 0, -1, -1] }), r = settle(new PadReader(pad), pad);
  pad.axes[2] = 0; settle(r, pad, 60);
  pad.axes[2] = 0.5; r.read(pad, F); pad.axes[2] = 1; r.read(pad, F);
  assert.equal(r.look.x, 1);
});

test('no mapping: single-axis hat, which some browsers report as 0 before first use', () => {
  const pad = fakePad({ mapping: '', axes: [0, 0, 0, -1, -1, 0, 0, 0, 0, 0], buttons: 13 }), r = settle(new PadReader(pad), pad);
  const dirs = () => [r.up, r.right, r.down, r.left].map(Number).join('');
  assert.equal(dirs(), '0000');
  pad.axes[9] = 1.2857; r.read(pad, F); assert.equal(dirs(), '0000');
  for (const [v, want] of [[-1, '1000'], [-0.7143, '1100'], [-0.4286, '0100'], [0.1429, '0010'], [0.7143, '0001'], [1.2857, '0000']]) { pad.axes[9] = v; r.read(pad, F); assert.equal(dirs(), want, String(v)); }
});

test('no mapping: Start is button 7 on short button lists, 9 on long ones', () => {
  for (const [buttons, start] of [[11, 7], [13, 9], [17, 9]]) {
    const pad = fakePad({ mapping: '', buttons, pressed: [start] }), r = settle(new PadReader(pad), pad);
    assert.equal(r.journal, true, `${buttons} buttons`);
  }
});

test('things that are not gamepads are ignored', () => {
  assert.equal(isGamepad(null), false);
  assert.equal(isGamepad(undefined), false);
  assert.equal(isGamepad(fakePad({ connected: false })), false);
  assert.equal(isGamepad(fakePad({ axes: [], buttons: 1, mapping: '', id: 'uinput-fpc' })), false);
  assert.equal(isGamepad(fakePad({ mapping: '', id: 'uinput-fingerprint' })), false);
  assert.equal(isGamepad(fakePad({ mapping: '', id: 'Logitech K400 Keyboard Mouse' })), false);
  assert.equal(isGamepad(fakePad()), true);
});

test('Pads: null slots, a phantom device, and a pad in the last slot', () => {
  const real = fakePad({ index: 3 });
  let list = [null, fakePad({ index: 1, axes: [], buttons: 2, mapping: '', id: 'uinput-fpc' }), null, real];
  const pads = new Pads(() => list);
  assert.equal(pads.update(F), pads.active); assert.equal(pads.active.index, 3);
  list = [null, null, null, null];
  assert.equal(pads.update(F), null);
});

test('Pads: a pad without mapping counts only once it is used', () => {
  const p = fakePad({ mapping: '', axes: [0, 0, 0, 0, -1, -1] }), pads = new Pads(() => [p]);
  for (let i = 0; i < 60; i++) assert.equal(pads.update(F), null);
  setButtons(p, 0);
  assert.equal(pads.update(F).index, 0);
});

test('Pads: the pad used last is the one that counts', () => {
  const a = fakePad({ index: 0 }), b = fakePad({ index: 1 }), pads = new Pads(() => [a, b]);
  assert.equal(pads.update(F).index, 0);
  setButtons(b, 0); assert.equal(pads.update(F).index, 1);
  setButtons(b); assert.equal(pads.update(F).index, 1);
  a.axes[0] = 1; assert.equal(pads.update(F).index, 0);
});

test('Pads: survives a missing or forbidden API', () => {
  assert.equal(new Pads(() => { throw new Error('SecurityError'); }).update(F), null);
  assert.equal(new Pads(() => null).update(F), null);
});
