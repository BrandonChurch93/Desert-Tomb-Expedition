// Front round 6: what the stones may not do to the walk (the route, the court and the door are kept).
import { describe, expect, it } from 'vitest';
import { FRONT_R6_COURT_Z_LOW, FRONT_R6_HEAD_Y, FRONT_R6_RIM_LINE, FRONT_R6_STONES, frontR6RimBack } from './r6';
import { buildFrontR6Stones, frontR6Stones } from './stones';

const floorAt = (): number => -1.2;

describe('front round 6 stones: kept clear of the walker', () => {
  it('no stone comes inside the slot\'s lines or into the court below head height; none over the door hangs low', () => {
    let points = 0;
    let stonesN = 0;
    let triangles = 0;
    let nearest = Infinity;
    let lowestOverDoor = Infinity;
    let lowCourt = Infinity;
    for (const seed of [1, 7, 20261206]) {
      const stones = frontR6Stones(seed);
      const geos = buildFrontR6Stones(seed, floorAt);
      stonesN = stones.length;
      expect(geos.length).toBe(stones.length);
      geos.forEach((g, i) => {
        const p = g.getAttribute('position');
        triangles += p.count / 3;
        for (let k = 0; k < p.count; k++) {
          const x = p.getX(k);
          const y = p.getY(k);
          const z = p.getZ(k);
          points++;
          expect(Number.isFinite(x + y + z)).toBe(true);
          if (stones[i].rimSide !== 0) {
            nearest = Math.min(nearest, Math.abs(x));
            if (y < FRONT_R6_HEAD_Y) lowCourt = Math.min(lowCourt, z);
          } else {
            lowestOverDoor = Math.min(lowestOverDoor, y);
          }
        }
      });
    }
    console.log(`R6 stones: ${stonesN} stones and ${Math.round(triangles / 3)} triangles a seed; nearest the centre line ${nearest.toFixed(3)} m; lowest over the door y ${lowestOverDoor.toFixed(3)}; furthest into the court below head height z ${lowCourt.toFixed(3)}`);
    expect(nearest).toBeGreaterThanOrEqual(FRONT_R6_RIM_LINE - 1e-6);
    expect(lowCourt).toBeGreaterThanOrEqual(FRONT_R6_COURT_Z_LOW - 1e-6);
    // the walker's head is at y 0.6 or lower; the door's own top is lower than this
    expect(lowestOverDoor).toBeGreaterThan(3.2);
  });

  it('the same seed gives the same stones; another seed gives others', () => {
    const a = buildFrontR6Stones(7, floorAt);
    const b = buildFrontR6Stones(7, floorAt);
    const c = buildFrontR6Stones(8, floorAt);
    expect(a.length).toBe(b.length);
    let same = true;
    a.forEach((g, i) => {
      const p = g.getAttribute('position').array as Float32Array;
      const q = b[i].getAttribute('position').array as Float32Array;
      if (p.length !== q.length) same = false;
      else for (let k = 0; k < p.length; k++) if (p[k] !== q[k]) same = false;
    });
    expect(same).toBe(true);
    const pa = a[0].getAttribute('position').array as Float32Array;
    const pc = c[0].getAttribute('position').array as Float32Array;
    expect(pa.length === pc.length && pa.every((v, k) => v === pc[k])).toBe(false);
  });

  it('the wall\'s rim stands back only at the court\'s end of the slot, and only with the stones on', () => {
    expect(FRONT_R6_STONES).toBe(true);
    expect(frontR6RimBack(10)).toBeCloseTo(0.42, 6);
    expect(frontR6RimBack(11.7)).toBe(0);
    expect(frontR6RimBack(16.9)).toBe(0);
    for (let a = 9.8; a < 12; a += 0.05) expect(frontR6RimBack(a)).toBeGreaterThanOrEqual(frontR6RimBack(a + 0.05) - 1e-9);
  });
});
