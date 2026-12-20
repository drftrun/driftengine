import { describe, expect, it } from 'vitest';
import { surfaceFromGlsl } from './surfaceFromGlsl.ts';

const HEAD = `void surfaceCode(
  inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha,
  inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more
) {`;

/** What a surface with these lines in it says in WGSL, between its own braces. */
const inside = (body: string, before = ''): string => {
  const { wgsl } = surfaceFromGlsl(`${before}${HEAD}\n${body}\n}`);
  const from = wgsl.indexOf('{', wgsl.indexOf('fn surfaceCode('));
  return wgsl.slice(from + 2, wgsl.lastIndexOf('\n}'));
};

describe('a surface written once', () => {
  it('IS SAID AGAIN IN THE OTHER LANGUAGE, whole, and the first is left as it was', () => {
    const glsl = `
const float TIDE = 0.5;
float ownWave(vec2 p, float far) {
  p *= far; // what it is given is its own to change
  if (far > 2.0) return sin(p.x);
  return cos(p.y);
}
${HEAD}
  float w = ownWave(position.xz, values.x);
  albedo = mix(albedo, vec3(1, 0.5, TIDE), w);
  roughness *= 0.5;
}`;
    const made = surfaceFromGlsl(glsl);
    expect(made.glsl).toBe(glsl);
    expect(made.wgsl).toBe(`const TIDE_: f32 = 0.5;
fn ownWave_(p_given: vec2<f32>, far_: f32) -> f32 {
var p_: vec2<f32> = p_given;
p_ = p_ * far_;
if ((far_ > 2.0)) {
return sin(p_.x);
}
return cos(p_.y);
}
fn surfaceCode(albedo_: ptr<function, vec3<f32>>, roughness_: ptr<function, f32>, metal_: ptr<function, f32>, normal_: ptr<function, vec3<f32>>, alpha_: ptr<function, f32>, glow_: ptr<function, vec3<f32>>, position_: vec3<f32>, uv_: vec2<f32>, toEye_: vec3<f32>, values_: vec4<f32>, more_: vec4<f32>) {
var w_: f32 = ownWave_(position_.xz, values_.x);
(*albedo_) = mix((*albedo_), vec3<f32>(1.0, 0.5, TIDE_), w_);
(*roughness_) = (*roughness_) * 0.5;
}`);
  });

  /* Each is a thing that the two say differently, and that a surface of any size comes to. */
  const same: readonly (readonly [string, string, string])[] = [
    [
      'any of its pictures',
      'albedo = customPictureOf(2, uv * 2.0, 1.0).rgb;',
      '(*albedo_) = customPictureOf(2, uv_ * 2.0, 1.0).xyz;',
    ],
    [
      'one number for a whole vector',
      'albedo = max(albedo, 0.0);',
      '(*albedo_) = max((*albedo_), vec3<f32>(0.0));',
    ],
    ['a step to each', 'uv = step(0.5, uv);', 'uv_ = step(vec2<f32>(0.5), uv_);'],
    ['the first of a longer one', 'albedo = vec3(values);', '(*albedo_) = values_.xyz;'],
    ['a choice', 'metal = uv.x > 0.5 ? 1.0 : 0.0;', '(*metal_) = select(0.0, 1.0, (uv_.x > 0.5));'],
    [
      'several letters at once',
      'albedo.zx *= 2.0;',
      '{ let put = (*albedo_).zx * 2.0; (*albedo_).z = put.x; (*albedo_).x = put.y; }',
    ],
    ['an angle from two', 'metal = atan(uv.y, uv.x);', '(*metal_) = atan2(uv_.y, uv_.x);'],
    [
      'a slope across, and one up the screen',
      'uv = vec2(dFdx(uv.x), dFdy(uv.x));',
      'uv_ = vec2<f32>(dpdx(uv_.x), (-dpdy(uv_.x)));',
    ],
    [
      'a whole one equal to another',
      'if (uv == vec2(0)) discard;',
      'if (all(uv_ == vec2<f32>(0.0))) {\ndiscard;\n}',
    ],
    [
      'a name that is a word of WGSL',
      'float target = 1.0; metal = target;',
      'var target_: f32 = 1.0;\n(*metal_) = target_;',
    ],
    [
      'the order things are worked out in',
      'metal = (metal - (alpha - 1.0)) / 2.0 * alpha;',
      '(*metal_) = ((*metal_) - ((*alpha_) - 1.0)) / 2.0 * (*alpha_);',
    ],
    [
      'both and either',
      'if (uv.x > 0.0 && uv.y > 0.0 || metal > 1.0) alpha = 0.0;',
      'if ((((uv_.x > 0.0) && (uv_.y > 0.0)) || ((*metal_) > 1.0))) {\n(*alpha_) = 0.0;\n}',
    ],
    [
      'a turn',
      'uv = mat2(0.0, 1.0, -1.0, 0.0) * uv;',
      'uv_ = mat2x2<f32>(0.0, 1.0, (-1.0), 0.0) * uv_;',
    ],
  ];
  it.each(same)('writes out %s', (_, glsl, wgsl) => {
    const said = inside(glsl);
    /* What is given and written to is in one of its own first. */
    expect(said.replace(/^(var \w+: [^\n]* = \w+_given;\n)+/, '')).toBe(wgsl);
  });

  it('goes round, counting in whole numbers', () => {
    expect(
      inside('float sum = 0.0;\nfor (int i = 0; i < 3; i++) sum += float(i) * 0.5;\nmetal = sum;'),
    ).toBe(
      `var sum_: f32 = 0.0;
for (var i_: i32 = 0; (i_ < 3); i_ = i_ + 1) {
sum_ = sum_ + f32(i_) * 0.5;
}
(*metal_) = sum_;`,
    );
  });

  it('keeps apart two functions of one name, and hands on what one of them writes', () => {
    const { wgsl } = surfaceFromGlsl(`
float ownAt(vec2 p) { return p.x; }
float ownAt(vec3 p) { return ownAt(p.xy); }
void ownBend(inout vec3 n, float by) { n.x += by; }
void ownTwice(inout vec3 n) { ownBend(n, ownAt(n)); }
${HEAD}
  vec3 n = normal;
  ownTwice(n);
  ownBend(normal, n.x);
}`);
    expect(wgsl).toContain('fn ownAt_o1(p_: vec3<f32>) -> f32 {\nreturn ownAt_(p_.xy);\n}');
    expect(wgsl).toContain(
      'fn ownTwice_(n_: ptr<function, vec3<f32>>) {\nownBend_(n_, ownAt_o1((*n_)));\n}',
    );
    expect(wgsl).toContain(
      'var n_: vec3<f32> = (*normal_);\nownTwice_(&n_);\nownBend_(normal_, n_.x);',
    );
  });

  it('has a mod of its own, once for each size, since WGSL has none', () => {
    const { wgsl } = surfaceFromGlsl(
      `${HEAD}\n  metal = mod(uv.x, 2.0) + mod(uv.y, 3.0);\n  albedo = mod(albedo, 1.0);\n}`,
    );
    expect(wgsl.match(/fn surfaceMod\d/g)).toEqual(['fn surfaceMod1', 'fn surfaceMod3']);
    expect(wgsl).toContain(
      'fn surfaceMod3(a: vec3<f32>, b: vec3<f32>) -> vec3<f32> { return a - b * floor(a / b); }',
    );
    expect(wgsl).toContain('(*albedo_) = surfaceMod3((*albedo_), vec3<f32>(1.0));');
  });
});

