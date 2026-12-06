// Burial R16: actual player-eye check derived directly from the recorded expedition simulation
// at mask lift (separate from the S11 film camera). Uses real WalkSimulation state, real burial
// chamber + sarcophagus lid geometry (buildBurialUnit), and real mummy.glb triangles.

import { randomBytes } from 'node:crypto';
import { readFileSync, statfsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as THREE from 'three';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { buildBurialUnit, type BurialUnitResult } from './index';
import { evaluateMummyHeadWeight } from './mummyLinenRelief';
import { BURIAL_PROP_FILES, BURIAL_PROP_ORIGIN } from './mummyLoader';

export type Vec3 = readonly [number, number, number];

export interface RecordedMaskLiftState {
  readonly seed: number;
  readonly tick: number;
  readonly timeS: number;
  readonly stateId: string;
  readonly areaId: string;
  readonly eyePos: Vec3;
  readonly walker: {
    readonly x: number;
    readonly y: number;
    readonly eyeY: number;
    readonly z: number;
    readonly yaw: number;
    readonly pitch: number;
  };
  readonly rawWalkForward: Vec3;
  readonly inventory: {
    readonly torch: { readonly location: string; readonly lit: boolean };
    readonly prybar: { readonly location: string };
    readonly key: { readonly location: string };
    readonly mask: { readonly location: string };
  };
  readonly lightState: {
    readonly burialOilLit: boolean;
    readonly torchLit: boolean;
    readonly torchLocation: string;
    readonly carriedTorchActive: boolean;
  };
  readonly mechanisms: {
    readonly sarcophagusUnlocked: boolean;
    readonly sarcophagusLidOpenProgress: number;
    readonly maskLifted: boolean;
    readonly burialOilLit: boolean;
    readonly escapeActive: boolean;
  };
}

export interface BurialRaycastScene {
  readonly unit: BurialUnitResult;
  readonly mummyMesh: THREE.Mesh;
  readonly origin: Vec3;
  readonly dispose: () => void;
}

export interface RaySampleHit {
  readonly hitObjectName: string;
  readonly isMummy: boolean;
  readonly distance: number;
  readonly worldPoint: Vec3 | null;
  readonly localPoint: Vec3 | null;
  readonly localNormal: Vec3 | null;
  readonly headWeight: number;
}

export interface PlayerEyeCheckResult {
  readonly ok: boolean;
  readonly failureReasons: string[];
  readonly eyePos: Vec3;
  readonly lookAt: Vec3;
  readonly direction: Vec3;
  readonly primaryHit: RaySampleHit;
  readonly onWrapHit: RaySampleHit;
  readonly offWrapHit: RaySampleHit;
}

/**
 * Runs the real recorded full-route expedition simulation until the exact tick `maskLifted`
 * transitions false -> true, returning the derived player eye position, tick, heading,
 * inventory, mechanisms, and real light state without picked coordinates.
 */
export function deriveRecordedMaskLiftState(repoRoot = process.cwd()): RecordedMaskLiftState {
  const cfg = JSON.parse(readFileSync(join(repoRoot, 'config/showcase.json'), 'utf8')) as {
    seed: number;
    clock: { tickHz: number };
    walk: { eyeHeightM: number };
  };
  const sim = new WalkSimulation(cfg.seed);
  const script = buildFullRouteScript({ includeTreasury: true, escapeRun: true });

  for (const cmd of script) {
    const wasLifted = sim.state.mechanisms.maskLifted;
    sim.runScript([cmd]);
    if (!wasLifted && sim.state.mechanisms.maskLifted) {
      const w = sim.state.walker;
      const m = sim.state.mechanisms;
      const inv = sim.state.tools.inventory;
      const eyeY = w.y + cfg.walk.eyeHeightM;
      const cy = Math.cos(w.pitch);
      const rawWalkForward: Vec3 = [-Math.sin(w.yaw) * cy, Math.sin(w.pitch), -Math.cos(w.yaw) * cy];
      return {
        seed: cfg.seed,
        tick: sim.state.tick,
        timeS: sim.state.tick / cfg.clock.tickHz,
        stateId: sim.state.stateId,
        areaId: sim.state.areaId,
        eyePos: [w.x, eyeY, w.z],
        walker: { x: w.x, y: w.y, eyeY, z: w.z, yaw: w.yaw, pitch: w.pitch },
        rawWalkForward,
        inventory: {
          torch: { location: inv.torch.location, lit: Boolean(inv.torch.lit) },
          prybar: { location: inv.prybar.location },
          key: { location: inv.key.location },
          mask: { location: inv.mask.location },
        },
        lightState: {
          burialOilLit: m.burialOilLit,
          torchLit: Boolean(inv.torch.lit),
          torchLocation: inv.torch.location,
          carriedTorchActive: inv.torch.location === 'main_hand' || inv.torch.location === 'other_hand',
        },
        mechanisms: {
          sarcophagusUnlocked: m.sarcophagusUnlocked,
          sarcophagusLidOpenProgress: m.sarcophagusLidOpenProgress,
          maskLifted: m.maskLifted,
          burialOilLit: m.burialOilLit,
          escapeActive: m.escapeActive,
        },
      };
    }
  }
  throw new Error('Recorded expedition never reached maskLifted === true');
}

function loadMummyGlbMesh(repoRoot: string): THREE.Mesh {
  const glbPath = resolve(repoRoot, 'public/assets/burial/mummy', BURIAL_PROP_FILES.mummy.model);
  const buf = readFileSync(glbPath);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
    accessors: Array<{ bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }>;
    bufferViews: Array<{ byteOffset?: number; byteLength: number }>;
    meshes: Array<{ primitives: Array<{ attributes: { POSITION: number; NORMAL: number }; indices: number }> }>;
  };
  const binStart = 20 + jsonLen + 8;

  const readAccessor = (idx: number): Float32Array | Uint16Array | Uint32Array => {
    const acc = gltf.accessors[idx]!;
    const bv = gltf.bufferViews[acc.bufferView]!;
    const off = binStart + (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const comps = acc.type === 'VEC3' ? 3 : acc.type === 'VEC2' ? 2 : 1;
    const len = acc.count * comps;
    if (acc.componentType === 5126) return new Float32Array(buf.buffer, buf.byteOffset + off, len);
    if (acc.componentType === 5123) return new Uint16Array(buf.buffer, buf.byteOffset + off, len);
    return new Uint32Array(buf.buffer, buf.byteOffset + off, len);
  };

  const prim = gltf.meshes[0]!.primitives[0]!;
  const pos = new Float32Array(readAccessor(prim.attributes.POSITION));
  const nrm = new Float32Array(readAccessor(prim.attributes.NORMAL));
  const idx = readAccessor(prim.indices);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.setIndex(new THREE.BufferAttribute(idx instanceof Uint16Array ? new Uint16Array(idx) : new Uint32Array(idx), 1));
  geo.computeBoundingSphere();

  const mat = new THREE.MeshBasicMaterial({ side: THREE.FrontSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'burial_mummy';
  const [ox, oy, oz] = BURIAL_PROP_ORIGIN.mummy;
  mesh.position.set(ox, oy, oz);
  mesh.updateMatrixWorld(true);
  return mesh;
}

/**
 * Builds the real burial chamber + open sarcophagus lid + mounted mummy.glb geometry for raycasting.
 * Hides the stand-in wrapped body meshes exactly as mountBurialProp() does at runtime.
 */
export function buildBurialObstacleAndMummyScene(
  mechanisms: RecordedMaskLiftState['mechanisms'],
  repoRoot = process.cwd(),
  seed = 176,
): BurialRaycastScene {
  const unit = buildBurialUnit({ seed, tier: 'rough' });
  unit.setLidSlide(mechanisms.sarcophagusLidOpenProgress);
  unit.setMaskTaken(mechanisms.maskLifted);
  unit.setFiresLit(mechanisms.burialOilLit);

  for (const standInName of ['burial_wrapped_body', 'burial_body_garlands']) {
    const obj = unit.group.getObjectByName(standInName);
    if (obj) obj.visible = false;
  }

  const mummyMesh = loadMummyGlbMesh(repoRoot);
  unit.group.add(mummyMesh);
  unit.group.updateMatrixWorld(true);

  return {
    unit,
    mummyMesh,
    origin: BURIAL_PROP_ORIGIN.mummy,
    dispose: () => {
      mummyMesh.geometry.dispose();
      (mummyMesh.material as THREE.Material).dispose();
      unit.dispose();
    },
  };
}

function collectVisibleMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if (!obj.visible) return;
    // Skip any ancestor that is hidden
    let p: THREE.Object3D | null = obj.parent;
    while (p) {
      if (!p.visible) return;
      p = p.parent;
    }
    if ((obj as THREE.Mesh).isMesh) out.push(obj as THREE.Mesh);
  });
  return out;
}

