// What happens when you touch things. Each entry: { verb, label, run, range?, priority? }.
// `verb`/`label` may be functions of the game, so the prompt always says what will really happen.
import { getPixels } from '../ps1/textures.js';
import { FRAGMENTS, LINES, PHOTO_BACKS } from './fragments.js';

const onOff = (id) => (g) => (g.isOn(id) ? 'Turn off' : 'Turn on');
const look = (label, fragment, extra = {}) => ({ verb: 'Look at', label, run: (g) => g.notice(fragment), ...extra });

/** A thought that is not worth writing down. */
const remark = (label, line, extra = {}) => ({ verb: 'Look at', label, priority: -0.1, run: (g) => g.say(line), ...extra });

/** Something with its own on/off control. `after(g, on)` may add a line. */
const appliance = (id, label, sounds, after) => ({
  verb: onOff(id), label,
  run: async (g) => {
    const on = !g.isOn(id);
    g.audio.play(typeof sounds === 'string' ? sounds : on ? sounds[0] : sounds[1], { position: g.worldPos(id) });
    g.setOn(id, on);
    await after?.(g, on);
  },
});

const photo = (id, picture) => ({
  verb: 'Look at', label: 'the photograph', priority: 0.5,
  run: async (g) => {
    const shown = g.emptied.has(picture) ? picture.replace('photo', 'photo_blank') : picture;
    g.audio.play('paper', {});
    const { flipped } = await g.examine({ pixels: getPixels(shown), title: '', back: PHOTO_BACKS[picture] });
    if (flipped) g.notice(picture);
  },
});

const blankPhoto = (i) => ({
  verb: 'Look at', label: 'the photograph', priority: 0.5,
  run: async (g) => { g.audio.play('paper', {}); await g.examine({ pixels: getPixels(`photo_blank_${i}`), title: '', back: null }); g.notice('blank_photos'); },
});

const picture = (label, texture, fragment) => ({
  verb: 'Look at', label, priority: 0.4,
  run: async (g) => { g.audio.play('paper', {}); await g.examine({ pixels: getPixels(texture), title: '', back: null }); g.notice(fragment); },
});

const tap = (id) => appliance(id, 'the tap', 'faucet_squeak', async (g, on) => {
  if (on) return;
  g.audio.duck(0.95, 3.2); // for a moment, so does everything else
  await g.wait(1.4);
  if (g.isOn(id)) return; // turned on again meanwhile
  if (id !== 'faucet' || g.state.has('faucet')) g.say(LINES.faucetOff); else g.notice('faucet');
});

const lightSwitch = (label, id) => ({
  verb: (g) => (g.isOn(id) ? 'Switch off' : 'Switch on'), label, priority: 0.5,
  run: (g) => { g.audio.play('switch', { position: g.worldPos(id) }); g.flip(id); },
});

const machine = (fragment, id) => ({
  verb: 'Press play', label: '', priority: 0.4,
  run: async (g) => {
    if (g.once(`playing_${id}`, true)) return; // already playing
    const position = g.worldPos(id);
    g.audio.play('machine_beep', { position });
    g.prop(id)?.userData.set?.('blink', false);
    await g.wait(1.1);
    if (fragment === 'phone') { g.flag('heardMessage'); g.audio.play('machine_tape', { position }); await g.wait(4.5); }
    g.notice(fragment);
    g.clear(`playing_${id}`);
  },
});

const bed = (id) => ({
  verb: 'Look at', label: 'the bed',
  run: (g) => g.notice(g.bedMade(id) ? 'bed_made' : 'bed_unmade'),
});

