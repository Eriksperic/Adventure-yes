// The bathroom: porcelain, chrome, and two toothbrushes.
import * as THREE from 'three';
import { Shaper, finish, rounded, glow, lerp, smooth, rand, dim, PI, TAU } from './shapes.js';

export function bathtub(rig) {
  const b = new Shaper(rig), P = 'porcelain', w = 1.68, d = 0.76, h = 0.54;
  // apron with a shallow panel, rolled front edge
  b.box({ size: [w, h - 0.03, d - 0.04], at: [0, 0, 0], tex: P, color: 0xe4dcd4, faces: 'xXzZ' });
  b.box({ size: [w - 0.24, h - 0.2, 0.012], at: [0, 0.08, d / 2 - 0.016], tex: P, color: 0xf4ece4, faces: 'xXYyZ', taper: 0.985 });
  b.extrude(rounded(w, 0.045, 0.014), d, { at: [0, h - 0.0225, 0], tex: P, caps: 'fb', color: 0xfffaf4, skip: [2, 3] });
  b.basin({ at: [0, h + 0.001, 0], outer: [w, d], inner: [w - 0.2, d - 0.17], innerPow: 4, sides: 20, rings: [[0.965, -0.03], [0.9, -0.22], [0.78, -0.4]], tex: P, rim: { color: 0xfffaf4 }, bowl: { color: 0xeef2f0 } });
  b.lathe([[0.03, 0], [0.026, 0.004], [0, 0.005, 0x3c3a38]], { sides: 8, at: [-0.5, h - 0.396, 0], color: 0xb0b2ae });
  b.box({ size: [0.5, 0.003, 0.24], at: [0.18, h - 0.398, 0], color: 0xa8c0b8, faces: 'Y' }); // rubber mat
  // taps and spout at the end by the wall
  const x = -w / 2 + 0.045;
  b.tube([[x, h, 0], [x, h + 0.1, 0], [x + 0.05, h + 0.13, 0], [x + 0.14, h + 0.085, 0]], 0.02, { sides: 6, color: 0xc4c8c4 });
  for (const s of [-1, 1]) { b.lathe([[0.02, 0], [0.014, 0.05]], { sides: 6, at: [x, h, s * 0.13], color: 0xb8bcb8 }); for (const a of [0, PI / 2]) b.box({ size: [0.075, 0.016, 0.02], at: [x, h + 0.05, s * 0.13], rot: [0, a + s * 0.4, 0], color: 0xdcded8 }); b.box({ size: [0.018, 0.006, 0.018], at: [x, h + 0.066, s * 0.13], color: s > 0 ? 0xb85040 : 0x4c70a8 }); }
  // riser, shower head, rail
  const back = -d / 2 + 0.05;
  b.tube([[x, h + 0.06, back], [x, 1.86, back], [x + 0.06, 1.95, back + 0.06], [x + 0.17, 1.93, back + 0.14]], 0.011, { sides: 5, color: 0xb8bcb8 });
  b.lathe([[0.05, 0], [0.018, 0.045], [0.012, 0.07]], { sides: 8, at: [x + 0.2, 1.87, back + 0.165], rot: [-0.3, 0, 0.5], color: 0xc8ccc8 });
  b.tube([[-w / 2, 1.98, d / 2 - 0.03], [w / 2, 1.98, d / 2 - 0.03]], 0.012, { sides: 5, color: 0xc4c8c4, caps: false });
  // curtain, pushed to the far end; two hooks have gone
  const folds = 9, L = 0.42, x1 = w / 2 - 0.02, wave = (u) => Math.sin(u * folds * PI);
  b.surf(folds * 2, 3, (u, v) => { const yb = lerp(1.95 - (u > 0.1 && u < 0.24 ? 0.05 : 0), 0.32, v), fl = lerp(0.75, 1, v); return [x1 - L * fl * (1 - u) - (1 - u) * v * 0.05, yb, d / 2 - 0.042 + wave(u) * 0.034 * (0.5 + v * 0.5) - 0.012]; }, { w: 1.2, h: 1.6, tex: 'curtain', color: 0xd8e4d8, doubleSide: true, shade: (p, u) => 0.82 + 0.18 * wave(u) });
  // on the edge: a bottle, soap, one small boat
  b.lathe([[0.03, 0], [0.032, 0.13], [0.016, 0.15], [0.016, 0.175, 0xe8e0d0], [0, 0.178, 0xe8e0d0]], { sides: 7, sz: 0.7, at: [0.74, h, -0.33], color: 0xc87c84 });
  b.extrude([[-0.05, 0], [0.05, 0], [0.075, 0.035], [-0.07, 0.035]], 0.05, { at: [0.3, h + 0.001, 0.335], rot: [0, 0.25, 0], caps: 'fb', color: 0xc8503c }); b.box({ size: [0.05, 0.03, 0.035], at: [0.29, h + 0.036, 0.337], rot: [0, 0.25, 0], color: 0xe8e0c8 }); b.cylinder({ r: 0.009, h: 0.03, sides: 5, at: [0.295, h + 0.066, 0.336], color: 0x3c60a0 });
  return finish(b.done({ ground: 0.25, name: 'bathtub' }));
}

