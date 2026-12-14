// Loader for the four in-work gold king statues in Area 7 (The gallery of kings):
// - King 7 (right 1, origin/agent/king7-mpfb @ ed6309d, stand-in)
// - King 6 (left 2, origin/agent/king6-mpfb @ 1e65f4e, stand-in)
// - King 2 (right 2, origin/agent/king2-mpfb @ a5c94bc, stand-in)
// - King 3 (left 3, origin/agent/king3-mpfb @ de37ed9, stand-in; leaning by KING3_DRAMATIC_LEAN in ./spec.ts)
//
// Uses the unified Gallery lighting law (src/world/gallery/lighting.ts):
// - Each king's per-torch RGBM-pow4 fire sheets are summed into one HalfFloat sheet when lit torches change.
// - Each king is registered as a gold target in GalleryEnvCapture (per-gold local capture at film tier;
//   zone fallback at rough/headset).
// - Zero constant floor; normalScale and reflection gains come from config/look.json.

import * as THREE from 'three';
import { isPartStandIn } from '../../../parts/register';
import {
  applyGalleryKingClamp,
  GALLERY_PLINTH_GRID,
  seatKingOnPlinth,
  type GallerySeatResult,
} from '../polish';

/** Keeps what the seating found for each king where a still's page can read it (window.__DTE_GALLERY_KING_SEATS__). */
function reportSeat(id: string, root: THREE.Object3D): void {
  if (typeof window === 'undefined') return;
  const w = window as unknown as { __DTE_GALLERY_KING_SEATS__?: Record<string, unknown> };
  w.__DTE_GALLERY_KING_SEATS__ = { ...(w.__DTE_GALLERY_KING_SEATS__ ?? {}), [id]: root.userData.seat };
  const seat = root.userData.seat as { movedM: readonly [number, number]; wider: boolean } | null;
  if (seat && (seat.movedM[0] !== 0 || seat.movedM[1] !== 0)) {
    console.info(`[gallery.kings] seated ${id}: moved ${seat.movedM[0].toFixed(3)}, ${seat.movedM[1].toFixed(3)} m${seat.wider ? ' (foot wider than the top: centred)' : ''}`);
  }
}
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  applyGalleryFireLight,
  computeBakeTint,
  createGalleryLightUniforms,
  GALLERY_LIGHTING_CONFIG,
  type GalleryEnvCapture,
  type GalleryLightUniforms,
} from '../lighting';
import {
  KING_NORMAL_SCALE,
  KING_UNLIT_CLEAR_COLOR,
  KING_UNLIT_EMISSIVE_FLOOR,
  applyKingSatinGold,
  isKingEscapeMode,
  kingTuneForSlot,
  kingUnlitShare,
} from './surface';
import { registerKingLod } from './lod';
import { KING3_DRAMATIC_LEAN, KING3_RUBBLE, king3GravelChips, king3RubbleBlocks } from './spec';
import { GALLERY_KING_X, GALLERY_KING_Y, GALLERY_KING_Z } from '../spec';
import { torchFlicker } from '../architecture/loader';

const DEG2RAD = Math.PI / 180;

export const KINGS_BASE_URL = '/assets/gallery/kings';
export const KING_FIRE_BAKE_LAMP_COLOR: readonly [number, number, number] = [1.0, 0.5, 0.15];

export interface KingFireSheetSpec {
  readonly file: string;
  readonly metaFile: string;
  /** Index in the gallery's 16 torches (left 2..9 = 0..7, right 2..9 = 8..15). */
  readonly torchIndex: number;
}

export interface InWorkKingSpec {
  readonly id:
    | 'king7'
    | 'king6'
    | 'king2'
    | 'king3'
    | 'king4'
    | 'king8'
    | 'king5'
    | 'king6_left5'
    | 'king5_left6'
    | 'king3_left7'
    | 'king4_left8'
    | 'king7_right5'
    | 'king2_right6'
    | 'king8_right7'
    | 'king3_right8';
  readonly slot:
    | 'right_1'
    | 'left_2'
    | 'right_2'
    | 'left_3'
    | 'left_4'
    | 'right_3'
    | 'right_4'
    | 'left_5'
    | 'left_6'
    | 'left_7'
    | 'left_8'
    | 'right_5'
    | 'right_6'
    | 'right_7'
    | 'right_8';
  readonly label: string;
  readonly sourceBranch: string;
  readonly sourceCommit: string;
  readonly glb: string;
  /** Optional rough-tier decimated GLB for distance-switched LOD (Trial 149). */
  readonly roughGlb?: string;
  /** [switchToFullM, switchToLowM] hysteresis band in meters for rough-tier LOD. */
  readonly lodSwitchM?: readonly [number, number];
  readonly albedo: string;
  readonly normal: string;
  readonly orm: string;
  readonly fireSheets: readonly KingFireSheetSpec[];
  readonly captureCenter: readonly [number, number, number];
  /** World-space [minX, maxX, minY, maxY, minZ, maxZ] box used to hide this king's code-staging stand-in. */
  readonly stagingClipBox: readonly [number, number, number, number, number, number];
  /** True when the GLB is in local origin-at-soles space (+Z forward) rather than baked world coords. */
  readonly localOriginPlacement?: {
    readonly base: readonly [number, number, number];
    readonly turnYDeg: number;
    readonly tiltZDeg: number;
    /** Lean toward the figure's own +z (after the turn: toward the aisle for a left-side king), degrees. */
    readonly tiltXDeg?: number;
    readonly offsetM: readonly [number, number, number];
  };
}

export interface FarBayKingCloneSpec {
  readonly id: InWorkKingSpec['id'];
  readonly sourceId: 'king7' | 'king6' | 'king2' | 'king3' | 'king4' | 'king8' | 'king5';
  readonly slot: InWorkKingSpec['slot'];
  readonly label: string;
  readonly captureCenter: readonly [number, number, number];
  readonly stagingClipBox: readonly [number, number, number, number, number, number];
  /** Exact torchIndex remapping per fireSheet index of the source king. */
  readonly fireTorchIndices: readonly number[];
  /** World-space Z shift for same-side world-baked GLBs (when localOriginPlacement is absent). */
  readonly worldTranslateZ?: number;
  /** Explicit placement for local-origin GLBs (king3, king4, king5). */
  readonly localOriginPlacement?: InWorkKingSpec['localOriginPlacement'];
}

/**
 * Far-bay real MPFB king placements (bays 5..8, left and right), reusing our 7 loaded MPFB king
 * meshes and textures so every single one of the 16 bays holds a real sculpted golden king.
 *
 * Full 16-bay design layout (no identical king adjacent along a row or directly across the aisle):
 *   Left  1..8: 1, 6, 3, 4 | 6, 5, 3, 4
 *   Right 1..8: 7, 2, 8, 5 | 7, 2, 8, 3
 */
export const FAR_BAY_KING_CLONES: readonly FarBayKingCloneSpec[] = [
  {
    id: 'king6_left5',
    sourceId: 'king6',
    slot: 'left_5',
    label: 'Gold king, left 5: King 6 (far bay reuse)',
    captureCenter: [-3.7, -1.05, GALLERY_KING_Z[4]!],
    stagingClipBox: [-4.45, -3.05, -2.85, 0.9, GALLERY_KING_Z[4]! - 0.7, GALLERY_KING_Z[4]! + 0.7],
    fireTorchIndices: [3, 4],
    worldTranslateZ: GALLERY_KING_Z[4]! - GALLERY_KING_Z[1]!,
  },
  {
    id: 'king5_left6',
    sourceId: 'king5',
    slot: 'left_6',
    label: 'Gold king, left 6: King 5 (far bay reuse)',
    captureCenter: [-3.7, -1.05, GALLERY_KING_Z[5]!],
    stagingClipBox: [-4.45, -3.05, -2.85, 0.9, GALLERY_KING_Z[5]! - 0.7, GALLERY_KING_Z[5]! + 0.7],
    fireTorchIndices: [5, 4, 13, 12],
    localOriginPlacement: {
      base: [-GALLERY_KING_X, GALLERY_KING_Y - 1.75, GALLERY_KING_Z[5]!],
      turnYDeg: 90,
      tiltZDeg: 0,
      offsetM: [0, 0, 0],
    },
  },
  {
    id: 'king3_left7',
    sourceId: 'king3',
    slot: 'left_7',
    label: 'Gold king, left 7: King 3 (far bay reuse, upright)',
    captureCenter: [-3.7, -1.05, GALLERY_KING_Z[6]!],
    stagingClipBox: [-4.45, -3.05, -2.85, 0.9, GALLERY_KING_Z[6]! - 0.7, GALLERY_KING_Z[6]! + 0.7],
    fireTorchIndices: [5, 6, 13, 14],
    localOriginPlacement: {
      base: [-GALLERY_KING_X, GALLERY_KING_Y - 1.75, GALLERY_KING_Z[6]!],
      turnYDeg: 90,
      tiltZDeg: 0,
      offsetM: [0, 0, 0],
    },
  },
  {
    id: 'king4_left8',
    sourceId: 'king4',
    slot: 'left_8',
    label: 'Gold king, left 8: King 4 (far bay reuse)',
    captureCenter: [-3.7, -1.05, GALLERY_KING_Z[7]!],
    stagingClipBox: [-4.45, -3.05, -2.85, 0.9, GALLERY_KING_Z[7]! - 0.7, GALLERY_KING_Z[7]! + 0.7],
    fireTorchIndices: [6, 7, 14, 15],
    localOriginPlacement: {
      base: [-GALLERY_KING_X, GALLERY_KING_Y - 1.75, GALLERY_KING_Z[7]!],
      turnYDeg: 90,
      tiltZDeg: 0,
      offsetM: [0, 0, 0],
    },
  },
  {
    id: 'king7_right5',
    sourceId: 'king7',
    slot: 'right_5',
    label: 'Gold king, right 5: King 7 (far bay reuse)',
    captureCenter: [3.7, -1.05, GALLERY_KING_Z[4]!],
    stagingClipBox: [3.05, 4.45, -2.85, 0.9, GALLERY_KING_Z[4]! - 0.7, GALLERY_KING_Z[4]! + 0.7],
    fireTorchIndices: [4, 12],
    worldTranslateZ: GALLERY_KING_Z[4]! - GALLERY_KING_Z[0]!,
  },
  {
    id: 'king2_right6',
    sourceId: 'king2',
    slot: 'right_6',
    label: 'Gold king, right 6: King 2 (far bay reuse)',
    captureCenter: [3.7, -1.05, GALLERY_KING_Z[5]!],
    stagingClipBox: [3.05, 4.45, -2.85, 0.9, GALLERY_KING_Z[5]! - 0.7, GALLERY_KING_Z[5]! + 0.7],
    fireTorchIndices: [12, 13],
    worldTranslateZ: GALLERY_KING_Z[5]! - GALLERY_KING_Z[1]!,
  },
  {
    id: 'king8_right7',
    sourceId: 'king8',
    slot: 'right_7',
    label: 'Gold king, right 7: King 8 (far bay reuse)',
    captureCenter: [3.7, -1.05, GALLERY_KING_Z[6]!],
    stagingClipBox: [3.05, 4.45, -2.85, 0.9, GALLERY_KING_Z[6]! - 0.7, GALLERY_KING_Z[6]! + 0.7],
    fireTorchIndices: [5, 6, 13, 14],
    worldTranslateZ: GALLERY_KING_Z[6]! - GALLERY_KING_Z[2]!,
  },
  {
    id: 'king3_right8',
    sourceId: 'king3',
    slot: 'right_8',
    label: 'Gold king, right 8: King 3 (far bay reuse, upright)',
    captureCenter: [3.7, -1.05, GALLERY_KING_Z[7]!],
    stagingClipBox: [3.05, 4.45, -2.85, 0.9, GALLERY_KING_Z[7]! - 0.7, GALLERY_KING_Z[7]! + 0.7],
    fireTorchIndices: [15, 14, 7, 6],
    localOriginPlacement: {
      base: [GALLERY_KING_X, GALLERY_KING_Y - 1.75, GALLERY_KING_Z[7]!],
      turnYDeg: -90,
      tiltZDeg: 0,
      offsetM: [0, 0, 0],
    },
  },
];

