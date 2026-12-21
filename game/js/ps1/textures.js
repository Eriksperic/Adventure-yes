// Procedural textures as plain RGBA pixel arrays (no canvas), so they also work under node.
// SCAFFOLD: placeholder checkers. The render branch replaces the painters; the exported API is fixed.
import * as THREE from 'three';

/** name -> metres covered by one repeat. Every name used in the game must be listed here. */
export const TEXTURE_METRES = {
  wallpaper_hall: 0.8, wallpaper_hall_b: 0.8, wallpaper_living: 0.8, wallpaper_bed: 0.8, wallpaper_kitchen: 0.8, tile_bath: 0.6,
  carpet_living: 1, carpet_hall: 1, carpet_bed: 1, lino_kitchen: 0.8, tile_floor_bath: 0.6, stair_carpet: 1,
  ceiling: 1.2, baseboard: 1, wood_dark: 0.8, wood_light: 0.8, wood_panel: 1, door_white: 1, door_front: 1, door_closet: 1,
  fabric_couch: 0.6, fabric_blanket_a: 0.8, fabric_blanket_b: 0.8, sheet: 0.8, pillow: 0.5, towel: 0.4, curtain: 0.6, rug: 1,
  metal_fridge: 1, plastic_beige: 0.5, plastic_white: 0.5, counter: 0.6, cabinet: 0.6, chrome: 0.3, brass: 0.3, porcelain: 0.6, glass: 1,
  window_day: 1, window_night: 1, window_frosted: 1, screen_off: 1, tv_static_0: 1, tv_static_1: 1, tv_static_2: 1, tv_static_3: 1,
  calendar: 1, clock_face: 1, book_spines: 1, height_marks: 1, note_a: 1, note_b: 1, note_c: 1, drawing: 1, fridge_notes: 1,
  alarm_clock: 1, microwave_panel: 1, plant_leaf: 1, water: 0.4, dust: 1, stars: 1, carpet_dents: 1,
  photo_0: 1, photo_1: 1, photo_2: 1, photo_3: 1, photo_4: 1, photo_blank: 1,
};

const cache = new Map();

/** @returns {{width:number,height:number,data:Uint8Array}} RGBA, row 0 at the TOP of the image */
export function getPixels(name) {
  if (!(name in TEXTURE_METRES)) throw new Error(`Unknown texture: ${name}`);
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const base = [120 + (h % 100), 110 + ((h >> 8) % 100), 100 + ((h >> 16) % 100)];
  const S = 32, data = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) {
    const k = ((i % S >> 3) + ((i / S) >> 3)) & 1 ? 1 : 0.88;
    data.set([base[0] * k, base[1] * k, base[2] * k, 255], i * 4);
  }
  return { width: S, height: S, data };
}

/** @returns {THREE.DataTexture} cached, nearest-filtered, repeating */
export function getTexture(name) {
  if (cache.has(name)) return cache.get(name);
  const { width, height, data } = getPixels(name);
  const flipped = new Uint8Array(data.length); // GL wants row 0 at the bottom
  for (let y = 0; y < height; y++) flipped.set(data.subarray(y * width * 4, (y + 1) * width * 4), (height - 1 - y) * width * 4);
  const t = new THREE.DataTexture(flipped, width, height);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  cache.set(name, t);
  return t;
}
