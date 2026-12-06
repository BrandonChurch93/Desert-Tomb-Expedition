// Camp look round 2 (staging in code): the large forms. Cliff masses with towers, clefts, ledges and fallen blocks in
// front of the mouth face of the layout's cliffs; dunes with soft crests and slip faces; the tent's hanging cloth.
// Every place comes from world/layout.json (through ./spec); everything is seeded and the same on every machine.
import * as THREE from 'three';
import { CAMP_BOUNDS, CAMP_CANYON_OPENING, CAMP_OPEN_CRATE, CAMP_OPEN_CRATE_DRAWN_SIZE, CAMP_TENT } from './spec';

const DEG2RAD = Math.PI / 180;

function h2(ix: number, iy: number, seed: number): number {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = h2(x0, y0, seed);
  const b = h2(x0 + 1, y0, seed);
  const c = h2(x0, y0 + 1, seed);
  const d = h2(x0 + 1, y0 + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm(x: number, y: number, seed: number): number {
  return (0.5 * vnoise(x, y, seed) + 0.25 * vnoise(x * 2.03 + 7.1, y * 2.03 + 3.3, seed + 5) + 0.125 * vnoise(x * 4.01 + 1.7, y * 4.01 + 9.2, seed + 11)) / 0.875;
}
function sstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * Round 8: the normals of a surface given as a lattice of points (columns, then rows): at each point the cross of
 * the surface's two directions, taken over its neighbours. `sign` turns them to the surface's outside. With these a
 * small step in the surface shades as a soft band; with a normal for each face every quad of the lattice drew as a
 * square of its own tone, and rows and columns of such squares as a plaid.
 */
function latticeNormals(pts: readonly (readonly number[][])[], sign: number): number[][][] {
  const out: number[][][] = [];
  for (let i = 0; i < pts.length; i++) {
    out.push([]);
    const il = Math.max(0, i - 1);
    const ir = Math.min(pts.length - 1, i + 1);
    for (let j = 0; j < pts[i].length; j++) {
      const jl = Math.max(0, j - 1);
      const jr = Math.min(pts[i].length - 1, j + 1);
      const a = pts[ir][j];
      const b = pts[il][j];
      const c = pts[i][jr];
      const d = pts[i][jl];
      const sx = a[0] - b[0];
      const sy = a[1] - b[1];
      const sz = a[2] - b[2];
      let hx = c[0] - d[0];
      let hy = c[1] - d[1];
      let hz = c[2] - d[2];
      // where the rows are clamped to a top line the up direction is lost: take straight up
      if (hx * hx + hy * hy + hz * hz < 1e-10) {
        hx = 0;
        hy = 1;
        hz = 0;
      }
      let nx = sy * hz - sz * hy;
      let ny = sz * hx - sx * hz;
      let nz = sx * hy - sy * hx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx = (sign * nx) / l;
      ny = (sign * ny) / l;
      nz = (sign * nz) / l;
      out[i].push([nx, ny, nz]);
    }
  }
  return out;
}

/** Collects flat-shaded triangles (position, normal, colour) into one geometry. */
/**
 * Round 17: normals that keep the rock's edges. Each quad of the lattice has its own normal; at a corner a quad takes the
 * mean of those neighbouring quads' normals that lie within the crease angle of its own (a flat face shades evenly, a step
 * or a crack's wall keeps a sharp edge). Before, every corner took one smooth normal: beds drew as cushions.
 */
function creaseNormals(pts: readonly (readonly number[][])[], sign: number, cosMax: number, smooth: readonly (readonly number[][])[]): (i: number, j: number, ci: number, cj: number) => number[] {
  const qn: number[][][] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    qn.push([]);
    for (let j = 0; j + 1 < pts[i].length; j++) {
      const a = pts[i][j];
      const b = pts[i + 1][j];
      const c = pts[i + 1][j + 1];
      const d = pts[i][j + 1];
      const sx = b[0] + c[0] - a[0] - d[0];
      const sy = b[1] + c[1] - a[1] - d[1];
      const sz = b[2] + c[2] - a[2] - d[2];
      const hx = d[0] + c[0] - a[0] - b[0];
      const hy = d[1] + c[1] - a[1] - b[1];
      const hz = d[2] + c[2] - a[2] - b[2];
      const nx = sy * hz - sz * hy;
      const ny = sz * hx - sx * hz;
      const nz = sx * hy - sy * hx;
      const l = Math.hypot(nx, ny, nz);
      qn[i].push(l < 1e-9 ? [0, 0, 0] : [(sign * nx) / l, (sign * ny) / l, (sign * nz) / l]);
    }
  }
  return (i, j, ci, cj) => {
    const own = qn[i][j];
    if (own[0] === 0 && own[1] === 0 && own[2] === 0) return smooth[ci][cj] as number[];
    let nx = 0;
    let ny = 0;
    let nz = 0;
    for (let qi = ci - 1; qi <= ci; qi++) {
      if (qi < 0 || qi >= qn.length) continue;
      for (let qj = cj - 1; qj <= cj; qj++) {
        if (qj < 0 || qj >= qn[qi].length) continue;
        const o = qn[qi][qj];
        if (o[0] * own[0] + o[1] * own[1] + o[2] * own[2] < cosMax) continue;
        nx += o[0];
        ny += o[1];
        nz += o[2];
      }
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    return [nx / l, ny / l, nz / l];
  };
}

/** round 17: where the cliff's masses meet the sand (written by buildCampCliffMasses, read by buildCampSandBanks) */
const cliffToeLines = new Map<number, { side: number; x: number; z: number; ox: number; oz: number; s: number }[]>();

class TriSoup {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly col: number[] = [];
  readonly uv: number[] = [];
  /** written to the colour's second channel of the triangles that follow */
  tone = 0.5;
  /** 1 for loose stones lying on the sand, 0 for standing rock (the colour's third channel carries 1 - loose) */
  loose = 0;
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly n = new THREE.Vector3();
  /** turns the triangles that follow to face the other way */
  flip = false;
  tri(q0: readonly number[], q1: readonly number[], q2: readonly number[], d0 = 1, d1 = 1, d2 = 1): void {
    const p0 = q0;
    const p1 = this.flip ? q2 : q1;
    const p2 = this.flip ? q1 : q2;
    const c0 = d0;
    const c1 = this.flip ? d2 : d1;
    const c2 = this.flip ? d1 : d2;
    this.a.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
    this.b.set(p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]);
    this.n.crossVectors(this.a, this.b);
    if (this.n.lengthSq() < 1e-12) return;
    this.n.normalize();
    this.pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
    for (let k = 0; k < 3; k++) this.nor.push(this.n.x, this.n.y, this.n.z);
    const l = 1 - this.loose;
    this.col.push(c0, this.tone, l, c1, this.tone, l, c2, this.tone, l);
    this.uv.push(0, 0, 0, 0, 0, 0);
  }
  /** a triangle with its corners' own normals (a smooth surface); `flip` turns its winding only */
  triN(q0: readonly number[], q1: readonly number[], q2: readonly number[], n0: readonly number[], n1: readonly number[], n2: readonly number[], d0 = 1, d1 = 1, d2 = 1): void {
    const f = this.flip;
    const ps = f ? [q0, q2, q1] : [q0, q1, q2];
    const ns = f ? [n0, n2, n1] : [n0, n1, n2];
    const ds = f ? [d0, d2, d1] : [d0, d1, d2];
    for (let k = 0; k < 3; k++) {
      this.pos.push(ps[k][0], ps[k][1], ps[k][2]);
      this.nor.push(ns[k][0], ns[k][1], ns[k][2]);
      this.col.push(ds[k], this.tone, 1 - this.loose);
      this.uv.push(0, 0);
    }
  }
  quadN(p: readonly (readonly number[])[], nn: readonly (readonly number[])[], c: readonly number[]): void {
    this.triN(p[0], p[1], p[2], nn[0], nn[1], nn[2], c[0], c[1], c[2]);
    this.triN(p[0], p[2], p[3], nn[0], nn[2], nn[3], c[0], c[2], c[3]);
  }
  quad(p0: readonly number[], p1: readonly number[], p2: readonly number[], p3: readonly number[], c0 = 1, c1 = 1, c2 = 1, c3 = 1): void {
    this.tri(p0, p1, p2, c0, c1, c2);
    this.tri(p0, p2, p3, c0, c2, c3);
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

/** The mouth face of the layout's cliffs: it runs through the canyon gap, turned 35 degrees, and looks at the camp. */
export const CAMP_CLIFF_FACE = {
  gap: [CAMP_CANYON_OPENING.centre[0], CAMP_CANYON_OPENING.centre[2]] as const,
  /** along the face (to the right as seen from the camp) */
  along: [Math.cos(35 * DEG2RAD), -Math.sin(35 * DEG2RAD)] as const,
  /** out of the face, toward the camp */
  out: [Math.sin(35 * DEG2RAD), Math.cos(35 * DEG2RAD)] as const,
  halfGapM: 1.25,
  lengthEachSideM: 32,
  heightM: 30,
} as const;

export const CAMP_CLIFF_FORM = {
  /** the tall masses of the wall itself */
  massWidthM: [4.5, 10.0] as const,
  // round 12: the masses and towers stand out less far and their shoulders are square (they read as organ pipes)
  massDepthM: [1.0, 3.2] as const,
  /** the lower buttresses and pillars before them */
  towerWidthM: [2.6, 6.0] as const,
  towerDepthM: [2.2, 4.6] as const,
  towerTopM: [3.5, 13.0] as const,
  buttressShare: 0.55,
  /** the open fissures between the masses */
  cleftWidthM: [0.5, 1.5] as const,
  /** fissures inside a mass */
  fissureWidthM: [0.6, 1.2] as const,
  fissureDepthM: [0.8, 2.6] as const,
  benchesEach: [1, 3] as const,
  benchBackM: [0.5, 1.8] as const,
  overhangM: [0.2, 0.7] as const,
  // round 8: no hollows at the feet (one drew as a squared opening beside the slot; the layout has no opening there)
  alcoveShare: 0,
  talusHeightM: 2.6,
  /** from here outward of the gap's middle the walls stand (the gap is 2.5 m wide: 1.25 each side stays clear) */
  gapWallLeftM: 1.3,
  gapWallRightM: 1.3,
  /** round 6: at the slot the masses' surface starts this far out of the layout's face (behind it: inside the loaded rock) */
  slotEdgeM: -1.0,
  /** the loaded cliff mesh stands up to 3.6 m out of the layout's face (measured from camp_hero.glb): the masses stand before it */
  standOutM: 3.7,
  /** above the right cliff's top line the masses' surface folds back this far behind the face */
  endFoldBackM: 3.0,
  fallenBlocks: 90,
  // round 16: 0.2 -> 0.24 (the beds need the rows; the unit's rough bound is 200,000 triangles)
  colStepM: 0.2,
  /** rows inside a bed stand no farther apart than this */
  rowStepM: 0.8,
  /** round 4, the strata: share of thick beds, thicknesses, the step from block to block, the joints */
  thickBedShare: 0.36,
  thickBedM: [1.8, 4.0] as const,
  thinBedM: [0.4, 1.1] as const,
  blockStepM: 0.12,
  jointDepthM: 0.2,
  jointWidthM: 0.17,
  /** round 5: how far a thick bed stands proud and a thin one weathers back (was 0.1..0.52 and -0.36..0.06) */
  thickBedOutM: [0.03, 0.2] as const,
  thinBedOutM: [-0.2, 0.0] as const,
  /** round 5, upright weathering: narrow flutes run down the faces, broad ribs stand between them */
  // round 11: the upright forms stand far back behind the level ones (the wall read as smooth upright ribs, like draped
  // cloth: flutes 0.1 -> 0.03, ribs 0.8 -> 0.22)
  fluteEveryM: 1.9,
  // round 12: no flutes, no ribs (upright forms gone as shape)
  fluteDepthM: 0.0,
  ribM: 0.05,
  /** round 5, broken faces: the wall is broken into flat faces of about this size (along, up), each tilted and set back by its own measure */
  // round 16: larger, upright faces that step and turn (the masses' broken skin)
  facetM: [4.6, 5.6] as const,
  // round 8: the flat faces barely step (rounded massifs)
  facetStepM: 0.34,
  /** two faces meet over this share of a face's size */
  facetEdge: 0.16,
  facetTiltAlong: 0.12,
  facetTiltUp: 0.05,
  /** round 5: loose rock heaped at the walls' feet */
  // round 16: more rubble at the walls' feet (300)
  screeStones: 330,
  screeOutM: [-1.6, 3.4] as const,
  /**
   * Round 6: the rock's break-up as form. Upright joints split the wall into columns of unequal width; each column
   * has its own uneven beds, so that no bed runs level along the wall; each block between joints and partings stands
   * out, back or tilted by its own measure, and some have fallen out and left a pocket.
   */
  // round 7: fewer, wider-set joints (the wall read as cut masonry); the blocks between them barely step
  // round 11: the joints are narrow deep cracks (0.3 m deep over 0.4 m -> 0.55 m over 0.22 m)
  // round 13 (the lead: "like a layer cake ... no upright cracks"): closer upright cracks, wider and deeper, open over most of
  // the wall's height; the columns between them step forward and back (blocky buttresses)
  // round 15 (the lead: "stacks of thin slabs ... no tall faces"): broader columns between the cracks (2.6 -> 4.6)
  jointEveryM: 4.6,
  // round 12: cracks, not hollows between columns (0.55 m over 0.22 -> 0.3 over 0.12)
  jointCutM: 0.7,
  jointHalfWidthM: 0.17,
  bedThickM: [3.5, 9.0] as const,
  partingCutM: 0.0,
  partingHalfM: 0.2,
  /** a whole column between two joints stands out or back by up to half of this; a block in it by half of blockOutM */
  // round 7 (after the first clay): columns and blocks step far less (flat-fronted piers and a door-like recess read as building)
  // round 11: the columns between cracks break forward and back again (0.16 -> 0.5), the blocks in them a little (0 -> 0.2):
  // breaks that cast shadows; with the level beds over them the wall does not read as piers
  // round 12: the columns step less (0.5 -> 0.2), the blocks in the beds more (0.2 -> 0.4): blocky ledges
  columnOutM: 0.7,
  // round 15: the blocks in a column step half as far (0.4 -> 0.2): a column is one tall face, not a pile of blocks
  blockOutM: 0.2,
  // round 13: each block's face is a plane turned a little by its own measure (angular buttresses, not cushions)
  blockTilt: 0.3,
  fallenShare: 0.0,
  fallenBackM: 0.8,
  /** the rough skin of the broken rock (m, at two sizes) */
  // round 7: broad and soft only (the fine skin, sampled by the surface's own rows and columns, drew as a chequer of small squares)
  skinM: [0.07, 0.0] as const,
  /** rows of the surface: fine up to a height, coarser above it */
  rowFineM: 0.15,
  rowFineToM: 12.0,
  rowCoarseM: 0.55,
  /** right of the slot the wall comes forward over this length (was 5.5: the slot read as a wide smooth hollow) */
  rightWallRampM: 0.8,
  /** how much of a mass's round shoulder is left (1 = round 3's) */
  shoulderShare: 0.3,
  /**
   * Round 7: fine level strata as shallow form. Level layers of unequal thickness run along the whole wall; each stands
   * out or back by its own small measure, with a soft notch at each parting; now and then a ledge layer stands farther.
   */
  strataM: [0.4, 1.2] as const,
  // round 13: beds of unequal thickness: thin beds in bundles between thick massive beds (before, every bed was 0.25 to 1.4 m:
  // an even stack)
  strataThinM: [0.28, 0.7] as const,
  // round 15: massive beds for the most part (1.6..3.4 m, three in ten -> 2.6..6 m, six in ten)
  strataThickM: [2.6, 6.0] as const,
  strataThickShare: 0.6,
  // round 9: crisper and deeper (stacked ledges; round 8's read as smeared)
  // round 11: strong level bedding as form (beds step 0.08 -> 0.24 m, partings notch 0.05 -> 0.16 m over 0.1 m, every
  // third bed a ledge that stands up to 0.6 m proud): each bed's top takes the sky, its underside lies in its own shade
  // round 12: stronger still (0.16 -> 0.34, notch 0.12 -> 0.22 over 0.07 m, every second bed a ledge up to 0.75 m)
  // round 15 (the lead: "stacks of thin slabs ... like piled cardboard; no tall faces"): the beds barely step (0.34 ->
  // 0.09), their partings are shallow (0.22 -> 0.06), and only every fifth bed is a ledge (was every second), standing
  // 0.45 m proud (was 0.75): tall faces with a few level breaks
  strataOutM: 0.09,
  strataNotchM: 0.06,
  strataBlendM: 0.07,
  ledgeEvery: 5,
  ledgeOutM: 0.45,
  /** a mass's own weathering (m): two broad noises, a swell, and creases (all value noise in along-the-wall and up) */
  // round 11: swell 1.1 -> 0.5, creases 0.3 -> 0.12 (upright, soft: the draped look)
  bodyNoiseM: [0.3, 0.0] as const,
  bodySwellM: 0.3,
  bodyCreaseM: 0.04,
  creaseMinM: 2.2,
  /**
   * Round 9: the main upright fissures and the large ledges as form, counted in S01 (by eye, from unmarked crops): the
   * left massif has 5 main fissures and 2 large ledges, the right massif 6 fissures and 6 ledges. Fissures: metres from
   * the gap's middle along the face, spaced as S01's are from its slot (cast through `camp.fit` onto the masses' front).
   * Ledges: metres over the sand (S01's level breaks cast the same way). Beds stand back and proud by turns: above one
   * ledge the rock steps back (a lit shelf), above the next it steps out (an overhang with its shade).
   */
  /**
   * Round 16: the large form anew. A few large masses of unequal breadth; metres from the gap's middle along the face
   * where one mass ends and the next begins at the sand (read from S01: right of the slot one broad massive front and a
   * lesser mass beyond its lit rib; left of it a narrow shaded mass at the slot, a broad one behind the tent, lesser ones
   * beyond), and how far each stands out of the wall.
   */
  wallBoundsLeftM: [0.2, 5.6, 14.0, 20.5, 28.0, 34.5] as const,
  wallDepthLeftM: [2.4, 4.6, 3.1, 4.9, 3.3] as const,
  wallBoundsRightM: [0.2, 13.2, 24.0, 34.5] as const,
  wallDepthRightM: [4.8, 2.9, 3.5] as const,
  /** an edge between two masses leans by up to this (m along the wall per m of height) and wanders by this much (m) */
  wallEdgeLean: 0.07,
  wallEdgeWanderM: 0.9,
  /** the radius of a mass's round shoulder (m) */
  wallShoulderM: [0.2, 0.5] as const,
  /** a face stands farther out toward its foot: m per m below `wallBatterToM` */
  wallBatter: [0.02, 0.06] as const,
  wallBatterToM: 20,
  wallButtressLean: [0.12, 0.3] as const,
  wallButtressHalfM: [1.3, 2.5] as const,
  wallButtressOutM: [1.0, 2.2] as const,
  wallButtressTopM: [7, 20] as const,
  wallFissureEveryM: 7,
  wallFissureHalfM: [0.25, 0.5] as const,
  wallFissureDeepM: [0.7, 1.9] as const,
  /** ledges: metres from one to the next, how far the rock steps back above one, over what rise, and how far its height differs from mass to mass */
  wallLedgeEveryM: [1.5, 3.8] as const,
  wallLedgeBackM: [0.15, 0.5] as const,
  wallLedgeRiseM: 0.1,
  wallLedgeStretchM: 2.7,
  // round 16 (the lead on the clay: "smooth with upright folds, like hanging cloth, and carry no beds"): the rock lies in
  // level beds of unequal thickness (packs of thin beds between thick ones). Each bed's face stands out or back by its
  // own measure, which changes along the wall; along its bedding plane the rock is weathered back into a recess that
  // comes and goes; here and there a block has broken out of a bed (a step with upright sides)
  wallBedThinM: [0.3, 0.6] as const,
  wallBedThickM: [0.9, 2.3] as const,
  wallBedOutM: 0.03,
  /** round 17, second pass (the lead: "continuous projecting courses through several bays"): the beds of each strip between two upright cracks lie at their own height (m, either way), and a ledge holds in this share of the strips */
  wallBedShiftM: 0.7,
  wallLedgeShare: 0.28,
  wallJointShare: 0.3,
  wallBedRecessM: 0.075,
  wallBedRecessHighM: 0.13,
  wallBedBreakM: [0.3, 0.75] as const,
  // round 17 (the lead: "the faces went too smooth ... the beds read as stacked cushions. Crisp broken beds with ledges
  // and fallen blocks, upright cracks, no soft folds"): each bed is broken along the wall by joints into blocks of unequal
  // length; a block's face is flat and upright and stands out or back by its own measure, so that beds and blocks meet in
  // sharp steps (the normals keep those edges, see creaseNormals). Upright cracks run through many beds: narrow V grooves,
  // unevenly spaced, each over a part of the height, jogging a little at the bedding planes
  wallBlockM: 4.2,
  wallBlockOutM: 0.035,
  wallBlockTurn: 0.05,
  wallBlockLean: 0.06,
  wallBedRecessShare: 0.012,
  wallBlockBreakShare: 0.12,
  wallJointM: 0.07,
  wallCrackEveryM: [2.4, 6.5] as const,
  /** the strip of rock between two cracks stands out or back by up to this, in lengths of 4 to 9 m of height (m) */
  wallStripOutM: 0.38,
  wallCrackHalfM: [0.18, 0.4] as const,
  wallCrackDeepM: [0.25, 1.5] as const,
  wallCrackLenM: [7, 22] as const,
  /** two faces whose normals differ by more than this keep a sharp edge between them (cosine of the angle) */
  wallCreaseCos: 0.84,
  wallBedWarpM: 0.3,
  wallCleftKeep: 0.8,
  wallLedgeLiftM: 1.6,
  wallSwellM: 0.14,
  wallSkinM: 0.025,
  wallHollowM: 0.06,
  wallMinM: 0.3,
  /** fallen rock lies higher in the clefts between the masses (share of `talusHeightM`) */
  wallCleftTalus: 0.9,
  mainFissuresLeftM: [2.4, 5.4, 10.4, 13.4, 15.8] as const,
  mainFissuresRightM: [5.2, 7.6, 11.1, 13.6, 16.5, 19.7] as const,
  // round 12: the main fissures are cracks (0.45..0.8 m wide and 1.4..2.6 deep -> 0.2..0.4 and 0.5..1.1)
  // round 13: clefts again (0.2..0.4 and 0.5..1.1 -> 0.3..0.55 and 1.0..2.0): they part the wall into buttresses
  mainFissureHalfM: [0.3, 0.55] as const,
  mainFissureDepthM: [1.0, 2.0] as const,
  mainLedgesLeftM: [3.8, 8.3] as const,
  // round 15: two large ledges on the right massif as on the left (six stacked it into benches)
  mainLedgesRightM: [5.5, 10.1] as const,
  // round 11: 0.4 -> 0.85 (the large ledges break the wall into stacked benches)
  // round 12: 0.85 -> 1.4
  // round 15: 1.4 -> 1.0
  mainLedgeStepM: 1.0,
  /** round 9: lower buttresses than this are not built (one stood before the middle rock as a rounded loaf) */
  towerMinTopM: 9,
} as const;

/**
 * Camp look round 3: where the drawn rock of the right cliff ends. Through `camp.test` the picture S01 shows the rock's
 * edge leaving the frame's top at 0.911 of the width, coming down a steep stepped shoulder (0.926 at 0.08 of the
 * height, 0.932 at 0.16, 0.951 at 0.20) to low rock that runs out of the frame (measured from the picture by code).
 * Cast through the layout's camera onto the masses' front, 5 m out of the face, that is this top line:
 * [metres right of the gap's middle along the face, metres over the sand]. The layout's box runs on to 33.25 m.
 */
export const CAMP_CLIFF_END = {
  // round 17 (ruled: "shape its top line so that sky shows over it where S01 shows sky, and open the gap at the right
  // where the sun breaks through"). Through `camp.fit` the frame's top meets this rock about 12 m over the sand, a metre
  // along the face is about 30 px of 1360 there and a metre of height about 21 px, and the sun stands at x 1224, y 104
  // of 1360x765 (about 7.2 m over the sand at 20.9 m). The rock fills the frame to its top as far as 19.75 m; its flank falls steeply to a notch under the
  // sun; right of the sun a lower shoulder stands, as S01 has its far mesa right of its sun.
  profile: [
    // above the frame of `camp.fit`: the shoulder steps up and back to the cliff's full height
    [15.0, 30.0],
    [15.7, 24.5],
    [17.0, 22.6],
    [17.6, 17.4],
    [18.8, 15.6],
    [19.3, 14.0],
    // inside the frame: the flank, the notch under the sun, the shoulder right of it
    [19.75, 12.4],
    [20.25, 8.6],
    [20.6, 6.7],
    [20.9, 5.2],
    [21.6, 4.4],
    [22.2, 4.8],
    [22.9, 5.5],
    [23.8, 5.8],
    [24.8, 5.4],
    [25.6, 4.4],
    [26.6, 3.0],
    [27.4, 1.5],
    [28.2, 0.0],
  ] as readonly (readonly [number, number])[],
  boxEndM: 33.25,
  drawnEndM: 28.2,
  /** the loaded cliff's own triangles are left undrawn from here on (the masses stand before all of it) */
  loadedCutFromM: 13.8,
  /** from here to the end the masses stand this far before the loaded cliff's line and no farther (their front then lies 5 m out of the face, where the top line was cast) */
  shallowFromM: [12.5, 16.0] as const,
  shallowDepthM: 1.3,
} as const;

/**
 * Camp look round 7: the far rock. Through the fitted camera of `camp.fit` S01's right massif would stand on the
 * masses' front from the slot to 26..31 m right of the gap (measured by code). The rock's drawn end stays where S01 has
 * it through the layout's own camera of `camp.test` (`CAMP_CLIFF_END`); this low massif stands on the cliff's own line
 * right of that camera's frame (its right edge crosses the face at 28.6 m): inside the layout's rock box as far as
 * 33.25 m, and beyond it where the layout is silent (the open sand's box ends at 32 m and lies before the face).
 * [metres right of the gap's middle along the face, metres over the sand]
 */
export const CAMP_FAR_ROCK = {
  profile: [
    // (its left shoulder shows in `camp.test` as a sliver at the frame's right edge, where S01 has its far mesa;
    // through `camp.fit` it fills the frame's right to the top, and the sun stands in the notch left of it)
    // round 9 (ruling): the corner right of the cliff's end is open sky with the sun in it; this rock stays low
    // (before, it rose to 16.2 m and filled `camp.fit`'s corner to the frame's top)
    [29.0, 0.0],
    [29.6, 2.6],
    [30.8, 4.2],
    [32.5, 5.0],
    [35.0, 4.6],
    [38.6, 5.2],
    [41.2, 3.2],
    [42.5, 0.0],
  ] as readonly (readonly [number, number])[],
  maxTopM: 5.6,
  /** its face lies behind the layout's face line */
  outM: -1.6,
  swellM: 1.1,
  colStepM: 0.4,
  rowStepM: 0.3,
} as const;

/** Height of the drawn rock's top over the sand, at a place along the mouth face (side -1 left of the gap, 1 right). */
export function campCliffTopAt(side: number, sAbs: number): number {
  if (side < 0) return CAMP_CLIFF_FACE.heightM;
  const P = CAMP_CLIFF_END.profile;
  if (sAbs <= P[0][0]) return P[0][1];
  for (let i = 0; i + 1 < P.length; i++) {
    if (sAbs <= P[i + 1][0]) {
      // each step falls steeply and then runs out as a ledge
      const t = (sAbs - P[i][0]) / (P[i + 1][0] - P[i][0]);
      return P[i][1] + (P[i + 1][1] - P[i][1]) * (0.75 * sstep(0, 0.4, t) + 0.25 * t);
    }
  }
  return 0;
}

interface WallButtress {
  readonly a: number;
  readonly lean: number;
  readonly halfM: number;
  readonly outM: number;
  readonly topM: number;
}
interface WallFissure {
  readonly a: number;
  readonly lean: number;
  readonly halfM: number;
  readonly deepM: number;
  readonly h0: number;
  readonly len: number;
  readonly ph: number;
}
/**
 * Round 17: rubble heaps at the cliffs' feet. Each: [side (-1 left of the gap, 1 right), metres from the gap's middle
 * along the face, the heap's radius (m), its height (m), its count of blocks]. The first is the block pile at the slot's
 * left edge; the last lies at the right cliff's right foot, where S01 has its heap of large boulders.
 */
export const CAMP_RUBBLE_HEAPS = {
  heaps: [
    // second pass (the lead: "restore the irregular heavy rubble at their feet"): more heaps of unequal size, heavier blocks
    [-1, 2.9, 2.8, 2.5, 26],
    [-1, 6.6, 1.4, 0.8, 8],
    [-1, 9.4, 2.3, 1.4, 16],
    [-1, 15.0, 3.0, 2.0, 22],
    [-1, 19.4, 1.3, 0.7, 7],
    [-1, 22.5, 2.4, 1.5, 16],
    [1, 3.4, 1.6, 1.0, 9],
    [1, 6.9, 2.6, 1.9, 20],
    [1, 11.0, 1.5, 0.8, 8],
    [1, 14.2, 2.8, 1.8, 20],
    [1, 20.6, 3.3, 2.4, 28],
    [1, 25.2, 1.9, 1.1, 11],
  ] as readonly (readonly [number, number, number, number, number])[],
  /** a block's size (m): its longest half measure before the squash */
  sizeM: [0.6, 2.9] as const,
  /** the heaps' middle line, metres out of the layout's face (the masses' feet stand 6..8.6 m out) */
  outM: 8.9,
  loose: 0.35,
} as const;

interface WallCrack {
  readonly a: number;
  readonly lean: number;
  readonly halfM: number;
  readonly deepM: number;
  readonly h0: number;
  readonly len: number;
  readonly id: number;
}
interface WallMass {
  readonly slant: number;
  readonly batter: number;
  readonly eL: number;
  readonly eR: number;
  readonly tone: number;
  readonly dip: number;
  readonly buts: readonly WallButtress[];
  readonly fis: readonly WallFissure[];
}
interface Bench {
  readonly h: number;
  readonly back: number;
  readonly lip: number;
  readonly u0: number;
  readonly u1: number;
  /** the bench's line rises or falls along the mass (m per m) */
  readonly tilt: number;
}
interface Fissure {
  readonly u: number;
  readonly w: number;
  readonly d: number;
  readonly h0: number;
  readonly h1: number;
  readonly ph: number;
}
interface Buttress {
  readonly a: number;
  readonly w: number;
  readonly p: number;
  readonly top: number;
  readonly id: number;
  /** how round its shoulders are (share of its width) */
  readonly round: number;
  readonly lean: number;
  readonly slant: number;
  readonly tone: number;
  readonly benches: readonly Bench[];
  readonly fissures: readonly Fissure[];
  /** a hollow worn into the foot, under an overhang: [from, to (m over the sand), depth, u0, u1] */
  readonly alcove: readonly [number, number, number, number, number] | null;
  readonly cw: number;
  readonly ch: number;
}

/**
 * Eroded masses standing out of the cliffs' mouth face: buttresses of unequal width and depth with wandering edges,
 * split by deep upright fissures; benches at unequal heights, each broken along its length, with the rock above
 * hanging over the rock below; hollows worn into the feet; aprons of fallen rock and loose blocks on the sand. The
 * wall left of the gap comes forward at once and overlaps the wall right of it, which draws back into the slot. The
 * right cliff's rock ends at `CAMP_CLIFF_END`. The colour attribute holds how open a point is (1 on a front, low in a
 * fissure) and the mass's own shade; the rock material reads both.
 */
export function buildCampCliffMasses(seed: number): THREE.BufferGeometry {
  const F = CAMP_CLIFF_FACE;
  const C = CAMP_CLIFF_FORM;
  const floorY = CAMP_BOUNDS.floorLevel;
  const soup = new TriSoup();
  cliffToeLines.delete(seed);
  let n = 0;
  const rnd = () => h2(n++, 3, seed + 907);
  const range = (a: number, b: number) => a + (b - a) * rnd();
  const sEnd = F.lengthEachSideM + F.halfGapM;

  // round 13: the level beds' edges (metres over the sand), thin beds in bundles between thick ones
  const bedEdges: number[] = [-6];
  {
    let k = 0;
    while (bedEdges[bedEdges.length - 1] < F.heightM + 8) {
      const thick = h2(k, 41, seed + 141) < C.strataThickShare;
      const r = thick ? C.strataThickM : C.strataThinM;
      bedEdges.push(bedEdges[bedEdges.length - 1] + r[0] + (r[1] - r[0]) * h2(k, 42, seed + 142));
      k++;
    }
  }
  // Round 6: joints, uneven beds and blocks (see CAMP_CLIFF_FORM). Returns [out of the wall (m), the block's shade, how deep in a joint (0..1)].
  const breakup = (sAbs: number, hy: number, salt: number): [number, number, number, number] => {
    const jx = sAbs / C.jointEveryM + 1.15 * vnoise(sAbs * 0.21, 4.7, seed + 111 + salt) + 0.34 * (vnoise(hy * 0.19, sAbs * 0.05, seed + 112 + salt) - 0.5);
    const ci = Math.floor(jx);
    const fx = jx - ci;
    const bt = C.bedThickM[0] + (C.bedThickM[1] - C.bedThickM[0]) * Math.pow(h2(ci, 3, seed + 113 + salt), 1.3);
    // the column's beds dip a little and start at its own height
    const fy = (hy + 7 * h2(ci, 4, seed + 114 + salt) + 2.4 * (fx - 0.5) * (h2(ci, 5, seed + 114 + salt) - 0.5)) / bt + 40;
    const edge = (k: number): number => k + 0.42 * (h2(ci * 57 + k, 6, seed + 115 + salt) - 0.5);
    let bi = Math.floor(fy);
    if (fy < edge(bi)) bi--;
    else if (fy >= edge(bi + 1)) bi++;
    const lo = edge(bi);
    const hi = edge(bi + 1);
    const fyf = (fy - lo) / (hi - lo);
    const thick = (hi - lo) * bt;
    const hb = (k: number): number => h2(ci * 131 + bi * 17, k, seed + 116 + salt);
    // round 8: a column runs into its neighbour over the joint's width (before, it began with a step between two
    // columns of the surface: every joint drew as one hard upright line)
    const colOut = (k: number): number => C.columnOutM * (h2(k, 9, seed + 113 + salt) - 0.5);
    const je = Math.min(0.5, (1.4 * C.jointHalfWidthM) / C.jointEveryM);
    let cv = colOut(ci);
    if (fx < je) cv += (0.5 * (colOut(ci - 1) + cv) - cv) * (1 - sstep(0, je, fx));
    else if (fx > 1 - je) cv += (0.5 * (colOut(ci + 1) + cv) - cv) * (1 - sstep(0, je, 1 - fx));
    let out = cv + C.blockOutM * (hb(1) - 0.5) + C.blockTilt * ((hb(2) - 0.5) * (fx - 0.5) * C.jointEveryM + 0.5 * (hb(3) - 0.5) * (fyf - 0.5) * thick);
    const fallen = hb(4) < C.fallenShare;
    if (fallen) out -= C.fallenBackM * (0.5 + hb(5));
    const dj = Math.min(fx, 1 - fx) * C.jointEveryM;
    const db = Math.min(fyf, 1 - fyf) * thick;
    // round 14 (the blocks read regular): cracks of unequal kind. Three in ten are hairlines, two in ten open clefts twice as
    // wide and deep, so that the wall parts into buttresses of unequal width
    const jn = ci + (fx > 0.5 ? 1 : 0);
    const jKind = h2(jn, 11, seed + 151 + salt);
    const jWide = jKind > 0.8 ? 2.3 : 1;
    const jDeep = jKind < 0.3 ? 0.2 : jKind > 0.8 ? 2.4 : 1;
    const inJoint = 1 - sstep(0, C.jointHalfWidthM * jWide, dj);
    // round 7: a joint opens and closes as it rises (no joint runs the wall's whole height at one depth)
    const jOpen = sstep(0.18, 0.42, vnoise(hy * 0.16 + jn * 3.7, jn * 1.3, seed + 137 + salt));
    const inJointNow = inJoint * jOpen;
    out -= C.jointCutM * jDeep * (0.35 + 0.65 * h2(jn, 7, seed + 117 + salt)) * inJointNow;
    const inParting = 1 - sstep(0, C.partingHalfM, db);
    out -= C.partingCutM * (0.4 + 0.6 * h2(ci * 57 + bi + (fyf > 0.5 ? 1 : 0), 8, seed + 117 + salt)) * inParting;
    // round 7: the level strata (the same layers on both massifs: salt is not used)
    {
      const yy = hy + 0.7 * (vnoise(sAbs * 0.07, 2.2, seed + 131) - 0.5);
      const massive = h2(ci, 31, seed + 152 + salt) < 0.42;
      const thinShare = massive ? 0.25 : 1;
      let li = 0;
      while (li + 2 < bedEdges.length && yy >= bedEdges[li + 1]) li++;
      const l0 = bedEdges[li];
      const l1 = bedEdges[li + 1];
      const f = Math.min(1, Math.max(0, (yy - l0) / (l1 - l0)));
      const dEdge = Math.min(f, 1 - f) * (l1 - l0);
      // round 8: a layer stands out or back by its own measure and runs into its neighbours over `strataBlendM`
      // round 13: by its own measure in each column between two cracks (a bed is broken at every crack into blocks; before,
      // its measure changed smoothly along the wall and the beds ran unbroken); a thick bed stands proud as a cliff band
      // round 14: unequal columns. About four in ten are massive: their thin beds barely step (a plain buttress face with
      // fine partings) and the column stands proud; in the others the beds step as before. A thick bed stands proud or back
      // by its own measure in each column (before, it ran the whole wall as one proud band)
      const layer = (k: number): number =>
        bedEdges[k + 1] - bedEdges[k] > C.strataThinM[1]
          ? 0.16 + 0.8 * (h2(ci * 71 + k, 24, seed + 135) - 0.5)
          : thinShare * C.strataOutM * (h2(k, 23, seed + 134) - 0.5) * 2 * (0.45 + 0.8 * h2(ci * 71 + k, 24, seed + 135)) +
            (h2(k, 22, seed + 133) < 1 / C.ledgeEvery ? thinShare * C.ledgeOutM * Math.max(0, 2.2 * vnoise(sAbs * 0.2, k * 1.3, seed + 136) - 0.6) * (0.5 + 0.9 * h2(ci * 37 + k, 25, seed + 136)) : 0);
      const e = Math.min(0.5, C.strataBlendM / (l1 - l0));
      // round 15: a massive column stands 0.2 m proud (was 0.45: lit and shaded columns drew by turns, orange and grey)
      let lv = layer(li) + (massive ? 0.2 : 0);
      if (f < e && li > 0) lv += (0.5 * (layer(li - 1) + lv) - lv) * (1 - sstep(0, e, f));
      else if (f > 1 - e) lv += (0.5 * (layer(li + 1) + lv) - lv) * (1 - sstep(0, e, 1 - f));
      out += lv;
      // round 13: a thin bed's partings notch less (every thin bed drew as a ring round its column)
      out -= C.strataNotchM * (l1 - l0 > C.strataThinM[1] ? 1 : massive ? 0.3 : 0.5) * (1 - sstep(0, C.strataBlendM, dEdge));
    }
    out += C.skinM[0] * (vnoise(sAbs * 0.55 + 3.1, hy * 0.4, seed + 118 + salt) - 0.5) * 2 + C.skinM[1] * (vnoise(sAbs * 5.3, hy * 4.7, seed + 119 + salt) - 0.5) * 2;
    // joints, partings and the pockets of fallen blocks lie in shade
    return [out, hb(6), Math.max(inJointNow, 0.75 * inParting * (C.partingCutM > 0 ? 1 : 0), fallen ? 0.45 : 0), ci];
  };

  // Round 5: the wall breaks into flat faces. Each point takes the nearest of a field of scattered seeds; a seed's
  // face is a plane with its own tilt and its own step out of the wall, so that neighbours meet in sharp edges.
  const facet = (sAbs: number, hy: number, salt: number): number => {
    const fx = sAbs / C.facetM[0];
    const fy = hy / C.facetM[1];
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    let bestD = Infinity;
    let secD = Infinity;
    let out = 0;
    let sec = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const cx = ix + dx;
        const cy = iy + dy;
        const px = cx + h2(cx, cy, seed + 91 + salt);
        const py = cy + h2(cx, cy, seed + 92 + salt);
        const d = (fx - px) * (fx - px) + (fy - py) * (fy - py);
        if (d >= secD) continue;
        const o =
          C.facetStepM * (h2(cx, cy, seed + 93 + salt) - 0.5) +
          C.facetTiltAlong * (h2(cx, cy, seed + 94 + salt) - 0.5) * (fx - px) * C.facetM[0] +
          C.facetTiltUp * (h2(cx, cy, seed + 95 + salt) - 0.5) * (fy - py) * C.facetM[1];
        if (d < bestD) {
          secD = bestD;
          sec = out;
          bestD = d;
          out = o;
        } else {
          secD = d;
          sec = o;
        }
      }
    }
    // round 16: two faces run into each other over a rounded edge (a hard step between them, sampled by the surface's own
    // rows and columns, drew as a row of teeth)
    if (secD < Infinity) out += (0.5 * (out + sec) - out) * (1 - sstep(0, C.facetEdge, Math.sqrt(secD) - Math.sqrt(bestD)));
    return out;
  };

  // round 9: the scree's triangles are held back and written after the standing rock and the fallen blocks, so that the
  // sky capture can leave the small stones out (see `campCaptureVertexCount`)
  const late: { t: number[][]; tone: number }[] = [];
  // the faces look out of the cliff, toward the camp
  soup.flip = true;
  for (const side of [-1, 1] as const) {
    // Round 16 (the lead: "rows of upright blocks, like organ pipes, with flat stepped tops and level dark undercuts ...
    // Build the large form anew in clay: no repeating column, no level ring round a mass"). The wall is a few large
    // masses of unequal breadth (CAMP_CLIFF_FORM.wallBounds*: read from S01, from the slot outward). Their edges lean and
    // wander as they rise, so a mass grows broader or narrower with height and the clefts between them slant; each has
    // round shoulders of its own radius, a face that is turned a little and battered, one or two buttresses that lean
    // against it (broad and proud at the foot, running out upward along a slanting line), narrow fissures over a part
    // of its height, and ledges: the rock steps back above a ledge, but each ledge holds only over stretches of the
    // wall, at its own height and dip in each mass, with a soft rise. No column, bed, block or joint lattice.
    const bounds = side < 0 ? C.wallBoundsLeftM : C.wallBoundsRightM;
    const depths = side < 0 ? C.wallDepthLeftM : C.wallDepthRightM;
    const walls: WallMass[] = [];
    for (let k = 0; k + 1 < bounds.length; k++) {
      const w = bounds[k + 1] - bounds[k];
      const buts: WallButtress[] = [];
      const nbt = w > 7 ? 1 + (rnd() < 0.55 ? 1 : 0) : rnd() < 0.5 ? 1 : 0;
      for (let b = 0; b < nbt; b++) {
        buts.push({
          a: bounds[k] + w * (nbt > 1 ? (b === 0 ? range(0.14, 0.4) : range(0.6, 0.86)) : range(0.25, 0.75)),
          lean: (rnd() < 0.5 ? -1 : 1) * range(C.wallButtressLean[0], C.wallButtressLean[1]),
          halfM: range(C.wallButtressHalfM[0], C.wallButtressHalfM[1]),
          outM: range(C.wallButtressOutM[0], C.wallButtressOutM[1]),
          topM: range(C.wallButtressTopM[0], C.wallButtressTopM[1]),
        });
      }
      const fis: WallFissure[] = [];
      const nf = Math.max(1, Math.round(w / C.wallFissureEveryM + range(-0.6, 0.6)));
      for (let f = 0; f < nf; f++) {
        const h0 = rnd() < 0.4 ? -1 : range(1, 9);
        fis.push({ a: bounds[k] + (w * (f + range(0.2, 0.8))) / nf, lean: range(-0.06, 0.06), halfM: range(C.wallFissureHalfM[0], C.wallFissureHalfM[1]), deepM: range(C.wallFissureDeepM[0], C.wallFissureDeepM[1]), h0, len: range(6, 22), ph: range(0, 6.28) });
      }
      walls.push({ slant: range(-0.32, 0.32), batter: range(C.wallBatter[0], C.wallBatter[1]), eL: range(C.wallShoulderM[0], C.wallShoulderM[1]), eR: range(C.wallShoulderM[0], C.wallShoulderM[1]), tone: rnd(), dip: range(-0.09, 0.09), buts, fis });
    }
    const edgeLean = bounds.map((_, k) => (k === 0 ? 0.02 : (h2(k, side + 3, seed + 301) - 0.5) * 2 * C.wallEdgeLean));
    const edgeAt = (k: number, hy: number): number => bounds[k] + edgeLean[k] * hy + (k === 0 ? 0.3 : 1) * C.wallEdgeWanderM * 2 * (fbm(hy * 0.13 + k * 3.1, side * 2.3, seed + 302) - 0.5);
    const ledges: number[] = [];
    for (let y = range(2.6, 4.4); y < F.heightM; y += range(C.wallLedgeEveryM[0], C.wallLedgeEveryM[1])) ledges.push(y);
    // the beds' planes, from the sand up: packs of two to five thin beds between thick ones
    const beds: number[] = [0.3];
    while (beds[beds.length - 1] < F.heightM + 3) {
      const thick = range(C.wallBedThickM[0], C.wallBedThickM[1]);
      beds.push(beds[beds.length - 1] + thick);
      const thin = 1 + Math.floor(rnd() * 4);
      for (let n = 0; n < thin; n++) beds.push(beds[beds.length - 1] + range(C.wallBedThinM[0], C.wallBedThinM[1]));
    }
    // round 17: upright cracks through many beds, unevenly spaced along the whole wall
    const cracks: WallCrack[] = [];
    for (let a = (side < 0 ? C.gapWallLeftM : C.gapWallRightM) + range(1.2, 3); a < sEnd; a += range(C.wallCrackEveryM[0], C.wallCrackEveryM[1])) {
      // (second pass) upright: a leaning strip's edge crossed the lattice's columns in a stair of small jogs
      cracks.push({ a, lean: 0 * range(-0.035, 0.035), halfM: range(C.wallCrackHalfM[0], C.wallCrackHalfM[1]), deepM: C.wallCrackDeepM[0] + (C.wallCrackDeepM[1] - C.wallCrackDeepM[0]) * Math.pow(rnd(), 2.5), h0: rnd() < 0.35 ? -1 : range(0.5, 12), len: range(C.wallCrackLenM[0], C.wallCrackLenM[1]), id: cracks.length });
    }
    const shape = (sAbs: number, hy: number): { p: number; open: number; tone: number } => {
      let k = 0;
      while (k + 2 < bounds.length && sAbs >= edgeAt(k + 1, hy)) k++;
      const t = walls[k];
      const e0 = edgeAt(k, hy);
      const e1 = edgeAt(k + 1, hy);
      const dl = sAbs - e0;
      const dr = e1 - sAbs;
      const w = Math.max(0.5, e1 - e0);
      const u = Math.min(1, Math.max(0, dl / w));
      // round shoulders: the face falls away to the cleft over the shoulder's radius
      const q = Math.sqrt(sstep(0, t.eL, dl) * sstep(0, t.eR, dr));
      let body = depths[k] * (1 + t.slant * (u - 0.5)) + t.batter * Math.max(0, C.wallBatterToM - hy);
      // (second pass) the strip between two upright cracks: ledges and beds break at the cracks
      let strip = 0;
      while (strip < cracks.length && cracks[strip].a + cracks[strip].lean * hy < sAbs) strip++;
      // ledges: broken along the wall, at their own height and dip in each mass
      for (let j = 0; j < ledges.length; j++) {
        // round 17: a ledge is level over a stretch of the wall and holds or fails stretch by stretch (slanting and
        // wandering it crossed the lattice's rows in a stair of small jogs)
        const mask = h2(strip * 13 + j, j * 7 + side, seed + 305) < C.wallLedgeShare ? 1 : 0;
        if (mask <= 0) continue;
        const H = ledges[j] + C.wallLedgeLiftM * 2 * (h2(strip * 17 + j, side + 5, seed + 303) - 0.5);
        const back = C.wallLedgeBackM[0] + (C.wallLedgeBackM[1] - C.wallLedgeBackM[0]) * h2(strip * 23 + j, side + 6, seed + 306);
        // a ledge's own rise: short and crisp
        body -= back * sstep(0, 0.12, mask) * sstep(H, H + C.wallLedgeRiseM, hy);
      }
      // beds (see wallBed*): the planes dip with their mass and warp a little along the wall
      let bedShade = 0;
      let bedJ = 0;
      const bodyPlain = body;
      {
        // round 17: the bedding planes lie level (dipping and warped they crossed the lattice's rows in a stair of small jogs)
        const yw = hy + C.wallBedShiftM * 2 * (h2(strip, side + 31, seed + 340) - 0.5);
        if (yw > beds[0]) {
          let j = 0;
          while (j + 2 < beds.length && yw >= beds[j + 1]) j++;
          bedJ = j;
          // round 17: the bed's joints (each bed has its own, so no column runs up the wall) and the block between two of them
          const g = sAbs / C.wallBlockM + 17.3 * h2(j, side + 11, seed + 326);
          const gi = Math.floor(g);
          const jointAt = (c: number): number => c + 0.15 + 0.7 * h2(c, j * 3 + side, seed + 327);
          const blk = g >= jointAt(gi) ? gi : gi - 1;
          const dj = C.wallBlockM * Math.min(Math.abs(g - jointAt(gi - 1)), Math.abs(g - jointAt(gi)), Math.abs(g - jointAt(gi + 1)));
          // the bed's own measure and the block's: flat upright faces that meet in sharp steps
          body += C.wallBedOutM * 2 * (h2(j * 7 + strip * 3, side + 9, seed + 322) - 0.5) + C.wallBlockOutM * 2 * (h2(j * 131 + blk, side + 9, seed + 328) - 0.5);
          // each block's face is turned and leans a little by its own measure (no two faces take the light alike)
          body +=
            C.wallBlockTurn * 2 * (h2(j * 131 + blk, side + 16, seed + 333) - 0.5) * (g - blk - 1) * C.wallBlockM +
            C.wallBlockLean * 2 * (h2(j * 131 + blk, side + 17, seed + 334) - 0.5) * (yw - 0.5 * (beds[j] + beds[j + 1]));
          // a block fallen out of its bed: a step back with upright sides
          // (out of a thick bed: a niche; out of a thin one seldom and shallow: deep, each drew as a long black slot)
          const thickBed = beds[j + 1] - beds[j] > C.wallBedThinM[1];
          if (h2(j * 57 + blk, side + 12, seed + 323) < (thickBed ? C.wallBlockBreakShare : 0.3 * C.wallBlockBreakShare))
            body -= (thickBed ? 1 : 0.3) * (C.wallBedBreakM[0] + (C.wallBedBreakM[1] - C.wallBedBreakM[0]) * h2(j, blk, seed + 324));
          // the joint itself: a narrow dark groove where it gapes
          const gape = h2(j * 13 + (g >= jointAt(gi) ? gi : gi - 1), side + 14, seed + 329) < C.wallJointShare ? 1 : 0;
          body -= C.wallJointM * gape * (1 - sstep(0, 0.16, dj));
          // the bedding plane: the top of the bed is weathered back into a narrow recess, in stretches
          const up = beds[j + 1] - yw;
          const fine = hy < C.rowFineToM;
          const rec = (up < (fine ? 0.14 : 0.5) ? 1 : 0) * (h2(j * 29 + blk, side + 15, seed + 325) < C.wallBedRecessShare ? 1 : 0);
          body -= (fine ? C.wallBedRecessM : C.wallBedRecessHighM) * rec;
          bedShade = Math.max(rec, 0.7 * gape * (1 - sstep(0, 0.16, dj)));
        }
      }
      // buttresses that lean against the face
      for (const b of t.buts) {
        if (hy >= b.topM) continue;
        const f = 1 - Math.max(0, hy) / b.topM;
        const half = b.halfM * (0.45 + 0.55 * f);
        const dd = Math.abs(sAbs - (b.a + b.lean * hy));
        if (dd >= half) continue;
        // two flat flanks that meet in an arris (its tip rounded over 0.15 m)
        body += b.outM * sstep(0, 0.85, f) * Math.max(0, 1 - Math.sqrt(dd * dd + 0.0225) / half);
      }
      // narrow fissures that wander, each over a part of the height
      let fis = 0;
      for (const f of t.fis) {
        const sf = f.a + f.lean * hy + 0.12 * Math.sin(hy * 0.3 + f.ph) + 0.3 * (vnoise(hy * 0.28, f.ph, seed + 307) - 0.5);
        const dd = Math.abs(sAbs - sf);
        if (dd >= f.halfM) continue;
        fis = Math.max(fis, f.deepM * (1 - dd / f.halfM) * sstep(f.h0, f.h0 + 1.5, hy) * (1 - sstep(f.h0 + f.len - 3, f.h0 + f.len, hy)));
      }
      // round 17: upright cracks (V grooves); each jogs by its own measure at every bedding plane. The strip between two
      // cracks stands out or back by its own measure, which changes slowly with height (no pipe runs up the wall)
      {
        let id = 0;
        while (id < cracks.length && cracks[id].a + cracks[id].lean * hy < sAbs) id++;
        // (each strip in lengths of 4 to 9 m of height, stepping at its own heights: flat faces, no slow slope)
        const len = 4 + 5 * h2(id, side + 21, seed + 336);
        // (second pass) each strip has its own measure, and every length of it stands back from the one below (a length
        // that stood out over the one below hung a black soffit across the strip)
        const nLen = Math.max(0, Math.floor((hy + 9 * h2(id, side + 22, seed + 337)) / len));
        let back = 0;
        for (let n = 1; n <= nLen; n++) back += 0.26 * h2(id * 7 + n, side + 23, seed + 338);
        body += C.wallStripOutM * 2 * (h2(id, 40 * side, seed + 335) - 0.5) + 0.35 - back;
      }
      for (const c of cracks) {
        if (hy < c.h0 || hy > c.h0 + c.len) continue;
        const sc = c.a + c.lean * hy + 0.22 * (h2(bedJ, c.id, seed + 331) - 0.5) + 0.25 * (vnoise(hy * 0.2, c.id * 1.7, seed + 332) - 0.5);
        const dd = Math.abs(sAbs - sc);
        if (dd >= c.halfM) continue;
        fis = Math.max(fis, c.deepM * (1 - dd / c.halfM) * sstep(c.h0, c.h0 + 0.8, hy) * (1 - sstep(c.h0 + c.len - 1.2, c.h0 + c.len, hy)));
      }
      body -= fis;
      // wind and weather: broad swells, a soft skin, a few shallow hollows
      body += C.wallSwellM * 2 * (fbm(sAbs * 0.2 + side * 13, hy * 0.15, seed + 308) - 0.5) + C.wallSkinM * 2 * (vnoise(sAbs * 0.62 + 3.1, hy * 0.48, seed + 309) - 0.5);
      body -= C.wallHollowM * Math.pow(Math.max(0, (vnoise(sAbs * 0.31 + 9.7, hy * 0.42, seed + 310) - 0.64) / 0.36), 1.5);
      // broken flat faces of unequal size, each turned a little and set out or back by its own measure
      body += facet(sAbs, hy, side > 0 ? 7 : 0);
      // (round 16, the lead: "towers ... S01's is one broad wall") between two masses the wall keeps a share of its depth:
      // the clefts are folds in one wall, not gaps between towers (the slot's own edge and the wall's ends fall to nothing)
      // (round 17: all the face's relief but the ledges; toward the right cliff's end the rock keeps it, see below)
      const bedOff = body - bodyPlain;
      const keep = (k === 0 && dl < dr) || (k === bounds.length - 2 && dr < dl) ? 0 : C.wallCleftKeep;
      const rock = Math.max(C.wallMinM, body) * (keep + (1 - keep) * q);
      // the wall left of the gap comes forward at once; the wall right of it draws back into the slot behind it
      // (round 6: the two massifs stand close at the slot; their edges are broken, block by block)
      // round 16: the slot's edge wanders smoothly as it rises (each 1.9 m of height took its own step back: a stack of
      // slabs with level undercuts)
      const edgeBack = 0.25 * vnoise(hy * 0.45, side * 3.7, seed + 121) + 0.9 * Math.pow(vnoise(hy / 3.1, side + 5.5, seed + 123), 2.2);
      // round 17: the right wall draws back into the slot in a few upright slabs, one behind the other (it was one smooth
      // ramp: a plain face the whole height of the slot); where one slab ends and the next begins differs with height
      const ramp = sstep(C.gapWallRightM + 0.6 * edgeBack, C.gapWallRightM + 0.6 * edgeBack + C.rightWallRampM, sAbs);
      const rx = Math.min(3.999, ramp * 4 + (ramp > 0.02 && ramp < 0.98 ? 0.5 * (h2(Math.floor(hy / 4.3), 31, seed + 341) - 0.5) : 0));
      const rf = rx - Math.floor(rx);
      const clear = side < 0 ? sstep(C.gapWallLeftM + edgeBack, C.gapWallLeftM + edgeBack + 0.55, sAbs) : ramp >= 1 ? 1 : Math.max(0, (Math.floor(rx) + 0.3 * rf + 0.7 * sstep(0.7, 0.86, rf)) / 4);
      const broken = sstep((side < 0 ? C.gapWallLeftM : C.gapWallRightM) + 0.6 * edgeBack, (side < 0 ? C.gapWallLeftM : C.gapWallRightM) + 0.6 * edgeBack + 0.25, sAbs);
      // aprons of fallen rock, heaped highest under the clefts between the masses
      const apron = C.talusHeightM * (0.12 + 1.5 * Math.pow(fbm(sAbs * 0.19 + side * 5, 1.7, seed + 51), 1.6) + C.wallCleftTalus * (1 - q)) * (0.5 + 0.5 * clear);
      const lumps = 0.55 * (vnoise(sAbs * 0.9, hy * 1.3, seed + 59) - 0.5) + 0.3 * (vnoise(sAbs * 2.1, hy * 2.6, seed + 61) - 0.5);
      const talus = (apron - hy) * 1.25 + (hy < apron ? lumps : 0);
      const front = Math.max(rock, talus);
      let p = C.slotEdgeM + (C.standOutM - C.slotEdgeM) * clear + front * broken;
      // how open a point is: a cleft's floor and a fissure lie in shade
      const open = 0.22 + 0.78 * Math.min(1, talus > rock ? 0.9 : Math.min(1, q * 1.25) * (1 - 0.8 * sstep(0.1, 0.7, fis)) * (1 - 0.3 * bedShade));
      const tone = Math.min(1, Math.max(0, 0.25 + 0.5 * t.tone));
      // toward the right cliff's drawn end
      if (side > 0 && sAbs > CAMP_CLIFF_END.shallowFromM[0]) {
        // toward its end the rock stands less deep, so that its edge lies where the picture has it
        const sh = sstep(CAMP_CLIFF_END.shallowFromM[0], CAMP_CLIFF_END.shallowFromM[1], sAbs);
        const frontEnd = front + (Math.min(front, CAMP_CLIFF_END.shallowDepthM + 0.35 * (front - rock) + (talus > rock ? 0 : bedOff)) - front) * sh;
        p = C.slotEdgeM + (C.standOutM - C.slotEdgeM) * clear + frontEnd * broken;
      }
      return { p, open, tone };
    };
    const cols: number[] = [];
    for (let v = side < 0 ? C.gapWallLeftM : C.gapWallRightM; v <= sEnd + 0.001; v += C.colStepM) cols.push(v);
    // rows: fine where the camp looks at the rock, coarser high up
    const rows: number[] = [];
    for (let y = -0.4; y < F.heightM; y += y < C.rowFineToM ? C.rowFineM : C.rowCoarseM) rows.push(y);
    rows.push(F.heightM);
    const tops = cols.map((v) => campCliffTopAt(side, v));
    const pts: number[][][] = [];
    const opn: number[][] = [];
    const tns: number[][] = [];
    for (let i = 0; i < cols.length; i++) {
      pts.push([]);
      opn.push([]);
      tns.push([]);
      // the right cliff's drawn rock ends at its top line: there the surface turns into a top that runs back into the cliff
      const ends = side > 0 && cols[i] > CAMP_CLIFF_END.shallowFromM[0];
      const top = ends ? tops[i] + 0.45 * (vnoise(cols[i] * 1.3, 7, seed + 65) - 0.5) * Math.min(1, tops[i]) : Infinity;
      for (let j = 0; j < rows.length; j++) {
        const hy = Math.min(rows[j], top);
        const r = shape(cols[i], hy);
        const sx = side * cols[i];
        // round 16: the rock's crown is rounded (it draws back over its last 1.4 m), and the first row over the top line
        // stands on that line itself (before, the front edge ended at the last row under it: a stair of level treads)
        if (ends) r.p -= 0.8 * sstep(top - 1.4, top, hy) ** 2;
        if (rows[j] > top && j > 0 && rows[j - 1] > top) {
          r.p = Math.max(-C.endFoldBackM, r.p - 0.25 - (rows[j] - top) * 1.6);
          r.open = Math.max(r.open, 0.85);
        }
        pts[i].push([F.gap[0] + F.along[0] * sx + F.out[0] * r.p, floorY + hy, F.gap[1] + F.along[1] * sx + F.out[1] * r.p]);
        opn[i].push(Math.min(1, r.open));
        tns[i].push(r.tone);
      }
    }
    // round 17: the foot's line, for the sand banked against it
    {
      const toes = cliffToeLines.get(seed) ?? [];
      cliffToeLines.set(seed, toes);
      for (let i = 0; i < cols.length; i += 2) {
        if (side > 0 && tops[i] < 0.8) continue;
        if (cols[i] < (side < 0 ? C.gapWallLeftM : C.gapWallRightM) + 0.9) continue;
        const p = shape(cols[i], 0.05).p;
        const sx = side * cols[i];
        toes.push({ side, x: F.gap[0] + F.along[0] * sx + F.out[0] * p, z: F.gap[1] + F.along[1] * sx + F.out[1] * p, ox: F.out[0], oz: F.out[1], s: cols[i] });
      }
    }
    // round 8: smooth normals over the lattice (see latticeNormals)
    const nrm = latticeNormals(pts, side > 0 ? 1 : -1);
    // round 17: the edges stay sharp (see creaseNormals)
    const crease = creaseNormals(pts, side > 0 ? 1 : -1, C.wallCreaseCos, nrm);
    for (let i = 0; i + 1 < cols.length; i++) {
      const topHere = Math.max(tops[i], tops[i + 1]);
      if (topHere <= 0.01) continue;
      for (let j = 0; j + 1 < rows.length; j++) {
        // nothing is drawn above the rock's top line
        if (rows[j] > topHere + 4.2) break;
        const A = [i, j] as const;
        const B = [i + 1, j] as const;
        const Cc = [i + 1, j + 1] as const;
        const D = [i, j + 1] as const;
        // each quad is split along its shorter diagonal, so a steep fissure wall keeps a clean edge
        const dist2 = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
        const shortAC = dist2(pts[i][j], pts[i + 1][j + 1]) <= dist2(pts[i + 1][j], pts[i][j + 1]);
        const turnSplit = side > 0 ? shortAC : !shortAC;
        soup.tone = tns[i][j];
        const order = side > 0 ? (turnSplit ? [A, D, Cc, B] : [B, A, D, Cc]) : turnSplit ? [B, Cc, D, A] : [A, B, Cc, D];
        const o = order.map(([x, y]) => pts[x][y]);
        const c = order.map(([x, y]) => opn[x][y]);
        soup.quadN(o, order.map(([x, y]) => crease(i, j, x, y)), c);
      }
    }
    // Round 5: scree. Loose stones lie heaped at the walls' feet, on the aprons' slopes and out on the sand before them.
    soup.flip = false;
    soup.loose = 0.55;
    {
      const ico = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(); // round 17: broken stones of 20 flat faces (the rounded ones of 80 gave their triangles to the wall's finer columns and the rubble heaps)
      const ip = ico.getAttribute('position');
      const m4 = new THREE.Matrix4();
      const w = new THREE.Vector3();
      const far = side > 0 ? CAMP_CLIFF_END.drawnEndM - 2.0 : 22;
      for (let i = 0; i < C.screeStones / 2; i++) {
        const sAbs = (side < 0 ? C.gapWallLeftM : C.gapWallRightM) + 0.6 + (far - 2.2) * rnd();
        const d = C.screeOutM[0] + (C.screeOutM[1] - C.screeOutM[0]) * Math.pow(rnd(), 1.5);
        const toe = shape(sAbs, 0.05).p;
        const size = 0.14 + 0.95 * Math.pow(rnd(), 2.4) * (d < 1.2 ? 1 : 0.6);
        const sx = side * sAbs;
        const up = Math.max(0, -d) / 1.25;
        soup.tone = rnd();
        m4.compose(
          new THREE.Vector3(F.gap[0] + F.along[0] * sx + F.out[0] * (toe + d), floorY + up + size * range(0.1, 0.35), F.gap[1] + F.along[1] * sx + F.out[1] * (toe + d)),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(range(-1, 1), range(0, Math.PI), range(-1, 1))),
          new THREE.Vector3(size * range(0.8, 1.4), size * range(0.4, 0.75), size * range(0.7, 1.2)),
        );
        const tri: number[][] = [];
        for (let k = 0; k < ip.count; k++) {
          w.fromBufferAttribute(ip, k);
          // each corner is pushed in or out by its own measure (the same for every face that shares it)
          const key = Math.round(w.x * 7) * 31 + Math.round(w.y * 7) * 17 + Math.round(w.z * 7);
          w.multiplyScalar(0.86 + 0.24 * h2(key, i, seed + 97)).applyMatrix4(m4);
          tri.push([w.x, w.y, w.z]);
          if (tri.length === 3) {
            late.push({ t: [tri[0], tri[1], tri[2]], tone: soup.tone });
            tri.length = 0;
          }
        }
      }
      ico.dispose();
    }
    soup.loose = 0;
    soup.flip = true;
  }

  // Round 7: the far rock (see CAMP_FAR_ROCK): a low massif on the cliff's own line, right of the right cliff's drawn end
  {
    const E = CAMP_FAR_ROCK;
    soup.flip = true;
    const topAt = (sv: number): number => {
      const P = E.profile;
      if (sv <= P[0][0] || sv >= P[P.length - 1][0]) return 0;
      for (let i = 0; i + 1 < P.length; i++) {
        if (sv <= P[i + 1][0]) {
          const t = (sv - P[i][0]) / (P[i + 1][0] - P[i][0]);
          return P[i][1] + (P[i + 1][1] - P[i][1]) * sstep(0, 1, t);
        }
      }
      return 0;
    };
    const cols: number[] = [];
    for (let v = E.profile[0][0]; v <= E.profile[E.profile.length - 1][0] + 0.001; v += E.colStepM) cols.push(v);
    const rows: number[] = [];
    for (let y = -0.4; y <= E.maxTopM + 4; y += E.rowStepM) rows.push(y);
    const pts: number[][][] = [];
    const opn: number[][] = [];
    const tns: number[][] = [];
    for (let i = 0; i < cols.length; i++) {
      pts.push([]);
      opn.push([]);
      tns.push([]);
      const sv = cols[i];
      const top = topAt(sv) + 0.5 * (vnoise(sv * 1.1, 3, seed + 141) - 0.5) * Math.min(1, topAt(sv));
      for (let j = 0; j < rows.length; j++) {
        const hy = Math.min(rows[j], top);
        const [brkOut, brkTone, inJoint] = breakup(sv, hy, 9);
        // rounded buttresses: broad swells along the wall, a lean back as it rises
        let pp = E.outM + E.swellM * (fbm(sv * 0.21, hy * 0.07, seed + 142) - 0.5) * 2 + 0.6 * (vnoise(sv * 0.7, hy * 0.2, seed + 143) - 0.5) - 0.12 * hy + 0.9 * brkOut;
        // a foot of fallen rock
        pp = Math.max(pp, pp + (1.6 * (0.4 + fbm(sv * 0.3, 2.2, seed + 144)) - hy) * 1.2);
        if (rows[j] > top) pp = pp - 0.25 - (rows[j] - top) * 3.2;
        pts[i].push([F.gap[0] + F.along[0] * sv + F.out[0] * pp, floorY + hy, F.gap[1] + F.along[1] * sv + F.out[1] * pp]);
        opn[i].push(0.3 + 0.7 * (1 - 0.7 * inJoint));
        tns[i].push(Math.min(1, Math.max(0, 0.45 + 0.45 * (brkTone - 0.5))));
      }
    }
    const nrmFar = latticeNormals(pts, 1);
    for (let i = 0; i + 1 < cols.length; i++) {
      const topHere = Math.max(topAt(cols[i]), topAt(cols[i + 1]));
      if (topHere <= 0.01) continue;
      for (let j = 0; j + 1 < rows.length; j++) {
        if (rows[j] > topHere + 4.2) break;
        soup.tone = tns[i][j];
        soup.quadN([pts[i][j], pts[i][j + 1], pts[i + 1][j + 1], pts[i + 1][j]], [nrmFar[i][j], nrmFar[i][j + 1], nrmFar[i + 1][j + 1], nrmFar[i + 1][j]], [opn[i][j], opn[i][j + 1], opn[i + 1][j + 1], opn[i + 1][j]]);
      }
    }
  }

  // fallen blocks on the sand before the aprons: a few large, many small, lying as they fell
  soup.flip = false;
  const box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  const bp = box.getAttribute('position');
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  for (let i = 0; i < C.fallenBlocks; i++) {
    const side = rnd() < 0.5 ? -1 : 1;
    const sAbs = side > 0 ? range(6.5, CAMP_CLIFF_END.drawnEndM - 1.5) : range(4.0, F.lengthEachSideM);
    const big = rnd() < 0.14;
    const out = C.standOutM + (big ? range(4.5, 9) : range(2.5, 11) * (0.4 + 0.6 * rnd()));
    const size = big ? range(1.4, 2.6) : 0.25 + 1.0 * Math.pow(rnd(), 2.2);
    soup.tone = rnd();
    const x = F.gap[0] + F.along[0] * side * sAbs + F.out[0] * out;
    const z = F.gap[1] + F.along[1] * side * sAbs + F.out[1] * out;
    m.compose(
      new THREE.Vector3(x, floorY + size * range(0.05, 0.3), z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(range(-0.6, 0.6), range(0, Math.PI), range(-0.6, 0.6))),
      new THREE.Vector3(size * range(0.8, 1.6), size * range(0.5, 1.1), size * range(0.7, 1.3)),
    );
    const tri: number[][] = [];
    for (let k = 0; k < bp.count; k++) {
      v.fromBufferAttribute(bp, k).applyMatrix4(m);
      tri.push([v.x, v.y, v.z]);
      if (tri.length === 3) {
        soup.tri(tri[0], tri[1], tri[2], 0.9, 0.9, 0.9);
        tri.length = 0;
      }
    }
  }
  box.dispose();

  // Round 17 (the lead: "rubble heaps at the cliffs' foot, the block pile at the slot's left edge"): heaps of broken rock
  // piled against the foot, large blocks low and outside, lesser ones on top
  {
    const H = CAMP_RUBBLE_HEAPS;
    const ico = new THREE.IcosahedronGeometry(1, 1).toNonIndexed();
    const ip = ico.getAttribute('position');
    const m4 = new THREE.Matrix4();
    const w = new THREE.Vector3();
    soup.loose = H.loose;
    H.heaps.forEach(([side, sAbs, radiusM, heightM, count], hi) => {
      for (let i = 0; i < count; i++) {
        const r = Math.pow(h2(i, hi, seed + 401), 0.75);
        const ang = 6.2832 * h2(i, hi, seed + 402);
        const sHere = sAbs + radiusM * r * Math.cos(ang);
        const size = (H.sizeM[0] + (H.sizeM[1] - H.sizeM[0]) * Math.pow(h2(i, hi, seed + 403), 1.7)) * (1 - 0.45 * r);
        // the heap leans against the foot: no stone stands inside the rock
        const outHere = H.outM + 0.75 * radiusM * r * Math.sin(ang);
        const lift = heightM * Math.pow(1 - r, 1.25) * (0.75 + 0.25 * h2(i, hi, seed + 404));
        soup.tone = h2(i, hi, seed + 405);
        const sx = side * sHere;
        m4.compose(
          new THREE.Vector3(F.gap[0] + F.along[0] * sx + F.out[0] * outHere, floorY + lift + size * 0.22, F.gap[1] + F.along[1] * sx + F.out[1] * outHere),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(1.2 * (h2(i, hi, seed + 406) - 0.5), 6.2832 * h2(i, hi, seed + 407), 1.2 * (h2(i, hi, seed + 408) - 0.5))),
          new THREE.Vector3(size * (0.55 + 0.35 * h2(i, hi, seed + 409)), size * (0.32 + 0.22 * h2(i, hi, seed + 410)), size * (0.45 + 0.3 * h2(i, hi, seed + 411))),
        );
        const tri: number[][] = [];
        for (let k = 0; k < ip.count; k++) {
          w.fromBufferAttribute(ip, k);
          // broken rock: each corner pushed in or out by its own measure, flat faces
          const key = Math.round(w.x * 7) * 31 + Math.round(w.y * 7) * 17 + Math.round(w.z * 7);
          w.multiplyScalar(0.72 + 0.5 * h2(key, i * 7 + hi, seed + 412)).applyMatrix4(m4);
          tri.push([w.x, w.y, w.z]);
          if (tri.length === 3) {
            soup.tri(tri[0], tri[1], tri[2], 0.9, 0.9, 0.9);
            tri.length = 0;
          }
        }
      }
    });
    soup.loose = 0;
    ico.dispose();
  }

  // round 9: what stands before here is all the sky capture draws of this geometry (rock, far rock, fallen blocks);
  // the scree and the small stones follow
  const captureVertexCount = soup.pos.length / 3;
  soup.flip = false;
  soup.loose = 0.55;
  for (const s of late) {
    soup.tone = s.tone;
    soup.tri(s.t[0], s.t[1], s.t[2], 0.85, 0.85, 0.85);
  }
  soup.loose = 0;
  // Round 5: small stones lying on the camp's sand
  {
    const G = CAMP_GROUND_STONES;
    soup.loose = 1;
    const ico = new THREE.IcosahedronGeometry(1, 1).toNonIndexed();
    const ip = ico.getAttribute('position');
    const m4 = new THREE.Matrix4();
    const w = new THREE.Vector3();
    for (let i = 0; i < G.count; i++) {
      const x = G.x[0] + (G.x[1] - G.x[0]) * h2(i, 1, seed + 211);
      const z = G.z[0] + (G.z[1] - G.z[0]) * h2(i, 2, seed + 211);
      const size = G.sizeM[0] + (G.sizeM[1] - G.sizeM[0]) * Math.pow(h2(i, 3, seed + 211), 2.4);
      soup.tone = h2(i, 4, seed + 211);
      m4.compose(
        new THREE.Vector3(x, floorY + size * 0.18, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(h2(i, 5, seed + 211) - 0.5, 6.28 * h2(i, 6, seed + 211), h2(i, 7, seed + 211) - 0.5)),
        new THREE.Vector3(size * (0.9 + 0.7 * h2(i, 8, seed + 211)), size * (0.45 + 0.4 * h2(i, 9, seed + 211)), size * (0.8 + 0.5 * h2(i, 10, seed + 211))),
      );
      // a rounded pebble: each corner pushed in or out by its own measure, its normal the way out from the middle
      const centre = new THREE.Vector3().setFromMatrixPosition(m4);
      const tri: number[][] = [];
      const nrm: number[][] = [];
      for (let k = 0; k < ip.count; k++) {
        w.fromBufferAttribute(ip, k);
        const key = Math.round(w.x * 7) * 31 + Math.round(w.y * 7) * 17 + Math.round(w.z * 7);
        w.multiplyScalar(0.8 + 0.35 * h2(key, i, seed + 213)).applyMatrix4(m4);
        tri.push([w.x, w.y, w.z]);
        w.sub(centre).normalize();
        nrm.push([w.x, w.y, w.z]);
        if (tri.length === 3) {
          soup.triN(tri[0], tri[1], tri[2], nrm[0], nrm[1], nrm[2], 0.9, 0.9, 0.9);
          tri.length = 0;
          nrm.length = 0;
        }
      }
    }
    soup.loose = 0;
    ico.dispose();
  }
  const built = soup.build();
  built.userData.campCaptureVertexCount = captureVertexCount;
  return built;
}

