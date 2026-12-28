import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BRIDGE_FAR_DOOR_GILDED_PART_ID =
  'bridge.far-door-of-the-bridge-room-gilded-frame-and-two' as const;

export const BRIDGE_FAR_DOOR_GILDED_ASSET_URLS = {
  glb: '/assets/bridge_keyroom/bridge_far_door_gilded.glb',
  albedo: '/assets/bridge_keyroom/bridge_far_door_gilded_albedo.webp',
  roughness: '/assets/bridge_keyroom/bridge_far_door_gilded_roughness.webp',
  bump: '/assets/bridge_keyroom/bridge_far_door_gilded_bump.webp',
} as const;

export const BRIDGE_FAR_DOOR_GILDED_ASSET_FILES = [
  'public/assets/bridge_keyroom/bridge_far_door_gilded.glb',
  'public/assets/bridge_keyroom/bridge_far_door_gilded_albedo.webp',
  'public/assets/bridge_keyroom/bridge_far_door_gilded_roughness.webp',
  'public/assets/bridge_keyroom/bridge_far_door_gilded_bump.webp',
] as const;

function loadImageTexture(url: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.colorSpace = colorSpace;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(`Failed to load ${url}`)),
    );
  });
}

function loadGlb(url: string): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(`Failed to load ${url}`)),
    );
  });
}

export interface LoadedBridgeFarDoorGilded {
  readonly material: THREE.MeshStandardMaterial;
  readonly disposables: Array<{ dispose: () => void }>;
}

/**
 * Clamps the stepped inner doorway reveal of `bridge_far_door_gilded` flush to the
 * 1.2 x 2.2 m doorway opening (|x| >= 0.60, y >= -1.30) so no metallic gold lip or
 * back face overhangs into the Key Room doorway throat (Ruling 538jb B2), and splits
 * the inward-facing doorway-reveal triangles into group 1 so they shade as matte
 * shadowed stone matching the throat instead of bright metallic vertical seams.
 */
export function flushFarDoorGildedReveal(geo: THREE.BufferGeometry): boolean {
  const pos = geo.getAttribute('position');
  const nrm = geo.getAttribute('normal');
  const index = geo.getIndex();
  if (!pos || !nrm || !index) return false;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (z <= -64.8 && z >= -65.05) {
      if (y < -0.95 && x < 0 && x > -0.6) {
        pos.setX(i, -0.6);
      } else if (y < -0.95 && x > 0 && x < 0.6) {
        pos.setX(i, 0.6);
      }
      if (Math.abs(x) <= 0.74 && y < -1.3 && y > -1.35) {
        pos.setY(i, -1.3);
      }
    }
  }
  pos.needsUpdate = true;

  const gildIndices: number[] = [];
  const revealIndices: number[] = [];
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t);
    const b = index.getX(t + 1);
    const c = index.getX(t + 2);
    const ax = pos.getX(a), bx = pos.getX(b), cx = pos.getX(c);
    const ay = pos.getY(a), by = pos.getY(b), cy = pos.getY(c);
    const az = pos.getZ(a), bz = pos.getZ(b), cz = pos.getZ(c);
    const avgNx = (nrm.getX(a) + nrm.getX(b) + nrm.getX(c)) / 3;
    const avgNy = (nrm.getY(a) + nrm.getY(b) + nrm.getY(c)) / 3;
    const maxZ = Math.max(az, bz, cz);
    const minZ = Math.min(az, bz, cz);
    const inThroatZ = maxZ <= -64.8 && minZ >= -65.05;
    const isSideReveal =
      inThroatZ &&
      Math.abs(avgNx) > 0.5 &&
      Math.max(Math.abs(ax), Math.abs(bx), Math.abs(cx)) <= 0.605 &&
      Math.min(Math.abs(ax), Math.abs(bx), Math.abs(cx)) >= 0.595 &&
      Math.min(ay, by, cy) < -1.3;
    const isTopReveal =
      inThroatZ &&
      avgNy < -0.5 &&
      Math.max(Math.abs(ax), Math.abs(bx), Math.abs(cx)) <= 0.74 &&
      Math.max(ay, by, cy) <= -1.295 &&
      Math.min(ay, by, cy) >= -1.305;
    if (isSideReveal || isTopReveal) {
      revealIndices.push(a, b, c);
    } else {
      gildIndices.push(a, b, c);
    }
  }

  if (revealIndices.length === 0) {
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return false;
  }

  const combined = new Uint16Array(gildIndices.length + revealIndices.length);
  combined.set(gildIndices, 0);
  combined.set(revealIndices, gildIndices.length);
  geo.setIndex(new THREE.BufferAttribute(combined, 1));
  geo.clearGroups();
  geo.addGroup(0, gildIndices.length, 0);
  geo.addGroup(gildIndices.length, revealIndices.length, 1);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return true;
}