export const IN_WORK_KINGS: readonly InWorkKingSpec[] = [
  {
    id: 'king7',
    slot: 'right_1',
    label: 'Gold king, right 1: King 7 (stand-in)',
    sourceBranch: 'origin/agent/king7-mpfb',
    sourceCommit: '9815250',
    glb: 'king7/king7.glb',
    roughGlb: 'king7/king7_rough.glb',
    lodSwitchM: [10.0, 11.5],
    albedo: 'king7/king7_albedo.png',
    normal: 'king7/king7_normal.png',
    orm: 'king7/king7_orm.png',
    fireSheets: [
      { file: 'king7/king7_fires_left2.png', metaFile: 'king7/king7_fires_left2.json', torchIndex: 0 },
      { file: 'king7/king7_fires_right2.png', metaFile: 'king7/king7_fires_right2.json', torchIndex: 8 },
    ],
    captureCenter: [3.7, -1.05, -75.4],
    stagingClipBox: [3.05, 4.45, -2.85, 0.9, -76.1, -74.7],
  },
  {
    id: 'king6',
    slot: 'left_2',
    label: 'Gold king, left 2: King 6 (stand-in)',
    sourceBranch: 'origin/agent/king6-mpfb',
    sourceCommit: '1e65f4e',
    glb: 'king6/king6.glb',
    albedo: 'king6/king6_albedo.png',
    normal: 'king6/king6_normal.png',
    orm: 'king6/king6_orm.png',
    fireSheets: [
      { file: 'king6/king6_fires_left2.png', metaFile: 'king6/king6_fires_left2.json', torchIndex: 0 },
      { file: 'king6/king6_fires_left3.png', metaFile: 'king6/king6_fires_left3.json', torchIndex: 1 },
    ],
    captureCenter: [-3.7, -1.05, -78.9],
    stagingClipBox: [-4.45, -3.05, -2.85, 0.9, -79.6, -78.2],
  },
  {
    id: 'king2',
    slot: 'right_2',
    label: 'Gold king, right 2: King 2 (stand-in)',
    sourceBranch: 'origin/agent/king2-mpfb',
    sourceCommit: '65ce467',
    glb: 'king2/king2.glb',
    albedo: 'king2/king2_albedo.png',
    normal: 'king2/king2_normal.png',
    orm: 'king2/king2_orm.png',
    fireSheets: [
      { file: 'king2/king2_fire_right2.png', metaFile: 'king2/king2_fire_right2.json', torchIndex: 8 },
      { file: 'king2/king2_fire_right3.png', metaFile: 'king2/king2_fire_right3.json', torchIndex: 9 },
    ],
    captureCenter: [3.7, -1.05, -78.9],
    stagingClipBox: [3.05, 4.45, -2.85, 0.9, -79.6, -78.2],
  },
  {
    id: 'king3',
    slot: 'left_3',
    label: 'Gold king, left 3: King 3 (stand-in, leaning)',
    sourceBranch: 'origin/agent/king3-mpfb',
    sourceCommit: 'de37ed9',
    glb: 'king3/king3.glb',
    albedo: 'king3/maps/king3_albedo.png',
    normal: 'king3/maps/king3_normal.png',
    orm: 'king3/maps/king3_orm.png',
    fireSheets: [
      { file: 'king3/fires_left_3.png', metaFile: 'king3/fires_left_3.json', torchIndex: 1 },
      { file: 'king3/fires_left_4.png', metaFile: 'king3/fires_left_4.json', torchIndex: 2 },
      { file: 'king3/fires_right_3.png', metaFile: 'king3/fires_right_3.json', torchIndex: 9 },
      { file: 'king3/fires_right_4.png', metaFile: 'king3/fires_right_4.json', torchIndex: 10 },
    ],
    captureCenter: [-3.7, -1.05, -82.25],
    stagingClipBox: [-4.55, -2.95, -2.85, 0.9, -83.4, -80.9],
    localOriginPlacement: {
      base: [-GALLERY_KING_X, GALLERY_KING_Y - 1.75, GALLERY_KING_Z[2]!],
      turnYDeg: 90,
      tiltZDeg: KING3_DRAMATIC_LEAN.forwardDeg,
      tiltXDeg: KING3_DRAMATIC_LEAN.inwardDeg,
      offsetM: KING3_DRAMATIC_LEAN.offsetM,
    },
  },
  {
    id: 'king4',
    slot: 'left_4',
    label: 'Gold king, left 4: King 4 (stand-in)',
    sourceBranch: 'origin/agent/king4-mpfb',
    sourceCommit: 'dd85b59',
    glb: 'king4/king4.glb',
    albedo: 'king4/maps/king4_albedo.png',
    normal: 'king4/maps/king4_normal.png',
    orm: 'king4/maps/king4_orm.png',
    fireSheets: [
      { file: 'king4/fires_left_4.png', metaFile: 'king4/fires_left_4.json', torchIndex: 2 },
      { file: 'king4/fires_left_5.png', metaFile: 'king4/fires_left_5.json', torchIndex: 3 },
      { file: 'king4/fires_right_4.png', metaFile: 'king4/fires_right_4.json', torchIndex: 10 },
      { file: 'king4/fires_right_5.png', metaFile: 'king4/fires_right_5.json', torchIndex: 11 },
    ],
    captureCenter: [-3.7, -1.05, -85.9],
    stagingClipBox: [-4.45, -3.05, -2.85, 0.9, -86.6, -85.2],
    localOriginPlacement: {
      base: [-GALLERY_KING_X, GALLERY_KING_Y - 1.75, GALLERY_KING_Z[3]!],
      turnYDeg: 90,
      tiltZDeg: 0,
      offsetM: [0, 0, 0],
    },
  },
  {
    id: 'king8',
    slot: 'right_3',
    label: 'Gold king, right 3: King 8 (stand-in)',
    sourceBranch: 'origin/agent/king8-mpfb',
    sourceCommit: '7062ae9',
    glb: 'king8/king8.glb',
    albedo: 'king8/king8_albedo.png',
    normal: 'king8/king8_normal.png',
    orm: 'king8/king8_orm.png',
    fireSheets: [
      { file: 'king8/king8_fires_left3.png', metaFile: 'king8/king8_fires_left3.json', torchIndex: 1 },
      { file: 'king8/king8_fires_left4.png', metaFile: 'king8/king8_fires_left4.json', torchIndex: 2 },
      { file: 'king8/king8_fires_right3.png', metaFile: 'king8/king8_fires_right3.json', torchIndex: 9 },
      { file: 'king8/king8_fires_right4.png', metaFile: 'king8/king8_fires_right4.json', torchIndex: 10 },
    ],
    captureCenter: [3.7, -1.05, -82.4],
    stagingClipBox: [3.05, 4.45, -2.85, 0.9, -83.1, -81.7],
  },
  {
    id: 'king5',
    slot: 'right_4',
    label: 'Gold king, right 4: King 5 (T-E, first/leftmost figure)',
    sourceBranch: 'origin/agent/king5-mpfb',
    sourceCommit: '91bca6b',
    glb: 'king5/king5.glb',
    albedo: 'king5/maps/king5_albedo.png',
    normal: 'king5/maps/king5_normal.png',
    orm: 'king5/maps/king5_orm.png',
    fireSheets: [
      { file: 'king5/fires_right_4.png', metaFile: 'king5/fires_right_4.json', torchIndex: 10 },
      { file: 'king5/fires_right_5.png', metaFile: 'king5/fires_right_5.json', torchIndex: 11 },
      { file: 'king5/fires_left_4.png', metaFile: 'king5/fires_left_4.json', torchIndex: 2 },
      { file: 'king5/fires_left_5.png', metaFile: 'king5/fires_left_5.json', torchIndex: 3 },
    ],
    captureCenter: [3.7, -1.05, -85.9],
    stagingClipBox: [3.05, 4.45, -2.85, 0.9, -86.6, -85.2],
    localOriginPlacement: {
      base: [GALLERY_KING_X, GALLERY_KING_Y - 1.75, GALLERY_KING_Z[3]!],
      turnYDeg: -90,
      tiltZDeg: 0,
      offsetM: [0, 0, 0],
    },
  },
];

