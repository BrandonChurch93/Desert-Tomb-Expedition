// Phase 3 Review stop 1 sightline sample for Area 6 (keyroom — The key room).
// Builds every part visible in straight-line sight looking back from the gallery aisle:
//   - Shared wall with the gallery (far wall left/over/right of opening) with carved doorway surround
//   - Rough pale sandstone chamber walls (left with gear recess, right, near wall around bridge doorway),
//     flagstone floor, fixed ceiling, and resting spiked ceiling slab with oxidized green-bronze spikes
//   - Central carved rough pale sandstone pedestal
// Positioned strictly to world/layout.json Area 6 coordinates.
// Deterministic (seeded RNG only, zero Math.random, zero wall clock, zero external URLs).

import * as THREE from 'three';
import { LAYOUT_AREAS, type LayoutArea, type LayoutSolid } from '../../colliders';
import { hashInts, hashString, mix32 } from '../../../core/random';

export interface KeyroomSampleResult {
  unit: 'keyroom';
  areaId: '6';
  group: THREE.Group;
  meshes: THREE.Mesh[];
  replacedSolidNames: string[];
  triangles: number;
  drawCalls: number;
  dispose: () => void;
}

const KEYROOM_AREA: LayoutArea = (() => {
  const area = LAYOUT_AREAS.find((a) => a.unit === 'keyroom');
  if (!area) throw new Error('keyroom area missing from world/layout.json');
  return area;
})();

function getSolid(name: string): LayoutSolid {
  const s = KEYROOM_AREA.solids.find((item) => item.name === name);
  if (!s) throw new Error(`keyroom solid "${name}" missing from world/layout.json`);
  return s;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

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

/** Rough pale sandstone ashlar blocks with recessed mortar lines and surface pitting. */
function makeSandstoneBlockTextures(
  seed: number,
  saltName: string,
  cols: number,
  rows: number,
  repeatX: number,
  repeatY: number,
  tint: [number, number, number] = [184, 158, 118],
): { map: THREE.DataTexture; bumpMap: THREE.DataTexture } {
  const w = 256;
  const h = 256;
  const albedo = new Uint8Array(w * h * 4);
  const bump = new Uint8Array(w * h * 4);
  const salt = hashString(saltName);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const row = Math.floor(v * rows);
    const rv = (v * rows) % 1;
    const offset = (row % 2) * 0.5;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const su = (u * cols + offset) % cols;
      const col = Math.floor(su);
      const cu = su - col;

      const mortar = cu < 0.04 || cu > 0.96 || rv < 0.055 || rv > 0.945;
      const blockTone = (mix32(hashInts(seed, salt, col, row)) & 255) / 255;
      const grain = sampleTileNoise(seed, salt + 13, u, v, 24);
      const pit = sampleTileNoise(seed, salt + 37, u, v, 64);

      let r: number;
      let g: number;
      let b: number;
      let hVal: number;

      if (mortar) {
        r = tint[0] * 0.52 + pit * 18;
        g = tint[1] * 0.50 + pit * 16;
        b = tint[2] * 0.48 + pit * 14;
        hVal = 0.16 + pit * 0.12;
      } else {
        const shift = (blockTone - 0.5) * 26;
        r = tint[0] + shift + (grain - 0.5) * 26 + (pit - 0.5) * 16;
        g = tint[1] + shift * 0.88 + (grain - 0.5) * 22 + (pit - 0.5) * 14;
        b = tint[2] + shift * 0.72 + (grain - 0.5) * 18 + (pit - 0.5) * 12;
        hVal = 0.58 + grain * 0.28 + pit * 0.14;
      }

      const idx = (y * w + x) * 4;
      albedo[idx] = clampByte(r);
      albedo[idx + 1] = clampByte(g);
      albedo[idx + 2] = clampByte(b);
      albedo[idx + 3] = 255;

      const bByte = clampByte(hVal * 255);
      bump[idx] = bByte;
      bump[idx + 1] = bByte;
      bump[idx + 2] = bByte;
      bump[idx + 3] = 255;
    }
  }

  return {
    map: makeDataTexture(albedo, w, h, true, repeatX, repeatY),
    bumpMap: makeDataTexture(bump, w, h, false, repeatX, repeatY),
  };
}