export function pedestal_sink(rig) {
  const b = new Shaper(rig), P = 'porcelain', top = 0.86;
  b.lathe([[0.135, 0], [0.135, 0.03], [0.09, 0.09], [0.07, 0.3], [0.08, 0.55], [0.13, 0.69]], { sides: 10, tex: P, at: [0, 0, -0.04], sz: 0.9, color: 0xf4eee6 });
  // bowl body: an oval that swells to the rim, squared at the back
  const ring = (s, y) => (u) => { const a = u * TAU, sn = Math.sin(a), cs = Math.cos(a), p = cs < 0 ? 6 : 2.6, k = (Math.abs(sn) ** p + Math.abs(cs) ** p) ** (-1 / p); return [sn * k * 0.275 * s, y, cs * k * 0.225 * s]; };
  const rs = [ring(0.42, 0.67), ring(0.78, 0.735), ring(0.97, 0.8), ring(1, 0.835), ring(0.985, top)];
  b.surf(18, 4, (u, v) => { const f = v * 4, j = Math.min(3, Math.floor(f)), t = f - j, p = rs[j](u), q = rs[j + 1](u); return p.map((x, i) => lerp(x, q[i], t)); }, { w: 1.4, h: 0.3, tex: P, shade: (p, u, v) => lerp(0.62, 1, v) });
  const N = 18, inner = (i) => { const a = (i / N) * TAU; return [Math.sin(a) * 0.195, top, 0.045 + Math.cos(a) * 0.135]; }, rim = rs[4];
  for (let i = 0; i < N; i++) b.face([rim(i / N), rim((i + 1) / N), inner(i + 1), inner(i)], { w: 0.1, h: 0.1, tex: P, color: 0xfffaf4 });
  const rr = [[1, 0], [0.93, -0.02], [0.74, -0.09], [0.4, -0.135]];
  b.surf(N, 3, (u, v) => { const f = v * 3, j = Math.min(2, Math.floor(f)), t = f - j, s = lerp(rr[j][0], rr[j + 1][0], t), y = lerp(rr[j][1], rr[j + 1][1], t), a = u * TAU; return [Math.sin(a) * 0.195 * s, top + y, 0.045 + Math.cos(a) * 0.135 * s]; }, { w: 1, h: 0.2, tex: P, shade: (p, u, v) => lerp(1, 0.74, v) });
  b.poly(Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; return [Math.sin(a) * 0.078, top - 0.135, 0.045 + Math.cos(a) * 0.054]; }), { tex: P, color: 0xc4c0ba });
  b.lathe([[0.02, 0], [0.015, 0.002, 0x2c2a28], [0, 0.002, 0x2c2a28]], { sides: 7, at: [0, top - 0.134, 0.045], color: 0xb0b2ae });
  b.box({ size: [0.07, 0.022, 0.045], at: [-0.215, top, -0.1], rot: [0, 0.3, 0], color: 0xe0a8a0, taper: 0.85 }); // soap
  b.tube([[0.04, 0.5, -0.15], [0.05, 0.36, -0.17], [0.05, 0.3, -0.2]], 0.014, { sides: 5, color: 0xa8aca8 });
  return finish(b.done({ ground: 0.2, name: 'pedestal_sink' }));
}

