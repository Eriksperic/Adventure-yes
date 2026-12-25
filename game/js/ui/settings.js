// Settings: ranges, defaults, and storage that never throws.

export const STORAGE_KEY = 'the-house.settings';

/** In the order they are listed on screen. */
export const SETTINGS = {
  lookSpeed: { label: 'Look speed', min: 0.4, max: 2, step: 0.2, def: 1 },
  invertY: { label: 'Vertical look', type: 'bool', def: false, words: ['Normal', 'Reversed'] },
  volume: { label: 'Sound', min: 0, max: 1, step: 0.1, def: 0.8 },
  brightness: { label: 'Brightness', min: 0.6, max: 1.6, step: 0.1, def: 1 },
  haze: { label: 'Haze', min: 0, max: 1, step: 0.1, def: 1 },
  wobble: { label: 'Vertex jitter', min: 0, max: 4, step: 0.5, def: 1 }, // see uWobble in ps1/material.js
  bob: { label: 'Swaying walk', min: 0, max: 1, step: 0.25, def: 1 },
  rumble: { label: 'Vibration', min: 0, max: 1, step: 0.25, def: 0.75 },
};
export const DEFAULTS = Object.freeze(Object.fromEntries(Object.entries(SETTINGS).map(([k, d]) => [k, d.def])));

/** Any input -> complete, valid settings. */
export function sanitize(raw, defaults = DEFAULTS) {
  const o = raw && typeof raw === 'object' ? raw : {}, out = {};
  for (const [k, d] of Object.entries(SETTINGS)) {
    const v = o[k];
    if (d.type === 'bool') out[k] = typeof v === 'boolean' ? v : defaults[k];
    else out[k] = typeof v === 'number' && Number.isFinite(v) ? Math.min(d.max, Math.max(d.min, v)) : defaults[k];
  }
  return out;
}

const browserStorage = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
const prefersLessMotion = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

export function loadSettings({ storage = browserStorage(), reducedMotion = prefersLessMotion() } = {}) {
  let raw = null;
  try { raw = JSON.parse(storage.getItem(STORAGE_KEY)); } catch { /* blocked, missing or corrupt */ }
  return sanitize(raw, reducedMotion ? { ...DEFAULTS, bob: 0, wobble: 0 } : DEFAULTS);
}

/** @returns {boolean} whether it was stored */
export function saveSettings(settings, { storage = browserStorage() } = {}) {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(sanitize(settings))); return true; } catch { return false; }
}

/** One notch in `dir` (-1, 1); 0 is the A button, which flips a switch and leaves a bar alone. */
export function step(key, value, dir) {
  const d = SETTINGS[key];
  if (d.type === 'bool') return dir === 0 ? !value : dir > 0;
  const n = Math.round((d.max - d.min) / d.step), i = Math.round((value - d.min) / d.step);
  const next = Math.min(n, Math.max(0, i + dir));
  return Math.round((d.min + next * d.step) * 100) / 100;
}
/** @returns {[number, number]} filled and total blocks of a bar */
export function notches(key, value) { const d = SETTINGS[key]; return [Math.round((value - d.min) / d.step), Math.round((d.max - d.min) / d.step)]; }
