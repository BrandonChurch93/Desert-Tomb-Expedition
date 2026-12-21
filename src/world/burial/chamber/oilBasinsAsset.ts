// Browser loader for the built Area 8 oil trough pool slabs (`pillars.oil-troughs`).
// Swaps the stand-in geometry on `burial_oil_basins` for the baked GLB mesh and attaches
// the image-backed neutral albedo WebP so Rule 56 recognises it as built with zero extra shaders.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BURIAL_OIL_BASINS_GLB_URL = '/assets/burial/chamber/burial_oil_basins.glb';
export const BURIAL_OIL_BASINS_ALBEDO_URL = '/assets/burial/chamber/burial_oil_basins_albedo.webp';

export interface LoadedBurialOilBasins {
  readonly dispose: () => void;
}

export async function loadBurialOilBasins(
  burialGroup: THREE.Group,
  oilBasinMaterial: THREE.MeshStandardMaterial,
): Promise<LoadedBurialOilBasins | null> {
  const target = burialGroup.getObjectByName('burial_oil_basins');
  if (!(target instanceof THREE.Mesh)) return null;

  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoTex] = await Promise.all([
    gltfLoader.loadAsync(BURIAL_OIL_BASINS_GLB_URL),
    texLoader.loadAsync(BURIAL_OIL_BASINS_ALBEDO_URL),
  ]);

  let loadedGeometry: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((obj) => {
    if (!loadedGeometry && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
      loadedGeometry = obj.geometry;
    }
  });
  if (!loadedGeometry) {
    albedoTex.dispose();
    return null;
  }

  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.wrapS = THREE.ClampToEdgeWrapping;
  albedoTex.wrapT = THREE.ClampToEdgeWrapping;
  albedoTex.needsUpdate = true;

  const prevGeometry = target.geometry;
  target.geometry = loadedGeometry;
  prevGeometry.dispose();

  oilBasinMaterial.map = albedoTex;
  oilBasinMaterial.needsUpdate = true;

  target.userData = {
    ...target.userData,
    isStandIn: false,
    standin: false,
    partId: 'pillars.oil-troughs',
  };

  return {
    dispose: () => {
      if (oilBasinMaterial.map === albedoTex) {
        oilBasinMaterial.map = null;
      }
      albedoTex.dispose();
      loadedGeometry?.dispose();
    },
  };
}
