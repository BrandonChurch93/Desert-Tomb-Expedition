// Ruling 538mh item 3 and Ruling 538mj item 4: the rows of the mesh inventory for the Blade Bridge room.
// A row holds every mesh of one part. The code-built walls and ledges stay in the room, hidden,
// behind the Blender-made ones; a row must say how many flagged meshes are DRAWN, not only that one exists.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { collectMeshInventory, resolveObjectPartId, syncStandInFlags } from '../../parts/register';
import { BK_BRIDGE_HIDDEN } from '../bridge_keyroom/loader';
import { buildBridgeUnit } from './index';

const SHAFT = 'bridge.shaft';
const LEDGES = 'bridge.ledges-at-the-two-ends-of-the-bridge';

describe('bridge: stand-in rows of the mesh inventory', () => {
  it('counts the flagged meshes that are drawn apart from the hidden ones', () => {
    const root = new THREE.Group();
    root.userData = { unit: 'bridge' };
    const hidden = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    hidden.userData = { partId: SHAFT, isStandIn: true, standin: true };
    hidden.visible = false;
    const drawn = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    drawn.userData = { partId: SHAFT, isStandIn: false, standin: false };
    root.add(hidden, drawn);

    const [row] = collectMeshInventory(root);
    expect(row.resolvedPartId).toBe(SHAFT);
    expect(row.meshCount).toBe(2);
    expect(row.visibleCount).toBe(1);
    // a mesh of the row shows and no showing mesh is flagged: the row is not flagged (Ruling 538mj item 4)
    expect(row.isStandIn).toBe(false);
    expect(row.standInCount).toBe(1);
    expect(row.visibleStandInCount).toBe(0);

    // the Blender load failed: the code-built mesh is drawn again, and the row says so
    hidden.visible = true;
    const failed = collectMeshInventory(root)[0];
    expect([failed.isStandIn, failed.visibleStandInCount]).toEqual([true, 1]);

    // nothing of the row shows (a room not yet shown): the row keeps the flag of what would be drawn
    hidden.visible = false;
    drawn.visible = false;
    const dark = collectMeshInventory(root)[0];
    expect([dark.isStandIn, dark.visibleCount, dark.standInCount, dark.visibleStandInCount]).toEqual([true, 0, 1, 0]);
    drawn.visible = true;

    // the order of the meshes does not change the row
    root.remove(hidden);
    root.add(hidden);
    hidden.visible = false;
    const [again] = collectMeshInventory(root);
    expect([again.isStandIn, again.standInCount, again.visibleStandInCount]).toEqual([false, 1, 0]);
  });

  it('the 4 unshown shell fallback meshes are removed (494sl), leaving only drawn support meshes', () => {
    const unit = buildBridgeUnit({ seed: 7, tier: 'rough' });
    const names = new Set<string>();
    const count = new Map<string, number>();
    unit.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      names.add(o.name);
      const part = resolveObjectPartId(o, '');
      if (part !== SHAFT && part !== LEDGES) return;
      count.set(part, (count.get(part) ?? 0) + 1);
    });
    for (const removed of ['bridge_chasm_walls', 'bridge_ceiling_stone', 'bridge_ledges_stone', 'bridge_far_wall_stone']) {
      expect(names.has(removed), removed).toBe(false);
      expect(BK_BRIDGE_HIDDEN).not.toContain(removed);
    }
    // Visible dressed support meshes stay present
    expect(names.has('bridge_chasm_arches')).toBe(true);
    expect(names.has('bridge_shaft_void')).toBe(true);
    expect(count.get(SHAFT)).toBe(3);
    expect(count.get(LEDGES)).toBe(2);
    unit.dispose();
  });

  it('a mesh that writes neither colour nor depth is not flagged for what it draws; a depth-only mesh still is', () => {
    const root = new THREE.Group();
    root.userData = { unit: 'bridge' };
    const proxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 });
    const carrier = new THREE.Mesh(new THREE.BufferGeometry(), proxyMat);
    carrier.userData = { partId: SHAFT };
    const depthOnly = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ colorWrite: false }));
    depthOnly.userData = { partId: SHAFT };
    const plain = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    plain.userData = { partId: SHAFT };
    // a carrier in a row with no part (unmapped) keeps its flag: the row's state comes first
    const noRow = new THREE.Mesh(new THREE.BufferGeometry(), proxyMat);
    noRow.name = 'zz_no_such_part_carrier';
    root.add(carrier, depthOnly, plain, noRow);
    syncStandInFlags(root);
    expect(carrier.userData.isStandIn).toBe(false);
    expect(depthOnly.userData.isStandIn).toBe(true);
    expect(plain.userData.isStandIn).toBe(true);
    expect(noRow.userData.isStandIn).toBe(true);
    const row = collectMeshInventory(root).find((r) => r.resolvedPartId === SHAFT)!;
    expect([row.meshCount, row.visibleCount, row.standInCount, row.visibleStandInCount, row.isStandIn]).toEqual([3, 3, 2, 2, true]);
  });

  it('with the hidden meshes hidden, only they hold the flag of the two rows once the drawn ones are built', () => {
    const unit = buildBridgeUnit({ seed: 7, tier: 'rough' });
    syncStandInFlags(unit.group);
    // What the page does after its loads (MEASURED there, not here: no image loads under the tests):
    // the shell hides the code-built walls and ledges, and the drawn meshes carry loaded image maps.
    unit.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const part = resolveObjectPartId(o, '');
      if (part !== SHAFT && part !== LEDGES) return;
      if (BK_BRIDGE_HIDDEN.includes(o.name)) o.visible = false;
      else o.userData = { ...o.userData, isStandIn: false, standin: false };
    });
    const rows = collectMeshInventory(unit.group).filter(
      (r) => r.resolvedPartId === SHAFT || r.resolvedPartId === LEDGES,
    );
    expect(rows.map((r) => r.resolvedPartId).sort()).toEqual([LEDGES, SHAFT]);
    for (const r of rows) {
      expect(r.isStandIn, r.rawLabel).toBe(false);
      expect(r.visibleStandInCount, r.rawLabel).toBe(0);
    }
    const shaft = rows.find((r) => r.resolvedPartId === SHAFT)!;
    const ledges = rows.find((r) => r.resolvedPartId === LEDGES)!;
    expect([shaft.meshCount, shaft.standInCount]).toEqual([3, 0]);
    expect([ledges.meshCount, ledges.standInCount]).toEqual([2, 0]);
    unit.dispose();
  });
});
