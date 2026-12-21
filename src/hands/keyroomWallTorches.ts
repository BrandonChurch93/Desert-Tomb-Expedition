// Made GLB + WebP PBR wall-torch & forged-iron wall-bracket attachment for Area 6 Key Room
// (`ramp.wall-torches-in-holders`, Rulings 538bv & 538cf).
// Reuses the existing made ramp wall-torch GLBs, WebP PBR maps, shared hosted flame maps, and
// Hands forged-iron wall-holder GLB + WebP PBR maps (0 B new assets, 0 B first download,
// 0 new shader programs, 0 light changes).
// Hides the Key Room's code-built iron brackets (`keyroom_chains_iron`), shaft, and flame meshes
// by name without editing src/world/keyroom/geometry.ts.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getSharedFlameMaps } from './flameMaps';
import { TORCH_HOLDER_GLB_URLS, TORCH_HOLDER_MAP_URLS } from './torchHolderLoader';
import {
  RAMP_WALL_TORCH_ASSET_URLS,
  RAMP_WALL_TORCH_PART_ID,
} from '../world/ramp/wallTorchLoader';
import { KEYROOM_TORCHES, KEYROOM_TORCH_LIGHT } from '../world/keyroom/spec';

/** Code-built Key Room wall-torch bracket, shaft, and flame meshes replaced by made models (hidden by name). */
export const KEYROOM_LEGACY_TORCH_MESH_NAMES = [
  'keyroom_chains_iron',
  'keyroom_torch_shafts_wood',
  'keyroom_torch_flame_core_0',
  'keyroom_torch_flame_outer_0',
  'keyroom_torch_flame_core_1',
  'keyroom_torch_flame_outer_1',
] as const;

/** Local Z coordinate of the wall-facing backplate in public/assets/hands/torch_holder_wall.glb. */
export const WALL_HOLDER_BACKPLATE_LOCAL_Z = -0.167;

/** Distance from each Key Room torch bracketPos to the chamber wall surface along -wallNormal. */
const KEYROOM_BRACKET_WALL_OFFSET = 0.12;

export interface LoadedKeyroomWallTorches {
  readonly group: THREE.Group;
  readonly sync: (timeS: number) => void;
  readonly dispose: () => void;
}

function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  srgb: boolean,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
}

function loadGlb(loader: GLTFLoader, url: string): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
  });
}

/** Hide the code-built Key Room shaft and flame meshes by name without mutating any light. */
export function hideKeyroomLegacyTorchMeshes(keyroomGroup: THREE.Object3D): number {
  let hidden = 0;
  for (const name of KEYROOM_LEGACY_TORCH_MESH_NAMES) {
    const obj = keyroomGroup.getObjectByName(name);
    if (obj) {
      obj.visible = false;
      obj.userData.hiddenBy = RAMP_WALL_TORCH_PART_ID;
      hidden += 1;
    }
  }
  return hidden;
}

/**
 * Compute world transform for each made forged-iron wall holder (`torch_holder_wall.glb`) so its
 * diamond-tipped backplate (local z = -0.167) seats flush against the Key Room sandstone wall and
 * its tapered socket cup projects into the room along `wallNormal`.
 */
export function computeKeyroomBracketPlacement(
  spec: (typeof KEYROOM_TORCHES)[number],
): {
  position: [number, number, number];
  rotation: [number, number, number];
} {
  const [bx, by, bz] = spec.bracketPos;
  const [nx, , nz] = spec.wallNormal;
  // Backplate at local z = -0.167 sits flush on the wall (bx - nx * 0.12) when origin is at
  // bx + nx * (0.167 - 0.12) = bx + nx * 0.047.
  const inwardShift = -WALL_HOLDER_BACKPLATE_LOCAL_Z - KEYROOM_BRACKET_WALL_OFFSET;
  return {
    position: [bx + nx * inwardShift, by - 0.03, bz + nz * inwardShift],
    rotation: [0, Math.atan2(nx, nz), 0],
  };
}

