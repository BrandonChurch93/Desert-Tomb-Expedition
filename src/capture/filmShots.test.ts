import { describe, expect, it } from 'vitest';
import { LAYOUT_AREAS } from '../scenes/colliders';
import {
  FILM_SHOTS,
  auditAllFilmShots,
  auditFilmShot,
  getFilmShotById,
  rayLayoutSolidHit,
  sampleFilmShotCamera,
  type FilmShotId,
} from './filmShots';

const EXPECTED_SHOT_IDS: readonly FilmShotId[] = [
  'S01',
  'S02',
  'S03',
  'S04',
  'S05',
  'S06',
  'S07',
  'S08',
  'S09',
  'S10',
  'S11',
  'S12',
  'S13a',
  'S13b',
];

describe('src/capture/filmShots — Full-world 13-shot film camera & framing audit', () => {
  it('defines all 14 showcase film shots (S01 through S13b) with valid finite poses and FOVs', () => {
    expect(FILM_SHOTS.map((s) => s.id)).toEqual(EXPECTED_SHOT_IDS);
    for (const shot of FILM_SHOTS) {
      for (const v of [...shot.startPos, ...shot.endPos, ...shot.startLookAt, ...shot.endLookAt]) {
        expect(Number.isFinite(v)).toBe(true);
      }
      expect(shot.vfovDeg).toBeGreaterThanOrEqual(20);
      expect(shot.vfovDeg).toBeLessThanOrEqual(65);
      expect(LAYOUT_AREAS.some((a) => a.id === shot.areaId)).toBe(true);
    }
  });

  it('keeps every shot camera path inside clear navigable volume with zero solid intersections or sightline obstructions', () => {
    const results = auditAllFilmShots(25);
    for (const r of results) {
      expect(r.intersections, `${r.shotId} solid intersections`).toEqual([]);
      expect(r.floorViolations, `${r.shotId} floor violations`).toEqual([]);
      expect(r.sightlineObstructions, `${r.shotId} sightline obstructions`).toEqual([]);
      expect(r.passed, `${r.shotId} failed audit (nearest=${r.nearestSolidName} at ${r.minClearanceM.toFixed(3)}m)`).toBe(true);
    }
  });

  it('frames both S02 and S13a seated sandstone guardians cleanly without foreground canyon-flank cropping', () => {
    const area1 = LAYOUT_AREAS.find((a) => a.id === '1')!;
    const area2 = LAYOUT_AREAS.find((a) => a.id === '2')!;
    const canyonFlanks = [...area1.solids, ...area2.solids].filter(
      (s) => s.kind === 'rock' && /Cliff|Court wall/i.test(s.name),
    );
    const guardianOuterPoints: ReadonlyArray<readonly [number, number, number]> = [
      [-2.25, 0.6, 1.05], // outer shoulder of left seated guardian
      [2.25, 0.6, 1.05], // outer shoulder of right seated guardian
    ];

    for (const id of ['S02', 'S13a'] as const) {
      const shot = getFilmShotById(id);
      for (const t of [0, 0.5, 1]) {
        const cam = sampleFilmShotCamera(shot, t);
        for (const target of guardianOuterPoints) {
          const dx = target[0] - cam.pos[0];
          const dy = target[1] - cam.pos[1];
          const dz = target[2] - cam.pos[2];
          const dist = Math.hypot(dx, dy, dz);
          const rd: [number, number, number] = [dx / dist, dy / dist, dz / dist];
          for (const flank of canyonFlanks) {
            const hit = rayLayoutSolidHit(cam.pos, rd, flank);
            const blocked = hit !== null && hit < dist - 0.1;
            expect(blocked, `${id} (t=${t}) ray to guardian ${JSON.stringify(target)} blocked by ${flank.name}`).toBe(false);
          }
        }
      }
    }
  });

  it('verifies priority interior shots (S04, S06, S08, S10, S12) maintain clean doorway and obstacle clearance', () => {
    const s04 = auditFilmShot(getFilmShotById('S04'), 25);
    expect(s04.minClearanceM).toBeGreaterThanOrEqual(1.4);

    const s06 = auditFilmShot(getFilmShotById('S06'), 25);
    expect(s06.minClearanceM).toBeGreaterThanOrEqual(1.2);

    const s08 = auditFilmShot(getFilmShotById('S08'), 25);
    expect(s08.minClearanceM).toBeGreaterThanOrEqual(0.5);

    const s10 = auditFilmShot(getFilmShotById('S10'), 25);
    expect(s10.sightlineObstructions).toEqual([]);
    expect(s10.minClearanceM).toBeGreaterThanOrEqual(0.4);

    const s12 = auditFilmShot(getFilmShotById('S12'), 25);
    expect(s12.intersections).toEqual([]);
    expect(s12.minClearanceM).toBeGreaterThanOrEqual(0.5);
  });

  it('samples shot camera paths deterministically with exact endpoint matching', () => {
    for (const shot of FILM_SHOTS) {
      const a = sampleFilmShotCamera(shot, 0);
      const b = sampleFilmShotCamera(shot, 1);
      const m1 = sampleFilmShotCamera(shot, 0.37);
      const m2 = sampleFilmShotCamera(shot, 0.37);
      expect(a.pos).toEqual([...shot.startPos]);
      expect(a.lookAt).toEqual([...shot.startLookAt]);
      expect(b.pos).toEqual([...shot.endPos]);
      expect(b.lookAt).toEqual([...shot.endLookAt]);
      expect(m1).toEqual(m2);
    }
  });
});
