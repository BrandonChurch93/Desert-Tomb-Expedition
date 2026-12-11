// Loader for the wrapped body and the two gilded offering mounds of the burial chamber (area 8), in work.
// Runtime only: reads public/assets/burial/mummy/{mummy.glb, treasure_piles.glb, manifest.json, *_albedo.png,
// *_normal.png, *_orm.png}.  No bpy, no build-time code.  The Blender build lives in pipeline/blender/mummy/ on the
// branch agent/mummy-burial-props.
//
// mummy.glb: lies face-up (+y), head toward -z, feet toward +z (the door); its origin is the centre of the
// sarcophagus cavity's floor.  treasure_piles.glb: world axes; its origin is on the chamber floor under the dais
// platform's centre.  Each is one mesh with one material and no emissive.

import * as THREE from 'three';
import { isPartStandIn } from '../../parts/register';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BURIAL_BOUNDS, BURIAL_DAIS, BURIAL_SARCOPHAGUS, type Vec3 } from './spec';

export const BURIAL_MUMMY_BASE_URL = '/assets/burial/mummy';
export const BURIAL_MUMMY_MANIFEST = 'manifest.json';

export type BurialPropId = 'mummy' | 'treasure_piles';

export const BURIAL_PROP_FILES: Record<
  BurialPropId,
  { readonly model: string; readonly albedo: string; readonly normal: string; readonly orm: string }
> = {
  mummy: {
    model: 'mummy.glb',
    albedo: 'mummy_albedo.png',
    normal: 'mummy_normal.png',
    orm: 'mummy_orm.png',
  },
  treasure_piles: {
    model: 'treasure_piles.glb',
    albedo: 'treasure_piles_albedo.png',
    normal: 'treasure_piles_normal.png',
    orm: 'treasure_piles_orm.png',
  },
};

/** Budgets (task brief, mummy round 1). */
export const BURIAL_PROP_BUDGET: Record<BurialPropId, { readonly maxTriangles: number; readonly maxDrawCalls: number }> = {
  mummy: { maxTriangles: 12_000, maxDrawCalls: 1 },
  treasure_piles: { maxTriangles: 8_000, maxDrawCalls: 1 },
};
export const BURIAL_PROP_MAP_SIZES: readonly number[] = [1024, 2048];

/** Centre of the sarcophagus cavity's floor (world/layout.json area 8, box minus its bottom). */
export const BURIAL_MUMMY_ORIGIN: Vec3 = [
  BURIAL_SARCOPHAGUS.boxCentre[0],
  BURIAL_SARCOPHAGUS.boxCentre[1] - BURIAL_SARCOPHAGUS.boxSize[1] / 2 + BURIAL_SARCOPHAGUS.bottomThickness,
  BURIAL_SARCOPHAGUS.boxCentre[2],
];

/** On the chamber floor under the dais platform's centre. */
export const BURIAL_PILES_ORIGIN: Vec3 = [
  BURIAL_DAIS.platformCentre[0],
  BURIAL_BOUNDS.floorY,
  BURIAL_DAIS.platformCentre[2],
];

export const BURIAL_PROP_ORIGIN: Record<BurialPropId, Vec3> = {
  mummy: BURIAL_MUMMY_ORIGIN,
  treasure_piles: BURIAL_PILES_ORIGIN,
};

export const BURIAL_PROP_LOADED_NAME: Record<BurialPropId, string> = {
  mummy: 'burial_mummy_loaded',
  treasure_piles: 'burial_treasure_piles_loaded',
};

/** Stand-in meshes (built in code) that each loaded model takes the place of. */
export const BURIAL_PROP_REPLACES: Record<BurialPropId, readonly string[]> = {
  mummy: ['burial_wrapped_body', 'burial_body_garlands'],
  treasure_piles: ['burial_coin_heaps'],
};

export interface BurialPropManifestAsset {
  readonly model: string;
  readonly maps: readonly string[];
  readonly triangles: number;
  readonly drawCalls: number;
  readonly materials: number;
  readonly originWorld: readonly [number, number, number];
}

export interface BurialMummyManifest {
  readonly id: string;
  readonly state: string;
  readonly mapSize: number;
  readonly emissive: boolean;
  readonly assets: Readonly<Record<string, BurialPropManifestAsset>>;
  readonly totalBytes: number;
  readonly files: Readonly<Record<string, { readonly bytes: number; readonly sha256: string }>>;
}

