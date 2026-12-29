/*
 * Generated from ../line.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const LINE_FRAG_WGSL = "struct Uniforms {\nuModel: mat4x4<f32>,\nuCameraPos: vec3<f32>,\nuWidth: f32,\nuMinWidthPerMetre: f32,\nuStyle: vec4<f32>,\nuNormal: vec4<f32>,\nuColor: vec3<f32>,\nuOpacity: f32,\nuSoftness: f32,\nuListsAt: i32,\nuSight: vec3<f32>,\nuSightX: vec3<f32>,\nuSightY: vec3<f32>,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\n@group(0) @binding(32) \nvar uStroke_t: texture_2d<u32>;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> mRange: f32;\nvar<private> mHalf: f32;\nvar<private> mEnd: f32;\nvar<private> mAlong: vec3<f32>;\nvar<private> mAway: vec3<f32>;\nvar<private> gStepX: vec3<f32>;\nvar<private> gStepY: vec3<f32>;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> gl_FragCoord_1: vec4<f32>;\nvar<private> vSegment_1: i32;\nvar<private> outColor: vec4<f32>;\n@group(0) @binding(33) \nvar uStroke_s: sampler;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn mediumGlow(_dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _about: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _span: f32;\nvar _perMetre: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _hidden: f32;\nvar _lobe: f32;\nvar _param5: f32;\nvar _phi: bool;\nif (max(max(unnamed.uFogGlow[0u], unnamed.uFogGlow[1u]), unnamed.uFogGlow[2u]) <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nif (unnamed.uFogGlowDir[3u] < 0f) {\n_about = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e = unnamed.uFogGlow;\nlet _e1 = _about;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e2 = waterFog((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e3 = inWater((&_param2));\nreturn (_e.xyz * ((_e1 * _e2) * _e3));\n}\nif (unnamed.uFogRange[2u] == 1f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nlet _e4 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e4;\nif _e4 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_span = ((*_dist) - min(unnamed.uFogRange[0u], (*_dist)));\nif (_span <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e5 = hazeDepth((&_param3), (&_param4));\n_perMetre = (_e5 / _span);\n_hidden = (1f - exp((-(_perMetre) * max((_span - unnamed.uFogGlowDir[3u]), 0f))));\n_lobe = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e6 = unnamed.uFogGlow;\nlet _e7 = _lobe;\nlet _e8 = _hidden;\n_param5 = (*_toPoint)[1u];\nlet _e9 = inWater((&_param5));\nreturn (_e6.xyz * ((_e7 * _e8) * (1f - _e9)));\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn mediumColorAt(_up: ptr<function, f32>) -> vec3<f32> {\nvar _water: vec3<f32>;\nvar _param: f32;\n_water = unnamed.uUnderwaterColor;\nif (unnamed.uUnderwaterRise[3u] >= 0f) {\n_water = (_water * exp((unnamed.uUnderwaterRise.xyz * (*_up))));\n}\nlet _e = unnamed.uFogColor;\nlet _e1 = _water;\n_param = (*_up);\nlet _e2 = inWater((&_param));\nreturn mix(_e, _e1, vec3(_e2));\n}\nfn waterTakes(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nif (unnamed.uUnderwaterRise[3u] < 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e = unnamed.uUnderwater;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), exp((-(_e.yzw) * _e1)), vec3(_e3));\n}\nfn throughMedium(_lit: ptr<function, vec3<f32>>, _dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: vec3<f32>;\nlet _e = (*_lit);\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = waterTakes((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e2 = mediumColorAt((&_param2));\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e3 = mediumFog((&_param3), (&_param4));\n_param5 = (*_dist);\n_param6 = (*_pointY);\n_param7 = (*_toPoint);\nlet _e4 = mediumGlow((&_param5), (&_param6), (&_param7));\nreturn (mix((_e * _e1), _e2, vec3(_e3)) + _e4);\n}\nfn strokeTexel(_at: ptr<function, i32>) -> vec4<u32> {\nlet _e = (*_at);\nreturn textureLoad(uStroke_t, vec2<i32>((_e - (i32(floor((f32(_e) / f32(1024i)))) * 1024i)), ((*_at) / 1024i)), 0i);\n}\nfn pixelAlong(_way: ptr<function, vec3<f32>>, _ray: ptr<function, vec3<f32>>) -> f32 {\nvar _normal: vec3<f32>;\nvar _local: vec3<f32>;\nvar _facing: f32;\nvar _across: vec3<f32>;\nvar _down: vec3<f32>;\nif (unnamed.uNormal[3u] > 0.5f) {\n_local = unnamed.uNormal.xyz;\n} else {\n_local = (*_ray);\n}\n_normal = _local;\n_facing = dot((*_ray), _normal);\n_facing = select(0.000001f, _facing, (abs(_facing) > 0.000001f));\n_across = (gStepX - ((*_ray) * (dot(gStepX, _normal) / _facing)));\n_down = (gStepY - ((*_ray) * (dot(gStepY, _normal) / _facing)));\nreturn (abs(mRange) * (abs(dot(_across, (*_way))) + abs(dot(_down, (*_way)))));\n}\nfn covered(_away: ptr<function, f32>, _ray: ptr<function, vec3<f32>>) -> f32 {\nvar _coverage: f32;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nif ((*_away) >= 1f) {\nreturn 0f;\n}\n_param = mAway;\n_param1 = (*_ray);\nlet _e = pixelAlong((&_param), (&_param1));\n_coverage = smoothstep(0f, max((_e / mHalf), unnamed.uSoftness), (1f - (*_away)));\nif (mEnd < mHalf) {\n_param2 = mAlong;\n_param3 = (*_ray);\nlet _e1 = pixelAlong((&_param2), (&_param3));\n_coverage = (_coverage * smoothstep(0f, max(_e1, 0.000001f), mEnd));\n}\nreturn _coverage;\n}\nfn halfWidthAt(_point: ptr<function, vec3<f32>>) -> f32 {\nreturn max(unnamed.uWidth, (distance((*_point), unnamed.uCameraPos) * unnamed.uMinWidthPerMetre));\n}\nfn strokePoint(_texel: ptr<function, vec4<u32>>) -> vec3<f32> {\nlet _e = bitcast<vec3<f32>>((*_texel).xyz);\nreturn (unnamed.uModel * vec4<f32>(_e.x, _e.y, _e.z, 1f)).xyz;\n}\nfn measure(_segment: ptr<function, i32>, _ray: ptr<function, vec3<f32>>) -> f32 {\nvar _head: vec4<u32>;\nvar _param: i32;\nvar _tail: vec4<u32>;\nvar _param1: i32;\nvar _from_: vec3<f32>;\nvar _param2: vec4<u32>;\nvar _to: vec3<f32>;\nvar _param3: vec4<u32>;\nvar _sight: vec3<f32>;\nvar _point: vec3<f32>;\nvar _lying: bool;\nvar _facing: f32;\nvar _run: vec3<f32>;\nvar _reach: f32;\nvar _along: vec3<f32>;\nvar _local: vec3<f32>;\nvar _start: vec3<f32>;\nvar _stop: vec3<f32>;\nvar _t: f32;\nvar _nearest: vec3<f32>;\nvar _local1: f32;\nvar _halfWidth: f32;\nvar _param4: vec3<f32>;\nvar _starts: bool;\nvar _stops: bool;\nvar _extra: f32;\nvar _low: f32;\nvar _local2: f32;\nvar _high: f32;\nvar _off: vec3<f32>;\nvar _aside: f32;\nvar _local3: vec3<f32>;\nvar _rounded: bool;\nvar _far: f32;\nvar _local4: vec3<f32>;\nvar _far1: f32;\nvar _outward: vec3<f32>;\nvar _local5: vec3<f32>;\nvar _next: vec3<f32>;\nvar _param5: i32;\nvar _param6: vec4<u32>;\nvar _nextReach: f32;\nvar _onward: vec3<f32>;\nvar _local6: vec3<f32>;\nvar _offNext: vec3<f32>;\nvar _asideNext: f32;\nvar _wide: f32;\nvar _turn: f32;\nvar _chord: vec3<f32>;\nvar _chordLength: f32;\nvar _cut: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\n_param = ((*_segment) * 2i);\nlet _e = strokeTexel((&_param));\n_head = _e;\n_param1 = (((*_segment) * 2i) + 1i);\nlet _e1 = strokeTexel((&_param1));\n_tail = _e1;\n_param2 = _head;\nlet _e2 = strokePoint((&_param2));\n_from_ = _e2;\n_param3 = _tail;\nlet _e3 = strokePoint((&_param3));\n_to = _e3;\n_sight = (*_ray);\n_point = unnamed.uCameraPos;\n_lying = (unnamed.uNormal[3u] > 0.5f);\nif _lying {\n_sight = unnamed.uNormal.xyz;\n_facing = dot((*_ray), _sight);\nmRange = (dot((_from_ - unnamed.uCameraPos), _sight) / select(0.000001f, _facing, (abs(_facing) > 0.000001f)));\n_point = (_point + ((*_ray) * mRange));\n}\n_run = (_to - _from_);\n_run = (_run - (_sight * dot(_run, _sight)));\n_reach = length(_run);\nif (_reach > 0.000001f) {\n_local = (_run / vec3(_reach));\n} else {\n_local = vec3<f32>(0f, 0f, 0f);\n}\n_along = _local;\n_start = (_point - _from_);\n_start = (_start - (_sight * dot(_start, _sight)));\n_stop = (_start - _run);\n_t = dot(_start, _along);\nlet _e4 = _from_;\nlet _e5 = _to;\nif (_reach > 0.000001f) {\n_local1 = clamp((_t / _reach), 0f, 1f);\n} else {\n_local1 = 0f;\n}\n_nearest = mix(_e4, _e5, vec3(_local1));\nif !(_lying) {\nmRange = dot((_nearest - unnamed.uCameraPos), (*_ray));\n}\n_param4 = _nearest;\nlet _e6 = halfWidthAt((&_param4));\n_halfWidth = _e6;\n_starts = ((_tail[3u] & 1u) == 0u);\n_stops = (_head[3u] == 0u);\n_extra = select(0f, _halfWidth, (unnamed.uStyle[2u] > 1.5f));\nif _starts {\n_local2 = -(_extra);\n} else {\n_local2 = 0f;\n}\n_low = _local2;\n_high = (_reach + select(0f, _extra, _stops));\nmHalf = _halfWidth;\nmEnd = 1000000000f;\nmAlong = _along;\n_off = (_start - (_along * _t));\n_aside = length(_off);\nif (_aside > 0.000000001f) {\n_local3 = (_off / vec3(_aside));\n} else {\n_local3 = vec3<f32>(0f, 0f, 0f);\n}\nmAway = _local3;\nif (((_reach > 0.000001f) && (_t >= _low)) && (_t <= _high)) {\nlet _e7 = (unnamed.uStyle[2u] < 0.5f);\n_phi = _e7;\nif !(_e7) {\n_phi = (unnamed.uStyle[2u] > 1.5f);\n}\nif _phi {\nif _starts {\nmEnd = min(mEnd, (_t - _low));\n}\nif _stops {\nmEnd = min(mEnd, (_high - _t));\n}\n}\nreturn (_aside / _halfWidth);\n}\nlet _e8 = (unnamed.uStyle[2u] > 0.5f);\n_phi1 = _e8;\nif _e8 {\n_phi1 = (unnamed.uStyle[2u] < 1.5f);\n}\n_rounded = _phi1;\nif ((_t < 0f) || (_reach <= 0.000001f)) {\nif (_starts && _rounded) {\n_far = length(_start);\nif (_far > 0.000000001f) {\n_local4 = (_start / vec3(_far));\n} else {\n_local4 = vec3<f32>(0f, 0f, 0f);\n}\nmAway = _local4;\nreturn (_far / _halfWidth);\n}\nif (_reach > 0.000001f) {\nreturn 1000000000f;\n}\n}\n_far1 = length(_stop);\nif (_far1 > 0.000000001f) {\n_local5 = (_stop / vec3(_far1));\n} else {\n_local5 = vec3<f32>(0f, 0f, 0f);\n}\n_outward = _local5;\nif _stops {\nif !(_rounded) {\nreturn 1000000000f;\n}\nmAway = _outward;\nreturn (_far1 / _halfWidth);\n}\n_param5 = (((bitcast<i32>(_head[3u]) - 1i) * 2i) + 1i);\nlet _e9 = strokeTexel((&_param5));\n_param6 = _e9;\nlet _e10 = strokePoint((&_param6));\n_next = (_e10 - _to);\n_next = (_next - (_sight * dot(_next, _sight)));\n_nextReach = length(_next);\nif (_nextReach > 0.000001f) {\n_local6 = (_next / vec3(_nextReach));\n} else {\n_local6 = _along;\n}\n_onward = _local6;\nif (dot(_stop, _onward) > 0f) {\nreturn 1000000000f;\n}\nif (unnamed.uStyle[0u] < 0.5f) {\nmAway = _outward;\nreturn (_far1 / _halfWidth);\n}\n_offNext = (_stop - (_onward * dot(_stop, _onward)));\n_asideNext = length(_offNext);\n_wide = max(_aside, _asideNext);\nif (_asideNext > _aside) {\nmAway = (_offNext / vec3(max(_asideNext, 0.000000001f)));\n}\n_turn = sqrt(max(((1f + dot(_along, _onward)) * 0.5f), 0f));\nlet _e11 = (unnamed.uStyle[0u] > 1.5f);\n_phi2 = _e11;\nif !(_e11) {\n_phi2 = ((_turn * unnamed.uStyle[1u]) < 1f);\n}\nif _phi2 {\n_chord = (_along - _onward);\n_chordLength = length(_chord);\nif (_chordLength > 0.000001f) {\n_chord = (_chord / vec3(_chordLength));\n_cut = (dot(_stop, _chord) / max(_turn, 0.0001f));\nif (_cut > _wide) {\n_wide = _cut;\nmAway = _chord;\n}\n}\n}\nreturn (_wide / _halfWidth);\n}\nfn main_1() {\nvar _stepX: vec3<f32>;\nvar _stepY: vec3<f32>;\nvar _seen: vec3<f32>;\nvar _range: f32;\nvar _ray: vec3<f32>;\nvar _stretch: f32;\nvar _away: f32;\nvar _param: i32;\nvar _param1: vec3<f32>;\nvar _coverage: f32;\nvar _param2: f32;\nvar _param3: vec3<f32>;\nvar _candidates: i32;\nvar _param4: i32;\nvar _list: i32;\nvar _k: i32;\nvar _named: vec4<u32>;\nvar _param5: i32;\nvar _word: i32;\nvar _pair: u32;\nvar _local: u32;\nvar _local1: u32;\nvar _local2: u32;\nvar _other: i32;\nvar _local3: u32;\nvar _theirAway: f32;\nvar _param6: i32;\nvar _param7: vec3<f32>;\nvar _theirs: f32;\nvar _param8: f32;\nvar _param9: vec3<f32>;\nvar _dist: f32;\nvar _color: vec3<f32>;\nvar _param10: vec3<f32>;\nvar _param11: f32;\nvar _param12: f32;\nvar _param13: vec3<f32>;\nvar _param14: vec3<f32>;\nvar _phi: bool;\nvar _phi1: bool;\n_stepX = dpdx(vWorldPos_1);\n_stepY = dpdy(vWorldPos_1);\n_seen = (vWorldPos_1 - unnamed.uCameraPos);\n_range = max(length(_seen), 0.000001f);\n_seen = (_seen / vec3(_range));\n_ray = ((unnamed.uSight + (unnamed.uSightX * gl_FragCoord_1[0u])) + (unnamed.uSightY * gl_FragCoord_1[1u]));\n_stretch = max(length(_ray), 0.000001f);\n_ray = (_ray / vec3(_stretch));\ngStepX = (unnamed.uSightX / vec3(_stretch));\ngStepY = (unnamed.uSightY / vec3(_stretch));\nif ((distance(_ray, _seen) * _range) > (2f * (length(_stepX) + length(_stepY)))) {\n_ray = _seen;\ngStepX = (_stepX / vec3(_range));\ngStepY = (_stepY / vec3(_range));\n}\n_param = vSegment_1;\n_param1 = _ray;\nlet _e = measure((&_param), (&_param1));\n_away = _e;\n_param2 = _away;\n_param3 = _ray;\nlet _e1 = covered((&_param2), (&_param3));\n_coverage = _e1;\nif (_coverage <= 0f) {\ndiscard;\n}\nif (unnamed.uStyle[3u] > 0.5f) {\n_param4 = ((vSegment_1 * 2i) + 1i);\nlet _e2 = strokeTexel((&_param4));\n_candidates = bitcast<i32>((_e2.w >> bitcast<u32>(8u)));\n_list = (unnamed.uListsAt + (vSegment_1 * 4i));\n_k = 0i;\nloop {\nif (_k < _candidates) {\n_param5 = (_list + (_k >> bitcast<u32>(3i)));\nlet _e3 = strokeTexel((&_param5));\n_named = _e3;\n_word = ((_k >> bitcast<u32>(1i)) & 3i);\nif (_word == 0i) {\n_local = _named[0u];\n} else {\nif (_word == 1i) {\n_local1 = _named[1u];\n} else {\nif (_word == 2i) {\n_local2 = _named[2u];\n} else {\n_local2 = _named[3u];\n}\n_local1 = _local2;\n}\n_local = _local1;\n}\n_pair = _local;\nif ((_k & 1i) == 0i) {\n_local3 = (_pair & 65535u);\n} else {\n_local3 = (_pair >> bitcast<u32>(16u));\n}\n_other = bitcast<i32>(_local3);\n_param6 = _other;\n_param7 = _ray;\nlet _e4 = measure((&_param6), (&_param7));\n_theirAway = _e4;\n_param8 = _theirAway;\n_param9 = _ray;\nlet _e5 = covered((&_param8), (&_param9));\n_theirs = _e5;\nif (_theirs < _coverage) {\ncontinue;\n}\nlet _e6 = ((_theirs > _coverage) || (_theirAway < _away));\n_phi1 = _e6;\nif !(_e6) {\nlet _e7 = (_theirAway == _away);\n_phi = _e7;\nif _e7 {\n_phi = (_other < vSegment_1);\n}\n_phi1 = _phi;\n}\nif _phi1 {\ndiscard;\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_k = (_k + 1i);\n}\n}\n}\n_dist = distance(vWorldPos_1, unnamed.uCameraPos);\nlet _e8 = vWorldPos_1;\nlet _e9 = unnamed.uCameraPos;\n_param10 = unnamed.uColor;\n_param11 = _dist;\n_param12 = vWorldPos_1[1u];\n_param13 = normalize((_e8 - _e9));\nlet _e10 = throughMedium((&_param10), (&_param11), (&_param12), (&_param13));\n_color = _e10;\n_param14 = _color;\nlet _e11 = applyOutputTransform((&_param14));\noutColor = vec4<f32>(_e11.x, _e11.y, _e11.z, (_coverage * unnamed.uOpacity));\nreturn;\n}\n@fragment \nfn main(@location(1) vWorldPos: vec3<f32>, @builtin(position) gl_FragCoord: vec4<f32>, @location(0) @interpolate(flat) vSegment: i32) -> @location(0) vec4<f32> {\nvWorldPos_1 = vWorldPos;\ngl_FragCoord_1 = gl_FragCoord;\nvSegment_1 = vSegment;\nmain_1();\nreturn outColor;\n}\n";

export const LINE_VERT_WGSL = "struct Uniforms {\nuModel: mat4x4<f32>,\nuCameraPos: vec3<f32>,\nuWidth: f32,\nuMinWidthPerMetre: f32,\nuStyle: vec4<f32>,\nuNormal: vec4<f32>,\nuViewProj: mat4x4<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) @interpolate(flat) member: i32,\n@location(1) member_1: vec3<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\n@group(0) @binding(16) \nvar uStroke_t: texture_2d<u32>;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> gl_VertexIndex_1: i32;\nvar<private> vSegment: i32;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uStroke_s: sampler;\nfn halfWidthAt(_point: ptr<function, vec3<f32>>) -> f32 {\nreturn max(unnamed.uWidth, (distance((*_point), unnamed.uCameraPos) * unnamed.uMinWidthPerMetre));\n}\nfn strokePoint(_texel: ptr<function, vec4<u32>>) -> vec3<f32> {\nlet _e = bitcast<vec3<f32>>((*_texel).xyz);\nreturn (unnamed.uModel * vec4<f32>(_e.x, _e.y, _e.z, 1f)).xyz;\n}\nfn strokeTexel(_at: ptr<function, i32>) -> vec4<u32> {\nlet _e = (*_at);\nreturn textureLoad(uStroke_t, vec2<i32>((_e - (i32(floor((f32(_e) / f32(1024i)))) * 1024i)), ((*_at) / 1024i)), 0i);\n}\nfn main_1() {\nvar _segment: i32;\nvar _corner: i32;\nvar _end: f32;\nvar _side: f32;\nvar _head: vec4<u32>;\nvar _param: i32;\nvar _tail: vec4<u32>;\nvar _param1: i32;\nvar _from_: vec3<f32>;\nvar _param2: vec4<u32>;\nvar _to: vec3<f32>;\nvar _param3: vec4<u32>;\nvar _point: vec3<f32>;\nvar _facing: vec3<f32>;\nvar _away: f32;\nvar _local: vec3<f32>;\nvar _local1: vec3<f32>;\nvar _along: vec3<f32>;\nvar _reach: f32;\nvar _across: vec3<f32>;\nvar _halfWidth: f32;\nvar _param4: vec3<f32>;\nvar _starts: bool;\nvar _stops: bool;\nvar _past: f32;\nvar _local2: f32;\nvar _world: vec3<f32>;\nvar _phi: bool;\nvar _phi1: bool;\n_segment = (gl_VertexIndex_1 / 6i);\nlet _e = gl_VertexIndex_1;\n_corner = (_e - (i32(floor((f32(_e) / f32(6i)))) * 6i));\n_end = select(0f, 1f, (((_corner == 1i) || (_corner == 2i)) || (_corner == 4i)));\n_side = select(-1f, 1f, (((_corner == 2i) || (_corner == 4i)) || (_corner == 5i)));\n_param = (_segment * 2i);\nlet _e1 = strokeTexel((&_param));\n_head = _e1;\n_param1 = ((_segment * 2i) + 1i);\nlet _e2 = strokeTexel((&_param1));\n_tail = _e2;\nvSegment = _segment;\n_param2 = _head;\nlet _e3 = strokePoint((&_param2));\n_from_ = _e3;\n_param3 = _tail;\nlet _e4 = strokePoint((&_param3));\n_to = _e4;\nif ((_tail[3u] & 2u) != 0u) {\nvWorldPos = _from_;\nunnamed_1.gl_Position = vec4<f32>(2f, 2f, 2f, 1f);\nreturn;\n}\n_point = select(_to, _from_, vec3((_end < 0.5f)));\n_facing = (_point - unnamed.uCameraPos);\n_away = length(_facing);\nif (unnamed.uNormal[3u] > 0.5f) {\n_local = unnamed.uNormal.xyz;\n} else {\nif (_away > 0.000001f) {\n_local1 = (_facing / vec3(_away));\n} else {\n_local1 = vec3<f32>(0f, 0f, 1f);\n}\n_local = _local1;\n}\n_facing = _local;\n_along = (_to - _from_);\n_along = (_along - (_facing * dot(_along, _facing)));\n_reach = length(_along);\nif (_reach > 0.000001f) {\n_along = (_along / vec3(_reach));\n} else {\n_along = cross(_facing, select(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3((abs(_facing[1u]) < 0.9f))));\n_along = (_along / vec3(max(length(_along), 0.000001f)));\n}\n_across = cross(_facing, _along);\n_param4 = _point;\nlet _e5 = halfWidthAt((&_param4));\n_halfWidth = _e5;\n_starts = ((_tail[3u] & 1u) == 0u);\n_stops = (_head[3u] == 0u);\n_past = 0f;\nif (_end < 0.5f) {\nlet _e6 = _starts;\n_phi = _e6;\nif _e6 {\n_phi = (unnamed.uStyle[2u] > 0.5f);\n}\nif _phi {\n_past = 1f;\n}\n} else {\nif _stops {\nif (unnamed.uStyle[2u] > 0.5f) {\n_past = 1f;\n}\n} else {\nlet _e7 = (unnamed.uStyle[0u] > 0.5f);\n_phi1 = _e7;\nif _e7 {\n_phi1 = (unnamed.uStyle[0u] < 1.5f);\n}\nif _phi1 {\n_local2 = unnamed.uStyle[1u];\n} else {\n_local2 = 1f;\n}\n_past = _local2;\n}\n}\n_world = ((_point + (_along * ((((_end * 2f) - 1f) * (_past + 0.25f)) * _halfWidth))) + (_across * ((_side * 1.1f) * _halfWidth)));\nvWorldPos = _world;\nlet _e8 = _world;\nunnamed_1.gl_Position = (unnamed.uViewProj * vec4<f32>(_e8.x, _e8.y, _e8.z, 1f));\nreturn;\n}\n@vertex \nfn main(@builtin(vertex_index) gl_VertexIndex: u32) -> VertexOutput {\ngl_VertexIndex_1 = i32(gl_VertexIndex);\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vSegment, vWorldPos, unnamed_1.gl_Position);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const LINE_BINDINGS = {
  "LINE_FRAG": {
    "uniforms": 1,
    "uniformSize": 368,
    "fields": {
      "uModel": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uCameraPos": {
        "offset": 64,
        "size": 12,
        "type": "vec3"
      },
      "uWidth": {
        "offset": 76,
        "size": 4,
        "type": "float"
      },
      "uMinWidthPerMetre": {
        "offset": 80,
        "size": 4,
        "type": "float"
      },
      "uStyle": {
        "offset": 96,
        "size": 16,
        "type": "vec4"
      },
      "uNormal": {
        "offset": 112,
        "size": 16,
        "type": "vec4"
      },
      "uColor": {
        "offset": 128,
        "size": 12,
        "type": "vec3"
      },
      "uOpacity": {
        "offset": 140,
        "size": 4,
        "type": "float"
      },
      "uSoftness": {
        "offset": 144,
        "size": 4,
        "type": "float"
      },
      "uListsAt": {
        "offset": 148,
        "size": 4,
        "type": "int"
      },
      "uSight": {
        "offset": 160,
        "size": 12,
        "type": "vec3"
      },
      "uSightX": {
        "offset": 176,
        "size": 12,
        "type": "vec3"
      },
      "uSightY": {
        "offset": 192,
        "size": 12,
        "type": "vec3"
      },
      "uFogColor": {
        "offset": 208,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 224,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 240,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 256,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwater": {
        "offset": 272,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterRise": {
        "offset": 288,
        "size": 16,
        "type": "vec4"
      },
      "uFogLayer2": {
        "offset": 304,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 320,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 336,
        "size": 16,
        "type": "vec4"
      },
      "uOutputTransform": {
        "offset": 352,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 356,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uStroke": {
        "texture": 32,
        "sampler": 33,
        "type": "usampler2D"
      }
    }
  },
  "LINE_VERT": {
    "uniforms": 0,
    "uniformSize": 192,
    "fields": {
      "uModel": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uCameraPos": {
        "offset": 64,
        "size": 12,
        "type": "vec3"
      },
      "uWidth": {
        "offset": 76,
        "size": 4,
        "type": "float"
      },
      "uMinWidthPerMetre": {
        "offset": 80,
        "size": 4,
        "type": "float"
      },
      "uStyle": {
        "offset": 96,
        "size": 16,
        "type": "vec4"
      },
      "uNormal": {
        "offset": 112,
        "size": 16,
        "type": "vec4"
      },
      "uViewProj": {
        "offset": 128,
        "size": 64,
        "type": "mat4"
      }
    },
    "textures": {
      "uStroke": {
        "texture": 16,
        "sampler": 17,
        "type": "usampler2D"
      }
    }
  }
} as const;
