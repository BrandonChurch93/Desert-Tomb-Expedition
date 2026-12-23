// Job 494wt / Ruling 538uh (& 538ui):
// Every hand-taken / waist-worn item that arrives after start-up loading (mask, jewel, key, satchel, belt)
// has its shading program built and its PBR maps uploaded before the first frame it is drawn in the hand
// (or revealed on the waist), never on the frame of the pick-up:
//   -> 0 programs built and 0 maps uploaded on the first frame after pick-up / reveal.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { isDeepInteriorWarmupObject } from '../scene/lightCulling';
import { EngineWarmupQueue, type WarmupRendererLike } from '../scene/roomWarmup';
import {
  HERO_TOOL_SPECS,
  upgradeToolRootWithHero,
  type HeroToolId,
  type LoadedHeroTool,
} from './heroLoader';
import { buildBronzeKey, buildGoldMask } from './models';
import { mountWaistGearInBrowser } from './waistGear';

vi.mock('./holsterLoader', () => ({
  loadBeltLoopAsset: vi.fn(async () => {
    const root = new THREE.Group();
    root.name = 'belt_prybar_loop';
    const albedo = new THREE.Texture();
    const normal = new THREE.Texture();
    const orm = new THREE.Texture();
    albedo.name = 'belt_albedo';
    normal.name = 'belt_normal';
    orm.name = 'belt_orm';
    const mat = new THREE.MeshStandardMaterial({
      name: 'belt_loop_mat',
      map: albedo,
      normalMap: normal,
      roughnessMap: orm,
      metalnessMap: orm,
      aoMap: orm,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), mat);
    mesh.name = 'belt_loop_mesh';
    root.add(mesh);
    return {
      root,
      partId: 'hands.belt-with-a-loop-for-the-pry-bar',
      dispose: () => {
        mesh.geometry.dispose();
        mat.dispose();
        albedo.dispose();
        normal.dispose();
        orm.dispose();
      },
    };
  }),
}));

vi.mock('./satchelLoader', () => ({
  loadCanvasSatchelAsset: vi.fn(async () => {
    const root = new THREE.Group();
    root.name = 'canvas_satchel';
    const albedo = new THREE.Texture();
    const normal = new THREE.Texture();
    const orm = new THREE.Texture();
    albedo.name = 'satchel_albedo';
    normal.name = 'satchel_normal';
    orm.name = 'satchel_orm';
    const mat = new THREE.MeshStandardMaterial({
      name: 'canvas_satchel_mat',
      map: albedo,
      normalMap: normal,
      roughnessMap: orm,
      metalnessMap: orm,
      aoMap: orm,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), mat);
    mesh.name = 'canvas_satchel_mesh';
    root.add(mesh);
    return {
      root,
      partId: 'hands.canvas-satchel',
      dispose: () => {
        mesh.geometry.dispose();
        mat.dispose();
        albedo.dispose();
        normal.dispose();
        orm.dispose();
      },
    };
  }),
}));

function makeFakeHeroTool(id: HeroToolId): LoadedHeroTool {
  const spec = HERO_TOOL_SPECS.find((s) => s.id === id)!;
  const root = new THREE.Group();
  root.name = `hero_tool_${id}`;
  const albedo = new THREE.Texture();
  const normal = new THREE.Texture();
  const orm = new THREE.Texture();
  albedo.name = `${id}_albedo`;
  normal.name = `${id}_normal`;
  orm.name = `${id}_orm`;
  const mat = new THREE.MeshStandardMaterial({
    name: `hero_${id}_mat`,
    map: albedo,
    normalMap: normal,
    roughnessMap: orm,
    metalnessMap: orm,
    aoMap: orm,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), mat);
  mesh.name = `hero_${id}_mesh`;
  mesh.userData = { builtBy: 'glb', heroTool: true, isStandIn: false, standin: false };
  root.add(mesh);
  return {
    spec,
    root,
    material: mat,
    dispose: () => {
      mesh.geometry.dispose();
      mat.dispose();
      albedo.dispose();
      normal.dispose();
      orm.dispose();
    },
  };
}

