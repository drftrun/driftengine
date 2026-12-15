/*
 * Generated from ../water.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const WATER_FRAG_WGSL = "struct Uniforms {\nuGridHalf: vec2<f32>,\nuFoamGain: f32,\nuNadirOpacity: f32,\nuVisibility: f32,\nuMirror: f32,\nuDeepColor: vec3<f32>,\nuShallowColor: vec3<f32>,\nuDirectionalDir: vec3<f32>,\nuDirectionalColor: vec3<f32>,\nuAmbient: vec3<f32>,\nuLightCount: i32,\nuLightPos: array<vec3<f32>, 16>,\nuLightColor: array<vec3<f32>, 16>,\nuLightRadius: array<vec4<f32>, 16>,\nuLightWeight: array<vec4<f32>, 16>,\nuLightFalloff: i32,\nuLightDir: array<vec3<f32>, 16>,\nuLightCone: array<vec4<f32>, 16>,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwaterFactor: f32,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuCameraPos: vec3<f32>,\nuReflectionEnabled: i32,\nuReflectionTexelSize: vec2<f32>,\nuReflectionFilterTaps: i32,\nuOutputTransform: i32,\nuOutputExposure: f32,\nuDryCount: i32,\nuDryPlace: array<vec4<f32>, 8>,\nuDrySize: array<vec4<f32>, 8>,\nuRippleArea: vec4<f32>,\nuRippleClock: f32,\nuDetailWind: vec4<f32>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(36) \nvar uDetail_t: texture_2d<f32>;\n@group(0) @binding(37) \nvar uDetail_s: sampler;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\n@group(0) @binding(34) \nvar uRipples_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uRipples_s: sampler;\nvar<private> vCrest_1: f32;\nvar<private> vReflectionClip_1: vec4<f32>;\n@group(0) @binding(32) \nvar uReflectionMap_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uReflectionMap_s: sampler;\nvar<private> vGrid_1: vec2<f32>;\nvar<private> outColor: vec4<f32>;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn mediumGlow(_dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _span: f32;\nvar _perMetre: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _hidden: f32;\nvar _lobe: f32;\nvar _phi: bool;\nvar _phi1: bool;\nlet _e = (unnamed.uFogRange[2u] == 1f);\n_phi = _e;\nif !(_e) {\n_phi = (max(max(unnamed.uFogGlow[0u], unnamed.uFogGlow[1u]), unnamed.uFogGlow[2u]) <= 0f);\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nlet _e1 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi1 = _e1;\nif _e1 {\n_phi1 = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\nif _phi1 {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_span = ((*_dist) - min(unnamed.uFogRange[0u], (*_dist)));\nif (_span <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e2 = hazeDepth((&_param), (&_param1));\n_perMetre = (_e2 / _span);\n_hidden = (1f - exp((-(_perMetre) * max((_span - unnamed.uFogGlowDir[3u]), 0f))));\n_lobe = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nreturn (unnamed.uFogGlow.xyz * ((_lobe * _hidden) * (1f - unnamed.uUnderwaterFactor)));\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _wetLinear: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _wet: f32;\nvar _phi: bool;\nlet _e = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e;\nif _e {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (unnamed.uUnderwaterFactor <= 0f) {\nreturn _ramp;\n}\n_wetLinear = (unnamed.uFogMedium[3u] * (*_dist));\nreturn mix(_ramp, (1f - exp2(((-(_wetLinear) * _wetLinear) * 1.442695f))), unnamed.uUnderwaterFactor);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = hazeDepth((&_param), (&_param1));\n_local1 = (1f - max(exp(-(_e1)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (unnamed.uUnderwaterFactor <= 0f) {\nreturn _air;\n}\n_wet = (unnamed.uFogMedium[3u] * (*_dist));\nreturn mix(_air, (1f - exp2(((-(_wet) * _wet) * 1.442695f))), unnamed.uUnderwaterFactor);\n}\nfn mediumColor() -> vec3<f32> {\nreturn mix(unnamed.uFogColor, unnamed.uUnderwaterColor, vec3(unnamed.uUnderwaterFactor));\n}\nfn detailAt(_p: ptr<function, vec2<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>, _t: ptr<function, f32>, _pattern: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _w: vec2<f32>;\nvar _toWind: mat2x2<f32>;\nvar _tile: f32;\nvar _q: vec2<f32>;\nvar _qx: vec2<f32>;\nvar _qy: vec2<f32>;\nvar _a: vec4<f32>;\nvar _turn: mat2x2<f32>;\nvar _wide: f32;\nvar _r: vec2<f32>;\nvar _b: vec4<f32>;\nvar _sa: vec2<f32>;\nvar _sb: vec2<f32>;\nvar _va: f32;\nvar _vb: f32;\n_w = unnamed.uDetailWind.xy;\n_toWind = mat2x2<f32>(vec2<f32>(_w[0u], -(_w[1u])), vec2<f32>(_w[1u], _w[0u]));\n_tile = unnamed.uDetailWind[2u];\n_q = (_toWind * (*_p));\n_qx = (_toWind * (*_dx));\n_qy = (_toWind * (*_dy));\n_a = textureSampleGrad(uDetail_t, uDetail_s, ((_q + vec2<f32>(((*_t) * 0.31f), ((*_t) * 0.07f))) / vec2(_tile)), (_qx / vec2(_tile)), (_qy / vec2(_tile)));\n_turn = mat2x2<f32>(vec2<f32>(0.8f, 0.6f), vec2<f32>(-0.6f, 0.8f));\n_wide = (_tile * 2.71f);\n_r = (_turn * _q);\n_b = textureSampleGrad(uDetail_t, uDetail_s, ((_r + vec2<f32>((-((*_t)) * 0.12f), ((*_t) * 0.23f))) / vec2(_wide)), ((_turn * _qx) / vec2(_wide)), ((_turn * _qy) / vec2(_wide)));\n_sa = ((_a.xy * 2f) - vec2(1f));\n_sb = (transpose(_turn) * ((_b.xy * 2f) - vec2(1f)));\n_va = max(((_a[2u] * 2f) - dot(((_a.xy * 2f) - vec2(1f)), ((_a.xy * 2f) - vec2(1f)))), 0f);\n_vb = max(((_b[2u] * 2f) - dot(((_b.xy * 2f) - vec2(1f)), ((_b.xy * 2f) - vec2(1f)))), 0f);\n(*_pattern) = vec2<f32>(_sa[0u], _sb[1u]);\nlet _e = (transpose(_toWind) * (_sa + (_sb * 0.7f)));\nreturn vec3<f32>(_e.x, _e.y, (_va + (0.49f * _vb)));\n}\nfn hullBreadth(_s: ptr<function, f32>) -> f32 {\nvar _t: f32;\nif ((*_s) <= -0.15f) {\n_t = ((-0.15f - (*_s)) / 0.85f);\nreturn (1f - ((0.25f * _t) * _t));\n}\nreturn max(0f, (1f - pow(max((((*_s) - -0.15f) / 1.15f), 0f), 2.4f)));\n}\nfn insideDryHull(_p: ptr<function, vec2<f32>>) -> bool {\nvar _i: i32;\nvar _d: vec2<f32>;\nvar _ahead: vec2<f32>;\nvar _s: f32;\nvar _across: f32;\nvar _param: f32;\nvar _phi: bool;\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= unnamed.uDryCount) {\nbreak;\n}\n_d = ((*_p) - unnamed.uDryPlace[_i].xy);\n_ahead = unnamed.uDryPlace[_i].zw;\n_s = (dot(_d, _ahead) / (unnamed.uDrySize[_i][0u]));\n_across = abs(((_d[0u] * _ahead[1u]) - (_d[1u] * _ahead[0u])));\nlet _e = (abs(_s) < 1f);\n_phi = _e;\nif _e {\nlet _e1 = _across;\nlet _e2 = unnamed.uDrySize[_i][1u];\n_param = _s;\nlet _e3 = hullBreadth((&_param));\n_phi = (_e1 < (_e2 * _e3));\n}\nif _phi {\nreturn true;\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn false;\n}\nfn main_1() {\nvar _dpx: vec2<f32>;\nvar _dpy: vec2<f32>;\nvar _param: vec2<f32>;\nvar _n: vec3<f32>;\nvar _rough: f32;\nvar _churned: f32;\nvar _foamed: f32;\nvar _rippleUv: vec2<f32>;\nvar _ripple: vec4<f32>;\nvar _slope: vec2<f32>;\nvar _strength: f32;\nvar _detail: vec3<f32>;\nvar _pattern: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;\nvar _param3: vec2<f32>;\nvar _param4: f32;\nvar _param5: vec2<f32>;\nvar _spread: f32;\nvar _lace: f32;\nvar _view: vec3<f32>;\nvar _facing: f32;\nvar _fresnel: f32;\nvar _atmosphereColor: vec3<f32>;\nvar _col: vec3<f32>;\nvar _incident: vec3<f32>;\nvar _halfVec: vec3<f32>;\nvar _shine: f32;\nvar _energy: f32;\nvar _spec: f32;\nvar _highlight: vec3<f32>;\nvar _i: i32;\nvar _toLight: vec3<f32>;\nvar _lightDist: f32;\nvar _exponent: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window: f32;\nvar _lightDir: vec3<f32>;\nvar _shaped: f32;\nvar _lampHalf: vec3<f32>;\nvar _foam: f32;\nvar _dist: f32;\nvar _fog: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _glow: vec3<f32>;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: vec3<f32>;\nvar _param11: vec3<f32>;\nvar _gradedAir: vec3<f32>;\nvar _param12: vec3<f32>;\nvar _airOpacity: f32;\nvar _underwaterOpacity: f32;\nvar _opacity: f32;\nvar _reflected: vec3<f32>;\nvar _reflectionValid: f32;\nvar _reflectionUv: vec2<f32>;\nvar _outside: vec2<f32>;\nvar _blurPixels: f32;\nvar _sceneReflection: vec3<f32>;\nvar _filterWeight: f32;\nvar _i1: i32;\nvar _sampleUv: vec2<f32>;\nvar _indexable: array<vec2<f32>, 9>;\nvar _weight: f32;\nvar _indexable1: array<f32, 9>;\nvar _sceneWeight: f32;\nvar _reflectionGain: f32;\nvar _reflectivity: f32;\nvar _reflectedRadiance: f32;\nvar _reflectionWeight: f32;\nvar _rimFraction: vec2<f32>;\nvar _rimT: f32;\nvar _rim: f32;\nvar _edge: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\n_dpx = dpdx(vWorldPos_1.xz);\n_dpy = dpdy(vWorldPos_1.xz);\n_param = vWorldPos_1.xz;\nlet _e = insideDryHull((&_param));\nif _e {\ndiscard;\n}\n_n = normalize(vNormal_1);\n_rough = ((0.08f + (0.45f * clamp(unnamed.uFoamGain, 0f, 1f))) * unnamed.uDetailWind[3u]);\n_churned = 0f;\n_foamed = 0f;\nif (unnamed.uRippleArea[3u] > 0f) {\n_rippleUv = ((vWorldPos_1.xz - unnamed.uRippleArea.xy) / vec2(unnamed.uRippleArea[2u]));\nlet _e1 = (_rippleUv[0u] > 0f);\n_phi = _e1;\nif _e1 {\n_phi = (_rippleUv[1u] > 0f);\n}\nlet _e2 = _phi;\n_phi1 = _e2;\nif _e2 {\n_phi1 = (_rippleUv[0u] < 1f);\n}\nlet _e3 = _phi1;\n_phi2 = _e3;\nif _e3 {\n_phi2 = (_rippleUv[1u] < 1f);\n}\nif _phi2 {\n_ripple = textureSampleGrad(uRipples_t, uRipples_s, _rippleUv, (_dpx / vec2(unnamed.uRippleArea[2u])), (_dpy / vec2(unnamed.uRippleArea[2u])));\n_slope = (((_ripple.xy * 2f) - vec2(1f)) * unnamed.uRippleArea[3u]);\n_rough = (_rough + (_ripple[3u] * 0.8f));\n_n = normalize((_n - vec3<f32>(_slope[0u], 0f, _slope[1u])));\n_foamed = _ripple[2u];\n}\n}\n_strength = (min(_rough, 1.5f) * 0.9f);\n_param1 = vWorldPos_1.xz;\n_param2 = _dpx;\n_param3 = _dpy;\n_param4 = unnamed.uRippleClock;\nlet _e4 = detailAt((&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\n_pattern = _param5;\n_detail = _e4;\n_n = normalize((_n - (vec3<f32>(_detail[0u], 0f, _detail[1u]) * _strength)));\n_spread = ((_detail[2u] * _strength) * _strength);\n_lace = clamp(((0.5f + (0.9f * _pattern[0u])) + (0.6f * _pattern[1u])), 0f, 1f);\n_churned = (smoothstep((1f - _foamed), (1.12f - _foamed), _lace) * step(0.002f, _foamed));\n_rough = clamp(_rough, 0f, 1f);\n_view = normalize((unnamed.uCameraPos - vWorldPos_1));\n_facing = clamp(abs(dot(_n, _view)), 0f, 1f);\n_fresnel = (0.02f + (0.98f * pow((1f - _facing), 5f)));\nlet _e5 = mediumColor();\n_atmosphereColor = _e5;\n_col = mix(unnamed.uDeepColor, unnamed.uShallowColor, vec3(clamp(((vCrest_1 * 1.4f) + 0.4f), 0f, 1f)));\n_incident = (unnamed.uAmbient + ((unnamed.uDirectionalColor * max(dot(_n, unnamed.uDirectionalDir), 0f)) * 0.6f));\n_halfVec = normalize((unnamed.uDirectionalDir + _view));\n_shine = min(mix(220f, 70f, _rough), ((2f / max((2f * _spread), 0.0001f)) - 2f));\n_energy = ((max(_shine, 2f) + 2f) / 222f);\n_spec = (pow(max(dot(_n, _halfVec), 0f), _shine) * _energy);\n_highlight = ((unnamed.uDirectionalColor * _spec) * 1.6f);\n_i = 0i;\nloop {\nif (_i < 16i) {\nif (_i >= unnamed.uLightCount) {\nbreak;\n}\n_toLight = (unnamed.uLightPos[_i] - vWorldPos_1);\n_lightDist = length(_toLight);\n_exponent = (unnamed.uLightCone[_i][2u]);\nif (_exponent > 0f) {\n_reach = (_lightDist / max((unnamed.uLightRadius[_i][0u]), 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _exponent);\n} else {\nif (unnamed.uLightFalloff == 1i) {\n_window = clamp((1f - pow((_lightDist / max((unnamed.uLightRadius[_i][0u]), 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window * _window) / max((_lightDist * _lightDist), 0.01f));\n} else {\n_falloff = clamp((1f - (_lightDist / max((unnamed.uLightRadius[_i][0u]), 0.0001f))), 0f, 1f);\n}\n}\n_lightDir = (_toLight / vec3(max(_lightDist, 0.0001f)));\n_falloff = (_falloff * smoothstep((unnamed.uLightCone[_i][1u]), (unnamed.uLightCone[_i][0u]), dot(-(_lightDir), unnamed.uLightDir[_i])));\nif (_falloff <= 0f) {\ncontinue;\n}\n_shaped = (_falloff * (unnamed.uLightWeight[_i][0u]));\n_incident = (_incident + (((unnamed.uLightColor[_i] * max(dot(_n, _lightDir), 0f)) * _shaped) * 0.6f));\n_lampHalf = normalize((_lightDir + _view));\n_highlight = (_highlight + ((((unnamed.uLightColor[_i] * pow(max(dot(_n, _lampHalf), 0f), _shine)) * _energy) * _shaped) * 1.6f));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_col = (_col * _incident);\n_col = (_col + _highlight);\n_foam = max((smoothstep(0.55f, 0.85f, vCrest_1) * unnamed.uFoamGain), (_churned * 0.95f));\n_col = mix(_col, (vec3<f32>(0.92f, 0.96f, 1f) * clamp(_incident, vec3(0f), vec3(1f))), vec3((_foam * 0.5f)));\n_dist = distance(vWorldPos_1, unnamed.uCameraPos);\n_param6 = _dist;\n_param7 = vWorldPos_1[1u];\nlet _e6 = mediumFog((&_param6), (&_param7));\n_fog = _e6;\nlet _e7 = vWorldPos_1;\nlet _e8 = unnamed.uCameraPos;\n_param8 = _dist;\n_param9 = vWorldPos_1[1u];\n_param10 = normalize((_e7 - _e8));\nlet _e9 = mediumGlow((&_param8), (&_param9), (&_param10));\n_glow = _e9;\n_col = (mix(_col, _atmosphereColor, vec3(_fog)) + _glow);\n_param11 = _col;\nlet _e10 = applyOutputTransform((&_param11));\n_col = _e10;\n_param12 = _atmosphereColor;\nlet _e11 = applyOutputTransform((&_param12));\n_gradedAir = _e11;\n_airOpacity = mix(unnamed.uNadirOpacity, 0.96f, _fresnel);\n_underwaterOpacity = mix((unnamed.uNadirOpacity * 0.55f), 0.88f, _fresnel);\n_opacity = mix(_airOpacity, _underwaterOpacity, unnamed.uUnderwaterFactor);\n_opacity = mix(_opacity, 0.96f, (_foam * 0.7f));\n_reflected = _gradedAir;\n_reflectionValid = 0f;\nlet _e12 = (unnamed.uReflectionEnabled != 0i);\n_phi3 = _e12;\nif _e12 {\n_phi3 = (vReflectionClip_1[3u] > 0f);\n}\nif _phi3 {\n_reflectionUv = (((vReflectionClip_1.xy / vec2(vReflectionClip_1[3u])) * 0.5f) + vec2(0.5f));\n_reflectionUv = (_reflectionUv + (_n.xz * mix(0.008f, 0.022f, _fresnel)));\n_outside = max(-(_reflectionUv), (_reflectionUv - vec2(1f)));\n_reflectionValid = (1f - smoothstep(0.03f, 0.08f, max(_outside[0u], _outside[1u])));\n_blurPixels = (1.35f + min((_dist * 0.022f), 3.5f));\n_sceneReflection = vec3<f32>(0f, 0f, 0f);\n_filterWeight = 0f;\n_i1 = 0i;\nloop {\nif (_i1 < 9i) {\nif (_i1 >= unnamed.uReflectionFilterTaps) {\nbreak;\n}\nlet _e13 = _reflectionUv;\nlet _e14 = _i1;\n_indexable = array<vec2<f32>, 9>(vec2<f32>(0f, 0f), vec2<f32>(-0.62f, -0.31f), vec2<f32>(0.54f, 0.43f), vec2<f32>(-0.34f, 0.76f), vec2<f32>(0.78f, -0.57f), vec2<f32>(-0.88f, 0.28f), vec2<f32>(0.22f, -0.91f), vec2<f32>(0.91f, 0.08f), vec2<f32>(-0.18f, 0.94f));\n_sampleUv = (_e13 + ((_indexable[_e14] * unnamed.uReflectionTexelSize) * _blurPixels));\nlet _e15 = _i1;\n_indexable1 = array<f32, 9>(0.28f, 0.09f, 0.09f, 0.09f, 0.09f, 0.09f, 0.09f, 0.09f, 0.09f);\n_weight = _indexable1[_e15];\n_sceneReflection = (_sceneReflection + (textureSampleLevel(uReflectionMap_t, uReflectionMap_s, clamp(_sampleUv, vec2(0f), vec2(1f)), 0f).xyz * _weight));\n_filterWeight = (_filterWeight + _weight);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i1 = (_i1 + 1i);\n}\n}\n_sceneReflection = (_sceneReflection / vec3(max(_filterWeight, 0.001f)));\n_reflected = mix(_gradedAir, _sceneReflection, vec3(_reflectionValid));\n}\n_sceneWeight = (f32(unnamed.uReflectionEnabled) * _reflectionValid);\n_reflectionGain = mix(0.75f, 0.94f, _sceneWeight);\n_reflectivity = mix(_fresnel, 1f, unnamed.uMirror);\n_reflectedRadiance = min(((_reflectivity * _reflectionGain) * (1f - (_foam * 0.8f))), _opacity);\n_reflectionWeight = (_reflectedRadiance / max(_opacity, 0.001f));\n_col = mix(_col, _reflected, vec3(_reflectionWeight));\n_rimFraction = (abs(vGrid_1) / max(unnamed.uGridHalf, vec2<f32>(0.001f, 0.001f)));\n_rimT = max(_rimFraction[0u], _rimFraction[1u]);\n_rim = (1f - smoothstep(0.9f, 1f, _rimT));\n_edge = (1f - smoothstep(0.82f, 1f, _fog));\nlet _e16 = _col;\noutColor = vec4<f32>(_e16.x, _e16.y, _e16.z, (((_opacity * _edge) * _rim) * unnamed.uVisibility));\nreturn;\n}\n@fragment \nfn main(@location(0) vWorldPos: vec3<f32>, @location(1) vNormal: vec3<f32>, @location(2) vCrest: f32, @location(3) vReflectionClip: vec4<f32>, @location(4) vGrid: vec2<f32>) -> @location(0) vec4<f32> {\nvWorldPos_1 = vWorldPos;\nvNormal_1 = vNormal;\nvCrest_1 = vCrest;\nvReflectionClip_1 = vReflectionClip;\nvGrid_1 = vGrid;\nmain_1();\nreturn outColor;\n}\n";

export const WATER_VERT_WGSL = "struct GerstnerSurface {\noffset: vec3<f32>,\nnormal: vec3<f32>,\ncrest: f32,\n}\nstruct Uniforms {\nuViewProj: mat4x4<f32>,\nuReflectionViewProj: mat4x4<f32>,\nuCameraPos: vec3<f32>,\nuTime: f32,\nuGridOrigin: vec2<f32>,\nuGridSpan: vec2<f32>,\nuGridHalf: vec2<f32>,\nuNearHalf: vec2<f32>,\nuGridForward: vec2<f32>,\nuWindDir: vec2<f32>,\nuWaveGain: f32,\nuWaterLevel: f32,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(4) member: vec2<f32>,\n@location(0) member_1: vec3<f32>,\n@location(1) member_2: vec3<f32>,\n@location(2) member_3: f32,\n@location(3) member_4: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\nvar<private> aGrid_1: vec2<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> vGrid: vec2<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vCrest: f32;\nvar<private> vReflectionClip: vec4<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nfn gerstnerPhase(_k: ptr<function, f32>, _dir: ptr<function, vec2<f32>>, _p: ptr<function, vec2<f32>>, _time: ptr<function, f32>) -> f32 {\nvar _c: f32;\n_c = sqrt((9.81f / (*_k)));\nreturn ((*_k) * (dot((*_dir), (*_p)) - (_c * (*_time))));\n}\nfn gerstnerWavenumber(_i: ptr<function, i32>) -> f32 {\nvar _indexable: array<vec4<f32>, 4>;\nlet _e = (*_i);\n_indexable = array<vec4<f32>, 4>(vec4<f32>(1f, 0f, 0.115f, 34f), vec4<f32>(0.6f, 0.8f, 0.1f, 18f), vec4<f32>(-0.7f, 0.7f, 0.08f, 9f), vec4<f32>(0.2f, -0.98f, 0.06f, 5f));\nreturn (6.2831855f / (_indexable[_e][3u]));\n}\nfn gerstnerDirection(_i: ptr<function, i32>, _windDir: ptr<function, vec2<f32>>) -> vec2<f32> {\nvar _indexable: array<vec4<f32>, 4>;\nlet _e = (*_i);\n_indexable = array<vec4<f32>, 4>(vec4<f32>(1f, 0f, 0.115f, 34f), vec4<f32>(0.6f, 0.8f, 0.1f, 18f), vec4<f32>(-0.7f, 0.7f, 0.08f, 9f), vec4<f32>(0.2f, -0.98f, 0.06f, 5f));\nreturn normalize(mix(normalize(_indexable[_e].xy), (*_windDir), vec2(0.62f)));\n}\nfn gerstnerSurface(_p: ptr<function, vec2<f32>>, _time: ptr<function, f32>, _windDir: ptr<function, vec2<f32>>, _gain: ptr<function, f32>) -> GerstnerSurface {\nvar _s: GerstnerSurface;\nvar _i: i32;\nvar _dir: vec2<f32>;\nvar _param: i32;\nvar _param1: vec2<f32>;\nvar _steepness: f32;\nvar _indexable: array<vec4<f32>, 4>;\nvar _k: f32;\nvar _param2: i32;\nvar _f: f32;\nvar _param3: f32;\nvar _param4: vec2<f32>;\nvar _param5: vec2<f32>;\nvar _param6: f32;\nvar _a: f32;\n_s.offset = vec3<f32>(0f, 0f, 0f);\n_s.normal = vec3<f32>(0f, 1f, 0f);\n_s.crest = 0f;\n_i = 0i;\nloop {\nif (_i < 4i) {\n_param = _i;\n_param1 = (*_windDir);\nlet _e = gerstnerDirection((&_param), (&_param1));\n_dir = _e;\nlet _e1 = _i;\n_indexable = array<vec4<f32>, 4>(vec4<f32>(1f, 0f, 0.115f, 34f), vec4<f32>(0.6f, 0.8f, 0.1f, 18f), vec4<f32>(-0.7f, 0.7f, 0.08f, 9f), vec4<f32>(0.2f, -0.98f, 0.06f, 5f));\n_steepness = ((_indexable[_e1][2u]) * (*_gain));\n_param2 = _i;\nlet _e2 = gerstnerWavenumber((&_param2));\n_k = _e2;\n_param3 = _k;\n_param4 = _dir;\n_param5 = (*_p);\n_param6 = (*_time);\nlet _e3 = gerstnerPhase((&_param3), (&_param4), (&_param5), (&_param6));\n_f = _e3;\n_a = (_steepness / _k);\n_s.offset[0u] = (_s.offset[0u] + ((_dir[0u] * _a) * cos(_f)));\n_s.offset[1u] = (_s.offset[1u] + (_a * sin(_f)));\n_s.offset[2u] = (_s.offset[2u] + ((_dir[1u] * _a) * cos(_f)));\n_s.normal[0u] = (_s.normal[0u] - ((_dir[0u] * _steepness) * cos(_f)));\n_s.normal[2u] = (_s.normal[2u] - ((_dir[1u] * _steepness) * cos(_f)));\n_s.normal[1u] = (_s.normal[1u] - (_steepness * sin(_f)));\n_s.crest = (_s.crest + (sin(_f) * _steepness));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn _s;\n}\nfn main_1() {\nvar _grid: vec2<f32>;\nvar _rimFraction: vec2<f32>;\nvar _rimDistance: f32;\nvar _waveFade: f32;\nvar _laid: vec2<f32>;\nvar _base: vec3<f32>;\nvar _sea: GerstnerSurface;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: vec2<f32>;\nvar _param3: f32;\nvar _pos: vec3<f32>;\n_grid = (aGrid_1 * unnamed.uGridSpan);\nvGrid = _grid;\n_rimFraction = (abs(_grid) / max(unnamed.uNearHalf, vec2<f32>(0.0001f, 0.0001f)));\n_rimDistance = max(_rimFraction[0u], _rimFraction[1u]);\n_waveFade = (1f - smoothstep(0.35f, 0.97f, _rimDistance));\n_laid = ((vec2<f32>(unnamed.uGridForward[1u], -(unnamed.uGridForward[0u])) * _grid[0u]) + (unnamed.uGridForward * _grid[1u]));\n_base = vec3<f32>((unnamed.uGridOrigin[0u] + _laid[0u]), unnamed.uWaterLevel, (unnamed.uGridOrigin[1u] + _laid[1u]));\nlet _e = _waveFade;\nlet _e1 = unnamed.uWaveGain;\n_param = _base.xz;\n_param1 = unnamed.uTime;\n_param2 = unnamed.uWindDir;\n_param3 = (_e * _e1);\nlet _e2 = gerstnerSurface((&_param), (&_param1), (&_param2), (&_param3));\n_sea = _e2;\n_pos = (_base + _sea.offset);\nvWorldPos = _pos;\nvNormal = normalize(_sea.normal);\nvCrest = _sea.crest;\nlet _e3 = _pos;\nvReflectionClip = (unnamed.uReflectionViewProj * vec4<f32>(_e3.x, _e3.y, _e3.z, 1f));\nlet _e4 = _pos;\nunnamed_1.gl_Position = (unnamed.uViewProj * vec4<f32>(_e4.x, _e4.y, _e4.z, 1f));\nreturn;\n}\n@vertex \nfn main(@location(0) aGrid: vec2<f32>) -> VertexOutput {\naGrid_1 = aGrid;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vGrid, vWorldPos, vNormal, vCrest, vReflectionClip, unnamed_1.gl_Position);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const WATER_BINDINGS = {
  "WATER_FRAG": {
    "uniforms": 1,
    "uniformSize": 2128,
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
      "uFogColor": {
        "offset": 1664,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 1680,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 1696,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 1712,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwaterFactor": {
        "offset": 1724,
        "size": 4,
        "type": "float"
      },
      "uFogLayer2": {
        "offset": 1728,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 1744,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 1760,
        "size": 16,
        "type": "vec4"
      },
      "uCameraPos": {
        "offset": 1776,
        "size": 12,
        "type": "vec3"
      },
      "uReflectionEnabled": {
        "offset": 1788,
        "size": 4,
        "type": "int"
      },
      "uReflectionTexelSize": {
        "offset": 1792,
        "size": 8,
        "type": "vec2"
      },
      "uReflectionFilterTaps": {
        "offset": 1800,
        "size": 4,
        "type": "int"
      },
      "uOutputTransform": {
        "offset": 1804,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 1808,
        "size": 4,
        "type": "float"
      },
      "uDryCount": {
        "offset": 1812,
        "size": 4,
        "type": "int"
      },
      "uDryPlace": {
        "offset": 1824,
        "size": 128,
        "type": "vec4",
        "length": 8,
        "stride": 16
      },
      "uDrySize": {
        "offset": 1952,
        "size": 128,
        "type": "vec4",
        "length": 8,
        "stride": 16
      },
      "uRippleArea": {
        "offset": 2080,
        "size": 16,
        "type": "vec4"
      },
      "uRippleClock": {
        "offset": 2096,
        "size": 4,
        "type": "float"
      },
      "uDetailWind": {
        "offset": 2112,
        "size": 16,
        "type": "vec4"
      }
    },
    "textures": {
      "uReflectionMap": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      },
      "uRipples": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      },
      "uDetail": {
        "texture": 36,
        "sampler": 37,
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