/** Returns every way the manifest breaks the budgets; an empty list means it holds. */
export function checkBurialMummyManifest(manifest: BurialMummyManifest): string[] {
  const problems: string[] = [];
  if (!BURIAL_PROP_MAP_SIZES.includes(manifest.mapSize)) {
    problems.push(`map size ${manifest.mapSize} is neither 1024 nor 2048`);
  }
  if (manifest.emissive) {
    problems.push('emissive must be off');
  }
  let total = 0;
  for (const id of Object.keys(BURIAL_PROP_FILES) as BurialPropId[]) {
    const asset = manifest.assets[id];
    if (!asset) {
      problems.push(`manifest lists no ${id}`);
      continue;
    }
    const budget = BURIAL_PROP_BUDGET[id];
    if (asset.triangles > budget.maxTriangles) {
      problems.push(`${id}: triangles ${asset.triangles} > ${budget.maxTriangles}`);
    }
    if (asset.drawCalls > budget.maxDrawCalls) {
      problems.push(`${id}: draw calls ${asset.drawCalls} > ${budget.maxDrawCalls}`);
    }
    const origin = BURIAL_PROP_ORIGIN[id];
    if (asset.originWorld.some((c, i) => Math.abs(c - (origin[i] ?? NaN)) > 1e-6)) {
      problems.push(`${id}: origin ${asset.originWorld.join(', ')} is not ${origin.join(', ')}`);
    }
    const files = BURIAL_PROP_FILES[id];
    for (const name of [files.model, files.albedo, files.normal, files.orm]) {
      const entry = manifest.files[name];
      if (!entry) {
        problems.push(`manifest lists no ${name}`);
        continue;
      }
      total += entry.bytes;
    }
  }
  if (total !== manifest.totalBytes) {
    problems.push(`total bytes ${manifest.totalBytes} is not the files' sum ${total}`);
  }
  return problems;
}

export interface BurialPropMaps {
  readonly albedo: THREE.Texture;
  readonly normal: THREE.Texture;
  readonly orm: THREE.Texture;
}

/** One material per model: linen, gold and stone come from the maps alone; nothing glows. */
export function createBurialPropMaterial(id: BurialPropId, maps: BurialPropMaps): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    name: `burial_${id}_mat`,
    map: maps.albedo,
    normalMap: maps.normal,
    normalScale: new THREE.Vector2(1, 1),
    aoMap: maps.orm,
    aoMapIntensity: 1.0,
    roughnessMap: maps.orm,
    roughness: 1.0,
    metalnessMap: maps.orm,
    metalness: 1.0,
    emissive: new THREE.Color(0, 0, 0),
    emissiveIntensity: 0,
  });
}

/**
 * Puts a loaded model into the burial unit's group at its origin and hides the stand-in meshes it replaces.
 */
export function mountBurialProp(
  id: BurialPropId,
  burialGroup: THREE.Object3D,
  model: THREE.Object3D,
  material: THREE.Material,
): THREE.Mesh[] {
  for (const name of BURIAL_PROP_REPLACES[id]) {
    const standIn = burialGroup.getObjectByName(name);
    if (standIn) {
      standIn.visible = false;
    }
  }
  const meshes: THREE.Mesh[] = [];
  model.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.material = material;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      meshes.push(mesh);
    }
  });
  const origin = BURIAL_PROP_ORIGIN[id];
  model.name = BURIAL_PROP_LOADED_NAME[id];
  model.position.set(origin[0], origin[1], origin[2]);
  const propPartId = id === 'mummy' ? 'burial.wrapped-body' : 'burial.dark-heaps-of-small-pieces-beside-the-platform';
  const propStandIn = isPartStandIn(propPartId);
  model.userData = { ...model.userData, partId: propPartId, isStandIn: propStandIn, standin: propStandIn, kind: 'hero_prop', inWork: true };
  burialGroup.add(model);
  return meshes;
}

