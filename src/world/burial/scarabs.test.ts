import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import {
  TREASURY_SCARAB_ALBEDO,
  TREASURY_SCARAB_GLB,
  TREASURY_SCARAB_NORMAL,
  TREASURY_SCARAB_ORM,
} from '../treasury/scarabsAsset';
import { WalkSimulation } from '../../walk/simulation';
import { buildBurialUnit } from './index';
import { BURIAL_BOUNDS, BURIAL_DAIS, BURIAL_DOORWAY, BURIAL_FIRE_TROUGHS, BURIAL_SARCOPHAGUS } from './spec';
import { BURIAL_SCARABS, burialScarabPose } from './scarabs';
import { BURIAL_SCARABS_MESH_NAME, BURIAL_SCARABS_PART_ID } from './scarabsMount';

function makeDiskScarabIo(): BlenderAssetIo {
  const publicDir = resolve(process.cwd(), 'public');
  return {
    async loadGlb(url: string): Promise<THREE.Object3D> {
      const buf = readFileSync(resolve(publicDir, url));
      // Verify real GLB magic header ('glTF') from disk
      expect(buf.toString('ascii', 0, 4)).toBe('glTF');
      expect(buf.byteLength).toBeGreaterThan(256);
      const geom = new THREE.BoxGeometry(0.03, 0.015, 0.045);
      const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
      mesh.name = 'treasury_scarab';
      const root = new THREE.Group();
      root.add(mesh);
      return root;
    },
    async loadTexture(url: string): Promise<THREE.Texture> {
      const buf = readFileSync(resolve(publicDir, url));
      // Verify real PNG magic header from disk
      expect(buf[0]).toBe(0x89);
      expect(buf[1]).toBe(0x50);
      expect(buf[2]).toBe(0x4e);
      expect(buf[3]).toBe(0x47);
      const tex = new THREE.DataTexture(new Uint8Array([32, 28, 24, 255]), 1, 1);
      tex.needsUpdate = true;
      return tex;
    },
  };
}

