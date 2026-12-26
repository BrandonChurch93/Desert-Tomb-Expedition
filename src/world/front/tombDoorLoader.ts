import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  applyFrontCanyonShadow,
  readFrontEscapeNightBlend,
  setFrontMaterialNightBlend,
} from './materials';

export interface LoadedTombDoor {
  group: THREE.Group;
  mesh: THREE.Mesh;
  dispose: () => void;
}

const DOOR_GLB_URL = '/assets/front/tomb_door_slab.glb';
const DOOR_ALBEDO_URL = '/assets/front/tomb_door_albedo.png';
const DOOR_NORMAL_URL = '/assets/front/tomb_door_normal.png';
const DOOR_ORM_URL = '/assets/front/tomb_door_orm.png';

function loadTexture(loader: THREE.TextureLoader, url: string, srgb: boolean): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.flipY = false;
        tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

export async function loadTombDoor(): Promise<LoadedTombDoor> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoMap, normalMap, ormMap] = await Promise.all([
    gltfLoader.loadAsync(DOOR_GLB_URL),
    loadTexture(texLoader, DOOR_ALBEDO_URL, true),
    loadTexture(texLoader, DOOR_NORMAL_URL, false),
    loadTexture(texLoader, DOOR_ORM_URL, false),
  ]);

  const material = new THREE.MeshLambertMaterial({
    name: 'front_tomb_door_sandstone_pbr',
    color: new THREE.Color(0xd6dce4),
    map: albedoMap,
    normalMap,
    normalScale: new THREE.Vector2(1.85, 1.85),
    aoMap: ormMap,
    aoMapIntensity: 1.15,
    vertexColors: true,
  });
  applyFrontCanyonShadow(material, 'canyonShadowOnly', 'facade');
  const dayTint = new THREE.Color(0xd6dce4);
  const nightTint = new THREE.Color(0xffffff);

  const group = new THREE.Group();
  group.name = 'front_door_slab_hero_group';

  let foundMesh: THREE.Mesh | null = null;
  const geometries: THREE.BufferGeometry[] = [];

  gltf.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const geo = obj.geometry;
      if (geo.attributes.uv && !geo.attributes.uv1) {
        geo.setAttribute('uv1', geo.attributes.uv);
      }
      if (geo.attributes.uv && !geo.attributes.uv2) {
        geo.setAttribute('uv2', geo.attributes.uv);
      }
      geometries.push(geo);
      const mesh = new THREE.Mesh(geo, material);
      mesh.name = 'front_door_slab_hero';
      mesh.position.copy(obj.position);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.onBeforeRender = (_renderer, scene) => {
        const nb = readFrontEscapeNightBlend(scene);
        material.color.copy(dayTint).lerp(nightTint, nb);
        setFrontMaterialNightBlend(material, nb);
      };
      group.add(mesh);
      foundMesh = mesh;
    }
  });

  if (!foundMesh) {
    albedoMap.dispose();
    normalMap.dispose();
    ormMap.dispose();
    material.dispose();
    throw new Error('tomb_door_slab.glb did not contain a mesh');
  }

  return {
    group,
    mesh: foundMesh,
    dispose: () => {
      for (const g of geometries) g.dispose();
      material.dispose();
      albedoMap.dispose();
      normalMap.dispose();
      ormMap.dispose();
    },
  };
}