/** Gallery-facing shared wall finish: weathered painted stone with ochre/blue/red bands. */
function makeGallerySharedWallTextures(seed: number): {
  map: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
} {
  const w = 256;
  const h = 256;
  const albedo = new Uint8Array(w * h * 4);
  const bump = new Uint8Array(w * h * 4);
  const salt = hashString('keyroom.gallery.sharedwall');

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const grain = sampleTileNoise(seed, salt, u, v, 24);
      const wear = sampleTileNoise(seed, salt + 29, u, v, 48);

      // Warm dark-ochre sandstone base with subtle horizontal painted register bands
      let r = 132 + (grain - 0.5) * 24;
      let g = 104 + (grain - 0.5) * 20;
      let b = 74 + (grain - 0.5) * 16;

      if (v > 0.78 && v < 0.88) {
        // Upper faded deep-blue register
        r = 34 + wear * 28;
        g = 52 + wear * 26;
        b = 88 + wear * 28;
      } else if (v > 0.72 && v <= 0.78) {
        // Red ochre trim band
        r = 128 + wear * 22;
        g = 50 + wear * 16;
        b = 34 + wear * 12;
      } else if (v > 0.14 && v < 0.18) {
        // Lower dado stripe
        r = 164 - wear * 24;
        g = 128 - wear * 20;
        b = 62 - wear * 14;
      }

      // Dust accumulation near the floor
      if (v < 0.12) {
        const dust = (1 - v / 0.12) * 0.35;
        r = r * (1 - dust) + 150 * dust;
        g = g * (1 - dust) + 128 * dust;
        b = b * (1 - dust) + 94 * dust;
      }

      const idx = (y * w + x) * 4;
      albedo[idx] = clampByte(r);
      albedo[idx + 1] = clampByte(g);
      albedo[idx + 2] = clampByte(b);
      albedo[idx + 3] = 255;

      const bVal = clampByte((0.5 + (grain - 0.5) * 0.35 + (wear - 0.5) * 0.2) * 255);
      bump[idx] = bVal;
      bump[idx + 1] = bVal;
      bump[idx + 2] = bVal;
      bump[idx + 3] = 255;
    }
  }

  return {
    map: makeDataTexture(albedo, w, h, true, 2, 1),
    bumpMap: makeDataTexture(bump, w, h, false, 2, 1),
  };
}

