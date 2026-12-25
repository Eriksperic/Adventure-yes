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
      { id: 'old_hall', bounds: [-2.28, -0.15, 2.46, 6.95], height: 2.5, wall: 'wallpaper_old_hall', floor: 'pine_floor', ceiling: 'pine_ceiling', step: 'lino', border: { tex: 'border_scroll', y: 2.24, height: 0.2 } },
      { id: 'old_cloakroom', bounds: [-4.2, -2.43, 3.12, 4.84], height: 2.5, wall: 'wallpaper_old', floor: 'floor_tile_brown', ceiling: 'ceiling', step: 'tile', dado: { tex: 'pine_boards', height: 1.15, rail: 0xc89860 }, border: { tex: 'wall_border', y: 1.3, height: 0.12 } },
    ],
    arches: [{ between: ['old_kitchen', 'old_hall'], axis: 'x', from: -0.15, to: 0, center: 2.98, width: 0.86, height: 2.05, square: true }, { between: ['old_hall', 'old_cloakroom'], axis: 'x', from: -2.43, to: -2.28, center: 3.9, width: 1.02, height: 2.05, square: true }],
    windows: [{ room: 'old_kitchen', pos: [3.15, 1.45, 2.65], yaw: FACE.W, size: [1.36, 1.12], view: 'garden', beams: false, panes: [2, 1], post: 0.12 }],
    doors: [
      { id: 'out', pos: [-4.2, 0, 3.87], yaw: FACE.E, style: 'pine', to: { space: 'empty', door: 'kitchen' } },
      { id: 'north', pos: [0.52, 0, 0], yaw: FACE.S, style: 'old', to: { space: 'old_living', door: 'kitchen' } },
      { id: 'glass', pos: [-1.42, 0, 2.46], yaw: FACE.S, style: 'glass', width: 1.4, to: { space: 'old_living', door: 'glass' } },
      { id: 'cellar', pos: [-0.15, 0, 4.86], yaw: FACE.W, style: 'white', to: { space: 'old_cellar', door: 'up' } },
      { id: 'bedroom', pos: [-0.15, 0, 6.38], yaw: FACE.W, style: 'old', to: { space: 'old_bedroom', door: 'out' } },
      { id: 'small', pos: [-1.55, 0, 6.95], yaw: FACE.N, style: 'old', to: { space: 'old_small', door: 'out' } },
      { id: 'bath', pos: [-2.28, 0, 6.2], yaw: FACE.E, style: 'white', to: { space: 'old_bath', door: 'out' } },
    ],
    spawns: {},
    lights: [
      { id: 'old_ceiling', position: [1.5, 2.15, 2.0], color: 0xffecd4, intensity: 0.95, radius: 6.4, bounds: [0, 3.15, 0, 4.18] },
      { id: 'old_mirror_lamps', position: [-0.5, 1.5, 3.87], color: 0xffd8a0, intensity: 0.5, radius: 2.2, bounds: [-2.28, -0.1, 2.46, 6.95] },
      { id: 'old_strip', position: [1.9, 1.3, 3.65], color: 0xfff0d0, intensity: 0.45, radius: 1.9, bounds: [0, 3.15, 0, 4.18] },
      { id: 'old_hall', position: [-1.2, 2.1, 5.3], color: 0xffd8a8, intensity: 0.75, radius: 4.6, bounds: [-2.28, -0.1, 2.46, 6.95] },
      { id: 'old_cloak', position: [-3.3, 2.15, 3.8], color: 0xfff4e0, intensity: 1.2, radius: 3.4, bounds: [-4.2, -2.28, 3.12, 4.84] },
      { id: 'old_spill', position: [-2.0, 1.2, 3.9], color: 0xffecd0, intensity: 0.45, radius: 1.7, bounds: [-2.28, -0.1, 2.46, 6.95] },
      { id: 'old_spill_2', position: [-0.1, 1.3, 2.95], color: 0xffe4c0, intensity: 0.7, radius: 1.8, bounds: [-2.28, -0.1, 2.46, 6.95] }, // from the kitchen and the cloakroom, across the mat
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
      { id: 'old_portrait_a', prop: 'old_frame', pos: [-2.278, 1.53, 3.18], yaw: FACE.E },
      { id: 'old_portrait_b', prop: 'old_frame', pos: [-2.278, 1.62, 2.92], yaw: FACE.E },
      { id: 'old_portrait_c', prop: 'old_frame', pos: [-2.278, 1.69, 2.67], yaw: FACE.E },
      { id: 'old_warm_corner', prop: 'old_warm_corner', pos: [-2.17, 0, 2.93], yaw: FACE.E, solid: [0.6, 0.14] },
      { id: 'old_dark_chair', prop: 'old_dark_chair', pos: [-1.93, 0, 3.02], yaw: FACE.E, solid: [0.42, 0.42] },
      { id: 'old_doormat', prop: 'old_doormat', pos: [-1.92, 0, 3.87], yaw: FACE.E },
      { id: 'old_dresser', prop: 'home_dresser', pos: [-2.065, 0, 5.18], yaw: FACE.E, solid: [1.0, 0.43] },
      { id: 'old_round_mirror', prop: 'home_round_mirror', pos: [-2.278, 1.52, 5.18], yaw: FACE.E },
      { id: 'old_runner', prop: 'home_runner', pos: [-1.3, 0, 5.45], yaw: 0, opts: { size: [2.3, 0.72] } },
      { id: 'old_cellar_mat', prop: 'home_mat', pos: [-0.4, 0, 4.86], yaw: FACE.E },
      { id: 'old_oval', prop: 'home_oval', pos: [-0.62, 1.6, 6.948], yaw: FACE.N },
      { id: 'old_hall_mirror', prop: 'home_hall_mirror', pos: [-0.152, 1.45, 3.87], yaw: FACE.W, opts: { on: true }, light: 'old_mirror_lamps' },
      { id: 'old_vase', prop: 'home_vase', pos: [-0.36, 0.48, 3.72], yaw: 0 },
      { id: 'old_hall_switch', prop: 'light_switch', pos: [-2.278, 1.15, 5.68], yaw: FACE.E, opts: { on: true }, switches: ['old_hall_bulb', 'old_hall_mirror'] },
      { id: 'old_extinguisher', prop: 'old_extinguisher', pos: [-2.17, 0, 4.58], yaw: FACE.E, solid: [0.16, 0.18] },
      { id: 'old_chest', prop: 'old_cabinet', pos: [-0.36, 0, 3.87], yaw: FACE.W, solid: [0.62, 0.38], opts: { size: [0.62, 0.48, 0.38], chest: true } },
      { id: 'old_coats', prop: 'old_coats', pos: [-3.48, 0, 4.6], yaw: FACE.N, solid: [1.42, 0.42] },
      { id: 'old_cloak_bulb', prop: 'ceiling_light', pos: [-3.3, 2.5, 3.8], yaw: 0, opts: { on: true }, light: 'old_cloak' },
      { id: 'old_ball', prop: 'old_ball', pos: [0.09, 2.5, 2.97], yaw: FACE.E },
      { id: 'old_door_picture', prop: 'old_frame', pos: [0.72, 2.28, 0.002], yaw: FACE.S, opts: { size: [0.18, 0.14], tint: 0xffffff, picture: 'photo_blank_3' } },
      { id: 'old_hall_bulb', prop: 'ceiling_light', pos: [-1.2, 2.5, 5.3], yaw: 0, opts: { on: true }, light: 'old_hall' },
      // the entrance
      { id: 'old_cupboards', prop: 'home_tall_cupboard', pos: [-3.32, 0, 3.146], yaw: FACE.S, solid: [1.7, 0.16], opts: { width: 1.7 } }, // built in: only the doors stand proud of the wall
      { id: 'old_baskets', prop: 'home_baskets', pos: [-2.6, 0, 4.66], yaw: 0, solid: [0.34, 0.34], opts: { size: 0.63 } },
      { id: 'old_mat_a', prop: 'home_mat', pos: [-4.0, 0, 3.87], yaw: FACE.E, opts: { size: [0.74, 0.34], color: 0x30343a } },
      { id: 'old_mat_b', prop: 'home_mat', pos: [-3.12, 0, 3.86], yaw: 0, opts: { size: [1.36, 1.0], color: 0xa08c7c } },
      { id: 'old_keypad', prop: 'home_keypad', pos: [-4.198, 1.55, 4.5], yaw: FACE.E },
    ],
  },
  // ---- through the glass doors: the living room, and the dining room behind the fire
  old_living: {
    rig: { ambient: 0x988878, fogColor: 0x948070, fogNear: 3.5, fogFar: 15 }, eyeHeight: 1.55, tone: 'day',
    rooms: [
      { id: 'old_living', bounds: [-4.07, -0.15, -3.26, 2.31], height: 2.5, wall: 'plaster_pink', floor: 'parquet', ceiling: 'ceiling', step: 'lino' },
      { id: 'old_dining', bounds: [0, 3.15, -3.6, -0.15], height: 2.5, wall: 'wallpaper_old', floor: 'pine_floor', ceiling: 'ceiling', step: 'lino' },
    ],
    arches: [
      { between: ['old_living', 'old_dining'], axis: 'x', from: -0.15, to: 0, center: -0.65, width: 0.84, height: 2.05, square: true },
      { between: ['old_living', 'old_dining'], axis: 'x', from: -0.15, to: 0, center: -2.25, width: 0.8, height: 1.75, sill: 1.2, square: true }, // a window from one room into the other
    ],
    windows: [
      { room: 'old_living', pos: [-4.07, 1.522, -0.5], yaw: FACE.E, size: [1.96, 1.294], view: 'road', bay: { depth: 0.6, front: 1.26 } }, // stands out from the wall, with a deep stone board in it
      { room: 'old_dining', pos: [1.6, 1.46, -3.6], yaw: FACE.S, size: [1.24, 1.12], view: 'porch', panes: [2, 1], post: 0.12 },
      { room: 'old_dining', pos: [0.47, 1.47, -3.6], yaw: FACE.S, size: [0.5, 0.84], view: 'porch', panes: [1, 1], door: true }, // the glass in the porch door
    ],
    doors: [
      { id: 'glass', pos: [-1.42, 0, 2.31], yaw: FACE.N, style: 'glass', width: 1.4, to: { space: 'old', door: 'glass' } },
      { id: 'kitchen', pos: [0.6, 0, -0.15], yaw: FACE.N, style: 'old', to: { space: 'old', door: 'north' } },
    ],
    spawns: { start: { pos: [-1.95, 0, -1.2], yaw: PI + 0.45 } }, // round the table from the sofa, facing the fire
    lights: [
      { id: 'old_living_ceiling', position: [-2.1, 2.0, -0.5], color: 0xffdcb0, intensity: 0.7, radius: 5.5, bounds: [-4.8, -0.1, -3.26, 2.31] },
      { id: 'old_fire', position: [-1.35, 0.6, 0.85], color: 0xff8840, intensity: 0.5, radius: 2.4, bounds: [-4.07, -0.1, -3.26, 2.31] },
      { id: 'old_uplight_a', position: [-2.75, 2.1, 1.9], color: 0xfff0d0, intensity: 0.5, radius: 2.4, bounds: [-4.07, -0.1, -3.26, 2.31] },
      { id: 'old_uplight_b', position: [-3.45, 2.1, 1.9], color: 0xfff0d0, intensity: 0.5, radius: 2.4, bounds: [-4.07, -0.1, -3.26, 2.31] },
      { id: 'old_sill_lamp', position: [-4.25, 1.35, -0.5], color: 0xffe8a0, intensity: 0.7, radius: 1.7, bounds: [-4.8, -0.1, -3.26, 2.31] },
      { id: 'old_corner_lamp', position: [-3.72, 1.12, -2.86], color: 0xe4f088, intensity: 0.6, radius: 1.9, bounds: [-4.07, -0.1, -3.26, 2.31] },
      { id: 'old_dining_ceiling', position: [1.7, 1.75, -1.95], color: 0xffd8a0, intensity: 0.9, radius: 4.4, bounds: [-0.05, 3.15, -3.6, -0.15] },
      { id: 'old_floor_lamp', position: [2.75, 1.5, -3.15], color: 0xffd890, intensity: 0.6, radius: 2.6, bounds: [-0.05, 3.15, -3.6, -0.15] },
    ],
    props: [
      { id: 'old_fire', prop: 'home_fireplace', pos: [-0.54, 0, 0.845], yaw: FACE.W, solid: [1.12, 0.77], opts: { on: true }, light: 'old_fire' },
      { id: 'old_wall_step', prop: 'home_wall_step', pos: [-0.44, 0, 1.853], yaw: 0, solid: [0.58, 0.91], opts: { size: [0.58, 0.91] } }, // the wall stands out into the room from here to the glass doors
      { id: 'old_logs', prop: 'home_logs', pos: [-0.31, 0, 0.13], yaw: FACE.W, solid: [0.3, 0.3] },
      { id: 'old_log_basket', prop: 'home_log_basket', pos: [-0.7, 0, 0.08], yaw: FACE.W + 0.2, solid: [0.4, 0.42] },
      { id: 'old_irons', prop: 'home_fire_irons', pos: [-0.85, 0, 1.56], yaw: FACE.W, solid: [0.2, 0.16] },
      { id: 'old_plaque_a', prop: 'home_plaque', pos: [-0.732, 1.6, 1.68], yaw: FACE.W, opts: { dance: true } },
      { id: 'old_globe_lamp', prop: 'home_globe_lamp', pos: [-0.152, 1.5, 0.02], yaw: FACE.W },
      { id: 'old_plaque_b', prop: 'home_plaque', pos: [-0.152, 1.52, -1.5], yaw: FACE.W },
      { id: 'old_round_stool', prop: 'home_round_stool', pos: [-0.38, 0, -1.12], yaw: 0, solid: [0.34, 0.34] },
      { id: 'old_sofa', prop: 'home_sofa', pos: [-1.61, 0, -2.78], yaw: FACE.S, solid: [2.9, 0.95] },
      { id: 'old_sofa_end', prop: 'home_sofa', pos: [-0.63, 0, -1.8], yaw: FACE.S, solid: [0.92, 1.0], opts: { width: 0.92, depth: 1.0, turn: true } },
      { id: 'old_picture', prop: 'home_poster', pos: [-1.75, 1.66, -3.258], yaw: FACE.S },
      { id: 'old_coffee_table', prop: 'home_coffee_table', pos: [-1.69, 0, -1.94], yaw: 0, solid: [1.12, 0.64] },
      { id: 'old_shag', prop: 'home_rug', pos: [-2.0, 0, -1.63], yaw: 0, opts: { size: [1.83, 1.38] } },
      { id: 'old_flower_rug', prop: 'home_rug', pos: [-2.7, 0, 0.38], yaw: -0.39, opts: { size: [1.54, 0.98], tex: 'rug_flowers' } },
      { id: 'old_armchair', prop: 'home_armchair', pos: [-3.4, 0, -1.95], yaw: 0.8, solid: [0.84, 0.78] },
      { id: 'old_footstool', prop: 'home_footstool', pos: [-3.2, 0, -1.0], yaw: 0.12, solid: [0.62, 0.58] },
      { id: 'old_living_curtains', prop: 'home_curtains', pos: [-4.068, 2.27, -0.5], yaw: FACE.E, opts: { width: 1.69, wide: 0.7, drop: 2.2, tex: 'curtain_flowers' } },
      { id: 'old_glass_balls', prop: 'home_glass_balls', pos: [-4.07, 2.167, -0.5], yaw: FACE.E },
      { id: 'old_living_radiator', prop: 'home_bay_radiator', pos: [-4.07, 0, -0.5], yaw: FACE.E },
      { id: 'old_living_sill', prop: 'home_bay_sill', pos: [-4.07, 0.876, -0.5], yaw: FACE.E, opts: { on: true }, light: 'old_sill_lamp' },
      { id: 'old_tv', prop: 'home_tv', pos: [-3.0, 0, 1.12], yaw: 2.72, solid: [1.16, 0.4] }, // out on the floor, turned to the sofa
      { id: 'old_corner_desk', prop: 'home_corner_desk', pos: [-3.59, 0, 1.87], yaw: FACE.N, solid: [0.95, 0.87] },
      { id: 'old_visitor_chair', prop: 'home_dining_chair', pos: [-2.66, 0, 1.98], yaw: FACE.N + 0.08, solid: [0.52, 0.56] },
      { id: 'old_lamp_table', prop: 'home_lamp_table', pos: [-3.76, 0, -2.94], yaw: 0.7, solid: [0.5, 0.5], opts: { on: true }, light: 'old_corner_lamp' },
      { id: 'old_magazines', prop: 'home_magazines', pos: [-3.28, 0, -3.05], yaw: 1.3 },
      { id: 'old_uplight_a', prop: 'home_uplight', pos: [-2.75, 1.86, 2.308], yaw: FACE.N, opts: { on: true }, light: 'old_uplight_a' },
      { id: 'old_uplight_b', prop: 'home_uplight', pos: [-3.45, 1.7, 2.308], yaw: FACE.N, opts: { on: true }, light: 'old_uplight_b' },
      { id: 'old_stick_chair', prop: 'home_spindle_chair', pos: [-2.2, 0, 2.0], yaw: FACE.N - 0.15, solid: [0.42, 0.44] },
      { id: 'old_dustpan', prop: 'home_dustpan', pos: [-1.86, 0, 2.19], yaw: FACE.N },
      { id: 'old_thermometer', prop: 'home_thermometer', pos: [-2.2, 1.55, 2.308], yaw: FACE.N },
      { id: 'old_living_lamp', prop: 'home_dandelion', pos: [-2.1, 2.5, -0.5], yaw: 0, opts: { on: true }, light: 'old_living_ceiling' },
      { id: 'old_living_switch', prop: 'light_switch', pos: [-2.3, 1.15, 2.308], yaw: FACE.N, opts: { on: true }, switches: ['old_living_lamp', 'old_uplight_a', 'old_uplight_b', 'old_lamp_table'] },
      // the dining room: the shelf and the small fridge are from a scan, the window, the porch door, the table, its chairs and the lamp from photographs; what the lamp in the corner looks like is a guess
      { id: 'old_inner_sill', prop: 'home_sill', pos: [0.002, 1.1, -2.25], yaw: FACE.E, opts: { width: 0.86, depth: 0.13, kind: 'flag' } },
      { id: 'old_low_shelf', prop: 'home_low_shelf', pos: [1.89, 0, -0.32], yaw: FACE.N, solid: [1.5, 0.33] },
      { id: 'old_short_fridge', prop: 'home_short_fridge', pos: [2.9, 0, -0.42], yaw: FACE.N, solid: [0.48, 0.5] },
      { id: 'old_dining_rug', prop: 'home_rug', pos: [1.85, 0, -1.9], yaw: 0, opts: { size: [2.3, 1.6], tex: 'rug_vines' } },
      { id: 'old_dining_table', prop: 'home_dining_table', pos: [1.85, 0, -2.04], yaw: 0, solid: [1.6, 0.8] },
      { id: 'old_dining_chair_a', prop: 'home_dining_seat', pos: [1.32, 0, -1.45], yaw: FACE.N + 0.06, solid: [0.48, 0.52], opts: { cloth: true } },
      { id: 'old_dining_chair_b', prop: 'home_dining_seat', pos: [1.86, 0, -1.45], yaw: FACE.N, solid: [0.46, 0.5] },
      { id: 'old_dining_chair_c', prop: 'home_dining_seat', pos: [2.4, 0, -1.45], yaw: FACE.N - 0.05, solid: [0.48, 0.52] },
      { id: 'old_sconce', prop: 'home_sconce', pos: [3.148, 1.62, -1.95], yaw: FACE.W },
      { id: 'old_collage', prop: 'home_poster', pos: [3.148, 1.55, -1.3], yaw: FACE.W, opts: { size: [0.5, 0.62], kind: 'collage' } },
      { id: 'old_dining_chair_d', prop: 'home_dining_seat', pos: [1.5, 0, -2.6], yaw: FACE.S - 0.04, solid: [0.48, 0.5] },
      { id: 'old_dining_chair_e', prop: 'home_dining_seat', pos: [2.2, 0, -2.6], yaw: FACE.S + 0.05, solid: [0.48, 0.5] },
      { id: 'old_floor_lamp', prop: 'home_floor_lamp', pos: [2.9, 0, -3.35], yaw: FACE.S, solid: [0.38, 0.38], opts: { on: true }, light: 'old_floor_lamp' },
      { id: 'old_dining_radiator', prop: 'old_radiator', pos: [1.6, 0, -3.54], yaw: FACE.S, solid: [1.1, 0.12], opts: { width: 1.1 } },
      { id: 'old_dining_sill', prop: 'home_sill', pos: [1.62, 0.86, -3.599], yaw: FACE.S, opts: { width: 1.28 } },
      { id: 'old_porch_door', prop: 'home_porch_door', pos: [0.47, 0, -3.598], yaw: FACE.S },
      { id: 'old_dining_lamp', prop: 'home_iron_lamp', pos: [1.85, 2.5, -2.04], yaw: 0, opts: { on: true }, light: 'old_dining_ceiling' },
      { id: 'old_dining_switch', prop: 'light_switch', pos: [0.12, 1.15, -0.152], yaw: FACE.N, opts: { on: true }, switches: ['old_dining_lamp'] },
    ],
  },
  old_bath: {
    rig: { ambient: 0x8c8c84, fogColor: 0xb8b4a8, fogNear: 2, fogFar: 9 }, eyeHeight: 1.55, tone: 'tile',
    rooms: [{ id: 'old_bath', bounds: [-4.2, -2.42, 5.03, 6.85], height: 2.4, wall: 'wallpaper_plain', floor: 'floor_chequer', ceiling: 'ceiling', step: 'tile', dado: { tex: 'tile_white', height: 1.35, rail: 0xece8dc }, border: { tex: 'tile_brown_row', y: 1.05, height: 0.15, over: true } }],
    arches: [],
    windows: [{ room: 'old_bath', pos: [-4.2, 1.88, 5.75], yaw: FACE.E, size: [0.56, 0.58], view: 'steps', deep: 0.26 }],
    doors: [{ id: 'out', pos: [-2.42, 0, 6.2], yaw: FACE.W, style: 'white', out: 0.3, to: { space: 'old', door: 'bath' } }],
    spawns: {},
    lights: [{ id: 'old_bath_ceiling', position: [-3.2, 2.0, 5.9], color: 0xfff0d8, intensity: 0.85, radius: 3.6 }, { id: 'old_bath_window', position: [-3.8, 1.8, 5.75], color: 0xb0c0e0, intensity: 0.3, radius: 1.6 }],
    props: [
      { id: 'old_tub', prop: 'home_bath', pos: [-3.84, 0, 6.03], yaw: FACE.E, solid: [1.6, 0.72] },
      { id: 'old_toilet', prop: 'toilet', pos: [-2.95, 0, 5.38], yaw: FACE.S, solid: [0.42, 0.68] },
      { id: 'old_basin', prop: 'home_basin', pos: [-3.3, 0, 6.64], yaw: FACE.N, solid: [0.52, 0.42] },
      { id: 'old_mixer', prop: 'home_mixer', pos: [-3.47, 0, 6.835], yaw: FACE.N },
      { id: 'old_step_stool', prop: 'home_step_stool', pos: [-2.7, 0, 6.72], yaw: FACE.N },
      { id: 'old_floor_drain', prop: 'home_floor_drain', pos: [-3.32, 0, 6.5], yaw: 0 },
      { id: 'old_roll_stand', prop: 'home_roll_stand', pos: [-2.53, 0, 5.13], yaw: FACE.W },
      { id: 'old_toilet_brush', prop: 'home_toilet_brush', pos: [-3.28, 0, 5.12], yaw: 0 },
      { id: 'old_red_towel', prop: 'home_red_towel', pos: [-2.422, 1.62, 5.49], yaw: FACE.W },
      { id: 'old_door_clock', prop: 'home_door_clock', pos: [-2.422, 2.24, 6.2], yaw: FACE.W },
      { id: 'old_bath_mirror', prop: 'home_mirror_cabinet', pos: [-3.2, 1.6, 6.835], yaw: FACE.N },
      { id: 'old_bath_sill', prop: 'home_bath_sill', pos: [-4.198, 1.592, 5.75], yaw: FACE.E },
      { id: 'old_bath_radiator', prop: 'old_radiator', pos: [-2.48, 0, 5.4], yaw: FACE.W, solid: [0.5, 0.12], opts: { width: 0.5 } },
      { id: 'old_hooks', prop: 'home_hooks', pos: [-2.6, 1.72, 6.835], yaw: FACE.N },
      { id: 'old_drying_rack', prop: 'home_drying_rack', pos: [-4.198, 1.95, 6.3], yaw: FACE.E },
      { id: 'old_bath_mat', prop: 'home_mat', pos: [-3.1, 0, 5.98], yaw: FACE.E, opts: { size: [0.74, 0.5], color: 0x202024 } },
      { id: 'old_bath_bulb', prop: 'ceiling_light', pos: [-3.2, 2.4, 5.9], yaw: 0, opts: { on: true }, light: 'old_bath_ceiling' },
      { id: 'old_bath_switch', prop: 'light_switch', pos: [-2.432, 1.35, 5.62], yaw: FACE.W, opts: { on: true }, switches: ['old_bath_bulb'] },
    ],
  },
  old_bedroom: {
    rig: { ambient: 0x645a50, fogColor: 0x443c34, fogNear: 2.5, fogFar: 11 }, eyeHeight: 1.55, tone: 'day',
    rooms: [{ id: 'old_bedroom', bounds: [0, 3.15, 5.49, 9.3], height: 2.5, wall: 'wallpaper_plain', walls: { N: 'wallpaper_leaf', S: 'wallpaper_leaf' }, floor: 'pine_floor', ceiling: 'pine_ceiling', step: 'lino' }],
    arches: [],
    windows: [
      { room: 'old_bedroom', pos: [3.15, 1.5, 6.95], yaw: FACE.W, size: [1.0, 1.2], view: 'frosted', panes: [2, 1] },
      { room: 'old_bedroom', pos: [1.55, 1.6, 9.3], yaw: FACE.N, size: [1.5, 1.05], view: 'frosted', panes: [2, 1] },
    ],
    doors: [{ id: 'out', pos: [0, 0, 6.42], yaw: FACE.E, style: 'old', to: { space: 'old', door: 'bedroom' } }],
    spawns: {},
    lights: [
      { id: 'old_bedside_w', position: [0.42, 1.05, 8.85], color: 0xffd8a0, intensity: 0.9, radius: 2.9 }, { id: 'old_bedside_e', position: [2.72, 1.05, 8.85], color: 0xffd8a0, intensity: 0.9, radius: 2.9 },
      { id: 'old_spots', position: [1.6, 2.2, 7.1], color: 0xffecd0, intensity: 0, radius: 5.5 }, { id: 'old_from_hall', position: [0.35, 1.4, 6.5], color: 0xffd8a8, intensity: 0.45, radius: 2.8 },
    ],
    props: [
      { id: 'old_chest_white', prop: 'home_chest', pos: [0.72, 0, 5.71], yaw: FACE.S, solid: [0.8, 0.43] },
      { id: 'old_gold_mirror', prop: 'home_gold_mirror', pos: [0.74, 1.62, 5.492], yaw: FACE.S },
      { id: 'old_clothes', prop: 'home_clothes_rail', pos: [1.6, 0, 5.72], yaw: FACE.S, solid: [0.86, 0.42] },
      { id: 'old_wardrobe', prop: 'home_wardrobe', pos: [2.34, 0, 5.78], yaw: FACE.S, solid: [0.6, 0.55] },
      { id: 'old_brown_door', prop: 'home_closet_door', pos: [2.7, 0, 5.492], yaw: FACE.S },
      { id: 'old_green_chair', prop: 'home_spindle_chair', pos: [2.84, 0, 6.12], yaw: FACE.W + 0.5, solid: [0.48, 0.48], opts: { color: 0x202c28, seat: null, clothes: true } },
      { id: 'old_blind_e', prop: 'home_blind', pos: [3.12, 1.47, 6.95], yaw: FACE.W, opts: { size: [0.94, 1.2] } },
      { id: 'old_white_curtains', prop: 'home_curtains', pos: [3.148, 2.27, 6.95], yaw: FACE.W, opts: { width: 1.05, wide: 0.4, drop: 2.15, color: 0xece8dc, loops: true } },
      { id: 'old_bedroom_radiator', prop: 'old_radiator', pos: [3.09, 0, 6.95], yaw: FACE.W, solid: [0.9, 0.12], opts: { width: 0.9 } },
      { id: 'old_demijohn', prop: 'home_demijohn', pos: [2.97, 0, 7.98], yaw: 0.4, solid: [0.32, 0.34] },
      { id: 'old_blind_s', prop: 'home_blind', pos: [1.55, 1.62, 9.27], yaw: FACE.N, opts: { size: [1.55, 1.0], ruffle: true } },
      { id: 'old_double_bed', prop: 'home_double_bed', pos: [1.44, 0, 8.26], yaw: FACE.N, solid: [1.56, 2.05] },
      { id: 'old_bedside_a', prop: 'home_bedside', pos: [0.42, 0, 9.1], yaw: FACE.N, solid: [0.4, 0.38], opts: { on: true, kind: 0 }, light: 'old_bedside_w' },
      { id: 'old_bedside_b', prop: 'home_bedside', pos: [2.66, 0, 9.1], yaw: FACE.N, solid: [0.4, 0.38], opts: { on: true, kind: 1 }, light: 'old_bedside_e' },
      { id: 'old_tall_mirror', prop: 'home_tall_mirror', pos: [0.002, 0.45, 7.18], yaw: FACE.E },
      { id: 'old_birch', prop: 'home_birch_doors', pos: [0.002, 0, 8.4], yaw: FACE.E },
      { id: 'old_low_bench_a', prop: 'home_low_bench', pos: [1.15, 0, 7.06], yaw: 0.06, solid: [0.48, 0.3] },
      { id: 'old_low_bench_b', prop: 'home_low_bench', pos: [1.74, 0, 7.06], yaw: -0.05, solid: [0.48, 0.3], opts: { clothes: 0x181c28 } },
      { id: 'old_rag_rug', prop: 'home_rug', pos: [1.55, 0, 6.42], yaw: 0, opts: { size: [2.2, 0.72], tex: 'rug_rag', edge: 0xb8b4a4 } },
      { id: 'old_ceiling_spots', prop: 'home_spots', pos: [1.6, 2.5, 7.2], yaw: 0.5, opts: { on: false }, light: 'old_spots' },
      { id: 'old_bedroom_switch', prop: 'light_switch', pos: [0.002, 1.15, 6.94], yaw: FACE.E, opts: { on: false }, switches: ['old_ceiling_spots'] },
    ],
  },
  old_small: { // seen once, from the far end of the hall
    rig: { ambient: 0x74788c, fogColor: 0x5c6480, fogNear: 2.5, fogFar: 10 }, eyeHeight: 1.55, tone: 'day',
    rooms: [{ id: 'old_small', bounds: [-2.28, -0.15, 7.1, 9.9], height: 2.5, wall: 'wallpaper_navy', floor: 'pine_floor', ceiling: 'ceiling', step: 'lino' }],
    arches: [],
    windows: [{ room: 'old_small', pos: [-1.4, 1.5, 9.9], yaw: FACE.N, size: [1.1, 1.2], view: 'forest', panes: [2, 2] }],
    doors: [{ id: 'out', pos: [-1.55, 0, 7.1], yaw: FACE.S, style: 'old', to: { space: 'old', door: 'small' } }],
    spawns: {},
    lights: [
      { id: 'old_small_window', position: [-1.4, 1.5, 9.4], color: 0x98b0e8, intensity: 0.6, radius: 3.2 }, { id: 'old_desk_lamp', position: [-1.25, 1.1, 9.2], color: 0xffd090, intensity: 0.75, radius: 2.6 },
      { id: 'old_small_ceiling', position: [-1.2, 2.1, 8.4], color: 0xffe0b8, intensity: 0.5, radius: 4 },
    ],
    props: [
      { id: 'old_single_bed', prop: 'home_single_bed', pos: [-0.62, 0, 8.86], yaw: FACE.N, solid: [0.92, 2.0] },
      { id: 'old_desk', prop: 'home_desk', pos: [-1.66, 0, 9.4], yaw: FACE.N, solid: [1.0, 0.56], opts: { on: true }, light: 'old_desk_lamp' },
      { id: 'old_desk_chair', prop: 'home_spindle_chair', pos: [-1.7, 0, 8.92], yaw: -0.25, solid: [0.42, 0.44], opts: { seat: 0x3c5488 } },
      { id: 'old_bookcase', prop: 'home_bookcase', pos: [-0.52, 0, 7.24], yaw: FACE.S, solid: [0.7, 0.27] },
      { id: 'old_small_radiator', prop: 'old_radiator', pos: [-1.6, 0, 9.84], yaw: FACE.N, solid: [1.0, 0.12], opts: { width: 1.0 } },
      { id: 'old_small_sill', prop: 'home_sill', pos: [-1.4, 0.86, 9.899], yaw: FACE.N, opts: { width: 1.2 } },
      { id: 'old_fern_curtains', prop: 'home_curtains', pos: [-1.36, 2.27, 9.898], yaw: FACE.N, opts: { width: 1.05, wide: 0.36, drop: 1.45, tex: 'curtain_fern' } },
      { id: 'old_small_rug', prop: 'home_rug', pos: [-1.6, 0, 8.25], yaw: 0, opts: { size: [1.0, 0.6], tex: 'rug_rag', edge: 0xb8b4a4 } },
      { id: 'old_small_lamp', prop: 'ceiling_light', pos: [-1.2, 2.5, 8.4], yaw: 0, opts: { on: true }, light: 'old_small_ceiling' },
      { id: 'old_small_switch', prop: 'light_switch', pos: [-1.0, 1.15, 7.102], yaw: FACE.S, opts: { on: true }, switches: ['old_small_lamp'] },
    ],
  },
  old_cellar: { // two and a half metres down, under the kitchen
    rig: { ambient: 0x7c7464, fogColor: 0x3c3224, fogNear: 3, fogFar: 10 }, eyeHeight: 1.55, tone: 'stairwell',
    winder: { from: 0.4, corner: [0.85, 4.45], to: 3.6, drop: 2.4545, steps: 14, first: 4, turn: 5, slope: [1.15, -0.32] },
    rooms: [
      { id: 'old_stairhead', bounds: [0, 1.75, 4.45, 5.34], height: 2.4, wall: 'cellar_wall', floor: 'cellar_floor', ceiling: 'cellar_wall', step: 'lino' },
      { id: 'old_shaft', bounds: [0.85, 1.75, 3.6, 4.45], height: 1.15, wall: 'cellar_wall', floor: 'cellar_floor', ceiling: 'cellar_wall', step: 'lino' },
      { id: 'old_cellar', bounds: [-1.3, 2.6, 2.3, 3.6], height: -0.32, wall: 'cellar_wall', floor: 'cellar_floor', ceiling: 'cellar_wall', step: 'tile' },
    ],
    arches: [{ between: ['old_shaft', 'old_stairhead'], axis: 'z', from: 4.45, to: 4.45, center: 1.3, width: 0.9, height: 2 }, { between: ['old_cellar', 'old_shaft'], axis: 'z', from: 3.6, to: 3.6, center: 1.3, width: 0.9, height: 2 }],
    windows: [],
    doors: [
      { id: 'up', pos: [0, 0, 4.9], yaw: FACE.E, style: 'white', out: 0.3, drop: -0.058, to: { space: 'old', door: 'cellar' } },
      { id: 'deep', pos: [1.15, -2.4545, 2.3], yaw: FACE.S, style: 'cellar', to: { space: 'main', door: 'kitchen_back' } }, // under one kitchen, and up into the other
    ],
    spawns: {},
    lights: [
      { id: 'old_stair_bulb', position: [0.7, 1.7, 4.9], color: 0xffecc8, intensity: 0.95, radius: 3.2 }, { id: 'old_moon', position: [0.35, -0.95, 3.35], color: 0xffecc8, intensity: 1.1, radius: 3.4, bounds: [-1.3, 2.6, 2.2, 3.7] }, { id: 'old_shaft', position: [1.3, -0.6, 4.1], color: 0xffe8c4, intensity: 0.7, radius: 2.2 },
    ],
    props: [
      { id: 'old_moon_lamp', prop: 'home_moon', pos: [0.4, -0.85, 3.598], yaw: FACE.N, opts: { on: true }, light: 'old_moon' },
      { id: 'old_stair_lamp', prop: 'ceiling_light', pos: [0.62, 2.4, 4.9], yaw: 0, opts: { on: true }, light: 'old_stair_bulb' },
      { id: 'old_meter', prop: 'home_meter', pos: [0.1, -1.05, 2.302], yaw: FACE.S },
      { id: 'old_shoe_shelf', prop: 'home_shoe_shelf', pos: [2.42, -2.4545, 2.72], yaw: FACE.W, solid: [0.76, 0.36] },
      { id: 'old_crates', prop: 'home_crates', pos: [2.24, -2.4545, 3.37], yaw: FACE.N, solid: [0.68, 0.44] },
      { id: 'old_boots', prop: 'home_shoes', pos: [0.28, -2.4545, 3.44], yaw: FACE.N, opts: { pairs: 3 } },
      { id: 'old_bottles', prop: 'home_bottles', pos: [-1.0, -2.4545, 2.48], yaw: 0.2, solid: [0.6, 0.34] },
      { id: 'old_jacket', prop: 'home_jacket', pos: [0.42, 1.62, 4.452], yaw: FACE.S },
    ],
  },
};

