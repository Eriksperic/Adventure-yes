// Turns one space of the floor plan into something you can stand in: meshes, lights, colliders, doors.
import * as THREE from 'three';
import { LightRig } from '../ps1/material.js';
import { MeshBuilder } from '../ps1/kit.js';
import { LAYOUT, doorSpawn, propFootprint } from './layout.js';
import { board, buildShell, cuts, liner, moulding, roomShade, runs, sideOf, skirting, wall, SKIRTING, TUCK } from './shell.js';
import { gardenView } from './outside.js';
import { archOpening, archway, curtainRod, curtains, doorFrame, doorLeaf, doorOpening, doorSpill, windowBeams, windowFrame, windowOpening, windowPane } from './parts.js';
import { buildStairs, stairFloor } from './stairs.js';
import { buildCellar, cellarFloor, cellarWalls } from './cellar.js';

const OUTER = 0.6; // thickness of an outside wall's collider
const RAIL = 2.2; // picture rail height in the hallways
const TRIM = { main: 0xf4e8d8, bath: 0xf0f4ee, bed: 0xf4e6de, stairs: 0xc8bcc4, hall2: 0xc4c4dc, bed2: 0xd4d0e4, empty: 0xf8ecdc, old: 0xf0e6d0, old_living: 0xf2ece0, old_bath: 0xf0ece2, old_bedroom: 0xf0ebe0, old_small: 0xe8e4dc, old_cellar: 0x9a7c50 };
const LINER = 0x4a3c38, isOutdoors = (w) => ['garden', 'porch', 'road', 'steps'].includes(w.view);
const isHall = (room) => room.id.startsWith('hall');

/** An archway seen from one of its rooms: which wall it is in. */
function archSide(arch, room) {
  const [x0, x1, z0, z1] = room.bounds, near = (a, b) => Math.abs(a - b) < 0.01;
  if (arch.axis === 'z') return near(arch.from, z1) ? 'S' : near(arch.to, z0) ? 'N' : null;
  return near(arch.from, x1) ? 'E' : near(arch.to, x0) ? 'W' : null;
}

function wallColliders(layout) {
  if (layout.winder) return cellarWalls(layout);
  const out = [];
  for (const room of layout.rooms) {
    const [x0, x1, z0, z1] = room.bounds, lap = 0.1; // boxes overlap a little behind each corner
    for (const side of 'NSEW') {
      if (layout.stretch && side === 'W') continue; // the sliding end wall makes its own
      const arches = layout.arches.filter((a) => !a.sill && a.between.includes(room.id) && archSide(a, room) === side);
      const thick = arches.length ? arches[0].to - arches[0].from : OUTER, alongX = side === 'N' || side === 'S';
      const [u0, u1] = alongX ? [x0, x1] : [z0, z1], gaps = arches.map((a) => ({ u0: a.center - a.width / 2, u1: a.center + a.width / 2 }));
      for (const [a, b] of runs(u0 - lap, u1 + lap, gaps)) {
        const box = { N: [a, b, z0 - thick, z0], S: [a, b, z1, z1 + thick], W: [x0 - thick, x0, a, b], E: [x1, x1 + thick, a, b] }[side];
        out.push({ minX: box[0], maxX: box[1], minZ: box[2], maxZ: box[3], id: `wall_${room.id}_${side}` });
      }
    }
  }
  return out;
}

/** Shallow beams across a hallway ceiling, evenly spaced, so the distance has something to count. */
function beams(b, room, xs, color) {
  const [, , z0, z1] = room.bounds, h = room.height;
  for (const x of xs) board(b, [x - 0.07, h - 0.09, z0 - 0.01], [x + 0.07, h + 0.01, z1 + 0.01], { along: 'z', faces: 'xXy', color, shade: (p) => 0.8 + 0.2 * Math.sin(((p.z - z0) / (z1 - z0)) * Math.PI) });
}

/** What a wall wears over its paper: panelling or tiles up to a height, and a strip of border running round. */
function clad(b, room, { xs, zs, shade }, openings) {
  const { dado, border, bounds: [x0, x1, z0, z1] } = room; if (!dado && !border) return;
  for (const side of 'NSEW') {
    const inward = side === 'N' || side === 'W' ? 1 : -1, at = { N: z0, S: z1, W: x0, E: x1 }[side], us = side === 'N' || side === 'S' ? xs : zs, on = openings.filter((o) => o.side === side);
    const strip = (depth, y0, y1, tex, uv = null) => {
      const ys = cuts(y0, y1, on.flatMap((o) => [o.y0, o.y1]).filter((y) => y > y0 && y < y1), 1.3).filter((y, i, a) => i === 0 || i === a.length - 1 || on.some((o) => Math.abs(o.y0 - y) < 1e-6 || Math.abs(o.y1 - y) < 1e-6));
      wall(b, { side, plane: at + inward * depth, us, ys, openings: on, tex, shade: shade.wall(side), fitY: uv });
    };
    if (dado) {
      strip(0.01, SKIRTING.height - TUCK, dado.height, dado.tex);
      for (const [a, c] of runs(us[0], us[us.length - 1], on.filter((o) => o.y0 < dado.height && o.y1 > dado.height))) moulding(b, side, at, a, c, dado.height - 0.01, dado.height + 0.025, 0.028, { faces: 'ZYy', color: dado.rail });
    }
    if (border) strip(border.over ? 0.018 : 0.006, border.y, border.y + border.height, border.tex, [border.y, border.height]);
  }
}

