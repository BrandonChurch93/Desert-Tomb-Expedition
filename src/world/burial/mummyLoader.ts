// Loader for the wrapped body and the two gilded offering mounds of the burial chamber (area 8), in work.
// Runtime only: reads public/assets/burial/mummy/{mummy.glb, treasure_piles.glb, manifest.json, *_albedo.png,
// *_normal.png, *_orm.png}.  No bpy, no build-time code.  The Blender build lives in pipeline/blender/mummy/ on the
// branch agent/mummy-burial-props.
//
// mummy.glb: lies face-up (+y), head toward -z, feet toward +z (the door); its origin is the centre of the
// sarcophagus cavity's floor.  treasure_piles.glb: world axes; its origin is on the chamber floor under the dais
// platform's centre.  Each is one mesh with one material and no emissive.

import * as THREE from 'three';
import { isPartStandIn } from '../../parts/register';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { loadBurialGarlands, type LoadedBurialGarlands } from './garlandsLoader';
import { BURIAL_BOUNDS, BURIAL_DAIS, BURIAL_SARCOPHAGUS, type Vec3 } from './spec';

export const BURIAL_MUMMY_BASE_URL = '/assets/burial/mummy';
export const BURIAL_MUMMY_MANIFEST = 'manifest.json';

export type BurialPropId = 'mummy' | 'treasure_piles';

export const BURIAL_PROP_FILES: Record<
  BurialPropId,
  { readonly model: string; readonly albedo: string; readonly normal: string; readonly orm: string }
> = {
  mummy: {
    model: 'mummy.glb',
    albedo: 'mummy_albedo.png',
    normal: 'mummy_normal.png',
    orm: 'mummy_orm.png',
  },
  treasure_piles: {
    model: 'treasure_piles.glb',
    albedo: 'treasure_piles_albedo.png',
    normal: 'treasure_piles_normal.png',
    orm: 'treasure_piles_orm.png',
  },
};

export const BURIAL_MUMMY_PILLOW_NECKLACES_URLS = {
  model: '/assets/burial/mummy/mummy_pillow_necklaces.glb',
  beadsAlbedo: '/assets/burial/mummy/mummy_beads_albedo.webp',
  beadsOrm: '/assets/burial/mummy/mummy_beads_orm.webp',
} as const;

export const BURIAL_PROP_URLS: Record<
  BurialPropId,
  { readonly model: string; readonly albedo: string; readonly normal: string; readonly orm: string }
> = {
  mummy: {
    model: '/assets/burial/mummy/mummy.glb',
    albedo: '/assets/burial/mummy/mummy_albedo.png',
    normal: '/assets/burial/mummy/mummy_normal.png',
    orm: '/assets/burial/mummy/mummy_orm.png',
  },
  treasure_piles: {
    model: '/assets/burial/mummy/treasure_piles.glb',
    albedo: '/assets/burial/mummy/treasure_piles_albedo.png',
    normal: '/assets/burial/mummy/treasure_piles_normal.png',
    orm: '/assets/burial/mummy/treasure_piles_orm.png',
  },
};

/** Budgets (task brief, mummy round 1). */
export const BURIAL_PROP_BUDGET: Record<BurialPropId, { readonly maxTriangles: number; readonly maxDrawCalls: number }> = {
  mummy: { maxTriangles: 12_000, maxDrawCalls: 1 },
  treasure_piles: { maxTriangles: 8_000, maxDrawCalls: 1 },
};
export const BURIAL_PROP_MAP_SIZES: readonly number[] = [1024, 2048];

/** Centre of the sarcophagus cavity's floor (world/layout.json area 8, box minus its bottom). */
export const BURIAL_MUMMY_ORIGIN: Vec3 = [
  BURIAL_SARCOPHAGUS.boxCentre[0],
  BURIAL_SARCOPHAGUS.boxCentre[1] - BURIAL_SARCOPHAGUS.boxSize[1] / 2 + BURIAL_SARCOPHAGUS.bottomThickness,
  BURIAL_SARCOPHAGUS.boxCentre[2],
];

