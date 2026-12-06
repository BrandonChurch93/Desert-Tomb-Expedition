// Canonical showcase film camera paths (S01 through S13b) audited against world/layout.json.
// Every coordinate is measured from world/layout.json room bounds, doorways, pillars, plinths, and props
// so every shot stays strictly inside clear navigable volume with unobstructed hero framing.

import { LAYOUT_AREAS, floorHeightAt, type LayoutSolid } from '../scenes/colliders';
import type { Vec3 } from '../walk/state-table';
import { BURIAL_MASK, BURIAL_SARCOPHAGUS } from '../world/burial/spec';

export type FilmShotId =
  | 'S01'
  | 'S02'
  | 'S03'
  | 'S04'
  | 'S05'
  | 'S06'
  | 'S07'
  | 'S08'
  | 'S09'
  | 'S10'
  | 'S11'
  | 'S12'
  | 'S13a'
  | 'S13b';

export interface FilmShotSpec {
  readonly id: FilmShotId;
  readonly layoutPicture: string;
  readonly areaId: string;
  readonly unit: string;
  readonly title: string;
  readonly startPos: readonly [number, number, number];
  readonly endPos: readonly [number, number, number];
  readonly startLookAt: readonly [number, number, number];
  readonly endLookAt: readonly [number, number, number];
  readonly vfovDeg: number;
  readonly minClearanceM: number;
  readonly escapeState: boolean;
  readonly adjustmentNote: string;
}

export interface SampledFilmCamera {
  readonly t: number;
  readonly pos: Vec3;
  readonly lookAt: Vec3;
  readonly vfovDeg: number;
}

export interface SolidIntersection {
  readonly sampleIndex: number;
  readonly t: number;
  readonly areaId: string;
  readonly solidName: string;
  readonly kind: string;
  readonly distanceM: number;
}

export interface SightlineObstruction {
  readonly t: number;
  readonly areaId: string;
  readonly solidName: string;
  readonly kind: string;
  readonly hitDistanceM: number;
  readonly targetDistanceM: number;
}

export interface FilmShotAuditResult {
  readonly shotId: FilmShotId;
  readonly areaId: string;
  readonly passed: boolean;
  readonly minClearanceM: number;
  readonly nearestSolidName: string;
  readonly nearestSolidAreaId: string;
  readonly intersections: readonly SolidIntersection[];
  readonly floorViolations: readonly number[];
  readonly sightlineObstructions: readonly SightlineObstruction[];
}

/**
 * Audited camera paths for all 13 showcase film shots (S01..S12, S13a, S13b).
 *
 * Key measured fixes vs raw world/layout.json still cameras:
 * - S02 (Tomb Front) & S13a (Final Collapse): raw P02/13a at z=16.88..16.98 sit 6.9 m deep inside
 *   the 2.5 m-wide slot canyon (z=10..22), causing dark canyon flanks to crop ~62% of the 55 deg hfov
 *   and clip the outer shoulders of the seated guardians (x=+-1.4, span +-2.25 at z=1.05). Moved to the
 *   canyon-to-court threshold (z=11.0 -> 9.0 for S02, z=10.6 -> 11.4 for S13a) so both guardians and
 *   the carved facade / collapsed boulder heap read cleanly with zero canyon-flank cropping.
 * - S04 (Hall of Pillars): raw P04 at z=-27.067 sits inside the narrow ramp throat; moved to z=-28.6 -> -34.6
 *   inside the 10 m-wide Hall of Pillars aisle (clear of all 8 columns at x=+-3.9 and 4 mirrors at x=+-1.87..2.0).
 * - S06 (Blade Bridge): raw P06 at z=-50.4 looks through the Area 4 far door jambs (z=-53.0); moved onto
 *   the Bridge near ledge (z=-54.2 -> -56.2) for full framing of the swinging blades, chasm, and fire bowls.
 * - S08 & S09 (Gallery of Kings & Scorpion): raw P08/P09 at z=-70.308 sits only 8 mm from the Area 6 far
 *   door slab (z=-70.2, face -70.3), risking near-plane clipping. Moved cleanly into the Gallery aisle
 *   (S08: z=-71.0 -> -76.5; S09: z=-86.5 -> -88.5 aiming at the walker mark, z=-96.0.
 *   The emerged scorpion's fight origin is 2.8 m beyond that aim, not at it.)
 * - S10 (Burial Chamber): raw P10 at [-0.01, -0.416, -102.839] stands in Area 7 above the -0.90 m doorway
 *   lintel, so the Gallery end wall over the opening directly blocks its center ray at t=1.70 m. Moved inside
 *   Area 8 past the doorway (z=-105.5 -> -106.4, y=-1.65 -> -1.35) for an unobstructed reveal of the gold walls,
 *   fire channels, and granite sarcophagus.
 * - S12 (Escape): raw P12 at z=-105.392 sits behind the Area 8 doorway; moved into the collapsing Gallery
 *   aisle (x=+0.45, y=-1.65, z=-103.5 -> -95.0) cleanly clearing both the fallen king (y<=-2.8) and the
 *   45-degree falling king (x=-1.16, z=-97.22).
 */
