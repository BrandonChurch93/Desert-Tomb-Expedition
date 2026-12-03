// Loader for King 6 of the gallery of kings (plinth "left 2"), built in headless Blender from the MPFB base.
// In work. Loads only from the site's own public/assets/gallery/kings/king6/ folder: no outside host.
// The model holds world coordinates: soles on the plinth's top (y = -2.80), 3.5 m to the crown's top, facing +X.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KING6_BASE_URL = '/assets/gallery/kings/king6';

/** King 6's place, as world/layout.json has it ("Gold king, left 2: King 6" on "Plinth, left 2"). */
export const KING6_PLACE = {
  kingName: 'Gold king, left 2: King 6',
  plinthName: 'Plinth, left 2',
  x: -3.85,
  z: -78.9,
  solesY: -2.8,
  heightM: 3.5,
  faces: '+X',
} as const;

export const KING6_PART = {
  id: 'king6',
  partId: 'gallery.gold-kings-eight-designs',
  glb: `${KING6_BASE_URL}/king6.glb`,
  albedo: `${KING6_BASE_URL}/king6_albedo.png`,
  normal: `${KING6_BASE_URL}/king6_normal.png`,
  orm: `${KING6_BASE_URL}/king6_orm.png`,
} as const;

/**
 * The fire light of King 6's place, baked onto his second UV set: one layer a fire, the two torches nearest to his
 * plinth among the six the look view lights. `torchIndex` is the fire's index in the gallery's lit flags.
 */
export const KING6_FIRE_LAYERS = [
  { fireId: 'left_2', torchIndex: 0, png: `${KING6_BASE_URL}/king6_fires_left2.png`, meta: `${KING6_BASE_URL}/king6_fires_left2.json` },
  { fireId: 'left_3', torchIndex: 1, png: `${KING6_BASE_URL}/king6_fires_left3.png`, meta: `${KING6_BASE_URL}/king6_fires_left3.json` },
] as const;

/** The fire layers are bound at 0.3 of the bay's strength (the lead's rule of Dec 3 for every king, until the hall's light is decided). */
export const KING6_LIGHT_INTENSITY = 0.3;
export const KING6_RGBM_POWER = 4;

/** Decodes one texel of a fire layer as the shader does: linear = (rgb / 255) * (a / 255)^4 * range. */
export function decodeKing6Rgbm(r8: number, g8: number, b8: number, a8: number, range: number): [number, number, number] {
  const m = Math.pow(a8 / 255, KING6_RGBM_POWER) * range;
  return [(r8 / 255) * m, (g8 / 255) * m, (b8 / 255) * m];
}

interface King6LightUniforms {
  uKing6Lm0: { value: THREE.Texture | null };
  uKing6Lm1: { value: THREE.Texture | null };
  uKing6Range: { value: THREE.Vector2 };
  uKing6Lit: { value: THREE.Vector2 };
}

/**
 * Binds the two fire layers the bay's way (src/world/gallery/bay1/rgbm.ts, copied and widened to two layers): sampled
 * on TEXCOORD_1, decoded, and added into the irradiance and into the indirect specular term with the bay's factors.
 */
