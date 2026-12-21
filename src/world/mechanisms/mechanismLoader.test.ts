import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildBridgeUnit } from '../bridge';
import { buildKeyroomUnit } from '../keyroom';
import { applyKeyroomBlender, BK_KEYROOM_NODES } from '../bridge_keyroom/loader';
import { buildPillarsUnit } from '../pillars';
import {
  loadAndAttachHeroMechanisms,
  MECHANISM_ASSETS,
  type MechanismAssetId,
} from './mechanismLoader';

function makeMockGlb(id: MechanismAssetId): THREE.Object3D {
  const root = new THREE.Group();
  root.name = `mock_${id}`;
  const mat = new THREE.MeshStandardMaterial({
    color: 0xc9a368,
    emissive: new THREE.Color(0x222222),
    emissiveIntensity: 0.5,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), mat);
  mesh.name = `${id}_mesh`;
  root.add(mesh);

  if (id === 'keyroom_gears') {
    const bLarge = new THREE.Bone();
    bLarge.name = 'gear_large';
    const bSmall = new THREE.Bone();
    bSmall.name = 'gear_small';
    const bCw = new THREE.Bone();
    bCw.name = 'counterweight_chain';
    bCw.position.set(0.04, -0.88, 0.18);
    root.add(bLarge, bSmall, bCw);
  }
  return root;
}

describe('Interactive Hero Mechanisms manifest & GLBs', () => {
  const assetsDir = path.resolve(process.cwd(), 'public/assets/mechanisms');

  it('has manifest.json and all 4 GLBs within triangle, draw-call, and emissive budgets', () => {
    const manifestPath = path.join(assetsDir, 'manifest.json');
    expect(fs.existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      version: number;
      mechanisms: Array<{
        id: MechanismAssetId;
        file: string;
        triangles: number;
        triangleCap: number;
        drawCalls: number;
        textureResolution: number;
        emissive: boolean;
      }>;
    };

    expect(manifest.mechanisms.length).toBe(4);
    for (const entry of manifest.mechanisms) {
      const spec = MECHANISM_ASSETS[entry.id];
      expect(spec).toBeDefined();
      expect(entry.file).toBe(spec.filename);
      expect(entry.triangles).toBeGreaterThan(0);
      expect(entry.triangles).toBeLessThanOrEqual(spec.triangleCap);
      expect(entry.drawCalls).toBe(1);
      expect(entry.textureResolution).toBe(1024);
      expect(entry.emissive).toBe(false);

      const glbPath = path.join(assetsDir, entry.file);
      expect(fs.existsSync(glbPath)).toBe(true);
      expect(fs.statSync(glbPath).size).toBeGreaterThan(10_000);
    }
  });
});

