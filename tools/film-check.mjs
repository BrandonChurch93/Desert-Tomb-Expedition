// Code-only Phase 6 film cut-list and kit-limit validator (no browser, no recording, no take kept).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const config = JSON.parse(readFileSync(resolve('config/showcase.json'), 'utf8'));
const cutList = JSON.parse(readFileSync(resolve('cut/cut-list.json'), 'utf8'));

const errors = [];
const fps = config.film.fps;
const tickHz = config.clock.tickHz;
const ticksPerFrame = tickHz / fps;
const framesPerBar = cutList.grid.framesPerBar;

if (fps !== 30 || cutList.grid.fps !== 30) errors.push(`fps must be 30 (config=${fps}, cut=${cutList.grid.fps})`);
if (!Number.isInteger(ticksPerFrame) || ticksPerFrame !== 2) errors.push(`tickHz/fps must be 2, got ${tickHz}/${fps}`);
if (config.film.moments.length !== 9) errors.push(`expected 9 moments in config, got ${config.film.moments.length}`);

let totalFrames = 0;
let lastMoment = 0;
const moments = new Set();
const minFrames = config.film.minShotSeconds * fps;
for (const shot of cutList.shots) {
  const f = shot.bars * framesPerBar;
  if (f < minFrames) errors.push(`shot ${shot.id} shorter than ${minFrames} frames`);
  if (shot.moment < lastMoment) errors.push(`moment order regressed at ${shot.id}`);
  lastMoment = shot.moment;
  moments.add(shot.moment);
  totalFrames += f;
}
for (let m = 1; m <= 9; m++) {
  if (!moments.has(m)) errors.push(`missing moment ${m}`);
}

const bodySec = totalFrames / fps;
const withPromptMaxSec = bodySec + cutList.limits.maxPromptOpeningSeconds;
if (bodySec > config.film.bodySeconds) errors.push(`body ${bodySec}s > ${config.film.bodySeconds}s`);
if (withPromptMaxSec > config.film.maxSeconds) errors.push(`withPrompt ${withPromptMaxSec}s > ${config.film.maxSeconds}s`);

if (errors.length > 0) {
  console.error('FILM CHECK FAIL:', errors.join('; '));
  process.exit(1);
}
console.log(
  `FILM CHECK PASS: ${cutList.shots.length} shots, ${totalFrames} frames (${bodySec}s body <= ${config.film.bodySeconds}s; ` +
  `max With Prompt ${withPromptMaxSec}s <= ${config.film.maxSeconds}s), ${fps} fps (${ticksPerFrame} ticks/frame), ${moments.size}/9 moments`,
);
