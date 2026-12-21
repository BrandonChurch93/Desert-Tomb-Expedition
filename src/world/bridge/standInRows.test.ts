// Ruling 538mh item 3: the rows of the mesh inventory for the Blade Bridge room.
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
    expect(row.isStandIn).toBe(true);
    expect(row.standInCount).toBe(1);
    expect(row.visibleStandInCount).toBe(0);

    // the Blender load failed: the code-built mesh is drawn again, and the row says so
    hidden.visible = true;
    expect(collectMeshInventory(root)[0].visibleStandInCount).toBe(1);

    // the order of the meshes does not change the row
    root.remove(hidden);
    root.add(hidden);
    hidden.visible = false;
    const [again] = collectMeshInventory(root);
    expect([again.isStandIn, again.standInCount, again.visibleStandInCount]).toEqual([true, 1, 0]);
  });

  it('the first mesh of the shaft row and of the ledges row is one the Blender shell hides', () => {
    const unit = buildBridgeUnit({ seed: 7, tier: 'rough' });
    const first = new Map<string, string>();
    const count = new Map<string, number>();
    unit.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const part = resolveObjectPartId(o, '');
      if (part !== SHAFT && part !== LEDGES) return;
      if (!first.has(part)) first.set(part, o.name);
      count.set(part, (count.get(part) ?? 0) + 1);
    });
    expect(first.get(SHAFT)).toBe('bridge_chasm_walls');
    expect(first.get(LEDGES)).toBe('bridge_ledges_stone');
    expect(BK_BRIDGE_HIDDEN).toContain(first.get(SHAFT));
    expect(BK_BRIDGE_HIDDEN).toContain(first.get(LEDGES));
    expect(count.get(SHAFT)).toBe(6);
    expect(count.get(LEDGES)).toBe(3);
    unit.dispose();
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
      expect(r.isStandIn, r.rawLabel).toBe(true);
      expect(r.visibleStandInCount, r.rawLabel).toBe(0);
    }
    const shaft = rows.find((r) => r.resolvedPartId === SHAFT)!;
    const ledges = rows.find((r) => r.resolvedPartId === LEDGES)!;
    expect([shaft.meshCount, shaft.standInCount]).toEqual([6, 3]);
    expect([ledges.meshCount, ledges.standInCount]).toEqual([3, 1]);
    unit.dispose();
  });
});
