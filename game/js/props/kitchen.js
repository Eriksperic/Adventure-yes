// The kitchen: running water, a cold humming box, a table laid for nobody in particular.
import * as THREE from 'three';
import { Shaper, finish, rounded, glow, clamp, lerp, smooth, rand, dim, PI } from './shapes.js';
import {  } from './living.js';

const SINK = { x0: -0.3, x1: 0.3, z0: -0.12, z1: 0.22, depth: 0.17 };

// `cabinet` is a painting of one panelled door: whole on door fronts, a strip of its plain frame everywhere else.
const PANEL = { uvRect: [0, 0, 1, 1] }, EDGE = { uvRect: [0.03, 0.2, 0.1, 0.8] };

export function counter_sink(rig) {
  const b = new Shaper(rig), W = 3.0, C = 'cabinet', top = 0.9, zf = 0.27, zb = -0.32, K = 'counter';
  // carcass, toe kick, ends
  b.box({ size: [W - 0.04, 0.1, 0.5], at: [0, 0, -0.03], faces: 'Z', color: 0x2c2420 });
  b.face([[-W / 2 + 0.01, 0.1, zf], [W / 2 - 0.01, 0.1, zf], [W / 2 - 0.01, 0.86, zf], [-W / 2 + 0.01, 0.86, zf]], { w: W, h: 0.76, seg: [6, 2], tex: C, color: 0xa09080, ...EDGE });
  for (const s of [-1, 1]) { const x = s * (W / 2 - 0.01), q = [[x, 0, zf], [x, 0, zb], [x, 0.86, zb], [x, 0.86, zf]]; b.face(s > 0 ? q : [q[1], q[0], q[3], q[2]], { w: 0.6, h: 0.86, tex: C, color: 0xc8b8a8, ...EDGE }); }
  // doors and drawers; the one under the sink never quite shuts
  const bay = W / 6;
  for (let i = 0; i < 6; i++) {
    const x = -W / 2 + bay * (i + 0.5), sink = i === 2 || i === 3, dh = sink ? 0.68 : 0.53, w = bay - 0.035;
    const ajar = i === 3 ? 0.06 : 0, hinge = i % 2 ? 1 : -1, tint = dim(0xffffff, 0.94 + rand(i) * 0.08);
    const m = new THREE.Matrix4().makeTranslation(x + (hinge * w) / 2, 0.13, zf).multiply(new THREE.Matrix4().makeRotationY(hinge * ajar));
    const X = (-hinge * w) / 2;
    b.box({ size: [w, dh, 0.022], at: [X, 0, 0.011], matrix: m, tex: C, color: tint, faces: 'xXYyZ', ...EDGE, per: { Z: PANEL } });
    b.box({ size: [0.014, 0.075, 0.018], at: [-hinge * (w - 0.032), dh - 0.17, 0.031], matrix: m, color: 0x9c8450 });
    if (!sink) { b.box({ size: [w, 0.125, 0.022], at: [x, 0.7, zf + 0.011], tex: C, color: tint, faces: 'xXYyZ', ...EDGE, per: { Z: { uvRect: [0.02, 0.86, 0.98, 0.985] } } }); b.box({ size: [0.085, 0.014, 0.018], at: [x, 0.755, zf + 0.031], color: 0x9c8450 }); }
  }
  // worktop in four pieces round the sink, metal strip along the front edge
  const y = top, zt = 0.32, slab = (x0, x1, z0, z1, seg) => b.face([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], { w: x1 - x0, h: z1 - z0, seg, tex: K, uvRect: [x0 / 0.6, -z1 / 0.6, x1 / 0.6, -z0 / 0.6], shade: (p) => lerp(0.78, 1, smooth(-0.32, -0.1, p.z)) });
  for (const [z0, z1] of [[zb, SINK.z0], [SINK.z0, SINK.z1], [SINK.z1, zt]]) { slab(-W / 2, SINK.x0, z0, z1, [3, 1]); slab(SINK.x1, W / 2, z0, z1, [3, 1]); } // rows meet the sink's corners: no T-junctions to sparkle
  slab(SINK.x0, SINK.x1, zb, SINK.z0, [1, 1]); slab(SINK.x0, SINK.x1, SINK.z1, zt, [1, 1]);
  b.box({ size: [W, 0.051, 0.016], at: [0, y - 0.045, zt - 0.008], faces: 'ZYy', color: 0xb4ac9c }); b.quad({ size: [W, 0.05], at: [0, y - 0.045, zt - 0.03], rot: [PI / 2, 0, 0], tex: K, color: 0xd0c8bc });
  for (const s of [-1, 1]) b.quad({ size: [0.63, 0.045], at: [s * (W / 2 - 0.0005), y - 0.0225, 0], rot: [0, s * PI / 2, 0], color: 0xa49c8c });
  b.box({ size: [W, 0.1, 0.016], at: [0, y, zb + 0.008], faces: 'xXYZ', tex: K, color: 0xe0dcd0 });
  // steel sink
  const cx = 0, cz = (SINK.z0 + SINK.z1) / 2, sw = SINK.x1 - SINK.x0, sd = SINK.z1 - SINK.z0;
  b.basin({ at: [cx, y + 0.004, cz], outer: [sw + 0.03, sd + 0.03], inner: [sw - 0.05, sd - 0.05], innerPow: 5, sides: 16, rings: [[0.97, -0.02], [0.9, -SINK.depth]], color: 0xb8bab4, rim: { color: 0xd4d4cc }, bowl: { color: 0xa4a8a4 } });
  b.lathe([[0.03, 0], [0.022, 0.001, 0x24221f], [0, 0.0012, 0x24221f]], { sides: 8, at: [cx, y - SINK.depth + 0.006, cz], color: 0xd8d8d0 });
  // left of the sink: one plate, one bowl, two glasses drying. Right: soap, a folded cloth.
  const r = [-0.62, y, -0.03]; // rack
  b.box({ size: [0.4, 0.012, 0.3], at: r, color: 0xb0604c });
  for (const z of [-0.14, 0.14]) b.tube([[r[0] - 0.19, y + 0.09, r[2] + z], [r[0] + 0.19, y + 0.09, r[2] + z]], 0.006, { sides: 3, color: 0xd8d4cc });
  for (const x of [-0.19, 0.19]) { b.tube([[r[0] + x, y + 0.09, r[2] - 0.14], [r[0] + x, y + 0.09, r[2] + 0.14]], 0.006, { sides: 3, color: 0xd8d4cc }); for (const z of [-0.14, 0.14]) b.box({ size: [0.01, 0.09, 0.01], at: [r[0] + x, y, r[2] + z], color: 0xd8d4cc, faces: 'xXzZ' }); }
  b.lathe([[0, 0], [0.07, 0.004], [0.125, 0.018, 0x9cb4c0], [0.12, 0.024]], { sides: 12, at: [r[0] - 0.09, y + 0.135, r[2]], rot: [0, 0, PI / 2 - 0.22], color: 0xf0ead8 }); b.lathe([[0.125, 0.018, 0x90a8b4], [0.075, 0.006], [0, 0.006]], { sides: 12, at: [r[0] - 0.09, y + 0.135, r[2]], rot: [0, 0, PI / 2 - 0.22], color: 0xe4decc });
  b.lathe([[0.075, 0.012], [0.055, 0.055], [0.03, 0.07], [0, 0.07]], { sides: 9, at: [r[0] + 0.05, y, r[2] + 0.05], color: 0xd8c48c });
  for (const [x, z] of [[0.13, -0.07], [0.14, 0.03]]) b.lathe([[0.032, 0.012], [0.027, 0.115], [0, 0.116]], { sides: 7, at: [r[0] + x, y, r[2] + z], color: 0xb4c8c4 });
  b.lathe([[0.032, 0], [0.034, 0.12], [0.014, 0.15], [0.012, 0.17], [0.012, 0.195, 0xe8e4d8], [0, 0.2, 0xe8e4d8]], { sides: 7, at: [0.42, y, -0.18], sz: 0.75, color: 0x7ca85c });
  b.box({ size: [0.18, 0.018, 0.12], at: [0.47, y, 0.12], rot: [0, 0.25, 0], tex: 'towel', color: 0xe8c8b0 });
  b.box({ size: [0.07, 0.03, 0.045], at: [0.36, y + 0.001, 0.0], rot: [0, 0.6, 0], color: 0xd8c050, per: { Y: { color: 0x6c8c58 } } });
  return finish(b.done({ ground: 0.3, name: 'counter_sink' }));
}

