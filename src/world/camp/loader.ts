// Runtime loader for Blender-authored Dig Camp (Area 1), Tomb Front (Area 2),
// and Entry Ramp (Area 3) hero GLB meshes + baked 1024px Cycles PBR maps under public/assets/camp/.
// Clean fallback: when running outside a browser (e.g., Vitest) or if assets fail to fetch,
// callers keep their synchronous code-staged stand-in geometry untouched.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';
import { CAMP_ROUTE_CLIFF_MESH, CAMP_ROUTE_OPEN, openCanyonRoute } from './route';
import { CAMP_GROUND_APRON, CAMP_GROUND_SAND_PART, buildCampGroundApron } from './ground';
import { CAMP_GROUND_BEND_FILL, buildCampBendFillMesh } from './groundBendFill';
import { CAMP_GROUND_COURT, CAMP_GROUND_SURFACE, CAMP_GROUND_SURFACE_MESH, buildCampGroundRound2 } from './groundSurface';

export type CampAssetUnit = 'camp' | 'front' | 'ramp';

export const CAMP_ASSETS_BASE_URL = '/assets/camp';

export interface CampUnitAssetSpec {
  readonly unit: CampAssetUnit;
  readonly areaId: string;
  readonly glb: string;
  readonly albedo: string;
  readonly normal: string;
  readonly orm: string;
  readonly metallicParts: readonly string[];
}

export const CAMP_UNIT_ASSET_SPECS: Record<CampAssetUnit, CampUnitAssetSpec> = {
  camp: {
    unit: 'camp',
    areaId: '1',
    glb: 'camp_hero.glb',
    albedo: 'camp_albedo.png',
    normal: 'camp_normal.png',
    orm: 'camp_orm.png',
    metallicParts: ['camp_metal_cans_hero', 'camp_oil_lantern_hero', 'camp_spade_blade_hero'],
  },
  front: {
    unit: 'front',
    areaId: '2',
    glb: 'tomb_front_hero.glb',
    albedo: 'front_albedo.png',
    normal: 'front_normal.png',
    orm: 'front_orm.png',
    metallicParts: [],
  },
  ramp: {
    unit: 'ramp',
    areaId: '3',
    glb: 'entry_ramp_hero.glb',
    albedo: 'ramp_albedo.png',
    normal: 'ramp_normal.png',
    orm: 'ramp_orm.png',
    metallicParts: ['ramp_brazier_hero'],
  },
};

export interface LoadedCampHeroUnit {
  readonly unit: CampAssetUnit;
  readonly group: THREE.Group;
  readonly meshesByName: ReadonlyMap<string, THREE.Mesh>;
  readonly dispose: () => void;
}

function loadTexture(loader: THREE.TextureLoader, url: string, isColor: boolean): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.flipY = false;
        tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(`Failed to load texture ${url}`)),
    );
  });
}

function ensureUv2(geom: THREE.BufferGeometry): void {
  const uv = geom.getAttribute('uv');
  if (uv && !geom.getAttribute('uv1')) {
    geom.setAttribute('uv1', uv);
  }
}

/**
 * Loads one Blender-authored hero unit (`camp`, `front`, or `ramp`) with its baked
 * albedo, tangent-space normal, and packed ORM (R=AO, G=Roughness, B=Metalness) maps.
 * Matte stone/fabric/wood use strictly zero emissive (`emissive: 0x000000`, `emissiveIntensity: 0`).
 */