const OLD = ['old', 'old_living', 'old_bath', 'old_bedroom', 'old_small', 'old_cellar'];
/**
 * The game is one house at a time. `home` is the one you play. `first` is the house the game began with, put away complete:
 * open the page with ?house=first to walk around in it. Doors in `shut` say their line instead of opening.
 */
export const HOUSES = {
  home: {
    spaces: OLD, save: 'the-house/home', outside: true, wake: 'home',
    seat: { space: 'old_living', position: [-1.75, 1.02, -2.5], yaw: PI + 0.3, pitch: -0.08 },
    shut: { 'old/out': 'Locked. It is late, anyway.', 'old_cellar/deep': 'Locked. The handle is cold.' },
  },
  first: { spaces: Object.keys(LAYOUT), save: 'the-house/save', outside: false, wake: 'first', seat: { space: 'main', position: [3.3, 1.02, 2.4], yaw: PI / 2, pitch: -0.06 }, shut: {} },
};

/** Where you stand, and which way you look, after coming in through a door. */
export function doorSpawn(spaceId, doorId) {
  const d = LAYOUT[spaceId].doors.find((x) => x.id === doorId);
  if (!d) throw new Error(`No door ${spaceId}/${doorId}`);
  const [x, y, z] = d.pos, out = d.out ?? 0.75; // out: how far into the room, where there is less of it
  return { pos: [x + Math.sin(d.yaw) * out, y + (d.drop ?? 0), z + Math.cos(d.yaw) * out], yaw: d.yaw + PI };
}

/** World-space [minX, maxX, minZ, maxZ] of a prop's `solid` footprint, or null. */
export function propFootprint(p) {
  if (!p.solid) return null;
  const [w, d] = p.solid, c = Math.abs(Math.cos(p.yaw)), s = Math.abs(Math.sin(p.yaw));
  const hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2;
  return [p.pos[0] - hx, p.pos[0] + hx, p.pos[2] - hz, p.pos[2] + hz];
}
