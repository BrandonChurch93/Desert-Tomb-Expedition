// 494sn: no take before draw.
// A tool cannot be taken by desktop key, controller squeeze, or tracked-hand pinch
// until its made GLB model is mounted and drawn.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from '../walk/simulation';
import { interactLive, liveNumbers } from '../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../walk/session-input';
import { buildLayoutColliders } from '../scenes/colliders';
import { buildPitchTorch, buildPryBar, buildSunDisc, buildBronzeKey, buildGoldMask } from './models';
import {
  HERO_TOOL_SPECS,
  isHeroToolDrawn,
  upgradeToolRootWithHero,
  type LoadedHeroTool,
} from './heroLoader';
import type { ToolId } from './tools';

const colliders = buildLayoutColliders();
const liveNums = liveNumbers(showcaseConfig);
const sessNums = sessionNumbers(showcaseConfig);

function makeFakeHeroUpgrade(id: ToolId): LoadedHeroTool {
  const spec = HERO_TOOL_SPECS.find((s) => s.id === id)!;
  const root = new THREE.Group();
  root.name = `hero_${id}_root`;
  const mat = new THREE.MeshStandardMaterial();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), mat);
  mesh.name = `hero_${id}_mesh`;
  mesh.visible = true;
  mesh.userData = { builtBy: 'glb', heroTool: true, standin: false, isStandIn: false };
  root.add(mesh);
  return {
    spec,
    root,
    material: mat,
    dispose: () => {
      mesh.geometry.dispose();
      mat.dispose();
    },
  };
}

function makeSample(
  yaw: number,
  left: Partial<SessionHandSample> = {},
  right: Partial<SessionHandSample> = {},
): SessionSample {
  return {
    head: { position: [0, liveNums.eyeHeightM, 0], quaternion: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)] },
    left: {
      kind: 'hand',
      position: [-0.22, liveNums.eyeHeightM - 0.35, -0.30],
      quaternion: [0, 0, 0, 1],
      stick: [0, 0],
      stickPressed: false,
      pinch: 0,
      squeeze: 0,
      ...left,
    },
    right: {
      kind: 'hand',
      position: [0.22, liveNums.eyeHeightM - 0.35, -0.30],
      quaternion: [0, 0, 0, 1],
      stick: [0, 0],
      stickPressed: false,
      pinch: 0,
      squeeze: 0,
      ...right,
    },
  };
}

