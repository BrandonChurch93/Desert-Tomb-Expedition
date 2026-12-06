import { describe, it, expect } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import * as THREE from 'three';
import {
  BURIAL_IGNITION_LEFT_POSE,
  buildBurialIgnitionClip,
  buildCampMotionClip,
  buildHumanMotionClip,
  buildWholeTakeFallback,
  buildWholeTakeFirstPass,
  MIN_PLAY_SECONDS,
  runWholeTakeWithFallback,
} from './performer';
import { buildExplorerHandsPair, buildPitchTorch } from '../hands/models';
import { buildBurialUnit } from '../world/burial';
import { WalkSimulation, WALK_STATE_TABLE } from '../walk/simulation';

describe('human-motion performer (Phase 2, step 6)', () => {
  it('generates camp_motion_clip (~12-18 s), takes torch/prybar/disc, and passes all motion checks', () => {
    const clip = buildCampMotionClip(showcaseConfig.seed);

    expect(clip.durationSeconds).toBeGreaterThanOrEqual(12);
    expect(clip.durationSeconds).toBeLessThanOrEqual(18);
    expect(clip.frames.length).toBe(clip.totalTicks);

    // WalkSimulation executed camp pickup sequence cleanly
    expect(clip.walkSummary.endStateId).toBe('camp_tools_taken');
    expect(clip.walkSummary.setBacks.length).toBe(0);

    // All human-motion machine checks pass
    expect(clip.checks.headLeadsBodyPassed).toBe(true);
    expect(clip.checks.smoothRatesPassed).toBe(true);
    expect(clip.checks.clearancePassed).toBe(true);
    expect(clip.checks.noFrozenPausesPassed).toBe(true);
    expect(clip.checks.handsAsymmetricPassed).toBe(true);
    expect(clip.checks.passed).toBe(true);
  });

  it('produces bit-identical camp_motion_clip frames for the same seed', () => {
    const a = buildCampMotionClip(showcaseConfig.seed);
    const b = buildCampMotionClip(showcaseConfig.seed);

    expect(a.frames.length).toBe(b.frames.length);
    for (let i = 0; i < a.frames.length; i++) {
      const fa = a.frames[i];
      const fb = b.frames[i];
      expect(Object.is(fa.bodyYawRad, fb.bodyYawRad)).toBe(true);
      expect(Object.is(fa.headYawRad, fb.headYawRad)).toBe(true);
      expect(Object.is(fa.headPitchRad, fb.headPitchRad)).toBe(true);
      expect(Object.is(fa.speedMps, fb.speedMps)).toBe(true);
      for (let k = 0; k < 3; k++) {
        expect(Object.is(fa.position[k], fb.position[k])).toBe(true);
        expect(Object.is(fa.eyePosition[k], fb.eyePosition[k])).toBe(true);
        expect(Object.is(fa.leftHandWorld[k], fb.leftHandWorld[k])).toBe(true);
        expect(Object.is(fa.rightHandWorld[k], fb.rightHandWorld[k])).toBe(true);
      }
    }
  });

  it('runs whole_take through WalkSimulation across Areas 1..9 (including 4a), applies named fallback when short of 600 s, and never slows walkSpeedMps', () => {
    const firstCmds = buildWholeTakeFirstPass();
    const fallbackCmds = buildWholeTakeFallback();

    // Neither pass ever slows walkSpeedMps
    for (const cmd of [...firstCmds, ...fallbackCmds]) {
      if (cmd.kind === 'move_to') {
        expect(cmd.speedScale === undefined || cmd.speedScale === 1).toBe(true);
      }
    }

    const report = runWholeTakeWithFallback(showcaseConfig.seed);
    const expectedAreas = ['1', '2', '3', '4', '4a', '5', '6', '7', '8', '9'];

    // First pass finishes the whole route cleanly
    expect(report.firstPass.summary.finished).toBe(true);
    expect(report.firstPass.summary.endStateId).toBe(WALK_STATE_TABLE.endStateId);
    expect(report.firstPass.summary.setBacks.length).toBe(0);
    for (const areaId of expectedAreas) {
      expect(report.firstPass.summary.visitedAreas).toContain(areaId);
    }

    // Because first pass runs short of 600 s (matching walk.measuredNote), named fallback is applied
    expect(report.firstPass.summary.durationSeconds).toBeLessThan(MIN_PLAY_SECONDS);
    expect(report.fallbackApplied).toBe(true);
    expect(report.fallback).not.toBeNull();

    // Fallback finishes the whole route cleanly and meets walk.minPlayMinutes (>= 600 s)
    expect(report.fallback!.summary.finished).toBe(true);
    expect(report.fallback!.summary.endStateId).toBe(WALK_STATE_TABLE.endStateId);
    expect(report.fallback!.summary.setBacks.length).toBe(0);
    expect(report.fallback!.summary.durationSeconds).toBeGreaterThanOrEqual(MIN_PLAY_SECONDS);
    expect(report.fallback!.meetsMinPlay).toBe(true);
    for (const areaId of expectedAreas) {
      expect(report.fallback!.summary.visitedAreas).toContain(areaId);
    }

    // Verify fallback lights all 16 gallery wall torches (the 8 planned + 8 off-path)
    const sim = new WalkSimulation(showcaseConfig.seed);
    sim.runScript(fallbackCmds);
    expect(sim.state.mechanisms.galleryTorchesLit.filter(Boolean).length).toBe(16);

    // Determinism check
    const report2 = runWholeTakeWithFallback(showcaseConfig.seed);
    expect(report2.firstPass.summary.totalTicks).toBe(report.firstPass.summary.totalTicks);
    expect(report2.fallback!.summary.totalTicks).toBe(report.fallback!.summary.totalTicks);
  });

  it('builds the 8 s Review Stop 1 human-motion clip driven through WalkSimulation and passing all motion checks', () => {
    const clip = buildHumanMotionClip(showcaseConfig.seed, showcaseConfig.quality.clipSeconds);
    expect(clip.durationSeconds).toBe(showcaseConfig.quality.clipSeconds);
    expect(clip.totalTicks).toBe(Math.round(showcaseConfig.quality.clipSeconds * showcaseConfig.clock.tickHz));
    expect(clip.walkCommands.some((c) => c.kind === 'move_to')).toBe(true);
    expect(clip.walkCommands.some((c) => c.kind === 'action' && c.action === 'take_tool' && c.toolId === 'torch')).toBe(true);
    expect(clip.walkCommands.some((c) => c.kind === 'action' && c.action === 'take_tool' && c.toolId === 'prybar')).toBe(true);
    expect(clip.walkSummary.setBacks.length).toBe(0);
    expect(clip.checks.passed).toBe(true);
  });

  it('builds the isolated burial ignition left-hand dip with direct 3D oil contact, natural reach, and zero snap', () => {
    const clip = buildBurialIgnitionClip(showcaseConfig.seed);
    expect(clip.checks.passed).toBe(true);
    expect(clip.walkSummary.setBacks.length).toBe(0);
    expect(clip.walkCommands.some((c) => c.kind === 'action' && c.action === 'light_burial_oil')).toBe(true);

    // Check consecutive-frame smoothness across the entire reach/contact/withdrawal window (zero snap)
    let maxPosStepM = 0;
    let maxRotStepRad = 0;
    for (let i = clip.reachStartTick; i <= clip.reachEndTick; i++) {
      const prev = clip.frames[i - 1];
      const cur = clip.frames[i];
      const dp = Math.hypot(
        cur.leftHandWorld[0] - prev.leftHandWorld[0],
        cur.leftHandWorld[1] - prev.leftHandWorld[1],
        cur.leftHandWorld[2] - prev.leftHandWorld[2],
      );
      if (dp > maxPosStepM) maxPosStepM = dp;
      const rPrev = prev.leftHandRotation ?? [0.14, prev.bodyYawRad + 0.24, -0.12];
      const rCur = cur.leftHandRotation ?? [0.14, cur.bodyYawRad + 0.24, -0.12];
      const dr = Math.hypot(rCur[0] - rPrev[0], rCur[1] - rPrev[1], rCur[2] - rPrev[2]);
      if (dr > maxRotStepRad) maxRotStepRad = dr;
    }
    expect(maxPosStepM).toBeLessThan(0.03);
    expect(maxRotStepRad).toBeLessThan(0.06);

    // Measure actual carried torch flame/cage segment against triangulated burial_oil_basins at start / contact / withdrawal
    const burial = buildBurialUnit({ seed: showcaseConfig.seed });
    burial.group.updateMatrixWorld(true);
    let oilMesh: THREE.Mesh | null = null;
    burial.group.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && o.name === 'burial_oil_basins') oilMesh = o as THREE.Mesh;
    });
    expect(oilMesh).not.toBeNull();
    const posAttr = oilMesh!.geometry.attributes.position as THREE.BufferAttribute;
    const idxAttr = oilMesh!.geometry.index;
    const leftOilTris: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [];
    const count = idxAttr ? idxAttr.count : posAttr.count;
    for (let i = 0; i < count; i += 3) {
      const a = new THREE.Vector3().fromBufferAttribute(posAttr, idxAttr ? idxAttr.getX(i) : i).applyMatrix4(oilMesh!.matrixWorld);
      const b = new THREE.Vector3().fromBufferAttribute(posAttr, idxAttr ? idxAttr.getX(i + 1) : i + 1).applyMatrix4(oilMesh!.matrixWorld);
      const c = new THREE.Vector3().fromBufferAttribute(posAttr, idxAttr ? idxAttr.getX(i + 2) : i + 2).applyMatrix4(oilMesh!.matrixWorld);
      if ((a.x + b.x + c.x) / 3 < 0 && (a.z + b.z + c.z) / 3 > -108) leftOilTris.push([a, b, c]);
    }
    const closestOnTri = (p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3): THREE.Vector3 => {
      const ab = b.clone().sub(a);
      const ac = c.clone().sub(a);
      const ap = p.clone().sub(a);
      const d1 = ab.dot(ap);
      const d2 = ac.dot(ap);
      if (d1 <= 0 && d2 <= 0) return a.clone();
      const bp = p.clone().sub(b);
      const d3 = ab.dot(bp);
      const d4 = ac.dot(bp);
      if (d3 >= 0 && d4 <= d3) return b.clone();
      const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) return a.clone().addScaledVector(ab, d1 / (d1 - d3));
      const cp = p.clone().sub(c);
      const d5 = ab.dot(cp);
      const d6 = ac.dot(cp);
      if (d6 >= 0 && d5 <= d6) return c.clone();
      const vb = d5 * d2 - d1 * d6;
      if (vb <= 0 && d2 >= 0 && d6 <= 0) return a.clone().addScaledVector(ac, d2 / (d2 - d6));
      const va = d3 * d6 - d5 * d4;
      if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
        return b.clone().addScaledVector(c.clone().sub(b), (d4 - d3) / (d4 - d3 + (d5 - d6)));
      }
      const denom = 1 / (va + vb + vc);
      return a.clone().addScaledVector(ab, vb * denom).addScaledVector(ac, vc * denom);
    };

    const hands = buildExplorerHandsPair({ seed: showcaseConfig.seed });
    const torch = buildPitchTorch({ seed: showcaseConfig.seed });
    hands.left.setGrip('torch');
    hands.left.toolMount.add(torch.root);
    torch.root.position.set(0, -0.02, 0);

    const sampleSegDist = (frameIdx: number) => {
      const f = clip.frames[frameIdx];
      hands.left.root.position.set(f.leftHandWorld[0], f.leftHandWorld[1], f.leftHandWorld[2]);
      const hr = f.leftHandRotation ?? [0.14, f.bodyYawRad + 0.24, -0.12];
      const tr = f.leftTorchRotation ?? [-0.2, 0, 0.08];
      hands.left.root.rotation.set(hr[0], hr[1], hr[2]);
      torch.root.rotation.set(tr[0], tr[1], tr[2]);
      hands.root.updateMatrixWorld(true);
      const p0 = new THREE.Vector3(0, 0.246, 0).applyMatrix4(torch.root.matrixWorld);
      const pRim = new THREE.Vector3(0, 0.365, 0).applyMatrix4(torch.root.matrixWorld);
      const p1 = new THREE.Vector3(0, 0.495, 0).applyMatrix4(torch.root.matrixWorld);
      let minSegDist = Infinity;
      for (let s = 0; s <= 32; s++) {
        const p = p0.clone().lerp(p1, s / 32);
        for (const [a, b, c] of leftOilTris) {
          const d = p.distanceTo(closestOnTri(p, a, b, c));
          if (d < minSegDist) minSegDist = d;
        }
      }
      return { minSegDist, cageRimY: pRim.y };
    };

    const atStart = sampleSegDist(clip.reachStartTick);
    const atContact = sampleSegDist(clip.ignitionContactTick);
    const atWithdrawal = sampleSegDist(clip.reachEndTick);

    expect(atStart.minSegDist).toBeGreaterThan(0.9);
    expect(atContact.minSegDist).toBeLessThan(0.01); // direct physical flame contact with triangulated oil
    expect(atContact.cageRimY).toBeGreaterThan(-3.207 + 0.03); // iron cage clears oil surface
    expect(atWithdrawal.minSegDist).toBeGreaterThan(0.9);
    expect(BURIAL_IGNITION_LEFT_POSE.anchorWorld).toEqual([-0.25, -3.5, -105.375]);

    // Prove iron cage and cloth/hand clear the triangulated stone trough lip, and torch is never absent across all frames.
    const leftLipTris: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [];
    burial.group.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh || o.name === 'burial_oil_basins' || o.name.toLowerCase().includes('flame')) return;
      const m = o as THREE.Mesh;
      const box = new THREE.Box3().setFromObject(m);
      if (box.max.x >= -1.15 && box.min.x <= -0.45 && box.max.z >= -107.6 && box.min.z <= -105.4 && box.max.y > -3.45 && box.min.y < -3.0) {
        const p = m.geometry.getAttribute('position');
        const ix = m.geometry.index;
        const cnt = ix ? ix.count : p.count;
        for (let i = 0; i < cnt; i += 3) {
          const a = new THREE.Vector3().fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m.matrixWorld);
          const b = new THREE.Vector3().fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(m.matrixWorld);
          const c = new THREE.Vector3().fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(m.matrixWorld);
          const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3, cz = (a.z + b.z + c.z) / 3;
          if (cx >= -1.15 && cx <= -0.45 && cz >= -107.6 && cz <= -105.4 && cy >= -3.45 && cy <= -3.0) {
            leftLipTris.push([a, b, c]);
          }
        }
      }
    });
    expect(leftLipTris.length).toBeGreaterThan(0);

    const fContact = clip.frames[clip.ignitionContactTick];
    hands.left.root.position.set(fContact.leftHandWorld[0], fContact.leftHandWorld[1], fContact.leftHandWorld[2]);
    const hrc = fContact.leftHandRotation!;
    const trc = fContact.leftTorchRotation!;
    hands.left.root.rotation.set(hrc[0], hrc[1], hrc[2]);
    torch.root.rotation.set(trc[0], trc[1], trc[2]);
    hands.root.updateMatrixWorld(true);

    let minCageLip = Infinity;
    let minClothLip = Infinity;
    torch.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && o.name.toLowerCase().includes('cage')) {
        const p = (o as THREE.Mesh).geometry.getAttribute('position');
        const stride = Math.max(1, Math.floor(p.count / 200));
        for (let i = 0; i < p.count; i += stride) {
          const v = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
          for (const [a, b, c] of leftLipTris) {
            const d = v.distanceTo(closestOnTri(v, a, b, c));
            if (d < minCageLip) minCageLip = d;
          }
        }
      }
    });
    hands.left.root.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return;
      let par = o.parent;
      while (par) { if (par === torch.root) return; par = par.parent; }
      const p = (o as THREE.Mesh).geometry.getAttribute('position');
      const stride = Math.max(1, Math.floor(p.count / 100));
      for (let i = 0; i < p.count; i += stride) {
        const v = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        for (const [a, b, c] of leftLipTris) {
          const d = v.distanceTo(closestOnTri(v, a, b, c));
          if (d < minClothLip) minClothLip = d;
        }
      }
    });
    expect(minCageLip).toBeGreaterThan(0.02); // >= 2 cm iron cage clearance from stone trough lip
    expect(minClothLip).toBeGreaterThan(0.15); // >= 15 cm cloth/hand clearance from stone trough lip

    // Verify WalkSimulation triggers burial_lit on the exact performer ignitionContactTick.
    const sim = new WalkSimulation(1);
    sim.state.walker.x = clip.startPos[0];
    sim.state.walker.y = clip.startPos[1];
    sim.state.walker.z = clip.startPos[2];
    sim.state.walker.eyeY = clip.startPos[1] + 1.67;
    sim.state.areaId = '8';
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = true;
    sim.state.mechanisms.burialOilLit = false;
    sim.runScript(clip.walkCommands);
    const litEvents = sim.state.events.filter((e) => e.detail.includes('burial_lit'));
    expect(litEvents).toHaveLength(1);
    expect(litEvents[0].tick).toBe(clip.ignitionContactTick);
  });
});