export function faucet(rig, { on = false, small = false, old = false } = {}) {
  const k = small ? 0.62 : 1, reach = small ? 0.135 : old ? 0.17 : 0.225, rise = small ? 0.1 : old ? 0.16 : 0.24, drop = small ? 0.115 : SINK.depth - 0.002, chrome = old ? 0x8c8c86 : 0xc8ccc8, tapX = small ? 0.075 : old ? 0.085 : 0.11, top = old ? 0.115 : 0.058;
  const b = new Shaper(rig);
  b.extrude(rounded(tapX * 2 + 0.07, 0.055, 0.02), 0.022 + (small ? 0.02 : 0), { at: [0, 0.011 + (small ? 0.01 : 0), 0], rot: [-PI / 2, 0, 0], color: chrome, cap: { color: old ? 0x74746e : 0xe4e6e0 } });
  // spout: a swan neck in the kitchen, a stubby curve in the bathroom
  const pts = [], n = small ? 4 : 7;
  pts.push([0, 0.01, 0]);
  for (let i = 0; i <= n; i++) { const a = PI - (i / n) * PI * (small ? 0.72 : 0.94); pts.push([0, rise - reach / 2 + (Math.sin(a) * reach) / 2 * (small ? 0.75 : 1), reach / 2 + (Math.cos(a) * reach) / 2]); }
  b.tube(pts, (t) => (small ? 0.014 : 0.0135) * lerp(1.15, 0.92, t), { sides: 6, color: chrome, shade: (p) => 0.72 + 0.4 * Math.abs(Math.sin(p.y * 40 + p.z * 25)) });
  const tip = pts.at(-1);
  b.lathe([[0.015, -0.022], [0.015, 0.004]], { sides: 6, at: tip, color: 0xa4a8a4 });
  const tap = (c, at) => { // four-armed cross with a coloured button
    c.lathe([[0.017, 0], [0.012, 0.02], [0.012, 0.04]], { sides: 6, at, color: chrome });
  };
  if (old) { // two posts, a bar between them, and levers gone dull with other people's hands
    for (const s of [-1, 1]) b.lathe([[0.02, 0], [0.013, 0.015], [0.013, 0.05], [0.021, 0.062], [0.021, 0.095], [0.013, 0.112]], { sides: 7, at: [s * tapX, 0.02, 0], color: chrome });
    b.tube([[-tapX, 0.08, 0], [0, 0.074, 0.004], [tapX, 0.08, 0]], 0.014, { sides: 6, color: 0x787872 });
  } else { tap(b, [-tapX, 0.02, 0]); tap(b, [tapX, 0.02, 0]); }
  const cross = (c, at, dot) => { for (const a of [0, PI / 2]) c.box({ size: [0.076 * (small ? 0.85 : 1), 0.013, 0.017], at, rot: [0, a, 0], color: 0xdcded8, faces: 'xXYyzZ' }); c.lathe([[0.014, 0.0], [0.013, 0.017], [0, 0.019, dot]], { sides: 7, at, color: 0xe4e6e0 }); };
  const lever = (c, at, dot, s) => { c.lathe([[0.017, 0], [0.019, 0.014], [0, 0.02, dot]], { sides: 7, at, color: 0x4c4c4a }); c.tube([[at[0], at[1] + 0.01, at[2]], [at[0] + s * 0.03, at[1] + 0.02, at[2] + 0.012], [at[0] + s * 0.062, at[1] + 0.042, at[2] + 0.02]], (t) => lerp(0.008, 0.011, t), { sides: 5, color: 0x3c3c3c }); };
  const grip = old ? lever : cross;
  grip(b, [-tapX, top, 0], old ? 0x7c3830 : 0xb85040, -1);
  const g = b.done({ name: 'faucet' });
  const h = new Shaper(rig); grip(h, [0, 0, 0], old ? 0x3c5478 : 0x4c70a8, 1);
  const handle = h.done(); handle.position.set(tapX, top, 0); g.add(handle);

  const y1 = tip[1] - 0.02, len = y1 + drop, z = tip[2];
  const w = new Shaper(rig);
  w.lathe([[0.008, -len], [0.0085, -len * 0.5], [0.0125, 0]].map(([r, y]) => [r * lerp(1, 0.8, small ? 1 : 0), y]), { sides: 5, tex: 'water', emissive: 0.45, opacity: 0.72, color: 0xe4f4ff, scroll: [0, 3.2] });
  const stream = w.build(); stream.position.set(0, y1, z); g.add(stream);
  const s = new Shaper(rig); // where it lands
  s.lathe([[0.012, 0.01], [0.055, 0.002], [0.075, 0.0]].reverse(), { sides: 9, color: 0xdcecf0, emissive: 0.45, opacity: 0.4 });
  const splash = s.build(); splash.position.set(0, -drop + 0.004, z); g.add(splash);
  const q = new Shaper(rig);
  q.lathe([[0, -0.014], [0.0085, -0.003], [0.005, 0.008], [0, 0.017]], { sides: 5, emissive: 0.5, color: 0xdceef8 });
  const bead = q.build(); g.add(bead);

  const st = { running: !!on, flow: on ? 1 : 0, turn: on ? 1 : 0, drip: Infinity, falling: -1, ring: 9 };
  const su = stream.children[0].material.uniforms, pu = splash.children[0].material.uniforms;
  const pose = (t) => {
    handle.rotation.y = -st.turn * 2.3; handle.position.y = top + st.turn * 0.006;
    stream.visible = st.flow > 0.01;
    if (stream.visible) { const a = Math.sin(t * 7.3) * 0.6 + Math.sin(t * 12.1) * 0.4; stream.scale.set(lerp(0.25, 1, st.flow) * (1 + a * 0.06), 1, lerp(0.25, 1, st.flow) * (1 - a * 0.06)); stream.rotation.x = -0.012 - a * 0.006; stream.rotation.z = Math.sin(t * 5.1) * 0.006; su.uOpacity.value = 0.72 * smooth(0, 0.3, st.flow); }
    const r = st.ring < 0.5 ? st.ring / 0.5 : -1;
    splash.visible = st.flow > 0.05 || r >= 0;
    if (st.flow > 0.05) { const p = 1 + 0.16 * Math.sin(t * 17) + 0.1 * Math.sin(t * 29); splash.scale.set(p * st.flow, 1 + p * 0.5, p * st.flow); pu.uOpacity.value = 0.4; } else if (r >= 0) { splash.scale.set(0.15 + r * 0.6, 0.3, 0.15 + r * 0.6); pu.uOpacity.value = 0.5 * (1 - r); }
    if (st.falling >= 0) { bead.visible = true; bead.position.set(0, y1 - 0.02 - 4.9 * st.falling * st.falling, z); bead.scale.setScalar(1); } else { const swell = st.drip < 1.6 ? 1 - st.drip / 1.6 : 0; bead.visible = !st.running && swell > 0.02; bead.position.set(0, y1 - 0.004 - swell * 0.014, z); bead.scale.setScalar(0.3 + swell * 0.7); }
  };
  pose(0);
  return finish(g, {
    states: { on: (v) => { if (!!v === st.running) return; st.running = !!v; st.drip = st.running ? Infinity : 1.4; st.falling = -1; } },
    parts: { handle, stream },
    update(dt, t) {
      const to = st.running ? 1 : 0;
      st.turn += (to - st.turn) * (1 - Math.exp(-dt / 0.16)); if (Math.abs(to - st.turn) < 0.002) st.turn = to;
      st.flow += (to - st.flow) * (1 - Math.exp(-dt / (st.running ? 0.1 : 0.22))); if (Math.abs(to - st.flow) < 0.01) st.flow = to;
      st.ring += dt;
      if (st.falling >= 0) { st.falling += dt; if (4.9 * st.falling * st.falling > len - 0.03) { st.falling = -1; st.ring = 0; st.drip = 2.6 + rand(Math.floor(t * 10)) * 1.3; } } else if (st.drip < 1e6 && !st.running) { st.drip -= dt; if (st.drip <= 0) { st.falling = 0; } }
      pose(t);
    },
  });
}

