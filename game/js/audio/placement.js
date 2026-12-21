// Which layout props make a sound, and how strongly. The caller may ignore this and place emitters by hand.
import { LAYOUT } from '../house/layout.js';

// rise: metres from the prop's origin to where the sound comes out.
const PROP_SOUND = {
  fridge: { kind: 'fridge', volume: 1, reach: 9, rise: 0.6 },
  tv: { kind: 'tv', volume: 0.9, reach: 7.5, rise: 0.6 },
  ceiling_fan: { kind: 'ceiling_fan', volume: 0.5, reach: 6.5, rise: -0.2 },
  stand_fan: { kind: 'stand_fan', volume: 1, reach: 6.5, rise: 1.1 },
  exhaust_fan: { kind: 'exhaust_fan', volume: 0.9, reach: 5, rise: 0 },
  faucet: { kind: 'faucet', volume: 1, reach: 8, rise: 0 },
  fluorescent_light: { kind: 'fluorescent', volume: 0.9, reach: 5, rise: 0 },
  ceiling_light: { kind: 'lamp', volume: 0.9, reach: 3.2, rise: 0 },
  table_lamp: { kind: 'lamp', volume: 1, reach: 2.6, rise: 0.3 },
  wall_clock: { kind: 'clock', volume: 1, reach: 6, rise: 0 },
  alarm_clock: { kind: 'clock', volume: 0.35, reach: 3, rise: 0 },
  baby_monitor: { kind: 'baby_monitor', volume: 0.9, reach: 3.8, rise: 0 },
  answering_machine: { kind: 'lamp', volume: 0.6, reach: 2, rise: 0 }, // its little transformer, warm to the touch
};
const BY_ID = { bath_faucet: { volume: 0.7, reach: 4 } };
const NIGHT = 0.4; // upstairs everything is further away than it is
/** Sounds with no prop of their own. */
const EXTRA = [
  { id: 'bath_drip', kind: 'drip', space: 'bath', position: [1.2, 0.8, 0.22], on: true, volume: 0.8, reach: 5 },
  { id: 'bath_pipes', kind: 'pipes', space: 'bath', position: [2.6, 0.3, 0.2], on: true, volume: 0.8, reach: 4 },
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
