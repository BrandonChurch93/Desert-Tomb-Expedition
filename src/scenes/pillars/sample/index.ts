// Phase 3 Review stop 1 sightline sample for Area 4 (pillars — The hall of pillars).
// Builds every part visible in straight-line sight looking back from the gallery beyond the blade bridge:
//   - Painted sandstone far wall (left/over/right of opening) with faded deep-colour register bands
//   - Carved sandstone far doorway frame (left jamb, right jamb, stepped cavetto lintel, and bridge-facing reveal)
//   - Visible far strip of the sandstone hall floor and the furthest pair of painted gilded columns + plinths
// Positioned strictly to world/layout.json Area 4 (pillars) coordinates.
// Deterministic (seeded RNG only, zero Math.random, zero wall clock, zero external URLs).

import * as THREE from 'three';
import { LAYOUT_AREAS, type LayoutArea, type LayoutSolid } from '../../colliders';
import { hashInts, hashString, mix32 } from '../../../core/random';

export interface PillarsSampleResult {
  unit: 'pillars';
  areaId: '4';
  group: THREE.Group;
  meshes: THREE.Mesh[];
  replacedSolidNames: string[];
  triangles: number;
  drawCalls: number;
  dispose: () => void;
}

const PILLARS_AREA: LayoutArea = (() => {
  const area = LAYOUT_AREAS.find((a) => a.unit === 'pillars');
  if (!area) throw new Error('pillars area missing from world/layout.json');
  return area;
})();

function getSolid(name: string): LayoutSolid {
  const s = PILLARS_AREA.solids.find((item) => item.name === name);
  if (!s) throw new Error(`pillars solid "${name}" missing from world/layout.json`);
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

/** Painted sandstone far wall: ochre plaster ground with faded blue, red, green and gold bands, cracked. */
function makePaintedSandstoneWallTextures(seed: number): {
  map: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
} {
  const w = 256;
  const h = 256;
  const albedo = new Uint8Array(w * h * 4);
  const bump = new Uint8Array(w * h * 4);
  const salt = hashString('pillars.farwall.painted');

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const grain = sampleTileNoise(seed, salt, u, v, 24);
      const flake = sampleTileNoise(seed, salt + 19, u, v, 56);
      const crack = Math.abs(sampleTileNoise(seed, salt + 43, u, v, 16) - 0.5) < 0.018;

      // Warm ochre sandstone plaster ground
      let r = 162 + (grain - 0.5) * 28;
      let g = 130 + (grain - 0.5) * 24;
      let b = 86 + (grain - 0.5) * 18;

      // Painted horizontal registers (deep lapis blue, red ochre, malachite green, gold leaf)
      if (v > 0.78 && v < 0.9) {
        r = 28 + grain * 24;
        g = 52 + grain * 26;
        b = 104 + grain * 30;
      } else if (v > 0.72 && v <= 0.78) {
        r = 148 + (grain - 0.5) * 24;
        g = 46 + (grain - 0.5) * 14;
        b = 34 + (grain - 0.5) * 10;
      } else if (v > 0.68 && v <= 0.72) {
        r = 204 - grain * 26;
        g = 158 - grain * 22;
        b = 54 - grain * 14;
      } else if (v > 0.22 && v < 0.28) {
        r = 46 + grain * 18;
        g = 96 + grain * 20;
        b = 74 + grain * 16;
      }

      // Flaked plaster exposing pale sandstone underneath
      if (flake > 0.84) {
        r = 178 + (grain - 0.5) * 20;
        g = 152 + (grain - 0.5) * 18;
        b = 112 + (grain - 0.5) * 14;
      }

      // Hairline dark cracks
      if (crack) {
        r *= 0.55;
        g *= 0.55;
        b *= 0.55;
      }

      const idx = (y * w + x) * 4;
      albedo[idx] = clampByte(r);
      albedo[idx + 1] = clampByte(g);
      albedo[idx + 2] = clampByte(b);
      albedo[idx + 3] = 255;

      const hVal = crack ? 0.12 : flake > 0.84 ? 0.38 : 0.65 + (grain - 0.5) * 0.24;
      const bVal = clampByte(hVal * 255);
      bump[idx] = bVal;
      bump[idx + 1] = bVal;
      bump[idx + 2] = bVal;
      bump[idx + 3] = 255;
    }
  }

  return {
    map: makeDataTexture(albedo, w, h, true, 1, 1),
    bumpMap: makeDataTexture(bump, w, h, false, 1, 1),
  };
}

