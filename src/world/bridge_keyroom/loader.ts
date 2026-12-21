// Loader for the Blender-made parts of the Blade Bridge (Area 5) and the Key Room (Area 6), round 1 (in work).
// The meshes and the baked maps lie under public/assets/bridge_keyroom/ and are made by
// pipeline/blender/bridge_keyroom/build_bridge_keyroom.py. Nothing is fetched from another host.
//
// What is put on:
// - bridge: the chasm shell (walls, ledges, far wall with its doorway, ceiling), the five deck planks and
//   the four blades. The planks and the blades keep their runtime meshes; only shape and surface are changed,
//   so swing, drop and break go on as before.
// - key room: the shell (floor, walls, both doorways, gear recess, fixed ceiling), the doorway frames, the
//   pedestal block, the spiked slab and the 45 spikes (the instanced mesh keeps its places and lengths).
// The stand-ins that are replaced are hidden, not deleted. If anything fails, nothing is changed and the
// unit stays as it was built in code.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { resolveHostedAssetUrl } from '../../core/assetUrl';
import { loadSection } from '../../core/sectionLoadRetry';

export const BK_BASE_URL = '/assets/bridge_keyroom';
/** The name of this section in the scene's deferred loading (`src/scenes/blockoutCore.ts`). */
export const BK_SECTION = 'bridge_keyroom';

export interface BkFileInfo {
  readonly file: string;
  readonly bytes: number;
  readonly mb: number;
  readonly sha256: string;
}

export interface BkMaterialDef {
  readonly set: string;
  readonly emissive: false;
  readonly metal: boolean;
  readonly tileM: number | null;
  readonly vertexColour: boolean;
}

export interface BkSetDef {
  readonly size: number;
  readonly repeat: boolean;
  readonly albedo: BkFileInfo;
  readonly normal: BkFileInfo;
  readonly orm: BkFileInfo;
}

export interface BkPartDef {
  readonly node: string;
  readonly triangles: number;
  readonly drawCalls: number;
  readonly materials: readonly string[];
}

export interface BkModelDef extends BkFileInfo {
  readonly parts: readonly BkPartDef[];
  readonly instances: Record<string, number>;
  readonly triangles: number;
  readonly drawCalls: number;
}

export interface BkManifest {
  readonly unit: string;
  readonly round: number;
  readonly state: string;
  readonly materials: Record<string, BkMaterialDef>;
  readonly sets: Record<string, BkSetDef>;
  readonly models: { readonly bridge: BkModelDef; readonly keyroom: BkModelDef };
  readonly textureMb: number;
  readonly glbMb: number;
}

/** Names of the stand-ins the Blender shell of the bridge stands in for. */
export const BK_BRIDGE_HIDDEN: readonly string[] = [
  'bridge_chasm_walls',
  'bridge_ledges_stone',
  'bridge_far_wall_stone',
  'bridge_ceiling_stone',
  // the unlit pale web planes in the lower corners: flat grey wedges against the Blender-made walls
  'bridge_cobwebs',
];

/** Names of the stand-ins the Blender parts of the key room stand in for. */
export const BK_KEYROOM_HIDDEN: readonly string[] = [
  'keyroom_walls_sandstone',
  'keyroom_floor_sandstone',
  'keyroom_fixed_ceiling',
  'keyroom_pedestal_stone',
];

export const BK_BRIDGE_NODES = {
  shell: 'bk_bridge_shell',
  plank: (i: number): string => `bk_bridge_plank_${i}`,
  blade: 'bk_bridge_blade',
} as const;

export const BK_KEYROOM_NODES = {
  shell: 'bk_keyroom_shell',
  doorframes: 'bk_keyroom_doorframes',
  pedestal: 'bk_keyroom_pedestal',
  slab: 'bk_keyroom_slab',
  spike: 'bk_keyroom_spike',
  doorEntry: 'bk_keyroom_door_entry',
  doorExit: 'bk_keyroom_door_exit',
} as const;

