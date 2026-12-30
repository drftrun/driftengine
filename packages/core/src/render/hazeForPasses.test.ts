import { expect, test } from 'vitest';
import { createEnvironment } from './environment.ts';
import { HAZE_FLOATS, HAZE_WGSL, writeHaze } from './hazeForPasses.ts';
import { FOG_GLSL } from './shaders/fog.ts';

const NAMES: Readonly<Record<string, string>> = {
  uFogColor: 'haze.color.rgb',
  uFogMedium: 'haze.medium',
  uFogRange: 'haze.range',
  uUnderwaterColor: 'haze.waterColor.rgb',
  uUnderwaterRise: 'haze.rise',
  uUnderwater: 'haze.water',
  uFogLayer2: 'haze.layer2',
  uFogGlowDir: 'haze.glowDir',
  uFogGlow: 'haze.glow',
};
/** Either text with nothing left but what it works out: no comments, no types, no way of saying a choice. */
function plain(text: string): string {
  let out = text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '')
    .replace(/uniform [^;]*;/g, '');
  for (const [from, to] of Object.entries(NAMES))
    out = out.replace(new RegExp(`\\b${from}\\b`, 'g'), to);
  return (
    out
      .replace(
        /\bfn (\w+)\(([^)]*)\) -> \w+/g,
        (_, name: string, args: string) => `${name}(${args.replace(/: \w+/g, '')})`,
      )
      .replace(/\bvec3f\b/g, 'vec3')
      /* select(no, yes, asked) and asked ? yes : no are one. */
      .replace(/= (.+) \? ([^:]+) : (.+);/g, '= select($3, $2, $1);')
      .replace(/\bwater \*= (.*);/g, 'water = water * $1;')
      .replace(/\b(float|bool|let|var)\s/g, '')
      .replace(/\bvec3 /g, '')
      .replace(/\{ (return [^;]*;|water = [^;]*;) \}/g, '$1')
      .replace(/\s+/g, '')
  );
}

test('A PASS OF ANOTHER PACKAGE HAS THE HAZE THE ENGINE HAS, line for line', () => {
  const [from, here] = [plain(FOG_GLSL), plain(HAZE_WGSL)];
  expect(here.length).toBeGreaterThan(2000);
  expect(here).toBe(from);
});

test('its numbers are where the block has them, and none is left over', () => {
  const env = createEnvironment();
  Object.assign(env, {
    fogColor: [0.1, 0.2, 0.3],
    fogDensity: 0.05,
    fogHeightFalloff: 0,
    fogStart: 2.6,
  });
  const out = new Float32Array(HAZE_FLOATS + 2).fill(-7);
  writeHaze(env, 1.5, out, 1);
  expect([out[0], out[HAZE_FLOATS + 1]]).toEqual([-7, -7]);
  expect([...out.subarray(1, HAZE_FLOATS + 1)]).not.toContain(-7);
  expect([...out.subarray(1, 4)].map((x) => Number(x.toFixed(4)))).toEqual([0.1, 0.2, 0.3]);
  expect(out[5]).toBeCloseTo(0.05, 6);
  expect(out[7]).toBe(1.5);
  expect(out[9]).toBeCloseTo(2.6, 6);
});
