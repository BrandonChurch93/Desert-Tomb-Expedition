/**
 * Procedural Blender GLB + PBR map drop-in for `treasury.coins`.
 *
 * Replaces the 24 code-built cylinder coins (merged in `treasury_gold_offerings` at
 * `y = -3.495 +/- 0.003`, `z < -40.0`) with 28 hand-struck ancient Egyptian gold coins
 * with raised rims, embossed sun-disc/beaded-rim normal map, and Cycles AO.
 * Keeps safe fallback if any file fails to load, and restores stripped triangles on dispose().
 */
import * as THREE from 'three';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import type { TreasuryTextureAtlas } from './textures';

export const TREASURY_COINS_GLB = 'assets/treasury/coins.glb';
export const TREASURY_COINS_ALBEDO = 'assets/treasury/coins_albedo.png';
export const TREASURY_COINS_NORMAL = 'assets/treasury/coins_normal.png';
export const TREASURY_COINS_ORM = 'assets/treasury/coins_orm.png';

export interface TreasuryCoinsHandle {
  readonly object: THREE.Object3D;
  dispose(): void;
}

/**
 * Strip only the 24 code-built floor coins from `treasury_gold_offerings`:
 *   - 24 coins sit at `y = -3.495 +/- 0.003` (`cy < -3.491`) and `z < -40.0`.
 *   - 6 bangles sit higher at `y = -3.482` (`cy > -3.490`), so they remain untouched.
 *   - Bowls/ewers/goblets/jar sit on the sand heap (`y >= -3.38`) or south wall (`z > -38.5`).
 */