/** Keyed by the prop ids in layout.js. */
export const PROP_ACTIONS = {
  couch: { verb: 'Sit on', label: 'the couch', run: async (g) => { await g.sit(); g.notice('couch'); } },
  tv: appliance('tv', 'the television', ['tv_on', 'tv_off'], async (g, on) => { if (!on) { await g.wait(1.2); if (!g.isOn('tv')) g.notice('tv'); } }),
  phone: { ...machine('phone', 'phone'), label: 'on the answering machine', verb: 'Press play' },
  living_lamp: appliance('living_lamp', 'the lamp', 'switch'),
  bookshelf: look('the shelf', 'bookshelf'),
  wall_clock: look('the clock', 'clock', { range: 2.6 }),
  fan_switch: lightSwitch('the fan', 'ceiling_fan'),

  faucet: { ...tap('faucet'), priority: 0.5, range: 2.1 },
  fridge: {
    verb: (g) => (g.isOpen('fridge') ? 'Close' : 'Open'), label: 'the fridge',
    run: async (g) => {
      const open = !g.isOpen('fridge');
      g.audio.play(open ? 'fridge_open' : 'fridge_close', { position: g.worldPos('fridge') });
      g.setOpen('fridge', open);
      if (!open) return;
      await g.wait(1.1);
      if (g.state.has('fridge')) g.say(LINES.fridgeOpen); else g.notice('fridge');
    },
  },
  kitchen_table: look('the table', 'table'),
  kitchen_switch: lightSwitch('the light', 'kitchen_light'),

  photo_0: photo('photo_0', 'photo_0'), photo_1: photo('photo_1', 'photo_1'), photo_2: photo('photo_2', 'photo_2'),
  photo_3: photo('photo_3', 'photo_3'), photo_4: photo('photo_4', 'photo_4'),
  height_marks: look('the pencil marks', 'height_marks', { priority: 0.4 }),
  thermostat: look('the thermostat', 'thermostat', { priority: 0.4 }),
  hall_switch: lightSwitch('the light', 'hall_light_a'),

  bath_faucet: { ...tap('bath_faucet'), priority: 0.5 },
  mirror: {
    verb: 'Wipe', label: 'the mirror', range: 1.6,
    run: async (g) => { g.audio.play('wipe_glass', { position: g.worldPos('mirror') }); g.wipeMirror(); await g.wait(2.2); g.notice('mirror'); },
  },
  toothbrushes: look('the toothbrushes', 'toothbrushes', { priority: 0.5 }),
  bath_switch: lightSwitch('the light', 'exhaust_fan'),

  bed_left: bed('bed_left'), bed_right: bed('bed_right'),
  bed_lamp: appliance('bed_lamp', 'the lamp', 'switch'),
  stand_fan: appliance('stand_fan', 'the fan', 'switch'),
  calendar: picture('the calendar', 'calendar', 'calendar'),
  drawing: picture('the drawing', 'drawing', 'drawing'),
  baby_monitor: {
    verb: 'Listen to', label: 'the monitor', priority: 0.4,
    run: async (g) => { g.audio.duck(0.5, 3); await g.wait(1); g.notice('monitor'); },
  },
  dresser: {
    verb: (g) => (g.isOpen('dresser') ? (g.state.flags.readList ? 'Close' : 'Take out') : 'Open'),
    label: (g) => (g.isOpen('dresser') && !g.state.flags.readList ? 'the note' : 'the drawer'),
    run: async (g) => {
      const position = g.worldPos('dresser');
      if (!g.isOpen('dresser')) { g.audio.play('drawer', { position }); g.setOpen('dresser', true); await g.wait(0.7); if (!g.state.flags.readList) g.say(LINES.drawerNote); return; }
      if (!g.state.flags.readList) { g.audio.play('paper', { position }); await g.examine({ pixels: getPixels('note_c'), title: '', back: null }); g.flag('readList'); g.notice('drawer'); return; }
      g.audio.play('drawer', { position, pitch: 0.92 }); g.setOpen('dresser', false);
    },
  },
  bed_switch: lightSwitch('the light', 'bed_ceiling'),

  empty_phone: { ...machine('empty_phone', 'empty_phone'), label: 'on the answering machine' },

  old_table: look('the table', 'old_kitchen'),
  old_coats: look('the coats', 'old_coats'),
  old_tap: { ...tap('old_tap'), priority: 0.5, range: 2.1 },
  old_switch: lightSwitch('the light', 'old_bulb'),
  old_fridge: remark('the fridge', 'It hums the same note as the other one.'),
  old_clock: remark('the clock', 'Thirteen to four here too.', { priority: 0.4 }),
  old_cat: remark('the cat', 'I think it was facing the other way.', { priority: 0.5 }),
  old_poster: remark('the poster', 'I was never there. I remember how loud it was.'),
  old_sideboard: remark('the screen', 'It is off. It is still warm.'),
  old_pantry: remark('the shelves', 'Enough for a long winter.'),
  old_chair_b: remark('the jacket', 'Somebody will be back for it.'),
  old_portrait_b: remark('the portraits', 'Three portraits. Nobody has sat down for them yet.'),
  old_glass_door: remark('the glass', 'It is dark on the other side. The handle is warm.'),
  old_dark_chair: remark('the chair', 'This one is older than the house.', { priority: -0.2 }),
  old_ball: remark('the silver ball', 'The whole kitchen is in it. I am not.', { priority: 0.3 }),
};

/** Overrides per space: the upstairs copy of the bedroom behaves differently. */
export const SPACE_ACTIONS = {
  hall2: { n_photo_0: blankPhoto(0), n_photo_1: blankPhoto(1), n_photo_2: blankPhoto(2), n_photo_3: blankPhoto(3), n_photo_4: blankPhoto(4) },
  bed2: {
    bed_left: { verb: 'Lie down', label: '', run: (g) => (g.state.tired ? g.sleep() : g.say(LINES.notTired[g.count('notTired') % 2])) },
    bed_right: { verb: 'Look at', label: 'the bed', run: (g) => g.notice('bed_made') },
    baby_monitor: { verb: 'Look at', label: 'the monitor', priority: 0.4, run: (g) => g.notice('transmitter') },
    calendar: { verb: 'Look at', label: 'the calendar', run: (g) => g.say('Too dark to read. I know what it says.') },
    drawing: { verb: 'Look at', label: 'the drawing', priority: 0.4, run: (g) => g.say('The same house. The sun has been coloured in blue.') },
    dresser: { verb: 'Open', label: 'the drawer', run: (g) => { g.audio.play('drawer', { position: g.worldPos('dresser'), volume: 0.4 }); g.say('Stuck. Or I am not strong enough.'); } },
    bed_switch: { verb: 'Switch on', label: 'the light', priority: 0.5, run: (g) => { g.audio.play('switch', {}); g.say('Nothing. It is late.'); } },
  },
};

export const WINDOW_ACTIONS = {
  day: { verb: 'Look', label: 'outside', range: 1.7, run: (g) => g.notice('window') },
  night: { verb: 'Look', label: 'outside', range: 1.7, run: (g) => g.say('One light on, over there.') },
};

/** Lines said on the way through particular doors, the first time each visit. */
export const DOOR_LINES = {
  'main/front': (g) => g.notice('front_door'),
  'main/kitchen_back': (g) => g.notice('front_door'),
  'bed/closet': (g) => g.say(LINES.closet),
  'bed2/closet': (g) => g.say(LINES.emptyClosetNight),
};

export const fragmentText = (id) => FRAGMENTS[id].text;
