import * as THREE from 'three';
import { LAYOUT_AREAS } from '../scenes/colliders';
import {
  boxOverlapsNorthNdcRect,
  type NorthNdcRect,
} from './northDoorwayScissor';

interface PortalBox {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

const PORTAL_3D_PAD_M = 0.15;
const PORTAL_NDC_PAD = 0.015;
const SCAN_EVERY_FRAMES = 30;

function buildPortalBox(
  areaA: string,
  leadsToA: string,
  areaB?: string,
  leadsToB?: string,
  isXAxis = false,
): PortalBox {
  const doors: Array<{ centre: readonly [number, number, number]; width: number; height: number }> = [];
  const a = LAYOUT_AREAS.find((x) => x.id === areaA)?.doors.find((d) => d.leads_to === leadsToA);
  if (a) doors.push(a);
  if (areaB && leadsToB) {
    const b = LAYOUT_AREAS.find((x) => x.id === areaB)?.doors.find((d) => d.leads_to === leadsToB);
    if (b) doors.push(b);
  }
  if (doors.length === 0) {
    throw new Error(`doorwayPortalCull: missing doorway ${areaA}->${leadsToA}`);
  }
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const d of doors) {
    if (isXAxis) {
      // Doorway opening lies in the YZ plane (width along Z, thin along X)
      minX = Math.min(minX, d.centre[0] - 0.4);
      maxX = Math.max(maxX, d.centre[0] + 0.4);
      minZ = Math.min(minZ, d.centre[2] - d.width / 2);
      maxZ = Math.max(maxZ, d.centre[2] + d.width / 2);
    } else {
      // Doorway opening lies in the XY plane (width along X, thin along Z)
      minX = Math.min(minX, d.centre[0] - d.width / 2);
      maxX = Math.max(maxX, d.centre[0] + d.width / 2);
      minZ = Math.min(minZ, d.centre[2] - 0.25);
      maxZ = Math.max(maxZ, d.centre[2] + 0.25);
    }
    minY = Math.min(minY, d.centre[1] - d.height / 2);
    maxY = Math.max(maxY, d.centre[1] + d.height / 2);
  }
  return {
    minX: minX - PORTAL_3D_PAD_M,
    maxX: maxX + PORTAL_3D_PAD_M,
    minY: minY - PORTAL_3D_PAD_M,
    maxY: maxY + PORTAL_3D_PAD_M,
    minZ: minZ - PORTAL_3D_PAD_M,
    maxZ: maxZ + PORTAL_3D_PAD_M,
  };
}

const PORTAL_TOMB = buildPortalBox('2', '3');
const PORTAL_RAMP_PILLARS = buildPortalBox('3', '4');
const PORTAL_PILLARS_BRIDGE = buildPortalBox('4', '5', '5', '4');
const PORTAL_PILLARS_TREASURY = buildPortalBox('4', '4a', '4a', '4', true);
const PORTAL_BRIDGE_KEYROOM = buildPortalBox('5', '6', '6', '5');
const PORTAL_KEYROOM_GALLERY = buildPortalBox('6', '7', '7', '6');
const PORTAL_GALLERY_KEYROOM = buildPortalBox('7', '6', '6', '7');

const _portalCorner = new THREE.Vector3();
const _portalView = new THREE.Vector3();
const _portalProj = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _worldBox = new THREE.Box3();

/**
 * Project a 3D doorway box into a padded NDC rect for `camera`.
 * Returns:
 * - `'behind'` if ALL 8 corners lie behind the camera (portal is completely behind the viewer -> rooms beyond it are invisible)
 * - `null` if some corners are in front and some behind near plane (fails open so nothing clips)
 * - `NorthNdcRect` if all 8 corners are safely in front of near plane.
 */
export function projectPortalNdcRect(
  portal: PortalBox,
  camera: THREE.Camera,
): NorthNdcRect | 'behind' | null {
  camera.updateMatrixWorld();
  const near = (camera as THREE.PerspectiveCamera).near ?? 0.05;
  const xs = [portal.minX, portal.maxX];
  const ys = [portal.minY, portal.maxY];
  const zs = [portal.minZ, portal.maxZ];
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let behindCount = 0;
  for (const x of xs) {
    for (const y of ys) {
      for (const z of zs) {
        _portalCorner.set(x, y, z);
        _portalView.copy(_portalCorner).applyMatrix4(camera.matrixWorldInverse);
        if (-_portalView.z <= near + 1e-4) {
          behindCount += 1;
          continue;
        }
        _portalProj.copy(_portalCorner).project(camera);
        if (!Number.isFinite(_portalProj.x) || !Number.isFinite(_portalProj.y)) return null;
        if (_portalProj.x < minX) minX = _portalProj.x;
        if (_portalProj.x > maxX) maxX = _portalProj.x;
        if (_portalProj.y < minY) minY = _portalProj.y;
        if (_portalProj.y > maxY) maxY = _portalProj.y;
      }
    }
  }
  if (behindCount === 8) return 'behind';
  if (behindCount > 0) return null;
  if (maxX < -1 - PORTAL_NDC_PAD || minX > 1 + PORTAL_NDC_PAD || maxY < -1 - PORTAL_NDC_PAD || minY > 1 + PORTAL_NDC_PAD) {
    return 'behind';
  }
  return {
    minX: Math.max(-1, minX - PORTAL_NDC_PAD),
    maxX: Math.min(1, maxX + PORTAL_NDC_PAD),
    minY: Math.max(-1, minY - PORTAL_NDC_PAD),
    maxY: Math.min(1, maxY + PORTAL_NDC_PAD),
  };
}