function stripCodeCoinsFromGold(goldMesh: THREE.Mesh): (() => void) | null {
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
      const isCodeCoin = cz < -40.0 && cy < -3.491;
      if (!isCodeCoin) {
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

  const nVerts = pos.count;
  const kept: number[] = [];
  for (let i = 0; i + 2 < nVerts; i += 3) {
    const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const isCodeCoin = cz < -40.0 && cy < -3.491;
    if (!isCodeCoin) {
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
 * Deterministically regroups the evenly-spaced floor coin islands in `coins.glb`
 * into organic spills and loose clusters near the sand mound rim and foreground tiles
 * so the floor reads as naturally dropped treasure rather than a regular polka-dot grid.
 */
function scatterCoinIslands(geom: THREE.BufferGeometry): void {
  const pos = geom.getAttribute('position');
  const idx = geom.getIndex();
  if (!pos || !idx || pos.count < 40) return;

  const n = pos.count;
  const parent = new Int32Array(n);
  for (let i = 0; i < n; i++) parent[i] = i;
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]!]!;
      x = parent[x]!;
    }
    return x;
  };
  for (let i = 0; i + 2 < idx.count; i += 3) {
    const a = find(idx.getX(i));
    const b = find(idx.getX(i + 1));
    const c = find(idx.getX(i + 2));
    parent[b] = a;
    parent[c] = a;
  }

  const islands = new Map<number, number[]>();
  for (let i = 0; i < n; i++) {
    const r = find(i);
    let list = islands.get(r);
    if (!list) {
      list = [];
      islands.set(r, list);
    }
    list.push(i);
  }
  if (islands.size < 6) return;

  // Sort islands deterministically by original centroid (x, z)
  const ordered = Array.from(islands.values())
    .map((verts) => {
      let cx = 0;
      let cz = 0;
      for (const v of verts) {
        cx += pos.getX(v);
        cz += pos.getZ(v);
      }
      return { verts, cx: cx / verts.length, cz: cz / verts.length };
    })
    .sort((a, b) => a.cx - b.cx || a.cz - b.cz);

  // Organic cluster anchors + loose stragglers inside the original floor scatter footprint
  const clusters: ReadonlyArray<readonly [number, number, number]> = [
    [7.58, -40.28, 0.11], // dense spill by foreground sand rim
    [7.92, -40.58, 0.13], // mid-left clump near bangles
    [8.22, -40.16, 0.14], // loose foreground cluster
    [8.55, -40.62, 0.15], // cluster toward chests
    [8.72, -39.96, 0.18], // sparse stragglers toward right jars
  ];

  const hash = (k: number): number => {
    const s = Math.sin(k * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  for (let i = 0; i < ordered.length; i++) {
    const island = ordered[i]!;
    // Assign ~75% of coins to tight spills and ~25% as irregular loose singles
    const isStraggler = i % 4 === 3;
    const cIdx = i % clusters.length;
    const [ax, az, rad] = clusters[cIdx]!;
    const h1 = hash(i * 3 + 1);
    const h2 = hash(i * 3 + 2);
    const h3 = hash(i * 3 + 3);
    const angle = h1 * Math.PI * 2;
    const dist = (isStraggler ? 0.16 + h2 * 0.24 : Math.sqrt(h2) * rad);
    const tx = THREE.MathUtils.clamp(ax + Math.cos(angle) * dist, 7.36, 8.95);
    const tz = THREE.MathUtils.clamp(az + Math.sin(angle) * dist, -41.05, -39.72);
    const dx = tx - island.cx;
    const dz = tz - island.cz;
    // Tiny vertical stagger so overlapping coins in a spill never z-fight
    const dy = (i % 3) * 0.0018 + h3 * 0.0008;
    const yaw = (h3 - 0.5) * Math.PI * 2;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    for (const v of island.verts) {
      const lx = pos.getX(v) - island.cx;
      const lz = pos.getZ(v) - island.cz;
      const rx = lx * cosY - lz * sinY;
      const rz = lx * sinY + lz * cosY;
      pos.setXYZ(v, island.cx + rx + dx, pos.getY(v) + dy, island.cz + rz + dz);
    }
  }
  pos.needsUpdate = true;
  geom.computeBoundingSphere();
  geom.computeBoundingBox();
}

export async function attachTreasuryCoins(
  group: THREE.Group,
  _atlas: TreasuryTextureAtlas,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
): Promise<TreasuryCoinsHandle | null> {
  const activeIo = io ?? defaultBlenderAssetIo();
  if (!activeIo) return null;

  let root: THREE.Object3D | null = null;
  let albedo: THREE.Texture | null = null;
  let normal: THREE.Texture | null = null;
  let orm: THREE.Texture | null = null;

  try {
    [root, albedo, normal, orm] = await Promise.all([
      activeIo.loadGlb(TREASURY_COINS_GLB),
      activeIo.loadTexture(TREASURY_COINS_ALBEDO),
      activeIo.loadTexture(TREASURY_COINS_NORMAL),
      activeIo.loadTexture(TREASURY_COINS_ORM),
    ]);
  } catch (err) {
    console.warn('[treasury] Coins asset not loaded; stand-in stays visible.', err);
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

  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.flipY = false;
  normal.flipY = false;
  orm.flipY = false;

  const mat = new THREE.MeshStandardMaterial({
    name: 'treasury_coins_pbr',
    color: 0xe8c05a,
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    aoMap: orm,
    aoMapIntensity: 0.72,
    roughnessMap: orm,
    roughness: 0.54,
    metalnessMap: orm,
    metalness: 0.96,
  });

  // Warm golden treasure-glint specular catchlights across scattered floor coins (S05)
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vCoinGlint;')
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        vec3 _cwn = normalize(mat3(modelMatrix) * objectNormal);`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec3 _cwp = (modelMatrix * vec4(transformed, 1.0)).xyz;
        float _cKey = clamp(dot(_cwn, normalize(vec3(-0.62, 0.72, 0.32))) * 0.5 + 0.5, 0.0, 1.0);
        float _cSeed = fract(sin(dot(floor(_cwp.xz * 28.0), vec2(12.9898, 78.233))) * 43758.5453);
        vCoinGlint = vec2(_cKey, _cSeed);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vCoinGlint;')
      .replace(
        '#include <opaque_fragment>',
        `{
          float _cl = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
          float _cf = 1.0 - abs(dot(normal, normalize(vViewPosition)));
          float _cSpark = pow(vCoinGlint.x, 3.0) * (0.45 + 0.95 * smoothstep(0.35, 0.92, vCoinGlint.y));
          vec3 _cGold = vec3(max(_cl, 0.032) * 1.95, max(_cl, 0.032) * 1.24, max(_cl, 0.032) * 0.28)
            + vec3(0.56, 0.37, 0.095) * _cSpark
            + vec3(0.22, 0.14, 0.036) * _cf * _cf;
          outgoingLight = mix(outgoingLight * 1.55, _cGold, 0.86);
        }
        #include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => 'treasury-coins-glint-v1';

  let meshCount = 0;
  const geometries: THREE.BufferGeometry[] = [];
  root.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      meshCount++;
      const geom = node.geometry;
      if (geom instanceof THREE.BufferGeometry) {
        scatterCoinIslands(geom);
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
      node.userData.partId = 'treasury.coins';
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

  root.name = 'treasury_coins_blender';
  root.userData.unit = 'treasury';
  root.userData.partId = 'treasury.coins';
  root.userData.isStandIn = false;

  let restoreGold: (() => void) | null = null;
  group.traverse((node) => {
    if (node instanceof THREE.Mesh && node.name === 'treasury_gold_offerings') {
      restoreGold = stripCodeCoinsFromGold(node);
    }
  });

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
      for (const g of geometries) g.dispose();
      mat.dispose();
      albedo?.dispose();
      normal?.dispose();
      orm?.dispose();
    },
  };
}
