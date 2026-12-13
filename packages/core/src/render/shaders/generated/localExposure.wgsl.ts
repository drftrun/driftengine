/*
 * Generated from ../localExposure.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const EXPOSURE_LOCAL_FRAG_WGSL = "var<private> vUv_1: vec2<f32>;\n@group(0) @binding(32) \nvar uScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uScene_s: sampler;\nvar<private> fragColor: vec2<f32>;\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn main_1() {\nvar _uvBlock: f32;\nvar _band: f32;\nvar _corner: vec2<f32>;\nvar _sum: f32;\nvar _count: f32;\nvar _y: i32;\nvar _x: i32;\nvar _uv: vec2<f32>;\nvar _c: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _level: f32;\nvar _tapBand: f32;\nvar _kept: f32;\n_uvBlock = (vUv_1[0u] * 11f);\n_band = floor(_uvBlock);\n_corner = (vec2<f32>(fract(_uvBlock), vUv_1[1u]) - vec2<f32>(0.015625f, 0.015625f));\n_sum = 0f;\n_count = 0f;\n_y = 0i;\nloop {\nif (_y < 8i) {\n_x = 0i;\nloop {\nif (_x < 8i) {\n_uv = (_corner + ((vec2<f32>(f32(_x), f32(_y)) + vec2(0.5f)) / vec2(256f)));\n_param = textureSampleLevel(uScene_t, uScene_s, _uv, 0f).xyz;\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n_c = _e;\n_level = clamp(log2(max(dot(_c, vec3<f32>(0.2126f, 0.7152f, 0.0722f)), 0.00000001f)), -12f, 8f);\n_tapBand = floor(clamp(((_level - -12f) / 2f), 0f, 9f));\n_kept = select(0f, 1f, ((_band > 9f) || (_tapBand == _band)));\n_sum = (_sum + (_level * _kept));\n_count = (_count + _kept);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_x = (_x + 1i);\n}\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_y = (_y + 1i);\n}\n}\nfragColor = (vec2<f32>(_sum, _count) / vec2(64f));\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) vec2<f32> {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const LOCALEXPOSURE_BINDINGS = {
  "EXPOSURE_LOCAL_FRAG": {
    "uniforms": null,
    "textures": {
      "uScene": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      }
    }
  }
} as const;
