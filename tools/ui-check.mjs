// Plays through every UI screen three ways - controller, touch, keyboard - in a headless browser.
//   node tools/ui-check.mjs [--shots]     exit code 1 if anything fails; --shots also saves pictures to .shots/ui-*
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require(path.join(process.env.NODE_PATH?.split(':')[0] ?? '/opt/node22/lib/node_modules', 'playwright')); }

const SHOTS = process.argv.includes('--shots');
const { server, url } = await serve();
const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let passed = 0; const failed = [];
const check = (name, ok, got) => { if (ok) passed++; else { failed.push(name); console.log(`FAIL ${name}${got === undefined ? '' : `  got ${JSON.stringify(got)}`}`); } };

async function open(query, { w = 915, h = 412, touch = false, dpr = 1, reducedMotion = 'no-preference', pads = false, before = null, mock = 0, history = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: dpr, reducedMotion });
  const page = await ctx.newPage(), errors = [];
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall|GL Driver Message/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e.stack ?? e)));
  if (pads) await page.addInitScript(() => {
    // A SHIELD controller in slot 2, next to an empty slot and something that is not a gamepad.
    const button = () => ({ pressed: false, touched: false, value: 0 });
    window.pad = { id: 'NVIDIA Corporation NVIDIA Controller v01.04 (Vendor: 0955 Product: 7214)', index: 2, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, button), rumbles: [], vibrationActuator: { playEffect: (t, o) => { window.pad.rumbles.push(o); return Promise.resolve('complete'); } } };
    window.plugged = true;
    navigator.getGamepads = () => [null, { id: 'uinput-fpc', index: 1, connected: true, mapping: '', axes: [], buttons: [button()] }, window.plugged ? window.pad : null, null];
  });
  if (before) await page.addInitScript(before);
  if (history) await page.goto(`${url}/game/dev/kit.html`);
  await page.goto(`${url}/game/dev/ui.html?mock=${mock}&${query}`);
  await page.waitForFunction(() => window.dev?.ready && document.fonts.status === 'loaded');
  await page.waitForTimeout(350); // past the tap guard of a new screen
  const p = {
    page, errors, ctx,
    top: () => page.evaluate(() => dev.ui.stack.at(-1)?.constructor.name ?? null),
    log: () => page.evaluate(() => dev.log),
    get: (fn, arg) => page.evaluate(fn, arg),
    show: async (name) => { await page.evaluate((n) => { dev.show[n](); }, name); await page.waitForTimeout(350); },
    frames: (n = 3) => page.evaluate((k) => new Promise((r) => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : r()); f(); }), n),
    shot: async (name) => { if (SHOTS) { await mkdir('.shots', { recursive: true }); await page.screenshot({ path: `.shots/ui-${name}.png` }); } },
    done: async (name) => { check(`${name}: no console errors`, errors.length === 0, errors); await ctx.close(); },
  };
  return p;
}

