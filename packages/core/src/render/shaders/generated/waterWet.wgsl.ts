/*
 * Generated from ../waterWet.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const WATER_WET_FRAG_WGSL = "struct Uniforms {\nuCameraPos: vec3<f32>,\nuTime: f32,\nuGridOrigin: vec2<f32>,\nuGridHalf: vec2<f32>,\nuNearHalf: vec2<f32>,\nuGridForward: vec2<f32>,\nuWaveGain: f32,\nuFoamGain: f32,\nuWaterLevel: f32,\nuDirectionalDir: vec3<f32>,\nuDirectionalColor: vec3<f32>,\nuAmbient: vec3<f32>,\nuEdge: vec4<f32>,\nuWetReach: f32,\nuWetWas: vec4<f32>,\nuLiquid: vec4<f32>,\nuLiquidFoam: vec3<f32>,\nuLiquidStain: vec4<f32>,\nuWetDries: f32,\nuLightCount: i32,\nuLightPos: array<vec3<f32>, 16>,\nuLightColor: array<vec3<f32>, 16>,\nuLightRadius: array<vec4<f32>, 16>,\nuLightWeight: array<vec4<f32>, 16>,\nuLightFalloff: i32,\nuLightDir: array<vec3<f32>, 16>,\nuLightCone: array<vec4<f32>, 16>,\nuSunShadeMatrix: mat4x4<f32>,\nuSunShadeMoving: mat4x4<f32>,\nuSunShade: vec4<f32>,\nuSunShadeReach: vec2<f32>,\nuSunShadeLayers: i32,\nuLampShade: array<vec4<f32>, 16>,\nuLampShadeAt: array<vec4<f32>, 16>,\nuLiveShade: array<vec4<f32>, 2>,\nuLiveShadeAt: array<vec4<f32>, 2>,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuDryCount: i32,\nuDryPlace: array<vec4<f32>, 8>,\nuDrySize: array<vec4<f32>, 8>,\nuRippleClock: f32,\nuDetailWind: vec4<f32>,\nuDepthToWorld: mat4x4<f32>,\nuWorldToDepth: mat4x4<f32>,\nuInvViewport: vec2<f32>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(32) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(33) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(34) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uDetail_t: texture_2d<f32>;\n@group(0) @binding(36) \nvar uDetail_s: sampler;\n@group(0) @binding(37) \nvar uSceneDepth_t: texture_2d<f32>;\n@group(0) @binding(38) \nvar uSceneDepth_s: sampler;\nvar<private> vUv_1: vec2<f32>;\nvar<private> outColor: vec4<f32>;\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn mediumColorAt(_up: ptr<function, f32>) -> vec3<f32> {\nvar _water: vec3<f32>;\nvar _param: f32;\n_water = unnamed.uUnderwaterColor;\nif (unnamed.uUnderwaterRise[3u] >= 0f) {\n_water = (_water * exp((unnamed.uUnderwaterRise.xyz * (*_up))));\n}\nlet _e = unnamed.uFogColor;\nlet _e1 = _water;\n_param = (*_up);\nlet _e2 = inWater((&_param));\nreturn mix(_e, _e1, vec3(_e2));\n}\nfn mediumColor() -> vec3<f32> {\nvar _param: f32;\n_param = 0f;\nlet _e = mediumColorAt((&_param));\nreturn _e;\n}\nfn lampsOnFoam(_lamps: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn ((*_lamps) / vec3((1f + (0.9f * max((*_lamps)[0u], max((*_lamps)[1u], (*_lamps)[2u]))))));\n}\nfn lampTap(_texel: ptr<function, vec2<f32>>, _layer: ptr<function, f32>, _far: ptr<function, f32>, _dist: ptr<function, f32>, _edge: ptr<function, f32>) -> f32 {\nvar _held: vec2<f32>;\nvar _stored: f32;\nvar _slack: f32;\n_held = clamp((*_texel), vec2<f32>(0f, 0f), vec2(((*_edge) - 1f)));\nlet _e = ((_held + vec2(0.5f)) / vec2((*_edge)));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_stored = (textureSampleLevel(uPointShadows_t, uShared_shadow_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x * (*_far));\n_slack = (0.04f + ((*_dist) * 0.015f));\nreturn smoothstep(_slack, (_slack * 2f), ((*_dist) - _stored));\n}\nfn octEncode(_d: ptr<function, vec3<f32>>) -> vec2<f32> {\nvar _n: vec3<f32>;\nvar _p: vec2<f32>;\nvar _local: vec2<f32>;\n_n = ((*_d) / vec3(((abs((*_d)[0u]) + abs((*_d)[1u])) + abs((*_d)[2u]))));\nif (_n[2u] >= 0f) {\n_local = _n.xy;\n} else {\n_local = ((vec2(1f) - abs(vec2<f32>(_n[1u], _n[0u]))) * vec2<f32>(select(-1f, 1f, (_n[0u] >= 0f)), select(-1f, 1f, (_n[1u] >= 0f))));\n}\n_p = _local;\nreturn ((_p * 0.5f) + vec2(0.5f));\n}\nfn lampMapLit(_map: ptr<function, vec4<f32>>, _from_: ptr<function, vec4<f32>>, _at: ptr<function, vec3<f32>>) -> f32 {\nvar _ray: vec3<f32>;\nvar _dist: f32;\nvar _edge: f32;\nvar _cell: vec2<f32>;\nvar _param: vec3<f32>;\nvar _low: vec2<f32>;\nvar _part: vec2<f32>;\nvar _near: f32;\nvar _param1: vec2<f32>;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: vec2<f32>;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _far: f32;\nvar _param11: vec2<f32>;\nvar _param12: f32;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\nvar _param16: vec2<f32>;\nvar _param17: f32;\nvar _param18: f32;\nvar _param19: f32;\nvar _param20: f32;\nif ((*_map)[2u] <= 0f) {\nreturn 1f;\n}\n_ray = ((*_at) - (*_from_).xyz);\n_dist = length(_ray);\nif (_dist <= (*_map)[1u]) {\nreturn 1f;\n}\n_edge = f32(vec2<i32>(textureDimensions(uPointShadows_t, 0i)).x);\n_param = _ray;\nlet _e = octEncode((&_param));\n_cell = ((_e * _edge) - vec2(0.5f));\n_low = floor(_cell);\n_part = (_cell - _low);\n_param1 = _low;\n_param2 = (*_map)[0u];\n_param3 = (*_from_)[3u];\n_param4 = _dist;\n_param5 = _edge;\nlet _e1 = lampTap((&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\n_param6 = (_low + vec2<f32>(1f, 0f));\n_param7 = (*_map)[0u];\n_param8 = (*_from_)[3u];\n_param9 = _dist;\n_param10 = _edge;\nlet _e2 = lampTap((&_param6), (&_param7), (&_param8), (&_param9), (&_param10));\n_near = mix(_e1, _e2, _part[0u]);\n_param11 = (_low + vec2<f32>(0f, 1f));\n_param12 = (*_map)[0u];\n_param13 = (*_from_)[3u];\n_param14 = _dist;\n_param15 = _edge;\nlet _e3 = lampTap((&_param11), (&_param12), (&_param13), (&_param14), (&_param15));\n_param16 = (_low + vec2<f32>(1f, 1f));\n_param17 = (*_map)[0u];\n_param18 = (*_from_)[3u];\n_param19 = _dist;\n_param20 = _edge;\nlet _e4 = lampTap((&_param16), (&_param17), (&_param18), (&_param19), (&_param20));\n_far = mix(_e3, _e4, _part[0u]);\nreturn (1f - (mix(_near, _far, _part[1u]) * (*_map)[2u]));\n}\nfn lampReach(_i: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _squareSmooth: ptr<function, bool>, _lightDir: ptr<function, vec3<f32>>) -> f32 {\nvar _toLight: vec3<f32>;\nvar _lightDist: f32;\nvar _exponent: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window: f32;\n_toLight = ((unnamed.uLightPos[(*_i)]) - (*_at));\n_lightDist = length(_toLight);\n_exponent = (unnamed.uLightCone[(*_i)][2u]);\nif (_exponent > 0f) {\n_reach = (_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _exponent);\n} else {\nif ((unnamed.uLightFalloff & 1i) == 1i) {\n_window = clamp((1f - pow((_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window * _window) / max((_lightDist * _lightDist), 0.01f));\n} else {\n_falloff = clamp((1f - (_lightDist / max((unnamed.uLightRadius[(*_i)][0u]), 0.0001f))), 0f, 1f);\nif (*_squareSmooth) {\n_falloff = (_falloff * _falloff);\n}\n}\n}\n(*_lightDir) = (_toLight / vec3(max(_lightDist, 0.0001f)));\n_falloff = (_falloff * smoothstep((unnamed.uLightCone[(*_i)][1u]), (unnamed.uLightCone[(*_i)][0u]), dot(-((*_lightDir)), (unnamed.uLightDir[(*_i)]))));\nreturn (_falloff * (unnamed.uLightWeight[(*_i)][0u]));\n}\nfn lampAt(_i: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _lightDir: ptr<function, vec3<f32>>) -> f32 {\nvar _shaped: f32;\nvar _param: i32;\nvar _param1: vec3<f32>;\nvar _param2: bool;\nvar _param3: vec3<f32>;\nvar _param4: vec4<f32>;\nvar _param5: vec4<f32>;\nvar _param6: vec3<f32>;\nvar _live: i32;\nvar _param7: vec4<f32>;\nvar _param8: vec4<f32>;\nvar _param9: vec3<f32>;\n_param = (*_i);\n_param1 = (*_at);\n_param2 = false;\nlet _e = lampReach((&_param), (&_param1), (&_param2), (&_param3));\n(*_lightDir) = _param3;\n_shaped = _e;\nif (_shaped <= 0f) {\nreturn 0f;\n}\nlet _e1 = (*_i);\n_param4 = (unnamed.uLampShade[(*_i)]);\n_param5 = unnamed.uLampShadeAt[_e1];\n_param6 = (*_at);\nlet _e2 = lampMapLit((&_param4), (&_param5), (&_param6));\n_shaped = (_shaped * _e2);\n_live = (i32((unnamed.uLampShade[(*_i)][3u])) - 1i);\nif (_live >= 0i) {\nlet _e3 = _live;\n_param7 = unnamed.uLiveShade[_live];\n_param8 = unnamed.uLiveShadeAt[_e3];\n_param9 = (*_at);\nlet _e4 = lampMapLit((&_param7), (&_param8), (&_param9));\n_shaped = (_shaped * _e4);\n}\nreturn _shaped;\n}\nfn sunShadeTap(_texel: ptr<function, vec2<f32>>, _layer: ptr<function, f32>, _depth: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _stored: f32;\nvar _behind: f32;\nlet _e = (((*_texel) + vec2(0.5f)) / vec2(unnamed.uSunShade[1u]));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_stored = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\n_behind = (((*_depth) - _stored) * (*_span));\nif (_behind <= 0.14f) {\nreturn 1f;\n}\nreturn smoothstep(unnamed.uSunShadeReach[0u], unnamed.uSunShadeReach[1u], _behind);\n}\nfn sunShadeLayer(_p: ptr<function, vec3<f32>>, _layer: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _cell: vec2<f32>;\nvar _low: vec2<f32>;\nvar _part: vec2<f32>;\nvar _near: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _far: f32;\nvar _param8: vec2<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;\nvar _param12: vec2<f32>;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\n_cell = (((*_p).xy * unnamed.uSunShade[1u]) - vec2(0.5f));\n_low = floor(_cell);\n_part = (_cell - _low);\n_param = _low;\n_param1 = (*_layer);\n_param2 = (*_p)[2u];\n_param3 = (*_span);\nlet _e = sunShadeTap((&_param), (&_param1), (&_param2), (&_param3));\n_param4 = (_low + vec2<f32>(1f, 0f));\n_param5 = (*_layer);\n_param6 = (*_p)[2u];\n_param7 = (*_span);\nlet _e1 = sunShadeTap((&_param4), (&_param5), (&_param6), (&_param7));\n_near = mix(_e, _e1, _part[0u]);\n_param8 = (_low + vec2<f32>(0f, 1f));\n_param9 = (*_layer);\n_param10 = (*_p)[2u];\n_param11 = (*_span);\nlet _e2 = sunShadeTap((&_param8), (&_param9), (&_param10), (&_param11));\n_param12 = (_low + vec2<f32>(1f, 1f));\n_param13 = (*_layer);\n_param14 = (*_p)[2u];\n_param15 = (*_span);\nlet _e3 = sunShadeTap((&_param12), (&_param13), (&_param14), (&_param15));\n_far = mix(_e2, _e3, _part[0u]);\nreturn mix(_near, _far, _part[1u]);\n}\nfn sunShadeInside(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _fromCentre: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_p)[2u] > 1f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_p)[0u] < 0f);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = ((*_p)[0u] > 1f);\n}\nlet _e2 = _phi1;\n_phi2 = _e2;\nif !(_e2) {\n_phi2 = ((*_p)[1u] < 0f);\n}\nlet _e3 = _phi2;\n_phi3 = _e3;\nif !(_e3) {\n_phi3 = ((*_p)[1u] > 1f);\n}\nif _phi3 {\nreturn 0f;\n}\n_fromCentre = (abs(((*_p).xy - vec2(0.5f))) * 2f);\nreturn ((1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u]))) * (1f - smoothstep(0.9f, 1f, (*_p)[2u])));\n}\nfn sunShade(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _still: vec4<f32>;\nvar _p: vec3<f32>;\nvar _inside: f32;\nvar _param: vec3<f32>;\nvar _lit: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _moving: vec4<f32>;\nvar _m: vec3<f32>;\nvar _round_: f32;\nvar _param7: vec3<f32>;\nvar _near: f32;\nvar _own: f32;\nvar _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _local: f32;\nif (unnamed.uSunShade[0u] <= 0f) {\nreturn 1f;\n}\nlet _e = (*_at);\n_still = (unnamed.uSunShadeMatrix * vec4<f32>(_e.x, _e.y, _e.z, 1f));\n_p = (((_still.xyz / vec3(_still[3u])) * 0.5f) + vec3(0.5f));\n_param = _p;\nlet _e1 = sunShadeInside((&_param));\n_inside = _e1;\nif (_inside <= 0f) {\nreturn 1f;\n}\n_param1 = _p;\n_param2 = 0f;\n_param3 = unnamed.uSunShade[2u];\nlet _e2 = sunShadeLayer((&_param1), (&_param2), (&_param3));\n_lit = _e2;\nif ((unnamed.uSunShadeLayers & 1i) != 0i) {\n_param4 = _p;\n_param5 = 2f;\n_param6 = unnamed.uSunShade[2u];\nlet _e3 = sunShadeLayer((&_param4), (&_param5), (&_param6));\n_lit = (_lit * _e3);\n}\nif ((unnamed.uSunShadeLayers & 2i) != 0i) {\nlet _e4 = (*_at);\n_moving = (unnamed.uSunShadeMoving * vec4<f32>(_e4.x, _e4.y, _e4.z, 1f));\n_m = (((_moving.xyz / vec3(_moving[3u])) * 0.5f) + vec3(0.5f));\n_param7 = _m;\nlet _e5 = sunShadeInside((&_param7));\n_round_ = _e5;\nif (_round_ > 0f) {\n_near = select(0f, _round_, ((unnamed.uSunShadeLayers & 4i) != 0i));\n_param8 = _m;\n_param9 = 1f;\n_param10 = unnamed.uSunShade[3u];\nlet _e6 = sunShadeLayer((&_param8), (&_param9), (&_param10));\n_own = _e6;\nif (_near > 0f) {\n_local = mix(_lit, _own, _near);\n} else {\n_local = (_lit * mix(1f, _own, _round_));\n}\n_lit = _local;\n}\n}\nreturn mix(1f, _lit, (unnamed.uSunShade[0u] * _inside));\n}\nfn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;\nvar _depth: f32;\nvar _t2_: f32;\nvar _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed.uFogMedium[2u]) * unnamed.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nreturn clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}\nfn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _cut: bool;\nvar _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed.uFogLayer2_[3u]);\n}\n_cut = _phi;\nif (unnamed.uFogRange[2u] == 1f) {\n_span = max((unnamed.uFogRange[1u] - unnamed.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));\nreturn mix(_e6, _e7, _under);\n}\nfn placeBehind(_uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _stored: f32;\nvar _at: vec4<f32>;\n_stored = textureSampleLevel(uSceneDepth_t, uSceneDepth_s, (*_uv), 0f).x;\nlet _e = (((*_uv) * 2f) - vec2(1f));\n_at = (unnamed.uDepthToWorld * vec4<f32>(_e.x, _e.y, _stored, 1f));\nreturn (_at.xyz / vec3(max(_at[3u], 0.000001f)));\n}\nfn openFrom(_at: ptr<function, vec3<f32>>, _face: ptr<function, vec3<f32>>, _look: ptr<function, vec3<f32>>) -> f32 {\nvar _open: f32;\nvar _local: f32;\nvar _way: vec3<f32>;\nvar _here: vec4<f32>;\nvar _along: f32;\nvar _i: i32;\nvar _there: vec4<f32>;\nvar _inside: vec4<f32>;\nvar _beyond: vec4<f32>;\nvar _part: vec4<f32>;\nvar _seen: f32;\nvar _clip: vec4<f32>;\nvar _stands: vec3<f32>;\nvar _param: vec2<f32>;\nvar _off: f32;\nvar _reached: f32;\nvar _local1: f32;\nvar _before: bool;\nvar _param1: f32;\nvar _param2: f32;\nvar _phi: bool;\nif ((*_look)[1u] < 0f) {\n_local = (unnamed.uLiquid[0u] + ((1f - unnamed.uLiquid[0u]) * pow((1f + (*_look)[1u]), 5f)));\n} else {\n_local = 1f;\n}\n_open = _local;\nif (_open < 0.02f) {\nreturn 0f;\n}\n_way = vec3<f32>((*_look)[0u], abs((*_look)[1u]), (*_look)[2u]);\nlet _e = (*_at);\n_here = (unnamed.uWorldToDepth * vec4<f32>(_e.x, _e.y, _e.z, 1f));\n_along = 0.3f;\n_i = 0i;\nloop {\nif (_i < 8i) {\nlet _e1 = ((*_at) + (_way * _along));\n_there = (unnamed.uWorldToDepth * vec4<f32>(_e1.x, _e1.y, _e1.z, 1f));\n_inside = vec4<f32>((_here[3u] - _here[0u]), (_here[3u] + _here[0u]), (_here[3u] - _here[1u]), (_here[3u] + _here[1u]));\n_beyond = vec4<f32>((_there[3u] - _there[0u]), (_there[3u] + _there[0u]), (_there[3u] - _there[1u]), (_there[3u] + _there[1u]));\n_part = mix(vec4<f32>(1f, 1f, 1f, 1f), (_inside / max((_inside - _beyond), vec4<f32>(0.00001f, 0.00001f, 0.00001f, 0.00001f))), step(_beyond, vec4<f32>(0f, 0f, 0f, 0f)));\n_seen = clamp(min(min(_part[0u], _part[1u]), min(_part[2u], _part[3u])), 0f, 1f);\n_clip = mix(_here, _there, vec4(_seen));\n_param = (((_clip.xy / vec2(max(_clip[3u], 0.0001f))) * 0.5f) + vec2(0.5f));\nlet _e2 = placeBehind((&_param));\n_stands = _e2;\n_off = distance(_stands, unnamed.uCameraPos);\nif (_seen < 1f) {\n_local1 = 650f;\n} else {\n_local1 = distance(((*_at) + (_way * _along)), unnamed.uCameraPos);\n}\n_reached = _local1;\n_before = (dot((_stands - (*_at)), (*_face)) > (0.02f + (0.005f * distance(_stands, (*_at)))));\nlet _e3 = _before;\n_phi = _e3;\nif _e3 {\n_phi = (_off < ((_reached * 0.99f) - 0.02f));\n}\nif _phi {\nlet _e4 = _open;\n_param1 = _off;\n_param2 = _stands[1u];\nlet _e5 = mediumFog((&_param1), (&_param2));\nreturn (_e4 * _e5);\n}\nif (_seen < 1f) {\nbreak;\n}\n_along = (_along * 3f);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn _open;\n}\nfn laced(_lace: ptr<function, vec3<f32>>, _cover: ptr<function, f32>) -> f32 {\nvar _soft: f32;\nvar _deep: f32;\nvar _cut: f32;\n_soft = mix(0.16f, 0.5f, (*_lace)[1u]);\n_deep = ((((*_lace)[0u] - 1f) + (*_cover)) / _soft);\n_cut = (smoothstep(-1f, 1f, _deep) * mix(1f, smoothstep(0.1f, 0.9f, ((*_lace)[2u] + (0.3f * _deep))), 0.6f));\nreturn (mix(_cut, (0.6f * (*_cover)), (*_lace)[1u]) * smoothstep(0.02f, 0.12f, (*_cover)));\n}\nfn laceAt(_p: ptr<function, vec2<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>, _t: ptr<function, f32>) -> vec3<f32> {\nvar _turn: mat2x2<f32>;\nvar _wide: f32;\nvar _a: f32;\nvar _b: f32;\nvar _taken: f32;\nvar _seen: f32;\nvar _bubbles: f32;\nvar _small: f32;\n_turn = mat2x2<f32>(vec2<f32>(0.8f, 0.6f), vec2<f32>(-0.6f, 0.8f));\n_wide = 4.503f;\n_a = textureSampleGrad(uDetail_t, uDetail_s, (((*_p) + (vec2<f32>(0.034f, -0.021f) * (*_t))) / vec2(1.9f)), ((*_dx) / vec2(1.9f)), ((*_dy) / vec2(1.9f))).w;\n_b = textureSampleGrad(uDetail_t, uDetail_s, (((_turn * (*_p)) - (vec2<f32>(0.027f, 0.038f) * (*_t))) / vec2(_wide)), ((_turn * (*_dx)) / vec2(_wide)), ((_turn * (*_dy)) / vec2(_wide))).w;\n_taken = max(length((*_dx)), length((*_dy)));\n_seen = sqrt((length((*_dx)) * length((*_dy))));\n_bubbles = 0.5f;\nif (_seen < 0.03f) {\n_small = 0.437f;\n_bubbles = textureSampleGrad(uDetail_t, uDetail_s, (((*_p) + (vec2<f32>(0.034f, -0.021f) * (*_t))) / vec2(_small)), ((*_dx) / vec2(_small)), ((*_dy) / vec2(_small))).w;\n_bubbles = mix(_bubbles, 0.5f, smoothstep(0.008f, 0.03f, _seen));\n}\nreturn vec3<f32>(smoothstep(0f, 1f, ((0.6f * _a) + (0.4f * _b))), smoothstep(0.012f, 0.09f, _taken), _bubbles);\n}\nfn patchOf(_pattern: ptr<function, vec2<f32>>) -> f32 {\nreturn (0.15f + (1.5f * smoothstep(0.15f, 0.95f, ((0.5f + (0.8f * (*_pattern)[0u])) + (0.5f * (*_pattern)[1u])))));\n}\nfn chopAt(_foamGain: ptr<function, f32>, _roughness: ptr<function, f32>) -> f32 {\nreturn ((0.01f + (0.16f * clamp((*_foamGain), 0f, 1f))) * min((*_roughness), 2f));\n}\nfn leftWet(_high: ptr<function, f32>, _phase: ptr<function, vec4<f32>>, _tall: ptr<function, vec4<f32>>, _waveX: ptr<function, vec4<f32>>, _waveZ: ptr<function, vec4<f32>>, _uneven: ptr<function, f32>, _pixel: ptr<function, f32>) -> f32 {\nvar _hurry: f32;\nvar _together: f32;\nvar _over: f32;\nvar _soft: f32;\nvar _wet: f32;\nvar _i: i32;\nvar _ago: f32;\nvar _then: vec4<f32>;\nvar _swing: vec4<f32>;\nvar _stood: f32;\nvar _crests: f32;\nvar _ages: vec4<f32>;\nvar _up: f32;\nvar _since: f32;\nvar _local: f32;\nvar _local1: f32;\nvar _local2: f32;\nvar _edge: f32;\nif (unnamed.uWetDries <= 0f) {\nreturn 0f;\n}\n_hurry = ((0.55f + (0.9f * (*_uneven))) / unnamed.uWetDries);\n_together = dot((*_tall), vec4<f32>(1f, 1f, 1f, 1f));\n_over = (0.03f + ((0.12f * _together) * (0.4f + (*_uneven))));\n_soft = max((*_pixel), (0.02f + (0.1f * _together)));\n_wet = 0f;\n_i = 1i;\nloop {\nif (_i <= 12i) {\n_ago = (f32(_i) * 0.7f);\n_then = ((*_phase) + (vec4<f32>(1.346434f, 1.850496f, 2.616997f, 3.51107f) * _ago));\n_swing = ((*_tall) * cos(_then));\n_then = (_then - (vec4<f32>(0.1848f, 0.349066f, 0.698132f, 1.256637f) * (((*_waveX) * dot((*_waveX), _swing)) + ((*_waveZ) * dot((*_waveZ), _swing)))));\n_stood = (dot((*_tall), sin(_then)) + _over);\n_wet = max(_wet, (smoothstep(-(_soft), _soft, (_stood - (*_high))) * exp((-(_ago) * _hurry))));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_crests = ((0.6f * _together) + _over);\n_wet = max(_wet, (smoothstep(-(_soft), _soft, (_crests - (*_high))) * exp((-8.4f * _hurry))));\nif ((*_high) < (unnamed.uWetWas[3u] + _over)) {\n_ages = (vec4<f32>(0.25f, 0.5f, 1f, 2f) * unnamed.uWetDries);\n_up = ((*_high) - _over);\nif (_up <= unnamed.uWetWas[0u]) {\n_local = (_ages[0u] * clamp((_up / max(unnamed.uWetWas[0u], 0.001f)), 0f, 1f));\n} else {\nif (_up <= unnamed.uWetWas[1u]) {\n_local1 = mix(_ages[0u], _ages[1u], ((_up - unnamed.uWetWas[0u]) / max((unnamed.uWetWas[1u] - unnamed.uWetWas[0u]), 0.001f)));\n} else {\nif (_up <= unnamed.uWetWas[2u]) {\n_local2 = mix(_ages[1u], _ages[2u], ((_up - unnamed.uWetWas[1u]) / max((unnamed.uWetWas[2u] - unnamed.uWetWas[1u]), 0.001f)));\n} else {\n_local2 = mix(_ages[2u], _ages[3u], clamp(((_up - unnamed.uWetWas[2u]) / max((unnamed.uWetWas[3u] - unnamed.uWetWas[2u]), 0.001f)), 0f, 1f));\n}\n_local1 = _local2;\n}\n_local = _local1;\n}\n_since = _local;\n_edge = smoothstep(-(_soft), _soft, ((unnamed.uWetWas[3u] + _over) - (*_high)));\n_wet = max(_wet, ((step(0.001f, unnamed.uWetWas[3u]) * _edge) * exp((-(_since) * _hurry))));\n}\nreturn _wet;\n}\nfn detailAt(_p: ptr<function, vec2<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>, _t: ptr<function, f32>, _pattern: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _w: vec2<f32>;\nvar _toWind: mat2x2<f32>;\nvar _tile: f32;\nvar _q: vec2<f32>;\nvar _qx: vec2<f32>;\nvar _qy: vec2<f32>;\nvar _a: vec4<f32>;\nvar _turn: mat2x2<f32>;\nvar _wide: f32;\nvar _r: vec2<f32>;\nvar _b: vec4<f32>;\nvar _sa: vec2<f32>;\nvar _sb: vec2<f32>;\nvar _va: f32;\nvar _vb: f32;\n_w = unnamed.uDetailWind.xy;\n_toWind = mat2x2<f32>(vec2<f32>(_w[0u], -(_w[1u])), vec2<f32>(_w[1u], _w[0u]));\n_tile = unnamed.uDetailWind[2u];\n_q = (_toWind * (*_p));\n_qx = (_toWind * (*_dx));\n_qy = (_toWind * (*_dy));\n_a = textureSampleGrad(uDetail_t, uDetail_s, ((_q + vec2<f32>(((*_t) * 0.31f), ((*_t) * 0.07f))) / vec2(_tile)), (_qx / vec2(_tile)), (_qy / vec2(_tile)));\n_turn = mat2x2<f32>(vec2<f32>(0.8f, 0.6f), vec2<f32>(-0.6f, 0.8f));\n_wide = (_tile * 2.71f);\n_r = (_turn * _q);\n_b = textureSampleGrad(uDetail_t, uDetail_s, ((_r + vec2<f32>((-((*_t)) * 0.12f), ((*_t) * 0.23f))) / vec2(_wide)), ((_turn * _qx) / vec2(_wide)), ((_turn * _qy) / vec2(_wide)));\n_sa = ((_a.xy * 2f) - vec2(1f));\n_sb = (transpose(_turn) * ((_b.xy * 2f) - vec2(1f)));\n_va = max(((_a[2u] * 2f) - dot(((_a.xy * 2f) - vec2(1f)), ((_a.xy * 2f) - vec2(1f)))), 0f);\n_vb = max(((_b[2u] * 2f) - dot(((_b.xy * 2f) - vec2(1f)), ((_b.xy * 2f) - vec2(1f)))), 0f);\n(*_pattern) = vec2<f32>(_sa[0u], _sb[1u]);\nlet _e = (transpose(_toWind) * (_sa + (_sb * 0.7f)));\nreturn vec3<f32>(_e.x, _e.y, (_va + (0.49f * _vb)));\n}\nfn lapOf(_phase: ptr<function, vec4<f32>>, _away: ptr<function, vec2<f32>>, _wx: ptr<function, vec4<f32>>, _wz: ptr<function, vec4<f32>>, _gain: ptr<function, f32>, _shore: ptr<function, f32>) -> vec3<f32> {\nvar _on: vec4<f32>;\nvar _since: vec4<f32>;\nvar _coming: vec4<f32>;\nvar _surge: vec4<f32>;\nvar _high: vec4<f32>;\nvar _held: vec4<f32>;\n_on = mix((vec4(0.4f) + (clamp(-((((*_wx) * (*_away)[0u]) + ((*_wz) * (*_away)[1u]))), vec4(0f), vec4(1f)) * 0.6f)), vec4<f32>(0.7f, 0.7f, 0.7f, 0.7f), vec4((*_shore)));\n_since = fract((vec4(0.25f) - ((*_phase) / vec4(6.2831855f))));\n_coming = smoothstep(vec4(0.8f), vec4(1f), _since);\n_surge = max(exp((_since * -3f)), _coming);\n_high = (vec4<f32>(0.622296f, 0.286479f, 0.114592f, 0.047746f) * (*_gain));\n_held = max(exp((_since * -2f)), _coming);\nreturn vec3<f32>(dot((_high * _on), _surge), dot(((_high * _on) * vec4<f32>(1.346434f, 1.850496f, 2.616997f, 3.51107f)), _surge), dot(_high, max((_held - sin((*_phase))), vec4<f32>(0f, 0f, 0f, 0f))));\n}\nfn shoreOf(_run: ptr<function, f32>) -> f32 {\nreturn smoothstep(0.5f, 4f, (*_run));\n}\nfn wavePhases(_p: ptr<function, vec2<f32>>, _time: ptr<function, f32>, _wx: ptr<function, vec4<f32>>, _wz: ptr<function, vec4<f32>>) -> vec4<f32> {\nreturn ((vec4<f32>(0.1848f, 0.349066f, 0.698132f, 1.256637f) * (((*_wx) * (*_p)[0u]) + ((*_wz) * (*_p)[1u]))) - (vec4<f32>(1.346434f, 1.850496f, 2.616997f, 3.51107f) * (*_time)));\n}\nfn waveFadeAt(_grid: ptr<function, vec2<f32>>, _nearHalf: ptr<function, vec2<f32>>) -> f32 {\nvar _rimFraction: vec2<f32>;\n_rimFraction = (abs((*_grid)) / max((*_nearHalf), vec2<f32>(0.0001f, 0.0001f)));\nreturn (1f - smoothstep(0.35f, 0.97f, max(_rimFraction[0u], _rimFraction[1u])));\n}\nfn waveWays(_wind: ptr<function, vec2<f32>>, _wx: ptr<function, vec4<f32>>, _wz: ptr<function, vec4<f32>>) {\nvar _shorten: vec4<f32>;\n(*_wx) = mix(vec4<f32>(1f, 0.6f, -0.707107f, 0.19996f), vec4((*_wind)[0u]), vec4(0.62f));\n(*_wz) = mix(vec4<f32>(0f, 0.8f, 0.707107f, -0.979804f), vec4((*_wind)[1u]), vec4(0.62f));\n_shorten = inverseSqrt((((*_wx) * (*_wx)) + ((*_wz) * (*_wz))));\n(*_wx) = ((*_wx) * _shorten);\n(*_wz) = ((*_wz) * _shorten);\nreturn;\n}\nfn hullBreadth(_s: ptr<function, f32>) -> f32 {\nvar _t: f32;\nif ((*_s) <= -0.15f) {\n_t = ((-0.15f - (*_s)) / 0.85f);\nreturn (1f - ((0.25f * _t) * _t));\n}\nreturn max(0f, (1f - pow(max((((*_s) - -0.15f) / 1.15f), 0f), 2.4f)));\n}\nfn insideDryHull(_p: ptr<function, vec2<f32>>) -> bool {\nvar _i: i32;\nvar _d: vec2<f32>;\nvar _ahead: vec2<f32>;\nvar _s: f32;\nvar _across: f32;\nvar _param: f32;\nvar _phi: bool;\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= unnamed.uDryCount) {\nbreak;\n}\n_d = ((*_p) - unnamed.uDryPlace[_i].xy);\n_ahead = unnamed.uDryPlace[_i].zw;\n_s = (dot(_d, _ahead) / (unnamed.uDrySize[_i][0u]));\n_across = abs(((_d[0u] * _ahead[1u]) - (_d[1u] * _ahead[0u])));\nlet _e = (abs(_s) < 1f);\n_phi = _e;\nif _e {\nlet _e1 = _across;\nlet _e2 = unnamed.uDrySize[_i][1u];\n_param = _s;\nlet _e3 = hullBreadth((&_param));\n_phi = (_e1 < (_e2 * _e3));\n}\nif _phi {\nreturn true;\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn false;\n}\nfn besideDryHull(_p: ptr<function, vec2<f32>>, _face: ptr<function, vec3<f32>>, _towards: ptr<function, vec2<f32>>) -> i32 {\nvar _param: vec2<f32>;\nvar _by: i32;\nvar _i: i32;\nvar _d: vec2<f32>;\nvar _ahead: vec2<f32>;\nvar _size: vec2<f32>;\nvar _over: vec2<f32>;\nvar _outward: vec2<f32>;\nvar _faces: f32;\nvar _seen: f32;\nvar _phi: bool;\n_param = (*_p);\nlet _e = insideDryHull((&_param));\nif _e {\nreturn 2i;\n}\n_by = 0i;\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= unnamed.uDryCount) {\nbreak;\n}\n_d = ((*_p) - unnamed.uDryPlace[_i].xy);\n_ahead = unnamed.uDryPlace[_i].zw;\n_size = unnamed.uDrySize[_i].xy;\n_over = (vec2<f32>(dot(_d, _ahead), ((_d[0u] * _ahead[1u]) - (_d[1u] * _ahead[0u]))) / _size);\nif (dot(_over, _over) > 2.6f) {\ncontinue;\n}\n_outward = (_over / _size);\n_faces = ((dot((*_face).xz, _ahead) * _outward[0u]) + ((((*_face)[0u] * _ahead[1u]) - ((*_face)[2u] * _ahead[0u])) * _outward[1u]));\n_seen = ((dot((*_towards), _ahead) * _outward[0u]) + ((((*_towards)[0u] * _ahead[1u]) - ((*_towards)[1u] * _ahead[0u])) * _outward[1u]));\nlet _e1 = ((*_face)[1u] > 0.6f);\n_phi = _e1;\nif !(_e1) {\n_phi = (_faces < (0.15f * length(_outward)));\n}\nif (_phi || (_seen < 0f)) {\nreturn 2i;\n}\n_by = 1i;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn _by;\n}\nfn faceOf(_across: ptr<function, vec3<f32>>, _down: ptr<function, vec3<f32>>, _towards: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _face: vec3<f32>;\n_face = cross((*_across), (*_down));\nreturn (_face * (sign(dot(_face, (*_towards))) / max(length(_face), 0.000000000001f)));\n}\nfn faceBehind(_uv: ptr<function, vec2<f32>>, _at: ptr<function, vec3<f32>>, _eye: ptr<function, vec3<f32>>, _across: ptr<function, vec3<f32>>, _down: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _right: vec3<f32>;\nvar _param: vec2<f32>;\nvar _left: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _above: vec3<f32>;\nvar _param2: vec2<f32>;\nvar _below: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = ((*_uv) + vec2<f32>(unnamed.uInvViewport[0u], 0f));\nlet _e = placeBehind((&_param));\n_right = (_e - (*_at));\nlet _e1 = (*_at);\n_param1 = ((*_uv) - vec2<f32>(unnamed.uInvViewport[0u], 0f));\nlet _e2 = placeBehind((&_param1));\n_left = (_e1 - _e2);\n_param2 = ((*_uv) + vec2<f32>(0f, unnamed.uInvViewport[1u]));\nlet _e3 = placeBehind((&_param2));\n_above = (_e3 - (*_at));\nlet _e4 = (*_at);\n_param3 = ((*_uv) - vec2<f32>(0f, unnamed.uInvViewport[1u]));\nlet _e5 = placeBehind((&_param3));\n_below = (_e4 - _e5);\n(*_across) = select(_left, _right, vec3((dot(_right, _right) < dot(_left, _left))));\n(*_down) = select(_below, _above, vec3((dot(_above, _above) < dot(_below, _below))));\nlet _e6 = (*_eye);\nlet _e7 = (*_at);\n_param4 = (*_across);\n_param5 = (*_down);\n_param6 = (_e6 - _e7);\nlet _e8 = faceOf((&_param4), (&_param5), (&_param6));\nreturn _e8;\n}\nfn main_1() {\nvar _at: vec3<f32>;\nvar _param: vec2<f32>;\nvar _high: f32;\nvar _from: vec2<f32>;\nvar _grid: vec2<f32>;\nvar _rimAt: vec2<f32>;\nvar _rim: f32;\nvar _dist: f32;\nvar _face: vec3<f32>;\nvar _ax: vec3<f32>;\nvar _ay: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _hull: i32;\nvar _param6: vec2<f32>;\nvar _param7: vec3<f32>;\nvar _param8: vec2<f32>;\nvar _lean: f32;\nvar _away: vec2<f32>;\nvar _view: vec3<f32>;\nvar _waveX: vec4<f32>;\nvar _waveZ: vec4<f32>;\nvar _param9: vec2<f32>;\nvar _param10: vec4<f32>;\nvar _param11: vec4<f32>;\nvar _gain: f32;\nvar _param12: vec2<f32>;\nvar _param13: vec2<f32>;\nvar _tall: vec4<f32>;\nvar _phase: vec4<f32>;\nvar _param14: vec2<f32>;\nvar _param15: f32;\nvar _param16: vec4<f32>;\nvar _param17: vec4<f32>;\nvar _still: vec4<f32>;\nvar _i: i32;\nvar _swing: vec4<f32>;\nvar _param18: vec2<f32>;\nvar _param19: f32;\nvar _param20: vec4<f32>;\nvar _param21: vec4<f32>;\nvar _over: f32;\nvar _run: f32;\nvar _lap: vec3<f32>;\nvar _param22: f32;\nvar _param23: vec4<f32>;\nvar _param24: vec2<f32>;\nvar _param25: vec4<f32>;\nvar _param26: vec4<f32>;\nvar _param27: f32;\nvar _param28: f32;\nvar _slope: vec2<f32>;\nvar _pattern: vec2<f32>;\nvar _param29: vec2<f32>;\nvar _param30: vec2<f32>;\nvar _param31: vec2<f32>;\nvar _param32: f32;\nvar _param33: vec2<f32>;\nvar _uneven: f32;\nvar _chop: f32;\nvar _climb: f32;\nvar _back: f32;\nvar _local: f32;\nvar _near: f32;\nvar _pixel: f32;\nvar _shown: f32;\nvar _shore: f32;\nvar _param34: f32;\nvar _lately: f32;\nvar _local1: f32;\nvar _damp: f32;\nvar _wet: f32;\nvar _left: f32;\nvar _param35: f32;\nvar _param36: vec4<f32>;\nvar _param37: vec4<f32>;\nvar _param38: vec4<f32>;\nvar _param39: vec4<f32>;\nvar _param40: f32;\nvar _param41: f32;\nvar _film: f32;\nvar _front: f32;\nvar _cover: f32;\nvar _param42: f32;\nvar _param43: f32;\nvar _param44: vec2<f32>;\nvar _lying: vec2<f32>;\nvar _lace: vec3<f32>;\nvar _param45: vec2<f32>;\nvar _param46: vec2<f32>;\nvar _param47: vec2<f32>;\nvar _param48: f32;\nvar _foam: f32;\nvar _param49: vec3<f32>;\nvar _param50: f32;\nvar _clear: f32;\nvar _param51: f32;\nvar _param52: f32;\nvar _shone: vec3<f32>;\nvar _facing: f32;\nvar _sheen: f32;\nvar _param53: vec3<f32>;\nvar _param54: vec3<f32>;\nvar _param55: vec3<f32>;\nvar _heaped: vec3<f32>;\nvar _incident: vec3<f32>;\nvar _param56: vec3<f32>;\nvar _lamps: vec3<f32>;\nvar _i1: i32;\nvar _shaped: f32;\nvar _lightDir: vec3<f32>;\nvar _param57: i32;\nvar _param58: vec3<f32>;\nvar _param59: vec3<f32>;\nvar _foamed: vec3<f32>;\nvar _param60: vec3<f32>;\nvar _covers: f32;\nvar _kept: f32;\nvar _left1: vec3<f32>;\n_param = vUv_1;\nlet _e = placeBehind((&_param));\n_at = _e;\noutColor = vec4<f32>(0f, 0f, 0f, 1f);\n_high = (_at[1u] - unnamed.uWaterLevel);\n_from = (_at.xz - unnamed.uGridOrigin);\n_grid = vec2<f32>(((_from[0u] * unnamed.uGridForward[1u]) - (_from[1u] * unnamed.uGridForward[0u])), dot(_from, unnamed.uGridForward));\n_rimAt = (abs(_grid) / max(unnamed.uGridHalf, vec2<f32>(0.001f, 0.001f)));\n_rim = max(_rimAt[0u], _rimAt[1u]);\n_dist = distance(_at, unnamed.uCameraPos);\nif (((abs(_high) > unnamed.uWetReach) || (_rim > 1f)) || (_dist > 400f)) {\nreturn;\n}\n_param1 = vUv_1;\n_param2 = _at;\n_param3 = unnamed.uCameraPos;\nlet _e1 = faceBehind((&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\n_ax = _param4;\n_ay = _param5;\n_face = _e1;\nlet _e2 = unnamed.uCameraPos;\nlet _e3 = _at;\n_param6 = _at.xz;\n_param7 = _face;\n_param8 = (_e2.xz - _e3.xz);\nlet _e4 = besideDryHull((&_param6), (&_param7), (&_param8));\n_hull = _e4;\nif (_hull == 2i) {\nreturn;\n}\n_lean = length(_face.xz);\n_away = (_face.xz / vec2(max(_lean, 0.0001f)));\n_view = ((unnamed.uCameraPos - _at) / vec3(max(_dist, 0.0001f)));\n_param9 = unnamed.uDetailWind.xy;\nwaveWays((&_param9), (&_param10), (&_param11));\n_waveX = _param10;\n_waveZ = _param11;\nlet _e5 = unnamed.uWaveGain;\n_param12 = _grid;\n_param13 = unnamed.uNearHalf;\nlet _e6 = waveFadeAt((&_param12), (&_param13));\n_gain = (_e5 * _e6);\n_tall = (vec4<f32>(0.622296f, 0.286479f, 0.114592f, 0.047746f) * _gain);\n_param14 = _at.xz;\n_param15 = unnamed.uTime;\n_param16 = _waveX;\n_param17 = _waveZ;\nlet _e7 = wavePhases((&_param14), (&_param15), (&_param16), (&_param17));\n_phase = _e7;\n_still = _phase;\n_i = 0i;\nloop {\nif (_i < 2i) {\n_swing = (_tall * cos(_phase));\n_param18 = (_at.xz - vec2<f32>(dot(_waveX, _swing), dot(_waveZ, _swing)));\n_param19 = unnamed.uTime;\n_param20 = _waveX;\n_param21 = _waveZ;\nlet _e8 = wavePhases((&_param18), (&_param19), (&_param20), (&_param21));\n_phase = _e8;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_over = (_high - dot(_tall, sin(_phase)));\nif (_over < -0.2f) {\nreturn;\n}\n_run = (max(_face[1u], 0f) / max(_lean, 0.001f));\n_param22 = _run;\nlet _e9 = shoreOf((&_param22));\n_param23 = _phase;\n_param24 = _away;\n_param25 = _waveX;\n_param26 = _waveZ;\n_param27 = _gain;\n_param28 = _e9;\nlet _e10 = lapOf((&_param23), (&_param24), (&_param25), (&_param26), (&_param27), (&_param28));\n_lap = _e10;\n_param29 = _at.xz;\n_param30 = _ax.xz;\n_param31 = _ay.xz;\n_param32 = unnamed.uRippleClock;\nlet _e11 = detailAt((&_param29), (&_param30), (&_param31), (&_param32), (&_param33));\n_pattern = _param33;\n_slope = _e11.xy;\n_uneven = clamp(((0.5f + (0.8f * _pattern[0u])) + (0.5f * _pattern[1u])), 0f, 1f);\n_uneven = mix(_uneven, 0.5f, smoothstep(0.05f, 0.4f, max(length(_ax), length(_ay))));\n_chop = ((min(unnamed.uDetailWind[3u], 2f) * 0.02f) * (0.3f + min((_gain * 2f), 1.5f)));\n_climb = (((_lap[0u] * 0.35f) * (0.4f + (1.2f * _uneven))) + ((_chop * 2f) * _uneven));\nlet _e12 = _over;\nif (_over < 0f) {\n_local = min(_run, 7f);\n} else {\n_local = _run;\n}\n_back = (abs(_e12) * _local);\n_near = ((1f - smoothstep(1.5f, 5f, _back)) * (1f - smoothstep(0.9f, 1f, _rim)));\n_pixel = max(abs(_ax[1u]), abs(_ay[1u]));\n_shown = smoothstep(-0.2f, -0.02f, _over);\n_param34 = _run;\nlet _e13 = shoreOf((&_param34));\n_shore = _e13;\nif (_hull == 1i) {\n_local1 = 0f;\n} else {\n_local1 = min(_lap[2u], 0.4f);\n}\n_lately = _local1;\n_damp = ((_climb + _lately) + ((((0.05f + (0.5f * _lap[0u])) + _chop) * (0.6f + (0.9f * _uneven))) * (1f + (0.5f * _shore))));\n_wet = (((unnamed.uEdge[2u] * _near) * _shown) * (1f - smoothstep((_damp * 0.45f), (_damp + _pixel), _over)));\nif (_hull == 0i) {\n_param35 = _high;\n_param36 = _still;\n_param37 = _tall;\n_param38 = _waveX;\n_param39 = _waveZ;\n_param40 = _uneven;\n_param41 = _pixel;\nlet _e14 = leftWet((&_param35), (&_param36), (&_param37), (&_param38), (&_param39), (&_param40), (&_param41));\n_left = _e14;\n_wet = max(_wet, (((unnamed.uEdge[2u] * _shown) * (1f - smoothstep(0.9f, 1f, _rim))) * _left));\n}\n_film = ((_near * _shown) * (1f - smoothstep((_climb - _pixel), ((_climb + _pixel) + 0.004f), _over)));\n_front = smoothstep(((_climb * 0.3f) - _pixel), _climb, _over);\nlet _e15 = unnamed.uEdge[1u];\nlet _e16 = _lap[1u];\n_param42 = unnamed.uFoamGain;\n_param43 = unnamed.uDetailWind[3u];\nlet _e17 = chopAt((&_param42), (&_param43));\nlet _e18 = _front;\n_param44 = _pattern;\nlet _e19 = patchOf((&_param44));\n_cover = ((min((((_e15 * (_e16 + _e17)) * (0.2f + (1.8f * _e18))) * _e19), 0.8f) * _film) * smoothstep(-0.08f, 0f, _over));\n_lying = ((_at.xz - vec2<f32>(dot(_waveX, _swing), dot(_waveZ, _swing))) + (((_away * _over) * _lean) * 1.5f));\nlet _e20 = _ax;\nlet _e21 = _away;\nlet _e22 = _ax[1u];\nlet _e23 = _lean;\nlet _e24 = _ay;\nlet _e25 = _away;\nlet _e26 = _ay[1u];\nlet _e27 = _lean;\n_param45 = _lying;\n_param46 = (_e20.xz + ((_e21 * _e22) * _e23));\n_param47 = (_e24.xz + ((_e25 * _e26) * _e27));\n_param48 = unnamed.uRippleClock;\nlet _e28 = laceAt((&_param45), (&_param46), (&_param47), (&_param48));\n_lace = _e28;\n_param49 = _lace;\n_param50 = _cover;\nlet _e29 = laced((&_param49), (&_param50));\n_foam = (_e29 * 0.9f);\n_param51 = _dist;\n_param52 = _at[1u];\nlet _e30 = mediumFog((&_param51), (&_param52));\n_clear = (1f - _e30);\n_shone = normalize((_face + ((vec3<f32>(_slope[0u], 0f, _slope[1u]) * 0.5f) * (1f - _lean))));\n_facing = clamp(dot(_shone, _view), 0f, 1f);\n_sheen = (((max(_film, (0.5f * _wet)) * unnamed.uEdge[2u]) * (unnamed.uLiquid[0u] + ((0.5f - (0.5f * unnamed.uLiquid[0u])) * pow((1f - _facing), 5f)))) * smoothstep(-0.02f, 0f, _over));\nif (_sheen > 0.004f) {\nlet _e31 = _view;\nlet _e32 = _shone;\n_param53 = _at;\n_param54 = _face;\n_param55 = reflect(-(_e31), _e32);\nlet _e33 = openFrom((&_param53), (&_param54), (&_param55));\n_sheen = (_sheen * _e33);\n}\n_heaped = normalize((_face + vec3<f32>(0f, 0.7f, 0f)));\nlet _e34 = unnamed.uAmbient;\nlet _e35 = unnamed.uDirectionalColor;\n_param56 = _at;\nlet _e36 = sunShade((&_param56));\n_incident = (_e34 + ((_e35 * _e36) * max(dot(_heaped, unnamed.uDirectionalDir), 0f)));\n_lamps = vec3<f32>(0f, 0f, 0f);\n_i1 = 0i;\nloop {\nif (_i1 < 16i) {\nif (_i1 >= unnamed.uLightCount) {\nbreak;\n}\n_param57 = _i1;\n_param58 = _at;\nlet _e37 = lampAt((&_param57), (&_param58), (&_param59));\n_lightDir = _param59;\n_shaped = _e37;\nif (_shaped <= 0f) {\ncontinue;\n}\n_lamps = (_lamps + (((unnamed.uLightColor[_i1] * max(dot(_heaped, _lightDir), 0f)) * _shaped) * 0.6f));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i1 = (_i1 + 1i);\n}\n}\nlet _e38 = unnamed.uLiquidFoam;\nlet _e39 = _incident;\n_param60 = _lamps;\nlet _e40 = lampsOnFoam((&_param60));\n_foamed = (_e38 * (_e39 + _e40));\n_covers = (unnamed.uLiquidStain[3u] * smoothstep(0f, 0.5f, _wet));\n_kept = (((1f - (mix((0.48f * _wet), (0.97f * _covers), unnamed.uLiquidStain[3u]) * _clear)) * (1f - (_sheen * _clear))) * (1f - (_foam * _clear)));\n_left1 = ((unnamed.uLiquidStain.xyz * (_incident + _lamps)) * _covers);\nlet _e41 = mediumColor();\nlet _e42 = ((((((_e41 * 0.8f) * _sheen) + _left1) * (1f - _foam)) + (_foamed * _foam)) * _clear);\noutColor = vec4<f32>(_e42.x, _e42.y, _e42.z, _kept);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\nmain_1();\nreturn outColor;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const WATERWET_BINDINGS = {
  "WATER_WET_FRAG": {
    "uniforms": 1,
    "uniformSize": 3104,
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
        "size": 16,
        "type": "vec4"
      },
      "uWetReach": {
        "offset": 128,
        "size": 4,
        "type": "float"
      },
      "uWetWas": {
        "offset": 144,
        "size": 16,
        "type": "vec4"
      },
      "uLiquid": {
        "offset": 160,
        "size": 16,
        "type": "vec4"
      },
      "uLiquidFoam": {
        "offset": 176,
        "size": 12,
        "type": "vec3"
      },
      "uLiquidStain": {
        "offset": 192,
        "size": 16,
        "type": "vec4"
      },
      "uWetDries": {
        "offset": 208,
        "size": 4,
        "type": "float"
      },
      "uLightCount": {
        "offset": 212,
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
      "uSunShadeMatrix": {
        "offset": 1776,
        "size": 64,
        "type": "mat4"
      },
      "uSunShadeMoving": {
        "offset": 1840,
        "size": 64,
        "type": "mat4"
      },
      "uSunShade": {
        "offset": 1904,
        "size": 16,
        "type": "vec4"
      },
      "uSunShadeReach": {
        "offset": 1920,
        "size": 8,
        "type": "vec2"
      },
      "uSunShadeLayers": {
        "offset": 1928,
        "size": 4,
        "type": "int"
      },
      "uLampShade": {
        "offset": 1936,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLampShadeAt": {
        "offset": 2192,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLiveShade": {
        "offset": 2448,
        "size": 32,
        "type": "vec4",
        "length": 2,
        "stride": 16
      },
      "uLiveShadeAt": {
        "offset": 2480,
        "size": 32,
        "type": "vec4",
        "length": 2,
        "stride": 16
      },
      "uFogColor": {
        "offset": 2512,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 2528,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 2544,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 2560,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwater": {
        "offset": 2576,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterRise": {
        "offset": 2592,
        "size": 16,
        "type": "vec4"
      },
      "uFogLayer2": {
        "offset": 2608,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 2624,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 2640,
        "size": 16,
        "type": "vec4"
      },
      "uDryCount": {
        "offset": 2656,
        "size": 4,
        "type": "int"
      },
      "uDryPlace": {
        "offset": 2672,
        "size": 128,
        "type": "vec4",
        "length": 8,
        "stride": 16
      },
      "uDrySize": {
        "offset": 2800,
        "size": 128,
        "type": "vec4",
        "length": 8,
        "stride": 16
      },
      "uRippleClock": {
        "offset": 2928,
        "size": 4,
        "type": "float"
      },
      "uDetailWind": {
        "offset": 2944,
        "size": 16,
        "type": "vec4"
      },
      "uDepthToWorld": {
        "offset": 2960,
        "size": 64,
        "type": "mat4"
      },
      "uWorldToDepth": {
        "offset": 3024,
        "size": 64,
        "type": "mat4"
      },
      "uInvViewport": {
        "offset": 3088,
        "size": 8,
        "type": "vec2"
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
      "uDetail": {
        "texture": 35,
        "sampler": 36,
        "type": "sampler2D"
      },
      "uSceneDepth": {
        "texture": 37,
        "sampler": 38,
        "type": "sampler2D"
      }
    }
  }
} as const;
