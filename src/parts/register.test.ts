import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BlockoutScene } from '../scenes/blockout';
import {
  MESH_TO_PART_ID,
  PARTS_REGISTER,
  isPartStandIn,
  resolveObjectPartId,
  syncStandInFlags,
} from './register';

function findFlagMismatches(root: THREE.Object3D, skipRoot?: THREE.Object3D): string[] {
  const mismatches: string[] = [];
  const visit = (obj: THREE.Object3D, ancestorPartId: string): void => {
    if (obj === skipRoot || obj.userData?.colliderHelper === true) return;
    const ownPartId =
      typeof obj.userData?.partId === 'string' && obj.userData.partId.length > 0
        ? obj.userData.partId
        : typeof obj.userData?.part === 'string' && obj.userData.part.length > 0
          ? obj.userData.part
          : '';
    const resolved = resolveObjectPartId(obj, ancestorPartId);
    const nextAncestor = resolved ?? (ownPartId || ancestorPartId);

    if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite || obj instanceof THREE.Points) {
      const expected = isPartStandIn(resolved);
      const actualIsStandIn = obj.userData?.isStandIn === true;
      const actualStandin = obj.userData?.standin === true;
      if (actualIsStandIn !== expected || actualStandin !== expected) {
        mismatches.push(
          `${obj.name || obj.parent?.name || 'unnamed'} (partId=${resolved ?? 'UNMAPPED'}): expected=${expected}, isStandIn=${String(obj.userData?.isStandIn)}, standin=${String(obj.userData?.standin)}`,
        );
      }
    }
    for (const child of obj.children) {
      visit(child, nextAncestor);
    }
  };
  visit(root, '');
  return mismatches;
}

describe('parts/register — single source of truth for isStandIn from parts/PARTS.json', () => {
  it('derives isPartStandIn strictly from PARTS.json state (built/fallback => false, stand-in/unmapped => true)', () => {
    expect(PARTS_REGISTER.size).toBeGreaterThanOrEqual(100);
    for (const [id, entry] of PARTS_REGISTER.entries()) {
      const expected = entry.state !== 'built' && entry.state !== 'fallback';
      expect(isPartStandIn(id)).toBe(expected);
    }
    expect(isPartStandIn(null)).toBe(true);
    expect(isPartStandIn(undefined)).toBe(true);
    expect(isPartStandIn('nonexistent.part.id')).toBe(true);
  });

  it('maps every MESH_TO_PART_ID target to a valid row in parts/PARTS.json', () => {
    for (const [meshKey, rowId] of MESH_TO_PART_ID.entries()) {
      expect(PARTS_REGISTER.has(rowId), `MESH_TO_PART_ID["${meshKey}"] -> "${rowId}" not in PARTS.json`).toBe(true);
    }
  });

  it('keeps every mesh in BlockoutScene in exact agreement with its row state in parts/PARTS.json', () => {
    const blockout = new BlockoutScene(101);
    try {
      const mismatches = findFlagMismatches(blockout.root, blockout.colliderHelpersGroup);
      expect(mismatches).toEqual([]);
    } finally {
      blockout.dispose();
    }
  });

  it('detects a mismatch when a mesh flag disagrees with its PARTS.json row state and fixes it via syncStandInFlags', () => {
    const group = new THREE.Group();
    const builtMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    builtMesh.name = 'beam';
    builtMesh.userData = { partId: 'gallery.beams-along-the-gallery-with-a-row-of-small-upri', isStandIn: true, standin: true };
    const standinMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    standinMesh.name = 'scorpion_body';
    standinMesh.userData = { partId: 'scorpion.giant-scorpion', isStandIn: false, standin: false };
    group.add(builtMesh, standinMesh);

    expect(findFlagMismatches(group).length).toBe(2);

    syncStandInFlags(group);
    expect(findFlagMismatches(group)).toEqual([]);
    expect(builtMesh.userData.isStandIn).toBe(false);
    expect(standinMesh.userData.isStandIn).toBe(true);

    builtMesh.geometry.dispose();
    (builtMesh.material as THREE.Material).dispose();
    standinMesh.geometry.dispose();
    (standinMesh.material as THREE.Material).dispose();
  });
});