/** Frame only: the glass is ps1/mirror.js. Above it, a bar of round bulbs (`on`). */
export function mirror_frame(rig, { size: [w, h] = [0.62, 0.8], on = true } = {}) {
  const b = new Shaper(rig), f = 0.035, z = 0.028, x = w / 2, y = h / 2;
  const o = [[-x - f, -y - f], [x + f, -y - f], [x + f, y + f], [-x - f, y + f]], m = [[-x - 0.01, -y - 0.01], [x + 0.01, -y - 0.01], [x + 0.01, y + 0.01], [-x - 0.01, y + 0.01]], n = [[-x, -y], [x, -y], [x, y], [-x, y]];
  const at = (p, zz) => [...p, zz], tint = [0xc8ccc8, 0xb0b4b0, 0xe4e8e4, 0xb0b4b0];
  for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; b.face([at(o[k], 0), at(o[j], 0), at(o[j], z), at(o[k], z)], { w, h: z, color: dim(tint[k], 0.7) }); b.face([at(o[k], z), at(o[j], z), at(m[j], z), at(m[k], z)], { w, h: f, color: tint[k] }); b.face([at(m[k], z), at(m[j], z), at(n[j], 0.003), at(n[k], 0.003)], { w, h: 0.02, color: dim(tint[k], 0.6) }); }
  b.box({ size: [w + 0.04, 0.014, 0.1], at: [0, -y - f - 0.03, 0.05], color: 0xc8d4d0 }); for (const s of [-1, 1]) b.box({ size: [0.016, 0.03, 0.08], at: [s * (w / 2 - 0.06), -y - f - 0.05, 0.04], color: 0xb0b4b0 }); // glass shelf
  b.box({ size: [w - 0.02, 0.09, 0.035], at: [0, y + f + 0.02, 0.0175], color: 0xd8d4c4, taper: 1 });
  const g = b.done({ name: 'mirror_frame' }), s = new Shaper(rig), N = 4;
  for (let i = 0; i < N; i++) { const bx = (i - (N - 1) / 2) * (w * 0.235); s.lathe([[0.018, 0, 0xc8c0a8], [0.036, 0.022, 0xffe8b8], [0.036, 0.045, 0xfff6dc], [0, 0.068, 0xfffdf0]], { sides: 8, at: [bx, y + f + 0.065, 0.034], rot: [PI / 2, 0, 0], emissive: 1 }); }
  const bulbs = s.build().children[0]; g.add(bulbs);
  let level = on ? 1 : 0, lit = !!on; const show = () => { glow(bulbs, level, lerp(0.7, 1, level)); g.userData.glow = level; }; show();
  return finish(g, { states: { on: (v) => { lit = !!v; } }, parts: { bulbs }, update(dt) { const to = lit ? 1 : 0; if (level === to) return; level += (to - level) * (1 - Math.exp(-dt / 0.09)); if (Math.abs(to - level) < 0.01) level = to; show(); } });
}

