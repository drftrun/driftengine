/*
 * Generated from ../lightVolume.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

import { storedShader, type ShaderStore } from '../storedShaders.ts';

export const LIGHT_VOLUME_VERT_WGSL = "struct Uniforms {\nuViewProj: mat4x4<f32>,\nuModel: mat4x4<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(3) member: vec3<f32>,\n@location(4) member_1: vec3<f32>,\n@location(2) member_2: vec3<f32>,\n@location(0) member_3: vec3<f32>,\n@location(1) member_4: f32,\n@builtin(position) gl_Position: vec4<f32>,\n}\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vLocal: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEnergy: f32;\nvar<private> aEmissive_1: f32;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nfn main_1() {\nvar _world: vec4<f32>;\nlet _e = aPosition_1;\n_world = (unnamed.uModel * vec4<f32>(_e.x, _e.y, _e.z, 1f));\nvWorldPos = _world.xyz;\nvLocal = aPosition_1;\nlet _e1 = unnamed.uModel;\nvNormal = (mat3x3<f32>(_e1[0].xyz, _e1[1].xyz, _e1[2].xyz) * aNormal_1);\nvColor = aColor_1;\nvEnergy = aEmissive_1;\nunnamed_1.gl_Position = (unnamed.uViewProj * _world);\nreturn;\n}\n@vertex \nfn main(@location(0) aPosition: vec3<f32>, @location(1) aNormal: vec3<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32) -> VertexOutput {\naPosition_1 = aPosition;\naNormal_1 = aNormal;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vWorldPos, vLocal, vNormal, vColor, vEnergy, unnamed_1.gl_Position);\n}\n";

/** The permutations below, every line of them once. See `scripts/wgsl/compact.mjs`. */
const STORE: ShaderStore = {"texts":["struct Uniforms {\n    uStrength: f32,\n    uLength: f32,\n    uSpread: f32,\n    uDust: f32,\n    uDustScale: f32,\n    uDustOffset: vec3<f32>,\n    uOutputTransform: i32,\n    uOutputExposure: f32,\n    uNear: f32,\n    uCameraLocal: vec3<f32>,\n    uModelWorld: mat4x4<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uSamples: i32,\n    uSceneDepthEnabled: i32,\n    uInvViewport: vec2<f32>,\n    uDepthToLocal: mat4x4<f32>,\n}","@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vLocal_1: vec3<f32>;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(32) \nvar uSceneDepth_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uSceneDepth_s: sampler;\nvar<private> fragColor: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> vEnergy_1: f32;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> vWorldPos_1: vec3<f32>;","fn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}","fn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}","fn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}","fn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {","var _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}","fn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}","fn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}","fn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}","fn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);","_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);","let _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}","fn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}","fn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {","return clamp((((*_pointY) - unnamed.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}","fn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);","_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);","}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}","fn waterTakes(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nif (unnamed.uUnderwaterRise[3u] < 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e = unnamed.uUnderwater;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));","_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), exp((-(_e.yzw) * _e1)), vec3(_e3));\n}","fn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));","_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}","fn hash31(_p: ptr<function, vec3<f32>>) -> f32 {\nreturn fract((sin(dot((*_p), vec3<f32>(127.1f, 311.7f, 74.7f))) * 43758.547f));\n}","fn volumeNoise(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _i: vec3<f32>;\nvar _f: vec3<f32>;\nvar _u: vec3<f32>;\nvar _x00_: f32;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _x10_: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _x01_: f32;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _x11_: f32;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;","_i = floor((*_p));\n_f = fract((*_p));\n_u = ((_f * _f) * (vec3(3f) - (_f * 2f)));\n_param = (_i + vec3<f32>(0f, 0f, 0f));\nlet _e = hash31((&_param));\n_param1 = (_i + vec3<f32>(1f, 0f, 0f));\nlet _e1 = hash31((&_param1));\n_x00_ = mix(_e, _e1, _u[0u]);\n_param2 = (_i + vec3<f32>(0f, 1f, 0f));\nlet _e2 = hash31((&_param2));\n_param3 = (_i + vec3<f32>(1f, 1f, 0f));\nlet _e3 = hash31((&_param3));\n_x10_ = mix(_e2, _e3, _u[0u]);\n_param4 = (_i + vec3<f32>(0f, 0f, 1f));\nlet _e4 = hash31((&_param4));\n_param5 = (_i + vec3<f32>(1f, 0f, 1f));\nlet _e5 = hash31((&_param5));\n_x01_ = mix(_e4, _e5, _u[0u]);\n_param6 = (_i + vec3<f32>(0f, 1f, 1f));\nlet _e6 = hash31((&_param6));\n_param7 = (_i + vec3<f32>(1f, 1f, 1f));\nlet _e7 = hash31((&_param7));\n_x11_ = mix(_e6, _e7, _u[0u]);\nreturn mix(mix(_x00_, _x10_, _u[1u]), mix(_x01_, _x11_, _u[1u]), _u[2u]);\n}","fn dustField(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\n_param = (*_p);\nlet _e = volumeNoise((&_param));\n_param1 = (((*_p) * 2.17f) + vec3(19.3f));","let _e1 = volumeNoise((&_param1));\nreturn ((_e * 0.65f) + (_e1 * 0.35f));\n}","fn densityAt(_local: ptr<function, vec3<f32>>, _near: ptr<function, f32>) -> f32 {","var _drawn: f32;\nvar _along: f32;\nvar _openness: f32;\nvar _across: f32;","_drawn = max((unnamed.uLength - (*_near)), 0.0001f);\n_along = clamp((((*_local)[2u] - (*_near)) / _drawn), 0f, 1f);\n_openness = (length((*_local).xy) / max((*_local)[2u], 0.001f));\n_across = clamp((_openness / max(unnamed.uSpread, 0.0001f)), 0f, 1f);","return (pow((1f - _along), 1.3f) * pow((1f - _across), 2f));\n}","fn main_1() {\nvar _origin: vec3<f32>;\nvar _toFragment: vec3<f32>;\nvar _span: f32;\nvar _dir: vec3<f32>;\nvar _local: vec3<f32>;\nvar _near: f32;\nvar _enter: f32;\nvar _leave: f32;\nvar _toNear: f32;\nvar _toFar: f32;\nvar _reach: f32;\nvar _ca: f32;\nvar _cb: f32;\nvar _cc: f32;\nvar _disc: f32;\nvar _root: f32;\nvar _uv: vec2<f32>;\nvar _stored: f32;\nvar _hit: vec4<f32>;","var _samples: i32;\nvar _step_: f32;\nvar _cell: i32;\nvar _shadowOffset: f32;\nvar _indexable: array<f32, 16>;\nvar _param: vec3<f32>;\nvar _wet: bool;\nvar _along: vec3<f32>;\nvar _perStep: f32;\nvar _rises: f32;\nvar _centre: f32;\nvar _total: f32;\nvar _i: i32;\nvar _travelled: f32;\nvar _local1: vec3<f32>;\nvar _density: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;","var _world: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _away: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _reference: f32;\nvar _lit: f32;\nvar _left: vec3<f32>;\nvar _away1: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: vec3<f32>;\nvar _phi: bool;\nvar _phi1: bool;\n_origin = unnamed.uCameraLocal;\n_toFragment = (vLocal_1 - _origin);\n_span = length(_toFragment);\nif (_span > 0.00001f) {","_local = (_toFragment / vec3(_span));\n} else {\n_local = vec3<f32>(0f, 0f, 1f);\n}\n_dir = _local;\n_near = min(unnamed.uNear, unnamed.uLength);\n_enter = 0f;","_leave = (unnamed.uLength * 2f);\nif (abs(_dir[2u]) > 0.00001f) {\n_toNear = ((_near - _origin[2u]) / _dir[2u]);\n_toFar = ((unnamed.uLength - _origin[2u]) / _dir[2u]);\n_enter = min(_toNear, _toFar);\n_leave = max(_toNear, _toFar);\n} else {\nlet _e = (_origin[2u] < _near);\n_phi = _e;\nif !(_e) {\n_phi = (_origin[2u] > unnamed.uLength);\n}\nif _phi {\ndiscard;\n}\n}\n_reach = ((unnamed.uSpread * unnamed.uLength) * 1.05f);\n_ca = dot(_dir.xy, _dir.xy);","_cb = (2f * dot(_origin.xy, _dir.xy));\n_cc = (dot(_origin.xy, _origin.xy) - (_reach * _reach));\nif (_ca > 0.00000001f) {\n_disc = ((_cb * _cb) - ((4f * _ca) * _cc));\nif (_disc <= 0f) {\ndiscard;\n}\n_root = sqrt(_disc);\n_enter = max(_enter, ((-(_cb) - _root) / (2f * _ca)));\n_leave = min(_leave, ((-(_cb) + _root) / (2f * _ca)));\n} else {\nif (_cc > 0f) {\ndiscard;\n}\n}\n_enter = max(_enter, 0f);","_leave = min(_leave, (_enter + (unnamed.uLength * 2f)));\nif (unnamed.uSceneDepthEnabled != 0i) {\n_uv = (gl_FragCoord_1.xy * unnamed.uInvViewport);\n_stored = textureSampleLevel(uSceneDepth_t, uSceneDepth_s, _uv, 0f).x;\nlet _e1 = ((_uv * 2f) - vec2(1f));","_hit = (unnamed.uDepthToLocal * vec4<f32>(_e1.x, _e1.y, _stored, 1f));\nif (_hit[3u] > 0.000001f) {\n_leave = min(_leave, dot(((_hit.xyz / vec3(_hit[3u])) - _origin), _dir));\n}\n}\nif (_leave <= _enter) {\ndiscard;\n}\n_samples = clamp(unnamed.uSamples, 2i, 64i);\n_step_ = ((_leave - _enter) / f32(_samples));\nlet _e2 = gl_FragCoord_1[1u];\nlet _e3 = gl_FragCoord_1[0u];\n_cell = ((i32((_e2 - (floor((_e2 / 4f)) * 4f))) * 4i) + i32((_e3 - (floor((_e3 / 4f)) * 4f))));\nlet _e4 = _cell;\n_indexable = array<f32, 16>(0f, 8f, 2f, 10f, 12f, 4f, 14f, 6f, 3f, 11f, 1f, 9f, 15f, 7f, 13f, 5f);\nlet _e5 = _indexable[_e4];\nlet _e6 = gl_FragCoord_1.xy;\n_param = vec3<f32>(_e6.x, _e6.y, 3.7f);\nlet _e7 = hash31((&_param));\n_shadowOffset = ((((_e5 + _e7) / 16f) - 0.5f) * _step_);","let _e8 = (unnamed.uUnderwater[0u] > 0f);\n_phi1 = _e8;\nif !(_e8) {\n_phi1 = (unnamed.uUnderwaterRise[3u] > 0f);\n}\n_wet = _phi1;\nlet _e9 = unnamed.uModelWorld;\n_along = (mat3x3<f32>(_e9[0].xyz, _e9[1].xyz, _e9[2].xyz) * _dir);\n_perStep = length(_along);\n_rises = (_along[1u] / max(_perStep, 0.00001f));\n_centre = 0f;\n_total = 0f;\n_i = 0i;\nloop {\nif (_i < 64i) {\nif (_i >= _samples) {\nbreak;\n}\n_travelled = (_enter + ((f32(_i) + 0.5f) * _step_));\n_local1 = (_origin + (_dir * _travelled));\n_param1 = _local1;\n_param2 = _near;\nlet _e10 = densityAt((&_param1), (&_param2));\n_density = _e10;\nif (_density <= 0f) {\ncontinue;\n}\nlet _e11 = _local1;\n_world = (unnamed.uModelWorld * vec4<f32>(_e11.x, _e11.y, _e11.z, 1f)).xyz;\nif (unnamed.uDust > 0f) {\n_param3 = ((_world + unnamed.uDustOffset) / vec3(max(unnamed.uDustScale, 0.001f)));\nlet _e12 = dustField((&_param3));\n_density = (_density * mix(1f, _e12, unnamed.uDust));\n}\nif _wet {\n_away = (_travelled * _perStep);\n_param4 = _away;\n_param5 = _world[1u];\nlet _e13 = waterFog((&_param4), (&_param5));\n_param6 = _rises;\nlet _e14 = inWater((&_param6));\n_density = (_density * (1f - (_e13 * _e14)));\n_centre = (_centre + (_density * _away));\n}\n_total = (_total + _density);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_reference = max((unnamed.uSpread * unnamed.uLength), 0.0001f);\n_lit = (1f - exp((((-(_total) * _step_) / _reference) * 3f)));","_left = vec3<f32>(1f, 1f, 1f);\nif _wet {\n_away1 = (_centre / max(_total, 0.000001f));\nlet _e15 = unnamed.uFogMedium[2u];\nlet _e16 = _rises;\nlet _e17 = _away1;\n_param7 = _away1;","_param8 = (_e15 + (_e16 * _e17));\nlet _e18 = waterTakes((&_param7), (&_param8));","_left = _e18;\n}\n_param9 = ((vColor_1 * _left) * ((vEnergy_1 * _lit) * unnamed.uStrength));\nlet _e19 = applyOutputTransform((&_param9));\nfragColor = vec4<f32>(_e19.x, _e19.y, _e19.z, 1f);","return;\n}","@fragment \nfn main(@location(4) vLocal: vec3<f32>, @builtin(position) gl_FragCoord: vec4<f32>, @location(0) vColor: vec3<f32>, @location(1) vEnergy: f32, @location(2) vNormal: vec3<f32>, @location(3) vWorldPos: vec3<f32>) -> @location(0) vec4<f32> {\nvLocal_1 = vLocal;\ngl_FragCoord_1 = gl_FragCoord;\nvColor_1 = vColor;\nvEnergy_1 = vEnergy;\nvNormal_1 = vNormal;\nvWorldPos_1 = vWorldPos;\nmain_1();\nreturn fragColor;\n}","struct Uniforms {\n    uStrength: f32,\n    uLength: f32,\n    uSpread: f32,\n    uDust: f32,\n    uDustScale: f32,\n    uDustOffset: vec3<f32>,\n    uSunShadow: f32,\n    uLightViewProj: mat4x4<f32>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uSunLayers: i32,\n    uOutputTransform: i32,\n    uOutputExposure: f32,\n    uNear: f32,\n    uCameraLocal: vec3<f32>,\n    uModelWorld: mat4x4<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uSamples: i32,\n    uSceneDepthEnabled: i32,\n    uInvViewport: vec2<f32>,\n    uDepthToLocal: mat4x4<f32>,\n}","@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(32) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(33) \nvar uSunShadows_s: sampler;\nvar<private> vLocal_1: vec3<f32>;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(34) \nvar uSceneDepth_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uSceneDepth_s: sampler;\nvar<private> fragColor: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> vEnergy_1: f32;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> vWorldPos_1: vec3<f32>;","fn occlusion(_stored: ptr<function, f32>, _compare: ptr<function, f32>) -> f32 {\nreturn smoothstep(-0.0025f, 0.0025f, ((*_compare) - (*_stored)));","}","fn sunReach(_worldPos: ptr<function, vec3<f32>>) -> f32 {\nvar _lightPos: vec4<f32>;\nvar _p: vec3<f32>;\nvar _fromCentre: vec2<f32>;\nvar _edgeFade: f32;\nvar _compare: f32;","var _blocked: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _movingPos: vec4<f32>;\nvar _pm: vec3<f32>;\nvar _param4: f32;\nvar _param5: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nvar _phi4: bool;\nvar _phi5: bool;\nvar _phi6: bool;\nvar _phi7: bool;\nvar _phi8: bool;\nvar _phi9: bool;\nlet _e = (*_worldPos);\n_lightPos = (unnamed.uLightViewProj * vec4<f32>(_e.x, _e.y, _e.z, 1f));\nif (_lightPos[3u] <= 0f) {\nreturn 1f;\n}\n_p = (((_lightPos.xyz / vec3(_lightPos[3u])) * 0.5f) + vec3(0.5f));\nlet _e1 = (_p[2u] > 1f);\n_phi = _e1;\nif !(_e1) {\n_phi = (_p[0u] < 0f);\n}\nlet _e2 = _phi;\n_phi1 = _e2;\nif !(_e2) {\n_phi1 = (_p[0u] > 1f);\n}\nlet _e3 = _phi1;","_phi2 = _e3;","if !(_e3) {\n_phi2 = (_p[1u] < 0f);\n}\nlet _e4 = _phi2;\n_phi3 = _e4;\nif !(_e4) {\n_phi3 = (_p[1u] > 1f);\n}\nif _phi3 {\nreturn 1f;\n}\n_fromCentre = (abs((_p.xy - vec2(0.5f))) * 2f);\n_edgeFade = (1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u])));\n_edgeFade = (_edgeFade * (1f - smoothstep(0.9f, 1f, _p[2u])));\nif (_edgeFade <= 0f) {\nreturn 1f;\n}\n_compare = (_p[2u] - 0.0015f);\nlet _e5 = _p.xy;\nlet _e6 = vec3<f32>(_e5.x, _e5.y, 0f);\n_param = textureSampleLevel(uSunShadows_t, uSunShadows_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z), 0f).x;\n_param1 = _compare;","let _e7 = occlusion((&_param), (&_param1));\n_blocked = _e7;\nif ((unnamed.uSunLayers & 1i) != 0i) {\nlet _e8 = _blocked;\nlet _e9 = _p.xy;\nlet _e10 = vec3<f32>(_e9.x, _e9.y, 2f);\n_param2 = textureSampleLevel(uSunShadows_t, uSunShadows_s, vec2<f32>(_e10.x, _e10.y), i32(_e10.z), 0f).x;\n_param3 = _compare;\nlet _e11 = occlusion((&_param2), (&_param3));\n_blocked = max(_e8, _e11);\n}\nlet _e12 = (*_worldPos);\n_movingPos = (unnamed.uMovingLightViewProj * vec4<f32>(_e12.x, _e12.y, _e12.z, 1f));\n_pm = (((_movingPos.xyz / vec3(_movingPos[3u])) * 0.5f) + vec3(0.5f));\nlet _e13 = ((unnamed.uSunLayers & 2i) != 0i);\n_phi4 = _e13;\nif _e13 {\n_phi4 = (_movingPos[3u] > 0f);\n}\nlet _e14 = _phi4;\n_phi5 = _e14;\nif _e14 {\n_phi5 = (_pm[2u] <= 1f);\n}\nlet _e15 = _phi5;\n_phi6 = _e15;\nif _e15 {\n_phi6 = (_pm[0u] >= 0f);\n}\nlet _e16 = _phi6;\n_phi7 = _e16;\nif _e16 {\n_phi7 = (_pm[0u] <= 1f);\n}\nlet _e17 = _phi7;\n_phi8 = _e17;\nif _e17 {\n_phi8 = (_pm[1u] >= 0f);\n}\nlet _e18 = _phi8;\n_phi9 = _e18;\nif _e18 {\n_phi9 = (_pm[1u] <= 1f);\n}\nif _phi9 {\nlet _e19 = _blocked;\nlet _e20 = _pm.xy;\nlet _e21 = vec3<f32>(_e20.x, _e20.y, 1f);\nlet _e22 = _pm[2u];\n_param4 = textureSampleLevel(uSunShadows_t, uSunShadows_s, vec2<f32>(_e21.x, _e21.y), i32(_e21.z), 0f).x;\n_param5 = (_e22 - 0.0015f);\nlet _e23 = occlusion((&_param4), (&_param5));","_blocked = max(_e19, _e23);\n}\nreturn mix(1f, (1f - _blocked), (unnamed.uSunShadow * _edgeFade));\n}","var _world: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _dithered: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _away: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _reference: f32;\nvar _lit: f32;\nvar _left: vec3<f32>;\nvar _away1: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: vec3<f32>;\nvar _phi: bool;\nvar _phi1: bool;\n_origin = unnamed.uCameraLocal;\n_toFragment = (vLocal_1 - _origin);\n_span = length(_toFragment);\nif (_span > 0.00001f) {","let _e8 = (unnamed.uUnderwater[0u] > 0f);\n_phi1 = _e8;\nif !(_e8) {\n_phi1 = (unnamed.uUnderwaterRise[3u] > 0f);\n}\n_wet = _phi1;\nlet _e9 = unnamed.uModelWorld;\n_along = (mat3x3<f32>(_e9[0].xyz, _e9[1].xyz, _e9[2].xyz) * _dir);\n_perStep = length(_along);\n_rises = (_along[1u] / max(_perStep, 0.00001f));\n_centre = 0f;\n_total = 0f;\n_i = 0i;\nloop {\nif (_i < 64i) {\nif (_i >= _samples) {\nbreak;\n}\n_travelled = (_enter + ((f32(_i) + 0.5f) * _step_));\n_local1 = (_origin + (_dir * _travelled));\n_param1 = _local1;\n_param2 = _near;\nlet _e10 = densityAt((&_param1), (&_param2));\n_density = _e10;\nif (_density <= 0f) {\ncontinue;\n}\nlet _e11 = _local1;\n_world = (unnamed.uModelWorld * vec4<f32>(_e11.x, _e11.y, _e11.z, 1f)).xyz;\nif (unnamed.uDust > 0f) {\n_param3 = ((_world + unnamed.uDustOffset) / vec3(max(unnamed.uDustScale, 0.001f)));\nlet _e12 = dustField((&_param3));\n_density = (_density * mix(1f, _e12, unnamed.uDust));\n}\nif (unnamed.uSunShadow > 0f) {\nlet _e13 = (_origin + (_dir * (_travelled + _shadowOffset)));\n_dithered = (unnamed.uModelWorld * vec4<f32>(_e13.x, _e13.y, _e13.z, 1f)).xyz;\n_param4 = _dithered;\nlet _e14 = sunReach((&_param4));\n_density = (_density * _e14);\n}\nif _wet {\n_away = (_travelled * _perStep);\n_param5 = _away;\n_param6 = _world[1u];\nlet _e15 = waterFog((&_param5), (&_param6));\n_param7 = _rises;\nlet _e16 = inWater((&_param7));\n_density = (_density * (1f - (_e15 * _e16)));\n_centre = (_centre + (_density * _away));\n}\n_total = (_total + _density);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_reference = max((unnamed.uSpread * unnamed.uLength), 0.0001f);\n_lit = (1f - exp((((-(_total) * _step_) / _reference) * 3f)));","_left = vec3<f32>(1f, 1f, 1f);\nif _wet {\n_away1 = (_centre / max(_total, 0.000001f));\nlet _e17 = unnamed.uFogMedium[2u];\nlet _e18 = _rises;\nlet _e19 = _away1;\n_param8 = _away1;\n_param9 = (_e17 + (_e18 * _e19));\nlet _e20 = waterTakes((&_param8), (&_param9));\n_left = _e20;\n}\n_param10 = ((vColor_1 * _left) * ((vEnergy_1 * _lit) * unnamed.uStrength));\nlet _e21 = applyOutputTransform((&_param10));\nfragColor = vec4<f32>(_e21.x, _e21.y, _e21.z, 1f);\nreturn;\n}"],"needs":[""],"items":[{"name":"","body":[-1,0,0],"calls":[]},{"name":"","body":[-1,0,1],"calls":[]},{"name":"linearToSrgb","body":[-1,0,2],"calls":[]},{"name":"neutralCurve","body":[-1,0,3],"calls":[]},{"name":"agxCurve","body":[-1,0,4],"calls":[]},{"name":"highlightShoulder","body":[-1,0,5,6],"calls":[]},{"name":"rrtAndOdtFit","body":[-1,0,7],"calls":[]},{"name":"acesFilmic","body":[-1,0,8],"calls":[0,"rrtAndOdtFit"]},{"name":"heldLight","body":[-1,0,9],"calls":[]},{"name":"applyOutputTransform","body":[-1,0,10,11,12],"calls":[0,"heldLight",0,"acesFilmic",0,"highlightShoulder",0,"agxCurve",0,"neutralCurve",0,"linearToSrgb"]},{"name":"inWater","body":[-1,0,13],"calls":[]},{"name":"upTo","body":[-1,0,14,15],"calls":[]},{"name":"wetWay","body":[-1,0,16,17,18],"calls":[]},{"name":"waterTakes","body":[-1,0,19,20,21],"calls":[0,"wetWay",0,"upTo",0,"inWater"]},{"name":"waterFog","body":[-1,0,22,23],"calls":[0,"wetWay"]},{"name":"hash31","body":[-1,0,24],"calls":[]},{"name":"volumeNoise","body":[-1,0,25,26],"calls":[0,"hash31"]},{"name":"dustField","body":[-1,0,27,28],"calls":[0,"volumeNoise"]},{"name":"densityAt","body":[-1,0,29,30,31,32],"calls":[]},{"name":"main_1","body":[-1,0,33,34,35,36,37,38,39,40,41,42,43,44,45],"calls":[0,"hash31",0,"densityAt",0,"dustField",0,"waterFog",0,"inWater",0,"waterTakes",0,"applyOutputTransform"]},{"name":"main","body":[-1,0,46],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,47],"calls":[]},{"name":"","body":[-1,0,48],"calls":[]},{"name":"occlusion","body":[-1,0,49,50],"calls":[]},{"name":"sunReach","body":[-1,0,51,52,53,54,55,56,57],"calls":[0,"occlusion"]},{"name":"main_1","body":[-1,0,33,34,58,36,37,38,39,40,59,60],"calls":[0,"hash31",0,"densityAt",0,"dustField",0,"sunReach",0,"waterFog",0,"inWater",0,"waterTakes",0,"applyOutputTransform"]}]};

