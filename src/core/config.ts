// The browser's entry to the config: the same file and the same validator as node (tools/lib/config.mjs).
// The checks that need the disk (file hashes, sound cue ids) run in node at the start of every helper and of the build.
import raw from '../../config/showcase.json';
import { validateConfig, failureMessage } from './config-rules.mjs';

export function loadConfigInPage(): any {
  const report = validateConfig(raw as any, {});
  for (const n of [...report.warnings, ...report.notes]) console.info('[config] ' + n);
  if (!report.ok) {
    const text = 'The config failed at startup:\n' + report.errors.map((e: any) => '  ' + failureMessage(e)).join('\n');
    throw new Error(text);
  }
  return raw;
}
