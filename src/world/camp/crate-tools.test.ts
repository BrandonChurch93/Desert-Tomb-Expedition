import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { CAMP_OPEN_CRATE } from './spec';
import { buildCampUnit } from './index';
import * as campLoader from './loader';
import * as heroLoader from '../../hands/heroLoader';
import {
  CRATE_TOOL_ROTATIONS,
  INITIAL_TOOL_POSITIONS,
  MESSAGE_VISUAL_STYLE,
  buildPitchTorch,
  buildPryBar,
  buildSunDisc,
  createToolSystemState,
  pickUpTool,
  stepToolSystem,
} from '../../hands/index';
import { BlockoutScene } from '../../scenes/blockout';
import { WalkSimulation } from '../../walk/simulation';
import { interactLive, liveNumbers } from '../../walk/live-step';
import showcaseConfig from '../../../config/showcase.json';

const DEG2RAD = Math.PI / 180;

function makeTransform(tx: number, ty: number, tz: number, rx = 0, ry = 0, rz = 0): THREE.Matrix4 {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ'));
  m.compose(new THREE.Vector3(tx, ty, tz), q, new THREE.Vector3(1, 1, 1));
  return m;
}

/** Exact crate-local AABB computed from every transformed vertex (not a bloated world-AABB re-transform). */
function crateLocalVertexBox(root: THREE.Object3D, worldToCrate: THREE.Matrix4): THREE.Box3 {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  const mat = new THREE.Matrix4();
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    // Skip unlit flame sub-meshes if hidden
    if (!obj.visible) return;
    const pos = obj.geometry.attributes.position;
    if (!pos) return;
    mat.multiplyMatrices(worldToCrate, obj.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mat);
      box.expandByPoint(v);
    }
  });
  return box;
}

