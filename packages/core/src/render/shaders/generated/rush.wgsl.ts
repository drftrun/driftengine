/*
 * Generated from ../rush.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const RUSH_FRAG_WGSL = "struct Uniforms {\nuStrength: f32,\nuReach: f32,\nuOutputTransform: i32,\nuOutputExposure: f32,\nuSceneGraded: i32,\nuOverPage: i32,\nuFilmA: vec4<f32>,\nuFilmB: vec4<f32>,\nuDisplayHeadroom: f32,\nuReprojection: mat4x4<f32>,\nuMotionStrength: f32,\nuMotionMax: f32,\nuObjectMotion: f32,\nuAoStrength: f32,\nuAoOffset: vec2<f32>,\nuBloomStrength: f32,\nuVeilColor: vec3<f32>,\nuVeilAlpha: f32,\nuVignette: f32,\nuGrain: vec2<f32>,\nuAutoExposure: f32,\nuLocalExposure: f32,\nuLocalShape: vec4<f32>,\nuLocalPivot: vec4<f32>,\nuGradeStrength: f32,\nuGradeSize: f32,\nuFocusDistance: f32,\nuFocusRange: f32,\nuDofStrength: f32,\nuDofAspect: vec2<f32>,\nuDepthToView: vec4<f32>,\nuFringe: vec3<f32>,\n}\n@group(0) @binding(32) \nvar uScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uScene_s: sampler;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(42) \nvar uExposureHeld_t: texture_2d<f32>;\n@group(0) @binding(44) \nvar uExposureLocal_t: texture_2d<f32>;\n@group(0) @binding(45) \nvar uExposureLocal_s: sampler;\n@group(0) @binding(34) \nvar uDepth_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uDepth_s: sampler;\nvar<private> vUv_1: vec2<f32>;\n@group(0) @binding(40) \nvar uBloom_t: texture_2d<f32>;\n@group(0) @binding(41) \nvar uBloom_s: sampler;\n@group(0) @binding(46) \nvar uGradeLut_t: texture_3d<f32>;\n@group(0) @binding(47) \nvar uGradeLut_s: sampler;\n@group(0) @binding(36) \nvar uMotion_t: texture_2d<f32>;\n@group(0) @binding(37) \nvar uMotion_s: sampler;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(38) \nvar uAo_t: texture_2d<f32>;\n@group(0) @binding(39) \nvar uAo_s: sampler;\nvar<private> fragColor: vec4<f32>;\n@group(0) @binding(43) \nvar uExposureHeld_s: sampler;\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn sceneLight(_uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\n_param = textureSampleLevel(uScene_t, uScene_s, (*_uv), 0f).xyz;\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\nreturn _e;\n}\nfn grainNoise(_p: ptr<function, vec2<u32>>, _seed: ptr<function, u32>) -> f32 {\nvar _h: u32;\n_h = ((((*_p)[0u] * 1664525u) + ((*_p)[1u] * 1013904223u)) + ((*_seed) * 2654435769u));\n_h = (_h ^ (_h >> bitcast<u32>(16u)));\n_h = (_h * 2246822519u);\n_h = (_h ^ (_h >> bitcast<u32>(13u)));\n_h = (_h * 3266489917u);\n_h = (_h ^ (_h >> bitcast<u32>(16u)));\nreturn (f32(_h) * 0.00000000023283064f);\n}\nfn withGrain(_c: ptr<function, vec3<f32>>, _fragCoord: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _luma: f32;\nvar _weight: f32;\nvar _n: f32;\nvar _param: vec2<u32>;\nvar _param1: u32;\nif (unnamed.uGrain[0u] <= 0f) {\nreturn (*_c);\n}\n_luma = dot(clamp((*_c), vec3(0f), vec3(1f)), vec3<f32>(0.2126f, 0.7152f, 0.0722f));\n_weight = (0.25f + ((3f * _luma) * (1f - _luma)));\nlet _e = unnamed.uGrain[1u];\n_param = vec2<u32>((*_fragCoord));\n_param1 = u32(_e);\nlet _e1 = grainNoise((&_param), (&_param1));\n_n = (_e1 - 0.5f);\nreturn ((*_c) + vec3((((2f * _n) * unnamed.uGrain[0u]) * _weight)));\n}\nfn withVeil(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nif (unnamed.uVeilAlpha <= 0f) {\nreturn (*_c);\n}\nreturn mix((*_c), unnamed.uVeilColor, vec3(unnamed.uVeilAlpha));\n}\nfn applyColourGrade(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _over: f32;\nvar _local: f32;\nvar _clamped: vec3<f32>;\nvar _uvw: vec3<f32>;\nif (unnamed.uGradeStrength <= 0f) {\nreturn (*_c);\n}\nif (unnamed.uDisplayHeadroom > 1f) {\n_local = max(max((*_c)[0u], max((*_c)[1u], (*_c)[2u])), 1f);\n} else {\n_local = 1f;\n}\n_over = _local;\n_clamped = clamp(((*_c) / vec3(_over)), vec3(0f), vec3(1f));\n_uvw = (((_clamped * (unnamed.uGradeSize - 1f)) + vec3(0.5f)) / vec3(unnamed.uGradeSize));\nreturn mix((*_c), (textureSampleLevel(uGradeLut_t, uGradeLut_s, _uvw, 0f).xyz * _over), vec3(unnamed.uGradeStrength));\n}\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_low, _high, step(vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f), (*_c)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn filmCentredHue(_c: ptr<function, vec3<f32>>) -> f32 {\nvar _y: f32;\nvar _x: f32;\nvar _phi: bool;\n_y = (1.7320508f * ((*_c)[1u] - (*_c)[2u]));\n_x = (((2f * (*_c)[0u]) - (*_c)[1u]) - (*_c)[2u]);\nlet _e = (abs(_x) < 0.0000000001f);\n_phi = _e;\nif _e {\n_phi = (abs(_y) < 0.0000000001f);\n}\nif _phi {\nreturn 0f;\n}\nreturn degrees(atan2(_y, _x));\n}\nfn filmGlow(_yc: ptr<function, f32>, _gain: ptr<function, f32>, _mid: ptr<function, f32>) -> f32 {\nif ((*_yc) <= (0.6666667f * (*_mid))) {\nreturn (*_gain);\n}\nif ((*_yc) >= (2f * (*_mid))) {\nreturn 0f;\n}\nreturn ((*_gain) * (((*_mid) / (*_yc)) - 0.5f));\n}\nfn filmSigmoid(_x: ptr<function, f32>) -> f32 {\nvar _t: f32;\n_t = max((1f - abs(((*_x) / 2f))), 0f);\nreturn ((1f + (sign((*_x)) * (1f - (_t * _t)))) / 2f);\n}\nfn filmYc(_c: ptr<function, vec3<f32>>) -> f32 {\nvar _chroma: f32;\n_chroma = sqrt(max(((((*_c)[2u] * ((*_c)[2u] - (*_c)[1u])) + ((*_c)[1u] * ((*_c)[1u] - (*_c)[0u]))) + ((*_c)[0u] * ((*_c)[0u] - (*_c)[2u]))), 0f));\nreturn (((((*_c)[2u] + (*_c)[1u]) + (*_c)[0u]) + (1.75f * _chroma)) / 3f);\n}\nfn filmSaturation(_c: ptr<function, vec3<f32>>) -> f32 {\nvar _hi: f32;\nvar _lo: f32;\n_hi = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\n_lo = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nreturn ((max(_hi, 0.0000000001f) - max(_lo, 0.0000000001f)) / max(_hi, 0.01f));\n}\nfn filmicCurve(_linear: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _ap0_: vec3<f32>;\nvar _saturation: f32;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _weight: f32;\nvar _param6: vec3<f32>;\nvar _work: vec3<f32>;\nvar _slope: f32;\nvar _black: f32;\nvar _white: f32;\nvar _toeScale: f32;\nvar _shoulderScale: f32;\nvar _toeMatch: f32;\nvar _straightMatch: f32;\nvar _shoulderMatch: f32;\nvar _logc: vec3<f32>;\nvar _straight: vec3<f32>;\nvar _toeC: vec3<f32>;\nvar _shoulderC: vec3<f32>;\nvar _t: vec3<f32>;\nvar _tone: vec3<f32>;\nvar _ceiling: f32;\nvar _local: f32;\n_ap0_ = (mat3x3<f32>(vec3<f32>(0.6954522f, 0.044794563f, -0.005525883f), vec3<f32>(0.1406787f, 0.8596711f, 0.00402521f), vec3<f32>(0.16386907f, 0.09553432f, 1.0015007f)) * (mat3x3<f32>(vec3<f32>(0.61319f, 0.07021f, 0.02062f), vec3<f32>(0.33951f, 0.91634f, 0.10957f), vec3<f32>(0.04737f, 0.01345f, 0.86961f)) * (*_linear)));\n_param = _ap0_;\nlet _e = filmSaturation((&_param));\n_saturation = _e;\n_param1 = _ap0_;\nlet _e1 = filmYc((&_param1));\n_param2 = ((_saturation - 0.4f) / 0.2f);\nlet _e2 = filmSigmoid((&_param2));\n_param3 = _e1;\n_param4 = (0.05f * _e2);\n_param5 = 0.08f;\nlet _e3 = filmGlow((&_param3), (&_param4), (&_param5));\n_ap0_ = (_ap0_ * (1f + _e3));\n_param6 = _ap0_;\nlet _e4 = filmCentredHue((&_param6));\n_weight = smoothstep(0f, 1f, (1f - abs(((2f * _e4) / 135f))));\n_ap0_[0u] = (_ap0_[0u] + ((((_weight * _weight) * _saturation) * (0.03f - _ap0_[0u])) * 0.18f));\n_work = max((mat3x3<f32>(vec3<f32>(1.4514393f, -0.07655378f, 0.008316148f), vec3<f32>(-0.23651075f, 1.1762297f, -0.0060324497f), vec3<f32>(-0.21492857f, -0.09967592f, 0.9977163f)) * _ap0_), vec3<f32>(0f, 0f, 0f));\n_work = mix(vec3(dot(_work, vec3<f32>(0.27222872f, 0.67408174f, 0.053689517f))), _work, vec3(0.96f));\n_slope = unnamed.uFilmA[0u];\n_black = unnamed.uFilmA[1u];\n_white = unnamed.uFilmA[2u];\n_toeScale = unnamed.uFilmA[3u];\n_shoulderScale = unnamed.uFilmB[0u];\n_toeMatch = unnamed.uFilmB[1u];\n_straightMatch = unnamed.uFilmB[2u];\n_shoulderMatch = unnamed.uFilmB[3u];\n_logc = (log2(max(_work, vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) * 0.30103f);\n_straight = ((_logc + vec3(_straightMatch)) * _slope);\n_toeC = (vec3(-(_black)) + (vec3((2f * _toeScale)) / (vec3(1f) + exp(((_logc - vec3(_toeMatch)) * ((-2f * _slope) / _toeScale))))));\n_shoulderC = (vec3((1f + _white)) - (vec3((2f * _shoulderScale)) / (vec3(1f) + exp(((_logc - vec3(_shoulderMatch)) * ((2f * _slope) / _shoulderScale))))));\n_toeC = mix(_straight, _toeC, select(vec3<f32>(0f, 0f, 0f), vec3<f32>(1f, 1f, 1f), (_logc < vec3(_toeMatch))));\n_shoulderC = mix(_straight, _shoulderC, select(vec3<f32>(0f, 0f, 0f), vec3<f32>(1f, 1f, 1f), (_logc > vec3(_shoulderMatch))));\n_t = clamp(((_logc - vec3(_toeMatch)) / vec3((_shoulderMatch - _toeMatch))), vec3(0f), vec3(1f));\nif (_shoulderMatch < _toeMatch) {\n_t = (vec3(1f) - _t);\n}\n_t = (((vec3(3f) - (_t * 2f)) * _t) * _t);\n_tone = mix(_toeC, _shoulderC, _t);\n_tone = mix(vec3(dot(_tone, vec3<f32>(0.27222872f, 0.67408174f, 0.053689517f))), _tone, vec3(0.93f));\nif (unnamed.uDisplayHeadroom > 1f) {\n_local = (1f + _white);\n} else {\n_local = 1f;\n}\n_ceiling = _local;\nreturn clamp((mat3x3<f32>(vec3<f32>(1.7048f, -0.13027f, -0.02401f), vec3<f32>(-0.62168f, 1.14082f, -0.129f), vec3<f32>(-0.08325f, -0.01055f, 1.15324f)) * max(_tone, vec3<f32>(0f, 0f, 0f))), vec3(0f), vec3(_ceiling));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _v: vec3<f32>;\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_v = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\n_a = ((_v * (_v + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = ((_v * ((_v * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * (_a / _b)), vec3(0f), vec3(1f));\n}\nfn grade(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param = (*_c);\nlet _e = acesFilmic((&_param));\n(*_c) = _e;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param1 = ((*_c) * unnamed.uOutputExposure);\nlet _e1 = highlightShoulder((&_param1));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 4i) {\n_param2 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = filmicCurve((&_param2));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param3));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param4));\n(*_c) = _e4;\n}\n_param5 = (*_c);\nlet _e5 = linearToSrgb((&_param5));\nreturn _e5;\n}\nfn withVignette(_c: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>, _size: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _d: vec2<f32>;\nvar _corner: vec2<f32>;\nvar _r2_: f32;\nvar _falloff: f32;\nif (unnamed.uVignette <= 0f) {\nreturn (*_c);\n}\n_d = (((*_uv) - vec2(0.5f)) * (*_size));\n_corner = ((*_size) * 0.5f);\n_r2_ = (dot(_d, _d) / dot(_corner, _corner));\n_falloff = (1f + (unnamed.uVignette * _r2_));\nreturn ((*_c) / vec3((_falloff * _falloff)));\n}\nfn autoExposureGain() -> f32 {\nvar _held: f32;\nvar _stops: f32;\nif (unnamed.uAutoExposure <= 0f) {\nreturn 1f;\n}\n_held = textureLoad(uExposureHeld_t, vec2<i32>(0i, 0i), 0i).x;\n_stops = (unnamed.uAutoExposure * (-2.473931f - _held));\nreturn exp2(clamp(_stops, -6f, 6f));\n}\nfn localBlock(_uv: ptr<function, vec2<f32>>, _block: ptr<function, f32>) -> vec2<f32> {\nvar _inside: vec2<f32>;\n_inside = clamp((*_uv), vec2<f32>(0.015625f, 0.015625f), vec2<f32>(0.984375f, 0.984375f));\nreturn textureSampleLevel(uExposureLocal_t, uExposureLocal_s, vec2<f32>((((*_block) + _inside[0u]) / 11f), _inside[1u]), 0f).xy;\n}\nfn localExposureGain(_uv: ptr<function, vec2<f32>>, _light: ptr<function, vec3<f32>>) -> f32 {\nvar _held: f32;\nvar _pixel: f32;\nvar _b: f32;\nvar _lower: f32;\nvar _upper: f32;\nvar _banded: vec2<f32>;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: vec2<f32>;\nvar _param3: f32;\nvar _tileMean: f32;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _bilateral: f32;\nvar _local: f32;\nvar _local1: f32;\nvar _pivot: f32;\nvar _local2: f32;\nvar _keep: f32;\nvar _local3: f32;\nvar _stops: f32;\nif (unnamed.uLocalExposure <= 0f) {\nreturn 1f;\n}\n_held = textureLoad(uExposureHeld_t, vec2<i32>(0i, 0i), 0i).x;\n_pixel = clamp(log2(max(dot((*_light), vec3<f32>(0.2126f, 0.7152f, 0.0722f)), 0.00000001f)), -12f, 8f);\n_b = (((_pixel - -12f) / 2f) - 0.5f);\n_lower = clamp(floor(_b), 0f, 9f);\n_upper = min((_lower + 1f), 9f);\n_param = (*_uv);\n_param1 = _lower;\nlet _e = localBlock((&_param), (&_param1));\n_param2 = (*_uv);\n_param3 = _upper;\nlet _e1 = localBlock((&_param2), (&_param3));\n_banded = mix(_e, _e1, vec2(clamp((_b - _lower), 0f, 1f)));\n_param4 = (*_uv);\n_param5 = 10f;\nlet _e2 = localBlock((&_param4), (&_param5));\n_tileMean = _e2.x;\nif (_banded[1u] > 0.001f) {\n_local = (_banded[0u] / _banded[1u]);\n} else {\n_local = _tileMean;\n}\n_bilateral = _local;\n_local1 = mix(_bilateral, _tileMean, unnamed.uLocalShape[3u]);\nif (unnamed.uLocalPivot[0u] > 0.5f) {\n_local2 = _held;\n} else {\nlet _e3 = autoExposureGain();\n_local2 = (-2.473931f - log2(max((_e3 * unnamed.uOutputExposure), 0.00000001f)));\n}\n_pivot = _local2;\n_pivot = (_pivot + unnamed.uLocalPivot[1u]);\nif (_local1 > _pivot) {\n_local3 = unnamed.uLocalShape[0u];\n} else {\n_local3 = unnamed.uLocalShape[1u];\n}\n_keep = _local3;\n_stops = (((_local1 - _pivot) * _keep) + ((_pixel - _local1) * unnamed.uLocalShape[2u]));\nreturn exp2(clamp(_stops, -(unnamed.uLocalPivot[2u]), unnamed.uLocalPivot[2u]));\n}\nfn finish(_light: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _local: f32;\nvar _param: vec2<f32>;\nvar _param1: vec3<f32>;\nvar _lensed: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: vec2<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;\nvar _param8: vec3<f32>;\nvar _param9: vec2<f32>;\n_param = vUv_1;\n_param1 = (*_light);\nlet _e = localExposureGain((&_param), (&_param1));\n_local = _e;\nlet _e1 = autoExposureGain();\n(*_light) = ((*_light) * (_e1 * _local));\nlet _e2 = textureDimensions(uScene_t, 0i);\n_param2 = (*_light);\n_param3 = vUv_1;\n_param4 = vec2<f32>(vec2<i32>(_e2));\nlet _e3 = withVignette((&_param2), (&_param3), (&_param4));\n_lensed = _e3;\n_param5 = _lensed;\nlet _e4 = grade((&_param5));\n_param6 = _e4;\nlet _e5 = applyColourGrade((&_param6));\n_param7 = _e5;\nlet _e6 = withVeil((&_param7));\n_param8 = _e6;\n_param9 = gl_FragCoord_1.xy;\nlet _e7 = withGrain((&_param8), (&_param9));\nreturn _e7;\n}\nfn presented(_light: ptr<function, vec3<f32>>, _through: ptr<function, f32>) -> vec4<f32> {\nvar _param: vec3<f32>;\nvar _cover: f32;\nvar _added: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _covered: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _held: f32;\nif (unnamed.uOverPage == 0i) {\n_param = (*_light);\nlet _e = finish((&_param));\nreturn vec4<f32>(_e.x, _e.y, _e.z, 1f);\n}\n_cover = (1f - (*_through));\n_param1 = (*_light);\nlet _e1 = finish((&_param1));\n_param2 = vec3<f32>(0f, 0f, 0f);\nlet _e2 = finish((&_param2));\n_added = max((_e1 - _e2), vec3<f32>(0f, 0f, 0f));\nif (_cover <= 0f) {\nlet _e3 = _added;\nreturn vec4<f32>(_e3.x, _e3.y, _e3.z, 0f);\n}\n_param3 = ((*_light) / vec3(_cover));\nlet _e4 = finish((&_param3));\n_covered = (_e4 * _cover);\n_held = (max((*_light)[0u], max((*_light)[1u], (*_light)[2u])) / _cover);\nlet _e5 = mix(_covered, _added, vec3((smoothstep(1f, 4f, _held) * (*_through))));\nreturn vec4<f32>(_e5.x, _e5.y, _e5.z, _cover);\n}\nfn withBloom(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nif (unnamed.uBloomStrength <= 0f) {\nreturn (*_c);\n}\nreturn ((*_c) + (textureSampleLevel(uBloom_t, uBloom_s, vUv_1, 0f).xyz * unnamed.uBloomStrength));\n}\nfn circleOfConfusion(_viewDepth: ptr<function, f32>) -> f32 {\nvar _offPlane: f32;\n_offPlane = (abs(((*_viewDepth) - unnamed.uFocusDistance)) - unnamed.uFocusRange);\nreturn clamp((_offPlane / unnamed.uFocusRange), 0f, 1f);\n}\nfn viewDepthOf(_uv: ptr<function, vec2<f32>>) -> f32 {\nvar _z: f32;\n_z = (1f - (textureSampleLevel(uDepth_t, uDepth_s, (*_uv), 0f).x * 2f));\nreturn (-(((unnamed.uDepthToView[0u] * _z) + unnamed.uDepthToView[1u])) / ((unnamed.uDepthToView[2u] * _z) + unnamed.uDepthToView[3u]));\n}\nfn dofTap(_direction: ptr<function, vec2<f32>>, _radius: ptr<function, f32>, _centreDepth: ptr<function, f32>) -> vec4<f32> {\nvar _uv: vec2<f32>;\nvar _depth: f32;\nvar _param: vec2<f32>;\nvar _weight: f32;\nvar _local: f32;\nvar _param1: f32;\nvar _param2: vec2<f32>;\n_uv = (vUv_1 + (((*_direction) * (*_radius)) * unnamed.uDofAspect));\n_param = _uv;\nlet _e = viewDepthOf((&_param));\n_depth = _e;\nif (_depth >= (*_centreDepth)) {\n_local = 1f;\n} else {\n_param1 = _depth;\nlet _e1 = circleOfConfusion((&_param1));\n_local = _e1;\n}\n_weight = _local;\n_param2 = _uv;\nlet _e2 = sceneLight((&_param2));\nlet _e3 = (_e2 * _weight);\nreturn vec4<f32>(_e3.x, _e3.y, _e3.z, _weight);\n}\nfn depthOfField(_centre: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _depth: f32;\nvar _param: vec2<f32>;\nvar _coc: f32;\nvar _param1: f32;\nvar _radius: f32;\nvar _sum: vec4<f32>;\nvar _param2: vec2<f32>;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: vec2<f32>;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: vec2<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: vec2<f32>;\nvar _param12: f32;\nvar _param13: f32;\nvar _param14: vec2<f32>;\nvar _param15: f32;\nvar _param16: f32;\nvar _param17: vec2<f32>;\nvar _param18: f32;\nvar _param19: f32;\nvar _param20: vec2<f32>;\nvar _param21: f32;\nvar _param22: f32;\nvar _param23: vec2<f32>;\nvar _param24: f32;\nvar _param25: f32;\n_param = vUv_1;\nlet _e = viewDepthOf((&_param));\n_depth = _e;\n_param1 = _depth;\nlet _e1 = circleOfConfusion((&_param1));\n_coc = _e1;\nif (_coc <= 0f) {\nreturn (*_centre);\n}\n_radius = (_coc * unnamed.uDofStrength);\nlet _e2 = (*_centre);\n_sum = vec4<f32>(_e2.x, _e2.y, _e2.z, 1f);\n_param2 = vec2<f32>(0.25f, 0f);\n_param3 = _radius;\n_param4 = _depth;\nlet _e3 = dofTap((&_param2), (&_param3), (&_param4));\n_sum = (_sum + _e3);\n_param5 = vec2<f32>(-0.31929f, 0.292496f);\n_param6 = _radius;\n_param7 = _depth;\nlet _e4 = dofTap((&_param5), (&_param6), (&_param7));\n_sum = (_sum + _e4);\n_param8 = vec2<f32>(0.048872f, -0.556877f);\n_param9 = _radius;\n_param10 = _depth;\nlet _e5 = dofTap((&_param8), (&_param9), (&_param10));\n_sum = (_sum + _e5);\n_param11 = vec2<f32>(0.402444f, 0.524918f);\n_param12 = _radius;\n_param13 = _depth;\nlet _e6 = dofTap((&_param11), (&_param12), (&_param13));\n_sum = (_sum + _e6);\n_param14 = vec2<f32>(-0.738535f, -0.130636f);\n_param15 = _radius;\n_param16 = _depth;\nlet _e7 = dofTap((&_param14), (&_param15), (&_param16));\n_sum = (_sum + _e7);\n_param17 = vec2<f32>(0.699605f, -0.445031f);\n_param18 = _radius;\n_param19 = _depth;\nlet _e8 = dofTap((&_param17), (&_param18), (&_param19));\n_sum = (_sum + _e8);\n_param20 = vec2<f32>(-0.234004f, 0.870484f);\n_param21 = _radius;\n_param22 = _depth;\nlet _e9 = dofTap((&_param20), (&_param21), (&_param22));\n_sum = (_sum + _e9);\n_param23 = vec2<f32>(-0.446271f, -0.859268f);\n_param24 = _radius;\n_param25 = _depth;\nlet _e10 = dofTap((&_param23), (&_param24), (&_param25));\n_sum = (_sum + _e10);\nreturn (_sum.xyz / vec3(_sum[3u]));\n}\nfn cameraBlur(_scene: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _moved: vec4<f32>;\nvar _velocity: vec2<f32>;\nvar _depth: f32;\nvar _clip: vec4<f32>;\nvar _previous: vec4<f32>;\nvar _wasUv: vec2<f32>;\nvar _distance_: f32;\nvar _sum: vec3<f32>;\nvar _i: i32;\nvar _t: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _phi: bool;\n_moved = textureSampleLevel(uMotion_t, uMotion_s, vUv_1, 0f);\nlet _e = (unnamed.uObjectMotion > 0.5f);\n_phi = _e;\nif _e {\n_phi = (_moved[3u] > 0.5f);\n}\nif _phi {\n_velocity = (-(_moved.xy) * unnamed.uMotionStrength);\n} else {\n_depth = textureSampleLevel(uDepth_t, uDepth_s, vUv_1, 0f).x;\nlet _e1 = ((vUv_1 * 2f) - vec2(1f));\n_clip = vec4<f32>(_e1.x, _e1.y, (1f - (_depth * 2f)), 1f);\n_previous = (unnamed.uReprojection * _clip);\nif (_previous[3u] <= 0f) {\nreturn (*_scene);\n}\n_wasUv = (((_previous.xy / vec2(_previous[3u])) * 0.5f) + vec2(0.5f));\n_velocity = ((vUv_1 - _wasUv) * unnamed.uMotionStrength);\n}\n_distance_ = length(_velocity);\nif (_distance_ < 0.0001f) {\nreturn (*_scene);\n}\nif (_distance_ > unnamed.uMotionMax) {\n_velocity = (_velocity * (unnamed.uMotionMax / _distance_));\n}\n_sum = (*_scene);\n_i = 1i;\nloop {\nif (_i <= 4i) {\n_t = ((f32(_i) / 4f) * 0.5f);\n_param = (vUv_1 + (_velocity * _t));\nlet _e2 = sceneLight((&_param));\n_sum = (_sum + _e2);\n_param1 = (vUv_1 - (_velocity * _t));\nlet _e3 = sceneLight((&_param1));\n_sum = (_sum + _e3);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (_sum / vec3(9f));\n}\nfn withFringe(_scene: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _lens: vec2<f32>;\nvar _past: vec2<f32>;\nvar _red: vec2<f32>;\nvar _green: vec2<f32>;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nif (unnamed.uFringe[0u] <= 0f) {\nreturn (*_scene);\n}\n_lens = ((vUv_1 * 2f) - vec2(1f));\n_past = (sign(_lens) * clamp((abs(_lens) - vec2(unnamed.uFringe[2u])), vec2(0f), vec2(1f)));\n_red = (((_lens - (_past * unnamed.uFringe[0u])) * 0.5f) + vec2(0.5f));\n_green = (((_lens - (_past * unnamed.uFringe[1u])) * 0.5f) + vec2(0.5f));\n_param = _red;\nlet _e = sceneLight((&_param));\n_param1 = _green;\nlet _e1 = sceneLight((&_param1));\nreturn vec3<f32>(_e.x, _e1.y, (*_scene)[2u]);\n}\nfn main_1() {\nvar _sampled: vec4<f32>;\nvar _scene: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _through: f32;\nvar _share: f32;\nvar _ao: f32;\nvar _param5: vec3<f32>;\nvar _fromCentre: vec2<f32>;\nvar _radius: f32;\nvar _inner: f32;\nvar _edge: f32;\nvar _amount: f32;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;\nvar _param8: f32;\nvar _step_: vec2<f32>;\nvar _sum: vec3<f32>;\nvar _i: i32;\nvar _param9: vec2<f32>;\nvar _blurred: vec3<f32>;\nvar _param10: vec3<f32>;\nvar _param11: vec3<f32>;\nvar _param12: f32;\n_sampled = textureSampleLevel(uScene_t, uScene_s, vUv_1, 0f);\n_param = _sampled.xyz;\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = withFringe((&_param2));\n_scene = _e1;\nif (unnamed.uMotionStrength > 0f) {\n_param3 = _scene;\nlet _e2 = cameraBlur((&_param3));\n_scene = _e2;\n}\nif (unnamed.uDofStrength > 0f) {\n_param4 = _scene;\nlet _e3 = depthOfField((&_param4));\n_scene = _e3;\n}\n_through = clamp(_sampled[3u], 0f, 1f);\n_share = select(_through, 1f, (unnamed.uOverPage != 0i));\n_ao = mix(1f, textureSampleLevel(uAo_t, uAo_s, (vUv_1 + unnamed.uAoOffset), 0f).x, (unnamed.uAoStrength * _share));\nif (unnamed.uSceneGraded != 0i) {\n_param5 = vec3(_ao);\nlet _e4 = linearToSrgb((&_param5));\n_ao = _e4.x;\n}\n_fromCentre = (vUv_1 - vec2(0.5f));\n_radius = (length((_fromCentre * vec2<f32>(1f, 0.62f))) * 2f);\n_inner = mix(0.62f, 0.3f, unnamed.uStrength);\n_edge = smoothstep(_inner, 1f, _radius);\n_amount = (_edge * unnamed.uStrength);\nif (_amount <= 0f) {\n_param6 = (_scene * _ao);\nlet _e5 = withBloom((&_param6));\n_param7 = _e5;\n_param8 = _through;\nlet _e6 = presented((&_param7), (&_param8));\nfragColor = _e6;\nreturn;\n}\n_step_ = ((normalize((_fromCentre + vec2<f32>(0.000001f, 0.000001f))) * unnamed.uReach) * _amount);\n_sum = _scene;\n_i = 1i;\nloop {\nif (_i <= 6i) {\n_param9 = (vUv_1 + (_step_ * (f32(_i) / 6f)));\nlet _e7 = sceneLight((&_param9));\n_sum = (_sum + _e7);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_blurred = (_sum / vec3(7f));\n_param10 = (mix(_scene, _blurred, vec3(_amount)) * _ao);\nlet _e8 = withBloom((&_param10));\n_param11 = _e8;\n_param12 = _through;\nlet _e9 = presented((&_param11), (&_param12));\nfragColor = _e9;\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>, @builtin(position) gl_FragCoord: vec4<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\ngl_FragCoord_1 = gl_FragCoord;\nmain_1();\nreturn fragColor;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const RUSH_BINDINGS = {
  "RUSH_FRAG": {
    "uniforms": 1,
    "uniformSize": 320,
    "fields": {
      "uStrength": {
        "offset": 0,
        "size": 4,
        "type": "float"
      },
      "uReach": {
        "offset": 4,
        "size": 4,
        "type": "float"
      },
      "uOutputTransform": {
        "offset": 8,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 12,
        "size": 4,
        "type": "float"
      },
      "uSceneGraded": {
        "offset": 16,
        "size": 4,
        "type": "int"
      },
      "uOverPage": {
        "offset": 20,
        "size": 4,
        "type": "int"
      },
      "uFilmA": {
        "offset": 32,
        "size": 16,
        "type": "vec4"
      },
      "uFilmB": {
        "offset": 48,
        "size": 16,
        "type": "vec4"
      },
      "uDisplayHeadroom": {
        "offset": 64,
        "size": 4,
        "type": "float"
      },
      "uReprojection": {
        "offset": 80,
        "size": 64,
        "type": "mat4"
      },
      "uMotionStrength": {
        "offset": 144,
        "size": 4,
        "type": "float"
      },
      "uMotionMax": {
        "offset": 148,
        "size": 4,
        "type": "float"
      },
      "uObjectMotion": {
        "offset": 152,
        "size": 4,
        "type": "float"
      },
      "uAoStrength": {
        "offset": 156,
        "size": 4,
        "type": "float"
      },
      "uAoOffset": {
        "offset": 160,
        "size": 8,
        "type": "vec2"
      },
      "uBloomStrength": {
        "offset": 168,
        "size": 4,
        "type": "float"
      },
      "uVeilColor": {
        "offset": 176,
        "size": 12,
        "type": "vec3"
      },
      "uVeilAlpha": {
        "offset": 188,
        "size": 4,
        "type": "float"
      },
      "uVignette": {
        "offset": 192,
        "size": 4,
        "type": "float"
      },
      "uGrain": {
        "offset": 200,
        "size": 8,
        "type": "vec2"
      },
      "uAutoExposure": {
        "offset": 208,
        "size": 4,
        "type": "float"
      },
      "uLocalExposure": {
        "offset": 212,
        "size": 4,
        "type": "float"
      },
      "uLocalShape": {
        "offset": 224,
        "size": 16,
        "type": "vec4"
      },
      "uLocalPivot": {
        "offset": 240,
        "size": 16,
        "type": "vec4"
      },
      "uGradeStrength": {
        "offset": 256,
        "size": 4,
        "type": "float"
      },
      "uGradeSize": {
        "offset": 260,
        "size": 4,
        "type": "float"
      },
      "uFocusDistance": {
        "offset": 264,
        "size": 4,
        "type": "float"
      },
      "uFocusRange": {
        "offset": 268,
        "size": 4,
        "type": "float"
      },
      "uDofStrength": {
        "offset": 272,
        "size": 4,
        "type": "float"
      },
      "uDofAspect": {
        "offset": 280,
        "size": 8,
        "type": "vec2"
      },
      "uDepthToView": {
        "offset": 288,
        "size": 16,
        "type": "vec4"
      },
      "uFringe": {
        "offset": 304,
        "size": 12,
        "type": "vec3"
      }
    },
    "textures": {
      "uScene": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      },
      "uDepth": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      },
      "uMotion": {
        "texture": 36,
        "sampler": 37,
        "type": "sampler2D"
      },
      "uAo": {
        "texture": 38,
        "sampler": 39,
        "type": "sampler2D"
      },
      "uBloom": {
        "texture": 40,
        "sampler": 41,
        "type": "sampler2D"
      },
      "uExposureHeld": {
        "texture": 42,
        "sampler": 43,
        "type": "sampler2D"
      },
      "uExposureLocal": {
        "texture": 44,
        "sampler": 45,
        "type": "sampler2D"
      },
      "uGradeLut": {
        "texture": 46,
        "sampler": 47,
        "type": "sampler3D"
      }
    }
  }
} as const;
