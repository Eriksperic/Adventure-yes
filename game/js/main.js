import { PS1Renderer } from './ps1/renderer.js';
import { globals } from './ps1/material.js';
import { TEXTURE_METRES, warmTextures } from './ps1/textures.js';
import { AudioEngine } from './audio/engine.js';
import { Input } from './input/input.js';
import { UI } from './ui/ui.js';
import { loadSettings, saveSettings } from './ui/settings.js';
import { Game } from './game.js';
import { GameState } from './story/state.js';
import { HOUSES } from './house/layout.js';

const $ = (id) => document.getElementById(id);

async function boot() {
  const canvas = $('view'), settings = loadSettings();
  const ps1 = new PS1Renderer(canvas);
  const input = new Input({ surface: canvas, touchRoot: $('touch'), settings });
  const ui = new UI($('ui'), { input, settings });
  const audio = new AudioEngine();
  // ?room=old_cellar starts in that room, once: a shortcut for looking at something new. ?house=first opens the house that was put away.
  const query = new URLSearchParams(location.search), wanted = query.get('room');
  const house = query.get('house') === 'first' || (HOUSES.first.spaces.includes(wanted) && !HOUSES.home.spaces.includes(wanted)) ? HOUSES.first : HOUSES.home;
  const state = new GameState(undefined, house.save);
  // Painting every texture takes a few seconds on a phone. Do it in slices so the loading text can move.
  const names = Object.keys(TEXTURE_METRES), loading = $('loading');
  for (let i = 0; i < names.length; i += 6) { await warmTextures(names.slice(i, i + 6), 12); loading.textContent = `Loading${'.'.repeat(1 + ((i / 6) % 3))}`; }
  state.load();

  const apply = () => {
    globals.uWobble.value = settings.wobble; globals.uAffine.value = 0.65 * Math.min(1, settings.wobble);
    ps1.settings.brightness = settings.brightness; ps1.settings.haze = settings.haze;
    game.player.settings.bob = settings.bob;
    audio.setMasterVolume(settings.volume);
  };
  const game = new Game({ ps1, audio, input, ui, settings, state, house });
  apply();
  ui.onSettings = apply;
  ui.onSound = (name) => audio.play(name, {});

  // Sound may only start from a gesture; keep trying until the browser lets us.
  const wakeAudio = () => { audio.start(); };
  for (const e of ['pointerdown', 'pointerup', 'keydown', 'touchend']) addEventListener(e, wakeAudio, { passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? audio.suspend() : audio.resume()));

  let room = Object.hasOwn(game.spaces, wanted ?? '') ? wanted : null;

  const runTitle = async () => {
    input.setTouchVisible(false);
    game.showTitle();
    ui.fade(0, 2.5, '#000');
    const choice = await ui.title({ hasSave: state.begun, backdrop: false, outside: house.outside });
    audio.start();
    input.setTouchVisible(true);
    const start = room; room = null;
    await game.begin(choice, start);
  };
  game.onJournal = async () => {
    const result = await ui.journal(state.journal());
    saveSettings(settings); apply();
    if (result === 'title') { game.leave(); await ui.fade(1, 0.8, '#000'); runTitle(); }
  };

  addEventListener('resize', () => game.resize());
  game.resize();
  for (const id of Object.keys(game.spaces)) { game.warm(id); await new Promise((f) => setTimeout(f)); }
  game.warmDoors(); game.warmOutside();
  runTitle();
  loading.remove();

  // If the phone cannot keep up, sharpen less: the picture is 240 lines anyway.
  let slow = 0;
  const watchSpeed = (dt) => {
    slow = Math.max(0, slow + (dt > 1 / 42 ? 1 : -2));
    if (slow < 180 || ps1.maxOutputLines <= 480) return;
    ps1.maxOutputLines = ps1.maxOutputLines > 720 ? 720 : 480; slow = 0; game.resize();
  };

  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; // a tab that slept must not leap forward
    input.update(dt); ui.update(dt);
    if (input.pressed('interact')) wakeAudio(); // a controller button counts as a gesture in Chrome
    game.update(dt);
    game.render();
    watchSpeed(dt);
  };
  requestAnimationFrame(frame);
  if (query.has('debug')) window.game = game;
}

boot().catch((e) => { console.error(e); const l = $('loading'); if (l) l.textContent = 'The house could not be loaded. ' + e.message; });
