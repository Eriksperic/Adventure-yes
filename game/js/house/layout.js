// The floor plan. Pure data, no three.js: the single source of truth for where everything is.
// On a prop: `light` is the rig light that follows its on/off state, `switches` is what a wall switch controls. Sound levels live in audio/placement.js.
// Metres. +X east, +Z south, +Y up. An object's yaw is rotation.y and its front is +Z at yaw 0.
// A camera at yaw 0 looks toward -Z.
const PI = Math.PI;
export const FACE = { S: 0, N: PI, E: PI / 2, W: -PI / 2 }; // yaw that makes an object's front point that way
export const CEILING = 2.45;
export const DOOR = { width: 0.86, height: 2.05 };

const DAY = { ambient: 0x8a7a78, fogColor: 0xe6cdb4, fogNear: 2.5, fogFar: 15 };
const NIGHT = { ambient: 0x3c4266, fogColor: 0x1c2140, fogNear: 1.5, fogFar: 11 };

/** Room shell: bounds [minX, maxX, minZ, maxZ], textures per surface. */
const living = { id: 'living', height: CEILING, wall: 'wallpaper_living', floor: 'carpet_living', ceiling: 'ceiling', step: 'carpet' };

// Beds etc. are shared by the day bedroom and the night one, with the two beds swapped.
const bedroomProps = (night) => [
  { id: 'bed_left', prop: 'bed', pos: [1.2, 0, 1.1], yaw: FACE.S, solid: [1.05, 2.05], opts: { made: !night, blanket: night ? 'b' : 'a' } },
  { id: 'bed_right', prop: 'bed', pos: [3.7, 0, 1.1], yaw: FACE.S, solid: [1.05, 2.05], opts: { made: night, blanket: night ? 'a' : 'b' } },
  { id: 'nightstand', prop: 'nightstand', pos: [2.45, 0, 0.27], yaw: FACE.S, solid: [0.5, 0.42] },
  { id: 'bed_lamp', prop: 'table_lamp', pos: [2.3, 0.52, 0.2], yaw: FACE.S, opts: { on: night }, light: 'bed_lamp' },
  { id: 'bed_ceiling', prop: 'ceiling_light', pos: [2.5, CEILING, 2.4], yaw: 0, opts: { on: !night }, ...(night ? {} : { light: 'bed_light' }) },
  { id: 'alarm_clock', prop: 'alarm_clock', pos: [2.56, 0.52, 0.33], yaw: FACE.S },
  { id: 'dresser', prop: 'dresser', pos: [0.27, 0, 2.95], yaw: FACE.E, solid: [1.1, 0.5] },
  { id: 'baby_monitor', prop: 'baby_monitor', pos: [0.27, 0.86, 2.7], yaw: FACE.E, opts: { half: night ? 'transmitter' : 'receiver' } },
  { id: 'calendar', prop: 'calendar', pos: [0.015, 1.6, 2.95], yaw: FACE.E },
  { id: 'stand_fan', prop: 'stand_fan', pos: [4.6, 0, 2.45], yaw: -PI / 4, solid: [0.4, 0.4], opts: { on: !night } },
  { id: 'desk', prop: 'desk', pos: [3.3, 0, 4.08], yaw: FACE.N, solid: [1.1, 0.55] },
  { id: 'desk_chair', prop: 'chair', pos: [3.3, 0, 3.55], yaw: FACE.S, solid: [0.42, 0.42] },
  { id: 'drawing', prop: 'drawing', pos: [3.35, 0.745, 4.0], yaw: FACE.N, opts: { blueSun: night } },
  { id: 'bed_switch', prop: 'light_switch', pos: [1.62, 1.2, 4.385], yaw: FACE.N, opts: { on: true }, switches: ['bed_ceiling'] },
  ...(night ? [{ id: 'stars', prop: 'stars_ceiling', pos: [2.5, CEILING - 0.015, 2.2], yaw: 0, opts: { size: [4.6, 4] } }] : []),
];

