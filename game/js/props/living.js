// The living room: things that sat in one place long enough to leave dents.
import { getTexture } from '../ps1/textures.js';
import { Shaper, finish, rounded, glow, clamp, lerp, smooth, rand, dim, PI, TAU } from './shapes.js';

// ---- TV -----------------------------------------------------------------------------------------------------------
const SCREEN = { w: 0.53, h: 0.41, x: -0.12, y: 0.735, z: 0.232, bulge: 0.045 };
/** Tube face: bowed edges, cut corners, bulging toward you. */
const tube = (u, v) => {
  const U = u * 2 - 1, V = v * 2 - 1;
  return [U * (1 - 0.075 * V * V * V * V) * SCREEN.w / 2, V * (1 - 0.09 * U * U * U * U) * SCREEN.h / 2, SCREEN.bulge * (1 - 0.5 * (U * U + V * V))];
};

export function tv(rig, { on = false } = {}) {
  const b = new Shaper(rig), W = 'wood_dark', dark = 0x2b2724, { x: sx, y: sy, z: sz } = SCREEN;
  // stand, with a VCR nobody ever set the time on
  b.extrude(rounded(1.08, 0.045, 0.012), 0.52, { at: [0, 0.375, 0], caps: 'fb', tex: W });
  b.box({ size: [1.02, 0.03, 0.48], at: [0, 0.07, 0], tex: W, faces: 'xXYzZy' });
  for (const s of [-1, 1]) b.box({ size: [0.035, 0.31, 0.48], at: [s * 0.49, 0.045, 0], tex: W, faces: 'xXzZ', color: 0xd8d0c8 });
  b.box({ size: [0.96, 0.28, 0.01], at: [0, 0.085, -0.22], faces: 'Z', color: 0x2a201a });
  for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) b.cylinder({ r: 0.022, rTop: 0.03, h: 0.07, sides: 5, at: [s * 0.46, 0, z], caps: '', color: 0x1c1814 });
  b.box({ size: [0.44, 0.09, 0.32], at: [-0.17, 0.1, 0.03], color: 0x3a3836, per: { Z: { color: 0x262424 } } });
  b.quad({ size: [0.2, 0.028], at: [-0.26, 0.158, 0.192], color: 0x0c0c0c });
  b.quad({ size: [0.38, 0.006], at: [-0.17, 0.125, 0.192], color: 0x8a8680 });
  for (let i = 0; i < 5; i++) b.box({ size: [0.17 + rand(i) * 0.02, 0.025, 0.1], at: [0.28 + rand(i + 9) * 0.03, 0.1 + i * 0.025, 0.08], color: [0x23201e, 0x5c4a48, 0x2a2c34, 0x6c6250, 0x1c1a1a][i] }); // tapes

  // cabinet
  const y0 = 0.41, H = 0.64;
  b.extrude(rounded(0.88, H, 0.012, { base: true }), 0.36, { at: [0, y0, 0.06], caps: '', tex: W, back: 0.99 });
  b.extrude(rounded(0.8, H - 0.1, 0.07, { base: true }), 0.2, { at: [0, y0 + 0.03, -0.2], back: 0.72, front: 1.04, caps: 'b', color: 0x342c28 }); // the tube's hump behind
  const F = sz - 0.012, fx = 0.44, top = y0 + H, zf = 0.22;
  b.face([[-fx + 0.002, y0 + 0.002, 0.18], [fx - 0.002, y0 + 0.002, 0.18], [fx - 0.002, top - 0.002, 0.18], [-fx + 0.002, top - 0.002, 0.18]], { w: 1, h: 1, color: 0x14100e }); // nothing shows through the seams
  b.quad({ size: [0.86, H - 0.02], at: [0, y0 + H / 2, -0.115], rot: [0, PI, 0], color: 0x2a2420 });
  // front frame: veneer lip, then a dark plate the tube is set into
  const ring = (o, i, zo, zi, opt) => { for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; b.face([[...o[k], zo], [...o[n], zo], [...i[n], zi], [...i[k], zi]], { w: 0.6, h: 0.03, ...opt }); } };
  const rect = (l, r, bt, tp) => [[l, bt], [r, bt], [r, tp], [l, tp]];
  ring(rect(-fx, fx, y0, top), rect(-fx + 0.035, fx - 0.035, y0 + 0.035, top - 0.035), zf + 0.02, zf + 0.022, { tex: W, color: 0xf4e8dc });
  ring(rect(-fx + 0.035, fx - 0.035, y0 + 0.035, top - 0.035), rect(-fx + 0.045, fx - 0.045, y0 + 0.045, top - 0.045), zf + 0.022, zf, { color: 0x1a1614 });
  b.face([[0.195, y0 + 0.045, zf], [fx - 0.045, y0 + 0.045, zf], [fx - 0.045, top - 0.045, zf], [0.195, top - 0.045, zf]], { w: 0.2, h: 0.5, color: 0x6e5c48 });
  // bezel: from the plate's edge down into the tube's bowed outline
  const outline = []; const N = 5;
  for (let i = 0; i < N; i++) outline.push([i / N, 0]); for (let i = 0; i < N; i++) outline.push([1, i / N]); for (let i = 0; i < N; i++) outline.push([1 - i / N, 1]); for (let i = 0; i < N; i++) outline.push([0, 1 - i / N]);
  const L = -fx + 0.045, R = 0.195, B = y0 + 0.045, T = top - 0.045;
  outline.forEach(([u, v], i) => {
    const [u2, v2] = outline[(i + 1) % outline.length], p = tube(u, v), q = tube(u2, v2), mid = (a, c) => [lerp(L, R, a), lerp(B, T, c), zf];
    const lit = v === 0 && v2 === 0 ? 0x4a4440 : v === 1 && v2 === 1 ? 0x1c1a18 : 0x332f2c;
    b.face([mid(u, v), mid(u2, v2), [q[0] + sx, q[1] + sy, F - 0.02], [p[0] + sx, p[1] + sy, F - 0.02]], { w: 0.1, h: 0.05, color: lit });
  });
  // channel and tuning dials, slider row, speaker slots
  for (const [dy, r, a] of [[0.5, 0.062, 0.7], [0.345, 0.062, -1.9]]) {
    b.cylinder({ r: r + 0.012, h: 0.008, sides: 10, at: [0.295, y0 + dy, zf], rot: [PI / 2, 0, 0], color: 0xb8aa90 });
    b.cylinder({ r, rTop: r * 0.72, h: 0.04, sides: 8, at: [0.295, y0 + dy, zf + 0.006], rot: [PI / 2, 0, 0], color: 0x2a2624 });
    b.quad({ size: [0.018, 0.085], at: [0.295, y0 + dy, zf + 0.048], rot: [0, 0, a], color: 0xe8dcc4 });
  }
  for (let i = 0; i < 6; i++) b.quad({ size: [0.17, 0.011], at: [0.295, y0 + 0.085 + i * 0.026, zf + 0.003], color: 0x1e1814 });
  // rabbit ears, one bent
  b.cylinder({ r: 0.055, rTop: 0.03, h: 0.035, sides: 7, at: [0.1, top, 0.02], color: 0x2a2624 });
  b.tube([[0.09, top + 0.02, 0.02], [-0.18, top + 0.4, -0.04]], 0.0085, { sides: 3, color: 0xf0ece4 });
  b.tube([[0.11, top + 0.02, 0.02], [0.27, top + 0.24, 0.02], [0.44, top + 0.31, 0.05]], 0.0085, { sides: 3, color: 0xf0ece4 });
  const g = b.done({ ground: 0.25 });

  // glass (always there) and picture (only while there is power)
  const s = new Shaper(rig);
  s.surf(6, 5, tube, { tex: 'screen_off', uv: 'fit', emissive: 0.35 });
  const glass = s.build(); glass.position.set(sx, sy, sz - 0.03); g.add(glass);
  const p = new Shaper(rig);
  p.surf(6, 5, tube, { tex: 'tv_static_0', uv: 'fit', emissive: 1, fog: 0.4 });
  const picture = p.build(); picture.position.set(sx, sy, sz - 0.027); g.add(picture);
  const l = new Shaper(rig);
  l.quad({ size: [0.016, 0.016], at: [0.295, y0 + 0.265, zf + 0.004], color: 0xff5030, emissive: 1 });
  const led = l.build(); g.add(led);

  const u = picture.children[0].material.uniforms, frames = [0, 1, 2, 3].map((i) => getTexture(`tv_static_${i}`));
  const st = { power: !!on, phase: 1, clock: 0, frame: 0 }; // phase 0..1 through the current switch-on or switch-off
  const draw = () => {
    led.visible = st.power;
    if (st.power) { // the picture warms up from a bright line
      const w = smooth(0, 0.35, st.phase), h = smooth(0.2, 1, st.phase);
      picture.visible = st.phase > 0.02; picture.scale.set(lerp(0.3, 1, w), lerp(0.02, 1, h), 1); u.uColor.value.setScalar(lerp(1.6, 1, h));
    } else { // and dies to a line, then a dot, that takes its time to go out
      const h = 1 - smooth(0, 0.16, st.phase), w = 1 - smooth(0.12, 0.34, st.phase), fade = 1 - smooth(0.4, 1, st.phase);
      picture.visible = fade > 0.01; picture.scale.set(lerp(0.028, 1, w) * lerp(0.5, 1, fade), lerp(0.03, 1, h) * lerp(0.5, 1, fade), 1);
      u.uColor.value.setScalar(lerp(1, 2.4, 1 - w) * fade); u.uHasMap.value = w > 0.05 ? 1 : 0;
    }
    if (st.power) u.uHasMap.value = 1;
    picture.position.z = sz - 0.027 + (1 - Math.min(picture.scale.x, picture.scale.y)) * 0.012;
    g.userData.glow = st.power ? smooth(0.2, 1, st.phase) * (0.9 + 0.1 * rand(st.frame)) : 0.5 * (1 - smooth(0, 0.3, st.phase));
  };
  finish(g, {
    states: { on: (v) => { if (!!v === st.power) return; st.power = !!v; st.phase = 0; draw(); } },
    parts: { screen: picture, glass },
    update(dt) {
      if (st.phase < 1) st.phase = Math.min(1, st.phase + dt / (st.power ? 0.8 : 1.5));
      st.clock += dt;
      if (st.power && st.clock > 0.075) { // four frames, mirrored at random, so the loop never shows
        st.clock = 0; st.frame = (st.frame + 1) % 997;
        u.map.value = frames[st.frame % 4]; u.uRepeat.value.set(rand(st.frame) > 0.5 ? 1 : -1, rand(st.frame + 0.5) > 0.5 ? 1 : -1);
      }
      draw();
    },
  });
  draw();
  return g;
}

