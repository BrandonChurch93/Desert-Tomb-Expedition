// King 2 of the gallery of kings (sheet T-D, the second figure from the left): loader of the figure made in
// headless Blender from the MPFB base (pipeline/blender/gallery/kings/king2/). In work.
// Loads only from the site's own public/assets/gallery/kings/king2/.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KING2_BASE_URL = '/assets/gallery/kings/king2';

export const KING2_PART = {
  id: 'king_right2',
  partId: 'gallery.gold-kings-eight-designs',
  solid: 'Gold king, right 2: King 2',
  plinth: 'Plinth, right 2',
  glb: `${KING2_BASE_URL}/king2.glb`,
  albedo: `${KING2_BASE_URL}/king2_albedo.png`,
  normal: `${KING2_BASE_URL}/king2_normal.png`,
  orm: `${KING2_BASE_URL}/king2_orm.png`,
} as const;

/** The king's place, as world/layout.json (Area 7) gives it; king2.test.ts reads the file and compares. */
export const KING2_PLACE = {
  centre: [3.85, -1.05, -78.9] as readonly [number, number, number],
  size: [0.8, 3.5, 1.0] as readonly [number, number, number],
  soleY: -2.8,
  crownTopY: 0.7,
  faces: [-1, 0, 0] as readonly [number, number, number],
} as const;

/** The box in which the staging figure at this plinth is not drawn once the figure has loaded (metres, world). */
export const KING2_STAGING_BOX = {
  min: [3.2, -2.795, -79.6] as readonly [number, number, number],
  max: [4.39, 1.3, -78.2] as readonly [number, number, number],
} as const;

export interface LoadedKing2 {
  readonly group: THREE.Group;
  readonly mesh: THREE.Mesh;
  readonly dispose: () => void;
}

function loadTexture(loader: THREE.TextureLoader, url: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.flipY = false; // glTF UVs: top row first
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

/** Loads the figure. Its vertices are in the world's own coordinates: the group stays at the origin. */
export async function loadKing2(options: { baseUrl?: string } = {}): Promise<LoadedKing2> {
  const baseUrl = options.baseUrl ?? KING2_BASE_URL;
  const at = (url: string): string => url.replace(KING2_BASE_URL, baseUrl);
  const texLoader = new THREE.TextureLoader();
  const [gltf, albedo, normal, orm] = await Promise.all([
    new GLTFLoader().loadAsync(at(KING2_PART.glb)),
    loadTexture(texLoader, at(KING2_PART.albedo), THREE.SRGBColorSpace),
    loadTexture(texLoader, at(KING2_PART.normal), THREE.NoColorSpace),
    loadTexture(texLoader, at(KING2_PART.orm), THREE.NoColorSpace),
  ]);
  const material = new THREE.MeshStandardMaterial({
    name: 'king2_mat',
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: orm,
    aoMapIntensity: 0.7,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 1.0,
  });
  const userData = {
    standin: false,
    builtBy: 'blender',
    state: 'in work',
    areaId: '7',
    unit: 'gallery',
    partId: KING2_PART.partId,
    solidName: KING2_PART.solid,
  };
  let found: THREE.Mesh | null = null;
  gltf.scene.traverse((child) => {
    if (child instanceof THREE.Mesh && !found) {
      child.material = material;
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData = { ...userData };
      found = child;
    }
  });
  if (!found) throw new Error('King 2: the model holds no mesh');
  const mesh: THREE.Mesh = found;
  const group = new THREE.Group();
  group.name = 'gallery_king_right2_built';
  group.userData = { ...userData };
  gltf.scene.name = 'king2_king_right2';
  group.add(gltf.scene);
  return {
    group,
    mesh,
    dispose: () => {
      mesh.geometry.dispose();
      material.dispose();
      albedo.dispose();
      normal.dispose();
      orm.dispose();
    },
  };
}

/**
 * Hides the staging figure at "Plinth, right 2" without deleting it: the staging kings are one merged mesh, so
 * their materials stop drawing inside this king's box. The meshes and their flags stay in the scene.
 */
export function hideKing2CodeStaging(stagingMeshes: readonly THREE.Mesh[]): void {
  const { min, max } = KING2_STAGING_BOX;
  const f = (n: number): string => n.toFixed(3);
  const patched = new Set<THREE.Material>();
  for (const mesh of stagingMeshes) {
    if (!mesh.name.startsWith('gallery_kings_')) continue; // gold, dust caps and the four inlays
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat || patched.has(mat)) continue;
      patched.add(mat);
      const prevCompile = mat.onBeforeCompile;
      const prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
      mat.customProgramCacheKey = () => `${prevKey}_staging_hide_king2`;
      mat.onBeforeCompile = (shader, renderer) => {
        if (prevCompile) prevCompile.call(mat, shader, renderer);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vKing2ClipWorldPos;')
          .replace(
            '#include <worldpos_vertex>',
            '#include <worldpos_vertex>\nvKing2ClipWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
          );
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vKing2ClipWorldPos;')
          .replace(
            '#include <clipping_planes_fragment>',
            `#include <clipping_planes_fragment>
            if (vKing2ClipWorldPos.x >= ${f(min[0])} && vKing2ClipWorldPos.x <= ${f(max[0])} &&
                vKing2ClipWorldPos.y >= ${f(min[1])} && vKing2ClipWorldPos.y <= ${f(max[1])} &&
                vKing2ClipWorldPos.z >= ${f(min[2])} && vKing2ClipWorldPos.z <= ${f(max[2])}) {
              discard;
            }`,
          );
      };
      mat.needsUpdate = true;
    }
  }
}
