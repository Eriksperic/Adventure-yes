import test from 'node:test';
import assert from 'node:assert/strict';
import v8 from 'node:v8';
import vm from 'node:vm';
import * as THREE from 'three';
import { LightRig } from '../game/js/ps1/material.js';
import { TEXTURE_METRES } from '../game/js/ps1/textures.js';
import { LAYOUT, propFootprint } from '../game/js/house/layout.js';
import { buildProp, PROP_NAMES } from '../game/js/props/index.js';

const rig = () => new LightRig();
const ALL = Object.entries(LAYOUT).flatMap(([space, s]) => s.props.map((p) => ({ ...p, space })));
const CEILING = new Set(['ceiling_fan', 'ceiling_light', 'fluorescent_light', 'exhaust_fan', 'stars_ceiling', 'old_ball', 'home_spots', 'home_dandelion', 'home_iron_lamp']);
const RECESS = new Set(['home_bath_sill', 'home_bay_sill', 'home_bay_radiator', 'home_glass_balls']);
const WALL = new Set(['home_porch_door', 'home_round_mirror', 'home_oval', 'home_hall_mirror', 'home_keypad', 'home_mirror_cabinet', 'home_hooks', 'home_drying_rack', 'home_plaque', 'home_globe_lamp', 'home_thermometer', 'home_sconce', 'home_poster', 'home_red_towel', 'home_door_clock', 'home_curtains', 'home_sill', 'home_uplight', 'home_gold_mirror', 'home_tall_mirror', 'home_closet_door', 'home_blind', 'home_birch_doors', 'home_meter', 'home_moon', 'home_jacket', 'wall_clock', 'photo', 'light_switch', 'thermostat', 'calendar', 'towel_rail', 'mirror_frame', 'height_marks', 'old_sill', 'old_valance', 'old_poster', 'old_board', 'old_clock', 'old_cat', 'old_towels', 'old_wainscot', 'old_frame', 'old_glass_door', 'old_sconce', 'old_calendar']);
const SOFT = 0.03;

/** Bounds of what is actually drawn (setFromObject would count hidden meshes too). */
function bounds(g) {
  const box = new THREE.Box3(), v = new THREE.Vector3();
  g.updateMatrixWorld(true);
  g.traverseVisible((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (const i of o.geometry.index.array) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); });
  return box;
}
function cost(g) { let tris = 0, calls = 0; g.traverseVisible((o) => { if (o.isMesh) { calls++; tris += Math.min(o.geometry.index.count, o.geometry.drawRange.count) / 3; } }); return { tris, calls }; }
const run = (g, seconds, dt = 1 / 30, each = () => {}) => { for (let t = 0; t < seconds; t += dt) { g.userData.update?.(dt, t); each(t); } };
const placed = (p) => { const g = buildProp(p.prop, rig(), p.opts); g.position.set(...p.pos); g.rotation.y = p.yaw; g.updateMatrixWorld(true); return g; };

test('every prop in the layout exists, plus the figure', () => {
  for (const p of ALL) assert.ok(PROP_NAMES.includes(p.prop), p.prop);
  assert.ok(PROP_NAMES.includes('figure'));
  assert.throws(() => buildProp('waterbed', rig()), /Unknown prop/);
  assert.throws(() => buildProp('constructor', rig()), /Unknown prop/);
});

test('props build with their layout options into clean geometry with known textures', () => {
  for (const p of [...ALL, { id: 'figure', prop: 'figure' }, ...PROP_NAMES.map((n) => ({ id: `${n} without opts`, prop: n }))]) {
    const g = buildProp(p.prop, rig(), p.opts);
    assert.ok(g.isGroup, p.id);
    assert.equal(typeof g.userData.set, 'function', p.id); assert.equal(typeof g.userData.parts, 'object', p.id);
    g.traverse((o) => {
      if (!o.isMesh) return;
      if (o.userData.tex) assert.ok(o.userData.tex in TEXTURE_METRES, `${p.id}: ${o.userData.tex}`);
      for (const k of ['position', 'normal', 'uv', 'color']) for (const x of o.geometry.attributes[k].array) if (!Number.isFinite(x)) assert.fail(`${p.id}: ${k} is not finite`);
      const n = o.geometry.attributes.normal, idx = o.geometry.index.array;
      for (const i of idx) { const L = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)); if (Math.abs(L - 1) > 0.01) assert.fail(`${p.id}: normal length ${L}`); }
    });
    const b = bounds(g); assert.ok(!b.isEmpty(), p.id);
  }
});