/**
 * Compute world transform for each Key Room wall torch so the made shaft seats cleanly through the
 * made forged-iron wall holder socket cup and the sculpted flame rises at `flamePos`.
 */
export function computeKeyroomTorchPlacement(
  spec: (typeof KEYROOM_TORCHES)[number],
): {
  position: [number, number, number];
  rotation: [number, number, number];
} {
  const [bx, by, bz] = spec.bracketPos;
  const [nx, , nz] = spec.wallNormal;
  const inwardShift = -WALL_HOLDER_BACKPLATE_LOCAL_Z - KEYROOM_BRACKET_WALL_OFFSET;
  // Slight inward tilt matching the original wall-mounted torch shaft; shifted along wallNormal to
  // seat directly inside the made iron wall holder socket cup.
  return {
    position: [bx + nx * inwardShift, by + 0.06, bz + nz * inwardShift],
    rotation: [nz * 0.14, Math.atan2(-nz, nx), -nx * 0.14],
  };
}

/**
 * Load the made wall-torch GLBs, WebP PBR maps, shared flame maps, and made forged-iron wall-holder
 * GLB + WebP PBR maps, attach them to `keyroomGroup`, hide the code-built `keyroom_chains_iron` and
 * `keyroom_torch_*` meshes by name, and mirror the existing Key Room torch lights (read-only).
 */
