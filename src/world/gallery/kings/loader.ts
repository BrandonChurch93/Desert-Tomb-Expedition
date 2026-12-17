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
import { yieldAnimationFrame } from '../../../core/deferUpload';
import { resolveHostedAssetUrl } from '../../../core/assetUrl';
import {
  allowOneFireUploadThisFrame,
  fireSheetUploadPriority,
  loadFireTexture,
  pumpFireTextureUpload,
} from './fireUpload';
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
import { KING_NORMAL_SCALE } from './surface';
import {
  isKingsLightTierActive,
  prepareLightKingGeometry,
  registerKingLod,
} from './lod';
import { KING3_DRAMATIC_LEAN, KING3_RUBBLE, king3GravelChips, king3RubbleBlocks } from './spec';
import { GALLERY_KING_X, GALLERY_KING_Y, GALLERY_KING_Z } from '../spec';
import { torchFlicker } from '../architecture/loader';
import { readStandingViewport, restoreStandingViewport } from '../standingViewport';

const sumStandingViewport = new THREE.Vector4();

function renderIntoSumTarget(
  renderer: THREE.WebGLRenderer,
  sumTarget: THREE.WebGLRenderTarget,
  prevClear: THREE.Color,
  draw: () => void,
): void {
  const prevTarget = renderer.getRenderTarget();
  const heldViewport = readStandingViewport(renderer, sumStandingViewport);
  const prevXr = renderer.xr.enabled;
  const prevShadow = renderer.shadowMap.autoUpdate;
  const prevAutoClear = renderer.autoClear;
  renderer.getClearColor(prevClear);
  const prevAlpha = renderer.getClearAlpha();
  renderer.xr.enabled = false;
  renderer.shadowMap.autoUpdate = false;
  renderer.autoClear = true;
  renderer.setRenderTarget(sumTarget);
  draw();
  renderer.setRenderTarget(prevTarget);
  if (heldViewport) restoreStandingViewport(renderer, sumStandingViewport);
  renderer.setClearColor(prevClear, prevAlpha);
  renderer.autoClear = prevAutoClear;
  renderer.shadowMap.autoUpdate = prevShadow;
  renderer.xr.enabled = prevXr;
}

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
    albedo: 'king7/king7_albedo.webp',
    normal: 'king7/king7_normal.webp',
    orm: 'king7/king7_orm.webp',
    fireSheets: [
      { file: 'king7/king7_fires_left2.webp', metaFile: 'king7/king7_fires_left2.json', torchIndex: 0 },
      { file: 'king7/king7_fires_right2.webp', metaFile: 'king7/king7_fires_right2.json', torchIndex: 8 },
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
    roughGlb: 'king6/king6_light.glb',
    lodSwitchM: [10.0, 11.5],
    albedo: 'king6/king6_albedo.webp',
    normal: 'king6/king6_normal.webp',
    orm: 'king6/king6_orm.webp',
    fireSheets: [
      { file: 'king6/king6_fires_left2.webp', metaFile: 'king6/king6_fires_left2.json', torchIndex: 0 },
      { file: 'king6/king6_fires_left3.webp', metaFile: 'king6/king6_fires_left3.json', torchIndex: 1 },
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
    roughGlb: 'king2/king2_light.glb',
    lodSwitchM: [10.0, 11.5],
    albedo: 'king2/king2_albedo.webp',
    normal: 'king2/king2_normal.webp',
    orm: 'king2/king2_orm.webp',
    fireSheets: [
      { file: 'king2/king2_fire_right2.webp', metaFile: 'king2/king2_fire_right2.json', torchIndex: 8 },
      { file: 'king2/king2_fire_right3.webp', metaFile: 'king2/king2_fire_right3.json', torchIndex: 9 },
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
    roughGlb: 'king3/king3_light.glb',
    lodSwitchM: [10.0, 11.5],
    albedo: 'king3/maps/king3_albedo.webp',
    normal: 'king3/maps/king3_normal.webp',
    orm: 'king3/maps/king3_orm.webp',
    fireSheets: [
      { file: 'king3/fires_left_3.webp', metaFile: 'king3/fires_left_3.json', torchIndex: 1 },
      { file: 'king3/fires_left_4.webp', metaFile: 'king3/fires_left_4.json', torchIndex: 2 },
      { file: 'king3/fires_right_3.webp', metaFile: 'king3/fires_right_3.json', torchIndex: 9 },
      { file: 'king3/fires_right_4.webp', metaFile: 'king3/fires_right_4.json', torchIndex: 10 },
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
    roughGlb: 'king4/king4_light.glb',
    lodSwitchM: [10.0, 11.5],
    albedo: 'king4/maps/king4_albedo.webp',
    normal: 'king4/maps/king4_normal.webp',
    orm: 'king4/maps/king4_orm.webp',
    fireSheets: [
      { file: 'king4/fires_left_4.webp', metaFile: 'king4/fires_left_4.json', torchIndex: 2 },
      { file: 'king4/fires_left_5.webp', metaFile: 'king4/fires_left_5.json', torchIndex: 3 },
      { file: 'king4/fires_right_4.webp', metaFile: 'king4/fires_right_4.json', torchIndex: 10 },
      { file: 'king4/fires_right_5.webp', metaFile: 'king4/fires_right_5.json', torchIndex: 11 },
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
    roughGlb: 'king8/king8_light.glb',
    lodSwitchM: [10.0, 11.5],
    albedo: 'king8/king8_albedo.webp',
    normal: 'king8/king8_normal.webp',
    orm: 'king8/king8_orm.webp',
    fireSheets: [
      { file: 'king8/king8_fires_left3.webp', metaFile: 'king8/king8_fires_left3.json', torchIndex: 1 },
      { file: 'king8/king8_fires_left4.webp', metaFile: 'king8/king8_fires_left4.json', torchIndex: 2 },
      { file: 'king8/king8_fires_right3.webp', metaFile: 'king8/king8_fires_right3.json', torchIndex: 9 },
      { file: 'king8/king8_fires_right4.webp', metaFile: 'king8/king8_fires_right4.json', torchIndex: 10 },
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
    roughGlb: 'king5/king5_light.glb',
    lodSwitchM: [10.0, 11.5],
    albedo: 'king5/maps/king5_albedo.webp',
    normal: 'king5/maps/king5_normal.webp',
    orm: 'king5/maps/king5_orm.webp',
    fireSheets: [
      { file: 'king5/fires_right_4.webp', metaFile: 'king5/fires_right_4.json', torchIndex: 10 },
      { file: 'king5/fires_right_5.webp', metaFile: 'king5/fires_right_5.json', torchIndex: 11 },
      { file: 'king5/fires_left_4.webp', metaFile: 'king5/fires_left_4.json', torchIndex: 2 },
      { file: 'king5/fires_left_5.webp', metaFile: 'king5/fires_left_5.json', torchIndex: 3 },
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
  const img = tex.image as { width?: number; height?: number } | undefined;
  if (!img || !(img.width && img.width > 0 && img.height && img.height > 0)) {
    tex.dispose();
    throw new Error(`[gallery.kings] texture decoded empty/invalid: ${url}`);
  }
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
  /** Optional subset of primary king IDs to load (used by live-mode split deferral). */
  readonly kingIds?: readonly InWorkKingSpec['id'][];
  /** When true, load kings sequentially with a frame yield between each king to spread decode/upload spikes. */
  readonly yieldBetweenKings?: boolean;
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

  const totalNonBay1Kings = IN_WORK_KINGS.length + FAR_BAY_KING_CLONES.length;

  // Merge newly loaded specs with any previously clipped specs on each shared staging material
  // so split loading (gallery_kings_near followed by gallery_kings_far) never double-wraps
  // mat.onBeforeCompile or redeclares vKingsClipWorldPos / inLoadedKing0..N.
  const patched = new Set<THREE.Material>();
  let allHidden = loadedSpecs.length >= totalNonBay1Kings;

  for (const mesh of stagingMeshes) {
    if (!mesh.name.startsWith('gallery_kings_')) continue;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat || patched.has(mat)) continue;
      patched.add(mat);

      const prevSpecs = (mat.userData.__kingsClipSpecs as Map<string, InWorkKingSpec> | undefined) ?? new Map<string, InWorkKingSpec>();
      for (const spec of loadedSpecs) {
        prevSpecs.set(spec.id, spec);
      }
      mat.userData.__kingsClipSpecs = prevSpecs;

      if (mat.userData.__kingsClipBaseCompile === undefined) {
        mat.userData.__kingsClipBaseCompile = mat.onBeforeCompile;
        mat.userData.__kingsClipBaseKey = mat.customProgramCacheKey;
      }

      if (prevSpecs.size >= totalNonBay1Kings) {
        allHidden = true;
        mat.onBeforeCompile = mat.userData.__kingsClipBaseCompile as THREE.Material['onBeforeCompile'];
        mat.customProgramCacheKey = mat.userData.__kingsClipBaseKey as THREE.Material['customProgramCacheKey'];
        mat.needsUpdate = true;
        continue;
      }

      const mergedSpecs = Array.from(prevSpecs.values());
      const clipExpr = mergedSpecs
        .map((spec, i) => {
          const [minX, maxX, minY, maxY, minZ, maxZ] = spec.stagingClipBox;
          return `bool inLoadedKing${i} = vKingsClipWorldPos.x >= ${minX.toFixed(3)} && vKingsClipWorldPos.x <= ${maxX.toFixed(3)} && vKingsClipWorldPos.y >= ${minY.toFixed(3)} && vKingsClipWorldPos.y <= ${maxY.toFixed(3)} && vKingsClipWorldPos.z >= ${minZ.toFixed(3)} && vKingsClipWorldPos.z <= ${maxZ.toFixed(3)};`;
        })
        .join('\n');
      const anyHit = mergedSpecs.map((_, i) => `inLoadedKing${i}`).join(' || ');

      const baseCompile = mat.userData.__kingsClipBaseCompile as THREE.Material['onBeforeCompile'] | undefined;
      const baseKeyFn = mat.userData.__kingsClipBaseKey as (() => string) | undefined;
      const baseKey = baseKeyFn ? baseKeyFn.call(mat) : mat.type;
      mat.customProgramCacheKey = () => `${baseKey}_hide_kings_${mergedSpecs.map((s) => s.id).join('_')}`;
      mat.onBeforeCompile = (shader, renderer) => {
        if (baseCompile) baseCompile.call(mat, shader, renderer);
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

  // When all 15 non-King-1 bays (near 7 + far 8) are loaded with real MPFB kings
  // (King 1 is hidden by hideBay1CodeStaging), hide every staging king mesh outright.
  if (allHidden) {
    for (const mesh of stagingMeshes) {
      if (mesh.name.startsWith('gallery_kings_')) {
        mesh.visible = false;
      }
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
  const prevClear = new THREE.Color();
  const sumLayers = (renderer: THREE.WebGLRenderer): void => {
    if (!sumDirty) return;
    sumDirty = false;
    hasSummed = true;
    const prevTarget = renderer.getRenderTarget();
    const heldViewport = readStandingViewport(renderer, sumStandingViewport);
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    const prevAutoClear = renderer.autoClear;
    renderer.getClearColor(prevClear);
    const prevAlpha = renderer.getClearAlpha();
    renderer.xr.enabled = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = true;
    renderer.setRenderTarget(sumTarget);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(sumScene, sumCamera);
    renderer.setRenderTarget(prevTarget);
    if (heldViewport) restoreStandingViewport(renderer, sumStandingViewport);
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
  // Rule 56: All 8 kings' surface tuning is baked offline into their albedo/ORM/firelight maps.
  applyGalleryKingClamp(material);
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
      const kingStandIn = isPartStandIn('gallery.gold-kings-eight-designs');
      obj.userData = {
        standin: kingStandIn,
        isStandIn: kingStandIn,
        status: kingStandIn ? 'in work' : 'built',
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
        envCapture?.registerPrePass(obj, sumLayers);
        obj.onBeforeRender = function (renderer) {
          pumpFireTextureUpload(renderer);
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
  const useLight = isKingsLightTierActive();
  const cacheKey = `${baseUrl}|${useLight ? 'light' : 'full'}`;
  const king2Glb = useLight ? `${baseUrl}/king2/king2_light.glb` : `${baseUrl}/king2/king2.glb`;
  let entry = sharedKing2Cache;
  if (!entry || entry.baseUrl !== cacheKey) {
    entry = {
      baseUrl: cacheKey,
      refs: 0,
      resolved: null,
      promise: Promise.all([
        gltfLoader.loadAsync(king2Glb),
        loadTexture(texLoader, `${baseUrl}/king2/king2_albedo.webp`, THREE.SRGBColorSpace),
        loadTexture(texLoader, `${baseUrl}/king2/king2_orm.webp`, THREE.NoColorSpace),
      ]).then(([gltf, albedo, orm]) => {
        if (useLight) prepareLightKingGeometry(gltf);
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
              loadFireTexture(texLoader, `${baseUrl}/${sheet.file}`, {
                priority: fireSheetUploadPriority(sheet.file, sheet.torchIndex),
              }),
              fetch(resolveHostedAssetUrl(`${baseUrl}/${sheet.metaFile}`)),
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

  const useLightKing = isKingsLightTierActive();
  const glbRel = useLightKing ? spec.glb.replace(/\.glb$/i, '_light.glb') : spec.glb;
  const roughGlbPromise = !useLightKing && spec.roughGlb
    ? gltfLoader.loadAsync(`${baseUrl}/${spec.roughGlb}`).catch((err) => {
        console.warn(`[gallery.kings] rough LOD load failed for ${spec.id}:`, err);
        return null;
      })
    : Promise.resolve(null);

  const [gltf, albedo, normalMap, orm, resolvedFireLayers, roughGltf] = usesSharedKing2
    ? [sharedKing2!.gltf, sharedKing2!.albedo, normal!, sharedKing2!.orm, fireLayers!, await roughGlbPromise]
    : await Promise.all([
        gltfLoader.loadAsync(`${baseUrl}/${glbRel}`).then((loaded) => {
          if (useLightKing) prepareLightKingGeometry(loaded);
          return loaded;
        }),
        loadTexture(texLoader, `${baseUrl}/${spec.albedo}`, THREE.SRGBColorSpace),
        loadTexture(texLoader, `${baseUrl}/${spec.normal}`, THREE.NoColorSpace),
        loadTexture(texLoader, `${baseUrl}/${spec.orm}`, THREE.NoColorSpace),
        Promise.all(
          spec.fireSheets.map(async (sheet) => {
            const [tex, metaResp] = await Promise.all([
              loadFireTexture(texLoader, `${baseUrl}/${sheet.file}`, {
                priority: fireSheetUploadPriority(sheet.file, sheet.torchIndex),
              }),
              fetch(resolveHostedAssetUrl(`${baseUrl}/${sheet.metaFile}`)),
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
    if (spec.roughGlb?.endsWith('_light.glb')) {
      lowGeom = prepareLightKingGeometry(roughGltf) ?? undefined;
    } else {
      roughGltf.scene.traverse((obj) => {
        if (!lowGeom && obj instanceof THREE.Mesh && obj.geometry) {
          lowGeom = obj.geometry;
        }
      });
    }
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
  const prevClear = new THREE.Color();
  const sumLayers = (renderer: THREE.WebGLRenderer): void => {
    if (!sumDirty) return;
    sumDirty = false;
    hasSummed = true;
    renderIntoSumTarget(renderer, sumTarget, prevClear, () => {
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      renderer.render(sumScene, sumCamera);
    });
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
  // Rule 56: All 8 kings' surface tuning is baked offline into their albedo/ORM/firelight maps.
  applyGalleryKingClamp(material);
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
      const kingStandIn = isPartStandIn('gallery.gold-kings-eight-designs');
      obj.userData = {
        standin: kingStandIn,
        isStandIn: kingStandIn,
        status: kingStandIn ? 'in work' : 'built',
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
        envCapture?.registerPrePass(obj, sumLayers);
        const prevRender = obj.onBeforeRender;
        obj.onBeforeRender = function (renderer, scene, camera, geometry, mat, group) {
          pumpFireTextureUpload(renderer);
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
 * The broken stone around King 3's leaning base: one merged mesh of weathered sandstone blocks and a gravel apron.
 * The hall has no scene lights (its firelight is baked sheets), so every vertex carries a fixed colour worked out
 * here: shade toward the pillar-3 torch's fire point and upward, a dark dusty contact at the bottom, sand dust on
 * what looks up, and pits, multiplied by the offline-baked weathered limestone map (shared/rubble_stone_albedo.png).
 * Unlit vertex colours + stone map, no emissive, no light of its own; it does not flicker.
 */
export function buildKing3Rubble(stoneMap: THREE.Texture | null = null): THREE.Mesh {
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
  const material = new THREE.MeshBasicMaterial({
    name: 'king3_rubble_mat',
    vertexColors: true,
    ...(stoneMap ? { map: stoneMap } : {}),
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

/**
 * Single merged mesh (1 draw call) placing:
 * 1) subtle drifted tomb sand & weathered edge-wear overlays on every upright king's plinth top,
 * 2) tight, deep foot-contact AO quads directly beneath every upright king's gilded feet, and
 * 3) floor-level crevice AO pads beneath King 3's fallen limestone rubble chunks.
 * Uses the offline-baked 512x256 2-tile atlas (shared/foot_contact_ao.png).
 */
function buildKingsFootContactAO(
  kings: readonly LoadedGalleryKing[],
  aoMap: THREE.Texture | null = null,
): THREE.Mesh | null {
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

  const material = new THREE.MeshBasicMaterial({
    name: 'kings_foot_contact_ao_mat',
    ...(aoMap ? { map: aoMap } : {}),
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
  const kingsStandIn = isPartStandIn('gallery.gold-kings-eight-designs');
  group.userData = {
    standin: kingsStandIn,
    isStandIn: kingsStandIn,
    areaId: '7',
    unit: 'gallery',
    partId: 'gallery.gold-kings-eight-designs',
    status: kingsStandIn ? 'in work' : 'built',
  };

  const specs = options.kingIds
    ? IN_WORK_KINGS.filter((spec) => options.kingIds!.includes(spec.id))
    : IN_WORK_KINGS;

  let loaded: Array<LoadedPrimaryKing | null>;
  if (options.yieldBetweenKings) {
    loaded = [];
    for (let i = 0; i < specs.length; i++) {
      const spec = specs[i];
      const item = await loadSingleKing(spec, baseUrl, gltfLoader, texLoader, options.envCapture).catch((err) => {
        console.warn(`[gallery.kings] failed to load ${spec.id}:`, err);
        return null;
      });
      loaded.push(item);
      if (i + 1 < specs.length) {
        await yieldAnimationFrame();
      }
    }
  } else {
    loaded = await Promise.all(
      specs.map((spec) =>
        loadSingleKing(spec, baseUrl, gltfLoader, texLoader, options.envCapture).catch((err) => {
          console.warn(`[gallery.kings] failed to load ${spec.id}:`, err);
          return null;
        }),
      ),
    );
  }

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

  const [rubbleStoneMap, rubbleGltf, footAoMap] = await Promise.all([
    byId.has('king3')
      ? loadTexture(texLoader, `${baseUrl}/shared/rubble_stone_albedo.png`, THREE.SRGBColorSpace)
          .then((tex) => {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.magFilter = THREE.LinearFilter;
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            tex.generateMipmaps = true;
            tex.needsUpdate = true;
            return tex;
          })
          .catch(() => null)
      : Promise.resolve(null),
    byId.has('king3')
      ? gltfLoader.loadAsync(`${baseUrl}/king3/king3_rubble.glb`).catch((err) => {
          console.warn('[gallery.kings] failed to load king3_rubble.glb:', err);
          return null;
        })
      : Promise.resolve(null),
    loadTexture(texLoader, `${baseUrl}/shared/foot_contact_ao.png`, THREE.SRGBColorSpace)
      .then((tex) => {
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.magFilter = THREE.LinearFilter;
        tex.minFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        return tex;
      })
      .catch(() => null),
  ]);

  let king3Rubble: THREE.Mesh | null = null;
  if (rubbleGltf) {
    let loadedGeom: THREE.BufferGeometry | null = null;
    rubbleGltf.scene.traverse((obj) => {
      if (!loadedGeom && obj instanceof THREE.Mesh && obj.geometry) {
        loadedGeom = obj.geometry;
      }
    });
    if (loadedGeom) {
      const material = new THREE.MeshBasicMaterial({
        name: 'king3_rubble_mat',
        vertexColors: true,
        ...(rubbleStoneMap ? { map: rubbleStoneMap } : {}),
      });
      const mesh = new THREE.Mesh(loadedGeom, material);
      mesh.name = 'gallery_king3_rubble';
      const rubblePartId = 'gallery.broken-plinth-and-rubble-under-the-toppled-king';
      const rubbleStandIn = isPartStandIn(rubblePartId);
      mesh.userData = {
        standin: rubbleStandIn,
        isStandIn: rubbleStandIn,
        builtBy: 'script',
        areaId: '7',
        unit: 'gallery',
        part: 'king3_rubble',
        partId: rubblePartId,
        state: rubbleStandIn ? 'in work' : 'built',
        blocks: KING3_RUBBLE.chunks.length + KING3_RUBBLE.floorCount + KING3_RUBBLE.wedges.length,
        chips: KING3_RUBBLE.gravel.count,
      };
      king3Rubble = mesh;
      group.add(king3Rubble);
    }
  }

  const footContactAo = buildKingsFootContactAO(kings, footAoMap);
  if (footContactAo) group.add(footContactAo);

  const setLitTorches = (litFlags: readonly boolean[], timeS = 0): void => {
    allowOneFireUploadThisFrame();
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

export const FAR_KING_BOUNDING_SPHERE_RADIUS_M = 2.4;
export const FAR_KING_FRUSTUM_EDGE_MARGIN_NDC = 0.08;

const _swapViewMat = new THREE.Matrix4();
const _swapProjScreen = new THREE.Matrix4();
const _swapCheckFrustum = new THREE.Frustum();
const _swapCheckSphere = new THREE.Sphere();

/**
 * Builds a frustum from `camera` with its four side planes (left, right, bottom, top) widened
 * outward by `edgeMarginNdc` in clip/NDC space so a statue near the screen edge still counts as
 * in view. Works identically for symmetric desktop cameras and asymmetric XR stereo eye cameras,
 * and never mutates `camera.matrixWorld` (safe for XR eye cameras with `matrixWorldAutoUpdate = false`).
 */
export function setPaddedFrustumFromCamera(
  camera: THREE.Camera,
  edgeMarginNdc: number,
  outFrustum: THREE.Frustum,
): THREE.Frustum {
  _swapViewMat.copy(camera.matrixWorld).invert();
  _swapProjScreen.multiplyMatrices(camera.projectionMatrix, _swapViewMat);
  const me = _swapProjScreen.elements;
  const me0 = me[0]!, me1 = me[1]!, me2 = me[2]!, me3 = me[3]!;
  const me4 = me[4]!, me5 = me[5]!, me6 = me[6]!, me7 = me[7]!;
  const me8 = me[8]!, me9 = me[9]!, me10 = me[10]!, me11 = me[11]!;
  const me12 = me[12]!, me13 = me[13]!, me14 = me[14]!, me15 = me[15]!;
  const k = 1 + Math.max(0, edgeMarginNdc);
  const planes = outFrustum.planes;
  // Right:  k * row3 - row0 >= 0
  planes[0]!.setComponents(k * me3 - me0, k * me7 - me4, k * me11 - me8, k * me15 - me12).normalize();
  // Left:   k * row3 + row0 >= 0
  planes[1]!.setComponents(k * me3 + me0, k * me7 + me4, k * me11 + me8, k * me15 + me12).normalize();
  // Bottom: k * row3 + row1 >= 0
  planes[2]!.setComponents(k * me3 + me1, k * me7 + me5, k * me11 + me9, k * me15 + me13).normalize();
  // Top:    k * row3 - row1 >= 0
  planes[3]!.setComponents(k * me3 - me1, k * me7 - me5, k * me11 - me9, k * me15 - me13).normalize();
  // Far:    row3 - row2 >= 0
  planes[4]!.setComponents(me3 - me2, me7 - me6, me11 - me10, me15 - me14).normalize();
  // Near:   row3 + row2 >= 0 (WebGL clip z in [-1, 1])
  planes[5]!.setComponents(me3 + me2, me7 + me6, me11 + me10, me15 + me14).normalize();
  return outFrustum;
}

/**
 * Returns true if the statue bounding sphere at `center` intersects ANY player eye view (with
 * screen-edge margin). In a headset session pass `[leftEye, rightEye]`; a king counts as in view
 * if it is inside either eye's padded frustum. Empty `views` returns `true` (conservative hold).
 */
export function isFarKingInPlayerViews(
  center: readonly [number, number, number],
  views: readonly THREE.Camera[],
  statueRadiusM = FAR_KING_BOUNDING_SPHERE_RADIUS_M,
  edgeMarginNdc = FAR_KING_FRUSTUM_EDGE_MARGIN_NDC,
): boolean {
  if (views.length === 0) return true;
  _swapCheckSphere.center.set(center[0], center[1], center[2]);
  _swapCheckSphere.radius = statueRadiusM;
  for (let i = 0; i < views.length; i++) {
    setPaddedFrustumFromCamera(views[i]!, edgeMarginNdc, _swapCheckFrustum);
    if (_swapCheckFrustum.intersectsSphere(_swapCheckSphere)) {
      return true;
    }
  }
  return false;
}

function isObjectVisibleInHierarchy(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

export interface FarKingsFullModelsStatus {
  readonly firstPassReady: boolean;
  readonly allFullReady: boolean;
  readonly useLightTier: boolean;
  readonly order: readonly string[];
  readonly loadedIds: readonly string[];
  readonly pendingIds: readonly string[];
  readonly inFlightIds: readonly string[];
  readonly priorityPromotedIds: readonly string[];
  readonly deferredSwapHeldIds: readonly string[];
  readonly swappedIds: readonly string[];
}

export interface LoadedFarKingsLight extends LoadedGalleryKings {
  /**
   * First pass (Lead Ruling 538kx): downloads the WebP PBR maps, firelight sheets, and rubble/AO
   * extras for the already-mounted far `*_light.glb` meshes and upgrades every slot in place.
   * On desktop (`!isKingsLightTierActive()`), schedules the five full `.glb` models afterwards,
   * one at a time, nearest bay first, at lowest priority (or sooner at high priority when the
   * camera enters a king's switch distance). Quest / light tier keeps `*_light.glb` unchanged.
   */
  readonly upgradeWithFullAssets: () => Promise<void>;
  /** Resolves once all deferred full `.glb` models have finished loading (or immediately on light tier). */
  readonly whenFullModelsReady: () => Promise<void>;
  /** Read-only snapshot of first-pass vs deferred full-model load progress. */
  readonly getFullModelsStatus: () => FarKingsFullModelsStatus;
  /**
   * Called once per frame from the engine's player view only (desktop `[cam]` or XR `[leftEye, rightEye]`).
   * Never invoked from `onBeforeRender`, reflection captures, shadow passes, or other off-screen cameras.
   */
  readonly updatePlayerView: (views: readonly THREE.Camera[]) => void;
}

/**
 * Sorts far-king specs nearest bay first from the Gallery South Door (`z = -69`), i.e. descending
 * `captureCenter[2]`, preserving declaration order on ties (`king6, king3, king8, king4, king5`).
 */
export function orderFarKingSpecsNearestBayFirst(
  specs: readonly InWorkKingSpec[],
): InWorkKingSpec[] {
  return specs
    .map((spec, idx) => ({ spec, idx }))
    .sort((a, b) => (b.spec.captureCenter[2] - a.spec.captureCenter[2]) || (a.idx - b.idx))
    .map((entry) => entry.spec);
}

/**
 * Lean Door-4 loader (Lead Ruling 538hn): fetches ONLY the 5 far `*_light.glb` meshes
 * (~345.7 KB total, 5 requests) and mounts all 11 far king slots immediately with a warm gilded
 * material wired into the Gallery firelight + envCapture pipeline so zero plinths are empty when
 * Door 4 opens. Call `upgradeWithFullAssets()` afterwards in `gallery_kings_far` to attach the
 * WebP maps, baked fire sheets, rubble, and (on desktop) full GLBs in place.
 */
export async function loadFarKingsLightOnly(
  options: LoadGalleryKingsOptions = {},
): Promise<LoadedFarKingsLight> {
  const baseUrl = options.baseUrl ?? KINGS_BASE_URL;
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();
  const envCapture = options.envCapture;

  const group = new THREE.Group();
  group.name = 'gallery_in_work_kings_far';
  const kingsStandIn = isPartStandIn('gallery.gold-kings-eight-designs');
  group.userData = {
    standin: kingsStandIn,
    isStandIn: kingsStandIn,
    areaId: '7',
    unit: 'gallery',
    partId: 'gallery.gold-kings-eight-designs',
    status: kingsStandIn ? 'in work' : 'built',
  };

  const farIds = options.kingIds ?? (['king6', 'king3', 'king8', 'king4', 'king5'] as const);
  const specs = IN_WORK_KINGS.filter((spec) => farIds.includes(spec.id));

  // Fetch ONLY the 5 *_light.glb files (0 maps, 0 meta JSONs, 0 full GLBs)
  const lightResults = await Promise.all(
    specs.map(async (spec) => {
      const lightRel = spec.glb.replace(/\.glb$/i, '_light.glb');
      try {
        const gltf = await gltfLoader.loadAsync(`${baseUrl}/${lightRel}`);
        const geom = prepareLightKingGeometry(gltf);
        return geom ? { spec, gltf, geom } : null;
      } catch (err) {
        console.warn(`[gallery.kings] light-only load failed for ${spec.id}:`, err);
        return null;
      }
    }),
  );

  interface MountedSlotHandle {
    readonly spec: InWorkKingSpec;
    readonly sourceId: InWorkKingSpec['id'];
    readonly torchIndices: readonly number[];
    readonly root: THREE.Object3D;
    readonly mesh: THREE.Mesh;
    readonly lightGeom: THREE.BufferGeometry;
    readonly material: THREE.MeshStandardMaterial;
    readonly uniforms: GalleryLightUniforms;
    readonly sumScene: THREE.Scene;
    readonly sumGeom: THREE.PlaneGeometry;
    readonly disposables: Array<{ dispose(): void }>;
    readonly setLitTorches: (litFlags: readonly boolean[], timeS: number) => void;
    readonly attachUpgradedAssets: (assets: {
      albedo: THREE.Texture;
      normal: THREE.Texture;
      orm: THREE.Texture;
      fireLayers: readonly {
        torchIndex: number;
        tex: THREE.Texture;
        range: number;
        lampColor: readonly [number, number, number];
      }[];
      lampColor: readonly [number, number, number];
      fullGeom?: THREE.BufferGeometry;
    }) => void;
    readonly attachFullGeometry: (fullGeom: THREE.BufferGeometry) => void;
    readonly flushPendingFullGeometry: (views: readonly THREE.Camera[]) => boolean;
    readonly hasPendingFullGeometry: () => boolean;
    readonly isFullGeometrySwapped: () => boolean;
  }

  let latestLit: readonly boolean[] = options.lit ?? [];
  let latestTimeS = 0;

  const createMountedSlot = (params: {
    spec: InWorkKingSpec;
    sourceId: InWorkKingSpec['id'];
    torchIndices: readonly number[];
    root: THREE.Object3D;
    lightGeom: THREE.BufferGeometry;
    ownsGeom: boolean;
    sourceKingId?: string;
  }): MountedSlotHandle | null => {
    const { spec, sourceId, torchIndices, root, lightGeom, ownsGeom, sourceKingId } = params;
    const disposables: Array<{ dispose(): void }> = [];
    if (ownsGeom) disposables.push(lightGeom);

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

    let layerMaterials: Array<{ torchIndex: number; range: number; mat: THREE.ShaderMaterial }> = [];
    let upgraded = false;
    let fallbackScale = 0.0;
    let sumDirty = true;
    let hasSummed = false;
    const prevClear = new THREE.Color();

    const sumLayers = (renderer: THREE.WebGLRenderer): void => {
      if (!sumDirty) return;
      sumDirty = false;
      hasSummed = true;
      renderIntoSumTarget(renderer, sumTarget, prevClear, () => {
        if (upgraded) {
          renderer.setClearColor(0x000000, 1);
          renderer.clear();
          renderer.render(sumScene, sumCamera);
        } else {
          // Warm torch-driven fill matching average baked king firelight before WebP sheets land
          renderer.setClearColor(
            new THREE.Color(0.24 * fallbackScale, 0.12 * fallbackScale, 0.036 * fallbackScale),
            1,
          );
          renderer.clear();
        }
      });
    };

    const uniforms = createGalleryLightUniforms({
      lightTex: sumTarget.texture,
      bakeLampColor: KING_FIRE_BAKE_LAMP_COLOR,
      fixedLightDistances: [
        GALLERY_LIGHTING_CONFIG.torchLiveDistanceM,
        GALLERY_LIGHTING_CONFIG.torchLiveDistanceM,
      ],
    });
    uniforms.uGalleryTint.value.copy(
      computeBakeTint(GALLERY_LIGHTING_CONFIG.flameColorLinear, KING_FIRE_BAKE_LAMP_COLOR),
    );

    const material = new THREE.MeshStandardMaterial({
      name: `${spec.id}_mat`,
      color: new THREE.Color(0xc29848),
      roughness: 0.44,
      metalness: 0.88,
    });
    applyGalleryFireLight(material, {
      uniforms,
      instanced: false,
      decodeRgbmPow4: false,
    });
    applyGalleryKingClamp(material);
    disposables.push(material);

    let mainMesh: THREE.Mesh | null = null;
    let hookedRenderer = false;
    const slotRenderOrder = spec.slot === 'right_1' ? -2 : spec.slot === 'left_2' || spec.slot === 'right_2' ? -1 : 0;
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (!mainMesh) mainMesh = obj;
        obj.geometry = lightGeom;
        obj.material = material;
        obj.castShadow = false;
        obj.receiveShadow = false;
        obj.renderOrder = slotRenderOrder;
        const kingStandIn = isPartStandIn('gallery.gold-kings-eight-designs');
        obj.userData = {
          standin: kingStandIn,
          isStandIn: kingStandIn,
          status: kingStandIn ? 'in work' : 'built',
          builtBy: 'blender',
          areaId: '7',
          unit: 'gallery',
          partId: 'gallery.gold-kings-eight-designs',
          kingId: spec.id,
          ...(sourceKingId ? { sourceKingId } : {}),
          slot: spec.slot,
          sourceBranch: spec.sourceBranch,
          sourceCommit: spec.sourceCommit,
        };
        if (!hookedRenderer) {
          hookedRenderer = true;
          envCapture?.registerPrePass(obj, sumLayers);
          const prevRender = obj.onBeforeRender;
          obj.onBeforeRender = function (renderer, scene, camera, geometry, mat, grp) {
            pumpFireTextureUpload(renderer);
            sumLayers(renderer);
            prevRender.call(this, renderer, scene, camera, geometry, mat, grp);
          };
        } else {
          obj.onBeforeRender = () => {};
        }
      }
    });

    if (!mainMesh) {
      for (const d of disposables) d.dispose();
      return null;
    }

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
      if (upgraded) {
        let changed = !hasSummed;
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
      } else {
        let sum = 0;
        let litCount = 0;
        for (const ti of torchIndices) {
          if (litFlags[ti]) {
            sum += torchFlicker(ti, timeS);
            litCount++;
          }
        }
        const nextFallback = litCount > 0 ? Math.min(1.15, (sum / Math.max(1, torchIndices.length)) * 1.15) : 0.12;
        if (!hasSummed || Math.abs(nextFallback - fallbackScale) > 1e-4) {
          fallbackScale = nextFallback;
          sumDirty = true;
        }
      }
    };

    let fullAttached = false;
    let pendingFullGeom: THREE.BufferGeometry | null = null;

    const commitFullGeometry = (fullGeom: THREE.BufferGeometry): void => {
      if (!mainMesh || fullAttached) return;
      fullAttached = true;
      pendingFullGeom = null;
      mainMesh.geometry = fullGeom;
      if (spec.lodSwitchM) {
        const unregister = registerKingLod({
          id: spec.id,
          mesh: mainMesh,
          fullGeom,
          lowGeom: lightGeom,
          worldCenter: spec.captureCenter,
          switchToFullM: spec.lodSwitchM[0],
          switchToLowM: spec.lodSwitchM[1],
          initialIsLow: false,
        });
        disposables.push({ dispose: unregister });
      }
      envCapture?.markDirty();
    };

    const attachFullGeometry: MountedSlotHandle['attachFullGeometry'] = (fullGeom) => {
      if (!mainMesh || fullAttached) return;
      // Never commit inside an async fetch callback or per-camera render hook (Ruling 538ln):
      // queue until the engine's once-per-frame player-view check verifies this king is off-screen.
      pendingFullGeom = fullGeom;
    };

    const flushPendingFullGeometry: MountedSlotHandle['flushPendingFullGeometry'] = (views) => {
      if (!mainMesh || !pendingFullGeom || fullAttached) return false;
      if (isObjectVisibleInHierarchy(mainMesh) && isFarKingInPlayerViews(spec.captureCenter, views)) {
        return false;
      }
      commitFullGeometry(pendingFullGeom);
      return true;
    };

    const hasPendingFullGeometry: MountedSlotHandle['hasPendingFullGeometry'] = () =>
      pendingFullGeom !== null && !fullAttached;

    const isFullGeometrySwapped: MountedSlotHandle['isFullGeometrySwapped'] = () => fullAttached;

    const attachUpgradedAssets: MountedSlotHandle['attachUpgradedAssets'] = ({
      albedo,
      normal,
      orm,
      fireLayers,
      lampColor,
      fullGeom,
    }) => {
      const nextLayers: Array<{ torchIndex: number; range: number; mat: THREE.ShaderMaterial }> = [];
      for (let i = 0; i < fireLayers.length; i++) {
        const fl = fireLayers[i]!;
        const ti = torchIndices[i] ?? fl.torchIndex;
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
        nextLayers.push({ torchIndex: ti, range: fl.range, mat });
        disposables.push(mat);
      }
      layerMaterials = nextLayers;
      uniforms.uGalleryTint.value.copy(
        computeBakeTint(GALLERY_LIGHTING_CONFIG.flameColorLinear, lampColor),
      );

      material.color.setHex(0xffffff);
      material.map = albedo;
      material.normalMap = normal;
      material.normalScale.set(KING_NORMAL_SCALE, KING_NORMAL_SCALE);
      material.aoMap = orm;
      material.aoMapIntensity = 1.0;
      material.roughnessMap = orm;
      material.roughness = 1.0;
      material.metalnessMap = orm;
      material.metalness = 1.0;
      material.needsUpdate = true;

      if (fullGeom) attachFullGeometry(fullGeom);

      upgraded = true;
      hasSummed = false;
      sumDirty = true;
      setLitTorches(latestLit, latestTimeS);
      envCapture?.markDirty();
    };

    return {
      spec,
      sourceId,
      torchIndices,
      root,
      mesh: mainMesh,
      lightGeom,
      material,
      uniforms,
      sumScene,
      sumGeom,
      disposables,
      setLitTorches,
      attachUpgradedAssets,
      attachFullGeometry,
      flushPendingFullGeometry,
      hasPendingFullGeometry,
      isFullGeometrySwapped,
    };
  };

  const handles: MountedSlotHandle[] = [];
  const primaryById = new Map<string, { spec: InWorkKingSpec; root: THREE.Object3D; geom: THREE.BufferGeometry }>();

  for (const res of lightResults) {
    if (!res) continue;
    const { spec, gltf, geom } = res;
    const root = gltf.scene;
    root.name = `gallery_built_${spec.id}`;
    if (spec.localOriginPlacement) {
      const p = spec.localOriginPlacement;
      root.position.set(p.base[0] + p.offsetM[0], p.base[1] + p.offsetM[1], p.base[2] + p.offsetM[2]);
      root.rotation.order = 'YXZ';
      root.rotation.set((p.tiltXDeg ?? 0) * DEG2RAD, p.turnYDeg * DEG2RAD, p.tiltZDeg * DEG2RAD);
    }
    if ((spec.localOriginPlacement?.tiltZDeg ?? 0) === 0) {
      root.userData.seat = seatKingOnPlinth(root);
      reportSeat(spec.id, root);
    }
    const handle = createMountedSlot({
      spec,
      sourceId: spec.id,
      torchIndices: spec.fireSheets.map((s) => s.torchIndex),
      root,
      lightGeom: geom,
      ownsGeom: true,
    });
    if (handle) {
      handles.push(handle);
      primaryById.set(spec.id, { spec, root, geom });
    }
  }

  for (const cloneSpec of FAR_BAY_KING_CLONES) {
    const src = primaryById.get(cloneSpec.sourceId);
    if (!src) continue;
    const root = src.root.clone(true);
    root.name = `gallery_built_${cloneSpec.id}`;
    if (cloneSpec.localOriginPlacement) {
      const p = cloneSpec.localOriginPlacement;
      root.position.set(p.base[0] + p.offsetM[0], p.base[1] + p.offsetM[1], p.base[2] + p.offsetM[2]);
      root.rotation.order = 'YXZ';
      root.rotation.set((p.tiltXDeg ?? 0) * DEG2RAD, p.turnYDeg * DEG2RAD, p.tiltZDeg * DEG2RAD);
    } else if (cloneSpec.worldTranslateZ !== undefined) {
      root.position.set(0, 0, cloneSpec.worldTranslateZ);
      root.rotation.set(0, 0, 0);
    }
    if ((cloneSpec.localOriginPlacement?.tiltZDeg ?? 0) === 0) {
      root.userData.seat = seatKingOnPlinth(root);
      reportSeat(cloneSpec.id, root);
    }
    const spec: InWorkKingSpec = {
      ...src.spec,
      id: cloneSpec.id,
      slot: cloneSpec.slot,
      label: cloneSpec.label,
      captureCenter: cloneSpec.captureCenter,
      stagingClipBox: cloneSpec.stagingClipBox,
      ...(cloneSpec.localOriginPlacement ? { localOriginPlacement: cloneSpec.localOriginPlacement } : {}),
    };
    const handle = createMountedSlot({
      spec,
      sourceId: cloneSpec.sourceId,
      torchIndices: cloneSpec.fireTorchIndices,
      root,
      lightGeom: src.geom,
      ownsGeom: false,
      sourceKingId: cloneSpec.sourceId,
    });
    if (handle) handles.push(handle);
  }

  const kings: LoadedGalleryKing[] = handles.map((h) => ({
    spec: h.spec,
    root: h.root,
    material: h.material,
    uniforms: h.uniforms,
    setLitTorches: h.setLitTorches,
    dispose: () => {
      for (const d of h.disposables) d.dispose();
    },
  }));

  for (const k of kings) {
    k.setLitTorches(latestLit, 0);
    group.add(k.root);
  }

  let upgradePromise: Promise<void> | null = null;
  let disposed = false;
  const sharedDisposables: Array<{ dispose(): void }> = [];
  let king3Rubble: THREE.Mesh | null = null;
  let footContactAo: THREE.Mesh | null = null;

  // Ruling 538kx: deferred full desktop GLBs (nearest bay first, 1 at a time, lowest priority,
  // or sooner at high priority when the camera approaches within switch distance).
  const orderedFullSpecs = orderFarKingSpecsNearestBayFirst(
    specs.filter((s) => primaryById.has(s.id)),
  );
  const specById = new Map<string, InWorkKingSpec>(orderedFullSpecs.map((s) => [s.id, s]));
  const pendingFullIds = new Set<string>(orderedFullSpecs.map((s) => s.id));
  const inFlightFull = new Map<string, Promise<void>>();
  const loadedFullIds: string[] = [];
  const priorityPromotedIds: string[] = [];
  let firstPassReady = false;
  let allFullReady = false;
  let deferredStarted = false;
  let activeLightTier = isKingsLightTierActive();
  let resolveAllFull: (() => void) | null = null;
  const allFullPromise = new Promise<void>((resolve) => {
    resolveAllFull = resolve;
  });
  const _obsCamPos = new THREE.Vector3();

  const getFullModelsStatus = (): FarKingsFullModelsStatus => ({
    firstPassReady,
    allFullReady,
    useLightTier: activeLightTier,
    order: orderedFullSpecs.map((s) => s.id),
    loadedIds: [...loadedFullIds],
    pendingIds: [...pendingFullIds],
    inFlightIds: [...inFlightFull.keys()],
    priorityPromotedIds: [...priorityPromotedIds],
    deferredSwapHeldIds: handles
      .filter((h) => h.hasPendingFullGeometry())
      .map((h) => h.spec.id),
    swappedIds: handles
      .filter((h) => h.isFullGeometrySwapped())
      .map((h) => h.spec.id),
  });

  const markAllFullCompleteIfDone = (): void => {
    if (allFullReady) return;
    if (pendingFullIds.size === 0 && inFlightFull.size === 0) {
      allFullReady = true;
      resolveAllFull?.();
    }
  };

  const loadFullKingGlb = async (
    url: string,
    priority: 'low' | 'high',
  ): Promise<THREE.BufferGeometry | null> => {
    const resolved = resolveHostedAssetUrl(url);
    let gltf: { scene: THREE.Object3D } | null = null;
    if (typeof fetch === 'function') {
      let resp: Response;
      try {
        resp = await fetch(resolved, { priority } as RequestInit);
      } catch {
        resp = await fetch(resolved);
      }
      if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${resolved}`);
      const buf = await resp.arrayBuffer();
      const baseDir = resolved.slice(0, resolved.lastIndexOf('/') + 1);
      gltf = await gltfLoader.parseAsync(buf, baseDir);
    } else {
      gltf = await gltfLoader.loadAsync(url);
    }
    if (!gltf) return null;
    let geom: THREE.BufferGeometry | null = null;
    gltf.scene.traverse((obj) => {
      if (!geom && obj instanceof THREE.Mesh && obj.geometry) {
        geom = obj.geometry;
      }
    });
    return geom;
  };

  const fetchAndAttachFullModel = (
    sourceId: string,
    priority: 'low' | 'high',
  ): Promise<void> => {
    if (disposed || activeLightTier) return Promise.resolve();
    const existing = inFlightFull.get(sourceId);
    if (existing) return existing;
    if (!pendingFullIds.has(sourceId)) return Promise.resolve();
    const spec = specById.get(sourceId);
    if (!spec) {
      pendingFullIds.delete(sourceId);
      markAllFullCompleteIfDone();
      return Promise.resolve();
    }
    pendingFullIds.delete(sourceId);
    if (priority === 'high' && !priorityPromotedIds.includes(sourceId)) {
      priorityPromotedIds.push(sourceId);
    }
    const p = (async () => {
      try {
        const fullGeom = await loadFullKingGlb(`${baseUrl}/${spec.glb}`, priority);
        if (disposed) {
          fullGeom?.dispose();
          return;
        }
        if (fullGeom) {
          sharedDisposables.push(fullGeom);
          for (const h of handles) {
            if (h.sourceId === sourceId) {
              h.attachFullGeometry(fullGeom);
            }
          }
          loadedFullIds.push(sourceId);
        }
      } catch (err) {
        console.warn(`[gallery.kings] deferred full GLB failed for ${sourceId}:`, err);
      } finally {
        inFlightFull.delete(sourceId);
        markAllFullCompleteIfDone();
      }
    })();
    inFlightFull.set(sourceId, p);
    return p;
  };

  const startDeferredFullModels = (): void => {
    if (deferredStarted || disposed) return;
    deferredStarted = true;
    if (activeLightTier || pendingFullIds.size === 0) {
      pendingFullIds.clear();
      markAllFullCompleteIfDone();
      return;
    }
    void (async () => {
      while (!disposed && pendingFullIds.size > 0) {
        const nextId = pendingFullIds.values().next().value as string | undefined;
        if (!nextId) break;
        await fetchAndAttachFullModel(nextId, 'low');
      }
      if (inFlightFull.size > 0) {
        await Promise.all([...inFlightFull.values()]);
      }
      markAllFullCompleteIfDone();
    })();
  };

  // Once-per-frame player-view check (Ruling 538ln):
  // 1) Flush any downloaded `lightGeom -> fullGeom` swap ONLY when the statue is hidden or outside
  //    every active player eye frustum (plus screen-edge margin). Reflection captures, shadow passes,
  //    and any other off-screen camera never call this.
  // 2) Proximity preemption: if the player comes within a far king's switch distance before its
  //    turn in the serial low-priority queue, start fetching that king immediately at high priority.
  const updatePlayerView = (views: readonly THREE.Camera[]): void => {
    if (disposed || views.length === 0) return;
    for (const h of handles) {
      if (h.hasPendingFullGeometry()) {
        h.flushPendingFullGeometry(views);
      }
    }
    if (activeLightTier || !firstPassReady || pendingFullIds.size === 0) return;
    _obsCamPos.setFromMatrixPosition(views[0]!.matrixWorld);
    for (const h of handles) {
      if (!pendingFullIds.has(h.sourceId)) continue;
      const triggerDistM = h.spec.lodSwitchM ? h.spec.lodSwitchM[1] : 11.5;
      const c = h.spec.captureCenter;
      const dx = _obsCamPos.x - c[0];
      const dy = _obsCamPos.y - c[1];
      const dz = _obsCamPos.z - c[2];
      if (dx * dx + dy * dy + dz * dz <= triggerDistM * triggerDistM) {
        void fetchAndAttachFullModel(h.sourceId, 'high');
      }
    }
  };

  group.userData.farFullModelsStatus = getFullModelsStatus;
  if (typeof window !== 'undefined') {
    (window as unknown as Record<string, unknown>).__DTE_FAR_KINGS_FULL_STATUS__ = getFullModelsStatus;
  }

  const upgradeWithFullAssets = (): Promise<void> => {
    if (upgradePromise) return upgradePromise;
    upgradePromise = (async () => {
      activeLightTier = isKingsLightTierActive();
      const loadedBySource = new Map<
        string,
        {
          albedo: THREE.Texture;
          normal: THREE.Texture;
          orm: THREE.Texture;
          fireLayers: readonly {
            torchIndex: number;
            tex: THREE.Texture;
            range: number;
            lampColor: readonly [number, number, number];
          }[];
          lampColor: readonly [number, number, number];
        }
      >();

      // First pass (Ruling 538kx): maps + fire sheets + rubble ONLY on the already-mounted
      // *_light.glb meshes. The 5 full desktop GLBs (~16.26 MB) load afterwards one at a time.
      await Promise.all(
        specs.map(async (spec) => {
          if (!primaryById.has(spec.id)) return;
          try {
            const [albedo, normal, orm, resolvedFireLayers] = await Promise.all([
              loadTexture(texLoader, `${baseUrl}/${spec.albedo}`, THREE.SRGBColorSpace),
              loadTexture(texLoader, `${baseUrl}/${spec.normal}`, THREE.NoColorSpace),
              loadTexture(texLoader, `${baseUrl}/${spec.orm}`, THREE.NoColorSpace),
              Promise.all(
                spec.fireSheets.map(async (sheet) => {
                  const [tex, metaResp] = await Promise.all([
                    loadFireTexture(texLoader, `${baseUrl}/${sheet.file}`, {
                      priority: fireSheetUploadPriority(sheet.file, sheet.torchIndex),
                    }),
                    fetch(resolveHostedAssetUrl(`${baseUrl}/${sheet.metaFile}`)),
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
            ]);

            if (disposed) {
              albedo.dispose();
              normal.dispose();
              orm.dispose();
              for (const fl of resolvedFireLayers) fl.tex.dispose();
              return;
            }

            sharedDisposables.push(albedo, normal, orm);
            for (const fl of resolvedFireLayers) sharedDisposables.push(fl.tex);

            const lampColor = resolvedFireLayers[0]?.lampColor ?? KING_FIRE_BAKE_LAMP_COLOR;
            loadedBySource.set(spec.id, {
              albedo,
              normal,
              orm,
              fireLayers: resolvedFireLayers,
              lampColor,
            });
          } catch (err) {
            console.warn(`[gallery.kings] upgrade failed for ${spec.id}:`, err);
          }
        }),
      );

      if (disposed) return;

      for (const h of handles) {
        const assets = loadedBySource.get(h.sourceId);
        if (assets) h.attachUpgradedAssets(assets);
      }

      const [rubbleStoneMap, rubbleGltf, footAoMap] = await Promise.all([
        primaryById.has('king3')
          ? loadTexture(texLoader, `${baseUrl}/shared/rubble_stone_albedo.png`, THREE.SRGBColorSpace)
              .then((tex) => {
                tex.wrapS = THREE.RepeatWrapping;
                tex.wrapT = THREE.RepeatWrapping;
                tex.magFilter = THREE.LinearFilter;
                tex.minFilter = THREE.LinearMipmapLinearFilter;
                tex.generateMipmaps = true;
                tex.needsUpdate = true;
                return tex;
              })
              .catch(() => null)
          : Promise.resolve(null),
        primaryById.has('king3')
          ? gltfLoader.loadAsync(`${baseUrl}/king3/king3_rubble.glb`).catch((err) => {
              console.warn('[gallery.kings] failed to load king3_rubble.glb:', err);
              return null;
            })
          : Promise.resolve(null),
        loadTexture(texLoader, `${baseUrl}/shared/foot_contact_ao.png`, THREE.SRGBColorSpace)
          .then((tex) => {
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.magFilter = THREE.LinearFilter;
            tex.minFilter = THREE.LinearFilter;
            tex.generateMipmaps = false;
            tex.needsUpdate = true;
            return tex;
          })
          .catch(() => null),
      ]);

      if (disposed) {
        rubbleStoneMap?.dispose();
        footAoMap?.dispose();
        return;
      }

      if (rubbleGltf) {
        let loadedGeom: THREE.BufferGeometry | null = null;
        rubbleGltf.scene.traverse((obj) => {
          if (!loadedGeom && obj instanceof THREE.Mesh && obj.geometry) {
            loadedGeom = obj.geometry;
          }
        });
        if (loadedGeom) {
          const rubbleMat = new THREE.MeshBasicMaterial({
            name: 'king3_rubble_mat',
            vertexColors: true,
            ...(rubbleStoneMap ? { map: rubbleStoneMap } : {}),
          });
          const mesh = new THREE.Mesh(loadedGeom, rubbleMat);
          mesh.name = 'gallery_king3_rubble';
          const rubblePartId = 'gallery.broken-plinth-and-rubble-under-the-toppled-king';
          const rubbleStandIn = isPartStandIn(rubblePartId);
          mesh.userData = {
            standin: rubbleStandIn,
            isStandIn: rubbleStandIn,
            builtBy: 'script',
            areaId: '7',
            unit: 'gallery',
            part: 'king3_rubble',
            partId: rubblePartId,
            state: rubbleStandIn ? 'in work' : 'built',
            blocks: KING3_RUBBLE.chunks.length + KING3_RUBBLE.floorCount + KING3_RUBBLE.wedges.length,
            chips: KING3_RUBBLE.gravel.count,
          };
          king3Rubble = mesh;
          group.add(king3Rubble);
        }
      }

      footContactAo = buildKingsFootContactAO(kings, footAoMap);
      if (footContactAo) group.add(footContactAo);

      firstPassReady = true;
      startDeferredFullModels();
    })();
    return upgradePromise;
  };

  const setLitTorches = (litFlags: readonly boolean[], timeS = 0): void => {
    allowOneFireUploadThisFrame();
    latestLit = litFlags;
    latestTimeS = timeS;
    for (const k of kings) {
      k.setLitTorches(litFlags, timeS);
    }
  };

  return {
    group,
    kings,
    setLitTorches,
    upgradeWithFullAssets,
    whenFullModelsReady: () => allFullPromise,
    getFullModelsStatus,
    updatePlayerView,
    dispose: () => {
      disposed = true;
      pendingFullIds.clear();
      if (
        typeof window !== 'undefined' &&
        (window as unknown as Record<string, unknown>).__DTE_FAR_KINGS_FULL_STATUS__ === getFullModelsStatus
      ) {
        delete (window as unknown as Record<string, unknown>).__DTE_FAR_KINGS_FULL_STATUS__;
      }
      markAllFullCompleteIfDone();
      for (const k of kings) k.dispose();
      for (const d of sharedDisposables) d.dispose();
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
