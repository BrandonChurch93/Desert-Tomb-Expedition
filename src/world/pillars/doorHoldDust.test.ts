// Unit tests for the door-hold cue's made dust (part pillars.door-hold-dust): the shipped card and map, the made
// grains drawn where the scene puts its grains, and what the inventory reads with and without them.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { collectMeshInventory, isDrawnAsStandIn, resolveObjectPartId } from '../../parts/register';
import { BlockoutSceneCore } from '../../scenes/blockoutCore';
import { createInitialMechanismState } from '../../scenes/mechanisms';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { WalkSimulation } from '../../walk/simulation';
import { MADE_MOTE_CORE_GAIN, madeMoteCardFrom, prepareMadeMoteMap, type MadeMoteCard } from '../ramp/dustMoteCard';
import {
  DOOR_HOLD_DUST_CARD_GLB_URL,
  DOOR_HOLD_DUST_CARD_NODE,
  DOOR_HOLD_DUST_CARD_SIDE_M,
  DOOR_HOLD_DUST_COLOUR,
  DOOR_HOLD_DUST_COUNT,
  DOOR_HOLD_DUST_MADE_NAME,
  DOOR_HOLD_DUST_MAP_URL,
  DOOR_HOLD_DUST_OPACITY,
  DOOR_HOLD_DUST_PART_ID,
  buildDoorHoldDustMade,
  loadDoorHoldDustMade,
  type DoorHoldDustMade,
} from './doorHoldDust';

const ROOT = resolve(__dirname, '../../..');
const GLB = resolve(ROOT, `public${DOOR_HOLD_DUST_CARD_GLB_URL}`);
const live = liveNumbers(config);

async function shippedCard(): Promise<MadeMoteCard> {
  const buf = readFileSync(GLB);
  const gltf = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
  return {
    geometry: madeMoteCardFrom(gltf.scene, DOOR_HOLD_DUST_CARD_NODE),
    map: prepareMadeMoteMap(new THREE.Texture({ width: 64, height: 64 } as unknown as HTMLImageElement)),
  };
}

/** The scene in live play with the bridge's section never arriving, the hall's far door asked open. */
function sceneHeldAtFarDoor(): { scene: BlockoutSceneCore; release: () => void; hold: (seconds: number) => void } {
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const scene = new BlockoutSceneCore(1, 'rough', true, undefined, undefined, {
    bridge: async () => { await gate; return import('../bridge'); },
  }, { maxRetries: 0, baseDelayMs: 0, sleep: async () => {} });
  const mech = createInitialMechanismState(1);
  mech.pillarsFarDoorOpenProgress = 1;
  scene.syncFromMechanisms(mech);
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  sim.state.walker.x = 0; sim.state.walker.y = -3.4; sim.state.walker.z = -52.2; sim.state.walker.yaw = 0; sim.state.walker.pitch = 0;
  const hold = (seconds: number): void => {
    for (let i = 0; i < seconds * 30; i += 1) {
      const prevZ = sim.state.walker.z;
      stepLiveTicks(sim, scene.colliders, live, { forward: 1, right: 0, turn: 0, run: true }, 2);
      sim.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, sim.state.walker.z, (2 / 60) * 1000);
    }
  };
  return { scene, release, hold };
}