function createTrackingRenderer() {
  const compiledPrograms = new Set<string>();
  const uploadedTextures = new Set<THREE.Texture>();
  let target: THREE.WebGLRenderTarget | null = null;

  const uploadMaterialTextures = (mat: THREE.Material): number => {
    const m = mat as THREE.MeshStandardMaterial;
    const maps = [m.map, m.normalMap, m.roughnessMap, m.metalnessMap, m.aoMap, m.emissiveMap];
    let newlyUploaded = 0;
    for (const tex of maps) {
      if (tex && !uploadedTextures.has(tex)) {
        uploadedTextures.add(tex);
        newlyUploaded++;
      }
    }
    return newlyUploaded;
  };

  const drawSceneFrame = (scene: THREE.Object3D, camera: THREE.Camera) => {
    let programsBuilt = 0;
    let mapsUploaded = 0;
    scene.traverseVisible((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      if (!mesh.layers.test(camera.layers)) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const key = `${mat.type}:${mat.uuid}`;
        if (!compiledPrograms.has(key)) {
          compiledPrograms.add(key);
          programsBuilt++;
        }
        mapsUploaded += uploadMaterialTextures(mat);
      }
    });
    return { programsBuilt, mapsUploaded };
  };

  const renderer: WarmupRendererLike & {
    drawSceneFrame: (scene: THREE.Object3D, camera: THREE.Camera) => { programsBuilt: number; mapsUploaded: number };
    compiledPrograms: Set<string>;
    uploadedTextures: Set<THREE.Texture>;
  } = {
    compiledPrograms,
    uploadedTextures,
    drawSceneFrame,
    compile: () => new Set(),
    compileAsync: async (obj: THREE.Object3D) => {
      obj.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          compiledPrograms.add(`${mat.type}:${mat.uuid}`);
        }
      });
      return obj;
    },
    initTexture: (texture: THREE.Texture) => {
      uploadedTextures.add(texture);
    },
    getRenderTarget: () => target,
    setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
      target = t;
    },
    render: (scene: THREE.Object3D, camera: THREE.Camera) => {
      drawSceneFrame(scene, camera);
    },
    shadowMap: { autoUpdate: true },
    xr: { enabled: false },
  };

  return renderer;
}

const queueFrameCounter = new WeakMap<EngineWarmupQueue, number>();

async function drainWarmupQueue(
  queue: EngineWarmupQueue,
  renderer: WarmupRendererLike,
  scene: THREE.Scene,
  camera: THREE.Camera,
): Promise<void> {
  let token = queueFrameCounter.get(queue) ?? 1;
  for (let i = 0; i < 20; i++) {
    queue.stepFrame({
      frameToken: token++,
      renderer,
      scene,
      camera,
      worldRoot: scene,
      activeRoomSlots: [],
      allowMainTargetFallback: true,
    });
    await new Promise((r) => setTimeout(r, 0));
    if (queue.getStats().idle) break;
  }
  queueFrameCounter.set(queue, token);
}

const blockoutCoreSrc = readFileSync(resolve(process.cwd(), 'src/scenes/blockoutCore.ts'), 'utf8');

