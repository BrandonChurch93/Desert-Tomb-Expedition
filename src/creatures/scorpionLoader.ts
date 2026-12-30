// Loader for the Blender-built Hero Giant Scorpion GLB + PBR maps
// (public/assets/creatures/scorpion/scorpion.glb + scorpion_{albedo,normal,orm}.png).
// Swaps sculpted Blender geometries and baked PBR material onto the existing
// articulated ScorpionRig joint hierarchy so every deterministic gait, breathing,
// pincer snap, and tail-strike animation runs identically with zero foot slide.
// Zero emissive (kit/04-LOOK.md); marks swapped hero meshes isStandIn = false.

import * as THREE from 'three';
import { sectionLoadRetry } from '../core/sectionLoadRetry';
import { isPartStandIn } from '../parts/register';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const SCORPION_ASSET_BASE_URL = '/assets/creatures/scorpion';
export const SCORPION_GLB_URL = '/assets/creatures/scorpion/scorpion.glb';
export const SCORPION_MANIFEST_URL = '/assets/creatures/scorpion/manifest.json';

export const SCORPION_MAP_URLS = {
  albedo: '/assets/creatures/scorpion/scorpion_albedo.png',
  normal: '/assets/creatures/scorpion/scorpion_normal.png',
  orm: '/assets/creatures/scorpion/scorpion_orm.png',
  dustAtlas: '/assets/creatures/scorpion/scorpion_dust_atlas.png',
} as const;

export const CANONICAL_DIRECT_PARTS: ReadonlySet<string> = new Set([
  'scorpion_carapace',
  'scorpion_eyes',
  'scorpion_chelicera_jaw_L',
  'scorpion_chelicera_jaw_R',
  'scorpion_tail_mesh_0',
  'scorpion_tail_mesh_1',
  'scorpion_tail_mesh_2',
  'scorpion_tail_mesh_3',
  'scorpion_tail_mesh_4',
  'scorpion_telson_mesh',
  'scorpion_claw_upper_mesh_L',
  'scorpion_claw_forearm_mesh_L',
  'scorpion_claw_palm_mesh_L',
  'scorpion_claw_movable_mesh_L',
  'scorpion_claw_upper_mesh_R',
  'scorpion_claw_forearm_mesh_R',
  'scorpion_claw_palm_mesh_R',
  'scorpion_claw_movable_mesh_R',
]);

const LEG_FEMUR_RE = /^scorpion_leg_[LR][0-3]_femur_mesh$/;
const LEG_TIBIA_RE = /^scorpion_leg_[LR][0-3]_tibia_mesh$/;
const CLAW_SECTION_RE = /^scorpion_claw_(upper|forearm|palm|movable)_mesh_[LR]$/;

export function scorpionSurfaceForPart(partName: string): 'body' | 'claw' | 'telson' | 'leg' {
  if (CLAW_SECTION_RE.test(partName)) return 'claw';
  if (partName === 'scorpion_telson_mesh') return 'telson';
  if (partName === 'scorpion_leg_femur_mesh' || partName === 'scorpion_leg_tibia_mesh') return 'leg';
  return 'body';
}

/**
 * Maps a ScorpionRig mesh name (34 runtime meshes) to its canonical mesh name
 * inside public/assets/creatures/scorpion/scorpion.glb (20 canonical meshes,
 * with femur and tibia instanced across the 8 articulated legs).
 */
export function resolveScorpionPartName(meshName: string): string | null {
  if (CANONICAL_DIRECT_PARTS.has(meshName)) {
    return meshName;
  }
  if (LEG_FEMUR_RE.test(meshName)) {
    return 'scorpion_leg_femur_mesh';
  }
  if (LEG_TIBIA_RE.test(meshName)) {
    return 'scorpion_leg_tibia_mesh';
  }
  return null;
}

/** Sculpt library nodes are identity, Z-up. The rig animates Y-up joint frames. */
export function scorpionJointGeometry(source: THREE.BufferGeometry): THREE.BufferGeometry {
  return source.clone().rotateX(-Math.PI / 2);
}

export interface LoadedScorpionHero {
  readonly geometries: Map<string, THREE.BufferGeometry>;
  readonly material: THREE.MeshPhysicalMaterial;
  readonly clawMaterial: THREE.MeshPhysicalMaterial;
  readonly telsonMaterial: THREE.MeshPhysicalMaterial;
  readonly legMaterial: THREE.MeshPhysicalMaterial;
  readonly tailMaterial: THREE.MeshPhysicalMaterial;
  readonly cheliceraMaterial: THREE.MeshPhysicalMaterial;
  readonly textures: readonly THREE.Texture[];
  readonly swappedMeshes: number;
  readonly dispose: () => void;
}

function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.flipY = false; // glTF 2.0 UV convention
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        // Bilinear within the selected mip level avoids 8-tap trilinear & anisotropic overhead in software rendering.
        tex.minFilter = THREE.LinearMipmapNearestFilter;
        tex.anisotropy = 1;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
}

function loadGltf(loader: GLTFLoader, url: string): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      reject,
    );
  });
}

