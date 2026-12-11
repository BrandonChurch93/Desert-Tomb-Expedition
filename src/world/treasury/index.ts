// Phase 4 builder for Area 4a (The side room / treasury).
// Deterministic seeded PRNG, staging-in-code Three.js geometry + PBR textures (stand-in), zero external URLs, zero bpy.

import * as THREE from 'three';
import { setTorchPlumeTime } from '../shared/softFlames';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import { buildTreasuryGeometry, countGeometryTriangles, makeTransform } from './geometry';
import { createTreasuryMaterials } from './materials';
import {
  TREASURY_AREA_ID,
  TREASURY_BOUNDS,
  TREASURY_BUDGET,
  TREASURY_DEFAULT_SEED,
  TREASURY_DOOR,
  TREASURY_SCONCE,
  TREASURY_SMALL_CREATURES,
  TREASURY_UNIT,
  type TreasuryTier,
} from './spec';
import { createTreasuryTextureAtlas } from './textures';
import {
  installBlenderAsset, loadBlenderAsset,
  defaultBlenderAssetIo,
  TREASURY_ASSET,
  TREASURY_PLAY_ASSET,
  type BlenderAssetIo,
  type LoadedBlenderAsset,
} from '../pillarsTreasury/blenderAssets';
import { attachTreasuryFallenFigure, type LoadedTreasuryFallenFigure } from './fallenFigureAsset';

const DEG2RAD = Math.PI / 180;
const FLICKER_STREAM = hashString('treasury.sconce.flicker');

export interface TreasuryBuildOptions {
  readonly seed?: number;
  readonly tier?: TreasuryTier;
  /** Whether the warm wall sconce starts lit (defaults to true; set false for SP5 dark-start gameplay). */
  readonly sconceLit?: boolean;
  /** Reads for the Blender-built doorway, chests, vessels, table and sconce; false keeps the code-built unit. Default: the browser's own. */
  readonly blenderAssets?: BlenderAssetIo | false;
  /** Select just the figure detail. The other room assets keep their own tier. False is the comparison control. */
  readonly figureTier?: TreasuryTier | false;
  /** Shell maps only. Geometry, interactive props and the backup room stay unchanged. */
  readonly shellTier?: TreasuryTier;
}

export interface TreasuryBudgetStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
  readonly tier: TreasuryTier;
}

export interface TreasuryUnitResult {
  readonly group: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly lights: THREE.PointLight[];
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => TreasuryBudgetStats;
  readonly setSconceLit: (lit: boolean) => void;
  readonly setChestOpen: (openProgress: number) => void;
  readonly setJewelTaken: (taken: boolean) => void;
  readonly setWallBrushed: (brushed: boolean) => void;
  /** Resolves true once the Blender-built asset stands in the group, false when the code-built unit stays (fallback). */
  readonly blenderReady: Promise<boolean>;
  readonly getBlenderAsset: () => LoadedBlenderAsset | null;
  readonly getFallenFigureAsset: () => LoadedTreasuryFallenFigure | null;
  readonly setFigureTier: (tier: TreasuryTier, opts?: { readonly keepCurrent?: boolean }) => Promise<boolean>;
  readonly setShellTier: (tier: TreasuryTier) => Promise<boolean>;
}

/**
 * Builds the complete Phase 4 Side Treasury unit (Area 4a).
 * 100% deterministic from `seed` and `tier`; staging in code (stand-in); well within rough-tier budgets.
 */
