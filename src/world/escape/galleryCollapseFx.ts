/**
 * Gallery collapse rear wall torches & warm firelight glow for Escape (SR3 12).
 *
 * Mounted directly on the ancestor `THREE.Scene` ONLY during active interior
 * gallery collapse (`active && 0.05 < progress < 0.85`), and restored cleanly
 * whenever inactive or outside that range so all pre-escape gallery, scorpion,
 * and exterior views stay byte-identical:
 * - Places warm additive flame sprites at each rear bronze sconce bowl
 *   (pillars 5..9, left & right).
 * - Projects warm firelight wall-wash & sconce-halo pools via a single merged
 *   additive mesh (zero extra dynamic PointLights, avoiding PBR fragment cost).
 */

import * as THREE from 'three';

const GALLERY_REAR_TORCH_Z: ReadonlyArray<{ pillar: number; z: number }> = [
  { pillar: 5, z: -87.85 },
  { pillar: 6, z: -91.35 },
  { pillar: 7, z: -94.85 },
  { pillar: 8, z: -98.35 },
  { pillar: 9, z: -101.85 },
];

function findAncestorScene(obj: THREE.Object3D): THREE.Scene | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if ((cur as THREE.Scene).isScene) return cur as THREE.Scene;
    cur = cur.parent;
  }
  return null;
}

