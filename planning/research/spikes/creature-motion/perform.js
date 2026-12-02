// perform.js: builds a rig, runs its scripted performance with a fixed step and returns every frame. Used by the page and by Node.
import { Rig, simulate } from './creature-rig.js';
import { scorpionDef, scorpionStage, scorpionInit, scorpionScript, scorpionBeats, stageGround } from './scorpion.js';
import { spiderDef, spiderStage, spiderInit, spiderScript, spiderBeats } from './spider.js';

export const CREATURES = {
  scorpion: { def: scorpionDef, stage: scorpionStage, init: scorpionInit, script: scorpionScript, beats: scorpionBeats, title: 'Desert Tomb Expedition - Scorpion Motion Test' },
  spider: { def: spiderDef, stage: spiderStage, init: spiderInit, script: spiderScript, beats: spiderBeats, title: 'Swamp Temple Expedition - Spider Motion Test' },
};
export function perform(name, frames) {
  const c = CREATURES[name];
  const rig = new Rig(c.def, stageGround(c.stage));
  c.init(rig);
  const sim = simulate(rig, c.script, frames || c.stage.frames, 30, 4);
  return { ...c, rig, sim };
}
