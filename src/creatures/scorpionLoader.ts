// Loader for the Blender-built Hero Giant Scorpion GLB + PBR maps
// (public/assets/creatures/scorpion/scorpion.glb + scorpion_{albedo,normal,orm}.png).
// Swaps sculpted Blender geometries and baked PBR material onto the existing
// articulated ScorpionRig joint hierarchy so every deterministic gait, breathing,
// pincer snap, and tail-strike animation runs identically with zero foot slide.
// Zero emissive (kit/04-LOOK.md); marks swapped hero meshes isStandIn = false.

import * as THREE from 'three';
import { isPartStandIn } from '../parts/register';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const SCORPION_ASSET_BASE_URL = '/assets/creatures/scorpion';
export const SCORPION_GLB_URL = `${SCORPION_ASSET_BASE_URL}/scorpion.glb`;
export const SCORPION_MANIFEST_URL = `${SCORPION_ASSET_BASE_URL}/manifest.json`;

export const SCORPION_MAP_URLS = {
  albedo: `${SCORPION_ASSET_BASE_URL}/scorpion_albedo.png`,
  normal: `${SCORPION_ASSET_BASE_URL}/scorpion_normal.png`,
  orm: `${SCORPION_ASSET_BASE_URL}/scorpion_orm.png`,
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
  surface: 'body' | 'claw' | 'telson' | 'leg' = 'body',
): THREE.MeshPhysicalMaterial {
  const claw = surface === 'claw';
  const telson = surface === 'telson';
  const leg = surface === 'leg';
  const material = new THREE.MeshPhysicalMaterial({
    name: claw
      ? 'scorpion_claw_chitin_pbr'
      : telson
        ? 'scorpion_telson_chitin_pbr'
        : leg
          ? 'scorpion_leg_chitin_pbr'
          : 'scorpion_hero_chitin_pbr',
    map: albedo,
    // Deep jet-obsidian albedo multiplier so specular glints and warm torch-gold
    // rim highlights pop against rich black armored plates (SR3 09 Scorpion A).
    color: claw
      ? new THREE.Color(0.56, 0.56, 0.58)
      : telson
        ? new THREE.Color(0.52, 0.42, 0.36)
        : new THREE.Color(0.64, 0.64, 0.66),
    normalMap: normal,
    normalScale: new THREE.Vector2(1, 1).multiplyScalar(claw ? 1.60 : telson ? 0.95 : leg ? 1.55 : 1.40),
    aoMap: orm,
    aoMapIntensity: telson ? 0.55 : 0.72,
    roughnessMap: orm,
    roughness: 1,
    metalness: 0,
    ior: telson ? 1.82 : 1.66,
    specularIntensity: claw ? 0.82 : 1.0,
    // Keep clearcoat at 0 so MeshPhysicalMaterial skips the second GGX BRDF + second PMREM
    // lookup per light/pixel in SwiftShader; glossy roughness + enhanced specular + polynomial
    // warm torch-gold Fresnel rim deliver the wet-obsidian sheen at zero extra BRDF cost.
    clearcoat: 0,
    clearcoatRoughness: claw ? 0.52 : telson ? 0.14 : 0.26,
    emissive: 0,
    emissiveIntensity: 0,
  });
  // Remap roughness for glossy wet-obsidian chitin ridges contrasting with matte
  // desert-dusted crevices, plus warm torch-gold specular & Fresnel rim (zero emissive).
  material.onBeforeCompile = shader => {
    if (claw) {
      if (shader.vertexShader) {
        shader.vertexShader = 'varying vec3 vClawObjPos;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvClawObjPos = position;',
        );
      }
      shader.fragmentShader = 'varying vec3 vClawObjPos;\n' + shader.fragmentShader;
    } else if (telson) {
      if (shader.vertexShader) {
        shader.vertexShader = 'varying vec3 vTelsonObjPos;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvTelsonObjPos = position;',
        );
      }
      shader.fragmentShader = 'varying vec3 vTelsonObjPos;\n' + shader.fragmentShader;
    } else if (leg) {
      if (shader.vertexShader) {
        shader.vertexShader = 'varying vec3 vLegObjPos;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvLegObjPos = position;',
        );
      }
      shader.fragmentShader = 'varying vec3 vLegObjPos;\n' + shader.fragmentShader;
    }
    const chunk = '#include <roughnessmap_fragment>';
    const remap = claw
      ? 'mix(0.32, 0.84, smoothstep(0.20, 0.82, roughnessFactor))'
      : telson
        ? 'mix(0.13, 0.36, smoothstep(0.18, 0.82, roughnessFactor))'
        : 'mix(0.14, 0.72, smoothstep(0.18, 0.82, roughnessFactor))';
    const clawMicroRough = claw ? `
      float _clawCamDist = length(vViewPosition);
      float clawGrain = 0.0;
      float clawNear = 0.0;
      {
        // Two-scale organic 3D hammered obsidian chitin grain (non-orthogonal waves, zero grid/polka-dot artifacts)
        vec3 cp = vClawObjPos * 78.0;
        float w1 = sin(dot(cp, vec3(1.00, 0.63, -0.41)));
        float w2 = cos(dot(cp, vec3(-0.47, 0.93, 0.71)) + w1 * 0.65);
        float w3 = sin(dot(cp, vec3(1.37, -1.19, 1.83)) - w2 * 0.55);
        clawGrain = (w1 * 0.36 + w2 * 0.34 + w3 * 0.30);
        clawNear = 1.0 - smoothstep(0.55, 2.20, _clawCamDist);
        // Subtle hammered obsidian roughness granulation breaks up close-up specular facet planes
        float ridgeMask = smoothstep(-0.18, 0.58, clawGrain);
        float targetRough = mix(0.76, 0.30, ridgeMask);
        roughnessFactor = clamp(mix(roughnessFactor, targetRough, clawNear * 0.78) - clawGrain * 0.08, 0.24, 0.88);
      }` : telson ? `
      float telsonNeedle = smoothstep(0.34, 0.56, vTelsonObjPos.y);
      float telsonTip = smoothstep(0.56, 0.78, vTelsonObjPos.y);
      // Curved aculeus needle and venom-wet tip tighten to mirror-wet obsidian gloss
      roughnessFactor = mix(roughnessFactor, mix(0.06, 0.14, roughnessFactor), telsonNeedle * 0.88);` : leg ? `
      // Femur/patella/tibia joint collars catch matte desert sand while dorsal chitin ridges stay crisp glossy obsidian (polynomial, zero exp/pow)
      float dMid = vLegObjPos.x - 0.60;
      float midBand = max(0.0, 1.0 - dMid * dMid * 64.0);
      float legJointCrevice = clamp(
        smoothstep(0.24, 0.03, vLegObjPos.x)
        + smoothstep(0.96, 1.26, vLegObjPos.x) * 0.92
        + midBand * midBand * 0.42,
        0.0, 1.0
      );
      float legDorsalRidge = smoothstep(0.015, 0.12, vLegObjPos.y) * (1.0 - legJointCrevice * 0.65);
      float dK1 = vLegObjPos.x - 0.24;
      float dK2 = vLegObjPos.x - 0.96;
      float k1 = max(0.0, 1.0 - dK1 * dK1 * 56.0);
      float k2 = max(0.0, 1.0 - dK2 * dK2 * 56.0);
      float legKnuckleLip = clamp(k1 * k1 + k2 * k2, 0.0, 1.0);
      float legRidge = clamp(legDorsalRidge + legKnuckleLip * 0.85, 0.0, 1.0);
      roughnessFactor = clamp(mix(roughnessFactor, 0.80, legJointCrevice * 0.78) - legRidge * 0.18, 0.11, 0.86);` : '';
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
          mapN.xy *= normalScale * mix(0.16, 1.0, nearBlend);
          normal = normalize( tbn * mapN );
          // Organic 3D hammered obsidian chitin micro-bump (masks low-poly close-up facets & UV-tbn seams)
          vec3 np = vClawObjPos * 82.0;
          float n1 = cos(dot(np, vec3(1.13, -0.71, 0.53)));
          float n2 = sin(dot(np, vec3(-0.61, 1.07, 0.89)) + n1 * 0.70);
          float n3 = cos(dot(np, vec3(1.73, 1.49, -1.31)) - n2 * 0.60);
          vec3 upRef = abs(normal.y) < 0.92 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
          vec3 t1 = normalize(cross(upRef, normal));
          vec3 t2 = cross(normal, t1);
          float microAmp = mix(0.38, 0.14, nearBlend);
          normal = normalize(normal + (t1 * (n1 * 0.55 + n3 * 0.45) + t2 * (n2 * 0.55 - n3 * 0.45)) * microAmp);
        }
        #endif`,
      );
    }
    // Reuse the ORM sample already fetched by roughnessmap_fragment (aoMap === roughnessMap === orm, uv1 === uv)
    // to eliminate one full trilinear texture fetch per scorpion pixel with zero visual change.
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
          reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
        #endif
      #endif`,
    );
    const outChunk = '#include <opaque_fragment>';
    const rimScale = claw ? '1.15' : telson ? '2.40' : '1.65';
    const diffKneeThreshold = claw ? '0.040' : telson ? '0.11' : '0.14';
    const diffKneeHeadroom = claw ? '0.052' : telson ? '0.16' : '0.20';
    const chromaKeep = claw ? '0.20' : telson ? '0.38' : '0.30';
    const specKneeThreshold = claw ? '0.085' : telson ? '0.82' : '0.68';
    const specKneeHeadroom = claw ? '0.080' : telson ? '0.78' : '0.62';
    const indirectSpecExpr = claw
      ? 'reflectedLight.indirectSpecular * mix(0.05, 0.44, smoothstep(0.65, 2.00, camDist)) * (0.30 + 0.70 * glossMask)'
      : telson
        ? 'reflectedLight.indirectSpecular * vec3(1.10, 0.88, 0.62) * (1.15 + 0.65 * glossMask + 0.85 * telsonNeedle)'
        : 'reflectedLight.indirectSpecular * (1.20 + 0.50 * glossMask)';
    const clawGrainMod = claw ? `
        // Reuse single-pass 3D chitin granulation to break up close-range flat specular facets into organic obsidian sheen
        float ridgeGlint = smoothstep(-0.22, 0.62, clawGrain);
        diffPart *= mix(1.0, 0.82 + 0.18 * ridgeGlint, clawNear * 0.72);
        specPart *= mix(1.0, mix(0.34, 1.26, ridgeGlint * ridgeGlint), clawNear * 0.88);` : telson ? `
        // Wet obsidian-amber venom sheen: deep jet-obsidian vesicle with sharper amber-obsidian glint on the curved aculeus needle
        diffPart *= mix(vec3(0.84, 0.76, 0.72), vec3(0.70, 0.52, 0.38), telsonNeedle);
        specPart *= mix(0.95, 1.55, telsonNeedle) + 0.35 * telsonTip;` : '';
    const rimBoost = `
      {
        // Separate jet-obsidian diffuse base from wet-obsidian specular gloss so close-torch
        // foreground claws stay deep black obsidian while catching sharp warm-gold torch glints.
        vec3 rawDiff = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
        float rawLightEnergy = max(max(rawDiff.r, rawDiff.g), rawDiff.b);
        vec3 diffPart = rawDiff;
        float diffLum = dot(diffPart, vec3(0.2126, 0.7152, 0.0722));
        diffPart = mix(vec3(diffLum), diffPart, ${chromaKeep});
        float diffMax = max(max(diffPart.r, diffPart.g), diffPart.b);
        float diffExcess = max(0.0, diffMax - ${diffKneeThreshold});
        float diffTarget = ${diffKneeThreshold} + (diffExcess * ${diffKneeHeadroom}) / (${diffKneeHeadroom} + diffExcess);
        diffPart *= mix(1.0, diffTarget / max(diffMax, 1e-5), step(${diffKneeThreshold}, diffMax));

        vec3 nView = geometryNormal;
        float ndv = clamp(dot(nView, geometryViewDir), 0.0, 1.0);
        float f = 1.0 - ndv;
        float rim = f * f;
        float sharpRim = rim * rim;
        float upMask = ${telson ? 'mix(clamp(nView.y * 0.45 + 0.65, 0.45, 1.0), 1.0, telsonNeedle * 0.78)' : 'clamp(nView.y * 0.55 + 0.52, 0.28, 1.0)'};
        // Smooth scene-lit rim drive from raw scene irradiance (strictly zero in pitch black, zero emissive)
        float scaledLight = rawLightEnergy * 12.0;
        float rimDrive = clamp(scaledLight / (0.28 + scaledLight), 0.0, 1.0);
        float closeDamp = ${claw ? '1.0 / (1.0 + rawLightEnergy * 10.0)' : telson ? '1.0 / (1.0 + rawLightEnergy * 2.2)' : '1.0 / (1.0 + rawLightEnergy * 3.5)'};
        // Subtle pale limestone-sand crevice & dorsal dust catch in rough seams/leg-joint folds (SR3 09)
        float dorsalDust = smoothstep(0.32, 0.78, nView.y) * smoothstep(0.48, 0.74, roughnessFactor);
        ${leg ? `
        float legSandDust = legJointCrevice * clamp(nView.y * 0.45 + 0.68, 0.38, 1.0);
        diffPart *= mix(0.76, 1.0, max(dorsalDust, legSandDust * 0.90));
        vec3 dustTint = vec3(0.86, 0.73, 0.52) * (dorsalDust * 0.14 + legSandDust * 0.24) * rimDrive * closeDamp;` : !claw && !telson ? `
        float seamOcc = 0.0;
        #ifdef USE_AOMAP
          seamOcc = clamp((0.92 - ambientOcclusion) / 0.42, 0.0, 1.0);
        #endif
        float seamCrevice = seamOcc * smoothstep(0.28, 0.66, roughnessFactor) * clamp(nView.y * 0.50 + 0.65, 0.32, 1.0);
        float ridgeGloss = (1.0 - smoothstep(0.14, 0.36, roughnessFactor)) * (1.0 - seamOcc * 0.75);
        diffPart *= mix(0.74, 1.0, max(dorsalDust, seamCrevice * 0.85));
        vec3 dustTint = vec3(0.86, 0.74, 0.54) * (dorsalDust * 0.16 + seamCrevice * 0.20) * rimDrive * closeDamp;` : `
        diffPart *= mix(${claw ? '0.84' : '0.76'}, 1.0, dorsalDust);
        vec3 dustTint = vec3(0.84, 0.72, 0.54) * dorsalDust * rimDrive * closeDamp * ${claw ? '0.06' : '0.02'};`}

        // Crisp wet-obsidian specular sheen with per-surface shoulder knee + near-camera torch glare clamp
        float camDist = ${claw ? '_clawCamDist' : 'dot(vViewPosition, geometryViewDir)'};
        float nearCamDamp = ${claw ? 'mix(0.20, 1.0, smoothstep(0.55, 1.65, camDist))' : 'mix(0.60, 1.0, smoothstep(0.55, 1.40, camDist))'};
        float glossMask = 1.0 - smoothstep(${claw ? '0.26, 0.62' : telson ? '0.05, 0.34' : '0.16, 0.54'}, roughnessFactor);
        vec3 specPart = (reflectedLight.directSpecular * ${telson ? 'vec3(1.12, 0.88, 0.56) * 2.05' : 'vec3(1.02, 0.86, 0.64) * ' + (claw ? '0.95' : '1.65')}
          + ${indirectSpecExpr}) * nearCamDamp${leg ? ' * (1.0 + 0.55 * legRidge - 0.35 * legJointCrevice)' : !claw && !telson ? ' * (1.0 + 0.32 * ridgeGloss)' : ''};${clawGrainMod}
        float specMax = max(max(specPart.r, specPart.g), specPart.b);
        float specExcess = max(0.0, specMax - ${specKneeThreshold});
        float specTarget = ${specKneeThreshold} + (specExcess * ${specKneeHeadroom}) / (${specKneeHeadroom} + specExcess);
        specPart *= mix(1.0, specTarget / max(specMax, 1e-5), step(${specKneeThreshold}, specMax));

        // Warm torch-gold Fresnel rim along curved obsidian carapace, tail, legs & pincer palms
        vec3 rimTint = ${telson ? 'mix(vec3(1.00, 0.62, 0.18), vec3(1.00, 0.94, 0.72), sharpRim + telsonTip * 0.35)' : 'mix(vec3(1.00, 0.58, 0.20), vec3(1.00, 0.90, 0.64), sharpRim)'};
        vec3 warmRim = rimTint * upMask * rimDrive * closeDamp * nearCamDamp * ${rimScale} * (${telson ? '0.32 * rim + 2.25 * sharpRim * (1.0 + 0.55 * telsonNeedle)' : leg ? '0.24 * rim + 1.75 * sharpRim * (1.0 + 0.55 * legRidge)' : !claw ? '0.22 * rim + 1.65 * sharpRim * (1.0 + 0.36 * ridgeGloss)' : '0.24 * rim + 1.65 * sharpRim'});

        outgoingLight = diffPart * mix(${claw ? '0.58' : '0.88'}, 1.0, smoothstep(0.55, 1.55, camDist)) + specPart + dustTint + warmRim;
      }
    `;
    shader.fragmentShader = shader.fragmentShader.replace(
      outChunk, rimBoost + '\n' + outChunk,
    );
  };
  material.customProgramCacheKey = () => claw
    ? 'scorpion-claw-wear-v14'
    : telson
      ? 'scorpion-telson-venom-v2'
      : leg
        ? 'scorpion-leg-joint-v2'
        : 'scorpion-chitin-satin-v11';
  return material;
}