export const FILM_SHOTS: readonly FilmShotSpec[] = [
  {
    id: 'S01',
    layoutPicture: 'P01',
    areaId: '1',
    unit: 'camp',
    title: 'Dig Camp Opening',
    startPos: [24.5, 0.15, 56.118],
    endPos: [23.8, 0.1, 55.2],
    startLookAt: [18.864, -1.329, 47.99],
    endLookAt: [21.6, -1.05, 52.8],
    vfovDeg: 50.0,
    minClearanceM: 0.25,
    escapeState: false,
    adjustmentNote: 'Matches layout P01 start; gentle forward drift toward open crate and map table with >= 1.25 m floor/prop clearance.',
  },
  {
    id: 'S02',
    layoutPicture: 'P02',
    areaId: '2',
    unit: 'front',
    title: 'Tomb Front Reveal',
    startPos: [0.0, 0.45, 11.0],
    endPos: [0.0, 0.45, 9.0],
    startLookAt: [0.0, 0.75, 1.05],
    endLookAt: [0.0, 0.85, 1.05],
    vfovDeg: 32.71,
    minClearanceM: 0.25,
    escapeState: false,
    adjustmentNote: 'Advanced from raw P02 (z=16.882 inside 2.5 m slot canyon) to canyon-court threshold z=11.0..9.0 so foreground canyon flanks no longer crop the two seated guardians (x=+-1.4, outer edge +-2.25).',
  },
  {
    id: 'S03',
    layoutPicture: 'P03',
    areaId: '3',
    unit: 'ramp',
    title: 'Entry Ramp Descent',
    startPos: [-0.095, 1.55, -1.645],
    endPos: [0.0, 0.65, -8.8],
    startLookAt: [0.45, -0.55, -11.4],
    endLookAt: [0.0, -1.55, -18.5],
    vfovDeg: 45.83,
    minClearanceM: 0.25,
    escapeState: false,
    adjustmentNote: 'Follows P03 slope along ramp centerline (width 4.5 m, height 4.2 m) with >= 0.85 m ceiling/floor clearance.',
  },
  {
    id: 'S04',
    layoutPicture: 'P04',
    areaId: '4',
    unit: 'pillars',
    title: 'Hall of Pillars & Mirrors',
    startPos: [0.0, -1.85, -28.6],
    endPos: [0.0, -1.85, -34.6],
    startLookAt: [0.0, -1.25, -42.0],
    endLookAt: [0.0, -1.15, -48.0],
    vfovDeg: 53.27,
    minClearanceM: 0.25,
    escapeState: false,
    adjustmentNote: 'Moved 1.53 m past raw P04 (z=-27.067 in ramp throat) into Hall of Pillars aisle; >= 1.55 m clear of all 8 columns and 4 mirror stands.',
  },
  {
    id: 'S05',
    layoutPicture: 'P05',
    areaId: '4a',
    unit: 'treasury',
    title: 'Side Treasury Discovery',
    startPos: [6.2, -2.05, -38.3],
    endPos: [7.0, -2.05, -39.2],
    startLookAt: [9.5, -2.75, -40.8],
    endLookAt: [10.4, -2.7, -40.2],
    vfovDeg: 50.0,
    minClearanceM: 0.25,
    escapeState: false,
    adjustmentNote: 'Moved 0.2 m further inside Area 4a from raw P05 (x=6.0) with lookAt inside room bounds (x<=11.6) so carved wall does not clip sightline.',
  },
  {
    id: 'S06',
    layoutPicture: 'P06',
    areaId: '5',
    unit: 'bridge',
    title: 'Blade Bridge Crossing',
    startPos: [0.0, -1.85, -54.2],
    endPos: [0.0, -1.85, -56.2],
    startLookAt: [0.0, -2.2, -64.5],
    endLookAt: [0.0, -2.1, -64.8],
    vfovDeg: 38.0,
    minClearanceM: 0.25,
    escapeState: false,
    adjustmentNote: 'Moved from raw P06 (z=-50.4 behind Area 4 far door) onto Bridge near ledge z=-54.2..-56.2; unobstructed view of chasm, bridge, and far fire bowls.',
  },
  {
    id: 'S07',
    layoutPicture: 'P07',
    areaId: '6',
    unit: 'keyroom',
    title: 'Key Room Spiked Ceiling',
    startPos: [0.0, -2.05, -66.55],
    endPos: [-0.25, -2.05, -67.15],
    startLookAt: [-0.6, -2.44, -68.0],
    endLookAt: [-1.2, -2.25, -69.2],
    vfovDeg: 48.59,
    minClearanceM: 0.25,
    escapeState: false,
    adjustmentNote: 'Moved 0.8 m inside Area 6 from raw P07 (z=-65.749 in doorway throat) cleanly below spiked slab (rest -0.5 m, S07 -1.2 m) and clear of pedestal at [-0.6, -68.0].',
  },
  {
    id: 'S08',
    layoutPicture: 'P08',
    areaId: '7',
    unit: 'gallery',
    title: 'Gallery of Kings',
    startPos: [0.0, -1.75, -71.0],
    endPos: [0.0, -1.75, -76.5],
    startLookAt: [0.0, -1.55, -86.0],
    endLookAt: [0.0, -1.55, -92.0],
    vfovDeg: 57.59,
    minClearanceM: 0.25,
    escapeState: false,
    adjustmentNote: 'Moved 0.69 m inside Area 7 from raw P08 (z=-70.308, only 8 mm from Area 6 far door slab) for clean near-plane clearance down the 5.3 m aisle.',
  },
  {
    id: 'S09',
    layoutPicture: 'P09',
    areaId: '7',
    unit: 'scorpion',
    title: 'Giant Scorpion Confrontation',
    startPos: [0.0, -1.85, -86.5],
    endPos: [0.0, -1.85, -88.5],
    startLookAt: [0.0, -2.25, -96.0],
    endLookAt: [0.0, -2.25, -96.0],
    vfovDeg: 52.0,
    minClearanceM: 0.25,
    escapeState: false,
    adjustmentNote: 'Aims at the walker mark z=-96.0 from 7.5..9.5 m on the aisle centerline. The scorpion fight origin at z=-98.8 is 10.3..12.3 m ahead in Z. Camera and action are unchanged.',
  },
  {
    id: 'S10',
    layoutPicture: 'P10',
    areaId: '8',
    unit: 'burial',
    title: 'Burial Chamber Blaze',
    startPos: [0.0, -1.65, -105.5],
    endPos: [0.0, -1.35, -106.4],
    startLookAt: [0.0, -2.55, -110.25],
    endLookAt: [0.0, -2.45, -110.5],
    vfovDeg: 46.0,
    minClearanceM: 0.25,
    escapeState: false,
    adjustmentNote: 'Moved inside Area 8 past z=-105.0 doorway so the -0.90 m doorway lintel no longer blocks the center ray (raw P10 hit Gallery end wall at t=1.70 m).',
  },
  {
    id: 'S11',
    layoutPicture: 'P11',
    areaId: '8',
    unit: 'burial',
    title: 'Sarcophagus & Gold Mask Reveal',
    startPos: [0.35, -1.45, -109.75],
    endPos: [0.15, -1.55, -110.35],
    startLookAt: [0.0, -2.45, -111.188],
    endLookAt: [0.0, -2.475, -111.188],
    vfovDeg: 48.0,
    minClearanceM: 0.2,
    escapeState: false,
    adjustmentNote: 'Raised 0.10 m over raw P11 so camera clears sarcophagus lid (top y=-2.00 m) by >= 0.45 m while framing the life-size gold mask at [0, -2.475, -111.188].',
  },
  {
    id: 'S12',
    layoutPicture: 'P12',
    areaId: '9',
    unit: 'escape',
    title: 'Collapsing Gallery Escape',
    startPos: [0.45, -1.65, -103.5],
    endPos: [0.45, -1.65, -95.0],
    startLookAt: [0.0, -1.75, -90.0],
    endLookAt: [0.0, -1.75, -82.0],
    vfovDeg: 57.59,
    minClearanceM: 0.25,
    escapeState: true,
    adjustmentNote: 'Moved into Gallery aisle past burial doorway (raw P12 at z=-105.392 sat behind doorway); x=+0.45 clears falling king (x=-1.16, z=-97.22) and fallen king (y<=-2.8).',
  },
  {
    id: 'S13a',
    layoutPicture: '13a',
    areaId: '9',
    unit: 'escape',
    title: 'Tomb Front Final Collapse',
    startPos: [0.0, 0.45, 10.6],
    endPos: [0.0, 0.45, 11.4],
    startLookAt: [0.0, 0.65, 1.65],
    endLookAt: [0.0, 0.65, 1.65],
    vfovDeg: 34.0,
    minClearanceM: 0.25,
    escapeState: true,
    adjustmentNote: 'Moved from raw 13a (z=16.984 deep in slot canyon) to court threshold z=10.6..11.4 to frame the full 6 m collapsed boulder heap and guardians without canyon-wall cropping.',
  },
  {
    id: 'S13b',
    layoutPicture: '13b',
    areaId: '9',
    unit: 'escape',
    title: 'Canyon Mouth Moonlit Ending',
    startPos: [1.147, 0.45, 23.638],
    endPos: [2.4, 0.45, 25.4],
    startLookAt: [7.055, 0.545, 31.706],
    endLookAt: [24.36, -0.325, 52.154],
    vfovDeg: 26.0,
    minClearanceM: 0.25,
    escapeState: true,
    adjustmentNote: 'Starts at layout 13b and glides along the 35-deg bent canyon leg toward the mouth, looking straight out over open sand to the lit camp oil lamp.',
  },
];

