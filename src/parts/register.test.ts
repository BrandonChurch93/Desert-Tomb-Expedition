import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BlockoutScene } from '../scenes/blockout';
import {
  LIGHT_BLOCKER_PART_CLASS,
  MESH_TO_PART_ID,
  PARTS_REGISTER,
  isDrawnAsStandIn,
  isPartStandIn,
  resolveObjectPartId,
  syncStandInFlags,
} from './register';

function makeLoadedMesh(name: string, partId: string, texSrc = 'assets/gallery/architecture/maps/beam_albedo.png'): THREE.Mesh {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  const tex = new THREE.Texture({ width: 512, height: 512, src: texSrc } as unknown as HTMLImageElement);
  const mat = new THREE.MeshStandardMaterial({ map: tex });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.userData = { partId };
  return mesh;
}

function findFlagMismatches(root: THREE.Object3D, skipRoot?: THREE.Object3D): string[] {
  const mismatches: string[] = [];
  const visit = (obj: THREE.Object3D, ancestorPartId: string): void => {
    if (obj === skipRoot || obj.userData?.colliderHelper === true) return;
    const ownPartId =
      typeof obj.userData?.partId === 'string' && obj.userData.partId.length > 0
        ? obj.userData.partId
        : typeof obj.userData?.part === 'string' && obj.userData.part.length > 0
          ? obj.userData.part
          : '';
    const resolved = resolveObjectPartId(obj, ancestorPartId);
    const nextAncestor = resolved ?? (ownPartId || ancestorPartId);

    if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite || obj instanceof THREE.Points) {
      const expected = isDrawnAsStandIn(obj, resolved);
      const actualIsStandIn = obj.userData?.isStandIn === true;
      const actualStandin = obj.userData?.standin === true;
      if (actualIsStandIn !== expected || actualStandin !== expected) {
        mismatches.push(
          `${obj.name || obj.parent?.name || 'unnamed'} (partId=${resolved ?? 'UNMAPPED'}): expected=${expected}, isStandIn=${String(obj.userData?.isStandIn)}, standin=${String(obj.userData?.standin)}`,
        );
      }
    }
    for (const child of obj.children) {
      visit(child, nextAncestor);
    }
  };
  visit(root, '');
  return mismatches;
}

