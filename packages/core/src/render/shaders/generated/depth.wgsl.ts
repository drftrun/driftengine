/*
 * Generated from ../depth.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const DEPTH_CUTOUT_FRAG_WGSL = "struct Uniforms {\nuPeelShadowLayer: i32,\n}\nvar<private> vUv_1: vec3<f32>;\n@group(0) @binding(34) \nvar uCutoutMap_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uCutoutMap_s: sampler;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vLightPosition_1: vec4<f32>;\n@group(0) @binding(32) \nvar uPreviousShadowMap_t: texture_2d_array<f32>;\n@group(0) @binding(33) \nvar uPreviousShadowMap_s: sampler;\nvar<private> gl_FragCoord_1: vec4<f32>;\nvar<private> vAlphaCutout_1: vec2<f32>;\nfn cutoutKeeps(_share: ptr<function, f32>, _pixel: ptr<function, vec2<f32>>, _frame: ptr<function, f32>) -> bool {\nvar _p: vec2<f32>;\nvar _noise: f32;\n_p = ((*_pixel) + vec2((5.588238f * (*_frame))));\n_noise = fract((52.982918f * fract(dot(_p, vec2<f32>(0.06711056f, 0.00583715f)))));\nreturn ((*_share) > _noise);\n}\nfn cutoutShare(_alpha: ptr<function, f32>, _cutoff: ptr<function, f32>) -> f32 {\nvar _band: f32;\n_band = max((2f * min((*_cutoff), (1f - (*_cutoff)))), 0.0001f);\nreturn clamp(((((*_alpha) - (*_cutoff)) / _band) + 0.5f), 0f, 1f);\n}\nfn cutoutAlpha(_alpha: ptr<function, f32>, _texels: ptr<function, vec2<f32>>) -> f32 {\nvar _dx: vec2<f32>;\nvar _dy: vec2<f32>;\nvar _level: f32;\n_dx = dpdx((*_texels));\n_dy = dpdy((*_texels));\n_level = max(0f, (0.5f * log2(max(dot(_dx, _dx), dot(_dy, _dy)))));\nreturn ((*_alpha) * (1f + (_level * 0.25f)));\n}\nfn main_1() {\nvar _at: vec3<f32>;\nvar _alpha: f32;\nvar _param: f32;\nvar _param1: vec2<f32>;\nvar _p: vec3<f32>;\nvar _uv: vec2<f32>;\nvar _previousDepth: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: vec2<f32>;\nvar _param6: f32;\nlet _e = vUv_1.xy;\n_at = vec3<f32>(_e.x, _e.y, floor((vUv_1[2u] + 0.5f)));\nlet _e1 = _at;\nlet _e2 = vUv_1;\nlet _e3 = textureDimensions(uCutoutMap_t, 0i);\n_param = textureSample(uCutoutMap_t, uCutoutMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z)).w;\n_param1 = (_e2.xy * vec2<f32>(vec2<i32>(_e3).xy));\nlet _e4 = cutoutAlpha((&_param), (&_param1));\n_alpha = _e4;\nif (unnamed.uPeelShadowLayer != 0i) {\n_p = (vLightPosition_1.xyz / vec3(vLightPosition_1[3u]));\n_uv = ((_p.xy * 0.5f) + vec2(0.5f));\nlet _e5 = _uv;\nlet _e6 = vec3<f32>(_e5.x, _e5.y, 0f);\n_previousDepth = textureSampleLevel(uPreviousShadowMap_t, uPreviousShadowMap_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z), 0f).x;\nif (gl_FragCoord_1[2u] <= (_previousDepth + 0.00001f)) {\ndiscard;\n}\n}\nif (vAlphaCutout_1[1u] > 0.5f) {\n_param2 = _alpha;\n_param3 = vAlphaCutout_1[0u];\nlet _e7 = cutoutShare((&_param2), (&_param3));\n_param4 = _e7;\n_param5 = gl_FragCoord_1.xy;\n_param6 = 0f;\nlet _e8 = cutoutKeeps((&_param4), (&_param5), (&_param6));\nif !(_e8) {\ndiscard;\n}\n} else {\nif (_alpha < vAlphaCutout_1[0u]) {\ndiscard;\n}\n}\nreturn;\n}\n@fragment \nfn main(@location(1) vUv: vec3<f32>, @location(0) vLightPosition: vec4<f32>, @builtin(position) gl_FragCoord: vec4<f32>, @location(2) @interpolate(flat) vAlphaCutout: vec2<f32>) {\nvUv_1 = vUv;\nvLightPosition_1 = vLightPosition;\ngl_FragCoord_1 = gl_FragCoord;\nvAlphaCutout_1 = vAlphaCutout;\nmain_1();\n}\n";

export const DEPTH_CUTOUT_VERT_WGSL = "struct Uniforms {\nuLightViewProj: mat4x4<f32>,\nuModel: mat4x4<f32>,\nuWindDirection: vec2<f32>,\nuWindSpeed: f32,\nuWindGust: f32,\nuWindTime: f32,\nuWindSpatialPhase: vec2<f32>,\nuWindPlaces: array<vec4<f32>, 17>,\nuUvScale: vec2<f32>,\nuUvOffset: vec2<f32>,\nuAlphaCutout: vec2<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n@location(1) member_1: vec3<f32>,\n@location(2) @interpolate(flat) member_2: vec2<f32>,\n}\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vLightPosition: vec4<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vAlphaCutout: vec2<f32>;\nfn windShare(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _head: vec4<f32>;\nvar _share: f32;\nvar _q: vec2<f32>;\nvar _count: i32;\nvar _i: i32;\nvar _a: vec4<f32>;\nvar _b: vec4<f32>;\nvar _d: vec2<f32>;\nvar _from_: vec2<f32>;\nvar _along: f32;\nvar _across: f32;\nvar _wide: f32;\nvar _deep: f32;\nvar _high: f32;\nvar _behind: f32;\n_head = unnamed.uWindPlaces[0i];\n_share = 1f;\nif (_head[2u] > 0f) {\n_q = ((*_at).xz - _head.xy);\n_share = (_share + (_head[2u] * ((0.6f * sin((((_q[0u] * 0.11f) + (_q[1u] * 0.047f)) + (1.3f * sin(((_q[1u] * 0.083f) - (_q[0u] * 0.031f))))))) + (0.4f * sin((((_q[1u] * 0.19f) - (_q[0u] * 0.067f)) + 2.1f))))));\n}\n_count = i32((_head[3u] + 0.5f));\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= _count) {\nbreak;\n}\n_a = (unnamed.uWindPlaces[(1i + (_i * 2i))]);\n_b = (unnamed.uWindPlaces[(2i + (_i * 2i))]);\n_d = unnamed.uWindDirection;\n_from_ = ((*_at).xz - _a.xy);\n_along = dot(_from_, _d);\n_across = abs(((_from_[0u] * _d[1u]) - (_from_[1u] * _d[0u])));\n_wide = ((_a[2u] * abs(_d[1u])) + (_a[3u] * abs(_d[0u])));\n_deep = ((_a[2u] * abs(_d[0u])) + (_a[3u] * abs(_d[1u])));\n_high = max((_b[0u] - _b[1u]), 0.01f);\n_behind = max((_along - _deep), 0f);\n_share = (_share * (1f - ((((_b[2u] * smoothstep((-(_deep) - 0.5f), (-(_deep) + 0.5f), _along)) * (1f - smoothstep((_high * 2f), (_high * 12f), _behind))) * (1f - smoothstep((_wide * 0.85f), ((_wide + 0.3f) + (0.12f * _behind)), _across))) * (1f - smoothstep((_b[0u] - (_high * 0.15f)), ((_b[0u] + (_high * 0.2f)) + (0.05f * _behind)), (*_at)[1u])))));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn max(_share, 0f);\n}\nfn channelBend(_worldPos: ptr<function, vec3<f32>>, _sway: ptr<function, f32>) -> vec3<f32> {\nvar _phase: f32;\nvar _bend: f32;\nvar _param: vec3<f32>;\nif ((*_sway) <= 0f) {\nreturn (*_worldPos);\n}\n_phase = (dot((*_worldPos).xz, unnamed.uWindSpatialPhase) + unnamed.uWindTime);\nlet _e = unnamed.uWindSpeed;\nlet _e1 = unnamed.uWindGust;\n_param = (*_worldPos);\nlet _e2 = windShare((&_param));\n_bend = ((((_e + _e1) * _e2) * sin(_phase)) * (*_sway));\nreturn vec3<f32>(((*_worldPos)[0u] + (unnamed.uWindDirection[0u] * _bend)), (*_worldPos)[1u], ((*_worldPos)[2u] + (unnamed.uWindDirection[1u] * _bend)));\n}\nfn main_1() {\nvar _local: vec4<f32>;\nvar _model: mat4x4<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nlet _e = aPosition_1;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_model = unnamed.uModel;\n_world = (_model * _local);\n_param = _world.xyz;\n_param1 = aChannel_1[0u];\nlet _e1 = channelBend((&_param), (&_param1));\n_bent = _e1;\nlet _e2 = _bent;\nvLightPosition = (unnamed.uLightViewProj * vec4<f32>(_e2.x, _e2.y, _e2.z, _world[3u]));\nunnamed_1.gl_Position = vLightPosition;\nlet _e3 = ((aUv_1.xy * unnamed.uUvScale) + unnamed.uUvOffset);\nvUv = vec3<f32>(_e3.x, _e3.y, aUv_1[2u]);\nvAlphaCutout = unnamed.uAlphaCutout;\nreturn;\n}\n@vertex \nfn main(@location(0) aPosition: vec3<f32>, @location(13) aChannel: vec4<f32>, @location(5) aUv: vec3<f32>) -> VertexOutput {\naPosition_1 = aPosition;\naChannel_1 = aChannel;\naUv_1 = aUv;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vLightPosition, unnamed_1.gl_Position, vUv, vAlphaCutout);\n}\n";

export const DEPTH_FRAG_WGSL = "struct Uniforms {\nuPeelShadowLayer: i32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vLightPosition_1: vec4<f32>;\n@group(0) @binding(32) \nvar uPreviousShadowMap_t: texture_2d_array<f32>;\n@group(0) @binding(33) \nvar uPreviousShadowMap_s: sampler;\nvar<private> gl_FragCoord_1: vec4<f32>;\nfn main_1() {\nvar _p: vec3<f32>;\nvar _uv: vec2<f32>;\nvar _previousDepth: f32;\nif (unnamed.uPeelShadowLayer != 0i) {\n_p = (vLightPosition_1.xyz / vec3(vLightPosition_1[3u]));\n_uv = ((_p.xy * 0.5f) + vec2(0.5f));\nlet _e = _uv;\nlet _e1 = vec3<f32>(_e.x, _e.y, 0f);\n_previousDepth = textureSample(uPreviousShadowMap_t, uPreviousShadowMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z)).x;\nif (gl_FragCoord_1[2u] <= (_previousDepth + 0.00001f)) {\ndiscard;\n}\n}\nreturn;\n}\n@fragment \nfn main(@location(0) vLightPosition: vec4<f32>, @builtin(position) gl_FragCoord: vec4<f32>) {\nvLightPosition_1 = vLightPosition;\ngl_FragCoord_1 = gl_FragCoord;\nmain_1();\n}\n";

export const DEPTH_INSTANCED_ANIMATED_CUTOUT_VERT_WGSL = "struct Uniforms {\nuLightViewProj: mat4x4<f32>,\nuUvScale: vec2<f32>,\nuUvOffset: vec2<f32>,\nuAlphaCutout: vec2<f32>,\nuSceneTime: f32,\nuBoneClip: vec2<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n@location(1) member_1: vec3<f32>,\n@location(2) @interpolate(flat) member_2: vec2<f32>,\n}\n@group(0) @binding(16) \nvar uBonePlaces_t: texture_2d<f32>;\n@group(0) @binding(20) \nvar uInstanceClocks_t: texture_2d<f32>;\nvar<private> gl_InstanceIndex_1: i32;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> aGrain_1: f32;\n@group(0) @binding(18) \nvar uBoneTurns_t: texture_2d<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aInstanceRow0_1: vec4<f32>;\nvar<private> aInstanceRow1_1: vec4<f32>;\nvar<private> aInstanceRow2_1: vec4<f32>;\nvar<private> vLightPosition: vec4<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> aInstanceCell_1: vec4<f32>;\nvar<private> vAlphaCutout: vec2<f32>;\n@group(0) @binding(17) \nvar uBonePlaces_s: sampler;\n@group(0) @binding(19) \nvar uBoneTurns_s: sampler;\n@group(0) @binding(21) \nvar uInstanceClocks_s: sampler;\nfn boneTurn(_q: ptr<function, vec4<f32>>, _v: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn ((*_v) + (cross((*_q).xyz, (cross((*_q).xyz, (*_v)) + ((*_v) * (*_q)[3u]))) * 2f));\n}\nfn boneAnimate(_position: ptr<function, vec3<f32>>, _normal: ptr<function, vec3<f32>>, _tangent: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _size: vec2<i32>;\nvar _clocksWidth: i32;\nvar _clock: vec2<f32>;\nvar _moment: f32;\nvar _frames: f32;\nvar _wrapped: f32;\nvar _first: i32;\nvar _second: i32;\nvar _local: i32;\nvar _blend: f32;\nvar _bone: i32;\nvar _q0_: vec4<f32>;\nvar _q1_: vec4<f32>;\nvar _q: vec4<f32>;\nvar _place: vec3<f32>;\nvar _param: vec4<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec4<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec4<f32>;\nvar _param5: vec3<f32>;\n_size = vec2<i32>(textureDimensions(uBonePlaces_t, 0i));\n_clocksWidth = vec2<i32>(textureDimensions(uInstanceClocks_t, 0i)).x;\n_clock = textureLoad(uInstanceClocks_t, vec2<i32>((gl_InstanceIndex_1 % _clocksWidth), (gl_InstanceIndex_1 / _clocksWidth)), 0i).xy;\n_moment = (((unnamed.uSceneTime * _clock[1u]) + _clock[0u]) * unnamed.uBoneClip[0u]);\n_frames = f32(_size[1u]);\n_wrapped = (_moment - (_frames * floor((_moment / _frames))));\n_first = min(i32(floor(_wrapped)), (_size[1u] - 1i));\nif ((_first + 1i) == _size[1u]) {\n_local = 0i;\n} else {\n_local = (_first + 1i);\n}\n_second = _local;\n_blend = clamp((_wrapped - f32(_first)), 0f, 1f);\n_bone = clamp(i32(floor((((-1f - aGrain_1) * unnamed.uBoneClip[1u]) + 0.5f))), 0i, (_size[0u] - 1i));\n_q0_ = textureLoad(uBoneTurns_t, vec2<i32>(_bone, _first), 0i);\n_q1_ = textureLoad(uBoneTurns_t, vec2<i32>(_bone, _second), 0i);\nif (dot(_q0_, _q1_) < 0f) {\n_q1_ = -(_q1_);\n}\n_q = normalize(mix(_q0_, _q1_, vec4(_blend)));\n_place = mix(textureLoad(uBonePlaces_t, vec2<i32>(_bone, _first), 0i).xyz, textureLoad(uBonePlaces_t, vec2<i32>(_bone, _second), 0i).xyz, vec3(_blend));\n_param = _q;\n_param1 = (*_normal);\nlet _e = boneTurn((&_param), (&_param1));\n(*_normal) = _e;\n_param2 = _q;\n_param3 = (*_tangent);\nlet _e1 = boneTurn((&_param2), (&_param3));\n(*_tangent) = _e1;\n_param4 = _q;\n_param5 = (*_position);\nlet _e2 = boneTurn((&_param4), (&_param5));\nreturn (_e2 + _place);\n}\nfn main_1() {\nvar _local: vec4<f32>;\nvar _animatedNormal: vec3<f32>;\nvar _animatedTangent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _model: mat4x4<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nlet _e = aPosition_1;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_animatedNormal = vec3<f32>(0f, 1f, 0f);\n_animatedTangent = vec3<f32>(1f, 0f, 0f);\n_param = _local.xyz;\n_param1 = _animatedNormal;\n_param2 = _animatedTangent;\nlet _e1 = boneAnimate((&_param), (&_param1), (&_param2));\n_animatedNormal = _param1;\n_animatedTangent = _param2;\n_local = vec4<f32>(_e1.x, _e1.y, _e1.z, 1f);\n_model = mat4x4<f32>(vec4<f32>(aInstanceRow0_1[0u], aInstanceRow1_1[0u], aInstanceRow2_1[0u], 0f), vec4<f32>(aInstanceRow0_1[1u], aInstanceRow1_1[1u], aInstanceRow2_1[1u], 0f), vec4<f32>(aInstanceRow0_1[2u], aInstanceRow1_1[2u], aInstanceRow2_1[2u], 0f), vec4<f32>(aInstanceRow0_1[3u], aInstanceRow1_1[3u], aInstanceRow2_1[3u], 1f));\n_world = (_model * _local);\n_bent = _world.xyz;\nlet _e2 = _bent;\nvLightPosition = (unnamed.uLightViewProj * vec4<f32>(_e2.x, _e2.y, _e2.z, _world[3u]));\nunnamed_1.gl_Position = vLightPosition;\nlet _e3 = ((((aUv_1.xy * aInstanceCell_1.xy) + aInstanceCell_1.zw) * unnamed.uUvScale) + unnamed.uUvOffset);\nvUv = vec3<f32>(_e3.x, _e3.y, aUv_1[2u]);\nvAlphaCutout = unnamed.uAlphaCutout;\nreturn;\n}\n@vertex \nfn main(@builtin(instance_index) gl_InstanceIndex: u32, @location(8) aGrain: f32, @location(0) aPosition: vec3<f32>, @location(11) aInstanceRow0_: vec4<f32>, @location(12) aInstanceRow1_: vec4<f32>, @location(13) aInstanceRow2_: vec4<f32>, @location(5) aUv: vec3<f32>, @location(14) aInstanceCell: vec4<f32>) -> VertexOutput {\ngl_InstanceIndex_1 = i32(gl_InstanceIndex);\naGrain_1 = aGrain;\naPosition_1 = aPosition;\naInstanceRow0_1 = aInstanceRow0_;\naInstanceRow1_1 = aInstanceRow1_;\naInstanceRow2_1 = aInstanceRow2_;\naUv_1 = aUv;\naInstanceCell_1 = aInstanceCell;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vLightPosition, unnamed_1.gl_Position, vUv, vAlphaCutout);\n}\n";

export const DEPTH_INSTANCED_ANIMATED_VERT_WGSL = "struct Uniforms {\nuLightViewProj: mat4x4<f32>,\nuSceneTime: f32,\nuBoneClip: vec2<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\n@group(0) @binding(16) \nvar uBonePlaces_t: texture_2d<f32>;\n@group(0) @binding(20) \nvar uInstanceClocks_t: texture_2d<f32>;\nvar<private> gl_InstanceIndex_1: i32;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> aGrain_1: f32;\n@group(0) @binding(18) \nvar uBoneTurns_t: texture_2d<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aInstanceRow0_1: vec4<f32>;\nvar<private> aInstanceRow1_1: vec4<f32>;\nvar<private> aInstanceRow2_1: vec4<f32>;\nvar<private> vLightPosition: vec4<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nvar<private> aInstanceCell_1: vec4<f32>;\n@group(0) @binding(17) \nvar uBonePlaces_s: sampler;\n@group(0) @binding(19) \nvar uBoneTurns_s: sampler;\n@group(0) @binding(21) \nvar uInstanceClocks_s: sampler;\nfn boneTurn(_q: ptr<function, vec4<f32>>, _v: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn ((*_v) + (cross((*_q).xyz, (cross((*_q).xyz, (*_v)) + ((*_v) * (*_q)[3u]))) * 2f));\n}\nfn boneAnimate(_position: ptr<function, vec3<f32>>, _normal: ptr<function, vec3<f32>>, _tangent: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _size: vec2<i32>;\nvar _clocksWidth: i32;\nvar _clock: vec2<f32>;\nvar _moment: f32;\nvar _frames: f32;\nvar _wrapped: f32;\nvar _first: i32;\nvar _second: i32;\nvar _local: i32;\nvar _blend: f32;\nvar _bone: i32;\nvar _q0_: vec4<f32>;\nvar _q1_: vec4<f32>;\nvar _q: vec4<f32>;\nvar _place: vec3<f32>;\nvar _param: vec4<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec4<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec4<f32>;\nvar _param5: vec3<f32>;\n_size = vec2<i32>(textureDimensions(uBonePlaces_t, 0i));\n_clocksWidth = vec2<i32>(textureDimensions(uInstanceClocks_t, 0i)).x;\n_clock = textureLoad(uInstanceClocks_t, vec2<i32>((gl_InstanceIndex_1 % _clocksWidth), (gl_InstanceIndex_1 / _clocksWidth)), 0i).xy;\n_moment = (((unnamed.uSceneTime * _clock[1u]) + _clock[0u]) * unnamed.uBoneClip[0u]);\n_frames = f32(_size[1u]);\n_wrapped = (_moment - (_frames * floor((_moment / _frames))));\n_first = min(i32(floor(_wrapped)), (_size[1u] - 1i));\nif ((_first + 1i) == _size[1u]) {\n_local = 0i;\n} else {\n_local = (_first + 1i);\n}\n_second = _local;\n_blend = clamp((_wrapped - f32(_first)), 0f, 1f);\n_bone = clamp(i32(floor((((-1f - aGrain_1) * unnamed.uBoneClip[1u]) + 0.5f))), 0i, (_size[0u] - 1i));\n_q0_ = textureLoad(uBoneTurns_t, vec2<i32>(_bone, _first), 0i);\n_q1_ = textureLoad(uBoneTurns_t, vec2<i32>(_bone, _second), 0i);\nif (dot(_q0_, _q1_) < 0f) {\n_q1_ = -(_q1_);\n}\n_q = normalize(mix(_q0_, _q1_, vec4(_blend)));\n_place = mix(textureLoad(uBonePlaces_t, vec2<i32>(_bone, _first), 0i).xyz, textureLoad(uBonePlaces_t, vec2<i32>(_bone, _second), 0i).xyz, vec3(_blend));\n_param = _q;\n_param1 = (*_normal);\nlet _e = boneTurn((&_param), (&_param1));\n(*_normal) = _e;\n_param2 = _q;\n_param3 = (*_tangent);\nlet _e1 = boneTurn((&_param2), (&_param3));\n(*_tangent) = _e1;\n_param4 = _q;\n_param5 = (*_position);\nlet _e2 = boneTurn((&_param4), (&_param5));\nreturn (_e2 + _place);\n}\nfn main_1() {\nvar _local: vec4<f32>;\nvar _animatedNormal: vec3<f32>;\nvar _animatedTangent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _model: mat4x4<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nlet _e = aPosition_1;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_animatedNormal = vec3<f32>(0f, 1f, 0f);\n_animatedTangent = vec3<f32>(1f, 0f, 0f);\n_param = _local.xyz;\n_param1 = _animatedNormal;\n_param2 = _animatedTangent;\nlet _e1 = boneAnimate((&_param), (&_param1), (&_param2));\n_animatedNormal = _param1;\n_animatedTangent = _param2;\n_local = vec4<f32>(_e1.x, _e1.y, _e1.z, 1f);\n_model = mat4x4<f32>(vec4<f32>(aInstanceRow0_1[0u], aInstanceRow1_1[0u], aInstanceRow2_1[0u], 0f), vec4<f32>(aInstanceRow0_1[1u], aInstanceRow1_1[1u], aInstanceRow2_1[1u], 0f), vec4<f32>(aInstanceRow0_1[2u], aInstanceRow1_1[2u], aInstanceRow2_1[2u], 0f), vec4<f32>(aInstanceRow0_1[3u], aInstanceRow1_1[3u], aInstanceRow2_1[3u], 1f));\n_world = (_model * _local);\n_bent = _world.xyz;\nlet _e2 = _bent;\nvLightPosition = (unnamed.uLightViewProj * vec4<f32>(_e2.x, _e2.y, _e2.z, _world[3u]));\nunnamed_1.gl_Position = vLightPosition;\nreturn;\n}\n@vertex \nfn main(@builtin(instance_index) gl_InstanceIndex: u32, @location(8) aGrain: f32, @location(0) aPosition: vec3<f32>, @location(11) aInstanceRow0_: vec4<f32>, @location(12) aInstanceRow1_: vec4<f32>, @location(13) aInstanceRow2_: vec4<f32>, @location(14) aInstanceCell: vec4<f32>) -> VertexOutput {\ngl_InstanceIndex_1 = i32(gl_InstanceIndex);\naGrain_1 = aGrain;\naPosition_1 = aPosition;\naInstanceRow0_1 = aInstanceRow0_;\naInstanceRow1_1 = aInstanceRow1_;\naInstanceRow2_1 = aInstanceRow2_;\naInstanceCell_1 = aInstanceCell;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vLightPosition, unnamed_1.gl_Position);\n}\n";

export const DEPTH_INSTANCED_CUTOUT_VERT_WGSL = "struct Uniforms {\nuLightViewProj: mat4x4<f32>,\nuUvScale: vec2<f32>,\nuUvOffset: vec2<f32>,\nuAlphaCutout: vec2<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n@location(1) member_1: vec3<f32>,\n@location(2) @interpolate(flat) member_2: vec2<f32>,\n}\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aInstanceRow0_1: vec4<f32>;\nvar<private> aInstanceRow1_1: vec4<f32>;\nvar<private> aInstanceRow2_1: vec4<f32>;\nvar<private> vLightPosition: vec4<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> aInstanceCell_1: vec4<f32>;\nvar<private> vAlphaCutout: vec2<f32>;\nfn main_1() {\nvar _local: vec4<f32>;\nvar _model: mat4x4<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nlet _e = aPosition_1;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_model = mat4x4<f32>(vec4<f32>(aInstanceRow0_1[0u], aInstanceRow1_1[0u], aInstanceRow2_1[0u], 0f), vec4<f32>(aInstanceRow0_1[1u], aInstanceRow1_1[1u], aInstanceRow2_1[1u], 0f), vec4<f32>(aInstanceRow0_1[2u], aInstanceRow1_1[2u], aInstanceRow2_1[2u], 0f), vec4<f32>(aInstanceRow0_1[3u], aInstanceRow1_1[3u], aInstanceRow2_1[3u], 1f));\n_world = (_model * _local);\n_bent = _world.xyz;\nlet _e1 = _bent;\nvLightPosition = (unnamed.uLightViewProj * vec4<f32>(_e1.x, _e1.y, _e1.z, _world[3u]));\nunnamed_1.gl_Position = vLightPosition;\nlet _e2 = ((((aUv_1.xy * aInstanceCell_1.xy) + aInstanceCell_1.zw) * unnamed.uUvScale) + unnamed.uUvOffset);\nvUv = vec3<f32>(_e2.x, _e2.y, aUv_1[2u]);\nvAlphaCutout = unnamed.uAlphaCutout;\nreturn;\n}\n@vertex \nfn main(@location(0) aPosition: vec3<f32>, @location(11) aInstanceRow0_: vec4<f32>, @location(12) aInstanceRow1_: vec4<f32>, @location(13) aInstanceRow2_: vec4<f32>, @location(5) aUv: vec3<f32>, @location(14) aInstanceCell: vec4<f32>) -> VertexOutput {\naPosition_1 = aPosition;\naInstanceRow0_1 = aInstanceRow0_;\naInstanceRow1_1 = aInstanceRow1_;\naInstanceRow2_1 = aInstanceRow2_;\naUv_1 = aUv;\naInstanceCell_1 = aInstanceCell;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vLightPosition, unnamed_1.gl_Position, vUv, vAlphaCutout);\n}\n";

export const DEPTH_INSTANCED_VERT_WGSL = "struct Uniforms {\nuLightViewProj: mat4x4<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aInstanceRow0_1: vec4<f32>;\nvar<private> aInstanceRow1_1: vec4<f32>;\nvar<private> aInstanceRow2_1: vec4<f32>;\nvar<private> vLightPosition: vec4<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nvar<private> aInstanceCell_1: vec4<f32>;\nfn main_1() {\nvar _local: vec4<f32>;\nvar _model: mat4x4<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nlet _e = aPosition_1;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_model = mat4x4<f32>(vec4<f32>(aInstanceRow0_1[0u], aInstanceRow1_1[0u], aInstanceRow2_1[0u], 0f), vec4<f32>(aInstanceRow0_1[1u], aInstanceRow1_1[1u], aInstanceRow2_1[1u], 0f), vec4<f32>(aInstanceRow0_1[2u], aInstanceRow1_1[2u], aInstanceRow2_1[2u], 0f), vec4<f32>(aInstanceRow0_1[3u], aInstanceRow1_1[3u], aInstanceRow2_1[3u], 1f));\n_world = (_model * _local);\n_bent = _world.xyz;\nlet _e1 = _bent;\nvLightPosition = (unnamed.uLightViewProj * vec4<f32>(_e1.x, _e1.y, _e1.z, _world[3u]));\nunnamed_1.gl_Position = vLightPosition;\nreturn;\n}\n@vertex \nfn main(@location(0) aPosition: vec3<f32>, @location(11) aInstanceRow0_: vec4<f32>, @location(12) aInstanceRow1_: vec4<f32>, @location(13) aInstanceRow2_: vec4<f32>, @location(14) aInstanceCell: vec4<f32>) -> VertexOutput {\naPosition_1 = aPosition;\naInstanceRow0_1 = aInstanceRow0_;\naInstanceRow1_1 = aInstanceRow1_;\naInstanceRow2_1 = aInstanceRow2_;\naInstanceCell_1 = aInstanceCell;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vLightPosition, unnamed_1.gl_Position);\n}\n";

export const DEPTH_SKINNED_VERT_WGSL = "struct Uniforms {\nuLightViewProj: mat4x4<f32>,\nuModel: mat4x4<f32>,\nuWindDirection: vec2<f32>,\nuWindSpeed: f32,\nuWindGust: f32,\nuWindTime: f32,\nuWindSpatialPhase: vec2<f32>,\nuWindPlaces: array<vec4<f32>, 17>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\n@id(0) override SKIN_EIGHT: bool = false;\n@id(1) override CLOTH_BOUND: bool = false;\nvar<private> clothFolds: f32;\n@group(0) @binding(16) \nvar uJointPalette_t: texture_2d<f32>;\nvar<private> aJoints_1: vec4<f32>;\nvar<private> aWeights_1: vec4<f32>;\nvar<private> aJoints2_1: vec4<f32>;\nvar<private> aWeights2_1: vec4<f32>;\n@group(0) @binding(20) \nvar uClothParticles_t: texture_2d<f32>;\n@group(0) @binding(22) \nvar uClothRest_t: texture_2d<f32>;\n@group(0) @binding(18) \nvar uClothBinding_t: texture_2d<f32>;\nvar<private> gl_VertexIndex_1: i32;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vLightPosition: vec4<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uJointPalette_s: sampler;\n@group(0) @binding(19) \nvar uClothBinding_s: sampler;\n@group(0) @binding(21) \nvar uClothParticles_s: sampler;\n@group(0) @binding(23) \nvar uClothRest_s: sampler;\nfn clothTexel(_i: ptr<function, i32>, _width: ptr<function, i32>) -> vec2<i32> {\nreturn vec2<i32>(((*_i) % (*_width)), ((*_i) / (*_width)));\n}\nfn clothParticle(_i: ptr<function, i32>) -> vec3<f32> {\nvar _param: i32;\nvar _param1: i32;\nlet _e = textureDimensions(uClothParticles_t, 0i);\n_param = (*_i);\n_param1 = vec2<i32>(_e).x;\nlet _e1 = clothTexel((&_param), (&_param1));\nreturn textureLoad(uClothParticles_t, _e1, 0i).xyz;\n}\nfn clothLean(_i: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _p: ptr<function, vec3<f32>>, _share: ptr<function, f32>, _turn: ptr<function, mat3x3<f32>>, _drawn: ptr<function, vec3<f32>>) -> f32 {\nvar _width: i32;\nvar _four: vec4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _was: vec4<f32>;\nvar _param2: i32;\nvar _param3: i32;\nvar _faced: vec3<f32>;\nvar _param4: i32;\nvar _param5: i32;\nvar _edge: vec3<f32>;\nvar _param6: i32;\nvar _param7: i32;\nvar _n: vec3<f32>;\nvar _param8: i32;\nvar _param9: i32;\nvar _size: f32;\nvar _say: f32;\nvar _t: vec3<f32>;\n_width = vec2<i32>(textureDimensions(uClothRest_t, 0i)).x;\n_param = ((*_i) * 3i);\n_param1 = _width;\nlet _e = clothTexel((&_param), (&_param1));\n_four = textureLoad(uClothRest_t, _e, 0i);\n_param2 = (((*_i) * 3i) + 1i);\n_param3 = _width;\nlet _e1 = clothTexel((&_param2), (&_param3));\n_was = textureLoad(uClothRest_t, _e1, 0i);\n_param4 = (((*_i) * 3i) + 2i);\n_param5 = _width;\nlet _e2 = clothTexel((&_param4), (&_param5));\n_faced = textureLoad(uClothRest_t, _e2, 0i).xyz;\n_param6 = i32(_four[2u]);\nlet _e3 = clothParticle((&_param6));\n_param7 = i32(_four[0u]);\nlet _e4 = clothParticle((&_param7));\n_edge = (_e3 - _e4);\nlet _e5 = _edge;\n_param8 = i32(_four[3u]);\nlet _e6 = clothParticle((&_param8));\n_param9 = i32(_four[1u]);\nlet _e7 = clothParticle((&_param9));\n_n = cross(_e5, (_e6 - _e7));\n_size = length(_n);\n_say = ((*_share) * min(1f, (_size * _was[3u])));\n_n = (_n / vec3(max(_size, 0.000000000001f)));\n_t = (_edge / vec3(max(length(_edge), 0.000000000001f)));\nlet _e8 = _t;\nlet _e9 = cross(_n, _t);\nlet _e10 = _n;\nlet _e11 = _was.xyz;\nlet _e12 = cross(_faced, _was.xyz);\nlet _e13 = _faced;\nlet _e14 = ((mat3x3<f32>(vec3<f32>(_e8.x, _e8.y, _e8.z), vec3<f32>(_e9.x, _e9.y, _e9.z), vec3<f32>(_e10.x, _e10.y, _e10.z)) * transpose(mat3x3<f32>(vec3<f32>(_e11.x, _e11.y, _e11.z), vec3<f32>(_e12.x, _e12.y, _e12.z), vec3<f32>(_e13.x, _e13.y, _e13.z)))) * _say);\nlet _e15 = (*_turn);\n(*_turn) = mat3x3<f32>((_e15[0] + _e14[0]), (_e15[1] + _e14[1]), (_e15[2] + _e14[2]));\n(*_drawn) = ((*_drawn) + (_n * (dot(((*_at) - (*_p)), _n) * _say)));\nreturn _say;\n}\nfn clothSqueezed(_i: ptr<function, i32>) -> f32 {\nvar _param: i32;\nvar _param1: i32;\nlet _e = textureDimensions(uClothParticles_t, 0i);\n_param = (*_i);\n_param1 = vec2<i32>(_e).x;\nlet _e1 = clothTexel((&_param), (&_param1));\nreturn textureLoad(uClothParticles_t, _e1, 0i).w;\n}\nfn clothPlace(_position: ptr<function, vec3<f32>>, _turn: ptr<function, mat3x3<f32>>) -> f32 {\nvar _bindingWidth: i32;\nvar _indices: vec4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _at: vec2<f32>;\nvar _param2: i32;\nvar _param3: i32;\nvar _off: vec3<f32>;\nvar _param4: i32;\nvar _param5: i32;\nvar _a: i32;\nvar _b: i32;\nvar _c: i32;\nvar _pa: vec3<f32>;\nvar _param6: i32;\nvar _pb: vec3<f32>;\nvar _param7: i32;\nvar _pc: vec3<f32>;\nvar _param8: i32;\nvar _by: vec3<f32>;\nvar _p: vec3<f32>;\nvar _share: vec3<f32>;\nvar _param9: i32;\nvar _param10: i32;\nvar _param11: i32;\nvar _leaned: mat3x3<f32>;\nvar _drawn: vec3<f32>;\nvar _say: f32;\nvar _param12: i32;\nvar _param13: vec3<f32>;\nvar _param14: vec3<f32>;\nvar _param15: f32;\nvar _param16: mat3x3<f32>;\nvar _param17: vec3<f32>;\nvar _param18: i32;\nvar _param19: vec3<f32>;\nvar _param20: vec3<f32>;\nvar _param21: f32;\nvar _param22: mat3x3<f32>;\nvar _param23: vec3<f32>;\nvar _param24: i32;\nvar _param25: vec3<f32>;\nvar _param26: vec3<f32>;\nvar _param27: f32;\nvar _param28: mat3x3<f32>;\nvar _param29: vec3<f32>;\nvar _whole: f32;\n_bindingWidth = vec2<i32>(textureDimensions(uClothBinding_t, 0i)).x;\n_param = (gl_VertexIndex_1 * 3i);\n_param1 = _bindingWidth;\nlet _e = clothTexel((&_param), (&_param1));\n_indices = textureLoad(uClothBinding_t, _e, 0i);\n_param2 = ((gl_VertexIndex_1 * 3i) + 1i);\n_param3 = _bindingWidth;\nlet _e1 = clothTexel((&_param2), (&_param3));\n_at = textureLoad(uClothBinding_t, _e1, 0i).xy;\n_param4 = ((gl_VertexIndex_1 * 3i) + 2i);\n_param5 = _bindingWidth;\nlet _e2 = clothTexel((&_param4), (&_param5));\n_off = textureLoad(uClothBinding_t, _e2, 0i).xyz;\n_a = i32(_indices[0u]);\n_b = i32(_indices[1u]);\n_c = i32(_indices[2u]);\n_param6 = _a;\nlet _e3 = clothParticle((&_param6));\n_pa = _e3;\nif ((_a == _b) && (_b == _c)) {\n(*_position) = _pa;\n(*_turn) = mat3x3<f32>(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3<f32>(0f, 0f, 1f));\nreturn _indices[3u];\n}\n_param7 = _b;\nlet _e4 = clothParticle((&_param7));\n_pb = _e4;\n_param8 = _c;\nlet _e5 = clothParticle((&_param8));\n_pc = _e5;\n_by = vec3<f32>(((1f - _at[0u]) - _at[1u]), _at[0u], _at[1u]);\n_p = (((_pa * _by[0u]) + (_pb * _by[1u])) + (_pc * _by[2u]));\n_share = max(_by, vec3<f32>(0f, 0f, 0f));\n_share = (_share / vec3(((_share[0u] + _share[1u]) + _share[2u])));\nlet _e6 = _share;\n_param9 = _a;\nlet _e7 = clothSqueezed((&_param9));\n_param10 = _b;\nlet _e8 = clothSqueezed((&_param10));\n_param11 = _c;\nlet _e9 = clothSqueezed((&_param11));\nclothFolds = dot(_e6, vec3<f32>(_e7, _e8, _e9));\n_leaned = mat3x3<f32>(vec3<f32>(0f, 0f, 0f), vec3<f32>(0f, 0f, 0f), vec3<f32>(0f, 0f, 0f));\n_drawn = vec3<f32>(0f, 0f, 0f);\n_param12 = _a;\n_param13 = _pa;\n_param14 = _p;\n_param15 = _share[0u];\n_param16 = _leaned;\n_param17 = _drawn;\nlet _e10 = clothLean((&_param12), (&_param13), (&_param14), (&_param15), (&_param16), (&_param17));\n_leaned = _param16;\n_drawn = _param17;\n_say = _e10;\n_param18 = _b;\n_param19 = _pb;\n_param20 = _p;\n_param21 = _share[1u];\n_param22 = _leaned;\n_param23 = _drawn;\nlet _e11 = clothLean((&_param18), (&_param19), (&_param20), (&_param21), (&_param22), (&_param23));\n_leaned = _param22;\n_drawn = _param23;\n_say = (_say + _e11);\n_param24 = _c;\n_param25 = _pc;\n_param26 = _p;\n_param27 = _share[2u];\n_param28 = _leaned;\n_param29 = _drawn;\nlet _e12 = clothLean((&_param24), (&_param25), (&_param26), (&_param27), (&_param28), (&_param29));\n_leaned = _param28;\n_drawn = _param29;\n_say = (_say + _e12);\n_whole = (1f / max(_say, 0.000001f));\n(*_turn) = (_leaned * _whole);\n(*_position) = ((_p + (_drawn * (_whole * 0.5f))) + ((*_turn) * _off));\nreturn _indices[3u];\n}\nfn windShare(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _head: vec4<f32>;\nvar _share: f32;\nvar _q: vec2<f32>;\nvar _count: i32;\nvar _i: i32;\nvar _a: vec4<f32>;\nvar _b: vec4<f32>;\nvar _d: vec2<f32>;\nvar _from_: vec2<f32>;\nvar _along: f32;\nvar _across: f32;\nvar _wide: f32;\nvar _deep: f32;\nvar _high: f32;\nvar _behind: f32;\n_head = unnamed.uWindPlaces[0i];\n_share = 1f;\nif (_head[2u] > 0f) {\n_q = ((*_at).xz - _head.xy);\n_share = (_share + (_head[2u] * ((0.6f * sin((((_q[0u] * 0.11f) + (_q[1u] * 0.047f)) + (1.3f * sin(((_q[1u] * 0.083f) - (_q[0u] * 0.031f))))))) + (0.4f * sin((((_q[1u] * 0.19f) - (_q[0u] * 0.067f)) + 2.1f))))));\n}\n_count = i32((_head[3u] + 0.5f));\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= _count) {\nbreak;\n}\n_a = (unnamed.uWindPlaces[(1i + (_i * 2i))]);\n_b = (unnamed.uWindPlaces[(2i + (_i * 2i))]);\n_d = unnamed.uWindDirection;\n_from_ = ((*_at).xz - _a.xy);\n_along = dot(_from_, _d);\n_across = abs(((_from_[0u] * _d[1u]) - (_from_[1u] * _d[0u])));\n_wide = ((_a[2u] * abs(_d[1u])) + (_a[3u] * abs(_d[0u])));\n_deep = ((_a[2u] * abs(_d[0u])) + (_a[3u] * abs(_d[1u])));\n_high = max((_b[0u] - _b[1u]), 0.01f);\n_behind = max((_along - _deep), 0f);\n_share = (_share * (1f - ((((_b[2u] * smoothstep((-(_deep) - 0.5f), (-(_deep) + 0.5f), _along)) * (1f - smoothstep((_high * 2f), (_high * 12f), _behind))) * (1f - smoothstep((_wide * 0.85f), ((_wide + 0.3f) + (0.12f * _behind)), _across))) * (1f - smoothstep((_b[0u] - (_high * 0.15f)), ((_b[0u] + (_high * 0.2f)) + (0.05f * _behind)), (*_at)[1u])))));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn max(_share, 0f);\n}\nfn channelBend(_worldPos: ptr<function, vec3<f32>>, _sway: ptr<function, f32>) -> vec3<f32> {\nvar _phase: f32;\nvar _bend: f32;\nvar _param: vec3<f32>;\nif ((*_sway) <= 0f) {\nreturn (*_worldPos);\n}\n_phase = (dot((*_worldPos).xz, unnamed.uWindSpatialPhase) + unnamed.uWindTime);\nlet _e = unnamed.uWindSpeed;\nlet _e1 = unnamed.uWindGust;\n_param = (*_worldPos);\nlet _e2 = windShare((&_param));\n_bend = ((((_e + _e1) * _e2) * sin(_phase)) * (*_sway));\nreturn vec3<f32>(((*_worldPos)[0u] + (unnamed.uWindDirection[0u] * _bend)), (*_worldPos)[1u], ((*_worldPos)[2u] + (unnamed.uWindDirection[1u] * _bend)));\n}\nfn jointMatrix(_index: ptr<function, i32>) -> mat4x4<f32> {\nvar _x: i32;\n_x = ((*_index) * 4i);\nlet _e = textureLoad(uJointPalette_t, vec2<i32>(_x, 0i), 0i);\nlet _e1 = textureLoad(uJointPalette_t, vec2<i32>((_x + 1i), 0i), 0i);\nlet _e2 = textureLoad(uJointPalette_t, vec2<i32>((_x + 2i), 0i), 0i);\nlet _e3 = textureLoad(uJointPalette_t, vec2<i32>((_x + 3i), 0i), 0i);\nreturn mat4x4<f32>(vec4<f32>(_e.x, _e.y, _e.z, _e.w), vec4<f32>(_e1.x, _e1.y, _e1.z, _e1.w), vec4<f32>(_e2.x, _e2.y, _e2.z, _e2.w), vec4<f32>(_e3.x, _e3.y, _e3.z, _e3.w));\n}\nfn quatMul(_a: ptr<function, vec4<f32>>, _b: ptr<function, vec4<f32>>) -> vec4<f32> {\nlet _e = ((((*_b).xyz * (*_a)[3u]) + ((*_a).xyz * (*_b)[3u])) + cross((*_a).xyz, (*_b).xyz));\nreturn vec4<f32>(_e.x, _e.y, _e.z, (((*_a)[3u] * (*_b)[3u]) - dot((*_a).xyz, (*_b).xyz)));\n}\nfn jointRotation(_m: ptr<function, mat4x4<f32>>) -> vec4<f32> {\nvar _x: vec3<f32>;\nvar _y: vec3<f32>;\nvar _z: vec3<f32>;\nvar _trace: f32;\nvar _s: f32;\nvar _s1: f32;\nvar _s2: f32;\nvar _s3: f32;\nvar _phi: bool;\n_x = normalize((*_m)[0].xyz);\n_y = normalize((*_m)[1].xyz);\n_z = normalize((*_m)[2].xyz);\n_trace = ((_x[0u] + _y[1u]) + _z[2u]);\nif (_trace > 0f) {\n_s = (sqrt((_trace + 1f)) * 2f);\nreturn vec4<f32>(((_y[2u] - _z[1u]) / _s), ((_z[0u] - _x[2u]) / _s), ((_x[1u] - _y[0u]) / _s), (0.25f * _s));\n}\nlet _e = (_x[0u] > _y[1u]);\n_phi = _e;\nif _e {\n_phi = (_x[0u] > _z[2u]);\n}\nif _phi {\n_s1 = (sqrt((((1f + _x[0u]) - _y[1u]) - _z[2u])) * 2f);\nreturn vec4<f32>((0.25f * _s1), ((_y[0u] + _x[1u]) / _s1), ((_z[0u] + _x[2u]) / _s1), ((_y[2u] - _z[1u]) / _s1));\n}\nif (_y[1u] > _z[2u]) {\n_s2 = (sqrt((((1f + _y[1u]) - _x[0u]) - _z[2u])) * 2f);\nreturn vec4<f32>(((_y[0u] + _x[1u]) / _s2), (0.25f * _s2), ((_z[1u] + _y[2u]) / _s2), ((_z[0u] - _x[2u]) / _s2));\n}\n_s3 = (sqrt((((1f + _z[2u]) - _x[0u]) - _y[1u])) * 2f);\nreturn vec4<f32>(((_z[0u] + _x[2u]) / _s3), ((_z[1u] + _y[2u]) / _s3), (0.25f * _s3), ((_x[1u] - _y[0u]) / _s3));\n}\nfn blendDual(_index: ptr<function, i32>, _weight: ptr<function, f32>, _pivot: ptr<function, vec4<f32>>, _real: ptr<function, vec4<f32>>, _dual: ptr<function, vec4<f32>>, _scale: ptr<function, f32>) {\nvar _m: mat4x4<f32>;\nvar _param: i32;\nvar _q: vec4<f32>;\nvar _param1: mat4x4<f32>;\nvar _param2: vec4<f32>;\nvar _param3: vec4<f32>;\n_param = (*_index);\nlet _e = jointMatrix((&_param));\n_m = _e;\n_param1 = _m;\nlet _e1 = jointRotation((&_param1));\n_q = _e1;\nif (dot(_q, (*_pivot)) < 0f) {\n_q = -(_q);\n}\n(*_real) = ((*_real) + (_q * (*_weight)));\nlet _e2 = _m[3].xyz;\n_param2 = vec4<f32>(_e2.x, _e2.y, _e2.z, 0f);\n_param3 = _q;\nlet _e3 = quatMul((&_param2), (&_param3));\n(*_dual) = ((*_dual) + (_e3 * (0.5f * (*_weight))));\n(*_scale) = ((*_scale) + (length(_m[0].xyz) * (*_weight)));\nreturn;\n}\nfn skinDualMatrix() -> mat4x4<f32> {\nvar _pivot: vec4<f32>;\nvar _param: i32;\nvar _param1: mat4x4<f32>;\nvar _real: vec4<f32>;\nvar _dual: vec4<f32>;\nvar _scale: f32;\nvar _param2: i32;\nvar _param3: f32;\nvar _param4: vec4<f32>;\nvar _param5: vec4<f32>;\nvar _param6: vec4<f32>;\nvar _param7: f32;\nvar _param8: i32;\nvar _param9: f32;\nvar _param10: vec4<f32>;\nvar _param11: vec4<f32>;\nvar _param12: vec4<f32>;\nvar _param13: f32;\nvar _param14: i32;\nvar _param15: f32;\nvar _param16: vec4<f32>;\nvar _param17: vec4<f32>;\nvar _param18: vec4<f32>;\nvar _param19: f32;\nvar _param20: i32;\nvar _param21: f32;\nvar _param22: vec4<f32>;\nvar _param23: vec4<f32>;\nvar _param24: vec4<f32>;\nvar _param25: f32;\nvar _param26: i32;\nvar _param27: f32;\nvar _param28: vec4<f32>;\nvar _param29: vec4<f32>;\nvar _param30: vec4<f32>;\nvar _param31: f32;\nvar _param32: i32;\nvar _param33: f32;\nvar _param34: vec4<f32>;\nvar _param35: vec4<f32>;\nvar _param36: vec4<f32>;\nvar _param37: f32;\nvar _param38: i32;\nvar _param39: f32;\nvar _param40: vec4<f32>;\nvar _param41: vec4<f32>;\nvar _param42: vec4<f32>;\nvar _param43: f32;\nvar _param44: i32;\nvar _param45: f32;\nvar _param46: vec4<f32>;\nvar _param47: vec4<f32>;\nvar _param48: vec4<f32>;\nvar _param49: f32;\nvar _size: f32;\nvar _q: vec4<f32>;\nvar _d: vec4<f32>;\nvar _t: vec3<f32>;\nvar _param50: vec4<f32>;\nvar _param51: vec4<f32>;\nvar _xx: f32;\nvar _yy: f32;\nvar _zz: f32;\nvar _xy: f32;\nvar _xz: f32;\nvar _yz: f32;\nvar _wx: f32;\nvar _wy: f32;\nvar _wz: f32;\n_param = i32(aJoints_1[0u]);\nlet _e = jointMatrix((&_param));\n_param1 = _e;\nlet _e1 = jointRotation((&_param1));\n_pivot = _e1;\n_real = vec4<f32>(0f, 0f, 0f, 0f);\n_dual = vec4<f32>(0f, 0f, 0f, 0f);\n_scale = 0f;\n_param2 = i32(aJoints_1[0u]);\n_param3 = aWeights_1[0u];\n_param4 = _pivot;\n_param5 = _real;\n_param6 = _dual;\n_param7 = _scale;\nblendDual((&_param2), (&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\n_real = _param5;\n_dual = _param6;\n_scale = _param7;\n_param8 = i32(aJoints_1[1u]);\n_param9 = aWeights_1[1u];\n_param10 = _pivot;\n_param11 = _real;\n_param12 = _dual;\n_param13 = _scale;\nblendDual((&_param8), (&_param9), (&_param10), (&_param11), (&_param12), (&_param13));\n_real = _param11;\n_dual = _param12;\n_scale = _param13;\n_param14 = i32(aJoints_1[2u]);\n_param15 = aWeights_1[2u];\n_param16 = _pivot;\n_param17 = _real;\n_param18 = _dual;\n_param19 = _scale;\nblendDual((&_param14), (&_param15), (&_param16), (&_param17), (&_param18), (&_param19));\n_real = _param17;\n_dual = _param18;\n_scale = _param19;\n_param20 = i32(aJoints_1[3u]);\n_param21 = aWeights_1[3u];\n_param22 = _pivot;\n_param23 = _real;\n_param24 = _dual;\n_param25 = _scale;\nblendDual((&_param20), (&_param21), (&_param22), (&_param23), (&_param24), (&_param25));\n_real = _param23;\n_dual = _param24;\n_scale = _param25;\nif SKIN_EIGHT {\n_param26 = i32(aJoints2_1[0u]);\n_param27 = aWeights2_1[0u];\n_param28 = _pivot;\n_param29 = _real;\n_param30 = _dual;\n_param31 = _scale;\nblendDual((&_param26), (&_param27), (&_param28), (&_param29), (&_param30), (&_param31));\n_real = _param29;\n_dual = _param30;\n_scale = _param31;\n_param32 = i32(aJoints2_1[1u]);\n_param33 = aWeights2_1[1u];\n_param34 = _pivot;\n_param35 = _real;\n_param36 = _dual;\n_param37 = _scale;\nblendDual((&_param32), (&_param33), (&_param34), (&_param35), (&_param36), (&_param37));\n_real = _param35;\n_dual = _param36;\n_scale = _param37;\n_param38 = i32(aJoints2_1[2u]);\n_param39 = aWeights2_1[2u];\n_param40 = _pivot;\n_param41 = _real;\n_param42 = _dual;\n_param43 = _scale;\nblendDual((&_param38), (&_param39), (&_param40), (&_param41), (&_param42), (&_param43));\n_real = _param41;\n_dual = _param42;\n_scale = _param43;\n_param44 = i32(aJoints2_1[3u]);\n_param45 = aWeights2_1[3u];\n_param46 = _pivot;\n_param47 = _real;\n_param48 = _dual;\n_param49 = _scale;\nblendDual((&_param44), (&_param45), (&_param46), (&_param47), (&_param48), (&_param49));\n_real = _param47;\n_dual = _param48;\n_scale = _param49;\n}\n_size = max(length(_real), 0.00000001f);\n_q = (_real / vec4(_size));\n_d = (_dual / vec4(_size));\nlet _e2 = -(_q.xyz);\nlet _e3 = _q[3u];\n_param50 = _d;\n_param51 = vec4<f32>(_e2.x, _e2.y, _e2.z, _e3);\nlet _e4 = quatMul((&_param50), (&_param51));\n_t = (_e4.xyz * 2f);\n_xx = (_q[0u] * _q[0u]);\n_yy = (_q[1u] * _q[1u]);\n_zz = (_q[2u] * _q[2u]);\n_xy = (_q[0u] * _q[1u]);\n_xz = (_q[0u] * _q[2u]);\n_yz = (_q[1u] * _q[2u]);\n_wx = (_q[3u] * _q[0u]);\n_wy = (_q[3u] * _q[1u]);\n_wz = (_q[3u] * _q[2u]);\nlet _e5 = (vec4<f32>((1f - (2f * (_yy + _zz))), (2f * (_xy + _wz)), (2f * (_xz - _wy)), 0f) * _scale);\nlet _e6 = (vec4<f32>((2f * (_xy - _wz)), (1f - (2f * (_xx + _zz))), (2f * (_yz + _wx)), 0f) * _scale);\nlet _e7 = (vec4<f32>((2f * (_xz + _wy)), (2f * (_yz - _wx)), (1f - (2f * (_xx + _yy))), 0f) * _scale);\nlet _e8 = _t;\nlet _e9 = vec4<f32>(_e8.x, _e8.y, _e8.z, 1f);\nreturn mat4x4<f32>(vec4<f32>(_e5.x, _e5.y, _e5.z, _e5.w), vec4<f32>(_e6.x, _e6.y, _e6.z, _e6.w), vec4<f32>(_e7.x, _e7.y, _e7.z, _e7.w), vec4<f32>(_e9.x, _e9.y, _e9.z, _e9.w));\n}\nfn skinDual() -> bool {\nreturn (textureLoad(uJointPalette_t, vec2<i32>(0i, 1i), 0i).x > 0.5f);\n}\nfn skinMatrix() -> mat4x4<f32> {\nvar _m: mat4x4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;\nvar _param3: i32;\nvar _param4: i32;\nvar _param5: i32;\nvar _param6: i32;\nvar _param7: i32;\nlet _e = skinDual();\nif _e {\nlet _e1 = skinDualMatrix();\nreturn _e1;\n}\n_param = i32(aJoints_1[0u]);\nlet _e2 = jointMatrix((&_param));\nlet _e3 = (_e2 * aWeights_1[0u]);\n_param1 = i32(aJoints_1[1u]);\nlet _e4 = jointMatrix((&_param1));\nlet _e5 = (_e4 * aWeights_1[1u]);\nlet _e6 = mat4x4<f32>((_e3[0] + _e5[0]), (_e3[1] + _e5[1]), (_e3[2] + _e5[2]), (_e3[3] + _e5[3]));\n_param2 = i32(aJoints_1[2u]);\nlet _e7 = jointMatrix((&_param2));\nlet _e8 = (_e7 * aWeights_1[2u]);\nlet _e9 = mat4x4<f32>((_e6[0] + _e8[0]), (_e6[1] + _e8[1]), (_e6[2] + _e8[2]), (_e6[3] + _e8[3]));\n_param3 = i32(aJoints_1[3u]);\nlet _e10 = jointMatrix((&_param3));\nlet _e11 = (_e10 * aWeights_1[3u]);\n_m = mat4x4<f32>((_e9[0] + _e11[0]), (_e9[1] + _e11[1]), (_e9[2] + _e11[2]), (_e9[3] + _e11[3]));\nif SKIN_EIGHT {\n_param4 = i32(aJoints2_1[0u]);\nlet _e12 = jointMatrix((&_param4));\nlet _e13 = (_e12 * aWeights2_1[0u]);\n_param5 = i32(aJoints2_1[1u]);\nlet _e14 = jointMatrix((&_param5));\nlet _e15 = (_e14 * aWeights2_1[1u]);\nlet _e16 = mat4x4<f32>((_e13[0] + _e15[0]), (_e13[1] + _e15[1]), (_e13[2] + _e15[2]), (_e13[3] + _e15[3]));\n_param6 = i32(aJoints2_1[2u]);\nlet _e17 = jointMatrix((&_param6));\nlet _e18 = (_e17 * aWeights2_1[2u]);\nlet _e19 = mat4x4<f32>((_e16[0] + _e18[0]), (_e16[1] + _e18[1]), (_e16[2] + _e18[2]), (_e16[3] + _e18[3]));\n_param7 = i32(aJoints2_1[3u]);\nlet _e20 = jointMatrix((&_param7));\nlet _e21 = (_e20 * aWeights2_1[3u]);\nlet _e22 = mat4x4<f32>((_e19[0] + _e21[0]), (_e19[1] + _e21[1]), (_e19[2] + _e21[2]), (_e19[3] + _e21[3]));\nlet _e23 = _m;\n_m = mat4x4<f32>((_e23[0] + _e22[0]), (_e23[1] + _e22[1]), (_e23[2] + _e22[2]), (_e23[3] + _e22[3]));\n}\nreturn _m;\n}\nfn main_1() {\nvar _local: vec4<f32>;\nvar _model: mat4x4<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _follow: f32;\nvar _clothPosition: vec3<f32>;\nvar _turn: mat3x3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: mat3x3<f32>;\nclothFolds = 0f;\nlet _e = skinMatrix();\nlet _e1 = aPosition_1;\n_local = (_e * vec4<f32>(_e1.x, _e1.y, _e1.z, 1f));\n_model = unnamed.uModel;\n_world = (_model * _local);\n_param = _world.xyz;\n_param1 = aChannel_1[0u];\nlet _e2 = channelBend((&_param), (&_param1));\n_bent = _e2;\nif CLOTH_BOUND {\nlet _e3 = clothPlace((&_param2), (&_param3));\n_clothPosition = _param2;\n_turn = _param3;\n_follow = _e3;\n_bent = mix(_bent, _clothPosition, vec3(_follow));\n}\nlet _e4 = _bent;\nvLightPosition = (unnamed.uLightViewProj * vec4<f32>(_e4.x, _e4.y, _e4.z, _world[3u]));\nunnamed_1.gl_Position = vLightPosition;\nreturn;\n}\n@vertex \nfn main(@location(11) aJoints: vec4<f32>, @location(12) aWeights: vec4<f32>, @location(14) aJoints2_: vec4<f32>, @location(15) aWeights2_: vec4<f32>, @builtin(vertex_index) gl_VertexIndex: u32, @location(0) aPosition: vec3<f32>, @location(13) aChannel: vec4<f32>) -> VertexOutput {\naJoints_1 = aJoints;\naWeights_1 = aWeights;\naJoints2_1 = aJoints2_;\naWeights2_1 = aWeights2_;\ngl_VertexIndex_1 = i32(gl_VertexIndex);\naPosition_1 = aPosition;\naChannel_1 = aChannel;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vLightPosition, unnamed_1.gl_Position);\n}\n";

export const DEPTH_VERT_WGSL = "struct Uniforms {\nuLightViewProj: mat4x4<f32>,\nuModel: mat4x4<f32>,\nuWindDirection: vec2<f32>,\nuWindSpeed: f32,\nuWindGust: f32,\nuWindTime: f32,\nuWindSpatialPhase: vec2<f32>,\nuWindPlaces: array<vec4<f32>, 17>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vLightPosition: vec4<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nfn windShare(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _head: vec4<f32>;\nvar _share: f32;\nvar _q: vec2<f32>;\nvar _count: i32;\nvar _i: i32;\nvar _a: vec4<f32>;\nvar _b: vec4<f32>;\nvar _d: vec2<f32>;\nvar _from_: vec2<f32>;\nvar _along: f32;\nvar _across: f32;\nvar _wide: f32;\nvar _deep: f32;\nvar _high: f32;\nvar _behind: f32;\n_head = unnamed.uWindPlaces[0i];\n_share = 1f;\nif (_head[2u] > 0f) {\n_q = ((*_at).xz - _head.xy);\n_share = (_share + (_head[2u] * ((0.6f * sin((((_q[0u] * 0.11f) + (_q[1u] * 0.047f)) + (1.3f * sin(((_q[1u] * 0.083f) - (_q[0u] * 0.031f))))))) + (0.4f * sin((((_q[1u] * 0.19f) - (_q[0u] * 0.067f)) + 2.1f))))));\n}\n_count = i32((_head[3u] + 0.5f));\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= _count) {\nbreak;\n}\n_a = (unnamed.uWindPlaces[(1i + (_i * 2i))]);\n_b = (unnamed.uWindPlaces[(2i + (_i * 2i))]);\n_d = unnamed.uWindDirection;\n_from_ = ((*_at).xz - _a.xy);\n_along = dot(_from_, _d);\n_across = abs(((_from_[0u] * _d[1u]) - (_from_[1u] * _d[0u])));\n_wide = ((_a[2u] * abs(_d[1u])) + (_a[3u] * abs(_d[0u])));\n_deep = ((_a[2u] * abs(_d[0u])) + (_a[3u] * abs(_d[1u])));\n_high = max((_b[0u] - _b[1u]), 0.01f);\n_behind = max((_along - _deep), 0f);\n_share = (_share * (1f - ((((_b[2u] * smoothstep((-(_deep) - 0.5f), (-(_deep) + 0.5f), _along)) * (1f - smoothstep((_high * 2f), (_high * 12f), _behind))) * (1f - smoothstep((_wide * 0.85f), ((_wide + 0.3f) + (0.12f * _behind)), _across))) * (1f - smoothstep((_b[0u] - (_high * 0.15f)), ((_b[0u] + (_high * 0.2f)) + (0.05f * _behind)), (*_at)[1u])))));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn max(_share, 0f);\n}\nfn channelBend(_worldPos: ptr<function, vec3<f32>>, _sway: ptr<function, f32>) -> vec3<f32> {\nvar _phase: f32;\nvar _bend: f32;\nvar _param: vec3<f32>;\nif ((*_sway) <= 0f) {\nreturn (*_worldPos);\n}\n_phase = (dot((*_worldPos).xz, unnamed.uWindSpatialPhase) + unnamed.uWindTime);\nlet _e = unnamed.uWindSpeed;\nlet _e1 = unnamed.uWindGust;\n_param = (*_worldPos);\nlet _e2 = windShare((&_param));\n_bend = ((((_e + _e1) * _e2) * sin(_phase)) * (*_sway));\nreturn vec3<f32>(((*_worldPos)[0u] + (unnamed.uWindDirection[0u] * _bend)), (*_worldPos)[1u], ((*_worldPos)[2u] + (unnamed.uWindDirection[1u] * _bend)));\n}\nfn main_1() {\nvar _local: vec4<f32>;\nvar _model: mat4x4<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nlet _e = aPosition_1;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_model = unnamed.uModel;\n_world = (_model * _local);\n_param = _world.xyz;\n_param1 = aChannel_1[0u];\nlet _e1 = channelBend((&_param), (&_param1));\n_bent = _e1;\nlet _e2 = _bent;\nvLightPosition = (unnamed.uLightViewProj * vec4<f32>(_e2.x, _e2.y, _e2.z, _world[3u]));\nunnamed_1.gl_Position = vLightPosition;\nreturn;\n}\n@vertex \nfn main(@location(0) aPosition: vec3<f32>, @location(13) aChannel: vec4<f32>) -> VertexOutput {\naPosition_1 = aPosition;\naChannel_1 = aChannel;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vLightPosition, unnamed_1.gl_Position);\n}\n";

export const GLASS_TINT_CUTOUT_FRAG_WGSL = "struct Uniforms {\nuGlassPane: vec4<f32>,\nuGlassLight: vec4<f32>,\n}\nvar<private> vUv_1: vec3<f32>;\n@group(0) @binding(32) \nvar uCutoutMap_t: texture_2d_array<f32>;\n@group(0) @binding(33) \nvar uCutoutMap_s: sampler;\nvar<private> vGlassWorld_1: vec3<f32>;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> outTint: vec4<f32>;\nvar<private> vAlphaCutout_1: vec2<f32>;\nvar<private> gl_FragCoord_1: vec4<f32>;\nvar<private> vLightPosition_1: vec4<f32>;\nfn cutoutKeeps(_share: ptr<function, f32>, _pixel: ptr<function, vec2<f32>>, _frame: ptr<function, f32>) -> bool {\nvar _p: vec2<f32>;\nvar _noise: f32;\n_p = ((*_pixel) + vec2((5.588238f * (*_frame))));\n_noise = fract((52.982918f * fract(dot(_p, vec2<f32>(0.06711056f, 0.00583715f)))));\nreturn ((*_share) > _noise);\n}\nfn cutoutShare(_alpha: ptr<function, f32>, _cutoff: ptr<function, f32>) -> f32 {\nvar _band: f32;\n_band = max((2f * min((*_cutoff), (1f - (*_cutoff)))), 0.0001f);\nreturn clamp(((((*_alpha) - (*_cutoff)) / _band) + 0.5f), 0f, 1f);\n}\nfn cutoutAlpha(_alpha: ptr<function, f32>, _texels: ptr<function, vec2<f32>>) -> f32 {\nvar _dx: vec2<f32>;\nvar _dy: vec2<f32>;\nvar _level: f32;\n_dx = dpdx((*_texels));\n_dy = dpdy((*_texels));\n_level = max(0f, (0.5f * log2(max(dot(_dx, _dx), dot(_dy, _dy)))));\nreturn ((*_alpha) * (1f + (_level * 0.25f)));\n}\nfn main_1() {\nvar _at: vec3<f32>;\nvar _alpha: f32;\nvar _param: f32;\nvar _param1: vec2<f32>;\nvar _n: vec3<f32>;\nvar _toLight: vec3<f32>;\nvar _local: vec3<f32>;\nvar _cosLight: f32;\nvar _reflected: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: vec2<f32>;\nvar _param6: f32;\nlet _e = vUv_1.xy;\n_at = vec3<f32>(_e.x, _e.y, floor((vUv_1[2u] + 0.5f)));\nlet _e1 = _at;\nlet _e2 = vUv_1;\nlet _e3 = textureDimensions(uCutoutMap_t, 0i);\n_param = textureSample(uCutoutMap_t, uCutoutMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z)).w;\n_param1 = (_e2.xy * vec2<f32>(vec2<i32>(_e3).xy));\nlet _e4 = cutoutAlpha((&_param), (&_param1));\n_alpha = _e4;\n_n = normalize(cross(dpdx(vGlassWorld_1), dpdy(vGlassWorld_1)));\nif (unnamed.uGlassLight[3u] > 0.5f) {\n_local = normalize((unnamed.uGlassLight.xyz - vGlassWorld_1));\n} else {\n_local = unnamed.uGlassLight.xyz;\n}\n_toLight = _local;\n_cosLight = abs(dot(_n, _toLight));\n_reflected = (0.04f + (0.96f * pow((1f - _cosLight), 5f)));\nlet _e5 = (unnamed.uGlassPane.xyz * (1f - _reflected));\noutTint = vec4<f32>(_e5.x, _e5.y, _e5.z, unnamed.uGlassPane[3u]);\nif (vAlphaCutout_1[1u] > 0.5f) {\n_param2 = _alpha;\n_param3 = vAlphaCutout_1[0u];\nlet _e6 = cutoutShare((&_param2), (&_param3));\n_param4 = _e6;\n_param5 = gl_FragCoord_1.xy;\n_param6 = 0f;\nlet _e7 = cutoutKeeps((&_param4), (&_param5), (&_param6));\nif !(_e7) {\ndiscard;\n}\n} else {\nif (_alpha < vAlphaCutout_1[0u]) {\ndiscard;\n}\n}\nreturn;\n}\n@fragment \nfn main(@location(1) vUv: vec3<f32>, @location(3) vGlassWorld: vec3<f32>, @location(2) @interpolate(flat) vAlphaCutout: vec2<f32>, @builtin(position) gl_FragCoord: vec4<f32>, @location(0) vLightPosition: vec4<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\nvGlassWorld_1 = vGlassWorld;\nvAlphaCutout_1 = vAlphaCutout;\ngl_FragCoord_1 = gl_FragCoord;\nvLightPosition_1 = vLightPosition;\nmain_1();\nreturn outTint;\n}\n";

export const GLASS_TINT_CUTOUT_VERT_WGSL = "struct Uniforms {\nuLightViewProj: mat4x4<f32>,\nuModel: mat4x4<f32>,\nuWindDirection: vec2<f32>,\nuWindSpeed: f32,\nuWindGust: f32,\nuWindTime: f32,\nuWindSpatialPhase: vec2<f32>,\nuWindPlaces: array<vec4<f32>, 17>,\nuUvScale: vec2<f32>,\nuUvOffset: vec2<f32>,\nuAlphaCutout: vec2<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n@location(1) member_1: vec3<f32>,\n@location(2) @interpolate(flat) member_2: vec2<f32>,\n@location(3) member_3: vec3<f32>,\n}\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vLightPosition: vec4<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vAlphaCutout: vec2<f32>;\nvar<private> vGlassWorld: vec3<f32>;\nfn windShare(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _head: vec4<f32>;\nvar _share: f32;\nvar _q: vec2<f32>;\nvar _count: i32;\nvar _i: i32;\nvar _a: vec4<f32>;\nvar _b: vec4<f32>;\nvar _d: vec2<f32>;\nvar _from_: vec2<f32>;\nvar _along: f32;\nvar _across: f32;\nvar _wide: f32;\nvar _deep: f32;\nvar _high: f32;\nvar _behind: f32;\n_head = unnamed.uWindPlaces[0i];\n_share = 1f;\nif (_head[2u] > 0f) {\n_q = ((*_at).xz - _head.xy);\n_share = (_share + (_head[2u] * ((0.6f * sin((((_q[0u] * 0.11f) + (_q[1u] * 0.047f)) + (1.3f * sin(((_q[1u] * 0.083f) - (_q[0u] * 0.031f))))))) + (0.4f * sin((((_q[1u] * 0.19f) - (_q[0u] * 0.067f)) + 2.1f))))));\n}\n_count = i32((_head[3u] + 0.5f));\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= _count) {\nbreak;\n}\n_a = (unnamed.uWindPlaces[(1i + (_i * 2i))]);\n_b = (unnamed.uWindPlaces[(2i + (_i * 2i))]);\n_d = unnamed.uWindDirection;\n_from_ = ((*_at).xz - _a.xy);\n_along = dot(_from_, _d);\n_across = abs(((_from_[0u] * _d[1u]) - (_from_[1u] * _d[0u])));\n_wide = ((_a[2u] * abs(_d[1u])) + (_a[3u] * abs(_d[0u])));\n_deep = ((_a[2u] * abs(_d[0u])) + (_a[3u] * abs(_d[1u])));\n_high = max((_b[0u] - _b[1u]), 0.01f);\n_behind = max((_along - _deep), 0f);\n_share = (_share * (1f - ((((_b[2u] * smoothstep((-(_deep) - 0.5f), (-(_deep) + 0.5f), _along)) * (1f - smoothstep((_high * 2f), (_high * 12f), _behind))) * (1f - smoothstep((_wide * 0.85f), ((_wide + 0.3f) + (0.12f * _behind)), _across))) * (1f - smoothstep((_b[0u] - (_high * 0.15f)), ((_b[0u] + (_high * 0.2f)) + (0.05f * _behind)), (*_at)[1u])))));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn max(_share, 0f);\n}\nfn channelBend(_worldPos: ptr<function, vec3<f32>>, _sway: ptr<function, f32>) -> vec3<f32> {\nvar _phase: f32;\nvar _bend: f32;\nvar _param: vec3<f32>;\nif ((*_sway) <= 0f) {\nreturn (*_worldPos);\n}\n_phase = (dot((*_worldPos).xz, unnamed.uWindSpatialPhase) + unnamed.uWindTime);\nlet _e = unnamed.uWindSpeed;\nlet _e1 = unnamed.uWindGust;\n_param = (*_worldPos);\nlet _e2 = windShare((&_param));\n_bend = ((((_e + _e1) * _e2) * sin(_phase)) * (*_sway));\nreturn vec3<f32>(((*_worldPos)[0u] + (unnamed.uWindDirection[0u] * _bend)), (*_worldPos)[1u], ((*_worldPos)[2u] + (unnamed.uWindDirection[1u] * _bend)));\n}\nfn main_1() {\nvar _local: vec4<f32>;\nvar _model: mat4x4<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nlet _e = aPosition_1;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_model = unnamed.uModel;\n_world = (_model * _local);\n_param = _world.xyz;\n_param1 = aChannel_1[0u];\nlet _e1 = channelBend((&_param), (&_param1));\n_bent = _e1;\nlet _e2 = _bent;\nvLightPosition = (unnamed.uLightViewProj * vec4<f32>(_e2.x, _e2.y, _e2.z, _world[3u]));\nunnamed_1.gl_Position = vLightPosition;\nlet _e3 = ((aUv_1.xy * unnamed.uUvScale) + unnamed.uUvOffset);\nvUv = vec3<f32>(_e3.x, _e3.y, aUv_1[2u]);\nvAlphaCutout = unnamed.uAlphaCutout;\nvGlassWorld = _bent;\nreturn;\n}\n@vertex \nfn main(@location(0) aPosition: vec3<f32>, @location(13) aChannel: vec4<f32>, @location(5) aUv: vec3<f32>) -> VertexOutput {\naPosition_1 = aPosition;\naChannel_1 = aChannel;\naUv_1 = aUv;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vLightPosition, unnamed_1.gl_Position, vUv, vAlphaCutout, vGlassWorld);\n}\n";

export const GLASS_TINT_FRAG_WGSL = "struct Uniforms {\nuGlassPane: vec4<f32>,\nuGlassLight: vec4<f32>,\n}\nvar<private> vGlassWorld_1: vec3<f32>;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> outTint: vec4<f32>;\nvar<private> vLightPosition_1: vec4<f32>;\nfn main_1() {\nvar _n: vec3<f32>;\nvar _toLight: vec3<f32>;\nvar _local: vec3<f32>;\nvar _cosLight: f32;\nvar _reflected: f32;\n_n = normalize(cross(dpdx(vGlassWorld_1), dpdy(vGlassWorld_1)));\nif (unnamed.uGlassLight[3u] > 0.5f) {\n_local = normalize((unnamed.uGlassLight.xyz - vGlassWorld_1));\n} else {\n_local = unnamed.uGlassLight.xyz;\n}\n_toLight = _local;\n_cosLight = abs(dot(_n, _toLight));\n_reflected = (0.04f + (0.96f * pow((1f - _cosLight), 5f)));\nlet _e = (unnamed.uGlassPane.xyz * (1f - _reflected));\noutTint = vec4<f32>(_e.x, _e.y, _e.z, unnamed.uGlassPane[3u]);\nreturn;\n}\n@fragment \nfn main(@location(1) vGlassWorld: vec3<f32>, @location(0) vLightPosition: vec4<f32>) -> @location(0) vec4<f32> {\nvGlassWorld_1 = vGlassWorld;\nvLightPosition_1 = vLightPosition;\nmain_1();\nreturn outTint;\n}\n";

export const GLASS_TINT_INSTANCED_CUTOUT_VERT_WGSL = "struct Uniforms {\nuLightViewProj: mat4x4<f32>,\nuUvScale: vec2<f32>,\nuUvOffset: vec2<f32>,\nuAlphaCutout: vec2<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n@location(1) member_1: vec3<f32>,\n@location(2) @interpolate(flat) member_2: vec2<f32>,\n@location(3) member_3: vec3<f32>,\n}\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aInstanceRow0_1: vec4<f32>;\nvar<private> aInstanceRow1_1: vec4<f32>;\nvar<private> aInstanceRow2_1: vec4<f32>;\nvar<private> vLightPosition: vec4<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> aInstanceCell_1: vec4<f32>;\nvar<private> vAlphaCutout: vec2<f32>;\nvar<private> vGlassWorld: vec3<f32>;\nfn main_1() {\nvar _local: vec4<f32>;\nvar _model: mat4x4<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nlet _e = aPosition_1;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_model = mat4x4<f32>(vec4<f32>(aInstanceRow0_1[0u], aInstanceRow1_1[0u], aInstanceRow2_1[0u], 0f), vec4<f32>(aInstanceRow0_1[1u], aInstanceRow1_1[1u], aInstanceRow2_1[1u], 0f), vec4<f32>(aInstanceRow0_1[2u], aInstanceRow1_1[2u], aInstanceRow2_1[2u], 0f), vec4<f32>(aInstanceRow0_1[3u], aInstanceRow1_1[3u], aInstanceRow2_1[3u], 1f));\n_world = (_model * _local);\n_bent = _world.xyz;\nlet _e1 = _bent;\nvLightPosition = (unnamed.uLightViewProj * vec4<f32>(_e1.x, _e1.y, _e1.z, _world[3u]));\nunnamed_1.gl_Position = vLightPosition;\nlet _e2 = ((((aUv_1.xy * aInstanceCell_1.xy) + aInstanceCell_1.zw) * unnamed.uUvScale) + unnamed.uUvOffset);\nvUv = vec3<f32>(_e2.x, _e2.y, aUv_1[2u]);\nvAlphaCutout = unnamed.uAlphaCutout;\nvGlassWorld = _bent;\nreturn;\n}\n@vertex \nfn main(@location(0) aPosition: vec3<f32>, @location(11) aInstanceRow0_: vec4<f32>, @location(12) aInstanceRow1_: vec4<f32>, @location(13) aInstanceRow2_: vec4<f32>, @location(5) aUv: vec3<f32>, @location(14) aInstanceCell: vec4<f32>) -> VertexOutput {\naPosition_1 = aPosition;\naInstanceRow0_1 = aInstanceRow0_;\naInstanceRow1_1 = aInstanceRow1_;\naInstanceRow2_1 = aInstanceRow2_;\naUv_1 = aUv;\naInstanceCell_1 = aInstanceCell;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vLightPosition, unnamed_1.gl_Position, vUv, vAlphaCutout, vGlassWorld);\n}\n";

export const GLASS_TINT_INSTANCED_VERT_WGSL = "struct Uniforms {\nuLightViewProj: mat4x4<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n@location(1) member_1: vec3<f32>,\n}\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aInstanceRow0_1: vec4<f32>;\nvar<private> aInstanceRow1_1: vec4<f32>;\nvar<private> aInstanceRow2_1: vec4<f32>;\nvar<private> vLightPosition: vec4<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nvar<private> vGlassWorld: vec3<f32>;\nvar<private> aInstanceCell_1: vec4<f32>;\nfn main_1() {\nvar _local: vec4<f32>;\nvar _model: mat4x4<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nlet _e = aPosition_1;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_model = mat4x4<f32>(vec4<f32>(aInstanceRow0_1[0u], aInstanceRow1_1[0u], aInstanceRow2_1[0u], 0f), vec4<f32>(aInstanceRow0_1[1u], aInstanceRow1_1[1u], aInstanceRow2_1[1u], 0f), vec4<f32>(aInstanceRow0_1[2u], aInstanceRow1_1[2u], aInstanceRow2_1[2u], 0f), vec4<f32>(aInstanceRow0_1[3u], aInstanceRow1_1[3u], aInstanceRow2_1[3u], 1f));\n_world = (_model * _local);\n_bent = _world.xyz;\nlet _e1 = _bent;\nvLightPosition = (unnamed.uLightViewProj * vec4<f32>(_e1.x, _e1.y, _e1.z, _world[3u]));\nunnamed_1.gl_Position = vLightPosition;\nvGlassWorld = _bent;\nreturn;\n}\n@vertex \nfn main(@location(0) aPosition: vec3<f32>, @location(11) aInstanceRow0_: vec4<f32>, @location(12) aInstanceRow1_: vec4<f32>, @location(13) aInstanceRow2_: vec4<f32>, @location(14) aInstanceCell: vec4<f32>) -> VertexOutput {\naPosition_1 = aPosition;\naInstanceRow0_1 = aInstanceRow0_;\naInstanceRow1_1 = aInstanceRow1_;\naInstanceRow2_1 = aInstanceRow2_;\naInstanceCell_1 = aInstanceCell;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vLightPosition, unnamed_1.gl_Position, vGlassWorld);\n}\n";

export const GLASS_TINT_SKINNED_VERT_WGSL = "struct Uniforms {\nuLightViewProj: mat4x4<f32>,\nuModel: mat4x4<f32>,\nuWindDirection: vec2<f32>,\nuWindSpeed: f32,\nuWindGust: f32,\nuWindTime: f32,\nuWindSpatialPhase: vec2<f32>,\nuWindPlaces: array<vec4<f32>, 17>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n@location(1) member_1: vec3<f32>,\n}\n@id(0) override SKIN_EIGHT: bool = false;\n@group(0) @binding(16) \nvar uJointPalette_t: texture_2d<f32>;\nvar<private> aJoints_1: vec4<f32>;\nvar<private> aWeights_1: vec4<f32>;\nvar<private> aJoints2_1: vec4<f32>;\nvar<private> aWeights2_1: vec4<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vLightPosition: vec4<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nvar<private> vGlassWorld: vec3<f32>;\n@group(0) @binding(17) \nvar uJointPalette_s: sampler;\nfn windShare(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _head: vec4<f32>;\nvar _share: f32;\nvar _q: vec2<f32>;\nvar _count: i32;\nvar _i: i32;\nvar _a: vec4<f32>;\nvar _b: vec4<f32>;\nvar _d: vec2<f32>;\nvar _from_: vec2<f32>;\nvar _along: f32;\nvar _across: f32;\nvar _wide: f32;\nvar _deep: f32;\nvar _high: f32;\nvar _behind: f32;\n_head = unnamed.uWindPlaces[0i];\n_share = 1f;\nif (_head[2u] > 0f) {\n_q = ((*_at).xz - _head.xy);\n_share = (_share + (_head[2u] * ((0.6f * sin((((_q[0u] * 0.11f) + (_q[1u] * 0.047f)) + (1.3f * sin(((_q[1u] * 0.083f) - (_q[0u] * 0.031f))))))) + (0.4f * sin((((_q[1u] * 0.19f) - (_q[0u] * 0.067f)) + 2.1f))))));\n}\n_count = i32((_head[3u] + 0.5f));\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= _count) {\nbreak;\n}\n_a = (unnamed.uWindPlaces[(1i + (_i * 2i))]);\n_b = (unnamed.uWindPlaces[(2i + (_i * 2i))]);\n_d = unnamed.uWindDirection;\n_from_ = ((*_at).xz - _a.xy);\n_along = dot(_from_, _d);\n_across = abs(((_from_[0u] * _d[1u]) - (_from_[1u] * _d[0u])));\n_wide = ((_a[2u] * abs(_d[1u])) + (_a[3u] * abs(_d[0u])));\n_deep = ((_a[2u] * abs(_d[0u])) + (_a[3u] * abs(_d[1u])));\n_high = max((_b[0u] - _b[1u]), 0.01f);\n_behind = max((_along - _deep), 0f);\n_share = (_share * (1f - ((((_b[2u] * smoothstep((-(_deep) - 0.5f), (-(_deep) + 0.5f), _along)) * (1f - smoothstep((_high * 2f), (_high * 12f), _behind))) * (1f - smoothstep((_wide * 0.85f), ((_wide + 0.3f) + (0.12f * _behind)), _across))) * (1f - smoothstep((_b[0u] - (_high * 0.15f)), ((_b[0u] + (_high * 0.2f)) + (0.05f * _behind)), (*_at)[1u])))));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn max(_share, 0f);\n}\nfn channelBend(_worldPos: ptr<function, vec3<f32>>, _sway: ptr<function, f32>) -> vec3<f32> {\nvar _phase: f32;\nvar _bend: f32;\nvar _param: vec3<f32>;\nif ((*_sway) <= 0f) {\nreturn (*_worldPos);\n}\n_phase = (dot((*_worldPos).xz, unnamed.uWindSpatialPhase) + unnamed.uWindTime);\nlet _e = unnamed.uWindSpeed;\nlet _e1 = unnamed.uWindGust;\n_param = (*_worldPos);\nlet _e2 = windShare((&_param));\n_bend = ((((_e + _e1) * _e2) * sin(_phase)) * (*_sway));\nreturn vec3<f32>(((*_worldPos)[0u] + (unnamed.uWindDirection[0u] * _bend)), (*_worldPos)[1u], ((*_worldPos)[2u] + (unnamed.uWindDirection[1u] * _bend)));\n}\nfn jointMatrix(_index: ptr<function, i32>) -> mat4x4<f32> {\nvar _x: i32;\n_x = ((*_index) * 4i);\nlet _e = textureLoad(uJointPalette_t, vec2<i32>(_x, 0i), 0i);\nlet _e1 = textureLoad(uJointPalette_t, vec2<i32>((_x + 1i), 0i), 0i);\nlet _e2 = textureLoad(uJointPalette_t, vec2<i32>((_x + 2i), 0i), 0i);\nlet _e3 = textureLoad(uJointPalette_t, vec2<i32>((_x + 3i), 0i), 0i);\nreturn mat4x4<f32>(vec4<f32>(_e.x, _e.y, _e.z, _e.w), vec4<f32>(_e1.x, _e1.y, _e1.z, _e1.w), vec4<f32>(_e2.x, _e2.y, _e2.z, _e2.w), vec4<f32>(_e3.x, _e3.y, _e3.z, _e3.w));\n}\nfn quatMul(_a: ptr<function, vec4<f32>>, _b: ptr<function, vec4<f32>>) -> vec4<f32> {\nlet _e = ((((*_b).xyz * (*_a)[3u]) + ((*_a).xyz * (*_b)[3u])) + cross((*_a).xyz, (*_b).xyz));\nreturn vec4<f32>(_e.x, _e.y, _e.z, (((*_a)[3u] * (*_b)[3u]) - dot((*_a).xyz, (*_b).xyz)));\n}\nfn jointRotation(_m: ptr<function, mat4x4<f32>>) -> vec4<f32> {\nvar _x: vec3<f32>;\nvar _y: vec3<f32>;\nvar _z: vec3<f32>;\nvar _trace: f32;\nvar _s: f32;\nvar _s1: f32;\nvar _s2: f32;\nvar _s3: f32;\nvar _phi: bool;\n_x = normalize((*_m)[0].xyz);\n_y = normalize((*_m)[1].xyz);\n_z = normalize((*_m)[2].xyz);\n_trace = ((_x[0u] + _y[1u]) + _z[2u]);\nif (_trace > 0f) {\n_s = (sqrt((_trace + 1f)) * 2f);\nreturn vec4<f32>(((_y[2u] - _z[1u]) / _s), ((_z[0u] - _x[2u]) / _s), ((_x[1u] - _y[0u]) / _s), (0.25f * _s));\n}\nlet _e = (_x[0u] > _y[1u]);\n_phi = _e;\nif _e {\n_phi = (_x[0u] > _z[2u]);\n}\nif _phi {\n_s1 = (sqrt((((1f + _x[0u]) - _y[1u]) - _z[2u])) * 2f);\nreturn vec4<f32>((0.25f * _s1), ((_y[0u] + _x[1u]) / _s1), ((_z[0u] + _x[2u]) / _s1), ((_y[2u] - _z[1u]) / _s1));\n}\nif (_y[1u] > _z[2u]) {\n_s2 = (sqrt((((1f + _y[1u]) - _x[0u]) - _z[2u])) * 2f);\nreturn vec4<f32>(((_y[0u] + _x[1u]) / _s2), (0.25f * _s2), ((_z[1u] + _y[2u]) / _s2), ((_z[0u] - _x[2u]) / _s2));\n}\n_s3 = (sqrt((((1f + _z[2u]) - _x[0u]) - _y[1u])) * 2f);\nreturn vec4<f32>(((_z[0u] + _x[2u]) / _s3), ((_z[1u] + _y[2u]) / _s3), (0.25f * _s3), ((_x[1u] - _y[0u]) / _s3));\n}\nfn blendDual(_index: ptr<function, i32>, _weight: ptr<function, f32>, _pivot: ptr<function, vec4<f32>>, _real: ptr<function, vec4<f32>>, _dual: ptr<function, vec4<f32>>, _scale: ptr<function, f32>) {\nvar _m: mat4x4<f32>;\nvar _param: i32;\nvar _q: vec4<f32>;\nvar _param1: mat4x4<f32>;\nvar _param2: vec4<f32>;\nvar _param3: vec4<f32>;\n_param = (*_index);\nlet _e = jointMatrix((&_param));\n_m = _e;\n_param1 = _m;\nlet _e1 = jointRotation((&_param1));\n_q = _e1;\nif (dot(_q, (*_pivot)) < 0f) {\n_q = -(_q);\n}\n(*_real) = ((*_real) + (_q * (*_weight)));\nlet _e2 = _m[3].xyz;\n_param2 = vec4<f32>(_e2.x, _e2.y, _e2.z, 0f);\n_param3 = _q;\nlet _e3 = quatMul((&_param2), (&_param3));\n(*_dual) = ((*_dual) + (_e3 * (0.5f * (*_weight))));\n(*_scale) = ((*_scale) + (length(_m[0].xyz) * (*_weight)));\nreturn;\n}\nfn skinDualMatrix() -> mat4x4<f32> {\nvar _pivot: vec4<f32>;\nvar _param: i32;\nvar _param1: mat4x4<f32>;\nvar _real: vec4<f32>;\nvar _dual: vec4<f32>;\nvar _scale: f32;\nvar _param2: i32;\nvar _param3: f32;\nvar _param4: vec4<f32>;\nvar _param5: vec4<f32>;\nvar _param6: vec4<f32>;\nvar _param7: f32;\nvar _param8: i32;\nvar _param9: f32;\nvar _param10: vec4<f32>;\nvar _param11: vec4<f32>;\nvar _param12: vec4<f32>;\nvar _param13: f32;\nvar _param14: i32;\nvar _param15: f32;\nvar _param16: vec4<f32>;\nvar _param17: vec4<f32>;\nvar _param18: vec4<f32>;\nvar _param19: f32;\nvar _param20: i32;\nvar _param21: f32;\nvar _param22: vec4<f32>;\nvar _param23: vec4<f32>;\nvar _param24: vec4<f32>;\nvar _param25: f32;\nvar _param26: i32;\nvar _param27: f32;\nvar _param28: vec4<f32>;\nvar _param29: vec4<f32>;\nvar _param30: vec4<f32>;\nvar _param31: f32;\nvar _param32: i32;\nvar _param33: f32;\nvar _param34: vec4<f32>;\nvar _param35: vec4<f32>;\nvar _param36: vec4<f32>;\nvar _param37: f32;\nvar _param38: i32;\nvar _param39: f32;\nvar _param40: vec4<f32>;\nvar _param41: vec4<f32>;\nvar _param42: vec4<f32>;\nvar _param43: f32;\nvar _param44: i32;\nvar _param45: f32;\nvar _param46: vec4<f32>;\nvar _param47: vec4<f32>;\nvar _param48: vec4<f32>;\nvar _param49: f32;\nvar _size: f32;\nvar _q: vec4<f32>;\nvar _d: vec4<f32>;\nvar _t: vec3<f32>;\nvar _param50: vec4<f32>;\nvar _param51: vec4<f32>;\nvar _xx: f32;\nvar _yy: f32;\nvar _zz: f32;\nvar _xy: f32;\nvar _xz: f32;\nvar _yz: f32;\nvar _wx: f32;\nvar _wy: f32;\nvar _wz: f32;\n_param = i32(aJoints_1[0u]);\nlet _e = jointMatrix((&_param));\n_param1 = _e;\nlet _e1 = jointRotation((&_param1));\n_pivot = _e1;\n_real = vec4<f32>(0f, 0f, 0f, 0f);\n_dual = vec4<f32>(0f, 0f, 0f, 0f);\n_scale = 0f;\n_param2 = i32(aJoints_1[0u]);\n_param3 = aWeights_1[0u];\n_param4 = _pivot;\n_param5 = _real;\n_param6 = _dual;\n_param7 = _scale;\nblendDual((&_param2), (&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\n_real = _param5;\n_dual = _param6;\n_scale = _param7;\n_param8 = i32(aJoints_1[1u]);\n_param9 = aWeights_1[1u];\n_param10 = _pivot;\n_param11 = _real;\n_param12 = _dual;\n_param13 = _scale;\nblendDual((&_param8), (&_param9), (&_param10), (&_param11), (&_param12), (&_param13));\n_real = _param11;\n_dual = _param12;\n_scale = _param13;\n_param14 = i32(aJoints_1[2u]);\n_param15 = aWeights_1[2u];\n_param16 = _pivot;\n_param17 = _real;\n_param18 = _dual;\n_param19 = _scale;\nblendDual((&_param14), (&_param15), (&_param16), (&_param17), (&_param18), (&_param19));\n_real = _param17;\n_dual = _param18;\n_scale = _param19;\n_param20 = i32(aJoints_1[3u]);\n_param21 = aWeights_1[3u];\n_param22 = _pivot;\n_param23 = _real;\n_param24 = _dual;\n_param25 = _scale;\nblendDual((&_param20), (&_param21), (&_param22), (&_param23), (&_param24), (&_param25));\n_real = _param23;\n_dual = _param24;\n_scale = _param25;\nif SKIN_EIGHT {\n_param26 = i32(aJoints2_1[0u]);\n_param27 = aWeights2_1[0u];\n_param28 = _pivot;\n_param29 = _real;\n_param30 = _dual;\n_param31 = _scale;\nblendDual((&_param26), (&_param27), (&_param28), (&_param29), (&_param30), (&_param31));\n_real = _param29;\n_dual = _param30;\n_scale = _param31;\n_param32 = i32(aJoints2_1[1u]);\n_param33 = aWeights2_1[1u];\n_param34 = _pivot;\n_param35 = _real;\n_param36 = _dual;\n_param37 = _scale;\nblendDual((&_param32), (&_param33), (&_param34), (&_param35), (&_param36), (&_param37));\n_real = _param35;\n_dual = _param36;\n_scale = _param37;\n_param38 = i32(aJoints2_1[2u]);\n_param39 = aWeights2_1[2u];\n_param40 = _pivot;\n_param41 = _real;\n_param42 = _dual;\n_param43 = _scale;\nblendDual((&_param38), (&_param39), (&_param40), (&_param41), (&_param42), (&_param43));\n_real = _param41;\n_dual = _param42;\n_scale = _param43;\n_param44 = i32(aJoints2_1[3u]);\n_param45 = aWeights2_1[3u];\n_param46 = _pivot;\n_param47 = _real;\n_param48 = _dual;\n_param49 = _scale;\nblendDual((&_param44), (&_param45), (&_param46), (&_param47), (&_param48), (&_param49));\n_real = _param47;\n_dual = _param48;\n_scale = _param49;\n}\n_size = max(length(_real), 0.00000001f);\n_q = (_real / vec4(_size));\n_d = (_dual / vec4(_size));\nlet _e2 = -(_q.xyz);\nlet _e3 = _q[3u];\n_param50 = _d;\n_param51 = vec4<f32>(_e2.x, _e2.y, _e2.z, _e3);\nlet _e4 = quatMul((&_param50), (&_param51));\n_t = (_e4.xyz * 2f);\n_xx = (_q[0u] * _q[0u]);\n_yy = (_q[1u] * _q[1u]);\n_zz = (_q[2u] * _q[2u]);\n_xy = (_q[0u] * _q[1u]);\n_xz = (_q[0u] * _q[2u]);\n_yz = (_q[1u] * _q[2u]);\n_wx = (_q[3u] * _q[0u]);\n_wy = (_q[3u] * _q[1u]);\n_wz = (_q[3u] * _q[2u]);\nlet _e5 = (vec4<f32>((1f - (2f * (_yy + _zz))), (2f * (_xy + _wz)), (2f * (_xz - _wy)), 0f) * _scale);\nlet _e6 = (vec4<f32>((2f * (_xy - _wz)), (1f - (2f * (_xx + _zz))), (2f * (_yz + _wx)), 0f) * _scale);\nlet _e7 = (vec4<f32>((2f * (_xz + _wy)), (2f * (_yz - _wx)), (1f - (2f * (_xx + _yy))), 0f) * _scale);\nlet _e8 = _t;\nlet _e9 = vec4<f32>(_e8.x, _e8.y, _e8.z, 1f);\nreturn mat4x4<f32>(vec4<f32>(_e5.x, _e5.y, _e5.z, _e5.w), vec4<f32>(_e6.x, _e6.y, _e6.z, _e6.w), vec4<f32>(_e7.x, _e7.y, _e7.z, _e7.w), vec4<f32>(_e9.x, _e9.y, _e9.z, _e9.w));\n}\nfn skinDual() -> bool {\nreturn (textureLoad(uJointPalette_t, vec2<i32>(0i, 1i), 0i).x > 0.5f);\n}\nfn skinMatrix() -> mat4x4<f32> {\nvar _m: mat4x4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;\nvar _param3: i32;\nvar _param4: i32;\nvar _param5: i32;\nvar _param6: i32;\nvar _param7: i32;\nlet _e = skinDual();\nif _e {\nlet _e1 = skinDualMatrix();\nreturn _e1;\n}\n_param = i32(aJoints_1[0u]);\nlet _e2 = jointMatrix((&_param));\nlet _e3 = (_e2 * aWeights_1[0u]);\n_param1 = i32(aJoints_1[1u]);\nlet _e4 = jointMatrix((&_param1));\nlet _e5 = (_e4 * aWeights_1[1u]);\nlet _e6 = mat4x4<f32>((_e3[0] + _e5[0]), (_e3[1] + _e5[1]), (_e3[2] + _e5[2]), (_e3[3] + _e5[3]));\n_param2 = i32(aJoints_1[2u]);\nlet _e7 = jointMatrix((&_param2));\nlet _e8 = (_e7 * aWeights_1[2u]);\nlet _e9 = mat4x4<f32>((_e6[0] + _e8[0]), (_e6[1] + _e8[1]), (_e6[2] + _e8[2]), (_e6[3] + _e8[3]));\n_param3 = i32(aJoints_1[3u]);\nlet _e10 = jointMatrix((&_param3));\nlet _e11 = (_e10 * aWeights_1[3u]);\n_m = mat4x4<f32>((_e9[0] + _e11[0]), (_e9[1] + _e11[1]), (_e9[2] + _e11[2]), (_e9[3] + _e11[3]));\nif SKIN_EIGHT {\n_param4 = i32(aJoints2_1[0u]);\nlet _e12 = jointMatrix((&_param4));\nlet _e13 = (_e12 * aWeights2_1[0u]);\n_param5 = i32(aJoints2_1[1u]);\nlet _e14 = jointMatrix((&_param5));\nlet _e15 = (_e14 * aWeights2_1[1u]);\nlet _e16 = mat4x4<f32>((_e13[0] + _e15[0]), (_e13[1] + _e15[1]), (_e13[2] + _e15[2]), (_e13[3] + _e15[3]));\n_param6 = i32(aJoints2_1[2u]);\nlet _e17 = jointMatrix((&_param6));\nlet _e18 = (_e17 * aWeights2_1[2u]);\nlet _e19 = mat4x4<f32>((_e16[0] + _e18[0]), (_e16[1] + _e18[1]), (_e16[2] + _e18[2]), (_e16[3] + _e18[3]));\n_param7 = i32(aJoints2_1[3u]);\nlet _e20 = jointMatrix((&_param7));\nlet _e21 = (_e20 * aWeights2_1[3u]);\nlet _e22 = mat4x4<f32>((_e19[0] + _e21[0]), (_e19[1] + _e21[1]), (_e19[2] + _e21[2]), (_e19[3] + _e21[3]));\nlet _e23 = _m;\n_m = mat4x4<f32>((_e23[0] + _e22[0]), (_e23[1] + _e22[1]), (_e23[2] + _e22[2]), (_e23[3] + _e22[3]));\n}\nreturn _m;\n}\nfn main_1() {\nvar _local: vec4<f32>;\nvar _model: mat4x4<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nlet _e = skinMatrix();\nlet _e1 = aPosition_1;\n_local = (_e * vec4<f32>(_e1.x, _e1.y, _e1.z, 1f));\n_model = unnamed.uModel;\n_world = (_model * _local);\n_param = _world.xyz;\n_param1 = aChannel_1[0u];\nlet _e2 = channelBend((&_param), (&_param1));\n_bent = _e2;\nlet _e3 = _bent;\nvLightPosition = (unnamed.uLightViewProj * vec4<f32>(_e3.x, _e3.y, _e3.z, _world[3u]));\nunnamed_1.gl_Position = vLightPosition;\nvGlassWorld = _bent;\nreturn;\n}\n@vertex \nfn main(@location(11) aJoints: vec4<f32>, @location(12) aWeights: vec4<f32>, @location(14) aJoints2_: vec4<f32>, @location(15) aWeights2_: vec4<f32>, @location(0) aPosition: vec3<f32>, @location(13) aChannel: vec4<f32>) -> VertexOutput {\naJoints_1 = aJoints;\naWeights_1 = aWeights;\naJoints2_1 = aJoints2_;\naWeights2_1 = aWeights2_;\naPosition_1 = aPosition;\naChannel_1 = aChannel;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vLightPosition, unnamed_1.gl_Position, vGlassWorld);\n}\n";

export const GLASS_TINT_VERT_WGSL = "struct Uniforms {\nuLightViewProj: mat4x4<f32>,\nuModel: mat4x4<f32>,\nuWindDirection: vec2<f32>,\nuWindSpeed: f32,\nuWindGust: f32,\nuWindTime: f32,\nuWindSpatialPhase: vec2<f32>,\nuWindPlaces: array<vec4<f32>, 17>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n@location(1) member_1: vec3<f32>,\n}\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vLightPosition: vec4<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nvar<private> vGlassWorld: vec3<f32>;\nfn windShare(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _head: vec4<f32>;\nvar _share: f32;\nvar _q: vec2<f32>;\nvar _count: i32;\nvar _i: i32;\nvar _a: vec4<f32>;\nvar _b: vec4<f32>;\nvar _d: vec2<f32>;\nvar _from_: vec2<f32>;\nvar _along: f32;\nvar _across: f32;\nvar _wide: f32;\nvar _deep: f32;\nvar _high: f32;\nvar _behind: f32;\n_head = unnamed.uWindPlaces[0i];\n_share = 1f;\nif (_head[2u] > 0f) {\n_q = ((*_at).xz - _head.xy);\n_share = (_share + (_head[2u] * ((0.6f * sin((((_q[0u] * 0.11f) + (_q[1u] * 0.047f)) + (1.3f * sin(((_q[1u] * 0.083f) - (_q[0u] * 0.031f))))))) + (0.4f * sin((((_q[1u] * 0.19f) - (_q[0u] * 0.067f)) + 2.1f))))));\n}\n_count = i32((_head[3u] + 0.5f));\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= _count) {\nbreak;\n}\n_a = (unnamed.uWindPlaces[(1i + (_i * 2i))]);\n_b = (unnamed.uWindPlaces[(2i + (_i * 2i))]);\n_d = unnamed.uWindDirection;\n_from_ = ((*_at).xz - _a.xy);\n_along = dot(_from_, _d);\n_across = abs(((_from_[0u] * _d[1u]) - (_from_[1u] * _d[0u])));\n_wide = ((_a[2u] * abs(_d[1u])) + (_a[3u] * abs(_d[0u])));\n_deep = ((_a[2u] * abs(_d[0u])) + (_a[3u] * abs(_d[1u])));\n_high = max((_b[0u] - _b[1u]), 0.01f);\n_behind = max((_along - _deep), 0f);\n_share = (_share * (1f - ((((_b[2u] * smoothstep((-(_deep) - 0.5f), (-(_deep) + 0.5f), _along)) * (1f - smoothstep((_high * 2f), (_high * 12f), _behind))) * (1f - smoothstep((_wide * 0.85f), ((_wide + 0.3f) + (0.12f * _behind)), _across))) * (1f - smoothstep((_b[0u] - (_high * 0.15f)), ((_b[0u] + (_high * 0.2f)) + (0.05f * _behind)), (*_at)[1u])))));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn max(_share, 0f);\n}\nfn channelBend(_worldPos: ptr<function, vec3<f32>>, _sway: ptr<function, f32>) -> vec3<f32> {\nvar _phase: f32;\nvar _bend: f32;\nvar _param: vec3<f32>;\nif ((*_sway) <= 0f) {\nreturn (*_worldPos);\n}\n_phase = (dot((*_worldPos).xz, unnamed.uWindSpatialPhase) + unnamed.uWindTime);\nlet _e = unnamed.uWindSpeed;\nlet _e1 = unnamed.uWindGust;\n_param = (*_worldPos);\nlet _e2 = windShare((&_param));\n_bend = ((((_e + _e1) * _e2) * sin(_phase)) * (*_sway));\nreturn vec3<f32>(((*_worldPos)[0u] + (unnamed.uWindDirection[0u] * _bend)), (*_worldPos)[1u], ((*_worldPos)[2u] + (unnamed.uWindDirection[1u] * _bend)));\n}\nfn main_1() {\nvar _local: vec4<f32>;\nvar _model: mat4x4<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nlet _e = aPosition_1;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_model = unnamed.uModel;\n_world = (_model * _local);\n_param = _world.xyz;\n_param1 = aChannel_1[0u];\nlet _e1 = channelBend((&_param), (&_param1));\n_bent = _e1;\nlet _e2 = _bent;\nvLightPosition = (unnamed.uLightViewProj * vec4<f32>(_e2.x, _e2.y, _e2.z, _world[3u]));\nunnamed_1.gl_Position = vLightPosition;\nvGlassWorld = _bent;\nreturn;\n}\n@vertex \nfn main(@location(0) aPosition: vec3<f32>, @location(13) aChannel: vec4<f32>) -> VertexOutput {\naPosition_1 = aPosition;\naChannel_1 = aChannel;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vLightPosition, unnamed_1.gl_Position, vGlassWorld);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const DEPTH_BINDINGS = {
  "DEPTH_CUTOUT_FRAG": {
    "uniforms": 1,
    "uniformSize": 16,
    "fields": {
      "uPeelShadowLayer": {
        "offset": 0,
        "size": 4,
        "type": "int"
      }
    },
    "textures": {
      "uPreviousShadowMap": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2DArray"
      },
      "uCutoutMap": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2DArray"
      }
    }
  },
  "DEPTH_CUTOUT_VERT": {
    "uniforms": 0,
    "uniformSize": 464,
    "fields": {
      "uLightViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uModel": {
        "offset": 64,
        "size": 64,
        "type": "mat4"
      },
      "uWindDirection": {
        "offset": 128,
        "size": 8,
        "type": "vec2"
      },
      "uWindSpeed": {
        "offset": 136,
        "size": 4,
        "type": "float"
      },
      "uWindGust": {
        "offset": 140,
        "size": 4,
        "type": "float"
      },
      "uWindTime": {
        "offset": 144,
        "size": 4,
        "type": "float"
      },
      "uWindSpatialPhase": {
        "offset": 152,
        "size": 8,
        "type": "vec2"
      },
      "uWindPlaces": {
        "offset": 160,
        "size": 272,
        "type": "vec4",
        "length": 17,
        "stride": 16
      },
      "uUvScale": {
        "offset": 432,
        "size": 8,
        "type": "vec2"
      },
      "uUvOffset": {
        "offset": 440,
        "size": 8,
        "type": "vec2"
      },
      "uAlphaCutout": {
        "offset": 448,
        "size": 8,
        "type": "vec2"
      }
    },
    "textures": {}
  },
  "DEPTH_FRAG": {
    "uniforms": 1,
    "uniformSize": 16,
    "fields": {
      "uPeelShadowLayer": {
        "offset": 0,
        "size": 4,
        "type": "int"
      }
    },
    "textures": {
      "uPreviousShadowMap": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2DArray"
      }
    }
  },
  "DEPTH_INSTANCED_ANIMATED_CUTOUT_VERT": {
    "uniforms": 0,
    "uniformSize": 112,
    "fields": {
      "uLightViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uUvScale": {
        "offset": 64,
        "size": 8,
        "type": "vec2"
      },
      "uUvOffset": {
        "offset": 72,
        "size": 8,
        "type": "vec2"
      },
      "uAlphaCutout": {
        "offset": 80,
        "size": 8,
        "type": "vec2"
      },
      "uSceneTime": {
        "offset": 88,
        "size": 4,
        "type": "float"
      },
      "uBoneClip": {
        "offset": 96,
        "size": 8,
        "type": "vec2"
      }
    },
    "textures": {
      "uBonePlaces": {
        "texture": 16,
        "sampler": 17,
        "type": "sampler2D"
      },
      "uBoneTurns": {
        "texture": 18,
        "sampler": 19,
        "type": "sampler2D"
      },
      "uInstanceClocks": {
        "texture": 20,
        "sampler": 21,
        "type": "sampler2D"
      }
    }
  },
  "DEPTH_INSTANCED_ANIMATED_VERT": {
    "uniforms": 0,
    "uniformSize": 80,
    "fields": {
      "uLightViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uSceneTime": {
        "offset": 64,
        "size": 4,
        "type": "float"
      },
      "uBoneClip": {
        "offset": 72,
        "size": 8,
        "type": "vec2"
      }
    },
    "textures": {
      "uBonePlaces": {
        "texture": 16,
        "sampler": 17,
        "type": "sampler2D"
      },
      "uBoneTurns": {
        "texture": 18,
        "sampler": 19,
        "type": "sampler2D"
      },
      "uInstanceClocks": {
        "texture": 20,
        "sampler": 21,
        "type": "sampler2D"
      }
    }
  },
  "DEPTH_INSTANCED_CUTOUT_VERT": {
    "uniforms": 0,
    "uniformSize": 96,
    "fields": {
      "uLightViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uUvScale": {
        "offset": 64,
        "size": 8,
        "type": "vec2"
      },
      "uUvOffset": {
        "offset": 72,
        "size": 8,
        "type": "vec2"
      },
      "uAlphaCutout": {
        "offset": 80,
        "size": 8,
        "type": "vec2"
      }
    },
    "textures": {}
  },
  "DEPTH_INSTANCED_VERT": {
    "uniforms": 0,
    "uniformSize": 64,
    "fields": {
      "uLightViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      }
    },
    "textures": {}
  },
  "DEPTH_SKINNED_VERT": {
    "uniforms": 0,
    "uniformSize": 432,
    "fields": {
      "uLightViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uModel": {
        "offset": 64,
        "size": 64,
        "type": "mat4"
      },
      "uWindDirection": {
        "offset": 128,
        "size": 8,
        "type": "vec2"
      },
      "uWindSpeed": {
        "offset": 136,
        "size": 4,
        "type": "float"
      },
      "uWindGust": {
        "offset": 140,
        "size": 4,
        "type": "float"
      },
      "uWindTime": {
        "offset": 144,
        "size": 4,
        "type": "float"
      },
      "uWindSpatialPhase": {
        "offset": 152,
        "size": 8,
        "type": "vec2"
      },
      "uWindPlaces": {
        "offset": 160,
        "size": 272,
        "type": "vec4",
        "length": 17,
        "stride": 16
      }
    },
    "textures": {
      "uJointPalette": {
        "texture": 16,
        "sampler": 17,
        "type": "sampler2D"
      },
      "uClothBinding": {
        "texture": 18,
        "sampler": 19,
        "type": "sampler2D"
      },
      "uClothParticles": {
        "texture": 20,
        "sampler": 21,
        "type": "sampler2D"
      },
      "uClothRest": {
        "texture": 22,
        "sampler": 23,
        "type": "sampler2D"
      }
    },
    "overrides": {
      "SKIN_EIGHT": 0,
      "CLOTH_BOUND": 1
    }
  },
  "DEPTH_VERT": {
    "uniforms": 0,
    "uniformSize": 432,
    "fields": {
      "uLightViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uModel": {
        "offset": 64,
        "size": 64,
        "type": "mat4"
      },
      "uWindDirection": {
        "offset": 128,
        "size": 8,
        "type": "vec2"
      },
      "uWindSpeed": {
        "offset": 136,
        "size": 4,
        "type": "float"
      },
      "uWindGust": {
        "offset": 140,
        "size": 4,
        "type": "float"
      },
      "uWindTime": {
        "offset": 144,
        "size": 4,
        "type": "float"
      },
      "uWindSpatialPhase": {
        "offset": 152,
        "size": 8,
        "type": "vec2"
      },
      "uWindPlaces": {
        "offset": 160,
        "size": 272,
        "type": "vec4",
        "length": 17,
        "stride": 16
      }
    },
    "textures": {}
  },
  "GLASS_TINT_CUTOUT_FRAG": {
    "uniforms": 1,
    "uniformSize": 32,
    "fields": {
      "uGlassPane": {
        "offset": 0,
        "size": 16,
        "type": "vec4"
      },
      "uGlassLight": {
        "offset": 16,
        "size": 16,
        "type": "vec4"
      }
    },
    "textures": {
      "uCutoutMap": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2DArray"
      }
    }
  },
  "GLASS_TINT_CUTOUT_VERT": {
    "uniforms": 0,
    "uniformSize": 464,
    "fields": {
      "uLightViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uModel": {
        "offset": 64,
        "size": 64,
        "type": "mat4"
      },
      "uWindDirection": {
        "offset": 128,
        "size": 8,
        "type": "vec2"
      },
      "uWindSpeed": {
        "offset": 136,
        "size": 4,
        "type": "float"
      },
      "uWindGust": {
        "offset": 140,
        "size": 4,
        "type": "float"
      },
      "uWindTime": {
        "offset": 144,
        "size": 4,
        "type": "float"
      },
      "uWindSpatialPhase": {
        "offset": 152,
        "size": 8,
        "type": "vec2"
      },
      "uWindPlaces": {
        "offset": 160,
        "size": 272,
        "type": "vec4",
        "length": 17,
        "stride": 16
      },
      "uUvScale": {
        "offset": 432,
        "size": 8,
        "type": "vec2"
      },
      "uUvOffset": {
        "offset": 440,
        "size": 8,
        "type": "vec2"
      },
      "uAlphaCutout": {
        "offset": 448,
        "size": 8,
        "type": "vec2"
      }
    },
    "textures": {}
  },
  "GLASS_TINT_FRAG": {
    "uniforms": 1,
    "uniformSize": 32,
    "fields": {
      "uGlassPane": {
        "offset": 0,
        "size": 16,
        "type": "vec4"
      },
      "uGlassLight": {
        "offset": 16,
        "size": 16,
        "type": "vec4"
      }
    },
    "textures": {}
  },
  "GLASS_TINT_INSTANCED_CUTOUT_VERT": {
    "uniforms": 0,
    "uniformSize": 96,
    "fields": {
      "uLightViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uUvScale": {
        "offset": 64,
        "size": 8,
        "type": "vec2"
      },
      "uUvOffset": {
        "offset": 72,
        "size": 8,
        "type": "vec2"
      },
      "uAlphaCutout": {
        "offset": 80,
        "size": 8,
        "type": "vec2"
      }
    },
    "textures": {}
  },
  "GLASS_TINT_INSTANCED_VERT": {
    "uniforms": 0,
    "uniformSize": 64,
    "fields": {
      "uLightViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      }
    },
    "textures": {}
  },
  "GLASS_TINT_SKINNED_VERT": {
    "uniforms": 0,
    "uniformSize": 432,
    "fields": {
      "uLightViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uModel": {
        "offset": 64,
        "size": 64,
        "type": "mat4"
      },
      "uWindDirection": {
        "offset": 128,
        "size": 8,
        "type": "vec2"
      },
      "uWindSpeed": {
        "offset": 136,
        "size": 4,
        "type": "float"
      },
      "uWindGust": {
        "offset": 140,
        "size": 4,
        "type": "float"
      },
      "uWindTime": {
        "offset": 144,
        "size": 4,
        "type": "float"
      },
      "uWindSpatialPhase": {
        "offset": 152,
        "size": 8,
        "type": "vec2"
      },
      "uWindPlaces": {
        "offset": 160,
        "size": 272,
        "type": "vec4",
        "length": 17,
        "stride": 16
      }
    },
    "textures": {
      "uJointPalette": {
        "texture": 16,
        "sampler": 17,
        "type": "sampler2D"
      }
    },
    "overrides": {
      "SKIN_EIGHT": 0
    }
  },
  "GLASS_TINT_VERT": {
    "uniforms": 0,
    "uniformSize": 432,
    "fields": {
      "uLightViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uModel": {
        "offset": 64,
        "size": 64,
        "type": "mat4"
      },
      "uWindDirection": {
        "offset": 128,
        "size": 8,
        "type": "vec2"
      },
      "uWindSpeed": {
        "offset": 136,
        "size": 4,
        "type": "float"
      },
      "uWindGust": {
        "offset": 140,
        "size": 4,
        "type": "float"
      },
      "uWindTime": {
        "offset": 144,
        "size": 4,
        "type": "float"
      },
      "uWindSpatialPhase": {
        "offset": 152,
        "size": 8,
        "type": "vec2"
      },
      "uWindPlaces": {
        "offset": 160,
        "size": 272,
        "type": "vec4",
        "length": 17,
        "stride": 16
      }
    },
    "textures": {}
  }
} as const;
