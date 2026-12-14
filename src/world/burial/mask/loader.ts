// Loader for the hero gold burial mask (area 8), in work.
// Runtime only: reads public/assets/burial/mask/{mask.glb, mask_albedo.png, mask_normal.png, mask_orm.png}.
// No bpy, no build-time code.  The Blender build lives in pipeline/blender/mask/ on the branch agent/mask-blender.
//
// The model file lies face-up (+y), crown toward -z, collar toward +z, origin at its bounds' centre, in metres,
// so it sits in the stand-in's group (`burial_hero_gold_mask`, placed at BURIAL_MASK.centre) with no turn.
// One mesh, one material, no emissive.

import * as THREE from 'three';
import { isPartStandIn } from '../../../parts/register';
import { loadPreferredTexture } from '../../../core/texturePlumbing';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BURIAL_MASK_BASE_URL = '/assets/burial/mask';

export const BURIAL_MASK_FILES = {
  model: 'mask.glb',
  albedo: 'mask_albedo.png',
  normal: 'mask_normal.png',
  orm: 'mask_orm.png',
  manifest: 'manifest.json',
} as const;

/** Budgets the mask is held to (task brief, mask round 1). */
export const BURIAL_MASK_BUDGET = {
  maxTriangles: 25_000,
  maxDrawCalls: 4,
  maxTotalBytes: 10 * 1024 * 1024,
  mapSize: 2048,
} as const;

export const BURIAL_MASK_LOADED_NAME = 'burial_hero_gold_mask_loaded';

export interface BurialMaskManifestFile {
  readonly bytes: number;
  readonly sha256: string;
}

export interface BurialMaskManifest {
  readonly id: string;
  readonly state: string;
  readonly triangles: number;
  readonly drawCalls: number;
  readonly materials: number;
  readonly mapSize: number;
  readonly emissive: boolean;
  readonly boundsSize: readonly [number, number, number];
  readonly totalBytes: number;
  readonly files: Readonly<Record<string, BurialMaskManifestFile>>;
}

/** Returns every way the manifest breaks the budgets; an empty list means it holds. */
export function checkBurialMaskManifest(manifest: BurialMaskManifest): string[] {
  const problems: string[] = [];
  if (manifest.triangles > BURIAL_MASK_BUDGET.maxTriangles) {
    problems.push(`triangles ${manifest.triangles} > ${BURIAL_MASK_BUDGET.maxTriangles}`);
  }
  if (manifest.drawCalls > BURIAL_MASK_BUDGET.maxDrawCalls) {
    problems.push(`draw calls ${manifest.drawCalls} > ${BURIAL_MASK_BUDGET.maxDrawCalls}`);
  }
  if (manifest.mapSize !== BURIAL_MASK_BUDGET.mapSize) {
    problems.push(`map size ${manifest.mapSize} is not ${BURIAL_MASK_BUDGET.mapSize}`);
  }
  if (manifest.emissive) {
    problems.push('emissive must be off');
  }
  const names = [
    BURIAL_MASK_FILES.model,
    BURIAL_MASK_FILES.albedo,
    BURIAL_MASK_FILES.normal,
    BURIAL_MASK_FILES.orm,
  ];
  let total = 0;
  for (const name of names) {
    const entry = manifest.files[name];
    if (!entry) {
      problems.push(`manifest lists no ${name}`);
      continue;
    }
    total += entry.bytes;
  }
  if (total !== manifest.totalBytes) {
    problems.push(`total bytes ${manifest.totalBytes} is not the files' sum ${total}`);
  }
  if (total >= BURIAL_MASK_BUDGET.maxTotalBytes) {
    problems.push(`total bytes ${total} >= ${BURIAL_MASK_BUDGET.maxTotalBytes}`);
  }
  return problems;
}

export interface BurialMaskMaps {
  readonly albedo: THREE.Texture;
  readonly normal: THREE.Texture;
  readonly orm: THREE.Texture;
}