function castRaySample(eyePos: Vec3, target: Vec3, scene: BurialRaycastScene, visibleMeshes: THREE.Mesh[]): RaySampleHit {
  const originV = new THREE.Vector3(...eyePos);
  const dirV = new THREE.Vector3(target[0] - eyePos[0], target[1] - eyePos[1], target[2] - eyePos[2]).normalize();
  const raycaster = new THREE.Raycaster(originV, dirV, 0.05, 50);
  const hits = raycaster.intersectObjects(visibleMeshes, false);

  if (hits.length === 0) {
    return {
      hitObjectName: 'NONE',
      isMummy: false,
      distance: Infinity,
      worldPoint: null,
      localPoint: null,
      localNormal: null,
      headWeight: 0,
    };
  }

  const first = hits[0]!;
  const name = first.object.name || first.object.parent?.name || 'unnamed_mesh';
  const isMummy = first.object === scene.mummyMesh;
  if (!isMummy) {
    return {
      hitObjectName: name,
      isMummy: false,
      distance: first.distance,
      worldPoint: [first.point.x, first.point.y, first.point.z],
      localPoint: null,
      localNormal: null,
      headWeight: 0,
    };
  }

  const localPt: Vec3 = [
    first.point.x - scene.origin[0],
    first.point.y - scene.origin[1],
    first.point.z - scene.origin[2],
  ];
  const fn = first.face?.normal ?? new THREE.Vector3(0, 1, 0);
  const localNrm: Vec3 = [fn.x, fn.y, fn.z];
  // Metalness = 0 on cloth forehead/torso (mummy.glb cloth surfaces; gold mask is already lifted)
  const headWeight = evaluateMummyHeadWeight(localPt, localNrm, 0.0);

  return {
    hitObjectName: name,
    isMummy: true,
    distance: first.distance,
    worldPoint: [first.point.x, first.point.y, first.point.z],
    localPoint: localPt,
    localNormal: localNrm,
    headWeight,
  };
}

