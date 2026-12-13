import { expect, test } from 'vitest';

import { HELD_MIP_FRAG } from '../heldMip.ts';
import { BLOOM_PREFILTER_FRAG } from './bloom.ts';
import { EXPOSURE_METER_FRAG } from './exposure.ts';
import { EXPOSURE_LOCAL_FRAG } from './localExposure.ts';
import { OUTPUT_TRANSFORM_GLSL } from './outputTransform.ts';
import { RUSH_FRAG } from './rush.ts';
import { SSR_TRACE_FRAG } from './ssrTrace.ts';
import { TEMPORAL_RESOLVE_FRAG } from './temporalResolve.ts';

/*
 * **EVERY PASS THAT AVERAGES THE FRAME HOLDS WHAT IT READS TO LIGHT.** Whether the hold works is a
 * question for a device, and `scripts/held-light-check.mjs` asks it one; what a device check run by
 * hand cannot do is notice a read added beside the held ones. So each stage's reads of the frame are
 * counted here, and every one is inside the hold.
 */
test.each([
  ['bloom', BLOOM_PREFILTER_FRAG, 'uSource'],
  ['the refraction copy', HELD_MIP_FRAG, 'uSource'],
  ['the exposure meter', EXPOSURE_METER_FRAG, 'uScene'],
  ['the local meter', EXPOSURE_LOCAL_FRAG, 'uScene'],
  ['the composite', RUSH_FRAG, 'uScene'],
  ['the temporal resolve', TEMPORAL_RESOLVE_FRAG, 'uScene'],
  ['the reflection trace', SSR_TRACE_FRAG, 'uSsrScene'],
])('%s reads the frame through heldLight', (_name, source, sampler) => {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  const reads = [...code.matchAll(new RegExp(`(?:textureLod|texelFetch)\\(${sampler},`, 'g'))];
  expect(reads.length).toBeGreaterThan(0);
  for (const read of reads) {
    /* An alpha alone is a share between 0 and 1 and no light at all. */
    if (/^[^;]*?, 0(?:\.0)?\)\.a\b/.test(code.slice(read.index))) continue;
    const around = code.slice(code.lastIndexOf(';', read.index) + 1, code.indexOf('}', read.index));
    expect(around, around).toContain('heldLight(');
  }
});

test('every forward pass holds what it writes, at every grade and none', () => {
  const body = OUTPUT_TRANSFORM_GLSL.slice(
    OUTPUT_TRANSFORM_GLSL.indexOf('vec3 applyOutputTransform'),
  );
  expect(body.indexOf('heldLight(c')).toBeGreaterThan(0);
  expect(body.indexOf('heldLight(c')).toBeLessThan(body.indexOf('uOutputTransform == 0'));
});
