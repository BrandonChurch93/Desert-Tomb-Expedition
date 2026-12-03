// Phase 3 Review stop 1 sightline sample for Area 5 (bridge — The blade bridge).
// Builds every part visible in straight-line sight looking back from the gallery through the keyroom doorway:
//   - Far stone ledge (weathered sandstone deck, coping lip, shaft face, and floor oil channel)
//   - Carved doorway frame on the far wall (warm sandstone masonry, gilded surround jambs/lintel,
//     embossed sun disc, and flanking painted gilded pillars)
//   - Weathered stone bridge span (5 individual scratch-marked pale sandstone slabs in raised/level position)
//   - Near stone ledge and side chamber walls visible across the span
// Positioned strictly to world/layout.json Area 5 coordinates.
// Deterministic (seeded RNG only, zero Math.random, zero wall clock, zero external URLs).

import * as THREE from 'three';
import { LAYOUT_AREAS, type LayoutArea, type LayoutSolid } from '../../colliders';
import { hashInts, hashString, mix32 } from '../../../core/random';

export interface BridgeSampleResult {
  unit: 'bridge';
  areaId: '5';
  group: THREE.Group;
  meshes: THREE.Mesh[];
  replacedSolidNames: string[];
  triangles: number;
  drawCalls: number;
  dispose: () => void;
}

const BRIDGE_AREA: LayoutArea = (() => {
  const area = LAYOUT_AREAS.find((a) => a.unit === 'bridge');
  if (!area) throw new Error('bridge area missing from world/layout.json');
  return area;
})();