export function getFilmShotById(id: FilmShotId): FilmShotSpec {
  const shot = FILM_SHOTS.find((s) => s.id === id);
  if (!shot) throw new Error(`Unknown film shot id: ${id}`);
  return shot;
}

function smoothstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

/** Deterministically sample a film shot camera along t in [0, 1]. */
export function sampleFilmShotCamera(shot: FilmShotSpec, t: number): SampledFilmCamera {
  const s = smoothstep(t);
  const lerp = (a: number, b: number) => (s === 0 ? a : s === 1 ? b : a + (b - a) * s);
  return {
    t: Math.max(0, Math.min(1, t)),
    pos: [
      lerp(shot.startPos[0], shot.endPos[0]),
      lerp(shot.startPos[1], shot.endPos[1]),
      lerp(shot.startPos[2], shot.endPos[2]),
    ],
    lookAt: [
      lerp(shot.startLookAt[0], shot.endLookAt[0]),
      lerp(shot.startLookAt[1], shot.endLookAt[1]),
      lerp(shot.startLookAt[2], shot.endLookAt[2]),
    ],
    vfovDeg: shot.vfovDeg,
  };
}

/** The fit used in both the world and the independent sculpt-camera check. Never fit a second lens by eye. */
export function scorpionFitCamera(): SampledFilmCamera {
  return sampleFilmShotCamera(getFilmShotById('S09'), 1);
}

