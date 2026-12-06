import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { buildTreasuryUnit } from './index';
import { attachBlenderAsset, HALL_PILLARS_ASSET, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

function fixture() {
  const reads: string[] = [], maps: THREE.Texture[] = [], geos: THREE.BufferGeometry[] = [];
  const glbs: string[] = [];
  const io: BlenderAssetIo = {
    loadGlb: async url => {
      glbs.push(url);
      const g = new THREE.BoxGeometry(); geos.push(g); vi.spyOn(g, 'dispose');
      return new THREE.Mesh(g, new THREE.MeshBasicMaterial());
    },
    loadTexture: async url => {
      reads.push(url);
      const tex = new THREE.Texture(); maps.push(tex); tex.name = url; vi.spyOn(tex, 'dispose'); return tex;
    },
  };
  return {io, reads, maps, geos, glbs};
}

describe('treasury shell detail, ownership and fallback', () => {
  it('only reads small maps in play; switches without reloading geometry, and preview shares full detail with film', async () => {
    const f = fixture();
    const u = buildTreasuryUnit({seed: 404, blenderAssets: f.io, figureTier: false});
    expect(await u.blenderReady).toBe(true);
    expect(f.reads).toEqual(['albedo','normal','orm'].map(k => '/assets/pillars_treasury/treasury_rough_'+k+'.png'));
    const a = u.getBlenderAsset()!, m = a.material;
    const dimensions = () => [m.map!,m.normalMap!,m.roughnessMap!].map(t => {
      const p=readFileSync(resolve(process.cwd(),'public',t.name.slice(1)));return [p.readUInt32BE(16),p.readUInt32BE(20)];
    });
    expect(dimensions()).toEqual([[1024,1024],[512,512],[256,256]]);
    expect(await u.setShellTier('preview')).toBe(true);
    expect(await u.setShellTier('film')).toBe(true); expect(f.reads.length).toBe(6);
    expect(dimensions()).toEqual([[2048,2048],[2048,2048],[2048,2048]]);
    expect(u.getBlenderAsset()!.object).toBe(a.object);expect(f.glbs).toHaveLength(1);
    expect(m.map!.colorSpace).toBe(THREE.SRGBColorSpace);expect(m.normalMap!.colorSpace).toBe(THREE.NoColorSpace);
    expect(m.map!.flipY).toBe(false);expect(m.normalMap!.anisotropy).toBe(8);
    expect(m.aoMap).toBe(m.roughnessMap);expect(m.metalnessMap).toBe(m.roughnessMap);
    expect(await u.setShellTier('rough')).toBe(true);expect(f.reads).toHaveLength(9);
    u.dispose();u.dispose();for(const t of f.maps)expect(t.dispose).toHaveBeenCalledTimes(1);
    expect(f.geos[0].dispose).toHaveBeenCalledTimes(1);
    const h=fixture();const hall=await attachBlenderAsset(new THREE.Group(),HALL_PILLARS_ASSET,h.io);
    expect(h.reads).toEqual([HALL_PILLARS_ASSET.albedo,HALL_PILLARS_ASSET.normal,HALL_PILLARS_ASSET.orm]);hall!.dispose();
  });
  it('cancels a pending film switch when play is requested again, keeping its current maps', async () => {
    const f=fixture();let unblock!:()=>void;
    const u=buildTreasuryUnit({figureTier:false,blenderAssets:{...f.io,loadTexture:async url=>{
      if(url.endsWith('/treasury_normal.png'))await new Promise<void>(r=>{unblock=r;});
      return f.io.loadTexture(url);
    }}});
    expect(await u.blenderReady).toBe(true);
    const asset=u.getBlenderAsset()!,keep=asset.material.map!;
    const pending=u.setShellTier('film');
    expect(await u.setShellTier('rough')).toBe(true);unblock();expect(await pending).toBe(false);
    expect(asset.material.map).toBe(keep);expect(keep.dispose).not.toHaveBeenCalled();
    expect(f.reads).toHaveLength(6);expect(f.glbs).toHaveLength(1);
    u.dispose();for(const t of f.maps)expect(t.dispose).toHaveBeenCalledTimes(1);
  });
  it('releases successful siblings on a partial initial failure, showing the fallback wall', async () => {
    const f=fixture(), u=buildTreasuryUnit({figureTier:false,blenderAssets:{...f.io,loadTexture: url =>
      url.endsWith('_normal.png') ? Promise.reject(new Error('missing normal')) : f.io.loadTexture(url)}});
    expect(await u.blenderReady).toBe(false);expect(u.getBlenderAsset()).toBeNull();
    expect(u.group.getObjectByName('treasury_walls_limestone')!.visible).toBe(true);
    expect(f.maps).toHaveLength(2);for(const t of f.maps)expect(t.dispose).toHaveBeenCalledTimes(1);
    expect(f.geos[0].dispose).toHaveBeenCalledTimes(1);u.dispose();
  });
  it('keeps installed maps on a failed upgrade and discards a late upgrade after disposal', async () => {
    const f=fixture();let fail=true;let release!:()=>void;
    const u=buildTreasuryUnit({figureTier:false,blenderAssets:{...f.io,loadTexture:async url=>{
      if(url.endsWith('/treasury_normal.png')) {
        if(fail)throw Error('missing normal');
        await new Promise<void>(r=>{release=r;});
      }
      return f.io.loadTexture(url);
    }}});
    expect(await u.blenderReady).toBe(true);const original=u.getBlenderAsset()!.material.map;
    expect(await u.setShellTier('film')).toBe(false);expect(u.getBlenderAsset()!.material.map).toBe(original);
    expect(u.group.getObjectByName('treasury_walls_limestone')!.visible).toBe(false);
    fail=false;const late=u.setShellTier('film');await Promise.resolve();
    u.dispose();release();expect(await late).toBe(false);
    for(const t of f.maps)expect(t.dispose).toHaveBeenCalledTimes(1);
    expect(u.group.getObjectByName('blender_asset_treasury')).toBeUndefined();
  });
});
