import * as THREE from 'three';
import { resolveHostedAssetUrl } from '../../core/assetUrl';

/**
 * Deferred static WebP loader for Blade Bridge corner cobwebs & upper-column wisps
 * (`bridge_cobwebs`, Ruling 537f). Replaces the procedural `cobweb.onBeforeCompile`
 * shader with a baked 512x512 RGBA gossamer catenary silk map (`-1` shader program,
 * `0 B` in first download — loaded only inside `buildBridgeUnit` behind the tomb door).
 */

export const BRIDGE_COBWEBS_ASSET_URL = '/assets/bridge_keyroom/bridge_cobwebs_albedo.webp';

export interface LoadedBridgeCobwebs {
  readonly texture: THREE.Texture;
  readonly disposables: ReadonlyArray<{ dispose(): void }>;
}

function loadTexture(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

export async function loadBridgeCobwebsAsset(
  cobwebMesh: THREE.Mesh | undefined,
  cobwebMat: THREE.MeshBasicMaterial,
  isDisposed: () => boolean,
): Promise<LoadedBridgeCobwebs | null> {
  if (!cobwebMesh || isDisposed()) return null;
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;

  let texture: THREE.Texture;
  try {
    texture = await loadTexture(resolveHostedAssetUrl(BRIDGE_COBWEBS_ASSET_URL));
  } catch {
    return null;
  }

  if (isDisposed()) {
    texture.dispose();
    return null;
  }

  cobwebMat.map = texture;
  cobwebMat.color.setHex(0xffffff);
  cobwebMat.alphaTest = 0.002;
  cobwebMat.needsUpdate = true;

  cobwebMesh.visible = true;
  cobwebMesh.userData = {
    ...cobwebMesh.userData,
    isStandIn: false,
    standin: false,
  };

  return {
    texture,
    disposables: [texture],
  };
}
