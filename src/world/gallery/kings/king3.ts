// Loader for King 3 of the gallery of kings (left 3): rayed crown, mace and spear, teal diamond robe.
// The figure is made in headless Blender from MPFB's CC0 base by pipeline/blender/gallery/kings/king3/.
// It loads only from the site's own public/assets/gallery/kings/king3/ folder. In work.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { evaluateFlameState } from '../bay1/flame';
import { makeTransform } from '../geometry';
import { GALLERY_KINGS, GALLERY_TORCHES, type GalleryKingSpec } from '../spec';

export const KING3_BASE_URL = '/assets/gallery/kings/king3';
export const KING3_PART_ID = 'gallery.gold-kings-eight-designs';
export const KING3_FILES = {
  glb: `${KING3_BASE_URL}/king3.glb`,
  albedo: `${KING3_BASE_URL}/maps/king3_albedo.png`,
  normal: `${KING3_BASE_URL}/maps/king3_normal.png`,
  orm: `${KING3_BASE_URL}/maps/king3_orm.png`,
} as const;

/**
 * The fire layers baked onto the figure's second UV set (TEXCOORD_1), one layer a fire, packed as the
 * first bay packs fires_left2.png (RGBM with the multiplier to the power 4; see ../bay1/rgbm.ts):
 * the four torches nearest to his plinth among the six that the look view lights.
 */
export const KING3_FIRES = [
  { id: 'left_3', side: 'left', pillarNumber: 3 },
  { id: 'left_4', side: 'left', pillarNumber: 4 },
  { id: 'right_3', side: 'right', pillarNumber: 3 },
  { id: 'right_4', side: 'right', pillarNumber: 4 },
] as const;

/** Index of each fire layer's torch in the gallery's 16 lit flags (GALLERY_TORCHES). */
export function king3FireTorchIndices(): number[] {
  return KING3_FIRES.map((f) => {
    const t = GALLERY_TORCHES.find((x) => x.side === f.side && x.pillarNumber === f.pillarNumber);
    if (!t) throw new Error(`King 3: no torch on pillar ${f.side} ${f.pillarNumber}`);
    return t.index;
  });
}

export interface King3FireMeta {
  readonly fireId: string;
  readonly encoding: 'rgbm_pow4';
  readonly power: number;
  readonly range: number;
  readonly firePosition: readonly [number, number, number];
}

/** The figure's height in metres, soles to the crown's top. */
export const KING3_HEIGHT_M = 3.5;

const DEG2RAD = Math.PI / 180;

/** The staging slot King 3 stands in: left side, third plinth (world/layout.json, Area 7, "left 3"). */
export function king3Spec(): GalleryKingSpec {
  const spec = GALLERY_KINGS.find((k) => k.side === 'left' && k.designId === 3);
  if (!spec) throw new Error('King 3 has no slot in GALLERY_KINGS');
  return spec;
}

/**
 * The lean as contact (the lead's ruling of Dec 3, 2026, 07:19 MST): contact, never a body inside another.
 * No vertex lies deeper than 0.005 m inside pillar left 3 or the plinth's top. These are the tilt and the
 * offset (metres, world axes) from the placing in world/layout.json that bring the deepest point to the
 * pillar's surface and set the soles' edge on the plinth's top, found by
 * pipeline/blender/gallery/kings/king3/solve_lean.py and written to lean_contact.json beside it.
 * world/layout.json is not changed: the lead enters these numbers.
 */
export const KING3_LEAN_CONTACT = {
  tiltZDeg: 18.0,
  offset: [0.0, 0.0821, -0.2678] as const,
} as const;

/**
 * The world matrix of the figure. Its own space: origin at the soles, +y up, +z the way it faces.
 * Same pivot, order and sign as the staging king (src/world/gallery/kings.ts): soles on the plinth's
 * top (y = spec.y - 1.75 = -2.80), turned to face the aisle, then tilted about its own forward axis.
 * The tilt and the offset are KING3_LEAN_CONTACT's. `upright` leaves both out. `layout` gives the
 * layout's own placing (tilt_z_deg 18, no offset), where the staging king lies.
 */
