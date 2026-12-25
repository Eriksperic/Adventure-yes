// The running game: which space you are in, what is switched on, and what the player can reach.
import * as THREE from 'three';
import { LAYOUT, HOUSES } from './house/layout.js';
import { buildOutside } from './house/outside.js';
import { buildSpace } from './house/space.js';
import { DoorTransition } from './house/transition.js';
import { Player } from './player.js';
import { buildProp } from './props/index.js';
import { houseEmitters } from './audio/placement.js';
import { Mirror } from './ps1/mirror.js';
import { DustMotes } from './ps1/motes.js';
import { globals } from './ps1/material.js';
import { getTexture } from './ps1/textures.js';
import { GameState, visitChanges } from './story/state.js';
import { FRAGMENTS, LINES } from './story/fragments.js';
import { PROP_ACTIONS, SPACE_ACTIONS, WINDOW_ACTIONS, DOOR_LINES } from './story/interactions.js';
import { pickTarget, blocked } from './story/pick.js';

const MOODS = {
  outside: { tint: 0xf0f4ff, haze: 0.45, vignette: 0.4 },
  main: { tint: 0xfff0e0, haze: 0.5, vignette: 0.35 },
  bath: { tint: 0xf0fff8, haze: 0.45, vignette: 0.35 },
  bed: { tint: 0xffece4, haze: 0.55, vignette: 0.4 },
  stairs: { tint: 0xe8e0ff, haze: 0.4, vignette: 0.6 },
  hall2: { tint: 0xc8d4ff, haze: 0.5, vignette: 0.6 },
  bed2: { tint: 0xd4dcff, haze: 0.6, vignette: 0.55 },
  empty: { tint: 0xfff4dc, haze: 0.8, vignette: 0.25 },
  old: { tint: 0xfff6e8, haze: 0.4, vignette: 0.35 },
  old_living: { tint: 0xfff2e0, haze: 0.45, vignette: 0.35 },
  old_bath: { tint: 0xfcfcf0, haze: 0.4, vignette: 0.35 },
  old_bedroom: { tint: 0xffe8cc, haze: 0.45, vignette: 0.5 },
  old_small: { tint: 0xe8ecff, haze: 0.5, vignette: 0.45 },
  old_cellar: { tint: 0xfff0d0, haze: 0.35, vignette: 0.55 },
};

/** Everything you could switch off: what makes a noise, and the lights. When all are off, only you are left humming. */
const HUMS = ['tv', 'ceiling_fan', 'living_lamp', 'kitchen_light', 'hall_light_a', 'faucet', 'bath_faucet', 'exhaust_fan', 'stand_fan', 'bed_ceiling', 'bed_lamp'];
const EVENING = ['main', 'bath', 'bed', 'stairs']; // it never gets late behind the closet
const LATER_VISIT_EVENING = 240; // seconds until dusk on days when you wake up already tired
/** These have no switch. They stop by themselves once everything else has. */
const LAST_HUMS = ['fridge', 'baby_monitor', 'hall_pipes', 'bath_drip', 'alarm_clock'];
const DOOR_LABELS = { front: 'the door', white: 'the door', closet: 'the closet', old: 'the door', pine: 'the front door', glass: 'the glass doors', cellar: 'the green door' };
const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
const key = (space, id) => (space === 'bed2' ? `bed2/${id}` : id); // the two bedrooms share prop ids

export class Game {
  constructor({ ps1, audio, input, ui, settings, state = new GameState(), house = HOUSES.home }) {
    Object.assign(this, { ps1, audio, input, ui, settings, state, house });
    this.first = house === HOUSES.first; // the first house has a day, a television and a mirror; the other one does not
    this.layout = Object.fromEntries(house.spaces.map((id) => [id, LAYOUT[id]]));
    this.mode = 'title'; // title | play | door | scene
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(64, ps1.aspect, 0.04, 60);
    this.camera.rotation.order = 'YXZ';
    this.player = new Player(this.camera);
    this.player.onStep = (surface) => this.audio.play(`step_${surface}`, { volume: 0.7 });
    this.transition = new DoorTransition();
    this.spaces = {}; this.props = new Map(); this.switchState = new Map(); this.openState = new Map(); this.lights = new Map(); this.emitters = new Map();
    this.time = 0; this.timers = []; this.tweens = []; this.counts = {}; this.busy = new Set(); this.emptied = new Set(); this.target = null; this.innerHum = 0; this.humTime = 0;
    this._dir = new THREE.Vector3(); this._box = new THREE.Box3();
    for (const id of house.spaces) this._build(id);
    if (house.outside) this.outside = buildOutside();
    for (const e of houseEmitters(this.layout)) this.emitters.set(key(e.space, e.id.split('/')[1]), audio.addEmitter(e));
  }

