import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const CANOPIC_JARS_GLB_URL = 'assets/burial/chamber/burial_canopic_jars.glb';
const CANOPIC_ALABASTER_ALBEDO_URL = 'assets/burial/chamber/burial_canopic_alabaster_albedo.webp';
const CANOPIC_GOLD_ALBEDO_URL = 'assets/burial/chamber/burial_gold_albedo.png';

/** Canonical Blender-authored asset files for the twin upper-dais canopic jar props (`burial.tomb-prop-canopic-jar`), loaded by `src/world/props/loader.ts`. */
export const BURIAL_DAIS_CANOPIC_PROP_ASSETS = {
  glb: 'assets/props/canopic_jar.glb',
  albedo: 'assets/props/canopic_jar_albedo.png',
  normal: 'assets/props/canopic_jar_normal.png',
  orm: 'assets/props/canopic_jar_orm.png',
} as const;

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

  const [gltf, albedoTex, goldTex] = await Promise.all([
    gltfLoader.loadAsync(CANOPIC_JARS_GLB_URL),
    texLoader.loadAsync(CANOPIC_ALABASTER_ALBEDO_URL),
    texLoader.loadAsync(CANOPIC_GOLD_ALBEDO_URL),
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
    goldTex.dispose();
    return null;
  }

  for (const tex of [albedoTex, goldTex]) {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
  }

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
    if (goldTarget.material instanceof THREE.MeshStandardMaterial) {
      goldTarget.material.map = goldTex;
      goldTarget.material.roughnessMap = null;
      goldTarget.material.needsUpdate = true;
    }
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
      goldTex.dispose();
    },
  };
}
