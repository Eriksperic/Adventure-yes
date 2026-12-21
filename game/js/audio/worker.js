// Draws every sample off the main thread and posts them back one at a time.
import { ALL_SAMPLES, makeSample } from './samples.js';

for (const key of ALL_SAMPLES) {
  const sample = makeSample(key);
  postMessage({ key, sample }, (Array.isArray(sample) ? sample : [sample]).map((x) => x.buffer));
}
postMessage({ done: true });