export function stove(rig) {
  const b = new Shaper(rig), M = 'metal_fridge', w = 0.72, zf = 0.28, zb = -0.33, c = 0xf4efe2;
  b.box({ size: [w, 0.86, zf - zb], at: [0, 0.03, (zf + zb) / 2], tex: M, color: 0xe4dccb, faces: 'xXZ' });
  b.box({ size: [w - 0.04, 0.05, 0.5], at: [0, 0, 0], color: 0x1c1816, faces: 'xXZ' });
  b.box({ size: [w + 0.015, 0.03, zf - zb + 0.03], at: [0, 0.885, (zf + zb) / 2 + 0.012], tex: M, color: c, faces: 'xXYZ' });
  // back panel: clock, and four knobs, one left turned
  b.box({ size: [w, 0.2, 0.06], at: [0, 0.915, zb + 0.03], tex: M, color: c, faces: 'xXYZ' });
  b.quad({ size: [w - 0.05, 0.1], at: [0, 1.025, zb + 0.061], color: 0x3c3834 });
  b.quad({ size: [0.13, 0.06], at: [0, 1.025, zb + 0.063], color: 0x141a16 }); b.quad({ size: [0.08, 0.02], at: [0, 1.025, zb + 0.0645], color: 0x3c6448 });
  [-0.28, -0.17, 0.17, 0.28].forEach((x, i) => { b.cylinder({ r: 0.034, rTop: 0.027, h: 0.024, sides: 8, at: [x, 1.025, zb + 0.061], rot: [PI / 2, 0, 0], color: 0xd8d4c8 }); b.quad({ size: [0.009, 0.05], at: [x, 1.025, zb + 0.087], rot: [0, 0, i === 1 ? -1.1 : 0], color: 0x2c2826 }); });
  // coil burners
  for (const [x, z, r] of [[-0.18, 0.12, 0.1], [0.18, 0.13, 0.078], [-0.18, -0.13, 0.078], [0.18, -0.13, 0.1]]) {
    b.cylinder({ r: r + 0.018, h: 0.003, sides: 12, at: [x, 0.915, z], color: 0x9c988c }); b.cylinder({ r: r + 0.004, h: 0.004, sides: 12, at: [x, 0.915, z], color: 0x34302c });
    for (let k = 0; k < 2; k++) { const rr = r - k * r * 0.42; b.lathe([[rr, 0.011], [rr - r * 0.24, 0.013]], { sides: 10, at: [x, 0.915, z], color: 0x585450 }); }
  }
  // oven door, window, bar handle with a dish towel, storage drawer
  b.box({ size: [w - 0.03, 0.53, 0.03], at: [0, 0.27, zf + 0.012], tex: M, color: c, faces: 'xXYyZ' });
  b.quad({ size: [0.46, 0.25], at: [0, 0.51, zf + 0.0285], color: 0x4c4844 }); b.quad({ size: [0.42, 0.21], at: [0, 0.51, zf + 0.03], color: 0x1a1614, seg: [2, 2], shade: (p, u, v) => 1 + v * 1.6 });
  b.tube([[-0.3, 0.755, zf + 0.028], [-0.29, 0.76, zf + 0.042], [0.29, 0.76, zf + 0.042], [0.3, 0.755, zf + 0.028]], 0.011, { sides: 5, color: 0xb8b8b0 });
  b.box({ size: [w - 0.03, 0.17, 0.028], at: [0, 0.075, zf + 0.012], tex: M, color: 0xe8e2d4, faces: 'xXYyZ' }); b.box({ size: [0.2, 0.014, 0.01], at: [0, 0.2, zf + 0.028], color: 0x8c8880 });
  b.surf(2, 3, (u, v) => [0.1 + (u - 0.5) * 0.17 + v * 0.008, 0.772 - v * 0.27, zf + 0.056 + Math.sin(u * 9) * 0.002], { w: 0.17, h: 0.3, tex: 'towel', color: 0xc87058, doubleSide: true });
  // kettle on the back-left ring... no: front-left, where someone was about to use it
  const K = [-0.18, 0.927, 0.12];
  b.lathe([[0.085, 0], [0.098, 0.03], [0.088, 0.085], [0.05, 0.12], [0.034, 0.124], [0.034, 0.13], [0, 0.136]], { sides: 10, at: K, color: 0x9c4034 });
  b.lathe([[0.012, 0], [0.012, 0.018], [0, 0.022]], { sides: 6, at: [K[0], K[1] + 0.134, K[2]], color: 0x241c18 });
  b.tube([[K[0] - 0.08, K[1] + 0.05, K[2] + 0.02], [K[0] - 0.135, K[1] + 0.09, K[2] + 0.03], [K[0] - 0.15, K[1] + 0.12, K[2] + 0.035]], (t) => lerp(0.02, 0.011, t), { sides: 5, color: 0x9c4034 });
  b.tube([[K[0] - 0.05, K[1] + 0.1, K[2]], [K[0] - 0.055, K[1] + 0.19, K[2]], [K[0], K[1] + 0.215, K[2]], [K[0] + 0.055, K[1] + 0.19, K[2]], [K[0] + 0.06, K[1] + 0.1, K[2]]], 0.009, { sides: 4, color: 0x241c18 });
  return finish(b.done({ ground: 0.3, name: 'stove' }));
}

