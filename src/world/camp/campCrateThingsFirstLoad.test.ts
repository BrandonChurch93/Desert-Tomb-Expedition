// The things that lie in the dig camp's open crate at the start, in live play (Ruling 538qd item 3a).
//
// The rule (Ruling 538pa, as 538qd reads it for a load): in live play nothing made in code is drawn in the place
// of a made file that has not come. The loading screen is up until the scene's `firstCampReady`; what the player
// sees on the first frame after it is the camp, and in the camp the open crate with the torch, the pry bar and the
// bronze sun disc in it. So the made file of each of the three must be asked for inside the camp's first load, the
// one the loading screen waits for.
//
// MEASURED Dec 22, 2026 on the built page (69th join a26c783b with 494po and 494pp, live play, rough, 640x360,
// nothing pressed): the torch and the pry bar were asked for at tick 0 and the made ones stood in the crate when
// the loading screen went (tick 34). `disc.glb` was asked for at tick 133 by the `pillars_treasury` section, and
// until tick 143..150 the five meshes of the disc made in code lay in the crate: 816 of 230,400 pixels flagged.
//
// What is under test: which made tools the scene asks for before `firstCampReady` resolves, and what then lies in
// the crate. The loader itself (src/hands/heroLoader.ts) is not under test: it is answered here at once, with a
// made model put in the place of the code-made meshes exactly as the loader does it (`upgradeToolRootWithHero`).
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as heroLoader from '../../hands/heroLoader';
import { HERO_TOOL_SPECS, upgradeToolRootWithHero, type HeroToolId, type HeroToolSpec, type LoadedHeroTool } from '../../hands/heroLoader';
import { ALL_TOOL_IDS, createToolSystemState, type ToolId } from '../../hands/tools';
import { BlockoutScene } from '../../scenes/blockout';

afterEach(() => {
  vi.restoreAllMocks();
});

const say = (line: string): void => console.log(`CAMPCRATE ${line}`);

/** A made model as the loader hands it over: one mesh, marked as built in Blender, not flagged. */
function madeModel(spec: HeroToolSpec): LoadedHeroTool {
  const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
  const material = new THREE.MeshStandardMaterial();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = `made_${spec.id}`;
  mesh.userData = { unit: 'hands', toolId: spec.id, builtBy: 'blender', heroTool: true, isStandIn: false, standin: false };
  const root = new THREE.Group();
  root.name = `hero_tool_${spec.id}`;
  root.add(mesh);
  return { spec, root, material, dispose: () => { geometry.dispose(); material.dispose(); } };
}

/** The loader, answered at once: every made tool asked for is put in the place of its code-made meshes. */
function answerTheLoaderAtOnce(): HeroToolId[][] {
  const asked: HeroToolId[][] = [];
  vi.spyOn(heroLoader, 'upgradeBlockoutToolsInBrowser').mockImplementation(async (toolMeshes, options = {}) => {
    const ids = options.toolIds ?? HERO_TOOL_SPECS.map((spec) => spec.id);
    asked.push([...ids]);
    const loaded: LoadedHeroTool[] = [];
    for (const id of ids) {
      const spec = HERO_TOOL_SPECS.find((s) => s.id === id);
      const root = toolMeshes.get(id as ToolId);
      if (!spec || !root) continue;
      const made = madeModel(spec);
      upgradeToolRootWithHero(root, made);
      loaded.push(made);
    }
    return loaded;
  });
  return asked;
}

/** The meshes made in code that the made file of `id` takes the place of, still under the tool's root. */
function codeMadeLeft(scene: BlockoutScene, id: ToolId): string[] {
  const spec = HERO_TOOL_SPECS.find((s) => s.id === id);
  const names = new Set(spec?.standInMeshNames ?? []);
  const left: string[] = [];
  scene.toolMeshes.get(id)?.traverse((obj) => {
    if (names.has(obj.name)) left.push(obj.name);
  });
  return left;
}

describe('the things in the dig camp\'s open crate are the made ones when the loading screen goes (Ruling 538qd item 3a)', () => {
  const start = createToolSystemState();
  const inCrate = ALL_TOOL_IDS.filter((id) => start.inventory[id].location === 'camp_crate');

  it('the crate holds the torch, the pry bar and the bronze sun disc at the start', () => {
    expect([...inCrate].sort()).toEqual(['disc', 'prybar', 'torch']);
  });

  it('live play: the made file of each of the three is asked for before the first load is over', async () => {
    const asked = answerTheLoaderAtOnce();
    const scene = new BlockoutScene(1922, 'rough', true);
    try {
      await scene.firstCampReady;
      const inFirstLoad = new Set(asked.flat());
      say(`asked for before the first load is over: ${asked.map((ids) => `[${ids.join(', ')}]`).join(' ')}`);
      const notAsked = inCrate.filter((id) => !inFirstLoad.has(id));
      expect(notAsked, `in the crate at the start, made file not asked for in the first load: ${notAsked.join(', ')}`).toEqual([]);
    } finally {
      scene.dispose();
    }
  });

  it('live play: when the first load is over nothing made in code lies in the crate', async () => {
    answerTheLoaderAtOnce();
    const scene = new BlockoutScene(1922, 'rough', true);
    try {
      await scene.firstCampReady;
      const left = inCrate.map((id) => ({ id, meshes: codeMadeLeft(scene, id) })).filter((row) => row.meshes.length > 0);
      for (const row of left) say(`${row.id}: ${row.meshes.length} code-made meshes still in the crate: ${row.meshes.join(', ')}`);
      // For the record, the scene's own count as `__DTE__.meshInventory()` reads it in the page. Not asserted on: the
      // torch's flame keeps its code-made shape here, because the loader's swap of it (`torch_flame.glb`) is not
      // played by this test.
      for (const row of scene.meshInventory()) {
        if (inCrate.some((id) => row.parentName === `tool_${id}`) && row.standInCount > 0) {
          say(`flagged row: ${row.parentName} ${row.resolvedPartId ?? row.rawLabel}: ${row.standInCount} of ${row.meshCount} flagged, ${row.visibleStandInCount} shown`);
        }
      }
      expect(left.map((row) => `${row.id}: ${row.meshes.join(', ')}`), 'code-made meshes left in the crate').toEqual([]);
    } finally {
      scene.dispose();
    }
  });

  it('not live (capture, film, tests): every made tool is asked for in one go, as before', async () => {
    const asked = answerTheLoaderAtOnce();
    const scene = new BlockoutScene(1922, 'rough', false);
    try {
      await scene.heroToolsReady;
      expect(asked.length).toBe(1);
      for (const id of inCrate) expect(asked[0]).toContain(id);
    } finally {
      scene.dispose();
    }
  });
});