// ---- seating ------------------------------------------------------------------------------------------------------
/** dents = [{ x, depth, r }] in cushion units -1..1. */
function cushion(b, { w, d, h, at, rot, dents = [], ...o }) {
  const dent = (U, V) => { let k = 0; for (const q of dents) k += q.depth * Math.exp(-(((U - q.x) / q.r) ** 2 + ((V - (q.z ?? 0.05)) / (q.r * 1.15)) ** 2)); return k; };
  const top = (u, v) => { const U = u * 2 - 1, V = v * 2 - 1, e = (1 - U ** 6) * (1 - V ** 6); return [(U * w) / 2, h * (0.72 + 0.28 * e) - dent(U, V), (-V * d) / 2]; };
  b.surf(8, 5, top, { w, h: d, at, rot, ...o, shade: (p, u, v) => 1 - clamp(dent(u * 2 - 1, v * 2 - 1) * 7) * 0.6 });
  const y = h * 0.72, x = w / 2, z = d / 2;
  const M = { at, rot };
  b.surf(3, 1, (u, v) => [lerp(-x, x, u), v * y, z + Math.sin(v * PI) * 0.018], { w, h: y, ...M, ...o, shade: (p, u, v) => lerp(0.55, 0.95, v) });
  for (const s of [-1, 1]) b.surf(1, 1, (u, v) => [s * x, v * y, lerp(z, -z, s > 0 ? u : 1 - u)], { w: d, h: y, ...M, ...o, shade: (p, u, v) => lerp(0.5, 0.75, v) });
}