export function buildTreasuryUnit(options: TreasuryBuildOptions = {}): TreasuryUnitResult {
  const seed = options.seed ?? TREASURY_DEFAULT_SEED;
  const tier: TreasuryTier = options.tier ?? 'rough';
  const rng = new SeededRandom(seed);

  const atlas = createTreasuryTextureAtlas(seed, tier);
  const materials = createTreasuryMaterials(atlas);
  const built = buildTreasuryGeometry(materials, rng, tier);

  const group = new THREE.Group();
  group.name = `area_${TREASURY_AREA_ID}_${TREASURY_UNIT}`;
  group.userData = {
    isStandIn: true,
    standin: true,
    areaId: TREASURY_AREA_ID,
    unit: TREASURY_UNIT,
  };

  group.add(built.heroChestLidPivot);
  for (const m of built.meshes) {
    if (m.parent !== built.heroChestLidPivot) {
      group.add(m);
    }
  }

  // The wall torch has a short local reach. Its flicker is independent of the carried torch.
  const sconceLight = new THREE.PointLight(
    TREASURY_SCONCE.lightColor,
    TREASURY_SCONCE.baseIntensity,
    TREASURY_SCONCE.distance,
    TREASURY_SCONCE.decay,
  );
  sconceLight.name = 'treasury_wall_sconce_light';
  sconceLight.position.set(
    TREASURY_SCONCE.flamePos[0],
    TREASURY_SCONCE.flamePos[1],
    TREASURY_SCONCE.flamePos[2],
  );
  sconceLight.userData = {
    isStandIn: true,
    standin: true,
    areaId: TREASURY_AREA_ID,
    unit: TREASURY_UNIT,
  };
  group.add(sconceLight);
  const lights: THREE.PointLight[] = [sconceLight];

  let isSconceLit = options.sconceLit ?? true;
  let lastTime = 0;

  const scorpSpecs = TREASURY_SMALL_CREATURES.filter((c) => c.kind === 'scorpion');
  const scarabSpecs = TREASURY_SMALL_CREATURES.filter((c) => c.kind === 'scarab');
  const tmpMatrix = new THREE.Matrix4();

  const applySconceState = (t: number): void => {
    setTorchPlumeTime(materials, t);
    sconceLight.visible = isSconceLit;
    built.flameCoreMesh.visible = isSconceLit;
    built.flameOuterMesh.visible = isSconceLit;
    built.dustMotesMesh.visible = isSconceLit;

    if (!isSconceLit) {
      sconceLight.intensity = 0;
      return;
    }

    const n1 = smoothNoise(seed, FLICKER_STREAM, 0, t * TREASURY_SCONCE.primaryFlickerHz);
    const n2 = smoothNoise(seed, FLICKER_STREAM, 1, t * TREASURY_SCONCE.secondaryFlickerHz);
    const flicker = 1.0 + (n1 * 0.68 + n2 * 0.32) * TREASURY_SCONCE.flickerAmplitude;
    sconceLight.intensity = TREASURY_SCONCE.baseIntensity * Math.max(0.65, flicker);

    // Subtle deterministic flame sway and height pulse
    const swayX = n2 * 0.012;
    const swayZ = n1 * 0.012;
    const scaleY = 0.92 + (flicker - 1.0) * 1.1;
    built.flameCoreMesh.scale.set(1.0, scaleY, 1.0);
    built.flameCoreMesh.position.set(
      TREASURY_SCONCE.flamePos[0] + swayX * 0.5,
      TREASURY_SCONCE.flamePos[1],
      TREASURY_SCONCE.flamePos[2] + swayZ * 0.5,
    );
    built.flameOuterMesh.scale.set(1.0 + (flicker - 1.0) * 0.4, scaleY * 1.05, 1.0 + (flicker - 1.0) * 0.4);
    built.flameOuterMesh.position.set(
      TREASURY_SCONCE.flamePos[0] + swayX,
      TREASURY_SCONCE.flamePos[1] + 0.04,
      TREASURY_SCONCE.flamePos[2] + swayZ,
    );
  };

  const update = (t: number): void => {
    lastTime = t;
    applySconceState(t);

    // Gentle deterministic drift for floating dust motes in warm sconce light
    if (isSconceLit) {
      for (let i = 0; i < built.dustMoteSeeds.length; i++) {
        const m = built.dustMoteSeeds[i];
        const dx = Math.sin(t * m.speed + m.phase) * 0.09;
        const dy = Math.sin(t * m.speed * 0.7 + m.phase * 1.3) * 0.06;
        const dz = Math.cos(t * m.speed * 0.85 + m.phase) * 0.09;
        tmpMatrix.copy(
          makeTransform(m.baseX + dx, m.baseY + dy, m.baseZ + dz, 0, t * 0.3 + m.phase, 0, m.size, m.size, m.size),
        );
        built.dustMotesMesh.setMatrixAt(i, tmpMatrix);
      }
      built.dustMotesMesh.instanceMatrix.needsUpdate = true;
    }

    // Subtle deterministic idle/skitter motion for small scorpions and scarabs
    for (let i = 0; i < scorpSpecs.length; i++) {
      const s = scorpSpecs[i];
      const twitch = Math.sin(t * (1.8 + i * 0.4) + i * 2.1) * 0.04;
      const yaw = s.headingRad + Math.sin(t * 0.9 + i * 1.7) * 0.14;
      tmpMatrix.copy(
        makeTransform(
          s.homePos[0] + twitch * 0.4,
          s.homePos[1],
          s.homePos[2] + twitch * 0.3,
          0,
          yaw,
          0,
          s.scale,
          s.scale,
          s.scale,
        ),
      );
      built.smallScorpionsMesh.setMatrixAt(i, tmpMatrix);
    }
    built.smallScorpionsMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < scarabSpecs.length; i++) {
      const s = scarabSpecs[i];
      const skitter = Math.sin(t * (2.6 + i * 0.35) + i * 1.5) * 0.035;
      const yaw = s.headingRad + Math.cos(t * 1.4 + i) * 0.18;
      tmpMatrix.copy(
        makeTransform(
          s.homePos[0] + Math.cos(s.headingRad) * skitter,
          s.homePos[1],
          s.homePos[2] + Math.sin(s.headingRad) * skitter,
          0,
          yaw,
          0,
          s.scale,
          s.scale,
          s.scale,
        ),
      );
      built.scarabsMesh.setMatrixAt(i, tmpMatrix);
    }
    built.scarabsMesh.instanceMatrix.needsUpdate = true;
  };

  // Initialize deterministic t = 0 state
  update(0);

  let triangles = 0;
  for (const m of built.meshes) {
    const baseTris = countGeometryTriangles(m.geometry);
    triangles += m instanceof THREE.InstancedMesh ? baseTris * m.count : baseTris;
  }

  const budgetStats: TreasuryBudgetStats = {
    triangles,
    drawCalls: built.meshes.length,
    textureBytes: atlas.totalBytes,
    textureMb: Number((atlas.totalBytes / (1024 * 1024)).toFixed(3)),
    lights: lights.length,
    tier,
  };

  const setSconceLit = (lit: boolean): void => {
    isSconceLit = lit;
    applySconceState(lastTime);
  };

  const setChestOpen = (openProgress: number): void => {
    const clamped = Math.max(0, Math.min(1, openProgress));
    // Tips lid back up to 100 degrees around rear +x hinge
    built.heroChestLidPivot.rotation.z = -clamped * 100 * DEG2RAD;
  };

  const setJewelTaken = (taken: boolean): void => {
    for (const m of built.jewelMeshes) m.visible = !taken;
  };

  const setWallBrushed = (brushed: boolean): void => {
    built.wallDustVeilMesh.visible = !brushed;
  };

  let blenderAsset: LoadedBlenderAsset | null = null;
  let disposed = false;
  const blenderIo = options.blenderAssets === false ? null : (options.blenderAssets ?? defaultBlenderAssetIo());
  const applyTreasuryDepthLighting = (mat: THREE.MeshStandardMaterial, isHeroProp = false): void => {
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vTWorldPos;\nvarying vec3 vTWorldNorm;\nvarying vec4 vTMasks;')
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\nvTWorldNorm = normalize(mat3(modelMatrix) * objectNormal);',
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vTWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          float _onN = 1.0 - clamp((vTWorldPos.z + 42.30) * 1.724, 0.0, 1.0);
          float _onS = clamp((vTWorldPos.z + 37.78) * 2.632, 0.0, 1.0);
          float _onW = 1.0 - clamp((vTWorldPos.x - 5.55) * 2.326, 0.0, 1.0);
          float _onE = clamp((vTWorldPos.x - 11.36) * 4.545, 0.0, 1.0);
          float _outer = step(abs(vTWorldNorm.y), 0.45) * max(max(_onN, _onS), max(_onW, _onE));
          float _pedX = clamp((vTWorldPos.x - 6.28) * 3.333, 0.0, 1.0) * (1.0 - clamp((vTWorldPos.x - 8.25) * 2.857, 0.0, 1.0));
          float _pedZ = clamp((vTWorldPos.z + 39.25) * 3.333, 0.0, 1.0) * (1.0 - clamp((vTWorldPos.z + 37.38) * 5.0, 0.0, 1.0));
          float _pedY = 1.0 - clamp((vTWorldPos.y + 2.18) * 6.25, 0.0, 1.0);
          vTMasks = vec4(_outer, _onN, _onE, _pedX * _pedZ * _pedY);`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vTWorldPos;\nvarying vec3 vTWorldNorm;\nvarying vec4 vTMasks;')
        .replace(
          '#include <opaque_fragment>',
          isHeroProp
            ? `// Warm directional focal spotlight pool on the open hero chest, hinged lid & folded cloth (SR2 05 Treasury)
          float upFacing = 0.74 + 0.26 * clamp(vTWorldNorm.y * 0.5 + 0.5, 0.0, 1.0);
          float frontFacing = 0.80 + 0.20 * clamp(-vTWorldNorm.x * 0.5 + 0.5, 0.0, 1.0);
          outgoingLight *= (1.92 * upFacing * frontFacing) * vec3(1.10, 1.01, 0.90);
          #include <opaque_fragment>`
            : `// Cool grey-taupe stone balance + velvety black rear falloff behind chests (SR2 05 Treasury)
          // Spatial wall/pedestal masks precomputed per-vertex in vTMasks for lean software-WebGL ALU
          float onOuterWall = vTMasks.x;
          float onNorth = vTMasks.y;
          float onEast = vTMasks.z;
          float luma = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
          // Preserve lapis blue pigment while cooling warm orange torch spill on limestone walls
          float isBlue = clamp((outgoingLight.b / max(outgoingLight.r, 0.001) - 0.55) * 2.5, 0.0, 1.0);
          outgoingLight = mix(outgoingLight, vec3(luma * 0.94, luma * 0.92, luma * 0.93), onOuterWall * 0.62 * (1.0 - 0.88 * isBlue));
          // Tame muddy orange spill on rough non-metallic surfaces (stone floor, sand, pedestal, wood)
          float isNonMetal = (1.0 - clamp((metalnessFactor - 0.12) * 4.348, 0.0, 1.0)) * clamp((roughnessFactor - 0.45) * 3.704, 0.0, 1.0);
          outgoingLight = mix(outgoingLight, vec3(luma, luma * 0.95, luma * 0.89), (1.0 - onOuterWall) * isNonMetal * 0.38);
          // Smooth velvety black falloff behind the chests into the east/NE recess
          float depthFall = mix(1.0 - 0.93 * clamp((vTWorldPos.x - 10.55) * 1.111, 0.0, 1.0), 1.0 - 0.92 * clamp((vTWorldPos.x - 8.75) * 0.3846, 0.0, 1.0), onNorth * 0.90);
          float ceilDark = 1.0 - 0.72 * clamp((vTWorldPos.y + 1.35) * 2.041, 0.0, 1.0);
          // Focal warm spotlight pool on the hero chest stack against the black recess (early-out away from east end)
          float heroMask = 0.0;
          if (vTWorldPos.x > 9.0) {
            vec3 hd = (vTWorldPos - vec3(10.85, -2.55, -39.96)) * vec3(1.0, 0.85, 0.95);
            heroMask = (1.0 - clamp((dot(hd, hd) - 0.1225) * 0.4386, 0.0, 1.0)) * (1.0 - onEast);
            depthFall = mix(depthFall, max(depthFall, 0.84), heroMask);
          }
          // Prevent the wall sconce point light from clipping a white card behind the torch (early-out away from west wall)
          if (vTWorldPos.x < 6.45) {
            vec3 sd = vTWorldPos - vec3(6.02, -1.72, -38.60);
            float nearSconceStone = (1.0 - clamp((dot(sd, sd) - 0.0784) * 0.494, 0.0, 1.0)) * (1.0 - clamp((vTWorldPos.x - 6.05) * 3.03, 0.0, 1.0)) * (1.0 - clamp((metalnessFactor - 0.15) * 4.0, 0.0, 1.0));
            outgoingLight = mix(outgoingLight, (outgoingLight / (1.0 + outgoingLight * 3.8)) * 0.85, nearSconceStone);
          }
          outgoingLight *= depthFall * ceilDark;
          if (heroMask > 0.001) {
            outgoingLight *= (1.0 + 1.05 * heroMask) * mix(vec3(1.0), vec3(1.12, 1.02, 0.88), heroMask);
          }
          if (vTMasks.w > 0.001) {
            float onPedestal = vTMasks.w * isNonMetal;
            outgoingLight *= mix(1.0, 0.34, onPedestal) * mix(vec3(1.0), vec3(0.92, 0.90, 0.91), onPedestal);
          }
          // Soft-shoulder highlight rolloff on rough non-metallic stone so no slab or wall blows out to flat white
          outgoingLight = mix(outgoingLight, outgoingLight / (1.0 + max(outgoingLight - vec3(0.38), vec3(0.0)) * 1.45), isNonMetal * (1.0 - heroMask));
          #include <opaque_fragment>`,
        );
    };
    mat.customProgramCacheKey = () => (isHeroProp ? 'treasury-hero-spot-v2' : 'treasury-depth-falloff-v9');
    mat.needsUpdate = true;
  };
  applyTreasuryDepthLighting(materials.wallDustVeil);
  applyTreasuryDepthLighting(materials.heroChestWood, true);
  applyTreasuryDepthLighting(materials.lidBronze, true);
  applyTreasuryDepthLighting(materials.tornChestCloth, true);

  let requested: 'play' | 'full' | undefined;
  let shellRevision = 0, shellReady = Promise.resolve(false);
  const setShellTier = (t: TreasuryTier): Promise<boolean> => {
    if (disposed || !blenderIo) return Promise.resolve(false);
    const target = t === 'rough' ? 'play' : 'full';
    if (requested === target) return shellReady;
    requested = target;
    const revision = ++shellRevision, current = () => !disposed && revision === shellRevision;
    const def = target === 'play' ? TREASURY_PLAY_ASSET : TREASURY_ASSET;
    if (blenderAsset?.mapSource() === def) return shellReady = Promise.resolve(true);
    shellReady = (async () => {
      try {
        if (blenderAsset) {
          if (!await blenderAsset.replaceMaps(def, current)) return false;
        } else {
          const asset = await loadBlenderAsset(def, blenderIo);
          if (!current()) { asset.dispose(); return false; }
          applyTreasuryDepthLighting(asset.material);
          blenderAsset = installBlenderAsset(group, asset);
        }
        return current();
      } catch (e) {
        if (current()) { requested = undefined; console.warn('[treasury] Shell read failed; leaving the visible room intact.', e); }
        return false;
      }
    })();
    return shellReady;
  };
  void setShellTier(options.shellTier ?? tier);

  let figure: LoadedTreasuryFallenFigure | null = null;
  let figureDetail: 'rough' | 'film' | undefined;
  let detail: 'rough' | 'film' | undefined, revision = 0;
  let figureReady: Promise<boolean> = Promise.resolve(false);
  const setFigureTier = (t: TreasuryTier, opts?: { readonly keepCurrent?: boolean }): Promise<boolean> => {
    if (disposed || options.figureTier === false) return Promise.resolve(false);
    const target = t === 'rough' ? 'rough' : 'film';
    if (detail === target) return figureReady;
    const keepCurrent = opts?.keepCurrent === true && figure !== null;
    detail = target;
    const id = ++revision;
    if (!keepCurrent) {
      figure?.dispose();
      figure = null;
      figureDetail = undefined;
    } else if (figureDetail === target) {
      return (figureReady = Promise.resolve(true));
    }
    const current = () => !disposed && id === revision;
    const onBeforeAttach = keepCurrent
      ? () => {
          figure?.dispose();
          figure = null;
          figureDetail = undefined;
        }
      : undefined;
    figureReady = attachTreasuryFallenFigure(group, atlas, blenderIo, t, current, onBeforeAttach).then((f) => {
      if (!current()) {
        f?.dispose();
        return false;
      }
      if (f !== null) {
        figure = f;
        figureDetail = target;
        return true;
      }
      if (keepCurrent && figure !== null) {
        detail = figureDetail;
      }
      return false;
    });
    return figureReady;
  };
  if (options.figureTier !== false) void setFigureTier(options.figureTier ?? tier);

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    figure?.dispose(); figure = null;
    if (blenderAsset) { group.remove(blenderAsset.object); blenderAsset.dispose(); }
    blenderAsset = null;
    for (const d of built.disposables) d.dispose();
    materials.dispose();
    atlas.dispose();
  };

  return {
    group,
    meshes: built.meshes,
    lights,
    update,
    dispose,
    getBudgetStats: () => ({ ...budgetStats }),
    setSconceLit,
    setChestOpen,
    setJewelTaken,
    setWallBrushed,
    get blenderReady() { return Promise.all([shellReady, figureReady]).then(([shell]) => shell); },
    getBlenderAsset: () => blenderAsset,
    getFallenFigureAsset: () => figure,
    setFigureTier,
    setShellTier,
  };
}

export {
  TREASURY_AREA_ID,
  TREASURY_BOUNDS,
  TREASURY_BUDGET,
  TREASURY_DEFAULT_SEED,
  TREASURY_DOOR,
  TREASURY_UNIT,
  type TreasuryTier,
};
