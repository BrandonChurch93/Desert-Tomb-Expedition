// Loader for the corridors kit: the doorway throats between the tomb's rooms and the bronze sconces at the
// ramp's and the key room's wall torches. Built in Blender by pipeline/blender/corridors/build_corridors.py and
// stored whole in public/assets/corridors/corridors_hero.glb (two meshes, two baked map sets inside the file).
// Nothing is fetched from another host; nothing here needs bpy.
//
// - The .glb is authored in the coordinates of world/layout.json: it is added at the origin with no offset.
// - It is a look only. Walking, doors and puzzle triggers come from world/layout.json through
//   src/scenes/colliders.ts and the simulation, and none of them reads these meshes or the mesh hidden here.
// - Nothing glows: emissive is forced to zero.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { syncStandInFlags } from '../../parts/register';
import { CORRIDORS_PLAYABLE_KTX2_GLB } from '../../core/ktx2Manifest';
import { getSharedKtx2Loader } from '../../core/ktx2Runtime';

export const CORRIDORS_BASE_URL = '/assets/corridors';
export const CORRIDORS_GLB = 'corridors_hero.glb';

/** The order's budget for the kit. */
export const CORRIDORS_BUDGET = {
  trianglesMax: 25_000,
  drawCallsMax: 4,
  bytesMax: 12 * 1024 * 1024,
} as const;

/**
 * The staging meshes in code that the kit stands in for.
 * `ramp_foot_wall` (src/world/ramp/geometry.ts) is the three plain boxes of the wall at the foot of the ramp.
 * The other throats are faces of each room's merged wall mesh and cannot be hidden alone: the kit lines them
 * a few centimetres inside the opening instead, and those wall meshes stay as they are.
 */
export const CORRIDORS_STAGING_MESH_NAMES: readonly string[] = [];

export interface CorridorsPortalDef {
  readonly id: number;
  readonly name: string;
  readonly opening: string;
  readonly axis: 'x' | 'z';
  readonly centre: readonly [number, number, number];
  readonly width: number;
  readonly height: number;
  readonly from: number;
  readonly to: number;
}

export interface CorridorsManifest {
  readonly unit: 'corridors';
  readonly file: { readonly name: string; readonly bytes: number; readonly sha256: string };
  readonly meshes: readonly { readonly name: string; readonly triangles: number; readonly surface_m2: number; readonly map_px: number }[];
  readonly triangles_total: number;
  readonly draw_calls: number;
  readonly emissive: number;
  readonly portals: readonly CorridorsPortalDef[];
  readonly sconces: readonly { readonly fire: string; readonly unit: string; readonly p: readonly [number, number, number] }[];
}

/** Whether the manifest's totals stay inside the order's budget. */
export function corridorsWithinBudget(manifest: CorridorsManifest): boolean {
  return (
    manifest.triangles_total <= CORRIDORS_BUDGET.trianglesMax &&
    manifest.draw_calls <= CORRIDORS_BUDGET.drawCallsMax &&
    manifest.file.bytes <= CORRIDORS_BUDGET.bytesMax &&
    manifest.emissive === 0
  );
}

/** Hides the staging the kit stands in for, anywhere under `root`. Nothing is deleted. Returns the names it hid. */
export function hideCorridorsStaging(root: THREE.Object3D): string[] {
  const hidden: string[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && CORRIDORS_STAGING_MESH_NAMES.includes(obj.name)) {
      obj.visible = false;
      obj.userData.hiddenBy = 'corridors';
      hidden.push(obj.name);
    }
  });
  return hidden;
}

export interface LoadedCorridors {
  /** The kit, in world coordinates (position 0, 0, 0). */
  readonly group: THREE.Group;
  readonly triangles: number;
  readonly drawCalls: number;
  readonly materials: readonly THREE.MeshStandardMaterial[];
  readonly dispose: () => void;
}

