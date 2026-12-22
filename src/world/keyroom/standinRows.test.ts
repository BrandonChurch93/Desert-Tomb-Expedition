// Ruling 538mh, job 5: the live inventory's Key Room rows. The row counts are King 1's (collectMeshInventory,
// 494lo): a row's `visibleStandInCount` says how many stand-ins of it are drawn. Here: the Key Room's rows read 0
// where only hidden staging is flagged, and a carrier that draws nothing is not flagged at all.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { collectMeshInventory, isDrawnAsStandIn, syncStandInFlags, type MeshInventoryRow } from '../../parts/register';

const GEARS = 'keyroom.gear-pair-one-large-and-one-small-in-a-wall-rece';
const TORCHES = 'ramp.wall-torches-in-holders';
const DOORS = 'keyroom.plain-stone-slab-doors-of-the-key-room';
const KEY = 'hands.in-the-hand-key';

function loadedGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  return geo;
}

/** A built mesh: loaded geometry with a loaded image map. */
function built(name: string, partId: string): THREE.Mesh {
  const tex = new THREE.Texture({ width: 512, height: 512, src: 'assets/keyroom/x.webp' } as unknown as HTMLImageElement);
  const mesh = new THREE.Mesh(loadedGeometry(), new THREE.MeshStandardMaterial({ map: tex }));
  mesh.name = name;
  mesh.userData = { partId, unit: 'keyroom' };
  return mesh;
}

/** Staging in code: a primitive with no loaded image map. */
function staging(name: string, partId: string, shows: boolean): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 8), new THREE.MeshStandardMaterial());
  mesh.name = name;
  mesh.userData = { partId, unit: 'keyroom' };
  mesh.visible = shows;
  return mesh;
}

/** The carrier the mechanism loader leaves behind: writes neither colour nor depth, holds the built child. */
function carrier(name: string, partId: string, child: THREE.Mesh, emptyGeometry: boolean): THREE.Mesh {
  const geo = emptyGeometry ? new THREE.BufferGeometry() : new THREE.BoxGeometry(0.3, 0.04, 0.1);
  const mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.userData = { partId, unit: 'keyroom' };
  mesh.add(child);
  return mesh;
}

function rowOf(rows: MeshInventoryRow[], partId: string): MeshInventoryRow {
  const row = rows.find((r) => r.resolvedPartId === partId);
  if (!row) throw new Error(`no row ${partId}`);
  return row;
}

describe('Key Room live inventory rows (Ruling 538mh, job 5)', () => {
  it('counts no drawn stand-in in a row whose only flagged meshes are hidden staging: the gear pair and the wall torches', () => {
    const room = new THREE.Group();
    room.name = 'area_6_keyroom';
    // Same order as the room: the hidden staging meshes are met first.
    room.add(staging('keyroom_gear_large', GEARS, false), staging('keyroom_gear_small', GEARS, false));
    room.add(built('keyroom_recess_grease', GEARS), built('keyroom_gears', GEARS));
    room.add(staging('keyroom_torch_shafts_wood', TORCHES, false), staging('keyroom_torch_flame_core_0', TORCHES, false));
    room.add(built('keyroom_torch_brackets', TORCHES), built('keyroom_torch_cups', TORCHES));
    syncStandInFlags(room);
    const rows = collectMeshInventory(room);

    const gears = rowOf(rows, GEARS);
    expect([gears.meshCount, gears.visibleCount, gears.standInCount, gears.visibleStandInCount]).toEqual([4, 2, 2, 0]);
    const torches = rowOf(rows, TORCHES);
    expect([torches.meshCount, torches.visibleCount, torches.standInCount, torches.visibleStandInCount]).toEqual([4, 2, 2, 0]);
  });

  it('counts a stand-in that shows, wherever in the row it sits', () => {
    const room = new THREE.Group();
    // Built mesh first, showing staging mesh after it.
    room.add(built('keyroom_gears', GEARS), staging('keyroom_gear_small', GEARS, true));
    syncStandInFlags(room);
    const gears = rowOf(collectMeshInventory(room), GEARS);
    expect([gears.meshCount, gears.visibleCount, gears.visibleStandInCount]).toEqual([2, 2, 1]);
    expect(gears.isStandIn).toBe(true);
  });

  it('keeps the flag on a wholly hidden row of staging, with no mesh counted as showing', () => {
    const room = new THREE.Group();
    room.add(staging('keyroom_floor_sandstone', 'ramp.stone-floor-slabs', false));
    syncStandInFlags(room);
    const floor = rowOf(collectMeshInventory(room), 'ramp.stone-floor-slabs');
    expect([floor.meshCount, floor.visibleCount, floor.visibleStandInCount]).toEqual([1, 0, 0]);
    expect(floor.isStandIn).toBe(true);
  });

  it('does not flag a carrier that draws nothing: the two door carriers and the key carrier', () => {
    const room = new THREE.Group();
    const entry = carrier('keyroom_door_entry', DOORS, built('hero_door_keyroom_entry', DOORS), true);
    const exit = carrier('keyroom_door_exit', DOORS, built('hero_door_keyroom_exit', DOORS), true);
    const key = carrier('keyroom_bronze_key', KEY, built('hero_tomb_key', KEY), false);
    room.add(entry, exit, key);
    syncStandInFlags(room);

    for (const c of [entry, exit, key]) {
      expect(isDrawnAsStandIn(c, c.userData.partId), c.name).toBe(false);
      expect(c.userData.isStandIn, c.name).toBe(false);
    }
    const rows = collectMeshInventory(room);
    const doors = rowOf(rows, DOORS);
    expect([doors.meshCount, doors.visibleCount, doors.standInCount, doors.visibleStandInCount]).toEqual([4, 4, 0, 0]);
    expect(doors.isStandIn).toBe(false);
    const keyRow = rowOf(rows, KEY);
    expect([keyRow.meshCount, keyRow.visibleCount, keyRow.standInCount, keyRow.visibleStandInCount]).toEqual([2, 2, 0, 0]);
    expect(keyRow.isStandIn).toBe(false);
  });

  it('still flags a primitive that writes colour, or writes depth only, as a drawn stand-in', () => {
    const drawn = staging('keyroom_door_entry', DOORS, true);
    expect(isDrawnAsStandIn(drawn, DOORS)).toBe(true);
    // Writing depth alone still hides what is behind it: that is drawing.
    const depthOnly = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ colorWrite: false }));
    expect(isDrawnAsStandIn(depthOnly, DOORS)).toBe(true);
    // A carrier in a row that is itself a stand-in row keeps the row's flag.
    const inStandInRow = carrier('x', '__no.such-row', built('y', '__no.such-row'), true);
    expect(isDrawnAsStandIn(inStandInRow, '__no.such-row')).toBe(true);
  });
});
