/*
 * Generated from ../arcane.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const ARCANE_FRAG_WGSL = "struct Uniforms {\nuTime: f32,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuNoiseOctaves: i32,\nuClipPlane: vec4<f32>,\nuClipEnabled: i32,\nuOutputTransform: i32,\nuOutputExposure: f32,\nuTint: vec3<f32>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> vUv_1: vec2<f32>;\nvar<private> vSeed_1: f32;\nvar<private> vDistance_1: f32;\nvar<private> outColor: vec4<f32>;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn mediumColorAt(_up: ptr<function, f32>) -> vec3<f32> {\nvar _water: vec3<f32>;\nvar _param: f32;\n_water = unnamed.uUnderwaterColor;\nif (unnamed.uUnderwaterRise[3u] >= 0f) {\n_water = (_water * exp((unnamed.uUnderwaterRise.xyz * (*_up))));\n}\nlet _e = unnamed.uFogColor;\nlet _e1 = _water;\n_param = (*_up);\nlet _e2 = inWater((&_param));\nreturn mix(_e, _e1, vec3(_e2));\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterTakes(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nif (unnamed.uUnderwaterRise[3u] < 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e = unnamed.uUnderwater;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), exp((-(_e.yzw) * _e1)), vec3(_e3));\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn hash21(_p: ptr<function, vec2<f32>>) -> f32 {\nreturn fract((sin(dot((*_p), vec2<f32>(127.1f, 311.7f))) * 43758.547f));\n}\nfn valueNoise(_p: ptr<function, vec2<f32>>) -> f32 {\nvar _i: vec2<f32>;\nvar _f: vec2<f32>;\nvar _u: vec2<f32>;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;\nvar _param3: vec2<f32>;\n_i = floor((*_p));\n_f = fract((*_p));\n_u = ((_f * _f) * (vec2(3f) - (_f * 2f)));\n_param = _i;\nlet _e = hash21((&_param));\n_param1 = (_i + vec2<f32>(1f, 0f));\nlet _e1 = hash21((&_param1));\nlet _e2 = _u[0u];\n_param2 = (_i + vec2<f32>(0f, 1f));\nlet _e3 = hash21((&_param2));\n_param3 = (_i + vec2<f32>(1f, 1f));\nlet _e4 = hash21((&_param3));\nreturn mix(mix(_e, _e1, _e2), mix(_e3, _e4, _u[0u]), _u[1u]);\n}\nfn main_1() {\nvar _radius: f32;\nvar _d: vec2<f32>;\nvar _angle: f32;\nvar _t: f32;\nvar _inner: f32;\nvar _param: vec2<f32>;\nvar _outer: f32;\nvar _param1: vec2<f32>;\nvar _swirl: f32;\nvar _param2: vec2<f32>;\nvar _core: f32;\nvar _corona: f32;\nvar _body: f32;\nvar _col: vec3<f32>;\nvar _alpha: f32;\nvar _fog: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: vec3<f32>;\nvar _phi: bool;\nlet _e = (unnamed.uClipEnabled != 0i);\n_phi = _e;\nif _e {\nlet _e1 = vWorldPos_1;\n_phi = (dot(vec4<f32>(_e1.x, _e1.y, _e1.z, 1f), unnamed.uClipPlane) < 0f);\n}\nif _phi {\ndiscard;\n}\n_radius = (length((vUv_1 - vec2(0.5f))) * 2f);\nif (_radius >= 1f) {\ndiscard;\n}\n_d = (vUv_1 - vec2(0.5f));\n_angle = atan2(_d[1u], _d[0u]);\n_t = (unnamed.uTime + (vSeed_1 * 37f));\n_param = vec2<f32>(((_angle * 1.9f) + (_t * 0.55f)), (_radius * 4.2f));\nlet _e2 = valueNoise((&_param));\n_inner = _e2;\n_param1 = vec2<f32>(((_angle * 3.1f) - (_t * 0.34f)), (_radius * 2.6f));\nlet _e3 = valueNoise((&_param1));\n_outer = _e3;\n_swirl = ((_inner * 0.62f) + (_outer * 0.38f));\nif (unnamed.uNoiseOctaves > 1i) {\nlet _e4 = _swirl;\nlet _e5 = _swirl;\n_param2 = vec2<f32>(((_angle * 6.3f) + (_t * 0.9f)), (_radius * 8f));\nlet _e6 = valueNoise((&_param2));\n_swirl = mix(_e4, ((_e5 * _e6) * 2f), 0.35f);\n}\n_core = (1f - smoothstep(0f, 0.28f, _radius));\n_corona = ((1f - smoothstep(0.18f, 1f, _radius)) * (0.35f + (_swirl * 0.65f)));\n_body = ((_core * 0.9f) + _corona);\nif (_body <= 0.02f) {\ndiscard;\n}\n_col = mix((unnamed.uTint * 0.35f), unnamed.uTint, vec3(smoothstep(0f, 0.55f, _body)));\n_col = mix(_col, vec3<f32>(1f, 1f, 1f), vec3(smoothstep(0.82f, 1.4f, _body)));\n_col = (_col * unnamed.uTint);\n_alpha = clamp((_body * 1.6f), 0f, 1f);\n_param3 = vDistance_1;\n_param4 = vWorldPos_1[1u];\nlet _e7 = mediumFog((&_param3), (&_param4));\n_fog = _e7;\nlet _e8 = _col;\n_param5 = vDistance_1;\n_param6 = vWorldPos_1[1u];\nlet _e9 = waterTakes((&_param5), (&_param6));\n_param7 = vDistance_1;\n_param8 = vWorldPos_1[1u];\nlet _e10 = upTo((&_param7), (&_param8));\n_param9 = _e10;\nlet _e11 = mediumColorAt((&_param9));\n_col = mix((_e8 * _e9), _e11, vec3(_fog));\n_alpha = (_alpha * (1f - _fog));\n_param10 = _col;\nlet _e12 = applyOutputTransform((&_param10));\noutColor = vec4<f32>(_e12.x, _e12.y, _e12.z, _alpha);\nreturn;\n}\n@fragment \nfn main(@location(3) vWorldPos: vec3<f32>, @location(0) vUv: vec2<f32>, @location(1) vSeed: f32, @location(2) vDistance: f32) -> @location(0) vec4<f32> {\nvWorldPos_1 = vWorldPos;\nvUv_1 = vUv;\nvSeed_1 = vSeed;\nvDistance_1 = vDistance;\nmain_1();\nreturn outColor;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const ARCANE_BINDINGS = {
  "ARCANE_FRAG": {
    "uniforms": 1,
    "uniformSize": 224,
    "fields": {
      "uTime": {
        "offset": 0,
        "size": 4,
        "type": "float"
      },
      "uFogColor": {
        "offset": 16,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 32,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 48,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 64,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwater": {
        "offset": 80,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterRise": {
        "offset": 96,
        "size": 16,
        "type": "vec4"
      },
      "uFogLayer2": {
        "offset": 112,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 128,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 144,
        "size": 16,
        "type": "vec4"
      },
      "uNoiseOctaves": {
        "offset": 160,
        "size": 4,
        "type": "int"
      },
      "uClipPlane": {
        "offset": 176,
        "size": 16,
        "type": "vec4"
      },
      "uClipEnabled": {
        "offset": 192,
        "size": 4,
        "type": "int"
      },
      "uOutputTransform": {
        "offset": 196,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 200,
        "size": 4,
        "type": "float"
      },
      "uTint": {
        "offset": 208,
        "size": 12,
        "type": "vec3"
      }
    },
    "textures": {}
  }
} as const;
