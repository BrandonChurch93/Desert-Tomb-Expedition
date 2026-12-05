// Live room environment capture for Area 5 (The blade bridge), modeled after
// gallery's `createGalleryEnvCapture`. Captures the actual lit bridge chamber
// from the blade chasm centre into a half-float PMREM cubemap so forged bronze
// blades, hammered gold pillars, door surround gold, and bronze fire bowls
// mirror the real firelit room (bright fire side + dark chasm side).
// Zero external URLs; guarded on WebGL / renderer availability so Node tests stay clean.

import * as THREE from 'three';

export interface BridgeEnvCaptureEntry {
  readonly material: THREE.MeshStandardMaterial;
  readonly baseIntensity: number;
}

export interface BridgeEnvCapture {
  readonly firePointsGroup: THREE.Group;
  readonly registerMaterial: (mat: THREE.MeshStandardMaterial, baseIntensity: number) => void;
  readonly setLitFires: (
    positions: readonly (readonly [number, number, number])[],
    litFlags: readonly boolean[],
  ) => void;
  readonly setFireScale: (fireFactor01: number) => void;
  readonly markDirty: () => void;
  readonly isCapturing: () => boolean;
  readonly update: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => void;
  readonly dispose: () => void;
}

const CAPTURE_SIZE = 128;
// Capture from the middle of the blade chasm looking at both fire bowls, gilded pillars,
// firelit sandstone walls, and the dark pit below.
const CAPTURE_POS: readonly [number, number, number] = [0.0, -2.0, -59.5];

