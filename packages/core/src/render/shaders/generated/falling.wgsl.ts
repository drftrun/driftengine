/*
 * Generated from ../falling.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const FALLING_FRAG_WGSL = "struct Uniforms {\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vColor_1: vec3<f32>;\nvar<private> vPiece_1: vec3<f32>;\nvar<private> vUv_1: vec2<f32>;\nvar<private> vAlpha_1: f32;\nvar<private> outColor: vec4<f32>;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn flake(_at: ptr<function, vec2<f32>>, _own: ptr<function, f32>, _pixels: ptr<function, f32>) -> f32 {\nvar _r: f32;\nvar _soft: f32;\nvar _lumps: f32;\nvar _turn: f32;\nvar _k: i32;\nvar _a: f32;\nvar _middle: vec2<f32>;\nvar _far: f32;\nvar _shape: f32;\nvar _angle: f32;\nvar _arm: f32;\nvar _star: f32;\n_r = length((*_at));\n_soft = (1f - smoothstep(0.15f, 1f, _r));\nif ((*_pixels) < 4f) {\nreturn _soft;\n}\n_lumps = 0f;\n_turn = ((*_own) * 40f);\n_k = 0i;\nloop {\nif (_k < 6i) {\n_a = (_turn + (f32(_k) * 2.399963f));\n_middle = (vec2<f32>(cos(_a), sin(_a)) * (0.1f + (0.42f * fract((((*_own) * 91f) + (f32(_k) * 0.37f))))));\n_far = (length(((*_at) - _middle)) / (0.3f + (0.28f * fract((((*_own) * 53f) + (f32(_k) * 0.61f))))));\n_lumps = (_lumps + (exp(((-(_far) * _far) * 2.6f)) * 0.55f));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_k = (_k + 1i);\n}\n}\n_shape = mix(_soft, (min(_lumps, 1f) * (1f - smoothstep(0.7f, 1f, _r))), clamp((((*_pixels) - 4f) / 5f), 0f, 1f));\nif (((*_own) < 0.33f) && ((*_pixels) > 14f)) {\n_angle = ((atan2((*_at)[1u], (*_at)[0u]) * 3f) + _turn);\n_arm = (1f - smoothstep(0f, (0.22f + (0.35f * fract((_r * 4f)))), ((abs(sin(_angle)) * _r) * 2.2f)));\n_star = (max(_arm, (1f - smoothstep(0.08f, 0.24f, _r))) * (1f - smoothstep(0.75f, 1f, _r)));\n_shape = mix(_shape, _star, clamp((((*_pixels) - 14f) / 10f), 0f, 1f));\n}\nreturn _shape;\n}\nfn main_1() {\nvar _color: vec3<f32>;\nvar _across: f32;\nvar _along: f32;\nvar _shape: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: f32;\nvar _r: f32;\nvar _alpha: f32;\nvar _param3: vec3<f32>;\n_color = vColor_1;\nif (vPiece_1[0u] < 0.5f) {\n_across = exp(((-(vUv_1[0u]) * vUv_1[0u]) * 3.2f));\n_along = (smoothstep(-1f, 0.1f, vUv_1[1u]) * (1f - smoothstep(0.82f, 1f, vUv_1[1u])));\n_shape = ((_across * _along) * (0.86f + (0.14f * sin(((vUv_1[1u] * 9f) + (vPiece_1[1u] * 60f))))));\n} else {\nif (vPiece_1[0u] < 1.5f) {\n_param = vUv_1;\n_param1 = vPiece_1[1u];\n_param2 = vPiece_1[2u];\nlet _e = flake((&_param), (&_param1), (&_param2));\n_shape = _e;\n} else {\n_r = length(vUv_1);\n_shape = (1f - smoothstep(0.72f, 1f, _r));\n_color = (_color * ((1.15f - ((0.45f * _r) * _r)) - (0.2f * vUv_1[1u])));\n}\n}\n_alpha = (vAlpha_1 * _shape);\nif (_alpha <= 0.002f) {\ndiscard;\n}\n_param3 = _color;\nlet _e1 = applyOutputTransform((&_param3));\noutColor = vec4<f32>(_e1.x, _e1.y, _e1.z, _alpha);\nreturn;\n}\n@fragment \nfn main(@location(1) vColor: vec3<f32>, @location(3) @interpolate(flat) vPiece: vec3<f32>, @location(0) vUv: vec2<f32>, @location(2) vAlpha: f32) -> @location(0) vec4<f32> {\nvColor_1 = vColor;\nvPiece_1 = vPiece;\nvUv_1 = vUv;\nvAlpha_1 = vAlpha;\nmain_1();\nreturn outColor;\n}\n";

export const FALLING_VERT_WGSL = "struct Uniforms {\nuEyeMoves: vec3<f32>,\nuBox: vec4<f32>,\nuPiece: vec4<f32>,\nuSight: vec4<f32>,\nuGone: array<vec4<f32>, 4>,\nuSizes: vec4<f32>,\nuCarries: vec3<f32>,\nuBlows: array<vec4<f32>, 4>,\nuBlowPush: vec4<f32>,\nuBlowGoes: vec4<f32>,\nuViewProj: mat4x4<f32>,\nuCameraPos: vec3<f32>,\nuTint: vec4<f32>,\nuDirectionalDir: vec3<f32>,\nuDirectionalColor: vec3<f32>,\nuAmbient: vec3<f32>,\nuAmbientGround: vec3<f32>,\nuCoverAt: vec4<f32>,\nuShelterMatrix: mat4x4<f32>,\nuShelter: vec4<f32>,\nuFallsTo: vec3<f32>,\nuSunShadeMatrix: mat4x4<f32>,\nuSunShadeMoving: mat4x4<f32>,\nuSunShade: vec4<f32>,\nuSunShadeReach: vec2<f32>,\nuSunShadeLayers: i32,\nuLightCount: i32,\nuLightPos: array<vec3<f32>, 16>,\nuLightColor: array<vec3<f32>, 16>,\nuLightRadius: array<vec4<f32>, 16>,\nuLightWeight: array<vec4<f32>, 16>,\nuLightFalloff: i32,\nuLightDir: array<vec3<f32>, 16>,\nuLightCone: array<vec4<f32>, 16>,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec2<f32>,\n@location(3) @interpolate(flat) member_1: vec3<f32>,\n@location(2) member_2: f32,\n@location(1) member_3: vec3<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\n@group(0) @binding(18) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(19) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(16) \nvar uCover_t: texture_2d<f32>;\nvar<private> gl_InstanceIndex_1: i32;\nvar<private> gl_VertexIndex_1: i32;\nvar<private> vUv: vec2<f32>;\nvar<private> vPiece: vec3<f32>;\nvar<private> vAlpha: f32;\nvar<private> vColor: vec3<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uCover_s: sampler;\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn mediumColorAt(_up: ptr<function, f32>) -> vec3<f32> {\nvar _water: vec3<f32>;\nvar _param: f32;\n_water = unnamed.uUnderwaterColor;\nif (unnamed.uUnderwaterRise[3u] >= 0f) {\n_water = (_water * exp((unnamed.uUnderwaterRise.xyz * (*_up))));\n}\nlet _e = unnamed.uFogColor;\nlet _e1 = _water;\n_param = (*_up);\nlet _e2 = inWater((&_param));\nreturn mix(_e, _e1, vec3(_e2));\n}\nfn waterTakes(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nif (unnamed.uUnderwaterRise[3u] < 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e = unnamed.uUnderwater;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), exp((-(_e.yzw) * _e1)), vec3(_e3));\n}\nfn inTheAir(_light: ptr<function, vec3<f32>>, _at: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _far: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\n_far = distance((*_at), unnamed.uCameraPos);\nlet _e = (*_light);\n_param = _far;\n_param1 = (*_at)[1u];\nlet _e1 = waterTakes((&_param), (&_param1));\n_param2 = _far;\n_param3 = (*_at)[1u];\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = mediumColorAt((&_param4));\n_param5 = _far;\n_param6 = (*_at)[1u];\nlet _e4 = mediumFog((&_param5), (&_param6));\nreturn mix((_e * _e1), _e3, vec3(_e4));\n}\nfn lampReach(_i: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _squareSmooth: ptr<function, bool>, _lightDir: ptr<function, vec3<f32>>) -> f32 {\nvar _toLight: vec3<f32>;\nvar _lightDist: f32;\nvar _exponent: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window: f32;\n_toLight = ((unnamed.uLightPos[(*_i)]) - (*_at));\n_lightDist = length(_toLight);\n_exponent = (unnamed.uLightCone[(*_i)][2u]);\nif (_exponent > 0f) {\n_reach = (_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _exponent);\n} else {\nif ((unnamed.uLightFalloff & 1i) == 1i) {\n_window = clamp((1f - pow((_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window * _window) / max((_lightDist * _lightDist), 0.01f));\n} else {\n_falloff = clamp((1f - (_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f))), 0f, 1f);\nif (*_squareSmooth) {\n_falloff = (_falloff * _falloff);\n}\n}\n}\n(*_lightDir) = (_toLight / vec3(max(_lightDist, 0.0001f)));\n_falloff = (_falloff * smoothstep((unnamed.uLightCone[(*_i)][1u]), (unnamed.uLightCone[(*_i)][0u]), dot(-((*_lightDir)), (unnamed.uLightDir[(*_i)]))));\nreturn (_falloff * (unnamed.uLightWeight[(*_i)][0u]));\n}\nfn sunShadeTap(_texel: ptr<function, vec2<f32>>, _layer: ptr<function, f32>, _depth: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _stored: f32;\nvar _behind: f32;\nlet _e = (((*_texel) + vec2(0.5f)) / vec2(unnamed.uSunShade[1u]));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_stored = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\n_behind = (((*_depth) - _stored) * (*_span));\nif (_behind <= 0.14f) {\nreturn 1f;\n}\nreturn smoothstep(unnamed.uSunShadeReach[0u], unnamed.uSunShadeReach[1u], _behind);\n}\nfn sunShadeLayer(_p: ptr<function, vec3<f32>>, _layer: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _cell: vec2<f32>;\nvar _low: vec2<f32>;\nvar _part: vec2<f32>;\nvar _near: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _far: f32;\nvar _param8: vec2<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;\nvar _param12: vec2<f32>;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\n_cell = (((*_p).xy * unnamed.uSunShade[1u]) - vec2(0.5f));\n_low = floor(_cell);\n_part = (_cell - _low);\n_param = _low;\n_param1 = (*_layer);\n_param2 = (*_p)[2u];\n_param3 = (*_span);\nlet _e = sunShadeTap((&_param), (&_param1), (&_param2), (&_param3));\n_param4 = (_low + vec2<f32>(1f, 0f));\n_param5 = (*_layer);\n_param6 = (*_p)[2u];\n_param7 = (*_span);\nlet _e1 = sunShadeTap((&_param4), (&_param5), (&_param6), (&_param7));\n_near = mix(_e, _e1, _part[0u]);\n_param8 = (_low + vec2<f32>(0f, 1f));\n_param9 = (*_layer);\n_param10 = (*_p)[2u];\n_param11 = (*_span);\nlet _e2 = sunShadeTap((&_param8), (&_param9), (&_param10), (&_param11));\n_param12 = (_low + vec2<f32>(1f, 1f));\n_param13 = (*_layer);\n_param14 = (*_p)[2u];\n_param15 = (*_span);\nlet _e3 = sunShadeTap((&_param12), (&_param13), (&_param14), (&_param15));\n_far = mix(_e2, _e3, _part[0u]);\nreturn mix(_near, _far, _part[1u]);\n}\nfn sunShadeInside(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _fromCentre: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_p)[2u] > 1f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_p)[0u] < 0f);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = ((*_p)[0u] > 1f);\n}\nlet _e2 = _phi1;\n_phi2 = _e2;\nif !(_e2) {\n_phi2 = ((*_p)[1u] < 0f);\n}\nlet _e3 = _phi2;\n_phi3 = _e3;\nif !(_e3) {\n_phi3 = ((*_p)[1u] > 1f);\n}\nif _phi3 {\nreturn 0f;\n}\n_fromCentre = (abs(((*_p).xy - vec2(0.5f))) * 2f);\nreturn ((1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u]))) * (1f - smoothstep(0.9f, 1f, (*_p)[2u])));\n}\nfn sunShade(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _still: vec4<f32>;\nvar _p: vec3<f32>;\nvar _inside: f32;\nvar _param: vec3<f32>;\nvar _lit: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _moving: vec4<f32>;\nvar _m: vec3<f32>;\nvar _round_: f32;\nvar _param7: vec3<f32>;\nvar _near: f32;\nvar _own: f32;\nvar _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _local: f32;\nif (unnamed.uSunShade[0u] <= 0f) {\nreturn 1f;\n}\nlet _e = (*_at);\n_still = (unnamed.uSunShadeMatrix * vec4<f32>(_e.x, _e.y, _e.z, 1f));\n_p = (((_still.xyz / vec3(_still[3u])) * 0.5f) + vec3(0.5f));\n_param = _p;\nlet _e1 = sunShadeInside((&_param));\n_inside = _e1;\nif (_inside <= 0f) {\nreturn 1f;\n}\n_param1 = _p;\n_param2 = 0f;\n_param3 = unnamed.uSunShade[2u];\nlet _e2 = sunShadeLayer((&_param1), (&_param2), (&_param3));\n_lit = _e2;\nif ((unnamed.uSunShadeLayers & 1i) != 0i) {\n_param4 = _p;\n_param5 = 2f;\n_param6 = unnamed.uSunShade[2u];\nlet _e3 = sunShadeLayer((&_param4), (&_param5), (&_param6));\n_lit = (_lit * _e3);\n}\nif ((unnamed.uSunShadeLayers & 2i) != 0i) {\nlet _e4 = (*_at);\n_moving = (unnamed.uSunShadeMoving * vec4<f32>(_e4.x, _e4.y, _e4.z, 1f));\n_m = (((_moving.xyz / vec3(_moving[3u])) * 0.5f) + vec3(0.5f));\n_param7 = _m;\nlet _e5 = sunShadeInside((&_param7));\n_round_ = _e5;\nif (_round_ > 0f) {\n_near = select(0f, _round_, ((unnamed.uSunShadeLayers & 4i) != 0i));\n_param8 = _m;\n_param9 = 1f;\n_param10 = unnamed.uSunShade[3u];\nlet _e6 = sunShadeLayer((&_param8), (&_param9), (&_param10));\n_own = _e6;\nif (_near > 0f) {\n_local = mix(_lit, _own, _near);\n} else {\n_local = (_lit * mix(1f, _own, _round_));\n}\n_lit = _local;\n}\n}\nreturn mix(1f, _lit, (unnamed.uSunShade[0u] * _inside));\n}\nfn lightOn(_at: ptr<function, vec3<f32>>, _white: ptr<function, f32>) -> vec3<f32> {\nvar _toEye: vec3<f32>;\nvar _lit: vec3<f32>;\nvar _through: f32;\nvar _on: f32;\nvar _param: vec3<f32>;\nvar _i: i32;\nvar _reach: f32;\nvar _toward: vec3<f32>;\nvar _param1: i32;\nvar _param2: vec3<f32>;\nvar _param3: bool;\nvar _param4: vec3<f32>;\n_toEye = normalize((unnamed.uCameraPos - (*_at)));\n_lit = (mix(unnamed.uAmbientGround, unnamed.uAmbient, vec3(0.7f)) * mix(0.75f, 1f, (*_white)));\n_through = max(dot(-(unnamed.uDirectionalDir), _toEye), 0f);\n_on = (_through * _through);\nlet _e = unnamed.uDirectionalColor;\n_param = (*_at);\nlet _e1 = sunShade((&_param));\n_lit = (_lit + ((_e * _e1) * mix((0.1f + (((unnamed.uTint[3u] * _on) * _on) * _on)), (0.42f + (0.5f * _on)), (*_white))));\n_i = 0i;\nloop {\nif (_i < 16i) {\nif (_i >= unnamed.uLightCount) {\nbreak;\n}\n_param1 = _i;\n_param2 = (*_at);\n_param3 = true;\nlet _e2 = lampReach((&_param1), (&_param2), (&_param3), (&_param4));\n_toward = _param4;\n_reach = _e2;\nif (_reach <= 0f) {\ncontinue;\n}\n_through = max(dot(-(_toward), _toEye), 0f);\n_on = (_through * _through);\n_lit = (_lit + ((unnamed.uLightColor[_i] * _reach) * mix((0.22f + ((unnamed.uTint[3u] * _on) * _on)), (0.5f + (0.6f * _on)), (*_white))));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (_lit * unnamed.uTint.xyz);\n}\nfn shelterDepth(_at: ptr<function, vec2<f32>>) -> f32 {\nlet _e = (*_at);\nlet _e1 = vec3<f32>(_e.x, _e.y, unnamed.uShelter[0u]);\nreturn textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\n}\nfn coverIn(_at: ptr<function, vec2<f32>>) -> f32 {\nvar _side: i32;\nvar _from_: vec2<f32>;\nvar _cell: vec2<i32>;\nif (unnamed.uCoverAt[3u] <= 0f) {\nreturn -1000000f;\n}\n_side = i32(unnamed.uCoverAt[0u]);\n_from_ = (abs(((*_at) - unnamed.uCameraPos.xz)) * unnamed.uCoverAt[1u]);\nif (max(_from_[0u], _from_[1u]) > ((unnamed.uCoverAt[0u] * 0.5f) - 1f)) {\nreturn -1000000f;\n}\n_cell = (vec2<i32>(floor(((*_at) * unnamed.uCoverAt[1u]))) & vec2((_side - 1i)));\nreturn textureLoad(uCover_t, _cell, 0i).x;\n}\nfn isOpen(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _param: vec2<f32>;\nvar _clip: vec4<f32>;\nvar _p: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nlet _e = ((*_at)[1u] < unnamed.uFogRange[3u]);\n_phi = _e;\nif !(_e) {\nlet _e1 = (*_at)[1u];\n_param = (*_at).xz;\nlet _e2 = coverIn((&_param));\n_phi = (_e1 < _e2);\n}\nif _phi {\nreturn 0f;\n}\nif (unnamed.uShelter[0u] < 0f) {\nreturn 1f;\n}\nlet _e3 = (*_at);\n_clip = (unnamed.uShelterMatrix * vec4<f32>(_e3.x, _e3.y, _e3.z, 1f));\n_p = ((_clip.xyz * 0.5f) + vec3(0.5f));\nlet _e4 = (max(abs((_p[0u] - 0.5f)), abs((_p[1u] - 0.5f))) > 0.499f);\n_phi1 = _e4;\nif !(_e4) {\n_phi1 = (_p[2u] > 1f);\n}\nif _phi1 {\nreturn 1f;\n}\nlet _e5 = _p[2u];\n_param1 = _p.xy;\nlet _e6 = shelterDepth((&_param1));\nreturn select(1f, 0f, (((_e5 - _e6) * unnamed.uShelter[2u]) > 0.05f));\n}\nfn nearestCopy(_at: ptr<function, vec2<f32>>, _eye: ptr<function, vec2<f32>>, _every: ptr<function, f32>) -> vec2<f32> {\nreturn ((*_at) - (floor(((((*_at) - (*_eye)) / vec2((*_every))) + vec2(0.5f))) * (*_every)));\n}\nfn chance(_a: ptr<function, i32>, _b: ptr<function, i32>, _c: ptr<function, i32>) -> vec3<f32> {\nvar _v: vec3<u32>;\n_v = ((vec3<u32>(bitcast<u32>((*_a)), bitcast<u32>((*_b)), bitcast<u32>((*_c))) * vec3(1664525u)) + vec3(1013904223u));\n_v[0u] = (_v[0u] + (_v[1u] * _v[2u]));\n_v[1u] = (_v[1u] + (_v[2u] * _v[0u]));\n_v[2u] = (_v[2u] + (_v[0u] * _v[1u]));\n_v = (_v ^ (_v >> bitcast<vec3<u32>>(vec3(16u))));\n_v[0u] = (_v[0u] + (_v[1u] * _v[2u]));\n_v[1u] = (_v[1u] + (_v[2u] * _v[0u]));\n_v[2u] = (_v[2u] + (_v[0u] * _v[1u]));\nreturn (vec3<f32>((_v >> bitcast<vec3<u32>>(vec3(8u)))) / vec3(16777216f));\n}\nfn shellOf(_i: ptr<function, i32>) -> f32 {\nvar _k: i32;\nvar _local: f32;\n_k = (((*_i) / 4i) % 8i);\nif (_k < 2i) {\n_local = 0.25f;\n} else {\n_local = select(1f, 0.5f, (_k < 5i));\n}\nreturn _local;\n}\nfn main_1() {\nvar _i: i32;\nvar _kind: i32;\nvar _gone: vec4<f32>;\nvar _shell: f32;\nvar _param: i32;\nvar _wide: f32;\nvar _high: f32;\nvar _own: vec3<f32>;\nvar _param1: i32;\nvar _param2: i32;\nvar _param3: i32;\nvar _y: f32;\nvar _copy: i32;\nvar _where_: vec3<f32>;\nvar _param4: i32;\nvar _param5: i32;\nvar _param6: i32;\nvar _across: vec2<f32>;\nvar _param7: vec2<f32>;\nvar _param8: vec2<f32>;\nvar _param9: f32;\nvar _at: vec3<f32>;\nvar _velocity: vec3<f32>;\nvar _turn: f32;\nvar _when: f32;\nvar _far: f32;\nvar _eddy: vec3<f32>;\nvar _k: i32;\nvar _away: vec3<f32>;\nvar _apart: f32;\nvar _near: f32;\nvar _toEye: vec3<f32>;\nvar _far1: f32;\nvar _from: vec3<f32>;\nvar _inside: f32;\nvar _alive: f32;\nvar _alpha: f32;\nvar _param10: vec3<f32>;\nvar _param11: f32;\nvar _param12: f32;\nvar _param13: f32;\nvar _size: f32;\nvar _pixel: f32;\nvar _half: f32;\nvar _falls: bool;\nvar _blur: f32;\nvar _thin: f32;\nvar _local: f32;\nvar _streak: vec3<f32>;\nvar _seen: vec3<f32>;\nvar _along: f32;\nvar _corner: vec2<f32>;\nvar _reach: f32;\nvar _up: vec3<f32>;\nvar _local1: vec3<f32>;\nvar _side: vec3<f32>;\nvar _reference: vec3<f32>;\nvar _roll: f32;\nvar _turned: vec3<f32>;\nvar _param14: vec3<f32>;\nvar _param15: f32;\nvar _param16: vec3<f32>;\nvar _param17: vec3<f32>;\nvar _phi: bool;\n_i = gl_InstanceIndex_1;\n_kind = (_i % 4i);\n_gone = unnamed.uGone[_kind];\n_param = _i;\nlet _e = shellOf((&_param));\n_shell = _e;\n_wide = ((unnamed.uBox[0u] * _shell) * 2f);\n_high = ((unnamed.uBox[1u] * _shell) * 2f);\n_param1 = _i;\n_param2 = 11i;\n_param3 = 7i;\nlet _e1 = chance((&_param1), (&_param2), (&_param3));\n_own = _e1;\n_y = ((_own[1u] * _high) - _gone[1u]);\n_copy = i32(floor((((_y - unnamed.uCameraPos[1u]) / _high) + 0.5f)));\n_y = (_y - (f32(_copy) * _high));\nlet _e2 = _copy;\n_param4 = _i;\n_param5 = (_e2 & 63i);\n_param6 = 23i;\nlet _e3 = chance((&_param4), (&_param5), (&_param6));\n_where_ = _e3;\n_param7 = ((_where_.xz * _wide) + _gone.xz);\n_param8 = unnamed.uCameraPos.xz;\n_param9 = _wide;\nlet _e4 = nearestCopy((&_param7), (&_param8), (&_param9));\n_across = _e4;\n_at = vec3<f32>(_across[0u], _y, _across[1u]);\n_velocity = vec3<f32>(unnamed.uCarries[0u], -(_gone[3u]), unnamed.uCarries[2u]);\nif (unnamed.uSight[2u] > 0f) {\n_turn = ((6.2831855f * unnamed.uSight[3u]) * (0.6f + (0.8f * _own[0u])));\n_when = ((unnamed.uBox[3u] * _turn) + (_own[2u] * 6.2831855f));\n_far = (unnamed.uSight[2u] * (0.5f + _own[1u]));\n_at[0u] = (_at[0u] + (sin(_when) * _far));\n_at[2u] = (_at[2u] + (cos(((_when * 0.83f) + (_own[0u] * 5f))) * _far));\n_velocity[0u] = (_velocity[0u] + ((cos(_when) * _far) * _turn));\n_velocity[2u] = (_velocity[2u] - (((sin(((_when * 0.83f) + (_own[0u] * 5f))) * _far) * _turn) * 0.83f));\n_eddy = sin(((_at.zxy * 0.55f) + (vec3<f32>(0.7f, 0.5f, 0.9f) * unnamed.uBox[3u])));\n_at = (_at + ((_eddy * unnamed.uSight[2u]) * 1.4f));\n}\n_k = 0i;\nloop {\nif (_k < 4i) {\nif (unnamed.uBlowPush[_k] == 0f) {\ncontinue;\n}\n_away = (_at - unnamed.uBlows[_k].xyz);\n_apart = max(length(_away), 0.001f);\n_near = max((1f - (_apart / (unnamed.uBlows[_k][3u]))), 0f);\n_near = (_near * _near);\n_at = (_at + (((_away / vec3(_apart)) * _near) * unnamed.uBlowPush[_k]));\n_velocity = (_velocity + (((_away / vec3(_apart)) * _near) * unnamed.uBlowGoes[_k]));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_k = (_k + 1i);\n}\n}\n_toEye = (unnamed.uCameraPos - _at);\n_far1 = max(length(_toEye), 0.001f);\n_toEye = (_toEye / vec3(_far1));\n_from = (abs((_at - unnamed.uCameraPos)) / vec3<f32>((_wide * 0.5f), (_high * 0.5f), (_wide * 0.5f)));\n_inside = (1f - smoothstep(0.75f, 1f, max(_from[0u], max(_from[1u], _from[2u]))));\n_alive = clamp(((unnamed.uPiece[3u] - f32(_i)) / ((unnamed.uPiece[3u] * 0.08f) + 1f)), 0f, 1f);\nlet _e5 = unnamed.uPiece[1u];\nlet _e6 = _inside;\nlet _e7 = _alive;\nlet _e8 = unnamed.uSight[1u];\nlet _e9 = unnamed.uSight[1u];\nlet _e10 = _far1;\n_param10 = _at;\nlet _e11 = isOpen((&_param10));\n_param11 = _far1;\n_param12 = _at[1u];\nlet _e12 = upTo((&_param11), (&_param12));\n_param13 = _e12;\nlet _e13 = inWater((&_param13));\n_alpha = (((((_e5 * _e6) * _e7) * smoothstep((_e8 * 0.35f), _e9, _e10)) * _e11) * (1f - _e13));\n_size = (((unnamed.uPiece[0u] * unnamed.uSizes[_kind]) * (0.8f + (0.4f * _where_[1u]))) * 0.5f);\n_pixel = (_far1 * unnamed.uSight[0u]);\n_half = max(_size, (_pixel * 0.62f));\n_falls = (unnamed.uPiece[2u] < 0.5f);\n_blur = clamp((1f - (_far1 / max((unnamed.uSight[1u] * 2.5f), 0.001f))), 0f, 1f);\n_half = (_half * (1f + (_blur * select(2.5f, 1.2f, _falls))));\n_thin = (_size / _half);\nif _falls {\n_local = _thin;\n} else {\n_local = (_thin * _thin);\n}\n_alpha = (_alpha * _local);\n_streak = ((_velocity - unnamed.uEyeMoves) * unnamed.uBox[2u]);\n_seen = (_streak - (_toEye * dot(_streak, _toEye)));\n_along = length(_seen);\n_corner = vec2<f32>(((f32((gl_VertexIndex_1 & 1i)) * 2f) - 1f), ((f32((gl_VertexIndex_1 >> bitcast<u32>(1i))) * 2f) - 1f));\n_reach = _half;\nlet _e14 = _falls;\n_phi = _e14;\nif !(_e14) {\n_phi = (_along > (_half * 1.5f));\n}\nif _phi {\nif (_along > 0.00001f) {\n_local1 = (_seen / vec3(_along));\n} else {\n_local1 = vec3<f32>(0f, 1f, 0f);\n}\n_up = _local1;\n_side = cross(_up, _toEye);\n_reach = (_half + (_along * 0.5f));\nif !(_falls) {\n_alpha = (_alpha * (_half / _reach));\n}\n} else {\n_reference = select(vec3<f32>(0f, 1f, 0f), vec3<f32>(1f, 0f, 0f), vec3((abs(_toEye[1u]) > 0.99f)));\n_side = normalize(cross(_reference, _toEye));\n_up = cross(_toEye, _side);\n_roll = ((_own[2u] * 6.2831855f) + ((unnamed.uBox[3u] * (_own[0u] - 0.5f)) * 2.4f));\n_turned = ((_side * cos(_roll)) + (_up * sin(_roll)));\n_up = ((_up * cos(_roll)) - (_side * sin(_roll)));\n_side = _turned;\n}\nvUv = _corner;\nvPiece = vec3<f32>(unnamed.uPiece[2u], ((_own[0u] * 0.999f) + 0.0005f), (((_half / _pixel) * 2f) * (1f - min((_blur * 2f), 0.9f))));\nvAlpha = _alpha;\nif (_alpha <= 0.002f) {\nvColor = vec3<f32>(0f, 0f, 0f);\nunnamed_1.gl_Position = vec4<f32>(2f, 2f, 2f, 1f);\nreturn;\n}\nlet _e15 = _falls;\n_param14 = _at;\n_param15 = select(1f, 0f, _e15);\nlet _e16 = lightOn((&_param14), (&_param15));\n_param16 = _e16;\n_param17 = _at;\nlet _e17 = inTheAir((&_param16), (&_param17));\nvColor = _e17;\nlet _e18 = ((_at + ((_side * _corner[0u]) * _half)) + ((_up * _corner[1u]) * _reach));\nunnamed_1.gl_Position = (unnamed.uViewProj * vec4<f32>(_e18.x, _e18.y, _e18.z, 1f));\nreturn;\n}\n@vertex \nfn main(@builtin(instance_index) gl_InstanceIndex: u32, @builtin(vertex_index) gl_VertexIndex: u32) -> VertexOutput {\ngl_InstanceIndex_1 = i32(gl_InstanceIndex);\ngl_VertexIndex_1 = i32(gl_VertexIndex);\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vUv, vPiece, vAlpha, vColor, unnamed_1.gl_Position);\n}\n";

export const SPLASH_FRAG_WGSL = "struct Uniforms {\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vPiece_1: vec3<f32>;\nvar<private> vUv_1: vec2<f32>;\nvar<private> vAlpha_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn spot(_at: ptr<function, vec2<f32>>, _middle: ptr<function, vec2<f32>>, _r: ptr<function, f32>) -> f32 {\nvar _d: vec2<f32>;\n_d = ((*_at) - (*_middle));\nreturn (1f - smoothstep(((*_r) * 0.35f), (*_r), length(_d)));\n}\nfn main_1() {\nvar _own: f32;\nvar _age: f32;\nvar _shape: f32;\nvar _t: f32;\nvar _height: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: f32;\nvar _k: i32;\nvar _a: f32;\nvar _b: f32;\nvar _thrown: vec2<f32>;\nvar _param3: vec2<f32>;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _ring: f32;\nvar _open: f32;\nvar _alpha: f32;\nvar _param6: vec3<f32>;\n_own = vPiece_1[0u];\n_age = vPiece_1[1u];\n_shape = 0f;\nif (vPiece_1[2u] > 1.5f) {\n_t = fract((_age * 1.6f));\n_height = (((3f * _t) * (1f - _t)) * select(0.35f, 1f, (_age < 0.62f)));\nlet _e = _own;\nlet _e1 = _age;\nlet _e2 = _height;\n_param = vUv_1;\n_param1 = vec2<f32>((((_e - 0.5f) * 1.2f) * _e1), (0.1f + _e2));\n_param2 = 0.11f;\nlet _e3 = spot((&_param), (&_param1), (&_param2));\n_shape = _e3;\n} else {\n_k = 0i;\nloop {\nif (_k < 6i) {\n_a = fract(((_own * 17f) + (f32(_k) * 0.618f)));\n_b = fract(((_own * 57f) + (f32(_k) * 0.377f)));\n_thrown = vec2<f32>((((_a - 0.5f) * 1.7f) * _age), ((0.12f + ((1.3f + _b) * _age)) - (((1.7f + (_b * 0.6f)) * _age) * _age)));\nlet _e4 = _shape;\nlet _e5 = _age;\n_param3 = vUv_1;\n_param4 = _thrown;\n_param5 = (0.1f * (1f - (0.6f * _e5)));\nlet _e6 = spot((&_param3), (&_param4), (&_param5));\n_shape = max(_e4, (_e6 * step(0.1f, (_thrown[1u] + 0.02f))));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_k = (_k + 1i);\n}\n}\n_ring = length(vec2<f32>(vUv_1[0u], ((vUv_1[1u] - 0.12f) * 3.4f)));\n_open = (0.12f + (0.62f * sqrt(_age)));\n_shape = max(_shape, (((1f - smoothstep(0.02f, 0.13f, abs((_ring - _open)))) * 0.55f) * (1f - _age)));\n}\n_alpha = (vAlpha_1 * _shape);\nif (_alpha <= 0.004f) {\ndiscard;\n}\n_param6 = vColor_1;\nlet _e7 = applyOutputTransform((&_param6));\noutColor = vec4<f32>(_e7.x, _e7.y, _e7.z, _alpha);\nreturn;\n}\n@fragment \nfn main(@location(3) @interpolate(flat) vPiece: vec3<f32>, @location(0) vUv: vec2<f32>, @location(2) vAlpha: f32, @location(1) vColor: vec3<f32>) -> @location(0) vec4<f32> {\nvPiece_1 = vPiece;\nvUv_1 = vUv;\nvAlpha_1 = vAlpha;\nvColor_1 = vColor;\nmain_1();\nreturn outColor;\n}\n";

export const SPLASH_VERT_WGSL = "struct Uniforms {\nuSplash: vec4<f32>,\nuSplashAt: vec4<f32>,\nuSplashSolid: f32,\nuViewProj: mat4x4<f32>,\nuCameraPos: vec3<f32>,\nuTint: vec4<f32>,\nuDirectionalDir: vec3<f32>,\nuDirectionalColor: vec3<f32>,\nuAmbient: vec3<f32>,\nuAmbientGround: vec3<f32>,\nuCoverAt: vec4<f32>,\nuShelterMatrix: mat4x4<f32>,\nuShelter: vec4<f32>,\nuFallsTo: vec3<f32>,\nuSunShadeMatrix: mat4x4<f32>,\nuSunShadeMoving: mat4x4<f32>,\nuSunShade: vec4<f32>,\nuSunShadeReach: vec2<f32>,\nuSunShadeLayers: i32,\nuLightCount: i32,\nuLightPos: array<vec3<f32>, 16>,\nuLightColor: array<vec3<f32>, 16>,\nuLightRadius: array<vec4<f32>, 16>,\nuLightWeight: array<vec4<f32>, 16>,\nuLightFalloff: i32,\nuLightDir: array<vec3<f32>, 16>,\nuLightCone: array<vec4<f32>, 16>,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec2<f32>,\n@location(3) @interpolate(flat) member_1: vec3<f32>,\n@location(2) member_2: f32,\n@location(1) member_3: vec3<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\n@group(0) @binding(18) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(19) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(16) \nvar uCover_t: texture_2d<f32>;\nvar<private> gl_InstanceIndex_1: i32;\nvar<private> gl_VertexIndex_1: i32;\nvar<private> vUv: vec2<f32>;\nvar<private> vPiece: vec3<f32>;\nvar<private> vAlpha: f32;\nvar<private> vColor: vec3<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uCover_s: sampler;\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn mediumColorAt(_up: ptr<function, f32>) -> vec3<f32> {\nvar _water: vec3<f32>;\nvar _param: f32;\n_water = unnamed.uUnderwaterColor;\nif (unnamed.uUnderwaterRise[3u] >= 0f) {\n_water = (_water * exp((unnamed.uUnderwaterRise.xyz * (*_up))));\n}\nlet _e = unnamed.uFogColor;\nlet _e1 = _water;\n_param = (*_up);\nlet _e2 = inWater((&_param));\nreturn mix(_e, _e1, vec3(_e2));\n}\nfn waterTakes(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nif (unnamed.uUnderwaterRise[3u] < 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e = unnamed.uUnderwater;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), exp((-(_e.yzw) * _e1)), vec3(_e3));\n}\nfn inTheAir(_light: ptr<function, vec3<f32>>, _at: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _far: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\n_far = distance((*_at), unnamed.uCameraPos);\nlet _e = (*_light);\n_param = _far;\n_param1 = (*_at)[1u];\nlet _e1 = waterTakes((&_param), (&_param1));\n_param2 = _far;\n_param3 = (*_at)[1u];\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = mediumColorAt((&_param4));\n_param5 = _far;\n_param6 = (*_at)[1u];\nlet _e4 = mediumFog((&_param5), (&_param6));\nreturn mix((_e * _e1), _e3, vec3(_e4));\n}\nfn lampReach(_i: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _squareSmooth: ptr<function, bool>, _lightDir: ptr<function, vec3<f32>>) -> f32 {\nvar _toLight: vec3<f32>;\nvar _lightDist: f32;\nvar _exponent: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window: f32;\n_toLight = ((unnamed.uLightPos[(*_i)]) - (*_at));\n_lightDist = length(_toLight);\n_exponent = (unnamed.uLightCone[(*_i)][2u]);\nif (_exponent > 0f) {\n_reach = (_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _exponent);\n} else {\nif ((unnamed.uLightFalloff & 1i) == 1i) {\n_window = clamp((1f - pow((_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window * _window) / max((_lightDist * _lightDist), 0.01f));\n} else {\n_falloff = clamp((1f - (_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f))), 0f, 1f);\nif (*_squareSmooth) {\n_falloff = (_falloff * _falloff);\n}\n}\n}\n(*_lightDir) = (_toLight / vec3(max(_lightDist, 0.0001f)));\n_falloff = (_falloff * smoothstep((unnamed.uLightCone[(*_i)][1u]), (unnamed.uLightCone[(*_i)][0u]), dot(-((*_lightDir)), (unnamed.uLightDir[(*_i)]))));\nreturn (_falloff * (unnamed.uLightWeight[(*_i)][0u]));\n}\nfn sunShadeTap(_texel: ptr<function, vec2<f32>>, _layer: ptr<function, f32>, _depth: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _stored: f32;\nvar _behind: f32;\nlet _e = (((*_texel) + vec2(0.5f)) / vec2(unnamed.uSunShade[1u]));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_stored = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\n_behind = (((*_depth) - _stored) * (*_span));\nif (_behind <= 0.14f) {\nreturn 1f;\n}\nreturn smoothstep(unnamed.uSunShadeReach[0u], unnamed.uSunShadeReach[1u], _behind);\n}\nfn sunShadeLayer(_p: ptr<function, vec3<f32>>, _layer: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _cell: vec2<f32>;\nvar _low: vec2<f32>;\nvar _part: vec2<f32>;\nvar _near: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _far: f32;\nvar _param8: vec2<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;\nvar _param12: vec2<f32>;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\n_cell = (((*_p).xy * unnamed.uSunShade[1u]) - vec2(0.5f));\n_low = floor(_cell);\n_part = (_cell - _low);\n_param = _low;\n_param1 = (*_layer);\n_param2 = (*_p)[2u];\n_param3 = (*_span);\nlet _e = sunShadeTap((&_param), (&_param1), (&_param2), (&_param3));\n_param4 = (_low + vec2<f32>(1f, 0f));\n_param5 = (*_layer);\n_param6 = (*_p)[2u];\n_param7 = (*_span);\nlet _e1 = sunShadeTap((&_param4), (&_param5), (&_param6), (&_param7));\n_near = mix(_e, _e1, _part[0u]);\n_param8 = (_low + vec2<f32>(0f, 1f));\n_param9 = (*_layer);\n_param10 = (*_p)[2u];\n_param11 = (*_span);\nlet _e2 = sunShadeTap((&_param8), (&_param9), (&_param10), (&_param11));\n_param12 = (_low + vec2<f32>(1f, 1f));\n_param13 = (*_layer);\n_param14 = (*_p)[2u];\n_param15 = (*_span);\nlet _e3 = sunShadeTap((&_param12), (&_param13), (&_param14), (&_param15));\n_far = mix(_e2, _e3, _part[0u]);\nreturn mix(_near, _far, _part[1u]);\n}\nfn sunShadeInside(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _fromCentre: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_p)[2u] > 1f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_p)[0u] < 0f);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = ((*_p)[0u] > 1f);\n}\nlet _e2 = _phi1;\n_phi2 = _e2;\nif !(_e2) {\n_phi2 = ((*_p)[1u] < 0f);\n}\nlet _e3 = _phi2;\n_phi3 = _e3;\nif !(_e3) {\n_phi3 = ((*_p)[1u] > 1f);\n}\nif _phi3 {\nreturn 0f;\n}\n_fromCentre = (abs(((*_p).xy - vec2(0.5f))) * 2f);\nreturn ((1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u]))) * (1f - smoothstep(0.9f, 1f, (*_p)[2u])));\n}\nfn sunShade(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _still: vec4<f32>;\nvar _p: vec3<f32>;\nvar _inside: f32;\nvar _param: vec3<f32>;\nvar _lit: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _moving: vec4<f32>;\nvar _m: vec3<f32>;\nvar _round_: f32;\nvar _param7: vec3<f32>;\nvar _near: f32;\nvar _own: f32;\nvar _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _local: f32;\nif (unnamed.uSunShade[0u] <= 0f) {\nreturn 1f;\n}\nlet _e = (*_at);\n_still = (unnamed.uSunShadeMatrix * vec4<f32>(_e.x, _e.y, _e.z, 1f));\n_p = (((_still.xyz / vec3(_still[3u])) * 0.5f) + vec3(0.5f));\n_param = _p;\nlet _e1 = sunShadeInside((&_param));\n_inside = _e1;\nif (_inside <= 0f) {\nreturn 1f;\n}\n_param1 = _p;\n_param2 = 0f;\n_param3 = unnamed.uSunShade[2u];\nlet _e2 = sunShadeLayer((&_param1), (&_param2), (&_param3));\n_lit = _e2;\nif ((unnamed.uSunShadeLayers & 1i) != 0i) {\n_param4 = _p;\n_param5 = 2f;\n_param6 = unnamed.uSunShade[2u];\nlet _e3 = sunShadeLayer((&_param4), (&_param5), (&_param6));\n_lit = (_lit * _e3);\n}\nif ((unnamed.uSunShadeLayers & 2i) != 0i) {\nlet _e4 = (*_at);\n_moving = (unnamed.uSunShadeMoving * vec4<f32>(_e4.x, _e4.y, _e4.z, 1f));\n_m = (((_moving.xyz / vec3(_moving[3u])) * 0.5f) + vec3(0.5f));\n_param7 = _m;\nlet _e5 = sunShadeInside((&_param7));\n_round_ = _e5;\nif (_round_ > 0f) {\n_near = select(0f, _round_, ((unnamed.uSunShadeLayers & 4i) != 0i));\n_param8 = _m;\n_param9 = 1f;\n_param10 = unnamed.uSunShade[3u];\nlet _e6 = sunShadeLayer((&_param8), (&_param9), (&_param10));\n_own = _e6;\nif (_near > 0f) {\n_local = mix(_lit, _own, _near);\n} else {\n_local = (_lit * mix(1f, _own, _round_));\n}\n_lit = _local;\n}\n}\nreturn mix(1f, _lit, (unnamed.uSunShade[0u] * _inside));\n}\nfn lightOn(_at: ptr<function, vec3<f32>>, _white: ptr<function, f32>) -> vec3<f32> {\nvar _toEye: vec3<f32>;\nvar _lit: vec3<f32>;\nvar _through: f32;\nvar _on: f32;\nvar _param: vec3<f32>;\nvar _i: i32;\nvar _reach: f32;\nvar _toward: vec3<f32>;\nvar _param1: i32;\nvar _param2: vec3<f32>;\nvar _param3: bool;\nvar _param4: vec3<f32>;\n_toEye = normalize((unnamed.uCameraPos - (*_at)));\n_lit = (mix(unnamed.uAmbientGround, unnamed.uAmbient, vec3(0.7f)) * mix(0.75f, 1f, (*_white)));\n_through = max(dot(-(unnamed.uDirectionalDir), _toEye), 0f);\n_on = (_through * _through);\nlet _e = unnamed.uDirectionalColor;\n_param = (*_at);\nlet _e1 = sunShade((&_param));\n_lit = (_lit + ((_e * _e1) * mix((0.1f + (((unnamed.uTint[3u] * _on) * _on) * _on)), (0.42f + (0.5f * _on)), (*_white))));\n_i = 0i;\nloop {\nif (_i < 16i) {\nif (_i >= unnamed.uLightCount) {\nbreak;\n}\n_param1 = _i;\n_param2 = (*_at);\n_param3 = true;\nlet _e2 = lampReach((&_param1), (&_param2), (&_param3), (&_param4));\n_toward = _param4;\n_reach = _e2;\nif (_reach <= 0f) {\ncontinue;\n}\n_through = max(dot(-(_toward), _toEye), 0f);\n_on = (_through * _through);\n_lit = (_lit + ((unnamed.uLightColor[_i] * _reach) * mix((0.22f + ((unnamed.uTint[3u] * _on) * _on)), (0.5f + (0.6f * _on)), (*_white))));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (_lit * unnamed.uTint.xyz);\n}\nfn coverIn(_at: ptr<function, vec2<f32>>) -> f32 {\nvar _side: i32;\nvar _from_: vec2<f32>;\nvar _cell: vec2<i32>;\nif (unnamed.uCoverAt[3u] <= 0f) {\nreturn -1000000f;\n}\n_side = i32(unnamed.uCoverAt[0u]);\n_from_ = (abs(((*_at) - unnamed.uCameraPos.xz)) * unnamed.uCoverAt[1u]);\nif (max(_from_[0u], _from_[1u]) > ((unnamed.uCoverAt[0u] * 0.5f) - 1f)) {\nreturn -1000000f;\n}\n_cell = (vec2<i32>(floor(((*_at) * unnamed.uCoverAt[1u]))) & vec2((_side - 1i)));\nreturn textureLoad(uCover_t, _cell, 0i).x;\n}\nfn shelterDepth(_at: ptr<function, vec2<f32>>) -> f32 {\nlet _e = (*_at);\nlet _e1 = vec3<f32>(_e.x, _e.y, unnamed.uShelter[0u]);\nreturn textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\n}\nfn landing(_at: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _start: vec3<f32>;\nvar _p: vec3<f32>;\nvar _texel: f32;\nvar _here: f32;\nvar _param: vec2<f32>;\nvar _beside: f32;\nvar _param1: vec2<f32>;\nvar _ahead: f32;\nvar _param2: vec2<f32>;\nvar _step_: f32;\nvar _across: f32;\nvar _top: f32;\nvar _param3: vec2<f32>;\nif (unnamed.uShelter[0u] >= 0f) {\n_start = vec3<f32>((*_at)[0u], unnamed.uCameraPos[1u], (*_at)[1u]);\nlet _e = _start;\n_p = (((unnamed.uShelterMatrix * vec4<f32>(_e.x, _e.y, _e.z, 1f)).xyz * 0.5f) + vec3(0.5f));\nif (max(abs((_p[0u] - 0.5f)), abs((_p[1u] - 0.5f))) > 0.49f) {\nreturn vec4<f32>(0f, 0f, 0f, 0f);\n}\n_texel = (1f / unnamed.uShelter[1u]);\n_param = _p.xy;\nlet _e1 = shelterDepth((&_param));\n_here = _e1;\nif (_here >= 0.9999f) {\nreturn vec4<f32>(0f, 0f, 0f, 0f);\n}\n_param1 = (_p.xy + vec2<f32>(_texel, 0f));\nlet _e2 = shelterDepth((&_param1));\n_beside = _e2;\n_param2 = (_p.xy + vec2<f32>(0f, _texel));\nlet _e3 = shelterDepth((&_param2));\n_ahead = _e3;\n_step_ = (max(abs((_beside - _here)), abs((_ahead - _here))) * unnamed.uShelter[2u]);\n_across = (unnamed.uShelter[3u] * _texel);\nlet _e4 = (_start + ((unnamed.uFallsTo * (_here - _p[2u])) * unnamed.uShelter[2u]));\nreturn vec4<f32>(_e4.x, _e4.y, _e4.z, select(0f, 1f, (_step_ < ((_across * 1.6f) + 0.02f))));\n}\n_param3 = (*_at);\nlet _e5 = coverIn((&_param3));\n_top = _e5;\nif (_top > -900000f) {\nreturn vec4<f32>((*_at)[0u], _top, (*_at)[1u], 1f);\n}\nreturn vec4<f32>((*_at)[0u], unnamed.uSplashAt[0u], (*_at)[1u], unnamed.uSplashAt[1u]);\n}\nfn nearestCopy(_at: ptr<function, vec2<f32>>, _eye: ptr<function, vec2<f32>>, _every: ptr<function, f32>) -> vec2<f32> {\nreturn ((*_at) - (floor(((((*_at) - (*_eye)) / vec2((*_every))) + vec2(0.5f))) * (*_every)));\n}\nfn chance(_a: ptr<function, i32>, _b: ptr<function, i32>, _c: ptr<function, i32>) -> vec3<f32> {\nvar _v: vec3<u32>;\n_v = ((vec3<u32>(bitcast<u32>((*_a)), bitcast<u32>((*_b)), bitcast<u32>((*_c))) * vec3(1664525u)) + vec3(1013904223u));\n_v[0u] = (_v[0u] + (_v[1u] * _v[2u]));\n_v[1u] = (_v[1u] + (_v[2u] * _v[0u]));\n_v[2u] = (_v[2u] + (_v[0u] * _v[1u]));\n_v = (_v ^ (_v >> bitcast<vec3<u32>>(vec3(16u))));\n_v[0u] = (_v[0u] + (_v[1u] * _v[2u]));\n_v[1u] = (_v[1u] + (_v[2u] * _v[0u]));\n_v[2u] = (_v[2u] + (_v[0u] * _v[1u]));\nreturn (vec3<f32>((_v >> bitcast<vec3<u32>>(vec3(8u)))) / vec3(16777216f));\n}\nfn main_1() {\nvar _i: i32;\nvar _own: vec3<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;\nvar _lasts: f32;\nvar _when: f32;\nvar _round: f32;\nvar _age: f32;\nvar _where_: vec3<f32>;\nvar _param3: i32;\nvar _param4: i32;\nvar _param5: i32;\nvar _wide: f32;\nvar _land: vec4<f32>;\nvar _param6: vec2<f32>;\nvar _param7: vec2<f32>;\nvar _param8: f32;\nvar _param9: vec2<f32>;\nvar _toEye: vec3<f32>;\nvar _far: f32;\nvar _size: f32;\nvar _pixel: f32;\nvar _alive: f32;\nvar _alpha: f32;\nvar _corner: vec2<f32>;\nvar _side: vec3<f32>;\nvar _up: vec3<f32>;\nvar _at: vec3<f32>;\nvar _param10: vec3<f32>;\nvar _param11: f32;\nvar _param12: vec3<f32>;\nvar _param13: vec3<f32>;\nvar _phi: bool;\n_i = gl_InstanceIndex_1;\n_param = _i;\n_param1 = 5i;\n_param2 = 3i;\nlet _e = chance((&_param), (&_param1), (&_param2));\n_own = _e;\n_lasts = (mix(0.26f, 0.42f, _own[0u]) * select(1f, 1.5f, (unnamed.uSplashAt[3u] > 1.5f)));\n_when = ((unnamed.uSplash[3u] / _lasts) + (_own[1u] * 64f));\n_round = floor(_when);\n_age = (_when - _round);\nlet _e1 = _round;\n_param3 = _i;\n_param4 = (i32(_e1) & 1023i);\n_param5 = 41i;\nlet _e2 = chance((&_param3), (&_param4), (&_param5));\n_where_ = _e2;\n_wide = (unnamed.uSplash[0u] * 2f);\n_param6 = (_where_.xz * _wide);\n_param7 = unnamed.uCameraPos.xz;\n_param8 = _wide;\nlet _e3 = nearestCopy((&_param6), (&_param7), (&_param8));\n_param9 = _e3;\nlet _e4 = landing((&_param9));\n_land = _e4;\nlet _e5 = (_land[1u] < unnamed.uFogRange[3u]);\n_phi = _e5;\nif !(_e5) {\n_phi = (unnamed.uUnderwater[0u] >= 1f);\n}\nif _phi {\n_land[3u] = 0f;\n}\n_toEye = (unnamed.uCameraPos - _land.xyz);\n_far = max(length(_toEye), 0.001f);\n_size = (unnamed.uSplash[1u] * mix(0.55f, 1.35f, _where_[1u]));\n_pixel = (_far * unnamed.uSplashAt[2u]);\n_alive = clamp(((unnamed.uSplash[2u] - f32(_i)) / ((unnamed.uSplash[2u] * 0.08f) + 1f)), 0f, 1f);\n_alpha = (((((unnamed.uSplashSolid * _land[3u]) * _alive) * smoothstep(1.5f, 5f, (_size / _pixel))) * (1f - smoothstep(0.7f, 1f, (length((_land.xz - unnamed.uCameraPos.xz)) / unnamed.uSplash[0u])))) * (1f - (_age * _age)));\n_corner = vec2<f32>(((f32((gl_VertexIndex_1 & 1i)) * 2f) - 1f), f32((gl_VertexIndex_1 >> bitcast<u32>(1i))));\nvUv = _corner;\nvPiece = vec3<f32>((_where_[1u] * 0.999f), _age, unnamed.uSplashAt[3u]);\nvAlpha = _alpha;\nif (_alpha <= 0.004f) {\nvColor = vec3<f32>(0f, 0f, 0f);\nunnamed_1.gl_Position = vec4<f32>(2f, 2f, 2f, 1f);\nreturn;\n}\n_side = normalize((vec3<f32>(_toEye[2u], 0f, -(_toEye[0u])) + vec3<f32>(0.00001f, 0f, 0f)));\n_up = normalize(mix(vec3<f32>(0f, 1f, 0f), cross((_toEye / vec3(_far)), _side), vec3(0.35f)));\n_at = (((_land.xyz + ((_side * _corner[0u]) * _size)) + (_up * (((_corner[1u] * _size) * 1.1f) - (_size * 0.12f)))) + ((_toEye / vec3(_far)) * 0.01f));\nlet _e6 = unnamed.uSplashAt[3u];\n_param10 = (_land.xyz + vec3<f32>(0f, 0.06f, 0f));\n_param11 = select(0.25f, 1f, (_e6 > 1.5f));\nlet _e7 = lightOn((&_param10), (&_param11));\n_param12 = _e7;\n_param13 = _land.xyz;\nlet _e8 = inTheAir((&_param12), (&_param13));\nvColor = _e8;\nlet _e9 = _at;\nunnamed_1.gl_Position = (unnamed.uViewProj * vec4<f32>(_e9.x, _e9.y, _e9.z, 1f));\nreturn;\n}\n@vertex \nfn main(@builtin(instance_index) gl_InstanceIndex: u32, @builtin(vertex_index) gl_VertexIndex: u32) -> VertexOutput {\ngl_InstanceIndex_1 = i32(gl_InstanceIndex);\ngl_VertexIndex_1 = i32(gl_VertexIndex);\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vUv, vPiece, vAlpha, vColor, unnamed_1.gl_Position);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const FALLING_BINDINGS = {
  "FALLING_FRAG": {
    "uniforms": 1,
    "uniformSize": 16,
    "fields": {
      "uOutputTransform": {
        "offset": 0,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 4,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {}
  },
  "FALLING_VERT": {
    "uniforms": 0,
    "uniformSize": 2384,
    "fields": {
      "uEyeMoves": {
        "offset": 0,
        "size": 12,
        "type": "vec3"
      },
      "uBox": {
        "offset": 16,
        "size": 16,
        "type": "vec4"
      },
      "uPiece": {
        "offset": 32,
        "size": 16,
        "type": "vec4"
      },
      "uSight": {
        "offset": 48,
        "size": 16,
        "type": "vec4"
      },
      "uGone": {
        "offset": 64,
        "size": 64,
        "type": "vec4",
        "length": 4,
        "stride": 16
      },
      "uSizes": {
        "offset": 128,
        "size": 16,
        "type": "vec4"
      },
      "uCarries": {
        "offset": 144,
        "size": 12,
        "type": "vec3"
      },
      "uBlows": {
        "offset": 160,
        "size": 64,
        "type": "vec4",
        "length": 4,
        "stride": 16
      },
      "uBlowPush": {
        "offset": 224,
        "size": 16,
        "type": "vec4"
      },
      "uBlowGoes": {
        "offset": 240,
        "size": 16,
        "type": "vec4"
      },
      "uViewProj": {
        "offset": 256,
        "size": 64,
        "type": "mat4"
      },
      "uCameraPos": {
        "offset": 320,
        "size": 12,
        "type": "vec3"
      },
      "uTint": {
        "offset": 336,
        "size": 16,
        "type": "vec4"
      },
      "uDirectionalDir": {
        "offset": 352,
        "size": 12,
        "type": "vec3"
      },
      "uDirectionalColor": {
        "offset": 368,
        "size": 12,
        "type": "vec3"
      },
      "uAmbient": {
        "offset": 384,
        "size": 12,
        "type": "vec3"
      },
      "uAmbientGround": {
        "offset": 400,
        "size": 12,
        "type": "vec3"
      },
      "uCoverAt": {
        "offset": 416,
        "size": 16,
        "type": "vec4"
      },
      "uShelterMatrix": {
        "offset": 432,
        "size": 64,
        "type": "mat4"
      },
      "uShelter": {
        "offset": 496,
        "size": 16,
        "type": "vec4"
      },
      "uFallsTo": {
        "offset": 512,
        "size": 12,
        "type": "vec3"
      },
      "uSunShadeMatrix": {
        "offset": 528,
        "size": 64,
        "type": "mat4"
      },
      "uSunShadeMoving": {
        "offset": 592,
        "size": 64,
        "type": "mat4"
      },
      "uSunShade": {
        "offset": 656,
        "size": 16,
        "type": "vec4"
      },
      "uSunShadeReach": {
        "offset": 672,
        "size": 8,
        "type": "vec2"
      },
      "uSunShadeLayers": {
        "offset": 680,
        "size": 4,
        "type": "int"
      },
      "uLightCount": {
        "offset": 684,
        "size": 4,
        "type": "int"
      },
      "uLightPos": {
        "offset": 688,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightColor": {
        "offset": 944,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightRadius": {
        "offset": 1200,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLightWeight": {
        "offset": 1456,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLightFalloff": {
        "offset": 1712,
        "size": 4,
        "type": "int"
      },
      "uLightDir": {
        "offset": 1728,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightCone": {
        "offset": 1984,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uFogColor": {
        "offset": 2240,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 2256,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 2272,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 2288,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwater": {
        "offset": 2304,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterRise": {
        "offset": 2320,
        "size": 16,
        "type": "vec4"
      },
      "uFogLayer2": {
        "offset": 2336,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 2352,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 2368,
        "size": 16,
        "type": "vec4"
      }
    },
    "textures": {
      "uCover": {
        "texture": 16,
        "sampler": 17,
        "type": "sampler2D"
      },
      "uSunShadows": {
        "texture": 18,
        "sampler": 19,
        "type": "sampler2DArray",
        "share": "shadow"
      }
    }
  },
  "SPLASH_FRAG": {
    "uniforms": 1,
    "uniformSize": 16,
    "fields": {
      "uOutputTransform": {
        "offset": 0,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 4,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {}
  },
  "SPLASH_VERT": {
    "uniforms": 0,
    "uniformSize": 2176,
    "fields": {
      "uSplash": {
        "offset": 0,
        "size": 16,
        "type": "vec4"
      },
      "uSplashAt": {
        "offset": 16,
        "size": 16,
        "type": "vec4"
      },
      "uSplashSolid": {
        "offset": 32,
        "size": 4,
        "type": "float"
      },
      "uViewProj": {
        "offset": 48,
        "size": 64,
        "type": "mat4"
      },
      "uCameraPos": {
        "offset": 112,
        "size": 12,
        "type": "vec3"
      },
      "uTint": {
        "offset": 128,
        "size": 16,
        "type": "vec4"
      },
      "uDirectionalDir": {
        "offset": 144,
        "size": 12,
        "type": "vec3"
      },
      "uDirectionalColor": {
        "offset": 160,
        "size": 12,
        "type": "vec3"
      },
      "uAmbient": {
        "offset": 176,
        "size": 12,
        "type": "vec3"
      },
      "uAmbientGround": {
        "offset": 192,
        "size": 12,
        "type": "vec3"
      },
      "uCoverAt": {
        "offset": 208,
        "size": 16,
        "type": "vec4"
      },
      "uShelterMatrix": {
        "offset": 224,
        "size": 64,
        "type": "mat4"
      },
      "uShelter": {
        "offset": 288,
        "size": 16,
        "type": "vec4"
      },
      "uFallsTo": {
        "offset": 304,
        "size": 12,
        "type": "vec3"
      },
      "uSunShadeMatrix": {
        "offset": 320,
        "size": 64,
        "type": "mat4"
      },
      "uSunShadeMoving": {
        "offset": 384,
        "size": 64,
        "type": "mat4"
      },
      "uSunShade": {
        "offset": 448,
        "size": 16,
        "type": "vec4"
      },
      "uSunShadeReach": {
        "offset": 464,
        "size": 8,
        "type": "vec2"
      },
      "uSunShadeLayers": {
        "offset": 472,
        "size": 4,
        "type": "int"
      },
      "uLightCount": {
        "offset": 476,
        "size": 4,
        "type": "int"
      },
      "uLightPos": {
        "offset": 480,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightColor": {
        "offset": 736,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightRadius": {
        "offset": 992,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLightWeight": {
        "offset": 1248,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLightFalloff": {
        "offset": 1504,
        "size": 4,
        "type": "int"
      },
      "uLightDir": {
        "offset": 1520,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightCone": {
        "offset": 1776,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uFogColor": {
        "offset": 2032,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 2048,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 2064,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 2080,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwater": {
        "offset": 2096,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterRise": {
        "offset": 2112,
        "size": 16,
        "type": "vec4"
      },
      "uFogLayer2": {
        "offset": 2128,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 2144,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 2160,
        "size": 16,
        "type": "vec4"
      }
    },
    "textures": {
      "uCover": {
        "texture": 16,
        "sampler": 17,
        "type": "sampler2D"
      },
      "uSunShadows": {
        "texture": 18,
        "sampler": 19,
        "type": "sampler2DArray",
        "share": "shadow"
      }
    }
  }
} as const;
