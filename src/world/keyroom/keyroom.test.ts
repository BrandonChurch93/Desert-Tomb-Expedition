// Unit tests for src/world/keyroom (Phase 4 · Area 6 Key Room / Spiked Ceiling):
// Verifies determinism, budgets across rough/preview/film, Area 6 layout bounds matching
// world/layout.json, ceiling descent + key pedestal, stand-in flags, flickering wall torches, and dispose().

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import layoutData from '../../../world/layout.json';
import showcaseConfig from '../../../config/showcase.json';
import {
  buildKeyroomUnit,
  KEYROOM_AREA_ID,
  KEYROOM_BUDGET,
  KEYROOM_DOORS,
  KEYROOM_SPIKED_CEILING,
  KEYROOM_UNIT,
  type KeyroomTier,
} from './index';
import { addBronzeShade, addReturnPostShade, addSlabShade, createPostShade, KEYROOM_LOOK, returnPostShare } from './look';
import { KEY_ROOM_SLABS, keyRoomSlabCentreY } from '../../scenes/colliders';

interface LayoutAreaJson {
  id: string;
  bounds: { min: number[]; max: number[] };
  floor_level: number;
}

const area6 = (layoutData.areas as unknown as LayoutAreaJson[]).find(
  (a) => String(a.id) === KEYROOM_AREA_ID,
)!;

