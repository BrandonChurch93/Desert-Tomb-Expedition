import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GALLERY_FLOOR_Y, SCORPION_TIBIA_LENGTH_M, ScorpionRig } from './scorpion';
import { ScorpionGroundIndex } from './scorpionGroundIndex';
import { buildFootDustMesh } from './scorpionLoader';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Exact mirror of the GPU vertex shader displacement in
 * src/world/gallery/architecture/loader.ts (lines 264-266).
 */
function expectedDisplacedLocalVertex(x: number, y: number, z: number): [number, number, number] {
  const sandLipT = smoothstep(0.048, 0.0, y) * smoothstep(0.30, 0.85, Math.abs(x));
  const outX = x - Math.sign(x) * 0.52 * sandLipT;
  const outY = Math.max(y, 0.005 * sandLipT);
  return [outX, outY, z];
}

/**
 * Build a synthetic angled gallery sand bank mesh matching arch_sand's local coordinate
 * convention (aisle along Z, side drift rising with |x|, thin inner lip y < 0.048).
 */
function buildSyntheticAngledSandGeometry(): THREE.BufferGeometry {
  const cols = 16;
  const rows = 8;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let rz = 0; rz <= rows; rz++) {
    const z = -2.0 + (rz / rows) * 4.0;
    for (let cx = 0; cx <= cols; cx++) {
      const u = cx / cols; // 0 -> inner lip x=0.90, 1 -> wall bank x=3.10
      const x = 0.90 + u * 2.20;
      // Thin inner lip (y = 0.012 at u = 0) ramping smoothly into a 0.42 m angled drift
      const y = 0.012 + Math.pow(u, 1.35) * 0.41;
      positions.push(x, y, z);
    }
  }
  for (let rz = 0; rz < rows; rz++) {
    for (let cx = 0; cx < cols; cx++) {
      const a = rz * (cols + 1) + cx;
      const b = a + 1;
      const c = a + (cols + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  return geo;
}

/**
 * Legacy naive sampler (pre-R29): ignores InstancedMesh.instanceMatrix and ignores
 * GPU sandLipT feather displacement — only tests base mesh matrixWorld.
 */
function legacyUninstancedSandSampleY(
  sandMesh: THREE.InstancedMesh,
  worldX: number,
  worldZ: number,
  fallbackY: number,
): number {
  const plainMesh = new THREE.Mesh(sandMesh.geometry, sandMesh.material);
  plainMesh.matrixWorld.copy(sandMesh.matrixWorld);
  const rc = new THREE.Raycaster(
    new THREE.Vector3(worldX, fallbackY + 4.0, worldZ),
    new THREE.Vector3(0, -1, 0),
    0,
    8.0,
  );
  const hits = rc.intersectObject(plainMesh, false);
  return hits.length > 0 ? hits[0].point.y : fallbackY;
}

/**
 * Exact reference raycast against the ACTUAL GPU-displaced visible sand geometry
 * across every instance of an InstancedMesh.
 */
function exactVisibleDisplacedSandSampleY(
  sandMesh: THREE.InstancedMesh,
  worldX: number,
  worldZ: number,
  fallbackY: number,
): number {
  sandMesh.updateMatrixWorld(true);
  const basePos = sandMesh.geometry.getAttribute('position');
  const displacedGeo = sandMesh.geometry.clone();
  const dPos = displacedGeo.getAttribute('position');
  for (let i = 0; i < basePos.count; i++) {
    const [dx, dy, dz] = expectedDisplacedLocalVertex(
      basePos.getX(i),
      basePos.getY(i),
      basePos.getZ(i),
    );
    dPos.setXYZ(i, dx, dy, dz);
  }
  dPos.needsUpdate = true;

  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const instMat = new THREE.Matrix4();
  const worldMat = new THREE.Matrix4();
  for (let idx = 0; idx < sandMesh.count; idx++) {
    sandMesh.getMatrixAt(idx, instMat);
    worldMat.multiplyMatrices(sandMesh.matrixWorld, instMat);
    const m = new THREE.Mesh(displacedGeo, mat);
    m.matrixAutoUpdate = false;
    m.matrix.copy(worldMat);
    m.matrixWorld.copy(worldMat);
    group.add(m);
  }

  const rc = new THREE.Raycaster(
    new THREE.Vector3(worldX, fallbackY + 4.0, worldZ),
    new THREE.Vector3(0, -1, 0),
    0,
    8.0,
  );
  const hits = rc.intersectObjects(group.children, false);
  let best = fallbackY;
  for (const h of hits) {
    if (h.point.y > best) best = h.point.y;
  }
  displacedGeo.dispose();
  mat.dispose();
  return best;
}

/**
 * Build a curved-sole tibia geometry (similar to Blender scorpion_leg_tibia_mesh)
 * with distal tip at `x = tibiaLengthM` and finite rounded sole radius `soleRadiusM`.
 */
function buildCurvedSoleTibiaGeometry(tibiaLengthM: number, soleRadiusM = 0.055): THREE.BufferGeometry {
  const rings = 10;
  const segs = 12;
  const positions: number[] = [];
  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    const x = t * tibiaLengthM;
    const rad = soleRadiusM * (1.2 - 0.25 * t) * (r === rings ? 0.35 : 1.0);
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      positions.push(x, Math.sin(a) * rad, Math.cos(a) * rad);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geo;
}

describe('Scorpion R30 minimal contact port regressions', () => {
  it('fails on legacy un-instanced angled drift and passes on ScorpionGroundIndex vs actual displaced visible sand', () => {
    const scene = new THREE.Scene();

    // Flat stone floor at GALLERY_FLOOR_Y
    const floorGeo = new THREE.PlaneGeometry(24, 32);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMesh = new THREE.Mesh(floorGeo, new THREE.MeshBasicMaterial());
    floorMesh.name = 'arch_floor';
    floorMesh.position.set(0, GALLERY_FLOOR_Y, -28);
    scene.add(floorMesh);

    // Instanced angled sand bank (2 bays, second bay shifted in Z and yawed by 18 deg)
    const sandGeo = buildSyntheticAngledSandGeometry();
    const sandMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false });
    const sandInst = new THREE.InstancedMesh(sandGeo, sandMat, 2);
    sandInst.name = 'arch_sand';
    sandInst.position.set(0, GALLERY_FLOOR_Y, -24);

    const m0 = new THREE.Matrix4().makeTranslation(0, 0, 0);
    const m1 = new THREE.Matrix4()
      .makeTranslation(-0.35, 0, -6.0)
      .multiply(new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(18)));
    sandInst.setMatrixAt(0, m0);
    sandInst.setMatrixAt(1, m1);
    sandInst.instanceMatrix.needsUpdate = true;
    scene.add(sandInst);
    scene.updateMatrixWorld(true);

    const groundIndex = ScorpionGroundIndex.buildFromMeshes([floorMesh, sandInst], 0.5);
    expect(groundIndex).not.toBeNull();
    if (!groundIndex) return;

    // Probe 1: Second rotated/translated bay instance (angled drift midpoint)
    const probeBay2X = 1.65;
    const probeBay2Z = -30.2;
    const actualBay2Y = exactVisibleDisplacedSandSampleY(sandInst, probeBay2X, probeBay2Z, GALLERY_FLOOR_Y);
    const legacyBay2Y = legacyUninstancedSandSampleY(sandInst, probeBay2X, probeBay2Z, GALLERY_FLOOR_Y);
    const portBay2Y = groundIndex.sampleY(probeBay2X, probeBay2Z, GALLERY_FLOOR_Y);

    // Old un-instanced sampler misses the second bay entirely (> 150 mm error!)
    expect(Math.abs(legacyBay2Y - actualBay2Y)).toBeGreaterThan(0.15);
    // Minimal port matches actual displaced visible sand to < 0.2 mm
    expect(Math.abs(portBay2Y - actualBay2Y)).toBeLessThan(0.0002);

    // Probe 2: Inner feathered lip on bay 0 (GPU sandLipT pulls x=0.90 inward toward x~0.44!)
    const probeLipX = 0.62;
    const probeLipZ = -24.0;
    const actualLipY = exactVisibleDisplacedSandSampleY(sandInst, probeLipX, probeLipZ, GALLERY_FLOOR_Y);
    const legacyLipY = legacyUninstancedSandSampleY(sandInst, probeLipX, probeLipZ, GALLERY_FLOOR_Y);
    const portLipY = groundIndex.sampleY(probeLipX, probeLipZ, GALLERY_FLOOR_Y);

    // Old un-displaced sampler drops to bare floor while visible GPU-displaced sand is raised > 10 mm
    expect(actualLipY - GALLERY_FLOOR_Y).toBeGreaterThan(0.01);
    expect(Math.abs(legacyLipY - actualLipY)).toBeGreaterThan(0.01);
    expect(Math.abs(portLipY - actualLipY)).toBeLessThan(0.0002);

    floorGeo.dispose();
    sandGeo.dispose();
    sandMat.dispose();
  });

  it('verifies curved-sole stance contact vs actual displaced visible sand BOTH ways (no penetration, no hover)', () => {
    const scene = new THREE.Scene();

    const floorGeo = new THREE.PlaneGeometry(24, 32);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMesh = new THREE.Mesh(floorGeo, new THREE.MeshBasicMaterial());
    floorMesh.name = 'arch_floor';
    floorMesh.position.set(0, GALLERY_FLOOR_Y, -30);
    scene.add(floorMesh);

    const sandGeo = buildSyntheticAngledSandGeometry();
    const sandMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false });
    const sandInst = new THREE.InstancedMesh(sandGeo, sandMat, 2);
    sandInst.name = 'arch_sand';
    sandInst.position.set(0, GALLERY_FLOOR_Y, -30);
    sandInst.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, -2.0));
    sandInst.setMatrixAt(
      1,
      new THREE.Matrix4()
        .makeTranslation(0, 0, 2.0)
        .multiply(new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(-12))),
    );
    sandInst.instanceMatrix.needsUpdate = true;
    scene.add(sandInst);

    const rig = new ScorpionRig();
    // Swap curved-sole tibia geometry matching current main's 1.30 m tibia length
    const curvedTibia = buildCurvedSoleTibiaGeometry(SCORPION_TIBIA_LENGTH_M, 0.055);
    rig.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh && /^scorpion_leg_[LR][0-3]_tibia_mesh$/.test(obj.name)) {
        obj.geometry = curvedTibia;
      }
    });
    scene.add(rig.root);
    scene.updateMatrixWorld(true);

    // Step across rest -> emerge -> walk onto the angled instanced sand bank
    rig.setAction({ action: 'emerge', targetXZ: [0, -26] });
    for (let t = 0; t < 180; t++) {
      rig.step();
    }

    const status = rig.getGroundGridStatus();
    expect(status.active).toBe(true);
    expect(status.meshNames).toEqual(['arch_floor', 'arch_sand']);

    rig.root.updateMatrixWorld(true);
    const footStates = rig.getLegFootStates();
    const v = new THREE.Vector3();
    let stanceChecked = 0;
    let worstPenetrationM = 0;
    let worstHoverM = 0;

    for (const st of footStates) {
      if (st.inSwing) continue;
      const tibiaMesh = rig.root.getObjectByName(`scorpion_leg_${st.id}_tibia_mesh`) as THREE.Mesh;
      expect(tibiaMesh).toBeTruthy();
      const pos = tibiaMesh.geometry.getAttribute('position');
      let maxX = -Infinity;
      for (let i = 0; i < pos.count; i++) {
        if (pos.getX(i) > maxX) maxX = pos.getX(i);
      }
      // Measure actual lowest clearance of the distal sole against exact visible displaced sand
      let minClearanceM = Infinity;
      for (let i = 0; i < pos.count; i++) {
        if (pos.getX(i) < maxX - 0.017) continue;
        v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(tibiaMesh.matrixWorld);
        const visibleGroundY = exactVisibleDisplacedSandSampleY(sandInst, v.x, v.z, GALLERY_FLOOR_Y);
        const clearance = v.y - visibleGroundY;
        if (clearance < minClearanceM) minClearanceM = clearance;
      }
      stanceChecked++;
      if (minClearanceM < 0) worstPenetrationM = Math.max(worstPenetrationM, -minClearanceM);
      if (minClearanceM > 0) worstHoverM = Math.max(worstHoverM, minClearanceM);
    }

    expect(stanceChecked).toBeGreaterThanOrEqual(4);
    // Both ways: neither burying (> 1.0 mm penetration) nor floating (> 1.0 mm hover)
    expect(worstPenetrationM).toBeLessThan(0.001);
    expect(worstHoverM).toBeLessThan(0.001);

    rig.dispose();
    curvedTibia.dispose();
    floorGeo.dispose();
    sandGeo.dispose();
    sandMat.dispose();
  });

  it('occludes foot contact shadows behind an intervening stone face (fails with depthTest: false, passes on port)', () => {
    const dustFx = buildFootDustMesh();
    const { mesh, mat, geo } = dustFx;

    // 1. Depth-buffer & render-order invariants on the minimal port
    expect(mat.depthTest).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(mat.polygonOffset).toBe(true);
    expect(mesh.renderOrder).toBe(3);

    // 2. Intervening opaque stone plinth face between camera and foot shadow
    const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    camera.position.set(0, -1.85, 0);
    camera.lookAt(0, -3.5, -10);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();

    // Update shadow patch to a sloped sand surface behind the plinth (z = -8.0)
    const sampleSlope = (lx: number, _lz: number) => Math.max(0, 0.12 * (lx + 1.5));
    const feetLocal: Array<[number, number]> = [
      [-1.26, 1.22], [1.26, 1.22],
      [-1.38, 0.50], [1.38, 0.50],
      [-1.38, -0.22], [1.38, -0.22],
      [-1.24, -0.96], [1.24, -0.96],
    ];
    mesh.position.set(0, GALLERY_FLOOR_Y, -8.0);
    mesh.userData.updateFootShadows(feetLocal, 0, undefined, undefined, undefined, sampleSlope);
    mesh.updateMatrixWorld(true);

    // Intervening stone plinth front face at z = -4.5 (opaque, depthWrite: true, renderOrder: 0)
    const plinthFrontPoint = new THREE.Vector3(0, -3.2, -4.5);
    const shadowBehindPoint = new THREE.Vector3(0, GALLERY_FLOOR_Y + 0.008, -8.0);

    const plinthNdc = plinthFrontPoint.clone().project(camera);
    const shadowNdc = shadowBehindPoint.clone().project(camera);

    // Verify stone face is strictly closer in depth buffer than the shadow behind it
    expect(plinthNdc.z).toBeLessThan(shadowNdc.z);

    // Standard LessEqual depth test evaluation:
    const passesDepthTest = (depthTestEnabled: boolean) =>
      !depthTestEnabled || shadowNdc.z <= plinthNdc.z;

    // Legacy depthTest: false bleeds through the stone face (returns true = visible smear!)
    expect(passesDepthTest(false)).toBe(true);
    // Minimal port (mat.depthTest === true) is occluded by the intervening stone face (returns false)
    expect(passesDepthTest(mat.depthTest)).toBe(false);

    // 3. Verify 3x3 shadow grid conforms to the sloped surface (no vertex dips below surface)
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const shadowVertCount = 19 * 16; // 3 body ovals + 8 halo + 8 core, each 4x4 vertices
    let minShadowAboveSlope = Infinity;
    for (let i = 0; i < shadowVertCount; i++) {
      const lx = pos.getX(i);
      const ly = pos.getY(i);
      const lz = pos.getZ(i);
      const diff = ly - sampleSlope(lx, lz);
      if (diff < minShadowAboveSlope) minShadowAboveSlope = diff;
    }
    expect(minShadowAboveSlope).toBeGreaterThanOrEqual(0.0049);

    geo.dispose();
    mat.dispose();
    dustFx.tex.dispose();
  });

  it('stays within tight time and memory budgets for ground index, shadows, and rig step', () => {
    const floorGeo = new THREE.PlaneGeometry(24, 64, 8, 20);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMesh = new THREE.Mesh(floorGeo, new THREE.MeshBasicMaterial());
    floorMesh.name = 'arch_floor';
    floorMesh.position.set(0, GALLERY_FLOOR_Y, -28);

    const sandGeo = buildSyntheticAngledSandGeometry();
    const sandInst = new THREE.InstancedMesh(sandGeo, new THREE.MeshBasicMaterial(), 8);
    sandInst.name = 'arch_sand';
    for (let i = 0; i < 8; i++) {
      sandInst.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 0, -i * 4));
    }
    sandInst.instanceMatrix.needsUpdate = true;
    floorMesh.updateMatrixWorld(true);
    sandInst.updateMatrixWorld(true);

    const idx = ScorpionGroundIndex.buildFromMeshes([floorMesh, sandInst], 0.5);
    expect(idx).not.toBeNull();
    if (!idx) return;
    const dustFx = buildFootDustMesh();

    const t0 = performance.now();
    let acc = 0;
    const N = 2000;
    for (let i = 0; i < N; i++) {
      acc += idx.sampleY(1.2 + (i % 15) * 0.1, -2 - (i % 25), GALLERY_FLOOR_Y);
    }
    const queryUs = ((performance.now() - t0) * 1000) / N;

    expect(Number.isFinite(acc)).toBe(true);
    expect(idx.stats.buildTimeMs).toBeLessThan(100);
    expect(idx.stats.memoryBytes).toBeLessThan(2 * 1024 * 1024); // < 2 MB
    expect(queryUs).toBeLessThan(50); // < 50 µs/query even in software test runner
    expect(dustFx.memoryBytes).toBeLessThan(256 * 1024); // < 256 KB

    dustFx.geo.dispose();
    dustFx.mat.dispose();
    dustFx.tex.dispose();
    floorGeo.dispose();
    sandGeo.dispose();
  });
});
