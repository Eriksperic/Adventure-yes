// Things screwed to walls and ceilings, and everything that hums: fans, lamps, clocks, photos.
import * as THREE from 'three';
import { Shaper, Spinner, finish, rounded, glow, lerp, smooth, clamp, rand, dim, PI, TAU } from './shapes.js';

// ---- lights -------------------------------------------------------------------------------------------------------
/** Eased on/off level shared by every lamp. flicker(st) may set st.want from st.since, to shape the first moments after switching on. */
export function lamp(g, mats, { on, warm = 0.12, cool = 0.25, off = 0.5, bright = 1, flicker = null }) {
  const st = { lit: !!on, level: on ? 1 : 0, shown: 0, want: 0.5, since: 9.5 }; // numbers stay in here: returning them from functions would allocate
  const show = () => { const k = st.shown = st.level; for (const m of mats) glow(m, k * (m.userData.max ?? 1), lerp(m.userData.off ?? off, bright, k)); g.userData.glow = k; };
  show();
  return {
    set: (v) => { if (!!v === st.lit) return; st.lit = !!v; st.since = 0; },
    update(dt) {
      st.since += dt;
      st.want = st.lit ? 1 : 0; if (flicker && st.lit) flicker(st);
      const target = st.want;
      if (st.level === target && st.since > 2 && !flicker) return;
      st.level += (target - st.level) * (1 - Math.exp(-dt / (target > st.level ? warm : cool))); if (Math.abs(target - st.level) < 0.004) st.level = target;
      if (st.level !== target && Math.abs(st.level - st.shown) < 0.008) return; // too small a change to see: not worth touching the material
      show();
    },
  };
}

export function table_lamp(rig, { on = false } = {}) {
  const b = new Shaper(rig);
  b.lathe([[0.075, 0], [0.078, 0.014], [0.05, 0.024]], { sides: 9, color: 0x8a6a3c });
  b.lathe([[0.05, 0.022, 0x5e7a74], [0.085, 0.075, 0x74928a], [0.08, 0.125, 0x86a098], [0.036, 0.185, 0x6e8c84], [0.026, 0.2]], { sides: 9 }); // glazed belly
  b.lathe([[0.026, 0.2], [0.03, 0.208], [0.01, 0.218], [0.01, 0.27]], { sides: 6, color: 0xa88448 });
  b.tube([[0.045, 0.232, 0.02], [0.05, 0.2, 0.024], [0.046, 0.168, 0.026]], 0.004, { sides: 3, color: 0xc0a060 }); // pull chain
  const g = b.done({ ground: 0.03, name: 'table_lamp' });
  const s = new Shaper(rig), y0 = 0.235, y1 = 0.43, r0 = 0.148, r1 = 0.088, warm = 0xffdc9c;
  s.lathe([[r0, y0, 0xe8b468], [lerp(r0, r1, 0.45), lerp(y0, y1, 0.45), warm], [r1, y1, 0xf0c484]], { sides: 10, emissive: 1 });
  s.lathe([[r0 - 0.004, y0, 0xfff0c8], [r1 - 0.004, y1, 0xffe0a0]], { sides: 10, inside: true, emissive: 1 });
  s.lathe([[0.02, 0.255], [0.034, 0.3], [0, 0.34]], { sides: 6, color: 0xfffbe8, emissive: 1 });
  const shade = s.build().children[0]; shade.userData.off = 0.62; g.add(shade);
  for (const y of [y0 + 0.004, y1 - 0.004]) { const t = new Shaper(rig); const r = lerp(r0, r1, (y - y0) / (y1 - y0)) + 0.002; t.lathe([[r, y - 0.006], [r, y + 0.006]], { sides: 10, color: 0xa8804c }); const m = t.build().children[0]; g.add(m); }
  const l = lamp(g, [shade], { on });
  return finish(g, { states: { on: l.set }, update: l.update, parts: { shade } });
}