/**
 * Taken out of the unit where it has them, and put back by undo: flat sheets drawn without light, which read
 * as a glow on dark walls ("nothing glows but fire"). The unit switches their `visible` with the torches on
 * every update, so hiding would not hold. The falling grains and motes stay.
 */
export const BK_KEYROOM_TAKEN_OUT_IF_PRESENT: readonly string[] = ['keyroom_dust_sheets'];

/** The part of the bridge unit the loader touches. */
export interface BkBridgeTarget {
  readonly group: THREE.Object3D;
  readonly meshes: readonly THREE.Object3D[];
  readonly blades: readonly { readonly bladeMesh: THREE.Mesh }[];
  readonly breakableDeck: { readonly planks: readonly THREE.Mesh[] };
}

/** The part of the key room unit the loader touches. */
export interface BkKeyroomTarget {
  readonly group: THREE.Object3D;
  readonly meshes: readonly THREE.Object3D[];
}

export interface BkApplied {
  /** Names of the stand-ins that were hidden. */
  readonly hidden: readonly string[];
  /** Names of the runtime meshes that got a new shape and surface. */
  readonly swapped: readonly string[];
  /** Names of the nodes that were added to the unit. */
  readonly added: readonly string[];
  /** Puts the unit back as it was built in code. */
  readonly undo: () => void;
}

/** Gives the surface for a material name of the model and tells whether the mesh carries vertex colour. */
export type BkMaterialSource = (name: string, hasVertexColour: boolean) => THREE.Material;

function firstMesh(root: THREE.Object3D, node: string): THREE.Mesh {
  const found = root.getObjectByName(node);
  if (!found) throw new Error(`[bridge_keyroom] node missing in the model: ${node}`);
  let mesh: THREE.Mesh | null = null;
  found.traverse((o) => {
    if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh;
  });
  if (!mesh) throw new Error(`[bridge_keyroom] node holds no mesh: ${node}`);
  return mesh;
}

function nodeOf(root: THREE.Object3D, node: string): THREE.Object3D {
  const found = root.getObjectByName(node);
  if (!found) throw new Error(`[bridge_keyroom] node missing in the model: ${node}`);
  return found;
}

function byName(list: readonly THREE.Object3D[], name: string): THREE.Object3D {
  const found = list.find((m) => m.name === name);
  if (!found) throw new Error(`[bridge_keyroom] stand-in missing in the unit: ${name}`);
  return found;
}

function materialName(mesh: THREE.Mesh): string {
  const m = mesh.material;
  return Array.isArray(m) ? (m[0]?.name ?? '') : m.name;
}

function dress(root: THREE.Object3D, source: BkMaterialSource): void {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.material = source(materialName(mesh), mesh.geometry.getAttribute('color') !== undefined);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.userData = { ...mesh.userData, blenderMade: true, unit: 'bridge_keyroom' };
  });
}

interface Swap {
  readonly mesh: THREE.Mesh;
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.Material | THREE.Material[];
  readonly userData?: Record<string, unknown>;
}

/**
 * Puts the Blender-made parts on the bridge unit. Everything is looked up first; if a node or a stand-in
 * is missing, an error is thrown before anything is changed.
 */
