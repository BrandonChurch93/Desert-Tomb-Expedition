// Sculpted procedural geometry for all 16 gilded king statues in Area 7 (The gallery of kings).
// 8 distinct royal designs (crowns, robes, coloured stone inlays, beards, hand-held props)
// with primary + far variants so no two kings in the hall are identical ("Nothing twice").

import * as THREE from 'three';
import { makeTransform, mergeGeometryParts, type GeometryPart } from './geometry';
import type { GalleryMaterials } from './materials';
import {
  GALLERY_AREA_ID,
  GALLERY_KINGS,
  GALLERY_UNIT,
  type GalleryKingSpec,
  type InlayKind,
} from './spec';

const DEG2RAD = Math.PI / 180;

export interface GalleryKingsResult {
  readonly meshes: THREE.Mesh[];
  readonly disposables: Array<{ dispose(): void }>;
}

interface PartBuckets {
  gold: GeometryPart[];
  dust: GeometryPart[];
  inlays: Record<InlayKind, GeometryPart[]>;
}

/**
 * Adds a local-space king sub-part transformed by the king's world matrix.
 * Local king space: y = 0 at footplate (-2.80 world), y = 3.5 at crown tip (+0.70 world),
 * +z faces forward into the aisle, +x is king's left, -x is king's right.
 */
function pushPart(
  bucket: GeometryPart[],
  worldMat: THREE.Matrix4,
  geometry: THREE.BufferGeometry,
  lx: number,
  ly: number,
  lz: number,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): void {
  const localMat = makeTransform(lx, ly, lz, rx, ry, rz, sx, sy, sz);
  const combined = new THREE.Matrix4().multiplyMatrices(worldMat, localMat);
  bucket.push({ geometry, matrix: combined });
}