describe('src/world/keyroom (Phase 4 · Area 6 Key Room / Spiked Ceiling)', () => {
  it('builds deterministically for the same seed and tier with identical geometry, lights, and update(t)', () => {
    const a = buildKeyroomUnit({ seed: 42, tier: 'rough' });
    const b = buildKeyroomUnit({ seed: 42, tier: 'rough' });

    expect(a.getBudgetStats()).toEqual(b.getBudgetStats());
    expect(a.meshes.map((m) => m.name)).toEqual(b.meshes.map((m) => m.name));
    expect(a.lights.length).toBe(2);
    expect(b.lights.length).toBe(2);

    for (let i = 0; i < a.meshes.length; i++) {
      const posA = a.meshes[i].geometry.attributes.position as THREE.BufferAttribute;
      const posB = b.meshes[i].geometry.attributes.position as THREE.BufferAttribute;
      expect(posA.count).toBe(posB.count);
      for (const idx of [0, Math.floor(posA.count / 2), posA.count - 1]) {
        expect(posA.getX(idx)).toBe(posB.getX(idx));
        expect(posA.getY(idx)).toBe(posB.getY(idx));
        expect(posA.getZ(idx)).toBe(posB.getZ(idx));
      }
    }

    a.setCeilingHeight(-1.2);
    b.setCeilingHeight(-1.2);
    a.update(2.75);
    b.update(2.75);
    expect(a.lights[0].intensity).toBe(b.lights[0].intensity);
    expect(a.lights[1].intensity).toBe(b.lights[1].intensity);
    expect(a.spikedCeiling.position.y).toBe(b.spikedCeiling.position.y);

    a.dispose();
    b.dispose();
  });

  it('stays well within budgets.rough and unit targets across rough, preview, and film tiers', () => {
    const roughBudget = showcaseConfig.budgets.rough;
    const tiers: KeyroomTier[] = ['rough', 'preview', 'film'];

    for (const tier of tiers) {
      const unit = buildKeyroomUnit({ seed: 1, tier });
      const stats = unit.getBudgetStats();

      expect(stats.tier).toBe(tier);
      expect(stats.triangles).toBeGreaterThan(2_000);
      expect(stats.triangles).toBeLessThanOrEqual(roughBudget.triangles);
      expect(stats.triangles).toBeLessThanOrEqual(KEYROOM_BUDGET.unitMaxTriangles);

      expect(stats.drawCalls).toBeGreaterThan(0);
      expect(stats.drawCalls).toBeLessThanOrEqual(roughBudget.drawCalls);
      expect(stats.drawCalls).toBeLessThanOrEqual(KEYROOM_BUDGET.unitMaxDrawCalls);

      expect(stats.textureMb).toBeGreaterThan(0);
      expect(stats.textureMb).toBeLessThanOrEqual(roughBudget.textureMb);
      expect(stats.textureMb).toBeLessThanOrEqual(KEYROOM_BUDGET.unitMaxTextureMb);

      unit.dispose();
    }
  });

  it('matches world/layout.json Area 6 bounds for floor, fixed ceiling, spiked slab, and key pedestal', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    unit.group.updateMatrixWorld(true);

    const byName = new Map(unit.meshes.map((m) => [m.name, m]));

    // Floor slab: x in [-2.6, 1.4], top y = -3.5, z in [-70, -66]
    const floorBox = new THREE.Box3().setFromObject(byName.get('keyroom_floor_sandstone')!);
    expect(floorBox.min.x).toBeCloseTo(area6.bounds.min[0], 3);
    expect(floorBox.max.x).toBeCloseTo(area6.bounds.max[0], 3);
    expect(floorBox.max.y).toBeCloseTo(area6.floor_level, 3);
    expect(floorBox.min.z).toBeCloseTo(area6.bounds.min[2], 3);
    expect(floorBox.max.z).toBeCloseTo(area6.bounds.max[2], 3);

    // Fixed ceiling: x in [-2.6, 1.4], z in [-70, -66], above spiked slab rest (-0.5)
    const ceilBox = new THREE.Box3().setFromObject(byName.get('keyroom_fixed_ceiling')!);
    expect(ceilBox.min.x).toBeCloseTo(area6.bounds.min[0], 3);
    expect(ceilBox.max.x).toBeCloseTo(area6.bounds.max[0], 3);
    expect(ceilBox.max.y).toBeGreaterThan(area6.bounds.max[1]);
    expect(ceilBox.min.z).toBeCloseTo(area6.bounds.min[2], 3);
    expect(ceilBox.max.z).toBeCloseTo(area6.bounds.max[2], 3);

    // Central key pedestal sits on floor y = -3.5 around [-0.6, -3.0, -68] inside Area 6 bounds
    const pedBox = new THREE.Box3().setFromObject(unit.keyPedestal);
    expect(pedBox.min.y).toBeCloseTo(area6.floor_level, 3);
    expect(pedBox.max.y).toBeGreaterThan(-2.5);
    expect(pedBox.min.x).toBeGreaterThan(area6.bounds.min[0]);
    expect(pedBox.max.x).toBeLessThan(area6.bounds.max[0]);
    expect(pedBox.min.z).toBeGreaterThan(area6.bounds.min[2]);
    expect(pedBox.max.z).toBeLessThan(area6.bounds.max[2]);

    // Spiked ceiling slab at rest sits inside horizontal room bounds with underside at -0.5
    expect(unit.spikedCeiling.position.y).toBeCloseTo(KEYROOM_SPIKED_CEILING.restUndersideY, 4);
    const slabBox = new THREE.Box3().setFromObject(byName.get('keyroom_spiked_slab')!);
    expect(slabBox.min.x).toBeCloseTo(-2.1, 3);
    expect(slabBox.max.x).toBeCloseTo(0.9, 3);
    expect(slabBox.min.y).toBeCloseTo(area6.bounds.max[1], 3);
    expect(slabBox.min.z).toBeCloseTo(-69.25, 3);
    expect(slabBox.max.z).toBeCloseTo(-66.75, 3);

    unit.dispose();
  });

  it('controls spiked ceiling descent via setCeilingHeight(y), counter-rotates gears, moves counterweights, and supports key/door/torch states', () => {
    const unit = buildKeyroomUnit({ seed: 7, tier: 'rough', torchesLit: true });

    const largeGear = unit.group.getObjectByName('keyroom_gear_large')!;
    const smallGear = unit.group.getObjectByName('keyroom_gear_small')!;
    const counterweights = unit.group.getObjectByName('keyroom_counterweights_iron')!;
    const keyMesh = unit.keyPedestal.getObjectByName('keyroom_bronze_key')!;
    const entryDoor = unit.group.getObjectByName('keyroom_door_entry')!;
    const exitDoor = unit.group.getObjectByName('keyroom_door_exit')!;

    const cwRestY = counterweights.position.y;
    expect(largeGear.rotation.x).toBeCloseTo(0, 5);
    expect(smallGear.rotation.x).toBeCloseTo(0, 5);

    // Descend spiked ceiling to S07 state (0.7 m down -> y = -1.2)
    unit.setCeilingHeight(KEYROOM_SPIKED_CEILING.s07UndersideY);
    expect(unit.spikedCeiling.position.y).toBeCloseTo(-1.2, 4);
    expect(counterweights.position.y).toBeGreaterThan(cwRestY);
    expect(largeGear.rotation.x).toBeGreaterThan(0);
    expect(smallGear.rotation.x).toBeLessThan(0);

    // Clamping bounds: never above rest (-0.5) and never below floor (-3.5)
    unit.setCeilingHeight(10);
    expect(unit.spikedCeiling.position.y).toBeCloseTo(KEYROOM_SPIKED_CEILING.restUndersideY, 4);
    unit.setCeilingHeight(-20);
    expect(unit.spikedCeiling.position.y).toBeCloseTo(KEYROOM_SPIKED_CEILING.minUndersideY, 4);

    // Key pedestal interaction & drop doors
    expect(keyMesh.visible).toBe(true);
    unit.setKeyTaken(true);
    expect(keyMesh.visible).toBe(false);

    unit.setDoorsShut(true, true);
    expect(entryDoor.position.y).toBeCloseTo(KEYROOM_DOORS.entry.shutCenterY, 4);
    expect(exitDoor.position.y).toBeCloseTo(KEYROOM_DOORS.exit.shutCenterY, 4);
    unit.setDoorDrop(-1, 2);
    expect(entryDoor.position.y).toBeCloseTo(KEYROOM_DOORS.entry.openCenterY, 4);
    expect(exitDoor.position.y).toBeCloseTo(KEYROOM_DOORS.exit.shutCenterY, 4);
    unit.setDoorsShut(false, true);
    expect(entryDoor.position.y).toBeCloseTo(KEYROOM_DOORS.entry.openCenterY, 4);
    expect(exitDoor.position.y).toBeCloseTo(KEYROOM_DOORS.exit.shutCenterY, 4);

    // look round 19: a slab is drawn where the walk's solid stands, through its whole travel
    for (const progress of [0, 0.2, 0.35, 0.36, 0.675, 1]) {
      unit.setDoorDrop(progress, progress);
      const [entrySolid, farSolid] = KEY_ROOM_SLABS;
      expect(entryDoor.position.y).toBeCloseTo(keyRoomSlabCentreY(entrySolid, progress), 4);
      expect(exitDoor.position.y).toBeCloseTo(keyRoomSlabCentreY(farSolid, progress), 4);
    }
    unit.setDoorDrop(-1, 2);
    expect(entryDoor.position.y).toBeCloseTo(KEYROOM_DOORS.entry.openCenterY, 4);
    expect(exitDoor.position.y).toBeCloseTo(KEYROOM_DOORS.exit.shutCenterY, 4);
    unit.setDoorsShut(true, true);

    // Flickering wall torches animate via update(t) and extinguish cleanly for SP5 dark start
    const intensities: number[] = [];
    for (const t of [0, 0.17, 0.51, 1.33, 2.9]) {
      unit.update(t);
      intensities.push(unit.lights[0].intensity);
    }
    expect(Math.min(...intensities)).toBeGreaterThan(2.0);
    expect(Math.max(...intensities) - Math.min(...intensities)).toBeGreaterThan(0.05);

    unit.setTorchesLit(false);
    expect(unit.lights[0].visible).toBe(false);
    expect(unit.lights[0].intensity).toBe(0);
    expect(unit.lights[1].visible).toBe(false);
    expect(unit.lights[1].intensity).toBe(0);

    expect(() => unit.dispose()).not.toThrow();
  });

  it('the fires\' light thrown back by the way-in wall is nothing with both fires out, and its share is 0.45 at most', () => {
    // the lead's ruling A (look round 4): the bounce is the fires' own light, not a fill
    expect(KEYROOM_LOOK.wallBounceReflectance).toBeLessThanOrEqual(0.45);

    const unit = buildKeyroomUnit({ seed: 7, tier: 'rough', torchesLit: true });
    unit.update(0.5);
    expect(unit.fireShade.krFireA.value.w).toBeGreaterThan(0);
    expect(unit.fireShade.krFireB.value.w).toBeGreaterThan(0);
    unit.setTorchesLit(false);
    unit.update(0.6);
    // the shader is given strength 0 for both fires
    expect(unit.fireShade.krFireA.value.w).toBe(0);
    expect(unit.fireShade.krFireB.value.w).toBe(0);

    // and in the shader every part of the bounce is a product of a fire's strength: the wall is lit by
    // krWallLit alone (fire.w times its slope over the square of the distance), the sum is of e times geometry
    const material = new THREE.MeshStandardMaterial();
    addSlabShade(material, unit.fireShade);
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: THREE.ShaderLib.standard.vertexShader,
      fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    };
    (material.onBeforeCompile as unknown as (s: typeof shader) => void)(shader);
    const glsl = shader.fragmentShader;
    expect(glsl).toMatch(/float krWallLit\(vec4 fire, vec3 q\) \{[^}]*return fire\.w \* /);
    expect(glsl).toMatch(/float e = \(krWallLit\(fireA, q\) \+ krWallLit\(fireB, q\)\) \* /);
    expect(glsl).toMatch(/sum \+= e \* /);
    expect(glsl).toMatch(/return sum \* KR_BOUNCE_SHARE;/);
    expect(glsl).toContain('reflectedLight.indirectDiffuse += krFireColor * krWallBounce(krFireA, krFireB, krNw)');
    expect((glsl.match(/indirectDiffuse \+=/g) ?? []).length).toBe(1);
    expect(shader.uniforms.krFireA).toBe(unit.fireShade.krFireA);
    material.dispose();

    // the same on the room's bronze (addBronzeShade): the same working, the same share, the same fires
    const bronze = new THREE.MeshStandardMaterial();
    addBronzeShade(bronze, unit.fireShade);
    const bronzeShader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: THREE.ShaderLib.standard.vertexShader,
      fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    };
    (bronze.onBeforeCompile as unknown as (s: typeof bronzeShader) => void)(bronzeShader);
    const bronzeGlsl = bronzeShader.fragmentShader;
    expect(bronzeGlsl).toMatch(/float krWallLit\(vec4 fire, vec3 q\) \{[^}]*return fire\.w \* /);
    expect(bronzeGlsl).toMatch(/float e = \(krWallLit\(fireA, q\) \+ krWallLit\(fireB, q\)\) \* /);
    expect(bronzeGlsl).toMatch(/return sum \* KR_BOUNCE_SHARE;/);
    expect((bronzeGlsl.match(/indirectDiffuse \+=/g) ?? []).length).toBe(1);
    expect((bronzeGlsl.match(/const float KR_BOUNCE_SHARE = ([0-9.]+);/) ?? [])[1]).toBe((glsl.match(/const float KR_BOUNCE_SHARE = ([0-9.]+);/) ?? [])[1]);
    expect(bronzeShader.uniforms.krFireA).toBe(unit.fireShade.krFireA);
    bronze.dispose();
    unit.dispose();
  });

  it('tags group, sub-groups, and every code-staged mesh as stand-ins (userData.isStandIn = true, unit = keyroom, areaId = 6)', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    for (const grp of [unit.group, unit.spikedCeiling, unit.keyPedestal]) {
      expect(grp.userData.isStandIn).toBe(true);
      expect(grp.userData.standin).toBe(true);
      expect(grp.userData.unit).toBe(KEYROOM_UNIT);
      expect(grp.userData.areaId).toBe(KEYROOM_AREA_ID);
    }

    let meshCount = 0;
    unit.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshCount += 1;
        expect(obj.userData.isStandIn).toBe(true);
        expect(obj.userData.standin).toBe(true);
        expect(obj.userData.unit).toBe(KEYROOM_UNIT);
        expect(obj.userData.areaId).toBe(KEYROOM_AREA_ID);
      }
    });
    expect(meshCount).toBe(unit.meshes.length);
    unit.dispose();
  });

  it('the flames stand taller and begin at the torch head, the outer body blue at its root, on this unit\'s own copies (look round 5)', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    const text = (name: string): string => {
      const mesh = unit.meshes.find((m) => m.name === name)!;
      return (mesh.material as THREE.ShaderMaterial).fragmentShader;
    };
    const core = text('keyroom_torch_flame_core_0');
    const outer = text('keyroom_torch_flame_outer_0');
    const blue = KEYROOM_LOOK.flameRootBlueLinear.map((v) => v.toFixed(3)).join(', ');
    for (const t of [core, outer]) {
      // the shared plume's own numbers are replaced: if the shared text changes, this says so
      expect(t).not.toContain('float crest = 0.30 + 0.62 *');
      expect(t).not.toContain('smoothstep(0.45, 1.0, abs(x))');
      expect(t).toContain(`float crest = ${KEYROOM_LOOK.flameCrest[0].toFixed(3)}`);
    }
    expect(outer).toContain(`smoothstep(${KEYROOM_LOOK.flameRoot[0].toFixed(3)}, ${KEYROOM_LOOK.flameRoot[1].toFixed(3)}, y)`);
    expect(core).toContain(`smoothstep(${(KEYROOM_LOOK.flameRoot[0] + KEYROOM_LOOK.flameCoreRootLift).toFixed(3)}, ${(KEYROOM_LOOK.flameRoot[1] + KEYROOM_LOOK.flameCoreRootLift).toFixed(3)}, y)`);
    expect(outer).toContain(blue);
    expect(core).not.toContain(blue);
    // the blue root is fire: blue is its strongest part
    expect(KEYROOM_LOOK.flameRootBlueLinear[2]).toBeGreaterThan(KEYROOM_LOOK.flameRootBlueLinear[0]);
    unit.dispose();
  });

  it('at the kit\'s keyroom.test camera the far torch\'s flame stands clear of the spikes (look round 6)', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'film' });
    unit.setCeilingHeight(KEYROOM_SPIKED_CEILING.s07UndersideY);
    unit.group.updateMatrixWorld(true);
    const cam = (area6 as unknown as { cameras: Array<{ picture: string; p: number[] }> }).cameras.find((c) => c.picture === 'P07')!;
    const eye = new THREE.Vector3(cam.p[0], cam.p[1], cam.p[2]);
    const spikes = unit.meshes.find((m) => m.name === 'keyroom_bronze_spikes')!;
    expect((spikes as THREE.InstancedMesh).count).toBe(84);
    const core = unit.meshes.find((m) => m.name === 'keyroom_torch_flame_core_0')!;
    const foot = core.getWorldPosition(new THREE.Vector3());
    const ray = new THREE.Raycaster();
    let hidden = 0;
    let all = 0;
    // the flame's body: from the torch's head 0.35 m up, 0.05 m to either side
    for (const dy of [0, 0.07, 0.14, 0.21, 0.28, 0.35]) {
      for (const dx of [-0.05, 0, 0.05]) {
        const to = new THREE.Vector3(foot.x + dx, foot.y - 0.04 + dy, foot.z);
        const dir = to.clone().sub(eye);
        ray.set(eye, dir.clone().normalize());
        ray.far = dir.length();
        all += 1;
        if (ray.intersectObject(spikes, false).length > 0) hidden += 1;
      }
    }
    // the middle of the flame is free, and no more than a sixth of its body stands behind a spike
    expect(hidden / all).toBeLessThanOrEqual(1 / 6);
    unit.dispose();
  });
  it('keeps the slab and its spikes clear of the back lining and of the far flame through the whole travel', () => {
    // look round 17, the lead's note of 8:21 PM: the lined room must clear the animated slab and the full far flame
    const unit = buildKeyroomUnit({ tier: 'film' });
    const blocks = unit.meshes.find((m) => m.name === 'keyroom_wall_blocks')!;
    const p = blocks.geometry.getAttribute('position');
    // the lining's face: the wall blocks' points between the side walls, behind the slab's far edge
    let face = -Infinity;
    for (let i = 0; i < p.count; i += 1) {
      const x = p.getX(i);
      const z = p.getZ(i);
      if (x > -2.3 && x < 1.1 && z < -69.0 && z > -69.45) face = Math.max(face, z);
    }
    expect(face).toBeGreaterThan(-69.41);
    const rest = KEYROOM_SPIKED_CEILING.restUndersideY;
    const low = KEYROOM_SPIKED_CEILING.minUndersideY;
    for (let k = 0; k <= 30; k += 1) {
      unit.setCeilingHeight(rest + ((low - rest) * k) / 30);
      unit.update(k * 0.37);
      unit.group.updateMatrixWorld(true);
      const slab = new THREE.Box3();
      const flame = new THREE.Box3();
      for (const m of unit.meshes) {
        if (/spiked_slab|spikes/.test(m.name)) slab.union(new THREE.Box3().setFromObject(m, true));
        if (/flame/.test(m.name)) {
          const b = new THREE.Box3().setFromObject(m, true);
          if (b.min.z < -69.3) flame.union(b);
        }
      }
      expect(flame.isEmpty()).toBe(false);
      // the slab's far edge stands before the lining's face, and the whole far flame behind the slab's far edge
      expect(slab.min.z - face).toBeGreaterThanOrEqual(0.1);
      expect(slab.min.z - flame.max.z).toBeGreaterThanOrEqual(0.3);
    }
    unit.dispose();
  });
});