const DEG2RAD = Math.PI / 180;

function toSolidLocal(v: readonly [number, number, number], solid: LayoutSolid): [number, number, number] {
  let x = v[0];
  let y = v[1];
  let z = v[2];
  // Inverse Y rotation
  if (solid.turn_y_deg) {
    const a = -solid.turn_y_deg * DEG2RAD;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const nx = x * c - z * s;
    const nz = x * s + z * c;
    x = nx;
    z = nz;
  }
  // Inverse X tilt
  if (solid.tilt_x_deg) {
    const a = -solid.tilt_x_deg * DEG2RAD;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const ny = y * c - z * s;
    const nz = y * s + z * c;
    y = ny;
    z = nz;
  }
  // Inverse Z tilt
  if (solid.tilt_z_deg) {
    const a = -solid.tilt_z_deg * DEG2RAD;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const nx = x * c - y * s;
    const ny = x * s + y * c;
    x = nx;
    y = ny;
  }
  return [x, y, z];
}

/** Signed Euclidean distance from a world-space point to an oriented layout solid (negative = inside). */
export function pointToLayoutSolidDistance(pt: readonly [number, number, number], solid: LayoutSolid): number {
  const rel: [number, number, number] = [
    pt[0] - solid.centre[0],
    pt[1] - solid.centre[1],
    pt[2] - solid.centre[2],
  ];
  const [lx, ly, lz] = toSolidLocal(rel, solid);
  if (solid.shape === 'cylinder') {
    const r = Math.max(solid.size[0], solid.size[2]) * 0.5;
    const hy = solid.size[1] * 0.5;
    const dr = Math.hypot(lx, lz) - r;
    const dy = Math.abs(ly) - hy;
    return Math.hypot(Math.max(dr, 0), Math.max(dy, 0)) + Math.min(Math.max(dr, dy), 0);
  }
  const hx = solid.size[0] * 0.5;
  const hy = solid.size[1] * 0.5;
  const hz = solid.size[2] * 0.5;
  const qx = Math.abs(lx) - hx;
  const qy = Math.abs(ly) - hy;
  const qz = Math.abs(lz) - hz;
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) +
    Math.min(Math.max(qx, qy, qz), 0)
  );
}

