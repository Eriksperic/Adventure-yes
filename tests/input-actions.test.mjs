import test from 'node:test';
import assert from 'node:assert/strict';
import { ActionState, SOURCE } from '../game/js/input/actions.js';

const F = 1 / 60;

test('a press is seen for exactly one frame', () => {
  const a = new ActionState();
  a.set('interact', SOURCE.pad, true); a.tick(F);
  assert.equal(a.pressed('interact'), true);
  a.set('interact', SOURCE.pad, true); a.tick(F);
  assert.equal(a.pressed('interact'), false);
});

test('a press and release between two frames is not lost', () => {
  const a = new ActionState();
  a.set('interact', SOURCE.key, true); a.set('interact', SOURCE.key, false);
  assert.equal(a.pressed('interact'), false, 'not before the frame starts');
  a.tick(F);
  assert.equal(a.pressed('interact'), true);
  a.tick(F);
  assert.equal(a.pressed('interact'), false);
});

test('the same action from a second source is a new press, and releasing one keeps the other held', () => {
  const a = new ActionState();
  a.set('interact', SOURCE.pad, true); a.tick(F);
  a.set('interact', SOURCE.key, true); a.tick(F);
  assert.equal(a.pressed('interact'), true);
  a.set('interact', SOURCE.key, false);
  assert.equal(a.held('interact'), true);
  a.set('interact', SOURCE.pad, false);
  assert.equal(a.held('interact'), false);
});

test('directions repeat after a pause, other actions never do', () => {
  const a = new ActionState();
  a.set('down', SOURCE.pad, true); a.set('interact', SOURCE.pad, true);
  let downs = 0, as = 0;
  for (let t = 0; t < 1; t += F) { a.tick(F); downs += a.pressed('down'); as += a.pressed('interact'); }
  assert.equal(as, 1);
  assert.ok(downs >= 5 && downs <= 8, `${downs} moves in one second`);
  const b = new ActionState();
  b.set('down', SOURCE.pad, true);
  downs = 0;
  for (let t = 0; t < 0.35; t += F) { b.tick(F); downs += b.pressed('down'); }
  assert.equal(downs, 1, 'a short hold moves once');
});

test('consumeAll: what is held does not reach the next screen until released', () => {
  const a = new ActionState();
  a.set('down', SOURCE.pad, true); a.set('interact', SOURCE.pad, true); a.tick(F);
  a.consumeAll();
  assert.equal(a.pressed('interact'), false);
  for (let t = 0; t < 2; t += F) { a.set('down', SOURCE.pad, true); a.tick(F); assert.equal(a.pressed('down'), false); }
  a.set('down', SOURCE.pad, false); a.tick(F);
  a.set('down', SOURCE.pad, true); a.tick(F);
  assert.equal(a.pressed('down'), true);
});

test('consumeAll also drops presses queued for the next frame', () => {
  const a = new ActionState();
  a.press('back'); a.consumeAll(); a.tick(F);
  assert.equal(a.pressed('back'), false);
});

test('releasing a source lets go of everything it held', () => {
  const a = new ActionState();
  a.set('up', SOURCE.key, true); a.set('left', SOURCE.pad, true); a.tick(F);
  a.releaseSource(SOURCE.key);
  assert.equal(a.held('up'), false);
  assert.equal(a.held('left'), true);
});

test('one long frame gives at most one repeat', () => {
  const a = new ActionState();
  a.set('down', SOURCE.pad, true); a.tick(F); a.tick(30);
  assert.equal(a.pressed('down'), true);
  a.tick(F);
  assert.equal(a.pressed('down'), false);
});
