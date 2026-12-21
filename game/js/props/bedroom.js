// The bedroom: two of everything, one of each used.
import * as THREE from 'three';
import { Shaper, finish, rounded, glow, clamp, lerp, smooth, rand, dim, PI, TAU } from './shapes.js';
import { bear } from './living.js';

export function bed(rig, { made = true, blanket = 'a' } = {}) {
  const g = new THREE.Group(); g.name = 'bed';
  const b = new Shaper(rig), W = 'wood_light', w = 0.98, L = 1.94, zh = -1.0, zf = 0.99, ym = 0.47, B = `fabric_blanket_${blanket}`;
  // headboard with a rounded top and slats, low footboard, rails
  const board = (z, h, s) => {
    const pts = rounded(w + 0.03, 0.16, 0.06, { top: 0.07, bottom: 0, steps: 2, base: true }).map(([x, y]) => [x, y + h - 0.16]);
    b.extrude(pts, 0.035, { at: [0, 0, z], tex: W, caps: 'fb' });
    for (const x of [-1, 1]) b.box({ size: [0.055, h - 0.03, 0.05], at: [x * (w / 2 + 0.0), 0, z], tex: W, color: 0xf0e0d0, faces: 'xXYzZ' });
    for (let i = -2; i <= 2; i++) b.box({ size: [0.05, h - 0.4, 0.016], at: [i * 0.17, 0.27, z], tex: W, color: 0xdcc8b4, faces: 'zZ' });
  };
  board(zh, 0.92); board(zf, 0.5);
  for (const s of [-1, 1]) b.box({ size: [0.03, 0.13, L], at: [s * (w / 2 - 0.0), 0.2, 0], tex: W, color: 0xd4c0ac, faces: 'xXYy' });
  b.box({ size: [w - 0.03, 0.22, L - 0.02], at: [0, 0.24, 0], tex: 'sheet', color: 0xd8d0c4, faces: 'xXzZ' });
  g.add(b.done({ ground: 0.3 }));
  const puff = (s, { at, rot, pw = 0.62, pd = 0.36, h = 0.13, dent = 0, tint = 0xffffff }) => { const top = (u, v) => { const U = u * 2 - 1, V = v * 2 - 1, e = ((1 - Math.abs(U) ** 5) * (1 - Math.abs(V) ** 4)) ** 0.6; return [U * pw / 2 * (1 - 0.07 * V * V), h * e - dent * Math.exp(-(((U + 0.08) / 0.42) ** 2 + (V / 0.55) ** 2)), -V * pd / 2 * (1 - 0.1 * U * U)]; }; s.surf(7, 5, top, { at, rot, uv: 'fit', tex: 'pillow', color: tint, shade: (p, u, v) => { const k = top(u, v)[1]; return lerp(0.6, 1, smooth(0, h * 0.5, k)) - (dent ? 0.42 * Math.exp(-((((u * 2 - 1) + 0.08) / 0.38) ** 2 + ((v * 2 - 1) / 0.5) ** 2)) : 0); } }); };

  // ---- made: pulled tight, folded back once, the pillow squared up
  const m = new Shaper(rig), hw = w / 2 + 0.012, y = ym + 0.035;
  m.surf(4, 2, (u, v) => { const U = u * 2 - 1; return [U * (w / 2 - 0.015), ym + 0.012 - 0.03 * U ** 8, lerp(-0.42, zh + 0.03, v)]; }, { w, h: 0.5, tex: 'sheet' });
  const drape = (z0, z1, lift, hang, tex, color) => m.surf(8, 5, (u, v) => { const U = u * 2 - 1, s = Math.sign(U), a = Math.abs(U), z = lerp(z1, z0, v); if (a > 0.76) { const t = (a - 0.76) / 0.24; return [s * (hw + 0.012 * t), y + lift - 0.012 - t * hang, z]; } return [(U / 0.76) * hw, y + lift - 0.012 * (a / 0.76) ** 6 + 0.012 * Math.sin(z * 5 + U * 3) * (1 - a), z]; }, { w: w + 0.5, h: z1 - z0, tex, color, shade: (p, u, v) => lerp(1, 0.72, smooth(0.8, 1, Math.abs(u * 2 - 1))) });
  drape(-0.42, zf - 0.03, 0.012, 0.2, B, 0xffffff);
  drape(-0.6, -0.4, 0.03, 0.15, 'sheet', 0xf4f0ea); // fold
  puff(m, { at: [0, y - 0.012, -0.77], rot: [0.1, 0, 0], h: 0.15, pw: 0.7, pd: 0.38 });
  const neat = m.done({ ground: 0.2 }); g.add(neat);

  // ---- unmade: someone got up and did not come back
  const n = new Shaper(rig);
  n.surf(6, 8, (u, v) => { const U = u * 2 - 1, z = lerp(zf - 0.03, zh + 0.03, v), lie = Math.exp(-(((U + 0.1) / 0.45) ** 2)) * smooth(0.05, 0.4, v) * (1 - smooth(0.75, 0.95, v)); return [U * (w / 2 - 0.01), ym + 0.02 - 0.035 * U ** 8 - 0.04 * lie + 0.014 * Math.sin(U * 11 + z * 6) * (1 - lie * 0.6), z]; }, { w, h: L, tex: 'sheet', shade: (p, u, v) => { const U = u * 2 - 1; return 1 - 0.28 * Math.exp(-(((U + 0.1) / 0.4) ** 2)) * smooth(0.05, 0.4, v) * (1 - smooth(0.75, 0.95, v)) + 0.09 * Math.sin(U * 11 + p.z * 6); } });
  // covers thrown toward the foot and off one side: lumpy, turned back on themselves, one corner reaching the floor
  const span = hw * 2, off = (e) => 0.15 + 0.27 * smooth(0.1, 0.7, e); // how far it hangs on the right at e = 0 foot .. 1 edge
  const edge = (x) => lerp(0.5, -0.3, smooth(-hw, hw, x)) + 0.045 * Math.sin(x * 11);
  const lump = (x, z, v) => 0.012 + 0.11 * Math.exp(-(((x - 0.18) / 0.3) ** 2 + ((v - 0.68) / 0.2) ** 2)) + 0.07 * Math.exp(-(((x + 0.25) / 0.16) ** 2 + ((v - 0.55) / 0.25) ** 2)) + 0.022 * Math.sin(x * 9 + z * 13) * smooth(0, 0.35, v);
  const cover = (u, v) => {
    const U = lerp(-0.12, 1.3, u); // under 0 and over 1 it has gone over the side
    const x = clamp(U, 0, 1) * span - hw, z = lerp(zf - 0.035, edge(x), v), top = y + lump(x, z, v);
    if (U < 0) return [-hw - 0.012, top - 0.02 - (-U / 0.12) * 0.15, z];
    if (U > 1) { const t = (U - 1) / 0.3; return [hw + 0.02 + 0.014 * Math.sin(z * 17) * t, top - 0.02 - t * off(v), z - 0.03 * t * v]; }
    return [x, top, z];
  };
  n.surf(12, 8, cover, { w: 1.3, h: 1.1, tex: B, shade: (p, u, v) => { const x = u * 1.42 - 0.12; return (x > 1 ? lerp(0.8, 0.6, (x - 1) / 0.3) : 0.9) + 0.13 * Math.sin(p.x * 9 + p.z * 13 + 0.7) + 0.05 * Math.sin(p.z * 31); } });
  // the turned-back edge: a fat roll showing the pale lining
  n.surf(9, 5, (u, v) => { const e = cover(lerp(0.085, 0.8, u), 1), a = lerp(-0.5, 1.15, v) * PI, r = 0.055 + 0.018 * Math.sin(u * 9 + 1), f = v > 0.85 ? 0.05 : 0; return [e[0], e[1] - 0.005 + r + Math.sin(a) * r * (a < 0 ? 1.2 : 1), e[2] + 0.035 - Math.cos(a) * r * 1.35 + f]; }, { w: 1, h: 0.25, tex: 'sheet', color: blanket === 'a' ? 0xd4dce4 : 0xf0d8c8, shade: (p, u, v) => lerp(0.62, 1.05, smooth(0, 0.5, v)) * (0.95 + 0.07 * Math.sin(u * 23)) });
  puff(n, { at: [-0.05, y - 0.012, -0.76], rot: [0.08, 0.16, 0.0], h: 0.15, pw: 0.66, pd: 0.38, dent: 0.1 });
  const messy = n.done({ ground: 0.2 }); g.add(messy);
  const set = (v) => { neat.visible = !!v; messy.visible = !v; };
  set(made);
  return finish(g, { states: { made: set }, parts: { neat, messy } });
}