/**
 * Loads the crafted Blade Bridge far gilded doorway surround, rayed sun disc, and flanking
 * gilded pillars GLB + WebP PBR maps and swaps them onto `bridge_far_door_gilded`.
 * Uses plain THREE.MeshStandardMaterial (zero new shader programs).
 */
export async function loadBridgeFarDoorGildedAsset(
  targetMesh: THREE.Mesh | undefined,
  templateMat: THREE.MeshStandardMaterial,
  isDisposed: () => boolean,
): Promise<LoadedBridgeFarDoorGilded | null> {
  if (!targetMesh) return null;
  const disposables: Array<{ dispose: () => void }> = [];
  try {
    const [scene, albedo, roughness, bump] = await Promise.all([
      loadGlb(BRIDGE_FAR_DOOR_GILDED_ASSET_URLS.glb),
      loadImageTexture(BRIDGE_FAR_DOOR_GILDED_ASSET_URLS.albedo, THREE.SRGBColorSpace),
      loadImageTexture(BRIDGE_FAR_DOOR_GILDED_ASSET_URLS.roughness, THREE.NoColorSpace),
      loadImageTexture(BRIDGE_FAR_DOOR_GILDED_ASSET_URLS.bump, THREE.NoColorSpace),
    ]);
    disposables.push(albedo, roughness, bump);

    if (isDisposed()) {
      for (const d of disposables) d.dispose();
      return null;
    }

    let srcMesh: THREE.Mesh | null = null;
    const named = scene.getObjectByName('bridge_far_door_gilded');
    (named ?? scene).traverse((o) => {
      if (!srcMesh && (o as THREE.Mesh).isMesh) srcMesh = o as THREE.Mesh;
    });
    if (!srcMesh) {
      throw new Error(
        `[bridge.farDoorGilded] missing mesh in ${BRIDGE_FAR_DOOR_GILDED_ASSET_URLS.glb}`,
      );
    }

    const geo = (srcMesh as THREE.Mesh).geometry.clone();
    const hasRevealGroup = flushFarDoorGildedReveal(geo);
    const material = new THREE.MeshStandardMaterial({
      name: 'bridge_far_door_gilded_built',
      map: albedo,
      roughnessMap: roughness,
      bumpMap: bump,
      bumpScale: 0.105,
      color: new THREE.Color(0xfff0c8),
      roughness: 0.78,
      metalness: 0.94,
      emissive: new THREE.Color(0xffc048),
      emissiveMap: albedo,
      emissiveIntensity: 0.03,
      envMap: templateMat.envMap,
      envMapIntensity: Math.max(templateMat.envMapIntensity, 1.45),
    });
    disposables.push(material, geo);

    targetMesh.geometry = geo;
    if (hasRevealGroup) {
      const revealMaterial = new THREE.MeshStandardMaterial({
        name: 'bridge_far_door_reveal_stone',
        map: albedo,
        roughnessMap: roughness,
        bumpMap: bump,
        bumpScale: 0.045,
        color: new THREE.Color(0x6e4a22),
        roughness: 0.94,
        metalness: 0.0,
        envMap: templateMat.envMap,
        envMapIntensity: 0.18,
      });
      disposables.push(revealMaterial);
      targetMesh.material = [material, revealMaterial];
    } else {
      targetMesh.material = material;
    }
    targetMesh.userData = {
      ...targetMesh.userData,
      isStandIn: false,
      standin: false,
      partId: BRIDGE_FAR_DOOR_GILDED_PART_ID,
      blenderMade: true,
    };

    return { material, disposables };
  } catch (err) {
    for (const d of disposables) d.dispose();
    console.warn('[bridge.farDoorGilded] load failed; keeping procedural fallback:', err);
    return null;
  }
}