test('solid props fit their footprint and stand on the floor, also while they move', () => {
  for (const p of ALL.filter((q) => q.solid)) {
    const g = buildProp(p.prop, rig(), p.opts), [w, d] = p.solid;
    const check = (when) => {
      const b = bounds(g);
      assert.ok(b.max.x <= w / 2 + SOFT && -b.min.x <= w / 2 + SOFT && b.max.z <= d / 2 + SOFT && -b.min.z <= d / 2 + SOFT, `${p.id} ${when}: x ${b.min.x.toFixed(3)}..${b.max.x.toFixed(3)} of ${w}, z ${b.min.z.toFixed(3)}..${b.max.z.toFixed(3)} of ${d}`);
      assert.ok(Math.abs(b.min.y) < 0.006, `${p.id} ${when}: lowest point ${b.min.y}`);
    };
    check('at rest');
    if (g.userData.update) { let k = 0; run(g, 14, 1 / 20, (t) => { if (k++ % 10 === 0) check(`after ${t.toFixed(1)} s`); }); }
  }
});

test('wall props stick out of the wall, ceiling props hang from the ceiling', () => {
  for (const p of ALL) {
    const b = bounds(buildProp(p.prop, rig(), p.opts));
    if (WALL.has(p.prop)) { assert.ok(b.min.z >= -0.004 && b.min.z < 0.02, `${p.id} back at ${b.min.z}`); assert.ok(b.max.z > 0 && b.max.z < 0.16, `${p.id} sticks out ${b.max.z}`); }
    if (CEILING.has(p.prop)) { assert.ok(b.max.y <= 0.001 && b.max.y > -0.02, `${p.id} top at ${b.max.y}`); const over = ALL.some((q) => { const f = q.space === p.space && q.solid && propFootprint(q); return f && p.pos[0] > f[0] && p.pos[0] < f[1] && p.pos[2] > f[2] && p.pos[2] < f[3]; }); assert.ok(p.pos[1] + b.min.y > (over ? 1.4 : 1.8), `${p.id} hangs to ${p.pos[1] + b.min.y}`); }
  }
});

test('what stands in a deep window stands inside its recess', () => {
  const on = ALL.filter((p) => RECESS.has(p.prop)); assert.equal(on.length, 4);
  for (const p of on) {
    const w = LAYOUT[p.space].windows.find((q) => q.deep || q.bay), b = bounds(buildProp(p.prop, rig(), p.opts)), sill = w.pos[1] - w.size[1] / 2, y = p.pos[1]; assert.equal(p.pos[2], w.pos[2]);
    assert.ok(b.min.z > -(w.deep ?? w.bay.depth) + 0.02 && b.max.z < 0.001 && b.min.x > -w.size[0] / 2 && b.max.x < w.size[0] / 2 && y + b.max.y < w.pos[1] + w.size[1] / 2, `${p.id}: ${JSON.stringify(b)}`);
    if (p.prop === 'home_bay_radiator') assert.ok(y + b.max.y < sill - 0.045 && b.min.z > -0.17, `${p.id} is under the stone, in its niche: ${JSON.stringify(b)}`);
    else if (p.prop === 'home_glass_balls') assert.ok(y + b.min.y > sill + 0.45, `${p.id} hangs clear of the lamps`);
    else assert.ok(y - sill >= 0 && y - sill < 0.02, `${p.id}: ${y - sill} above the sill`);
  }
});

test('nothing pokes through the walls of its room', () => {
  for (const p of ALL.filter((q) => !RECESS.has(q.prop))) {
    const room = LAYOUT[p.space].rooms.find(({ bounds: [a, b, c, d] }) => p.pos[0] >= a - 0.02 && p.pos[0] <= b + 0.02 && p.pos[2] >= c - 0.02 && p.pos[2] <= d + 0.02), [a, b, c, d] = room.bounds, B = bounds(placed(p)), e = 0.012;
    assert.ok(B.min.x >= a - e && B.max.x <= b + e && B.min.z >= c - e && B.max.z <= d + e && B.max.y <= room.height + e, `${p.space}/${p.id}: ${JSON.stringify(B)} vs ${room.bounds}`);
  }
});

