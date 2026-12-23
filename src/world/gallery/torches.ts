// 16 wall torch sconces (pillars 2..9 left & right) + deterministic warm firelight for Area 7.
// Bronze cones with flared bowl tops on wrought-iron arms, instanced flame cores & outer tongues,
// and warm orange-gold PointLights synced to gameplay or the 6-torch LOOK/S08 look-sample state.

import * as THREE from 'three';
import { GALLERY_POLISH } from './polish';
import { hashString, smoothNoise } from '../../core/random';
import { makeTransform, mergeGeometryParts, type GeometryPart } from './geometry';
import type { GalleryMaterials } from './materials';
import {
  GALLERY_AREA_ID,
  GALLERY_TORCHES,
  GALLERY_UNIT,
  LOOK_SAMPLE_TORCHES_LIT,
} from './spec';

export interface GalleryTorchesResult {
  readonly meshes: THREE.Mesh[];
  readonly lights: THREE.PointLight[];
  readonly setLitTorches: (litFlags: readonly boolean[], timeS?: number) => void;
  readonly disposables: Array<{ dispose(): void }>;
}

const FLICKER_STREAM = hashString('gallery.torches.flicker');
const TORCH_LIGHT_COLOR = 0xff8c34;
const TORCH_LIGHT_BASE_INTENSITY = 3.2;
const TORCH_LIGHT_DISTANCE = 14.5;
const TORCH_LIGHT_DECAY = 1.65;

export interface GalleryTorchesOptions {
  /**
   * Whether the four meshes written in code are built: the torches' bronze and iron, and the two sets of 16 cones.
   * True where there is no browser (the tests of the look sample), as ever. False in a page (job 494ta b, Ruling
   * 538rp): there the torches are the made ones and the fire is the made fire, none of the four hangs in the
   * game's tree, so none is built and nothing is worked out for the cones. The 16 lights are the same either way.
   */
  readonly codeMeshes?: boolean;
}

export interface GalleryTorchStandInsResult {
  readonly meshes: THREE.Mesh[];
  readonly disposables: Array<{ dispose(): void }>;
}

/**
 * The torches' bronze and iron written in code: two meshes for all 16 torches. They stand in for the made torches
 * of the made hall. In a page they are built only when the hall in code is put in (index.ts, addArchStandIn).
 */
export function buildGalleryTorchStandIns(materials: GalleryMaterials): GalleryTorchStandInsResult {
  const bronzeParts: GeometryPart[] = [];
  const ironParts: GeometryPart[] = [];

  for (const t of GALLERY_TORCHES) {
    const inwardSign = t.side === 'left' ? 1 : -1;
    // Wrought-iron bracket wall plate + horizontal arm reaching from pillar (±3.55) to sconce (±3.40)
    ironParts.push({
      geometry: new THREE.BoxGeometry(0.05, 0.34, 0.14),
      matrix: makeTransform(t.x - inwardSign * 0.16, t.y - 0.05, t.z),
    });
    ironParts.push({
      geometry: new THREE.BoxGeometry(0.24, 0.05, 0.05),
      matrix: makeTransform(t.x - inwardSign * 0.06, t.y + 0.02, t.z),
    });
    ironParts.push({
      geometry: new THREE.CylinderGeometry(0.09, 0.09, 0.04, 10),
      matrix: makeTransform(t.x, t.y + 0.02, t.z),
    });

    // Large aged bronze cone body (height 0.72, centre y = -1.55) + flared bowl top (y = -1.12)
    bronzeParts.push({
      geometry: new THREE.CylinderGeometry(0.085, 0.028, 0.72, 10),
      matrix: makeTransform(t.x, t.y - 0.06, t.z),
    });
    bronzeParts.push({
      geometry: new THREE.CylinderGeometry(0.14, 0.085, 0.18, 12),
      matrix: makeTransform(t.x, t.y + 0.36, t.z),
    });
    // Dark iron pitch cup inside bowl
    ironParts.push({
      geometry: new THREE.CylinderGeometry(0.09, 0.07, 0.08, 10),
      matrix: makeTransform(t.x, t.y + 0.42, t.z),
    });
  }

  const meshes: THREE.Mesh[] = [];
  const disposables: Array<{ dispose(): void }> = [];
  const bronzeGeom = mergeGeometryParts(bronzeParts);
  const ironGeom = mergeGeometryParts(ironParts);
  disposables.push(bronzeGeom, ironGeom);

  const bronzeMesh = new THREE.Mesh(bronzeGeom, materials.bronzeSconce);
  bronzeMesh.name = 'gallery_torch_sconces_bronze';
  bronzeMesh.userData = {
    isStandIn: true,
    standin: true,
    areaId: GALLERY_AREA_ID,
    unit: GALLERY_UNIT,
    solidName: bronzeMesh.name,
    kind: 'prop',
  };
  meshes.push(bronzeMesh);

  const ironMesh = new THREE.Mesh(ironGeom, materials.ironBracket);
  ironMesh.name = 'gallery_torch_brackets_iron';
  ironMesh.userData = {
    isStandIn: true,
    standin: true,
    areaId: GALLERY_AREA_ID,
    unit: GALLERY_UNIT,
    solidName: ironMesh.name,
    kind: 'prop',
  };
  meshes.push(ironMesh);

  return { meshes, disposables };
}