/**
 * The loaded cliff's triangles with the far end of the right cliff left out (every triangle that has a corner beyond
 * `CAMP_CLIFF_END.loadedCutFromM` on the right cliff's mouth side): the masses stand before all that is left.
 */
export function cutCampCliffEnd(geometry: THREE.BufferGeometry, matrixWorld: THREE.Matrix4): THREE.BufferGeometry {
  const F = CAMP_CLIFF_FACE;
  const g = geometry.clone();
  const pos = g.getAttribute('position');
  const beyond = new Uint8Array(pos.count);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(matrixWorld);
    const dx = v.x - F.gap[0];
    const dz = v.z - F.gap[1];
    const s = dx * F.along[0] + dz * F.along[1];
    const o = dx * F.out[0] + dz * F.out[1];
    beyond[i] = s > CAMP_CLIFF_END.loadedCutFromM && o > -9.5 && o < 6 ? 1 : 0;
    // round 6: 2 = the loaded cliff's own face and what stands before it (its smooth rock showed between the broken masses; the masses' surface covers the whole face)
    if (!beyond[i] && o > -0.4 && o < 6 && Math.abs(s) > 1.3 && Math.abs(s) < F.lengthEachSideM + F.halfGapM - 0.5) beyond[i] = 2;
  }
  const src = g.getIndex();
  const kept: number[] = [];
  const count = src ? src.count : pos.count;
  for (let i = 0; i + 2 < count; i += 3) {
    const a = src ? src.getX(i) : i;
    const b = src ? src.getX(i + 1) : i + 1;
    const c = src ? src.getX(i + 2) : i + 2;
    if (beyond[a] === 1 || beyond[b] === 1 || beyond[c] === 1) continue;
    if (beyond[a] === 2 && beyond[b] === 2 && beyond[c] === 2) continue;
    kept.push(a, b, c);
  }
  g.setIndex(kept);
  return g;
}

