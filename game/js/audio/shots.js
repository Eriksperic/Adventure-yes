// One-shots: small things under your hands and feet. Each recipe draws a short mono sound into an array (24 kHz, peak 1).
// `peak` is how loud it is meant to be, `takes` how many different versions are made.
import { SR, seconds, finish, mode, puff, creak, white, pink, sweepBand, biquad, level, between } from './dsp.js';

const TAU = Math.PI * 2;
const smooth = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
/** Add noise shaped by amp(t) and coloured by a moving band. */
function swish(out, r, at, dur, { band, q = 0.8, amp, colour = pink }) {
  const x = sweepBand(level(colour(Math.floor(dur * SR), r), 0.3), band, q), start = Math.floor(at * SR);
  for (let i = 0; i < x.length && start + i < out.length; i++) out[start + i] += x[i] * amp(i / SR);
}
/** A slow bell shape from 0 to 1 and back over `dur`. */
const hill = (dur, k = 1) => (t) => Math.sin(Math.PI * Math.min(1, t / dur)) ** k;

const HINGE = [[310, 0.02, 0.8], [540, 0.014, 0.6], [905, 0.009, 0.4], [1480, 0.005, 0.18]];
const WOOD = [[128, 0.035, 0.5], [242, 0.035, 1], [395, 0.022, 0.6], [660, 0.011, 0.3]];
const latch = (x, r, at, amp) => { mode(x, at, between(r, 1500, 1700), 0.008, 0.35 * amp); mode(x, at, between(r, 830, 900), 0.013, 0.5 * amp); mode(x, at + 0.012, 430, 0.018, 0.5 * amp); puff(x, r, at, { decay: 0.003, lo: 400, hi: 3000, amp: 0.5 * amp }); };
const knock = (x, r, at, modes, amp, attack = 0.002) => { for (const [f, d, g] of modes) mode(x, at, f * between(r, 0.96, 1.04), d, g * amp, { attack }); };
const jars = (x, r, at, n, amp) => { for (let i = 0; i < n; i++) { const f = between(r, 1250, 2300), t = at + r() * 0.22; mode(x, t, f, 0.022, amp * between(r, 0.3, 1)); mode(x, t, f * 1.51, 0.012, amp * 0.3); } };