/**
 * Derives the first unobstructed player-eye look target on the post-mask wrapped forehead
 * plus a verified off-wrap control target on the same mummy visible from the exact simulation eye.
 */
export function deriveFirstUnobstructedPlayerEyeCamera(
  recorded: RecordedMaskLiftState,
  scene: BurialRaycastScene,
): {
  readonly eyePos: Vec3;
  readonly lookAt: Vec3;
  readonly direction: Vec3;
  readonly onWrapTarget: Vec3;
  readonly offWrapTarget: Vec3;
} {
  const posAttr = scene.mummyMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
  const nrmAttr = scene.mummyMesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
  const visibleMeshes = collectVisibleMeshes(scene.unit.group);
  const [ox, oy, oz] = scene.origin;

  let onWrapTarget: Vec3 | null = null;
  let offWrapTarget: Vec3 | null = null;

  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i);
    const ly = posAttr.getY(i);
    const lz = posAttr.getZ(i);
    const nx = nrmAttr.getX(i);
    const ny = nrmAttr.getY(i);
    const nz = nrmAttr.getZ(i);
    const w = evaluateMummyHeadWeight([lx, ly, lz], [nx, ny, nz], 0.0);

    if (!onWrapTarget && w >= 0.95 && Math.abs(lx) < 0.06) {
      const candidate: Vec3 = [ox + lx, oy + ly, oz + lz];
      const hit = castRaySample(recorded.eyePos, candidate, scene, visibleMeshes);
      if (hit.isMummy && hit.headWeight > 0.85) onWrapTarget = candidate;
    }

    if (!offWrapTarget && w === 0 && lz > -0.55 && lz < -0.25 && ly > 0.30 && ny > 0.5 && Math.abs(lx) < 0.12) {
      const candidate: Vec3 = [ox + lx, oy + ly, oz + lz];
      const hit = castRaySample(recorded.eyePos, candidate, scene, visibleMeshes);
      if (hit.isMummy && hit.headWeight === 0) offWrapTarget = candidate;
    }

    if (onWrapTarget && offWrapTarget) break;
  }

  if (!onWrapTarget) throw new Error('No unobstructed wrapped-forehead point visible from simulation eye');
  if (!offWrapTarget) throw new Error('No unobstructed off-wrap control point visible from simulation eye');

  const dir = new THREE.Vector3(
    onWrapTarget[0] - recorded.eyePos[0],
    onWrapTarget[1] - recorded.eyePos[1],
    onWrapTarget[2] - recorded.eyePos[2],
  ).normalize();

  return {
    eyePos: recorded.eyePos,
    lookAt: onWrapTarget,
    direction: [dir.x, dir.y, dir.z],
    onWrapTarget,
    offWrapTarget,
  };
}

