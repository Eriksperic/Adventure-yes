import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Player } from '../game/js/player.js';
import { buildSpace } from '../game/js/house/space.js';
import { LAYOUT } from '../game/js/house/layout.js';

const near = (a, b, eps = 1e-3, msg = '') => assert.ok(Math.abs(a - b) < eps, `${msg} ${a} is not ${b}`);
/** Endless flat floor, so walking can be measured. */
const field = (step = 'carpet', eyeHeight = 1.55) => ({ layout: { eyeHeight }, colliders: [], floorY: () => 0, roomAt: () => ({ step }) });
const NONE = { x: 0, y: 0 };
const make = (at = { pos: [0, 0, 0], yaw: 0 }) => { const camera = new THREE.PerspectiveCamera(), p = new Player(camera); p.teleport(at); return p; };
const walk = (p, seconds, move, space = field(), fps = 60) => { for (let i = 0; i < Math.round(seconds * fps); i++) p.update(1 / fps, { move, look: NONE }, space); };

test('move.y walks along the view, move.x to the right of it', () => {
  for (const [yaw, move, x, z] of [[0, { x: 0, y: 1 }, 0, -1], [0, { x: 1, y: 0 }, 1, 0], [Math.PI / 2, { x: 0, y: 1 }, -1, 0], [Math.PI / 2, { x: 1, y: 0 }, 0, -1]]) {
    const p = make({ pos: [0, 0, 0], yaw }); walk(p, 2, move);
    const l = Math.hypot(p.position.x, p.position.z); near(p.position.x / l, x); near(p.position.z / l, z);
  }
});

test('a slow walk, about 1.7 m/s, and no faster diagonally', () => {
  const speed = (move) => { const p = make(); walk(p, 2, move); const a = p.position.clone(); walk(p, 1, move); return a.distanceTo(p.position); };
  near(speed({ x: 0, y: 1 }), 1.7, 0.1); near(speed({ x: 1, y: 1 }), speed({ x: 0, y: 1 }), 0.01);
  near(speed({ x: 0, y: 0.5 }), speed({ x: 0, y: 1 }) / 2, 0.01, 'half a stick is half the speed');
});

test('slight inertia: speed builds and fades instead of switching', () => {
  const p = make(); p.update(1 / 60, { move: { x: 0, y: 1 }, look: NONE }, field());
  assert.ok(-p.position.z < 1.7 / 60 / 2);
  walk(p, 2, { x: 0, y: 1 }); const z = p.position.z; walk(p, 1, NONE);
  assert.ok(z - p.position.z > 0.05 && z - p.position.z < 0.4, `coasted ${z - p.position.z}`);
  const rest = p.position.z; walk(p, 1, NONE); near(p.position.z, rest);
});

test('movement and footsteps do not depend on the frame rate', () => {
  const run = (fps) => { const p = make(); let steps = 0; p.onStep = () => steps++; walk(p, 3, { x: 0.3, y: 1 }, field(), fps); walk(p, 1, NONE, field(), fps); return [p.position.x, p.position.z, steps]; };
  const [x, z, n] = run(120);
  for (const fps of [15, 30, 60]) { const r = run(fps); near(r[0], x, 0.005, `${fps}`); near(r[1], z, 0.005, `${fps}`); assert.equal(r[2], n, `${fps} fps`); }
});

test('look: +x turns right, +y looks up, pitch is clamped', () => {
  const p = make(), s = field();
  p.update(1 / 60, { move: NONE, look: { x: 0.5, y: 0.3 } }, s);
  near(p.yaw, -0.5); near(p.pitch, 0.3);
  const f = new THREE.Vector3(); p.camera.updateMatrixWorld(true); p.camera.getWorldDirection(f);
  assert.ok(f.x > 0.3 && f.y > 0.2 && f.z < 0);
  p.update(1 / 60, { move: NONE, look: { x: 0, y: 9 } }, s); assert.ok(p.pitch < Math.PI / 2 && p.pitch > 1);
  p.update(1 / 60, { move: NONE, look: { x: 0, y: -99 } }, s); assert.ok(p.pitch > -Math.PI / 2 && p.pitch < -1);
});

test('footsteps: about two a second, named after the surface, silent when standing or pushing at a wall', () => {
  const p = make(), heard = []; p.onStep = (s) => heard.push(s);
  walk(p, 5, { x: 0, y: 1 }, field('lino'));
  assert.ok(heard.length >= 8 && heard.length <= 12, `${heard.length}`); assert.ok(heard.every((s) => s === 'lino'));
  walk(p, 1, NONE); heard.length = 0; walk(p, 3, NONE); assert.equal(heard.length, 0);
  const wall = { ...field(), colliders: [{ minX: -9, maxX: 9, minZ: p.position.z - 2, maxZ: p.position.z - 0.5, id: 'w' }] };
  walk(p, 1, { x: 0, y: 1 }, wall); heard.length = 0; walk(p, 3, { x: 0, y: 1 }, wall); assert.equal(heard.length, 0);
});

