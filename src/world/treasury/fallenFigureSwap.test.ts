import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { buildTreasuryUnit } from './index';
import { TREASURY_FALLEN_FIGURE_ID, TREASURY_FALLEN_FIGURE_REPLACES } from './fallenFigureAsset';

function makeFigureRoot(): { root: THREE.Group; geom: THREE.BufferGeometry } {
  const root = new THREE.Group();
  const geom = new THREE.BoxGeometry(0.2, 0.8, 0.2);
  const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
  root.add(mesh);
  return { root, geom };
}

function makeShellRoot(): THREE.Group {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()));
  return root;
}

function countMountedFigures(group: THREE.Group): number {
  let count = 0;
  for (const child of group.children) {
    if (child.name === `blender_asset_${TREASURY_FALLEN_FIGURE_ID}`) count += 1;
  }
  return count;
}

describe('treasury fallen figure keepCurrent atomic tier swap', () => {
  it('keeps the rough figure visible until film loads, then disposes the old figure cleanly with zero stand-in frames', async () => {
    const resolvers: Array<{ resolve: (o: THREE.Object3D) => void; reject: (e: Error) => void }> = [];
    const io: BlenderAssetIo = {
      loadGlb: (url) => {
        if (url.includes('fallen_figure')) {
          return new Promise<THREE.Object3D>((resolve, reject) => {
            resolvers.push({ resolve, reject });
          });
        }
        return Promise.resolve(makeShellRoot());
      },
      loadTexture: async () => new THREE.Texture(),
    };

    const unit = buildTreasuryUnit({ seed: 404, tier: 'rough', figureTier: 'rough', blenderAssets: io });
    const standIn = unit.group.getObjectByName(TREASURY_FALLEN_FIGURE_REPLACES)!;
    const rough = makeFigureRoot();
    const roughGeomDispose = vi.spyOn(rough.geom, 'dispose');
    resolvers[0].resolve(rough.root);
    expect(await unit.blenderReady).toBe(true);
    expect(standIn.visible).toBe(false);
    expect(countMountedFigures(unit.group)).toBe(1);

    // Switch to film with keepCurrent: true — rough stays visible, stand-in stays hidden while film loads
    const filmPending = unit.setFigureTier('film', { keepCurrent: true });
    expect(standIn.visible).toBe(false);
    expect(unit.getFallenFigureAsset()?.object).toBe(rough.root);
    expect(countMountedFigures(unit.group)).toBe(1);
    expect(roughGeomDispose).toHaveBeenCalledTimes(0);

    // Resolve film — rough is disposed and replaced atomically; never two figures, never stand-in visible
    const film = makeFigureRoot();
    resolvers[1].resolve(film.root);
    expect(await filmPending).toBe(true);
    expect(standIn.visible).toBe(false);
    expect(unit.getFallenFigureAsset()?.object).toBe(film.root);
    expect(countMountedFigures(unit.group)).toBe(1);
    expect(roughGeomDispose).toHaveBeenCalledTimes(1);

    unit.dispose();
  });

  it('never leaves two figures or exposes the stand-in when a second tier switch happens mid-load', async () => {
    const resolvers: Array<{ resolve: (o: THREE.Object3D) => void; reject: (e: Error) => void }> = [];
    const io: BlenderAssetIo = {
      loadGlb: (url) => {
        if (url.includes('fallen_figure')) {
          return new Promise<THREE.Object3D>((resolve, reject) => {
            resolvers.push({ resolve, reject });
          });
        }
        return Promise.resolve(makeShellRoot());
      },
      loadTexture: async () => new THREE.Texture(),
    };

    const unit = buildTreasuryUnit({ seed: 404, tier: 'rough', figureTier: 'rough', blenderAssets: io });
    const standIn = unit.group.getObjectByName(TREASURY_FALLEN_FIGURE_REPLACES)!;
    const rough = makeFigureRoot();
    resolvers[0].resolve(rough.root);
    await unit.blenderReady;

    // Start film upgrade, then switch right back to rough before film resolves
    const filmPending = unit.setFigureTier('film', { keepCurrent: true });
    const backToRough = unit.setFigureTier('rough', { keepCurrent: true });
    expect(await backToRough).toBe(true);
    expect(standIn.visible).toBe(false);
    expect(countMountedFigures(unit.group)).toBe(1);
    expect(unit.getFallenFigureAsset()?.object).toBe(rough.root);

    // Stale film load finishes late — must dispose itself without touching the mounted rough figure
    const staleFilm = makeFigureRoot();
    const staleDispose = vi.spyOn(staleFilm.geom, 'dispose');
    resolvers[1].resolve(staleFilm.root);
    expect(await filmPending).toBe(false);
    expect(staleDispose).toHaveBeenCalledTimes(1);
    expect(standIn.visible).toBe(false);
    expect(countMountedFigures(unit.group)).toBe(1);
    expect(unit.getFallenFigureAsset()?.object).toBe(rough.root);

    unit.dispose();
  });

  it('keeps the currently mounted figure visible when a keepCurrent upgrade fails to load', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const resolvers: Array<{ resolve: (o: THREE.Object3D) => void; reject: (e: Error) => void }> = [];
    const io: BlenderAssetIo = {
      loadGlb: (url) => {
        if (url.includes('fallen_figure')) {
          return new Promise<THREE.Object3D>((resolve, reject) => {
            resolvers.push({ resolve, reject });
          });
        }
        return Promise.resolve(makeShellRoot());
      },
      loadTexture: async () => new THREE.Texture(),
    };

    const unit = buildTreasuryUnit({ seed: 404, tier: 'rough', figureTier: 'rough', blenderAssets: io });
    const standIn = unit.group.getObjectByName(TREASURY_FALLEN_FIGURE_REPLACES)!;
    const rough = makeFigureRoot();
    const roughDispose = vi.spyOn(rough.geom, 'dispose');
    resolvers[0].resolve(rough.root);
    await unit.blenderReady;

    const failedFilm = unit.setFigureTier('film', { keepCurrent: true });
    resolvers[1].reject(new Error('network blip'));
    expect(await failedFilm).toBe(false);
    expect(standIn.visible).toBe(false);
    expect(countMountedFigures(unit.group)).toBe(1);
    expect(unit.getFallenFigureAsset()?.object).toBe(rough.root);
    expect(roughDispose).toHaveBeenCalledTimes(0);

    // Retry succeeds after failure
    const retryFilm = unit.setFigureTier('film', { keepCurrent: true });
    const film = makeFigureRoot();
    resolvers[2].resolve(film.root);
    expect(await retryFilm).toBe(true);
    expect(unit.getFallenFigureAsset()?.object).toBe(film.root);
    expect(roughDispose).toHaveBeenCalledTimes(1);

    unit.dispose();
    warn.mockRestore();
  });
});
