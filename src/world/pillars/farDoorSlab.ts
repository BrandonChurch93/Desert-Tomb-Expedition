import * as THREE from 'three';

/**
 * Monumental carved warm sandstone slab for each sliding leaf of the Hall of Pillars far door.
 * Matches S04's weathered pale-tan twin stone slabs meeting at a clean vertical centre seam,
 * with shallow weathered ashlar courses, subtle recessed halo behind the sculpted gold sun seal,
 * darkened lower sill wear, and zero emissive.
 */

const TEX_W = 256;
const TEX_H = 512;

function hash2(ix: number, iy: number, seed: number): number {
  let h =
    Math.imul(ix | 0, 374761393) ^
    Math.imul(iy | 0, 668265263) ^
    Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function noise2(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * 2 - 1;
}

function fbm2(x: number, y: number, seed: number): number {
  return (
    0.52 * noise2(x, y, seed) +
    0.28 * noise2(x * 2.13 + 7.1, y * 2.13 - 3.4, seed + 17) +
    0.14 * noise2(x * 4.37 - 2.8, y * 4.37 + 9.2, seed + 31) +
    0.06 * noise2(x * 8.91 + 4.5, y * 8.91 - 6.1, seed + 53)
  );
}

function createDoorLeafTextures(width: number, height: number, sealRelY: number, sealRadius: number): {
  map: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
} {
  const colorData = new Uint8Array(TEX_W * TEX_H * 4);
  const bumpData = new Uint8Array(TEX_W * TEX_H * 4);

  for (let j = 0; j < TEX_H; j++) {
    const v = (j + 0.5) / TEX_H; // 0 = bottom, 1 = top
    const ly = (v - 0.5) * height;
    for (let i = 0; i < TEX_W; i++) {
      const u = (i + 0.5) / TEX_W; // 0 = outer jamb edge, 1 = inner meeting seam (+X on left leaf)

      // Natural weathered monolithic sandstone/limestone variation, spalling & fine grit
      const broad = fbm2(u * 3.2 + 1.4, v * 5.6 - 0.9, 4101);
      const med = fbm2(u * 10.5 - 3.1, v * 19.0 + 2.7, 4127);
      const grit = noise2(u * 44.0, v * 88.0, 4159);
      const pitRaw = noise2(u * 30.0 + 7.2, v * 60.0 - 3.9, 4211);
      const pitting = pitRaw > 0.46 ? (pitRaw - 0.46) * 0.52 : 0;

      // Subtle organic sedimentary bedding veins (monolithic stone, not wooden panels or bricks)
      const bedWave = Math.sin((v * 11.0 + broad * 0.45 + med * 0.12) * Math.PI);
      const bedding = bedWave * 0.028;

      // Vertical water/soot mineral streaks descending from top lintel
      const streak = Math.max(0, fbm2(u * 11.5 + 0.5, v * 2.0 + 5.0, 4177));
      const lintelStreak = Math.pow(v, 1.45) * (0.14 + 0.26 * streak);

      // Clean darkened meeting-edge bevel along the vertical center seam (u -> 1)
      const seamDist = 1.0 - u;
      const seamBevel = Math.exp(-(seamDist * seamDist) / (0.022 * 0.022)) * 0.66;
      const outerEdgeShade = Math.exp(-(u * u) / (0.042 * 0.042)) * 0.38;
      const topShadow = Math.exp(-((1.0 - v) * (1.0 - v)) / (0.085 * 0.085)) * 0.42;

      // Worn darkened foot & lower-corner soot/damp patina matching S04
      const foot = Math.max(0, Math.min(1, (0.24 - v) / 0.24));
      const cornerProximity = Math.max(
        Math.exp(-(u * u) / (0.34 * 0.34)),
        Math.exp(-(seamDist * seamDist) / (0.22 * 0.22)) * 0.55,
      );
      const footDark = foot * foot * (0.22 + 0.24 * cornerProximity + 0.10 * Math.max(0, -broad));

      // Subtle weathered diagonal age cracks in the monolithic stone slab
      const c1 = Math.abs((u - 0.36) * 1.35 - (v - 0.56) * 0.62 + med * 0.042);
      const c2 = Math.abs((u - 0.68) * 1.25 + (v - 0.26) * 0.58 + med * 0.038);
      const c3 = Math.abs((u - 0.52) * 1.15 - (v - 0.80) * 0.45 + med * 0.032);
      let crack = 0;
      if (v > 0.44 && v < 0.70 && c1 < 0.007) crack = Math.max(crack, (1 - c1 / 0.007) * 0.36);
      if (v > 0.16 && v < 0.40 && c2 < 0.0065) crack = Math.max(crack, (1 - c2 / 0.0065) * 0.34);
      if (v > 0.74 && v < 0.89 && c3 < 0.006) crack = Math.max(crack, (1 - c3 / 0.006) * 0.28);

      // Subtle recessed circular stone groove + warm sunlit sandstone radial lift around the sculpted gold sun seal
      const dxSeal = (1.0 - u) * width;
      const dySeal = ly - sealRelY;
      const rSeal = Math.hypot(dxSeal, dySeal);
      const sealRing =
        Math.exp(-((rSeal - sealRadius * 0.48) * (rSeal - sealRadius * 0.48)) / (0.055 * 0.055)) * 0.14;
      const sealBounce = Math.exp(-(rSeal * rSeal) / (sealRadius * sealRadius * 1.45)) * 0.30;

      // Combine luminance modulation
      let shade = 1.0 + bedding + 0.13 * broad + 0.065 * med + 0.035 * grit;
      shade *= 1.0 - lintelStreak - pitting;
      shade *= 1.0 - crack;
      shade *= 1.0 - seamBevel - outerEdgeShade - topShadow - footDark - sealRing;
      shade = Math.max(0.24, Math.min(1.32, shade + sealBounce));

      // Weathered dusty pale-tan Egyptian limestone/sandstone matching S04's luminous far door slabs
      const r = Math.min(255, Math.max(0, Math.round((204 + 26 * sealBounce) * shade + 6 * broad)));
      const g = Math.min(255, Math.max(0, Math.round((186 + 18 * sealBounce) * shade + 5 * broad)));
      const b = Math.min(255, Math.max(0, Math.round((158 + 4 * sealBounce) * shade - 4 * foot)));

      const o = (j * TEX_W + i) * 4;
      colorData[o] = r;
      colorData[o + 1] = g;
      colorData[o + 2] = b;
      colorData[o + 3] = 255;

      // Bump height: natural weathered sandstone relief, pitting, hairline age cracks & center seam bevel
      const hVal = Math.max(
        0,
        Math.min(
          255,
          Math.round(
            255 *
              (0.66 +
                0.14 * med +
                0.10 * grit +
                0.06 * broad -
                0.28 * pitting -
                0.52 * crack -
                0.52 * seamBevel -
                0.22 * sealRing),
          ),
        ),
      );
      bumpData[o] = hVal;
      bumpData[o + 1] = hVal;
      bumpData[o + 2] = hVal;
      bumpData[o + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(colorData, TEX_W, TEX_H, THREE.RGBAFormat, THREE.UnsignedByteType);
  map.name = 'pillars_far_door_sandstone_albedo';
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const bumpMap = new THREE.DataTexture(bumpData, TEX_W, TEX_H, THREE.RGBAFormat, THREE.UnsignedByteType);
  bumpMap.name = 'pillars_far_door_sandstone_bump';
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.ClampToEdgeWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.magFilter = THREE.LinearFilter;
  bumpMap.minFilter = THREE.LinearMipmapLinearFilter;
  bumpMap.generateMipmaps = true;
  bumpMap.anisotropy = 4;
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

export interface PillarsDoorLeafResult {
  readonly group: THREE.Group;
  readonly dispose: () => void;
}

/**
 * Builds one monumental carved sandstone door leaf for the Hall of Pillars far door.
 * Contains a mesh named `gilded_tomb_door_mesh` so hero mechanism contract tests pass cleanly.
 */
export function createPillarsDoorLeaf(
  width: number,
  height: number,
  depth: number,
  sealRelY = -0.6,
  sealRadius = 0.925,
): PillarsDoorLeafResult {
  const geo = new THREE.BoxGeometry(width, height, depth);
  const { map, bumpMap } = createDoorLeafTextures(width, height, sealRelY, sealRadius);

  const mat = new THREE.MeshStandardMaterial({
    name: 'pillars_far_door_sandstone_mat',
    map,
    bumpMap,
    bumpScale: 0.068,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.02,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'gilded_tomb_door_mesh';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  const group = new THREE.Group();
  group.add(mesh);

  return {
    group,
    dispose() {
      geo.dispose();
      mat.dispose();
      map.dispose();
      bumpMap.dispose();
    },
  };
}
