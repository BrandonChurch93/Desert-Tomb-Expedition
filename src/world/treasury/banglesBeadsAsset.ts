/**
 * Procedural Blender GLB + PBR map drop-in for `treasury.bangles-and-strings-of-beads`.
 *
 * Replaces the 6 code-built torus bangles (merged in `treasury_gold_offerings`) and
 * 3 strings of lapis beads (`treasury_lapis_inlays`) with the Blender-authored hammered
 * gold bangles and lapis/carnelian/gold-spacer bead strings. Keeps safe fallback if any
 * map or GLB fails to load, and restores the stripped geometry + visibility on dispose().
 */
import * as THREE from 'three';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import type { TreasuryTextureAtlas } from './textures';

export const TREASURY_BANGLES_GLB = 'assets/treasury/bangles_beads.glb';
export const TREASURY_BANGLES_ALBEDO = 'assets/treasury/bangles_beads_albedo.png';
export const TREASURY_BANGLES_NORMAL = 'assets/treasury/bangles_beads_normal.png';
export const TREASURY_BANGLES_ORM = 'assets/treasury/bangles_beads_orm.png';

export interface TreasuryBanglesHandle {
  readonly object: THREE.Object3D;
  dispose(): void;
}

/**
 * Strip only the 6 code-built floor bangles from `treasury_gold_offerings`:
 *   - 6 bangles sit around the left gold heap (`z < -40.0`) at `y = -3.482 +/- 0.011` (`cy in (-3.490, -3.465)`).
 *   - 24 floor coins sit lower at `y = -3.495 +/- 0.003` (`cy < -3.491`), so they remain untouched.
 *   - Gold bowls/ewers/goblets/jar sit on the sand heap (`y >= -3.38`) or south wall (`z > -38.5`), untouched.
 */
function stripCodeBanglesFromGold(goldMesh: THREE.Mesh): (() => void) | null {
  const geom = goldMesh.geometry;
  const pos = geom.getAttribute('position');
  if (!pos) return null;

  const origIndex = geom.getIndex();
  if (origIndex) {
    const arr = origIndex.array;
    const kept: number[] = [];
    for (let i = 0; i < arr.length; i += 3) {
      const a = arr[i]!;
      const b = arr[i + 1]!;
      const c = arr[i + 2]!;
      const cy = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3;
      const cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
      const isCodeBangle = cz < -40.0 && cy > -3.490 && cy < -3.465;
      if (!isCodeBangle) {
        kept.push(a, b, c);
      }
    }
    if (kept.length === arr.length) return null;
    const nextIdx = arr instanceof Uint32Array ? new Uint32Array(kept) : new Uint16Array(kept);
    geom.setIndex(new THREE.BufferAttribute(nextIdx, 1));
    return () => {
      geom.setIndex(origIndex);
    };
  }

  // Non-indexed fallback: build an index excluding bangle triangles
  const nVerts = pos.count;
  const kept: number[] = [];
  for (let i = 0; i + 2 < nVerts; i += 3) {
    const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const isCodeBangle = cz < -40.0 && cy > -3.490 && cy < -3.465;
    if (!isCodeBangle) {
      kept.push(i, i + 1, i + 2);
    }
  }
  if (kept.length === nVerts) return null;
  const nextIdx = nVerts > 65535 ? new Uint32Array(kept) : new Uint16Array(kept);
  geom.setIndex(new THREE.BufferAttribute(nextIdx, 1));
  return () => {
    geom.setIndex(null);
  };
}

/**
 * Gently curves the straight diagonal line of bangles & bead strings in `bangles_beads.glb`
 * into an organic S-arc hugging the lower-left sand mound rim so it reads as spilled treasure.
 */
function curveBanglesAndBeads(geom: THREE.BufferGeometry): void {
  const pos = geom.getAttribute('position');
  if (!pos || pos.count < 40) return;

  // Original line runs roughly from (7.28, -40.16) to (8.33, -41.12)
  const x0 = 7.28;
  const z0 = -40.16;
  const ux = 0.74;
  const uz = -0.672;
  // Perpendicular unit vector pointing slightly toward the open floor / sand rim
  const px = 0.672;
  const pz = 0.74;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const along = (x - x0) * ux + (z - z0) * uz;
    const t = THREE.MathUtils.clamp(along / 1.42, 0, 1);
    // Smooth organic bow + subtle second harmonic breaks the ruler-straight diagonal without pinching circular bangles
    const offset = Math.sin(t * Math.PI * 1.65) * 0.145 + Math.cos(t * Math.PI * 3.1) * 0.045 - 0.04;
    const slide = Math.sin(t * Math.PI * 2.2) * 0.045;
    pos.setXYZ(i, x + px * offset + ux * slide, y, z + pz * offset + uz * slide);
  }
  pos.needsUpdate = true;
  geom.computeBoundingSphere();
  geom.computeBoundingBox();
}

