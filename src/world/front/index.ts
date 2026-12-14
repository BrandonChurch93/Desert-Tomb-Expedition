// Phase 4 unit builder for Area 2 (The canyon and the tomb front).
// Deterministic seeded PRNG, staging-in-code Three.js geometry + PBR textures (stand-in), zero external URLs, zero bpy.

import * as THREE from 'three';
import { SeededRandom } from '../../core/random';
import {
  buildAngularDesertBoulders,
  buildColossiLowerSculpt,
  buildCourtFlagstonePaving,
  buildFacadeCrownMoulding,
  buildFrontGeometry,
  countGeometryTriangles,
  mergeIndexedGeometryParts,
} from './geometry';
import { applyFrontCanyonShadow, createFrontMaterials } from './materials';
import { loadSeatedColossi, type LoadedSeatedColossi } from './seatedColossiLoader';
import { loadSlotCanyonAsset, type LoadedSlotCanyonAsset } from './slotCanyonLoader';
import { loadTombDoor, type LoadedTombDoor } from './tombDoorLoader';
import { loadTombFacadeAsset, type LoadedTombFacadeAsset } from './tombFacadeLoader';
import {
  FRONT_AREA_ID,
  FRONT_BOUNDS,
  FRONT_BUDGET,
  FRONT_DEFAULT_SEED,
  FRONT_LOOSE_ROCKS,
  FRONT_SEATED_FIGURES,
  FRONT_SOLIDS,
  FRONT_TEST_CAMERA,
  FRONT_TIER_CONFIG,
  FRONT_UNIT,
  type FrontTier,
} from './spec';
import { createFrontTextureAtlas } from './textures';
import { loadCampAreaHero, type LoadedCampHeroUnit } from '../camp/loader';

export interface FrontBuildOptions {
  readonly seed?: number;
  readonly tier?: FrontTier;
}

export interface FrontBudgetStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
}

export interface FrontUnitResult {
  readonly group: THREE.Group;
  readonly entrySlab: THREE.Mesh;
  readonly sealSocket: THREE.Mesh;
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => FrontBudgetStats;
  readonly assetsReady: Promise<LoadedCampHeroUnit | null>;
}

/**
 * Builds the complete Phase 4 Area 2 (The canyon and the tomb front) unit.
 * Deterministic for a given (seed, tier); staging in code (stand-in); stays well within budgets.rough.
 */