describe('key room look round 25 (a trial): the far wall\'s shadow on the return posts', () => {
  const far: [number, number, number] = [-1.45, -1.93, -69.4];
  const right: [number, number, number] = [0.8, -1.68, -67.4];

  it('keeps a flame\'s light only where the line to the stone passes through the far door\'s opening', () => {
    // the right wall torch reaches neither post: the wall stands in every line
    expect(returnPostShare(right, [-1.6, -2.4, -70.6])).toBe(0);
    expect(returnPostShare(right, [1.6, -2.4, -70.6])).toBe(0);
    // the far wall torch: nothing on the post on its own side, the low front corner of the other through the opening
    expect(returnPostShare(far, [-1.6, -2.4, -70.6])).toBe(0);
    expect(returnPostShare(far, [1.46, -2.6, -70.89])).toBe(1);
    // above the line under the door's head the wall stands in the way; so does the wall beside the opening
    expect(returnPostShare(far, [1.46, -1.0, -70.89])).toBe(0);
    expect(returnPostShare(far, [1.86, -2.6, -70.3])).toBe(0);
    // the slab hanging lower shuts the opening; a stone on the room's side of the wall is never touched
    expect(returnPostShare(far, [1.46, -2.6, -70.89], -3.5)).toBe(0);
    expect(returnPostShare(far, [0.4, -2.6, -69.8])).toBe(1);
  });

  it('is laid once on a lit standard material, adds one line to the renderer\'s point light loop, and leaves others alone', () => {
    const u = createPostShade();
    const stone = new THREE.MeshStandardMaterial();
    expect(addReturnPostShade(stone, u)).toBe(KEYROOM_LOOK.returnPosts.on);
    expect(addReturnPostShade(stone, u)).toBe(false);
    expect(addReturnPostShade(new THREE.MeshBasicMaterial(), u)).toBe(false);
    if (!KEYROOM_LOOK.returnPosts.on) return;
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: '#include <common>',
      fragmentShader: '#include <common>\nvoid main() {\n#include <lights_fragment_begin>\n}',
    };
    stone.onBeforeCompile(shader as never, null as never);
    expect(shader.uniforms.krPostA).toBe(u.krPostA);
    expect(shader.fragmentShader.split('krPostWall( pointLight.position, geometryPosition )').length).toBe(2);
    expect(shader.fragmentShader).toContain('RE_Direct( directLight');
    expect(stone.customProgramCacheKey()).toContain('keyroom_post_shade_1');
  });

  it('changes nothing of the room: no light, mesh or material of the unit differs with the posts absent', () => {
    const unit = buildKeyroomUnit({ tier: 'preview' });
    const lights: number[] = [];
    unit.update(1.25);
    unit.group.traverse((o) => { if ((o as THREE.PointLight).isPointLight) lights.push((o as THREE.PointLight).intensity); });
    expect(lights.length).toBe(2);
    for (const v of lights) expect(v).toBeGreaterThan(40);
    unit.group.traverse((o) => {
      const of = (o as THREE.Mesh).material;
      if (!of) return;
      for (const one of Array.isArray(of) ? of : [of]) expect(one.userData.krPostShade).toBeUndefined();
    });
    unit.dispose();
  });
});
