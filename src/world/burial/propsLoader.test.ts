import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildBurialUnit } from './index';
import {
  BURIAL_PROPS_LOADED_NAME,
  BURIAL_PROPS_MANIFEST,
  BURIAL_PROPS_MODEL,
  BURIAL_PROPS_REPLACES,
  checkBurialPropsManifest,
  mountBurialProps,
  type BurialPropsManifest,
} from './propsLoader';

const ASSETS_DIR = resolve(__dirname, '../../../public/assets/burial/props');

describe('Area 8 burial props loader (Blender GLB replacing remaining procedural stand-ins)', () => {
  it('ships burial_props.glb and manifest.json matching SHA-256, byte size, and triangle budgets', () => {
    const manifest = JSON.parse(
      readFileSync(resolve(ASSETS_DIR, BURIAL_PROPS_MANIFEST), 'utf8'),
    ) as BurialPropsManifest;
    expect(checkBurialPropsManifest(manifest)).toEqual([]);

    const glb = readFileSync(resolve(ASSETS_DIR, BURIAL_PROPS_MODEL));
    expect(glb.length).toBe(manifest.bytes);
    expect(glb.subarray(0, 4).toString('ascii')).toBe('glTF');
    const sha256 = createHash('sha256').update(glb).digest('hex');
    expect(sha256).toBe(manifest.sha256);
  });

  it('hides all 6 procedural staging prop stand-ins when mounted into the burial unit', () => {
    const unit = buildBurialUnit();
    for (const name of BURIAL_PROPS_REPLACES) {
      const standIn = unit.group.getObjectByName(name);
      expect(standIn, `expected staging mesh ${name}`).toBeDefined();
      expect(standIn?.visible).toBe(true);
    }

    const fakeRoot = new THREE.Group();
    const fakeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial());
    fakeRoot.add(fakeMesh);

    const mounted = mountBurialProps(unit.group, fakeRoot);
    expect(mounted.length).toBe(1);
    expect(mounted[0].castShadow).toBe(true);
    expect(mounted[0].receiveShadow).toBe(true);

    for (const name of BURIAL_PROPS_REPLACES) {
      const standIn = unit.group.getObjectByName(name);
      expect(standIn?.visible, `expected ${name} hidden after mount`).toBe(false);
    }

    const loaded = unit.group.getObjectByName(BURIAL_PROPS_LOADED_NAME);
    expect(loaded).toBe(fakeRoot);
    expect(loaded?.userData.isStandIn).toBe(false);
    expect(loaded?.userData.standin).toBe(false);

    unit.dispose();
    fakeMesh.geometry.dispose();
    fakeMesh.material.dispose();
  });
});