/** The end of the night hallway: a wall with a door in it, built at x = 0 so it can slide. Its edges run on past the walls it meets. */
function endCap(rig, room, def, color) {
  const [, , z0, z1] = room.bounds, h = room.height, b = new MeshBuilder(rig), opening = doorOpening('W', def.pos[2]), lap = 0.04;
  const base = SKIRTING.height - TUCK, shade = roomShade([0, 1e3, z0, z1], h).wall('W');
  wall(b, { side: 'W', plane: 0, us: cuts(z0 - lap, z1 + lap, [opening.u0, opening.u1]), ys: cuts(base, h + lap, [opening.y1]), openings: [opening], tex: room.wall, shade });
  for (const [a, c] of runs(z0 - lap, z1 + lap, [opening])) skirting(b, 'W', 0, a, c, 0, { color });
  moulding(b, 'W', 0, z0 - lap, z1 + lap, RAIL, RAIL + 0.03, 0.018, { faces: 'ZYy', color });
  const matrix = MeshBuilder.matrix([0, 0, def.pos[2]], [0, def.yaw, 0]);
  doorFrame(b, matrix, { color });
  const cap = b.build(); cap.name = 'end'; cap.add(doorSpill(rig, matrix));
  return cap;
}

const cross = (ax, az, bx, bz) => ax * bz - az * bx;

/** Does any line from the point cross both openings? Each is [x, z, x, z]. */
function linesUp(x, z, a, b) {
  const lx = a[0] - x, lz = a[1] - z, rx = a[2] - x, rz = a[3] - z, px = b[0] - x, pz = b[1] - z, qx = b[2] - x, qz = b[3] - z;
  const s = Math.sign(cross(lx, lz, rx, rz)) || 1; // which way round the first opening is
  const beyondL = s * cross(lx, lz, px, pz) < 0 && s * cross(lx, lz, qx, qz) < 0, beyondR = s * cross(px, pz, rx, rz) < 0 && s * cross(qx, qz, rx, rz) < 0;
  return !beyondL && !beyondR;
}

/** Shows the rooms in sight of a point: the one it is in, those through its archways, and those through two archways in line. */
function sightlines(layout, groups) {
  const pad = 0.05, arches = layout.arches.map((a) => {
    const m = (a.from + a.to) / 2, l = a.center - a.width / 2 - pad, r = a.center + a.width / 2 + pad;
    return { rooms: a.between, across: a.axis === 'z' ? [l, m, r, m] : [m, l, m, r] };
  });
  const other = (arch, room) => (arch.rooms[0] === room ? arch.rooms[1] : arch.rooms[1] === room ? arch.rooms[0] : null);
  return (x, z, room) => {
    groups[room].visible = true;
    for (const a of arches) {
      const next = other(a, room); if (!next) continue;
      groups[next].visible = true;
      for (const b of arches) { const far = b === a ? null : other(b, next); if (far && linesUp(x, z, a.across, b.across)) groups[far].visible = true; }
    }
  };
}