async function loadMap(loader: THREE.TextureLoader, url: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
  const tex = await loader.loadAsync(url);
  tex.colorSpace = colorSpace;
  tex.flipY = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export interface LoadedBurialProp {
  readonly id: BurialPropId;
  readonly root: THREE.Object3D;
  readonly meshes: readonly THREE.Mesh[];
  readonly material: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

export interface LoadedBurialMummyProps {
  readonly mummy: LoadedBurialProp;
  readonly treasurePiles: LoadedBurialProp;
  readonly dispose: () => void;
}

async function loadBurialProp(id: BurialPropId, burialGroup: THREE.Object3D, baseUrl: string): Promise<LoadedBurialProp> {
  const files = BURIAL_PROP_FILES[id];
  const texLoader = new THREE.TextureLoader();
  const [gltf, albedo, normal, orm] = await Promise.all([
    new GLTFLoader().loadAsync(`${baseUrl}/${files.model}`),
    loadMap(texLoader, `${baseUrl}/${files.albedo}`, THREE.SRGBColorSpace),
    loadMap(texLoader, `${baseUrl}/${files.normal}`, THREE.NoColorSpace),
    loadMap(texLoader, `${baseUrl}/${files.orm}`, THREE.NoColorSpace),
  ]);
  const material = createBurialPropMaterial(id, { albedo, normal, orm });
  const root = gltf.scene;
  const meshes = mountBurialProp(id, burialGroup, root, material);
  for (const mesh of meshes) {
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
  }
  const extraDisposables: Array<{ dispose(): void }> = [];
  if (id === 'mummy') {
    const adornments = createMummyGarlandsAndNecklaces(extraDisposables);
    root.add(adornments);
  }
  const dispose = (): void => {
    burialGroup.remove(root);
    for (const mesh of meshes) {
      mesh.geometry.dispose();
    }
    for (const d of extraDisposables) {
      d.dispose();
    }
    material.dispose();
    albedo.dispose();
    normal.dispose();
    orm.dispose();
  };
  return { id, root, meshes, material, dispose };
}

/**
 * 3D dried floral garlands and draped lapis-lazuli / turquoise / gold beaded necklaces resting on
 * the weathered linen mummy chest inside the sarcophagus (S11). Local coordinates match BURIAL_MUMMY_ORIGIN.
 */
function createMummyGarlandsAndNecklaces(disposables: Array<{ dispose(): void }>): THREE.Group {
  const g = new THREE.Group();
  g.name = 'burial_mummy_garlands_and_beads';
  g.userData = { unit: 'burial', areaId: '8', isStandIn: false, standin: false };

  // Helper: deterministic pseudo-random in [0, 1)
  const hash = (n: number): number => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };

  // Approximate chest surface height y_local(x, z_local) measured from mummy.glb
  const chestY = (x: number, zl: number): number => {
    const base = zl < -0.78 ? 0.44 : zl < -0.58 ? 0.555 : 0.505;
    return base - 1.55 * x * x;
  };

  // 1. Dried floral garlands: small organic rosette clusters of dried lotus petals along both shoulders/chest
  const petalGeo = new THREE.SphereGeometry(0.0062, 6, 4);
  petalGeo.scale(0.85, 1.85, 0.24);
  const petalMat = new THREE.MeshStandardMaterial({
    name: 'burial_dried_garland_petal',
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
  });
  disposables.push(petalGeo, petalMat);

  const petalTransforms: Array<{ pos: THREE.Vector3; rot: THREE.Euler; scale: number; col: THREE.Color }> = [];
  const palette = [new THREE.Color(0x947958), new THREE.Color(0x7d6245), new THREE.Color(0xa68c6a), new THREE.Color(0x644c34)];

  for (const side of [-1, 1] as const) {
    // 13 dense rosette clusters curving from beside the collar rim down both shoulders/chest edges
    for (let c = 0; c < 13; c++) {
      const t = c / 12;
      const zl = -0.82 + t * 0.64;
      const x = side * (0.145 + 0.042 * Math.sin(t * Math.PI * 0.85) + (hash(c * 13 + side) - 0.5) * 0.012);
      const y = chestY(x, zl) + 0.005;
      // 9 splayed petals per dried blossom
      for (let p = 0; p < 9; p++) {
        const ang = (p / 9) * Math.PI * 2 + hash(c * 31 + p * 7 + side) * 0.5;
        const rOff = 0.007 + hash(c * 17 + p * 3) * 0.006;
        const pos = new THREE.Vector3(x + Math.cos(ang) * rOff, y + hash(c * 7 + p) * 0.005, zl + Math.sin(ang) * rOff);
        const rot = new THREE.Euler(
          Math.PI * 0.40 + (hash(c * 19 + p) - 0.5) * 0.35,
          ang,
          (hash(c * 23 + p) - 0.5) * 0.35,
        );
        const scale = 0.72 + hash(c * 29 + p) * 0.45;
        const col = palette[Math.floor(hash(c * 41 + p * 11) * palette.length)]!;
        petalTransforms.push({ pos, rot, scale, col });
      }
    }
  }

  const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalTransforms.length);
  petalMesh.name = 'burial_mummy_dried_garlands';
  const dummy = new THREE.Object3D();
  petalTransforms.forEach((pt, idx) => {
    dummy.position.copy(pt.pos);
    dummy.rotation.copy(pt.rot);
    dummy.scale.setScalar(pt.scale);
    dummy.updateMatrix();
    petalMesh.setMatrixAt(idx, dummy.matrix);
    petalMesh.setColorAt(idx, pt.col);
  });
  petalMesh.instanceMatrix.needsUpdate = true;
  if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
  g.add(petalMesh);

  // 2. Draped beaded necklaces (cobalt lapis cylindrical beads, turquoise beads, and gold spacers)
  const beadGeo = new THREE.CylinderGeometry(0.0056, 0.0056, 0.013, 10);
  beadGeo.rotateZ(Math.PI / 2);
  const lapisMat = new THREE.MeshStandardMaterial({
    name: 'burial_necklace_lapis',
    color: new THREE.Color(0x1f409f),
    roughness: 0.34,
    metalness: 0.05,
  });
  const turqMat = new THREE.MeshStandardMaterial({
    name: 'burial_necklace_turquoise',
    color: new THREE.Color(0x3a8286),
    roughness: 0.38,
    metalness: 0.05,
  });
  const goldBeadMat = new THREE.MeshStandardMaterial({
    name: 'burial_necklace_gold',
    color: new THREE.Color(0xd2aa4e),
    roughness: 0.28,
    metalness: 0.92,
  });
  disposables.push(beadGeo, lapisMat, turqMat, goldBeadMat);

  const lapisMatrices: THREE.Matrix4[] = [];
  const turqMatrices: THREE.Matrix4[] = [];
  const goldMatrices: THREE.Matrix4[] = [];

  // Two draped catenary necklaces across the chest closer to the collar (visible in S11)
  const strands = [
    { zBase: -0.74, sag: 0.14, xSpan: 0.17, count: 27 },
    { zBase: -0.66, sag: 0.18, xSpan: 0.19, count: 31 },
  ];
  for (let si = 0; si < strands.length; si++) {
    const st = strands[si]!;
    for (let i = 0; i < st.count; i++) {
      const u = i / (st.count - 1); // 0..1
      const s = u * 2 - 1; // -1..1
      const x = s * st.xSpan;
      const zl = st.zBase + st.sag * (1 - s * s);
      const y = chestY(x, zl) + 0.012;
      // Tangent angle along catenary
      const dzdx = (-2 * s * st.sag) / st.xSpan;
      const yaw = -Math.atan2(dzdx, 1);
      dummy.position.set(x, y, zl);
      dummy.rotation.set(0, yaw, 0);
      const isGold = i % 3 === 1;
      dummy.scale.set(isGold ? 0.55 : 1.0, isGold ? 0.95 : 1.0, isGold ? 0.95 : 1.0);
      dummy.updateMatrix();
      if (isGold) {
        goldMatrices.push(dummy.matrix.clone());
      } else if (si === 0 || i % 4 !== 0) {
        lapisMatrices.push(dummy.matrix.clone());
      } else {
        turqMatrices.push(dummy.matrix.clone());
      }
    }
  }

  const addBeadLayer = (name: string, mat: THREE.Material, list: THREE.Matrix4[]) => {
    if (list.length === 0) return;
    const im = new THREE.InstancedMesh(beadGeo, mat, list.length);
    im.name = name;
    list.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true;
    g.add(im);
  };
  addBeadLayer('burial_mummy_beads_lapis', lapisMat, lapisMatrices);
  addBeadLayer('burial_mummy_beads_turquoise', turqMat, turqMatrices);
  addBeadLayer('burial_mummy_beads_gold', goldBeadMat, goldMatrices);

  return g;
}

/** Loads both models and mounts them in the burial unit's group (browser only; needs fetch and images). */
export async function loadBurialMummyProps(
  burialGroup: THREE.Object3D,
  options: { readonly baseUrl?: string } = {},
): Promise<LoadedBurialMummyProps> {
  const baseUrl = options.baseUrl ?? BURIAL_MUMMY_BASE_URL;
  const [mummy, treasurePiles] = await Promise.all([
    loadBurialProp('mummy', burialGroup, baseUrl),
    loadBurialProp('treasure_piles', burialGroup, baseUrl),
  ]);
  return {
    mummy,
    treasurePiles,
    dispose: (): void => {
      mummy.dispose();
      treasurePiles.dispose();
    },
  };
}