export function fridge(rig, { on = false, open = 0 } = {}) {
  const g = new THREE.Group(); g.name = 'fridge';
  const M = 'metal_fridge', cream = 0xf6ecd2, w = 0.68, h = 1.66, zb = -0.34, zf = 0.23, split = 1.14, b = new Shaper(rig);
  // cabinet: rounded shoulders, hollow below the split
  const prof = rounded(w, h - 0.05, 0.06, { base: true, bottom: 0.01, steps: 2 }).map(([x, y]) => [x, y + 0.05]);
  b.extrude(prof, zf - zb, { at: [0, 0, (zf + zb) / 2], tex: M, color: dim(cream, 0.9), caps: 'b' });
  b.box({ size: [w - 0.06, 0.06, 0.5], at: [0, 0, 0], color: 0x24201e, faces: 'xXZ' }); for (let i = 0; i < 7; i++) b.quad({ size: [0.05, 0.03], at: [-0.24 + i * 0.08, 0.032, 0.252], color: 0x4a4440 });
  const lip = 0.045, y0 = 0.1, y1 = split - 0.03, x = w / 2, xi = x - lip, F = zf;
  const gasket = [[[-x, 0.05], [x, 0.05], [xi, y0], [-xi, y0]], [[x, 0.05], [x, split], [xi, y1], [xi, y0]], [[x, split], [-x, split], [-xi, y1], [xi, y1]], [[-x, split], [-x, 0.05], [-xi, y0], [-xi, y1]]];
  for (const q of gasket) b.face(q.map(([a, c]) => [a, c, F]), { w: 0.5, h: 0.05, color: 0xc8bea4 });
  b.poly(rounded(w, h - split, 0.06, { base: true, bottom: 0, steps: 2 }).map(([a, c]) => [a, c + split, F]), { color: 0x8a7f68 });
  g.add(b.done({ ground: 0.2 }));

  // doors: pillowy front, thick edge; handles on the right, hinges on the left against the wall
  const door = (s, hh, yHandle, hl) => {
    const T = 0.07;
    s.slab(w, hh, 0.05, T, { at: [w / 2, 0, -0.004], back: true, tex: M, color: cream, edge: { color: dim(cream, 0.92) }, seg: hh > 0.7 ? [4, 5] : [4, 2] });
    // handle: a chromed bow with a dark back plate
    s.quad({ size: [0.03, hl], at: [w - 0.075, yHandle, T + 0.019], color: 0x8a8272 });
    s.tube([[w - 0.075, yHandle - hl / 2, T + 0.016], [w - 0.075, yHandle - hl / 2 + 0.03, T + 0.05], [w - 0.075, yHandle + hl / 2 - 0.03, T + 0.05], [w - 0.075, yHandle + hl / 2, T + 0.016]], 0.013, { sides: 5, color: 0xd8d6cc });
  };
  const f = new Shaper(rig), fh = h - split - 0.01; door(f, fh, 0.17, 0.2);
  f.quad({ size: [0.16, 0.035], at: [0.17, fh - 0.09, 0.0885], color: 0xb09c70 }); f.quad({ size: [0.12, 0.008], at: [0.17, fh - 0.09, 0.0895], color: 0x5c5038 }); // name plate, worn blank
  const freezer = f.done(); freezer.position.set(-w / 2, split + 0.01, F); g.add(freezer);

  const hinge = new THREE.Group(); hinge.position.set(-w / 2, 0.055, F); g.add(hinge);
  const d = new Shaper(rig), dh = split - 0.06; door(d, dh, 0.88, 0.3);
  // inside of the door: white liner, two racks, one bottle
  d.box({ size: [w - 0.09, dh - 0.1, 0.02], at: [w / 2, 0.05, -0.004], faces: 'xXYyz', color: 0xe8e8dc, taper: 1 });
  for (const y of [0.2, 0.62]) d.box({ size: [w - 0.14, 0.07, 0.06], at: [w / 2, y, -0.04], faces: 'xXYzy', color: 0xd4dcd4 });
  d.lathe([[0.03, 0], [0.03, 0.12], [0.012, 0.17], [0.012, 0.2]], { sides: 7, at: [0.2, 0.25, -0.045], color: 0x9c5a30 });
  hinge.add(d.done({ ground: 0.12 }));
  // the painted patch of notes covers most of the door; one more has come loose and curls, under a magnet of its own
  const n = new Shaper(rig), nz = 0.0865;
  n.quad({ size: [0.56, 0.56], at: [w / 2 - 0.012, 0.735, nz], seg: [3, 3], tex: 'fridge_notes', color: cream });
  n.surf(1, 3, (u, v) => [0.19 + (u - 0.5) * 0.12 - v * 0.012, 0.42 - (1 - v) * 0.15, nz + 0.002 + (1 - v) ** 2 * 0.03], { tex: 'note_a', uv: 'fit', doubleSide: true });
  for (const [mx, my, c] of [[0.18, 0.41, 0xb84838], [0.44, 0.36, 0x4878a0], [0.485, 0.39, 0xd0a838]]) n.lathe([[0.017, 0], [0.013, 0.01], [0, 0.012]], { sides: 6, at: [mx, my, nz + 0.001], rot: [PI / 2, 0, 0], color: c });
  const notes = n.done(); hinge.add(notes);

  // interior, only drawn once the door moves
  const inside = new THREE.Group(); g.add(inside);
  const s = new Shaper(rig), zi = zb + 0.05, E = { emissive: 0.85 }, white = 0xf4f8e8;
  const lit = (p) => lerp(0.62, 1.06, smooth(y0, y1, p.y)) * lerp(0.8, 1, smooth(zi, F, p.z));
  s.face([[-xi, y0, zi], [xi, y0, zi], [xi, y1, zi], [-xi, y1, zi]], { w: 1, h: 1, seg: [2, 3], color: white, shade: lit, ...E });
  s.face([[-xi, y0, F], [-xi, y0, zi], [-xi, y1, zi], [-xi, y1, F]], { w: 1, h: 1, seg: [1, 3], color: 0xe4ecd8, shade: lit, ...E });
  s.face([[xi, y0, zi], [xi, y0, F], [xi, y1, F], [xi, y1, zi]], { w: 1, h: 1, seg: [1, 3], color: 0xe4ecd8, shade: lit, ...E });
  s.face([[-xi, y0, F], [xi, y0, F], [xi, y0, zi], [-xi, y0, zi]], { w: 1, h: 1, color: 0xd4dcc8, shade: lit, ...E });
  s.face([[-xi, y1, zi], [xi, y1, zi], [xi, y1, F], [-xi, y1, F]], { w: 1, h: 1, color: white, ...E });
  s.box({ size: [0.09, 0.035, 0.05], at: [0.12, y1 - 0.04, zi + 0.08], color: 0xfffbe0, ...E }); // the bulb
  const shelves = [0.42, 0.72];
  for (const y of shelves) { s.box({ size: [xi * 2, 0.012, F - zi - 0.04], at: [0, y, (F + zi) / 2 - 0.02], faces: 'YZy', color: 0xb8c8c0, ...E }); s.box({ size: [xi * 2, 0.016, 0.01], at: [0, y - 0.002, F - 0.04], faces: 'Z', color: 0x8ca09c, ...E }); }
  s.box({ size: [xi * 2 - 0.02, 0.17, F - zi - 0.05], at: [0, y0 + 0.01, (F + zi) / 2 - 0.02], faces: 'ZY', color: 0xc0d0c4, ...E }); s.box({ size: [0.16, 0.016, 0.012], at: [0, y0 + 0.13, F - 0.04], color: 0x8ca09c, ...E });
  // almost nothing to eat: a carton, half a jar, half a lemon
  s.box({ size: [0.085, 0.17, 0.085], at: [0.21, 0.732, -0.06], rot: [0, 0.3, 0], color: 0xe8e8e4, per: { Z: { color: 0x88a8c8 } }, ...E }); s.box({ size: [0.085, 0.05, 0.085], at: [0.21, 0.902, -0.06], rot: [0, 0.3, 0], taper: 0.15, color: 0xd8dcdc, ...E });
  s.lathe([[0.04, 0, 0x8c4838], [0.042, 0.05, 0x8c4838], [0.042, 0.08, 0xc8d0c4], [0.036, 0.09, 0xb0a060], [0.036, 0.11, 0xb0a060], [0, 0.112, 0xc8b870]], { sides: 8, at: [-0.2, 0.432, -0.08], ...E });
  s.lathe([[0, 0, 0xd8a828], [0.024, 0.012, 0xe4b830], [0.03, 0.032, 0xf0c838], [0.026, 0.0325, 0xf8f0c8], [0.023, 0.0325, 0xf4dc70], [0, 0.034, 0xf8e898]], { sides: 9, at: [0.15, 0.442, 0.06], rot: [0.5, 0, -0.2], ...E });
  const box = s.done(); inside.add(box);
  // the shelf of notes: stacked, leaning, one propped where the milk should be
  const ASPECT = { note_a: 0.8, note_b: 0.8, note_c: 1.43 };
  const p = new Shaper(rig), paper = (tex, at, rot, h) => p.quad({ size: [h * ASPECT[tex], h], at, rot, tex, emissive: 0.8, doubleSide: true });
  paper('note_a', [-0.15, 0.82, 0.03], [-0.3, 0.16, 0.05], 0.19); paper('note_b', [0.03, 0.812, 0.06], [-0.36, -0.12, -0.07], 0.175); paper('note_c', [-0.2, 0.735, 0.12], [-PI / 2 + 0.05, 0, 0.3], 0.1);
  paper('note_c', [0.02, 0.437, 0.09], [-PI / 2 + 0.04, 0, -0.3], 0.1); paper('note_a', [-0.06, 0.441, 0.04], [-PI / 2 + 0.03, 0, 0.7], 0.16);
  const inner = p.build(); inside.add(inner);

  const st = { powered: !!on, door01: -1, level: on ? 1 : 0 };
  const mats = [...box.children, ...inner.children], swing = (v) => { v = clamp(+v || 0); if (v === st.door01) return; st.door01 = v; hinge.rotation.y = -v * 1.62; inside.visible = v > 0.004; };
  const light = () => { for (const m of mats) glow(m, 0.85 * st.level, lerp(0.45, 1, st.level)); g.userData.glow = st.level * smooth(0, 0.4, st.door01); };
  swing(open); light();
  return finish(g, {
    states: { on: (v) => { st.powered = !!v; }, open: (v) => { swing(v); light(); } },
    parts: { door: hinge, notes, innerNotes: inner, freezer, inside },
    update(dt, t) {
      const to = st.powered ? 1 : 0; if (st.level !== to) { st.level += (to - st.level) * (1 - Math.exp(-dt / 0.08)); if (Math.abs(to - st.level) < 0.01) st.level = to; light(); }
      g.children[0].position.x = st.powered ? Math.sin(t * 50) * 0.0004 : 0; // compressor shiver, barely there
    },
  });
}

