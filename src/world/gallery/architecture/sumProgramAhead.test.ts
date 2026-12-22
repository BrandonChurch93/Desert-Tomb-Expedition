import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createSumProgramAhead } from './sumProgramAhead';

// Mail 672 point 3 (Ruling 538lu item 3): the light sum's program is made by the first sum, with every torch out.

function quads(n: number): THREE.ShaderMaterial[] {
  const out: THREE.ShaderMaterial[] = [];
  for (let i = 0; i < n; i++) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { tLayer: { value: null }, uScale: { value: 0 } },
      blending: THREE.AdditiveBlending,
    });
    mat.visible = false;
    out.push(mat);
  }
  return out;
}

/** What a sum would draw: the quads that are shown, as three sees them. */
function drawn(mats: readonly THREE.ShaderMaterial[]): Array<{ i: number; sheet: unknown; scale: unknown }> {
  const out: Array<{ i: number; sheet: unknown; scale: unknown }> = [];
  mats.forEach((m, i) => {
    if (m.visible) out.push({ i, sheet: m.uniforms.tLayer!.value, scale: m.uniforms.uScale!.value });
  });
  return out;
}

describe('gallery light sum: its program is made by the first sum (Mail 672 point 3)', () => {
  it('with every torch out, the first sum draws one quad with no sheet and scale 0, and puts it back', () => {
    const mats = quads(16);
    const sheet = new THREE.Texture();
    mats[0]!.uniforms.tLayer!.value = sheet;
    const ahead = createSumProgramAhead(mats);
    expect(ahead.made()).toBe(false);

    const giveBack = ahead.lend();
    expect(drawn(mats)).toEqual([{ i: 0, sheet: null, scale: 0 }]);
    giveBack();

    expect(ahead.made()).toBe(true);
    expect(drawn(mats)).toEqual([]);
    expect(mats[0]!.uniforms.tLayer!.value).toBe(sheet);
    expect(mats[0]!.uniforms.uScale!.value).toBe(0);
    for (const m of mats) m.dispose();
    sheet.dispose();
  });

  it('borrows once only: a later sum with every torch out draws no quad, as before', () => {
    const mats = quads(4);
    const ahead = createSumProgramAhead(mats);
    ahead.lend()();
    const giveBack = ahead.lend();
    expect(drawn(mats)).toEqual([]);
    giveBack();
    expect(drawn(mats)).toEqual([]);
    for (const m of mats) m.dispose();
  });

  it('borrows nothing when a torch is lit at the first sum: the lit quad is drawn as it stands', () => {
    const mats = quads(4);
    const sheet = new THREE.Texture();
    mats[2]!.uniforms.tLayer!.value = sheet;
    mats[2]!.uniforms.uScale!.value = 0.75;
    mats[2]!.visible = true;
    const ahead = createSumProgramAhead(mats);

    const giveBack = ahead.lend();
    expect(drawn(mats)).toEqual([{ i: 2, sheet, scale: 0.75 }]);
    giveBack();

    expect(ahead.made()).toBe(true);
    expect(drawn(mats)).toEqual([{ i: 2, sheet, scale: 0.75 }]);
    for (const m of mats) m.dispose();
    sheet.dispose();
  });

  it('does nothing where the hall has no sheet of light', () => {
    const ahead = createSumProgramAhead([]);
    ahead.lend()();
    expect(ahead.made()).toBe(false);
  });
});
