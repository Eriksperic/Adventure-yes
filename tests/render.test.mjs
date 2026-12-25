import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TEXTURE_METRES, getPixels, getTexture, warmTextures } from '../game/js/ps1/textures.js';
import * as surfaces from '../game/js/ps1/art-surfaces.js';
import * as scenes from '../game/js/ps1/art-scenes.js';
import { calendar, CALENDAR } from '../game/js/ps1/art-objects.js';
import { Px, noise, rng } from '../game/js/ps1/paint.js';
import { LightRig } from '../game/js/ps1/material.js';
import { DustMotes } from '../game/js/ps1/motes.js';
import { Mirror } from '../game/js/ps1/mirror.js';

const NAMES = Object.keys(TEXTURE_METRES);
const ALPHA = ['leaf_spray', 'spray_gold', 'tree_line', 'plant_leaf', 'stars', 'dust', 'height_marks', 'carpet_dents'];
const TILING = ['wallpaper_hall', 'wallpaper_hall_b', 'wallpaper_living', 'wallpaper_bed', 'wallpaper_kitchen', 'tile_bath', 'carpet_living', 'carpet_hall', 'carpet_bed', 'lino_kitchen',
  'tile_floor_bath', 'stair_carpet', 'ceiling', 'wood_dark', 'wood_light', 'wood_panel', 'fabric_couch', 'fabric_blanket_a', 'fabric_blanket_b', 'sheet', 'towel', 'curtain',
  'metal_fridge', 'plastic_beige', 'plastic_white', 'counter', 'chrome', 'brass', 'porcelain', 'glass', 'water', 'pine_floor', 'pine_boards', 'pine_orange', 'tile_green', 'wallpaper_old', 'gingham', 'pine_ceiling', 'seat_cloth', 'wall_border', 'wallpaper_old_hall', 'ceiling_hall',
  'floor_tile_brown', 'floor_chequer', 'tile_white', 'parquet', 'plaster_pink', 'wallpaper_leaf', 'wallpaper_plain', 'wallpaper_navy', 'curtain_flowers', 'curtain_fern', 'blind_stars', 'rug_shag', 'cushion_lines', 'stone_sill', 'towel_check', 'cellar_floor', 'cellar_wall', 'brick_fire', 'blanket_grey', 'wicker', 'brick_wall', 'roof_tile', 'roof_corrugated', 'timber_red', 'grass_lawn', 'grass_field', 'leaf_mass', 'leaf_gold'];

test('every texture paints: sane size, right length, a small 15-bit palette', () => {
  for (const name of NAMES) {
    const { width: w, height: h, data } = getPixels(name);
    assert.ok(w >= 16 && w <= 128 && h >= 16 && h <= 128 && w % 4 === 0 && h % 4 === 0, `${name} ${w}x${h}`);
    assert.ok(data instanceof Uint8Array && data.length === w * h * 4, name);
    const colours = new Set();
    for (let i = 0; i < data.length; i += 4) {
      if (!data[i + 3]) continue;
      colours.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
      for (let k = 0; k < 3; k++) assert.equal(data[i + k], ((data[i + k] >> 3) << 3) | (data[i + k] >> 5), `${name} is not 15-bit`);
    }
    assert.ok(colours.size <= 48 && (colours.size >= 4 || ALPHA.includes(name)), `${name}: ${colours.size} colours`);
  }
});

test('photos are big enough to look at full screen, and share one shape', () => {
  for (const n of ['photo_0', 'photo_1', 'photo_2', 'photo_3', 'photo_4', 'photo_blank', 'photo_blank_0', 'photo_blank_4']) { const { width, height } = getPixels(n); assert.deepEqual([width, height], [128, 96], n); }
});

test('painting is deterministic', () => {
  for (const [mod, name] of [[surfaces, 'wallpaper_hall'], [surfaces, 'carpet_living'], [surfaces, 'counter'], [scenes, 'photo_0'], [scenes, 'window_night']]) assert.deepEqual(mod[name]().data, mod[name]().data, name);
  assert.deepEqual(calendar().data, new Uint8Array(getPixels('calendar').data));
});

test('unknown names throw, including names inherited from Object', () => {
  assert.throws(() => getPixels('nope'), /Unknown texture/); assert.throws(() => getPixels('toString'), /Unknown texture/);
});

test('only the cut-outs have transparency, and they really have it', () => {
  for (const name of NAMES) {
    const { data } = getPixels(name); let clear = 0, solid = 0;
    for (let i = 3; i < data.length; i += 4) { if (data[i] === 0) clear++; else solid++; if (!ALPHA.includes(name)) assert.equal(data[i], 255, name); }
    if (ALPHA.includes(name)) assert.ok(clear > data.length / 4 * 0.15 && solid > 40, `${name}: ${clear} clear, ${solid} solid`);
    const t = getTexture(name); assert.equal(t.magFilter, THREE.NearestFilter); assert.equal(t.generateMipmaps, !ALPHA.includes(name) && !name.startsWith('tv_static'), name);
  }
});