/** Dunes: [centre x, centre z, length along the crest, width along the wind, height, the way the slip face looks (degrees in x/z)]. */
export const CAMP_DUNES: readonly (readonly [number, number, number, number, number, number])[] = [
  // behind the table and to the right: long crests one behind the other, out to the right cliff's foot and past its end
  [24.1, 32.0, 24, 9.0, 1.9, 75],
  [26.6, 21.7, 22, 8.0, 2.3, 65],
  [38.2, 29.5, 20, 8.0, 2.2, 80],
  [31.1, 12.4, 26, 10.0, 3.4, 60],
  [24.6, 41.4, 13, 5.5, 1.1, 95],
  [34.8, 40.3, 12, 5.0, 0.9, 100],
  [15.9, 31.6, 9, 5.0, 1.0, 85],
  // left of the way to the mouth
  [7.5, 41.0, 13, 6.5, 1.2, 110],
  [0.5, 46.1, 14, 7.0, 1.5, 115],
  // by the camp
  [14.5, 47.6, 7, 3.6, 0.42, 105],
  [33.5, 51.5, 10, 5.0, 0.9, 98],
  // round 5: low soft drifts on the camp's own ground, clear of the way the walker takes
  // round 11: the drift at the tent's corner (20.6, 53.1; 0.17 m) and the one beside the open crate (22.9, 55.6; 0.12 m)
  // are gone: with their slip faces they read as lumpy mounds on packed sand; the crate has its own banked drift
  [23.7, 47.6, 5.2, 2.7, 0.24, 100],
  [18.6, 48.2, 4.6, 2.4, 0.26, 96],
  [26.3, 50.6, 4.0, 2.2, 0.2, 92],
  [20.9, 44.6, 6.0, 3.0, 0.34, 102],
];

