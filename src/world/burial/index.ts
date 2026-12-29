// Phase 4 builder for Area 8 (The burial chamber & sarcophagus).
// Deterministic seeded PRNG, staging-in-code Three.js geometry + PBR textures (stand-in), zero external URLs, zero bpy.

import * as THREE from 'three';
import { isTextureReadyForUpload } from '../../scene/roomWarmup';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import { loadSection } from '../../core/sectionLoadRetry';
import { buildBurialGeometry, countGeometryTriangles, makeTransform } from './geometry';
import { createBurialMaterials } from './materials';
import {
  BURIAL_AREA_ID,
  BURIAL_BOUNDS,
  BURIAL_BUDGET,
  BURIAL_DAIS,
  BURIAL_DEFAULT_SEED,
  BURIAL_DOORWAY,
  BURIAL_FIRE_LIGHTS,
  BURIAL_FLICKER,
  BURIAL_MASK,
  BURIAL_SARCOPHAGUS,
  BURIAL_UNIT,
  burialFlameRaceScale,
  burialLightRaceGain,
  type BurialTier,
} from './spec';
import { createBurialTextureAtlas } from './textures';
import { loadBurialMask, type LoadedBurialMask } from './mask/loader';
import { hideBurialChamberStaging, loadBurialChamber, type LoadedBurialChamber } from './chamber/loader';
import { loadBurialOilBasins, type LoadedBurialOilBasins } from './chamber/oilBasinsAsset';
import { loadBurialChestsAsset, type LoadedBurialChests } from './chamber/chestsAsset';
import { loadBurialCanopicJarsAsset, type LoadedBurialCanopicJars } from './chamber/canopicJarsAsset';
import { loadBurialSmokeVeilAsset } from './chamber/smokeVeilAsset';
import { loadBurialChamberHazeAsset, type LoadedBurialChamberHazeAsset } from './chamber/chamberHazeAsset';
import { loadBurialDoorwayHazeAsset, type LoadedBurialDoorwayHazeAsset } from './chamber/doorwayHazeAsset';
export { loadBurialFarDoorwayBlockerAsset } from './chamber/farDoorwayBlockerAsset';
import {
  applyBuiltBurialDustMotes,
  loadBurialDustMotesAsset,
  type LoadedBurialDustMotesAsset,
} from './chamber/dustMotesAsset';
import {
  applyBuiltBurialSandVents,
  loadBurialSandVentsAsset,
  type LoadedBurialSandVentsAsset,
} from './chamber/sandVentsAsset';
import {
  createBurialTrenchFire,
  type BurialFireCullCamera,
  type BurialFireCullGates,
  type BurialTrenchFireRig,
} from './chamber/fire';
import { getSharedFlameMaps } from '../../hands/flameMaps';
import { BURIAL_GARLANDS_LOADED_NAME } from './garlandsLoader';
import { loadBurialMummyProps, type LoadedBurialMummyProps } from './mummyLoader';
import {
  collectUniqueTexturesFromRoots,
  createBurialEscapeTextureController,
} from './escapeTextureRelease';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { attachBurialScarabs, type BurialScarabsHandle } from './scarabsMount';

const FLICKER_STREAM = hashString('burial.fires.flicker');

/** Deferred section name for the Burial Chamber in `BlockoutSceneCore` (Ruling 538pa). */
export const BURIAL_SECTION = 'burial';

export interface BurialBuildOptions {
  readonly seed?: number;
  readonly tier?: BurialTier;
  /** Whether the oil channel and short fire troughs start lit (defaults to true; set false for SP5 dark-start gameplay). */
  readonly firesLit?: boolean;
  /** Optional asset loader override for Burial scarabs (defaults to browser GLB/texture loader; null in Node). */
  readonly blenderAssetIo?: BlenderAssetIo | null;
}

export interface BurialBudgetStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
  readonly tier: BurialTier;
}

export interface BurialUnitResult {
  readonly group: THREE.Group;
  readonly sarcophagusLid: THREE.Group;
  readonly maskGroup: THREE.Group;
  /** In the browser: settles when the in-work mask model has joined `maskGroup` (null if it could not load; the stand-in then stays). */
  readonly maskReady: Promise<LoadedBurialMask | null>;
  readonly meshes: THREE.Mesh[];
  readonly lights: THREE.PointLight[];
  readonly setLidSlide: (frac: number) => void;
  /** In the browser: settles when the in-work wrapped body and offering mounds have joined `group` (null if they could not load; the stand-ins then stay). */
  readonly mummyReady: Promise<LoadedBurialMummyProps | null>;
  readonly setMaskTaken: (taken: boolean, onStone?: boolean) => void;
  readonly setFiresLit: (lit: boolean, progress?: number) => void;
  /** Triggers or resets the Point 17 Burial scarab scatter when light reaches Area 8. */
  readonly setCreaturesScattered?: (scattered: boolean, scatterStartTime?: number) => void;
  readonly setFireViewer: (
    eye?: readonly [number, number, number] | null,
    camera?: BurialFireCullCamera | null,
    extraCameras?: readonly BurialFireCullCamera[] | null,
    gates?: BurialFireCullGates | null,
  ) => void;
  /** Release invisible Burial textures during escape and queue 1-map/frame walk-back uploads (Ruling 538jf). */
  readonly syncEscapeTextures: (
    eyeZ: number,
    escapeActive: boolean,
    burialRoomVisible: boolean,
    doorwaySealed?: boolean,
  ) => void;
  /** Uploads at most ONE queued Burial texture per drawn frame on walk-back (Ruling 538jf). */
  readonly pumpEscapeTextureUpload: (renderer: Pick<THREE.WebGLRenderer, 'initTexture'> | null | undefined) => boolean;
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => BurialBudgetStats;
  /** Resolves once the hall and sarcophagus built in Blender have replaced their staging (browser only; null in Node). */
  readonly chamberReady: Promise<LoadedBurialChamber | null>;
  /** Resolves once the instanced Point 17 Burial scarabs have mounted (browser or injected io; null in Node). */
  readonly scarabsReady?: Promise<BurialScarabsHandle | null>;
}

