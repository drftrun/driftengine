/*
 * Generated from ../caustics.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const CAUSTICS_FRAG_WGSL = "struct Uniforms {\nuCameraPos: vec3<f32>,\nuWindDir: vec2<f32>,\nuWaveGain: f32,\nuTime: f32,\nuLightDir: vec3<f32>,\nuTint: vec3<f32>,\nuSkyTint: vec3<f32>,\nuStrength: f32,\nuMaxDrop: f32,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuSunShadeMatrix: mat4x4<f32>,\nuSunShadeMoving: mat4x4<f32>,\nuSunShade: vec4<f32>,\nuSunShadeReach: vec2<f32>,\nuSunShadeLayers: i32,\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(32) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(33) \nvar uShared_shadow_s: sampler;\nvar<private> vParams_1: vec2<f32>;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> vLocal_1: vec2<f32>;\nvar<private> outColor: vec4<f32>;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn sunShadeTap(_texel: ptr<function, vec2<f32>>, _layer: ptr<function, f32>, _depth: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _stored: f32;\nvar _behind: f32;\nlet _e = (((*_texel) + vec2(0.5f)) / vec2(unnamed.uSunShade[1u]));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_stored = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\n_behind = (((*_depth) - _stored) * (*_span));\nif (_behind <= 0.14f) {\nreturn 1f;\n}\nreturn smoothstep(unnamed.uSunShadeReach[0u], unnamed.uSunShadeReach[1u], _behind);\n}\nfn sunShadeLayer(_p: ptr<function, vec3<f32>>, _layer: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _cell: vec2<f32>;\nvar _low: vec2<f32>;\nvar _part: vec2<f32>;\nvar _near: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _far: f32;\nvar _param8: vec2<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;\nvar _param12: vec2<f32>;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\n_cell = (((*_p).xy * unnamed.uSunShade[1u]) - vec2(0.5f));\n_low = floor(_cell);\n_part = (_cell - _low);\n_param = _low;\n_param1 = (*_layer);\n_param2 = (*_p)[2u];\n_param3 = (*_span);\nlet _e = sunShadeTap((&_param), (&_param1), (&_param2), (&_param3));\n_param4 = (_low + vec2<f32>(1f, 0f));\n_param5 = (*_layer);\n_param6 = (*_p)[2u];\n_param7 = (*_span);\nlet _e1 = sunShadeTap((&_param4), (&_param5), (&_param6), (&_param7));\n_near = mix(_e, _e1, _part[0u]);\n_param8 = (_low + vec2<f32>(0f, 1f));\n_param9 = (*_layer);\n_param10 = (*_p)[2u];\n_param11 = (*_span);\nlet _e2 = sunShadeTap((&_param8), (&_param9), (&_param10), (&_param11));\n_param12 = (_low + vec2<f32>(1f, 1f));\n_param13 = (*_layer);\n_param14 = (*_p)[2u];\n_param15 = (*_span);\nlet _e3 = sunShadeTap((&_param12), (&_param13), (&_param14), (&_param15));\n_far = mix(_e2, _e3, _part[0u]);\nreturn mix(_near, _far, _part[1u]);\n}\nfn sunShadeInside(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _fromCentre: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_p)[2u] > 1f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_p)[0u] < 0f);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = ((*_p)[0u] > 1f);\n}\nlet _e2 = _phi1;\n_phi2 = _e2;\nif !(_e2) {\n_phi2 = ((*_p)[1u] < 0f);\n}\nlet _e3 = _phi2;\n_phi3 = _e3;\nif !(_e3) {\n_phi3 = ((*_p)[1u] > 1f);\n}\nif _phi3 {\nreturn 0f;\n}\n_fromCentre = (abs(((*_p).xy - vec2(0.5f))) * 2f);\nreturn ((1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u]))) * (1f - smoothstep(0.9f, 1f, (*_p)[2u])));\n}\nfn sunShade(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _still: vec4<f32>;\nvar _p: vec3<f32>;\nvar _inside: f32;\nvar _param: vec3<f32>;\nvar _lit: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _moving: vec4<f32>;\nvar _m: vec3<f32>;\nvar _round_: f32;\nvar _param7: vec3<f32>;\nvar _near: f32;\nvar _own: f32;\nvar _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _local: f32;\nif (unnamed.uSunShade[0u] <= 0f) {\nreturn 1f;\n}\nlet _e = (*_at);\n_still = (unnamed.uSunShadeMatrix * vec4<f32>(_e.x, _e.y, _e.z, 1f));\n_p = (((_still.xyz / vec3(_still[3u])) * 0.5f) + vec3(0.5f));\n_param = _p;\nlet _e1 = sunShadeInside((&_param));\n_inside = _e1;\nif (_inside <= 0f) {\nreturn 1f;\n}\n_param1 = _p;\n_param2 = 0f;\n_param3 = unnamed.uSunShade[2u];\nlet _e2 = sunShadeLayer((&_param1), (&_param2), (&_param3));\n_lit = _e2;\nif ((unnamed.uSunShadeLayers & 1i) != 0i) {\n_param4 = _p;\n_param5 = 2f;\n_param6 = unnamed.uSunShade[2u];\nlet _e3 = sunShadeLayer((&_param4), (&_param5), (&_param6));\n_lit = (_lit * _e3);\n}\nif ((unnamed.uSunShadeLayers & 2i) != 0i) {\nlet _e4 = (*_at);\n_moving = (unnamed.uSunShadeMoving * vec4<f32>(_e4.x, _e4.y, _e4.z, 1f));\n_m = (((_moving.xyz / vec3(_moving[3u])) * 0.5f) + vec3(0.5f));\n_param7 = _m;\nlet _e5 = sunShadeInside((&_param7));\n_round_ = _e5;\nif (_round_ > 0f) {\n_near = select(0f, _round_, ((unnamed.uSunShadeLayers & 4i) != 0i));\n_param8 = _m;\n_param9 = 1f;\n_param10 = unnamed.uSunShade[3u];\nlet _e6 = sunShadeLayer((&_param8), (&_param9), (&_param10));\n_own = _e6;\nif (_near > 0f) {\n_local = mix(_lit, _own, _near);\n} else {\n_local = (_lit * mix(1f, _own, _round_));\n}\n_lit = _local;\n}\n}\nreturn mix(1f, _lit, (unnamed.uSunShade[0u] * _inside));\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn gerstnerPhase(_k: ptr<function, f32>, _dir: ptr<function, vec2<f32>>, _p: ptr<function, vec2<f32>>, _time: ptr<function, f32>) -> f32 {\nvar _c: f32;\n_c = sqrt((9.81f / (*_k)));\nreturn ((*_k) * (dot((*_dir), (*_p)) - (_c * (*_time))));\n}\nfn gerstnerWavenumber(_i: ptr<function, i32>) -> f32 {\nvar _indexable: array<vec4<f32>, 4>;\nlet _e = (*_i);\n_indexable = array<vec4<f32>, 4>(vec4<f32>(1f, 0f, 0.115f, 34f), vec4<f32>(0.6f, 0.8f, 0.1f, 18f), vec4<f32>(-0.7f, 0.7f, 0.08f, 9f), vec4<f32>(0.2f, -0.98f, 0.06f, 5f));\nreturn (6.2831855f / (_indexable[_e][3u]));\n}\nfn gerstnerDirection(_i: ptr<function, i32>, _windDir: ptr<function, vec2<f32>>) -> vec2<f32> {\nvar _indexable: array<vec4<f32>, 4>;\nlet _e = (*_i);\n_indexable = array<vec4<f32>, 4>(vec4<f32>(1f, 0f, 0.115f, 34f), vec4<f32>(0.6f, 0.8f, 0.1f, 18f), vec4<f32>(-0.7f, 0.7f, 0.08f, 9f), vec4<f32>(0.2f, -0.98f, 0.06f, 5f));\nreturn normalize(mix(normalize(_indexable[_e].xy), (*_windDir), vec2(0.62f)));\n}\nfn gerstnerCurvature(_p: ptr<function, vec2<f32>>, _time: ptr<function, f32>, _windDir: ptr<function, vec2<f32>>, _gain: ptr<function, f32>) -> vec3<f32> {\nvar _h: vec3<f32>;\nvar _i: i32;\nvar _dir: vec2<f32>;\nvar _param: i32;\nvar _param1: vec2<f32>;\nvar _steepness: f32;\nvar _indexable: array<vec4<f32>, 4>;\nvar _k: f32;\nvar _param2: i32;\nvar _f: f32;\nvar _param3: f32;\nvar _param4: vec2<f32>;\nvar _param5: vec2<f32>;\nvar _param6: f32;\nvar _second: f32;\n_h = vec3<f32>(0f, 0f, 0f);\n_i = 0i;\nloop {\nif (_i < 4i) {\n_param = _i;\n_param1 = (*_windDir);\nlet _e = gerstnerDirection((&_param), (&_param1));\n_dir = _e;\nlet _e1 = _i;\n_indexable = array<vec4<f32>, 4>(vec4<f32>(1f, 0f, 0.115f, 34f), vec4<f32>(0.6f, 0.8f, 0.1f, 18f), vec4<f32>(-0.7f, 0.7f, 0.08f, 9f), vec4<f32>(0.2f, -0.98f, 0.06f, 5f));\n_steepness = ((_indexable[_e1][2u]) * (*_gain));\n_param2 = _i;\nlet _e2 = gerstnerWavenumber((&_param2));\n_k = _e2;\n_param3 = _k;\n_param4 = _dir;\n_param5 = (*_p);\n_param6 = (*_time);\nlet _e3 = gerstnerPhase((&_param3), (&_param4), (&_param5), (&_param6));\n_f = _e3;\n_second = ((-(_steepness) * _k) * sin(_f));\n_h[0u] = (_h[0u] + ((_second * _dir[0u]) * _dir[0u]));\n_h[1u] = (_h[1u] + ((_second * _dir[1u]) * _dir[1u]));\n_h[2u] = (_h[2u] + ((_second * _dir[0u]) * _dir[1u]));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn _h;\n}\nfn main_1() {\nvar _waterY: f32;\nvar _drop: f32;\nvar _distanceFromWater: f32;\nvar _clear: f32;\nvar _height: f32;\nvar _rim: f32;\nvar _edge: f32;\nvar _reach: f32;\nvar _elevation: f32;\nvar _slant: f32;\nvar _d: f32;\nvar _water: vec2<f32>;\nvar _h: vec3<f32>;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: vec2<f32>;\nvar _param3: f32;\nvar _a: f32;\nvar _b: f32;\nvar _c: f32;\nvar _det: f32;\nvar _soft: f32;\nvar _lines: f32;\nvar _sheen: f32;\nvar _caustic: f32;\nvar _fog: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _light: vec3<f32>;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;\n_waterY = vParams_1[0u];\n_drop = (vWorldPos_1[1u] - _waterY);\n_distanceFromWater = abs(_drop);\n_clear = step(0.02f, _distanceFromWater);\n_height = (1f - smoothstep((unnamed.uMaxDrop * 0.45f), unnamed.uMaxDrop, _distanceFromWater));\n_rim = min(min(vLocal_1[0u], (1f - vLocal_1[0u])), min(vLocal_1[1u], (1f - vLocal_1[1u])));\n_edge = smoothstep(0f, 0.12f, _rim);\n_reach = ((_clear * _height) * _edge);\n_elevation = max(unnamed.uLightDir[1u], 0.16f);\n_slant = (1f / _elevation);\n_d = (_drop * _slant);\n_water = (vWorldPos_1.xz + (unnamed.uLightDir.xz * _d));\n_param = _water;\n_param1 = unnamed.uTime;\n_param2 = unnamed.uWindDir;\n_param3 = unnamed.uWaveGain;\nlet _e = gerstnerCurvature((&_param), (&_param1), (&_param2), (&_param3));\n_h = _e;\n_a = (1f - ((2f * _d) * _h[0u]));\n_b = (1f - ((2f * _d) * _h[1u]));\n_c = ((2f * _d) * _h[2u]);\n_det = ((_a * _b) - (_c * _c));\n_soft = max(0.05f, (fwidth(_det) * 1.6f));\n_lines = (_soft / max(abs(_det), _soft));\n_sheen = clamp(((1f / max(abs(_det), 0.18f)) - 0.85f), 0f, 1f);\n_caustic = clamp(((_lines * 0.9f) + (_sheen * 0.09f)), 0f, 1.6f);\n_param4 = distance(vWorldPos_1, unnamed.uCameraPos);\n_param5 = vWorldPos_1[1u];\nlet _e1 = mediumFog((&_param4), (&_param5));\n_fog = _e1;\nlet _e2 = unnamed.uSkyTint;\nlet _e3 = unnamed.uTint;\n_param6 = vec3<f32>(_water[0u], _waterY, _water[1u]);\nlet _e4 = sunShade((&_param6));\n_light = (_e2 + (_e3 * _e4));\n_param7 = (_light * (((_caustic * unnamed.uStrength) * _reach) * (1f - _fog)));\nlet _e5 = applyOutputTransform((&_param7));\noutColor = vec4<f32>(_e5.x, _e5.y, _e5.z, 1f);\nreturn;\n}\n@fragment \nfn main(@location(2) vParams: vec2<f32>, @location(0) vWorldPos: vec3<f32>, @location(1) vLocal: vec2<f32>) -> @location(0) vec4<f32> {\nvParams_1 = vParams;\nvWorldPos_1 = vWorldPos;\nvLocal_1 = vLocal;\nmain_1();\nreturn outColor;\n}\n";

export const CAUSTICS_VERT_WGSL = "struct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct Uniforms {\nuViewProj: mat4x4<f32>,\n}\nstruct VertexOutput {\n@location(0) member: vec3<f32>,\n@location(1) member_1: vec2<f32>,\n@location(2) member_2: vec2<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\nvar<private> vWorldPos: vec3<f32>;\nvar<private> aRest_1: vec3<f32>;\nvar<private> vLocal: vec2<f32>;\nvar<private> aLocal_1: vec2<f32>;\nvar<private> vParams: vec2<f32>;\nvar<private> aParams_1: vec2<f32>;\nvar<private> unnamed: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nfn main_1() {\nvWorldPos = aRest_1;\nvLocal = aLocal_1;\nvParams = aParams_1;\nlet _e = aRest_1;\nunnamed.gl_Position = (unnamed_1.uViewProj * vec4<f32>(_e.x, _e.y, _e.z, 1f));\nreturn;\n}\n@vertex \nfn main(@location(0) aRest: vec3<f32>, @location(1) aLocal: vec2<f32>, @location(2) aParams: vec2<f32>) -> VertexOutput {\naRest_1 = aRest;\naLocal_1 = aLocal;\naParams_1 = aParams;\nmain_1();\nunnamed.gl_Position.y = -(unnamed.gl_Position.y);\nreturn VertexOutput(vWorldPos, vLocal, vParams, unnamed.gl_Position);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const CAUSTICS_BINDINGS = {
  "CAUSTICS_FRAG": {
    "uniforms": 1,
    "uniformSize": 416,
    "fields": {
      "uCameraPos": {
        "offset": 0,
        "size": 12,
        "type": "vec3"
      },
      "uWindDir": {
        "offset": 16,
        "size": 8,
        "type": "vec2"
      },
      "uWaveGain": {
        "offset": 24,
        "size": 4,
        "type": "float"
      },
      "uTime": {
        "offset": 28,
        "size": 4,
        "type": "float"
      },
      "uLightDir": {
        "offset": 32,
        "size": 12,
        "type": "vec3"
      },
      "uTint": {
        "offset": 48,
        "size": 12,
        "type": "vec3"
      },
      "uSkyTint": {
        "offset": 64,
        "size": 12,
        "type": "vec3"
      },
      "uStrength": {
        "offset": 76,
        "size": 4,
        "type": "float"
      },
      "uMaxDrop": {
        "offset": 80,
        "size": 4,
        "type": "float"
      },
      "uFogColor": {
        "offset": 96,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 112,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 128,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 144,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwater": {
        "offset": 160,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterRise": {
        "offset": 176,
        "size": 16,
        "type": "vec4"
      },
      "uFogLayer2": {
        "offset": 192,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 208,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 224,
        "size": 16,
        "type": "vec4"
      },
      "uSunShadeMatrix": {
        "offset": 240,
        "size": 64,
        "type": "mat4"
      },
      "uSunShadeMoving": {
        "offset": 304,
        "size": 64,
        "type": "mat4"
      },
      "uSunShade": {
        "offset": 368,
        "size": 16,
        "type": "vec4"
      },
      "uSunShadeReach": {
        "offset": 384,
        "size": 8,
        "type": "vec2"
      },
      "uSunShadeLayers": {
        "offset": 392,
        "size": 4,
        "type": "int"
      },
      "uOutputTransform": {
        "offset": 396,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 400,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uSunShadows": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2DArray",
        "share": "shadow"
      }
    }
  },
  "CAUSTICS_VERT": {
    "uniforms": 0,
    "uniformSize": 64,
    "fields": {
      "uViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      }
    },
    "textures": {}
  }
} as const;