/** Round 5: small stones lying on the camp's sand: how many, the ground they lie on (x, z from, to), their size. */
export const CAMP_GROUND_STONES = {
  // round 9: fewer and smaller (they read as brown dots; S01 shows a few dark specks only)
  count: 40,
  x: [15.5, 27.5] as const,
  z: [43.5, 56.6] as const,
  sizeM: [0.008, 0.03] as const,
} as const;

/**
 * Dunes on the open sand, clear of the camp's own ground and of the way to the canyon mouth: a long gentle windward
 * side, a soft crest bent back at its ends, a short steep slip face. They throw and take the sun's shadows.
 */
export function buildCampDunes(seed: number): THREE.BufferGeometry {
  const floorY = CAMP_BOUNDS.floorLevel;
  const pos: number[] = [];
  const idx: number[] = [];
  CAMP_DUNES.forEach(([cx, cz, len, wid, hgt, leeDeg], di) => {
    // round 6: a dune's grid goes by its length (the triangles saved stand in the cliffs' broken rock)
    const nu = len >= 20 ? 64 : len >= 10 ? 48 : 32;
    const nv = len >= 20 ? 48 : len >= 10 ? 36 : 24;
    const lee = [Math.cos(leeDeg * DEG2RAD), Math.sin(leeDeg * DEG2RAD)];
    const crest = [-lee[1], lee[0]];
    const base = pos.length / 3;
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const u = (i / nu) * 2 - 1;
        const wob = 0.22 * (fbm(u * 1.6 + di * 7, 0.5, seed + 61) - 0.5);
        const vc = 0.2 + 0.3 * u * u + 0.2 * Math.sin(u * 2.7 + di * 1.3) + wob;
        // (round 4) one row of the mesh runs along the crest itself, so that the crest is one clean line, not a stair
        const jc = Math.round(nv * 0.62);
        const vv = j <= jc ? -1 + (vc + 1) * (j / jc) : vc + (1 - vc) * ((j - jc) / (nv - jc));
        const env = Math.pow(Math.max(0, 1 - u * u), 1.25) * (0.8 + 0.4 * fbm(u * 2.2 + 3, di * 1.7, seed + 67));
        let h: number;
        if (vv < vc) {
          const k = Math.max(0, (vv + 1) / (vc + 1));
          h = Math.pow(k, 1.7) * (1 - 0.12 * (1 - k));
        } else {
          h = 1 - sstep(-0.03, 0.36, vv - vc);
        }
        const edge = sstep(0, 0.12, 1 - Math.abs(vv)) * sstep(0, 0.1, 1 - Math.abs(u));
        const y = hgt * env * h * edge + 0.03 * (fbm(u * 6 + di, vv * 6, seed + 71) - 0.5) * env;
        const x = cx + crest[0] * u * len * 0.5 + lee[0] * vv * wid * 0.5;
        const z = cz + crest[1] * u * len * 0.5 + lee[1] * vv * wid * 0.5;
        pos.push(x, floorY - 0.03 + y, z);
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i;
        const b = a + 1;
        const c = a + nu + 1;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // the faces must look up: turn the winding if they do not
  const nrm = g.getAttribute('normal');
  let up = 0;
  for (let i = 0; i < nrm.count; i += 37) up += nrm.getY(i);
  if (up < 0) {
    for (let i = 0; i < idx.length; i += 3) {
      const t = idx[i + 1];
      idx[i + 1] = idx[i + 2];
      idx[i + 2] = t;
    }
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** Points along the crests of the higher dunes [x, y, z], where the wind lifts sand off them. */
export function campDuneCrests(seed: number): [number, number, number][] {
  const floorY = CAMP_BOUNDS.floorLevel;
  const out: [number, number, number][] = [];
  CAMP_DUNES.forEach(([cx, cz, len, wid, hgt, leeDeg], di) => {
    if (hgt < 0.7) return;
    const lee = [Math.cos(leeDeg * DEG2RAD), Math.sin(leeDeg * DEG2RAD)];
    const crest = [-lee[1], lee[0]];
    for (let u = -0.6; u <= 0.601; u += 0.3) {
      const vc = 0.2 + 0.3 * u * u + 0.2 * Math.sin(u * 2.7 + di * 1.3) + 0.22 * (fbm(u * 1.6 + di * 7, 0.5, seed + 61) - 0.5);
      const env = Math.pow(Math.max(0, 1 - u * u), 1.25) * (0.8 + 0.4 * fbm(u * 2.2 + 3, di * 1.7, seed + 67));
      out.push([cx + crest[0] * u * len * 0.5 + lee[0] * vc * wid * 0.5, floorY + hgt * env, cz + crest[1] * u * len * 0.5 + lee[1] * vc * wid * 0.5]);
    }
  });
  return out;
}

export const CAMP_TENT_CLOTH = {
  // round 6: plain weathered canvas that sags (the creases toward the guy ropes drew as broad bands: 0.03 -> 0.011)
  // round 10: the cloth hangs deeper between ridge and eaves (it drew as flat sharp panels: 0.24, 0.09, 0.115)
  // round 13: the ridge hangs less (the ridge pole lies under it, hidden, see geometry.ts), the roof and the eaves hang
  // deeper between the poles (0.34, 0.14, 0.185)
  ridgeSagM: 0.15,
  // round 16 (the lead on the clay: "no sag and no folds"): the eaves and the roof hang deeper (0.21, 0.25)
  eaveSagM: 0.3,
  roofBellyM: 0.33,
  foldDepthM: 0.006,
  // round 16: deeper folds down the walls (0.05)
  wallFoldM: 0.18,
  wallHeightM: 1.1,
  /** the roof is sewn from this many panels; a seam's width and how far the doubled cloth stands proud */
  // round 16 (the lead: "a ribbed roof"): the roof is one cloth with a seam along each eave (the three seams from
  // ridge to eave drew as bright ribs; S01's roof shows none)
  roofPanels: 1,
  seamWidthM: 0.035,
  seamProudM: 0.003,
  weaveTilePerM: 0.42,
  /** where the pulled-aside door flap is tied in a bunch (tent's own frame: x across the gable, y up, z out of the door) */
  // round 14: tied 0.46 m higher (from camp.fit the tie lay hidden behind the stacked crates; S01's flap is tied at mid height)
  tieAt: [1.02, 0.08, 0.12] as const,
} as const;

/**
 * The tent's cloth as it hangs: the ridge sags between its two poles, the roof bellies and is drawn into creases
 * toward the guy ropes, the eaves hang between them, the walls fall in folds, one door flap hangs and the other is
 * pulled aside and tied in a bunch. Same footprint, ridge height and turn as the layout's box.
 */
export function buildCampTentCloth(seed: number): THREE.BufferGeometry {
  const T = CAMP_TENT_CLOTH;
  const [cx, cy, cz] = CAMP_TENT.centre;
  const [d, h, w] = CAMP_TENT.size;
  const halfW = w * 0.5;
  const halfH = h * 0.5;
  const halfD = d * 0.5;
  const eaveY0 = -halfH + T.wallHeightM;
  const yaw = (CAMP_TENT.turnYDeg + 90) * DEG2RAD;
  const cyw = Math.cos(yaw);
  const syw = Math.sin(yaw);
  const pos: number[] = [];
  const idx: number[] = [];
  const world = (x: number, y: number, z: number): [number, number, number] => [cx + x * cyw + z * syw, cy + y, cz - x * syw + z * cyw];
  const guyZ = [-halfD + 0.1, 0, halfD - 0.1];
  const ridgeY = (z: number) => halfH - T.ridgeSagM * Math.max(0, 1 - (z / halfD) * (z / halfD));
  const eave = (z: number): { y: number; out: number } => {
    let near = 1e9;
    for (const g of guyZ) near = Math.min(near, Math.abs(z - g));
    const k = Math.min(1, near / 0.8);
    return { y: eaveY0 - T.eaveSagM * k * k * (3 - 2 * k), out: 0.05 * (1 - k) };
  };
  /** a grid of points; returns nothing, adds its triangles (drawn from both sides by the material) */
  const grid = (nu: number, nv: number, f: (u: number, v: number) => [number, number, number]): void => {
    const base = pos.length / 3;
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const p = f(i / nu, j / nv);
        const q = world(p[0], p[1], p[2]);
        pos.push(q[0], q[1], q[2]);
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i;
        idx.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2);
      }
    }
  };
  const over = 0.09;
  /** vertex ranges of the seams (cloth doubled and stitched: darker, standing a little proud) */
  const seamRanges: [number, number][] = [];
  /** vertex ranges of the two roof sheets (round 10: they lie in the sky's light under old dust, greyer than the walls) */
  const roofRanges: [number, number][] = [];
  for (const side of [-1, 1] as const) {
    // roof: u along the ridge, v from ridge down to the eave
    const roofAt = (z: number, v: number, proud: number): [number, number, number] => {
      const zc = Math.max(-halfD, Math.min(halfD, z));
      const e = eave(zc);
      const ry = ridgeY(zc);
      let x = side * (halfW + e.out) * v;
      let y = ry + (e.y - ry) * v;
      const len = Math.hypot(halfW, ry - e.y);
      const nx = (side * (ry - e.y)) / len;
      const ny = halfW / len;
      let off = -T.roofBellyM * Math.sin(Math.PI * v) * (0.75 + 0.25 * Math.cos((Math.PI * zc) / halfD));
      for (const g of guyZ) {
        const spread = 0.22 + 0.95 * (1 - v);
        const q = (zc - g) / spread;
        off += T.foldDepthM * Math.exp(-q * q) * Math.cos(q * 7.5) * Math.pow(v, 0.7);
      }
      off += 0.012 * (fbm(z * 0.9 + side * 9, v * 2.2, seed + 83) - 0.5) + proud;
      x += nx * off;
      y += ny * off;
      return [x, y, z];
    };
    // the roof's panels are sewn edge over edge: a seam from ridge to eave between each pair, and one along the eave
    for (let k = 1; k < T.roofPanels; k++) {
      const zs = -halfD + (k / T.roofPanels) * d + 0.05 * (vnoise(k * 3.1, side, seed + 131) - 0.5);
      const from = pos.length / 3;
      grid(1, 22, (u, v) => roofAt(zs + (u - 0.5) * T.seamWidthM, v, T.seamProudM));
      seamRanges.push([from, pos.length / 3]);
    }
    {
      const from = pos.length / 3;
      grid(40, 1, (u, v) => roofAt(-halfD - over + u * (d + 2 * over), 1 - T.seamWidthM * 0.9 * (1 - v), T.seamProudM));
      seamRanges.push([from, pos.length / 3]);
    }
    roofRanges.push([pos.length / 3, pos.length / 3 + 41 * 23]);
    grid(40, 22, (u, v) => {
      const z = -halfD - over + u * (d + 2 * over);
      const zc = Math.max(-halfD, Math.min(halfD, z));
      const e = eave(zc);
      const ry = ridgeY(zc);
      let x = side * (halfW + e.out) * v;
      let y = ry + (e.y - ry) * v;
      // belly between ridge and eave, creases fanning up from each guy point, small wrinkles
      const len = Math.hypot(halfW, ry - e.y);
      const nx = (side * (ry - e.y)) / len;
      const ny = halfW / len;
      let off = -T.roofBellyM * Math.sin(Math.PI * v) * (0.75 + 0.25 * Math.cos((Math.PI * zc) / halfD));
      for (const g of guyZ) {
        const spread = 0.22 + 0.95 * (1 - v);
        const q = (zc - g) / spread;
        off += T.foldDepthM * Math.exp(-q * q) * Math.cos(q * 7.5) * Math.pow(v, 0.7);
      }
      // (round 6) broad slack in the cloth; the close wrinkles along the ridge drew as bands
      off += 0.012 * (fbm(z * 0.9 + side * 9, v * 2.2, seed + 83) - 0.5);
      x += nx * off;
      y += ny * off;
      return [x, y, z];
    });
    // side wall: hangs from the eave in folds, flaring a little at the sand
    grid(40, 8, (u, v) => {
      const z = -halfD + u * d;
      const e = eave(z);
      const fold = T.wallFoldM * (0.25 + 0.75 * v) * (Math.sin(z * 13.0 + 2.2 * vnoise(z * 1.3, side, seed + 89)) * 0.7 + 0.6 * (fbm(z * 3.1, v * 2 + side, seed + 97) - 0.5));
      const x = side * (halfW + e.out * (1 - v) + fold + 0.05 * v * v);
      const y = e.y + (-halfH - 0.02 - e.y) * v;
      return [x, y, z];
    });
  }
  // rear gable: one sheet from the roof line to the sand, bellying a little
  grid(18, 16, (u, v) => {
    const x = (u * 2 - 1) * halfW;
    const top = Math.abs(x) >= halfW ? eaveY0 : halfH - T.ridgeSagM * 0 - (Math.abs(x) / halfW) * (halfH - eaveY0);
    const y = top + (-halfH - 0.02 - top) * v;
    const belly = 0.05 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u) + 0.02 * (fbm(u * 5, v * 4, seed + 101) - 0.5);
    return [x, y, -halfD - belly];
  });
  // door gable, left flap: drawn back from the middle toward its eave corner, hanging in long folds
  grid(14, 18, (u, v) => {
    const xTop = -halfW + u * (halfW - 0.02);
    const top = halfH - (Math.abs(xTop) / halfW) * (halfH - eaveY0);
    // round 5: this flap hangs closed from its eave corner to the door pole (S01: the door stands open on one side only)
    const xBot = -halfW + u * (halfW - 0.07);
    const k = Math.pow(v, 0.75);
    const x = xTop + (xBot - xTop) * k;
    const y = top + (-halfH - 0.02 - top) * v;
    const fold = (0.02 + 0.035 * u) * v * Math.sin(u * 17 + 1.3 * v) + 0.02 * (fbm(u * 4, v * 5, seed + 103) - 0.5);
    return [x, y, halfD + 0.02 + fold + 0.04 * u * k];
  });
  // door gable, right flap: from the roof line it is gathered to the tie, below it the bunch hangs to the sand
  const tie = T.tieAt;
  // round 9: a curtain (S01): the cloth is drawn into deep folds that run from the roof line to the tie, and hangs
  // below it in a fluted bunch; the folds' hollows are in their own shade (per vertex, below)
  const curtainFrom = pos.length / 3;
  const curtainShade: number[] = [];
  grid(30, 16, (u, v) => {
    const xTop = 0.03 + u * (halfW - 0.03);
    const top = halfH - (xTop / halfW) * (halfH - eaveY0);
    const k = Math.pow(v, 0.85);
    const xg = tie[0] + (u - 0.5) * 0.24;
    const x = xTop + (xg - xTop) * k;
    const y = top + (tie[1] - top) * k - 0.1 * Math.sin(Math.PI * v) * (1 - u);
    const wave = Math.sin(u * 27);
    const z = halfD + 0.02 + (tie[2] - 0.02) * k + 0.085 * wave * Math.pow(k, 0.7);
    curtainShade.push(1 - 0.36 * Math.pow(k, 0.6) * (0.5 - 0.5 * wave));
    return [x, y, z];
  });
  grid(18, 10, (u, v) => {
    const a = (u - 0.5) * Math.PI * 1.5;
    const wave = Math.sin(u * 31);
    const r = 0.1 + 0.08 * v + 0.04 * wave;
    const x = tie[0] + Math.sin(a) * r + 0.05 * v;
    const y = tie[1] + (-halfH - 0.02 - tie[1]) * v;
    const z = halfD + tie[2] - 0.04 + Math.cos(a) * r * 0.75;
    // (round 13) the cord that ties the flap back: a dark band round the bunch's neck
    curtainShade.push(v < 0.08 ? 0.45 : 1 - 0.36 * (0.5 - 0.5 * wave));
    return [x, y, z];
  });
  // round 14: the cord itself, as form: a dark band of rope wound round the bunch's neck (it stood only as a darker
  // stretch of the cloth and did not show), and its two ends hanging down the bunch
  grid(16, 2, (u, v) => {
    const a = (u - 0.5) * Math.PI * 1.6;
    const rc = 0.18;
    curtainShade.push(0.24);
    return [tie[0] + Math.sin(a) * rc + 0.01, tie[1] - 0.05 - 0.075 * v, halfD + tie[2] - 0.04 + Math.cos(a) * rc * 0.82];
  });
  grid(2, 4, (u, v) => {
    curtainShade.push(0.24);
    return [tie[0] - 0.03 + 0.045 * u + 0.04 * v, tie[1] - 0.12 - 0.32 * v, halfD + tie[2] - 0.04 + 0.18 * 0.82 + 0.012 - 0.03 * v];
  });
  // the rest of the right flap that stays hanging from the eave corner outside the tie
  grid(6, 10, (u, v) => {
    const xTop = halfW - 0.5 + u * 0.5;
    const top = halfH - (xTop / halfW) * (halfH - eaveY0);
    const y = Math.min(top, eaveY0 + 0.25) + (-halfH - 0.02 - Math.min(top, eaveY0 + 0.25)) * v;
    const x = xTop + (tie[0] + 0.14 - xTop) * (1 - u) * sstep(0, 0.6, v) * 0.6;
    return [x, y, halfD + 0.02 + 0.03 * Math.sin(u * 9 + v * 3) * v];
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // the canvas weave laid in metres (the cloth has no seams to follow yet), and the cloth's dirt per vertex:
  // darker and browner toward the sand, water stains running down from the ridge and the eaves, blotches
  const nVert = pos.length / 3;
  const uv = new Float32Array(nVert * 2);
  const col = new Float32Array(nVert * 3);
  const floorY = CAMP_BOUNDS.floorLevel;
  for (let i = 0; i < nVert; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    uv[i * 2] = (x * cyw - z * syw) * T.weaveTilePerM + z * 0.07;
    uv[i * 2 + 1] = y * T.weaveTilePerM + (x * syw + z * cyw) * T.weaveTilePerM;
    const up = y - floorY;
    const foot = 1 - sstep(0.0, 0.95, up);
    const run = vnoise((x + z) * 2.6, 3.3, seed + 71);
    // (round 6) few and narrow: evenly spaced broad streaks drew as banded panels
    const streak = sstep(0.74, 0.92, run) * (0.35 + 0.65 * vnoise((x + z) * 2.6, up * 0.9, seed + 73));
    // (round 6) z + up is constant down the roof's near slope: the patches drew there as bands from ridge to eave
    const blotch = fbm(x * 1.4 + 4 + up * 1.9, z * 1.4, seed + 79);
    // round 4: the cloth is old: broad stains, rust-brown tide marks, dust worked in toward the sand
    const tide = sstep(0.55, 0.62, blotch) * (1 - sstep(0.62, 0.74, blotch));
    // round 5: the stains show (broad dark patches, streaks from ridge and eaves, the foot dark with dust)
    // round 6: plain cloth: the broad patches are faint, the streaks and the dusty foot stay
    // round 8: no broad patches and no tide marks (they drew as dark blotches like leaf shadow): the dusty foot and a few faint streaks stay
    // round 9: weathered and stained (round 8's cloth read clean and flat): broad soft patches of old dust and damp,
    // faint (never a hard edge), a faint tide mark, streaks from the ridge and eaves, and the dusty foot
    const patch = sstep(0.42, 0.78, blotch);
    // (the roof lies under old dust, greyer than the walls)
    const roofDust = sstep(1.2, 1.6, up);
    // round 10: stained and dusty (round 9's read clean): stronger streaks and patches; the roof greyer under its dust
    // round 11: stains and streaks that read (the cloth drew as a smooth sheet)
    const dirt = Math.min(1, 0.66 * foot + 0.9 * streak + 0.42 * patch + 0.4 * tide + 0.2 * roofDust);
    col[i * 3] = 1 - 0.5 * dirt;
    col[i * 3 + 1] = 1 - 0.58 * dirt;
    col[i * 3 + 2] = 1 - 0.68 * dirt;
  }
  for (let k = 0; k < curtainShade.length; k++) {
    const i = curtainFrom + k;
    col[i * 3] *= curtainShade[k];
    col[i * 3 + 1] *= curtainShade[k] * 0.98;
    col[i * 3 + 2] *= curtainShade[k] * 0.95;
  }
  for (const [from, to] of roofRanges) {
    for (let i = from; i < to; i++) {
      // S01's roof measures about (155, 124, 98) in its shade: greyer and a little lighter than the walls' khaki
      // round 13: the cloth's own tint is 0.83 of round 12's (index.ts): the roof keeps its lightness
      // round 15: the cloth's own tint is (1.233, 1.195, 1.109) of round 14's (index.ts): the roof keeps its colour
      // (and 1.09 lighter: under the stronger stains the roof stood 3.5 L* under S01's)
      // round 16: the cloth's own tint is (1.289, 1.226, 1.053) of round 15's (index.ts): the roof keeps its colour
      // (and 0.86 of it: without its ribs the roof stood 3.2 L* over S01's)
      // (round 17: 0.86 -> 0.8; the roof stood 2.4 L* over S01's)
      col[i * 3] *= (0.64 * 1.09 * 1.08 * 1.2) / (1.233 * 1.289);
      col[i * 3 + 1] *= (0.64 * 1.09 * 1.24 * 1.2) / (1.195 * 1.226);
      col[i * 3 + 2] *= (0.64 * 1.09 * 1.6 * 1.2) / (1.109 * 1.053);
    }
  }
  for (const [from, to] of seamRanges) {
    for (let i = from; i < to; i++) {
      // round 8: the seams read (worn canvas with seams, S01)
      // round 11: darker seams (0.78, 0.75, 0.7)
      col[i * 3] *= 0.62;
      col[i * 3 + 1] *= 0.59;
      col[i * 3 + 2] *= 0.54;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** Sand banked by the wind against what stands on it (camp round 4, S01): the tent's foot and the open crate. */
export const CAMP_SAND_BANKS = {
  // round 6: higher against the things and running out farther and flatter (the crate's low steep bank read as a shelf under it)
  // round 11: lower, longer and even (0.3 m high and uneven it read as lumpy mounds at the tent)
  tent: { heightM: 0.1, reachM: 1.5, even: 0.9 },
  // round 7: low and even against the boards (the bank's uneven top drew as a wavy line along the crate's front)
  // round 11: a drift banked against the boards (0.055 -> 0.12 m), running out farther
  // round 15: the drawn crate's foot stands 0.11 m over the level sand (spec.ts): the drift lies 0.14 m high against
  // the boards, even all round, and runs out farther
  // round 16: sand heaped against the foot (0.14 -> 0.19 m, less even along the boards)
  // round 17 (the lead: "the sand bank at the crate's foot"): it runs out farther; higher and uneven (0.25 m, 0.5) it drew
  // as a wavy line across the lower board, as in round 7
  crate: { heightM: 0.2, reachM: 2.1, underM: 0.45, even: 0.85 },
  /** round 17: the drift along the cliffs' feet (its height varies along the wall between 0.3 and 1.7 of this) */
  cliff: { heightM: 0.45, reachM: 3.2, underM: 0.9 },
  /** the tent's door: no bank across the opening (tent's own frame, x across the gable) */
  doorHalfWidthM: 0.95,
} as const;

/**
 * Low banks of sand lying against the tent's walls and against the open crate: highest at the thing, running out
 * concave to nothing on the ground, uneven along their length. Laid on the sand floor; no solid.
 */
export function buildCampSandBanks(seed: number): THREE.BufferGeometry {
  const B = CAMP_SAND_BANKS;
  const pos: number[] = [];
  const idx: number[] = [];
  const ring = (
    cx: number,
    cz: number,
    floorY: number,
    halfX: number,
    halfZ: number,
    yaw: number,
    heightM: number,
    reachM: number,
    keep: (x: number, z: number) => number,
    sd: number,
    underM = 0.05,
    even = 0.45,
  ): void => {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const n = Math.max(120, Math.ceil((4 * (halfX + halfZ)) / 0.06));
    const rows = 9;
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const a = ((i % n) / n) * Math.PI * 2;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const k = 1 / Math.max(Math.abs(dx) / halfX, Math.abs(dz) / halfZ);
      const px = dx * k;
      const pz = dz * k;
      // outward: square to the wall along a side, turning smoothly round a corner
      let nx = Math.sign(dx) * Math.pow(Math.abs(dx) / halfX, 5);
      let nz = Math.sign(dz) * Math.pow(Math.abs(dz) / halfZ, 5);
      const nl = Math.hypot(nx, nz) || 1;
      nx /= nl;
      nz /= nl;
      const t = (i % n) / n;
      const hN = heightM * (even + (1 - even) * vnoise(Math.cos(a) * 2.3 + sd, Math.sin(a) * 2.3, seed + 141)) * keep(px, pz);
      const rN = reachM * (0.65 + 0.7 * vnoise(Math.cos(a) * 1.7 + sd + 9, Math.sin(a) * 1.7, seed + 143));
      void t;
      for (let j = 0; j <= rows; j++) {
        // the first row lies under the thing (round 6: the sand runs on under the crate, so that no gap shows beneath its boards)
        const out = j === 0 ? -underM : ((j - 1) / (rows - 1)) * rN;
        // round 11: the bank runs out level with the sand and dips under it only at its very edge (it met the floor at an
        // angle 0.6 of the way out, and the meeting drew as an outline round the crate)
        const uo = Math.max(0, out) / rN;
        const y = floorY + 0.003 + hN * Math.pow(1 - uo, 2.3) - 0.02 * sstep(0.86, 1, uo);
        const lx = px + nx * out;
        const lz = pz + nz * out;
        pos.push(cx + lx * c + lz * s, y, cz - lx * s + lz * c);
      }
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < rows; j++) {
        const p0 = base + i * (rows + 1) + j;
        const p1 = p0 + rows + 1;
        idx.push(p0, p0 + 1, p1, p1, p0 + 1, p1 + 1);
      }
    }
  };
  {
    const [cx, cy, cz] = CAMP_TENT.centre;
    const [d, h, w] = CAMP_TENT.size;
    const yaw = (CAMP_TENT.turnYDeg + 90) * DEG2RAD;
    // no bank across the door (the gable at +z of the tent's own frame)
    const keep = (x: number, z: number): number => (z > d * 0.5 - 0.05 ? sstep(B.doorHalfWidthM - 0.25, B.doorHalfWidthM + 0.1, Math.abs(x)) : 1);
    ring(cx, cz, cy - h * 0.5, w * 0.5, d * 0.5, yaw, B.tent.heightM, B.tent.reachM, keep, 0);
  }
  {
    const [cx, cy, cz] = CAMP_OPEN_CRATE.centre;
    const h = CAMP_OPEN_CRATE.size[1];
    const [w, , d] = CAMP_OPEN_CRATE_DRAWN_SIZE;
    ring(cx, cz, cy - h * 0.5, w * 0.5, d * 0.5, CAMP_OPEN_CRATE.turnYDeg * DEG2RAD, B.crate.heightM, B.crate.reachM, () => 1, 31, B.crate.underM, B.crate.even);
  }
  // Round 17 (the lead: "sand banked against the foot"): a drift lies along each cliff's foot, highest against the rock,
  // running out concave to nothing, higher and longer here, lower there
  {
    const K = B.cliff;
    if (!cliffToeLines.has(seed)) buildCampCliffMasses(seed).dispose();
    const all = cliffToeLines.get(seed) ?? [];
    const floorY = CAMP_BOUNDS.floorLevel;
    for (const side of [-1, 1]) {
      const line = all.filter((t) => t.side === side);
      if (line.length < 4) continue;
      const base = pos.length / 3;
      const outs = [-K.underM, 0, 0.12, 0.27, 0.45, 0.68, 1];
      for (let i = 0; i < line.length; i++) {
        // the foot's line, evened out over a few metres (the fallen rock's lumps stand through the sand)
        let x = 0;
        let z = 0;
        let n = 0;
        for (let d = -4; d <= 4; d++) {
          const q = line[Math.min(line.length - 1, Math.max(0, i + d))];
          x += q.x;
          z += q.z;
          n++;
        }
        x /= n;
        z /= n;
        const t = line[i];
        const ends = sstep(0, 3, i) * sstep(0, 3, line.length - 1 - i);
        const h = K.heightM * (0.3 + 1.4 * fbm(t.s * 0.21 + side * 7.3, 2.9, seed + 151)) * ends;
        const reach = K.reachM * (0.6 + 0.9 * vnoise(t.s * 0.17 + side * 3.1, 5.3, seed + 152));
        for (let j = 0; j < outs.length; j++) {
          const o = j === 0 ? outs[0] : outs[j] * reach;
          const u = Math.max(0, outs[j]);
          const y = floorY + 0.003 + h * (j === 0 ? 1.12 : Math.pow(1 - u, 2.1)) - 0.03 * sstep(0.86, 1, u);
          pos.push(x + t.ox * o, y, z + t.oz * o);
        }
      }
      const rows = outs.length - 1;
      // wound like the other banks (whichever way those face, this strip faces with them)
      const upY = (a: number, b: number, c: number): number => (pos[b * 3 + 2] - pos[a * 3 + 2]) * (pos[c * 3] - pos[a * 3]) - (pos[b * 3] - pos[a * 3]) * (pos[c * 3 + 2] - pos[a * 3 + 2]);
      const same = upY(idx[0], idx[1], idx[2]) * upY(base + 1, base + 2, base + rows + 2) > 0;
      for (let i = 0; i + 1 < line.length; i++) {
        for (let j = 0; j < rows; j++) {
          const p0 = base + i * (rows + 1) + j;
          const p1 = p0 + rows + 1;
          if (same) idx.push(p0, p0 + 1, p1, p1, p0 + 1, p1 + 1);
          else idx.push(p0, p1, p0 + 1, p1, p1 + 1, p0 + 1);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // the banks face up: turn the triangles over if they were wound the other way
  const nrm = g.getAttribute('normal');
  let up = 0;
  for (let i = 0; i < nrm.count; i++) up += nrm.getY(i);
  if (up < 0) {
    for (let i = 0; i < idx.length; i += 3) {
      const tmp = idx[i + 1];
      idx[i + 1] = idx[i + 2];
      idx[i + 2] = tmp;
    }
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}
