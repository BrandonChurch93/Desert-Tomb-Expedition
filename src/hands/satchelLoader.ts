// On-demand browser loader for the explorer's weathered khaki canvas satchel
// (`hands.canvas-satchel`, left-hip carrier for the bronze sun disc and tomb key).
// Loaded lazily on demand (never fetched during initial boot), preserving first-download budgets.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isPartStandIn } from '../parts/register';

export const CANVAS_SATCHEL_ASSET_URLS = {
  partId: 'hands.canvas-satchel',
  meshName: 'canvas_satchel',
  glb: '/assets/hands/canvas_satchel.glb',
  albedo: '/assets/hands/canvas_satchel_albedo.webp',
  normal: '/assets/hands/canvas_satchel_normal.webp',
  orm: '/assets/hands/canvas_satchel_orm.webp',
} as const;

export interface LoadedCanvasSatchel {
  readonly partId: typeof CANVAS_SATCHEL_ASSET_URLS.partId;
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

export async function loadCanvasSatchelAsset(
  gltfLoader: GLTFLoader = new GLTFLoader(),
  texLoader: THREE.TextureLoader = new THREE.TextureLoader(),
): Promise<LoadedCanvasSatchel> {
  const disposables: Array<{ dispose(): void }> = [];
  const [gltf, albedo, normal, orm] = await Promise.all([
    gltfLoader.loadAsync(CANVAS_SATCHEL_ASSET_URLS.glb),
    loadTexture(texLoader, CANVAS_SATCHEL_ASSET_URLS.albedo, THREE.SRGBColorSpace),
    loadTexture(texLoader, CANVAS_SATCHEL_ASSET_URLS.normal, THREE.NoColorSpace),
    loadTexture(texLoader, CANVAS_SATCHEL_ASSET_URLS.orm, THREE.NoColorSpace),
  ]);
  disposables.push(albedo, normal, orm);

  const material = new THREE.MeshStandardMaterial({
    name: 'canvas_satchel_pbr',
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

  const standIn = isPartStandIn(CANVAS_SATCHEL_ASSET_URLS.partId);
  const root = gltf.scene;
  root.name = CANVAS_SATCHEL_ASSET_URLS.meshName;
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const geom = obj.geometry;
      if (geom.attributes.uv && !geom.attributes.uv1) {
        geom.setAttribute('uv1', geom.attributes.uv);
      }
      obj.name = CANVAS_SATCHEL_ASSET_URLS.meshName;
      obj.material = material;
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData = {
        ...obj.userData,
        unit: 'hands',
        partId: CANVAS_SATCHEL_ASSET_URLS.partId,
        isStandIn: standIn,
        standin: standIn,
      };
      disposables.push(geom);
    }
  });

  return {
    partId: CANVAS_SATCHEL_ASSET_URLS.partId,
    root,
    material,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
