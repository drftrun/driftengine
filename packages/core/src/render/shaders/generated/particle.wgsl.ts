/*
 * Generated from ../particle.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const PARTICLE_MOTE_FRAG_WGSL = "struct Uniforms {\nuCameraPos: vec3<f32>,\nuFogShare: f32,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuOutputTransform: i32,\nuOutputExposure: f32,\nuCover: vec4<f32>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vOwnCover_1: f32;\nvar<private> vUv_1: vec2<f32>;\nvar<private> vAlpha_1: f32;\nvar<private> vColor_1: vec3<f32>;\nvar<private> vAge_1: f32;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> outColor: vec4<f32>;\nvar<private> vSeed_1: f32;\nvar<private> vNormal_1: vec3<f32>;\nfn laid(_color: ptr<function, vec3<f32>>, _alpha: ptr<function, f32>, _cover: ptr<function, f32>) -> vec4<f32> {\nif (unnamed.uCover[2u] > 0.5f) {\nlet _e = ((*_color) * (*_alpha));\nreturn vec4<f32>(_e.x, _e.y, _e.z, ((*_alpha) * (*_cover)));\n}\nlet _e1 = (*_color);\nreturn vec4<f32>(_e1.x, _e1.y, _e1.z, (*_alpha));\n}\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn mediumGlow(_dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _about: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _span: f32;\nvar _perMetre: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _hidden: f32;\nvar _lobe: f32;\nvar _param5: f32;\nvar _phi: bool;\nif (max(max(unnamed.uFogGlow[0u], unnamed.uFogGlow[1u]), unnamed.uFogGlow[2u]) <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nif (unnamed.uFogGlowDir[3u] < 0f) {\n_about = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e = unnamed.uFogGlow;\nlet _e1 = _about;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e2 = waterFog((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e3 = inWater((&_param2));\nreturn (_e.xyz * ((_e1 * _e2) * _e3));\n}\nif (unnamed.uFogRange[2u] == 1f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nlet _e4 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e4;\nif _e4 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_span = ((*_dist) - min(unnamed.uFogRange[0u], (*_dist)));\nif (_span <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e5 = hazeDepth((&_param3), (&_param4));\n_perMetre = (_e5 / _span);\n_hidden = (1f - exp((-(_perMetre) * max((_span - unnamed.uFogGlowDir[3u]), 0f))));\n_lobe = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e6 = unnamed.uFogGlow;\nlet _e7 = _lobe;\nlet _e8 = _hidden;\n_param5 = (*_toPoint)[1u];\nlet _e9 = inWater((&_param5));\nreturn (_e6.xyz * ((_e7 * _e8) * (1f - _e9)));\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn mediumColorAt(_up: ptr<function, f32>) -> vec3<f32> {\nvar _water: vec3<f32>;\nvar _param: f32;\n_water = unnamed.uUnderwaterColor;\nif (unnamed.uUnderwaterRise[3u] >= 0f) {\n_water = (_water * exp((unnamed.uUnderwaterRise.xyz * (*_up))));\n}\nlet _e = unnamed.uFogColor;\nlet _e1 = _water;\n_param = (*_up);\nlet _e2 = inWater((&_param));\nreturn mix(_e, _e1, vec3(_e2));\n}\nfn waterTakes(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nif (unnamed.uUnderwaterRise[3u] < 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e = unnamed.uUnderwater;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), exp((-(_e.yzw) * _e1)), vec3(_e3));\n}\nfn throughMediumBy(_light: ptr<function, vec3<f32>>, _cover: ptr<function, f32>, _dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: vec3<f32>;\nlet _e = (*_light);\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = waterTakes((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e2 = mediumColorAt((&_param2));\nlet _e3 = (*_cover);\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = mediumFog((&_param3), (&_param4));\n_param5 = (*_dist);\n_param6 = (*_pointY);\n_param7 = (*_toPoint);\nlet _e5 = mediumGlow((&_param5), (&_param6), (&_param7));\nreturn (mix((_e * _e1), (_e2 * _e3), vec3(_e4)) + (_e5 * (*_cover)));\n}\nfn coverShare(_age: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uCover[2u] > 0.5f);\n_phi = _e;\nif _e {\n_phi = (vOwnCover_1 > 0.5f);\n}\nif _phi {\nreturn clamp((vOwnCover_1 - 1f), 0f, 1f);\n}\nreturn (unnamed.uCover[0u] + (unnamed.uCover[1u] * clamp((*_age), 0f, 1f)));\n}\nfn main_1() {\nvar _r: f32;\nvar _body: f32;\nvar _alpha: f32;\nvar _color: vec3<f32>;\nvar _cover: f32;\nvar _param: f32;\nvar _dist: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;\nvar _param8: f32;\nvar _param9: f32;\n_r = length(vUv_1);\n_body = (1f - smoothstep(0.4f, 1f, _r));\nif (_body <= 0f) {\ndiscard;\n}\n_alpha = ((_body * _body) * vAlpha_1);\nif (_alpha <= 0.002f) {\ndiscard;\n}\n_color = vColor_1;\n_param = vAge_1;\nlet _e = coverShare((&_param));\n_cover = _e;\nif (unnamed.uFogShare > 0f) {\n_dist = (distance(vWorldPos_1, unnamed.uCameraPos) * unnamed.uFogShare);\nlet _e1 = vWorldPos_1;\nlet _e2 = unnamed.uCameraPos;\n_param1 = _color;\n_param2 = _cover;\n_param3 = _dist;\n_param4 = vWorldPos_1[1u];\n_param5 = normalize((_e1 - _e2));\nlet _e3 = throughMediumBy((&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\n_color = _e3;\n}\n_param6 = _color;\nlet _e4 = applyOutputTransform((&_param6));\n_param7 = _e4;\n_param8 = _alpha;\n_param9 = _cover;\nlet _e5 = laid((&_param7), (&_param8), (&_param9));\noutColor = _e5;\nreturn;\n}\n@fragment \nfn main(@location(5) vOwnCover: f32, @location(0) vUv: vec2<f32>, @location(2) vAlpha: f32, @location(1) vColor: vec3<f32>, @location(3) vAge: f32, @location(6) vWorldPos: vec3<f32>, @location(4) vSeed: f32, @location(7) vNormal: vec3<f32>) -> @location(0) vec4<f32> {\nvOwnCover_1 = vOwnCover;\nvUv_1 = vUv;\nvAlpha_1 = vAlpha;\nvColor_1 = vColor;\nvAge_1 = vAge;\nvWorldPos_1 = vWorldPos;\nvSeed_1 = vSeed;\nvNormal_1 = vNormal;\nmain_1();\nreturn outColor;\n}\n";

export const PARTICLE_PUFF_FRAG_WGSL = "struct Uniforms {\nuCells: vec4<f32>,\nuDirectionalDir: vec3<f32>,\nuDirectionalColor: vec3<f32>,\nuCameraPos: vec3<f32>,\nuCoreGain: f32,\nuSides: array<vec4<f32>, 6>,\nuFade: vec4<f32>,\nuDepthToViewZ: vec4<f32>,\nuViewport: vec2<f32>,\nuLightCount: i32,\nuLightPos: array<vec3<f32>, 16>,\nuLightColor: array<vec3<f32>, 16>,\nuLightRadius: array<vec4<f32>, 16>,\nuLightWeight: array<vec4<f32>, 16>,\nuLightFalloff: i32,\nuLightDir: array<vec3<f32>, 16>,\nuLightCone: array<vec4<f32>, 16>,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuOutputTransform: i32,\nuOutputExposure: f32,\nuCover: vec4<f32>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(34) \nvar uDepth_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uDepth_s: sampler;\nvar<private> gl_FragCoord_1: vec4<f32>;\nvar<private> vOwnCover_1: f32;\nvar<private> vUv_1: vec2<f32>;\nvar<private> vFrame_1: f32;\n@group(0) @binding(32) \nvar uSprite_t: texture_2d_array<f32>;\n@group(0) @binding(33) \nvar uSprite_s: sampler;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> vAlpha_1: f32;\nvar<private> vViewDepth_1: f32;\nvar<private> vHalfWidth_1: f32;\nvar<private> vSun_1: f32;\nvar<private> vColor_1: vec3<f32>;\nvar<private> vAge_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vSeed_1: f32;\nvar<private> vNormal_1: vec3<f32>;\nfn laid(_color: ptr<function, vec3<f32>>, _alpha: ptr<function, f32>, _cover: ptr<function, f32>) -> vec4<f32> {\nif (unnamed.uCover[2u] > 0.5f) {\nlet _e = ((*_color) * (*_alpha));\nreturn vec4<f32>(_e.x, _e.y, _e.z, ((*_alpha) * (*_cover)));\n}\nlet _e1 = (*_color);\nreturn vec4<f32>(_e1.x, _e1.y, _e1.z, (*_alpha));\n}\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn mediumGlow(_dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _about: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _span: f32;\nvar _perMetre: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _hidden: f32;\nvar _lobe: f32;\nvar _param5: f32;\nvar _phi: bool;\nif (max(max(unnamed.uFogGlow[0u], unnamed.uFogGlow[1u]), unnamed.uFogGlow[2u]) <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nif (unnamed.uFogGlowDir[3u] < 0f) {\n_about = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e = unnamed.uFogGlow;\nlet _e1 = _about;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e2 = waterFog((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e3 = inWater((&_param2));\nreturn (_e.xyz * ((_e1 * _e2) * _e3));\n}\nif (unnamed.uFogRange[2u] == 1f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nlet _e4 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e4;\nif _e4 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_span = ((*_dist) - min(unnamed.uFogRange[0u], (*_dist)));\nif (_span <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e5 = hazeDepth((&_param3), (&_param4));\n_perMetre = (_e5 / _span);\n_hidden = (1f - exp((-(_perMetre) * max((_span - unnamed.uFogGlowDir[3u]), 0f))));\n_lobe = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e6 = unnamed.uFogGlow;\nlet _e7 = _lobe;\nlet _e8 = _hidden;\n_param5 = (*_toPoint)[1u];\nlet _e9 = inWater((&_param5));\nreturn (_e6.xyz * ((_e7 * _e8) * (1f - _e9)));\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn mediumColorAt(_up: ptr<function, f32>) -> vec3<f32> {\nvar _water: vec3<f32>;\nvar _param: f32;\n_water = unnamed.uUnderwaterColor;\nif (unnamed.uUnderwaterRise[3u] >= 0f) {\n_water = (_water * exp((unnamed.uUnderwaterRise.xyz * (*_up))));\n}\nlet _e = unnamed.uFogColor;\nlet _e1 = _water;\n_param = (*_up);\nlet _e2 = inWater((&_param));\nreturn mix(_e, _e1, vec3(_e2));\n}\nfn waterTakes(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nif (unnamed.uUnderwaterRise[3u] < 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e = unnamed.uUnderwater;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), exp((-(_e.yzw) * _e1)), vec3(_e3));\n}\nfn throughMediumBy(_light: ptr<function, vec3<f32>>, _cover: ptr<function, f32>, _dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: vec3<f32>;\nlet _e = (*_light);\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = waterTakes((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e2 = mediumColorAt((&_param2));\nlet _e3 = (*_cover);\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = mediumFog((&_param3), (&_param4));\n_param5 = (*_dist);\n_param6 = (*_pointY);\n_param7 = (*_toPoint);\nlet _e5 = mediumGlow((&_param5), (&_param6), (&_param7));\nreturn (mix((_e * _e1), (_e2 * _e3), vec3(_e4)) + (_e5 * (*_cover)));\n}\nfn coverShare(_age: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uCover[2u] > 0.5f);\n_phi = _e;\nif _e {\n_phi = (vOwnCover_1 > 0.5f);\n}\nif _phi {\nreturn clamp((vOwnCover_1 - 1f), 0f, 1f);\n}\nreturn (unnamed.uCover[0u] + (unnamed.uCover[1u] * clamp((*_age), 0f, 1f)));\n}\nfn lampReach(_i: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _squareSmooth: ptr<function, bool>, _lightDir: ptr<function, vec3<f32>>) -> f32 {\nvar _toLight: vec3<f32>;\nvar _lightDist: f32;\nvar _exponent: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window: f32;\n_toLight = ((unnamed.uLightPos[(*_i)]) - (*_at));\n_lightDist = length(_toLight);\n_exponent = (unnamed.uLightCone[(*_i)][2u]);\nif (_exponent > 0f) {\n_reach = (_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _exponent);\n} else {\nif ((unnamed.uLightFalloff & 1i) == 1i) {\n_window = clamp((1f - pow((_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window * _window) / max((_lightDist * _lightDist), 0.01f));\n} else {\n_falloff = clamp((1f - (_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f))), 0f, 1f);\nif (*_squareSmooth) {\n_falloff = (_falloff * _falloff);\n}\n}\n}\n(*_lightDir) = (_toLight / vec3(max(_lightDist, 0.0001f)));\n_falloff = (_falloff * smoothstep((unnamed.uLightCone[(*_i)][1u]), (unnamed.uLightCone[(*_i)][0u]), dot(-((*_lightDir)), (unnamed.uLightDir[(*_i)]))));\nreturn (_falloff * (unnamed.uLightWeight[(*_i)][0u]));\n}\nfn fromSix(_way: ptr<function, vec3<f32>>, _sides: ptr<function, vec4<f32>>, _ends: ptr<function, vec4<f32>>) -> f32 {\nvar _share: vec3<f32>;\nvar _local: f32;\nvar _local1: f32;\nvar _local2: f32;\n_share = ((*_way) * (*_way));\nlet _e = _share[0u];\nif ((*_way)[0u] >= 0f) {\n_local = (*_sides)[0u];\n} else {\n_local = (*_sides)[1u];\n}\nlet _e1 = _local;\nlet _e2 = _share[1u];\nif ((*_way)[1u] >= 0f) {\n_local1 = (*_sides)[2u];\n} else {\n_local1 = (*_sides)[3u];\n}\nlet _e3 = _local1;\nlet _e4 = _share[2u];\nif ((*_way)[2u] >= 0f) {\n_local2 = (*_ends)[0u];\n} else {\n_local2 = (*_ends)[1u];\n}\nreturn (((_e * _e1) + (_e2 * _e3)) + (_e4 * _local2));\n}\nfn viewZ(_depth: ptr<function, f32>) -> f32 {\nvar _ndc: f32;\n_ndc = (1f - ((*_depth) * 2f));\nreturn (((unnamed.uDepthToViewZ[0u] * _ndc) + unnamed.uDepthToViewZ[1u]) / ((unnamed.uDepthToViewZ[2u] * _ndc) + unnamed.uDepthToViewZ[3u]));\n}\nfn cardFade(_viewDepth: ptr<function, f32>, _over: ptr<function, f32>) -> f32 {\nvar _fade: f32;\nvar _depth: f32;\nvar _param: f32;\n_fade = 1f;\nif ((unnamed.uFade[2u] > 0.5f) && ((*_over) > 0f)) {\n_depth = textureSampleLevel(uDepth_t, uDepth_s, (gl_FragCoord_1.xy / unnamed.uViewport), 0f).x;\nif !((_depth <= 0f)) {\n_param = _depth;\nlet _e = viewZ((&_param));\n_fade = clamp(((abs(_e) - (*_viewDepth)) / (*_over)), 0f, 1f);\n}\n}\nif (unnamed.uFade[1u] > 0f) {\n_fade = (_fade * clamp(((*_viewDepth) / unnamed.uFade[1u]), 0f, 1f));\n}\nreturn _fade;\n}\nfn cellUv(_cell: ptr<function, i32>, _uv: ptr<function, vec2<f32>>) -> vec2<f32> {\nvar _columns: i32;\nvar _rows: i32;\nvar _wrapped: i32;\nvar _column: i32;\nvar _row: i32;\n_columns = max(i32((unnamed.uCells[0u] + 0.5f)), 1i);\n_rows = max(i32((unnamed.uCells[1u] + 0.5f)), 1i);\n_wrapped = ((*_cell) % (_columns * _rows));\n_column = (_wrapped % _columns);\n_row = (_wrapped / _columns);\nreturn ((vec2<f32>(f32(_column), f32(_row)) + (*_uv)) / vec2<f32>(f32(_columns), f32(_rows)));\n}\nfn main_1() {\nvar _uv: vec2<f32>;\nvar _frame: f32;\nvar _first: i32;\nvar _here: vec2<f32>;\nvar _param: i32;\nvar _param1: vec2<f32>;\nvar _after: vec2<f32>;\nvar _local: vec2<f32>;\nvar _param2: i32;\nvar _param3: vec2<f32>;\nvar _along: f32;\nvar _local1: f32;\nvar _image: vec4<f32>;\nvar _sides: vec4<f32>;\nvar _ends: vec4<f32>;\nvar _px: vec3<f32>;\nvar _py: vec3<f32>;\nvar _ux: vec2<f32>;\nvar _uy: vec2<f32>;\nvar _det: f32;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _toEye: vec3<f32>;\nvar _front: vec3<f32>;\nvar _card: mat3x3<f32>;\nvar _alpha: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _lit: vec3<f32>;\nvar _param6: vec3<f32>;\nvar _param7: vec4<f32>;\nvar _param8: vec4<f32>;\nvar _i: i32;\nvar _against: f32;\nvar _way: vec3<f32>;\nvar _param9: vec3<f32>;\nvar _param10: vec4<f32>;\nvar _param11: vec4<f32>;\nvar _i1: i32;\nvar _reach: f32;\nvar _toward: vec3<f32>;\nvar _param12: i32;\nvar _param13: vec3<f32>;\nvar _param14: bool;\nvar _param15: vec3<f32>;\nvar _param16: vec3<f32>;\nvar _param17: vec4<f32>;\nvar _param18: vec4<f32>;\nvar _color: vec3<f32>;\nvar _shaded: vec3<f32>;\nvar _dist: f32;\nvar _cover: f32;\nvar _param19: f32;\nvar _seen: vec3<f32>;\nvar _param20: vec3<f32>;\nvar _param21: f32;\nvar _param22: f32;\nvar _param23: f32;\nvar _param24: vec3<f32>;\nvar _param25: vec3<f32>;\nvar _param26: vec3<f32>;\nvar _param27: f32;\nvar _param28: f32;\n_uv = vec2<f32>(((vUv_1[0u] * 0.5f) + 0.5f), (0.5f - (vUv_1[1u] * 0.5f)));\n_frame = max(vFrame_1, 0f);\n_first = i32(floor(_frame));\n_param = _first;\n_param1 = _uv;\nlet _e = cellUv((&_param), (&_param1));\n_here = _e;\nif (unnamed.uCells[2u] > 0.5f) {\n_param2 = (_first + 1i);\n_param3 = _uv;\nlet _e1 = cellUv((&_param2), (&_param3));\n_local = _e1;\n} else {\n_local = _here;\n}\n_after = _local;\nif (unnamed.uCells[2u] > 0.5f) {\n_local1 = fract(_frame);\n} else {\n_local1 = 0f;\n}\n_along = _local1;\nlet _e2 = _here;\nlet _e3 = vec3<f32>(_e2.x, _e2.y, 0f);\nlet _e4 = _after;\nlet _e5 = vec3<f32>(_e4.x, _e4.y, 0f);\n_image = mix(textureSample(uSprite_t, uSprite_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z)), textureSample(uSprite_t, uSprite_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z)), vec4(_along));\nlet _e6 = _here;\nlet _e7 = vec3<f32>(_e6.x, _e6.y, 1f);\nlet _e8 = _after;\nlet _e9 = vec3<f32>(_e8.x, _e8.y, 1f);\n_sides = mix(textureSample(uSprite_t, uSprite_s, vec2<f32>(_e7.x, _e7.y), i32(_e7.z)), textureSample(uSprite_t, uSprite_s, vec2<f32>(_e9.x, _e9.y), i32(_e9.z)), vec4(_along));\nlet _e10 = _here;\nlet _e11 = vec3<f32>(_e10.x, _e10.y, 2f);\nlet _e12 = _after;\nlet _e13 = vec3<f32>(_e12.x, _e12.y, 2f);\n_ends = mix(textureSample(uSprite_t, uSprite_s, vec2<f32>(_e11.x, _e11.y), i32(_e11.z)), textureSample(uSprite_t, uSprite_s, vec2<f32>(_e13.x, _e13.y), i32(_e13.z)), vec4(_along));\n_px = dpdx(vWorldPos_1);\n_py = dpdy(vWorldPos_1);\n_ux = dpdx(vUv_1);\n_uy = dpdy(vUv_1);\n_det = ((_ux[0u] * _uy[1u]) - (_uy[0u] * _ux[1u]));\n_right = (((_px * _uy[1u]) - (_py * _ux[1u])) * sign(_det));\n_up = (((_py * _ux[0u]) - (_px * _uy[0u])) * sign(_det));\n_right = (_right / vec3(max(length(_right), 0.000000001f)));\n_up = (_up / vec3(max(length(_up), 0.000000001f)));\n_toEye = (unnamed.uCameraPos - vWorldPos_1);\n_front = cross(_right, _up);\n_front = (_front * select(1f, -1f, (dot(_front, _toEye) < 0f)));\nlet _e14 = _right;\nlet _e15 = _up;\nlet _e16 = _front;\n_card = mat3x3<f32>(vec3<f32>(_e14.x, _e14.y, _e14.z), vec3<f32>(_e15.x, _e15.y, _e15.z), vec3<f32>(_e16.x, _e16.y, _e16.z));\nlet _e17 = vAlpha_1;\nlet _e18 = _image[3u];\nlet _e19 = unnamed.uFade[0u];\nlet _e20 = vHalfWidth_1;\n_param4 = vViewDepth_1;\n_param5 = min(_e19, _e20);\nlet _e21 = cardFade((&_param4), (&_param5));\n_alpha = ((_e17 * _e18) * _e21);\nif (_alpha <= 0.001f) {\ndiscard;\n}\nlet _e22 = unnamed.uDirectionalColor;\n_param6 = (unnamed.uDirectionalDir * _card);\n_param7 = _sides;\n_param8 = _ends;\nlet _e23 = fromSix((&_param6), (&_param7), (&_param8));\n_lit = (_e22 * (_e23 * vSun_1));\n_i = 0i;\nloop {\nif (_i < 6i) {\n_against = select(-1f, 1f, ((_i % 2i) == 0i));\n_way = vec3<f32>(select(0f, _against, ((_i / 2i) == 0i)), select(0f, _against, ((_i / 2i) == 1i)), select(0f, _against, ((_i / 2i) == 2i)));\nlet _e24 = unnamed.uSides[_i];\n_param9 = (_way * _card);\n_param10 = _sides;\n_param11 = _ends;\nlet _e25 = fromSix((&_param9), (&_param10), (&_param11));\n_lit = (_lit + (_e24.xyz * (_e25 / 6f)));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_i1 = 0i;\nloop {\nif (_i1 < 16i) {\nif (_i1 >= unnamed.uLightCount) {\nbreak;\n}\n_param12 = _i1;\n_param13 = vWorldPos_1;\n_param14 = true;\nlet _e26 = lampReach((&_param12), (&_param13), (&_param14), (&_param15));\n_toward = _param15;\n_reach = _e26;\nif (_reach <= 0f) {\ncontinue;\n}\nlet _e27 = unnamed.uLightColor[_i1];\nlet _e28 = _reach;\n_param16 = (_toward * _card);\n_param17 = _sides;\n_param18 = _ends;\nlet _e29 = fromSix((&_param16), (&_param17), (&_param18));\n_lit = (_lit + (_e27 * (_e28 * _e29)));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i1 = (_i1 + 1i);\n}\n}\n_color = (pow(max(_image.xyz, vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f)) * vColor_1);\n_shaded = (_color * (_lit + vec3((_ends[2u] * unnamed.uCoreGain))));\n_dist = length(_toEye);\n_param19 = vAge_1;\nlet _e30 = coverShare((&_param19));\n_cover = _e30;\nlet _e31 = _toEye;\nlet _e32 = _dist;\n_param20 = _shaded;\n_param21 = _cover;\n_param22 = _dist;\n_param23 = vWorldPos_1[1u];\n_param24 = (-(_e31) / vec3(max(_e32, 0.0001f)));\nlet _e33 = throughMediumBy((&_param20), (&_param21), (&_param22), (&_param23), (&_param24));\n_seen = _e33;\n_param25 = _seen;\nlet _e34 = applyOutputTransform((&_param25));\n_param26 = _e34;\n_param27 = _alpha;\n_param28 = _cover;\nlet _e35 = laid((&_param26), (&_param27), (&_param28));\noutColor = _e35;\nreturn;\n}\n@fragment \nfn main(@builtin(position) gl_FragCoord: vec4<f32>, @location(5) vOwnCover: f32, @location(0) vUv: vec2<f32>, @location(8) vFrame: f32, @location(6) vWorldPos: vec3<f32>, @location(2) vAlpha: f32, @location(9) vViewDepth: f32, @location(10) vHalfWidth: f32, @location(11) vSun: f32, @location(1) vColor: vec3<f32>, @location(3) vAge: f32, @location(4) vSeed: f32, @location(7) vNormal: vec3<f32>) -> @location(0) vec4<f32> {\ngl_FragCoord_1 = gl_FragCoord;\nvOwnCover_1 = vOwnCover;\nvUv_1 = vUv;\nvFrame_1 = vFrame;\nvWorldPos_1 = vWorldPos;\nvAlpha_1 = vAlpha;\nvViewDepth_1 = vViewDepth;\nvHalfWidth_1 = vHalfWidth;\nvSun_1 = vSun;\nvColor_1 = vColor;\nvAge_1 = vAge;\nvSeed_1 = vSeed;\nvNormal_1 = vNormal;\nmain_1();\nreturn outColor;\n}\n";

export const PARTICLE_SMOKE_FRAG_WGSL = "struct Uniforms {\nuTime: f32,\nuDirectionalDir: vec3<f32>,\nuDirectionalColor: vec3<f32>,\nuSides: array<vec4<f32>, 6>,\nuCameraPos: vec3<f32>,\nuNoiseOctaves: i32,\nuErosion: f32,\nuFade: vec4<f32>,\nuDepthToViewZ: vec4<f32>,\nuViewport: vec2<f32>,\nuLightCount: i32,\nuLightPos: array<vec3<f32>, 16>,\nuLightColor: array<vec3<f32>, 16>,\nuLightRadius: array<vec4<f32>, 16>,\nuLightWeight: array<vec4<f32>, 16>,\nuLightFalloff: i32,\nuLightDir: array<vec3<f32>, 16>,\nuLightCone: array<vec4<f32>, 16>,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuOutputTransform: i32,\nuOutputExposure: f32,\nuCover: vec4<f32>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(32) \nvar uDepth_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uDepth_s: sampler;\nvar<private> gl_FragCoord_1: vec4<f32>;\nvar<private> vOwnCover_1: f32;\nvar<private> vUv_1: vec2<f32>;\nvar<private> vSeed_1: f32;\nvar<private> vAge_1: f32;\nvar<private> vViewDepth_1: f32;\nvar<private> vHalfWidth_1: f32;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> vSun_1: f32;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> outColor: vec4<f32>;\nvar<private> vAlpha_1: f32;\nvar<private> vFrame_1: f32;\nfn laid(_color: ptr<function, vec3<f32>>, _alpha: ptr<function, f32>, _cover: ptr<function, f32>) -> vec4<f32> {\nif (unnamed.uCover[2u] > 0.5f) {\nlet _e = ((*_color) * (*_alpha));\nreturn vec4<f32>(_e.x, _e.y, _e.z, ((*_alpha) * (*_cover)));\n}\nlet _e1 = (*_color);\nreturn vec4<f32>(_e1.x, _e1.y, _e1.z, (*_alpha));\n}\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn mediumGlow(_dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _about: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _span: f32;\nvar _perMetre: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _hidden: f32;\nvar _lobe: f32;\nvar _param5: f32;\nvar _phi: bool;\nif (max(max(unnamed.uFogGlow[0u], unnamed.uFogGlow[1u]), unnamed.uFogGlow[2u]) <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nif (unnamed.uFogGlowDir[3u] < 0f) {\n_about = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e = unnamed.uFogGlow;\nlet _e1 = _about;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e2 = waterFog((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e3 = inWater((&_param2));\nreturn (_e.xyz * ((_e1 * _e2) * _e3));\n}\nif (unnamed.uFogRange[2u] == 1f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nlet _e4 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e4;\nif _e4 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_span = ((*_dist) - min(unnamed.uFogRange[0u], (*_dist)));\nif (_span <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e5 = hazeDepth((&_param3), (&_param4));\n_perMetre = (_e5 / _span);\n_hidden = (1f - exp((-(_perMetre) * max((_span - unnamed.uFogGlowDir[3u]), 0f))));\n_lobe = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e6 = unnamed.uFogGlow;\nlet _e7 = _lobe;\nlet _e8 = _hidden;\n_param5 = (*_toPoint)[1u];\nlet _e9 = inWater((&_param5));\nreturn (_e6.xyz * ((_e7 * _e8) * (1f - _e9)));\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn mediumColorAt(_up: ptr<function, f32>) -> vec3<f32> {\nvar _water: vec3<f32>;\nvar _param: f32;\n_water = unnamed.uUnderwaterColor;\nif (unnamed.uUnderwaterRise[3u] >= 0f) {\n_water = (_water * exp((unnamed.uUnderwaterRise.xyz * (*_up))));\n}\nlet _e = unnamed.uFogColor;\nlet _e1 = _water;\n_param = (*_up);\nlet _e2 = inWater((&_param));\nreturn mix(_e, _e1, vec3(_e2));\n}\nfn waterTakes(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nif (unnamed.uUnderwaterRise[3u] < 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e = unnamed.uUnderwater;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), exp((-(_e.yzw) * _e1)), vec3(_e3));\n}\nfn throughMediumBy(_light: ptr<function, vec3<f32>>, _cover: ptr<function, f32>, _dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: vec3<f32>;\nlet _e = (*_light);\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = waterTakes((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e2 = mediumColorAt((&_param2));\nlet _e3 = (*_cover);\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = mediumFog((&_param3), (&_param4));\n_param5 = (*_dist);\n_param6 = (*_pointY);\n_param7 = (*_toPoint);\nlet _e5 = mediumGlow((&_param5), (&_param6), (&_param7));\nreturn (mix((_e * _e1), (_e2 * _e3), vec3(_e4)) + (_e5 * (*_cover)));\n}\nfn coverShare(_age: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uCover[2u] > 0.5f);\n_phi = _e;\nif _e {\n_phi = (vOwnCover_1 > 0.5f);\n}\nif _phi {\nreturn clamp((vOwnCover_1 - 1f), 0f, 1f);\n}\nreturn (unnamed.uCover[0u] + (unnamed.uCover[1u] * clamp((*_age), 0f, 1f)));\n}\nfn lampReach(_i: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _squareSmooth: ptr<function, bool>, _lightDir: ptr<function, vec3<f32>>) -> f32 {\nvar _toLight: vec3<f32>;\nvar _lightDist: f32;\nvar _exponent: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window: f32;\n_toLight = ((unnamed.uLightPos[(*_i)]) - (*_at));\n_lightDist = length(_toLight);\n_exponent = (unnamed.uLightCone[(*_i)][2u]);\nif (_exponent > 0f) {\n_reach = (_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _exponent);\n} else {\nif ((unnamed.uLightFalloff & 1i) == 1i) {\n_window = clamp((1f - pow((_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window * _window) / max((_lightDist * _lightDist), 0.01f));\n} else {\n_falloff = clamp((1f - (_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f))), 0f, 1f);\nif (*_squareSmooth) {\n_falloff = (_falloff * _falloff);\n}\n}\n}\n(*_lightDir) = (_toLight / vec3(max(_lightDist, 0.0001f)));\n_falloff = (_falloff * smoothstep((unnamed.uLightCone[(*_i)][1u]), (unnamed.uLightCone[(*_i)][0u]), dot(-((*_lightDir)), (unnamed.uLightDir[(*_i)]))));\nreturn (_falloff * (unnamed.uLightWeight[(*_i)][0u]));\n}\nfn ambientToward(_n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _share: vec3<f32>;\nvar _local: vec3<f32>;\nvar _local1: vec3<f32>;\nvar _local2: vec3<f32>;\n_share = ((*_n) * (*_n));\nlet _e = _share[0u];\nif ((*_n)[0u] >= 0f) {\n_local = unnamed.uSides[0i].xyz;\n} else {\n_local = unnamed.uSides[1i].xyz;\n}\nlet _e1 = _local;\nlet _e2 = _share[1u];\nif ((*_n)[1u] >= 0f) {\n_local1 = unnamed.uSides[2i].xyz;\n} else {\n_local1 = unnamed.uSides[3i].xyz;\n}\nlet _e3 = _local1;\nlet _e4 = _share[2u];\nif ((*_n)[2u] >= 0f) {\n_local2 = unnamed.uSides[4i].xyz;\n} else {\n_local2 = unnamed.uSides[5i].xyz;\n}\nreturn (((_e1 * _e) + (_e3 * _e2)) + (_local2 * _e4));\n}\nfn viewZ(_depth: ptr<function, f32>) -> f32 {\nvar _ndc: f32;\n_ndc = (1f - ((*_depth) * 2f));\nreturn (((unnamed.uDepthToViewZ[0u] * _ndc) + unnamed.uDepthToViewZ[1u]) / ((unnamed.uDepthToViewZ[2u] * _ndc) + unnamed.uDepthToViewZ[3u]));\n}\nfn cardFade(_viewDepth: ptr<function, f32>, _over: ptr<function, f32>) -> f32 {\nvar _fade: f32;\nvar _depth: f32;\nvar _param: f32;\n_fade = 1f;\nif ((unnamed.uFade[2u] > 0.5f) && ((*_over) > 0f)) {\n_depth = textureSampleLevel(uDepth_t, uDepth_s, (gl_FragCoord_1.xy / unnamed.uViewport), 0f).x;\nif !((_depth <= 0f)) {\n_param = _depth;\nlet _e = viewZ((&_param));\n_fade = clamp(((abs(_e) - (*_viewDepth)) / (*_over)), 0f, 1f);\n}\n}\nif (unnamed.uFade[1u] > 0f) {\n_fade = (_fade * clamp(((*_viewDepth) / unnamed.uFade[1u]), 0f, 1f));\n}\nreturn _fade;\n}\nfn hash21(_p: ptr<function, vec2<f32>>) -> f32 {\nreturn fract((sin(dot((*_p), vec2<f32>(127.1f, 311.7f))) * 43758.547f));\n}\nfn valueNoise(_p: ptr<function, vec2<f32>>) -> f32 {\nvar _i: vec2<f32>;\nvar _f: vec2<f32>;\nvar _u: vec2<f32>;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;\nvar _param3: vec2<f32>;\n_i = floor((*_p));\n_f = fract((*_p));\n_u = ((_f * _f) * (vec2(3f) - (_f * 2f)));\n_param = _i;\nlet _e = hash21((&_param));\n_param1 = (_i + vec2<f32>(1f, 0f));\nlet _e1 = hash21((&_param1));\nlet _e2 = _u[0u];\n_param2 = (_i + vec2<f32>(0f, 1f));\nlet _e3 = hash21((&_param2));\n_param3 = (_i + vec2<f32>(1f, 1f));\nlet _e4 = hash21((&_param3));\nreturn mix(mix(_e, _e1, _e2), mix(_e3, _e4, _u[0u]), _u[1u]);\n}\nfn billow(_p: ptr<function, vec2<f32>>, _t: ptr<function, f32>, _octaves: ptr<function, i32>) -> f32 {\nvar _v: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\n_param = (((*_p) * 2.4f) + vec2<f32>(0f, (-((*_t)) * 0.5f)));\nlet _e = valueNoise((&_param));\n_v = (_e * 0.62f);\nif ((*_octaves) == 1i) {\nreturn (_v / 0.62f);\n}\n_param1 = (((*_p) * 5.1f) + vec2<f32>(((*_t) * 0.15f), (-((*_t)) * 0.8f)));\nlet _e1 = valueNoise((&_param1));\n_v = (_v + (_e1 * 0.38f));\nreturn (_v / 1f);\n}\nfn main_1() {\nvar _r: f32;\nvar _body: f32;\nvar _t: f32;\nvar _n: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: i32;\nvar _erode: f32;\nvar _mask: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _n3_: vec3<f32>;\nvar _ndl: f32;\nvar _lit: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _i: i32;\nvar _reach: f32;\nvar _toward: vec3<f32>;\nvar _param6: i32;\nvar _param7: vec3<f32>;\nvar _param8: bool;\nvar _param9: vec3<f32>;\nvar _wrapped: f32;\nvar _shaded: vec3<f32>;\nvar _dist: f32;\nvar _cover: f32;\nvar _param10: f32;\nvar _seen: vec3<f32>;\nvar _param11: vec3<f32>;\nvar _param12: f32;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: vec3<f32>;\nvar _param16: vec3<f32>;\nvar _param17: vec3<f32>;\nvar _param18: f32;\nvar _param19: f32;\n_r = length(vUv_1);\n_body = (1f - smoothstep(0.35f, 1f, _r));\nif (_body <= 0f) {\ndiscard;\n}\n_t = ((unnamed.uTime * 0.55f) + (vSeed_1 * 7.31f));\n_param = ((vUv_1 * (0.9f + (vAge_1 * 1.4f))) + vec2<f32>((vSeed_1 * 3.7f), 0f));\n_param1 = _t;\n_param2 = unnamed.uNoiseOctaves;\nlet _e = billow((&_param), (&_param1), (&_param2));\n_n = _e;\n_erode = mix(1f, _n, (unnamed.uErosion * (0.35f + (vAge_1 * 0.65f))));\n_mask = clamp((_body * _erode), 0f, 1f);\n_mask = (_mask * smoothstep(0f, 0.25f, _mask));\nlet _e1 = unnamed.uFade[0u];\nlet _e2 = vHalfWidth_1;\n_param3 = vViewDepth_1;\n_param4 = min(_e1, _e2);\nlet _e3 = cardFade((&_param3), (&_param4));\n_mask = (_mask * _e3);\nif (_mask <= 0.002f) {\ndiscard;\n}\n_n3_ = normalize(vNormal_1);\n_ndl = ((dot(_n3_, unnamed.uDirectionalDir) * 0.5f) + 0.5f);\n_param5 = _n3_;\nlet _e4 = ambientToward((&_param5));\n_lit = (_e4 + (unnamed.uDirectionalColor * (_ndl * vSun_1)));\n_i = 0i;\nloop {\nif (_i < 16i) {\nif (_i >= unnamed.uLightCount) {\nbreak;\n}\n_param6 = _i;\n_param7 = vWorldPos_1;\n_param8 = true;\nlet _e5 = lampReach((&_param6), (&_param7), (&_param8), (&_param9));\n_toward = _param9;\n_reach = _e5;\nif (_reach <= 0f) {\ncontinue;\n}\n_wrapped = ((dot(_n3_, _toward) * 0.5f) + 0.5f);\n_lit = (_lit + ((unnamed.uLightColor[_i] * _reach) * _wrapped));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_shaded = (vColor_1 * _lit);\n_dist = distance(vWorldPos_1, unnamed.uCameraPos);\n_param10 = vAge_1;\nlet _e6 = coverShare((&_param10));\n_cover = _e6;\nlet _e7 = vWorldPos_1;\nlet _e8 = unnamed.uCameraPos;\n_param11 = _shaded;\n_param12 = _cover;\n_param13 = _dist;\n_param14 = vWorldPos_1[1u];\n_param15 = normalize((_e7 - _e8));\nlet _e9 = throughMediumBy((&_param11), (&_param12), (&_param13), (&_param14), (&_param15));\n_seen = _e9;\n_param16 = _seen;\nlet _e10 = applyOutputTransform((&_param16));\nlet _e11 = _mask;\nlet _e12 = vAlpha_1;\n_param17 = _e10;\n_param18 = (_e11 * _e12);\n_param19 = _cover;\nlet _e13 = laid((&_param17), (&_param18), (&_param19));\noutColor = _e13;\nreturn;\n}\n@fragment \nfn main(@builtin(position) gl_FragCoord: vec4<f32>, @location(5) vOwnCover: f32, @location(0) vUv: vec2<f32>, @location(4) vSeed: f32, @location(3) vAge: f32, @location(9) vViewDepth: f32, @location(10) vHalfWidth: f32, @location(7) vNormal: vec3<f32>, @location(11) vSun: f32, @location(6) vWorldPos: vec3<f32>, @location(1) vColor: vec3<f32>, @location(2) vAlpha: f32, @location(8) vFrame: f32) -> @location(0) vec4<f32> {\ngl_FragCoord_1 = gl_FragCoord;\nvOwnCover_1 = vOwnCover;\nvUv_1 = vUv;\nvSeed_1 = vSeed;\nvAge_1 = vAge;\nvViewDepth_1 = vViewDepth;\nvHalfWidth_1 = vHalfWidth;\nvNormal_1 = vNormal;\nvSun_1 = vSun;\nvWorldPos_1 = vWorldPos;\nvColor_1 = vColor;\nvAlpha_1 = vAlpha;\nvFrame_1 = vFrame;\nmain_1();\nreturn outColor;\n}\n";

export const PARTICLE_SPARK_FRAG_WGSL = "struct Uniforms {\nuTime: f32,\nuCameraPos: vec3<f32>,\nuCoreGain: f32,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuOutputTransform: i32,\nuOutputExposure: f32,\nuCover: vec4<f32>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vOwnCover_1: f32;\nvar<private> vUv_1: vec2<f32>;\nvar<private> vSeed_1: f32;\nvar<private> vAge_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vColor_1: vec3<f32>;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> outColor: vec4<f32>;\nvar<private> vNormal_1: vec3<f32>;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn gradedLight(_light: ptr<function, vec3<f32>>, _hidden: ptr<function, f32>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _past: vec3<f32>;\nvar _covers: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nif (unnamed.uOutputTransform == 0i) {\n_param = (*_light);\nlet _e = applyOutputTransform((&_param));\nreturn _e;\n}\n_past = (max(((*_light) - vec3((*_hidden))), vec3(0f)) * (1f - (*_hidden)));\n_covers = (((*_light) - _past) / vec3(max((*_hidden), 0.0001f)));\n_param1 = _covers;\nlet _e1 = applyOutputTransform((&_param1));\nlet _e2 = (*_hidden);\n_param2 = _past;\nlet _e3 = applyOutputTransform((&_param2));\nreturn ((_e1 * _e2) + _e3);\n}\nfn mediumGlow(_dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _about: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _span: f32;\nvar _perMetre: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _hidden: f32;\nvar _lobe: f32;\nvar _param5: f32;\nvar _phi: bool;\nif (max(max(unnamed.uFogGlow[0u], unnamed.uFogGlow[1u]), unnamed.uFogGlow[2u]) <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nif (unnamed.uFogGlowDir[3u] < 0f) {\n_about = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e = unnamed.uFogGlow;\nlet _e1 = _about;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e2 = waterFog((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e3 = inWater((&_param2));\nreturn (_e.xyz * ((_e1 * _e2) * _e3));\n}\nif (unnamed.uFogRange[2u] == 1f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nlet _e4 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e4;\nif _e4 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_span = ((*_dist) - min(unnamed.uFogRange[0u], (*_dist)));\nif (_span <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e5 = hazeDepth((&_param3), (&_param4));\n_perMetre = (_e5 / _span);\n_hidden = (1f - exp((-(_perMetre) * max((_span - unnamed.uFogGlowDir[3u]), 0f))));\n_lobe = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e6 = unnamed.uFogGlow;\nlet _e7 = _lobe;\nlet _e8 = _hidden;\n_param5 = (*_toPoint)[1u];\nlet _e9 = inWater((&_param5));\nreturn (_e6.xyz * ((_e7 * _e8) * (1f - _e9)));\n}\nfn mediumColorAt(_up: ptr<function, f32>) -> vec3<f32> {\nvar _water: vec3<f32>;\nvar _param: f32;\n_water = unnamed.uUnderwaterColor;\nif (unnamed.uUnderwaterRise[3u] >= 0f) {\n_water = (_water * exp((unnamed.uUnderwaterRise.xyz * (*_up))));\n}\nlet _e = unnamed.uFogColor;\nlet _e1 = _water;\n_param = (*_up);\nlet _e2 = inWater((&_param));\nreturn mix(_e, _e1, vec3(_e2));\n}\nfn waterTakes(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nif (unnamed.uUnderwaterRise[3u] < 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e = unnamed.uUnderwater;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), exp((-(_e.yzw) * _e1)), vec3(_e3));\n}\nfn throughMediumBy(_light: ptr<function, vec3<f32>>, _cover: ptr<function, f32>, _dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: vec3<f32>;\nlet _e = (*_light);\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = waterTakes((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e2 = mediumColorAt((&_param2));\nlet _e3 = (*_cover);\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = mediumFog((&_param3), (&_param4));\n_param5 = (*_dist);\n_param6 = (*_pointY);\n_param7 = (*_toPoint);\nlet _e5 = mediumGlow((&_param5), (&_param6), (&_param7));\nreturn (mix((_e * _e1), (_e2 * _e3), vec3(_e4)) + (_e5 * (*_cover)));\n}\nfn coverShare(_age: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uCover[2u] > 0.5f);\n_phi = _e;\nif _e {\n_phi = (vOwnCover_1 > 0.5f);\n}\nif _phi {\nreturn clamp((vOwnCover_1 - 1f), 0f, 1f);\n}\nreturn (unnamed.uCover[0u] + (unnamed.uCover[1u] * clamp((*_age), 0f, 1f)));\n}\nfn hash21(_p: ptr<function, vec2<f32>>) -> f32 {\nreturn fract((sin(dot((*_p), vec2<f32>(127.1f, 311.7f))) * 43758.547f));\n}\nfn valueNoise(_p: ptr<function, vec2<f32>>) -> f32 {\nvar _i: vec2<f32>;\nvar _f: vec2<f32>;\nvar _u: vec2<f32>;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;\nvar _param3: vec2<f32>;\n_i = floor((*_p));\n_f = fract((*_p));\n_u = ((_f * _f) * (vec2(3f) - (_f * 2f)));\n_param = _i;\nlet _e = hash21((&_param));\n_param1 = (_i + vec2<f32>(1f, 0f));\nlet _e1 = hash21((&_param1));\nlet _e2 = _u[0u];\n_param2 = (_i + vec2<f32>(0f, 1f));\nlet _e3 = hash21((&_param2));\n_param3 = (_i + vec2<f32>(1f, 1f));\nlet _e4 = hash21((&_param3));\nreturn mix(mix(_e, _e1, _e2), mix(_e3, _e4, _u[0u]), _u[1u]);\n}\nfn main_1() {\nvar _r: f32;\nvar _core: f32;\nvar _halo: f32;\nvar _flick: f32;\nvar _param: vec2<f32>;\nvar _cool: f32;\nvar _energy: f32;\nvar _hidden: f32;\nvar _param1: f32;\nvar _light: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;\nvar _param8: f32;\nvar _fog: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: vec3<f32>;\n_r = length(vUv_1);\nif (_r > 1f) {\ndiscard;\n}\n_core = pow((1f - clamp(_r, 0f, 1f)), 6f);\n_halo = pow((1f - clamp(_r, 0f, 1f)), 1.6f);\n_param = vec2<f32>(((unnamed.uTime * 9f) + (vSeed_1 * 13f)), vSeed_1);\nlet _e = valueNoise((&_param));\n_flick = (0.7f + (0.3f * _e));\n_cool = (1f - (vAge_1 * vAge_1));\n_energy = (((((_halo * 0.55f) + (_core * unnamed.uCoreGain)) * _flick) * _cool) * vAlpha_1);\nif (unnamed.uCover[2u] > 0.5f) {\nlet _e1 = _core;\nlet _e2 = unnamed.uCoreGain;\nlet _e3 = _cool;\nlet _e4 = vAlpha_1;\n_param1 = vAge_1;\nlet _e5 = coverShare((&_param1));\n_hidden = (((clamp((_e1 * _e2), 0f, 1f) * _e3) * _e4) * _e5);\nlet _e6 = vWorldPos_1;\nlet _e7 = unnamed.uCameraPos;\nlet _e8 = vWorldPos_1;\nlet _e9 = unnamed.uCameraPos;\n_param2 = (vColor_1 * _energy);\n_param3 = _hidden;\n_param4 = distance(_e6, _e7);\n_param5 = vWorldPos_1[1u];\n_param6 = normalize((_e8 - _e9));\nlet _e10 = throughMediumBy((&_param2), (&_param3), (&_param4), (&_param5), (&_param6));\n_light = _e10;\n_param7 = _light;\n_param8 = _hidden;\nlet _e11 = gradedLight((&_param7), (&_param8));\noutColor = vec4<f32>(_e11.x, _e11.y, _e11.z, _hidden);\nreturn;\n}\n_param9 = distance(vWorldPos_1, unnamed.uCameraPos);\n_param10 = vWorldPos_1[1u];\nlet _e12 = mediumFog((&_param9), (&_param10));\n_fog = _e12;\n_energy = (_energy * (1f - _fog));\n_param11 = (vColor_1 * _energy);\nlet _e13 = applyOutputTransform((&_param11));\noutColor = vec4<f32>(_e13.x, _e13.y, _e13.z, 1f);\nreturn;\n}\n@fragment \nfn main(@location(5) vOwnCover: f32, @location(0) vUv: vec2<f32>, @location(4) vSeed: f32, @location(3) vAge: f32, @location(2) vAlpha: f32, @location(1) vColor: vec3<f32>, @location(6) vWorldPos: vec3<f32>, @location(7) vNormal: vec3<f32>) -> @location(0) vec4<f32> {\nvOwnCover_1 = vOwnCover;\nvUv_1 = vUv;\nvSeed_1 = vSeed;\nvAge_1 = vAge;\nvAlpha_1 = vAlpha;\nvColor_1 = vColor;\nvWorldPos_1 = vWorldPos;\nvNormal_1 = vNormal;\nmain_1();\nreturn outColor;\n}\n";

export const PARTICLE_SPRITE_FRAG_WGSL = "struct Uniforms {\nuCells: vec4<f32>,\nuFade: vec4<f32>,\nuDepthToViewZ: vec4<f32>,\nuViewport: vec2<f32>,\nuCameraPos: vec3<f32>,\nuFogShare: f32,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuOutputTransform: i32,\nuOutputExposure: f32,\nuCover: vec4<f32>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(34) \nvar uDepth_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uDepth_s: sampler;\nvar<private> gl_FragCoord_1: vec4<f32>;\nvar<private> vOwnCover_1: f32;\nvar<private> vUv_1: vec2<f32>;\nvar<private> vFrame_1: f32;\n@group(0) @binding(32) \nvar uSprite_t: texture_2d_array<f32>;\n@group(0) @binding(33) \nvar uSprite_s: sampler;\nvar<private> vViewDepth_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vColor_1: vec3<f32>;\nvar<private> vAge_1: f32;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> outColor: vec4<f32>;\nvar<private> vSeed_1: f32;\nvar<private> vNormal_1: vec3<f32>;\nfn laid(_color: ptr<function, vec3<f32>>, _alpha: ptr<function, f32>, _cover: ptr<function, f32>) -> vec4<f32> {\nif (unnamed.uCover[2u] > 0.5f) {\nlet _e = ((*_color) * (*_alpha));\nreturn vec4<f32>(_e.x, _e.y, _e.z, ((*_alpha) * (*_cover)));\n}\nlet _e1 = (*_color);\nreturn vec4<f32>(_e1.x, _e1.y, _e1.z, (*_alpha));\n}\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn gradedLight(_light: ptr<function, vec3<f32>>, _hidden: ptr<function, f32>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _past: vec3<f32>;\nvar _covers: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nif (unnamed.uOutputTransform == 0i) {\n_param = (*_light);\nlet _e = applyOutputTransform((&_param));\nreturn _e;\n}\n_past = (max(((*_light) - vec3((*_hidden))), vec3(0f)) * (1f - (*_hidden)));\n_covers = (((*_light) - _past) / vec3(max((*_hidden), 0.0001f)));\n_param1 = _covers;\nlet _e1 = applyOutputTransform((&_param1));\nlet _e2 = (*_hidden);\n_param2 = _past;\nlet _e3 = applyOutputTransform((&_param2));\nreturn ((_e1 * _e2) + _e3);\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn mediumGlow(_dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _about: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _span: f32;\nvar _perMetre: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _hidden: f32;\nvar _lobe: f32;\nvar _param5: f32;\nvar _phi: bool;\nif (max(max(unnamed.uFogGlow[0u], unnamed.uFogGlow[1u]), unnamed.uFogGlow[2u]) <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nif (unnamed.uFogGlowDir[3u] < 0f) {\n_about = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e = unnamed.uFogGlow;\nlet _e1 = _about;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e2 = waterFog((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e3 = inWater((&_param2));\nreturn (_e.xyz * ((_e1 * _e2) * _e3));\n}\nif (unnamed.uFogRange[2u] == 1f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nlet _e4 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e4;\nif _e4 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_span = ((*_dist) - min(unnamed.uFogRange[0u], (*_dist)));\nif (_span <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e5 = hazeDepth((&_param3), (&_param4));\n_perMetre = (_e5 / _span);\n_hidden = (1f - exp((-(_perMetre) * max((_span - unnamed.uFogGlowDir[3u]), 0f))));\n_lobe = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e6 = unnamed.uFogGlow;\nlet _e7 = _lobe;\nlet _e8 = _hidden;\n_param5 = (*_toPoint)[1u];\nlet _e9 = inWater((&_param5));\nreturn (_e6.xyz * ((_e7 * _e8) * (1f - _e9)));\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn mediumColorAt(_up: ptr<function, f32>) -> vec3<f32> {\nvar _water: vec3<f32>;\nvar _param: f32;\n_water = unnamed.uUnderwaterColor;\nif (unnamed.uUnderwaterRise[3u] >= 0f) {\n_water = (_water * exp((unnamed.uUnderwaterRise.xyz * (*_up))));\n}\nlet _e = unnamed.uFogColor;\nlet _e1 = _water;\n_param = (*_up);\nlet _e2 = inWater((&_param));\nreturn mix(_e, _e1, vec3(_e2));\n}\nfn waterTakes(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nif (unnamed.uUnderwaterRise[3u] < 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e = unnamed.uUnderwater;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), exp((-(_e.yzw) * _e1)), vec3(_e3));\n}\nfn throughMediumBy(_light: ptr<function, vec3<f32>>, _cover: ptr<function, f32>, _dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: vec3<f32>;\nlet _e = (*_light);\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = waterTakes((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e2 = mediumColorAt((&_param2));\nlet _e3 = (*_cover);\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = mediumFog((&_param3), (&_param4));\n_param5 = (*_dist);\n_param6 = (*_pointY);\n_param7 = (*_toPoint);\nlet _e5 = mediumGlow((&_param5), (&_param6), (&_param7));\nreturn (mix((_e * _e1), (_e2 * _e3), vec3(_e4)) + (_e5 * (*_cover)));\n}\nfn coverShare(_age: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uCover[2u] > 0.5f);\n_phi = _e;\nif _e {\n_phi = (vOwnCover_1 > 0.5f);\n}\nif _phi {\nreturn clamp((vOwnCover_1 - 1f), 0f, 1f);\n}\nreturn (unnamed.uCover[0u] + (unnamed.uCover[1u] * clamp((*_age), 0f, 1f)));\n}\nfn viewZ(_depth: ptr<function, f32>) -> f32 {\nvar _ndc: f32;\n_ndc = (1f - ((*_depth) * 2f));\nreturn (((unnamed.uDepthToViewZ[0u] * _ndc) + unnamed.uDepthToViewZ[1u]) / ((unnamed.uDepthToViewZ[2u] * _ndc) + unnamed.uDepthToViewZ[3u]));\n}\nfn cardFade(_viewDepth: ptr<function, f32>, _over: ptr<function, f32>) -> f32 {\nvar _fade: f32;\nvar _depth: f32;\nvar _param: f32;\n_fade = 1f;\nif ((unnamed.uFade[2u] > 0.5f) && ((*_over) > 0f)) {\n_depth = textureSampleLevel(uDepth_t, uDepth_s, (gl_FragCoord_1.xy / unnamed.uViewport), 0f).x;\nif !((_depth <= 0f)) {\n_param = _depth;\nlet _e = viewZ((&_param));\n_fade = clamp(((abs(_e) - (*_viewDepth)) / (*_over)), 0f, 1f);\n}\n}\nif (unnamed.uFade[1u] > 0f) {\n_fade = (_fade * clamp(((*_viewDepth) / unnamed.uFade[1u]), 0f, 1f));\n}\nreturn _fade;\n}\nfn cellUv(_cell: ptr<function, i32>, _uv: ptr<function, vec2<f32>>) -> vec2<f32> {\nvar _columns: i32;\nvar _rows: i32;\nvar _wrapped: i32;\nvar _column: i32;\nvar _row: i32;\n_columns = max(i32((unnamed.uCells[0u] + 0.5f)), 1i);\n_rows = max(i32((unnamed.uCells[1u] + 0.5f)), 1i);\n_wrapped = ((*_cell) % (_columns * _rows));\n_column = (_wrapped % _columns);\n_row = (_wrapped / _columns);\nreturn ((vec2<f32>(f32(_column), f32(_row)) + (*_uv)) / vec2<f32>(f32(_columns), f32(_rows)));\n}\nfn main_1() {\nvar _uv: vec2<f32>;\nvar _frame: f32;\nvar _first: i32;\nvar _image: vec4<f32>;\nvar _param: i32;\nvar _param1: vec2<f32>;\nvar _next: vec4<f32>;\nvar _param2: i32;\nvar _param3: vec2<f32>;\nvar _fade: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _alpha: f32;\nvar _color: vec3<f32>;\nvar _cover: f32;\nvar _param6: f32;\nvar _shown: f32;\nvar _most: f32;\nvar _hidden: f32;\nvar _dist: f32;\nvar _param7: vec3<f32>;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: vec3<f32>;\nvar _param12: vec3<f32>;\nvar _param13: f32;\nvar _dist1: f32;\nvar _param14: vec3<f32>;\nvar _param15: f32;\nvar _param16: f32;\nvar _param17: f32;\nvar _param18: vec3<f32>;\nvar _param19: vec3<f32>;\nvar _param20: vec3<f32>;\nvar _param21: f32;\nvar _param22: f32;\n_uv = vec2<f32>(((vUv_1[0u] * 0.5f) + 0.5f), (0.5f - (vUv_1[1u] * 0.5f)));\n_frame = max(vFrame_1, 0f);\n_first = i32(floor(_frame));\n_param = _first;\n_param1 = _uv;\nlet _e = cellUv((&_param), (&_param1));\nlet _e1 = vec3<f32>(_e.x, _e.y, 0f);\n_image = textureSample(uSprite_t, uSprite_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z));\nif (unnamed.uCells[2u] > 0.5f) {\n_param2 = (_first + 1i);\n_param3 = _uv;\nlet _e2 = cellUv((&_param2), (&_param3));\nlet _e3 = vec3<f32>(_e2.x, _e2.y, 0f);\n_next = textureSample(uSprite_t, uSprite_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z));\n_image = mix(_image, _next, vec4(fract(_frame)));\n}\n_param4 = vViewDepth_1;\n_param5 = unnamed.uFade[0u];\nlet _e4 = cardFade((&_param4), (&_param5));\n_fade = _e4;\n_alpha = ((vAlpha_1 * _image[3u]) * _fade);\n_color = (vColor_1 * _image.xyz);\n_param6 = vAge_1;\nlet _e5 = coverShare((&_param6));\n_cover = _e5;\nif (unnamed.uCover[3u] > 0.5f) {\n_shown = (vAlpha_1 * _fade);\n_most = max(_image[3u], max(_color[0u], max(_color[1u], _color[2u])));\nif ((_shown * _most) <= 0.001f) {\ndiscard;\n}\n_hidden = (_image[3u] * _cover);\nif (unnamed.uFogShare > 0f) {\n_dist = (distance(vWorldPos_1, unnamed.uCameraPos) * unnamed.uFogShare);\nlet _e6 = vWorldPos_1;\nlet _e7 = unnamed.uCameraPos;\n_param7 = _color;\n_param8 = _hidden;\n_param9 = _dist;\n_param10 = vWorldPos_1[1u];\n_param11 = normalize((_e6 - _e7));\nlet _e8 = throughMediumBy((&_param7), (&_param8), (&_param9), (&_param10), (&_param11));\n_color = _e8;\n}\n_param12 = _color;\n_param13 = _hidden;\nlet _e9 = gradedLight((&_param12), (&_param13));\nlet _e10 = (_e9 * _shown);\noutColor = vec4<f32>(_e10.x, _e10.y, _e10.z, (_hidden * _shown));\nreturn;\n}\nif (_alpha <= 0.001f) {\ndiscard;\n}\nif (unnamed.uFogShare > 0f) {\n_dist1 = (distance(vWorldPos_1, unnamed.uCameraPos) * unnamed.uFogShare);\nlet _e11 = vWorldPos_1;\nlet _e12 = unnamed.uCameraPos;\n_param14 = _color;\n_param15 = _cover;\n_param16 = _dist1;\n_param17 = vWorldPos_1[1u];\n_param18 = normalize((_e11 - _e12));\nlet _e13 = throughMediumBy((&_param14), (&_param15), (&_param16), (&_param17), (&_param18));\n_color = _e13;\n}\n_param19 = _color;\nlet _e14 = applyOutputTransform((&_param19));\n_param20 = _e14;\n_param21 = _alpha;\n_param22 = _cover;\nlet _e15 = laid((&_param20), (&_param21), (&_param22));\noutColor = _e15;\nreturn;\n}\n@fragment \nfn main(@builtin(position) gl_FragCoord: vec4<f32>, @location(5) vOwnCover: f32, @location(0) vUv: vec2<f32>, @location(8) vFrame: f32, @location(9) vViewDepth: f32, @location(2) vAlpha: f32, @location(1) vColor: vec3<f32>, @location(3) vAge: f32, @location(6) vWorldPos: vec3<f32>, @location(4) vSeed: f32, @location(7) vNormal: vec3<f32>) -> @location(0) vec4<f32> {\ngl_FragCoord_1 = gl_FragCoord;\nvOwnCover_1 = vOwnCover;\nvUv_1 = vUv;\nvFrame_1 = vFrame;\nvViewDepth_1 = vViewDepth;\nvAlpha_1 = vAlpha;\nvColor_1 = vColor;\nvAge_1 = vAge;\nvWorldPos_1 = vWorldPos;\nvSeed_1 = vSeed;\nvNormal_1 = vNormal;\nmain_1();\nreturn outColor;\n}\n";

export const PARTICLE_VERT_WGSL = "struct Uniforms {\nuViewProj: mat4x4<f32>,\nuCameraPos: vec3<f32>,\nuStretchSec: f32,\nuCameraFacing: f32,\nuCameraOffset: f32,\nuSunShadeMatrix: mat4x4<f32>,\nuSunShadeMoving: mat4x4<f32>,\nuSunShade: vec4<f32>,\nuSunShadeReach: vec2<f32>,\nuSunShadeLayers: i32,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec2<f32>,\n@location(8) member_1: f32,\n@location(10) member_2: f32,\n@location(1) member_3: vec3<f32>,\n@location(2) member_4: f32,\n@location(3) member_5: f32,\n@location(5) member_6: f32,\n@location(4) member_7: f32,\n@location(6) member_8: vec3<f32>,\n@location(11) member_9: f32,\n@location(7) member_10: vec3<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n@location(9) member_11: f32,\n}\n@group(0) @binding(16) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(17) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> aSpin_1: f32;\nvar<private> aCorner_1: vec2<f32>;\nvar<private> aPos_1: vec3<f32>;\nvar<private> aVelocity_1: vec3<f32>;\nvar<private> aBlade_1: f32;\nvar<private> aSize_1: f32;\nvar<private> aSprite_1: vec3<f32>;\nvar<private> vUv: vec2<f32>;\nvar<private> vFrame: f32;\nvar<private> vHalfWidth: f32;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vAlpha: f32;\nvar<private> aAlpha_1: f32;\nvar<private> vAge: f32;\nvar<private> aAge_1: f32;\nvar<private> vOwnCover: f32;\nvar<private> vSeed: f32;\nvar<private> aSeed_1: f32;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vSun: f32;\nvar<private> vNormal: vec3<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nvar<private> vViewDepth: f32;\nfn sunShadeTap(_texel: ptr<function, vec2<f32>>, _layer: ptr<function, f32>, _depth: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _stored: f32;\nvar _behind: f32;\nlet _e = (((*_texel) + vec2(0.5f)) / vec2(unnamed.uSunShade[1u]));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_stored = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\n_behind = (((*_depth) - _stored) * (*_span));\nif (_behind <= 0.14f) {\nreturn 1f;\n}\nreturn smoothstep(unnamed.uSunShadeReach[0u], unnamed.uSunShadeReach[1u], _behind);\n}\nfn sunShadeLayer(_p: ptr<function, vec3<f32>>, _layer: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _cell: vec2<f32>;\nvar _low: vec2<f32>;\nvar _part: vec2<f32>;\nvar _near: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _far: f32;\nvar _param8: vec2<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;\nvar _param12: vec2<f32>;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\n_cell = (((*_p).xy * unnamed.uSunShade[1u]) - vec2(0.5f));\n_low = floor(_cell);\n_part = (_cell - _low);\n_param = _low;\n_param1 = (*_layer);\n_param2 = (*_p)[2u];\n_param3 = (*_span);\nlet _e = sunShadeTap((&_param), (&_param1), (&_param2), (&_param3));\n_param4 = (_low + vec2<f32>(1f, 0f));\n_param5 = (*_layer);\n_param6 = (*_p)[2u];\n_param7 = (*_span);\nlet _e1 = sunShadeTap((&_param4), (&_param5), (&_param6), (&_param7));\n_near = mix(_e, _e1, _part[0u]);\n_param8 = (_low + vec2<f32>(0f, 1f));\n_param9 = (*_layer);\n_param10 = (*_p)[2u];\n_param11 = (*_span);\nlet _e2 = sunShadeTap((&_param8), (&_param9), (&_param10), (&_param11));\n_param12 = (_low + vec2<f32>(1f, 1f));\n_param13 = (*_layer);\n_param14 = (*_p)[2u];\n_param15 = (*_span);\nlet _e3 = sunShadeTap((&_param12), (&_param13), (&_param14), (&_param15));\n_far = mix(_e2, _e3, _part[0u]);\nreturn mix(_near, _far, _part[1u]);\n}\nfn sunShadeInside(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _fromCentre: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_p)[2u] > 1f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_p)[0u] < 0f);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = ((*_p)[0u] > 1f);\n}\nlet _e2 = _phi1;\n_phi2 = _e2;\nif !(_e2) {\n_phi2 = ((*_p)[1u] < 0f);\n}\nlet _e3 = _phi2;\n_phi3 = _e3;\nif !(_e3) {\n_phi3 = ((*_p)[1u] > 1f);\n}\nif _phi3 {\nreturn 0f;\n}\n_fromCentre = (abs(((*_p).xy - vec2(0.5f))) * 2f);\nreturn ((1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u]))) * (1f - smoothstep(0.9f, 1f, (*_p)[2u])));\n}\nfn sunShade(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _still: vec4<f32>;\nvar _p: vec3<f32>;\nvar _inside: f32;\nvar _param: vec3<f32>;\nvar _lit: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _moving: vec4<f32>;\nvar _m: vec3<f32>;\nvar _round_: f32;\nvar _param7: vec3<f32>;\nvar _near: f32;\nvar _own: f32;\nvar _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _local: f32;\nif (unnamed.uSunShade[0u] <= 0f) {\nreturn 1f;\n}\nlet _e = (*_at);\n_still = (unnamed.uSunShadeMatrix * vec4<f32>(_e.x, _e.y, _e.z, 1f));\n_p = (((_still.xyz / vec3(_still[3u])) * 0.5f) + vec3(0.5f));\n_param = _p;\nlet _e1 = sunShadeInside((&_param));\n_inside = _e1;\nif (_inside <= 0f) {\nreturn 1f;\n}\n_param1 = _p;\n_param2 = 0f;\n_param3 = unnamed.uSunShade[2u];\nlet _e2 = sunShadeLayer((&_param1), (&_param2), (&_param3));\n_lit = _e2;\nif ((unnamed.uSunShadeLayers & 1i) != 0i) {\n_param4 = _p;\n_param5 = 2f;\n_param6 = unnamed.uSunShade[2u];\nlet _e3 = sunShadeLayer((&_param4), (&_param5), (&_param6));\n_lit = (_lit * _e3);\n}\nif ((unnamed.uSunShadeLayers & 2i) != 0i) {\nlet _e4 = (*_at);\n_moving = (unnamed.uSunShadeMoving * vec4<f32>(_e4.x, _e4.y, _e4.z, 1f));\n_m = (((_moving.xyz / vec3(_moving[3u])) * 0.5f) + vec3(0.5f));\n_param7 = _m;\nlet _e5 = sunShadeInside((&_param7));\n_round_ = _e5;\nif (_round_ > 0f) {\n_near = select(0f, _round_, ((unnamed.uSunShadeLayers & 4i) != 0i));\n_param8 = _m;\n_param9 = 1f;\n_param10 = unnamed.uSunShade[3u];\nlet _e6 = sunShadeLayer((&_param8), (&_param9), (&_param10));\n_own = _e6;\nif (_near > 0f) {\n_local = mix(_lit, _own, _near);\n} else {\n_local = (_lit * mix(1f, _own, _round_));\n}\n_lit = _local;\n}\n}\nreturn mix(1f, _lit, (unnamed.uSunShade[0u] * _inside));\n}\nfn main_1() {\nvar _s: f32;\nvar _c: f32;\nvar _rolled: vec2<f32>;\nvar _viewer: vec3<f32>;\nvar _alongView: vec3<f32>;\nvar _up: vec3<f32>;\nvar _across: vec3<f32>;\nvar _bladeGain: f32;\nvar _toCamera: vec3<f32>;\nvar _reference: vec3<f32>;\nvar _offset: vec3<f32>;\nvar _extent: vec2<f32>;\nvar _turned: vec2<f32>;\nvar _travel: vec3<f32>;\nvar _along: f32;\nvar _world: vec3<f32>;\nvar _param: vec3<f32>;\nvar _face: vec3<f32>;\nvar _toEye: vec3<f32>;\nvar _local: vec3<f32>;\nvar _phi: bool;\n_s = sin(aSpin_1);\n_c = cos(aSpin_1);\n_rolled = vec2<f32>(((aCorner_1[0u] * _c) - (aCorner_1[1u] * _s)), ((aCorner_1[0u] * _s) + (aCorner_1[1u] * _c)));\n_viewer = normalize((unnamed.uCameraPos - aPos_1));\n_alongView = (aVelocity_1 - (_viewer * dot(aVelocity_1, _viewer)));\nlet _e = (unnamed.uCameraFacing > 1.5f);\n_phi = _e;\nif _e {\n_phi = (dot(_alongView, _alongView) > 0.0000000001f);\n}\nif _phi {\n_up = normalize(_alongView);\n_across = cross(_up, _viewer);\n_bladeGain = select(0f, 1f, (aBlade_1 < 0.5f));\n} else {\nif (unnamed.uCameraFacing > 0.5f) {\n_toCamera = normalize((unnamed.uCameraPos - aPos_1));\n_reference = select(vec3<f32>(0f, 1f, 0f), vec3<f32>(0f, 0f, 1f), vec3((abs(_toCamera[1u]) > 0.999f)));\n_across = normalize(cross(_reference, _toCamera));\n_up = cross(_toCamera, _across);\n_bladeGain = select(0f, 1f, (aBlade_1 < 0.5f));\n} else {\n_across = select(vec3<f32>(0f, 0f, 1f), vec3<f32>(1f, 0f, 0f), vec3((aBlade_1 < 0.5f)));\n_up = vec3<f32>(0f, 1f, 0f);\n_bladeGain = 1f;\n}\n}\n_offset = (((_across * _rolled[0u]) + (_up * _rolled[1u])) * aSize_1);\nif (aSprite_1[1u] > 0f) {\n_extent = vec2<f32>((aCorner_1[0u] * aSize_1), (aCorner_1[1u] * aSprite_1[1u]));\n_turned = vec2<f32>(((_extent[0u] * _c) - (_extent[1u] * _s)), ((_extent[0u] * _s) + (_extent[1u] * _c)));\n_offset = ((_across * _turned[0u]) + (_up * _turned[1u]));\n}\nif (unnamed.uStretchSec > 0f) {\n_travel = (aVelocity_1 * unnamed.uStretchSec);\n_along = dot(normalize((_offset + vec3<f32>(0.000001f, 0.000001f, 0.000001f))), normalize((_travel + vec3<f32>(0.000001f, 0.000001f, 0.000001f))));\n_offset = (_offset + ((_travel * _along) * 0.5f));\n}\n_world = (aPos_1 + (_offset * _bladeGain));\n_world = (_world + ((_viewer * unnamed.uCameraOffset) * _bladeGain));\nvUv = aCorner_1;\nvFrame = aSprite_1[0u];\nvHalfWidth = aSize_1;\nvColor = aColor_1;\nvAlpha = aAlpha_1;\nvAge = aAge_1;\nvOwnCover = aSprite_1[2u];\nvSeed = aSeed_1;\nvWorldPos = _world;\n_param = _world;\nlet _e1 = sunShade((&_param));\nvSun = _e1;\n_face = cross(_across, _up);\n_toEye = normalize((unnamed.uCameraPos - _world));\nif (dot(_face, _toEye) < 0f) {\n_local = -(_face);\n} else {\n_local = _face;\n}\nvNormal = _local;\nlet _e2 = _world;\nunnamed_1.gl_Position = (unnamed.uViewProj * vec4<f32>(_e2.x, _e2.y, _e2.z, 1f));\nvViewDepth = unnamed_1.gl_Position[3u];\nreturn;\n}\n@vertex \nfn main(@location(4) aSpin: f32, @location(0) aCorner: vec2<f32>, @location(2) aPos: vec3<f32>, @location(9) aVelocity: vec3<f32>, @location(1) aBlade: f32, @location(3) aSize: f32, @location(10) aSprite: vec3<f32>, @location(5) aColor: vec3<f32>, @location(6) aAlpha: f32, @location(7) aAge: f32, @location(8) aSeed: f32) -> VertexOutput {\naSpin_1 = aSpin;\naCorner_1 = aCorner;\naPos_1 = aPos;\naVelocity_1 = aVelocity;\naBlade_1 = aBlade;\naSize_1 = aSize;\naSprite_1 = aSprite;\naColor_1 = aColor;\naAlpha_1 = aAlpha;\naAge_1 = aAge;\naSeed_1 = aSeed;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vUv, vFrame, vHalfWidth, vColor, vAlpha, vAge, vOwnCover, vSeed, vWorldPos, vSun, vNormal, unnamed_1.gl_Position, vViewDepth);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const PARTICLE_BINDINGS = {
  "PARTICLE_MOTE_FRAG": {
    "uniforms": 1,
    "uniformSize": 192,
    "fields": {
      "uCameraPos": {
        "offset": 0,
        "size": 12,
        "type": "vec3"
      },
      "uFogShare": {
        "offset": 12,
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
      "uOutputTransform": {
        "offset": 160,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 164,
        "size": 4,
        "type": "float"
      },
      "uCover": {
        "offset": 176,
        "size": 16,
        "type": "vec4"
      }
    },
    "textures": {}
  },
  "PARTICLE_PUFF_FRAG": {
    "uniforms": 1,
    "uniformSize": 1936,
    "fields": {
      "uCells": {
        "offset": 0,
        "size": 16,
        "type": "vec4"
      },
      "uDirectionalDir": {
        "offset": 16,
        "size": 12,
        "type": "vec3"
      },
      "uDirectionalColor": {
        "offset": 32,
        "size": 12,
        "type": "vec3"
      },
      "uCameraPos": {
        "offset": 48,
        "size": 12,
        "type": "vec3"
      },
      "uCoreGain": {
        "offset": 60,
        "size": 4,
        "type": "float"
      },
      "uSides": {
        "offset": 64,
        "size": 96,
        "type": "vec4",
        "length": 6,
        "stride": 16
      },
      "uFade": {
        "offset": 160,
        "size": 16,
        "type": "vec4"
      },
      "uDepthToViewZ": {
        "offset": 176,
        "size": 16,
        "type": "vec4"
      },
      "uViewport": {
        "offset": 192,
        "size": 8,
        "type": "vec2"
      },
      "uLightCount": {
        "offset": 200,
        "size": 4,
        "type": "int"
      },
      "uLightPos": {
        "offset": 208,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightColor": {
        "offset": 464,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightRadius": {
        "offset": 720,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLightWeight": {
        "offset": 976,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLightFalloff": {
        "offset": 1232,
        "size": 4,
        "type": "int"
      },
      "uLightDir": {
        "offset": 1248,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightCone": {
        "offset": 1504,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uFogColor": {
        "offset": 1760,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 1776,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 1792,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 1808,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwater": {
        "offset": 1824,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterRise": {
        "offset": 1840,
        "size": 16,
        "type": "vec4"
      },
      "uFogLayer2": {
        "offset": 1856,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 1872,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 1888,
        "size": 16,
        "type": "vec4"
      },
      "uOutputTransform": {
        "offset": 1904,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 1908,
        "size": 4,
        "type": "float"
      },
      "uCover": {
        "offset": 1920,
        "size": 16,
        "type": "vec4"
      }
    },
    "textures": {
      "uSprite": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2DArray"
      },
      "uDepth": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      }
    }
  },
  "PARTICLE_SMOKE_FRAG": {
    "uniforms": 1,
    "uniformSize": 1952,
    "fields": {
      "uTime": {
        "offset": 0,
        "size": 4,
        "type": "float"
      },
      "uDirectionalDir": {
        "offset": 16,
        "size": 12,
        "type": "vec3"
      },
      "uDirectionalColor": {
        "offset": 32,
        "size": 12,
        "type": "vec3"
      },
      "uSides": {
        "offset": 48,
        "size": 96,
        "type": "vec4",
        "length": 6,
        "stride": 16
      },
      "uCameraPos": {
        "offset": 144,
        "size": 12,
        "type": "vec3"
      },
      "uNoiseOctaves": {
        "offset": 156,
        "size": 4,
        "type": "int"
      },
      "uErosion": {
        "offset": 160,
        "size": 4,
        "type": "float"
      },
      "uFade": {
        "offset": 176,
        "size": 16,
        "type": "vec4"
      },
      "uDepthToViewZ": {
        "offset": 192,
        "size": 16,
        "type": "vec4"
      },
      "uViewport": {
        "offset": 208,
        "size": 8,
        "type": "vec2"
      },
      "uLightCount": {
        "offset": 216,
        "size": 4,
        "type": "int"
      },
      "uLightPos": {
        "offset": 224,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightColor": {
        "offset": 480,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightRadius": {
        "offset": 736,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLightWeight": {
        "offset": 992,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLightFalloff": {
        "offset": 1248,
        "size": 4,
        "type": "int"
      },
      "uLightDir": {
        "offset": 1264,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightCone": {
        "offset": 1520,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uFogColor": {
        "offset": 1776,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 1792,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 1808,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 1824,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwater": {
        "offset": 1840,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterRise": {
        "offset": 1856,
        "size": 16,
        "type": "vec4"
      },
      "uFogLayer2": {
        "offset": 1872,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 1888,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 1904,
        "size": 16,
        "type": "vec4"
      },
      "uOutputTransform": {
        "offset": 1920,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 1924,
        "size": 4,
        "type": "float"
      },
      "uCover": {
        "offset": 1936,
        "size": 16,
        "type": "vec4"
      }
    },
    "textures": {
      "uDepth": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      }
    }
  },
  "PARTICLE_SPARK_FRAG": {
    "uniforms": 1,
    "uniformSize": 208,
    "fields": {
      "uTime": {
        "offset": 0,
        "size": 4,
        "type": "float"
      },
      "uCameraPos": {
        "offset": 16,
        "size": 12,
        "type": "vec3"
      },
      "uCoreGain": {
        "offset": 28,
        "size": 4,
        "type": "float"
      },
      "uFogColor": {
        "offset": 32,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 48,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 64,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 80,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwater": {
        "offset": 96,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterRise": {
        "offset": 112,
        "size": 16,
        "type": "vec4"
      },
      "uFogLayer2": {
        "offset": 128,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 144,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 160,
        "size": 16,
        "type": "vec4"
      },
      "uOutputTransform": {
        "offset": 176,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 180,
        "size": 4,
        "type": "float"
      },
      "uCover": {
        "offset": 192,
        "size": 16,
        "type": "vec4"
      }
    },
    "textures": {}
  },
  "PARTICLE_SPRITE_FRAG": {
    "uniforms": 1,
    "uniformSize": 256,
    "fields": {
      "uCells": {
        "offset": 0,
        "size": 16,
        "type": "vec4"
      },
      "uFade": {
        "offset": 16,
        "size": 16,
        "type": "vec4"
      },
      "uDepthToViewZ": {
        "offset": 32,
        "size": 16,
        "type": "vec4"
      },
      "uViewport": {
        "offset": 48,
        "size": 8,
        "type": "vec2"
      },
      "uCameraPos": {
        "offset": 64,
        "size": 12,
        "type": "vec3"
      },
      "uFogShare": {
        "offset": 76,
        "size": 4,
        "type": "float"
      },
      "uFogColor": {
        "offset": 80,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 96,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 112,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 128,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwater": {
        "offset": 144,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterRise": {
        "offset": 160,
        "size": 16,
        "type": "vec4"
      },
      "uFogLayer2": {
        "offset": 176,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 192,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 208,
        "size": 16,
        "type": "vec4"
      },
      "uOutputTransform": {
        "offset": 224,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 228,
        "size": 4,
        "type": "float"
      },
      "uCover": {
        "offset": 240,
        "size": 16,
        "type": "vec4"
      }
    },
    "textures": {
      "uSprite": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2DArray"
      },
      "uDepth": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      }
    }
  },
  "PARTICLE_VERT": {
    "uniforms": 0,
    "uniformSize": 256,
    "fields": {
      "uViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uCameraPos": {
        "offset": 64,
        "size": 12,
        "type": "vec3"
      },
      "uStretchSec": {
        "offset": 76,
        "size": 4,
        "type": "float"
      },
      "uCameraFacing": {
        "offset": 80,
        "size": 4,
        "type": "float"
      },
      "uCameraOffset": {
        "offset": 84,
        "size": 4,
        "type": "float"
      },
      "uSunShadeMatrix": {
        "offset": 96,
        "size": 64,
        "type": "mat4"
      },
      "uSunShadeMoving": {
        "offset": 160,
        "size": 64,
        "type": "mat4"
      },
      "uSunShade": {
        "offset": 224,
        "size": 16,
        "type": "vec4"
      },
      "uSunShadeReach": {
        "offset": 240,
        "size": 8,
        "type": "vec2"
      },
      "uSunShadeLayers": {
        "offset": 248,
        "size": 4,
        "type": "int"
      }
    },
    "textures": {
      "uSunShadows": {
        "texture": 16,
        "sampler": 17,
        "type": "sampler2DArray",
        "share": "shadow"
      }
    }
  }
} as const;