function getSolid(name: string): LayoutSolid {
  const s = BRIDGE_AREA.solids.find((item) => item.name === name);
  if (!s) throw new Error(`bridge solid "${name}" missing from world/layout.json`);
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

/** Weathered pale sandstone with long blade-swing scratch marks across the bridge deck. */
function makeBridgeSpanTextures(seed: number): {
  map: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
} {
  const w = 256;
  const h = 256;
  const albedo = new Uint8Array(w * h * 4);
  const bump = new Uint8Array(w * h * 4);
  const salt = hashString('bridge.span.stone');

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const grain = sampleTileNoise(seed, salt, u, v, 20);
      const fine = sampleTileNoise(seed, salt + 19, u, v, 64);

      // Transverse curved/straight scratch arcs from swinging bronze blades
      const scratchLine1 = Math.abs(v - 0.28 - 0.03 * Math.sin(u * Math.PI)) < 0.014 ? 1 : 0;
      const scratchLine2 = Math.abs(v - 0.64 + 0.025 * Math.sin(u * Math.PI)) < 0.011 ? 1 : 0;
      const scratch = Math.max(scratchLine1, scratchLine2) * (fine > 0.35 ? 1 : 0);

      let r = 188 + (grain - 0.5) * 28 + (fine - 0.5) * 14 + scratch * 26;
      let g = 164 + (grain - 0.5) * 24 + (fine - 0.5) * 12 + scratch * 22;
      let b = 122 + (grain - 0.5) * 18 + (fine - 0.5) * 10 + scratch * 18;

      // Darkened weathered edges along the sides of the slab
      const edgeDark = u < 0.08 || u > 0.92 ? 0.84 : 1.0;
      r *= edgeDark;
      g *= edgeDark;
      b *= edgeDark;

      const idx = (y * w + x) * 4;
      albedo[idx] = clampByte(r);
      albedo[idx + 1] = clampByte(g);
      albedo[idx + 2] = clampByte(b);
      albedo[idx + 3] = 255;

      const bVal = clampByte((0.62 + (grain - 0.5) * 0.24 - scratch * 0.32) * 255);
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

/** Warm coursed sandstone blocks for the bridge chamber ledges and walls. */
function makeWarmSandstoneWallTextures(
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
  const cols = 4;
  const rows = 6;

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
      const grain = sampleTileNoise(seed, salt + 11, u, v, 24);

      let r: number;
      let g: number;
      let b: number;
      let hVal: number;

      if (mortar) {
        r = 78 + grain * 18;
        g = 62 + grain * 14;
        b = 44 + grain * 10;
        hVal = 0.18;
      } else {
        const shift = (blockTone - 0.5) * 28;
        r = 166 + shift + (grain - 0.5) * 24;
        g = 132 + shift * 0.85 + (grain - 0.5) * 20;
        b = 88 + shift * 0.65 + (grain - 0.5) * 16;
        hVal = 0.62 + (grain - 0.5) * 0.28;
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

/** Painted gilded pillar wrap with bold bands of red, blue, green and gold chevron pattern. */
function makeGildedPillarTexture(seed: number): THREE.DataTexture {
  const w = 256;
  const h = 256;
  const data = new Uint8Array(w * h * 4);
  const salt = hashString('bridge.pillar.gilded');

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const n = sampleTileNoise(seed, salt, u, v, 32);

      // Default hammered gold shaft
      let r = 224 - n * 28;
      let g = 176 - n * 24;
      let b = 56 - n * 16;

      // Top and base painted chevron/diamond bands
      if ((v > 0.08 && v < 0.18) || (v > 0.82 && v < 0.92)) {
        const chev = Math.abs(((u * 8) % 1) * 2 - 1);
        const bandV = v < 0.5 ? (v - 0.08) / 0.1 : (v - 0.82) / 0.1;
        if (Math.abs(bandV - chev) < 0.25) {
          // Deep lapis blue
          r = 26 + n * 16;
          g = 52 + n * 20;
          b = 104 + n * 24;
        } else if (bandV > 0.5) {
          // Carnelian red
          r = 152 - n * 22;
          g = 42 - n * 10;
          b = 30 - n * 8;
        } else {
          // Malachite green
          r = 38 + n * 14;
          g = 102 + n * 18;
          b = 76 + n * 16;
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
 * Builds the deterministic Phase 3 Review stop 1 sightline geometry for Area 5 (bridge).
 * Every mesh is staging in code, a stand-in (`userData.standin = true`), positioned strictly from `world/layout.json`.
 */
export function buildBridgeSample(seed = 1): BridgeSampleResult {
  const group = new THREE.Group();
  group.name = 'bridge_sample';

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
      areaId: '5',
      unit: 'bridge',
      sample: true,
    };
    group.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  // --- Materials ---
  const spanTex = makeBridgeSpanTextures(seed);
  disposables.push(spanTex.map, spanTex.bumpMap);
  const spanMat = new THREE.MeshStandardMaterial({
    map: spanTex.map,
    bumpMap: spanTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.84,
    metalness: 0.04,
  });

  const ledgeTex = makeWarmSandstoneWallTextures(seed, 'bridge.ledge', 2, 4);
  disposables.push(ledgeTex.map, ledgeTex.bumpMap);
  const ledgeMat = new THREE.MeshStandardMaterial({
    map: ledgeTex.map,
    bumpMap: ledgeTex.bumpMap,
    bumpScale: 0.024,
    roughness: 0.88,
    metalness: 0.04,
  });

  const wallTex = makeWarmSandstoneWallTextures(seed ^ 0x3b71, 'bridge.wall', 3, 4);
  disposables.push(wallTex.map, wallTex.bumpMap);
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex.map,
    bumpMap: wallTex.bumpMap,
    bumpScale: 0.026,
    roughness: 0.9,
    metalness: 0.03,
  });

  const goldSurroundMat = new THREE.MeshStandardMaterial({
    color: 0xe2b23c,
    roughness: 0.28,
    metalness: 0.9,
  });

  const pillarTex = makeGildedPillarTexture(seed);
  disposables.push(pillarTex);
  const pillarMat = new THREE.MeshStandardMaterial({
    map: pillarTex,
    roughness: 0.34,
    metalness: 0.78,
  });

  const oilChannelMat = new THREE.MeshStandardMaterial({
    color: 0x241e18,
    roughness: 0.92,
    metalness: 0.05,
  });

  disposables.push(spanMat, ledgeMat, wallMat, goldSurroundMat, pillarMat, oilChannelMat);

  // --- 1. Far stone ledge & oil channel ---
  const farLedge = getSolid('Far ledge');
  replacedSolidNames.push(farLedge.name);
  registerMesh(
    new THREE.BoxGeometry(farLedge.size[0], farLedge.size[1] - 0.14, farLedge.size[2]),
    ledgeMat,
    'bridge_sample_far_ledge_body',
    farLedge.centre[0],
    farLedge.centre[1] - 0.07,
    farLedge.centre[2],
  );
  // Beveled sandstone deck coping on top of the far ledge (top face at y = -3.5)
  registerMesh(
    new THREE.BoxGeometry(farLedge.size[0], 0.14, farLedge.size[2] + 0.06),
    spanMat,
    'bridge_sample_far_ledge_coping',
    farLedge.centre[0],
    farLedge.centre[1] + farLedge.size[1] / 2 - 0.07,
    farLedge.centre[2] + 0.03,
  );

  const oilChannel = getSolid('Oil channel in the far ledge floor, to the right bowl');
  replacedSolidNames.push(oilChannel.name);
  registerMesh(
    new THREE.BoxGeometry(oilChannel.size[0], oilChannel.size[1], oilChannel.size[2]),
    oilChannelMat,
    'bridge_sample_far_ledge_oil_channel',
    oilChannel.centre[0],
    oilChannel.centre[1],
    oilChannel.centre[2],
  );

  // Near stone ledge (visible across the bridge span)
  const nearLedge = getSolid('Near ledge');
  replacedSolidNames.push(nearLedge.name);
  registerMesh(
    new THREE.BoxGeometry(nearLedge.size[0], nearLedge.size[1], nearLedge.size[2]),
    ledgeMat,
    'bridge_sample_near_ledge',
    nearLedge.centre[0],
    nearLedge.centre[1],
    nearLedge.centre[2],
  );

  // Side walls framing the bridge shaft
  const leftWall = getSolid('Bridge chamber left wall');
  const rightWall = getSolid('Bridge chamber right wall');
  replacedSolidNames.push(leftWall.name, rightWall.name);
  registerMesh(
    new THREE.BoxGeometry(leftWall.size[0], leftWall.size[1], leftWall.size[2]),
    wallMat,
    'bridge_sample_left_wall',
    leftWall.centre[0],
    leftWall.centre[1],
    leftWall.centre[2],
  );
  registerMesh(
    new THREE.BoxGeometry(rightWall.size[0], rightWall.size[1], rightWall.size[2]),
    wallMat,
    'bridge_sample_right_wall',
    rightWall.centre[0],
    rightWall.centre[1],
    rightWall.centre[2],
  );

  // --- 2. Carved doorway frame on the bridge far wall ---
  const farWallNames = [
    'Bridge chamber far wall, part left of opening 1',
    'Bridge chamber far wall, part over opening 1',
    'Bridge chamber far wall, part right of the openings',
  ];
  for (let i = 0; i < farWallNames.length; i++) {
    const s = getSolid(farWallNames[i]);
    replacedSolidNames.push(s.name);
    registerMesh(
      new THREE.BoxGeometry(s.size[0], s.size[1], s.size[2]),
      wallMat,
      `bridge_sample_far_wall_${i}`,
      s.centre[0],
      s.centre[1],
      s.centre[2],
    );
  }

  const surroundNames = [
    'Gilded surround of the far doorway, left',
    'Gilded surround of the far doorway, right',
    'Gilded surround of the far doorway, top',
  ];
  for (let i = 0; i < surroundNames.length; i++) {
    const s = getSolid(surroundNames[i]);
    replacedSolidNames.push(s.name);
    registerMesh(
      new THREE.BoxGeometry(s.size[0], s.size[1], s.size[2]),
      goldSurroundMat,
      `bridge_sample_door_surround_${i}`,
      s.centre[0],
      s.centre[1],
      s.centre[2],
    );
  }

  const sunDisc = getSolid('Sun disc above the far doorway');
  replacedSolidNames.push(sunDisc.name);
  registerMesh(
    new THREE.CylinderGeometry(sunDisc.size[0] / 2, sunDisc.size[0] / 2, sunDisc.size[2], 24),
    goldSurroundMat,
    'bridge_sample_door_sun_disc',
    sunDisc.centre[0],
    sunDisc.centre[1],
    sunDisc.centre[2],
    Math.PI / 2,
    0,
    0,
  );

  const leftPillar = getSolid('Painted gilded pillar, left of the far door');
  const rightPillar = getSolid('Painted gilded pillar, right of the far door');
  replacedSolidNames.push(leftPillar.name, rightPillar.name);
  registerMesh(
    new THREE.CylinderGeometry(leftPillar.size[0] / 2, leftPillar.size[0] / 2, leftPillar.size[1], 20),
    pillarMat,
    'bridge_sample_pillar_left',
    leftPillar.centre[0],
    leftPillar.centre[1],
    leftPillar.centre[2],
  );
  registerMesh(
    new THREE.CylinderGeometry(rightPillar.size[0] / 2, rightPillar.size[0] / 2, rightPillar.size[1], 20),
    pillarMat,
    'bridge_sample_pillar_right',
    rightPillar.centre[0],
    rightPillar.centre[1],
    rightPillar.centre[2],
  );

  // --- 3. Weathered stone bridge span (5 individual slabs in raised/level position) ---
  // In Review stop 1 the walker has already crossed the bridge into the gallery, so the span sits level
  // at its `shown` coordinates from world/layout.json: centre [0, -3.7, -59.75], size [1.6, 0.4, 7.5].
  const bridgeSolid = getSolid('Stone bridge, no rails');
  replacedSolidNames.push(bridgeSolid.name);
  const spanWidth = bridgeSolid.size[0]; // 1.6
  const spanThick = bridgeSolid.size[1]; // 0.4
  const spanLen = bridgeSolid.size[2]; // 7.5
  const spanCenterY = -3.7;
  const spanCenterZ = -59.75;
  const slabCount = 5;
  const gap = 0.03;
  const slabLen = (spanLen - gap * (slabCount - 1)) / slabCount;
  const zStart = spanCenterZ - spanLen / 2;

  for (let i = 0; i < slabCount; i++) {
    const slabZ = zStart + slabLen / 2 + i * (slabLen + gap);
    // Tiny deterministic vertical/roll weathering offset per slab (< 4 mm)
    const jitter = ((mix32(hashInts(seed, hashString('bridge.slab'), i)) & 255) / 255 - 0.5) * 0.008;
    registerMesh(
      new THREE.BoxGeometry(spanWidth, spanThick, slabLen),
      spanMat,
      `bridge_sample_span_slab_${i}`,
      0,
      spanCenterY + jitter,
      slabZ,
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
    areaId: '5',
    unit: 'bridge',
    sample: true,
    replacedSolidNames,
    metrics: { triangles, drawCalls },
  };

  return {
    unit: 'bridge',
    areaId: '5',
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
