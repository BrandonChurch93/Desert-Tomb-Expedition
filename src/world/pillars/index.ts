// Phase 4 builder for Area 4 (The hall of pillars).
// Deterministic seeded PRNG, staging-in-code Three.js geometry + PBR textures (stand-in), zero external URLs, zero bpy.

import * as THREE from 'three';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import { isPartStandIn } from '../../parts/register';
import { buildPillarsGeometry, countGeometryTriangles, makeTransform } from './geometry';
import { createPillarsMaterials } from './materials';
import {
  PILLARS_AREA_ID,
  PILLARS_BOUNDS,
  PILLARS_BUDGET,
  PILLARS_DEFAULT_SEED,
  PILLARS_FAR_DOOR,
  PILLARS_LIGHTING,
  PILLARS_OPENINGS,
  PILLARS_UNIT,
  type PillarsTier,
} from './spec';
import { createPillarsTextureAtlas } from './textures';
import {
  attachBlenderAsset,
  defaultBlenderAssetIo,
  HALL_PILLARS_ASSET,
  type BlenderAssetIo,
  type LoadedBlenderAsset,
} from '../pillarsTreasury/blenderAssets';

const FLICKER_STREAM = hashString('pillars.oilTrough.flicker');

export interface PillarsBuildOptions {
  readonly seed?: number;
  readonly tier?: PillarsTier;
  /** Whether oil troughs, sconces, and braziers start lit (defaults to true for S04; set false for SP5 dark-start). */
  readonly troughsLit?: boolean;
  /** Whether the reflected mirror-to-seal beam and sun seal highlight are active (defaults to true for S04). */
  readonly beamActive?: boolean;
  /** Whether the roof hole uses escape moonlight instead of way-in daylight (defaults to false). */
  readonly escapeNight?: boolean;
  /** Reads for the Blender-built columns, lintels, floor and wall reliefs; false keeps the code-built unit. Default: the browser's own. */
  readonly blenderAssets?: BlenderAssetIo | false;
}

export interface PillarsBudgetStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
  readonly tier: PillarsTier;
}

export interface PillarsUnitResult {
  readonly group: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly lights: THREE.PointLight[];
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => PillarsBudgetStats;
  readonly setTroughsLit: (lit: boolean) => void;
  readonly setBeamActive: (active: boolean) => void;
  readonly setFarDoorOpen: (progress: number) => void;
  readonly setMirrorAngle: (index: number, yawRad: number) => void;
  readonly setEscapeNight: (isNight: boolean) => void;
  /** Resolves true once the Blender-built asset stands in the group, false when the code-built unit stays (fallback). */
  readonly blenderReady: Promise<boolean>;
  readonly getBlenderAsset: () => LoadedBlenderAsset | null;
}

/**
 * Builds the complete Phase 4 Hall of Pillars unit (Area 4).
 * 100% deterministic from `seed` and `tier`; staging in code (stand-in); well within rough-tier and unit budgets.
 */
