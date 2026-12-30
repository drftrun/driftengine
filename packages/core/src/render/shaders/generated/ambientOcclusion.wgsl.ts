/*
 * Generated from ../ambientOcclusion.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const AO_BLUR_FRAG_WGSL = "struct Uniforms {\nuStep: vec2<f32>,\nuDepthToViewZ: vec4<f32>,\nuAoScale: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(34) \nvar uDepth_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uDepth_s: sampler;\nvar<private> vUv_1: vec2<f32>;\n@group(0) @binding(32) \nvar uAo_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uAo_s: sampler;\nvar<private> fragColor: f32;\nfn viewZ(_depth: ptr<function, f32>) -> f32 {\nvar _ndc: f32;\n_ndc = (1f - ((*_depth) * 2f));\nreturn (((unnamed.uDepthToViewZ[0u] * _ndc) + unnamed.uDepthToViewZ[1u]) / ((unnamed.uDepthToViewZ[2u] * _ndc) + unnamed.uDepthToViewZ[3u]));\n}\nfn main_1() {\nvar _depth: f32;\nvar _own: f32;\nvar _centre: f32;\nvar _param: f32;\nvar _inverse: f32;\nvar _stepAfter: f32;\nvar _param1: f32;\nvar _stepBefore: f32;\nvar _param2: f32;\nvar _slope: f32;\nvar _sum: f32;\nvar _weight: f32;\nvar _i: i32;\nvar _uv: vec2<f32>;\nvar _z: f32;\nvar _param3: f32;\nvar _w: f32;\nvar _blurred: f32;\nvar _local: f32;\n_depth = textureSampleLevel(uDepth_t, uDepth_s, vUv_1, 0f).x;\n_own = textureSampleLevel(uAo_t, uAo_s, vUv_1, 0f).x;\nif (_depth <= 0f) {\nfragColor = min((_own * unnamed.uAoScale), 1f);\nreturn;\n}\n_param = _depth;\nlet _e = viewZ((&_param));\n_centre = _e;\n_inverse = (1f / _centre);\n_param1 = textureSampleLevel(uDepth_t, uDepth_s, (vUv_1 + unnamed.uStep), 0f).x;\nlet _e1 = viewZ((&_param1));\n_stepAfter = ((1f / _e1) - _inverse);\nlet _e2 = _inverse;\n_param2 = textureSampleLevel(uDepth_t, uDepth_s, (vUv_1 - unnamed.uStep), 0f).x;\nlet _e3 = viewZ((&_param2));\n_stepBefore = (_e2 - (1f / _e3));\n_slope = select(_stepBefore, _stepAfter, (abs(_stepAfter) < abs(_stepBefore)));\n_sum = 0f;\n_weight = 0f;\n_i = -3i;\nloop {\nif (_i <= 4i) {\n_uv = (vUv_1 + (unnamed.uStep * f32(_i)));\n_param3 = textureSampleLevel(uDepth_t, uDepth_s, _uv, 0f).x;\nlet _e4 = viewZ((&_param3));\n_z = _e4;\n_w = max(0f, (1f - (abs(((_z * (_inverse + (_slope * f32(_i)))) - 1f)) / 0.02f)));\n_sum = (_sum + (textureSampleLevel(uAo_t, uAo_s, _uv, 0f).x * _w));\n_weight = (_weight + _w);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nif (_weight > 0f) {\n_local = (_sum / _weight);\n} else {\n_local = _own;\n}\n_blurred = _local;\nfragColor = min((_blurred * unnamed.uAoScale), 1f);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) f32 {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

export const AO_FRAG_WGSL = "struct Uniforms {\nuProjScale: vec2<f32>,\nuInvProjection: mat4x4<f32>,\nuRadius: f32,\nuFade: vec2<f32>,\nuUpInView: vec3<f32>,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vUv_1: vec2<f32>;\n@group(0) @binding(32) \nvar uDepth_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uDepth_s: sampler;\nvar<private> fragColor: f32;\nvar<private> gl_FragCoord_1: vec4<f32>;\nfn gtaoArc(_h0_: ptr<function, f32>, _h1_: ptr<function, f32>, _normal: ptr<function, f32>) -> f32 {\nvar _c: f32;\nvar _s2_: f32;\n_c = cos((*_normal));\n_s2_ = (2f * sin((*_normal)));\nreturn ((0.25f * ((-(cos(((2f * (*_h0_)) - (*_normal)))) + _c) + ((*_h0_) * _s2_))) + (0.25f * ((-(cos(((2f * (*_h1_)) - (*_normal)))) + _c) + ((*_h1_) * _s2_))));\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn viewPosition(_uv: ptr<function, vec2<f32>>, _depth: ptr<function, f32>) -> vec3<f32> {\nvar _clip: vec4<f32>;\nvar _view: vec4<f32>;\nlet _e = (((*_uv) * 2f) - vec2(1f));\n_clip = vec4<f32>(_e.x, _e.y, (1f - ((*_depth) * 2f)), 1f);\n_view = (unnamed.uInvProjection * _clip);\nreturn (_view.xyz / vec3(_view[3u]));\n}\nfn main_1() {\nvar _stepX: vec2<f32>;\nvar _stepY: vec2<f32>;\nvar _depth: f32;\nvar _p: vec3<f32>;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _dpdx_: vec3<f32>;\nvar _dpdy_: vec3<f32>;\nvar _faded: f32;\nvar _local: f32;\nvar _hidden: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _right: vec3<f32>;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _left: vec3<f32>;\nvar _param6: vec2<f32>;\nvar _param7: f32;\nvar _down: vec3<f32>;\nvar _param8: vec2<f32>;\nvar _param9: f32;\nvar _up: vec3<f32>;\nvar _param10: vec2<f32>;\nvar _param11: f32;\nvar _here: f32;\nvar _edgeFloor: f32;\nvar _rightGap: f32;\nvar _leftGap: f32;\nvar _downGap: f32;\nvar _upGap: f32;\nvar _n: vec3<f32>;\nvar _toEye: vec3<f32>;\nvar _reach: vec2<f32>;\nvar _tile: f32;\nvar _turn: f32;\nvar _stagger: f32;\nvar _pixel: vec2<f32>;\nvar _visible: f32;\nvar _slice: i32;\nvar _angle: f32;\nvar _screen: vec2<f32>;\nvar _along: vec3<f32>;\nvar _param12: vec2<f32>;\nvar _param13: f32;\nvar _across: vec3<f32>;\nvar _axis: vec3<f32>;\nvar _projected: vec3<f32>;\nvar _projectedLength: f32;\nvar _normalAngle: f32;\nvar _horizon0_: f32;\nvar _horizon1_: f32;\nvar _k: i32;\nvar _t: f32;\nvar _stride: vec2<f32>;\nvar _side: i32;\nvar _uv: vec2<f32>;\nvar _local1: vec2<f32>;\nvar _sampled: f32;\nvar _v: vec3<f32>;\nvar _param14: vec2<f32>;\nvar _param15: f32;\nvar _distance2_: f32;\nvar _cosine: f32;\nvar _fade: f32;\nvar _local2: f32;\nvar _local3: f32;\nvar _h0: f32;\nvar _h1: f32;\nvar _param16: f32;\nvar _param17: f32;\nvar _param18: f32;\n_stepX = dpdx(vUv_1);\n_stepY = dpdy(vUv_1);\n_depth = textureSampleLevel(uDepth_t, uDepth_s, vUv_1, 0f).x;\n_param = vUv_1;\n_param1 = _depth;\nlet _e = viewPosition((&_param), (&_param1));\n_p = _e;\n_dpdx_ = dpdx(_p);\n_dpdy_ = dpdy(_p);\nif (_depth <= 0f) {\nfragColor = 1f;\nreturn;\n}\nif (unnamed.uFade[0u] < 0f) {\n_local = 0f;\n} else {\n_local = clamp(((length(_p) - unnamed.uFade[0u]) / max(unnamed.uFade[1u], 0.0001f)), 0f, 1f);\n}\n_faded = _local;\nif (dot(unnamed.uUpInView, unnamed.uUpInView) > 0f) {\nlet _e1 = unnamed.uFogMedium[2u];\nlet _e2 = _p;\nlet _e3 = unnamed.uUpInView;\n_param2 = length(_p);\n_param3 = (_e1 + dot(_e2, _e3));\nlet _e4 = mediumFog((&_param2), (&_param3));\n_hidden = _e4;\n_faded = max(_faded, _hidden);\n}\nif (_faded >= 0.99f) {\nfragColor = 0.5f;\nreturn;\n}\nlet _e5 = textureSampleLevel(uDepth_t, uDepth_s, (vUv_1 + _stepX), 0f);\n_param4 = (vUv_1 + _stepX);\n_param5 = _e5.x;\nlet _e6 = viewPosition((&_param4), (&_param5));\n_right = _e6;\nlet _e7 = textureSampleLevel(uDepth_t, uDepth_s, (vUv_1 - _stepX), 0f);\n_param6 = (vUv_1 - _stepX);\n_param7 = _e7.x;\nlet _e8 = viewPosition((&_param6), (&_param7));\n_left = _e8;\nlet _e9 = textureSampleLevel(uDepth_t, uDepth_s, (vUv_1 + _stepY), 0f);\n_param8 = (vUv_1 + _stepY);\n_param9 = _e9.x;\nlet _e10 = viewPosition((&_param8), (&_param9));\n_down = _e10;\nlet _e11 = textureSampleLevel(uDepth_t, uDepth_s, (vUv_1 - _stepY), 0f);\n_param10 = (vUv_1 - _stepY);\n_param11 = _e11.x;\nlet _e12 = viewPosition((&_param10), (&_param11));\n_up = _e12;\n_here = -(_p[2u]);\n_edgeFloor = (0.05f * _here);\n_rightGap = abs((-(_right[2u]) - _here));\n_leftGap = abs((-(_left[2u]) - _here));\n_downGap = abs((-(_down[2u]) - _here));\n_upGap = abs((-(_up[2u]) - _here));\nif (_rightGap > ((_leftGap * 8f) + _edgeFloor)) {\n_dpdx_ = (_p - _left);\n} else {\nif (_leftGap > ((_rightGap * 8f) + _edgeFloor)) {\n_dpdx_ = (_right - _p);\n}\n}\nif (_downGap > ((_upGap * 8f) + _edgeFloor)) {\n_dpdy_ = (_p - _up);\n} else {\nif (_upGap > ((_downGap * 8f) + _edgeFloor)) {\n_dpdy_ = (_down - _p);\n}\n}\n_n = normalize(cross(_dpdx_, _dpdy_));\nif (dot(_n, _p) > 0f) {\n_n = -(_n);\n}\n_toEye = normalize(-(_p));\n_reach = min((((unnamed.uProjScale * unnamed.uRadius) * 0.5f) / vec2(max(-(_p[2u]), 0.001f))), vec2<f32>(0.06f, 0.06f));\nlet _e13 = gl_FragCoord_1[0u];\nlet _e14 = gl_FragCoord_1[1u];\n_tile = ((_e13 - (floor((_e13 / 4f)) * 4f)) + (4f * (_e14 - (floor((_e14 / 4f)) * 4f))));\n_turn = (_tile * 0.098174766f);\n_stagger = fract((_tile * 0.618034f));\n_pixel = vec2<f32>(length(_stepX), length(_stepY));\n_visible = 0f;\n_slice = 0i;\nloop {\nif (_slice < 2i) {\n_angle = (_turn + (f32(_slice) * 1.5707964f));\n_screen = vec2<f32>(((cos(_angle) * _pixel[0u]) / _pixel[1u]), sin(_angle));\n_param12 = (vUv_1 + (_screen * 0.001f));\n_param13 = _depth;\nlet _e15 = viewPosition((&_param12), (&_param13));\n_along = normalize((_e15 - _p));\n_across = normalize((_along - (_toEye * dot(_along, _toEye))));\n_axis = cross(_across, _toEye);\n_projected = (_n - (_axis * dot(_n, _axis)));\n_projectedLength = length(_projected);\nif (_projectedLength < 0.0001f) {\ncontinue;\n}\n_normalAngle = atan2(dot(_projected, _across), dot(_projected, _toEye));\n_horizon0_ = -1f;\n_horizon1_ = -1f;\n_k = 0i;\nloop {\nif (_k < 6i) {\n_t = ((f32(_k) + _stagger) / 6f);\n_stride = ((_screen * _reach[1u]) * ((_t * _t) + 0.013888889f));\n_side = 0i;\nloop {\nif (_side < 2i) {\nif (_side == 0i) {\n_local1 = (vUv_1 - _stride);\n} else {\n_local1 = (vUv_1 + _stride);\n}\n_uv = _local1;\n_sampled = textureSampleLevel(uDepth_t, uDepth_s, _uv, 0f).x;\nif (_sampled <= 0f) {\ncontinue;\n}\n_param14 = _uv;\n_param15 = _sampled;\nlet _e16 = viewPosition((&_param14), (&_param15));\n_v = (_e16 - _p);\n_distance2_ = dot(_v, _v);\nif (_distance2_ < 0.00000001f) {\ncontinue;\n}\n_cosine = (dot(_v, _toEye) * inverseSqrt(_distance2_));\n_fade = clamp((1f - (_distance2_ / (unnamed.uRadius * unnamed.uRadius))), 0f, 1f);\n_cosine = mix(-1f, _cosine, _fade);\nif (_side == 0i) {\nif (_cosine > _horizon0_) {\n_local2 = _cosine;\n} else {\n_local2 = mix(_horizon0_, _cosine, 0.2f);\n}\n_horizon0_ = _local2;\n} else {\nif (_cosine > _horizon1_) {\n_local3 = _cosine;\n} else {\n_local3 = mix(_horizon1_, _cosine, 0.2f);\n}\n_horizon1_ = _local3;\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_side = (_side + 1i);\n}\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_k = (_k + 1i);\n}\n}\n_h0 = max(-(acos(clamp(_horizon0_, -1f, 1f))), (_normalAngle - 1.5707963f));\n_h1 = min(acos(clamp(_horizon1_, -1f, 1f)), (_normalAngle + 1.5707963f));\nlet _e17 = _projectedLength;\n_param16 = _h0;\n_param17 = _h1;\n_param18 = _normalAngle;\nlet _e18 = gtaoArc((&_param16), (&_param17), (&_param18));\n_visible = (_visible + (_e17 * _e18));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_slice = (_slice + 1i);\n}\n}\nfragColor = clamp((mix((_visible / 2f), 1f, _faded) * 0.5f), 0f, 1f);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>, @builtin(position) gl_FragCoord: vec4<f32>) -> @location(0) f32 {\nvUv_1 = vUv;\ngl_FragCoord_1 = gl_FragCoord;\nmain_1();\nreturn fragColor;\n}\n";

export const AO_HALF_DEPTH_FRAG_WGSL = "struct Uniforms {\nuHalf: vec2<f32>,\n}\nvar<private> vUv_1: vec2<f32>;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(32) \nvar uDepth_t: texture_2d<f32>;\nvar<private> fragColor: f32;\n@group(0) @binding(33) \nvar uDepth_s: sampler;\nfn main_1() {\nvar _at: vec2<i32>;\n_at = min((vec2<i32>((vUv_1 * unnamed.uHalf)) * vec2(2i)), (vec2<i32>(textureDimensions(uDepth_t, 0i)) - vec2(1i)));\nfragColor = textureLoad(uDepth_t, _at, 0i).x;\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) f32 {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

export const AO_UPSAMPLE_FRAG_WGSL = "struct Uniforms {\nuHalf: vec2<f32>,\nuDepthToViewZ: vec4<f32>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(36) \nvar uDepth_t: texture_2d<f32>;\nvar<private> vUv_1: vec2<f32>;\nvar<private> fragColor: f32;\n@group(0) @binding(32) \nvar uAo_t: texture_2d<f32>;\n@group(0) @binding(34) \nvar uHalfDepth_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uAo_s: sampler;\n@group(0) @binding(35) \nvar uHalfDepth_s: sampler;\n@group(0) @binding(37) \nvar uDepth_s: sampler;\nfn stepOf(_before: ptr<function, f32>, _here: ptr<function, f32>, _after: ptr<function, f32>) -> f32 {\nvar _ahead: f32;\nvar _behind: f32;\n_ahead = ((*_after) - (*_here));\n_behind = ((*_here) - (*_before));\nreturn select(_behind, _ahead, (abs(_ahead) < abs(_behind)));\n}\nfn viewZ(_depth: ptr<function, f32>) -> f32 {\nvar _ndc: f32;\n_ndc = (1f - ((*_depth) * 2f));\nreturn (((unnamed.uDepthToViewZ[0u] * _ndc) + unnamed.uDepthToViewZ[1u]) / ((unnamed.uDepthToViewZ[2u] * _ndc) + unnamed.uDepthToViewZ[3u]));\n}\nfn inverseAt(_at: ptr<function, vec2<i32>>, _last: ptr<function, vec2<i32>>) -> f32 {\nvar _param: f32;\n_param = textureLoad(uDepth_t, clamp((*_at), vec2<i32>(0i, 0i), (*_last)), 0i).x;\nlet _e = viewZ((&_param));\nreturn (1f / _e);\n}\nfn main_1() {\nvar _size: vec2<i32>;\nvar _last: vec2<i32>;\nvar _at: vec2<i32>;\nvar _depth: f32;\nvar _here: f32;\nvar _param: f32;\nvar _slope: vec2<f32>;\nvar _param1: vec2<i32>;\nvar _param2: vec2<i32>;\nvar _param3: vec2<i32>;\nvar _param4: vec2<i32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: vec2<i32>;\nvar _param9: vec2<i32>;\nvar _param10: vec2<i32>;\nvar _param11: vec2<i32>;\nvar _param12: f32;\nvar _param13: f32;\nvar _param14: f32;\nvar _place: vec2<f32>;\nvar _base: vec2<f32>;\nvar _part: vec2<f32>;\nvar _lastHalf: vec2<i32>;\nvar _sum: f32;\nvar _weight: f32;\nvar _nearest: f32;\nvar _nearestOff: f32;\nvar _i: i32;\nvar _way: vec2<i32>;\nvar _small: vec2<i32>;\nvar _ao: f32;\nvar _z: f32;\nvar _param15: f32;\nvar _away: vec2<f32>;\nvar _off: f32;\nvar _w: f32;\nvar _local: f32;\n_size = vec2<i32>(textureDimensions(uDepth_t, 0i));\n_last = (_size - vec2(1i));\n_at = min(vec2<i32>((vUv_1 * vec2<f32>(_size))), _last);\n_depth = textureLoad(uDepth_t, _at, 0i).x;\nif (_depth <= 0f) {\nfragColor = 1f;\nreturn;\n}\n_param = _depth;\nlet _e = viewZ((&_param));\n_here = (1f / _e);\n_param1 = (_at - vec2<i32>(1i, 0i));\n_param2 = _last;\nlet _e1 = inverseAt((&_param1), (&_param2));\n_param3 = (_at + vec2<i32>(1i, 0i));\n_param4 = _last;\nlet _e2 = inverseAt((&_param3), (&_param4));\n_param5 = _e1;\n_param6 = _here;\n_param7 = _e2;\nlet _e3 = stepOf((&_param5), (&_param6), (&_param7));\n_param8 = (_at - vec2<i32>(0i, 1i));\n_param9 = _last;\nlet _e4 = inverseAt((&_param8), (&_param9));\n_param10 = (_at + vec2<i32>(0i, 1i));\n_param11 = _last;\nlet _e5 = inverseAt((&_param10), (&_param11));\n_param12 = _e4;\n_param13 = _here;\n_param14 = _e5;\nlet _e6 = stepOf((&_param12), (&_param13), (&_param14));\n_slope = vec2<f32>(_e3, _e6);\n_place = ((vUv_1 * unnamed.uHalf) - vec2(0.5f));\n_base = floor(_place);\n_part = (_place - _base);\n_lastHalf = (vec2<i32>(unnamed.uHalf) - vec2(1i));\n_sum = 0f;\n_weight = 0f;\n_nearest = 1f;\n_nearestOff = 1000000000000000000000000000000f;\n_i = 0i;\nloop {\nif (_i < 4i) {\n_way = vec2<i32>((_i & 1i), (_i >> bitcast<u32>(1i)));\n_small = clamp((vec2<i32>(_base) + _way), vec2<i32>(0i, 0i), _lastHalf);\n_ao = textureLoad(uAo_t, _small, 0i).x;\n_param15 = textureLoad(uHalfDepth_t, _small, 0i).x;\nlet _e7 = viewZ((&_param15));\n_z = _e7;\n_away = vec2<f32>((min((_small * vec2(2i)), _last) - _at));\n_off = abs(((_z * (_here + dot(_slope, _away))) - 1f));\n_w = max(0f, (1f - (_off / 0.02f)));\n_w = (_w * (mix((1f - _part[0u]), _part[0u], f32(_way[0u])) * mix((1f - _part[1u]), _part[1u], f32(_way[1u]))));\n_sum = (_sum + (_ao * _w));\n_weight = (_weight + _w);\nif (_off < _nearestOff) {\n_nearestOff = _off;\n_nearest = _ao;\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nif (_weight > 0.001f) {\n_local = (_sum / _weight);\n} else {\n_local = _nearest;\n}\nfragColor = _local;\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) f32 {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const AMBIENTOCCLUSION_BINDINGS = {
  "AO_BLUR_FRAG": {
    "uniforms": 1,
    "uniformSize": 48,
    "fields": {
      "uStep": {
        "offset": 0,
        "size": 8,
        "type": "vec2"
      },
      "uDepthToViewZ": {
        "offset": 16,
        "size": 16,
        "type": "vec4"
      },
      "uAoScale": {
        "offset": 32,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uAo": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      },
      "uDepth": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      }
    }
  },
  "AO_FRAG": {
    "uniforms": 1,
    "uniformSize": 256,
    "fields": {
      "uProjScale": {
        "offset": 0,
        "size": 8,
        "type": "vec2"
      },
      "uInvProjection": {
        "offset": 16,
        "size": 64,
        "type": "mat4"
      },
      "uRadius": {
        "offset": 80,
        "size": 4,
        "type": "float"
      },
      "uFade": {
        "offset": 88,
        "size": 8,
        "type": "vec2"
      },
      "uUpInView": {
        "offset": 96,
        "size": 12,
        "type": "vec3"
      },
      "uFogColor": {
        "offset": 112,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 128,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 144,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 160,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwater": {
        "offset": 176,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterRise": {
        "offset": 192,
        "size": 16,
        "type": "vec4"
      },
      "uFogLayer2": {
        "offset": 208,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 224,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 240,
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
  "AO_HALF_DEPTH_FRAG": {
    "uniforms": 1,
    "uniformSize": 16,
    "fields": {
      "uHalf": {
        "offset": 0,
        "size": 8,
        "type": "vec2"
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
  "AO_UPSAMPLE_FRAG": {
    "uniforms": 1,
    "uniformSize": 32,
    "fields": {
      "uHalf": {
        "offset": 0,
        "size": 8,
        "type": "vec2"
      },
      "uDepthToViewZ": {
        "offset": 16,
        "size": 16,
        "type": "vec4"
      }
    },
    "textures": {
      "uAo": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      },
      "uHalfDepth": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      },
      "uDepth": {
        "texture": 36,
        "sampler": 37,
        "type": "sampler2D"
      }
    }
  }
} as const;
