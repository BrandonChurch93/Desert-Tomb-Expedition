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
import { applyGalleryKingClamp, seatKingOnPlinth } from '../polish';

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
import { KING_NORMAL_SCALE, applyKingSatinGold, kingTuneForSlot } from './surface';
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
  const sumLayers = (renderer: THREE.WebGLRenderer): void => {
    if (!sumDirty) return;
    sumDirty = false;
    const prevTarget = renderer.getRenderTarget();
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    const prevAutoClear = renderer.autoClear;
    const prevClear = new THREE.Color();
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
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.material = material;
      obj.castShadow = false;
      obj.receiveShadow = false;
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
    for (const lm of layerMaterials) {
      const on = Boolean(litFlags[lm.torchIndex]);
      lm.mat.visible = on;
      lm.mat.uniforms.uScale!.value = on ? lm.range * torchFlicker(lm.torchIndex, timeS) : 0;
    }
    sumDirty = true;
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

async function loadSingleKing(
  spec: InWorkKingSpec,
  baseUrl: string,
  gltfLoader: GLTFLoader,
  texLoader: THREE.TextureLoader,
  envCapture?: GalleryEnvCapture,
): Promise<LoadedPrimaryKing> {
  const disposables: Array<{ dispose(): void }> = [];

  const [gltf, albedo, normal, orm, fireLayers] = await Promise.all([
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
  ]);

  disposables.push(albedo, normal, orm);
  for (const fl of fireLayers) disposables.push(fl.tex);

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
  for (const fl of fireLayers) {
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
  const sumLayers = (renderer: THREE.WebGLRenderer): void => {
    if (!sumDirty) return;
    sumDirty = false;
    const prevTarget = renderer.getRenderTarget();
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    const prevAutoClear = renderer.autoClear;
    const prevClear = new THREE.Color();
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
    renderer.setClearColor(prevClear, prevAlpha);
    renderer.autoClear = prevAutoClear;
    renderer.shadowMap.autoUpdate = prevShadow;
    renderer.xr.enabled = prevXr;
  };

  const lampColor = fireLayers[0]?.lampColor ?? KING_FIRE_BAKE_LAMP_COLOR;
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
  applyKingSatinGold(material, kingTuneForSlot(spec.slot));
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
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.material = material;
      obj.castShadow = false;
      obj.receiveShadow = false;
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
      if (!hookedRenderer) {
        hookedRenderer = true;
        const prevRender = obj.onBeforeRender;
        obj.onBeforeRender = function (renderer, scene, camera, geometry, mat, group) {
          sumLayers(renderer);
          prevRender.call(this, renderer, scene, camera, geometry, mat, group);
        };
      }
      disposables.push(obj.geometry);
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
    for (const lm of layerMaterials) {
      const on = Boolean(litFlags[lm.torchIndex]);
      lm.mat.visible = on;
      lm.mat.uniforms.uScale!.value = on ? lm.range * torchFlicker(lm.torchIndex, timeS) : 0;
    }
    sumDirty = true;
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
      normal,
      orm,
      fireLayers,
      lampColor,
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
 * Every vertex carries a colour worked out here: shade toward the pillar-3 torch's fire point and upward, a dark
 * dusty contact at the bottom, sand dust on what looks up, and pits. The material is a lit, rough stone (no metal,
 * no gloss, no emissive, no light of its own): it takes the hall's fires and the walker's torch, and is dark where
 * they do not reach (as an unlit material it stood pale in the dark hall).
 */
export const KING3_RUBBLE_LIGHT = {
  /**
   * Round 17: the floor's baked firelight at the heap's place, as irradiance on a face that looks up (the look.file
   * flame colour times this strength). The floor's own sheets belong to the floor's builder and are not reached
   * from here; the strength is set so that the heap's mean L* at the look view comes within 10 of the floor beside it.
   */
  strength: 4.2,
  /** The plinths' grey-tan limestone, toward which the heap's own tan is drawn, and by how much (under the warm fire the tan alone read orange). */
  stoneSrgb: [0.8, 0.75, 0.68] as readonly [number, number, number],
  stoneShare: 0.6,
  /** The hall torches whose light falls on the heap (King 3's own four), and each one's share. */
  torches: [
    [1, 0.5],
    [2, 0.2],
    [9, 0.2],
    [10, 0.1],
  ] as readonly (readonly [number, number])[],
  /** Share of that light a face turned from the fire and looking down still takes. */
  least: 0.3,
  /** Contact shadow on the floor: its darkest opacity under a block, and how far it reaches past the block (of its size). */
  contactOpacity: 0.55,
  contactReach: 1.7,
} as const;

/** Sets how much of the floor's baked firelight the heap takes, from the hall's lit torches (0: all out). */
export function setKing3RubbleLit(mesh: THREE.Mesh, litFlags: readonly boolean[]): void {
  const u = mesh.userData.floorLight as { value: THREE.Vector3 } | undefined;
  if (!u) return;
  let share = 0;
  for (const [index, w] of KING3_RUBBLE_LIGHT.torches) if (litFlags[index]) share += w;
  const f = GALLERY_LIGHTING_CONFIG.flameColorLinear;
  u.value.set(f[0], f[1], f[2]).multiplyScalar(KING3_RUBBLE_LIGHT.strength * share);
}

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
  const bakes = new Float32Array(total);

  const lit = new THREE.Color().setRGB(...R.litSrgb, THREE.SRGBColorSpace);
  const shadeCol = new THREE.Color().setRGB(...R.shadeSrgb, THREE.SRGBColorSpace);
  const contact = new THREE.Color().setRGB(...R.contactSrgb, THREE.SRGBColorSpace);
  const dust = new THREE.Color().setRGB(...R.dustSrgb, THREE.SRGBColorSpace);
  const stone = new THREE.Color().setRGB(...KING3_RUBBLE_LIGHT.stoneSrgb, THREE.SRGBColorSpace);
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
  let out = 0;

  const paint = (p: THREE.Vector3, n: THREE.Vector3, baseY: number, fade: number, dustShare: number, noise: number, noise2: number): void => {
    toFire.copy(fire).sub(p).normalize();
    // round 7: deeper fracture shadows (no floor to speak of), so a face turned from the fire goes dark
    const shade = Math.min(1, 0.02 + 0.72 * Math.max(0, n.dot(toFire)) + 0.28 * Math.max(0, n.y));
    // round 17: the colour is the stone's own (near the plinths' and the floor's), not painted light: the light comes
    // from the floor's baked firelight at the heap's place (bakes, below) and from the live lights. A fracture turned
    // from the fire keeps a little of the old shade as dirt in the break.
    col.copy(shadeCol).lerp(lit, 0.72 + 0.28 * shade).lerp(stone, KING3_RUBBLE_LIGHT.stoneShare * (0.6 + 0.4 * shade));
    // sand dust lies on what looks up
    const up = Math.min(1, Math.max(0, (n.y - 0.3) / 0.55));
    dustLit.copy(dust);
    col.lerp(dustLit, Math.min(1, dustShare * (0.35 + 0.65 * up) * (0.7 + 0.6 * noise2)));
    // pits
    col.multiplyScalar(0.8 + 0.24 * noise);
    // darker dusty contact where the stone meets the sand
    const k = Math.min(1, Math.max(0, (p.y - baseY) / fade));
    col.lerpColors(contact, col.clone(), 0.5 + 0.5 * k * k);
    // how much of the floor's firelight this corner takes: all of it looking up and toward the fire, the least turned
    // away, and less down in the contact where the stones shade one another
    bakes[out / 3] = (KING3_RUBBLE_LIGHT.least + (1 - KING3_RUBBLE_LIGHT.least) * shade) * (0.45 + 0.55 * k);
    positions[out] = p.x;
    positions[out + 1] = p.y;
    positions[out + 2] = p.z;
    colours[out] = col.r;
    colours[out + 1] = col.g;
    colours[out + 2] = col.b;
    out += 3;
  };

  // ---- the blocks: rounded cubes, pitted, each with one broken face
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
    const cutAt = 0.5 + 0.3 * rubbleHash(bi, 4, 0, R.seed);
    for (let v = 0; v < bigPos.count; v++) {
      const dx = bigPos.getX(v);
      const dy = bigPos.getY(v);
      const dz = bigPos.getZ(v);
      const cube = 1 / Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
      const scale =
        (1 - R.boxiness + R.boxiness * cube * 0.82) * (1 + R.pit * (rubbleHash(q3(dx), q3(dy), q3(dz), R.seed + bi) * 2 - 1));
      const w = world[v].set(dx * scale, dy * scale, dz * scale);
      const over = w.dot(cut) - cutAt;
      if (over > 0) w.addScaledVector(cut, -over * 0.92);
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
    for (let v = 0; v < bigPos.count; v += 3) {
      faceN.copy(e1.copy(world[v + 1]).sub(world[v])).cross(e2.copy(world[v + 2]).sub(world[v])).normalize();
      for (let k = 0; k < 3; k++) {
        const id = ids[v + k];
        // round 7: mostly the face's own normal, a little of the smooth corner: angular fractured stone
        nrm.set(acc[id * 3], acc[id * 3 + 1], acc[id * 3 + 2]).normalize().multiplyScalar(0.3).add(faceN).normalize();
        paint(
          world[v + k],
          nrm,
          blk.baseY,
          R.contactFadeM,
          R.blockDust,
          rubbleHash(id, bi, 11, R.seed),
          rubbleHash(id, bi, 23, R.seed),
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
    for (let v = 0; v < smallPos.count; v += 3) {
      a.fromBufferAttribute(smallPos, v).applyMatrix4(m);
      b.fromBufferAttribute(smallPos, v + 1).applyMatrix4(m);
      c.fromBufferAttribute(smallPos, v + 2).applyMatrix4(m);
      faceN.copy(e1.copy(b).sub(a)).cross(e2.copy(c).sub(a)).normalize();
      const noise = rubbleHash(ci, v, 31, R.seed);
      const noise2 = rubbleHash(ci, v, 47, R.seed);
      paint(a, faceN, chip.baseY, chip.halfSize[1] * 1.2, chip.dust, noise, noise2);
      paint(b, faceN, chip.baseY, chip.halfSize[1] * 1.2, chip.dust, noise, noise2);
      paint(c, faceN, chip.baseY, chip.halfSize[1] * 1.2, chip.dust, noise, noise2);
    }
  });
  big.dispose();
  small.dispose();

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.setAttribute('aRubbleBake', new THREE.BufferAttribute(bakes, 1));
  // each triangle's own normal (the corners are not shared): the stone is lit, face by face
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  // a lit stone: it takes the hall's fires and the walker's torch and falls dark where they do not reach (unlit, it
  // stood pale in the dark hall); rough, no metal, no mirror of the room; the painted vertex colours are kept
  const material = new THREE.MeshStandardMaterial({
    name: 'king3_rubble_mat',
    vertexColors: true,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.0,
  });
  // round 17: the heap stands in the floor's light. The floor's baked firelight at the heap's place is added as
  // irradiance, the way the hall's law adds it on the floor (no light of its own: with the torches out it is nought)
  const floorLight = { value: new THREE.Vector3() };
  material.onBeforeCompile = (shader): void => {
    shader.uniforms.uRubbleFloorLight = floorLight;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aRubbleBake;\nvarying float vRubbleBake;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRubbleBake = aRubbleBake;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRubbleFloorLight;\nvarying float vRubbleBake;')
      .replace(
        '#include <lights_fragment_maps>',
        '#include <lights_fragment_maps>\nirradiance += uRubbleFloorLight * vRubbleBake;',
      );
  };
  material.customProgramCacheKey = (): string => 'king3_rubble_floor_light';
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'gallery_king3_rubble';

  // a soft contact shadow on the floor: one faded dark disc under every block and one wide one under the apron
  const SEG = 20;
  const discs: Array<[number, number, number, number]> = blocks
    .filter((blk) => blk.baseY === R.floorY)
    .map((blk) => [
      blk.position[0],
      blk.position[2],
      Math.max(blk.halfSize[0], blk.halfSize[2]) * KING3_RUBBLE_LIGHT.contactReach,
      KING3_RUBBLE_LIGHT.contactOpacity,
    ]);
  discs.push([R.gravel.centre[0], R.gravel.centre[1], Math.max(R.gravel.sigma[0], R.gravel.sigma[1]) * 1.6, KING3_RUBBLE_LIGHT.contactOpacity * 0.6]);
  const sp = new Float32Array(discs.length * SEG * 9);
  const sc = new Float32Array(discs.length * SEG * 12);
  discs.forEach(([cx, cz2, rad, op], di) => {
    for (let s = 0; s < SEG; s++) {
      const a0 = (s / SEG) * Math.PI * 2;
      const a1 = ((s + 1) / SEG) * Math.PI * 2;
      const y = R.floorY + 0.004 + di * 0.00005;
      const o = (di * SEG + s) * 9;
      sp.set([cx, y, cz2, cx + Math.sin(a0) * rad, y, cz2 + Math.cos(a0) * rad, cx + Math.sin(a1) * rad, y, cz2 + Math.cos(a1) * rad], o);
      const c4 = (di * SEG + s) * 12;
      sc.set([0, 0, 0, op, 0, 0, 0, 0, 0, 0, 0, 0], c4);
    }
  });
  const shadowGeom = new THREE.BufferGeometry();
  shadowGeom.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  shadowGeom.setAttribute('color', new THREE.BufferAttribute(sc, 4));
  const shadow = new THREE.Mesh(
    shadowGeom,
    new THREE.MeshBasicMaterial({
      name: 'king3_rubble_contact_mat',
      color: 0x000000,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  shadow.name = 'gallery_king3_rubble_contact';
  shadow.renderOrder = 1;
  shadow.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'king3_rubble_contact', state: 'in work' };
  mesh.add(shadow);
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
    floorLight,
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
  if (king3Rubble) {
    setKing3RubbleLit(king3Rubble, startLit);
    group.add(king3Rubble);
  }

  const setLitTorches = (litFlags: readonly boolean[], timeS = 0): void => {
    for (const k of kings) {
      k.setLitTorches(litFlags, timeS);
    }
    if (king3Rubble) setKing3RubbleLit(king3Rubble, litFlags);
  };

  return {
    group,
    kings,
    setLitTorches,
    dispose: () => {
      for (const k of kings) k.dispose();
      if (king3Rubble) {
        king3Rubble.geometry.dispose();
        (king3Rubble.material as THREE.Material).dispose();
        for (const child of king3Rubble.children) {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            (child.material as THREE.Material).dispose();
          }
        }
      }
    },
  };
}