describe('494sn: no take before draw across desktop key, controller squeeze, and tracked-hand pinch', () => {
  it('isHeroToolDrawn is false before upgradeToolRootWithHero and true once the made GLB is mounted', () => {
    const roots: Array<[ToolId, THREE.Object3D]> = [
      ['torch', buildPitchTorch().root],
      ['prybar', buildPryBar().root],
      ['disc', buildSunDisc().root],
      ['key', buildBronzeKey().root],
      ['mask', buildGoldMask().root],
    ];
    for (const [id, root] of roots) {
      expect(isHeroToolDrawn(root), `${id} should not report drawn before GLB upgrade`).toBe(false);
      const fake = makeFakeHeroUpgrade(id);
      upgradeToolRootWithHero(root, fake);
      expect(isHeroToolDrawn(root), `${id} should report drawn after GLB upgrade`).toBe(true);
      fake.dispose();
    }
  });

  it('blocks taking a camp crate tool while its made model is not yet drawn in all 3 modes, then allows take once drawn', () => {
    const modes: Array<'desktop' | 'controller' | 'hand'> = ['desktop', 'controller', 'hand'];
    for (const mode of modes) {
      const sim = new WalkSimulation();
      const s = sim.state;
      const torchPos = s.tools.positions.torch;
      s.walker.x = torchPos[0];
      s.walker.y = 0;
      s.walker.z = torchPos[2] + 0.45;
      s.walker.yaw = 0;

      const torchRoot = buildPitchTorch().root;
      const prybarRoot = buildPryBar().root;
      const discRoot = buildSunDisc().root;
      const toolRoots = new Map<ToolId, THREE.Object3D>([
        ['torch', torchRoot],
        ['prybar', prybarRoot],
        ['disc', discRoot],
      ]);
      const opts = {
        canTakeCampCrateTools: () => true, // crate already finished, tool GLB still lagging
        canTakeTool: (id: ToolId) => isHeroToolDrawn(toolRoots.get(id)),
      };

      const st = newSessionRigState();
      st.started = true;
      st.rigYaw = 0;
      const lx = torchPos[0] - s.walker.x;
      const ly = torchPos[1] - s.walker.y;
      const lz = torchPos[2] - s.walker.z;

      // 1. Before made model is drawn: take MUST fail in this mode
      if (mode === 'desktop') {
        const res = interactLive(sim, liveNums, undefined, opts);
        expect(res.action, `desktop take must not succeed before draw`).toBe('none');
      } else {
        const res = stepSessionFrame(
          sim,
          colliders,
          liveNums,
          sessNums,
          st,
          makeSample(
            0,
            { kind: mode },
            {
              kind: mode,
              position: [lx, ly, lz],
              pinch: mode === 'hand' ? 1 : 0,
              squeeze: mode === 'controller' ? 1 : 0,
            },
          ),
          1,
          undefined,
          opts,
        );
        expect(
          res.actions.some((a) => a.action === 'pickup'),
          `${mode} take must not succeed before draw`,
        ).toBe(false);
        // Release hand input before next attempt
        stepSessionFrame(
          sim,
          colliders,
          liveNums,
          sessNums,
          st,
          makeSample(0, { kind: mode }, { kind: mode, position: [lx, ly, lz], pinch: 0, squeeze: 0 }),
          1,
          undefined,
          opts,
        );
      }
      expect(s.tools.inventory.torch.location, `${mode}: torch must remain in camp_crate before draw`).toBe('camp_crate');

      // 2. Mount the made GLB model -> take MUST now succeed in this mode
      const fake = makeFakeHeroUpgrade('torch');
      upgradeToolRootWithHero(torchRoot, fake);
      expect(isHeroToolDrawn(torchRoot)).toBe(true);

      if (mode === 'desktop') {
        const res = interactLive(sim, liveNums, undefined, opts);
        expect(res.action).toBe('pickup');
      } else {
        const res = stepSessionFrame(
          sim,
          colliders,
          liveNums,
          sessNums,
          st,
          makeSample(
            0,
            { kind: mode },
            {
              kind: mode,
              position: [lx, ly, lz],
              pinch: mode === 'hand' ? 1 : 0,
              squeeze: mode === 'controller' ? 1 : 0,
            },
          ),
          1,
          undefined,
          opts,
        );
        expect(res.actions.some((a) => a.action === 'pickup')).toBe(true);
      }
      expect(s.tools.inventory.torch.location).toBe(mode === 'desktop' ? 'other_hand' : 'main_hand');
      fake.dispose();
    }
  });

  it('blocks taking the pedestal key and burial mask while their made models are not yet drawn', () => {
    // Key on pedestal
    const simKey = new WalkSimulation();
    simKey.state.areaId = '6';
    const keyPos = simKey.state.tools.positions.key;
    simKey.state.walker.x = keyPos[0];
    simKey.state.walker.y = -3.5;
    simKey.state.walker.z = keyPos[2] + 0.5;
    const keyRoot = buildBronzeKey().root;
    const keyOpts = { canTakeTool: (id: ToolId) => (id === 'key' ? isHeroToolDrawn(keyRoot) : true) };

    expect(interactLive(simKey, liveNums, undefined, keyOpts).action).toBe('none');
    expect(simKey.state.tools.inventory.key.location).toBe('pedestal');

    const fakeKey = makeFakeHeroUpgrade('key');
    upgradeToolRootWithHero(keyRoot, fakeKey);
    expect(interactLive(simKey, liveNums, undefined, keyOpts).action).toBe('take_key');
    fakeKey.dispose();

    // Mask on open sarcophagus
    const simMask = new WalkSimulation();
    simMask.state.areaId = '8';
    simMask.state.mechanisms.sarcophagusUnlocked = true;
    simMask.state.mechanisms.sarcophagusLidOpenProgress = 1;
    const maskPos = simMask.state.tools.positions.mask;
    simMask.state.walker.x = maskPos[0];
    simMask.state.walker.y = -3.0;
    simMask.state.walker.z = maskPos[2] + 0.6;
    const maskRoot = buildGoldMask().root;
    const maskOpts = {
      canStartEscape: () => true,
      canTakeTool: (id: ToolId) => (id === 'mask' ? isHeroToolDrawn(maskRoot) : true),
    };

    expect(interactLive(simMask, liveNums, undefined, maskOpts).action).toBe('none');
    expect(simMask.state.tools.inventory.mask.location).toBe('sarcophagus');

    const fakeMask = makeFakeHeroUpgrade('mask');
    upgradeToolRootWithHero(maskRoot, fakeMask);
    expect(interactLive(simMask, liveNums, undefined, maskOpts).action).toBe('lift_mask');
    fakeMask.dispose();
  });
});