/** On the chamber floor under the dais platform's centre. */
export const BURIAL_PILES_ORIGIN: Vec3 = [
  BURIAL_DAIS.platformCentre[0],
  BURIAL_BOUNDS.floorY,
  BURIAL_DAIS.platformCentre[2],
];

export const BURIAL_PROP_ORIGIN: Record<BurialPropId, Vec3> = {
  mummy: BURIAL_MUMMY_ORIGIN,
  treasure_piles: BURIAL_PILES_ORIGIN,
};

export const BURIAL_PROP_LOADED_NAME: Record<BurialPropId, string> = {
  mummy: 'burial_mummy_loaded',
  treasure_piles: 'burial_treasure_piles_loaded',
};

/** Stand-in meshes (built in code) that each loaded model takes the place of. */
export const BURIAL_PROP_REPLACES: Record<BurialPropId, readonly string[]> = {
  mummy: ['burial_wrapped_body', 'burial_body_garlands'],
  treasure_piles: ['burial_coin_heaps', 'burial_treasure_bronze'],
};

export interface BurialPropManifestAsset {
  readonly model: string;
  readonly maps: readonly string[];
  readonly triangles: number;
  readonly drawCalls: number;
  readonly materials: number;
  readonly originWorld: readonly [number, number, number];
}

export interface BurialMummyManifest {
  readonly id: string;
  readonly state: string;
  readonly mapSize: number;
  readonly emissive: boolean;
  readonly assets: Readonly<Record<string, BurialPropManifestAsset>>;
  readonly totalBytes: number;
  readonly files: Readonly<Record<string, { readonly bytes: number; readonly sha256: string }>>;
}

/** Returns every way the manifest breaks the budgets; an empty list means it holds. */
export function checkBurialMummyManifest(manifest: BurialMummyManifest): string[] {
  const problems: string[] = [];
  if (!BURIAL_PROP_MAP_SIZES.includes(manifest.mapSize)) {
    problems.push(`map size ${manifest.mapSize} is neither 1024 nor 2048`);
  }
  if (manifest.emissive) {
    problems.push('emissive must be off');
  }
  let total = 0;
  for (const id of Object.keys(BURIAL_PROP_FILES) as BurialPropId[]) {
    const asset = manifest.assets[id];
    if (!asset) {
      problems.push(`manifest lists no ${id}`);
      continue;
    }
    const budget = BURIAL_PROP_BUDGET[id];
    if (asset.triangles > budget.maxTriangles) {
      problems.push(`${id}: triangles ${asset.triangles} > ${budget.maxTriangles}`);
    }
    if (asset.drawCalls > budget.maxDrawCalls) {
      problems.push(`${id}: draw calls ${asset.drawCalls} > ${budget.maxDrawCalls}`);
    }
    const origin = BURIAL_PROP_ORIGIN[id];
    if (asset.originWorld.some((c, i) => Math.abs(c - (origin[i] ?? NaN)) > 1e-6)) {
      problems.push(`${id}: origin ${asset.originWorld.join(', ')} is not ${origin.join(', ')}`);
    }
    const files = BURIAL_PROP_FILES[id];
    for (const name of [files.model, files.albedo, files.normal, files.orm]) {
      const entry = manifest.files[name];
      if (!entry) {
        problems.push(`manifest lists no ${name}`);
        continue;
      }
      total += entry.bytes;
    }
  }
  if (total !== manifest.totalBytes) {
    problems.push(`total bytes ${manifest.totalBytes} is not the files' sum ${total}`);
  }
  return problems;
}

export interface BurialPropMaps {
  readonly albedo: THREE.Texture;
  readonly normal: THREE.Texture;
  readonly orm: THREE.Texture;
}

