// Deterministic layout constants and king placements for Area 7 (The gallery of kings).
// Every dimension and coordinate matches world/layout.json (Area 7) and kit/sheets/gallery.md.

export type GallerySide = 'left' | 'right';

export type KingDesignId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type InlayKind = 'lapis' | 'carnelian' | 'turquoise' | 'obsidian';

export interface GalleryKingSpec {
  readonly slotIndex: number;
  readonly side: GallerySide;
  readonly bay: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly designId: KingDesignId;
  readonly variant: 'primary' | 'far';
  readonly tiltZDeg: number;
  readonly primaryInlay: InlayKind;
  readonly accentInlay: InlayKind;
  readonly label: string;
}

export interface GalleryTorchSpec {
  readonly index: number;
  readonly side: GallerySide;
  readonly pillarNumber: number; // 2..9
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly firePoint: readonly [number, number, number];
}

export const GALLERY_AREA_ID = '7';
export const GALLERY_UNIT = 'gallery';
export const GALLERY_DEFAULT_SEED = 1;

/** Exact Area 7 room bounds from world/layout.json. */
export const GALLERY_BOUNDS = {
  min: [-4.4, -3.5, -104.5] as const,
  max: [4.4, 3.0, -70.2] as const,
  floorLevel: -3.5,
  width: 8.8,
  height: 6.5,
  length: 34.3,
  centerZ: -87.35,
};

/** Render budgets from config/showcase.json (budgets.rough). */
export const GALLERY_BUDGET = {
  maxTriangles: 200_000,
  maxDrawCalls: 100,
  maxTextureMb: 256,
} as const;

/** Door openings from world/layout.json Area 7. */
export const GALLERY_DOORS = {
  fromKeyroom: {
    centre: [0, -2.5, -70.2] as const,
    width: 1.0,
    height: 2.0,
  },
  toBurial: {
    centre: [0, -2.2, -104.5] as const,
    width: 2.2,
    height: 2.6,
  },
} as const;

/** 9 pillars per side (18 total), x = ±3.95, y = -0.75, height 5.5 m, diameter 0.9 m. */
export const GALLERY_PILLAR_Z: readonly number[] = [
  -73.85, -77.35, -80.85, -84.35, -87.85, -91.35, -94.85, -98.35, -101.85,
];
export const GALLERY_PILLAR_X = 3.95;
export const GALLERY_PILLAR_Y = -0.75;
export const GALLERY_PILLAR_HEIGHT = 5.5;
export const GALLERY_PILLAR_RADIUS = 0.45;

/** 8 plinths & kings per side (16 total), spacing 3.5 m. */
export const GALLERY_KING_Z: readonly number[] = [
  -75.4, -78.9, -82.4, -85.9, -89.4, -92.9, -96.4, -99.9,
];
export const GALLERY_PLINTH_X = 3.45;
export const GALLERY_PLINTH_Y = -3.15;
export const GALLERY_PLINTH_SIZE = [1.6, 0.7, 1.2] as const;

export const GALLERY_KING_X = 3.85;
export const GALLERY_KING_Y = -1.05;
export const GALLERY_KING_SIZE = [0.8, 3.5, 1.0] as const;

/**
 * Lead's contact ruling for King 3 (left 3) leaning against pillar left 3 without interpenetration
 * (`agent/king3-mpfb` @ `e4b95aa`, `lean_contact.json`, mirrored in `world/layout.json`).
 */
export const KING3_LEAN_CONTACT = {
  tiltZDeg: 18.0,
  offsetM: [0.0, 0.0821, -0.2678] as readonly [number, number, number],
} as const;

/** Sand cone under ceiling crack from world/layout.json. */
export const GALLERY_SAND_CONE = {
  centre: [0, -3.4, -85.0] as const,
  radius: 0.25,
  height: 0.2,
} as const;

/** Scorpion rest placement in dark end bay from world/layout.json. */
export const GALLERY_SCORPION_REST = {
  centre: [-2.3, -2.9, -103.4] as const,
  size: [1.6, 1.2, 3.0] as const,
  turnYDeg: 90,
} as const;

/**
 * All 16 king statues: near 8 match world/layout.json & S08 verbatim;
 * far 8 reuse the 8 designs with distinct inlay variants and never match an adjacent
 * or across-aisle king ("Nothing twice", kit/04-LOOK.md).
 */
