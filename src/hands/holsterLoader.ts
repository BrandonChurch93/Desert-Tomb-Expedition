// On-demand browser loader for explorer waist/hip holster gear assets:
// - Explorer leather belt with riveted pry-bar loop (`hands.belt-with-a-loop-for-the-pry-bar`)
// Loaded lazily on demand (never fetched during initial boot), preserving first-download budgets.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isPartStandIn } from '../parts/register';

export interface HolsterAssetUrls {
  readonly partId: string;
  readonly meshName: string;
  readonly glb: string;
  readonly albedo: string;
  readonly normal: string;
  readonly orm: string;
}

export const BELT_LOOP_ASSET_URLS: HolsterAssetUrls = {
  partId: 'hands.belt-with-a-loop-for-the-pry-bar',
  meshName: 'belt_prybar_loop',
  glb: '/assets/hands/belt_loop.glb',
  albedo: '/assets/hands/belt_loop_albedo.webp',
  normal: '/assets/hands/belt_loop_normal.webp',
  orm: '/assets/hands/belt_loop_orm.webp',
} as const;

export interface LoadedHolsterAsset {
  readonly partId: string;
  readonly root: THREE.Object3D;
  readonly material: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

async function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
): Promise<THREE.Texture> {
  const tex = await loader.loadAsync(url);
  tex.colorSpace = colorSpace;
  tex.flipY = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export async function loadHolsterAsset(
  urls: HolsterAssetUrls,
  gltfLoader: GLTFLoader = new GLTFLoader(),
  texLoader: THREE.TextureLoader = new THREE.TextureLoader(),
): Promise<LoadedHolsterAsset> {
  const disposables: Array<{ dispose(): void }> = [];
  const [gltf, albedo, normal, orm] = await Promise.all([
    gltfLoader.loadAsync(urls.glb),
    loadTexture(texLoader, urls.albedo, THREE.SRGBColorSpace),
    loadTexture(texLoader, urls.normal, THREE.NoColorSpace),
    loadTexture(texLoader, urls.orm, THREE.NoColorSpace),
  ]);
  disposables.push(albedo, normal, orm);

  const material = new THREE.MeshStandardMaterial({
    name: `${urls.meshName}_pbr`,
    color: new THREE.Color('#ffffff'),
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: orm,
    aoMapIntensity: 0.9,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 1.0,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });
  disposables.push(material);

  const standIn = isPartStandIn(urls.partId);
  const root = gltf.scene;
  root.name = urls.meshName;
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const geom = obj.geometry;
      if (geom.attributes.uv && !geom.attributes.uv1) {
        geom.setAttribute('uv1', geom.attributes.uv);
      }
      obj.name = urls.meshName;
      obj.material = material;
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData = {
        ...obj.userData,
        unit: 'hands',
        partId: urls.partId,
        isStandIn: standIn,
        standin: standIn,
      };
      disposables.push(geom);
    }
  });

  return {
    partId: urls.partId,
    root,
    material,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export function loadBeltLoopAsset(
  gltfLoader?: GLTFLoader,
  texLoader?: THREE.TextureLoader,
): Promise<LoadedHolsterAsset> {
  return loadHolsterAsset(BELT_LOOP_ASSET_URLS, gltfLoader, texLoader);
}