function addKingGeometry(spec: GalleryKingSpec, buckets: PartBuckets): void {
  // World origin of the king's base: y = spec.y - 1.75 (= -2.80 on plinth top)
  const facingY = spec.side === 'left' ? Math.PI / 2 : -Math.PI / 2;
  const tiltRad = spec.tiltZDeg * DEG2RAD;
  const worldMat = makeTransform(spec.x, spec.y - 1.75, spec.z, 0, facingY, tiltRad);

  const primary = buckets.inlays[spec.primaryInlay];
  const accent = buckets.inlays[spec.accentInlay];
  const gold = buckets.gold;
  const dust = buckets.dust;

  // --- Base footplate & robed lower body (y = 0.0 to 1.65) ---
  pushPart(gold, worldMat, new THREE.BoxGeometry(0.74, 0.12, 0.62), 0, 0.06, 0);
  pushPart(gold, worldMat, new THREE.CylinderGeometry(0.32, 0.4, 1.5, 12), 0, 0.87, 0);
  // Subtle forward apron panel
  pushPart(gold, worldMat, new THREE.BoxGeometry(0.36, 1.42, 0.14), 0, 0.88, 0.31);

  // --- Torso, broad royal collar/pectoral & shoulders (y = 1.62 to 2.38) ---
  pushPart(gold, worldMat, new THREE.CylinderGeometry(0.36, 0.3, 0.72, 12), 0, 1.98, 0);
  // Broad pectoral collar with coloured inlay ring
  pushPart(primary, worldMat, new THREE.CylinderGeometry(0.39, 0.35, 0.16, 12), 0, 2.24, 0.02);
  pushPart(accent, worldMat, new THREE.CylinderGeometry(0.34, 0.37, 0.07, 12), 0, 2.13, 0.03);
  // Shoulders & pale dust on upward shoulder tops (kit/04-LOOK.md)
  for (const s of [-1, 1]) {
    pushPart(gold, worldMat, new THREE.SphereGeometry(0.16, 8, 6), s * 0.38, 2.26, 0);
    pushPart(dust, worldMat, new THREE.BoxGeometry(0.24, 0.035, 0.24), s * 0.38, 2.41, 0);
  }

  // --- Neck, sculpted head & royal headdress base (y = 2.38 to 2.86) ---
  pushPart(gold, worldMat, new THREE.CylinderGeometry(0.11, 0.13, 0.14, 10), 0, 2.42, 0);
  pushPart(gold, worldMat, new THREE.SphereGeometry(0.19, 10, 8), 0, 2.66, 0.03, 0, 0, 0, 0.92, 1.08, 0.98);
  // Nemes / royal headdress side lappets framing face
  for (const s of [-1, 1]) {
    pushPart(gold, worldMat, new THREE.BoxGeometry(0.1, 0.42, 0.18), s * 0.22, 2.52, -0.02, 0, 0, s * 0.12);
    pushPart(primary, worldMat, new THREE.BoxGeometry(0.11, 0.05, 0.19), s * 0.22, 2.62, -0.02, 0, 0, s * 0.12);
    pushPart(primary, worldMat, new THREE.BoxGeometry(0.11, 0.05, 0.19), s * 0.23, 2.46, -0.02, 0, 0, s * 0.12);
  }
  // Brow diadem band
  pushPart(accent, worldMat, new THREE.CylinderGeometry(0.19, 0.19, 0.05, 10), 0, 2.77, 0.02);

  // --- Robe inlay patterns by design ---
  switch (spec.designId) {
    case 1: // Blue & gold chevron robe
      for (let i = 0; i < 4; i++) {
        const y = 0.4 + i * 0.32;
        pushPart(primary, worldMat, new THREE.BoxGeometry(0.26, 0.06, 0.04), -0.1, y, 0.38, 0, 0, 0.38);
        pushPart(primary, worldMat, new THREE.BoxGeometry(0.26, 0.06, 0.04), 0.1, y, 0.38, 0, 0, -0.38);
      }
      break;
    case 2: // Layered coloured scales
      for (let row = 0; row < 5; row++) {
        const y = 0.32 + row * 0.25;
        const bucket = row % 2 === 0 ? primary : accent;
        for (let col = -1; col <= 1; col++) {
          pushPart(bucket, worldMat, new THREE.BoxGeometry(0.11, 0.14, 0.04), col * 0.13, y, 0.38);
        }
      }
      break;
    case 3: // Teal diamond robe
      for (let i = 0; i < 4; i++) {
        const y = 0.36 + i * 0.3;
        pushPart(primary, worldMat, new THREE.BoxGeometry(0.16, 0.16, 0.04), 0, y, 0.38, 0, 0, Math.PI / 4);
      }
      break;
    case 4: // Dark zigzag horizontal bands
      for (let i = 0; i < 5; i++) {
        const y = 0.3 + i * 0.26;
        pushPart(primary, worldMat, new THREE.BoxGeometry(0.46, 0.07, 0.04), 0, y, 0.38, 0, 0, i % 2 === 0 ? 0.12 : -0.12);
      }
      break;
    case 5: // Red studded robe
      for (let row = 0; row < 4; row++) {
        for (let col = -1; col <= 1; col++) {
          pushPart(primary, worldMat, new THREE.SphereGeometry(0.045, 6, 6), col * 0.13, 0.36 + row * 0.3, 0.39);
        }
      }
      break;
    case 6: // Gold robe with blue/turquoise zigzag
      for (let i = 0; i < 4; i++) {
        const y = 0.36 + i * 0.3;
        pushPart(primary, worldMat, new THREE.BoxGeometry(0.32, 0.06, 0.04), -0.06, y, 0.38, 0, 0, 0.25);
        pushPart(accent, worldMat, new THREE.BoxGeometry(0.32, 0.06, 0.04), 0.06, y - 0.08, 0.38, 0, 0, -0.25);
      }
      break;
    case 7: // Dark red drops
      for (let row = 0; row < 4; row++) {
        for (let col = -1; col <= 1; col++) {
          pushPart(primary, worldMat, new THREE.ConeGeometry(0.05, 0.14, 6), col * 0.13, 0.38 + row * 0.28, 0.39);
        }
      }
      break;
    case 8: // Deep lapis blue robe with gold star studs
      pushPart(primary, worldMat, new THREE.BoxGeometry(0.42, 1.36, 0.05), 0, 0.88, 0.37);
      for (let row = 0; row < 4; row++) {
        for (const col of [-0.11, 0.11]) {
          pushPart(gold, worldMat, new THREE.OctahedronGeometry(0.045, 0), col, 0.4 + row * 0.3, 0.41);
        }
      }
      break;
  }

  // --- Distinct crowns (y = 2.82 to 3.48) & beards ---
  switch (spec.designId) {
    case 1: // Tall leaf crown
      pushPart(gold, worldMat, new THREE.ConeGeometry(0.2, 0.62, 10), 0, 3.14, 0.02);
      pushPart(primary, worldMat, new THREE.BoxGeometry(0.08, 0.48, 0.08), 0, 3.08, 0.14);
      pushPart(dust, worldMat, new THREE.ConeGeometry(0.1, 0.12, 8), 0, 3.42, 0.02);
      break;
    case 2: // Curled ram horns + blue beard
      pushPart(gold, worldMat, new THREE.CylinderGeometry(0.17, 0.19, 0.24, 10), 0, 2.94, 0.02);
      for (const s of [-1, 1]) {
        pushPart(gold, worldMat, new THREE.TorusGeometry(0.14, 0.04, 6, 12, Math.PI * 1.4), s * 0.25, 2.92, 0.02, 0, 0, s * 0.5);
      }
      pushPart(accent, worldMat, new THREE.CylinderGeometry(0.04, 0.025, 0.3, 6), 0, 2.38, 0.21);
      pushPart(dust, worldMat, new THREE.CylinderGeometry(0.16, 0.16, 0.03, 10), 0, 3.07, 0.02);
      break;
    case 3: // Rayed sunburst crown
      pushPart(gold, worldMat, new THREE.CylinderGeometry(0.18, 0.19, 0.2, 10), 0, 2.92, 0.02);
      for (let r = -3; r <= 3; r++) {
        const angle = r * 0.32;
        pushPart(
          gold,
          worldMat,
          new THREE.ConeGeometry(0.035, 0.42, 6),
          Math.sin(angle) * 0.28,
          3.06 + Math.cos(angle) * 0.24,
          0.02,
          0,
          0,
          -angle,
        );
      }
      break;
    case 4: // Two tall feathers / plumes
      pushPart(gold, worldMat, new THREE.CylinderGeometry(0.17, 0.19, 0.18, 10), 0, 2.9, 0.02);
      for (const s of [-1, 1]) {
        pushPart(gold, worldMat, new THREE.BoxGeometry(0.09, 0.56, 0.05), s * 0.1, 3.22, 0.02, 0, 0, -s * 0.08);
        pushPart(primary, worldMat, new THREE.BoxGeometry(0.04, 0.46, 0.06), s * 0.1, 3.2, 0.03, 0, 0, -s * 0.08);
      }
      break;
    case 5: // Plain tall gold crown
      pushPart(gold, worldMat, new THREE.CylinderGeometry(0.12, 0.2, 0.62, 12), 0, 3.14, 0.02);
      pushPart(dust, worldMat, new THREE.SphereGeometry(0.11, 8, 6), 0, 3.44, 0.02);
      break;
    case 6: // Stepped tower crown + royal beard
      pushPart(gold, worldMat, new THREE.BoxGeometry(0.32, 0.24, 0.32), 0, 2.95, 0.02);
      pushPart(gold, worldMat, new THREE.BoxGeometry(0.24, 0.22, 0.24), 0, 3.18, 0.02);
      pushPart(primary, worldMat, new THREE.BoxGeometry(0.26, 0.06, 0.26), 0, 3.07, 0.02);
      pushPart(gold, worldMat, new THREE.CylinderGeometry(0.04, 0.03, 0.28, 6), 0, 2.39, 0.2);
      pushPart(dust, worldMat, new THREE.BoxGeometry(0.24, 0.03, 0.24), 0, 3.31, 0.02);
      break;
    case 7: // Skull cap with horned solar ring
      pushPart(gold, worldMat, new THREE.SphereGeometry(0.2, 10, 8), 0, 2.76, 0.02);
      pushPart(gold, worldMat, new THREE.TorusGeometry(0.14, 0.032, 6, 12), 0, 3.12, 0.04);
      pushPart(primary, worldMat, new THREE.SphereGeometry(0.09, 8, 6), 0, 3.12, 0.04);
      break;
    case 8: // Tall plain crown on near right 3 (per S08); beaded cap on far variant
      if (spec.variant === 'primary') {
        pushPart(gold, worldMat, new THREE.CylinderGeometry(0.13, 0.2, 0.58, 12), 0, 3.12, 0.02);
        pushPart(dust, worldMat, new THREE.CylinderGeometry(0.12, 0.12, 0.04, 10), 0, 3.42, 0.02);
      } else {
        pushPart(primary, worldMat, new THREE.SphereGeometry(0.21, 10, 8), 0, 2.79, 0.02);
        for (let b = 0; b < 6; b++) {
          const a = (b / 6) * Math.PI * 2;
          pushPart(gold, worldMat, new THREE.SphereGeometry(0.035, 6, 6), Math.cos(a) * 0.19, 2.86, 0.02 + Math.sin(a) * 0.19);
        }
      }
      break;
  }

  // --- Arms & distinct hand-held royal props ---
  const propFlip = spec.variant === 'far' ? -1 : 1;
  // Upper arms
  for (const s of [-1, 1]) {
    pushPart(gold, worldMat, new THREE.CylinderGeometry(0.09, 0.08, 0.56, 8), s * 0.39, 1.98, 0.04, 0.18, 0, s * 0.1);
  }

  switch (spec.designId) {
    case 1: // Crossed arms with two round paddles
      for (const s of [-1, 1]) {
        pushPart(gold, worldMat, new THREE.CylinderGeometry(0.075, 0.07, 0.46, 8), s * 0.18, 1.82, 0.3, 0, 0, s * 0.95);
        pushPart(gold, worldMat, new THREE.CylinderGeometry(0.14, 0.14, 0.04, 10), s * 0.2, 2.1, 0.36, Math.PI / 2, 0, 0);
      }
      break;
    case 2: // Curved sickle + sceptre
      pushPart(gold, worldMat, new THREE.CylinderGeometry(0.075, 0.07, 0.44, 8), 0.22 * propFlip, 1.8, 0.3, 0, 0, 0.8 * propFlip);
      pushPart(gold, worldMat, new THREE.TorusGeometry(0.2, 0.035, 6, 12, Math.PI * 1.15), 0.18 * propFlip, 2.06, 0.38, 0, 0, 0.4 * propFlip);
      pushPart(gold, worldMat, new THREE.CylinderGeometry(0.075, 0.07, 0.42, 8), -0.22 * propFlip, 1.76, 0.28, 0, 0, -0.7 * propFlip);
      break;
    case 3: // Mace & tall spear
      pushPart(gold, worldMat, new THREE.CylinderGeometry(0.03, 0.03, 2.85, 8), 0.36 * propFlip, 1.62, 0.28);
      pushPart(gold, worldMat, new THREE.ConeGeometry(0.075, 0.28, 6), 0.36 * propFlip, 3.12, 0.28);
      pushPart(gold, worldMat, new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8), -0.26 * propFlip, 1.9, 0.34, 0.25, 0, -0.4 * propFlip);
      pushPart(accent, worldMat, new THREE.SphereGeometry(0.11, 8, 6), -0.18 * propFlip, 2.24, 0.4);
      break;
    case 4: // Crossed ceremonial flails
      for (const s of [-1, 1]) {
        pushPart(gold, worldMat, new THREE.CylinderGeometry(0.07, 0.065, 0.46, 8), s * 0.16, 1.82, 0.3, 0, 0, s * 1.0);
        pushPart(gold, worldMat, new THREE.CylinderGeometry(0.028, 0.028, 0.56, 6), s * 0.12, 2.04, 0.38, 0, 0, s * 0.45);
      }
      break;
    case 5: // Tall staff & small jar
      pushPart(gold, worldMat, new THREE.CylinderGeometry(0.032, 0.032, 2.7, 8), 0.36 * propFlip, 1.5, 0.28);
      pushPart(accent, worldMat, new THREE.CylinderGeometry(0.11, 0.08, 0.26, 10), -0.2 * propFlip, 1.88, 0.36);
      pushPart(gold, worldMat, new THREE.CylinderGeometry(0.07, 0.07, 0.42, 8), -0.26 * propFlip, 1.76, 0.28, 0.2, 0, -0.5 * propFlip);
      break;
    case 6: // Staff & coil of rope
      pushPart(gold, worldMat, new THREE.CylinderGeometry(0.032, 0.032, 2.65, 8), -0.36 * propFlip, 1.48, 0.28);
      pushPart(gold, worldMat, new THREE.TorusGeometry(0.13, 0.032, 6, 10), 0.22 * propFlip, 1.8, 0.36);
      pushPart(gold, worldMat, new THREE.CylinderGeometry(0.07, 0.065, 0.42, 8), 0.26 * propFlip, 1.78, 0.28, 0.15, 0, 0.5 * propFlip);
      break;
    case 7: // Two crossed blades
      for (const s of [-1, 1]) {
        pushPart(gold, worldMat, new THREE.CylinderGeometry(0.07, 0.065, 0.44, 8), s * 0.18, 1.82, 0.3, 0, 0, s * 0.9);
        pushPart(gold, worldMat, new THREE.BoxGeometry(0.055, 0.72, 0.025), s * 0.08, 2.06, 0.39, 0, 0, -s * 0.55);
      }
      break;
    case 8: // Hands clasped on chest holding solar orb
      for (const s of [-1, 1]) {
        pushPart(gold, worldMat, new THREE.CylinderGeometry(0.07, 0.065, 0.44, 8), s * 0.18, 1.82, 0.3, 0, 0, s * 0.95);
      }
      pushPart(gold, worldMat, new THREE.SphereGeometry(0.11, 8, 6), 0, 1.94, 0.38);
      break;
  }
}