test('things that stand on furniture find a surface there', () => {
  const ray = new THREE.Raycaster();
  for (const p of ALL.filter((q) => q.pos[1] > 0.1 && !WALL.has(q.prop) && !RECESS.has(q.prop) && !CEILING.has(q.prop) && q.prop !== 'upper_cabinet')) {
    const under = ALL.filter((q) => q.space === p.space && q.solid).find((q) => { const f = propFootprint(q); return p.pos[0] > f[0] && p.pos[0] < f[1] && p.pos[2] > f[2] && p.pos[2] < f[3]; });
    assert.ok(under, `${p.id} stands on nothing`);
    ray.set(new THREE.Vector3(p.pos[0], p.pos[1] + 0.04, p.pos[2]), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObject(placed(under))[0];
    assert.ok(hit && Math.abs(hit.point.y - p.pos[1]) < 0.022, `${p.id} at ${p.pos[1]} on ${under.id} at ${hit?.point.y}`);
  }
});

const STATES = {
  tv: ['on'], fridge: ['on', 'open'], ceiling_fan: ['on'], stand_fan: ['on'], exhaust_fan: ['on'], faucet: ['on'], table_lamp: ['on'], ceiling_light: ['on'], fluorescent_light: ['on'],
  light_switch: ['on'], microwave: ['on'], baby_monitor: ['on'], dresser: ['open'], answering_machine: ['blink'], photo: ['flipped'], bed: ['made'], figure: ['height'],
};
const VALUES = { on: [true, false, 1, 0], blink: [true, false], open: [0, 0.5, 1, 2, -1], flipped: [0, 0.5, 1], made: [true, false], height: [0.9, 1.75] };

test('every documented state is accepted, repeatedly and every frame', () => {
  for (const [name, states] of Object.entries(STATES)) for (const s of states) {
    const g = buildProp(name, rig());
    for (const v of VALUES[s]) { run(g, 1.5, 1 / 30, () => assert.equal(g.userData.set(s, v), true, `${name}.${s}`)); const b = bounds(g); assert.ok(Number.isFinite(b.min.x + b.max.y), `${name}.${s}=${v}`); }
  }
  for (const n of PROP_NAMES) assert.equal(buildProp(n, rig()).userData.set('nonsense', 1), false); // unknown states are harmless
});

test('states do what they say', () => {
  const lights = (name) => { const g = buildProp(name, rig(), { on: true }); assert.ok(g.userData.glow > 0.8, name); g.userData.set('on', false); run(g, 3); assert.ok(g.userData.glow < 0.02, `${name} goes dark`); g.userData.set('on', true); run(g, 3); assert.ok(g.userData.glow > 0.8, `${name} comes back`); };
  for (const n of ['tv', 'table_lamp', 'ceiling_light', 'fluorescent_light']) lights(n);

  for (const [name, axis] of [['ceiling_fan', 'y'], ['stand_fan', 'z'], ['exhaust_fan', 'y']]) {
    const g = buildProp(name, rig(), { on: true }), { blades } = g.userData.parts, step = () => { const a = blades.rotation[axis]; g.userData.update(1 / 60, 0); return Math.abs(((blades.rotation[axis] - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI); };
    const full = step(); assert.ok(full > 0.02, `${name} spins from the start`);
    g.userData.set('on', false); const first = step(); assert.ok(first > full * 0.8, `${name} coasts`); run(g, 40); assert.equal(step(), 0, `${name} stops`);
    g.userData.set('on', true); assert.ok(step() < full * 0.1, `${name} spins up slowly`);
  }

  const fridge = buildProp('fridge', rig(), { on: true }), { door, inside } = fridge.userData.parts;
  assert.equal(inside.visible, false); fridge.userData.set('open', 1); assert.equal(inside.visible, true); assert.ok(door.rotation.y < -1.4);
  assert.ok(fridge.userData.glow > 0.9);

  const dresser = buildProp('dresser', rig()), { note, drawer } = dresser.userData.parts, ray = new THREE.Raycaster();
  const eye = new THREE.Vector3(0.1, 1.45, 0.95), look = () => { dresser.updateMatrixWorld(true); const c = bounds(note).getCenter(new THREE.Vector3()); ray.set(eye, c.sub(eye).normalize()); let o = ray.intersectObject(dresser)[0]?.object; while (o && o !== note) o = o.parent; return o === note; };
  dresser.userData.set('open', 1); assert.ok(drawer.position.z > 0.2); assert.ok(look(), 'the note can be seen from standing height');
  eye.y = 1.15; assert.ok(look(), 'and from the lower eye height at night');

  const tap = buildProp('faucet', rig(), { on: true }), { stream, handle } = tap.userData.parts, turned = handle.rotation.y;
  assert.ok(stream.visible); tap.userData.set('on', false); run(tap, 2); assert.equal(stream.visible, false); assert.ok(Math.abs(handle.rotation.y - turned) > 1);

  const photo = buildProp('photo', rig(), { picture: 'photo_0' }); photo.userData.set('flipped', 1); assert.ok(Math.abs(photo.userData.parts.frame.rotation.y - Math.PI) < 1e-6);
  for (let f = 0; f <= 1; f += 0.1) { photo.userData.set('flipped', f); assert.ok(bounds(photo).min.z > -0.004, `photo stays out of the wall at ${f}`); }

  for (const H of [1.0, 1.35, 1.75]) { const f = buildProp('figure', rig(), { height: H }); assert.ok(Math.abs(bounds(f).max.y - H) < 0.05, `figure ${H}: ${bounds(f).max.y}`); }
  const clock = buildProp('wall_clock', rig()), { second } = clock.userData.parts, at = second.rotation.z; let moved = 0; run(clock, 20, 1 / 60, () => { moved = Math.max(moved, Math.abs(second.rotation.z - at)); }); assert.ok(moved > 0.05 && moved < 0.15, 'the second hand twitches but never advances');
});

test('a light that goes out while highlighted stays out when the highlight is removed', () => {
  // the same thing game.js does to whatever the player is looking at
  const highlight = (g, k) => g.traverse((m) => { const u = m.material?.uniforms?.uColor; if (u) u.value.copy(m.userData.baseColor ??= u.value.clone()).multiplyScalar(1 + k); });
  for (const [name, part, state] of [['answering_machine', 'light', 'blink'], ['table_lamp', 'shade', 'on'], ['ceiling_light', 'dome', 'on'], ['tv', 'screen', 'on']]) {
    const g = buildProp(name, rig(), { on: true, blink: true }), color = () => { let c = 0; g.userData.parts[part].traverse((m) => { if (m.isMesh) c = m.material.uniforms.uColor.value.r; }); return c; };
    run(g, 1); highlight(g, 0.3); g.userData.set(state, false); run(g, 4); const out = color(); highlight(g, 0); run(g, 0.5);
    assert.ok(Math.abs(color() - out) < 1e-6 && out < 0.8, `${name}: ${out} -> ${color()}`);
  }
});

test('props survive long frames and zero-length frames', () => {
  for (const n of PROP_NAMES) { const g = buildProp(n, rig(), { on: true }); for (const dt of [0, 5, 0.0001, 1, 0]) g.userData.update?.(dt, 100); const b = bounds(g); assert.ok(Number.isFinite(b.min.x + b.max.x + b.min.y + b.max.y), n); }
});

// old_range is a whole kitchen wall in one piece: sink, stove, cupboards and what is on them
// home_bay_sill is everything on two metres of window board: lamps with cats, plants, figures, leads
// old_pantry is forty separate packets, jars and boxes on eight shelves; the room's own total below still has to hold
test('triangle and draw-call budgets hold', () => {
  for (const n of PROP_NAMES) { const g = buildProp(n, rig(), ALL.find((p) => p.prop === n)?.opts), c = cost(g); assert.ok(c.tris <= ({ figure: 1000, old_range: 3600, old_sideboard: 1100, old_coats: 1500, old_pantry: 1350, home_low_shelf: 1100, home_bay_sill: 1650 }[n] ?? 900), `${n}: ${c.tris} triangles`); assert.ok(c.calls <= (n === 'old_range' ? 12 : 9), `${n}: ${c.calls} draw calls`); }
  for (const [id, s] of Object.entries(LAYOUT)) {
    const sum = s.props.reduce((a, p) => { const c = cost(placed(p)); return { tris: a.tris + c.tris, calls: a.calls + c.calls }; }, { tris: 0, calls: 0 });
    console.log(`${id}: ${s.props.length} props, ${sum.tris} triangles, ${sum.calls} draw calls`);
    const [T, C] = { old: [17500, 155], old_living: [15000, 125] }[id] ?? [14000, 125]; // three rooms, and two: never all of them in sight at once
    assert.ok(sum.tris <= T, `${id}: ${sum.tris}`); assert.ok(sum.calls <= C, `${id}: ${sum.calls} draw calls`);
  }
});

test('update() does not allocate', () => {
  const TIMES = [null, ...Array.from({ length: 1024 }, (_, i) => i / 60)].slice(0); TIMES[0] = 0.5; // a mixed array keeps the numbers boxed, so passing one costs nothing
  v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc');
  for (const n of PROP_NAMES) {
    const g = buildProp(n, rig(), { on: true }), up = g.userData.update; if (!up) continue;
    const N = 20000, frames = (k) => { for (let i = 0; i < k; i++) up(1 / 60, TIMES[i & 1023]); };
    frames(N * 4);
    // the engine may still be compiling during one of the batches, which is not the prop's doing: the quietest of three counts
    let per = Infinity; for (let r = 0; r < 3; r++) { gc(); const before = process.memoryUsage().heapUsed; frames(N); per = Math.min(per, (process.memoryUsage().heapUsed - before) / N); }
    if (per > 8) console.log(`${n}: ${per.toFixed(1)} bytes per update`);
    assert.ok(per < 40, `${n} allocates ${per.toFixed(1)} bytes per update`);
  }
});