export function applyBridgeBlender(
  unit: BkBridgeTarget,
  model: THREE.Object3D,
  source: BkMaterialSource,
): BkApplied {
  const shell = nodeOf(model, BK_BRIDGE_NODES.shell);
  const blade = firstMesh(model, BK_BRIDGE_NODES.blade);
  const planks = unit.breakableDeck.planks.map((_, i) => firstMesh(model, BK_BRIDGE_NODES.plank(i)));
  const hide = BK_BRIDGE_HIDDEN.map((n) => byName(unit.meshes, n));
  if (unit.blades.length === 0) throw new Error('[bridge_keyroom] the bridge unit has no blades');

  const swaps: Swap[] = [];
  const swap = (mesh: THREE.Mesh, from: THREE.Mesh): void => {
    swaps.push({ mesh, geometry: mesh.geometry, material: mesh.material });
    mesh.geometry = from.geometry;
    mesh.material = source(materialName(from), from.geometry.getAttribute('color') !== undefined);
  };

  dress(shell, source);
  const wasVisible = hide.map((m) => m.visible);
  for (const m of hide) m.visible = false;
  unit.breakableDeck.planks.forEach((p, i) => swap(p, planks[i]));
  for (const b of unit.blades) swap(b.bladeMesh, blade);
  unit.group.add(shell);

  // Dress remaining visible bridge.shaft support meshes (`bridge_chasm_arches` & `bridge_shaft_void`)
  // with the already-loaded baked `bk_sandstone_slab` WebP PBR material (0 new assets, 0 new shaders).
  const shaftDressed: Array<{
    readonly mesh: THREE.Mesh;
    readonly material: THREE.Material | THREE.Material[];
    readonly userData: Record<string, unknown>;
    readonly disposeMat?: THREE.Material;
  }> = [];
  const slabMat = source('bk_sandstone_slab', false);
  const arches = unit.meshes.find((m): m is THREE.Mesh => m.name === 'bridge_chasm_arches' && (m as THREE.Mesh).isMesh);
  if (arches) {
    shaftDressed.push({ mesh: arches, material: arches.material, userData: { ...arches.userData } });
    arches.material = slabMat;
    arches.userData = {
      ...arches.userData,
      isStandIn: false,
      standin: false,
      partId: 'bridge.shaft',
      blenderMade: true,
    };
  }
  const shaftVoid = unit.meshes.find((m): m is THREE.Mesh => m.name === 'bridge_shaft_void' && (m as THREE.Mesh).isMesh);
  if (shaftVoid) {
    const voidMat = slabMat instanceof THREE.MeshStandardMaterial ? slabMat.clone() : slabMat;
    if (voidMat instanceof THREE.MeshStandardMaterial) {
      voidMat.name = 'bridge_shaft_void_built';
      voidMat.color.setHex(0x030202);
      voidMat.roughness = 0.98;
      voidMat.metalness = 0.0;
      voidMat.envMapIntensity = 0.0;
    }
    shaftDressed.push({
      mesh: shaftVoid,
      material: shaftVoid.material,
      userData: { ...shaftVoid.userData },
      disposeMat: voidMat !== slabMat ? voidMat : undefined,
    });
    shaftVoid.material = voidMat;
    shaftVoid.userData = {
      ...shaftVoid.userData,
      isStandIn: false,
      standin: false,
      partId: 'bridge.shaft',
      blenderMade: true,
    };
  }

  return {
    hidden: hide.map((m) => m.name),
    swapped: swaps.map((s) => s.mesh.name),
    added: [shell.name],
    undo: () => {
      unit.group.remove(shell);
      for (const d of shaftDressed) {
        d.mesh.material = d.material;
        d.mesh.userData = d.userData;
        d.disposeMat?.dispose();
      }
      for (const s of swaps) {
        s.mesh.geometry = s.geometry;
        s.mesh.material = s.material;
        if (s.userData) s.mesh.userData = s.userData;
      }
      hide.forEach((m, i) => {
        m.visible = wasVisible[i];
      });
    },
  };
}

