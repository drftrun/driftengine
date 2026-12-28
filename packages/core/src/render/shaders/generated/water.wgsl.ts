/*
 * Generated from ../water.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const WATER_FRAG_WGSL = "struct Uniforms {\nuGridHalf: vec2<f32>,\nuFoamGain: f32,\nuNadirOpacity: f32,\nuVisibility: f32,\nuMirror: f32,\nuDeepColor: vec3<f32>,\nuShallowColor: vec3<f32>,\nuDirectionalDir: vec3<f32>,\nuDirectionalColor: vec3<f32>,\nuAmbient: vec3<f32>,\nuLightCount: i32,\nuLightPos: array<vec3<f32>, 16>,\nuLightColor: array<vec3<f32>, 16>,\nuLightRadius: array<vec4<f32>, 16>,\nuLightWeight: array<vec4<f32>, 16>,\nuLightFalloff: i32,\nuLightDir: array<vec3<f32>, 16>,\nuLightCone: array<vec4<f32>, 16>,\nuSunShadeMatrix: mat4x4<f32>,\nuSunShadeMoving: mat4x4<f32>,\nuSunShade: vec4<f32>,\nuSunShadeReach: vec2<f32>,\nuSunShadeLayers: i32,\nuLampShade: array<vec4<f32>, 16>,\nuLampShadeAt: array<vec4<f32>, 16>,\nuLiveShade: array<vec4<f32>, 2>,\nuLiveShadeAt: array<vec4<f32>, 2>,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwaterFactor: f32,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuCameraPos: vec3<f32>,\nuReflectionEnabled: i32,\nuReflectionTexelSize: vec2<f32>,\nuReflectionFilterTaps: i32,\nuOutputTransform: i32,\nuOutputExposure: f32,\nuDryCount: i32,\nuDryPlace: array<vec4<f32>, 8>,\nuDrySize: array<vec4<f32>, 8>,\nuRippleArea: vec4<f32>,\nuRippleClock: f32,\nuDetailWind: vec4<f32>,\nuDepthToWorld: mat4x4<f32>,\nuWorldToDepth: mat4x4<f32>,\nuInvViewport: vec2<f32>,\nuEdge: vec3<f32>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(32) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(33) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(34) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uDetail_t: texture_2d<f32>;\n@group(0) @binding(40) \nvar uDetail_s: sampler;\n@group(0) @binding(41) \nvar uSceneDepth_t: texture_2d<f32>;\n@group(0) @binding(42) \nvar uSceneDepth_s: sampler;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\n@group(0) @binding(37) \nvar uRipples_t: texture_2d<f32>;\n@group(0) @binding(38) \nvar uRipples_s: sampler;\nvar<private> gl_FragCoord_1: vec4<f32>;\nvar<private> vPhase_1: vec4<f32>;\nvar<private> vLift_1: f32;\nvar<private> vCrest_1: f32;\nvar<private> vReflectionClip_1: vec4<f32>;\nvar<private> vReflectionRest_1: vec4<f32>;\n@group(0) @binding(35) \nvar uReflectionMap_t: texture_2d<f32>;\n@group(0) @binding(36) \nvar uReflectionMap_s: sampler;\nvar<private> vGrid_1: vec2<f32>;\nvar<private> outColor: vec4<f32>;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn mediumGlow(_dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _span: f32;\nvar _perMetre: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _hidden: f32;\nvar _lobe: f32;\nvar _phi: bool;\nvar _phi1: bool;\nlet _e = (unnamed.uFogRange[2u] == 1f);\n_phi = _e;\nif !(_e) {\n_phi = (max(max(unnamed.uFogGlow[0u], unnamed.uFogGlow[1u]), unnamed.uFogGlow[2u]) <= 0f);\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nlet _e1 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi1 = _e1;\nif _e1 {\n_phi1 = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\nif _phi1 {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_span = ((*_dist) - min(unnamed.uFogRange[0u], (*_dist)));\nif (_span <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e2 = hazeDepth((&_param), (&_param1));\n_perMetre = (_e2 / _span);\n_hidden = (1f - exp((-(_perMetre) * max((_span - unnamed.uFogGlowDir[3u]), 0f))));\n_lobe = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nreturn (unnamed.uFogGlow.xyz * ((_lobe * _hidden) * (1f - unnamed.uUnderwaterFactor)));\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _wetLinear: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _wet: f32;\nvar _phi: bool;\nlet _e = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e;\nif _e {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (unnamed.uUnderwaterFactor <= 0f) {\nreturn _ramp;\n}\n_wetLinear = (unnamed.uFogMedium[3u] * (*_dist));\nreturn mix(_ramp, (1f - exp2(((-(_wetLinear) * _wetLinear) * 1.442695f))), unnamed.uUnderwaterFactor);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = hazeDepth((&_param), (&_param1));\n_local1 = (1f - max(exp(-(_e1)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (unnamed.uUnderwaterFactor <= 0f) {\nreturn _air;\n}\n_wet = (unnamed.uFogMedium[3u] * (*_dist));\nreturn mix(_air, (1f - exp2(((-(_wet) * _wet) * 1.442695f))), unnamed.uUnderwaterFactor);\n}\nfn lampsOnFoam(_lamps: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn ((*_lamps) / vec3((1f + (0.9f * max((*_lamps)[0u], max((*_lamps)[1u], (*_lamps)[2u]))))));\n}\nfn lampTap(_texel: ptr<function, vec2<f32>>, _layer: ptr<function, f32>, _far: ptr<function, f32>, _dist: ptr<function, f32>, _edge: ptr<function, f32>) -> f32 {\nvar _held: vec2<f32>;\nvar _stored: f32;\nvar _slack: f32;\n_held = clamp((*_texel), vec2<f32>(0f, 0f), vec2(((*_edge) - 1f)));\nlet _e = ((_held + vec2(0.5f)) / vec2((*_edge)));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_stored = (textureSampleLevel(uPointShadows_t, uShared_shadow_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x * (*_far));\n_slack = (0.04f + ((*_dist) * 0.015f));\nreturn smoothstep(_slack, (_slack * 2f), ((*_dist) - _stored));\n}\nfn octEncode(_d: ptr<function, vec3<f32>>) -> vec2<f32> {\nvar _n: vec3<f32>;\nvar _p: vec2<f32>;\nvar _local: vec2<f32>;\n_n = ((*_d) / vec3(((abs((*_d)[0u]) + abs((*_d)[1u])) + abs((*_d)[2u]))));\nif (_n[2u] >= 0f) {\n_local = _n.xy;\n} else {\n_local = ((vec2(1f) - abs(vec2<f32>(_n[1u], _n[0u]))) * vec2<f32>(select(-1f, 1f, (_n[0u] >= 0f)), select(-1f, 1f, (_n[1u] >= 0f))));\n}\n_p = _local;\nreturn ((_p * 0.5f) + vec2(0.5f));\n}\nfn lampMapLit(_map: ptr<function, vec4<f32>>, _from_: ptr<function, vec4<f32>>, _at: ptr<function, vec3<f32>>) -> f32 {\nvar _ray: vec3<f32>;\nvar _dist: f32;\nvar _edge: f32;\nvar _cell: vec2<f32>;\nvar _param: vec3<f32>;\nvar _low: vec2<f32>;\nvar _part: vec2<f32>;\nvar _near: f32;\nvar _param1: vec2<f32>;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: vec2<f32>;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _far: f32;\nvar _param11: vec2<f32>;\nvar _param12: f32;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\nvar _param16: vec2<f32>;\nvar _param17: f32;\nvar _param18: f32;\nvar _param19: f32;\nvar _param20: f32;\nif ((*_map)[2u] <= 0f) {\nreturn 1f;\n}\n_ray = ((*_at) - (*_from_).xyz);\n_dist = length(_ray);\nif (_dist <= (*_map)[1u]) {\nreturn 1f;\n}\n_edge = f32(vec2<i32>(textureDimensions(uPointShadows_t, 0i)).x);\n_param = _ray;\nlet _e = octEncode((&_param));\n_cell = ((_e * _edge) - vec2(0.5f));\n_low = floor(_cell);\n_part = (_cell - _low);\n_param1 = _low;\n_param2 = (*_map)[0u];\n_param3 = (*_from_)[3u];\n_param4 = _dist;\n_param5 = _edge;\nlet _e1 = lampTap((&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\n_param6 = (_low + vec2<f32>(1f, 0f));\n_param7 = (*_map)[0u];\n_param8 = (*_from_)[3u];\n_param9 = _dist;\n_param10 = _edge;\nlet _e2 = lampTap((&_param6), (&_param7), (&_param8), (&_param9), (&_param10));\n_near = mix(_e1, _e2, _part[0u]);\n_param11 = (_low + vec2<f32>(0f, 1f));\n_param12 = (*_map)[0u];\n_param13 = (*_from_)[3u];\n_param14 = _dist;\n_param15 = _edge;\nlet _e3 = lampTap((&_param11), (&_param12), (&_param13), (&_param14), (&_param15));\n_param16 = (_low + vec2<f32>(1f, 1f));\n_param17 = (*_map)[0u];\n_param18 = (*_from_)[3u];\n_param19 = _dist;\n_param20 = _edge;\nlet _e4 = lampTap((&_param16), (&_param17), (&_param18), (&_param19), (&_param20));\n_far = mix(_e3, _e4, _part[0u]);\nreturn (1f - (mix(_near, _far, _part[1u]) * (*_map)[2u]));\n}\nfn lampReach(_i: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _squareSmooth: ptr<function, bool>, _lightDir: ptr<function, vec3<f32>>) -> f32 {\nvar _toLight: vec3<f32>;\nvar _lightDist: f32;\nvar _exponent: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window: f32;\n_toLight = ((unnamed.uLightPos[(*_i)]) - (*_at));\n_lightDist = length(_toLight);\n_exponent = (unnamed.uLightCone[(*_i)][2u]);\nif (_exponent > 0f) {\n_reach = (_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _exponent);\n} else {\nif ((unnamed.uLightFalloff & 1i) == 1i) {\n_window = clamp((1f - pow((_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window * _window) / max((_lightDist * _lightDist), 0.01f));\n} else {\n_falloff = clamp((1f - (_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f))), 0f, 1f);\nif (*_squareSmooth) {\n_falloff = (_falloff * _falloff);\n}\n}\n}\n(*_lightDir) = (_toLight / vec3(max(_lightDist, 0.0001f)));\n_falloff = (_falloff * smoothstep((unnamed.uLightCone[(*_i)][1u]), (unnamed.uLightCone[(*_i)][0u]), dot(-((*_lightDir)), (unnamed.uLightDir[(*_i)]))));\nreturn (_falloff * (unnamed.uLightWeight[(*_i)][0u]));\n}\nfn lampAt(_i: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _lightDir: ptr<function, vec3<f32>>) -> f32 {\nvar _shaped: f32;\nvar _param: i32;\nvar _param1: vec3<f32>;\nvar _param2: bool;\nvar _param3: vec3<f32>;\nvar _param4: vec4<f32>;\nvar _param5: vec4<f32>;\nvar _param6: vec3<f32>;\nvar _live: i32;\nvar _param7: vec4<f32>;\nvar _param8: vec4<f32>;\nvar _param9: vec3<f32>;\n_param = (*_i);\n_param1 = (*_at);\n_param2 = false;\nlet _e = lampReach((&_param), (&_param1), (&_param2), (&_param3));\n(*_lightDir) = _param3;\n_shaped = _e;\nif (_shaped <= 0f) {\nreturn 0f;\n}\nlet _e1 = (*_i);\n_param4 = (unnamed.uLampShade[(*_i)]);\n_param5 = unnamed.uLampShadeAt[_e1];\n_param6 = (*_at);\nlet _e2 = lampMapLit((&_param4), (&_param5), (&_param6));\n_shaped = (_shaped * _e2);\n_live = (i32((unnamed.uLampShade[(*_i)][3u])) - 1i);\nif (_live >= 0i) {\nlet _e3 = _live;\n_param7 = unnamed.uLiveShade[_live];\n_param8 = unnamed.uLiveShadeAt[_e3];\n_param9 = (*_at);\nlet _e4 = lampMapLit((&_param7), (&_param8), (&_param9));\n_shaped = (_shaped * _e4);\n}\nreturn _shaped;\n}\nfn sunShadeTap(_texel: ptr<function, vec2<f32>>, _layer: ptr<function, f32>, _depth: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _stored: f32;\nvar _behind: f32;\nlet _e = (((*_texel) + vec2(0.5f)) / vec2(unnamed.uSunShade[1u]));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_stored = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\n_behind = (((*_depth) - _stored) * (*_span));\nif (_behind <= 0.14f) {\nreturn 1f;\n}\nreturn smoothstep(unnamed.uSunShadeReach[0u], unnamed.uSunShadeReach[1u], _behind);\n}\nfn sunShadeLayer(_p: ptr<function, vec3<f32>>, _layer: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _cell: vec2<f32>;\nvar _low: vec2<f32>;\nvar _part: vec2<f32>;\nvar _near: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _far: f32;\nvar _param8: vec2<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;\nvar _param12: vec2<f32>;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\n_cell = (((*_p).xy * unnamed.uSunShade[1u]) - vec2(0.5f));\n_low = floor(_cell);\n_part = (_cell - _low);\n_param = _low;\n_param1 = (*_layer);\n_param2 = (*_p)[2u];\n_param3 = (*_span);\nlet _e = sunShadeTap((&_param), (&_param1), (&_param2), (&_param3));\n_param4 = (_low + vec2<f32>(1f, 0f));\n_param5 = (*_layer);\n_param6 = (*_p)[2u];\n_param7 = (*_span);\nlet _e1 = sunShadeTap((&_param4), (&_param5), (&_param6), (&_param7));\n_near = mix(_e, _e1, _part[0u]);\n_param8 = (_low + vec2<f32>(0f, 1f));\n_param9 = (*_layer);\n_param10 = (*_p)[2u];\n_param11 = (*_span);\nlet _e2 = sunShadeTap((&_param8), (&_param9), (&_param10), (&_param11));\n_param12 = (_low + vec2<f32>(1f, 1f));\n_param13 = (*_layer);\n_param14 = (*_p)[2u];\n_param15 = (*_span);\nlet _e3 = sunShadeTap((&_param12), (&_param13), (&_param14), (&_param15));\n_far = mix(_e2, _e3, _part[0u]);\nreturn mix(_near, _far, _part[1u]);\n}\nfn sunShadeInside(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _fromCentre: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_p)[2u] > 1f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_p)[0u] < 0f);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = ((*_p)[0u] > 1f);\n}\nlet _e2 = _phi1;\n_phi2 = _e2;\nif !(_e2) {\n_phi2 = ((*_p)[1u] < 0f);\n}\nlet _e3 = _phi2;\n_phi3 = _e3;\nif !(_e3) {\n_phi3 = ((*_p)[1u] > 1f);\n}\nif _phi3 {\nreturn 0f;\n}\n_fromCentre = (abs(((*_p).xy - vec2(0.5f))) * 2f);\nreturn ((1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u]))) * (1f - smoothstep(0.9f, 1f, (*_p)[2u])));\n}\nfn sunShade(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _still: vec4<f32>;\nvar _p: vec3<f32>;\nvar _inside: f32;\nvar _param: vec3<f32>;\nvar _lit: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _moving: vec4<f32>;\nvar _m: vec3<f32>;\nvar _round_: f32;\nvar _param7: vec3<f32>;\nvar _near: f32;\nvar _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nif (unnamed.uSunShade[0u] <= 0f) {\nreturn 1f;\n}\nlet _e = (*_at);\n_still = (unnamed.uSunShadeMatrix * vec4<f32>(_e.x, _e.y, _e.z, 1f));\n_p = (((_still.xyz / vec3(_still[3u])) * 0.5f) + vec3(0.5f));\n_param = _p;\nlet _e1 = sunShadeInside((&_param));\n_inside = _e1;\nif (_inside <= 0f) {\nreturn 1f;\n}\n_param1 = _p;\n_param2 = 0f;\n_param3 = unnamed.uSunShade[2u];\nlet _e2 = sunShadeLayer((&_param1), (&_param2), (&_param3));\n_lit = _e2;\nif ((unnamed.uSunShadeLayers & 1i) != 0i) {\n_param4 = _p;\n_param5 = 2f;\n_param6 = unnamed.uSunShade[2u];\nlet _e3 = sunShadeLayer((&_param4), (&_param5), (&_param6));\n_lit = (_lit * _e3);\n}\nif ((unnamed.uSunShadeLayers & 2i) != 0i) {\nlet _e4 = (*_at);\n_moving = (unnamed.uSunShadeMoving * vec4<f32>(_e4.x, _e4.y, _e4.z, 1f));\n_m = (((_moving.xyz / vec3(_moving[3u])) * 0.5f) + vec3(0.5f));\n_param7 = _m;\nlet _e5 = sunShadeInside((&_param7));\n_round_ = _e5;\nif (_round_ > 0f) {\n_near = select(0f, _round_, ((unnamed.uSunShadeLayers & 4i) != 0i));\nlet _e6 = _lit;\nlet _e7 = _near;\n_param8 = _m;\n_param9 = 1f;\n_param10 = unnamed.uSunShade[3u];\nlet _e8 = sunShadeLayer((&_param8), (&_param9), (&_param10));\n_lit = (mix(_e6, 1f, _e7) * mix(1f, _e8, _round_));\n}\n}\nreturn mix(1f, _lit, (unnamed.uSunShade[0u] * _inside));\n}\nfn mediumColor() -> vec3<f32> {\nreturn mix(unnamed.uFogColor, unnamed.uUnderwaterColor, vec3(unnamed.uUnderwaterFactor));\n}\nfn patchOf(_pattern: ptr<function, vec2<f32>>) -> f32 {\nreturn (0.15f + (1.5f * smoothstep(0.15f, 0.95f, ((0.5f + (0.8f * (*_pattern)[0u])) + (0.5f * (*_pattern)[1u])))));\n}\nfn chopAt(_foamGain: ptr<function, f32>, _roughness: ptr<function, f32>) -> f32 {\nreturn ((0.01f + (0.16f * clamp((*_foamGain), 0f, 1f))) * min((*_roughness), 2f));\n}\nfn lapOf(_phase: ptr<function, vec4<f32>>, _away: ptr<function, vec2<f32>>, _wx: ptr<function, vec4<f32>>, _wz: ptr<function, vec4<f32>>, _gain: ptr<function, f32>, _shore: ptr<function, f32>) -> vec3<f32> {\nvar _on: vec4<f32>;\nvar _since: vec4<f32>;\nvar _coming: vec4<f32>;\nvar _surge: vec4<f32>;\nvar _high: vec4<f32>;\nvar _held: vec4<f32>;\n_on = mix((vec4(0.4f) + (clamp(-((((*_wx) * (*_away)[0u]) + ((*_wz) * (*_away)[1u]))), vec4(0f), vec4(1f)) * 0.6f)), vec4<f32>(0.7f, 0.7f, 0.7f, 0.7f), vec4((*_shore)));\n_since = fract((vec4(0.25f) - ((*_phase) / vec4(6.2831855f))));\n_coming = smoothstep(vec4(0.8f), vec4(1f), _since);\n_surge = max(exp((_since * -3f)), _coming);\n_high = (vec4<f32>(0.622296f, 0.286479f, 0.114592f, 0.047746f) * (*_gain));\n_held = max(exp((_since * -2f)), _coming);\nreturn vec3<f32>(dot((_high * _on), _surge), dot(((_high * _on) * vec4<f32>(1.346434f, 1.850496f, 2.616997f, 3.51107f)), _surge), dot(_high, max((_held - sin((*_phase))), vec4<f32>(0f, 0f, 0f, 0f))));\n}\nfn shoreOf(_run: ptr<function, f32>) -> f32 {\nreturn smoothstep(0.5f, 4f, (*_run));\n}\nfn waveWays(_wind: ptr<function, vec2<f32>>, _wx: ptr<function, vec4<f32>>, _wz: ptr<function, vec4<f32>>) {\nvar _shorten: vec4<f32>;\n(*_wx) = mix(vec4<f32>(1f, 0.6f, -0.707107f, 0.19996f), vec4((*_wind)[0u]), vec4(0.62f));\n(*_wz) = mix(vec4<f32>(0f, 0.8f, 0.707107f, -0.979804f), vec4((*_wind)[1u]), vec4(0.62f));\n_shorten = inverseSqrt((((*_wx) * (*_wx)) + ((*_wz) * (*_wz))));\n(*_wx) = ((*_wx) * _shorten);\n(*_wz) = ((*_wz) * _shorten);\nreturn;\n}\nfn placeBehind(_uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _stored: f32;\nvar _at: vec4<f32>;\n_stored = textureSampleLevel(uSceneDepth_t, uSceneDepth_s, (*_uv), 0f).x;\nlet _e = (((*_uv) * 2f) - vec2(1f));\n_at = (unnamed.uDepthToWorld * vec4<f32>(_e.x, _e.y, _stored, 1f));\nreturn (_at.xyz / vec3(max(_at[3u], 0.000001f)));\n}\nfn screenOf(_at: ptr<function, vec3<f32>>) -> vec2<f32> {\nvar _clip: vec4<f32>;\nlet _e = (*_at);\n_clip = (unnamed.uWorldToDepth * vec4<f32>(_e.x, _e.y, _e.z, 1f));\nreturn (((_clip.xy / vec2(max(_clip[3u], 0.0001f))) * 0.5f) + vec2(0.5f));\n}\nfn besideIt(_at: ptr<function, vec3<f32>>, _view: ptr<function, vec3<f32>>, _pixel: ptr<function, f32>) -> vec3<f32> {\nvar _found: vec3<f32>;\nvar _back: vec2<f32>;\nvar _side: vec2<f32>;\nvar _way: i32;\nvar _along: vec2<f32>;\nvar _indexable: array<vec2<f32>, 6>;\nvar _indexable1: array<vec2<f32>, 6>;\nvar _clear: f32;\nvar _met: f32;\nvar _far: f32;\nvar _i: i32;\nvar _p: vec3<f32>;\nvar _q: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _nearer: f32;\nvar _reached: f32;\nvar _local: f32;\nvar _phi: bool;\n_found = vec3<f32>(0f, 1f, 1000f);\nif (((*_pixel) * 3f) > 0.7f) {\nreturn _found;\n}\n_back = normalize(((*_view).xz + vec2<f32>(0.00001f, 0f)));\n_side = vec2<f32>(_back[1u], -(_back[0u]));\n_way = 0i;\nloop {\nif (_way < 6i) {\nlet _e = _side;\nlet _e1 = _way;\n_indexable = array<vec2<f32>, 6>(vec2<f32>(1f, 0f), vec2<f32>(-1f, 0f), vec2<f32>(0.71f, 0.71f), vec2<f32>(-0.71f, 0.71f), vec2<f32>(0.71f, -0.71f), vec2<f32>(-0.71f, -0.71f));\nlet _e2 = _indexable[_e1][0u];\nlet _e3 = _back;\nlet _e4 = _way;\n_indexable1 = array<vec2<f32>, 6>(vec2<f32>(1f, 0f), vec2<f32>(-1f, 0f), vec2<f32>(0.71f, 0.71f), vec2<f32>(-0.71f, 0.71f), vec2<f32>(0.71f, -0.71f), vec2<f32>(-0.71f, -0.71f));\n_along = ((_e * _e2) + (_e3 * (_indexable1[_e4][1u])));\n_clear = 0f;\n_met = 0f;\n_far = 0.245f;\n_i = 0i;\nloop {\nif (_i < 4i) {\n_p = vec3<f32>(((*_at)[0u] + (_along[0u] * _far)), (*_at)[1u], ((*_at)[2u] + (_along[1u] * _far)));\n_param = _p;\nlet _e5 = screenOf((&_param));\n_param1 = clamp(_e5, vec2(0f), vec2(1f));\nlet _e6 = placeBehind((&_param1));\n_q = _e6;\n_nearer = dot((_q - _p), (*_view));\nlet _e7 = ((_nearer > 0f) && (_nearer < 1.5f));\n_phi = _e7;\nif _e7 {\n_phi = ((_q[1u] - (*_at)[1u]) < 0.3f);\n}\nif _phi {\n_met = _far;\n_reached = length((_q.xz - (*_at).xz));\nif (_reached < _found[2u]) {\nlet _e8 = -(_along);\n_found = vec3<f32>(_e8.x, _e8.y, _reached);\n}\n} else {\n_clear = _far;\n}\nif (_met > 0f) {\n_local = (0.5f * (_clear + _met));\n} else {\n_local = 0.7f;\n}\n_far = _local;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_way = (_way + 1i);\n}\n}\nreturn _found;\n}\nfn faceOf(_across: ptr<function, vec3<f32>>, _down: ptr<function, vec3<f32>>, _towards: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _face: vec3<f32>;\n_face = cross((*_across), (*_down));\nreturn (_face * (sign(dot(_face, (*_towards))) / max(length(_face), 0.000000000001f)));\n}\nfn faceBehind(_uv: ptr<function, vec2<f32>>, _at: ptr<function, vec3<f32>>, _eye: ptr<function, vec3<f32>>, _across: ptr<function, vec3<f32>>, _down: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _right: vec3<f32>;\nvar _param: vec2<f32>;\nvar _left: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _above: vec3<f32>;\nvar _param2: vec2<f32>;\nvar _below: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = ((*_uv) + vec2<f32>(unnamed.uInvViewport[0u], 0f));\nlet _e = placeBehind((&_param));\n_right = (_e - (*_at));\nlet _e1 = (*_at);\n_param1 = ((*_uv) - vec2<f32>(unnamed.uInvViewport[0u], 0f));\nlet _e2 = placeBehind((&_param1));\n_left = (_e1 - _e2);\n_param2 = ((*_uv) + vec2<f32>(0f, unnamed.uInvViewport[1u]));\nlet _e3 = placeBehind((&_param2));\n_above = (_e3 - (*_at));\nlet _e4 = (*_at);\n_param3 = ((*_uv) - vec2<f32>(0f, unnamed.uInvViewport[1u]));\nlet _e5 = placeBehind((&_param3));\n_below = (_e4 - _e5);\n(*_across) = select(_left, _right, vec3((dot(_right, _right) < dot(_left, _left))));\n(*_down) = select(_below, _above, vec3((dot(_above, _above) < dot(_below, _below))));\nlet _e6 = (*_eye);\nlet _e7 = (*_at);\n_param4 = (*_across);\n_param5 = (*_down);\n_param6 = (_e6 - _e7);\nlet _e8 = faceOf((&_param4), (&_param5), (&_param6));\nreturn _e8;\n}\nfn laced(_lace: ptr<function, vec3<f32>>, _cover: ptr<function, f32>) -> f32 {\nvar _soft: f32;\nvar _deep: f32;\nvar _cut: f32;\n_soft = mix(0.16f, 0.5f, (*_lace)[1u]);\n_deep = ((((*_lace)[0u] - 1f) + (*_cover)) / _soft);\n_cut = (smoothstep(-1f, 1f, _deep) * mix(1f, smoothstep(0.1f, 0.9f, ((*_lace)[2u] + (0.3f * _deep))), 0.6f));\nreturn (mix(_cut, (0.6f * (*_cover)), (*_lace)[1u]) * smoothstep(0.02f, 0.12f, (*_cover)));\n}\nfn laceAt(_p: ptr<function, vec2<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>, _t: ptr<function, f32>) -> vec3<f32> {\nvar _turn: mat2x2<f32>;\nvar _wide: f32;\nvar _a: f32;\nvar _b: f32;\nvar _taken: f32;\nvar _seen: f32;\nvar _bubbles: f32;\nvar _small: f32;\n_turn = mat2x2<f32>(vec2<f32>(0.8f, 0.6f), vec2<f32>(-0.6f, 0.8f));\n_wide = 4.503f;\n_a = textureSampleGrad(uDetail_t, uDetail_s, (((*_p) + (vec2<f32>(0.034f, -0.021f) * (*_t))) / vec2(1.9f)), ((*_dx) / vec2(1.9f)), ((*_dy) / vec2(1.9f))).w;\n_b = textureSampleGrad(uDetail_t, uDetail_s, (((_turn * (*_p)) - (vec2<f32>(0.027f, 0.038f) * (*_t))) / vec2(_wide)), ((_turn * (*_dx)) / vec2(_wide)), ((_turn * (*_dy)) / vec2(_wide))).w;\n_taken = max(length((*_dx)), length((*_dy)));\n_seen = sqrt((length((*_dx)) * length((*_dy))));\n_bubbles = 0.5f;\nif (_seen < 0.03f) {\n_small = 0.437f;\n_bubbles = textureSampleGrad(uDetail_t, uDetail_s, (((*_p) + (vec2<f32>(0.034f, -0.021f) * (*_t))) / vec2(_small)), ((*_dx) / vec2(_small)), ((*_dy) / vec2(_small))).w;\n_bubbles = mix(_bubbles, 0.5f, smoothstep(0.008f, 0.03f, _seen));\n}\nreturn vec3<f32>(smoothstep(0f, 1f, ((0.6f * _a) + (0.4f * _b))), smoothstep(0.012f, 0.09f, _taken), _bubbles);\n}\nfn detailAt(_p: ptr<function, vec2<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>, _t: ptr<function, f32>, _pattern: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _w: vec2<f32>;\nvar _toWind: mat2x2<f32>;\nvar _tile: f32;\nvar _q: vec2<f32>;\nvar _qx: vec2<f32>;\nvar _qy: vec2<f32>;\nvar _a: vec4<f32>;\nvar _turn: mat2x2<f32>;\nvar _wide: f32;\nvar _r: vec2<f32>;\nvar _b: vec4<f32>;\nvar _sa: vec2<f32>;\nvar _sb: vec2<f32>;\nvar _va: f32;\nvar _vb: f32;\n_w = unnamed.uDetailWind.xy;\n_toWind = mat2x2<f32>(vec2<f32>(_w[0u], -(_w[1u])), vec2<f32>(_w[1u], _w[0u]));\n_tile = unnamed.uDetailWind[2u];\n_q = (_toWind * (*_p));\n_qx = (_toWind * (*_dx));\n_qy = (_toWind * (*_dy));\n_a = textureSampleGrad(uDetail_t, uDetail_s, ((_q + vec2<f32>(((*_t) * 0.31f), ((*_t) * 0.07f))) / vec2(_tile)), (_qx / vec2(_tile)), (_qy / vec2(_tile)));\n_turn = mat2x2<f32>(vec2<f32>(0.8f, 0.6f), vec2<f32>(-0.6f, 0.8f));\n_wide = (_tile * 2.71f);\n_r = (_turn * _q);\n_b = textureSampleGrad(uDetail_t, uDetail_s, ((_r + vec2<f32>((-((*_t)) * 0.12f), ((*_t) * 0.23f))) / vec2(_wide)), ((_turn * _qx) / vec2(_wide)), ((_turn * _qy) / vec2(_wide)));\n_sa = ((_a.xy * 2f) - vec2(1f));\n_sb = (transpose(_turn) * ((_b.xy * 2f) - vec2(1f)));\n_va = max(((_a[2u] * 2f) - dot(((_a.xy * 2f) - vec2(1f)), ((_a.xy * 2f) - vec2(1f)))), 0f);\n_vb = max(((_b[2u] * 2f) - dot(((_b.xy * 2f) - vec2(1f)), ((_b.xy * 2f) - vec2(1f)))), 0f);\n(*_pattern) = vec2<f32>(_sa[0u], _sb[1u]);\nlet _e = (transpose(_toWind) * (_sa + (_sb * 0.7f)));\nreturn vec3<f32>(_e.x, _e.y, (_va + (0.49f * _vb)));\n}\nfn hullBreadth(_s: ptr<function, f32>) -> f32 {\nvar _t: f32;\nif ((*_s) <= -0.15f) {\n_t = ((-0.15f - (*_s)) / 0.85f);\nreturn (1f - ((0.25f * _t) * _t));\n}\nreturn max(0f, (1f - pow(max((((*_s) - -0.15f) / 1.15f), 0f), 2.4f)));\n}\nfn insideDryHull(_p: ptr<function, vec2<f32>>) -> bool {\nvar _i: i32;\nvar _d: vec2<f32>;\nvar _ahead: vec2<f32>;\nvar _s: f32;\nvar _across: f32;\nvar _param: f32;\nvar _phi: bool;\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= unnamed.uDryCount) {\nbreak;\n}\n_d = ((*_p) - unnamed.uDryPlace[_i].xy);\n_ahead = unnamed.uDryPlace[_i].zw;\n_s = (dot(_d, _ahead) / (unnamed.uDrySize[_i][0u]));\n_across = abs(((_d[0u] * _ahead[1u]) - (_d[1u] * _ahead[0u])));\nlet _e = (abs(_s) < 1f);\n_phi = _e;\nif _e {\nlet _e1 = _across;\nlet _e2 = unnamed.uDrySize[_i][1u];\n_param = _s;\nlet _e3 = hullBreadth((&_param));\n_phi = (_e1 < (_e2 * _e3));\n}\nif _phi {\nreturn true;\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn false;\n}\nfn main_1() {\nvar _dpx: vec2<f32>;\nvar _dpy: vec2<f32>;\nvar _param: vec2<f32>;\nvar _n: vec3<f32>;\nvar _rough: f32;\nvar _churned: f32;\nvar _foamed: f32;\nvar _disturbed: f32;\nvar _rippleUv: vec2<f32>;\nvar _ripple: vec4<f32>;\nvar _slope: vec2<f32>;\nvar _strength: f32;\nvar _detail: vec3<f32>;\nvar _pattern: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;\nvar _param3: vec2<f32>;\nvar _param4: f32;\nvar _param5: vec2<f32>;\nvar _spread: f32;\nvar _lace: f32;\nvar _param6: vec2<f32>;\nvar _param7: vec2<f32>;\nvar _param8: vec2<f32>;\nvar _param9: f32;\nvar _param10: vec3<f32>;\nvar _param11: f32;\nvar _view: vec3<f32>;\nvar _bodied: f32;\nvar _sheet: f32;\nvar _lapped: f32;\nvar _beside: f32;\nvar _seen: vec3<f32>;\nvar _param12: vec2<f32>;\nvar _over: vec3<f32>;\nvar _through: f32;\nvar _ax: vec3<f32>;\nvar _ay: vec3<f32>;\nvar _face: vec3<f32>;\nvar _local: vec3<f32>;\nvar _param13: vec2<f32>;\nvar _param14: vec3<f32>;\nvar _param15: vec3<f32>;\nvar _param16: vec3<f32>;\nvar _param17: vec3<f32>;\nvar _param18: vec3<f32>;\nvar _param19: vec3<f32>;\nvar _param20: vec3<f32>;\nvar _lean: f32;\nvar _away: vec2<f32>;\nvar _off: f32;\nvar _run: f32;\nvar _stands: f32;\nvar _fades: f32;\nvar _foot: vec3<f32>;\nvar _stood: vec3<f32>;\nvar _param21: vec3<f32>;\nvar _param22: vec2<f32>;\nvar _under: f32;\nvar _astray: f32;\nvar _near: vec3<f32>;\nvar _param23: vec3<f32>;\nvar _param24: vec3<f32>;\nvar _param25: f32;\nvar _pixel: f32;\nvar _waveX: vec4<f32>;\nvar _waveZ: vec4<f32>;\nvar _param26: vec2<f32>;\nvar _param27: vec4<f32>;\nvar _param28: vec4<f32>;\nvar _lap: vec3<f32>;\nvar _param29: f32;\nvar _param30: vec4<f32>;\nvar _param31: vec2<f32>;\nvar _param32: vec4<f32>;\nvar _param33: vec4<f32>;\nvar _param34: f32;\nvar _param35: f32;\nvar _worked: f32;\nvar _param36: f32;\nvar _param37: f32;\nvar _reach: f32;\nvar _cover: f32;\nvar _param38: vec2<f32>;\nvar _swing: vec4<f32>;\nvar _lying: vec2<f32>;\nvar _param39: vec2<f32>;\nvar _param40: vec2<f32>;\nvar _param41: vec2<f32>;\nvar _param42: f32;\nvar _param43: vec3<f32>;\nvar _param44: f32;\nvar _climb: f32;\nvar _facing: f32;\nvar _fresnel: f32;\nvar _atmosphereColor: vec3<f32>;\nvar _col: vec3<f32>;\nvar _sunlight: vec3<f32>;\nvar _param45: vec3<f32>;\nvar _incident: vec3<f32>;\nvar _halfVec: vec3<f32>;\nvar _shine: f32;\nvar _energy: f32;\nvar _spec: f32;\nvar _highlight: vec3<f32>;\nvar _unlamped: vec3<f32>;\nvar _i: i32;\nvar _shaped: f32;\nvar _lightDir: vec3<f32>;\nvar _param46: i32;\nvar _param47: vec3<f32>;\nvar _param48: vec3<f32>;\nvar _lampHalf: vec3<f32>;\nvar _foam: f32;\nvar _whitened: vec3<f32>;\nvar _param49: vec3<f32>;\nvar _dist: f32;\nvar _fog: f32;\nvar _param50: f32;\nvar _param51: f32;\nvar _glow: vec3<f32>;\nvar _param52: f32;\nvar _param53: f32;\nvar _param54: vec3<f32>;\nvar _param55: vec3<f32>;\nvar _gradedAir: vec3<f32>;\nvar _param56: vec3<f32>;\nvar _airOpacity: f32;\nvar _underwaterOpacity: f32;\nvar _opacity: f32;\nvar _reflected: vec3<f32>;\nvar _reflectionValid: f32;\nvar _mirrored: vec4<f32>;\nvar _reflectionUv: vec2<f32>;\nvar _outside: vec2<f32>;\nvar _blurPixels: f32;\nvar _sceneReflection: vec3<f32>;\nvar _filterWeight: f32;\nvar _i1: i32;\nvar _sampleUv: vec2<f32>;\nvar _indexable: array<vec2<f32>, 9>;\nvar _weight: f32;\nvar _indexable1: array<f32, 9>;\nvar _sceneWeight: f32;\nvar _reflectionGain: f32;\nvar _reflectivity: f32;\nvar _reflectedRadiance: f32;\nvar _reflectionWeight: f32;\nvar _rimFraction: vec2<f32>;\nvar _rimT: f32;\nvar _rim: f32;\nvar _edge: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\n_dpx = dpdx(vWorldPos_1.xz);\n_dpy = dpdy(vWorldPos_1.xz);\n_param = vWorldPos_1.xz;\nlet _e = insideDryHull((&_param));\nif _e {\ndiscard;\n}\n_n = normalize(vNormal_1);\n_rough = ((0.08f + (0.45f * clamp(unnamed.uFoamGain, 0f, 1f))) * unnamed.uDetailWind[3u]);\n_churned = 0f;\n_foamed = 0f;\n_disturbed = 0f;\nif (unnamed.uRippleArea[3u] > 0f) {\n_rippleUv = ((vWorldPos_1.xz - unnamed.uRippleArea.xy) / vec2(unnamed.uRippleArea[2u]));\nlet _e1 = (_rippleUv[0u] > 0f);\n_phi = _e1;\nif _e1 {\n_phi = (_rippleUv[1u] > 0f);\n}\nlet _e2 = _phi;\n_phi1 = _e2;\nif _e2 {\n_phi1 = (_rippleUv[0u] < 1f);\n}\nlet _e3 = _phi1;\n_phi2 = _e3;\nif _e3 {\n_phi2 = (_rippleUv[1u] < 1f);\n}\nif _phi2 {\n_ripple = textureSampleGrad(uRipples_t, uRipples_s, _rippleUv, (_dpx / vec2(unnamed.uRippleArea[2u])), (_dpy / vec2(unnamed.uRippleArea[2u])));\n_slope = (((_ripple.xy * 2f) - vec2(1f)) * unnamed.uRippleArea[3u]);\n_rough = (_rough + (_ripple[3u] * 0.8f));\n_disturbed = _ripple[3u];\n_n = normalize((_n - vec3<f32>(_slope[0u], 0f, _slope[1u])));\n_foamed = _ripple[2u];\n}\n}\n_strength = (min(_rough, 1.5f) * 0.9f);\n_param1 = vWorldPos_1.xz;\n_param2 = _dpx;\n_param3 = _dpy;\n_param4 = unnamed.uRippleClock;\nlet _e4 = detailAt((&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\n_pattern = _param5;\n_detail = _e4;\n_n = normalize((_n - (vec3<f32>(_detail[0u], 0f, _detail[1u]) * _strength)));\n_spread = ((_detail[2u] * _strength) * _strength);\n_lace = clamp(((0.5f + (0.9f * _pattern[0u])) + (0.6f * _pattern[1u])), 0f, 1f);\n_churned = (smoothstep((1f - _foamed), (1.12f - _foamed), _lace) * step(0.002f, _foamed));\nif ((unnamed.uEdge[0u] > 0.5f) && (_foamed > 0.002f)) {\n_param6 = vWorldPos_1.xz;\n_param7 = _dpx;\n_param8 = _dpy;\n_param9 = unnamed.uRippleClock;\nlet _e5 = laceAt((&_param6), (&_param7), (&_param8), (&_param9));\nlet _e6 = _foamed;\n_param10 = _e5;\n_param11 = min(_e6, 0.85f);\nlet _e7 = laced((&_param10), (&_param11));\n_churned = _e7;\n}\n_view = normalize((unnamed.uCameraPos - vWorldPos_1));\n_bodied = 1f;\n_sheet = 1f;\n_lapped = 0f;\n_beside = 0f;\nif (unnamed.uEdge[0u] > 0.5f) {\n_param12 = (gl_FragCoord_1.xy * unnamed.uInvViewport);\nlet _e8 = placeBehind((&_param12));\n_seen = _e8;\n_over = (vWorldPos_1 - _seen);\n_through = length(_over);\n_ax = dpdx(_seen);\n_ay = dpdy(_seen);\nif (unnamed.uEdge[0u] > 1.5f) {\n_param13 = (gl_FragCoord_1.xy * unnamed.uInvViewport);\n_param14 = _seen;\n_param15 = vWorldPos_1;\nlet _e9 = faceBehind((&_param13), (&_param14), (&_param15), (&_param16), (&_param17));\n_ax = _param16;\n_ay = _param17;\n_local = _e9;\n} else {\n_param18 = _ax;\n_param19 = _ay;\n_param20 = _over;\nlet _e10 = faceOf((&_param18), (&_param19), (&_param20));\n_local = _e10;\n}\n_face = _local;\n_lean = length(_face.xz);\n_away = (_face.xz / vec2(max(_lean, 0.0001f)));\n_off = (dot(_face, _over) / max(_lean, 0.001f));\n_run = clamp((_face[1u] / max(_lean, 0.001f)), 0f, 8f);\n_stands = 1f;\n_fades = 1f;\nif ((_off < 4f) && (_through < 30f)) {\n_foot = vec3<f32>((vWorldPos_1[0u] - (_away[0u] * _off)), vWorldPos_1[1u], (vWorldPos_1[2u] - (_away[1u] * _off)));\n_param21 = _foot;\nlet _e11 = screenOf((&_param21));\n_param22 = clamp(_e11, vec2(0f), vec2(1f));\nlet _e12 = placeBehind((&_param22));\n_stood = _e12;\n_under = ((vWorldPos_1[1u] - _stood[1u]) / ((max(_over[1u], 0f) + 0.05f) + (2f * length(_dpx))));\n_astray = (abs(dot(_face, (_stood - _seen))) / (length((_stood - _seen)) + 0.05f));\n_stands = ((1f - smoothstep(0.12f, 0.35f, _under)) * (1f - smoothstep(0.3f, 0.5f, _astray)));\n_stands = (_stands * smoothstep(0.004f, 0.015f, (dot(_face, _over) / _through)));\n_bodied = mix(1f, (1f - exp((-(_through) * 5f))), (_stands * (1f - smoothstep(0.5f, 2.5f, _off))));\n} else {\n_off = 1000f;\n}\nif (unnamed.uEdge[0u] > 1.5f) {\nlet _e13 = _dpx;\n_param23 = vWorldPos_1;\n_param24 = _view;\n_param25 = length(_e13);\nlet _e14 = besideIt((&_param23), (&_param24), (&_param25));\n_near = _e14;\nif (_near[2u] < (0.7f * mix(1000f, _off, _stands))) {\n_away = _near.xy;\n_off = _near[2u];\n_run = 0f;\n_stands = (1f - smoothstep(0.35f, 0.7f, _off));\n_fades = 0f;\n}\n}\nif (_off < 4f) {\n_pixel = (abs(dot(_dpx, _away)) + abs(dot(_dpy, _away)));\n_param26 = unnamed.uDetailWind.xy;\nwaveWays((&_param26), (&_param27), (&_param28));\n_waveX = _param27;\n_waveZ = _param28;\n_param29 = _run;\nlet _e15 = shoreOf((&_param29));\n_param30 = vPhase_1;\n_param31 = _away;\n_param32 = _waveX;\n_param33 = _waveZ;\n_param34 = vLift_1;\n_param35 = _e15;\nlet _e16 = lapOf((&_param30), (&_param31), (&_param32), (&_param33), (&_param34), (&_param35));\n_lap = _e16;\nlet _e17 = _lap[1u];\nlet _e18 = _disturbed;\n_param36 = unnamed.uFoamGain;\n_param37 = unnamed.uDetailWind[3u];\nlet _e19 = chopAt((&_param36), (&_param37));\n_worked = ((_e17 + (_e18 * 0.5f)) + _e19);\n_reach = (min((0.05f + (0.25f * _worked)), 0.5f) * (1f + (0.2f * _run)));\nlet _e20 = unnamed.uEdge[1u];\nlet _e21 = _worked;\n_param38 = _pattern;\nlet _e22 = patchOf((&_param38));\n_cover = ((min((((_e20 * _e21) * 1.5f) * _e22), 0.8f) * exp((-(_off) / _reach))) * _stands);\n_swing = ((vec4<f32>(0.622296f, 0.286479f, 0.114592f, 0.047746f) * vLift_1) * cos(vPhase_1));\n_lying = (vWorldPos_1.xz - vec2<f32>(dot(_waveX, _swing), dot(_waveZ, _swing)));\n_param39 = _lying;\n_param40 = _dpx;\n_param41 = _dpy;\n_param42 = unnamed.uRippleClock;\nlet _e23 = laceAt((&_param39), (&_param40), (&_param41), (&_param42));\n_param43 = _e23;\n_param44 = _cover;\nlet _e24 = laced((&_param43), (&_param44));\n_lapped = _e24;\n_climb = ((((0.3f * exp((-(_off) / (0.02f + (0.1f * _lap[0u]))))) * _stands) * _fades) * (1f - smoothstep(0.02f, 0.08f, _pixel)));\n_n = normalize((_n + (vec3<f32>(_away[0u], 0f, _away[1u]) * _climb)));\n_sheet = mix(1f, smoothstep(0f, max((0.02f + (0.05f * _run)), (1.5f * _pixel)), _off), (_stands * _fades));\n_beside = (_stands * (1f - smoothstep(0f, 1.5f, _off)));\n}\n}\n_rough = clamp(_rough, 0f, 1f);\n_facing = clamp(abs(dot(_n, _view)), 0f, 1f);\n_fresnel = (0.02f + (0.98f * pow((1f - _facing), 5f)));\nlet _e25 = mediumColor();\n_atmosphereColor = _e25;\n_col = mix(unnamed.uDeepColor, unnamed.uShallowColor, vec3(clamp(((vCrest_1 * 1.4f) + 0.4f), 0f, 1f)));\nlet _e26 = unnamed.uDirectionalColor;\n_param45 = vWorldPos_1;\nlet _e27 = sunShade((&_param45));\n_sunlight = (_e26 * _e27);\n_incident = (unnamed.uAmbient + ((_sunlight * max(dot(_n, unnamed.uDirectionalDir), 0f)) * 0.6f));\n_halfVec = normalize((unnamed.uDirectionalDir + _view));\n_shine = min(mix(220f, 70f, _rough), ((2f / max((2f * _spread), 0.0001f)) - 2f));\n_energy = ((max(_shine, 2f) + 2f) / 222f);\n_spec = (pow(max(dot(_n, _halfVec), 0f), _shine) * _energy);\n_highlight = ((_sunlight * _spec) * 1.6f);\n_unlamped = _incident;\n_i = 0i;\nloop {\nif (_i < 16i) {\nif (_i >= unnamed.uLightCount) {\nbreak;\n}\n_param46 = _i;\n_param47 = vWorldPos_1;\nlet _e28 = lampAt((&_param46), (&_param47), (&_param48));\n_lightDir = _param48;\n_shaped = _e28;\nif (_shaped <= 0f) {\ncontinue;\n}\n_incident = (_incident + (((unnamed.uLightColor[_i] * max(dot(_n, _lightDir), 0f)) * _shaped) * 0.6f));\n_lampHalf = normalize((_lightDir + _view));\n_highlight = (_highlight + ((((unnamed.uLightColor[_i] * pow(max(dot(_n, _lampHalf), 0f), _shine)) * _energy) * _shaped) * 1.6f));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_col = (_col * _incident);\n_col = (_col + _highlight);\n_foam = max((smoothstep(0.55f, 0.85f, vCrest_1) * unnamed.uFoamGain), (_churned * 0.95f));\n_whitened = clamp(_incident, vec3(0f), vec3(1f));\nif (unnamed.uEdge[0u] > 0.5f) {\nlet _e29 = unnamed.uAmbient;\nlet _e30 = _sunlight;\nlet _e31 = _n;\nlet _e32 = unnamed.uDirectionalDir;\n_param49 = (_incident - _unlamped);\nlet _e33 = lampsOnFoam((&_param49));\n_whitened = ((_e29 + (_e30 * max(dot(_e31, _e32), 0f))) + _e33);\n}\n_col = mix(_col, (vec3<f32>(0.92f, 0.96f, 1f) * _whitened), vec3(max((_foam * 0.5f), (_lapped * 0.85f))));\n_foam = max(_foam, _lapped);\n_dist = distance(vWorldPos_1, unnamed.uCameraPos);\n_param50 = _dist;\n_param51 = vWorldPos_1[1u];\nlet _e34 = mediumFog((&_param50), (&_param51));\n_fog = _e34;\nlet _e35 = vWorldPos_1;\nlet _e36 = unnamed.uCameraPos;\n_param52 = _dist;\n_param53 = vWorldPos_1[1u];\n_param54 = normalize((_e35 - _e36));\nlet _e37 = mediumGlow((&_param52), (&_param53), (&_param54));\n_glow = _e37;\n_col = (mix(_col, _atmosphereColor, vec3(_fog)) + _glow);\n_param55 = _col;\nlet _e38 = applyOutputTransform((&_param55));\n_col = _e38;\n_param56 = _atmosphereColor;\nlet _e39 = applyOutputTransform((&_param56));\n_gradedAir = _e39;\n_airOpacity = mix((unnamed.uNadirOpacity * _bodied), 0.96f, _fresnel);\n_underwaterOpacity = mix((unnamed.uNadirOpacity * 0.55f), 0.88f, _fresnel);\n_opacity = mix(_airOpacity, _underwaterOpacity, unnamed.uUnderwaterFactor);\n_opacity = mix(_opacity, 0.96f, (_foam * 0.7f));\n_reflected = _gradedAir;\n_reflectionValid = 0f;\n_mirrored = mix(vReflectionClip_1, vReflectionRest_1, vec4(_beside));\nlet _e40 = (unnamed.uReflectionEnabled != 0i);\n_phi3 = _e40;\nif _e40 {\n_phi3 = (_mirrored[3u] > 0f);\n}\nif _phi3 {\n_reflectionUv = (((_mirrored.xy / vec2(_mirrored[3u])) * 0.5f) + vec2(0.5f));\n_reflectionUv = (_reflectionUv + (_n.xz * mix(0.008f, 0.022f, _fresnel)));\n_outside = max(-(_reflectionUv), (_reflectionUv - vec2(1f)));\n_reflectionValid = (1f - smoothstep(0.03f, 0.08f, max(_outside[0u], _outside[1u])));\n_blurPixels = (1.35f + min((_dist * 0.022f), 3.5f));\n_sceneReflection = vec3<f32>(0f, 0f, 0f);\n_filterWeight = 0f;\n_i1 = 0i;\nloop {\nif (_i1 < 9i) {\nif (_i1 >= unnamed.uReflectionFilterTaps) {\nbreak;\n}\nlet _e41 = _reflectionUv;\nlet _e42 = _i1;\n_indexable = array<vec2<f32>, 9>(vec2<f32>(0f, 0f), vec2<f32>(-0.62f, -0.31f), vec2<f32>(0.54f, 0.43f), vec2<f32>(-0.34f, 0.76f), vec2<f32>(0.78f, -0.57f), vec2<f32>(-0.88f, 0.28f), vec2<f32>(0.22f, -0.91f), vec2<f32>(0.91f, 0.08f), vec2<f32>(-0.18f, 0.94f));\n_sampleUv = (_e41 + ((_indexable[_e42] * unnamed.uReflectionTexelSize) * _blurPixels));\nlet _e43 = _i1;\n_indexable1 = array<f32, 9>(0.28f, 0.09f, 0.09f, 0.09f, 0.09f, 0.09f, 0.09f, 0.09f, 0.09f);\n_weight = _indexable1[_e43];\n_sceneReflection = (_sceneReflection + (textureSampleLevel(uReflectionMap_t, uReflectionMap_s, clamp(_sampleUv, vec2(0f), vec2(1f)), 0f).xyz * _weight));\n_filterWeight = (_filterWeight + _weight);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i1 = (_i1 + 1i);\n}\n}\n_sceneReflection = (_sceneReflection / vec3(max(_filterWeight, 0.001f)));\n_reflected = mix(_gradedAir, _sceneReflection, vec3(_reflectionValid));\n}\n_sceneWeight = (f32(unnamed.uReflectionEnabled) * _reflectionValid);\n_reflectionGain = mix(0.75f, 0.94f, _sceneWeight);\n_reflectivity = mix(_fresnel, 1f, unnamed.uMirror);\n_reflectedRadiance = min(((_reflectivity * _reflectionGain) * (1f - (_foam * 0.8f))), _opacity);\n_reflectionWeight = (_reflectedRadiance / max(_opacity, 0.001f));\n_col = mix(_col, _reflected, vec3(_reflectionWeight));\n_rimFraction = (abs(vGrid_1) / max(unnamed.uGridHalf, vec2<f32>(0.001f, 0.001f)));\n_rimT = max(_rimFraction[0u], _rimFraction[1u]);\n_rim = (1f - smoothstep(0.9f, 1f, _rimT));\n_edge = (1f - smoothstep(0.82f, 1f, _fog));\nlet _e44 = _col;\noutColor = vec4<f32>(_e44.x, _e44.y, _e44.z, ((((_opacity * _sheet) * _edge) * _rim) * unnamed.uVisibility));\nreturn;\n}\n@fragment \nfn main(@location(0) vWorldPos: vec3<f32>, @location(1) vNormal: vec3<f32>, @builtin(position) gl_FragCoord: vec4<f32>, @location(6) vPhase: vec4<f32>, @location(7) vLift: f32, @location(2) vCrest: f32, @location(3) vReflectionClip: vec4<f32>, @location(4) vReflectionRest: vec4<f32>, @location(5) vGrid: vec2<f32>) -> @location(0) vec4<f32> {\nvWorldPos_1 = vWorldPos;\nvNormal_1 = vNormal;\ngl_FragCoord_1 = gl_FragCoord;\nvPhase_1 = vPhase;\nvLift_1 = vLift;\nvCrest_1 = vCrest;\nvReflectionClip_1 = vReflectionClip;\nvReflectionRest_1 = vReflectionRest;\nvGrid_1 = vGrid;\nmain_1();\nreturn outColor;\n}\n";

export const WATER_VERT_WGSL = "struct GerstnerSurface {\noffset: vec3<f32>,\nnormal: vec3<f32>,\ncrest: f32,\n}\nstruct Uniforms {\nuViewProj: mat4x4<f32>,\nuReflectionViewProj: mat4x4<f32>,\nuCameraPos: vec3<f32>,\nuTime: f32,\nuGridOrigin: vec2<f32>,\nuGridSpan: vec2<f32>,\nuGridHalf: vec2<f32>,\nuNearHalf: vec2<f32>,\nuGridForward: vec2<f32>,\nuWindDir: vec2<f32>,\nuWaveGain: f32,\nuWaterLevel: f32,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(5) member: vec2<f32>,\n@location(0) member_1: vec3<f32>,\n@location(1) member_2: vec3<f32>,\n@location(2) member_3: f32,\n@location(6) member_4: vec4<f32>,\n@location(7) member_5: f32,\n@location(3) member_6: vec4<f32>,\n@location(4) member_7: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\nvar<private> aGrid_1: vec2<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> vGrid: vec2<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vCrest: f32;\nvar<private> vPhase: vec4<f32>;\nvar<private> vLift: f32;\nvar<private> vReflectionClip: vec4<f32>;\nvar<private> vReflectionRest: vec4<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nfn wavePhases(_p: ptr<function, vec2<f32>>, _time: ptr<function, f32>, _wx: ptr<function, vec4<f32>>, _wz: ptr<function, vec4<f32>>) -> vec4<f32> {\nreturn ((vec4<f32>(0.1848f, 0.349066f, 0.698132f, 1.256637f) * (((*_wx) * (*_p)[0u]) + ((*_wz) * (*_p)[1u]))) - (vec4<f32>(1.346434f, 1.850496f, 2.616997f, 3.51107f) * (*_time)));\n}\nfn waveWays(_wind: ptr<function, vec2<f32>>, _wx: ptr<function, vec4<f32>>, _wz: ptr<function, vec4<f32>>) {\nvar _shorten: vec4<f32>;\n(*_wx) = mix(vec4<f32>(1f, 0.6f, -0.707107f, 0.19996f), vec4((*_wind)[0u]), vec4(0.62f));\n(*_wz) = mix(vec4<f32>(0f, 0.8f, 0.707107f, -0.979804f), vec4((*_wind)[1u]), vec4(0.62f));\n_shorten = inverseSqrt((((*_wx) * (*_wx)) + ((*_wz) * (*_wz))));\n(*_wx) = ((*_wx) * _shorten);\n(*_wz) = ((*_wz) * _shorten);\nreturn;\n}\nfn gerstnerPhase(_k: ptr<function, f32>, _dir: ptr<function, vec2<f32>>, _p: ptr<function, vec2<f32>>, _time: ptr<function, f32>) -> f32 {\nvar _c: f32;\n_c = sqrt((9.81f / (*_k)));\nreturn ((*_k) * (dot((*_dir), (*_p)) - (_c * (*_time))));\n}\nfn gerstnerWavenumber(_i: ptr<function, i32>) -> f32 {\nvar _indexable: array<vec4<f32>, 4>;\nlet _e = (*_i);\n_indexable = array<vec4<f32>, 4>(vec4<f32>(1f, 0f, 0.115f, 34f), vec4<f32>(0.6f, 0.8f, 0.1f, 18f), vec4<f32>(-0.7f, 0.7f, 0.08f, 9f), vec4<f32>(0.2f, -0.98f, 0.06f, 5f));\nreturn (6.2831855f / (_indexable[_e][3u]));\n}\nfn gerstnerDirection(_i: ptr<function, i32>, _windDir: ptr<function, vec2<f32>>) -> vec2<f32> {\nvar _indexable: array<vec4<f32>, 4>;\nlet _e = (*_i);\n_indexable = array<vec4<f32>, 4>(vec4<f32>(1f, 0f, 0.115f, 34f), vec4<f32>(0.6f, 0.8f, 0.1f, 18f), vec4<f32>(-0.7f, 0.7f, 0.08f, 9f), vec4<f32>(0.2f, -0.98f, 0.06f, 5f));\nreturn normalize(mix(normalize(_indexable[_e].xy), (*_windDir), vec2(0.62f)));\n}\nfn gerstnerSurface(_p: ptr<function, vec2<f32>>, _time: ptr<function, f32>, _windDir: ptr<function, vec2<f32>>, _gain: ptr<function, f32>) -> GerstnerSurface {\nvar _s: GerstnerSurface;\nvar _i: i32;\nvar _dir: vec2<f32>;\nvar _param: i32;\nvar _param1: vec2<f32>;\nvar _steepness: f32;\nvar _indexable: array<vec4<f32>, 4>;\nvar _k: f32;\nvar _param2: i32;\nvar _f: f32;\nvar _param3: f32;\nvar _param4: vec2<f32>;\nvar _param5: vec2<f32>;\nvar _param6: f32;\nvar _a: f32;\n_s.offset = vec3<f32>(0f, 0f, 0f);\n_s.normal = vec3<f32>(0f, 1f, 0f);\n_s.crest = 0f;\n_i = 0i;\nloop {\nif (_i < 4i) {\n_param = _i;\n_param1 = (*_windDir);\nlet _e = gerstnerDirection((&_param), (&_param1));\n_dir = _e;\nlet _e1 = _i;\n_indexable = array<vec4<f32>, 4>(vec4<f32>(1f, 0f, 0.115f, 34f), vec4<f32>(0.6f, 0.8f, 0.1f, 18f), vec4<f32>(-0.7f, 0.7f, 0.08f, 9f), vec4<f32>(0.2f, -0.98f, 0.06f, 5f));\n_steepness = ((_indexable[_e1][2u]) * (*_gain));\n_param2 = _i;\nlet _e2 = gerstnerWavenumber((&_param2));\n_k = _e2;\n_param3 = _k;\n_param4 = _dir;\n_param5 = (*_p);\n_param6 = (*_time);\nlet _e3 = gerstnerPhase((&_param3), (&_param4), (&_param5), (&_param6));\n_f = _e3;\n_a = (_steepness / _k);\n_s.offset[0u] = (_s.offset[0u] + ((_dir[0u] * _a) * cos(_f)));\n_s.offset[1u] = (_s.offset[1u] + (_a * sin(_f)));\n_s.offset[2u] = (_s.offset[2u] + ((_dir[1u] * _a) * cos(_f)));\n_s.normal[0u] = (_s.normal[0u] - ((_dir[0u] * _steepness) * cos(_f)));\n_s.normal[2u] = (_s.normal[2u] - ((_dir[1u] * _steepness) * cos(_f)));\n_s.normal[1u] = (_s.normal[1u] - (_steepness * sin(_f)));\n_s.crest = (_s.crest + (sin(_f) * _steepness));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn _s;\n}\nfn waveFadeAt(_grid: ptr<function, vec2<f32>>, _nearHalf: ptr<function, vec2<f32>>) -> f32 {\nvar _rimFraction: vec2<f32>;\n_rimFraction = (abs((*_grid)) / max((*_nearHalf), vec2<f32>(0.0001f, 0.0001f)));\nreturn (1f - smoothstep(0.35f, 0.97f, max(_rimFraction[0u], _rimFraction[1u])));\n}\nfn main_1() {\nvar _grid: vec2<f32>;\nvar _waveFade: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _laid: vec2<f32>;\nvar _base: vec3<f32>;\nvar _sea: GerstnerSurface;\nvar _param2: vec2<f32>;\nvar _param3: f32;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _pos: vec3<f32>;\nvar _waveX: vec4<f32>;\nvar _waveZ: vec4<f32>;\nvar _param6: vec2<f32>;\nvar _param7: vec4<f32>;\nvar _param8: vec4<f32>;\nvar _param9: vec2<f32>;\nvar _param10: f32;\nvar _param11: vec4<f32>;\nvar _param12: vec4<f32>;\n_grid = (aGrid_1 * unnamed.uGridSpan);\nvGrid = _grid;\n_param = _grid;\n_param1 = unnamed.uNearHalf;\nlet _e = waveFadeAt((&_param), (&_param1));\n_waveFade = _e;\n_laid = ((vec2<f32>(unnamed.uGridForward[1u], -(unnamed.uGridForward[0u])) * _grid[0u]) + (unnamed.uGridForward * _grid[1u]));\n_base = vec3<f32>((unnamed.uGridOrigin[0u] + _laid[0u]), unnamed.uWaterLevel, (unnamed.uGridOrigin[1u] + _laid[1u]));\nlet _e1 = _waveFade;\nlet _e2 = unnamed.uWaveGain;\n_param2 = _base.xz;\n_param3 = unnamed.uTime;\n_param4 = unnamed.uWindDir;\n_param5 = (_e1 * _e2);\nlet _e3 = gerstnerSurface((&_param2), (&_param3), (&_param4), (&_param5));\n_sea = _e3;\n_pos = (_base + _sea.offset);\nvWorldPos = _pos;\nvNormal = normalize(_sea.normal);\nvCrest = _sea.crest;\n_param6 = unnamed.uWindDir;\nwaveWays((&_param6), (&_param7), (&_param8));\n_waveX = _param7;\n_waveZ = _param8;\n_param9 = _base.xz;\n_param10 = unnamed.uTime;\n_param11 = _waveX;\n_param12 = _waveZ;\nlet _e4 = wavePhases((&_param9), (&_param10), (&_param11), (&_param12));\nvPhase = _e4;\nvLift = (_waveFade * unnamed.uWaveGain);\nlet _e5 = _pos;\nvReflectionClip = (unnamed.uReflectionViewProj * vec4<f32>(_e5.x, _e5.y, _e5.z, 1f));\nvReflectionRest = (unnamed.uReflectionViewProj * vec4<f32>(_pos[0u], unnamed.uWaterLevel, _pos[2u], 1f));\nlet _e6 = _pos;\nunnamed_1.gl_Position = (unnamed.uViewProj * vec4<f32>(_e6.x, _e6.y, _e6.z, 1f));\nreturn;\n}\n@vertex \nfn main(@location(0) aGrid: vec2<f32>) -> VertexOutput {\naGrid_1 = aGrid;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vGrid, vWorldPos, vNormal, vCrest, vPhase, vLift, vReflectionClip, vReflectionRest, unnamed_1.gl_Position);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const WATER_BINDINGS = {
  "WATER_FRAG": {
    "uniforms": 1,
    "uniformSize": 3024,
    "fields": {
      "uGridHalf": {
        "offset": 0,
        "size": 8,
        "type": "vec2"
      },
      "uFoamGain": {
        "offset": 8,
        "size": 4,
        "type": "float"
      },
      "uNadirOpacity": {
        "offset": 12,
        "size": 4,
        "type": "float"
      },
      "uVisibility": {
        "offset": 16,
        "size": 4,
        "type": "float"
      },
      "uMirror": {
        "offset": 20,
        "size": 4,
        "type": "float"
      },
      "uDeepColor": {
        "offset": 32,
        "size": 12,
        "type": "vec3"
      },
      "uShallowColor": {
        "offset": 48,
        "size": 12,
        "type": "vec3"
      },
      "uDirectionalDir": {
        "offset": 64,
        "size": 12,
        "type": "vec3"
      },
      "uDirectionalColor": {
        "offset": 80,
        "size": 12,
        "type": "vec3"
      },
      "uAmbient": {
        "offset": 96,
        "size": 12,
        "type": "vec3"
      },
      "uLightCount": {
        "offset": 108,
        "size": 4,
        "type": "int"
      },
      "uLightPos": {
        "offset": 112,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightColor": {
        "offset": 368,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightRadius": {
        "offset": 624,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLightWeight": {
        "offset": 880,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLightFalloff": {
        "offset": 1136,
        "size": 4,
        "type": "int"
      },
      "uLightDir": {
        "offset": 1152,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightCone": {
        "offset": 1408,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uSunShadeMatrix": {
        "offset": 1664,
        "size": 64,
        "type": "mat4"
      },
      "uSunShadeMoving": {
        "offset": 1728,
        "size": 64,
        "type": "mat4"
      },
      "uSunShade": {
        "offset": 1792,
        "size": 16,
        "type": "vec4"
      },
      "uSunShadeReach": {
        "offset": 1808,
        "size": 8,
        "type": "vec2"
      },
      "uSunShadeLayers": {
        "offset": 1816,
        "size": 4,
        "type": "int"
      },
      "uLampShade": {
        "offset": 1824,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLampShadeAt": {
        "offset": 2080,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLiveShade": {
        "offset": 2336,
        "size": 32,
        "type": "vec4",
        "length": 2,
        "stride": 16
      },
      "uLiveShadeAt": {
        "offset": 2368,
        "size": 32,
        "type": "vec4",
        "length": 2,
        "stride": 16
      },
      "uFogColor": {
        "offset": 2400,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 2416,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 2432,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 2448,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwaterFactor": {
        "offset": 2460,
        "size": 4,
        "type": "float"
      },
      "uFogLayer2": {
        "offset": 2464,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 2480,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 2496,
        "size": 16,
        "type": "vec4"
      },
      "uCameraPos": {
        "offset": 2512,
        "size": 12,
        "type": "vec3"
      },
      "uReflectionEnabled": {
        "offset": 2524,
        "size": 4,
        "type": "int"
      },
      "uReflectionTexelSize": {
        "offset": 2528,
        "size": 8,
        "type": "vec2"
      },
      "uReflectionFilterTaps": {
        "offset": 2536,
        "size": 4,
        "type": "int"
      },
      "uOutputTransform": {
        "offset": 2540,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 2544,
        "size": 4,
        "type": "float"
      },
      "uDryCount": {
        "offset": 2548,
        "size": 4,
        "type": "int"
      },
      "uDryPlace": {
        "offset": 2560,
        "size": 128,
        "type": "vec4",
        "length": 8,
        "stride": 16
      },
      "uDrySize": {
        "offset": 2688,
        "size": 128,
        "type": "vec4",
        "length": 8,
        "stride": 16
      },
      "uRippleArea": {
        "offset": 2816,
        "size": 16,
        "type": "vec4"
      },
      "uRippleClock": {
        "offset": 2832,
        "size": 4,
        "type": "float"
      },
      "uDetailWind": {
        "offset": 2848,
        "size": 16,
        "type": "vec4"
      },
      "uDepthToWorld": {
        "offset": 2864,
        "size": 64,
        "type": "mat4"
      },
      "uWorldToDepth": {
        "offset": 2928,
        "size": 64,
        "type": "mat4"
      },
      "uInvViewport": {
        "offset": 2992,
        "size": 8,
        "type": "vec2"
      },
      "uEdge": {
        "offset": 3008,
        "size": 12,
        "type": "vec3"
      }
    },
    "textures": {
      "uSunShadows": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2DArray",
        "share": "shadow"
      },
      "uPointShadows": {
        "texture": 34,
        "sampler": 33,
        "type": "sampler2DArray",
        "share": "shadow"
      },
      "uReflectionMap": {
        "texture": 35,
        "sampler": 36,
        "type": "sampler2D"
      },
      "uRipples": {
        "texture": 37,
        "sampler": 38,
        "type": "sampler2D"
      },
      "uDetail": {
        "texture": 39,
        "sampler": 40,
        "type": "sampler2D"
      },
      "uSceneDepth": {
        "texture": 41,
        "sampler": 42,
        "type": "sampler2D"
      }
    }
  },
  "WATER_VERT": {
    "uniforms": 0,
    "uniformSize": 208,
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
      },
      "uCameraPos": {
        "offset": 128,
        "size": 12,
        "type": "vec3"
      },
      "uTime": {
        "offset": 140,
        "size": 4,
        "type": "float"
      },
      "uGridOrigin": {
        "offset": 144,
        "size": 8,
        "type": "vec2"
      },
      "uGridSpan": {
        "offset": 152,
        "size": 8,
        "type": "vec2"
      },
      "uGridHalf": {
        "offset": 160,
        "size": 8,
        "type": "vec2"
      },
      "uNearHalf": {
        "offset": 168,
        "size": 8,
        "type": "vec2"
      },
      "uGridForward": {
        "offset": 176,
        "size": 8,
        "type": "vec2"
      },
      "uWindDir": {
        "offset": 184,
        "size": 8,
        "type": "vec2"
      },
      "uWaveGain": {
        "offset": 192,
        "size": 4,
        "type": "float"
      },
      "uWaterLevel": {
        "offset": 196,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {}
  }
} as const;
