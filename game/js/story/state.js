// What the player has noticed and what they have left switched on. Survives closing the tab.
import { FRAGMENTS, FRAGMENTS_BEFORE_SLEEP } from './fragments.js';

const KEY = 'the-house/save'; // each house keeps its own journal, see HOUSES
const VERSION = 1;

const safeStorage = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

export class GameState {
  constructor(storage = safeStorage(), key = KEY) { this.storage = storage; this.key = key; this.reset(); }

  reset() {
    this.fragments = []; // ids, in the order they were found
    this.switches = {}; // prop id -> bool, only what the player has changed this visit
    this.flags = {}; // one-off things that happened this visit
    this.visit = 1; // how many times you have woken up on the couch
  }

  /** There is something to come back to, whether or not it could be stored. */
  get begun() { return this.fragments.length > 0 || this.visit > 1; }

  static hasSave(storage = safeStorage()) {
    const s = new GameState(storage);
    return s.load() && s.begun;
  }

  /** @returns {boolean} false (and a fresh state) if there is nothing usable to load */
  load() {
    this.reset();
    let d;
    try { d = JSON.parse(this.storage?.getItem(this.key) ?? 'null'); } catch { return false; }
    if (!d || typeof d !== 'object' || d.version !== VERSION) return false;
    if (Array.isArray(d.fragments)) this.fragments = [...new Set(d.fragments)].filter((id) => Object.hasOwn(FRAGMENTS, id));
    const plain = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
    for (const [k, v] of Object.entries(plain(d.switches))) this.switches[k] = v === true;
    for (const [k, v] of Object.entries(plain(d.flags))) if (v === true) this.flags[k] = true;
    if (Number.isInteger(d.visit) && d.visit > 0) this.visit = d.visit;
    return true;
  }

  save() {
    const { fragments, switches, flags, visit } = this;
    try { this.storage?.setItem(this.key, JSON.stringify({ version: VERSION, fragments, switches, flags, visit })); } catch { /* private mode or full: play on without saving */ }
  }

  has(id) { return this.fragments.includes(id); }

  /** @returns {boolean} true the first time a fragment is noticed */
  notice(id) {
    if (!Object.hasOwn(FRAGMENTS, id)) throw new Error(`Unknown fragment: ${id}`);
    if (this.has(id)) return false;
    this.fragments.push(id);
    this.save();
    return true;
  }

  get tired() { return this.fragments.length >= FRAGMENTS_BEFORE_SLEEP; }

  setSwitch(id, on) { this.switches[id] = on; this.save(); }

  /** Lying down keeps the journal and lets the house put itself back. */
  sleep() { this.visit += 1; this.switches = {}; this.flags = {}; this.save(); }

  journal() { return this.fragments.map((id) => ({ title: FRAGMENTS[id].title, text: FRAGMENTS[id].text })); }
}

/**
 * The small ways the house differs each time you wake. Visit 1 is the house as laid out.
 * Nothing here is ever pointed out to the player.
 */
export function visitChanges(visit) {
  const n = visit - 1;
  return {
    bedsSwapped: n % 2 === 1, // which of the day beds is made
    blankPhoto: n > 0 ? `photo_${(n * 2) % 5}` : null, // one hallway photo has lost its people
    faucet: n % 3 === 1 ? 'bath_faucet' : 'faucet', // which tap was left running
    figureHeight: [1.72, 1.18, 1.62, 1.05][n % 4], // the shape in the mirror, never the same height twice running
    lampOff: n % 4 === 2, // the living room lamp has been switched off
    chairAngle: n * 0.35, // the pushed-out chair
  };
}