/** The same walk through all screens; `hands` knows how to press things. */
async function playthrough(name, p, hands) {
  const has = async (label, want, got) => check(`${name}: ${label}`, JSON.stringify(got) === JSON.stringify(want), got);
  await has('starts on the title', 'TitleScreen', await p.top());
  await p.shot(`${name}-title`);
  await hands.a(); await p.frames();
  await has('one press starts a new game', [['title', 'new']], await p.log());
  await has('and nothing else', [null, []], [await p.top(), await p.get(() => dev.game)]);

  await p.show('walk'); await hands.interact(); await p.frames();
  await has('the game sees interact', ['interact'], await p.get(() => dev.game.splice(0)));

  await p.show('prompt'); await p.shot(`${name}-prompt`);
  await has('prompt text', 'Turn off the tap', await p.get(() => document.querySelector('.prompt-text').textContent));
  await has('glyph for this device', hands.glyph, await p.get(() => [...document.querySelectorAll('.prompt .glyph > span')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.className)));

  await p.get(() => { dev.ui.caption('Quiet.', 0.6).then(() => dev.log.push(['caption'])); }); await p.page.waitForTimeout(500);
  await has('caption typed out', 'Quiet.', await p.get(() => document.querySelector('.caption span').textContent));
  await p.page.waitForTimeout(700); await has('caption ends by itself', ['caption'], (await p.log()).at(-1));

  await p.show('examine'); await p.shot(`${name}-examine`);
  await hands.turn(); await p.page.waitForTimeout(750);
  await has('the photo turned over', true, await p.get(() => document.querySelector('.card').classList.contains('is-back'))); await p.shot(`${name}-back`);
  await hands.b(); await p.frames();
  await has('put down', ['examine', { flipped: true }], (await p.log()).at(-1));
  await p.show('examine'); await hands.b(); await p.frames(); await has('put down unturned', ['examine', { flipped: false }], (await p.log()).at(-1));
  await has('the game saw none of it', [], await p.get(() => dev.game.splice(0)));

  await hands.journal(); await p.frames(); await has('the journal button reaches the game', ['journal'], await p.get(() => dev.game.splice(0)));
  await p.show('journal'); await p.shot(`${name}-journal`);
  await has('opens at the newest fragment', await p.get(() => dev.entries.at(-1).text), await p.get(() => document.querySelector('.journal-page').textContent));
  await hands.fragment(); await p.frames();
  await has('another fragment', await p.get(() => dev.entries.at(-3).text), await p.get(() => document.querySelector('.journal-page').textContent));
  await hands.settings(); await p.page.waitForTimeout(350); await has('settings', 'SettingsScreen', await p.top()); await p.shot(`${name}-settings`);
  await hands.louder(); await p.frames();
  await has('a setting changed and was stored', [0.7, 0.7], await p.get(() => [dev.settings.volume, JSON.parse(localStorage['the-house.settings']).volume]));
  await hands.b(); await p.page.waitForTimeout(350); await has('back in the journal, not further', 'JournalScreen', await p.top());
  await hands.leave(); await p.page.waitForTimeout(350); await has('asks first', 'AskScreen', await p.top()); await p.shot(`${name}-ask`);
  await hands.no(); await p.page.waitForTimeout(350); await has('stays', 'JournalScreen', await p.top());
  await hands.leave(); await p.page.waitForTimeout(350); await hands.yes(); await p.frames();
  await has('return to title', ['journal', 'title'], (await p.log()).at(-1));
  await p.show('journal'); await hands.b(); await p.frames(); await has('close', ['journal', 'close'], (await p.log()).at(-1));
  await has('the game saw none of that either', [], await p.get(() => dev.game.splice(0)));

  await p.get(() => { history.replaceState(history.state, '', '?save=1'); }); // the dev page reads its options once, so ask the UI itself
  await p.get(() => { dev.ui.title({ hasSave: true }).then((c) => dev.log.push(['title', c])); }); await p.page.waitForTimeout(350);
  await hands.startOver(); await p.page.waitForTimeout(350); await has('starting over asks first', 'AskScreen', await p.top());
  await hands.no(); await p.page.waitForTimeout(350); await has('kept', 'TitleScreen', await p.top());
  await hands.goOn(); await p.frames(); await has('continue', ['title', 'continue'], (await p.log()).at(-1));
}