/** Puts the Blender-made parts on the key room unit; throws before any change if something is missing. */
export function applyKeyroomBlender(
  unit: BkKeyroomTarget,
  model: THREE.Object3D,
  source: BkMaterialSource,
): BkApplied {
  const shell = nodeOf(model, BK_KEYROOM_NODES.shell);
  const frames = nodeOf(model, BK_KEYROOM_NODES.doorframes);
  const pedestal = nodeOf(model, BK_KEYROOM_NODES.pedestal);
  const slab = firstMesh(model, BK_KEYROOM_NODES.slab);
  const spike = firstMesh(model, BK_KEYROOM_NODES.spike);
  const doorEntry = firstMesh(model, BK_KEYROOM_NODES.doorEntry);
  const doorExit = firstMesh(model, BK_KEYROOM_NODES.doorExit);
  const hide = BK_KEYROOM_HIDDEN.map((n) => byName(unit.meshes, n));
  const takenOut = unit.meshes
    .filter((m) => BK_KEYROOM_TAKEN_OUT_IF_PRESENT.includes(m.name) && m.parent)
    .map((m) => ({ mesh: m, parent: m.parent as THREE.Object3D }));
  const slabMesh = byName(unit.meshes, 'keyroom_spiked_slab') as THREE.Mesh;
  const spikesMesh = byName(unit.meshes, 'keyroom_bronze_spikes') as THREE.Mesh;
  const doorEntryMesh = byName(unit.meshes, 'keyroom_door_entry') as THREE.Mesh;
  const doorExitMesh = byName(unit.meshes, 'keyroom_door_exit') as THREE.Mesh;

  const swaps: Swap[] = [];
  const swap = (mesh: THREE.Mesh, from: THREE.Mesh, partId?: string): void => {
    swaps.push({
      mesh,
      geometry: mesh.geometry,
      material: mesh.material,
      userData: { ...mesh.userData },
    });
    mesh.userData = {
      ...mesh.userData,
      isStandIn: false,
      standin: false,
      blenderMade: true,
      unit: 'bridge_keyroom',
      ...(partId ? { partId } : {}),
    };
    // Preserve a non-drawing transform proxy material/geometry if mountGildedDoors resolved before loadBridgeKeyroom (Ruling 495a F / 538bg).
    const curMat = mesh.material;
    const isNonDrawingProxy =
      !Array.isArray(curMat) &&
      curMat.colorWrite === false &&
      curMat.depthWrite === false &&
      curMat.transparent === true &&
      curMat.opacity === 0;
    if (!isNonDrawingProxy) {
      mesh.geometry = from.geometry;
      mesh.material = source(materialName(from), from.geometry.getAttribute('color') !== undefined);
    }
  };

  const added = [shell, frames, pedestal];
  for (const a of added) dress(a, source);
  const wasVisible = hide.map((m) => m.visible);
  for (const m of hide) m.visible = false;
  swap(slabMesh, slab);
  swap(spikesMesh, spike);
  swap(doorEntryMesh, doorEntry, 'keyroom.plain-stone-slab-doors-of-the-key-room');
  swap(doorExitMesh, doorExit, 'keyroom.plain-stone-slab-doors-of-the-key-room');
  for (const a of added) unit.group.add(a);
  for (const t of takenOut) t.parent.remove(t.mesh);

  return {
    hidden: [...hide.map((m) => m.name), ...takenOut.map((t) => t.mesh.name)],
    swapped: swaps.map((s) => s.mesh.name),
    added: added.map((a) => a.name),
    undo: () => {
      for (const t of takenOut) t.parent.add(t.mesh);
      for (const a of added) unit.group.remove(a);
      for (const s of swaps) {
        s.mesh.geometry = s.geometry;
        s.mesh.material = s.material;
        if (s.userData) s.mesh.userData = s.userData;
      }
      hide.forEach((m, i) => {
        m.visible = wasVisible[i];
      });
    },
  };
}

/** Builds one surface from a set of baked maps. Stone and metal are matte: nothing here gives off light. */
export function makeBkMaterial(
  name: string,
  def: BkMaterialDef,
  maps: { albedo: THREE.Texture; normal: THREE.Texture; orm: THREE.Texture },
  hasVertexColour: boolean,
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    map: maps.albedo,
    normalMap: maps.normal,
    aoMap: maps.orm,
    roughnessMap: maps.orm,
    metalnessMap: maps.orm,
    roughness: 1,
    metalness: 1,
    vertexColors: def.vertexColour && hasVertexColour,
  });
  mat.name = name;
  mat.emissive.setRGB(0, 0, 0);
  mat.emissiveIntensity = 0;
  return mat;
}

export interface BkStoneMapSet {
  readonly albedo: THREE.Texture;
  readonly normal: THREE.Texture;
  readonly orm: THREE.Texture;
}

