import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import * as exterior from '../world/exterior/horizonLoader';
import {
  applyRoomVisibility,
  computeEyeDoorwayChainCoveragePct,
  computeRoomVisibility,
  createRoomCullStack,
  CULL_ROOM_AREA_ID,
  CULL_ROOM_BOUNDS,
  CULL_ROOM_IDS,
  HEADSET_FAR_ROOM_BLOCKER_HEX,
  HEADSET_FAR_ROOM_BLOCKER_Z,
  HEADSET_FAR_ROOM_CULL_ROOMS,
  HEADSET_FAR_ROOM_HIDE_PCT,
  HEADSET_FAR_ROOM_SHOW_PCT,
  isGalleryVisibleFromCamera,
  OUTDOOR_VISIBILITY,
  parseFarRoomCullSwitch,
  resetHeadsetFarRoomCullState,
  ROOM_MARGIN_M,
  passesGates,
  ROOM_VISIBILITY,
  roomsAtPosition,
  setSubtreeDrawn,
  setSubtreeForeignShadowExcluded,
  type CullGates,
  type CullRoomId,
  type CullVec3,
} from './roomCulling';
import { LAYOUT_AREAS, type LayoutSolid } from '../scenes/colliders';
import { FILM_SHOTS, rayLayoutSolidHit, sampleFilmShotCamera } from '../capture/filmShots';
import { BlockoutScene } from '../scenes/blockout';
import { BURIAL_TEST_CAMERA, BURIAL_WALKER_CAMERA, PHASE3_GALLERY_CAMERAS } from '../core/engine';

