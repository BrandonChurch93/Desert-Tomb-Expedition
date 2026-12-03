// Phase 3 Review stop 1 sightline sample for Area 8 (burial — The burial chamber).
// Builds every part visible in straight-line sight from the gallery aisle through the far doorway:
//   - Gold-inlaid back wall with embossed rayed sun disc, panel moldings, and deep-blue star band
//   - Carved black speckled granite sarcophagus (box, beveled lid, chevron frieze, bronze foot lock)
//     on raised sandstone floor dais and lower step
//   - Two short carved stone & bronze fire troughs flanking the approach, plus back-wall oil channel
//   - Sandstone flagstone floor
// Positioned strictly to world/layout.json Area 8 coordinates.
// Deterministic (seeded RNG only, zero Math.random, zero wall clock, zero external URLs).

import * as THREE from 'three';
import { LAYOUT_AREAS, type LayoutArea, type LayoutSolid } from '../../colliders';
import { hashInts, hashString, mix32 } from '../../../core/random';

export interface BurialSampleResult {
  unit: 'burial';
  areaId: '8';
  group: THREE.Group;
  meshes: THREE.Mesh[];
  replacedSolidNames: string[];
  triangles: number;
  drawCalls: number;
  dispose: () => void;
}

const BURIAL_AREA: LayoutArea = (() => {
  const area = LAYOUT_AREAS.find((a) => a.unit === 'burial');
  if (!area) throw new Error('burial area missing from world/layout.json');
  return area;
})();

function getSolid(name: string): LayoutSolid {
  const s = BURIAL_AREA.solids.find((item) => item.name === name);
  if (!s) throw new Error(`burial solid "${name}" missing from world/layout.json`);
  return s;
}

function makeDataTexture(
  data: Uint8Array,
  width: number,
  height: number,
  srgb: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/** Deterministic value noise on a wrapping integer grid, returning [0, 1]. */
function sampleTileNoise(seed: number, salt: number, u: number, v: number, cells: number): number {
  const x = ((u * cells) % cells + cells) % cells;
  const y = ((v * cells) % cells + cells) % cells;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ix1 = (ix + 1) % cells;
  const iy1 = (iy + 1) % cells;
  const n00 = (mix32(hashInts(seed, salt, ix, iy)) & 0xffff) / 65535;
  const n10 = (mix32(hashInts(seed, salt, ix1, iy)) & 0xffff) / 65535;
  const n01 = (mix32(hashInts(seed, salt, ix, iy1)) & 0xffff) / 65535;
  const n11 = (mix32(hashInts(seed, salt, ix1, iy1)) & 0xffff) / 65535;
  const a = n00 + (n10 - n00) * sx;
  const b = n01 + (n11 - n01) * sx;
  return a + (b - a) * sy;
}

/** Hammered gold sheet panels with subtle dimples, panel seams, and lower soot wash. */
function makeHammeredGoldTextures(seed: number): {
  map: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
} {
  const w = 256;
  const h = 256;
  const albedo = new Uint8Array(w * h * 4);
  const bump = new Uint8Array(w * h * 4);
  const rough = new Uint8Array(w * h * 4);
  const salt = hashString('burial.goldwall');

  for (let y = 0; y < h; y++) {
    const v = y / h;
    // Subtle soot darkening near the bottom where the back-wall oil channel sits
    const soot = v < 0.22 ? (1 - v / 0.22) * 0.42 : 0;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const n1 = sampleTileNoise(seed, salt, u, v, 16);
      const n2 = sampleTileNoise(seed, salt + 17, u, v, 48);
      const dimple = n1 * 0.65 + n2 * 0.35;

      // Vertical gold sheet panel seams (4 panels across wall) & horizontal rivet line
      const seamX = Math.abs(((u * 4) % 1) - 0.5) > 0.485 ? 1 : 0;
      const seamY = Math.abs(((v * 3) % 1) - 0.5) > 0.488 ? 1 : 0;
      const seam = Math.max(seamX, seamY);

      const baseR = 232 - dimple * 26 - seam * 60;
      const baseG = 182 - dimple * 24 - seam * 52;
      const baseB = 58 - dimple * 14 - seam * 22;

      const sootMul = 1 - soot * (0.65 + 0.35 * n1);
      const idx = (y * w + x) * 4;
      albedo[idx] = clampByte(baseR * sootMul);
      albedo[idx + 1] = clampByte(baseG * sootMul);
      albedo[idx + 2] = clampByte(baseB * sootMul);
      albedo[idx + 3] = 255;

      const bVal = clampByte((dimple * 0.8 + 0.1 - seam * 0.45) * 255);
      bump[idx] = bVal;
      bump[idx + 1] = bVal;
      bump[idx + 2] = bVal;
      bump[idx + 3] = 255;

      const rVal = clampByte((0.22 + dimple * 0.16 + soot * 0.45 + seam * 0.28) * 255);
      rough[idx] = rVal;
      rough[idx + 1] = rVal;
      rough[idx + 2] = rVal;
      rough[idx + 3] = 255;
    }
  }

  return {
    map: makeDataTexture(albedo, w, h, true),
    bumpMap: makeDataTexture(bump, w, h, false),
    roughnessMap: makeDataTexture(rough, w, h, false),
  };
}