const SUM_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}`;

const SUM_FRAGMENT = `
uniform sampler2D tLayer;
uniform float uScale;
varying vec2 vUv;
void main() {
  vec4 t = texture2D( tLayer, vUv );
  float a2 = t.a * t.a;
  gl_FragColor = vec4( t.rgb * a2 * a2 * uScale, 1.0 );
}`;

async function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
): Promise<THREE.Texture> {
  const tex = await loader.loadAsync(url);
  tex.colorSpace = colorSpace;
  tex.flipY = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export interface LoadedGalleryKing {
  readonly spec: InWorkKingSpec;
  readonly root: THREE.Object3D;
  readonly material: THREE.MeshStandardMaterial;
  readonly uniforms: GalleryLightUniforms;
  readonly setLitTorches: (litFlags: readonly boolean[], timeS: number) => void;
  readonly dispose: () => void;
}

export interface LoadedGalleryKings {
  readonly group: THREE.Group;
  readonly kings: readonly LoadedGalleryKing[];
  readonly setLitTorches: (litFlags: readonly boolean[], timeS?: number) => void;
  readonly dispose: () => void;
}

export interface LoadGalleryKingsOptions {
  readonly baseUrl?: string;
  readonly lit?: readonly boolean[];
  readonly envCapture?: GalleryEnvCapture;
}

/**
 * Hides the code-staging stand-in blocks for the loaded king slots via chained world-space
 * fragment discard on `gallery_kings_*` meshes, leaving all other staging kings intact.
 */
export function hideLoadedKingsStaging(
  stagingMeshes: readonly THREE.Mesh[],
  loadedSpecs: readonly InWorkKingSpec[],
): void {
  if (loadedSpecs.length === 0) return;

  // When all 15 non-King-1 bays (near 7 + far 8) are loaded with real MPFB kings
  // (King 1 is hidden by hideBay1CodeStaging), hide every staging king mesh outright.
  if (loadedSpecs.length >= IN_WORK_KINGS.length + FAR_BAY_KING_CLONES.length) {
    for (const mesh of stagingMeshes) {
      if (mesh.name.startsWith('gallery_kings_')) {
        mesh.visible = false;
      }
    }
    return;
  }

  const clipExpr = loadedSpecs
    .map((spec, i) => {
      const [minX, maxX, minY, maxY, minZ, maxZ] = spec.stagingClipBox;
      return `bool inLoadedKing${i} = vKingsClipWorldPos.x >= ${minX.toFixed(3)} && vKingsClipWorldPos.x <= ${maxX.toFixed(3)} && vKingsClipWorldPos.y >= ${minY.toFixed(3)} && vKingsClipWorldPos.y <= ${maxY.toFixed(3)} && vKingsClipWorldPos.z >= ${minZ.toFixed(3)} && vKingsClipWorldPos.z <= ${maxZ.toFixed(3)};`;
    })
    .join('\n');
  const anyHit = loadedSpecs.map((_, i) => `inLoadedKing${i}`).join(' || ');

  const patched = new Set<THREE.Material>();
  for (const mesh of stagingMeshes) {
    if (!mesh.name.startsWith('gallery_kings_')) continue;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat || patched.has(mat)) continue;
      patched.add(mat);
      const prevCompile = mat.onBeforeCompile;
      const prevKey = mat.customProgramCacheKey?.() ?? mat.type;
      mat.customProgramCacheKey = () => `${prevKey}_hide_kings_${loadedSpecs.map((s) => s.id).join('_')}`;
      mat.onBeforeCompile = (shader, renderer) => {
        if (prevCompile) prevCompile(shader, renderer);
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            varying vec3 vKingsClipWorldPos;`,
          )
          .replace(
            '#include <worldpos_vertex>',
            `#include <worldpos_vertex>
            vKingsClipWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
            varying vec3 vKingsClipWorldPos;`,
          )
          .replace(
            '#include <clipping_planes_fragment>',
            `#include <clipping_planes_fragment>
            ${clipExpr}
            if (${anyHit}) {
              discard;
            }`,
          );
      };
      mat.needsUpdate = true;
    }
  }
}

interface LoadedKingFireLayer {
  readonly torchIndex: number;
  readonly tex: THREE.Texture;
  readonly range: number;
  readonly lampColor: readonly [number, number, number];
}

interface LoadedPrimaryKing extends LoadedGalleryKing {
  readonly shared: {
    readonly albedo: THREE.Texture;
    readonly normal: THREE.Texture;
    readonly orm: THREE.Texture;
    readonly fireLayers: readonly LoadedKingFireLayer[];
    readonly lampColor: readonly [number, number, number];
    readonly lowGeom?: THREE.BufferGeometry;
    readonly lodSwitchM?: readonly [number, number];
  };
}