describe('src/world/pillars/doorHoldDust (the door-hold cue\'s made dust)', () => {
  it('ships one card 0.055 m wide with UVs, and a 64 x 64 map', async () => {
    const card = await shippedCard();
    expect(card.geometry.type).toBe('BufferGeometry');
    const pos = card.geometry.getAttribute('position');
    expect(pos.count).toBe(4);
    expect(card.geometry.getAttribute('uv').count).toBe(4);
    expect(card.geometry.getIndex()?.count).toBe(6);
    card.geometry.computeBoundingBox();
    const box = card.geometry.boundingBox as THREE.Box3;
    expect(box.max.x - box.min.x).toBeCloseTo(DOOR_HOLD_DUST_CARD_SIDE_M, 5);
    expect(box.max.y - box.min.y).toBeCloseTo(DOOR_HOLD_DUST_CARD_SIDE_M, 5);
    expect(box.max.z - box.min.z).toBe(0);
    const png = readFileSync(resolve(ROOT, `public${DOOR_HOLD_DUST_MAP_URL}`));
    expect(png.readUInt32BE(16)).toBe(64);
    expect(png.readUInt32BE(20)).toBe(64);
    card.geometry.dispose();
  });

  it('makes 28 grains under their part row, not a stand-in, with the points\' colour at a grain\'s brightest', async () => {
    const made = buildDoorHoldDustMade(await shippedCard());
    const material = made.mesh.material as THREE.MeshBasicMaterial;
    expect(made.mesh.name).toBe(DOOR_HOLD_DUST_MADE_NAME);
    expect(made.mesh.count).toBe(DOOR_HOLD_DUST_COUNT);
    expect(made.mesh.visible).toBe(false);
    expect(made.mesh.userData.unit).toBe('pillars');
    expect(resolveObjectPartId(made.mesh)).toBe(DOOR_HOLD_DUST_PART_ID);
    expect(isDrawnAsStandIn(made.mesh, resolveObjectPartId(made.mesh))).toBe(false);
    const points = new THREE.Color(DOOR_HOLD_DUST_COLOUR);
    expect(material.color.r).toBeCloseTo(points.r, 6);
    expect(material.color.g).toBeCloseTo(points.g, 6);
    expect(material.color.b).toBeCloseTo(points.b, 6);
    expect(MADE_MOTE_CORE_GAIN).toBe(1.6);
    expect(material.opacity).toBe(DOOR_HOLD_DUST_OPACITY);
    expect(material.transparent).toBe(true);
    expect(material.depthWrite).toBe(false);
    // the card faces the eye: the reader's vertex code
    const shader = { vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader };
    (material.onBeforeCompile as unknown as (s: typeof shader, r: unknown) => void)(shader, null);
    expect(shader.vertexShader).toContain('mvPosition.xy += position.xy * moteScale;');
    for (const d of made.disposables) d.dispose();
  });

  it('draws the grains at the places it is given, and hides them', async () => {
    const made = buildDoorHoldDustMade(await shippedCard());
    const places = new Float32Array(DOOR_HOLD_DUST_COUNT * 3);
    for (let i = 0; i < places.length; i += 1) places[i] = Math.fround(i * 0.37 - 5);
    made.show(places);
    expect(made.mesh.visible).toBe(true);
    const m = new THREE.Matrix4();
    const at = new THREE.Vector3();
    for (let i = 0; i < DOOR_HOLD_DUST_COUNT; i += 1) {
      made.mesh.getMatrixAt(i, m);
      at.setFromMatrixPosition(m);
      expect([at.x, at.y, at.z]).toEqual([places[i * 3], places[i * 3 + 1], places[i * 3 + 2]]);
      expect(m.elements[0]).toBe(1);
    }
    made.hide();
    expect(made.mesh.visible).toBe(false);
    for (const d of made.disposables) d.dispose();
  });

  it('asks for nothing where there is no window', () => {
    let handed = 0;
    loadDoorHoldDustMade(() => { handed += 1; }, () => false);
    expect(handed).toBe(0);
  });

  it('at the hall\'s far door: the points made in code are a drawn stand-in; with the made card on, none is drawn', async () => {
    const { scene, release, hold } = sceneHeldAtFarDoor();
    try {
      const points = (): THREE.Points => scene.root.getObjectByName('door_hold_lintel_dust') as THREE.Points;
      const rows = () => scene.meshInventory().filter((r) => /door_hold_lintel_dust/.test(r.rawLabel) || r.resolvedPartId === DOOR_HOLD_DUST_PART_ID);
      hold(1);
      // as the scene stands with no file loaded: the points show and are flagged
      expect(points().visible).toBe(true);
      const before = rows();
      expect(before.map((r) => [r.unit, r.resolvedPartId, r.visibleCount, r.visibleStandInCount])).toEqual([['world', null, 1, 1]]);

      // the made grains, as the loader hands them to the scene
      const made = buildDoorHoldDustMade(await shippedCard());
      const core = scene as unknown as { doorHoldDustMade: DoorHoldDustMade | null };
      core.doorHoldDustMade = made;
      scene.root.add(made.mesh);
      hold(1);
      expect(points().visible).toBe(false);
      expect(made.mesh.visible).toBe(true);
      // each made grain sits where the scene put its point this frame
      const attr = points().geometry.getAttribute('position');
      const m = new THREE.Matrix4();
      const at = new THREE.Vector3();
      for (let i = 0; i < DOOR_HOLD_DUST_COUNT; i += 1) {
        made.mesh.getMatrixAt(i, m);
        at.setFromMatrixPosition(m);
        expect([at.x, at.y, at.z]).toEqual([attr.getX(i), attr.getY(i), attr.getZ(i)]);
        expect(at.z).toBeGreaterThan(-53.0);
      }
      const after = rows().map((r) => [r.unit, r.resolvedPartId, r.visibleCount, r.standInCount, r.visibleStandInCount]);
      expect(after).toContainEqual(['pillars', DOOR_HOLD_DUST_PART_ID, 1, 0, 0]);
      expect(after).toContainEqual(['world', null, 0, 1, 0]);
      expect(after.length).toBe(2);

      // the grains keep falling: a second later they are elsewhere
      const y0 = [0, 5, 12].map((i) => { made.mesh.getMatrixAt(i, m); return m.elements[13]; });
      hold(1);
      const y1 = [0, 5, 12].map((i) => { made.mesh.getMatrixAt(i, m); return m.elements[13]; });
      expect(y1).not.toEqual(y0);

      // the section arrives: the cue goes, and both kinds of grain with it
      release();
      for (let pass = 0; pass < 5; pass += 1) {
        scene.ensureUnitsForZ(-52.8);
        await scene.waitForTriggeredDeferredLoads();
        if (scene.getDeferredLoadStatus().find((g) => g.id === 'bridge_keyroom')?.ready) break;
      }
      const mech = createInitialMechanismState(1);
      mech.pillarsFarDoorOpenProgress = 1;
      scene.syncFromMechanisms(mech);
      expect(made.mesh.visible).toBe(false);
      expect(points().visible).toBe(false);
      for (const d of made.disposables) d.dispose();
    } finally {
      release();
      scene.dispose();
    }
  }, 120000);

  it('is hooked into the scene once, and its files are in the part row and in ASSETS.md', () => {
    const core = readFileSync(resolve(ROOT, 'src/scenes/blockoutCore.ts'), 'utf8');
    const times = (text: string): number => core.split(text).length - 1;
    expect(times("import { loadDoorHoldDustMade, type DoorHoldDustMade } from '../world/pillars/doorHoldDust';")).toBe(1);
    expect(times('loadDoorHoldDustMade(')).toBe(1);
    expect(times('this.doorHoldDustMade?.hide();')).toBe(1);
    expect(times('this.doorHoldDustMade?.show(arr);')).toBe(1);
    expect(times('pts.visible = !this.doorHoldDustMade;')).toBe(1);
    // the points made in code are still there as the fallback
    expect(times("pts.name = 'door_hold_lintel_dust';")).toBe(1);

    const parts = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8')) as {
      units: Record<string, { parts: { id: string; unit: string; state: string; method: string; script?: string; standInSha256?: Record<string, string>; files: { path: string; sha256: string; bytes: number }[] }[] }>;
    };
    const row = parts.units.pillars.parts.find((p) => p.id === DOOR_HOLD_DUST_PART_ID);
    expect(row?.unit).toBe('pillars');
    expect(row?.state).toBe('built');
    expect(row?.method).toBe('mesh');
    expect(row?.script).toBe('pipeline/ramp/build_dust_motes.py');
    expect(row?.files.map((f) => f.path)).toEqual([`public${DOOR_HOLD_DUST_CARD_GLB_URL}`, `public${DOOR_HOLD_DUST_MAP_URL}`]);
    const assets = readFileSync(resolve(ROOT, 'ASSETS.md'), 'utf8');
    for (const f of row?.files ?? []) {
      const buf = readFileSync(resolve(ROOT, f.path));
      expect(buf.length).toBe(f.bytes);
      expect(createHash('sha256').update(buf).digest('hex')).toBe(f.sha256);
      expect(assets).toContain(`\`${f.path}\``);
    }
    const own = readFileSync(resolve(ROOT, 'src/world/pillars/doorHoldDust.ts'));
    expect(row?.standInSha256?.['src/world/pillars/doorHoldDust.ts']).toBe(createHash('sha256').update(own).digest('hex'));
  });
});