test('tiling textures have no seam: the wrap is no rougher than the roughest place inside', () => {
  for (const name of TILING) {
    const { width: w, height: h, data } = getPixels(name), at = (x, y, k) => data[(y * w + x) * 4 + k];
    const step = (n, len, get) => { let s = 0; for (let i = 0; i < len; i++) for (let k = 0; k < 3; k++) s += Math.abs(get(n, i, k)); return s / len / 3; };
    const cols = Array.from({ length: w }, (_, x) => step(x, h, (a, i, k) => at(a, i, k) - at((a + 1) % w, i, k)));
    const rows = Array.from({ length: h }, (_, y) => step(y, w, (a, i, k) => at(i, a, k) - at(i, (a + 1) % h, k)));
    for (const [axis, d] of [['x', cols], ['y', rows]]) { const seam = d.pop(), worst = Math.max(...d); assert.ok(seam <= worst * 1.1 + 1, `${name} ${axis}: seam ${seam.toFixed(1)}, worst inside ${worst.toFixed(1)}`); }
  }
});

test('floors and ceilings stay low in contrast', () => {
  for (const name of ['carpet_living', 'carpet_hall', 'carpet_bed', 'ceiling']) {
    const { data } = getPixels(name), l = []; for (let i = 0; i < data.length; i += 4) l.push(data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11);
    const m = l.reduce((a, b) => a + b) / l.length, sd = Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / l.length); assert.ok(sd < 15, `${name} sd ${sd.toFixed(1)}`);
  }
});

test('wallpaper_hall_b is almost wallpaper_hall', () => {
  const a = getPixels('wallpaper_hall').data, b = getPixels('wallpaper_hall_b').data; let n = 0;
  for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++;
  const share = n / (a.length / 4); assert.ok(share > 0.01 && share < 0.12, `${(share * 100).toFixed(1)}% differ`);
});

test('the four static frames differ', () => {
  const f = [0, 1, 2, 3].map((i) => getPixels(`tv_static_${i}`).data);
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) assert.notDeepEqual(f[i], f[j]);
});

test('the calendar is a real month', () => {
  const d = new Date(Date.UTC(CALENDAR.year, CALENDAR.month - 1, 1));
  assert.equal(CALENDAR.year, 1995); assert.equal(d.getUTCDay(), CALENDAR.first); assert.equal(new Date(Date.UTC(CALENDAR.year, CALENDAR.month, 0)).getUTCDate(), CALENDAR.days);
});

test('getTexture is cached and stores rows bottom-up', () => {
  const t = getTexture('alarm_clock'), { width: w, height: h, data } = getPixels('alarm_clock');
  assert.equal(t, getTexture('alarm_clock')); assert.deepEqual(t.image.data.slice(0, w * 4), data.slice((h - 1) * w * 4));
});

test('warmTextures finishes', async () => { await warmTextures(['chrome', 'brass'], 0); });

test('paint: noise wraps, drawing clips or wraps', () => {
  const n = noise(rng('t'), 5, 3); assert.ok(Math.abs(n(0, 0.4) - n(1, 0.4)) < 1e-6); assert.ok(Math.abs(n(0.3, 0) - n(0.3, 1)) < 1e-6);
  const clip = new Px(8, 8, 0).rect(6, 6, 5, 5, 0xffffff), wrap = new Px(8, 8, 0, { wrap: true }).rect(6, 6, 5, 5, 0xffffff);
  assert.equal(clip.d[0], 0); assert.equal(wrap.d[0], 255);
});

test('motes and mirror build without a GPU', () => {
  const rig = new LightRig(); rig.addLight({ id: 'a', position: [1, 2, 1] });
  const m = new DustMotes({ rig, bounds: [0, 6, 0, 5], count: 50 }); m.update(0.016, 1);
  assert.deepEqual(m.uniforms.uSpan.value.toArray().map((v) => +v.toFixed(2)), [6, 2.35, 5]); assert.equal(m.object.geometry.attributes.position.count, 50);
  assert.deepEqual(new DustMotes({ rig, bounds: { min: [1, 0.5, 2], max: [2, 2, 4] }, count: 5 }).uniforms.uSpan.value.toArray(), [1, 1.5, 2]);
  const mirror = new Mirror({ rig, size: [0.62, 0.8], position: [1.2, 1.55, 0.03], yaw: 0 });
  assert.ok(mirror.mesh.isMesh); assert.equal(mirror.figure, null); assert.equal(mirror.fog, 0);
});

test('the mirror shows this very frame, never an older one, and hides its figure from the room', () => {
  const rig = new LightRig(), mirror = new Mirror({ rig, size: [0.6, 0.8], position: [0, 1.5, 0], yaw: 0 });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(); scene.add(mirror.mesh);
  const seen = new Map(); let target = null; mirror.figure = new THREE.Object3D();
  const ps1 = { lost: false, renderer: { getRenderTarget: () => target, setRenderTarget: (t) => { target = t; }, render: () => { assert.ok(mirror.figure.visible && !mirror.mesh.visible); seen.set(target.texture, { x: camera.position.x, figure: mirror.figure.position.x }); } } };
  for (let i = 0; i < 120; i++) { camera.position.set(i / 60, 1.5, 1.2); mirror.update(ps1, scene, camera); assert.deepEqual(seen.get(mirror.uniforms.tSeen.value), { x: i / 60, figure: i / 60 }); assert.ok(!mirror.figure.visible && mirror.mesh.visible); assert.equal(target, null); }
});

test('no two art files paint a texture of the same name', async () => {
  const seen = new Map(), { readdirSync } = await import('node:fs'), dir = new URL('../game/js/ps1/', import.meta.url);
  for (const f of readdirSync(dir).filter((n) => /^art-.*\.js$/.test(n))) for (const [name, v] of Object.entries(await import(new URL(f, dir)))) if (typeof v === 'function') { assert.ok(!seen.has(name), `${name} is in both ${seen.get(name)} and ${f}`); seen.set(name, f); }
});
