import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { MadeMoteCard } from '../ramp/dustMoteCard';
import {
  WALKER_STEP_DUST_LIFETIME_S,
  WALKER_STEP_DUST_PART_ID,
  WALKER_STEP_DUST_POOL,
  WALKER_STEP_DUST_PUFFS_PER_STEP,
  WALKER_STEP_DUST_STEP_LENGTH_M,
  buildWalkerStepDust,
  createWalkerStepDustTracker,
} from './stepDust';

const ROOT = resolve(__dirname, '../../..');

function makeMockCard(): MadeMoteCard {
  const geometry = new THREE.PlaneGeometry(0.055, 0.055);
  const map = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  map.needsUpdate = true;
  return { geometry, map };
}

describe('Ruling 538ql — Hall of Pillars walker stepping dust (pillars.walker-step-dust)', () => {
  it('stays hidden with 0 active puffs while standing still or outside the Hall of Pillars', () => {
    const dust = buildWalkerStepDust(makeMockCard(), 1);
    try {
      expect(dust.mesh.visible).toBe(false);
      expect(dust.mesh.count).toBe(0);
      expect(dust.mesh.userData.partId).toBe(WALKER_STEP_DUST_PART_ID);
      expect(dust.mesh.userData.unit).toBe('pillars');
      expect(dust.mesh.userData.standin).toBe(false);
      expect(dust.mesh.userData.isStandIn).toBe(false);

      // Standing still inside Hall of Pillars
      dust.setWalkerPosition(0, -2.95, -24.0);
      dust.update(1.0);
      dust.setWalkerPosition(0, -2.95, -24.0);
      dust.update(1.5);
      expect(dust.activeCount()).toBe(0);
      expect(dust.mesh.visible).toBe(false);

      // Walking outside Hall of Pillars (e.g. Ramp z = -10 or Bridge z = -60)
      dust.setWalkerPosition(0, -1.0, -10.0);
      dust.update(2.0);
      dust.setWalkerPosition(0, -1.0, -11.0);
      dust.update(2.1);
      expect(dust.activeCount()).toBe(0);
      expect(dust.mesh.visible).toBe(false);
    } finally {
      for (const d of dust.disposables) d.dispose();
    }
  });

  it('spawns 4 to 6 rising puffs on walk.stepLengthM stride inside the Hall and fades them over 0.7 s', () => {
    const dust = buildWalkerStepDust(makeMockCard(), 42);
    try {
      expect(WALKER_STEP_DUST_PUFFS_PER_STEP).toBeGreaterThanOrEqual(4);
      expect(WALKER_STEP_DUST_PUFFS_PER_STEP).toBeLessThanOrEqual(6);
      expect(WALKER_STEP_DUST_POOL).toBe(24);

      // First position seeds the tracker without spawning
      dust.setWalkerPosition(0, -2.95, -22.0);
      dust.update(10.0);
      expect(dust.activeCount()).toBe(0);

      // Walk forward by one full stride (>= 0.72 m)
      dust.setWalkerPosition(0, -2.95, -22.0 - WALKER_STEP_DUST_STEP_LENGTH_M - 0.05);
      dust.update(10.05);
      expect(dust.activeCount()).toBe(WALKER_STEP_DUST_PUFFS_PER_STEP);
      expect(dust.mesh.visible).toBe(true);
      expect(dust.mesh.count).toBe(WALKER_STEP_DUST_PUFFS_PER_STEP);

      const m0 = new THREE.Matrix4();
      const p0 = new THREE.Vector3();
      dust.mesh.getMatrixAt(0, m0);
      p0.setFromMatrixPosition(m0);

      // Advance 0.25 s: puff lifts above floor
      dust.update(10.30);
      const m1 = new THREE.Matrix4();
      const p1 = new THREE.Vector3();
      dust.mesh.getMatrixAt(0, m1);
      p1.setFromMatrixPosition(m1);
      expect(p1.y).toBeGreaterThan(p0.y);

      // Past lifetime (0.7 s): all puffs expire and mesh hides
      dust.update(10.05 + WALKER_STEP_DUST_LIFETIME_S + 0.05);
      expect(dust.activeCount()).toBe(0);
      expect(dust.mesh.visible).toBe(false);
      expect(dust.mesh.count).toBe(0);
    } finally {
      for (const d of dust.disposables) d.dispose();
    }
  });

  it('ignores teleports and set-backs (> 3 m jump in a single update)', () => {
    const dust = buildWalkerStepDust(makeMockCard(), 7);
    try {
      dust.setWalkerPosition(0, -2.95, -22.0);
      dust.update(1.0);
      // Teleport 15 m across the hall
      dust.setWalkerPosition(0, -2.95, -37.0);
      dust.update(1.05);
      expect(dust.activeCount()).toBe(0);
      expect(dust.mesh.visible).toBe(false);
    } finally {
      for (const d of dust.disposables) d.dispose();
    }
  });

  it('is deterministic for the same seed and walk inputs, and draws nothing before the made card loads', () => {
    const a = buildWalkerStepDust(makeMockCard(), 123);
    const b = buildWalkerStepDust(makeMockCard(), 123);
    try {
      for (const d of [a, b]) {
        d.setWalkerPosition(0, -2.95, -25.0);
        d.update(5.0);
        d.setWalkerPosition(0, -2.95, -25.8);
        d.update(5.1);
        d.update(5.3);
      }
      expect(Array.from(a.mesh.instanceMatrix.array)).toEqual(Array.from(b.mesh.instanceMatrix.array));
    } finally {
      for (const d of [...a.disposables, ...b.disposables]) d.dispose();
    }

    // Tracker without a loaded made card spawns nothing and has no code-made mesh
    const tracker = createWalkerStepDustTracker(123);
    tracker.setWalkerPosition(0, -2.95, -25.0);
    tracker.update(1.0);
    tracker.setWalkerPosition(0, -2.95, -25.8);
    tracker.update(1.1);
    expect(tracker.getMesh()).toBeNull();
  });

  it('registers part row pillars.walker-step-dust in parts/PARTS.json pointing to the shared made dust files', () => {
    const parts = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8'));
    const row = parts.units.pillars.parts.find((p: { id: string }) => p.id === WALKER_STEP_DUST_PART_ID);
    expect(row).toBeDefined();
    expect(row.state).toBe('built');
    expect(row.method).toBe('mesh');
    const paths = row.files.map((f: { path: string }) => f.path);
    expect(paths).toContain('public/assets/shared/door_hold/door_hold_dust_card.glb');
    expect(paths).toContain('public/assets/shared/door_hold/door_hold_dust.png');
  });
});