export function ceiling_light(rig, { on = false } = {}) {
  const b = new Shaper(rig);
  b.lathe([[0.15, -0.035], [0.175, -0.03], [0.175, 0]], { sides: 12, color: 0xb0935a });
  b.lathe([[0, -0.142], [0.02, -0.135], [0.012, -0.12]], { sides: 6, color: 0xb0935a });
  const g = b.done({ name: 'ceiling_light' }), s = new Shaper(rig);
  s.lathe([[0, -0.128, 0xfff4d8], [0.07, -0.117, 0xffeecb], [0.13, -0.08, 0xffe0ae], [0.155, -0.03, 0xf0c890]], { sides: 12, emissive: 1 });
  // what is left of a few summers of moths
  for (const [x, z, r] of [[0.03, 0.02, 0.008], [-0.045, 0.03, 0.006], [0.01, -0.05, 0.007], [-0.02, -0.02, 0.005]]) s.quad({ size: [r * 2, r * 1.4], at: [x, -0.127 + Math.hypot(x, z) * 0.12, z], rot: [PI / 2, 0, x * 40], color: 0xa88858, emissive: 1 });
  const dome = s.build().children[0]; dome.userData.off = 0.6; g.add(dome);
  const l = lamp(g, [dome], { on });
  return finish(g, { states: { on: l.set }, update: l.update, parts: { dome } });
}

export function fluorescent_light(rig, { on = false } = {}) {
  const b = new Shaper(rig), L = 1.22;
  b.box({ size: [L, 0.03, 0.27], at: [0, -0.03, 0], faces: 'xXzZy', color: 0xd8d4c8 });
  for (const s of [-1, 1]) b.extrude(rounded(0.25, 0.075, 0.03), 0.035, { at: [s * (L / 2 - 0.018), -0.066, 0], rot: [0, PI / 2, 0], caps: 'fb', color: 0xe4e0d4 });
  const g = b.done({ name: 'fluorescent_light' }), s = new Shaper(rig);
  const arc = (u, v) => { const a = v * PI; return [(u - 0.5) * (L - 0.07) * 1, -0.03 - Math.sin(a) ** 0.6 * 0.066, Math.cos(a) * -0.115]; };
  s.surf(6, 5, arc, { emissive: 1, color: (u, v) => { const tube = Math.max(Math.exp(-(((v - 0.33) / 0.1) ** 2)), Math.exp(-(((v - 0.67) / 0.1) ** 2))), end = Math.min(1, Math.min(u, 1 - u) * 7 + 0.62); const c = new THREE.Color(0xd4e0cc).lerp(new THREE.Color(0xffffff), tube).multiplyScalar(end); return c.getHex(); } });
  const tube = s.build().children[0]; tube.userData.off = 0.55; g.add(tube);
  // starts the way they do: a blink, a think, then on; afterwards only a barely visible unevenness
  const l = lamp(g, [tube], { on, warm: 0.02, cool: 0.08, flicker: (st) => { const t = st.since; st.want = t < 0.09 ? 0.7 : t < 0.42 ? 0.12 : t < 0.5 ? 0.8 : t < 0.86 ? 0.25 : 0.965 + 0.035 * Math.sin(t * 9.1) * Math.sin(t * 2.3); } });
  return finish(g, { states: { on: l.set }, update: l.update, parts: { tube } });
}

export function light_switch(rig, { on = false } = {}) {
  const b = new Shaper(rig);
  b.extrude(rounded(0.092, 0.142, 0.012), 0.009, { at: [0, 0, 0.0045], front: 0.9, color: 0xe6dcc4, cap: { color: 0xf2e8d0 } });
  b.quad({ size: [0.022, 0.044], at: [0, 0, 0.0095], color: 0x8c8068 });
  for (const y of [-1, 1]) b.quad({ size: [0.011, 0.011], at: [0, y * 0.05, 0.0098], rot: [0, 0, 0.5 + y], color: 0x9c9078 });
  const g = b.done({ name: 'light_switch' }), l = new Shaper(rig);
  l.box({ size: [0.017, 0.032, 0.02], at: [0, 0, 0], rot: [PI / 2, 0, 0], taper: 0.8, color: 0xfff6e0, faces: 'xXYzZ' });
  const lever = l.done(); lever.position.z = 0.005; g.add(lever);
  const st = { state: !!on, a: on ? -0.55 : 0.55 };
  lever.rotation.x = st.a;
  return finish(g, {
    states: { on: (v) => { st.state = !!v; } },
    update(dt) { const to = st.state ? -0.55 : 0.55; if (st.a === to) return; st.a += (to - st.a) * (1 - Math.exp(-dt / 0.03)); if (Math.abs(to - st.a) < 0.01) st.a = to; lever.rotation.x = st.a; },
    parts: { lever },
  });
}