function sofa(rig, { width, depth, seats, back = 0.8, arm = 0.2, tint = 0xffffff, skirt = 0.13, dentsFor = () => [], splay = 0 }) {
  const b = new Shaper(rig), T = 'fabric_couch', d2 = depth / 2, inner = width - arm * 2;
  const mid = dim(tint, 0.86), low = dim(tint, 0.66);
  b.box({ size: [width - 0.06, 0.22, depth - 0.14], at: [0, 0.07, -0.02], tex: T, color: low, faces: 'xXzZ' });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cylinder({ r: 0.022, rTop: 0.034, h: 0.08, sides: 5, at: [x * (width / 2 - 0.09), 0, z * (d2 - 0.12)], caps: '', color: 0x3a281c });
  // rolled arms: a fat pill on a slab, leaning out a touch
  for (const s of [-1, 1]) {
    const roll = rounded(arm, 0.2, 0.075, { steps: 2 }).map(([x, y]) => [x, y + 0.5]);
    b.extrude(roll, depth - 0.06, { at: [s * (width / 2 - arm / 2), 0, 0.02], tex: T, color: tint, caps: 'f', cap: { color: mid }, rot: [0.03, 0, -s * splay] });
    b.box({ size: [arm - 0.05, 0.36, depth - 0.1], at: [s * (width / 2 - arm / 2), 0.09, 0.01], tex: T, color: mid, faces: 'xXzZ' });
  }
  // back: frame plus loose cushions that have slid down a little
  b.extrude(rounded(width - 0.1, back - 0.12, 0.07, { base: true, bottom: 0, steps: 2 }), 0.16, { at: [0, 0.1, -d2 + 0.1], tex: T, color: mid, caps: 'fb', rot: [-0.03, 0, 0] });
  const sw = inner / seats;
  for (let i = 0; i < seats; i++) {
    const cx = -inner / 2 + sw * (i + 0.5), lean = -0.2 - rand(i + width) * 0.05, hh = back - 0.4 - rand(i * 3 + width) * 0.03;
    b.surf(5, 4, (u, v) => { const U = u * 2 - 1, V = v * 2 - 1, k = (1 - U ** 4) * (1 - V ** 4); return [(U * (sw - 0.02)) / 2 * (1 - 0.05 * V * V * V * V), v * hh, 0.07 + k * 0.1 - 0.03 * Math.exp(-((U * 1.8) ** 2 + ((V - 0.1) * 1.8) ** 2))]; },
      { w: sw, h: hh, at: [cx, 0.41, -d2 + 0.2], rot: [lean, 0, (rand(i + 5) - 0.5) * 0.05], tex: T, color: tint, shade: (p, u, v) => lerp(0.66, 1, smooth(0, 0.35, v)) * lerp(0.8, 1, smooth(0, 0.12, Math.min(u, 1 - u))) });
    b.surf(5, 1, (u, v) => { const U = u * 2 - 1; return [(U * (sw - 0.02)) / 2 * 0.95, hh + (1 - U ** 4) * 0.004 - v * 0.01, 0.07 - v * 0.15]; }, { w: sw, h: 0.12, at: [cx, 0.41, -d2 + 0.2], rot: [lean, 0, (rand(i + 5) - 0.5) * 0.05], tex: T, color: tint });
    cushion(b, { w: sw - 0.012, d: depth - 0.28, h: 0.19, at: [cx, 0.27, 0.11], rot: [-0.035, (rand(i + 2) - 0.5) * 0.02, 0], tex: T, color: tint, dents: dentsFor(i) });
  }
  return b;
}