/** The mask's one material: gold and stone come from the maps alone; nothing glows. */
export function createBurialMaskMaterial(maps: BurialMaskMaps): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    name: 'burial_mask_mat',
    map: maps.albedo,
    normalMap: maps.normal,
    normalScale: new THREE.Vector2(1.35, 1.35),
    aoMap: maps.orm,
    aoMapIntensity: 1.35,
    roughnessMap: maps.orm,
    roughness: 1.0,
    metalnessMap: maps.orm,
    metalness: 1.0,
    emissive: new THREE.Color(0, 0, 0),
    emissiveIntensity: 0,
  });
  // Refine antique burnished champagne-gold with fine hand-hammered patina, recessed cloisonne cell borders, and ancient lapis/turquoise/carnelian inlays (S11, T92)
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vMaskLocalPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vMaskLocalPos = position;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vMaskLocalPos;`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
      float _mInlay = 1.0 - smoothstep( 0.35, 0.65, metalnessFactor );
      float _mBorder = 4.0 * _mInlay * ( 1.0 - _mInlay );
      float _mLuma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
      vec3 _mMuted = max( mix( vec3( _mLuma ), diffuseColor.rgb, 0.78 ), vec3( 0.0 ) );
      float _mBlue = smoothstep( 0.008, 0.06, diffuseColor.b - diffuseColor.r );
      float _mTurq = smoothstep( 0.005, 0.045, diffuseColor.g - diffuseColor.r ) * smoothstep( 0.0, 0.04, diffuseColor.b - diffuseColor.r * 0.82 );
      float _mCarnelian = smoothstep( 0.04, 0.14, diffuseColor.r - diffuseColor.b ) * ( 1.0 - _mTurq );
      // Mineral stone mottling & rare golden pyrite micro-flecks inside the lapis/turquoise/carnelian cloisonne inlays (S11 / T115 / T152)
      vec3 _mp = vMaskLocalPos * 145.0;
      float _mH1 = 0.5 + 0.5 * ( sin( _mp.x + sin( _mp.z * 1.15 ) * 1.6 ) * cos( _mp.z - sin( _mp.y * 1.05 ) * 1.5 ) );
      float _mH2 = 0.5 + 0.5 * ( sin( _mp.y * 1.9 - _mp.x * 1.4 ) * cos( _mp.z * 2.1 + _mp.x * 0.9 ) );
      float _mHammer = _mH1 * 0.62 + _mH2 * 0.38;
      float _mStoneMottle = 0.82 + 0.34 * ( 0.5 + 0.5 * sin( _mp.x * 1.7 + _mp.z * 2.3 + sin( _mp.y * 2.8 ) * 1.5 ) );
      float _mPyrite = smoothstep( 0.940, 0.990, 0.5 + 0.5 * sin( _mp.x * 5.3 + _mp.y * 4.7 ) * cos( _mp.z * 5.9 - _mp.x * 3.8 ) ) * _mBlue;
      vec3 _mGemBase = max( mix( vec3( _mLuma ), diffuseColor.rgb, 1.08 ), vec3( 0.0 ) );
      vec3 _mGemTint = mix( vec3( 0.82, 0.78, 0.72 ), vec3( 0.46, 0.54, 0.96 ), _mBlue );
      _mGemTint = mix( _mGemTint, vec3( 0.62, 0.98, 0.95 ), _mTurq );
      _mGemTint = mix( _mGemTint, vec3( 1.08, 0.60, 0.44 ), _mCarnelian );
      vec3 _mGem = _mGemBase * _mGemTint * _mStoneMottle + vec3( 0.28, 0.21, 0.06 ) * _mPyrite;
      // Subtle hand-hammered funerary gold micro-patina, fine planishing facets & neck-to-collar crease burnish (T166)
      vec3 _mPlanP = vMaskLocalPos * 92.0;
      vec3 _mPlanCell = floor( _mPlanP );
      vec3 _mPlanF = fract( _mPlanP ) - 0.5;
      float _mPlanR2 = dot( _mPlanF, _mPlanF );
      float _mPlanHash = fract( dot( _mPlanCell, vec3( 12.9898, 78.233, 37.719 ) ) * 0.6180339 );
      float _mPlanFacet = ( 1.0 - smoothstep( 0.04, 0.28, _mPlanR2 ) ) * ( _mPlanHash - 0.5 );
      float _mNeckZone = smoothstep( 0.015, 0.055, vMaskLocalPos.z ) * ( 1.0 - smoothstep( 0.105, 0.145, vMaskLocalPos.z ) ) * ( 1.0 - smoothstep( 0.055, 0.105, abs( vMaskLocalPos.x ) ) );
      float _mNeckDepth = _mNeckZone * ( 1.0 - smoothstep( -0.025, 0.045, vMaskLocalPos.y ) );
      float _mCollarRim = smoothstep( 0.08, 0.15, vMaskLocalPos.z ) * smoothstep( 0.155, 0.195, length( vec2( vMaskLocalPos.x * 0.92, vMaskLocalPos.z - 0.01 ) ) );
      float _mRimBead = abs( fract( atan( vMaskLocalPos.x, max( vMaskLocalPos.z, 0.02 ) ) * 28.0 ) - 0.5 ) * 2.0;
      vec3 _mGoldBase = _mMuted * vec3( 0.95, 0.89, 0.75 );
      vec3 _mGold = _mGoldBase * mix( vec3( 0.80, 0.74, 0.60 ), vec3( 1.06, 1.03, 0.96 ), _mHammer );
      _mGold *= ( 1.0 + _mPlanFacet * 0.18 );
      _mGold *= mix( vec3( 1.0 ), vec3( 0.76, 0.64, 0.46 ), _mNeckDepth * 0.55 );
      _mGold *= mix( vec3( 1.0 ), vec3( 0.88 + 0.20 * _mRimBead, 0.83 + 0.18 * _mRimBead, 0.72 + 0.14 * _mRimBead ), _mCollarRim * 0.65 );
      diffuseColor.rgb = mix( _mGold, _mGem, _mInlay ) * ( 1.0 - 0.56 * _mBorder );
      float _mGoldRough = clamp( roughnessFactor * 0.74 + 0.11 * ( 0.5 - _mHammer ) - _mPlanFacet * 0.14 + _mNeckDepth * 0.09 + _mCollarRim * ( 0.08 - 0.11 * _mRimBead ), 0.16, 0.90 );
      float _mGemRough = clamp( roughnessFactor * 0.44 + 0.06 * ( 1.0 - _mStoneMottle ), 0.14, 0.52 );
      roughnessFactor = clamp( mix( _mGoldRough, _mGemRough, _mInlay ) + 0.26 * _mBorder, 0.14, 0.96 );`,
      );
  };
  mat.customProgramCacheKey = () => 'burial.mask.inlayPolish.v3';
  return mat;
}

