// Built asset loader for remaining Area 6 Key Room parts (Ruling 538bg):
// - iron_hardware.glb + forged_iron_{albedo,roughness,bump}.webp
//   (keyroom_chains_iron, keyroom_counterweights_iron, keyroom_recess_chain_iron, keyroom_slab_chains_iron)
// - exit_inner_reveal.glb + exit_reveal_{albedo,bump}.webp (keyroom_exit_inner_reveal)
// - left_wall_seam_masonry.glb (keyroom_left_wall_seam_masonry, reuses shell_ashlar WebPs)
// - key_contact_shadow.glb + key_contact_shadow.webp (keyroom_key_contact_shadow)
// - cobwebs.glb + cobweb_threads.webp (keyroom_cobwebs)

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KEYROOM_IRON_HARDWARE_GLB = '/assets/keyroom/iron_hardware.glb' as const;
export const KEYROOM_FORGED_IRON_ALBEDO = '/assets/keyroom/forged_iron_albedo.webp' as const;
export const KEYROOM_FORGED_IRON_ROUGHNESS = '/assets/keyroom/forged_iron_roughness.webp' as const;
export const KEYROOM_FORGED_IRON_BUMP = '/assets/keyroom/forged_iron_bump.webp' as const;

export const KEYROOM_EXIT_INNER_REVEAL_GLB = '/assets/keyroom/exit_inner_reveal.glb' as const;
export const KEYROOM_EXIT_REVEAL_ALBEDO = '/assets/keyroom/exit_reveal_albedo.webp' as const;
export const KEYROOM_EXIT_REVEAL_BUMP = '/assets/keyroom/exit_reveal_bump.webp' as const;

export const KEYROOM_LEFT_WALL_SEAM_GLB = '/assets/keyroom/left_wall_seam_masonry.glb' as const;

export const KEYROOM_KEY_CONTACT_SHADOW_GLB = '/assets/keyroom/key_contact_shadow.glb' as const;
export const KEYROOM_KEY_CONTACT_SHADOW_MAP = '/assets/keyroom/key_contact_shadow.webp' as const;

export const KEYROOM_COBWEBS_GLB = '/assets/keyroom/cobwebs.glb' as const;
export const KEYROOM_COBWEB_THREADS_MAP = '/assets/keyroom/cobweb_threads.webp' as const;

export interface LoadedKeyroomRemainingAssets {
  readonly ironMeshes: Readonly<Record<string, THREE.BufferGeometry>>;
  readonly forgedIronAlbedo: THREE.Texture;
  readonly forgedIronRoughness: THREE.Texture;
  readonly forgedIronBump: THREE.Texture;
  readonly exitInnerRevealGeo: THREE.BufferGeometry;
  readonly exitRevealAlbedo: THREE.Texture;
  readonly exitRevealBump: THREE.Texture;
  readonly leftWallSeamGeo: THREE.BufferGeometry;
  readonly keyContactShadowGeo: THREE.BufferGeometry;
  readonly keyContactShadowMap: THREE.Texture;
  readonly cobwebsGeo: THREE.BufferGeometry;
  readonly cobwebThreadsMap: THREE.Texture;
  readonly dispose: () => void;
}

function loadGlbMeshes(url: string): Promise<Record<string, THREE.BufferGeometry>> {
  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const out: Record<string, THREE.BufferGeometry> = {};
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry && obj.name) {
            out[obj.name] = obj.geometry.clone();
          }
        });
        if (Object.keys(out).length === 0) {
          reject(new Error(`No named mesh geometry found in ${url}`));
          return;
        }
        resolve(out);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

function loadTex(
  url: string,
  colorSpace: THREE.ColorSpace,
  repeat: number,
  clamp: boolean,
  flipY: boolean,
): Promise<THREE.Texture> {
  const loader = new THREE.TextureLoader();
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.flipY = flipY;
        const wrap = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
        tex.wrapS = wrap;
        tex.wrapT = wrap;
        tex.repeat.set(repeat, repeat);
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

export function loadKeyroomRemainingAssets(): Promise<LoadedKeyroomRemainingAssets | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  return Promise.all([
    loadGlbMeshes(KEYROOM_IRON_HARDWARE_GLB),
    loadTex(KEYROOM_FORGED_IRON_ALBEDO, THREE.SRGBColorSpace, 2, false, false),
    loadTex(KEYROOM_FORGED_IRON_ROUGHNESS, THREE.NoColorSpace, 2, false, false),
    loadTex(KEYROOM_FORGED_IRON_BUMP, THREE.NoColorSpace, 2, false, false),
    loadGlbMeshes(KEYROOM_EXIT_INNER_REVEAL_GLB),
    loadTex(KEYROOM_EXIT_REVEAL_ALBEDO, THREE.SRGBColorSpace, 2, false, false),
    loadTex(KEYROOM_EXIT_REVEAL_BUMP, THREE.NoColorSpace, 2, false, false),
    loadGlbMeshes(KEYROOM_LEFT_WALL_SEAM_GLB),
    loadGlbMeshes(KEYROOM_KEY_CONTACT_SHADOW_GLB),
    loadTex(KEYROOM_KEY_CONTACT_SHADOW_MAP, THREE.SRGBColorSpace, 1, true, false),
    loadGlbMeshes(KEYROOM_COBWEBS_GLB),
    loadTex(KEYROOM_COBWEB_THREADS_MAP, THREE.SRGBColorSpace, 1, true, true),
  ]).then(
    ([
      ironMeshes,
      forgedIronAlbedo,
      forgedIronRoughness,
      forgedIronBump,
      exitRevealMeshes,
      exitRevealAlbedo,
      exitRevealBump,
      leftWallSeamMeshes,
      keyShadowMeshes,
      keyContactShadowMap,
      cobwebMeshes,
      cobwebThreadsMap,
    ]) => {
      const exitInnerRevealGeo = exitRevealMeshes.keyroom_exit_inner_reveal ?? Object.values(exitRevealMeshes)[0];
      const leftWallSeamGeo = leftWallSeamMeshes.keyroom_left_wall_seam_masonry ?? Object.values(leftWallSeamMeshes)[0];
      const keyContactShadowGeo = keyShadowMeshes.keyroom_key_contact_shadow ?? Object.values(keyShadowMeshes)[0];
      const cobwebsGeo = cobwebMeshes.keyroom_cobwebs ?? Object.values(cobwebMeshes)[0];

      return {
        ironMeshes,
        forgedIronAlbedo,
        forgedIronRoughness,
        forgedIronBump,
        exitInnerRevealGeo,
        exitRevealAlbedo,
        exitRevealBump,
        leftWallSeamGeo,
        keyContactShadowGeo,
        keyContactShadowMap,
        cobwebsGeo,
        cobwebThreadsMap,
        dispose: () => {
          for (const g of Object.values(ironMeshes)) g.dispose();
          forgedIronAlbedo.dispose();
          forgedIronRoughness.dispose();
          forgedIronBump.dispose();
          exitInnerRevealGeo.dispose();
          exitRevealAlbedo.dispose();
          exitRevealBump.dispose();
          leftWallSeamGeo.dispose();
          keyContactShadowGeo.dispose();
          keyContactShadowMap.dispose();
          cobwebsGeo.dispose();
          cobwebThreadsMap.dispose();
        },
      };
    },
  );
}