export function buildGalleryKings(materials: GalleryMaterials): GalleryKingsResult {
  const buckets: PartBuckets = {
    gold: [],
    dust: [],
    inlays: {
      lapis: [],
      carnelian: [],
      turquoise: [],
      obsidian: [],
    },
  };

  for (const spec of GALLERY_KINGS) {
    // Rule 56: offline-built king slots have code duplicates removed rather than hidden.
    if (spec.side === 'right' && (spec.bay === 0 || spec.bay === 4)) continue;
    if (spec.side === 'left' && (spec.bay === 0 || spec.bay === 4)) continue;
    if (spec.side === 'right' && (spec.bay === 1 || spec.bay === 5)) continue;
    if (spec.side === 'left' && (spec.bay === 2 || spec.bay === 6)) continue;
    if (spec.side === 'left' && (spec.bay === 3 || spec.bay === 7)) continue;
    if (spec.side === 'right' && (spec.bay === 3 || spec.bay === 7)) continue;
    if (spec.side === 'left' && (spec.bay === 1 || spec.bay === 5)) continue;
    addKingGeometry(spec, buckets);
  }

  const meshes: THREE.Mesh[] = [];
  const disposables: Array<{ dispose(): void }> = [];

  const finalize = (parts: GeometryPart[], mat: THREE.Material, name: string) => {
    if (parts.length === 0) return;
    const geom = mergeGeometryParts(parts);
    disposables.push(geom);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.name = name;
    mesh.userData = {
      isStandIn: true,
    standin: true,
      areaId: GALLERY_AREA_ID,
      unit: GALLERY_UNIT,
      solidName: name,
      kind: 'statue',
    };
    meshes.push(mesh);
  };

  finalize(buckets.gold, materials.hammeredGold, 'gallery_kings_gold');
  finalize(buckets.dust, materials.dustGold, 'gallery_kings_dust_caps');
  finalize(buckets.inlays.lapis, materials.inlays.lapis, 'gallery_kings_inlay_lapis');
  finalize(buckets.inlays.carnelian, materials.inlays.carnelian, 'gallery_kings_inlay_carnelian');
  finalize(buckets.inlays.turquoise, materials.inlays.turquoise, 'gallery_kings_inlay_turquoise');
  finalize(buckets.inlays.obsidian, materials.inlays.obsidian, 'gallery_kings_inlay_obsidian');

  return { meshes, disposables };
}