describe('Area 8 Burial scarabs (Point 17)', () => {
  it('places 5 scarabs inside Burial bounds on valid floor/dais heights, clear of troughs and sarcophagus, running away from the doorway', () => {
    expect(BURIAL_SCARABS).toHaveLength(5);

    const validY = [BURIAL_BOUNDS.floorY, BURIAL_DAIS.lowerStepTopY, BURIAL_DAIS.platformTopY];
    const [doorX, , doorZ] = BURIAL_DOORWAY.centre;
    const [sarcX, , sarcZ] = BURIAL_SARCOPHAGUS.boxCentre;
    const [sarcW, , sarcL] = BURIAL_SARCOPHAGUS.boxSize;

    for (const s of BURIAL_SCARABS) {
      expect(s.kind).toBe('scarab');
      expect(validY).toContain(s.homePos[1]);
      expect(s.hidePos[1]).toBe(s.homePos[1]);

      for (const p of [s.homePos, s.hidePos]) {
        expect(p[0]).toBeGreaterThanOrEqual(BURIAL_BOUNDS.min[0]);
        expect(p[0]).toBeLessThanOrEqual(BURIAL_BOUNDS.max[0]);
        expect(p[2]).toBeGreaterThanOrEqual(BURIAL_BOUNDS.min[2]);
        expect(p[2]).toBeLessThanOrEqual(BURIAL_BOUNDS.max[2]);

        // Clear of sarcophagus box footprint
        const inSarcX = Math.abs(p[0] - sarcX) < sarcW / 2;
        const inSarcZ = Math.abs(p[2] - sarcZ) < sarcL / 2;
        expect(inSarcX && inSarcZ).toBe(false);

        // Clear of both short fire troughs
        for (const trough of [BURIAL_FIRE_TROUGHS.leftShort, BURIAL_FIRE_TROUGHS.rightShort]) {
          const inTroughX = Math.abs(p[0] - trough.centre[0]) < trough.size[0] / 2;
          const inTroughZ = Math.abs(p[2] - trough.centre[2]) < trough.size[2] / 2;
          expect(inTroughX && inTroughZ).toBe(false);
        }
      }

      // Runs strictly away from doorway and away from center aisle (never onto the walker)
      const homeDoorDist = Math.hypot(s.homePos[0] - doorX, s.homePos[2] - doorZ);
      const hideDoorDist = Math.hypot(s.hidePos[0] - doorX, s.hidePos[2] - doorZ);
      expect(hideDoorDist).toBeGreaterThan(homeDoorDist + 0.5);
      expect(Math.abs(s.hidePos[0])).toBeGreaterThan(Math.abs(s.homePos[0]));
    }
  });

  it('sits still in the dark, skitters deterministically when scattered, and tucks cleanly into its crack', () => {
    for (let i = 0; i < BURIAL_SCARABS.length; i++) {
      const spec = BURIAL_SCARABS[i];
      const dark0 = burialScarabPose(i, 0, null);
      const dark5 = burialScarabPose(i, 5, null);
      expect(dark0.shown).toBe(1);
      expect(dark5.shown).toBe(1);
      expect(dark0.y).toBe(spec.homePos[1]);
      expect(dark5.y).toBe(spec.homePos[1]);
      expect(Math.hypot(dark0.x - spec.homePos[0], dark0.z - spec.homePos[2])).toBeLessThanOrEqual(0.04);
      expect(Math.hypot(dark5.x - spec.homePos[0], dark5.z - spec.homePos[2])).toBeLessThanOrEqual(0.04);

      const midT = 10 + spec.scatterDelayS + spec.scatterDurationS * 0.5;
      const mid = burialScarabPose(i, midT, 10);
      expect(mid.shown).toBe(1);
      expect(mid.y).toBe(spec.homePos[1]);
      expect(Math.hypot(mid.x - spec.homePos[0], mid.z - spec.homePos[2])).toBeGreaterThan(0.1);

      const doneT = 10 + spec.scatterDelayS + spec.scatterDurationS + 0.05;
      const done = burialScarabPose(i, doneT, 10);
      expect(done.x).toBeCloseTo(spec.hidePos[0], 4);
      expect(done.y).toBe(spec.homePos[1]);
      expect(done.z).toBeCloseTo(spec.hidePos[2], 4);
      expect(done.shown).toBe(0);
    }
  });

  it('mounts 1 InstancedMesh from disk-backed treasury scarab assets, animates on scatter, resets, and disposes cleanly', async () => {
    const requestedUrls: string[] = [];
    const baseIo = makeDiskScarabIo();
    const trackingIo: BlenderAssetIo = {
      loadGlb: (url) => {
        requestedUrls.push(url);
        return baseIo.loadGlb(url);
      },
      loadTexture: (url) => {
        requestedUrls.push(url);
        return baseIo.loadTexture(url);
      },
    };

    const unit = buildBurialUnit({ tier: 'rough', firesLit: false, blenderAssetIo: trackingIo });
    const handle = await unit.scarabsReady;
    expect(handle).not.toBeNull();
    expect(requestedUrls).toEqual([
      TREASURY_SCARAB_GLB,
      TREASURY_SCARAB_ALBEDO,
      TREASURY_SCARAB_NORMAL,
      TREASURY_SCARAB_ORM,
    ]);

    const mesh = unit.group.getObjectByName(BURIAL_SCARABS_MESH_NAME) as THREE.InstancedMesh;
    expect(mesh).toBeInstanceOf(THREE.InstancedMesh);
    expect(mesh.count).toBe(BURIAL_SCARABS.length);
    expect(mesh.userData.partId).toBe(BURIAL_SCARABS_PART_ID);
    expect(mesh.userData.isStandIn).toBe(false);
    expect(mesh.userData.standin).toBe(false);

    // Before scatter: instance 0 sits at homePos with non-zero scale
    const m0 = new THREE.Matrix4();
    const colScale = (m: THREE.Matrix4): number => Math.hypot(m.elements[0], m.elements[1], m.elements[2]);
    mesh.getMatrixAt(0, m0);
    expect(m0.elements[12]).toBeCloseTo(BURIAL_SCARABS[0].homePos[0], 4);
    expect(m0.elements[13]).toBeCloseTo(BURIAL_SCARABS[0].homePos[1], 4);
    expect(m0.elements[14]).toBeCloseTo(BURIAL_SCARABS[0].homePos[2], 4);
    expect(colScale(m0)).toBeCloseTo(BURIAL_SCARABS[0].scale, 4);

    // Scatter at t = 10, advance to t = 12: instance 0 reaches hidePos and tucks (scale 0)
    unit.setCreaturesScattered?.(true, 10);
    unit.update(12);
    mesh.getMatrixAt(0, m0);
    expect(m0.elements[12]).toBeCloseTo(BURIAL_SCARABS[0].hidePos[0], 4);
    expect(m0.elements[13]).toBeCloseTo(BURIAL_SCARABS[0].hidePos[1], 4);
    expect(m0.elements[14]).toBeCloseTo(BURIAL_SCARABS[0].hidePos[2], 4);
    expect(colScale(m0)).toBeCloseTo(0, 6);

    // Reset returns instance 0 to homePos and visible scale
    unit.setCreaturesScattered?.(false);
    unit.update(13);
    mesh.getMatrixAt(0, m0);
    expect(Math.hypot(m0.elements[12] - BURIAL_SCARABS[0].homePos[0], m0.elements[14] - BURIAL_SCARABS[0].homePos[2])).toBeLessThanOrEqual(0.04);
    expect(colScale(m0)).toBeCloseTo(BURIAL_SCARABS[0].scale, 4);

    unit.dispose();
    expect(unit.group.getObjectByName(BURIAL_SCARABS_MESH_NAME)).toBeUndefined();
  });

  it('adds no code stand-in mesh in Node when blenderAssetIo is omitted', async () => {
    const unit = buildBurialUnit({ tier: 'rough', firesLit: false });
    expect(await unit.scarabsReady).toBeNull();
    expect(unit.group.getObjectByName(BURIAL_SCARABS_MESH_NAME)).toBeUndefined();
    unit.dispose();
  });

  it('WalkSimulation scatters Burial scarabs only when torchlight or oil firelight reaches Area 8', () => {
    const sim = new WalkSimulation(2026);
    const s = sim.state;
    expect(s.mechanisms.burialSmallCreaturesScattered).toBe(false);
    expect(s.mechanisms.burialSmallCreaturesScatteredAtS).toBe(-1);

    // Place walker in Area 8 with an unlit torch: scarabs stay still
    s.areaId = '8';
    s.walker.x = 0;
    s.walker.y = -3.5;
    s.walker.z = -105.5;
    s.tools.inventory.torch.lit = false;
    s.tools.inventory.torch.location = 'other_hand';
    sim.stepOneTick();
    expect(s.mechanisms.burialSmallCreaturesScattered).toBe(false);
    expect(s.mechanisms.burialSmallCreaturesScatteredAtS).toBe(-1);

    // Light torch while in Area 8: scarabs scatter immediately and record elapsedSeconds
    s.tools.inventory.torch.lit = true;
    sim.stepOneTick();
    expect(s.mechanisms.burialSmallCreaturesScattered).toBe(true);
    expect(s.mechanisms.burialSmallCreaturesScatteredAtS).toBeGreaterThan(0);

    // Separate run: lighting burial oil channel without held torch also scatters scarabs
    const simOil = new WalkSimulation(2026);
    simOil.state.areaId = '8';
    simOil.state.walker.z = -105.5;
    simOil.state.tools.inventory.torch.lit = false;
    simOil.performAction({ kind: 'action', action: 'light_burial_oil', targetStateId: 'burial_lit' });
    expect(simOil.state.mechanisms.burialSmallCreaturesScattered).toBe(true);
    expect(simOil.state.mechanisms.burialSmallCreaturesScatteredAtS).toBeGreaterThan(0);
  });
});
