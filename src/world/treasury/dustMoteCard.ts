/**
 * Made dust-mote card and baked falloff map for Area 4a Side Treasury (`treasury.dust-motes`,
 * Ruling 538mi item 2 & Ruling 538mo item 5), reusing the Entry Ramp dust-mote card pattern
 * (`pipeline/blender/treasury/build_dust_motes.py` + `public/assets/treasury/treasury_dust_mote_card.glb`
 * + `public/assets/treasury/treasury_dust_mote.png`).
 *
 * The GLB holds ONE card (4 verts, 2 tris, side = 0.0042 * 2 * 2.4 = 0.02016 m); the existing
 * `treasury_dust_motes` InstancedMesh keeps its deterministic seeds, tier count, and drift motion.
 * Uses the same `dte_made_mote_card_v1` shader cache key as Entry Ramp so both rooms share one program.
 */
import * as THREE from 'three';
import { isPartStandIn } from '../../parts/register';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

export const TREASURY_DUST_MOTES_PART_ID = 'treasury.dust-motes';
export const TREASURY_DUST_MOTES_MESH_NAME = 'treasury_dust_motes';
export const TREASURY_DUST_MOTE_CARD_NODE = 'treasury_dust_mote_card';
export const TREASURY_DUST_MOTE_CARD_GLB = 'assets/treasury/treasury_dust_mote_card.glb';
export const TREASURY_DUST_MOTE_MAP = 'assets/treasury/treasury_dust_mote.png';
/** Peak brightness the old softMotes shader applied at the core (1 + 0.6). */
export const TREASURY_MADE_MOTE_CORE_GAIN = 1.6;
const MADE_MOTE_KEY = 'dte_made_mote_card_v1';

export interface TreasuryDustMotesHandle {
  readonly geometry: THREE.BufferGeometry;
  readonly map: THREE.Texture;
  dispose(): void;
}

export function extractMadeMoteCardGeometry(scene: THREE.Object3D, node: string): THREE.BufferGeometry {
  let found: THREE.Mesh | null = null;
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && (m.userData?.name === node || m.name === node) && !found) {
      found = m;
    }
  });
  const mesh = found as THREE.Mesh | null;
  if (!mesh) throw new Error(`treasury made dust mote: no mesh named ${node} in GLB`);
  const geometry = mesh.geometry;
  if (!geometry.getAttribute('position') || !geometry.getAttribute('uv')) {
    throw new Error(`treasury made dust mote: card ${node} missing position or uv attribute`);
  }
  for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
    mat?.dispose();
  }
  return geometry;
}

export function prepareMadeMoteMap(map: THREE.Texture): THREE.Texture {
  map.colorSpace = THREE.NoColorSpace;
  map.flipY = false;
  map.premultiplyAlpha = false;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearFilter;
  map.generateMipmaps = false;
  map.needsUpdate = true;
  return map;
}

export async function attachTreasuryDustMoteCard(
  motesMesh: THREE.InstancedMesh,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
): Promise<TreasuryDustMotesHandle | null> {
  const activeIo = io ?? defaultBlenderAssetIo();
  if (!activeIo) return null;

  let root: THREE.Object3D | null = null;
  let map: THREE.Texture | null = null;
  try {
    [root, map] = await Promise.all([
      activeIo.loadGlb(TREASURY_DUST_MOTE_CARD_GLB),
      activeIo.loadTexture(TREASURY_DUST_MOTE_MAP),
    ]);
  } catch (err) {
    console.warn('[treasury] dust_mote_card asset load failed; keeping fallback.', err);
    return null;
  }

  if (!isCurrent() || !root || !map) {
    map?.dispose();
    return null;
  }

  let geometry: THREE.BufferGeometry;
  try {
    geometry = extractMadeMoteCardGeometry(root, TREASURY_DUST_MOTE_CARD_NODE);
  } catch (err) {
    console.warn('[treasury] dust_mote_card GLB invalid; keeping fallback.', err);
    map.dispose();
    return null;
  }

  prepareMadeMoteMap(map);

  const material = motesMesh.material as THREE.MeshBasicMaterial;
  const prevGeom = motesMesh.geometry;
  const prevOnBeforeCompile = material.onBeforeCompile;
  const prevCacheKey = material.customProgramCacheKey;
  const prevColor = material.color.clone();
  const prevMap = material.map;
  const prevUserData = { ...motesMesh.userData };

  motesMesh.geometry = geometry;
  if (material.userData.madeMote !== true) {
    material.color.multiplyScalar(TREASURY_MADE_MOTE_CORE_GAIN);
    material.userData.madeMote = true;
  }
  material.map = map;
  material.onBeforeCompile = (shader): void => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      /* glsl */ `
        vec4 moteCentre = vec4(0.0, 0.0, 0.0, 1.0);
        float moteScale = 1.0;
        #ifdef USE_INSTANCING
          moteCentre = instanceMatrix * moteCentre;
          moteScale = length(instanceMatrix[0].xyz);
        #endif
        vec4 mvPosition = modelViewMatrix * moteCentre;
        mvPosition.xy += position.xy * moteScale;
        gl_Position = projectionMatrix * mvPosition;
        `,
    );
  };
  material.customProgramCacheKey = (): string => MADE_MOTE_KEY;
  material.needsUpdate = true;

  const standIn = isPartStandIn(TREASURY_DUST_MOTES_PART_ID);
  motesMesh.userData = {
    ...motesMesh.userData,
    partId: TREASURY_DUST_MOTES_PART_ID,
    isStandIn: standIn,
    standin: standIn,
  };

  let handleDisposed = false;
  return {
    geometry,
    map,
    dispose: () => {
      if (handleDisposed) return;
      handleDisposed = true;
      motesMesh.geometry = prevGeom;
      material.color.copy(prevColor);
      delete material.userData.madeMote;
      material.map = prevMap;
      material.onBeforeCompile = prevOnBeforeCompile;
      material.customProgramCacheKey = prevCacheKey;
      material.needsUpdate = true;
      motesMesh.userData = prevUserData;
      geometry.dispose();
      map.dispose();
    },
  };
}