export function couch(rig) {
  // Two people sat here, always in the same places. One of them was smaller.
  const b = sofa(rig, { width: 2.06, depth: 0.88, seats: 2, tint: 0xf4ece4, dentsFor: (i) => (i === 0 ? [{ x: 0.12, depth: 0.095, r: 0.44, z: -0.05 }] : [{ x: -0.1, depth: 0.075, r: 0.32, z: 0.1 }]) });
  // a cushion shoved into the corner
  b.surf(4, 4, (u, v) => { const U = u * 2 - 1, V = v * 2 - 1; return [U * 0.19 * (1 - 0.1 * V * V), V * 0.19 * (1 - 0.1 * U * U), 0.085 * (1 - U ** 4) * (1 - V ** 4)]; }, { w: 0.4, h: 0.4, at: [-0.66, 0.6, 0.0], rot: [-0.35, 0.55, 0.5], tex: 'fabric_couch', color: 0xb06a50 });
  return finish(b.done({ ground: 0.3, name: 'couch' }));
}

export function armchair(rig) {
  const b = sofa(rig, { width: 0.8, depth: 0.78, seats: 1, back: 0.92, arm: 0.17, tint: 0xb8b078, dentsFor: () => [{ x: 0.03, depth: 0.06, r: 0.5, z: 0 }] });
  for (const s of [-1, 1]) b.extrude(rounded(0.24, 0.34, 0.08), 0.07, { at: [s * 0.345, 0.76, -0.2], rot: [0, -s * PI / 2, 0], tex: 'fabric_couch', color: 0xa89f6a, caps: 'fb' }); // wings
  // a crocheted cover over the headrest
  b.surf(3, 3, (u, v) => { const x = (u - 0.5) * 0.36, t = v; return t < 0.67 ? [x, 0.6 + t * 0.48, -0.105 - t * 0.1] : [x, 0.925 - (t - 0.67) * 0.06, -0.17 - (t - 0.67) * 0.5]; }, { color: 0xe8dcc4, at: [0, 0, 0.03] });
  return finish(b.done({ ground: 0.3, name: 'armchair' }));
}

export function coffee_table(rig) {
  const b = new Shaper(rig), W = 'wood_dark';
  b.extrude(rounded(0.98, 0.48, 0.09, { steps: 2 }), 0.035, { at: [0, 0.4, 0], rot: [-PI / 2, 0, 0], tex: W, caps: 'fb', side: { color: 0xc8b8a8 } });
  b.box({ size: [0.78, 0.018, 0.32], at: [0, 0.13, 0], tex: W, color: 0xd0c4b8, faces: 'xXYzZy' });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cylinder({ r: 0.017, rTop: 0.032, h: 0.385, sides: 5, at: [x * 0.42, 0, z * 0.18], rot: [z * -0.06, 0, x * 0.06], caps: '', tex: W, color: 0xc0b0a0 });
  // on top: TV listings, the remote, a mug that has been there since morning
  b.box({ size: [0.2, 0.012, 0.27], at: [-0.24, 0.418, 0.02], rot: [0, 0.35, 0], color: 0xd8ccb0, per: { Y: { color: 0xb86a58 } } });
  b.quad({ size: [0.17, 0.06], at: [-0.265, 0.4315, -0.05], rot: [-PI / 2, 0, 0.35], color: 0xe8dcb8 });
  b.box({ size: [0.05, 0.02, 0.17], at: [0.05, 0.418, 0.06], rot: [0, -0.4, 0], color: 0x2c2a2a });
  for (let i = 0; i < 3; i++) b.quad({ size: [0.03, 0.012], at: [0.05 + Math.sin(-0.4) * (i * 0.035 - 0.04), 0.4395, 0.06 + Math.cos(-0.4) * (i * 0.035 - 0.04)], rot: [-PI / 2, 0, -0.4], color: i ? 0x9a948c : 0xb04038 });
  mug(b, [0.29, 0.418, -0.06], 0xd8c89c, 0.8);
  b.cylinder({ r: 0.05, h: 0.0012, sides: 9, at: [0.36, 0.418, 0.08], color: 0x5a3c28 }); b.cylinder({ r: 0.04, h: 0.002, sides: 9, at: [0.36, 0.418, 0.08], tex: W }); // ring stain
  for (let i = 0; i < 4; i++) b.box({ size: [0.24 - i * 0.012, 0.014, 0.19], at: [-0.1 + i * 0.01, 0.148 + i * 0.014, 0.01], rot: [0, i * 0.09 - 0.1, 0], color: [0x8a9ab0, 0xc8b490, 0x9c5c54, 0xd0c8b4][i], faces: 'xXYzZ' });
  return finish(b.done({ ground: 0.12, name: 'coffee_table' }));
}

