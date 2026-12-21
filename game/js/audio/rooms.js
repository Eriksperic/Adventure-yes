// The sound of nothing happening: each tone's air, how much it echoes, and the hum inside your own head.
import { ROOMS } from './dsp.js';

// wet: how much of the room's echo is mixed in. air: loudness of its silence. bands: [frequency, q, gain, wander] of that silence.
export const TONES = {
  day: { wet: 0.2, air: 0.028, bands: [[240, 0.6, 1, 40], [520, 0.7, 0.55, 120], [1500, 0.5, 0.16, 300]] }, // a street far away, warm
  tile: { wet: 0.42, air: 0.03, bands: [[310, 1.6, 1, 20], [690, 2, 0.5, 40], [1900, 0.7, 0.2, 200]] },
  stairwell: { wet: 0.6, air: 0.04, bands: [[205, 2.6, 1, 16], [390, 3, 0.7, 26], [760, 2, 0.25, 60]] }, // a throat of air
  night: { wet: 0.26, air: 0.012, bands: [[260, 0.7, 0.8, 60], [900, 0.8, 0.35, 250], [3100, 0.7, 0.16, 500]] }, // distance, and something thin and blue
  empty: { wet: 0.55, air: 0.036, bands: [[180, 2, 1, 12], [335, 2.4, 0.8, 18], [610, 2, 0.35, 40], [1700, 0.6, 0.1, 200]] },
};
export const toneOf = (tone) => (tone in ROOMS ? tone : 'day');

/** Room tone: the two ears hear the same place but not the same air, so it sits around you. */
export function air(v, tone) {
  const { bands, air: level } = TONES[tone], merge = v.ctx.createChannelMerger(2);
  v.add(merge, [v.out]);
  for (const side of [0, 1]) {
    const ear = v.gain(level);
    ear.connect(merge, 0, side);
    v.drift(ear.gain, level * 0.35, 40 + side * 7);
    const src = v.gain(1);
    v.noise('pink', 0.93 + side * 0.05, src); v.noise('brown', 1, v.gain(0.8, src));
    for (const [f, q, g, wander] of bands) { const b = v.filter('bandpass', f, q, v.gain(g * 2, ear)); src.connect(b); v.drift(b.frequency, wander, 31 + f / 40 + side * 5); }
  }
}

/** A hum with no direction. One pitch near a person's own, three copies a breath apart, no vowel in it. */
export function head(v) {
  const F = 131, soft = v.filter('lowpass', 780, 0.3, v.out), sum = v.gain(0.16, soft);
  for (const [cents, g] of [[0, 1], [2.6, 0.55], [-3.4, 0.45]]) {
    const o = v.osc('head', F, v.gain(g, sum));
    o.detune.value = cents;
    v.drift(o.detune, 5, 53); // each wanders a few cents on its own
  }
  v.drift(sum.gain, 0.03, 37);
  v.noise('pink', 0.7, v.filter('bandpass', 393, 1.2, v.gain(0.07, soft))); // blood moving
}
