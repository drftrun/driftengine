/*
 * Generated from ../skinBlur.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const SKIN_BLUR_FRAG_WGSL = "struct Uniforms {\nuStep: vec2<f32>,\nuDepthToViewZ: vec4<f32>,\nuFocal: f32,\nuProfiles: array<vec4<f32>, 8>,\nuApplyAlbedo: f32,\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(36) \nvar uAlbedo_t: texture_2d<f32>;\n@group(0) @binding(37) \nvar uAlbedo_s: sampler;\nvar<private> vUv_1: vec2<f32>;\n@group(0) @binding(32) \nvar uSkin_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uSkin_s: sampler;\nvar<private> fragColor: vec4<f32>;\n@group(0) @binding(34) \nvar uDepth_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uDepth_s: sampler;\nfn burleyMass(_x: ptr<function, f32>, _d: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn (vec3(0.5f) - ((exp((vec3(-((*_x))) / (*_d))) + (exp((vec3(-((*_x))) / ((*_d) * 3f))) * 3f)) * 0.125f));\n}\nfn viewZ(_depth: ptr<function, f32>) -> f32 {\nvar _ndc: f32;\n_ndc = (1f - ((*_depth) * 2f));\nreturn (((unnamed.uDepthToViewZ[0u] * _ndc) + unnamed.uDepthToViewZ[1u]) / ((unnamed.uDepthToViewZ[2u] * _ndc) + unnamed.uDepthToViewZ[3u]));\n}\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn withAlbedo(_light: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _albedo: vec4<f32>;\nvar _param: vec3<f32>;\nif (unnamed.uApplyAlbedo < 0.5f) {\nreturn (*_light);\n}\n_albedo = textureSampleLevel(uAlbedo_t, uAlbedo_s, vUv_1, 0f);\n_param = (((*_light) * _albedo.xyz) / vec3(max(_albedo[3u], 0.0001f)));\nlet _e = applyOutputTransform((&_param));\nreturn _e;\n}\nfn main_1() {\nvar _own: vec4<f32>;\nvar _depth: f32;\nvar _param: vec3<f32>;\nvar _profile: i32;\nvar _d: vec3<f32>;\nvar _widest: f32;\nvar _z: f32;\nvar _param1: f32;\nvar _pixels: f32;\nvar _param2: vec3<f32>;\nvar _centre: vec3<f32>;\nvar _param3: f32;\nvar _param4: vec3<f32>;\nvar _sum: vec3<f32>;\nvar _weight: vec3<f32>;\nvar _i: i32;\nvar _outer: vec3<f32>;\nvar _local: vec3<f32>;\nvar _indexable: array<f32, 6>;\nvar _param5: f32;\nvar _param6: vec3<f32>;\nvar _w: vec3<f32>;\nvar _indexable1: array<f32, 6>;\nvar _param7: f32;\nvar _param8: vec3<f32>;\nvar _side: i32;\nvar _uv: vec2<f32>;\nvar _indexable2: array<f32, 7>;\nvar _tap: vec4<f32>;\nvar _tapZ: f32;\nvar _param9: f32;\nvar _keep: f32;\nvar _cover: f32;\nvar _param10: vec3<f32>;\n_own = textureSampleLevel(uSkin_t, uSkin_s, vUv_1, 0f);\nif (_own[3u] < 0.0001f) {\nfragColor = vec4<f32>(0f, 0f, 0f, 0f);\nreturn;\n}\n_depth = textureSampleLevel(uDepth_t, uDepth_s, vUv_1, 0f).x;\nif (_depth <= 0f) {\n_param = _own.xyz;\nlet _e = withAlbedo((&_param));\nfragColor = vec4<f32>(_e.x, _e.y, _e.z, _own[3u]);\nreturn;\n}\n_profile = clamp((i32(((_own[3u] * 8f) + 0.5f)) - 1i), 0i, 7i);\n_d = max(unnamed.uProfiles[_profile].xyz, vec3<f32>(0.000001f, 0.000001f, 0.000001f));\n_widest = max(_d[0u], max(_d[1u], _d[2u]));\n_param1 = _depth;\nlet _e1 = viewZ((&_param1));\n_z = abs(_e1);\n_pixels = ((_widest * unnamed.uFocal) / max(_z, 0.0001f));\nif (_pixels < 0.5f) {\n_param2 = _own.xyz;\nlet _e2 = withAlbedo((&_param2));\nfragColor = vec4<f32>(_e2.x, _e2.y, _e2.z, _own[3u]);\nreturn;\n}\n_param3 = (0.2f * _widest);\n_param4 = _d;\nlet _e3 = burleyMass((&_param3), (&_param4));\n_centre = (_e3 * 2f);\n_sum = (_own.xyz * _centre);\n_weight = _centre;\n_i = 1i;\nloop {\nif (_i < 7i) {\nif (_i < 6i) {\nlet _e4 = _i;\n_indexable = array<f32, 6>(0.2f, 0.75f, 1.6f, 2.8f, 4.55f, 7.3f);\n_param5 = ((_indexable[min(_e4, 5i)]) * _widest);\n_param6 = _d;\nlet _e5 = burleyMass((&_param5), (&_param6));\n_local = _e5;\n} else {\n_local = vec3<f32>(0.5f, 0.5f, 0.5f);\n}\n_outer = _local;\nlet _e6 = _outer;\nlet _e7 = _i;\n_indexable1 = array<f32, 6>(0.2f, 0.75f, 1.6f, 2.8f, 4.55f, 7.3f);\n_param7 = ((_indexable1[(_e7 - 1i)]) * _widest);\n_param8 = _d;\nlet _e8 = burleyMass((&_param7), (&_param8));\n_w = (_e6 - _e8);\n_side = -1i;\nloop {\nif (_side <= 1i) {\nlet _e9 = vUv_1;\nlet _e10 = unnamed.uStep;\nlet _e11 = _side;\nlet _e12 = _i;\n_indexable2 = array<f32, 7>(0f, 0.4f, 1.1f, 2.1f, 3.5f, 5.6f, 9f);\n_uv = (_e9 + (_e10 * ((f32(_e11) * _indexable2[_e12]) * _pixels)));\n_tap = textureSampleLevel(uSkin_t, uSkin_s, _uv, 0f);\n_param9 = textureSampleLevel(uDepth_t, uDepth_s, _uv, 0f).x;\nlet _e13 = viewZ((&_param9));\n_tapZ = abs(_e13);\n_keep = clamp((1f - (abs((_tapZ - _z)) / (4f * _widest))), 0f, 1f);\n_cover = clamp((_tap[3u] / _own[3u]), 0f, 1f);\n_sum = (_sum + ((_tap.xyz * _w) * _keep));\n_weight = (_weight + (_w * (_cover * _keep)));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_side = (_side + 2i);\n}\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_param10 = (_sum / _weight);\nlet _e14 = withAlbedo((&_param10));\nfragColor = vec4<f32>(_e14.x, _e14.y, _e14.z, _own[3u]);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const SKINBLUR_BINDINGS = {
  "SKIN_BLUR_FRAG": {
    "uniforms": 1,
    "uniformSize": 192,
    "fields": {
      "uStep": {
        "offset": 0,
        "size": 8,
        "type": "vec2"
      },
      "uDepthToViewZ": {
        "offset": 16,
        "size": 16,
        "type": "vec4"
      },
      "uFocal": {
        "offset": 32,
        "size": 4,
        "type": "float"
      },
      "uProfiles": {
        "offset": 48,
        "size": 128,
        "type": "vec4",
        "length": 8,
        "stride": 16
      },
      "uApplyAlbedo": {
        "offset": 176,
        "size": 4,
        "type": "float"
      },
      "uOutputTransform": {
        "offset": 180,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 184,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uSkin": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      },
      "uDepth": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      },
      "uAlbedo": {
        "texture": 36,
        "sampler": 37,
        "type": "sampler2D"
      }
    }
  }
} as const;
