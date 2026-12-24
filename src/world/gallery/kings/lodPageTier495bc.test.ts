// Order 495bc (Ruling 538yy): the kings' table starts from the page's tier.
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { kingLodTierFromPage } from './lod';

const far = (): THREE.PerspectiveCamera => {
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 0, 100);
  camera.updateMatrixWorld(true);
  return camera;
};

/** A fresh copy of the table, as a page whose address ends in `search` loads it, with one king 100 m from the eye. */
async function tableOnPage(search: string | null) {
  vi.resetModules();
  if (search === null) vi.unstubAllGlobals();
  else vi.stubGlobal('window', { location: { search } });
  const lod = await import('./lod');
  const fullGeom = new THREE.BufferGeometry();
  const lowGeom = new THREE.BufferGeometry();
  const mesh = new THREE.Mesh(fullGeom, new THREE.MeshBasicMaterial());
  lod.registerKingLod({ id: 'k', mesh, fullGeom, lowGeom, worldCenter: [0, 0, 0], switchToLowM: 11.5, switchToFullM: 10 });
  lod.updateKingLods(far());
  return { row: lod.getKingLodSnapshot()[0], wearsFull: mesh.geometry === fullGeom, lod, mesh, lowGeom };
}

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('the tier the kings\' table starts from', () => {
  it('is the page\'s tier on a film or a preview page', () => {
    expect(kingLodTierFromPage('?mode=capture&tier=film&scene=blockout')).toBe('film');
    expect(kingLodTierFromPage('?tier=preview')).toBe('preview');
  });

  it('is rough everywhere else: no tier named, rough, the light kings\' page, a name not known, no page', () => {
    expect(kingLodTierFromPage('')).toBe('rough');
    expect(kingLodTierFromPage('?scene=blockout')).toBe('rough');
    expect(kingLodTierFromPage('?tier=rough')).toBe('rough');
    expect(kingLodTierFromPage('?tier=')).toBe('rough');
    expect(kingLodTierFromPage('?tier=light')).toBe('rough');
    expect(kingLodTierFromPage('?tier=FILM')).toBe('rough');
    expect(kingLodTierFromPage('?tier=other')).toBe('rough');
    expect(kingLodTierFromPage(null)).toBe('rough');
    expect(kingLodTierFromPage()).toBe('rough');
  });

  it('a film page: the table reads film, and a king far from the eye keeps the full model', async () => {
    const t = await tableOnPage('?mode=capture&tier=film&scene=blockout');
    expect(t.row.tier).toBe('film');
    expect(t.row.mode).toBe('auto');
    expect(t.row.isLow).toBe(false);
    expect(t.wearsFull).toBe(true);
  });

  it('a preview page: the same', async () => {
    const t = await tableOnPage('?tier=preview');
    expect(t.row.tier).toBe('preview');
    expect(t.wearsFull).toBe(true);
  });

  it('a playable page and a page with no address: the table reads rough and auto, and the far king goes lighter, as before', async () => {
    for (const search of ['', '?scene=blockout', '?tier=light', null]) {
      const t = await tableOnPage(search);
      expect(t.row.tier).toBe('rough');
      expect(t.row.mode).toBe('auto');
      expect(t.row.isLow).toBe(true);
      expect(t.mesh.geometry).toBe(t.lowGeom);
    }
  });

  it('a view that names the tier itself still decides: rough told to a film page switches by distance again', async () => {
    const t = await tableOnPage('?tier=film');
    t.lod.setKingLodTier('rough');
    t.lod.updateKingLods(far());
    expect(t.lod.getKingLodSnapshot()[0].isLow).toBe(true);
  });
});
