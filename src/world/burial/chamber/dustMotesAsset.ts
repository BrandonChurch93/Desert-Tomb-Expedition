// Deferred loader for the built Area 8 Burial Chamber drifting dust motes (burial.dust-motes).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BURIAL_DUST_MOTES_URLS = {
  glb: '/assets/burial/chamber/burial_dust_motes.glb',
  map: '/assets/burial/chamber/burial_dust_motes.webp',
} as const;

const BUILT_MOTE_BILLBOARD_KEY = 'dte_built_mote_billboard_v1';
const BURIAL_MOTE_COLOR_HEX = 0xe8be78;
const BURIAL_MOTE_CORE_PEAK = 1.6;
const BURIAL_MOTE_OPACITY = 0.24;

export interface LoadedBurialDustMotesAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly map: THREE.Texture;
  readonly material: THREE.MeshBasicMaterial;
  dispose(): void;
}

export function createBuiltBurialDustMoteMaterial(map: THREE.Texture): THREE.MeshBasicMaterial {
  // Exact match to softMotes.ts: baked WebP holds linear rgb = (1 + 0.6*exp(-16*r^2))/1.6
  // and Gaussian alpha; color = 0xe8be78 * 1.6 restores the exact warm core lift with zero fragment hook.
  const material = new THREE.MeshBasicMaterial({
    name: 'burial_dust_mote_built',
    color: new THREE.Color(BURIAL_MOTE_COLOR_HEX).multiplyScalar(BURIAL_MOTE_CORE_PEAK),
    map,
    transparent: true,
    opacity: BURIAL_MOTE_OPACITY,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  material.userData.softMote = true;
  material.onBeforeCompile = (shader): void => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      /* glsl */ `
      vec4 moteCentre = vec4(0.0, 0.0, 0.0, 1.0);
      float moteScale = 1.0;
      #ifdef USE_INSTANCING
        moteCentre = instanceMatrix * moteCentre;
        moteScale = length(instanceMatrix[0].xyz);
      #endif
      vec4 mvPosition = modelViewMatrix * moteCentre;
      mvPosition.xy += position.xy * moteScale;
      gl_Position = projectionMatrix * mvPosition;
      `,
    );
  };
  material.customProgramCacheKey = (): string => BUILT_MOTE_BILLBOARD_KEY;
  return material;
}

export function applyBuiltBurialDustMotes(
  mesh: THREE.InstancedMesh,
  asset: LoadedBurialDustMotesAsset,
): void {
  mesh.geometry = asset.geometry;
  mesh.material = asset.material;
  mesh.renderOrder = 6;
  mesh.userData.partId = 'burial.dust-motes';
  mesh.userData.isStandIn = false;
  mesh.userData.standin = false;
}

export async function loadBurialDustMotesAsset(): Promise<LoadedBurialDustMotesAsset | null> {
  if (typeof window === 'undefined') return null;

  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, map] = await Promise.all([
    gltfLoader.loadAsync(BURIAL_DUST_MOTES_URLS.glb),
    texLoader.loadAsync(BURIAL_DUST_MOTES_URLS.map),
  ]);

  let geometry: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((obj) => {
    if (!geometry && (obj as THREE.Mesh).isMesh) {
      geometry = (obj as THREE.Mesh).geometry.clone();
    }
  });
  gltf.scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) mat?.dispose();
    }
  });

  if (!geometry) {
    map.dispose();
    return null;
  }

  // Raw linear RGBA matching softMotes.ts output directly in the engine's linear render target.
  map.colorSpace = THREE.NoColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.flipY = false;
  map.needsUpdate = true;

  const builtGeometry: THREE.BufferGeometry = geometry;
  const material = createBuiltBurialDustMoteMaterial(map);
  return {
    geometry: builtGeometry,
    map,
    material,
    dispose(): void {
      builtGeometry.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