export async function attachTreasuryBanglesBeads(
  group: THREE.Group,
  _atlas: TreasuryTextureAtlas,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
): Promise<TreasuryBanglesHandle | null> {
  const activeIo = io ?? defaultBlenderAssetIo();
  if (!activeIo) return null;

  let root: THREE.Object3D | null = null;
  let albedo: THREE.Texture | null = null;
  let normal: THREE.Texture | null = null;
  let orm: THREE.Texture | null = null;

  try {
    [root, albedo, normal, orm] = await Promise.all([
      activeIo.loadGlb(TREASURY_BANGLES_GLB),
      activeIo.loadTexture(TREASURY_BANGLES_ALBEDO),
      activeIo.loadTexture(TREASURY_BANGLES_NORMAL),
      activeIo.loadTexture(TREASURY_BANGLES_ORM),
    ]);
  } catch (err) {
    console.warn('[treasury] Bangles & beads asset not loaded; stand-in stays visible.', err);
    albedo?.dispose();
    normal?.dispose();
    orm?.dispose();
    return null;
  }

  if (!isCurrent() || !root || !albedo || !normal || !orm) {
    albedo?.dispose();
    normal?.dispose();
    orm?.dispose();
    return null;
  }

  // Ensure flipY and sRGB match GLB UV convention
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.flipY = false;
  normal.flipY = false;
  orm.flipY = false;

  const mat = new THREE.MeshStandardMaterial({
    name: 'treasury_bangles_beads_pbr',
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    aoMap: orm,
    aoMapIntensity: 0.95,
    roughnessMap: orm,
    roughness: 0.88,
    metalnessMap: orm,
    metalness: 0.94,
  });

  let meshCount = 0;
  const geometries: THREE.BufferGeometry[] = [];
  root.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      meshCount++;
      const geom = node.geometry;
      if (geom instanceof THREE.BufferGeometry) {
        curveBanglesAndBeads(geom);
        geometries.push(geom);
        const uv = geom.getAttribute('uv');
        if (uv && !geom.getAttribute('uv2')) {
          geom.setAttribute('uv2', uv);
        }
      }
      if (Array.isArray(node.material)) {
        for (const m of node.material) m.dispose();
      } else if (node.material) {
        node.material.dispose();
      }
      node.material = mat;
      node.castShadow = false;
      node.receiveShadow = true;
      node.userData.unit = 'treasury';
      node.userData.partId = 'treasury.bangles-and-strings-of-beads';
      node.userData.isStandIn = false;
    }
  });

  if (meshCount === 0) {
    mat.dispose();
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    return null;
  }

  root.name = 'treasury_bangles_beads_blender';
  root.userData.unit = 'treasury';
  root.userData.partId = 'treasury.bangles-and-strings-of-beads';
  root.userData.isStandIn = false;

  // Strip code bangles from treasury_gold_offerings and hide treasury_lapis_inlays
  let restoreGold: (() => void) | null = null;
  let lapisMesh: THREE.Mesh | null = null;

  let lapisParent: THREE.Object3D | null = null;
  group.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      if (node.name === 'treasury_gold_offerings') {
        restoreGold = stripCodeBanglesFromGold(node);
      } else if (node.name === 'treasury_lapis_inlays' && node.parent) {
        lapisMesh = node;
        lapisParent = node.parent;
      }
    }
  });
  if (lapisMesh && lapisParent) {
    (lapisParent as THREE.Object3D).remove(lapisMesh);
  }

  group.add(root);

  let disposed = false;
  return {
    object: root,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      group.remove(root!);
      restoreGold?.();
      restoreGold = null;
      if (lapisMesh && lapisParent && !lapisMesh.parent) {
        lapisParent.add(lapisMesh);
      }
      lapisMesh = null;
      lapisParent = null;
      for (const g of geometries) g.dispose();
      mat.dispose();
      albedo?.dispose();
      normal?.dispose();
      orm?.dispose();
    },
  };
}
