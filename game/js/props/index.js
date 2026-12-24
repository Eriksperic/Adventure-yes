// Every object in the house by name. buildProp('couch', rig, opts) -> THREE.Group, front toward +Z.
// userData: set(state, value) → was it known, parts, states (names), and on some: update(dt, t), glow (0..1, how much light it gives now).
import * as living from './living.js';
import * as fixtures from './fixtures.js';
import * as kitchen from './kitchen.js';
import * as bath from './bath.js';
import * as bedroom from './bedroom.js';
import * as old from './old.js';
import * as home from './home.js';

const { tv, couch, armchair, coffee_table, rug, bookshelf, side_table, answering_machine, plant, carpet_dents } = living;
const { table_lamp, ceiling_light, fluorescent_light, light_switch, ceiling_fan, stand_fan, exhaust_fan, wall_clock, photo, height_marks, thermostat } = fixtures;
const { counter_sink, faucet, stove, fridge, upper_cabinet, microwave, kitchen_table, chair, chair_marks } = kitchen;
const { bathtub, pedestal_sink, mirror_frame, toilet, toothbrushes, bath_mat, towel_rail } = bath;
const { bed, nightstand, alarm_clock, dresser, baby_monitor, calendar, desk, drawing, stars_ceiling, figure } = bedroom;

const PROPS = {
  tv, couch, armchair, coffee_table, rug, bookshelf, side_table, answering_machine, plant, carpet_dents,
  table_lamp, ceiling_light, fluorescent_light, light_switch, ceiling_fan, stand_fan, exhaust_fan, wall_clock, photo, height_marks, thermostat,
  counter_sink, faucet, stove, fridge, upper_cabinet, microwave, kitchen_table, chair, chair_marks,
  bathtub, pedestal_sink, mirror_frame, toilet, toothbrushes, bath_mat, towel_rail,
  bed, nightstand, alarm_clock, dresser, baby_monitor, calendar, desk, drawing, stars_ceiling, figure,
  ...old, ...home, // every export there is a prop
};

export const PROP_NAMES = Object.keys(PROPS);

export function buildProp(name, rig, opts = {}) {
  if (!Object.hasOwn(PROPS, name)) throw new Error(`Unknown prop: ${name}`);
  const g = PROPS[name](rig, opts);
  g.name = name; g.userData.prop = name;
  return g;
}
