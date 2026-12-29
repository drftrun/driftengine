/**
 * Is what `surfaceFromGlsl` says WGSL, to a compiler of it?
 *
 * The unit tests beside it hold what it says to what a person wrote out. This holds it to naga, over every kind of word a
 * surface can have in it, in the place the lit stage has for one: two that are drawn on a device by
 * `surface-glsl-check.mjs`, and one that calls every function there is. naga is not the browser's compiler, and a machine
 * without it skips, as `wgsl.test.mjs` does.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { surfaceFromGlsl } from '../packages/core/src/render/surfaceFromGlsl.ts';
import { hasNaga, validateWgsl } from './wgsl/compile.mjs';

const SKIP = hasNaga() ? false : 'naga is not installed (cargo install naga-cli --locked)';
const PAGE = readFileSync(new URL('../demo/dev/surfaceCode.ts', import.meta.url), 'utf8');

/** A surface with a stage round it that has what one is called with. */
const staged = (
  wgsl,
) => `fn customPicture(uv: vec2<f32>) -> vec4<f32> { return vec4<f32>(uv, 0.0, 1.0); }
${wgsl}
@fragment fn main(@location(0) p: vec3<f32>) -> @location(0) vec4<f32> {
  var a = p; var r = p.x; var m = p.y; var n = p; var o = p.z; var g = p;
  surfaceCode(&a, &r, &m, &n, &o, &g, p, p.xy, p, vec4<f32>(p, 1.0), vec4<f32>(p, 1.0));
  return vec4<f32>(a + n + g, r + m + o);
}`;

const compiles = (glsl) => validateWgsl(staged(surfaceFromGlsl(glsl).wgsl), 'surface');

const HEAD = `void surfaceCode(
  inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha,
  inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more
) {`;

test('what the device check draws compiles as well', { skip: SKIP }, () => {
  const texts = [...PAGE.matchAll(/\/\* glsl \*\/ `([\s\S]*?)`/g)].map((one) => one[1]);
  assert.equal(texts.length, 3, 'the page has the rust, the words and the names');
  for (const text of texts) compiles(text);
});

test(
  'EVERY FUNCTION AND EVERY OPERATOR A SURFACE HAS IS SAID IN WORDS WGSL TAKES',
  { skip: SKIP },
  () => {
    const each =
      'radians degrees sin cos tan asin acos atan sinh cosh tanh asinh acosh atanh exp log exp2 log2 sqrt ' +
      'inversesqrt abs sign floor ceil fract round roundEven trunc dFdx dFdy fwidth normalize';
    const lines = each.split(' ').map((name) => `albedo += ${name}(position);`);
    for (const name of each.split(' ').filter((one) => one !== 'normalize'))
      lines.push(`metal += ${name}(uv.x);`);
    compiles(`
precision highp float;
const float ONE = 1.0, TWO = 2.0;
vec3 held = vec3(0.5);
int ownCount(int n, uint bits) { return (n << 2) % 7 + int(bits >> 1u ^ 3u & 5u | 8u); }
float ownLast(float a);
${HEAD}
  ${lines.join('\n  ')}
  albedo = min(albedo, 1.0) + max(albedo, held) + clamp(albedo, 0.0, 1.0) + clamp(albedo, held, vec3(TWO));
  albedo += mod(albedo, TWO) + mod(albedo, held) + pow(held, vec3(2.2)) + step(0.1, held) + step(held, albedo);
  albedo += mix(albedo, held, 0.5) + mix(albedo, held, albedo) + smoothstep(0.0, 1.0, albedo) + smoothstep(held, vec3(1.0), albedo);
  metal += length(uv) + distance(uv, values.xy) + dot(albedo, normal) + atan(uv.y, uv.x) + cross(albedo, normal).x;
  normal = reflect(toEye, normal) + refract(toEye, normal, 0.7) + faceforward(normal, toEye, normal);
  mat3 turned = mat3(albedo, normal, held);
  mat2 small = mat2(1.0, 0.0, 0.0, 1.0);
  normal = turned * normal + normal * turned + turned[1];
  small = small * small + small * 2.0;
  uv = small * uv - uv / 2.0 + 1.0 - uv[0] + small[0][1];
  ivec2 cell = ivec2(uv);
  bool far = cell == ivec2(1, 2) ^^ uv != vec2(0.0) || !(metal > 0.5);
  if (far) { roughness = float(cell.x - -1); } else if (cell.y >= 2) roughness = ownLast(uv.x);
  else roughness = far ? 1. : .5e1;
  int i = 0;
  while (i < 4) { i++; if (i == 2) continue; if (i > 3) break; }
  for (float s = 0.0; s < 1.0; s += 0.25) { alpha -= s; --alpha; }
  alpha += float(ownCount(i, 7u)) + customPicture(uv * 2.0).a + customPicture(uv).rgb.yx.x;
  held.zx = held.xy; held[1] += 1.0; held *= 2.0;
  glow = vec4(held, ONE).rgb + vec3(vec2(ivec2(cell)), 1) + vec3(values);
  if (alpha < 0.0) { discard; }
  return;
}
float ownLast(float a) { if (a > 0.0) { return a; } else return -a; }
`);
  },
);
