// The voice of each appliance.
//
// build(v, mem, fresh) wires up nodes in the Scope `v` and returns { wind(t), pump(until)? }.
//   mem    survives while the emitter is out of earshot, so the fridge's cycle carries on behind your back
//   fresh  true when it was just switched on: start in character instead of already running
//   wind   switch off in character; returns how many seconds that takes
//   pump   schedule everything that happens before `until` (called a few times a second, never after wind)
import { between } from './dsp.js';

const to = (param, value, t, tau) => param.setTargetAtTime(value, t, tau);

function fridge(v, mem, fresh) {
  const { r, now } = v, body = v.gain(1, v.out);
  const running = () => between(r, 140, 260), resting = () => between(r, 55, 115), SPEED = 59.72;
  if (mem.next === undefined || fresh) { mem.on = true; mem.next = now + between(r, 80, 150); }
  while (mem.next < now) { mem.on = !mem.on; mem.next += mem.on ? running() : resting(); }

  // The electrics never stop: a faint mains hum, always there.
  const mains = v.gain(0.2, body);
  v.osc('mains', 60, mains);
  v.drift(mains.gain, 0.05, 53);

  // The compressor: two copies a hair apart so the hum breathes, plus gas moving in the pipes behind it.
  const comp = v.gain(mem.on && !fresh ? 1 : 0, body), shake = v.gain(1, comp);
  const warm = v.filter('lowpass', 850, 0.5, shake);
  const motors = [v.osc('compressor', SPEED, v.gain(0.75, warm)), v.osc('compressor', SPEED + 0.11, v.gain(0.35, warm))];
  for (const m of motors) v.drift(m.detune, 7, 47);
  v.drift(shake.gain, 0.13, 31);
  const gas = v.gain(0.42, shake), gasTone = v.filter('bandpass', 560, 0.8, gas);
  v.noise('pink', 0.9, gasTone);
  v.drift(gas.gain, 0.16, 23); v.drift(gasTone.frequency, 130, 37);

  const lurch = (t, n, depth, gap) => { // the whole box shivers, slower and weaker each time
    for (let i = 0; i < n; i++) {
      const fade = 1 - i / n;
      to(shake.gain, 1 + depth * fade, t, 0.018); to(shake.gain, 1 - depth * fade * 0.8, t + gap * 0.45, 0.03);
      t += gap * between(r, 0.9, 1.1); gap *= 1.16;
    }
    to(shake.gain, 1, t, 0.1);
    return t;
  };
  const go = (t) => {
    v.hit('relay', t, 0.16);
    for (const m of motors) { m.frequency.setValueAtTime(SPEED * 0.6, t); to(m.frequency, SPEED, t + 0.02, 0.16); }
    to(comp.gain, 1, t + 0.03, 0.22);
    lurch(t + 0.1, 4, 0.35, 0.1);
  };
  const halt = (t) => {
    v.hit('relay', t, 0.12);
    for (const m of motors) to(m.frequency, SPEED * 0.62, t + 0.05, 0.55);
    const end = lurch(t + 0.08, 8, 0.8, 0.1);
    to(comp.gain, 0, t + 0.35, 0.2);
    v.hit('thunk', end - 0.12, 0.3);
    v.hit('tink', end + between(r, 1, 2.2), 0.035); // metal cooling
    v.hit('tink', end + between(r, 3, 6), 0.02);
  };
  if (fresh) go(now + 0.05);
  return {
    pump(until) {
      while (mem.next < until) {
        const t = Math.max(mem.next, v.ctx.currentTime + 0.01);
        mem.on = !mem.on;
        if (mem.on) go(t); else halt(t);
        mem.next = t + (mem.on ? running() : resting());
      }
    },
    wind(t) {
      if (mem.on) halt(t);
      to(mains.gain, 0, t + 0.5, 0.35); to(body.gain, 0, t + 2.2, 0.4);
      mem.next = undefined;
      return 6;
    },
  };
}

