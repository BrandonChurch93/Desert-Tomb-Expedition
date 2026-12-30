// Browser-side loader for MPFB v2.0.18 CC0 first-person archaeologist hands
// (public/assets/hands/hand_left.glb, hand_right.glb + shared 2048x2048 PBR maps).
// Strictly local assets under /assets/hands/; never runs in Node/Vitest (typeof window === 'undefined').

import * as THREE from 'three';
import { isPartStandIn } from '../parts/register';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { HandGripPose, HandSide } from './models';
import { HANDS_UNDER_BASKET_SHARE, NEAR_LIGHT_KNEE_CEILING, applyNearLightKnee } from './nearLightKnee';
import { fitExplorerSleeve, tuckForearmSkinUnderSleeve } from './sleeve';

export const HANDS_ASSETS_BASE_URL = '/assets/hands';

export type HandMapDetail = 'playable' | 'film';

export const HANDS_ASSET_URLS = {
  left: `${HANDS_ASSETS_BASE_URL}/hand_left.glb`,
  right: `${HANDS_ASSETS_BASE_URL}/hand_right.glb`,
  albedo: `${HANDS_ASSETS_BASE_URL}/hands_albedo.png`,
  normal: `${HANDS_ASSETS_BASE_URL}/hands_normal.png`,
  orm: `${HANDS_ASSETS_BASE_URL}/hands_orm.png`,
} as const;

export const HANDS_PLAYABLE_MAP_URLS = {
  albedo: `${HANDS_ASSETS_BASE_URL}/hands_albedo_playable.webp`,
  normal: `${HANDS_ASSETS_BASE_URL}/hands_normal_playable.webp`,
  orm: `${HANDS_ASSETS_BASE_URL}/hands_orm_playable.webp`,
} as const;

export const HANDS_SLEEVE_MAP_URLS = {
  sleeveAlbedo: `${HANDS_ASSETS_BASE_URL}/sleeve_albedo.webp`,
  sleeveNormal: `${HANDS_ASSETS_BASE_URL}/sleeve_normal.webp`,
  sleeveRoughness: `${HANDS_ASSETS_BASE_URL}/sleeve_roughness.webp`,
  cuffHemAlbedo: `${HANDS_ASSETS_BASE_URL}/cuff_hem_albedo.webp`,
  cuffHemNormal: `${HANDS_ASSETS_BASE_URL}/cuff_hem_normal.webp`,
} as const;

interface MpfbGripSpec {
  // Curl radians for [index, middle, ring, pinky] across proximal (01), middle (02), distal (03)
  f01: readonly [number, number, number, number];
  f02: readonly [number, number, number, number];
  f03: readonly [number, number, number, number];
  // Thumb [01_x, 01_y, 01_z, 02_x, 03_x]
  thumb: readonly [number, number, number, number, number];
}

/** Roll, inward yaw and upward pitch (radians) of the hand for the two upright grips, and the grip's centre (m, left hand). */
export const UPRIGHT_GRIP_ROLL = 1.25;
export const UPRIGHT_GRIP_YAW = 0.22;
export const UPRIGHT_GRIP_PITCH = 0.10;
export const UPRIGHT_GRIP_CENTRE: readonly [number, number, number] = [0.002, -0.028, -0.058];

const MPFB_GRIP_SPECS: Record<HandGripPose, MpfbGripSpec> = {
  relaxed: {
    f01: [0.22, 0.28, 0.34, 0.42],
    f02: [0.24, 0.28, 0.34, 0.40],
    f03: [0.14, 0.16, 0.20, 0.24],
    thumb: [0.14, 0.12, -0.10, 0.18, 0.14],
  },
  torch: {
    // Q3 Trial 5c + headset grip audit: snug rounded wrap around stitched leather grip without thumb-base skin-fold twist
    f01: [0.96, 1.00, 0.96, 0.88],
    f02: [1.00, 1.04, 0.98, 0.88],
    f03: [0.54, 0.56, 0.52, 0.44],
    thumb: [0.14, 0.24, 0.52, 0.58, 0.50],
  },
  prybar: {
    // Q3 Trial 2 + headset grip audit: tight power grip seated on cord shaft so fingertips tuck snugly without thumb-base twist
    f01: [1.24, 1.30, 1.26, 1.18],
    f02: [1.34, 1.38, 1.34, 1.26],
    f03: [0.84, 0.88, 0.86, 0.78],
    thumb: [0.06, 0.30, 0.56, 0.62, 0.54],
  },
  disc: {
    f01: [0.46, 0.52, 0.56, 0.62],
    f02: [0.52, 0.56, 0.60, 0.64],
    f03: [0.30, 0.34, 0.36, 0.40],
    thumb: [0.26, 0.20, -0.14, 0.30, 0.24],
  },
  key: {
    f01: [0.78, 0.98, 1.10, 1.18],
    f02: [0.84, 0.96, 1.04, 1.10],
    f03: [0.46, 0.54, 0.58, 0.62],
    thumb: [0.34, 0.26, -0.18, 0.38, 0.30],
  },
  mask: {
    f01: [0.54, 0.60, 0.64, 0.70],
    f02: [0.58, 0.62, 0.66, 0.70],
    f03: [0.34, 0.38, 0.40, 0.44],
    thumb: [0.30, 0.22, -0.16, 0.34, 0.28],
  },
  brush: {
    f01: [0.88, 0.98, 1.06, 1.14],
    f02: [0.90, 0.96, 1.02, 1.08],
    f03: [0.48, 0.54, 0.58, 0.62],
    thumb: [0.34, 0.26, -0.20, 0.40, 0.32],
  },
};

const FINGER_NAMES = ['index', 'middle', 'ring', 'pinky'] as const;

export interface LoadedMpfbHand {
  readonly side: HandSide;
  readonly group: THREE.Group;
  readonly bones: ReadonlyMap<string, THREE.Bone>;
  readonly applyPose: (pose: HandGripPose) => void;
  readonly setDetail: (detail: HandMapDetail) => Promise<void>;
  readonly dispose: () => void;
}

interface SharedHandsPbrBundle {
  material: THREE.MeshStandardMaterial;
  canvasCuffMaterial: THREE.MeshStandardMaterial;
  leatherCuffMaterial: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
}

const sharedMaterialPromises: Partial<Record<HandMapDetail, Promise<SharedHandsPbrBundle>>> = {};

function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
  anisotropy = 1,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.flipY = false;
        tex.colorSpace = colorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        if (anisotropy > 1) tex.anisotropy = anisotropy;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