const centreOf = (id: CullRoomId): CullVec3 => {
  const b = CULL_ROOM_BOUNDS[id];
  return [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
};

describe('room culling: which rooms are drawn from where', () => {
  it('reads the nine rooms from world/layout.json', () => {
    expect(CULL_ROOM_IDS).toHaveLength(9);
    for (const id of CULL_ROOM_IDS) {
      const area = LAYOUT_AREAS.find((a) => a.id === CULL_ROOM_AREA_ID[id]);
      expect(area?.unit).toBe(id);
      expect(CULL_ROOM_BOUNDS[id].min).toEqual(area?.bounds.min);
      expect(CULL_ROOM_BOUNDS[id].max).toEqual(area?.bounds.max);
    }
  });

  it.each(CULL_ROOM_IDS.map((id) => [id]))('standing in the middle of %s draws its row of the table', (id) => {
    const r = computeRoomVisibility(centreOf(id as CullRoomId));
    expect(r.zone).toBe('rooms');
    expect(r.standingIn).toContain(id);
    for (const v of ROOM_VISIBILITY[id as CullRoomId]) expect(r.visible).toContain(v);
    expect(r.visible).toContain(id);
  });

  it('every row holds its own room and is mutual with its doorway neighbours', () => {
    const chain: CullRoomId[] = ['front', 'ramp', 'pillars', 'bridge', 'keyroom', 'gallery', 'burial'];
    for (const id of CULL_ROOM_IDS) expect(ROOM_VISIBILITY[id]).toContain(id);
    for (let i = 0; i + 1 < chain.length; i++) {
      expect(ROOM_VISIBILITY[chain[i]!]).toContain(chain[i + 1]);
      expect(ROOM_VISIBILITY[chain[i + 1]!]).toContain(chain[i]);
    }
    expect(ROOM_VISIBILITY.pillars).toContain('treasury');
    expect(ROOM_VISIBILITY.treasury).toContain('pillars');
    expect(ROOM_VISIBILITY.camp).toContain('front');
    expect(ROOM_VISIBILITY.front).toContain('camp');
  });

  it('the deep rooms and the kings are not drawn from the camp or the open ground', () => {
    const deep: CullRoomId[] = ['pillars', 'treasury', 'bridge', 'keyroom', 'gallery', 'burial'];
    const campExit: CullVec3 = [21.5, 0.4, 51.0];
    const between: CullVec3 = [9.0, 0.5, 36.0];
    for (const p of [campExit, centreOf('camp'), between]) {
      const r = computeRoomVisibility(p);
      for (const d of deep) expect(r.visible).not.toContain(d);
      for (const v of ['camp', 'front', 'ramp'] as CullRoomId[]) expect(r.visible).toContain(v);
    }
    expect(computeRoomVisibility(between).zone).toBe('outdoor');
    expect(computeRoomVisibility(between).visible).toEqual(CULL_ROOM_IDS.filter((id) => OUTDOOR_VISIBILITY.includes(id)));
  });

  it('off-axis rooms are left out inside the tomb; the rooms on the axis never are', () => {
    const axis: CullRoomId[] = ['ramp', 'pillars', 'bridge', 'keyroom', 'gallery', 'burial'];
    for (const id of axis) {
      const r = computeRoomVisibility(centreOf(id));
      for (const a of axis) expect(r.visible).toContain(a);
    }
    for (const id of ['bridge', 'keyroom', 'gallery', 'burial'] as CullRoomId[]) {
      const r = computeRoomVisibility(centreOf(id));
      expect(r.visible).not.toContain('camp');
      expect(r.visible).not.toContain('front');
      expect(r.visible).not.toContain('treasury');
    }
    const t = computeRoomVisibility(centreOf('treasury'));
    expect(t.visible).toEqual(['pillars', 'treasury', 'bridge']);
    expect(computeRoomVisibility(centreOf('pillars')).visible).not.toContain('camp');
  });

  it('in a doorway throat both sides are drawn (no pop at a threshold)', () => {
    const throats: Array<[CullRoomId, CullRoomId, CullVec3]> = [
      ['front', 'ramp', [0, 0.5, 0]],
      ['ramp', 'pillars', [0, -1.85, -28]],
      ['pillars', 'bridge', [0, -1.85, -53.5]],
      ['bridge', 'keyroom', [0, -1.85, -65.5]],
      ['keyroom', 'gallery', [0, -1.85, -70.1]],
      ['gallery', 'burial', [0, -1.85, -104.75]],
      ['pillars', 'treasury', [5.3, -2.05, -39.75]],
    ];
    for (const [a, b, p] of throats) {
      const r = computeRoomVisibility(p);
      expect(r.standingIn).toContain(a);
      expect(r.standingIn).toContain(b);
      for (const v of [...ROOM_VISIBILITY[a], ...ROOM_VISIBILITY[b]]) expect(r.visible).toContain(v);
      // one step to either side of the threshold nothing of the room stood in or its neighbour goes missing
      for (const dz of [-ROOM_MARGIN_M * 0.9, ROOM_MARGIN_M * 0.9]) {
        const q: CullVec3 = a === 'pillars' && b === 'treasury' ? [p[0] + dz, p[1], p[2]] : [p[0], p[1], p[2] + dz];
        const rq = computeRoomVisibility(q);
        expect(rq.visible).toContain(a);
        expect(rq.visible).toContain(b);
      }
    }
  });

  it('the escape changes nothing: the answer is a function of the position alone, and the escape unit is not culled', () => {
    expect(CULL_ROOM_IDS).not.toContain('escape' as CullRoomId);
    for (const shot of FILM_SHOTS.filter((s) => s.escapeState)) {
      const cam = sampleFilmShotCamera(shot, 0.5);
      const a = computeRoomVisibility(cam.pos as CullVec3);
      const b = computeRoomVisibility(cam.pos as CullVec3);
      expect(a).toEqual(b);
      expect(a.zone).not.toBe('fallback');
    }
  });

  it('a camera in no room and not on the open ground draws everything', () => {
    for (const p of [[0, 60, -50], [200, 2, 200], [0, -40, -80], [NaN, 0, 0], [0, 30, 20]] as CullVec3[]) {
      const r = computeRoomVisibility(p);
      expect(r.zone).toBe('fallback');
      expect(r.visible).toEqual(CULL_ROOM_IDS);
    }
  });

  it('is deterministic', () => {
    for (const id of CULL_ROOM_IDS) {
      expect(computeRoomVisibility(centreOf(id))).toEqual(computeRoomVisibility(centreOf(id)));
      expect(roomsAtPosition(centreOf(id))).toEqual(roomsAtPosition(centreOf(id)));
    }
  });
});

describe('room culling: applying it to a scene', () => {
  it('takes meshes out by layer, leaves lights and visible flags alone, and puts everything back', () => {
    const room = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    const hiddenStandIn = new THREE.Mesh(mesh.geometry, mesh.material);
    hiddenStandIn.visible = false;
    const light = new THREE.PointLight(0xffffff, 1);
    const onLayer2 = new THREE.Mesh(mesh.geometry, mesh.material);
    onLayer2.layers.set(2);
    room.add(mesh, hiddenStandIn, light, onLayer2);

    setSubtreeDrawn(room, false);
    expect(mesh.layers.mask).toBe(0);
    expect(onLayer2.layers.mask).toBe(0);
    expect(light.layers.mask).toBe(1);
    expect(mesh.visible).toBe(true);
    expect(hiddenStandIn.visible).toBe(false);
    expect(room.visible).toBe(true);

    // a part loaded while the room is out is caught by the next call
    const late = new THREE.Mesh(mesh.geometry, mesh.material);
    room.add(late);
    expect(setSubtreeDrawn(room, false)).toBe(1);
    expect(late.layers.mask).toBe(0);

    setSubtreeDrawn(room, true);
    expect(mesh.layers.mask).toBe(1);
    expect(late.layers.mask).toBe(1);
    expect(onLayer2.layers.mask).toBe(4);
    expect(hiddenStandIn.visible).toBe(false);
    expect(setSubtreeDrawn(room, true)).toBe(0);
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
  });

  it('enabled = false draws every room', () => {
    const groups = Object.fromEntries(CULL_ROOM_IDS.map((id) => [id, new THREE.Group()])) as Record<CullRoomId, THREE.Group>;
    for (const id of CULL_ROOM_IDS) groups[id].add(new THREE.Object3D());
    applyRoomVisibility(groups, [21.5, 0.4, 51.0], true);
    expect(groups.gallery.children[0]!.layers.mask).toBe(0);
    expect(groups.camp.children[0]!.layers.mask).toBe(1);
    const r = applyRoomVisibility(groups, [21.5, 0.4, 51.0], false);
    expect(r.visible).toEqual(CULL_ROOM_IDS);
    for (const id of CULL_ROOM_IDS) expect(groups[id].children[0]!.layers.mask).toBe(1);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Sight lines: from every film camera and from the still cameras, no room that is left out can be seen.
// Rays are cast against the fixed solids of world/layout.json (walls, floors, ceilings; doors and other moving
// parts count as open).
// ---------------------------------------------------------------------------------------------------------------

const FIXED_SOLIDS: LayoutSolid[] = LAYOUT_AREAS.filter((a) => a.id !== '9').flatMap((a) =>
  a.solids.filter((s) => s.shape === 'box' && s.moves !== true && !s.only_in && !s.hidden_in),
);

const solidsNamed = (areaId: string, re: RegExp): LayoutSolid[] =>
  (LAYOUT_AREAS.find((a) => a.id === areaId)?.solids ?? []).filter((s) => re.test(s.name));
const TOMB_DOOR_SOLIDS = solidsNamed('2', /^Door slab with the socket ring/i);
const FAR_DOOR_SOLIDS = solidsNamed('4', /^Far door leaf/i);

function solidsFor(gates: CullGates): LayoutSolid[] {
  return [
    ...FIXED_SOLIDS,
    ...(gates.tombDoorShut ? TOMB_DOOR_SOLIDS : []),
    ...(gates.pillarsFarDoorShut ? FAR_DOOR_SOLIDS : []),
  ];
}

const GATE_STATES: CullGates[] = [
  {},
  { tombDoorShut: true },
  { pillarsFarDoorShut: true },
  { tombDoorShut: true, pillarsFarDoorShut: true },
];

function seenPoints(pos: CullVec3, lookAt: CullVec3, vfovDeg: number, room: CullRoomId, solids: LayoutSolid[] = FIXED_SOLIDS): number {
  const b = CULL_ROOM_BOUNDS[room];
  const dir = new THREE.Vector3(lookAt[0] - pos[0], lookAt[1] - pos[1], lookAt[2] - pos[2]).normalize();
  const halfV = THREE.MathUtils.degToRad(vfovDeg) / 2;
  const halfDiag = Math.atan(Math.tan(halfV) * Math.hypot(1, 16 / 9));
  const inset = 0.15;
  let seen = 0;
  const n = [7, 5, 9];
  const to = new THREE.Vector3();
  for (let i = 0; i < n[0]!; i++) {
    for (let j = 0; j < n[1]!; j++) {
      for (let k = 0; k < n[2]!; k++) {
        const pt: CullVec3 = [
          b.min[0] + inset + ((b.max[0] - b.min[0] - 2 * inset) * i) / (n[0]! - 1),
          b.min[1] + inset + ((b.max[1] - b.min[1] - 2 * inset) * j) / (n[1]! - 1),
          b.min[2] + inset + ((b.max[2] - b.min[2] - 2 * inset) * k) / (n[2]! - 1),
        ];
        to.set(pt[0] - pos[0], pt[1] - pos[1], pt[2] - pos[2]);
        const dist = to.length();
        if (dist < 1e-6) continue;
        to.divideScalar(dist);
        if (to.angleTo(dir) > halfDiag) continue;
        const rd: CullVec3 = [to.x, to.y, to.z];
        let blocked = false;
        for (const s of solids) {
          const t = rayLayoutSolidHit(pos, rd, s);
          if (t !== null && t > 1e-4 && t < dist - 1e-3) {
            blocked = true;
            break;
          }
        }
        if (!blocked) seen += 1;
      }
    }
  }
  return seen;
}

describe('room culling: nothing a film or still camera sees is left out', () => {
  const cameras: Array<{ name: string; pos: CullVec3; lookAt: CullVec3; vfovDeg: number }> = [];
  for (const shot of FILM_SHOTS) {
    for (const t of [0, 0.5, 1]) {
      const c = sampleFilmShotCamera(shot, t);
      cameras.push({ name: `${shot.id}@${t}`, pos: c.pos as CullVec3, lookAt: c.lookAt as CullVec3, vfovDeg: shot.vfovDeg });
    }
  }
  const g = PHASE3_GALLERY_CAMERAS['gallery.look'];
  cameras.push({ name: 'gallery.look', pos: g.p, lookAt: g.lookAt, vfovDeg: g.vfovDeg });
  cameras.push({ name: 'burial.test', pos: BURIAL_TEST_CAMERA.p, lookAt: BURIAL_TEST_CAMERA.lookAt, vfovDeg: BURIAL_TEST_CAMERA.vfovDeg });
  cameras.push({ name: 'burial.walker', pos: BURIAL_WALKER_CAMERA.p, lookAt: BURIAL_WALKER_CAMERA.lookAt, vfovDeg: BURIAL_WALKER_CAMERA.vfovDeg });

  it('covers S01 to S13b and gallery.look', () => {
    expect(new Set(FILM_SHOTS.map((s) => s.id)).size).toBe(14);
    expect(cameras.length).toBe(14 * 3 + 3);
  });

  it('the door solids of the layout are found', () => {
    expect(TOMB_DOOR_SOLIDS).toHaveLength(1);
    expect(FAR_DOOR_SOLIDS).toHaveLength(2);
  });

  it('no camera stands in the fallback zone, and with the two doors open or shut no left-out room has a point in open sight', () => {
    const leaks: string[] = [];
    for (const gates of GATE_STATES) {
      const solids = solidsFor(gates);
      for (const cam of cameras) {
        const r = computeRoomVisibility(cam.pos, gates);
        if (r.zone === 'fallback') leaks.push(`${cam.name}: fallback`);
        for (const room of CULL_ROOM_IDS) {
          if (r.visible.includes(room)) continue;
          const seen = seenPoints(cam.pos, cam.lookAt, cam.vfovDeg, room, solids);
          if (seen > 0) {
            leaks.push(`${cam.name} [${r.standingIn.join('+') || r.zone}] ${JSON.stringify(gates)} sees ${seen} points of ${room}`);
          }
        }
      }
    }
    expect(leaks).toEqual([]);
  }, 240_000);
});

describe('room culling: shut doors', () => {
  it('with the tomb door shut the tomb is not drawn from the front, and the front side is not drawn from inside', () => {
    const shut: CullGates = { tombDoorShut: true };
    expect(computeRoomVisibility(centreOf('front'), shut).visible).toEqual(['camp', 'front', 'ramp']);
    expect(computeRoomVisibility(centreOf('front')).visible).toContain('gallery');
    expect(computeRoomVisibility(centreOf('ramp'), shut).visible).not.toContain('camp');
    expect(computeRoomVisibility(centreOf('ramp'), shut).visible).toContain('front');
    expect(computeRoomVisibility(centreOf('ramp'), shut).visible).toContain('gallery');
  });

  it('with the far door of the hall shut the kings are not drawn from the ramp, the hall or the treasury', () => {
    const shut: CullGates = { pillarsFarDoorShut: true };
    for (const id of ['ramp', 'pillars'] as CullRoomId[]) {
      const v = computeRoomVisibility(centreOf(id), shut).visible;
      expect(v).toContain('bridge');
      for (const d of ['keyroom', 'gallery', 'burial'] as CullRoomId[]) expect(v).not.toContain(d);
    }
    for (const id of ['bridge', 'keyroom', 'gallery', 'burial'] as CullRoomId[]) {
      const v = computeRoomVisibility(centreOf(id), shut).visible;
      expect(v).toEqual(['pillars', 'bridge', 'keyroom', 'gallery', 'burial']);
    }
    expect(computeRoomVisibility(centreOf('front'), shut).visible).toEqual(['camp', 'front', 'ramp', 'pillars', 'bridge']);
  });

  it('a room always passes its own gates, and the two rooms at a shut door stay drawn', () => {
    const both: CullGates = { tombDoorShut: true, pillarsFarDoorShut: true };
    for (const id of CULL_ROOM_IDS) expect(passesGates(id, id, both)).toBe(true);
    expect(passesGates('front', 'ramp', both)).toBe(true);
    expect(passesGates('ramp', 'front', both)).toBe(true);
    expect(passesGates('pillars', 'bridge', both)).toBe(true);
    expect(passesGates('bridge', 'pillars', both)).toBe(true);
    expect(passesGates('front', 'pillars', both)).toBe(false);
    expect(passesGates('pillars', 'gallery', both)).toBe(false);
    expect(passesGates('pillars', 'gallery', {})).toBe(true);
  });

  it('in a doorway throat at a shut door both sides are still drawn', () => {
    const both: CullGates = { tombDoorShut: true, pillarsFarDoorShut: true };
    const atTomb = computeRoomVisibility([0, 0.5, 0], both).visible;
    expect(atTomb).toContain('front');
    expect(atTomb).toContain('ramp');
    const atFar = computeRoomVisibility([0, -1.85, -53.5], both).visible;
    expect(atFar).toContain('pillars');
    expect(atFar).toContain('bridge');
  });

  it('localRoomOnly restricts visibility to the room(s) the eye stands in', () => {
    const inGallery = computeRoomVisibility(centreOf('gallery'), { localRoomOnly: true });
    expect(inGallery.zone).toBe('rooms');
    expect(inGallery.standingIn).toEqual(['gallery']);
    expect(inGallery.visible).toEqual(['gallery']);

    const inBurial = computeRoomVisibility(centreOf('burial'), { localRoomOnly: true });
    expect(inBurial.zone).toBe('rooms');
    expect(inBurial.standingIn).toEqual(['burial']);
    expect(inBurial.visible).toEqual(['burial']);

    // Without localRoomOnly, gallery still sees the full open axis
    const openGallery = computeRoomVisibility(centreOf('gallery'), {});
    expect(openGallery.visible).toContain('keyroom');
    expect(openGallery.visible).toContain('pillars');
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Counts before and after, from the scene built in code (no Blender model is loaded outside the browser, so these
// are the counts of the code-built parts; the browser counts are larger).
// ---------------------------------------------------------------------------------------------------------------

function countDrawn(root: THREE.Object3D): { meshes: number; triangles: number; drawCalls: number } {
  let meshes = 0;
  let triangles = 0;
  let drawCalls = 0;
  const walk = (o: THREE.Object3D): void => {
    if (!o.visible) return;
    const m = o as THREE.Mesh;
    if ((m.isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) && (o.layers.mask & 1) !== 0 && m.geometry) {
      const geo = m.geometry;
      const count = geo.index ? geo.index.count : (geo.getAttribute('position')?.count ?? 0);
      const inst = (o as THREE.InstancedMesh).isInstancedMesh ? (o as THREE.InstancedMesh).count : 1;
      meshes += 1;
      triangles += Math.floor(count / 3) * inst;
      drawCalls += Array.isArray(m.material) ? Math.max(1, geo.groups.length) : 1;
    }
    for (const c of o.children) walk(c);
  };
  walk(root);
  return { meshes, triangles, drawCalls };
}

describe('room culling: counts before and after (code-built scene)', () => {
  it('mounts the distant terrain outside and restores its draw layer on the open return ramp', async () => {
    const terrain = new THREE.Mesh();
    const mount = vi.spyOn(exterior, 'mountExteriorHorizonInBrowser').mockImplementation(async (parent) => {
      parent.add(terrain);
      return null;
    });
    const scene = new BlockoutScene(1);
    try {
      await scene.exteriorHorizonReady;
      expect(mount).toHaveBeenCalledOnce();
      expect(terrain.parent).toBe(scene.areas.get(CULL_ROOM_AREA_ID.camp)?.group);
      for (const [room, drawn] of [['front', true], ['pillars', false], ['treasury', false], ['ramp', true]] as const) {
        scene.applyRoomCulling(centreOf(room), true, { tombDoorShut: false });
        expect(terrain.layers.isEnabled(0)).toBe(drawn);
      }
    } finally {
      mount.mockRestore();
      terrain.geometry.dispose();
      (terrain.material as THREE.Material).dispose();
      scene.dispose();
    }
  });

  const shut: CullGates = { tombDoorShut: true, pillarsFarDoorShut: true };
  const places: Array<{ name: string; eye: CullVec3; mustDrop: boolean; gates?: CullGates }> = [
    { name: 'camp exit', eye: [21.5, 0.4, 51.0], mustDrop: true },
    { name: 'front, doors shut', eye: [0, 0.5, 10], mustDrop: true, gates: shut },
    { name: 'ramp, doors open', eye: [0, 0.4, -14], mustDrop: false },
    { name: 'ramp, far door shut', eye: [0, 0.4, -14], mustDrop: true, gates: { pillarsFarDoorShut: true } },
    { name: 'pillars, doors open', eye: [0, -1.85, -40], mustDrop: true },
    { name: 'pillars, far door shut', eye: [0, -1.85, -40], mustDrop: true, gates: { pillarsFarDoorShut: true } },
    { name: 'gallery', eye: [0, -1.85, -87], mustDrop: true },
    { name: 'burial', eye: [0, -1.85, -108.75], mustDrop: true },
  ];

  it('fewer meshes, triangles and draw calls are sent wherever a room is left out, and all come back', () => {
    const scene = new BlockoutScene(1);
    const all = countDrawn(scene.root);
    const rows: string[] = [];
    for (const place of places) {
      scene.applyRoomCulling(place.eye, false);
      const before = countDrawn(scene.root);
      expect(before).toEqual(all);
      const r = scene.applyRoomCulling(place.eye, true, place.gates);
      const after = countDrawn(scene.root);
      rows.push(
        `${place.name} [${r.visible.join(',')}]: meshes ${before.meshes} -> ${after.meshes}, triangles ${before.triangles} -> ${after.triangles}, draw calls ${before.drawCalls} -> ${after.drawCalls}`,
      );
      if (place.mustDrop) {
        expect(after.meshes).toBeLessThan(before.meshes);
        expect(after.triangles).toBeLessThan(before.triangles);
        expect(after.drawCalls).toBeLessThan(before.drawCalls);
      } else {
        expect(after).toEqual(before);
      }
    }
    scene.applyRoomCulling([0, 60, -50], true);
    expect(countDrawn(scene.root)).toEqual(all);
    console.info('[room culling] code-built scene, before -> after\n' + rows.join('\n'));
    scene.dispose();
  });

  it('no light is taken out', () => {
    const scene = new BlockoutScene(1);
    const lights: THREE.Light[] = [];
    scene.root.traverse((o) => {
      if ((o as THREE.Light).isLight) lights.push(o as THREE.Light);
    });
    scene.applyRoomCulling([21.5, 0.4, 51.0], true);
    expect(lights.length).toBeGreaterThan(0);
    for (const l of lights) expect(l.layers.mask).toBe(1);
    scene.dispose();
  });

  it('restores the outer camera room culling after a nested inner camera render (e.g. CubeCamera mid-frame)', () => {
    const scene = new BlockoutScene(1);
    const campGroup = scene.root.getObjectByName('area_1_camp');
    expect(campGroup).toBeTruthy();

    const firstDrawableIn = (root: THREE.Object3D): THREE.Object3D => {
      let found: THREE.Object3D | null = null;
      root.traverse((o) => {
        if (!found && (o as THREE.Mesh).isMesh) found = o;
      });
      if (!found) throw new Error(`no mesh under ${root.name}`);
      return found;
    };
    const campMesh = firstDrawableIn(campGroup!);

    const frontCam = new THREE.PerspectiveCamera();
    frontCam.position.set(4.589, 1.5, 28.553); // Area 2 (front) — frame 1768 walker eye
    frontCam.updateMatrixWorld(true);

    const galleryCubeCam = new THREE.PerspectiveCamera();
    const galCenter = centreOf('gallery');
    galleryCubeCam.position.set(galCenter[0], galCenter[1], galCenter[2]); // Area 7 (gallery) — zoneCubeCamera capture position
    galleryCubeCam.updateMatrixWorld(true);

    const pos = new THREE.Vector3();
    const stack = createRoomCullStack<THREE.Camera>((cam) => {
      cam.getWorldPosition(pos);
      scene.applyRoomCulling([pos.x, pos.y, pos.z], true);
    });

    // Outer render begins from front: camp must be drawn.
    stack.onBeforeRender(frontCam);
    expect(stack.depth()).toBe(1);
    expect(campMesh.layers.mask).toBe(1);

    // Mid-frame nested CubeCamera render from gallery: camp is culled for the cube face.
    stack.onBeforeRender(galleryCubeCam);
    expect(stack.depth()).toBe(2);
    expect(campMesh.layers.mask).toBe(0);

    // Nested render finishes: outer front camera culling must be restored immediately.
    stack.onAfterRender();
    expect(stack.depth()).toBe(1);
    expect(campMesh.layers.mask).toBe(1);

    // Outer render finishes.
    stack.onAfterRender();
    expect(stack.depth()).toBe(0);
    expect(campMesh.layers.mask).toBe(1);

    scene.dispose();
  });
});

describe('room culling: Gallery doorway-portal visibility & foreign shadow-map exclusion (Ruling 513e)', () => {
  function makeCamera(pos: CullVec3, lookAt: CullVec3, vfovDeg = 60, aspect = 16 / 9): THREE.PerspectiveCamera {
    const cam = new THREE.PerspectiveCamera(vfovDeg, aspect, 0.05, 360);
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();
    return cam;
  }

  it('culls Gallery from Burial when looking away from the doorway, and draws it when looking back through the doorway', () => {
    const burialTestCam = makeCamera(BURIAL_TEST_CAMERA.p, BURIAL_TEST_CAMERA.lookAt, BURIAL_TEST_CAMERA.vfovDeg);
    expect(isGalleryVisibleFromCamera(burialTestCam)).toBe(false);
    expect(computeRoomVisibility(BURIAL_TEST_CAMERA.p, {}, burialTestCam).visible).not.toContain('gallery');

    // Escape start in Burial looking at sarcophagus (-z): Gallery is behind camera -> culled
    const escapeStartPos: CullVec3 = [-1.312, -1.35, -111.125];
    const escapeStartCam = makeCamera(escapeStartPos, [0, -2.5, -112.0]);
    expect(isGalleryVisibleFromCamera(escapeStartCam)).toBe(false);
    expect(computeRoomVisibility(escapeStartPos, {}, escapeStartCam).visible).not.toContain('gallery');

    // Turning back toward Gallery doorway (+z) from Burial: Gallery MUST be drawn
    const lookingBackCam = makeCamera(escapeStartPos, [0, -2.2, -104.5]);
    expect(isGalleryVisibleFromCamera(lookingBackCam)).toBe(true);
    expect(computeRoomVisibility(escapeStartPos, {}, lookingBackCam).visible).toContain('gallery');

    // Standing inside Gallery looking north into Burial (BURIAL_WALKER_CAMERA): Gallery stays drawn
    const walkerCam = makeCamera(BURIAL_WALKER_CAMERA.p, BURIAL_WALKER_CAMERA.lookAt, BURIAL_WALKER_CAMERA.vfovDeg);
    expect(isGalleryVisibleFromCamera(walkerCam)).toBe(true);
    expect(computeRoomVisibility(BURIAL_WALKER_CAMERA.p, {}, walkerCam).visible).toContain('gallery');
  });

  it('culls Gallery from Key Room when looking away or exit slab is shut, and draws it when looking through the open doorway', () => {
    const krPos: CullVec3 = [0, -1.85, -68.0];
    const lookNorth = makeCamera(krPos, [0, -2.0, -75.0]);
    expect(isGalleryVisibleFromCamera(lookNorth, {})).toBe(true);
    expect(isGalleryVisibleFromCamera(lookNorth, { keyRoomExitShut: true })).toBe(false);
    expect(computeRoomVisibility(krPos, { keyRoomExitShut: true }, lookNorth).visible).not.toContain('gallery');

    const lookSouth = makeCamera(krPos, [0, -1.85, -60.0]);
    expect(isGalleryVisibleFromCamera(lookSouth, {})).toBe(false);
    expect(computeRoomVisibility(krPos, {}, lookSouth).visible).not.toContain('gallery');
  });

  it('culls Gallery from Bridge when the doorway chain does not align in view, and draws it when aligned through open doors', () => {
    // Straight down the centre axis from Bridge: both bridge->keyroom and keyroom->gallery align
    const centerBridge: CullVec3 = [0, -1.85, -59.0];
    const lookGallery = makeCamera(centerBridge, [0, -2.0, -75.0]);
    expect(isGalleryVisibleFromCamera(lookGallery, {})).toBe(true);
    expect(isGalleryVisibleFromCamera(lookGallery, { keyRoomEntryShut: true })).toBe(false);
    expect(isGalleryVisibleFromCamera(lookGallery, { keyRoomExitShut: true })).toBe(false);

    // Off-axis in Bridge looking at side wall or back toward Pillars: Gallery cannot be seen
    const lookBack = makeCamera(centerBridge, [0, -1.85, -50.0]);
    expect(isGalleryVisibleFromCamera(lookBack, {})).toBe(false);

    // Far to the side near the north end of Bridge: rays through bridge->keyroom (z=-65) miss keyroom->gallery (z=-70)
    const sideBridge: CullVec3 = [2.4, -1.85, -62.0];
    const lookSkew = makeCamera(sideBridge, [0, -2.2, -65.5], 45);
    expect(isGalleryVisibleFromCamera(lookSkew, {})).toBe(false);
  });

  it('prevents Gallery meshes from rendering into foreign shadow maps and restores castShadow when culling is disabled', () => {
    const galleryGroup = new THREE.Group();
    const meshA = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    meshA.castShadow = true;
    const meshB = new THREE.Mesh(meshA.geometry, meshA.material);
    meshB.castShadow = false;
    galleryGroup.add(meshA, meshB);

    const groups = { gallery: galleryGroup };
    const insideGallery: CullVec3 = [0, -1.85, -80.0];
    applyRoomVisibility(groups, insideGallery, true);
    expect(meshA.castShadow).toBe(false);
    expect(meshB.castShadow).toBe(false);

    // Late-mounted mesh with castShadow=true is also excluded on the next apply
    const late = new THREE.Mesh(meshA.geometry, meshA.material);
    late.castShadow = true;
    galleryGroup.add(late);
    expect(setSubtreeForeignShadowExcluded(galleryGroup, true)).toBe(1);
    expect(late.castShadow).toBe(false);

    // Disabling culling restores original castShadow flags
    applyRoomVisibility(groups, insideGallery, false);
    expect(meshA.castShadow).toBe(true);
    expect(late.castShadow).toBe(true);
    expect(meshB.castShadow).toBe(false);

    meshA.geometry.dispose();
    (meshA.material as THREE.Material).dispose();
  });
});

describe('headset Burial-escape far-room cull and light blocker (Rulings 538ge / 538gl)', () => {
  function makeStereoEye(
    pos: CullVec3,
    target: CullVec3,
    fovDeg: number,
    aspect = 640 / 720,
    offCenterX = 0,
    offCenterY = 0,
  ): THREE.PerspectiveCamera {
    const cam = new THREE.PerspectiveCamera(fovDeg, aspect, 0.05, 500);
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.lookAt(target[0], target[1], target[2]);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();
    if (offCenterX !== 0 || offCenterY !== 0) {
      cam.projectionMatrix.elements[8] = offCenterX;
      cam.projectionMatrix.elements[9] = offCenterY;
    }
    return cam;
  }

  it('parses ?farRoomCull=0|false|off off-switch, default ON', () => {
    expect(parseFarRoomCullSwitch('')).toBe(true);
    expect(parseFarRoomCullSwitch('?mode=live')).toBe(true);
    expect(parseFarRoomCullSwitch('?farRoomCull=1')).toBe(true);
    expect(parseFarRoomCullSwitch('?farRoomCull=true')).toBe(true);
    expect(parseFarRoomCullSwitch('?farRoomCull=0')).toBe(false);
    expect(parseFarRoomCullSwitch('?farRoomCull=false')).toBe(false);
    expect(parseFarRoomCullSwitch('?farRoomCull=FALSE')).toBe(false);
    expect(parseFarRoomCullSwitch('?farRoomCull=off')).toBe(false);
  });

  it('hides keyroom/bridge/pillars/ramp when coverage <= 0.05% in BOTH eyes and never hides gallery or burial', () => {
    resetHeadsetFarRoomCullState();
    const pos: CullVec3 = [-1.2548, -1.9, -110.9614];
    const left = makeStereoEye([pos[0] - 0.032, pos[1], pos[2]], [pos[0] - 0.032, pos[1], -70.2], 96, 640 / 720, 0.08, 0);
    const right = makeStereoEye([pos[0] + 0.032, pos[1], pos[2]], [pos[0] + 0.032, pos[1], -70.2], 96, 640 / 720, -0.08, 0);

    for (const room of HEADSET_FAR_ROOM_CULL_ROOMS) {
      expect(computeEyeDoorwayChainCoveragePct(room as 'keyroom', left)).toBeLessThanOrEqual(HEADSET_FAR_ROOM_HIDE_PCT);
      expect(computeEyeDoorwayChainCoveragePct(room as 'keyroom', right)).toBeLessThanOrEqual(HEADSET_FAR_ROOM_HIDE_PCT);
    }
    const vis = computeRoomVisibility(pos, { headsetBurialEscapeEyes: [left, right] });
    expect(vis.visible).toEqual(['gallery', 'burial']);
    expect(vis.headsetFarRoomsHidden).toEqual(['keyroom', 'bridge', 'pillars', 'ramp']);
    expect(vis.headsetKeyroomBlockerVisible).toBe(true);
  });

  it('respects the 0.05% to 0.08% hysteresis band and the both-eyes rule', () => {
    resetHeadsetFarRoomCullState();
    const pos: CullVec3 = [0, -1.9, -105.5];
    // Find a narrow FOV whose keyroom coverage sits cleanly inside (0.05%, 0.08%)
    // At z = -105.5 looking straight at z = -70.2 (~35.3 m away), doorway 7->6 is ~1.0x2.0m
    // With fov = 110 deg -> coverage ~0.04% (<= 0.05%); fov = 72 deg -> coverage ~0.065% (in band); fov = 45 deg -> >= 0.08%
    const findFovForRange = (lo: number, hi: number): number => {
      for (let fov = 20; fov <= 140; fov += 0.5) {
        const c = makeStereoEye(pos, [0, -2.5, -70.2], fov, 640 / 720);
        const cov = computeEyeDoorwayChainCoveragePct('keyroom', c);
        if (cov > lo && cov < hi) return fov;
      }
      throw new Error(`No fov found in (${lo}, ${hi})`);
    };
    const fovLow = findFovForRange(0.01, HEADSET_FAR_ROOM_HIDE_PCT - 0.005);
    const fovBand = findFovForRange(HEADSET_FAR_ROOM_HIDE_PCT + 0.005, HEADSET_FAR_ROOM_SHOW_PCT - 0.005);
    const fovHigh = findFovForRange(HEADSET_FAR_ROOM_SHOW_PCT + 0.01, 0.5);

    const eyeLow = makeStereoEye(pos, [0, -2.5, -70.2], fovLow);
    const eyeBand = makeStereoEye(pos, [0, -2.5, -70.2], fovBand);
    const eyeHigh = makeStereoEye(pos, [0, -2.5, -70.2], fovHigh);

    // 1. Both-eyes rule: one eye <= 0.05% and the other in (0.05%, 0.08%) must NOT hide initially
    const v1 = computeRoomVisibility(pos, { headsetBurialEscapeEyes: [eyeLow, eyeBand] });
    expect(v1.visible).toContain('keyroom');
    expect(v1.headsetKeyroomBlockerVisible).toBeFalsy();

    // 2. Both eyes <= 0.05% -> hides keyroom and shows blocker
    const v2 = computeRoomVisibility(pos, { headsetBurialEscapeEyes: [eyeLow, eyeLow] });
    expect(v2.visible).not.toContain('keyroom');
    expect(v2.headsetKeyroomBlockerVisible).toBe(true);

    // 3. Inside (0.05%, 0.08%) band -> stays hidden (hysteresis prevents flicker)
    const v3 = computeRoomVisibility(pos, { headsetBurialEscapeEyes: [eyeBand, eyeBand] });
    expect(v3.visible).not.toContain('keyroom');
    expect(v3.headsetKeyroomBlockerVisible).toBe(true);

    // 4. Either eye >= 0.08% -> unhides immediately and hides blocker
    const v4 = computeRoomVisibility(pos, { headsetBurialEscapeEyes: [eyeLow, eyeHigh] });
    expect(v4.visible).toContain('keyroom');
    expect(v4.headsetKeyroomBlockerVisible).toBeFalsy();
  });

  it('uses each eye projection matrix off-centre terms (not hard-coded symmetric FOV)', () => {
    const pos: CullVec3 = [0, -1.9, -108.0];
    const centered = makeStereoEye(pos, [0, -2.5, -70.2], 60, 640 / 720, 0, 0);
    const shiftedOut = makeStereoEye(pos, [0, -2.5, -70.2], 60, 640 / 720, 2.5, 0);
    expect(computeEyeDoorwayChainCoveragePct('keyroom', centered)).toBeGreaterThan(0);
    expect(computeEyeDoorwayChainCoveragePct('keyroom', shiftedOut)).toBe(0);
  });

  it('unhides all rooms and hides the blocker on the first frame outside Burial, and never activates on desktop', () => {
    resetHeadsetFarRoomCullState();
    const inBurial: CullVec3 = [-1.2548, -1.9, -110.9614];
    const inGallery: CullVec3 = [0, -1.9, -103.65];
    const left = makeStereoEye(inBurial, [-1.2548, -1.9, -70.2], 96);
    const right = makeStereoEye(inBurial, [-1.2548, -1.9, -70.2], 96);

    const blocker = { visible: false };
    const groups: Partial<Record<CullRoomId, THREE.Group>> = {};
    for (const id of CULL_ROOM_IDS) groups[id] = new THREE.Group();

    // Desktop (no headsetBurialEscapeEyes): untouched, blocker stays hidden
    const vDesk = applyRoomVisibility(groups, inBurial, true, {}, left, blocker);
    expect(vDesk.visible).toContain('keyroom');
    expect(blocker.visible).toBe(false);

    // Headset inside Burial: hides far rooms and shows blocker
    const vCut = applyRoomVisibility(groups, inBurial, true, { headsetBurialEscapeEyes: [left, right] }, left, blocker);
    expect(vCut.visible).toEqual(['gallery', 'burial']);
    expect(blocker.visible).toBe(true);

    // First frame outside Burial (Gallery): immediately restores all rooms and hides blocker
    const leftOut = makeStereoEye(inGallery, [0, -1.9, -70.2], 96);
    const rightOut = makeStereoEye(inGallery, [0, -1.9, -70.2], 96);
    const vOut = applyRoomVisibility(
      groups,
      inGallery,
      true,
      { headsetBurialEscapeEyes: [leftOut, rightOut] },
      leftOut,
      blocker,
    );
    expect(vOut.visible).toContain('keyroom');
    expect(vOut.visible).toContain('ramp');
    expect(blocker.visible).toBe(false);
  });

  it('BlockoutScene mounts the unlit 0x0a0908 light blocker at z = -70.2, hidden on desktop and shown only when keyroom is cut', () => {
    resetHeadsetFarRoomCullState();
    const scene = new BlockoutScene(1);
    const blocker = scene.farDoorwayBlocker;
    expect(blocker.name).toBe('burial_far_doorway_blocker');
    expect(blocker.position.z).toBe(HEADSET_FAR_ROOM_BLOCKER_Z);
    expect(blocker.material.color.getHex()).toBe(HEADSET_FAR_ROOM_BLOCKER_HEX);
    expect(blocker.userData.partId).toBe('burial.far-doorway-blocker');
    expect(blocker.visible).toBe(false);

    const inBurial: CullVec3 = [-1.2548, -1.9, -110.9614];
    const left = makeStereoEye(inBurial, [-1.2548, -1.9, -70.2], 96);
    const right = makeStereoEye(inBurial, [-1.2548, -1.9, -70.2], 96);

    // Desktop call -> blocker stays hidden
    scene.applyRoomCulling(inBurial, true, {}, left);
    expect(blocker.visible).toBe(false);

    // Headset cut call -> blocker shown
    scene.applyRoomCulling(inBurial, true, { headsetBurialEscapeEyes: [left, right] }, left);
    expect(blocker.visible).toBe(true);

    // Disabled culling (?farRoomCull=0 or cull=off) -> blocker hidden
    scene.applyRoomCulling(inBurial, false, { headsetBurialEscapeEyes: [left, right] }, left);
    expect(blocker.visible).toBe(false);

    scene.dispose();
  });
});

