// Camp look round 2 (staging in code): the large forms. Cliff masses with towers, clefts, ledges and fallen blocks in
// front of the mouth face of the layout's cliffs; dunes with soft crests and slip faces; the tent's hanging cloth.
// Every place comes from world/layout.json (through ./spec); everything is seeded and the same on every machine.
import * as THREE from 'three';
import { CAMP_BOUNDS, CAMP_CANYON_OPENING, CAMP_TENT } from './spec';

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

/** Collects flat-shaded triangles (position, normal, colour) into one geometry. */
class TriSoup {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly col: number[] = [];
  readonly uv: number[] = [];
  /** written to the colour's second channel of the triangles that follow */
  tone = 0.5;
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
    this.col.push(c0, this.tone, 1, c1, this.tone, 1, c2, this.tone, 1);
    this.uv.push(0, 0, 0, 0, 0, 0);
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
  /** the tall masses standing back */
  massWidthM: [5.5, 12.0] as const,
  massDepthM: [1.0, 3.6] as const,
  massTopM: [13.0, 29.0] as const,
  /** the lower buttresses and towers before them */
  towerWidthM: [3.0, 7.5] as const,
  towerDepthM: [4.2, 8.5] as const,
  towerTopM: [4.5, 11.5] as const,
  buttressShare: 0.62,
  cleftWidthM: [0.6, 1.5] as const,
  ledgeStepsEach: [2, 4] as const,
  talusHeightM: 2.6,
  shoulderAtM: [3.2, 9.5] as const,
  /** beds: level courses that stand out and draw back by turns up the face */
  bedHeightM: 1.25,
  bedReliefM: 0.42,
  /** within this distance of the gap the masses flatten into the face, so the way to the mouth stays clear */
  clearOfGapM: 4.6,
  /** the loaded cliff mesh stands up to 3.6 m out of the layout's face (measured from camp_hero.glb): the masses stand before it */
  standOutM: 3.7,
  fallenBlocks: 70,
  colStepM: 0.32,
} as const;

interface Tower {
  readonly a: number;
  readonly w: number;
  readonly p: number;
  readonly top: number;
  readonly ledges: readonly (readonly [number, number])[];
  readonly id: number;
  /** how far the flat front looks to one side */
  readonly slant: number;
  /** the mass's own shade of red (0 dark, 1 light) */
  readonly tone: number;
}

/**
 * Towers and buttresses standing out of the cliffs' mouth face, with deep upright clefts between them, ledges that
 * step the towers back as they rise, a skirt of fallen rock at the foot and loose blocks on the sand. The colour
 * attribute holds how open a point is (1 on a tower's front, low in a cleft); the rock material darkens by it.
 */
