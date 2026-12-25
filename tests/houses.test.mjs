import test from 'node:test';
import assert from 'node:assert/strict';
import { HOUSES, LAYOUT } from '../game/js/house/layout.js';
import { GameState } from '../game/js/story/state.js';
import { buildOutside } from '../game/js/house/outside.js';

test('no open door leads out of a house', () => {
  for (const [name, h] of Object.entries(HOUSES)) {
    const doors = h.spaces.flatMap((s) => LAYOUT[s].doors.map((d) => [`${s}/${d.id}`, d]));
    for (const [id, d] of doors) assert.ok(h.shut[id] || h.spaces.includes(d.to.space), `${name}: ${id} opens into ${d.to.space}`);
    for (const id of Object.keys(h.shut)) assert.ok(doors.some(([x]) => x === id), `${name}: no door ${id}`);
    assert.ok(h.spaces.includes(h.seat.space) && LAYOUT[h.seat.space].spawns.start, `${name}: somewhere to wake up`);
  }
});

test('each house keeps its own journal', () => {
  const m = new Map(), storage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  assert.notEqual(HOUSES.home.save, HOUSES.first.save);
  const a = new GameState(storage, HOUSES.first.save), b = new GameState(storage, HOUSES.home.save); a.notice('tv'); b.notice('old_fire');
  const c = new GameState(storage, HOUSES.first.save), d = new GameState(storage, HOUSES.home.save); assert.ok(c.load() && d.load()); assert.deepEqual([c.fragments, d.fragments], [['tv'], ['old_fire']]);
  assert.ok(new GameState(storage).load(), 'saves from before there were two houses still open');
});

test('the garden at midnight: light enough to draw, and nothing in it is broken', () => {
  const o = buildOutside(); let tris = 0, calls = 0, lit = 0, n = 0;
  o.scene.traverse((m) => { if (!m.isMesh) return; calls++; tris += m.geometry.index.count / 3; const { position: p, color: c } = m.geometry.attributes; for (const v of p.array) assert.ok(Number.isFinite(v)); for (const v of c.array) { assert.ok(v >= 0 && v <= 2); lit += v; n++; } });
  assert.ok(tris < 20000 && calls < 16, `${tris} triangles, ${calls} draw calls`); assert.ok(lit / n > 0.1 && lit / n < 0.5, `midnight, not dark: ${(lit / n).toFixed(2)}`);
  for (const a of [1.33, 1.78, 2.22, 2.4]) { o.resize(a); o.drift(3); assert.ok(o.camera.fov > 20 && o.camera.fov < 50); }
});