// ---- controller
{
  const p = await open('screen=title', { pads: true, touch: true });
  const hold = async (i, ms = 50) => { await p.get((n) => { pad.buttons[n].pressed = true; pad.buttons[n].value = 1; }, i); await p.page.waitForTimeout(ms); await p.get((n) => { pad.buttons[n].pressed = false; pad.buttons[n].value = 0; }, i); await p.page.waitForTimeout(50); };
  const press = async (...is) => { for (const i of is) await hold(i); };
  const [A, B, START, UP, DOWN, LEFT, RIGHT] = [0, 1, 9, 12, 13, 14, 15];
  await playthrough('controller', p, {
    glyph: ['glyph-pad'], a: () => press(A), b: () => press(B), interact: () => press(A), turn: () => press(A), journal: () => press(START),
    fragment: () => press(UP, UP), settings: () => press(DOWN, DOWN, DOWN, A), louder: () => press(DOWN, DOWN, LEFT),
    leave: () => press(LEFT, LEFT, RIGHT, A), no: () => press(A), yes: () => press(RIGHT, A), startOver: () => press(RIGHT, A), goOn: () => press(LEFT, A),
  });
  // held buttons must not run on into the next screen
  await p.show('examine'); await p.get(() => { pad.buttons[0].pressed = true; }); await p.page.waitForTimeout(1500);
  check('controller: holding A turns the photo once', await p.get(() => dev.ui.stack[0].to === 1)); await p.get(() => { pad.buttons[0].pressed = false; }); await p.frames(); await press(B);
  await p.get(() => { dev.game.length = 0; pad.buttons[1].pressed = true; }); await p.frames(); await p.show('examine'); await p.page.waitForTimeout(400);
  check('controller: a B held from before does not close a new screen', (await p.top()) === 'ExamineScreen'); await p.get(() => { pad.buttons[1].pressed = false; }); await p.frames(); await press(B);
  await p.get(() => { dev.game.length = 0; });
  // the same press that closes a screen is not seen by the game, and modal lasts through that frame
  const modal = await p.get(async () => { dev.show.examine(); const seen = []; const wait = () => new Promise((r) => requestAnimationFrame(r)); await wait(); await wait(); pad.buttons[1].pressed = true; for (let i = 0; i < 60 && dev.ui.stack.length; i++) await wait(); seen.push(dev.ui.modal); await wait(); await wait(); seen.push(dev.ui.modal); pad.buttons[1].pressed = false; return seen; });
  check('controller: modal covers the closing frame, then ends', JSON.stringify(modal) === '[true,false]', modal);
  // walking, then the controller dies
  await p.get(() => { pad.axes = [0, -1, 0.9, 0]; }); await p.page.waitForTimeout(300);
  const a = await p.get(() => ({ ...dev.view })); check('controller: walks and turns', a.z !== 0 && a.yaw < 0, a);
  check('controller: touch controls hidden', await p.get(() => getComputedStyle(document.querySelector('.touch')).visibility === 'hidden'));
  await p.get(() => { plugged = false; }); await p.page.waitForTimeout(400);
  const b = await p.get(() => ({ ...dev.view })); await p.page.waitForTimeout(200); const c = await p.get(() => ({ ...dev.view }));
  check('controller unplugged: stands still', JSON.stringify(b) === JSON.stringify(c), [b, c]);
  check('controller unplugged: touch controls and glyphs', await p.get(() => getComputedStyle(document.querySelector('.touch')).visibility === 'visible' && document.querySelector('#ui').dataset.device === 'touch'));
  await p.get(() => { plugged = true; pad.axes = [0, 0, 0, 0]; }); await p.frames();
  check('controller plugged in again', await p.get(() => dev.input.device === 'gamepad'));
  await p.done('controller');
}

// ---- touch, with real touch events
{
  const p = await open('screen=title', { touch: true, dpr: 2.625 });
  const cdp = await p.ctx.newCDPSession(p.page);
  const send = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([id, x, y]) => ({ id, x, y })) });
  const tapAt = async (x, y) => { await send('touchStart', [0, x, y]); await p.page.waitForTimeout(40); await send('touchEnd'); await p.page.waitForTimeout(80); };
  const tap = async (selector, text) => {
    const at = await p.get(([s, t]) => { const e = [...document.querySelectorAll(s)].filter((x) => !x.closest('.is-leaving') && (!t || x.textContent.includes(t))).at(-1); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width, r.height]; }, [selector, text]);
    if (!at) throw new Error(`nothing to tap: ${selector} ${text ?? ''}`);
    check(`touch: ${text ?? selector} is at least 48 px`, at[2] >= 47.9 && at[3] >= 47.9, at.slice(2));
    await tapAt(at[0], at[1]);
  };
  const row = (label, side) => p.get(([l, s]) => { const r = [...document.querySelectorAll('.row')].find((e) => e.textContent.startsWith(l)); r.scrollIntoView({ block: 'nearest' }); const b = r.querySelectorAll('.notch')[s].getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, [label, side]);
  await playthrough('touch', p, {
    glyph: ['glyph-touch'], a: () => tapAt(500, 200), b: () => tap('.foot .hint:last-child'), interact: () => tap('.touch-interact'), turn: () => tap('.card'), journal: () => tap('.touch-journal'),
    fragment: () => tap('.journal-list .menu-item:nth-last-child(3)'), settings: () => tap('.journal .foot .menu-item', 'Settings'), louder: async () => tapAt(...(await row('Sound', 0))),
    leave: () => tap('.journal .foot .menu-item', 'Return to title'), no: () => tap('.ask .menu-item:first-child'), yes: () => tap('.ask .menu-item:last-child'),
    startOver: () => tap('.title .menu-item', 'Start over'), goOn: () => tap('.title .menu-item', 'Continue'),
  });
  // walk, look and tap at once
  await p.get(() => { Object.assign(dev.view, { x: 0, z: 0, yaw: 0, pitch: 0 }); dev.game.length = 0; });
  await send('touchStart', [1, 150, 300]); await send('touchMove', [1, 150, 240]); await p.page.waitForTimeout(200);
  await send('touchStart', [1, 150, 240], [2, 650, 180]);
  for (let i = 1; i <= 6; i++) { await send('touchMove', [1, 150, 240], [2, 650 + i * 12, 180]); await p.page.waitForTimeout(20); }
  await send('touchEnd', [2, 722, 180]); await p.page.waitForTimeout(60); // touchEnd lists the fingers that lift
  await p.shot('touch-walking');
  await send('touchStart', [1, 150, 240], [3, 700, 150]); await p.page.waitForTimeout(40); await send('touchEnd', [3, 700, 150]); await p.page.waitForTimeout(80);
  const v = await p.get(() => ({ ...dev.view, game: [...dev.game], move: dev.input.move.y }));
  check('touch: walks and looks at once', v.z < -0.1 && v.yaw < -0.2, v); check('touch: tapping the right side interacts, still walking', v.game.join() === 'interact' && v.move > 0.9, v);
  await send('touchEnd'); await p.page.waitForTimeout(60); check('touch: lifting stops', await p.get(() => dev.input.move.y === 0 && dev.input.look.x === 0));
  // nothing the browser would like to do with those fingers
  const calm = await p.get(() => ({ scroll: [scrollX, scrollY], scale: visualViewport.scale, sel: String(getSelection()), touch: getComputedStyle(document.body).touchAction, select: getComputedStyle(document.body).userSelect, menu: !document.querySelector('canvas').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })) }));
  await tapAt(600, 200); await tapAt(600, 200); await send('touchStart', [1, 600, 100]); await send('touchMove', [1, 600, 380]); await send('touchEnd');
  check('touch: no zoom, scroll, selection or long-press menu', calm.scale === 1 && calm.sel === '' && calm.touch === 'none' && calm.select === 'none' && calm.menu && (await p.get(() => scrollY === 0 && visualViewport.scale === 1)), calm);
  // a double tap must not reach the screen underneath
  await p.show('journal'); const at = await p.get(() => { const r = [...document.querySelectorAll('.journal .foot .menu-item')].at(0).getBoundingClientRect(); return [r.x + 30, r.y + 24]; });
  await tapAt(...at); await tapAt(...at); check('touch: double tap opens one screen', (await p.get(() => dev.ui.stack.length)) === 2);
  await p.done('touch');
}