/** Shared crockery. */
export function mug(b, [x, y, z], color, a = 0) {
  b.lathe([[0.03, 0], [0.036, 0.085]], { sides: 7, at: [x, y, z], color });
  b.lathe([[0, 0.055, 0x3a2416], [0.034, 0.055, 0x3a2416], [0.036, 0.085]], { sides: 7, at: [x, y, z], color: dim(color, 0.6), inside: true });
  const s = Math.sin(a), c = Math.cos(a);
  b.tube([[0.032, 0.07], [0.062, 0.062], [0.062, 0.03], [0.03, 0.018]].map(([r, h]) => [x + s * r, y + h, z + c * r]), 0.007, { sides: 3, color, caps: false });
}

export function rug(rig, { size: [w, d] = [2.6, 1.8] } = {}) {
  const b = new Shaper(rig);
  b.quad({ size: [w, d], rot: [-PI / 2, 0, 0], seg: [8, 6], tex: 'rug', at: [0, 0.004, 0], shade: (p, u, v) => 0.94 + 0.06 * Math.sin(u * 9 + v * 4) });
  return finish(b.done({ name: 'rug' }));
}

export function bookshelf(rig) {
  const b = new Shaper(rig), W = 'wood_dark', w = 1.08, h = 1.72, d = 0.3, t = 0.032;
  for (const s of [-1, 1]) b.box({ size: [t, h, d], at: [s * (w / 2 - t / 2), 0, 0], tex: W, faces: 'xXzZ', color: 0xe8dcd0 });
  b.box({ size: [w + 0.02, 0.035, d + 0.02], at: [0, h, 0], tex: W, faces: 'xXYyzZ' });
  b.quad({ size: [w, h], at: [0, h / 2, -d / 2 + 0.01], color: 0x3a2a20, shade: (p) => 0.75 + 0.25 * (p.y / h) });
  b.box({ size: [w, 0.07, d - 0.03], at: [0, 0, 0], tex: W, color: 0xa89888, faces: 'Z' });
  const ys = [0.07, 0.45, 0.8, 1.12, 1.42];
  ys.forEach((y, i) => b.box({ size: [w - t * 2, 0.024, d - 0.02], at: [0, y, 0], tex: W, faces: 'YZy', shade: (p) => (i && Math.abs(p.y - y) < 0.001 ? 0.6 : 1) }));
  // rows of spines, each another slice of the same texture (128 x 48, so 2.67 times as wide as it is high)
  const row = (x0, x1, y, hh, tint, u0, z = 0.07) => {
    b.quad({ size: [x1 - x0, hh], at: [(x0 + x1) / 2, y + hh / 2, z], tex: 'book_spines', uvRect: [u0, 0, u0 + (x1 - x0) / (hh * 2.67), 1], color: tint, shade: () => 1.3 });
    for (const [x, f] of [[x1, 'X'], [x0, 'x']]) b.box({ size: [0.004, hh * 0.7, 0.17], at: [x, y, z - 0.086], faces: f, color: 0x5c4434 });
  };
  const o = 0.024;
  row(-0.5, 0.18, ys[0] + o, 0.32, 0xe8dccc, 0.1);
  row(-0.18, 0.5, ys[1] + o, 0.28, 0xffffff, 0.45);
  row(-0.5, -0.06, ys[2] + o, 0.25, 0xf0d8c0, 0);
  row(0.02, 0.36, ys[3] + o, 0.24, 0xd8dce8, 0.3);
  // leaning books
  const lean = (x, y, a, hh, c) => b.box({ size: [0.035, hh, 0.17], at: [x, y, -0.02], rot: [0, 0, a], color: c });
  lean(0.225, ys[0] + o, 0.16, 0.27, 0x5c7068); lean(0.275, ys[0] + o, 0.22, 0.25, 0x8a4a3c);
  lean(-0.23, ys[1] + o, -0.22, 0.24, 0x6a6488); lean(0.0, ys[2] + o, 0.2, 0.2, 0xb09858); lean(0.42, ys[3] + o, 0.18, 0.2, 0x844840);
  // photo frame lying face down, stack of tapes, a globe that shows no country, a jar of shells
  b.box({ size: [0.19, 0.022, 0.15], at: [0.36, ys[2] + o, 0.02], rot: [0, 0.2, 0], color: 0x8a6c44 }); b.box({ size: [0.03, 0.004, 0.09], at: [0.36, ys[2] + o + 0.022, 0.02], rot: [0, 0.2, 0], color: 0x4a3828 });
  for (let i = 0; i < 4; i++) b.box({ size: [0.19, 0.026, 0.11], at: [-0.38 + rand(i) * 0.02, ys[1] + o + i * 0.026, 0.02], color: [0x2a2826, 0x3c3438, 0x26282c, 0x4a4440][i], per: { Z: { color: [0xc8bca0, 0x2c2c30, 0xb8a888, 0xc0a0a0][i] } } });
  b.lathe([[0.05, 0], [0.012, 0.02], [0.012, 0.045]], { sides: 7, at: [-0.33, ys[3] + o, 0.02], color: 0x7a5c30 });
  b.lathe([[0, 0.035, 0x5c7c84], [0.06, 0.065, 0x6c8c90], [0.082, 0.12, 0x7c9484], [0.06, 0.175, 0x8c9c8c], [0, 0.205]], { sides: 9, at: [-0.33, ys[3] + o, 0.02], rot: [0, 0, 0.3] });
  b.lathe([[0.045, 0], [0.05, 0.09], [0.035, 0.11], [0.035, 0.125], [0, 0.13]], { sides: 7, at: [-0.12, ys[3] + o, 0.03], color: 0xb0a898 });
  // top shelf: albums on their side, a small plush leaning alone
  for (let i = 0; i < 3; i++) b.box({ size: [0.34 - i * 0.02, 0.04, 0.23], at: [-0.28, ys[4] + o + i * 0.04, 0], rot: [0, i * 0.06, 0], color: [0x6c3c34, 0x3c4c44, 0x94805c][i] });
  bear(b, [0.2, ys[4] + o, 0.02]);
  // and on the very top, a clockless space and one box
  b.box({ size: [0.3, 0.06, 0.2], at: [0.3, h + 0.035, 0], rot: [0, 0.1, 0], color: 0x9c8468 });
  return finish(b.done({ ground: 0.2, name: 'bookshelf' }));
}

