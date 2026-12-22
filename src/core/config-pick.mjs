// The one list of what the page carries of config/showcase.json, and the one function that picks it.
// The build (vite.config.ts) reads the whole file from disk, checks it, and hands the page only these keys:
// a key that is not written here is not in dist/, so a new key is never shipped by accident.
// Every entry is a full path to one plain value (a number, a string, true or false), never to a whole object,
// so that an object cannot bring along a sub-key nobody listed. A page that needs a new key adds its path here.
// The tools under tools/ and the tests go on reading the whole file from disk (tools/lib/config.mjs).
// It is plain JavaScript with no imports so that node can load it without a build.

export const PAGE_CONFIG_KEYS = [
  'name',
  'seed',
  'clock.tickHz', 'clock.physicsSubsteps', 'clock.captureFps', 'clock.maxCatchUpTicks',
  'walk.eyeHeightM', 'walk.bodyWidthM', 'walk.walkSpeedMps', 'walk.runSpeedMps', 'walk.turn.smoothDegreesPerSecond',
  'walk.turn.headset', 'walk.turn.snapDegrees',
  'walk.reach.doorSealM', 'walk.reach.ironHolderDesktopM',
  'formats.preview.width', 'formats.preview.height', 'formats.preview.fps',
  'formats.sceneStill.width', 'formats.sceneStill.height', 'formats.captureFovDegrees',
  'quality.measures.texelsPerPixelMin',
  'tiers.rough.samples', 'tiers.preview.samples', 'tiers.film.samples',
  'film.fps', 'film.shutterDegrees',
];

const isPlain = (v) => typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean';

/**
 * Returns a new object holding the listed keys of the whole config and nothing else.
 * Throws, naming the key, when a listed key is missing or is not one plain value.
 */
export function pickConfig(whole, keys = PAGE_CONFIG_KEYS) {
  const picked = {};
  const failures = [];
  for (const key of keys) {
    const parts = key.split('.');
    let from = whole;
    let found = true;
    for (const p of parts) {
      if (from === null || typeof from !== 'object' || Array.isArray(from) || !Object.prototype.hasOwnProperty.call(from, p)) { found = false; break; }
      from = from[p];
    }
    if (!found) { failures.push(`${key}: missing key`); continue; }
    if (!isPlain(from)) { failures.push(`${key}: is not one plain value (a number, a string, true or false); list its sub-keys one by one`); continue; }
    let to = picked;
    for (const p of parts.slice(0, -1)) { if (!Object.prototype.hasOwnProperty.call(to, p)) to[p] = {}; to = to[p]; }
    to[parts[parts.length - 1]] = from;
  }
  if (failures.length) throw new Error(`the page's copy of config/showcase.json could not be picked (src/core/config-pick.mjs):\n` + failures.map((f) => `  - ${f}`).join('\n'));
  return picked;
}

/** Every path to a plain value in an object, written like the list above. */
export function leafPaths(obj, prefix = '') {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object') out.push(...leafPaths(v, path)); else out.push(path);
  }
  return out;
}
