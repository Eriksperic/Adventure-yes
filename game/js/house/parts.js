// Things set into walls: doors, archways, windows and their curtains. All are built in the wall's own frame:
// origin at the given position on the wall, +x to the right as you face it, +y up, +z into the room.
import * as THREE from 'three';
import { MeshBuilder } from '../ps1/kit.js';
import { ps1Material } from '../ps1/material.js';
import { getTexture } from '../ps1/textures.js';
import { DOOR } from './layout.js';
import { board, TUCK } from './shell.js';

export const CASING = 0.08; // width of the trim around doors and archways
const PROUD = 0.025; // how far casing stands out from the wall
const DOORSTEP = 0x7a5a40;
const DEEP = 0.08; // depth of a door recess
export const LEAF_Z = -0.035; // the door itself sits a little inside the wall

// ---- doors

/** What to cut out of the wall for a door: up to 2 cm under its casing. `u` is its position along the wall. */
export function doorOpening(side, u, y = 0) {
  const half = DOOR.width / 2 + CASING - TUCK;
  return { side, u0: u - half, u1: u + half, y0: y, y1: y + DOOR.height + CASING - TUCK };
}

const grounded = (y) => (p) => (p.y < y + 0.15 ? 0.72 : 1);

export function doorFrame(b, matrix, { color, y = 0 } = {}) {
  const w = DOOR.width / 2, h = DOOR.height, o = { matrix, color, shade: grounded(y) };
  board(b, [w, -0.01, -DEEP], [w + CASING, h, PROUD], { along: 'y', faces: 'ZxX', ...o });
  board(b, [-w - CASING, -0.01, -DEEP], [-w, h, PROUD], { along: 'y', faces: 'ZxX', ...o });
  board(b, [-w - CASING, h, -DEEP], [w + CASING, h + CASING, PROUD], { faces: 'ZyYxX', ...o });
  board(b, [-w, -0.01, -DEEP], [w, 0.012, 0.03], { faces: 'ZY', ...o, color: DOORSTEP, shade: null });
}

const DOOR_TEXTURE = { front: 'door_front', white: 'door_white', closet: 'door_closet' };

/** The handle on the side facing +z, at about a metre, on the right. `z` is the face of the door. */
export function doorHandle(b, style, { matrix = null, z = LEAF_Z, side = 1 } = {}) {
  const x = side * (DOOR.width / 2 - 0.075), rot = [Math.PI / 2, 0, 0], brass = { tex: 'brass', rot, matrix };
  if (style === 'closet') {
    b.cylinder({ r: 0.012, h: 0.02, sides: 6, at: [x, 1, z], caps: '', ...brass });
    b.cylinder({ r: 0.014, rTop: 0.026, h: 0.014, sides: 6, at: [x, 1, z + 0.016], caps: '', ...brass });
    b.cylinder({ r: 0.026, rTop: 0.014, h: 0.012, sides: 6, at: [x, 1, z + 0.03], ...brass });
    return;
  }
  b.cylinder({ r: 0.034, rTop: 0.03, h: 0.01, sides: 8, at: [x, 1, z], ...brass, color: 0xd8c8a8 });
  b.cylinder({ r: 0.012, h: 0.03, sides: 5, at: [x, 1, z + 0.008], caps: '', ...brass, color: 0xb0a080 });
  b.cylinder({ r: 0.018, rTop: 0.034, h: 0.02, sides: 8, at: [x, 1, z + 0.032], caps: '', ...brass });
  b.cylinder({ r: 0.034, rTop: 0.02, h: 0.018, sides: 8, at: [x, 1, z + 0.052], ...brass });
  if (style === 'front') { // a deadbolt above
    b.cylinder({ r: 0.028, rTop: 0.024, h: 0.012, sides: 8, at: [x, 1.14, z], ...brass, color: 0xd8c8a8 });
    b.box({ size: [0.012, 0.034, 0.014], at: [x, 1.123, z + 0.018], tex: 'brass', matrix });
  }
}

/** The closed door in a wall: the thing you aim at. `gap` lifts it to let light out underneath. */
export function doorLeaf(rig, style, { gap = 0 } = {}) {
  const b = new MeshBuilder(rig), y0 = gap || 0.004, y1 = DOOR.height + 0.01;
  b.quad({ size: [DOOR.width + 0.02, y1 - y0], at: [0, (y0 + y1) / 2, LEAF_Z], seg: [2, 4], tex: DOOR_TEXTURE[style], shade: (p, s, t) => (t < 0.01 ? 0.8 : t > 0.99 ? 0.82 : 1) });
  doorHandle(b, style);
  if (gap) b.quad({ size: [DOOR.width + 0.02, gap + 0.02], at: [0, gap / 2, LEAF_Z - 0.015], color: 0xffc070, emissive: 1, fog: 0.35, uv: 'fit' });
  return b.build();
}