/** A worn stuffed bear, no face left on it. */
export function bear(b, [x, y, z], color = 0x9a7850) {
  const L = dim(color, 1.15);
  b.lathe([[0, 0.0], [0.05, 0.02], [0.055, 0.06], [0.03, 0.105], [0, 0.11]], { sides: 7, at: [x, y, z], color });
  b.lathe([[0, 0], [0.04, 0.018], [0.045, 0.045], [0.025, 0.075], [0, 0.082]], { sides: 7, at: [x + 0.004, y + 0.095, z + 0.006], rot: [0.12, 0, 0.22], color: L });
  for (const s of [-1, 1]) {
    b.lathe([[0, 0], [0.018, 0.012], [0, 0.026]], { sides: 5, at: [x + s * 0.034 - 0.014, y + 0.152 + s * 0.008, z], color });
    b.tube([[x + s * 0.03, y + 0.02, z + 0.02], [x + s * 0.052, y + 0.016, z + 0.09]], 0.02, { sides: 5, color: dim(color, 0.9) });
    b.tube([[x + s * 0.04, y + 0.085, z + 0.01], [x + s * 0.07, y + 0.035, z + 0.045]], 0.015, { sides: 4, color });
  }
}

export function side_table(rig) {
  const b = new Shaper(rig), W = 'wood_dark';
  b.extrude(rounded(0.5, 0.5, 0.045), 0.028, { at: [0, 0.536, 0], rot: [-PI / 2, 0, 0], tex: W, caps: 'fb', side: { color: 0xc8b8a8 } });
  b.box({ size: [0.43, 0.11, 0.43], at: [0, 0.412, 0], tex: W, color: 0xd4c4b4, faces: 'xXzZy' });
  b.box({ size: [0.36, 0.08, 0.012], at: [0, 0.427, 0.218], tex: W, color: 0xffffff, faces: 'xXYZy' });
  b.lathe([[0.008, 0], [0.018, 0.018], [0, 0.026]], { sides: 6, at: [0, 0.467, 0.222], rot: [PI / 2, 0, 0], color: 0xb89858 });
  b.box({ size: [0.39, 0.018, 0.39], at: [0, 0.14, 0], tex: W, color: 0xb8a898, faces: 'xXYzZy' });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box({ size: [0.042, 0.42, 0.042], at: [x * 0.2, 0, z * 0.2], tex: W, color: 0xc0b0a0, faces: 'xXzZ' });
  b.box({ size: [0.22, 0.045, 0.27], at: [0.04, 0.158, 0.02], rot: [0, 0.14, 0], color: 0xa8984c, per: { Z: { color: 0xa09880 }, X: { color: 0xa09880 } } }); // phone directory
  return finish(b.done({ ground: 0.15, name: 'side_table' }));
}