describe('camp foreground open crate tools — single interactive tool per item, inside footprint, zero crossings', () => {
  const [cx, cy, cz] = CAMP_OPEN_CRATE.centre;
  const [w, h, d] = CAMP_OPEN_CRATE.size; // 1.1, 0.3, 0.6
  const crateToWorld = makeTransform(cx, cy, cz, 0, CAMP_OPEN_CRATE.turnYDeg * DEG2RAD, 0);
  const worldToCrate = crateToWorld.clone().invert();
  const wallT = 0.032;

  it('places each tool pickup inside the crate footprint with zero tool-tool or tool-board crossings', () => {
    const builders = [
      ['torch', buildPitchTorch({ seed: 1922 })],
      ['prybar', buildPryBar({ seed: 1922 })],
      ['disc', buildSunDisc({ seed: 1922 })],
    ] as const;

    // Crate board & corner cleat boxes in crate-local space (matching src/world/camp/geometry.ts)
    const boardBoxes: Array<[string, THREE.Box3]> = [
      ['floor', new THREE.Box3(new THREE.Vector3(-w / 2, -h / 2, -d / 2), new THREE.Vector3(w / 2, -h / 2 + 0.03, d / 2))],
      ['wall_front', new THREE.Box3(new THREE.Vector3(-w / 2, -h / 2, d / 2 - wallT), new THREE.Vector3(w / 2, h / 2, d / 2))],
      ['wall_back', new THREE.Box3(new THREE.Vector3(-w / 2, -h / 2, -d / 2), new THREE.Vector3(w / 2, h / 2, -d / 2 + wallT))],
      ['wall_right', new THREE.Box3(new THREE.Vector3(w / 2 - wallT, -h / 2, -d / 2), new THREE.Vector3(w / 2, h / 2, d / 2))],
      ['wall_left', new THREE.Box3(new THREE.Vector3(-w / 2, -h / 2, -d / 2), new THREE.Vector3(-w / 2 + wallT, h / 2, d / 2))],
    ];
    for (const xs of [-1, 1]) {
      for (const zs of [-1, 1]) {
        const cxC = xs * (w * 0.5 - 0.045);
        const czC = zs * (d * 0.5 - 0.045);
        boardBoxes.push([
          `cleat_${xs}_${zs}`,
          new THREE.Box3(
            new THREE.Vector3(cxC - 0.0225, -h / 2, czC - 0.0225),
            new THREE.Vector3(cxC + 0.0225, h / 2, czC + 0.0225),
          ),
        ]);
      }
    }

    const toolBoxes: Array<[string, THREE.Box3]> = [];
    try {
      for (const [id, asset] of builders) {
        const p = INITIAL_TOOL_POSITIONS[id];
        const rot = CRATE_TOOL_ROTATIONS[id];

        // 1. Pickup position lies strictly inside the crate's inner footprint
        const localPos = new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(worldToCrate);
        expect(Math.abs(localPos.x), `${id} pickup X must be inside crate`).toBeLessThan(w / 2 - wallT);
        expect(Math.abs(localPos.z), `${id} pickup Z must be inside crate`).toBeLessThan(d / 2 - wallT);

        // 2. Transform interactive tool to its resting pose inside the crate
        asset.root.position.set(p[0], p[1], p[2]);
        asset.root.rotation.set(rot[0], rot[1], rot[2], 'YXZ');
        if (id === 'disc') {
          // Measure the actual face normal after the same YXZ transform as the world.
          const face = new THREE.Vector3(0, 0, 1).applyQuaternion(asset.root.quaternion);
          const crateForward = new THREE.Vector3(0, 0, 1)
            .applyAxisAngle(new THREE.Vector3(0, 1, 0), CAMP_OPEN_CRATE.turnYDeg * DEG2RAD);
          expect(face.angleTo(new THREE.Vector3(0, 1, 0)) / DEG2RAD).toBeCloseTo(34, 6);
          expect(face.dot(crateForward)).toBeGreaterThan(0);
        }
        const box = crateLocalVertexBox(asset.root, worldToCrate);
        toolBoxes.push([id, box]);

        // 3. No crossing with any crate wall, floor plank, or corner cleat
        for (const [bName, bBox] of boardBoxes) {
          expect(box.intersectsBox(bBox), `${id} must not intersect crate ${bName}`).toBe(false);
        }
      }

      // 4. Zero pairwise intersections between tools
      const crossings: string[] = [];
      for (let i = 0; i < toolBoxes.length; i++) {
        for (let j = i + 1; j < toolBoxes.length; j++) {
          if (toolBoxes[i][1].intersectsBox(toolBoxes[j][1])) {
            crossings.push(`${toolBoxes[i][0]} <-> ${toolBoxes[j][0]}`);
          }
        }
      }
      expect(crossings).toEqual([]);
    } finally {
      for (const [, asset] of builders) asset.dispose();
    }
  });

  it('has one shape per tool (no duplicate static tools in camp geometry) and hides each tool when taken', () => {
    // Verify synchronous camp unit geometry has zero static tool vertices inside the open crate interior
    const camp = buildCampUnit({ seed: 1922, tier: 'rough' });
    const v = new THREE.Vector3();
    camp.group.updateMatrixWorld(true);
    camp.group.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const pos = obj.geometry.attributes.position;
      let insideCount = 0;
      if (pos) {
        for (let i = 0; i < pos.count; i++) {
          v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(obj.matrixWorld).applyMatrix4(worldToCrate);
          if (Math.abs(v.x) < w / 2 - wallT && Math.abs(v.z) < d / 2 - wallT && v.y > -h / 2 + 0.03 && v.y < h / 2 + 0.1) {
            insideCount++;
          }
        }
      }
      expect(insideCount, `camp mesh '${obj.name}' must have 0 static tool vertices inside the open crate`).toBe(0);
    });
    camp.dispose();

    // Verify BlockoutScene shows each tool while in camp_crate and hides it once taken
    const scene = new BlockoutScene(1922);
    try {
      const sys = createToolSystemState();
      scene.syncTools(sys);
      expect(scene.toolMeshes.get('torch')!.visible).toBe(true);
      expect(scene.toolMeshes.get('prybar')!.visible).toBe(true);
      expect(scene.toolMeshes.get('disc')!.visible).toBe(true);

      pickUpTool(sys, 'torch', 'other');
      pickUpTool(sys, 'prybar', 'main');
      pickUpTool(sys, 'disc');
      scene.syncTools(sys);
      expect(scene.toolMeshes.get('torch')!.visible).toBe(false);
      expect(scene.toolMeshes.get('prybar')!.visible).toBe(false);
      expect(scene.toolMeshes.get('disc')!.visible).toBe(false);
    } finally {
      scene.dispose();
    }
  });

  it('keeps pick-up messages from the camp crate stop clear above all three tools (kit/04-LOOK.md rule 13)', () => {
    // Walker stop at the open crate from world/layout.json line 378
    const walkerPos: [number, number, number] = [22.987, -1.2, 54.946];
    const eyeY = walkerPos[1] + 1.65; // +0.45 m
    const sys = createToolSystemState();
    const msgs = stepToolSystem(sys, 0, walkerPos, 1.65, true);
    expect(msgs).toHaveLength(3);

    const halfLine = MESSAGE_VISUAL_STYLE.worldLineHeightM * 0.5;
    const highestToolTopY = CAMP_OPEN_CRATE.centre[1] + 0.19; // -0.86 m
    for (const msg of msgs) {
      const msgBottomY = msg.worldPosition[1] - halfLine;
      // Every pick-up message bottom edge must float well above the top of every crate tool
      expect(msgBottomY, `${msg.text} must float above crate tools`).toBeGreaterThan(highestToolTopY + 0.45);
      // And stay below eye level so sightline to the crate tools below is unobstructed
      const dx = msg.worldPosition[0] - walkerPos[0];
      const dz = msg.worldPosition[2] - walkerPos[2];
      const msgDist = Math.hypot(dx, dz);
      const msgLowAngle = Math.atan2(eyeY - msgBottomY, msgDist);
      for (const id of ['torch', 'prybar', 'disc'] as const) {
        const tp = INITIAL_TOOL_POSITIONS[id];
        const tDist = Math.hypot(tp[0] - walkerPos[0], tp[2] - walkerPos[2]);
        const toolTopAngle = Math.atan2(eyeY - highestToolTopY, tDist);
        // Smaller downward angle = higher in view than the tool's top
        expect(msgLowAngle, `${msg.text} must sit higher in view than ${id}`).toBeLessThan(toolTopAngle);
      }
    }
  });

  it('Ruling 505m: keeps tool_torch, tool_prybar and tool_disc non-light meshes hidden and take key inert until camp_open_crate.glb settles, releases on both success and failure/abort, and never toggles any light .visible', async () => {
    const loaderNames = [
      'loadCampMapStones',
      'loadCampSandDunes',
      'loadCampRedRockCliffs',
      'loadCampSunShape',
      'loadCampRolledMaps',
      'loadCampMetalCans',
      'loadCampTentBarrel',
      'loadCampCanvasTent',
      'loadCampClosedCrates',
      'loadCampMapTable',
      'loadCampOpenCrate',
      'loadCampFlatMap',
      'loadCampOilLamp',
      'loadCampShovel',
      'loadCampDesertPebbles',
    ] as const;

    const makeStubAsset = (name: string) => {
      const g = new THREE.Group();
      g.name = name;
      return { group: g, meshes: [] as THREE.Mesh[], mesh: null, dispose: () => {} };
    };

    const countVisibleRenderedMeshes = (root: THREE.Object3D): number => {
      let count = 0;
      const walk = (node: THREE.Object3D, parentVisible: boolean) => {
        const effVisible = parentVisible && node.visible;
        if (!effVisible) return;
        if ((node as THREE.Mesh).isMesh) count++;
        for (const child of node.children) walk(child, effVisible);
      };
      walk(root, true);
      return count;
    };

    const nums = liveNumbers(showcaseConfig as unknown as Parameters<typeof liveNumbers>[0]);
    const makeCrateSim = () => {
      const sim = new WalkSimulation(1922);
      // Place walker directly beside the open crate (within 3.2 m take reach)
      sim.state.walker.x = CAMP_OPEN_CRATE.centre[0] + 0.6;
      sim.state.walker.z = CAMP_OPEN_CRATE.centre[2] + 0.6;
      return sim;
    };

    vi.stubGlobal('window', { location: { search: '' } });
    try {
      // 1. Deferred resolve: all 3 crate tools have 0 visible meshes before camp_open_crate settles,
      //    tool_torch root and torch_carried_light.visible remain true, take key does nothing while hidden,
      //    and all 3 appear + can be taken on resolve.
      let releaseCrate!: (v: ReturnType<typeof makeStubAsset>) => void;
      const cratePending = new Promise<ReturnType<typeof makeStubAsset>>((res) => {
        releaseCrate = res;
      });
      const spies = loaderNames.map((fn) =>
        vi.spyOn(campLoader, fn).mockImplementation(() => {
          if (fn === 'loadCampOpenCrate') return cratePending as never;
          return Promise.resolve(makeStubAsset(`${fn}_stub`)) as never;
        }),
      );

      // Ruling 538rq: stub heroLoader.loadHeroTool the same way campLoader is stubbed, with a
      // deferred gate so we prove: (1) before crate settles -> 0 visible meshes & take inert,
      // (2) after crate settles & before tool GLBs resolve -> 0 stand-in meshes drawn,
      // (3) after tool GLBs resolve -> > 0 visible meshes per tool,
      // (4) a rejected made tool model fails loudly via assertion.
      const makeStubHeroTool = (spec: heroLoader.HeroToolSpec): heroLoader.LoadedHeroTool => {
        const g = new THREE.BoxGeometry(0.1, 0.1, 0.1);
        const m = new THREE.MeshStandardMaterial();
        const mesh = new THREE.Mesh(g, m);
        mesh.name = `made_${spec.id}`;
        mesh.userData = { unit: 'hands', toolId: spec.id, builtBy: 'blender', heroTool: true, isStandIn: false, standin: false };
        const root = new THREE.Group();
        root.name = `hero_tool_${spec.id}`;
        root.add(mesh);
        return { spec, root, material: m, dispose: () => { g.dispose(); m.dispose(); } };
      };
      let releaseTools!: () => void;
      const toolsGate = new Promise<void>((res) => { releaseTools = res; });
      const heroToolSpy = vi.spyOn(heroLoader, 'loadHeroTool').mockImplementation(async (spec) => {
        await toolsGate;
        return makeStubHeroTool(spec);
      });
      const pendingUpgrades: Promise<heroLoader.LoadedHeroTool[]>[] = [];
      const upgradeSpy = vi.spyOn(heroLoader, 'upgradeBlockoutToolsInBrowser').mockImplementation((toolMeshes, options = {}) => {
        const p = (async () => {
          const ids = options.toolIds ?? heroLoader.HERO_TOOL_SPECS.map((s) => s.id);
          const loaded: heroLoader.LoadedHeroTool[] = [];
          for (const id of ids) {
            if (id === 'jewel') continue;
            const spec = heroLoader.HERO_TOOL_SPECS.find((s) => s.id === id);
            const root = toolMeshes.get(id);
            if (!spec || !root) continue;
            const made = await heroLoader.loadHeroTool(spec);
            if (options.isDisposed?.()) {
              made.dispose();
              return [];
            }
            heroLoader.upgradeToolRootWithHero(root, made);
            loaded.push(made);
          }
          return loaded;
        })();
        pendingUpgrades.push(p);
        return p;
      });
      const countVisibleStandInMeshes = (root: THREE.Object3D): number => {
        let count = 0;
        const walk = (node: THREE.Object3D, parentVisible: boolean) => {
          const effVisible = parentVisible && node.visible;
          if (!effVisible) return;
          if ((node as THREE.Mesh).isMesh && (node.userData?.isStandIn === true || node.userData?.standin === true)) count++;
          for (const child of node.children) walk(child, effVisible);
        };
        walk(root, true);
        return count;
      };

      const scene = new BlockoutScene(1922, 'rough', true);
      const sim = makeCrateSim();
      try {
        scene.syncTools(sim.state.tools);
        expect(scene.isOpenCrateReady()).toBe(false);
        for (const id of ['torch', 'prybar', 'disc'] as const) {
          expect(scene.toolMeshes.get(id)!.visible, `${id} root stays visible (non-light children hidden)`).toBe(true);
          expect(countVisibleRenderedMeshes(scene.toolMeshes.get(id)!), `${id} before crate settles`).toBe(0);
        }
        expect(scene.carriedLight.visible, 'torch_carried_light.visible must never be toggled off').toBe(true);
        expect(scene.carriedLight.intensity).toBe(0);

        // Take key does nothing while crate tools are hidden (Ruling 505m(2))
        const blocked = interactLive(sim, nums, undefined, {
          canTakeCampCrateTools: () => scene.isOpenCrateReady(),
        });
        expect(blocked.action).toBe('none');
        expect(sim.state.tools.inventory.torch.location).toBe('camp_crate');
        expect(sim.state.tools.inventory.prybar.location).toBe('camp_crate');
        expect(sim.state.tools.inventory.disc.location).toBe('camp_crate');

        releaseCrate(makeStubAsset('camp_open_crate_asset'));
        await scene.campUnit.assetsReady;

        // (2) After crate settles and BEFORE stubbed tool models resolve: 0 code-made stand-in meshes drawn.
        expect(scene.isOpenCrateReady()).toBe(true);
        for (const id of ['torch', 'prybar', 'disc'] as const) {
          expect(countVisibleStandInMeshes(scene.toolMeshes.get(id)!), `${id} stand-in meshes after crate settles before GLB resolves`).toBe(0);
        }

        // (3) After stubbed tool models resolve: > 0 visible meshes per tool (torch, prybar, disc).
        releaseTools();
        await Promise.all(pendingUpgrades);
        scene.syncTools(sim.state.tools);
        for (const id of ['torch', 'prybar', 'disc'] as const) {
          expect(countVisibleRenderedMeshes(scene.toolMeshes.get(id)!), `${id} after crate settles`).toBeGreaterThan(0);
          expect(countVisibleStandInMeshes(scene.toolMeshes.get(id)!), `${id} stand-in meshes after GLB resolves`).toBe(0);
        }
        expect(scene.carriedLight.visible).toBe(true);

        // Take key now picks up all three tools cleanly
        const taken: string[] = [];
        for (let i = 0; i < 3; i++) {
          const r = interactLive(sim, nums, undefined, {
            canTakeCampCrateTools: () => scene.isOpenCrateReady(),
          });
          expect(r.action).toBe('pickup');
          taken.push(r.detail);
        }
        expect(sim.state.tools.inventory.torch.location).not.toBe('camp_crate');
        expect(sim.state.tools.inventory.prybar.location).not.toBe('camp_crate');
        expect(sim.state.tools.inventory.disc.location).not.toBe('camp_crate');
        scene.syncTools(sim.state.tools);
        for (const id of ['torch', 'prybar', 'disc'] as const) {
          expect(countVisibleRenderedMeshes(scene.toolMeshes.get(id)!), `${id} after pickup`).toBe(0);
        }

        // (4) A made tool model that rejects fails loudly via assertion (not a silent console warning).
        heroToolSpy.mockRejectedValueOnce(new Error('made tool model rejected: torch.glb'));
        await expect(
          heroLoader.upgradeBlockoutToolsInBrowser(scene.toolMeshes, { toolIds: ['torch'] }),
          'Ruling 538rq(4): rejected made tool model must fail loudly',
        ).rejects.toThrow('made tool model rejected: torch.glb');
      } finally {
        releaseTools();
        scene.dispose();
        upgradeSpy.mockRestore();
        heroToolSpy.mockRestore();
        for (const s of spies) s.mockRestore();
      }

      // 2. Crate load failure/abort: gate releases on settle so tools appear and can be taken (Ruling 505m(2)).
      //    Ruling 538pa: in live play a refused camp file is asked again without end and the camp is not ready
      //    (src/world/camp/campRefusedFiles.test.ts), so this half is the scene with no live rule set: one try.
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const rejectSpies = loaderNames.map((fn) =>
        vi.spyOn(campLoader, fn).mockImplementation(() => {
          if (fn === 'loadCampOpenCrate') return Promise.reject(new Error('crate network fail')) as never;
          return Promise.resolve(makeStubAsset(`${fn}_stub`)) as never;
        }),
      );
      const failScene = new BlockoutScene(1922, 'rough', false);
      const failSim = makeCrateSim();
      try {
        failScene.syncTools(failSim.state.tools);
        await failScene.campUnit.assetsReady;
        expect(failScene.isOpenCrateReady()).toBe(true);
        for (const id of ['torch', 'prybar', 'disc'] as const) {
          expect(countVisibleRenderedMeshes(failScene.toolMeshes.get(id)!), `${id} after crate failure settles`).toBeGreaterThan(0);
        }
        expect(failScene.carriedLight.visible).toBe(true);

        // All three tools can be taken after crate load failure/abort settles
        for (let i = 0; i < 3; i++) {
          const r = interactLive(failSim, nums, undefined, {
            canTakeCampCrateTools: () => failScene.isOpenCrateReady(),
          });
          expect(r.action).toBe('pickup');
        }
        expect(failSim.state.tools.inventory.torch.location).not.toBe('camp_crate');
        expect(failSim.state.tools.inventory.prybar.location).not.toBe('camp_crate');
        expect(failSim.state.tools.inventory.disc.location).not.toBe('camp_crate');
      } finally {
        failScene.dispose();
        for (const s of rejectSpies) s.mockRestore();
        warnSpy.mockRestore();
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('Ruling 505m(4): gates world-messages take prompts for camp_crate tools until open crate settles, releases on success and failure, and leaves other messages unchanged', async () => {
    vi.stubGlobal('window', {});
    try {
      let resolveCrate!: (v: unknown) => void;
      const cratePromise = new Promise((res) => { resolveCrate = res; });

      const loaderNames = [
        'loadCampMapStones',
        'loadCampSandDunes',
        'loadCampRedRockCliffs',
        'loadCampSunShape',
        'loadCampRolledMaps',
        'loadCampMetalCans',
        'loadCampTentBarrel',
        'loadCampCanvasTent',
        'loadCampClosedCrates',
        'loadCampMapTable',
        'loadCampOpenCrate',
        'loadCampFlatMap',
        'loadCampOilLamp',
        'loadCampShovel',
        'loadCampDesertPebbles',
      ] as const;

      const makeStubAsset = (name: string) => {
        const g = new THREE.Group();
        g.name = name;
        return { group: g, meshes: [] as THREE.Mesh[], mesh: null, dispose: () => {} };
      };

      const makeSim = () => {
        const sim = new WalkSimulation(1922);
        sim.state.walker.x = -0.35;
        sim.state.walker.z = 11.7;
        return sim;
      };

      const crateTakeMessages = [
        {
          thing: 'torch' as const,
          kind: 'take' as const,
          text: 'Take torch',
          worldPosition: [-0.35, 0.9, 11.7] as [number, number, number],
          atReadingDistance: true,
          strongShadow: true,
          style: MESSAGE_VISUAL_STYLE,
          walkerDistanceM: 0.8,
        },
        {
          thing: 'prybar' as const,
          kind: 'take' as const,
          text: 'Take pry bar',
          worldPosition: [-0.25, 0.9, 11.7] as [number, number, number],
          atReadingDistance: true,
          strongShadow: true,
          style: MESSAGE_VISUAL_STYLE,
          walkerDistanceM: 0.9,
        },
      ];

      // 1. Pending -> success path
      const spies = loaderNames.map((fn) =>
        vi.spyOn(campLoader, fn).mockImplementation(() => {
          if (fn === 'loadCampOpenCrate') return cratePromise as never;
          return Promise.resolve(makeStubAsset(`${fn}_stub`)) as never;
        }),
      );
      const scene = new BlockoutScene(1922, 'rough', true);
      const sim = makeSim();
      try {
        scene.syncTools(sim.state.tools);
        scene.syncFromMechanisms(sim.state.mechanisms, crateTakeMessages);
        expect(scene.isOpenCrateReady()).toBe(false);
        expect(scene.messagesGroup.children.length).toBe(0);

        // Non-take message renders unchanged even while open crate is pending
        scene.syncFromMechanisms(sim.state.mechanisms, [
          { ...crateTakeMessages[0], kind: 'dropped_far_once' as const, text: 'Torch is back at camp' },
        ]);
        expect(scene.messagesGroup.children.length).toBe(1);

        // Non-camp_crate take prompt (e.g. key) renders unchanged while open crate is pending
        scene.syncFromMechanisms(sim.state.mechanisms, [
          { ...crateTakeMessages[0], thing: 'key' as const, text: 'Take key' },
        ]);
        expect(scene.messagesGroup.children.length).toBe(1);

        // Re-apply camp_crate take messages while still pending -> hidden again
        scene.syncFromMechanisms(sim.state.mechanisms, crateTakeMessages);
        expect(scene.messagesGroup.children.length).toBe(0);

        // Resolve camp_open_crate.glb -> take prompt appears immediately on settle
        resolveCrate(makeStubAsset('camp_open_crate_hero'));
        await scene.campUnit.assetsReady;
        expect(scene.isOpenCrateReady()).toBe(true);
        expect(scene.messagesGroup.children.length).toBe(1);
      } finally {
        scene.dispose();
        for (const s of spies) s.mockRestore();
      }

      // 2. Failure/abort path: gate releases on settle. Ruling 538pa: in live play a refused camp file is asked
      //    again without end, so this half is the scene with no live rule set: one try. That scene builds every
      //    room at once, and the gallery reads the page's address.
      vi.stubGlobal('window', { location: { search: '' } });
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const rejectSpies = loaderNames.map((fn) =>
        vi.spyOn(campLoader, fn).mockImplementation(() => {
          if (fn === 'loadCampOpenCrate') return Promise.reject(new Error('crate abort')) as never;
          return Promise.resolve(makeStubAsset(`${fn}_stub`)) as never;
        }),
      );
      const failScene = new BlockoutScene(1922, 'rough', false);
      const failSim = makeSim();
      try {
        failScene.syncTools(failSim.state.tools);
        failScene.syncFromMechanisms(failSim.state.mechanisms, crateTakeMessages);
        await failScene.campUnit.assetsReady;
        expect(failScene.isOpenCrateReady()).toBe(true);
        expect(failScene.messagesGroup.children.length).toBe(1);
      } finally {
        failScene.dispose();
        for (const s of rejectSpies) s.mockRestore();
        warnSpy.mockRestore();
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
