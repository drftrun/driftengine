import { expect, test } from 'vitest';

import { DEFAULT_ROUGHNESS } from '../../vertexDefaults.ts';
import { FLAT_VERT } from '../../shaders/generated/flat.wgsl.ts';
import { absentLocations, sharedAttributes, withoutAbsent } from './absentAttributes.ts';
import { sharedOf, vertexBufferLayouts } from './buffers.ts';

/** What a vertex stage asks its buffers for, by location. */
const asked = (code: string): number[] =>
  [...(/fn main\((.*)\) ->/.exec(code)?.[1] ?? '').matchAll(/@location\((\d+)\)/g)]
    .map(([, location]) => Number(location))
    .sort((a, b) => a - b);
const PLAIN = { positions: true, normals: true, colors: true, emissive: true };

/*
 * The text is what the generator writes and its shape is not promised anywhere, so each variant is held to
 * the one this reads: an attribute not found is left to be fetched, which draws right and is why this exists.
 */
test('A VERTEX STAGE ASKS FOR NOTHING ITS MESH HAS NOT GOT, in every variant', () => {
  const expected: Record<string, number[]> = {
    none: [0, 1, 2, 3],
    morphed: [0, 1, 2, 3],
    /* A batch's matrix and tint are its own buffer's, whatever the mesh has at those locations. */
    instanced: [0, 1, 2, 3, 11, 12, 13, 14, 15],
    'animated+instanced': [0, 1, 2, 3, 11, 12, 13, 14, 15],
  };
  for (const [variant, locations] of Object.entries(expected)) {
    const instanced = variant.includes('instanced');
    const whole = FLAT_VERT.cut(variant, new Set());
    const { code, gone } = withoutAbsent(whole, absentLocations(PLAIN, instanced));
    expect(asked(code), variant).toEqual(locations);
    expect(code, `${variant}: no hole left in the list`).not.toMatch(/\(, |, ,|, \) ->/);
    /* And its pipeline offers it no more than it asks for. */
    const offered = vertexBufferLayouts(PLAIN, instanced, gone).flatMap(({ attributes }) =>
      [...attributes].map(({ shaderLocation }) => shaderLocation),
    );
    for (const location of gone) expect(offered, variant).not.toContain(location);
  }
});

test('what is gone reads as it did: the value a vertex was given where its mesh had none', () => {
  const { code } = withoutAbsent(
    FLAT_VERT.cut('none', new Set()),
    absentLocations({ ...PLAIN, uvs: true }, false),
  );
  expect(code).toContain(`aRoughness_1 = ${DEFAULT_ROUGHNESS};`);
  expect(code, 'no glow colour is the albedo, not black').toContain(
    'aEmissiveColor_1 = vec3<f32>(-1.0, -1.0, -1.0);',
  );
  expect(code).toContain('aTangent_1 = vec4<f32>(1.0, 0.0, 0.0, 1.0);');
  expect(code, 'in the sun, opaque, and as thick as it says').toContain(
    'aChannel_1 = vec4<f32>(0.0, 1.0, 1.0, 1.0);',
  );
  expect(code, 'what the mesh has is still read').toContain('aUv_1 = aUv;');
});

test('an attribute written some other way is left as it was', () => {
  const odd = 'fn main(@location(7) aRoughness: f32) -> Out {\nx = aRoughness * 2.0;\n}';
  const { code, gone } = withoutAbsent(odd, absentLocations(PLAIN, false));
  expect(code).toBe(odd);
  expect(gone.size).toBe(0);
});

test('A COLOUR EVERY VERTEX SHARES IS HANDED OVER ONCE A DRAW, in every variant, and one that differs is not', () => {
  const same = { ...PLAIN, 'colors~constant': true, 'emissive~constant': true };
  for (const variant of ['none', 'instanced', 'animated+instanced', 'skinned', 'morphed']) {
    const whole = FLAT_VERT.cut(variant, new Set());
    const { code, gone } = withoutAbsent(whole, sharedAttributes(whole, same));
    expect([...gone].sort(), variant).toEqual([2, 3]);
    expect(code, variant).toMatch(/aColor_1 = \w+\.uShared\.xyz;/);
    expect(code, variant).toMatch(/aEmissive_1 = \w+\.uShared\.w;/);
    expect(sharedAttributes(whole, PLAIN).size, variant).toBe(0);
  }
});

test('and it is the colour and the glow the mesh was made with', () => {
  const constantValues = new Float32Array(16 * 4).map((_, i) => i);
  expect([...sharedOf({ constantValues })]).toEqual([8, 9, 10, 12]);
});