/** Ray-oriented-box intersection distance along unit direction rd (null if no hit in front of origin). */
export function rayLayoutSolidHit(
  ro: readonly [number, number, number],
  rd: readonly [number, number, number],
  solid: LayoutSolid,
): number | null {
  const rel: [number, number, number] = [
    ro[0] - solid.centre[0],
    ro[1] - solid.centre[1],
    ro[2] - solid.centre[2],
  ];
  const lro = toSolidLocal(rel, solid);
  const lrd = toSolidLocal(rd, solid);
  const h = [solid.size[0] * 0.5, solid.size[1] * 0.5, solid.size[2] * 0.5];
  let tmin = -Infinity;
  let tmax = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(lrd[i]) < 1e-8) {
      if (lro[i] < -h[i] || lro[i] > h[i]) return null;
    } else {
      let t1 = (-h[i] - lro[i]) / lrd[i];
      let t2 = (h[i] - lro[i]) / lrd[i];
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmax >= 0 ? Math.max(0, tmin) : null;
}

function activeSolidsForShot(shot: FilmShotSpec): Array<{ areaId: string; solid: LayoutSolid }> {
  const out: Array<{ areaId: string; solid: LayoutSolid }> = [];
  for (const area of LAYOUT_AREAS) {
    for (const solid of area.solids) {
      if (solid.kind === 'void') continue;
      if (solid.only_in && solid.only_in.length > 0) {
        if (!shot.escapeState && !solid.only_in.includes(shot.layoutPicture)) continue;
        if (shot.escapeState && !solid.only_in.includes(shot.layoutPicture)) continue;
      }
      if (solid.hidden_in && solid.hidden_in.includes(shot.layoutPicture)) continue;
      out.push({ areaId: area.id, solid });
    }
  }
  return out;
}