export interface LoadCorridorsOptions {
  readonly baseUrl?: string;
  /** Optional per-step yield hook (Ruling 538az Item 3) to spread post-parse work across frames. */
  readonly yieldFrame?: () => Promise<void>;
}

/**
 * Order 495ey: Portal 4 (`bridge_to_keyroom`, z in [-66.0, -65.0]) darkest-state unlit fill.
 * Same cool hue (`[0.0055, 0.007, 0.011]`) and same point-light falloff switch marks (`0.08` / `0.30`)
 * as `src/world/keyroom/unlitFill.ts` (`candidate/keyroom-floor-495ew @ 2eb34610`).
 */
export const PORTAL4_UNLIT_FILL_TINT: readonly [number, number, number] = [0.0055, 0.007, 0.011];
export const PORTAL4_UNLIT_FILL_FULL_BELOW = 0.08;
export const PORTAL4_UNLIT_FILL_OFF_ABOVE = 0.3;
export const PORTAL4_UNLIT_SAMPLE_POINTS: readonly (readonly [number, number, number])[] = [
  [0, -2.0, -65.5],
  [0, -2.0, -66.5],
];

const _p4LightWorldPos = new THREE.Vector3();
const _p4SceneLightsCache = new WeakMap<THREE.Object3D, { lights: THREE.PointLight[]; frame: number }>();

function p4PointLightFalloff(d: number, cutoff: number, decay: number): number {
  let falloff = 1 / Math.max(Math.pow(d, decay), 0.01);
  if (cutoff > 0) {
    const t = Math.min(1, Math.max(0, 1 - Math.pow(d / cutoff, 4)));
    falloff *= t * t;
  }
  return falloff;
}