/**
 * Callable player-eye check: tests primary gaze, positive on-wrap sample, and negative off-wrap sample.
 * Explicitly fails if the camera points at the sarcophagus lid, chamber wall, stone rim, or any non-wrap surface.
 */
export function evaluatePlayerEyeCheck(args: {
  readonly eyePos: Vec3;
  readonly lookAt: Vec3;
  readonly onWrapTarget: Vec3;
  readonly offWrapTarget: Vec3;
  readonly scene: BurialRaycastScene;
}): PlayerEyeCheckResult {
  const visibleMeshes = collectVisibleMeshes(args.scene.unit.group);
  const primaryHit = castRaySample(args.eyePos, args.lookAt, args.scene, visibleMeshes);
  const onWrapHit = castRaySample(args.eyePos, args.onWrapTarget, args.scene, visibleMeshes);
  const offWrapHit = castRaySample(args.eyePos, args.offWrapTarget, args.scene, visibleMeshes);

  const failureReasons: string[] = [];
  if (!primaryHit.isMummy) {
    failureReasons.push(`Primary camera ray obstructed or off-target: hit '${primaryHit.hitObjectName}' instead of burial_mummy`);
  } else if (primaryHit.headWeight <= 0.5) {
    failureReasons.push(
      `Primary camera ray hit burial_mummy outside the forehead wrapping (headWeight=${primaryHit.headWeight.toFixed(4)})`,
    );
  }

  if (!onWrapHit.isMummy || onWrapHit.headWeight <= 0.5) {
    failureReasons.push(
      `Positive on-wrap sample failed: hit '${onWrapHit.hitObjectName}' (headWeight=${onWrapHit.headWeight.toFixed(4)})`,
    );
  }

  if (!offWrapHit.isMummy || offWrapHit.headWeight !== 0) {
    failureReasons.push(
      `Negative off-wrap control sample failed: hit '${offWrapHit.hitObjectName}' (headWeight=${offWrapHit.headWeight.toFixed(4)})`,
    );
  }

  const dir = new THREE.Vector3(
    args.lookAt[0] - args.eyePos[0],
    args.lookAt[1] - args.eyePos[1],
    args.lookAt[2] - args.eyePos[2],
  ).normalize();

  return {
    ok: failureReasons.length === 0,
    failureReasons,
    eyePos: args.eyePos,
    lookAt: args.lookAt,
    direction: [dir.x, dir.y, dir.z],
    primaryHit,
    onWrapHit,
    offWrapHit,
  };
}