export const SHOTS = {
  step_carpet: { peak: 0.075, takes: 5, make(r) { // heel, then the rest of the foot
    const x = seconds(0.34);
    puff(x, r, 0, { attack: 0.012, decay: 0.028, lo: 180, hi: 560, amp: 1 }); mode(x, 0.006, between(r, 125, 145), 0.022, 0.16, { attack: 0.008 });
    puff(x, r, between(r, 0.075, 0.1), { attack: 0.02, decay: 0.032, lo: 220, hi: 1000, amp: 0.6 });
    puff(x, r, 0.05, { attack: 0.05, decay: 0.03, lo: 900, hi: 2600, amp: 0.12 });
    return finish(x, { hi: 2600 });
  } },
  step_lino: { peak: 0.08, takes: 5, make(r) {
    const x = seconds(0.3);
    puff(x, r, 0, { attack: 0.004, decay: 0.016, lo: 120, hi: 900, amp: 1 }); mode(x, 0.003, between(r, 180, 215), 0.026, 0.55, { attack: 0.003 }); mode(x, 0.003, between(r, 410, 460), 0.012, 0.3);
    puff(x, r, between(r, 0.08, 0.1), { attack: 0.007, decay: 0.016, lo: 200, hi: 1500, amp: 0.45 });
    puff(x, r, 0.13, { attack: 0.03, decay: 0.012, lo: 1000, hi: 2600, amp: 0.1 }); // the sole letting go
    return finish(x, { hi: 3000 });
  } },
  step_tile: { peak: 0.08, takes: 5, make(r) {
    const x = seconds(0.28);
    puff(x, r, 0, { attack: 0.002, decay: 0.009, lo: 200, hi: 2200, amp: 1 }); mode(x, 0.001, between(r, 300, 350), 0.02, 0.6, { attack: 0.002 }); mode(x, 0.001, between(r, 1050, 1250), 0.007, 0.3);
    puff(x, r, between(r, 0.07, 0.09), { attack: 0.004, decay: 0.01, lo: 300, hi: 2400, amp: 0.5 });
    return finish(x, { hi: 3800 });
  } },
  switch: { peak: 0.2, takes: 4, make(r) {
    const x = seconds(0.2), gap = between(r, 0.011, 0.017);
    for (const [t, a] of [[0.002, 0.45], [0.002 + gap, 1]]) { puff(x, r, t, { decay: 0.0022, lo: 500, hi: 4500, amp: 0.7 * a }); mode(x, t, between(r, 1750, 1950), 0.006, 0.4 * a); mode(x, t, between(r, 920, 1020), 0.011, 0.6 * a); mode(x, t, 380, 0.02, 0.6 * a); }
    return finish(x, { hi: 5000 });
  } },
  faucet_squeak: { peak: 0.1, takes: 4, make(r) { // a dry washer: the note slips about, never settles
    const x = seconds(0.55), base = between(r, 560, 680), wob = r() * TAU, dur = between(r, 0.3, 0.42);
    let ph = 0;
    for (let i = 0; i < dur * SR; i++) {
      const t = i / SR, u = t / dur, f = base * (1 + 0.22 * u + 0.05 * Math.sin(TAU * 9 * t + wob) + 0.03 * Math.sin(TAU * 23 * t));
      ph += (TAU * f) / SR;
      const grip = 0.35 + 0.65 * smooth(0.5 + Math.sin(TAU * 13 * t + wob * 2) * 0.9);
      x[i] += (Math.sin(ph) + 0.35 * Math.sin(2 * ph) + 0.12 * Math.sin(3 * ph)) * Math.sin(Math.PI * u) ** 0.7 * grip * 0.6;
    }
    swish(x, r, 0, dur, { band: () => 1500, amp: (t) => 0.7 * hill(dur)(t) });
    knock(x, r, dur * 0.95, [[420, 0.016, 0.5], [890, 0.009, 0.4]], 0.5);
    return finish(x, { hi: 3600 });
  } },
  fridge_open: { peak: 0.2, takes: 3, make(r) { // the rubber seal lets go, bottles remember it
    const x = seconds(0.95);
    puff(x, r, 0, { attack: 0.03, decay: 0.012, lo: 250, hi: 1400, amp: 0.7 });
    knock(x, r, 0.05, [[110, 0.035, 0.5], [245, 0.035, 0.9], [430, 0.022, 0.6]], 0.9, 0.004);
    swish(x, r, 0.06, 0.6, { band: (t) => 420 + 500 * t, amp: (t) => 0.55 * Math.exp(-t / 0.16) * smooth(t / 0.03) });
    jars(x, r, 0.16, 5, 0.09);
    return finish(x, { hi: 4000 });
  } },
  fridge_close: { peak: 0.24, takes: 3, make(r) {
    const x = seconds(0.85);
    swish(x, r, 0, 0.12, { band: () => 500, amp: (t) => 0.3 * smooth(t / 0.1) });
    knock(x, r, 0.1, [[98, 0.045, 0.6], [225, 0.045, 1], [365, 0.032, 0.75], [610, 0.014, 0.3]], 1, 0.004);
    puff(x, r, 0.1, { attack: 0.004, decay: 0.022, lo: 120, hi: 900, amp: 0.8 });
    jars(x, r, 0.13, 7, 0.1);
    return finish(x, { hi: 3800 });
  } },
  drawer: { peak: 0.15, takes: 3, make(r) {
    const x = seconds(1.0), dur = between(r, 0.5, 0.62);
    swish(x, r, 0, dur, { band: (t) => 300 + 260 * smooth(t / dur), q: 0.7, amp: (t) => hill(dur, 0.6)(t) * 0.7 });
    creak(x, r, 0.02, dur - 0.04, { rate: (u) => 55 + 45 * Math.sin(Math.PI * u), modes: [[260, 0.012, 0.7], [470, 0.008, 0.5], [820, 0.005, 0.25]], amp: 0.28 });
    knock(x, r, dur, WOOD, 0.6);
    puff(x, r, dur, { attack: 0.002, decay: 0.012, lo: 150, hi: 1400, amp: 0.5 });
    return finish(x, { hi: 3000 });
  } },
  door_open: { peak: 0.17, takes: 3, make(r) {
    const x = seconds(1.9), base = between(r, 24, 30);
    latch(x, r, 0.01, 0.8);
    creak(x, r, 0.22, 1.35, { rate: (u) => base + 26 * Math.sin(Math.PI * u * 1.15) + 6 * Math.sin(u * 17), modes: HINGE, amp: 0.4, shape: (u) => Math.sin(Math.PI * u) ** 0.8 * (0.6 + 0.4 * Math.sin(u * 11 + base)) });
    swish(x, r, 0.15, 1.5, { band: (t) => 260 + 120 * t, amp: (t) => 0.3 * hill(1.5)(t) });
    return finish(x, { hi: 3000 });
  } },
  door_close: { peak: 0.24, takes: 3, make(r) {
    const x = seconds(0.9);
    swish(x, r, 0, 0.2, { band: () => 320, amp: (t) => 0.35 * smooth(t / 0.18) });
    knock(x, r, 0.19, WOOD, 0.9, 0.004); mode(x, 0.19, 88, 0.05, 0.4, { attack: 0.005 });
    puff(x, r, 0.19, { attack: 0.004, decay: 0.03, lo: 90, hi: 700, amp: 0.7 });
    latch(x, r, between(r, 0.225, 0.245), 0.55);
    return finish(x, { hi: 3400 });
  } },
  door_rattle: { peak: 0.17, takes: 3, make(r) { // locked, or only stuck
    const x = seconds(0.9);
    let t = 0.01;
    for (const a of [0.9, 0.6, 1, 0.45]) { latch(x, r, t, 0.6 * a); knock(x, r, t + 0.008, WOOD, 0.4 * a, 0.004); t += between(r, 0.075, 0.19); }
    return finish(x, { hi: 3200 });
  } },
  paper: { peak: 0.13, takes: 4, make(r) {
    const x = seconds(0.6);
    for (let i = 0; i < 46; i++) { const t = (r() ** 0.8) * 0.42; puff(x, r, t, { attack: 0.001, decay: between(r, 0.001, 0.005), lo: between(r, 500, 1100), hi: between(r, 1500, 3200), amp: between(r, 0.1, 1) * Math.sin(Math.PI * (0.1 + (0.85 * t) / 0.42)) }); }
    swish(x, r, 0, 0.5, { band: (t) => 900 + 900 * Math.sin(t * 9), q: 0.6, amp: (t) => 0.3 * hill(0.5)(t) });
    return finish(x, { lo: 220, hi: 3000 });
  } },
  photo_flip: { peak: 0.14, takes: 4, make(r) { // stiff card, a flick, set in the hand again
    const x = seconds(0.45);
    swish(x, r, 0, 0.17, { band: (t) => 700 + 6500 * t, q: 0.7, amp: (t) => 0.5 * hill(0.17)(t) });
    const at = between(r, 0.15, 0.18);
    mode(x, at, between(r, 340, 390), 0.018, 0.6, { attack: 0.001 }); mode(x, at, between(r, 760, 850), 0.01, 0.4);
    puff(x, r, at, { decay: 0.006, lo: 400, hi: 3200, amp: 0.7 }); puff(x, r, at + 0.09, { attack: 0.01, decay: 0.015, lo: 300, hi: 1800, amp: 0.2 });
    return finish(x, { hi: 4600 });
  } },
  tv_on: { peak: 0.2, takes: 2, make(r) { // knob, coil, and static gathering on the glass
    const x = seconds(1.3);
    knock(x, r, 0.005, [[300, 0.018, 0.7], [760, 0.01, 0.5], [1500, 0.005, 0.25]], 0.9);
    for (const [k, a] of [[1, 0.28], [2, 0.5], [3, 0.26], [4, 0.18]]) mode(x, 0.05, 119 * k, 0.16, a, { attack: 0.02 });
    for (let i = 0; i < 38; i++) { const t = 0.12 + r() ** 1.6 * 0.9; puff(x, r, t, { decay: 0.0015, lo: 900, hi: 4200, amp: 0.25 * r() * Math.exp(-t * 2) }); }
    return finish(x, { hi: 4600 });
  } },
  tv_off: { peak: 0.2, takes: 2, make(r) { // the picture falls into a dot
    const x = seconds(1.1);
    knock(x, r, 0.005, [[260, 0.02, 0.8], [690, 0.01, 0.5], [1400, 0.005, 0.25]], 1);
    let ph = 0;
    for (let i = 0; i < 0.5 * SR; i++) { const t = i / SR; ph += (TAU * (1700 * Math.exp(-t / 0.07) + 150)) / SR; x[i] += 0.16 * Math.sin(ph) * smooth(t / 0.01) * Math.exp(-t / 0.09); }
    for (let i = 0; i < 26; i++) { const t = 0.08 + r() ** 1.8 * 0.8; puff(x, r, t, { decay: 0.0014, lo: 900, hi: 3800, amp: 0.2 * r() * Math.exp(-t * 3) }); }
    return finish(x, { hi: 4200 });
  } },
  machine_beep: { peak: 0.1, takes: 2, make(r) { // through a worn little speaker, a touch flat
    const x = seconds(0.6), f = between(r, 925, 940);
    for (let i = 0; i < 0.5 * SR; i++) { const t = i / SR, w = TAU * f * t + 0.6 * Math.sin(TAU * 5.3 * t); x[i] = Math.tanh(1.5 * Math.sin(w)) * smooth(t / 0.012) * smooth((0.47 - t) / 0.05); }
    biquad(x, 'bandpass', 900, 0.8);
    swish(x, r, 0, 0.55, { band: () => 1300, q: 0.5, amp: (t) => 0.12 * hill(0.55, 0.4)(t) });
    return finish(x, { lo: 300, hi: 2800 });
  } },
  machine_tape: { peak: 0.13, takes: 2, make(r) { // heads drop, wheels take up the slack, then only tape
    const x = seconds(2.4), dur = 2.3;
    knock(x, r, 0.01, [[215, 0.03, 0.8], [480, 0.016, 0.7], [1050, 0.008, 0.4]], 1); puff(x, r, 0.01, { decay: 0.006, lo: 300, hi: 2500, amp: 0.6 });
    knock(x, r, 0.13, [[330, 0.014, 0.5], [900, 0.007, 0.3]], 0.6);
    let ph = 0;
    for (let i = 0; i < dur * SR; i++) {
      const t = i / SR, f = 118 * (0.45 + 0.55 * smooth((t - 0.12) / 0.4)) * (1 + 0.006 * Math.sin(TAU * 4.3 * t)), a = smooth((t - 0.12) / 0.3) * smooth((dur - t) / 0.7);
      ph += (TAU * f) / SR;
      x[i] += 0.1 * a * (Math.sin(2 * ph) + 0.7 * Math.sin(3 * ph + 1) + 0.6 * Math.sin(5 * ph + 2) + 0.25 * Math.sin(8 * ph));
    }
    swish(x, r, 0.15, dur - 0.15, { band: () => 1700, q: 0.4, amp: (t) => 0.42 * smooth(t / 0.4) * smooth((dur - 0.15 - t) / 0.8), colour: white });
    return finish(x, { hi: 3600 });
  } },
  bed_creak: { peak: 0.13, takes: 4, make(r) { // cloth, then a few tired springs
    const x = seconds(1.3);
    swish(x, r, 0, 0.7, { band: () => 480, q: 0.5, amp: (t) => 0.5 * hill(0.7, 1.5)(t) });
    for (let i = 0; i < 3; i++) {
      const f = between(r, 210, 330), at = 0.08 + i * between(r, 0.17, 0.27);
      creak(x, r, at, between(r, 0.16, 0.3), { rate: (u) => 34 + 30 * u + i * 9, modes: [[f, 0.045, 0.6], [f * 1.47, 0.03, 0.5], [f * 2.76, 0.018, 0.3], [f * 4.1, 0.008, 0.1]], amp: between(r, 0.18, 0.36) });
    }
    return finish(x, { hi: 2600 });
  } },
  wipe_glass: { peak: 0.13, takes: 3, make(r) { // two passes of a sleeve, with a little drag
    const x = seconds(1.15);
    for (const [at, dur, a] of [[0, 0.46, 1], [between(r, 0.5, 0.56), 0.42, 0.75]]) {
      swish(x, r, at, dur, { band: (t) => 700 + 900 * Math.sin((Math.PI * t) / dur), q: 0.7, amp: (t) => 0.7 * a * hill(dur)(t) });
      const f = between(r, 610, 700); let ph = 0;
      const n = Math.floor(dur * SR), s = Math.floor(at * SR);
      for (let i = 0; i < n && s + i < x.length; i++) { const t = i / SR, u = t / dur; ph += (TAU * f * (1 + 0.3 * u + 0.04 * Math.sin(TAU * 17 * t))) / SR; x[s + i] += 0.07 * a * Math.sin(ph) * smooth((u - 0.45) * 4) * smooth((1 - u) * 5); }
    }
    return finish(x, { lo: 180, hi: 3800 });
  } },
  ui_move: { peak: 0.08, takes: 3, make(r) {
    const x = seconds(0.09);
    mode(x, 0.001, 520, 0.008, 0.8, { attack: 0.002 }); mode(x, 0.001, 1130, 0.004, 0.3); puff(x, r, 0, { decay: 0.002, lo: 400, hi: 2500, amp: 0.4 });
    return finish(x, { hi: 3000 });
  } },
  ui_select: { peak: 0.1, takes: 3, make(r) {
    const x = seconds(0.24);
    mode(x, 0.002, 236, 0.035, 0.9, { attack: 0.004 }); mode(x, 0.002, 415, 0.018, 0.5, { attack: 0.003 }); puff(x, r, 0, { attack: 0.002, decay: 0.008, lo: 200, hi: 1800, amp: 0.6 });
    return finish(x, { hi: 2600 });
  } },
  fragment: { peak: 0.16, takes: 3, make(r) { // a room breathing in, and slowly out. Air only: no note to hold on to.
    const x = seconds(3.4), dur = 3.3, env = (t) => (t < 1.15 ? smooth(t / 1.15) ** 1.4 : (1 - smooth((t - 1.15) / (dur - 1.15))) ** 1.3);
    const top = between(r, 780, 980);
    swish(x, r, 0, dur, { band: (t) => 260 + top * env(t), q: 0.55, amp: (t) => env(t) });
    swish(x, r, 0, dur, { band: (t) => 190 + 180 * env(t), q: 0.7, amp: (t) => 0.8 * env(t) ** 0.7 });
    swish(x, r, 0.35, dur - 0.35, { band: (t) => 1700 + 500 * Math.sin(t * 2.1), q: 0.8, amp: (t) => 0.16 * env(t + 0.35) ** 2 });
    return finish(x, { hi: 3200, drive: 0.6 });
  } },
};
