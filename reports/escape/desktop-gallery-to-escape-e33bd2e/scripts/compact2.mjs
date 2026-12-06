// Turns trace.jsonl into a compact table (one line per control event or still). Reads only.
// Record copy: reads ../trace.jsonl from this folder. FROM_TICK=<n> leaves out rows before that tick.
import { readFileSync } from 'node:fs';
const rows = readFileSync(new URL('../trace.jsonl', import.meta.url).pathname, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const out = ['| tick | area | walker x, z | control (real event) | what the state read showed |', '|---|---|---|---|---|'];
const p = (r) => (r.pos ? `${r.pos[0]}, ${r.pos[2]}` : '');
const short = (c) => Object.entries(c || {}).filter(([k]) => k !== 'mech.bladeAnglesRad').map(([k, v]) => k === 'doorSealCheck' ? `doorSealCheck allowed=${v && v.allowed}, missing=[${(v && v.missingTools || []).join(',')}]` : `${k.replace('mech.', '').replace('tool.', '')}: ${JSON.stringify(v[0])} -> ${JSON.stringify(v[1])}`).join('; ');
let waitAcc = null;
const flush = () => { if (waitAcc) { out.push(`| ${waitAcc.from}-${waitAcc.to} | ${waitAcc.area} | ${waitAcc.pos} | no key held (waiting) | ${waitAcc.label} |`); waitAcc = null; } };
for (const r of rows) {
  if (process.env.FROM_TICK && r.step !== 'open' && (r.tick ?? r.tickBefore ?? -1) < Number(process.env.FROM_TICK) && r.step !== 'summary') continue;
  if (r.step === 'wait') { if (waitAcc && waitAcc.label === r.label) waitAcc.to = r.tick; else { flush(); waitAcc = { from: r.tick - r.ticks, to: r.tick, area: r.area, pos: p(r), label: r.label }; } continue; }
  flush();
  if (r.step === 'open') out.push(`| 0 | 1 | | page opened at ${r.url} | mode ${r.info.mode}, tier ${r.info.tier}, ${r.info.format.width}x${r.info.format.height}, seed ${r.info.seed} |`);
  else if (r.step.startsWith('camp start')) out.push(`| ${r.tick} | ${r.area} | ${p(r)} | none yet | start state ${r.stateId}; tools ${Object.entries(r.tools).map(([k, v]) => k + '=' + v).join(', ')} |`);
  else if (r.step === 'walkTo') out.push(`| ${r.tick} | ${r.area} | ${p(r)} | W (+ Shift on the run steps) + arrow keys toward ${r.target ? r.target.map((v) => Math.round(v * 100) / 100).join(', ') : ''} (${r.label}) | ${r.ok ? 'arrived, ' + r.frames + ' drawn frames' : 'NOT arrived: ' + r.why} |`);
  else if (r.step === 'face') out.push(`| ${r.tick} | ${r.area} | ${p(r)} | arrow keys, turn (${r.label}) | yaw ${r.yaw} rad |`);
  else if (r.step === 'key') out.push(`| ${r.tick} | ${r.area} | ${p(r)} | key ${r.key.replace('Key', '')} (${r.label}) | ${short(r.changed) || 'no change'} |`);
  else if (r.step.startsWith('mouse click')) out.push(`| ${r.tick} | ${r.area} | ${p(r)} | mouse click on the canvas (${r.label}) | ${short(r.changed) || 'no change'} |`);
  else if (r.step.startsWith('mouse drag')) out.push(`| | 4 | | mouse button held, 80 px right, then 80 px left | yaw ${r.yawStart} -> ${r.yawAfterRight} -> ${r.yawAfterBack} rad (0.0025 rad a pixel); mirrors during the drag ${JSON.stringify(r.mirrorsDuringDrag)} |`);
  else if (r.step.startsWith('mouse button released')) out.push(`| ${r.tick} | ${r.area} | ${p(r)} | mouse button released (${r.label}) | ${short(r.changed) || 'no change'} |`);
  else if (r.step === 'still') out.push(`| ${r.tickBefore}-${r.tickAfter} | ${r.area} | ${r.camera.walker.x}, ${r.camera.walker.z} | screenshot \`${r.file}\` | eye y ${r.camera.walker.eyeY}, yaw ${r.camera.walker.yaw}, pitch ${r.camera.walker.pitch}; mirrors ${JSON.stringify(r.mech.mirrorsAligned)}, beam ${r.mech.sunBeamHitsSeal}, far door ${Math.round(r.mech.pillarsFarDoorOpenProgress * 1000) / 1000} |`);
  else if (r.step.startsWith('still not taken')) continue;
  else if (r.step === 'designed step tried') out.push(`| ${r.tick} | ${r.area} | ${p(r)} | key E, then mouse click: ${r.label} | designed step \`${r.designed}\`: ${r.answered ? 'ANSWERED' : 'no answer'}; by E: ${short(r.changedByE) || 'no change'}; by click: ${short(Object.fromEntries(Object.entries(r.changedByClick || {}).filter(([k]) => k !== 'pointerLock'))) || 'no change'} |`);
  else if (r.step === 'mask press result') out.push(`| ${r.tick} | ${r.area} | ${p(r)} | (result of press ${r.press}) | mask ${r.tools.mask}; maskLifted ${r.state.maskLifted}; escapeActive ${r.state.escapeActive}; lid ${r.state.sarcophagusLidOpenProgress}; unlocked ${r.state.sarcophagusUnlocked} |`);
  else if (r.state && r.step !== 'STOP') out.push(`| ${r.tick ?? ''} | ${r.area ?? ''} | ${p(r)} | (note) ${r.step}${r.label ? ': ' + r.label : ''}${r.ok === false ? ' NOT ok: ' + r.why : ''} | ${r.changed ? (short(r.changed) || 'no change') + '; ' : ''}scorpion emerged ${r.state.scorpionEmerged}, defeated ${r.state.scorpionDefeated}, hits ${r.state.scorpionHitsTaken}/${r.state.scorpionHitsRequired}, tail raised ${r.state.scorpionTailRaised}; torches lit ${r.state.galleryTorchesLitCount}; mask lifted ${r.state.maskLifted}; escapeActive ${r.state.escapeActive}; setBackCount ${r.state.setBackCount} |`);
  else if (r.step === 'blade window') out.push(`| ${r.tick} | ${r.area} | ${p(r)} | no key held, waiting for blade ${r.blade} (blades numbered 0 to 3 from the hall side; timed by reading the blade angle from the state) | blade at x ${r.bladeX} m and moving away: go |`);
  else if (r.step === 'STOP') out.push(`| ${r.tick ?? ''} | ${r.area ?? ''} | ${p(r)} | **CONTROL STOPS** at stage: ${r.stage} | ${r.error}${r.extra ? ' ' + JSON.stringify(r.extra) : ''} |`);
  else if (r.step === 'summary') out.push(`| | | | run summary | last stage "${r.stage}"; ${r.frames} walked frames; ${r.wallSeconds} s of wall time; ${r.ticks} ticks; page errors ${r.pageErrors.length}; warnings ${r.warnings} |`);
  else out.push(`| ${r.tick ?? ''} | ${r.area ?? ''} | ${p(r)} | (note) ${r.step} | ${r.danger ? 'setBackCount ' + r.danger.setBackCount : ''} |`);
}
flush();
console.log(out.join('\n'));