  // ---- building ------------------------------------------------------------------------------------------------

  _build(id) {
    const space = buildSpace(id), targets = [];
    this.spaces[id] = space;
    space.targets = targets; space.animated = []; space.extras = [];
    for (const p of LAYOUT[id].props) {
      const object = buildProp(p.prop, space.rig, p.opts);
      object.position.set(...p.pos); object.rotation.y = p.yaw;
      (space.roomGroups[this._roomOf(id, p.pos)] ?? space.group).add(object); // hidden along with its room
      object.updateMatrixWorld(true);
      const k = key(id, p.id);
      this.props.set(k, object);
      this.switchState.set(k, p.opts?.on ?? false);
      if (object.userData.update) space.animated.push(object);
      if (p.light) { const light = space.rig.light(p.light); this.lights.set(k, { light, base: light.intensity, level: 1, prop: p.prop }); }
      const action = SPACE_ACTIONS[id]?.[p.id] ?? PROP_ACTIONS[p.id];
      if (action) {
        const t = this._target(k, object, action), b = LAYOUT[id].rooms.find((r) => r.id === this._roomOf(id, p.pos))?.bounds;
        if (b) { t.center.x = THREE.MathUtils.clamp(t.center.x, b[0], b[1]); t.center.z = THREE.MathUtils.clamp(t.center.z, b[2], b[3]); } // what stands in a recess is reached through the wall's face
        targets.push(t);
      }
    }
    for (const d of space.doors) targets.push(this._target(`${id}/${d.id}`, d.object, { verb: 'Open', label: DOOR_LABELS[d.def.style], range: 1.7, run: (g) => g.goThrough(id, d.id) }, d.def.moving));
    for (const w of LAYOUT[id].windows) {
      const action = WINDOW_ACTIONS[w.view];
      if (!action || w.door) continue;
      const alongX = Math.abs(Math.sin(w.yaw)) < 0.5, [x, y, z] = w.pos, [ww, wh] = w.size;
      const half = new THREE.Vector3(alongX ? ww / 2 : 0.1, wh / 2, alongX ? 0.1 : ww / 2), c = new THREE.Vector3(x, y, z);
      targets.push({ id: `${id}/window`, action, range: action.range, priority: -0.4, center: c, box: new THREE.Box3(c.clone().sub(half), c.clone().add(half)) });
    }
    if (id === 'bath') this._addMirror(space);
    for (const w of LAYOUT[id].windows) {
      if (w.view === 'frosted' || w.door) continue;
      const [x, , z] = w.pos, nx = Math.sin(w.yaw), nz = Math.cos(w.yaw), r = 1.1;
      const motes = new DustMotes({ rig: space.rig, bounds: { min: [x + nx * r - r, 0.4, z + nz * r - r], max: [x + nx * r + r, 2.2, z + nz * r + r] }, count: 26 });
      space.group.add(motes.object); space.extras.push(motes);
    }
    // Walls only (not furniture) stop the player from reaching things in the next room.
    const solid = new Set(LAYOUT[id].props.map((p) => p.id));
    space.walls = space.colliders.filter((c) => !solid.has(c.id));
  }

  _roomOf(id, [x, , z]) { return LAYOUT[id].rooms.find(({ bounds: [a, b, c, d] }) => x >= a - 0.05 && x <= b + 0.05 && z >= c - 0.05 && z <= d + 0.05)?.id; }

  _target(id, object, action, dynamic = false) {
    const box = new THREE.Box3().setFromObject(object);
    return { id, object, action, dynamic, box, center: box.getCenter(new THREE.Vector3()), range: action.range, priority: action.priority };
  }