export function toilet(rig) {
  const b = new Shaper(rig), P = 'porcelain', zb = -0.33;
  // foot and bowl
  const ov = (sx, sz, y, cz) => (u) => { const a = u * TAU; return [Math.sin(a) * sx, y, cz + Math.cos(a) * sz * (Math.cos(a) < 0 ? 0.85 : 1)]; };
  const rs = [ov(0.115, 0.2, 0, -0.02), ov(0.105, 0.17, 0.08, -0.02), ov(0.11, 0.16, 0.2, 0.02), ov(0.175, 0.235, 0.35, 0.07), ov(0.19, 0.25, 0.39, 0.08)];
  b.surf(14, 4, (u, v) => { const f = v * 4, j = Math.min(3, Math.floor(f)), t = f - j, p = rs[j](u), q = rs[j + 1](u); return p.map((x, i) => lerp(x, q[i], t)); }, { w: 1, h: 0.45, tex: P, shade: (p, u, v) => 0.8 + 0.2 * v });
  // seat down; lid up against the tank, in a shaggy cover
  const seat = (s, y, c, up) => b.poly(Array.from({ length: 14 }, (_, i) => ov(0.198 * s, 0.258 * s, y, 0.078)(i / 14)), { color: c });
  b.surf(14, 1, (u, v) => ov(0.2, 0.26, 0.392 + v * 0.026, 0.078)(u), { w: 1, h: 0.03, color: 0xe8e0d0 });
  const N = 14; for (let i = 0; i < N; i++) { const a = ov(0.198, 0.258, 0.418, 0.078), c = ov(0.115, 0.165, 0.416, 0.085); b.face([a(i / N), a((i + 1) / N), c((i + 1) / N), c(i / N)], { w: 0.1, h: 0.1, color: 0xf4ecdc }); }
  b.surf(N, 1, (u, v) => ov(0.115 - v * 0.03, 0.165 - v * 0.05, 0.416 - v * 0.1, 0.085)(u).map((x, i) => x), { w: 1, h: 0.1, color: 0xd0d8d4, shade: (p, u, v) => 1 - v * 0.35 });
  b.poly(Array.from({ length: N }, (_, i) => ov(0.085, 0.115, 0.317, 0.085)(i / N)), { color: 0x9cb8bc });
  const lid = Array.from({ length: 10 }, (_, i) => { const a = (i / 9) * PI; return [Math.cos(a) * 0.19, 0.2 + Math.sin(a) * 0.19]; });
  b.extrude([[-0.15, 0], [0.15, 0], ...lid], 0.045, { at: [0, 0.425, -0.135], rot: [-0.1, 0, 0], tex: 'towel', color: 0xc88890, caps: 'fb', side: { color: 0xb07880 } });
  // tank, lid, flush lever, a box of tissues
  b.box({ size: [0.4, 0.33, 0.17], at: [0, 0.4, zb + 0.09], tex: P, color: 0xf4eee6, faces: 'xXzZy' });
  b.extrude(rounded(0.42, 0.19, 0.03), 0.035, { at: [0, 0.747, zb + 0.095], rot: [-PI / 2, 0, 0], tex: P, caps: 'fb', color: 0xfffaf4 });
  b.box({ size: [0.075, 0.018, 0.016], at: [-0.125, 0.665, zb + 0.187], rot: [0, 0, -0.12], color: 0xc8ccc8 });
  b.box({ size: [0.16, 0.08, 0.11], at: [0.06, 0.765, zb + 0.095], rot: [0, 0.12, 0], color: 0x8cb0a8 }); b.lathe([[0.03, 0], [0.035, 0.035], [0.0, 0.065]], { sides: 5, at: [0.06, 0.845, zb + 0.095], rot: [0.1, 0.4, 0.2], color: 0xf4f0e8, round: false });
  b.box({ size: [0.2, 0.36, 0.14], at: [0, 0.03, zb + 0.09], tex: P, color: 0xd8d0c8, faces: 'xXz' });
  return finish(b.done({ ground: 0.2, name: 'toilet' }));
}

export function toothbrushes(rig) {
  const b = new Shaper(rig);
  b.lathe([[0.033, 0], [0.037, 0.02], [0.034, 0.09], [0.038, 0.1]], { sides: 8, color: 0x7ca4a0 });
  b.lathe([[0, 0.02, 0x2c3c3c], [0.03, 0.02, 0x2c3c3c], [0.036, 0.1]], { sides: 8, color: 0x4c6c6c, inside: true });
  const brush = (dx, dz, L, c) => { // leaning out of the cup, bristles up
    const base = [-dx * 0.012, 0.022, -dz * 0.012], n = Math.hypot(dx, dz, 1), at = (t) => [base[0] + dx * t * L / n, base[1] + (t * L) / n, base[2] + dz * t * L / n];
    b.tube([at(0), at(0.75), at(1)], (t) => (t < 0.4 ? 0.0065 : 0.005), { sides: 4, color: c });
    const h = at(0.9); b.box({ size: [0.013, L * 0.2, 0.02], at: [h[0] - 0.0, h[1] - L * 0.1, h[2] + 0.012], rot: [Math.atan(dz), 0, -Math.atan(dx)], color: 0xf4f0e4 });
  };
  brush(0.42, 0.1, 0.19, 0xc84838); brush(-0.38, 0.2, 0.15, 0x3c78b8); // a large one and a small one
  return finish(b.done({ name: 'toothbrushes' }));
}