function buildFarBayKingClone(
  cloneSpec: FarBayKingCloneSpec,
  source: LoadedPrimaryKing,
  envCapture?: GalleryEnvCapture,
): LoadedGalleryKing {
  const disposables: Array<{ dispose(): void }> = [];
  const { albedo, normal, orm, fireLayers, lampColor } = source.shared;

  // Lightweight 256x256 HalfFloat fire-sum target (0.5 MiB) sharing source fire-layer textures
  const sumTarget = new THREE.WebGLRenderTarget(256, 256, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
  });
  sumTarget.texture.colorSpace = THREE.NoColorSpace;
  sumTarget.texture.flipY = false;
  disposables.push(sumTarget);

  const sumScene = new THREE.Scene();
  const sumCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sumGeom = new THREE.PlaneGeometry(2, 2);
  disposables.push(sumGeom);

  const layerMaterials: Array<{ torchIndex: number; range: number; mat: THREE.ShaderMaterial }> = [];
  for (let i = 0; i < fireLayers.length; i++) {
    const fl = fireLayers[i]!;
    const mappedTorchIndex = cloneSpec.fireTorchIndices[i] ?? fl.torchIndex;
    const mat = new THREE.ShaderMaterial({
      uniforms: { tLayer: { value: fl.tex }, uScale: { value: 0 } },
      vertexShader: SUM_VERTEX,
      fragmentShader: SUM_FRAGMENT,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const quad = new THREE.Mesh(sumGeom, mat);
    quad.frustumCulled = false;
    mat.visible = false;
    sumScene.add(quad);
    layerMaterials.push({ torchIndex: mappedTorchIndex, range: fl.range, mat });
    disposables.push(mat);
  }

  let sumDirty = true;
  let hasSummed = false;
  let unlitShare = 0;
  let lastAppliedShare = -1;
  const clearScratch = new THREE.Color();
  const prevClear = new THREE.Color();
  let kingMaterial: THREE.MeshStandardMaterial | null = null;
  const sumLayers = (renderer: THREE.WebGLRenderer): void => {
    const effectiveShare = isKingEscapeMode() ? 0 : unlitShare;
    if (effectiveShare !== lastAppliedShare && kingMaterial) {
      if (effectiveShare <= 0) {
        kingMaterial.emissive.setRGB(0, 0, 0);
      } else {
        kingMaterial.emissive.copy(KING_UNLIT_EMISSIVE_FLOOR).multiplyScalar(effectiveShare);
      }
    }
    if (!sumDirty && effectiveShare === lastAppliedShare) return;
    sumDirty = false;
    lastAppliedShare = effectiveShare;
    hasSummed = true;
    const prevTarget = renderer.getRenderTarget();
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    const prevAutoClear = renderer.autoClear;
    renderer.getClearColor(prevClear);
    const prevAlpha = renderer.getClearAlpha();
    renderer.xr.enabled = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = true;
    renderer.setRenderTarget(sumTarget);
    if (effectiveShare <= 0) {
      renderer.setClearColor(0x000000, 1);
    } else {
      clearScratch.copy(KING_UNLIT_CLEAR_COLOR).multiplyScalar(effectiveShare);
      renderer.setClearColor(clearScratch, 1);
    }
    renderer.clear();
    renderer.render(sumScene, sumCamera);
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClear, prevAlpha);
    renderer.autoClear = prevAutoClear;
    renderer.shadowMap.autoUpdate = prevShadow;
    renderer.xr.enabled = prevXr;
  };

  const uniforms = createGalleryLightUniforms({
    lightTex: sumTarget.texture,
    bakeLampColor: lampColor,
    fixedLightDistances: [
      GALLERY_LIGHTING_CONFIG.torchLiveDistanceM,
      GALLERY_LIGHTING_CONFIG.torchLiveDistanceM,
    ],
  });
  uniforms.uGalleryTint.value.copy(
    computeBakeTint(GALLERY_LIGHTING_CONFIG.flameColorLinear, lampColor),
  );

  const material = new THREE.MeshStandardMaterial({
    name: `${cloneSpec.id}_mat`,
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(KING_NORMAL_SCALE, KING_NORMAL_SCALE),
    aoMap: orm,
    aoMapIntensity: 1.0,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 1.0,
  });
  applyGalleryFireLight(material, {
    uniforms,
    instanced: false,
    decodeRgbmPow4: false,
  });
  applyKingSatinGold(material, kingTuneForSlot(cloneSpec.slot));
  applyGalleryKingClamp(material);
  kingMaterial = material;
  disposables.push(material);

  const root = source.root.clone(true);
  root.name = `gallery_built_${cloneSpec.id}`;

  if (cloneSpec.localOriginPlacement) {
    const p = cloneSpec.localOriginPlacement;
    root.position.set(
      p.base[0] + p.offsetM[0],
      p.base[1] + p.offsetM[1],
      p.base[2] + p.offsetM[2],
    );
    root.rotation.order = 'YXZ';
    root.rotation.set((p.tiltXDeg ?? 0) * DEG2RAD, p.turnYDeg * DEG2RAD, p.tiltZDeg * DEG2RAD);
  } else if (cloneSpec.worldTranslateZ !== undefined) {
    root.position.set(0, 0, cloneSpec.worldTranslateZ);
    root.rotation.set(0, 0, 0);
  }
  // every upright king stands squarely inside its plinth's top (polish.ts measures the foot of the mesh)
  if ((cloneSpec.localOriginPlacement?.tiltZDeg ?? 0) === 0) {
    root.userData.seat = seatKingOnPlinth(root);
    reportSeat(cloneSpec.id, root);
  }

  const spec: InWorkKingSpec = {
    ...source.spec,
    id: cloneSpec.id,
    slot: cloneSpec.slot,
    label: cloneSpec.label,
    captureCenter: cloneSpec.captureCenter,
    stagingClipBox: cloneSpec.stagingClipBox,
    ...(cloneSpec.localOriginPlacement
      ? { localOriginPlacement: cloneSpec.localOriginPlacement }
      : {}),
  };

  let hookedRenderer = false;
  const slotRenderOrder = spec.slot === 'right_1' ? -2 : spec.slot === 'left_2' || spec.slot === 'right_2' ? -1 : 0;
  let cloneLodRegistered = false;
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.material = material;
      obj.castShadow = false;
      obj.receiveShadow = false;
      obj.renderOrder = slotRenderOrder;
      obj.userData = {
        standin: true,
        isStandIn: true,
        status: 'in work',
        builtBy: 'blender',
        areaId: '7',
        unit: 'gallery',
        partId: 'gallery.gold-kings-eight-designs',
        kingId: spec.id,
        sourceKingId: cloneSpec.sourceId,
        slot: spec.slot,
        sourceBranch: spec.sourceBranch,
        sourceCommit: spec.sourceCommit,
      };
      if (!cloneLodRegistered && source.shared.lowGeom && source.shared.lodSwitchM) {
        cloneLodRegistered = true;
        const unregister = registerKingLod({
          id: spec.id,
          mesh: obj,
          fullGeom: obj.geometry,
          lowGeom: source.shared.lowGeom,
          worldCenter: spec.captureCenter,
          switchToFullM: source.shared.lodSwitchM[0],
          switchToLowM: source.shared.lodSwitchM[1],
        });
        disposables.push({ dispose: unregister });
      }
      if (!hookedRenderer) {
        hookedRenderer = true;
        obj.onBeforeRender = function (renderer) {
          sumLayers(renderer);
        };
      } else {
        obj.onBeforeRender = () => {};
      }
    }
  });

  if (envCapture) {
    envCapture.registerFlush((renderer) => sumLayers(renderer));
    envCapture.registerGoldTarget({
      id: spec.id,
      object: root,
      position: spec.captureCenter,
      materials: [material],
      uniforms,
    });
  }

  const setLitTorches = (litFlags: readonly boolean[], timeS: number): void => {
    let changed = !hasSummed;
    const nextShare = kingUnlitShare(litFlags);
    if (unlitShare !== nextShare) {
      unlitShare = nextShare;
      changed = true;
    }
    for (const lm of layerMaterials) {
      const on = Boolean(litFlags[lm.torchIndex]);
      const nextScale = on ? lm.range * torchFlicker(lm.torchIndex, timeS) : 0;
      if (lm.mat.visible !== on || lm.mat.uniforms.uScale!.value !== nextScale) {
        lm.mat.visible = on;
        lm.mat.uniforms.uScale!.value = nextScale;
        changed = true;
      }
    }
    if (changed) sumDirty = true;
  };

  return {
    spec,
    root,
    material,
    uniforms,
    setLitTorches,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export interface SharedKing2Assets {
  readonly gltf: Awaited<ReturnType<GLTFLoader['loadAsync']>>;
  readonly albedo: THREE.Texture;
  readonly orm: THREE.Texture;
  readonly release: () => void;
}

interface SharedKing2CacheEntry {
  baseUrl: string;
  promise: Promise<{
    gltf: Awaited<ReturnType<GLTFLoader['loadAsync']>>;
    albedo: THREE.Texture;
    orm: THREE.Texture;
  }>;
  refs: number;
  resolved: {
    gltf: Awaited<ReturnType<GLTFLoader['loadAsync']>>;
    albedo: THREE.Texture;
    orm: THREE.Texture;
  } | null;
}

let sharedKing2Cache: SharedKing2CacheEntry | null = null;

/**
 * Shared ref-counted loader for King 2's glTF, albedo, and ORM textures so both Gallery's
 * standing King 2 (right_2, right_6) and Escape's fallen King 2 (escape_fallen_king) reuse
 * one parsed glTF and one GPU texture pair without fetching or uploading King 2 a second time.
 */
export async function acquireSharedKing2Assets(
  baseUrl = '/assets/gallery/kings',
  gltfLoader: GLTFLoader = new GLTFLoader(),
  texLoader: THREE.TextureLoader = new THREE.TextureLoader(),
): Promise<SharedKing2Assets> {
  let entry = sharedKing2Cache;
  if (!entry || entry.baseUrl !== baseUrl) {
    entry = {
      baseUrl,
      refs: 0,
      resolved: null,
      promise: Promise.all([
        gltfLoader.loadAsync(`${baseUrl}/king2/king2.glb`),
        loadTexture(texLoader, `${baseUrl}/king2/king2_albedo.png`, THREE.SRGBColorSpace),
        loadTexture(texLoader, `${baseUrl}/king2/king2_orm.png`, THREE.NoColorSpace),
      ]).then(([gltf, albedo, orm]) => {
        const res = { gltf, albedo, orm };
        if (entry) entry.resolved = res;
        return res;
      }),
    };
    sharedKing2Cache = entry;
  }
  entry.refs++;
  let released = false;
  const activeEntry = entry;
  const release = (): void => {
    if (released) return;
    released = true;
    activeEntry.refs = Math.max(0, activeEntry.refs - 1);
    if (activeEntry.refs === 0) {
      if (sharedKing2Cache === activeEntry) sharedKing2Cache = null;
      const res = activeEntry.resolved;
      if (res) {
        res.albedo.dispose();
        res.orm.dispose();
        res.gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.geometry) obj.geometry.dispose();
        });
      }
    }
  };
  try {
    const res = await activeEntry.promise;
    return { gltf: res.gltf, albedo: res.albedo, orm: res.orm, release };
  } catch (err) {
    release();
    throw err;
  }
}