export const GALLERY_KINGS: readonly GalleryKingSpec[] = [
  // Left row (x = -3.85, facing +x)
  {
    slotIndex: 0, side: 'left', bay: 0, x: -GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[0],
    designId: 1, variant: 'primary', tiltZDeg: 0, primaryInlay: 'lapis', accentInlay: 'turquoise',
    label: 'Gold king, left 1 (King 1)',
  },
  {
    slotIndex: 1, side: 'left', bay: 1, x: -GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[1],
    designId: 6, variant: 'primary', tiltZDeg: 0, primaryInlay: 'lapis', accentInlay: 'turquoise',
    label: 'Gold king, left 2 (King 6)',
  },
  {
    slotIndex: 2, side: 'left', bay: 2, x: -GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[2],
    designId: 3, variant: 'primary', tiltZDeg: 18, primaryInlay: 'turquoise', accentInlay: 'lapis',
    label: 'Gold king, left 3 (King 3, leaning)',
  },
  {
    slotIndex: 3, side: 'left', bay: 3, x: -GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[3],
    designId: 4, variant: 'primary', tiltZDeg: 0, primaryInlay: 'obsidian', accentInlay: 'carnelian',
    label: 'Gold king, left 4 (King 4)',
  },
  {
    slotIndex: 4, side: 'left', bay: 4, x: -GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[4],
    designId: 2, variant: 'far', tiltZDeg: 0, primaryInlay: 'carnelian', accentInlay: 'turquoise',
    label: 'Gold king, left 5 (King 2b)',
  },
  {
    slotIndex: 5, side: 'left', bay: 5, x: -GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[5],
    designId: 7, variant: 'far', tiltZDeg: 0, primaryInlay: 'obsidian', accentInlay: 'carnelian',
    label: 'Gold king, left 6 (King 7b)',
  },
  {
    slotIndex: 6, side: 'left', bay: 6, x: -GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[6],
    designId: 5, variant: 'far', tiltZDeg: 0, primaryInlay: 'turquoise', accentInlay: 'carnelian',
    label: 'Gold king, left 7 (King 5b)',
  },
  {
    slotIndex: 7, side: 'left', bay: 7, x: -GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[7],
    designId: 8, variant: 'far', tiltZDeg: 0, primaryInlay: 'lapis', accentInlay: 'obsidian',
    label: 'Gold king, left 8 (King 8b)',
  },
  // Right row (x = +3.85, facing -x)
  {
    slotIndex: 8, side: 'right', bay: 0, x: GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[0],
    designId: 7, variant: 'primary', tiltZDeg: 0, primaryInlay: 'carnelian', accentInlay: 'obsidian',
    label: 'Gold king, right 1 (King 7)',
  },
  {
    slotIndex: 9, side: 'right', bay: 1, x: GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[1],
    designId: 2, variant: 'primary', tiltZDeg: 0, primaryInlay: 'carnelian', accentInlay: 'lapis',
    label: 'Gold king, right 2 (King 2)',
  },
  {
    slotIndex: 10, side: 'right', bay: 2, x: GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[2],
    designId: 8, variant: 'primary', tiltZDeg: 0, primaryInlay: 'lapis', accentInlay: 'turquoise',
    label: 'Gold king, right 3 (King 8)',
  },
  {
    slotIndex: 11, side: 'right', bay: 3, x: GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[3],
    designId: 5, variant: 'primary', tiltZDeg: 0, primaryInlay: 'carnelian', accentInlay: 'obsidian',
    label: 'Gold king, right 4 (King 5)',
  },
  {
    slotIndex: 12, side: 'right', bay: 4, x: GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[4],
    designId: 1, variant: 'far', tiltZDeg: 0, primaryInlay: 'turquoise', accentInlay: 'lapis',
    label: 'Gold king, right 5 (King 1b)',
  },
  {
    slotIndex: 13, side: 'right', bay: 5, x: GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[5],
    designId: 6, variant: 'far', tiltZDeg: 0, primaryInlay: 'carnelian', accentInlay: 'lapis',
    label: 'Gold king, right 6 (King 6b)',
  },
  {
    slotIndex: 14, side: 'right', bay: 6, x: GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[6],
    designId: 4, variant: 'far', tiltZDeg: 0, primaryInlay: 'lapis', accentInlay: 'obsidian',
    label: 'Gold king, right 7 (King 4b)',
  },
  {
    slotIndex: 15, side: 'right', bay: 7, x: GALLERY_KING_X, y: GALLERY_KING_Y, z: GALLERY_KING_Z[7],
    designId: 3, variant: 'far', tiltZDeg: 0, primaryInlay: 'turquoise', accentInlay: 'carnelian',
    label: 'Gold king, right 8 (King 3b)',
  },
];

/** 16 wall torches (8 left indices 0..7, 8 right indices 8..15) on pillars 2..9. */
export const GALLERY_TORCHES: readonly GalleryTorchSpec[] = [
  ...GALLERY_PILLAR_Z.slice(1).map((z, i) => ({
    index: i,
    side: 'left' as const,
    pillarNumber: i + 2,
    x: -3.4,
    y: -1.5,
    z,
    firePoint: [-3.4, -1.0, z] as const,
  })),
  ...GALLERY_PILLAR_Z.slice(1).map((z, i) => ({
    index: 8 + i,
    side: 'right' as const,
    pillarNumber: i + 2,
    x: 3.4,
    y: -1.5,
    z,
    firePoint: [3.4, -1.0, z] as const,
  })),
];

/**
 * Judged look-sample state. Round 26A (the lead's ruling): no list of lit fires for a view; every fire burns, and
 * the far end falls to black because a fire fades with its distance from the eye (fire/fade.ts).
 */
export const LOOK_SAMPLE_TORCHES_LIT: readonly boolean[] = GALLERY_TORCHES.map(() => true);