  _addMirror(space) {
    const p = LAYOUT.bath.props.find((x) => x.id === 'mirror'), frame = this.prop('mirror');
    this.mirror = new Mirror({ rig: space.rig, size: p.opts.size, position: [p.pos[0], p.pos[1], p.pos[2] + 0.02], yaw: p.yaw });
    this.mirror.fog = 0.9;
    this.figure = buildProp('figure', space.rig);
    this.mirror.figure = this.figure;
    space.group.add(this.mirror.mesh);
    if (!frame) throw new Error('mirror frame missing');
  }

  /** Draw every space and door once behind the loading screen, so nothing stutters the first time you see it. */
  warm(id) {
    const s = this.spaces[id], scene = new THREE.Scene(), { pos: [x, y, z], yaw } = s.doors[0].spawn;
    scene.add(s.group);
    const culled = []; // off-screen things too
    s.group.traverse((o) => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
    this.camera.position.set(x, y + 1.5, z); this.camera.rotation.set(0, yaw, 0);
    this.ps1.render(scene, this.camera);
    for (const o of culled) o.frustumCulled = true;
    scene.remove(s.group);
  }

  warmDoors() { for (const style of ['front', 'white', 'closet', 'old', 'pine', 'glass', 'cellar']) { this.transition.start(style, { toward: 'main' }); this.transition.update(0.016); this.ps1.render(this.transition.scene, this.transition.camera); } }

  warmOutside() { if (!this.outside) return; this.outside.resize(this.ps1.aspect); this.outside.drift(0); this.ps1.render(this.outside.scene, this.outside.camera); }

  // ---- small services used by interactions.js ------------------------------------------------------------------

  prop(id) { return this.props.get(key(this.spaceId, id)) ?? this.props.get(id); }
  isOn(id) { return this.switchState.get(key(this.spaceId, id)) ?? this.switchState.get(id) ?? false; }
  isOpen(id) { return this.openState.get(id) ?? false; }
  worldPos(id) { const v = this.prop(id).position; return [v.x, v.y, v.z]; }
  bedMade(id) { const made = LAYOUT.bed.props.find((p) => p.id === id).opts.made; return this.changes.bedsSwapped ? !made : made; }
  once(name, keep = false) { if (this.busy.has(name)) return true; if (keep) this.busy.add(name); return false; }
  clear(name) { this.busy.delete(name); }
  flag(name) { this.state.flags[name] = true; this.state.save(); }
  count(name) { const n = this.counts[name] ?? 0; this.counts[name] = n + 1; return n; }

  /** Game-time delay: stops while the game is paused, and never resolves after a restart. */
  wait(seconds) { return new Promise((resolve) => this.timers.push({ at: this.time + seconds, resolve })); }

  tween(seconds, step) { return new Promise((resolve) => this.tweens.push({ t: 0, seconds, step, resolve })); }

  /** Hold something up to look at it. Whatever was being said stops. */
  examine(o) { this.ui.caption(null); return this.ui.examine(o); }

  /** The people in a hallway photo leave, or come back. */
  _setPhoto(picture, empty) {
    if (empty) this.emptied.add(picture); else this.emptied.delete(picture);
    this.props.get(picture).traverse((m) => { if (m.userData.tex === picture) m.material.uniforms.map.value = getTexture(empty ? picture.replace('photo', 'photo_blank') : picture); });
  }

  /** The house gets tired when you do. */
  _setEvening(k) { this.evening = k; for (const id of EVENING) this.spaces[id].setEvening(smooth(k)); }

  _growLate(dt) {
    if (!this.first) return;
    this.visitTime += dt;
    const late = this.state.tired && (this.state.visit === 1 || this.visitTime > LATER_VISIT_EVENING);
    if (!late) return;
    if (this.evening < 1) this._setEvening(Math.min(1, this.evening + dt / 45));
    if (this.evening > 0.4 && !this.state.flags.evening && this.time > this.quietAt + 3 && EVENING.includes(this.spaceId)) { this.flag('evening'); this.say(LINES.evening); }
    // One by one, and never while you are looking, people leave the photographs you have already turned over.
    if (this.evening < 1 || (this.photoTime += dt) < 18) return;
    for (let i = 0; i < 5; i++) {
      const picture = `photo_${i}`;
      if (this.emptied.has(picture) || !this.state.has(picture)) continue;
      const p = this.props.get(picture).position, o = this.camera.position;
      const seen = this.spaceId === 'main' && (p.x - o.x) * this._dir.x + (p.z - o.z) * this._dir.z > -0.3;
      if (!seen) { this._setPhoto(picture, true); this.photoTime = 0; return; }
    }
  }

  say(text) { const s = 2.2 + text.length * 0.055; this.quietAt = this.time + s; this.ui.caption(text, s); }

  notice(id) {
    if (this.state.notice(id)) { this.audio.play('fragment', { volume: 0.8 }); this.ui.toast('Written down', 3.2, this.state.fragments.length < 4 ? 'journal' : null); this.input.rumble(0.15, 90); }
    this.say(FRAGMENTS[id].text);
  }

  setOn(id, on, { remember = true } = {}) {
    const k = this.props.has(key(this.spaceId, id)) ? key(this.spaceId, id) : id;
    this.switchState.set(k, on);
    this.props.get(k)?.userData.set?.('on', on);
    this.emitters.get(k)?.setOn(on);
    if (remember) this.state.setSwitch(k, on);
    if (k === 'living_lamp') { if (remember) this.wait(1.6).then(() => this._answerLamp()); else this._answerLamp(); }
    this._syncSwitchPlates();
  }

  /** Turn your lamp off and somebody across the street turns theirs on. */
  _answerLamp() { this.spaces.main.setNeighbour(!this.switchState.get('living_lamp')); }

  /** A wall switch drives every prop it is wired to, following the first one. */
  flip(id) {
    const on = !this.isOn(id);
    const plate = LAYOUT[this.spaceId].props.find((p) => p.switches?.includes(id));
    for (const t of plate?.switches ?? [id]) this.setOn(t, on);
  }

  _syncSwitchPlates() {
    for (const [sid, s] of Object.entries(this.layout)) for (const p of s.props) if (p.switches) this.props.get(key(sid, p.id))?.userData.set?.('on', this.switchState.get(key(sid, p.switches[0])));
  }

  setOpen(id, open) {
    const from = this._openLevel?.[id] ?? 0, to = open ? 1 : 0, turn = this._openTurn = (this._openTurn ?? 0) + 1;
    this._openLevel ??= {}; (this._openBy ??= {})[id] = turn; // only the latest push moves it
    this.openState.set(id, open);
    this.tween(0.75, (t) => { if (this._openBy[id] !== turn) return; const v = from + (to - from) * smooth(t); this._openLevel[id] = v; this.props.get(id).userData.set('open', v); });
  }

  wipeMirror() { const from = this.mirror.fog; this.tween(0.9, (t) => { this.mirror.fog = from + (0.18 - from) * smooth(t); }); }

  // ---- entering and leaving ------------------------------------------------------------------------------------

  get space() { return this.spaces[this.spaceId]; }

  enter(id, spawn, moodSeconds = 0) {
    if (this.spaceId) this.scene.remove(this.space.group);
    this.spaceId = id;
    const s = this.space;
    this.scene.add(s.group);
    this.scene.background = s.rig.uniforms.uFogColor.value;
    this.stretch = 0;
    this.enteredAt = this.time; this.target = null;
    this.player.eyeHeight = LAYOUT[id].eyeHeight;
    this.player.teleport(spawn);
    this.audio.setSpace(id, LAYOUT[id].tone);
    this.ps1.setMood(MOODS[id], moodSeconds);
    this.ps1.clearGhost();
  }

  async goThrough(spaceId, doorId) {
    if (this.mode !== 'play') return;
    const shut = this.house.shut[`${spaceId}/${doorId}`];
    if (shut) { this.say(shut); return; }
    const door = this.spaces[spaceId].doors.find((d) => d.id === doorId), { to, style } = door.def;
    this.mode = 'door';
    this.ui.setPrompt(null);
    this.audio.play('door_open', {});
    await this.ui.fade(1, 0.35, '#000');
    this.transition.start(style, { toward: to.space });
    this.ps1.setMood({ tint: 0xffffff, haze: 0.4, vignette: 0.5 }, 0);
    this.ui.fade(0, 0.35, '#000');
    await new Promise((resolve) => { this._doorDark = resolve; });
    // Coming down from the bedroom, the hallway has already finished growing.
    const target = this.spaces[to.space];
    if (to.space === 'hall2') target.setStretch(to.door === 'bed' ? 1 : 0);
    this.enter(to.space, target.doors.find((d) => d.id === to.door).spawn);
    if (to.space === 'hall2' && to.door === 'bed') this.stretch = 1;
    const cover = new THREE.Color(this.transition.coverColor).getStyle(); // black, or daylight behind the closet
    this.ui.fade(1, 0, cover);
    this.audio.play('door_close', { volume: 0.6 });
    this.mode = 'play';
    this.ui.fade(0, 0.7, cover);
    await this.wait(0.7); // game time, so that nothing is said behind the journal
    const name = `${spaceId}/${doorId}`;
    if (DOOR_LINES[name] && !this.state.flags[name]) { this.flag(name); DOOR_LINES[name](this); }
  }

  /** Put the whole house into the state the save describes. */
  _restore() {
    this.changes = visitChanges(this.state.visit);
    const c = this.changes;
    this.spaceId = null; // so ids resolve literally below
    for (const [sid, s] of Object.entries(this.layout)) for (const p of s.props) {
      const k = key(sid, p.id);
      let on = p.opts?.on;
      if (p.id === 'faucet' || p.id === 'bath_faucet') on = c.faucet === p.id;
      if (p.id === 'living_lamp' && c.lampOff) on = false;
      if (k in this.state.switches) on = this.state.switches[k];
      if (on !== undefined) this.setOn(k, on, { remember: false });
    }
    this.quietAt = 0;
    this.audio.setInnerHum(0); this.innerHum = 0;
    if (!this.first) return;
    for (const id of ['bed_left', 'bed_right']) this.props.get(id).userData.set('made', this.bedMade(id));
    for (const id of ['fridge', 'dresser']) { this.openState.set(id, false); this._openLevel = { ...this._openLevel, [id]: 0 }; this.props.get(id).userData.set('open', 0); }
    this.props.get('chair_b').rotation.y = LAYOUT.main.props.find((p) => p.id === 'chair_b').yaw + c.chairAngle;
    this.props.get('phone').userData.set('blink', !this.state.flags.heardMessage);
    this.props.get('empty_phone').userData.set('blink', true);
    this.figure.userData.set('height', c.figureHeight);
    this.mirror.fog = 0.9;
    this.visitTime = 0; this.photoTime = 0; this._setEvening(0);
    for (let i = 0; i < 5; i++) this._setPhoto(`photo_${i}`, c.blankPhoto === `photo_${i}`);
    for (const id of LAST_HUMS) this.emitters.get(id).setOn(true);
    this.humTime = 0; this._quiet = undefined;
  }

  /** On the way back to the title: the picture fades, and nothing in the house can be started or finished any more. */
  leave() {
    this.mode = 'scene'; this.pose = null;
    this.timers = []; this.tweens = [];
  }

  /** Wherever this house has you wake up. */
  _enterStart() { const { space } = this.house.seat; this.enter(space, LAYOUT[space].spawns.start); }

  /** The title screen: the garden at midnight, or, in the first house, the living room. */
  showTitle() {
    this.mode = 'title';
    this.timers = []; this.tweens = []; this.busy.clear();
    this.scene.children.slice().forEach((c) => this.scene.remove(c));
    this._restore();
    this._enterStart();
    if (this.outside) { this.ps1.setMood(MOODS.outside, 0); this.audio.setSpace(this.spaceId, 'night'); this.camera.position.set(0, 60, 0); } // out of earshot of the clocks
    this.player.enabled = false;
  }

  /** room: id of a space to start in, instead of waking on the couch (the ?room= link). */
  async begin(choice, room = null) {
    if (choice === 'new') { this.state.reset(); this.state.save(); }
    this.timers = []; this.tweens = [];
    await this.ui.fade(1, 1.2, '#000');
    this.scene.remove(this.space.group);
    this._restore();
    if (room) { this.enter(room, this.spaces[room].doors[0].spawn); this.player.enabled = true; this.mode = 'play'; this.ui.fade(0, 1.5, '#000'); return; }
    this._enterStart();
    this.mode = 'scene';
    await this._wake();
  }

  /** Seated on the couch, TV on, or on the sofa across from the fire. The first push of the stick stands you up. */
  async _wake() {
    const { position, yaw, pitch } = this.house.seat;
    this._pose(position, yaw, pitch);
    const lines = this.house.wake === 'home' ? LINES.wakeHome : !this.isOn('tv') ? LINES.wakeDark : this.state.visit > 1 ? LINES.wakeAgain : LINES.wake;
    this.ui.fade(0, 4, '#000');
    await this.wait(2.6);
    for (const line of lines) { this.say(line); await this.wait(3.4); }
    await this._standUp();
  }

  _pose(position, yaw, pitch) { this.player.enabled = false; this.pose = { position: new THREE.Vector3(...position), yaw, pitch }; }

  async sit() {
    this.mode = 'scene';
    this.ui.setPrompt(null);
    const from = { p: this.camera.position.clone(), yaw: this.camera.rotation.y, pitch: this.camera.rotation.x }, to = new THREE.Vector3(3.3, 1.02, 2.4);
    let dy = Math.PI / 2 - from.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    this._pose([from.p.x, from.p.y, from.p.z], from.yaw, from.pitch);
    this.audio.play('bed_creak', { volume: 0.4 });
    await this.tween(1.6, (t) => { const k = smooth(t); this.pose.position.lerpVectors(from.p, to, k); this.pose.yaw = from.yaw + dy * k; this.pose.pitch = from.pitch * (1 - k) - 0.06 * k; });
    this._standUp(); // waits for the player; the fragment can already be noticed
  }

  async _standUp() {
    this.awaitingStand = true;
    await new Promise((resolve) => { this._stand = resolve; });
    const { position, yaw, pitch } = this.pose, a = position.clone(), { spawns, eyeHeight } = LAYOUT[this.house.seat.space], spawn = spawns.start;
    const b = new THREE.Vector3(spawn.pos[0], eyeHeight, spawn.pos[2]);
    await this.tween(1.1, (t) => { this.pose.position.lerpVectors(a, b, smooth(t)); });
    this.player.teleport({ pos: spawn.pos, yaw });
    this.player.pitch = pitch;
    this.pose = null; this.player.enabled = true; this.mode = 'play';
  }

  /** The end, or the nearest thing to it. */
  async sleep() {
    if (this.mode !== 'play') return;
    this.mode = 'scene';
    this.ui.setPrompt(null); this.ui.caption(null);
    const from = this.camera.position.clone(), yaw0 = this.camera.rotation.y, pitch0 = this.camera.rotation.x, pillow = new THREE.Vector3(1.2, 0.72, 0.5);
    let dy = Math.PI - yaw0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    this._pose([from.x, from.y, from.z], yaw0, pitch0);
    this.audio.play('bed_creak', {});
    await this.tween(4.5, (t) => { const k = smooth(t); this.pose.position.lerpVectors(from, pillow, k); this.pose.yaw = yaw0 + dy * k; this.pose.pitch = pitch0 + (1.25 - pitch0) * k; });
    await this.wait(2.5);
    this.setOn('bed_lamp', false, { remember: false });
    this.audio.play('switch', { volume: 0.5 });
    await this.wait(4);
    this.say(LINES.sleep[0]); await this.wait(5);
    this.setOn('stand_fan', false, { remember: false });
    this.say(LINES.sleep[1]); await this.wait(5);
    this.ps1.setMood({ tint: 0xfff0d8, haze: 1, vignette: 0 }, 6);
    await this.ui.fade(1, 6, '#f4e4cc');
    await this.wait(2.5);
    await this.ui.fade(1, 2, '#000');
    this.state.sleep();
    this.scene.remove(this.space.group);
    this._restore();
    this._enterStart();
    this._hushThenReturn();
    await this._wake();
  }

  /** On waking, the house starts humming again one appliance at a time. */
  async _hushThenReturn() {
    const on = [...this.emitters].filter(([k]) => this.switchState.get(k) !== false && LAYOUT.main.props.some((p) => p.id === k));
    for (const [, e] of on) e.setOn(false);
    for (const [k, e] of on) { await this.wait(1.3); if (this.switchState.get(k) !== false) e.setOn(true); }
  }

  // ---- every frame ---------------------------------------------------------------------------------------------

  update(dt) {
    const unseen = this.ui.blocked && this.mode !== 'title'; // phone held upright: nothing happens until it is turned
    const paused = unseen || (this.ui.modal && this.mode === 'play');
    if (!paused) this.time += dt;
    this._runTimers(paused ? 0 : dt);
    globals.uTime.value = this.time % 3600;

    if (unseen) { /* wait */ } else if (this.mode === 'door') {
      if (this.input.pressed('interact') || this.input.pressed('back')) this._hurry = true;
      const steps = this._hurry ? 3 : 1;
      for (let i = 0; i < steps && this._doorDark; i++) if (this.transition.update(dt) !== 'running') { const f = this._doorDark; this._doorDark = null; this._hurry = false; f(); }
    } else if (this.mode === 'play' && !this.ui.modal) this._play(dt);
    else if (this.mode === 'scene') this._stage(dt);
    else if (this.mode === 'title') this._drift();
    if (this.mode !== 'play' || this.ui.modal) this._setTarget(null);
    this.ui.setWalking(this.mode === 'play');

    this._animate(dt);
    const p = this.camera.position;
    this.audio.setListener([p.x, p.y, p.z], this.camera.rotation.y);
  }

  _runTimers(dt) {
    if (!dt) return;
    for (let i = this.timers.length - 1; i >= 0; i--) if (this.time >= this.timers[i].at) this.timers.splice(i, 1)[0].resolve();
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const w = this.tweens[i];
      w.t = Math.min(1, w.t + dt / w.seconds); w.step(w.t);
      if (w.t === 1) { this.tweens.splice(this.tweens.indexOf(w), 1); w.resolve(); }
    }
  }