// ---- fans ---------------------------------------------------------------------------------------------------------
export function ceiling_fan(rig, { on = false } = {}) {
  const b = new Shaper(rig), brass = 0xa88850, body = 0x5a4432;
  b.lathe([[0.035, -0.075], [0.075, -0.03], [0.08, 0]], { sides: 9, color: brass });
  b.cylinder({ r: 0.014, h: 0.16, sides: 5, at: [0, -0.22, 0], caps: '', color: brass });
  const g = b.done({ name: 'ceiling_fan' });
  const hub = new THREE.Group(), n = 5; // everything below the rod hangs from here and can sway
  hub.position.y = -0.2; g.add(hub);
  const m = new Shaper(rig);
  m.lathe([[0.06, -0.15], [0.125, -0.13, brass], [0.135, -0.115], [0.135, -0.05], [0.09, -0.012], [0.03, 0]], { sides: 11, color: body });
  m.lathe([[0.0, -0.255, 0xe0d4bc], [0.05, -0.247, 0xe4d8c0], [0.088, -0.215, 0xece0c8], [0.094, -0.18, 0xd8ccb4], [0.07, -0.16, brass], [0.07, -0.145, brass]], { sides: 10 }); // glass bowl, its bulb long gone
  m.tube([[0.06, -0.165, 0.05], [0.066, -0.25, 0.055], [0.064, -0.36, 0.054]], 0.003, { sides: 3, color: 0xc8b078 });
  m.lathe([[0, -0.385], [0.009, -0.375], [0, -0.355]], { sides: 5, at: [0.064, 0, 0.054], color: 0x6c4c30 });
  hub.add(m.done());
  const r = new Shaper(rig);
  for (let i = 0; i < n; i++) {
    const rot = new THREE.Matrix4().makeRotationY((i / n) * TAU), pitch = 0.21;
    r.box({ size: [0.045, 0.01, 0.14], at: [0, -0.112, 0.17], matrix: rot, color: brass, faces: 'xXYyZ' });
    // blade: narrow at the root, round at the tip, one of them a shade paler where it was replaced
    const L0 = 0.2, L1 = 0.66, prof = (t) => lerp(0.052, 0.078, Math.min(1, t * 2)) * (t > 0.9 ? 0.72 : 1);
    const pt = (u, v, dy) => { const w = prof(v) * (u * 2 - 1); return [w, -0.103 + dy - Math.sin(pitch) * w - v * v * 0.012, lerp(L0, L1, v)]; };
    const wood = { tex: 'wood_dark', color: i === 3 ? 0xffe8cc : 0xe8d8c8 };
    for (const [v0, v1] of [[0, 0.5], [0.5, 0.9], [0.9, 1]]) {
      r.face([pt(0, v1, 0), pt(1, v1, 0), pt(1, v0, 0), pt(0, v0, 0)], { w: 0.14, h: 0.25, matrix: rot, ...wood });
      r.face([pt(1, v1, -0.008), pt(0, v1, -0.008), pt(0, v0, -0.008), pt(1, v0, -0.008)], { w: 0.14, h: 0.25, matrix: rot, ...wood, color: dim(wood.color, 1.45) });
      for (const s of [0, 1]) { const q = [pt(s, v0, -0.008), pt(s, v1, -0.008), pt(s, v1, 0), pt(s, v0, 0)]; r.face(s ? q.reverse() : q, { w: 0.2, h: 0.01, matrix: rot, ...wood }); }
    }
    r.face([pt(0, 1, -0.008), pt(1, 1, -0.008), pt(1, 1, 0), pt(0, 1, 0)], { w: 0.14, h: 0.01, matrix: rot, ...wood });
  }
  const blades = r.done(); hub.add(blades);
  const spin = new Spinner(5.2, 2.2, 4.5); spin.set(on, true); // 5 rad/s and five blades: never strobes, even at 15 fps
  return finish(g, {
    states: { on: (v) => spin.set(v) },
    parts: { blades, hub },
    update(dt, t) { blades.rotation.y = -spin.update(dt); const k = spin.level; hub.rotation.x = Math.sin(t * 2.6) * 0.012 * k; hub.rotation.z = Math.cos(t * 2.6) * 0.016 * k; },
  });
}

