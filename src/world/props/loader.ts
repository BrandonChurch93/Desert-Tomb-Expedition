// Runtime browser-side loader for the Blender-authored Tomb Props & Relics Kit
// (public/assets/props/*.glb + 1024x1024 baked Albedo / Normal / ORM maps).
// Strictly local assets under /assets/props/; every material is non-emissive (emissive: false).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';

export const PROPS_ASSETS_BASE_URL = '/assets/props';

export const TOMB_PROP_IDS = [
  'brush',
  'canopic_jar',
  'urn_terracotta',
  'offering_bowl',
  'scarab_relic',
] as const;

export type TombPropId = (typeof TOMB_PROP_IDS)[number];

export interface PropAssetUrls {
  readonly glb: string;
  readonly albedo: string;
  readonly normal: string;
  readonly orm: string;
}

export function getPropAssetUrls(id: TombPropId): PropAssetUrls {
  const base = `${PROPS_ASSETS_BASE_URL}/${id}`;
  return {
    glb: `${base}.glb`,
    albedo: `${base}_albedo.png`,
    normal: `${base}_normal.png`,
    orm: `${base}_orm.png`,
  };
}

export interface LoadedTombProp {
  readonly id: TombPropId;
  readonly group: THREE.Group;
  readonly dispose: () => void;
}

export interface LoadTombPropOptions {
  readonly castShadow?: boolean;
  readonly receiveShadow?: boolean;
  readonly aoMapIntensity?: number;
  readonly envMapIntensity?: number;
}

interface CachedPropMaterial {
  material: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
}

const materialCache = new Map<TombPropId, Promise<CachedPropMaterial>>();

function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
  anisotropy = 4,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.flipY = false;
        tex.colorSpace = colorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        if (anisotropy > 1) tex.anisotropy = anisotropy;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

function getPropMaterial(id: TombPropId): Promise<CachedPropMaterial> {
  let pending = materialCache.get(id);
  if (!pending) {
    const urls = getPropAssetUrls(id);
    const texLoader = new THREE.TextureLoader();
    pending = Promise.all([
      loadTexture(texLoader, urls.albedo, THREE.SRGBColorSpace, 8),
      loadTexture(texLoader, urls.normal, THREE.NoColorSpace, 4),
      loadTexture(texLoader, urls.orm, THREE.NoColorSpace, 4),
    ]).then(([albedo, normal, orm]) => {
      const material = new THREE.MeshStandardMaterial({
        name: `tomb_prop_${id}_pbr`,
        map: albedo,
        normalMap: normal,
        normalScale: new THREE.Vector2(1.0, 1.0),
        aoMap: orm,
        aoMapIntensity: 0.75,
        roughnessMap: orm,
        roughness: 1.0,
        metalnessMap: orm,
        metalness: 1.0,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
        envMapIntensity: 0.85,
      });
      return { material, textures: [albedo, normal, orm] };
    }).catch((err) => {
      if (materialCache.get(id) === pending) {
        materialCache.delete(id);
      }
      throw err;
    });
    materialCache.set(id, pending);
  }
  return pending;
}

export async function loadTombProp(
  id: TombPropId,
  options: LoadTombPropOptions = {},
): Promise<LoadedTombProp> {
  const urls = getPropAssetUrls(id);
  const gltfLoader = new GLTFLoader();
  const [gltf, pbr] = await Promise.all([
    gltfLoader.loadAsync(urls.glb),
    getPropMaterial(id),
  ]);

  const castShadow = options.castShadow ?? true;
  const receiveShadow = options.receiveShadow ?? true;

  if (options.aoMapIntensity !== undefined) {
    pbr.material.aoMapIntensity = options.aoMapIntensity;
  }
  if (options.envMapIntensity !== undefined) {
    pbr.material.envMapIntensity = options.envMapIntensity;
  }

  const group = new THREE.Group();
  group.name = `tomb_prop_${id}`;
  group.add(gltf.scene);

  group.traverse((obj) => {
    const propKey = `tomb_prop_${id}`;
    const resolved = resolveObjectPartId(obj, propKey);
    const standin = isPartStandIn(resolved);
    obj.userData = {
      ...obj.userData,
      unit: 'props',
      partId: resolved ?? propKey,
      propId: id,
      isStandIn: standin,
      standin,
      emissive: false,
    };
    if (obj instanceof THREE.Mesh) {
      obj.material = pbr.material;
      obj.castShadow = castShadow;
      obj.receiveShadow = receiveShadow;
      const geo = obj.geometry;
      if (geo && !geo.attributes.uv1 && geo.attributes.uv) {
        geo.setAttribute('uv1', geo.attributes.uv);
      }
    }
  });

  return {
    id,
    group,
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
    },
  };
}

export async function loadAllTombProps(
  options?: LoadTombPropOptions,
): Promise<Record<TombPropId, LoadedTombProp>> {
  const entries = await Promise.all(
    TOMB_PROP_IDS.map(async (id) => [id, await loadTombProp(id, options)] as const),
  );
  return Object.fromEntries(entries) as Record<TombPropId, LoadedTombProp>;
}

export async function disposePropsMaterialCache(): Promise<void> {
  const all = Array.from(materialCache.values());
  materialCache.clear();
  for (const promise of all) {
    try {
      const bundle = await promise;
      bundle.material.dispose();
      for (const t of bundle.textures) t.dispose();
    } catch {
      // ignore rejected loads during teardown
    }
  }
}
