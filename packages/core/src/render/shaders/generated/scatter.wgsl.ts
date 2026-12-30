/*
 * Generated from ../scatter.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const SCATTER_DEPTH_VERT_WGSL = "struct Uniforms {\nuLightViewProj: mat4x4<f32>,\nuWindDirection: vec2<f32>,\nuWindSpeed: f32,\nuWindGust: f32,\nuWindTime: f32,\nuWindSpatialPhase: vec2<f32>,\nuWindPlaces: array<vec4<f32>, 17>,\nuTrample: array<vec4<f32>, 8>,\nuTrampleRadius: f32,\nuTrampleDepth: f32,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aInstancePos_1: vec3<f32>;\nvar<private> aScaleYaw_1: vec2<f32>;\nvar<private> aWindResponse_1: vec3<f32>;\nvar<private> vLightPosition: vec4<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nfn windShare(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _head: vec4<f32>;\nvar _share: f32;\nvar _q: vec2<f32>;\nvar _count: i32;\nvar _i: i32;\nvar _a: vec4<f32>;\nvar _b: vec4<f32>;\nvar _d: vec2<f32>;\nvar _from_: vec2<f32>;\nvar _along: f32;\nvar _across: f32;\nvar _wide: f32;\nvar _deep: f32;\nvar _high: f32;\nvar _behind: f32;\n_head = unnamed.uWindPlaces[0i];\n_share = 1f;\nif (_head[2u] > 0f) {\n_q = ((*_at).xz - _head.xy);\n_share = (_share + (_head[2u] * ((0.6f * sin((((_q[0u] * 0.11f) + (_q[1u] * 0.047f)) + (1.3f * sin(((_q[1u] * 0.083f) - (_q[0u] * 0.031f))))))) + (0.4f * sin((((_q[1u] * 0.19f) - (_q[0u] * 0.067f)) + 2.1f))))));\n}\n_count = i32((_head[3u] + 0.5f));\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= _count) {\nbreak;\n}\n_a = (unnamed.uWindPlaces[(1i + (_i * 2i))]);\n_b = (unnamed.uWindPlaces[(2i + (_i * 2i))]);\n_d = unnamed.uWindDirection;\n_from_ = ((*_at).xz - _a.xy);\n_along = dot(_from_, _d);\n_across = abs(((_from_[0u] * _d[1u]) - (_from_[1u] * _d[0u])));\n_wide = ((_a[2u] * abs(_d[1u])) + (_a[3u] * abs(_d[0u])));\n_deep = ((_a[2u] * abs(_d[0u])) + (_a[3u] * abs(_d[1u])));\n_high = max((_b[0u] - _b[1u]), 0.01f);\n_behind = max((_along - _deep), 0f);\n_share = (_share * (1f - ((((_b[2u] * smoothstep((-(_deep) - 0.5f), (-(_deep) + 0.5f), _along)) * (1f - smoothstep((_high * 2f), (_high * 12f), _behind))) * (1f - smoothstep((_wide * 0.85f), ((_wide + 0.3f) + (0.12f * _behind)), _across))) * (1f - smoothstep((_b[0u] - (_high * 0.15f)), ((_b[0u] + (_high * 0.2f)) + (0.05f * _behind)), (*_at)[1u])))));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn max(_share, 0f);\n}\nfn scatterOffset(_position: ptr<function, vec3<f32>>, _instancePos: ptr<function, vec3<f32>>, _scaleYaw: ptr<function, vec2<f32>>, _windResponse: ptr<function, vec3<f32>>, _yawTrig: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _s: f32;\nvar _c: f32;\nvar _local: vec3<f32>;\nvar _rotated: vec3<f32>;\nvar _phase: f32;\nvar _rooted: f32;\nvar _bend: f32;\nvar _param: vec3<f32>;\nvar _pressed: f32;\nvar _away: vec2<f32>;\nvar _i: i32;\nvar _p: vec4<f32>;\nvar _offset: vec3<f32>;\nvar _dist: f32;\nvar _fade: f32;\nvar _strength: f32;\nvar _local1: vec2<f32>;\nvar _take: f32;\n_s = (*_yawTrig)[0u];\n_c = (*_yawTrig)[1u];\n_local = ((*_position) * (*_scaleYaw)[0u]);\n_rotated = vec3<f32>(((_local[0u] * _c) + (_local[2u] * _s)), _local[1u], ((-(_local[0u]) * _s) + (_local[2u] * _c)));\n_phase = ((dot((*_instancePos).xz, unnamed.uWindSpatialPhase) + unnamed.uWindTime) + (*_windResponse)[2u]);\n_rooted = clamp((_rotated[1u] * (*_windResponse)[0u]), 0f, 1f);\nlet _e = unnamed.uWindSpeed;\nlet _e1 = unnamed.uWindGust;\nlet _e2 = (*_windResponse)[1u];\n_param = ((*_instancePos) + vec3<f32>(0f, _rotated[1u], 0f));\nlet _e3 = windShare((&_param));\n_bend = (((((_e + (_e1 * _e2)) * _e3) * sin(_phase)) * _rooted) * _rooted);\nlet _e4 = (_rotated.xz + (unnamed.uWindDirection * _bend));\n_rotated = vec3<f32>(_e4.x, _rotated.y, _e4.y);\n_pressed = 0f;\n_away = vec2<f32>(0f, 0f);\n_i = 0i;\nloop {\nif (_i < 8i) {\n_p = unnamed.uTrample[_i];\nif (_p[3u] <= 0f) {\ncontinue;\n}\n_offset = ((*_instancePos) - _p.xyz);\n_dist = length(_offset);\nif (_dist >= unnamed.uTrampleRadius) {\ncontinue;\n}\n_fade = (1f - (_dist / unnamed.uTrampleRadius));\n_strength = ((_p[3u] * _fade) * _fade);\nif (_strength <= _pressed) {\ncontinue;\n}\n_pressed = _strength;\nif (_dist > 0.0001f) {\n_local1 = (_offset.xz / vec2(_dist));\n} else {\n_local1 = vec2<f32>(0f, 0f);\n}\n_away = _local1;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nif (_pressed > 0f) {\n_take = (_pressed * unnamed.uTrampleDepth);\n_rotated[1u] = (_rotated[1u] * (1f - _take));\nlet _e5 = (_rotated.xz + (((_away * _take) * _rotated[1u]) * 1.4f));\n_rotated = vec3<f32>(_e5.x, _rotated.y, _e5.y);\n}\nreturn _rotated;\n}\nfn scatterYaw(_yaw: ptr<function, f32>) -> vec2<f32> {\nreturn vec2<f32>(sin((*_yaw)), cos((*_yaw)));\n}\nfn main_1() {\nvar _rotated: vec3<f32>;\nvar _param: f32;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec2<f32>;\n_param = aScaleYaw_1[1u];\nlet _e = scatterYaw((&_param));\n_param1 = aPosition_1;\n_param2 = aInstancePos_1;\n_param3 = aScaleYaw_1;\n_param4 = aWindResponse_1;\n_param5 = _e;\nlet _e1 = scatterOffset((&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\n_rotated = _e1;\nlet _e2 = (aInstancePos_1 + _rotated);\nvLightPosition = (unnamed.uLightViewProj * vec4<f32>(_e2.x, _e2.y, _e2.z, 1f));\nunnamed_1.gl_Position = vLightPosition;\nreturn;\n}\n@vertex \nfn main(@location(0) aPosition: vec3<f32>, @location(3) aInstancePos: vec3<f32>, @location(4) aScaleYaw: vec2<f32>, @location(6) aWindResponse: vec3<f32>) -> VertexOutput {\naPosition_1 = aPosition;\naInstancePos_1 = aInstancePos;\naScaleYaw_1 = aScaleYaw;\naWindResponse_1 = aWindResponse;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vLightPosition, unnamed_1.gl_Position);\n}\n";

export const SCATTER_FRAG_WGSL = "struct Uniforms {\nuDirectionalDir: vec3<f32>,\nuDirectionalColor: vec3<f32>,\nuAmbient: vec3<f32>,\nuCameraPos: vec3<f32>,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> vSun_1: f32;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> outColor: vec4<f32>;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn mediumGlow(_dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _about: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _span: f32;\nvar _perMetre: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _hidden: f32;\nvar _lobe: f32;\nvar _param5: f32;\nvar _phi: bool;\nif (max(max(unnamed.uFogGlow[0u], unnamed.uFogGlow[1u]), unnamed.uFogGlow[2u]) <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nif (unnamed.uFogGlowDir[3u] < 0f) {\n_about = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e = unnamed.uFogGlow;\nlet _e1 = _about;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e2 = waterFog((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e3 = inWater((&_param2));\nreturn (_e.xyz * ((_e1 * _e2) * _e3));\n}\nif (unnamed.uFogRange[2u] == 1f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nlet _e4 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e4;\nif _e4 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_span = ((*_dist) - min(unnamed.uFogRange[0u], (*_dist)));\nif (_span <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e5 = hazeDepth((&_param3), (&_param4));\n_perMetre = (_e5 / _span);\n_hidden = (1f - exp((-(_perMetre) * max((_span - unnamed.uFogGlowDir[3u]), 0f))));\n_lobe = pow(clamp(dot((*_toPoint), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u]);\nlet _e6 = unnamed.uFogGlow;\nlet _e7 = _lobe;\nlet _e8 = _hidden;\n_param5 = (*_toPoint)[1u];\nlet _e9 = inWater((&_param5));\nreturn (_e6.xyz * ((_e7 * _e8) * (1f - _e9)));\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn mediumColorAt(_up: ptr<function, f32>) -> vec3<f32> {\nvar _water: vec3<f32>;\nvar _param: f32;\n_water = unnamed.uUnderwaterColor;\nif (unnamed.uUnderwaterRise[3u] >= 0f) {\n_water = (_water * exp((unnamed.uUnderwaterRise.xyz * (*_up))));\n}\nlet _e = unnamed.uFogColor;\nlet _e1 = _water;\n_param = (*_up);\nlet _e2 = inWater((&_param));\nreturn mix(_e, _e1, vec3(_e2));\n}\nfn waterTakes(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nif (unnamed.uUnderwaterRise[3u] < 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e = unnamed.uUnderwater;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), exp((-(_e.yzw) * _e1)), vec3(_e3));\n}\nfn throughMedium(_lit: ptr<function, vec3<f32>>, _dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: vec3<f32>;\nlet _e = (*_lit);\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = waterTakes((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e2 = mediumColorAt((&_param2));\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e3 = mediumFog((&_param3), (&_param4));\n_param5 = (*_dist);\n_param6 = (*_pointY);\n_param7 = (*_toPoint);\nlet _e4 = mediumGlow((&_param5), (&_param6), (&_param7));\nreturn (mix((_e * _e1), _e2, vec3(_e3)) + _e4);\n}\nfn main_1() {\nvar _n: vec3<f32>;\nvar _ndl: f32;\nvar _lit: vec3<f32>;\nvar _dist: f32;\nvar _seen: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\n_n = normalize(vNormal_1);\n_ndl = abs(dot(_n, unnamed.uDirectionalDir));\n_lit = (vColor_1 * (unnamed.uAmbient + (unnamed.uDirectionalColor * (_ndl * vSun_1))));\n_dist = distance(vWorldPos_1, unnamed.uCameraPos);\nlet _e = vWorldPos_1;\nlet _e1 = unnamed.uCameraPos;\n_param = _lit;\n_param1 = _dist;\n_param2 = vWorldPos_1[1u];\n_param3 = normalize((_e - _e1));\nlet _e2 = throughMedium((&_param), (&_param1), (&_param2), (&_param3));\n_seen = _e2;\n_param4 = _seen;\nlet _e3 = applyOutputTransform((&_param4));\noutColor = vec4<f32>(_e3.x, _e3.y, _e3.z, 1f);\nreturn;\n}\n@fragment \nfn main(@location(1) vNormal: vec3<f32>, @location(0) vColor: vec3<f32>, @location(3) vSun: f32, @location(2) vWorldPos: vec3<f32>) -> @location(0) vec4<f32> {\nvNormal_1 = vNormal;\nvColor_1 = vColor;\nvSun_1 = vSun;\nvWorldPos_1 = vWorldPos;\nmain_1();\nreturn outColor;\n}\n";

export const SCATTER_VERT_WGSL = "struct Uniforms {\nuViewProj: mat4x4<f32>,\nuWindDirection: vec2<f32>,\nuWindSpeed: f32,\nuWindGust: f32,\nuWindTime: f32,\nuWindSpatialPhase: vec2<f32>,\nuWindPlaces: array<vec4<f32>, 17>,\nuTrample: array<vec4<f32>, 8>,\nuTrampleRadius: f32,\nuTrampleDepth: f32,\nuSunShadeMatrix: mat4x4<f32>,\nuSunShadeMoving: mat4x4<f32>,\nuSunShade: vec4<f32>,\nuSunShadeReach: vec2<f32>,\nuSunShadeLayers: i32,\nuSnow: f32,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec3<f32>,\n@location(1) member_1: vec3<f32>,\n@location(2) member_2: vec3<f32>,\n@location(3) member_3: f32,\n@builtin(position) gl_Position: vec4<f32>,\n}\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(16) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(17) \nvar uShared_shadow_s: sampler;\nvar<private> aScaleYaw_1: vec2<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aInstancePos_1: vec3<f32>;\nvar<private> aWindResponse_1: vec3<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> aTint_1: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vSun: f32;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nfn sunShadeTap(_texel: ptr<function, vec2<f32>>, _layer: ptr<function, f32>, _depth: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _stored: f32;\nvar _behind: f32;\nlet _e = (((*_texel) + vec2(0.5f)) / vec2(unnamed.uSunShade[1u]));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_stored = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\n_behind = (((*_depth) - _stored) * (*_span));\nif (_behind <= 0.14f) {\nreturn 1f;\n}\nreturn smoothstep(unnamed.uSunShadeReach[0u], unnamed.uSunShadeReach[1u], _behind);\n}\nfn sunShadeLayer(_p: ptr<function, vec3<f32>>, _layer: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _cell: vec2<f32>;\nvar _low: vec2<f32>;\nvar _part: vec2<f32>;\nvar _near: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _far: f32;\nvar _param8: vec2<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;\nvar _param12: vec2<f32>;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\n_cell = (((*_p).xy * unnamed.uSunShade[1u]) - vec2(0.5f));\n_low = floor(_cell);\n_part = (_cell - _low);\n_param = _low;\n_param1 = (*_layer);\n_param2 = (*_p)[2u];\n_param3 = (*_span);\nlet _e = sunShadeTap((&_param), (&_param1), (&_param2), (&_param3));\n_param4 = (_low + vec2<f32>(1f, 0f));\n_param5 = (*_layer);\n_param6 = (*_p)[2u];\n_param7 = (*_span);\nlet _e1 = sunShadeTap((&_param4), (&_param5), (&_param6), (&_param7));\n_near = mix(_e, _e1, _part[0u]);\n_param8 = (_low + vec2<f32>(0f, 1f));\n_param9 = (*_layer);\n_param10 = (*_p)[2u];\n_param11 = (*_span);\nlet _e2 = sunShadeTap((&_param8), (&_param9), (&_param10), (&_param11));\n_param12 = (_low + vec2<f32>(1f, 1f));\n_param13 = (*_layer);\n_param14 = (*_p)[2u];\n_param15 = (*_span);\nlet _e3 = sunShadeTap((&_param12), (&_param13), (&_param14), (&_param15));\n_far = mix(_e2, _e3, _part[0u]);\nreturn mix(_near, _far, _part[1u]);\n}\nfn sunShadeInside(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _fromCentre: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_p)[2u] > 1f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_p)[0u] < 0f);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = ((*_p)[0u] > 1f);\n}\nlet _e2 = _phi1;\n_phi2 = _e2;\nif !(_e2) {\n_phi2 = ((*_p)[1u] < 0f);\n}\nlet _e3 = _phi2;\n_phi3 = _e3;\nif !(_e3) {\n_phi3 = ((*_p)[1u] > 1f);\n}\nif _phi3 {\nreturn 0f;\n}\n_fromCentre = (abs(((*_p).xy - vec2(0.5f))) * 2f);\nreturn ((1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u]))) * (1f - smoothstep(0.9f, 1f, (*_p)[2u])));\n}\nfn sunShade(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _still: vec4<f32>;\nvar _p: vec3<f32>;\nvar _inside: f32;\nvar _param: vec3<f32>;\nvar _lit: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _moving: vec4<f32>;\nvar _m: vec3<f32>;\nvar _round_: f32;\nvar _param7: vec3<f32>;\nvar _near: f32;\nvar _own: f32;\nvar _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _local: f32;\nif (unnamed.uSunShade[0u] <= 0f) {\nreturn 1f;\n}\nlet _e = (*_at);\n_still = (unnamed.uSunShadeMatrix * vec4<f32>(_e.x, _e.y, _e.z, 1f));\n_p = (((_still.xyz / vec3(_still[3u])) * 0.5f) + vec3(0.5f));\n_param = _p;\nlet _e1 = sunShadeInside((&_param));\n_inside = _e1;\nif (_inside <= 0f) {\nreturn 1f;\n}\n_param1 = _p;\n_param2 = 0f;\n_param3 = unnamed.uSunShade[2u];\nlet _e2 = sunShadeLayer((&_param1), (&_param2), (&_param3));\n_lit = _e2;\nif ((unnamed.uSunShadeLayers & 1i) != 0i) {\n_param4 = _p;\n_param5 = 2f;\n_param6 = unnamed.uSunShade[2u];\nlet _e3 = sunShadeLayer((&_param4), (&_param5), (&_param6));\n_lit = (_lit * _e3);\n}\nif ((unnamed.uSunShadeLayers & 2i) != 0i) {\nlet _e4 = (*_at);\n_moving = (unnamed.uSunShadeMoving * vec4<f32>(_e4.x, _e4.y, _e4.z, 1f));\n_m = (((_moving.xyz / vec3(_moving[3u])) * 0.5f) + vec3(0.5f));\n_param7 = _m;\nlet _e5 = sunShadeInside((&_param7));\n_round_ = _e5;\nif (_round_ > 0f) {\n_near = select(0f, _round_, ((unnamed.uSunShadeLayers & 4i) != 0i));\n_param8 = _m;\n_param9 = 1f;\n_param10 = unnamed.uSunShade[3u];\nlet _e6 = sunShadeLayer((&_param8), (&_param9), (&_param10));\n_own = _e6;\nif (_near > 0f) {\n_local = mix(_lit, _own, _near);\n} else {\n_local = (_lit * mix(1f, _own, _round_));\n}\n_lit = _local;\n}\n}\nreturn mix(1f, _lit, (unnamed.uSunShade[0u] * _inside));\n}\nfn windShare(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _head: vec4<f32>;\nvar _share: f32;\nvar _q: vec2<f32>;\nvar _count: i32;\nvar _i: i32;\nvar _a: vec4<f32>;\nvar _b: vec4<f32>;\nvar _d: vec2<f32>;\nvar _from_: vec2<f32>;\nvar _along: f32;\nvar _across: f32;\nvar _wide: f32;\nvar _deep: f32;\nvar _high: f32;\nvar _behind: f32;\n_head = unnamed.uWindPlaces[0i];\n_share = 1f;\nif (_head[2u] > 0f) {\n_q = ((*_at).xz - _head.xy);\n_share = (_share + (_head[2u] * ((0.6f * sin((((_q[0u] * 0.11f) + (_q[1u] * 0.047f)) + (1.3f * sin(((_q[1u] * 0.083f) - (_q[0u] * 0.031f))))))) + (0.4f * sin((((_q[1u] * 0.19f) - (_q[0u] * 0.067f)) + 2.1f))))));\n}\n_count = i32((_head[3u] + 0.5f));\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= _count) {\nbreak;\n}\n_a = (unnamed.uWindPlaces[(1i + (_i * 2i))]);\n_b = (unnamed.uWindPlaces[(2i + (_i * 2i))]);\n_d = unnamed.uWindDirection;\n_from_ = ((*_at).xz - _a.xy);\n_along = dot(_from_, _d);\n_across = abs(((_from_[0u] * _d[1u]) - (_from_[1u] * _d[0u])));\n_wide = ((_a[2u] * abs(_d[1u])) + (_a[3u] * abs(_d[0u])));\n_deep = ((_a[2u] * abs(_d[0u])) + (_a[3u] * abs(_d[1u])));\n_high = max((_b[0u] - _b[1u]), 0.01f);\n_behind = max((_along - _deep), 0f);\n_share = (_share * (1f - ((((_b[2u] * smoothstep((-(_deep) - 0.5f), (-(_deep) + 0.5f), _along)) * (1f - smoothstep((_high * 2f), (_high * 12f), _behind))) * (1f - smoothstep((_wide * 0.85f), ((_wide + 0.3f) + (0.12f * _behind)), _across))) * (1f - smoothstep((_b[0u] - (_high * 0.15f)), ((_b[0u] + (_high * 0.2f)) + (0.05f * _behind)), (*_at)[1u])))));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn max(_share, 0f);\n}\nfn scatterOffset(_position: ptr<function, vec3<f32>>, _instancePos: ptr<function, vec3<f32>>, _scaleYaw: ptr<function, vec2<f32>>, _windResponse: ptr<function, vec3<f32>>, _yawTrig: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _s: f32;\nvar _c: f32;\nvar _local: vec3<f32>;\nvar _rotated: vec3<f32>;\nvar _phase: f32;\nvar _rooted: f32;\nvar _bend: f32;\nvar _param: vec3<f32>;\nvar _pressed: f32;\nvar _away: vec2<f32>;\nvar _i: i32;\nvar _p: vec4<f32>;\nvar _offset: vec3<f32>;\nvar _dist: f32;\nvar _fade: f32;\nvar _strength: f32;\nvar _local1: vec2<f32>;\nvar _take: f32;\n_s = (*_yawTrig)[0u];\n_c = (*_yawTrig)[1u];\n_local = ((*_position) * (*_scaleYaw)[0u]);\n_rotated = vec3<f32>(((_local[0u] * _c) + (_local[2u] * _s)), _local[1u], ((-(_local[0u]) * _s) + (_local[2u] * _c)));\n_phase = ((dot((*_instancePos).xz, unnamed.uWindSpatialPhase) + unnamed.uWindTime) + (*_windResponse)[2u]);\n_rooted = clamp((_rotated[1u] * (*_windResponse)[0u]), 0f, 1f);\nlet _e = unnamed.uWindSpeed;\nlet _e1 = unnamed.uWindGust;\nlet _e2 = (*_windResponse)[1u];\n_param = ((*_instancePos) + vec3<f32>(0f, _rotated[1u], 0f));\nlet _e3 = windShare((&_param));\n_bend = (((((_e + (_e1 * _e2)) * _e3) * sin(_phase)) * _rooted) * _rooted);\nlet _e4 = (_rotated.xz + (unnamed.uWindDirection * _bend));\n_rotated = vec3<f32>(_e4.x, _rotated.y, _e4.y);\n_pressed = 0f;\n_away = vec2<f32>(0f, 0f);\n_i = 0i;\nloop {\nif (_i < 8i) {\n_p = unnamed.uTrample[_i];\nif (_p[3u] <= 0f) {\ncontinue;\n}\n_offset = ((*_instancePos) - _p.xyz);\n_dist = length(_offset);\nif (_dist >= unnamed.uTrampleRadius) {\ncontinue;\n}\n_fade = (1f - (_dist / unnamed.uTrampleRadius));\n_strength = ((_p[3u] * _fade) * _fade);\nif (_strength <= _pressed) {\ncontinue;\n}\n_pressed = _strength;\nif (_dist > 0.0001f) {\n_local1 = (_offset.xz / vec2(_dist));\n} else {\n_local1 = vec2<f32>(0f, 0f);\n}\n_away = _local1;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nif (_pressed > 0f) {\n_take = (_pressed * unnamed.uTrampleDepth);\n_rotated[1u] = (_rotated[1u] * (1f - _take));\nlet _e5 = (_rotated.xz + (((_away * _take) * _rotated[1u]) * 1.4f));\n_rotated = vec3<f32>(_e5.x, _rotated.y, _e5.y);\n}\nreturn _rotated;\n}\nfn scatterYaw(_yaw: ptr<function, f32>) -> vec2<f32> {\nreturn vec2<f32>(sin((*_yaw)), cos((*_yaw)));\n}\nfn main_1() {\nvar _yawTrig: vec2<f32>;\nvar _param: f32;\nvar _rotated: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec2<f32>;\nvar _world: vec3<f32>;\nvar _s: f32;\nvar _c: f32;\nvar _bare: f32;\nvar _param6: vec3<f32>;\n_param = aScaleYaw_1[1u];\nlet _e = scatterYaw((&_param));\n_yawTrig = _e;\n_param1 = aPosition_1;\n_param2 = aInstancePos_1;\n_param3 = aScaleYaw_1;\n_param4 = aWindResponse_1;\n_param5 = _yawTrig;\nlet _e1 = scatterOffset((&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\n_rotated = _e1;\n_world = (aInstancePos_1 + _rotated);\n_s = _yawTrig[0u];\n_c = _yawTrig[1u];\nvColor = (aColor_1 * aTint_1);\nif (unnamed.uSnow > 0f) {\n_bare = fract((sin(dot(aInstancePos_1.xz, vec2<f32>(12.9898f, 78.233f))) * 43758.547f));\nvColor = mix(vColor, vec3<f32>(0.8f, 0.84f, 0.9f), vec3((smoothstep((_bare - 0.1f), (_bare + 0.3f), (unnamed.uSnow * 1.05f)) * 0.94f)));\n}\nvNormal = vec3<f32>(((aNormal_1[0u] * _c) + (aNormal_1[2u] * _s)), aNormal_1[1u], ((-(aNormal_1[0u]) * _s) + (aNormal_1[2u] * _c)));\nvWorldPos = _world;\n_param6 = _world;\nlet _e2 = sunShade((&_param6));\nvSun = _e2;\nlet _e3 = _world;\nunnamed_1.gl_Position = (unnamed.uViewProj * vec4<f32>(_e3.x, _e3.y, _e3.z, 1f));\nreturn;\n}\n@vertex \nfn main(@location(4) aScaleYaw: vec2<f32>, @location(0) aPosition: vec3<f32>, @location(3) aInstancePos: vec3<f32>, @location(6) aWindResponse: vec3<f32>, @location(2) aColor: vec3<f32>, @location(5) aTint: vec3<f32>, @location(1) aNormal: vec3<f32>) -> VertexOutput {\naScaleYaw_1 = aScaleYaw;\naPosition_1 = aPosition;\naInstancePos_1 = aInstancePos;\naWindResponse_1 = aWindResponse;\naColor_1 = aColor;\naTint_1 = aTint;\naNormal_1 = aNormal;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vColor, vNormal, vWorldPos, vSun, unnamed_1.gl_Position);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const SCATTER_BINDINGS = {
  "SCATTER_DEPTH_VERT": {
    "uniforms": 0,
    "uniformSize": 512,
    "fields": {
      "uLightViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uWindDirection": {
        "offset": 64,
        "size": 8,
        "type": "vec2"
      },
      "uWindSpeed": {
        "offset": 72,
        "size": 4,
        "type": "float"
      },
      "uWindGust": {
        "offset": 76,
        "size": 4,
        "type": "float"
      },
      "uWindTime": {
        "offset": 80,
        "size": 4,
        "type": "float"
      },
      "uWindSpatialPhase": {
        "offset": 88,
        "size": 8,
        "type": "vec2"
      },
      "uWindPlaces": {
        "offset": 96,
        "size": 272,
        "type": "vec4",
        "length": 17,
        "stride": 16
      },
      "uTrample": {
        "offset": 368,
        "size": 128,
        "type": "vec4",
        "length": 8,
        "stride": 16
      },
      "uTrampleRadius": {
        "offset": 496,
        "size": 4,
        "type": "float"
      },
      "uTrampleDepth": {
        "offset": 500,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {}
  },
  "SCATTER_FRAG": {
    "uniforms": 1,
    "uniformSize": 224,
    "fields": {
      "uDirectionalDir": {
        "offset": 0,
        "size": 12,
        "type": "vec3"
      },
      "uDirectionalColor": {
        "offset": 16,
        "size": 12,
        "type": "vec3"
      },
      "uAmbient": {
        "offset": 32,
        "size": 12,
        "type": "vec3"
      },
      "uCameraPos": {
        "offset": 48,
        "size": 12,
        "type": "vec3"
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
      "uOutputTransform": {
        "offset": 208,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 212,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {}
  },
  "SCATTER_VERT": {
    "uniforms": 0,
    "uniformSize": 672,
    "fields": {
      "uViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uWindDirection": {
        "offset": 64,
        "size": 8,
        "type": "vec2"
      },
      "uWindSpeed": {
        "offset": 72,
        "size": 4,
        "type": "float"
      },
      "uWindGust": {
        "offset": 76,
        "size": 4,
        "type": "float"
      },
      "uWindTime": {
        "offset": 80,
        "size": 4,
        "type": "float"
      },
      "uWindSpatialPhase": {
        "offset": 88,
        "size": 8,
        "type": "vec2"
      },
      "uWindPlaces": {
        "offset": 96,
        "size": 272,
        "type": "vec4",
        "length": 17,
        "stride": 16
      },
      "uTrample": {
        "offset": 368,
        "size": 128,
        "type": "vec4",
        "length": 8,
        "stride": 16
      },
      "uTrampleRadius": {
        "offset": 496,
        "size": 4,
        "type": "float"
      },
      "uTrampleDepth": {
        "offset": 500,
        "size": 4,
        "type": "float"
      },
      "uSunShadeMatrix": {
        "offset": 512,
        "size": 64,
        "type": "mat4"
      },
      "uSunShadeMoving": {
        "offset": 576,
        "size": 64,
        "type": "mat4"
      },
      "uSunShade": {
        "offset": 640,
        "size": 16,
        "type": "vec4"
      },
      "uSunShadeReach": {
        "offset": 656,
        "size": 8,
        "type": "vec2"
      },
      "uSunShadeLayers": {
        "offset": 664,
        "size": 4,
        "type": "int"
      },
      "uSnow": {
        "offset": 668,
        "size": 4,
        "type": "float"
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