export function bath_mat(rig) {
  const b = new Shaper(rig), w = 0.72, d = 0.46;
  b.surf(6, 4, (u, v) => { const U = u * 2 - 1, V = v * 2 - 1, e = Math.max(Math.abs(U), Math.abs(V)); return [(U * w) / 2 * (1 - 0.05 * V ** 4), 0.012 * (1 - e ** 8) + (u > 0.8 && v > 0.7 ? 0.018 : 0) + 0.002, (-V * d) / 2 * (1 - 0.07 * U ** 4)]; }, { w, h: d, tex: 'towel', color: 0xd89c98, shade: (p, u, v) => 1 - 0.28 * Math.max(Math.exp(-(((u - 0.36) / 0.1) ** 2 + ((v - 0.45) / 0.26) ** 2)), Math.exp(-(((u - 0.58) / 0.1) ** 2 + ((v - 0.55) / 0.26) ** 2))) }); // two damp places, side by side
  const n = 14; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const z = -d / 2 * 0.9 + (d * 0.9 * (i + 0.5)) / n, x = s * (w / 2 - 0.012), q = [[x, 0.004, z + 0.012], [x + s * 0.03, 0.002, z + 0.006], [x + s * 0.03, 0.002, z - 0.008], [x, 0.004, z - 0.012]]; b.face(s > 0 ? q : q.reverse(), { w: 0.03, h: 0.02, color: 0xe4c4b8 }); }
  return finish(b.done({ name: 'bath_mat' }));
}

export function towel_rail(rig) {
  const b = new Shaper(rig), w = 0.62, z = 0.075;
  for (const s of [-1, 1]) { b.lathe([[0.03, 0], [0.026, 0.012], [0.012, 0.018], [0.012, z]], { sides: 7, at: [s * w / 2, 0, 0], rot: [PI / 2, 0, 0], color: 0xb8bcb8 }); }
  b.tube([[-w / 2 - 0.015, 0, z], [w / 2 + 0.015, 0, z]], 0.011, { sides: 6, color: 0xd0d4d0 });
  const towel = (x, ww, front, back, tint, skew) => {
    const path = [[-0.016, -back], [-0.015, -0.01], [0, 0.017], [0.017, -0.01], [0.024, -front * 0.5], [0.02, -front]]; // over the bar
    b.surf(3, 5, (u, v) => { const [dz, y] = path[Math.round(v * 5)] ?? path[5], f = v * 5, j = Math.min(4, Math.floor(f)), t = f - j, p = path[j], q = path[j + 1]; const yy = lerp(p[1], q[1], t), hang = Math.max(0, -yy); return [x + (u - 0.5) * ww * (1 - hang * 0.1) + skew * hang * (v > 0.4 ? 1 : 0), yy - (u * skew * 0.25) * (hang > 0.02 ? 1 : 0), z + lerp(p[0], q[0], t) + Math.sin(u * 7 + x * 9) * 0.006 * hang * 3]; }, { w: ww, h: front + back, tex: 'towel', color: tint, doubleSide: true, shade: (p, u, v) => 0.86 + 0.14 * Math.sin(u * 7 + 1) });
    b.quad({ size: [ww * 0.92, 0.022], at: [x + skew * front * 0.86, -front * 0.86 - skew * 0.12, z + 0.0275], color: dim(tint, 1.2), rot: [0.02, 0, -skew * 0.25] });
  };
  towel(-0.13, 0.3, 0.52, 0.42, 0xd8a890, 0.02); towel(0.18, 0.22, 0.33, 0.44, 0x90a8b8, -0.1);
  return finish(b.done({ name: 'towel_rail' }));
}