export function stand_fan(rig, { on = false } = {}) {
  const b = new Shaper(rig), P = 0xd9d2bf, D = 0x7c98a0;
  b.lathe([[0.2, 0], [0.2, 0.018], [0.16, 0.034], [0.05, 0.052], [0.03, 0.075]], { sides: 12, color: P });
  b.cylinder({ r: 0.019, h: 0.42, sides: 6, at: [0, 0.06, 0], caps: '', color: 0xb8b4a8 });
  b.lathe([[0.026, 0.45], [0.03, 0.5], [0.02, 0.52]], { sides: 7, color: D });
  b.cylinder({ r: 0.013, h: 0.38, sides: 5, at: [0, 0.5, 0], caps: '', color: 0xc8c4b8 });
  b.box({ size: [0.06, 0.09, 0.035], at: [0, 0.74, 0.012], color: P });
  for (let i = 0; i < 4; i++) b.quad({ size: [0.01, 0.022], at: [-0.0195 + i * 0.013, 0.8, 0.0305], color: i === 1 ? 0x4c5c60 : 0x9cb0b4 }); // speed buttons, one pressed
  b.tube([[0, 0.03, -0.17], [0.03, 0.008, -0.2], [0.08, 0.006, -0.19]], 0.005, { sides: 3, color: 0xa8a290 });
  const g = b.done({ ground: 0.06, name: 'stand_fan' });
  const head = new THREE.Group(); head.position.set(0, 0.9, 0); g.add(head);
  const R = 0.2, y = 0.1, m = new Shaper(rig);
  m.lathe([[0, -0.115], [0.045, -0.1], [0.06, -0.05], [0.056, 0.02], [0.035, 0.03]], { sides: 8, rot: [PI / 2, 0, 0], at: [0, y, 0], color: D });
  m.cylinder({ r: 0.026, h: 0.07, sides: 6, at: [0, -0.02, -0.02], caps: '', color: D });
  m.lathe([[0, -0.012], [0.011, 0], [0.007, 0.03], [0.012, 0.04], [0, 0.044]], { sides: 5, at: [0, y + 0.055, -0.06], color: 0xe8e0cc });
  // cage: rim band, front and back wires bulging away from the blades
  m.lathe([[R, 0.052], [R + 0.006, 0.062], [R, 0.072]], { sides: 14, rot: [PI / 2, 0, 0], at: [0, y, 0], color: P }); m.lathe([[R - 0.004, 0.052], [R - 0.004, 0.072]], { sides: 14, rot: [PI / 2, 0, 0], at: [0, y, 0], color: dim(P, 0.6), inside: true });
  const wires = 16;
  for (let i = 0; i < wires; i++) for (const [z0, z1, zc, c] of [[0.066, 0.112, 0.122, 0xeae4d4], [0.058, 0.02, 0.0, 0x8c887c]]) {
    const a = (i / wires) * TAU + (zc ? 0 : 0.2), w = 0.0024, ca = Math.cos(a), sa = Math.sin(a), at = (r, z, s) => [ca * r - sa * s * w, y + sa * r + ca * s * w, z];
    if (!zc && i % 2) continue;
    for (const [r0, za, r1, zb] of [[R, z0, R * 0.62, z1], [R * 0.62, z1, 0.03, zc]]) m.face([at(r0, za, 1), at(r0, za, -1), at(r1, zb, -1), at(r1, zb, 1)], { w: 0.004, h: 0.1, color: c, doubleSide: true });
  }
  for (const [r, z] of [[R * 0.62, 0.1125]]) for (let i = 0; i < 14; i++) { const p = (k, rr) => { const a = (k / 14) * TAU; return [Math.cos(a) * rr, y + Math.sin(a) * rr, z]; }; m.face([p(i, r - 0.003), p(i, r + 0.003), p(i + 1, r + 0.003), p(i + 1, r - 0.003)], { w: 0.01, h: 0.05, color: 0xeae4d4, doubleSide: true }); }
  m.lathe([[0.036, 0.118], [0.034, 0.126], [0, 0.13, 0xb06850]], { sides: 8, rot: [PI / 2, 0, 0], at: [0, y, 0], color: P }); // badge with no name on it
  head.add(m.done());
  const r = new Shaper(rig), n = 3;
  for (let i = 0; i < n; i++) {
    const rot = new THREE.Matrix4().makeRotationZ((i / n) * TAU);
    r.surf(3, 2, (u, v) => { const rr = lerp(0.025, 0.178, v), s = (u - 0.5) * lerp(0.55, 1.25, v), sweep = v * 0.35; const a = s + sweep; return [Math.sin(a) * rr, Math.cos(a) * rr, (u - 0.5) * 0.045]; }, { matrix: rot, color: 0x5c8894, doubleSide: true, shade: (p, u) => lerp(0.68, 1.1, u) });
  }
  r.lathe([[0.03, -0.02], [0.028, 0.012], [0, 0.02]], { sides: 7, rot: [PI / 2, 0, 0], color: 0x486c74 });
  const blades = r.done(); blades.position.set(0, y, 0.07); head.add(blades);
  // at speed the blades dissolve into this: a faint disc with soft, slowly drifting sectors
  const f = new Shaper(rig);
  f.surf(18, 1, (u, v) => { const a = u * TAU, rr = lerp(0.03, 0.18, v); return [Math.cos(a) * rr, Math.sin(a) * rr, 0]; }, { opacity: 0.5, doubleSide: true, color: (u) => dim(0x8cb0b8, 0.82 + 0.3 * Math.sin(u * TAU * 3)) });
  const blur = f.build(); blur.position.set(0, y, 0.082); head.add(blur);
  for (const o of blur.children) o.renderOrder = 1;
  const bu = blur.children[0].material.uniforms.uOpacity;
  const spin = new Spinner(13, 0.9, 2.2); spin.set(on, true);
  const st = { sweep: 0 };
  const pose = () => { const k = spin.level; bu.value = 0.42 * smooth(0.25, 1, k); blur.visible = k > 0.25; head.rotation.y = Math.sin(st.sweep) * 0.62; };
  pose();
  return finish(g, {
    states: { on: (v) => spin.set(v) },
    parts: { head, blades },
    update(dt, t) { blades.rotation.z = -spin.update(dt); blur.rotation.z = blur.rotation.z - dt * 1.7; if (spin.on || spin.level > 0.4) st.sweep = (st.sweep + dt * 0.55 * spin.level) % TAU; pose(); head.rotation.x = -0.06 + Math.sin(t * 31) * 0.0025 * spin.level; },
  });
}