function ceiling_fan(v, mem, fresh) {
  const { r, now } = v, SPEED = 0.78; // turns a second: five blades, so about four soft whooshes
  const body = v.gain(fresh ? 0 : 1, v.out), rate = fresh ? 0.05 : SPEED, offset = r() * 0.9;
  const air = v.gain(0.3, body), tone = v.filter('lowpass', 430, 0.4, air), cut = v.filter('highpass', 170, 0.5, tone);
  v.noise('pink', 1, cut);
  const blades = v.loop(v.bank.buffer('rev:ceilingAir'), rate, offset, v.gain(1.5, air.gain), v.gain(620, tone.frequency));
  v.drift(air.gain, 0.1, 29); v.drift(blades.playbackRate, 0.012, 61);
  // The rod is not quite straight: a tiny tick once a turn, that comes and goes.
  const gate = v.gain(0, v.gain(2.6, body)), often = v.gain(0.5, gate.gain);
  const ticks = v.loop(v.bank.buffer('rev:ceilingTick'), rate, offset, often);
  v.drift(often.gain, 0.5, 71);
  v.noise('white', 1, v.filter('bandpass', 1250, 2.2, gate));
  const hum = v.gain(0.1, body), motor = v.osc('mains', 60, hum);
  v.drift(hum.gain, 0.03, 43);
  if (fresh) { for (const s of [blades, ticks]) to(s.playbackRate, SPEED, now, 1.6); to(body.gain, 1, now, 1.3); }
  return {
    wind(t) {
      for (const s of [blades, ticks]) to(s.playbackRate, 0.06, t, 2);
      to(hum.gain, 0, t, 0.12); to(motor.frequency, 52, t, 1);
      to(body.gain, 0, t + 0.3, 1.7);
      return 10;
    },
  };
}

function stand_fan(v, mem, fresh) {
  const { r, now } = v, body = v.gain(fresh ? 0 : 1, v.out);
  // It turns its head: louder and brighter when it faces you, about every ten seconds.
  const sway = v.gain(0.8, body), SWAY = 0.098, head = v.filter('lowpass', 1300, 0.3, sway);
  v.lfo(sway.gain, 0.24, SWAY); v.lfo(head.frequency, 480, SWAY);
  const air = v.gain(0.95, head), low = v.filter('highpass', 190, 0.5, air);
  v.noise('pink', 1, low);
  v.noise('white', 0.8, v.filter('bandpass', 820, 0.6, v.gain(0.3, air)));
  v.drift(air.gain, 0.14, 13);
  const blades = v.loop(v.bank.buffer('rev:standAir'), 17, 0, v.gain(0.16, air.gain)); // flutter of the blades, felt more than heard
  const hum = v.gain(0.16, sway), motor = v.osc('fanMotor', 116.4, hum), second = v.osc('fanMotor', 116.7, v.gain(0.4, hum));
  v.drift(motor.detune, 9, 19); v.drift(hum.gain, 0.045, 27);
  if (fresh) {
    motor.frequency.setValueAtTime(50, now); second.frequency.setValueAtTime(50, now);
    to(motor.frequency, 116.4, now, 0.7); to(second.frequency, 116.7, now, 0.75); to(body.gain, 1, now, 0.8);
    blades.playbackRate.setValueAtTime(3, now); to(blades.playbackRate, 17, now, 0.8);
  }
  let turn = now + 0.25 / SWAY;
  return {
    pump(until) { // the gearbox knocks softly at each end of the sweep
      for (; turn < until; turn += 0.5 / SWAY) if (turn > v.ctx.currentTime) v.hit('relay', turn + between(r, 0, 0.1), between(r, 0.012, 0.03), 0.8, body);
    },
    wind(t) {
      to(motor.frequency, 34, t, 1.3); to(second.frequency, 33, t, 1.35); to(blades.playbackRate, 1, t, 1.2);
      to(hum.gain, 0.05, t, 0.4); to(head.frequency, 350, t, 1); to(body.gain, 0, t + 0.15, 1.05);
      return 7;
    },
  };
}