export function upper_cabinet(rig, { width = 0.8 } = {}) {
  const b = new Shaper(rig), C = 'cabinet', h = 0.72, d = 0.31, n = Math.max(1, Math.round(width / 0.4)), dw = width / n;
  b.box({ size: [width, h, d - 0.02], at: [0, 0, -0.01], tex: C, color: 0xc0b0a0, faces: 'xXYyzZ', ...EDGE });
  for (let i = 0; i < n; i++) {
    const x = -width / 2 + dw * (i + 0.5), s = i % 2 ? 1 : -1, w = dw - 0.02, tint = dim(0xffffff, 0.95 + rand(i + width) * 0.06);
    b.box({ size: [w, h - 0.03, 0.02], at: [x, 0.015, d / 2 - 0.01], tex: C, color: tint, faces: 'xXYyZ', ...EDGE, per: { Z: PANEL } });
    b.lathe([[0.007, 0], [0.016, 0.014], [0, 0.022]], { sides: 6, at: [x - s * (w / 2 - 0.035), 0.09, d / 2], rot: [PI / 2, 0, 0], color: 0x9c8450 });
  }
  return finish(b.done({ name: 'upper_cabinet' }));
}

export function microwave(rig, { on = false } = {}) {
  const b = new Shaper(rig), w = 0.5, h = 0.285, d = 0.38, zf = d / 2, P = 'plastic_beige';
  b.box({ size: [w, h - 0.015, d - 0.03], at: [0, 0.015, -0.012], tex: P, color: 0xe8dcc8, faces: 'xXYz' });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box({ size: [0.03, 0.016, 0.03], at: [x * 0.2, 0, z * 0.14], color: 0x201c1a, faces: 'xXzZ' });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.quad({ size: [0.12, 0.006], at: [s * 0.2505, 0.19 + i * 0.013, -0.05], rot: [0, s * PI / 2, 0], color: 0x5c5448 });
  b.box({ size: [w, h - 0.015, 0.03], at: [0, 0.015, zf - 0.02], tex: P, color: 0xf4e8d4, faces: 'xXYyZ' });
  b.box({ size: [0.345, h - 0.045, 0.014], at: [-0.068, 0.03, zf + 0.001], color: 0x383430, faces: 'xXYyZ', taper: 0.97 }); // door
  b.box({ size: [0.018, h - 0.075, 0.022], at: [0.089, 0.045, zf + 0.016], color: 0xd8ccb8 }); // handle
  b.box({ size: [0.075, 0.03, 0.01], at: [0.178, 0.028, zf - 0.002], color: 0xc4b8a4 }); // latch button
  const g = b.done({ name: 'microwave' });
  const s = new Shaper(rig); s.quad({ size: [0.118, 0.19], at: [0.178, 0.168, zf - 0.003], tex: 'microwave_panel', emissive: 0.4 }); g.add(s.build());
  const v = new Shaper(rig); v.quad({ size: [0.265, 0.17], at: [-0.075, 0.153, zf + 0.0095], seg: [2, 2], emissive: 1, color: 0xffc070, shade: (p, u, t) => 1 - Math.hypot(u - 0.5, t - 0.4) * 0.9 });
  const win = v.build().children[0]; g.add(win);
  const show = (k) => { glow(win, k, lerp(0.16, 1, k)); g.userData.glow = k; };
  show(on ? 1 : 0);
  return finish(g, { states: { on: (x) => show(x ? 1 : 0) }, parts: { window: win } });
}

