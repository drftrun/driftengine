/*
 * Generated from ../film.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const FILM_FRAG_WGSL = "struct Uniforms {\nuReflectionEnabled: i32,\nuReflectionStrength: f32,\nuCameraPos: vec3<f32>,\nuTime: f32,\nuClipPlane: vec4<f32>,\nuClipEnabled: i32,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuSheen: f32,\nuFilmRoughness: f32,\nuFilmRoughnessCycles: f32,\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vWorld_1: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> vTint_1: vec3<f32>;\nvar<private> vReflectionClip_1: vec4<f32>;\n@group(0) @binding(32) \nvar uReflectionMap_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uReflectionMap_s: sampler;\nvar<private> vCoverage_1: f32;\nvar<private> fragColor: vec4<f32>;\nfn filmHash(_p: ptr<function, vec3<f32>>) -> f32 {\n(*_p) = fract(((*_p) * 0.1031f));\n(*_p) = ((*_p) + vec3(dot((*_p), ((*_p).zyx + vec3(31.32f)))));\nreturn fract((((*_p)[0u] + (*_p)[1u]) * (*_p)[2u]));\n}\nfn filmNoise(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _i: vec3<f32>;\nvar _f: vec3<f32>;\nvar _u: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;\n_i = floor((*_p));\n_f = fract((*_p));\n_u = ((_f * _f) * (vec3(3f) - (_f * 2f)));\n_param = (_i + vec3<f32>(0f, 0f, 0f));\nlet _e = filmHash((&_param));\n_param1 = (_i + vec3<f32>(1f, 0f, 0f));\nlet _e1 = filmHash((&_param1));\nlet _e2 = _u[0u];\n_param2 = (_i + vec3<f32>(0f, 1f, 0f));\nlet _e3 = filmHash((&_param2));\n_param3 = (_i + vec3<f32>(1f, 1f, 0f));\nlet _e4 = filmHash((&_param3));\nlet _e5 = _u[0u];\nlet _e6 = _u[1u];\n_param4 = (_i + vec3<f32>(0f, 0f, 1f));\nlet _e7 = filmHash((&_param4));\n_param5 = (_i + vec3<f32>(1f, 0f, 1f));\nlet _e8 = filmHash((&_param5));\nlet _e9 = _u[0u];\n_param6 = (_i + vec3<f32>(0f, 1f, 1f));\nlet _e10 = filmHash((&_param6));\n_param7 = (_i + vec3<f32>(1f, 1f, 1f));\nlet _e11 = filmHash((&_param7));\nreturn mix(mix(mix(_e, _e1, _e2), mix(_e3, _e4, _e5), _e6), mix(mix(_e7, _e8, _e9), mix(_e10, _e11, _u[0u]), _u[1u]), _u[2u]);\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterTakes(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nif (unnamed.uUnderwaterRise[3u] < 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e = unnamed.uUnderwater;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), exp((-(_e.yzw) * _e1)), vec3(_e3));\n}\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn mediumColorAt(_up: ptr<function, f32>) -> vec3<f32> {\nvar _water: vec3<f32>;\nvar _param: f32;\n_water = unnamed.uUnderwaterColor;\nif (unnamed.uUnderwaterRise[3u] >= 0f) {\n_water = (_water * exp((unnamed.uUnderwaterRise.xyz * (*_up))));\n}\nlet _e = unnamed.uFogColor;\nlet _e1 = _water;\n_param = (*_up);\nlet _e2 = inWater((&_param));\nreturn mix(_e, _e1, vec3(_e2));\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn mediumGlow(_dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _about: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _span: f32;\nvar _perMetre: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _hidden: f32;\nvar _lobe: f32;\nvar _param5: f32;\nvar _phi: bool;\nif (max(max(unnamed.uFogGlow[0u], unnamed.uFogGlow[1u]), unnamed.uFogGlow[2u]) <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nif (unnamed.uFogGlowDir[3u] < 0f) {\n_about = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e = unnamed.uFogGlow;\nlet _e1 = _about;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e2 = waterFog((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e3 = inWater((&_param2));\nreturn (_e.xyz * ((_e1 * _e2) * _e3));\n}\nif (unnamed.uFogRange[2u] == 1f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nlet _e4 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e4;\nif _e4 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_span = ((*_dist) - min(unnamed.uFogRange[0u], (*_dist)));\nif (_span <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e5 = hazeDepth((&_param3), (&_param4));\n_perMetre = (_e5 / _span);\n_hidden = (1f - exp((-(_perMetre) * max((_span - unnamed.uFogGlowDir[3u]), 0f))));\n_lobe = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e6 = unnamed.uFogGlow;\nlet _e7 = _lobe;\nlet _e8 = _hidden;\n_param5 = (*_toPoint)[1u];\nlet _e9 = inWater((&_param5));\nreturn (_e6.xyz * ((_e7 * _e8) * (1f - _e9)));\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn hue(_h: ptr<function, f32>) -> vec3<f32> {\nvar _c: vec3<f32>;\n(*_h) = (fract((*_h)) * 6f);\n_c = clamp(vec3<f32>((abs(((*_h) - 3f)) - 1f), (2f - abs(((*_h) - 2f))), (2f - abs(((*_h) - 4f)))), vec3(0f), vec3(1f));\nreturn _c;\n}\nfn main_1() {\nvar _view: vec3<f32>;\nvar _facing: f32;\nvar _grazing: f32;\nvar _ripple: f32;\nvar _sheen: vec3<f32>;\nvar _param: f32;\nvar _base: vec3<f32>;\nvar _color: vec3<f32>;\nvar _fog: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _glow: vec3<f32>;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: vec3<f32>;\nvar _up: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _air: vec3<f32>;\nvar _param8: f32;\nvar _gradedAir: vec3<f32>;\nvar _param9: vec3<f32>;\nvar _graded: vec3<f32>;\nvar _param10: f32;\nvar _param11: f32;\nvar _param12: vec3<f32>;\nvar _reflectionUv: vec2<f32>;\nvar _border: vec2<f32>;\nvar _valid: f32;\nvar _at: vec3<f32>;\nvar _here: f32;\nvar _param13: vec3<f32>;\nvar _slope: vec2<f32>;\nvar _param14: vec3<f32>;\nvar _param15: vec3<f32>;\nvar _along: vec2<f32>;\nvar _smear: vec2<f32>;\nvar _movedBorder: vec2<f32>;\nvar _mirrored: vec3<f32>;\nvar _coverage: f32;\nvar _alpha: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nlet _e = (unnamed.uClipEnabled != 0i);\n_phi = _e;\nif _e {\nlet _e1 = vWorld_1;\n_phi = (dot(vec4<f32>(_e1.x, _e1.y, _e1.z, 1f), unnamed.uClipPlane) < 0f);\n}\nif _phi {\ndiscard;\n}\n_view = normalize((unnamed.uCameraPos - vWorld_1));\n_facing = max(dot(normalize(vNormal_1), _view), 0f);\n_grazing = pow((1f - _facing), 3f);\n_ripple = (sin((((vWorld_1[0u] * 0.73f) + (vWorld_1[2u] * 0.41f)) + (unnamed.uTime * 0.55f))) * cos((((vWorld_1[2u] * 0.91f) - (vWorld_1[0u] * 0.29f)) - (unnamed.uTime * 0.37f))));\n_param = (((_grazing * 1.35f) + (_ripple * 0.14f)) + 0.55f);\nlet _e2 = hue((&_param));\n_sheen = _e2;\n_base = (vTint_1 * 0.9f);\n_color = (_base + ((_sheen * unnamed.uSheen) * (0.22f + (_grazing * 0.75f))));\n_param1 = length((unnamed.uCameraPos - vWorld_1));\n_param2 = vWorld_1[1u];\nlet _e3 = mediumFog((&_param1), (&_param2));\n_fog = _e3;\nlet _e4 = vWorld_1;\nlet _e5 = unnamed.uCameraPos;\n_param3 = length((unnamed.uCameraPos - vWorld_1));\n_param4 = vWorld_1[1u];\n_param5 = normalize((_e4 - _e5));\nlet _e6 = mediumGlow((&_param3), (&_param4), (&_param5));\n_glow = _e6;\n_param6 = length((unnamed.uCameraPos - vWorld_1));\n_param7 = vWorld_1[1u];\nlet _e7 = upTo((&_param6), (&_param7));\n_up = _e7;\n_param8 = _up;\nlet _e8 = mediumColorAt((&_param8));\n_air = _e8;\n_param9 = _air;\nlet _e9 = applyOutputTransform((&_param9));\n_gradedAir = _e9;\nlet _e10 = _color;\n_param10 = length((unnamed.uCameraPos - vWorld_1));\n_param11 = vWorld_1[1u];\nlet _e11 = waterTakes((&_param10), (&_param11));\n_param12 = (mix((_e10 * _e11), _air, vec3(_fog)) + _glow);\nlet _e12 = applyOutputTransform((&_param12));\n_graded = _e12;\nlet _e13 = (unnamed.uReflectionEnabled != 0i);\n_phi1 = _e13;\nif _e13 {\n_phi1 = (unnamed.uReflectionStrength > 0f);\n}\nlet _e14 = _phi1;\n_phi2 = _e14;\nif _e14 {\n_phi2 = (vReflectionClip_1[3u] > 0f);\n}\nif _phi2 {\n_reflectionUv = (((vReflectionClip_1.xy / vec2(vReflectionClip_1[3u])) * 0.5f) + vec2(0.5f));\n_border = min(_reflectionUv, (vec2(1f) - _reflectionUv));\n_valid = smoothstep(0f, 0.025f, min(_border[0u], _border[1u]));\nif (unnamed.uFilmRoughness > 0f) {\n_at = (vWorld_1 * unnamed.uFilmRoughnessCycles);\n_param13 = _at;\nlet _e15 = filmNoise((&_param13));\n_here = _e15;\n_param14 = (_at + vec3<f32>(0.5f, 0f, 0f));\nlet _e16 = filmNoise((&_param14));\nlet _e17 = _here;\n_param15 = (_at + vec3<f32>(0f, 0f, 0.5f));\nlet _e18 = filmNoise((&_param15));\n_slope = vec2<f32>((_e16 - _e17), (_e18 - _here));\n_along = normalize((vec2<f32>(_view[0u], _view[2u]) + vec2<f32>(0.00001f, 0f)));\n_smear = (((_along * dot(_slope, _along)) * 3f) + (_slope * 0.35f));\n_reflectionUv = (_reflectionUv + (((_smear * unnamed.uFilmRoughness) * 0.016f) * (0.2f + (_grazing * 0.8f))));\n_movedBorder = min(_reflectionUv, (vec2(1f) - _reflectionUv));\n_valid = min(_valid, smoothstep(0f, 0.025f, min(_movedBorder[0u], _movedBorder[1u])));\n}\n_mirrored = textureSampleLevel(uReflectionMap_t, uReflectionMap_s, clamp(_reflectionUv, vec2(0f), vec2(1f)), 0f).xyz;\n_graded = mix(_graded, mix(_mirrored, _gradedAir, vec3(_fog)), vec3(((_valid * unnamed.uReflectionStrength) * (0.25f + (_grazing * 0.75f)))));\n}\n_coverage = clamp(vCoverage_1, 0f, 1f);\n_alpha = (mix((_coverage * _coverage), _coverage, 0.65f) * 0.92f);\nlet _e19 = _graded;\nfragColor = vec4<f32>(_e19.x, _e19.y, _e19.z, _alpha);\nreturn;\n}\n@fragment \nfn main(@location(0) vWorld: vec3<f32>, @location(1) vNormal: vec3<f32>, @location(2) vTint: vec3<f32>, @location(3) vReflectionClip: vec4<f32>, @location(4) vCoverage: f32) -> @location(0) vec4<f32> {\nvWorld_1 = vWorld;\nvNormal_1 = vNormal;\nvTint_1 = vTint;\nvReflectionClip_1 = vReflectionClip;\nvCoverage_1 = vCoverage;\nmain_1();\nreturn fragColor;\n}\n";

export const FILM_VERT_WGSL = "struct Uniforms {\nuViewProj: mat4x4<f32>,\nuReflectionViewProj: mat4x4<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec3<f32>,\n@location(1) member_1: vec3<f32>,\n@location(2) member_2: vec3<f32>,\n@location(4) member_3: f32,\n@location(3) member_4: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\nvar<private> vWorld: vec3<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> vTint: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vCoverage: f32;\nvar<private> aCoverage_1: f32;\nvar<private> vReflectionClip: vec4<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nfn main_1() {\nvWorld = aPosition_1;\nvNormal = normalize(aNormal_1);\nvTint = aColor_1;\nvCoverage = aCoverage_1;\nlet _e = aPosition_1;\nvReflectionClip = (unnamed.uReflectionViewProj * vec4<f32>(_e.x, _e.y, _e.z, 1f));\nlet _e1 = aPosition_1;\nunnamed_1.gl_Position = (unnamed.uViewProj * vec4<f32>(_e1.x, _e1.y, _e1.z, 1f));\nreturn;\n}\n@vertex \nfn main(@location(0) aPosition: vec3<f32>, @location(1) aNormal: vec3<f32>, @location(2) aColor: vec3<f32>, @location(3) aCoverage: f32) -> VertexOutput {\naPosition_1 = aPosition;\naNormal_1 = aNormal;\naColor_1 = aColor;\naCoverage_1 = aCoverage;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vWorld, vNormal, vTint, vCoverage, vReflectionClip, unnamed_1.gl_Position);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const FILM_BINDINGS = {
  "FILM_FRAG": {
    "uniforms": 1,
    "uniformSize": 240,
    "fields": {
      "uReflectionEnabled": {
        "offset": 0,
        "size": 4,
        "type": "int"
      },
      "uReflectionStrength": {
        "offset": 4,
        "size": 4,
        "type": "float"
      },
      "uCameraPos": {
        "offset": 16,
        "size": 12,
        "type": "vec3"
      },
      "uTime": {
        "offset": 28,
        "size": 4,
        "type": "float"
      },
      "uClipPlane": {
        "offset": 32,
        "size": 16,
        "type": "vec4"
      },
      "uClipEnabled": {
        "offset": 48,
        "size": 4,
        "type": "int"
      },
      "uFogColor": {
        "offset": 64,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 80,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 96,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 112,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwater": {
        "offset": 128,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterRise": {
        "offset": 144,
        "size": 16,
        "type": "vec4"
      },
      "uFogLayer2": {
        "offset": 160,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 176,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 192,
        "size": 16,
        "type": "vec4"
      },
      "uSheen": {
        "offset": 208,
        "size": 4,
        "type": "float"
      },
      "uFilmRoughness": {
        "offset": 212,
        "size": 4,
        "type": "float"
      },
      "uFilmRoughnessCycles": {
        "offset": 216,
        "size": 4,
        "type": "float"
      },
      "uOutputTransform": {
        "offset": 220,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 224,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uReflectionMap": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      }
    }
  },
  "FILM_VERT": {
    "uniforms": 0,
    "uniformSize": 128,
    "fields": {
      "uViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uReflectionViewProj": {
        "offset": 64,
        "size": 64,
        "type": "mat4"
      }
    },
    "textures": {}
  }
} as const;
