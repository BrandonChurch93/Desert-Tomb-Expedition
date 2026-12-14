import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { buildHumanMotionClip } from "./performer";
import { WalkSimulation } from "../walk/simulation";

describe("Trial 165c: gloved hand in frame during reach & carry while rear sleeve rim stays outside on all 480 ticks", () => {
  it("keeps rear sleeve rim 0/480 inside frustum and palm/wrist clearly inside viewport during reach & carry", () => {
    const clip = buildHumanMotionClip(1922, 8);
    const sim = new WalkSimulation(1922, 60);
    sim.state.walker.x = clip.startPos[0];
    sim.state.walker.y = clip.startPos[1];
    sim.state.walker.z = clip.startPos[2];
    const cam = new THREE.PerspectiveCamera(58, 1280 / 720, 0.05, 500);
    const eulerL = new THREE.Euler();
    const eulerR = new THREE.Euler();
    const matL = new THREE.Matrix4();
    const matR = new THREE.Matrix4();
    const posL = new THREE.Vector3();
    const posR = new THREE.Vector3();
    const qL = new THREE.Quaternion();
    const qR = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);

    // 17 rim points at local z = 0.38 m (fitted sleeve rear cut), radius = 0.075 m
    const rimLocal: THREE.Vector3[] = [new THREE.Vector3(0, 0, 0.38)];
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      rimLocal.push(new THREE.Vector3(Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.38));
    }

    const p = new THREE.Vector3();
    const leftInFrame: number[] = [];
    const rightInFrame: number[] = [];
    const palmInFrameTicks: number[] = [];
    const palmNdcAt: Record<number, [number, number, number]> = {};

    const walkerPos: [number, number, number][] = [];
    const cmds = [...clip.walkCommands];
    let cmdIdx = 0;
    let waitTicks = 0;
    for (let t = 0; t < clip.frames.length; t++) {
      while (cmdIdx < cmds.length && waitTicks <= 0) {
        const c = cmds[cmdIdx];
        if (c.kind === "action") {
          cmdIdx++;
        } else if (c.kind === "wait") {
          waitTicks = Math.max(1, Math.round((c.seconds ?? 0) * 60));
          cmdIdx++;
        } else if (c.kind === "move_to" && c.to) {
          const dx = c.to[0] - sim.state.walker.x;
          const dz = c.to[2] - sim.state.walker.z;
          const d = Math.hypot(dx, dz);
          if (d <= 0.05) {
            cmdIdx++;
          } else {
            const step = Math.min(d, 1.3 / 60);
            sim.state.walker.x += (dx / d) * step;
            sim.state.walker.z += (dz / d) * step;
            break;
          }
        }
      }
      if (waitTicks > 0) waitTicks--;
      walkerPos.push([sim.state.walker.x, sim.state.walker.y, sim.state.walker.z]);
    }

    for (let i = 0; i < clip.frames.length; i++) {
      const f = clip.frames[i];
      const w = walkerPos[i];
      const cp = Math.cos(f.headPitchRad);
      const fwdX = -Math.sin(f.headYawRad) * cp;
      const fwdY = Math.sin(f.headPitchRad);
      const fwdZ = -Math.cos(f.headYawRad) * cp;
      const eyeX = w[0] + (f.eyePosition[0] - f.position[0]);
      const eyeY = w[1] + (f.eyePosition[1] - f.position[1]);
      const eyeZ = w[2] + (f.eyePosition[2] - f.position[2]);
      cam.position.set(eyeX, eyeY, eyeZ);
      cam.lookAt(eyeX + fwdX * 6, eyeY + fwdY * 6, eyeZ + fwdZ * 6);
      cam.updateMatrixWorld(true);

      eulerL.set(0.14, f.bodyYawRad + 0.24, -0.12);
      qL.setFromEuler(eulerL);
      posL.set(f.leftHandWorld[0], f.leftHandWorld[1], f.leftHandWorld[2]);
      matL.compose(posL, qL, one);

      eulerR.set(0.14, f.bodyYawRad - 0.24, 0.12);
      qR.setFromEuler(eulerR);
      posR.set(f.rightHandWorld[0], f.rightHandWorld[1], f.rightHandWorld[2]);
      matR.compose(posR, qR, one);

      let lHit = false;
      let rHit = false;
      for (const rl of rimLocal) {
        p.copy(rl).applyMatrix4(matL).project(cam);
        if (p.x >= -1 && p.x <= 1 && p.y >= -1 && p.y <= 1 && p.z >= -1 && p.z <= 1) lHit = true;
        p.copy(rl).applyMatrix4(matR).project(cam);
        if (p.x >= -1 && p.x <= 1 && p.y >= -1 && p.y <= 1 && p.z >= -1 && p.z <= 1) rHit = true;
      }
      if (lHit) leftInFrame.push(i);
      if (rHit) rightInFrame.push(i);

      // Project left-hand palm/wrist origin (0, 0, 0) into viewport NDC
      p.set(0, 0, 0).applyMatrix4(matL).project(cam);
      if (p.x >= -0.95 && p.x <= 0.95 && p.y >= -0.95 && p.y <= 0.95 && p.z >= -1 && p.z <= 1) {
        palmInFrameTicks.push(i);
      }
      if (i === 240 || i === 360 || i === 479) {
        palmNdcAt[i] = [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)];
      }
    }
    console.log("TOTAL_TICKS:", clip.frames.length);
    console.log("LEFT_REAR_RIM_IN_FRAME_TICKS:", leftInFrame.length, "first/last:", leftInFrame[0], leftInFrame[leftInFrame.length - 1], "includes240:", leftInFrame.includes(240), "includes360:", leftInFrame.includes(360), "includes479:", leftInFrame.includes(479));
    console.log("RIGHT_REAR_RIM_IN_FRAME_TICKS:", rightInFrame.length, "first/last:", rightInFrame[0], rightInFrame[rightInFrame.length - 1]);
    console.log("LEFT_PALM_IN_FRAME_TICKS:", palmInFrameTicks.length, "palmNdcAt:", JSON.stringify(palmNdcAt));
    expect(clip.frames.length).toBe(480);
    expect(leftInFrame.length).toBe(0);
    expect(rightInFrame.length).toBe(0);
    for (const tick of [240, 360, 479]) {
      expect(palmInFrameTicks).toContain(tick);
    }
    // Every tick in the steady reach & carry window (240..479) keeps the gloved palm/wrist in frame
    const steadyCarryMissing = [];
    for (let t = 240; t <= 479; t++) {
      if (!palmInFrameTicks.includes(t)) steadyCarryMissing.push(t);
    }
    expect(steadyCarryMissing).toEqual([]);
  });
});