export function kitchen_table(rig) {
  const b = new Shaper(rig), top = 0.745;
  b.extrude(rounded(1.2, 0.8, 0.08, { steps: 2 }), 0.032, { at: [0, top - 0.016, 0], rot: [-PI / 2, 0, 0], tex: 'wood_light', caps: 'fb', side: { color: 0xb8b4a8 } });
  b.box({ size: [1.0, 0.07, 0.6], at: [0, top - 0.1, 0], tex: 'wood_light', color: 0xb8a48c, faces: 'xXzZ' });
  for (const x of [-1, 1]) for (const z of [-1, 1]) { b.cylinder({ r: 0.02, rTop: 0.033, h: top - 0.03, sides: 6, at: [x * 0.52, 0, z * 0.33], rot: [z * -0.05, 0, x * 0.05], caps: '', tex: 'wood_light', color: 0xc8b49c }); }
  // a cereal bowl with the spoon still in it, a glass, salt; crumbs at one place, nothing at the other
  const y = top;
  b.quad({ size: [0.4, 0.28], at: [-0.33, y + 0.002, 0.02], rot: [-PI / 2, 0, 0.04], color: 0x9c6c58 }); b.quad({ size: [0.36, 0.24], at: [-0.33, y + 0.003, 0.02], rot: [-PI / 2, 0, 0.04], color: 0xc49c7c });
  b.lathe([[0.035, 0], [0.085, 0.052]], { sides: 10, at: [-0.33, y + 0.003, 0.02], color: 0x88a4b0 }); b.lathe([[0, 0.036, 0xe8e0c8], [0.072, 0.038, 0xd8c08c], [0.085, 0.052, 0xb8ccd0]], { sides: 10, at: [-0.33, y + 0.003, 0.02], inside: true });
  b.tube([[-0.31, y + 0.045, 0.03], [-0.27, y + 0.075, 0.075], [-0.235, y + 0.09, 0.11]], 0.006, { sides: 3, color: 0xd0d0c8 });
  b.lathe([[0.03, 0], [0.036, 0.1], [0.033, 0.1], [0.028, 0.045, 0xf0c080], [0, 0.045, 0xf0c080]], { sides: 8, at: [-0.12, y, -0.12], color: 0xb8d0cc });
  for (const [x, c] of [[0.08, 0xe8e4d8], [0.135, 0x5c4c40]]) b.lathe([[0.022, 0], [0.018, 0.06, 0xb8b8b0], [0.018, 0.075, 0xb8b8b0], [0, 0.08, 0xb8b8b0]], { sides: 7, at: [x, y, -0.03], color: c });
  b.box({ size: [0.26, 0.007, 0.34], at: [0.36, y, 0.06], rot: [0, -0.28, 0], color: 0xd8d0bc }); for (let i = 0; i < 6; i++) b.quad({ size: [i === 0 ? 0.2 : 0.09, i === 0 ? 0.03 : 0.012], at: [0.36 + (i === 0 ? 0.03 : i % 2 ? -0.02 : 0.085) + 0.0, y + 0.0085, i === 0 ? -0.06 : -0.0 + Math.floor((i - 1) / 2) * 0.035], rot: [-PI / 2, 0, -0.28], color: i === 0 ? 0x5c5850 : 0x9c968a }); // the paper
  return finish(b.done({ ground: 0.25, name: 'kitchen_table' }));
}

