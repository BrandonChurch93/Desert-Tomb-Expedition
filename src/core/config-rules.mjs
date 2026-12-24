// The one validator of config/showcase.json (kit/05-ARCHITECTURE.md, The config).
// Used by the app (in the browser), by vitest and by every helper command (through tools/lib/config.mjs).
// It is plain JavaScript with no imports so that node can load it without a build.
// It repeats no value of the config: it only checks them.

export const TOP_LEVEL_KEYS = [
  'version', 'name', 'slug', 'kind', 'plan', 'hold', 'seed', 'seedNote', 'repo', 'host', 'quality', 'review', 'manager', 'work',
  'units', 'views', 'keys', 'keysPending', 'keysPendingWords', 'settled', 'world', 'walk', 'danger', 'hands', 'messages', 'creatures',
  'performer', 'method', 'look', 'clock', 'formats', 'tiers', 'film', 'export', 'elevenlabs', 'music', 'mix', 'budgets',
];

// Nested keys the build reads or a startup rule names.
export const NESTED_KEYS = [
  'hold.liftedWords', 'repo.hostedFileMaxMb', 'repo.maxFileMb',
  'quality.aim', 'quality.minimum', 'quality.hours', 'quality.pickedOn', 'quality.clipSeconds', 'quality.measures.texelsPerPixelMin',
  'work.stepMinutes', 'work.freeDiskGb', 'work.tuningLooksPerPartPerRound', 'work.sharePsnrDb', 'work.renderProcessesPerMachine',
  'world.layout.path', 'world.layout.sha256', 'world.inventory.path', 'world.inventory.sha256',
  'walk.eyeHeightM', 'walk.bodyWidthM', 'walk.walkSpeedMps', 'walk.runSpeedMps',
  'walk.reach.doorSealM', 'walk.reach.ironHolderDesktopM',
  'danger.healthBar', 'danger.gameOver', 'danger.flashSeconds', 'danger.causes',
  'hands.items', 'messages.items', 'look.file', 'look.target', 'look.lightGroups',
  'clock.tickHz', 'clock.physicsSubsteps', 'clock.captureFps', 'clock.maxCatchUpTicks',
  'formats.preview.width', 'formats.preview.height', 'formats.preview.fps', 'formats.sceneStill.width', 'formats.sceneStill.height', 'formats.captureFovDegrees',
  'tiers.rough.samples', 'tiers.preview.samples', 'tiers.film.samples',
  'film.maxSeconds', 'film.bodySeconds', 'film.fps', 'film.finalResolution', 'film.moments', 'film.shutterDegrees',
  'elevenlabs.cap', 'elevenlabs.heldForNotes',
  'budgets.site.largestFileMb',
];

