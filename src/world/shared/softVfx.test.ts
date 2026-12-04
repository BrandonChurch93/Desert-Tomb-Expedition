// Unit tests for the shared soft effects (src/world/shared): round dust motes, thread cobwebs, torch flame plumes
// and the still views that look at them. The still cameras are checked against world/layout.json.

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import layoutData from '../../../world/layout.json';
import { buildBridgeUnit } from '../bridge/index';
import { buildKeyroomUnit } from '../keyroom/index';
import { buildRampUnit } from '../ramp/index';
import { buildTreasuryUnit } from '../treasury/index';
import {
  createTorchPlumeGeometry,
  createTorchPlumeMaterials,
  setTorchPlumeTime,
  TORCH_PLUME_HEIGHT,
  TORCH_PLUME_WIDTH,
} from './softFlames';
import { createSoftMoteGeometry, softenMoteMaterial, SOFT_MOTE_SPREAD } from './softMotes';
import { softenDustSheetMaterial, threadCobwebMaterial } from './softWebs';
import { isVfxStillView, VFX_STILL_VIEWS } from './vfxStillViews';

interface LayoutCameraJson {
  picture: string;
  p: number[];
  look_at: number[];
  vfov_deg: number;
}
interface LayoutAreaJson {
  id: string;
  cameras?: LayoutCameraJson[];
}

const MESH_BASIC_CHUNKS = {
  vertexShader: '#include <common>\nvoid main() {\n#include <begin_vertex>\n#include <project_vertex>\n}',
  fragmentShader: '#include <common>\nvoid main() {\n#include <map_fragment>\n}',
};

function compile(material: THREE.Material): { vertexShader: string; fragmentShader: string } {
  const shader = { ...MESH_BASIC_CHUNKS };
  (material.onBeforeCompile as unknown as (s: typeof shader) => void)(shader);
  return shader;
}

function collect(root: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh);
  });
  return out;
}