/** One material per model: linen, gold and stone come from the maps alone; nothing glows. */
export function createBurialPropMaterial(
  id: BurialPropId,
  maps: BurialPropMaps,
  fireLitUniform?: { value: number },
): THREE.MeshStandardMaterial {
  const isMummy = id === 'mummy';
  const mat = new THREE.MeshStandardMaterial({
    name: `burial_${id}_mat`,
    map: maps.albedo,
    normalMap: maps.normal,
    normalScale: isMummy ? new THREE.Vector2(2.55, 2.55) : new THREE.Vector2(1.25, 1.25),
    aoMap: maps.orm,
    aoMapIntensity: isMummy ? 1.72 : 1.0,
    roughnessMap: maps.orm,
    roughness: 1.0,
    metalnessMap: maps.orm,
    metalness: 1.0,
    emissive: new THREE.Color(0, 0, 0),
    emissiveIntensity: 0,
  });

  if (!isMummy) {
    // Grounded floor-contact AO + fire-gated antique gold/bronze offering mound firelight bounce & faceted coin glints (T175)
    mat.customProgramCacheKey = () => 'burial.treasurePiles.gildedGlint.v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uBurialPileFireLit = fireLitUniform ?? { value: 0 };
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vPileLocalPos;\nvarying vec3 vPileWorldPos;\nvarying vec3 vPileWorldNormal;',
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vPileLocalPos = position;
          vPileWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
          vPileWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vPileLocalPos;
varying vec3 vPileWorldPos;
varying vec3 vPileWorldNormal;
uniform float uBurialPileFireLit;`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          {
            // Grounded floor-contact shadow skirt at y = 0..0.14 m so the gilded offering mounds seat heavily on the flagstones
            float baseAo = mix(0.42, 1.0, clamp(vPileLocalPos.y * 7.1429, 0.0, 1.0));
            // Subtle warm antique-gold patina lift on raised upper vessels and coins
            float crestLift = mix(0.92, 1.18, clamp((vPileLocalPos.y - 0.08) * 2.2727, 0.0, 1.0));
            diffuseColor.rgb *= baseAo * crestLift;
          }`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          if (uBurialPileFireLit > 0.001) {
            vec3 pN = vPileWorldNormal;
            vec3 pV = normalize(cameraPosition - vPileWorldPos);
            float pNdotV = clamp(abs(dot(pN, pV)), 0.0, 1.0);
            float pRim = 1.0 - pNdotV;
            float pFresnel = pRim * pRim * pRim;
            float pHeight = clamp((vPileLocalPos.y - 0.06) * 2.7778, 0.0, 1.0);
            // Directional warm firelight from the rear oil channel (-Z) & standing braziers (+Z/+/-X)
            vec3 pFireDir = vec3(vPileWorldPos.x > 0.0 ? -0.4508348 : 0.4508348, 0.5510203, -0.7012986);
            float pNdotL = clamp(dot(pN, pFireDir), 0.0, 1.0);
            vec3 pHalf = normalize(pFireDir + pV);
            float pNdotH = clamp(dot(pN, pHalf), 0.0, 1.0);
            float pH2 = pNdotH * pNdotH;
            float pH4 = pH2 * pH2;
            float pH8 = pH4 * pH4;
            float pSpec = pH8 * pH8 * pH2;
            // Preserve deep dark crevices via diffuseColor luminance & aoMap, lifting only fire-facing gold/bronze shoulders & rims
            float pLuma = clamp(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)) * 2.4, 0.18, 1.0);
            vec3 pWarmAlbedo = mix(vec3(0.45, 0.24, 0.07), vec3(0.95, 0.62, 0.20), pLuma);
            reflectedLight.indirectDiffuse += uBurialPileFireLit * pHeight * pWarmAlbedo * (0.22 * pNdotL + 0.14 * pFresnel);
            reflectedLight.directSpecular += uBurialPileFireLit * pHeight * vec3(1.15, 0.62, 0.16) * (0.75 * pSpec + 0.55 * pFresnel * pLuma);
          }
          `,
        );
    };
  }

  if (isMummy) {
    finishBurialMummyLinenWeave(mat);
  }

  return mat;
}

/**
 * Installs the custom Egyptian flax linen weave shader hook (`burial.mummy.linenWeave.v6`)
 * on `burial_mummy_mat` (also used by boot warmup proxies so `burial_lid_open` hits the cache).
 */
export function finishBurialMummyLinenWeave(mat: THREE.MeshStandardMaterial): void {
    mat.customProgramCacheKey = () => 'burial.mummy.linenWeave.v6';
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vMummyLocalPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMummyLocalPos = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vMummyLocalPos;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          {
            // Shift dark baked linen into S11 antique sandy-parchment khaki funerary bandages with crisp hand-loomed warp/weft & bleached fold crests (S11 / T104 / T119)
            float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
            vec3 muted = mix(diffuseColor.rgb, vec3(luma), 0.82);
            // Deepen fold crease shadows & lift raised crests so crumpled pillow & bandage folds read crisply under firelight
            float crease = smoothstep(0.07, 0.50, luma);
            vec3 tint = mix(vec3(0.84, 0.74, 0.56), vec3(1.16, 1.07, 0.87), crease);
            vec3 khaki = muted * tint * mix(0.28, 1.46, crease);
            // Readable ancient hand-loomed Egyptian flax linen weave: crisp over-under warp/weft threads, fine micro-fibers, slubs, frayed bandage selvedge & myrrh/bitumen fold staining (S11 / T144 / T160)
            vec2 lPos = vMummyLocalPos.xz;
            vec2 wGridC = lPos * 132.0;
            vec2 wCellC = floor(wGridC);
            vec2 wTfC = abs(fract(wGridC) * 2.0 - 1.0);
            float wCheck = mod(wCellC.x + wCellC.y, 2.0);
            float weaveOver = mix(wTfC.x, wTfC.y, wCheck);
            float weaveGap = min(wTfC.x, wTfC.y);
            float weaveCoarse = weaveOver * 0.72 + weaveGap * 0.28;
            vec2 wGridF = lPos * 275.0;
            vec2 wTfF = abs(fract(wGridF) * 2.0 - 1.0);
            float weaveFine = 0.5 * (wTfF.x + wTfF.y);
            float warpWeft = weaveCoarse * 0.70 + weaveFine * 0.30;
            float slubX = abs(fract(lPos.x * 52.0 + lPos.y * 4.1) * 2.0 - 1.0);
            float slubZ = abs(fract(lPos.y * 58.0 - lPos.x * 4.6) * 2.0 - 1.0);
            float slub = 0.5 * (slubX + slubZ);
            // Organic ancient myrrh/bitumen embalming-resin staining concentrated in recessed folds & age-spotted pockets
            float mottle = 0.5 + 0.5 * sin(lPos.x * 13.7 + sin(lPos.y * 11.3) * 1.4) * cos(lPos.y * 15.1 - lPos.x * 8.4);
            float resinPool = (1.0 - smoothstep(0.08, 0.58, crease)) * smoothstep(0.24, 0.80, 1.0 - mottle);
            vec3 resinTint = mix(vec3(1.0), vec3(0.48, 0.35, 0.22), resinPool * 0.76);
            float ageStain = mix(0.74, 1.12, smoothstep(0.18, 0.82, mottle));
            // Overlapping funerary linen bandage strip edges with deeper cast shadow on the recessed side & bleached frayed-linen selvedge rim
            float stripCoord = (lPos.y * 0.92 + lPos.x * 0.39) * 11.8 + 0.18 * sin(lPos.x * 18.0 + lPos.y * 9.0);
            float stripPhase = fract(stripCoord);
            float stripSeamShadow = mix(0.44, 1.08, smoothstep(0.0, 0.14, stripPhase))
                                  * mix(1.0, 0.62, smoothstep(0.84, 1.0, stripPhase));
            float stripEdgeLift = smoothstep(0.08, 0.17, stripPhase) * (1.0 - smoothstep(0.17, 0.32, stripPhase));
            float fray = abs(fract(lPos.x * 180.0 - lPos.y * 145.0) * 2.0 - 1.0);
            float stripTone = 0.85 + 0.28 * fract(sin(floor(stripCoord) * 19.37) * 437.5);
            khaki *= resinTint * (0.68 + 0.52 * warpWeft) * (0.82 + 0.30 * slub) * stripSeamShadow * stripTone * ageStain;
            // Dusty sandy-parchment dry-brush lift on raised fold crests, over-under thread crowns, and frayed overlapping bandage rims
            khaki += vec3(0.068, 0.058, 0.041) * (smoothstep(0.36, 0.86, crease) * (0.42 + 0.58 * weaveCoarse) + 0.68 * stripEdgeLift * (0.40 + 0.60 * fray) * (0.45 + 0.55 * crease));
            // Subtle recessed cradle AO hugging the headdress and temples of the gold mask
            if (vMummyLocalPos.z < -0.78 && vMummyLocalPos.z > -1.24 && abs(vMummyLocalPos.x) < 0.24) {
              vec2 hOff = vec2(vMummyLocalPos.x * 1.18, (vMummyLocalPos.z + 0.98) * 0.92);
              float hRad = length(hOff);
              float hT = (hRad - 0.145) / 0.045;
              float headAo = clamp(1.0 - 0.34 * exp(-(hT * hT)), 0.66, 1.0);
              khaki *= headAo;
            }
            // Deeper contact & fold shadow along the curved hem where the beaded broad collar rests on the burial shroud (Re-Judge 156 Gap #3 / T84)
            if (vMummyLocalPos.z > -0.88 && vMummyLocalPos.z < -0.50 && abs(vMummyLocalPos.x) < 0.28) {
              vec2 cOff = vec2(vMummyLocalPos.x * 1.04, (vMummyLocalPos.z + 0.84) * 1.06);
              float cRad = length(cOff);
              float cT = (cRad - 0.185) / 0.042;
              float cHem = exp(-(cT * cT)) * smoothstep(-0.88, -0.80, vMummyLocalPos.z);
              float cUnder = (1.0 - smoothstep(0.155, 0.225, cRad)) * smoothstep(-0.88, -0.80, vMummyLocalPos.z);
              float foldBoost = mix(1.32, 0.78, crease);
              float collarAo = clamp(1.0 - (0.50 * cHem + 0.24 * cUnder) * foldBoost, 0.34, 1.0);
              khaki *= collarAo;
            }
            // Grounded contact shadow beneath the two flanking dried lotus-petal funerary garlands (T88)
            if (vMummyLocalPos.z > -0.94 && vMummyLocalPos.z < -0.22 && abs(vMummyLocalPos.x) > 0.11 && abs(vMummyLocalPos.x) < 0.25) {
              float gT = clamp((vMummyLocalPos.z + 0.91) / 0.65, 0.0, 1.0);
              float gSide = vMummyLocalPos.x < 0.0 ? -1.0 : 1.0;
              float gCenter = gSide * (0.156 + 0.036 * sin(gT * 3.14159 * 0.85)) + 0.011 * sin(gT * 3.14159 * 3.4 + gSide * 0.7);
              float gDist = abs(vMummyLocalPos.x - gCenter);
              float gEnd = smoothstep(-0.94, -0.88, vMummyLocalPos.z) * (1.0 - smoothstep(-0.28, -0.22, vMummyLocalPos.z));
              float gDt = gDist / 0.028;
              float gAo = clamp(1.0 - 0.44 * exp(-(gDt * gDt)) * gEnd, 0.56, 1.0);
              khaki *= gAo;
            }
            // Grounded contact shadow beneath the two draped lapis/gold beaded chest necklace strands (S11 / T132)
            if (vMummyLocalPos.z > -0.70 && vMummyLocalPos.z < -0.40 && abs(vMummyLocalPos.x) < 0.19) {
              float nx0 = vMummyLocalPos.x / 0.165;
              float nz0 = -0.66 + 0.11 * max(0.0, 1.0 - nx0 * nx0);
              float nd0 = abs(vMummyLocalPos.z - nz0) / 0.011;
              float nx1 = vMummyLocalPos.x / 0.175;
              float nz1 = -0.58 + 0.14 * max(0.0, 1.0 - nx1 * nx1);
              float nd1 = abs(vMummyLocalPos.z - nz1) / 0.011;
              float nEnv0 = 1.0 - smoothstep(0.155, 0.175, abs(vMummyLocalPos.x));
              float nEnv1 = 1.0 - smoothstep(0.165, 0.185, abs(vMummyLocalPos.x));
              float nShadow = max(exp(-(nd0 * nd0)) * nEnv0, exp(-(nd1 * nd1)) * nEnv1);
              khaki *= clamp(1.0 - 0.52 * nShadow, 0.48, 1.0);
            }
            diffuseColor.rgb = max(khaki, vec3(0.0));
          }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = max(roughnessFactor, 0.92);`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          {
            // Subtle warm grazing flax-nap sheen on raised linen folds (T160)
            float _linenNdotV = clamp(abs(dot(normal, geometryViewDir)), 0.0, 1.0);
            float _linenRim = (1.0 - _linenNdotV);
            float _linenFuzz = _linenRim * _linenRim * (1.0 - _linenNdotV * 0.5);
            vec2 _lfP = vMummyLocalPos.xz * 132.0;
            float _lfThread = 0.65 + 0.35 * max(abs(fract(_lfP.x) * 2.0 - 1.0), abs(fract(_lfP.y) * 2.0 - 1.0));
            reflectedLight.indirectDiffuse += vec3(0.036, 0.025, 0.014) * _linenFuzz * _lfThread;
          }`,
        );
    };
}

/**
 * Puts a loaded model into the burial unit's group at its origin and hides the stand-in meshes it replaces.
 */
export function mountBurialProp(
  id: BurialPropId,
  burialGroup: THREE.Object3D,
  model: THREE.Object3D,
  material: THREE.Material,
): THREE.Mesh[] {
  for (const name of BURIAL_PROP_REPLACES[id]) {
    const standIn = burialGroup.getObjectByName(name);
    if (standIn) {
      standIn.visible = false;
      standIn.removeFromParent();
    }
  }
  const meshes: THREE.Mesh[] = [];
  model.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.material = material;
      mesh.castShadow = id === 'mummy';
      mesh.receiveShadow = id === 'mummy';
      meshes.push(mesh);
    }
  });
  const origin = BURIAL_PROP_ORIGIN[id];
  model.name = BURIAL_PROP_LOADED_NAME[id];
  model.position.set(origin[0], origin[1], origin[2]);
  const propPartId = id === 'mummy' ? 'burial.wrapped-body' : 'burial.dark-heaps-of-small-pieces-beside-the-platform';
  const propStandIn = isPartStandIn(propPartId);
  model.userData = { ...model.userData, partId: propPartId, isStandIn: propStandIn, standin: propStandIn, kind: 'hero_prop', inWork: true };
  burialGroup.add(model);
  return meshes;
}

async function loadMap(loader: THREE.TextureLoader, url: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
  const tex = await loader.loadAsync(url);
  tex.colorSpace = colorSpace;
  tex.flipY = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  return tex;
}

export interface LoadedBurialProp {
  readonly id: BurialPropId;
  readonly root: THREE.Object3D;
  readonly meshes: readonly THREE.Mesh[];
  readonly material: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

export interface LoadedBurialMummyProps {
  readonly mummy: LoadedBurialProp;
  readonly treasurePiles: LoadedBurialProp;
  readonly garlands: LoadedBurialGarlands;
  readonly dispose: () => void;
}

async function loadBurialProp(
  id: BurialPropId,
  burialGroup: THREE.Object3D,
  baseUrl: string,
  fireLitUniform?: { value: number },
): Promise<LoadedBurialProp> {
  const files = BURIAL_PROP_FILES[id];
  const urls = baseUrl === BURIAL_MUMMY_BASE_URL
    ? BURIAL_PROP_URLS[id]
    : {
        model: `${baseUrl}/${files.model}`,
        albedo: `${baseUrl}/${files.albedo}`,
        normal: `${baseUrl}/${files.normal}`,
        orm: `${baseUrl}/${files.orm}`,
      };
  const texLoader = new THREE.TextureLoader();
  const [gltf, albedo, normal, orm] = await Promise.all([
    new GLTFLoader().loadAsync(urls.model),
    loadMap(texLoader, urls.albedo, THREE.SRGBColorSpace),
    loadMap(texLoader, urls.normal, THREE.NoColorSpace),
    loadMap(texLoader, urls.orm, THREE.NoColorSpace),
  ]);
  const material = createBurialPropMaterial(id, { albedo, normal, orm }, fireLitUniform);
  const root = gltf.scene;
  const meshes = mountBurialProp(id, burialGroup, root, material);
  for (const mesh of meshes) {
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
  }
  const extraDisposables: Array<{ dispose(): void }> = [];
  if (id === 'mummy') {
    const adornments = await loadMummyPillowAndNecklaces(
      baseUrl,
      material,
      extraDisposables,
    );
    root.add(adornments);
  }
  const dispose = (): void => {
    burialGroup.remove(root);
    for (const mesh of meshes) {
      mesh.geometry.dispose();
    }
    for (const d of extraDisposables) {
      d.dispose();
    }
    material.dispose();
    albedo.dispose();
    normal.dispose();
    orm.dispose();
  };
  return { id, root, meshes, material, dispose };
}

/**
 * Loads the baked crumpled antique linen pillow bolster and draped lapis/turquoise/antique-gold
 * beaded chest necklaces from `public/assets/burial/mummy/mummy_pillow_necklaces.glb` + baked
 * 4-quadrant WebP PBR maps (`mummy_beads_albedo.webp`, `mummy_beads_orm.webp`). Local coordinates
 * match BURIAL_MUMMY_ORIGIN.
 */
async function loadMummyPillowAndNecklaces(
  baseUrl: string,
  linenMat: THREE.MeshStandardMaterial,
  disposables: Array<{ dispose(): void }>,
): Promise<THREE.Group> {
  const urls = baseUrl === BURIAL_MUMMY_BASE_URL
    ? BURIAL_MUMMY_PILLOW_NECKLACES_URLS
    : {
        model: `${baseUrl}/mummy_pillow_necklaces.glb`,
        beadsAlbedo: `${baseUrl}/mummy_beads_albedo.webp`,
        beadsOrm: `${baseUrl}/mummy_beads_orm.webp`,
      };
  const texLoader = new THREE.TextureLoader();
  const [gltf, beadsAlbedo, beadsOrm] = await Promise.all([
    new GLTFLoader().loadAsync(urls.model),
    loadMap(texLoader, urls.beadsAlbedo, THREE.SRGBColorSpace),
    loadMap(texLoader, urls.beadsOrm, THREE.NoColorSpace),
  ]);
  beadsAlbedo.flipY = false;
  beadsOrm.flipY = false;
  beadsAlbedo.needsUpdate = true;
  beadsOrm.needsUpdate = true;

  const beadsMat = new THREE.MeshStandardMaterial({
    name: 'burial_mummy_necklaces_pbr',
    map: beadsAlbedo,
    roughnessMap: beadsOrm,
    metalnessMap: beadsOrm,
    aoMap: beadsOrm,
    aoMapIntensity: 0.65,
    roughness: 1.0,
    metalness: 1.0,
  });
  disposables.push(beadsAlbedo, beadsOrm, beadsMat);

  const g = new THREE.Group();
  g.name = 'burial_mummy_garlands_and_beads';
  g.userData = { unit: 'burial', areaId: '8', partId: 'burial.wrapped-body', isStandIn: false, standin: false };

  gltf.scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const isPillow = obj.name === 'burial_mummy_crumpled_pillow';
    obj.material = isPillow ? linenMat : beadsMat;
    obj.castShadow = isPillow;
    obj.receiveShadow = true;
    obj.userData = { unit: 'burial', areaId: '8', partId: 'burial.wrapped-body', isStandIn: false, standin: false };
    obj.geometry.computeBoundingBox();
    obj.geometry.computeBoundingSphere();
    disposables.push(obj.geometry);
  });
  g.add(gltf.scene);
  return g;
}

/** Loads the mummy, offering mounds, and standalone dried flower garlands (browser only; needs fetch and images). */
export async function loadBurialMummyProps(
  burialGroup: THREE.Object3D,
  options: { readonly baseUrl?: string; readonly fireLitUniform?: { value: number } } = {},
): Promise<LoadedBurialMummyProps> {
  const baseUrl = options.baseUrl ?? BURIAL_MUMMY_BASE_URL;
  const [mummy, treasurePiles, garlands] = await Promise.all([
    loadBurialProp('mummy', burialGroup, baseUrl, options.fireLitUniform),
    loadBurialProp('treasure_piles', burialGroup, baseUrl, options.fireLitUniform),
    loadBurialGarlands(burialGroup),
  ]);
  return {
    mummy,
    treasurePiles,
    garlands,
    dispose: (): void => {
      mummy.dispose();
      treasurePiles.dispose();
      garlands.dispose();
    },
  };
}