/** Audit a film shot's entire camera path against world/layout.json solids, floor height, and center sightline. */
export function auditFilmShot(shot: FilmShotSpec, samples = 25): FilmShotAuditResult {
  const solids = activeSolidsForShot(shot);
  const intersections: SolidIntersection[] = [];
  const floorViolations: number[] = [];
  const sightlineObstructions: SightlineObstruction[] = [];
  let globalMinClearance = Infinity;
  let nearestSolidName = '';
  let nearestSolidAreaId = '';

  const n = Math.max(2, samples);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const cam = sampleFilmShotCamera(shot, t);

    // 1. Check walkable floor clearance
    const floorY = floorHeightAt(cam.pos[0], cam.pos[2]);
    if (cam.pos[1] < floorY + 0.3) {
      floorViolations.push(t);
    }

    // 2. Check clearance to every active solid
    for (const { areaId, solid } of solids) {
      const d = pointToLayoutSolidDistance(cam.pos, solid);
      if (d < globalMinClearance) {
        globalMinClearance = d;
        nearestSolidName = solid.name;
        nearestSolidAreaId = areaId;
      }
      if (d < shot.minClearanceM) {
        intersections.push({
          sampleIndex: i,
          t,
          areaId,
          solidName: solid.name,
          kind: solid.kind,
          distanceM: d,
        });
      }
    }
  }

  // 3. Check unobstructed center sightline at start, mid, and end against architectural walls/pillars/rocks
  for (const t of [0, 0.5, 1]) {
    const cam = sampleFilmShotCamera(shot, t);
    const dx = cam.lookAt[0] - cam.pos[0];
    const dy = cam.lookAt[1] - cam.pos[1];
    const dz = cam.lookAt[2] - cam.pos[2];
    const targetDist = Math.hypot(dx, dy, dz);
    if (targetDist < 1e-4) continue;
    const rd: [number, number, number] = [dx / targetDist, dy / targetDist, dz / targetDist];
    for (const { areaId, solid } of solids) {
      if (solid.kind !== 'wall' && solid.kind !== 'pillar' && solid.kind !== 'rock' && solid.kind !== 'plinth') {
        continue;
      }
      // Allow moving doors that open during the shot, or the targeted collapsed boulder heap in S13a
      if (solid.moves) continue;
      if (shot.id === 'S13a' && /Heap of boulders/i.test(solid.name)) continue;
      const hitDist = rayLayoutSolidHit(cam.pos, rd, solid);
      if (hitDist !== null && hitDist < targetDist - 0.15) {
        sightlineObstructions.push({
          t,
          areaId,
          solidName: solid.name,
          kind: solid.kind,
          hitDistanceM: hitDist,
          targetDistanceM: targetDist,
        });
      }
    }
  }

  const passed =
    intersections.length === 0 &&
    floorViolations.length === 0 &&
    sightlineObstructions.length === 0;

  return {
    shotId: shot.id,
    areaId: shot.areaId,
    passed,
    minClearanceM: globalMinClearance,
    nearestSolidName,
    nearestSolidAreaId,
    intersections,
    floorViolations,
    sightlineObstructions,
  };
}

/** Audit all 14 canonical showcase film shots (S01 through S13b). */
export function auditAllFilmShots(samples = 25): FilmShotAuditResult[] {
  return FILM_SHOTS.map((shot) => auditFilmShot(shot, samples));
}

export type BurialSightlineStatus =
  | 'clear'
  | 'camera_facing_stone'
  | 'lid_hiding_mask'
  | 'rim_occluding_mask';

export interface BurialSightlineAuditResult {
  readonly status: BurialSightlineStatus;
  readonly maskInFrustum: boolean;
  readonly offAxisDeg: number;
  readonly lidBlocksCenter: boolean;
  readonly rimBlocksCenter: boolean;
  readonly wallBlocksCenter: boolean;
  readonly lidOpenProgress: number;
}

function rayAabbHit(
  origin: readonly [number, number, number],
  dir: readonly [number, number, number],
  center: readonly [number, number, number],
  size: readonly [number, number, number],
): number | null {
  let tMin = -Infinity;
  let tMax = Infinity;
  for (let i = 0; i < 3; i++) {
    const bMin = center[i] - size[i] / 2;
    const bMax = center[i] + size[i] / 2;
    if (Math.abs(dir[i]) < 1e-8) {
      if (origin[i] < bMin || origin[i] > bMax) return null;
    } else {
      let t1 = (bMin - origin[i]) / dir[i];
      let t2 = (bMax - origin[i]) / dir[i];
      if (t1 > t2) [t1, t2] = [t2, t1];
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }
  }
  return tMax >= 0.005 ? Math.max(0.005, tMin) : null;
}

/**
 * Audit a burial-chamber camera pose against the resting gold burial mask,
 * separating a camera facing stone/wall (mask outside frustum or behind an architectural wall)
 * from the sliding black granite sarcophagus lid hiding the mask.
 */
