/*
 * Generated from ../clouds.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const CLOUD_DRAW_FRAG_WGSL = "struct Uniforms {\nuEye: vec3<f32>,\nuAcross: vec3<f32>,\nuUpward: vec3<f32>,\nuAhead: vec3<f32>,\nuDepth: vec3<f32>,\nuFlip: f32,\nuPictureSize: vec4<f32>,\nuFar: f32,\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\nstruct FragmentOutput {\n@location(0) member: vec4<f32>,\n@builtin(frag_depth) member_1: f32,\n}\n@group(0) @binding(32) \nvar uSceneDepth_t: texture_2d<f32>;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(34) \nvar uPicture_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uPicture_s: sampler;\n@group(0) @binding(36) \nvar uMarks_t: texture_2d<f32>;\nvar<private> vUv_1: vec2<f32>;\nvar<private> outColor: vec4<f32>;\nvar<private> gl_FragDepth: f32 = 0f;\n@group(0) @binding(33) \nvar uSceneDepth_s: sampler;\n@group(0) @binding(37) \nvar uMarks_s: sampler;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn surfaceAt(_dir: ptr<function, vec3<f32>>, _ahead: ptr<function, vec3<f32>>) -> f32 {\nvar _depth: f32;\nvar _gap: f32;\nvar _far: f32;\nvar _local: f32;\n_depth = textureLoad(uSceneDepth_t, vec2<i32>(gl_FragCoord_1.xy), 0i).x;\n_gap = (_depth - unnamed.uDepth[0u]);\nlet _e = unnamed.uDepth[1u];\nif (abs(_gap) < 0.000000001f) {\n_local = (sign(unnamed.uDepth[1u]) * 0.000000001f);\n} else {\n_local = _gap;\n}\n_far = (_e / _local);\nreturn (_far / max(dot((*_dir), (*_ahead)), 0.001f));\n}\nfn marksAt(_uv: ptr<function, vec2<f32>>) -> vec2<f32> {\nvar _most: vec2<i32>;\nvar _at: vec2<i32>;\nvar _a: vec2<f32>;\nvar _b: vec2<f32>;\nvar _c: vec2<f32>;\nvar _d: vec2<f32>;\n_most = (vec2<i32>(unnamed.uPictureSize.xy) - vec2(1i));\n_at = vec2<i32>(floor((((*_uv) * unnamed.uPictureSize.xy) - vec2(0.5f))));\n_a = textureLoad(uMarks_t, clamp(_at, vec2<i32>(0i, 0i), _most), 0i).xy;\n_b = textureLoad(uMarks_t, clamp((_at + vec2<i32>(1i, 0i)), vec2<i32>(0i, 0i), _most), 0i).xy;\n_c = textureLoad(uMarks_t, clamp((_at + vec2<i32>(0i, 1i)), vec2<i32>(0i, 0i), _most), 0i).xy;\n_d = textureLoad(uMarks_t, clamp((_at + vec2<i32>(1i, 1i)), vec2<i32>(0i, 0i), _most), 0i).xy;\nreturn (min(min(_a, _b), min(_c, _d)) * 1000f);\n}\nfn pictureAt(_uv: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _size: vec2<f32>;\nvar _at: vec2<f32>;\nvar _centre: vec2<f32>;\nvar _f: vec2<f32>;\nvar _w0_: vec2<f32>;\nvar _w1_: vec2<f32>;\nvar _w2_: vec2<f32>;\nvar _w3_: vec2<f32>;\nvar _w12_: vec2<f32>;\nvar _t0_: vec2<f32>;\nvar _t3_: vec2<f32>;\nvar _t12_: vec2<f32>;\nvar _sum: vec4<f32>;\nvar _a: vec4<f32>;\nvar _b: vec4<f32>;\nvar _c: vec4<f32>;\nvar _d: vec4<f32>;\n_size = unnamed.uPictureSize.xy;\n_at = ((*_uv) * _size);\n_centre = (floor((_at - vec2(0.5f))) + vec2(0.5f));\n_f = (_at - _centre);\n_w0_ = (_f * (vec2(-0.5f) + (_f * (vec2(1f) - (_f * 0.5f)))));\n_w1_ = (vec2(1f) + ((_f * _f) * (vec2(-2.5f) + (_f * 1.5f))));\n_w2_ = (_f * (vec2(0.5f) + (_f * (vec2(2f) - (_f * 1.5f)))));\n_w3_ = ((_f * _f) * (vec2(-0.5f) + (_f * 0.5f)));\n_w12_ = (_w1_ + _w2_);\n_t0_ = ((_centre - vec2(1f)) / _size);\n_t3_ = ((_centre + vec2(2f)) / _size);\n_t12_ = ((_centre + (_w2_ / _w12_)) / _size);\n_sum = ((textureSampleLevel(uPicture_t, uPicture_s, _t0_, 0f) * _w0_[0u]) * _w0_[1u]);\n_sum = (_sum + ((textureSampleLevel(uPicture_t, uPicture_s, vec2<f32>(_t12_[0u], _t0_[1u]), 0f) * _w12_[0u]) * _w0_[1u]));\n_sum = (_sum + ((textureSampleLevel(uPicture_t, uPicture_s, vec2<f32>(_t3_[0u], _t0_[1u]), 0f) * _w3_[0u]) * _w0_[1u]));\n_sum = (_sum + ((textureSampleLevel(uPicture_t, uPicture_s, vec2<f32>(_t0_[0u], _t12_[1u]), 0f) * _w0_[0u]) * _w12_[1u]));\n_sum = (_sum + ((textureSampleLevel(uPicture_t, uPicture_s, _t12_, 0f) * _w12_[0u]) * _w12_[1u]));\n_sum = (_sum + ((textureSampleLevel(uPicture_t, uPicture_s, vec2<f32>(_t3_[0u], _t12_[1u]), 0f) * _w3_[0u]) * _w12_[1u]));\n_sum = (_sum + ((textureSampleLevel(uPicture_t, uPicture_s, vec2<f32>(_t0_[0u], _t3_[1u]), 0f) * _w0_[0u]) * _w3_[1u]));\n_sum = (_sum + ((textureSampleLevel(uPicture_t, uPicture_s, vec2<f32>(_t12_[0u], _t3_[1u]), 0f) * _w12_[0u]) * _w3_[1u]));\n_sum = (_sum + ((textureSampleLevel(uPicture_t, uPicture_s, _t3_, 0f) * _w3_[0u]) * _w3_[1u]));\n_a = textureSampleLevel(uPicture_t, uPicture_s, (_centre / _size), 0f);\n_b = textureSampleLevel(uPicture_t, uPicture_s, ((_centre + vec2<f32>(1f, 0f)) / _size), 0f);\n_c = textureSampleLevel(uPicture_t, uPicture_s, ((_centre + vec2<f32>(0f, 1f)) / _size), 0f);\n_d = textureSampleLevel(uPicture_t, uPicture_s, ((_centre + vec2(1f)) / _size), 0f);\nreturn clamp(_sum, min(min(_a, _b), min(_c, _d)), max(max(_a, _b), max(_c, _d)));\n}\nfn main_1() {\nvar _at: vec2<f32>;\nvar _uv: vec2<f32>;\nvar _cloud: vec4<f32>;\nvar _param: vec2<f32>;\nvar _dir: vec3<f32>;\nvar _ahead: vec3<f32>;\nvar _marks: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _first: f32;\nvar _t: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _color: vec3<f32>;\nvar _param4: vec3<f32>;\n_at = (vec2<f32>(((vUv_1[0u] * 2f) - 1f), (((vUv_1[1u] * 2f) - 1f) * unnamed.uFlip)) - unnamed.uPictureSize.zw);\n_uv = ((_at * 0.5f) + vec2(0.5f));\n_param = _uv;\nlet _e = pictureAt((&_param));\n_cloud = _e;\nif (_cloud[3u] < 0.002f) {\ndiscard;\n}\n_dir = normalize((((unnamed.uAcross * _at[0u]) + (unnamed.uUpward * _at[1u])) + unnamed.uAhead));\n_ahead = normalize(unnamed.uAhead);\n_param1 = _uv;\nlet _e1 = marksAt((&_param1));\n_marks = _e1;\n_first = max(_marks[0u], 1f);\nif (unnamed.uDepth[2u] > 0.5f) {\n_param2 = _dir;\n_param3 = _ahead;\nlet _e2 = surfaceAt((&_param2), (&_param3));\n_t = _e2;\nif (_t < (unnamed.uFar * 0.98f)) {\n_cloud = (_cloud * clamp(((_t - _first) / (2f * max((_marks[1u] - _first), 60f))), 0f, 1f));\n}\n}\n_param4 = (_cloud.xyz / vec3(max(_cloud[3u], 0.0001f)));\nlet _e3 = applyOutputTransform((&_param4));\n_color = (_e3 * _cloud[3u]);\nlet _e4 = _color;\noutColor = vec4<f32>(_e4.x, _e4.y, _e4.z, _cloud[3u]);\ngl_FragDepth = clamp((unnamed.uDepth[0u] + (unnamed.uDepth[1u] / max((_first * dot(_dir, _ahead)), 0.001f))), 0.0000001f, 0.9999999f);\nreturn;\n}\n@fragment \nfn main(@builtin(position) gl_FragCoord: vec4<f32>, @location(0) vUv: vec2<f32>) -> FragmentOutput {\ngl_FragCoord_1 = gl_FragCoord;\nvUv_1 = vUv;\nmain_1();\nreturn FragmentOutput(outColor, gl_FragDepth);\n}\n";

export const CLOUD_SHADE_FRAG_WGSL = "struct Uniforms {\nuEye: vec3<f32>,\nuAcross: vec3<f32>,\nuUpward: vec3<f32>,\nuAhead: vec3<f32>,\nuDepth: vec3<f32>,\nuFlip: f32,\nuSunDir: vec3<f32>,\nuSunColor: vec3<f32>,\nuSkyColor: vec3<f32>,\nuFar: f32,\nuOutputTransform: i32,\nuShadowPlan: vec4<f32>,\n}\n@group(0) @binding(32) \nvar uSceneDepth_t: texture_2d<f32>;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(34) \nvar uShadow_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uShadow_s: sampler;\nvar<private> vUv_1: vec2<f32>;\nvar<private> outColor: vec4<f32>;\n@group(0) @binding(33) \nvar uSceneDepth_s: sampler;\nfn shadowAt(_p: ptr<function, vec3<f32>>, _sun: ptr<function, vec3<f32>>) -> vec2<f32> {\nvar _uv: vec2<f32>;\nvar _within: f32;\nvar _m: vec3<f32>;\nvar _i: i32;\nvar _aside: vec2<f32>;\nvar _reaches: f32;\nvar _phi: bool;\nlet _e = (unnamed.uShadowPlan[3u] < 0.5f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_sun)[1u] < 0.05f);\n}\nif _phi {\nreturn vec2<f32>(0f, 0f);\n}\n_uv = (((((*_p).xz - ((*_sun).xz * ((*_p)[1u] / (*_sun)[1u]))) - unnamed.uShadowPlan.xy) / vec2((2f * unnamed.uShadowPlan[2u]))) + vec2(0.5f));\n_within = (1f - smoothstep(0.6f, 0.98f, (2f * length((_uv - vec2(0.5f))))));\nif (_within <= 0f) {\nreturn vec2<f32>(0f, 0f);\n}\n_m = vec3<f32>(0f, 0f, 0f);\n_i = 0i;\nloop {\nif (_i < 4i) {\n_aside = (vec2<f32>(select(-0.5f, 0.5f, ((_i & 1i) == 0i)), select(-0.5f, 0.5f, (_i < 2i))) / vec2(512f));\n_m = (_m + textureSampleLevel(uShadow_t, uShadow_s, (_uv + _aside), 0f).xyz);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_m = (_m * vec3<f32>(250f, 250f, 0.25f));\n_reaches = ((1.732f * _m[1u]) + 120f);\nreturn vec2<f32>((_m[2u] * smoothstep(0f, 1f, (((_m[0u] + _reaches) - (*_p)[1u]) / max((2f * _reaches), 300f)))), _within);\n}\nfn surfaceAt(_dir: ptr<function, vec3<f32>>, _ahead: ptr<function, vec3<f32>>) -> f32 {\nvar _depth: f32;\nvar _gap: f32;\nvar _far: f32;\nvar _local: f32;\n_depth = textureLoad(uSceneDepth_t, vec2<i32>(gl_FragCoord_1.xy), 0i).x;\n_gap = (_depth - unnamed.uDepth[0u]);\nlet _e = unnamed.uDepth[1u];\nif (abs(_gap) < 0.000000001f) {\n_local = (sign(unnamed.uDepth[1u]) * 0.000000001f);\n} else {\n_local = _gap;\n}\n_far = (_e / _local);\nreturn (_far / max(dot((*_dir), (*_ahead)), 0.001f));\n}\nfn main_1() {\nvar _at: vec2<f32>;\nvar _dir: vec3<f32>;\nvar _t: f32;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _over: vec2<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _sun: f32;\nvar _direct: vec3<f32>;\nvar _left: vec3<f32>;\n_at = vec2<f32>(((vUv_1[0u] * 2f) - 1f), (((vUv_1[1u] * 2f) - 1f) * unnamed.uFlip));\n_dir = normalize((((unnamed.uAcross * _at[0u]) + (unnamed.uUpward * _at[1u])) + unnamed.uAhead));\nlet _e = unnamed.uAhead;\n_param = _dir;\n_param1 = normalize(_e);\nlet _e1 = surfaceAt((&_param), (&_param1));\n_t = _e1;\nif (_t > (unnamed.uFar * 0.98f)) {\ndiscard;\n}\n_param2 = (unnamed.uEye + (_dir * _t));\n_param3 = unnamed.uSunDir;\nlet _e2 = shadowAt((&_param2), (&_param3));\n_over = _e2;\nif ((_over[0u] * _over[1u]) <= 0.01f) {\ndiscard;\n}\n_sun = mix(1f, (0.1f + (0.9f * exp((-(_over[0u]) * 0.3f)))), _over[1u]);\n_direct = (unnamed.uSunColor * unnamed.uSunDir[1u]);\n_left = ((unnamed.uSkyColor + (_direct * _sun)) / max((unnamed.uSkyColor + _direct), vec3<f32>(0.00001f, 0.00001f, 0.00001f)));\nif (unnamed.uOutputTransform != 0i) {\n_left = pow(_left, vec3<f32>(0.45454547f, 0.45454547f, 0.45454547f));\n}\nlet _e3 = _left;\noutColor = vec4<f32>(_e3.x, _e3.y, _e3.z, 1f);\nreturn;\n}\n@fragment \nfn main(@builtin(position) gl_FragCoord: vec4<f32>, @location(0) vUv: vec2<f32>) -> @location(0) vec4<f32> {\ngl_FragCoord_1 = gl_FragCoord;\nvUv_1 = vUv;\nmain_1();\nreturn outColor;\n}\n";

export const CLOUD_SHADOW_FRAG_WGSL = "struct Cover {\nmuch: f32,\nheight: f32,\nkind: f32,\ntakes: f32,\nfine: f32,\n}\nstruct Uniforms {\nuSunDir: vec3<f32>,\nuShadowPlan: vec4<f32>,\nuHeights: vec2<f32>,\nuLayer: array<vec4<f32>, 2>,\nuLayerLook: array<vec4<f32>, 2>,\nuMassPlan: vec4<f32>,\nuMassHeights: vec4<f32>,\nuDrift: vec4<f32>,\nuLean: vec2<f32>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(36) \nvar uGround_t: texture_2d<f32>;\n@group(0) @binding(37) \nvar uGround_s: sampler;\n@group(0) @binding(32) \nvar uShape_t: texture_3d<f32>;\n@group(0) @binding(33) \nvar uShape_s: sampler;\n@group(0) @binding(38) \nvar uMasses_t: texture_2d<f32>;\n@group(0) @binding(39) \nvar uMasses_s: sampler;\n@group(0) @binding(34) \nvar uDetail_t: texture_3d<f32>;\n@group(0) @binding(35) \nvar uDetail_s: sampler;\nvar<private> vUv_1: vec2<f32>;\nvar<private> gl_FragCoord_1: vec4<f32>;\nvar<private> outColor: vec4<f32>;\nfn ramp(_v: ptr<function, f32>, _a: ptr<function, f32>, _b: ptr<function, f32>) -> f32 {\nreturn clamp((((*_v) - (*_a)) / max(((*_b) - (*_a)), 0.0001f)), 0f, 1f);\n}\nfn levelOf(_reach: ptr<function, f32>, _tile: ptr<function, f32>, _texels: ptr<function, f32>) -> f32 {\nreturn log2(max((((*_reach) * (*_tile)) * (*_texels)), 1f));\n}\nfn thickness(_p: ptr<function, vec3<f32>>, _cover: ptr<function, Cover>, _reach: ptr<function, f32>, _inside: ptr<function, f32>) -> f32 {\nvar _q: vec3<f32>;\nvar _tile: f32;\nvar _s: vec4<f32>;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _shape: f32;\nvar _fine: f32;\nvar _lod: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _strength: f32;\nvar _e: vec3<f32>;\nvar _cells: f32;\nvar _carve: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _d: f32;\nvar _phi: bool;\nvar _phi1: bool;\n(*_inside) = -1f;\nif (((*_cover).much) <= 0f) {\nreturn 0f;\n}\n_q = vec3<f32>(((*_p)[0u] + unnamed.uDrift[0u]), (*_p)[1u], ((*_p)[2u] + unnamed.uDrift[1u]));\nif (((*_cover).kind) > 1.5f) {\n_q = vec3<f32>(((*_p)[0u] - unnamed.uMassPlan[0u]), (*_p)[1u], ((*_p)[2u] - unnamed.uMassPlan[1u]));\n}\nif (((*_cover).kind) > 2.5f) {\n_q = vec3<f32>((dot(_q.xz, unnamed.uLean) * 0.25f), (_q[1u] * 1.4f), (dot(_q.xz, vec2<f32>(-(unnamed.uLean[1u]), unnamed.uLean[0u])) * 0.8f));\n}\n_q = (_q + vec3<f32>((unnamed.uDrift[2u] * 0.6f), (-(unnamed.uDrift[2u]) * 0.5f), (unnamed.uDrift[2u] * 0.25f)));\n_tile = (0.0003125f * ((*_cover).fine));\nlet _e1 = _q;\nlet _e2 = _tile;\n_param = (*_reach);\n_param1 = _tile;\n_param2 = 64f;\nlet _e3 = levelOf((&_param), (&_param1), (&_param2));\n_s = textureSampleLevel(uShape_t, uShape_s, (_e1 * _e2), _e3);\n_shape = ((_s[0u] * 0.55f) + ((((_s[1u] * 0.625f) + (_s[2u] * 0.25f)) + (_s[3u] * 0.125f)) * 0.45f));\nif (((*_cover).kind) > 1.5f) {\n_shape = (((_s[0u] * 0.25f) + (_s[1u] * 0.5f)) + (_s[2u] * 0.25f));\n}\n(*_inside) = ((_shape - (1f - ((*_cover).much))) / max(((*_cover).much), 0.35f));\nif (((*_cover).kind) > 1.5f) {\n(*_inside) = ((*_inside) + (((0.35f * ((*_cover).much)) * ((*_cover).much)) * ((*_cover).much)));\n}\nif (((*_cover).kind) > 2.5f) {\n(*_inside) = (((((*_cover).much) * 0.85f) + ((_shape - 0.5f) * 0.35f)) - 0.2f);\n}\nif ((*_inside) <= -0.4f) {\nreturn 0f;\n}\n_fine = (0.0020833334f * ((*_cover).fine));\n_param3 = (*_reach);\n_param4 = _fine;\n_param5 = 32f;\nlet _e4 = levelOf((&_param3), (&_param4), (&_param5));\n_lod = _e4;\n_strength = (1f - smoothstep(1.5f, 4f, _lod));\nlet _e5 = (_strength > 0.05f);\n_phi = _e5;\nif _e5 {\n_phi = ((*_inside) < 0.6f);\n}\nlet _e6 = _phi;\n_phi1 = _e6;\nif _e6 {\n_phi1 = ((*_inside) > -0.35f);\n}\nif _phi1 {\n_e = textureSampleLevel(uDetail_t, uDetail_s, ((_q + ((_s.yzw - vec3(0.5f)) * 250f)) * _fine), _lod).xyz;\n_cells = (((_e[0u] * 0.625f) + (_e[1u] * 0.25f)) + (_e[2u] * 0.125f));\nlet _e7 = _cells;\nlet _e8 = _cells;\n_param6 = ((*_cover).height);\n_param7 = 0.15f;\n_param8 = 0.5f;\nlet _e9 = ramp((&_param6), (&_param7), (&_param8));\n_carve = mix(_e7, (1f - _e8), _e9);\nif (((*_cover).kind) > 1.5f) {\n_carve = mix(0.5f, (1f - _cells), 0.9f);\n}\nif (((*_cover).kind) > 2.5f) {\n_carve = mix(0.5f, _cells, 0.4f);\n}\n(*_inside) = ((*_inside) - ((((_carve - 0.45f) * 0.75f) * _strength) * (1f - (max((*_inside), 0f) / 0.6f))));\n}\n_d = smoothstep(0f, clamp((0.16f + ((*_reach) / 450f)), 0.16f, 0.6f), (*_inside));\nreturn ((((_d * sqrt(_d)) * ((*_cover).takes)) * clamp((((*_cover).height) / 0.04f), 0f, 1f)) * (0.6f + (0.4f * clamp(((*_cover).height), 0f, 1f))));\n}\nfn massAt(_p: ptr<function, vec3<f32>>, _reach: ptr<function, f32>, _found: ptr<function, Cover>) {\nvar _from_: vec3<f32>;\nvar _at: vec3<f32>;\nvar _within: vec3<f32>;\nvar _eased: vec3<f32>;\nvar _lean: vec2<f32>;\nvar _uv: vec2<f32>;\nvar _plan: vec4<f32>;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _range: f32;\nvar _height: f32;\nvar _much: f32;\nvar _deep: f32;\nvar _top: f32;\nvar _height1: f32;\nvar _much1: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nvar _phi4: bool;\nlet _e = (unnamed.uMassHeights[3u] <= 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_p)[1u] <= unnamed.uMassHeights[0u]);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = ((*_p)[1u] >= unnamed.uMassHeights[1u]);\n}\nif _phi1 {\nreturn;\n}\n_from_ = vec3<f32>(((*_p)[0u] - unnamed.uMassPlan[0u]), (*_p)[1u], ((*_p)[2u] - unnamed.uMassPlan[1u]));\n_at = (((vec3<f32>(_from_[0u], (_from_[1u] * 1.6f), _from_[2u]) / vec3(16000f)) * 16f) - vec3(0.5f));\n_within = fract(_at);\n_eased = (((floor(_at) + ((_within * _within) * (vec3(3f) - (_within * 2f)))) + vec3(0.5f)) / vec3(16f));\n_lean = textureSampleLevel(uShape_t, uShape_s, _eased, 2f).yz;\n_uv = ((_from_.xz + (((_lean - vec2(0.5f)) * 0.16f) * (unnamed.uMassHeights[1u] - unnamed.uMassHeights[0u]))) * unnamed.uMassPlan.zw);\nlet _e2 = (_uv[0u] <= 0f);\n_phi2 = _e2;\nif !(_e2) {\n_phi2 = (_uv[1u] <= 0f);\n}\nlet _e3 = _phi2;\n_phi3 = _e3;\nif !(_e3) {\n_phi3 = (_uv[0u] >= 1f);\n}\nlet _e4 = _phi3;\n_phi4 = _e4;\nif !(_e4) {\n_phi4 = (_uv[1u] >= 1f);\n}\nif _phi4 {\nreturn;\n}\nlet _e5 = _uv;\nlet _e6 = unnamed.uMassPlan[2u];\nlet _e7 = unnamed.uMassPlan[3u];\n_param = (*_reach);\n_param1 = max(_e6, _e7);\n_param2 = 512f;\nlet _e8 = levelOf((&_param), (&_param1), (&_param2));\n_plan = textureSampleLevel(uMasses_t, uMasses_s, _e5, _e8);\n_range = (unnamed.uMassHeights[1u] - unnamed.uMassHeights[0u]);\nif (_plan[0u] > 0f) {\n_height = (((*_p)[1u] - unnamed.uMassHeights[0u]) / max((_range * _plan[1u]), 1f));\nif (_height < 1f) {\n_much = ((_plan[0u] * smoothstep(0f, 0.03f, _height)) * (1f - pow(smoothstep(0.35f, 1f, _height), 1.8f)));\nif (_much > ((*_found).much)) {\n(*_found) = Cover(_much, _height, 2f, unnamed.uMassHeights[3u], 0.5f);\n}\n}\n}\nif (_plan[2u] > 0f) {\n_deep = (unnamed.uMassHeights[2u] * (0.1f + _plan[2u]));\n_top = ((unnamed.uMassHeights[0u] + (_range * _plan[3u])) - ((unnamed.uMassHeights[2u] * 0.08f) * (1f - _plan[2u])));\n_height1 = ((((*_p)[1u] - _top) + _deep) / _deep);\nif ((_height1 > 0f) && (_height1 < 1f)) {\n_param3 = _plan[2u];\n_param4 = 0f;\n_param5 = 0.45f;\nlet _e9 = ramp((&_param3), (&_param4), (&_param5));\n_much1 = ((_e9 * smoothstep(0f, 0.4f, _height1)) * (1f - smoothstep(0.85f, 1f, _height1)));\nif (_much1 > ((*_found).much)) {\n(*_found) = Cover(_much1, _height1, 3f, (unnamed.uMassHeights[3u] * 0.65f), 0.3f);\n}\n}\n}\nreturn;\n}\nfn layerAt(_i: ptr<function, i32>, _p: ptr<function, vec3<f32>>, _w: ptr<function, vec3<f32>>, _reach: ptr<function, f32>, _found: ptr<function, Cover>) {\nvar _layer: vec4<f32>;\nvar _look: vec4<f32>;\nvar _much: f32;\nvar _height: f32;\nvar _lod: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _plan: vec3<f32>;\nvar _region: f32;\nvar _need: f32;\nvar _grown: f32;\nvar _girth: f32;\nvar _here: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _lod1: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _cells: f32;\nvar _round_: f32;\nvar _here1: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;\nvar _phi: bool;\nvar _phi1: bool;\n_layer = (unnamed.uLayer[(*_i)]);\nlet _e = (_layer[2u] >= 1f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_p)[1u] <= _layer[0u]);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = ((*_p)[1u] >= _layer[1u]);\n}\nif _phi1 {\nreturn;\n}\n_look = (unnamed.uLayerLook[(*_i)]);\n_much = 0f;\n_height = 0f;\nif (_layer[3u] < 0.5f) {\n_param = (*_reach);\n_param1 = 0.000020833333f;\n_param2 = 512f;\nlet _e2 = levelOf((&_param), (&_param1), (&_param2));\n_lod = min(_e2, 2.5f);\n_plan = textureSampleLevel(uGround_t, uGround_s, ((*_w).xz * 0.000020833333f), _lod).xyz;\n_region = textureSampleLevel(uGround_t, uGround_s, (((*_w).xz * 0.0000052083333f) + vec2<f32>(0.37f, 0.71f)), 0f).z;\n_need = clamp((_layer[2u] + ((0.5f - _region) * _look[2u])), -1f, 0.995f);\n_grown = (0.3f + ((0.7f * _plan[1u]) * _plan[1u]));\n_height = (((*_p)[1u] - _layer[0u]) / ((_layer[1u] - _layer[0u]) * _grown));\nif (_height >= 1f) {\nreturn;\n}\n_girth = (smoothstep(0f, 0.06f, _height) * (1f - pow(smoothstep(0.3f, 1f, _height), 1.6f)));\n_here = (1f - ((1f - _need) * _girth));\nlet _e3 = _here;\nlet _e4 = _here;\nlet _e5 = _lod;\n_param3 = _plan[0u];\n_param4 = (_e3 - 0.12f);\n_param5 = ((_e4 + 0.4f) + (0.08f * _e5));\nlet _e6 = ramp((&_param3), (&_param4), (&_param5));\n_much = (_e6 * _look[3u]);\n} else {\n_param6 = (*_reach);\n_param7 = 0.000041666666f;\n_param8 = 512f;\nlet _e7 = levelOf((&_param6), (&_param7), (&_param8));\n_lod1 = min(_e7, 2.5f);\n_cells = textureSampleLevel(uGround_t, uGround_s, (((*_w).xz * 0.000041666666f) + vec2<f32>(0.13f, 0.29f)), _lod1).w;\n_height = (((*_p)[1u] - _layer[0u]) / (_layer[1u] - _layer[0u]));\n_round_ = clamp(((pow(max(_height, 0.0001f), 0.6f) * 2f) - 1f), -1f, 1f);\n_here1 = (1f - ((1f - _layer[2u]) * (1f - (_round_ * _round_))));\nlet _e8 = _here1;\nlet _e9 = _here1;\nlet _e10 = _lod1;\n_param9 = _cells;\n_param10 = (_e8 - 0.05f);\n_param11 = ((_e9 + 0.2f) + (0.08f * _e10));\nlet _e11 = ramp((&_param9), (&_param10), (&_param11));\n_much = _e11;\n}\nif (_much > ((*_found).much)) {\n(*_found) = Cover(_much, _height, select(1f, 0f, (_layer[3u] < 0.5f)), _look[0u], _look[1u]);\n}\nreturn;\n}\nfn cloudAt(_p: ptr<function, vec3<f32>>, _reach: ptr<function, f32>) -> Cover {\nvar _found: Cover;\nvar _w: vec3<f32>;\nvar _param: i32;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: f32;\nvar _param4: Cover;\nvar _param5: i32;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;\nvar _param8: f32;\nvar _param9: Cover;\nvar _param10: vec3<f32>;\nvar _param11: f32;\nvar _param12: Cover;\n_found = Cover(0f, 0f, 0f, 0f, 1f);\n_w = vec3<f32>(((*_p)[0u] + unnamed.uDrift[0u]), (*_p)[1u], ((*_p)[2u] + unnamed.uDrift[1u]));\n_param = 0i;\n_param1 = (*_p);\n_param2 = _w;\n_param3 = (*_reach);\n_param4 = _found;\nlayerAt((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\n_found = _param4;\n_param5 = 1i;\n_param6 = (*_p);\n_param7 = _w;\n_param8 = (*_reach);\n_param9 = _found;\nlayerAt((&_param5), (&_param6), (&_param7), (&_param8), (&_param9));\n_found = _param9;\n_param10 = (*_p);\n_param11 = (*_reach);\n_param12 = _found;\nmassAt((&_param10), (&_param11), (&_param12));\n_found = _param12;\nreturn _found;\n}\nfn takenAt(_p: ptr<function, vec3<f32>>, _reach: ptr<function, f32>) -> f32 {\nvar _cover: Cover;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _inside: f32;\nvar _param2: vec3<f32>;\nvar _param3: Cover;\nvar _param4: f32;\nvar _param5: f32;\n_param = (*_p);\n_param1 = (*_reach);\nlet _e = cloudAt((&_param), (&_param1));\n_cover = _e;\n_param2 = (*_p);\n_param3 = _cover;\n_param4 = (*_reach);\nlet _e1 = thickness((&_param2), (&_param3), (&_param4), (&_param5));\n_inside = _param5;\nreturn _e1;\n}\nfn main_1() {\nvar _ground: vec2<f32>;\nvar _stride: f32;\nvar _along: f32;\nvar _reach: f32;\nvar _depth: f32;\nvar _sum: f32;\nvar _squares: f32;\nvar _texel: vec2<i32>;\nvar _begins: f32;\nvar _i: i32;\nvar _height: f32;\nvar _p: vec3<f32>;\nvar _here: f32;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _km: f32;\nvar _mean: f32;\n_ground = (unnamed.uShadowPlan.xy + (((vUv_1 - vec2(0.5f)) * 2f) * unnamed.uShadowPlan[2u]));\n_stride = (max((unnamed.uHeights[1u] - unnamed.uHeights[0u]), 1f) / 32f);\n_along = (_stride / unnamed.uSunDir[1u]);\n_reach = max((unnamed.uShadowPlan[2u] / 256f), _along);\n_depth = 0f;\n_sum = 0f;\n_squares = 0f;\n_texel = (vec2<i32>(gl_FragCoord_1.xy) & vec2(1i));\n_begins = ((f32((((_texel[0u] ^ _texel[1u]) * 2i) + _texel[1u])) + 0.5f) / 4f);\n_i = 0i;\nloop {\nif (_i < 32i) {\n_height = (unnamed.uHeights[1u] - ((f32(_i) + _begins) * _stride));\n_p = (vec3<f32>(_ground[0u], 0f, _ground[1u]) + (unnamed.uSunDir * (_height / unnamed.uSunDir[1u])));\n_param = _p;\n_param1 = _reach;\nlet _e = takenAt((&_param), (&_param1));\n_here = (_e * _along);\n_km = (_height / 1000f);\n_depth = (_depth + _here);\n_sum = (_sum + (_here * _km));\n_squares = (_squares + ((_here * _km) * _km));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_mean = (_sum / max(_depth, 0.0001f));\noutColor = vec4<f32>(_mean, sqrt(max(((_squares / max(_depth, 0.0001f)) - (_mean * _mean)), 0f)), _depth, 1f);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>, @builtin(position) gl_FragCoord: vec4<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\ngl_FragCoord_1 = gl_FragCoord;\nmain_1();\nreturn outColor;\n}\n";

export const CLOUD_WALK_FRAG_WGSL = "struct Cover {\nmuch: f32,\nheight: f32,\nkind: f32,\ntakes: f32,\nfine: f32,\n}\nstruct Uniforms {\nuEye: vec3<f32>,\nuAcross: vec3<f32>,\nuUpward: vec3<f32>,\nuAhead: vec3<f32>,\nuLayer: array<vec4<f32>, 2>,\nuLayerLook: array<vec4<f32>, 2>,\nuMassPlan: vec4<f32>,\nuMassHeights: vec4<f32>,\nuDrift: vec4<f32>,\nuLean: vec2<f32>,\nuShadowPlan: vec4<f32>,\nuStride: vec2<f32>,\nuReach: vec3<f32>,\nuSunDir: vec3<f32>,\nuSunColor: vec3<f32>,\nuSkyColor: vec3<f32>,\nuGroundColor: vec3<f32>,\nuHeights: vec2<f32>,\n}\nstruct FragmentOutput {\n@location(0) member: vec4<f32>,\n@location(1) member_1: vec4<f32>,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(36) \nvar uGround_t: texture_2d<f32>;\n@group(0) @binding(37) \nvar uGround_s: sampler;\n@group(0) @binding(32) \nvar uShape_t: texture_3d<f32>;\n@group(0) @binding(33) \nvar uShape_s: sampler;\n@group(0) @binding(38) \nvar uMasses_t: texture_2d<f32>;\n@group(0) @binding(39) \nvar uMasses_s: sampler;\n@group(0) @binding(34) \nvar uDetail_t: texture_3d<f32>;\n@group(0) @binding(35) \nvar uDetail_s: sampler;\n@group(0) @binding(40) \nvar uShadow_t: texture_2d<f32>;\n@group(0) @binding(41) \nvar uShadow_s: sampler;\nvar<private> gThrough: f32;\nvar<private> gLight: vec3<f32>;\nvar<private> gSeen: f32;\nvar<private> vUv_1: vec2<f32>;\nvar<private> outColor: vec4<f32>;\nvar<private> outMarks: vec4<f32>;\nfn shadowAt(_p: ptr<function, vec3<f32>>, _sun: ptr<function, vec3<f32>>) -> vec2<f32> {\nvar _uv: vec2<f32>;\nvar _within: f32;\nvar _m: vec3<f32>;\nvar _i: i32;\nvar _aside: vec2<f32>;\nvar _reaches: f32;\nvar _phi: bool;\nlet _e = (unnamed.uShadowPlan[3u] < 0.5f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_sun)[1u] < 0.05f);\n}\nif _phi {\nreturn vec2<f32>(0f, 0f);\n}\n_uv = (((((*_p).xz - ((*_sun).xz * ((*_p)[1u] / (*_sun)[1u]))) - unnamed.uShadowPlan.xy) / vec2((2f * unnamed.uShadowPlan[2u]))) + vec2(0.5f));\n_within = (1f - smoothstep(0.6f, 0.98f, (2f * length((_uv - vec2(0.5f))))));\nif (_within <= 0f) {\nreturn vec2<f32>(0f, 0f);\n}\n_m = vec3<f32>(0f, 0f, 0f);\n_i = 0i;\nloop {\nif (_i < 4i) {\n_aside = (vec2<f32>(select(-0.5f, 0.5f, ((_i & 1i) == 0i)), select(-0.5f, 0.5f, (_i < 2i))) / vec2(512f));\n_m = (_m + textureSampleLevel(uShadow_t, uShadow_s, (_uv + _aside), 0f).xyz);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_m = (_m * vec3<f32>(250f, 250f, 0.25f));\n_reaches = ((1.732f * _m[1u]) + 120f);\nreturn vec2<f32>((_m[2u] * smoothstep(0f, 1f, (((_m[0u] + _reaches) - (*_p)[1u]) / max((2f * _reaches), 300f)))), _within);\n}\nfn held_2(_taken: ptr<function, f32>, _stride: ptr<function, f32>) -> f32 {\nvar _x: f32;\n_x = (((*_taken) * (*_stride)) / 1.5f);\nreturn ((*_taken) / sqrt((1f + (_x * _x))));\n}\nfn ramp(_v: ptr<function, f32>, _a: ptr<function, f32>, _b: ptr<function, f32>) -> f32 {\nreturn clamp((((*_v) - (*_a)) / max(((*_b) - (*_a)), 0.0001f)), 0f, 1f);\n}\nfn levelOf(_reach: ptr<function, f32>, _tile: ptr<function, f32>, _texels: ptr<function, f32>) -> f32 {\nreturn log2(max((((*_reach) * (*_tile)) * (*_texels)), 1f));\n}\nfn thickness(_p: ptr<function, vec3<f32>>, _cover: ptr<function, Cover>, _reach: ptr<function, f32>, _inside: ptr<function, f32>) -> f32 {\nvar _q: vec3<f32>;\nvar _tile: f32;\nvar _s: vec4<f32>;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _shape: f32;\nvar _fine: f32;\nvar _lod: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _strength: f32;\nvar _e: vec3<f32>;\nvar _cells: f32;\nvar _carve: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _d: f32;\nvar _phi: bool;\nvar _phi1: bool;\n(*_inside) = -1f;\nif (((*_cover).much) <= 0f) {\nreturn 0f;\n}\n_q = vec3<f32>(((*_p)[0u] + unnamed.uDrift[0u]), (*_p)[1u], ((*_p)[2u] + unnamed.uDrift[1u]));\nif (((*_cover).kind) > 1.5f) {\n_q = vec3<f32>(((*_p)[0u] - unnamed.uMassPlan[0u]), (*_p)[1u], ((*_p)[2u] - unnamed.uMassPlan[1u]));\n}\nif (((*_cover).kind) > 2.5f) {\n_q = vec3<f32>((dot(_q.xz, unnamed.uLean) * 0.25f), (_q[1u] * 1.4f), (dot(_q.xz, vec2<f32>(-(unnamed.uLean[1u]), unnamed.uLean[0u])) * 0.8f));\n}\n_q = (_q + vec3<f32>((unnamed.uDrift[2u] * 0.6f), (-(unnamed.uDrift[2u]) * 0.5f), (unnamed.uDrift[2u] * 0.25f)));\n_tile = (0.0003125f * ((*_cover).fine));\nlet _e1 = _q;\nlet _e2 = _tile;\n_param = (*_reach);\n_param1 = _tile;\n_param2 = 64f;\nlet _e3 = levelOf((&_param), (&_param1), (&_param2));\n_s = textureSampleLevel(uShape_t, uShape_s, (_e1 * _e2), _e3);\n_shape = ((_s[0u] * 0.55f) + ((((_s[1u] * 0.625f) + (_s[2u] * 0.25f)) + (_s[3u] * 0.125f)) * 0.45f));\nif (((*_cover).kind) > 1.5f) {\n_shape = (((_s[0u] * 0.25f) + (_s[1u] * 0.5f)) + (_s[2u] * 0.25f));\n}\n(*_inside) = ((_shape - (1f - ((*_cover).much))) / max(((*_cover).much), 0.35f));\nif (((*_cover).kind) > 1.5f) {\n(*_inside) = ((*_inside) + (((0.35f * ((*_cover).much)) * ((*_cover).much)) * ((*_cover).much)));\n}\nif (((*_cover).kind) > 2.5f) {\n(*_inside) = (((((*_cover).much) * 0.85f) + ((_shape - 0.5f) * 0.35f)) - 0.2f);\n}\nif ((*_inside) <= -0.4f) {\nreturn 0f;\n}\n_fine = (0.0020833334f * ((*_cover).fine));\n_param3 = (*_reach);\n_param4 = _fine;\n_param5 = 32f;\nlet _e4 = levelOf((&_param3), (&_param4), (&_param5));\n_lod = _e4;\n_strength = (1f - smoothstep(1.5f, 4f, _lod));\nlet _e5 = (_strength > 0.05f);\n_phi = _e5;\nif _e5 {\n_phi = ((*_inside) < 0.6f);\n}\nlet _e6 = _phi;\n_phi1 = _e6;\nif _e6 {\n_phi1 = ((*_inside) > -0.35f);\n}\nif _phi1 {\n_e = textureSampleLevel(uDetail_t, uDetail_s, ((_q + ((_s.yzw - vec3(0.5f)) * 250f)) * _fine), _lod).xyz;\n_cells = (((_e[0u] * 0.625f) + (_e[1u] * 0.25f)) + (_e[2u] * 0.125f));\nlet _e7 = _cells;\nlet _e8 = _cells;\n_param6 = ((*_cover).height);\n_param7 = 0.15f;\n_param8 = 0.5f;\nlet _e9 = ramp((&_param6), (&_param7), (&_param8));\n_carve = mix(_e7, (1f - _e8), _e9);\nif (((*_cover).kind) > 1.5f) {\n_carve = mix(0.5f, (1f - _cells), 0.9f);\n}\nif (((*_cover).kind) > 2.5f) {\n_carve = mix(0.5f, _cells, 0.4f);\n}\n(*_inside) = ((*_inside) - ((((_carve - 0.45f) * 0.75f) * _strength) * (1f - (max((*_inside), 0f) / 0.6f))));\n}\n_d = smoothstep(0f, clamp((0.16f + ((*_reach) / 450f)), 0.16f, 0.6f), (*_inside));\nreturn ((((_d * sqrt(_d)) * ((*_cover).takes)) * clamp((((*_cover).height) / 0.04f), 0f, 1f)) * (0.6f + (0.4f * clamp(((*_cover).height), 0f, 1f))));\n}\nfn massAt(_p: ptr<function, vec3<f32>>, _reach: ptr<function, f32>, _found: ptr<function, Cover>) {\nvar _from_: vec3<f32>;\nvar _at: vec3<f32>;\nvar _within: vec3<f32>;\nvar _eased: vec3<f32>;\nvar _lean: vec2<f32>;\nvar _uv: vec2<f32>;\nvar _plan: vec4<f32>;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _range: f32;\nvar _height: f32;\nvar _much: f32;\nvar _deep: f32;\nvar _top: f32;\nvar _height1: f32;\nvar _much1: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nvar _phi4: bool;\nlet _e = (unnamed.uMassHeights[3u] <= 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_p)[1u] <= unnamed.uMassHeights[0u]);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = ((*_p)[1u] >= unnamed.uMassHeights[1u]);\n}\nif _phi1 {\nreturn;\n}\n_from_ = vec3<f32>(((*_p)[0u] - unnamed.uMassPlan[0u]), (*_p)[1u], ((*_p)[2u] - unnamed.uMassPlan[1u]));\n_at = (((vec3<f32>(_from_[0u], (_from_[1u] * 1.6f), _from_[2u]) / vec3(16000f)) * 16f) - vec3(0.5f));\n_within = fract(_at);\n_eased = (((floor(_at) + ((_within * _within) * (vec3(3f) - (_within * 2f)))) + vec3(0.5f)) / vec3(16f));\n_lean = textureSampleLevel(uShape_t, uShape_s, _eased, 2f).yz;\n_uv = ((_from_.xz + (((_lean - vec2(0.5f)) * 0.16f) * (unnamed.uMassHeights[1u] - unnamed.uMassHeights[0u]))) * unnamed.uMassPlan.zw);\nlet _e2 = (_uv[0u] <= 0f);\n_phi2 = _e2;\nif !(_e2) {\n_phi2 = (_uv[1u] <= 0f);\n}\nlet _e3 = _phi2;\n_phi3 = _e3;\nif !(_e3) {\n_phi3 = (_uv[0u] >= 1f);\n}\nlet _e4 = _phi3;\n_phi4 = _e4;\nif !(_e4) {\n_phi4 = (_uv[1u] >= 1f);\n}\nif _phi4 {\nreturn;\n}\nlet _e5 = _uv;\nlet _e6 = unnamed.uMassPlan[2u];\nlet _e7 = unnamed.uMassPlan[3u];\n_param = (*_reach);\n_param1 = max(_e6, _e7);\n_param2 = 512f;\nlet _e8 = levelOf((&_param), (&_param1), (&_param2));\n_plan = textureSampleLevel(uMasses_t, uMasses_s, _e5, _e8);\n_range = (unnamed.uMassHeights[1u] - unnamed.uMassHeights[0u]);\nif (_plan[0u] > 0f) {\n_height = (((*_p)[1u] - unnamed.uMassHeights[0u]) / max((_range * _plan[1u]), 1f));\nif (_height < 1f) {\n_much = ((_plan[0u] * smoothstep(0f, 0.03f, _height)) * (1f - pow(smoothstep(0.35f, 1f, _height), 1.8f)));\nif (_much > ((*_found).much)) {\n(*_found) = Cover(_much, _height, 2f, unnamed.uMassHeights[3u], 0.5f);\n}\n}\n}\nif (_plan[2u] > 0f) {\n_deep = (unnamed.uMassHeights[2u] * (0.1f + _plan[2u]));\n_top = ((unnamed.uMassHeights[0u] + (_range * _plan[3u])) - ((unnamed.uMassHeights[2u] * 0.08f) * (1f - _plan[2u])));\n_height1 = ((((*_p)[1u] - _top) + _deep) / _deep);\nif ((_height1 > 0f) && (_height1 < 1f)) {\n_param3 = _plan[2u];\n_param4 = 0f;\n_param5 = 0.45f;\nlet _e9 = ramp((&_param3), (&_param4), (&_param5));\n_much1 = ((_e9 * smoothstep(0f, 0.4f, _height1)) * (1f - smoothstep(0.85f, 1f, _height1)));\nif (_much1 > ((*_found).much)) {\n(*_found) = Cover(_much1, _height1, 3f, (unnamed.uMassHeights[3u] * 0.65f), 0.3f);\n}\n}\n}\nreturn;\n}\nfn layerAt(_i: ptr<function, i32>, _p: ptr<function, vec3<f32>>, _w: ptr<function, vec3<f32>>, _reach: ptr<function, f32>, _found: ptr<function, Cover>) {\nvar _layer: vec4<f32>;\nvar _look: vec4<f32>;\nvar _much: f32;\nvar _height: f32;\nvar _lod: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _plan: vec3<f32>;\nvar _region: f32;\nvar _need: f32;\nvar _grown: f32;\nvar _girth: f32;\nvar _here: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _lod1: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _cells: f32;\nvar _round_: f32;\nvar _here1: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;\nvar _phi: bool;\nvar _phi1: bool;\n_layer = (unnamed.uLayer[(*_i)]);\nlet _e = (_layer[2u] >= 1f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_p)[1u] <= _layer[0u]);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = ((*_p)[1u] >= _layer[1u]);\n}\nif _phi1 {\nreturn;\n}\n_look = (unnamed.uLayerLook[(*_i)]);\n_much = 0f;\n_height = 0f;\nif (_layer[3u] < 0.5f) {\n_param = (*_reach);\n_param1 = 0.000020833333f;\n_param2 = 512f;\nlet _e2 = levelOf((&_param), (&_param1), (&_param2));\n_lod = min(_e2, 2.5f);\n_plan = textureSampleLevel(uGround_t, uGround_s, ((*_w).xz * 0.000020833333f), _lod).xyz;\n_region = textureSampleLevel(uGround_t, uGround_s, (((*_w).xz * 0.0000052083333f) + vec2<f32>(0.37f, 0.71f)), 0f).z;\n_need = clamp((_layer[2u] + ((0.5f - _region) * _look[2u])), -1f, 0.995f);\n_grown = (0.3f + ((0.7f * _plan[1u]) * _plan[1u]));\n_height = (((*_p)[1u] - _layer[0u]) / ((_layer[1u] - _layer[0u]) * _grown));\nif (_height >= 1f) {\nreturn;\n}\n_girth = (smoothstep(0f, 0.06f, _height) * (1f - pow(smoothstep(0.3f, 1f, _height), 1.6f)));\n_here = (1f - ((1f - _need) * _girth));\nlet _e3 = _here;\nlet _e4 = _here;\nlet _e5 = _lod;\n_param3 = _plan[0u];\n_param4 = (_e3 - 0.12f);\n_param5 = ((_e4 + 0.4f) + (0.08f * _e5));\nlet _e6 = ramp((&_param3), (&_param4), (&_param5));\n_much = (_e6 * _look[3u]);\n} else {\n_param6 = (*_reach);\n_param7 = 0.000041666666f;\n_param8 = 512f;\nlet _e7 = levelOf((&_param6), (&_param7), (&_param8));\n_lod1 = min(_e7, 2.5f);\n_cells = textureSampleLevel(uGround_t, uGround_s, (((*_w).xz * 0.000041666666f) + vec2<f32>(0.13f, 0.29f)), _lod1).w;\n_height = (((*_p)[1u] - _layer[0u]) / (_layer[1u] - _layer[0u]));\n_round_ = clamp(((pow(max(_height, 0.0001f), 0.6f) * 2f) - 1f), -1f, 1f);\n_here1 = (1f - ((1f - _layer[2u]) * (1f - (_round_ * _round_))));\nlet _e8 = _here1;\nlet _e9 = _here1;\nlet _e10 = _lod1;\n_param9 = _cells;\n_param10 = (_e8 - 0.05f);\n_param11 = ((_e9 + 0.2f) + (0.08f * _e10));\nlet _e11 = ramp((&_param9), (&_param10), (&_param11));\n_much = _e11;\n}\nif (_much > ((*_found).much)) {\n(*_found) = Cover(_much, _height, select(1f, 0f, (_layer[3u] < 0.5f)), _look[0u], _look[1u]);\n}\nreturn;\n}\nfn cloudAt(_p: ptr<function, vec3<f32>>, _reach: ptr<function, f32>) -> Cover {\nvar _found: Cover;\nvar _w: vec3<f32>;\nvar _param: i32;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: f32;\nvar _param4: Cover;\nvar _param5: i32;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;\nvar _param8: f32;\nvar _param9: Cover;\nvar _param10: vec3<f32>;\nvar _param11: f32;\nvar _param12: Cover;\n_found = Cover(0f, 0f, 0f, 0f, 1f);\n_w = vec3<f32>(((*_p)[0u] + unnamed.uDrift[0u]), (*_p)[1u], ((*_p)[2u] + unnamed.uDrift[1u]));\n_param = 0i;\n_param1 = (*_p);\n_param2 = _w;\n_param3 = (*_reach);\n_param4 = _found;\nlayerAt((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\n_found = _param4;\n_param5 = 1i;\n_param6 = (*_p);\n_param7 = _w;\n_param8 = (*_reach);\n_param9 = _found;\nlayerAt((&_param5), (&_param6), (&_param7), (&_param8), (&_param9));\n_found = _param9;\n_param10 = (*_p);\n_param11 = (*_reach);\n_param12 = _found;\nmassAt((&_param10), (&_param11), (&_param12));\n_found = _param12;\nreturn _found;\n}\nfn takenAt(_p: ptr<function, vec3<f32>>, _reach: ptr<function, f32>) -> f32 {\nvar _cover: Cover;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _inside: f32;\nvar _param2: vec3<f32>;\nvar _param3: Cover;\nvar _param4: f32;\nvar _param5: f32;\n_param = (*_p);\n_param1 = (*_reach);\nlet _e = cloudAt((&_param), (&_param1));\n_cover = _e;\n_param2 = (*_p);\n_param3 = _cover;\n_param4 = (*_reach);\nlet _e1 = thickness((&_param2), (&_param3), (&_param4), (&_param5));\n_inside = _param5;\nreturn _e1;\n}\nfn depthToSun(_p: ptr<function, vec3<f32>>, _fine: ptr<function, f32>, _reach: ptr<function, f32>, _stride: ptr<function, f32>) -> f32 {\nvar _span: f32;\nvar _at: f32;\nvar _depth: f32;\nvar _k: i32;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _beyond: vec2<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _own: f32;\nvar _k1: i32;\nvar _param6: vec3<f32>;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\n_span = (25f / (*_fine));\n_at = 0f;\n_depth = 0f;\n_k = 0i;\nloop {\nif (_k < 4i) {\nlet _e = _span;\nlet _e1 = (*_reach);\n_param = ((*_p) + (unnamed.uSunDir * (_at + (_span * 0.5f))));\n_param1 = max((_e * 0.7f), _e1);\nlet _e2 = takenAt((&_param), (&_param1));\n_param2 = _e2;\n_param3 = (*_stride);\nlet _e3 = held_2((&_param2), (&_param3));\n_depth = (_depth + (_e3 * _span));\n_at = (_at + _span);\n_span = (_span * 2f);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_k = (_k + 1i);\n}\n}\n_param4 = ((*_p) + (unnamed.uSunDir * _at));\n_param5 = unnamed.uSunDir;\nlet _e4 = shadowAt((&_param4), (&_param5));\n_beyond = _e4;\nif (_beyond[1u] >= 1f) {\nreturn (_depth + _beyond[0u]);\n}\n_own = 0f;\n_k1 = 0i;\nloop {\nif (_k1 < 2i) {\nlet _e5 = _span;\nlet _e6 = (*_reach);\n_param6 = ((*_p) + (unnamed.uSunDir * (_at + (_span * 0.5f))));\n_param7 = max(_e5, _e6);\nlet _e7 = takenAt((&_param6), (&_param7));\n_param8 = _e7;\n_param9 = (*_stride);\nlet _e8 = held_2((&_param8), (&_param9));\n_own = (_own + (_e8 * _span));\n_at = (_at + _span);\n_span = (_span * 2f);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_k1 = (_k1 + 1i);\n}\n}\nreturn (_depth + mix(_own, _beyond[0u], _beyond[1u]));\n}\nfn gather(_p: ptr<function, vec3<f32>>, _t: ptr<function, f32>, _stride: ptr<function, f32>, _taken: ptr<function, f32>, _cover: ptr<function, Cover>, _reach: ptr<function, f32>, _lobes: ptr<function, vec4<f32>>) {\nvar _depth: f32;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _height: f32;\nvar _open: f32;\nvar _many: f32;\nvar _light: vec3<f32>;\nvar _lost: f32;\nvar _seen: f32;\n_param = (*_p);\n_param1 = ((*_cover).fine);\n_param2 = (*_reach);\n_param3 = (*_stride);\nlet _e = depthToSun((&_param), (&_param1), (&_param2), (&_param3));\n_depth = _e;\n_height = clamp(((*_cover).height), 0f, 1f);\n_open = exp((-(_depth) * 0.12f));\n_many = ((1f - exp((-(_depth) * 0.4f))) / (1f + (0.12f * min(_depth, 50f))));\n_light = (unnamed.uSunColor * ((dot((*_lobes), exp((vec4<f32>(1f, 0.5f, 0.25f, 0.125f) * -(_depth)))) * 12f) + (_many * 0.3f)));\n_light = (_light + (((unnamed.uSkyColor * (0.35f + (0.55f * _height))) + ((unnamed.uGroundColor * (1f - _height)) * 0.5f)) * (0.3f + (0.7f * _open))));\n_lost = (1f - exp((-((*_taken)) * (*_stride))));\n_seen = ((gThrough * _lost) * exp((-((*_t)) * unnamed.uReach[1u])));\ngLight = (gLight + (_light * _seen));\ngSeen = (gSeen + _seen);\ngThrough = (gThrough * (1f - _lost));\nreturn;\n}\nfn distanceOf(_k: ptr<function, f32>) -> f32 {\nreturn ((unnamed.uStride[0u] / unnamed.uStride[1u]) * (exp((unnamed.uStride[1u] * (*_k))) - 1f));\n}\nfn stepOf(_t: ptr<function, f32>) -> f32 {\nreturn (log((1f + (((*_t) * unnamed.uStride[1u]) / unnamed.uStride[0u]))) / unnamed.uStride[1u]);\n}\nfn lobe(_turn: ptr<function, f32>, _g: ptr<function, f32>) -> f32 {\nvar _below: f32;\n_below = max(((1f + ((*_g) * (*_g))) - ((2f * (*_g)) * (*_turn))), 0.0001f);\nreturn ((1f - ((*_g) * (*_g))) / ((12.566371f * _below) * sqrt(_below)));\n}\nfn lobesOf(_turn: ptr<function, f32>) -> vec4<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;\nvar _param12: f32;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\n_param = (*_turn);\n_param1 = -0.2f;\nlet _e = lobe((&_param), (&_param1));\n_param2 = (*_turn);\n_param3 = 0.75f;\nlet _e1 = lobe((&_param2), (&_param3));\n_param4 = (*_turn);\n_param5 = -0.1f;\nlet _e2 = lobe((&_param4), (&_param5));\n_param6 = (*_turn);\n_param7 = 0.4f;\nlet _e3 = lobe((&_param6), (&_param7));\n_param8 = (*_turn);\n_param9 = -0.05f;\nlet _e4 = lobe((&_param8), (&_param9));\n_param10 = (*_turn);\n_param11 = 0.2f;\nlet _e5 = lobe((&_param10), (&_param11));\n_param12 = (*_turn);\n_param13 = -0.025f;\nlet _e6 = lobe((&_param12), (&_param13));\n_param14 = (*_turn);\n_param15 = 0.1f;\nlet _e7 = lobe((&_param14), (&_param15));\nreturn (vec4<f32>(1f, 0.5f, 0.25f, 0.125f) * vec4<f32>(mix(_e, _e1, 0.6f), mix(_e2, _e3, 0.6f), mix(_e4, _e5, 0.6f), mix(_e6, _e7, 0.6f)));\n}\nfn between(_from: ptr<function, vec3<f32>>, _dir: ptr<function, vec3<f32>>, _low: ptr<function, vec3<f32>>, _high: ptr<function, vec3<f32>>) -> vec2<f32> {\nvar _safe: vec3<f32>;\nvar _local: f32;\nvar _local1: f32;\nvar _local2: f32;\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\nvar _near: vec3<f32>;\nvar _far: vec3<f32>;\nif (abs((*_dir)[0u]) < 0.000001f) {\n_local = 0.000001f;\n} else {\n_local = (*_dir)[0u];\n}\nlet _e = _local;\nif (abs((*_dir)[1u]) < 0.000001f) {\n_local1 = 0.000001f;\n} else {\n_local1 = (*_dir)[1u];\n}\nlet _e1 = _local1;\nif (abs((*_dir)[2u]) < 0.000001f) {\n_local2 = 0.000001f;\n} else {\n_local2 = (*_dir)[2u];\n}\n_safe = vec3<f32>(_e, _e1, _local2);\n_a = (((*_low) - (*_from)) / _safe);\n_b = (((*_high) - (*_from)) / _safe);\n_near = min(_a, _b);\n_far = max(_a, _b);\nreturn vec2<f32>(max(0f, max(_near[0u], max(_near[1u], _near[2u]))), min(unnamed.uReach[0u], min(_far[0u], min(_far[1u], _far[2u]))));\n}\nfn walk(_from: ptr<function, vec3<f32>>, _dir: ptr<function, vec3<f32>>) -> vec2<f32> {\nvar _span: vec2<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _marks: vec2<f32>;\nvar _lobes: vec4<f32>;\nvar _param4: f32;\nvar _k: f32;\nvar _param5: f32;\nvar _before: f32;\nvar _last: f32;\nvar _skipped: bool;\nvar _i: i32;\nvar _t: f32;\nvar _param6: f32;\nvar _stride: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _reach: f32;\nvar _p: vec3<f32>;\nvar _cover: Cover;\nvar _param9: vec3<f32>;\nvar _param10: f32;\nvar _taken: f32;\nvar _inside: f32;\nvar _param11: vec3<f32>;\nvar _param12: Cover;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\nvar _param16: f32;\nvar _skin: f32;\nvar _part: f32;\nvar _j: i32;\nvar _tj: f32;\nvar _pj: vec3<f32>;\nvar _rj: f32;\nvar _cj: Cover;\nvar _param17: vec3<f32>;\nvar _param18: f32;\nvar _lost: f32;\nvar _ignored: f32;\nvar _param19: vec3<f32>;\nvar _param20: Cover;\nvar _param21: f32;\nvar _param22: f32;\nvar _param23: f32;\nvar _param24: f32;\nvar _param25: vec3<f32>;\nvar _param26: f32;\nvar _param27: f32;\nvar _param28: f32;\nvar _param29: Cover;\nvar _param30: f32;\nvar _param31: vec4<f32>;\nvar _param32: vec3<f32>;\nvar _param33: f32;\nvar _param34: f32;\nvar _param35: f32;\nvar _param36: Cover;\nvar _param37: f32;\nvar _param38: vec4<f32>;\ngThrough = 1f;\ngSeen = 0f;\ngLight = vec3<f32>(0f, 0f, 0f);\nlet _e = unnamed.uHeights[0u];\nlet _e1 = unnamed.uHeights[1u];\n_param = (*_from);\n_param1 = (*_dir);\n_param2 = vec3<f32>(-10000000f, _e, -10000000f);\n_param3 = vec3<f32>(10000000f, _e1, 10000000f);\nlet _e2 = between((&_param), (&_param1), (&_param2), (&_param3));\n_span = _e2;\n_marks = vec2(unnamed.uReach[0u]);\nif (_span[1u] <= _span[0u]) {\nreturn _marks;\n}\n_param4 = dot((*_dir), unnamed.uSunDir);\nlet _e3 = lobesOf((&_param4));\n_lobes = _e3;\n_param5 = _span[0u];\nlet _e4 = stepOf((&_param5));\n_k = (ceil((_e4 - 0.5f)) + 0.5f);\n_before = -1f;\n_last = _span[0u];\n_skipped = false;\n_i = 0i;\nloop {\nif (_i < 512i) {\n_param6 = _k;\nlet _e5 = distanceOf((&_param6));\n_t = _e5;\nif ((_t >= _span[1u]) || (gThrough < 0.015f)) {\nbreak;\n}\n_param7 = (_k + 0.5f);\nlet _e6 = distanceOf((&_param7));\n_param8 = (_k - 0.5f);\nlet _e7 = distanceOf((&_param8));\n_stride = (_e6 - _e7);\n_reach = max((_t * unnamed.uReach[2u]), (_stride * 0.5f));\n_p = ((*_from) + ((*_dir) * _t));\n_param9 = _p;\n_param10 = _reach;\nlet _e8 = cloudAt((&_param9), (&_param10));\n_cover = _e8;\nif (_cover.much <= 0f) {\n_before = -1f;\n_last = _t;\n_skipped = true;\n_k = (_k + 2f);\ncontinue;\n}\nif _skipped {\n_skipped = false;\n_k = (_k - 1f);\ncontinue;\n}\n_param11 = _p;\n_param12 = _cover;\n_param13 = _reach;\nlet _e9 = thickness((&_param11), (&_param12), (&_param13), (&_param14));\n_inside = _param14;\n_param15 = _e9;\n_param16 = _stride;\nlet _e10 = held_2((&_param15), (&_param16));\n_taken = _e10;\nif ((_inside > 0f) && (_before <= 0f)) {\n_skin = (_last + ((_t - _last) * clamp((-(_before) / max((_inside - _before), 0.0001f)), 0f, 1f)));\n_part = (((_t + (_stride * 0.5f)) - _skin) / 3f);\n_marks[0u] = min(_marks[0u], _skin);\n_j = 0i;\nloop {\nif (_j < 3i) {\n_tj = (_skin + ((f32(_j) + 0.5f) * _part));\n_pj = ((*_from) + ((*_dir) * _tj));\n_rj = max((_tj * unnamed.uReach[2u]), (_part * 0.5f));\n_param17 = _pj;\n_param18 = _rj;\nlet _e11 = cloudAt((&_param17), (&_param18));\n_cj = _e11;\n_param19 = _pj;\n_param20 = _cj;\n_param21 = _rj;\nlet _e12 = thickness((&_param19), (&_param20), (&_param21), (&_param22));\n_ignored = _param22;\n_param23 = _e12;\n_param24 = _part;\nlet _e13 = held_2((&_param23), (&_param24));\n_lost = _e13;\nif (_lost > 0.00001f) {\n_param25 = _pj;\n_param26 = _tj;\n_param27 = _part;\n_param28 = _lost;\n_param29 = _cj;\n_param30 = _rj;\n_param31 = _lobes;\ngather((&_param25), (&_param26), (&_param27), (&_param28), (&_param29), (&_param30), (&_param31));\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_j = (_j + 1i);\n}\n}\n} else {\nif (_taken > 0.00001f) {\n_marks[0u] = min(_marks[0u], _t);\n_param32 = _p;\n_param33 = _t;\n_param34 = _stride;\n_param35 = _taken;\n_param36 = _cover;\n_param37 = _reach;\n_param38 = _lobes;\ngather((&_param32), (&_param33), (&_param34), (&_param35), (&_param36), (&_param37), (&_param38));\n}\n}\nif ((_marks[1u] >= unnamed.uReach[0u]) && (gThrough < 0.5f)) {\n_marks[1u] = _t;\n}\n_before = _inside;\n_last = _t;\n_k = (_k + 1f);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nif (_marks[0u] < unnamed.uReach[0u]) {\n_marks[1u] = min(_marks[1u], _last);\n}\nreturn _marks;\n}\nfn main_1() {\nvar _at: vec2<f32>;\nvar _dir: vec3<f32>;\nvar _marks: vec2<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\n_at = ((vUv_1 * 2f) - vec2(1f));\n_dir = normalize((((unnamed.uAcross * _at[0u]) + (unnamed.uUpward * _at[1u])) + unnamed.uAhead));\n_param = unnamed.uEye;\n_param1 = _dir;\nlet _e = walk((&_param), (&_param1));\n_marks = _e;\nlet _e1 = gLight;\noutColor = vec4<f32>(_e1.x, _e1.y, _e1.z, gSeen);\nlet _e2 = (_marks / vec2(1000f));\noutMarks = vec4<f32>(_e2.x, _e2.y, 0f, 1f);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> FragmentOutput {\nvUv_1 = vUv;\nmain_1();\nreturn FragmentOutput(outColor, outMarks);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const CLOUDS_BINDINGS = {
  "CLOUD_DRAW_FRAG": {
    "uniforms": 1,
    "uniformSize": 112,
    "fields": {
      "uEye": {
        "offset": 0,
        "size": 12,
        "type": "vec3"
      },
      "uAcross": {
        "offset": 16,
        "size": 12,
        "type": "vec3"
      },
      "uUpward": {
        "offset": 32,
        "size": 12,
        "type": "vec3"
      },
      "uAhead": {
        "offset": 48,
        "size": 12,
        "type": "vec3"
      },
      "uDepth": {
        "offset": 64,
        "size": 12,
        "type": "vec3"
      },
      "uFlip": {
        "offset": 76,
        "size": 4,
        "type": "float"
      },
      "uPictureSize": {
        "offset": 80,
        "size": 16,
        "type": "vec4"
      },
      "uFar": {
        "offset": 96,
        "size": 4,
        "type": "float"
      },
      "uOutputTransform": {
        "offset": 100,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 104,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uSceneDepth": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      },
      "uPicture": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      },
      "uMarks": {
        "texture": 36,
        "sampler": 37,
        "type": "sampler2D"
      }
    }
  },
  "CLOUD_SHADE_FRAG": {
    "uniforms": 1,
    "uniformSize": 160,
    "fields": {
      "uEye": {
        "offset": 0,
        "size": 12,
        "type": "vec3"
      },
      "uAcross": {
        "offset": 16,
        "size": 12,
        "type": "vec3"
      },
      "uUpward": {
        "offset": 32,
        "size": 12,
        "type": "vec3"
      },
      "uAhead": {
        "offset": 48,
        "size": 12,
        "type": "vec3"
      },
      "uDepth": {
        "offset": 64,
        "size": 12,
        "type": "vec3"
      },
      "uFlip": {
        "offset": 76,
        "size": 4,
        "type": "float"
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
      "uSkyColor": {
        "offset": 112,
        "size": 12,
        "type": "vec3"
      },
      "uFar": {
        "offset": 124,
        "size": 4,
        "type": "float"
      },
      "uOutputTransform": {
        "offset": 128,
        "size": 4,
        "type": "int"
      },
      "uShadowPlan": {
        "offset": 144,
        "size": 16,
        "type": "vec4"
      }
    },
    "textures": {
      "uSceneDepth": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      },
      "uShadow": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      }
    }
  },
  "CLOUD_SHADOW_FRAG": {
    "uniforms": 1,
    "uniformSize": 176,
    "fields": {
      "uSunDir": {
        "offset": 0,
        "size": 12,
        "type": "vec3"
      },
      "uShadowPlan": {
        "offset": 16,
        "size": 16,
        "type": "vec4"
      },
      "uHeights": {
        "offset": 32,
        "size": 8,
        "type": "vec2"
      },
      "uLayer": {
        "offset": 48,
        "size": 32,
        "type": "vec4",
        "length": 2,
        "stride": 16
      },
      "uLayerLook": {
        "offset": 80,
        "size": 32,
        "type": "vec4",
        "length": 2,
        "stride": 16
      },
      "uMassPlan": {
        "offset": 112,
        "size": 16,
        "type": "vec4"
      },
      "uMassHeights": {
        "offset": 128,
        "size": 16,
        "type": "vec4"
      },
      "uDrift": {
        "offset": 144,
        "size": 16,
        "type": "vec4"
      },
      "uLean": {
        "offset": 160,
        "size": 8,
        "type": "vec2"
      }
    },
    "textures": {
      "uShape": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler3D"
      },
      "uDetail": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler3D"
      },
      "uGround": {
        "texture": 36,
        "sampler": 37,
        "type": "sampler2D"
      },
      "uMasses": {
        "texture": 38,
        "sampler": 39,
        "type": "sampler2D"
      }
    }
  },
  "CLOUD_WALK_FRAG": {
    "uniforms": 1,
    "uniformSize": 320,
    "fields": {
      "uEye": {
        "offset": 0,
        "size": 12,
        "type": "vec3"
      },
      "uAcross": {
        "offset": 16,
        "size": 12,
        "type": "vec3"
      },
      "uUpward": {
        "offset": 32,
        "size": 12,
        "type": "vec3"
      },
      "uAhead": {
        "offset": 48,
        "size": 12,
        "type": "vec3"
      },
      "uLayer": {
        "offset": 64,
        "size": 32,
        "type": "vec4",
        "length": 2,
        "stride": 16
      },
      "uLayerLook": {
        "offset": 96,
        "size": 32,
        "type": "vec4",
        "length": 2,
        "stride": 16
      },
      "uMassPlan": {
        "offset": 128,
        "size": 16,
        "type": "vec4"
      },
      "uMassHeights": {
        "offset": 144,
        "size": 16,
        "type": "vec4"
      },
      "uDrift": {
        "offset": 160,
        "size": 16,
        "type": "vec4"
      },
      "uLean": {
        "offset": 176,
        "size": 8,
        "type": "vec2"
      },
      "uShadowPlan": {
        "offset": 192,
        "size": 16,
        "type": "vec4"
      },
      "uStride": {
        "offset": 208,
        "size": 8,
        "type": "vec2"
      },
      "uReach": {
        "offset": 224,
        "size": 12,
        "type": "vec3"
      },
      "uSunDir": {
        "offset": 240,
        "size": 12,
        "type": "vec3"
      },
      "uSunColor": {
        "offset": 256,
        "size": 12,
        "type": "vec3"
      },
      "uSkyColor": {
        "offset": 272,
        "size": 12,
        "type": "vec3"
      },
      "uGroundColor": {
        "offset": 288,
        "size": 12,
        "type": "vec3"
      },
      "uHeights": {
        "offset": 304,
        "size": 8,
        "type": "vec2"
      }
    },
    "textures": {
      "uShape": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler3D"
      },
      "uDetail": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler3D"
      },
      "uGround": {
        "texture": 36,
        "sampler": 37,
        "type": "sampler2D"
      },
      "uMasses": {
        "texture": 38,
        "sampler": 39,
        "type": "sampler2D"
      },
      "uShadow": {
        "texture": 40,
        "sampler": 41,
        "type": "sampler2D"
      }
    }
  }
} as const;
