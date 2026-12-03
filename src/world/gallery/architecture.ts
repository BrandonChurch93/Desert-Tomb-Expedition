// Architectural geometry for Area 7 (The gallery of kings):
// Carved sandstone colonnade, 18 fluted/relief gilded columns, 16 stone plinths (including broken
// plinth under King 3), carved ceiling beams with uprights, star ceiling, painted side walls,
// gold/sandstone floor reliefs, sand cone + trickle, and doorway sightlines to keyroom & burial.

import * as THREE from 'three';
import { SeededRandom } from '../../core/random';
import { makeTransform, mergeGeometryParts, type GeometryPart } from './geometry';
import type { GalleryMaterials } from './materials';
import {
  GALLERY_AREA_ID,
  GALLERY_BOUNDS,
  GALLERY_DOORS,
  GALLERY_KING_Z,
  GALLERY_PILLAR_HEIGHT,
  GALLERY_PILLAR_RADIUS,
  GALLERY_PILLAR_X,
  GALLERY_PILLAR_Y,
  GALLERY_PILLAR_Z,
  GALLERY_PLINTH_SIZE,
  GALLERY_PLINTH_X,
  GALLERY_PLINTH_Y,
  GALLERY_SAND_CONE,
  GALLERY_UNIT,
} from './spec';

export interface GalleryArchitectureResult {
  readonly meshes: THREE.Mesh[];
  readonly disposables: Array<{ dispose(): void }>;
}

function tagMesh(mesh: THREE.Mesh, name: string, kind: string): THREE.Mesh {
  mesh.name = name;
  mesh.userData = {
    isStandIn: true,
    standin: true,
    areaId: GALLERY_AREA_ID,
    unit: GALLERY_UNIT,
    solidName: name,
    kind,
  };
  return mesh;
}

