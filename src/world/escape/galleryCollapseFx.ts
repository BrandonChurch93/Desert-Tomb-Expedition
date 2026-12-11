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

/** Target object name for the defeated gallery scorpion carcass (looked up at runtime). */
export const ESCAPE_SCORPION_ROOT_NAME = 'scorpion_root';

interface SavedCollapseState {
  scene: THREE.Scene;
  scorpion: THREE.Object3D | null;
  scorpionY: number;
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
      };
    }

    const fx = this.ensureFxGroup();
    if (fx.parent !== scene) {
      scene.add(fx);
    }
    fx.visible = true;

    // Smoothly submerge the defeated scorpion carcass beneath the rising sand flood
    // so its black legs and pincers no longer block the escape.s12 foreground.
    const u = Math.max(0, Math.min(1, (progress - 0.12) / (0.55 - 0.12)));
    const buryT = u * u * (3 - 2 * u);
    if (this.saved.scorpion) {
      this.saved.scorpion.position.y = this.saved.scorpionY - 0.88 * buryT;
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