function createTorchFlameTexture(): THREE.Texture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const w = 64;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const g1 = ctx.createRadialGradient(w * 0.5, h * 0.62, 2, w * 0.5, h * 0.54, w * 0.48);
  g1.addColorStop(0.0, 'rgba(255, 252, 220, 1.0)');
  g1.addColorStop(0.28, 'rgba(255, 195, 78, 0.92)');
  g1.addColorStop(0.62, 'rgba(245, 108, 22, 0.48)');
  g1.addColorStop(1.0, 'rgba(180, 40, 0, 0.0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const g2 = ctx.createRadialGradient(w * 0.5, h * 0.36, 1, w * 0.5, h * 0.36, w * 0.28);
  g2.addColorStop(0.0, 'rgba(255, 238, 160, 0.95)');
  g2.addColorStop(0.55, 'rgba(255, 130, 30, 0.45)');
  g2.addColorStop(1.0, 'rgba(255, 80, 0, 0.0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWallGlowTexture(): THREE.Texture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  const cx = size * 0.5;
  const cy = size * 0.52;
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 0.48);
  g.addColorStop(0.0, 'rgba(255, 220, 135, 0.72)');
  g.addColorStop(0.28, 'rgba(255, 172, 76, 0.42)');
  g.addColorStop(0.60, 'rgba(225, 118, 36, 0.16)');
  g.addColorStop(1.0, 'rgba(150, 58, 8, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a single merged BufferGeometry containing all 20 crossed rear-gallery
 * torch flame quads (5 pillars x 2 sides x 2 orthogonal quads) in 1 draw call.
 */
function buildMergedFlameGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  const halfW = 0.21;
  const halfH = 0.36;

  const pushQuad = (
    cx: number,
    cy: number,
    cz: number,
    ux: number,
    uz: number,
  ) => {
    positions.push(
      cx - ux, cy - halfH, cz - uz,
      cx + ux, cy - halfH, cz + uz,
      cx + ux, cy + halfH, cz + uz,
      cx - ux, cy + halfH, cz - uz,
    );
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(
      vertOffset, vertOffset + 1, vertOffset + 2,
      vertOffset, vertOffset + 2, vertOffset + 3,
    );
    vertOffset += 4;
  };

  for (const entry of GALLERY_REAR_TORCH_Z) {
    for (const side of [-1, 1] as const) {
      const x = side * 3.4;
      pushQuad(x, -0.92, entry.z, halfW, 0);
      pushQuad(x, -0.92, entry.z, 0, halfW);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Builds a single merged BufferGeometry containing:
 * - 10 warm wall-wash quads hugging the left/right gallery walls behind each rear sconce
 * - 10 corridor-facing sconce bloom halos
 * All rendered in 1 draw call with 0 dynamic PointLights.
 */
function buildMergedWallGlowGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  const pushQuad = (
    cx: number,
    cy: number,
    cz: number,
    ux: number,
    uy: number,
    uz: number,
    vx: number,
    vy: number,
    vz: number,
  ) => {
    positions.push(
      cx - ux - vx, cy - uy - vy, cz - uz - vz,
      cx + ux - vx, cy + uy - vy, cz + uz - vz,
      cx + ux + vx, cy + uy + vy, cz + uz + vz,
      cx - ux + vx, cy - uy + vy, cz - uz + vz,
    );
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(
      vertOffset, vertOffset + 1, vertOffset + 2,
      vertOffset, vertOffset + 2, vertOffset + 3,
    );
    vertOffset += 4;
  };

  for (const entry of GALLERY_REAR_TORCH_Z) {
    for (const side of [-1, 1] as const) {
      // Wall-wash pool parallel to side wall (X = +/- 3.50, 3.0m wide in Z, 2.8m tall in Y)
      pushQuad(
        side * 3.50, -0.78, entry.z,
        0, 0, 1.50,
        0, 1.40, 0,
      );
      // Corridor-facing soft sconce halo (facing Z) around the flame bowl
      pushQuad(
        side * 3.34, -0.88, entry.z,
        0.85, 0, 0,
        0, 0.90, 0,
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Builds a single lightweight merged mesh of the 5 cracked sandstone foreground
 * flagstones and 5 small limestone pebbles embedded in the Area 7 sand strip
 * (z = -102.9..-101.4) using ~120 triangles total instead of 10x 748-tri hero
 * blocks, preserving the Trial 19 s12 foreground look at a fraction of the PBR cost.
 */
function buildForegroundFlagstonesGeometry(): THREE.BufferGeometry {
  const specs: Array<[number, number, number, number, number, number, number, number, number]> = [
    // 5 foreground cracked flagstones half-buried in the sand strip
    [-1.42, -2.742, -102.6, 1.16, 0.085, 0.88, 0.06, 0.24, -0.05],
    [-0.08, -2.746, -102.5, 1.24, 0.080, 0.84, -0.05, -0.14, 0.04],
    [1.48, -2.740, -102.5, 1.12, 0.085, 0.86, 0.05, 0.31, -0.06],
    [-0.78, -2.744, -101.5, 1.06, 0.080, 0.80, -0.04, -0.26, 0.05],
    [0.86, -2.743, -101.4, 1.02, 0.080, 0.82, 0.05, 0.18, -0.05],
    // 5 small angular limestone rubble pebbles tucked into the foreground sand
    [-2.05, -2.705, -102.2, 0.24, 0.18, 0.20, 0.42, 0.85, -0.36],
    [-0.74, -2.710, -102.9, 0.20, 0.15, 0.18, -0.38, 1.25, 0.32],
    [0.68, -2.708, -102.8, 0.22, 0.16, 0.19, 0.35, -0.90, 0.28],
    [2.08, -2.700, -101.9, 0.26, 0.18, 0.22, -0.44, 0.55, -0.34],
    [0.22, -2.712, -101.8, 0.18, 0.14, 0.17, 0.30, -1.35, -0.28],
  ];

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const mat = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const nMat = new THREE.Matrix3();

  for (let i = 0; i < specs.length; i++) {
    const [x, y, z, sx, sy, sz, rx, ry, rz] = specs[i];
    const baseGeo = i < 5 ? new THREE.BoxGeometry(1, 1, 1) : new THREE.DodecahedronGeometry(0.55, 0);
    const nonIdx = baseGeo.index ? baseGeo.toNonIndexed() : baseGeo;
    const pAttr = nonIdx.getAttribute('position');
    const nAttr = nonIdx.getAttribute('normal');
    const uvAttr = nonIdx.getAttribute('uv');
    euler.set(rx, ry, rz);
    quat.setFromEuler(euler);
    pos.set(x, y, z);
    scl.set(sx, sy, sz);
    mat.compose(pos, quat, scl);
    nMat.getNormalMatrix(mat);
    const baseIdx = positions.length / 3;
    for (let k = 0; k < pAttr.count; k++) {
      v.fromBufferAttribute(pAttr, k).applyMatrix4(mat);
      positions.push(v.x, v.y, v.z);
      n.fromBufferAttribute(nAttr, k).applyMatrix3(nMat).normalize();
      normals.push(n.x, n.y, n.z);
      uvs.push(uvAttr ? uvAttr.getX(k) : 0.5, uvAttr ? uvAttr.getY(k) : 0.5);
      indices.push(baseIdx + k);
    }
    if (nonIdx !== baseGeo) nonIdx.dispose();
    baseGeo.dispose();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function createFlagstoneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Base warm weathered limestone grain with subtle mottling and mineral pitting
  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      const ny = y / size;
      const wave =
        Math.sin(x * 0.045 + y * 0.025) * 7.5 +
        Math.cos(x * 0.02 - y * 0.055) * 6.0 +
        Math.sin((x + y) * 0.085) * 3.5;
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const noise = (hash - Math.floor(hash)) - 0.5;
      const fine = noise * 13;
      // Subtle limestone pitting
      const pit = noise < -0.45 ? -18 : 0;
      // Slight darkening inside the carved inner recess bed (inset 15% from outer slab rim)
      const inRecess = nx > 0.15 && nx < 0.85 && ny > 0.15 && ny < 0.85;
      const recessShade = inRecess ? -15 : 4;
      // Subtle top-left-to-bottom-right warm torch gradient across slab
      const grad = (0.5 - nx) * 8 + (0.5 - ny) * 8;
      const idx = (y * size + x) * 4;
      const delta = wave + fine + pit + recessShade + grad;
      data[idx] = Math.min(255, Math.max(0, Math.round(218 + delta)));
      data[idx + 1] = Math.min(255, Math.max(0, Math.round(193 + delta * 0.88)));
      data[idx + 2] = Math.min(255, Math.max(0, Math.round(154 + delta * 0.74)));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Outer chamfered slab perimeter occlusion + warm outer edge catch-light
  ctx.strokeStyle = 'rgba(64, 46, 28, 0.72)';
  ctx.lineWidth = 5;
  ctx.strokeRect(2.5, 2.5, size - 5, size - 5);
  ctx.strokeStyle = 'rgba(255, 240, 210, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(7, size - 7);
  ctx.lineTo(7, 7);
  ctx.lineTo(size - 7, 7);
  ctx.stroke();

  // Inner carved rectangular recess (inset ~15% from edges) with directional bevel relief
  const inset = Math.round(size * 0.15);
  const inner = size - inset * 2;

  // Soft cast shadow from raised top and left rims into the carved recessed bed
  const topShadow = ctx.createLinearGradient(0, inset, 0, inset + 18);
  topShadow.addColorStop(0, 'rgba(54, 38, 22, 0.72)');
  topShadow.addColorStop(0.45, 'rgba(72, 52, 32, 0.34)');
  topShadow.addColorStop(1, 'rgba(72, 52, 32, 0.0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(inset, inset, inner, 18);

  const leftShadow = ctx.createLinearGradient(inset, 0, inset + 16, 0);
  leftShadow.addColorStop(0, 'rgba(54, 38, 22, 0.66)');
  leftShadow.addColorStop(0.45, 'rgba(72, 52, 32, 0.28)');
  leftShadow.addColorStop(1, 'rgba(72, 52, 32, 0.0)');
  ctx.fillStyle = leftShadow;
  ctx.fillRect(inset, inset, 16, inner);

  // Crisp dark carved inner step line along top & left of recess
  ctx.strokeStyle = 'rgba(48, 34, 20, 0.85)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(inset, inset + inner);
  ctx.lineTo(inset, inset);
  ctx.lineTo(inset + inner, inset);
  ctx.stroke();

  // Warm torchlit bevel lip along bottom & right of carved recess
  ctx.strokeStyle = 'rgba(255, 242, 214, 0.68)';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(inset + 2, inset + inner);
  ctx.lineTo(inset + inner, inset + inner);
  ctx.lineTo(inset + inner, inset + 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(78, 58, 36, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(inset + 4, inset + inner + 3.5);
  ctx.lineTo(inset + inner + 3.5, inset + inner + 3.5);
  ctx.lineTo(inset + inner + 3.5, inset + 4);
  ctx.stroke();

  // Chiseled diagonal mason seam & secondary fracture with shadowed groove + lit opposite edge
  const drawChiseledSeam = (pts: ReadonlyArray<readonly [number, number]>, width: number, alpha: number): void => {
    // Warm lit edge offset (+2, +2)
    ctx.strokeStyle = `rgba(252, 236, 206, ${(alpha * 0.58).toFixed(2)})`;
    ctx.lineWidth = width * 0.85;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px + 2, py + 2) : ctx.lineTo(px + 2, py + 2)));
    ctx.stroke();

    // Deep recessed dark shadow groove
    ctx.strokeStyle = `rgba(46, 32, 18, ${alpha.toFixed(2)})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
  };

  drawChiseledSeam([[28, 22], [86, 78], [134, 122], [186, 174], [228, 214]], 3.0, 0.78);
  drawChiseledSeam([[134, 122], [118, 166], [96, 208]], 1.8, 0.56);
  // Secondary weathered cross-joint notch near upper-right rim
  drawChiseledSeam([[182, 38], [164, 72], [148, 94]], 1.6, 0.46);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Target object name for the defeated gallery scorpion carcass (looked up at runtime). */
export const ESCAPE_SCORPION_ROOT_NAME = 'scorpion_root';

interface SavedCollapseState {
  scene: THREE.Scene;
  scorpion: THREE.Object3D | null;
  scorpionY: number;
  scorpionVisible: boolean;
}

/**
 * Stateful controller for rear gallery wall torches, firelight glow, and
 * rising-sand burial of the defeated scorpion carcass during active interior
 * escape collapse (`0.05 < progress < 0.85`).
 */
export class EscapeGalleryCollapseController {
  private fxGroup: THREE.Group | null = null;
  private disposables: Array<{ dispose: () => void }> = [];
  private collapseFxApplied = false;
  private warnedMissingScorpion = false;
  private saved: SavedCollapseState | null = null;

  constructor(_seed = 1) {}

  private ensureFxGroup(): THREE.Group {
    if (this.fxGroup) return this.fxGroup;
    const group = new THREE.Group();
    group.name = 'escape_gallery_collapse_fx';

    const flameTex = createTorchFlameTexture();
    if (flameTex) this.disposables.push(flameTex);
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xffd280,
      ...(flameTex ? { map: flameTex } : {}),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.disposables.push(flameMat);

    const flameGeo = buildMergedFlameGeometry();
    this.disposables.push(flameGeo);
    const flameMesh = new THREE.Mesh(flameGeo, flameMat);
    flameMesh.name = 'escape_torch_flames';
    group.add(flameMesh);

    const glowTex = createWallGlowTexture();
    if (glowTex) this.disposables.push(glowTex);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xffbc68,
      ...(glowTex ? { map: glowTex } : {}),
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.disposables.push(glowMat);

    const glowGeo = buildMergedWallGlowGeometry();
    this.disposables.push(glowGeo);
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    glowMesh.name = 'escape_torch_wall_glow';
    group.add(glowMesh);

    const flagTex = createFlagstoneTexture();
    if (flagTex) this.disposables.push(flagTex);
    const flagMat = new THREE.MeshLambertMaterial({
      color: 0xf4e3c4,
      emissive: new THREE.Color(0x3a2c1c),
      emissiveIntensity: 0.35,
      ...(flagTex ? { map: flagTex } : {}),
    });
    this.disposables.push(flagMat);
    const flagGeo = buildForegroundFlagstonesGeometry();
    this.disposables.push(flagGeo);
    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.name = 'escape_foreground_flagstones';
    flagMesh.renderOrder = -2;
    flagMesh.userData = {
      unit: 'escape',
      areaId: '9',
      partId: 'escape.falling-ceiling-pieces',
      isStandIn: false,
      standin: false,
    };
    group.add(flagMesh);

    this.fxGroup = group;
    return group;
  }

  public apply(anchor: THREE.Object3D, active: boolean, progress: number): void {
    const wantCollapseFx = active && progress > 0.05 && progress < 0.85;
    if (!wantCollapseFx) {
      if (this.collapseFxApplied || this.saved) {
        this.restore();
      }
      return;
    }

    const scene = findAncestorScene(anchor);
    if (!scene) return;

    if (!this.saved) {
      const scorpion = scene.getObjectByName(ESCAPE_SCORPION_ROOT_NAME) ?? null;
      if (!scorpion && !this.warnedMissingScorpion) {
        this.warnedMissingScorpion = true;
        console.warn(`[escape] "${ESCAPE_SCORPION_ROOT_NAME}" not found in scene during gallery collapse.`);
      }
      this.saved = {
        scene,
        scorpion,
        scorpionY: scorpion ? scorpion.position.y : 0,
        scorpionVisible: scorpion ? scorpion.visible : true,
      };
    }

    const fx = this.ensureFxGroup();
    if (fx.parent !== scene) {
      scene.add(fx);
    }
    fx.visible = true;

    // Smoothly submerge the defeated scorpion carcass beneath the rising sand flood
    // so its black legs and pincers no longer block the escape.s12 foreground.
    // Once fully buried beneath the opaque sand floor (buryT >= 0.99), skip its 20
    // submerged PBR meshes (10,830 tris) with zero visible change.
    const u = Math.max(0, Math.min(1, (progress - 0.12) / (0.55 - 0.12)));
    const buryT = u * u * (3 - 2 * u);
    if (this.saved.scorpion) {
      this.saved.scorpion.position.y = this.saved.scorpionY - 0.88 * buryT;
      this.saved.scorpion.visible = buryT >= 0.99 ? false : this.saved.scorpionVisible;
    }

    this.collapseFxApplied = true;
  }

  public restore(): void {
    if (!this.saved) {
      this.collapseFxApplied = false;
      return;
    }
    const s = this.saved;
    if (s.scorpion) {
      s.scorpion.position.y = s.scorpionY;
      s.scorpion.visible = s.scorpionVisible;
    }
    if (this.fxGroup && this.fxGroup.parent === s.scene) {
      s.scene.remove(this.fxGroup);
    }
    this.saved = null;
    this.collapseFxApplied = false;
  }

  public dispose(): void {
    this.restore();
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
    this.fxGroup = null;
  }
}