export function buildPillarsUnit(options: PillarsBuildOptions = {}): PillarsUnitResult {
  const seed = options.seed ?? PILLARS_DEFAULT_SEED;
  const tier: PillarsTier = options.tier ?? 'rough';
  const rng = new SeededRandom(seed);

  const atlas = createPillarsTextureAtlas(seed, tier);
  const materials = createPillarsMaterials(atlas);
  const built = buildPillarsGeometry(materials, rng, tier);

  const group = new THREE.Group();
  group.name = `area_${PILLARS_AREA_ID}_${PILLARS_UNIT}`;
  group.userData = {
    isStandIn: true,
    standin: true,
    unit: PILLARS_UNIT,
    areaId: PILLARS_AREA_ID,
  };

  group.add(built.farDoorLeftPivot, built.farDoorRightPivot);
  for (const pivot of built.mirrorHeadPivots) {
    group.add(pivot);
  }
  for (const m of built.meshes) {
    if (
      m.parent !== built.farDoorLeftPivot &&
      m.parent !== built.farDoorRightPivot &&
      !built.mirrorHeadPivots.includes(m.parent as THREE.Group)
    ) {
      group.add(m);
    }
  }

  // Light 0: Roof hole opening light (`openings` on way in, `night` moonlight in escape)
  const roofLight = new THREE.PointLight(
    PILLARS_LIGHTING.roofShaft.dayColor,
    PILLARS_LIGHTING.roofShaft.dayIntensity,
    PILLARS_LIGHTING.roofShaft.distance,
    PILLARS_LIGHTING.roofShaft.decay,
  );
  roofLight.name = 'pillars_roof_hole_light';
  roofLight.position.set(
    PILLARS_LIGHTING.roofShaft.origin[0],
    PILLARS_LIGHTING.roofShaft.origin[1] - 0.6,
    PILLARS_LIGHTING.roofShaft.origin[2],
  );
  roofLight.userData = {
    isStandIn: true,
    standin: true,
    unit: PILLARS_UNIT,
    areaId: PILLARS_AREA_ID,
    lightGroup: 'openings',
  };
  group.add(roofLight);

  // Lights 1..4: Warm flickering oil-trough lights (`fires.kinds.oilTrough` in config/look.json)
  const troughLights: THREE.PointLight[] = [];
  for (const spec of PILLARS_LIGHTING.troughFireLights) {
    const light = new THREE.PointLight(
      PILLARS_LIGHTING.troughLightColor,
      PILLARS_LIGHTING.troughBaseIntensity,
      PILLARS_LIGHTING.troughDistance,
      PILLARS_LIGHTING.troughDecay,
    );
    light.name = spec.id;
    light.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    light.userData = {
      isStandIn: true,
      standin: true,
      unit: PILLARS_UNIT,
      areaId: PILLARS_AREA_ID,
      lightGroup: 'fires',
    };
    group.add(light);
    troughLights.push(light);
  }

  const lights: THREE.PointLight[] = [roofLight, ...troughLights];

  let isTroughsLit = options.troughsLit ?? true;
  let isBeamActive = options.beamActive ?? true;
  let isEscapeNight = options.escapeNight ?? false;
  let lastTime = 0;
  let farDoorOffset = 0;
  const updateSealLight = (t: number): void => {
    // The beam at the closed door is 0.24 m in radius. Once the two
    // meeting edges move beyond that footprint, no gold intercepts its light.
    const contact = 1 - THREE.MathUtils.smoothstep(farDoorOffset, 0, 0.24);
    materials.sunSealGold.emissiveIntensity = isBeamActive && !isEscapeNight
      ? contact * (2.15 + Math.sin(t * 2.4) * 0.06) : 0;
  };

  const tmpMatrix = new THREE.Matrix4();

  const applyLightingAndEffects = (t: number): void => {
    // Roof shaft: daylight on way in, cool weak moonlight in escape
    if (isEscapeNight) {
      roofLight.color.setHex(PILLARS_LIGHTING.roofShaft.nightColor);
      roofLight.intensity = PILLARS_LIGHTING.roofShaft.nightIntensity;
      materials.sunShaft.uniforms.uColor.value.setHex(PILLARS_LIGHTING.roofShaft.nightColor);
      materials.sunShaft.uniforms.uOpacity.value = 0.06;
      materials.dustMote.opacity = 0.14;
      materials.ceilingStone.emissiveIntensity = 0.0;
      materials.sunPoolUniform.value = 0.0;
    } else {
      roofLight.color.setHex(PILLARS_LIGHTING.roofShaft.dayColor);
      roofLight.intensity = PILLARS_LIGHTING.roofShaft.dayIntensity;
      materials.sunShaft.uniforms.uColor.value.setHex(0xfff5dc);
      materials.sunShaft.uniforms.uOpacity.value = 0.68;
      materials.dustMote.opacity = 0.34;
      materials.ceilingStone.emissiveIntensity = 0.62;
      materials.sunPoolUniform.value = 1.0;
    }

    // Reflected mirror beam, sunlit mirror plates & gold sun seal highlight (only active when daylight is present and beamActive)
    const showBeam = isBeamActive && !isEscapeNight;
    built.mirrorBeamMesh.visible = showBeam;
    materials.polishedMirrorBronze.emissiveIntensity = showBeam ? 2.15 : 0.0;
    materials.farDoorSurround.emissiveIntensity = showBeam ? 0.86 : 0.0;
    updateSealLight(t);

    // Oil trough, sconce, and brazier fires
    built.flameCoreMesh.visible = isTroughsLit;
    built.flameOuterMesh.visible = isTroughsLit;
    materials.patinatedBronze.emissiveIntensity = isTroughsLit ? 0.40 : 0.0;
    materials.darkOilBed.emissiveIntensity = isTroughsLit ? 0.58 : 0.0;

    for (let i = 0; i < troughLights.length; i++) {
      const light = troughLights[i];
      light.visible = isTroughsLit;
      if (!isTroughsLit) {
        light.intensity = 0;
        continue;
      }
      const n1 = smoothNoise(seed, FLICKER_STREAM, i * 2, t * PILLARS_LIGHTING.primaryFlickerHz);
      const n2 = smoothNoise(seed, FLICKER_STREAM, i * 2 + 1, t * PILLARS_LIGHTING.secondaryFlickerHz);
      const flicker = 1.0 + (n1 * 0.68 + n2 * 0.32) * PILLARS_LIGHTING.flickerAmplitude;
      light.intensity = PILLARS_LIGHTING.troughBaseIntensity * Math.max(0.65, flicker);
    }

    materials.flameCore.uniforms.uTime.value = t;
    materials.flameOuter.uniforms.uTime.value = t + 3.7;
    materials.sunShaft.uniforms.uTime.value = t;
    materials.mirrorBeam.uniforms.uTime.value = t;

    if (isTroughsLit) {
      for (let i = 0; i < built.flameSeeds.length; i++) {
        const f = built.flameSeeds[i];
        const wave = Math.sin(t * 9.5 + f.phase) * 0.5 + Math.cos(t * 15.2 + f.phase * 1.7) * 0.5;
        const swayX = Math.sin(t * 6.8 + f.phase) * 0.022;
        const swayZ = Math.cos(t * 5.9 + f.phase * 1.3) * 0.022;
        const sy = f.scaleY * (0.86 + wave * 0.24);
        const sx = f.scaleX * (0.94 + wave * 0.08);

        tmpMatrix.copy(makeTransform(f.x + swayX * 0.5, f.y, f.z + swayZ * 0.5, 0, f.phase, 0, sx, sy, sx));
        built.flameCoreMesh.setMatrixAt(i, tmpMatrix);

        tmpMatrix.copy(makeTransform(f.x + swayX, f.y + 0.09, f.z + swayZ, 0, f.phase + 0.5, 0, sx * 1.15, sy * 1.12, sx * 1.15));
        built.flameOuterMesh.setMatrixAt(i, tmpMatrix);
      }
      built.flameCoreMesh.instanceMatrix.needsUpdate = true;
      built.flameOuterMesh.instanceMatrix.needsUpdate = true;
    }

    // Floating dust motes drifting slowly through the sun shaft and firelight
    for (let i = 0; i < built.dustMoteSeeds.length; i++) {
      const m = built.dustMoteSeeds[i];
      const dx = Math.sin(t * m.speed + m.phase) * 0.14;
      const dy = Math.sin(t * m.speed * 0.65 + m.phase * 1.4) * 0.1;
      const dz = Math.cos(t * m.speed * 0.8 + m.phase) * 0.14;
      tmpMatrix.copy(
        makeTransform(m.baseX + dx, m.baseY + dy, m.baseZ + dz, 0, t * 0.25 + m.phase, 0, m.size, m.size, m.size),
      );
      built.dustMotesMesh.setMatrixAt(i, tmpMatrix);
    }
    built.dustMotesMesh.instanceMatrix.needsUpdate = true;
  };

  const update = (t: number): void => {
    lastTime = t;
    applyLightingAndEffects(t);
  };

  // Initialize deterministic t = 0 state
  update(0);

  let triangles = 0;
  for (const m of built.meshes) {
    const baseTris = countGeometryTriangles(m.geometry);
    triangles += m instanceof THREE.InstancedMesh ? baseTris * m.count : baseTris;
  }

  const budgetStats: PillarsBudgetStats = {
    triangles,
    drawCalls: built.meshes.length,
    textureBytes: atlas.totalBytes,
    textureMb: Number((atlas.totalBytes / (1024 * 1024)).toFixed(3)),
    lights: lights.length,
    tier,
  };

  const setTroughsLit = (lit: boolean): void => {
    isTroughsLit = lit;
    applyLightingAndEffects(lastTime);
  };

  const setBeamActive = (active: boolean): void => {
    isBeamActive = active;
    applyLightingAndEffects(lastTime);
  };

  const sealLeftObj = built.farDoorLeftPivot.getObjectByName('pillars_sun_seal_left');
  const sealRightObj = built.farDoorRightPivot.getObjectByName('pillars_sun_seal_right');
  const sealBaseZ = PILLARS_FAR_DOOR.sealCentre[2] - PILLARS_FAR_DOOR.leafLeftCentre[2];

  const setFarDoorOpen = (progress: number): void => {
    const clamped = Math.max(0, Math.min(1, progress));
    const offset = clamped * PILLARS_FAR_DOOR.slideDistanceM;
    farDoorOffset = offset;
    updateSealLight(lastTime);
    built.farDoorLeftPivot.position.x = PILLARS_FAR_DOOR.leafLeftCentre[0] - offset;
    built.farDoorRightPivot.position.x = PILLARS_FAR_DOOR.leafRightCentre[0] + offset;
    // Tuck retracted seal halves 6 cm deeper inside the pylon pocket piers when open so rays never poke through
    const sealZ = sealBaseZ - 0.06 * clamped;
    if (sealLeftObj) sealLeftObj.position.z = sealZ;
    if (sealRightObj) sealRightObj.position.z = sealZ;
  };

  const setMirrorAngle = (index: number, yawRad: number): void => {
    const pivot = built.mirrorHeadPivots[index];
    if (pivot && pivot.rotation.y !== yawRad) {
      pivot.rotation.y = yawRad;
      const sc = pivot.scale.x;
      pivot.updateMatrix();
      built.mirrorBezelsMesh.setMatrixAt(index, pivot.matrix);
      built.mirrorFacesMesh.setMatrixAt(index, makeTransform(pivot.position.x, pivot.position.y, pivot.position.z, 0, yawRad, 0, sc, sc, 1));
      built.mirrorBezelsMesh.instanceMatrix.needsUpdate = true;
      built.mirrorFacesMesh.instanceMatrix.needsUpdate = true;
      built.mirrorBezelsMesh.boundingBox = null;
      built.mirrorBezelsMesh.boundingSphere = null;
      built.mirrorFacesMesh.boundingBox = null;
      built.mirrorFacesMesh.boundingSphere = null;
    }
  };

  const setEscapeNight = (isNight: boolean): void => {
    isEscapeNight = isNight;
    applyLightingAndEffects(lastTime);
  };

/**
 * One-time load pass on the Hall of Pillars Blender albedo atlas (floor strip u >= 0.3125 only;
 * column strip u < 0.3125 is untouched). Softens harsh dark drawn-line floor cracks into warm,
 * dust-settled sandstone fractures with zero per-frame shader cost.
 */
function softenHallFloorCracks(map: THREE.Texture | null): void {
  if (!map || typeof document === 'undefined') return;
  const img = map.image as { width?: number; height?: number } | undefined;
  const w = img?.width ?? 0;
  const h = img?.height ?? 0;
  if (w < 64 || h < 64) return;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);

  const startX = Math.ceil(w * 0.3125);
  const stripW = w - startX;
  const imgData = ctx.getImageData(startX, 0, stripW, h);
  const d = imgData.data;

  const hash2 = (ix: number, iy: number): number => {
    let n = (ix * 374761393 + iy * 668265263) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const valueNoise = (x: number, y: number, period: number): number => {
    const sx = x / period;
    const sy = y / period;
    const ix = Math.floor(sx);
    const iy = Math.floor(sy);
    const fx = sx - ix;
    const fy = sy - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const e = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + e) * ux * uy;
  };

  for (let py = 0; py < h; py++) {
    const rowOff = py * stripW;
    for (let px = 0; px < stripW; px++) {
      const idx = (rowOff + px) * 4;
      const r = d[idx]!;
      const g = d[idx + 1]!;
      const b = d[idx + 2]!;
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      if (luma >= 126) continue;

      const t = Math.max(0, Math.min(1, (126 - luma) / 66));
      const fCrack = t * t * (3 - 2 * t);
      const wx = px + startX;
      const pocket = valueNoise(wx, py, 44);
      const grain = valueNoise(wx + 19, py + 7, 5);
      const pocketBlend = Math.max(0, Math.min(1, (pocket - 0.28) / 0.46));
      const grainMod = 0.92 + 0.16 * grain;

      // Warm settled desert sand dust filling drawn floor fractures into natural sandstone crevices
      const dustR = (136 + 26 * pocketBlend) * grainMod;
      const dustG = (114 + 26 * pocketBlend) * grainMod;
      const dustB = (86 + 24 * pocketBlend) * grainMod;

      const mixAmt = Math.min(0.94, fCrack * (0.74 + 0.24 * pocket) * (0.90 + 0.20 * grain));
      d[idx] = Math.round(r + (dustR - r) * mixAmt);
      d[idx + 1] = Math.round(g + (dustG - g) * mixAmt);
      d[idx + 2] = Math.round(b + (dustB - b) * mixAmt);
    }
  }

  ctx.putImageData(imgData, startX, 0);
  map.image = canvas;
  map.needsUpdate = true;
}