/** Worn desert-dusted dark chitin. All reflected light still comes from the scene. */
export function makeScorpionChitin(
  albedo: THREE.Texture, normal: THREE.Texture, orm: THREE.Texture,
  surface: 'body' | 'claw' | 'telson' | 'leg' | 'tail' | 'chelicera' = 'body',
): THREE.MeshPhysicalMaterial {
  const claw = surface === 'claw';
  const telson = surface === 'telson';
  const leg = surface === 'leg';
  const tail = surface === 'tail';
  const chelicera = surface === 'chelicera';
  const material = new THREE.MeshPhysicalMaterial({
    name: claw
      ? 'scorpion_claw_chitin_pbr'
      : telson
        ? 'scorpion_telson_chitin_pbr'
        : leg
          ? 'scorpion_leg_chitin_pbr'
          : tail
            ? 'scorpion_tail_chitin_pbr'
            : chelicera
              ? 'scorpion_chelicera_chitin_pbr'
              : 'scorpion_hero_chitin_pbr',
    map: albedo,
    // Deep jet-obsidian albedo multiplier so specular glints and warm torch-gold
    // rim highlights pop against rich black armored plates (SR3 09 Scorpion A).
    color: claw
      ? new THREE.Color(0.78, 0.72, 0.68)
      : telson
        ? new THREE.Color(0.62, 0.50, 0.42)
        : chelicera
          ? new THREE.Color(0.68, 0.56, 0.46)
          : new THREE.Color(0.64, 0.64, 0.66),
    normalMap: normal,
    normalScale: new THREE.Vector2(1, 1).multiplyScalar(claw ? 1.25 : telson ? 0.95 : leg ? 1.55 : chelicera ? 1.35 : 1.40),
    aoMap: orm,
    aoMapIntensity: telson ? 0.55 : chelicera ? 0.62 : 0.72,
    roughnessMap: orm,
    roughness: 1,
    metalness: 0,
    ior: claw ? 1.72 : telson ? 1.82 : chelicera ? 1.78 : 1.66,
    specularIntensity: claw ? 0.98 : 1.0,
    // Keep clearcoat at 0 so MeshPhysicalMaterial skips the second GGX BRDF + second PMREM
    // lookup per light/pixel in SwiftShader; glossy roughness + enhanced specular + polynomial
    // warm torch-gold Fresnel rim deliver the wet-obsidian sheen at zero extra BRDF cost.
    clearcoat: 0,
    clearcoatRoughness: claw ? 0.52 : telson ? 0.14 : chelicera ? 0.16 : 0.26,
    emissive: 0,
    emissiveIntensity: 0,
  });
  // Remap roughness for glossy wet-obsidian chitin ridges contrasting with matte
  // desert-dusted crevices, plus warm torch-gold specular & Fresnel rim (zero emissive).
  material.onBeforeCompile = shader => {
    if (shader.vertexShader) {
      const extraVaryings = claw
        ? 'varying vec3 vClawObjPos;\nvarying float vScorpCamDist;\n'
        : telson
          ? 'varying vec3 vTelsonObjPos;\nvarying float vScorpCamDist;\n'
          : leg
            ? 'varying vec3 vLegObjPos;\nvarying float vScorpCamDist;\n'
            : tail
              ? 'varying vec3 vTailObjPos;\nvarying float vScorpCamDist;\n'
              : chelicera
                ? 'varying vec3 vChelObjPos;\nvarying float vScorpCamDist;\n'
                : 'varying vec3 vBodyObjPos;\nvarying float vScorpCamDist;\n';
      const extraAssign = claw
        ? '\nvClawObjPos = position;'
        : telson
          ? '\nvTelsonObjPos = position;'
          : leg
            ? '\nvLegObjPos = position;'
            : tail
              ? '\nvTailObjPos = position;'
              : chelicera
                ? '\nvChelObjPos = position;'
                : '\nvBodyObjPos = position;';
      shader.vertexShader = extraVaryings + shader.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>' + extraAssign)
        .replace('#include <project_vertex>', '#include <project_vertex>\nvScorpCamDist = length(mvPosition.xyz);');
    }
    shader.fragmentShader = (claw
      ? 'varying vec3 vClawObjPos;\nvarying float vScorpCamDist;\n'
      : telson
        ? 'varying vec3 vTelsonObjPos;\nvarying float vScorpCamDist;\n'
        : leg
          ? 'varying vec3 vLegObjPos;\nvarying float vScorpCamDist;\n'
          : tail
            ? 'varying vec3 vTailObjPos;\nvarying float vScorpCamDist;\n'
            : chelicera
              ? 'varying vec3 vChelObjPos;\nvarying float vScorpCamDist;\n'
              : 'varying vec3 vBodyObjPos;\nvarying float vScorpCamDist;\n') + shader.fragmentShader;
    const chunk = '#include <roughnessmap_fragment>';
    const remap = claw
      ? 'mix(0.18, 0.46, smoothstep(0.20, 0.82, roughnessFactor))'
      : telson
        ? 'mix(0.16, 0.40, smoothstep(0.18, 0.82, roughnessFactor))'
        : chelicera
          ? 'mix(0.14, 0.46, smoothstep(0.18, 0.82, roughnessFactor))'
          : 'mix(0.14, 0.72, smoothstep(0.18, 0.82, roughnessFactor))';
    const clawMicroRough = claw ? `
      float _clawCamDist = vScorpCamDist;
      float clawGrain = 0.0;
      float clawKeel = 0.0;
      float clawBroadKeel = 0.0;
      float clawPit = 0.0;
      float clawTooth = 0.0;
      float clawTip = 0.0;
      float clawNear = 0.0;
      float clawSocket = 0.0;
      float _cw1 = 0.0;
      float _cw2 = 0.0;
      float _cw3 = 0.0;
      vec3 _clawBumpGrad = vec3(0.0);
      float _clawFarFade = 1.0 - smoothstep(18.0, 20.0, _clawCamDist);
      if (_clawCamDist < 20.0) {
        // Fast zero-trig 3D isotropic organic chitin granulation (fine carapace-matching micro-pitting, zero broad blotches)
        vec3 g1p = vec3(
          vClawObjPos.x * 35.0 - vClawObjPos.y * 12.0 + vClawObjPos.z * 9.0,
          vClawObjPos.x * 11.0 + vClawObjPos.y * 36.0 - vClawObjPos.z * 13.0,
          -vClawObjPos.x * 10.0 + vClawObjPos.y * 12.0 + vClawObjPos.z * 35.0
        ) + vec3(0.17, 0.43, 0.71);
        vec3 g1 = fract(g1p) - 0.5;
        vec3 g2p = vec3(
          vClawObjPos.x * 50.0 + vClawObjPos.y * 25.0 - vClawObjPos.z * 16.0,
          -vClawObjPos.x * 22.0 + vClawObjPos.y * 52.0 + vClawObjPos.z * 28.0,
          vClawObjPos.x * 24.0 - vClawObjPos.y * 19.0 + vClawObjPos.z * 51.0
        ) + vec3(0.37, 0.61, 0.19);
        vec3 g2 = fract(g2p) - 0.5;
        vec3 g3p = vec3(
          vClawObjPos.x * 82.0 - vClawObjPos.y * 35.0 + vClawObjPos.z * 30.0,
          vClawObjPos.x * 33.0 + vClawObjPos.y * 78.0 - vClawObjPos.z * 40.0,
          -vClawObjPos.x * 34.0 + vClawObjPos.y * 30.0 + vClawObjPos.z * 85.0
        ) + vec3(0.73, 0.29, 0.53);
        vec3 g3 = fract(g3p) - 0.5;
        float b1 = max(0.0, 1.0 - dot(g1, g1) * 3.6);
        float b2 = max(0.0, 1.0 - dot(g2, g2) * 3.8);
        float b3 = max(0.0, 1.0 - dot(g3, g3) * 4.2);
        _cw1 = b1 * b1 * 2.3 - 0.72;
        _cw2 = b2 * b2 * 2.3 - 0.72;
        _cw3 = b3 * b3 * 2.4 - 0.74;
        clawGrain = _cw1 * 0.22 + _cw2 * 0.38 + _cw3 * 0.40;
        float _clawHiFade = 1.0 - smoothstep(1.35, 3.40, _clawCamDist);
        _clawBumpGrad = -(g1 * b1 * 0.85 + (g2 * b2 * 1.05 + g3 * b3 * 0.95) * _clawHiFade);
        clawNear = 1.0 - smoothstep(0.55, 2.25, _clawCamDist);
        // Dark recessed deep joint lip only (keep visible wrist collar glossy black-amber like palm & forearm)
        float axClaw = abs(vClawObjPos.x);
        float slender = 1.0 - smoothstep(0.11, 0.17, abs(vClawObjPos.y) + abs(vClawObjPos.z));
        clawSocket = (1.0 - smoothstep(0.005, 0.045, axClaw));
        // Two distinct anatomical longitudinal chitin keels (dorsal & outer carinae) along the palm & arm
        float dk1 = vClawObjPos.y - 0.15 + _cw1 * 0.008;
        float dk2 = abs(vClawObjPos.z) - 0.15 + _cw2 * 0.008;
        float k1 = max(0.0, 1.0 - dk1 * dk1 * 185.0);
        float k2 = max(0.0, 1.0 - dk2 * dk2 * 185.0);
        float palmSpan = smoothstep(0.08, 0.22, axClaw) * (1.0 - smoothstep(0.68, 0.96, axClaw));
        clawKeel = clamp(k1 * k1 + k2 * k2, 0.0, 1.0) * palmSpan;
        float bk1 = max(0.0, 1.0 - dk1 * dk1 * 24.0);
        float bk2 = max(0.0, 1.0 - dk2 * dk2 * 24.0);
        clawBroadKeel = clamp(bk1 * bk1 + bk2 * bk2, 0.0, 1.0) * palmSpan;
        // Crisp fine recessed chitin pits vs raised glossy bead crests
        clawPit = (1.0 - smoothstep(-0.58, -0.18, clawGrain));
        // Serrated inner biting denticles along both fixed (|x| 0.56..1.06) and slender movable (|x| 0.22..0.60) pincer blades
        float clawMid = 1.0 - smoothstep(4.5, 6.5, _clawCamDist);
        float toothWave = 1.0 - abs(fract(axClaw * 24.0) - 0.5) * 2.0;
        float fixedBite = smoothstep(0.54, 0.70, axClaw) * (1.0 - smoothstep(0.96, 1.09, axClaw)) * (1.0 - smoothstep(0.08, 0.22, abs(vClawObjPos.y + 0.02)));
        float movableBite = smoothstep(0.20, 0.30, axClaw) * (1.0 - smoothstep(0.54, 0.62, axClaw)) * slender;
        clawTooth = toothWave * toothWave * clamp(fixedBite + movableBite * 0.85, 0.0, 1.0) * clawMid;
        // Distal curved pincer tips on fixed (|x| > 0.84) and movable (|x| > 0.46, slender) fingers
        clawTip = clamp(smoothstep(0.84, 1.08, axClaw) + smoothstep(0.46, 0.61, axClaw) * slender, 0.0, 1.0);
        float ridgeMask = smoothstep(-0.20, 0.48, clawGrain);
        float targetRough = mix(0.32, 0.20, ridgeMask);
        targetRough = clamp(targetRough + clawPit * 0.08 - clawKeel * 0.03 - clawTip * 0.03, 0.18, 0.44);
        float clawFarRough = smoothstep(1.45, 2.45, _clawCamDist);
        float baseRough = mix(roughnessFactor, targetRough, clawNear * 0.85);
        baseRough = mix(baseRough, targetRough, clawFarRough * 0.85);
        float clawTargetRough = clamp(baseRough - clawKeel * 0.03 - clawTip * 0.03 + clawSocket * 0.24, 0.18, 0.82);
        roughnessFactor = _clawFarFade < 1.0 ? mix(roughnessFactor, clawTargetRough, _clawFarFade) : clawTargetRough;
      }` : telson ? `
      float telsonNeedle = smoothstep(0.34, 0.56, vTelsonObjPos.y);
      float telsonTip = smoothstep(0.56, 0.78, vTelsonObjPos.y);
      float telsonBase = (1.0 - smoothstep(-0.005, 0.14, vTelsonObjPos.y));
      float dBaseLip = vTelsonObjPos.y - 0.16;
      float baseLipBand = max(0.0, 1.0 - dBaseLip * dBaseLip * 160.0);
      float telsonBaseLip = baseLipBand * baseLipBand;
      float dBarb = vTelsonObjPos.y - 0.46;
      float barbBand = max(0.0, 1.0 - dBarb * dBarb * 26.0);
      float telsonBarb = barbBand * barbBand;
      // Longitudinal vesicle carina ridges + recessed sub-aculeus neck collar where needle meets venom bulb
      float vesicleSpan = smoothstep(0.14, 0.22, vTelsonObjPos.y) * (1.0 - smoothstep(0.35, 0.44, vTelsonObjPos.y));
      float dNeck = vTelsonObjPos.y - 0.41;
      float neckBand = max(0.0, 1.0 - dNeck * dNeck * 420.0);
      float telsonNeckGroove = neckBand * neckBand;
      float dVCarina = abs(vTelsonObjPos.x) - 0.13;
      float vCarinaBand = max(0.0, 1.0 - dVCarina * dVCarina * 240.0);
      float telsonCarina = vCarinaBand * vCarinaBand * vesicleSpan;
      // Curved aculeus needle and barb junction tighten to mirror-wet obsidian-amber venom gloss; base collar stays matte-recessed
      roughnessFactor = clamp(mix(roughnessFactor, mix(0.05, 0.13, roughnessFactor), clamp(telsonNeedle * 0.88 + telsonBarb * 0.25, 0.0, 1.0)) + telsonBase * 0.48 + telsonNeckGroove * 0.28 - telsonBaseLip * 0.08 - telsonCarina * 0.07, 0.05, 0.92);` : leg ? `
      // Femur/patella/tibia joint collars catch matte desert sand while dorsal chitin ridges stay crisp glossy obsidian (polynomial, zero exp/pow)
      float dMid = vLegObjPos.x - 0.60;
      float midBand = max(0.0, 1.0 - dMid * dMid * 64.0);
      float legJointCrevice = clamp(
        (1.0 - smoothstep(0.03, 0.24, vLegObjPos.x))
        + smoothstep(0.96, 1.26, vLegObjPos.x) * 0.92
        + midBand * midBand * 0.42,
        0.0, 1.0
      );
      float legSocket = clamp(
        (1.0 - smoothstep(0.01, 0.16, vLegObjPos.x))
        + smoothstep(1.10, 1.27, vLegObjPos.x),
        0.0, 1.0
      );
      float legDorsalRidge = smoothstep(0.015, 0.12, vLegObjPos.y) * (1.0 - legJointCrevice * 0.65);
      float dK1 = vLegObjPos.x - 0.24;
      float dK2 = vLegObjPos.x - 0.96;
      float k1 = max(0.0, 1.0 - dK1 * dK1 * 56.0);
      float k2 = max(0.0, 1.0 - dK2 * dK2 * 56.0);
      float legKnuckleLip = clamp(k1 * k1 + k2 * k2, 0.0, 1.0);
      float legRidge = clamp(legDorsalRidge + legKnuckleLip * 0.85, 0.0, 1.0);
      // Warm leathery arthrodial joint membrane tucked cleanly inside the proximal/distal hinge collars
      float legMembrane = clamp(
        (1.0 - smoothstep(0.04, 0.13, vLegObjPos.x)) * smoothstep(-0.01, 0.04, vLegObjPos.x)
        + smoothstep(1.10, 1.21, vLegObjPos.x) * (1.0 - smoothstep(1.21, 1.29, vLegObjPos.x)),
        0.0, 1.0
      );
      roughnessFactor = clamp(mix(roughnessFactor, 0.84, max(legJointCrevice * 0.78, legSocket * 0.92)) - legRidge * 0.20, 0.10, 0.88);
      float legCombatClose = 1.0 - smoothstep(1.10, 4.30, vScorpCamDist);
      if (legCombatClose > 0.001) {
        vec3 lg1 = fract(vec3(vLegObjPos.x * 36.0 + vLegObjPos.y * 19.0, -vLegObjPos.x * 17.0 + vLegObjPos.z * 38.0, vLegObjPos.y * 34.0 + vLegObjPos.z * 23.0) + vec3(0.19, 0.47, 0.73)) - 0.5;
        vec3 lg2 = fract(vec3(vLegObjPos.x * 68.0 - vLegObjPos.z * 29.0, vLegObjPos.y * 64.0 + vLegObjPos.x * 27.0, vLegObjPos.z * 71.0 - vLegObjPos.y * 31.0) + vec3(0.41, 0.13, 0.67)) - 0.5;
        float lGrain = clamp((1.0 - dot(lg1, lg1) * 3.4) * 0.55 + (1.0 - dot(lg2, lg2) * 3.8) * 0.45, 0.0, 1.0);
        roughnessFactor = clamp(mix(roughnessFactor, max(roughnessFactor, 0.18 + 0.12 * (1.0 - lGrain)), legCombatClose * 0.74), 0.14, 0.90);
      }` : tail ? `
      // Deep inter-segment articulation troughs + overhanging beveled armor-plate lips & twin carina keels on tail rings
      float tailSocket = clamp(
        (1.0 - smoothstep(-0.005, 0.13, vTailObjPos.y))
        + smoothstep(0.40, 0.50, vTailObjPos.y),
        0.0, 1.0
      );
      float dLipLow = vTailObjPos.y - 0.165;
      float dLipHigh = vTailObjPos.y - 0.365;
      float lipLow = max(0.0, 1.0 - dLipLow * dLipLow * 260.0);
      float lipHigh = max(0.0, 1.0 - dLipHigh * dLipHigh * 220.0);
      float tailLip = clamp(lipLow * lipLow * 0.85 + lipHigh * lipHigh, 0.0, 1.0);
      float tailMid = smoothstep(0.10, 0.20, vTailObjPos.y) * (1.0 - smoothstep(0.34, 0.44, vTailObjPos.y));
      float tailSulcus = (1.0 - smoothstep(0.025, 0.085, abs(vTailObjPos.x))) * tailMid;
      float tailCarina = smoothstep(0.075, 0.135, abs(vTailObjPos.x)) * (1.0 - smoothstep(0.165, 0.225, abs(vTailObjPos.x))) * tailMid;
      float tailKeel = clamp(tailMid * smoothstep(0.045, 0.16, abs(vTailObjPos.x) + abs(vTailObjPos.z) * 0.55) + tailLip * 0.90, 0.0, 1.0);
      roughnessFactor = clamp(mix(roughnessFactor, 0.92, tailSocket * 0.94) - tailKeel * 0.20 + (tailSulcus * 0.14 - tailCarina * 0.08) * (1.0 - smoothstep(6.5, 9.0, vScorpCamDist)), 0.09, 0.92);
      float tailCombatClose = 1.0 - smoothstep(1.10, 4.30, vScorpCamDist);
      if (tailCombatClose > 0.001) {
        vec3 tg1 = fract(vec3(vTailObjPos.x * 38.0 + vTailObjPos.y * 22.0, -vTailObjPos.y * 36.0 + vTailObjPos.z * 26.0, vTailObjPos.z * 40.0 - vTailObjPos.x * 19.0) + vec3(0.23, 0.59, 0.17)) - 0.5;
        vec3 tg2 = fract(vec3(vTailObjPos.x * 74.0 - vTailObjPos.z * 33.0, vTailObjPos.y * 70.0 + vTailObjPos.x * 29.0, vTailObjPos.z * 76.0 - vTailObjPos.y * 35.0) + vec3(0.61, 0.29, 0.43)) - 0.5;
        float tGrain = clamp((1.0 - dot(tg1, tg1) * 3.4) * 0.55 + (1.0 - dot(tg2, tg2) * 3.8) * 0.45, 0.0, 1.0);
        roughnessFactor = clamp(mix(roughnessFactor, max(roughnessFactor, 0.34 + 0.18 * (1.0 - tGrain)), tailCombatClose * 0.78), 0.18, 0.94);
      }` : chelicera ? `
      // Dark-amber base-to-tip chitin gradient + mirror-glossy fang tip highlight on front chelicerae,
      // plus glassy obsidian ocellus beads on scorpion_eyes (disjoint at vChelObjPos.z >= 0.83)
      float isEyeMesh = step(0.55, vChelObjPos.z);
      float chelBase = (1.0 - isEyeMesh) * (1.0 - smoothstep(0.01, 0.15, vChelObjPos.z));
      float chelMid = (1.0 - isEyeMesh) * smoothstep(0.05, 0.24, vChelObjPos.z);
      float chelTip = (1.0 - isEyeMesh) * smoothstep(0.19, 0.31, vChelObjPos.z);
      roughnessFactor = mix(
        clamp(mix(0.30, 0.08, chelMid) + chelBase * 0.48 - chelTip * 0.04, 0.06, 0.88),
        0.05,
        isEyeMesh * (1.0 - smoothstep(6.5, 9.0, vScorpCamDist))
      );` : `
      float bodyCombatClose = 1.0 - smoothstep(1.10, 4.30, vScorpCamDist);
      if (bodyCombatClose > 0.001) {
        vec3 bg1 = fract(vec3(vBodyObjPos.x * 32.0 + vBodyObjPos.z * 18.0, vBodyObjPos.y * 34.0 - vBodyObjPos.x * 21.0, vBodyObjPos.z * 36.0 + vBodyObjPos.y * 24.0) + vec3(0.31, 0.67, 0.19)) - 0.5;
        vec3 bg2 = fract(vec3(vBodyObjPos.x * 64.0 - vBodyObjPos.z * 28.0, vBodyObjPos.y * 68.0 + vBodyObjPos.z * 31.0, vBodyObjPos.z * 66.0 - vBodyObjPos.x * 27.0) + vec3(0.53, 0.17, 0.71)) - 0.5;
        float bGrain = clamp((1.0 - dot(bg1, bg1) * 3.4) * 0.55 + (1.0 - dot(bg2, bg2) * 3.8) * 0.45, 0.0, 1.0);
        roughnessFactor = clamp(mix(roughnessFactor, max(roughnessFactor, 0.36 + 0.20 * (1.0 - bGrain)), bodyCombatClose * 0.82), 0.20, 0.92);
      }`;
    shader.fragmentShader = shader.fragmentShader.replace(
      chunk, chunk + '\nroughnessFactor = ' + remap + ';' + clawMicroRough,
    );
    if (claw) {
      const normChunk = '#include <normal_fragment_maps>';
      shader.fragmentShader = shader.fragmentShader.replace(
        normChunk,
        `#ifdef USE_NORMALMAP_TANGENTSPACE
        {
          vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
          float nearBlend = smoothstep(0.65, 2.15, _clawCamDist);
          mapN.xy *= normalScale * mix(0.85, 0.52, nearBlend);
          normal = normalize( tbn * mapN );
          if (_clawCamDist < 20.0) {
            // Crisp sculpted chitin grain & strong longitudinal keel bevel without sub-pixel mid-range glitter
            float microAmp = _clawFarFade < 1.0 ? mix(0.20, 0.11, nearBlend) * _clawFarFade : mix(0.20, 0.11, nearBlend);
            vec3 bumpVec = _clawBumpGrad * 0.62 + vec3(0.0, (clawKeel - 0.15) * 0.36, 0.0);
            bumpVec -= normal * dot(bumpVec, normal);
            normal = normalize(normal + bumpVec * microAmp);
          }
        }
        #endif`,
      );
    } else if (leg) {
      const normChunk = '#include <normal_fragment_maps>';
      shader.fragmentShader = shader.fragmentShader.replace(
        normChunk,
        `#ifdef USE_NORMALMAP_TANGENTSPACE
        {
          vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
          float nearBlend = smoothstep(1.60, 3.20, vScorpCamDist);
          mapN.xy *= normalScale * mix(0.08, 1.0, nearBlend);
          normal = normalize( tbn * mapN );
          // Sculpted chitin joint collar steps & dorsal femur/tibia keel bevels
          float legReliefMask = 1.0 - smoothstep(7.5, 11.0, vScorpCamDist);
          if (legReliefMask > 0.001) {
            float k1Slope = clamp((vLegObjPos.x - 0.24) * 14.0, -1.0, 1.0) * max(0.0, 1.0 - abs(vLegObjPos.x - 0.24) * 8.0);
            float k2Slope = clamp((vLegObjPos.x - 0.96) * 14.0, -1.0, 1.0) * max(0.0, 1.0 - abs(vLegObjPos.x - 0.96) * 8.0);
            float midSlope = clamp((vLegObjPos.x - 0.60) * 14.0, -1.0, 1.0) * max(0.0, 1.0 - abs(vLegObjPos.x - 0.60) * 8.0);
            float keelSlope = clamp(vLegObjPos.z * 9.0, -1.0, 1.0) * smoothstep(0.01, 0.11, vLegObjPos.y);
            vec3 legSculpt = vec3((k1Slope + k2Slope + midSlope * 0.85) * 0.34, keelSlope * 0.18, (k1Slope + k2Slope) * 0.16);
            legSculpt -= normal * dot(legSculpt, normal);
            normal = normalize(normal + legSculpt * legReliefMask);
          }
        }
        #endif`,
      );
    } else if (!telson && !chelicera && !tail) {
      const normChunk = '#include <normal_fragment_maps>';
      shader.fragmentShader = shader.fragmentShader.replace(
        normChunk,
        `#ifdef USE_NORMALMAP_TANGENTSPACE
        {
          vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
          float nearBlend = smoothstep(1.60, 3.20, vScorpCamDist);
          mapN.xy *= normalScale * mix(0.08, 1.0, nearBlend);
          normal = normalize( tbn * mapN );
          // Sculpted curved mesosoma tergite plate steps, paired lateral keels & prosoma head-shield ridges
          float bodyReliefMask = 1.0 - smoothstep(7.5, 11.0, vScorpCamDist);
          if (bodyReliefMask > 0.001) {
            float zArchN = vBodyObjPos.z - vBodyObjPos.x * vBodyObjPos.x * 0.28;
            float tSpanN = (1.0 - smoothstep(0.44, 0.60, zArchN)) * smoothstep(-1.28, -1.10, zArchN) * smoothstep(-0.02, 0.12, vBodyObjPos.y);
            float tPhaseN = fract(zArchN / 0.24 + 0.5);
            float stepDown = smoothstep(0.00, 0.13, tPhaseN) * (1.0 - smoothstep(0.13, 0.26, tPhaseN));
            float lipUp = smoothstep(0.70, 0.86, tPhaseN) * (1.0 - smoothstep(0.86, 0.99, tPhaseN));
            float plateTilt = (lipUp * 0.52 - stepDown * 0.62) * tSpanN;
            float axB = abs(vBodyObjPos.x);
            float latKeel = (smoothstep(0.26, 0.39, axB) * (1.0 - smoothstep(0.39, 0.54, axB))) * sign(vBodyObjPos.x) * tSpanN * 0.26;
            float pSpanN = smoothstep(0.46, 0.62, zArchN) * smoothstep(-0.02, 0.12, vBodyObjPos.y);
            float pFurrow = clamp(vBodyObjPos.x * 10.0, -1.0, 1.0) * (1.0 - smoothstep(0.06, 0.22, axB)) * pSpanN * 0.32;
            float pLatGroove = clamp((axB - 0.34) * 14.0, -1.0, 1.0) * (1.0 - smoothstep(0.04, 0.14, abs(axB - 0.34))) * sign(vBodyObjPos.x) * pSpanN * 0.26;
            vec3 bodySculpt = vec3(latKeel + pFurrow + pLatGroove, plateTilt * 0.58, plateTilt);
            bodySculpt -= normal * dot(bodySculpt, normal);
            normal = normalize(normal + bodySculpt * bodyReliefMask);
          }
        }
        #endif`,
      );
    } else if (tail) {
      const normChunk = '#include <normal_fragment_maps>';
      shader.fragmentShader = shader.fragmentShader.replace(
        normChunk,
        `#ifdef USE_NORMALMAP_TANGENTSPACE
        {
          vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
          float nearBlend = smoothstep(1.60, 3.20, vScorpCamDist);
          mapN.xy *= normalScale * mix(0.08, 1.0, nearBlend);
          normal = normalize( tbn * mapN );
        }
        #endif`,
      );
    }
    // Reuse the ORM sample already fetched by roughnessmap_fragment (aoMap === roughnessMap === orm, uv1 === uv)
    // and replace pow()+exp2() computeSpecularOcclusion with a fast zero-transcendental polynomial curve.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <aomap_fragment>',
      `#ifdef USE_AOMAP
      #ifdef USE_ROUGHNESSMAP
        float ambientOcclusion = ( texelRoughness.r - 1.0 ) * aoMapIntensity + 1.0;
      #else
        float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
      #endif
        reflectedLight.indirectDiffuse *= ambientOcclusion;
        #if defined( USE_ENVMAP ) && defined( STANDARD )
          float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
          float specOcc = saturate( ambientOcclusion + dotNV * dotNV * ( 1.0 - material.roughness ) * 0.45 );
          reflectedLight.indirectSpecular *= specOcc;
        #endif
      #endif`,
    );
    const outChunk = '#include <opaque_fragment>';
    const isShellSurface = !claw && !telson && !chelicera;
    const rimScale = claw ? 'mix(1.35, 1.75, clawFar)' : telson ? '2.40' : chelicera ? '2.10' : 'mix(1.75, 1.05, combatClose)';
    const diffKneeThreshold = claw ? 'mix(0.036, 0.044, clawFar)' : telson ? '0.11' : chelicera ? '0.095' : 'mix(0.14, 0.055, combatClose)';
    const diffKneeHeadroom = claw ? 'mix(0.048, 0.058, clawFar)' : telson ? '0.16' : chelicera ? '0.14' : 'mix(0.20, 0.075, combatClose)';
    const chromaKeep = claw ? 'mix(0.50, 0.46, clawFar)' : telson ? '0.38' : chelicera ? '0.52' : 'mix(0.32, 0.62, combatClose)';
    const specKneeThreshold = claw ? 'mix(0.68, 0.88, clawFar)' : telson ? '0.82' : chelicera ? '0.86' : 'mix(0.76, 0.48, combatClose)';
    const specKneeHeadroom = claw ? 'mix(0.60, 0.78, clawFar)' : telson ? '0.78' : chelicera ? '0.80' : 'mix(0.68, 0.44, combatClose)';
    const indirectSpecExpr = claw
      ? 'reflectedLight.indirectSpecular * vec3(1.06, 0.78, 0.44) * (0.24 + 0.34 * glossMask)'
      : telson
        ? 'reflectedLight.indirectSpecular * vec3(1.10, 0.88, 0.62) * (1.15 + 0.65 * glossMask + 0.85 * telsonNeedle)'
        : chelicera
          ? 'reflectedLight.indirectSpecular * vec3(1.08, 0.88, 0.64) * (1.10 + 0.70 * glossMask + 0.80 * chelTip)'
          : !leg && !tail
            ? 'reflectedLight.indirectSpecular * vec3(1.08, 0.78, 0.42) * mix(0.82 + 0.52 * glossMask, 0.09 + 0.14 * glossMask, combatClose)'
            : leg
              ? 'reflectedLight.indirectSpecular * vec3(1.10, 0.76, 0.38) * mix(0.22 + 0.20 * glossMask, 0.10 + 0.16 * glossMask, combatClose)'
              : 'reflectedLight.indirectSpecular * vec3(1.08, 0.76, 0.40) * mix(0.82 + 0.52 * glossMask, 0.54 + 0.42 * glossMask, combatClose)';
    const clawGrainMod = claw ? `
        // Deep segmented glossy jet-obsidian chitin plates on pincer faces & pedipalp wrists (SR3 09)
        float ridgeGlint = smoothstep(-0.22, 0.50, clawGrain);
        float clawCurve = smoothstep(-0.42, 0.72, nView.y * 0.78 + nView.x * 0.36);
        float clawSegPhase = fract(abs(vClawObjPos.x) * 4.4 + vClawObjPos.z * 1.4);
        float clawSegSeam = (1.0 - smoothstep(0.03, 0.11, abs(clawSegPhase - 0.5))) * smoothstep(0.10, 0.24, abs(vClawObjPos.x)) * (1.0 - smoothstep(0.76, 0.94, abs(vClawObjPos.x)));
        float clawSegLip = smoothstep(0.10, 0.20, abs(clawSegPhase - 0.5)) * (1.0 - smoothstep(0.20, 0.32, abs(clawSegPhase - 0.5))) * smoothstep(0.10, 0.24, abs(vClawObjPos.x)) * (1.0 - smoothstep(0.76, 0.94, abs(vClawObjPos.x)));
        float clawEdgePop = clawKeel * 0.48 + clawTip * 0.28 + clawSegLip * 0.42;
        diffPart *= vec3(0.14, 0.11, 0.09) * (0.48 + 0.52 * clawCurve) * (0.88 + 0.18 * ridgeGlint) * (1.0 - clawPit * 0.38) * (1.0 - clawSegSeam * 0.78) * (1.0 + clawKeel * 0.16 + clawSegLip * 0.18) * mix(1.0, 0.12, clawSocket);
        specPart *= (mix(0.84, 1.24, ridgeGlint) * (0.76 + 0.58 * glossMask) * (1.0 - clawPit * 0.24) * (1.0 - clawSegSeam * 0.82) + clawEdgePop) * mix(1.0, 0.16, clawSocket);` : telson ? `
        // Wet obsidian-amber venom sheen + deep articulated stinger-base socket, sub-aculeus neck groove & lethal dark-obsidian needle tip
        float telsonClose = 1.0 - smoothstep(6.5, 9.0, camDist);
        diffPart *= mix(vec3(0.84, 0.76, 0.72), vec3(0.76, 0.48, 0.24), clamp(telsonNeedle * 0.85 + telsonBarb * 0.55, 0.0, 1.0)) * mix(vec3(1.0), vec3(0.24, 0.13, 0.06), telsonNeedle * telsonClose) * mix(1.0, 0.26, telsonTip * telsonClose) * mix(1.0, 0.08, telsonBase) * mix(1.0, 0.08, telsonNeckGroove * telsonClose);
        specPart *= (mix(vec3(0.95), vec3(1.52, 1.24, 0.76), telsonNeedle) + vec3(0.58, 0.34, 0.08) * telsonBarb + 0.35 * telsonTip + 0.42 * telsonBaseLip + vec3(0.92, 0.62, 0.26) * telsonCarina * telsonClose) * mix(1.0, 0.06, telsonBase) * mix(1.0, 0.10, telsonNeckGroove * telsonClose);` : chelicera ? `
        // Deep glossy obsidian chelicerae with subtle bronze-gold bevel glints + dark oral cavity + glassy black ocellus beads
        float chelCloseMask = 1.0 - smoothstep(6.5, 9.0, camDist);
        float chelOral = (1.0 - isEyeMesh) * (1.0 - smoothstep(-0.02, 0.08, abs(vChelObjPos.x))) * (1.0 - smoothstep(0.02, 0.20, vChelObjPos.z));
        vec3 chelDiffScale = mix(vec3(0.20, 0.14, 0.10), vec3(0.36, 0.24, 0.14), chelMid) * mix(1.0, mix(0.10, 0.03, chelCloseMask), chelBase) * mix(1.0, 0.14, chelOral * chelCloseMask);
        vec3 chelSpecScale = (mix(vec3(0.68, 0.56, 0.42), vec3(1.02, 0.84, 0.56), chelMid) + vec3(0.34, 0.26, 0.16) * chelTip) * mix(1.0, mix(0.08, 0.02, chelCloseMask), chelBase);
        if (chelCloseMask > 0.001) {
          chelDiffScale *= mix(vec3(1.0), mix(vec3(0.36, 0.24, 0.14), vec3(0.44, 0.28, 0.16), chelMid), chelCloseMask);
        }
        diffPart *= mix(chelDiffScale, vec3(mix(1.0, 0.04, chelCloseMask)), isEyeMesh);
        specPart *= mix(chelSpecScale, vec3(mix(1.0, 1.55, chelCloseMask)), isEyeMesh);` : '';
    const rimBoost = `
      {
        // Separate jet-obsidian diffuse base from wet-obsidian specular gloss so close-torch
        // foreground claws stay deep black obsidian while catching sharp warm-gold torch glints.
        float camDist = vScorpCamDist;${claw ? '\n        float clawFar = smoothstep(1.35, 2.40, camDist) * (1.0 - smoothstep(18.0, 20.0, camDist));' : ''}${isShellSurface ? '\n        float combatClose = 1.0 - smoothstep(1.10, 4.30, camDist);' : ''}
        vec3 rawDiff = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
        float rawLightEnergy = max(max(rawDiff.r, rawDiff.g), rawDiff.b);
        vec3 rawSpec = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
        float rawSpecEnergy = max(max(rawSpec.r, rawSpec.g), rawSpec.b);
        if (camDist > 22.0 && rawLightEnergy < 1e-4 && rawSpecEnergy < 1e-4) {
          outgoingLight = rawDiff + rawSpec;
        } else {
        vec3 diffPart = rawDiff;
        float diffLum = dot(diffPart, vec3(0.2126, 0.7152, 0.0722));
        diffPart = mix(vec3(diffLum), diffPart, ${chromaKeep});
        float diffMax = max(max(diffPart.r, diffPart.g), diffPart.b);
        float _diffThresh = ${diffKneeThreshold};
        float _diffHeadroom = ${diffKneeHeadroom};
        float diffExcess = max(0.0, diffMax - _diffThresh);
        float diffTarget = _diffThresh + (diffExcess * _diffHeadroom) / (_diffHeadroom + diffExcess);
        diffPart *= mix(1.0, diffTarget / max(diffMax, 1e-5), step(_diffThresh, diffMax));

        vec3 nView = geometryNormal;
        float ndv = clamp(dot(nView, geometryViewDir), 0.0, 1.0);
        float f = 1.0 - ndv;
        float rim = f * f;
        float sharpRim = rim * rim;
        float upMask = ${telson ? 'mix(clamp(nView.y * 0.45 + 0.65, 0.45, 1.0), 1.0, telsonNeedle * 0.78)' : claw ? 'clamp(nView.y * 0.70 + 0.38, 0.16, 1.0)' : 'clamp(nView.y * 0.55 + 0.52, 0.28, 1.0)'};
        // Smooth scene-lit rim drive from raw scene irradiance (strictly zero in pitch black, zero emissive)
        float scaledLight = rawLightEnergy * 12.0;
        float rimDrive = clamp(scaledLight / (0.28 + scaledLight), 0.0, 1.0);
        float closeDamp = ${claw ? '1.0 / (1.0 + rawLightEnergy * 5.0)' : telson ? '1.0 / (1.0 + rawLightEnergy * 2.2)' : '1.0 / (1.0 + rawLightEnergy * 2.8)'};
        // Subtle pale limestone-sand crevice & dorsal dust catch in rough seams/leg-joint folds (SR3 09)
        float dorsalDust = smoothstep(0.32, 0.78, nView.y) * smoothstep(0.48, 0.74, roughnessFactor);
        ${leg ? `
        float legCloseMask = 1.0 - smoothstep(6.5, 9.0, camDist);
        float legMidGroove = (1.0 - smoothstep(0.015, 0.065, abs(vLegObjPos.x - 0.60)));
        float legSandDust = clamp(legJointCrevice * 0.95 + smoothstep(0.05, 0.16, abs(vLegObjPos.x - 0.60)) * (1.0 - smoothstep(0.16, 0.26, abs(vLegObjPos.x - 0.60))) * 0.45, 0.0, 1.0) * (1.0 - legSocket * 0.65) * clamp(nView.y * 0.45 + 0.68, 0.38, 1.0);
        float legDistalShin = smoothstep(0.56, 0.92, vLegObjPos.x) * (1.0 - legSocket * 0.75);
        float legProximalCrest = smoothstep(0.055, 0.135, vLegObjPos.y) * smoothstep(0.14, 0.24, vLegObjPos.x) * (1.0 - smoothstep(0.48, 0.62, vLegObjPos.x));
        float legUnderShadow = (1.0 - smoothstep(-0.45, 0.05, nView.y)) * (1.0 - legSocket * 0.50);
        float legFootDust = smoothstep(0.86, 1.06, vLegObjPos.x) * (1.0 - smoothstep(1.08, 1.20, vLegObjPos.x));
        float legClawTip = smoothstep(1.06, 1.22, vLegObjPos.x);
        diffPart *= mix(vec3(0.18, 0.14, 0.11), vec3(0.085, 0.068, 0.056), legCloseMask) * mix(0.84, 1.0, max(dorsalDust * 0.40, legSandDust * 0.45)) * mix(vec3(1.0), vec3(0.58, 0.46, 0.36), legDistalShin * legCloseMask) * mix(1.0, 0.08, legClawTip) * mix(1.0, 0.36, legUnderShadow * legCloseMask) * mix(1.0, mix(0.16, 0.05, legCloseMask), legSocket) * mix(1.0, 0.12, legMidGroove * legCloseMask);
        vec3 legMembraneTint = vec3(0.40, 0.22, 0.10) * legMembrane * (0.35 + 0.65 * rimDrive) * closeDamp * 0.06 * legCloseMask;
        float legFloorFacing = (1.0 - smoothstep(-0.58, 0.18, nView.y)) * (1.0 - legSocket * 0.55);
        vec3 legFloorBounce = vec3(0.96, 0.58, 0.20) * legFloorFacing * (1.0 - legDistalShin * 0.55) * (0.38 + 0.62 * rim) * (0.45 + 0.55 * rimDrive) * closeDamp * 0.09 * legCloseMask;
        vec3 dustTint = vec3(0.92, 0.74, 0.46) * (dorsalDust * 0.02 + legSandDust * 0.04 * (1.0 - legDistalShin * 0.35 * legCloseMask) + legFootDust * 0.02 * legCloseMask) * rimDrive * closeDamp * (1.0 - legSocket * 0.85) * (1.0 - legMidGroove * 0.72) * (1.0 - legClawTip * 0.92) + legMembraneTint + legFloorBounce;` : tail ? `
        float tailCloseMask = 1.0 - smoothstep(6.5, 9.0, camDist);
        float tailDust = dorsalDust * (1.0 - tailSocket * 0.88);
        float tailLipDust = smoothstep(0.11, 0.17, vTailObjPos.y) * (1.0 - smoothstep(0.18, 0.25, vTailObjPos.y)) * clamp(nView.y * 0.50 + 0.65, 0.30, 1.0);
        diffPart *= mix(0.70, 0.96, tailDust) * mix(vec3(1.0), vec3(0.42, 0.34, 0.28), (1.0 - tailLip) * tailCloseMask) * mix(1.0, 0.05, tailSocket) * mix(1.0, 0.26, tailSulcus * tailCloseMask) * (1.0 + 0.36 * tailLip);
        vec3 dustTint = vec3(0.92, 0.78, 0.54) * (tailDust * 0.14 + tailLipDust * 0.26 * tailCloseMask + tailSocket * 0.015) * rimDrive * closeDamp;` : !claw && !telson && !chelicera ? `
        float bodyCloseMask = 1.0 - smoothstep(6.5, 9.0, camDist);
        float seamOcc = 0.0;
        #ifdef USE_AOMAP
          seamOcc = clamp((0.92 - ambientOcclusion) / 0.42, 0.0, 1.0);
        #endif
        // Curved anatomical 0.22 m segmented dorsal carapace plates across mesosoma & posterior prosoma + collar suture
        float zArch = vBodyObjPos.z - vBodyObjPos.x * vBodyObjPos.x * 0.28;
        float dorsalDome = smoothstep(0.02, 0.22, vBodyObjPos.y) * smoothstep(0.30, 0.82, nView.y);
        float tergiteSpan = (1.0 - smoothstep(0.78, 0.96, zArch)) * smoothstep(-1.28, -1.10, zArch) * smoothstep(-0.02, 0.14, vBodyObjPos.y);
        float wearCell = fract(vBodyObjPos.x * 7.5 + vBodyObjPos.z * 3.1) - 0.5;
        float wearVar = clamp(0.65 + 0.70 * (1.0 - wearCell * wearCell * 4.0), 0.35, 1.0);
        float tPhase = fract(zArch / 0.22 + 0.5);
        float seamDist = abs(tPhase - 0.5);
        float collarSuture = (1.0 - smoothstep(0.022, 0.075, abs(zArch - 0.48))) * smoothstep(-0.02, 0.12, vBodyObjPos.y);
        float deepSeam = clamp(max(max(smoothstep(0.42, 0.85, seamOcc), (1.0 - smoothstep(0.05, 0.20, seamDist)) * tergiteSpan), collarSuture), 0.0, 1.0);
        float plateLip = smoothstep(0.14, 0.24, seamDist) * (1.0 - smoothstep(0.25, 0.38, seamDist)) * tergiteSpan * wearVar;
        float seamCrevice = seamOcc * smoothstep(0.24, 0.62, roughnessFactor) * clamp(nView.y * 0.50 + 0.65, 0.32, 1.0);
        // Warm tomb-sand dust settled cleanly along the posterior recessed margin behind each plate lip & collar suture
        float seamDustShoulder = clamp(
          smoothstep(0.08, 0.16, tPhase) * (1.0 - smoothstep(0.18, 0.30, tPhase)) * tergiteSpan
          + (1.0 - smoothstep(0.03, 0.11, abs(zArch - 0.55))) * smoothstep(-0.02, 0.14, vBodyObjPos.y) * 0.85,
          0.0, 1.0
        ) * clamp(nView.y * 0.55 + 0.60, 0.30, 1.0) * (0.55 + 0.45 * wearVar);
        float plateCrown = smoothstep(0.18, 0.34, seamDist) * tergiteSpan;
        float ridgeGloss = (1.0 - smoothstep(0.14, 0.36, roughnessFactor)) * (1.0 - seamOcc * 0.75);
        // Anterior prosoma head-shield sculpting: median ocular furrow, paired curved lateral carapace grooves & supra-ocular carinae
        float prosomaSpan = smoothstep(0.46, 0.62, zArch) * smoothstep(-0.02, 0.14, vBodyObjPos.y);
        float axP = abs(vBodyObjPos.x);
        float ocularFurrow = (1.0 - smoothstep(0.03, 0.14, axP)) * smoothstep(0.56, 0.74, zArch) * (1.0 - smoothstep(1.00, 1.16, zArch)) * prosomaSpan;
        float prosomaLatGroove = (1.0 - smoothstep(0.025, 0.105, abs(axP - 0.34))) * smoothstep(0.52, 0.68, zArch) * (1.0 - smoothstep(0.98, 1.14, zArch)) * prosomaSpan;
        float prosomaGrooveDust = clamp((1.0 - smoothstep(0.07, 0.19, axP)) * 0.75 + (1.0 - smoothstep(0.06, 0.16, abs(axP - 0.34))) * 0.85, 0.0, 1.0) * smoothstep(0.52, 0.70, zArch) * (1.0 - smoothstep(0.98, 1.14, zArch)) * prosomaSpan;
        float supraCarina = smoothstep(0.12, 0.22, axP) * (1.0 - smoothstep(0.28, 0.40, axP)) * smoothstep(0.56, 0.72, zArch) * (1.0 - smoothstep(1.06, 1.22, zArch)) * prosomaSpan;
        float browBevel = smoothstep(0.98, 1.18, vBodyObjPos.z) * smoothstep(0.03, 0.16, vBodyObjPos.y) * (1.0 - smoothstep(0.24, 0.34, vBodyObjPos.y));
        float browCrease = smoothstep(0.92, 1.14, vBodyObjPos.z) * (1.0 - smoothstep(-0.04, 0.11, vBodyObjPos.y)) * (1.0 - smoothstep(0.18, 0.38, axP));
        float prosomaRidge = clamp(supraCarina * 0.75 + browBevel * 0.95, 0.0, 1.0);
        // Deep jet-obsidian dorsal chitin base + high-contrast segmented tergite plate steps & dappled tomb-sand crust (SR3 09)
        float crustN1 = sin(vBodyObjPos.x * 13.5 + sin(vBodyObjPos.z * 9.2) * 1.55) * cos(vBodyObjPos.z * 11.4 - cos(vBodyObjPos.x * 8.4) * 1.35);
        float crustN2 = sin(vBodyObjPos.x * 24.0 - vBodyObjPos.z * 19.0 + 1.1);
        float dorsalCrust = smoothstep(0.36, 0.72, crustN1 * 0.72 + crustN2 * 0.28) * dorsalDome * (1.0 - deepSeam * 0.92) * (1.0 - browCrease * 0.85);
        float plateStep = mix(0.36, 1.12, smoothstep(0.06, 0.42, tPhase) * tergiteSpan + (1.0 - tergiteSpan));
        float bodyDarkMask = smoothstep(0.04, 0.56, nView.y) * bodyCloseMask;
        diffPart *= mix(0.56, 0.88, max(dorsalDust * 0.40, seamCrevice * 0.85))
          * mix(vec3(1.0), vec3(0.085, 0.070, 0.060), bodyDarkMask)
          * mix(1.0, plateStep, bodyCloseMask * 0.85)
          * mix(1.0, 0.03, deepSeam * bodyCloseMask)
          * mix(1.0, 0.10, ocularFurrow * bodyCloseMask)
          * mix(1.0, 0.12, prosomaLatGroove * bodyCloseMask)
          * mix(1.0, 0.05, browCrease * bodyCloseMask)
          * mix(1.0, 0.42, plateCrown * bodyCloseMask)
          * (1.0 + 0.48 * plateLip * bodyCloseMask);
        vec3 dustTint = mix(vec3(0.90, 0.70, 0.40), vec3(0.94, 0.72, 0.40), bodyCloseMask) * (dorsalDust * mix(0.06, 0.008, bodyCloseMask) + seamCrevice * mix(0.14, 0.22, bodyCloseMask) + seamDustShoulder * 0.24 * bodyCloseMask + prosomaGrooveDust * 0.10 * bodyCloseMask + dorsalCrust * 0.16 * bodyCloseMask) * rimDrive * closeDamp * (1.0 - deepSeam * 0.92);` : `
        diffPart *= mix(${claw ? '0.72' : '0.78'}, 1.0, dorsalDust);
        ${claw ? `
        // Warm tomb-sand dust settled strictly along dorsal pedipalp forearm/wrist plates so pincer palms stay jet-obsidian (SR3 09)
        float clawDorsalCatch = smoothstep(0.46, 0.86, nView.y) * smoothstep(0.06, 0.14, abs(vClawObjPos.x)) * (1.0 - smoothstep(0.30, 0.42, abs(vClawObjPos.x))) * (1.0 - clawSocket * 0.85);
        float clawCreviceDust = clawPit * smoothstep(0.24, 0.76, nView.y) * (1.0 - clawSocket * 0.80);
        vec3 dustTint = vec3(0.92, 0.72, 0.42) * (dorsalDust * 0.015 + clawDorsalCatch * 0.12 * clawFar + clawCreviceDust * 0.08) * rimDrive * closeDamp;` : `
        vec3 dustTint = vec3(0.84, 0.72, 0.54) * dorsalDust * rimDrive * closeDamp * ${chelicera ? '0.02 * (1.0 - isEyeMesh)' : '0.02'};`}`}

        // Crisp wet-obsidian specular sheen with per-surface shoulder knee + near-camera torch glare clamp
        float nearCamDamp = ${claw ? '1.0' : isShellSurface ? 'mix(0.22, 1.0, smoothstep(0.65, 3.60, camDist))' : 'mix(0.60, 1.0, smoothstep(0.55, 1.40, camDist))'};
        float glossMask = 1.0 - smoothstep(${claw ? '0.18, 0.50' : telson || chelicera ? '0.05, 0.34' : '0.16, 0.54'}, roughnessFactor);
        vec3 specPart = (${claw ? 'mix(vec3(dot(reflectedLight.directSpecular, vec3(0.2126, 0.7152, 0.0722))), reflectedLight.directSpecular, 0.68) * vec3(1.18, 0.76, 0.34) * 1.72' : `reflectedLight.directSpecular * ${telson ? 'vec3(0.96, 0.84, 0.68) * 1.18' : chelicera ? 'vec3(0.98, 0.80, 0.56) * 1.05' : leg ? 'vec3(1.14, 0.78, 0.36) * 1.28' : tail ? 'vec3(1.02, 0.90, 0.72) * 1.18' : 'vec3(1.20, 0.74, 0.32) * 1.88'}`}
          + ${indirectSpecExpr}${claw ? ' * 0.42' : ''}) * nearCamDamp${leg ? ' * (1.0 + 0.62 * legRidge + 0.44 * legProximalCrest * legCloseMask - 0.48 * legJointCrevice) * mix(vec3(1.0), vec3(0.86, 0.72, 0.54), legDistalShin * legCloseMask) * mix(1.0, 0.05, legClawTip) * mix(1.0, 0.52, legUnderShadow * legCloseMask) * mix(1.0, 0.10, legSocket) * mix(1.0, 0.16, legMidGroove * legCloseMask)' : tail ? ' * (1.0 + 0.52 * tailKeel + 0.44 * tailLip + 0.48 * tailCarina * tailCloseMask) * mix(1.0, 0.24, tailSulcus * tailCloseMask) * mix(1.0, 0.05, tailSocket)' : !claw && !telson && !chelicera ? ' * mix(1.0, 0.10, smoothstep(0.30, 0.76, nView.y)) * (1.0 + 0.58 * ridgeGloss + (2.25 * plateLip + 1.85 * prosomaRidge + 0.54 * plateCrown * ridgeGloss) * bodyCloseMask) * mix(1.0, 0.32, dorsalCrust * bodyCloseMask) * mix(1.0, 0.02, deepSeam * bodyCloseMask) * mix(1.0, 0.08, ocularFurrow * bodyCloseMask) * mix(1.0, 0.10, prosomaLatGroove * bodyCloseMask) * mix(1.0, 0.04, browCrease * bodyCloseMask)' : ''};${clawGrainMod}
        float specMax = max(max(specPart.r, specPart.g), specPart.b);
        float _specThresh = ${specKneeThreshold};
        float _specHeadroom = ${specKneeHeadroom};
        float specExcess = max(0.0, specMax - _specThresh);
        float specTarget = _specThresh + (specExcess * _specHeadroom) / (_specHeadroom + specExcess);
        specPart *= mix(1.0, specTarget / max(specMax, 1e-5), step(_specThresh, specMax));

        // Warm amber-orange firelight Fresnel rim along curved obsidian carapace, tail, legs, stinger & pincer palms (SR3 09)
        vec3 rimTint = ${telson ? 'mix(vec3(1.00, 0.56, 0.16), vec3(1.00, 0.84, 0.44), sharpRim + telsonTip * 0.28)' : chelicera ? 'mix(vec3(0.90, 0.64, 0.34), vec3(0.96, 0.78, 0.52), clamp(sharpRim + chelTip * 0.25, 0.0, 1.0))' : leg ? 'mix(vec3(0.62, 0.26, 0.05), vec3(0.78, 0.38, 0.09), sharpRim)' : claw ? 'mix(vec3(1.00, 0.42, 0.06), vec3(1.00, 0.72, 0.28), clamp(sharpRim * 0.70, 0.0, 0.85))' : 'mix(vec3(1.00, 0.44, 0.08), vec3(1.00, 0.72, 0.26), sharpRim)'};
        vec3 warmRim = rimTint * upMask * rimDrive * closeDamp * nearCamDamp * ${rimScale} * (${telson ? '(mix(0.32, 0.18, telsonClose) * rim + 2.35 * sharpRim * (1.0 + 0.50 * telsonNeedle + 0.38 * telsonBaseLip)) * mix(1.0, 0.10, telsonBase)' : chelicera ? 'mix((mix(0.18, 0.08, chelCloseMask) * rim + 1.05 * sharpRim * (1.0 + 0.25 * chelMid + 0.30 * chelTip)) * mix(1.0, 0.10, chelBase), 0.14 * rim + 1.55 * sharpRim, isEyeMesh)' : leg ? '(mix(0.06, 0.03, legCloseMask) * rim + 0.38 * sharpRim * (1.0 + 0.24 * legRidge)) * mix(1.0, 0.22, legSocket) * mix(1.0, 0.18, legMidGroove * legCloseMask) * (1.0 - legClawTip * 0.95)' : tail ? '(mix(0.20, 0.09, tailCloseMask) * rim + mix(1.42, 1.98, tailCloseMask) * sharpRim * (1.0 + 0.54 * tailKeel + 0.50 * tailLip)) * mix(1.0, 0.08, tailSocket)' : !claw ? '(mix(0.12, 0.04, bodyCloseMask) * rim + mix(1.55, 1.45, bodyCloseMask) * sharpRim * (1.0 + 0.55 * ridgeGloss + 0.65 * plateLip)) * mix(1.0, 0.03, deepSeam * bodyCloseMask) * mix(1.0, 0.10, ocularFurrow * bodyCloseMask) * mix(1.0, 0.12, prosomaLatGroove * bodyCloseMask) * mix(1.0, 0.10, browCrease * bodyCloseMask)' : '(mix(0.02, 0.05, clawFar) * rim * (1.0 + 0.30 * clawKeel) + mix(0.95, 1.95, clawFar) * sharpRim * sharpRim * (1.0 + 0.44 * clawKeel + 0.36 * clawTip)) * mix(1.0, 0.20, clawSocket)'});${telson ? `
        // Razor-thin warm torchlight specular catch along the curved outer arc of the aculeus stinger needle
        float needleR2 = rim * rim;
        float needleGrazing = needleR2 * needleR2;
        float needleOuterArc = smoothstep(-0.22, 0.42, nView.y + nView.x * 0.45);
        float needleCloseMask = 1.0 - smoothstep(6.5, 9.0, camDist);
        warmRim += (vec3(0.94, 0.82, 0.56) * needleGrazing * needleOuterArc * telsonNeedle * (1.85 + 1.15 * telsonTip) * (0.62 + 0.38 * rimDrive)
          + vec3(0.88, 0.72, 0.46) * telsonCarina * sharpRim * 0.95 * rimDrive * closeDamp) * nearCamDamp * needleCloseMask;` : claw ? `
        // Broad champagne-gold keel highlight + crisp warm torchlight rim along pincer blade (zero orange hotspots)
        float pitTorchLip = clamp(dot(_clawBumpGrad, vec3(0.45, 0.78, 0.35)), 0.0, 1.0) * clawPit;
        float axJaw = abs(vClawObjPos.x);
        float jawSlender = 1.0 - smoothstep(0.095, 0.145, abs(vClawObjPos.y) + abs(vClawObjPos.z));
        float jawBlade = clamp(smoothstep(0.68, 0.88, axJaw) + smoothstep(0.24, 0.42, axJaw) * jawSlender, 0.0, 1.0);
        float jawRim = sharpRim * (0.45 + 0.55 * rim);
        float jawEdgeArc = smoothstep(-0.18, 0.52, nView.y + 0.22);
        float clawTopKey = smoothstep(0.42, 0.94, nView.y) * (0.25 + 0.75 * glossMask) * rimDrive * closeDamp * nearCamDamp;
        float clawEdgeGlint = sharpRim * sharpRim;
        float innerBiteEdge = 1.0 - smoothstep(0.025, 0.085, abs(vClawObjPos.y + 0.02));
        warmRim += ((vec3(0.98, 0.80, 0.50) * clawBroadKeel * (0.028 + 0.036 * clawCurve) + vec3(0.94, 0.76, 0.48) * pitTorchLip * (0.014 + 0.018 * clawCurve)) * clawNear
          + vec3(1.00, 0.78, 0.34) * jawBlade * jawRim * (0.34 + 0.48 * jawEdgeArc * (0.45 + 0.55 * clawTip)) * (0.45 + 0.55 * rimDrive) * closeDamp * nearCamDamp * (0.42 + 0.58 * clawFar)
          + vec3(1.00, 0.84, 0.42) * (clawTooth * innerBiteEdge * jawRim * 0.28 + clawKeel * clawEdgeGlint * 0.36) * rimDrive * closeDamp * nearCamDamp * (0.35 + 0.65 * clawFar)
          + vec3(1.00, 0.68, 0.30) * clawTopKey * 0.02) * (1.0 - clawSocket);
        if (clawFar > 0.001) {
          float palmBelly = (1.0 - smoothstep(-0.78, -0.08, nView.y)) * (1.0 - clawSocket) * (1.0 - smoothstep(0.55, 0.85, axJaw));
          warmRim += vec3(0.84, 0.70, 0.50) * palmBelly * (0.25 + 0.75 * rim) * (0.55 + 0.45 * glossMask) * (0.48 + 0.52 * rimDrive) * closeDamp * nearCamDamp * 0.022 * clawFar;
        }` : leg ? `
        // Subtle warm dark-bronze grazing rim on obsidian leg arches (no pale outline)
        warmRim += vec3(0.76, 0.34, 0.08) * sharpRim * 0.18 * (1.0 - legSocket * 0.78) * (1.0 - legClawTip * 0.95) * (0.36 + 0.64 * legKnuckleLip + 0.52 * legProximalCrest) * (0.45 + 0.55 * rimDrive) * closeDamp * nearCamDamp * legCloseMask;` : chelicera ? `
        // Pinpoint warm torchlight catchlights on glassy black scorpion ocelli + forward bevel catchlight on mouthpart fangs
        float c1 = max(0.0, dot(nView, normalize(vec3(-0.34, 0.52, 0.78))));
        float c2 = max(0.0, dot(nView, normalize(vec3(0.34, 0.52, 0.78))));
        c1 *= c1; c1 *= c1; c1 *= c1; c1 *= c1;
        c2 *= c2; c2 *= c2; c2 *= c2; c2 *= c2;
        warmRim += (vec3(1.00, 0.94, 0.76) * (c1 + c2) * 2.10 * rimDrive * isEyeMesh
          + vec3(1.00, 0.90, 0.66) * sharpRim * chelTip * 0.65 * rimDrive * closeDamp * nearCamDamp * (1.0 - isEyeMesh)) * chelCloseMask;` : !tail ? `
        // Worn bronze-amber beveled plate edges + crisp warm amber-gold micro-specular edge glint & flanking torch shoulder separation
        float bodyGlint = sharpRim * sharpRim;
        float shoulderCatch = smoothstep(0.28, 0.78, abs(nView.x)) * smoothstep(-0.10, 0.55, nView.y) * (0.35 + 0.65 * ridgeGloss) * (1.0 - deepSeam * 0.90);
        warmRim += (vec3(1.00, 0.52, 0.12) * plateLip * (0.35 + 0.65 * sharpRim) * 1.45
          + vec3(1.00, 0.58, 0.16) * prosomaRidge * (0.32 + 0.68 * sharpRim + 0.65 * bodyGlint) * 1.48
          + vec3(1.00, 0.72, 0.26) * plateCrown * ridgeGloss * bodyGlint * 0.65
          + vec3(1.00, 0.50, 0.10) * shoulderCatch * (0.28 + 0.72 * rim) * 1.38) * rimDrive * closeDamp * nearCamDamp * bodyCloseMask;` : `
        // Crisp warm torch-sand grazing bevel highlights along overhanging metasoma tail-ring lips & twin lateral carina ridges
        warmRim += vec3(0.98, 0.82, 0.54) * (tailLip * 0.78 + tailKeel * 0.38 + tailCarina * 0.62) * sharpRim * rimDrive * closeDamp * nearCamDamp * 0.72 * (1.0 - tailSocket * 0.90) * tailCloseMask;`}

        outgoingLight = diffPart * mix(${claw ? '0.80' : isShellSurface ? '0.76' : '0.92'}, ${claw ? '0.94' : '1.0'}, smoothstep(0.55, ${isShellSurface ? '3.40' : '1.55'}, camDist)) + specPart + dustTint${isShellSurface ? ' * mix(1.0, 0.60, combatClose)' : ''} + warmRim${isShellSurface ? ' * mix(1.0, 0.72, combatClose)' : claw ? ' * mix(0.42, 1.0, smoothstep(0.55, 1.45, camDist))' : ''};
        }
      }
    `;
    shader.fragmentShader = shader.fragmentShader.replace(
      outChunk, rimBoost + '\n' + outChunk,
    );
  };
  material.customProgramCacheKey = () => claw
    ? 'scorpion-claw-wear-v51'
    : telson
      ? 'scorpion-telson-venom-v13'
      : leg
        ? 'scorpion-leg-joint-v23'
        : tail
          ? 'scorpion-tail-ring-v10'
          : chelicera
            ? 'scorpion-chelicera-v7'
            : 'scorpion-chitin-satin-v33';
  return material;
}

