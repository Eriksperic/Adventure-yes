// Procedural textures as plain RGBA pixel arrays (no canvas), so they also work under node.
// The painters live in art-*.js, one exported function per texture name.
import * as THREE from 'three';
import * as surfaces from './art-surfaces.js';
import * as scenes from './art-scenes.js';
import * as objects from './art-objects.js';
import * as old from './art-old.js';
import * as home from './art-home.js';
import * as outside from './art-outside.js';

/** name -> metres covered by one repeat. Every name used in the game must be listed here. */
export const TEXTURE_METRES = {
  wallpaper_hall: 0.8, wallpaper_hall_b: 0.8, wallpaper_living: 0.8, wallpaper_bed: 0.8, wallpaper_kitchen: 0.8, tile_bath: 0.6,
  carpet_living: 1, carpet_hall: 1, carpet_bed: 1, lino_kitchen: 0.8, tile_floor_bath: 0.6, stair_carpet: 1,
  ceiling: 1.2, baseboard: 1, wood_dark: 0.8, wood_light: 0.8, wood_panel: 1, door_white: 1, door_front: 1, door_closet: 1,
  fabric_couch: 0.6, fabric_blanket_a: 0.8, fabric_blanket_b: 0.8, sheet: 0.8, pillow: 0.5, towel: 0.4, curtain: 0.6, rug: 1,
  metal_fridge: 1, plastic_beige: 0.5, plastic_white: 0.5, counter: 0.6, cabinet: 0.6, chrome: 0.3, brass: 0.3, porcelain: 0.6, glass: 1,
  window_day: 1, window_day_lit: 1, window_night: 1, window_frosted: 1, screen_off: 1, tv_static_0: 1, tv_static_1: 1, tv_static_2: 1, tv_static_3: 1,
  calendar: 1, clock_face: 1, book_spines: 1, height_marks: 1, note_a: 1, note_b: 1, note_c: 1, drawing: 1, fridge_notes: 1,
  alarm_clock: 1, microwave_panel: 1, plant_leaf: 1, water: 0.4, dust: 1, stars: 1, carpet_dents: 1,
  pine_floor: 0.9, pine_boards: 0.8, pine_orange: 0.6, cabinet_yellow: 0.6, tile_green: 0.52, wallpaper_old: 0.8, wallpaper_old_hall: 0.8, ceiling_hall: 0.8, gingham: 0.14, pine_ceiling: 0.9, door_old: 1, door_pine: 1, wall_border: 0.44, portrait_empty: 1, seat_cloth: 0.3, rag_rug: 1,
  floor_tile_brown: 0.9, floor_chequer: 0.8, tile_white: 0.6, tile_brown_row: 0.3, border_scroll: 0.5, parquet: 1.2, plaster_pink: 0.9, wallpaper_leaf: 0.6, wallpaper_plain: 0.8, wallpaper_navy: 0.7,
  curtain_flowers: 1.05, cushion_lines: 0.42, stone_sill: 1, towel_hearts: 0.27, towel_check: 0.4, cloth_stripes: 0.45, rug_vines: 1, picture_collage: 0.4, curtain_fern: 0.8, blind_stars: 0.5, rug_runner: 1, rug_rag: 1, rug_flowers: 1, rug_shag: 0.6, window_forest: 1, cellar_floor: 1.2, cellar_wall: 1.2, door_cellar: 1, door_glass: 1, firewood: 1, wicker: 0.2, brick_fire: 0.3, blanket_grey: 0.5,
  spice_rack: 1, pantry_shelves: 1, poster_moto: 1, clock_green: 1,
  brick_wall: 0.8, roof_tile: 1.1, roof_corrugated: 1.2, timber_red: 1.4, grass_lawn: 2.2, grass_field: 3, leaf_mass: 1.4, leaf_gold: 1.4, leaf_spray: 1, spray_gold: 1, tree_line: 1, // outside
  photo_0: 1, photo_1: 1, photo_2: 1, photo_3: 1, photo_4: 1, photo_blank: 1,
  photo_blank_0: 1, photo_blank_1: 1, photo_blank_2: 1, photo_blank_3: 1, photo_blank_4: 1, // photo_0..4 with nobody in them; photo_blank is photo_blank_1
};

const cache = new Map();

const PAINTERS = { ...surfaces, ...scenes, ...objects, ...old, ...home, ...outside };
const pixels = new Map();

/** @returns {{width:number,height:number,data:Uint8Array}} RGBA, row 0 at the TOP of the image. Cached: do not write to `data`. */
export function getPixels(name) {
  if (!Object.hasOwn(TEXTURE_METRES, name)) throw new Error(`Unknown texture: ${name}`);
  if (!pixels.has(name)) { const { width, height, data } = PAINTERS[name](); pixels.set(name, { width, height, data }); }
  return pixels.get(name);
}

/**
 * @returns {THREE.DataTexture} cached, repeating, nearest-filtered. Opaque textures also get mipmaps: up close they are pure
 * PS1, but a hallway floor eight metres away would otherwise boil. Cut-outs (mips would eat them) and TV snow go without.
 */
export function getTexture(name) {
  if (cache.has(name)) return cache.get(name);
  const { width, height, data } = getPixels(name);
  const flipped = new Uint8Array(data.length); // GL wants row 0 at the bottom
  for (let y = 0; y < height; y++) flipped.set(data.subarray(y * width * 4, (y + 1) * width * 4), (height - 1 - y) * width * 4);
  const t = new THREE.DataTexture(flipped, width, height);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  let mips = !name.startsWith('tv_static');
  for (let i = 3; mips && i < data.length; i += 4) mips = data[i] === 255;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = mips ? THREE.NearestMipmapLinearFilter : THREE.NearestFilter;
  t.generateMipmaps = mips;
  t.needsUpdate = true;
  cache.set(name, t);
  return t;
}

/**
 * Paint textures ahead of time in small slices, so nothing hitches later (all of them take about a second of CPU on a
 * laptop, several on a phone). Fire and forget from the title screen; anything asked for meanwhile is simply painted on demand.
 * @param {string[]} names default: everything  @param {number} budgetMs work per slice
 */
export async function warmTextures(names = Object.keys(TEXTURE_METRES), budgetMs = 6) {
  let start = performance.now();
  for (const name of names) {
    getPixels(name);
    if (performance.now() - start > budgetMs) { await new Promise((r) => setTimeout(r, 0)); start = performance.now(); }
  }
}
