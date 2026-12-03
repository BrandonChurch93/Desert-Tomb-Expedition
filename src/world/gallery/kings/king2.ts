// King 2 of the gallery of kings (sheet T-D, the second figure from the left): loader of the figure made in
// headless Blender from the MPFB base (pipeline/blender/gallery/kings/king2/). In work.
// Loads only from the site's own public/assets/gallery/kings/king2/.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { LightmapMeta } from '../bay1/rgbm'; // King 2: the fields of the first bay's lightmap data

export const KING2_BASE_URL = '/assets/gallery/kings/king2';

/** King 2: share of the baked torch light the material takes. The nearest torch is 1.6 m away, so the bake's middle value (0.41)
 *  is about ten times the first bay's (0.044); at 1.0 the gold blew out to flat yellow in the film-tier still. */
export const KING2_LIGHT_INTENSITY = 0.3;

export const KING2_PART = {
  id: 'king_right2',
  partId: 'gallery.gold-kings-eight-designs',
  solid: 'Gold king, right 2: King 2',
  plinth: 'Plinth, right 2',
  glb: `${KING2_BASE_URL}/king2.glb`,
  albedo: `${KING2_BASE_URL}/king2_albedo.png`,
  normal: `${KING2_BASE_URL}/king2_normal.png`,
  orm: `${KING2_BASE_URL}/king2_orm.png`,
  fires: [
    { id: 'right2', png: `${KING2_BASE_URL}/king2_fire_right2.png`, meta: `${KING2_BASE_URL}/king2_fire_right2.json` },
    { id: 'right3', png: `${KING2_BASE_URL}/king2_fire_right3.png`, meta: `${KING2_BASE_URL}/king2_fire_right3.json` },
  ],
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

/**
 * Binds the two baked fire layers the first bay's way. The decode and the two sums are copied from
 * `src/world/gallery/bay1/rgbm.ts` (branch agent/blender-gallery-bay1, `applyRgbmPow4Lightmap`): RGBM power 4 from the
 * second UV set, added to the irradiance and, times 0.62 plus a warm floor, to the indirect specular term. What is
 * King 2's own: two layers in place of one, and `KING2_LIGHT_INTENSITY`.
 */
function applyKing2FireLayers(
  material: THREE.MeshStandardMaterial,
  layers: ReadonlyArray<{ tex: THREE.Texture; range: number }>,
): void {
  if (layers.length !== 2) throw new Error('King 2: two fire layers are expected');
  material.customProgramCacheKey = () => 'king2_fire_layers_v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uK2Fire0 = { value: layers[0].tex };
    shader.uniforms.uK2Fire1 = { value: layers[1].tex };
    shader.uniforms.uK2Range = { value: new THREE.Vector2(layers[0].range, layers[1].range) };
    shader.uniforms.uK2Intensity = { value: KING2_LIGHT_INTENSITY };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 uv1;\nvarying vec2 vK2LmUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvK2LmUv = uv1;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uK2Fire0;
        uniform sampler2D uK2Fire1;
        uniform vec2 uK2Range;
        uniform float uK2Intensity;
        varying vec2 vK2LmUv;
        vec3 k2DecodeRgbmPow4(vec4 t, float range) {
          float a2 = t.a * t.a;
          return t.rgb * (a2 * a2 * range);
        }`,
      )
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
        if (uK2Intensity > 0.0001) {
          vec3 lmLinear = (k2DecodeRgbmPow4(texture2D(uK2Fire0, vK2LmUv), uK2Range.x)
            + k2DecodeRgbmPow4(texture2D(uK2Fire1, vK2LmUv), uK2Range.y)) * uK2Intensity;
          irradiance += lmLinear + vec3(0.055, 0.030, 0.010) * uK2Intensity;
          radiance += lmLinear * 0.62 + vec3(0.085, 0.048, 0.016) * uK2Intensity;
        }`,
      );
  };
  material.needsUpdate = true;
}

/** Loads the figure. Its vertices are in the world's own coordinates: the group stays at the origin. */
export async function loadKing2(options: { baseUrl?: string } = {}): Promise<LoadedKing2> {
  const baseUrl = options.baseUrl ?? KING2_BASE_URL;
  const at = (url: string): string => url.replace(KING2_BASE_URL, baseUrl);
  const texLoader = new THREE.TextureLoader();
  // The baked fire light (bake_king2_light.py): one layer a torch, on the model's second UV set. Without it the gold,
  // which is metal and has almost no diffuse share, mirrors the dark of a scene that has no environment light.
  const fireLayers = await Promise.all(
    KING2_PART.fires.map(async (f) => {
      const res = await fetch(at(f.meta));
      if (!res.ok) throw new Error(`King 2: the baked light's data did not load: ${f.id}: ${res.status}`);
      const meta = (await res.json()) as LightmapMeta;
      const tex = await loadTexture(texLoader, at(f.png), THREE.NoColorSpace);
      tex.premultiplyAlpha = false;
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = 1;
      tex.needsUpdate = true;
      return { tex, range: meta.range };
    }),
  );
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
  applyKing2FireLayers(material, fireLayers);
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
      for (const l of fireLayers) l.tex.dispose();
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