export function exhaust_fan(rig, { on = false } = {}) {
  const b = new Shaper(rig), S = 0.3, c = 0xddd6c2;
  b.quad({ size: [S - 0.03, S - 0.03], at: [0, -0.004, 0], rot: [PI / 2, 0, 0], color: 0x15130f });
  const g = b.done({ name: 'exhaust_fan' }), r = new Shaper(rig);
  for (let i = 0; i < 4; i++) r.surf(1, 1, (u, v) => { const a = (u - 0.5) * 0.7, rr = lerp(0.015, 0.125, v); return [Math.sin(a) * rr, 0.006 * (u - 0.5), Math.cos(a) * rr]; }, { matrix: new THREE.Matrix4().makeRotationY((i / 4) * TAU), color: 0x6c675c, doubleSide: true });
  r.lathe([[0, -0.006], [0.026, -0.003], [0.026, 0.004]], { sides: 7, color: 0x8c8678 });
  const blades = r.done(); blades.position.y = -0.015; g.add(blades);
  const f = new Shaper(rig); // grille over it: frame and slats, greyed with lint
  for (const s of [-1, 1]) { f.box({ size: [S, 0.034, 0.03], at: [0, -0.036, s * (S / 2 - 0.015)], taper: 1, faces: 'xXzZy', color: c }); f.box({ size: [0.03, 0.034, S - 0.06], at: [s * (S / 2 - 0.015), -0.036, 0], faces: 'xXy', color: c }); }
  for (let i = 0; i < 6; i++) f.box({ size: [S - 0.06, 0.012, 0.012], at: [0, -0.034, -0.1 + i * 0.04], rot: [0.5, 0, 0], faces: 'zZy', color: i === 2 ? 0xa8a08c : 0xc8c0ac });
  g.add(f.done());
  const spin = new Spinner(11, 0.8, 1.8); spin.set(on, true);
  return finish(g, { states: { on: (v) => spin.set(v) }, parts: { blades }, update(dt) { blades.rotation.y = spin.update(dt); } });
}