export async function loadCampAreaHero(
  unit: CampAssetUnit,
  baseUrl = CAMP_ASSETS_BASE_URL,
): Promise<LoadedCampHeroUnit> {
  const spec = CAMP_UNIT_ASSET_SPECS[unit];
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoTex, normalTex, ormTex] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/${spec.glb}`),
    loadTexture(texLoader, `${baseUrl}/${spec.albedo}`, true),
    loadTexture(texLoader, `${baseUrl}/${spec.normal}`, false),
    loadTexture(texLoader, `${baseUrl}/${spec.orm}`, false),
  ]);

  const matteMat = new THREE.MeshStandardMaterial({
    name: `${unit}_baked_matte`,
    map: albedoTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: ormTex,
    aoMapIntensity: 0.72,
    roughnessMap: ormTex,
    roughness: 1.0,
    metalness: 0.04,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const metalMat =
    spec.metallicParts.length > 0
      ? new THREE.MeshStandardMaterial({
          name: `${unit}_baked_metal`,
          map: albedoTex,
          normalMap: normalTex,
          normalScale: new THREE.Vector2(0.85, 0.85),
          aoMap: ormTex,
          aoMapIntensity: 0.65,
          roughnessMap: ormTex,
          roughness: 0.52,
          metalness: 0.52,
          emissive: new THREE.Color(0x000000),
          emissiveIntensity: 0,
        })
      : null;

  const metallicSet = new Set(spec.metallicParts);
  const group = new THREE.Group();
  group.name = `${unit}_blender_hero`;
  group.userData = {
    unit: spec.unit,
    areaId: spec.areaId,
  };

  const meshesByName = new Map<string, THREE.Mesh>();
  const geometries: THREE.BufferGeometry[] = [];

  // the ground beside and beyond the canyon's floor (ground.ts): new sand and rocks in the camp's own material
  if (CAMP_GROUND_APRON && unit === 'camp') {
    const apron = buildCampGroundApron(matteMat);
    gltf.scene.add(apron.rocks);
    // round 2's better surface (groundSurface.ts) stands in the place of round 1's sand
    if (CAMP_GROUND_SURFACE) apron.sand.geometry.dispose();
    else gltf.scene.add(apron.sand);
  }

  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      // the walking route through the cliffs is opened in the loaded copy (route.ts); the file is as it was
      if (CAMP_ROUTE_OPEN && obj.name === CAMP_ROUTE_CLIFF_MESH) openCanyonRoute(obj.geometry);
      ensureUv2(obj.geometry);
      geometries.push(obj.geometry);
      const isMetal = metallicSet.has(obj.name);
      obj.material = isMetal && metalMat ? metalMat : matteMat;
      obj.castShadow = !obj.name.includes('sand_terrain') && !obj.name.includes('sand_drifts');
      obj.receiveShadow = true;
      const resolved = resolveObjectPartId(obj);
      const standin = isPartStandIn(resolved);
      obj.userData = {
        isStandIn: standin,
        standin,
        unit: spec.unit,
        areaId: spec.areaId,
        partId: resolved ?? obj.name,
      };
      meshesByName.set(obj.name, obj);
    }
  });

  // round 2 (groundSurface.ts): the court's ground, and the apron in the walking strip's own sand; added after the
  // pass above so they keep their own material
  let disposeGround = (): void => {};
  if (CAMP_GROUND_APRON && unit === 'camp' && (CAMP_GROUND_COURT || CAMP_GROUND_SURFACE)) {
    const round2 = buildCampGroundRound2(matteMat, meshesByName.get('camp_sand_terrain_hero') ?? null);
    const ground = [...round2.meshes];
    // round 3 (groundBendFill.ts): the fill of the trough at the court slab's end, in the apron's own material
    const apronMesh = round2.meshes.find((m) => m.name === CAMP_GROUND_SURFACE_MESH);
    const fill = CAMP_GROUND_BEND_FILL && apronMesh ? buildCampBendFillMesh(apronMesh.material as THREE.Material) : null;
    if (fill) ground.push(fill);
    for (const mesh of ground) {
      ensureUv2(mesh.geometry);
      const standin = isPartStandIn(CAMP_GROUND_SAND_PART);
      mesh.userData = { isStandIn: standin, standin, unit: spec.unit, areaId: spec.areaId, partId: CAMP_GROUND_SAND_PART };
      gltf.scene.add(mesh);
      meshesByName.set(mesh.name, mesh);
    }
    disposeGround = () => {
      fill?.geometry.dispose();
      round2.dispose();
    };
  }

  group.add(gltf.scene);

  return {
    unit,
    group,
    meshesByName,
    dispose: () => {
      disposeGround();
      for (const g of geometries) g.dispose();
      matteMat.dispose();
      metalMat?.dispose();
      albedoTex.dispose();
      normalTex.dispose();
      ormTex.dispose();
    },
  };
}