function exhaust_fan(v, mem, fresh) {
  const { now } = v, body = v.gain(fresh ? 0 : 1, v.out), SPEED = 23;
  // A small motor in a tin box in the ceiling: everything passes through the box.
  const box = v.gain(1, body), src = v.gain(1);
  for (const [f, q, g] of [[285, 2.2, 0.75], [470, 2.8, 0.7], [830, 3.2, 0.42], [1500, 2, 0.14]]) src.connect(v.filter('bandpass', f, q, v.gain(g, box)));
  const air = v.gain(1.3, src);
  v.noise('pink', 1, air); v.drift(air.gain, 0.2, 11);
  const hum = v.gain(0.5, src), motor = v.osc('exhaustMotor', 117.6, hum);
  v.drift(motor.detune, 12, 9); v.drift(hum.gain, 0.1, 17);
  // A loose grille. The rattle settles, then finds itself again.
  const gate = v.gain(0, v.gain(5, box)), depth = v.gain(0.55, gate.gain);
  const turns = v.loop(v.bank.buffer('rev:rattle'), SPEED, 0, depth);
  v.drift(depth.gain, 0.5, 19); v.drift(turns.playbackRate, 1.1, 14);
  v.noise('white', 0.7, v.filter('bandpass', 1050, 1.1, gate));
  if (fresh) { motor.frequency.setValueAtTime(55, now); to(motor.frequency, 117.6, now, 0.35); turns.playbackRate.setValueAtTime(6, now); to(turns.playbackRate, SPEED, now, 0.35); to(body.gain, 1, now, 0.3); }
  return {
    wind(t) {
      to(motor.frequency, 30, t, 0.8); to(turns.playbackRate, 2.5, t, 0.7);
      to(hum.gain, 0.15, t, 0.3); to(air.gain, 0.3, t, 0.4); to(body.gain, 0, t + 0.5, 0.6);
      return 5;
    },
  };
}

function tv(v, mem, fresh) {
  const { now } = v, hiss = v.gain(fresh ? 0 : 1, v.out);
  const cone = v.filter('peaking', 750, 0.7, hiss); cone.gain.value = 5; // the little speaker in the cabinet
  const soft = v.filter('lowpass', 2000, 0.3, cone), snow = v.gain(0.75, v.filter('highpass', 380, 0.5, soft));
  v.noise('white', 1, snow); v.noise('pink', 0.83, v.gain(0.6, snow));
  v.drift(snow.gain, 0.12, 7); v.drift(soft.frequency, 450, 26);
  const buzz = v.gain(0.045, hiss); v.osc('mains', 60, buzz);
  // The line whistle. The real one is up at 15.7 kHz; this is an octave down and far below the hiss.
  const flyback = v.gain(fresh ? 0 : 0.0032, v.out), whistle = v.osc('sine', 7867, flyback);
  v.drift(whistle.detune, 3, 33);
  if (fresh) { whistle.frequency.setValueAtTime(5200, now); to(whistle.frequency, 7867, now, 0.18); to(flyback.gain, 0.0032, now, 0.25); to(hiss.gain, 1, now + 0.7, 0.45); }
  return {
    wind(t) {
      to(hiss.gain, 0, t, 0.035);
      to(whistle.frequency, 4300, t, 0.7); to(flyback.gain, 0, t + 0.1, 0.35);
      return 2.6;
    },
  };
}

function faucet(v, mem, fresh) {
  const { r, now } = v, stream = v.gain(fresh ? 0 : 1, v.out);
  const top = v.filter('lowpass', 3400, 0.3, stream);
  const basin = v.filter('peaking', 520, 1.1, top); basin.gain.value = 4; // steel sink underneath
  const splash = v.gain(0.6, basin);
  v.noise('water', 1, splash); v.noise('water', 0.79, v.gain(0.75, splash));
  v.drift(splash.gain, 0.13, 9);
  const rush = v.gain(0.42, basin), jet = v.filter('bandpass', 1400, 0.5, rush);
  v.noise('pink', 1, jet); v.drift(jet.frequency, 220, 12);
  if (fresh) { to(stream.gain, 1, now, 0.16); top.frequency.setValueAtTime(900, now); to(top.frequency, 3400, now, 0.3); }
  return {
    wind(t) { // it thins to a thread, then lets go of a few last drops
      to(rush.gain, 0, t, 0.12); to(splash.gain, 0.25, t, 0.18); to(top.frequency, 1500, t, 0.2); to(stream.gain, 0, t + 0.35, 0.14);
      let at = t + 0.95, gap = 0.34;
      for (let i = 0; i < 6; i++) { v.hit('plip', at, 0.2 * 0.82 ** i, between(r, 0.88, 1.15)); at += gap * between(r, 0.8, 1.25); gap *= 1.65; }
      return at - t + 0.3;
    },
  };
}