export function king3WorldMatrix(options: { upright?: boolean; layout?: boolean } = {}): THREE.Matrix4 {
  const spec = king3Spec();
  const facingY = spec.side === 'left' ? Math.PI / 2 : -Math.PI / 2;
  if (options.upright) return makeTransform(spec.x, spec.y - 1.75, spec.z, 0, facingY, 0);
  if (options.layout) return makeTransform(spec.x, spec.y - 1.75, spec.z, 0, facingY, spec.tiltZDeg * DEG2RAD);
  const [ox, oy, oz] = KING3_LEAN_CONTACT.offset;
  return makeTransform(spec.x + ox, spec.y - 1.75 + oy, spec.z + oz, 0, facingY, KING3_LEAN_CONTACT.tiltZDeg * DEG2RAD);
}

/**
 * The staging king's own space box that is hidden once King 3 has loaded (metres, in the space of
 * king3WorldMatrix({ layout: true }), where the staging king lies). It starts just above the plinth's top so that the plinth stays.
 */
export const KING3_STAGING_BOX = {
  min: [-0.95, 0.005, -0.75] as const,
  max: [0.95, 3.75, 0.75] as const,
};

export interface LoadedKing3 {
  readonly group: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly triangles: number;
  readonly fires: readonly King3FireMeta[];
  /** Sets the fire layers from the gallery's 16 lit flags; the tick drives each fire's flicker. */
  readonly setLitTorches: (litFlags: readonly boolean[], tick?: number) => void;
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
 * The lead's rule for every king until the hall's light is decided as one way for all gold (Dec 3, 2026):
 * the fire layers are bound at 0.3 of the bay's strength, the layers' light and the bay's warm floors alike,
 * so that the gold keeps its dark and its modelling.
 */
export const KING3_LIGHT_INTENSITY = 0.3;

/**
 * Ruled to 0 by the lead (Dec 3, 2026, 07:19 MST): "a fill with no thing behind it". It drew the colour of the
 * light on the texels that are not metal toward grey. At 0 its block is not written into the shader at all.
 * The light is the hall's matter (src/world/gallery/lighting.ts, to come); the stone's albedo is checked
 * against the sheet's teal by pipeline/blender/gallery/kings/king3/measure_teal.py.
 */
export const KING3_STONE_LIGHT_NEUTRAL = 0;

interface King3LightUniforms {
  uKing3Lm0: { value: THREE.Texture | null };
  uKing3Lm1: { value: THREE.Texture | null };
  uKing3Lm2: { value: THREE.Texture | null };
  uKing3Lm3: { value: THREE.Texture | null };
  uKing3Range: { value: THREE.Vector4 };
  uKing3Intensity: { value: THREE.Vector4 };
}

/**
 * Binds the fire layers as the first bay's loader binds its one (../bay1/rgbm.ts, applyRgbmPow4Lightmap,
 * copied here because that file may not be edited): decoded on TEXCOORD_1 into the irradiance and, with the
 * bay's own factors, into the indirect specular term. The only difference: four layers are summed.
 */
function applyKing3FireLayers(material: THREE.MeshStandardMaterial, uniforms: King3LightUniforms): void {
  material.customProgramCacheKey = () => `king3_rgbm_pow4_x4_v4_${KING3_LIGHT_INTENSITY.toFixed(3)}_${KING3_STONE_LIGHT_NEUTRAL.toFixed(3)}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 uv1;\nvarying vec2 vKing3LmUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvKing3LmUv = uv1;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uKing3Lm0;
        uniform sampler2D uKing3Lm1;
        uniform sampler2D uKing3Lm2;
        uniform sampler2D uKing3Lm3;
        uniform vec4 uKing3Range;
        uniform vec4 uKing3Intensity;
        varying vec2 vKing3LmUv;
        vec3 king3Layer(sampler2D lm, float range, float intensity) {
          vec4 t = texture2D(lm, vKing3LmUv);
          float a2 = t.a * t.a;
          return t.rgb * (a2 * a2 * range * intensity);
        }`,
      )
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
        float king3Any = max(max(uKing3Intensity.x, uKing3Intensity.y), max(uKing3Intensity.z, uKing3Intensity.w));
        if (king3Any > 0.0001) {
          vec3 king3Lm = king3Layer(uKing3Lm0, uKing3Range.x, uKing3Intensity.x)
            + king3Layer(uKing3Lm1, uKing3Range.y, uKing3Intensity.y)
            + king3Layer(uKing3Lm2, uKing3Range.z, uKing3Intensity.z)
            + king3Layer(uKing3Lm3, uKing3Range.w, uKing3Intensity.w);
          king3Lm *= ${KING3_LIGHT_INTENSITY.toFixed(3)}; // King 3: the lead's rule of Dec 3, the fire layers at 0.3 of the bay's strength
          king3Any *= ${KING3_LIGHT_INTENSITY.toFixed(3)};
          irradiance += king3Lm + vec3(0.055, 0.030, 0.010) * king3Any;
          radiance += king3Lm * 0.62 + vec3(0.085, 0.048, 0.016) * king3Any;
        }`,
      )
      .replace(
        '#include <lights_fragment_end>',
        KING3_STONE_LIGHT_NEUTRAL > 0
          ? `#include <lights_fragment_end>
        {
          // King 3: the teal stays teal. The light that falls on the stone (the fire layers and the hall's lamps alike)
          // is drawn toward grey of the same luminance, in the diffuse terms only and by the texel's share that is not metal.
          float king3Neutral = ${KING3_STONE_LIGHT_NEUTRAL.toFixed(3)} * (1.0 - metalnessFactor);
          vec3 king3Albedo = max(material.diffuseColor, vec3(0.0001));
          vec3 king3Direct = reflectedLight.directDiffuse / king3Albedo;
          vec3 king3Indirect = reflectedLight.indirectDiffuse / king3Albedo;
          reflectedLight.directDiffuse = mix(king3Direct, vec3(dot(king3Direct, vec3(0.2126, 0.7152, 0.0722))), king3Neutral) * king3Albedo;
          reflectedLight.indirectDiffuse = mix(king3Indirect, vec3(dot(king3Indirect, vec3(0.2126, 0.7152, 0.0722))), king3Neutral) * king3Albedo;
        }`
          : '#include <lights_fragment_end>',
      );
  };
  material.needsUpdate = true;
}

/** Loads King 3 (model, its three maps and its fire layers) and places it as the layout gives it. */
export async function loadKing3(options: { baseUrl?: string; upright?: boolean; seed?: number } = {}): Promise<LoadedKing3> {
  const baseUrl = options.baseUrl ?? KING3_BASE_URL;
  const seed = options.seed ?? 1;
  const url = (u: string): string => u.replace(KING3_BASE_URL, baseUrl);
  const texLoader = new THREE.TextureLoader();
  const [gltf, albedo, normal, orm] = await Promise.all([
    new GLTFLoader().loadAsync(url(KING3_FILES.glb)),
    loadTexture(texLoader, url(KING3_FILES.albedo), THREE.SRGBColorSpace),
    loadTexture(texLoader, url(KING3_FILES.normal), THREE.NoColorSpace),
    loadTexture(texLoader, url(KING3_FILES.orm), THREE.NoColorSpace),
  ]);

  const fires: King3FireMeta[] = [];
  const fireTextures: THREE.Texture[] = [];
  for (const f of KING3_FIRES) {
    const res = await fetch(`${baseUrl}/fires_${f.id}.json`);
    if (!res.ok) throw new Error(`King 3: fire layer ${f.id} has no metadata: ${res.status}`);
    fires.push((await res.json()) as King3FireMeta);
    // linear, alpha not premultiplied, top row first, no mipmaps: as the bay's layer is read
    const lm = await loadTexture(texLoader, `${baseUrl}/fires_${f.id}.png`, THREE.NoColorSpace);
    lm.premultiplyAlpha = false;
    lm.generateMipmaps = false;
    lm.anisotropy = 1;
    lm.minFilter = THREE.LinearFilter;
    lm.magFilter = THREE.LinearFilter;
    lm.needsUpdate = true;
    fireTextures.push(lm);
  }
  const lightUniforms: King3LightUniforms = {
    uKing3Lm0: { value: fireTextures[0] },
    uKing3Lm1: { value: fireTextures[1] },
    uKing3Lm2: { value: fireTextures[2] },
    uKing3Lm3: { value: fireTextures[3] },
    uKing3Range: { value: new THREE.Vector4(fires[0].range, fires[1].range, fires[2].range, fires[3].range) },
    uKing3Intensity: { value: new THREE.Vector4(0, 0, 0, 0) },
  };

  const material = new THREE.MeshStandardMaterial({
    name: 'king3_mat',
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

  applyKing3FireLayers(material, lightUniforms);

  const torchIndices = king3FireTorchIndices();
  const setLitTorches = (litFlags: readonly boolean[], tick = 0): void => {
    const v = torchIndices.map((ti, i) => (litFlags[ti] ? evaluateFlameState(tick, seed + 31 * (i + 1)).flicker : 0));
    lightUniforms.uKing3Intensity.value.set(v[0], v[1], v[2], v[3]);
  };

  const group = new THREE.Group();
  group.name = 'gallery_king3_built';
  group.userData = { standin: false, builtBy: 'blender', king: 3, areaId: '7', unit: 'gallery', status: 'in work' };

  const meshes: THREE.Mesh[] = [];
  const disposables: Array<{ dispose(): void }> = [albedo, normal, orm, material, ...fireTextures];
  let triangles = 0;
  gltf.scene.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.material = material;
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData = { standin: false, builtBy: 'blender', king: 3, areaId: '7', unit: 'gallery', partId: KING3_PART_ID };
      const g = child.geometry as THREE.BufferGeometry;
      triangles += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
      meshes.push(child);
      disposables.push(g);
    }
  });
  gltf.scene.name = 'king3';
  group.add(gltf.scene);

  group.matrixAutoUpdate = false;
  group.matrix.copy(king3WorldMatrix({ upright: options.upright }));
  group.updateMatrixWorld(true);

  return { group, meshes, triangles, fires, setLitTorches, dispose: () => { for (const d of disposables) d.dispose(); } };
}

/**
 * Hides the staging king at King 3's plinth without deleting it: every staging mesh and its stand-in
 * flag stay in the scene; fragments inside the staging king's own leaning box are discarded.
 * Works beside the first bay's hider (it chains whatever onBeforeCompile is already set).
 */
export function hideKing3CodeStaging(stagingMeshes: readonly THREE.Mesh[]): void {
  const inv = new THREE.Matrix4().copy(king3WorldMatrix({ layout: true })).invert();
  const uniforms = {
    uKing3Inv: { value: inv },
    uKing3Min: { value: new THREE.Vector3(...KING3_STAGING_BOX.min) },
    uKing3Max: { value: new THREE.Vector3(...KING3_STAGING_BOX.max) },
  };
  const patched = new Set<THREE.Material>();
  for (const mesh of stagingMeshes) {
    if (mesh.name === 'gallery_giant_scorpion') continue;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat || patched.has(mat)) continue;
      patched.add(mat);
      const prevCompile = mat.onBeforeCompile;
      const prevKey = mat.customProgramCacheKey;
      mat.customProgramCacheKey = () => `${prevKey ? prevKey.call(mat) : mat.type}_staging_hide_king3`;
      mat.onBeforeCompile = (shader, renderer) => {
        if (prevCompile) prevCompile.call(mat, shader, renderer);
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vKing3WorldPos;')
          .replace(
            '#include <worldpos_vertex>',
            `#include <worldpos_vertex>
            vec4 king3Wp = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              king3Wp = instanceMatrix * king3Wp;
            #endif
            vKing3WorldPos = (modelMatrix * king3Wp).xyz;`,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying vec3 vKing3WorldPos;\nuniform mat4 uKing3Inv;\nuniform vec3 uKing3Min;\nuniform vec3 uKing3Max;',
          )
          .replace(
            '#include <clipping_planes_fragment>',
            `#include <clipping_planes_fragment>
            vec3 king3Local = (uKing3Inv * vec4(vKing3WorldPos, 1.0)).xyz;
            if (all(greaterThanEqual(king3Local, uKing3Min)) && all(lessThanEqual(king3Local, uKing3Max))) {
              discard;
            }`,
          );
      };
      mat.needsUpdate = true;
    }
  }
}