/**
 * Builds the complete Phase 4 Burial Chamber & Sarcophagus unit (Area 8).
 * 100% deterministic from `seed` and `tier`; staging in code (stand-in); well within unit and rough-tier budgets.
 */
export function buildBurialUnit(options: BurialBuildOptions = {}): BurialUnitResult {
  const seed = options.seed ?? BURIAL_DEFAULT_SEED;
  const tier: BurialTier = options.tier ?? 'rough';
  const rng = new SeededRandom(seed);

  const vesselFireLitUniform = { value: 0 };
  const atlas = createBurialTextureAtlas(seed, tier);
  const materials = createBurialMaterials(atlas, vesselFireLitUniform);
  const built = buildBurialGeometry(materials, rng, tier);

  const group = new THREE.Group();
  group.name = `area_${BURIAL_AREA_ID}_${BURIAL_UNIT}`;
  group.userData = {
    isStandIn: true,
    standin: true,
    unit: BURIAL_UNIT,
    areaId: BURIAL_AREA_ID,
  };

  group.add(built.sarcophagusLid);
  group.add(built.maskGroup);
  for (const m of built.meshes) {
    if (m.parent !== built.sarcophagusLid && m.parent !== built.maskGroup) {
      group.add(m);
    }
  }

  // Create the 4 flickering fire PointLights (back oil channel + two short front troughs)
  const lights: THREE.PointLight[] = BURIAL_FIRE_LIGHTS.map((spec) => {
    const light = new THREE.PointLight(spec.color, spec.baseIntensity, spec.distance, spec.decay);
    light.name = spec.id;
    light.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    light.userData = {
      isStandIn: true,
      standin: true,
      unit: BURIAL_UNIT,
      areaId: BURIAL_AREA_ID,
      lightGroup: 'fires',
    };
    group.add(light);
    return light;
  });

  let isFiresLit = options.firesLit ?? true;
  let fireProgress = isFiresLit ? 1 : 0;
  let isMaskTaken = false;
  let isMaskOnStone = true;
  let lastTime = 0;
  let builtChamber: LoadedBurialChamber | null = null;
  let trenchFire: BurialTrenchFireRig | null = null;
  let fireViewerEye: readonly [number, number, number] | null = null;
  let fireViewerCamera: BurialFireCullCamera | null = null;
  let fireViewerExtraCameras: readonly BurialFireCullCamera[] | null = null;
  let fireViewerGates: BurialFireCullGates | null = null;
  let disposed = false;
  const setFireViewer = (
    eye?: readonly [number, number, number] | null,
    camera?: BurialFireCullCamera | null,
    extraCameras?: readonly BurialFireCullCamera[] | null,
    gates?: BurialFireCullGates | null,
  ): void => {
    fireViewerEye = eye ?? null;
    fireViewerCamera = camera ?? null;
    fireViewerExtraCameras = extraCameras ?? null;
    fireViewerGates = gates ?? null;
    trenchFire?.setViewer(fireViewerEye, fireViewerCamera, fireViewerExtraCameras, fireViewerGates);
  };
  const escapeTexCtrl = createBurialEscapeTextureController();
  let lastEscapeEyeZ = -110;
  let lastEscapeActive = false;
  let lastBurialRoomVisible = true;
  const tmpMatrix = new THREE.Matrix4();

  const applyFireState = (t: number): void => {
    // once the built chamber stands, its own trench fire and haze take the place of the staging's cones and sheets
    const stagingFire = isFiresLit && trenchFire === null;
    built.flameCoresMesh.visible = stagingFire;
    built.flameOuterMesh.visible = stagingFire;
    built.ceilingSmokeMesh.visible = stagingFire;
    // Keep dustMotesMesh visible with scale=0 when unlit so its shader compiles before burial_lit (0 new shaders at f0437),
    // and restore default frustum culling when lit for pixel-identical rendering.
    built.dustMotesMesh.visible = true;
    built.dustMotesMesh.frustumCulled = isFiresLit;
    built.dustMotesMesh.scale.setScalar(isFiresLit ? 1 : 0);

    let flickerSum = 0;
    for (let i = 0; i < lights.length; i++) {
      const light = lights[i];
      const spec = BURIAL_FIRE_LIGHTS[i];
      // Keep light.visible=true and gate intensity so NUM_POINT_LIGHTS stays constant
      // across the burial_entry -> burial_lit transition (no mid-walk shader recompile).
      if (!isFiresLit) {
        light.intensity = 0;
        continue;
      }
      const n1 = smoothNoise(seed, FLICKER_STREAM, i * 2, t * BURIAL_FLICKER.primaryHz + spec.phaseOffset);
      const n2 = smoothNoise(seed, FLICKER_STREAM, i * 2 + 1, t * BURIAL_FLICKER.secondaryHz + spec.phaseOffset);
      const flicker = 1.0 + (n1 * 0.68 + n2 * 0.32) * BURIAL_FLICKER.amplitude;
      const clampedFlicker = Math.max(0.65, flicker);
      light.intensity = spec.baseIntensity * clampedFlicker * burialLightRaceGain(spec.id, fireProgress);
      flickerSum += clampedFlicker;
    }
    const meanFlicker = lights.length > 0 && isFiresLit ? flickerSum / lights.length : 1;
    const chamberFireHeat = meanFlicker * (0.25 + 0.75 * fireProgress);
    builtChamber?.setFiresLit(isFiresLit, chamberFireHeat);
    trenchFire?.setLit(isFiresLit, meanFlicker, fireProgress);
    trenchFire?.update(t);
    vesselFireLitUniform.value = isFiresLit ? chamberFireHeat : 0;

    if (!isFiresLit) return;

    // Update animated flame tongues along the back channel and both short troughs
    for (let i = 0; i < built.flameSeeds.length; i++) {
      const f = built.flameSeeds[i];
      const raceScale = burialFlameRaceScale(f.baseX, f.baseZ, fireProgress);
      const wave = Math.sin(t * f.speed + f.phase);
      const wave2 = Math.cos(t * f.speed * 1.43 + f.phase * 1.7);
      const hMul = (0.85 + wave * 0.22 + wave2 * 0.1) * raceScale;
      const swayX = wave2 * 0.018;
      const swayZ = wave * 0.014;
      const tiltZ = wave2 * 0.12;

      tmpMatrix.copy(
        makeTransform(
          f.baseX + swayX * 0.5,
          f.baseY,
          f.baseZ + swayZ * 0.5,
          0,
          f.phase,
          tiltZ * 0.6,
          f.scaleX * 0.72 * raceScale,
          f.scaleY * hMul * 0.78,
          f.scaleZ * 0.72 * raceScale,
        ),
      );
      built.flameCoresMesh.setMatrixAt(i, tmpMatrix);

      tmpMatrix.copy(
        makeTransform(
          f.baseX + swayX,
          f.baseY,
          f.baseZ + swayZ,
          0,
          f.phase * 1.3,
          tiltZ,
          f.scaleX * (1.0 + wave * 0.08) * raceScale,
          f.scaleY * hMul,
          f.scaleZ * (1.0 + wave2 * 0.08) * raceScale,
        ),
      );
      built.flameOuterMesh.setMatrixAt(i, tmpMatrix);
    }
    built.flameCoresMesh.instanceMatrix.needsUpdate = true;
    built.flameOuterMesh.instanceMatrix.needsUpdate = true;
  };

  const refinedPropMats: THREE.Material[] = [];
  let canopicJarsRefined = false;
  let torchStandRefined = false;
  const refineDaisCanopicJars = (): void => {
    if ((canopicJarsRefined && torchStandRefined) || !group.parent) return;
    let root: THREE.Object3D = group;
    while (root.parent) root = root.parent;
    if (!torchStandRefined) {
      const holdersGroup = root.getObjectByName('iron-torch-holders');
      const stand = holdersGroup?.getObjectByName('holder_sarcophagus');
      if (stand) {
        torchStandRefined = true;
        const applyTorchStandRimShader = (mat: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial => {
          const cloned = mat.clone();
          cloned.customProgramCacheKey = () => 'burial.dais.torchStandRim.v2';
          cloned.onBeforeCompile = (shader) => {
            shader.uniforms.uBurialVesselFireLit = vesselFireLitUniform;
            shader.fragmentShader = shader.fragmentShader
              .replace('#include <common>', '#include <common>\nuniform float uBurialVesselFireLit;')
              .replace(
                '#include <lights_fragment_end>',
                `#include <lights_fragment_end>
                if ( uBurialVesselFireLit > 0.001 ) {
                  // Hairline warm rear-trough firelight cylindrical specular rim on the dais standing torch pole (Re-Judge 156 Gap #2 / T86; zero when unlit)
                  float _tsNdv = clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );
                  float _tsF1 = 1.0 - _tsNdv;
                  float _tsVert = 1.0 - smoothstep( 0.42, 0.82, abs( normal.y ) );
                  float _tsRim = _tsF1 * _tsF1 * sqrt( _tsF1 ) * ( 0.22 + 0.78 * _tsVert );
                  float _tsHair = _tsRim * _tsF1 * _tsF1;
                  reflectedLight.indirectSpecular += ( vec3( 0.56, 0.23, 0.042 ) * _tsHair
                    + vec3( 0.16, 0.068, 0.015 ) * _tsRim ) * uBurialVesselFireLit;
                  reflectedLight.indirectDiffuse += vec3( 0.048, 0.019, 0.005 ) * _tsRim * uBurialVesselFireLit;
                }`,
              );
          };
          refinedPropMats.push(cloned);
          return cloned;
        };
        stand.traverse((node) => {
          const mesh = node as THREE.Mesh;
          if (!mesh.isMesh) return;
          if (Array.isArray(mesh.material)) {
            mesh.material = mesh.material.map((m) =>
              m instanceof THREE.MeshStandardMaterial ? applyTorchStandRimShader(m) : m,
            );
          } else if (mesh.material instanceof THREE.MeshStandardMaterial) {
            mesh.material = applyTorchStandRimShader(mesh.material);
          }
        });
      }
    }
    if (canopicJarsRefined) return;
    const propsGroup = root.getObjectByName('world_props_dressing');
    if (!propsGroup) return;
    const fl = propsGroup.getObjectByName('burial_dais_fl_canopic_jar');
    const fr = propsGroup.getObjectByName('burial_dais_fr_canopic_jar');
    const bl = propsGroup.getObjectByName('burial_dais_bl_offering_bowl');
    const br = propsGroup.getObjectByName('burial_dais_br_urn_terracotta');
    if (!fl && !fr && !bl && !br) return;
    canopicJarsRefined = true;
    const applyAlabasterShader = (mat: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial => {
      const cloned = mat.clone();
      cloned.roughness = 0.56;
      cloned.customProgramCacheKey = () => 'burial.canopic.alabasterVeins.v3';
      cloned.onBeforeCompile = (shader) => {
        shader.uniforms.uBurialVesselFireLit = vesselFireLitUniform;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vAlabPos;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlabPos = position;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vAlabPos;\nuniform float uBurialVesselFireLit;')
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
            {
              // Banded Egyptian calcite/alabaster horizontal strata veining + warm honey depth + dark base contact skirt
              float _y = vAlabPos.y;
              float _w = abs( fract( _y * 13.0 + ( vAlabPos.x - vAlabPos.z ) * 2.6 ) * 2.0 - 1.0 );
              float _v = abs( fract( _y * 29.0 - ( vAlabPos.x + vAlabPos.z ) * 4.0 ) * 2.0 - 1.0 );
              vec3 _vein = mix( vec3( 0.48, 0.37, 0.25 ), vec3( 0.86, 0.76, 0.58 ), _w * 0.65 + _v * 0.35 );
              float _baseAo = mix( 0.24, 1.0, smoothstep( 0.0, 0.16, _y ) );
              diffuseColor.rgb *= _vein * _baseAo;
            }`,
          )
          .replace(
            '#include <lights_fragment_end>',
            `#include <lights_fragment_end>
            if ( uBurialVesselFireLit > 0.001 ) {
              // Warm oil-flame rim catch on the sculpted dark animal-head canopic lid & gilded collar trim (zero when fires are out, polish 174)
              float _lidMask = smoothstep( 0.22, 0.30, vAlabPos.y );
              if ( _lidMask > 0.001 ) {
                float _jf1 = 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );
                float _jRim = _jf1 * _jf1 * _jf1;
                reflectedLight.indirectSpecular += ( vec3( 0.26, 0.125, 0.032 ) * _jRim
                  + vec3( 0.028, 0.014, 0.004 ) * _jf1 ) * _lidMask * uBurialVesselFireLit;
              }
            }`,
          );
      };
      refinedPropMats.push(cloned);
      return cloned;
    };
    const applyVesselFireRimShader = (mat: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial => {
      const cloned = mat.clone();
      cloned.customProgramCacheKey = () => 'burial.dais.vesselFireRim.v2';
      cloned.onBeforeCompile = (shader) => {
        shader.uniforms.uBurialVesselFireLit = vesselFireLitUniform;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vVesselPos;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvVesselPos = position;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vVesselPos;\nuniform float uBurialVesselFireLit;')
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
            // Wheel-thrown terracotta lathe rings, shoulder patina band, and base-to-dais contact shadow (T82)
            float _vLathe = 0.94 + 0.06 * sin( vVesselPos.y * 92.0 );
            float _vBaseAo = mix( 0.34, 1.0, smoothstep( 0.0, 0.085, vVesselPos.y ) );
            float _vBand = 1.0 - 0.18 * exp( -pow( ( vVesselPos.y - 0.34 ) * 22.0, 2.0 ) );
            diffuseColor.rgb *= _vLathe * _vBaseAo * _vBand;`,
          )
          .replace(
            '#include <lights_fragment_end>',
            `#include <lights_fragment_end>
            if ( uBurialVesselFireLit > 0.001 ) {
              // Crisp warm rear-trough firelight Fresnel rim wrap + glazed terracotta/bronze specular edge catch (zero when fires are out, T82)
              float _vf1 = 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );
              float _vRim = _vf1 * _vf1 * _vf1;
              float _vShoulder = smoothstep( 0.06, 0.24, vVesselPos.y );
              reflectedLight.indirectDiffuse += ( vec3( 0.56, 0.22, 0.040 ) * _vRim * ( 0.30 + 1.45 * diffuseColor.rgb )
                + vec3( 0.070, 0.028, 0.007 ) * diffuseColor.rgb * _vShoulder ) * uBurialVesselFireLit;
              reflectedLight.indirectSpecular += vec3( 0.34, 0.155, 0.036 ) * _vRim * _vShoulder * uBurialVesselFireLit;
            }`,
          );
      };
      refinedPropMats.push(cloned);
      return cloned;
    };
    for (const jar of [fl, fr]) {
      if (!jar) continue;
      jar.traverse((node) => {
        const mesh = node as THREE.Mesh;
        if (!mesh.isMesh) return;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) =>
            m instanceof THREE.MeshStandardMaterial ? applyAlabasterShader(m) : m,
          );
        } else if (mesh.material instanceof THREE.MeshStandardMaterial) {
          mesh.material = applyAlabasterShader(mesh.material);
        }
      });
    }
    for (const vessel of [bl, br]) {
      if (!vessel) continue;
      vessel.traverse((node) => {
        const mesh = node as THREE.Mesh;
        if (!mesh.isMesh) return;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) =>
            m instanceof THREE.MeshStandardMaterial ? applyVesselFireRimShader(m) : m,
          );
        } else if (mesh.material instanceof THREE.MeshStandardMaterial) {
          mesh.material = applyVesselFireRimShader(mesh.material);
        }
      });
    }
  };

  let scarabs: BurialScarabsHandle | null = null;
  let creaturesScattered = false;
  let creatureScatterStartTime: number | null = null;

  const setCreaturesScattered = (scattered: boolean, scatterStartTime?: number): void => {
    if (!scattered) {
      creaturesScattered = false;
      creatureScatterStartTime = null;
    } else if (!creaturesScattered) {
      creaturesScattered = true;
      creatureScatterStartTime = scatterStartTime ?? lastTime;
    } else if (scatterStartTime !== undefined && creatureScatterStartTime === null) {
      creatureScatterStartTime = scatterStartTime;
    }
    scarabs?.update(lastTime, creatureScatterStartTime);
  };

  const update = (t: number): void => {
    lastTime = t;
    escapeTexCtrl.allowOneUploadThisFrame();
    refineDaisCanopicJars();
    applyFireState(t);
    scarabs?.update(t, creatureScatterStartTime);

    if (isFiresLit) {
      for (let i = 0; i < built.dustMoteSeeds.length; i++) {
        const m = built.dustMoteSeeds[i];
        const dx = Math.sin(t * m.speed + m.phase) * 0.08;
        const dy = Math.sin(t * m.speed * 0.65 + m.phase * 1.4) * 0.06;
        const dz = Math.cos(t * m.speed * 0.8 + m.phase) * 0.08;
        tmpMatrix.copy(
          makeTransform(
            m.baseX + dx,
            m.baseY + dy,
            m.baseZ + dz,
            0,
            t * 0.35 + m.phase,
            0,
            m.size,
            m.size,
            m.size,
          ),
        );
        built.dustMotesMesh.setMatrixAt(i, tmpMatrix);
      }
      built.dustMotesMesh.instanceMatrix.needsUpdate = true;
      // Order 495da: three.js keeps an instanced mesh's bounding sphere from the first draw, leaves the mesh out of a view
      // that misses that sphere and sorts see-through meshes by its centre. Dropped here, the sphere is worked out again
      // from the places just written (as in the Hall of Pillars, Order 495cu a).
      built.dustMotesMesh.boundingSphere = null;
    }
  };

  // Soft neutral-cool overhead reveal key light inside the open sarcophagus (S11):
  // zero when the lid is closed so chamber/gallery views are untouched; ramps smoothly with lid slide
  // so the cobalt lapis headdress tiles, burnished gold face, antique collar, beige linen, and dusty granite read true.
  const sarcophagusRevealLight = new THREE.PointLight(0xd8e2f8, 0, 2.4, 2.0);
  sarcophagusRevealLight.name = 'burial_sarcophagus_reveal_key';
  sarcophagusRevealLight.position.set(-0.18, -1.86, -110.90);
  group.add(sarcophagusRevealLight);

  let lidSlideFrac = 0;
  let loadedMask: LoadedBurialMask | null = null;
  let loadedMummy: LoadedBurialMummyProps | null = null;
  const sarcophagusWarmupKeys = new Set<string>();
  const sarcophagusWarmupQueue: THREE.Object3D[] = [];
  let sarcophagusWarmupCursor = 0;
  let sarcophagusWarmupRanThisPass = false;
  let sarcophagusWarmupRunning = false;
  const sarcophagusWarmupCamPos = new THREE.Vector3();
  const SARCOPHAGUS_WARMUP_BATCH_SIZE = 1;

  const enqueueSarcophagusWarmupRoot = (root: THREE.Object3D | null | undefined): void => {
    if (!root) return;
    root.traverse((obj) => {
      if (obj.userData?.colliderHelper === true) return;
      const meshLike = obj as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
      if (!meshLike.isMesh && !(obj as THREE.Points).isPoints && !(obj as THREE.Sprite).isSprite) return;
      const mats = Array.isArray(meshLike.material) ? meshLike.material : [meshLike.material];
      let hasNewKey = false;
      for (const m of mats) {
        if (!m) continue;
        const key = `${m.uuid}:${meshLike.isInstancedMesh ? 1 : 0}:${meshLike.isSkinnedMesh ? 1 : 0}:${obj.receiveShadow ? 1 : 0}`;
        if (!sarcophagusWarmupKeys.has(key)) {
          sarcophagusWarmupKeys.add(key);
          hasNewKey = true;
        }
      }
      if (hasNewKey) sarcophagusWarmupQueue.push(obj);
    });
  };

  const refreshSarcophagusWarmupQueue = (): void => {
    if (loadedMummy) {
      enqueueSarcophagusWarmupRoot(loadedMummy.mummy.root);
      enqueueSarcophagusWarmupRoot(loadedMummy.garlands.root);
    }
    if (loadedMask) enqueueSarcophagusWarmupRoot(loadedMask.root);
    enqueueSarcophagusWarmupRoot(group.getObjectByName(BURIAL_GARLANDS_LOADED_NAME));
    enqueueSarcophagusWarmupRoot(group.getObjectByName('burial_mummy_garlands_and_beads'));
    enqueueSarcophagusWarmupRoot(group.getObjectByName('burial_mask_gold_neck'));
  };

  let sarcophagusWarmupXrCooldown = 0;

  /**
   * Time-sliced pre-warm of the hidden sarcophagus interior meshes (Ruling 538aw Task B, Order 251).
   * Compiles at most `SARCOPHAGUS_WARMUP_BATCH_SIZE` unique-material meshes per outer player frame
   * once the player enters the Burial Chamber approach (`z <= -104.0`) while the lid is still shut,
   * pacing XR compiles with a cooldown so multiple program links never burst at `burial_unlocked`.
   */
  const stepSarcophagusInteriorWarmup = (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ): void => {
    if (disposed || lidSlideFrac > 0.001) return;
    if (sarcophagusWarmupRunning || sarcophagusWarmupRanThisPass) return;
    if (scene.userData?.skipEnvCapture === true) return;
    if (camera.parent && (camera.parent instanceof THREE.CubeCamera || camera.parent.type === 'CubeCamera')) return;
    camera.getWorldPosition(sarcophagusWarmupCamPos);
    if (sarcophagusWarmupCamPos.z > -104.0) return;
    const inXr = renderer.xr?.isPresenting === true;
    if (inXr && sarcophagusWarmupXrCooldown > 0) {
      sarcophagusWarmupXrCooldown -= 1;
      return;
    }
    refreshSarcophagusWarmupQueue();
    if (sarcophagusWarmupCursor >= sarcophagusWarmupQueue.length) return;

    sarcophagusWarmupRanThisPass = true;
    queueMicrotask(() => {
      sarcophagusWarmupRanThisPass = false;
    });
    sarcophagusWarmupRunning = true;
    try {
      const end = Math.min(sarcophagusWarmupQueue.length, sarcophagusWarmupCursor + SARCOPHAGUS_WARMUP_BATCH_SIZE);
      for (; sarcophagusWarmupCursor < end; sarcophagusWarmupCursor++) {
        const obj = sarcophagusWarmupQueue[sarcophagusWarmupCursor];
        const savedVis: Array<{ node: THREE.Object3D; visible: boolean }> = [];
        let cur: THREE.Object3D | null = obj;
        while (cur && cur !== group) {
          if (!cur.visible) {
            savedVis.push({ node: cur, visible: false });
            cur.visible = true;
          }
          cur = cur.parent;
        }
        const prevMask = obj.layers.mask;
        try {
          if (prevMask === 0) obj.layers.mask = camera.layers.mask;
          if (!inXr && typeof renderer.initTexture === 'function') {
            const rawMat = (obj as THREE.Mesh).material;
            const mats = Array.isArray(rawMat) ? rawMat : [rawMat];
            for (const m of mats) {
              if (!m) continue;
              const std = m as THREE.MeshStandardMaterial;
              for (const tex of [std.map, std.normalMap, std.roughnessMap, std.metalnessMap, std.aoMap, std.emissiveMap]) {
                if (tex && isTextureReadyForUpload(tex)) renderer.initTexture(tex);
              }
            }
          }
          if (typeof renderer.compileAsync === 'function') {
            void renderer.compileAsync(obj, camera, scene).catch(() => {});
          } else if (typeof renderer.compile === 'function') {
            renderer.compile(obj, camera, scene);
          }
          if (inXr) sarcophagusWarmupXrCooldown = 15;
        } catch {
          // Ignore transient compile errors; Three.js compiles on first draw.
        } finally {
          obj.layers.mask = prevMask;
          for (const entry of savedVis) entry.node.visible = entry.visible;
        }
      }
    } finally {
      sarcophagusWarmupRunning = false;
    }
  };

  const syncSarcophagusInteriorVisibility = (): void => {
    const open = lidSlideFrac > 0.001;
    const interiorResident = escapeTexCtrl.getBucketStatus('sarcophagusInterior') === 'resident';
    // Keep sarcophagusRevealLight.visible=true and gate intensity so opening the lid never changes NUM_POINT_LIGHTS.
    sarcophagusRevealLight.intensity = lidSlideFrac * 1.85;
    if (loadedMummy) {
      loadedMummy.mummy.root.visible = open && interiorResident;
      loadedMummy.garlands.root.visible = open && interiorResident;
    }
    if (loadedMask) loadedMask.root.visible = open && isMaskOnStone;
    const garlands = group.getObjectByName(BURIAL_GARLANDS_LOADED_NAME);
    if (garlands) garlands.visible = open && interiorResident;
    const adornments = group.getObjectByName('burial_mummy_garlands_and_beads');
    if (adornments) adornments.visible = open;
    const neck = group.getObjectByName('burial_mask_gold_neck');
    if (neck) neck.visible = open;
  };
  built.sarcophagusLid.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      const prev = o.onBeforeRender;
      o.onBeforeRender = (renderer, scene, camera, geometry, material, renderGroup) => {
        stepSarcophagusInteriorWarmup(renderer, scene, camera);
        prev.call(o, renderer, scene, camera, geometry, material, renderGroup);
      };
    }
  });

  /** Slides the heavy granite sarcophagus lid horizontally along +x (never falls). */
  const setLidSlide = (frac: number): void => {
    const clamped = Math.max(0, Math.min(1, frac));
    lidSlideFrac = clamped;
    built.sarcophagusLid.position.set(
      BURIAL_SARCOPHAGUS.lidRestCentre[0] + clamped * BURIAL_SARCOPHAGUS.lidMaxSlideX,
      BURIAL_SARCOPHAGUS.lidRestCentre[1],
      BURIAL_SARCOPHAGUS.lidRestCentre[2],
    );
    built.sarcophagusLid.rotation.set(0, 0, 0);
    syncSarcophagusInteriorVisibility();
  };

  /** Detaches/hides the resting hero gold burial mask when picked up by the walker. */
  const setMaskTaken = (taken: boolean, onStone = !taken): void => {
    isMaskTaken = taken;
    isMaskOnStone = onStone;
    built.maskGroup.visible = onStone;
    syncSarcophagusInteriorVisibility();
    escapeTexCtrl.syncState({
      escapeActive: lastEscapeActive,
      maskTaken: isMaskTaken,
      eyeZ: lastEscapeEyeZ,
      burialRoomVisible: lastBurialRoomVisible,
    });
  };

  const applyEscapeInteriorVisibility = (): void => {
    const open = lidSlideFrac > 0.001;
    const interiorResident = escapeTexCtrl.getBucketStatus('sarcophagusInterior') === 'resident';
    if (loadedMummy) {
      loadedMummy.mummy.root.visible = open && interiorResident;
      loadedMummy.garlands.root.visible = open && interiorResident;
    }
    const garlands = group.getObjectByName(BURIAL_GARLANDS_LOADED_NAME);
    if (garlands) garlands.visible = open && interiorResident;
  };

  const syncEscapeTextures = (
    eyeZ: number,
    escapeActive: boolean,
    burialRoomVisible: boolean,
    doorwaySealed = false,
  ): void => {
    lastEscapeEyeZ = eyeZ;
    lastEscapeActive = escapeActive;
    lastBurialRoomVisible = burialRoomVisible;
    escapeTexCtrl.syncState({
      escapeActive,
      maskTaken: isMaskTaken,
      eyeZ,
      burialRoomVisible,
      doorwaySealed,
    });
    applyEscapeInteriorVisibility();
  };

  const pumpEscapeTextureUpload = (
    renderer: Pick<THREE.WebGLRenderer, 'initTexture'> | null | undefined,
  ): boolean => {
    escapeTexCtrl.allowOneUploadThisFrame();
    const uploaded = escapeTexCtrl.pumpOneUpload(renderer);
    if (uploaded) applyEscapeInteriorVisibility();
    return uploaded;
  };

  const setFiresLit = (lit: boolean, progress?: number): void => {
    isFiresLit = lit;
    fireProgress = lit ? Math.max(0, Math.min(1, progress ?? 1)) : 0;
    refineDaisCanopicJars();
    applyFireState(lastTime);
  };

  let loadedOilBasins: LoadedBurialOilBasins | null = null;
  let loadedChests: LoadedBurialChests | null = null;
  let loadedCanopicJars: LoadedBurialCanopicJars | null = null;
  let loadedChamberHaze: LoadedBurialChamberHazeAsset | null = null;
  let loadedDoorwayHaze: LoadedBurialDoorwayHazeAsset | null = null;
  let loadedDustMotes: LoadedBurialDustMotesAsset | null = null;
  let loadedSandVents: LoadedBurialSandVentsAsset | null = null;
  // In live play a refused download of any made burial file retries without end (Ruling 538ou item 2, Ruling 538pa,
  // `src/core/sectionLoadRetry.ts`): this promise stays open, the section stays hidden and not ready, Door 5 holds
  // the walker, and no code-made staging is drawn in its place. Elsewhere (capture, the film, tests) it is one try.
  const chamberReady: Promise<LoadedBurialChamber | null> =
    typeof window !== 'undefined'
      ? Promise.all([
          loadSection(BURIAL_SECTION, () => loadBurialChamber({ lit: isFiresLit })),
          loadSection(BURIAL_SECTION, () => loadBurialOilBasins(group, materials.oilBasin)).catch((err) => {
            console.warn('[burial.oilBasins] load failed:', err);
            return null;
          }),
          loadSection(BURIAL_SECTION, () => loadBurialChestsAsset(group)).catch((err) => {
            console.warn('[burial.chests] load failed:', err);
            return null;
          }),
          loadSection(BURIAL_SECTION, () => loadBurialSmokeVeilAsset()).catch((err) => {
            console.warn('[burial.smokeVeil] load failed:', err);
            return null;
          }),
          loadSection(BURIAL_SECTION, () => loadBurialCanopicJarsAsset(group)).catch((err) => {
            console.warn('[burial.canopicJars] load failed:', err);
            return null;
          }),
          loadSection(BURIAL_SECTION, () => loadBurialChamberHazeAsset()).catch((err) => {
            console.warn('[burial.chamberHaze] load failed:', err);
            return null;
          }),
          loadSection(BURIAL_SECTION, () => loadBurialDoorwayHazeAsset()).catch((err) => {
            console.warn('[burial.doorwayHaze] load failed:', err);
            return null;
          }),
          loadSection(BURIAL_SECTION, () => loadBurialDustMotesAsset()).catch((err) => {
            console.warn('[burial.dustMotes] load failed:', err);
            return null;
          }),
          loadSection(BURIAL_SECTION, () => loadBurialSandVentsAsset()).catch((err) => {
            console.warn('[burial.sandVents] load failed:', err);
            return null;
          }),
          getSharedFlameMaps().ready,
        ])
          .then(
            ([
              loaded,
              oilLoaded,
              chestsLoaded,
              smokeVeilLoaded,
              canopicJarsLoaded,
              chamberHazeLoaded,
              doorwayHazeLoaded,
              dustMotesLoaded,
              sandVentsLoaded,
            ]) => {
              if (disposed) {
                loaded.dispose();
                oilLoaded?.dispose();
                chestsLoaded?.dispose();
                smokeVeilLoaded?.dispose();
                canopicJarsLoaded?.dispose();
                chamberHazeLoaded?.dispose();
                doorwayHazeLoaded?.dispose();
                dustMotesLoaded?.dispose();
                sandVentsLoaded?.dispose();
                return null;
              }
              builtChamber = loaded;
              loadedOilBasins = oilLoaded;
              loadedChests = chestsLoaded;
              loadedCanopicJars = canopicJarsLoaded;
              loadedChamberHaze = chamberHazeLoaded;
              loadedDoorwayHaze = doorwayHazeLoaded;
              loadedDustMotes = dustMotesLoaded;
              if (dustMotesLoaded) {
                applyBuiltBurialDustMotes(built.dustMotesMesh, dustMotesLoaded);
              }
              loadedSandVents = sandVentsLoaded;
              if (sandVentsLoaded) {
                applyBuiltBurialSandVents(built.sandVentTrickleMesh, sandVentsLoaded);
              }
              hideBurialChamberStaging(built.meshes);
              group.add(loaded.group);
              loaded.group.traverse((o) => {
                if ((o as THREE.Mesh).isMesh) {
                  const prev = o.onBeforeRender;
                  o.onBeforeRender = (renderer, scene, camera, geometry, material, renderGroup) => {
                    if (!canopicJarsRefined || !torchStandRefined) refineDaisCanopicJars();
                    stepSarcophagusInteriorWarmup(renderer, scene, camera);
                    prev.call(o, renderer, scene, camera, geometry, material, renderGroup);
                  };
                }
              });
              built.sarcophagusLid.add(loaded.lid);
              trenchFire = createBurialTrenchFire(seed, smokeVeilLoaded, chamberHazeLoaded, doorwayHazeLoaded);
              trenchFire.setViewer(fireViewerEye, fireViewerCamera, fireViewerExtraCameras, fireViewerGates);
              group.add(trenchFire.group);
              const chamberTextures = collectUniqueTexturesFromRoots([
                loaded.group,
                loaded.lid,
                group.getObjectByName('burial_oil_basins'),
                group.getObjectByName('burial_chests_wood'),
                group.getObjectByName('burial_canopic_jars_alabaster'),
              ]);
              for (const extra of [
                smokeVeilLoaded?.map,
                chamberHazeLoaded?.map,
                doorwayHazeLoaded?.map,
                dustMotesLoaded?.map,
                sandVentsLoaded?.map,
              ]) {
                if (extra) chamberTextures.push(extra);
              }
              escapeTexCtrl.registerBucketTextures('chamber', chamberTextures);
              applyFireState(lastTime);
              return loaded;
            },
          )
          .catch((err) => {
            console.warn('[burial.chamber] load failed:', err);
            return null;
          })
      : Promise.resolve(null);

  // Initialize deterministic rest state at t = 0
  setLidSlide(0);
  setMaskTaken(false);
  update(0);

  // Accurate triangle & draw call accounting across all meshes (including sarcophagusLid & maskGroup children)
  let triangles = 0;
  for (const m of built.meshes) {
    const baseTris = countGeometryTriangles(m.geometry);
    triangles += m instanceof THREE.InstancedMesh ? baseTris * m.count : baseTris;
  }

  const budgetStats: BurialBudgetStats = {
    triangles,
    drawCalls: built.meshes.length,
    textureBytes: atlas.totalBytes,
    textureMb: Number((atlas.totalBytes / (1024 * 1024)).toFixed(3)),
    lights: lights.length,
    tier,
  };

  // The in-work mask model (public/assets/burial/mask/) replaces the stand-in's meshes in the browser only;
  // tests and other non-browser runs keep the stand-in built in code.
  const maskReady: Promise<LoadedBurialMask | null> =
    typeof window !== 'undefined'
      ? loadSection(BURIAL_SECTION, () => loadBurialMask(built.maskGroup))
          .then((loaded) => {
            if (disposed) {
              loaded.dispose();
              return null;
            }
            loadedMask = loaded;
            escapeTexCtrl.registerBucketTextures('mask', collectUniqueTexturesFromRoots([loaded.root]));
            syncSarcophagusInteriorVisibility();
            return loaded;
          })
          .catch((err) => {
            console.warn('[burial.mask] load failed:', err);
            return null;
          })
      : Promise.resolve(null);

  // The in-work wrapped body and offering mounds (public/assets/burial/mummy/) take the place of their stand-ins in the
  // browser only; tests and other non-browser runs keep the stand-ins built in code.
  const mummyReady: Promise<LoadedBurialMummyProps | null> =
    typeof window !== 'undefined'
      ? loadSection(BURIAL_SECTION, () => loadBurialMummyProps(group, { fireLitUniform: vesselFireLitUniform }))
          .then((loaded) => {
            if (disposed) {
              loaded.dispose();
              return null;
            }
            loadedMummy = loaded;
            escapeTexCtrl.registerBucketTextures(
              'sarcophagusInterior',
              collectUniqueTexturesFromRoots([loaded.mummy.root, loaded.garlands.root]),
            );
            escapeTexCtrl.registerBucketTextures(
              'chamber',
              collectUniqueTexturesFromRoots([loaded.treasurePiles.root]),
            );
            syncSarcophagusInteriorVisibility();
            return loaded;
          })
          .catch((err) => {
            console.warn('[burial.mummy] load failed:', err);
            return null;
          })
      : Promise.resolve(null);

  const scarabsReady: Promise<BurialScarabsHandle | null> =
    options.blenderAssetIo !== undefined || typeof window !== 'undefined'
      ? loadSection(BURIAL_SECTION, () => attachBurialScarabs(group, options.blenderAssetIo, () => !disposed))
          .then((loaded) => {
            if (!loaded) return null;
            if (disposed) {
              loaded.dispose();
              return null;
            }
            scarabs = loaded;
            scarabs.update(lastTime, creatureScatterStartTime);
            return loaded;
          })
          .catch((err) => {
            console.warn('[burial.scarabs] load failed:', err);
            return null;
          })
      : Promise.resolve(null);

  const dispose = (): void => {
    disposed = true;
    escapeTexCtrl.clear();
    for (const m of refinedPropMats) m.dispose();
    refinedPropMats.length = 0;
    loadedMask?.dispose();
    loadedMask = null;
    builtChamber?.dispose();
    loadedOilBasins?.dispose();
    loadedOilBasins = null;
    loadedChests?.dispose();
    loadedChests = null;
    loadedCanopicJars?.dispose();
    loadedCanopicJars = null;
    trenchFire?.dispose();
    loadedChamberHaze?.dispose();
    loadedChamberHaze = null;
    loadedDoorwayHaze?.dispose();
    loadedDoorwayHaze = null;
    loadedDustMotes?.dispose();
    loadedDustMotes = null;
    loadedSandVents?.dispose();
    loadedSandVents = null;
    loadedMummy?.dispose();
    loadedMummy = null;
    scarabs?.dispose();
    scarabs = null;
    for (const d of built.disposables) d.dispose();
    materials.dispose();
    atlas.dispose();
  };

  return {
    group,
    sarcophagusLid: built.sarcophagusLid,
    maskGroup: built.maskGroup,
    maskReady,
    meshes: built.meshes,
    mummyReady,
    lights,
    setLidSlide,
    setMaskTaken,
    setFiresLit,
    setCreaturesScattered,
    setFireViewer,
    syncEscapeTextures,
    pumpEscapeTextureUpload,
    update,
    dispose,
    getBudgetStats: () => ({ ...budgetStats }),
    chamberReady,
    scarabsReady,
  };
}

export {
  BURIAL_AREA_ID,
  BURIAL_BOUNDS,
  BURIAL_BUDGET,
  BURIAL_DAIS,
  BURIAL_DEFAULT_SEED,
  BURIAL_DOORWAY,
  BURIAL_MASK,
  BURIAL_SARCOPHAGUS,
  BURIAL_UNIT,
  type BurialTier,
};
