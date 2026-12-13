/*
 * Generated from ../bloom.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const BLOOM_DOWNSAMPLE_FRAG_WGSL = "struct Uniforms {\nuTexel: vec2<f32>,\n}\n@group(0) @binding(32) \nvar uSource_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uSource_s: sampler;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vUv_1: vec2<f32>;\nvar<private> fragColor: vec4<f32>;\nfn fetch(_uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nreturn textureSampleLevel(uSource_t, uSource_s, (*_uv), 0f).xyz;\n}\nfn main_1() {\nvar _t: vec2<f32>;\nvar _a: vec3<f32>;\nvar _param: vec2<f32>;\nvar _b: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _c: vec3<f32>;\nvar _param2: vec2<f32>;\nvar _d: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _e: vec3<f32>;\nvar _param4: vec2<f32>;\nvar _f: vec3<f32>;\nvar _param5: vec2<f32>;\nvar _g: vec3<f32>;\nvar _param6: vec2<f32>;\nvar _h: vec3<f32>;\nvar _param7: vec2<f32>;\nvar _i: vec3<f32>;\nvar _param8: vec2<f32>;\nvar _j: vec3<f32>;\nvar _param9: vec2<f32>;\nvar _k: vec3<f32>;\nvar _param10: vec2<f32>;\nvar _l: vec3<f32>;\nvar _param11: vec2<f32>;\nvar _m: vec3<f32>;\nvar _param12: vec2<f32>;\nvar _box0_: vec3<f32>;\nvar _box1_: vec3<f32>;\nvar _box2_: vec3<f32>;\nvar _box3_: vec3<f32>;\nvar _box4_: vec3<f32>;\n_t = unnamed.uTexel;\n_param = (vUv_1 + (vec2<f32>(-2f, 2f) * _t));\nlet _e1 = fetch((&_param));\n_a = _e1;\n_param1 = (vUv_1 + (vec2<f32>(0f, 2f) * _t));\nlet _e2 = fetch((&_param1));\n_b = _e2;\n_param2 = (vUv_1 + (vec2<f32>(2f, 2f) * _t));\nlet _e3 = fetch((&_param2));\n_c = _e3;\n_param3 = (vUv_1 + (vec2<f32>(-2f, 0f) * _t));\nlet _e4 = fetch((&_param3));\n_d = _e4;\n_param4 = vUv_1;\nlet _e5 = fetch((&_param4));\n_e = _e5;\n_param5 = (vUv_1 + (vec2<f32>(2f, 0f) * _t));\nlet _e6 = fetch((&_param5));\n_f = _e6;\n_param6 = (vUv_1 + (vec2<f32>(-2f, -2f) * _t));\nlet _e7 = fetch((&_param6));\n_g = _e7;\n_param7 = (vUv_1 + (vec2<f32>(0f, -2f) * _t));\nlet _e8 = fetch((&_param7));\n_h = _e8;\n_param8 = (vUv_1 + (vec2<f32>(2f, -2f) * _t));\nlet _e9 = fetch((&_param8));\n_i = _e9;\n_param9 = (vUv_1 + (vec2<f32>(-1f, 1f) * _t));\nlet _e10 = fetch((&_param9));\n_j = _e10;\n_param10 = (vUv_1 + (vec2<f32>(1f, 1f) * _t));\nlet _e11 = fetch((&_param10));\n_k = _e11;\n_param11 = (vUv_1 + (vec2<f32>(-1f, -1f) * _t));\nlet _e12 = fetch((&_param11));\n_l = _e12;\n_param12 = (vUv_1 + (vec2<f32>(1f, -1f) * _t));\nlet _e13 = fetch((&_param12));\n_m = _e13;\n_box0_ = ((((_a + _b) + _d) + _e) * 0.25f);\n_box1_ = ((((_b + _c) + _e) + _f) * 0.25f);\n_box2_ = ((((_d + _e) + _g) + _h) * 0.25f);\n_box3_ = ((((_e + _f) + _h) + _i) * 0.25f);\n_box4_ = ((((_j + _k) + _l) + _m) * 0.25f);\nlet _e14 = ((_box4_ * 0.5f) + ((((_box0_ + _box1_) + _box2_) + _box3_) * 0.125f));\nfragColor = vec4<f32>(_e14.x, _e14.y, _e14.z, 1f);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

export const BLOOM_PREFILTER_FRAG_WGSL = "struct Uniforms {\nuTexel: vec2<f32>,\nuThreshold: f32,\nuRamp: f32,\n}\n@group(0) @binding(32) \nvar uSource_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uSource_s: sampler;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vUv_1: vec2<f32>;\nvar<private> fragColor: vec4<f32>;\nfn brightness(_c: ptr<function, vec3<f32>>) -> f32 {\nreturn max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\n}\nfn firefly(_c: ptr<function, vec3<f32>>) -> f32 {\nvar _param: vec3<f32>;\n_param = (*_c);\nlet _e = brightness((&_param));\nreturn (1f / (1f + _e));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn fetch(_uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _c: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _bright: f32;\nvar _param2: vec3<f32>;\n_param = textureSampleLevel(uSource_t, uSource_s, (*_uv), 0f).xyz;\n_param1 = 256f;\nlet _e = heldLight((&_param), (&_param1));\n_c = _e;\n_param2 = _c;\nlet _e1 = brightness((&_param2));\n_bright = _e1;\nif (unnamed.uRamp > 0f) {\nreturn (_c * clamp(((_bright - unnamed.uThreshold) / unnamed.uRamp), 0f, 1f));\n}\nreturn (_c * (max((_bright - unnamed.uThreshold), 0f) / max(_bright, 0.0001f)));\n}\nfn main_1() {\nvar _t: vec2<f32>;\nvar _a: vec3<f32>;\nvar _param: vec2<f32>;\nvar _b: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _c: vec3<f32>;\nvar _param2: vec2<f32>;\nvar _d: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _e: vec3<f32>;\nvar _param4: vec2<f32>;\nvar _f: vec3<f32>;\nvar _param5: vec2<f32>;\nvar _g: vec3<f32>;\nvar _param6: vec2<f32>;\nvar _h: vec3<f32>;\nvar _param7: vec2<f32>;\nvar _i: vec3<f32>;\nvar _param8: vec2<f32>;\nvar _j: vec3<f32>;\nvar _param9: vec2<f32>;\nvar _k: vec3<f32>;\nvar _param10: vec2<f32>;\nvar _l: vec3<f32>;\nvar _param11: vec2<f32>;\nvar _m: vec3<f32>;\nvar _param12: vec2<f32>;\nvar _box0_: vec3<f32>;\nvar _box1_: vec3<f32>;\nvar _box2_: vec3<f32>;\nvar _box3_: vec3<f32>;\nvar _box4_: vec3<f32>;\nvar _w0_: f32;\nvar _param13: vec3<f32>;\nvar _w1_: f32;\nvar _param14: vec3<f32>;\nvar _w2_: f32;\nvar _param15: vec3<f32>;\nvar _w3_: f32;\nvar _param16: vec3<f32>;\nvar _w4_: f32;\nvar _param17: vec3<f32>;\nvar _sum: vec3<f32>;\n_t = unnamed.uTexel;\n_param = (vUv_1 + (vec2<f32>(-2f, 2f) * _t));\nlet _e1 = fetch((&_param));\n_a = _e1;\n_param1 = (vUv_1 + (vec2<f32>(0f, 2f) * _t));\nlet _e2 = fetch((&_param1));\n_b = _e2;\n_param2 = (vUv_1 + (vec2<f32>(2f, 2f) * _t));\nlet _e3 = fetch((&_param2));\n_c = _e3;\n_param3 = (vUv_1 + (vec2<f32>(-2f, 0f) * _t));\nlet _e4 = fetch((&_param3));\n_d = _e4;\n_param4 = vUv_1;\nlet _e5 = fetch((&_param4));\n_e = _e5;\n_param5 = (vUv_1 + (vec2<f32>(2f, 0f) * _t));\nlet _e6 = fetch((&_param5));\n_f = _e6;\n_param6 = (vUv_1 + (vec2<f32>(-2f, -2f) * _t));\nlet _e7 = fetch((&_param6));\n_g = _e7;\n_param7 = (vUv_1 + (vec2<f32>(0f, -2f) * _t));\nlet _e8 = fetch((&_param7));\n_h = _e8;\n_param8 = (vUv_1 + (vec2<f32>(2f, -2f) * _t));\nlet _e9 = fetch((&_param8));\n_i = _e9;\n_param9 = (vUv_1 + (vec2<f32>(-1f, 1f) * _t));\nlet _e10 = fetch((&_param9));\n_j = _e10;\n_param10 = (vUv_1 + (vec2<f32>(1f, 1f) * _t));\nlet _e11 = fetch((&_param10));\n_k = _e11;\n_param11 = (vUv_1 + (vec2<f32>(-1f, -1f) * _t));\nlet _e12 = fetch((&_param11));\n_l = _e12;\n_param12 = (vUv_1 + (vec2<f32>(1f, -1f) * _t));\nlet _e13 = fetch((&_param12));\n_m = _e13;\n_box0_ = ((((_a + _b) + _d) + _e) * 0.25f);\n_box1_ = ((((_b + _c) + _e) + _f) * 0.25f);\n_box2_ = ((((_d + _e) + _g) + _h) * 0.25f);\n_box3_ = ((((_e + _f) + _h) + _i) * 0.25f);\n_box4_ = ((((_j + _k) + _l) + _m) * 0.25f);\n_param13 = _box0_;\nlet _e14 = firefly((&_param13));\n_w0_ = (_e14 * 0.125f);\n_param14 = _box1_;\nlet _e15 = firefly((&_param14));\n_w1_ = (_e15 * 0.125f);\n_param15 = _box2_;\nlet _e16 = firefly((&_param15));\n_w2_ = (_e16 * 0.125f);\n_param16 = _box3_;\nlet _e17 = firefly((&_param16));\n_w3_ = (_e17 * 0.125f);\n_param17 = _box4_;\nlet _e18 = firefly((&_param17));\n_w4_ = (_e18 * 0.5f);\n_sum = (((((_box0_ * _w0_) + (_box1_ * _w1_)) + (_box2_ * _w2_)) + (_box3_ * _w3_)) + (_box4_ * _w4_));\nlet _e19 = (_sum / vec3(max(((((_w0_ + _w1_) + _w2_) + _w3_) + _w4_), 0.0001f)));\nfragColor = vec4<f32>(_e19.x, _e19.y, _e19.z, 1f);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

export const BLOOM_UPSAMPLE_FRAG_WGSL = "struct Uniforms {\nuScale: vec3<f32>,\nuRadius: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(32) \nvar uSource_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uSource_s: sampler;\nvar<private> vUv_1: vec2<f32>;\nvar<private> fragColor: vec4<f32>;\nfn main_1() {\nvar _r: f32;\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\nvar _c: vec3<f32>;\nvar _d: vec3<f32>;\nvar _e: vec3<f32>;\nvar _f: vec3<f32>;\nvar _g: vec3<f32>;\nvar _h: vec3<f32>;\nvar _i: vec3<f32>;\nvar _sum: vec3<f32>;\n_r = unnamed.uRadius;\n_a = textureSampleLevel(uSource_t, uSource_s, (vUv_1 + vec2<f32>(-(_r), _r)), 0f).xyz;\n_b = textureSampleLevel(uSource_t, uSource_s, (vUv_1 + vec2<f32>(0f, _r)), 0f).xyz;\n_c = textureSampleLevel(uSource_t, uSource_s, (vUv_1 + vec2<f32>(_r, _r)), 0f).xyz;\n_d = textureSampleLevel(uSource_t, uSource_s, (vUv_1 + vec2<f32>(-(_r), 0f)), 0f).xyz;\n_e = textureSampleLevel(uSource_t, uSource_s, vUv_1, 0f).xyz;\n_f = textureSampleLevel(uSource_t, uSource_s, (vUv_1 + vec2<f32>(_r, 0f)), 0f).xyz;\n_g = textureSampleLevel(uSource_t, uSource_s, (vUv_1 + vec2<f32>(-(_r), -(_r))), 0f).xyz;\n_h = textureSampleLevel(uSource_t, uSource_s, (vUv_1 + vec2<f32>(0f, -(_r))), 0f).xyz;\n_i = textureSampleLevel(uSource_t, uSource_s, (vUv_1 + vec2<f32>(_r, -(_r))), 0f).xyz;\n_sum = (((_e * 4f) + ((((_b + _d) + _f) + _h) * 2f)) + (((_a + _c) + _g) + _i));\nlet _e1 = ((_sum * 0.0625f) * unnamed.uScale);\nfragColor = vec4<f32>(_e1.x, _e1.y, _e1.z, 1f);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const BLOOM_BINDINGS = {
  "BLOOM_DOWNSAMPLE_FRAG": {
    "uniforms": 1,
    "uniformSize": 16,
    "fields": {
      "uTexel": {
        "offset": 0,
        "size": 8,
        "type": "vec2"
      }
    },
    "textures": {
      "uSource": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      }
    }
  },
  "BLOOM_PREFILTER_FRAG": {
    "uniforms": 1,
    "uniformSize": 16,
    "fields": {
      "uTexel": {
        "offset": 0,
        "size": 8,
        "type": "vec2"
      },
      "uThreshold": {
        "offset": 8,
        "size": 4,
        "type": "float"
      },
      "uRamp": {
        "offset": 12,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uSource": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      }
    }
  },
  "BLOOM_UPSAMPLE_FRAG": {
    "uniforms": 1,
    "uniformSize": 16,
    "fields": {
      "uScale": {
        "offset": 0,
        "size": 12,
        "type": "vec3"
      },
      "uRadius": {
        "offset": 12,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uSource": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      }
    }
  }
} as const;