export function createBridgeEnvCapture(): BridgeEnvCapture {
  const cubeTarget = new THREE.WebGLCubeRenderTarget(CAPTURE_SIZE, {
    type: THREE.HalfFloatType,
  });
  cubeTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;

  const cubeCamera = new THREE.CubeCamera(0.1, 45, cubeTarget);
  cubeCamera.position.set(CAPTURE_POS[0], CAPTURE_POS[1], CAPTURE_POS[2]);

  // Capture-only HDR fire & bounce points: hidden during main render, shown only inside CubeCamera.update()
  // so dark forged bronze blades and hammered gold mirror the two fires as crisp HDR highlights.
  const firePointsGroup = new THREE.Group();
  firePointsGroup.name = 'bridge_env_capture_fire_points';
  firePointsGroup.visible = false;

  const firePointGeom = new THREE.SphereGeometry(0.36, 10, 8);
  const bounceGeom = new THREE.SphereGeometry(0.55, 8, 6);
  const firePointMeshes: THREE.Mesh[] = [];
  const firePointMats: THREE.MeshBasicMaterial[] = [];

  // Warm side-wall & deck first-bounce lobes for realistic bronze blade & hammered-gold reflections:
  // gives +Z-facing bronze blades bright firelit reflections on their fire-facing curve and dark bronze in shadow.
  const bounceMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(4.2, 2.35, 0.72, THREE.LinearSRGBColorSpace),
    toneMapped: false,
  });
  const warmMidMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(2.8, 1.55, 0.48, THREE.LinearSRGBColorSpace),
    toneMapped: false,
  });
  const bounceMeshes: THREE.Mesh[] = [];
  const addBounce = (x: number, y: number, z: number, sx: number, sy: number, sz: number, mat: THREE.MeshBasicMaterial) => {
    const m = new THREE.Mesh(bounceGeom, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.frustumCulled = false;
    firePointsGroup.add(m);
    bounceMeshes.push(m);
  };
  // Far firelit wall pools
  addBounce(-2.50, -1.65, -62.4, 1.0, 1.3, 1.5, bounceMat);
  addBounce(2.50, -1.65, -62.4, 1.0, 1.3, 1.5, bounceMat);
  // Mid-chasm firelit wall bounce visible in +Z-facing blade & pillar reflections
  addBounce(-2.45, -1.80, -57.2, 1.1, 1.4, 1.8, warmMidMat);
  addBounce(2.45, -1.80, -57.2, 1.1, 1.4, 1.8, warmMidMat);
  // Subtle warm bounce off the firelit stone bridge deck (for upward-tilted gold & bronze undersides)
  addBounce(0.0, -3.25, -57.8, 2.2, 0.6, 2.2, warmMidMat);

  const entries: BridgeEnvCaptureEntry[] = [];
  let pmrem: THREE.PMREMGenerator | null = null;
  let envTarget: THREE.WebGLRenderTarget | null = null;
  let dirty = true;
  let capturing = false;
  let lastLitKey = '';
  let fireScale = 1.0;

  const applyEnvToEntries = (): void => {
    if (!envTarget) return;
    const tex = envTarget.texture;
    for (const entry of entries) {
      const targetIntensity = entry.baseIntensity * fireScale;
      if (entry.material.envMap !== tex) {
        entry.material.envMap = tex;
        entry.material.needsUpdate = true;
      }
      entry.material.envMapIntensity = targetIntensity;
    }
  };

  const setLitFires = (
    positions: readonly (readonly [number, number, number])[],
    litFlags: readonly boolean[],
  ): void => {
    while (firePointMeshes.length < positions.length) {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(1, 1, 1),
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(firePointGeom, mat);
      mesh.frustumCulled = false;
      firePointsGroup.add(mesh);
      firePointMeshes.push(mesh);
      firePointMats.push(mat);
    }

    let litKey = '';
    let anyBowlLit = false;
    for (let i = 0; i < positions.length; i++) {
      const isLit = Boolean(litFlags[i]);
      litKey += isLit ? '1' : '0';
      const mesh = firePointMeshes[i]!;
      const mat = firePointMats[i]!;
      mesh.visible = isLit;
      if (isLit) {
        const pos = positions[i]!;
        const isFarBowl = pos[2] < -62.0;
        if (isFarBowl) anyBowlLit = true;
        mesh.position.set(pos[0], pos[1] + (isFarBowl ? 0.32 : 0.14), pos[2]);
        const hdr = isFarBowl ? 15.0 : 2.2;
        mat.color.setRGB(
          1.0 * hdr,
          0.48 * hdr,
          0.11 * hdr,
          THREE.LinearSRGBColorSpace,
        );
      }
    }
    for (const bm of bounceMeshes) bm.visible = anyBowlLit;

    if (litKey !== lastLitKey) {
      lastLitKey = litKey;
      dirty = true;
    }
  };

  const update = (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ): void => {
    if (!dirty || capturing) return;
    dirty = false;
    capturing = true;

    const prevTarget = renderer.getRenderTarget();
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    renderer.xr.enabled = false;
    renderer.shadowMap.autoUpdate = false;
    firePointsGroup.visible = true;

    try {
      pmrem = pmrem ?? new THREE.PMREMGenerator(renderer);
      cubeCamera.update(renderer, scene);
      const nextTarget = pmrem.fromCubemap(cubeTarget.texture);
      envTarget?.dispose();
      envTarget = nextTarget;
      applyEnvToEntries();
    } catch (err) {
      console.warn('[bridge.envCapture] room mirror capture failed:', err);
    }

    firePointsGroup.visible = false;
    renderer.xr.enabled = prevXr;
    renderer.shadowMap.autoUpdate = prevShadow;
    renderer.setRenderTarget(prevTarget);
    const viewport = (camera as THREE.PerspectiveCamera & { viewport?: THREE.Vector4 }).viewport;
    if (viewport !== undefined) renderer.state.viewport(viewport);
    capturing = false;
  };

  return {
    firePointsGroup,
    registerMaterial: (material, baseIntensity) => {
      entries.push({ material, baseIntensity });
      if (envTarget) {
        material.envMap = envTarget.texture;
        material.envMapIntensity = baseIntensity * fireScale;
        material.needsUpdate = true;
      } else {
        dirty = true;
      }
    },
    setLitFires,
    setFireScale: (fireFactor01) => {
      fireScale = fireFactor01 <= 0 ? 0 : fireFactor01;
      if (envTarget) {
        for (const entry of entries) {
          entry.material.envMapIntensity = entry.baseIntensity * fireScale;
        }
      }
    },
    markDirty: () => {
      dirty = true;
    },
    isCapturing: () => capturing,
    update,
    dispose: () => {
      envTarget?.dispose();
      envTarget = null;
      pmrem?.dispose();
      pmrem = null;
      cubeTarget.dispose();
      firePointGeom.dispose();
      bounceGeom.dispose();
      bounceMat.dispose();
      warmMidMat.dispose();
      for (const m of firePointMats) m.dispose();
    },
  };
}