/** Verifies every window.__DTE__ capture hook required by the no-render/eligible-host path actually exists in source. */
export function verifyCaptureHooksExist(repoRoot = process.cwd()): {
  readonly ok: boolean;
  readonly missing: string[];
  readonly verifiedHooks: string[];
} {
  const ifaceSrc = readFileSync(join(repoRoot, 'src/capture/interface.ts'), 'utf8');
  const mainSrc = readFileSync(join(repoRoot, 'src/main.ts'), 'utf8');
  const requiredInterfaceHooks = [
    'setFormat',
    'sessionTestStart',
    'sessionMechanisms',
    'setHandsMounted',
    'setCamera',
    'draw',
    'pixels',
  ];
  const missing: string[] = [];
  const verifiedHooks: string[] = [];

  for (const hook of requiredInterfaceHooks) {
    if (ifaceSrc.includes(`${hook}:`)) verifiedHooks.push(`window.__DTE__.${hook}`);
    else missing.push(`window.__DTE__.${hook}`);
  }
  if (mainSrc.includes('__DTE__') && mainSrc.includes('ready')) {
    verifiedHooks.push('window.__DTE__.ready');
  } else {
    missing.push('window.__DTE__.ready');
  }

  return { ok: missing.length === 0, missing, verifiedHooks };
}

export interface PlayerEyeDryRunPlan {
  readonly recipe: 'burial-r16-player-eye-ab';
  readonly appearance: 'UNKNOWN';
  readonly reserve: { readonly freeMiB: number; readonly requiredMiB: number; readonly ok: boolean };
  readonly recorded: RecordedMaskLiftState;
  readonly camera: {
    readonly source: 'WalkSimulation(buildFullRouteScript)@lift_mask';
    readonly eyePos: Vec3;
    readonly lookAt: Vec3;
    readonly direction: Vec3;
    readonly vfovDeg: number;
  };
  readonly rayCheck: PlayerEyeCheckResult;
  readonly captureHooks: { readonly ok: boolean; readonly missing: string[]; readonly verifiedHooks: string[] };
  readonly outputs: {
    readonly runId: string;
    readonly shaderOffPng: string;
    readonly shaderOnPng: string;
    readonly metricsJson: string;
  };
}

/** Runs the complete no-render player-eye dry-run plan derived live from WalkSimulation + burial scene geometry. */
export function buildPlayerEyeDryRunPlan(repoRoot = process.cwd()): PlayerEyeDryRunPlan {
  const recorded = deriveRecordedMaskLiftState(repoRoot);
  const scene = buildBurialObstacleAndMummyScene(recorded.mechanisms, repoRoot, recorded.seed);
  try {
    const cam = deriveFirstUnobstructedPlayerEyeCamera(recorded, scene);
    const rayCheck = evaluatePlayerEyeCheck({
      eyePos: cam.eyePos,
      lookAt: cam.lookAt,
      onWrapTarget: cam.onWrapTarget,
      offWrapTarget: cam.offWrapTarget,
      scene,
    });
    const st = statfsSync(repoRoot);
    const freeMiB = Math.floor((Number(st.bavail) * Number(st.bsize)) / (1024 * 1024));
    const requiredMiB = 602; // 600 MiB real writable reserve + 2 MiB expected cropped output
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const runId = `${stamp}-${randomBytes(4).toString('hex')}`;
    const outDir = join(repoRoot, 'out/work/burial_r16');
    return {
      recipe: 'burial-r16-player-eye-ab',
      appearance: 'UNKNOWN',
      reserve: { freeMiB, requiredMiB, ok: freeMiB >= requiredMiB },
      recorded,
      camera: {
        source: 'WalkSimulation(buildFullRouteScript)@lift_mask',
        eyePos: cam.eyePos,
        lookAt: cam.lookAt,
        direction: cam.direction,
        vfovDeg: 55,
      },
      rayCheck,
      captureHooks: verifyCaptureHooksExist(repoRoot),
      outputs: {
        runId,
        shaderOffPng: join(outDir, `r16_playereye_off_${runId}.png`),
        shaderOnPng: join(outDir, `r16_playereye_on_${runId}.png`),
        metricsJson: join(outDir, `r16_playereye_metrics_${runId}.json`),
      },
    };
  } finally {
    scene.dispose();
  }
}