// ---- walls --------------------------------------------------------------------------------------------------------
export function wall_clock(rig) {
  const b = new Shaper(rig), R = 0.155;
  b.lathe([[R, 0], [R + 0.012, 0.012], [R + 0.008, 0.034], [R - 0.012, 0.04]], { sides: 14, rot: [PI / 2, 0, 0], color: 0x7a5434 });
  b.lathe([[R - 0.012, 0.018], [R - 0.012, 0.04]], { sides: 14, rot: [PI / 2, 0, 0], inside: true, color: 0x4a3220 });
  const n = 14, face = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [Math.sin(a) * -(R - 0.01), Math.cos(a) * (R - 0.01), 0.019]; });
  b.poly(face, { tex: 'clock_face', fit: [0, 0, 0.314, 0.314] });
  const g = b.done({ name: 'wall_clock' }), h = new Shaper(rig), hand = (len, w, z, a, color, tail = 0.02) => h.quad({ size: [w, len + tail], at: [Math.sin(a) * (len - tail) / 2, Math.cos(a) * (len - tail) / 2, z], rot: [0, 0, -a], color });
  hand(0.066, 0.013, 0.024, (3 + 47 / 60) * TAU / 12, 0x221c18); hand(0.1, 0.009, 0.026, 47 * TAU / 60, 0x221c18); // 3:47, like the alarm clock
  g.add(h.done());
  const s = new Shaper(rig); s.quad({ size: [0.005, 0.15], at: [0, 0.045, 0], color: 0xa83428 }); s.lathe([[0.009, -0.002], [0.009, 0.004], [0, 0.005]], { sides: 6, rot: [PI / 2, 0, 0], color: 0xa83428 });
  const second = s.done(); second.position.z = 0.03; g.add(second);
  const rest = -23 * (TAU / 60);
  const st = { next: 0.6, k: 0, clock: 0 };
  second.rotation.z = rest;
  return finish(g, {
    parts: { second },
    update(dt) { // gathers itself for the st.next second, reaches it, falls back
      st.clock += dt; if (st.clock >= st.next) { st.clock = 0; st.k = 1; st.next = 0.92 + rand(second.rotation.z * 1e3) * 0.16; }
      st.k *= Math.exp(-dt / 0.09); second.rotation.z = rest - st.k * 0.1 * Math.cos(st.clock * 38);
    },
  });
}

