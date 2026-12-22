// Hall of Pillars stepping-dust pilot (kit/02-SUBJECT.md Small reactions, world/inventory.json:4815, Ruling 538ql).
// Reuses the shared made 2-tri dust card and baked radial falloff map under public/assets/shared/door_hold/ through
// loadMadeMoteCard / adoptMadeMoteCard. Zero geometry made in code; nothing drawn until the made files load (538pa).

import * as THREE from 'three';
import { SeededRandom } from '../../core/random';
import { MADE_MOTE_CORE_GAIN, adoptMadeMoteCard, loadMadeMoteCard, type MadeMoteCard } from '../ramp/dustMoteCard';
import {
  DOOR_HOLD_DUST_CARD_GLB_URL,
  DOOR_HOLD_DUST_CARD_NODE,
  DOOR_HOLD_DUST_MAP_URL,
} from './doorHoldDust';
import { quietReAsk } from './quietReAsk';

export const WALKER_STEP_DUST_PART_ID = 'pillars.walker-step-dust';
export const WALKER_STEP_DUST_MESH_NAME = 'pillars_walker_step_dust';
export const WALKER_STEP_DUST_POOL = 24;
export const WALKER_STEP_DUST_PUFFS_PER_STEP = 5;
export const WALKER_STEP_DUST_LIFETIME_S = 0.7;
export const WALKER_STEP_DUST_STEP_LENGTH_M = 0.72;
export const WALKER_STEP_DUST_TELEPORT_M = 3.0;
export const WALKER_STEP_DUST_MIN_Z = -52.8;
export const WALKER_STEP_DUST_MAX_Z = -18.0;
export const WALKER_STEP_DUST_COLOUR = 0xd8bd8a;
export const WALKER_STEP_DUST_OPACITY = 0.56;

interface DustPuff {
  alive: boolean;
  bornT: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  baseScale: number;
}

export interface WalkerStepDustHandle {
  readonly mesh: THREE.InstancedMesh;
  setWalkerPosition(x: number, y: number, z: number): void;
  update(t: number): void;
  activeCount(): number;
  readonly disposables: readonly { dispose(): void }[];
}

export interface WalkerStepDustTracker {
  attachMadeCard(made: MadeMoteCard): { mesh: THREE.InstancedMesh; disposables: readonly { dispose(): void }[] };
  getMesh(): THREE.InstancedMesh | null;
  setWalkerPosition(x: number, y: number, z: number): void;
  update(t: number): void;
  activeCount(): number;
}

function insidePillars(z: number): boolean {
  return z >= WALKER_STEP_DUST_MIN_Z && z <= WALKER_STEP_DUST_MAX_Z;
}

