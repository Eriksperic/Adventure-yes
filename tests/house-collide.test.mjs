import test from 'node:test';
import assert from 'node:assert/strict';
import { slide } from '../game/js/house/collide.js';

const R = 0.28;
const box = (minX, maxX, minZ, maxZ, id = 'b') => ({ minX, maxX, minZ, maxZ, id });
const ROOM = [box(-1, 0, -1, 5), box(4, 5, -1, 5), box(-1, 5, -1, 0), box(-1, 5, 4, 5)]; // interior 0..4 x 0..4
const distance = (p, b) => Math.hypot(Math.max(b.minX - p.x, 0, p.x - b.maxX), Math.max(b.minZ - p.z, 0, p.z - b.maxZ));
const near = (a, b, eps = 1e-3) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);
function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

test('free movement is untouched', () => {
  assert.deepEqual(slide({ x: 1, z: 1 }, 0.5, 0.25, ROOM, R), { x: 1.5, z: 1.25 });
});

test('stops a radius short of a wall, however large the step', () => {
  for (const step of [0.1, 1, 10, 1e4]) near(slide({ x: 3.7, z: 2 }, step, 0, ROOM, R).x, 4 - R);
});

test('a thin wall is never tunnelled', () => {
  const p = slide({ x: 1, z: 2 }, 3, 0, [box(2, 2.01, 0, 4)], R);
  near(p.x, 2 - R);
});

test('slides along a wall, keeping the sideways part of the movement', () => {
  const p = slide({ x: 3.6, z: 1 }, 1, 1, ROOM, R);
  near(p.x, 4 - R); near(p.z, 2);
});

test('pushing into an inside corner rests there without jitter, and lets go again', () => {
  let p = { x: 3, z: 3 };
  for (let i = 0; i < 50; i++) p = slide(p, 0.05, 0.03, ROOM, R);
  const rest = p;
  for (let i = 0; i < 50; i++) { p = slide(p, 0.05, 0.03, ROOM, R); near(p.x, rest.x, 1e-9); near(p.z, rest.z, 1e-9); }
  p = slide(p, -0.5, -0.5, ROOM, R);
  near(p.x, rest.x - 0.5); near(p.z, rest.z - 0.5);
});

test('clipping an outside corner deflects around it instead of stopping dead', () => {
  let p = { x: 0, z: 0.2 };
  const post = [box(1, 1.5, -1, 0)]; // the lower part of the body clips this box's corner
  for (let i = 0; i < 200; i++) p = slide(p, 0.02, 0, post, R);
  assert.ok(p.x > 2, `stuck at ${p.x}`);
});

test('a gap too thin to pass blocks, and the way back stays open', () => {
  const pair = [box(1, 2, -2, -0.2), box(1, 2, 0.2, 2)];
  let p = { x: 0, z: 0.03 };
  for (let i = 0; i < 100; i++) p = slide(p, 0.05, 0.001, pair, R);
  assert.ok(p.x < 1.1);
  p = slide(p, -0.5, 0, pair, R);
  assert.ok(p.x < 0.6);
});

test('a gap a little wider than the body can be walked through when slightly off centre', () => {
  const pair = [box(1, 2, -2, -0.3), box(1, 2, 0.3, 2)];
  let p = { x: 0, z: 0.2 };
  for (let i = 0; i < 200; i++) p = slide(p, 0.03, 0, pair, R);
  assert.ok(p.x > 2.5, `stuck at ${p.x}, ${p.z}`);
});

test('a wall that has moved over the player pushes them back out', () => {
  const p = slide({ x: 0.1, z: 2 }, 0, 0, ROOM, R);
  near(p.x, R); near(p.z, 2);
});

test('writes into `out` when given one, so callers can avoid garbage', () => {
  const out = { x: 0, z: 0 };
  assert.equal(slide({ x: 1, z: 1 }, 1, 0, ROOM, R, out), out);
  assert.equal(out.x, 2);
});

test('random boxes, random walks: never inside a collider', () => {
  const rand = rng(7);
  for (let world = 0; world < 60; world++) {
    const boxes = [...ROOM];
    for (let i = 0; i < 6; i++) { const x = rand() * 3.5, z = rand() * 3.5; boxes.push(box(x, x + 0.02 + rand() * 0.8, z, z + 0.02 + rand() * 0.8)); }
    let p = null;
    for (let tries = 0; tries < 500 && !p; tries++) { const c = { x: rand() * 4, z: rand() * 4 }; if (boxes.every((b) => distance(c, b) >= R)) p = c; }
    if (!p) continue;
    for (let i = 0; i < 1500; i++) {
      const a = rand() * 7, len = rand() < 0.05 ? rand() * 50 : rand() * 0.3;
      p = slide(p, Math.cos(a) * len, Math.sin(a) * len, boxes, R);
      for (const b of boxes) assert.ok(distance(p, b) >= R - 1e-6, `world ${world} step ${i}: ${distance(p, b)}`);
    }
  }
});