/** One entry per permutation, keyed by the flags that are on. See `variantKey`. */
export const LIGHT_VOLUME_FRAG: ReturnType<typeof storedShader> = storedShader(STORE, {
  "none": [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],
  "directionalShadows": [21,22,2,3,4,5,6,7,8,9,10,11,12,13,14,23,24,15,16,17,18,25,20],
});
/** Each permutation whole, with every switch's code in it. */
export const LIGHT_VOLUME_FRAG_WGSL: Readonly<Record<string, string>> = LIGHT_VOLUME_FRAG.whole;

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const LIGHTVOLUME_BINDINGS = {
  "LIGHT_VOLUME_VERT": {
    "uniforms": 0,
    "uniformSize": 128,
    "fields": {
      "uViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uModel": {
        "offset": 64,
        "size": 64,
        "type": "mat4"
      }
    },
    "textures": {}
  },
  "lightVolumeFrag": {
    "none": {
      "uniforms": 1,
      "uniformSize": 368,
      "fields": {
        "uStrength": {
          "offset": 0,
          "size": 4,
          "type": "float"
        },
        "uLength": {
          "offset": 4,
          "size": 4,
          "type": "float"
        },
        "uSpread": {
          "offset": 8,
          "size": 4,
          "type": "float"
        },
        "uDust": {
          "offset": 12,
          "size": 4,
          "type": "float"
        },
        "uDustScale": {
          "offset": 16,
          "size": 4,
          "type": "float"
        },
        "uDustOffset": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uOutputTransform": {
          "offset": 44,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 48,
          "size": 4,
          "type": "float"
        },
        "uNear": {
          "offset": 52,
          "size": 4,
          "type": "float"
        },
        "uCameraLocal": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uModelWorld": {
          "offset": 80,
          "size": 64,
          "type": "mat4"
        },
        "uFogColor": {
          "offset": 144,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 192,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uSamples": {
          "offset": 288,
          "size": 4,
          "type": "int"
        },
        "uSceneDepthEnabled": {
          "offset": 292,
          "size": 4,
          "type": "int"
        },
        "uInvViewport": {
          "offset": 296,
          "size": 8,
          "type": "vec2"
        },
        "uDepthToLocal": {
          "offset": 304,
          "size": 64,
          "type": "mat4"
        }
      },
      "textures": {
        "uSceneDepth": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        }
      }
    },
    "directionalShadows": {
      "uniforms": 1,
      "uniformSize": 496,
      "fields": {
        "uStrength": {
          "offset": 0,
          "size": 4,
          "type": "float"
        },
        "uLength": {
          "offset": 4,
          "size": 4,
          "type": "float"
        },
        "uSpread": {
          "offset": 8,
          "size": 4,
          "type": "float"
        },
        "uDust": {
          "offset": 12,
          "size": 4,
          "type": "float"
        },
        "uDustScale": {
          "offset": 16,
          "size": 4,
          "type": "float"
        },
        "uDustOffset": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uSunShadow": {
          "offset": 44,
          "size": 4,
          "type": "float"
        },
        "uLightViewProj": {
          "offset": 48,
          "size": 64,
          "type": "mat4"
        },
        "uMovingLightViewProj": {
          "offset": 112,
          "size": 64,
          "type": "mat4"
        },
        "uSunLayers": {
          "offset": 176,
          "size": 4,
          "type": "int"
        },
        "uOutputTransform": {
          "offset": 180,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 184,
          "size": 4,
          "type": "float"
        },
        "uNear": {
          "offset": 188,
          "size": 4,
          "type": "float"
        },
        "uCameraLocal": {
          "offset": 192,
          "size": 12,
          "type": "vec3"
        },
        "uModelWorld": {
          "offset": 208,
          "size": 64,
          "type": "mat4"
        },
        "uFogColor": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 288,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 304,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 336,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 352,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 368,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 384,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 400,
          "size": 16,
          "type": "vec4"
        },
        "uSamples": {
          "offset": 416,
          "size": 4,
          "type": "int"
        },
        "uSceneDepthEnabled": {
          "offset": 420,
          "size": 4,
          "type": "int"
        },
        "uInvViewport": {
          "offset": 424,
          "size": 8,
          "type": "vec2"
        },
        "uDepthToLocal": {
          "offset": 432,
          "size": 64,
          "type": "mat4"
        }
      },
      "textures": {
        "uSunShadows": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2DArray"
        },
        "uSceneDepth": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2D"
        }
      }
    }
  }
} as const;