/**
 * Applies gentle volume-preserving Taubin fairing (+lambda / -mu) to the sculpted
 * claw palm body (|x| in [0.14, 0.72]) to remove mid-frequency clay lumps while
 * pinning the proximal wrist socket and distal pincer blade/tip verbatim.
 */
function fairClawPalmSurface(geo: THREE.BufferGeometry): void {
  const posAttr = geo.getAttribute('position');
  if (!posAttr) return;
  const n = posAttr.count;
  const posToUid = new Map<string, number>();
  const vertUid = new Int32Array(n);
  let uidCount = 0;
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(posAttr.getX(i) * 1e4)},${Math.round(posAttr.getY(i) * 1e4)},${Math.round(posAttr.getZ(i) * 1e4)}`;
    let uid = posToUid.get(k);
    if (uid === undefined) {
      uid = uidCount++;
      posToUid.set(k, uid);
    }
    vertUid[i] = uid;
  }

  const px = new Float32Array(uidCount);
  const py = new Float32Array(uidCount);
  const pz = new Float32Array(uidCount);
  const weight = new Float32Array(uidCount);
  for (let i = 0; i < n; i++) {
    const u = vertUid[i];
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    px[u] = x;
    py[u] = y;
    pz[u] = z;
    // Smoothly ramp fairing weight inside the bulbous palm body & fixed-finger transition, 0 at wrist socket and pincer tip
    const ax = Math.abs(x);
    const wIn = Math.max(0, Math.min(1, (ax - 0.10) / 0.12));
    const wOut = Math.max(0, Math.min(1, (0.86 - ax) / 0.14));
    const sIn = wIn * wIn * (3 - 2 * wIn);
    const sOut = wOut * wOut * (3 - 2 * wOut);
    weight[u] = sIn * sOut;
  }

  // Build deduplicated welded adjacency edge list
  const index = geo.getIndex();
  const triCount = index ? Math.floor(index.count / 3) : Math.floor(n / 3);
  const edgeSet = new Set<number>();
  const edgeA: number[] = [];
  const edgeB: number[] = [];
  const addEdge = (a: number, b: number) => {
    if (a === b) return;
    const lo = a < b ? a : b;
    const hi = a < b ? b : a;
    const key = lo * uidCount + hi;
    if (!edgeSet.has(key)) {
      edgeSet.add(key);
      edgeA.push(lo);
      edgeB.push(hi);
    }
  };
  for (let t = 0; t < triCount; t++) {
    const ia = index ? index.getX(t * 3) : t * 3;
    const ib = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const ic = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    addEdge(vertUid[ia], vertUid[ib]);
    addEdge(vertUid[ib], vertUid[ic]);
    addEdge(vertUid[ic], vertUid[ia]);
  }

  const accX = new Float32Array(uidCount);
  const accY = new Float32Array(uidCount);
  const accZ = new Float32Array(uidCount);
  const deg = new Int32Array(uidCount);
  const applyStep = (factor: number) => {
    accX.fill(0); accY.fill(0); accZ.fill(0); deg.fill(0);
    for (let e = 0; e < edgeA.length; e++) {
      const a = edgeA[e];
      const b = edgeB[e];
      accX[a] += px[b]; accY[a] += py[b]; accZ[a] += pz[b]; deg[a]++;
      accX[b] += px[a]; accY[b] += py[a]; accZ[b] += pz[a]; deg[b]++;
    }
    for (let u = 0; u < uidCount; u++) {
      const w = weight[u];
      if (w > 0 && deg[u] > 0) {
        const s = factor * w;
        px[u] += (accX[u] / deg[u] - px[u]) * s;
        py[u] += (accY[u] / deg[u] - py[u]) * s;
        pz[u] += (accZ[u] / deg[u] - pz[u]) * s;
      }
    }
  };

  // Collapse detached 17-vertex denticle pellet shells (compSize < 24) cleanly into the finger
  // interior so they never poke through the outer chitin wall as pale-glinting flecks.
  const parent = new Int32Array(uidCount);
  for (let u = 0; u < uidCount; u++) parent[u] = u;
  const find = (a: number): number => {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]];
      a = parent[a];
    }
    return a;
  };
  for (let e = 0; e < edgeA.length; e++) {
    const ra = find(edgeA[e]);
    const rb = find(edgeB[e]);
    if (ra !== rb) parent[ra] = rb;
  }
  const compSize = new Int32Array(uidCount);
  for (let u = 0; u < uidCount; u++) compSize[find(u)]++;
  const recessed = new Uint8Array(uidCount);
  for (let u = 0; u < uidCount; u++) {
    if (compSize[find(u)] < 24) {
      recessed[u] = 1;
      weight[u] = 0;
    }
  }

  // 6 Taubin passes (+0.48 / -0.50): removes clay lumps & faceted palm transitions while preserving palm volume & silhouette
  for (let pass = 0; pass < 6; pass++) {
    applyStep(0.48);
    applyStep(-0.50);
  }

  for (let i = 0; i < n; i++) {
    const u = vertUid[i];
    if (recessed[u]) {
      // Collapse detached pellet triangles to a degenerate point inside the finger centerline
      posAttr.setXYZ(i, px[u] * 0.5, 0, 0);
    } else if (weight[u] > 0) {
      posAttr.setXYZ(i, px[u], py[u], pz[u]);
    }
  }
  posAttr.needsUpdate = true;
}

/**
 * Collapses detached 17-vertex denticle pellet shells (< 24 welded vertices) on the movable
 * pincer finger into the finger interior so they never read as pale flecks on the obsidian blade.
 */
function recessDetachedClawDenticles(geo: THREE.BufferGeometry): void {
  const posAttr = geo.getAttribute('position');
  if (!posAttr) return;
  const n = posAttr.count;
  const posToUid = new Map<string, number>();
  const vertUid = new Int32Array(n);
  let uidCount = 0;
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(posAttr.getX(i) * 1e4)},${Math.round(posAttr.getY(i) * 1e4)},${Math.round(posAttr.getZ(i) * 1e4)}`;
    let uid = posToUid.get(k);
    if (uid === undefined) {
      uid = uidCount++;
      posToUid.set(k, uid);
    }
    vertUid[i] = uid;
  }
  const parent = new Int32Array(uidCount);
  for (let u = 0; u < uidCount; u++) parent[u] = u;
  const find = (a: number): number => {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]];
      a = parent[a];
    }
    return a;
  };
  const index = geo.getIndex();
  const triCount = index ? Math.floor(index.count / 3) : Math.floor(n / 3);
  for (let t = 0; t < triCount; t++) {
    const ia = vertUid[index ? index.getX(t * 3) : t * 3];
    const ib = vertUid[index ? index.getX(t * 3 + 1) : t * 3 + 1];
    const ic = vertUid[index ? index.getX(t * 3 + 2) : t * 3 + 2];
    const ra = find(ia);
    const rb = find(ib);
    const rc = find(ic);
    if (ra !== rb) parent[ra] = rb;
    if (rb !== rc) parent[rb] = rc;
  }
  const compSize = new Int32Array(uidCount);
  for (let u = 0; u < uidCount; u++) compSize[find(u)]++;
  let changed = false;
  for (let i = 0; i < n; i++) {
    if (compSize[find(vertUid[i])] < 24) {
      posAttr.setXYZ(i, posAttr.getX(i) * 0.5, 0, 0);
      changed = true;
    }
  }
  if (changed) posAttr.needsUpdate = true;
}

