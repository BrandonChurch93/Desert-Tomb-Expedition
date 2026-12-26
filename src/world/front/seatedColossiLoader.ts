import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  applyFrontCanyonShadow,
  readFrontEscapeNightBlend,
  setFrontMaterialNightBlend,
} from './materials';

export interface LoadedSeatedColossi {
  group: THREE.Group;
  mesh: THREE.Mesh;
  dispose: () => void;
}

const COLOSSI_GLB_URL = '/assets/front/seated_colossi.glb';
const COLOSSI_ALBEDO_URL = '/assets/front/seated_colossi_albedo.png';
const COLOSSI_NORMAL_URL = '/assets/front/seated_colossi_normal.png';
const COLOSSI_ORM_URL = '/assets/front/seated_colossi_orm.png';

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

export async function loadSeatedColossi(): Promise<LoadedSeatedColossi> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoMap, normalMap, ormMap] = await Promise.all([
    gltfLoader.loadAsync(COLOSSI_GLB_URL),
    loadTexture(texLoader, COLOSSI_ALBEDO_URL, true),
    loadTexture(texLoader, COLOSSI_NORMAL_URL, false),
    loadTexture(texLoader, COLOSSI_ORM_URL, false),
  ]);

  const material = new THREE.MeshStandardMaterial({
    name: 'front_colossi_sandstone_pbr',
    color: new THREE.Color(0xede4da),
    map: albedoMap,
    normalMap,
    normalScale: new THREE.Vector2(2.15, 2.15),
    roughnessMap: ormMap,
    aoMap: ormMap,
    aoMapIntensity: 1.65,
    roughness: 1.0,
    metalness: 0.0,
    vertexColors: true,
  });
  applyFrontCanyonShadow(material, 'canyonShadowOnly', 'facade');
  const dayTint = new THREE.Color(0xede4da);
  const nightTint = new THREE.Color(0xffffff);

  const group = new THREE.Group();
  group.name = 'front_colossi_hero_group';

  let foundMesh: THREE.Mesh | null = null;
  const geometries: THREE.BufferGeometry[] = [];

  gltf.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const geo = obj.geometry;
      // Ensure uv1 & uv2 exist for aoMap
      if (geo.attributes.uv && !geo.attributes.uv1) {
        geo.setAttribute('uv1', geo.attributes.uv);
      }
      if (geo.attributes.uv && !geo.attributes.uv2) {
        geo.setAttribute('uv2', geo.attributes.uv);
      }
      geometries.push(geo);
      const mesh = new THREE.Mesh(geo, material);
      mesh.name = 'front_colossi_hero';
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
    throw new Error('seated_colossi.glb did not contain a mesh');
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