  _play(dt) {
    this.player.update(dt, this.input, this.space);
    if (this.input.pressed('journal')) { this.ui.setPrompt(null); this.ui.caption(null); this.onJournal?.(); return; }
    if (this.spaceId === 'hall2') {
      // The far end backs away as you come toward it, then gives up.
      const t = smooth((9.2 - this.player.position.x) / 7.5);
      if (t > this.stretch) { this.stretch = t; this.space.setStretch(t); }
      if (this.stretch > 0.45 && !this.state.has('upstairs')) this.notice('upstairs');
    }
    if (this.spaceId === 'empty' && !this.state.has('empty') && this.time - this.enteredAt > 3.5) this.notice('empty');
    this._listenForSilence(dt);
    this._growLate(dt);
    this._pick();
    if (this.target && this.input.pressed('interact')) { this.input.rumble(0.1, 40); Promise.resolve(this.target.action.run(this)).catch((e) => console.error(e)); }
  }

  _listenForSilence(dt) {
    if (!this.first) return;
    const quiet = HUMS.every((id) => !this.switchState.get(id));
    if (quiet !== this._quiet) { this._quiet = quiet; this._gaveUp = false; this.humTime = 0; if (!quiet) for (const id of LAST_HUMS) this.emitters.get(id).setOn(true); }
    this.humTime += dt;
    if (quiet && !this._gaveUp && this.humTime > 3) { this._gaveUp = true; for (const id of LAST_HUMS) this.emitters.get(id).setOn(false); } // even the fridge gives up
    const elsewhere = this.spaceId === 'empty' || this.spaceId.startsWith('old') || LAYOUT[this.spaceId].tone === 'night'; // those rooms have fans of their own
    const goal = quiet && !elsewhere && this.humTime > 9 ? 1 : 0;
    if (goal !== this.innerHum) { this.innerHum += Math.sign(goal - this.innerHum) * Math.min(Math.abs(goal - this.innerHum), dt / 5); this.audio.setInnerHum(this.innerHum); }
    if (this.innerHum === 1 && !this.state.has('hum')) this.notice('hum');
  }