export interface BkSharedStoneMaps {
  readonly blocks: BkStoneMapSet;
  readonly slab: BkStoneMapSet;
  readonly release: () => void;
}

export interface BkLoaded {
  readonly manifest: BkManifest;
  readonly bridge: THREE.Object3D;
  readonly keyroom: THREE.Object3D;
  readonly material: BkMaterialSource;
  readonly dispose: () => void;
}

interface SharedStoneCacheEntry {
  readonly promise: Promise<{ readonly blocks: BkStoneMapSet; readonly slab: BkStoneMapSet }>;
  refs: number;
}

const sharedStoneMapsCache = new Map<string, SharedStoneCacheEntry>();

function loadTextureWithProps(
  texLoader: THREE.TextureLoader,
  url: string,
  srgb: boolean,
  repeat: boolean,
  isOrm = false,
): Promise<THREE.Texture> {
  return texLoader.loadAsync(url).then((tex) => {
    tex.flipY = false;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.anisotropy = 8;
    if (isOrm) tex.channel = 0;
    tex.needsUpdate = true;
    return tex;
  });
}

/**
 * Loads the 6 shared 1024x1024 sandstone block & slab PBR maps once per baseUrl and reference-counts
 * callers so Hall of Pillars and Bridge / Key Room share a single WebGL texture upload (-32.00 MB).
 */
export async function loadSharedBridgeKeyroomStoneMaps(
  baseUrl: string = BK_BASE_URL,
): Promise<BkSharedStoneMaps> {
  let entry = sharedStoneMapsCache.get(baseUrl);
  if (!entry) {
    const texLoader = new THREE.TextureLoader();
    const promise = Promise.all([
      loadTextureWithProps(texLoader, `${baseUrl}/blocks_albedo.png`, true, true),
      loadTextureWithProps(texLoader, `${baseUrl}/blocks_normal.png`, false, true),
      loadTextureWithProps(texLoader, `${baseUrl}/blocks_orm.png`, false, true, true),
      loadTextureWithProps(texLoader, `${baseUrl}/slab_albedo.png`, true, true),
      loadTextureWithProps(texLoader, `${baseUrl}/slab_normal.png`, false, true),
      loadTextureWithProps(texLoader, `${baseUrl}/slab_orm.png`, false, true, true),
    ]).then(([blocksAlbedo, blocksNormal, blocksOrm, slabAlbedo, slabNormal, slabOrm]) => ({
      blocks: { albedo: blocksAlbedo, normal: blocksNormal, orm: blocksOrm },
      slab: { albedo: slabAlbedo, normal: slabNormal, orm: slabOrm },
    }));
    entry = { promise, refs: 0 };
    sharedStoneMapsCache.set(baseUrl, entry);
  }

  entry.refs += 1;
  let loaded: { readonly blocks: BkStoneMapSet; readonly slab: BkStoneMapSet };
  try {
    loaded = await entry.promise;
  } catch (err) {
    entry.refs -= 1;
    if (entry.refs <= 0 && sharedStoneMapsCache.get(baseUrl) === entry) {
      sharedStoneMapsCache.delete(baseUrl);
    }
    throw err;
  }

  let released = false;
  return {
    blocks: loaded.blocks,
    slab: loaded.slab,
    release: () => {
      if (released) return;
      released = true;
      entry!.refs -= 1;
      if (entry!.refs <= 0) {
        if (sharedStoneMapsCache.get(baseUrl) === entry) {
          sharedStoneMapsCache.delete(baseUrl);
        }
        for (const set of [loaded.blocks, loaded.slab]) {
          set.albedo.dispose();
          set.normal.dispose();
          set.orm.dispose();
        }
      }
    },
  };
}

let shared: Promise<BkLoaded> | null = null;

