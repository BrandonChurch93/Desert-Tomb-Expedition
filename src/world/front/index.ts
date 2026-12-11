// Phase 4 unit builder for Area 2 (The canyon and the tomb front).
// Deterministic seeded PRNG, staging-in-code Three.js geometry + PBR textures (stand-in), zero external URLs, zero bpy.

import * as THREE from 'three';
import { SeededRandom } from '../../core/random';
import {
  buildAngularDesertBoulders,
  buildColossiLowerSculpt,
  buildFrontGeometry,
  countGeometryTriangles,
  mergeIndexedGeometryParts,
} from './geometry';
import { applyFrontCanyonShadow, createFrontMaterials } from './materials';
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
  const assetsReady: Promise<LoadedCampHeroUnit | null> =
    typeof window !== 'undefined'
      ? loadCampAreaHero('front')
          .then((hero) => {
            if (disposed) {
              hero.dispose();
              return null;
            }
            loadedHero = hero;
            heroDoorSlab = hero.meshesByName.get('front_door_slab_hero') ?? null;
            if (heroDoorSlab) {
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
            if (heroDoorSlab && heroDoorSlab.material instanceof THREE.MeshStandardMaterial) {
              const srcDoor = heroDoorSlab.material;
              const doorShadowMat = new THREE.MeshLambertMaterial({
                name: srcDoor.name || 'front_door_slab_lambert',
                color: srcDoor.color.clone(),
                map: srcDoor.map,
                normalMap: srcDoor.normalMap,
                normalScale: srcDoor.normalScale.clone(),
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
                normalMap: srcFacade.normalMap,
                normalScale: srcFacade.normalScale.clone(),
                vertexColors: true,
              });
              applyFrontCanyonShadow(unifiedCourtMat, 'unified');
              clonedHeroMaterials.push(unifiedCourtMat);
              heroFacade.castShadow = false;
              heroFacade.receiveShadow = false;

              const partsToMerge: Array<{ geo: THREE.BufferGeometry; isSand: number }> = [
                { geo: heroFacade.geometry.clone(), isSand: 0 },
              ];
              if (heroColossi) {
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
                }
                partsToMerge.push({ geo: colGeo, isSand: 0 });
                heroColossi.visible = false;

                // Map lower sculpted sandstone limbs to uniform sandstone patch on front_albedo.png (variance 0.0)
                const lowerSculptGeo = buildColossiLowerSculpt();
                const lPos = lowerSculptGeo.getAttribute('position');
                if (lPos) {
                  const lUv = new Float32Array(lPos.count * 2);
                  for (let i = 0; i < lPos.count; i++) {
                    lUv[i * 2] = 0.78515625;
                    lUv[i * 2 + 1] = 0.01171875;
                  }
                  lowerSculptGeo.setAttribute('uv', new THREE.BufferAttribute(lUv, 2));
                }
                partsToMerge.push({ geo: lowerSculptGeo, isSand: 0 });
              }
              if (heroSandDrifts) {
                partsToMerge.push({ geo: heroSandDrifts.geometry.clone(), isSand: 1 });
                heroSandDrifts.visible = false;
              }

              const mergedCourtGeo = mergeIndexedGeometryParts(
                partsToMerge.map(({ geo, isSand }) => ({ geometry: geo, sandFlag: isSand })),
                true,
              );
              clonedHeroGeometries.push(mergedCourtGeo);
              heroFacade.geometry = mergedCourtGeo;
              heroFacade.material = unifiedCourtMat;
            }
            const heroLooseRocks = hero.meshesByName.get('front_loose_rocks_hero') ?? null;
            const slotCanyonWalls = built.meshes.find((m) => m.name === 'front_slot_canyon_walls') ?? null;
            if (heroLooseRocks && slotCanyonWalls) {
              const angularRocksGeo = buildAngularDesertBoulders(rng);
              const mergedCanyonGeo = mergeIndexedGeometryParts([
                { geometry: slotCanyonWalls.geometry.clone() },
                { geometry: angularRocksGeo },
              ]);
              clonedHeroGeometries.push(mergedCanyonGeo);
              slotCanyonWalls.geometry = mergedCanyonGeo;
              heroLooseRocks.visible = false;
            }
            group.traverse((obj) => {
              if (obj instanceof THREE.Mesh && REPLACED_STANDIN_NAMES.has(obj.name)) {
                obj.visible = false;
              }
            });
            group.add(hero.group);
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
      loadedHero?.dispose();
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
