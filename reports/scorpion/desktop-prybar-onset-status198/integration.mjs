// Isolated source adapter for the fixed-station trial. Nothing here is loaded by the shipped game.
import assert from 'node:assert/strict';
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'missing or ambiguous integration anchor: '+a);return s.replace(a,()=>b)};
export function live(s){
  s=once(s,'  ticks = 1,\n): number {','  ticks = 1,\n  afterEachLiveTick?: () => void,\n): number {');
  return once(s,'    s.walker.running = moved && input.run;','    s.walker.running = moved && input.run;\n    afterEachLiveTick?.();');
}
export function scene(s){
  s=once(s,'  readonly scorpionRig!: ScorpionRig;','  desktopScorpionDriven = false;\n  readonly scorpionRig!: ScorpionRig;');
  return once(s,'    if (this.refs.scorpionMesh) {','    if (this.refs.scorpionMesh && !this.desktopScorpionDriven) {');
}
export function engine(s){
  s="import {DesktopPrybar} from '../walk/desktop-prybar';\n"+s;
  s=once(s,'  private mountedToolsInHands = false;', '  private readonly desktopPrybar = new DesktopPrybar();\n  private mountedToolsInHands = false;');
  s=once(s,'    const stepped = stepLiveTicks(this.walkSim, this.blockout.colliders, liveNumbers(this.config), input, ticks);',
    ['    const sim = this.walkSim, b = this.blockout;',
     "    const desktop = this.mode === 'live' && !this.sessionRig && !this.readingTestView && !this.customCamera;",
     '    const stepped = stepLiveTicks(sim, b.colliders, liveNumbers(this.config), input, ticks, desktop ? () => {',
     '      this.desktopPrybar.beforePose(sim,b);',
     '      if (!b.desktopScorpionDriven && !this.desktopPrybar.ownsHands) return;',
     '      this.syncBlockoutVisuals(); this.placeBlockoutCamera();',
     '      this.desktopPrybar.afterPose(sim,b);',
     '    } : undefined);'].join('\n'));
  s=once(s,'    const r = interactLive(this.walkSim, liveNumbers(this.config), by);',
    ["    const ordinary = interactLive(this.walkSim, liveNumbers(this.config), by);",
     "    const desktop = this.mode === 'live' && !this.sessionRig && !this.readingTestView && !this.customCamera && !by && this.blockout;",
     "    const r = ordinary.action === 'none' && desktop ? this.desktopPrybar.use(this.walkSim) ?? ordinary : ordinary;"].join('\n'));
  s=once(s,'    cam.updateMatrixWorld(true);\n    this.syncCarriedTorchAndHands();\n  }',
    ["    cam.updateMatrixWorld(true);","    this.syncCarriedTorchAndHands();",
     "    if (this.mode === 'live' && !this.sessionRig && !this.readingTestView && !this.customCamera && this.walkSim && this.blockout)",
     "      this.desktopPrybar.place(this.walkSim,this.blockout,cam);","  }"].join('\n'));
  return s;
}