function getSharedHandsMaterial(detail: HandMapDetail = 'film'): Promise<SharedHandsPbrBundle> {
  if (!sharedMaterialPromises[detail]) {
    const texLoader = new THREE.TextureLoader();
    const mapUrls = detail === 'playable' ? HANDS_PLAYABLE_MAP_URLS : HANDS_ASSET_URLS;
    sharedMaterialPromises[detail] = Promise.all([
      loadTexture(texLoader, mapUrls.albedo, THREE.SRGBColorSpace, 8),
      loadTexture(texLoader, mapUrls.normal, THREE.NoColorSpace, 4),
      loadTexture(texLoader, mapUrls.orm, THREE.NoColorSpace, 4),
      loadTexture(texLoader, HANDS_SLEEVE_MAP_URLS.sleeveAlbedo, THREE.SRGBColorSpace, 8),
      loadTexture(texLoader, HANDS_SLEEVE_MAP_URLS.sleeveNormal, THREE.NoColorSpace, 4),
      loadTexture(texLoader, HANDS_SLEEVE_MAP_URLS.sleeveRoughness, THREE.NoColorSpace, 4),
      loadTexture(texLoader, HANDS_SLEEVE_MAP_URLS.cuffHemAlbedo, THREE.SRGBColorSpace, 4),
      loadTexture(texLoader, HANDS_SLEEVE_MAP_URLS.cuffHemNormal, THREE.NoColorSpace, 2),
    ]).then(([albedo, normal, orm, sleeveAlbedo, sleeveNormal, sleeveRoughness, cuffHemAlbedo, cuffHemNormal]) => {
      // Order 395: Use MeshStandardMaterial instead of MeshPhysicalMaterial so first-person stereo
      // hands skip physical-BRDF/sheen branches while keeping identical look via our custom warm
      // Fresnel skin-wrap in onBeforeCompile.
      const material = new THREE.MeshStandardMaterial({
        name: 'explorer_hands_mpfb_pbr',
        // Merge 172 + Order 193 polish: hands_albedo_playable.webp contains dark blotchy streaks across the hand
        // dorsum and heavy baked ORM AO (p50 R=98/255). Keep albedo tint clean, soften normalScale & aoMapIntensity,
        // and equalize crushed dark albedo valleys toward even warm sun-tanned explorer skin in onBeforeCompile.
        color: new THREE.Color('#fff6ee'),
        map: albedo,
        normalMap: normal,
        normalScale: new THREE.Vector2(0.70, 0.70),
        aoMap: orm,
        aoMapIntensity: 0.24,
        roughnessMap: orm,
        roughness: 1.0,
        metalnessMap: orm,
        metalness: 1.0,
        envMapIntensity: 0.85,
        vertexColors: true,
      });
      // held beside the flame: keep ruled HANDS_UNDER_BASKET_SHARE (0.46) & knee (0.58); moderate chromaKeep (0.64) preserves natural skin tone under #ff9838
      applyNearLightKnee(material, 0.58, HANDS_UNDER_BASKET_SHARE, 'hand', 0.64);
      const prevHandCompile = material.onBeforeCompile;
      material.onBeforeCompile = (shader, renderer) => {
        prevHandCompile(shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n' +
            'vec3 _hsBase=vec3(.28,.145,.082);\n' +
            'float _hsLum=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));\n' +
            'float _hsLift=(1.0 - smoothstep(.02, .18,_hsLum));\n' +
            'diffuseColor.rgb=mix(diffuseColor.rgb,_hsBase,.42+.46*_hsLift);',
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n' +
            'vec3 _hsV=normalize(vViewPosition),_hsN=normalize(vNormal);\n' +
            'float _hsF=1.-clamp(abs(dot(_hsV,_hsN)),0.,1.),_hsU=clamp(_hsN.y*.5+.5,0.,1.),_hsS=pow(_hsF,1.55)*(.45+.55*_hsU);\n' +
            'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.24,.92,.71)*(.16+.14*_hsU+.21*_hsS);\n' +
            'float _hsW=clamp(dot(_hsN,normalize(vec3(-.18,.78,.60)))*.55+.45,0.,1.),_hsR=(pow(_hsF,1.85)*.80+_hsS*.28)*_hsW;\n' +
            'totalEmissiveRadiance+=(diffuseColor.rgb*vec3(1.40,.75,.35)*.42+vec3(.14,.056,.017))*_hsR*uTorchBurning;',
        );
      };
      material.customProgramCacheKey = () => 'near_light_knee_v9+hands_skin_wrap_v4';

      const applyCuffEdgeWrap = (mat: THREE.MeshStandardMaterial): void => {
        const prev = mat.onBeforeCompile;
        mat.onBeforeCompile = (shader, renderer) => {
          prev(shader, renderer);
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\n' +
              'vec3 _hcV=normalize(vViewPosition),_hcN=normalize(vNormal);\n' +
              'float _hcR=pow(1.-clamp(abs(dot(_hcV,_hcN)),0.,1.),1.8),_hcU=clamp(_hcN.y*.5+.5,0.,1.);\n' +
              'float _hcL=clamp(dot(_hcN,normalize(vec3(-.22,.74,.64)))*.55+.45,0.,1.);\n' +
              'float _hcSt=smoothstep(.42,.88,diffuseColor.r*1.35-diffuseColor.b*.35);\n' +
              'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.20,.95,.70)*(_hcR*(.13+.10*_hcU+.30*_hcL*uTorchBurning)+_hcSt*.07*_hcL*uTorchBurning);',
          );
        };
        mat.customProgramCacheKey = () => 'near_light_knee_v9+hands_cuff_wrap_v2';
      };

      // Tailored woven khaki-linen expedition shirt sleeve with crisp sculpted folds & rolled cuff (loaded WebP image maps)
      for (const t of [sleeveAlbedo, sleeveNormal, sleeveRoughness]) {
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(4, 2);
        t.generateMipmaps = true;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.magFilter = THREE.LinearFilter;
        t.needsUpdate = true;
      }
      // Order 395: Matte woven khaki linen (roughness 0.93, metalness 0.0) uses MeshStandardMaterial
      // instead of MeshPhysicalMaterial, matching leatherCuffMaterial below with identical look.
      const canvasCuffMaterial = new THREE.MeshStandardMaterial({
        name: 'explorer_cuff_canvas_pbr',
        // Q3 Trial 49: sun-baked warm desert-khaki expedition linen (replaces dark muddy olive-brown in daylight)
        color: new THREE.Color('#b2a284'),
        map: sleeveAlbedo,
        normalMap: sleeveNormal,
        normalScale: new THREE.Vector2(1.35, 1.35),
        roughnessMap: sleeveRoughness,
        roughness: 0.93,
        metalness: 0.0,
        envMapIntensity: 0.14,
        vertexColors: true,
      });
      applyNearLightKnee(canvasCuffMaterial, 0.34, 0.36, 'hand', 0.78);
      applyCuffEdgeWrap(canvasCuffMaterial);

      // Stitched wrist cuff hem band (loaded WebP rolled-hem & double-stitch canvas image maps, seamless with sleeve)
      // Use MeshStandardMaterial + 128x128 albedo/normal (scalar roughness) to avoid extra physical-shader cost on SwiftShader
      for (const t of [cuffHemAlbedo, cuffHemNormal]) {
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.ClampToEdgeWrapping;
        t.repeat.set(1, 1);
        t.generateMipmaps = true;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.magFilter = THREE.LinearFilter;
        t.needsUpdate = true;
      }
      const leatherCuffMaterial = new THREE.MeshStandardMaterial({
        name: 'explorer_cuff_leather_pbr',
        color: new THREE.Color('#b09e7e'),
        map: cuffHemAlbedo,
        normalMap: cuffHemNormal,
        normalScale: new THREE.Vector2(1.60, 1.60),
        roughness: 0.90,
        metalness: 0.0,
        envMapIntensity: 0.34,
        vertexColors: true,
      });
      applyNearLightKnee(leatherCuffMaterial, 0.34, 0.36, 'hand', 0.78);
      applyCuffEdgeWrap(leatherCuffMaterial);

      return {
        material,
        canvasCuffMaterial,
        leatherCuffMaterial,
        textures: [albedo, normal, orm, sleeveAlbedo, sleeveNormal, sleeveRoughness, cuffHemAlbedo, cuffHemNormal],
      };
    }).catch((err) => {
      delete sharedMaterialPromises[detail];
      throw err;
    });
  }
  return sharedMaterialPromises[detail]!;
}

function smoothSkinNormals(geometry: THREE.BufferGeometry, passes = 2, blend = 0.45): void {
  const nAttr = geometry.getAttribute('normal');
  const idx = geometry.getIndex();
  if (!nAttr || !idx) return;
  const vCount = nAttr.count;
  const arr = idx.array;
  const adj: number[][] = Array.from({ length: vCount }, () => []);
  for (let i = 0; i < arr.length; i += 3) {
    const a = arr[i], b = arr[i + 1], c = arr[i + 2];
    adj[a].push(b, c);
    adj[b].push(a, c);
    adj[c].push(a, b);
  }
  const cur = new Float32Array(vCount * 3);
  const nxt = new Float32Array(vCount * 3);
  for (let i = 0; i < vCount; i++) {
    cur[i * 3] = nAttr.getX(i);
    cur[i * 3 + 1] = nAttr.getY(i);
    cur[i * 3 + 2] = nAttr.getZ(i);
  }
  for (let p = 0; p < passes; p++) {
    for (let i = 0; i < vCount; i++) {
      const nb = adj[i];
      if (nb.length === 0) {
        nxt[i * 3] = cur[i * 3];
        nxt[i * 3 + 1] = cur[i * 3 + 1];
        nxt[i * 3 + 2] = cur[i * 3 + 2];
        continue;
      }
      let sx = 0, sy = 0, sz = 0;
      for (let j = 0; j < nb.length; j++) {
        const k = nb[j] * 3;
        sx += cur[k];
        sy += cur[k + 1];
        sz += cur[k + 2];
      }
      const inv = 1 / nb.length;
      let nx = cur[i * 3] * (1 - blend) + sx * inv * blend;
      let ny = cur[i * 3 + 1] * (1 - blend) + sy * inv * blend;
      let nz = cur[i * 3 + 2] * (1 - blend) + sz * inv * blend;
      const len = Math.hypot(nx, ny, nz) || 1;
      nxt[i * 3] = nx / len;
      nxt[i * 3 + 1] = ny / len;
      nxt[i * 3 + 2] = nz / len;
    }
    cur.set(nxt);
  }
  for (let i = 0; i < vCount; i++) {
    nAttr.setXYZ(i, cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2]);
  }
  nAttr.needsUpdate = true;
}

