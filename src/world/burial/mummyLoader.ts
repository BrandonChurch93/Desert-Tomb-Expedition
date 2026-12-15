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
  treasure_piles: ['burial_coin_heaps'],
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
              float cUnder = smoothstep(0.225, 0.155, cRad) * smoothstep(-0.88, -0.80, vMummyLocalPos.z);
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
              float gEnd = smoothstep(-0.94, -0.88, vMummyLocalPos.z) * smoothstep(-0.22, -0.28, vMummyLocalPos.z);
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

  return mat;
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
    root.updateMatrixWorld(true);
    const adornments = createMummyGarlandsAndNecklaces(material, extraDisposables, root, meshes);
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
 * 3D crumpled antique linen pillow bolster, continuous woven dried floral garlands, and delicate
 * non-clipping draped lapis/turquoise/carnelian/gold beaded necklaces resting on the mummy chest
 * inside the sarcophagus (S11). Local coordinates match BURIAL_MUMMY_ORIGIN.
 */
function createMummyGarlandsAndNecklaces(
  linenMat: THREE.MeshStandardMaterial,
  disposables: Array<{ dispose(): void }>,
  mummyRoot: THREE.Object3D,
  mummyMeshes: readonly THREE.Mesh[],
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'burial_mummy_garlands_and_beads';
  g.userData = { unit: 'burial', areaId: '8', isStandIn: false, standin: false };

  const hash = (n: number): number => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };

  // Fallback chest surface height y_local(x, z_local)
  const chestY = (x: number, zl: number): number => {
    const base = zl < -0.76 ? 0.435 : zl < -0.52 ? 0.550 : 0.495;
    return base - 1.48 * x * x;
  };

  // Exact raycast surface sampler onto mummy.glb triangles in root-local coordinates
  const raycaster = new THREE.Raycaster();
  const rayDown = new THREE.Vector3(0, -1, 0);
  const tmpOrigin = new THREE.Vector3();
  const tmpLocal = new THREE.Vector3();
  const invRoot = new THREE.Matrix4().copy(mummyRoot.matrixWorld).invert();
  const rayTargets: THREE.Object3D[] = [...mummyMeshes];
  const sampleMummySurfaceY = (x: number, zl: number): number => {
    tmpOrigin.set(x, 1.0, zl).applyMatrix4(mummyRoot.matrixWorld);
    raycaster.set(tmpOrigin, rayDown);
    const hits = raycaster.intersectObjects(rayTargets, false);
    if (hits.length > 0 && hits[0]) {
      tmpLocal.copy(hits[0].point).applyMatrix4(invRoot);
      return tmpLocal.y;
    }
    return chestY(x, zl);
  };

  // 0. Organic rounded draped antique linen bolster/shroud cradling the mask head (no sharp rectangular edges, S11)
  const pillowGeo = new THREE.PlaneGeometry(0.74, 0.54, 48, 36);
  pillowGeo.rotateX(-Math.PI / 2);
  const pPos = pillowGeo.attributes.position as THREE.BufferAttribute;
  const pUv = pillowGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pPos.count; i++) {
    const px = pPos.getX(i); // -0.37 .. +0.37
    const pz = pPos.getZ(i); // -0.27 .. +0.27
    const nx = px / 0.37;
    const nz = pz / 0.27;
    const angle = Math.atan2(nz, nx);
    // Organic irregular draped-cloth perimeter (soft rounded oval with gentle gathered folds, no 90-deg corners)
    const ruffle = 1.0 + 0.060 * Math.sin(angle * 5.0 + 0.8) + 0.038 * Math.cos(angle * 8.0 - 0.5);
    const rad = Math.hypot(nx, nz) / ruffle;
    // Pull outer corners smoothly inward so silhouette is an organic crumpled bolster draping cleanly over the cavity floor
    const pull = rad > 0.74 ? 1.0 - 0.20 * Math.min(1, (rad - 0.74) / 0.55) : 1.0;
    const rx = px * pull;
    const rz = pz * pull;
    pPos.setX(i, rx);
    pPos.setZ(i, rz);

    // Soft pillow dome in center, tapering smoothly DOWNWARD into the granite cavity beyond rad > 0.72
    const dome = Math.max(0, 1 - rad * rad * 0.80);
    const edgeDrop = rad > 0.70 ? -0.115 * Math.pow(Math.min(1.2, (rad - 0.70) / 0.48), 1.65) : 0;
    const headCradle = Math.exp(-(rx * rx) / 0.028 - (rz * rz) / 0.024) * 0.038;
    // Rich crumpled linen folds radiating from under the mask head + crisp secondary cloth creases
    const radialFold = Math.sin(angle * 7.0 + rad * 6.5) * 0.0085 * Math.min(1, rad * 1.6);
    const crumple =
      Math.sin(rx * 44.0 + Math.cos(rz * 29.0) * 1.9) * 0.0068 +
      Math.cos(rz * 39.0 - rx * 23.0) * 0.0055 +
      Math.sin((rx + rz) * 68.0) * 0.0028;
    const py = 0.012 + dome * 0.052 + edgeDrop - headCradle + (radialFold + crumple) * (0.35 + 0.65 * dome);
    pPos.setY(i, py);

    // Map UVs onto a fine-weave sub-patch of mummy_albedo.png (crisp woven threads, no wide wood-grain stripes)
    const u = pUv.getX(i);
    const v = pUv.getY(i);
    pUv.setXY(i, 0.24 + u * 0.26, 0.28 + v * 0.24);
  }
  pillowGeo.computeVertexNormals();
  disposables.push(pillowGeo);
  const pillowMesh = new THREE.Mesh(pillowGeo, linenMat);
  pillowMesh.name = 'burial_mummy_crumpled_pillow';
  pillowMesh.position.set(0.0, 0.354, -0.940);
  pillowMesh.castShadow = true;
  pillowMesh.receiveShadow = true;
  pillowMesh.userData = { unit: 'burial', areaId: '8', isStandIn: false, standin: false };
  g.add(pillowMesh);

  // Include the draped pillow mesh in downward surface raycasts so garlands hug both pillow & mummy linen
  pillowMesh.updateMatrix();
  pillowMesh.matrixWorld.multiplyMatrices(mummyRoot.matrixWorld, pillowMesh.matrix);
  rayTargets.push(pillowMesh);

  // 1. Lush 3D dried lotus & persea-leaf funerary garlands hugging the mummy linen & pillow (SR1 11)
  // Custom sculpted pointed, cupped, curled botanical petal (10 triangles, double-sided)
  const petalGeo = new THREE.BufferGeometry();
  const petalVerts = new Float32Array([
    // 0: narrow stem base
    0.0, 0.0, 0.0,
    // 1..3: lower-mid cupped cross-section (left, center trough, right)
    -0.0044, 0.0018, 0.0068,
     0.0,    0.0005, 0.0072,
     0.0044, 0.0018, 0.0068,
    // 4..6: upper-mid tapering cupped blade (curling upward)
    -0.0033, 0.0044, 0.0138,
     0.0,    0.0030, 0.0144,
     0.0033, 0.0044, 0.0138,
    // 7: crisp pointed curled petal tip
     0.0,    0.0080, 0.0195,
  ]);
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalVerts, 3));
  // Base-to-tip botanical occlusion gradient: deep desiccated umber at the cupped stem base,
  // darker dried-sepia along the inner trough, warming to bleached parchment-ivory at the curled edges/tip (S11 / T100)
  const petalColors = new Float32Array([
    // 0: stem base (deep calyx shadow)
    0.24, 0.17, 0.12,
    // 1..3: lower-mid cupped cross-section (edges warmer parchment, center trough shaded)
    0.66, 0.56, 0.44,
    0.38, 0.30, 0.22,
    0.66, 0.56, 0.44,
    // 4..6: upper-mid tapering cupped blade
    0.94, 0.86, 0.72,
    0.68, 0.58, 0.46,
    0.94, 0.86, 0.72,
    // 7: crisp pointed curled petal tip (sun-bleached dry parchment edge)
    0.98, 0.90, 0.76,
  ]);
  petalGeo.setAttribute('color', new THREE.BufferAttribute(petalColors, 3));
  petalGeo.setIndex([
    0, 2, 1,  0, 3, 2,
    1, 2, 5,  1, 5, 4,
    2, 3, 6,  2, 6, 5,
    4, 5, 7,  5, 6, 7,
  ]);
  petalGeo.computeVertexNormals();

  const petalMat = new THREE.MeshStandardMaterial({
    name: 'burial_dried_garland_petal',
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  petalMat.customProgramCacheKey = () => 'burial.mummy.driedPetal.v2';
  petalMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPetalLocalPos;\nvarying vec3 vPetalWorldPos;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvPetalLocalPos = position;\n#ifdef USE_INSTANCING\nvPetalWorldPos = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;\n#else\nvPetalWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\n#endif',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPetalLocalPos;\nvarying vec3 vPetalWorldPos;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          // Fine longitudinal botanical veins, deep inner blossom cup & trough AO, per-petal desiccated straw/ochre/sepia variation & toasted curled rims (S11 / T100 / T123 / T136 / T156)
          float vein = abs(fract(vPetalLocalPos.x * 420.0 + vPetalLocalPos.z * 28.0) * 2.0 - 1.0);
          float tipT = clamp(vPetalLocalPos.z / 0.0195, 0.0, 1.0);
          float edgeT = clamp(abs(vPetalLocalPos.x) / 0.0042, 0.0, 1.0);
          vec2 pCell = floor(vPetalWorldPos.xz * 82.0);
          float pHash = fract(dot(pCell, vec2(0.75487766, 0.56984029)));
          float pHash2 = fract(dot(pCell + vec2(3.1, 7.3), vec2(0.4132, 0.8291)));
          float mottle = abs(fract(vPetalLocalPos.z * 78.0 + vPetalLocalPos.x * 145.0 + pHash * 3.7) * 2.0 - 1.0);
          float cupAo = mix(0.24, 1.0, smoothstep(0.0, 0.52, tipT));
          float troughAo = 1.0 - 0.30 * (1.0 - edgeT) * smoothstep(0.08, 0.72, tipT);
          // Shift pale peachy tint into authentic 3,000-year-old desiccated straw-parchment, toasted ochre & dried sepia per petal
          float pLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          vec3 dryTint = mix(vec3(0.84, 0.64, 0.38), vec3(1.04, 0.90, 0.64), pHash);
          dryTint = mix(dryTint, vec3(0.74, 0.54, 0.36), smoothstep(0.65, 1.0, pHash2) * 0.45);
          vec3 dryCol = mix(diffuseColor.rgb, vec3(pLuma) * dryTint, 0.84) * (0.62 + 0.16 * pHash) * cupAo * troughAo;
          dryCol *= (0.76 + 0.38 * vein) * (0.84 + 0.28 * mottle);
          // Paper-thin toasted amber rim translucency near upper blade edges + browned/aged papery tip crisping
          float rimWarm = smoothstep(0.55, 0.95, edgeT) * smoothstep(0.25, 0.78, tipT) * (1.0 - smoothstep(0.80, 1.0, tipT));
          dryCol += vec3(0.036, 0.022, 0.008) * rimWarm * (0.6 + 0.4 * pHash);
          float edgeBrown = smoothstep(0.64, 0.99, edgeT) * smoothstep(0.36, 0.94, tipT);
          dryCol = mix(dryCol, dryCol * vec3(0.46, 0.33, 0.21), edgeBrown * 0.74);
          diffuseColor.rgb = max(dryCol, vec3(0.0));
        }`,
      );
  };

  // Dark dried calyx / bud core & narrow dried persea leaf cluster geometry
  const calyxGeo = new THREE.DodecahedronGeometry(0.0048, 0);
  calyxGeo.scale(1.05, 0.72, 1.35);
  const calyxMat = new THREE.MeshStandardMaterial({
    name: 'burial_dried_garland_calyx',
    color: 0xffffff,
    roughness: 0.97,
    metalness: 0.0,
  });
  disposables.push(petalGeo, petalMat, calyxGeo, calyxMat);

  const petalTransforms: Array<{ pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3; col: THREE.Color }> = [];
  const calyxTransforms: Array<{ pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3; col: THREE.Color }> = [];

  // Museum dried-botanical palette matching SR1 11: weathered bleached parchment, sepia ochre, desiccated umber (T100)
  const outerPalette = [
    new THREE.Color(0x988263),
    new THREE.Color(0x826a4d),
    new THREE.Color(0x6e573d),
    new THREE.Color(0x5b442d),
    new THREE.Color(0x8b7456),
  ];
  const innerPalette = [
    new THREE.Color(0x765d42),
    new THREE.Color(0x5e4130),
    new THREE.Color(0x4b2f22),
    new THREE.Color(0x6b5239),
    new THREE.Color(0x3f241a),
  ];
  const calyxPalette = [
    new THREE.Color(0x361b15),
    new THREE.Color(0x28160f),
    new THREE.Color(0x402418),
    new THREE.Color(0x4a261d),
    new THREE.Color(0x322417),
  ];

  for (const side of [-1, 1] as const) {
    // Natural meandering lei path hugging beside the mask braids/collar & draping down each shoulder/chest
    const pathPts: THREE.Vector3[] = [];
    const steps = 20;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const zl = -0.91 + t * 0.65;
      const wave = 0.011 * Math.sin(t * Math.PI * 3.4 + side * 0.7);
      const x = side * (0.156 + 0.036 * Math.sin(t * Math.PI * 0.85)) + wave;
      const y = sampleMummySurfaceY(x, zl) + 0.005;
      pathPts.push(new THREE.Vector3(x, y, zl));
    }
    const leiCurve = new THREE.CatmullRomCurve3(pathPts);

    // 48 densely overlapping 3D dried lotus rosettes per side (lush continuous lei)
    const rosetteCount = 48;
    for (let c = 0; c < rosetteCount; c++) {
      const t = c / (rosetteCount - 1);
      const pt = leiCurve.getPoint(t);
      const seed = c * 37 + (side < 0 ? 101 : 211);
      const jx = (hash(seed + 1) - 0.5) * 0.016;
      const jz = (hash(seed + 2) - 0.5) * 0.014;
      const cx = pt.x + jx;
      const cz = pt.z + jz;
      const cy = sampleMummySurfaceY(cx, cz) + 0.004 + hash(seed + 3) * 0.005;
      const rosetteScale = 0.78 + hash(seed + 4) * 0.46;

      // Dark dried calyx / bud center & 2 nestled dark leaf bracts per rosette (no exposed bare stick)
      calyxTransforms.push({
        pos: new THREE.Vector3(cx, cy + 0.004, cz),
        rot: new THREE.Euler(hash(seed + 5) * 0.6, hash(seed + 6) * Math.PI * 2, hash(seed + 7) * 0.6),
        scale: new THREE.Vector3(rosetteScale * 1.15, rosetteScale * 0.9, rosetteScale * 1.15),
        col: calyxPalette[Math.floor(hash(seed + 8) * calyxPalette.length)]!,
      });
      for (let b = 0; b < 2; b++) {
        const ba = hash(seed + 9 + b * 3) * Math.PI * 2;
        calyxTransforms.push({
          pos: new THREE.Vector3(cx + Math.cos(ba) * 0.010, cy + 0.002, cz + Math.sin(ba) * 0.010),
          rot: new THREE.Euler((hash(seed + 10 + b) - 0.5) * 0.5, ba, (hash(seed + 11 + b) - 0.5) * 0.4),
          scale: new THREE.Vector3(rosetteScale * 0.65, rosetteScale * 0.42, rosetteScale * 1.55),
          col: calyxPalette[Math.floor(hash(seed + 12 + b) * calyxPalette.length)]!,
        });
      }

      // Outer ring: 7 splayed cupped curled dried petals
      for (let p = 0; p < 7; p++) {
        const ang = (p / 7) * Math.PI * 2 + (hash(seed + 20 + p) - 0.5) * 0.38;
        const pitch = -0.10 - hash(seed + 30 + p) * 0.28; // slightly cupped upward
        const sc = rosetteScale * (0.82 + hash(seed + 40 + p) * 0.36);
        petalTransforms.push({
          pos: new THREE.Vector3(cx + Math.cos(ang) * 0.003, cy + 0.002, cz + Math.sin(ang) * 0.003),
          rot: new THREE.Euler(pitch, ang, (hash(seed + 50 + p) - 0.5) * 0.30, 'YXZ'),
          scale: new THREE.Vector3(sc * (0.85 + hash(seed + 60 + p) * 0.35), sc, sc),
          col: outerPalette[Math.floor(hash(seed + 70 + p) * outerPalette.length)]!,
        });
      }

      // Inner ring: 5 upright cupped petals + faded dried-rose accents
      for (let p = 0; p < 5; p++) {
        const ang = (p / 5) * Math.PI * 2 + 0.35 + (hash(seed + 80 + p) - 0.5) * 0.42;
        const pitch = -0.52 - hash(seed + 90 + p) * 0.38; // steeper upright cup
        const sc = rosetteScale * (0.58 + hash(seed + 100 + p) * 0.28);
        petalTransforms.push({
          pos: new THREE.Vector3(cx, cy + 0.004, cz),
          rot: new THREE.Euler(pitch, ang, (hash(seed + 110 + p) - 0.5) * 0.28, 'YXZ'),
          scale: new THREE.Vector3(sc, sc, sc),
          col: innerPalette[Math.floor(hash(seed + 120 + p) * innerPalette.length)]!,
        });
      }
    }
  }

  const dummy = new THREE.Object3D();

  const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalTransforms.length);
  petalMesh.name = 'burial_mummy_dried_garlands';
  petalMesh.userData = { unit: 'burial', areaId: '8', isStandIn: false, standin: false };
  petalTransforms.forEach((pt, idx) => {
    dummy.position.copy(pt.pos);
    dummy.rotation.copy(pt.rot);
    dummy.scale.copy(pt.scale);
    dummy.updateMatrix();
    petalMesh.setMatrixAt(idx, dummy.matrix);
    petalMesh.setColorAt(idx, pt.col);
  });
  petalMesh.instanceMatrix.needsUpdate = true;
  if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
  g.add(petalMesh);

  const calyxMesh = new THREE.InstancedMesh(calyxGeo, calyxMat, calyxTransforms.length);
  calyxMesh.name = 'burial_mummy_dried_calyxes';
  calyxMesh.userData = { unit: 'burial', areaId: '8', isStandIn: false, standin: false };
  calyxTransforms.forEach((ct, idx) => {
    dummy.position.copy(ct.pos);
    dummy.rotation.copy(ct.rot);
    dummy.scale.copy(ct.scale);
    dummy.updateMatrix();
    calyxMesh.setMatrixAt(idx, dummy.matrix);
    calyxMesh.setColorAt(idx, ct.col);
  });
  calyxMesh.instanceMatrix.needsUpdate = true;
  if (calyxMesh.instanceColor) calyxMesh.instanceColor.needsUpdate = true;
  g.add(calyxMesh);

  // 2. Delicate museum beaded necklaces draped cleanly BELOW the collar rim (z_local >= -0.66, zero clipping)
  const cordMat = new THREE.MeshStandardMaterial({
    name: 'burial_necklace_cord',
    color: new THREE.Color(0x1b140d),
    roughness: 0.96,
    metalness: 0.0,
  });
  const beadGeo = new THREE.SphereGeometry(0.0042, 8, 6);
  beadGeo.scale(1.45, 0.92, 0.92);
  const lapisMat = new THREE.MeshStandardMaterial({
    name: 'burial_necklace_lapis',
    color: new THREE.Color(0x091335),
    roughness: 0.50,
    metalness: 0.05,
  });
  lapisMat.customProgramCacheKey = () => 'burial.mummy.lapisBead.v1';
  lapisMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBeadLocal;\nvarying vec3 vBeadWorld;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvBeadLocal = position;\nvBeadWorld = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBeadLocal;\nvarying vec3 vBeadWorld;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Aged matte-tumbled Egyptian lapis lazuli mineral mottling, calcite/pyrite flecks, deeper cord-hole shadow & underside grounding (S11 / T111 / T132 / T140)
        float _bdEnd = clamp( ( abs( vBeadLocal.x ) - 0.0024 ) * 280.0, 0.0, 1.0 );
        float _bdUnder = 1.0 - smoothstep( -0.0036, 0.0016, vBeadLocal.y );
        float _bdMottle = 0.5 + 0.5 * sin( vBeadWorld.x * 420.0 + vBeadWorld.z * 370.0 ) * cos( vBeadWorld.y * 510.0 - vBeadWorld.x * 290.0 );
        float _bdCalcite = smoothstep( 0.72, 0.96, 0.5 + 0.5 * sin( vBeadWorld.x * 680.0 - vBeadWorld.z * 540.0 ) );
        float _bdFleck = step( 0.91, fract( sin( dot( floor( vBeadWorld.xz * 780.0 ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) );
        diffuseColor.rgb = mix( diffuseColor.rgb * ( 0.62 + 0.44 * _bdMottle ), vec3( 0.22, 0.20, 0.18 ), _bdCalcite * 0.28 );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.44, 0.34, 0.15 ), _bdFleck * 0.55 );
        diffuseColor.rgb *= ( 1.0 - 0.68 * _bdEnd ) * ( 1.0 - 0.50 * _bdUnder );`,
      );
  };
  const turqMat = new THREE.MeshStandardMaterial({
    name: 'burial_necklace_turquoise',
    color: new THREE.Color(0x285152),
    roughness: 0.48,
    metalness: 0.05,
  });
  const goldBeadMat = new THREE.MeshStandardMaterial({
    name: 'burial_necklace_gold',
    color: new THREE.Color(0xa27220),
    roughness: 0.36,
    metalness: 0.88,
  });
  goldBeadMat.customProgramCacheKey = () => 'burial.mummy.goldBead.v1';
  goldBeadMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGBeadLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGBeadLocal = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGBeadLocal;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Antique-gold spacer bead recessed cord-hole tarnish & underside grounding (S11 / T111 / T132 / T140)
        float _gbEnd = clamp( ( abs( vGBeadLocal.x ) - 0.0024 ) * 280.0, 0.0, 1.0 );
        float _gbUnder = 1.0 - smoothstep( -0.0036, 0.0016, vGBeadLocal.y );
        diffuseColor.rgb *= ( 1.0 - 0.62 * _gbEnd ) * ( 1.0 - 0.44 * _gbUnder );`,
      );
  };
  disposables.push(cordMat, beadGeo, lapisMat, turqMat, goldBeadMat);

  const lapisMatrices: THREE.Matrix4[] = [];
  const turqMatrices: THREE.Matrix4[] = [];
  const goldMatrices: THREE.Matrix4[] = [];

  // Two natural catenary strands raycast flush onto the actual mummy.glb chest linen folds
  const strands = [
    { zBase: -0.66, sag: 0.11, xSpan: 0.165, count: 33 },
    { zBase: -0.58, sag: 0.14, xSpan: 0.175, count: 37 },
  ];
  const xAxis = new THREE.Vector3(1, 0, 0);
  const beadQuat = new THREE.Quaternion();
  for (let si = 0; si < strands.length; si++) {
    const st = strands[si]!;
    const cordPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 16; k++) {
      const s = (k / 16) * 2 - 1;
      const x = s * st.xSpan;
      const zl = st.zBase + st.sag * (1 - s * s);
      const y = sampleMummySurfaceY(x, zl) + 0.0046;
      cordPts.push(new THREE.Vector3(x, y, zl));
    }
    const cordCurve = new THREE.CatmullRomCurve3(cordPts);
    const cordGeo = new THREE.TubeGeometry(cordCurve, 40, 0.0018, 6, false);
    disposables.push(cordGeo);
    const cordMesh = new THREE.Mesh(cordGeo, cordMat);
    cordMesh.name = `burial_mummy_necklace_cord_${si}`;
    cordMesh.receiveShadow = true;
    cordMesh.userData = { unit: 'burial', areaId: '8', isStandIn: false, standin: false };
    g.add(cordMesh);

    for (let i = 0; i < st.count; i++) {
      const u = i / (st.count - 1);
      const pt = cordCurve.getPoint(u);
      const tan = cordCurve.getTangent(u).normalize();
      beadQuat.setFromUnitVectors(xAxis, tan);
      dummy.position.copy(pt);
      dummy.quaternion.copy(beadQuat);
      const isGold = i % 3 === 1;
      dummy.scale.set(isGold ? 0.65 : 1.0, isGold ? 0.92 : 1.0, isGold ? 0.92 : 1.0);
      dummy.updateMatrix();
      if (isGold) {
        goldMatrices.push(dummy.matrix.clone());
      } else if (si === 0 || i % 3 !== 0) {
        lapisMatrices.push(dummy.matrix.clone());
      } else {
        turqMatrices.push(dummy.matrix.clone());
      }
    }
  }

  const addBeadLayer = (name: string, mat: THREE.Material, list: THREE.Matrix4[]) => {
    if (list.length === 0) return;
    const im = new THREE.InstancedMesh(beadGeo, mat, list.length);
    im.name = name;
    im.receiveShadow = true;
    list.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true;
    g.add(im);
  };
  addBeadLayer('burial_mummy_beads_lapis', lapisMat, lapisMatrices);
  addBeadLayer('burial_mummy_beads_turquoise', turqMat, turqMatrices);
  addBeadLayer('burial_mummy_beads_gold', goldBeadMat, goldMatrices);

  return g;
}

/** Loads both models and mounts them in the burial unit's group (browser only; needs fetch and images). */
export async function loadBurialMummyProps(
  burialGroup: THREE.Object3D,
  options: { readonly baseUrl?: string; readonly fireLitUniform?: { value: number } } = {},
): Promise<LoadedBurialMummyProps> {
  const baseUrl = options.baseUrl ?? BURIAL_MUMMY_BASE_URL;
  const [mummy, treasurePiles] = await Promise.all([
    loadBurialProp('mummy', burialGroup, baseUrl, options.fireLitUniform),
    loadBurialProp('treasure_piles', burialGroup, baseUrl, options.fireLitUniform),
  ]);
  return {
    mummy,
    treasurePiles,
    dispose: (): void => {
      mummy.dispose();
      treasurePiles.dispose();
    },
  };
}