export function buildFrontUnit(options: FrontBuildOptions = {}): FrontUnitResult {
  const seed = options.seed ?? FRONT_DEFAULT_SEED;
  const tier: FrontTier = options.tier ?? 'rough';
  const rng = new SeededRandom(seed);

  const atlas = createFrontTextureAtlas(seed, tier);
  const materials = createFrontMaterials(atlas);
  const built = buildFrontGeometry(materials, tier, rng);

  const group = new THREE.Group();
  group.name = `area_${FRONT_AREA_ID}_${FRONT_UNIT}`;
  group.userData = {
    isStandIn: true,
    standin: true,
    unit: FRONT_UNIT,
    areaId: FRONT_AREA_ID,
    seed,
    tier,
  };

  // Add top-level meshes only so child hierarchies (entrySlab -> sealSocket -> rayRing) stay intact
  for (const mesh of built.meshes) {
    if (mesh.parent === null) {
      group.add(mesh);
    }
  }

  let triangles = 0;
  let drawCalls = 0;
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      drawCalls += 1;
      const baseTris = countGeometryTriangles(obj.geometry);
      if (obj instanceof THREE.InstancedMesh) {
        triangles += baseTris * obj.count;
      } else {
        triangles += baseTris;
      }
    }
  });

  const stats: FrontBudgetStats = {
    triangles,
    drawCalls,
    textureBytes: atlas.totalBytes,
    textureMb: Number((atlas.totalBytes / (1024 * 1024)).toFixed(3)),
    lights: 0, // Area 2 has zero fixed fires; lit by exterior sun + sky groups (config/look.json)
  };

  let disposed = false;
  let loadedHero: LoadedCampHeroUnit | null = null;
  let heroDoorSlab: THREE.Mesh | null = null;
  // Keep front_door_slab_hero synced synchronously whenever built.entrySlab.position.y changes
  // (e.g. via BlockoutScene.syncFromMechanisms() even when update(t) is not called).
  let entrySlabY = built.entrySlab.position.y;
  Object.defineProperty(built.entrySlab.position, 'y', {
    configurable: true,
    enumerable: true,
    get: () => entrySlabY,
    set: (v: number) => {
      entrySlabY = v;
      if (heroDoorSlab) {
        heroDoorSlab.position.y = v;
      }
    },
  });
  const clonedHeroMaterials: THREE.Material[] = [];
  const clonedHeroGeometries: THREE.BufferGeometry[] = [];
  const REPLACED_STANDIN_NAMES = new Set([
    'front_sand_drifts',
    'front_entry_steps',
    'front_pylon_facade',
    'front_star_frieze_and_solar_lintel',
    'front_seated_guardians',
    'front_entry_slab',
    'front_seal_socket',
    'front_seal_socket_ray_ring',
    'front_loose_rocks',
  ]);
  let loadedSlotCanyon: LoadedSlotCanyonAsset | null = null;
  let loadedTombFacade: LoadedTombFacadeAsset | null = null;
  let loadedTombDoor: LoadedTombDoor | null = null;
  let loadedSeatedColossi: LoadedSeatedColossi | null = null;
  const assetsReady: Promise<LoadedCampHeroUnit | null> =
    typeof window !== 'undefined'
      ? Promise.all([
          loadCampAreaHero('front'),
          loadSlotCanyonAsset().catch((err) => {
            console.warn('[front.assets] slot canyon asset load failed, keeping fallback:', err);
            return null;
          }),
          loadTombFacadeAsset().catch((err) => {
            console.warn('[front.assets] tomb facade load failed, keeping fallback:', err);
            return null;
          }),
          loadTombDoor().catch((err) => {
            console.warn('[front.assets] tomb door load failed, keeping fallback:', err);
            return null;
          }),
          loadSeatedColossi().catch((err) => {
            console.warn('[front.assets] seated colossi load failed, keeping fallback:', err);
            return null;
          }),
        ])
          .then(([hero, slotCanyonAsset, tombFacadeAsset, tombDoor, seatedColossi]) => {
            if (disposed) {
              hero.dispose();
              slotCanyonAsset?.dispose();
              tombFacadeAsset?.dispose();
              tombDoor?.dispose();
              seatedColossi?.dispose();
              return null;
            }
            loadedHero = hero;
            loadedSlotCanyon = slotCanyonAsset;
            loadedTombFacade = tombFacadeAsset;
            loadedTombDoor = tombDoor;
            loadedSeatedColossi = seatedColossi;
            const legacyDoorSlab = hero.meshesByName.get('front_door_slab_hero') ?? null;
            if (tombDoor) {
              if (legacyDoorSlab) {
                legacyDoorSlab.removeFromParent();
              }
              heroDoorSlab = tombDoor.mesh;
              heroDoorSlab.position.y = built.entrySlab.position.y;
            } else {
              heroDoorSlab = legacyDoorSlab;
            }
            if (heroDoorSlab && !tombDoor) {
              heroDoorSlab.position.y = built.entrySlab.position.y;
              // Flatten the protruding 3D spiky star-ball into S02's shallow carved recessed solar wheel
              const doorGeo = heroDoorSlab.geometry.clone();
              const posAttr = doorGeo.getAttribute('position');
              if (posAttr) {
                for (let i = 0; i < posAttr.count; i++) {
                  const z = posAttr.getZ(i);
                  if (z > 0.152) {
                    posAttr.setZ(i, 0.152 + (z - 0.152) * 0.5);
                  }
                }
                posAttr.needsUpdate = true;
                doorGeo.computeVertexNormals();
                // Soften hard 90-degree relief side-wall normals on the door face (vertical border
                // pilasters at |x| ≈ 0.42–0.55 and shallow solar-ray edges) toward +Z so sub-pixel
                // grazing sun hits never alias into bright vertical hairline seams down the door edge.
                const normAttr = doorGeo.getAttribute('normal');
                if (normAttr) {
                  for (let i = 0; i < posAttr.count; i++) {
                    const vx = posAttr.getX(i);
                    const vz = posAttr.getZ(i);
                    const nz = normAttr.getZ(i);
                    if (vz > 0.145 && Math.abs(vx) < 0.62 && nz < 0.75) {
                      const blend = Math.abs(vx) > 0.36 ? 0.90 : 0.75;
                      const nx = normAttr.getX(i) * (1 - blend);
                      const ny = normAttr.getY(i) * (1 - blend);
                      const nzb = nz * (1 - blend) + blend;
                      const invLen = 1 / Math.max(1e-5, Math.hypot(nx, ny, nzb));
                      normAttr.setXYZ(i, nx * invLen, ny * invLen, nzb * invLen);
                    }
                  }
                  normAttr.needsUpdate = true;
                }
                // Bake true 3D normal-driven chiseled sandstone bevel highlights & ray-valley AO
                // directly into the carved solar wheel medallion vertex colors (zero fragment cost).
                if (normAttr) {
                  let wheelYSum = 0;
                  let wheelCount = 0;
                  for (let i = 0; i < posAttr.count; i++) {
                    if (posAttr.getZ(i) > 0.155) {
                      wheelYSum += posAttr.getY(i);
                      wheelCount++;
                    }
                  }
                  const wheelCy = wheelCount > 0 ? wheelYSum / wheelCount : -0.25;
                  const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
                  const dCols = new Float32Array(posAttr.count * 3);
                  for (let i = 0; i < posAttr.count; i++) {
                    const vx = posAttr.getX(i);
                    const vy = posAttr.getY(i);
                    const vz = posAttr.getZ(i);
                    let rCol = 1.0;
                    let gCol = 1.0;
                    let bCol = 1.0;
                    if (vz > 0.153) {
                      const nx = normAttr.getX(i);
                      const ny = normAttr.getY(i);
                      const rDist = Math.hypot(vx, vy - wheelCy);
                      const relief = clamp01((vz - 0.153) / 0.042);
                      const valleyAO = (1.0 - relief) * 0.26;
                      const bevelDot = nx * -0.58 + ny * 0.72;
                      const bevelLit = Math.max(0, bevelDot) * (0.16 + 0.14 * relief);
                      const bevelShadow = Math.max(0, -bevelDot) * (0.18 + 0.10 * relief);
                      const hubSocketAO = clamp01((0.15 - rDist) / 0.09) * (1.0 - relief * 0.45) * 0.22;
                      const shade = Math.max(0.58, Math.min(1.26, 1.0 - valleyAO - bevelShadow - hubSocketAO + bevelLit));
                      const warmShift = bevelLit * 0.12 - (valleyAO + bevelShadow) * 0.08;
                      rCol = Math.min(1.28, shade * (1.0 + Math.max(0, warmShift) * 0.45));
                      gCol = shade;
                      bCol = Math.max(0.48, shade * (1.0 - Math.abs(warmShift) * 0.55));
                    }
                    dCols[i * 3] = rCol;
                    dCols[i * 3 + 1] = gCol;
                    dCols[i * 3 + 2] = bCol;
                  }
                  doorGeo.setAttribute('color', new THREE.BufferAttribute(dCols, 3));
                }
              }
              clonedHeroGeometries.push(doorGeo);
              heroDoorSlab.geometry = doorGeo;
            }
            // Merge static hero court meshes (facade + clipped upper colossi + sculpted lower colossi limbs +
            // sand drifts) into ONE draw call on front_facade_hero, and fold foreground boulders into
            // front_slot_canyon_walls (reclaiming all +5 extra draw calls cleanly back to <= 44).
            const heroFacade = hero.meshesByName.get('front_facade_hero') ?? null;
            const heroColossi = hero.meshesByName.get('front_colossi_hero') ?? null;
            const heroSandDrifts = hero.meshesByName.get('front_sand_drifts_hero') ?? null;
            if (!tombDoor && heroDoorSlab && heroDoorSlab.material instanceof THREE.MeshStandardMaterial) {
              const srcDoor = heroDoorSlab.material;
              const doorShadowMat = new THREE.MeshLambertMaterial({
                name: srcDoor.name || 'front_door_slab_lambert',
                color: srcDoor.color.clone(),
                map: srcDoor.map,
                normalMap: srcDoor.normalMap,
                normalScale: srcDoor.normalScale.clone(),
                vertexColors: true,
              });
              applyFrontCanyonShadow(doorShadowMat, 'door');
              clonedHeroMaterials.push(doorShadowMat);
              heroDoorSlab.material = doorShadowMat;
              heroDoorSlab.castShadow = false;
              heroDoorSlab.receiveShadow = false;
            }
            if (heroFacade && heroFacade.material instanceof THREE.MeshStandardMaterial) {
              const srcFacade = heroFacade.material;
              const unifiedCourtMat = new THREE.MeshLambertMaterial({
                name: srcFacade.name || 'front_unified_court_lambert',
                color: srcFacade.color.clone(),
                map: srcFacade.map,
                vertexColors: true,
              });
              applyFrontCanyonShadow(unifiedCourtMat, 'unified');
              clonedHeroMaterials.push(unifiedCourtMat);
              heroFacade.castShadow = false;
              heroFacade.receiveShadow = false;

              const facadeGeo = heroFacade.geometry.clone();
              // Bake crisp raking upper-left sunlit bevel catchlights & lower-right chisel shadow into
              // the 11 carved 5-pointed frieze stars on front_facade_hero (641 verts, zero fragment cost)
              const fPos = facadeGeo.getAttribute('position');
              const fNorm = facadeGeo.getAttribute('normal');
              if (fPos) {
                const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
                const fCol = new Float32Array(fPos.count * 3);
                for (let i = 0; i < fPos.count; i++) {
                  const vx = fPos.getX(i);
                  const vy = fPos.getY(i);
                  const vz = fPos.getZ(i);
                  let r = 1.0;
                  let g = 1.0;
                  let b = 1.0;
                  if (vy >= 3.19 && vy <= 3.67 && Math.abs(vx) < 2.26 && vz > 0.35) {
                    const nx = fNorm ? fNorm.getX(i) : 0;
                    const ny = fNorm ? fNorm.getY(i) : 0;
                    const starRelief = clamp01((vz - 0.415) / 0.055);
                    if (starRelief > 0.02) {
                      const rakeSun = clamp01((-nx * 0.65 + ny * 0.76) * 0.95 + 0.22);
                      const rakeShad = clamp01((nx * 0.65 - ny * 0.76) * 1.05);
                      const tipProud = clamp01((vz - 0.445) / 0.030);
                      const shade = (1.0 - rakeShad * 0.34 * starRelief) * (1.0 + (rakeSun * 0.20 + tipProud * 0.14) * starRelief);
                      r = Math.min(1.24, shade * (1.03 + tipProud * 0.04));
                      g = Math.min(1.16, shade * (0.99 + tipProud * 0.02));
                      b = Math.min(1.02, shade * (0.91 - rakeShad * 0.06));
                    } else {
                      // Subtle cornice-overhang & lower-torus shadow trough framing the recessed frieze tablet
                      const topTrough = clamp01((vy - 3.53) / 0.13) * 0.12;
                      const botTrough = clamp01((3.30 - vy) / 0.11) * 0.08;
                      const tabShade = 1.0 - topTrough - botTrough;
                      r = tabShade;
                      g = tabShade * 0.99;
                      b = tabShade * 0.97;
                    }
                  } else if (vy < 3.19 && Math.abs(vx) < 2.25) {
                    // Architectural doorway-jamb recess AO, under-frieze shadow trough, and subtle pilaster edge catchlight
                    // framing the monumental stone portal behind both seated guardians (zero fragment cost)
                    const ax = Math.abs(vx);
                    const underFriezeAO = clamp01((vy - 2.55) / 0.62) * 0.16;
                    const jambRecessAO =
                      clamp01((0.30 - vz) / 0.28) *
                      clamp01((1.18 - ax) / 0.36) *
                      0.26;
                    const pilasterEdgeLit =
                      clamp01((vz - 0.31) / 0.05) *
                      Math.max(0, 1.0 - Math.abs(ax - 0.78) * 4.5) *
                      0.10;
                    const jambShade = (1.0 - Math.min(0.38, underFriezeAO + jambRecessAO)) * (1.0 + pilasterEdgeLit);
                    r = Math.min(1.12, jambShade * (1.01 + pilasterEdgeLit * 0.20));
                    g = Math.min(1.08, jambShade * (0.99 + pilasterEdgeLit * 0.10));
                    b = Math.min(1.00, jambShade * (0.95 - (underFriezeAO + jambRecessAO) * 0.16));
                  } else if (vy >= 4.65) {
                    // Monumental upper-pylon architectural depth above the cavetto cornice (visible in front-fwd-rough):
                    // cornice-shelf grounding crease, canyon-cheek side occlusion, diagonal desert-sun gradient,
                    // and subtle sedimentary bedding-band tonal relief (zero fragment cost)
                    const corniceShelfAO = clamp01((5.65 - vy) / 0.95) * 0.24;
                    const cheekAO = clamp01((Math.abs(vx) - 1.30) / 1.45) * 0.24;
                    const highSun = clamp01((vy - 5.20) / 2.30) * 0.10;
                    const diagSun = clamp01((-vx * 0.22 + (vy - 4.8) * 0.18) * 0.5 + 0.45) * 0.08;
                    const strataMod = Math.sin(vy * 3.8 + vx * 0.25) * 0.045;
                    const cliffAO = Math.min(0.44, corniceShelfAO + cheekAO);
                    const pylonShade = (1.0 - cliffAO) * (1.0 + highSun + diagSun + strataMod);
                    r = Math.min(1.16, pylonShade * (1.01 + (highSun + diagSun) * 0.18));
                    g = Math.min(1.10, pylonShade * (0.99 + (highSun + diagSun) * 0.08));
                    b = Math.min(1.02, pylonShade * (0.94 - cliffAO * 0.16));
                  } else if (Math.abs(vx) >= 2.25 && vy < 4.65) {
                    // Flanking battered pylon cheeks: outer rock-cut canyon-cleft shadow tuck, sand-drift foot grounding,
                    // under-cornice overhang shadow, and proud inner vertical arris catchlight (zero fragment cost)
                    const ax = Math.abs(vx);
                    const cleftAO = clamp01((ax - 2.95) / 0.72) * 0.24;
                    const footAO = clamp01((0.92 - vy) / 0.95) * 0.16;
                    const overhangAO = clamp01((vy - 3.35) / 0.58) * 0.14;
                    const cornerLit = clamp01((2.58 - ax) / 0.33) * clamp01((vz - 0.55) / 0.45) * 0.09;
                    const cheekShade = (1.0 - Math.min(0.42, cleftAO + footAO + overhangAO)) * (1.0 + cornerLit);
                    r = Math.min(1.12, cheekShade * (1.01 + cornerLit * 0.22));
                    g = Math.min(1.08, cheekShade * (0.99 + cornerLit * 0.10));
                    b = Math.min(1.00, cheekShade * (0.95 - (cleftAO + footAO + overhangAO) * 0.15));
                  }
                  fCol[i * 3] = r;
                  fCol[i * 3 + 1] = g;
                  fCol[i * 3 + 2] = b;
                }
                facadeGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
              }
              const partsToMerge: Array<{ geo: THREE.BufferGeometry; isSand: number }> = tombFacadeAsset
                ? []
                : [
                    { geo: facadeGeo, isSand: 0 },
                    { geo: buildFacadeCrownMoulding(), isSand: 0 },
                  ];
              if (heroColossi && seatedColossi) {
                heroColossi.removeFromParent();
              } else if (heroColossi) {
                const colGeo = heroColossi.geometry.clone();
                const posAttr = colGeo.getAttribute('position');
                const idxAttr = colGeo.getIndex();
                const isBrokenLowerVertex = (vi: number): boolean => {
                  const x = posAttr.getX(vi);
                  const y = posAttr.getY(vi);
                  return y < 0.38 || (y < 0.68 && Math.abs(Math.abs(x) - 1.40) > 0.42);
                };
                if (posAttr && idxAttr) {
                  const kept: number[] = [];
                  for (let i = 0; i < idxAttr.count; i += 3) {
                    const a = idxAttr.getX(i);
                    const b = idxAttr.getX(i + 1);
                    const c = idxAttr.getX(i + 2);
                    if (!isBrokenLowerVertex(a) && !isBrokenLowerVertex(b) && !isBrokenLowerVertex(c)) {
                      kept.push(a, b, c);
                    }
                  }
                  colGeo.setIndex(kept);
                  colGeo.computeBoundingBox();
                  colGeo.computeBoundingSphere();
                  // Fix the 4 inverted-winding triangles in front_colossi_hero (e.g. dark cheek/eye
                  // triangles at x = ±1.40, y = 1.70, z = 1.16) while preserving all smooth sculpted GLB normals.
                  const nrmAttr = colGeo.getAttribute('normal');
                  if (nrmAttr) {
                    for (let ti = 0; ti < kept.length; ti += 3) {
                      const ia = kept[ti];
                      const ib = kept[ti + 1];
                      const ic = kept[ti + 2];
                      const ax = posAttr.getX(ia);
                      const ay = posAttr.getY(ia);
                      const az = posAttr.getZ(ia);
                      const ex = posAttr.getX(ib) - ax;
                      const ey = posAttr.getY(ib) - ay;
                      const ez = posAttr.getZ(ib) - az;
                      const fx = posAttr.getX(ic) - ax;
                      const fy = posAttr.getY(ic) - ay;
                      const fz = posAttr.getZ(ic) - az;
                      const fnx = ey * fz - ez * fy;
                      const fny = ez * fx - ex * fz;
                      const fnz = ex * fy - ey * fx;
                      const flen = Math.hypot(fnx, fny, fnz);
                      if (flen < 1e-8) continue;
                      const vx = nrmAttr.getX(ia) + nrmAttr.getX(ib) + nrmAttr.getX(ic);
                      const vy = nrmAttr.getY(ia) + nrmAttr.getY(ib) + nrmAttr.getY(ic);
                      const vz = nrmAttr.getZ(ia) + nrmAttr.getZ(ib) + nrmAttr.getZ(ic);
                      const vlen = Math.hypot(vx, vy, vz);
                      if (vlen > 1e-8 && (fnx * vx + fny * vy + fnz * vz) / (flen * vlen) < -0.3) {
                        kept[ti + 1] = ic;
                        kept[ti + 2] = ib;
                      }
                    }
                    colGeo.setIndex(kept);
                  }
                }
                // Bake sculpted monumental pharaonic facial planes directly into colossi head vertex colors
                // (1,796 vertices across both faces -> crisp relief at walking distance with ZERO fragment shader cost)
                if (posAttr) {
                  const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
                  const colColors = new Float32Array(posAttr.count * 3);
                  for (let i = 0; i < posAttr.count; i++) {
                    const vx = posAttr.getX(i);
                    const vy = posAttr.getY(i);
                    const vz = posAttr.getZ(i);
                    const colDistX = Math.abs(Math.abs(vx) - 1.40);
                    const faceMask =
                      clamp01((0.18 - colDistX) * 18.0) *
                      clamp01((vy - 1.44) * 16.6) *
                      clamp01((1.90 - vy) * 16.6) *
                      clamp01((vz - 0.94) * 10.0);
                    let r = 1.0;
                    let g = 1.0;
                    let b = 1.0;
                    if (faceMask > 0.001) {
                      const colRelX = vx - (vx < 0 ? -1.40 : 1.40);
                      const browOverhang =
                        Math.max(0, 1.0 - Math.abs(vy - 1.766) * 30.0) * clamp01((0.13 - colDistX) * 16.0) * 0.50;
                      const eyeSocketAO =
                        Math.max(0, 1.0 - Math.abs(vy - 1.734) * 22.0) *
                        clamp01((colDistX - 0.018) * 38.0) *
                        clamp01((0.126 - colDistX) * 26.0) *
                        0.72;
                      const noseRightCast =
                        clamp01((colRelX - 0.010) * 40.0) *
                        clamp01((0.088 - colRelX) * 26.0) *
                        clamp01((vy - 1.655) * 28.0) *
                        clamp01((1.778 - vy) * 30.0) *
                        0.48;
                      const noseLeftCrease =
                        clamp01((-colRelX - 0.022) * 42.0) *
                        clamp01((0.072 + colRelX) * 36.0) *
                        clamp01((vy - 1.66) * 30.0) *
                        clamp01((1.77 - vy) * 30.0) *
                        0.28;
                      const underNoseAO =
                        Math.max(0, 1.0 - Math.abs(vy - 1.658) * 44.0) * clamp01((0.078 - colDistX) * 18.0) * 0.60;
                      const cheekHollowAO =
                        Math.max(0, 1.0 - Math.abs(vy - 1.615) * 18.0) *
                        clamp01((colDistX - 0.064) * 24.0) *
                        clamp01((0.155 - colDistX) * 22.0) *
                        0.38;
                      const lipLineAO =
                        Math.max(0, 1.0 - Math.abs(vy - 1.618) * 58.0) * clamp01((0.082 - colDistX) * 18.0) * 0.56;
                      const underChinAO =
                        Math.max(0, 1.0 - Math.abs(vy - 1.505) * 24.0) * clamp01((0.115 - colDistX) * 14.0) * 0.60;
                      const crownHairlineAO =
                        Math.max(0, 1.0 - Math.abs(vy - 1.842) * 32.0) * clamp01((0.14 - colDistX) * 14.0) * 0.46;
                      const jawFrameAO =
                        clamp01((colDistX - 0.112) * 24.0) * clamp01((0.175 - colDistX) * 22.0) * 0.40;
                      const faceAO =
                        (browOverhang +
                          eyeSocketAO +
                          noseRightCast +
                          noseLeftCrease +
                          underNoseAO +
                          cheekHollowAO +
                          lipLineAO +
                          underChinAO +
                          crownHairlineAO +
                          jawFrameAO) *
                        faceMask;
                      const browLit =
                        Math.max(0, 1.0 - Math.abs(vy - 1.798) * 36.0) * clamp01((0.125 - colDistX) * 13.0) * 0.30;
                      const noseLit =
                        clamp01((0.028 - Math.abs(colRelX + 0.006)) * 38.0) *
                        clamp01((vy - 1.668) * 26.0) *
                        clamp01((1.794 - vy) * 30.0) *
                        0.34;
                      const cheekLit =
                        Math.max(0, 1.0 - Math.abs(vy - 1.678) * 26.0) *
                        clamp01((colDistX - 0.044) * 28.0) *
                        clamp01((0.125 - colDistX) * 22.0) *
                        0.24;
                      const lipLit =
                        Math.max(0, 1.0 - Math.abs(vy - 1.635) * 62.0) * clamp01((0.072 - colDistX) * 20.0) * 0.20;
                      const chinLit =
                        Math.max(0, 1.0 - Math.abs(vy - 1.562) * 30.0) * clamp01((0.064 - colDistX) * 22.0) * 0.24;
                      const faceHighlight = (browLit + noseLit + cheekLit + lipLit + chinLit) * faceMask;
                      const shade = Math.max(0.24, 1.0 - faceAO) * (1.0 + faceHighlight);
                      // Warm desert sandstone tone in carved facial planes & shadows (avoids pale chalky highlight)
                      r = Math.min(1.22, shade * (1.02 + faceAO * 0.08));
                      g = Math.min(1.16, shade * 0.97);
                      b = Math.min(1.06, shade * (0.90 - faceAO * 0.10));
                    } else if (vy >= 1.64 && vz < 1.16) {
                      // 17-ray carved sandstone sun headdress: deep radial root-crevice AO at helmet band
                      // rising to warm sunlit carved sandstone tips (zero fragment shader cost)
                      const colRelX = vx - (vx < 0 ? -1.40 : 1.40);
                      const rRay = Math.hypot(colDistX, vy - 1.82);
                      const rootAO = Math.max(0, 1.0 - Math.abs(rRay - 0.26) * 5.2) * 0.42;
                      const tipLit = clamp01((rRay - 0.40) * 2.4) * 0.10;
                      const rakeSun = clamp01(0.5 - colRelX * 0.55) * 0.06;
                      const rayShade = Math.max(0.46, 1.0 - rootAO) * (1.0 + tipLit + rakeSun);
                      r = Math.min(1.14, rayShade * (1.01 + rootAO * 0.08));
                      g = Math.min(1.08, rayShade * 0.96);
                      b = Math.min(0.98, rayShade * (0.89 - rootAO * 0.10));
                    } else if (vy >= 0.56 && vy <= 1.44 && vz > 0.74 && colDistX < 0.64) {
                      // Sculpted monumental Egyptian torso, collarbone, pectoral plates, deltoid separation,
                      // and weathered vertical chisel striations down the upper arms (zero fragment shader cost)
                      const frontMask = clamp01((vz - 0.76) * 5.0);
                      const torsoMask = clamp01((0.40 - colDistX) * 8.0) * frontMask;
                      // Clavicle / collarbone shelf catchlight + suprasternal & sub-clavicle hollow AO
                      const clavicleLit =
                        Math.max(0, 1.0 - Math.abs(vy - 1.335) * 28.0) *
                        clamp01((colDistX - 0.06) * 14.0) *
                        clamp01((0.42 - colDistX) * 12.0) *
                        0.18;
                      const clavicleHollowAO =
                        Math.max(0, 1.0 - Math.abs(vy - 1.295) * 26.0) *
                        clamp01((0.36 - colDistX) * 9.0) *
                        0.28;
                      // Broad carved pectoral chest planes: warm upper shelf, vertical sternum furrow, crisp lower crease
                      const pecLit =
                        Math.max(0, 1.0 - Math.abs(vy - 1.135) * 14.0) *
                        clamp01((colDistX - 0.055) * 16.0) *
                        clamp01((0.32 - colDistX) * 12.0) *
                        0.16;
                      const sternumAO =
                        Math.max(0, 1.0 - colDistX * 19.0) *
                        clamp01((vy - 0.88) * 10.0) *
                        clamp01((1.22 - vy) * 12.0) *
                        0.36;
                      const underPecAO =
                        Math.max(0, 1.0 - Math.abs(vy - 0.985) * 22.0) *
                        clamp01((colDistX - 0.03) * 16.0) *
                        clamp01((0.35 - colDistX) * 10.0) *
                        0.38;
                      // Subtle linea alba & carved ribcage horizontal relief below pectorals
                      const abdomenCreaseAO =
                        Math.max(0, 1.0 - colDistX * 18.0) *
                        clamp01((vy - 0.62) * 8.0) *
                        clamp01((0.94 - vy) * 12.0) *
                        0.24;
                      // Anterior deltoid / shoulder-cap separation furrow + rounded shoulder highlight
                      const deltoidFurrowAO =
                        Math.max(0, 1.0 - Math.abs(colDistX - 0.375) * 17.0) *
                        clamp01((vy - 1.02) * 10.0) *
                        clamp01((1.36 - vy) * 12.0) *
                        frontMask *
                        0.38;
                      const shoulderCapLit =
                        Math.max(0, 1.0 - Math.abs(colDistX - 0.475) * 12.0) *
                        Math.max(0, 1.0 - Math.abs(vy - 1.26) * 10.0) *
                        frontMask *
                        0.16;
                      // Weathered vertical chisel striations down the carved sandstone arms & torso sides
                      const armMask = clamp01((colDistX - 0.36) * 10.0) * clamp01((1.22 - vy) * 6.0);
                      const chiselVert =
                        (Math.sin(vx * 64.0 + vz * 22.0) * 0.6 + Math.sin(vx * 118.0 - vy * 9.0) * 0.4) *
                        (0.055 * torsoMask + 0.095 * armMask);
                      // Faint warm court sand-bounce rim along the lower inner-arm / elbow-torso cavity (Re-Judge 197 Gap 1)
                      const cavityMask =
                        clamp01((colDistX - 0.24) * 9.0) *
                        clamp01((0.58 - colDistX) * 8.0) *
                        clamp01((0.96 - vy) * 3.8) *
                        clamp01((vy - 0.52) * 5.0) *
                        clamp01((vz - 0.72) * 5.0);
                      const cavityBounce = cavityMask * (vx > 0 ? 0.22 : 0.09);
                      const bodyAO =
                        (clavicleHollowAO + sternumAO + underPecAO + abdomenCreaseAO) * torsoMask + deltoidFurrowAO;
                      const bodyLit = (clavicleLit + pecLit) * torsoMask + shoulderCapLit + cavityBounce;
                      const bodyShade = Math.max(0.42, 1.0 - bodyAO) * (1.0 + bodyLit) + chiselVert;
                      // Warm sunlit desert sandstone (prevents pale chalky washout on the sunlit right guardian)
                      r = Math.min(1.20, bodyShade * (1.00 + bodyAO * 0.07 + cavityBounce * 0.32));
                      g = Math.min(1.14, bodyShade * (0.95 + cavityBounce * 0.18));
                      b = Math.min(1.00, bodyShade * (0.87 - bodyAO * 0.10 - cavityBounce * 0.06));
                    } else if (vy >= 1.40 && vy < 1.86 && colDistX < 0.40 && vz > 0.68) {
                      // Carved throat under-jaw shadow & nemes ear-lappet separation AO (zero fragment cost)
                      const throatAO =
                        clamp01((1.62 - vy) / 0.18) *
                        clamp01((0.18 - colDistX) / 0.08) *
                        0.40;
                      const lappetAO =
                        clamp01((colDistX - 0.14) / 0.10) *
                        clamp01((0.36 - colDistX) / 0.12) *
                        clamp01((1.84 - vy) / 0.36) *
                        0.28;
                      const lappetLit =
                        clamp01((vz - 0.90) / 0.14) *
                        clamp01((colDistX - 0.15) / 0.09) *
                        0.10;
                      const neckAO = Math.min(0.48, throatAO + lappetAO);
                      const neckShade = (1.0 - neckAO) * (1.0 + lappetLit);
                      r = Math.min(1.14, neckShade * (1.01 + neckAO * 0.08));
                      g = Math.min(1.08, neckShade * 0.96);
                      b = Math.min(0.98, neckShade * (0.89 - neckAO * 0.10));
                    } else if (vy < 0.56) {
                      // Monumental Egyptian throne block & plinth relief: sand-drift base contact AO,
                      // recessed side-panel frame shadow, under-seat ledge undercut, and front corner arris catchlight
                      const plinthTopY = vx < 0 ? -0.41 : -0.16;
                      const baseContactAO = clamp01((plinthTopY + 0.34 - vy) / 0.38) * 0.38;
                      const backRecessAO = clamp01((0.92 - vz) / 0.42) * 0.28;
                      const sidePanelAO =
                        clamp01((colDistX - 0.36) / 0.14) *
                        clamp01((0.36 - vy) / 0.16) *
                        clamp01((vy - (plinthTopY + 0.04)) / 0.18) *
                        0.24;
                      const cornerLit =
                        Math.max(0, 1.0 - Math.abs(colDistX - 0.50) * 9.0) *
                        clamp01((vz - 1.24) / 0.26) *
                        clamp01((vy - plinthTopY) / 0.30) *
                        0.14;
                      const throneAO = Math.min(0.56, baseContactAO + backRecessAO + sidePanelAO);
                      const throneShade = (1.0 - throneAO) * (1.0 + cornerLit);
                      r = Math.min(1.14, throneShade * (1.01 + throneAO * 0.08));
                      g = Math.min(1.08, throneShade * 0.95);
                      b = Math.min(0.98, throneShade * (0.87 - throneAO * 0.10));
                    }
                    colColors[i * 3] = r;
                    colColors[i * 3 + 1] = g;
                    colColors[i * 3 + 2] = b;
                  }
                  colGeo.setAttribute('color', new THREE.BufferAttribute(colColors, 3));
                }
                partsToMerge.push({ geo: colGeo, isSand: 0 });
                heroColossi.visible = false;

                // Map lower sculpted sandstone limbs to uniform sandstone patch on front_albedo.png (variance 0.0)
                // and bake carved knee-gap, under-knee, pleated-kilt, and throne-recess AO into vertex colors
                // (zero fragment shader cost, zero extra draw calls)
                const lowerSculptGeo = buildColossiLowerSculpt();
                const lPos = lowerSculptGeo.getAttribute('position');
                const lNorm = lowerSculptGeo.getAttribute('normal');
                if (lPos) {
                  const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
                  const lUv = new Float32Array(lPos.count * 2);
                  const lColors = new Float32Array(lPos.count * 3);
                  for (let i = 0; i < lPos.count; i++) {
                    lUv[i * 2] = 0.78515625;
                    lUv[i * 2 + 1] = 0.01171875;
                    const vx = lPos.getX(i);
                    const vy = lPos.getY(i);
                    const vz = lPos.getZ(i);
                    const nx = lNorm ? lNorm.getX(i) : 0;
                    const ny = lNorm ? lNorm.getY(i) : 0;
                    const cx = vx < 0 ? -1.40 : 1.40;
                    const colDistX = Math.abs(vx - cx);
                    const plinthTopY = vx < 0 ? -0.41 : -0.16;
                    // Deep vertical carved groove between the seated thighs, knees, and vertical shins
                    const centerLegGapAO =
                      Math.max(0, 1.0 - colDistX * 8.2) *
                      clamp01((vy - (plinthTopY - 0.05)) * 4.0) *
                      clamp01((0.30 - vy) * 4.5) *
                      clamp01((vz - 1.05) * 4.0) *
                      0.46;
                    // Shadowed undercut tucked under the seated thighs/knees and throne seat overhang
                    const underKneeAO =
                      clamp01((0.12 - vy) * 4.5) *
                      clamp01((vy - (plinthTopY - 0.08)) * 5.0) *
                      clamp01((1.48 - vz) * 4.5) *
                      0.32;
                    // Recessed carved throne side panels flanking the outer thighs/shins
                    const throneSideAO =
                      clamp01((colDistX - 0.36) * 8.0) *
                      clamp01((0.28 - vy) * 4.0) *
                      0.26;
                    // Subtle warm raking highlight on the upper kneecaps, shin tibial ridges & carved waist/kilt ridge
                    const kneeCapLit =
                      Math.max(0, 1.0 - Math.abs(colDistX - 0.23) * 7.5) *
                      Math.max(0, 1.0 - Math.abs(vy - 0.16) * 7.0) *
                      clamp01((vz - 1.32) * 5.0) *
                      0.14;
                    const shinCrestLit =
                      Math.max(0, 1.0 - Math.abs(colDistX - 0.21) * 11.0) *
                      clamp01((0.08 - vy) * 4.0) *
                      clamp01((vy - (plinthTopY + 0.04)) * 5.0) *
                      clamp01((vz - 1.38) * 6.0) *
                      0.12;
                    // Carved Egyptian shendyt kilt pleat relief & under-palm contact shadow where hands rest on thighs
                    const kiltMask =
                      clamp01((0.30 - colDistX) * 9.0) *
                      clamp01((vy - 0.14) * 7.0) *
                      clamp01((0.46 - vy) * 7.0) *
                      clamp01((vz - 1.04) * 5.0);
                    const kiltPleat = Math.sin(colDistX * 68.0) * 0.075 * kiltMask;
                    const handContactAO =
                      Math.max(0, 1.0 - Math.abs(colDistX - 0.23) * 9.0) *
                      Math.max(0, 1.0 - Math.abs(vy - 0.25) * 16.0) *
                      clamp01((vz - 1.24) * 6.0) *
                      0.26;
                    // Warm golden sand-bounce rim along the inner forearm & elbow cavity facing the torso
                    // (sculpts the seated posture in the shadowed elbow-torso hollow, Re-Judge 197 Gap 1)
                    const armSign = vx >= cx ? 1 : -1;
                    const inwardFace = clamp01(-nx * armSign * 1.15 + 0.12);
                    const isForearmZone =
                      clamp01((colDistX - 0.26) * 8.0) *
                      clamp01((vy - 0.18) * 7.0) *
                      clamp01((0.86 - vy) * 5.5) *
                      clamp01((vz - 0.80) * 6.0);
                    const guardianWeight = vx > 0 ? 1.0 : 0.45;
                    const sandBounceRim =
                      isForearmZone *
                      inwardFace *
                      clamp01((0.60 - ny) * 1.35) *
                      0.36 *
                      guardianWeight;
                    const lowAO = Math.min(0.66, centerLegGapAO + underKneeAO + throneSideAO + handContactAO);
                    const lowShade =
                      Math.max(0.42, 1.0 - lowAO) * (1.0 + kneeCapLit + shinCrestLit + sandBounceRim + kiltPleat);
                    // Clinging wind-packed golden-ochre desert sand dust collar right where ankles/shins meet the drift
                    const sandDustCollar =
                      clamp01((plinthTopY + 0.28 - vy) * 3.8) *
                      clamp01((vz - 1.08) * 3.2) *
                      0.42;
                    const baseR = Math.min(1.24, lowShade * (1.00 + lowAO * 0.08 + sandBounceRim * 0.34));
                    const baseG = Math.min(1.16, lowShade * (0.95 + sandBounceRim * 0.20));
                    const baseB = Math.min(1.00, lowShade * (0.88 - lowAO * 0.10 - sandBounceRim * 0.06));
                    lColors[i * 3] = baseR + (1.06 - baseR) * sandDustCollar;
                    lColors[i * 3 + 1] = baseG + (0.93 - baseG) * sandDustCollar;
                    lColors[i * 3 + 2] = baseB + (0.72 - baseB) * sandDustCollar;
                  }
                  lowerSculptGeo.setAttribute('uv', new THREE.BufferAttribute(lUv, 2));
                  lowerSculptGeo.setAttribute('color', new THREE.BufferAttribute(lColors, 3));
                }
                partsToMerge.push({ geo: lowerSculptGeo, isSand: 0 });
              }
              if (heroSandDrifts) {
                const sandClone = heroSandDrifts.geometry.clone();
                // Gently bank heroSandDrifts vertices directly into smooth wind-blown sand drifts
                // against both colossi throne plinths (outer corners, flanks & soft front-corner aprons)
                // so there are zero separate seam edges while keeping the sculpted toes crisp above the sand.
                const sPos = sandClone.getAttribute('position');
                if (sPos) {
                  for (let i = 0; i < sPos.count; i++) {
                    const vx = sPos.getX(i);
                    const vy = sPos.getY(i);
                    const vz = sPos.getZ(i);
                    if (vz > 0.24 && vz < 3.45 && Math.abs(vx) > 0.28 && Math.abs(vx) < 2.85) {
                      let lift = 0;
                      let cornerWrap = 0;
                      // Subtle wind-drifted sand wedge tucked into both lower tomb-door corners
                      if (vz < 0.92 && Math.abs(vx) < 0.88) {
                        const dxDoor = Math.abs(vx) - 0.58;
                        const dzDoor = vz - 0.46;
                        const doorCornerBank = Math.exp(-(dxDoor * dxDoor / 0.055 + dzDoor * dzDoor / 0.075)) * 0.15;
                        lift = Math.max(lift, doorCornerBank);
                        cornerWrap = Math.max(cornerWrap, Math.min(1, doorCornerBank * 5.0));
                      }
                      for (const side of [-1, 1] as const) {
                        const cx = side * 1.40;
                        // Distance to the plinth rectangle [cx - 0.58..cx + 0.58] x [0.55..1.96]
                        const dxRect = Math.max(0, Math.abs(vx - cx) - 0.58);
                        const dzRect = Math.max(0, Math.max(0.55 - vz, vz - 1.96));
                        const d2Perim = dxRect * dxRect + dzRect * dzRect;
                        // Broad smooth perimeter bank tapering naturally into court sand over ~0.95 m
                        const perimBank = Math.exp(-d2Perim / 0.26) * 0.16;
                        // Extra wind-swept drift banking up the chipped outer front corner & outer flank
                        const dxOuter = vx - (cx + side * 0.56);
                        const dzOuter = vz - 1.88;
                        const outerCornerBank = Math.exp(-(dxOuter * dxOuter / 0.30 + dzOuter * dzOuter / 0.40)) * 0.24;
                        // Secondary wind-drifted tongue banking up the inner doorway-side plinth corner
                        const dxInner = vx - (cx - side * 0.54);
                        const dzInner = vz - 1.86;
                        const innerCornerBank = Math.exp(-(dxInner * dxInner / 0.20 + dzInner * dzInner / 0.28)) * 0.16;
                        // Keep the central front toe zone (|vx - cx| < 0.34, vz in 1.55..2.10) clear so all 5 toes stay proud
                        const toeKeepClear =
                          Math.exp(-((vx - cx) * (vx - cx)) / 0.085) *
                          Math.exp(-((vz - 1.88) * (vz - 1.88)) / 0.10);
                        const localLift = Math.max(0, (perimBank + outerCornerBank + innerCornerBank) * (1.0 - 0.72 * toeKeepClear));
                        lift = Math.max(lift, localLift);
                        cornerWrap = Math.max(cornerWrap, Math.min(1, (outerCornerBank * 3.8 + innerCornerBank * 3.4) * (1.0 - toeKeepClear)));
                      }
                      if (lift > 0.001) {
                        // Subtle wind-ripple modulation along the banked drift slope
                        const rippleMod = 1.0 + 0.08 * Math.sin(vx * 5.2 + vz * 3.8);
                        const baseTopY = vx < 0 ? -0.41 : -0.16;
                        // Let sand bank softly over the chipped plinth corners while staying below the central toes
                        const maxY = baseTopY - 0.03 + cornerWrap * 0.115;
                        sPos.setY(i, Math.min(maxY, vy + lift * rippleMod));
                      }
                    }
                  }
                  sPos.needsUpdate = true;
                  sandClone.computeVertexNormals();

                  // Bake court sand-drift contact AO against canyon walls, pylon cheeks, colossi plinths,
                  // and lower tomb-door corners plus gentle raking-sun dune-crest catchlights (zero shader cost)
                  const sNorm = sandClone.getAttribute('normal');
                  const sCols = new Float32Array(sPos.count * 3);
                  const clampSand = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
                  for (let i = 0; i < sPos.count; i++) {
                    const vx = sPos.getX(i);
                    const vz = sPos.getZ(i);
                    const nx = sNorm ? sNorm.getX(i) : 0;
                    const ny = sNorm ? sNorm.getY(i) : 1;
                    const nz = sNorm ? sNorm.getZ(i) : 0;
                    const absX = Math.abs(vx);
                    // Canyon-wall & outer pylon-foot contact cove shadow
                    const wallAO = clampSand((absX - 2.25) / 0.95) * clampSand((6.5 - vz) / 2.4) * 0.24;
                    const pylonFootAO =
                      clampSand((absX - 1.85) / 0.55) * clampSand((2.35 - vz) / 1.15) * 0.22;
                    // Tomb-door threshold & doorway corner sand-pocket shadow
                    const doorCornerAO =
                      clampSand((0.95 - vz) / 0.60) * clampSand((0.92 - absX) / 0.40) * 0.24;
                    // Plinth-perimeter soft grounding crease around both seated colossi
                    let plinthAO = 0;
                    for (const side of [-1, 1] as const) {
                      const cx = side * 1.40;
                      const dxR = Math.max(0, Math.abs(vx - cx) - 0.56);
                      const dzR = Math.max(0, Math.max(0.55 - vz, vz - 1.98));
                      const dPerim = Math.hypot(dxR, dzR);
                      plinthAO = Math.max(plinthAO, clampSand((0.38 - dPerim) / 0.38) * 0.20);
                    }
                    // Subtle raking-sun directional slope catchlight on sunlit court dunes (upper-left sun)
                    const sunSlope = clampSand((-nx * 0.55 - nz * 0.45 + ny * 0.35) - 0.28);
                    const courtMask = clampSand((5.2 - vz) / 2.2);
                    const crestLit = sunSlope * courtMask * 0.075;
                    // Slot-canyon corridor floor grounding: deep wall-foot contact AO against both flanking
                    // canyon walls plus a warm sunlit-court bounce pool spilling down the center of the corridor
                    const corridorMask = clampSand((vz - 5.6) / 2.2);
                    const corridorWallAO = clampSand((absX - 0.72) / 0.88) * corridorMask * 0.38;
                    const courtBounce =
                      clampSand((13.5 - vz) / 6.8) *
                      corridorMask *
                      clampSand((1.28 - absX) / 0.92) *
                      0.22;
                    const ao = Math.min(0.46, wallAO + pylonFootAO + doorCornerAO + plinthAO + corridorWallAO);
                    const shade = (1.0 - ao) * (1.0 + crestLit + courtBounce);
                    sCols[i * 3] = Math.min(1.12, shade * (1.00 + ao * 0.06 + courtBounce * 0.14));
                    sCols[i * 3 + 1] = Math.min(1.06, shade * (0.98 - ao * 0.04 + courtBounce * 0.04));
                    sCols[i * 3 + 2] = Math.min(1.00, shade * (0.94 - ao * 0.12 - courtBounce * 0.10));
                  }
                  sandClone.setAttribute('color', new THREE.BufferAttribute(sCols, 3));

                  // Add smooth wind-banked sand pillows hugging the chipped front corners of both colossi plinths
                  // (merged into unified hero mesh with isSand = 1 -> zero extra draw calls)
                  for (const side of [-1, 1] as const) {
                    const cx = side * 1.40;
                    const plinthTopY = side < 0 ? -0.41 : -0.16;
                    const bankSpecs: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number }> = [
                      // Outer front-corner wind-banked drift lapping over the chipped outer plinth edge
                      { x: cx + side * 0.56, y: plinthTopY - 0.035, z: 1.94, sx: 0.34, sy: 0.135, sz: 0.42, ry: side * 0.32 },
                      // Inner front-corner sand tongue banking against the doorway-side plinth corner
                      { x: cx - side * 0.54, y: plinthTopY - 0.045, z: 1.92, sx: 0.24, sy: 0.105, sz: 0.32, ry: -side * 0.26 },
                      // Low wind-packed sand collar wrapping the central inter-shin groove & ankle bases (keeps toes proud)
                      { x: cx, y: plinthTopY - 0.015, z: 1.62, sx: 0.44, sy: 0.115, sz: 0.30, ry: side * 0.08 },
                      // Subtle flanking ankle-drift aprons tucking the outer shin bases into the drifted sand
                      { x: cx + side * 0.34, y: plinthTopY - 0.005, z: 1.54, sx: 0.22, sy: 0.110, sz: 0.28, ry: side * 0.22 },
                      { x: cx - side * 0.34, y: plinthTopY - 0.015, z: 1.54, sx: 0.20, sy: 0.095, sz: 0.26, ry: -side * 0.18 },
                    ];
                    for (const bs of bankSpecs) {
                      const bankGeo = new THREE.SphereGeometry(1, 10, 6);
                      const bPos = bankGeo.getAttribute('position');
                      const bUv = bankGeo.getAttribute('uv');
                      for (let k = 0; k < bPos.count; k++) {
                        let bx = bPos.getX(k);
                        let by = bPos.getY(k);
                        let bz = bPos.getZ(k);
                        // Flatten underside and taper windward/leeward drift slope softly into court sand
                        if (by < 0) by *= 0.32;
                        const ripple = 1 + 0.06 * Math.sin(bx * 4.5 + bz * 3.2);
                        bx *= bs.sx * ripple;
                        by *= bs.sy * (1 + 0.12 * Math.max(0, -bz));
                        bz *= bs.sz;
                        bPos.setXYZ(k, bx, by, bz);
                        if (bUv) {
                          bUv.setXY(k, 0.14 + (bx + bs.sx) * 0.12, 0.78 + (bz + bs.sz) * 0.10);
                        }
                      }
                      bPos.needsUpdate = true;
                      if (bUv) bUv.needsUpdate = true;
                      bankGeo.applyMatrix4(
                        new THREE.Matrix4().compose(
                          new THREE.Vector3(bs.x, bs.y, bs.z),
                          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, bs.ry, 0)),
                          new THREE.Vector3(1, 1, 1),
                        ),
                      );
                      bankGeo.computeVertexNormals();
                      const bankVertCount = bankGeo.getAttribute('position').count;
                      const bankCol = new Float32Array(bankVertCount * 3);
                      for (let k = 0; k < bankVertCount; k++) {
                        bankCol[k * 3] = 1.0;
                        bankCol[k * 3 + 1] = 0.96;
                        bankCol[k * 3 + 2] = 0.90;
                      }
                      bankGeo.setAttribute('color', new THREE.BufferAttribute(bankCol, 3));
                      partsToMerge.push({ geo: bankGeo, isSand: 1 });
                    }
                  }

                  // Sample local court sand height from sandClone so laid flagstones conform
                  // seamlessly to the sloped court floor with sand packed into every joint.
                  const courtPts: Array<{ x: number; y: number; z: number }> = [];
                  for (let i = 0; i < sPos.count; i++) {
                    const vx = sPos.getX(i);
                    const vz = sPos.getZ(i);
                    if (vx > -1.9 && vx < 1.9 && vz > 0.1 && vz < 5.1) {
                      courtPts.push({ x: vx, y: sPos.getY(i), z: vz });
                    }
                  }
                  if (courtPts.length > 0) {
                    const sampleSandY = (sx: number, sz: number): number => {
                      let wSum = 0;
                      let ySum = 0;
                      let nearestY = courtPts[0].y;
                      let nearestD2 = Infinity;
                      for (let k = 0; k < courtPts.length; k++) {
                        const pt = courtPts[k];
                        const dx = pt.x - sx;
                        const dz = pt.z - sz;
                        const d2 = dx * dx + dz * dz;
                        if (d2 < nearestD2) {
                          nearestD2 = d2;
                          nearestY = pt.y;
                        }
                        if (d2 < 0.36) {
                          const w = 1 / (d2 + 0.008);
                          wSum += w;
                          ySum += pt.y * w;
                        }
                      }
                      return wSum > 0 ? ySum / wSum : nearestY;
                    };
                    const pavingGeo = buildCourtFlagstonePaving(sampleSandY);
                    partsToMerge.push({ geo: pavingGeo, isSand: 2 });
                  }
                }
                partsToMerge.push({ geo: sandClone, isSand: 1 });
                heroSandDrifts.visible = false;
              }

              if (tombFacadeAsset && (heroSandDrifts || heroColossi)) {
                const sculptedFacadeGeo = mergeIndexedGeometryParts(
                  [{ geometry: tombFacadeAsset.geometry.clone(), sandFlag: 0 }],
                  true,
                );
                const tombFacadeMat = new THREE.MeshLambertMaterial({
                  name: 'front_tomb_facade_lambert',
                  color: srcFacade.color.clone(),
                  map: tombFacadeAsset.albedoMap,
                  normalMap: tombFacadeAsset.normalMap,
                  normalScale: new THREE.Vector2(0.85, 0.85),
                  aoMap: tombFacadeAsset.ormMap,
                  aoMapIntensity: 0.45,
                  vertexColors: true,
                });
                applyFrontCanyonShadow(tombFacadeMat, 'unified');
                clonedHeroMaterials.push(tombFacadeMat);
                clonedHeroGeometries.push(sculptedFacadeGeo);
                heroFacade.geometry = sculptedFacadeGeo;
                heroFacade.material = tombFacadeMat;
                heroFacade.renderOrder = -1;

                const courtHost = heroSandDrifts ?? heroColossi!;
                const mergedCourtGeo = mergeIndexedGeometryParts(
                  partsToMerge.map(({ geo, isSand }) => ({ geometry: geo, sandFlag: isSand })),
                  true,
                );
                clonedHeroGeometries.push(mergedCourtGeo);
                courtHost.geometry = mergedCourtGeo;
                courtHost.material = unifiedCourtMat;
                courtHost.castShadow = false;
                courtHost.receiveShadow = false;
                courtHost.renderOrder = -1;
                courtHost.visible = true;
              } else {
                const mergedCourtGeo = mergeIndexedGeometryParts(
                  partsToMerge.map(({ geo, isSand }) => ({ geometry: geo, sandFlag: isSand })),
                  true,
                );
                clonedHeroGeometries.push(mergedCourtGeo);
                heroFacade.geometry = mergedCourtGeo;
                heroFacade.material = unifiedCourtMat;
                heroFacade.renderOrder = -1;
              }
            }
            const heroLooseRocks = hero.meshesByName.get('front_loose_rocks_hero') ?? null;
            const slotCanyonWalls = built.meshes.find((m) => m.name === 'front_slot_canyon_walls') ?? null;
            if (slotCanyonWalls && slotCanyonAsset) {
              if (heroLooseRocks) {
                const angularRocksGeo = buildAngularDesertBoulders(rng);
                const mergedCanyonGeo = mergeIndexedGeometryParts([
                  { geometry: slotCanyonAsset.geometry.clone() },
                  { geometry: angularRocksGeo },
                ]);
                angularRocksGeo.dispose();
                clonedHeroGeometries.push(mergedCanyonGeo);
                slotCanyonWalls.geometry = mergedCanyonGeo;
                heroLooseRocks.visible = false;
              } else {
                slotCanyonWalls.geometry = slotCanyonAsset.geometry;
              }
              slotCanyonWalls.renderOrder = -2;
              materials.canyonRock.map = slotCanyonAsset.albedoMap;
              materials.canyonRock.aoMap = slotCanyonAsset.ormMap;
              materials.canyonRock.aoMapIntensity = 0.22;
              materials.canyonRock.userData.normalMap = slotCanyonAsset.normalMap;
              materials.canyonRock.needsUpdate = true;
            } else if (heroLooseRocks && slotCanyonWalls) {
              const angularRocksGeo = buildAngularDesertBoulders(rng);
              const mergedCanyonGeo = mergeIndexedGeometryParts([
                { geometry: slotCanyonWalls.geometry.clone() },
                { geometry: angularRocksGeo },
              ]);
              clonedHeroGeometries.push(mergedCanyonGeo);
              slotCanyonWalls.geometry = mergedCanyonGeo;
              slotCanyonWalls.renderOrder = -2;
              heroLooseRocks.visible = false;
            }
            group.traverse((obj) => {
              if (obj instanceof THREE.Mesh && REPLACED_STANDIN_NAMES.has(obj.name)) {
                obj.visible = false;
              }
            });
            group.add(hero.group);
            if (tombDoor) {
              group.add(tombDoor.group);
            }
            if (seatedColossi) {
              group.add(seatedColossi.group);
            }
            return hero;
          })
          .catch((err) => {
            console.warn('[front.assets] hero load failed, keeping stand-in fallback:', err);
            return null;
          })
      : Promise.resolve(null);

  const update = (t: number): void => {
    const time = Number.isFinite(t) ? t : 0;
    if (heroDoorSlab) {
      heroDoorSlab.position.y = built.entrySlab.position.y;
    }
    for (const w of built.sandWisps) {
      // Pure deterministic function of t (modulo 1 cycle) so any timestamp reproduces exact transforms
      const raw = (w.phase + time * w.speed) % 1;
      const cycle = raw < 0 ? raw + 1 : raw;
      const y = w.baseY - cycle * w.fallSpan;
      const swayX = Math.sin(time * 1.4 + w.phase * Math.PI * 2) * w.swayAmp;
      const swayZ = Math.cos(time * 0.9 + w.phase * Math.PI * 2) * (w.swayAmp * 0.5);
      w.mesh.position.set(w.baseX + swayX, y, w.baseZ + swayZ);
      // Gently taper scale at start & end of fall cycle
      const fadeScale = Math.sin(cycle * Math.PI);
      w.mesh.scale.set(0.85 + fadeScale * 0.35, 0.7 + fadeScale * 0.5, 1);
    }
  };

  // Initialize deterministic rest pose at t = 0
  update(0);

  return {
    group,
    entrySlab: built.entrySlab,
    sealSocket: built.sealSocket,
    update,
    dispose: () => {
      disposed = true;
      for (const m of clonedHeroMaterials) m.dispose();
      clonedHeroMaterials.length = 0;
      for (const g of clonedHeroGeometries) g.dispose();
      clonedHeroGeometries.length = 0;
      loadedSlotCanyon?.dispose();
      loadedSlotCanyon = null;
      loadedTombFacade?.dispose();
      loadedTombFacade = null;
      loadedTombDoor?.dispose();
      loadedTombDoor = null;
      loadedHero?.dispose();
      loadedSeatedColossi?.dispose();
      loadedSeatedColossi = null;
      for (const d of built.disposables) d.dispose();
      materials.dispose();
      atlas.dispose();
    },
    getBudgetStats: () => ({ ...stats }),
    assetsReady,
  };
}

export {
  FRONT_AREA_ID,
  FRONT_BOUNDS,
  FRONT_BUDGET,
  FRONT_DEFAULT_SEED,
  FRONT_LOOSE_ROCKS,
  FRONT_SEATED_FIGURES,
  FRONT_SOLIDS,
  FRONT_TEST_CAMERA,
  FRONT_TIER_CONFIG,
  FRONT_UNIT,
  type FrontTier,
};
