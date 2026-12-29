/*
 * Generated from ../sky.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const SKY_FRAG_WGSL = "struct Uniforms {\nuInvViewProj: mat4x4<f32>,\nuCameraPos: vec3<f32>,\nuTopColor: vec3<f32>,\nuHorizonColor: vec3<f32>,\nuDeepColor: vec3<f32>,\nuSunDir: vec3<f32>,\nuSunColor: vec3<f32>,\nuSunDiscExponent: f32,\nuMoonDir: vec3<f32>,\nuMoonColor: vec3<f32>,\nuMoonAngularRadius: f32,\nuMoonPhase: f32,\nuNightFactor: f32,\nuCloudOffset: vec2<f32>,\nuCloudAmount: f32,\nuFogColor: vec3<f32>,\nuFogMedium: vec4<f32>,\nuFogRange: vec4<f32>,\nuUnderwaterColor: vec3<f32>,\nuUnderwater: vec4<f32>,\nuUnderwaterRise: vec4<f32>,\nuFogLayer2_: vec4<f32>,\nuFogGlow: vec4<f32>,\nuFogGlowDir: vec4<f32>,\nuUnderwaterWindow: f32,\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vNdc_1: vec2<f32>;\nvar<private> outColor: vec4<f32>;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);\n}\nreturn ((*_dist) * clamp(((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]) / max(((*_pointY) - unnamed.uFogMedium[2u]), 0.001f)), 0f, 1f));\n}\nfn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));\n_wet = (_e * _e1);\nif (unnamed.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}\nfn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed.uUnderwater[0u];\n}\nreturn clamp((unnamed.uUnderwater[0u] - (unnamed.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}\nfn underwater(_col: ptr<function, vec3<f32>>, _dir: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _under: f32;\nvar _param: f32;\nvar _waterLight: f32;\nvar _water: vec3<f32>;\nvar _edge: f32;\nvar _seen: f32;\nvar _way: f32;\nvar _above: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;\n_param = (*_dir)[1u];\nlet _e = inWater((&_param));\n_under = _e;\nif (unnamed.uUnderwaterRise[3u] < 0f) {\n_waterLight = mix(0.62f, 1.08f, clamp((((*_dir)[1u] * 0.5f) + 0.5f), 0f, 1f));\nreturn mix((*_col), (unnamed.uUnderwaterColor * _waterLight), vec3(_under));\n}\nif (_under <= 0f) {\nreturn (*_col);\n}\n_water = (unnamed.uUnderwaterColor * exp((unnamed.uUnderwaterRise.xyz * (*_dir)[1u])));\nif (unnamed.uFogGlowDir[3u] < 0f) {\n_water = (_water + (unnamed.uFogGlow.xyz * pow(clamp(dot((*_dir), unnamed.uFogGlowDir.xyz), 0f, 1f), unnamed.uFogGlow[3u])));\n}\nif (unnamed.uUnderwaterWindow > 0f) {\n_edge = sqrt((1f - (1f / (unnamed.uUnderwaterWindow * unnamed.uUnderwaterWindow))));\n_seen = smoothstep((_edge - 0.02f), (_edge + 0.02f), (*_dir)[1u]);\n_way = (max((unnamed.uFogRange[3u] - unnamed.uFogMedium[2u]), 0f) / max((*_dir)[1u], 0.05f));\nlet _e1 = (*_col);\nlet _e2 = unnamed.uUnderwater;\nlet _e3 = _way;\nlet _e4 = _water;\n_param1 = _way;\n_param2 = unnamed.uFogRange[3u];\nlet _e5 = waterFog((&_param1), (&_param2));\n_above = mix((_e1 * exp((-(_e2.yzw) * _e3))), _e4, vec3(_e5));\n_water = mix(_water, _above, vec3(_seen));\n}\nreturn mix((*_col), _water, vec3(_under));\n}\nfn hash21(_p: ptr<function, vec2<f32>>) -> f32 {\nreturn fract((sin(dot((*_p), vec2<f32>(127.1f, 311.7f))) * 43758.547f));\n}\nfn valueNoise(_p: ptr<function, vec2<f32>>) -> f32 {\nvar _i: vec2<f32>;\nvar _f: vec2<f32>;\nvar _u: vec2<f32>;\nvar _a: f32;\nvar _param: vec2<f32>;\nvar _b: f32;\nvar _param1: vec2<f32>;\nvar _c: f32;\nvar _param2: vec2<f32>;\nvar _d: f32;\nvar _param3: vec2<f32>;\n_i = floor((*_p));\n_f = fract((*_p));\n_u = ((_f * _f) * (vec2(3f) - (_f * 2f)));\n_param = _i;\nlet _e = hash21((&_param));\n_a = _e;\n_param1 = (_i + vec2<f32>(1f, 0f));\nlet _e1 = hash21((&_param1));\n_b = _e1;\n_param2 = (_i + vec2<f32>(0f, 1f));\nlet _e2 = hash21((&_param2));\n_c = _e2;\n_param3 = (_i + vec2<f32>(1f, 1f));\nlet _e3 = hash21((&_param3));\n_d = _e3;\nreturn mix(mix(_a, _b, _u[0u]), mix(_c, _d, _u[0u]), _u[1u]);\n}\nfn fbm(_p: ptr<function, vec2<f32>>) -> f32 {\nvar _v: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;\n_param = (*_p);\nlet _e = valueNoise((&_param));\n_v = (_e * 0.5f);\n_param1 = ((*_p) * 2.03f);\nlet _e1 = valueNoise((&_param1));\n_v = (_v + (_e1 * 0.3f));\n_param2 = ((*_p) * 4.01f);\nlet _e2 = valueNoise((&_param2));\n_v = (_v + (_e2 * 0.2f));\nreturn _v;\n}\nfn cloudCover(_dir: ptr<function, vec3<f32>>) -> f32 {\nvar _uv: vec2<f32>;\nvar _band: f32;\nvar _param: vec2<f32>;\n_uv = ((((*_dir).xz / vec2(max((*_dir)[1u], 0.16f))) * 0.09f) + (unnamed.uCloudOffset * 0.012f));\n_param = _uv;\nlet _e = fbm((&_param));\n_band = smoothstep(0.46f, 0.6f, _e);\nreturn (((_band * smoothstep(0.02f, 0.3f, (*_dir)[1u])) * 0.8f) * unnamed.uCloudAmount);\n}\nfn starLight(_dir: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _p: vec2<f32>;\nvar _cell: vec2<f32>;\nvar _h: f32;\nvar _param: vec2<f32>;\nvar _jitter: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;\nvar _d: f32;\nvar _star: f32;\nif (unnamed.uNightFactor <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_p = (((*_dir).xz / vec2((1f + (*_dir)[1u]))) * 26f);\n_cell = floor(_p);\n_param = _cell;\nlet _e = hash21((&_param));\n_h = _e;\nif (_h <= 0.93f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param1 = (_cell + vec2(17.3f));\nlet _e1 = hash21((&_param1));\n_param2 = (_cell + vec2(41.7f));\nlet _e2 = hash21((&_param2));\n_jitter = vec2<f32>(_e1, _e2);\n_d = length((fract(_p) - _jitter));\n_star = ((1f - smoothstep(0f, 0.1f, _d)) * (0.4f + (_h * 0.6f)));\nreturn (((vec3<f32>(0.86f, 0.91f, 1f) * _star) * unnamed.uNightFactor) * smoothstep(0.03f, 0.3f, (*_dir)[1u]));\n}\nfn moonLight(_dir: ptr<function, vec3<f32>>, _aboveHorizon: ptr<function, f32>) -> vec3<f32> {\nvar _col: vec3<f32>;\nvar _moonReference: vec3<f32>;\nvar _moonRight: vec3<f32>;\nvar _moonUp: vec3<f32>;\nvar _moonRadius: f32;\nvar _moonUv: vec2<f32>;\nvar _moonRadiusSq: f32;\nvar _moonFacing: f32;\nvar _moonDisc: f32;\nvar _sphereZ: f32;\nvar _surfaceNormal: vec3<f32>;\nvar _phaseAngle: f32;\nvar _phaseLight: vec3<f32>;\nvar _phaseShade: f32;\nvar _maria: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _albedo: f32;\nvar _limb: f32;\nvar _earthshine: f32;\nvar _lunarLight: f32;\nvar _phaseIllumination: f32;\nvar _moonHalo: f32;\n_col = vec3<f32>(0f, 0f, 0f);\n_moonReference = select(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3((abs(unnamed.uMoonDir[1u]) < 0.98f)));\n_moonRight = normalize(cross(_moonReference, unnamed.uMoonDir));\n_moonUp = cross(unnamed.uMoonDir, _moonRight);\n_moonRadius = clamp(unnamed.uMoonAngularRadius, 0.001f, 0.5f);\n_moonUv = (vec2<f32>(dot((*_dir), _moonRight), dot((*_dir), _moonUp)) / vec2(_moonRadius));\n_moonRadiusSq = dot(_moonUv, _moonUv);\n_moonFacing = step(0f, dot((*_dir), unnamed.uMoonDir));\n_moonDisc = ((1f - smoothstep(0.9f, 1f, _moonRadiusSq)) * _moonFacing);\nif (_moonDisc > 0f) {\n_sphereZ = sqrt(max((1f - _moonRadiusSq), 0f));\nlet _e = _moonUv;\n_surfaceNormal = normalize(vec3<f32>(_e.x, _e.y, _sphereZ));\n_phaseAngle = (unnamed.uMoonPhase * 6.2831855f);\n_phaseLight = vec3<f32>(sin(_phaseAngle), 0f, -(cos(_phaseAngle)));\n_phaseShade = max(dot(_surfaceNormal, _phaseLight), 0f);\n_param = ((_moonUv * 3.2f) + vec2<f32>(4.7f, 9.1f));\nlet _e1 = valueNoise((&_param));\n_param1 = ((_moonUv * 9.3f) - vec2<f32>(7.4f, 2.6f));\nlet _e2 = valueNoise((&_param1));\n_maria = ((_e1 * 0.68f) + (_e2 * 0.32f));\n_albedo = mix(0.56f, 1.02f, _maria);\n_limb = mix(0.72f, 1f, _sphereZ);\n_earthshine = 0.035f;\n_lunarLight = (_earthshine + ((1f - _earthshine) * _phaseShade));\n_col = (_col + (((((((unnamed.uMoonColor * _albedo) * _limb) * _lunarLight) * _moonDisc) * 1.35f) * unnamed.uNightFactor) * (*_aboveHorizon)));\n}\n_phaseIllumination = (0.5f - (cos((unnamed.uMoonPhase * 6.2831855f)) * 0.5f));\n_moonHalo = ((1f - smoothstep(1f, 3f, length(_moonUv))) * _moonFacing);\n_col = (_col + (((((unnamed.uMoonColor * _moonHalo) * 0.08f) * _phaseIllumination) * unnamed.uNightFactor) * (*_aboveHorizon)));\nreturn _col;\n}\nfn outOfWater(_dir: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _under: f32;\nvar _param: f32;\nvar _across: f32;\nvar _bent: f32;\nvar _gone: vec3<f32>;\nvar _phi: bool;\n_param = (*_dir)[1u];\nlet _e = inWater((&_param));\n_under = _e;\nlet _e1 = ((unnamed.uUnderwaterWindow <= 0f) || (_under <= 0f));\n_phi = _e1;\nif !(_e1) {\n_phi = ((*_dir)[1u] <= 0f);\n}\nif _phi {\nreturn (*_dir);\n}\n_across = length((*_dir).xz);\n_bent = min((_across * unnamed.uUnderwaterWindow), 1f);\nlet _e2 = (((*_dir).xz / vec2(max(_across, 0.0001f))) * _bent);\n_gone = vec3<f32>(_e2.x, _e2.y, sqrt(max((1f - (_bent * _bent)), 0f)));\nreturn normalize(mix((*_dir), _gone, vec3(_under)));\n}\nfn main_1() {\nvar _world: vec4<f32>;\nvar _look: vec3<f32>;\nvar _dir: vec3<f32>;\nvar _param: vec3<f32>;\nvar _t: f32;\nvar _col: vec3<f32>;\nvar _local: vec3<f32>;\nvar _aboveHorizon: f32;\nvar _sunset: f32;\nvar _ember: vec3<f32>;\nvar _s: f32;\nvar _discColor: vec3<f32>;\nvar _sunBearing: vec2<f32>;\nvar _viewBearing: vec2<f32>;\nvar _toward: f32;\nvar _fromHorizon: f32;\nvar _local1: f32;\nvar _band: f32;\nvar _away: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;\nvar _param3: vec3<f32>;\nvar _cloudCol: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;\nvar _phi: bool;\nlet _e = vNdc_1;\n_world = (unnamed.uInvViewProj * vec4<f32>(_e.x, _e.y, 1f, 1f));\n_look = normalize(((_world.xyz / vec3(_world[3u])) - unnamed.uCameraPos));\n_param = _look;\nlet _e1 = outOfWater((&_param));\n_dir = _e1;\n_t = _dir[1u];\nif (_t >= 0f) {\n_local = mix(unnamed.uHorizonColor, unnamed.uTopColor, vec3(pow(min(_t, 1f), 0.55f)));\n} else {\n_local = mix(unnamed.uHorizonColor, unnamed.uDeepColor, vec3(min((-(_t) * 1.8f), 1f)));\n}\n_col = _local;\n_aboveHorizon = smoothstep(-0.04f, 0.06f, _dir[1u]);\n_sunset = ((1f - smoothstep(-0.03f, 0.3f, unnamed.uSunDir[1u])) * smoothstep(-0.35f, -0.05f, unnamed.uSunDir[1u]));\n_ember = vec3<f32>(1f, 0.36f, 0.13f);\n_s = max(dot(_dir, unnamed.uSunDir), 0f);\n_discColor = mix(unnamed.uSunColor, (unnamed.uSunColor * _ember), vec3((_sunset * 0.85f)));\n_col = (_col + ((_discColor * ((pow(_s, unnamed.uSunDiscExponent) * 1.2f) + (pow(_s, max((unnamed.uSunDiscExponent / 75f), 1f)) * 0.12f))) * _aboveHorizon));\n_sunBearing = normalize((unnamed.uSunDir.xz + vec2<f32>(0.00001f, 0.00001f)));\n_viewBearing = normalize((_dir.xz + vec2<f32>(0.00001f, 0.00001f)));\n_toward = max(dot(_viewBearing, _sunBearing), 0f);\nif (_dir[1u] >= 0f) {\n_local1 = _dir[1u];\n} else {\n_local1 = (-(_dir[1u]) * 3f);\n}\n_fromHorizon = _local1;\n_band = pow((1f - min((_fromHorizon * 2.2f), 1f)), 2.6f);\n_col = (_col + (((_ember * _sunset) * _band) * (0.18f + (0.75f * pow(_toward, 2.2f)))));\n_away = max(-(dot(_viewBearing, _sunBearing)), 0f);\n_col = (_col + ((((vec3<f32>(0.42f, 0.28f, 0.45f) * _sunset) * _band) * _away) * 0.22f));\n_param1 = _dir;\n_param2 = _aboveHorizon;\nlet _e2 = moonLight((&_param1), (&_param2));\n_col = (_col + _e2);\nif (_dir[1u] > 0f) {\n_param3 = _dir;\nlet _e3 = starLight((&_param3));\n_col = (_col + _e3);\nlet _e4 = (_dir[1u] > 0.02f);\n_phi = _e4;\nif _e4 {\n_phi = (unnamed.uCloudAmount > 0f);\n}\nif _phi {\n_cloudCol = (mix(unnamed.uHorizonColor, vec3<f32>(1f, 1f, 1f), vec3(0.45f)) * mix(1f, 0.32f, unnamed.uNightFactor));\nlet _e5 = _col;\nlet _e6 = _cloudCol;\n_param4 = _dir;\nlet _e7 = cloudCover((&_param4));\n_col = mix(_e5, _e6, vec3(_e7));\n}\n}\n_param5 = _col;\n_param6 = _look;\nlet _e8 = underwater((&_param5), (&_param6));\n_col = _e8;\n_param7 = _col;\nlet _e9 = applyOutputTransform((&_param7));\noutColor = vec4<f32>(_e9.x, _e9.y, _e9.z, 1f);\nreturn;\n}\n@fragment \nfn main(@location(0) vNdc: vec2<f32>) -> @location(0) vec4<f32> {\nvNdc_1 = vNdc;\nmain_1();\nreturn outColor;\n}\n";

export const SKY_VERT_WGSL = "struct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec2<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\nvar<private> vNdc: vec2<f32>;\nvar<private> gl_VertexIndex_1: i32;\nvar<private> unnamed: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nfn main_1() {\nvar _indexable: array<vec2<f32>, 3>;\nlet _e = gl_VertexIndex_1;\n_indexable = array<vec2<f32>, 3>(vec2<f32>(-1f, -1f), vec2<f32>(3f, -1f), vec2<f32>(-1f, 3f));\nvNdc = _indexable[_e];\nlet _e1 = vNdc;\nunnamed.gl_Position = vec4<f32>(_e1.x, _e1.y, 0f, 1f);\nreturn;\n}\n@vertex \nfn main(@builtin(vertex_index) gl_VertexIndex: u32) -> VertexOutput {\ngl_VertexIndex_1 = i32(gl_VertexIndex);\nmain_1();\nunnamed.gl_Position.y = -(unnamed.gl_Position.y);\nreturn VertexOutput(vNdc, unnamed.gl_Position);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const SKY_BINDINGS = {
  "SKY_FRAG": {
    "uniforms": 1,
    "uniformSize": 384,
    "fields": {
      "uInvViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uCameraPos": {
        "offset": 64,
        "size": 12,
        "type": "vec3"
      },
      "uTopColor": {
        "offset": 80,
        "size": 12,
        "type": "vec3"
      },
      "uHorizonColor": {
        "offset": 96,
        "size": 12,
        "type": "vec3"
      },
      "uDeepColor": {
        "offset": 112,
        "size": 12,
        "type": "vec3"
      },
      "uSunDir": {
        "offset": 128,
        "size": 12,
        "type": "vec3"
      },
      "uSunColor": {
        "offset": 144,
        "size": 12,
        "type": "vec3"
      },
      "uSunDiscExponent": {
        "offset": 156,
        "size": 4,
        "type": "float"
      },
      "uMoonDir": {
        "offset": 160,
        "size": 12,
        "type": "vec3"
      },
      "uMoonColor": {
        "offset": 176,
        "size": 12,
        "type": "vec3"
      },
      "uMoonAngularRadius": {
        "offset": 188,
        "size": 4,
        "type": "float"
      },
      "uMoonPhase": {
        "offset": 192,
        "size": 4,
        "type": "float"
      },
      "uNightFactor": {
        "offset": 196,
        "size": 4,
        "type": "float"
      },
      "uCloudOffset": {
        "offset": 200,
        "size": 8,
        "type": "vec2"
      },
      "uCloudAmount": {
        "offset": 208,
        "size": 4,
        "type": "float"
      },
      "uFogColor": {
        "offset": 224,
        "size": 12,
        "type": "vec3"
      },
      "uFogMedium": {
        "offset": 240,
        "size": 16,
        "type": "vec4"
      },
      "uFogRange": {
        "offset": 256,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterColor": {
        "offset": 272,
        "size": 12,
        "type": "vec3"
      },
      "uUnderwater": {
        "offset": 288,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterRise": {
        "offset": 304,
        "size": 16,
        "type": "vec4"
      },
      "uFogLayer2": {
        "offset": 320,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlow": {
        "offset": 336,
        "size": 16,
        "type": "vec4"
      },
      "uFogGlowDir": {
        "offset": 352,
        "size": 16,
        "type": "vec4"
      },
      "uUnderwaterWindow": {
        "offset": 368,
        "size": 4,
        "type": "float"
      },
      "uOutputTransform": {
        "offset": 372,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 376,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {}
  },
  "SKY_VERT": {
    "uniforms": null,
    "textures": {}
  }
} as const;
