// Tests for src/scenes/blockout.ts, colliders.ts, and mechanisms.ts:
// Verifies every area (1..9 including 4a) and all 12 units (10 world units + scorpion + hands)
// are wired as staging in code (stand-ins), deterministic across seeds, synchronized with mechanisms and time stepping,
// and preserve exact floor heights and horizontal collision geometry.

import { describe, it, expect } from 'vitest';
import { AdditiveBlending, BackSide, Box3, BufferGeometry, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, PerspectiveCamera, Points, PointsMaterial, Scene, Sprite, Vector3, type Material, type Object3D } from 'three';
import config from '../../config/showcase.json';
import { WalkSimulation, buildFullRouteScript } from '../walk/simulation';
import { PILLARS_OPENINGS } from '../world/pillars/spec';
import { ALL_UNIT_IDS, BlockoutScene } from './blockout';
import { isDrawnAsStandIn, resolveObjectPartId } from '../parts/register';
import { LAYOUT_AREAS, floorHeightAt, resolveHorizontalCollision } from './colliders';
import { createInitialMechanismState, stepMechanisms } from './mechanisms';
import { KEYROOM_SPIKED_CEILING } from '../world/keyroom';
import { BURIAL_SARCOPHAGUS } from '../world/burial';

describe('src/scenes/blockout.ts', () => {
  it('wires all 10 world units plus scorpion and hands with all code staging flagged as stand-ins and supports the standins diagnostic', () => {
    const blockout = new BlockoutScene(1);
    expect([...blockout.areas.keys()]).toEqual(['1', '2', '3', '4', '4a', '5', '6', '7', '8', '9']);

    let totalLayoutSolids = 0;
    for (const area of LAYOUT_AREAS) {
      const built = blockout.areas.get(area.id)!;
      expect(built).toBeDefined();
      expect(built.unit).toBe(area.unit);
      expect(built.meshes.length).toBeGreaterThan(0);
      totalLayoutSolids += area.solids.length;

      for (const mesh of built.meshes) {
        const expectedStandIn = isDrawnAsStandIn(mesh, resolveObjectPartId(mesh));
        expect(mesh.userData.standin).toBe(expectedStandIn);
        expect(mesh.userData.isStandIn).toBe(expectedStandIn);
      }
    }

    // All 12 units (10 world units + scorpion + hands) derive stand-in flags from parts/PARTS.json
    const summary = blockout.getPhase4Summary();
    expect(summary.seed).toBe(1);
    expect(summary.allUnitsZeroStandIns).toBe(false);
    expect(summary.totalStandInMeshes).toBeGreaterThan(0);
    for (const unit of ALL_UNIT_IDS) {
      expect(summary.units[unit].standInMeshes + summary.units[unit].builtMeshes).toBeGreaterThan(0);
    }
    expect(blockout.messagesGroup.userData.partId).toBe('hands.pickup-messages');
    expect(blockout.messagesGroup.userData.isStandIn).toBe(true);
    expect(blockout.messagesGroup.userData.standin).toBe(true);

    // standins diagnostic swaps staging mesh materials and restores them cleanly
    const sampleMesh = blockout.areas.get('7')!.meshes[0];
    const origMat = sampleMesh.material;
    expect(blockout.isStandInsDiagnosticActive()).toBe(false);
    blockout.setStandInsDiagnostic(true);
    expect(blockout.isStandInsDiagnosticActive()).toBe(true);
    expect(sampleMesh.material).not.toBe(origMat);
    blockout.setStandInsDiagnostic(false);
    expect(blockout.isStandInsDiagnosticActive()).toBe(false);
    expect(sampleMesh.material).toBe(origMat);

    // Public API compatibility checks
    expect(blockout.campUnit).toBeDefined();
    expect(blockout.frontUnit).toBeDefined();
    expect(blockout.rampUnit).toBeDefined();
    expect(blockout.pillarsUnit).toBeDefined();
    expect(blockout.treasuryUnit).toBeDefined();
    expect(blockout.bridgeUnit).toBeDefined();
    expect(blockout.keyroomUnit).toBeDefined();
    expect(blockout.galleryUnit).toBeDefined();
    expect(blockout.burialUnit).toBeDefined();
    expect(blockout.escapeUnit).toBeDefined();
    expect(blockout.scorpionRig).toBeDefined();
    expect(blockout.handsRig).toBe(blockout.handsPair);
    expect(blockout.carriedLight).toBe(blockout.torchAsset.light);

    expect(blockout.stats.triangles).toBeGreaterThan(0);
    expect(blockout.stats.meshes).toBeGreaterThan(0);
    expect(blockout.stats.textureMb).toBeGreaterThan(0);
    expect(blockout.colliders.length).toBe(totalLayoutSolids);

    blockout.dispose();
  });

  it('keeps both drawn key-room doors on their moving solids, lowering and reopening', () => {
    const scene = new BlockoutScene(1);
    try {
      const state = createInitialMechanismState(1);
      const pairs = [
        ['keyroom_door_entry', /^Entry door slab/i],
        ['keyroom_door_exit', /^Far door slab/i],
      ] as const;
      for (const progress of [0, 0.2, 0.35, 0.36, 0.675, 1, 0.8, 0.4, 0.1, 0]) {
        state.keyRoomDoorDropProgress = progress;
        scene.syncFromMechanisms(state);
        for (const [meshName, solidName] of pairs) {
          const mesh = scene.keyroomUnit.group.getObjectByName(meshName)!;
          const solid = scene.colliders.find(c => c.areaId === '6' && solidName.test(c.name))!;
          expect(mesh.visible).toBe(true);
          expect(mesh.position.y).toBeCloseTo(solid.centre[1], 6);
        }
      }
    } finally { scene.dispose(); }
  });

  it('clears the drawn pillar door and the collision world on both recorded crossings, but blocks a shut door', () => {
    const sim = new WalkSimulation(config.seed, config.clock.tickHz);
    const scene = new BlockoutScene(config.seed);
    try {
      const zDoor = PILLARS_OPENINGS.farDoor.centre[2];
      const radius = config.walk.bodyWidthM / 2, height = config.walk.eyeHeightM;
      const leaves = ['left', 'right'].map(side =>
        scene.pillarsUnit.group.getObjectByName('pillars_far_door_' + side + '_pivot')!);
      const body = (x: number, y: number, z: number) => new Box3(
        new Vector3(x - radius, y, z - radius), new Vector3(x + radius, y + height, z + radius));
      const blockedByLeaf = (box: Box3) => leaves.some(leaf => new Box3().setFromObject(leaf).intersectsBox(box));
      const collide = (x: number, y: number, z: number) =>
        resolveHorizontalCollision(x, y, z, radius, height, scene.colliders).collidedWith;

      const floor = floorHeightAt(0, zDoor);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(blockedByLeaf(body(0, floor, zDoor))).toBe(true);
      expect(collide(0, floor, zDoor).some(name => /^Far door leaf/i.test(name))).toBe(true);

      // The scripted route records position per tick, not rendered frames. Check it
      // against the scene itself; the simulation reaching its end would not suffice.
      const crossings: string[] = [];
      let prevZ = sim.state.walker.z;
      sim.onTick = state => {
        const { x, y, z } = state.walker;
        if (Math.abs(z - zDoor) <= 0.6) {
          scene.syncFromMechanisms(state.mechanisms);
          expect(blockedByLeaf(body(x, y, z))).toBe(false);
          expect(collide(x, y, z)).toEqual([]);
          if (prevZ > zDoor && z <= zDoor) crossings.push('in');
          if (prevZ < zDoor && z >= zDoor) crossings.push('out');
        }
        prevZ = z;
      };
      expect(sim.runScript(buildFullRouteScript({ includeTreasury: true, escapeRun: true })).finished).toBe(true);
      expect(crossings).toEqual(['in', 'out']);
    } finally { scene.dispose(); }
  });

  it('builds deterministically for the same seed', () => {
    const a = new BlockoutScene(42);
    const b = new BlockoutScene(42);
    expect(a.stats).toEqual(b.stats);
    expect(a.getPhase4Summary()).toEqual(b.getPhase4Summary());
    a.dispose();
    b.dispose();
  });

  it('computes accurate floor heights along the route including sand drift, sloped ramp, and burial platform', () => {
    expect(floorHeightAt(24, 53)).toBeCloseTo(-1.2, 4);
    expect(floorHeightAt(0, 0)).toBeCloseTo(0.0, 4);
    expect(floorHeightAt(0, -14)).toBeCloseTo(-1.75, 4);
    expect(floorHeightAt(0, -28)).toBeCloseTo(-3.5, 4);
    expect(floorHeightAt(0, -85)).toBeCloseTo(-3.5, 4);
    expect(floorHeightAt(0, -110)).toBeCloseTo(-3.0, 4);
  });

  it('resolves horizontal collisions, steps all units, and syncs all dynamic mechanisms cleanly', () => {
    const blockout = new BlockoutScene(1);
    const res = resolveHorizontalCollision(-2.2, -1.75, -14, 0.2, 1.65, blockout.colliders);
    expect(res.collidedWith.length).toBeGreaterThan(0);

    const mech = createInitialMechanismState(1);
    mech.doorSunDiscTurned = true;
    mech.tombDoorOpenProgress = 1;
    mech.sunBeamHitsSeal = true;
    mech.pillarsFarDoorOpenProgress = 1;
    mech.bridgeChainPulled = true;
    mech.bridgeSwingProgress = 1;
    mech.keyRoomCeilingDropM = 0.5;
    mech.keyTaken = true;
    mech.sarcophagusLidOpenProgress = 1;
    mech.maskLifted = true;
    mech.escapeActive = true;
    mech.escapeBridgeSegmentsBroken = 2;
    mech.escapeSandLevelM.burial = 0.825;
    stepMechanisms(mech, 1 / 60, 1.0, [0, -3.5, -59], false, false);

    blockout.step(60, 1 / 60);
    blockout.syncFromMechanisms(mech);

    // Front entry slab lowered by 3.2 m (parented sealSocket moves with it)
    expect(blockout.frontUnit.entrySlab.position.y).toBeCloseTo(
      blockout.refs.tombDoorBaseY - 3.2,
      4,
    );
    expect(blockout.frontUnit.sealSocket.parent).toBe(blockout.frontUnit.entrySlab);

    // Bridge breakable deck deployed and first 2 planks broken during escape
    expect(blockout.bridgeUnit.breakableDeck.getDeployed()).toBeCloseTo(1, 4);
    expect(blockout.bridgeUnit.breakableDeck.getPlankDrop(0)).toBeCloseTo(1, 4);
    expect(blockout.bridgeUnit.breakableDeck.getPlankDrop(1)).toBeCloseTo(1, 4);
    expect(blockout.bridgeUnit.breakableDeck.getPlankDrop(2)).toBeCloseTo(0, 4);

    // Keyroom spiked ceiling lowered by 0.5 m
    expect(blockout.keyroomUnit.spikedCeiling.position.y).toBeCloseTo(
      KEYROOM_SPIKED_CEILING.restUndersideY - 0.5,
      4,
    );

    // Burial sarcophagus lid slid open & gold mask hidden
    expect(blockout.burialUnit.sarcophagusLid.position.x).toBeCloseTo(
      BURIAL_SARCOPHAGUS.lidRestCentre[0] + BURIAL_SARCOPHAGUS.lidMaxSlideX,
      4,
    );
    expect(blockout.burialUnit.maskGroup.visible).toBe(false);

    // Escape overlay active and progressed
    expect(blockout.escapeUnit.isActive()).toBe(true);
    expect(blockout.escapeUnit.getEscapeProgress()).toBeGreaterThan(0.4);

    blockout.dispose();
  });

  it('holds the walker at the shut tomb door and lets him through when the slab is down: the socket ring\'s solid goes with the slab\'s', () => {
    // world/layout.json, area 2: "Door slab with the socket ring" and, on its face, "Socket ring on the door slab"
    // (note: "Travels down with the slab"). Over the layout's solids as the scene holds them: the walker's round body
    // (0.4 m wide) is pushed from the court toward the ramp, 400 ticks at walking speed.
    const blockout = new BlockoutScene(1);
    const slab = blockout.colliders.find((c) => c.areaId === '2' && /^Door slab with the socket ring/i.test(c.name))!;
    const ring = blockout.colliders.find((c) => c.areaId === '2' && /^Socket ring on the door slab/i.test(c.name))!;
    expect(slab).toBeDefined();
    expect(ring).toBeDefined();
    const push = (): { x: number; z: number; touched: Set<string> } => {
      let x = 0;
      let z = 1.3;
      const touched = new Set<string>();
      for (let i = 0; i < 400; i++) {
        z -= 1.3 / 60;
        const r = resolveHorizontalCollision(x, floorHeightAt(x, z), z, 0.2, 1.65, blockout.colliders);
        x = r.x;
        z = r.z;
        for (const name of r.collidedWith) touched.add(name);
      }
      return { x, z, touched };
    };
    const mech = createInitialMechanismState(1);

    // Slab shut: held in front of the door, by the ring on the slab's face (its face at z 0.34, the body's radius 0.2).
    blockout.syncFromMechanisms(mech);
    expect(slab.active).toBe(true);
    expect(ring.active).toBe(true);
    const shut = push();
    expect(shut.z).toBeCloseTo(0.54, 3);
    expect([...shut.touched].some((n) => /socket ring/i.test(n))).toBe(true);

    // Slab on its way down, short of 0.85: both solids still stand, the walker is still held.
    mech.doorSunDiscTurned = true;
    mech.tombDoorOpenProgress = 0.84;
    blockout.syncFromMechanisms(mech);
    expect(slab.active).toBe(true);
    expect(ring.active).toBe(true);
    expect(push().z).toBeCloseTo(0.54, 3);

    // Slab 0.85 of its way down: the slab's solid goes and the ring's with it; the walker walks through and down the ramp.
    mech.tombDoorOpenProgress = 0.85;
    blockout.syncFromMechanisms(mech);
    expect(slab.active).toBe(false);
    expect(ring.active).toBe(false);
    const open = push();
    expect(open.x).toBeCloseTo(0, 6);
    expect(open.z).toBeLessThan(-7);
    expect(open.touched.size).toBe(0);

    // Slab all the way down: the same.
    mech.tombDoorOpenProgress = 1;
    blockout.syncFromMechanisms(mech);
    expect(ring.active).toBe(false);
    expect(push().z).toBeLessThan(-7);

    blockout.dispose();
  });

  it('Ruling 530c: standins diagnostic restores every material reference and Object3D.visible identically, uses material.visible=false for additive overlays, and keeps standinsInView identical before/during/after', () => {
    const blockout = new BlockoutScene(1);
    try {
      const cam = new PerspectiveCamera(55, 16 / 9, 0.1, 200);
      cam.position.set(0, -1.85, -88);
      cam.lookAt(0, -2.3, -95.5);
      cam.updateMatrixWorld(true);

      // Trigger one-time matrix-world init hooks (e.g. holder_treasury_entry duplicate bracket hide)
      // before snapshotting so we strictly verify setStandInsDiagnostic mutates zero .visible flags.
      blockout.root.updateMatrixWorld(true);

      const visBefore = new Map<Object3D, boolean>();
      const matBefore = new Map<Mesh | Sprite | Points, Material | Material[]>();
      const additiveOverlayMeshes: Mesh[] = [];

      blockout.root.traverse((obj) => {
        visBefore.set(obj, obj.visible);
        if (obj instanceof Mesh || obj instanceof Sprite || obj instanceof Points) {
          matBefore.set(obj, obj.material);
        }
        if (obj instanceof Mesh && !Array.isArray(obj.material)) {
          const m = obj.material;
          if (m.transparent === true && m.depthWrite === false && m.blending === AdditiveBlending) {
            additiveOverlayMeshes.push(obj);
          }
        }
      });

      expect(additiveOverlayMeshes.length).toBeGreaterThan(0);

      const inViewBefore = blockout.standinsInView(cam);

      blockout.setStandInsDiagnostic(true);

      // No Object3D.visible may change while diagnostic is enabled.
      blockout.root.traverse((obj) => {
        expect(obj.visible, `${obj.type}:${obj.name} (parent=${obj.parent?.name})`).toBe(visBefore.get(obj));
      });

      // Every additive overlay mesh is swapped onto a non-drawing material (material.visible === false).
      for (const m of additiveOverlayMeshes) {
        expect(Array.isArray(m.material)).toBe(false);
        expect((m.material as Material).visible).toBe(false);
      }

      // standinsInView count, parts, and overlays must be identical during diagnostic.
      const inViewDuring = blockout.standinsInView(cam);
      expect(inViewDuring.totalVisibleMeshes).toBe(inViewBefore.totalVisibleMeshes);
      expect(inViewDuring.parts).toEqual(inViewBefore.parts);
      expect(inViewDuring.overlays).toEqual(inViewBefore.overlays);

      // Separate overlay-only ID pass must leave Object3D.visible untouched and restore cleanly.
      const overlayPass = blockout.applyStandInIdMaterials({ overlaysOnly: true });
      blockout.root.traverse((obj) => {
        expect(obj.visible).toBe(visBefore.get(obj));
      });
      overlayPass.restore();

      blockout.setStandInsDiagnostic(false);

      // Every material reference and Object3D.visible must be restored identically.
      blockout.root.traverse((obj) => {
        expect(obj.visible).toBe(visBefore.get(obj));
        if (obj instanceof Mesh || obj instanceof Sprite || obj instanceof Points) {
          expect(obj.material).toBe(matBefore.get(obj));
        }
      });

      const inViewAfter = blockout.standinsInView(cam);
      expect(inViewAfter.totalVisibleMeshes).toBe(inViewBefore.totalVisibleMeshes);
      expect(inViewAfter.parts).toEqual(inViewBefore.parts);
      expect(inViewAfter.overlays).toEqual(inViewBefore.overlays);
    } finally {
      blockout.dispose();
    }
  });

  it('blacks out scene-parented objects outside blockout.root during applyStandInIdMaterials({ scene }) without re-parenting', () => {
    const blockout = new BlockoutScene(1);
    const scene = new Scene();
    scene.add(blockout.root);

    const skyMat = new MeshBasicMaterial({ color: 0x000022, side: BackSide });
    const skyDome = new Mesh(new BufferGeometry(), skyMat);
    skyDome.name = 'test_escape_sky_dome';
    const starMat = new PointsMaterial({ color: 0x88aaff, transparent: true, depthWrite: false, blending: AdditiveBlending });
    const stars = new Points(new BufferGeometry(), starMat);
    stars.name = 'test_escape_stars';
    const cliffMat = new MeshBasicMaterial({ color: 0x112233 });
    const cliff = new Mesh(new BufferGeometry(), cliffMat);
    cliff.name = 'test_escape_cliff';
    const lineMat = new LineBasicMaterial({ color: 0x000033 });
    const line = new Line(new BufferGeometry(), lineMat);
    line.name = 'test_scene_line';

    scene.add(skyDome, stars, cliff, line);
    try {
      const pass = blockout.applyStandInIdMaterials({ scene });
      // Every non-stand-in object outside root is blacked out (or hidden if additive non-occluding), never re-parented.
      expect(skyDome.parent).toBe(scene);
      expect((skyDome.material as MeshBasicMaterial).color.getHex()).toBe(0x000000);
      expect((skyDome.material as MeshBasicMaterial).side).toBe(BackSide);
      expect((cliff.material as MeshBasicMaterial).color.getHex()).toBe(0x000000);
      expect((stars.material as PointsMaterial).visible).toBe(false);
      expect((line.material as LineBasicMaterial).color.getHex()).toBe(0x000000);

      pass.restore();
      expect(skyDome.material).toBe(skyMat);
      expect(stars.material).toBe(starMat);
      expect(cliff.material).toBe(cliffMat);
      expect(line.material).toBe(lineMat);
      expect(skyDome.parent).toBe(scene);
    } finally {
      skyMat.dispose();
      starMat.dispose();
      cliffMat.dispose();
      lineMat.dispose();
      skyDome.geometry.dispose();
      stars.geometry.dispose();
      cliff.geometry.dispose();
      line.geometry.dispose();
      blockout.dispose();
    }
  });
});
