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
        .replace('#include <common>', '#include <common>\nvarying vec3 vTWorldPos;\nvarying vec3 vTWorldNorm;')
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\nvTWorldNorm = normalize(mat3(modelMatrix) * objectNormal);',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvTWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vTWorldPos;
varying vec3 vTWorldNorm;
float tHash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float tVNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(tHash21(i), tHash21(i + vec2(1.0, 0.0)), u.x),
    mix(tHash21(i + vec2(0.0, 1.0)), tHash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}`,
        )
        .replace(
          '#include <opaque_fragment>',
          isHeroProp
            ? `// Warm directional focal spotlight pool on the open hero chest, hinged lid & folded cloth (SR2 05 Treasury)
          float upFacing = 0.74 + 0.26 * clamp(vTWorldNorm.y * 0.5 + 0.5, 0.0, 1.0);
          float frontFacing = 0.80 + 0.20 * clamp(-vTWorldNorm.x * 0.5 + 0.5, 0.0, 1.0);
          outgoingLight *= (1.92 * upFacing * frontFacing) * vec3(1.10, 1.01, 0.90);
          #include <opaque_fragment>`
            : `// Cool grey-taupe stone balance + velvety black rear falloff behind chests (SR2 05 Treasury)
          float onNorth = 1.0 - smoothstep(-42.30, -41.72, vTWorldPos.z);
          float onSouth = smoothstep(-37.78, -37.40, vTWorldPos.z);
          float onWest = 1.0 - smoothstep(5.55, 5.98, vTWorldPos.x);
          float onEast = smoothstep(11.36, 11.58, vTWorldPos.x);
          float onOuterWall = step(abs(vTWorldNorm.y), 0.45) * max(max(onNorth, onSouth), max(onWest, onEast));
          float luma = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
          // Preserve lapis blue pigment while cooling warm orange torch spill on limestone walls
          float isBlue = smoothstep(0.55, 0.95, outgoingLight.b / max(outgoingLight.r, 0.001));
          vec3 coolWall = vec3(luma * 0.94, luma * 0.92, luma * 0.93);
          outgoingLight = mix(outgoingLight, coolWall, onOuterWall * 0.62 * (1.0 - 0.88 * isBlue));
          // Tame muddy orange spill on rough non-metallic surfaces (stone floor, sand, pedestal, wood)
          float isNonMetal = (1.0 - smoothstep(0.12, 0.35, metalnessFactor)) * smoothstep(0.45, 0.72, roughnessFactor);
          vec3 dustyNeutral = vec3(luma * 1.00, luma * 0.95, luma * 0.89);
          outgoingLight = mix(outgoingLight, dustyNeutral, (1.0 - onOuterWall) * isNonMetal * 0.38);
          // Rough dusty desert sand & rubble mound on lower-left (replaces smooth flat pale-grey blob)
          float sandX = smoothstep(5.72, 6.08, vTWorldPos.x) * (1.0 - smoothstep(8.05, 8.50, vTWorldPos.x));
          float sandZ = smoothstep(-42.22, -41.95, vTWorldPos.z) * (1.0 - smoothstep(-40.62, -40.25, vTWorldPos.z));
          float sandY = smoothstep(-3.495, -3.455, vTWorldPos.y) * (1.0 - smoothstep(-3.02, -2.86, vTWorldPos.y));
          float onSandMound = sandX * sandZ * sandY * isNonMetal * smoothstep(0.22, 0.62, vTWorldNorm.y);
          vec2 sp = vTWorldPos.xz;
          float nMacro = tVNoise(sp * 3.6);
          float nMacroB = tVNoise((sp + vec2(0.03, 0.02)) * 3.6);
          float nMid = tVNoise(sp * 15.0 + vec2(nMacro * 1.6));
          float nMidB = tVNoise((sp + vec2(0.015, 0.012)) * 15.0 + vec2(nMacroB * 1.6));
          float r0 = sin(sp.x * 22.0 + sp.y * 12.0 + nMacro * 4.8);
          float r1 = sin((sp.x + 0.018) * 22.0 + (sp.y + 0.010) * 12.0 + nMacroB * 4.8);
          // Directional slope shading across wind-drifted sand ridges + fine desert mineral grit
          float ridgeShade = clamp(0.84 + (r1 - r0) * 0.32 + (nMidB - nMid) * 0.35, 0.56, 1.14);
          float nFine = tVNoise(sp * 72.0);
          float nGrit = tHash21(floor(sp * 210.0));
          float microPebble = smoothstep(0.84, 0.94, tVNoise(sp * 64.0 + vec2(2.7, 5.1)));
          float gritMod = mix(0.86, 1.12, nFine * 0.65 + nGrit * 0.35) * mix(1.0, 0.62, microPebble);
          float baseCrease = mix(0.68, 1.0, smoothstep(-3.49, -3.32, vTWorldPos.y));
          // Warm dusty ochre-taupe desert silt matching SR2 05 Treasury (never cool slate-grey)
          vec3 dustySandCol = vec3(luma * 0.90, luma * 0.74, luma * 0.54) * ridgeShade * gritMod * baseCrease;
          outgoingLight = mix(outgoingLight, dustySandCol, onSandMound * 0.94);
          // Antique tarnished tomb brass/bronze patina on offering vessels (detects bright glossy orange hue + metallic ORM)
          float orangeChroma = clamp((outgoingLight.r - outgoingLight.b) / max(luma, 0.015), 0.0, 2.0);
          float isOrangeVessel = smoothstep(0.58, 1.12, orangeChroma) * (1.0 - onOuterWall) * (1.0 - onSandMound);
          float isVessel = max(smoothstep(0.28, 0.65, metalnessFactor), isOrangeVessel);
          float tarnish = tVNoise(vTWorldPos.xz * 8.5 + vTWorldPos.y * 6.0) * 0.65 + tVNoise(vTWorldPos.xz * 24.0) * 0.35;
          vec3 antiqueBrass = vec3(luma * 1.02, luma * 0.84, luma * 0.50) * mix(0.54, 1.02, tarnish);
          outgoingLight = mix(outgoingLight, antiqueBrass, isVessel * 0.68);
          // Smooth velvety black falloff behind the chests into the east/NE recess (no hard edge)
          float wallDepth = 1.0 - 0.92 * smoothstep(8.75, 11.35, vTWorldPos.x);
          float roomDepth = 1.0 - 0.93 * smoothstep(10.55, 11.45, vTWorldPos.x);
          float depthFall = mix(roomDepth, wallDepth, onNorth * 0.90);
          float ceilDark = 1.0 - 0.72 * smoothstep(-1.35, -0.86, vTWorldPos.y);
          // Focal warm spotlight pool on the hero chest stack against the black recess
          float heroDist = length((vTWorldPos - vec3(10.85, -2.55, -39.96)) * vec3(1.0, 0.85, 0.95));
          float heroMask = (1.0 - smoothstep(0.35, 1.55, heroDist)) * (1.0 - onEast);
          depthFall = mix(depthFall, max(depthFall, 0.84), heroMask);
          vec3 heroTint = mix(vec3(1.0), vec3(1.12, 1.02, 0.88), heroMask);
          float heroLift = 1.0 + 1.05 * heroMask;
          // Subdue the lower-right foreground offering pedestal slab so it frames rather than steals focus
          float pedX = smoothstep(6.28, 6.58, vTWorldPos.x) * (1.0 - smoothstep(8.25, 8.60, vTWorldPos.x));
          float pedZ = smoothstep(-39.25, -38.95, vTWorldPos.z) * (1.0 - smoothstep(-37.38, -37.18, vTWorldPos.z));
          float pedY = 1.0 - smoothstep(-2.18, -2.02, vTWorldPos.y);
          float onPedestal = pedX * pedZ * pedY * isNonMetal;
          float pedShade = mix(1.0, 0.34, onPedestal);
          vec3 pedTint = mix(vec3(1.0), vec3(0.92, 0.90, 0.91), onPedestal);
          // Prevent the wall sconce point light (42 cm from west wall & 7 cm from stone backplate) from clipping a white card behind the torch
          float sconceDist = length(vTWorldPos - vec3(6.02, -1.72, -38.60));
          float notMetal = 1.0 - smoothstep(0.15, 0.40, metalnessFactor);
          float nearSconceStone = (1.0 - smoothstep(0.28, 1.45, sconceDist)) * (1.0 - smoothstep(6.05, 6.38, vTWorldPos.x)) * notMetal;
          // Smooth inverse-square-like compression specifically on the stone wall/backplate right behind the sconce
          vec3 sconceCapped = outgoingLight / (1.0 + outgoingLight * 3.8);
          outgoingLight = mix(outgoingLight, sconceCapped * 0.85, nearSconceStone);
          outgoingLight *= depthFall * ceilDark * heroLift * pedShade;
          outgoingLight *= heroTint * pedTint;
          // Soft-shoulder highlight rolloff on rough non-metallic stone so no slab or wall blows out to flat white
          vec3 softRolled = outgoingLight / (1.0 + max(outgoingLight - vec3(0.38), vec3(0.0)) * 1.45);
          outgoingLight = mix(outgoingLight, softRolled, isNonMetal * (1.0 - heroMask));
          #include <opaque_fragment>`,
        );
    };
    mat.customProgramCacheKey = () => (isHeroProp ? 'treasury-hero-spot-v2' : 'treasury-depth-falloff-v8');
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
