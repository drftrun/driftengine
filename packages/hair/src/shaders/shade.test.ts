import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

import { drawWgsl } from './draw.ts';
import { LOBES_WGSL } from './shade.ts';

/**
 * The lobes of hair, here and in the engine's lit shader.
 *
 * **Two transcriptions of one arithmetic**, since a card's hair is lit in GLSL and a strand's in WGSL written by hand, and somebody whose cards
 * become strands as one walks up to them may not change colour. This reads both and asks that they are the same line for line. That is all it
 * says: what holds the arithmetic itself is `render/hairLobes.test.ts` of the engine.
 */
const engine = readFileSync(
  new URL('../../../core/src/render/shaders/flat/hair.ts', import.meta.url),
  'utf8',
);

/** A shader's text with what the two languages spell differently, and what the two callers name differently, spelled one way. */
function plain(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\b(float|vec3|let|const|f32)\b/g, '')
    .replace(/vec3f|inverseSqrt/g, (one) => (one === 'vec3f' ? '' : 'inversesqrt'))
    .replace(/\bmToEye\b/g, 'v')
    .replace(/\bmTangent\b/g, 't')
    .replace(/\bmAlbedo\b/g, 'albedo')
    .replace(/\bhShift\b/g, 'shift')
    .replace(/[\s;]+/g, '')
    .replace(/[()]/g, '');
}

test('THE SAME HAIR AS THE LIT SHADER DRAWS ON A CARD, lobe for lobe', () => {
  const [from, here] = [plain(engine), plain(LOBES_WGSL)];
  for (const line of [
    'float cosD = max(cos(0.5 * abs(asin(sinO) - asin(sinI))), 1e-3)',
    'float cosPhi = dot(lp, vp) * inversesqrt(dot(lp, lp) * dot(vp, vp) + 1e-4)',
    'float cosHalfPhi = sqrt(clamp(0.5 + 0.5 * cosPhi, 0.0, 1.0))',
    'hairLongitudinal(beta + grow, x + 2.0 * hShift) * 0.25 * cosHalfPhi * hairFresnel(sqrt(clamp(0.5 + 0.5 * dot(l, mToEye), 0.0, 1.0)))',
    'float a = 1.0 / (1.19 / cosD + 0.36 * cosD)',
    'float h = cosHalfPhi * (1.0 + a * (0.6 - 0.8 * cosPhi))',
    'float fTT = hairFresnel(cosD * sqrt(clamp(1.0 - h * h, 0.0, 1.0)))',
    'hairLongitudinal(0.5 * beta + grow, x - hShift) * exp(-3.65 * cosPhi - 3.98) * (1.0 - fTT) * (1.0 - fTT) * backlit',
    'float ttPower = 0.5 * sqrt(clamp(1.0 - h * h * a * a, 0.0, 1.0)) / cosD',
    'float fTRT = hairFresnel(0.5 * cosD)',
    'hairLongitudinal(2.0 * beta + grow, x - 3.0 * hShift) * exp(17.0 * cosPhi - 16.78) * (1.0 - fTRT) * (1.0 - fTRT) * fTRT',
    '3.14159265 * (vec3(r) + tt * pow(fibre, vec3(ttPower)) + trt * pow(fibre, vec3(0.8 / cosD)))',
    'mix(wrapped, 1.0 - abs(sinI), 0.33)',
    'exp(-0.5 * x * x / (beta * beta)) / (2.5066283 * beta)',
    'return HAIR_F0 + (1.0 - HAIR_F0) * c * c * c * c * c',
    'shadow * pow(max(hue, vec3(1e-4)), vec3(1.0 - shadow))',
    'dot(mAlbedo, vec3(0.2126, 0.7152, 0.0722))',
  ]) {
    expect(from, `the engine: ${line}`).toContain(plain(line));
    expect(here, `here: ${line}`).toContain(plain(line));
  }
});

test('and by the same constants', async () => {
  const { HAIR_AREA, HAIR_F0, HAIR_MIN_BETA } =
    await import('../../../core/src/render/hairLobes.ts');
  expect(Number(/HAIR_F0 = ([\d.]+)/.exec(LOBES_WGSL)?.[1])).toBeCloseTo(HAIR_F0, 8);
  expect(Number(/HAIR_MIN_BETA = ([\d.]+)/.exec(LOBES_WGSL)?.[1])).toBe(HAIR_MIN_BETA);
  expect(Number(/HAIR_AREA = ([\d.]+)/.exec(LOBES_WGSL)?.[1])).toBe(HAIR_AREA);
});

test('A HAIR LEAVES NONE OF ITSELF TO THE FRAME’S OCCLUSION, whose noise on it was flecks and blotches', () => {
  /* The scene's alpha is the share of a pixel that the composite lets the occlusion darken: `sceneCoverage.ts` of the engine. */
  for (const samples of [1, 4])
    expect(drawWgsl(samples)).toContain('out.color = vec4f(applyOutputTransform(in.color), 0.0);');
});