/**
 * One-time load pass on the Hall of Pillars Blender column strip (u < 0.3125, lower painted
 * chevron/dot band v in [0.62, 0.94]). Compresses near-white 255-clipped yellow pigment albedo
 * and lifts matte tempera roughness so close oil-trough and carried-torch firelight never blows
 * out into a flat yellow-white patch, with zero per-frame shader cost.
 */
function temperHallColumnHighlights(
  albedoMap: THREE.Texture | null,
  ormMap: THREE.Texture | null,
): void {
  if (typeof document === 'undefined') return;
  const smoothstep01 = (x: number): number => {
    const t = Math.max(0, Math.min(1, x));
    return t * t * (3 - 2 * t);
  };
  const bandWeight = (v: number): number =>
    smoothstep01((v - 0.61) / 0.06) * (1 - smoothstep01((v - 0.96) / 0.04));

  if (albedoMap) {
    const img = albedoMap.image as { width?: number; height?: number } | undefined;
    const w = img?.width ?? 0;
    const h = img?.height ?? 0;
    if (w >= 64 && h >= 64) {
      const colW = Math.floor(w * 0.3125);
      const y0 = Math.floor(h * 0.60);
      const y1 = Math.min(h, Math.ceil(h * 0.995));
      const bandH = y1 - y0;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);
        const imgData = ctx.getImageData(0, y0, colW, bandH);
        const d = imgData.data;
        for (let py = 0; py < bandH; py++) {
          const wBand = bandWeight((y0 + py) / h);
          if (wBand <= 0) continue;
          const rowOff = py * colW;
          for (let px = 0; px < colW; px++) {
            const idx = (rowOff + px) * 4;
            const r = d[idx]!;
            const g = d[idx + 1]!;
            const b = d[idx + 2]!;
            if (r <= 130 && g <= 105) continue;
            const targetR = r > 130 ? 130 + (r - 130) * 0.30 : r;
            const targetG = g > 105 ? 105 + (g - 105) * 0.28 : g;
            const targetB = b > 72 ? 72 + (b - 72) * 0.38 : b;
            d[idx] = Math.round(r + (targetR - r) * wBand);
            d[idx + 1] = Math.round(g + (targetG - g) * wBand);
            d[idx + 2] = Math.round(b + (targetB - b) * wBand);
          }
        }
        ctx.putImageData(imgData, 0, y0);
        albedoMap.image = canvas;
        albedoMap.needsUpdate = true;
      }
    }
  }

  if (ormMap) {
    const img = ormMap.image as { width?: number; height?: number } | undefined;
    const w = img?.width ?? 0;
    const h = img?.height ?? 0;
    if (w >= 64 && h >= 64) {
      const colW = Math.floor(w * 0.3125);
      const y0 = Math.floor(h * 0.60);
      const y1 = Math.min(h, Math.ceil(h * 0.995));
      const bandH = y1 - y0;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);
        const imgData = ctx.getImageData(0, y0, colW, bandH);
        const d = imgData.data;
        for (let py = 0; py < bandH; py++) {
          const wBand = bandWeight((y0 + py) / h);
          if (wBand <= 0) continue;
          const rowOff = py * colW;
          for (let px = 0; px < colW; px++) {
            const idx = (rowOff + px) * 4;
            const rough = d[idx + 1]!;
            const met = d[idx + 2]!;
            const targetRough = Math.max(rough, 204);
            const targetMet = Math.min(met, Math.round(met * 0.15));
            d[idx + 1] = Math.round(rough + (targetRough - rough) * wBand);
            d[idx + 2] = Math.round(met + (targetMet - met) * wBand);
          }
        }
        ctx.putImageData(imgData, 0, y0);
        ormMap.image = canvas;
        ormMap.needsUpdate = true;
      }
    }
  }
}

