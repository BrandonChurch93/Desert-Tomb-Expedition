import { describe, expect, it } from 'vitest';
import { getFilmShotById, scorpionFitCamera } from '../src/capture/filmShots';
import { LAYOUT_AREAS } from '../src/scenes/colliders';
import { SCORPION_FIGHT_POS } from '../src/scenes/mechanisms';
import { cameraReference, verifyProjection } from './scorpion-camera.mjs';
import config from '../config/showcase.json';

const size = config.formats.sceneStill, room = LAYOUT_AREAS.find(a => a.id === '7');
const fit = scorpionFitCamera();
const reference = cameraReference(fit, size, room, SCORPION_FIGHT_POS);
// Independent pinhole camera math, not the reference's projection matrix or its stored UVs.
function observations(vfovDeg = fit.vfovDeg) {
  const [x0,y0,z0] = fit.pos, [,y1,z1] = fit.lookAt;
  const len = Math.hypot(y1-y0,z1-z0), down = (y1-y0)/len, forward = (z0-z1)/len;
  const tan = Math.tan(vfovDeg*Math.PI/360);
  const uv = {};
  for (const [id, {world:[x,y,z]}] of Object.entries(reference.landmarks)) {
    const depth = down*(y-y0) - forward*(z-z0), up = forward*(y-y0)+down*(z-z0);
    uv[id] = [.5+(x-x0)/(2*depth*tan*size.width/size.height), .5-up/(2*depth*tan)];
  }
  return { ...size, uv };
}
describe('scorpion fit: runtime and independent sculpt projections', () => {
  it('uses the original film endpoint and unchanged lens, not the walker clearance as a camera distance', () => {
    const shot = getFilmShotById('S09');
    expect(fit.pos).toEqual(shot.endPos); expect(fit.lookAt).toEqual(shot.endLookAt);
    expect(fit.vfovDeg).toBe(52); expect(fit.pos[2]-SCORPION_FIGHT_POS[2]).toBeCloseTo(10.3, 8);
    expect(reference.camera.hfovDeg).toBeCloseTo(81.855819468, 8);
  });
  it('agrees across all seven points with independent pinhole math, including depth and pitch', () => {
    expect(Object.keys(reference.landmarks)).toHaveLength(7);
    expect(verifyProjection(reference, observations()).maxErrorPx).toBeLessThan(1e-8);
  });
  it('rejects the reported 54-degree lens even though the aim stays centered', () => {
    const result = verifyProjection(reference, observations(54));
    expect(result.ok).toBe(false); expect(result.maxErrorPx).toBeGreaterThan(20);
  });
  it('rejects missing points, nonfinite results, wrong render dimensions and inverted image Y', () => {
    const observed = observations();
    expect(() => verifyProjection(reference, {...observed, width: 1})).toThrow();
    expect(() => verifyProjection(reference, {...observed, uv:{aim:[.5,.5]}})).toThrow();
    expect(() => verifyProjection(reference, {...observed, uv:{...observed.uv, aim:[NaN,0]}})).toThrow();
    for (const p of Object.values(observed.uv)) p[1]=1-p[1];
    expect(verifyProjection(reference, observed).ok).toBe(false);
  });
});
