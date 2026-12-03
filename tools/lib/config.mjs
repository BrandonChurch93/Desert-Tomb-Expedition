// The node entry to the config: loadConfig() returns the validated config or throws, listing every failure.
// It runs the one validator (src/core/config-rules.mjs) with the checks that need the disk:
// the sha256 of every picture of keys, of world/layout.json and of world/inventory.json.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateConfig, failureMessage } from '../../src/core/config-rules.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function diskFor(root) {
  return {
    sha256(path) {
      const file = join(root, path);
      if (!existsSync(file)) return null;
      return createHash('sha256').update(readFileSync(file)).digest('hex');
    },
  };
}

/** The whole report, without throwing: { config, report }. */
export function checkConfig({ root = ROOT, file = 'config/showcase.json', config } = {}) {
  let cfg = config;
  if (cfg === undefined) {
    const p = join(root, file);
    if (!existsSync(p)) throw new Error(`config/showcase.json failed its startup check:\n  - (config): the file is missing: ${p}`);
    try { cfg = JSON.parse(readFileSync(p, 'utf8')); } catch (e) { throw new Error(`config/showcase.json failed its startup check:\n  - (config): not valid JSON: ${e.message}`); }
  }
  let soundCueIds;
  try { soundCueIds = JSON.parse(readFileSync(join(root, 'sound', 'cues.json'), 'utf8')).cues.map((c) => c.id); } catch { soundCueIds = undefined; }
  const packsDir = join(root, 'audio', 'private', 'packs');
  const soundPacks = existsSync(packsDir) && readdirSync(packsDir).length > 0;
  const lookFile = cfg && cfg.look && typeof cfg.look.file === 'string' ? existsSync(join(root, cfg.look.file)) : false;
  const report = validateConfig(cfg, { soundCueIds, disk: diskFor(root), soundPacks, lookFile });
  if (soundCueIds === undefined) report.warnings.push({ key: 'sound/cues.json', message: 'sound/cues.json: could not be read, so references to sound ids were not checked' });
  return { config: cfg, report };
}

/** Returns the validated config, or throws an Error whose message lists every failure, each naming its key. */
export function loadConfig(options = {}) {
  const { config, report } = checkConfig(options);
  if (!options.quiet) {
    for (const w of report.warnings) console.warn(`config warning: ${w.message}`);
    for (const l of report.managerLines) console.warn(l);
  }
  if (!report.ok) {
    const e = new Error(failureMessage(report));
    e.failures = report.errors;
    throw e;
  }
  Object.defineProperty(config, '__report', { value: report, enumerable: false });
  return config;
}