function shapeLeftThumbSilhouette(geometry: THREE.BufferGeometry): void {
  const pos = geometry.getAttribute('position');
  const nrm = geometry.getAttribute('normal');
  const skinIdx = geometry.getAttribute('skinIndex');
  const skinWt = geometry.getAttribute('skinWeight');
  if (!pos || !nrm || !skinIdx || !skinWt) return;

  const smoothstep01 = (t: number): number => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  };

  // Track per-vertex fairing weight for rounding out the angular thumb-base & inner palm crease bend
  const fairMask = new Float32Array(pos.count);

  // hand_left.glb joint indices: 1=hand_l, 2=thumb_01_l, 3=thumb_02_l, 4=thumb_03_l
  for (let i = 0; i < pos.count; i++) {
    let wHand = 0, wT1 = 0, wT2 = 0, wT3 = 0;
    for (let k = 0; k < 4; k++) {
      const ji = Math.round(
        k === 0 ? skinIdx.getX(i) : k === 1 ? skinIdx.getY(i) : k === 2 ? skinIdx.getZ(i) : skinIdx.getW(i),
      );
      const w =
        k === 0 ? skinWt.getX(i) : k === 1 ? skinWt.getY(i) : k === 2 ? skinWt.getZ(i) : skinWt.getW(i);
      if (ji === 1) wHand += w;
      else if (ji === 2) wT1 += w;
      else if (ji === 3) wT2 += w;
      else if (ji === 4) wT3 += w;
    }
    const wThumb = wT1 + wT2 + wT3;
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = nrm.getX(i);
    const ny = nrm.getY(i);
    const nz = nrm.getZ(i);

    // Include adjacent hand_l vertices on the medial/thenar base (x > 0.004) and palmar cup/hypothenar heel
    const inThenarRegion = wHand > 0.12 && x > 0.004 && z > -0.062 && z < 0.016;
    const inPalmCup = wHand > 0.15 && x > -0.038 && x < 0.026 && z > -0.074 && z < 0.010 && ny < -0.08;
    if (wThumb < 0.02 && !inThenarRegion && !inPalmCup) continue;

    // 1) Smooth fleshy thenar muscle pad fullness at thumb base (palm-side + medial base across hand_l & thumb_01_l)
    const xMask = smoothstep01((x - 0.004) / 0.034);
    const zMask = smoothstep01((z + 0.062) / 0.034) * smoothstep01((0.016 - z) / 0.026);
    const baseZone = Math.min(1, wT1 * 1.05 + wHand * xMask * zMask);
    const palmAndSide = smoothstep01((0.48 - ny) / 0.96);
    const thenarPad = 0.0056 * baseZone * (0.45 + 0.55 * palmAndSide);

    // Q3 Trial 82: fleshy central/hypothenar palm-cup fullness pressing snugly against the torch leather grip
    // so no 1-pixel background daylight slit leaks through the hollow of the left palm
    const palmX = smoothstep01((x + 0.038) / 0.022) * smoothstep01((0.026 - x) / 0.022);
    const palmZ = smoothstep01((z + 0.074) / 0.026) * smoothstep01((0.010 - z) / 0.022);
    const palmFace = smoothstep01((-ny - 0.08) / 0.52);
    const palmCupSeal = 0.0048 * wHand * palmX * palmZ * palmFace;

    // 2) Gentle, soft-flesh articulation at thumb MCP (T1<->T2) and IP (T2<->T3) without angular elbows or hard V-pinches
    const thenarSeam = Math.min(1, 4 * wHand * wT1);
    const mcpSeam = Math.min(1, 4 * wT1 * wT2);
    const ipSeam = Math.min(1, 4 * wT2 * wT3);
    const dorsalRadial = Math.max(0, nx * 0.68 + ny * 0.73);
    const palmarCrease = Math.max(0, -ny * 0.80 - nx * 0.25);
    const knuckleBump = (0.0017 * mcpSeam + 0.0016 * ipSeam) * dorsalRadial;
    const creasePinch = -(0.0007 * mcpSeam + 0.0006 * ipSeam) * palmarCrease;
    const midShaftTaper = -0.0010 * Math.max(0, wT2 - 0.55) * (1 - mcpSeam) * (1 - ipSeam);

    // 3) Fleshy distal thumb pad pressing onto the torch shaft (underside/tip of thumb_03_l)
    const distalPad = 0.0034 * Math.max(0, wT3 - 0.40) * Math.max(0, -ny * 0.75 + 0.25);

    const disp = thenarPad + palmCupSeal + knuckleBump + creasePinch + midShaftTaper + distalPad;
    if (Math.abs(disp) > 1e-6) {
      pos.setXYZ(i, x + nx * disp, y + ny * disp, z + nz * disp);
    }

    // Q3 Trial 30: weight position fairing around the outer thumb base & inner palm crease bend,
    // fading to 0 at the wrist cuff and distal fingertip so grip contact and wrist seam stay locked.
    const wristSafe = smoothstep01((0.014 - z) / 0.022);
    const tipSafe = 1.0 - smoothstep01((wT3 - 0.35) / 0.45);
    const seamFocus = Math.min(1, thenarSeam * 1.15 + mcpSeam * 0.95 + baseZone * 0.65);
    fairMask[i] = seamFocus * wristSafe * tipSafe;
  }

  // 3-pass masked Laplacian position fairing over the thumb base & inner palm crease to remove angular bends
  const idx = geometry.getIndex();
  if (idx) {
    const vCount = pos.count;
    const arr = idx.array;
    const adj: number[][] = Array.from({ length: vCount }, () => []);
    for (let i = 0; i < arr.length; i += 3) {
      const a = arr[i], b = arr[i + 1], c = arr[i + 2];
      adj[a].push(b, c);
      adj[b].push(a, c);
      adj[c].push(a, b);
    }
    const cur = new Float32Array(vCount * 3);
    const nxt = new Float32Array(vCount * 3);
    for (let i = 0; i < vCount; i++) {
      cur[i * 3] = pos.getX(i);
      cur[i * 3 + 1] = pos.getY(i);
      cur[i * 3 + 2] = pos.getZ(i);
    }
    const passes = 3;
    const strength = 0.42;
    for (let p = 0; p < passes; p++) {
      for (let i = 0; i < vCount; i++) {
        const w = fairMask[i] * strength;
        const nb = adj[i];
        if (w <= 1e-4 || nb.length === 0) {
          nxt[i * 3] = cur[i * 3];
          nxt[i * 3 + 1] = cur[i * 3 + 1];
          nxt[i * 3 + 2] = cur[i * 3 + 2];
          continue;
        }
        let sx = 0, sy = 0, sz = 0;
        for (let j = 0; j < nb.length; j++) {
          const k = nb[j] * 3;
          sx += cur[k];
          sy += cur[k + 1];
          sz += cur[k + 2];
        }
        const inv = 1 / nb.length;
        nxt[i * 3] = cur[i * 3] * (1 - w) + sx * inv * w;
        nxt[i * 3 + 1] = cur[i * 3 + 1] * (1 - w) + sy * inv * w;
        nxt[i * 3 + 2] = cur[i * 3 + 2] * (1 - w) + sz * inv * w;
      }
      cur.set(nxt);
    }
    for (let i = 0; i < vCount; i++) {
      if (fairMask[i] > 1e-4) {
        pos.setXYZ(i, cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2]);
      }
    }
  }

  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