function areaIdOf(obj: THREE.Object3D): string | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const id = cur.userData?.areaId;
    if (typeof id === 'string' && id.length > 0) return id;
    cur = cur.parent;
  }
  return null;
}

function meshWorldBox(mesh: THREE.Mesh, out: THREE.Box3): boolean {
  const geom = mesh.geometry;
  if (!geom) return false;
  if (mesh instanceof THREE.InstancedMesh) {
    if (mesh.boundingBox) {
      out.copy(mesh.boundingBox).applyMatrix4(mesh.matrixWorld);
      return !out.isEmpty();
    }
    return false;
  }
  if (!geom.boundingBox) geom.computeBoundingBox();
  if (!geom.boundingBox || geom.boundingBox.isEmpty()) return false;
  out.copy(geom.boundingBox).applyMatrix4(mesh.matrixWorld);
  return !out.isEmpty();
}

export interface DoorwayPortalCullGates {
  readonly pillarsFarDoorShut?: boolean;
  readonly keyRoomEntryShut?: boolean;
  readonly keyRoomExitShut?: boolean;
}

export interface DoorwayPortalCuller {
  scanIfNeeded(scene: THREE.Scene): void;
  cull(scene: THREE.Scene, camera: THREE.Camera, gates?: DoorwayPortalCullGates): void;
  settle(): void;
  dispose(): void;
}

const TRACKED_AREAS = new Set(['3', '4', '4a', '5', '6', '7', '8']);

function intersectNdcRects(a: NorthNdcRect, b: NorthNdcRect): NorthNdcRect | null {
  const minX = Math.max(a.minX, b.minX);
  const maxX = Math.min(a.maxX, b.maxX);
  const minY = Math.max(a.minY, b.minY);
  const maxY = Math.min(a.maxY, b.maxY);
  if (minX > maxX || minY > maxY) return null;
  return { minX, maxX, minY, maxY };
}

/**
 * Per-frame doorway-portal AABB culler for rooms seen through narrow interior doorways
 * (Tomb Front -> Pillars/Bridge, Entry Ramp -> Pillars/Treasury/Bridge, Hall of Pillars -> Treasury/Bridge/KeyRoom,
 * Gallery -> KeyRoom). Restores `visible = true` unconditionally in `settle()`.
 */
