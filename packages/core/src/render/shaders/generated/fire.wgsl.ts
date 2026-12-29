/*
 * Generated from ../fire.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const FIRE_FRAG_WGSL = "struct Uniforms {\nuTime: f32,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuNoiseOctaves: i32,\nuClipPlane: vec4<f32>,\nuClipEnabled: i32,\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> vUv_1: vec2<f32>;\nvar<private> vSeed_1: f32;\nvar<private> vDistance_1: f32;\nvar<private> outColor: vec4<f32>;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn mediumColorAt(_up: ptr<function, f32>) -> vec3<f32> {\nvar _water: vec3<f32>;\nvar _param: f32;\n_water = unnamed.uUnderwaterColor;\nif (unnamed.uUnderwaterRise[3u] >= 0f) {\n_water = (_water * exp((unnamed.uUnderwaterRise.xyz * (*_up))));\n}\nlet _e = unnamed.uFogColor;\nlet _e1 = _water;\n_param = (*_up);\nlet _e2 = inWater((&_param));\nreturn mix(_e, _e1, vec3(_e2));\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterTakes(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nif (unnamed.uUnderwaterRise[3u] < 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e = unnamed.uUnderwater;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), exp((-(_e.yzw) * _e1)), vec3(_e3));\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn hash21(_p: ptr<function, vec2<f32>>) -> f32 {\nreturn fract((sin(dot((*_p), vec2<f32>(127.1f, 311.7f))) * 43758.547f));\n}\nfn valueNoise(_p: ptr<function, vec2<f32>>) -> f32 {\nvar _i: vec2<f32>;\nvar _f: vec2<f32>;\nvar _u: vec2<f32>;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;\nvar _param3: vec2<f32>;\n_i = floor((*_p));\n_f = fract((*_p));\n_u = ((_f * _f) * (vec2(3f) - (_f * 2f)));\n_param = _i;\nlet _e = hash21((&_param));\n_param1 = (_i + vec2<f32>(1f, 0f));\nlet _e1 = hash21((&_param1));\nlet _e2 = _u[0u];\n_param2 = (_i + vec2<f32>(0f, 1f));\nlet _e3 = hash21((&_param2));\n_param3 = (_i + vec2<f32>(1f, 1f));\nlet _e4 = hash21((&_param3));\nreturn mix(mix(_e, _e1, _e2), mix(_e3, _e4, _u[0u]), _u[1u]);\n}\nfn turbulence(_p: ptr<function, vec2<f32>>, _t: ptr<function, f32>) -> f32 {\nvar _v: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;\n_param = (((*_p) * 3f) + vec2<f32>(0f, (-((*_t)) * 1.9f)));\nlet _e = valueNoise((&_param));\n_v = (_e * 0.55f);\nif (unnamed.uNoiseOctaves == 1i) {\nreturn (_v / 0.55f);\n}\n_param1 = (((*_p) * 6.5f) + vec2<f32>(((*_t) * 0.3f), (-((*_t)) * 3.1f)));\nlet _e1 = valueNoise((&_param1));\n_v = (_v + (_e1 * 0.28f));\nif (unnamed.uNoiseOctaves == 2i) {\nreturn (_v / 0.83f);\n}\nlet _e2 = _v;\n_param2 = (((*_p) * 13f) + vec2<f32>((-((*_t)) * 0.2f), (-((*_t)) * 4.6f)));\nlet _e3 = valueNoise((&_param2));\nreturn (_e2 + (_e3 * 0.17f));\n}\nfn main_1() {\nvar _uv: vec2<f32>;\nvar _t: f32;\nvar _sides: f32;\nvar _taper: f32;\nvar _sway: f32;\nvar _param: vec2<f32>;\nvar _p: vec2<f32>;\nvar _n: f32;\nvar _param1: vec2<f32>;\nvar _param2: f32;\nvar _body: f32;\nvar _heat: f32;\nvar _col: vec3<f32>;\nvar _alpha: f32;\nvar _fog: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: vec3<f32>;\nvar _phi: bool;\nlet _e = (unnamed.uClipEnabled != 0i);\n_phi = _e;\nif _e {\nlet _e1 = vWorldPos_1;\n_phi = (dot(vec4<f32>(_e1.x, _e1.y, _e1.z, 1f), unnamed.uClipPlane) < 0f);\n}\nif _phi {\ndiscard;\n}\n_uv = vUv_1;\n_t = (unnamed.uTime + (vSeed_1 * 37f));\n_sides = (1f - (abs((_uv[0u] - 0.5f)) * 2f));\n_taper = (_sides * (1f - (_uv[1u] * 0.72f)));\nif (_taper <= 0f) {\ndiscard;\n}\n_param = vec2<f32>((_t * 0.55f), (vSeed_1 * 11f));\nlet _e2 = valueNoise((&_param));\n_sway = (((_e2 - 0.5f) * 0.34f) * _uv[1u]);\n_p = vec2<f32>((_uv[0u] + _sway), _uv[1u]);\n_param1 = _p;\n_param2 = _t;\nlet _e3 = turbulence((&_param1), (&_param2));\n_n = _e3;\n_body = (((_n * _taper) * 1.9f) - (_uv[1u] * 0.55f));\nif (_body <= 0.02f) {\ndiscard;\n}\n_heat = clamp((_body * 1.5f), 0f, 1f);\n_col = mix(vec3<f32>(0.62f, 0.06f, 0.02f), vec3<f32>(1f, 0.45f, 0.06f), vec3(smoothstep(0f, 0.45f, _heat)));\n_col = mix(_col, vec3<f32>(1f, 0.85f, 0.35f), vec3(smoothstep(0.45f, 0.75f, _heat)));\n_col = mix(_col, vec3<f32>(1f, 0.98f, 0.88f), vec3(smoothstep(0.78f, 1f, _heat)));\n_alpha = (clamp((_body * 2.2f), 0f, 1f) * (1f - smoothstep(0.72f, 1f, _uv[1u])));\n_param3 = vDistance_1;\n_param4 = vWorldPos_1[1u];\nlet _e4 = mediumFog((&_param3), (&_param4));\n_fog = _e4;\nlet _e5 = _col;\n_param5 = vDistance_1;\n_param6 = vWorldPos_1[1u];\nlet _e6 = waterTakes((&_param5), (&_param6));\n_param7 = vDistance_1;\n_param8 = vWorldPos_1[1u];\nlet _e7 = upTo((&_param7), (&_param8));\n_param9 = _e7;\nlet _e8 = mediumColorAt((&_param9));\n_col = mix((_e5 * _e6), _e8, vec3(_fog));\n_alpha = (_alpha * (1f - _fog));\n_param10 = _col;\nlet _e9 = applyOutputTransform((&_param10));\noutColor = vec4<f32>(_e9.x, _e9.y, _e9.z, _alpha);\nreturn;\n}\n@fragment \nfn main(@location(3) vWorldPos: vec3<f32>, @location(0) vUv: vec2<f32>, @location(1) vSeed: f32, @location(2) vDistance: f32) -> @location(0) vec4<f32> {\nvWorldPos_1 = vWorldPos;\nvUv_1 = vUv;\nvSeed_1 = vSeed;\nvDistance_1 = vDistance;\nmain_1();\nreturn outColor;\n}\n";

export const PLUME_VERT_WGSL = "struct Uniforms {\nuViewProj: mat4x4<f32>,\nuCameraPos: vec3<f32>,\nuTime: f32,\nuSizePulse: f32,\nuWind: vec2<f32>,\nuOrigin: vec3<f32>,\nuWindResponse: f32,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec2<f32>,\n@location(1) member_1: f32,\n@location(2) member_2: f32,\n@location(3) member_3: vec3<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> aCenter_1: vec3<f32>;\nvar<private> aSeed_1: f32;\nvar<private> aBlade_1: f32;\nvar<private> aSize_1: vec2<f32>;\nvar<private> aCorner_1: vec2<f32>;\nvar<private> aWind_1: vec2<f32>;\nvar<private> vUv: vec2<f32>;\nvar<private> vSeed: f32;\nvar<private> vDistance: f32;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nfn sizePulse(_seed: ptr<function, f32>) -> f32 {\nreturn (1f + (unnamed.uSizePulse * ((sin(((unnamed.uTime * 1.7f) + ((*_seed) * 9.1f))) * 0.62f) + (sin(((unnamed.uTime * 3.3f) + ((*_seed) * 4.7f))) * 0.38f))));\n}\nfn main_1() {\nvar _anchor: vec3<f32>;\nvar _up: vec3<f32>;\nvar _yaw: f32;\nvar _right: vec3<f32>;\nvar _pulse: f32;\nvar _param: f32;\nvar _size: vec2<f32>;\nvar _rise: f32;\nvar _world: vec3<f32>;\n_anchor = (aCenter_1 + unnamed.uOrigin);\n_up = vec3<f32>(0f, 1f, 0f);\n_yaw = ((aSeed_1 * 6.2831855f) + (aBlade_1 * 1.5707964f));\n_right = vec3<f32>(cos(_yaw), 0f, sin(_yaw));\n_param = aSeed_1;\nlet _e = sizePulse((&_param));\n_pulse = _e;\n_size = vec2<f32>((aSize_1[0u] * mix(1f, _pulse, 0.55f)), (aSize_1[1u] * _pulse));\n_rise = ((aCorner_1[1u] * 0.5f) + 0.5f);\n_world = ((_anchor + (_right * (aCorner_1[0u] * _size[0u]))) + (_up * (_rise * _size[1u])));\nlet _e1 = (_world.xz + ((unnamed.uWind + aWind_1) * (((unnamed.uWindResponse * _rise) * _rise) * _size[1u])));\n_world = vec3<f32>(_e1.x, _world.y, _e1.y);\nvUv = vec2<f32>(((aCorner_1[0u] * 0.5f) + 0.5f), ((aCorner_1[1u] * 0.5f) + 0.5f));\nvSeed = aSeed_1;\nvDistance = distance(_world, unnamed.uCameraPos);\nvWorldPos = _world;\nlet _e2 = _world;\nunnamed_1.gl_Position = (unnamed.uViewProj * vec4<f32>(_e2.x, _e2.y, _e2.z, 1f));\nreturn;\n}\n@vertex \nfn main(@location(0) aCenter: vec3<f32>, @location(3) aSeed: f32, @location(4) aBlade: f32, @location(2) aSize: vec2<f32>, @location(1) aCorner: vec2<f32>, @location(5) aWind: vec2<f32>) -> VertexOutput {\naCenter_1 = aCenter;\naSeed_1 = aSeed;\naBlade_1 = aBlade;\naSize_1 = aSize;\naCorner_1 = aCorner;\naWind_1 = aWind;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vUv, vSeed, vDistance, vWorldPos, unnamed_1.gl_Position);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const FIRE_BINDINGS = {
  "FIRE_FRAG": {
    "uniforms": 1,
    "uniformSize": 208,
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
      }
    },
    "textures": {}
  },
  "PLUME_VERT": {
    "uniforms": 0,
    "uniformSize": 112,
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
      "uTime": {
        "offset": 76,
        "size": 4,
        "type": "float"
      },
      "uSizePulse": {
        "offset": 80,
        "size": 4,
        "type": "float"
      },
      "uWind": {
        "offset": 88,
        "size": 8,
        "type": "vec2"
      },
      "uOrigin": {
        "offset": 96,
        "size": 12,
        "type": "vec3"
      },
      "uWindResponse": {
        "offset": 108,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {}
  }
} as const;