async function loadAll(baseUrl: string): Promise<BkLoaded> {
  const res = await fetch(resolveHostedAssetUrl(`${baseUrl}/manifest.json`));
  if (!res.ok) throw new Error(`[bridge_keyroom] manifest: ${res.status}`);
  const manifest = (await res.json()) as BkManifest;

  const texLoader = new THREE.TextureLoader();
  const gltfLoader = new GLTFLoader();
  const loadMap = (file: string, srgb: boolean, repeat: boolean, isOrm = false): Promise<THREE.Texture> =>
    loadTextureWithProps(texLoader, `${baseUrl}/${file}`, srgb, repeat, isOrm);

  const setNames = Object.keys(manifest.sets);
  const canShareStoneSets =
    manifest.sets.blocks?.albedo.file === 'blocks_albedo.png' &&
    manifest.sets.blocks?.normal.file === 'blocks_normal.png' &&
    manifest.sets.blocks?.orm.file === 'blocks_orm.png' &&
    manifest.sets.blocks?.repeat === true &&
    manifest.sets.slab?.albedo.file === 'slab_albedo.png' &&
    manifest.sets.slab?.normal.file === 'slab_normal.png' &&
    manifest.sets.slab?.orm.file === 'slab_orm.png' &&
    manifest.sets.slab?.repeat === true;
  const nonSharedSetNames = canShareStoneSets
    ? setNames.filter((s) => s !== 'blocks' && s !== 'slab')
    : setNames;

  const [bridgeGltf, keyroomGltf, sharedStone, ...otherSetMaps] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/${manifest.models.bridge.file}`),
    gltfLoader.loadAsync(`${baseUrl}/${manifest.models.keyroom.file}`),
    canShareStoneSets ? loadSharedBridgeKeyroomStoneMaps(baseUrl) : Promise.resolve(null),
    ...nonSharedSetNames.map(async (s) => {
      const d = manifest.sets[s];
      const [albedo, normal, orm] = await Promise.all([
        loadMap(d.albedo.file, true, d.repeat),
        loadMap(d.normal.file, false, d.repeat),
        loadMap(d.orm.file, false, d.repeat, true),
      ]);
      return { albedo, normal, orm };
    }),
  ]);
  const maps = new Map<string, BkStoneMapSet>(nonSharedSetNames.map((s, i) => [s, otherSetMaps[i]]));
  if (sharedStone) {
    maps.set('blocks', sharedStone.blocks);
    maps.set('slab', sharedStone.slab);
  }

  const made = new Map<string, THREE.MeshStandardMaterial>();
  const material: BkMaterialSource = (name, hasVertexColour) => {
    const def = manifest.materials[name];
    if (!def) throw new Error(`[bridge_keyroom] material not in the manifest: ${name}`);
    const key = `${name}|${hasVertexColour ? 1 : 0}`;
    let mat = made.get(key);
    if (!mat) {
      const m = maps.get(def.set);
      if (!m) throw new Error(`[bridge_keyroom] map set not in the manifest: ${def.set}`);
      mat = makeBkMaterial(name, def, m, hasVertexColour);
      made.set(key, mat);
    }
    return mat;
  };

  return {
    manifest,
    bridge: bridgeGltf.scene,
    keyroom: keyroomGltf.scene,
    material,
    dispose: () => {
      for (const m of made.values()) m.dispose();
      sharedStone?.release();
      for (const s of nonSharedSetNames) {
        const m = maps.get(s);
        if (!m) continue;
        m.albedo.dispose();
        m.normal.dispose();
        m.orm.dispose();
      }
      for (const root of [bridgeGltf.scene, keyroomGltf.scene]) {
        root.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (mesh.isMesh) mesh.geometry.dispose();
        });
      }
      shared = null;
    },
  };
}

/** Fetches the manifest, the two models and the maps once; both units share the one load. */
export function loadBridgeKeyroom(baseUrl: string = BK_BASE_URL): Promise<BkLoaded> {
  if (!shared) {
    // In live play a refused file is tried again without end (Ruling 538ml item 2): this promise then stays open,
    // the section stays not ready and the door to it stays shut. Elsewhere it is one try, as before.
    shared = loadSection(BK_SECTION, () => loadAll(baseUrl)).catch((err) => {
      shared = null;
      throw err;
    });
  }
  return shared;
}