function applyKing6FireLight(material: THREE.MeshStandardMaterial, uniforms: King6LightUniforms): void {
  material.customProgramCacheKey = () => 'king6_rgbm_pow4_two_fires_v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uKing6Lm0 = uniforms.uKing6Lm0;
    shader.uniforms.uKing6Lm1 = uniforms.uKing6Lm1;
    shader.uniforms.uKing6Range = uniforms.uKing6Range;
    shader.uniforms.uKing6Lit = uniforms.uKing6Lit;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec2 uv1;
        varying vec2 vKing6LmUv;`,
      )
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        vKing6LmUv = uv1;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uKing6Lm0;
        uniform sampler2D uKing6Lm1;
        uniform vec2 uKing6Range;
        uniform vec2 uKing6Lit;
        varying vec2 vKing6LmUv;
        vec3 king6Fire(sampler2D layer, float range) {
          vec4 t = texture2D(layer, vKing6LmUv);
          float a2 = t.a * t.a;
          return t.rgb * (a2 * a2 * range);
        }`,
      )
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
        float king6Any = max(uKing6Lit.x, uKing6Lit.y) * ${KING6_LIGHT_INTENSITY.toFixed(3)};
        if (king6Any > 0.0001) {
          vec3 king6Lm = (king6Fire(uKing6Lm0, uKing6Range.x) * uKing6Lit.x + king6Fire(uKing6Lm1, uKing6Range.y) * uKing6Lit.y) * ${KING6_LIGHT_INTENSITY.toFixed(3)};
          irradiance += king6Lm + vec3(0.055, 0.030, 0.010) * king6Any;
          radiance += king6Lm * 0.62 + vec3(0.085, 0.048, 0.016) * king6Any;
        }`,
      );
  };
  material.needsUpdate = true;
}

/** The box in which the staging figure of King 6 stands: above the plinth's top, round the king's place. */
export const KING6_STAGING_BOX = {
  min: [-4.45, -2.795, -79.6] as const,
  max: [-3.0, 1.2, -78.2] as const,
} as const;

export interface LoadedGalleryKing6 {
  readonly group: THREE.Group;
  readonly meshes: THREE.Mesh[];
  /** Sets which of the gallery's torches burn (the gallery's lit flags); the fire layers follow. */
  readonly setLitTorches: (litFlags: readonly boolean[]) => void;
  readonly fireRanges: readonly [number, number];
  readonly dispose: () => void;
}

function loadTexture(loader: THREE.TextureLoader, url: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.flipY = false; // glTF UVs: the picture's top row first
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

/** Loads King 6 (.glb with UVMap and a second UV set, albedo, normal and ORM maps at 2048, two fire layers at 1024). */
export async function loadGalleryKing6(options: { baseUrl?: string } = {}): Promise<LoadedGalleryKing6> {
  const baseUrl = options.baseUrl ?? KING6_BASE_URL;
  const at = (url: string): string => url.replace(KING6_BASE_URL, baseUrl);
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();
  const [gltf, albedoTex, normalTex, ormTex] = await Promise.all([
    gltfLoader.loadAsync(at(KING6_PART.glb)),
    loadTexture(texLoader, at(KING6_PART.albedo), THREE.SRGBColorSpace),
    loadTexture(texLoader, at(KING6_PART.normal), THREE.NoColorSpace),
    loadTexture(texLoader, at(KING6_PART.orm), THREE.NoColorSpace),
  ]);
  const lightLayers = await Promise.all(
    KING6_FIRE_LAYERS.map(async (layer) => {
      const res = await fetch(at(layer.meta));
      if (!res.ok) throw new Error(`King 6: fire layer ${layer.fireId} has no metadata (${res.status})`);
      const meta = (await res.json()) as { range: number };
      // linear, alpha not premultiplied, the picture's top row first
      const tex = await loadTexture(texLoader, at(layer.png), THREE.NoColorSpace);
      tex.premultiplyAlpha = false;
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = 1;
      tex.needsUpdate = true;
      return { tex, range: meta.range };
    }),
  );
  const lightUniforms: King6LightUniforms = {
    uKing6Lm0: { value: lightLayers[0].tex },
    uKing6Lm1: { value: lightLayers[1].tex },
    uKing6Range: { value: new THREE.Vector2(lightLayers[0].range, lightLayers[1].range) },
    uKing6Lit: { value: new THREE.Vector2(0, 0) },
  };
  const mat = new THREE.MeshStandardMaterial({
    name: 'king6_mat',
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
  applyKing6FireLight(mat, lightUniforms);
  const disposables: Array<{ dispose(): void }> = [albedoTex, normalTex, ormTex, mat, lightLayers[0].tex, lightLayers[1].tex];
  const group = new THREE.Group();
  group.name = 'gallery_king6_built';
  group.userData = { standin: false, builtBy: 'blender', king: 'King 6', plinth: 'left 2', areaId: '7', unit: 'gallery' };
  const meshes: THREE.Mesh[] = [];
  gltf.scene.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.material = mat;
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData = {
        standin: false,
        builtBy: 'blender',
        king: 'King 6',
        areaId: '7',
        unit: 'gallery',
        partId: KING6_PART.partId,
      };
      meshes.push(child);
      disposables.push(child.geometry);
    }
  });
  gltf.scene.name = 'king6';
  group.add(gltf.scene);
  return {
    group,
    meshes,
    setLitTorches: (litFlags: readonly boolean[]) => {
      lightUniforms.uKing6Lit.value.set(
        litFlags[KING6_FIRE_LAYERS[0].torchIndex] ? 1.0 : 0.0,
        litFlags[KING6_FIRE_LAYERS[1].torchIndex] ? 1.0 : 0.0,
      );
    },
    fireRanges: [lightLayers[0].range, lightLayers[1].range],
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** True for a point inside the box of King 6's staging figure. */
export function inKing6StagingBox(x: number, y: number, z: number): boolean {
  const b = KING6_STAGING_BOX;
  return x >= b.min[0] && x <= b.max[0] && y >= b.min[1] && y <= b.max[1] && z >= b.min[2] && z <= b.max[2];
}

/**
 * Hides the staging figure at King 6's plinth without deleting it: the kings' staging meshes stay in the scene with
 * their stand-in flags, and their materials drop the fragments inside King 6's box. Call it after the first bay's
 * hider has run, so that this patch wraps that one.
 */
export function hideKing6CodeStaging(stagingMeshes: readonly THREE.Mesh[]): number {
  const patched = new Set<THREE.Material>();
  const b = KING6_STAGING_BOX;
  const f = (n: number): string => n.toFixed(4);
  for (const mesh of stagingMeshes) {
    if (!mesh.name.startsWith('gallery_kings_')) continue;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat || patched.has(mat)) continue;
      patched.add(mat);
      const prevCompile = mat.onBeforeCompile;
      const prevKey = mat.customProgramCacheKey;
      mat.customProgramCacheKey = () => `${prevKey ? prevKey.call(mat) : ''}|staging_hide_king6`;
      mat.onBeforeCompile = (shader, renderer) => {
        if (prevCompile) prevCompile.call(mat, shader, renderer);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `#include <common>\nvarying vec3 vKing6ClipWorldPos;`)
          .replace(
            '#include <worldpos_vertex>',
            `#include <worldpos_vertex>\nvKing6ClipWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\nvarying vec3 vKing6ClipWorldPos;`)
          .replace(
            '#include <clipping_planes_fragment>',
            `#include <clipping_planes_fragment>
            if (vKing6ClipWorldPos.x >= ${f(b.min[0])} && vKing6ClipWorldPos.x <= ${f(b.max[0])} &&
                vKing6ClipWorldPos.y >= ${f(b.min[1])} && vKing6ClipWorldPos.y <= ${f(b.max[1])} &&
                vKing6ClipWorldPos.z >= ${f(b.min[2])} && vKing6ClipWorldPos.z <= ${f(b.max[2])}) {
              discard;
            }`,
          );
      };
      mat.needsUpdate = true;
    }
  }
  return patched.size;
}
