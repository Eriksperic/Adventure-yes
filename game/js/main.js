import { PS1Renderer } from './ps1/renderer.js';
import { globals } from './ps1/material.js';
import { TEXTURE_METRES, warmTextures } from './ps1/textures.js';
import { AudioEngine } from './audio/engine.js';
import { Input } from './input/input.js';
import { UI } from './ui/ui.js';
import { loadSettings, saveSettings } from './ui/settings.js';
import { Game } from './game.js';
import { GameState } from './story/state.js';

const $ = (id) => document.getElementById(id);

async function boot() {
  const canvas = $('view'), settings = loadSettings();
  const ps1 = new PS1Renderer(canvas);
  const input = new Input({ surface: canvas, touchRoot: $('touch'), settings });
  const ui = new UI($('ui'), { input, settings });
  const audio = new AudioEngine();
  const state = new GameState();
  // Painting every texture takes a few seconds on a phone. Do it in slices so the loading text can move.
  const names = Object.keys(TEXTURE_METRES), loading = $('loading');
  for (let i = 0; i < names.length; i += 6) { await warmTextures(names.slice(i, i + 6), 12); loading.textContent = `Loading${'.'.repeat(1 + ((i / 6) % 3))}`; }
  state.load();

  const apply = () => {
    globals.uWobble.value = settings.wobble; globals.uAffine.value = 0.65 * settings.wobble;
    ps1.settings.brightness = settings.brightness; ps1.settings.haze = settings.haze;
    game.player.settings.bob = settings.bob;
    audio.setMasterVolume(settings.volume);
  };
  const game = new Game({ ps1, audio, input, ui, settings, state });
  apply();
  ui.onSettings = apply;
  ui.onSound = (name) => audio.play(name, {});

  // Sound may only start from a gesture; keep trying until the browser lets us.
  const wakeAudio = () => { audio.start(); };
  for (const e of ['pointerdown', 'pointerup', 'keydown', 'touchend']) addEventListener(e, wakeAudio, { passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? audio.suspend() : audio.resume()));

  const runTitle = async () => {
    input.setTouchVisible(false);
    game.showTitle();
    ui.fade(0, 2.5, '#000');
    const choice = await ui.title({ hasSave: GameState.hasSave(), backdrop: false });
    audio.start();
    input.setTouchVisible(true);
    await game.begin(choice);
  };
  game.onJournal = async () => {
    const result = await ui.journal(state.journal());
    saveSettings(settings); apply();
    if (result === 'title') { await ui.fade(1, 0.8, '#000'); runTitle(); }
  };

  addEventListener('resize', () => game.resize());
  game.resize();
  runTitle();
  $('loading')?.remove();

  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; // a tab that slept must not leap forward
    input.update(dt); ui.update(dt);
    if (input.pressed('interact')) wakeAudio(); // a controller button counts as a gesture in Chrome
    game.update(dt);
    game.render();
  };
  requestAnimationFrame(frame);
  if (new URLSearchParams(location.search).has('debug')) window.game = game;
}

boot().catch((e) => { console.error(e); const l = $('loading'); if (l) l.textContent = 'The house could not be loaded. ' + e.message; });
