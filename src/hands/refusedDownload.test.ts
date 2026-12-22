import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSectionLoadRetry, type SectionLoadRetry } from '../core/sectionLoadRetry';
import { ensureHeroToolUpgradedInBrowser, upgradeBlockoutToolsInBrowser } from './heroLoader';
import { buildBronzeKey, buildExplorerHand, buildGoldMask, buildTorchHolderMesh, buildPitchTorch, buildPryBar, buildSunDisc } from './models';
import { upgradeTorchHoldersInBrowser } from './torchHolderLoader';
import type { ToolId } from '../walk/state-table';

afterEach(() => {
  setSectionLoadRetry(null);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

/** Count drawn meshes/points/sprites and drawn flagged stand-in meshes under `root`. */
function countDrawn(root: THREE.Object3D): { total: number; drawn: number; flaggedDrawn: number } {
  let total = 0;
  let drawn = 0;
  let flaggedDrawn = 0;
  root.traverse((obj) => {
    const o = obj as THREE.Mesh;
    if (!o.isMesh && !(obj as THREE.Points).isPoints && !(obj as THREE.Sprite).isSprite) return;
    total += 1;
    for (let p: THREE.Object3D | null = obj; p; p = p.parent) {
      if (!p.visible) return;
    }
    drawn += 1;
    if (obj.userData?.isStandIn === true || obj.userData?.standin === true) {
      flaggedDrawn += 1;
    }
  });
  return { total, drawn, flaggedDrawn };
}

/** Stub GLTFLoader and TextureLoader so every asset read fails with a refused error and is counted. */
function refuseAssetLoaders(): { glbUrls: string[]; texUrls: string[] } {
  const glbUrls: string[] = [];
  const texUrls: string[] = [];
  vi.spyOn(GLTFLoader.prototype, 'load').mockImplementation(function (
    url: string,
    _onLoad,
    _onProgress,
    onError,
  ) {
    glbUrls.push(url);
    onError?.(new TypeError(`refused: ${url}`));
  });
  vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(function (
    url: string,
    _onLoad,
    _onProgress,
    onError,
  ) {
    texUrls.push(url);
    onError?.(new TypeError(`refused: ${url}`));
    return new THREE.Texture();
  });
  return { glbUrls, texUrls };
}

function makeControlledRetry(): {
  rule: SectionLoadRetry;
  waits: number[];
  failedSections: string[];
  advance: (steps?: number) => Promise<void>;
  stop: () => void;
} {
  let alive = true;
  const waits: number[] = [];
  const failedSections: string[] = [];
  const pendingSleeps: Array<() => void> = [];
  const rule: SectionLoadRetry = {
    sleep: (ms) =>
      new Promise<void>((resolve) => {
        waits.push(ms);
        pendingSleeps.push(resolve);
      }),
    keepGoing: () => alive,
    onFailed: (section) => {
      failedSections.push(section);
    },
  };
  return {
    rule,
    waits,
    failedSections,
    advance: async (steps = 1) => {
      for (let i = 0; i < steps; i++) {
        await tick();
        const batch = pendingSleeps.splice(0, pendingSleeps.length);
        for (const fn of batch) fn();
        await tick();
      }
    },
    stop: () => {
      alive = false;
      const batch = pendingSleeps.splice(0, pendingSleeps.length);
      for (const fn of batch) fn();
    },
  };
}

describe('Hands refused-download hold & retry (Ruling 538pa)', () => {
  it('heroLoader: with no retry rule (capture/film/tests), asks once and keeps stand-in meshes', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('window', {});
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('refused');
    });
    const { glbUrls } = refuseAssetLoaders();

    const torch = buildPitchTorch({ seed: 1 });
    const prybar = buildPryBar({ seed: 1 });
    const disc = buildSunDisc({ seed: 1 });
    const map = new Map<ToolId, THREE.Object3D>([
      ['torch', torch.root],
      ['prybar', prybar.root],
      ['disc', disc.root],
    ]);

    const loaded = await upgradeBlockoutToolsInBrowser(map, { toolIds: ['torch', 'prybar', 'disc'] });
    expect(loaded).toEqual([]);
    expect(glbUrls.filter((u) => u.includes('prybar.glb')).length).toBe(1);
    expect(countDrawn(prybar.root).flaggedDrawn).toBeGreaterThan(0);

    torch.dispose();
    prybar.dispose();
    disc.dispose();
  });

  it('heroLoader: in live play (sectionLoadRetry set), retries without end, keeps promise open, draws 0 flagged meshes, and never toggles PointLight.visible', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('window', {});
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('refused');
    });
    const { glbUrls } = refuseAssetLoaders();
    const ctrl = makeControlledRetry();
    setSectionLoadRetry(ctrl.rule);

    const torch = buildPitchTorch({ seed: 1 });
    const prybar = buildPryBar({ seed: 1 });
    const disc = buildSunDisc({ seed: 1 });
    const lightBefore = torch.light.visible;
    const map = new Map<ToolId, THREE.Object3D>([
      ['torch', torch.root],
      ['prybar', prybar.root],
      ['disc', disc.root],
    ]);

    let settled = false;
    const p = upgradeBlockoutToolsInBrowser(map, { toolIds: ['torch', 'prybar', 'disc'] }).then(
      () => {
        settled = true;
      },
      () => {
        settled = true;
      },
    );

    await ctrl.advance(4);

    expect(settled).toBe(false);
    expect(glbUrls.filter((u) => u.includes('torch.glb')).length).toBeGreaterThanOrEqual(4);
    expect(glbUrls.filter((u) => u.includes('prybar.glb')).length).toBeGreaterThanOrEqual(4);
    expect(glbUrls.filter((u) => u.includes('disc.glb')).length).toBeGreaterThanOrEqual(4);
    expect(ctrl.waits.slice(0, 3)).toEqual([1000, 1000, 1000]);
    expect(ctrl.waits).toContain(2000);
    expect(ctrl.waits).toContain(4000);
    expect(torch.light.visible).toBe(lightBefore);

    // Lazy tool (e.g. burial mask) hides stand-in meshes immediately while retrying
    const mask = buildGoldMask({ seed: 1 });
    ensureHeroToolUpgradedInBrowser('mask', mask.root);
    await ctrl.advance(2);
    expect(countDrawn(mask.root).flaggedDrawn).toBe(0);
    expect(glbUrls.filter((u) => u.includes('mask.glb')).length).toBeGreaterThanOrEqual(2);

    ctrl.stop();
    await p;
    torch.dispose();
    prybar.dispose();
    disc.dispose();
    mask.dispose();
  });

  it('models.ts (MPFB hands): in live play, retries without end (re-asking maps + GLB), keeps mpfbReady open, and draws 0 flagged hand meshes', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('window', {});
    const { glbUrls, texUrls } = refuseAssetLoaders();
    const ctrl = makeControlledRetry();
    setSectionLoadRetry(ctrl.rule);

    const hand = buildExplorerHand({ seed: 1, side: 'left', deferMpfbLoad: true });
    let settled = false;
    const p = hand.startMpfbLoad!().then(
      () => {
        settled = true;
      },
      () => {
        settled = true;
      },
    );

    await ctrl.advance(3);

    expect(settled).toBe(false);
    expect(glbUrls.filter((u) => u.includes('hand_left.glb')).length).toBeGreaterThanOrEqual(3);
    expect(texUrls.filter((u) => u.includes('hands_albedo')).length).toBeGreaterThanOrEqual(3);
    expect(countDrawn(hand.root).flaggedDrawn).toBe(0);

    ctrl.stop();
    await p;
    hand.dispose();
  });

  it('torchHolderLoader: in live play, retries without end, keeps promise open, and draws 0 flagged holder meshes', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('window', {});
    const { glbUrls } = refuseAssetLoaders();
    const ctrl = makeControlledRetry();
    setSectionLoadRetry(ctrl.rule);

    const holder = buildTorchHolderMesh({ seed: 1, variant: 'wall' });
    let settled = false;
    const p = upgradeTorchHoldersInBrowser([holder]).then(
      () => {
        settled = true;
      },
      () => {
        settled = true;
      },
    );

    await ctrl.advance(3);

    expect(settled).toBe(false);
    expect(glbUrls.filter((u) => u.includes('torch_holder_wall.glb')).length).toBeGreaterThanOrEqual(3);
    expect(countDrawn(holder.root).flaggedDrawn).toBe(0);

    ctrl.stop();
    await p;
    holder.dispose();
  });

  it('Ruling 538pz Part B: refused tomb key download retries with every gap <= 10_000 ms and draws 0 flagged key meshes', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('window', {});
    const { glbUrls } = refuseAssetLoaders();
    const ctrl = makeControlledRetry();
    setSectionLoadRetry(ctrl.rule);

    const key = buildBronzeKey({ seed: 1 });
    const map = new Map<ToolId, THREE.Object3D>([['key', key.root]]);
    let settled = false;
    const p = upgradeBlockoutToolsInBrowser(map, { toolIds: ['key'] }).then(
      () => {
        settled = true;
      },
      () => {
        settled = true;
      },
    );

    await ctrl.advance(8);

    expect(settled).toBe(false);
    expect(glbUrls.filter((u) => u.includes('tomb_key.glb')).length).toBeGreaterThanOrEqual(8);
    expect(countDrawn(key.root).flaggedDrawn).toBe(0);
    expect(ctrl.waits.length).toBeGreaterThanOrEqual(8);
    for (const ms of ctrl.waits) {
      expect(ms).toBeLessThanOrEqual(10_000);
    }
    expect(Math.max(...ctrl.waits)).toBe(10_000);

    ctrl.stop();
    await p;
    key.dispose();
  });
});
