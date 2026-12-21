import test from 'node:test';
import assert from 'node:assert/strict';
import { LAYOUT, doorSpawn, propFootprint, DOOR } from '../game/js/house/layout.js';
import { TEXTURE_METRES } from '../game/js/ps1/textures.js';

const inRoom = (space, x, z, pad = 0) => space.rooms.some(({ bounds: [a, b, c, d] }) => x >= a - pad && x <= b + pad && z >= c - pad && z <= d + pad);

test('every door leads to a door that exists', () => {
  for (const s of Object.values(LAYOUT)) for (const d of s.doors) assert.ok(LAYOUT[d.to.space].doors.some((x) => x.id === d.to.door), `${d.id} -> ${JSON.stringify(d.to)}`);
});

test('ids are unique across the house, except the two bedrooms, which mirror each other', () => {
  const seen = new Set();
  for (const [sid, s] of Object.entries(LAYOUT)) { if (sid === 'bed2') continue; for (const p of s.props) { assert.ok(!seen.has(p.id), p.id); seen.add(p.id); } }
});

test('props are inside a room and door/start spawns are standable', () => {
  const R = 0.28;
  for (const [sid, s] of Object.entries(LAYOUT)) {
    for (const p of s.props) assert.ok(inRoom(s, p.pos[0], p.pos[2], 0.02), `${sid}/${p.id} outside`);
    const spots = [...s.doors.map((d) => [`door ${d.id}`, doorSpawn(sid, d.id).pos]), ...Object.entries(s.spawns).map(([k, v]) => [k, v.pos])];
    for (const [name, [x, , z]] of spots) {
      assert.ok(inRoom(s, x, z), `${sid} ${name} spawn outside`);
      for (const p of s.props) { const f = propFootprint(p); if (f) assert.ok(x + R < f[0] || x - R > f[1] || z + R < f[2] || z - R > f[3], `${sid} ${name} spawn blocked by ${p.id}`); }
    }
  }
});

test('solid props do not overlap doors', () => {
  for (const [sid, s] of Object.entries(LAYOUT)) for (const d of s.doors) for (const p of s.props) {
    const f = propFootprint(p); if (!f) continue;
    const alongX = Math.abs(Math.sin(d.yaw)) < 0.5, h = DOOR.width / 2, [x, , z] = d.pos;
    const b = alongX ? [x - h, x + h, z - 0.3, z + 0.3] : [x - 0.3, x + 0.3, z - h, z + h];
    assert.ok(b[1] <= f[0] || b[0] >= f[1] || b[3] <= f[2] || b[2] >= f[3], `${sid}: ${p.id} blocks door ${d.id}`);
  }
});

test('layout only names known textures', () => {
  for (const s of Object.values(LAYOUT)) for (const r of s.rooms) for (const k of ['wall', 'floor', 'ceiling']) assert.ok(r[k] in TEXTURE_METRES, r[k]);
});

test('light, sound and switch references resolve within their space', () => {
  for (const [sid, s] of Object.entries(LAYOUT)) for (const p of s.props) {
    if (p.light) assert.ok(s.lights.some((l) => l.id === p.light), `${sid}/${p.id} light ${p.light}`);
    for (const t of p.switches ?? []) assert.ok(s.props.some((q) => q.id === t), `${sid}/${p.id} switches ${t}`);
    if (p.prop === 'light_switch') assert.ok(p.switches?.length, `${sid}/${p.id} does nothing`);
  }
});
