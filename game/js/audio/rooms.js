// The sound of nothing happening: each tone's air, how much it echoes, and the hum inside your own head.
import { ROOMS } from './dsp.js';

// wet: how much of the room's echo is mixed in. air: loudness of its silence. bands: [frequency, q, gain, wander] of that silence.
// The bands are wide on purpose: a narrow one rings, and then an empty room hums too. Most rooms should just be quiet.
export const TONES = {
  day: { wet: 0.2, air: 0.01, bands: [[260, 0.4, 1, 40], [1500, 0.4, 0.16, 300]] }, // a street far away, warm
  tile: { wet: 0.42, air: 0.01, bands: [[380, 0.45, 1, 30], [1900, 0.5, 0.2, 200]] },
  stairwell: { wet: 0.6, air: 0.012, bands: [[280, 0.45, 1, 40], [900, 0.45, 0.25, 120]] }, // a throat of air
  night: { wet: 0.26, air: 0.006, bands: [[300, 0.45, 0.8, 60], [2600, 0.5, 0.16, 500]] }, // distance, and something thin and blue
  empty: { wet: 0.55, air: 0.012, bands: [[260, 0.45, 1, 30], [1500, 0.5, 0.12, 200]] },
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

/** A hum with no direction and no machine behind it: air caught in something hollow, near the pitch of a person's own. */
export function head(v) {
  const soft = v.filter('lowpass', 780, 0.3, v.out), sum = v.gain(0.5, soft), breath = v.hum('head', 1, sum);
  v.drift(breath.playbackRate, 0.012, 53); v.drift(sum.gain, 0.12, 37);
  v.noise('pink', 0.7, v.filter('bandpass', 393, 1.2, v.gain(0.07, soft))); // blood moving
}
