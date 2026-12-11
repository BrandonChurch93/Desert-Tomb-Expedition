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

  // Horizontal ashlar course heights (in local y metres from bottom -height/2 to top +height/2)
  const courseCount = 7;

  for (let j = 0; j < TEX_H; j++) {
    const v = (j + 0.5) / TEX_H; // 0 = bottom, 1 = top
    const ly = (v - 0.5) * height;
    for (let i = 0; i < TEX_W; i++) {
      const u = (i + 0.5) / TEX_W; // 0 = outer jamb edge, 1 = inner meeting seam (+X on left leaf)

      // Natural weathered sandstone variation, spalling & fine grit
      const broad = fbm2(u * 3.4 + 1.4, v * 6.2 - 0.9, 4101);
      const med = fbm2(u * 11.5 - 3.1, v * 21.0 + 2.7, 4127);
      const grit = noise2(u * 46.0, v * 92.0, 4159);
      const pitRaw = noise2(u * 32.0 + 7.2, v * 64.0 - 3.9, 4211);
      const pitting = pitRaw > 0.48 ? (pitRaw - 0.48) * 0.58 : 0;

      // Vertical water/soot mineral streaks descending from top lintel
      const streak = Math.max(0, fbm2(u * 13.0 + 0.5, v * 2.2 + 5.0, 4177));
      const lintelStreak = Math.pow(v, 1.35) * (0.14 + 0.28 * streak);

      // Per-course stone block variation + chipped/weathered horizontal course joints
      const courseCoord = v * courseCount + med * 0.018;
      const courseIdx = Math.floor(courseCoord);
      const courseTone = (hash2(courseIdx, 13, 4301) - 0.5) * 0.13;
      const courseDist = Math.abs(courseCoord - Math.round(courseCoord));
      const courseJoint = Math.exp(-(courseDist * courseDist) / (0.019 * 0.019)) * 0.34;
      // Subtle lower-edge sunlit bevel just below each stone joint
      const courseBevel =
        courseCoord - Math.floor(courseCoord) < 0.06 && courseCoord > 0.5
          ? 0.05 * (1 - (courseCoord - Math.floor(courseCoord)) / 0.06)
          : 0;

      // Stepped carved temple-door architectural relief registers:
      // outer carved stile, upper carved frieze, tall central seal panel, lower threshold plinth
      let panelRecess = 0; // positive = darker/recessed, negative = raised catch-edge
      let carvedRelief = 0; // positive = carved chiseled groove depth
      const inInnerX = u > 0.16 && u < 0.92;
      const inUpperReg = inInnerX && v > 0.74 && v < 0.89;
      const inMidReg = inInnerX && v > 0.19 && v < 0.69;
      const inLowerReg = inInnerX && v > 0.07 && v < 0.155;

      const evalPanel = (vBot: number, vTop: number): void => {
        panelRecess = 0.11;
        if (vTop - v < 0.018) panelRecess = 0.40; // crisp recessed top-bevel shadow
        else if (v - vBot < 0.014) panelRecess = -0.11; // warm raking firelight catch-edge on lower sill
        else if (u - 0.16 < 0.022) panelRecess = 0.30; // outer recessed vertical bevel shadow
        else if (0.92 - u < 0.016) panelRecess = 0.22; // inner recessed vertical bevel
      };
      if (inUpperReg) {
        evalPanel(0.74, 0.89);
        // Carved Egyptian frieze dentils / vertical reed flutes inside the upper register
        if (v > 0.775 && v < 0.855 && u > 0.20 && u < 0.88) {
          const reed = Math.sin((u - 0.20) * Math.PI * 16.0);
          const reedGroove = reed > 0.35 ? (reed - 0.35) * 0.42 : -0.05;
          carvedRelief = Math.max(carvedRelief, reedGroove);
        }
      } else if (inMidReg) {
        evalPanel(0.19, 0.69);
      } else if (inLowerReg) {
        evalPanel(0.07, 0.155);
      }

      // Subtle weathered carved hieroglyphic/geometric column inside the outer vertical stile (u = 0.06..0.14)
      if (u > 0.055 && u < 0.135 && v > 0.16 && v < 0.88) {
        const cellV = (v - 0.16) * 18.0;
        const cellId = Math.floor(cellV);
        const fv = cellV - cellId;
        const fu = (u - 0.055) / 0.08;
        if (fv > 0.18 && fv < 0.82 && fu > 0.18 && fu < 0.82) {
          const glyphKind = Math.floor(hash2(cellId, 7, 4411) * 4);
          let gHit = 0;
          if (glyphKind === 0) {
            // Carved horizontal bar + disc
            gHit = Math.abs(fv - 0.5) < 0.11 || Math.hypot(fu - 0.5, fv - 0.5) < 0.20 ? 1 : 0;
          } else if (glyphKind === 1) {
            // Carved twin vertical reeds
            gHit = Math.abs(fu - 0.34) < 0.09 || Math.abs(fu - 0.66) < 0.09 ? 1 : 0;
          } else if (glyphKind === 2) {
            // Carved chevron / wave
            gHit = Math.abs(fv - (0.5 + 0.18 * Math.sin(fu * Math.PI * 2))) < 0.10 ? 1 : 0;
          } else {
            // Carved cartouche box
            gHit =
              Math.abs(fu - 0.25) < 0.08 ||
              Math.abs(fu - 0.75) < 0.08 ||
              Math.abs(fv - 0.28) < 0.08 ||
              Math.abs(fv - 0.72) < 0.08
                ? 1
                : 0;
          }
          // Erosion mask so glyphs look centuries-worn rather than crisp vector icons
          const erosion = 0.55 + 0.45 * Math.max(0, med);
          carvedRelief = Math.max(carvedRelief, gHit * 0.26 * erosion);
        }
      }

      // Clean darkened meeting-edge bevel along the vertical center seam (u -> 1)
      const seamDist = 1.0 - u;
      const seamBevel = Math.exp(-(seamDist * seamDist) / (0.020 * 0.020)) * 0.58;
      const outerEdgeShade = Math.exp(-(u * u) / (0.032 * 0.032)) * 0.32;
      const topShadow = Math.exp(-((1.0 - v) * (1.0 - v)) / (0.065 * 0.065)) * 0.34;

      // Worn darkened foot + subtle dust wear near floor sill
      const foot = Math.max(0, Math.min(1, (0.16 - v) / 0.16));
      const footDark = foot * foot * 0.24;

      // Branching weathered diagonal age cracks in the sandstone
      const c1 = Math.abs((u - 0.36) * 1.35 - (v - 0.56) * 0.62 + med * 0.038);
      const c2 = Math.abs((u - 0.68) * 1.25 + (v - 0.26) * 0.58 + med * 0.035);
      const c3 = Math.abs((u - 0.52) * 1.15 - (v - 0.80) * 0.45 + med * 0.030);
      let crack = 0;
      if (v > 0.42 && v < 0.71 && c1 < 0.009) crack = Math.max(crack, (1 - c1 / 0.009) * 0.48);
      if (v > 0.14 && v < 0.42 && c2 < 0.008) crack = Math.max(crack, (1 - c2 / 0.008) * 0.44);
      if (v > 0.72 && v < 0.90 && c3 < 0.007) crack = Math.max(crack, (1 - c3 / 0.007) * 0.38);

      // Subtle recessed circular stone halo & faint radial carved flutes behind the sculpted gold sun seal
      const dxSeal = (1.0 - u) * width;
      const dySeal = ly - sealRelY;
      const rSeal = Math.hypot(dxSeal, dySeal);
      const sealAng = Math.atan2(dySeal, dxSeal);
      const sealRing =
        Math.exp(-((rSeal - sealRadius * 0.46) * (rSeal - sealRadius * 0.46)) / (0.055 * 0.055)) * 0.22 +
        Math.exp(-((rSeal - sealRadius * 0.78) * (rSeal - sealRadius * 0.78)) / (0.045 * 0.045)) * 0.14 +
        Math.exp(-(rSeal * rSeal) / (sealRadius * sealRadius * 0.38)) * 0.12;
      const sealFlute =
        rSeal > sealRadius * 0.46 && rSeal < sealRadius * 0.76
          ? Math.max(0, Math.sin(sealAng * 16.0)) * 0.08
          : 0;

      // Combine luminance modulation
      let shade = 1.0 + courseTone + courseBevel + 0.12 * broad + 0.065 * med + 0.035 * grit;
      shade *= 1.0 - lintelStreak - pitting;
      shade *= 1.0 - courseJoint - panelRecess - carvedRelief - crack;
      shade *= 1.0 - seamBevel - outerEdgeShade - topShadow - footDark - sealRing - sealFlute;
      shade = Math.max(0.24, Math.min(1.16, shade));

      // Warm pale weathered Egyptian sandstone matching S04
      const r = Math.min(255, Math.max(0, Math.round(198 * shade + 7 * broad)));
      const g = Math.min(255, Math.max(0, Math.round(165 * shade + 5 * broad)));
      const b = Math.min(255, Math.max(0, Math.round(121 * shade - 3 * foot)));

      const o = (j * TEX_W + i) * 4;
      colorData[o] = r;
      colorData[o + 1] = g;
      colorData[o + 2] = b;
      colorData[o + 3] = 255;

      // Bump height: raised carved stiles/rails, recessed panels, chiseled glyphs, joints, cracks & stone pitting
      const hVal = Math.max(
        0,
        Math.min(
          255,
          Math.round(
            255 *
              (0.66 +
                0.14 * med +
                0.09 * grit -
                0.28 * pitting -
                0.42 * courseJoint -
                0.38 * panelRecess -
                0.45 * carvedRelief -
                0.55 * crack -
                0.48 * seamBevel -
                0.25 * sealRing),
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
    bumpScale: 0.082,
    color: 0xffffff,
    roughness: 0.89,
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
