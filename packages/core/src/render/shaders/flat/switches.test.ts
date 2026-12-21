import { expect, test } from 'vitest';
import { flatFrag } from './index.ts';
import type { FlatShaderOptions } from './index.ts';
import { LIT_PART_UNIFORMS, compiledOutUniforms } from './switches.ts';

/*
 * The names a lit program built without a part is told it has no location for. A name that stops matching the shader is
 * a lookup strict mode would let pass in silence, so each is found declared in the lit shader with every option on.
 */
test('EVERY UNIFORM A PART OF THE LIT STAGE READS ALONE IS DECLARED IN IT, and one two parts read stays while either does', () => {
  const all = {
    pointShadows: true,
    directionalShadows: true,
    environmentProbe: true,
    nightEmissive: true,
  } as unknown as FlatShaderOptions;
  const source = flatFrag(all);
  for (const names of Object.values(LIT_PART_UNIFORMS))
    for (const name of names) {
      const declared = new RegExp(`uniform\\s+(?:(?:lowp|mediump|highp)\\s+)?\\w+\\s+${name}\\b`);
      expect([name, declared.test(source)]).toEqual([name, true]);
    }
  expect(compiledOutUniforms(() => false).has('uClusterFrustum')).toBe(true);
  expect(compiledOutUniforms((part) => part === 'SURFACE_OVERLAY').has('uClusterFrustum')).toBe(
    false,
  );
  expect(compiledOutUniforms((part) => part === 'CLUSTERED_LIGHTS').has('uClusterFrustum')).toBe(
    false,
  );
});