export function createWalkerStepDustTracker(seed = 1): WalkerStepDustTracker {
  const puffs: DustPuff[] = Array.from({ length: WALKER_STEP_DUST_POOL }, () => ({
    alive: false,
    bornT: 0,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    baseScale: 1,
  }));
  let mesh: THREE.InstancedMesh | null = null;
  let nextSlot = 0;
  let stepIndex = 0;
  let lastT = 0;
  let hasPos = false;
  let prevX = 0;
  let prevZ = 0;
  let curX = 0;
  let curY = 0;
  let curZ = 0;
  let strideAccum = 0;
  let pendingSteps = 0;
  let aliveCount = 0;

  const place = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();

  const rng = new SeededRandom(seed);
  const spawnStep = (t: number): void => {
    stepIndex += 1;
    for (let i = 0; i < WALKER_STEP_DUST_PUFFS_PER_STEP; i += 1) {
      const slot = puffs[nextSlot];
      nextSlot = (nextSlot + 1) % WALKER_STEP_DUST_POOL;
      const angle = rng.at('pillars.walker-step-dust', stepIndex, i, 0) * Math.PI * 2;
      const rad = 0.04 + rng.at('pillars.walker-step-dust', stepIndex, i, 1) * 0.14;
      const speed = 0.12 + rng.at('pillars.walker-step-dust', stepIndex, i, 2) * 0.18;
      slot.alive = true;
      slot.bornT = t;
      slot.x = curX + Math.cos(angle) * rad;
      slot.y = curY + 0.04 + rng.at('pillars.walker-step-dust', stepIndex, i, 3) * 0.04;
      slot.z = curZ + Math.sin(angle) * rad;
      slot.vx = Math.cos(angle) * speed;
      slot.vy = 0.24 + rng.at('pillars.walker-step-dust', stepIndex, i, 4) * 0.16;
      slot.vz = Math.sin(angle) * speed;
      slot.baseScale = 1.2 + rng.at('pillars.walker-step-dust', stepIndex, i, 5) * 0.9;
    }
  };

  return {
    attachMadeCard(made: MadeMoteCard) {
      const material = new THREE.MeshBasicMaterial({
        color: WALKER_STEP_DUST_COLOUR,
        transparent: true,
        opacity: WALKER_STEP_DUST_OPACITY,
        depthWrite: false,
      });
      material.color.multiplyScalar(1 / MADE_MOTE_CORE_GAIN);
      const inst = new THREE.InstancedMesh(new THREE.BufferGeometry(), material, WALKER_STEP_DUST_POOL);
      adoptMadeMoteCard(inst, made, WALKER_STEP_DUST_PART_ID);
      inst.name = WALKER_STEP_DUST_MESH_NAME;
      inst.userData = { ...inst.userData, unit: 'pillars', standin: false, isStandIn: false };
      inst.frustumCulled = false;
      inst.visible = false;
      inst.count = 0;
      mesh = inst;
      return { mesh: inst, disposables: [made.geometry, made.map, material] };
    },

    getMesh: () => mesh,

    setWalkerPosition(x: number, y: number, z: number): void {
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
      curX = x;
      curY = y;
      curZ = z;
      if (!hasPos) {
        hasPos = true;
        prevX = x;
        prevZ = z;
        return;
      }
      const dist = Math.hypot(x - prevX, z - prevZ);
      prevX = x;
      prevZ = z;
      if (dist > WALKER_STEP_DUST_TELEPORT_M) {
        strideAccum = 0;
        return;
      }
      if (!insidePillars(z)) {
        strideAccum = 0;
        return;
      }
      strideAccum += dist;
      while (strideAccum >= WALKER_STEP_DUST_STEP_LENGTH_M) {
        strideAccum -= WALKER_STEP_DUST_STEP_LENGTH_M;
        pendingSteps += 1;
      }
    },

    update(t: number): void {
      if (!Number.isFinite(t)) return;
      if (t < lastT) {
        for (const p of puffs) p.alive = false;
        pendingSteps = 0;
        strideAccum = 0;
      }
      lastT = t;

      if (pendingSteps > 0) {
        if (mesh) {
          const bursts = Math.min(pendingSteps, 2);
          for (let b = 0; b < bursts; b += 1) spawnStep(t);
        }
        pendingSteps = 0;
      }

      if (!mesh) {
        aliveCount = 0;
        return;
      }

      let drawn = 0;
      for (let i = 0; i < WALKER_STEP_DUST_POOL; i += 1) {
        const p = puffs[i];
        if (!p.alive) continue;
        const age = t - p.bornT;
        if (age < 0 || age >= WALKER_STEP_DUST_LIFETIME_S) {
          p.alive = false;
          continue;
        }
        const u = age / WALKER_STEP_DUST_LIFETIME_S;
        const drag = 1 - 0.45 * u;
        const px = p.x + p.vx * age * drag;
        const py = p.y + p.vy * age * (1 - 0.35 * u);
        const pz = p.z + p.vz * age * drag;
        // Rise smoothly then shrink to 0 over 0.7 s
        const env = Math.sin(u * Math.PI);
        const s = p.baseScale * (0.45 + 0.95 * env);
        pos.set(px, py, pz);
        scale.set(s, s, s);
        place.compose(pos, quat, scale);
        mesh.setMatrixAt(drawn, place);
        drawn += 1;
      }

      aliveCount = drawn;
      mesh.count = drawn;
      mesh.visible = drawn > 0;
      if (drawn > 0) mesh.instanceMatrix.needsUpdate = true;
    },

    activeCount: () => aliveCount,
  };
}

export function buildWalkerStepDust(made: MadeMoteCard, seed = 1): WalkerStepDustHandle {
  const tracker = createWalkerStepDustTracker(seed);
  const { mesh, disposables } = tracker.attachMadeCard(made);
  return {
    mesh,
    setWalkerPosition: (x, y, z) => tracker.setWalkerPosition(x, y, z),
    update: (t) => tracker.update(t),
    activeCount: () => tracker.activeCount(),
    disposables,
  };
}

export function loadWalkerStepDustMade(onMade: (made: MadeMoteCard) => void, gone: () => boolean): void {
  if (typeof window === 'undefined') return;
  const once = async (): Promise<boolean> => {
    try {
      const card = await loadMadeMoteCard(DOOR_HOLD_DUST_CARD_GLB_URL, DOOR_HOLD_DUST_MAP_URL, DOOR_HOLD_DUST_CARD_NODE);
      if (gone()) {
        card.geometry.dispose();
        card.map.dispose();
        return true;
      }
      onMade(card);
      return true;
    } catch {
      return false;
    }
  };
  void once().then((ok) => {
    if (!ok && !gone()) quietReAsk(once, gone);
  });
}
