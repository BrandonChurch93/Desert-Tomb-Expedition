// Procedural Three.js geometry builder for Area 8 (The burial chamber).
// Matches world/layout.json Area 8 bounds, world/inventory.json props, and approved keys S10, S11, T-F.
// 100% deterministic via SeededRandom; zero external URLs; staging in code (stand-in).

import * as THREE from 'three';
import { createSoftMoteGeometry } from '../shared/softMotes';
import { SeededRandom } from '../../core/random';
import type { BurialMaterials } from './materials';
import {
  BURIAL_AREA_ID,
  BURIAL_BOUNDS,
  BURIAL_BRAZIERS,
  BURIAL_CANOPIC_JARS,
  BURIAL_CHESTS,
  BURIAL_DAIS,
  BURIAL_DARK_HEAPS,
  BURIAL_DOORWAY,
  BURIAL_FIRE_TROUGHS,
  BURIAL_MASK,
  BURIAL_SARCOPHAGUS,
  BURIAL_SUN_DISCS,
  BURIAL_TIER_CONFIG,
  BURIAL_UNIT,
  BURIAL_WALL_TORCH_HOLDER,
  type BurialTier,
} from './spec';

const DEG2RAD = Math.PI / 180;

export interface GeometryPart {
  readonly geometry: THREE.BufferGeometry;
  readonly matrix?: THREE.Matrix4;
}

export interface FlameTongueSeed {
  readonly baseX: number;
  readonly baseY: number;
  readonly baseZ: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly scaleZ: number;
  readonly phase: number;
  readonly speed: number;
}

export interface DustMoteSeed {
  readonly baseX: number;
  readonly baseY: number;
  readonly baseZ: number;
  readonly size: number;
  readonly phase: number;
  readonly speed: number;
}

export interface BurialBuiltGeometry {
  readonly meshes: THREE.Mesh[];
  readonly sarcophagusLid: THREE.Group;
  readonly maskGroup: THREE.Group;
  readonly flameCoresMesh: THREE.InstancedMesh;
  readonly flameOuterMesh: THREE.InstancedMesh;
  readonly flameSeeds: FlameTongueSeed[];
  readonly dustMotesMesh: THREE.InstancedMesh;
  readonly dustMoteSeeds: DustMoteSeed[];
  readonly ceilingSmokeMesh: THREE.Mesh;
  readonly sandVentTrickleMesh: THREE.Mesh;
  readonly disposables: Array<{ dispose(): void }>;
}

export function makeTransform(
  px: number,
  py: number,
  pz: number,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): THREE.Matrix4 {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  m.compose(new THREE.Vector3(px, py, pz), q, new THREE.Vector3(sx, sy, sz));
  return m;
}

export function countGeometryTriangles(geom: THREE.BufferGeometry): number {
  if (geom.index) return Math.floor(geom.index.count / 3);
  const pos = geom.attributes.position;
  return pos ? Math.floor(pos.count / 3) : 0;
}

