// King 7 of the gallery of kings (right 1), in work.
// Loads the figure made in headless Blender 4.5.17 from the MPFB base (pipeline/blender/gallery/kings/king7/)
// strictly from the site's own public/assets/gallery/kings/king7/ folder: no outside host.
// The model's vertices are already in world metres at the king's place (world/layout.json, Area 7).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KING7_BASE_URL = '/assets/gallery/kings/king7';

export const KING7_FILES = {
  glb: 'king7.glb',
  albedo: 'king7_albedo.png',
  normal: 'king7_normal.png',
  orm: 'king7_orm.png',
  manifest: 'manifest.json',
} as const;

/** The king's place, as world/layout.json names it (the test reads the file and compares). */
export const KING7_PLACE = {
  solid: 'Gold king, right 1: King 7',
  plinth: 'Plinth, right 1',
  centre: [3.85, -1.05, -75.4] as readonly [number, number, number],
  size: [0.8, 3.5, 1.0] as readonly [number, number, number],
  solesY: -2.8,
  crownTopY: 0.7,
  /** It faces the aisle. */
  faces: [-1, 0, 0] as readonly [number, number, number],
  partId: 'gallery.gold-kings-eight-designs',
} as const;

/**
 * The world-space box in which the code staging of this king is not drawn once the Blender figure has loaded.
 * It starts just over the plinth's top (y = -2.80), so the staging plinth stays.
 */
export const KING7_STAGING_BOX = {
  min: [3.2, -2.795, -76.05] as readonly [number, number, number],
  max: [4.39, 1.3, -74.75] as readonly [number, number, number],
} as const;

export interface LoadedKing7 {
  readonly group: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly dispose: () => void;
}

function loadTexture(loader: THREE.TextureLoader, url: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.flipY = false; // glTF UV: top row first
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.anisotropy = 8;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
}

/** Loads King 7 (model and its three maps) from the site's own public/ folder. */
export async function loadKing7(options: { baseUrl?: string } = {}): Promise<LoadedKing7> {
  const baseUrl = options.baseUrl ?? KING7_BASE_URL;
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();
  const [gltf, albedoTex, normalTex, ormTex] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/${KING7_FILES.glb}`),
    loadTexture(texLoader, `${baseUrl}/${KING7_FILES.albedo}`, THREE.SRGBColorSpace),
    loadTexture(texLoader, `${baseUrl}/${KING7_FILES.normal}`, THREE.NoColorSpace),
    loadTexture(texLoader, `${baseUrl}/${KING7_FILES.orm}`, THREE.NoColorSpace),
  ]);

  const mat = new THREE.MeshStandardMaterial({
    name: 'king7_mat',
    map: albedoTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: ormTex,
    aoMapIntensity: 0.7,
    roughnessMap: ormTex,
    roughness: 1.0,
    metalnessMap: ormTex,
    metalness: 1.0,
  });

  const group = new THREE.Group();
  group.name = 'gallery_king7_blender';
  const flags = {
    standin: false,
    madeBy: 'blender',
    state: 'in work',
    king: 'King 7',
    solidName: KING7_PLACE.solid,
    areaId: '7',
    unit: 'gallery',
    partId: KING7_PLACE.partId,
  };
  group.userData = { ...flags };

  const meshes: THREE.Mesh[] = [];
  const disposables: Array<{ dispose(): void }> = [albedoTex, normalTex, ormTex, mat];
  gltf.scene.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.material = mat;
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData = { ...flags };
      meshes.push(child);
      disposables.push(child.geometry);
    }
  });
  gltf.scene.name = 'king7';
  group.add(gltf.scene);

  return {
    group,
    meshes,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** True where a world point lies in the box of this king's code staging. */
export function inKing7StagingBox(x: number, y: number, z: number): boolean {
  const { min, max } = KING7_STAGING_BOX;
  return x >= min[0] && x <= max[0] && y >= min[1] && y <= max[1] && z >= min[2] && z <= max[2];
}

const f = (n: number): string => n.toFixed(4);

/**
 * Hides the code staging of King 7 without deleting it: every staging king mesh stays in the scene with its
 * flags; its material only stops drawing fragments inside KING7_STAGING_BOX. Call it after the first bay's own
 * hider has run (it chains on whatever onBeforeCompile and program key the material already has).
 */
export function hideKing7CodeStaging(stagingMeshes: readonly THREE.Mesh[]): number {
  const { min, max } = KING7_STAGING_BOX;
  const patched = new Set<THREE.Material>();
  for (const mesh of stagingMeshes) {
    if (!mesh.name.startsWith('gallery_kings_')) continue;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat || patched.has(mat)) continue;
      patched.add(mat);
      const prevCompile = mat.onBeforeCompile;
      const prevKey = mat.customProgramCacheKey.bind(mat);
      mat.customProgramCacheKey = () => `${prevKey()}_hide_king7`;
      mat.onBeforeCompile = (shader, renderer) => {
        if (prevCompile) prevCompile.call(mat, shader, renderer);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `#include <common>\nvarying vec3 vKing7ClipWorldPos;`)
          .replace(
            '#include <worldpos_vertex>',
            `#include <worldpos_vertex>
            vec4 king7ClipWp = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              king7ClipWp = instanceMatrix * king7ClipWp;
            #endif
            vKing7ClipWorldPos = (modelMatrix * king7ClipWp).xyz;`,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\nvarying vec3 vKing7ClipWorldPos;`)
          .replace(
            '#include <clipping_planes_fragment>',
            `#include <clipping_planes_fragment>
            if (vKing7ClipWorldPos.x >= ${f(min[0])} && vKing7ClipWorldPos.x <= ${f(max[0])} &&
                vKing7ClipWorldPos.y >= ${f(min[1])} && vKing7ClipWorldPos.y <= ${f(max[1])} &&
                vKing7ClipWorldPos.z >= ${f(min[2])} && vKing7ClipWorldPos.z <= ${f(max[2])}) discard;`,
          );
      };
      mat.needsUpdate = true;
    }
  }
  return patched.size;
}