// ---- answering machine --------------------------------------------------------------------------------------------
export function answering_machine(rig, { blink = true } = {}) {
  const b = new Shaper(rig), P = 'plastic_beige', T = (x, z, y = 0) => 0.052 + (0.1 - z) * 0.17 + y; // top slopes toward you
  const w = 0.24, x0 = -w / 2, zf = 0.1, zb = -0.1;
  // wedge body
  b.surf(2, 2, (u, v) => [lerp(x0, -x0, u), T(0, lerp(zf, zb, v)), lerp(zf, zb, v)], { w, h: 0.2, tex: P, color: 0xe8dcc8 });
  b.face([[x0, 0, zf + 0.008], [-x0, 0, zf + 0.008], [-x0, T(0, zf), zf], [x0, T(0, zf), zf]], { w, h: 0.05, tex: P, color: 0xd8ccb8 });
  b.face([[-x0, 0, zb], [x0, 0, zb], [x0, T(0, zb), zb], [-x0, T(0, zb), zb]], { w, h: 0.08, tex: P, color: 0xb8ac98 });
  b.face([[-x0, 0, zf + 0.008], [-x0, 0, zb], [-x0, T(0, zb), zb], [-x0, T(0, zf), zf]], { w: 0.2, h: 0.06, tex: P, color: 0xc4b8a4 });
  b.face([[x0, 0, zb], [x0, 0, zf + 0.008], [x0, T(0, zf), zf], [x0, T(0, zb), zb]], { w: 0.2, h: 0.06, tex: P, color: 0xc4b8a4 });
  const tilt = Math.atan(0.17), on = (x, z, ww, hh, color, y = 0.0025) => b.quad({ size: [ww, hh], at: [x, T(x, z, y), z], rot: [-PI / 2 + tilt, 0, 0], color });
  // handset in its cradle on the left: two fat ends and a waist, the most phone-like shape there is
  const hx = -0.072, H = 0xe4d8c0;
  b.quad({ size: [0.075, 0.19], at: [hx, T(0, 0, 0.002), 0], rot: [-PI / 2 + tilt, 0, 0], color: 0x6a6052 });
  for (const s of [-1, 1]) b.extrude(rounded(0.066, 0.056, 0.016), 0.055, { at: [hx, T(0, s * 0.07, 0.033), s * 0.07], rot: [tilt, 0, 0], tex: P, color: H, caps: 'fb', front: s > 0 ? 0.8 : 1, back: s > 0 ? 1 : 0.8 });
  b.tube([[hx, T(0, 0.07, 0.044), 0.07], [hx, T(0, 0.03, 0.062), 0.03], [hx, T(0, -0.03, 0.062), -0.03], [hx, T(0, -0.07, 0.044), -0.07]], 0.024, { sides: 6, tex: P, color: H });
  // keypad, message button, tape window, speaker
  on(0.05, 0.045, 0.1, 0.088, 0xa89a84, 0.0015);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) on(0.02 + c * 0.03, 0.076 - r * 0.021, 0.021, 0.013, r === 0 && c !== 1 ? 0x8a8478 : 0x3c3834, 0.004);
  on(0.045, -0.045, 0.088, 0.05, 0x2a2420); for (const s of [-1, 1]) on(0.045 + s * 0.02, -0.045, 0.02, 0.02, 0xc8bca8, 0.004); // cassette
  on(0.05, -0.084, 0.1, 0.007, 0x7a7062);
  // curly cord from the handset round to the back, and the line running off to the wall
  const coil = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * PI, r = 0.011, k = i * 2.1; coil.push([hx - 0.028 - Math.sin(a) * 0.018 + Math.cos(k) * r * 0.6, 0.012 + Math.max(0, Math.sin(k)) * r * 1.4 + (t < 0.12 ? (0.12 - t) * 0.35 : 0), lerp(0.11, -0.08, t)]); }
  b.tube(coil, 0.0045, { sides: 3, color: 0xcabda4, caps: false });
  b.tube([[0.05, 0.02, -0.1], [0.055, 0.006, -0.13], [0.02, 0.006, -0.17], [0.04, 0.006, -0.2]], 0.004, { sides: 3, color: 0xb8ac96 });
  const g = b.done({ ground: 0.03, name: 'answering_machine' });
  // light: a red bead with a halo big enough to survive 240 lines
  const l = new Shaper(rig), lx = 0.106, lz = -0.045;
  l.lathe([[0.012, 0], [0.01, 0.007], [0, 0.01]], { sides: 6, at: [lx, T(0, lz, 0), lz], rot: [tilt, 0, 0], color: 0xff3a20, emissive: 1 });
  const led = l.build(); g.add(led);
  const h = new Shaper(rig);
  h.poly(Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU; return [Math.cos(a) * 0.026, Math.sin(a) * 0.026, 0]; }), { color: 0xff3018, emissive: 1, opacity: 0.38, matrix: Shaper.matrix([lx, T(0, lz, 0.012), lz + 0.004], [-PI / 2 + tilt + 0.5, 0, 0]) });
  const halo = h.build(); g.add(halo);
  const u = led.children[0].material.uniforms;
  const st = { active: !!blink, t: 0 };
  const show = (lit) => { u.uColor.value.setScalar(lit ? 1 : 0.28); halo.visible = lit; g.userData.glow = lit ? 1 : 0; };
  show(st.active);
  return finish(g, {
    states: { blink: (v) => { if (!!v === st.active) return; st.active = !!v; st.t = 0; show(st.active); } },
    parts: { light: led },
    update(dt) { if (!st.active) return; st.t = (st.t + dt) % 1.9; show(st.t < 0.24 || (st.t > 0.46 && st.t < 0.7)); }, // two short, then a wait: two messages
  });
}