test('a footstep lands when the head is lowest', () => {
  const p = make(), s = field(), ys = [], at = []; p.onStep = () => at.push(ys.length);
  for (let i = 0; i < 600; i++) { p.update(1 / 120, { move: { x: 0, y: 1 }, look: NONE }, s); ys.push(p.camera.position.y); }
  for (const i of at.slice(3, -1)) { const w = ys.slice(i - 12, i + 13), low = w.indexOf(Math.min(...w)) + i - 12; assert.ok(Math.abs(low - i) <= 4, `step at ${i}, lowest at ${low}`); }
});

test('head bob is gentle and can be turned off', () => {
  const range = (bob) => { const p = make(), s = field(), ys = []; p.settings.bob = bob; walk(p, 2, { x: 0, y: 1 }, s); for (let i = 0; i < 120; i++) { walk(p, 1 / 60, { x: 0, y: 1 }, s); ys.push(p.camera.position.y); } return Math.max(...ys) - Math.min(...ys); };
  assert.ok(range(true) > 0.01 && range(true) < 0.06, `${range(true)}`); near(range(1), range(true)); near(range(0.5), range(1) / 2, 0.003);
  assert.equal(range(false), 0); assert.equal(range(0), 0);
});

test('eye height eases to that of the space you are in', () => {
  const p = make(), low = field('carpet', 1.15); p.settings.bob = false;
  walk(p, 3, NONE, field()); near(p.eyeHeight, 1.55, 0.01); near(p.camera.position.y, 1.55, 0.01);
  p.teleport({ pos: [0, 0, 0], yaw: 0 }); walk(p, 0.1, NONE, low);
  assert.ok(p.eyeHeight < 1.55 && p.eyeHeight > 1.35, `${p.eyeHeight}`);
  walk(p, 4, NONE, low); near(p.eyeHeight, 1.15, 0.01);
});

test('teleport places, turns and stills the player, and shows it at once', () => {
  const p = make(); walk(p, 2, { x: 0, y: 1 });
  p.teleport({ pos: [3, 2.6, 4], yaw: 1 });
  assert.deepEqual(p.position.toArray(), [3, 2.6, 4]); assert.equal(p.yaw, 1); assert.equal(p.pitch, 0);
  near(p.camera.position.x, 3, 0.02); near(p.camera.position.y, 2.6 + p.eyeHeight, 0.05); near(p.camera.rotation.y, 1);
  walk(p, 0.5, NONE, { ...field(), floorY: () => 2.6 }); near(p.position.x, 3); near(p.position.z, 4);
});

test('disabled: neither moves nor turns', () => {
  const p = make(); p.enabled = false; walk(p, 1, { x: 0, y: 1 }); near(p.position.z, 0);
  p.update(0.016, { move: NONE, look: { x: 1, y: 1 } }, field()); assert.equal(p.yaw, 0); assert.equal(p.pitch, 0);
});

test('a frozen tab does not fling the player', () => {
  const p = make(), s = field(); walk(p, 1, { x: 0, y: 1 }); const z = p.position.z;
  p.update(30, { move: { x: 0, y: 1 }, look: NONE }, s); assert.ok(z - p.position.z < 1);
  p.update(0, { move: { x: 0, y: 1 }, look: NONE }, s); p.update(NaN, { move: { x: 0, y: 1 }, look: NONE }, s);
  assert.ok(Number.isFinite(p.position.z) && Number.isFinite(p.camera.position.y));
});

test('climbs the real stairs from door to door', () => {
  const s = buildSpace('stairs'), bottom = s.doors.find((d) => d.id === 'bottom'), top = s.doors.find((d) => d.id === 'top');
  const p = make(bottom.spawn); let prev = p.position.y, biggest = 0;
  for (let i = 0; i < 60 * 5; i++) { p.update(1 / 60, { move: { x: 0, y: 1 }, look: NONE }, s); biggest = Math.max(biggest, Math.abs(p.position.y - prev)); prev = p.position.y; }
  near(p.position.y, 2.6, 0.01); assert.ok(p.position.z < top.spawn.pos[2]); assert.ok(biggest < 0.03);
});

test('walks from the couch through the archway to the end of the hall, hearing carpet all the way', () => {
  const s = buildSpace('main'), p = make(LAYOUT.main.spawns.start), heard = new Set(); p.onStep = (n) => heard.add(n);
  for (const [x, z] of [[2.7, 1], [5, 1], [5.5, 2.5], [16.5, 2.5]]) for (let i = 0; i < 60 * 12 && Math.hypot(p.position.x - x, p.position.z - z) > 0.1; i++) {
    p.yaw = Math.atan2(-(x - p.position.x), -(z - p.position.z)); p.update(1 / 60, { move: { x: 0, y: 1 }, look: NONE }, s);
  }
  assert.ok(p.position.x > 16.3, `stopped at ${p.position.toArray()}`); assert.deepEqual([...heard], ['carpet']);
});
