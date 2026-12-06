// Front round 5: what the form may not do to the walk (the route, the scale and the door are kept).
import { describe, expect, it } from 'vitest';
import { frontPaleOverEntrance, frontSandBank, rimBreak } from './forms';

describe('front round 5 form: kept clear of the walker', () => {
  it('the banked sand rises nowhere a walker\'s centre can stand (0.2 m or more inside the walls\' lines)', () => {
    let worst = 0;
    let highest = 0;
    for (const seed of [1, 7, 20261206]) {
      for (let z = 1.2; z <= 22; z += 0.05) {
        const half = z < 10 ? 3.5 : 1.25;
        for (let x = -half - 0.4; x <= half + 0.4; x += 0.02) {
          const h = frontSandBank(x, z, seed);
          highest = Math.max(highest, h);
          const dMouth = z < 10 && Math.abs(x) > 1.25 ? 10 - z : 9;
          if (half - Math.abs(x) >= 0.2 && dMouth >= 0.2) worst = Math.max(worst, h);
        }
      }
    }
    console.log(`R5 sand: highest bank ${highest.toFixed(3)} m; highest on ground a walker's centre can reach ${worst} m`);
    expect(worst).toBe(0);
    expect(highest).toBeLessThan(0.13);
  });

  it('a break in the slot\'s rim only ever stands back from the wall\'s own line', () => {
    let least = 1;
    let most = 0;
    for (const side of [-1, 1]) {
      for (let a = 9.8; a <= 12; a += 0.05) {
        for (let y = -1.4; y <= 12; y += 0.05) {
          const r = rimBreak(side, a, y, 12345);
          least = Math.min(least, r);
          most = Math.max(most, r);
        }
      }
    }
    console.log(`R5 rim: stands back between ${least} and ${most.toFixed(3)} m`);
    expect(least).toBe(0);
    expect(most).toBeLessThan(0.4);
  });

  it('the pale stone begins over the carved wall: the door, the frieze and the figures keep their colour', () => {
    for (let x = -3.3; x <= 3.3; x += 0.1) for (let y = -1.2; y <= 3.6; y += 0.1) expect(frontPaleOverEntrance(x, y, 0.5)).toBe(0);
    expect(frontPaleOverEntrance(0, 4.5, 0.6)).toBe(1);
  });
});
