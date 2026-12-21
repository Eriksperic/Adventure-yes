import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSpace } from '../game/js/house/space.js';
import { getPixels } from '../game/js/ps1/textures.js';

test('evening darkens a room and morning puts everything back exactly', () => {
  const s = buildSpace('main'), u = s.rig.uniforms, sum = (c) => c.r + c.g + c.b;
  const snap = () => JSON.stringify([u.uAmbient.value, u.uFogColor.value, s.rig.lights.map((l) => [l.intensity, l.color])]);
  s.setEvening(0); const day = snap(), ambient = sum(u.uAmbient.value), fog = sum(u.uFogColor.value);
  s.setEvening(1);
  assert.ok(sum(u.uAmbient.value) < ambient * 0.8 && sum(u.uFogColor.value) < fog * 0.8);
  assert.ok(sum(u.uAmbient.value) > 0.5, 'still possible to see');
  s.setEvening(0); assert.equal(snap(), day);
});

test("the neighbour's window is the only thing that changes across the street", () => {
  const a = getPixels('window_day').data, b = getPixels('window_day_lit').data; let changed = 0;
  for (let i = 0; i < a.length; i += 4) if ([0, 1, 2].reduce((d, k) => d + Math.abs(a[i + k] * 0.7 - b[i + k]), 0) > 60) changed++; // the lit view is painted at 0.7
  assert.ok(changed > 40 && changed < 1200, `${changed} pixels`);
  const s = buildSpace('main'), maps = () => { const m = []; s.group.traverse((o) => { if (o.name === 'pane') m.push(o.material.uniforms.map.value); }); return m; };
  const off = maps(); s.setNeighbour(true); assert.ok(maps().every((t, i) => t !== off[i])); s.setNeighbour(false); assert.deepEqual(maps().map((t) => t.uuid), off.map((t) => t.uuid));
});