/** A free-standing door with thickness, both faces and an edge, hinged at its left (x = 0). For the door transition. */
export function swingingDoor(rig, style) {
  const b = new MeshBuilder(rig), w = DOOR.width, h = DOOR.height, T = 0.045, tex = DOOR_TEXTURE[style];
  const matrix = MeshBuilder.matrix([w / 2, 0, 0]);
  b.quad({ size: [w, h], at: [0, h / 2, 0], seg: [4, 8], tex, matrix });
  b.quad({ size: [w, h], at: [0, h / 2, -T], rot: [0, Math.PI, 0], seg: [4, 8], tex, matrix });
  b.box({ size: [w, h, T], at: [0, 0, -T / 2], faces: 'xXYy', seg: 0.5, tex: style === 'front' ? 'wood_dark' : 'baseboard', matrix });
  doorHandle(b, style, { matrix, z: 0 });
  doorHandle(b, style, { matrix: matrix.clone().multiply(MeshBuilder.matrix([0, 0, -T], [0, Math.PI, 0])), z: 0, side: -1 });
  return b.build();
}

/** Casing on both sides of a free-standing door frame, open in the middle. */
export function standingFrame(b, { color, depth = 0.14 } = {}) {
  const w = DOOR.width / 2, h = DOOR.height, z0 = -depth / 2, z1 = depth / 2, o = { color, cell: 0.35 };
  board(b, [w, 0, z0], [w + CASING, h, z1], { along: 'y', faces: 'ZzxX', ...o });
  board(b, [-w - CASING, 0, z0], [-w, h, z1], { along: 'y', faces: 'ZzxX', ...o });
  board(b, [-w - CASING, h, z0], [w + CASING, h + CASING, z1], { faces: 'ZzyYxX', ...o });
}

// ---- archways

const THICK = 0.15;

/** The two holes an archway needs, one in each room's wall. `at` maps a room id to the side of it the arch is on. */
export function archOpening(arch, side) {
  const half = arch.width / 2 + CASING - TUCK;
  return { side, u0: arch.center - half, u1: arch.center + half, y0: 0, y1: arch.height + CASING - TUCK };
}

export function archway(b, arch, { color } = {}) {
  const mid = (arch.from + arch.to) / 2, w = arch.width / 2, h = arch.height, z = THICK / 2 + PROUD;
  const matrix = arch.axis === 'z' ? MeshBuilder.matrix([arch.center, 0, mid]) : MeshBuilder.matrix([mid, 0, arch.center], [0, Math.PI / 2, 0]);
  const o = { matrix, color, shade: grounded(0) };
  board(b, [w, -0.01, -z], [w + CASING, h, z], { along: 'y', faces: 'ZzxX', ...o });
  board(b, [-w - CASING, -0.01, -z], [-w, h, z], { along: 'y', faces: 'ZzxX', ...o });
  board(b, [-w - CASING, h, -z], [w + CASING, h + CASING, z], { faces: 'ZzyYxX', ...o });
  board(b, [-w, -0.01, -z - 0.005], [w, 0.012, z + 0.005], { faces: 'ZzY', ...o, color: DOORSTEP, shade: null });
  // Cut corners turn the doorway into an arch.
  const c = 0.2, d = THICK / 2 - 0.005, flat = { tex: 'baseboard', color, matrix, uvRect: [0, 0.4, 0.2, 0.6], w: c, h: c };
  for (const s of [-1, 1]) {
    const top = [s * w, h, 0], low = [s * w, h - c, 0], side = [s * (w - c), h, 0], at = (p, q) => [p[0], p[1], q];
    const front = s > 0 ? [low, top, side] : [low, side, top];
    b.face([...front.map((p) => at(p, d)), at(front[0], d)], flat);
    b.face([at(front[0], -d), at(front[2], -d), at(front[1], -d), at(front[0], -d)], flat);
    const under = s > 0 ? [at(low, d), at(side, d), at(side, -d), at(low, -d)] : [at(low, -d), at(side, -d), at(side, d), at(low, d)];
    b.face(under, { ...flat, shade: () => 0.86 });
  }
}

