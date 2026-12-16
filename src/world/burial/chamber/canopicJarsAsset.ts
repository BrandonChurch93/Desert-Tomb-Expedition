import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const CANOPIC_JARS_GLB_URL = 'assets/burial/chamber/burial_canopic_jars.glb';
const CANOPIC_ALABASTER_ALBEDO_URL = 'assets/burial/chamber/burial_canopic_alabaster_albedo.webp';

export interface LoadedBurialCanopicJars {
  readonly dispose: () => void;
}

/**
 * Loads the built Burial Chamber canopic jars GLB (`burial_canopic_jars_alabaster` and
 * `burial_canopic_gold_accents`) plus the banded Egyptian alabaster WebP albedo and swaps
 * them onto the chamber's existing meshes while preserving their materials and shader
 * programs (zero new shaders).
 */
export async function loadBurialCanopicJarsAsset(
  group: THREE.Group,
): Promise<LoadedBurialCanopicJars | null> {
  const alabasterTarget = group.getObjectByName('burial_canopic_jars_alabaster');
  const goldTarget = group.getObjectByName('burial_canopic_gold_accents');
  if (!(alabasterTarget instanceof THREE.Mesh) && !(goldTarget instanceof THREE.Mesh)) {
    return null;
  }

  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoTex] = await Promise.all([
    gltfLoader.loadAsync(CANOPIC_JARS_GLB_URL),
    texLoader.loadAsync(CANOPIC_ALABASTER_ALBEDO_URL),
  ]);

  let alabasterGeo: THREE.BufferGeometry | null = null;
  let goldGeo: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !(obj.geometry instanceof THREE.BufferGeometry)) return;
    if (obj.name === 'burial_canopic_jars_alabaster') {
      alabasterGeo = obj.geometry;
    } else if (obj.name === 'burial_canopic_gold_accents') {
      goldGeo = obj.geometry;
    }
  });

  if (!alabasterGeo && !goldGeo) {
    albedoTex.dispose();
    return null;
  }

  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.wrapS = THREE.RepeatWrapping;
  albedoTex.wrapT = THREE.RepeatWrapping;
  albedoTex.needsUpdate = true;

  if (alabasterTarget instanceof THREE.Mesh && alabasterGeo) {
    const prev = alabasterTarget.geometry;
    alabasterTarget.geometry = alabasterGeo;
    if (prev && prev !== alabasterGeo) prev.dispose();
    if (alabasterTarget.material instanceof THREE.MeshStandardMaterial) {
      alabasterTarget.material.map = albedoTex;
      alabasterTarget.material.needsUpdate = true;
    }
    alabasterTarget.userData = {
      ...alabasterTarget.userData,
      isStandIn: false,
      standin: false,
      loadedFromAsset: true,
      assetPartId: 'burial.canopic-jars',
    };
  }

  if (goldTarget instanceof THREE.Mesh && goldGeo) {
    const prev = goldTarget.geometry;
    goldTarget.geometry = goldGeo;
    if (prev && prev !== goldGeo) prev.dispose();
    goldTarget.userData = {
      ...goldTarget.userData,
      isStandIn: false,
      standin: false,
      loadedFromAsset: true,
      assetPartId: 'burial.canopic-jars',
    };
  }

  return {
    dispose: () => {
      alabasterGeo?.dispose();
      goldGeo?.dispose();
      albedoTex.dispose();
    },
  };
}
