// Round 27, git-ignored: the real walk simulation's own inventory at the key room going in (control) and coming back (return).
import { WalkSimulation, buildFullRouteScript } from '../../../src/walk/simulation';
const sim = new WalkSimulation(1922, 60);
const seen: Record<string, unknown> = {};
const snap = (s: any) => ({ tick: s.tick, area: s.areaId, x: +s.walker.x.toFixed(3), z: +s.walker.z.toFixed(3), escape: s.mechanisms.escapeActive,
  torch: { ...s.tools.inventory.torch }, mask: { ...s.tools.inventory.mask }, prybar: { ...s.tools.inventory.prybar }, key: { ...s.tools.inventory.key }, disc: { ...s.tools.inventory.disc },
  torchHolderId: s.tools.torchHolderId, torchPos: s.tools.positions.torch.map((v: number) => +v.toFixed(3)), maskPos: s.tools.positions.mask.map((v: number) => +v.toFixed(3)) });
let lastTorch = '';
sim.onTick = (s: any) => {
  const t = s.tools.inventory.torch; const k = `${t.location}/${t.lit}`;
  if (k !== lastTorch) { console.log('torch change', s.tick, 'area', s.areaId, 'z', s.walker.z.toFixed(2), 'escape', s.mechanisms.escapeActive, k, 'holder', s.tools.torchHolderId); lastTorch = k; }
  if (!s.mechanisms.escapeActive && s.areaId === '6' && !seen.control) seen.control = snap(s);
  if (!s.mechanisms.escapeActive && s.areaId === '7' && !seen.controlGallery) seen.controlGallery = snap(s);
  if (s.mechanisms.escapeActive && !seen.escapeStart) seen.escapeStart = snap(s);
  if (s.mechanisms.escapeActive && s.walker.z >= -75.9 && !seen.keyReturn) seen.keyReturn = snap(s);
  if (s.mechanisms.escapeActive && s.walker.z >= -72.6 && !seen.keyReturnClose) seen.keyReturnClose = snap(s);
};
sim.runScript(buildFullRouteScript({ includeTreasury: false, escapeRun: true }));
for (const [k, v] of Object.entries(seen) as any) console.log(k, JSON.stringify({ tick: v.tick, area: v.area, x: v.x, z: v.z, escape: v.escape, torch: `${v.torch.location}/lit ${v.torch.lit}`, torchHolderId: v.torchHolderId, torchPos: v.torchPos, mask: v.mask.location, maskPos: v.maskPos, prybar: v.prybar.location, key: v.key.location, disc: v.disc.location }));