function shapeLeftHandFingers(geometry: THREE.BufferGeometry): void {
  const pos = geometry.getAttribute('position');
  const nrm = geometry.getAttribute('normal');
  const skinIdx = geometry.getAttribute('skinIndex');
  const skinWt = geometry.getAttribute('skinWeight');
  if (!pos || !nrm || !skinIdx || !skinWt) return;

  const smooth01 = (v: number): number => {
    const c = Math.max(0, Math.min(1, v));
    return c * c * (3 - 2 * c);
  };

  // hand_left.glb joint indices (X-mirror of right hand: index at +X, pinky at -X):
  // 1=hand_l, 5..7=index, 8..10=middle, 11..13=ring, 14..16=pinky
  for (let i = 0; i < pos.count; i++) {
    let wHand = 0;
    let wIdx = 0, wMid = 0, wRng = 0, wPnk = 0;
    let wF1 = 0, wF2 = 0, wF3 = 0;
    for (let k = 0; k < 4; k++) {
      const ji = Math.round(
        k === 0 ? skinIdx.getX(i) : k === 1 ? skinIdx.getY(i) : k === 2 ? skinIdx.getZ(i) : skinIdx.getW(i),
      );
      const w =
        k === 0 ? skinWt.getX(i) : k === 1 ? skinWt.getY(i) : k === 2 ? skinWt.getZ(i) : skinWt.getW(i);
      if (ji === 1) wHand += w;
      else if (ji >= 5 && ji <= 7) {
        wIdx += w;
        if (ji === 5) wF1 += w;
        else if (ji === 6) wF2 += w;
        else wF3 += w;
      } else if (ji >= 8 && ji <= 10) {
        wMid += w;
        if (ji === 8) wF1 += w;
        else if (ji === 9) wF2 += w;
        else wF3 += w;
      } else if (ji >= 11 && ji <= 13) {
        wRng += w;
        if (ji === 11) wF1 += w;
        else if (ji === 12) wF2 += w;
        else wF3 += w;
      } else if (ji >= 14 && ji <= 16) {
        wPnk += w;
        if (ji === 14) wF1 += w;
        else if (ji === 15) wF2 += w;
        else wF3 += w;
      }
    }

    const wFour = wIdx + wMid + wRng + wPnk;
    if (wFour < 0.02) continue;

    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = nrm.getX(i);
    const ny = nrm.getY(i);
    const nz = nrm.getZ(i);

    // 1) Carve geometric side-wall separation between adjacent fingers (-X of index, both sides of middle/ring, +X of pinky)
    const facingNeighbor = Math.min(
      1,
      wIdx * smooth01((-nx - 0.14) / 0.52) +
        (wMid + wRng) * smooth01((Math.abs(nx) - 0.14) / 0.52) +
        wPnk * smooth01((nx - 0.14) / 0.52),
    );
    const interWeb = Math.min(1, 4.0 * (wIdx * wMid + wMid * wRng + wRng * wPnk));
    const sideGroove = -0.00145 * facingNeighbor - 0.00155 * interWeb;

    // 2) Sculpt distinct dorsal knuckle domes along MCP (hand<->f01) and PIP (f01<->f02) knuckle lines
    const dorsalCrown = smooth01((ny - 0.10) / 0.55) * (1.0 - smooth01((Math.abs(nx) - 0.42) / 0.42));
    const mcpJoint = Math.min(1, 4.0 * wHand * wF1);
    const pipJoint = Math.min(1, 4.0 * wF1 * wF2);
    const dipJoint = Math.min(1, 4.0 * wF2 * wF3);
    const knuckleRidge = (0.0015 * mcpJoint + 0.0018 * pipJoint + 0.0009 * dipJoint) * dorsalCrown;

    const disp = sideGroove + knuckleRidge;
    if (Math.abs(disp) > 1e-6) {
      pos.setXYZ(i, x + nx * disp, y + ny * disp, z + nz * disp);
    }
  }

  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

function shapeRightHandFingers(geometry: THREE.BufferGeometry): void {
  const pos = geometry.getAttribute('position');
  const nrm = geometry.getAttribute('normal');
  const skinIdx = geometry.getAttribute('skinIndex');
  const skinWt = geometry.getAttribute('skinWeight');
  if (!pos || !nrm || !skinIdx || !skinWt) return;

  const smooth01 = (v: number): number => {
    const c = Math.max(0, Math.min(1, v));
    return c * c * (3 - 2 * c);
  };

  // hand_right.glb joint indices:
  // 1=hand_r, 2..4=thumb, 5..7=index, 8..10=middle, 11..13=ring, 14..16=pinky
  for (let i = 0; i < pos.count; i++) {
    let wHand = 0, wT1 = 0, wT2 = 0, wT3 = 0;
    let wIdx = 0, wMid = 0, wRng = 0, wPnk = 0;
    let wF1 = 0, wF2 = 0, wF3 = 0;
    for (let k = 0; k < 4; k++) {
      const ji = Math.round(
        k === 0 ? skinIdx.getX(i) : k === 1 ? skinIdx.getY(i) : k === 2 ? skinIdx.getZ(i) : skinIdx.getW(i),
      );
      const w =
        k === 0 ? skinWt.getX(i) : k === 1 ? skinWt.getY(i) : k === 2 ? skinWt.getZ(i) : skinWt.getW(i);
      if (ji === 1) wHand += w;
      else if (ji === 2) wT1 += w;
      else if (ji === 3) wT2 += w;
      else if (ji === 4) wT3 += w;
      else if (ji >= 5 && ji <= 7) {
        wIdx += w;
        if (ji === 5) wF1 += w;
        else if (ji === 6) wF2 += w;
        else wF3 += w;
      } else if (ji >= 8 && ji <= 10) {
        wMid += w;
        if (ji === 8) wF1 += w;
        else if (ji === 9) wF2 += w;
        else wF3 += w;
      } else if (ji >= 11 && ji <= 13) {
        wRng += w;
        if (ji === 11) wF1 += w;
        else if (ji === 12) wF2 += w;
        else wF3 += w;
      } else if (ji >= 14 && ji <= 16) {
        wPnk += w;
        if (ji === 14) wF1 += w;
        else if (ji === 15) wF2 += w;
        else wF3 += w;
      }
    }

    const wFour = wIdx + wMid + wRng + wPnk;
    const wThumb = wT1 + wT2 + wT3;
    if (wFour < 0.02 && wThumb < 0.02) continue;

    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = nrm.getX(i);
    const ny = nrm.getY(i);
    const nz = nrm.getZ(i);

    // 1) Carve geometric side-wall separation between adjacent fingers (+X of index, both sides of middle/ring, -X of pinky)
    const facingNeighbor = Math.min(
      1,
      wIdx * smooth01((nx - 0.14) / 0.52) +
        (wMid + wRng) * smooth01((Math.abs(nx) - 0.14) / 0.52) +
        wPnk * smooth01((-nx - 0.14) / 0.52),
    );
    const interWeb = Math.min(1, 4.0 * (wIdx * wMid + wMid * wRng + wRng * wPnk));
    const sideGroove = -0.00145 * facingNeighbor - 0.00155 * interWeb;

    // 2) Sculpt distinct dorsal knuckle domes along MCP (hand<->f01) and PIP (f01<->f02) knuckle lines
    const dorsalCrown = smooth01((ny - 0.10) / 0.55) * (1.0 - smooth01((Math.abs(nx) - 0.42) / 0.42));
    const mcpJoint = Math.min(1, 4.0 * wHand * wF1);
    const pipJoint = Math.min(1, 4.0 * wF1 * wF2);
    const dipJoint = Math.min(1, 4.0 * wF2 * wF3);
    const knuckleRidge = (0.0015 * mcpJoint + 0.0018 * pipJoint + 0.0009 * dipJoint) * dorsalCrown;

    // 3) Distinct thumb-to-palm/index web separation & subtle thumb IP knuckle articulation
    const thumbWeb = Math.min(1, 4.0 * (wT1 + wT2) * (wHand + wIdx)) * smooth01((-0.015 - z) / 0.030);
    const thumbIp = Math.min(1, 4.0 * wT2 * wT3) * smooth01((ny * 0.65 - nx * 0.65 - 0.05) / 0.65);
    const thumbSculpt = -0.0012 * thumbWeb + 0.0011 * thumbIp;

    const disp = sideGroove + knuckleRidge + thumbSculpt;
    if (Math.abs(disp) > 1e-6) {
      pos.setXYZ(i, x + nx * disp, y + ny * disp, z + nz * disp);
    }
  }

  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

function shapeWristCuffHem(geometry: THREE.BufferGeometry): void {
  const pos = geometry.getAttribute('position');
  if (!pos) return;
  // Compute cuff centerline in XY so radial hem-thickness bulge expands evenly around the wrist
  let cx = 0, cy = 0;
  for (let i = 0; i < pos.count; i++) {
    cx += pos.getX(i);
    cy += pos.getY(i);
  }
  cx /= pos.count;
  cy /= pos.count;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) - cx;
    const y = pos.getY(i) - cy;
    const z = pos.getZ(i);
    const r = Math.hypot(x, y);
    if (r < 1e-4) continue;
    // Physical folded-hem thickness lip peaking at z = 0.028..0.040 m (+2.4 mm), tucking back cleanly at the stitch groove
    const tIn = Math.max(0, Math.min(1, (z - 0.020) / 0.009));
    const tOut = 1 - Math.max(0, Math.min(1, (z - 0.036) / 0.016));
    const sIn = tIn * tIn * (3 - 2 * tIn);
    const sOut = tOut * tOut * (3 - 2 * tOut);
    const bulge = 0.0024 * sIn * sOut;
    // Subtle tuck-in at the very front inner edge (z = 0.020..0.024 m) so the hem reads as thick folded cloth
    const tuck = 0.0014 * (1 - Math.max(0, Math.min(1, (z - 0.020) / 0.005)));
    const nr = r + bulge - tuck;
    const scale = nr / r;
    pos.setXY(i, cx + x * scale, cy + y * scale);
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

function applyWristCuffOcclusion(
  geometry: THREE.BufferGeometry,
  kind: 'skin' | 'cuff_opening' | 'cuff_sleeve',
  side?: HandSide,
): void {
  const pos = geometry.getAttribute('position');
  if (!pos) return;
  const nrm = geometry.getAttribute('normal');
  const vCount = pos.count;
  const colors = new Float32Array(vCount * 3);
  // Flame-side rim direction for left (torch) hand: upper-front toward the torch head (+Y, -Z, slight +X medial)
  const fx = 0.18, fy = 0.78, fz = -0.60;
  const fLen = Math.hypot(fx, fy, fz);
  const fdx = fx / fLen, fdy = fy / fLen, fdz = fz / fLen;
  // Q3 Trial 88: precompute radial center and Z-ring mean radius for cloth cuffs/sleeves
  // so sculpted cloth fold valleys get warm ambient occlusion and raised fold ridges get subtle desert-dust wear.
  let sleeveCx = 0;
  let sleeveCy = 0;
  let sleeveZMin = 0;
  let sleeveZSpan = 1;
  let ringMeanR: Float32Array | null = null;
  const RING_BINS = 28;
  if (kind === 'cuff_sleeve' || kind === 'cuff_opening') {
    let zMin = Infinity;
    let zMax = -Infinity;
    for (let i = 0; i < vCount; i++) {
      sleeveCx += pos.getX(i);
      sleeveCy += pos.getY(i);
      const zi = pos.getZ(i);
      if (zi < zMin) zMin = zi;
      if (zi > zMax) zMax = zi;
    }
    if (vCount > 0) {
      sleeveCx /= vCount;
      sleeveCy /= vCount;
    }
    sleeveZMin = zMin;
    sleeveZSpan = Math.max(1e-4, zMax - zMin);
    const sumR = new Float32Array(RING_BINS);
    const cntR = new Float32Array(RING_BINS);
    for (let i = 0; i < vCount; i++) {
      const bin = Math.min(RING_BINS - 1, Math.max(0, Math.floor(((pos.getZ(i) - sleeveZMin) / sleeveZSpan) * RING_BINS)));
      sumR[bin] += Math.hypot(pos.getX(i) - sleeveCx, pos.getY(i) - sleeveCy);
      cntR[bin] += 1;
    }
    ringMeanR = new Float32Array(RING_BINS);
    for (let b = 0; b < RING_BINS; b++) {
      ringMeanR[b] = cntR[b] > 0 ? sumR[b] / cntR[b] : 0;
    }
  }
  for (let i = 0; i < vCount; i++) {
    const z = pos.getZ(i);
    let r = 1.0, g = 1.0, b = 1.0;
    if (kind === 'skin') {
      // Q3 Trial 37 (Gap 2) + Trial 78 (Re-Judge 164 Gap #3): crisp grounded cast crease shadow inside the open cuff opening against the wrist skin
      const t = Math.max(0, Math.min(1, (z + 0.014) / 0.038));
      const s = t * t * (3 - 2 * t);
      const tLip = Math.max(0, Math.min(1, z / 0.020));
      const sLip = tLip * tLip * (3 - 2 * tLip);
      const tPocket = Math.max(0, Math.min(1, (z - 0.008) / 0.014));
      const sPocket = tPocket * tPocket * (3 - 2 * tPocket);
      const cuffShadow = Math.min(1, s * 0.56 + sLip * 0.42 + sPocket * 0.34);
      r = 1.0 - 0.88 * cuffShadow;
      g = 1.0 - 0.92 * cuffShadow;
      b = 1.0 - 0.94 * cuffShadow;
      // Q3 Trial 23 + 25: warm flame-side rim + left-thumb joint crease shading & sunlit subsurface edge scatter
      if (side === 'left' && nrm) {
        const nd = Math.max(0, nrm.getX(i) * fdx + nrm.getY(i) * fdy + nrm.getZ(i) * fdz);
        const nt = Math.max(0, Math.min(1, (nd - 0.16) / 0.64));
        const ns = nt * nt * (3 - 2 * nt);
        const dt = Math.max(0, Math.min(1, (0.020 - z) / 0.095));
        const ds = dt * dt * (3 - 2 * dt);
        const rim = ns * ds * (1.0 - cuffShadow * 0.96);
        r *= 1.0 + 0.72 * rim;
        g *= 1.0 + 0.24 * rim;
        b *= 1.0 - 0.44 * rim;

        const skinIdx = geometry.getAttribute('skinIndex');
        const skinWt = geometry.getAttribute('skinWeight');
        if (skinIdx && skinWt) {
          let wHand = 0, wT1 = 0, wT2 = 0, wT3 = 0;
          let wIdx = 0, wMid = 0, wRng = 0, wPnk = 0;
          let wF1 = 0, wF2 = 0, wF3 = 0;
          for (let k = 0; k < 4; k++) {
            const ji = Math.round(
              k === 0 ? skinIdx.getX(i) : k === 1 ? skinIdx.getY(i) : k === 2 ? skinIdx.getZ(i) : skinIdx.getW(i),
            );
            const w =
              k === 0 ? skinWt.getX(i) : k === 1 ? skinWt.getY(i) : k === 2 ? skinWt.getZ(i) : skinWt.getW(i);
            if (ji === 1) wHand += w;
            else if (ji === 2) wT1 += w;
            else if (ji === 3) wT2 += w;
            else if (ji === 4) wT3 += w;
            else if (ji >= 5 && ji <= 7) {
              wIdx += w;
              if (ji === 5) wF1 += w;
              else if (ji === 6) wF2 += w;
              else wF3 += w;
            } else if (ji >= 8 && ji <= 10) {
              wMid += w;
              if (ji === 8) wF1 += w;
              else if (ji === 9) wF2 += w;
              else wF3 += w;
            } else if (ji >= 11 && ji <= 13) {
              wRng += w;
              if (ji === 11) wF1 += w;
              else if (ji === 12) wF2 += w;
              else wF3 += w;
            } else if (ji >= 14 && ji <= 16) {
              wPnk += w;
              if (ji === 14) wF1 += w;
              else if (ji === 15) wF2 += w;
              else wF3 += w;
            }
          }
          const wThumb = wT1 + wT2 + wT3;
          const wFour = wIdx + wMid + wRng + wPnk;
          const x = pos.getX(i);
          const y = pos.getY(i);
          const nx = nrm.getX(i);
          const ny = nrm.getY(i);
          const smooth01 = (v: number): number => {
            const c = Math.max(0, Math.min(1, v));
            return c * c * (3 - 2 * c);
          };
          if (wThumb > 0.03 || (wHand > 0.15 && x > 0.004 && z > -0.055 && z < 0.015)) {
            // Q3 Trial 30: soft palmar-weighted flesh creases at thenar base & inner palm fold
            // (avoid painting a harsh dark band across the outer dorsal thumb-base silhouette)
            const pt = Math.max(0, Math.min(1, (-ny * 0.85 - nx * 0.20 + 0.15) / 0.90));
            const palmarFace = pt * pt * (3 - 2 * pt);
            const thenarCrease = Math.min(1, 4 * wHand * wT1) * (0.18 + 0.82 * palmarFace);
            const mcpCrease = Math.min(1, 4 * wT1 * wT2) * (0.28 + 0.72 * palmarFace);
            const ipCrease = Math.min(1, 4 * wT2 * wT3) * (0.35 + 0.65 * palmarFace);
            // Soft palm-side thenar groove separating the fleshy thumb base pad from the lower palm/wrist
            const palmGroove =
              wHand *
              Math.max(0, 1 - Math.abs(x - 0.018) / 0.018) *
              Math.max(0, 1 - Math.abs(z + 0.018) / 0.028) *
              Math.max(0, Math.min(1, (0.008 - y) / 0.024)) *
              (0.25 + 0.75 * palmarFace);
            const crease = Math.min(1, thenarCrease * 0.68 + mcpCrease * 0.78 + ipCrease * 0.82 + palmGroove * 0.62);
            r *= 1.0 - 0.24 * crease;
            g *= 1.0 - 0.34 * crease;
            b *= 1.0 - 0.42 * crease;

            // Warmer sunlit subsurface edge scatter along the thin outer thumb silhouette & thumb-index web
            const webMask = Math.min(1, 3.2 * wHand * (wT1 + wT2)) * Math.max(0, Math.min(1, (-0.018 - z) / 0.025));
            const outerSilhouette = Math.max(0, Math.min(1, (nx * 0.70 + ny * 0.58 - 0.14) / 0.72)) * Math.min(1, wThumb * 1.25);
            const edgeScatter = Math.min(1, outerSilhouette + webMask * 0.85) * (1.0 - crease * 0.65);
            r *= 1.0 + 0.28 * edgeScatter;
            g *= 1.0 + 0.02 * edgeScatter;
            b *= 1.0 - 0.34 * edgeScatter;

            // Q3 Trial 92 + 113: dorsal thumb-knuckle skin-fold lines, sun-tanned radial-thumb grounding,
            // & extensor-pollicis tendon/snuffbox modeling on the firelit left thumb/back-of-hand
            const dorsalThumb = smooth01((ny * 0.55 + nx * 0.55 + 0.18) / 0.78) * (1.0 - cuffShadow * 0.90);
            const ipWrinkle = Math.min(1, 4.0 * wT2 * wT3) * dorsalThumb;
            const mcpWrinkle = Math.min(1, 3.8 * wT1 * wT2) * dorsalThumb;
            const cmcHollow = Math.min(1, 3.4 * wHand * wT1) * dorsalThumb;
            const wrinkleShade = Math.min(1, ipWrinkle * 0.72 + mcpWrinkle * 0.62 + cmcHollow * 0.44);
            // Sun-tanned warm radial-dorsal skin grounding so direct torchlight doesn't wash out the thumb back
            const radialTan = (wT1 * 0.85 + wT2 * 0.65 + wHand * 0.45) * dorsalThumb;
            if (wrinkleShade > 0.005 || radialTan > 0.005) {
              r *= (1.0 - 0.08 * radialTan) * (1.0 - 0.18 * wrinkleShade);
              g *= (1.0 - 0.14 * radialTan) * (1.0 - 0.26 * wrinkleShade);
              b *= (1.0 - 0.18 * radialTan) * (1.0 - 0.32 * wrinkleShade);
            }
            // Q3 Trial 140 (Re-Judge 203 Gap #1): warm overhead-flame subsurface bounce on the shadowed
            // underside of the left thumb knuckle wrapping the torch shaft
            const thumbUndersideSSS =
              Math.min(1, (wT1 * 0.65 + wT2 * 1.0 + wT3 * 0.85) * palmarFace) *
              (1.0 - cuffShadow * 0.85);
            if (thumbUndersideSSS > 0.005) {
              r *= 1.0 + 0.34 * thumbUndersideSSS;
              g *= 1.0 + 0.12 * thumbUndersideSSS;
              b *= 1.0 - 0.06 * thumbUndersideSSS;
            }
          }
          // Subtle dorsal extensor-tendon & weathered sun-tanned skin-tone modeling across the back of the left hand (Trial 92 + 113)
          const dorsalSpanL = smooth01((0.022 - z) / 0.032) * smooth01((z + 0.094) / 0.028) * (1.0 - cuffShadow * 0.90);
          const dorsalUpL = smooth01((ny + 0.12) / 0.76);
          if (wHand > 0.20 && dorsalSpanL > 0.01 && dorsalUpL > 0.01) {
            const dorsalMask = wHand * dorsalSpanL * dorsalUpL;
            const tendonWave = Math.cos((x - 0.008) * 145.0 + z * 18.0);
            const tendonValley = Math.max(0, -tendonWave) * dorsalMask;
            const tendonRidge = Math.max(0, tendonWave) * dorsalMask;
            // Anatomical snuffbox / dorsal thumb-metacarpal hollow just behind the thumb base
            const snuffboxHollow =
              Math.exp(-Math.pow((x - 0.016) / 0.013, 2)) *
              Math.exp(-Math.pow((z + 0.018) / 0.016, 2)) *
              dorsalMask;
            // Sun-weathered warm tan grounding so direct torchlight doesn't wash out the dorsal skin plane
            r *= (1.0 - 0.06 * dorsalMask) * (1.0 - 0.18 * tendonValley - 0.16 * snuffboxHollow + 0.07 * tendonRidge);
            g *= (1.0 - 0.10 * dorsalMask) * (1.0 - 0.24 * tendonValley - 0.22 * snuffboxHollow + 0.05 * tendonRidge);
            b *= (1.0 - 0.13 * dorsalMask) * (1.0 - 0.28 * tendonValley - 0.26 * snuffboxHollow + 0.02 * tendonRidge);
          }
          // Q3 Trial 40 + Trial 81: torch-hand finger separation with warm subsurface-scattered flesh creases
          // and dorsal fingernail-plate protection so curled distal tips never crush to dead-black charcoal
          if (wFour > 0.04) {
            const facingNeighbor = Math.min(
              1,
              wIdx * smooth01((-nx - 0.14) / 0.48) +
                (wMid + wRng) * smooth01((Math.abs(nx) - 0.14) / 0.48) +
                wPnk * smooth01((nx - 0.14) / 0.48),
            );
            const interWeb = Math.min(1, 4.0 * (wIdx * wMid + wMid * wRng + wRng * wPnk));
            const palmar = smooth01((-ny * 0.75 + 0.25) / 0.90);
            const jointFold = Math.min(1, 4.0 * wF1 * wF2 + 4.0 * wF2 * wF3) * (0.28 + 0.72 * palmar);
            const dorsalNailKeep = 1.0 - smooth01((ny - 0.28) / 0.36) * (0.48 + 0.52 * wF3);
            const fingerCreaseAO = Math.min(
              0.76,
              Math.max((facingNeighbor * 0.72 + interWeb * 0.84) * dorsalNailKeep, jointFold * 0.38),
            );
            r *= 1.0 - fingerCreaseAO * 0.62;
            g *= 1.0 - fingerCreaseAO * 0.76;
            b *= 1.0 - fingerCreaseAO * 0.86;

            // Q3 Trial 140 (Re-Judge 203 Gap #1): warm overhead-flame subsurface bounce on the shadowed
            // underside of the left index finger wrapping the torch shaft
            const indexWrapSSS =
              wIdx *
              smooth01((-ny * 0.80 + 0.35) / 0.85) *
              (1.0 - fingerCreaseAO * 0.55);
            if (indexWrapSSS > 0.005) {
              r *= 1.0 + 0.32 * indexWrapSSS;
              g *= 1.0 + 0.11 * indexWrapSSS;
              b *= 1.0 - 0.08 * indexWrapSSS;
            }

            // Q3 Trial 128: subtle warm capillary fingertip blush, crisp DIP/cuticle-fold rim shading,
            // and natural weathered keratin tone on left-hand dorsal distal fingernail plates (matching right hand)
            const tipBlushL =
              smooth01((wF3 - 0.35) / 0.42) *
              smooth01((0.35 - Math.abs(ny - 0.10)) / 0.35) *
              (1.0 - fingerCreaseAO * 0.72);
            if (tipBlushL > 0.005) {
              r *= 1.0 + 0.14 * tipBlushL;
              g *= 1.0 + 0.02 * tipBlushL;
              b *= 1.0 - 0.05 * tipBlushL;
            }
            const dipCuticleL =
              Math.min(1, 3.6 * wF2 * wF3) *
              smooth01((ny * 0.75 + nx * 0.45 - 0.12) / 0.55) *
              (1.0 - fingerCreaseAO * 0.75);
            if (dipCuticleL > 0.005) {
              r *= 1.0 - 0.22 * dipCuticleL;
              g *= 1.0 - 0.28 * dipCuticleL;
              b *= 1.0 - 0.32 * dipCuticleL;
            }
            const nailPlateL = smooth01((wF3 - 0.40) / 0.34) * smooth01((ny - 0.32) / 0.34) * (1.0 - fingerCreaseAO * 0.85);
            if (nailPlateL > 0.005) {
              r *= 1.0 + 0.24 * nailPlateL;
              g *= 1.0 + 0.28 * nailPlateL;
              b *= 1.0 + 0.29 * nailPlateL;
            }

            // Crisp dorsal knuckle-line crowns across index-pinky MCP & PIP joints
            const dorsalCenter = smooth01((ny - 0.12) / 0.52) * (1.0 - smooth01((Math.abs(nx) - 0.38) / 0.36));
            const mcpKnuckle = Math.min(1, 3.8 * wHand * wF1) * dorsalCenter;
            const pipKnuckle = Math.min(1, 4.0 * wF1 * wF2) * dorsalCenter;
            const knuckleCrown = Math.min(1, mcpKnuckle * 0.85 + pipKnuckle * 0.95) * (1.0 - cuffShadow * 0.90);
            if (knuckleCrown > 0.005) {
              r *= 1.0 + 0.26 * knuckleCrown;
              g *= 1.0 + 0.30 * knuckleCrown;
              b *= 1.0 + 0.28 * knuckleCrown;
            }
          }
          // Inter-knuckle dorsal valleys on the left hand (X-mirror: +0.020, -0.008, -0.030)
          const knuckleBandL = smooth01((z + 0.105) / 0.025) * smooth01((-0.055 - z) / 0.025);
          const vL1 = Math.exp(-Math.pow((x - 0.020) / 0.0065, 2));
          const vL2 = Math.exp(-Math.pow((x + 0.008) / 0.0065, 2));
          const vL3 = Math.exp(-Math.pow((x + 0.030) / 0.0065, 2));
          const interKnuckleValleyL = Math.min(1, (vL1 + vL2 + vL3) * knuckleBandL * (wHand + wF1));
          if (interKnuckleValleyL > 0.01) {
            r *= 1.0 - 0.36 * interKnuckleValleyL;
            g *= 1.0 - 0.42 * interKnuckleValleyL;
            b *= 1.0 - 0.46 * interKnuckleValleyL;
          }
        }
      } else if (side === 'right' && nrm) {
        // Q3 Trial 33 (Gap 3b) + Trial 38 (Re-Judge 122 Gap 3) + Trial 39 (finger separation, knuckle line, distinct thumb):
        // - tighter fingertip/thumb contact occlusion onto the pry-bar wrap
        // - dark inter-finger separation creases, clear MCP/PIP knuckle-line contrast, and distinct thumb-to-index web groove
        // - sunlit dry-skin dustiness on the right thumb knuckle & paler dorsal hand tendon highlights in desert daylight
        const skinIdx = geometry.getAttribute('skinIndex');
        const skinWt = geometry.getAttribute('skinWeight');
        if (skinIdx && skinWt) {
          let wHand = 0, wT1 = 0, wT2 = 0, wT3 = 0;
          let wIdx = 0, wMid = 0, wRng = 0, wPnk = 0;
          let wF1 = 0, wF2 = 0, wF3 = 0;
          for (let k = 0; k < 4; k++) {
            const ji = Math.round(
              k === 0 ? skinIdx.getX(i) : k === 1 ? skinIdx.getY(i) : k === 2 ? skinIdx.getZ(i) : skinIdx.getW(i),
            );
            const w =
              k === 0 ? skinWt.getX(i) : k === 1 ? skinWt.getY(i) : k === 2 ? skinWt.getZ(i) : skinWt.getW(i);
            if (ji === 1) wHand += w;
            else if (ji === 2) wT1 += w;
            else if (ji === 3) wT2 += w;
            else if (ji === 4) wT3 += w;
            else if (ji >= 5 && ji <= 7) {
              wIdx += w;
              if (ji === 5) wF1 += w;
              else if (ji === 6) wF2 += w;
              else wF3 += w;
            } else if (ji >= 8 && ji <= 10) {
              wMid += w;
              if (ji === 8) wF1 += w;
              else if (ji === 9) wF2 += w;
              else wF3 += w;
            } else if (ji >= 11 && ji <= 13) {
              wRng += w;
              if (ji === 11) wF1 += w;
              else if (ji === 12) wF2 += w;
              else wF3 += w;
            } else if (ji >= 14 && ji <= 16) {
              wPnk += w;
              if (ji === 14) wF1 += w;
              else if (ji === 15) wF2 += w;
              else wF3 += w;
            }
          }
          const nx = nrm.getX(i);
          const ny = nrm.getY(i);
          const nz = nrm.getZ(i);
          const smooth01 = (v: number): number => {
            const c = Math.max(0, Math.min(1, v));
            return c * c * (3 - 2 * c);
          };

          const wFour = wIdx + wMid + wRng + wPnk;
          const wDigits = wT2 + wT3 + wFour;
          if (wDigits > 0.04) {
            // Palmar & distal tip pad facing directly into the pry-bar wrap (visible rim where fingertips press into the bar)
            const palmar = smooth01((-ny * 0.72 - nz * 0.62 + 0.30) / 0.88);
            const tipRim = smooth01((-nz * 0.85 - ny * 0.35 + 0.22) / 0.82);
            const tipPad = Math.min(1, wF3 * 1.25 + wF2 * 0.38) * Math.max(palmar, tipRim * 0.85);
            // Inner thumb pad & distal tip pressing onto the upper pry-bar shaft
            const thumbIn = smooth01((-ny * 0.68 + nx * 0.52 - nz * 0.30 + 0.24) / 0.88);
            const thumbPad = Math.min(1, wT3 * 1.22 + wT2 * 0.36) * thumbIn;
            // Palmar knuckle flexion creases
            const jointFold = Math.min(1, 4 * wF1 * wF2 + 4 * wF2 * wF3) * (0.30 + 0.70 * palmar);
            // Protect dorsal fingernail plates (ny > 0.45) from palmar tip contact darkening
            const dorsalKeep = 1.0 - smooth01((ny - 0.38) / 0.34);
            const contactAO = Math.min(0.76, (tipPad * 0.68 + thumbPad * 0.56 + jointFold * 0.30) * dorsalKeep);

            // Q3 Trial 39: crisp inter-finger separation crevices visible from the walking view
            // (+X wall of index, both ±X walls of middle & ring, -X wall of pinky, plus inter-digital webs)
            const facingNeighbor = Math.min(
              1,
              wIdx * smooth01((nx - 0.16) / 0.48) +
                (wMid + wRng) * smooth01((Math.abs(nx) - 0.16) / 0.48) +
                wPnk * smooth01((-nx - 0.16) / 0.48),
            );
            const interWeb = Math.min(1, 4.0 * (wIdx * wMid + wMid * wRng + wRng * wPnk));
            const fingerCreaseAO = Math.min(0.84, facingNeighbor * 0.78 + interWeb * 0.86);

            // Distinct shadow crease separating the thumb from the index finger, palm, and pry-bar wrap
            const thumbInnerWall = (wT2 * 0.80 + wT3 * 0.90) * smooth01((nx - 0.18) / 0.48);
            const thumbWebCrease = Math.min(1, 3.8 * (wT1 + wT2) * (wHand + wIdx));
            const thumbSepAO = Math.min(0.74, thumbInnerWall * 0.66 + thumbWebCrease * 0.78);

            // Combine contact + finger separation + thumb separation (warm subsurface flesh-shadow creases, no dead-black crush)
            const totalAO = Math.min(0.80, Math.max(contactAO, fingerCreaseAO, thumbSepAO));
            r *= 1.0 - totalAO * 0.68;
            g *= 1.0 - totalAO * 0.80;
            b *= 1.0 - totalAO * 0.88;

            // Q3 Trial 100 + 126 + 143: subtle warm capillary fingertip blush & cross-frame torch-side
            // subsurface warmth on the pressurized outer curled distal pads, natural keratin lift on the right
            // hand's dorsal finger & thumb nail plates, and crisp DIP/cuticle-fold rim shading
            const tipBlush =
              smooth01((wF3 + wT3 * 0.85 - 0.35) / 0.42) *
              smooth01((0.35 - Math.abs(ny - 0.10)) / 0.35) *
              (1.0 - totalAO * 0.72);
            if (tipBlush > 0.005) {
              r *= 1.0 + 0.16 * tipBlush;
              g *= 1.0 + 0.03 * tipBlush;
              b *= 1.0 - 0.06 * tipBlush;
            }
            const wrapWarmR =
              smooth01((wF3 * 0.95 + wF2 * 0.55 - 0.28) / 0.46) *
              smooth01((ny * 0.55 - nx * 0.65 + 0.22) / 0.78) *
              (1.0 - totalAO * 0.80);
            if (wrapWarmR > 0.005) {
              r *= 1.0 + 0.13 * wrapWarmR;
              g *= 1.0 + 0.05 * wrapWarmR;
              b *= 1.0 - 0.04 * wrapWarmR;
            }
            const dipCuticleR =
              Math.min(1, 3.6 * wF2 * wF3 + 3.2 * wT2 * wT3) *
              smooth01((ny * 0.75 - nx * 0.45 - 0.12) / 0.55) *
              (1.0 - totalAO * 0.75);
            if (dipCuticleR > 0.005) {
              r *= 1.0 - 0.22 * dipCuticleR;
              g *= 1.0 - 0.28 * dipCuticleR;
              b *= 1.0 - 0.32 * dipCuticleR;
            }
            const thumbNailR =
              smooth01((wT3 - 0.46) / 0.34) *
              smooth01((ny * 0.55 - nx * 0.70 - 0.20) / 0.42) *
              (1.0 - totalAO * 0.82);
            const nailPlateR = Math.min(
              1,
              smooth01((wF3 - 0.42) / 0.34) * smooth01((ny - 0.32) / 0.34) * (1.0 - totalAO * 0.82) +
                thumbNailR * 0.92,
            );
            if (nailPlateR > 0.005) {
              r *= 1.0 + 0.24 * nailPlateR;
              g *= 1.0 + 0.28 * nailPlateR;
              b *= 1.0 + 0.29 * nailPlateR;
            }
          }

          // Q3 Trial 38 (Re-Judge 122 Gap 3) + Trial 39 (knuckle-line highlight & inter-knuckle valley contrast):
          const x = pos.getX(i);
          const y = pos.getY(i);
          const dryFade = 1.0 - cuffShadow * 0.90;
          // In the rolled pry-bar grip pose, the camera-facing sunlit dorsal/radial face spans both +Y (dorsal) and -X (thumb/radial)
          const radialDorsal = smooth01((ny * 0.62 - nx * 0.78 + 0.34) / 0.92);
          // Inter-knuckle valleys on the dorsal hand (x near -0.020, +0.008, +0.030 between adjacent MCP knuckles)
          const knuckleBand = smooth01((z + 0.105) / 0.025) * smooth01((-0.055 - z) / 0.025);
          const valley1 = Math.exp(-Math.pow((x + 0.020) / 0.0065, 2));
          const valley2 = Math.exp(-Math.pow((x - 0.008) / 0.0065, 2));
          const valley3 = Math.exp(-Math.pow((x - 0.030) / 0.0065, 2));
          const interKnuckleValley = Math.min(1, (valley1 + valley2 + valley3) * knuckleBand * (wHand + wF1));
          if (interKnuckleValley > 0.01) {
            r *= 1.0 - 0.34 * interKnuckleValley;
            g *= 1.0 - 0.40 * interKnuckleValley;
            b *= 1.0 - 0.44 * interKnuckleValley;
          }

          // 1) Thumb knuckle & metacarpal ridge sunlit dry-skin dustiness + Trial 117 crisp thumb IP/MCP skin-fold creases & anatomical snuffbox hollow
          const thumbKnuckleJoint = Math.min(1, 2.6 * (wT1 * wT2 + wT2 * wT3) + wT2 * 0.88 + wT1 * 0.78);
          const knuckleDust = thumbKnuckleJoint * radialDorsal * dryFade;
          const ipWrinkleR = Math.min(1, 4.0 * wT2 * wT3) * radialDorsal * dryFade;
          const mcpWrinkleR = Math.min(1, 3.8 * wT1 * wT2) * radialDorsal * dryFade;
          const snuffboxR =
            Math.exp(-Math.pow((x + 0.036) / 0.015, 2)) *
            Math.exp(-Math.pow((z + 0.022) / 0.018, 2)) *
            wHand *
            radialDorsal *
            dryFade;
          const thumbFoldR = Math.min(0.42, ipWrinkleR * 0.24 + mcpWrinkleR * 0.22 + snuffboxR * 0.28);
          if (thumbFoldR > 0.005) {
            r *= 1.0 - 0.78 * thumbFoldR;
            g *= 1.0 - 0.92 * thumbFoldR;
            b *= 1.0 - 1.04 * thumbFoldR;
          }
          // 2) Dorsal hand extensor tendon ridges & inter-tendon grooves (Trial 134: crisp sun-dusted tendon highlights
          //    alternating with recessed dorsal metacarpal hollows + warmer daylight skin cohesion with the left hand)
          const dorsalSpan = smooth01((0.022 - z) / 0.034) * smooth01((z + 0.095) / 0.028);
          const tendonCos = Math.cos((x + 0.010) * 150.0 + z * 16.0);
          const extensorRipples = 0.36 + 0.64 * Math.pow(0.5 + 0.5 * tendonCos, 1.45);
          const tendonHollow =
            wHand *
            radialDorsal *
            dorsalSpan *
            Math.pow(0.5 - 0.5 * tendonCos, 1.65) *
            dryFade *
            (1.0 - interKnuckleValley * 0.60);
          if (tendonHollow > 0.005) {
            r *= 1.0 - 0.14 * tendonHollow;
            g *= 1.0 - 0.18 * tendonHollow;
            b *= 1.0 - 0.22 * tendonHollow;
          }
          const tendonCrest = smooth01((y * 0.75 - x * 0.55 + 0.018) / 0.042);
          const tendonLight = wHand * radialDorsal * dorsalSpan * tendonCrest * extensorRipples * dryFade * (1.0 - interKnuckleValley * 0.85) * (1.0 - snuffboxR * 0.70);
          // 3) Crisp dorsal knuckle-line crowns across index-pinky MCP & PIP joints (bright ridge vs dark inter-finger creases)
          const dorsalCenter = smooth01((ny - 0.14) / 0.52) * (1.0 - smooth01((Math.abs(nx) - 0.38) / 0.36));
          const mcpKnuckle = Math.min(1, 3.8 * wHand * wF1) * dorsalCenter * dryFade;
          const pipKnuckle = Math.min(1, 4.0 * wF1 * wF2) * dorsalCenter * dryFade;
          const knuckleCrown = Math.min(1, mcpKnuckle * 0.85 + pipKnuckle * 0.95);

          const paleLift = Math.min(1.0, knuckleDust * 0.92 + tendonLight * 1.12 + knuckleCrown * 0.86);
          if (paleLift > 0.001) {
            // Q3 Trial 85 + 117 + 134: warm sun-dusted desert skin highlights along dorsal tendons & knuckles
            r *= 1.0 + 0.54 * paleLift;
            g *= 1.0 + 0.50 * paleLift;
            b *= 1.0 + 0.27 * paleLift;
          }
          // Warm the dorsal & radial right-hand face so it matches the left hand's warm sun-baked skin tone in daylight (Trial 134)
          const dorsalWarm = wHand * Math.max(smooth01((ny + 0.14) / 0.82), radialDorsal * 0.88) * dryFade * (1.0 - interKnuckleValley * 0.80);
          if (dorsalWarm > 0.005) {
            r *= 1.0 + 0.33 * dorsalWarm;
            g *= 1.0 + 0.22 * dorsalWarm;
            b *= 1.0 - 0.01 * dorsalWarm;
          }
        }
      }
    } else if (kind === 'cuff_opening') {
      // Q3 Trial 37 + Trial 62 + Trial 78 (Re-Judge 164 Gap #3) + Trial 88: deep shadowed cuff-opening inner lip,
      // rear sleeve overlap tuck, stitched hem-line groove shadow, and subtle rolled-lip wear
      const tFront = Math.max(0, Math.min(1, (0.033 - z) / 0.013));
      const sFront = tFront * tFront * (3 - 2 * tFront);
      const tInnerLip = Math.max(0, Math.min(1, (0.026 - z) / 0.006));
      const sInnerLip = tInnerLip * tInnerLip * (3 - 2 * tInnerLip);
      const tBack = Math.max(0, Math.min(1, (z - 0.076) / 0.024));
      const sBack = tBack * tBack * (3 - 2 * tBack);
      // Stitched hem-seam crease shadow behind the rolled lip (z ~ 0.044..0.052 m) plus twin top-stitch seam (z ~ 0.057 m, Trial 130)
      const stitchGroove = Math.max(
        Math.exp(-Math.pow((z - 0.047) / 0.0042, 2)),
        0.65 * Math.exp(-Math.pow((z - 0.057) / 0.0034, 2)),
      );
      const s = Math.min(1, sFront * 0.72 + sInnerLip * 0.36 + sBack * 0.34);
      r = 1.0 - 0.94 * s;
      g = 1.0 - 0.96 * s;
      b = 1.0 - 0.98 * s;
      if (stitchGroove > 0.01) {
        // Q3 Trial 96 + 130: intermittent heavy-cotton running-stitch dashes along twin rolled cuff hem grooves
        const cuffAngle = Math.atan2(pos.getY(i) - sleeveCy, pos.getX(i) - sleeveCx);
        const stitchDash = 0.50 + 0.50 * Math.sin(cuffAngle * 34.0);
        const gAO = stitchGroove * stitchDash * (1.0 - s * 0.75);
        r *= 1.0 - 0.28 * gAO;
        g *= 1.0 - 0.33 * gAO;
        b *= 1.0 - 0.38 * gAO;
      }
      // Subtle sun-dusted & bleached-linen weave highlight on the rolled hem crown (z ~ 0.033..0.044 m),
      // plus warm torch-rim bounce on the left sleeve's forward-facing cuff lip (Q3 Trial 96 + 130 + 141 + 149)
      const hemCrown = Math.exp(-Math.pow((z - 0.037) / 0.0050, 2)) * (1.0 - s * 0.85);
      if (hemCrown > 0.01) {
        const fireRim = side === 'left' && nrm ? Math.max(0, nrm.getX(i) * fdx + nrm.getY(i) * fdy + nrm.getZ(i) * fdz) : 0;
        const upDust = nrm ? Math.max(0, nrm.getY(i)) : 0.35;
        const sunBleach = nrm ? Math.max(0, Math.min(1, (nrm.getY(i) - 0.14) / 0.60)) : 0;
        r *= 1.0 + (0.10 + 0.08 * upDust + 0.22 * sunBleach) * hemCrown + 0.14 * hemCrown * fireRim;
        g *= 1.0 + (0.16 + 0.14 * upDust + 0.34 * sunBleach) * hemCrown + 0.07 * hemCrown * fireRim;
        b *= 1.0 + (0.24 + 0.20 * upDust + 0.48 * sunBleach) * hemCrown - 0.04 * hemCrown * fireRim;
      }
      if (ringMeanR) {
        const bin = Math.min(RING_BINS - 1, Math.max(0, Math.floor(((z - sleeveZMin) / sleeveZSpan) * RING_BINS)));
        const deltaR = Math.hypot(pos.getX(i) - sleeveCx, pos.getY(i) - sleeveCy) - ringMeanR[bin];
        const valley = Math.max(0, Math.min(1, -deltaR / 0.0065)) * (1.0 - s * 0.80);
        r *= 1.0 - 0.36 * valley;
        g *= 1.0 - 0.34 * valley;
        b *= 1.0 - 0.32 * valley;
      }
    } else {
      // Q3 Trial 88 + 130 + 141 + 149: overlap crease shadow where the main sleeve drapes over the stitched wrist cuff (z = 0.080..0.096 m),
      // deeper weathered olive-khaki fold valleys, sun-bleached oatmeal-khaki linen upper-ridge crests, & underside sleeve weight
      const t = Math.max(0, Math.min(1, (0.096 - z) / 0.016));
      const s = t * t * (3 - 2 * t);
      const nyS = nrm ? nrm.getY(i) : 0;
      const topSunDust = Math.max(0, Math.min(1, (nyS - 0.06) / 0.68));
      const upperBleach = Math.max(0, Math.min(1, (nyS - 0.20) / 0.56)) * Math.max(0, Math.min(1, (0.24 - z) / 0.14));
      const underWeight = Math.max(0, Math.min(1, (-nyS - 0.08) / 0.68));
      // Base desert khaki-linen tone: shift rust-orange cast toward authentic sun-faded expedition khaki-linen
      r = (1.0 - 0.42 * s) * (1.0 - 0.18 * underWeight) * 0.82;
      g = (1.0 - 0.42 * s) * (1.0 - 0.18 * underWeight) * 0.96;
      b = (1.0 - 0.42 * s) * (1.0 - 0.18 * underWeight) * 1.24;
      if (ringMeanR) {
        const bin = Math.min(RING_BINS - 1, Math.max(0, Math.floor(((z - sleeveZMin) / sleeveZSpan) * RING_BINS)));
        const deltaR = Math.hypot(pos.getX(i) - sleeveCx, pos.getY(i) - sleeveCy) - ringMeanR[bin];
        const foldValley = Math.max(0, Math.min(1, -deltaR / 0.0085));
        const foldRidge = Math.max(0, Math.min(1, deltaR / 0.0094)) * (1.0 - s * 0.70);
        // Deepen weathered olive-umber shadow inside sculpted cloth fold valleys
        r *= 1.0 - 0.54 * foldValley;
        g *= 1.0 - 0.52 * foldValley;
        b *= 1.0 - 0.50 * foldValley;
        // Sun-bleached oatmeal-khaki linen highlight on raised upward-facing forearm & cuff fold ridges
        const dustGain = foldRidge * (0.82 + 0.72 * topSunDust) + upperBleach * (0.36 + 0.68 * foldRidge) * (1.0 - s * 0.72);
        r *= 1.0 + 0.34 * dustGain;
        g *= 1.0 + 0.42 * dustGain;
        b *= 1.0 + 0.54 * dustGain;
      }
    }
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

export async function loadMpfbHandModel(
  side: HandSide,
  detail: HandMapDetail = 'film',
): Promise<LoadedMpfbHand> {
  const gltfLoader = new GLTFLoader();
  const url = side === 'left' ? HANDS_ASSET_URLS.left : HANDS_ASSET_URLS.right;
  const suffix = side === 'left' ? 'l' : 'r';
  const sgn = side === 'right' ? 1 : -1;

  const [gltf, pbr] = await Promise.all([
    gltfLoader.loadAsync(url),
    getSharedHandsMaterial(detail),
  ]);

  const group = new THREE.Group();
  group.name = `mpfb_hand_root_${side}`;
  group.add(gltf.scene);

  const bones = new Map<string, THREE.Bone>();
  const restQuats = new Map<string, THREE.Quaternion>();
  const skinMeshes: THREE.Mesh[] = [];

  const handStandIn = isPartStandIn('hands.walker-hands');
  group.traverse((obj) => {
    obj.userData = {
      ...obj.userData,
      unit: 'hands',
      partId: 'hands.walker-hands',
      side,
      isStandIn: handStandIn,
      standin: handStandIn,
      source: 'mpfb-v2.0.18-cc0',
    };
    if (obj instanceof THREE.Bone) {
      bones.set(obj.name, obj);
      restQuats.set(obj.name, obj.quaternion.clone());
    }
    if (obj instanceof THREE.Mesh) {
      if (obj.name === `explorer_cuff_canvas_${side}`) fitExplorerSleeve(obj.geometry);
      if (obj.name.includes('cuff_leather')) {
        // Q3 Trial 22: rolled hem thickness lip + stitched hem texture on the wrist cuff opening
        shapeWristCuffHem(obj.geometry);
        obj.material = pbr.leatherCuffMaterial;
        applyWristCuffOcclusion(obj.geometry, 'cuff_opening');
      } else if (obj.name.includes('cuff_canvas')) {
        obj.material = pbr.canvasCuffMaterial;
        smoothSkinNormals(obj.geometry, 2, 0.35);
        applyWristCuffOcclusion(obj.geometry, 'cuff_sleeve');
      } else {
        obj.material = pbr.material;
        skinMeshes.push(obj);
        if (side === 'left') {
          shapeLeftThumbSilhouette(obj.geometry);
          shapeLeftHandFingers(obj.geometry);
        } else {
          shapeRightHandFingers(obj.geometry);
        }
        tuckForearmSkinUnderSleeve(obj.geometry);
        smoothSkinNormals(obj.geometry, side === 'left' ? 2 : 1, side === 'left' ? 0.30 : 0.22);
        applyWristCuffOcclusion(obj.geometry, 'skin', side);
      }
      obj.castShadow = true;
      // Avoid low-res world shadow-map blotches & stair-stepped stripes across first-person hands and sleeve cuffs
      obj.receiveShadow = false;
      obj.frustumCulled = false;
      const geo = obj.geometry;
      if (geo && !geo.attributes.uv1 && geo.attributes.uv) {
        geo.setAttribute('uv1', geo.attributes.uv);
      }
    }
  });

  const tmpEuler = new THREE.Euler();
  const tmpVec = new THREE.Vector3();
  const tmpVec2 = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const SPLAY_TORCH: readonly number[] = [0.018, 0.005, -0.005, -0.016];
  const SPLAY_PRYBAR: readonly number[] = [0.044, 0.012, -0.016, -0.046];
  const SPLAY_DEFAULT: readonly number[] = [0.04, 0.01, -0.015, -0.04];

  const setBoneDelta = (name: string, rx: number, ry: number, rz: number): void => {
    const bone = bones.get(name);
    const rest = restQuats.get(name);
    if (!bone || !rest) return;
    tmpEuler.set(rx, ry, rz, 'XYZ');
    tmpQuat.setFromEuler(tmpEuler);
    bone.quaternion.copy(rest).multiply(tmpQuat);
  };

  let lastAppliedPose: HandGripPose | null = null;
  const applyPose = (pose: HandGripPose): void => {
    if (pose === lastAppliedPose) return;
    lastAppliedPose = pose;
    // A torch or a pry bar stands upright in the fist. The MPFB hand rests palm down, so for these two grips the
    // hand is rolled about the forearm until the palm faces inward and the thumb is on top, and turned a little
    // toward the eye: the curled fingers and the thumb then wrap the handle on the side the player sees. The
    // turn is about the grip's own centre, so the handle stays in the fist. The tool mount does not move.
    if (pose === 'torch' || pose === 'prybar') {
      tmpVec.set(sgn * -UPRIGHT_GRIP_CENTRE[0], UPRIGHT_GRIP_CENTRE[1], UPRIGHT_GRIP_CENTRE[2]);
      // Measured contact offset so palm & fingers close onto shaft/bar with zero gap and zero interpenetration
      if (pose === 'torch') {
        // Q3 Trial 5b: seat left hand snugly on stitched leather wrap so curled fingertips hug the handle without sticking out
        group.rotation.set(
          UPRIGHT_GRIP_PITCH - 0.04,
          sgn * (UPRIGHT_GRIP_YAW + 0.02),
          -sgn * (UPRIGHT_GRIP_ROLL + 0.14),
          'XYZ',
        );
        tmpVec2.copy(tmpVec).applyEuler(group.rotation);
        group.position.copy(tmpVec).sub(tmpVec2);
        group.position.x += sgn * 0.002;
        group.position.y += -0.068;
        group.position.z += 0.011;
      } else {
        // Q3 Trial 1: seat palm & curled fingers snugly around the prybar cord shaft (eliminates open claw gap to the left of the shaft)
        group.rotation.set(
          UPRIGHT_GRIP_PITCH + 0.02,
          sgn * (UPRIGHT_GRIP_YAW - 0.04),
          -sgn * (UPRIGHT_GRIP_ROLL + 0.14),
          'XYZ',
        );
        tmpVec2.copy(tmpVec).applyEuler(group.rotation);
        group.position.copy(tmpVec).sub(tmpVec2);
        group.position.x += sgn * 0.017;
        group.position.y += -0.026;
        group.position.z += 0.011;
      }
    } else {
      group.rotation.set(0, 0, 0);
      group.position.set(0, 0, 0);
    }
    const spec = MPFB_GRIP_SPECS[pose];
    // Natural snug finger grouping on torch & prybar shafts; slight prybar splay lets inter-finger creases read cleanly
    const splay = pose === 'torch' ? SPLAY_TORCH : pose === 'prybar' ? SPLAY_PRYBAR : SPLAY_DEFAULT;
    for (let i = 0; i < FINGER_NAMES.length; i++) {
      const f = FINGER_NAMES[i];
      setBoneDelta(`${f}_01_${suffix}`, spec.f01[i], 0, sgn * splay[i]);
      setBoneDelta(`${f}_02_${suffix}`, spec.f02[i], 0, 0);
      setBoneDelta(`${f}_03_${suffix}`, spec.f03[i], 0, 0);
    }
    const [t1x, t1y, t1z, t2x, t3x] = spec.thumb;
    setBoneDelta(`thumb_01_${suffix}`, t1x, sgn * t1y, sgn * t1z);
    setBoneDelta(`thumb_02_${suffix}`, t2x, 0, 0);
    setBoneDelta(`thumb_03_${suffix}`, t3x, 0, 0);
  };

  let activeDetail: HandMapDetail = detail;
  const setDetail = async (nextDetail: HandMapDetail): Promise<void> => {
    if (nextDetail === activeDetail) return;
    activeDetail = nextDetail;
    const nextPbr = await getSharedHandsMaterial(nextDetail);
    if (activeDetail !== nextDetail) return;
    for (const mesh of skinMeshes) {
      mesh.material = nextPbr.material;
    }
  };

  return {
    side,
    group,
    bones,
    applyPose,
    setDetail,
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
    },
  };
}
