/*
 * Generated from ../waterWet.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const WATER_WET_FRAG_WGSL = "struct Uniforms {\nuCameraPos: vec3<f32>,\nuTime: f32,\nuGridOrigin: vec2<f32>,\nuGridHalf: vec2<f32>,\nuNearHalf: vec2<f32>,\nuGridForward: vec2<f32>,\nuWaveGain: f32,\nuFoamGain: f32,\nuWaterLevel: f32,\nuDirectionalDir: vec3<f32>,\nuDirectionalColor: vec3<f32>,\nuAmbient: vec3<f32>,\nuEdge: vec3<f32>,\nuWetReach: f32,\nuLightCount: i32,\nuLightPos: array<vec3<f32>, 16>,\nuLightColor: array<vec3<f32>, 16>,\nuLightRadius: array<vec4<f32>, 16>,\nuLightWeight: array<vec4<f32>, 16>,\nuLightFalloff: i32,\nuLightDir: array<vec3<f32>, 16>,\nuLightCone: array<vec4<f32>, 16>,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwaterFactor: f32,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuDryCount: i32,\nuDryPlace: array<vec4<f32>, 8>,\nuDrySize: array<vec4<f32>, 8>,\nuRippleClock: f32,\nuDetailWind: vec4<f32>,\nuDepthToWorld: mat4x4<f32>,\nuWorldToDepth: mat4x4<f32>,\nuInvViewport: vec2<f32>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(32) \nvar uDetail_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uDetail_s: sampler;\n@group(0) @binding(34) \nvar uSceneDepth_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uSceneDepth_s: sampler;\nvar<private> vUv_1: vec2<f32>;\nvar<private> outColor: vec4<f32>;\nfn mediumColor() -> vec3<f32> {\nreturn mix(unnamed.uFogColor, unnamed.uUnderwaterColor, vec3(unnamed.uUnderwaterFactor));\n}\nfn lampsOnFoam(_lamps: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn ((*_lamps) / vec3((1f + (0.9f * max((*_lamps)[0u], max((*_lamps)[1u], (*_lamps)[2u]))))));\n}\nfn lampReach(_i: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _squareSmooth: ptr<function, bool>, _lightDir: ptr<function, vec3<f32>>) -> f32 {\nvar _toLight: vec3<f32>;\nvar _lightDist: f32;\nvar _exponent: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window: f32;\n_toLight = ((unnamed.uLightPos[(*_i)]) - (*_at));\n_lightDist = length(_toLight);\n_exponent = (unnamed.uLightCone[(*_i)][2u]);\nif (_exponent > 0f) {\n_reach = (_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _exponent);\n} else {\nif ((unnamed.uLightFalloff & 1i) == 1i) {\n_window = clamp((1f - pow((_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window * _window) / max((_lightDist * _lightDist), 0.01f));\n} else {\n_falloff = clamp((1f - (_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f))), 0f, 1f);\nif (*_squareSmooth) {\n_falloff = (_falloff * _falloff);\n}\n}\n}\n(*_lightDir) = (_toLight / vec3(max(_lightDist, 0.0001f)));\n_falloff = (_falloff * smoothstep((unnamed.uLightCone[(*_i)][1u]), (unnamed.uLightCone[(*_i)][0u]), dot(-((*_lightDir)), (unnamed.uLightDir[(*_i)]))));\nreturn (_falloff * (unnamed.uLightWeight[(*_i)][0u]));\n}\nfn lampAt(_i: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _lightDir: ptr<function, vec3<f32>>) -> f32 {\nvar _param: i32;\nvar _param1: vec3<f32>;\nvar _param2: bool;\nvar _param3: vec3<f32>;\n_param = (*_i);\n_param1 = (*_at);\n_param2 = false;\nlet _e = lampReach((&_param), (&_param1), (&_param2), (&_param3));\n(*_lightDir) = _param3;\nreturn _e;\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _wetLinear: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _wet: f32;\nvar _phi: bool;\nlet _e = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e;\nif _e {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (unnamed.uUnderwaterFactor <= 0f) {\nreturn _ramp;\n}\n_wetLinear = (unnamed.uFogMedium[3u] * (*_dist));\nreturn mix(_ramp, (1f - exp2(((-(_wetLinear) * _wetLinear) * 1.442695f))), unnamed.uUnderwaterFactor);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = hazeDepth((&_param), (&_param1));\n_local1 = (1f - max(exp(-(_e1)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (unnamed.uUnderwaterFactor <= 0f) {\nreturn _air;\n}\n_wet = (unnamed.uFogMedium[3u] * (*_dist));\nreturn mix(_air, (1f - exp2(((-(_wet) * _wet) * 1.442695f))), unnamed.uUnderwaterFactor);\n}\nfn laced(_lace: ptr<function, vec3<f32>>, _cover: ptr<function, f32>) -> f32 {\nvar _soft: f32;\nvar _deep: f32;\nvar _cut: f32;\n_soft = mix(0.16f, 0.5f, (*_lace)[1u]);\n_deep = ((((*_lace)[0u] - 1f) + (*_cover)) / _soft);\n_cut = (smoothstep(-1f, 1f, _deep) * mix(1f, smoothstep(0.1f, 0.9f, ((*_lace)[2u] + (0.3f * _deep))), 0.6f));\nreturn (mix(_cut, (0.6f * (*_cover)), (*_lace)[1u]) * smoothstep(0.02f, 0.12f, (*_cover)));\n}\nfn laceAt(_p: ptr<function, vec2<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>, _t: ptr<function, f32>) -> vec3<f32> {\nvar _turn: mat2x2<f32>;\nvar _wide: f32;\nvar _a: f32;\nvar _b: f32;\nvar _taken: f32;\nvar _seen: f32;\nvar _bubbles: f32;\nvar _small: f32;\n_turn = mat2x2<f32>(vec2<f32>(0.8f, 0.6f), vec2<f32>(-0.6f, 0.8f));\n_wide = 4.503f;\n_a = textureSampleGrad(uDetail_t, uDetail_s, (((*_p) + (vec2<f32>(0.034f, -0.021f) * (*_t))) / vec2(1.9f)), ((*_dx) / vec2(1.9f)), ((*_dy) / vec2(1.9f))).w;\n_b = textureSampleGrad(uDetail_t, uDetail_s, (((_turn * (*_p)) - (vec2<f32>(0.027f, 0.038f) * (*_t))) / vec2(_wide)), ((_turn * (*_dx)) / vec2(_wide)), ((_turn * (*_dy)) / vec2(_wide))).w;\n_taken = max(length((*_dx)), length((*_dy)));\n_seen = sqrt((length((*_dx)) * length((*_dy))));\n_bubbles = 0.5f;\nif (_seen < 0.03f) {\n_small = 0.437f;\n_bubbles = textureSampleGrad(uDetail_t, uDetail_s, (((*_p) + (vec2<f32>(0.034f, -0.021f) * (*_t))) / vec2(_small)), ((*_dx) / vec2(_small)), ((*_dy) / vec2(_small))).w;\n_bubbles = mix(_bubbles, 0.5f, smoothstep(0.008f, 0.03f, _seen));\n}\nreturn vec3<f32>(smoothstep(0f, 1f, ((0.6f * _a) + (0.4f * _b))), smoothstep(0.012f, 0.09f, _taken), _bubbles);\n}\nfn patchOf(_pattern: ptr<function, vec2<f32>>) -> f32 {\nreturn (0.15f + (1.5f * smoothstep(0.15f, 0.95f, ((0.5f + (0.8f * (*_pattern)[0u])) + (0.5f * (*_pattern)[1u])))));\n}\nfn chopAt(_foamGain: ptr<function, f32>, _roughness: ptr<function, f32>) -> f32 {\nreturn ((0.01f + (0.16f * clamp((*_foamGain), 0f, 1f))) * min((*_roughness), 2f));\n}\nfn detailAt(_p: ptr<function, vec2<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>, _t: ptr<function, f32>, _pattern: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _w: vec2<f32>;\nvar _toWind: mat2x2<f32>;\nvar _tile: f32;\nvar _q: vec2<f32>;\nvar _qx: vec2<f32>;\nvar _qy: vec2<f32>;\nvar _a: vec4<f32>;\nvar _turn: mat2x2<f32>;\nvar _wide: f32;\nvar _r: vec2<f32>;\nvar _b: vec4<f32>;\nvar _sa: vec2<f32>;\nvar _sb: vec2<f32>;\nvar _va: f32;\nvar _vb: f32;\n_w = unnamed.uDetailWind.xy;\n_toWind = mat2x2<f32>(vec2<f32>(_w[0u], -(_w[1u])), vec2<f32>(_w[1u], _w[0u]));\n_tile = unnamed.uDetailWind[2u];\n_q = (_toWind * (*_p));\n_qx = (_toWind * (*_dx));\n_qy = (_toWind * (*_dy));\n_a = textureSampleGrad(uDetail_t, uDetail_s, ((_q + vec2<f32>(((*_t) * 0.31f), ((*_t) * 0.07f))) / vec2(_tile)), (_qx / vec2(_tile)), (_qy / vec2(_tile)));\n_turn = mat2x2<f32>(vec2<f32>(0.8f, 0.6f), vec2<f32>(-0.6f, 0.8f));\n_wide = (_tile * 2.71f);\n_r = (_turn * _q);\n_b = textureSampleGrad(uDetail_t, uDetail_s, ((_r + vec2<f32>((-((*_t)) * 0.12f), ((*_t) * 0.23f))) / vec2(_wide)), ((_turn * _qx) / vec2(_wide)), ((_turn * _qy) / vec2(_wide)));\n_sa = ((_a.xy * 2f) - vec2(1f));\n_sb = (transpose(_turn) * ((_b.xy * 2f) - vec2(1f)));\n_va = max(((_a[2u] * 2f) - dot(((_a.xy * 2f) - vec2(1f)), ((_a.xy * 2f) - vec2(1f)))), 0f);\n_vb = max(((_b[2u] * 2f) - dot(((_b.xy * 2f) - vec2(1f)), ((_b.xy * 2f) - vec2(1f)))), 0f);\n(*_pattern) = vec2<f32>(_sa[0u], _sb[1u]);\nlet _e = (transpose(_toWind) * (_sa + (_sb * 0.7f)));\nreturn vec3<f32>(_e.x, _e.y, (_va + (0.49f * _vb)));\n}\nfn lapOf(_phase: ptr<function, vec4<f32>>, _away: ptr<function, vec2<f32>>, _wx: ptr<function, vec4<f32>>, _wz: ptr<function, vec4<f32>>, _gain: ptr<function, f32>, _shore: ptr<function, f32>) -> vec3<f32> {\nvar _on: vec4<f32>;\nvar _since: vec4<f32>;\nvar _coming: vec4<f32>;\nvar _surge: vec4<f32>;\nvar _high: vec4<f32>;\nvar _held: vec4<f32>;\n_on = mix((vec4(0.4f) + (clamp(-((((*_wx) * (*_away)[0u]) + ((*_wz) * (*_away)[1u]))), vec4(0f), vec4(1f)) * 0.6f)), vec4<f32>(0.7f, 0.7f, 0.7f, 0.7f), vec4((*_shore)));\n_since = fract((vec4(0.25f) - ((*_phase) / vec4(6.2831855f))));\n_coming = smoothstep(vec4(0.8f), vec4(1f), _since);\n_surge = max(exp((_since * -3f)), _coming);\n_high = (vec4<f32>(0.622296f, 0.286479f, 0.114592f, 0.047746f) * (*_gain));\n_held = max(exp((_since * -2f)), _coming);\nreturn vec3<f32>(dot((_high * _on), _surge), dot(((_high * _on) * vec4<f32>(1.346434f, 1.850496f, 2.616997f, 3.51107f)), _surge), dot(_high, max((_held - sin((*_phase))), vec4<f32>(0f, 0f, 0f, 0f))));\n}\nfn shoreOf(_run: ptr<function, f32>) -> f32 {\nreturn smoothstep(0.5f, 4f, (*_run));\n}\nfn wavePhases(_p: ptr<function, vec2<f32>>, _time: ptr<function, f32>, _wx: ptr<function, vec4<f32>>, _wz: ptr<function, vec4<f32>>) -> vec4<f32> {\nreturn ((vec4<f32>(0.1848f, 0.349066f, 0.698132f, 1.256637f) * (((*_wx) * (*_p)[0u]) + ((*_wz) * (*_p)[1u]))) - (vec4<f32>(1.346434f, 1.850496f, 2.616997f, 3.51107f) * (*_time)));\n}\nfn waveFadeAt(_grid: ptr<function, vec2<f32>>, _nearHalf: ptr<function, vec2<f32>>) -> f32 {\nvar _rimFraction: vec2<f32>;\n_rimFraction = (abs((*_grid)) / max((*_nearHalf), vec2<f32>(0.0001f, 0.0001f)));\nreturn (1f - smoothstep(0.35f, 0.97f, max(_rimFraction[0u], _rimFraction[1u])));\n}\nfn waveWays(_wind: ptr<function, vec2<f32>>, _wx: ptr<function, vec4<f32>>, _wz: ptr<function, vec4<f32>>) {\nvar _shorten: vec4<f32>;\n(*_wx) = mix(vec4<f32>(1f, 0.6f, -0.707107f, 0.19996f), vec4((*_wind)[0u]), vec4(0.62f));\n(*_wz) = mix(vec4<f32>(0f, 0.8f, 0.707107f, -0.979804f), vec4((*_wind)[1u]), vec4(0.62f));\n_shorten = inverseSqrt((((*_wx) * (*_wx)) + ((*_wz) * (*_wz))));\n(*_wx) = ((*_wx) * _shorten);\n(*_wz) = ((*_wz) * _shorten);\nreturn;\n}\nfn hullBreadth(_s: ptr<function, f32>) -> f32 {\nvar _t: f32;\nif ((*_s) <= -0.15f) {\n_t = ((-0.15f - (*_s)) / 0.85f);\nreturn (1f - ((0.25f * _t) * _t));\n}\nreturn max(0f, (1f - pow(max((((*_s) - -0.15f) / 1.15f), 0f), 2.4f)));\n}\nfn insideDryHull(_p: ptr<function, vec2<f32>>) -> bool {\nvar _i: i32;\nvar _d: vec2<f32>;\nvar _ahead: vec2<f32>;\nvar _s: f32;\nvar _across: f32;\nvar _param: f32;\nvar _phi: bool;\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= unnamed.uDryCount) {\nbreak;\n}\n_d = ((*_p) - unnamed.uDryPlace[_i].xy);\n_ahead = unnamed.uDryPlace[_i].zw;\n_s = (dot(_d, _ahead) / (unnamed.uDrySize[_i][0u]));\n_across = abs(((_d[0u] * _ahead[1u]) - (_d[1u] * _ahead[0u])));\nlet _e = (abs(_s) < 1f);\n_phi = _e;\nif _e {\nlet _e1 = _across;\nlet _e2 = unnamed.uDrySize[_i][1u];\n_param = _s;\nlet _e3 = hullBreadth((&_param));\n_phi = (_e1 < (_e2 * _e3));\n}\nif _phi {\nreturn true;\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn false;\n}\nfn besideDryHull(_p: ptr<function, vec2<f32>>, _face: ptr<function, vec3<f32>>, _towards: ptr<function, vec2<f32>>) -> i32 {\nvar _param: vec2<f32>;\nvar _by: i32;\nvar _i: i32;\nvar _d: vec2<f32>;\nvar _ahead: vec2<f32>;\nvar _size: vec2<f32>;\nvar _over: vec2<f32>;\nvar _outward: vec2<f32>;\nvar _faces: f32;\nvar _seen: f32;\nvar _phi: bool;\n_param = (*_p);\nlet _e = insideDryHull((&_param));\nif _e {\nreturn 2i;\n}\n_by = 0i;\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= unnamed.uDryCount) {\nbreak;\n}\n_d = ((*_p) - unnamed.uDryPlace[_i].xy);\n_ahead = unnamed.uDryPlace[_i].zw;\n_size = unnamed.uDrySize[_i].xy;\n_over = (vec2<f32>(dot(_d, _ahead), ((_d[0u] * _ahead[1u]) - (_d[1u] * _ahead[0u]))) / _size);\nif (dot(_over, _over) > 2.6f) {\ncontinue;\n}\n_outward = (_over / _size);\n_faces = ((dot((*_face).xz, _ahead) * _outward[0u]) + ((((*_face)[0u] * _ahead[1u]) - ((*_face)[2u] * _ahead[0u])) * _outward[1u]));\n_seen = ((dot((*_towards), _ahead) * _outward[0u]) + ((((*_towards)[0u] * _ahead[1u]) - ((*_towards)[1u] * _ahead[0u])) * _outward[1u]));\nlet _e1 = ((*_face)[1u] > 0.6f);\n_phi = _e1;\nif !(_e1) {\n_phi = (_faces < (0.15f * length(_outward)));\n}\nif (_phi || (_seen < 0f)) {\nreturn 2i;\n}\n_by = 1i;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn _by;\n}\nfn faceOf(_across: ptr<function, vec3<f32>>, _down: ptr<function, vec3<f32>>, _towards: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _face: vec3<f32>;\n_face = cross((*_across), (*_down));\nreturn (_face * (sign(dot(_face, (*_towards))) / max(length(_face), 0.000000000001f)));\n}\nfn placeBehind(_uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _stored: f32;\nvar _at: vec4<f32>;\n_stored = textureSampleLevel(uSceneDepth_t, uSceneDepth_s, (*_uv), 0f).x;\nlet _e = (((*_uv) * 2f) - vec2(1f));\n_at = (unnamed.uDepthToWorld * vec4<f32>(_e.x, _e.y, _stored, 1f));\nreturn (_at.xyz / vec3(max(_at[3u], 0.000001f)));\n}\nfn faceBehind(_uv: ptr<function, vec2<f32>>, _at: ptr<function, vec3<f32>>, _eye: ptr<function, vec3<f32>>, _across: ptr<function, vec3<f32>>, _down: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _right: vec3<f32>;\nvar _param: vec2<f32>;\nvar _left: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _above: vec3<f32>;\nvar _param2: vec2<f32>;\nvar _below: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = ((*_uv) + vec2<f32>(unnamed.uInvViewport[0u], 0f));\nlet _e = placeBehind((&_param));\n_right = (_e - (*_at));\nlet _e1 = (*_at);\n_param1 = ((*_uv) - vec2<f32>(unnamed.uInvViewport[0u], 0f));\nlet _e2 = placeBehind((&_param1));\n_left = (_e1 - _e2);\n_param2 = ((*_uv) + vec2<f32>(0f, unnamed.uInvViewport[1u]));\nlet _e3 = placeBehind((&_param2));\n_above = (_e3 - (*_at));\nlet _e4 = (*_at);\n_param3 = ((*_uv) - vec2<f32>(0f, unnamed.uInvViewport[1u]));\nlet _e5 = placeBehind((&_param3));\n_below = (_e4 - _e5);\n(*_across) = select(_left, _right, vec3((dot(_right, _right) < dot(_left, _left))));\n(*_down) = select(_below, _above, vec3((dot(_above, _above) < dot(_below, _below))));\nlet _e6 = (*_eye);\nlet _e7 = (*_at);\n_param4 = (*_across);\n_param5 = (*_down);\n_param6 = (_e6 - _e7);\nlet _e8 = faceOf((&_param4), (&_param5), (&_param6));\nreturn _e8;\n}\nfn main_1() {\nvar _at: vec3<f32>;\nvar _param: vec2<f32>;\nvar _high: f32;\nvar _from_: vec2<f32>;\nvar _grid: vec2<f32>;\nvar _rimAt: vec2<f32>;\nvar _rim: f32;\nvar _dist: f32;\nvar _face: vec3<f32>;\nvar _ax: vec3<f32>;\nvar _ay: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _hull: i32;\nvar _param6: vec2<f32>;\nvar _param7: vec3<f32>;\nvar _param8: vec2<f32>;\nvar _lean: f32;\nvar _away: vec2<f32>;\nvar _view: vec3<f32>;\nvar _waveX: vec4<f32>;\nvar _waveZ: vec4<f32>;\nvar _param9: vec2<f32>;\nvar _param10: vec4<f32>;\nvar _param11: vec4<f32>;\nvar _gain: f32;\nvar _param12: vec2<f32>;\nvar _param13: vec2<f32>;\nvar _tall: vec4<f32>;\nvar _phase: vec4<f32>;\nvar _param14: vec2<f32>;\nvar _param15: f32;\nvar _param16: vec4<f32>;\nvar _param17: vec4<f32>;\nvar _i: i32;\nvar _swing: vec4<f32>;\nvar _param18: vec2<f32>;\nvar _param19: f32;\nvar _param20: vec4<f32>;\nvar _param21: vec4<f32>;\nvar _over: f32;\nvar _run: f32;\nvar _lap: vec3<f32>;\nvar _param22: f32;\nvar _param23: vec4<f32>;\nvar _param24: vec2<f32>;\nvar _param25: vec4<f32>;\nvar _param26: vec4<f32>;\nvar _param27: f32;\nvar _param28: f32;\nvar _slope: vec2<f32>;\nvar _pattern: vec2<f32>;\nvar _param29: vec2<f32>;\nvar _param30: vec2<f32>;\nvar _param31: vec2<f32>;\nvar _param32: f32;\nvar _param33: vec2<f32>;\nvar _uneven: f32;\nvar _chop: f32;\nvar _climb: f32;\nvar _near: f32;\nvar _pixel: f32;\nvar _shown: f32;\nvar _shore: f32;\nvar _param34: f32;\nvar _lately: f32;\nvar _local: f32;\nvar _damp: f32;\nvar _wet: f32;\nvar _film: f32;\nvar _front: f32;\nvar _cover: f32;\nvar _param35: f32;\nvar _param36: f32;\nvar _param37: vec2<f32>;\nvar _lying: vec2<f32>;\nvar _lace: vec3<f32>;\nvar _param38: vec2<f32>;\nvar _param39: vec2<f32>;\nvar _param40: vec2<f32>;\nvar _param41: f32;\nvar _foam: f32;\nvar _param42: vec3<f32>;\nvar _param43: f32;\nvar _clear: f32;\nvar _param44: f32;\nvar _param45: f32;\nvar _shone: vec3<f32>;\nvar _facing: f32;\nvar _sheen: f32;\nvar _heaped: vec3<f32>;\nvar _incident: vec3<f32>;\nvar _lamps: vec3<f32>;\nvar _i1: i32;\nvar _shaped: f32;\nvar _lightDir: vec3<f32>;\nvar _param46: i32;\nvar _param47: vec3<f32>;\nvar _param48: vec3<f32>;\nvar _foamed: vec3<f32>;\nvar _param49: vec3<f32>;\nvar _kept: f32;\n_param = vUv_1;\nlet _e = placeBehind((&_param));\n_at = _e;\noutColor = vec4<f32>(0f, 0f, 0f, 1f);\n_high = (_at[1u] - unnamed.uWaterLevel);\n_from_ = (_at.xz - unnamed.uGridOrigin);\n_grid = vec2<f32>(((_from_[0u] * unnamed.uGridForward[1u]) - (_from_[1u] * unnamed.uGridForward[0u])), dot(_from_, unnamed.uGridForward));\n_rimAt = (abs(_grid) / max(unnamed.uGridHalf, vec2<f32>(0.001f, 0.001f)));\n_rim = max(_rimAt[0u], _rimAt[1u]);\n_dist = distance(_at, unnamed.uCameraPos);\nif (((abs(_high) > unnamed.uWetReach) || (_rim > 1f)) || (_dist > 400f)) {\nreturn;\n}\n_param1 = vUv_1;\n_param2 = _at;\n_param3 = unnamed.uCameraPos;\nlet _e1 = faceBehind((&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\n_ax = _param4;\n_ay = _param5;\n_face = _e1;\nlet _e2 = unnamed.uCameraPos;\nlet _e3 = _at;\n_param6 = _at.xz;\n_param7 = _face;\n_param8 = (_e2.xz - _e3.xz);\nlet _e4 = besideDryHull((&_param6), (&_param7), (&_param8));\n_hull = _e4;\nif (_hull == 2i) {\nreturn;\n}\n_lean = length(_face.xz);\n_away = (_face.xz / vec2(max(_lean, 0.0001f)));\n_view = ((unnamed.uCameraPos - _at) / vec3(max(_dist, 0.0001f)));\n_param9 = unnamed.uDetailWind.xy;\nwaveWays((&_param9), (&_param10), (&_param11));\n_waveX = _param10;\n_waveZ = _param11;\nlet _e5 = unnamed.uWaveGain;\n_param12 = _grid;\n_param13 = unnamed.uNearHalf;\nlet _e6 = waveFadeAt((&_param12), (&_param13));\n_gain = (_e5 * _e6);\n_tall = (vec4<f32>(0.622296f, 0.286479f, 0.114592f, 0.047746f) * _gain);\n_param14 = _at.xz;\n_param15 = unnamed.uTime;\n_param16 = _waveX;\n_param17 = _waveZ;\nlet _e7 = wavePhases((&_param14), (&_param15), (&_param16), (&_param17));\n_phase = _e7;\n_i = 0i;\nloop {\nif (_i < 2i) {\n_swing = (_tall * cos(_phase));\n_param18 = (_at.xz - vec2<f32>(dot(_waveX, _swing), dot(_waveZ, _swing)));\n_param19 = unnamed.uTime;\n_param20 = _waveX;\n_param21 = _waveZ;\nlet _e8 = wavePhases((&_param18), (&_param19), (&_param20), (&_param21));\n_phase = _e8;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_over = (_high - dot(_tall, sin(_phase)));\nif (_over < -0.2f) {\nreturn;\n}\n_run = (max(_face[1u], 0f) / max(_lean, 0.001f));\n_param22 = _run;\nlet _e9 = shoreOf((&_param22));\n_param23 = _phase;\n_param24 = _away;\n_param25 = _waveX;\n_param26 = _waveZ;\n_param27 = _gain;\n_param28 = _e9;\nlet _e10 = lapOf((&_param23), (&_param24), (&_param25), (&_param26), (&_param27), (&_param28));\n_lap = _e10;\n_param29 = _at.xz;\n_param30 = _ax.xz;\n_param31 = _ay.xz;\n_param32 = unnamed.uRippleClock;\nlet _e11 = detailAt((&_param29), (&_param30), (&_param31), (&_param32), (&_param33));\n_pattern = _param33;\n_slope = _e11.xy;\n_uneven = clamp(((0.5f + (0.8f * _pattern[0u])) + (0.5f * _pattern[1u])), 0f, 1f);\n_uneven = mix(_uneven, 0.5f, smoothstep(0.05f, 0.4f, max(length(_ax), length(_ay))));\n_chop = ((min(unnamed.uDetailWind[3u], 2f) * 0.02f) * (0.3f + min((_gain * 2f), 1.5f)));\n_climb = (((_lap[0u] * 0.35f) * (0.4f + (1.2f * _uneven))) + ((_chop * 2f) * _uneven));\n_near = ((1f - smoothstep(1.5f, 5f, (abs(_over) * _run))) * (1f - smoothstep(0.9f, 1f, _rim)));\n_pixel = max(abs(_ax[1u]), abs(_ay[1u]));\n_shown = smoothstep(-0.2f, -0.02f, _over);\n_param34 = _run;\nlet _e12 = shoreOf((&_param34));\n_shore = _e12;\nif (_hull == 1i) {\n_local = 0f;\n} else {\n_local = min(_lap[2u], 0.4f);\n}\n_lately = _local;\n_damp = ((_climb + _lately) + ((((0.05f + (0.5f * _lap[0u])) + _chop) * (0.6f + (0.9f * _uneven))) * (1f + (0.5f * _shore))));\n_wet = (((unnamed.uEdge[2u] * _near) * _shown) * (1f - smoothstep((_damp * 0.45f), (_damp + _pixel), _over)));\n_film = ((_near * _shown) * (1f - smoothstep((_climb - _pixel), ((_climb + _pixel) + 0.004f), _over)));\n_front = smoothstep(((_climb * 0.3f) - _pixel), _climb, _over);\nlet _e13 = unnamed.uEdge[1u];\nlet _e14 = _lap[1u];\n_param35 = unnamed.uFoamGain;\n_param36 = unnamed.uDetailWind[3u];\nlet _e15 = chopAt((&_param35), (&_param36));\nlet _e16 = _front;\n_param37 = _pattern;\nlet _e17 = patchOf((&_param37));\n_cover = ((min((((_e13 * (_e14 + _e15)) * (0.2f + (1.8f * _e16))) * _e17), 0.8f) * _film) * smoothstep(-0.08f, 0f, _over));\n_lying = ((_at.xz - vec2<f32>(dot(_waveX, _swing), dot(_waveZ, _swing))) + (((_away * _over) * _lean) * 1.5f));\nlet _e18 = _ax;\nlet _e19 = _away;\nlet _e20 = _ax[1u];\nlet _e21 = _lean;\nlet _e22 = _ay;\nlet _e23 = _away;\nlet _e24 = _ay[1u];\nlet _e25 = _lean;\n_param38 = _lying;\n_param39 = (_e18.xz + ((_e19 * _e20) * _e21));\n_param40 = (_e22.xz + ((_e23 * _e24) * _e25));\n_param41 = unnamed.uRippleClock;\nlet _e26 = laceAt((&_param38), (&_param39), (&_param40), (&_param41));\n_lace = _e26;\n_param42 = _lace;\n_param43 = _cover;\nlet _e27 = laced((&_param42), (&_param43));\n_foam = (_e27 * 0.9f);\n_param44 = _dist;\n_param45 = _at[1u];\nlet _e28 = mediumFog((&_param44), (&_param45));\n_clear = (1f - _e28);\n_shone = normalize((_face + ((vec3<f32>(_slope[0u], 0f, _slope[1u]) * 0.5f) * (1f - _lean))));\n_facing = clamp(dot(_shone, _view), 0f, 1f);\n_sheen = ((max(_film, (0.5f * _wet)) * unnamed.uEdge[2u]) * (0.02f + (0.98f * pow((1f - _facing), 5f))));\n_heaped = normalize((_face + vec3<f32>(0f, 0.7f, 0f)));\n_incident = (unnamed.uAmbient + (unnamed.uDirectionalColor * max(dot(_heaped, unnamed.uDirectionalDir), 0f)));\n_lamps = vec3<f32>(0f, 0f, 0f);\n_i1 = 0i;\nloop {\nif (_i1 < 16i) {\nif (_i1 >= unnamed.uLightCount) {\nbreak;\n}\n_param46 = _i1;\n_param47 = _at;\nlet _e29 = lampAt((&_param46), (&_param47), (&_param48));\n_lightDir = _param48;\n_shaped = _e29;\nif (_shaped <= 0f) {\ncontinue;\n}\n_lamps = (_lamps + (((unnamed.uLightColor[_i1] * max(dot(_heaped, _lightDir), 0f)) * _shaped) * 0.6f));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i1 = (_i1 + 1i);\n}\n}\nlet _e30 = _incident;\n_param49 = _lamps;\nlet _e31 = lampsOnFoam((&_param49));\n_foamed = (vec3<f32>(0.92f, 0.96f, 1f) * (_e30 + _e31));\n_kept = (((1f - ((0.48f * _wet) * _clear)) * (1f - (_sheen * _clear))) * (1f - (_foam * _clear)));\nlet _e32 = mediumColor();\nlet _e33 = (((((_e32 * 0.8f) * _sheen) * (1f - _foam)) + (_foamed * _foam)) * _clear);\noutColor = vec4<f32>(_e33.x, _e33.y, _e33.z, _kept);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\nmain_1();\nreturn outColor;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const WATERWET_BINDINGS = {
  "WATER_WET_FRAG": {
    "uniforms": 1,
    "uniformSize": 2256,
    "fields": {
      "uCameraPos": {
        "offset": 0,
        "size": 12,
        "type": "vec3"
      },
      "uTime": {
        "offset": 12,
        "size": 4,
        "type": "float"
      },
      "uGridOrigin": {
        "offset": 16,
        "size": 8,
        "type": "vec2"
      },
      "uGridHalf": {
        "offset": 24,
        "size": 8,
        "type": "vec2"
      },
      "uNearHalf": {
        "offset": 32,
        "size": 8,
        "type": "vec2"
      },
      "uGridForward": {
        "offset": 40,
        "size": 8,
        "type": "vec2"
      },
      "uWaveGain": {
        "offset": 48,
        "size": 4,
        "type": "float"
      },
      "uFoamGain": {
        "offset": 52,
        "size": 4,
        "type": "float"
      },
      "uWaterLevel": {
        "offset": 56,
        "size": 4,
        "type": "float"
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
      "uEdge": {
        "offset": 112,
        "size": 12,
        "type": "vec3"
      },
      "uWetReach": {
        "offset": 124,
        "size": 4,
        "type": "float"
      },
      "uLightCount": {
        "offset": 128,
        "size": 4,
        "type": "int"
      },
      "uLightPos": {
        "offset": 144,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightColor": {
        "offset": 400,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightRadius": {
        "offset": 656,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLightWeight": {
        "offset": 912,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLightFalloff": {
        "offset": 1168,
        "size": 4,
        "type": "int"
      },
      "uLightDir": {
        "offset": 1184,
        "size": 256,
        "type": "vec3",
        "length": 16,
        "stride": 16
      },
      "uLightCone": {
        "offset": 1440,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uFogColor": {
        "offset": 1696,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 1712,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 1728,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 1744,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwaterFactor": {
        "offset": 1756,
        "size": 4,
        "type": "float"
      },
      "uFogLayer2": {
        "offset": 1760,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 1776,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 1792,
        "size": 16,
        "type": "vec4"
      },
      "uDryCount": {
        "offset": 1808,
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
      "uRippleClock": {
        "offset": 2080,
        "size": 4,
        "type": "float"
      },
      "uDetailWind": {
        "offset": 2096,
        "size": 16,
        "type": "vec4"
      },
      "uDepthToWorld": {
        "offset": 2112,
        "size": 64,
        "type": "mat4"
      },
      "uWorldToDepth": {
        "offset": 2176,
        "size": 64,
        "type": "mat4"
      },
      "uInvViewport": {
        "offset": 2240,
        "size": 8,
        "type": "vec2"
      }
    },
    "textures": {
      "uDetail": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      },
      "uSceneDepth": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      }
    }
  }
} as const;