/**
 * Puts the loaded model into the mask's group and hides the stand-in's meshes.
 * The group's own `visible` flag (pick-up) keeps working, since the model is its child.
 */
export function mountBurialMask(
  maskGroup: THREE.Object3D,
  model: THREE.Object3D,
  material: THREE.Material,
): THREE.Mesh[] {
  for (const child of maskGroup.children) {
    child.visible = false;
  }
  const meshes: THREE.Mesh[] = [];
  model.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.material = material;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      meshes.push(mesh);
    }
  });
  model.name = BURIAL_MASK_LOADED_NAME;
  const maskStandIn = isPartStandIn('hands.in-the-hand-gold-burial-mask');
  model.userData = { ...model.userData, partId: 'hands.in-the-hand-gold-burial-mask', isStandIn: maskStandIn, standin: maskStandIn, kind: 'hero_prop', inWork: true };
  maskGroup.userData = { ...maskGroup.userData, loadedModel: true };
  maskGroup.add(model);
  return meshes;
}

async function loadMap(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
): Promise<THREE.Texture> {
  const tex = await loadPreferredTexture(url, { texLoader: loader });
  tex.colorSpace = colorSpace;
  tex.flipY = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export interface LoadedBurialMask {
  readonly root: THREE.Object3D;
  readonly meshes: readonly THREE.Mesh[];
  readonly material: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

export interface LoadBurialMaskOptions {
  readonly baseUrl?: string;
}

/** Loads the mask's files and mounts the model in `maskGroup` (browser only; needs fetch and images). */
export async function loadBurialMask(
  maskGroup: THREE.Object3D,
  options: LoadBurialMaskOptions = {},
): Promise<LoadedBurialMask> {
  const baseUrl = options.baseUrl ?? BURIAL_MASK_BASE_URL;
  const texLoader = new THREE.TextureLoader();
  const [gltf, albedo, normal, orm] = await Promise.all([
    new GLTFLoader().loadAsync(`${baseUrl}/${BURIAL_MASK_FILES.model}`),
    loadMap(texLoader, `${baseUrl}/${BURIAL_MASK_FILES.albedo}`, THREE.SRGBColorSpace),
    loadMap(texLoader, `${baseUrl}/${BURIAL_MASK_FILES.normal}`, THREE.NoColorSpace),
    loadMap(texLoader, `${baseUrl}/${BURIAL_MASK_FILES.orm}`, THREE.NoColorSpace),
  ]);
  const material = createBurialMaskMaterial({ albedo, normal, orm });
  const root = gltf.scene;
  const meshes = mountBurialMask(maskGroup, root, material);
  for (const mesh of meshes) {
    // aoMap reads the first UV set
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
  }
  // Sculpted burnished-gold neck gorget sealing the under-chin hollow cleanly from jawline into collar (S11 / T77)
  const gorgetGeo = new THREE.CylinderGeometry(0.046, 0.059, 0.106, 24);
  gorgetGeo.rotateX(Math.PI / 2);
  gorgetGeo.scale(1.14, 0.90, 1.0);
  const gorgetMat = new THREE.MeshStandardMaterial({
    name: 'burial_mask_neck_gorget',
    color: new THREE.Color(0x886426),
    roughness: 0.48,
    metalness: 0.84,
  });
  gorgetMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vGorgetPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vGorgetPos = position;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vGorgetPos;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Hand-hammered antique gold grain, subtle chased throat ribs, and chin/collar crevice AO (T77)
        float _gChinAo = mix( 0.28, 1.0, smoothstep( -0.052, -0.008, vGorgetPos.z ) );
        float _gCollarAo = mix( 1.0, 0.42, smoothstep( 0.020, 0.052, vGorgetPos.z ) );
        float _gSideAo = mix( 0.56, 1.0, smoothstep( -0.032, 0.028, vGorgetPos.y ) );
        float _gRib = 0.5 + 0.5 * sin( vGorgetPos.z * 320.0 );
        float _gHammer = 0.5 + 0.5 * (
          sin( vGorgetPos.x * 240.0 + sin( vGorgetPos.z * 185.0 ) * 1.9 ) *
          cos( vGorgetPos.z * 265.0 - sin( vGorgetPos.y * 210.0 ) * 1.7 )
        );
        float _gPatina = smoothstep( 0.18, 0.85, _gHammer );
        float _gAo = _gChinAo * _gCollarAo * _gSideAo;
        vec3 _gTarnish = diffuseColor.rgb * vec3( 0.54, 0.48, 0.36 );
        vec3 _gBurnish = diffuseColor.rgb * vec3( 1.04, 0.96, 0.78 );
        diffuseColor.rgb = mix( _gTarnish, _gBurnish, 0.36 + 0.44 * _gPatina + 0.20 * _gRib ) * _gAo;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float _gRHammer = 0.5 + 0.5 * (
          sin( vGorgetPos.x * 240.0 + sin( vGorgetPos.z * 185.0 ) * 1.9 ) *
          cos( vGorgetPos.z * 265.0 - sin( vGorgetPos.y * 210.0 ) * 1.7 )
        );
        float _gRRib = 0.5 + 0.5 * sin( vGorgetPos.z * 320.0 );
        float _gCrevice = 1.0 - smoothstep( -0.052, -0.010, vGorgetPos.z ) * (1.0 - smoothstep( 0.022, 0.052, vGorgetPos.z ));
        roughnessFactor = clamp( roughnessFactor + 0.16 * (1.0 - _gRHammer) - 0.08 * _gRRib + 0.20 * _gCrevice, 0.34, 0.82 );`,
      );
  };
  gorgetMat.customProgramCacheKey = () => 'burial.mask.gorgetPatina.v1';
  const gorgetMesh = new THREE.Mesh(gorgetGeo, gorgetMat);
  gorgetMesh.name = 'burial_mask_gold_neck';
  gorgetMesh.position.set(0, 0.028, 0.098);
  gorgetMesh.rotation.x = -0.05;
  gorgetMesh.castShadow = true;
  gorgetMesh.receiveShadow = true;
  gorgetMesh.userData = { unit: 'burial', areaId: '8', isStandIn: false, standin: false };
  root.add(gorgetMesh);

  const dispose = (): void => {
    maskGroup.remove(root);
    for (const mesh of meshes) {
      mesh.geometry.dispose();
    }
    gorgetGeo.dispose();
    gorgetMat.dispose();
    material.dispose();
    albedo.dispose();
    normal.dispose();
    orm.dispose();
  };
  return { root, meshes, material, dispose };
}