export function chair(rig) {
  const b = new Shaper(rig), W = 'wood_light', y = 0.44;
  // seat: slightly dished, wider at the front; sits facing +z
  const seat = [[-0.155, -0.17], [0.155, -0.17], [0.195, 0.13], [0.165, 0.19], [-0.165, 0.19], [-0.195, 0.13]];
  b.extrude(seat.map(([x, z]) => [x, -z]).reverse(), 0.032, { at: [0, y, 0], rot: [-PI / 2, 0, 0], tex: W, caps: 'fb', side: { color: 0xc8b49c } });
  b.surf(3, 3, (u, v) => { const z = lerp(0.15, -0.13, v), hw = lerp(0.155, 0.13, v), U = u * 2 - 1; return [U * hw, y + 0.018 + 0.022 * (1 - U ** 4) * (1 - (v * 2 - 1) ** 4), z]; }, { color: 0xa06c58, w: 0.3, h: 0.3 }); // tie-on cushion
  for (const s of [-1, 1]) {
    b.tube([[s * 0.185, 0, 0.185], [s * 0.15, y - 0.01, 0.14]], (t) => lerp(0.013, 0.02, t), { sides: 5, tex: W, color: 0xd8c4ac });
    b.tube([[s * 0.175, 0, -0.2], [s * 0.14, y - 0.01, -0.14]], (t) => lerp(0.013, 0.02, t), { sides: 5, tex: W, color: 0xd0bca4 });
    b.tube([[s * 0.14, y, -0.145], [s * 0.155, 0.68, -0.18], [s * 0.165, 0.86, -0.21]], (t) => lerp(0.018, 0.013, t), { sides: 5, tex: W, color: 0xe4d0b8 });
    b.tube([[s * 0.172, 0.17, 0.168], [s * 0.162, 0.17, -0.183]], 0.009, { sides: 4, tex: W, color: 0xc4b098, caps: false });
  }
  b.tube([[-0.167, 0.2, -0.0], [0.167, 0.2, 0.0]], 0.009, { sides: 4, tex: W, color: 0xc4b098, caps: false });
  // back: curved top rail, spindles
  b.surf(4, 1, (u, v) => { const U = u * 2 - 1; return [U * 0.185, 0.79 + v * (0.09 + 0.02 * (1 - U * U)), -0.186 - 0.02 * (1 - U * U)]; }, { w: 0.4, h: 0.1, tex: W, color: 0xf0dcc4 });
  b.surf(4, 1, (u, v) => { const U = 1 - u * 2; return [U * 0.185, 0.79 + v * (0.09 + 0.02 * (1 - U * U)), -0.206 - 0.02 * (1 - U * U)]; }, { w: 0.4, h: 0.1, tex: W, color: 0xe0ccb4 });
  b.surf(4, 1, (u, v) => { const U = u * 2 - 1; return [U * 0.185, 0.88 + 0.02 * (1 - U * U), -0.186 - 0.02 * (1 - U * U) - v * 0.02]; }, { w: 0.4, h: 0.02, tex: W });
  for (let i = -2; i <= 2; i++) b.tube([[i * 0.05, y + 0.01, -0.15], [i * 0.062, 0.8, -0.205]], 0.0085, { sides: 4, tex: W, color: 0xdcc8b0, caps: false });
  return finish(b.done({ ground: 0.18, name: 'chair' }));
}

/** Where a third chair used to stand: four dents in the lino, and the scrapes of it being pushed in and out. */
export function chair_marks(rig) {
  const b = new Shaper(rig), flat = (x, z, w, d, color, turn = 0) => b.quad({ size: [w, d], at: [x, 0, z], rot: [-PI / 2, 0, turn], color });
  for (const [x, z, L, turn] of [[-0.185, 0.185, 0.2, 0.08], [0.185, 0.185, 0.24, -0.05], [-0.175, -0.2, 0.15, 0.12], [0.175, -0.2, 0.18, -0.1]]) {
    flat(x + 0.004, z - L / 2, 0.014, L, 0xa08866, turn); flat(x + 0.022, z - L * 0.4, 0.007, L * 0.7, 0xb09a78, turn * 2);
    b.cylinder({ r: 0.028, h: 0.001, sides: 8, at: [x, 0, z], color: 0x8a7050 }); b.cylinder({ r: 0.017, h: 0.002, sides: 6, at: [x, 0, z], color: 0x54402e });
  }
  return finish(b.done({ name: 'chair_marks' }));
}