function fluorescent(v, mem, fresh) {
  const { r, now } = v, body = v.gain(fresh ? 0 : 1, v.out), soft = v.filter('lowpass', 1500, 0.3, body);
  const buzz = v.gain(0.6, soft);
  v.osc('ballast', 120, buzz); v.osc('ballast', 120.13, v.gain(0.3, buzz));
  v.drift(buzz.gain, 0.09, 37); v.drift(soft.frequency, 260, 21);
  const gas = v.gain(0.12, soft);
  v.noise('pink', 1, v.filter('bandpass', 1100, 0.7, gas));
  let dip = now + between(r, 9, 40);
  if (fresh) { // the starter tries a couple of times
    let t = now + 0.08;
    for (let i = 0; i < 2; i++) { v.hit('tink', t, 0.16, between(r, 0.9, 1.1)); to(body.gain, 0.6, t, 0.012); to(body.gain, 0.02, t + between(r, 0.05, 0.11), 0.02); t += between(r, 0.24, 0.42); }
    v.hit('tink', t, 0.12); to(body.gain, 1, t, 0.05);
  }
  return {
    pump(until) { // now and then the tube hesitates
      while (dip < until) {
        const t = Math.max(dip, v.ctx.currentTime);
        to(buzz.gain, between(r, 0.3, 0.45), t, 0.02); to(buzz.gain, 0.6, t + between(r, 0.06, 0.2), 0.05);
        dip = t + between(r, 14, 70);
      }
    },
    wind(t) { to(body.gain, 0, t, 0.025); v.hit('tink', t + 0.01, 0.1, 0.8); v.hit('tink', t + between(r, 0.9, 1.6), 0.04, 1.1); return 2.2; },
  };
}

function lamp(v, mem, fresh) {
  const { now } = v, body = v.gain(fresh ? 0 : 1, v.out), sing = v.gain(0.5, body);
  v.osc('filament', 120, sing); v.osc('filament', 119.93, v.gain(0.5, sing));
  v.drift(sing.gain, 0.14, 41);
  v.noise('pink', 0.8, v.filter('bandpass', 700, 0.6, v.gain(0.1, body))); // warm air
  if (fresh) to(body.gain, 1, now, 0.12);
  return { wind(t) { to(body.gain, 0, t, 0.11); return 1; } };
}

function clock(v, mem) {
  const { r, now } = v;
  let next = mem.next > now ? mem.next : now + between(r, 0.1, 0.9), beat = mem.beat ?? 0, lean = 0;
  const tick = (t, amp) => { v.hit(beat % 2 ? 'tock' : 'tick', t, amp * between(r, 0.8, 1), between(r, 0.985, 1.015)); beat = (beat + 1) % 2; };
  return {
    pump(until) {
      while (next < until) {
        if (next > v.ctx.currentTime) tick(next, 0.5);
        lean += (r() - 0.5) * 0.02 - lean * 0.2; // wanders, but keeps rough time
        next += 1 + (beat ? 0.035 : -0.035) + lean + (r() - 0.5) * 0.02;
        mem.next = next; mem.beat = beat;
      }
    },
    wind(t) { let at = Math.max(next, t + 0.05); tick(at, 0.36); tick(at += 1.2, 0.2); tick(at += 1.6, 0.08); mem.next = undefined; return at - t + 0.3; },
  };
}

