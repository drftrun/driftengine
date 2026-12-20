import { describe, expect, it } from 'vitest';
import { FLAT_FRAG } from './shaders/generated/flat.wgsl.ts';
import { flatFrag } from './shaders/flat/index.ts';
import { modelBound } from './shaders/flat/models.ts';
import { modelKeyOf, surfaceCode, surfaceCodeGlsl, surfaceCodeWgsl } from './surfaceCode.ts';
import { customModel, packModel, skinModel } from './surfaceModel.ts';

const GLSL = `void surfaceCode(
  inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha,
  inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more
) { albedo = customPicture(uv).rgb * values.x; }`;
const WGSL = `fn surfaceCode(
  albedo: ptr<function, vec3<f32>>, roughness: ptr<function, f32>, metal: ptr<function, f32>,
  normal: ptr<function, vec3<f32>>, alpha: ptr<function, f32>, glow: ptr<function, vec3<f32>>,
  position: vec3<f32>, uv: vec2<f32>, toEye: vec3<f32>, values: vec4<f32>, more: vec4<f32>
) { (*albedo) = customPicture(uv).rgb * values.x; }`;

describe('a surface made by code', () => {
  it('IS CALLED WHERE THE LIT STAGE HAS A PLACE FOR IT, on both backends, with what each wants of a value', () => {
    const code = surfaceCode({ glsl: GLSL, wgsl: WGSL });
    const source = surfaceCodeGlsl(
      modelBound(
        flatFrag({ pointShadows: true, directionalShadows: true } as Parameters<
          typeof flatFrag
        >[0]),
        'custom',
      ),
      code.key,
    );
    expect(source).toContain('const bool MODEL_CUSTOM = true;');
    expect(source).toContain(GLSL);
    expect(source).toMatch(
      /surfaceCode\(albedo, roughness, metal, normal, alpha, glow, position, uv, toEye, values, more\);/,
    );
    /* What stood there is gone: nobody's surface is turned by it. */
    expect(source).not.toContain('metal *= values.z');

    const text = surfaceCodeWgsl(
      FLAT_FRAG.cut('directionalShadows+pointShadows', new Set(['MODEL_CUSTOM'])),
      code.key,
    );
    expect(text).toMatch(
      /surfaceCode\(_albedo, _roughness, _metal, _normal, _alpha, _glow, \(\*_position\), \(\*_uv\), \(\*_toEye\), \(\*_values\), \(\*_more\)\);/,
    );
    expect(text.match(/fn customPicture\(/g)).toHaveLength(1);
    /* And any of its pictures by number, by the names the caller was given on both. */
    expect(text.match(/fn customPictureOf\(which: i32, uv: vec2<f32>, layer: f32\)/g)).toHaveLength(
      1,
    );
    expect(text).toMatch(/return customAmong\(\(&number\), \(&at\)\);/);
    expect(source).toMatch(/vec4 customPictureOf\(int which, vec2 at, float layer\)/);
    expect(text.match(/fn surfaceCode\(/g)).toHaveLength(1);
    /* As many braces close as open, so what was cut out was a whole body. */
    expect(text.split('{').length).toBe(text.split('}').length);
  });

  it('a scene that has none carries none of it', () => {
    const text = FLAT_FRAG.cut('directionalShadows+pointShadows', new Set());
    expect(text).not.toContain('customSurface');
    expect(surfaceCodeWgsl(text, null)).toBe(text);
    expect(surfaceCodeWgsl(text, 'skin')).toBe(text);
  });

  it('is one program for the same two texts, and its numbers are read where they stand', () => {
    const one = surfaceCode({ glsl: GLSL, wgsl: WGSL });
    expect(surfaceCode({ glsl: GLSL, wgsl: WGSL })).toBe(one);
    const other = surfaceCode({ glsl: `${GLSL}\n`, wgsl: WGSL });
    expect(other.key).not.toBe(one.key);
    expect(modelKeyOf(customModel(one))).toBe(one.key);
    expect(modelKeyOf(skinModel())).toBe('skin');
    expect(modelKeyOf(null)).toBeNull();
    expect(() => surfaceCode({ glsl: 'void main() {}', wgsl: WGSL })).toThrow(
      /declares no function/,
    );

    const model = customModel(one, [0.5, 2]);
    const out = new Float32Array(8);
    model.values[6] = 3;
    packModel(model, true, out);
    /* Its time and whose highlight it has share a lane: less than nothing is the look's. */
    expect([...out]).toEqual([0.5, 2, 0, 0, 0, 0, -4, 1]);
    packModel(model, false, out, true);
    expect(out[6]).toBe(4);
    expect(() => customModel(one, [1, 2, 3, 4, 5, 6, 7])).toThrow(/6 values/);
  });
});
