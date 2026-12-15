/*
 * Generated from ../globalMedium.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const MEDIUM_FRAG_WGSL = "struct Uniforms {\nuDepthToWorld: mat4x4<f32>,\nuCameraPos: vec3<f32>,\nuSunDir: vec3<f32>,\nuSunColor: vec3<f32>,\nuAmbient: vec3<f32>,\nuDensity: f32,\nuHeight: vec2<f32>,\nuLayer2_: vec3<f32>,\nuAlbedo: vec3<f32>,\nuScatter: vec2<f32>,\nuAnisotropy: f32,\nuMaxDistance: f32,\nuSteps: i32,\nuSunShadow: f32,\nuLightViewProj: mat4x4<f32>,\nuMovingLightViewProj: mat4x4<f32>,\nuSunLayers: i32,\nuLampCount: i32,\nuLampFalloff: i32,\nuLampPosition: array<vec4<f32>, 16>,\nuLampColor: array<vec4<f32>, 16>,\nuLampAim: array<vec4<f32>, 16>,\nuLampCone: array<vec4<f32>, 16>,\nuLampShadow: array<vec4<f32>, 16>,\nuLampShadowAt: array<vec4<f32>, 16>,\nuLampLive: array<vec4<f32>, 16>,\nuLampLiveAt: array<vec4<f32>, 16>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(34) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uSunShadows_s: sampler;\n@group(0) @binding(36) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(37) \nvar uPointShadows_s: sampler;\nvar<private> vUv_1: vec2<f32>;\n@group(0) @binding(32) \nvar uDepth_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uDepth_s: sampler;\nvar<private> fragColor: vec4<f32>;\nvar<private> gl_FragCoord_1: vec4<f32>;\nfn phase(_cosTheta: ptr<function, f32>, _g: ptr<function, f32>) -> f32 {\nvar _g2_: f32;\nvar _d: f32;\n_g2_ = ((*_g) * (*_g));\n_d = max(((1f + _g2_) - ((2f * (*_g)) * (*_cosTheta))), 0.0001f);\nreturn ((1f - _g2_) / ((12.566371f * _d) * sqrt(_d)));\n}\nfn occlusion(_stored: ptr<function, f32>, _compare: ptr<function, f32>) -> f32 {\nreturn smoothstep(-0.0025f, 0.0025f, ((*_compare) - (*_stored)));\n}\nfn octEncode(_d: ptr<function, vec3<f32>>) -> vec2<f32> {\nvar _n: vec3<f32>;\nvar _p: vec2<f32>;\nvar _local: vec2<f32>;\n_n = ((*_d) / vec3(((abs((*_d)[0u]) + abs((*_d)[1u])) + abs((*_d)[2u]))));\nif (_n[2u] >= 0f) {\n_local = _n.xy;\n} else {\n_local = ((vec2(1f) - abs(vec2<f32>(_n[1u], _n[0u]))) * vec2<f32>(select(-1f, 1f, (_n[0u] >= 0f)), select(-1f, 1f, (_n[1u] >= 0f))));\n}\n_p = _local;\nreturn ((_p * 0.5f) + vec2(0.5f));\n}\nfn lampMapReach(_map: ptr<function, vec4<f32>>, _at: ptr<function, vec4<f32>>, _p: ptr<function, vec3<f32>>) -> f32 {\nvar _toPoint: vec3<f32>;\nvar _dist: f32;\nvar _stored: f32;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;\nif ((*_map)[0u] < 0f) {\nreturn 1f;\n}\n_toPoint = ((*_p) - (*_at).xyz);\n_dist = length(_toPoint);\nif (_dist <= (*_map)[1u]) {\nreturn 1f;\n}\n_param = _toPoint;\nlet _e = octEncode((&_param));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_map)[0u]);\n_stored = textureSampleLevel(uPointShadows_t, uPointShadows_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\nlet _e2 = _dist;\nlet _e3 = (*_at)[3u];\n_param1 = _stored;\n_param2 = ((_e2 - 0.05f) / _e3);\nlet _e4 = occlusion((&_param1), (&_param2));\nreturn (1f - (_e4 * (*_map)[2u]));\n}\nfn lampsAlong(_start: ptr<function, vec3<f32>>, _dir: ptr<function, vec3<f32>>, _segment: ptr<function, f32>, _shadowAt: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _mid: vec3<f32>;\nvar _sum: vec3<f32>;\nvar _i: i32;\nvar _toLamp: vec3<f32>;\nvar _dist: f32;\nvar _radius: f32;\nvar _exponent: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window: f32;\nvar _along: f32;\nvar _h: f32;\nvar _halfway: f32;\nvar _mean: f32;\nvar _l: vec3<f32>;\nvar _cone: f32;\nvar _reach1: f32;\nvar _param: vec4<f32>;\nvar _param1: vec4<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec4<f32>;\nvar _param4: vec4<f32>;\nvar _param5: vec3<f32>;\nvar _param6: f32;\nvar _param7: f32;\n_mid = ((*_start) + ((*_dir) * (0.5f * (*_segment))));\n_sum = vec3<f32>(0f, 0f, 0f);\n_i = 0i;\nloop {\nif (_i < 16i) {\nif (_i >= unnamed.uLampCount) {\nbreak;\n}\n_toLamp = (unnamed.uLampPosition[_i].xyz - _mid);\n_dist = length(_toLamp);\n_radius = max((unnamed.uLampPosition[_i][3u]), 0.0001f);\n_exponent = (unnamed.uLampColor[_i][3u]);\nif (_exponent > 0f) {\n_reach = (_dist / _radius);\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _exponent);\n} else {\nif (unnamed.uLampFalloff == 1i) {\n_window = clamp((1f - pow((_dist / _radius), 4f)), 0f, 1f);\n_along = dot(_toLamp, (*_dir));\n_h = sqrt(max(((_dist * _dist) - (_along * _along)), 0.01f));\n_halfway = (0.5f * (*_segment));\n_mean = ((atan(((_halfway - _along) / _h)) - atan(((-(_halfway) - _along) / _h))) / (_h * max((*_segment), 0.0001f)));\n_falloff = ((_window * _window) * _mean);\n} else {\n_falloff = clamp((1f - (_dist / _radius)), 0f, 1f);\n_falloff = (_falloff * _falloff);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_l = (_toLamp / vec3(max(_dist, 0.0001f)));\n_cone = smoothstep((unnamed.uLampCone[_i][1u]), (unnamed.uLampCone[_i][0u]), dot(-(_l), unnamed.uLampAim[_i].xyz));\nif (_cone <= 0f) {\ncontinue;\n}\nlet _e = _i;\n_param = unnamed.uLampShadow[_i];\n_param1 = unnamed.uLampShadowAt[_e];\n_param2 = (*_shadowAt);\nlet _e1 = lampMapReach((&_param), (&_param1), (&_param2));\nlet _e2 = _i;\n_param3 = unnamed.uLampLive[_i];\n_param4 = unnamed.uLampLiveAt[_e2];\n_param5 = (*_shadowAt);\nlet _e3 = lampMapReach((&_param3), (&_param4), (&_param5));\n_reach1 = min(_e1, _e3);\nlet _e4 = unnamed.uLampColor[_i];\nlet _e5 = _falloff;\nlet _e6 = _cone;\nlet _e7 = _reach1;\n_param6 = dot((*_dir), _l);\n_param7 = unnamed.uAnisotropy;\nlet _e8 = phase((&_param6), (&_param7));\n_sum = (_sum + (_e4.xyz * (((_e5 * _e6) * _e7) * _e8)));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn _sum;\n}\nfn sunReach(_worldPos: ptr<function, vec3<f32>>) -> f32 {\nvar _lightPos: vec4<f32>;\nvar _p: vec3<f32>;\nvar _fromCentre: vec2<f32>;\nvar _edgeFade: f32;\nvar _compare: f32;\nvar _blocked: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _movingPos: vec4<f32>;\nvar _pm: vec3<f32>;\nvar _param4: f32;\nvar _param5: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nvar _phi4: bool;\nvar _phi5: bool;\nvar _phi6: bool;\nvar _phi7: bool;\nvar _phi8: bool;\nvar _phi9: bool;\nlet _e = (*_worldPos);\n_lightPos = (unnamed.uLightViewProj * vec4<f32>(_e.x, _e.y, _e.z, 1f));\nif (_lightPos[3u] <= 0f) {\nreturn 1f;\n}\n_p = (((_lightPos.xyz / vec3(_lightPos[3u])) * 0.5f) + vec3(0.5f));\nlet _e1 = (_p[2u] > 1f);\n_phi = _e1;\nif !(_e1) {\n_phi = (_p[0u] < 0f);\n}\nlet _e2 = _phi;\n_phi1 = _e2;\nif !(_e2) {\n_phi1 = (_p[0u] > 1f);\n}\nlet _e3 = _phi1;\n_phi2 = _e3;\nif !(_e3) {\n_phi2 = (_p[1u] < 0f);\n}\nlet _e4 = _phi2;\n_phi3 = _e4;\nif !(_e4) {\n_phi3 = (_p[1u] > 1f);\n}\nif _phi3 {\nreturn 1f;\n}\n_fromCentre = (abs((_p.xy - vec2(0.5f))) * 2f);\n_edgeFade = (1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u])));\n_edgeFade = (_edgeFade * (1f - smoothstep(0.9f, 1f, _p[2u])));\nif (_edgeFade <= 0f) {\nreturn 1f;\n}\n_compare = (_p[2u] - 0.0015f);\nlet _e5 = _p.xy;\nlet _e6 = vec3<f32>(_e5.x, _e5.y, 0f);\n_param = textureSampleLevel(uSunShadows_t, uSunShadows_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z), 0f).x;\n_param1 = _compare;\nlet _e7 = occlusion((&_param), (&_param1));\n_blocked = _e7;\nif ((unnamed.uSunLayers & 1i) != 0i) {\nlet _e8 = _blocked;\nlet _e9 = _p.xy;\nlet _e10 = vec3<f32>(_e9.x, _e9.y, 2f);\n_param2 = textureSampleLevel(uSunShadows_t, uSunShadows_s, vec2<f32>(_e10.x, _e10.y), i32(_e10.z), 0f).x;\n_param3 = _compare;\nlet _e11 = occlusion((&_param2), (&_param3));\n_blocked = max(_e8, _e11);\n}\nlet _e12 = (*_worldPos);\n_movingPos = (unnamed.uMovingLightViewProj * vec4<f32>(_e12.x, _e12.y, _e12.z, 1f));\n_pm = (((_movingPos.xyz / vec3(_movingPos[3u])) * 0.5f) + vec3(0.5f));\nlet _e13 = ((unnamed.uSunLayers & 2i) != 0i);\n_phi4 = _e13;\nif _e13 {\n_phi4 = (_movingPos[3u] > 0f);\n}\nlet _e14 = _phi4;\n_phi5 = _e14;\nif _e14 {\n_phi5 = (_pm[2u] <= 1f);\n}\nlet _e15 = _phi5;\n_phi6 = _e15;\nif _e15 {\n_phi6 = (_pm[0u] >= 0f);\n}\nlet _e16 = _phi6;\n_phi7 = _e16;\nif _e16 {\n_phi7 = (_pm[0u] <= 1f);\n}\nlet _e17 = _phi7;\n_phi8 = _e17;\nif _e17 {\n_phi8 = (_pm[1u] >= 0f);\n}\nlet _e18 = _phi8;\n_phi9 = _e18;\nif _e18 {\n_phi9 = (_pm[1u] <= 1f);\n}\nif _phi9 {\nlet _e19 = _blocked;\nlet _e20 = _pm.xy;\nlet _e21 = vec3<f32>(_e20.x, _e20.y, 1f);\nlet _e22 = _pm[2u];\n_param4 = textureSampleLevel(uSunShadows_t, uSunShadows_s, vec2<f32>(_e21.x, _e21.y), i32(_e21.z), 0f).x;\n_param5 = (_e22 - 0.0015f);\nlet _e23 = occlusion((&_param4), (&_param5));\n_blocked = max(_e19, _e23);\n}\nreturn mix(1f, (1f - _blocked), (unnamed.uSunShadow * _edgeFade));\n}\nfn layerDepth(_density: ptr<function, f32>, _falloff: ptr<function, f32>, _baseY: ptr<function, f32>, _s0_: ptr<function, f32>, _s1_: ptr<function, f32>, _dir: ptr<function, vec3<f32>>) -> f32 {\nvar _len: f32;\nvar _climb: f32;\nvar _shape: f32;\nvar _local: f32;\nvar _start: f32;\n_len = ((*_s1_) - (*_s0_));\n_climb = (((*_falloff) * (*_dir)[1u]) * _len);\nif (abs(_climb) < 0.0001f) {\n_local = (1f - (0.5f * _climb));\n} else {\n_local = ((1f - exp(-(_climb))) / _climb);\n}\n_shape = _local;\n_start = exp(min((-((*_falloff)) * ((unnamed.uCameraPos[1u] + ((*_dir)[1u] * (*_s0_))) - (*_baseY))), 80f));\nreturn ((((*_density) * _start) * _len) * _shape);\n}\nfn segmentDepth(_s0: ptr<function, f32>, _s1: ptr<function, f32>, _dir: ptr<function, vec3<f32>>) -> f32 {\nvar _depth: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: vec3<f32>;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: vec3<f32>;\n_param = unnamed.uDensity;\n_param1 = unnamed.uHeight[0u];\n_param2 = unnamed.uHeight[1u];\n_param3 = (*_s0);\n_param4 = (*_s1);\n_param5 = (*_dir);\nlet _e = layerDepth((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\n_depth = _e;\nif (unnamed.uLayer2_[0u] > 0f) {\n_param6 = unnamed.uLayer2_[0u];\n_param7 = unnamed.uLayer2_[1u];\n_param8 = unnamed.uLayer2_[2u];\n_param9 = (*_s0);\n_param10 = (*_s1);\n_param11 = (*_dir);\nlet _e1 = layerDepth((&_param6), (&_param7), (&_param8), (&_param9), (&_param10), (&_param11));\n_depth = (_depth + _e1);\n}\nreturn _depth;\n}\nfn hash21(_p: ptr<function, vec2<f32>>) -> f32 {\nreturn fract((sin(dot((*_p), vec2<f32>(127.1f, 311.7f))) * 43758.547f));\n}\nfn main_1() {\nvar _ndc: vec2<f32>;\nvar _probe: vec4<f32>;\nvar _dir: vec3<f32>;\nvar _stored: f32;\nvar _far: f32;\nvar _hit: vec4<f32>;\nvar _steps: i32;\nvar _dither: f32;\nvar _param: vec2<f32>;\nvar _scatter: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;\nvar _sunLit: vec3<f32>;\nvar _skyLit: vec3<f32>;\nvar _inscatter: vec3<f32>;\nvar _transmittance: f32;\nvar _previous: f32;\nvar _i: i32;\nvar _u: f32;\nvar _next: f32;\nvar _segment: f32;\nvar _travelled: f32;\nvar _segmentTransmittance: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: vec3<f32>;\nvar _scattered: f32;\nvar _at: vec3<f32>;\nvar _lit: f32;\nvar _param6: vec3<f32>;\nvar _light: vec3<f32>;\nvar _param7: vec3<f32>;\nvar _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: vec3<f32>;\n_ndc = ((vUv_1 * 2f) - vec2(1f));\nlet _e = _ndc;\n_probe = (unnamed.uDepthToWorld * vec4<f32>(_e.x, _e.y, 0.5f, 1f));\n_dir = normalize(((_probe.xyz / vec3(_probe[3u])) - unnamed.uCameraPos));\n_stored = textureSampleLevel(uDepth_t, uDepth_s, vUv_1, 0f).x;\n_far = unnamed.uMaxDistance;\nif !((_stored <= 0f)) {\nlet _e1 = _ndc;\n_hit = (unnamed.uDepthToWorld * vec4<f32>(_e1.x, _e1.y, _stored, 1f));\nif (_hit[3u] > 0.000001f) {\n_far = min(_far, dot(((_hit.xyz / vec3(_hit[3u])) - unnamed.uCameraPos), _dir));\n}\n}\nif (_far <= 0f) {\nfragColor = vec4<f32>(0f, 0f, 0f, 1f);\nreturn;\n}\n_steps = clamp(unnamed.uSteps, 1i, 64i);\n_param = gl_FragCoord_1.xy;\nlet _e2 = hash21((&_param));\n_dither = (_e2 - 0.5f);\nlet _e3 = unnamed.uAlbedo;\nlet _e4 = unnamed.uScatter[0u];\n_param1 = dot(_dir, unnamed.uSunDir);\n_param2 = unnamed.uAnisotropy;\nlet _e5 = phase((&_param1), (&_param2));\n_scatter = (_e3 * (_e4 * _e5));\n_sunLit = (unnamed.uSunColor * _scatter);\n_skyLit = ((unnamed.uAmbient * unnamed.uAlbedo) * (unnamed.uScatter[1u] / 12.566371f));\n_inscatter = vec3<f32>(0f, 0f, 0f);\n_transmittance = 1f;\n_previous = 0f;\n_i = 0i;\nloop {\nif (_i < 64i) {\nif (_i >= _steps) {\nbreak;\n}\n_u = (f32((_i + 1i)) / f32(_steps));\n_next = (_far * pow(_u, 2f));\n_segment = (_next - _previous);\n_travelled = (0.5f * (_previous + _next));\n_previous = _next;\n_param3 = (_next - _segment);\n_param4 = _next;\n_param5 = _dir;\nlet _e6 = segmentDepth((&_param3), (&_param4), (&_param5));\n_segmentTransmittance = exp(-(_e6));\n_scattered = (1f - _segmentTransmittance);\n_at = (unnamed.uCameraPos + (_dir * (_travelled + (_dither * _segment))));\n_lit = 1f;\nif (unnamed.uSunShadow > 0f) {\n_param6 = _at;\nlet _e7 = sunReach((&_param6));\n_lit = _e7;\n}\n_light = ((_sunLit * _lit) + _skyLit);\nif (unnamed.uLampCount > 0i) {\nlet _e8 = unnamed.uAlbedo;\n_param7 = (unnamed.uCameraPos + (_dir * (_travelled - (0.5f * _segment))));\n_param8 = _dir;\n_param9 = _segment;\n_param10 = _at;\nlet _e9 = lampsAlong((&_param7), (&_param8), (&_param9), (&_param10));\n_light = (_light + (_e8 * _e9));\n}\n_inscatter = (_inscatter + (_light * (_transmittance * _scattered)));\n_transmittance = (_transmittance * _segmentTransmittance);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nlet _e10 = (_inscatter * 12.566371f);\nfragColor = vec4<f32>(_e10.x, _e10.y, _e10.z, _transmittance);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>, @builtin(position) gl_FragCoord: vec4<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\ngl_FragCoord_1 = gl_FragCoord;\nmain_1();\nreturn fragColor;\n}\n";

export const MEDIUM_UPSAMPLE_FRAG_WGSL = "struct Uniforms {\nuMediumTexel: vec2<f32>,\nuDepthToViewZ: vec4<f32>,\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(34) \nvar uDepth_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uDepth_s: sampler;\nvar<private> vUv_1: vec2<f32>;\n@group(0) @binding(32) \nvar uMedium_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uMedium_s: sampler;\nvar<private> fragColor: vec4<f32>;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn viewDistance(_stored: ptr<function, f32>) -> f32 {\nvar _ndc: f32;\n_ndc = (1f - ((*_stored) * 2f));\nreturn abs((((unnamed.uDepthToViewZ[0u] * _ndc) + unnamed.uDepthToViewZ[1u]) / ((unnamed.uDepthToViewZ[2u] * _ndc) + unnamed.uDepthToViewZ[3u])));\n}\nfn main_1() {\nvar _here: f32;\nvar _param: f32;\nvar _coord: vec2<f32>;\nvar _base: vec2<f32>;\nvar _f: vec2<f32>;\nvar _total: vec4<f32>;\nvar _weight: f32;\nvar _nearest: vec4<f32>;\nvar _nearestGap: f32;\nvar _i: i32;\nvar _offset: vec2<f32>;\nvar _uv: vec2<f32>;\nvar _bilinear: f32;\nvar _there: f32;\nvar _param1: f32;\nvar _gap: f32;\nvar _sampled: vec4<f32>;\nvar _depthWeight: f32;\nvar _medium: vec4<f32>;\nvar _local: vec4<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\n_param = textureSampleLevel(uDepth_t, uDepth_s, vUv_1, 0f).x;\nlet _e = viewDistance((&_param));\n_here = _e;\n_coord = ((vUv_1 / unnamed.uMediumTexel) - vec2(0.5f));\n_base = floor(_coord);\n_f = (_coord - _base);\n_total = vec4<f32>(0f, 0f, 0f, 0f);\n_weight = 0f;\n_nearest = vec4<f32>(0f, 0f, 0f, 1f);\n_nearestGap = 1000000000000000000000000000000f;\n_i = 0i;\nloop {\nif (_i < 4i) {\n_offset = vec2<f32>(f32((_i & 1i)), f32(((_i >> bitcast<u32>(1i)) & 1i)));\n_uv = (((_base + _offset) + vec2(0.5f)) * unnamed.uMediumTexel);\n_bilinear = (mix((1f - _f[0u]), _f[0u], _offset[0u]) * mix((1f - _f[1u]), _f[1u], _offset[1u]));\n_param1 = textureSampleLevel(uDepth_t, uDepth_s, _uv, 0f).x;\nlet _e1 = viewDistance((&_param1));\n_there = _e1;\n_gap = (abs((_there - _here)) / max(min(_there, _here), 0.001f));\n_sampled = textureSampleLevel(uMedium_t, uMedium_s, _uv, 0f);\nif (_gap < _nearestGap) {\n_nearestGap = _gap;\n_nearest = _sampled;\n}\n_depthWeight = (1f - smoothstep(0.04f, 0.05f, _gap));\n_total = (_total + ((_sampled * _bilinear) * _depthWeight));\n_weight = (_weight + (_bilinear * _depthWeight));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nif (_weight > 0.0001f) {\n_local = (_total / vec4(_weight));\n} else {\n_local = _nearest;\n}\n_medium = _local;\nif (unnamed.uOutputTransform != 0i) {\n_param2 = _medium.xyz;\nlet _e2 = applyOutputTransform((&_param2));\n_medium = vec4<f32>(_e2.x, _e2.y, _e2.z, _medium.w);\n_param3 = vec3(_medium[3u]);\nlet _e3 = linearToSrgb((&_param3));\n_medium[3u] = _e3.x;\n}\nfragColor = _medium;\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const GLOBALMEDIUM_BINDINGS = {
  "MEDIUM_FRAG": {
    "uniforms": 1,
    "uniformSize": 2400,
    "fields": {
      "uDepthToWorld": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uCameraPos": {
        "offset": 64,
        "size": 12,
        "type": "vec3"
      },
      "uSunDir": {
        "offset": 80,
        "size": 12,
        "type": "vec3"
      },
      "uSunColor": {
        "offset": 96,
        "size": 12,
        "type": "vec3"
      },
      "uAmbient": {
        "offset": 112,
        "size": 12,
        "type": "vec3"
      },
      "uDensity": {
        "offset": 124,
        "size": 4,
        "type": "float"
      },
      "uHeight": {
        "offset": 128,
        "size": 8,
        "type": "vec2"
      },
      "uLayer2": {
        "offset": 144,
        "size": 12,
        "type": "vec3"
      },
      "uAlbedo": {
        "offset": 160,
        "size": 12,
        "type": "vec3"
      },
      "uScatter": {
        "offset": 176,
        "size": 8,
        "type": "vec2"
      },
      "uAnisotropy": {
        "offset": 184,
        "size": 4,
        "type": "float"
      },
      "uMaxDistance": {
        "offset": 188,
        "size": 4,
        "type": "float"
      },
      "uSteps": {
        "offset": 192,
        "size": 4,
        "type": "int"
      },
      "uSunShadow": {
        "offset": 196,
        "size": 4,
        "type": "float"
      },
      "uLightViewProj": {
        "offset": 208,
        "size": 64,
        "type": "mat4"
      },
      "uMovingLightViewProj": {
        "offset": 272,
        "size": 64,
        "type": "mat4"
      },
      "uSunLayers": {
        "offset": 336,
        "size": 4,
        "type": "int"
      },
      "uLampCount": {
        "offset": 340,
        "size": 4,
        "type": "int"
      },
      "uLampFalloff": {
        "offset": 344,
        "size": 4,
        "type": "int"
      },
      "uLampPosition": {
        "offset": 352,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLampColor": {
        "offset": 608,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLampAim": {
        "offset": 864,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLampCone": {
        "offset": 1120,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLampShadow": {
        "offset": 1376,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLampShadowAt": {
        "offset": 1632,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLampLive": {
        "offset": 1888,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      },
      "uLampLiveAt": {
        "offset": 2144,
        "size": 256,
        "type": "vec4",
        "length": 16,
        "stride": 16
      }
    },
    "textures": {
      "uDepth": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      },
      "uSunShadows": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2DArray"
      },
      "uPointShadows": {
        "texture": 36,
        "sampler": 37,
        "type": "sampler2DArray"
      }
    }
  },
  "MEDIUM_UPSAMPLE_FRAG": {
    "uniforms": 1,
    "uniformSize": 48,
    "fields": {
      "uMediumTexel": {
        "offset": 0,
        "size": 8,
        "type": "vec2"
      },
      "uDepthToViewZ": {
        "offset": 16,
        "size": 16,
        "type": "vec4"
      },
      "uOutputTransform": {
        "offset": 32,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 36,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uMedium": {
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
  }
} as const;
