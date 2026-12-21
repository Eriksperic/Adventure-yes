import test from 'node:test';
import assert from 'node:assert/strict';
import { Typewriter, captionSeconds, moveJournalFocus, unitFor } from '../game/js/ui/logic.js';

const run = (t, seconds, dt = 1 / 60) => { for (let s = 0; s < seconds; s += dt) t.update(dt); return t.shown; };

test('typewriter: types on, rests at full stops, ends with everything', () => {
  const t = new Typewriter('The tap was left on. It is warm.');
  assert.equal(t.shown, 0);
  const early = run(t, 0.3); assert.ok(early > 3 && early < 20, String(early));
  run(t, 5); assert.equal(t.shown, 32); assert.equal(t.done, true);
  const plain = new Typewriter('abcdefghij'), dots = new Typewriter('ab. ef. ij'); run(plain, 0.3); run(dots, 0.3);
  assert.ok(dots.shown < plain.shown);
});
test('typewriter: a hitch does not dump the text, finish() does', () => {
  const t = new Typewriter('x'.repeat(200)); t.update(5); assert.ok(t.shown < 20); t.finish(); assert.equal(t.done, true);
  assert.equal(new Typewriter('').done, true);
});

test('captions stay long enough to read', () => {
  assert.ok(captionSeconds('Hm.') >= 2);
  assert.ok(captionSeconds('x'.repeat(80)) > captionSeconds('x'.repeat(20)));
  assert.equal(captionSeconds('Anything', 7), 7);
});

test('journal focus: everything is reachable with a d-pad', () => {
  for (const n of [0, 1, 3, 20]) {
    const seen = new Set(), start = n ? { area: 'list', index: n - 1 } : { area: 'foot', index: 0 }, todo = [start];
    while (todo.length) { const f = todo.pop(), k = f.area + f.index; if (seen.has(k)) continue; seen.add(k); for (const d of ['up', 'down', 'left', 'right']) todo.push(moveJournalFocus(f, d, n, 3)); }
    assert.equal(seen.size, n + 3, `${n} entries`);
  }
});
test('journal focus: down from the last fragment reaches the row below, up from it returns to the same fragment', () => {
  let f = { area: 'list', index: 2 };
  f = moveJournalFocus(f, 'down', 3, 3); assert.deepEqual([f.area, f.index], ['foot', 0]);
  f = moveJournalFocus(f, 'right', 3, 3); assert.equal(f.index, 1);
  f = moveJournalFocus(f, 'up', 3, 3); assert.deepEqual([f.area, f.index], ['list', 2]);
  f = moveJournalFocus({ area: 'list', index: 0 }, 'up', 3, 3); assert.equal(f.area, 'foot');
});

test('one UI pixel is a whole number of screen pixels and the screen is about 240 lines, like the game', () => {
  // CSS size and pixel ratio of real phones, fullscreen and with browser bars, and desktops
  for (const [w, h, d] of [[915, 412, 2.625], [800, 360, 3], [873, 393, 2.75], [854, 384, 2.8125], [915, 412, 3.5], [780, 360, 4], [740, 330, 2.625], [1920, 1080, 1], [2560, 1440, 1], [1280, 720, 2], [915, 412, 1]]) {
    const u = unitFor(w, h, d), lines = h / u;
    assert.ok(Math.abs(u * d - Math.round(u * d)) < 1e-9, 'whole device pixels');
    assert.ok(lines >= 190 && lines <= 290, `${w}x${h}@${d}: ${lines} lines`);
    assert.ok(w / u >= 320, `${w / u} columns`);
  }
  assert.equal(unitFor(412, 915, 2), unitFor(915, 412, 2), 'turning the phone does not change it');
  assert.ok(unitFor(0, 0, 0) > 0);
});