/**
 * Smooths split vertex normals across coincident positions on curved pincer faces
 * (angle < ~93 deg) while preserving razor-sharp opposing pincer blade tips.
 */
function smoothSplitClawNormals(geo: THREE.BufferGeometry): void {
  const posAttr = geo.getAttribute('position');
  const normAttr = geo.getAttribute('normal');
  if (!posAttr || !normAttr || posAttr.count !== normAttr.count) return;
  const n = posAttr.count;
  const groups = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(posAttr.getX(i) * 1e4)},${Math.round(posAttr.getY(i) * 1e4)},${Math.round(posAttr.getZ(i) * 1e4)}`;
    let list = groups.get(k);
    if (!list) {
      list = [];
      groups.set(k, list);
    }
    list.push(i);
  }
  const origNx = new Float32Array(n);
  const origNy = new Float32Array(n);
  const origNz = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    origNx[i] = normAttr.getX(i);
    origNy[i] = normAttr.getY(i);
    origNz[i] = normAttr.getZ(i);
  }
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    for (const i of list) {
      let sx = 0;
      let sy = 0;
      let sz = 0;
      const ix = origNx[i];
      const iy = origNy[i];
      const iz = origNz[i];
      for (const j of list) {
        const dot = ix * origNx[j] + iy * origNy[j] + iz * origNz[j];
        if (dot >= -0.05) {
          sx += origNx[j];
          sy += origNy[j];
          sz += origNz[j];
        }
      }
      const len = Math.hypot(sx, sy, sz);
      if (len > 1e-6) {
        normAttr.setXYZ(i, sx / len, sy / len, sz / len);
      }
    }
  }
  normAttr.needsUpdate = true;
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

  const [gltfScene, albedo, normal, orm] = await Promise.all([
    loadGltf(gltfLoader, SCORPION_GLB_URL),
    loadTexture(texLoader, SCORPION_MAP_URLS.albedo, THREE.SRGBColorSpace),
    loadTexture(texLoader, SCORPION_MAP_URLS.normal, THREE.NoColorSpace),
    loadTexture(texLoader, SCORPION_MAP_URLS.orm, THREE.NoColorSpace),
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
      if (surfaceKind === 'claw' || surfaceKind === 'telson') {
        smoothSplitClawNormals(geo);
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

  let swappedMeshes = 0;
  const standin = isPartStandIn('scorpion.giant-scorpion');
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.userData.scorpionFx) {
      obj.userData.partId = 'scorpion.giant-scorpion';
      obj.userData.isStandIn = standin;
      obj.userData.standin = standin;
      return;
    }
    const partName = resolveScorpionPartName(obj.name);
    if (!partName) return;
    const heroGeo = geometries.get(partName);
    if (!heroGeo) return;

    obj.geometry = heroGeo;
    const partSurface = scorpionSurfaceForPart(partName);
    obj.material = partSurface === 'claw'
      ? clawMaterial
      : partSurface === 'telson'
        ? telsonMaterial
        : partSurface === 'leg'
          ? legMaterial
          : material;
    obj.castShadow = true;
    obj.receiveShadow = true;
    obj.userData.partId = 'scorpion.giant-scorpion';
    obj.userData.isStandIn = standin;
    obj.userData.standin = standin;
    obj.userData.heroAsset = 'blender_scorpion_r1';
    swappedMeshes += 1;
  });

  const textures = [albedo, normal, orm] as const;

  return {
    geometries,
    material,
    clawMaterial,
    telsonMaterial,
    legMaterial,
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
      for (const tex of textures) {
        tex.dispose();
      }
    },
  };
}