export async function loadKeyroomWallTorches(
  keyroomGroup: THREE.Group,
  keyroomLights: readonly THREE.PointLight[],
): Promise<LoadedKeyroomWallTorches> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();
  const flameMaps = getSharedFlameMaps();

  const [
    torchTemplate,
    flameTemplate,
    bracketTemplate,
    albedo,
    normal,
    roughness,
    emissive,
    holderAlbedo,
    holderNormal,
    holderOrm,
  ] = await Promise.all([
    loadGlb(gltfLoader, RAMP_WALL_TORCH_ASSET_URLS.torchGlb),
    loadGlb(gltfLoader, RAMP_WALL_TORCH_ASSET_URLS.flameGlb),
    loadGlb(gltfLoader, TORCH_HOLDER_GLB_URLS.wall),
    loadTexture(texLoader, RAMP_WALL_TORCH_ASSET_URLS.albedo, true),
    loadTexture(texLoader, RAMP_WALL_TORCH_ASSET_URLS.normal, false),
    loadTexture(texLoader, RAMP_WALL_TORCH_ASSET_URLS.roughness, false),
    loadTexture(texLoader, RAMP_WALL_TORCH_ASSET_URLS.emissive, true),
    loadTexture(texLoader, TORCH_HOLDER_MAP_URLS.albedo, true),
    loadTexture(texLoader, TORCH_HOLDER_MAP_URLS.normal, false),
    loadTexture(texLoader, TORCH_HOLDER_MAP_URLS.orm, false),
    flameMaps.ready,
  ]);

  const tagUserData = {
    unit: 'keyroom',
    areaId: '6',
    baked: true,
    partId: RAMP_WALL_TORCH_PART_ID,
    isStandIn: false,
    standin: false,
  };

  // Plain THREE.MeshStandardMaterial / THREE.MeshBasicMaterial (0 new shader programs)
  const woodMat = new THREE.MeshStandardMaterial({
    name: 'keyroom_wall_torch_wood_mat',
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: roughness,
    roughness: 1.0,
    metalness: 0.04,
    emissive: new THREE.Color(0xd88c42),
    emissiveMap: emissive,
    emissiveIntensity: 0.72,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    name: 'keyroom_wall_torch_bronze_mat',
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: roughness,
    roughness: 1.0,
    metalness: 0.45,
    emissive: new THREE.Color(0xf5a648),
    emissiveMap: emissive,
    emissiveIntensity: 1.05,
  });

  const emberMat = new THREE.MeshStandardMaterial({
    name: 'keyroom_wall_torch_embers_mat',
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: roughness,
    roughness: 1.0,
    metalness: 0.0,
    emissive: new THREE.Color(0xff8024),
    emissiveMap: emissive,
    emissiveIntensity: 1.75,
  });

  const flameTongueMat = new THREE.MeshBasicMaterial({
    name: 'keyroom_wall_torch_flame_tongue_mat',
    map: flameMaps.tongue,
    color: new THREE.Color(0xffe0a8),
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const flameCoreMat = new THREE.MeshBasicMaterial({
    name: 'keyroom_wall_torch_flame_core_mat',
    map: flameMaps.glow,
    color: new THREE.Color(0xfff4d6),
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  for (const t of [holderAlbedo, holderNormal, holderOrm]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
  }

  const ironHolderMat = new THREE.MeshStandardMaterial({
    name: 'keyroom_wall_torch_iron_bracket_mat',
    color: 0xffffff,
    map: holderAlbedo,
    normalMap: holderNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    aoMap: holderOrm,
    aoMapIntensity: 0.72,
    roughnessMap: holderOrm,
    roughness: 1.0,
    metalnessMap: holderOrm,
    metalness: 1.0,
    side: THREE.FrontSide,
  });

  const disposables: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [
    albedo,
    normal,
    roughness,
    emissive,
    holderAlbedo,
    holderNormal,
    holderOrm,
    woodMat,
    bronzeMat,
    emberMat,
    flameTongueMat,
    flameCoreMat,
    ironHolderMat,
  ];

  // Collect made forged-iron wall holder geometry matching Hands torch_holder_wall.glb
  const bracketGeos: THREE.BufferGeometry[] = [];
  bracketTemplate.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const oldMat = mesh.material;
    if (Array.isArray(oldMat)) {
      for (const m of oldMat) m.dispose();
    } else if (oldMat) {
      oldMat.dispose();
    }
    bracketGeos.push(mesh.geometry);
    disposables.push(mesh.geometry);
  });

  // Collect shaft, bronze cup, and embers from ramp_wall_torch.glb (iron bracket comes from
  // torch_holder_wall.glb above so Key Room brackets match the room's made iron wall holder).
  const torchGeos: { name: string; geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
  torchTemplate.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const oldMat = mesh.material;
    if (Array.isArray(oldMat)) {
      for (const m of oldMat) m.dispose();
    } else if (oldMat) {
      oldMat.dispose();
    }
    const n = mesh.name;
    if (n.includes('bracket') || n.includes('iron')) {
      mesh.geometry.dispose();
      return;
    }
    const mat = n.includes('ember') ? emberMat : n.includes('bronze') ? bronzeMat : woodMat;
    torchGeos.push({ name: n, geo: mesh.geometry, mat });
    disposables.push(mesh.geometry);
  });

  const flameGeos: { name: string; geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
  flameTemplate.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const oldMat = mesh.material;
    if (Array.isArray(oldMat)) {
      for (const m of oldMat) m.dispose();
    } else if (oldMat) {
      oldMat.dispose();
    }
    const mat = mesh.name.includes('core') ? flameCoreMat : flameTongueMat;
    flameGeos.push({ name: mesh.name, geo: mesh.geometry, mat });
    disposables.push(mesh.geometry);
  });

  const root = new THREE.Group();
  root.name = 'keyroom_wall_torches_built';
  root.userData = { ...tagUserData };

  const flameRoots: THREE.Group[] = [];
  const emberMeshes: THREE.Mesh[] = [];

  for (let i = 0; i < KEYROOM_TORCHES.length; i++) {
    const spec = KEYROOM_TORCHES[i];
    const bracketPlacement = computeKeyroomBracketPlacement(spec);
    const bracketGroup = new THREE.Group();
    bracketGroup.name = `keyroom_${spec.id}_bracket_built`;
    bracketGroup.position.set(...bracketPlacement.position);
    bracketGroup.rotation.set(...bracketPlacement.rotation);
    bracketGroup.userData = { ...tagUserData };
    for (let bi = 0; bi < bracketGeos.length; bi++) {
      const bm = new THREE.Mesh(bracketGeos[bi], ironHolderMat);
      bm.name = `keyroom_${spec.id}_iron_bracket_${bi}`;
      bm.castShadow = true;
      bm.receiveShadow = true;
      bm.userData = { ...tagUserData };
      bracketGroup.add(bm);
    }
    root.add(bracketGroup);

    const placement = computeKeyroomTorchPlacement(spec);
    const holder = new THREE.Group();
    holder.name = `keyroom_${spec.id}_built`;
    holder.position.set(...placement.position);
    holder.rotation.set(...placement.rotation);
    holder.userData = { ...tagUserData };

    for (const part of torchGeos) {
      const m = new THREE.Mesh(part.geo, part.mat);
      m.name = `keyroom_${spec.id}_${part.name}`;
      m.userData = { ...tagUserData };
      if (part.name.includes('ember')) emberMeshes.push(m);
      holder.add(m);
    }

    const flameGroup = new THREE.Group();
    flameGroup.name = `keyroom_${spec.id}_flame_built`;
    flameGroup.position.set(0, 0.248, 0);
    flameGroup.userData = { ...tagUserData };
    for (const part of flameGeos) {
      const m = new THREE.Mesh(part.geo, part.mat);
      m.name = `keyroom_${spec.id}_${part.name}`;
      m.userData = { ...tagUserData };
      m.renderOrder = 4;
      flameGroup.add(m);
    }
    holder.add(flameGroup);
    flameRoots.push(flameGroup);
    root.add(holder);
  }

  keyroomGroup.add(root);
  hideKeyroomLegacyTorchMeshes(keyroomGroup);

  const sync = (timeS: number): void => {
    hideKeyroomLegacyTorchMeshes(keyroomGroup);
    let litCount = 0;
    let avgStrength = 0;
    for (let i = 0; i < flameRoots.length; i++) {
      // Read-only inspection of the existing Key Room torch PointLight (never modifies any light)
      const light = keyroomLights[i];
      const intensity = light ? light.intensity : KEYROOM_TORCH_LIGHT.baseIntensity;
      const isLit = intensity > 1e-4;
      const strength = isLit ? Math.max(0.25, Math.min(1.3, intensity / KEYROOM_TORCH_LIGHT.baseIntensity)) : 0;
      const fg = flameRoots[i];
      fg.visible = isLit;
      if (emberMeshes[i]) emberMeshes[i].visible = isLit;
      if (isLit) {
        litCount++;
        avgStrength += strength;
        const ph = timeS * 7.8 + i * 2.13;
        const pulse = 0.94 + 0.08 * Math.sin(ph) + 0.04 * Math.sin(ph * 2.31 + 0.7);
        const swayX = 0.045 * Math.sin(ph * 0.85 + 0.3);
        const swayZ = 0.055 * Math.cos(ph * 0.73 + 1.1);
        const scY = Math.max(0.65, Math.min(1.3, pulse * (0.85 + 0.25 * strength)));
        const scXZ = Math.max(0.82, Math.min(1.18, 0.98 + 0.05 * Math.cos(ph * 1.3)));
        fg.scale.set(scXZ, scY, scXZ);
        fg.rotation.set(swayX, i * 0.7 + 0.08 * Math.sin(ph * 0.4), swayZ);
      }
    }
    const factor = litCount > 0 ? Math.max(0.25, Math.min(1.2, avgStrength / litCount)) : 0;
    bronzeMat.emissiveIntensity = litCount > 0 ? 0.92 * factor : 0.14;
    woodMat.emissiveIntensity = litCount > 0 ? 0.65 * factor : 0.10;
    emberMat.emissiveIntensity = litCount > 0 ? 1.75 * factor : 0;
  };

  sync(0);

  const dispose = (): void => {
    root.parent?.remove(root);
    for (const d of disposables) d.dispose();
  };

  return { group: root, sync, dispose };
}
