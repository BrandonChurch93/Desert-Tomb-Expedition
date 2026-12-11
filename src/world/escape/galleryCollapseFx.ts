/**
 * Gallery collapse rear wall torches & firelight for Escape (SR3 12).
 *
 * Mounted directly on the ancestor `THREE.Scene` ONLY during active interior
 * gallery collapse (`active && 0.05 < progress < 0.85`), and restored cleanly
 * whenever inactive or outside that range so all pre-escape gallery, scorpion,
 * and exterior views stay byte-identical:
 * - Relights 4 staggered rear gallery wall torch PointLights (pillars 6..9)
 *   so the walls, painted columns, and gilded kings glow with warm firelight.
 * - Places warm additive flame sprites at each rear bronze sconce bowl
 *   (pillars 5..9, left & right).
 */

import * as THREE from 'three';

const GALLERY_REAR_TORCH_Z: ReadonlyArray<{ pillar: number; z: number }> = [
  { pillar: 5, z: -87.85 },
  { pillar: 6, z: -91.35 },
  { pillar: 7, z: -94.85 },
  { pillar: 8, z: -98.35 },
  { pillar: 9, z: -101.85 },
];

const GALLERY_REAR_TORCH_LIGHTS: ReadonlyArray<{ side: 'left' | 'right'; pillar: number }> = [
  { side: 'left', pillar: 9 },
  { side: 'right', pillar: 8 },
  { side: 'left', pillar: 7 },
  { side: 'right', pillar: 6 },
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

interface SavedTorchLight {
  light: THREE.PointLight;
  intensity: number;
  visible: boolean;
}

interface SavedCollapseState {
  scene: THREE.Scene;
  savedTorchLights: SavedTorchLight[];
}

/**
 * Stateful controller for rear gallery wall torches & firelight during active
 * interior escape collapse (`0.05 < progress < 0.85`).
 */
export class EscapeGalleryCollapseController {
  private fxGroup: THREE.Group | null = null;
  private disposables: Array<{ dispose: () => void }> = [];
  private collapseFxApplied = false;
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

    const flameGeo = new THREE.PlaneGeometry(0.42, 0.72);
    this.disposables.push(flameGeo);

    for (const entry of GALLERY_REAR_TORCH_Z) {
      for (const side of [-1, 1] as const) {
        const x = side * 3.4;
        for (const rotY of [0, Math.PI * 0.5]) {
          const flame = new THREE.Mesh(flameGeo, flameMat);
          flame.name = `escape_torch_flame_${side < 0 ? 'L' : 'R'}_${entry.pillar}_${rotY === 0 ? 'a' : 'b'}`;
          flame.position.set(x, -0.92, entry.z);
          flame.rotation.y = rotY;
          group.add(flame);
        }
      }
    }

    this.fxGroup = group;
    return group;
  }

  public apply(anchor: THREE.Object3D, active: boolean, progress: number): void {
    const wantCollapseFx = active && progress > 0.05 && progress < 0.85;
    if (wantCollapseFx === this.collapseFxApplied) {
      return;
    }

    if (!wantCollapseFx) {
      this.restore();
      return;
    }

    const scene = findAncestorScene(anchor);
    if (!scene) return;

    if (!this.saved) {
      const savedTorchLights: SavedTorchLight[] = [];
      for (const entry of GALLERY_REAR_TORCH_LIGHTS) {
        const obj = scene.getObjectByName(`gallery_torch_light_${entry.side}_${entry.pillar}`);
        if (obj instanceof THREE.PointLight) {
          savedTorchLights.push({
            light: obj,
            intensity: obj.intensity,
            visible: obj.visible,
          });
        }
      }
      this.saved = {
        scene,
        savedTorchLights,
      };
    }

    const fx = this.ensureFxGroup();
    if (fx.parent !== scene) {
      scene.add(fx);
    }
    fx.visible = true;
    for (const t of this.saved.savedTorchLights) {
      t.light.visible = true;
      t.light.intensity = Math.max(t.intensity, 4.2);
    }
    this.collapseFxApplied = true;
  }

  public restore(): void {
    if (!this.saved) {
      this.collapseFxApplied = false;
      return;
    }
    const s = this.saved;
    for (const t of s.savedTorchLights) {
      t.light.intensity = t.intensity;
      t.light.visible = t.visible;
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