export function buildGalleryArchitecture(
  materials: GalleryMaterials,
  rng: SeededRandom,
): GalleryArchitectureResult {
  const meshes: THREE.Mesh[] = [];
  const disposables: Array<{ dispose(): void }> = [];
  const stoneRng = rng.fresh('gallery.arch.stone');

  const { width, length, centerZ, floorLevel } = GALLERY_BOUNDS;

  // 1. Sandstone flagstone floor (exact layout solid: [0, -3.65, -87.35], [8.8, 0.3, 34.3])
  const floorGeom = new THREE.BoxGeometry(width, 0.3, length);
  disposables.push(floorGeom);
  const floorMesh = tagMesh(
    new THREE.Mesh(floorGeom, materials.floorSandstone),
    'gallery_floor_sandstone',
    'floor',
  );
  floorMesh.position.set(0, -3.65, centerZ);
  meshes.push(floorMesh);

  // 2. Gold & sandstone floor relief runner along centre aisle + bay medallions
  const floorReliefParts: GeometryPart[] = [];
  // Two longitudinal gilded runner borders along x = ±1.45
  for (const sign of [-1, 1]) {
    floorReliefParts.push({
      geometry: new THREE.BoxGeometry(0.14, 0.018, length - 1.6),
      matrix: makeTransform(sign * 1.45, floorLevel + 0.009, centerZ),
    });
    floorReliefParts.push({
      geometry: new THREE.BoxGeometry(0.05, 0.022, length - 1.6),
      matrix: makeTransform(sign * 1.15, floorLevel + 0.011, centerZ),
    });
  }
  // Transverse relief bars and centre diamond medallions at each king bay
  for (const z of GALLERY_KING_Z) {
    floorReliefParts.push({
      geometry: new THREE.BoxGeometry(2.9, 0.016, 0.1),
      matrix: makeTransform(0, floorLevel + 0.008, z),
    });
    floorReliefParts.push({
      geometry: new THREE.BoxGeometry(0.62, 0.02, 0.62),
      matrix: makeTransform(0, floorLevel + 0.01, z, 0, Math.PI / 4, 0),
    });
  }
  // Threshold inlay bars at both doorways
  floorReliefParts.push({
    geometry: new THREE.BoxGeometry(GALLERY_DOORS.fromKeyroom.width + 0.4, 0.02, 0.24),
    matrix: makeTransform(0, floorLevel + 0.01, -70.35),
  });
  floorReliefParts.push({
    geometry: new THREE.BoxGeometry(GALLERY_DOORS.toBurial.width + 0.4, 0.02, 0.28),
    matrix: makeTransform(0, floorLevel + 0.01, -104.35),
  });

  const floorReliefGeom = mergeGeometryParts(floorReliefParts);
  disposables.push(floorReliefGeom);
  meshes.push(
    tagMesh(
      new THREE.Mesh(floorReliefGeom, materials.floorGoldRelief),
      'gallery_floor_gold_reliefs',
      'floor',
    ),
  );

  // 3. Star ceiling between beams (exact layout solid: [0, 3.15, -87.35], [4.0, 0.3, 34.3])
  const ceilingGeom = new THREE.BoxGeometry(4.0, 0.3, length);
  disposables.push(ceilingGeom);
  const ceilingMesh = tagMesh(
    new THREE.Mesh(ceilingGeom, materials.starCeiling),
    'gallery_star_ceiling',
    'ceiling',
  );
  ceilingMesh.position.set(0, 3.15, centerZ);
  meshes.push(ceilingMesh);

  // 4. Painted side walls & far end wall around burial doorway
  const wallParts: GeometryPart[] = [
    // Left wall [-4.65, -0.1, -87.35], size [0.5, 6.8, 34.3]
    {
      geometry: new THREE.BoxGeometry(0.5, 6.8, length),
      matrix: makeTransform(-4.65, -0.1, centerZ),
    },
    // Right wall [4.65, -0.1, -87.35], size [0.5, 6.8, 34.3]
    {
      geometry: new THREE.BoxGeometry(0.5, 6.8, length),
      matrix: makeTransform(4.65, -0.1, centerZ),
    },
    // Far end wall left [-2.75, -0.1, -104.75], size [3.3, 6.8, 0.5]
    {
      geometry: new THREE.BoxGeometry(3.3, 6.8, 0.5),
      matrix: makeTransform(-2.75, -0.1, -104.75),
    },
    // Far end wall over burial opening [0, 1.2, -104.75], size [2.2, 4.2, 0.5]
    {
      geometry: new THREE.BoxGeometry(2.2, 4.2, 0.5),
      matrix: makeTransform(0, 1.2, -104.75),
    },
    // Far end wall right [2.75, -0.1, -104.75], size [3.3, 6.8, 0.5]
    {
      geometry: new THREE.BoxGeometry(3.3, 6.8, 0.5),
      matrix: makeTransform(2.75, -0.1, -104.75),
    },
  ];
  const wallGeom = mergeGeometryParts(wallParts);
  disposables.push(wallGeom);
  meshes.push(
    tagMesh(new THREE.Mesh(wallGeom, materials.paintedWall), 'gallery_painted_walls', 'wall'),
  );

  // 5. Carved sandstone ceiling beams, small uprights, transverse ribs, and doorway surrounds
  const carvedStoneParts: GeometryPart[] = [];
  const gildedTrimParts: GeometryPart[] = [];

  for (const sign of [-1, 1]) {
    // Main longitudinal side beams matching layout solids: [±3.2, 2.65, -87.35], [2.4, 1.3, 34.3]
    carvedStoneParts.push({
      geometry: new THREE.BoxGeometry(2.4, 1.3, length),
      matrix: makeTransform(sign * 3.2, 2.65, centerZ),
    });
    // Stepped inner cornice moulding along beam edge
    carvedStoneParts.push({
      geometry: new THREE.BoxGeometry(0.18, 0.24, length),
      matrix: makeTransform(sign * 1.94, 2.12, centerZ),
    });
    gildedTrimParts.push({
      geometry: new THREE.BoxGeometry(0.08, 0.1, length),
      matrix: makeTransform(sign * 1.88, 2.04, centerZ),
    });
    // Row of small carved uprights along the inner beam faces (inventory.json: "Beams along both sides with a row of small uprights")
    for (let z = -71.0; z >= -103.5; z -= 1.05) {
      carvedStoneParts.push({
        geometry: new THREE.BoxGeometry(0.14, 0.52, 0.16),
        matrix: makeTransform(sign * 1.96, 2.62, z),
      });
    }
  }

  // Carved transverse ceiling ribs spanning between left & right beams at each pillar Z
  for (const pz of GALLERY_PILLAR_Z) {
    carvedStoneParts.push({
      geometry: new THREE.BoxGeometry(4.0, 0.26, 0.34),
      matrix: makeTransform(0, 2.88, pz),
    });
    gildedTrimParts.push({
      geometry: new THREE.BoxGeometry(4.0, 0.06, 0.4),
      matrix: makeTransform(0, 2.74, pz),
    });
  }

  // Far burial doorway surround (z = -104.5, opening 2.2 wide x 2.6 high, floor -3.5 to -0.9)
  const bHalfW = GALLERY_DOORS.toBurial.width / 2;
  const bH = GALLERY_DOORS.toBurial.height;
  for (const sign of [-1, 1]) {
    carvedStoneParts.push({
      geometry: new THREE.BoxGeometry(0.32, bH + 0.3, 0.36),
      matrix: makeTransform(sign * (bHalfW + 0.16), floorLevel + (bH + 0.3) / 2, -104.4),
    });
  }
  carvedStoneParts.push({
    geometry: new THREE.BoxGeometry(GALLERY_DOORS.toBurial.width + 0.9, 0.44, 0.44),
    matrix: makeTransform(0, floorLevel + bH + 0.22, -104.38),
  });
  gildedTrimParts.push({
    geometry: new THREE.BoxGeometry(GALLERY_DOORS.toBurial.width + 1.06, 0.14, 0.48),
    matrix: makeTransform(0, floorLevel + bH + 0.48, -104.36),
  });

  // Near keyroom doorway surround on gallery inner face (z = -70.2, opening 1.0 wide x 2.0 high)
  const kHalfW = GALLERY_DOORS.fromKeyroom.width / 2;
  const kH = GALLERY_DOORS.fromKeyroom.height;
  for (const sign of [-1, 1]) {
    carvedStoneParts.push({
      geometry: new THREE.BoxGeometry(0.24, kH + 0.22, 0.24),
      matrix: makeTransform(sign * (kHalfW + 0.12), floorLevel + (kH + 0.22) / 2, -70.32),
    });
  }
  carvedStoneParts.push({
    geometry: new THREE.BoxGeometry(GALLERY_DOORS.fromKeyroom.width + 0.68, 0.3, 0.28),
    matrix: makeTransform(0, floorLevel + kH + 0.15, -70.32),
  });
  gildedTrimParts.push({
    geometry: new THREE.BoxGeometry(GALLERY_DOORS.fromKeyroom.width + 0.8, 0.1, 0.32),
    matrix: makeTransform(0, floorLevel + kH + 0.34, -70.32),
  });

  const carvedStoneGeom = mergeGeometryParts(carvedStoneParts);
  disposables.push(carvedStoneGeom);
  meshes.push(
    tagMesh(
      new THREE.Mesh(carvedStoneGeom, materials.carvedStone),
      'gallery_carved_beams_and_doorways',
      'wall',
    ),
  );

  // 6. 18 Painted gilded fluted/relief columns (9 left, 9 right)
  const pillarShaftParts: GeometryPart[] = [];
  const pillarBaseParts: GeometryPart[] = [];
  const pillarBottomY = GALLERY_PILLAR_Y - GALLERY_PILLAR_HEIGHT / 2; // -3.5
  const pillarTopY = GALLERY_PILLAR_Y + GALLERY_PILLAR_HEIGHT / 2; // +2.0

  for (const sideSign of [-1, 1]) {
    const px = sideSign * GALLERY_PILLAR_X;
    for (const pz of GALLERY_PILLAR_Z) {
      // Stepped stone base plinth (height 0.34)
      pillarBaseParts.push({
        geometry: new THREE.BoxGeometry(1.02, 0.22, 1.02),
        matrix: makeTransform(px, pillarBottomY + 0.11, pz),
      });
      pillarBaseParts.push({
        geometry: new THREE.CylinderGeometry(
          GALLERY_PILLAR_RADIUS * 1.06,
          GALLERY_PILLAR_RADIUS * 1.14,
          0.16,
          16,
        ),
        matrix: makeTransform(px, pillarBottomY + 0.3, pz),
      });

      // Main 16-flute painted gilded shaft (height 4.46, y = -3.12 to +1.34)
      pillarShaftParts.push({
        geometry: new THREE.CylinderGeometry(
          GALLERY_PILLAR_RADIUS * 0.88,
          GALLERY_PILLAR_RADIUS * 0.96,
          4.46,
          16,
        ),
        matrix: makeTransform(px, pillarBottomY + 0.38 + 2.23, pz),
      });

      // Gilded neck torus rings & relief bands
      gildedTrimParts.push({
        geometry: new THREE.CylinderGeometry(
          GALLERY_PILLAR_RADIUS * 0.94,
          GALLERY_PILLAR_RADIUS * 0.94,
          0.12,
          16,
        ),
        matrix: makeTransform(px, pillarTopY - 0.68, pz),
      });

      // Flared lotus/bell capital (height 0.48, y = +1.34 to +1.82)
      pillarShaftParts.push({
        geometry: new THREE.CylinderGeometry(
          GALLERY_PILLAR_RADIUS * 1.24,
          GALLERY_PILLAR_RADIUS * 0.88,
          0.48,
          16,
        ),
        matrix: makeTransform(px, pillarTopY - 0.42, pz),
      });

      // Square abacus meeting beam underside at y = +2.0
      pillarBaseParts.push({
        geometry: new THREE.BoxGeometry(1.06, 0.18, 1.06),
        matrix: makeTransform(px, pillarTopY - 0.09, pz),
      });
    }
  }

  const pillarShaftGeom = mergeGeometryParts(pillarShaftParts);
  disposables.push(pillarShaftGeom);
  meshes.push(
    tagMesh(
      new THREE.Mesh(pillarShaftGeom, materials.pillarShaft),
      'gallery_gilded_pillars',
      'pillar',
    ),
  );

  const gildedTrimGeom = mergeGeometryParts(gildedTrimParts);
  disposables.push(gildedTrimGeom);
  meshes.push(
    tagMesh(
      new THREE.Mesh(gildedTrimGeom, materials.hammeredGold),
      'gallery_gilded_trim',
      'pillar',
    ),
  );

  // 7. 16 Stone plinths (including broken plinth + rubble at left 3, z = -82.4)
  const plinthParts: GeometryPart[] = [...pillarBaseParts];
  const [plW, plH, plD] = GALLERY_PLINTH_SIZE;

  for (const sideSign of [-1, 1]) {
    const px = sideSign * GALLERY_PLINTH_X;
    GALLERY_KING_Z.forEach((pz, bayIdx) => {
      const isBrokenPlinth = sideSign === -1 && bayIdx === 2;
      if (isBrokenPlinth) {
        // Fractured lower half + tilted upper slab + deterministic rubble chunks under King 3
        plinthParts.push({
          geometry: new THREE.BoxGeometry(plW * 0.96, plH * 0.52, plD * 0.95),
          matrix: makeTransform(px, floorLevel + plH * 0.26, pz),
        });
        plinthParts.push({
          geometry: new THREE.BoxGeometry(plW * 0.65, plH * 0.42, plD * 0.72),
          matrix: makeTransform(px - 0.12, floorLevel + plH * 0.66, pz + 0.08, 0.08, 0.12, 0.22),
        });
        for (let r = 0; r < 7; r++) {
          const rx = px + stoneRng.range(0.35, 1.15);
          const rz = pz + stoneRng.range(-0.75, 0.75);
          const rw = stoneRng.range(0.14, 0.34);
          const rh = stoneRng.range(0.1, 0.24);
          const rd = stoneRng.range(0.14, 0.32);
          plinthParts.push({
            geometry: new THREE.BoxGeometry(rw, rh, rd),
            matrix: makeTransform(
              rx,
              floorLevel + rh * 0.5,
              rz,
              stoneRng.range(-0.25, 0.25),
              stoneRng.range(0, Math.PI),
              stoneRng.range(-0.25, 0.25),
            ),
          });
        }
      } else {
        // Stepped carved sandstone plinth: wider base skirt, main body, top cap
        plinthParts.push({
          geometry: new THREE.BoxGeometry(plW, plH * 0.24, plD),
          matrix: makeTransform(px, floorLevel + plH * 0.12, pz),
        });
        plinthParts.push({
          geometry: new THREE.BoxGeometry(plW * 0.92, plH * 0.56, plD * 0.92),
          matrix: makeTransform(px, floorLevel + plH * 0.52, pz),
        });
        plinthParts.push({
          geometry: new THREE.BoxGeometry(plW * 0.98, plH * 0.2, plD * 0.98),
          matrix: makeTransform(px, GALLERY_PLINTH_Y + plH * 0.4, pz),
        });
      }
    });
  }

  const plinthGeom = mergeGeometryParts(plinthParts);
  disposables.push(plinthGeom);
  meshes.push(
    tagMesh(
      new THREE.Mesh(plinthGeom, materials.plinthStone),
      'gallery_stone_plinths_and_bases',
      'plinth',
    ),
  );

  // 8. Sand drifts along both plinth rows + centre-aisle falling sand cone & trickle stream
  const sandParts: GeometryPart[] = [];
  // Sand cone under ceiling crack: [0, -3.4, -85], radius 0.25, height 0.2
  sandParts.push({
    geometry: new THREE.ConeGeometry(GALLERY_SAND_CONE.radius, GALLERY_SAND_CONE.height, 14),
    matrix: makeTransform(
      GALLERY_SAND_CONE.centre[0],
      GALLERY_SAND_CONE.centre[1],
      GALLERY_SAND_CONE.centre[2],
    ),
  });
  // Thin falling sand stream from ceiling crack (y = +3.0) down to cone apex (y = -3.3)
  sandParts.push({
    geometry: new THREE.CylinderGeometry(0.012, 0.018, 6.3, 6),
    matrix: makeTransform(0, -0.15, GALLERY_SAND_CONE.centre[2]),
  });
  // Low wind-drifted sand fillets banked along both sides of the aisle
  for (const sideSign of [-1, 1]) {
    for (let i = 0; i < GALLERY_KING_Z.length; i++) {
      const z = GALLERY_KING_Z[i];
      const driftLen = stoneRng.range(1.6, 2.8);
      const driftH = stoneRng.range(0.06, 0.13);
      sandParts.push({
        geometry: new THREE.CylinderGeometry(0.04, 0.36, driftLen, 6),
        matrix: makeTransform(
          sideSign * 2.55,
          floorLevel + driftH * 0.45,
          z + stoneRng.range(-0.3, 0.3),
          Math.PI / 2,
          0,
          0,
          1,
          1,
          driftH / 0.36,
        ),
      });
    }
  }

  const sandGeom = mergeGeometryParts(sandParts);
  disposables.push(sandGeom);
  meshes.push(
    tagMesh(new THREE.Mesh(sandGeom, materials.sandDrift), 'gallery_sand_drifts_and_cone', 'prop'),
  );

  return { meshes, disposables };
}