/** Carved sandstone for doorway jambs, lintel, plinths, and hall floor. */
function makeCarvedSandstoneTextures(
  seed: number,
  saltName: string,
  repeatX: number,
  repeatY: number,
): { map: THREE.DataTexture; bumpMap: THREE.DataTexture } {
  const w = 256;
  const h = 256;
  const albedo = new Uint8Array(w * h * 4);
  const bump = new Uint8Array(w * h * 4);
  const salt = hashString(saltName);
  const cols = 3;
  const rows = 5;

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

      const joint = cu < 0.035 || cu > 0.965 || rv < 0.045 || rv > 0.955;
      const blockTone = (mix32(hashInts(seed, salt, col, row)) & 255) / 255;
      const grain = sampleTileNoise(seed, salt + 17, u, v, 28);

      let r: number;
      let g: number;
      let b: number;
      let hVal: number;

      if (joint) {
        r = 96 + grain * 18;
        g = 78 + grain * 16;
        b = 54 + grain * 12;
        hVal = 0.2;
      } else {
        const shift = (blockTone - 0.5) * 22;
        r = 186 + shift + (grain - 0.5) * 24;
        g = 158 + shift * 0.85 + (grain - 0.5) * 20;
        b = 114 + shift * 0.7 + (grain - 0.5) * 16;
        hVal = 0.64 + (grain - 0.5) * 0.26;
      }

      const idx = (y * w + x) * 4;
      albedo[idx] = clampByte(r);
      albedo[idx + 1] = clampByte(g);
      albedo[idx + 2] = clampByte(b);
      albedo[idx + 3] = 255;

      const bVal = clampByte(hVal * 255);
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

/** Painted gilded column texture with blue star band, scales, and leaf base. */
function makeColumnTexture(seed: number): THREE.DataTexture {
  const w = 256;
  const h = 256;
  const data = new Uint8Array(w * h * 4);
  const salt = hashString('pillars.column.gilded');

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const n = sampleTileNoise(seed, salt, u, v, 32);

      // Cracked gold leaf shaft
      let r = 222 - n * 30;
      let g = 172 - n * 26;
      let b = 54 - n * 16;

      if (v > 0.78 && v < 0.9) {
        // Blue upper band with gold stars
        r = 24 + n * 18;
        g = 48 + n * 22;
        b = 98 + n * 26;
      } else if (v > 0.05 && v < 0.16) {
        // Red, blue, green leaf shapes at the base
        const stripe = Math.floor(u * 12) % 3;
        if (stripe === 0) {
          r = 148 - n * 20;
          g = 42 - n * 10;
          b = 32 - n * 8;
        } else if (stripe === 1) {
          r = 30 + n * 16;
          g = 56 + n * 20;
          b = 104 + n * 24;
        } else {
          r = 40 + n * 14;
          g = 102 + n * 18;
          b = 76 + n * 14;
        }
      }

      const idx = (y * w + x) * 4;
      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
      data[idx + 3] = 255;
    }
  }

  return makeDataTexture(data, w, h, true, 1, 1);
}

function countGeometryTriangles(geom: THREE.BufferGeometry): number {
  if (geom.index) return geom.index.count / 3;
  const pos = geom.getAttribute('position');
  return pos ? pos.count / 3 : 0;
}

/**
 * Builds the deterministic Phase 3 Review stop 1 sightline geometry for Area 4 (pillars).
 * Every mesh is staging in code, a stand-in (`userData.standin = true`), positioned strictly from `world/layout.json`.
 */