async function loadSingleKing(
  spec: InWorkKingSpec,
  baseUrl: string,
  gltfLoader: GLTFLoader,
  texLoader: THREE.TextureLoader,
  envCapture?: GalleryEnvCapture,
): Promise<LoadedPrimaryKing> {
  const disposables: Array<{ dispose(): void }> = [];
  const usesSharedKing2 = spec.id === 'king2';

  const [sharedKing2, normal, fireLayers] = usesSharedKing2
    ? await Promise.all([
        acquireSharedKing2Assets(baseUrl, gltfLoader, texLoader),
        loadTexture(texLoader, `${baseUrl}/${spec.normal}`, THREE.NoColorSpace),
        Promise.all(
          spec.fireSheets.map(async (sheet) => {
            const [tex, metaResp] = await Promise.all([
              loadTexture(texLoader, `${baseUrl}/${sheet.file}`, THREE.NoColorSpace),
              fetch(`${baseUrl}/${sheet.metaFile}`),
            ]);
            const meta = (await metaResp.json()) as {
              range?: number;
              lightColor?: readonly [number, number, number];
              lightColour?: readonly [number, number, number];
            };
            return {
              torchIndex: sheet.torchIndex,
              tex,
              range: meta.range ?? 1.0,
              lampColor: meta.lightColor ?? meta.lightColour ?? KING_FIRE_BAKE_LAMP_COLOR,
            };
          }),
        ),
      ])
    : [null, null, null];

  const roughGlbPromise = spec.roughGlb
    ? gltfLoader.loadAsync(`${baseUrl}/${spec.roughGlb}`).catch((err) => {
        console.warn(`[gallery.kings] rough LOD load failed for ${spec.id}:`, err);
        return null;
      })
    : Promise.resolve(null);

  const [gltf, albedo, normalMap, orm, resolvedFireLayers, roughGltf] = usesSharedKing2
    ? [sharedKing2!.gltf, sharedKing2!.albedo, normal!, sharedKing2!.orm, fireLayers!, await roughGlbPromise]
    : await Promise.all([
        gltfLoader.loadAsync(`${baseUrl}/${spec.glb}`),
        loadTexture(texLoader, `${baseUrl}/${spec.albedo}`, THREE.SRGBColorSpace),
        loadTexture(texLoader, `${baseUrl}/${spec.normal}`, THREE.NoColorSpace),
        loadTexture(texLoader, `${baseUrl}/${spec.orm}`, THREE.NoColorSpace),
        Promise.all(
          spec.fireSheets.map(async (sheet) => {
            const [tex, metaResp] = await Promise.all([
              loadTexture(texLoader, `${baseUrl}/${sheet.file}`, THREE.NoColorSpace),
              fetch(`${baseUrl}/${sheet.metaFile}`),
            ]);
            const meta = (await metaResp.json()) as {
              range?: number;
              lightColor?: readonly [number, number, number];
              lightColour?: readonly [number, number, number];
            };
            return {
              torchIndex: sheet.torchIndex,
              tex,
              range: meta.range ?? 1.0,
              lampColor: meta.lightColor ?? meta.lightColour ?? KING_FIRE_BAKE_LAMP_COLOR,
            };
          }),
        ),
        roughGlbPromise,
      ]);

  let lowGeom: THREE.BufferGeometry | undefined;
  if (roughGltf) {
    roughGltf.scene.traverse((obj) => {
      if (!lowGeom && obj instanceof THREE.Mesh && obj.geometry) {
        lowGeom = obj.geometry;
      }
    });
    if (lowGeom) {
      if (!lowGeom.attributes.uv1 && lowGeom.attributes.uv) {
        lowGeom.setAttribute('uv1', lowGeom.attributes.uv);
      }
      disposables.push(lowGeom);
    }
  }

  if (usesSharedKing2) {
    disposables.push({ dispose: sharedKing2!.release }, normalMap);
  } else {
    disposables.push(albedo, normalMap, orm);
  }
  for (const fl of resolvedFireLayers) disposables.push(fl.tex);

  // Sum the king's lit fire layers into one HalfFloat sheet (512x512 = 2 MiB)
  const sumTarget = new THREE.WebGLRenderTarget(512, 512, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
  });
  sumTarget.texture.colorSpace = THREE.NoColorSpace;
  sumTarget.texture.flipY = false;
  disposables.push(sumTarget);

  const sumScene = new THREE.Scene();
  const sumCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sumGeom = new THREE.PlaneGeometry(2, 2);
  disposables.push(sumGeom);

  const layerMaterials: Array<{ torchIndex: number; range: number; mat: THREE.ShaderMaterial }> = [];
  for (const fl of resolvedFireLayers) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { tLayer: { value: fl.tex }, uScale: { value: 0 } },
      vertexShader: SUM_VERTEX,
      fragmentShader: SUM_FRAGMENT,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const quad = new THREE.Mesh(sumGeom, mat);
    quad.frustumCulled = false;
    mat.visible = false;
    sumScene.add(quad);
    layerMaterials.push({ torchIndex: fl.torchIndex, range: fl.range, mat });
    disposables.push(mat);
  }

  let sumDirty = true;
  let hasSummed = false;
  let unlitShare = 0;
  let lastAppliedShare = -1;
  const clearScratch = new THREE.Color();
  const prevClear = new THREE.Color();
  let kingMaterial: THREE.MeshStandardMaterial | null = null;
  const sumLayers = (renderer: THREE.WebGLRenderer): void => {
    const effectiveShare = isKingEscapeMode() ? 0 : unlitShare;
    if (effectiveShare !== lastAppliedShare && kingMaterial) {
      if (effectiveShare <= 0) {
        kingMaterial.emissive.setRGB(0, 0, 0);
      } else {
        kingMaterial.emissive.copy(KING_UNLIT_EMISSIVE_FLOOR).multiplyScalar(effectiveShare);
      }
    }
    if (!sumDirty && effectiveShare === lastAppliedShare) return;
    sumDirty = false;
    lastAppliedShare = effectiveShare;
    hasSummed = true;
    const prevTarget = renderer.getRenderTarget();
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    const prevAutoClear = renderer.autoClear;
    renderer.getClearColor(prevClear);
    const prevAlpha = renderer.getClearAlpha();
    renderer.xr.enabled = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = true;
    renderer.setRenderTarget(sumTarget);
    if (effectiveShare <= 0) {
      renderer.setClearColor(0x000000, 1);
    } else {
      clearScratch.copy(KING_UNLIT_CLEAR_COLOR).multiplyScalar(effectiveShare);
      renderer.setClearColor(clearScratch, 1);
    }
    renderer.clear();
    renderer.render(sumScene, sumCamera);
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClear, prevAlpha);
    renderer.autoClear = prevAutoClear;
    renderer.shadowMap.autoUpdate = prevShadow;
    renderer.xr.enabled = prevXr;
  };

  const lampColor = resolvedFireLayers[0]?.lampColor ?? KING_FIRE_BAKE_LAMP_COLOR;
  const uniforms = createGalleryLightUniforms({
    lightTex: sumTarget.texture,
    bakeLampColor: lampColor,
    fixedLightDistances: [
      GALLERY_LIGHTING_CONFIG.torchLiveDistanceM,
      GALLERY_LIGHTING_CONFIG.torchLiveDistanceM,
    ],
  });
  uniforms.uGalleryTint.value.copy(
    computeBakeTint(GALLERY_LIGHTING_CONFIG.flameColorLinear, lampColor),
  );

  const material = new THREE.MeshStandardMaterial({
    name: `${spec.id}_mat`,
    map: albedo,
    normalMap,
    normalScale: new THREE.Vector2(KING_NORMAL_SCALE, KING_NORMAL_SCALE),
    aoMap: orm,
    aoMapIntensity: 1.0,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 1.0,
  });
  applyGalleryFireLight(material, {
    uniforms,
    instanced: false,
    decodeRgbmPow4: false,
  });
  applyKingSatinGold(material, kingTuneForSlot(spec.slot));
  applyGalleryKingClamp(material);
  kingMaterial = material;
  disposables.push(material);

  const root = gltf.scene;
  root.name = `gallery_built_${spec.id}`;

  if (spec.localOriginPlacement) {
    const p = spec.localOriginPlacement;
    root.position.set(
      p.base[0] + p.offsetM[0],
      p.base[1] + p.offsetM[1],
      p.base[2] + p.offsetM[2],
    );
    root.rotation.order = 'YXZ';
    root.rotation.set((p.tiltXDeg ?? 0) * DEG2RAD, p.turnYDeg * DEG2RAD, p.tiltZDeg * DEG2RAD);
  }
  // every upright king stands squarely inside its plinth's top (polish.ts measures the foot of the mesh)
  if ((spec.localOriginPlacement?.tiltZDeg ?? 0) === 0) {
    root.userData.seat = seatKingOnPlinth(root);
    reportSeat(spec.id, root);
  }

  let hookedRenderer = false;
  let primaryLodRegistered = false;
  const slotRenderOrder = spec.slot === 'right_1' ? -2 : spec.slot === 'left_2' || spec.slot === 'right_2' ? -1 : 0;
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.material = material;
      obj.castShadow = false;
      obj.receiveShadow = false;
      obj.renderOrder = slotRenderOrder;
      obj.userData = {
        standin: true,
        isStandIn: true,
        status: 'in work',
        builtBy: 'blender',
        areaId: '7',
        unit: 'gallery',
        partId: 'gallery.gold-kings-eight-designs',
        kingId: spec.id,
        slot: spec.slot,
        sourceBranch: spec.sourceBranch,
        sourceCommit: spec.sourceCommit,
      };
      if (!primaryLodRegistered && lowGeom && spec.lodSwitchM) {
        primaryLodRegistered = true;
        const unregister = registerKingLod({
          id: spec.id,
          mesh: obj,
          fullGeom: obj.geometry,
          lowGeom,
          worldCenter: spec.captureCenter,
          switchToFullM: spec.lodSwitchM[0],
          switchToLowM: spec.lodSwitchM[1],
        });
        disposables.push({ dispose: unregister });
      }
      if (!hookedRenderer) {
        hookedRenderer = true;
        const prevRender = obj.onBeforeRender;
        obj.onBeforeRender = function (renderer, scene, camera, geometry, mat, group) {
          sumLayers(renderer);
          prevRender.call(this, renderer, scene, camera, geometry, mat, group);
        };
      }
      if (!usesSharedKing2) disposables.push(obj.geometry);
    }
  });

  if (envCapture) {
    envCapture.registerFlush((renderer) => sumLayers(renderer));
    envCapture.registerGoldTarget({
      id: spec.id,
      object: root,
      position: spec.captureCenter,
      materials: [material],
      uniforms,
    });
  }

  const setLitTorches = (litFlags: readonly boolean[], timeS: number): void => {
    let changed = !hasSummed;
    const nextShare = kingUnlitShare(litFlags);
    if (unlitShare !== nextShare) {
      unlitShare = nextShare;
      changed = true;
    }
    for (const lm of layerMaterials) {
      const on = Boolean(litFlags[lm.torchIndex]);
      const nextScale = on ? lm.range * torchFlicker(lm.torchIndex, timeS) : 0;
      if (lm.mat.visible !== on || lm.mat.uniforms.uScale!.value !== nextScale) {
        lm.mat.visible = on;
        lm.mat.uniforms.uScale!.value = nextScale;
        changed = true;
      }
    }
    if (changed) sumDirty = true;
  };

  return {
    spec,
    root,
    material,
    uniforms,
    setLitTorches,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
    shared: {
      albedo,
      normal: normalMap,
      orm,
      fireLayers: resolvedFireLayers,
      lampColor,
      ...(lowGeom ? { lowGeom } : {}),
      ...(spec.lodSwitchM ? { lodSwitchM: spec.lodSwitchM } : {}),
    },
  };
}