/** Deep lapis-blue painted frieze band with crisp repeating gold stars and upper/lower borders. */
function makeStarBandTexture(seed: number): THREE.DataTexture {
  const w = 512;
  const h = 64;
  const data = new Uint8Array(w * h * 4);
  const salt = hashString('burial.starband');
  const starCount = 24;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const n = sampleTileNoise(seed, salt, u, v, 24);
      const flake = sampleTileNoise(seed, salt + 7, u, v, 64);

      // Deep lapis blue base with slight plaster wear
      let r = 20 + n * 16;
      let g = 38 + n * 20;
      let b = 82 + n * 28;

      // Top and bottom gold border trim
      const isBorder = v < 0.12 || v > 0.88;
      if (isBorder) {
        r = 220 - n * 24;
        g = 172 - n * 22;
        b = 54 - n * 14;
      } else {
        // 5-pointed star in each cell
        const cellU = (u * starCount) % 1;
        const dx = (cellU - 0.5) * 2;
        const dy = (v - 0.5) * 2 * (h / (w / starCount));
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const starRadius = 0.24 + 0.14 * Math.cos(5 * angle - Math.PI / 2);
        if (dist < starRadius) {
          const glint = 1 - dist / Math.max(starRadius, 0.01);
          r = 236 - (1 - glint) * 28;
          g = 190 - (1 - glint) * 30;
          b = 64 - (1 - glint) * 18;
        } else if (flake > 0.88) {
          // Hairline flaking plaster speck
          r = 92;
          g = 82;
          b = 68;
        }
      }

      const idx = (y * w + x) * 4;
      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
      data[idx + 3] = 255;
    }
  }

  return makeDataTexture(data, w, h, true);
}

