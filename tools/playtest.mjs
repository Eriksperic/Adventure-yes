// Plays the real game headlessly, reading and steering it through ?debug (window.game). Exits 1 on any failure.
//   node tools/playtest.mjs [--shots] [--only name]
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { serve } from './serve.mjs';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }

const shots = process.argv.includes('--shots'), only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
if (shots) await mkdir('.shots/play', { recursive: true });
const { server, url } = await serve();
const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}`); if (!ok) failed++; };

/** house: 'home' is the game; 'first' is the house that was put away, which must go on working. */
async function open({ house = 'first', save = null, w = 640, h = 288, phone = false, storage = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
  if (phone) await ctx.addInitScript(() => { delete Element.prototype.requestFullscreen; }); // a full-screen window cannot be turned
  if (!storage) await ctx.addInitScript(() => { Storage.prototype.getItem = Storage.prototype.setItem = () => { throw new Error('denied'); }; });
  if (save) await ctx.addInitScript((s) => { if (!sessionStorage.seeded) { localStorage.setItem('the-house/save', s); localStorage.setItem('the-house/home', s); sessionStorage.seeded = '1'; } }, JSON.stringify(save));
  const page = await ctx.newPage(); page.errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) page.errors.push(m.text()); });
  page.on('pageerror', (e) => page.errors.push(e.stack ?? String(e)));
  await page.goto(`${url}/game/?debug${house === 'first' ? '&house=first' : ''}`);
  await page.waitForFunction(() => window.game?.mode === 'title', null, { timeout: 60000 });
  await page.waitForTimeout(800);
  page.shot = async (name) => { if (shots) await page.screenshot({ path: `.shots/play/${name}.png` }); };
  /** Wait in game time, so a slow machine sees the same story. Falls back to the clock while a screen is open. */
  page.sleep = async (ms) => { const t = await page.evaluate(() => game.time), w = Date.now(); while (Date.now() - w < ms * 5) { await page.waitForTimeout(80); if (await page.evaluate(([t, ms]) => game.time - t >= ms / 1000, [t, ms])) return; if (Date.now() - w > ms && await page.evaluate(() => game.ui.modal)) return; } };
  page.mode = (m, t = 60000) => page.waitForFunction((x) => window.game.mode === x && !window.game.ui.modal, m, { timeout: t });
  page.tap = async (k, hold = 90) => { await page.keyboard.down(k); await page.waitForTimeout(hold); await page.keyboard.up(k); await page.waitForTimeout(120); };
  /** From the title to standing in the living room. */
  page.start = async () => { for (let i = 0; i < 40 && await page.evaluate(() => game.mode === 'title'); i++) { await page.tap('Enter'); await page.waitForTimeout(700); } await page.waitForFunction(() => game.awaitingStand, null, { timeout: 60000 }); await page.shot('wake'); await page.tap('KeyW', 200); await page.mode('play'); };
  /** Stand in front of a target and look at it. Uses the real player, walls and target picking. */
  page.face = (id, dist = 1.0) => page.evaluate(async ([id, dist]) => {
    const g = window.game, t = g.space.targets.find((x) => x.id === id); if (!t) return { err: `no target ${id} in ${g.spaceId}` };
    const { slide } = await import('/game/js/house/collide.js');
    let best = null;
    const radii = []; for (let r = dist; r < 1.9; r += 0.12) radii.push(r); for (let r = dist - 0.12; r > 0.4; r -= 0.12) radii.push(r); // closer than comfortable only where there is no room to step back
    for (const r of radii) for (let a = 0; a < 6.28; a += 0.26) {
      const x = t.center.x + Math.sin(a) * r, z = t.center.z + Math.cos(a) * r; if (!g.space.roomAt(x, z)) continue;
      const s = slide({ x, z }, 0, 0, g.space.colliders, 0.28); if (Math.hypot(s.x - x, s.z - z) > 0.02) continue;
      const y = g.space.floorY(x, z), eye = y + g.player.eyeHeight, yaw = Math.atan2(x - t.center.x, z - t.center.z), pitch = Math.atan2(t.center.y - eye, Math.hypot(x - t.center.x, z - t.center.z));
      if (Math.abs(pitch) > 1.3) continue;
      g.player.teleport({ pos: [x, y, z], yaw }); g.player.pitch = pitch; g.player.update(0, { move: { x: 0, y: 0 }, look: { x: 0, y: 0 } }, g.space); g.camera.updateMatrixWorld(true);
      g._pick(); if (g.target?.id === id) return { ok: true }; best ??= g.target?.id ?? 'nothing';
    }
    return { err: `${id}: got ${best}` };
  }, [id, dist]);
  page.use = async (id) => { const r = await page.face(id); if (r.err) { check(false, `reach ${r.err}`); return false; } await page.waitForTimeout(150); await page.tap('KeyE'); return true; };
  /** From the journal to the title. Returns while the picture is still fading. */
  page.leave = async () => { await page.tap('KeyJ'); await page.sleep(400); await page.evaluate(() => game.ui.stack[0]._leave()); await page.waitForTimeout(400); await page.tap('ArrowRight'); await page.keyboard.press('Enter'); await page.waitForFunction(() => !game.ui.modal); };
  page.title = () => page.waitForFunction(() => game.mode === 'title' && game.ui.stack.length === 1, null, { timeout: 60000 });
  page.door = async (id, to) => { if (!await page.use(id)) return; await page.waitForFunction((s) => game.spaceId === s && game.mode === 'play', to, { timeout: 60000 }).catch(() => {}); check(await page.evaluate(() => game.spaceId) === to, `${id} leads to ${to}`); await page.waitForTimeout(900); };
  return page;
}
const noErrors = (page) => check(page.errors.length === 0, `no console errors${page.errors.length ? `: ${page.errors.slice(0, 3).join(' | ')}` : ''}`);
const has = (page, id) => page.evaluate((x) => game.state.has(x), id);

const scenarios = {
  async walkthrough() {
    const page = await open(); await page.shot('title');
    check(await page.evaluate(() => game.mode) === 'title', 'title screen');
    await page.start(); await page.shot('standing');
    const p0 = await page.evaluate(() => game.player.position.z); await page.keyboard.down('KeyA'); await page.sleep(900); await page.keyboard.up('KeyA');
    check(Math.abs(await page.evaluate(() => game.player.position.z) - p0) > 0.3, 'walking works');
    // every target in every space can be reached and prompts
    for (const s of ['main', 'bath', 'bed', 'stairs', 'hall2', 'bed2', 'empty']) {
      const ids = await page.evaluate((s) => { const g = game, d = g.spaces[s].doors[0]; g.enter(s, d.spawn); return g.space.targets.map((t) => t.id); }, s);
      const bad = []; for (const id of ids) { const r = await page.face(id); if (r.err) bad.push(r.err); }
      check(bad.length === 0, `${s}: all ${ids.length} targets reachable ${bad.join('; ')}`);
    }
    noErrors(page); await page.context().close();
  },
  /** The game as it opens now: midnight in the garden, then the sofa. */
  async opening() {
    let page = await open({ house: 'home', save: null }); await page.shot('home_title');
    check(await page.evaluate(() => game.mode === 'title' && !!game.outside && Object.keys(game.spaces).join() === 'old,old_living,old_bath,old_bedroom,old_small,old_cellar'), 'only the one house, seen from the garden');
    check(!await page.evaluate(() => game.ui.stack[0].hasSave), 'nothing to continue yet');
    await page.start(); await page.shot('home_start'); check(await page.evaluate(() => game.spaceId === 'old_living' && game.space.roomAt(game.player.position.x, game.player.position.z) != null), 'standing in the living room');
    const z = await page.evaluate(() => game.player.position.z); await page.keyboard.down('KeyW'); await page.sleep(900); await page.keyboard.up('KeyW'); check(await page.evaluate((z) => game.player.position.z - z > 0.3, z), 'walking works');
    for (const s of await page.evaluate(() => Object.keys(game.spaces))) {
      const ids = await page.evaluate((s) => { const g = game, d = g.spaces[s].doors[0]; g.enter(s, d.spawn); return g.space.targets.map((t) => t.id); }, s), bad = [];
      for (const id of ids) { const r = await page.face(id); if (r.err) bad.push(r.err); } check(bad.length === 0, `${s}: all ${ids.length} targets reachable ${bad.join('; ')}`);
    }
    for (const [space, door] of [['old', 'out'], ['old_cellar', 'deep']]) { await page.evaluate((s) => game.enter(s, game.spaces[s].doors[0].spawn), space); await page.use(`${space}/${door}`); await page.sleep(500); check(await page.evaluate((s) => game.spaceId === s && game.mode === 'play' && /Locked/.test(game.ui._caption?.text ?? document.body.innerText), space), `${space}/${door} is locked`); }
    await page.evaluate(() => game.enter('old_living', game.spaces.old_living.doors[0].spawn)); await page.use('old_fire'); await page.sleep(700); check(await has(page, 'old_fire'), 'the fire is written down');
    await page.leave(); await page.title(); check(await page.evaluate(() => game.ui.stack[0].hasSave), 'the title offers Continue'); await page.waitForTimeout(1200); await page.shot('home_title_continue');
    await page.reload(); await page.waitForFunction(() => window.game?.mode === 'title', null, { timeout: 60000 }); await page.waitForTimeout(800); await page.start(); check(await has(page, 'old_fire') && await page.evaluate(() => game.spaceId === 'old_living'), 'and it is all still there after closing the tab');
    await page.evaluate(() => game.enter('old_living', game.spaces.old_living.doors[1].spawn)); await page.use('old_porch_door'); await page.sleep(400); check(await page.evaluate(() => game.spaceId === 'old_living' && game.mode === 'play'), 'the porch door stays shut');
    check(await page.evaluate(() => ['old/old_kitchen', 'old_living/old_dining'].every((k) => { const [s, r] = k.split('/'); return !!game.spaces[s].roomGroups[r].getObjectByName('garden'); })), 'the garden is outside the kitchen and the dining room');
    noErrors(page); await page.context().close();
  },
  async things() {
    const page = await open(); await page.start();
    const steps = [['tv', 'tv', 2500], ['phone', 'phone', 9000], ['bookshelf', 'bookshelf', 500], ['wall_clock', 'clock', 500], ['faucet', 'faucet', 3000], ['fridge', 'fridge', 2500], ['kitchen_table', 'table', 500], ['height_marks', 'height_marks', 500], ['thermostat', 'thermostat', 500], ['main/window', 'window', 500]];
    for (const [id, frag, ms] of steps) { await page.use(id); await page.sleep(ms); check(await has(page, frag), `${id} -> ${frag}`); await page.shot(`use_${id.replace('/', '_')}`); }
    await page.use('photo_1'); await page.sleep(900); await page.shot('photo_front');
    check(await page.evaluate(() => game.ui.modal), 'photo opens'); await page.tap('KeyE'); await page.sleep(1200); await page.shot('photo_back');
    await page.tap('Escape'); await page.mode('play'); await page.sleep(400); check(await has(page, 'photo_1'), 'photo_1 noticed after turning it over'); await page.shot('photo_noticed');
    await page.use('couch'); await page.sleep(4000); await page.shot('sitting'); check(await page.evaluate(() => game.awaitingStand), 'sitting'); await page.tap('KeyW', 200); await page.mode('play');
    await page.tap('KeyJ'); await page.sleep(900); await page.shot('journal'); check(await page.evaluate(() => game.ui.modal), 'journal opens'); await page.tap('Escape'); await page.mode('play'); check(true, 'journal closes');
    noErrors(page);
    await page.reload(); await page.waitForFunction(() => window.game?.mode === 'title', null, { timeout: 60000 }); await page.waitForTimeout(1200); await page.shot('title_continue');
    await page.start(); check(await has(page, 'tv') && !await page.evaluate(() => game.isOn('tv')), 'save restores journal and switches');
    await page.context().close();
  },
  async doors() {
    const page = await open(); await page.start();
    await page.door('main/front', 'main'); check(await page.evaluate(() => game.player.position.z < 0), 'front door comes in at the kitchen'); check(await has(page, 'front_door'), 'front_door noticed'); await page.shot('from_front');
    await page.door('main/bath', 'bath'); await page.shot('bath'); await page.use('mirror'); await page.sleep(3500); await page.shot('mirror'); check(await has(page, 'mirror'), 'mirror');
    await page.use('toothbrushes'); await page.sleep(400); check(await has(page, 'toothbrushes'), 'toothbrushes'); await page.door('bath/out', 'main');
    await page.door('main/bed', 'bed'); await page.shot('bed');
    for (const [id, f] of [['bed_left', 'bed_made'], ['bed_right', 'bed_unmade'], ['baby_monitor', 'monitor']]) { await page.use(id); await page.sleep(1800); check(await has(page, f), f); }
    for (const id of ['calendar', 'drawing']) { await page.use(id); await page.sleep(1000); await page.shot(id); await page.tap('Escape'); await page.mode('play'); await page.sleep(300); check(await has(page, id), id); }
    await page.use('dresser'); await page.sleep(1500); await page.shot('drawer_open'); await page.use('dresser'); await page.sleep(1200); await page.shot('drawer_note'); await page.tap('Escape'); await page.mode('play'); await page.sleep(300); check(await has(page, 'drawer'), 'drawer');
    await page.door('bed/closet', 'empty'); await page.sleep(4500); await page.shot('empty'); check(await has(page, 'empty'), 'empty'); await page.door('empty/out', 'bed'); await page.door('bed/out', 'main');
    noErrors(page); await page.context().close();
  },
  async night() {
    const ids = ['couch', 'tv', 'phone', 'bookshelf', 'clock', 'window', 'faucet', 'fridge', 'table', 'front_door'];
    const page = await open({ save: { version: 1, fragments: ids, switches: {}, flags: {}, visit: 1 } }); await page.start();
    await page.door('main/stairs', 'stairs'); await page.shot('stairs_bottom');
    await page.evaluate(() => { game.player.yaw = 0; }); await page.keyboard.down('KeyW');
    await page.waitForFunction(() => game.player.position.z < 0.9, null, { timeout: 60000 }).catch(() => {}); await page.keyboard.up('KeyW');
    check(await page.evaluate(() => Math.abs(game.player.position.y - 2.6) < 0.05), 'walked up the stairs'); await page.shot('stairs_top');
    await page.door('stairs/top', 'hall2'); await page.shot('hall2'); const x0 = await page.evaluate(() => game.space.doors.find((d) => d.id === 'bed').position.x);
    await page.evaluate(() => { game.player.yaw = Math.PI / 2; }); await page.keyboard.down('KeyW'); await page.sleep(3500); await page.shot('hall2_mid');
    await page.waitForFunction(() => game.player.position.x < -5.6, null, { timeout: 90000 }).catch(() => {}); await page.keyboard.up('KeyW');
    const x1 = await page.evaluate(() => game.space.doors.find((d) => d.id === 'bed').position.x); check(x0 === 0 && x1 < -6.9, `hallway stretched (${x0} -> ${x1})`); check(await has(page, 'upstairs'), 'upstairs');
    await page.door('hall2/bed', 'bed2'); await page.shot('bed2');
    check(!await page.evaluate(() => game.state.tired), 'not tired yet at 11'); await page.use('bed2/bed_left'); await page.sleep(500); check(await page.evaluate(() => game.mode) === 'play', 'cannot sleep yet'); await page.shot('not_tired');
    await page.use('bed2/baby_monitor'); await page.sleep(500); check(await page.evaluate(() => game.state.tired), 'tired at 12');
    await page.use('bed2/bed_left'); await page.sleep(7000); await page.shot('sleep_1'); await page.sleep(9000); await page.shot('sleep_2');
    await page.waitForFunction(() => game.state.visit === 2, null, { timeout: 120000 }); check(true, 'slept, visit 2'); await page.waitForFunction(() => game.awaitingStand, null, { timeout: 60000 }); await page.shot('wake_2');
    check(await page.evaluate(() => game.spaceId === 'main' && game.state.fragments.length === 13 - 1), 'journal kept'); await page.tap('KeyW', 200); await page.mode('play');
    check(await page.evaluate(() => game.isOn('bath_faucet') && !game.isOn('faucet')), 'the other tap is running'); noErrors(page); await page.context().close();
  },
  async evening() {
    const ids = ['tv', 'phone', 'bookshelf', 'clock', 'window', 'faucet', 'fridge', 'table', 'front_door', 'photo_1', 'photo_3'];
    const page = await open({ save: { version: 1, fragments: ids, switches: {}, flags: {}, visit: 1 }, w: 915, h: 412 }); await page.start();
    check(await page.evaluate(() => game.evening === 0), 'still afternoon at 11'); await page.use('couch'); await page.sleep(9000); await page.tap('KeyW', 200); await page.mode('play');
    await page.waitForFunction(() => { game.visitTime += 1; if (game.evening > 0.05) game._setEvening(Math.min(1, game.evening + 0.03)); return game.evening === 1; }, null, { timeout: 60000 });
    await page.evaluate(() => { game.player.teleport({ pos: [4.9, 0, 4.3], yaw: 0.9 }); game.player.pitch = -0.12; }); await page.sleep(8000); check(await page.evaluate(() => !!game.state.flags.evening), 'told that it is late'); await page.shot('evening_living');
    await page.evaluate(() => { game.setOn('living_lamp', false); game.player.teleport({ pos: [3.4, 0, 4.45], yaw: Math.PI }); }); await page.sleep(2600); await page.shot('evening_neighbour');
    await page.evaluate(() => { game.player.teleport({ pos: [6.9, 0, 2.5], yaw: Math.PI / 2 }); game.photoTime = 17; }); await page.sleep(2500); await page.evaluate(() => { game.photoTime = 17; }); await page.sleep(2500);
    check(await page.evaluate(() => [...game.emptied].sort().join()) === 'photo_1,photo_3', 'the turned-over photos emptied, unseen'); await page.evaluate(() => { game.player.teleport({ pos: [8.4, 0, 2.5], yaw: -1.8 }); }); await page.sleep(700); await page.shot('evening_hall');
    await page.evaluate(() => { game.enter('bed', game.spaces.bed.doors[0].spawn); }); await page.sleep(800); await page.shot('evening_bed'); await page.evaluate(() => { game.enter('hall2', game.spaces.hall2.doors[0].spawn); }); await page.sleep(2500); await page.shot('evening_hall2');
    noErrors(page); await page.context().close();
  },
  /** The kitchen from the scan. */
  async old() {
    const page = await open({ house: 'home' }); await page.start(); await page.door('old_living/kitchen', 'old');
    await page.use('old_coats'); await page.sleep(1500); check(await has(page, 'old_coats'), 'coats');
    await page.use('old_table'); await page.sleep(1500); check(await has(page, 'old_kitchen'), 'the other kitchen'); await page.sleep(3000); await page.shot('old_table');
    for (const id of ['old_fridge', 'old_clock', 'old_cat', 'old_poster', 'old_sideboard', 'old_chair_b', 'old_portrait_b', 'old_dresser', 'old_ball']) { await page.use(id); await page.sleep(400); check(await page.evaluate(() => !!game.ui._caption), id); }
    await page.use('old_tap'); await page.sleep(900); check(await page.evaluate(() => game.isOn('old_tap')), 'the tap runs'); await page.shot('old_tap'); await page.use('old_tap'); await page.sleep(2500);
    await page.use('old_switch'); await page.sleep(1200); check(await page.evaluate(() => !game.isOn('old_bulb')), 'the light goes out'); await page.shot('old_dark');
    noErrors(page); await page.context().close();
  },
  /** The rest of that house: every room of it, down to the cellar. */
  async rooms() {
    const page = await open({ house: 'home' }); await page.start(); await page.evaluate(() => game.enter('old', game.spaces.old.doors[0].spawn));
    await page.use('old/window'); await page.sleep(900); check(await has(page, 'forest'), 'the forest');
    // come in anywhere, turn round, and the way out is in front of you
    const stuck = await page.evaluate(() => { const g = game, bad = []; for (const id of Object.keys(g.spaces).filter((k) => k.startsWith('old'))) for (const d of g.spaces[id].doors) { g.enter(id, d.spawn); g.player.yaw += Math.PI; g.player.pitch = 0; g.player.update(0, { move: { x: 0, y: 0 }, look: { x: 0, y: 0 } }, g.space); g.camera.updateMatrixWorld(true); g._pick(); if (g.target?.id !== `${id}/${d.id}`) bad.push(`${id}/${d.id}: ${g.target?.id}`); } g.enter('old', g.spaces.old.doors[0].spawn); return bad; });
    check(stuck.length === 0, `turning round finds the door ${stuck.join('; ')}`);
    await page.door('old/glass', 'old_living'); await page.shot('living'); await page.use('old_fire'); await page.sleep(900); check(await has(page, 'old_fire'), 'the fire');
    // on foot, through the doorway beside the fire
    await page.evaluate(() => game.player.teleport({ pos: [-0.9, 0, -0.65], yaw: -Math.PI / 2 })); await page.keyboard.down('KeyW'); await page.waitForFunction(() => game.player.position.x > 0.6, null, { timeout: 20000 }).catch(() => {}); await page.keyboard.up('KeyW');
    check(await page.evaluate(() => game.player.position.x > 0.6), 'walked into the dining room'); await page.use('old_dining_table'); await page.sleep(900); check(await has(page, 'old_dining'), 'two plates'); await page.shot('dining');
    await page.door('old_living/kitchen', 'old'); await page.door('old/bath', 'old_bath'); await page.shot('bath'); await page.use('old_tub'); await page.sleep(400); check(await page.evaluate(() => !!game.ui._caption), 'the bath'); await page.door('old_bath/out', 'old');
    await page.door('old/bedroom', 'old_bedroom'); await page.use('old_double_bed'); await page.sleep(900); check(await has(page, 'old_bed'), 'the big bed'); await page.use('old_bedside_a'); await page.sleep(900); check(await page.evaluate(() => !game.isOn('old_bedside_a')), 'a lamp goes out'); await page.shot('bedroom'); await page.door('old_bedroom/out', 'old');
    await page.door('old/small', 'old_small'); await page.use('old_desk'); await page.sleep(900); check(await has(page, 'old_small'), 'the drawing'); await page.shot('small'); await page.door('old_small/out', 'old');
    await page.door('old/cellar', 'old_cellar'); await page.shot('stairhead'); await page.keyboard.down('KeyW');
    await page.waitForFunction(() => { const p = game.player; p.yaw = p.position.x < 1.2 ? -Math.PI / 2 : 0; p.pitch = -0.4; return p.position.y < -2.45 && p.position.z < 3.3; }, null, { timeout: 40000 }).catch(() => {}); await page.keyboard.up('KeyW');
    check(await page.evaluate(() => game.player.position.y < -2.44), 'walked down to the cellar'); await page.shot('cellar'); await page.use('old_meter'); await page.sleep(400); check(await page.evaluate(() => !!game.ui._caption), 'the fuses');
    noErrors(page); await page.context().close();
  },
  async silence() {
    const page = await open(); await page.start();
    await page.evaluate(() => { for (const id of ['tv', 'ceiling_fan', 'living_lamp', 'kitchen_light', 'hall_light_a', 'hall_light_b', 'faucet', 'exhaust_fan', 'stand_fan', 'bed_ceiling']) game.setOn(id, false); });
    await page.waitForFunction(() => game.innerHum === 1, null, { timeout: 90000 }).catch(() => {}); await page.sleep(300);
    check(await has(page, 'hum'), 'only you are left humming'); await page.shot('silence'); noErrors(page); await page.context().close();
  },
  /** From the first house you could still get through to the other one, and back up out of its cellar. */
  async between() {
    const page = await open(); await page.start(); await page.evaluate(() => game.enter('empty', game.spaces.empty.doors[0].spawn)); await page.door('empty/kitchen', 'old');
    await page.evaluate(() => game.enter('old_cellar', game.spaces.old_cellar.doors[0].spawn)); await page.door('old_cellar/deep', 'main'); check(await has(page, 'old_cellar'), 'under the kitchen'); noErrors(page); await page.context().close();
  },
  /** Two things at once: leaving, turning the phone or closing the tab in the middle of something. */
  async interrupted() {
    let page = await open(); await page.start();
    await page.leave(); await page.evaluate(() => { game.goThrough('main', 'bath'); }); await page.title(); await page.waitForTimeout(1500);
    check(await page.evaluate(() => game.mode === 'title' && !game._doorDark && game.ps1.mood.tint.getHex() === 0xfff0e0), 'a door used while leaving goes nowhere');
    await page.start();
    await page.evaluate(() => { game.goThrough('main', 'front'); }); await page.waitForFunction(() => game.mode === 'play', null, { timeout: 60000 }); await page.tap('KeyJ', 40); await page.waitForTimeout(1500);
    check(await page.evaluate(() => game.ui.modal && !game.ui._caption && !game.state.has('front_door')), 'nothing is said behind the journal'); await page.tap('Escape'); await page.mode('play'); await page.sleep(1200); check(await has(page, 'front_door'), 'it is said afterwards');
    await page.use('faucet'); await page.tap('KeyE'); await page.sleep(1800); check(await page.evaluate(() => game.isOn('faucet') && !game.state.has('faucet')), 'a tap turned off and straight on again is not said to have stopped');
    const jumps = await page.evaluate(async () => { // open, close, open again before the door has settled
      let worst = 0, last = 0; const { setOpen } = game, watch = setInterval(() => { const v = game._openLevel.fridge; worst = Math.max(worst, last - v); last = v; }, 5), wait = (s) => game.wait(s);
      game.setOpen('fridge', true); await wait(0.25); game.setOpen('fridge', false); await wait(0.1); game.setOpen('fridge', true); last = game._openLevel.fridge; worst = 0; await wait(1.2); clearInterval(watch); return worst;
    });
    check(jumps < 0.02, `a fridge door opened, closed and opened again does not jump (${jumps.toFixed(2)} back)`);
    await page.evaluate(() => { game.enter('bed', game.spaces.bed.doors[0].spawn); }); await page.use('dresser'); await page.sleep(1500); await page.use('dresser'); await page.sleep(600); check(await page.evaluate(() => game.ui.modal), 'reading the note');
    await page.reload(); await page.waitForFunction(() => window.game?.mode === 'title', null, { timeout: 60000 }); await page.waitForTimeout(800); await page.start();
    await page.evaluate(() => { game.enter('bed', game.spaces.bed.doors[0].spawn); }); await page.use('dresser'); await page.sleep(1500); await page.use('dresser'); await page.sleep(600); await page.tap('Escape'); await page.mode('play'); await page.sleep(300);
    check(await has(page, 'drawer'), 'closing the tab while reading the note does not lose it');
    await page.evaluate(() => { game.enter('empty', game.spaces.empty.doors[0].spawn); }); await page.use('empty_phone'); await page.sleep(1800);
    const lit = () => page.evaluate(() => { const { userData } = game.prop('empty_phone'); let n = 0; for (let i = 0; i < 40; i++) { userData.update(0.1, game.time); n += userData.glow; } return n > 0; });
    check(!await lit(), 'the light on the machine goes out'); await page.leave(); await page.title(); check(await lit(), 'and blinks again the next time');
    noErrors(page); await page.context().close();

    page = await open({ storage: false }); await page.start(); await page.use('bookshelf'); await page.sleep(300); await page.leave(); await page.title();
    check(await page.evaluate(() => game.ui.stack[0].hasSave), 'the title offers Continue even where nothing can be stored'); noErrors(page); await page.context().close();

    page = await open({ phone: true }); await page.start(); await page.evaluate(() => { game.enter('bed2', game.spaces.bed2.doors[0].spawn); game.sleep(); }); await page.sleep(1500);
    await page.setViewportSize({ width: 288, height: 640 }); await page.waitForTimeout(300); const t = await page.evaluate(() => game.time); await page.waitForTimeout(1500);
    check(await page.evaluate((t) => game.ui.blocked && game.time === t, t), 'falling asleep waits while the phone is held upright');
    await page.setViewportSize({ width: 640, height: 288 }); await page.waitForFunction(() => game.awaitingStand && game.state.visit === 2, null, { timeout: 120000 }); check(true, 'and goes on afterwards'); noErrors(page); await page.context().close();
  },
};
for (const [name, run] of Object.entries(scenarios)) { if (only && !only.split(',').includes(name)) continue; console.log(name); try { await run(); } catch (e) { check(false, `${name} crashed: ${e.message.split('\n')[0]}`); } }
await browser.close(); server.close();
console.log(failed ? `${failed} FAILED` : 'all passed'); process.exitCode = failed ? 1 : 0;