export function nightstand(rig) {
  const b = new Shaper(rig), W = 'wood_light';
  b.extrude(rounded(0.5, 0.42, 0.03), 0.026, { at: [0, 0.507, 0], rot: [-PI / 2, 0, 0], tex: W, caps: 'fb' });
  for (const s of [-1, 1]) b.box({ size: [0.025, 0.4, 0.37], at: [s * 0.215, 0.095, 0], tex: W, color: 0xdcccb8, faces: 'xXzZ' });
  b.quad({ size: [0.42, 0.4], at: [0, 0.295, -0.17], color: 0x4a3828 }); b.box({ size: [0.41, 0.02, 0.36], at: [0, 0.095, 0], tex: W, color: 0xd0bca4, faces: 'YZy' });
  b.box({ size: [0.41, 0.02, 0.35], at: [0, 0.34, 0], tex: W, color: 0xb8a48c, faces: 'Zy' });
  b.quad({ size: [0.41, 0.16], at: [0, 0.425, 0.182], color: 0x3c2618 }); b.box({ size: [0.385, 0.118, 0.02], at: [0, 0.366, 0.185], tex: W, faces: 'xXYyZ' }); b.lathe([[0.008, 0], [0.019, 0.018], [0, 0.026]], { sides: 6, at: [0.012, 0.425, 0.192], rot: [PI / 2, 0, 0], color: 0xe8dcc4 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cylinder({ r: 0.014, rTop: 0.022, h: 0.1, sides: 5, at: [x * 0.2, 0, z * 0.155], rot: [z * -0.08, 0, x * 0.08], caps: '', tex: W, color: 0xc0ac94 });
  // a stack of thin books, the top one open and face down
  for (let i = 0; i < 3; i++) b.box({ size: [0.2 - i * 0.015, 0.014, 0.26 - i * 0.02], at: [-0.03, 0.115 + i * 0.014, 0.02], rot: [0, 0.1 - i * 0.12, 0], color: [0x8c4c40, 0x486878, 0xc8a050][i] });
  for (const s of [-1, 1]) b.box({ size: [0.095, 0.01, 0.17], at: [-0.03 + s * 0.046, 0.158, 0.03], rot: [0, 0, s * -0.16], color: 0x58785c });
  return finish(b.done({ ground: 0.18, name: 'nightstand' }));
}

export function alarm_clock(rig) {
  const b = new Shaper(rig), w = 0.2, h = 0.1, d = 0.11, prof = [[-d / 2, 0], [d / 2, 0], [d / 2 - 0.016, h], [-d / 2 + 0.012, h - 0.008]]; // side profile, front leaning back
  b.extrude(prof.map(([z, y]) => [-z, y]).reverse(), w, { rot: [0, -PI / 2, 0], tex: 'wood_dark', caps: 'fb', cap: { color: 0xe0d0c0 } });
  const lean = Math.atan(0.016 / h);
  b.quad({ size: [w - 0.012, h - 0.012], at: [0, h / 2, d / 2 - 0.007], rot: [-lean, 0, 0], color: 0x1c1614 });
  b.box({ size: [0.09, 0.007, 0.028], at: [-0.02, h - 0.004, 0.012], color: 0xc0b8a8 }); for (const x of [0.05, 0.072]) b.box({ size: [0.014, 0.006, 0.014], at: [x, h - 0.004, 0.012], color: 0x8a8478 });
  b.tube([[0.03, 0.02, -d / 2 + 0.005], [0.04, 0.005, -d / 2 - 0.03], [0.02, 0.005, -d / 2 - 0.045]], 0.004, { sides: 3, color: 0x3c3834 });
  const g = b.done({ ground: 0.02, name: 'alarm_clock' }), face = new THREE.Group();
  face.position.set(0, h / 2, d / 2 - 0.005); face.rotation.x = -lean; g.add(face);
  const s = new Shaper(rig); s.quad({ size: [w - 0.022, h - 0.022], at: [0, 0, 0], tex: 'alarm_clock', emissive: 1 }); face.add(s.build());
  const c = new Shaper(rig); c.quad({ size: [0.0125, 0.032], at: [-0.0095, 0, 0.0012], color: 0x3a100c, emissive: 1 }); // covers the painted colon every other second
  const lid = c.build(); face.add(lid); lid.visible = false;
  const st = { k: 0 };
  return finish(g, { parts: { face }, update(dt) { st.k = (st.k + dt) % 2; lid.visible = st.k > 1; } });
}

export function dresser(rig, { open = 0 } = {}) {
  const g = new THREE.Group(); g.name = 'dresser';
  const b = new Shaper(rig), W = 'wood_light', w = 1.06, d = 0.44, h = 0.86, zf = 0.2, zb = -0.23;
  b.extrude(rounded(1.1, 0.49, 0.025), 0.03, { at: [0, h - 0.015, 0], rot: [-PI / 2, 0, 0], tex: W, caps: 'fb' });
  for (const s of [-1, 1]) b.box({ size: [0.03, h - 0.11, zf - zb], at: [s * (w / 2 - 0.015), 0.08, (zf + zb) / 2], tex: W, color: 0xdcccb8, faces: 'xXZ' });
  b.quad({ size: [w - 0.05, 0.03], at: [0, 0.095, zf], tex: W, uv: 'tile', color: 0xc0ac94 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box({ size: [0.06, 0.09, 0.06], at: [x * 0.48, 0, z * 0.18], tex: W, color: 0xc0ac94, faces: 'xXzZ', taper: 1.25 });
  // rails between the drawers; behind the top one there is an actual hollow
  const rows = [[0.117, 0.219], [0.363, 0.212], [0.597, 0.211]];
  for (const y of [0.35, 0.585, 0.815]) b.box({ size: [w - 0.05, 0.016, 0.02], at: [0, y - 0.004, zf - 0.01], color: 0x3c2618, faces: 'Zy' });
  b.quad({ size: [0.03, 0.24], at: [0, 0.47, zf + 0.0005], color: 0x3c2618 }); for (const e of [-1, 1]) b.quad({ size: [0.012, 0.72], at: [e * (w / 2 - 0.034), 0.46, zf + 0.0005], color: 0x4a3020 });
  b.quad({ size: [w - 0.06, 0.24], at: [0, 0.7, zb + 0.02], color: 0x1c1410 }); b.quad({ size: [w - 0.06, 0.42], at: [0, 0.59, -0.02], rot: [-PI / 2, 0, 0], color: 0x2c2018 });
  const front = (s, y, hh, x, ww, z, tint) => {
    s.box({ size: [ww, hh, 0.022], at: [x, y, z], tex: W, color: tint, faces: 'xXYyzZ' });
    for (const k of ww > 0.7 ? [-1, 1] : [0]) { s.box({ size: [0.1, 0.012, 0.02], at: [x + k * 0.27, y + hh / 2 - 0.006, z + 0.022], color: 0xe8c878 }); for (const e of [-1, 1]) s.box({ size: [0.024, 0.036, 0.008], at: [x + k * 0.27 + e * 0.045, y + hh / 2 - 0.015, z + 0.014], color: 0x6c4c24 }); }
  };
  front(b, rows[0][0], rows[0][1], 0, w - 0.07, zf + 0.006, 0xf4e8dc); front(b, rows[1][0], rows[1][1], -0.25, 0.485, zf + 0.006, 0xffffff); front(b, rows[1][0], rows[1][1], 0.25, 0.485, zf + 0.011, 0xf0e4d8); // right one not pushed home
  b.box({ size: [0.05, 0.05, 0.01], at: [0.16, 0.565, zf + 0.012], color: 0xc8a0a0, taper: 0.6, rot: [0.15, 0, 0.2] }); // a sock caught in it
  // on top: brush, small dish, leaving room for the monitor
  b.box({ size: [0.34, 0.003, 0.2], at: [-0.22, h, -0.02], rot: [0, 0.04, 0], color: 0xece0cc });
  b.lathe([[0.03, 0], [0.05, 0.02], [0.044, 0.02], [0, 0.008]], { sides: 8, at: [-0.33, h + 0.003, 0.02], color: 0xa8b8b0 });
  b.box({ size: [0.045, 0.016, 0.1], at: [-0.16, h + 0.003, 0.03], rot: [0, 0.7, 0], color: 0x7c5840 }); b.box({ size: [0.016, 0.014, 0.1], at: [-0.095, h + 0.003, 0.107], rot: [0, 0.7, 0], color: 0x7c5840 });
  b.lathe([[0.022, 0, 0xc8a8b8], [0.026, 0.05, 0xc8a8b8], [0.01, 0.065, 0xc8a8b8], [0.014, 0.085, 0xc0a050], [0, 0.095, 0xc0a050]], { sides: 7, at: [-0.27, h + 0.003, -0.08] });
  g.add(b.done({ ground: 0.2 }));

  const drawer = new THREE.Group(); g.add(drawer);
  const s = new Shaper(rig), [y, hh] = rows[2], in0 = y + 0.012, zt = zf + 0.006, D = 0.38;
  front(s, y, hh, 0, w - 0.07, zt, 0xffffff);
  const z0 = zt - 0.011, z1 = z0 - D, x = w / 2 - 0.06, wall = 0.15, dark = (p) => lerp(0.62, 1.15, smooth(z1, z0, p.z)), o = { w: 0.5, h: 0.2, color: 0xdccaae };
  s.face([[-x, in0, z0], [x, in0, z0], [x, in0, z1], [-x, in0, z1]], { ...o, seg: [2, 2], shade: dark, color: 0xe4d8c4 });
  for (const e of [-1, 1]) { const q = [[e * x, in0, z0], [e * x, in0, z1], [e * x, in0 + wall, z1], [e * x, in0 + wall, z0]]; s.face(e < 0 ? q : [q[1], q[0], q[3], q[2]], { ...o, shade: dark }); s.face((e > 0 ? q : [q[1], q[0], q[3], q[2]]).map(([a, c, z]) => [a + e * 0.012, c, z]), { ...o }); s.face([[e * x - (e < 0 ? 0.012 : 0), in0 + wall, z0], [e * x + (e > 0 ? 0.012 : 0), in0 + wall, z0], [e * x + (e > 0 ? 0.012 : 0), in0 + wall, z1], [e * x - (e < 0 ? 0.012 : 0), in0 + wall, z1]], { ...o, color: 0xdcc8ac }); }
  s.face([[-x, in0, z1], [x, in0, z1], [x, in0 + wall, z1], [-x, in0 + wall, z1]], { ...o, shade: dark });
  // two rolled pairs of socks, a small folded shirt with something laid on top
  const zz = z0 - 0.15;
  s.lathe([[0, -0.05], [0.032, -0.035], [0.034, 0.03], [0, 0.05]], { sides: 7, at: [0.3, in0 + 0.034, zz - 0.02], rot: [PI / 2, 0, 0.4], color: 0x7c8ca0 }); s.lathe([[0, -0.045], [0.028, -0.03], [0.03, 0.03], [0, 0.045]], { sides: 7, at: [0.38, in0 + 0.03, zz + 0.03], rot: [PI / 2, 0, -0.5], color: 0xc8a8a0 });
  s.box({ size: [0.27, 0.05, 0.23], at: [0.01, in0, z0 - 0.165], rot: [0, 0.08, 0], color: 0x8c9cac, taper: 0.94 }); s.box({ size: [0.22, 0.03, 0.2], at: [-0.33, in0, zz - 0.02], rot: [0, -0.06, 0], color: 0xd0c498, taper: 0.94 });
  drawer.add(s.done());
  // the note: an old envelope with a list on the back, bent once and lying on top where it will be found
  const p = new Shaper(rig), N = [0.0, in0 + 0.053, z0 - 0.17];
  p.surf(2, 2, (u, v) => [(u - 0.5) * 0.19, 0.004 + 0.022 * Math.abs(u - 0.5) * 2 + v * 0.03, (0.5 - v) * 0.13], { tex: 'note_c', uv: 'fit', doubleSide: true });
  const note = p.done(); note.position.set(...N); note.rotation.y = 0.28; drawer.add(note);

  let v0 = -1; const slide = (v) => { v = clamp(+v || 0); if (v === v0) return; v0 = v; drawer.position.z = v * 0.29; drawer.rotation.x = v * 0.018; note.visible = v > 0.02; };
  slide(open);
  return finish(g, { states: { open: slide }, parts: { drawer, note } });
}

export function baby_monitor(rig, { half = 'receiver', on = true } = {}) {
  const b = new Shaper(rig), rx = half === 'receiver', body = 0xf0ead8, trim = rx ? 0x8cb0c0 : 0xd8a0a8, h = rx ? 0.15 : 0.13, w = rx ? 0.095 : 0.12, d = 0.05;
  b.extrude(rounded(w, h, 0.028, { base: true, steps: 2 }), d, { at: [0, 0.006, 0], front: 0.94, back: 0.97, caps: 'fb', color: dim(body, 0.92), cap: { color: body }, rot: [-0.1, 0, 0] });
  b.box({ size: [w * 0.9, 0.012, 0.075], at: [0, 0, 0], color: trim });
  const F = (x, y, z = 0.002) => [x, 0.006 + y * Math.cos(0.1) + (d / 2) * Math.sin(0.1), (d / 2 + z) * Math.cos(0.1) - y * Math.sin(0.1)], q = (x, y, ww, hh, color, z) => b.quad({ size: [ww, hh], at: F(x, y, z), rot: [-0.1, 0, 0], color });
  // speaker: a round of dark slots on a coloured disc
  b.poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU; return [Math.cos(a) * 0.034, Math.sin(a) * 0.034, 0]; }), { color: trim, matrix: Shaper.matrix(F(0, 0.05, 0.001), [-0.1, 0, 0]) });
  for (let i = -2; i <= 2; i++) q(0, 0.05 + i * 0.011, 0.05 - Math.abs(i) * 0.009, 0.005, 0x3c4448, 0.003);
  if (rx) b.cylinder({ r: 0.011, h: 0.008, sides: 7, at: F(0.03, 0.098, 0.0), rot: [PI / 2 - 0.1, 0, 0], color: trim });
  const top = 0.006 + h; b.tube([[w * 0.32, top - 0.015, -0.02], [w * 0.36, top + 0.035, -0.026], [w * 0.5, top + (rx ? 0.17 : 0.13), -0.05]], (t) => (t < 0.55 ? 0.008 : 0.0055), { sides: 5, color: 0x54585a }); b.lathe([[0, -0.004], [0.0085, 0.004], [0, 0.012]], { sides: 5, at: [w * 0.5, top + (rx ? 0.17 : 0.13), -0.05], color: 0x54585a });
  const g = b.done({ ground: 0.02, name: 'baby_monitor' }), l = new Shaper(rig), n = rx ? 5 : 1;
  for (let i = 0; i < n; i++) l.quad({ size: rx ? [0.009, 0.009] : [0.016, 0.016], at: F(rx ? -0.032 + i * 0.0125 : 0, h - 0.028, 0.003), rot: [-0.1, 0, 0], emissive: 1, color: rx && i > 2 ? 0xff5030 : 0x60ff70 });
  const leds = l.build().children[0]; g.add(leds);
  const count = leds.geometry.index.count / n; let live = !!on;
  const show = (k) => { leds.geometry.setDrawRange(0, count * k); leds.visible = k > 0; g.userData.glow = k / n; };
  show(live ? 1 : 0);
  return finish(g, {
    states: { on: (v) => { live = !!v; show(live ? 1 : 0); } }, parts: { leds },
    update(dt, t) { // the receiver's meter rises and falls: slow breathing, from a room where nobody is
      if (live && rx) show(1 + Math.round(1.6 * Math.max(0, Math.sin(t * 1.45)) ** 2 + 0.35 * Math.max(0, Math.sin(t * 0.37))));
    },
  });
}

export function calendar(rig) {
  const b = new Shaper(rig), w = 0.33, h = 0.44;
  for (let i = 3; i >= 1; i--) b.quad({ size: [w, h], at: [0.002 * i, -0.003 * i, 0.001 + (3 - i) * 0.0015], rot: [0, 0, i * 0.004], color: dim(0xe4d8c0, 0.7 + (3 - i) * 0.1) });
  b.surf(4, 6, (u, v) => { const y = (v - 0.5) * h, curl = Math.max(0, u - 0.45) * Math.max(0, 0.4 - v); return [(u - 0.5) * w - curl * 0.04, y + curl * 0.05, 0.007 + curl * 0.34]; }, { tex: 'calendar', uv: 'fit', shade: (p, u, v) => 1 - 0.8 * Math.max(0, u - 0.45) * Math.max(0, 0.4 - v) });
  b.lathe([[0.004, 0], [0.004, 0.012], [0.009, 0.014], [0, 0.017]], { sides: 6, at: [0, h / 2 + 0.02, 0], rot: [PI / 2, 0, 0], color: 0x9c9488 }); for (const s of [-1, 1]) b.tube([[0, h / 2 + 0.02, 0.008], [s * 0.05, h / 2 - 0.002, 0.008]], 0.002, { sides: 3, color: 0x8c8880, caps: false });
  return finish(b.done({ name: 'calendar' }));
}

export function desk(rig) {
  const b = new Shaper(rig), W = 'wood_light', w = 1.08, d = 0.54, h = 0.745;
  b.extrude(rounded(w + 0.02, d, 0.025), 0.03, { at: [0, h - 0.015, 0], rot: [-PI / 2, 0, 0], tex: W, caps: 'fb' });
  b.box({ size: [0.34, h - 0.08, d - 0.05], at: [0.36, 0.05, 0], tex: W, color: 0xdcccb8, faces: 'xXzZ' }); b.box({ size: [0.3, 0.05, d - 0.1], at: [0.36, 0, 0], color: 0x241a14, faces: 'xXzZ' });
  [[0.07, 0.24], [0.335, 0.165], [0.525, 0.165]].forEach(([y, hh], i) => { const z = d / 2 - 0.02 + (i === 1 ? 0.012 : 0); b.box({ size: [0.31, hh, 0.02], at: [0.36, y, z], tex: W, color: i % 2 ? 0xffffff : 0xf0e4d8, faces: 'xXYyZ' }); b.lathe([[0.01, 0], [0.021, 0.016], [0, 0.026]], { sides: 6, at: [0.36, y + hh / 2, z + 0.01], rot: [PI / 2, 0, 0], color: 0xd8c4a0 }); });
  b.quad({ size: [0.33, 0.66], at: [0.36, 0.39, d / 2 - 0.0235], color: 0x3c2618 });
  for (const z of [-1, 1]) b.box({ size: [0.045, h - 0.03, 0.045], at: [-w / 2 + 0.03, 0, z * (d / 2 - 0.04)], tex: W, color: 0xccb8a0, faces: 'xXzZ' });
  b.box({ size: [0.7, 0.08, 0.02], at: [-0.17, h - 0.11, d / 2 - 0.05], tex: W, color: 0xd0bca4, faces: 'zZy' }); b.box({ size: [0.7, 0.3, 0.015], at: [-0.17, h - 0.33, -d / 2 + 0.04], tex: W, color: 0xb8a48c, faces: 'zZy' });
  // crayons in a tin, some that rolled away, an eraser, a stack of clean paper, and the bear
  const colors = [0xc84838, 0x3c78b8, 0xd8a830, 0x4c8c50, 0x7c5490, 0xd87838];
  b.lathe([[0.036, 0], [0.036, 0.085]], { sides: 8, at: [0.18, h, -0.14], color: 0xb0b4ac }); b.lathe([[0, 0.05, 0x2c2824], [0.034, 0.05, 0x2c2824], [0.034, 0.085, 0x8c9088]], { sides: 8, at: [0.18, h, -0.14], inside: true });
  colors.slice(0, 5).forEach((c, i) => { const a = i * 1.3; b.tube([[0.18 + Math.sin(a) * 0.01, h + 0.04, -0.14 + Math.cos(a) * 0.01], [0.18 + Math.sin(a) * 0.034, h + 0.135 + rand(i) * 0.02, -0.14 + Math.cos(a) * 0.034]], (t) => (t > 0.9 ? 0.003 : 0.0065), { sides: 4, color: c }); });
  [[-0.21, 0.19, 0.5, 0], [-0.27, 0.14, 1.9, 1], [0.2, 0.12, -0.7, 5], [0.14, 0.215, 0.15, 3]].forEach(([x, z, a, c]) => b.box({ size: [0.085, 0.011, 0.011], at: [x, h, z], rot: [0, a, 0], color: colors[c] }));
  for (let i = 0; i < 2; i++) b.box({ size: [0.21, 0.008, 0.28], at: [-0.38, h + i * 0.008, -0.05], rot: [0, 0.08 + i * 0.1, 0], color: 0xece4d4 });
  b.box({ size: [0.2, 0.03, 0.14], at: [0.4, h, -0.14], color: 0x7c5048, rot: [0, 0.1, 0] }); b.box({ size: [0.17, 0.025, 0.13], at: [0.4, h + 0.03, -0.14], color: 0x4c6470, rot: [0, -0.06, 0] }); bear(b, [0.4, h + 0.055, -0.13], 0xa88458);
  return finish(b.done({ ground: 0.2, name: 'desk' }));
}

export function drawing(rig, { blueSun = false } = {}) {
  const b = new Shaper(rig), matrix = Shaper.matrix([0, 0, 0], [0, 0.09, 0]);
  const at = (u, v, up = 0) => { const c = Math.max(0, u - 0.6) * Math.max(0, v - 0.6); return [(u - 0.5) * 0.3, 0.004 + up + c * 0.16, (0.5 - v) * 0.225 + c * 0.05]; };
  b.surf(3, 3, at, { tex: 'drawing', uv: 'fit', matrix });
  // the sun (at 0.896, 0.82 of the page) gone over in blue, stroke by stroke
  if (blueSun) for (let i = -3; i <= 3; i++) { const h = Math.sqrt(16 - i * i) * 0.0145, v0 = 0.82 + i * 0.021; b.surf(2, 1, (s, t) => at(0.896 + (s - 0.5) * 2 * h * 0.85, v0 + (t - 0.5) * 0.019 + (s - 0.5) * 0.012, 0.004), { color: i % 2 ? 0x3458a8 : 0x4670c0, matrix }); }
  return finish(b.done({ name: 'drawing' }));
}

export function stars_ceiling(rig, { size: [w, d] = [4.6, 4] } = {}) {
  const b = new Shaper(rig);
  b.quad({ size: [w, d], rot: [PI / 2, 0, 0], seg: [6, 5], tex: 'stars', emissive: 1, alphaTest: 0.5, fog: 0.3 });
  const g = b.build(); g.name = 'stars_ceiling';
  return finish(g);
}

/** Someone standing in fogged glass. No face, no edges worth trusting. `height` in metres; proportions follow it. */
export function figure(rig, { height = 1.6 } = {}) {
  const g = new THREE.Group(); g.name = 'figure';
  // body is built with the neck at y = 1 and stretched to fit; the head keeps its own size, so a small figure is a child and not a shrunk adult
  const shell = (G, opacity, tint, n) => {
    const f = { emissive: 0.3, ...(opacity < 1 ? { opacity } : {}) }, b = new Shaper(rig), h = new Shaper(rig), c = (k) => dim(tint, k);
    b.lathe([[0.125 + G, 0.42, c(0.86)], [0.128 + G, 0.5, c(0.92)], [0.115 + G, 0.64, c(1)], [0.15 + G, 0.8, c(1.05)], [0.165 + G, 0.875, c(1.08)], [0.125 + G, 0.94, c(1.08)], [0.055 + G, 0.975, c(1)], [0.046 + G, 1.03, c(0.95)]], { sides: n, sx: 1.16, sz: 0.66, ...f });
    for (const s of [-1, 1]) {
      b.tube([[s * 0.075, 0, 0.01], [s * 0.078, 0.25, 0.005], [s * 0.07, 0.48, 0]], (t) => lerp(0.05, 0.075, t) + G, { sides: n - 4, color: c(0.82), caps: false, ...f });
      b.tube([[s * 0.165, 0.895, 0], [s * 0.2, 0.72, 0.005], [s * 0.205, 0.52, 0.03], [s * 0.2, 0.44, 0.045]], (t) => lerp(0.05, 0.034, t) + G, { sides: n - 4, color: c(0.96), ...f });
    }
    h.lathe([[0.04 + G, -0.118, c(1)], [0.066 + G, -0.085, c(1.06)], [0.08 + G, -0.03, c(1.1)], [0.088 + G, 0.03, c(0.9)], [0.078 + G, 0.078, c(0.78)], [0.045 + G, 0.108, c(0.74)], [0, 0.118 + G, c(0.74)]], { sides: n, sz: 1.14, ...f });
    return [b.build(), h.build()];
  };
  const body = new THREE.Group(), head = new THREE.Group(); g.add(body, head);
  for (const [grow, o, c, n] of [[0, 1, 0x7c7678, 10], [0.018, 0.4, 0x8c8688, 8], [0.038, 0.25, 0x989294, 8]]) { const [b, h] = shell(grow, o, c, n); body.add(b); head.add(h); }
  const set = (v) => { const H = clamp(+v || 1.6, 0.6, 2.2), k = smooth(0.75, 1.75, H), hs = lerp(0.93, 1.02, k), neck = H - 0.118 * hs - 0.1 * hs; body.scale.set(lerp(0.6, 1.02, k), neck, lerp(0.68, 1.02, k)); head.scale.setScalar(hs); head.position.set(0, H - 0.118 * hs, 0.01); };
  set(height);
  return finish(g, { states: { height: set }, parts: { head, body }, update(dt, t) { body.rotation.z = Math.sin(t * 0.6) * 0.008; head.rotation.z = Math.sin(t * 0.43) * 0.03; } });
}