describe('what a surface cannot be made of', () => {
  /* The head is three lines and its brace a fourth, so what stands under it begins at line 5. */
  const refused: readonly (readonly [string, RegExp])[] = [
    ['float a[3];', /line 5: an array is not translated\.\n {2}float a\[3\];/],
    ['metal = 1.0;\nmetal = texture(uMap, uv).r;', /line 6: .*uMap/],
    ['vec4 t = texture(uv, uv);', /line 5: .*customPicture\(uv\) reads/],
    ['\nmetal = glow;', /line 6: this is a float, and is given a vec3\./],
    ['metal = 2 * metal;', /line 5: int \* float is nothing GLSL knows\. .*write 2\.0/],
    ['albedo = albedo * uv;', /line 5: vec3 \* vec2/],
    ['metal = wibble(uv);', /line 5: there is no function called wibble/],
    ['metal = pow(albedo, 2.0).x;', /line 5: pow does not take \(vec3, float\)/],
    ['metal = lamp;', /line 5: nothing here is called lamp/],
    ['metal = uv.z;', /line 5: a vec2 has no \.z/],
    ['const float a = 1.0; a = 2.0;', /line 5: a is a const/],
    ['float b = metal++;', /line 5: \+\+ changes something in the middle/],
    ['do { metal += 1.0; } while (metal < 3.0);', /line 5: do is not translated/],
    ['metal = 1.0\nalpha = 0.0;', /line 6: there is alpha where ; should be/],
    ['uv.xx = uv;', /line 5: \.xx says one of them twice/],
  ];
  it.each(refused)('IS REFUSED BY ITS LINE: %s', (body, said) => {
    expect(() => surfaceFromGlsl(`${HEAD}\n${body}\n}`)).toThrow(said);
  });

  it('is said of what stands outside it too, and of a surface that is none', () => {
    expect(() => surfaceFromGlsl(`#define SIZE 3.0\n${HEAD}\n}`)).toThrow(/line 1: .*preprocessor/);
    expect(() => surfaceFromGlsl(`struct Own { float a; };\n${HEAD}\n}`)).toThrow(/line 1: struct/);
    expect(() =>
      surfaceFromGlsl(`\nfloat own(float a) { if (a > 0.0) return 1.0; }\n${HEAD}\n}`),
    ).toThrow(/line 2: it can come to its end without a return/);
    expect(() => surfaceFromGlsl('void surfaceCode(inout vec3 albedo) {}')).toThrow(
      /void surfaceCode\(inout vec3 albedo, inout float roughness/,
    );
    expect(() => surfaceFromGlsl('float other(float a) { return a; }')).toThrow(/one function/);
  });
});