export function buildCampCliffMasses(seed: number): THREE.BufferGeometry {
  const F = CAMP_CLIFF_FACE;
  const C = CAMP_CLIFF_FORM;
  const floorY = CAMP_BOUNDS.floorLevel;
  const soup = new TriSoup();
  let n = 0;
  const rnd = () => h2(n++, 3, seed + 907);
  const range = (a: number, b: number) => a + (b - a) * rnd();

  // the faces look out of the cliff, toward the camp
  soup.flip = true;
  for (const side of [-1, 1] as const) {
    // two ranks: tall masses standing back, and lower, deeper buttresses before them (their tops show against the masses)
    const rank = (widthM: readonly [number, number], depthM: readonly [number, number], topM: readonly [number, number], share: number, idBase: number): Tower[] => {
      const list: Tower[] = [];
      let s = F.halfGapM + 0.35 + (idBase > 0 ? range(0.5, 3) : 0);
      let id = idBase + (side > 0 ? 100 : 0);
      while (s < F.lengthEachSideM + F.halfGapM) {
        const w = Math.min(range(widthM[0], widthM[1]), F.lengthEachSideM + F.halfGapM - s + 0.5);
        const steps = Math.round(range(C.ledgeStepsEach[0], C.ledgeStepsEach[1]));
        const top = range(topM[0], topM[1]);
        const ledges: [number, number][] = [];
        // a wide shoulder low on the mass, then narrower ledges higher up
        ledges.push([range(C.shoulderAtM[0], Math.min(C.shoulderAtM[1], top * 0.7)), range(0.3, 0.5)]);
        for (let k = 0; k < steps; k++) ledges.push([range(1.8, Math.max(3, top - 1.5)), range(0.07, 0.16)]);
        if (rnd() < share) list.push({ a: s, w, p: range(depthM[0], depthM[1]), top, ledges, id: id, slant: range(-0.55, 0.55), tone: rnd() });
        id++;
        s += w + range(C.cleftWidthM[0], C.cleftWidthM[1]) * (share < 1 ? 2.5 : 1);
      }
      return list;
    };
    const ranks = [rank(C.massWidthM, C.massDepthM, C.massTopM, 1, 0), rank(C.towerWidthM, C.towerDepthM, C.towerTopM, C.buttressShare, 40)];
    const shape = (sAbs: number, hy: number): { p: number; open: number; tone: number } => {
      let best = 0;
      let bestOpen = 0;
      let tone = 0.35;
      for (const towers of ranks) {
        let tw: Tower | null = null;
        for (const t of towers) {
          if (sAbs >= t.a && sAbs <= t.a + t.w) {
            tw = t;
            break;
          }
        }
        if (!tw) continue;
        const u = (sAbs - tw.a) / tw.w;
        // square shoulders (blocks of rock, not folds of a curtain) and a flat front that looks a little to one side
        const e = Math.min(0.2, 0.3 / tw.w);
        const q = sstep(0, e, u) * sstep(0, e, 1 - u);
        let l = 1;
        for (const [hk, dk] of tw.ledges) l -= dk * sstep(hk, hk + 0.3, hy);
        const topped = 1 - sstep(tw.top - 0.4, tw.top, hy + 0.5 * (vnoise(sAbs * 0.9, tw.id, seed + 39) - 0.5));
        let body = tw.p * Math.max(0.2, l) * topped * (1 + tw.slant * (u - 0.5));
        body += 0.5 * (fbm(sAbs * 0.33 + side * 13, hy * 0.45, seed + 31) - 0.5) + 0.16 * (vnoise(sAbs * 1.7, hy * 1.9, seed + 37) - 0.5);
        body -= 0.2 * sstep(0.55, 0.75, vnoise(hy / 0.9 + tw.id * 3.1, tw.id * 1.3, seed + 41)) * topped;
        // beds: each course of the mass stands out or draws back as a whole (undercut ledges, level shadows)
        const course = Math.floor(hy / C.bedHeightM + 0.35 * vnoise(sAbs * 0.12, tw.id * 2.3, seed + 43));
        const courseRnd = h2(course, tw.id, seed + 47);
        body += C.bedReliefM * (courseRnd - 0.5) * 2 * topped;
        body = Math.max(0, body) * q;
        if (body > best) {
          best = body;
          bestOpen = q * (0.35 + 0.65 * sstep(0.2, 1.6, body));
          tone = Math.min(1, Math.max(0, 0.2 + 0.6 * tw.tone + 0.45 * (courseRnd - 0.5)));
        }
      }
      const clear = sstep(F.halfGapM + 0.35, C.clearOfGapM, sAbs);
      const talus = Math.max(0, C.talusHeightM - hy) * 0.8 * (0.45 + 1.1 * fbm(sAbs * 0.21 + side * 5, 1.7, seed + 51));
      return { p: 0.14 + (C.standOutM + best + talus) * clear, open: 0.22 + 0.78 * Math.min(1, bestOpen) + 0.25 * sstep(0, 1.2, talus * clear), tone };
    };
    const cols: number[] = [];
    for (let v = F.halfGapM + 0.35; v <= F.lengthEachSideM + F.halfGapM + 0.001; v += C.colStepM) cols.push(v);
    const rows: number[] = [];
    for (let hy = -0.4; hy < 15.9; hy += 0.4) rows.push(hy);
    for (let hy = 16; hy <= F.heightM + 0.001; hy += 0.8) rows.push(hy);
    const pts: number[][][] = [];
    const opn: number[][] = [];
    const tns: number[][] = [];
    for (let i = 0; i < cols.length; i++) {
      pts.push([]);
      opn.push([]);
      tns.push([]);
      for (let j = 0; j < rows.length; j++) {
        const r = shape(cols[i], rows[j]);
        const sx = side * cols[i];
        pts[i].push([F.gap[0] + F.along[0] * sx + F.out[0] * r.p, floorY + rows[j], F.gap[1] + F.along[1] * sx + F.out[1] * r.p]);
        opn[i].push(Math.min(1, r.open));
        tns[i].push(r.tone);
      }
    }
    for (let i = 0; i + 1 < cols.length; i++) {
      for (let j = 0; j + 1 < rows.length; j++) {
        const a = pts[i][j];
        const b = pts[i + 1][j];
        const c = pts[i + 1][j + 1];
        const d = pts[i][j + 1];
        // the split of each quad turns by a seeded coin, so the facets make no ruled pattern
        const turnSplit = h2(i, j, seed + 61) < 0.5;
        soup.tone = tns[i][j];
        if (side > 0) {
          if (turnSplit) soup.quad(a, d, c, b, opn[i][j], opn[i][j + 1], opn[i + 1][j + 1], opn[i + 1][j]);
          else soup.quad(b, a, d, c, opn[i + 1][j], opn[i][j], opn[i][j + 1], opn[i + 1][j + 1]);
        } else if (turnSplit) soup.quad(b, c, d, a, opn[i + 1][j], opn[i + 1][j + 1], opn[i][j + 1], opn[i][j]);
        else soup.quad(a, b, c, d, opn[i][j], opn[i + 1][j], opn[i + 1][j + 1], opn[i][j + 1]);
      }
    }
  }

  // fallen blocks on the sand at the foot
  soup.flip = false;
  const box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  const bp = box.getAttribute('position');
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  for (let i = 0; i < C.fallenBlocks; i++) {
    const side = rnd() < 0.5 ? -1 : 1;
    const sAbs = range(5.5, F.lengthEachSideM);
    const out = C.standOutM + range(1.2, 7.5) * (0.5 + 0.5 * rnd());
    const size = 0.3 + 1.3 * Math.pow(rnd(), 2.2);
    soup.tone = rnd();
    const x = F.gap[0] + F.along[0] * side * sAbs + F.out[0] * out;
    const z = F.gap[1] + F.along[1] * side * sAbs + F.out[1] * out;
    m.compose(
      new THREE.Vector3(x, floorY + size * range(0.05, 0.32), z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(range(-0.5, 0.5), range(0, Math.PI), range(-0.5, 0.5))),
      new THREE.Vector3(size * range(0.8, 1.5), size * range(0.5, 1.0), size * range(0.7, 1.2)),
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
  return soup.build();
}

/** Dunes: [centre x, centre z, length along the crest, width along the wind, height, the way the slip face looks (degrees in x/z)]. */
export const CAMP_DUNES: readonly (readonly [number, number, number, number, number, number])[] = [
  [23.5, 39.5, 15, 7.5, 1.6, 100],
  [31.0, 31.0, 18, 9.0, 2.2, 95],
  [7.5, 41.0, 13, 6.5, 1.2, 110],
  [27.5, 44.6, 9, 5.0, 0.75, 92],
  [0.5, 46.1, 14, 7.0, 1.5, 115],
  [14.5, 47.6, 7, 3.6, 0.42, 105],
  [33.5, 51.5, 10, 5.0, 0.9, 98],
];

/**
 * Dunes on the open sand, clear of the camp's own ground and of the way to the canyon mouth: a long gentle windward
 * side, a soft crest bent back at its ends, a short steep slip face. They throw and take the sun's shadows.
 */
export function buildCampDunes(seed: number): THREE.BufferGeometry {
  const floorY = CAMP_BOUNDS.floorLevel;
  const pos: number[] = [];
  const idx: number[] = [];
  const nu = 56;
  const nv = 28;
  CAMP_DUNES.forEach(([cx, cz, len, wid, hgt, leeDeg], di) => {
    const lee = [Math.cos(leeDeg * DEG2RAD), Math.sin(leeDeg * DEG2RAD)];
    const crest = [-lee[1], lee[0]];
    const base = pos.length / 3;
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const u = (i / nu) * 2 - 1;
        const vv = (j / nv) * 2 - 1;
        const wob = 0.22 * (fbm(u * 1.6 + di * 7, 0.5, seed + 61) - 0.5);
        const vc = 0.28 + 0.42 * u * u + wob;
        const env = Math.pow(Math.max(0, 1 - u * u), 1.25) * (0.8 + 0.4 * fbm(u * 2.2 + 3, di * 1.7, seed + 67));
        let h: number;
        if (vv < vc) {
          const k = Math.max(0, (vv + 1) / (vc + 1));
          h = Math.pow(k, 1.7) * (1 - 0.12 * (1 - k));
        } else {
          h = 1 - sstep(0, 0.42, vv - vc);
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
      const vc = 0.28 + 0.42 * u * u + 0.22 * (fbm(u * 1.6 + di * 7, 0.5, seed + 61) - 0.5);
      const env = Math.pow(Math.max(0, 1 - u * u), 1.25) * (0.8 + 0.4 * fbm(u * 2.2 + 3, di * 1.7, seed + 67));
      out.push([cx + crest[0] * u * len * 0.5 + lee[0] * vc * wid * 0.5, floorY + hgt * env, cz + crest[1] * u * len * 0.5 + lee[1] * vc * wid * 0.5]);
    }
  });
  return out;
}

export const CAMP_TENT_CLOTH = {
  ridgeSagM: 0.13,
  eaveSagM: 0.07,
  roofBellyM: 0.085,
  foldDepthM: 0.03,
  wallFoldM: 0.035,
  wallHeightM: 0.92,
  weaveTilePerM: 0.42,
  /** where the pulled-aside door flap is tied in a bunch (tent's own frame: x across the gable, y up, z out of the door) */
  tieAt: [1.02, -0.38, 0.12] as const,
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
  for (const side of [-1, 1] as const) {
    // roof: u along the ridge, v from ridge down to the eave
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
      off += 0.022 * (fbm(z * 2.3 + side * 9, v * 4.0, seed + 83) - 0.5);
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
  // door gable, left flap: hangs from the roof line, its inner edge near the middle, in long folds
  grid(14, 18, (u, v) => {
    const xTop = -halfW + u * (halfW - 0.02);
    const top = halfH - (Math.abs(xTop) / halfW) * (halfH - eaveY0);
    const xBot = -halfW + u * (halfW - 0.2);
    const x = xTop + (xBot - xTop) * v;
    const y = top + (-halfH - 0.02 - top) * v;
    const fold = (0.03 + 0.05 * u) * v * Math.sin(u * 15 + 1.3 * v) + 0.02 * (fbm(u * 4, v * 5, seed + 103) - 0.5);
    return [x, y, halfD + 0.02 + fold];
  });
  // door gable, right flap: from the roof line it is gathered to the tie, below it the bunch hangs to the sand
  const tie = T.tieAt;
  grid(14, 14, (u, v) => {
    const xTop = 0.03 + u * (halfW - 0.03);
    const top = halfH - (xTop / halfW) * (halfH - eaveY0);
    const k = Math.pow(v, 0.85);
    const xg = tie[0] + (u - 0.5) * 0.2;
    const x = xTop + (xg - xTop) * k;
    const y = top + (tie[1] - top) * k - 0.1 * Math.sin(Math.PI * v) * (1 - u);
    const z = halfD + 0.02 + (tie[2] - 0.02) * k + 0.05 * Math.sin(u * 19) * k;
    return [x, y, z];
  });
  grid(10, 8, (u, v) => {
    const a = (u - 0.5) * Math.PI * 1.5;
    const r = 0.1 + 0.07 * v + 0.022 * Math.sin(u * 23);
    const x = tie[0] + Math.sin(a) * r + 0.05 * v;
    const y = tie[1] + (-halfH - 0.02 - tie[1]) * v;
    const z = halfD + tie[2] - 0.04 + Math.cos(a) * r * 0.75;
    return [x, y, z];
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
    const foot = 1 - sstep(0.0, 0.75, up);
    const run = vnoise((x + z) * 2.6, 3.3, seed + 71);
    const streak = sstep(0.5, 0.85, run) * (0.35 + 0.65 * vnoise((x + z) * 2.6, up * 0.9, seed + 73));
    const blotch = fbm(x * 0.9 + 4, (z + up) * 0.9, seed + 79);
    const dirt = Math.min(1, 0.55 * foot + 0.3 * streak + 0.42 * sstep(0.45, 0.8, blotch));
    col[i * 3] = 1 - 0.36 * dirt;
    col[i * 3 + 1] = 1 - 0.43 * dirt;
    col[i * 3 + 2] = 1 - 0.52 * dirt;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}