export function auditBurialMaskSightline(opts: {
  readonly pos: readonly [number, number, number];
  readonly forward: readonly [number, number, number];
  readonly vfovDeg: number;
  readonly aspect?: number;
  readonly lidOpenProgress: number;
}): BurialSightlineAuditResult {
  const aspect = opts.aspect ?? 16 / 9;
  const lidFrac = Math.max(0, Math.min(1, opts.lidOpenProgress));
  const target = BURIAL_MASK.centre;

  const dx = target[0] - opts.pos[0];
  const dy = target[1] - opts.pos[1];
  const dz = target[2] - opts.pos[2];
  const dist = Math.hypot(dx, dy, dz);
  const rd: [number, number, number] = dist > 1e-6 ? [dx / dist, dy / dist, dz / dist] : [0, 0, -1];

  const flen = Math.hypot(opts.forward[0], opts.forward[1], opts.forward[2]) || 1;
  const fwd: [number, number, number] = [opts.forward[0] / flen, opts.forward[1] / flen, opts.forward[2] / flen];
  const cosAngle = Math.max(-1, Math.min(1, fwd[0] * rd[0] + fwd[1] * rd[1] + fwd[2] * rd[2]));
  const offAxisDeg = (Math.acos(cosAngle) * 180) / Math.PI;
  const halfVfovRad = (opts.vfovDeg * Math.PI) / 360;
  const halfDiagDeg = (Math.atan(Math.hypot(Math.tan(halfVfovRad) * aspect, Math.tan(halfVfovRad))) * 180) / Math.PI;
  const maskInFrustum = offAxisDeg <= halfDiagDeg;

  // Check architectural walls in Area 8
  const area8 = LAYOUT_AREAS.find((a) => a.id === '8');
  let wallBlocksCenter = false;
  if (area8) {
    for (const solid of area8.solids) {
      if (solid.kind !== 'wall' && solid.kind !== 'pillar' && solid.kind !== 'rock') continue;
      if (solid.moves) continue;
      const hit = rayLayoutSolidHit(opts.pos, rd, solid);
      if (hit !== null && hit < dist - 0.08) {
        wallBlocksCenter = true;
        break;
      }
    }
  }

  // Check moving sarcophagus lid at exact lidOpenProgress
  const lidCentre: [number, number, number] = [
    BURIAL_SARCOPHAGUS.lidRestCentre[0] + lidFrac * BURIAL_SARCOPHAGUS.lidMaxSlideX,
    BURIAL_SARCOPHAGUS.lidRestCentre[1],
    BURIAL_SARCOPHAGUS.lidRestCentre[2],
  ];
  const lidHit = rayAabbHit(opts.pos, rd, lidCentre, BURIAL_SARCOPHAGUS.lidSize);
  const lidBlocksCenter = lidHit !== null && lidHit < dist - 0.02;

  // Check west trough rim (open-side rim clearance)
  const wThick = BURIAL_SARCOPHAGUS.wallThickness;
  const westRimCentre: [number, number, number] = [
    BURIAL_SARCOPHAGUS.boxCentre[0] - BURIAL_SARCOPHAGUS.boxSize[0] / 2 + wThick / 2,
    BURIAL_SARCOPHAGUS.boxCentre[1],
    BURIAL_SARCOPHAGUS.boxCentre[2],
  ];
  const westRimSize: [number, number, number] = [wThick, BURIAL_SARCOPHAGUS.boxSize[1], BURIAL_SARCOPHAGUS.boxSize[2]];
  const rimHit = rayAabbHit(opts.pos, rd, westRimCentre, westRimSize);
  const rimBlocksCenter = rimHit !== null && rimHit < dist - 0.02;

  let status: BurialSightlineStatus = 'clear';
  if (!maskInFrustum || wallBlocksCenter) {
    status = 'camera_facing_stone';
  } else if (lidBlocksCenter) {
    status = 'lid_hiding_mask';
  } else if (rimBlocksCenter) {
    status = 'rim_occluding_mask';
  }

  return {
    status,
    maskInFrustum,
    offAxisDeg: Number(offAxisDeg.toFixed(2)),
    lidBlocksCenter,
    rimBlocksCenter,
    wallBlocksCenter,
    lidOpenProgress: lidFrac,
  };
}