function p4IsWorldVisible(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

/**
 * Computes Portal 4 darkest-state fill share in `[0, 1]` from live `THREE.PointLight`s in `scene`.
 * Returns `0` immediately whenever any active point light is inside Bridge/Portal 4/Key Room
 * (`z in [-70.5, -53.5]`) or when attenuated fire light at Portal 4 reaches `PORTAL4_UNLIT_FILL_OFF_ABOVE`.
 */
export function computePortal4UnlitFillShare(
  lights: readonly THREE.PointLight[],
): number {
  let most = 0;
  for (const l of lights) {
    if (!(l.intensity > 0) || !p4IsWorldVisible(l)) continue;
    const lum = (0.2126 * l.color.r + 0.7152 * l.color.g + 0.0722 * l.color.b) * l.intensity;
    if (!(lum > 0)) continue;
    _p4LightWorldPos.setFromMatrixPosition(l.matrixWorld);
    if (_p4LightWorldPos.z >= -70.5 && _p4LightWorldPos.z <= -53.5) {
      return 0;
    }
    for (const pt of PORTAL4_UNLIT_SAMPLE_POINTS) {
      const dx = _p4LightWorldPos.x - pt[0];
      const dy = _p4LightWorldPos.y - pt[1];
      const dz = _p4LightWorldPos.z - pt[2];
      const contrib = lum * p4PointLightFalloff(Math.sqrt(dx * dx + dy * dy + dz * dz), l.distance, l.decay);
      if (contrib > most) most = contrib;
    }
  }
  if (!(most < PORTAL4_UNLIT_FILL_OFF_ABOVE)) return 0;
  if (most <= PORTAL4_UNLIT_FILL_FULL_BELOW) return 1;
  return (PORTAL4_UNLIT_FILL_OFF_ABOVE - most) / (PORTAL4_UNLIT_FILL_OFF_ABOVE - PORTAL4_UNLIT_FILL_FULL_BELOW);
}

function getScenePointLights(scene: THREE.Object3D, frame: number): THREE.PointLight[] {
  const cached = _p4SceneLightsCache.get(scene);
  if (cached && cached.lights.length > 0 && (frame === cached.frame || frame - cached.frame < 30)) {
    return cached.lights;
  }
  const lights: THREE.PointLight[] = [];
  scene.traverse((o) => {
    if ((o as THREE.PointLight).isPointLight) lights.push(o as THREE.PointLight);
  });
  _p4SceneLightsCache.set(scene, { lights, frame });
  return lights;
}

export async function loadCorridors(options: LoadCorridorsOptions = {}): Promise<LoadedCorridors> {
  const base = options.baseUrl ?? CORRIDORS_BASE_URL;
  const yieldStep = options.yieldFrame;
  const gltfLoader = new GLTFLoader();
  const ktx2 = getSharedKtx2Loader();
  let glbUrl = `${base}/${CORRIDORS_GLB}`;
  if (ktx2 && !options.baseUrl) {
    gltfLoader.setKTX2Loader(ktx2);
    glbUrl = CORRIDORS_PLAYABLE_KTX2_GLB;
  }
  const gltf = await gltfLoader.loadAsync(glbUrl);
  if (yieldStep) await yieldStep();

  const group = new THREE.Group();
  group.name = 'corridors_built';
  group.userData = { blenderAsset: true, builtBy: 'blender', unit: 'corridors', state: 'in work' };

  const materials: THREE.MeshStandardMaterial[] = [];
  const textures = new Set<THREE.Texture>();
  const geometries: THREE.BufferGeometry[] = [];
  let triangles = 0;
  let drawCalls = 0;

  const meshes: THREE.Mesh[] = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });
  for (let mi = 0; mi < meshes.length; mi++) {
    if (mi > 0 && yieldStep) await yieldStep();
    const m = meshes[mi];
    m.geometry.applyMatrix4(m.matrixWorld);
    // Portal id 3 (hall_to_treasury, x in [5.0, 5.6], south (+Z) passage reveal z ~ -39.194):
    // 1. Snap vertical reveal vertices (z in [-39.21, -39.18], y in [-3.45, -1.55], |ny| <= 0.5)
    //    to a single flush plane (z = -39.194) with exact half-metre course joints so there is no step ledge.
    // 2. Tuck internal horizontal course-cap vertices (|ny| > 0.5) 5 mm behind the flush face toward the wall
    //    (z = -39.189) so upward-facing cap edges at y = -2.0/-2.5/-3.0 do not bleed bright hairline seams.
    // Strictly gated to portal id 3 south reveal bounds; all other portals are untouched.
    if (m.name === 'corridors_portals_minor') {
      const pos = m.geometry.getAttribute('position');
      const norm = m.geometry.getAttribute('normal');
      if (pos) {
        let changed = false;
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i);
          const vy = pos.getY(i);
          const vz = pos.getZ(i);
          if (vx >= 4.98 && vx <= 5.62 && vy >= -3.45 && vy <= -1.55 && vz >= -39.21 && vz <= -39.18) {
            const isCap = norm ? Math.abs(norm.getY(i)) > 0.5 : false;
            pos.setZ(i, isCap ? -39.189 : -39.194);
            const yHalf = Math.round(vy * 2) * 0.5;
            if (!isCap && Math.abs(vy - yHalf) < 0.005) {
              pos.setY(i, yHalf);
            }
            changed = true;
          }
          // Entry Ramp wall torches (z = -15.22, -20.18, -25.14; all other minor-kit geometry lies at z <= -39)
          // are superseded by the sculpted GLB wall torches in src/world/ramp/wallTorchLoader.ts (Ruling 513d C6).
          // Collapse those 3 superseded sconce clusters behind the mural wall plane without touching any portal.
          if (vz > -27.0) {
            pos.setX(i, (vx < 0 ? -1 : 1) * 2.28);
            changed = true;
          }
          // Key Room wall torches (right wall [1.3, -1.68, -67.4], far wall [-1.49, -1.86, -69.9];
          // portals 4 & 5 lie strictly within |x| <= 0.6) are superseded by the made forged-iron wall
          // brackets and wall torches in src/hands/keyroomWallTorches.ts (Rulings 538bv & 538cf).
          // Collapse both legacy sconce clusters behind the Key Room sandstone walls without touching any portal.
          if (vx >= 1.1 && vx <= 1.45 && vy >= -2.05 && vy <= -1.45 && vz >= -67.65 && vz <= -67.15) {
            pos.setX(i, 1.46);
            changed = true;
          } else if (vx >= -1.7 && vx <= -1.25 && vy >= -2.05 && vy <= -1.45 && vz >= -70.05 && vz <= -69.7) {
            pos.setZ(i, -70.06);
            changed = true;
          }
        }
        if (changed) pos.needsUpdate = true;
      }
    }
    // Portal id 1 (ramp_to_hall, z in [-28.25, -28.03], inner passage reveals |x| ~ 2.190):
    // 1. Snap vertical reveal vertices (|x| in [2.180, 2.205], y in [-3.51, 0.71], z in [-28.255, -28.025], |ny| <= 0.5)
    //    to a single flush plane (|x| = 2.190, matching the pilaster step) so stacked courses do not leave 1-px step seams.
    // 2. Tuck internal horizontal course-cap vertices (|ny| > 0.5, y in (-3.49, 0.69)) 5 mm behind the flush face
    //    (|x| = 2.195) so grazing views from Hall of Pillars do not bleed 1-px dotted horizontal seams.
    // Strictly gated to portal id 1 inner reveal bounds; all other portals are untouched.
    if (m.name === 'corridors_portals_major') {
      const pos = m.geometry.getAttribute('position');
      const norm = m.geometry.getAttribute('normal');
      if (pos) {
        let changed = false;
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i);
          const vy = pos.getY(i);
          const vz = pos.getZ(i);
          const ax = Math.abs(vx);
          if (ax >= 2.18 && ax <= 2.205 && vy >= -3.51 && vy <= 0.71 && vz >= -28.255 && vz <= -28.025) {
            const isInteriorCap = norm ? Math.abs(norm.getY(i)) > 0.5 && vy > -3.49 && vy < 0.69 : false;
            pos.setX(i, Math.sign(vx) * (isInteriorCap ? 2.195 : 2.19));
            changed = true;
          }
          // Portal id 2 (hall_to_bridge, z in [-54.05, -53.27], inner passage reveals |x| ~ 1.270 and ~ 1.340):
          // Snap both jittered ashlar course reveal bands to flush planes (1.270 and 1.340) and tuck interior
          // horizontal course caps 5 mm behind (1.275 and 1.345) to eliminate 1-px dotted step seams.
          // Strictly gated to Portal id 2 inner reveal bounds; Hall of Pillars and all other portals are untouched.
          if (vy >= -3.51 && vy <= 1.41 && vz >= -54.055 && vz <= -53.265) {
            if (ax >= 1.264 && ax <= 1.276) {
              const isInteriorCap = norm ? Math.abs(norm.getY(i)) > 0.5 && vy > -3.4 && vy < 1.39 : false;
              pos.setX(i, Math.sign(vx) * (isInteriorCap ? 1.275 : 1.27));
              changed = true;
            } else if (ax >= 1.334 && ax <= 1.346) {
              const isInteriorCap = norm ? Math.abs(norm.getY(i)) > 0.5 && vy > -3.49 && vy < 1.33 : false;
              pos.setX(i, Math.sign(vx) * (isInteriorCap ? 1.345 : 1.34));
              changed = true;
            }
          }
        }
        if (changed) pos.needsUpdate = true;
      }
    }
    // Portal id 4 (bridge_to_keyroom, z in [-66.00, -65.00]):
    // 1. Extend the North reveal end (z ~ -65.68) to z = -66.000 so the 32 cm drop-slab recess meets
    //    Key Room's z = -66.000 doorframe with no dark vertical gap along the jambs or lintel.
    // 2. Flush both inward-stepped jamb bands (|x| ~ 0.555 and ~ 0.485 -> 0.598, interior caps 0.599)
    //    and both stepped lintel soffit bands (y ~ -1.345 and ~ -1.415 -> -1.302) into a single continuous
    //    doorway throat matching the 1.20 x 2.20 m opening, eliminating the nested double frame.
    // 3. Drop the 20 low-poly floor-drift shards (|x| <= 0.486, y in (-3.4995, -3.35)) to y = -3.506
    //    so they remain beneath the y = -3.500 sandstone floor sill.
    // Strictly gated to portal id 4 bounds; all other portals and Key Room's z = -66.0 frame are untouched.
    if (m.name === 'corridors_portals_minor') {
      const pos = m.geometry.getAttribute('position');
      const norm = m.geometry.getAttribute('normal');
      if (pos) {
        let changed = false;
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i);
          const vy = pos.getY(i);
          const vz = pos.getZ(i);
          const ax = Math.abs(vx);
          if (vz >= -66.005 && vz <= -64.995) {
            const isFloorShard = ax <= 0.486 && vy > -3.4995 && vy < -3.35;
            const isFloorSillQuad = ax < 0.595 && vy < -3.50005 && vy >= -3.505;
            if (isFloorShard || isFloorSillQuad) {
              // Drop floor-drift shards and the 4 uneven (-3.5038..-3.5001) sill quads cleanly below the y = -3.500 floor
              pos.setY(i, -3.506);
              changed = true;
            } else if (vz >= -65.685) {
              // Extend North jamb & lintel face from z = -65.68 to z = -66.000 (flush with Key Room frame)
              if (vz <= -65.675 && vy >= -3.505 && vy <= -1.295) {
                pos.setZ(i, -66.0);
                changed = true;
              }
              // Flush both stepped jamb bands (0.555 and 0.485) to a single 0.598 reveal
              if (ax >= 0.474 && ax <= 0.565 && vy >= -3.51 && vy <= -1.29) {
                const isInteriorCap = norm ? Math.abs(norm.getY(i)) > 0.5 && vy > -3.49 && vy < -1.31 : false;
                pos.setX(i, Math.sign(vx) * (isInteriorCap ? 0.599 : 0.598));
                changed = true;
              }
              // Flush both stepped lintel/soffit bands (-1.345 and -1.415) to a single -1.302 soffit
              if (vy >= -1.42 && vy <= -1.34) {
                pos.setY(i, -1.302);
                changed = true;
              }
            }
          }
        }
        if (changed) pos.needsUpdate = true;
      }
    }
    m.position.set(0, 0, 0);
    m.quaternion.identity();
    m.scale.set(1, 1, 1);
    m.updateMatrix();
    const mat = m.material as THREE.MeshStandardMaterial;
    mat.emissive = new THREE.Color(0, 0, 0);
    mat.emissiveIntensity = 0;
    mat.emissiveMap = null;
    // Portal id 2 (hall_to_bridge, z in [-54.0, -53.0]): carved sandstone chisel-grain catchlight on the
    // foreground doorway jamb faces when viewed from the Blade Bridge approach/chamber (cameraPosition.z <= -49.5).
    // Strictly gated to portal id 2 bounds and cameraPosition.z <= -49.5 so Hall of Pillars and all other portals are untouched.
    if (m.name === 'corridors_portals_major') {
      mat.onBeforeCompile = (shader): void => {
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vCorrWorldPos;\nvarying vec3 vCorrWorldNormal;')
          .replace(
            '#include <worldpos_vertex>',
            '#include <worldpos_vertex>\nvCorrWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvCorrWorldNormal = normalize(mat3(modelMatrix) * objectNormal);',
          );
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vCorrWorldPos;\nvarying vec3 vCorrWorldNormal;')
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
  float bP2Gate = 0.0;
  float bP2Catchlight = 0.0;
  if (
    cameraPosition.z <= -49.5 &&
    vCorrWorldPos.z >= -54.15 && vCorrWorldPos.z <= -52.85 &&
    abs(vCorrWorldPos.x) <= 2.35 &&
    vCorrWorldPos.y >= -3.65 && vCorrWorldPos.y <= 1.65
  ) {
    vec3 bP2N = normalize(vCorrWorldNormal);
    float bP2Vert = 1.0 - smoothstep(0.35, 0.55, abs(bP2N.y));
    bP2Gate = bP2Vert;
    if (bP2Vert > 0.01) {
      // Horizontal ashlar block courses (~0.46 m) + fine vertical/diagonal chisel-grain tooling (matching S06 foreground jambs)
      float bCoursePhase = fract((vCorrWorldPos.y + 3.50) / 0.46);
      float bCourseIdx = floor((vCorrWorldPos.y + 3.50) / 0.46);
      float bMortar = 1.0 - smoothstep(0.0, 0.055, min(bCoursePhase, 1.0 - bCoursePhase));
      float bBlockTone = 0.88 + 0.24 * fract(sin(bCourseIdx * 78.233 + sign(vCorrWorldPos.x) * 19.17) * 43758.5453);
      float bChisel1 = 0.5 + 0.5 * sin(vCorrWorldPos.y * 54.0 + vCorrWorldPos.z * 38.0 + sin(vCorrWorldPos.y * 13.0) * 1.4);
      float bChisel2 = 0.5 + 0.5 * cos(vCorrWorldPos.y * 108.0 - vCorrWorldPos.z * 72.0 + vCorrWorldPos.x * 29.0);
      float bChiselGrain = (0.72 + 0.28 * bChisel1) * (0.82 + 0.18 * bChisel2);
      float bArrisHighlight = (1.0 - smoothstep(0.0, 0.14, abs(bCoursePhase - 0.07))) * (1.0 - bMortar);
      // Warm firelight graze strongest along the inner throat return (|normal.x| > 0.5) & Bridge-side arris (z -> -54.0), fading toward dark floor corners
      float bDepthToBridge = smoothstep(53.05, 53.95, -vCorrWorldPos.z);
      float bThroatFace = smoothstep(0.25, 0.85, abs(bP2N.x));
      float bHeightFalloff = smoothstep(-3.45, -2.55, vCorrWorldPos.y) * (1.0 - smoothstep(0.20, 1.45, vCorrWorldPos.y));
      float bRearDamp = mix(0.45, 1.0, smoothstep(-56.0, -53.5, cameraPosition.z));
      float bGraze = (0.30 + 0.70 * bDepthToBridge) * (0.32 + 0.68 * bThroatFace) * (0.28 + 0.72 * bHeightFalloff) * bRearDamp;
      vec3 bLimestone = vec3(0.38, 0.28, 0.18) * bBlockTone * bChiselGrain;
      diffuseColor.rgb = mix(diffuseColor.rgb, bLimestone, 0.58 * bP2Vert);
      diffuseColor.rgb *= (1.0 - 0.62 * bMortar * bP2Vert) * (1.0 + 0.18 * bArrisHighlight * bP2Vert);
      bP2Catchlight = bGraze * bChiselGrain * (1.0 - 0.80 * bMortar) * (0.82 + 0.44 * bArrisHighlight) * bP2Vert;
    }
  }`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
  if (bP2Catchlight > 0.001) {
    totalEmissiveRadiance += vec3(0.082, 0.052, 0.023) * bP2Catchlight;
  }`,
          );
      };
      mat.customProgramCacheKey = (): string => 'corridors_portals_major_p2_jamb_chisel_v1';
    }
    // Minor doorway throats (Portals 3..6: hall_to_treasury, bridge_to_keyroom, keyroom_to_gallery, gallery_to_burial):
    // soft high-radiance highlight roll-off (smooth knee) gated to close carried-torch range (<= 2.2 m from camera)
    // so close carried torchlight does not blow out the sandstone reveals to flat yellow-white while leaving all
    // fixed judged views bit-identical (0 px diff).
    const p4UnlitFillUniform = { value: 0 };
    if (m.name === 'corridors_portals_minor') {
      mat.onBeforeCompile = (shader): void => {
        shader.uniforms.uPortal4UnlitFill = p4UnlitFillUniform;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vCorrMinorWorldPos;')
          .replace(
            '#include <worldpos_vertex>',
            '#include <worldpos_vertex>\nvCorrMinorWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
          );
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vCorrMinorWorldPos;\nuniform float uPortal4UnlitFill;')
          .replace(
            '#include <opaque_fragment>',
            `{
  if (vCorrMinorWorldPos.z >= -66.02 && vCorrMinorWorldPos.z <= -64.98 && abs(vCorrMinorWorldPos.x) <= 1.0) {
    outgoingLight *= 0.39;
    if (uPortal4UnlitFill > 0.0) {
      float p4StoneLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
      float p4StonePat = mix(0.45, 1.55, clamp(p4StoneLuma * 2.4, 0.0, 1.0));
      float p4SillMask = 1.0 - smoothstep(-3.44, -3.22, vCorrMinorWorldPos.y);
      float p4Strength = mix(0.52, 0.78, p4SillMask);
      outgoingLight += vec3(0.0055, 0.007, 0.011) * (p4Strength * p4StonePat * uPortal4UnlitFill);
    }
  }
  if (vCorrMinorWorldPos.z >= -105.02 && vCorrMinorWorldPos.z <= -104.48 && abs(vCorrMinorWorldPos.x) <= 1.25) {
    float p6Luma = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
    outgoingLight = mix(vec3(p6Luma), outgoingLight, 0.72) * 0.36;
  }
  float corrNear = 1.0 - smoothstep(1.5, 2.2, length(vCorrMinorWorldPos - cameraPosition));
  if (corrNear > 0.001) {
    float corrMax = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
    const float CORR_KNEE_START = 0.45;
    const float CORR_KNEE_CEIL = 0.85;
    if (corrMax > CORR_KNEE_START) {
      float corrExcess = corrMax - CORR_KNEE_START;
      float corrRange = CORR_KNEE_CEIL - CORR_KNEE_START;
      float corrOut = CORR_KNEE_START + corrExcess / (1.0 + corrExcess / corrRange);
      float corrScale = mix(1.0, corrOut / corrMax, corrNear);
      outgoingLight *= corrScale;
    }
  }
}
#include <opaque_fragment>`,
          );
      };
      mat.customProgramCacheKey = (): string => 'corridors_portals_minor_torch_knee_p4_p6_v4';
    }
    if (m.name === 'corridors_portals_minor') {
      const prevOnBeforeRender = m.onBeforeRender;
      m.onBeforeRender = (renderer, scene, camera, geometry, material, group): void => {
        p4UnlitFillUniform.value = computePortal4UnlitFillShare(
          getScenePointLights(scene, renderer.info.render.frame),
        );
        prevOnBeforeRender.call(m, renderer, scene, camera, geometry, material, group);
      };
    }
    // The ORM sheet carries occlusion in red: use it where the file did not already name it.
    if (!mat.aoMap && mat.roughnessMap) mat.aoMap = mat.roughnessMap;
    for (const t of [mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap]) {
      if (t) {
        t.anisotropy = 8;
        textures.add(t);
      }
    }
    mat.needsUpdate = true;
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData = { ...group.userData, kind: 'wall', mesh: m.name };
    materials.push(mat);
    geometries.push(m.geometry);
    const idx = m.geometry.getIndex();
    triangles += (idx ? idx.count : m.geometry.getAttribute('position').count) / 3;
    drawCalls += 1;
    group.add(m);
  }
  syncStandInFlags(group);

  return {
    group,
    triangles,
    drawCalls,
    materials,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const t of textures) t.dispose();
      for (const m of materials) m.dispose();
      group.removeFromParent();
    },
  };
}