// ---- windows

const SILL = 0.035, PANE_Z = -0.1, REVEAL = 0.12, WCASING = 0.07;

export function windowOpening(def, side) {
  const u = side === 'N' || side === 'S' ? def.pos[0] : def.pos[2], half = def.size[0] / 2 + WCASING - TUCK, h = def.size[1] / 2;
  return { side, u0: u - half, u1: u + half, y0: def.pos[1] - h - TUCK, y1: def.pos[1] + h + WCASING - TUCK };
}

export function windowFrame(b, matrix, { size: [W, H], view }, { color } = {}) {
  const w = W / 2, h = H / 2, o = { matrix, color }, bright = { ...o, emissive: 0 };
  board(b, [w, -h, -REVEAL], [w + WCASING, h, 0.022], { along: 'y', faces: 'ZxX', ...bright });
  board(b, [-w - WCASING, -h, -REVEAL], [-w, h, 0.022], { along: 'y', faces: 'ZxX', ...bright });
  board(b, [-w - WCASING, h, -REVEAL], [w + WCASING, h + WCASING, 0.022], { faces: 'ZyYxX', ...bright });
  board(b, [-w - WCASING - 0.03, -h - SILL, -REVEAL], [w + WCASING + 0.03, -h, 0.07], { faces: 'ZYyxX', ...bright });
  board(b, [-w - WCASING, -h - SILL - 0.06, 0], [w + WCASING, -h - SILL, 0.014], { faces: 'ZyxX', ...o, shade: () => 0.85 });
  // Sash and glazing bars, seen against the light. Pieces butt together, so none overlap.
  const r = 0.035, z0 = -0.07, z1 = -0.045, bar = 0.022, dim = { ...o, shade: () => 0.8 };
  board(b, [-w, h - r, z0], [w, h, z1], { faces: 'Zy', ...dim });
  board(b, [-w, -h, z0], [w, -h + r, z1], { faces: 'ZY', ...dim });
  board(b, [-w, -h + r, z0], [-w + r, h - r, z1], { along: 'y', faces: 'ZX', ...dim });
  board(b, [w - r, -h + r, z0], [w, h - r, z1], { along: 'y', faces: 'Zx', ...dim });
  const cols = view === 'frosted' ? 1 : Math.max(2, Math.round(W / 0.6)), rows = H > 0.8 ? 2 : 1;
  let left = -w + r;
  for (let i = 1; i <= cols; i++) {
    const x = i === cols ? w - r : -w + (W * i) / cols - bar / 2;
    for (let j = 1; j < rows; j++) { const y = -h + (H * j) / rows; board(b, [left, y - bar / 2, z0], [x, y + bar / 2, z1], { faces: 'Zy', ...dim }); }
    if (i < cols) board(b, [x, -h + r, z0], [x + bar, h - r, z1], { along: 'y', faces: 'ZxX', ...dim });
    left = x + bar;
  }
}

const VIEW = { depth: 7, width: 15, height: 10, horizon: 1.5 };

/**
 * The world outside, painted on the pane but placed `VIEW.depth` metres behind it: the texture is shifted and scaled
 * for the camera's position, so it slides behind the glazing bars as you walk by. Costs one quad.
 */
export function windowPane(rig, def) {
  const [w, h] = def.size, frosted = def.view === 'frosted', name = `window_${def.view}`;
  const map = frosted ? getTexture(name) : getTexture(name).clone();
  if (!frosted) { map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping; map.needsUpdate = true; }
  const material = ps1Material({ rig, map, emissive: 1, fog: frosted ? 0.3 : 0.2 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.02, h + 0.02), material);
  mesh.name = 'pane'; mesh.userData.tex = name;
  mesh.position.set(def.pos[0] + Math.sin(def.yaw) * PANE_Z, def.pos[1], def.pos[2] + Math.cos(def.yaw) * PANE_Z);
  mesh.rotation.y = def.yaw;
  if (frosted) return mesh;
  const u = material.uniforms, W = w + 0.02, H = h + 0.02, front = new THREE.Vector3(Math.sin(def.yaw), 0, Math.cos(def.yaw));
  u.uTime = { value: 1 }; // makes uScroll a plain offset
  u.uAffine = { value: 0 };
  mesh.onBeforeRender = (renderer, scene, camera) => {
    const e = camera.matrixWorld.elements, dx = e[12] - mesh.position.x, dz = e[14] - mesh.position.z;
    const away = Math.max(0.05, dx * front.x + dz * front.z), k = VIEW.depth / away;
    const cx = dx * front.z - dz * front.x, cy = e[13] - def.pos[1]; // camera, along the pane and above its centre
    const rx = (W * (1 + k)) / VIEW.width, ry = (H * (1 + k)) / VIEW.height;
    u.uRepeat.value.set(rx, ry);
    u.uScroll.value.set(0.5 - rx / 2 - (cx * k) / VIEW.width, 0.5 - ry / 2 - (cy * k) / VIEW.height + (def.pos[1] - VIEW.horizon) / VIEW.height);
    material.uniformsNeedUpdate = true;
  };
  return mesh;
}