  _pick() {
    this.camera.getWorldDirection(this._dir);
    const o = this.camera.position;
    for (const t of this.space.targets) if (t.dynamic) { t.box.setFromObject(t.object); t.box.getCenter(t.center); }
    let t = pickTarget(o, this._dir, this.space.targets);
    if (t && blocked(o, t.center, this.space.walls)) t = null;
    this._setTarget(t);
  }

  _setTarget(t) {
    const val = (v) => (typeof v === 'function' ? v(this) : v);
    const verb = t && val(t.action.verb), label = t && val(t.action.label);
    if (t === this.target && verb === this._verb && label === this._label) return;
    if (this.target?.object && t !== this.target) this._glow(this.target.object, 0);
    this.target = t; this._verb = verb; this._label = label;
    this.ui.setPrompt(t ? { verb, label } : null);
  }

  _glow(object, amount) {
    object.traverse((m) => {
      const u = m.material?.uniforms?.uColor; if (!u) return;
      m.userData.baseColor ??= u.value.clone();
      u.value.copy(m.userData.baseColor).multiplyScalar(1 + amount);
    });
  }

  _stage() {
    if (!this.pose) return;
    this.camera.position.copy(this.pose.position);
    this.camera.position.y += Math.sin(this.time * 0.9) * 0.008; // breathing
    if (this.awaitingStand) {
      this.pose.yaw -= this.input.look.x; this.pose.pitch = Math.max(-1, Math.min(1, this.pose.pitch + this.input.look.y));
      const { x, y } = this.input.move;
      if (Math.hypot(x, y) > 0.35 || this.input.pressed('interact') || this.input.pressed('back')) { this.awaitingStand = false; const f = this._stand; this._stand = null; f?.(); }
    }
    this.camera.rotation.set(this.pose.pitch, this.pose.yaw, 0);
  }

