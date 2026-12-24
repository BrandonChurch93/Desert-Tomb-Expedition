// Config failure cases: each startup failure of kit/05-ARCHITECTURE.md, The config, and the four cases that must not fail.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
// @ts-ignore plain node modules
import { checkConfig, loadConfig, ROOT } from '../../tools/lib/config.mjs';
import { validateConfig } from './config-rules.mjs';

const real = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const cueIds: string[] = JSON.parse(readFileSync(new URL('../../sound/cues.json', import.meta.url), 'utf8')).cues.map((c: any) => c.id);
const copy = () => JSON.parse(JSON.stringify(real));
/** A disk on which every recorded file is there with its recorded hash, but for what a test changes. */
function disk(changes: Record<string, string | null> = {}) {
  const good = new Map<string, string>();
  for (const k of Object.values<any>(real.keys)) good.set(k.file, k.sha256);
  good.set(real.world.layout.path, real.world.layout.sha256); good.set(real.world.inventory.path, real.world.inventory.sha256);
  return { sha256: (p: string) => (p in changes ? changes[p] : good.get(p) ?? null) };
}
const check = (config: any, extra: any = {}) => validateConfig(config, { soundCueIds: cueIds, disk: disk(), soundPacks: true, lookFile: true, ...extra });
/** Expects the startup to fail and one of its failures to name the key. */
function fails(change: (c: any) => void, key: string | RegExp, extra: any = {}) {
  const c = copy(); change(c);
  const r = check(c, extra);
  expect(r.ok).toBe(false);
  const named = r.errors.some((e: any) => (typeof key === 'string' ? e.key === key && e.message.startsWith(key) : key.test(e.key)));
  if (!named) throw new Error(`no failure names ${key}; the failures were: ${r.errors.map((e: any) => e.message).join(' | ')}`);
}

describe('the config as it stands', () => {
  it('passes with the disk checks (pictures of keys, world/layout.json, world/inventory.json)', () => {
    const { report } = checkConfig();
    expect(report.errors).toEqual([]);
    expect(loadConfig({ quiet: true }).name).toBe('Desert Tomb Expedition');
    expect(ROOT.length).toBeGreaterThan(0);
  });
  it('passes on the copy the tests change', () => { expect(check(copy()).errors).toEqual([]); });
});