// ---- keyboard, and mouse drag
{
  const p = await open('screen=title', {});
  const k = async (...keys) => { for (const key of keys) { await p.page.keyboard.press(key, { delay: 30 }); await p.page.waitForTimeout(50); } };
  await playthrough('keyboard', p, {
    glyph: ['glyph-key'], a: () => k('Enter'), b: () => k('Escape'), interact: () => k('e'), turn: () => k('e'), journal: () => k('Tab'),
    fragment: () => k('ArrowUp', 'w'), settings: () => k('s', 's', 'ArrowDown', 'Enter'), louder: () => k('ArrowDown', 'ArrowDown', 'ArrowLeft'),
    leave: () => k('ArrowLeft', 'ArrowLeft', 'ArrowRight', 'Enter'), no: () => k('Backspace'), yes: () => k('d', 'Enter'), startOver: () => k('ArrowRight', 'Enter'), goOn: () => k('ArrowLeft', 'Enter'),
  });
  await p.get(() => Object.assign(dev.view, { x: 0, z: 0, yaw: 0, pitch: 0 }));
  await p.page.keyboard.down('w'); await p.page.waitForTimeout(200); await p.get(() => window.dispatchEvent(new Event('blur'))); await p.frames();
  const z = await p.get(() => dev.view.z); await p.page.waitForTimeout(200); check('keyboard: losing focus stops the walk', z < 0 && z === (await p.get(() => dev.view.z)), z); await p.page.keyboard.up('w');
  await p.page.mouse.move(500, 200); await p.page.mouse.down(); await p.page.mouse.move(600, 180, { steps: 5 }); await p.page.mouse.up(); await p.frames();
  const v = await p.get(() => dev.view); check('mouse: drag looks right and up', v.yaw < -0.2 && v.pitch > 0.02, v);
  await p.done('keyboard');
}