export function createDoorwayPortalCuller(): DoorwayPortalCuller {
  const byArea = new Map<string, THREE.Mesh[]>();
  const seen = new Set<THREE.Mesh>();
  const hiddenThisFrame: THREE.Mesh[] = [];
  let framesSinceScan = SCAN_EVERY_FRAMES;
  let disposed = false;

  const settle = (): void => {
    for (let i = 0; i < hiddenThisFrame.length; i += 1) {
      hiddenThisFrame[i]!.visible = true;
    }
    hiddenThisFrame.length = 0;
  };

  const scanIfNeeded = (scene: THREE.Scene): void => {
    if (disposed) return;
    framesSinceScan += 1;
    if (framesSinceScan < SCAN_EVERY_FRAMES && seen.size > 0) return;
    framesSinceScan = 0;
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || seen.has(mesh)) return;
      const areaId = areaIdOf(mesh);
      if (!areaId || !TRACKED_AREAS.has(areaId)) return;
      seen.add(mesh);
      let list = byArea.get(areaId);
      if (!list) {
        list = [];
        byArea.set(areaId, list);
      }
      list.push(mesh);
    });
  };

  const hideAllInArea = (areaId: string): void => {
    const list = byArea.get(areaId);
    if (!list) return;
    for (let i = 0; i < list.length; i += 1) {
      const m = list[i]!;
      if (m.visible) {
        m.visible = false;
        hiddenThisFrame.push(m);
      }
    }
  };

  const cullAreasAgainstPortals = (
    areaIds: readonly string[],
    portals: readonly PortalBox[],
    subCams: readonly THREE.Camera[],
  ): void => {
    const activePairs: Array<{ vp: THREE.Matrix4; near: number; rect: NorthNdcRect }> = [];
    for (const c of subCams) {
      let combined: NorthNdcRect | null = null;
      let occluded = false;
      for (let p = 0; p < portals.length; p += 1) {
        const r = projectPortalNdcRect(portals[p]!, c);
        if (r === null) return; // fail open if any eye has any portal straddling near plane
        if (r === 'behind') {
          occluded = true;
          break;
        }
        if (combined === null) {
          combined = r;
        } else {
          combined = intersectNdcRects(combined, r);
          if (combined === null) {
            occluded = true;
            break;
          }
        }
      }
      if (!occluded && combined !== null) {
        const vp = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
        const near = (c as THREE.PerspectiveCamera).near ?? 0.05;
        activePairs.push({ vp, near, rect: combined });
      }
    }
    if (activePairs.length === 0) {
      for (const id of areaIds) hideAllInArea(id);
      return;
    }
    for (const id of areaIds) {
      const list = byArea.get(id);
      if (!list) continue;
      for (let i = 0; i < list.length; i += 1) {
        const mesh = list[i]!;
        if (!mesh.visible) continue;
        if (!meshWorldBox(mesh, _worldBox)) continue;
        let overlapsAny = false;
        for (let k = 0; k < activePairs.length; k += 1) {
          const pair = activePairs[k]!;
          if (boxOverlapsNorthNdcRect(_worldBox, pair.vp, pair.near, pair.rect)) {
            overlapsAny = true;
            break;
          }
        }
        if (!overlapsAny) {
          mesh.visible = false;
          hiddenThisFrame.push(mesh);
        }
      }
    }
  };

  const cullAreasAgainstPortal = (
    areaIds: readonly string[],
    portal: PortalBox,
    subCams: readonly THREE.Camera[],
  ): void => cullAreasAgainstPortals(areaIds, [portal], subCams);

  const cull = (_scene: THREE.Scene, camera: THREE.Camera, gates: DoorwayPortalCullGates = {}): void => {
    if (disposed) return;
    settle();
    camera.updateMatrixWorld();
    _camPos.setFromMatrixPosition(camera.matrixWorld);
    const { x, z } = _camPos;

    const arrCam = camera as THREE.ArrayCamera;
    const subCams: readonly THREE.Camera[] =
      arrCam.isArrayCamera && Array.isArray(arrCam.cameras) && arrCam.cameras.length > 0
        ? arrCam.cameras
        : [camera];

    // 1. Tomb Front (outside z > 1.2): rooms beyond the Tomb doorway (z = 0)
    if (z > 1.2 && z < 32.0) {
      if (gates.pillarsFarDoorShut) {
        hideAllInArea('5');
        hideAllInArea('6');
        cullAreasAgainstPortal(['4', '4a'], PORTAL_TOMB, subCams);
      } else {
        cullAreasAgainstPortal(['4', '4a', '5', '6'], PORTAL_TOMB, subCams);
      }
      return;
    }

    // 2. Entry Ramp (-26.8 < z < -1.2): rooms beyond the Ramp -> Pillars doorway (z = -28)
    if (z > -26.8 && z < -1.2) {
      if (gates.pillarsFarDoorShut) {
        hideAllInArea('5');
        hideAllInArea('6');
        cullAreasAgainstPortal(['4', '4a'], PORTAL_RAMP_PILLARS, subCams);
      } else {
        cullAreasAgainstPortal(['4', '4a', '5', '6'], PORTAL_RAMP_PILLARS, subCams);
      }
      return;
    }

    // 3. Hall of Pillars (-51.8 < z < -29.2 and west of Treasury doorway x < 4.2)
    if (z > -51.8 && z < -29.2 && x < 4.2) {
      cullAreasAgainstPortal(['3'], PORTAL_RAMP_PILLARS, subCams);
      cullAreasAgainstPortal(['4a'], PORTAL_PILLARS_TREASURY, subCams);
      if (gates.pillarsFarDoorShut) {
        hideAllInArea('5');
        hideAllInArea('6');
        hideAllInArea('7');
        hideAllInArea('8');
      } else {
        cullAreasAgainstPortal(['5'], PORTAL_PILLARS_BRIDGE, subCams);
        if (gates.keyRoomEntryShut) {
          hideAllInArea('6');
          hideAllInArea('7');
          hideAllInArea('8');
        } else {
          cullAreasAgainstPortals(['6'], [PORTAL_PILLARS_BRIDGE, PORTAL_BRIDGE_KEYROOM], subCams);
          if (gates.keyRoomExitShut) {
            hideAllInArea('7');
            hideAllInArea('8');
          } else {
            cullAreasAgainstPortals(
              ['7', '8'],
              [PORTAL_PILLARS_BRIDGE, PORTAL_BRIDGE_KEYROOM, PORTAL_KEYROOM_GALLERY],
              subCams,
            );
          }
        }
      }
      return;
    }

    // 4. Gallery (-103.5 < z < -71.5): Key Room seen only through the south doorway (z = -70.2)
    if (z > -103.5 && z < -71.5) {
      cullAreasAgainstPortal(['6'], PORTAL_GALLERY_KEYROOM, subCams);
    }
  };

  const dispose = (): void => {
    settle();
    byArea.clear();
    seen.clear();
    disposed = true;
  };

  return { scanIfNeeded, cull, settle, dispose };
}