  _drift() {
    if (this.outside) { this.outside.drift(this.time); return; }
    const t = this.time * 0.05;
    this.camera.position.set(4.7 + Math.sin(t) * 0.35, 1.35, 3.6 + Math.cos(t * 0.8) * 0.3);
    this.camera.rotation.set(-0.08 + Math.sin(t * 1.3) * 0.02, 1.15 + Math.sin(t * 0.7) * 0.12, 0);
  }

  _animate(dt) {
    const s = this.space, t = this.time;
    s.update(dt, t);
    s.cull(this.camera.position.x, this.camera.position.z);
    for (const o of s.animated) o.userData.update(dt, t);
    for (const m of s.extras) m.update(dt, t);
    for (const [k, l] of this.lights) {
      const goal = this.switchState.get(k) ? 1 : 0;
      l.level += (goal - l.level) * Math.min(1, dt * 9);
      let flicker = 1;
      if (l.prop === 'tv') flicker = 0.8 + 0.12 * Math.sin(t * 23) + 0.08 * Math.sin(t * 37.7);
      if (l.prop === 'fluorescent_light') flicker = 0.97 + 0.03 * Math.sin(t * 60) - (Math.sin(t * 0.37) > 0.995 ? 0.35 : 0);
      l.light.intensity = l.base * l.level * flicker;
    }
    s.rig.update();
    if (this.target?.object) this._glow(this.target.object, 0.14 + 0.1 * Math.sin(t * 4));
    if (this.spaceId === 'bath') {
      const p = this.player.position;
      this.figure.position.set(p.x, 0, p.z); this.figure.rotation.y = this.player.yaw + Math.PI;
      if (this.mirror.fog < 0.9) this.mirror.fog += dt * 0.03; // steams up again by itself
      this.mirror.update(this.ps1, this.scene, this.camera);
    }
  }

  render() {
    if (this.mode === 'door' && this._doorDark && this.transition.active) this.ps1.render(this.transition.scene, this.transition.camera);
    else if (this.mode === 'title' && this.outside) this.ps1.render(this.outside.scene, this.outside.camera);
    else this.ps1.render(this.scene, this.camera);
  }

  resize() {
    this.ps1.resize();
    for (const c of [this.camera, this.transition.camera]) { c.aspect = this.ps1.aspect; c.updateProjectionMatrix(); }
    this.outside?.resize(this.ps1.aspect);
  }
}
