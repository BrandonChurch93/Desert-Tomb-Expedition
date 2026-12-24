// Job 494xa, job 494zz: runs one of the repository's own capture tools AS IT IS (the tool file is not edited) on the
// GPU: only the launch flag list of tools/lib/browser.mjs is swapped in this one process for the hardware-drawing
// list of this job (launch.mjs, DRAW_FLAGS), exactly as run-with-probe.mjs does for the walks, but with NO frame probe.
//   node tools/measure-494xa/run-flags.mjs <tool.mjs> [the tool's own arguments]      DTE_DRAW=gl-egl (default) | software
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CHROMIUM_FLAGS } from '../lib/browser.mjs';
import { ROOT } from '../lib/record.mjs';
import { DRAW_FLAGS } from './launch.mjs';

const [tool, ...toolArgs] = process.argv.slice(2);
const draw = process.env.DTE_DRAW || 'gl-egl';
if (!tool || !DRAW_FLAGS[draw]) { console.error('run-flags: give <tool.mjs>; DTE_DRAW must be one of ' + Object.keys(DRAW_FLAGS).join(', ')); process.exit(2); }
CHROMIUM_FLAGS.splice(0, CHROMIUM_FLAGS.length, ...DRAW_FLAGS[draw]);
console.log(`494XA run-flags | tool ${tool} ${toolArgs.join(' ')} | draw ${draw} | launch flags ${CHROMIUM_FLAGS.join(' ')}`);
process.argv = [process.argv[0], resolve(ROOT, tool), ...toolArgs];
await import(pathToFileURL(resolve(ROOT, tool)).href);
