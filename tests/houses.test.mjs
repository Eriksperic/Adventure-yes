import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { HOUSES, LAYOUT } from '../game/js/house/layout.js';
import { GameState } from '../game/js/story/state.js';
import { buildOutside, gardenView } from '../game/js/house/outside.js';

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
  assert.ok(tris < 34000 && calls < 16, `${tris} triangles, ${calls} draw calls`); assert.ok(lit / n > 0.08 && lit / n < 0.5, `midnight, not dark: ${(lit / n).toFixed(2)}`);
  for (const a of [1.33, 1.78, 2.22, 2.4]) { o.resize(a); o.drift(3); assert.ok(o.camera.fov > 20 && o.camera.fov < 50); }
});

test('the garden seen from indoors: near enough to be drawn, clear of the rooms, and only built once', () => {
  const wall = LAYOUT.old_living.rooms.find((r) => r.id === 'old_dining').bounds, v = new THREE.Vector3();
  for (const [kind, eyes] of [['kitchen', [[2, 1.5, 2]]], ['living', [[1.5, 1.5, -3], [-3, 1.5, -0.5]]]]) {
    const a = gardenView(kind), b = gardenView(kind); let tris = 0, calls = 0; a.updateMatrixWorld(true);
    a.children.forEach((m, i) => {
      calls++; tris += m.geometry.index.count / 3; assert.equal(m.geometry, b.children[i].geometry);
      const p = m.geometry.attributes.position; for (let j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j).applyMatrix4(m.matrixWorld); assert.ok(eyes.some((e) => Math.hypot(v.x - e[0], v.y - e[1], v.z - e[2]) < 60), `${kind}: beyond what the camera sees`); assert.ok(!(v.x > -4 && v.x < wall[1] && v.z > wall[2] && v.z < 9 && v.y > 0.1 && v.y < 9), `${kind}: in the house at ${v.toArray().map((n) => n.toFixed(1))}`); }
    });
    assert.ok(tris < 16000 && calls <= 15, `${kind}: ${tris} triangles, ${calls} draw calls`);
  }
});

test('the windows are where the photograph has them: two on the long wall, none for the dining room there', () => {
  const east = Object.values(LAYOUT).flatMap((s) => s.windows).filter((w) => /^old/.test(w.room) && w.pos[0] === 3.15); assert.deepEqual(east.map((w) => w.room).sort(), ['old_bedroom', 'old_kitchen']);
  const porch = LAYOUT.old_living.windows.filter((w) => w.view === 'porch'); assert.equal(porch.length, 2); assert.ok(porch.every((w) => w.pos[2] === -3.6)); assert.equal(porch.filter((w) => w.door).length, 1);
});