/** His own words with their date, as the config writes them: Brandon, Dec 2, 2026, 10:50 AM MT: "..." */
const WORDS_WITH_DATE = /^Brandon, [A-Z][a-z]{2} \d{1,2}, \d{4}, \d{1,2}:\d{2} [AP]M MT[^"]*: ?"[^"]+/;
export function holdsWordsWithDate(v) { return typeof v === 'string' && WORDS_WITH_DATE.test(v); }

function get(obj, path) {
  let o = obj;
  for (const k of path.split('.')) {
    if (o === null || typeof o !== 'object' || !(k in o)) return { found: false };
    o = o[k];
  }
  return { found: true, value: o };
}
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/**
 * Checks a config. Never throws.
 * extra.soundCueIds: the ids of sound/cues.json, when the caller has them (node always has).
 * extra.disk: { sha256(path) -> hex string, or null when the file is missing }, in node only.
 * extra.soundPacks: whether sound packs stand in audio/private/packs (false gives a silent world, which is not a failure).
 * Returns { ok, errors: [{key, message}], warnings: [{key, message}], notes: [...], managerLines: [...], paidSoundCalls, silentWorld }.
 */
export function validateConfig(config, extra = {}) {
  const errors = [];
  const warnings = [];
  const notes = [];
  const managerLines = [];
  const err = (key, message) => errors.push({ key, message: `${key}: ${message}` });
  const warn = (key, message) => warnings.push({ key, message: `${key}: ${message}` });

  if (!isObj(config)) {
    err('(config)', 'config/showcase.json is not an object');
    return { ok: false, errors, warnings, notes, managerLines, paidSoundCalls: false, silentWorld: true };
  }

  // 1. Missing keys.
  for (const k of TOP_LEVEL_KEYS) if (!(k in config)) err(k, 'missing key');
  for (const k of NESTED_KEYS) {
    const top = k.split('.')[0];
    if (!(top in config)) continue; // already named above
    if (!get(config, k).found) err(k, 'missing key');
  }
  const has = (k) => get(config, k).found;
  const val = (k) => get(config, k).value;

  const units = isObj(config.units) ? config.units : {};
  const views = isObj(config.views) ? config.views : {};
  const keys = isObj(config.keys) ? config.keys : {};
  const keysPending = isObj(config.keysPending) ? config.keysPending : {};
  const creatures = isObj(config.creatures) ? config.creatures : {};
  const tools = isObj(config.hands) && isObj(config.hands.items) ? config.hands.items : {};
  const unitIds = new Set(Object.keys(units));
  const pictureIds = new Set([...Object.keys(keys), ...Object.keys(keysPending)]);
  const soundIds = Array.isArray(extra.soundCueIds) ? new Set(extra.soundCueIds) : null;
  const needUnit = (key, id) => { if (!unitIds.has(id)) err(key, `names the unit "${id}", which is not in units`); };
  const needPicture = (key, id) => { if (!pictureIds.has(id)) err(key, `names the picture "${id}", which is not in keys or keysPending`); };
  const needKey = (key, id) => { if (!(id in keys)) err(key, `names the key "${id}", which is not in keys`); };
  const needTool = (key, id) => { if (!(id in tools)) err(key, `names the thing "${id}", which hands does not name (hands.items)`); };
  const needSound = (key, id) => { if (soundIds && !soundIds.has(id)) err(key, `names the sound "${id}", which is not in sound/cues.json`); };
  const needCreature = (key, id) => { if (!(id in creatures)) err(key, `names the creature "${id}", which is not in creatures`); };

  // 2. References.
  for (const [id, u] of Object.entries(units)) {
    if (!isObj(u)) { err(`units.${id}`, 'is not an object'); continue; }
    for (const k of Array.isArray(u.keys) ? u.keys : []) needKey(`units.${id}.keys`, k);
    for (const k of Array.isArray(u.pending) ? u.pending : []) if (!(k in keysPending)) err(`units.${id}.pending`, `names the picture "${k}", which is not in keysPending`);
    // 3. Every unit has its test view; the look sample has its look view.
    if (!(`${id}.test` in views)) err(`views.${id}.test`, `missing view: the unit "${id}" has no view ${id}.test`);
    if (u.lookSample === true && !(`${id}.look` in views)) err(`views.${id}.look`, `missing view: the look-sample unit "${id}" has no view ${id}.look`);
  }
  for (const [id, v] of Object.entries(views)) {
    if (!isObj(v)) { err(`views.${id}`, 'is not an object'); continue; }
    if (id !== 'whole.film') {
      if (typeof v.unit !== 'string') err(`views.${id}.unit`, 'missing key'); else needUnit(`views.${id}.unit`, v.unit);
    }
    if ('beside' in v) {
      if (v.beside === 'none') {
        // 4. A view at no picture's camera needs its look targets.
        if (!Array.isArray(v.lookTargets) || v.lookTargets.length === 0) err(`views.${id}.lookTargets`, 'beside is "none" and the lookTargets list is missing or empty');
        else for (const t of v.lookTargets) needPicture(`views.${id}.lookTargets`, t);
      } else if (typeof v.beside === 'string') needPicture(`views.${id}.beside`, v.beside);
      else err(`views.${id}.beside`, 'is not the id of one picture, nor "none"');
    }
    if (typeof v.tier === 'string' && isObj(config.tiers) && !(v.tier in config.tiers)) err(`views.${id}.tier`, `names the tier "${v.tier}", which is not in tiers`);
  }
  for (const [group, set] of [['keys', keys], ['keysPending', keysPending]]) {
    for (const [id, k] of Object.entries(set)) {
      if (!isObj(k)) { err(`${group}.${id}`, 'is not an object'); continue; }
      if (typeof k.file !== 'string') err(`${group}.${id}.file`, 'missing key');
      if (typeof k.sha256 !== 'string') err(`${group}.${id}.sha256`, 'missing key');
      for (const u of Array.isArray(k.units) ? k.units : []) needUnit(`${group}.${id}.units`, u);
    }
  }
  for (const [id, c] of Object.entries(creatures)) {
    if (!isObj(c)) continue; // a list of small creatures carries no id
    if (typeof c.unit === 'string') needUnit(`creatures.${id}.unit`, c.unit);
    for (const p of Array.isArray(c.pictures) ? c.pictures : []) needPicture(`creatures.${id}.pictures`, p);
  }
  for (const [id, t] of Object.entries(tools)) {
    if (isObj(t) && typeof t.picture === 'string' && t.picture !== 'none') needPicture(`hands.items.${id}.picture`, t.picture);
  }
  // 5. A thing in messages that hands does not name.
  if (isObj(config.messages)) {
    for (const list of ['items', 'neededLater']) {
      const arr = Array.isArray(config.messages[list]) ? config.messages[list] : [];
      arr.forEach((m, i) => { if (isObj(m) && typeof m.thing === 'string') needTool(`messages.${list}[${i}].thing`, m.thing); else err(`messages.${list}[${i}].thing`, 'missing key'); });
    }
  }
  if (isObj(config.danger)) {
    (Array.isArray(config.danger.causes) ? config.danger.causes : []).forEach((c, i) => {
      if (!isObj(c)) return;
      if (typeof c.unit === 'string') needUnit(`danger.causes[${i}].unit`, c.unit);
      if (typeof c.cue === 'string') needSound(`danger.causes[${i}].cue`, c.cue);
      if (typeof c.creature === 'string') needCreature(`danger.causes[${i}].creature`, c.creature);
    });
    if (typeof config.danger.returnCue === 'string') needSound('danger.returnCue', config.danger.returnCue);
    // 6. What danger forbids.
    if (has('danger.healthBar') && config.danger.healthBar !== false) err('danger.healthBar', 'must be false');
    if (has('danger.gameOver') && config.danger.gameOver !== false) err('danger.gameOver', 'must be false');
  }
  if (isObj(config.look)) {
    if (typeof config.look.target === 'string') needKey('look.target', config.look.target);
    (Array.isArray(config.look.burnsOnArrival) ? config.look.burnsOnArrival : []).forEach((b, i) => { if (isObj(b) && typeof b.unit === 'string') needUnit(`look.burnsOnArrival[${i}].unit`, b.unit); });
  }
  if (isObj(config.elevenlabs)) {
    const e = config.elevenlabs;
    if (isObj(e.soundTest)) (Array.isArray(e.soundTest.cues) ? e.soundTest.cues : []).forEach((c) => needSound('elevenlabs.soundTest.cues', c));
    if (isObj(e.modelTest)) (Array.isArray(e.modelTest.sounds) ? e.modelTest.sounds : []).forEach((s, i) => { if (isObj(s) && typeof s.cue === 'string') needSound(`elevenlabs.modelTest.sounds[${i}].cue`, s.cue); });
    if (isObj(e.priceTest) && typeof e.priceTest.sound === 'string') needSound('elevenlabs.priceTest.sound', e.priceTest.sound);
    if (isObj(e.bracketTest)) (Array.isArray(e.bracketTest.sounds) ? e.bracketTest.sounds : []).forEach((s) => { if (typeof s === 'string') needSound('elevenlabs.bracketTest.sounds', s); });
  }

  // 7. The clock, the film and the sizes.
  if (has('clock.tickHz') && has('clock.captureFps')) {
    const hz = val('clock.tickHz'); const fps = val('clock.captureFps');
    if (!Number.isInteger(hz) || hz <= 0) err('clock.tickHz', 'is not a whole number above zero');
    else if (!Number.isInteger(fps) || fps <= 0) err('clock.captureFps', 'is not a whole number above zero');
    else if (hz % fps !== 0) err('clock.tickHz', `clock.captureFps (${fps}) does not divide it (${hz}) evenly`);
    if (has('film.fps') && val('film.fps') !== fps) err('film.fps', `is ${val('film.fps')}, not equal to clock.captureFps (${fps})`);
    if (has('formats.preview.fps')) {
      const pfps = val('formats.preview.fps');
      if (!Number.isInteger(pfps) || pfps <= 0 || pfps % fps !== 0 || hz % pfps !== 0) {
        err('formats.preview.fps', `is ${pfps}, must be a positive multiple of clock.captureFps (${fps}) that divides clock.tickHz (${hz})`);
      }
    }
  }
  for (const k of ['clock.physicsSubsteps', 'clock.maxCatchUpTicks']) if (has(k) && !(Number.isInteger(val(k)) && val(k) > 0)) err(k, 'is not a whole number above zero');
  if (has('film.bodySeconds') && has('film.maxSeconds')) {
    if (!isNum(val('film.bodySeconds')) || !isNum(val('film.maxSeconds'))) err('film.bodySeconds', 'film.bodySeconds and film.maxSeconds must be numbers');
    else if (val('film.bodySeconds') > val('film.maxSeconds')) err('film.bodySeconds', `is ${val('film.bodySeconds')}, over film.maxSeconds (${val('film.maxSeconds')})`);
  }
  if (has('film.moments')) {
    const m = val('film.moments');
    if (!Array.isArray(m) || m.length !== 9) err('film.moments', `does not hold nine (it holds ${Array.isArray(m) ? m.length : 'no list'})`);
  }
  if (has('budgets.site.largestFileMb') && has('repo.hostedFileMaxMb') && val('budgets.site.largestFileMb') !== val('repo.hostedFileMaxMb')) {
    err('budgets.site.largestFileMb', `is ${val('budgets.site.largestFileMb')}, not equal to repo.hostedFileMaxMb (${val('repo.hostedFileMaxMb')})`);
  }
  for (const k of ['formats.preview.width', 'formats.preview.height', 'formats.sceneStill.width', 'formats.sceneStill.height', 'tiers.rough.samples', 'tiers.preview.samples', 'tiers.film.samples']) {
    if (has(k) && !(Number.isInteger(val(k)) && val(k) > 0)) err(k, 'is not a whole number above zero');
  }
  for (const k of ['formats.captureFovDegrees', 'walk.eyeHeightM', 'walk.bodyWidthM', 'walk.walkSpeedMps', 'walk.reach.doorSealM', 'walk.reach.ironHolderDesktopM', 'quality.measures.texelsPerPixelMin', 'work.freeDiskGb', 'work.stepMinutes', 'work.tuningLooksPerPartPerRound', 'film.shutterDegrees']) {
    if (has(k) && !(isNum(val(k)) && val(k) > 0)) err(k, 'is not a number above zero');
  }
  if (has('seed') && !(Number.isInteger(config.seed) && config.seed >= 0 && config.seed <= 0xffffffff)) err('seed', 'is not a whole number from 0 to 4294967295');

  // 8. Brandon's words.
  if (has('quality.hours') && !isNum(val('quality.hours'))) err('quality.hours', 'is not a number');
  if (has('quality.pickedOn') && !holdsWordsWithDate(val('quality.pickedOn'))) err('quality.pickedOn', 'does not hold Brandon\'s words with their date');
  if (has('hold.liftedWords') && !holdsWordsWithDate(val('hold.liftedWords'))) err('hold.liftedWords', 'does not hold Brandon\'s own words lifting the hold on the final plan, with their date');

  // 9. What must not fail.
  let paidSoundCalls = true;
  for (const k of ['elevenlabs.cap', 'elevenlabs.heldForNotes']) {
    if (has(k) && !isNum(val(k))) { paidSoundCalls = false; notes.push(`${k} is not a number: no call to ElevenLabs of any kind is made, not even a test (kit/12-SOUND.md, 5. Spending). Not a startup failure.`); }
    if (!has(k)) paidSoundCalls = false;
  }
  const silentWorld = extra.soundPacks !== true;
  if (extra.soundPacks === false) notes.push('no sound packs stand in audio/private/packs: the build makes a silent world. Not a startup failure.');
  if (extra.lookFile === false) notes.push('config/look.json does not exist yet: the quality team creates it in Phase 3. Not a startup failure.');

  // 10. What needs the disk (node only).
  if (extra.disk && typeof extra.disk.sha256 === 'function') {
    for (const [id, k] of Object.entries(keys)) {
      if (!isObj(k) || typeof k.file !== 'string' || typeof k.sha256 !== 'string') continue;
      const got = extra.disk.sha256(k.file);
      if (got === null) err(`keys.${id}.file`, `the picture is missing: ${k.file}`);
      else if (got !== k.sha256) err(`keys.${id}.sha256`, `the picture's sha256 is ${got}, not the one recorded (${k.sha256}): ${k.file}`);
    }
    for (const [id, k] of Object.entries(keysPending)) {
      if (!isObj(k) || typeof k.file !== 'string') continue;
      const got = extra.disk.sha256(k.file);
      if (got === null || got !== k.sha256) {
        warn(`keysPending.${id}`, got === null ? `the picture is missing: ${k.file}` : `the picture's sha256 is ${got}, not the one recorded (${k.sha256})`);
        managerLines.push(`FOR THE MANAGER: the pending picture ${id} (${k.file}) is ${got === null ? 'missing' : 'not the file recorded in keysPending'}; the build goes on from the rest.`);
      }
    }
    for (const which of ['layout', 'inventory']) {
      const p = get(config, `world.${which}.path`); const s = get(config, `world.${which}.sha256`);
      if (!p.found || !s.found) continue;
      const got = extra.disk.sha256(p.value);
      if (got === null) err(`world.${which}.path`, `the file is missing: ${p.value}`);
      else if (got !== s.value) err(`world.${which}.sha256`, `the sha256 of ${p.value} is ${got}, not world.${which}.sha256 (${s.value})`);
    }
  }

  return { ok: errors.length === 0, errors, warnings, notes, managerLines, paidSoundCalls, silentWorld };
}

/** The message of a failed startup: every failure, each naming its key. */
export function failureMessage(report) {
  return `config/showcase.json failed its startup check (${report.errors.length} failure${report.errors.length === 1 ? '' : 's'}):\n` + report.errors.map((e) => `  - ${e.message}`).join('\n');
}