describe('startup fails loudly, naming the key', () => {
  it('a missing top-level key', () => { for (const k of ['seed', 'clock', 'views', 'budgets']) fails((c) => { delete c[k]; }, k); });
  it('a missing nested key', () => {
    fails((c) => { delete c.clock.tickHz; }, 'clock.tickHz');
    fails((c) => { delete c.walk.eyeHeightM; }, 'walk.eyeHeightM');
    fails((c) => { delete c.formats.preview.width; }, 'formats.preview.width');
    fails((c) => { delete c.world.layout.sha256; }, 'world.layout.sha256');
  });
  it('a reference to a unit that does not exist', () => {
    fails((c) => { c.views['camp.test'].unit = 'nowhere'; }, 'views.camp.test.unit');
    fails((c) => { c.danger.causes[0].unit = 'nowhere'; }, 'danger.causes[0].unit');
    fails((c) => { c.keys.S01.units = ['nowhere']; }, 'keys.S01.units');
  });
  it('a reference to a view (a tier of a view) or a picture that does not exist', () => {
    fails((c) => { c.views['camp.test'].beside = 'S99'; }, 'views.camp.test.beside');
  });
  it('a reference to a key that does not exist', () => {
    fails((c) => { c.look.target = 'NOPE'; }, 'look.target');
    fails((c) => { c.units.camp.keys = ['NOPE']; }, 'units.camp.keys');
  });
  it('a reference to a creature that does not exist', () => { fails((c) => { c.danger.causes[0].creature = 'dragon'; }, 'danger.causes[0].creature'); });
  it('a reference to a tool that does not exist', () => { fails((c) => { c.messages.items[0].thing = 'spade-of-nowhere'; }, 'messages.items[0].thing'); });
  it('a reference to a sound id that does not exist', () => {
    fails((c) => { c.danger.causes[0].cue = 'U999'; }, 'danger.causes[0].cue');
    fails((c) => { c.danger.returnCue = 'U999'; }, 'danger.returnCue');
  });
  it('a unit with no view <unit>.test', () => { fails((c) => { delete c.views['camp.test']; }, 'views.camp.test'); });
  it('a look-sample unit with no view <unit>.look', () => { fails((c) => { delete c.views['gallery.look']; }, 'views.gallery.look'); });
  it('a view whose beside is "none" and whose lookTargets is missing', () => { fails((c) => { delete c.views['hands.test'].lookTargets; }, 'views.hands.test.lookTargets'); });
  it('a view whose beside is "none" and whose lookTargets is empty', () => { fails((c) => { c.views['hands.test'].lookTargets = []; }, 'views.hands.test.lookTargets'); });
  it('a view whose lookTargets names an id not in keys or keysPending', () => { fails((c) => { c.views['hands.test'].lookTargets = ['T-A', 'T-ZZ']; }, 'views.hands.test.lookTargets'); });
  it('a picture of keys that is missing', () => { fails(() => {}, 'keys.S01.file', { disk: disk({ [real.keys.S01.file]: null }) }); });
  it('a picture of keys whose sha256 is not the one recorded', () => { fails(() => {}, 'keys.S01.sha256', { disk: disk({ [real.keys.S01.file]: 'ab'.repeat(32) }) }); });
  it('a world/layout.json whose sha256 is not world.layout.sha256', () => { fails(() => {}, 'world.layout.sha256', { disk: disk({ [real.world.layout.path]: 'cd'.repeat(32) }) }); });
  it('a world/inventory.json whose sha256 is not world.inventory.sha256', () => { fails(() => {}, 'world.inventory.sha256', { disk: disk({ [real.world.inventory.path]: 'ef'.repeat(32) }) }); });
  it('a clock.tickHz that clock.captureFps does not divide evenly', () => { fails((c) => { c.clock.tickHz = 50; }, 'clock.tickHz'); });
  it('a film.fps that is not equal to clock.captureFps', () => { fails((c) => { c.film.fps = 24; }, 'film.fps'); });
  it('a formats.preview.fps that is not a valid multiple of clock.captureFps dividing clock.tickHz', () => { fails((c) => { c.formats.preview.fps = 45; }, 'formats.preview.fps'); });
  it('a film.bodySeconds over film.maxSeconds', () => { fails((c) => { c.film.bodySeconds = c.film.maxSeconds + 1; }, 'film.bodySeconds'); });
  it('a film.moments that does not hold nine', () => {
    fails((c) => { c.film.moments = c.film.moments.slice(0, 8); }, 'film.moments');
    fails((c) => { c.film.moments = [...c.film.moments, c.film.moments[0]]; }, 'film.moments');
  });
  it('a budgets.site.largestFileMb that is not equal to repo.hostedFileMaxMb', () => { fails((c) => { c.budgets.site.largestFileMb = c.repo.hostedFileMaxMb + 1; }, 'budgets.site.largestFileMb'); });
  it('a thing in messages that hands does not name', () => {
    fails((c) => { c.messages.items[0].thing = 'lantern'; }, 'messages.items[0].thing');
    fails((c) => { c.messages.neededLater[0].thing = 'lantern'; }, 'messages.neededLater[0].thing');
  });
  it('a danger.healthBar that is not false', () => { fails((c) => { c.danger.healthBar = true; }, 'danger.healthBar'); });
  it('a danger.gameOver that is not false', () => { fails((c) => { c.danger.gameOver = 'no'; }, 'danger.gameOver'); });
  it('a quality.hours that is not a number', () => { fails((c) => { c.quality.hours = '36'; }, 'quality.hours'); });
  it('a quality.pickedOn that does not hold his words with their date', () => {
    fails((c) => { c.quality.pickedOn = 'Not picked yet. The manager asks.'; }, 'quality.pickedOn');
    fails((c) => { c.quality.pickedOn = 'Brandon said yes'; }, 'quality.pickedOn');
  });
  it('a hold.liftedWords that does not hold his own words with their date', () => {
    fails((c) => { c.hold.liftedWords = ''; }, 'hold.liftedWords');
    fails((c) => { c.hold.liftedWords = 'Open: the hold stands until Brandon lifts it.'; }, 'hold.liftedWords');
  });
  it('lists every failure at once, each naming its key', () => {
    const c = copy(); c.film.fps = 24; c.danger.healthBar = true; delete c.seed;
    const r = check(c);
    expect(r.errors.map((e: any) => e.key).sort()).toEqual(['danger.healthBar', 'film.fps', 'seed']);
    expect(() => loadConfig({ config: c, quiet: true })).toThrow(/film\.fps[\s\S]*danger\.healthBar|danger\.healthBar[\s\S]*film\.fps/);
  });
});

describe('the four cases that must not fail', () => {
  const pending = (c: any) => { c.keysPending = { 'S99': { file: 'references/drafts/not-there.png', sha256: '00'.repeat(32), units: ['camp'] } }; };
  it('a missing picture of keysPending: a warning and one FOR THE MANAGER line', () => {
    const c = copy(); pending(c);
    const r = check(c);
    expect(r.ok).toBe(true);
    expect(r.warnings.some((w: any) => w.key === 'keysPending.S99')).toBe(true);
    expect(r.managerLines.length).toBe(1); expect(r.managerLines[0].startsWith('FOR THE MANAGER:')).toBe(true);
  });
  it('a changed picture of keysPending: a warning, not a failure', () => {
    const c = copy(); pending(c);
    const r = check(c, { disk: disk({ 'references/drafts/not-there.png': '11'.repeat(32) }) });
    expect(r.ok).toBe(true); expect(r.warnings.length).toBe(1); expect(r.managerLines.length).toBe(1);
  });
  it('an elevenlabs.cap that is not a number: no failure, and no call of any kind', () => {
    const c = copy(); c.elevenlabs.cap = 'not set yet';
    const r = check(c); expect(r.ok).toBe(true); expect(r.paidSoundCalls).toBe(false);
  });
  it('an elevenlabs.heldForNotes that is not a number: no failure, and no call of any kind', () => {
    const c = copy(); c.elevenlabs.heldForNotes = null;
    const r = check(c); expect(r.ok).toBe(true); expect(r.paidSoundCalls).toBe(false);
    expect(check(copy()).paidSoundCalls).toBe(true);
  });
  it('a build with no sound packs: a silent world, not a failure', () => {
    const r = check(copy(), { soundPacks: false });
    expect(r.ok).toBe(true); expect(r.silentWorld).toBe(true);
  });
  it('config/look.json not there yet is not a failure either', () => { expect(check(copy(), { lookFile: false }).ok).toBe(true); });
});
