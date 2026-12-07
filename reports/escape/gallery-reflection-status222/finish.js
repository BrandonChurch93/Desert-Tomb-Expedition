// A material treatment for the staged left-hand pair only. The control supplies
// the weathered foot, which must remain identical under all three band finishes.
export function temperedGold(base, weatheredFoot) {
  const material = weatheredFoot(base);
  const previous = material.onBeforeCompile;
  material.name = 'Weathered carving and tempered shaft gilding';
  material.onBeforeCompile = function (shader, renderer) {
    previous.call(this, shader, renderer);
    const anchor = '#include <metalnessmap_fragment>';
    if (!shader.fragmentShader.includes(anchor)) throw new Error('Missing gold material anchor');
    shader.fragmentShader = shader.fragmentShader.replace(anchor, anchor + `
      float shaftBand = smoothstep(1.40, 1.55, vColumnY) * (1.0 - smoothstep(2.65, 3.16, vColumnY));
      float goldWeight = shaftBand * smoothstep(.30, .82, metalnessFactor);
      // Retain the texture's own roughness above the floor. A lower floor than
      // the satin trial tightens the lobe; attenuated leaf tempers its peak.
      roughnessFactor = mix(roughnessFactor, max(.41, roughnessFactor), goldWeight);
      diffuseColor.rgb *= mix(1.0, .46, goldWeight);
    `);
  };
  material.customProgramCacheKey = () => 'gallery-tempered-leaf-222';
  return material;
}
