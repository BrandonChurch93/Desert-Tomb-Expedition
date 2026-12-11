// Loader for the hero gold burial mask (area 8), in work.
// Runtime only: reads public/assets/burial/mask/{mask.glb, mask_albedo.png, mask_normal.png, mask_orm.png}.
// No bpy, no build-time code.  The Blender build lives in pipeline/blender/mask/ on the branch agent/mask-blender.
//
// The model file lies face-up (+y), crown toward -z, collar toward +z, origin at its bounds' centre, in metres,
// so it sits in the stand-in's group (`burial_hero_gold_mask`, placed at BURIAL_MASK.centre) with no turn.
// One mesh, one material, no emissive.

import * as THREE from 'three';
import { isPartStandIn } from '../../../parts/register';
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
  // Refine antique burnished-gold contrast and semiprecious lapis/turquoise/carnelian inlay saturation & polish (S11)
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <metalnessmap_fragment>',
      `#include <metalnessmap_fragment>
      float _mInlay = 1.0 - smoothstep( 0.35, 0.65, metalnessFactor );
      float _mLuma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
      vec3 _mSat = max( mix( vec3( _mLuma ), diffuseColor.rgb, 1.55 ), vec3( 0.0 ) );
      float _mBlue = smoothstep( 0.008, 0.06, diffuseColor.b - diffuseColor.r );
      vec3 _mGem = _mSat * mix( vec3( 0.84, 0.82, 0.80 ), vec3( 0.52, 0.58, 0.86 ), _mBlue );
      vec3 _mGold = diffuseColor.rgb * vec3( 0.90, 0.82, 0.70 );
      diffuseColor.rgb = mix( _mGold, _mGem, _mInlay );
      roughnessFactor = clamp( roughnessFactor * mix( 0.64, 0.58, _mInlay ), 0.14, 0.92 );`,
    );
  };
  mat.customProgramCacheKey = () => 'burial.mask.inlayPolish';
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
  const tex = await loader.loadAsync(url);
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
  // Sculpted burnished-gold neck gorget sealing the under-chin hollow cleanly from jawline into collar (S11)
  const gorgetGeo = new THREE.CylinderGeometry(0.046, 0.059, 0.106, 24);
  gorgetGeo.rotateX(Math.PI / 2);
  gorgetGeo.scale(1.14, 0.90, 1.0);
  const gorgetMat = new THREE.MeshStandardMaterial({
    name: 'burial_mask_neck_gorget',
    color: new THREE.Color(0x7a5418),
    roughness: 0.32,
    metalness: 0.88,
  });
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