function rubbleHash(a: number, b: number, c: number, seed: number): number {
  let h =
    (Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647) ^ Math.imul(seed | 0, 1274126177)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Deterministic tileable 512x512 weathered limestone/sandstone texture for King 3's broken plinth rubble.
 * Pure typed-array synthesis so it runs identically in browser and headless Node tests.
 */
function createRubbleStoneTexture(seed: number): THREE.DataTexture {
  const S = 512;
  const data = new Uint8Array(S * S * 4);

  const periodicNoise = (x: number, y: number, freq: number, salt: number): number => {
    const fx = (x / S) * freq;
    const fy = (y / S) * freq;
    const x0 = Math.floor(fx) % freq;
    const y0 = Math.floor(fy) % freq;
    const x1 = (x0 + 1) % freq;
    const y1 = (y0 + 1) % freq;
    const tx = fx - Math.floor(fx);
    const ty = fy - Math.floor(fy);
    const ux = tx * tx * (3 - 2 * tx);
    const uy = ty * ty * (3 - 2 * ty);
    const a = rubbleHash(x0, y0, salt, seed);
    const b = rubbleHash(x1, y0, salt, seed);
    const c = rubbleHash(x0, y1, salt, seed);
    const d = rubbleHash(x1, y1, salt, seed);
    return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy;
  };

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n1 = periodicNoise(x, y, 8, 1);
      const n2 = periodicNoise(x, y, 16, 2);
      const n3 = periodicNoise(x, y, 32, 3);
      const n4 = periodicNoise(x, y, 64, 4);
      const n5 = periodicNoise(x, y, 128, 5);
      const grain = 0.24 * n1 + 0.26 * n2 + 0.22 * n3 + 0.16 * n4 + 0.12 * n5;

      // Subtle sedimentary limestone strata bands
      const strataPhase = ((y / S) * 7.0 + (n1 - 0.5) * 1.4 + (n2 - 0.5) * 0.5) * Math.PI * 2;
      const strata = 0.5 + 0.5 * Math.sin(strataPhase);

      // Crisp weathered hairline fractures (warped zero-crossings)
      const f1 = (periodicNoise(x, y, 10, 11) - 0.5) + 0.32 * (n2 - 0.5) + 0.14 * (n3 - 0.5);
      const f2 = (periodicNoise(x, y, 18, 17) - 0.5) + 0.28 * (n3 - 0.5);
      const crack1 = Math.max(0, 1 - Math.abs(f1) / 0.022);
      const crack2 = Math.max(0, 1 - Math.abs(f2) / 0.017) * 0.72;
      const crack = Math.min(1, Math.max(crack1 * crack1, crack2 * crack2));

      // Fine sandstone pits & mineral pores
      const pit = n5 < 0.22 ? (0.22 - n5) * 2.1 : 0;
      const fleck = n5 > 0.88 ? (n5 - 0.88) * 1.1 : 0;

      // Combine into neutral-warm high-detail stone albedo multiplier (~0.42..1.0)
      let base = 0.76 + 0.24 * grain + 0.07 * (strata - 0.5) - 0.34 * pit + 0.09 * fleck;
      base = base * (1 - 0.56 * crack);
      const r = Math.max(0.28, Math.min(1.0, base * 1.03));
      const g = Math.max(0.25, Math.min(1.0, base * 0.99));
      const b = Math.max(0.21, Math.min(1.0, base * 0.93));

      const idx = (y * S + x) * 4;
      data[idx] = Math.round(r * 255);
      data[idx + 1] = Math.round(g * 255);
      data[idx + 2] = Math.round(b * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/**
 * The broken stone around King 3's leaning base: one merged mesh of weathered sandstone blocks and a gravel apron.
 * The hall has no scene lights (its firelight is baked sheets), so every vertex carries a fixed colour worked out
 * here: shade toward the pillar-3 torch's fire point and upward, a dark dusty contact at the bottom, sand dust on
 * what looks up, and pits, multiplied by a procedural weathered limestone texture projected in world space.
 * Unlit vertex colours + stone map, no emissive, no light of its own; it does not flicker.
 */
export function buildKing3Rubble(): THREE.Mesh {
  const R = KING3_RUBBLE;
  const blocks = king3RubbleBlocks();
  const chips = king3GravelChips();
  const big = new THREE.IcosahedronGeometry(1, 2);
  const small = new THREE.OctahedronGeometry(1, 0);
  const bigPos = big.getAttribute('position');
  const smallPos = small.getAttribute('position');
  const total = blocks.length * bigPos.count + chips.length * smallPos.count;
  const positions = new Float32Array(total * 3);
  const colours = new Float32Array(total * 3);
  const uvs = new Float32Array(total * 2);

  const lit = new THREE.Color().setRGB(...R.litSrgb, THREE.SRGBColorSpace);
  const shadeCol = new THREE.Color().setRGB(...R.shadeSrgb, THREE.SRGBColorSpace);
  const contact = new THREE.Color().setRGB(...R.contactSrgb, THREE.SRGBColorSpace);
  const dust = new THREE.Color().setRGB(...R.dustSrgb, THREE.SRGBColorSpace);
  const fire = new THREE.Vector3(...R.fireM);

  // one id for each distinct corner of the block shape, so its doubled corners move and shade alike
  const ids = new Int32Array(bigPos.count);
  const keys = new Map<string, number>();
  const q3 = (v: number): number => Math.round(v * 997);
  for (let v = 0; v < bigPos.count; v++) {
    const key = `${q3(bigPos.getX(v))},${q3(bigPos.getY(v))},${q3(bigPos.getZ(v))}`;
    let id = keys.get(key);
    if (id === undefined) {
      id = keys.size;
      keys.set(key, id);
    }
    ids[v] = id;
  }

  const m = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const col = new THREE.Color();
  const dustLit = new THREE.Color();
  const toFire = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const faceN = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const cut = new THREE.Vector3();
  const cut2 = new THREE.Vector3();
  let out = 0;
  let uvOut = 0;

  const paint = (
    p: THREE.Vector3,
    n: THREE.Vector3,
    faceNormal: THREE.Vector3,
    baseY: number,
    fade: number,
    dustShare: number,
    noise: number,
    noise2: number,
    uvOffset: number,
    onPlinthTop = false,
  ): void => {
    toFire.copy(fire).sub(p).normalize();
    // round 7: deeper fracture shadows (no floor to speak of), so a face turned from the fire goes dark;
    // q3 Trial 10: plinth-top stone wedges receive warm plinth bounce light instead of deep floor-sand occlusion.
    const shade = onPlinthTop
      ? Math.min(1, 0.34 + 0.48 * Math.max(0, n.dot(toFire)) + 0.28 * Math.max(0, n.y))
      : Math.min(1, 0.02 + 0.72 * Math.max(0, n.dot(toFire)) + 0.28 * Math.max(0, n.y));
    col.copy(shadeCol).lerp(lit, shade);
    // sand dust lies on what looks up
    const up = Math.min(1, Math.max(0, (n.y - 0.3) / 0.55));
    dustLit.copy(dust).multiplyScalar(0.5 + 0.5 * shade);
    col.lerp(dustLit, Math.min(1, dustShare * (0.35 + 0.65 * up) * (0.7 + 0.6 * noise2)));
    // pits
    col.multiplyScalar(0.76 + 0.32 * noise);
    // darker dusty contact where the stone meets the sand (gentler bounce-lit contact on the pale marble plinth top)
    const k = Math.min(1, Math.max(0, (p.y - baseY) / fade));
    const contactMix = onPlinthTop ? 0.52 + 0.48 * k : 0.06 + 0.94 * k * k;
    col.lerpColors(contact, col.clone(), contactMix);
    positions[out] = p.x;
    positions[out + 1] = p.y;
    positions[out + 2] = p.z;
    colours[out] = col.r;
    colours[out + 1] = col.g;
    colours[out + 2] = col.b;
    out += 3;

    // Box-projected world-space UVs along the dominant face normal axis (zero stretch)
    const ax = Math.abs(faceNormal.x);
    const ay = Math.abs(faceNormal.y);
    const az = Math.abs(faceNormal.z);
    const uvScale = 1.85;
    if (ay >= ax && ay >= az) {
      uvs[uvOut] = p.x * uvScale + uvOffset;
      uvs[uvOut + 1] = p.z * uvScale + uvOffset * 0.7;
    } else if (ax >= az) {
      uvs[uvOut] = p.z * uvScale + uvOffset;
      uvs[uvOut + 1] = p.y * uvScale + uvOffset * 0.7;
    } else {
      uvs[uvOut] = p.x * uvScale + uvOffset;
      uvs[uvOut + 1] = p.y * uvScale + uvOffset * 0.7;
    }
    uvOut += 2;
  };

  // ---- the blocks: angular fractured plinth limestone blocks, pitted, each with two broken cleavage planes
  const world: THREE.Vector3[] = Array.from({ length: bigPos.count }, () => new THREE.Vector3());
  const acc = new Float32Array(keys.size * 3);
  blocks.forEach((blk, bi) => {
    euler.set(blk.turn[0], blk.turn[1], blk.turn[2], 'YXZ');
    quat.setFromEuler(euler);
    // round 14: every third block is a flat broken slab, lying on the line its block stood on
    const slab = bi % 3 === 1;
    const hs = blk.halfSize;
    m.compose(
      new THREE.Vector3(blk.position[0], blk.position[1] - (slab ? hs[1] * 0.58 : 0), blk.position[2]),
      quat,
      slab ? new THREE.Vector3(hs[0] * 1.3, hs[1] * 0.42, hs[2] * 1.15) : new THREE.Vector3(...hs),
    );
    cut
      .set(rubbleHash(bi, 1, 0, R.seed) - 0.5, rubbleHash(bi, 2, 0, R.seed) * 0.6, rubbleHash(bi, 3, 0, R.seed) - 0.5)
      .normalize();
    const cutAt = 0.48 + 0.28 * rubbleHash(bi, 4, 0, R.seed);
    cut2
      .set(rubbleHash(bi, 5, 0, R.seed) - 0.5, 0.2 + rubbleHash(bi, 6, 0, R.seed) * 0.5, rubbleHash(bi, 7, 0, R.seed) - 0.5)
      .normalize();
    const cutAt2 = 0.54 + 0.26 * rubbleHash(bi, 8, 0, R.seed);
    const uvOffset = rubbleHash(bi, 9, 0, R.seed) * 3.7;
    for (let v = 0; v < bigPos.count; v++) {
      const dx = bigPos.getX(v);
      const dy = bigPos.getY(v);
      const dz = bigPos.getZ(v);
      const cube = 1 / Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
      const scale =
        (1 - R.boxiness + R.boxiness * cube * 0.82) * (1 + R.pit * (rubbleHash(q3(dx), q3(dy), q3(dz), R.seed + bi) * 2 - 1));
      const w = world[v].set(dx * scale, dy * scale, dz * scale);
      const over = w.dot(cut) - cutAt;
      if (over > 0) w.addScaledVector(cut, -over * 0.94);
      const over2 = w.dot(cut2) - cutAt2;
      if (over2 > 0) w.addScaledVector(cut2, -over2 * 0.88);
      w.applyMatrix4(m);
    }
    acc.fill(0);
    for (let v = 0; v < bigPos.count; v += 3) {
      faceN.copy(e1.copy(world[v + 1]).sub(world[v])).cross(e2.copy(world[v + 2]).sub(world[v]));
      for (let k = 0; k < 3; k++) {
        const o = ids[v + k] * 3;
        acc[o] += faceN.x;
        acc[o + 1] += faceN.y;
        acc[o + 2] += faceN.z;
      }
    }
    const onPlinthTop = blk.baseY >= R.plinthTopY - 0.01;
    const blockFade = onPlinthTop ? Math.min(R.contactFadeM, hs[1] * 0.9) : R.contactFadeM;
    for (let v = 0; v < bigPos.count; v += 3) {
      faceN.copy(e1.copy(world[v + 1]).sub(world[v])).cross(e2.copy(world[v + 2]).sub(world[v])).normalize();
      for (let k = 0; k < 3; k++) {
        const id = ids[v + k];
        // Crisp fractured stone edges: mostly face normal, slight corner blend
        nrm.set(acc[id * 3], acc[id * 3 + 1], acc[id * 3 + 2]).normalize().multiplyScalar(0.15).add(faceN).normalize();
        paint(
          world[v + k],
          nrm,
          faceN,
          blk.baseY,
          blockFade,
          R.blockDust,
          rubbleHash(id, bi, 11, R.seed),
          rubbleHash(id, bi, 23, R.seed),
          uvOffset,
          onPlinthTop,
        );
      }
    }
  });

  // ---- the apron of chips and gravel
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  chips.forEach((chip, ci) => {
    euler.set(chip.turn[0], chip.turn[1], chip.turn[2], 'YXZ');
    quat.setFromEuler(euler);
    m.compose(new THREE.Vector3(...chip.position), quat, new THREE.Vector3(...chip.halfSize));
    const uvOffset = rubbleHash(ci, 13, 0, R.seed) * 4.1;
    for (let v = 0; v < smallPos.count; v += 3) {
      a.fromBufferAttribute(smallPos, v).applyMatrix4(m);
      b.fromBufferAttribute(smallPos, v + 1).applyMatrix4(m);
      c.fromBufferAttribute(smallPos, v + 2).applyMatrix4(m);
      faceN.copy(e1.copy(b).sub(a)).cross(e2.copy(c).sub(a)).normalize();
      const noise = rubbleHash(ci, v, 31, R.seed);
      const noise2 = rubbleHash(ci, v, 47, R.seed);
      paint(a, faceN, faceN, chip.baseY, chip.halfSize[1] * 1.2, chip.dust, noise, noise2, uvOffset);
      paint(b, faceN, faceN, chip.baseY, chip.halfSize[1] * 1.2, chip.dust, noise, noise2, uvOffset);
      paint(c, faceN, faceN, chip.baseY, chip.halfSize[1] * 1.2, chip.dust, noise, noise2, uvOffset);
    }
  });
  big.dispose();
  small.dispose();

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.computeBoundingSphere();
  const stoneMap = createRubbleStoneTexture(R.seed);
  const material = new THREE.MeshBasicMaterial({
    name: 'king3_rubble_mat',
    vertexColors: true,
    map: stoneMap,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'gallery_king3_rubble';
  const rubblePartId = 'gallery.broken-plinth-and-rubble-under-the-toppled-king';
  const rubbleStandIn = isPartStandIn(rubblePartId);
  mesh.userData = {
    standin: rubbleStandIn,
    isStandIn: rubbleStandIn,
    areaId: '7',
    unit: 'gallery',
    part: 'king3_rubble',
    partId: rubblePartId,
    state: 'in work',
    blocks: blocks.length,
    chips: chips.length,
  };
  return mesh;
}

/** Measured world-space foot footprint of King 1 (left_1) on plinth [-3.45, -75.4] at y = -2.8. */
const KING1_FOOT_SEAT: GallerySeatResult = {
  footprint: [-3.931, -3.479, -75.558, -75.242],
  plinth: [-GALLERY_PLINTH_GRID.x, GALLERY_PLINTH_GRID.z0],
  movedM: [0, 0],
  wider: false,
};

/** Deterministic 2D smooth value noise for plinth-top sand drift & edge-wear weathering. */
function plinthHash2(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function plinthNoise2(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = plinthHash2(ix, iy);
  const b = plinthHash2(ix + 1, iy);
  const c = plinthHash2(ix, iy + 1);
  const d = plinthHash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/**
 * Procedural 512x256 2-tile atlas (1 draw call):
 * - Left tile  (u in [0, 0.5]): tight, deep foot-sole & pedestal-lip contact AO (smooth falloff to 0 at border).
 * - Right tile (u in [0.5, 1]): plinth-top weathered stone bevel-wear, fine sand-grain pitting & drifted warm tomb sand.
 */
function createFootContactAoTexture(): THREE.DataTexture {
  const H = 256;
  const W = 512;
  const data = new Uint8Array(W * H * 4);

  for (let y = 0; y < H; y++) {
    const v = ((y + 0.5) / H) * 2 - 1;
    for (let x = 0; x < H; x++) {
      const u = ((x + 0.5) / H) * 2 - 1;

      // Left tile: deeper, tighter foot-sole & pedestal-lip contact occlusion + soft outer penumbra
      const r = Math.pow(Math.pow(Math.abs(u), 2.6) + Math.pow(Math.abs(v), 2.6), 1 / 2.6);
      let a = 0;
      if (r < 1) {
        const contactCore = Math.exp(-5.4 * r * r) * 0.96;
        const innerRing = Math.exp(-2.6 * r * r) * 0.28;
        const penumbra = Math.exp(-1.55 * r * r) * 0.16;
        const t = Math.min(1, Math.max(0, (1 - r) / 0.24));
        const edge = t * t * (3 - 2 * t);
        a = Math.min(0.96, (contactCore + innerRing + penumbra) * edge);
      }
      const lIdx = (y * W + x) * 4;
      data[lIdx] = 6;
      data[lIdx + 1] = 4;
      data[lIdx + 2] = 2;
      data[lIdx + 3] = Math.round(a * 255);

      // Right tile: plinth-top weathered edge-wear darkening, fine drifted tomb sand & stone micro-grit
      const edgeDist = Math.min(1 - Math.abs(u), 1 - Math.abs(v)); // 0 at outer border, 1 at center
      const outerFade = Math.min(1, Math.max(0, edgeDist / 0.065));
      const smoothOuter = outerFade * outerFade * (3 - 2 * outerFade);

      const n1 = plinthNoise2(u * 3.4 + 5.1, v * 3.4 + 2.7);
      const n2 = plinthNoise2(u * 9.2 + 11.3, v * 9.2 + 7.9);
      const n3 = plinthNoise2(u * 26.0 + 19.7, v * 26.0 + 31.3); // fine drifted sand grain & micro-pitting
      const fbm = n1 * 0.56 + n2 * 0.30 + n3 * 0.14;

      // Weathered warm-dark stone bevel wear hugging the outer perimeter (edgeDist in 0.03..0.26)
      const rimBand = Math.exp(-Math.pow((edgeDist - 0.11) / 0.10, 2)) * (0.48 + 0.52 * fbm);
      const wearA = rimBand * 0.44 * smoothOuter;

      // Drifted warm ochre tomb-sand wisps & fine grains collecting in corners and along stone bevels
      const cornerFactor = Math.pow(Math.min(1, Math.hypot(u, v) / 1.12), 1.45);
      const sandPatch = Math.max(0, fbm - 0.34) / 0.66;
      const grainSpark = Math.max(0, n3 - 0.65) / 0.35;
      const sandA = Math.min(
        0.46,
        ((0.12 + cornerFactor * 0.38) * sandPatch + grainSpark * (0.05 + cornerFactor * 0.08)) * smoothOuter,
      );

      // Composite weathered dark limestone bevel + warm drifted desert sand ochre cleanly
      // Keep sand ochre muted (unlit MeshBasicMaterial) so dim far-bay plinths never glow pale
      const totalA = Math.min(0.60, wearA + sandA * (1 - wearA));
      let sr = 36;
      let sg = 24;
      let sb = 15;
      if (totalA > 1e-4) {
        const wSand = (sandA * (1 - wearA)) / totalA;
        const wWear = wearA / totalA;
        const gLift = grainSpark * 12;
        sr = Math.min(255, Math.round(wWear * 28 + wSand * (126 + gLift)));
        sg = Math.min(255, Math.round(wWear * 19 + wSand * (94 + gLift * 0.78)));
        sb = Math.min(255, Math.round(wWear * 12 + wSand * (58 + gLift * 0.52)));
      }

      const rIdx = (y * W + (x + H)) * 4;
      data[rIdx] = sr;
      data[rIdx + 1] = sg;
      data[rIdx + 2] = sb;
      data[rIdx + 3] = Math.round(totalA * 255);
    }
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Single merged mesh (1 draw call) placing:
 * 1) subtle drifted tomb sand & weathered edge-wear overlays on every upright king's plinth top,
 * 2) tight, deep foot-contact AO quads directly beneath every upright king's gilded feet, and
 * 3) floor-level crevice AO pads beneath King 3's fallen limestone rubble chunks.
 */
function buildKingsFootContactAO(kings: readonly LoadedGalleryKing[]): THREE.Mesh | null {
  const seats: GallerySeatResult[] = [KING1_FOOT_SEAT];
  for (const k of kings) {
    const seat = k.root.userData.seat as GallerySeatResult | null | undefined;
    if (seat) seats.push(seat);
  }
  if (seats.length === 0) return null;

  const G = GALLERY_PLINTH_GRID;
  const plinthWearY = KING3_RUBBLE.plinthTopY + 0.004;
  const footAoY = KING3_RUBBLE.plinthTopY + 0.006;
  const padM = 0.16;
  const edgeMarginM = 0.03;
  const wearMarginM = 0.025;

  // Trial 25 (Gap 3): floor-level crevice AO pads tucked strictly beneath the visible foreground rubble chunks
  // on the flat aisle sand (staying clear of the curved sand drift ridge at x < -2.65 so zero clip seams occur).
  const rubblePads: readonly [number, number, number, number][] = [
    [-2.36, -81.62, 0.54, 0.48], // main foreground limestone chunks
    [-1.92, -81.82, 0.44, 0.42], // aisle-side broken block + dense chip apron
  ];
  const quadCount = seats.length * 2 + rubblePads.length;

  const positions = new Float32Array(quadCount * 6 * 3);
  const normals = new Float32Array(quadCount * 6 * 3);
  const uvs = new Float32Array(quadCount * 6 * 2);
  let vp = 0;
  let vn = 0;
  let vu = 0;

  const pushVert = (x: number, vy: number, z: number, u: number, v: number): void => {
    positions[vp++] = x;
    positions[vp++] = vy;
    positions[vp++] = z;
    normals[vn++] = 0;
    normals[vn++] = 1;
    normals[vn++] = 0;
    uvs[vu++] = u;
    uvs[vu++] = v;
  };

  // Pass 1: plinth-top weathered edge-wear & subtle drifted sand (right tile: u in [0.505, 0.995])
  // Vary tile orientation deterministically per plinth so adjacent/opposite far-bay plinth tops never repeat identically.
  const rightTileCorners: readonly (readonly [number, number])[] = [
    [0.505, 0.005],
    [0.505, 0.995],
    [0.995, 0.995],
    [0.995, 0.005],
  ];
  for (let si = 0; si < seats.length; si++) {
    const seat = seats[si];
    const px0 = seat.plinth[0] - G.halfX + wearMarginM;
    const px1 = seat.plinth[0] + G.halfX - wearMarginM;
    const pz0 = seat.plinth[1] - G.halfZ + wearMarginM;
    const pz1 = seat.plinth[1] + G.halfZ - wearMarginM;
    const rot = (si * 3 + (seat.plinth[0] > 0 ? 1 : 0)) & 3;
    const flip = ((si >> 1) & 1) === 1;
    const pick = (k: number): readonly [number, number] => {
      const idx = (flip ? (4 - k) & 3 : k + rot) & 3;
      return rightTileCorners[(idx + (flip ? rot : 0)) & 3];
    };
    const [u0, v0] = pick(0);
    const [u1, v1] = pick(1);
    const [u2, v2] = pick(2);
    const [u3, v3] = pick(3);
    pushVert(px0, plinthWearY, pz0, u0, v0);
    pushVert(px0, plinthWearY, pz1, u1, v1);
    pushVert(px1, plinthWearY, pz1, u2, v2);
    pushVert(px0, plinthWearY, pz0, u0, v0);
    pushVert(px1, plinthWearY, pz1, u2, v2);
    pushVert(px1, plinthWearY, pz0, u3, v3);
  }

  // Pass 2: tight foot-sole contact AO directly under each king's feet (left tile: u in [0.005, 0.495])
  for (const seat of seats) {
    const fx0 = seat.footprint[0] + seat.movedM[0];
    const fx1 = seat.footprint[1] + seat.movedM[0];
    const fz0 = seat.footprint[2] + seat.movedM[1];
    const fz1 = seat.footprint[3] + seat.movedM[1];
    const cx = 0.5 * (fx0 + fx1);
    const cz = 0.5 * (fz0 + fz1);
    const hx = Math.max(0.13, 0.5 * (fx1 - fx0)) + padM;
    const hz = Math.max(0.13, 0.5 * (fz1 - fz0)) + padM;

    const minX = seat.plinth[0] - G.halfX + edgeMarginM;
    const maxX = seat.plinth[0] + G.halfX - edgeMarginM;
    const minZ = seat.plinth[1] - G.halfZ + edgeMarginM;
    const maxZ = seat.plinth[1] + G.halfZ - edgeMarginM;

    const x0 = Math.max(minX, cx - hx);
    const x1 = Math.min(maxX, cx + hx);
    const z0 = Math.max(minZ, cz - hz);
    const z1 = Math.min(maxZ, cz + hz);

    const u0 = 0.005 + ((x0 - (cx - hx)) / (2 * hx)) * 0.49;
    const u1 = 0.005 + ((x1 - (cx - hx)) / (2 * hx)) * 0.49;
    const v0 = 0.005 + ((z0 - (cz - hz)) / (2 * hz)) * 0.99;
    const v1 = 0.005 + ((z1 - (cz - hz)) / (2 * hz)) * 0.99;

    // CCW upward-facing quad (+Y normal)
    pushVert(x0, footAoY, z0, u0, v0);
    pushVert(x0, footAoY, z1, u0, v1);
    pushVert(x1, footAoY, z1, u1, v1);
    pushVert(x0, footAoY, z0, u0, v0);
    pushVert(x1, footAoY, z1, u1, v1);
    pushVert(x1, footAoY, z0, u1, v0);
  }

  // Pass 3: floor rubble crevice AO pads (left tile: u in [0.005, 0.495])
  const rubbleAoY = KING3_RUBBLE.floorY + 0.018;
  for (const [cx, cz, hx, hz] of rubblePads) {
    const x0 = cx - hx;
    const x1 = cx + hx;
    const z0 = cz - hz;
    const z1 = cz + hz;
    pushVert(x0, rubbleAoY, z0, 0.005, 0.005);
    pushVert(x0, rubbleAoY, z1, 0.005, 0.995);
    pushVert(x1, rubbleAoY, z1, 0.495, 0.995);
    pushVert(x0, rubbleAoY, z0, 0.005, 0.005);
    pushVert(x1, rubbleAoY, z1, 0.495, 0.995);
    pushVert(x1, rubbleAoY, z0, 0.495, 0.005);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.computeBoundingSphere();

  const aoMap = createFootContactAoTexture();
  const material = new THREE.MeshBasicMaterial({
    name: 'kings_foot_contact_ao_mat',
    map: aoMap,
    transparent: true,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'gallery_kings_foot_contact_ao';
  mesh.renderOrder = 3; // draw after arch_sand (renderOrder 2) so floor rubble crevice AO blends over sand drifts
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData = {
    areaId: '7',
    unit: 'gallery',
    partId: 'gallery.gold-kings-eight-designs',
    part: 'kings_foot_contact_ao',
  };
  return mesh;
}

export async function loadGalleryKings(
  options: LoadGalleryKingsOptions = {},
): Promise<LoadedGalleryKings> {
  const baseUrl = options.baseUrl ?? KINGS_BASE_URL;
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const group = new THREE.Group();
  group.name = 'gallery_in_work_kings';
  group.userData = { standin: true, areaId: '7', unit: 'gallery', status: 'in work' };

  const loaded = await Promise.all(
    IN_WORK_KINGS.map((spec) =>
      loadSingleKing(spec, baseUrl, gltfLoader, texLoader, options.envCapture).catch((err) => {
        console.warn(`[gallery.kings] failed to load ${spec.id}:`, err);
        return null;
      }),
    ),
  );

  const primaryKings = loaded.filter((k): k is LoadedPrimaryKing => k !== null);
  const byId = new Map<string, LoadedPrimaryKing>(primaryKings.map((k) => [k.spec.id, k]));

  // Instantiate all 8 far-bay kings (left_5..8, right_5..8) reusing loaded MPFB meshes & textures
  const farKings: LoadedGalleryKing[] = [];
  for (const cloneSpec of FAR_BAY_KING_CLONES) {
    const source = byId.get(cloneSpec.sourceId);
    if (!source) continue;
    farKings.push(buildFarBayKingClone(cloneSpec, source, options.envCapture));
  }

  const kings: LoadedGalleryKing[] = [...primaryKings, ...farKings];
  const startLit = options.lit ?? [];
  for (const k of kings) {
    k.setLitTorches(startLit, 0);
    group.add(k.root);
  }

  const king3Rubble = byId.has('king3') ? buildKing3Rubble() : null;
  if (king3Rubble) group.add(king3Rubble);

  const footContactAo = buildKingsFootContactAO(kings);
  if (footContactAo) group.add(footContactAo);

  const setLitTorches = (litFlags: readonly boolean[], timeS = 0): void => {
    for (const k of kings) {
      k.setLitTorches(litFlags, timeS);
    }
  };

  return {
    group,
    kings,
    setLitTorches,
    dispose: () => {
      for (const k of kings) k.dispose();
      if (king3Rubble) {
        king3Rubble.geometry.dispose();
        const rubbleMat = king3Rubble.material as THREE.MeshBasicMaterial;
        rubbleMat.map?.dispose();
        rubbleMat.dispose();
      }
      if (footContactAo) {
        footContactAo.geometry.dispose();
        const aoMat = footContactAo.material as THREE.MeshBasicMaterial;
        aoMat.map?.dispose();
        aoMat.dispose();
      }
    },
  };
}
