import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const CHESTS_GLB_URL = 'assets/burial/chamber/burial_chests.glb';
const CHESTS_ALBEDO_URL = 'assets/burial/chamber/burial_chests_albedo.webp';

export interface LoadedBurialChests {
  readonly dispose: () => void;
}

/**
 * Loads the built Burial Chamber treasure chests GLB and aged-cedar WebP albedo
 * and swaps them onto the `burial_chests_wood` mesh while preserving the existing
 * `burial_chest_wood` material and shader program (zero new shaders).
 */
export async function loadBurialChestsAsset(group: THREE.Group): Promise<LoadedBurialChests | null> {
  const target = group.getObjectByName('burial_chests_wood');
  if (!(target instanceof THREE.Mesh)) return null;

  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoTex] = await Promise.all([
    gltfLoader.loadAsync(CHESTS_GLB_URL),
    texLoader.loadAsync(CHESTS_ALBEDO_URL),
  ]);

  let loadedGeo: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((obj) => {
    if (!loadedGeo && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
      loadedGeo = obj.geometry;
    }
  });

  if (!loadedGeo) {
    albedoTex.dispose();
    return null;
  }

  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.wrapS = THREE.RepeatWrapping;
  albedoTex.wrapT = THREE.RepeatWrapping;
  albedoTex.needsUpdate = true;

  const prevGeo = target.geometry;
  target.geometry = loadedGeo;
  if (prevGeo && prevGeo !== loadedGeo) prevGeo.dispose();

  const mat = target.material;
  if (mat instanceof THREE.MeshStandardMaterial) {
    mat.map = albedoTex;
  }

  target.userData = {
    ...target.userData,
    isStandIn: false,
    standin: false,
    loadedFromAsset: true,
    assetPartId: 'treasury.chests',
  };

  return {
    dispose: () => {
      loadedGeo?.dispose();
      albedoTex.dispose();
    },
  };
}