// ---- the phone around the game
{
  const p = await open('screen=title', { touch: true, history: true, before: () => {
    window.asked = []; window.fakeFull = null;
    Object.defineProperty(document, 'fullscreenElement', { get: () => window.fakeFull }); Object.defineProperty(document, 'fullscreenEnabled', { get: () => true });
    Element.prototype.requestFullscreen = function () { asked.push(['fullscreen', navigator.userActivation.isActive]); window.fakeFull = this; return Promise.resolve(); };
    Object.defineProperty(screen.orientation, 'lock', { value: (o) => { asked.push(['lock', o]); return Promise.resolve(); } });
    Object.defineProperty(navigator, 'wakeLock', { value: { request: (t) => { asked.push(['wake', t]); return Promise.resolve(Object.assign(new EventTarget(), { release() {} })); } } });
  } });
  await p.page.touchscreen.tap(500, 200); await p.page.waitForTimeout(300);
  const asked = await p.get(() => asked); check('starting asks for fullscreen inside the gesture, landscape and wake lock', JSON.stringify(asked) === JSON.stringify([['wake', 'screen'], ['fullscreen', true], ['lock', 'landscape']]) , asked);
  await p.page.touchscreen.tap(700, 200); await p.frames(); // any gesture arms the guard
  const here = p.page.url();
  await p.show('examine');
  await p.page.goBack({ waitUntil: 'commit' }).catch(() => {}); await p.page.waitForTimeout(400);
  check('Back closes the photo and stays in the game', p.page.url() === here && (await p.top()) === null, [p.page.url(), await p.top()]);
  await p.page.goBack({ waitUntil: 'commit' }).catch(() => {}); await p.page.waitForTimeout(400); await p.page.goBack({ waitUntil: 'commit' }).catch(() => {}); await p.page.waitForTimeout(400);
  check('Back while walking does nothing', p.page.url() === here && (await p.top()) === null, p.page.url());
  await p.show('title'); await p.page.goBack({ waitUntil: 'commit' }).catch(() => {}); await p.page.waitForTimeout(300);
  check('Back on the title warns first', p.page.url() === here && (await p.get(() => document.querySelector('.toast').textContent)) === 'Back once more to leave', p.page.url()); await p.shot('back-warning');
  await p.page.goBack({ waitUntil: 'commit' }).catch(() => {}); await p.page.waitForTimeout(400);
  check('and a second Back leaves', p.page.url() !== here, p.page.url());
  await p.ctx.close();
}

// ---- shapes of screens
for (const [name, w, h, dpr] of [['16x9', 640, 360, 3], ['20x9', 800, 360, 3], ['21x9', 915, 392, 2.75], ['bars', 780, 320, 2.625], ['16x9pad', 640, 360, 3], ['desktop', 1280, 720, 1]]) {
  const p = await open('screen=title&save=1', { w, h, dpr, touch: name !== 'desktop', pads: name.endsWith('pad') });
  for (const s of ['title', 'prompt', 'examine', 'back', 'journal', 'settings', 'ask']) {
    await p.get(() => { while (dev.ui.stack.length) dev.ui.close(dev.ui.stack.at(-1)); }); await p.page.waitForTimeout(420); await p.show(s); await p.page.waitForTimeout(300);
    const out = await p.get(() => [...document.querySelectorAll('.is-open:not(.is-covered) .menu-item, .is-open .hint, .is-open .card, .is-open h1, .is-open p, .prompt-text')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && !e.closest('.journal-list, .settings-list, .journal-page') && (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5); }).map((e) => `${e.className}:${e.textContent.slice(0, 20)}`));
    check(`${name}: ${s} fits`, out.length === 0, out); await p.shot(`${name}-${s}`);
  }
  await p.done(name);
}
{
  const p = await open('screen=journal', { w: 412, h: 915, dpr: 2.625, touch: true }); await p.shot('portrait');
  check('portrait: asks to turn the phone, and the game waits', await p.get(() => getComputedStyle(document.querySelector('.rotate')).display === 'grid' && dev.ui.modal));
  await p.page.setViewportSize({ width: 915, height: 412 }); await p.page.waitForTimeout(300);
  check('landscape: back where we were', await p.get(() => getComputedStyle(document.querySelector('.rotate')).display === 'none' && dev.ui.stack[0].constructor.name === 'JournalScreen'));
  await p.done('rotation');
}
{
  const p = await open('screen=back', { reducedMotion: 'reduce' });
  check('reduced motion: photo turns at once, text is not typed', await p.get(async () => { dev.ui.caption('A long line of text that would take a while.'); return dev.ui.stack[0].k === 1 && document.querySelector('.untyped').textContent === ''; }));
  await p.done('reduced motion');
}

await browser.close(); server.close();
console.log(`${passed} passed, ${failed.length} failed`);
process.exitCode = failed.length ? 1 : 0;