describe('loadAndAttachHeroMechanisms runtime integration', () => {
  it('mounts all 4 hero GLBs, hides stand-ins, zeroes emissive, and preserves animations', async () => {
    const pillars = buildPillarsUnit({ tier: 'preview', seed: 1 });
    const bridge = buildBridgeUnit({ tier: 'preview', seed: 1 });
    const keyroom = buildKeyroomUnit({ tier: 'preview', seed: 1 });

    const result = await loadAndAttachHeroMechanisms(
      {
        pillarsRoot: pillars.group,
        bridgeRoot: bridge.group,
        keyroomRoot: keyroom.group,
      },
      {
        loadGlb: async (url) => {
          const match = (Object.keys(MECHANISM_ASSETS) as MechanismAssetId[]).find((id) =>
            url.endsWith(MECHANISM_ASSETS[id].filename),
          );
          if (!match) throw new Error(`Unknown mock URL: ${url}`);
          return makeMockGlb(match);
        },
      },
    );

    expect(result.failed).toEqual([]);
    expect(result.loaded).toHaveLength(4);
    // 4 doors (2 pillars + 2 keyroom) + 1 gears assembly + 1 key + 4 braziers (2 pillars + 2 bridge) = 10
    expect(result.mountedCount).toBe(10);

    // Pillars doors attached to existing pivots and stand-in leaves hidden
    expect(pillars.group.getObjectByName('pillars_far_door_left_leaf')?.visible).toBe(false);
    expect(pillars.group.getObjectByName('pillars_far_door_right_leaf')?.visible).toBe(false);
    expect(pillars.group.getObjectByName('hero_gilded_tomb_door_pillars_left')).toBeTruthy();
    const rightDoor = pillars.group.getObjectByName('hero_gilded_tomb_door_pillars_right');
    expect(rightDoor).toBeTruthy();
    expect(rightDoor?.scale.x).toBe(-1);

    // Emissive forced to 0 on mounted hero meshes
    const heroMesh = rightDoor?.getObjectByName('gilded_tomb_door_mesh') as THREE.Mesh;
    const mat = heroMesh.material as THREE.MeshStandardMaterial;
    expect(mat.emissiveIntensity).toBe(0);
    expect(mat.emissive.getHex()).toBe(0x000000);

    // Braziers replaced cleanly in Pillars & Bridge without hiding mirror stands or wall torch cups
    expect(pillars.group.getObjectByName('pillars_braziers_standin')?.visible).toBe(false);
    expect(pillars.group.getObjectByName('pillars_bronze_stands_and_braziers')?.visible).toBe(true);
    expect(bridge.group.getObjectByName('bridge_fire_bowls_standin')?.visible).toBe(false);
    expect(bridge.group.getObjectByName('bridge_fire_bowls_bronze')?.visible).toBe(true);

    // Key Room gears & counterweight stay synchronized with setCeilingHeight
    expect(keyroom.group.getObjectByName('keyroom_gear_large')?.visible).toBe(false);
    expect(keyroom.group.getObjectByName('keyroom_gear_small')?.visible).toBe(false);
    expect(keyroom.group.getObjectByName('keyroom_counterweights_iron')?.visible).toBe(false);

    keyroom.setCeilingHeight(-1.2);
    result.sync();
    const largeGearStandIn = keyroom.group.getObjectByName('keyroom_gear_large')!;
    const smallGearStandIn = keyroom.group.getObjectByName('keyroom_gear_small')!;
    const gearsAssembly = keyroom.group.getObjectByName('hero_keyroom_gears_assembly')!;
    const boneLarge = gearsAssembly.getObjectByName('gear_large')!;
    const boneSmall = gearsAssembly.getObjectByName('gear_small')!;
    const boneCw = gearsAssembly.getObjectByName('counterweight_chain')!;

    expect(boneLarge.rotation.x).toBeCloseTo(largeGearStandIn.rotation.x, 5);
    expect(boneSmall.rotation.x).toBeCloseTo(smallGearStandIn.rotation.x, 5);
    expect(boneLarge.rotation.x).toBeGreaterThan(0);
    expect(boneSmall.rotation.x).toBeLessThan(0);
    expect(boneCw.position.y).toBeGreaterThan(-0.88);

    // Tomb key pickup toggle hides both stand-in proxy and child hero GLB
    const keyStandIn = keyroom.group.getObjectByName('keyroom_bronze_key')!;
    expect(keyStandIn.getObjectByName('hero_tomb_key')).toBeTruthy();
    keyroom.setKeyTaken(true);
    expect(keyStandIn.visible).toBe(false);

    result.dispose();
    pillars.dispose();
    bridge.dispose();
    keyroom.dispose();
  });

  it('keeps the asymmetric gilded entry and the carved stone exit sealed and recessed through travel', async () => {
    const keyroom = buildKeyroomUnit({ tier: 'preview', seed: 1 });
    keyroom.setDoorsShut(true, true);
    const exitPivot = keyroom.group.getObjectByName('keyroom_door_exit') as THREE.Mesh;
    const fallbackMaterial = exitPivot.material;

    const result = await loadAndAttachHeroMechanisms(
      { keyroomRoot: keyroom.group },
      {
        loadGlb: async (url) => {
          if (url.endsWith(MECHANISM_ASSETS.gilded_tomb_door.filename)) {
            // Match measured raw gilded_tomb_door.glb bounds: X [-0.742, +0.872], Y [-2.45, +2.45], Z [-0.193, +0.193]
            const root = new THREE.Group();
            const geom = new THREE.BoxGeometry(1.614, 4.9, 0.386);
            geom.translate(0.065, 0, 0);
            const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
            mesh.name = 'gilded_tomb_door_mesh';
            root.add(mesh);
            return root;
          }
          const match = (Object.keys(MECHANISM_ASSETS) as MechanismAssetId[]).find((id) =>
            url.endsWith(MECHANISM_ASSETS[id].filename),
          );
          if (!match) throw new Error(`Unknown mock URL: ${url}`);
          return makeMockGlb(match);
        },
      },
    );

    keyroom.group.updateMatrixWorld(true);
    const exitDoor = keyroom.group.getObjectByName('hero_door_keyroom_exit')!;
    expect(exitDoor).toBeTruthy();

    const exitBox = new THREE.Box3().setFromObject(exitDoor);
    const exitCenter = exitBox.getCenter(new THREE.Vector3());
    // Centered cleanly on X=0, seals the 1.0 m [-0.50, +0.50] opening with no side gap,
    // and stays recessed behind the inner Key Room doorframe plane at z = -70.00
    expect(exitCenter.x).toBeCloseTo(0, 3);
    expect(exitBox.min.x).toBeLessThanOrEqual(-0.5);
    expect(exitBox.max.x).toBeGreaterThanOrEqual(0.5);
    expect(exitBox.max.z).toBeLessThan(-70.05);

    const entryDoor = keyroom.group.getObjectByName('hero_door_keyroom_entry')!;
    expect(entryDoor).toBeTruthy();
    const entryBox = new THREE.Box3().setFromObject(entryDoor);
    const entryCenter = entryBox.getCenter(new THREE.Vector3());
    expect(entryCenter.x).toBeCloseTo(0, 3);
    expect(entryBox.min.x).toBeLessThanOrEqual(-0.6);
    expect(entryBox.max.x).toBeGreaterThanOrEqual(0.6);
    // Recessed behind the inner Key Room entry doorframe plane at z = -66.00
    expect(entryBox.min.z).toBeGreaterThan(-65.95);

    expect(entryDoor.getObjectByName('gilded_tomb_door_mesh')).toBeTruthy();
    expect(exitDoor.parent).toBe(exitPivot);
    expect(exitDoor.getObjectByName('gilded_tomb_door_mesh')).toBeUndefined();
    const mesh = exitDoor as THREE.Mesh<THREE.BoxGeometry,THREE.MeshStandardMaterial[]>;
    const [edge,face] = mesh.material;
    expect(edge.map).toBeNull();
    expect(face.name).toBe('keyroom_carved_exit_face');
    expect(face.map?.name).toBe('keyroom_far_door_relief');
    expect(mesh.geometry.groups.map(g=>g.count)).toEqual([30,6]);
    for (const p of [0,0.2,0.4,0.5167,0.6,0.8,1,0.8,0.4,0.2,0]) {
      keyroom.setDoorDrop(1,p);
      keyroom.group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(mesh);
      expect(box.min.y).toBeCloseTo(-1.5 - 2*p,5);
      expect(box.max.z).toBeCloseTo(exitBox.max.z,5);
      expect(box.min.x).toBeLessThanOrEqual(-0.5);
      expect(box.max.x).toBeGreaterThanOrEqual(0.5);
      expect(entryDoor.parent!.position.y).toBeCloseTo(-2.4);
    }
    let disposed = 0;
    for (const resource of [mesh.geometry,edge,face,face.map!]) {
      resource.addEventListener('dispose',()=>{disposed++;});
    }
    result.dispose();
    expect(disposed).toBe(4);
    expect(exitPivot.material).toBe(fallbackMaterial);
    expect(mesh.parent).toBeNull();
    keyroom.dispose();
  });

  it('keeps primitive stand-in meshes visible when a GLB fails to load', async () => {
    const pillars = buildPillarsUnit({ tier: 'preview', seed: 1 });
    const keyroom = buildKeyroomUnit({ tier: 'preview', seed: 1 });

    const result = await loadAndAttachHeroMechanisms(
      { pillarsRoot: pillars.group, keyroomRoot: keyroom.group },
      {
        loadGlb: async () => {
          throw new Error('network error');
        },
      },
    );

    expect(result.loaded).toEqual([]);
    expect(result.failed).toHaveLength(4);
    expect(result.mountedCount).toBe(0);
    expect(pillars.group.getObjectByName('pillars_far_door_left_leaf')?.visible).toBe(true);
    expect(keyroom.group.getObjectByName('keyroom_gear_large')?.visible).toBe(true);

    pillars.dispose();
    keyroom.dispose();
  });

  it('keeps keyroom entry and exit door proxies non-drawing regardless of loadBridgeKeyroom vs mountGildedDoors order (Ruling 495a F)', async () => {
    const makeFakeBkKeyroom = () => {
      const root = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ name: 'bk_sandstone_blocks', color: 0xcc8822 });
      for (const nodeName of Object.values(BK_KEYROOM_NODES)) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, 0.25), mat);
        mesh.name = nodeName;
        root.add(mesh);
      }
      return root;
    };
    const fakeSource = (name: string) => new THREE.MeshStandardMaterial({ name, color: 0xcc8822 });
    const loadGlb = async (url: string) => {
      const id = Object.values(MECHANISM_ASSETS).find((a) => url.endsWith(a.filename))!.id;
      return makeMockGlb(id);
    };

    for (const order of ['blender-first', 'mechanisms-first'] as const) {
      const keyroom = buildKeyroomUnit({ tier: 'preview', seed: 1 });
      const meshes: THREE.Object3D[] = [];
      keyroom.group.traverse((o) => {
        if (o instanceof THREE.Mesh) meshes.push(o);
      });

      let mechResult: Awaited<ReturnType<typeof loadAndAttachHeroMechanisms>>;
      if (order === 'blender-first') {
        applyKeyroomBlender({ group: keyroom.group, meshes }, makeFakeBkKeyroom(), fakeSource);
        mechResult = await loadAndAttachHeroMechanisms({ keyroomRoot: keyroom.group }, { loadGlb });
      } else {
        mechResult = await loadAndAttachHeroMechanisms({ keyroomRoot: keyroom.group }, { loadGlb });
        applyKeyroomBlender({ group: keyroom.group, meshes }, makeFakeBkKeyroom(), fakeSource);
      }

      for (const doorName of ['keyroom_door_entry', 'keyroom_door_exit'] as const) {
        const standIn = keyroom.group.getObjectByName(doorName) as THREE.Mesh;
        const mat = standIn.material as THREE.Material;
        expect(Array.isArray(mat), `${order}:${doorName}`).toBe(false);
        expect(mat.colorWrite, `${order}:${doorName}`).toBe(false);
        expect(mat.depthWrite, `${order}:${doorName}`).toBe(false);
        expect(mat.transparent, `${order}:${doorName}`).toBe(true);
        expect(mat.opacity, `${order}:${doorName}`).toBe(0);
      }
      expect(keyroom.group.getObjectByName('hero_door_keyroom_exit'), order).toBeTruthy();
      expect(keyroom.group.getObjectByName('hero_door_keyroom_entry'), order).toBeTruthy();

      mechResult.dispose();
      keyroom.dispose();
    }
  });

  it('Ruling 538gz: mechanismLoader and heroLoader resolve tomb_key.glb to the identical URL string at / and under /sub/', async () => {
    const [{ HERO_TOOL_SPECS, HERO_TOOLS_BASE_URL }, { resolveHostedAssetUrl }] = await Promise.all([
      import('../../hands/heroLoader'),
      import('../../core/assetUrl'),
    ]);

    const capturedMechanismUrls: string[] = [];
    await loadAndAttachHeroMechanisms(
      {},
      {
        loadGlb: async (url: string) => {
          capturedMechanismUrls.push(url);
          return new THREE.Group();
        },
      },
    );

    const mechKeyUrl = capturedMechanismUrls.find((u) => u.endsWith('tomb_key.glb'));
    const keySpec = HERO_TOOL_SPECS.find((s) => s.id === 'key');
    expect(mechKeyUrl).toBe('/assets/mechanisms/tomb_key.glb');
    expect(keySpec).toBeDefined();
    const heroKeyUrl = `${keySpec!.baseUrl ?? HERO_TOOLS_BASE_URL}/${keySpec!.glb}`;

    // Raw URL strings passed to Three.js FileLoader must match identically
    expect(mechKeyUrl).toBe(heroKeyUrl);

    // At site root /
    expect(resolveHostedAssetUrl(mechKeyUrl!, 'https://example.com/')).toBe('/assets/mechanisms/tomb_key.glb');
    expect(resolveHostedAssetUrl(mechKeyUrl!, 'https://example.com/')).toBe(
      resolveHostedAssetUrl(heroKeyUrl, 'https://example.com/'),
    );

    // Under sub-folder /sub/
    expect(resolveHostedAssetUrl(mechKeyUrl!, 'https://example.com/sub/')).toBe(
      'https://example.com/sub/assets/mechanisms/tomb_key.glb',
    );
    expect(resolveHostedAssetUrl(mechKeyUrl!, 'https://example.com/sub/')).toBe(
      resolveHostedAssetUrl(heroKeyUrl, 'https://example.com/sub/'),
    );
  });
});
