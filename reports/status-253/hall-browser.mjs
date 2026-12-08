// Run against a checkout with the Status 252 desktop-oil patch applied.
// node hall-browser.mjs /path/to/patched/checkout ; DTE_CHROMIUM selects the browser.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
const root = resolve(process.argv[2] ?? '.');
const deps = resolve(process.env.DTE_DEPS ?? join(root, 'node_modules'));
const { chromium } = await import(pathToFileURL(join(deps, 'playwright-core/index.mjs')).href);
const entry = `
import config from './config/showcase.json';
import { bindDesktopControls } from './src/ui/desktop-controls';
import { WalkSimulation } from './src/walk/simulation';
import { interactLive, liveNumbers, stepLiveTicks } from './src/walk/live-step';
import { pickUpTool } from './src/hands/tools';
const n = liveNumbers(config), sim = new WalkSimulation(config.seed, n.tickHz);
const s = sim.state, w = s.walker, m = s.mechanisms;
Object.assign(w, {x:-1.55, y:-3.5, z:-29.8, eyeY:-1.85, yaw:0, pitch:0});
s.areaId = '4';
pickUpTool(s.tools, 'torch', 'main');
s.tools.inventory.torch.lit = true;
const canvas = document.querySelector('canvas'), events = [], uses = [], held = new Set();
let yawDelta = 0, pitchDelta = 0;
const aim = () => [w.yaw, w.pitch];
const oil = () => ({lit:m.pillarsOilLit, spread:m.pillarsOilFireProgress});
const record = e => events.push({type:e.type, code:e.code, trusted:e.isTrusted, repeat:e.repeat, tick:s.tick});
for (const name of ['keydown','keyup','mousedown','mouseup','click']) window.addEventListener(name, record, true);
bindDesktopControls(canvas, window, held, {
  dismissNote() {}, drop() {},
  look(dx, dy) { yawDelta -= dx * 0.0025; pitchDelta -= dy * 0.0025; },
  use() {
    const before = oil(), r = interactLive(sim,n);
    uses.push({action:r.action, detail:r.detail, tick:s.tick, aim:aim(), before, after:oil()});
  },
});
let then = performance.now(), carry = 0;
function loop(now) {
  carry += Math.min(0.25, Math.max(0,(now-then)/1000)) * n.tickHz;
  then=now;
  const ticks=Math.floor(carry);
  carry-=ticks;
  stepLiveTicks(sim, [], n, {forward:0,right:0,turn:0,run:false,yawDelta,pitchDelta}, ticks);
  yawDelta=0; pitchDelta=0;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.snapshotHall = () => ({tickHz:n.tickHz, tick:s.tick, feet:[w.x,w.y,w.z], aim:aim(), oil:oil(), uses:uses.slice(), events:events.slice()});
`;
const bundle = execFileSync(join(deps,'esbuild/bin/esbuild'),
  ['--bundle','--preserve-symlinks','--platform=browser','--format=esm','--loader=ts','--loader:.woff2=dataurl','--log-level=error'],
  {cwd:root, input:entry, encoding:'utf8', maxBuffer:8*1024*1024});
const browser = await chromium.launch({
  executablePath:process.env.DTE_CHROMIUM || undefined, channel:'chromium', headless:true,
  args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disk-cache-size=1','--media-cache-size=1','--disable-background-networking','--disable-crash-reporter'],
  timeout:20000,
});
try {
  const context = await browser.newContext({viewport:{width:960,height:540}, deviceScaleFactor:1});
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setContent('<!doctype html><title>Hall input fixture (no scene renderer)</title><style>*{margin:0}canvas{display:block}</style><canvas width="960" height="540" tabindex="0" aria-label="Hall input surface"></canvas>');
  await page.addScriptTag({type:'module',content:bundle});
  await page.waitForFunction(() => typeof window.snapshotHall === 'function',null,{timeout:5000});
  await page.locator('canvas').focus();
  const snap = () => page.evaluate(() => window.snapshotHall());
  const initial = await snap();
  assert.deepEqual(initial.oil,{lit:false,spread:0});
  await page.keyboard.press('e');
  const miss = await snap();
  assert.equal(miss.uses.length,1); assert.equal(miss.uses[0].action,'none');
  assert.deepEqual(miss.oil,initial.oil);
  // Drag left and down using the game's 0.0025 rad/pixel. No direct angle assignment after the checkpoint.
  await page.mouse.move(820,90); await page.mouse.down();
  await page.mouse.move(308,406); await page.mouse.up();
  await page.waitForFunction(() => {const a=window.snapshotHall().aim; return Math.abs(a[0]-1.28)<0.003 && Math.abs(a[1]+0.79)<0.003;},null,{timeout:5000});
  const aimed = await snap();
  assert.deepEqual(aimed.oil,initial.oil); assert.equal(aimed.uses.length,1);
  await page.keyboard.press('e');
  await page.waitForFunction(() => window.snapshotHall().oil.spread>0,null,{timeout:5000});
  const hit = await snap();
  assert.equal(hit.uses.length,2); assert.equal(hit.uses[1].action,'light_pillars_oil');
  assert.equal(hit.uses[1].before.lit,false); assert.equal(hit.uses[1].after.lit,true);
  await page.keyboard.press('e');
  const repeat = await snap(), last = repeat.uses[2];
  assert.equal(repeat.uses.length,3); assert.equal(last.action,'none');
  assert.ok(last.before.spread>0); assert.deepEqual(last.before,last.after);
  await page.waitForFunction(spread => window.snapshotHall().oil.spread>spread,last.after.spread,{timeout:5000});
  const end = await snap();
  assert.deepEqual(end.feet,initial.feet);
  assert.equal(end.events.filter(e=>e.type==='keydown' && e.code==='KeyE' && e.trusted && !e.repeat).length,3);
  assert.ok(end.events.filter(e=>e.type==='click' && e.trusted).length===1);
  assert.equal(end.uses.filter(e=>e.action==='light_pillars_oil').length,1);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({pass:true,browser:browser.version(),fixture:'native DOM input / production interaction and simulation / no scene renderer',
    tickHz:initial.tickHz,initial,afterDrag:{aim:aimed.aim,oil:aimed.oil,uses:aimed.uses.length},end,errors},null,2));
} finally { await browser.close(); }
