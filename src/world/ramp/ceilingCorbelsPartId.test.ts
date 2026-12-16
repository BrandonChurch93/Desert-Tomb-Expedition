import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  isDrawnAsStandIn,
  isPartStandIn,
  resolveObjectPartId,
  syncStandInFlags,
} from '../../parts/register';

describe('Entry Ramp ceiling corbels partId registration (Ruling 538ce)', () => {
  const PART_ID = 'ramp.flat-stone-ceiling-of-the-ramp';

  it('registers ceiling_corbels.glb and corbels_albedo.webp as built under unit ramp in parts/PARTS.json', () => {
    const partsJson = JSON.parse(readFileSync(resolve('parts/PARTS.json'), 'utf8')) as {
      units: { ramp: { parts: Array<{ id: string; state: string; files?: Array<{ path: string }> }> } };
    };
    const row = partsJson.units.ramp.parts.find((p) => p.id === PART_ID);
    expect(row).toBeDefined();
    expect(row?.state).toBe('built');
    const paths = (row?.files ?? []).map((f) => f.path);
    expect(paths).toContain('public/assets/ramp/ceiling_corbels.glb');
    expect(paths).toContain('public/assets/ramp/maps/corbels_albedo.webp');
    expect(isPartStandIn(PART_ID)).toBe(false);
  });

  it('resolves ramp_ceiling_corbels and ramp_ceiling_corbels_merged as built (non-stand-in) meshes', () => {
    const group = new THREE.Group();
    group.name = 'ramp_ceiling_corbels';
    group.userData = { unit: 'ramp', areaId: '3', baked: true, partId: PART_ID };

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));

    const tex = new THREE.Texture();
    (tex as THREE.Texture & { image?: unknown }).image = {
      src: '/assets/ramp/maps/corbels_albedo.webp',
      width: 128,
      height: 128,
    };
    const mat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'ramp_ceiling_corbels_merged';
    mesh.userData = { unit: 'ramp', areaId: '3', baked: true, partId: PART_ID };
    group.add(mesh);

    expect(resolveObjectPartId(group)).toBe(PART_ID);
    expect(resolveObjectPartId(mesh)).toBe(PART_ID);
    expect(isDrawnAsStandIn(mesh, PART_ID)).toBe(false);

    syncStandInFlags(group);
    expect(mesh.userData.partId).toBe(PART_ID);
    expect(mesh.userData.isStandIn).toBe(false);
    expect(mesh.userData.standin).toBe(false);

    geo.dispose();
    mat.dispose();
    tex.dispose();
  });
});