/** Curtains on a rod: long ones for low windows, short ones over counters and beds. userData.sway(t) stirs them. */
export function curtains(rig, matrix, def, { color = 0xffffff, glow = 0.3 } = {}) {
  const [W, H] = def.size, long = def.pos[1] - H / 2 < 0.95, ext = long ? 0.16 : 0.05, b = new MeshBuilder(rig);
  const top = H / 2 + WCASING + 0.05, bottom = long ? 0.05 - def.pos[1] : -H / 2 - 0.09, z = 0.115, fold = 0.026;
  const half = W / 2 + ext, wide = ext + W * (long ? 0.2 : 0.17), n = Math.max(4, Math.round(wide / 0.07)), rows = long ? 5 : 3;
  const panel = (from, width, count, y0, y1, nrows) => {
    for (let i = 0; i < count; i++) {
      const x0 = from + (width * i) / count, x1 = from + (width * (i + 1)) / count, s = i & 1 ? 1 : -1;
      b.face([[x0, y0, z - fold * s], [x1, y0, z + fold * s], [x1, y1, z + fold * s * 0.6], [x0, y1, z - fold * s * 0.6]], {
        w: 1, h: 1, seg: [1, nrows], matrix, tex: 'curtain', color, emissive: glow, doubleSide: true,
        uvRect: [(x0 - from) / 0.45, y0 / 0.6, (x1 - from) / 0.45, y1 / 0.6], shade: (p, a, t) => (s > 0 ? 0.84 : 1) * (0.86 + 0.14 * a) * (t > 0.95 ? 0.85 : 1),
      });
    }
  };
  panel(-half, wide, n, bottom, top, rows);
  panel(half - wide, wide, n, bottom, top, rows);
  if (!long) panel(-half + wide, 2 * (half - wide), Math.round((2 * (half - wide)) / 0.09), top - 0.2, top, 1); // a little valance
  const group = b.build(), mesh = group.children[0], pos = mesh.geometry.attributes.position, rest = Float32Array.from(pos.array);
  pos.setUsage(THREE.DynamicDrawUsage);
  // Push along the room normal by how far each vertex hangs below the rod.
  const nx = Math.sin(def.yaw), nz = Math.cos(def.yaw), topY = def.pos[1] + top, drop = top - bottom;
  mesh.name = 'curtains';
  mesh.userData.sway = (t) => {
    const a = pos.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = rest[i], y = rest[i + 1], q = rest[i + 2], k = (topY - y) / drop, along = x * nz - q * nx;
      const s = k * k * (long ? 0.022 : 0.012) * (Math.sin(t * 0.7 + along * 2.1) + 0.5 * Math.sin(t * 1.13 + along * 4.7 + 1));
      a[i] = x + nx * s; a[i + 2] = q + nz * s;
    }
    pos.needsUpdate = true;
  };
  return mesh;
}

/** The curtain rod belongs with the room's other trim. */
export function curtainRod(b, matrix, def, { color } = {}) {
  const [W, H] = def.size, long = def.pos[1] - H / 2 < 0.95, half = W / 2 + (long ? 0.22 : 0.065), y = H / 2 + WCASING + 0.055, z = 0.115;
  b.cylinder({ r: 0.011, h: half * 2, sides: 5, at: [half, y, z], rot: [0, 0, Math.PI / 2], caps: '', matrix, tex: 'baseboard', color });
  for (const s of [-1, 1]) {
    if (long) b.box({ size: [0.04, 0.04, 0.04], at: [s * half, y - 0.02, z], rot: [0, Math.PI / 4, 0], faces: 'xXyYzZ', matrix, tex: 'baseboard', color });
    b.box({ size: [0.016, 0.016, z], at: [s * (half - 0.03), y - 0.02, z / 2], faces: 'xXyY', matrix, tex: 'baseboard', color });
  }
}