/**
 * Tones down the four bright side-wall mural relief panels baked into the
 * Blender hall_pillars mesh (|x| > 4.78, y in (-2.95, 3.6)) via vertex colors
 * so they seat into S04's dark soot-streaked side walls without glowing at the
 * frame edges. Columns, lintels, and floor vertices stay untouched (1, 1, 1).
 */
function toneHallWallPanels(asset: LoadedBlenderAsset): void {
  let touched = false;
  asset.object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const geom = child.geometry as THREE.BufferGeometry | undefined;
    const pos = geom?.getAttribute('position');
    const norm = geom?.getAttribute('normal');
    if (!geom || !pos) return;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (Math.abs(x) > 4.78 && y > -2.95 && y < 3.6) {
        const h = Math.max(0, Math.min(1, (y + 2.85) / 6.4));
        const upperShade = 1.0 - 0.40 * Math.max(0, Math.min(1, (y + 0.35) / 3.8));
        const lowerSoot = 1.0 - 0.26 * Math.max(0, Math.min(1, (-1.1 - y) / 1.8));
        const sootWave = 0.5 + 0.5 * Math.cos((z + 31.6) * 1.32 + Math.sin(y * 1.1) * 0.28);
        const sootPlume = sootWave * sootWave * (1.0 - h * 0.36);
        const base = (0.26 - 0.16 * sootPlume) * upperShade * lowerSoot;
        // Warm amber firelight grazing the lower carved registers between dark charcoal vertical soot plumes
        const fireZone = Math.max(0, Math.min(1, (0.45 - y) / 3.2)) * Math.max(0, Math.min(1, (y + 2.95) / 0.55));
        const fireLick = fireZone * (1.0 - sootWave * 0.82) * 0.14;
        colors[i * 3] = base * 0.94 + fireLick * 1.32;
        colors[i * 3 + 1] = base * 0.95 + fireLick * 0.80;
        colors[i * 3 + 2] = base * 0.99 + fireLick * 0.28;
        touched = true;
      } else if (y > 4.88) {
        // Upper longitudinal ceiling architrave lintels (y in [4.94, 5.50], cleanly above column capitals <= 4.75):
        // match S04's cooler dark weathered temple limestone with a crisp pale-ivory skylight rim bounce near the roof oculus (z = -40)
        const dz = z + 40.0;
        const dx = Math.abs(x) - 2.6;
        const rim = 0.24 / (1.0 + (dz * dz + dx * dx) * 0.065);
        const topShade = 1.0 - 0.34 * Math.max(0, Math.min(1, (y - 4.94) / 0.56));
        const base = (0.32 + rim) * topShade;
        colors[i * 3] = base * 0.88;
        colors[i * 3 + 1] = base * 0.94;
        colors[i * 3 + 2] = base * 1.04;
        touched = true;
      } else if (y < -3.47) {
        // Hall sandstone floor pavers (y in [-3.485, -3.476], cleanly below column plinths):
        // cool the warm amber cast toward S04's weathered dusty pale-sand limestone and bake
        // crisp contact shading along the oil-trough plinth edges (|x| ~ 1.75..2.35)
        const ax = Math.abs(x);
        const troughEdge = Math.max(0, Math.min(1, (ax - 1.66) / 0.58));
        const contactShade = 1.0 - 0.34 * troughEdge * troughEdge;
        // Pale sunlit dust pool near the foreground right mirror stand where skylight hits the aisle (x ~ 1.15, z ~ -32)
        const dxPool = (x - 1.15) / 1.18;
        const dzPool = (z + 32.0) / 1.50;
        const sunSpill = 0.22 * Math.exp(-(dxPool * dxPool + dzPool * dzPool));
        // Warm circular solar-seal specular spill on the limestone threshold directly beneath
        // the glowing solar seal on the far double doors (seal at x = 0, z = -52.96)
        const dxSeal = x / 1.24;
        const dzSeal = (z + 51.85) / 1.95;
        const sealPool = Math.exp(-(dxSeal * dxSeal + dzSeal * dzSeal));
        const dxThresh = x / 0.78;
        const dzThresh = (z + 52.35) / 1.15;
        const sealCore = Math.exp(-(dxThresh * dxThresh + dzThresh * dzThresh));
        const floorShade = contactShade + sunSpill;
        colors[i * 3] = floorShade * 0.68 + sealPool * 2.45 + sealCore * 2.85;
        colors[i * 3 + 1] = floorShade * 0.86 + sealPool * 1.96 + sealCore * 2.15;
        colors[i * 3 + 2] = floorShade * 1.18 + sealPool * 0.96 + sealCore * 0.92;
        touched = true;
      } else if (Math.abs(x) > 2.35 && Math.abs(x) <= 4.78 && y >= -3.47 && y <= -0.45) {
        // Lower painted chevron/scale bands & column plinth bases (previously flat 1,1,1):
        // seat column bases with grounded floor/trough contact AO, wrap wall-facing flanks in deep
        // oil-smoke shadow, and catch warm upward firelight on aisle-facing lower chevron petals (matching S04)
        const aisleFacing = Math.max(0, Math.min(1, (4.35 - Math.abs(x)) / 1.55));
        const topFade = Math.max(0, Math.min(1, (-0.45 - y) / 0.55));
        const wallShadow = 1.0 - (1.0 - aisleFacing) * topFade * 0.42;
        const baseAo = 1.0 - 0.36 * Math.max(0, Math.min(1, (-2.75 - y) / 0.72));
        const fireBand = Math.sin(Math.max(0, Math.min(1, (y + 2.95) / 1.85)) * Math.PI);
        const patina = 1.0 - 0.14 * topFade - 0.08 * fireBand * aisleFacing;
        const shade = wallShadow * baseAo * patina;
        colors[i * 3] = shade;
        colors[i * 3 + 1] = shade * (1.0 - fireBand * aisleFacing * 0.04);
        colors[i * 3 + 2] = shade * (1.0 - fireBand * aisleFacing * 0.09);
        touched = true;
      } else if (Math.abs(x) > 2.35 && Math.abs(x) <= 4.78 && y > -0.45 && y <= 2.35) {
        // Middle hammered-gold column shafts: shift warm amber-copper tint toward luminous antique hammered-gold
        // on the aisle-facing curve while deepening the wall-facing shadow wrap (matching S04), zero per-frame cost
        const shaftBell = Math.sin(Math.max(0, Math.min(1, (y + 0.45) / 2.80)) * Math.PI);
        const aisleFacing = Math.max(0, Math.min(1, (4.35 - Math.abs(x)) / 1.55));
        const brassLift = shaftBell * (0.42 + 0.58 * aisleFacing);
        const shadowWrap = 1.0 - shaftBell * (1.0 - aisleFacing) * 0.18;
        colors[i * 3] = (1.0 + brassLift * 0.14) * shadowWrap;
        colors[i * 3 + 1] = (1.0 + brassLift * 0.30) * shadowWrap;
        colors[i * 3 + 2] = (1.0 + brassLift * 0.34) * shadowWrap;
        touched = true;
      } else if (Math.abs(x) > 2.35 && Math.abs(x) <= 4.78 && y > 2.35 && y <= 4.88) {
        // Upper painted-band lotus collar & flared lotus capitals (y <= 4.88, cleanly below architrave y > 4.88):
        // warm upward flame-bounce & skylight catch on the necking collar and flared capital petals,
        // with stronger lift on the far column capitals (z < -40.5) so they read crisply like S04
        const collarBell = Math.sin(Math.max(0, Math.min(1, (y - 2.35) / 2.20)) * Math.PI);
        const capBell =
          Math.max(0, Math.min(1, (y - 3.15) / 0.85)) *
          Math.max(0, Math.min(1, (4.88 - y) / 0.12));
        const depthBoost = 0.35 + 0.65 * Math.max(0, Math.min(1, (-z - 34.0) / 5.5));
        const farCap = Math.max(0, Math.min(1, (-z - 40.5) / 7.5));
        const aisleFacing = Math.max(0, Math.min(1, (4.35 - Math.abs(x)) / 1.55));
        const downBounce = norm ? Math.max(0, -norm.getY(i) * 0.65 + 0.35) : 0.65;
        const glint = collarBell * depthBoost * (0.42 + 0.58 * aisleFacing) * (0.55 + 0.45 * downBounce);
        const capLift = capBell * (0.22 + 0.78 * farCap) * (0.42 + 0.58 * aisleFacing) * (0.56 + 0.44 * downBounce);
        colors[i * 3] = 1.0 + glint * 0.34 + capLift * 1.24;
        colors[i * 3 + 1] = 1.0 + glint * 0.22 + capLift * 1.02;
        colors[i * 3 + 2] = 1.0 + glint * 0.06 + capLift * 0.64;
        touched = true;
      } else {
        colors[i * 3] = 1;
        colors[i * 3 + 1] = 1;
        colors[i * 3 + 2] = 1;
      }
    }
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  });
  if (touched) {
    asset.material.vertexColors = true;
    asset.material.needsUpdate = true;
  }
}

  let blenderAsset: LoadedBlenderAsset | null = null;
  let hallWallsObject: THREE.Object3D | null = null;
  const hallWallsDisposables: Array<{ dispose: () => void }> = [];
  let disposed = false;
  const blenderIo = options.blenderAssets === false ? null : (options.blenderAssets ?? defaultBlenderAssetIo());

  const loadHallWalls = async (io: BlenderAssetIo | null): Promise<boolean> => {
    if (!io) return false;
    try {
      const [
        wallsGlb,
        blocksAlbedo,
        blocksNormal,
        blocksOrm,
        slabAlbedo,
        slabNormal,
        slabOrm,
        wallMask,
        ceilMask,
      ] = await Promise.all([
        io.loadGlb('/assets/pillars_treasury/hall_walls.glb'),
        io.loadTexture('/assets/bridge_keyroom/blocks_albedo.png'),
        io.loadTexture('/assets/bridge_keyroom/blocks_normal.png'),
        io.loadTexture('/assets/bridge_keyroom/blocks_orm.png'),
        io.loadTexture('/assets/bridge_keyroom/slab_albedo.png'),
        io.loadTexture('/assets/bridge_keyroom/slab_normal.png'),
        io.loadTexture('/assets/bridge_keyroom/slab_orm.png'),
        io.loadTexture('/assets/pillars_treasury/hall_walls_soot_mask.png'),
        io.loadTexture('/assets/pillars_treasury/hall_ceiling_mask.png'),
      ]);
      const allTex = [
        blocksAlbedo,
        blocksNormal,
        blocksOrm,
        slabAlbedo,
        slabNormal,
        slabOrm,
        wallMask,
        ceilMask,
      ];
      if (disposed) {
        for (const t of allTex) t.dispose();
        wallsGlb.traverse((n) => {
          if (n instanceof THREE.Mesh) n.geometry.dispose();
        });
        return false;
      }
      for (const t of [blocksAlbedo, blocksNormal, blocksOrm, slabAlbedo, slabNormal, slabOrm]) {
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.flipY = false;
        t.anisotropy = 8;
      }
      blocksAlbedo.colorSpace = THREE.SRGBColorSpace;
      slabAlbedo.colorSpace = THREE.SRGBColorSpace;
      for (const t of [blocksNormal, blocksOrm, slabNormal, slabOrm]) {
        t.colorSpace = THREE.NoColorSpace;
      }
      blocksOrm.channel = 0;
      slabOrm.channel = 0;
      for (const t of [wallMask, ceilMask]) {
        t.wrapS = THREE.ClampToEdgeWrapping;
        t.wrapT = THREE.ClampToEdgeWrapping;
        t.flipY = false;
        t.colorSpace = THREE.NoColorSpace;
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        t.magFilter = THREE.LinearFilter;
      }

      materials.sandstoneWallRelief.map = blocksAlbedo;
      materials.sandstoneWallRelief.normalMap = blocksNormal;
      materials.sandstoneWallRelief.roughnessMap = blocksOrm;
      materials.sandstoneWallRelief.aoMap = blocksOrm;
      materials.wallMaskUniform.value = wallMask;
      materials.sandstoneWallRelief.needsUpdate = true;

      materials.ceilingStone.map = slabAlbedo;
      materials.ceilingStone.normalMap = slabNormal;
      materials.ceilingStone.roughnessMap = slabOrm;
      materials.ceilingStone.aoMap = slabOrm;
      materials.ceilMaskUniform.value = ceilMask;
      materials.ceilingStone.needsUpdate = true;

      const wallsStandIn = isPartStandIn('pillars.sandstone-block-walls');
      wallsGlb.name = 'pillars_hall_walls_glb';
      wallsGlb.traverse((n) => {
        if (!(n instanceof THREE.Mesh)) return;
        hallWallsDisposables.push(n.geometry);
        if (n.name === 'hall_ceiling_stone') {
          n.material = materials.ceilingStone;
          n.userData.surfaceRole = 'ceiling';
        } else {
          n.material = materials.sandstoneWallRelief;
          n.userData.surfaceRole = 'wall';
        }
        n.userData.partId = 'pillars.sandstone-block-walls';
        n.userData.standIn = wallsStandIn;
        n.castShadow = false;
        n.receiveShadow = false;
      });
      for (const t of allTex) hallWallsDisposables.push(t);
      group.add(wallsGlb);
      hallWallsObject = wallsGlb;
      return true;
    } catch {
      return false;
    }
  };

  const blenderReady = Promise.all([
    attachBlenderAsset(group, HALL_PILLARS_ASSET, blenderIo).then((asset) => {
      if (asset && disposed) {
        asset.dispose();
        blenderAsset = null;
        return false;
      }
      if (asset) {
        softenHallFloorCracks(asset.material.map);
        temperHallColumnHighlights(asset.material.map, asset.material.roughnessMap);
        toneHallWallPanels(asset);
      }
      blenderAsset = asset;
      return blenderAsset !== null;
    }),
    loadHallWalls(blenderIo),
  ]).then(([pillarsOk]) => pillarsOk);

  const dispose = (): void => {
    disposed = true;
    blenderAsset?.dispose();
    blenderAsset = null;
    if (hallWallsObject) {
      group.remove(hallWallsObject);
      hallWallsObject = null;
    }
    for (const d of hallWallsDisposables) d.dispose();
    hallWallsDisposables.length = 0;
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
    setTroughsLit,
    setBeamActive,
    setFarDoorOpen,
    setMirrorAngle,
    setEscapeNight,
    blenderReady,
    getBlenderAsset: () => blenderAsset,
  };
}

export {
  PILLARS_AREA_ID,
  PILLARS_BOUNDS,
  PILLARS_BUDGET,
  PILLARS_DEFAULT_SEED,
  PILLARS_FAR_DOOR,
  PILLARS_OPENINGS,
  PILLARS_UNIT,
  type PillarsTier,
};
