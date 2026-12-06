// Phase 4 unit builder for Area 2 (The canyon and the tomb front).
// Deterministic seeded PRNG, staging-in-code Three.js geometry + PBR textures (stand-in), zero external URLs, zero bpy.

import * as THREE from 'three';
import { SeededRandom } from '../../core/random';
import { buildFrontForms } from './forms';
import { buildFrontGeometry, countGeometryTriangles } from './geometry';
import { createFrontMaterials } from './materials';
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
import { applyFrontShade } from './shade';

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

  // Quality rounds 1 and 2: the entrance's carved face, the rock round the recess and the sand are staged in code here
  // and stand in place of the first stand-ins and of the hero file's facade and drift. The figures are a separate
  // override, off: the shared hero figures stay.
  const forms = buildFrontForms(materials, atlas, tier, rng);
  for (const mesh of forms.meshes) group.add(mesh);
  const FORMS_REPLACE = new Set([
    'front_sand_drifts',
    'front_entry_steps',
    'front_cliff_tie_ins',
    'front_pylon_facade',
    'front_star_frieze_and_solar_lintel',
  ]);
  // Round 2: the forms' sand lies on the walker's floor over the court and both legs of the canyon, so the first
  // ground's rippled straight floor (whose ripples stand up to 55 mm above that floor) is not drawn.
  // Of that first ground only the bent leg's floor is still drawn: a flat box whose top is the walker's floor
  // (-1.2), under the forms' sand and showing at the canyon's mouth as it did, so the camp's view is unchanged.
  // It is the tail of the ground's triangles (geometry.ts merges the straight floor, then the bent floor).
  if (forms.sand) {
    const ground = group.getObjectByName('front_canyon_court_ground');
    if (ground instanceof THREE.Mesh) {
      const pos = ground.geometry.getAttribute('position');
      // a vertex of the bent floor: on the box's top or bottom, and not behind the bend along the bent leg's line
      const flat = (i: number): boolean =>
        (Math.abs(pos.getY(i) + 1.2) < 1e-5 || Math.abs(pos.getY(i) + 1.5) < 1e-5) &&
        pos.getX(i) * 0.5736 + (pos.getZ(i) - 22) * 0.8192 > -1.3;
      let start = pos.count;
      while (start >= 3 && flat(start - 1) && flat(start - 2) && flat(start - 3)) start -= 3;
      ground.geometry.setDrawRange(start, pos.count - start);
    }
  }
  // The shared hero figures stay unless the figure trial is switched on (forms.ts, FRONT_FIGURE_TRIAL).
  if (forms.guardians) FORMS_REPLACE.add('front_seated_guardians');
  const HERO_REPLACED_BY_FORMS = ['front_facade_hero', 'front_sand_drifts_hero'];
  if (forms.guardians) HERO_REPLACED_BY_FORMS.push('front_colossi_hero');
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && FORMS_REPLACE.has(obj.name)) obj.visible = false;
  });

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
  let heroShadeMaterial: THREE.Material | null = null;
  const REPLACED_STANDIN_NAMES = new Set([
    'front_sand_drifts',
    'front_entry_steps',
    'front_cliff_tie_ins',
    'front_slot_canyon_walls',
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
            }
            group.traverse((obj) => {
              if (
                obj instanceof THREE.Mesh &&
                (REPLACED_STANDIN_NAMES.has(obj.name) || obj.name.startsWith('front_sand_wisp_'))
              ) {
                obj.visible = false;
              }
            });
            for (const name of HERO_REPLACED_BY_FORMS) {
              const m = hero.meshesByName.get(name);
              if (m) m.visible = false;
            }
            // round 3: the loose rocks take the forms' drawn shadow (their own copy of the material; the figures and
            // the door keep theirs untouched)
            // round 4: and the rock's light in the shade, so they do not stay pure red beside the slot walls
            const looseRocks = hero.meshesByName.get('front_loose_rocks_hero');
            if (looseRocks && looseRocks.material instanceof THREE.MeshStandardMaterial) {
              const shaded = looseRocks.material.clone();
              applyFrontShade(shaded, { strata: 0, boulder: true });
              looseRocks.material = shaded;
              heroShadeMaterial = shaded;
            }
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
      loadedHero?.dispose();
      heroShadeMaterial?.dispose();
      for (const d of built.disposables) d.dispose();
      for (const d of forms.disposables) d.dispose();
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