/** Black speckled granite with red-and-white chevron/zigzag frieze near the top edge. */
function makeGraniteSarcophagusTextures(seed: number, includeZigzag: boolean): {
  map: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
} {
  const w = 256;
  const h = 256;
  const albedo = new Uint8Array(w * h * 4);
  const bump = new Uint8Array(w * h * 4);
  const salt = hashString(includeZigzag ? 'burial.granite.box' : 'burial.granite.lid');

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const coarse = sampleTileNoise(seed, salt, u, v, 16);
      const speck = (mix32(hashInts(seed, salt + 31, x, y)) & 255) / 255;
      const fine = sampleTileNoise(seed, salt + 53, u, v, 64);

      // Dark black-charcoal speckled granite
      let r = 28 + coarse * 18 + (speck > 0.82 ? 42 : 0) + fine * 10;
      let g = 27 + coarse * 17 + (speck > 0.82 ? 40 : 0) + fine * 9;
      let b = 30 + coarse * 16 + (speck > 0.82 ? 38 : 0) + fine * 10;

      // Pale scrape marks on the lid where it slides
      if (!includeZigzag) {
        const scrapeBand = Math.abs(v - 0.35) < 0.04 || Math.abs(v - 0.72) < 0.03;
        if (scrapeBand && fine > 0.52) {
          r += 34;
          g += 31;
          b += 26;
        }
      }

      // Red-and-white zigzag band just under the lid on the box sides
      if (includeZigzag && v > 0.76 && v < 0.92) {
        const bandV = (v - 0.76) / 0.16;
        const zig = Math.abs(((u * 14) % 1) * 2 - 1);
        if (Math.abs(bandV - zig) < 0.22) {
          // Warm ochre-white inlay
          r = 212 - coarse * 26;
          g = 198 - coarse * 24;
          b = 168 - coarse * 22;
        } else if (bandV > 0.08 && bandV < 0.92) {
          // Deep carnelian red stone inlay
          r = 148 - coarse * 22;
          g = 42 - coarse * 10;
          b = 30 - coarse * 8;
        }
      }

      const idx = (y * w + x) * 4;
      albedo[idx] = clampByte(r);
      albedo[idx + 1] = clampByte(g);
      albedo[idx + 2] = clampByte(b);
      albedo[idx + 3] = 255;

      const bVal = clampByte((0.45 + coarse * 0.25 + (speck - 0.5) * 0.3) * 255);
      bump[idx] = bVal;
      bump[idx + 1] = bVal;
      bump[idx + 2] = bVal;
      bump[idx + 3] = 255;
    }
  }

  return {
    map: makeDataTexture(albedo, w, h, true),
    bumpMap: makeDataTexture(bump, w, h, false),
  };
}

/** Buff sandstone flagstones with sand-filled mortar joints and subtle dust variation. */
function makeSandstoneFloorTextures(seed: number, repeatX: number, repeatY: number): {
  map: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
} {
  const w = 256;
  const h = 256;
  const albedo = new Uint8Array(w * h * 4);
  const bump = new Uint8Array(w * h * 4);
  const salt = hashString('burial.sandstone.floor');
  const cols = 4;
  const rows = 4;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const row = Math.floor(v * rows);
    const rv = (v * rows) % 1;
    const rowOffset = (row % 2) * 0.5;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const su = (u * cols + rowOffset) % cols;
      const col = Math.floor(su);
      const cu = su - col;

      const joint = cu < 0.045 || cu > 0.955 || rv < 0.045 || rv > 0.955;
      const tileTone = (mix32(hashInts(seed, salt, col, row)) & 255) / 255;
      const grain = sampleTileNoise(seed, salt + 19, u, v, 32);
      const fine = sampleTileNoise(seed, salt + 41, u, v, 64);

      let r: number;
      let g: number;
      let b: number;
      let heightVal: number;

      if (joint) {
        // Pale drifted sand in the joints
        r = 162 + fine * 20;
        g = 136 + fine * 18;
        b = 98 + fine * 14;
        heightVal = 0.2 + fine * 0.12;
      } else {
        const shift = (tileTone - 0.5) * 22;
        r = 176 + shift + (grain - 0.5) * 26 + (fine - 0.5) * 14;
        g = 148 + shift * 0.85 + (grain - 0.5) * 22 + (fine - 0.5) * 12;
        b = 104 + shift * 0.65 + (grain - 0.5) * 18 + (fine - 0.5) * 10;
        heightVal = 0.62 + grain * 0.24 + fine * 0.14;
      }

      const idx = (y * w + x) * 4;
      albedo[idx] = clampByte(r);
      albedo[idx + 1] = clampByte(g);
      albedo[idx + 2] = clampByte(b);
      albedo[idx + 3] = 255;

      const bVal = clampByte(heightVal * 255);
      bump[idx] = bVal;
      bump[idx + 1] = bVal;
      bump[idx + 2] = bVal;
      bump[idx + 3] = 255;
    }
  }

  return {
    map: makeDataTexture(albedo, w, h, true, repeatX, repeatY),
    bumpMap: makeDataTexture(bump, w, h, false, repeatX, repeatY),
  };
}