export function plant(rig) {
  const b = new Shaper(rig);
  b.lathe([[0.115, 0], [0.15, 0.22], [0.165, 0.22], [0.165, 0.27]], { sides: 9, color: 0xa8623e });
  b.lathe([[0.165, 0.27], [0.145, 0.27]], { sides: 9, color: 0xb87450 });
  b.lathe([[0, 0.235], [0.147, 0.24], [0.147, 0.27]], { sides: 9, inside: true, color: 0x32241a });
  b.lathe([[0.17, 0.0], [0.19, 0.028], [0.17, 0.02, 0x74422a], [0, 0.018, 0x5c3420]], { sides: 9, color: 0x9c5c3a }); // saucer
  const stalk = (pts) => { b.tube(pts, (t) => lerp(0.013, 0.006, t), { sides: 4, color: 0x5c6a3c, caps: false }); return pts; };
  const stems = [stalk([[0.02, 0.24, 0], [0.05, 0.6, -0.02], [0.02, 0.95, -0.03], [0.05, 1.34, 0.0]]), stalk([[-0.05, 0.24, 0.03], [-0.1, 0.5, 0.05], [-0.11, 0.82, 0.05]]), stalk([[0.0, 0.24, -0.05], [0.03, 0.42, -0.08], [0.08, 0.62, -0.11]])];
  // leaves arch out of the stem and hang: a0 is the angle they leave at, a1 how far they have bent down by the tip
  const leaf = (at, yaw, L, w, a0, a1, tint) => {
    const s = Math.sin(yaw), c = Math.cos(yaw), n = 3, path = [[0, 0]];
    for (let i = 0; i < n; i++) { const a = lerp(a0, a1, (i + 0.5) / n); path.push([path[i][0] + (Math.cos(a) * L) / n, path[i][1] + (Math.sin(a) * L) / n]); }
    b.surf(1, n, (u, v) => { const k = Math.min(n - 1, Math.floor(v * n)), t = v * n - k, f = lerp(path[k][0], path[k + 1][0], t), y = lerp(path[k][1], path[k + 1][1], t), x = (u - 0.5) * w; return [at[0] + s * f + c * x, at[1] + y, at[2] + c * f - s * x]; }, { tex: 'plant_leaf', uv: 'fit', alphaTest: 0.5, doubleSide: true, color: tint });
    return path[n][0];
  };
  const at = (pts, t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i; return pts[i].map((p, j) => lerp(p, pts[i + 1][j], k)); };
  let n = 0;
  for (const [si, count, L0] of [[0, 12, 0.32], [1, 7, 0.28], [2, 6, 0.27]]) for (let i = 0; i < count; i++, n++) {
    const t = lerp(0.3, 1, i / (count - 1)), p = at(stems[si], t);
    const yaw = n * 2.4, L = L0 * (0.85 + rand(n) * 0.3), room = (q, d) => (d > 0 ? 0.19 - q : 0.19 + q) / Math.max(0.01, Math.abs(d)), reach = Math.min(room(p[0], Math.sin(yaw)), room(p[2], Math.cos(yaw))) - 0.03; // stay clear of the walls
    const up = lerp(0.2, 1.0, rand(n + 8)) * lerp(0.6, 1, t), down = -clamp(lerp(1.5, 0.7, t) + (reach < L * 0.7 ? 0.5 : 0), 0, 1.5), flat = L * 0.72;
    leaf(p, yaw, flat > reach ? Math.max(0.11, (reach / 0.72)) : L, L * 0.6, up, down, n === 4 || n === 14 ? 0xffc868 : dim(0xffffff, 0.86 + rand(n + 1) * 0.14));
  }
  leaf([0.11, 0.034, 0.1], 0.5, 0.13, 0.09, 0.1, -0.3, 0xc89048); // one has fallen
  return finish(b.done({ ground: 0.12, name: 'plant' }));
}

export function carpet_dents(rig) {
  // Local frame faces west like the furniture did: couch behind (-z), table in the middle, TV in front (+z).
  const b = new Shaper(rig);
  b.quad({ size: [4.2, 4.2], rot: [-PI / 2, 0, 0], seg: [6, 6], tex: 'carpet_dents', alphaTest: 0.5 }); // painted to scale, 4.2 m across
  return finish(b.done({ name: 'carpet_dents' }));
}