export function photo(rig, { picture = 'photo_blank' } = {}) {
  const i = Number(picture.at(-1)), id = Number.isNaN(i) ? 7 : i, W = 0.42, H = 0.33, fw = 0.028;
  const g = new THREE.Group(), pivot = new THREE.Group(), b = new Shaper(rig); g.name = 'photo'; g.add(pivot);
  const tone = [0x6c4c34, 0x4e3a2c, 0x7c6040, 0x5c4438, 0x8a7250][id % 5] ?? 0x5c4a3c, d = 0.022, x = W / 2, y = H / 2;
  const bar = (o, inn) => { for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; b.face([[...o[k], d], [...o[n], d], [...inn[n], d - 0.006], [...inn[k], d - 0.006]], { w: 0.3, h: fw, color: k === 2 ? dim(tone, 1.25) : k === 0 ? dim(tone, 0.95) : tone }); } };
  const rect = (a, c) => [[-a, -c], [a, -c], [a, c], [-a, c]];
  bar(rect(x, y), rect(x - fw, y - fw));
  b.box({ size: [W, H, d], at: [0, -y, d / 2], faces: 'xXYy', color: dim(tone, 0.8) });
  // the back: brown card, tape, two clips, a hook; no writing you can read from here
  b.quad({ size: [W, H], at: [0, 0, 0.0005], rot: [0, PI, 0], color: dim(tone, 0.75) });
  b.quad({ size: [W - 0.04, H - 0.04], at: [0, 0, -0.001], rot: [0, PI, 0], color: 0xb09468 });
  b.quad({ size: [0.1, 0.022], at: [-0.06, 0.07, -0.002], rot: [0, PI, 0.12], color: 0xd8c890 });
  for (let k = 0; k < 3; k++) b.quad({ size: [0.13 - k * 0.03, 0.005], at: [0.03 + k * 0.012, -0.03 - k * 0.022, -0.002], rot: [0, PI, 0.03], color: 0x5c5470 });
  b.quad({ size: [0.05, 0.02], at: [0, y - 0.03, -0.002], rot: [0, PI, 0], color: 0x9c9484 });
  b.quad({ size: [W - fw * 2, H - fw * 2], at: [0, 0, d - 0.007], tex: picture });
  pivot.add(b.done());
  const tilt = (rand(id + 2) - 0.5) * 0.06;
  let f = -1;
  const flip = (v) => { v = clamp(+v || 0); if (v === f) return; f = v; pivot.rotation.set(0, v * PI, tilt * (1 - v)); pivot.position.z = Math.sin(v * PI) * (W / 2 + 0.02) + v * (d + 0.002); };
  flip(0);
  return finish(g, { states: { flipped: flip }, parts: { frame: pivot } });
}

export function height_marks(rig) {
  const b = new Shaper(rig);
  b.quad({ size: [0.29, 1.16], at: [0, 0.88, 0.002], seg: [1, 4], tex: 'height_marks', alphaTest: 0.5 });
  return finish(b.done({ name: 'height_marks' }));
}

export function thermostat(rig) {
  const b = new Shaper(rig);
  b.extrude(rounded(0.135, 0.135, 0.02), 0.01, { at: [0, 0, 0.005], front: 0.95, color: 0xd8ccb0 });
  b.lathe([[0.056, 0.01], [0.054, 0.03], [0.044, 0.036]], { sides: 12, rot: [PI / 2, 0, 0], color: 0xb09458 });
  b.lathe([[0.044, 0.036, 0xf0e8d4], [0, 0.038, 0xf0e8d4]], { sides: 12, rot: [PI / 2, 0, 0] });
  for (let i = -3; i <= 3; i++) b.quad({ size: [0.004, 0.012], at: [Math.sin(i * 0.36) * 0.036, Math.cos(i * 0.36) * 0.036, 0.0385], rot: [0, 0, -i * 0.36], color: 0x5c5040 });
  b.quad({ size: [0.006, 0.05], at: [0.008, 0.01, 0.0395], rot: [0, 0, -0.55], color: 0xb84830 });
  // two strips of tape across the dial and onto the case, gone yellow, one end lifting
  for (const [y, r, L, c] of [[-0.006, 0.16, 0.13, 0xfff8dc], [-0.012, -0.32, 0.12, 0xf0e4b4]]) b.surf(5, 1, (u, v) => { const x = (u - 0.5) * L, d = Math.abs(x); return [x, (v - 0.5) * 0.021, d < 0.045 ? 0.042 : 0.042 - (d - 0.045) * 1.2 + (u > 0.99 ? 0.014 : 0)]; }, { at: [0, y, r > 0 ? 0 : 0.0015], rot: [0, 0, r], color: c, shade: (p, u, v) => (v < 0.5 ? 0.7 : 1) });
  return finish(b.done({ name: 'thermostat' }));
}