/** Merges multiple indexed or non-indexed BufferGeometries into one clean BufferGeometry and disposes sources. */
export function mergeGeometryParts(parts: readonly GeometryPart[]): THREE.BufferGeometry {
  const prepared: THREE.BufferGeometry[] = [];
  let totalVerts = 0;

  for (const part of parts) {
    const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    if (part.matrix) {
      g.applyMatrix4(part.matrix);
    }
    if (!g.attributes.normal) {
      g.computeVertexNormals();
    }
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    totalVerts += g.attributes.position.count;
    prepared.push(g);
    part.geometry.dispose();
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let vOffset = 0;
  for (const g of prepared) {
    const pos = g.attributes.position as THREE.BufferAttribute;
    const norm = g.attributes.normal as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const count = pos.count;

    positions.set(pos.array as Float32Array, vOffset * 3);
    normals.set(norm.array as Float32Array, vOffset * 3);
    uvs.set(uv.array as Float32Array, vOffset * 2);
    vOffset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

function tagMesh<T extends THREE.Mesh>(
  mesh: T,
  name: string,
  extra: Record<string, unknown> = {},
): T {
  mesh.name = name;
  mesh.userData = {
    isStandIn: true,
    standin: true,
    unit: BURIAL_UNIT,
    areaId: BURIAL_AREA_ID,
    ...extra,
  };
  return mesh;
}

/** Builds the hero life-size gold burial mask (T-F / S11) centered at local origin, lying face-up (+y). */
function buildHeroMaskGroup(
  materials: BurialMaterials,
  radSegs: number,
  disposables: Array<{ dispose(): void }>,
): { group: THREE.Group; meshes: THREE.Mesh[] } {
  const group = new THREE.Group();
  group.name = 'burial_hero_gold_mask';
  group.position.set(BURIAL_MASK.centre[0], BURIAL_MASK.centre[1], BURIAL_MASK.centre[2]);
  group.userData = {
    isStandIn: true,
    standin: true,
    unit: BURIAL_UNIT,
    areaId: BURIAL_AREA_ID,
    kind: 'hero_prop',
    moves: true,
  };

  const goldParts: GeometryPart[] = [];
  const lapisParts: GeometryPart[] = [];
  const turqParts: GeometryPart[] = [];
  const carnParts: GeometryPart[] = [];
  const obsParts: GeometryPart[] = [];

  // Mask lies face-up (+y), crown toward -z (head end of sarcophagus), collar toward +z (chest)
  // 1. Sculpted gold face oval + chin + cheekbones + brow band + nose + lips + ears
  goldParts.push({
    geometry: new THREE.SphereGeometry(0.102, radSegs, Math.max(8, Math.floor(radSegs * 0.7))),
    matrix: makeTransform(0, 0.015, -0.025, 0, 0, 0, 0.92, 0.72, 1.18),
  });
  // Brow diadem band
  goldParts.push({
    geometry: new THREE.CylinderGeometry(0.098, 0.1, 0.036, radSegs, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
    matrix: makeTransform(0, 0.032, -0.085, Math.PI / 2, 0, 0),
  });
  // Raised 5-point gold star on the brow (distinctive emblem in T-F / S11)
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    goldParts.push({
      geometry: new THREE.ConeGeometry(0.008, 0.026, 4),
      matrix: makeTransform(
        Math.cos(a) * 0.011,
        0.095,
        -0.088 + Math.sin(a) * 0.011,
        Math.PI / 2,
        -a,
        0,
      ),
    });
  }
  // Sculpted nose bridge & tip
  goldParts.push({
    geometry: new THREE.BoxGeometry(0.022, 0.024, 0.056),
    matrix: makeTransform(0, 0.088, -0.02, 0.18, 0, 0),
  });
  // Lips (upper + lower)
  goldParts.push({
    geometry: new THREE.CapsuleGeometry(0.008, 0.028, 4, 6),
    matrix: makeTransform(0, 0.072, 0.032, 0, 0, Math.PI / 2),
  });
  goldParts.push({
    geometry: new THREE.CapsuleGeometry(0.007, 0.022, 4, 6),
    matrix: makeTransform(0, 0.068, 0.044, 0, 0, Math.PI / 2),
  });
  // Neck cylinder
  goldParts.push({
    geometry: new THREE.CylinderGeometry(0.068, 0.076, 0.068, radSegs),
    matrix: makeTransform(0, 0.01, 0.095, Math.PI / 2, 0, 0),
  });
  // Ears
  for (const s of [-1, 1]) {
    goldParts.push({
      geometry: new THREE.TorusGeometry(0.018, 0.006, 5, 8, Math.PI * 1.4),
      matrix: makeTransform(s * 0.094, 0.038, -0.02, 0, s * 0.3, s * Math.PI * 0.5),
    });
  }

  // Eyes: lapis-blue eyeliner + arched eyebrows + obsidian pupils
  for (const s of [-1, 1]) {
    // Eyebrow
    lapisParts.push({
      geometry: new THREE.BoxGeometry(0.038, 0.008, 0.009),
      matrix: makeTransform(s * 0.036, 0.084, -0.055, 0, s * 0.14, -s * 0.22),
    });
    // Eyeliner rim
    lapisParts.push({
      geometry: new THREE.TorusGeometry(0.014, 0.004, 5, 8),
      matrix: makeTransform(s * 0.035, 0.08, -0.036, Math.PI / 2, 0, 0, 1.25, 0.72, 1.0),
    });
    // Obsidian pupil
    obsParts.push({
      geometry: new THREE.SphereGeometry(0.008, 6, 5),
      matrix: makeTransform(s * 0.035, 0.082, -0.036, 0, 0, 0, 1.0, 0.55, 0.9),
    });
  }

  // 2. Checkered lapis-blue, obsidian, and gold star headdress dome & side lappets
  goldParts.push({
    geometry: new THREE.SphereGeometry(0.132, radSegs, Math.max(7, Math.floor(radSegs * 0.6)), 0, Math.PI * 2, 0, Math.PI * 0.65),
    matrix: makeTransform(0, -0.005, -0.075, -Math.PI * 0.52, 0, 0, 1.05, 1.08, 0.88),
  });
  // Checkered lapis & obsidian inlaid tiles wrapping the headdress crown and sides
  const rings = 4;
  const cols = 10;
  for (let r = 0; r < rings; r++) {
    const zOff = -0.175 + r * 0.034;
    const rad = 0.112 + r * 0.008;
    for (let c = 0; c < cols; c++) {
      const ang = -Math.PI * 0.15 + (c / (cols - 1)) * Math.PI * 1.3;
      const tx = Math.cos(ang) * rad;
      const ty = Math.sin(ang) * rad * 0.76 - 0.005;
      const tilePart: GeometryPart = {
        geometry: new THREE.BoxGeometry(0.024, 0.012, 0.026),
        matrix: makeTransform(tx, ty, zOff, 0, 0, ang - Math.PI / 2),
      };
      if ((r + c) % 5 === 2) {
        obsParts.push(tilePart);
      } else {
        lapisParts.push(tilePart);
      }
    }
  }

  // 3. Twin beaded gold-and-lapis side tassels flanking the face & neck
  for (const s of [-1, 1]) {
    for (let strand = 0; strand < 3; strand++) {
      const sx = s * (0.088 + strand * 0.014);
      const sy = 0.044 - strand * 0.008;
      // Gold tubular segments
      goldParts.push({
        geometry: new THREE.CylinderGeometry(0.005, 0.005, 0.115, 6),
        matrix: makeTransform(sx, sy, 0.055, Math.PI / 2, 0, 0),
      });
      // Lapis spacer beads along each tassel
      for (let b = 0; b < 3; b++) {
        lapisParts.push({
          geometry: new THREE.SphereGeometry(0.0068, 6, 5),
          matrix: makeTransform(sx, sy, 0.015 + b * 0.045),
        });
      }
    }
  }

  // 4. Broad semicircular pectoral collar inlaid with turquoise, lapis, and carnelian bands
  goldParts.push({
    geometry: new THREE.RingGeometry(0.068, 0.172, Math.max(14, radSegs * 2), 1, -Math.PI * 0.92, Math.PI * 0.84),
    matrix: makeTransform(0, 0.036, 0.088, -Math.PI / 2, 0, 0),
  });
  // Raised gold outer collar rim
  goldParts.push({
    geometry: new THREE.TorusGeometry(0.172, 0.008, 6, Math.max(14, radSegs * 2), Math.PI * 0.84),
    matrix: makeTransform(0, 0.038, 0.088, Math.PI / 2, 0, 0.08 * Math.PI),
  });
  // Concentric inlaid stone petals along the collar
  const inlaySteps = 15;
  for (let i = 0; i < inlaySteps; i++) {
    const ang = 0.12 * Math.PI + (i / (inlaySteps - 1)) * 0.76 * Math.PI;
    // Inner turquoise row
    turqParts.push({
      geometry: new THREE.BoxGeometry(0.014, 0.008, 0.024),
      matrix: makeTransform(Math.cos(ang) * 0.098, 0.041, 0.088 + Math.sin(ang) * 0.098, 0, -ang + Math.PI / 2, 0),
    });
    // Middle lapis & carnelian alternating row
    const midPart: GeometryPart = {
      geometry: new THREE.BoxGeometry(0.016, 0.008, 0.028),
      matrix: makeTransform(Math.cos(ang) * 0.132, 0.041, 0.088 + Math.sin(ang) * 0.132, 0, -ang + Math.PI / 2, 0),
    };
    if (i % 3 === 1) {
      carnParts.push(midPart);
    } else {
      lapisParts.push(midPart);
    }
    // Outer teardrop accents
    const outerPart: GeometryPart = {
      geometry: new THREE.BoxGeometry(0.015, 0.008, 0.022),
      matrix: makeTransform(Math.cos(ang) * 0.156, 0.041, 0.088 + Math.sin(ang) * 0.156, 0, -ang + Math.PI / 2, 0),
    };
    if (i % 2 === 0) {
      turqParts.push(outerPart);
    } else {
      carnParts.push(outerPart);
    }
  }

  const meshes: THREE.Mesh[] = [];
  const addPartMesh = (
    parts: GeometryPart[],
    mat: THREE.Material,
    name: string,
  ): void => {
    const geom = mergeGeometryParts(parts);
    disposables.push(geom);
    const mesh = tagMesh(new THREE.Mesh(geom, mat), name, { kind: 'hero_mask', moves: true });
    group.add(mesh);
    meshes.push(mesh);
  };

  addPartMesh(goldParts, materials.maskGold, 'burial_mask_gold');
  addPartMesh(lapisParts, materials.lapisInlay, 'burial_mask_lapis');
  addPartMesh(turqParts, materials.turquoiseInlay, 'burial_mask_turquoise');
  addPartMesh(carnParts, materials.carnelianInlay, 'burial_mask_carnelian');
  addPartMesh(obsParts, materials.obsidianInlay, 'burial_mask_obsidian');

  return { group, meshes };
}

export function buildBurialGeometry(
  materials: BurialMaterials,
  rng: SeededRandom,
  tier: BurialTier,
): BurialBuiltGeometry {
  const cfg = BURIAL_TIER_CONFIG[tier];
  const meshes: THREE.Mesh[] = [];
  const disposables: Array<{ dispose(): void }> = [];

  const registerMesh = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    name: string,
    extra: Record<string, unknown> = {},
  ): THREE.Mesh => {
    disposables.push(geometry);
    const mesh = tagMesh(new THREE.Mesh(geometry, material), name, extra);
    meshes.push(mesh);
    return mesh;
  };

  // 1. Burial chamber floor (exact Area 8 bounds: x [-3.125, 3.125], top y = -3.5, z [-112.5, -105.0])
  {
    const floorGeom = mergeGeometryParts([
      {
        geometry: new THREE.BoxGeometry(BURIAL_BOUNDS.widthX, 0.375, BURIAL_BOUNDS.lengthZ),
        matrix: makeTransform(0, -3.6875, BURIAL_BOUNDS.centreZ),
      },
    ]);
    registerMesh(floorGeom, materials.sandstoneFloor, 'burial_floor_sandstone', { kind: 'floor' });
  }

  // 2. Floor grit / scattered stone debris (InstancedMesh)
  {
    const gritStream = rng.stream('burial.grit');
    const gritGeom = new THREE.DodecahedronGeometry(0.032, 0);
    disposables.push(gritGeom);
    const gritMesh = tagMesh(
      new THREE.InstancedMesh(gritGeom, materials.darkDoorJamb, cfg.gritCount),
      'burial_floor_grit',
      { kind: 'debris' },
    );
    for (let i = 0; i < cfg.gritCount; i++) {
      const gx = gritStream.range(-2.95, 2.95);
      const gz = gritStream.range(-112.1, -105.2);
      const sx = gritStream.range(0.5, 1.8);
      const sy = gritStream.range(0.25, 0.65);
      const sz = gritStream.range(0.5, 1.8);
      const ry = gritStream.range(0, Math.PI * 2);
      // Avoid clipping through raised dais
      const onDais = Math.abs(gx) < 1.92 && gz < -107.45 && gz > -111.8;
      const gy = onDais ? BURIAL_DAIS.platformTopY + 0.01 : BURIAL_BOUNDS.floorY + 0.012;
      gritMesh.setMatrixAt(i, makeTransform(gx, gy, gz, 0, ry, 0, sx, sy, sz));
    }
    gritMesh.instanceMatrix.needsUpdate = true;
    meshes.push(gritMesh);
  }

  // 3. Hammered gold sheet walls (left, right, back, and near wall framing the doorway)
  {
    const wallParts: GeometryPart[] = [
      // Left gold wall (inner face x = -3.125)
      {
        geometry: new THREE.BoxGeometry(0.625, BURIAL_BOUNDS.heightY, BURIAL_BOUNDS.lengthZ),
        matrix: makeTransform(-3.4375, BURIAL_BOUNDS.centreY, BURIAL_BOUNDS.centreZ),
      },
      // Right gold wall (inner face x = 3.125)
      {
        geometry: new THREE.BoxGeometry(0.625, BURIAL_BOUNDS.heightY, BURIAL_BOUNDS.lengthZ),
        matrix: makeTransform(3.4375, BURIAL_BOUNDS.centreY, BURIAL_BOUNDS.centreZ),
      },
      // Back gold wall (inner face z = -112.5)
      {
        geometry: new THREE.BoxGeometry(BURIAL_BOUNDS.widthX, BURIAL_BOUNDS.heightY, 0.625),
        matrix: makeTransform(0, BURIAL_BOUNDS.centreY, -112.8125),
      },
      // Near wall left of doorway
      {
        geometry: new THREE.BoxGeometry(2.025, BURIAL_BOUNDS.heightY, 0.04),
        matrix: makeTransform(-2.1125, BURIAL_BOUNDS.centreY, -104.98),
      },
      // Near wall right of doorway
      {
        geometry: new THREE.BoxGeometry(2.025, BURIAL_BOUNDS.heightY, 0.04),
        matrix: makeTransform(2.1125, BURIAL_BOUNDS.centreY, -104.98),
      },
      // Near wall over doorway
      {
        geometry: new THREE.BoxGeometry(BURIAL_DOORWAY.width, 1.6, 0.04),
        matrix: makeTransform(0, -0.1, -104.98),
      },
    ];
    registerMesh(mergeGeometryParts(wallParts), materials.goldWall, 'burial_walls_gold', {
      kind: 'wall',
    });
  }

  // 4. Three sculpted rayed sun discs on back, left, and right gold walls
  {
    const discParts: GeometryPart[] = [];
    for (const disc of BURIAL_SUN_DISCS) {
      const baseM = makeTransform(disc.pos[0], disc.pos[1], disc.pos[2], 0, disc.rotY, 0);
      // Outer stepped ring
      const ringM = baseM.clone().multiply(makeTransform(0, 0, 0.02));
      discParts.push({
        geometry: new THREE.TorusGeometry(disc.radius, 0.036, 6, cfg.radialSegments * 2),
        matrix: ringM,
      });
      // Domed central gold boss
      const bossM = baseM.clone().multiply(makeTransform(0, 0, 0.01, 0, 0, 0, 1, 1, 0.35));
      discParts.push({
        geometry: new THREE.SphereGeometry(disc.radius * 0.88, cfg.radialSegments, Math.max(6, Math.floor(cfg.radialSegments * 0.6))),
        matrix: bossM,
      });
      // 24 alternating long and short radiating gold rays
      const rayCount = 24;
      for (let i = 0; i < rayCount; i++) {
        const ang = (i / rayCount) * Math.PI * 2;
        const isLong = i % 2 === 0;
        const rayLen = isLong ? 0.48 : 0.32;
        const dist = disc.radius + rayLen * 0.52;
        const rayM = baseM
          .clone()
          .multiply(
            makeTransform(
              Math.cos(ang) * dist,
              Math.sin(ang) * dist,
              0.018,
              0,
              0,
              ang - Math.PI / 2,
            ),
          );
        discParts.push({
          geometry: new THREE.ConeGeometry(isLong ? 0.032 : 0.022, rayLen, 4),
          matrix: rayM,
        });
      }
    }
    registerMesh(mergeGeometryParts(discParts), materials.sunDiscGold, 'burial_sun_discs', {
      kind: 'prop',
    });
  }

  // 5. Vaulted deep-blue star ceiling + star frieze band round the wall top
  {
    const ceilParts: GeometryPart[] = [];
    // Flat outer ceiling cap matching Area 8 layout top (y = 0.7..1.0)
    ceilParts.push({
      geometry: new THREE.BoxGeometry(BURIAL_BOUNDS.widthX, 0.3, BURIAL_BOUNDS.lengthZ),
      matrix: makeTransform(0, 0.85, BURIAL_BOUNDS.centreZ),
    });
    // Vaulted barrel arch underside spanning inside x in [-3.125, 3.125], rising from y = -0.50 at walls to y = 0.68 at crown
    const segs = cfg.vaultSegments;
    const halfW = BURIAL_BOUNDS.widthX * 0.5 - 0.05;
    const springY = -0.5;
    const riseY = 1.18;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI;
      const a1 = ((i + 1) / segs) * Math.PI;
      const x0 = -Math.cos(a0) * halfW;
      const y0 = springY + Math.sin(a0) * riseY;
      const x1 = -Math.cos(a1) * halfW;
      const y1 = springY + Math.sin(a1) * riseY;
      const mx = (x0 + x1) * 0.5;
      const my = (y0 + y1) * 0.5;
      const chord = Math.hypot(x1 - x0, y1 - y0) + 0.03;
      const tilt = Math.atan2(y1 - y0, x1 - x0);
      ceilParts.push({
        geometry: new THREE.BoxGeometry(chord, 0.08, BURIAL_BOUNDS.lengthZ - 0.04),
        matrix: makeTransform(mx, my, BURIAL_BOUNDS.centreZ, 0, 0, tilt),
      });
    }
    // Star frieze band round back, left, and right walls at y = -0.625, height 0.25
    ceilParts.push({
      geometry: new THREE.BoxGeometry(BURIAL_BOUNDS.widthX - 0.04, 0.25, 0.035),
      matrix: makeTransform(0, -0.625, -112.482),
    });
    ceilParts.push({
      geometry: new THREE.BoxGeometry(0.035, 0.25, BURIAL_BOUNDS.lengthZ - 0.04),
      matrix: makeTransform(-3.108, -0.625, BURIAL_BOUNDS.centreZ),
    });
    ceilParts.push({
      geometry: new THREE.BoxGeometry(0.035, 0.25, BURIAL_BOUNDS.lengthZ - 0.04),
      matrix: makeTransform(3.108, -0.625, BURIAL_BOUNDS.centreZ),
    });
    registerMesh(
      mergeGeometryParts(ceilParts),
      materials.starCeiling,
      'burial_star_ceiling_and_band',
      { kind: 'ceiling' },
    );
  }

  // 6. Hieroglyph carved stone borders, vault ribs, and upper cornice sand vents
  {
    const hieroParts: GeometryPart[] = [];
    // Lower hieroglyph carved dado strips along left, right, and back walls
    hieroParts.push({
      geometry: new THREE.BoxGeometry(0.06, 0.42, BURIAL_BOUNDS.lengthZ - 0.06),
      matrix: makeTransform(-3.095, -3.29, BURIAL_BOUNDS.centreZ),
    });
    hieroParts.push({
      geometry: new THREE.BoxGeometry(0.06, 0.42, BURIAL_BOUNDS.lengthZ - 0.06),
      matrix: makeTransform(3.095, -3.29, BURIAL_BOUNDS.centreZ),
    });
    hieroParts.push({
      geometry: new THREE.BoxGeometry(BURIAL_BOUNDS.widthX - 0.06, 0.42, 0.06),
      matrix: makeTransform(0, -3.29, -112.47),
    });
    // Upper cornice ledges with recessed sand vents along both side walls (y ≈ -0.46)
    for (const side of [-1, 1]) {
      const cx = side * 3.04;
      // Cornice beam segments leaving 4 visible sand-vent slots per side
      const ventZs = [-106.1, -107.85, -109.6, -111.35];
      for (const vz of ventZs) {
        // Vent frame hood & sill
        hieroParts.push({
          geometry: new THREE.BoxGeometry(0.16, 0.07, 0.62),
          matrix: makeTransform(cx, -0.38, vz),
        });
        hieroParts.push({
          geometry: new THREE.BoxGeometry(0.16, 0.06, 0.62),
          matrix: makeTransform(cx, -0.52, vz),
        });
        // Flanking vent cheek blocks
        hieroParts.push({
          geometry: new THREE.BoxGeometry(0.14, 0.14, 0.1),
          matrix: makeTransform(cx, -0.45, vz - 0.26),
        });
        hieroParts.push({
          geometry: new THREE.BoxGeometry(0.14, 0.14, 0.1),
          matrix: makeTransform(cx, -0.45, vz + 0.26),
        });
      }
    }
    // Two transverse carved sandstone vault arch ribs framing the ceiling
    for (const rz of [-107.2, -110.4]) {
      for (let i = 0; i < 6; i++) {
        const a0 = (i / 6) * Math.PI;
        const a1 = ((i + 1) / 6) * Math.PI;
        const x0 = -Math.cos(a0) * 3.05;
        const y0 = -0.48 + Math.sin(a0) * 1.12;
        const x1 = -Math.cos(a1) * 3.05;
        const y1 = -0.48 + Math.sin(a1) * 1.12;
        const chord = Math.hypot(x1 - x0, y1 - y0) + 0.04;
        const tilt = Math.atan2(y1 - y0, x1 - x0);
        hieroParts.push({
          geometry: new THREE.BoxGeometry(chord, 0.14, 0.24),
          matrix: makeTransform((x0 + x1) * 0.5, (y0 + y1) * 0.5, rz, 0, 0, tilt),
        });
      }
    }
    registerMesh(mergeGeometryParts(hieroParts), materials.hieroglyphStone, 'burial_hieroglyph_stone', {
      kind: 'architecture',
    });
  }

  // 7. Dark carved doorway jambs & lintel at z = -105.0
  {
    const jambParts: GeometryPart[] = [
      {
        geometry: new THREE.BoxGeometry(0.32, BURIAL_DOORWAY.height, 0.42),
        matrix: makeTransform(-BURIAL_DOORWAY.halfWidth - 0.16, BURIAL_DOORWAY.centre[1], -105.08),
      },
      {
        geometry: new THREE.BoxGeometry(0.32, BURIAL_DOORWAY.height, 0.42),
        matrix: makeTransform(BURIAL_DOORWAY.halfWidth + 0.16, BURIAL_DOORWAY.centre[1], -105.08),
      },
      {
        geometry: new THREE.BoxGeometry(BURIAL_DOORWAY.width + 0.64, 0.32, 0.44),
        matrix: makeTransform(0, BURIAL_DOORWAY.topY + 0.16, -105.08),
      },
    ];
    registerMesh(mergeGeometryParts(jambParts), materials.darkDoorJamb, 'burial_door_jambs', {
      kind: 'doorway',
    });
  }

  // 8. Fine sand vent trickles along upper cornice vents
  let sandVentTrickleMesh: THREE.Mesh;
  {
    const trickleParts: GeometryPart[] = [];
    const ventZs = [-106.1, -107.85, -109.6, -111.35];
    for (const side of [-1, 1]) {
      for (const vz of ventZs) {
        trickleParts.push({
          geometry: new THREE.ConeGeometry(0.06, 2.8, 5, 1, true),
          matrix: makeTransform(side * 3.0, -1.92, vz),
        });
      }
    }
    sandVentTrickleMesh = registerMesh(
      mergeGeometryParts(trickleParts),
      materials.sandVentTrickle,
      'burial_sand_vents_trickle',
      { kind: 'effect', partId: 'burial.sand-vents-trickle' },
    );
    sandVentTrickleMesh.renderOrder = 4;
  }

  // 9. Stepped dais (upper platform + lower step) & stone fire troughs
  {
    const daisParts: GeometryPart[] = [
      // Upper dais platform
      {
        geometry: new THREE.BoxGeometry(
          BURIAL_DAIS.platformSize[0],
          BURIAL_DAIS.platformSize[1],
          BURIAL_DAIS.platformSize[2],
        ),
        matrix: makeTransform(
          BURIAL_DAIS.platformCentre[0],
          BURIAL_DAIS.platformCentre[1],
          BURIAL_DAIS.platformCentre[2],
        ),
      },
      // Lower front step
      {
        geometry: new THREE.BoxGeometry(
          BURIAL_DAIS.lowerStepSize[0],
          BURIAL_DAIS.lowerStepSize[1],
          BURIAL_DAIS.lowerStepSize[2],
        ),
        matrix: makeTransform(
          BURIAL_DAIS.lowerStepCentre[0],
          BURIAL_DAIS.lowerStepCentre[1],
          BURIAL_DAIS.lowerStepCentre[2],
        ),
      },
    ];

    // Helper to build recessed stone fire trough curbs
    const addTrough = (cx: number, cy: number, cz: number, sx: number, sy: number, sz: number): void => {
      const curb = 0.09;
      // Floor of trough
      daisParts.push({
        geometry: new THREE.BoxGeometry(sx, sy * 0.45, sz),
        matrix: makeTransform(cx, cy - sy * 0.275, cz),
      });
      // Left & right walls (along Z) or front & back walls (along X)
      if (sx > sz) {
        // Long along X (back wall channel)
        daisParts.push({
          geometry: new THREE.BoxGeometry(sx, sy, curb),
          matrix: makeTransform(cx, cy, cz + sz * 0.5 - curb * 0.5),
        });
        daisParts.push({
          geometry: new THREE.BoxGeometry(sx, sy, curb),
          matrix: makeTransform(cx, cy, cz - sz * 0.5 + curb * 0.5),
        });
      } else {
        // Long along Z (left & right short troughs)
        daisParts.push({
          geometry: new THREE.BoxGeometry(curb, sy, sz),
          matrix: makeTransform(cx - sx * 0.5 + curb * 0.5, cy, cz),
        });
        daisParts.push({
          geometry: new THREE.BoxGeometry(curb, sy, sz),
          matrix: makeTransform(cx + sx * 0.5 - curb * 0.5, cy, cz),
        });
        daisParts.push({
          geometry: new THREE.BoxGeometry(sx, sy, curb),
          matrix: makeTransform(cx, cy, cz + sz * 0.5 - curb * 0.5),
        });
        daisParts.push({
          geometry: new THREE.BoxGeometry(sx, sy, curb),
          matrix: makeTransform(cx, cy, cz - sz * 0.5 + curb * 0.5),
        });
      }
    };

    const bc = BURIAL_FIRE_TROUGHS.backChannel;
    addTrough(bc.centre[0], bc.centre[1], bc.centre[2], bc.size[0], bc.size[1], bc.size[2]);
    const lt = BURIAL_FIRE_TROUGHS.leftShort;
    addTrough(lt.centre[0], lt.centre[1], lt.centre[2], lt.size[0], lt.size[1], lt.size[2]);
    const rt = BURIAL_FIRE_TROUGHS.rightShort;
    addTrough(rt.centre[0], rt.centre[1], rt.centre[2], rt.size[0], rt.size[1], rt.size[2]);

    registerMesh(mergeGeometryParts(daisParts), materials.daisStone, 'burial_dais_stone', {
      kind: 'platform',
    });
  }

  // 10. Hollow carved black speckled granite sarcophagus box
  {
    const [bx, by, bz] = BURIAL_SARCOPHAGUS.boxCentre;
    const [sx, sy, sz] = BURIAL_SARCOPHAGUS.boxSize;
    const wt = BURIAL_SARCOPHAGUS.wallThickness;
    const bt = BURIAL_SARCOPHAGUS.bottomThickness;
    const boxParts: GeometryPart[] = [
      // Bottom floor slab
      {
        geometry: new THREE.BoxGeometry(sx, bt, sz),
        matrix: makeTransform(bx, by - sy * 0.5 + bt * 0.5, bz),
      },
      // Left granite wall
      {
        geometry: new THREE.BoxGeometry(wt, sy, sz),
        matrix: makeTransform(bx - sx * 0.5 + wt * 0.5, by, bz),
      },
      // Right granite wall
      {
        geometry: new THREE.BoxGeometry(wt, sy, sz),
        matrix: makeTransform(bx + sx * 0.5 - wt * 0.5, by, bz),
      },
      // Head end wall (-z)
      {
        geometry: new THREE.BoxGeometry(sx - wt * 2, sy, wt),
        matrix: makeTransform(bx, by, bz - sz * 0.5 + wt * 0.5),
      },
      // Foot end wall (+z)
      {
        geometry: new THREE.BoxGeometry(sx - wt * 2, sy, wt),
        matrix: makeTransform(bx, by, bz + sz * 0.5 - wt * 0.5),
      },
      // Stepped base plinth molding
      {
        geometry: new THREE.BoxGeometry(sx + 0.1, 0.09, sz + 0.1),
        matrix: makeTransform(bx, by - sy * 0.5 + 0.045, bz),
      },
    ];
    registerMesh(
      mergeGeometryParts(boxParts),
      materials.graniteSarcophagus,
      'burial_sarcophagus_box',
      { kind: 'sarcophagus' },
    );
  }

  // 11. Sliding granite sarcophagus lid (Group at rest centre; slides along +x, never falls)
  const sarcophagusLid = new THREE.Group();
  sarcophagusLid.name = 'burial_sarcophagus_lid_group';
  sarcophagusLid.position.set(
    BURIAL_SARCOPHAGUS.lidRestCentre[0],
    BURIAL_SARCOPHAGUS.lidRestCentre[1],
    BURIAL_SARCOPHAGUS.lidRestCentre[2],
  );
  sarcophagusLid.userData = {
    isStandIn: true,
    standin: true,
    unit: BURIAL_UNIT,
    areaId: BURIAL_AREA_ID,
    kind: 'sarcophagus_lid',
    moves: true,
  };
  {
    const [lx, ly, lz] = BURIAL_SARCOPHAGUS.lidSize;
    const lidParts: GeometryPart[] = [
      // Main lower slab
      {
        geometry: new THREE.BoxGeometry(lx, ly * 0.65, lz),
        matrix: makeTransform(0, -ly * 0.175, 0),
      },
      // Beveled upper crown
      {
        geometry: new THREE.BoxGeometry(lx - 0.14, ly * 0.35, lz - 0.14),
        matrix: makeTransform(0, ly * 0.325, 0),
      },
    ];
    const lidGeom = mergeGeometryParts(lidParts);
    disposables.push(lidGeom);
    const lidMesh = tagMesh(new THREE.Mesh(lidGeom, materials.graniteLid), 'burial_sarcophagus_lid', {
      kind: 'sarcophagus_lid',
      moves: true,
    });
    sarcophagusLid.add(lidMesh);
    meshes.push(lidMesh);
  }

  // 12. Keyhole lock escutcheon at the foot of the sarcophagus
  {
    const [kx, ky, kz] = BURIAL_SARCOPHAGUS.lockCentre;
    const lockParts: GeometryPart[] = [
      // Outer stepped bronze backplate
      {
        geometry: new THREE.BoxGeometry(0.16, 0.16, 0.022),
        matrix: makeTransform(kx, ky, kz),
      },
      // Raised inner face plate
      {
        geometry: new THREE.BoxGeometry(0.128, 0.128, 0.018),
        matrix: makeTransform(kx, ky, kz + 0.010),
      },
      // Beveled top & bottom molding strips catching warm firelight from below and above
      {
        geometry: new THREE.BoxGeometry(0.152, 0.014, 0.018),
        matrix: makeTransform(kx, ky + 0.072, kz + 0.011, -0.35, 0, 0),
      },
      {
        geometry: new THREE.BoxGeometry(0.152, 0.014, 0.018),
        matrix: makeTransform(kx, ky - 0.072, kz + 0.011, 0.35, 0, 0),
      },
      // Beveled left & right molding strips catching flanking trough firelight
      {
        geometry: new THREE.BoxGeometry(0.014, 0.152, 0.018),
        matrix: makeTransform(kx - 0.072, ky, kz + 0.011, 0, 0.35, 0),
      },
      {
        geometry: new THREE.BoxGeometry(0.014, 0.152, 0.018),
        matrix: makeTransform(kx + 0.072, ky, kz + 0.011, 0, -0.35, 0),
      },
      // Tapered circular keyhole boss
      {
        geometry: new THREE.CylinderGeometry(0.026, 0.036, 0.024, 12),
        matrix: makeTransform(kx, ky + 0.006, kz + 0.020, Math.PI / 2, 0, 0),
      },
    ];
    registerMesh(mergeGeometryParts(lockParts), materials.patinatedBronze, 'burial_sarcophagus_lock', {
      kind: 'lock',
    });
  }

  // 13. Wrapped linen body resting inside the hollow sarcophagus
  {
    const bodyParts: GeometryPart[] = [
      // Linen pillow/cushion under the head
      {
        geometry: new THREE.BoxGeometry(0.68, 0.14, 0.62),
        matrix: makeTransform(0, -2.76, -111.15),
      },
      // Wrapped torso
      {
        geometry: new THREE.CylinderGeometry(0.24, 0.2, 0.92, cfg.radialSegments),
        matrix: makeTransform(0, -2.68, -110.42, Math.PI / 2, 0, 0, 1.15, 1.0, 0.62),
      },
      // Wrapped legs
      {
        geometry: new THREE.CylinderGeometry(0.19, 0.13, 0.85, cfg.radialSegments),
        matrix: makeTransform(0, -2.71, -109.56, Math.PI / 2, 0, 0, 1.05, 1.0, 0.58),
      },
    ];
    registerMesh(mergeGeometryParts(bodyParts), materials.agedLinen, 'burial_wrapped_body', {
      kind: 'prop',
    });
  }

  // 14. Dried flower garlands & bead strings draped on the wrapped body
  {
    const garlandParts: GeometryPart[] = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const gz = -111.02 + i * 0.18;
        const gx = side * (0.21 + Math.sin(i * 1.1) * 0.04);
        garlandParts.push({
          geometry: new THREE.DodecahedronGeometry(0.036, 0),
          matrix: makeTransform(gx, -2.55, gz, i * 0.5, i * 0.8, 0, 1.1, 0.7, 1.1),
        });
      }
    }
    // Draped chest garland loop
    garlandParts.push({
      geometry: new THREE.TorusGeometry(0.19, 0.018, 5, 12, Math.PI),
      matrix: makeTransform(0, -2.53, -110.72, Math.PI / 2, 0, 0),
    });
    registerMesh(mergeGeometryParts(garlandParts), materials.driedGarland, 'burial_body_garlands', {
      kind: 'prop',
    });
  }

  // 15. Hero gold burial mask (maskGroup)
  const maskBuilt = buildHeroMaskGroup(materials, cfg.radialSegments, disposables);
  const maskGroup = maskBuilt.group;
  for (const m of maskBuilt.meshes) {
    meshes.push(m);
  }

  // 16 & 17. Four ceremonial canopic jars (sculpted turned alabaster vessels + carved stoppers + gilded collars)
  {
    const jarParts: GeometryPart[] = [];
    const jarGoldParts: GeometryPart[] = [];
    // Turned Egyptian alabaster vessel profile: stepped foot plinth -> tapered belly -> carved shoulder -> neck rim
    const jarProfile = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.088, 0.0),
      new THREE.Vector2(0.090, 0.022),
      new THREE.Vector2(0.074, 0.036),
      new THREE.Vector2(0.082, 0.12),
      new THREE.Vector2(0.104, 0.24),
      new THREE.Vector2(0.118, 0.33),
      new THREE.Vector2(0.110, 0.38),
      new THREE.Vector2(0.084, 0.41),
      new THREE.Vector2(0.076, 0.43),
      new THREE.Vector2(0.001, 0.43),
    ];
    for (const jar of BURIAL_CANOPIC_JARS) {
      const [jx, jy, jz] = jar.pos;
      const baseM = makeTransform(jx, jy, jz, 0, jar.yawDeg * DEG2RAD, 0);
      // Carved turned alabaster vessel body
      jarParts.push({
        geometry: new THREE.LatheGeometry(jarProfile, cfg.radialSegments),
        matrix: baseM.clone(),
      });
      // Gilded foot trim ring, mid-body inscribed relief band, and double neck collar rings
      jarGoldParts.push({
        geometry: new THREE.TorusGeometry(0.088, 0.008, 6, cfg.radialSegments),
        matrix: baseM.clone().multiply(makeTransform(0, 0.024, 0, Math.PI / 2, 0, 0)),
      });
      jarGoldParts.push({
        geometry: new THREE.CylinderGeometry(0.115, 0.111, 0.032, cfg.radialSegments, 1, true),
        matrix: baseM.clone().multiply(makeTransform(0, 0.30, 0)),
      });
      jarGoldParts.push({
        geometry: new THREE.TorusGeometry(0.108, 0.009, 6, cfg.radialSegments),
        matrix: baseM.clone().multiply(makeTransform(0, 0.385, 0, Math.PI / 2, 0, 0)),
      });
      jarGoldParts.push({
        geometry: new THREE.TorusGeometry(0.082, 0.011, 6, cfg.radialSegments),
        matrix: baseM.clone().multiply(makeTransform(0, 0.425, 0, Math.PI / 2, 0, 0)),
      });
      // Sculpted nemes headdress lappets flanking every deity stopper head
      for (const s of [-1, 1]) {
        jarGoldParts.push({
          geometry: new THREE.BoxGeometry(0.024, 0.11, 0.052),
          matrix: baseM.clone().multiply(makeTransform(s * 0.068, 0.475, -0.005, 0.08, 0, -s * 0.16)),
        });
      }
      // Sculpted deity stopper head (elongated oval cranium + brow)
      jarParts.push({
        geometry: new THREE.SphereGeometry(0.068, cfg.radialSegments, 8),
        matrix: baseM.clone().multiply(makeTransform(0, 0.495, 0.004, 0, 0, 0, 0.96, 1.08, 1.04)),
      });
      if (jar.headKind === 'jackal') {
        // Tall sculpted Anubis jackal ears + tapered snout + gilded brow band
        for (const s of [-1, 1]) {
          jarParts.push({
            geometry: new THREE.ConeGeometry(0.017, 0.105, 6),
            matrix: baseM.clone().multiply(makeTransform(s * 0.030, 0.595, -0.012, -0.08, 0, -s * 0.12)),
          });
        }
        jarParts.push({
          geometry: new THREE.CylinderGeometry(0.016, 0.030, 0.095, 8),
          matrix: baseM.clone().multiply(makeTransform(0, 0.482, 0.072, Math.PI * 0.54, 0, 0)),
        });
        jarGoldParts.push({
          geometry: new THREE.TorusGeometry(0.064, 0.007, 5, cfg.radialSegments),
          matrix: baseM.clone().multiply(makeTransform(0, 0.53, 0.004, Math.PI / 2, 0, 0)),
        });
      } else if (jar.headKind === 'falcon') {
        // Hooked Horus falcon beak + gilded brow diadem + solar disc crown
        jarGoldParts.push({
          geometry: new THREE.ConeGeometry(0.022, 0.062, 6),
          matrix: baseM.clone().multiply(makeTransform(0, 0.482, 0.072, Math.PI * 0.64, 0, 0)),
        });
        jarGoldParts.push({
          geometry: new THREE.TorusGeometry(0.064, 0.007, 5, cfg.radialSegments),
          matrix: baseM.clone().multiply(makeTransform(0, 0.53, 0.004, Math.PI / 2, 0, 0)),
        });
        jarGoldParts.push({
          geometry: new THREE.SphereGeometry(0.036, 10, 8),
          matrix: baseM.clone().multiply(makeTransform(0, 0.595, 0)),
        });
      } else if (jar.headKind === 'baboon') {
        // Broad layered Hapi baboon mane + sculpted muzzle
        jarGoldParts.push({
          geometry: new THREE.CylinderGeometry(0.086, 0.080, 0.065, cfg.radialSegments),
          matrix: baseM.clone().multiply(makeTransform(0, 0.465, 0)),
        });
        jarParts.push({
          geometry: new THREE.CylinderGeometry(0.026, 0.034, 0.055, 8),
          matrix: baseM.clone().multiply(makeTransform(0, 0.485, 0.062, Math.PI * 0.56, 0, 0)),
        });
      } else {
        // Imsety royal headdress crown + uraeus cobra crest + gilded beard
        jarGoldParts.push({
          geometry: new THREE.CylinderGeometry(0.054, 0.070, 0.095, cfg.radialSegments),
          matrix: baseM.clone().multiply(makeTransform(0, 0.565, 0)),
        });
        jarGoldParts.push({
          geometry: new THREE.CylinderGeometry(0.008, 0.011, 0.048, 6),
          matrix: baseM.clone().multiply(makeTransform(0, 0.445, 0.062, 0.25, 0, 0)),
        });
      }
    }
    registerMesh(
      mergeGeometryParts(jarParts),
      materials.canopicAlabaster,
      'burial_canopic_jars_alabaster',
      { kind: 'canopic_jar' },
    );
    registerMesh(
      mergeGeometryParts(jarGoldParts),
      materials.sunDiscGold,
      'burial_canopic_gold_accents',
      { kind: 'canopic_jar' },
    );
  }

  // 18 & 19. Seven dark-wood treasure chests + bronze bands, amphorae, vases, and bowls
  {
    const woodParts: GeometryPart[] = [];
    const bronzeParts: GeometryPart[] = [];
    for (const c of BURIAL_CHESTS) {
      const m = makeTransform(c.pos[0], c.pos[1], c.pos[2], 0, c.yawDeg * DEG2RAD, 0);
      woodParts.push({
        geometry: new THREE.BoxGeometry(c.size[0], c.size[1], c.size[2]),
        matrix: m,
      });
      // Gently arched domed chest lid crown along Z (length), bulging cleanly upward (+Y)
      const lidGeo = new THREE.CylinderGeometry(
        c.size[0] * 0.5,
        c.size[0] * 0.5,
        c.size[2],
        10,
        1,
        false,
        -Math.PI / 2,
        Math.PI,
      );
      lidGeo.rotateX(-Math.PI / 2);
      lidGeo.scale(1, 0.42, 1);
      woodParts.push({
        geometry: lidGeo,
        matrix: m.clone().multiply(makeTransform(0, c.size[1] * 0.5, 0)),
      });
      // Twin bronze straps wrapping body + arched lid + front clasp
      for (const zOff of [-c.size[2] * 0.32, c.size[2] * 0.32]) {
        bronzeParts.push({
          geometry: new THREE.BoxGeometry(c.size[0] + 0.025, c.size[1] + 0.02, 0.048),
          matrix: m.clone().multiply(makeTransform(0, 0, zOff)),
        });
        const strapArc = new THREE.CylinderGeometry(
          c.size[0] * 0.5 + 0.014,
          c.size[0] * 0.5 + 0.014,
          0.05,
          10,
          1,
          false,
          -Math.PI / 2,
          Math.PI,
        );
        strapArc.rotateX(-Math.PI / 2);
        strapArc.scale(1, 0.43, 1);
        bronzeParts.push({
          geometry: strapArc,
          matrix: m.clone().multiply(makeTransform(0, c.size[1] * 0.5, zOff)),
        });
      }
      bronzeParts.push({
        geometry: new THREE.BoxGeometry(0.03, 0.11, 0.1),
        matrix: m.clone().multiply(makeTransform(c.pos[0] < 0 ? c.size[0] * 0.51 : -c.size[0] * 0.51, 0.04, 0)),
      });
    }

    // 14 amphorae/vases + 8 offering bowls + 6 tilted bronze platters clustered along left & right walls (S10)
    const vesselPositions: Array<{ pos: [number, number, number]; h: number; r: number; isBowl: boolean }> = [
      // Left side vases & bowls
      { pos: [-2.82, -3.5, -105.75], h: 0.72, r: 0.18, isBowl: false },
      { pos: [-2.42, -3.5, -106.05], h: 0.44, r: 0.14, isBowl: false },
      { pos: [-2.22, -3.5, -107.45], h: 0.56, r: 0.16, isBowl: false },
      { pos: [-2.30, -3.5, -109.12], h: 0.56, r: 0.15, isBowl: false },
      { pos: [-2.35, -3.5, -110.55], h: 0.48, r: 0.14, isBowl: false },
      { pos: [-2.78, -3.5, -111.15], h: 0.58, r: 0.16, isBowl: false },
      { pos: [-2.12, -3.5, -106.85], h: 0.14, r: 0.2, isBowl: true },
      { pos: [-2.15, -3.5, -107.85], h: 0.12, r: 0.17, isBowl: true },
      { pos: [-2.22, -3.5, -109.55], h: 0.13, r: 0.19, isBowl: true },
      { pos: [-2.26, -3.5, -110.95], h: 0.13, r: 0.18, isBowl: true },
      // Right side vases & bowls (including tall amphora perched atop right rear chest stack, S10)
      { pos: [2.82, -3.5, -105.85], h: 0.74, r: 0.18, isBowl: false },
      { pos: [2.38, -3.5, -106.45], h: 0.46, r: 0.14, isBowl: false },
      { pos: [2.25, -3.5, -108.05], h: 0.58, r: 0.16, isBowl: false },
      { pos: [2.70, -2.62, -110.12], h: 0.56, r: 0.14, isBowl: false },
      { pos: [2.36, -3.5, -110.85], h: 0.50, r: 0.14, isBowl: false },
      { pos: [2.80, -3.5, -111.45], h: 0.60, r: 0.16, isBowl: false },
      { pos: [2.30, -3.5, -109.25], h: 0.46, r: 0.13, isBowl: false },
      { pos: [2.15, -3.5, -106.95], h: 0.15, r: 0.21, isBowl: true },
      { pos: [2.18, -3.5, -107.75], h: 0.12, r: 0.18, isBowl: true },
      { pos: [2.18, -3.5, -109.62], h: 0.14, r: 0.20, isBowl: true },
      { pos: [2.22, -3.5, -110.45], h: 0.12, r: 0.17, isBowl: true },
    ];
    for (const v of vesselPositions) {
      if (v.isBowl) {
        bronzeParts.push({
          geometry: new THREE.CylinderGeometry(v.r, v.r * 0.52, v.h, cfg.radialSegments),
          matrix: makeTransform(v.pos[0], v.pos[1] + v.h * 0.5, v.pos[2]),
        });
      } else {
        // Amphora belly + neck + flared rim
        bronzeParts.push({
          geometry: new THREE.SphereGeometry(v.r, cfg.radialSegments, 6),
          matrix: makeTransform(v.pos[0], v.pos[1] + v.h * 0.44, v.pos[2], 0, 0, 0, 1, (v.h * 0.45) / v.r, 1),
        });
        bronzeParts.push({
          geometry: new THREE.CylinderGeometry(v.r * 0.56, v.r * 0.36, v.h * 0.28, cfg.radialSegments),
          matrix: makeTransform(v.pos[0], v.pos[1] + v.h * 0.86, v.pos[2]),
        });
      }
    }

    // 6 tilted leaning bronze platters propped against left & right chest stacks (S10 foreground treasure gleam)
    const tiltedPlatters: Array<{ pos: [number, number, number]; r: number; rot: [number, number, number] }> = [
      { pos: [-2.22, -3.32, -109.72], r: 0.22, rot: [0.32, 0.55, -0.96] },
      { pos: [-2.24, -3.34, -110.42], r: 0.20, rot: [0.28, 0.65, -1.04] },
      { pos: [-2.30, -3.35, -111.05], r: 0.21, rot: [0.35, 0.45, -0.94] },
      { pos: [2.22, -3.30, -109.70], r: 0.23, rot: [0.32, -0.55, 0.96] },
      { pos: [2.24, -3.33, -110.38], r: 0.21, rot: [0.30, -0.48, 1.04] },
      { pos: [2.30, -3.32, -111.00], r: 0.22, rot: [0.34, -0.60, 0.94] },
    ];
    for (const p of tiltedPlatters) {
      bronzeParts.push({
        geometry: new THREE.CylinderGeometry(p.r, p.r * 0.72, 0.045, cfg.radialSegments),
        matrix: makeTransform(p.pos[0], p.pos[1], p.pos[2], p.rot[0], p.rot[1], p.rot[2]),
      });
    }

    registerMesh(mergeGeometryParts(woodParts), materials.chestWood, 'burial_chests_wood', {
      kind: 'treasure',
    });
    registerMesh(mergeGeometryParts(bronzeParts), materials.patinatedBronze, 'burial_treasure_bronze', {
      kind: 'treasure',
    });
  }

  // 20. Four ceremonial dark-metal braziers / tripod stands + wall torch holder
  {
    const ironParts: GeometryPart[] = [];
    const brazierProfile = [
      new THREE.Vector2(0.001, 0.75),
      new THREE.Vector2(0.095, 0.76),
      new THREE.Vector2(0.115, 0.79),
      new THREE.Vector2(0.185, 0.85),
      new THREE.Vector2(0.228, 0.89),
      new THREE.Vector2(0.238, 0.91),
      new THREE.Vector2(0.215, 0.92),
      new THREE.Vector2(0.165, 0.88),
      new THREE.Vector2(0.001, 0.85),
    ];
    for (const b of BURIAL_BRAZIERS) {
      // Three tripod legs with sculpted foot pads and upper knee collars
      for (let leg = 0; leg < 3; leg++) {
        const ang = (leg / 3) * Math.PI * 2;
        ironParts.push({
          geometry: new THREE.CylinderGeometry(0.017, 0.022, 0.82, 8),
          matrix: makeTransform(
            b[0] + Math.cos(ang) * 0.12,
            b[1] + 0.4,
            b[2] + Math.sin(ang) * 0.12,
            Math.sin(ang) * 0.16,
            0,
            -Math.cos(ang) * 0.16,
          ),
        });
        // Sculpted lion-paw foot pad
        ironParts.push({
          geometry: new THREE.CylinderGeometry(0.028, 0.036, 0.035, 8),
          matrix: makeTransform(b[0] + Math.cos(ang) * 0.185, b[1] + 0.018, b[2] + Math.sin(ang) * 0.185),
        });
      }
      // Mid-height tripod stretcher ring
      ironParts.push({
        geometry: new THREE.TorusGeometry(0.125, 0.012, 6, cfg.radialSegments),
        matrix: makeTransform(b[0], b[1] + 0.36, b[2], Math.PI / 2, 0, 0),
      });
      // Turned ceremonial brazier basin with flared molded rim
      ironParts.push({
        geometry: new THREE.LatheGeometry(brazierProfile, cfg.radialSegments),
        matrix: makeTransform(b[0], b[1], b[2]),
      });
    }
    // Wrought-iron wall torch holder near doorway
    const [hx, hy, hz] = BURIAL_WALL_TORCH_HOLDER;
    ironParts.push({
      geometry: new THREE.BoxGeometry(0.08, 0.34, 0.03),
      matrix: makeTransform(hx, hy, hz),
    });
    ironParts.push({
      geometry: new THREE.ConeGeometry(0.055, 0.22, 8),
      matrix: makeTransform(hx, hy + 0.05, hz - 0.11, Math.PI * 0.85, 0, 0),
    });
    registerMesh(mergeGeometryParts(ironParts), materials.forgedIron, 'burial_braziers_iron', {
      kind: 'brazier',
    });
  }

  // 21. Two dark shimmering coin/rubble heaps left and right of the dais
  {
    const heapParts: GeometryPart[] = [];
    for (const h of BURIAL_DARK_HEAPS) {
      heapParts.push({
        geometry: new THREE.ConeGeometry(h.size[0] * 0.56, h.size[1] * 1.15, cfg.radialSegments),
        matrix: makeTransform(h.centre[0], h.centre[1], h.centre[2], 0, 0, 0, 1.0, 1.0, h.size[2] / h.size[0]),
      });
      // Secondary mound shoulder for organic silhouette
      heapParts.push({
        geometry: new THREE.DodecahedronGeometry(h.size[0] * 0.32, 1),
        matrix: makeTransform(
          h.centre[0] + (h.centre[0] < 0 ? 0.18 : -0.18),
          h.centre[1] - 0.06,
          h.centre[2] + 0.16,
          0,
          0.6,
          0,
          1.1,
          0.55,
          1.1,
        ),
      });
    }
    registerMesh(mergeGeometryParts(heapParts), materials.coinHeap, 'burial_coin_heaps', {
      kind: 'treasure',
    });
  }

  // 22. Dark oil pools inside the back fire channel and two short fire troughs
  {
    const bc = BURIAL_FIRE_TROUGHS.backChannel;
    const lt = BURIAL_FIRE_TROUGHS.leftShort;
    const rt = BURIAL_FIRE_TROUGHS.rightShort;
    const oilParts: GeometryPart[] = [
      {
        geometry: new THREE.BoxGeometry(bc.size[0] - 0.1, 0.05, bc.size[2] - 0.18),
        matrix: makeTransform(bc.centre[0], bc.centre[1] + 0.08, bc.centre[2]),
      },
      {
        geometry: new THREE.BoxGeometry(lt.size[0] - 0.18, 0.05, lt.size[2] - 0.18),
        matrix: makeTransform(lt.centre[0], lt.centre[1] + 0.08, lt.centre[2]),
      },
      {
        geometry: new THREE.BoxGeometry(rt.size[0] - 0.18, 0.05, rt.size[2] - 0.18),
        matrix: makeTransform(rt.centre[0], rt.centre[1] + 0.08, rt.centre[2]),
      },
    ];
    registerMesh(mergeGeometryParts(oilParts), materials.oilBasin, 'burial_oil_basins', {
      kind: 'fire_basin',
    });
  }

  // 23 & 24. Animated multi-tongue flames along the back oil channel and both short troughs
  const flameStream = rng.stream('burial.flames');
  const flameSeeds: FlameTongueSeed[] = [];

  // Back oil channel flames
  for (let i = 0; i < cfg.flameTonguesBack; i++) {
    const frac = (i + 0.5) / cfg.flameTonguesBack;
    flameSeeds.push({
      baseX: -2.95 + frac * 5.9 + flameStream.range(-0.04, 0.04),
      baseY: -3.12,
      baseZ: -112.25 + flameStream.range(-0.06, 0.06),
      scaleX: flameStream.range(0.09, 0.16),
      scaleY: flameStream.range(0.32, 0.62),
      scaleZ: flameStream.range(0.09, 0.16),
      phase: flameStream.range(0, Math.PI * 2),
      speed: flameStream.range(5.5, 9.5),
    });
  }
  // Left & right short fire trough flames
  for (const tx of [-0.812, 0.812]) {
    for (let i = 0; i < cfg.flameTonguesTrough; i++) {
      const frac = (i + 0.5) / cfg.flameTonguesTrough;
      flameSeeds.push({
        baseX: tx + flameStream.range(-0.04, 0.04),
        baseY: -3.12,
        baseZ: -107.38 + frac * 1.76 + flameStream.range(-0.03, 0.03),
        scaleX: flameStream.range(0.07, 0.12),
        scaleY: flameStream.range(0.24, 0.46),
        scaleZ: flameStream.range(0.07, 0.12),
        phase: flameStream.range(0, Math.PI * 2),
        speed: flameStream.range(6.0, 10.0),
      });
    }
  }

  const flameCoreGeom = new THREE.ConeGeometry(0.65, 1.0, 5);
  flameCoreGeom.translate(0, 0.5, 0);
  disposables.push(flameCoreGeom);
  const flameCoresMesh = tagMesh(
    new THREE.InstancedMesh(flameCoreGeom, materials.flameCore, flameSeeds.length),
    'burial_flame_cores',
    { kind: 'fire' },
  );
  meshes.push(flameCoresMesh);

  const flameOuterGeom = new THREE.ConeGeometry(1.0, 1.35, 6);
  flameOuterGeom.translate(0, 0.675, 0);
  disposables.push(flameOuterGeom);
  const flameOuterMesh = tagMesh(
    new THREE.InstancedMesh(flameOuterGeom, materials.flameOuter, flameSeeds.length),
    'burial_flame_outer',
    { kind: 'fire' },
  );
  meshes.push(flameOuterMesh);

  // 25. Translucent warm smoke haze veils under the upper star vault
  let ceilingSmokeMesh: THREE.Mesh;
  {
    const smokeParts: GeometryPart[] = [
      {
        geometry: new THREE.PlaneGeometry(5.8, 6.8),
        matrix: makeTransform(0, 0.15, BURIAL_BOUNDS.centreZ, Math.PI / 2, 0, 0),
      },
      {
        geometry: new THREE.PlaneGeometry(5.4, 2.2),
        matrix: makeTransform(0, -0.35, -111.2, 0.25, 0, 0),
      },
      {
        geometry: new THREE.PlaneGeometry(5.6, 2.0),
        matrix: makeTransform(0, -0.15, -108.6, 0.18, 0, 0),
      },
    ];
    ceilingSmokeMesh = registerMesh(
      mergeGeometryParts(smokeParts),
      materials.ceilingSmoke,
      'burial_ceiling_smoke',
      { kind: 'effect' },
    );
  }

  // 26. Gossamer cobwebs at the lower doorway jambs & upper wall corners
  {
    const webParts: GeometryPart[] = [
      // Lower right & left doorway corner webs (visible in S10)
      {
        geometry: new THREE.PlaneGeometry(0.75, 0.72),
        matrix: makeTransform(1.02, -3.14, -105.16, 0, -0.38, 0.18),
      },
      {
        geometry: new THREE.PlaneGeometry(0.68, 0.65),
        matrix: makeTransform(-1.02, -3.16, -105.16, 0, 0.38, -0.18),
      },
      // Upper back wall corner webs
      {
        geometry: new THREE.PlaneGeometry(1.35, 1.1),
        matrix: makeTransform(-2.62, -0.78, -112.05, 0.2, 0.75, 0),
      },
      {
        geometry: new THREE.PlaneGeometry(1.35, 1.1),
        matrix: makeTransform(2.62, -0.78, -112.05, 0.2, -0.75, 0),
      },
    ];
    registerMesh(mergeGeometryParts(webParts), materials.cobweb, 'burial_cobwebs', {
      kind: 'effect',
    });
  }

  // 27. Floating dust motes in the firelight over the sarcophagus & mask
  const moteStream = rng.stream('burial.motes');
  const dustMoteSeeds: DustMoteSeed[] = [];
  for (let i = 0; i < cfg.moteCount; i++) {
    dustMoteSeeds.push({
      baseX: moteStream.range(-2.4, 2.4),
      baseY: moteStream.range(-3.1, -0.4),
      baseZ: moteStream.range(-112.0, -105.6),
      size: moteStream.range(0.0028, 0.0065),
      phase: moteStream.range(0, Math.PI * 2),
      speed: moteStream.range(0.35, 0.95),
    });
  }
  const moteGeom = createSoftMoteGeometry(1.0);
  disposables.push(moteGeom);
  const dustMotesMesh = tagMesh(
    new THREE.InstancedMesh(moteGeom, materials.dustMote, dustMoteSeeds.length),
    'burial_dust_motes',
    { kind: 'effect', partId: 'burial.dust-motes' },
  );
  dustMotesMesh.renderOrder = 6;
  meshes.push(dustMotesMesh);

  return {
    meshes,
    sarcophagusLid,
    maskGroup,
    flameCoresMesh,
    flameOuterMesh,
    flameSeeds,
    dustMotesMesh,
    dustMoteSeeds,
    ceilingSmokeMesh,
    sandVentTrickleMesh,
    disposables,
  };
}