/** @returns the space described in the plan's contract. Everything is at its place in the layout; add `group` to a scene. */
export function buildSpace(id) {
  const layout = LAYOUT[id];
  if (!layout) throw new Error(`Unknown space: ${id}`);
  const rig = new LightRig(layout.rig), color = TRIM[id];
  for (const l of layout.lights) rig.addLight(l);
  const group = new THREE.Group(); group.name = id;
  const floorY = layout.winder ? cellarFloor(layout.winder) : layout.stairs ? stairFloor(layout.stairs) : () => 0;
  const colliders = wallColliders(layout), sways = [], panes = [], glowing = [];
  for (const p of layout.props) { const f = propFootprint(p); if (f) colliders.push({ minX: f[0], maxX: f[1], minZ: f[2], maxZ: f[3], id: p.id }); }

  // Doors: the frames join their room's trim, the leaves are separate so they can be aimed at.
  const doors = layout.doors.map((def) => {
    const object = doorLeaf(rig, def.style, { gap: def.moving ? 0.03 : 0, width: def.width });
    object.name = `door_${def.id}`; object.userData.door = def.id;
    object.position.set(...def.pos); object.rotation.y = def.yaw;
    return { id: def.id, def, object, position: new THREE.Vector3(...def.pos), spawn: doorSpawn(id, def.id) };
  });

  for (const room of layout.rooms) {
    const [x0, x1, z0, z1] = room.bounds, b = new MeshBuilder(rig), openings = [], inside = (p) => p[0] >= x0 - 0.01 && p[0] <= x1 + 0.01 && p[2] >= z0 - 0.01 && p[2] <= z1 + 0.01;
    const roomGroup = new THREE.Group(); roomGroup.name = room.id;
    for (const d of doors) {
      const { def } = d; if (!inside(def.pos)) continue;
      roomGroup.add(d.object);
      if (def.moving) continue;
      const side = sideOf(def.yaw);
      openings.push(doorOpening(side, side === 'N' || side === 'S' ? def.pos[0] : def.pos[2], def.pos[1], def.width));
      doorFrame(b, MeshBuilder.matrix(def.pos, [0, def.yaw, 0]), { color, y: def.pos[1], width: def.width });
    }
    if (layout.winder) {
      buildCellar(b, room, layout, openings, color);
      for (const mesh of [...b.build().children]) roomGroup.add(mesh);
      group.add(roomGroup); continue;
    }
    for (const arch of layout.arches) {
      if (!arch.between.includes(room.id)) continue;
      openings.push(archOpening(arch, archSide(arch, room)));
      if (arch.between[0] === room.id) archway(b, arch, { color });
    }
    for (const w of layout.windows) {
      if (w.room !== room.id) continue;
      const matrix = MeshBuilder.matrix(w.pos, [0, w.yaw, 0]), pane = isOutdoors(w) ? null : windowPane(rig, w);
      const beam = windowBeams(rig, w, sideOf(w.yaw));
      if (beam) { roomGroup.add(beam); panes.push(beam); }
      openings.push(windowOpening(w, sideOf(w.yaw)));
      windowFrame(b, matrix, w, { color });
      if (pane) { roomGroup.add(pane); panes.push(pane); }
      if (w.curtains) {
        const c = curtains(rig, matrix, w, { glow: w.view === 'day' ? 0.35 : 0.05 });
        curtainRod(b, matrix, w, { color: 0xb08a60 });
        roomGroup.add(c); sways.push(c.userData.sway); glowing.push(c);
      }
    }
    const cut = buildShell(b, room, openings, {
      walls: layout.stretch ? 'NSE' : 'NSEW', floor: !layout.stairs, skirt: !layout.stairs, trim: color, grounded: !layout.stairs, rail: isHall(room) ? RAIL : null,
    });
    const views = layout.windows.filter((w) => w.room === room.id && isOutdoors(w)).map((w) => sideOf(w.yaw)); // nothing may stand in front of the garden
    liner(b, room, [...layout.arches.filter((a) => a.between.includes(room.id)).map((a) => archSide(a, room)), ...views], LINER);
    const { shade } = cut;
    clad(b, room, cut, openings);
    if (layout.stairs) buildStairs(b, room, layout.stairs, openings, { trim: color, shade });
    if (isHall(room)) {
      const lights = layout.props.filter((p) => p.prop === 'ceiling_light' && inside(p.pos)).map((p) => p.pos[0]), step = Math.abs(lights[1] - lights[0]) / 2, xs = [];
      for (let x = (lights[0] + lights[1]) / 2 - step * (0.5 + 12); x < x1 - 0.3; x += step) if (x > x0 + 0.3) xs.push(x);
      beams(b, room, xs, color);
    }
    for (const mesh of [...b.build().children]) roomGroup.add(mesh);
    group.add(roomGroup);
  }

  // Nothing painted on those panes: it is really out there. Shown while a room with such a window is.
  const lookouts = [...new Set(layout.windows.filter(isOutdoors).map((w) => w.room))], garden = lookouts.length ? gardenView(lookouts.includes('old_kitchen') ? 'kitchen' : 'living') : null;
  if (garden) group.add(garden);

  // The sliding end of the hallway.
  const { stretch } = layout, bounds = layout.rooms.map((r) => [...r.bounds]);
  let setStretch = () => {};
  if (stretch) {
    const door = doors.find((d) => d.def.moving), room = layout.rooms[0], cap = endCap(rig, room, door.def, color);
    const light = rig.light('hall2_door'), lightX = light.position.x - door.def.pos[0], spawnX = door.spawn.pos[0] - door.def.pos[0];
    const end = { minX: 0, maxX: 0, minZ: -40, maxZ: 40, id: `wall_${room.id}_W` };
    colliders.push(end); group.children[0].add(cap);
    setStretch = (t) => {
      const x = THREE.MathUtils.lerp(stretch.near, stretch.far, THREE.MathUtils.clamp(t, 0, 1));
      cap.position.x = door.object.position.x = door.position.x = end.maxX = bounds[0][0] = x;
      end.minX = x - 40; // huge on the far side, so whoever it meets is pushed back into the hallway and not out behind it
      door.spawn.pos[0] = x + spawnX; light.position.x = x + lightX;
      rig.update();
    };
    setStretch(0);
  }

  // Evening: the same rooms a few hours later. Everything it changes, and where it started.
  const { uAmbient, uFogColor } = rig.uniforms, day = { ambient: uAmbient.value.clone(), fog: uFogColor.value.clone() }, dusk = { ambient: new THREE.Color(0x4e4560), fog: new THREE.Color(0x8a6474), sun: new THREE.Color(0xff8858), pane: new THREE.Color(0xc98a94) }, white = new THREE.Color(0xffffff);
  let neighbour = false, evening = 0;
  const tintPanes = () => { for (const p of panes) p.material.uniforms.uColor.value.lerpColors(white, dusk.pane, evening).multiplyScalar(neighbour && p.userData.setNeighbour ? 1 / 0.7 : 1); };
  const windowLights = rig.lights.filter((l) => l.id.includes('window')).map((light) => ({ light, intensity: light.intensity, color: light.color.clone() }));
  const rooms = layout.rooms, roomGroups = Object.fromEntries(rooms.map((r, i) => [r.id, group.children[i]])), look = sightlines(layout, roomGroups);

  return {
    id, layout, rig, group, colliders, doors, floorY, setStretch,

    /** The room at a point. Inside an archway, the nearer of the two. Outside everything, null. */
    roomAt(x, z) {
      for (let i = 0; i < rooms.length; i++) { const b = bounds[i]; if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) return rooms[i]; }
      for (const a of layout.arches) {
        const along = a.axis === 'z' ? z : x, across = a.axis === 'z' ? x : z;
        if (along < a.from || along > a.to || Math.abs(across - a.center) > a.width / 2) continue;
        const nearer = along < (a.from + a.to) / 2 ? 'from' : 'to';
        for (const r of rooms) if (a.between.includes(r.id) && Math.abs((a.axis === 'z' ? (nearer === 'from' ? r.bounds[3] : r.bounds[2]) : nearer === 'from' ? r.bounds[1] : r.bounds[0]) - a[nearer]) < 0.01) return r;
      }
      return null;
    },

    /** One group per room. Props added to these are hidden along with their room by cull(). */
    roomGroups,

    /** Optional, once a frame: hides the rooms that cannot be seen from a point. */
    cull(x, z) {
      let here = null; // null outside, and in an archway, where everything stays in view
      for (let i = 0; i < rooms.length; i++) { const b = bounds[i]; if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) here = rooms[i].id; }
      if (layout.winder) here = null; // a stairwell: everything is in sight of everything
      for (const id in roomGroups) roomGroups[id].visible = here === null;
      if (here !== null) look(x, z, here);
      if (garden) garden.visible = lookouts.some((id) => roomGroups[id].visible);
    },

    /** 0 = dark outside, 1 = as laid out. Scales the window lights, the panes and the glow in the curtains. */
    setWindowLight(k) {
      for (const w of windowLights) w.light.intensity = w.intensity * k;
      for (const p of panes) p.material.uniforms.uColor.value.setScalar(k);
      for (const c of glowing) c.material.uniforms.uColor.value.setScalar(0.4 + 0.6 * k);
      rig.update();
    },

    /** 0 = the late afternoon it was laid out in, 1 = the sun has gone down behind the houses. */
    setEvening(k) {
      uAmbient.value.lerpColors(day.ambient, dusk.ambient, k); uFogColor.value.lerpColors(day.fog, dusk.fog, k);
      for (const w of windowLights) { w.light.intensity = w.intensity * (1 - 0.5 * k); w.light.color.lerpColors(w.color, dusk.sun, k); }
      evening = k; tintPanes();
      for (const c of glowing) c.material.uniforms.uColor.value.setScalar(1 - 0.4 * k);
      rig.update();
    },

    /** Whether anybody is home in the house across the street. */
    setNeighbour(home) { neighbour = home; for (const p of panes) p.userData.setNeighbour?.(home); tintPanes(); },

    /** t is seconds. Stirs the curtains. */
    update(dt, t) { for (let i = 0; i < sways.length; i++) sways[i](t); },
  };
}