describe('Job 494wt / Ruling 538uh (& 538ui): pre-pickup warm-up for mask, jewel, key, satchel, belt', () => {
  it('1. mask: warms under burial loading before burial reveal (and before first refused press); 0 programs built and 0 maps uploaded on first frame after lift', async () => {
    // Verify blockoutCore.ts warms tool_mask before revealing burialUnit (before any first refused press under 538ui)
    const burialStart = blockoutCoreSrc.indexOf("case 'burial':");
    const burialEnd = blockoutCoreSrc.indexOf("case 'escape':", burialStart);
    const burialBlock = blockoutCoreSrc.slice(burialStart, burialEnd);
    const maskWarmIdx = burialBlock.indexOf("this.prepareGroupTree(this.toolMeshes.get('mask'))");
    const burialShowIdx = burialBlock.indexOf('this.prepareAndShowGroupTree(this.burialUnit?.group)');
    expect(maskWarmIdx).toBeGreaterThan(-1);
    expect(burialShowIdx).toBeGreaterThan(maskWarmIdx);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 100);
    const maskAsset = buildGoldMask({ seed: 42 });
    maskAsset.root.name = 'tool_mask';
    maskAsset.root.visible = false; // hidden while on sarcophagus
    scene.add(maskAsset.root);

    const loaded = makeFakeHeroTool('mask');
    upgradeToolRootWithHero(maskAsset.root, loaded);
    expect(isDeepInteriorWarmupObject(maskAsset.root)).toBe(true);

    const renderer = createTrackingRenderer();
    const queue = new EngineWarmupQueue();
    const done = queue.enqueueDeferredObject(maskAsset.root, { passes: [{ batchSize: 4 }] });
    await drainWarmupQueue(queue, renderer, scene, camera);
    await done;

    // Mask stays hidden until lift, yet its shading program & all 3 PBR maps are already warm
    expect(maskAsset.root.visible).toBe(false);
    expect(renderer.compiledPrograms.size).toBeGreaterThan(0);
    expect(renderer.uploadedTextures.size).toBe(3);

    // First frame after lift_mask (mounted in hand, visible = true): 0 programs built, 0 maps uploaded
    maskAsset.root.visible = true;
    const firstFrame = renderer.drawSceneFrame(scene, camera);
    expect(firstFrame.programsBuilt).toBe(0);
    expect(firstFrame.mapsUploaded).toBe(0);

    loaded.dispose();
    maskAsset.dispose();
  });

  it('2. jewel: warms under pillars_treasury loading; 0 programs built and 0 maps uploaded on first frame after pick-up', async () => {
    const ptStart = blockoutCoreSrc.indexOf("case 'pillars_treasury':");
    const ptEnd = blockoutCoreSrc.indexOf("case 'bridge_keyroom':", ptStart);
    const ptBlock = blockoutCoreSrc.slice(ptStart, ptEnd);
    expect(ptBlock).toContain("this.prepareGroupTree(this.heroToolMeshes.get('jewel'))");

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 100);
    const jewelRoot = new THREE.Group();
    jewelRoot.name = 'tool_jewel';
    jewelRoot.visible = false;
    scene.add(jewelRoot);

    const loaded = makeFakeHeroTool('jewel');
    upgradeToolRootWithHero(jewelRoot, loaded);

    const renderer = createTrackingRenderer();
    const queue = new EngineWarmupQueue();
    const done = queue.enqueueDeferredObject(jewelRoot, { passes: [{ batchSize: 4 }] });
    await drainWarmupQueue(queue, renderer, scene, camera);
    await done;

    expect(jewelRoot.visible).toBe(false);
    expect(renderer.compiledPrograms.size).toBeGreaterThan(0);
    expect(renderer.uploadedTextures.size).toBe(3);

    // First frame after take_treasury_jewel: 0 programs built, 0 maps uploaded
    jewelRoot.visible = true;
    const firstFrame = renderer.drawSceneFrame(scene, camera);
    expect(firstFrame.programsBuilt).toBe(0);
    expect(firstFrame.mapsUploaded).toBe(0);

    loaded.dispose();
  });

  it('3. key: warms under bridge_keyroom loading; 0 programs built and 0 maps uploaded on first frame after pick-up', async () => {
    const bkStart = blockoutCoreSrc.indexOf("case 'bridge_keyroom':");
    const bkEnd = blockoutCoreSrc.indexOf("case 'gallery_hall':", bkStart);
    const bkBlock = blockoutCoreSrc.slice(bkStart, bkEnd);
    expect(bkBlock).toContain("this.prepareGroupTree(this.toolMeshes.get('key'))");

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 100);
    const keyAsset = buildBronzeKey({ seed: 42 });
    keyAsset.root.name = 'tool_key';
    keyAsset.root.visible = false;
    scene.add(keyAsset.root);

    const loaded = makeFakeHeroTool('key');
    upgradeToolRootWithHero(keyAsset.root, loaded);
    expect(isDeepInteriorWarmupObject(keyAsset.root)).toBe(true);

    const renderer = createTrackingRenderer();
    const queue = new EngineWarmupQueue();
    const done = queue.enqueueDeferredObject(keyAsset.root, { passes: [{ batchSize: 4 }] });
    await drainWarmupQueue(queue, renderer, scene, camera);
    await done;

    expect(keyAsset.root.visible).toBe(false);
    expect(renderer.compiledPrograms.size).toBeGreaterThan(0);
    expect(renderer.uploadedTextures.size).toBe(3);

    // First frame after take_key: 0 programs built, 0 maps uploaded
    keyAsset.root.visible = true;
    const firstFrame = renderer.drawSceneFrame(scene, camera);
    expect(firstFrame.programsBuilt).toBe(0);
    expect(firstFrame.mapsUploaded).toBe(0);

    loaded.dispose();
    keyAsset.dispose();
  });

  it('4. satchel: warms in slices out of sight after loading has gone; 0 programs built and 0 maps uploaded on first drawn frame', async () => {
    expect(blockoutCoreSrc).toContain(
      'mountWaistGearInBrowser(this.waistGearGroup, this.handsPair.root, () => this.disposed, this.prepareDeferredObject)',
    );

    const prevWindow = (globalThis as { window?: unknown }).window;
    const prevFetch = globalThis.fetch;
    (globalThis as { window?: unknown }).window = {};
    globalThis.fetch = (async () => new Response()) as typeof fetch;

    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 100);
      const waistGroup = new THREE.Group();
      const handsRoot = new THREE.Group();
      scene.add(waistGroup);

      const renderer = createTrackingRenderer();
      const queue = new EngineWarmupQueue();
      const visibleDuringPrepare: Record<string, boolean> = {};

      const mountP = mountWaistGearInBrowser(waistGroup, handsRoot, () => false, async (obj) => {
        visibleDuringPrepare[obj.name] = obj.visible;
        const p = queue.enqueueDeferredObject(obj, { passes: [{ batchSize: 1 }] });
        await drainWarmupQueue(queue, renderer, scene, camera);
        await p;
      });
      const handle = await mountP;

      const satchel = waistGroup.getObjectByName('canvas_satchel')!;
      expect(satchel).toBeDefined();
      expect(visibleDuringPrepare.canvas_satchel).toBe(false);
      expect(satchel.visible).toBe(true);

      // First drawn frame after reveal: 0 programs built, 0 maps uploaded
      const firstFrame = renderer.drawSceneFrame(scene, camera);
      expect(firstFrame.programsBuilt).toBe(0);
      expect(firstFrame.mapsUploaded).toBe(0);

      handle?.dispose();
    } finally {
      (globalThis as { window?: unknown }).window = prevWindow;
      globalThis.fetch = prevFetch;
    }
  });

  it('5. belt: warms in slices out of sight after loading has gone; 0 programs built and 0 maps uploaded on first drawn frame', async () => {
    const prevWindow = (globalThis as { window?: unknown }).window;
    const prevFetch = globalThis.fetch;
    (globalThis as { window?: unknown }).window = {};
    globalThis.fetch = (async () => new Response()) as typeof fetch;

    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 100);
      const waistGroup = new THREE.Group();
      const handsRoot = new THREE.Group();
      scene.add(waistGroup);

      const renderer = createTrackingRenderer();
      const queue = new EngineWarmupQueue();
      const visibleDuringPrepare: Record<string, boolean> = {};

      const mountP = mountWaistGearInBrowser(waistGroup, handsRoot, () => false, async (obj) => {
        visibleDuringPrepare[obj.name] = obj.visible;
        const p = queue.enqueueDeferredObject(obj, { passes: [{ batchSize: 1 }] });
        await drainWarmupQueue(queue, renderer, scene, camera);
        await p;
      });
      const handle = await mountP;

      const belt = waistGroup.getObjectByName('belt_prybar_loop')!;
      expect(belt).toBeDefined();
      expect(visibleDuringPrepare.belt_prybar_loop).toBe(false);
      expect(belt.visible).toBe(true);

      // First drawn frame after reveal: 0 programs built, 0 maps uploaded
      const firstFrame = renderer.drawSceneFrame(scene, camera);
      expect(firstFrame.programsBuilt).toBe(0);
      expect(firstFrame.mapsUploaded).toBe(0);

      handle?.dispose();
    } finally {
      (globalThis as { window?: unknown }).window = prevWindow;
      globalThis.fetch = prevFetch;
    }
  });
});