export function buildGalleryTorches(
  materials: GalleryMaterials,
  seed: number,
  initialLit: readonly boolean[] = LOOK_SAMPLE_TORCHES_LIT,
  options: GalleryTorchesOptions = {},
): GalleryTorchesResult {
  const codeMeshes = options.codeMeshes ?? true;
  const meshes: THREE.Mesh[] = [];
  const lights: THREE.PointLight[] = [];
  const disposables: Array<{ dispose(): void }> = [];

  for (const t of GALLERY_TORCHES) {
    // Warm orange-gold PointLight at fire point [±3.4, -1.0, z]
    const light = new THREE.PointLight(
      TORCH_LIGHT_COLOR,
      0,
      TORCH_LIGHT_DISTANCE,
      TORCH_LIGHT_DECAY,
    );
    light.name = `gallery_torch_light_${t.side}_${t.pillarNumber}`;
    light.position.set(t.firePoint[0], t.firePoint[1], t.firePoint[2]);
    if (t.side === 'left' && t.pillarNumber === 2) {
      // off King 2's chest: this light stands a little into the aisle and towards the entrance (polish.ts)
      const sh = GALLERY_POLISH.king2TorchLightShiftM;
      light.position.set(t.firePoint[0] + sh[0], t.firePoint[1] + sh[1], t.firePoint[2] + sh[2]);
      light.decay = 2.1;
    }
    light.visible = false;
    lights.push(light);
  }
  if (!codeMeshes) {
    // In a page: the lights alone. No mesh, no geometry, and no cone to place on an update.
    const setLights = (litFlags: readonly boolean[], timeS = 0): void => {
      for (let i = 0; i < GALLERY_TORCHES.length; i++) {
        const light = lights[i];
        if (!litFlags[i]) {
          light.visible = false;
          light.intensity = 0;
          continue;
        }
        const n1 = smoothNoise(seed, FLICKER_STREAM, i, timeS * 5.5);
        const n2 = smoothNoise(seed, FLICKER_STREAM ^ 0x45d9f3b, i, timeS * 9.2);
        light.visible = true;
        light.intensity = TORCH_LIGHT_BASE_INTENSITY * (1.0 + n1 * 0.14 + n2 * 0.07);
      }
    };
    setLights(initialLit, 0);
    return { meshes, lights, setLitTorches: setLights, disposables };
  }

  const standIns = buildGalleryTorchStandIns(materials);
  meshes.push(...standIns.meshes);
  disposables.push(...standIns.disposables);

  // Instanced flame core + outer flame tongue (2 draw calls total for all 16 torches)
  const coreGeom = new THREE.ConeGeometry(0.048, 0.24, 8);
  const outerGeom = new THREE.ConeGeometry(0.085, 0.38, 8);
  disposables.push(coreGeom, outerGeom);

  const flameCores = new THREE.InstancedMesh(coreGeom, materials.flameCore, GALLERY_TORCHES.length);
  flameCores.name = 'gallery_torch_flames_core';
  flameCores.userData = {
    isStandIn: true,
    standin: true,
    areaId: GALLERY_AREA_ID,
    unit: GALLERY_UNIT,
    solidName: flameCores.name,
    kind: 'prop',
  };

  const flameOuters = new THREE.InstancedMesh(outerGeom, materials.flameOuter, GALLERY_TORCHES.length);
  flameOuters.name = 'gallery_torch_flames_outer';
  flameOuters.userData = {
    isStandIn: true,
    standin: true,
    areaId: GALLERY_AREA_ID,
    unit: GALLERY_UNIT,
    solidName: flameOuters.name,
    kind: 'prop',
  };

  meshes.push(flameCores, flameOuters);

  const dummyMat = new THREE.Matrix4();
  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const tmpEuler = new THREE.Euler();

  const setLitTorches = (litFlags: readonly boolean[], timeS = 0): void => {
    for (let i = 0; i < GALLERY_TORCHES.length; i++) {
      const t = GALLERY_TORCHES[i];
      const lit = Boolean(litFlags[i]);
      const light = lights[i];

      if (!lit) {
        flameCores.setMatrixAt(i, zeroMat);
        flameOuters.setMatrixAt(i, zeroMat);
        light.visible = false;
        light.intensity = 0;
        continue;
      }

      // Deterministic subtle flame flicker via smoothNoise (no wall clock, no Math.random)
      const n1 = smoothNoise(seed, FLICKER_STREAM, i, timeS * 5.5);
      const n2 = smoothNoise(seed, FLICKER_STREAM ^ 0x45d9f3b, i, timeS * 9.2);
      const flicker = 1.0 + n1 * 0.14 + n2 * 0.07;

      light.visible = true;
      light.intensity = TORCH_LIGHT_BASE_INTENSITY * flicker;

      tmpEuler.set(n2 * 0.08, 0, n1 * 0.1);
      tmpQuat.setFromEuler(tmpEuler);

      tmpPos.set(t.firePoint[0], t.firePoint[1] + 0.06, t.firePoint[2]);
      tmpScale.set(1.0 + n2 * 0.08, flicker, 1.0 - n2 * 0.06);
      dummyMat.compose(tmpPos, tmpQuat, tmpScale);
      flameCores.setMatrixAt(i, dummyMat);

      tmpPos.set(t.firePoint[0], t.firePoint[1] + 0.12, t.firePoint[2]);
      tmpScale.set(1.0 + n1 * 0.12, 1.0 + n1 * 0.18, 1.0 + n2 * 0.1);
      dummyMat.compose(tmpPos, tmpQuat, tmpScale);
      flameOuters.setMatrixAt(i, dummyMat);
    }

    flameCores.instanceMatrix.needsUpdate = true;
    flameOuters.instanceMatrix.needsUpdate = true;
  };

  setLitTorches(initialLit, 0);

  return { meshes, lights, setLitTorches, disposables };
}