describe('src/world/shared soft effects', () => {
  it('draws a mote as a card facing the eye with a round falloff that ends before the card edge', () => {
    const base = new THREE.MeshBasicMaterial({ color: 0xf5cf8c, opacity: 0.5 });
    const mote = softenMoteMaterial(base);
    expect(mote).toBe(base);
    expect(mote.transparent).toBe(true);
    expect(mote.depthWrite).toBe(false);
    expect(mote.blending).toBe(THREE.AdditiveBlending);
    expect(softenMoteMaterial(new THREE.MeshBasicMaterial(), { additive: false }).blending).toBe(THREE.NormalBlending);

    const shader = compile(mote);
    expect(shader.vertexShader).not.toContain('#include <project_vertex>');
    expect(shader.vertexShader).toContain('mvPosition.xy += position.xy * moteScale');
    expect(shader.fragmentShader).toContain('exp(-moteR2');
    expect(shader.fragmentShader).toContain('smoothstep(0.55, 1.0, moteR2)');

    const geometry = createSoftMoteGeometry(0.01);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.max.x).toBeCloseTo(0.01 * SOFT_MOTE_SPREAD, 6);
    expect(geometry.getAttribute('uv')).toBeDefined();
    expect(geometry.index!.count).toBe(6);
  });

  it('draws a cobweb sheet as threads that fade out before the sheet edge', () => {
    const web = threadCobwebMaterial(new THREE.MeshStandardMaterial({ opacity: 0.28 }));
    expect(web.transparent).toBe(true);
    expect(web.depthWrite).toBe(false);
    const shader = compile(web);
    expect(shader.vertexShader).toContain('vWebUv = uv;');
    expect(shader.fragmentShader).toContain('webFade');
    expect(shader.fragmentShader).toContain('1.0 - smoothstep(0.62, 0.96, webR)');
  });

  it('draws a hanging dust sheet as streaks that fade out before every edge', () => {
    const sheet = softenDustSheetMaterial(new THREE.MeshBasicMaterial({ opacity: 0.19 }));
    expect(sheet.transparent).toBe(true);
    expect(sheet.depthWrite).toBe(false);
    const shader = compile(sheet);
    expect(shader.vertexShader).toContain('vSheetUv = uv;');
    expect(shader.fragmentShader).toContain('diffuseColor.a *= sheetEdge.x * sheetEdge.y * sheetStreak;');
    expect(shader.fragmentShader).toContain('0.620 + 0.380 * sin(');
    expect(compile(softenDustSheetMaterial(new THREE.MeshBasicMaterial(), { streak: 0.12 })).fragmentShader).toContain('0.880 + 0.120 * sin(');

    const keyroom = buildKeyroomUnit({ seed: 7, tier: 'rough' });
    const sheets = collect(keyroom.group).filter((m) => m.name === 'keyroom_dust_sheets');
    expect(sheets.length).toBe(1);
    expect((sheets[0].material as THREE.Material).userData.softSheet).toBe(true);
    keyroom.dispose();
  });

  it('stands a torch plume where the old flame stood and moves it with time', () => {
    const geometry = createTorchPlumeGeometry(0.05, 0.2);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    expect(box.min.y).toBeCloseTo(-0.1, 6);
    expect(box.max.y - box.min.y).toBeCloseTo(0.2 * TORCH_PLUME_HEIGHT, 6);
    expect(box.max.x - box.min.x).toBeCloseTo(0.05 * TORCH_PLUME_WIDTH, 6);
    expect(box.max.z - box.min.z).toBeCloseTo(0.05 * TORCH_PLUME_WIDTH, 6);
    expect(geometry.index!.count).toBe(12);

    const materials = createTorchPlumeMaterials('test');
    expect(materials.flameCore.name).toBe('test_flame_core');
    expect(materials.flameCore.blending).toBe(THREE.AdditiveBlending);
    expect(materials.flameCore.depthWrite).toBe(false);
    setTorchPlumeTime(materials, 2.5);
    expect(materials.flameCore.uniforms.uTime.value).toBe(2.5);
    expect(materials.flameOuter.uniforms.uTime.value).toBeCloseTo(6.2, 6);
  });

  it('leaves no cone flame, no solid mote and no plain web film in the ramp, treasury, bridge and key room', () => {
    const units = [
      buildRampUnit({ seed: 7, tier: 'rough' }),
      buildTreasuryUnit({ seed: 7, tier: 'rough' }),
      buildBridgeUnit({ seed: 7, tier: 'rough' }),
      buildKeyroomUnit({ seed: 7, tier: 'rough' }),
    ];
    for (const unit of units) {
      const meshes = collect(unit.group);
      const flames = meshes.filter((m) => /flame/.test(m.name));
      const motes = meshes.filter((m) => /dust_?mote/i.test(m.name) || /dust_?mote/i.test((m.material as THREE.Material).name));
      const webs = meshes.filter((m) => /cobweb/.test(m.name));
      expect(flames.length).toBeGreaterThan(0);
      expect(motes.length).toBeGreaterThan(0);
      expect(webs.length).toBeGreaterThan(0);
      for (const f of flames) {
        expect(f.geometry.type).not.toBe('ConeGeometry');
        expect((f.material as THREE.ShaderMaterial).isShaderMaterial).toBe(true);
      }
      for (const m of motes) {
        expect(m.geometry.type).toBe('PlaneGeometry');
        expect((m.material as THREE.Material).userData.softMote).toBe(true);
      }
      for (const w of webs) expect((w.material as THREE.Material).userData.softWeb).toBe(true);
      unit.update(1.25);
      unit.dispose();
    }
  });

  it('takes each still view from the layout camera of its room', () => {
    const areas = layoutData.areas as unknown as LayoutAreaJson[];
    for (const [name, view] of Object.entries(VFX_STILL_VIEWS)) {
      expect(isVfxStillView(name)).toBe(true);
      const area = areas.find((a) => String(a.id) === view.areaId)!;
      const camera = area.cameras!.find((c) => c.picture === view.picture)!;
      expect([...view.p]).toEqual(camera.p);
      expect([...view.lookAt]).toEqual(camera.look_at);
      expect(view.vfovDeg).toBe(camera.vfov_deg);
    }
    expect(isVfxStillView('gallery.look')).toBe(false);
  });
});
