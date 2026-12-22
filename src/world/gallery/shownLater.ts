// Ruling 538lu item 3 (play defect): the Hall's parts that are hidden while the hall is made ready and shown later
// in play (the wall torches' fire, glow, smoke, haze and soot, and the light fans under them) are made ready with
// the hall, so that lighting a torch asks for no new program and no new picture.
//
// The engine's ready step (src/scene/roomWarmup.ts) leaves out what is hidden below the root it is given, but it
// always takes the root itself. So each hidden mesh is handed over as its own root, once per material.

import type * as THREE from 'three';

/**
 * The meshes below `root` that are hidden now (they or a parent below `root`), one for each material that no shown
 * mesh below `root` and no earlier hidden mesh carries. In the order they are met.
 */
export function collectShownLaterMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const shownMaterials = new Set<THREE.Material>();
  const hidden: THREE.Mesh[] = [];
  const visit = (obj: THREE.Object3D, insideHidden: boolean): void => {
    if (obj.userData?.colliderHelper === true) return;
    const nowHidden = insideHidden || (obj !== root && !obj.visible);
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.material) {
      if (nowHidden) hidden.push(mesh);
      else for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) if (m) shownMaterials.add(m);
    }
    for (const child of obj.children) visit(child, nowHidden);
  };
  visit(root, false);

  const seen = new Set<THREE.Material>(shownMaterials);
  const out: THREE.Mesh[] = [];
  for (const mesh of hidden) {
    let hasNew = false;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (m && !seen.has(m)) {
        seen.add(m);
        hasNew = true;
      }
    }
    if (hasNew) out.push(mesh);
  }
  return out;
}

/** Hands each shown-later mesh below `root` to the ready step as its own root. Resolves when all are ready. */
export async function prepareShownLater(
  root: THREE.Object3D,
  prepare: (obj: THREE.Object3D) => Promise<void>,
): Promise<number> {
  const meshes = collectShownLaterMeshes(root);
  await Promise.all(meshes.map((m) => prepare(m)));
  return meshes.length;
}
