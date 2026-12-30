import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildPillarsUnit } from './index';
import { buildBurialUnit } from '../burial/index';

describe('Order 393 pre-warming targets for Pillars oil-lit and Burial unlocked', () => {
  it('pre-populates Pillars flame instance matrices at trough coordinates while keeping flames hidden when unlit', () => {
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough' });
    try {
      const targets = unit.getOilLitWarmupTargets?.() ?? [];
      const names = targets.map((o: THREE.Object3D) => o.name);
      expect(names).toContain('pillars_flames_core');
      expect(names).toContain('pillars_flames_outer');
      expect(names).toContain('pillars_mirror_beams');

      unit.setTroughsLit(false);
      const core = unit.group.getObjectByName('pillars_flames_core') as THREE.InstancedMesh;
      const outer = unit.group.getObjectByName('pillars_flames_outer') as THREE.InstancedMesh;
      expect(core.visible).toBe(false);
      expect(outer.visible).toBe(false);

      const m = new THREE.Matrix4();
      const p = new THREE.Vector3();
      core.getMatrixAt(0, m);
      p.setFromMatrixPosition(m);
      expect(p.z).toBeLessThan(-25);

      outer.getMatrixAt(0, m);
      p.setFromMatrixPosition(m);
      expect(p.z).toBeLessThan(-25);
    } finally {
      unit.dispose();
    }
  });

  it('exposes Burial sarcophagus lid and hidden-ancestor interior meshes for pre-unlock 4x-MSAA warmup', () => {
    const unit = buildBurialUnit({ seed: 1, tier: 'rough' });
    try {
      unit.setLidSlide(0);
      const targets = unit.getUnlockWarmupTargets?.() ?? [];
      expect(targets.length).toBeGreaterThan(0);

      let hasLidMesh = false;
      unit.sarcophagusLid.traverse((o: THREE.Object3D) => {
        if ((o as THREE.Mesh).isMesh && targets.includes(o)) hasLidMesh = true;
      });
      expect(hasLidMesh).toBe(true);

      let hasMaskMesh = false;
      unit.maskGroup.traverse((o: THREE.Object3D) => {
        if ((o as THREE.Mesh).isMesh && targets.includes(o)) hasMaskMesh = true;
      });
      expect(hasMaskMesh).toBe(true);
    } finally {
      unit.dispose();
    }
  });
});