export function buildPillarsSample(seed = 1): PillarsSampleResult {
  const group = new THREE.Group();
  group.name = 'pillars_sample';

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
      areaId: '4',
      unit: 'pillars',
      sample: true,
    };
    group.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  // --- Materials ---
  const paintedTex = makePaintedSandstoneWallTextures(seed);
  disposables.push(paintedTex.map, paintedTex.bumpMap);
  const paintedWallMat = new THREE.MeshStandardMaterial({
    map: paintedTex.map,
    bumpMap: paintedTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.86,
    metalness: 0.06,
  });

  const frameTex = makeCarvedSandstoneTextures(seed ^ 0x62a9, 'pillars.frame', 1, 2);
  disposables.push(frameTex.map, frameTex.bumpMap);
  const frameMat = new THREE.MeshStandardMaterial({
    map: frameTex.map,
    bumpMap: frameTex.bumpMap,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.04,
  });

  const floorTex = makeCarvedSandstoneTextures(seed ^ 0x91c3, 'pillars.floor', 4, 3);
  disposables.push(floorTex.map, floorTex.bumpMap);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    bumpMap: floorTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.88,
    metalness: 0.03,
  });

  const colTex = makeColumnTexture(seed);
  disposables.push(colTex);
  const columnMat = new THREE.MeshStandardMaterial({
    map: colTex,
    roughness: 0.36,
    metalness: 0.74,
  });

  disposables.push(paintedWallMat, frameMat, floorMat, columnMat);

  // --- 1. Painted sandstone far wall ---
  const farWallNames = [
    'Hall far wall, part left of opening 1',
    'Hall far wall, part over opening 1',
    'Hall far wall, part right of the openings',
  ];
  for (let i = 0; i < farWallNames.length; i++) {
    const s = getSolid(farWallNames[i]);
    replacedSolidNames.push(s.name);
    registerMesh(
      new THREE.BoxGeometry(s.size[0], s.size[1], s.size[2]),
      paintedWallMat,
      `pillars_sample_far_wall_${i}`,
      s.centre[0],
      s.centre[1],
      s.centre[2],
    );
  }

  // --- 2. Carved far doorway frame (jambs, lintel, and stepped cavetto cornice) ---
  const leftJamb = getSolid('Far door frame, left jamb');
  const rightJamb = getSolid('Far door frame, right jamb');
  const lintel = getSolid('Far door frame, lintel');
  replacedSolidNames.push(leftJamb.name, rightJamb.name, lintel.name);

  registerMesh(
    new THREE.BoxGeometry(leftJamb.size[0], leftJamb.size[1], leftJamb.size[2]),
    frameMat,
    'pillars_sample_door_jamb_left',
    leftJamb.centre[0],
    leftJamb.centre[1],
    leftJamb.centre[2],
  );
  registerMesh(
    new THREE.BoxGeometry(rightJamb.size[0], rightJamb.size[1], rightJamb.size[2]),
    frameMat,
    'pillars_sample_door_jamb_right',
    rightJamb.centre[0],
    rightJamb.centre[1],
    rightJamb.centre[2],
  );
  registerMesh(
    new THREE.BoxGeometry(lintel.size[0], lintel.size[1], lintel.size[2]),
    frameMat,
    'pillars_sample_door_lintel',
    lintel.centre[0],
    lintel.centre[1],
    lintel.centre[2],
  );
  // Cavetto cornice cap spanning the top of the far door frame
  registerMesh(
    new THREE.BoxGeometry(4.16, 0.24, 0.28),
    frameMat,
    'pillars_sample_door_cornice',
    0,
    lintel.centre[1] + lintel.size[1] / 2 - 0.12,
    lintel.centre[2] + 0.04,
  );

  // Bridge-facing carved doorway surround strips on the -z face of the far wall (z = -54.0)
  // so looking straight back across the bridge shows dressed stone framing the opening
  registerMesh(
    new THREE.BoxGeometry(0.42, 4.9, 0.08),
    frameMat,
    'pillars_sample_bridge_side_jamb_left',
    -1.61,
    -1.05,
    -54.04,
  );
  registerMesh(
    new THREE.BoxGeometry(0.42, 4.9, 0.08),
    frameMat,
    'pillars_sample_bridge_side_jamb_right',
    1.61,
    -1.05,
    -54.04,
  );
  registerMesh(
    new THREE.BoxGeometry(3.64, 0.48, 0.1),
    frameMat,
    'pillars_sample_bridge_side_lintel',
    0,
    1.64,
    -54.05,
  );

  // --- 3. Far-end sandstone floor strip & furthest gilded column pair visible through the open door ---
  const floorSolid = getSolid('Hall floor');
  // Cover the far 8 m of the hall floor (z in [-53, -45]) visible through the doorway
  registerMesh(
    new THREE.BoxGeometry(floorSolid.size[0], floorSolid.size[1], 8.0),
    floorMat,
    'pillars_sample_far_floor_strip',
    floorSolid.centre[0],
    floorSolid.centre[1],
    -49.0,
  );

  const colPairs: Array<{ col: string; plinth: string; suffix: string }> = [
    { col: 'Column, left 4', plinth: 'Column block, left 4', suffix: 'left_4' },
    { col: 'Column, right 4', plinth: 'Column block, right 4', suffix: 'right_4' },
  ];
  for (const { col, plinth, suffix } of colPairs) {
    const colSolid = getSolid(col);
    const plinthSolid = getSolid(plinth);
    replacedSolidNames.push(colSolid.name, plinthSolid.name);

    registerMesh(
      new THREE.CylinderGeometry(plinthSolid.size[0] / 2, plinthSolid.size[0] / 2, plinthSolid.size[1], 20),
      frameMat,
      `pillars_sample_plinth_${suffix}`,
      plinthSolid.centre[0],
      plinthSolid.centre[1],
      plinthSolid.centre[2],
    );
    registerMesh(
      new THREE.CylinderGeometry(colSolid.size[0] / 2, colSolid.size[0] / 2, colSolid.size[1], 20),
      columnMat,
      `pillars_sample_column_${suffix}`,
      colSolid.centre[0],
      colSolid.centre[1],
      colSolid.centre[2],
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
    areaId: '4',
    unit: 'pillars',
    sample: true,
    replacedSolidNames,
    metrics: { triangles, drawCalls },
  };

  return {
    unit: 'pillars',
    areaId: '4',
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