describe('parts/register — single source of truth for isStandIn from parts/PARTS.json', () => {
  it('derives isPartStandIn strictly from PARTS.json state and light-blocker class (built/fallback/light-blocker => false, stand-in/unmapped => true)', () => {
    expect(PARTS_REGISTER.size).toBeGreaterThanOrEqual(100);
    for (const [id, entry] of PARTS_REGISTER.entries()) {
      const expected =
        entry.partClass !== LIGHT_BLOCKER_PART_CLASS &&
        entry.state !== 'built' &&
        entry.state !== 'fallback';
      expect(isPartStandIn(id)).toBe(expected);
    }
    expect(isPartStandIn(null)).toBe(true);
    expect(isPartStandIn(undefined)).toBe(true);
    expect(isPartStandIn('nonexistent.part.id')).toBe(true);
  });

  it('treats class "light blocker" rows (gallery.void-curtain) as non-stand-in when drawn with loaded geometry and map (Ruling 495a item N)', () => {
    const entry = PARTS_REGISTER.get('gallery.void-curtain');
    expect(entry).toBeDefined();
    expect(entry?.partClass).toBe(LIGHT_BLOCKER_PART_CLASS);
    expect(isPartStandIn('gallery.void-curtain')).toBe(false);

    const group = new THREE.Group();
    const loadedCurtain = makeLoadedMesh(
      'gallery_void_curtain',
      'gallery.void-curtain',
      'assets/gallery/air/maps/void_curtain_albedo.png',
    );
    loadedCurtain.userData.isStandIn = true;
    loadedCurtain.userData.standin = true;

    const primitiveCurtain = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    primitiveCurtain.name = 'gallery_void_curtain_box';
    primitiveCurtain.userData = { partId: 'gallery.void-curtain', isStandIn: false, standin: false };

    group.add(loadedCurtain, primitiveCurtain);
    syncStandInFlags(group);

    expect(loadedCurtain.userData.isStandIn).toBe(false);
    expect(loadedCurtain.userData.standin).toBe(false);
    expect(primitiveCurtain.userData.isStandIn).toBe(true);
    expect(primitiveCurtain.userData.standin).toBe(true);

    loadedCurtain.geometry.dispose();
    ((loadedCurtain.material as THREE.MeshStandardMaterial).map as THREE.Texture).dispose();
    (loadedCurtain.material as THREE.Material).dispose();
    primitiveCurtain.geometry.dispose();
    (primitiveCurtain.material as THREE.Material).dispose();
  });

  it('maps every MESH_TO_PART_ID target to a valid row in parts/PARTS.json', () => {
    for (const [meshKey, rowId] of MESH_TO_PART_ID.entries()) {
      expect(PARTS_REGISTER.has(rowId), `MESH_TO_PART_ID["${meshKey}"] -> "${rowId}" not in PARTS.json`).toBe(true);
    }
  });

  it('keeps every mesh in BlockoutScene in exact agreement with what is actually drawn (rule 56)', () => {
    const blockout = new BlockoutScene(101);
    try {
      const mismatches = findFlagMismatches(blockout.root, blockout.colliderHelpersGroup);
      expect(mismatches).toEqual([]);
      // In Node before GLBs load, code-staged geometry for built rows must still be flagged stand-in.
      let checkedBuiltRowStaged = 0;
      blockout.root.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh &&
          obj.userData?.partId === 'gallery.beams-along-the-gallery-with-a-row-of-small-upri'
        ) {
          checkedBuiltRowStaged++;
          expect(obj.userData.isStandIn).toBe(true);
          expect(obj.userData.standin).toBe(true);
        }
      });
      expect(checkedBuiltRowStaged).toBeGreaterThan(0);
    } finally {
      blockout.dispose();
    }
  });

  it('refuses to mark a primitive BoxGeometry or DataTexture mesh as built even when its register row is built', () => {
    const builtRowId = 'gallery.cobweb-drapes';
    const group = new THREE.Group();

    // Case 1: Three.js BoxGeometry primitive + untextured MeshBasicMaterial claiming built
    const primitiveBox = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    primitiveBox.name = 'beam_box_standin';
    primitiveBox.userData = { partId: builtRowId, isStandIn: false, standin: false };

    // Case 2: Raw BufferGeometry + procedural DataTexture claiming built
    const dataGeo = new THREE.BufferGeometry();
    dataGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
    dataGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
    const dataTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    const dataMat = new THREE.MeshStandardMaterial({ map: dataTex });
    const dataMesh = new THREE.Mesh(dataGeo, dataMat);
    dataMesh.name = 'beam_datatex_standin';
    dataMesh.userData = { partId: builtRowId, isStandIn: false, standin: false };

    // Case 3: Raw BufferGeometry + untextured MeshStandardMaterial claiming built
    const flatGeo = new THREE.BufferGeometry();
    flatGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
    flatGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
    const flatMat = new THREE.MeshStandardMaterial({ color: 0xc2a87a });
    const flatMesh = new THREE.Mesh(flatGeo, flatMat);
    flatMesh.name = 'beam_flat_standin';
    flatMesh.userData = { partId: builtRowId, isStandIn: false, standin: false };

    // Case 4: Loaded BufferGeometry (position + uv) + real image-backed Texture for a built row
    const loadedBuilt = makeLoadedMesh('beam_loaded_glb', builtRowId);
    loadedBuilt.userData.isStandIn = true;
    loadedBuilt.userData.standin = true;

    // Case 5: Loaded BufferGeometry + real image-backed Texture for a stand-in row
    const standInRowId =
      Array.from(PARTS_REGISTER.values()).find((r) => r.state === 'stand-in')?.id ??
      '__synthetic.unbuilt-stand-in-row';
    const loadedStandInRow = makeLoadedMesh('scorpion_loaded_unruled', standInRowId);
    loadedStandInRow.userData.isStandIn = false;
    loadedStandInRow.userData.standin = false;

    // Case 6: Sprite claiming a mesh built row
    const spriteForMesh = new THREE.Sprite(new THREE.SpriteMaterial());
    spriteForMesh.name = 'beam_sprite';
    spriteForMesh.userData = { partId: builtRowId, isStandIn: false, standin: false };

    group.add(primitiveBox, dataMesh, flatMesh, loadedBuilt, loadedStandInRow, spriteForMesh);
    expect(findFlagMismatches(group).length).toBe(6);

    syncStandInFlags(group);
    expect(findFlagMismatches(group)).toEqual([]);
    expect(primitiveBox.userData.isStandIn).toBe(true);
    expect(primitiveBox.userData.standin).toBe(true);
    expect(dataMesh.userData.isStandIn).toBe(true);
    expect(flatMesh.userData.isStandIn).toBe(true);
    expect(loadedBuilt.userData.isStandIn).toBe(false);
    expect(loadedBuilt.userData.standin).toBe(false);
    expect(loadedStandInRow.userData.isStandIn).toBe(true);
    expect(spriteForMesh.userData.isStandIn).toBe(true);

    primitiveBox.geometry.dispose();
    (primitiveBox.material as THREE.Material).dispose();
    dataGeo.dispose();
    dataTex.dispose();
    dataMat.dispose();
    flatGeo.dispose();
    flatMat.dispose();
    loadedBuilt.geometry.dispose();
    ((loadedBuilt.material as THREE.MeshStandardMaterial).map as THREE.Texture).dispose();
    (loadedBuilt.material as THREE.Material).dispose();
    loadedStandInRow.geometry.dispose();
    ((loadedStandInRow.material as THREE.MeshStandardMaterial).map as THREE.Texture).dispose();
    (loadedStandInRow.material as THREE.Material).dispose();
    (spriteForMesh.material as THREE.Material).dispose();
  });
});
