// Which layout props make a sound, and how strongly. The caller may ignore this and place emitters by hand.
import { LAYOUT } from '../house/layout.js';

// Bulbs make no sound, and the hall, the stairs and the night have nothing running in them. A hum means something when
// you walk out of a quiet room towards it.
// rise: metres from the prop's origin to where the sound comes out.
const PROP_SOUND = {
  fridge: { kind: 'fridge', volume: 1, reach: 6, rise: 0.6 },
  tv: { kind: 'tv', volume: 0.9, reach: 5.5, rise: 0.6 },
  ceiling_fan: { kind: 'ceiling_fan', volume: 0.5, reach: 4.5, rise: -0.2 },
  stand_fan: { kind: 'stand_fan', volume: 1, reach: 6.5, rise: 1.1 },
  exhaust_fan: { kind: 'exhaust_fan', volume: 0.9, reach: 5, rise: 0 },
  old_fridge: { kind: 'fridge', volume: 0.7, reach: 3.6, rise: 0.5 },
  home_short_fridge: { kind: 'fridge', volume: 0.35, reach: 2.4, rise: 0.4 }, // you have to stand next to it
  home_tall_clock: { kind: 'clock', volume: 0.9, reach: 4, rise: 1.6 },
  home_meter: { kind: 'fluorescent', volume: 0.4, reach: 2.6, rise: 0 }, // the one thing awake down there
  old_clock: { kind: 'clock', volume: 0.8, reach: 3, rise: 0 },
  faucet: { kind: 'faucet', volume: 1, reach: 8, rise: 0 },
  fluorescent_light: { kind: 'fluorescent', volume: 0.7, reach: 3.5, rise: 0 },
  wall_clock: { kind: 'clock', volume: 1, reach: 6, rise: 0 },
  alarm_clock: { kind: 'clock', volume: 0.35, reach: 3, rise: 0 },
  baby_monitor: { kind: 'baby_monitor', volume: 0.9, reach: 2.2, rise: 0 },
};
const BY_ID = { old_tap: { reach: 5 }, bath_faucet: { volume: 0.7, reach: 4 } };
const NIGHT = 0.4; // upstairs everything is further away than it is
/** Sounds with no prop of their own. */
const EXTRA = [
  { id: 'bath_drip', kind: 'drip', space: 'bath', position: [1.2, 0.8, 0.22], on: true, volume: 0.8, reach: 5 },
  { id: 'hall_pipes', kind: 'pipes', space: 'main', position: [11.2, 0.3, 1.75], on: true, volume: 0.8, reach: 4.5 },
  { id: 'stairs_pipes', kind: 'pipes', space: 'stairs', position: [1.25, 1.6, 3], on: true, volume: 1, reach: 6 },
];

/** Ready-made arguments for addEmitter, one per sounding prop; ids are `space/propId`, or `space/id` for the extras. */
export function houseEmitters(layout = LAYOUT) {
  const list = EXTRA.map((e) => ({ ...e, id: `${e.space}/${e.id}` }));
  for (const [space, { props, tone }] of Object.entries(layout)) {
    for (const p of props) {
      const s = PROP_SOUND[p.prop];
      if (!s) continue;
      const { kind, volume, reach } = { ...s, ...BY_ID[p.id] };
      list.push({ id: `${space}/${p.id}`, kind, space, position: [p.pos[0], p.pos[1] + s.rise, p.pos[2]], on: p.opts?.on ?? true, volume: tone === 'night' ? volume * NIGHT : volume, reach });
    }
  }
  return list;
}