/** Builds a single merged BufferGeometry of downward-pointing bronze spikes under the ceiling slab. */
function buildMergedSpikesGeometry(
  slabCenter: readonly [number, number, number],
  width: number,
  height: number,
  depth: number,
  cols: number,
  rows: number,
): THREE.BufferGeometry {
  const coneBase = new THREE.ConeGeometry(0.055, height, 6, 1);
  // Flip cone so tip points down (-Y)
  coneBase.rotateX(Math.PI);

  const srcPos = coneBase.getAttribute('position');
  const srcNorm = coneBase.getAttribute('normal');
  const srcIdx = coneBase.index!;
  const vertsPerSpike = srcPos.count;
  const idxPerSpike = srcIdx.count;
  const totalSpikes = cols * rows;

  const positions = new Float32Array(totalSpikes * vertsPerSpike * 3);
  const normals = new Float32Array(totalSpikes * vertsPerSpike * 3);
  const indices = new Uint32Array(totalSpikes * idxPerSpike);

  let s = 0;
  for (let r = 0; r < rows; r++) {
    const zFrac = rows === 1 ? 0 : r / (rows - 1) - 0.5;
    const pz = slabCenter[2] + zFrac * (depth - 0.3);
    for (let c = 0; c < cols; c++) {
      const xFrac = cols === 1 ? 0 : c / (cols - 1) - 0.5;
      const px = slabCenter[0] + xFrac * (width - 0.3);
      const py = slabCenter[1];

      const vOffset = s * vertsPerSpike;
      for (let i = 0; i < vertsPerSpike; i++) {
        positions[(vOffset + i) * 3] = srcPos.getX(i) + px;
        positions[(vOffset + i) * 3 + 1] = srcPos.getY(i) + py;
        positions[(vOffset + i) * 3 + 2] = srcPos.getZ(i) + pz;
        normals[(vOffset + i) * 3] = srcNorm.getX(i);
        normals[(vOffset + i) * 3 + 1] = srcNorm.getY(i);
        normals[(vOffset + i) * 3 + 2] = srcNorm.getZ(i);
      }
      const iOffset = s * idxPerSpike;
      for (let i = 0; i < idxPerSpike; i++) {
        indices[iOffset + i] = srcIdx.getX(i) + vOffset;
      }
      s++;
    }
  }

  coneBase.dispose();
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

function countGeometryTriangles(geom: THREE.BufferGeometry): number {
  if (geom.index) return geom.index.count / 3;
  const pos = geom.getAttribute('position');
  return pos ? pos.count / 3 : 0;
}

/**
 * Builds the deterministic Phase 3 Review stop 1 sightline geometry for Area 6 (keyroom).
 * Every mesh is staging in code, a stand-in (`userData.standin = true`), positioned strictly from `world/layout.json`.
 */
export function buildKeyroomSample(seed = 1): KeyroomSampleResult {
  const group = new THREE.Group();
  group.name = 'keyroom_sample';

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
  ): THREE.Mesh => {
    disposables.push(geom);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = {
      isStandIn: true,
    standin: true,
      areaId: '6',
      unit: 'keyroom',
      sample: true,
    };
    group.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  // --- Materials ---
  const wallTex = makeSandstoneBlockTextures(seed, 'keyroom.wall', 4, 6, 2, 2, [186, 162, 122]);
  disposables.push(wallTex.map, wallTex.bumpMap);
  const chamberWallMat = new THREE.MeshStandardMaterial({
    map: wallTex.map,
    bumpMap: wallTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.88,
    metalness: 0.03,
  });

  const floorTex = makeSandstoneBlockTextures(seed ^ 0x22f1, 'keyroom.floor', 4, 4, 2, 2, [170, 146, 108]);
  disposables.push(floorTex.map, floorTex.bumpMap);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    bumpMap: floorTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.9,
    metalness: 0.03,
  });

  const sharedTex = makeGallerySharedWallTextures(seed);
  disposables.push(sharedTex.map, sharedTex.bumpMap);
  const sharedWallMat = new THREE.MeshStandardMaterial({
    map: sharedTex.map,
    bumpMap: sharedTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.84,
    metalness: 0.06,
  });

  const carvedTrimTex = makeSandstoneBlockTextures(seed ^ 0x77b3, 'keyroom.surround', 2, 4, 1, 1, [196, 168, 122]);
  disposables.push(carvedTrimTex.map, carvedTrimTex.bumpMap);
  const carvedTrimMat = new THREE.MeshStandardMaterial({
    map: carvedTrimTex.map,
    bumpMap: carvedTrimTex.bumpMap,
    bumpScale: 0.022,
    roughness: 0.8,
    metalness: 0.08,
  });

  const giltTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd4a438,
    roughness: 0.32,
    metalness: 0.86,
  });

  const ceilingStoneMat = new THREE.MeshStandardMaterial({
    color: 0x6f6250,
    roughness: 0.92,
    metalness: 0.04,
  });

  const greenBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x456651,
    roughness: 0.44,
    metalness: 0.76,
  });

  disposables.push(
    chamberWallMat,
    floorMat,
    sharedWallMat,
    carvedTrimMat,
    giltTrimMat,
    ceilingStoneMat,
    greenBronzeMat,
  );

  // --- 1. Shared wall with the gallery (Area 6 far wall) ---
  const sharedWallNames = [
    'Key room far wall, part left of opening 1',
    'Key room far wall, part over opening 1',
    'Key room far wall, part right of the openings',
  ];
  for (let i = 0; i < sharedWallNames.length; i++) {
    const s = getSolid(sharedWallNames[i]);
    replacedSolidNames.push(s.name);
    registerMesh(
      new THREE.BoxGeometry(s.size[0], s.size[1], s.size[2]),
      sharedWallMat,
      `keyroom_sample_shared_wall_${i}`,
      s.centre[0],
      s.centre[1],
      s.centre[2],
    );
  }

  // Carved doorway surround framing the 1.0 x 2.0 gallery opening (x in [-0.5, 0.5], y in [-3.5, -1.5], z = -70.2)
  // Left carved jamb
  registerMesh(
    new THREE.BoxGeometry(0.24, 2.18, 0.08),
    carvedTrimMat,
    'keyroom_sample_door_jamb_left',
    -0.62,
    -2.41,
    -70.24,
  );
  // Right carved jamb
  registerMesh(
    new THREE.BoxGeometry(0.24, 2.18, 0.08),
    carvedTrimMat,
    'keyroom_sample_door_jamb_right',
    0.62,
    -2.41,
    -70.24,
  );
  // Stepped cavetto lintel over the gallery doorway
  registerMesh(
    new THREE.BoxGeometry(1.56, 0.28, 0.1),
    carvedTrimMat,
    'keyroom_sample_door_lintel',
    0,
    -1.36,
    -70.25,
  );
  // Subtle gilded cornice molding bar atop the lintel
  registerMesh(
    new THREE.BoxGeometry(1.64, 0.07, 0.12),
    giltTrimMat,
    'keyroom_sample_door_cornice',
    0,
    -1.19,
    -70.26,
  );

  // --- 2. Sandstone chamber floor, ceiling, and walls ---
  const floorSolid = getSolid('Key room floor');
  replacedSolidNames.push(floorSolid.name);
  registerMesh(
    new THREE.BoxGeometry(floorSolid.size[0], floorSolid.size[1], floorSolid.size[2]),
    floorMat,
    'keyroom_sample_floor',
    floorSolid.centre[0],
    floorSolid.centre[1],
    floorSolid.centre[2],
  );

  const ceilingSolid = getSolid('Key room fixed ceiling (above the spiked slab)');
  replacedSolidNames.push(ceilingSolid.name);
  registerMesh(
    new THREE.BoxGeometry(ceilingSolid.size[0], ceilingSolid.size[1], ceilingSolid.size[2]),
    ceilingStoneMat,
    'keyroom_sample_fixed_ceiling',
    ceilingSolid.centre[0],
    ceilingSolid.centre[1],
    ceilingSolid.centre[2],
  );

  const spikeSlab = getSolid('Spiked ceiling slab');
  replacedSolidNames.push(spikeSlab.name);
  registerMesh(
    new THREE.BoxGeometry(spikeSlab.size[0], spikeSlab.size[1], spikeSlab.size[2]),
    ceilingStoneMat,
    'keyroom_sample_spiked_slab',
    spikeSlab.centre[0],
    spikeSlab.centre[1],
    spikeSlab.centre[2],
  );

  const spikesSolid = getSolid('Bronze spikes under the slab (about 45)');
  replacedSolidNames.push(spikesSolid.name);
  const spikesGeom = buildMergedSpikesGeometry(
    spikesSolid.centre,
    spikesSolid.size[0],
    spikesSolid.size[1],
    spikesSolid.size[2],
    6,
    5,
  );
  registerMesh(spikesGeom, greenBronzeMat, 'keyroom_sample_bronze_spikes', 0, 0, 0);

  const chamberWallNames = [
    'Key room right wall',
    'Key room left wall with the gear recess, part before opening 1',
    'Key room left wall with the gear recess, part over opening 1',
    'Key room left wall with the gear recess, part after the openings',
    'Left wall under the gear recess (sill)',
    'Back of the gear recess',
    'Key room near wall, part left of opening 1',
    'Key room near wall, part over opening 1',
    'Key room near wall, part right of the openings',
  ];
  for (let i = 0; i < chamberWallNames.length; i++) {
    const s = getSolid(chamberWallNames[i]);
    replacedSolidNames.push(s.name);
    registerMesh(
      new THREE.BoxGeometry(s.size[0], s.size[1], s.size[2]),
      chamberWallMat,
      `keyroom_sample_wall_${i}`,
      s.centre[0],
      s.centre[1],
      s.centre[2],
    );
  }

  // --- 3. Central stone pedestal ---
  const ped = getSolid('Pedestal');
  replacedSolidNames.push(ped.name);
  const pedBottom = ped.centre[1] - ped.size[1] / 2;
  // Base plinth
  registerMesh(
    new THREE.BoxGeometry(ped.size[0], 0.14, ped.size[2]),
    carvedTrimMat,
    'keyroom_sample_pedestal_base',
    ped.centre[0],
    pedBottom + 0.07,
    ped.centre[2],
  );
  // Rough carved stone shaft
  registerMesh(
    new THREE.BoxGeometry(ped.size[0] - 0.12, ped.size[1] - 0.28, ped.size[2] - 0.12),
    chamberWallMat,
    'keyroom_sample_pedestal_shaft',
    ped.centre[0],
    ped.centre[1],
    ped.centre[2],
  );
  // Beveled capstone
  registerMesh(
    new THREE.BoxGeometry(ped.size[0], 0.14, ped.size[2]),
    carvedTrimMat,
    'keyroom_sample_pedestal_cap',
    ped.centre[0],
    pedBottom + ped.size[1] - 0.07,
    ped.centre[2],
  );

  let triangles = 0;
  for (const mesh of meshes) {
    triangles += countGeometryTriangles(mesh.geometry);
  }
  const drawCalls = meshes.length;

  group.userData = {
    isStandIn: true,
    standin: true,
    areaId: '6',
    unit: 'keyroom',
    sample: true,
    replacedSolidNames,
    metrics: { triangles, drawCalls },
  };

  return {
    unit: 'keyroom',
    areaId: '6',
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