export const LAYOUT = {
  // ---- living room + kitchen + hallway: one continuous walkable space, joined by open archways
  main: {
    rig: DAY, eyeHeight: 1.55, tone: 'day',
    rooms: [
      { ...living, bounds: [0, 6, 0, 5] },
      { id: 'kitchen', bounds: [0.4, 5.6, -4.4, -0.15], height: CEILING, wall: 'wallpaper_kitchen', floor: 'lino_kitchen', ceiling: 'ceiling', step: 'lino' },
      { id: 'hall', bounds: [6.15, 17.15, 1.7, 3.3], height: CEILING, wall: 'wallpaper_hall', floor: 'carpet_hall', ceiling: 'ceiling', step: 'carpet' },
    ],
    // Archways join two rooms through the wall between them. axis 'x' = the passage runs along x.
    arches: [
      { between: ['living', 'kitchen'], axis: 'z', from: -0.15, to: 0, center: 4.6, width: 1.4, height: 2.1 },
      { between: ['living', 'hall'], axis: 'x', from: 6, to: 6.15, center: 2.5, width: 1.3, height: 2.1 },
    ],
    windows: [
      { room: 'living', pos: [3.7, 1.35, 5], yaw: FACE.N, size: [2.0, 1.2], view: 'day', curtains: true },
      { room: 'living', pos: [0, 1.4, 3.9], yaw: FACE.E, size: [0.9, 1.1], view: 'day', curtains: true },
      { room: 'kitchen', pos: [2.6, 1.55, -4.4], yaw: FACE.S, size: [1.2, 0.9], view: 'day', curtains: true },
    ],
    doors: [
      { id: 'front', pos: [1.0, 0, 5], yaw: FACE.N, style: 'front', to: { space: 'main', door: 'kitchen_back' } },
      { id: 'kitchen_back', pos: [5.6, 0, -2.4], yaw: FACE.W, style: 'front', to: { space: 'main', door: 'front' } },
      { id: 'bath', pos: [9.2, 0, 1.7], yaw: FACE.S, style: 'white', to: { space: 'bath', door: 'out' } },
      { id: 'bed', pos: [13.2, 0, 1.7], yaw: FACE.S, style: 'white', to: { space: 'bed', door: 'out' } },
      { id: 'stairs', pos: [17.15, 0, 2.5], yaw: FACE.W, style: 'white', to: { space: 'stairs', door: 'bottom' } },
    ],
    spawns: { start: { pos: [2.75, 0, 2.4], yaw: PI / 2 } }, // just off the couch, facing the TV
    lights: [
      { id: 'living_window', position: [3.7, 1.6, 4.2], color: 0xffd9a0, intensity: 0.85, radius: 6, bounds: [0, 6, 0, 5] },
      { id: 'living_lamp', position: [3.5, 1.25, 4.1], color: 0xffb060, intensity: 0.6, radius: 3.6, bounds: [0, 6, 0, 5] },
      { id: 'tv_glow', position: [0.9, 0.9, 2.4], color: 0x8fb4ff, intensity: 0.55, radius: 3.2, bounds: [0, 6, 0, 5] },
      { id: 'kitchen_light', position: [2.9, 2.2, -2.2], color: 0xe4f0d8, intensity: 0.75, radius: 5, bounds: [0.4, 5.6, -4.4, 0] },
      { id: 'kitchen_window', position: [2.6, 1.7, -3.7], color: 0xffe0b0, intensity: 0.6, radius: 3.6, bounds: [0.4, 5.6, -4.4, 0] },
      { id: 'hall_light_a', position: [9.2, 2.15, 2.5], color: 0xffc890, intensity: 0.7, radius: 4.2, bounds: [6, 17.15, 1.7, 3.3] },
      { id: 'hall_light_b', position: [14.8, 2.15, 2.5], color: 0xffc890, intensity: 0.6, radius: 4.2, bounds: [6, 17.15, 1.7, 3.3] },
    ],
    props: [
      // living
      { id: 'tv', prop: 'tv', pos: [0.4, 0, 2.4], yaw: FACE.E, solid: [1.1, 0.6], opts: { on: true }, light: 'tv_glow' },
      { id: 'couch', prop: 'couch', pos: [3.55, 0, 2.4], yaw: FACE.W, solid: [2.1, 0.9] },
      { id: 'coffee_table', prop: 'coffee_table', pos: [2.05, 0, 2.4], yaw: FACE.W, solid: [1.0, 0.5] },
      { id: 'rug', prop: 'rug', pos: [2.1, 0.01, 2.4], yaw: FACE.W, opts: { size: [2.6, 1.8] } },
      { id: 'armchair', prop: 'armchair', pos: [0.75, 0, 0.75], yaw: PI / 4, solid: [0.8, 0.8] },
      { id: 'bookshelf', prop: 'bookshelf', pos: [2.4, 0, 0.17], yaw: FACE.S, solid: [1.1, 0.34] },
      { id: 'side_table', prop: 'side_table', pos: [3.55, 0, 3.8], yaw: FACE.W, solid: [0.5, 0.5] },
      { id: 'living_lamp', prop: 'table_lamp', pos: [3.62, 0.55, 3.92], yaw: FACE.W, opts: { on: true }, light: 'living_lamp' },
      { id: 'phone', prop: 'answering_machine', pos: [3.5, 0.55, 3.68], yaw: FACE.W },
      { id: 'plant', prop: 'plant', pos: [5.55, 0, 4.55], yaw: 0, solid: [0.45, 0.45] },
      { id: 'ceiling_fan', prop: 'ceiling_fan', pos: [2.6, CEILING, 2.5], yaw: 0, opts: { on: true } },
      { id: 'wall_clock', prop: 'wall_clock', pos: [2.4, 2.1, 0.015], yaw: FACE.S },
      { id: 'fan_switch', prop: 'light_switch', pos: [5.985, 1.2, 1.35], yaw: FACE.W, opts: { on: true }, switches: ['ceiling_fan'] },
      // kitchen
      { id: 'counter', prop: 'counter_sink', pos: [2.6, 0, -4.08], yaw: FACE.S, solid: [3.0, 0.64] },
      { id: 'faucet', prop: 'faucet', pos: [2.6, 0.9, -4.27], yaw: FACE.S, opts: { on: true } },
      { id: 'stove', prop: 'stove', pos: [4.48, 0, -4.07], yaw: FACE.S, solid: [0.74, 0.66] },
      { id: 'fridge', prop: 'fridge', pos: [0.75, 0, -4.02], yaw: FACE.S, solid: [0.7, 0.72], opts: { on: true } },
      { id: 'cabinet_l', prop: 'upper_cabinet', pos: [1.5, 1.45, -4.24], yaw: FACE.S, opts: { width: 0.8 } },
      { id: 'cabinet_r', prop: 'upper_cabinet', pos: [3.7, 1.45, -4.24], yaw: FACE.S, opts: { width: 0.8 } },
      { id: 'microwave', prop: 'microwave', pos: [3.75, 0.9, -4.15], yaw: FACE.S },
      { id: 'kitchen_table', prop: 'kitchen_table', pos: [2.0, 0, -1.55], yaw: FACE.S, solid: [1.2, 0.8] },
      { id: 'chair_a', prop: 'chair', pos: [1.65, 0, -2.2], yaw: FACE.S, solid: [0.42, 0.42] },
      { id: 'chair_b', prop: 'chair', pos: [2.45, 0, -0.85], yaw: 2.85, solid: [0.42, 0.42] },
      { id: 'chair_marks', prop: 'chair_marks', pos: [2.86, 0.008, -1.55], yaw: FACE.W },
      { id: 'kitchen_light', prop: 'fluorescent_light', pos: [2.9, CEILING, -2.2], yaw: 0, opts: { on: true }, light: 'kitchen_light' },
      { id: 'kitchen_switch', prop: 'light_switch', pos: [3.65, 1.2, -0.165], yaw: FACE.N, opts: { on: true }, switches: ['kitchen_light'] },
      // hall
      { id: 'photo_0', prop: 'photo', pos: [8.0, 1.5, 3.285], yaw: FACE.N, opts: { picture: 'photo_0' } },
      { id: 'photo_1', prop: 'photo', pos: [9.7, 1.5, 3.285], yaw: FACE.N, opts: { picture: 'photo_1' } },
      { id: 'photo_2', prop: 'photo', pos: [11.4, 1.5, 3.285], yaw: FACE.N, opts: { picture: 'photo_2' } },
      { id: 'photo_3', prop: 'photo', pos: [13.1, 1.5, 3.285], yaw: FACE.N, opts: { picture: 'photo_3' } },
      { id: 'photo_4', prop: 'photo', pos: [14.8, 1.5, 3.285], yaw: FACE.N, opts: { picture: 'photo_4' } },
      { id: 'height_marks', prop: 'height_marks', pos: [13.85, 0, 1.712], yaw: FACE.S },
      { id: 'thermostat', prop: 'thermostat', pos: [11.2, 1.45, 1.715], yaw: FACE.S },
      { id: 'hall_light_a', prop: 'ceiling_light', pos: [9.2, CEILING, 2.5], yaw: 0, opts: { on: true }, light: 'hall_light_a' },
      { id: 'hall_light_b', prop: 'ceiling_light', pos: [14.8, CEILING, 2.5], yaw: 0, opts: { on: true }, light: 'hall_light_b' },
      { id: 'hall_switch', prop: 'light_switch', pos: [7.0, 1.2, 1.715], yaw: FACE.S, opts: { on: true }, switches: ['hall_light_a', 'hall_light_b'] },
    ],
  },

  bath: {
    rig: { ambient: 0x7c8a8c, fogColor: 0xd4dcd4, fogNear: 1.2, fogFar: 8 }, eyeHeight: 1.55, tone: 'tile',
    rooms: [{ id: 'bath', bounds: [0, 2.8, 0, 2.6], height: 2.4, wall: 'tile_bath', floor: 'tile_floor_bath', ceiling: 'ceiling', step: 'tile' }],
    arches: [],
    windows: [{ room: 'bath', pos: [2.8, 1.75, 0.95], yaw: FACE.W, size: [0.7, 0.6], view: 'frosted' }],
    doors: [{ id: 'out', pos: [0.75, 0, 2.6], yaw: FACE.N, style: 'white', to: { space: 'main', door: 'bath' } }],
    spawns: {},
    lights: [
      { id: 'bath_light', position: [1.2, 2.0, 0.5], color: 0xf4f0d8, intensity: 0.8, radius: 4 },
      { id: 'bath_window', position: [2.3, 1.75, 0.95], color: 0xcfe8ff, intensity: 0.5, radius: 3 },
    ],
    props: [
      { id: 'bathtub', prop: 'bathtub', pos: [2.4, 0, 0.95], yaw: FACE.W, solid: [1.7, 0.78] },
      { id: 'bath_sink', prop: 'pedestal_sink', pos: [1.2, 0, 0.25], yaw: FACE.S, solid: [0.56, 0.46] },
      { id: 'bath_faucet', prop: 'faucet', pos: [1.2, 0.84, 0.1], yaw: FACE.S, opts: { on: false, small: true } },
      { id: 'mirror', prop: 'mirror_frame', pos: [1.2, 1.55, 0.015], yaw: FACE.S, opts: { size: [0.62, 0.8], on: true } }, // glass comes from ps1/mirror.js
      { id: 'toilet', prop: 'toilet', pos: [0.36, 0, 1.15], yaw: FACE.E, solid: [0.42, 0.68] },
      { id: 'toothbrushes', prop: 'toothbrushes', pos: [1.4, 0.86, 0.16], yaw: FACE.S },
      { id: 'bath_mat', prop: 'bath_mat', pos: [1.6, 0.01, 1.1], yaw: FACE.E },
      { id: 'towel', prop: 'towel_rail', pos: [0.015, 1.2, 1.95], yaw: FACE.E },
      { id: 'exhaust_fan', prop: 'exhaust_fan', pos: [1.5, 2.4, 1.6], yaw: 0, opts: { on: true }, light: 'bath_light' },
      { id: 'bath_switch', prop: 'light_switch', pos: [1.4, 1.2, 2.585], yaw: FACE.N, opts: { on: true }, switches: ['exhaust_fan', 'mirror'] },
    ],
  },

  bed: {
    rig: { ambient: 0x8c7880, fogColor: 0xe8c8b4, fogNear: 2, fogFar: 12 }, eyeHeight: 1.45, tone: 'day',
    rooms: [{ id: 'bed', bounds: [0, 5, 0, 4.4], height: CEILING, wall: 'wallpaper_bed', floor: 'carpet_bed', ceiling: 'ceiling', step: 'carpet' }],
    arches: [],
    windows: [{ room: 'bed', pos: [2.45, 1.55, 0], yaw: FACE.S, size: [1.1, 1.0], view: 'day', curtains: true }],
    doors: [
      { id: 'out', pos: [1.0, 0, 4.4], yaw: FACE.N, style: 'white', to: { space: 'main', door: 'bed' } },
      { id: 'closet', pos: [5, 0, 3.4], yaw: FACE.W, style: 'closet', to: { space: 'empty', door: 'out' } },
    ],
    spawns: {},
    lights: [
      { id: 'bed_window', position: [2.45, 1.6, 0.8], color: 0xffcf98, intensity: 0.9, radius: 5.5 },
      { id: 'bed_light', position: [2.5, 2.1, 2.4], color: 0xffd8b0, intensity: 0.45, radius: 4.5 },
      { id: 'bed_lamp', position: [2.3, 0.95, 0.45], color: 0xffa850, intensity: 0.7, radius: 3 },
    ],
    props: bedroomProps(false),
  },

  stairs: {
    rig: { ambient: 0x5c5468, fogColor: 0x6a5c70, fogNear: 1.5, fogFar: 9 }, eyeHeight: 1.45, tone: 'stairwell',
    // Bottom landing z 6..4.8 at y 0, 13 steps rising 2.6 m toward -Z between z 4.8 and 1.2, top landing z 1.2..0 at y 2.6.
    stairs: { bottomZ: 4.8, topZ: 1.2, rise: 2.6, steps: 13 },
    rooms: [{ id: 'stairs', bounds: [0, 1.3, 0, 6], height: 5.0, wall: 'wallpaper_hall_b', floor: 'stair_carpet', ceiling: 'ceiling', step: 'carpet' }],
    arches: [], windows: [],
    doors: [
      { id: 'bottom', pos: [0.65, 0, 6], yaw: FACE.N, style: 'white', to: { space: 'main', door: 'stairs' } },
      { id: 'top', pos: [0.65, 2.6, 0], yaw: FACE.S, style: 'white', to: { space: 'hall2', door: 'stairs' } },
    ],
    spawns: {},
    lights: [
      { id: 'stairs_low', position: [0.65, 1.9, 5.4], color: 0xffc080, intensity: 0.6, radius: 4 },
      { id: 'stairs_high', position: [0.65, 4.4, 0.8], color: 0x8090e0, intensity: 0.6, radius: 4 },
    ],
    props: [],
  },

  // ---- upstairs: the same hallway again, at night. Its far (west) end slides away as you walk: see `stretch`.
  hall2: {
    rig: NIGHT, eyeHeight: 1.15, tone: 'night',
    rooms: [{ id: 'hall2', bounds: [-7, 11, 0, 1.6], height: CEILING, wall: 'wallpaper_hall_b', floor: 'carpet_hall', ceiling: 'ceiling', step: 'carpet' }],
    // The west end wall (with door 'bed') is a movable end-cap: at x = near when t = 0, x = far when t = 1.
    stretch: { near: 0, far: -7 },
    arches: [], windows: [],
    doors: [
      { id: 'stairs', pos: [11, 0, 0.8], yaw: FACE.W, style: 'white', to: { space: 'stairs', door: 'top' } },
      { id: 'bed', pos: [0, 0, 0.8], yaw: FACE.E, style: 'white', moving: true, to: { space: 'bed2', door: 'out' } },
    ],
    spawns: {},
    lights: [
      { id: 'hall2_a', position: [8.6, 2.15, 0.8], color: 0x7088ff, intensity: 0.6, radius: 4 },
      { id: 'hall2_b', position: [3.0, 2.15, 0.8], color: 0x7088ff, intensity: 0.5, radius: 4 },
      { id: 'hall2_door', position: [0.9, 0.3, 0.8], color: 0xffb060, intensity: 0.7, radius: 2.6 }, // glow under the bedroom door; moves with the end-cap
    ],
    props: [
      { id: 'n_photo_0', prop: 'photo', pos: [9.4, 1.5, 1.585], yaw: FACE.N, opts: { picture: 'photo_blank_0' } },
      { id: 'n_photo_1', prop: 'photo', pos: [7.7, 1.5, 1.585], yaw: FACE.N, opts: { picture: 'photo_blank_1' } },
      { id: 'n_photo_2', prop: 'photo', pos: [6.0, 1.5, 1.585], yaw: FACE.N, opts: { picture: 'photo_blank_2' } },
      { id: 'n_photo_3', prop: 'photo', pos: [4.3, 1.5, 1.585], yaw: FACE.N, opts: { picture: 'photo_blank_3' } },
      { id: 'n_photo_4', prop: 'photo', pos: [2.6, 1.5, 1.585], yaw: FACE.N, opts: { picture: 'photo_blank_4' } },
      { id: 'n_hall_light_a', prop: 'ceiling_light', pos: [8.6, CEILING, 0.8], yaw: 0, opts: { on: false } },
      { id: 'n_hall_light_b', prop: 'ceiling_light', pos: [3.0, CEILING, 0.8], yaw: 0, opts: { on: false } },
    ],
  },

  bed2: {
    rig: NIGHT, eyeHeight: 1.15, tone: 'night',
    rooms: [{ id: 'bed2', bounds: [0, 5, 0, 4.4], height: CEILING, wall: 'wallpaper_bed', floor: 'carpet_bed', ceiling: 'ceiling', step: 'carpet' }],
    arches: [],
    windows: [{ room: 'bed2', pos: [2.45, 1.55, 0], yaw: FACE.S, size: [1.1, 1.0], view: 'night', curtains: true }],
    doors: [
      { id: 'out', pos: [1.0, 0, 4.4], yaw: FACE.N, style: 'white', to: { space: 'hall2', door: 'bed' } },
      { id: 'closet', pos: [5, 0, 3.4], yaw: FACE.W, style: 'closet', to: { space: 'empty', door: 'out' } },
    ],
    spawns: {},
    lights: [
      { id: 'bed_lamp', position: [2.3, 0.95, 0.45], color: 0xffa850, intensity: 0.95, radius: 4 },
      { id: 'bed2_window', position: [2.45, 1.7, 0.9], color: 0x6078d0, intensity: 0.5, radius: 5 },
    ],
    props: bedroomProps(true),
  },

  // ---- behind the closet: the living room with nothing in it, only dents where the furniture stood
  empty: {
    rig: { ambient: 0xa09484, fogColor: 0xf0dcc0, fogNear: 2, fogFar: 11 }, eyeHeight: 1.55, tone: 'empty',
    rooms: [{ ...living, id: 'empty', bounds: [0, 6, 0, 5] }],
    arches: [],
    windows: [
      { room: 'empty', pos: [3.7, 1.35, 5], yaw: FACE.N, size: [2.0, 1.2], view: 'day', curtains: false },
      { room: 'empty', pos: [0, 1.4, 3.9], yaw: FACE.E, size: [0.9, 1.1], view: 'day', curtains: false },
    ],
    doors: [
      { id: 'out', pos: [1.0, 0, 5], yaw: FACE.N, style: 'closet', to: { space: 'bed', door: 'closet' } },
      { id: 'kitchen', pos: [4.6, 0, 0], yaw: FACE.S, style: 'pine', to: { space: 'old', door: 'out' } }, // where the archway should be
    ],
    spawns: {},
    lights: [
      { id: 'empty_window', position: [3.7, 1.6, 4.2], color: 0xffe2b0, intensity: 0.9, radius: 7 },
      { id: 'empty_window_b', position: [0.6, 1.5, 3.9], color: 0xffe2b0, intensity: 0.5, radius: 4 },
    ],
    props: [
      { id: 'dents', prop: 'carpet_dents', pos: [2.1, 0.012, 2.4], yaw: FACE.W },
      { id: 'empty_ceiling_fan', prop: 'ceiling_fan', pos: [2.6, CEILING, 2.5], yaw: 0, opts: { on: true } },
      { id: 'empty_phone', prop: 'answering_machine', pos: [3.5, 0, 3.68], yaw: FACE.W }, // on the floor, still plugged in
    ],
  },

  // ---- the other kitchen: a real room, measured from a 3D scan (one scan unit = 2.35 m). It is evening there and somebody has just left.
  old: {
    rig: { ambient: 0xb0a898, fogColor: 0xa89880, fogNear: 3, fogFar: 14 }, eyeHeight: 1.55, tone: 'day',
    rooms: [
      { id: 'old_kitchen', bounds: [0, 3.15, 0, 4.18], height: 2.5, wall: 'wallpaper_old', floor: 'pine_floor', ceiling: 'pine_ceiling', step: 'lino' },
      { id: 'old_hall', bounds: [-2.28, -0.15, 2.46, 4.92], height: 2.5, wall: 'wallpaper_old_hall', floor: 'pine_floor', ceiling: 'ceiling_hall', step: 'lino' },
      { id: 'old_cloakroom', bounds: [-4.32, -2.43, 3.3, 4.87], height: 2.5, wall: 'wallpaper_old', floor: 'pine_floor', ceiling: 'ceiling', step: 'lino' },
    ],
    arches: [{ between: ['old_kitchen', 'old_hall'], axis: 'x', from: -0.15, to: 0, center: 2.98, width: 0.86, height: 2.05, square: true }, { between: ['old_hall', 'old_cloakroom'], axis: 'x', from: -2.43, to: -2.28, center: 3.9, width: 1.02, height: 2.05, square: true }],
    windows: [{ room: 'old_kitchen', pos: [3.15, 1.45, 2.65], yaw: FACE.W, size: [1.36, 1.12], view: 'night', beams: false, panes: [2, 1], post: 0.12 }],
    doors: [
      { id: 'out', pos: [-4.32, 0, 3.87], yaw: FACE.E, style: 'pine', to: { space: 'empty', door: 'kitchen' } },
      { id: 'pantry', pos: [0.52, 0, 0], yaw: FACE.S, style: 'old', to: { space: 'main', door: 'kitchen_back' } }, // from one kitchen into the other
    ],
    spawns: {},
    lights: [
      { id: 'old_ceiling', position: [1.5, 2.15, 2.0], color: 0xffecd4, intensity: 0.95, radius: 6.4, bounds: [0, 3.15, 0, 4.18] },
      { id: 'old_strip', position: [1.9, 1.3, 3.65], color: 0xfff0d0, intensity: 0.45, radius: 1.9, bounds: [0, 3.15, 0, 4.18] },
      { id: 'old_hall', position: [-1.2, 2.1, 3.3], color: 0xffc890, intensity: 0.12, radius: 3, bounds: [-2.28, -0.1, 2.46, 4.92] },
      { id: 'old_cloak', position: [-3.3, 2.15, 3.8], color: 0xfff4e0, intensity: 1.7, radius: 3.4, bounds: [-4.32, -2.28, 3.3, 4.87] },
      { id: 'old_spill', position: [-2.0, 1.2, 3.9], color: 0xffecd0, intensity: 0.45, radius: 1.7, bounds: [-2.28, -0.1, 2.46, 4.92] },
      { id: 'old_spill_2', position: [-0.1, 1.3, 2.95], color: 0xffe4c0, intensity: 0.7, radius: 1.8, bounds: [-2.28, -0.1, 2.46, 4.92] }, // from the kitchen and the cloakroom, across the mat
    ],
    props: [
      { id: 'old_range', prop: 'old_range', pos: [1.575, 0, 3.88], yaw: FACE.N, solid: [3.15, 0.6] },
      { id: 'old_tap', prop: 'faucet', pos: [2.39, 0.9, 4.11], yaw: FACE.N, opts: { on: false, old: true } },
      { id: 'old_cupboard', prop: 'old_cupboard', pos: [1.4, 0, 0.3], yaw: FACE.S, solid: [0.7, 0.6] },
      { id: 'old_fridge', prop: 'old_fridge', pos: [2.08, 0, 0.3], yaw: FACE.S, solid: [0.64, 0.6] },
      { id: 'old_pantry', prop: 'old_pantry', pos: [2.78, 0, 0.3], yaw: FACE.S, solid: [0.7, 0.6] },
      { id: 'old_sideboard', prop: 'old_sideboard', pos: [0.205, 0, 1.53], yaw: FACE.E, solid: [0.92, 0.4] },
      { id: 'old_table', prop: 'old_table', pos: [2.25, 0, 1.98], yaw: 0, solid: [1.04, 1.04] },
      { id: 'old_chair_a', prop: 'old_chair', pos: [2.3, 0, 1.2], yaw: 0.12, solid: [0.42, 0.44] },
      { id: 'old_chair_b', prop: 'old_chair', pos: [2.55, 0, 2.86], yaw: PI - 0.3, solid: [0.54, 0.56], opts: { jacket: true } },
      { id: 'old_rug', prop: 'old_rug', pos: [1.35, 0, 3.22], yaw: FACE.N },
      { id: 'old_stool', prop: 'old_stool', pos: [0.2, 0, 2.27], yaw: FACE.E, solid: [0.42, 0.36] },
      { id: 'old_radiator', prop: 'old_radiator', pos: [3.09, 0, 2.62], yaw: FACE.W, solid: [1.3, 0.12] },
      { id: 'old_sill', prop: 'old_sill', pos: [3.15, 0.87, 2.65], yaw: FACE.W },
      { id: 'old_valance', prop: 'old_valance', pos: [3.15, 2.2, 2.65], yaw: FACE.W },
      { id: 'old_poster', prop: 'old_poster', pos: [3.148, 1.42, 1.3], yaw: FACE.W },
      { id: 'old_board', prop: 'old_board', pos: [3.148, 1.92, 3.7], yaw: FACE.W },
      { id: 'old_clock', prop: 'old_clock', pos: [0.002, 1.76, 2.38], yaw: FACE.E },
      { id: 'old_cat', prop: 'old_cat', pos: [0.002, 1.76, 2.09], yaw: FACE.E },
      { id: 'old_towels', prop: 'old_towels', pos: [0.002, 1.4, 2.28], yaw: FACE.E },
      { id: 'old_calendar', prop: 'old_calendar', pos: [0.002, 1.7, 3.74], yaw: FACE.E },
      { id: 'old_bulb', prop: 'ceiling_light', pos: [1.5, 2.5, 2.0], yaw: 0, opts: { on: true }, light: 'old_ceiling' },
      { id: 'old_switch', prop: 'light_switch', pos: [0.002, 1.2, 3.53], yaw: FACE.E, opts: { on: true }, switches: ['old_bulb'] },
      // the dark little hall
      { id: 'old_wainscot_w', prop: 'old_wainscot', pos: [-2.278, 0, 2.885], yaw: FACE.E, opts: { width: 0.83 } },
      { id: 'old_wainscot_s', prop: 'old_wainscot', pos: [-1.215, 0, 4.918], yaw: FACE.N, opts: { width: 2.1 } },
      { id: 'old_portrait_a', prop: 'old_frame', pos: [-2.278, 1.53, 3.18], yaw: FACE.E },
      { id: 'old_portrait_b', prop: 'old_frame', pos: [-2.278, 1.62, 2.92], yaw: FACE.E },
      { id: 'old_portrait_c', prop: 'old_frame', pos: [-2.278, 1.69, 2.67], yaw: FACE.E },
      { id: 'old_warm_corner', prop: 'old_warm_corner', pos: [-2.17, 0, 2.93], yaw: FACE.E, solid: [0.6, 0.14] },
      { id: 'old_dark_chair', prop: 'old_dark_chair', pos: [-1.86, 0, 3.02], yaw: FACE.E, solid: [0.42, 0.42] },
      { id: 'old_glass_door', prop: 'old_glass_door', pos: [-1.2, 0, 2.462], yaw: FACE.S },
      { id: 'old_doormat', prop: 'old_doormat', pos: [-1.92, 0, 3.87], yaw: FACE.E },
      { id: 'old_bag', prop: 'old_bag', pos: [-1.82, 0, 4.24], yaw: 0.5, solid: [0.34, 0.28] },
      { id: 'old_cabinet', prop: 'old_cabinet', pos: [-1.92, 0, 4.75], yaw: FACE.N, solid: [0.55, 0.27] },
      { id: 'old_extinguisher', prop: 'old_extinguisher', pos: [-2.14, 0, 4.53], yaw: FACE.E, solid: [0.16, 0.18] },
      { id: 'old_chest', prop: 'old_cabinet', pos: [-0.36, 0, 3.87], yaw: FACE.W, solid: [0.62, 0.38], opts: { size: [0.62, 0.48, 0.38], chest: true } },
      { id: 'old_sconce', prop: 'old_sconce', pos: [-0.152, 1.55, 3.68], yaw: FACE.W },
      { id: 'old_coats', prop: 'old_coats', pos: [-3.16, 0, 4.63], yaw: FACE.N, solid: [1.42, 0.42] },
      { id: 'old_cloak_bulb', prop: 'ceiling_light', pos: [-3.3, 2.5, 3.8], yaw: 0, opts: { on: true }, light: 'old_cloak' },
      { id: 'old_ball', prop: 'old_ball', pos: [0.09, 2.5, 2.97], yaw: FACE.E },
      { id: 'old_door_picture', prop: 'old_frame', pos: [0.72, 2.28, 0.002], yaw: FACE.S, opts: { size: [0.18, 0.14], tint: 0xffffff, picture: 'photo_blank_3' } },
      { id: 'old_hall_bulb', prop: 'ceiling_light', pos: [-1.2, 2.5, 3.3], yaw: 0, opts: { on: false }, light: 'old_hall' },
    ],
  },
};

/** Where you stand, and which way you look, after coming in through a door. */
export function doorSpawn(spaceId, doorId) {
  const d = LAYOUT[spaceId].doors.find((x) => x.id === doorId);
  if (!d) throw new Error(`No door ${spaceId}/${doorId}`);
  const [x, y, z] = d.pos, out = 0.75;
  return { pos: [x + Math.sin(d.yaw) * out, y, z + Math.cos(d.yaw) * out], yaw: d.yaw + PI };
}

/** World-space [minX, maxX, minZ, maxZ] of a prop's `solid` footprint, or null. */
export function propFootprint(p) {
  if (!p.solid) return null;
  const [w, d] = p.solid, c = Math.abs(Math.cos(p.yaw)), s = Math.abs(Math.sin(p.yaw));
  const hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2;
  return [p.pos[0] - hx, p.pos[0] + hx, p.pos[2] - hz, p.pos[2] + hz];
}