function countGeometryTriangles(geom: THREE.BufferGeometry): number {
  if (geom.index) return geom.index.count / 3;
  const pos = geom.getAttribute('position');
  return pos ? pos.count / 3 : 0;
}

/**
 * Builds the deterministic Phase 3 Review stop 1 sightline geometry for Area 8 (burial).
 * Every mesh is staging in code, a stand-in (`userData.standin = true`), positioned strictly from `world/layout.json`.
 */
export function buildBurialSample(seed = 1): BurialSampleResult {
  const group = new THREE.Group();
  group.name = 'burial_sample';

  const meshes: THREE.Mesh[] = [];
  const disposables: Array<{ dispose(): void }> = [];
  const replacedSolidNames: string[] = [];

  const registerMesh = (
    geom: THREE.BufferGeometry,
    mat: THREE.Material,
    name: string,
    x: number,
    y: number,
    z: number,
    rotX = 0,
    rotY = 0,
    rotZ = 0,
  ): THREE.Mesh => {
    disposables.push(geom);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.rotation.set(rotX, rotY, rotZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = {
      isStandIn: true,
    standin: true,
      areaId: '8',
      unit: 'burial',
      sample: true,
    };
    group.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  // --- Materials ---
  const goldTex = makeHammeredGoldTextures(seed);
  disposables.push(goldTex.map, goldTex.bumpMap, goldTex.roughnessMap);
  const goldWallMat = new THREE.MeshStandardMaterial({
    map: goldTex.map,
    bumpMap: goldTex.bumpMap,
    bumpScale: 0.025,
    roughnessMap: goldTex.roughnessMap,
    roughness: 0.34,
    metalness: 0.88,
  });

  const brightGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe6b83e,
    roughness: 0.24,
    metalness: 0.94,
  });

  const lapisInlayMat = new THREE.MeshStandardMaterial({
    color: 0x1a3b7a,
    roughness: 0.35,
    metalness: 0.18,
  });

  const starBandTex = makeStarBandTexture(seed);
  disposables.push(starBandTex);
  const starBandMat = new THREE.MeshStandardMaterial({
    map: starBandTex,
    roughness: 0.58,
    metalness: 0.28,
  });

  const floorTex = makeSandstoneFloorTextures(seed, 3, 4);
  disposables.push(floorTex.map, floorTex.bumpMap);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    bumpMap: floorTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.86,
    metalness: 0.04,
  });

  const daisTex = makeSandstoneFloorTextures(seed ^ 0x51a7, 2, 2);
  disposables.push(daisTex.map, daisTex.bumpMap);
  const daisMat = new THREE.MeshStandardMaterial({
    map: daisTex.map,
    bumpMap: daisTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.82,
    metalness: 0.05,
  });

  const graniteBoxTex = makeGraniteSarcophagusTextures(seed, true);
  disposables.push(graniteBoxTex.map, graniteBoxTex.bumpMap);
  const graniteBoxMat = new THREE.MeshStandardMaterial({
    map: graniteBoxTex.map,
    bumpMap: graniteBoxTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.42,
    metalness: 0.12,
  });

  const graniteLidTex = makeGraniteSarcophagusTextures(seed, false);
  disposables.push(graniteLidTex.map, graniteLidTex.bumpMap);
  const graniteLidMat = new THREE.MeshStandardMaterial({
    map: graniteLidTex.map,
    bumpMap: graniteLidTex.bumpMap,
    bumpScale: 0.014,
    roughness: 0.38,
    metalness: 0.14,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x4c624d,
    roughness: 0.46,
    metalness: 0.78,
  });

  const charredStoneMat = new THREE.MeshStandardMaterial({
    color: 0x26211d,
    roughness: 0.94,
    metalness: 0.04,
  });

  disposables.push(
    goldWallMat,
    brightGoldMat,
    lapisInlayMat,
    starBandMat,
    floorMat,
    daisMat,
    graniteBoxMat,
    graniteLidMat,
    bronzeMat,
    charredStoneMat,
  );

  // --- 1. Sandstone floor ---
  const floorSolid = getSolid('Burial chamber floor');
  replacedSolidNames.push(floorSolid.name);
  registerMesh(
    new THREE.BoxGeometry(floorSolid.size[0], floorSolid.size[1], floorSolid.size[2]),
    floorMat,
    'burial_sample_floor',
    floorSolid.centre[0],
    floorSolid.centre[1],
    floorSolid.centre[2],
  );

  // --- 2. Gold-inlaid back wall with embossed sun disc and deep-blue star band ---
  const backWall = getSolid('Gold back wall with the sun disc');
  replacedSolidNames.push(backWall.name);
  registerMesh(
    new THREE.BoxGeometry(backWall.size[0], backWall.size[1], backWall.size[2]),
    goldWallMat,
    'burial_sample_gold_back_wall',
    backWall.centre[0],
    backWall.centre[1],
    backWall.centre[2],
  );

  // Front face of the back wall sits at z = backWall.centre[2] + backWall.size[2] / 2 (~ -112.5)
  const backFaceZ = backWall.centre[2] + backWall.size[2] / 2;

  // Vertical recessed gold panel pilasters across the back wall
  const pilasterXs = [-3.04, -1.52, 1.52, 3.04];
  for (let i = 0; i < pilasterXs.length; i++) {
    registerMesh(
      new THREE.BoxGeometry(0.12, backWall.size[1] - 0.4, 0.04),
      brightGoldMat,
      `burial_sample_back_pilaster_${i}`,
      pilasterXs[i],
      backWall.centre[1],
      backFaceZ + 0.02,
    );
  }

  // Embossed rayed sun disc centered on the gold back wall, visible directly through the gallery doorway
  const sunY = -1.68;
  const sunZ = backFaceZ + 0.035;
  registerMesh(
    new THREE.CylinderGeometry(0.5, 0.54, 0.07, 24),
    brightGoldMat,
    'burial_sample_sun_disc_boss',
    0,
    sunY,
    sunZ,
    Math.PI / 2,
    0,
    0,
  );
  registerMesh(
    new THREE.TorusGeometry(0.36, 0.035, 10, 24),
    lapisInlayMat,
    'burial_sample_sun_disc_lapis_ring',
    0,
    sunY,
    sunZ + 0.03,
  );

  // 16 sculpted sun rays radiating around the embossed disc (merged into one draw call)
  const rayCount = 16;
  const rayBase = new THREE.BoxGeometry(1, 1, 1);
  const srcPos = rayBase.getAttribute('position');
  const srcNorm = rayBase.getAttribute('normal');
  const srcIdx = rayBase.index!;
  const vertsPerRay = srcPos.count;
  const idxPerRay = srcIdx.count;
  const rayPositions = new Float32Array(rayCount * vertsPerRay * 3);
  const rayNormals = new Float32Array(rayCount * vertsPerRay * 3);
  const rayIndices = new Uint32Array(rayCount * idxPerRay);
  const rayMat4 = new THREE.Matrix4();
  const rayQuat = new THREE.Quaternion();
  const rayScale = new THREE.Vector3();
  const rayPos = new THREE.Vector3();
  const rayEuler = new THREE.Euler();
  const tmpV = new THREE.Vector3();
  const tmpN = new THREE.Vector3();

  for (let i = 0; i < rayCount; i++) {
    const angle = (i / rayCount) * Math.PI * 2;
    const isLong = i % 2 === 0;
    const rayLen = isLong ? 0.36 : 0.24;
    const rayW = isLong ? 0.065 : 0.045;
    const rCenter = 0.52 + rayLen * 0.46;
    rayPos.set(Math.cos(angle) * rCenter, sunY + Math.sin(angle) * rCenter, backFaceZ + 0.025);
    rayEuler.set(0, 0, angle);
    rayQuat.setFromEuler(rayEuler);
    rayScale.set(rayLen, rayW, 0.035);
    rayMat4.compose(rayPos, rayQuat, rayScale);

    const vOff = i * vertsPerRay;
    for (let v = 0; v < vertsPerRay; v++) {
      tmpV.set(srcPos.getX(v), srcPos.getY(v), srcPos.getZ(v)).applyMatrix4(rayMat4);
      rayPositions[(vOff + v) * 3] = tmpV.x;
      rayPositions[(vOff + v) * 3 + 1] = tmpV.y;
      rayPositions[(vOff + v) * 3 + 2] = tmpV.z;

      tmpN.set(srcNorm.getX(v), srcNorm.getY(v), srcNorm.getZ(v)).applyQuaternion(rayQuat).normalize();
      rayNormals[(vOff + v) * 3] = tmpN.x;
      rayNormals[(vOff + v) * 3 + 1] = tmpN.y;
      rayNormals[(vOff + v) * 3 + 2] = tmpN.z;
    }
    const iOff = i * idxPerRay;
    for (let k = 0; k < idxPerRay; k++) {
      rayIndices[iOff + k] = srcIdx.getX(k) + vOff;
    }
  }
  rayBase.dispose();
  const raysGeom = new THREE.BufferGeometry();
  raysGeom.setAttribute('position', new THREE.BufferAttribute(rayPositions, 3));
  raysGeom.setAttribute('normal', new THREE.BufferAttribute(rayNormals, 3));
  raysGeom.setIndex(new THREE.BufferAttribute(rayIndices, 1));
  raysGeom.computeBoundingBox();
  raysGeom.computeBoundingSphere();
  registerMesh(raysGeom, brightGoldMat, 'burial_sample_sun_rays', 0, 0, 0);

  // Deep-blue star band along the top of the back wall
  const starBand = getSolid('Star band round the wall top (back wall part)');
  replacedSolidNames.push(starBand.name);
  registerMesh(
    new THREE.BoxGeometry(starBand.size[0], starBand.size[1], starBand.size[2]),
    starBandMat,
    'burial_sample_star_band',
    starBand.centre[0],
    starBand.centre[1],
    starBand.centre[2],
  );

  // Back-wall fire channel at the foot of the gold wall
  const backChannel = getSolid('Fire channel along the back wall');
  replacedSolidNames.push(backChannel.name);
  registerMesh(
    new THREE.BoxGeometry(backChannel.size[0], backChannel.size[1], backChannel.size[2]),
    daisMat,
    'burial_sample_back_fire_channel',
    backChannel.centre[0],
    backChannel.centre[1],
    backChannel.centre[2],
  );
  registerMesh(
    new THREE.BoxGeometry(backChannel.size[0] - 0.16, 0.04, backChannel.size[2] - 0.16),
    charredStoneMat,
    'burial_sample_back_fire_bed',
    backChannel.centre[0],
    backChannel.centre[1] + backChannel.size[1] / 2 - 0.01,
    backChannel.centre[2],
  );

  // --- 3. Raised floor dais and lower step ---
  const platform = getSolid('Raised floor: platform');
  replacedSolidNames.push(platform.name);
  registerMesh(
    new THREE.BoxGeometry(platform.size[0], platform.size[1] - 0.06, platform.size[2]),
    daisMat,
    'burial_sample_dais_body',
    platform.centre[0],
    platform.centre[1] - 0.03,
    platform.centre[2],
  );
  registerMesh(
    new THREE.BoxGeometry(platform.size[0] + 0.04, 0.06, platform.size[2] + 0.04),
    floorMat,
    'burial_sample_dais_coping',
    platform.centre[0],
    platform.centre[1] + platform.size[1] / 2 - 0.03,
    platform.centre[2],
  );

  const step = getSolid('Raised floor: lower step');
  replacedSolidNames.push(step.name);
  registerMesh(
    new THREE.BoxGeometry(step.size[0], step.size[1], step.size[2]),
    daisMat,
    'burial_sample_lower_step',
    step.centre[0],
    step.centre[1],
    step.centre[2],
  );

  // --- 4. Carved black speckled granite sarcophagus (box, lid, lock) ---
  const sarcBox = getSolid('Sarcophagus box');
  replacedSolidNames.push(sarcBox.name);
  // Lower stepped plinth of the sarcophagus
  registerMesh(
    new THREE.BoxGeometry(sarcBox.size[0], 0.12, sarcBox.size[2]),
    graniteLidMat,
    'burial_sample_sarcophagus_plinth',
    sarcBox.centre[0],
    sarcBox.centre[1] - sarcBox.size[1] / 2 + 0.06,
    sarcBox.centre[2],
  );
  // Main carved granite chest with red-and-white zigzag band
  registerMesh(
    new THREE.BoxGeometry(sarcBox.size[0] - 0.06, sarcBox.size[1] - 0.12, sarcBox.size[2] - 0.06),
    graniteBoxMat,
    'burial_sample_sarcophagus_box',
    sarcBox.centre[0],
    sarcBox.centre[1] + 0.06,
    sarcBox.centre[2],
  );

  // Beveled granite lid
  const sarcLid = getSolid('Sarcophagus lid');
  replacedSolidNames.push(sarcLid.name);
  registerMesh(
    new THREE.BoxGeometry(sarcLid.size[0], sarcLid.size[1] * 0.65, sarcLid.size[2]),
    graniteLidMat,
    'burial_sample_sarcophagus_lid_base',
    sarcLid.centre[0],
    sarcLid.centre[1] - sarcLid.size[1] * 0.175,
    sarcLid.centre[2],
  );
  registerMesh(
    new THREE.BoxGeometry(sarcLid.size[0] - 0.12, sarcLid.size[1] * 0.35, sarcLid.size[2] - 0.12),
    graniteLidMat,
    'burial_sample_sarcophagus_lid_crown',
    sarcLid.centre[0],
    sarcLid.centre[1] + sarcLid.size[1] * 0.325,
    sarcLid.centre[2],
  );

  // Bronze lock plate at the foot of the sarcophagus
  const lock = getSolid('Lock at the foot of the sarcophagus');
  replacedSolidNames.push(lock.name);
  registerMesh(
    new THREE.BoxGeometry(lock.size[0], lock.size[1], lock.size[2]),
    bronzeMat,
    'burial_sample_sarcophagus_lock',
    lock.centre[0],
    lock.centre[1],
    lock.centre[2],
  );

  // --- 5. Two short bronze/stone fire troughs flanking the approach ---
  const troughSpecs = [
    { solid: getSolid('Short fire trough, left of the steps'), suffix: 'left' },
    { solid: getSolid('Short fire trough, right of the steps'), suffix: 'right' },
  ];
  for (const { solid, suffix } of troughSpecs) {
    replacedSolidNames.push(solid.name);
    // Carved stone base basin
    registerMesh(
      new THREE.BoxGeometry(solid.size[0], solid.size[1] - 0.06, solid.size[2]),
      daisMat,
      `burial_sample_trough_stone_${suffix}`,
      solid.centre[0],
      solid.centre[1] - 0.03,
      solid.centre[2],
    );
    // Hammered bronze rim collar
    registerMesh(
      new THREE.BoxGeometry(solid.size[0] + 0.02, 0.06, solid.size[2] + 0.02),
      bronzeMat,
      `burial_sample_trough_bronze_rim_${suffix}`,
      solid.centre[0],
      solid.centre[1] + solid.size[1] / 2 - 0.03,
      solid.centre[2],
    );
    // Recessed dark charred oil bed inside the trough
    registerMesh(
      new THREE.BoxGeometry(solid.size[0] - 0.12, 0.025, solid.size[2] - 0.14),
      charredStoneMat,
      `burial_sample_trough_bed_${suffix}`,
      solid.centre[0],
      solid.centre[1] + solid.size[1] / 2 - 0.005,
      solid.centre[2],
    );
  }

  let triangles = 0;
  for (const mesh of meshes) {
    triangles += countGeometryTriangles(mesh.geometry);
  }
  const drawCalls = meshes.length;

  group.userData = {
    isStandIn: true,
    standin: true,
    areaId: '8',
    unit: 'burial',
    sample: true,
    replacedSolidNames,
    metrics: { triangles, drawCalls },
  };

  return {
    unit: 'burial',
    areaId: '8',
    group,
    meshes,
    replacedSolidNames,
    triangles,
    drawCalls,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
