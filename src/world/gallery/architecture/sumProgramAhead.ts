// Mail 672 point 3 (Ruling 538lu item 3, play defect): the program of the Hall's light sum (the `arch_light_*`
// quads) is made by the first sum the Hall draws, not by the sum in the frame a torch is lit.
//
// A quad is left out of the sum while its torch is out, so with every torch out the sum draws no quad and three
// makes no program for it. The first sum therefore borrows one quad: it is drawn with no sheet and a scale of 0,
// which adds exactly nothing to the sum (the blend adds colour times scale), and it is put back as it was.
// The engine's ready step cannot do this: it compiles in the world's scene, and the sum is drawn in a scene of its
// own (no lights, no fog), which is a different program for three.

/** What the lender needs of a sum quad's material. */
export interface SumQuadMaterial {
  visible: boolean;
  uniforms: Record<string, { value: unknown }>;
}

export interface SumProgramAhead {
  /** Call before a sum is drawn; call what it returns after the draw. */
  readonly lend: () => () => void;
  /** True once a sum has been drawn after `lend`: the program is made (by a lit quad or by the borrowed one). */
  readonly made: () => boolean;
}

const NOTHING = (): void => {};

export function createSumProgramAhead(materials: readonly SumQuadMaterial[]): SumProgramAhead {
  let made = false;
  return {
    lend: () => {
      if (made || materials.length === 0) return NOTHING;
      made = true;
      // A lit quad is drawn by this sum: its draw makes the program.
      if (materials.some((m) => m.visible)) return NOTHING;
      const mat = materials[0]!;
      const sheet = mat.uniforms.tLayer;
      const scale = mat.uniforms.uScale;
      const heldSheet = sheet?.value;
      const heldScale = scale?.value;
      // No sheet: the borrowed draw must not upload a picture. Scale 0: it adds nothing.
      if (sheet) sheet.value = null;
      if (scale) scale.value = 0;
      mat.visible = true;
      return () => {
        mat.visible = false;
        if (sheet) sheet.value = heldSheet;
        if (scale) scale.value = heldScale;
      };
    },
    made: () => made,
  };
}