function baby_monitor(v, mem, fresh) {
  const { r, now } = v, body = v.gain(fresh ? 0 : 1, v.out);
  // A radio channel with nobody on it, through a speaker the size of a coin.
  const small = v.filter('lowpass', 1800, 0.4, body), thin = v.filter('highpass', 420, 0.6, small);
  const carrier = v.gain(0.75, thin);
  v.noise('white', 0.9, carrier); v.noise('pink', 1, v.gain(0.9, carrier));
  v.drift(carrier.gain, 0.28, 58); v.drift(small.frequency, 420, 44);
  v.osc('ballast', 120, v.gain(0.05, thin));
  let next = now + between(r, 4, 14);
  if (fresh) { v.hit('crackle', now + 0.02, 0.2); to(body.gain, 1, now + 0.06, 0.09); }
  return {
    pump(until) { while (next < until) { if (next > v.ctx.currentTime) v.hit('crackle', next, between(r, 0.03, 0.09), between(r, 0.8, 1.2), small); next += between(r, 6, 32); } },
    wind(t) { to(carrier.gain, 1.3, t, 0.01); to(body.gain, 0, t + 0.09, 0.022); v.hit('crackle', t + 0.1, 0.12, 0.8); return 0.9; }, // squelch tail
  };
}

function drip(v, mem) {
  const { r, now } = v;
  let next = now + between(r, 0.5, 3);
  const drop = (t) => v.hit('plip', t, between(r, 0.28, 0.5), between(r, 0.84, 1.16));
  return {
    pump(until) { while (next < until) { if (next > v.ctx.currentTime) { drop(next); if (r() < 0.16) drop(next + between(r, 0.16, 0.4)); } next += between(r, 3.2, 9.5); } },
    wind(t) { drop(t + between(r, 0.6, 1.4)); return 2; },
  };
}

function pipes(v, mem, fresh) {
  const { r, now } = v, body = v.gain(fresh ? 0 : 1, v.out), flow = v.gain(1, body);
  const src = v.gain(1); v.noise('brown', 1, src); v.noise('pink', 0.7, v.gain(0.35, src));
  for (const [f, q, g, wander] of [[212, 5, 1, 9], [337, 6, 0.9, 14], [585, 6, 0.8, 25], [940, 5, 0.45, 40]]) {
    const wall = v.filter('bandpass', f, q, v.gain(g, flow)); src.connect(wall); v.drift(wall.frequency, wander, 17 + f / 20);
  }
  v.drift(flow.gain, 0.45, 48);
  let next = now + between(r, 2, 9);
  if (fresh) to(body.gain, 1, now, 0.9);
  return {
    pump(until) { // hot metal easing against wood: one or two knocks, never regular
      while (next < until) {
        if (next > v.ctx.currentTime) { v.hit('pipe', next, between(r, 0.05, 0.16), between(r, 0.9, 1.1), body); if (r() < 0.35) v.hit('pipe', next + between(r, 0.2, 0.9), between(r, 0.03, 0.08), between(r, 0.9, 1.1), body); }
        next += between(r, 9, 34);
      }
    },
    wind(t) { v.hit('pipe', t + 0.05, 0.16, 0.9); to(body.gain, 0, t + 0.2, 0.8); return 5; },
  };
}

// trim: brings each voice to its intended loudness at one metre (see tools/audio-check.mjs).
export const VOICES = {
  fridge: { build: fridge, trim: 0.335 },
  tv: { build: tv, trim: 0.31 },
  ceiling_fan: { build: ceiling_fan, trim: 0.5 },
  stand_fan: { build: stand_fan, trim: 0.7 },
  exhaust_fan: { build: exhaust_fan, trim: 0.5 },
  faucet: { build: faucet, trim: 0.285 },
  fluorescent: { build: fluorescent, trim: 0.17 },
  lamp: { build: lamp, trim: 0.105 },
  clock: { build: clock, trim: 0.18 },
  baby_monitor: { build: baby_monitor, trim: 0.145 },
  drip: { build: drip, trim: 0.31 },
  pipes: { build: pipes, trim: 0.58 },
};