/**
 * Computes welded area-weighted smooth normals across coincident UV-seam vertices
 * and runs two welded-graph Laplacian relaxation passes on curved pincer palms/wrists
 * so close-up foreground claws show zero polygonal facet edges without altering silhouette.
 */
function smoothSplitClawNormals(geo: THREE.BufferGeometry, passes = 2, minDot = 0.18): void {
  const posAttr = geo.getAttribute('position');
  const normAttr = geo.getAttribute('normal');
  if (!posAttr || !normAttr || posAttr.count !== normAttr.count) return;
  const n = posAttr.count;
  const posToUid = new Map<string, number>();
  const vertUid = new Int32Array(n);
  let uidCount = 0;
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(posAttr.getX(i) * 1e4)},${Math.round(posAttr.getY(i) * 1e4)},${Math.round(posAttr.getZ(i) * 1e4)}`;
    let uid = posToUid.get(k);
    if (uid === undefined) {
      uid = uidCount++;
      posToUid.set(k, uid);
    }
    vertUid[i] = uid;
  }

  // Step 1: Area-weighted welded normals from triangle geometry (welds all UV seams cleanly)
  const ux = new Float32Array(uidCount);
  const uy = new Float32Array(uidCount);
  const uz = new Float32Array(uidCount);
  const index = geo.getIndex();
  const triCount = index ? Math.floor(index.count / 3) : Math.floor(n / 3);
  const edgeA: number[] = [];
  const edgeB: number[] = [];
  for (let t = 0; t < triCount; t++) {
    const ia = index ? index.getX(t * 3) : t * 3;
    const ib = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const ic = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    const ax = posAttr.getX(ia); const ay = posAttr.getY(ia); const az = posAttr.getZ(ia);
    const bx = posAttr.getX(ib); const by = posAttr.getY(ib); const bz = posAttr.getZ(ib);
    const cx = posAttr.getX(ic); const cy = posAttr.getY(ic); const cz = posAttr.getZ(ic);
    const e1x = bx - ax; const e1y = by - ay; const e1z = bz - az;
    const e2x = cx - ax; const e2y = cy - ay; const e2z = cz - az;
    const fnx = e1y * e2z - e1z * e2y;
    const fny = e1z * e2x - e1x * e2z;
    const fnz = e1x * e2y - e1y * e2x;
    const area2 = Math.hypot(fnx, fny, fnz);
    if (area2 > 1e-10) {
      const ua = vertUid[ia];
      const ub = vertUid[ib];
      const uc = vertUid[ic];
      ux[ua] += fnx; uy[ua] += fny; uz[ua] += fnz;
      ux[ub] += fnx; uy[ub] += fny; uz[ub] += fnz;
      ux[uc] += fnx; uy[uc] += fny; uz[uc] += fnz;
      if (ua !== ub) { edgeA.push(ua); edgeB.push(ub); }
      if (ub !== uc) { edgeA.push(ub); edgeB.push(uc); }
      if (uc !== ua) { edgeA.push(uc); edgeB.push(ua); }
    }
  }
  for (let u = 0; u < uidCount; u++) {
    const len = Math.hypot(ux[u], uy[u], uz[u]);
    if (len > 1e-8) {
      ux[u] /= len; uy[u] /= len; uz[u] /= len;
    }
  }

  // Step 2: Two-pass welded-graph Laplacian normal relaxation (never re-splits UV seams)
  const accX = new Float32Array(uidCount);
  const accY = new Float32Array(uidCount);
  const accZ = new Float32Array(uidCount);
  for (let pass = 0; pass < passes; pass++) {
    accX.fill(0); accY.fill(0); accZ.fill(0);
    for (let e = 0; e < edgeA.length; e++) {
      const a = edgeA[e];
      const b = edgeB[e];
      const dot = ux[a] * ux[b] + uy[a] * uy[b] + uz[a] * uz[b];
      if (dot >= minDot) {
        accX[a] += ux[b]; accY[a] += uy[b]; accZ[a] += uz[b];
        accX[b] += ux[a]; accY[b] += uy[a]; accZ[b] += uz[a];
      }
    }
    for (let u = 0; u < uidCount; u++) {
      const alen = Math.hypot(accX[u], accY[u], accZ[u]);
      if (alen > 1e-6) {
        const bx = ux[u] * 0.56 + (accX[u] / alen) * 0.44;
        const by = uy[u] * 0.56 + (accY[u] / alen) * 0.44;
        const bz = uz[u] * 0.56 + (accZ[u] / alen) * 0.44;
        const blen = Math.hypot(bx, by, bz);
        if (blen > 1e-6) {
          ux[u] = bx / blen; uy[u] = by / blen; uz[u] = bz / blen;
        }
      }
    }
  }

  // Step 3: Write welded smooth normals back to every vertex (preserving flipped/degenerate fallback)
  for (let i = 0; i < n; i++) {
    const u = vertUid[i];
    const len = Math.hypot(ux[u], uy[u], uz[u]);
    if (len > 1e-6) {
      normAttr.setXYZ(i, ux[u], uy[u], uz[u]);
    }
  }
  normAttr.needsUpdate = true;
}

/**
 * Round off the flat-capped proximal/distal cylinder ends of the articulated leg segments
 * (`scorpion_leg_femur_mesh` both ends; `scorpion_leg_tibia_mesh` proximal knee end only,
 * preserving the pointed distal tarsus claw tip and floor contact). Strictly tapers
 * vertices radially inward toward each end's centerline so ground clearance never decreases.
 */
function roundLegJointCaps(geo: THREE.BufferGeometry, isFemur: boolean): void {
  const posAttr = geo.getAttribute('position');
  if (!posAttr || posAttr.count < 16) return;
  const n = posAttr.count;
  let minX = Infinity;
  let maxX = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = posAttr.getX(i);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
  }
  const band = 0.11;
  const centroidAt = (xLo: number, xHi: number): [number, number] => {
    let sy = 0;
    let sz = 0;
    let c = 0;
    for (let i = 0; i < n; i++) {
      const x = posAttr.getX(i);
      if (x >= xLo && x <= xHi) {
        sy += posAttr.getY(i);
        sz += posAttr.getZ(i);
        c++;
      }
    }
    return c > 0 ? [sy / c, sz / c] : [0, 0];
  };
  const [pCy, pCz] = centroidAt(minX, minX + band);
  const [dCy, dCz] = isFemur ? centroidAt(maxX - band, maxX) : [0, 0];

  for (let i = 0; i < n; i++) {
    let x = posAttr.getX(i);
    let y = posAttr.getY(i);
    let z = posAttr.getZ(i);
    const tProx = Math.max(0, Math.min(1, (minX + band - x) / band));
    if (tProx > 0) {
      const t2 = tProx * tProx;
      const radialScale = 1 - 0.56 * t2;
      y = pCy + (y - pCy) * radialScale;
      z = pCz + (z - pCz) * radialScale;
      x -= 0.022 * t2;
    }
    if (isFemur) {
      const tDist = Math.max(0, Math.min(1, (x - (maxX - band)) / band));
      if (tDist > 0) {
        const t2 = tDist * tDist;
        const radialScale = 1 - 0.56 * t2;
        y = dCy + (y - dCy) * radialScale;
        z = dCz + (z - dCz) * radialScale;
        x += 0.024 * t2;
      }
    }
    posAttr.setXYZ(i, x, y, z);
  }
  posAttr.needsUpdate = true;
}

/**
 * Loads the Blender-built hero scorpion GLB and baked 1024x1024 PBR maps,
 * then swaps every matching mesh in `root` to the sculpted hero geometry and
 * obsidian-black chitin PBR material (zero emissive, isStandIn = false).
 */
export async function loadScorpionHeroIntoRig(
  root: THREE.Object3D,
): Promise<LoadedScorpionHero> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const dustAtlasLoad = loadTexture(texLoader, SCORPION_MAP_URLS.dustAtlas, THREE.SRGBColorSpace);
  const [gltfScene, albedo, normal, orm, dustAtlas] = await Promise.all([
    loadGltf(gltfLoader, SCORPION_GLB_URL),
    loadTexture(texLoader, SCORPION_MAP_URLS.albedo, THREE.SRGBColorSpace),
    loadTexture(texLoader, SCORPION_MAP_URLS.normal, THREE.NoColorSpace),
    loadTexture(texLoader, SCORPION_MAP_URLS.orm, THREE.NoColorSpace),
    // Ruling 538pa: in live play, a refused made dust atlas must reject so
    // loadSection retries rather than leaving stand-in dust puffs.
    sectionLoadRetry() ? dustAtlasLoad : dustAtlasLoad.catch(() => null),
  ]);

  const geometries = new Map<string, THREE.BufferGeometry>();
  gltfScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
      const key = obj.name;
      // This part library stores sculpt-local Z-up coordinates in identity
      // nodes. The articulated rig uses +Y up and +Z toward the jaws.
      // Convert the clone once (including normals), not the animated joint.
      const geo = scorpionJointGeometry(obj.geometry);
      const surfaceKind = scorpionSurfaceForPart(key);
      if (key.startsWith('scorpion_claw_movable_mesh_')) {
        recessDetachedClawDenticles(geo);
      } else if (key === 'scorpion_leg_femur_mesh' || key === 'scorpion_leg_tibia_mesh') {
        roundLegJointCaps(geo, key === 'scorpion_leg_femur_mesh');
      }
      if (surfaceKind === 'claw') {
        smoothSplitClawNormals(geo, 3, 0.10);
      } else if (surfaceKind === 'telson') {
        smoothSplitClawNormals(geo, 2, 0.18);
      } else if (surfaceKind === 'leg') {
        smoothSplitClawNormals(geo, 2, 0.45);
      } else if (
        key === 'scorpion_carapace' ||
        key.startsWith('scorpion_tail_mesh_')
      ) {
        smoothSplitClawNormals(geo, 6, -0.15);
      }
      // Ensure uv1 exists for Three.js aoMap compatibility across versions
      const uv = geo.getAttribute('uv');
      if (uv && !geo.getAttribute('uv1')) {
        geo.setAttribute('uv1', uv);
      }
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      geometries.set(key, geo);
    }
  });

  // Dispose temporary GLTF scene materials/geometries
  gltfScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m && typeof m.dispose === 'function') m.dispose();
      }
    }
  });

  const material = makeScorpionChitin(albedo, normal, orm);
  const clawMaterial = makeScorpionChitin(albedo, normal, orm, 'claw');
  const telsonMaterial = makeScorpionChitin(albedo, normal, orm, 'telson');
  const legMaterial = makeScorpionChitin(albedo, normal, orm, 'leg');
  const tailMaterial = makeScorpionChitin(albedo, normal, orm, 'tail');
  const cheliceraMaterial = makeScorpionChitin(albedo, normal, orm, 'chelicera');

  let swappedMeshes = 0;
  const standin = isPartStandIn('scorpion.giant-scorpion');
  const dustStandin = isPartStandIn('scorpion.giant-scorpion-dust-fx');
  const loadedTextures: THREE.Texture[] = [albedo, normal, orm];
  if (dustAtlas) {
    dustAtlas.wrapS = THREE.ClampToEdgeWrapping;
    dustAtlas.wrapT = THREE.ClampToEdgeWrapping;
    dustAtlas.magFilter = THREE.LinearFilter;
    dustAtlas.minFilter = THREE.LinearFilter;
    dustAtlas.flipY = false;
    loadedTextures.push(dustAtlas);
  }
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.userData.scorpionFx || obj.name === 'scorpion_contact_shadow') {
      if (dustAtlas) {
        const mat = obj.material as THREE.MeshBasicMaterial | THREE.MeshLambertMaterial;
        if (mat && 'map' in mat) {
          mat.map = dustAtlas;
          mat.needsUpdate = true;
        }
        obj.userData.heroAsset = 'scorpion_dust_atlas_r1';
      }
      obj.userData.partId = 'scorpion.giant-scorpion-dust-fx';
      obj.userData.isStandIn = dustAtlas ? dustStandin : true;
      obj.userData.standin = dustAtlas ? dustStandin : true;
      return;
    }
    const partName = resolveScorpionPartName(obj.name);
    if (!partName) return;
    const heroGeo = geometries.get(partName);
    if (!heroGeo) return;

    obj.geometry = heroGeo;
    const partSurface = scorpionSurfaceForPart(partName);
    const isTailRing = partName.startsWith('scorpion_tail_mesh_');
    const isCheliceraOrEye = partName.startsWith('scorpion_chelicera_jaw_') || partName === 'scorpion_eyes';
    obj.material = partSurface === 'claw'
      ? clawMaterial
      : partSurface === 'telson'
        ? telsonMaterial
        : partSurface === 'leg'
          ? legMaterial
          : isTailRing
            ? tailMaterial
            : isCheliceraOrEye
              ? cheliceraMaterial
              : material;
    obj.castShadow = true;
    obj.receiveShadow = true;
    obj.userData.partId = 'scorpion.giant-scorpion';
    obj.userData.isStandIn = standin;
    obj.userData.standin = standin;
    obj.userData.heroAsset = 'blender_scorpion_r1';
    swappedMeshes += 1;
  });

  const textures: readonly THREE.Texture[] = loadedTextures;

  return {
    geometries,
    material,
    clawMaterial,
    telsonMaterial,
    legMaterial,
    tailMaterial,
    cheliceraMaterial,
    textures,
    swappedMeshes,
    dispose: () => {
      for (const geo of geometries.values()) {
        geo.dispose();
      }
      geometries.clear();
      material.dispose();
      clawMaterial.dispose();
      telsonMaterial.dispose();
      legMaterial.dispose();
      tailMaterial.dispose();
      cheliceraMaterial.dispose();
      for (const tex of textures) {
        tex.dispose();
      }
    },
  };
}
