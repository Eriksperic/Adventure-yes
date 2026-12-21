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

async function open({ save = null, w = 640, h = 288 } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  if (save) await ctx.addInitScript((s) => { if (!sessionStorage.seeded) { localStorage.setItem('the-house/save', s); sessionStorage.seeded = '1'; } }, JSON.stringify(save));
  const page = await ctx.newPage(); page.errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) page.errors.push(m.text()); });
  page.on('pageerror', (e) => page.errors.push(e.stack ?? String(e)));
  await page.goto(`${url}/game/?debug`);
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
    for (let r = dist; r < 1.9; r += 0.12) for (let a = 0; a < 6.28; a += 0.26) {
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
  async silence() {
    const page = await open(); await page.start();
    await page.evaluate(() => { for (const id of ['tv', 'ceiling_fan', 'living_lamp', 'kitchen_light', 'hall_light_a', 'hall_light_b', 'faucet', 'exhaust_fan', 'stand_fan', 'bed_ceiling']) game.setOn(id, false); });
    await page.waitForFunction(() => game.innerHum === 1, null, { timeout: 90000 }).catch(() => {}); await page.sleep(300);
    check(await has(page, 'hum'), 'only you are left humming'); await page.shot('silence'); noErrors(page); await page.context().close();
  },
};
for (const [name, run] of Object.entries(scenarios)) { if (only && !only.split(',').includes(name)) continue; console.log(name); try { await run(); } catch (e) { check(false, `${name} crashed: ${e.message.split('\n')[0]}`); } }
await browser.close(); server.close();
console.log(failed ? `${failed} FAILED` : 'all passed'); process.exitCode = failed ? 1 : 0;
