/*
 * Generated from ../flat/index.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

import { storedShader, type ShaderStore } from '../storedShaders.ts';

/** The permutations below, every line of them once. See `scripts/wgsl/compact.mjs`. */
const STORE: ShaderStore = {"texts":["struct MaterialUniforms {\n    uSeeThrough: vec4<f32>,\n    uRefractTint: vec4<f32>,\n    uGlassTint: vec4<f32>,\n    uMaterialFlags: vec4<i32>,\n    uCutout: vec4<f32>,\n    uAmbientSH: array<vec4<f32>, 7>,\n    uNormalStrength: f32,\n    uOrmScale: vec3<f32>,\n    uEnvironmentDials: vec4<f32>,\n    uEnvironmentMixing: vec4<f32>,\n    uEmissiveScale: vec3<f32>,\n    uEmission: vec3<f32>,\n    uOpacity: f32,\n    uWriteMode: vec3<f32>,\n    uLightingEnabled: i32,\n    uFogEnabled: i32,\n    uGrain: f32,\n    uRelief: vec2<f32>,\n    uTextureRelief: f32,\n    uOutputTransform: i32,\n    uOutputExposure: f32,\n    uModelParams: array<vec4<f32>, 2>,\n    uOverlay: array<vec4<f32>, 15>,\n    uWorldUv: vec4<f32>,\n    uLayers: array<vec4<f32>, 4>,\n    uLayerLooks: array<vec4<f32>, 15>,\n    uDetail: array<vec4<f32>, 33>,\n    uEmissiveFlow: array<vec4<f32>, 2>,\n    uIridescence: array<vec4<f32>, 36>,\n    uBaseDecals: array<vec4<f32>, 33>,\n    uDecalReceiver: vec4<f32>,\n    uReliefMap: array<vec4<f32>, 2>,\n    uMirror: array<vec4<f32>, 2>,\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","struct FragmentOutput {\n    @location(1) member: vec4<f32>,\n    @location(2) member_1: vec4<f32>,\n    @location(0) member_2: vec4<f32>,\n}","@id(6) override MODEL_ANISOTROPIC: bool = false;\n@id(7) override MODEL_HAIR: bool = false;\n@id(8) override MODEL_SKIN: bool = false;\n@id(9) override MODEL_EYE: bool = false;\n@id(15) override MODEL_FINISH: bool = false;\n@id(11) override SKIN_DIFFUSE: bool = false;\n@id(12) override SKIN_ALBEDO: bool = false;\n@id(14) override PHYSICAL_SPECULAR: bool = true;\n@id(10) override SKIN_SCREEN: bool = false;\n@id(13) override MODEL_LIGHTMAP: bool = false;\n@id(22) override LAYER_LOOKS: bool = true;\n@id(20) override WORLD_UVS: bool = true;\n@id(32) override SURFACE_RELIEF: bool = true;\n@id(33) override SURFACE_MIRROR: bool = true;\n@id(34) override WEATHER: bool = true;\n@id(21) override LAYERED: bool = true;\n@id(16) override MODEL_CUSTOM: bool = false;\n@id(24) override EMISSIVE_FLOW: bool = true;\n@id(27) override SURFACE_CUTS: bool = true;\n@id(3) override SURFACE_EFFECTS: bool = true;\n@id(17) override SURFACE_OVERLAY: bool = true;\n@id(28) override SURFACE_GLASS: bool = true;\n@id(23) override SURFACE_DETAIL: bool = true;\n@id(29) override SURFACE_EXTRAS: bool = true;\n@id(25) override IRIDESCENT_OVERLAY: bool = true;\n@id(26) override BASE_DECALS: bool = true;\n@id(18) override REFLECTION_SURFACE: bool = false;\n@id(4) override DRIFT_LIGHT: bool = true;\n@id(30) override LAMPS: bool = true;\n@id(1) override CLUSTERED_LIGHTS: bool = true;\n@id(2) override LIGHT_FIXTURES: bool = true;\n@id(31) override LAMP_KINDS: bool = true;\n@id(19) override REFLECTION_MAPS: bool = true;\n@id(0) override GLASS_SHADOWS: bool = true;\n@id(5) override MOVING_SUN: bool = true;","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(44) \nvar uClusterTable_t: texture_2d<u32>;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\n@group(0) @binding(49) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(50) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(48) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxOpen: f32;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(51) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(52) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(47) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> wxSnow: f32;\nvar<private> wxLevel: f32;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;","fn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}","fn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}","fn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}","fn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {","var _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}","fn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}","fn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed_1.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}","fn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}","fn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);","_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed_1.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed_1.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed_1.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed_1.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed_1.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed_1.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed_1.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed_1.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);","let _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}","fn inWater(_up: ptr<function, f32>) -> f32 {\nif (unnamed_2.uUnderwaterRise[3u] <= 0f) {\nreturn unnamed_2.uUnderwater[0u];\n}\nreturn clamp((unnamed_2.uUnderwater[0u] - (unnamed_2.uUnderwaterRise[3u] * (*_up))), 0f, 1f);\n}","fn mediumColorAt(_up: ptr<function, f32>) -> vec3<f32> {\nvar _water: vec3<f32>;\nvar _param: f32;\n_water = unnamed_2.uUnderwaterColor;\nif (unnamed_2.uUnderwaterRise[3u] >= 0f) {\n_water = (_water * exp((unnamed_2.uUnderwaterRise.xyz * (*_up))));\n}\nlet _e = unnamed_2.uFogColor;\nlet _e1 = _water;\n_param = (*_up);\nlet _e2 = inWater((&_param));\nreturn mix(_e, _e1, vec3(_e2));\n}","fn upTo(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {","return clamp((((*_pointY) - unnamed_2.uFogMedium[2u]) / max((*_dist), 0.001f)), -1f, 1f);\n}","fn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;","var _depth: f32;\nvar _t2_: f32;","var _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed_2.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed_2.uFogMedium[2u]) * unnamed_2.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed_2.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed_2.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed_2.uFogMedium[2u]) * unnamed_2.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed_2.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}","fn wetWay(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _phi: bool;\nlet _e = (unnamed_2.uUnderwaterRise[3u] < 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_pointY) <= unnamed_2.uFogRange[3u]);\n}\nif _phi {\nreturn (*_dist);","}\nreturn ((*_dist) * clamp(((unnamed_2.uFogRange[3u] - unnamed_2.uFogMedium[2u]) / max(((*_pointY) - unnamed_2.uFogMedium[2u]), 0.001f)), 0f, 1f));","}","fn waterFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _wet: f32;\nvar _param: f32;\nvar _param1: f32;\nlet _e = unnamed_2.uFogMedium[3u];\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));","_wet = (_e * _e1);\nif (unnamed_2.uFogMedium[3u] < 0f) {\nreturn (1f - exp(_wet));\n}\nreturn (1f - exp2(((-(_wet) * _wet) * 1.442695f)));\n}","fn mediumGlow(_dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _about: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _span: f32;\nvar _perMetre: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _hidden: f32;\nvar _lobe: f32;\nvar _param5: f32;\nvar _phi: bool;\nif (max(max(unnamed_2.uFogGlow[0u], unnamed_2.uFogGlow[1u]), unnamed_2.uFogGlow[2u]) <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nif (unnamed_2.uFogGlowDir[3u] < 0f) {\n_about = pow(clamp(dot((*_toPoint), unnamed_2.uFogGlowDir.xyz), 0f, 1f), unnamed_2.uFogGlow[3u]);\nlet _e = unnamed_2.uFogGlow;\nlet _e1 = _about;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e2 = waterFog((&_param), (&_param1));\n_param2 = (*_toPoint)[1u];\nlet _e3 = inWater((&_param2));\nreturn (_e.xyz * ((_e1 * _e2) * _e3));\n}\nif (unnamed_2.uFogRange[2u] == 1f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nlet _e4 = (unnamed_2.uFogLayer2_[3u] > 0f);\n_phi = _e4;\nif _e4 {\n_phi = ((*_dist) > unnamed_2.uFogLayer2_[3u]);","}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_span = ((*_dist) - min(unnamed_2.uFogRange[0u], (*_dist)));\nif (_span <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e5 = hazeDepth((&_param3), (&_param4));\n_perMetre = (_e5 / _span);\n_hidden = (1f - exp((-(_perMetre) * max((_span - unnamed_2.uFogGlowDir[3u]), 0f))));\n_lobe = pow(clamp(dot((*_toPoint), unnamed_2.uFogGlowDir.xyz), 0f, 1f), unnamed_2.uFogGlow[3u]);\nlet _e6 = unnamed_2.uFogGlow;\nlet _e7 = _lobe;\nlet _e8 = _hidden;\n_param5 = (*_toPoint)[1u];\nlet _e9 = inWater((&_param5));\nreturn (_e6.xyz * ((_e7 * _e8) * (1f - _e9)));\n}","fn skinProfileCode() -> f32 {\nreturn (((unnamed_1.uModelParams[1i][1u]) + 1f) / 8f);\n}","fn modelDiffuseOut(_diffuse: ptr<function, vec3<f32>>, _fog: ptr<function, f32>) -> vec3<f32> {\nreturn ((*_diffuse) * (1f - (*_fog)));","fn modelDiffuseAlone() -> bool {","if MODEL_SKIN {","if SKIN_DIFFUSE {","return true;","return false;\n}","fn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _under: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _cut: bool;","var _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _phi: bool;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e = upTo((&_param), (&_param1));\n_param2 = _e;\nlet _e1 = inWater((&_param2));\n_under = _e1;\nlet _e2 = (unnamed_2.uFogLayer2_[3u] > 0f);\n_phi = _e2;\nif _e2 {\n_phi = ((*_dist) > unnamed_2.uFogLayer2_[3u]);","}\n_cut = _phi;\nif (unnamed_2.uFogRange[2u] == 1f) {\n_span = max((unnamed_2.uFogRange[1u] - unnamed_2.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed_2.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed_2.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (_under <= 0f) {\nreturn _ramp;\n}\nlet _e3 = _ramp;\n_param3 = (*_dist);\n_param4 = (*_pointY);\nlet _e4 = waterFog((&_param3), (&_param4));\nreturn mix(_e3, _e4, _under);\n}\nif _cut {\n_local1 = 0f;\n} else {\n_param5 = (*_dist);\n_param6 = (*_pointY);\nlet _e5 = hazeDepth((&_param5), (&_param6));\n_local1 = (1f - max(exp(-(_e5)), unnamed_2.uFogLayer2_[2u]));","}\n_air = _local1;\nif (_under <= 0f) {\nreturn _air;\n}\nlet _e6 = _air;\n_param7 = (*_dist);\n_param8 = (*_pointY);\nlet _e7 = waterFog((&_param7), (&_param8));","return mix(_e6, _e7, _under);\n}","fn waterTakes(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nif (unnamed_2.uUnderwaterRise[3u] < 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e = unnamed_2.uUnderwater;\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = wetWay((&_param), (&_param1));","_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e2 = upTo((&_param2), (&_param3));\n_param4 = _e2;\nlet _e3 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), exp((-(_e.yzw) * _e1)), vec3(_e3));\n}","fn waterTint(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> vec3<f32> {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _phi: bool;\nlet _e = (unnamed_2.uUnderwaterRise[3u] >= 0f);\n_phi = _e;\nif _e {\n_phi = (max(max(unnamed_2.uUnderwater[1u], unnamed_2.uUnderwater[2u]), unnamed_2.uUnderwater[3u]) > 0f);\n}\nif _phi {\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = waterTakes((&_param), (&_param1));\nreturn _e1;\n}\nlet _e2 = unnamed_2.uUnderwaterColor;\n_param2 = (*_dist);\n_param3 = (*_pointY);\nlet _e3 = upTo((&_param2), (&_param3));\n_param4 = _e3;","let _e4 = inWater((&_param4));\nreturn mix(vec3<f32>(1f, 1f, 1f), (vec3<f32>(0.42f, 0.42f, 0.42f) + (_e2 * 2f)), vec3((_e4 * 0.55f)));\n}","fn overlayImage(_region: ptr<function, vec4<f32>>, _uv: ptr<function, vec2<f32>>) -> vec4<f32> {\nif ((*_region)[0u] <= 0f) {\nreturn vec4<f32>(0f, 0f, 0f, 0f);\n}\nreturn textureSampleLevel(uRefractScene_t, uRefractScene_s, ((*_region).zw + (fract((*_uv)) * (*_region).xy)), 0f);\n}","fn overlayScreen() -> vec2<f32> {\nvar _eye: vec4<f32>;","var _depth: f32;\nlet _e = vWorldPos_1;\n_eye = (unnamed_2.uView * vec4<f32>(_e.x, _e.y, _e.z, 1f));\n_depth = (max(-(_eye[2u]), 0.0001f) * unnamed_2.uClusterFrustum[2u]);\nreturn (vec2<f32>(((_eye[0u] / _depth) + unnamed_2.uClusterFrustum[3u]), ((_eye[1u] / _depth) + 1f)) * 0.5f);\n}","fn overlayImagesBound() -> bool {\nvar _phi: bool;\nlet _e = (unnamed_1.uSeeThrough[0u] <= 0f);\n_phi = _e;\nif _e {\n_phi = (unnamed_1.uSeeThrough[2u] <= 0f);\n}\nreturn _phi;\n}","fn overlayRimWeight(_uv: ptr<function, vec2<f32>>, _n: ptr<function, vec3<f32>>) -> f32 {\nvar _toEye: vec3<f32>;\nvar _edge: f32;\nvar _up: f32;\nvar _rim: f32;\nvar _time: f32;\nvar _at: vec2<f32>;","var _param: vec4<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec4<f32>;\nvar _param3: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_edge = pow((1f - clamp(dot((*_n), _toEye), 0f, 1f)), max((unnamed_1.uOverlay[1i][0u]), 0.0001f));\n_up = pow(clamp((((*_n)[1u] * 0.5f) + 0.5f), 0f, 1f), max((unnamed_1.uOverlay[1i][1u]), 0.0001f));\n_rim = pow((_edge * _up), max((unnamed_1.uOverlay[1i][2u]), 0.0001f));\n_time = unnamed_2.uSurfaceScene[0u];\nlet _e = ((unnamed_1.uOverlay[2i][0u]) > 0f);\n_phi = _e;\nif _e {\nlet _e1 = overlayImagesBound();\n_phi = _e1;\n}\nif _phi {\nlet _e2 = overlayScreen();\n_at = ((_e2 * (unnamed_1.uOverlay[3i][2u])) + (unnamed_1.uOverlay[3i].xy * _time));\n_param = unnamed_1.uOverlay[2i];\n_param1 = _at;\nlet _e3 = overlayImage((&_param), (&_param1));\n_rim = (_rim * _e3.x);\n}\n_rim = min(_rim, 1f);\n_rim = (_rim * mix((unnamed_1.uOverlay[4i][0u]), (unnamed_1.uOverlay[4i][1u]), (0.5f + (0.5f * sin(((unnamed_1.uOverlay[3i][3u]) * _time))))));\nlet _e4 = ((unnamed_1.uOverlay[5i][0u]) > 0f);\n_phi1 = _e4;\nif _e4 {\nlet _e5 = overlayImagesBound();\n_phi1 = _e5;\n}\nif _phi1 {\nlet _e6 = unnamed_1.uOverlay[1i][3u];\n_param2 = unnamed_1.uOverlay[5i];\n_param3 = (*_uv);\nlet _e7 = overlayImage((&_param2), (&_param3));\n_rim = (_rim * (1f - (_e6 * _e7.x)));\n}\nreturn _rim;\n}","fn overlayDissolveNoise(_uv: ptr<function, vec2<f32>>) -> f32 {\nvar _param: vec4<f32>;\nvar _param1: vec2<f32>;\nvar _phi: bool;\nlet _e = ((unnamed_1.uOverlay[6i][0u]) <= 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((unnamed_1.uOverlay[7i][2u]) <= 0f);\n}\nif _phi {\nreturn -1f;","}\nlet _e1 = overlayImagesBound();\nif !(_e1) {\nreturn -1f;","}\nlet _e2 = (*_uv);\nlet _e3 = unnamed_1.uOverlay[7i];","_param = unnamed_1.uOverlay[6i];\n_param1 = (_e2 * _e3.xy);\nlet _e4 = overlayImage((&_param), (&_param1));\nreturn _e4.x;\n}","fn overlayGlow(_uv: ptr<function, vec2<f32>>, _n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _glow: vec3<f32>;\nvar _noise: f32;\nvar _param: vec2<f32>;\nvar _band: f32;\nvar _strength: f32;","var _param1: vec2<f32>;\nvar _param2: vec3<f32>;\nvar _phi: bool;\n_glow = vec3<f32>(0f, 0f, 0f);\n_param = (*_uv);\nlet _e = overlayDissolveNoise((&_param));\n_noise = _e;\nif (_noise >= 0f) {","_band = (1f - clamp(((_noise - (unnamed_1.uOverlay[7i][2u])) / (unnamed_1.uOverlay[7i][3u])), 0f, 1f));\n_glow = (_glow + (((unnamed_1.uOverlay[8i].xyz * (unnamed_1.uOverlay[8i][3u])) * _band) + ((unnamed_1.uOverlay[9i].xyz * (unnamed_1.uOverlay[9i][3u])) * _noise)));\n}\n_strength = (unnamed_1.uOverlay[0i][3u]);\nlet _e1 = (_strength > 0f);\n_phi = _e1;\nif _e1 {","_phi = ((unnamed_1.uOverlay[4i][2u]) < 0.5f);\n}\nif _phi {\nlet _e2 = unnamed_1.uOverlay[0i];","let _e3 = _strength;\n_param1 = (*_uv);\n_param2 = (*_n);\nlet _e4 = overlayRimWeight((&_param1), (&_param2));\n_glow = (_glow + ((_e2.xyz * _e3) * _e4));\n}\nreturn _glow;\n}","fn fxHash(_cell: ptr<function, vec2<f32>>, _seed: ptr<function, f32>) -> f32 {\nvar _q: vec2<u32>;\nvar _h: u32;","_q = (bitcast<vec2<u32>>(vec2<i32>((*_cell))) + vec2<u32>((u32((*_seed)) * 7919u), (u32((*_seed)) * 104729u)));\n_h = ((_q[0u] * 1597334677u) ^ (_q[1u] * 3812015801u));\n_h = ((_h ^ (_h >> bitcast<u32>(16i))) * 2246822519u);\n_h = (_h ^ (_h >> bitcast<u32>(13i)));\nreturn (f32((_h & 16777215u)) / 16777216f);\n}","fn fxEmission(_layer: ptr<function, f32>) -> f32 {\nvar _time: f32;\nvar _e: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\n_time = unnamed_2.uSurfaceScene[0u];\n_e = (1f - (fx4_[3u] * (0.5f + (0.5f * sin((6.2831855f * fract((fx4_[2u] * _time))))))));\nlet _e1 = fx5_[0u];\n_param = vec2<f32>(floor((_time * 14f)), (*_layer));\n_param1 = 3f;\nlet _e2 = fxHash((&_param), (&_param1));\n_e = (_e * (1f - (_e1 * step(0.7f, _e2))));\nif (fx5_[3u] > 0f) {\n_e = (_e * (1f - smoothstep((fx5_[3u] * 0.7f), fx5_[3u], fxDistance)));\n}\nreturn _e;\n}","fn emissiveMask() -> f32 {","var _own: vec2<f32>;\nif ((unnamed_1.uEmissiveFlow[0i][2u]) < 0.5f) {","return 1f;\n}\n_own = ((vUv_1.xy * unnamed_1.uEmissiveFlow[1i].xy) + unnamed_1.uEmissiveFlow[1i].zw);\nlet _e = _own;\nlet _e1 = vec3<f32>(_e.x, _e.y, ((unnamed_1.uEmissiveFlow[0i][2u]) - 1f));\nreturn textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z)).w;\n}","fn relieved() -> bool {\nreturn ((unnamed_1.uReliefMap[0i][2u]) > 0f);","fn emissiveRead(_at: ptr<function, vec3<f32>>, _times: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _phi: bool;\n_phi = SURFACE_RELIEF;","if SURFACE_RELIEF {","let _e = relieved();\n_phi = _e;","if _phi {\nlet _e1 = (*_at);","return textureSampleGrad(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (rDx * (*_times)), (rDy * (*_times)));\n}","let _e2 = (*_at);\nreturn textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n}","fn triplanarWeights() -> vec3<f32> {\nvar _w: vec3<f32>;\n_w = pow(abs(normalize(vNormal_1)), vec3(unnamed_1.uWorldUv[2u]));\nreturn (_w / vec3(max(((_w[0u] + _w[1u]) + _w[2u]), 0.00001f)));","fn triplanarEmissive(_layer: ptr<function, f32>, _shift: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _w: vec3<f32>;\nvar _p: vec3<f32>;\nlet _e = triplanarWeights();\n_w = _e;\n_p = (vWorldPos_1 * unnamed_1.uWorldUv[1u]);\nlet _e1 = (_p.zy + (*_shift));\nlet _e2 = vec3<f32>(_e1.x, _e1.y, (*_layer));\nlet _e3 = (_p.xz + (*_shift));\nlet _e4 = vec3<f32>(_e3.x, _e3.y, (*_layer));\nlet _e5 = (_p.xy + (*_shift));\nlet _e6 = vec3<f32>(_e5.x, _e5.y, (*_layer));\nreturn (((textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z)).xyz * _w[0u]) + (textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z)).xyz * _w[1u])) + (textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z)).xyz * _w[2u]));\n}","fn triplanar() -> bool {\nreturn (unnamed_1.uWorldUv[0u] > 1.5f);","fn layerShare(_i: ptr<function, i32>) -> f32 {\nif ((*_i) == 0i) {","return lShareBase;\n}\nreturn (lShare[((*_i) - 1i)]);\n}","fn layerLook(_k: ptr<function, i32>) -> f32 {\nlet _e = (*_k);\nreturn (unnamed_1.uLayerLooks[((*_k) / 4i)][(_e - (i32(floor((f32(_e) / f32(4i)))) * 4i))]);\n}","fn layerRepeatDown(_i: ptr<function, i32>, _across: ptr<function, f32>) -> f32 {","var _param: i32;","if LAYER_LOOKS {","_param = (53i + (*_i));\nlet _e = layerLook((&_param));\nreturn _e;","return (*_across);\n}","fn layerRepeat(_i: ptr<function, i32>) -> f32 {\nvar _local: f32;\nif ((*_i) < 4i) {","_local = (unnamed_1.uLayers[0i][(*_i)]);\n} else {\n_local = (unnamed_1.uLayers[1i][0u]);\n}\nreturn _local;\n}","fn layerTimes(_i: ptr<function, i32>) -> vec2<f32> {\nvar _across: f32;","var _param: i32;\nvar _param1: i32;\nvar _param2: f32;","_param = (*_i);\nlet _e = layerRepeat((&_param));","_across = _e;\nlet _e1 = _across;\n_param1 = (*_i);\n_param2 = _across;\nlet _e2 = layerRepeatDown((&_param1), (&_param2));\nreturn vec2<f32>(_e1, _e2);\n}","fn layerArray(_i: ptr<function, i32>) -> f32 {","_param = (*_i);\nlet _e = layerLook((&_param));\nreturn _e;","return f32((*_i));\n}","fn reliefShift() -> vec2<f32> {\nvar _phi: bool;\n_phi = SURFACE_RELIEF;","if _phi {\nreturn rShift;\n}","return vec2<f32>(0f, 0f);\n}","fn planarAt() -> vec2<f32> {\nreturn (vWorldPos_1.xz * unnamed_1.uWorldUv[1u]);\n}","fn projected() -> bool {\nreturn (unnamed_1.uWorldUv[0u] > 0.5f);\n}","fn layerPlace() -> vec2<f32> {\nvar _phi: bool;\n_phi = WORLD_UVS;","if WORLD_UVS {","let _e = projected();\n_phi = _e;","if _phi {\nlet _e1 = planarAt();\nlet _e2 = reliefShift();\nreturn (_e1 + _e2);\n}","let _e3 = vUv_1;\nlet _e4 = reliefShift();\nreturn (_e3.xy + _e4);\n}","fn layerAt(_i: ptr<function, i32>) -> vec3<f32> {\nvar _param: i32;\nvar _param1: i32;\nlet _e = layerPlace();\n_param = (*_i);\nlet _e1 = layerTimes((&_param));\nlet _e2 = (_e * _e1);\n_param1 = (*_i);\nlet _e3 = layerArray((&_param1));\nreturn vec3<f32>(_e2.x, _e2.y, _e3);\n}","fn layeredEmissive(_shift: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _glow: i32;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: i32;\n_glow = i32(((unnamed_1.uLayers[1i][2u]) + 0.5f));\n_param = _glow;\nlet _e = layerAt((&_param));\nlet _e1 = (*_shift);\n_param1 = _glow;\nlet _e2 = layerTimes((&_param1));\n_param2 = (_e + vec3<f32>(_e1.x, _e1.y, 0f));\n_param3 = _e2;\nlet _e3 = emissiveRead((&_param2), (&_param3));\n_param4 = _glow;\nlet _e4 = layerShare((&_param4));\nreturn (_e3.xyz * _e4);\n}","fn layeredGlows() -> bool {\nreturn ((unnamed_1.uLayers[1i][2u]) > -0.5f);\n}","fn layered() -> bool {\nreturn ((unnamed_1.uLayers[1i][1u]) > 0.5f);\n}","fn emissiveShift() -> vec2<f32> {\nreturn fract((unnamed_1.uEmissiveFlow[0i].xy * unnamed_2.uSurfaceScene[0u]));","fn customHas(_which: ptr<function, i32>) -> bool {\nreturn (((i32((unnamed_1.uModelParams[1i][3u])) >> bitcast<u32>((*_which))) & 1i) != 0i);","fn emissiveTexel(_at: ptr<function, vec3<f32>>) -> vec3<f32> {","var _shift: vec2<f32>;\nvar _local: vec2<f32>;","var _param1: vec2<f32>;","var _param2: f32;","var _param3: vec2<f32>;","var _param4: vec3<f32>;\nvar _param5: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\n_phi = MODEL_CUSTOM;","if MODEL_CUSTOM {","_param = 3i;\nlet _e = customHas((&_param));\n_phi = _e;","if _phi {\nreturn vec3<f32>(1f, 1f, 1f);\n}","if EMISSIVE_FLOW {","let _e1 = emissiveShift();\n_local = _e1;","} else {","_local = vec2<f32>(0f, 0f);","_shift = _local;","_phi1 = LAYERED;","if LAYERED {","let _e2 = layered();\n_phi1 = _e2;","let _e3 = _phi1;","_phi2 = _e3;","if _e3 {\nlet _e4 = layeredGlows();\n_phi2 = _e4;\n}\nif _phi2 {\n_param1 = _shift;\nlet _e5 = layeredEmissive((&_param1));\nreturn _e5;\n}\n_phi3 = WORLD_UVS;","let _e6 = triplanar();\n_phi3 = _e6;","if _phi3 {\n_param2 = (*_at)[2u];\n_param3 = _shift;\nlet _e7 = triplanarEmissive((&_param2), (&_param3));\nreturn _e7;\n}","let _e8 = ((*_at).xy + _shift);\n_param4 = vec3<f32>(_e8.x, _e8.y, (*_at)[2u]);\n_param5 = vec2<f32>(1f, 1f);\nlet _e9 = emissiveRead((&_param4), (&_param5));\nreturn _e9.xyz;\n}","fn hairShade(_shadow: ptr<function, f32>) -> vec3<f32> {\nvar _hue: vec3<f32>;\n(*_shadow) = clamp((*_shadow), 0f, 1f);\n_hue = (mAlbedo / vec3(max(dot(mAlbedo, vec3<f32>(0.2126f, 0.7152f, 0.0722f)), 0.0001f)));","return (pow(max(_hue, vec3<f32>(0.0001f, 0.0001f, 0.0001f)), vec3((1f - (*_shadow)))) * (*_shadow));\n}","fn hairAround(_light: ptr<function, vec3<f32>>) -> vec3<f32> {","var _param: f32;\nlet _e = hAround;\n_param = (mMap[2u] * vSkyDirect_1);\nlet _e1 = hairShade((&_param));\nreturn ((_e * _e1) * (*_light));\n}","fn modelIrradiance(_irradiance: ptr<function, vec3<f32>>) -> vec3<f32> {","var _param: vec3<f32>;","if MODEL_HAIR {","_param = (*_irradiance);\nlet _e = hairAround((&_param));\nreturn _e;","if SKIN_SCREEN {","return vec3<f32>(0f, 0f, 0f);","if MODEL_FINISH {","return (((mAlbedo * ((1f - mMetal) * fUnder)) + fSheenAround) * (*_irradiance));","return ((mAlbedo * (*_irradiance)) * (1f - mMetal));\n}","fn driftLightFacing(_light: ptr<function, vec4<f32>>, _toward: ptr<function, vec4<f32>>, _n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _arriving: vec3<f32>;\nvar _from_: vec3<f32>;\nvar _facing: f32;\n_arriving = ((*_light).xyz / vec3((*_light)[3u]));\n_from_ = ((*_toward).xyz / vec3((*_light)[3u]));\n_facing = (max(dot((*_n), _from_), 0f) + ((1f - min(length(_from_), 1f)) * 0.25f));\nreturn (_arriving * _facing);\n}","fn driftLightDense(_world: ptr<function, vec3<f32>>, _n: ptr<function, vec3<f32>>, _spacing: ptr<function, f32>) -> vec3<f32> {\nvar _size: vec3<i32>;\nvar _dims: vec3<f32>;\nvar _at: vec3<f32>;\nvar _uvw: vec3<f32>;\nvar _light: vec4<f32>;\nvar _toward: vec4<f32>;\nvar _param: vec4<f32>;\nvar _param1: vec4<f32>;\nvar _param2: vec3<f32>;\nvar _phi: bool;\n_size = vec3<i32>(textureDimensions(uDriftLightAtlas_t, 0i));\n_dims = vec3<f32>(f32(_size[0u]), f32((_size[1u] / 2i)), f32(_size[2u]));\n_at = ((((*_world) + ((*_n) * (0.5f * (*_spacing)))) - unnamed_2.uDriftLightOrigin.xyz) / vec3((*_spacing)));\nlet _e = any((_at < vec3<f32>(0f, 0f, 0f)));\n_phi = _e;\nif !(_e) {\n_phi = any((_at > (_dims - vec3(1f))));\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_uvw = ((_at + vec3(0.5f)) / vec3<f32>(_dims[0u], (_dims[1u] * 2f), _dims[2u]));\n_light = textureSampleLevel(uDriftLightAtlas_t, uDriftLightAtlas_s, _uvw, 0f);\nif (_light[3u] < 0.001f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_toward = textureSampleLevel(uDriftLightAtlas_t, uDriftLightAtlas_s, (_uvw + vec3<f32>(0f, 0.5f, 0f)), 0f);\n_param = _light;\n_param1 = _toward;\n_param2 = (*_n);\nlet _e1 = driftLightFacing((&_param), (&_param1), (&_param2));\nreturn _e1;\n}","fn driftLightIrradiance(_world: ptr<function, vec3<f32>>, _n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _spacing: f32;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: f32;","var _at: vec3<f32>;\nvar _cell: vec3<i32>;\nvar _id: u32;\nvar _size: vec3<i32>;\nvar _brick: i32;\nvar _across: i32;\nvar _down: i32;\nvar _corner: vec3<f32>;\nvar _texel: vec3<f32>;","var _inside: vec3<f32>;\nvar _light: vec4<f32>;\nvar _toward: vec4<f32>;\nvar _param3: vec4<f32>;\nvar _param4: vec4<f32>;\nvar _param5: vec3<f32>;\nvar _phi: bool;\n_spacing = unnamed_2.uDriftLightOrigin[3u];\nif (_spacing < 0f) {","let _e = _spacing;\n_param = (*_world);\n_param1 = (*_n);\n_param2 = -(_e);\nlet _e1 = driftLightDense((&_param), (&_param1), (&_param2));\nreturn _e1;\n}\n_at = ((((*_world) + ((*_n) * (0.5f * _spacing))) - unnamed_2.uDriftLightOrigin.xyz) / vec3((3f * _spacing)));\n_cell = vec3<i32>(floor(_at));\nlet _e2 = any((_cell < vec3<i32>(0i, 0i, 0i)));\n_phi = _e2;\nif !(_e2) {\n_phi = any((_cell >= vec3<i32>(textureDimensions(uDriftLightIndex_t, 0i))));\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_id = textureLoad(uDriftLightIndex_t, _cell, 0i).x;\nif (_id == 0u) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_size = vec3<i32>(textureDimensions(uDriftLightAtlas_t, 0i));\n_brick = (bitcast<i32>(_id) - 1i);\n_across = (_size[0u] / 8i);\n_down = (_size[1u] / 4i);\nlet _e3 = _brick;\nlet _e4 = _across;\nlet _e5 = (_brick / _across);\nlet _e6 = _down;\n_corner = vec3<f32>(f32(((_e3 - (i32(floor((f32(_e3) / f32(_e4)))) * _e4)) * 8i)), f32(((_e5 - (i32(floor((f32(_e5) / f32(_e6)))) * _e6)) * 4i)), f32(((_brick / (_across * _down)) * 4i)));\n_texel = (vec3(1f) / vec3<f32>(_size));\n_inside = (((_at - vec3<f32>(_cell)) * 3f) + vec3(0.5f));\n_light = textureSampleLevel(uDriftLightAtlas_t, uDriftLightAtlas_s, ((_corner + _inside) * _texel), 0f);\nif (_light[3u] < 0.001f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_toward = textureSampleLevel(uDriftLightAtlas_t, uDriftLightAtlas_s, (((_corner + vec3<f32>(4f, 0f, 0f)) + _inside) * _texel), 0f);\n_param3 = _light;\n_param4 = _toward;\n_param5 = (*_n);\nlet _e7 = driftLightFacing((&_param3), (&_param4), (&_param5));","return _e7;\n}","fn sphereLobe(_ndh: ptr<function, f32>, _roughness: ptr<function, f32>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) -> f32 {\nvar _a: f32;\nvar _widened: f32;\nvar _energy: f32;\nvar _w2_: f32;\nvar _d: f32;\n_a = max(((*_roughness) * (*_roughness)), 0.01f);\n_widened = clamp((_a + ((*_sourceRadius) / max((2f * (*_dist)), 0.001f))), _a, 1f);\n_energy = ((_a / _widened) * (_a / _widened));\n_w2_ = (_widened * _widened);\n_d = ((((*_ndh) * (*_ndh)) * (_w2_ - 1f)) + 1f);\nreturn ((_energy * (_w2_ * _w2_)) / max((_d * _d), 0.00000001f));\n}","fn hairUnder() {\nvar _param: f32;\nmSpecular = (mSpecular * vSkyDirect_1);\n_param = vSkyDirect_1;\nlet _e = hairShade((&_param));\nmDiffuse = (mDiffuse * _e);\nreturn;\n}","fn reliefDepth(_at: ptr<function, vec2<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>) -> f32 {\nvar _texel: vec4<f32>;\nif ((i32((unnamed_1.uReliefMap[0i][1u])) & 1i) != 0i) {\nlet _e = (*_at);\nlet _e1 = vec3<f32>(_e.x, _e.y, rLayer);\n_texel = textureSampleGrad(uNormalMap_t, uNormalMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (*_dx), (*_dy));\n} else {\nlet _e2 = (*_at);\nlet _e3 = vec3<f32>(_e2.x, _e2.y, rLayer);\n_texel = textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), (*_dx), (*_dy));\n}\nreturn (1f - dot(_texel, rChannel));\n}","fn reliefShade(_l: ptr<function, vec3<f32>>) -> f32 {\nvar _rise: f32;\nvar _steps: f32;\nvar _flatness: f32;\nvar _run: f32;\nvar _way: vec2<f32>;\nvar _soft: f32;\nvar _over: f32;\nvar _i: i32;\nvar _gone: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;","_rise = dot(rOut, (*_l));\nif ((rDeep <= 0.02f) || (_rise <= 0f)) {\nreturn 1f;\n}\n_steps = abs((unnamed_1.uReliefMap[0i][3u]));","_flatness = sqrt(max((1f - (_rise * _rise)), 0f));\n_run = (min((1f / max(_rise, 0.001f)), ((unnamed_1.uReliefMap[1i][0u]) / max(_flatness, 0.001f))) * rMetres);\n_way = (vec2<f32>(dot(rU, (*_l)), dot(rV, (*_l))) * (_run * rDeep));\n_soft = ((1.2f * rDeep) / (_steps + 1f));\n_over = 0f;\n_i = 0i;\nloop {\nif (_i < 21i) {","if (f32(_i) >= _steps) {\nbreak;\n}\n_gone = ((f32(_i) + 1f) / (_steps + 1f));\nlet _e = _over;\nlet _e1 = rDeep;\nlet _e2 = _gone;\n_param = (rAt + (_way * _gone));\n_param1 = rDx;","_param2 = rDy;\nlet _e3 = reliefDepth((&_param), (&_param1), (&_param2));\n_over = max(_e, ((_e1 * (1f - _e2)) - _e3));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (1f - smoothstep(0f, _soft, _over));","fn reliefLampShade(_l: ptr<function, vec3<f32>>) -> f32 {\nvar _local: f32;\nvar _param: vec3<f32>;\nvar _phi: bool;\nlet _e = relieved();\n_phi = _e;\nif _e {\n_phi = ((unnamed_1.uReliefMap[0i][3u]) < 0f);\n}\nif _phi {\n_param = (*_l);\nlet _e1 = reliefShade((&_param));\n_local = _e1;\n} else {\n_local = 1f;\n}\nreturn _local;\n}","fn clothLobe(_ndh: ptr<function, f32>, _ndl: ptr<function, f32>, _ndv: ptr<function, f32>, _roughness: ptr<function, f32>) -> f32 {\nvar _r: f32;\nvar _inverse: f32;\nvar _sine: f32;\n_r = max((*_roughness), 0.07f);\n_inverse = (1f / (_r * _r));","_sine = sqrt(max((1f - ((*_ndh) * (*_ndh))), 0f));\nreturn (((0.5f * (2f + _inverse)) * pow(_sine, _inverse)) * min((0.25f / max((((*_ndl) + (*_ndv)) - ((*_ndl) * (*_ndv))), 0.0001f)), 1f));\n}","fn finishSheen(_l: ptr<function, vec3<f32>>, _share: ptr<function, f32>) -> vec3<f32> {\nvar _ndl: f32;\nvar _ndh: f32;\nvar _ndv: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\n_ndl = max(dot(mNormal, (*_l)), (*_share));\n_ndh = max(dot(mNormal, normalize(((*_l) + mToEye))), 0f);\n_ndv = abs(dot(mNormal, mToEye));\nlet _e = fSheen;\n_param = _ndh;\n_param1 = _ndl;\n_param2 = _ndv;","_param3 = fSheenRoughness;\nlet _e1 = clothLobe((&_param), (&_param1), (&_param2), (&_param3));\nreturn (_e * ((_e1 * (*_share)) * fPastCoat));\n}","fn envBrdfApprox(_ndv: ptr<function, f32>, _roughness: ptr<function, f32>) -> vec2<f32> {\nvar _r: vec4<f32>;\nvar _a004_: f32;\n_r = ((vec4<f32>(-1f, -0.0275f, -0.572f, 0.022f) * (*_roughness)) + vec4<f32>(1f, 0.0425f, 1.04f, -0.04f));\n_a004_ = ((min((_r[0u] * _r[0u]), exp2((-9.28f * (*_ndv)))) * _r[0u]) + _r[1u]);\nreturn ((vec2<f32>(-1.04f, 1.04f) * _a004_) + _r.zw);\n}","fn quadFormFactor(_n: ptr<function, vec3<f32>>, _p: ptr<function, vec3<f32>>, _c0_: ptr<function, vec3<f32>>, _c1_: ptr<function, vec3<f32>>, _c2_: ptr<function, vec3<f32>>, _c3_: ptr<function, vec3<f32>>) -> f32 {\nvar _v0_: vec3<f32>;\nvar _v1_: vec3<f32>;\nvar _v2_: vec3<f32>;\nvar _v3_: vec3<f32>;","var _d0_: f32;\nvar _d1_: f32;\nvar _d2_: f32;","var _d3_: f32;\nvar _u0_: vec3<f32>;\nvar _u1_: vec3<f32>;\nvar _u2_: vec3<f32>;\nvar _u3_: vec3<f32>;\nvar _sum: f32;\n_v0_ = ((*_c0_) - (*_p));\n_v1_ = ((*_c1_) - (*_p));\n_v2_ = ((*_c2_) - (*_p));\n_v3_ = ((*_c3_) - (*_p));\n_d0_ = dot(_v0_, (*_n));\n_d1_ = dot(_v1_, (*_n));\n_d2_ = dot(_v2_, (*_n));\n_d3_ = dot(_v3_, (*_n));\nif ((((_d0_ < 0f) && (_d1_ < 0f)) && (_d2_ < 0f)) && (_d3_ < 0f)) {\nreturn 0f;","}\n_v0_ = (_v0_ - ((*_n) * min(_d0_, 0f)));\n_v1_ = (_v1_ - ((*_n) * min(_d1_, 0f)));\n_v2_ = (_v2_ - ((*_n) * min(_d2_, 0f)));\n_v3_ = (_v3_ - ((*_n) * min(_d3_, 0f)));\n_u0_ = normalize(_v0_);\n_u1_ = normalize(_v1_);\n_u2_ = normalize(_v2_);","_u3_ = normalize(_v3_);\n_sum = 0f;\n_sum = (_sum + (acos(clamp(dot(_u0_, _u1_), -1f, 1f)) * dot(normalize(cross(_u0_, _u1_)), (*_n))));\n_sum = (_sum + (acos(clamp(dot(_u1_, _u2_), -1f, 1f)) * dot(normalize(cross(_u1_, _u2_)), (*_n))));\n_sum = (_sum + (acos(clamp(dot(_u2_, _u3_), -1f, 1f)) * dot(normalize(cross(_u2_, _u3_)), (*_n))));\n_sum = (_sum + (acos(clamp(dot(_u3_, _u0_), -1f, 1f)) * dot(normalize(cross(_u3_, _u0_)), (*_n))));\nreturn (_sum / 6.2831855f);\n}","fn quadCoverage(_n: ptr<function, vec3<f32>>, _p: ptr<function, vec3<f32>>, _toEye: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _c0: ptr<function, vec3<f32>>, _c1: ptr<function, vec3<f32>>, _c2: ptr<function, vec3<f32>>, _c3: ptr<function, vec3<f32>>) -> f32 {\nvar _alpha: f32;\nvar _lean: f32;\nvar _axis: vec3<f32>;\nvar _across: vec3<f32>;\nvar _helper: vec3<f32>;\nvar _tangent: vec3<f32>;\nvar _bitangent: vec3<f32>;\nvar _inverseScale: f32;\nvar _d0: vec3<f32>;\nvar _d1: vec3<f32>;\nvar _d2: vec3<f32>;","var _d3: vec3<f32>;\nvar _l0_: vec3<f32>;\nvar _l1_: vec3<f32>;\nvar _l2_: vec3<f32>;\nvar _l3_: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\n_alpha = clamp(((*_roughness) * (*_roughness)), 0.001f, 1f);\n_lean = ((1f - _alpha) * (sqrt((1f - _alpha)) + _alpha));\n_axis = normalize(mix((*_n), reflect(-((*_toEye)), (*_n)), vec3(_lean)));\n_across = cross((*_n), _axis);\n_helper = mix(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3(step(0.9f, abs(_axis[0u]))));\n_tangent = normalize(mix(cross(_helper, _axis), _across, vec3(step(0.0001f, length(_across)))));\n_bitangent = cross(_axis, _tangent);\n_inverseScale = (1f / max((_alpha * (1.15f + (0.85f * (1f - _alpha)))), 0.0001f));\n_d0 = ((*_c0) - (*_p));\n_d1 = ((*_c1) - (*_p));\n_d2 = ((*_c2) - (*_p));\n_d3 = ((*_c3) - (*_p));\n_l0_ = vec3<f32>((dot(_d0, _tangent) * _inverseScale), (dot(_d0, _bitangent) * _inverseScale), dot(_d0, _axis));\n_l1_ = vec3<f32>((dot(_d1, _tangent) * _inverseScale), (dot(_d1, _bitangent) * _inverseScale), dot(_d1, _axis));\n_l2_ = vec3<f32>((dot(_d2, _tangent) * _inverseScale), (dot(_d2, _bitangent) * _inverseScale), dot(_d2, _axis));\n_l3_ = vec3<f32>((dot(_d3, _tangent) * _inverseScale), (dot(_d3, _bitangent) * _inverseScale), dot(_d3, _axis));\n_param = vec3<f32>(0f, 0f, 1f);\n_param1 = vec3<f32>(0f, 0f, 0f);\n_param2 = _l0_;\n_param3 = _l1_;\n_param4 = _l2_;\n_param5 = _l3_;\nlet _e = quadFormFactor((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\nreturn abs(_e);\n}","fn finishRectangle(_centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _form: ptr<function, f32>) -> vec3<f32> {\nvar _l: vec3<f32>;\nvar _x: vec3<f32>;\nvar _y: vec3<f32>;\nvar _seen: f32;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: f32;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;","var _dfg: vec2<f32>;\nvar _param8: f32;\nvar _param9: f32;\nvar _coat: f32;\nvar _param10: vec3<f32>;\nvar _param11: f32;","_l = normalize(((*_centre) - vWorldPos_1));\n_x = ((*_right) * (*_halfSize)[0u]);\n_y = ((*_up) * (*_halfSize)[1u]);\nlet _e = (*_centre);\nlet _e1 = _x;\nlet _e2 = _y;\nlet _e3 = (*_centre);\nlet _e4 = _x;\nlet _e5 = _y;\nlet _e6 = (*_centre);\nlet _e7 = _x;\nlet _e8 = _y;","let _e9 = (*_centre);\nlet _e10 = _x;","let _e11 = _y;\n_param = fCoatNormal;\n_param1 = vWorldPos_1;\n_param2 = mToEye;","_param3 = fCoatRoughness;\n_param4 = ((_e - _e1) + _e2);\n_param5 = ((_e3 + _e4) + _e5);\n_param6 = ((_e6 + _e7) - _e8);\n_param7 = ((_e9 - _e10) - _e11);\nlet _e12 = quadCoverage((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\n_seen = _e12;\n_param8 = max(dot(fCoatNormal, mToEye), 0f);\n_param9 = fCoatRoughness;\nlet _e13 = envBrdfApprox((&_param8), (&_param9));\n_dfg = _e13;\n_coat = ((fCoat * ((0.04f * _dfg[0u]) + _dfg[1u])) * _seen);\nlet _e14 = _coat;\n_param10 = _l;\n_param11 = (*_form);\nlet _e15 = finishSheen((&_param10), (&_param11));\nreturn (vec3(_e14) + _e15);\n}","fn modelRectangle(_centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _form: ptr<function, f32>) -> vec3<f32> {","var _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: f32;","_param = (*_centre);\n_param1 = (*_right);","_param2 = (*_up);\n_param3 = (*_halfSize);\n_param4 = (*_form);\nlet _e = finishRectangle((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\nreturn _e;","return vec3<f32>(0f, 0f, 0f);\n}","fn modelUnder() -> f32 {","return fUnder;","return 1f;\n}","fn physicalSpecular() -> bool {","if PHYSICAL_SPECULAR {","return false;","if MODEL_EYE {","return ((unnamed_1.uModelParams[1i][2u]) > 0.5f);","fn highlightTint(_specColor: ptr<function, vec3<f32>>, _voh: ptr<function, f32>, _metal: ptr<function, f32>) -> vec3<f32> {\nvar _edge: f32;\nvar _reflects: bool;","var _local: f32;\n_edge = pow((1f - (*_voh)), 5f);\n_reflects = (max(max((*_specColor)[0u], (*_specColor)[1u]), (*_specColor)[2u]) > 0f);\nlet _e = (*_specColor);\nlet _e1 = physicalSpecular();\nif (_e1 && _reflects) {\n_local = _edge;\n} else {\n_local = (_edge * (*_metal));\n}\nreturn mix(_e, vec3<f32>(1f, 1f, 1f), vec3(_local));\n}","fn specularLobe(_ndh: ptr<function, f32>, _roughness: ptr<function, f32>) -> f32 {\nvar _a: f32;\nvar _a2_: f32;\nvar _d: f32;\n_a = max(((*_roughness) * (*_roughness)), 0.01f);\n_a2_ = (_a * _a);\n_d = ((((*_ndh) * (*_ndh)) * (_a2_ - 1f)) + 1f);\nreturn ((_a2_ * _a2_) / max((_d * _d), 0.00000001f));\n}","fn lobeShare(_ndl: ptr<function, f32>, _roughness: ptr<function, f32>) -> f32 {\nvar _a: f32;\n_a = max(((*_roughness) * (*_roughness)), 0.01f);\nreturn ((*_ndl) / ((*_ndl) + (_a * (1f - (*_ndl)))));\n}","fn smithMasking(_ndl: ptr<function, f32>, _ndv: ptr<function, f32>, _alpha: ptr<function, f32>) -> f32 {\nvar _a2: f32;\n_a2 = ((*_alpha) * (*_alpha));\nreturn (0.5f / max((((*_ndl) * sqrt(((((*_ndv) * (*_ndv)) * (1f - _a2)) + _a2))) + ((*_ndv) * sqrt(((((*_ndl) * (*_ndl)) * (1f - _a2)) + _a2)))), 0.00001f));\n}","fn ggxLobe(_ndh: ptr<function, f32>, _alpha: ptr<function, f32>) -> f32 {\nvar _a2: f32;\nvar _d: f32;\n_a2 = ((*_alpha) * (*_alpha));\n_d = ((((*_ndh) * (*_ndh)) * (_a2 - 1f)) + 1f);","return (_a2 / ((3.1415927f * _d) * _d));\n}","fn physicalLobe(_ndh: ptr<function, f32>, _ndl: ptr<function, f32>, _ndv: ptr<function, f32>, _roughness: ptr<function, f32>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) -> f32 {\nvar _grow: f32;\nvar _alpha: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_alpha = min((max(((*_roughness) * (*_roughness)), 0.01f) + _grow), 1f);\n_param = (*_ndh);\n_param1 = _alpha;\nlet _e = ggxLobe((&_param), (&_param1));\nlet _e1 = (*_ndv);\n_param2 = (*_ndl);\n_param3 = max(_e1, 0.0001f);\n_param4 = _alpha;\nlet _e2 = smithMasking((&_param2), (&_param3), (&_param4));\nreturn (((3.1415927f * _e) * _e2) * (*_ndl));\n}","fn standardLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _ndl: f32;\nvar _h: vec3<f32>;\nvar _ndh: f32;\nvar _lobe: f32;\nvar _local: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _local1: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;","var _param12: f32;\nvar _param13: f32;\nvar _tint: vec3<f32>;\nvar _param14: vec3<f32>;","var _param15: f32;\nvar _param16: f32;\nvar _local2: vec3<f32>;\n_ndl = max(dot(mNormal, (*_l)), 0f);\n_h = normalize(((*_l) + mToEye));\n_ndh = max(dot(mNormal, _h), 0f);\nlet _e = physicalSpecular();\nif _e {\nlet _e1 = mNormal;\nlet _e2 = mToEye;\n_param = _ndh;\n_param1 = _ndl;\n_param2 = dot(_e1, _e2);\n_param3 = mRoughness;\n_param4 = (*_sourceRadius);\n_param5 = (*_dist);\nlet _e3 = physicalLobe((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5));","_local = _e3;\n} else {\n_param6 = _ndl;\n_param7 = mRoughness;\nlet _e4 = lobeShare((&_param6), (&_param7));\nif ((*_sourceRadius) > 0f) {\n_param8 = _ndh;","_param9 = mRoughness;\n_param10 = (*_sourceRadius);\n_param11 = (*_dist);\nlet _e5 = sphereLobe((&_param8), (&_param9), (&_param10), (&_param11));\n_local1 = _e5;\n} else {\n_param12 = _ndh;\n_param13 = mRoughness;","let _e6 = specularLobe((&_param12), (&_param13));\n_local1 = _e6;\n}\n_local = (_e4 * _local1);\n}\n_lobe = _local;","let _e7 = mToEye;","let _e8 = _h;\n_param14 = mSpecColor;\n_param15 = max(dot(_e7, _e8), 0f);\n_param16 = mMetal;\nlet _e9 = highlightTint((&_param14), (&_param15), (&_param16));\n_tint = _e9;\nmDiffuse = ((mAlbedo * _ndl) * (1f - mMetal));\nif (_ndl > 0f) {\n_local2 = (_tint * _lobe);\n} else {\n_local2 = vec3<f32>(0f, 0f, 0f);\n}\nmSpecular = _local2;\nreturn;\n}","fn coatFresnel(_cosine: ptr<function, f32>) -> f32 {\nreturn (0.04f + (0.96f * pow((1f - (*_cosine)), 5f)));\n}","fn finishLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _h: vec3<f32>;\nvar _coat: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: vec3<f32>;\nvar _param11: f32;","_param = (*_l);\n_param1 = (*_sourceRadius);\n_param2 = (*_dist);\nstandardLight((&_param), (&_param1), (&_param2));","_h = normalize(((*_l) + mToEye));\nlet _e = fCoat;\n_param3 = max(dot(mToEye, _h), 0f);\nlet _e1 = coatFresnel((&_param3));","let _e2 = fCoatNormal;\nlet _e3 = (*_l);\nlet _e4 = fCoatNormal;\nlet _e5 = mToEye;\n_param4 = max(dot(fCoatNormal, _h), 0f);\n_param5 = max(dot(_e2, _e3), 0f);","_param6 = dot(_e4, _e5);\n_param7 = fCoatRoughness;\n_param8 = (*_sourceRadius);\n_param9 = (*_dist);\nlet _e6 = physicalLobe((&_param4), (&_param5), (&_param6), (&_param7), (&_param8), (&_param9));\n_coat = ((_e * _e1) * _e6);\nlet _e7 = _coat;\nlet _e8 = mNormal;\nlet _e9 = (*_l);\n_param10 = (*_l);\n_param11 = max(dot(_e8, _e9), 0f);\nlet _e10 = finishSheen((&_param10), (&_param11));\nmOver = (vec3(_e7) + _e10);\nmDiffuse = (mDiffuse * fUnder);\nmSpecular = ((mSpecular * fUnder) + mOver);\nreturn;\n}","fn eyeLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _axis: vec3<f32>;\nvar _irisNormal: vec3<f32>;\nvar _lit: vec3<f32>;\nvar _ndl: f32;\nvar _h: vec3<f32>;\nvar _ndh: f32;\nvar _ndv: f32;\nvar _grow: f32;\nvar _alpha: f32;\nvar _f: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\n_axis = unnamed_1.uModelParams[1i].xyz;\n_irisNormal = normalize(((_axis * (2f * dot(mNormal, _axis))) - mNormal));\n_lit = normalize(mix(mNormal, _irisNormal, vec3(eIris)));\nmDiffuse = ((mAlbedo * max(dot(_lit, (*_l)), 0f)) * (1f - mMetal));\n_ndl = max(dot(mNormal, (*_l)), 0f);\n_h = normalize(((*_l) + mToEye));\n_ndh = max(dot(mNormal, _h), 0f);\n_ndv = max(dot(mNormal, mToEye), 0.0001f);\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_alpha = min((max((mRoughness * mRoughness), 0.01f) + _grow), 1f);\n_f = (0.020688685f + (0.9793113f * pow((1f - max(dot(mToEye, _h), 0f)), 5f)));\nlet _e = _f;\n_param = _ndl;\n_param1 = _ndv;\n_param2 = _alpha;\nlet _e1 = smithMasking((&_param), (&_param1), (&_param2));\n_param3 = _ndh;\n_param4 = _alpha;\nlet _e2 = ggxLobe((&_param3), (&_param4));","mSpecular = vec3(((((3.1415927f * _e) * _e1) * _e2) * _ndl));\nreturn;\n}","fn skinLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _c: f32;\nvar _ring: vec3<f32>;\nvar _through: vec3<f32>;\nvar _ndl: f32;\nvar _h: vec3<f32>;\nvar _ndh: f32;\nvar _ndv: f32;\nvar _grow: f32;\nvar _alpha: f32;\nvar _oil: f32;\nvar _f: f32;\nvar _masking: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _lobe: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\n_c = dot(mNormal, (*_l));\n_ring = ((((sKappa * _c) + (sSpread * sqrt((vec3((_c * _c)) + sSoften2_)))) + sFloor) * 0.5f);\n_through = ((exp((vec3(-(sThickness)) / sDistance)) * (unnamed_1.uModelParams[1i][0u])) * max(-(_c), 0f));\nsFront = ((mAlbedo * _ring) * (1f - mMetal));\nsThrough = ((mAlbedo * _through) * (1f - mMetal));\nmDiffuse = (sFront + sThrough);\n_ndl = max(_c, 0f);\n_h = normalize(((*_l) + mToEye));\n_ndh = max(dot(mNormal, _h), 0f);\n_ndv = max(dot(mNormal, mToEye), 0.0001f);\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_alpha = min((max((mRoughness * mRoughness), 0.01f) + _grow), 1f);\n_oil = min((max(((0.36f * mRoughness) * mRoughness), 0.01f) + _grow), 1f);\n_f = (0.027777778f + (0.9722222f * pow((1f - max(dot(mToEye, _h), 0f)), 5f)));\n_param = _ndl;\n_param1 = _ndv;\n_param2 = _alpha;\nlet _e = smithMasking((&_param), (&_param1), (&_param2));\n_masking = _e;","_param3 = _ndh;\n_param4 = _alpha;\nlet _e1 = ggxLobe((&_param3), (&_param4));\n_param5 = _ndh;\n_param6 = _oil;","let _e2 = ggxLobe((&_param5), (&_param6));","_lobe = ((0.85f * _e1) + (0.15f * _e2));\nmSpecular = vec3(((((3.1415927f * _f) * _masking) * _lobe) * _ndl));","mDiffuse = vec3<f32>(0f, 0f, 0f);","mSpecular = vec3<f32>(0f, 0f, 0f);","return;\n}","fn hairAcross() -> vec3<f32> {\nvar _across: vec3<f32>;\nvar _length2_: f32;\nvar _local: vec3<f32>;\n_across = (mToEye - (mTangent * dot(mTangent, mToEye)));\n_length2_ = dot(_across, _across);\nif (_length2_ > 0.00000001f) {\n_local = (_across * inverseSqrt(_length2_));\n} else {\n_local = mNormal;\n}\nreturn _local;\n}","fn hairFresnel(_cosine: ptr<function, f32>) -> f32 {\nvar _c: f32;\n_c = (1f - clamp((*_cosine), 0f, 1f));\nreturn (0.04652057f + (((((0.9534794f * _c) * _c) * _c) * _c) * _c));\n}","fn hairLongitudinal(_beta: ptr<function, f32>, _x: ptr<function, f32>) -> f32 {\nreturn (exp((((-0.5f * (*_x)) * (*_x)) / ((*_beta) * (*_beta)))) / (2.5066283f * (*_beta)));\n}","fn hairLobes(_l: ptr<function, vec3<f32>>, _grow: ptr<function, f32>, _backlit: ptr<function, f32>) {\nvar _t: vec3<f32>;\nvar _sinI: f32;\nvar _sinO: f32;\nvar _cosD: f32;\nvar _lp: vec3<f32>;\nvar _vp: vec3<f32>;\nvar _cosPhi: f32;\nvar _cosHalfPhi: f32;\nvar _beta: f32;\nvar _x: f32;\nvar _r: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _a: f32;\nvar _h: f32;\nvar _fTT: f32;\nvar _param3: f32;\nvar _tt: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _ttPower: f32;\nvar _fTRT: f32;\nvar _param6: f32;\nvar _trt: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _fibre: vec3<f32>;","var _wrapped: f32;\n_t = mTangent;","_sinI = clamp(dot(_t, (*_l)), -1f, 1f);\n_sinO = clamp(dot(_t, mToEye), -1f, 1f);","_cosD = max(cos((0.5f * abs((asin(_sinO) - asin(_sinI))))), 0.001f);\n_lp = ((*_l) - (_t * _sinI));","_vp = (mToEye - (_t * _sinO));\n_cosPhi = (dot(_lp, _vp) * inverseSqrt(((dot(_lp, _lp) * dot(_vp, _vp)) + 0.0001f)));","_cosHalfPhi = sqrt(clamp((0.5f + (0.5f * _cosPhi)), 0f, 1f));\n_beta = max((mRoughness * mRoughness), 0.05f);\n_x = (_sinI + _sinO);\nlet _e = _x;\nlet _e1 = hShift;\n_param = (_beta + (*_grow));\n_param1 = (_e + (2f * _e1));\nlet _e2 = hairLongitudinal((&_param), (&_param1));\nlet _e3 = _cosHalfPhi;\n_param2 = sqrt(clamp((0.5f + (0.5f * dot((*_l), mToEye))), 0f, 1f));\nlet _e4 = hairFresnel((&_param2));\n_r = ((((_e2 * 0.25f) * _e3) * _e4) * hSpecular);\n_a = (1f / ((1.19f / _cosD) + (0.36f * _cosD)));\n_h = (_cosHalfPhi * (1f + (_a * (0.6f - (0.8f * _cosPhi)))));\n_param3 = (_cosD * sqrt(clamp((1f - (_h * _h)), 0f, 1f)));\nlet _e5 = hairFresnel((&_param3));\n_fTT = _e5;\nlet _e6 = _x;\nlet _e7 = hShift;\n_param4 = ((0.5f * _beta) + (*_grow));\n_param5 = (_e6 - _e7);\nlet _e8 = hairLongitudinal((&_param4), (&_param5));","_tt = ((((_e8 * exp(((-3.65f * _cosPhi) - 3.98f))) * (1f - _fTT)) * (1f - _fTT)) * (*_backlit));\n_ttPower = ((0.5f * sqrt(clamp((1f - (((_h * _h) * _a) * _a)), 0f, 1f))) / _cosD);\n_param6 = (0.5f * _cosD);\nlet _e9 = hairFresnel((&_param6));\n_fTRT = _e9;\nlet _e10 = _x;","let _e11 = hShift;\n_param7 = ((2f * _beta) + (*_grow));\n_param8 = (_e10 - (3f * _e11));\nlet _e12 = hairLongitudinal((&_param7), (&_param8));\n_trt = ((((_e12 * exp(((17f * _cosPhi) - 16.78f))) * (1f - _fTRT)) * (1f - _fTRT)) * _fTRT);\n_fibre = max(mAlbedo, vec3<f32>(0.0001f, 0.0001f, 0.0001f));\nmSpecular = (((vec3(_r) + (pow(_fibre, vec3(_ttPower)) * _tt)) + (pow(_fibre, vec3((0.8f / _cosD))) * _trt)) * 3.1415927f);\nlet _e13 = hairAcross();\n_wrapped = clamp(((dot(_e13, (*_l)) + 1f) * 0.25f), 0f, 1f);\nmDiffuse = ((sqrt(mAlbedo) * (unnamed_1.uModelParams[0i][1u])) * mix(_wrapped, (1f - abs(_sinI)), 0.33f));","fn hairLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","let _e = (*_sourceRadius);\nlet _e1 = (*_dist);\n_param = (*_l);\n_param1 = (_e / max((2f * _e1), 0.001f));\n_param2 = (unnamed_1.uModelParams[0i][2u]);\nhairLobes((&_param), (&_param1), (&_param2));\nreturn;\n}","fn anisotropicLift(_along: ptr<function, f32>, _across: ptr<function, f32>, _d: ptr<function, f32>) -> f32 {\nvar _distribution: f32;\nif (aLift <= 0f) {\nreturn 1f;\n}\n_distribution = (1f / max(((((3.1415927f * (*_along)) * (*_across)) * (*_d)) * (*_d)), 0.00000001f));\nreturn (1f + (aLift * min((3f / _distribution), sqrt(_distribution))));\n}","fn anisotropicLobe(_h: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) -> f32 {\nvar _alpha: f32;\nvar _alongWidth: f32;\nvar _grow: f32;\nvar _alongWide: f32;\nvar _acrossWide: f32;\nvar _energy: f32;\nvar _x: f32;\nvar _y: f32;\nvar _z: f32;\nvar _d: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","_alpha = max((mRoughness * mRoughness), 0.01f);\n_alongWidth = (_alpha + (((1f - _alpha) * aStrength) * aStrength));\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_alongWide = clamp((_alongWidth + _grow), _alongWidth, 1f);\n_acrossWide = clamp((_alpha + _grow), _alpha, 1f);\n_energy = ((_alongWidth / _alongWide) * (_alpha / _acrossWide));\n_x = (dot(aAlong, (*_h)) / _alongWide);\n_y = (dot(aAcross, (*_h)) / _acrossWide);\n_z = dot(mNormal, (*_h));\n_d = (((_x * _x) + (_y * _y)) + (_z * _z));\nlet _e = _energy;\nlet _e1 = _d;\nlet _e2 = _d;\n_param = _alongWide;\n_param1 = _acrossWide;\n_param2 = _d;\nlet _e3 = anisotropicLift((&_param), (&_param1), (&_param2));","return ((_e / max((_e1 * _e2), 0.00000001f)) * _e3);","fn anisotropicPhysical(_l: ptr<function, vec3<f32>>, _h: ptr<function, vec3<f32>>, _ndl: ptr<function, f32>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) -> f32 {\nvar _alpha: f32;\nvar _alongWidth: f32;\nvar _grow: f32;\nvar _along: f32;\nvar _across: f32;","var _x: f32;\nvar _y: f32;\nvar _z: f32;\nvar _d: f32;\nvar _distribution: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _ndv: f32;\nvar _viewed: f32;\nvar _lit: f32;\n_alpha = max((mRoughness * mRoughness), 0.01f);\n_alongWidth = (_alpha + (((1f - _alpha) * aStrength) * aStrength));\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_along = clamp((_alongWidth + _grow), _alongWidth, 1f);\n_across = clamp((_alpha + _grow), _alpha, 1f);\n_x = (dot(aAlong, (*_h)) / _along);","_y = (dot(aAcross, (*_h)) / _across);\n_z = dot(mNormal, (*_h));\n_d = (((_x * _x) + (_y * _y)) + (_z * _z));\nlet _e = _along;\nlet _e1 = _across;\nlet _e2 = _d;\nlet _e3 = _d;\n_param = _along;\n_param1 = _across;\n_param2 = _d;\nlet _e4 = anisotropicLift((&_param), (&_param1), (&_param2));\n_distribution = ((1f / max(((((3.1415927f * _e) * _e1) * _e2) * _e3), 0.00000001f)) * _e4);\n_ndv = max(dot(mNormal, mToEye), 0.0001f);\n_viewed = ((*_ndl) * length(vec3<f32>((_along * dot(aAlong, mToEye)), (_across * dot(aAcross, mToEye)), _ndv)));\n_lit = (_ndv * length(vec3<f32>((_along * dot(aAlong, (*_l))), (_across * dot(aAcross, (*_l))), (*_ndl))));\nreturn (((3.1415927f * _distribution) * (0.5f / max((_viewed + _lit), 0.00001f))) * (*_ndl));\n}","fn anisotropicLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _ndl: f32;\nvar _h: vec3<f32>;\nvar _tint: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _lobe: f32;\nvar _local: f32;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;","var _param12: f32;\nvar _local1: vec3<f32>;\n_ndl = max(dot(mNormal, (*_l)), 0f);\n_h = normalize(((*_l) + mToEye));\nlet _e = mToEye;\nlet _e1 = _h;\n_param = mSpecColor;","_param1 = max(dot(_e, _e1), 0f);","_param2 = mMetal;\nlet _e2 = highlightTint((&_param), (&_param1), (&_param2));\n_tint = _e2;\nmDiffuse = ((mAlbedo * _ndl) * (1f - mMetal));\nlet _e3 = physicalSpecular();\nif _e3 {\n_param3 = (*_l);\n_param4 = _h;\n_param5 = _ndl;\n_param6 = (*_sourceRadius);\n_param7 = (*_dist);\nlet _e4 = anisotropicPhysical((&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\n_local = _e4;\n} else {\n_param8 = _h;\n_param9 = (*_sourceRadius);\n_param10 = (*_dist);\nlet _e5 = anisotropicLobe((&_param8), (&_param9), (&_param10));\n_param11 = _ndl;\n_param12 = mRoughness;\nlet _e6 = lobeShare((&_param11), (&_param12));\n_local = (_e5 * _e6);\n}\n_lobe = _local;","if (_ndl > 0f) {\n_local1 = (_tint * _lobe);\n} else {\n_local1 = vec3<f32>(0f, 0f, 0f);\n}\nmSpecular = _local1;\nreturn;\n}","fn modelLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {","var _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _param3: vec3<f32>;\nvar _param4: f32;\nvar _param5: f32;","var _param6: vec3<f32>;\nvar _param7: f32;\nvar _param8: f32;","var _param9: vec3<f32>;\nvar _param10: f32;\nvar _param11: f32;","var _param12: vec3<f32>;\nvar _param13: f32;\nvar _param14: f32;","var _param15: vec3<f32>;\nvar _param16: f32;\nvar _param17: f32;","if MODEL_ANISOTROPIC {","_param = (*_l);\n_param1 = (*_sourceRadius);\n_param2 = (*_dist);\nanisotropicLight((&_param), (&_param1), (&_param2));\nreturn;","_param3 = (*_l);\n_param4 = (*_sourceRadius);\n_param5 = (*_dist);\nhairLight((&_param3), (&_param4), (&_param5));\nreturn;","_param6 = (*_l);\n_param7 = (*_sourceRadius);\n_param8 = (*_dist);\nskinLight((&_param6), (&_param7), (&_param8));\nreturn;","_param9 = (*_l);\n_param10 = (*_sourceRadius);\n_param11 = (*_dist);\neyeLight((&_param9), (&_param10), (&_param11));\nreturn;","_param12 = (*_l);","_param13 = (*_sourceRadius);\n_param14 = (*_dist);\nfinishLight((&_param12), (&_param13), (&_param14));\nreturn;","_param15 = (*_l);\n_param16 = (*_sourceRadius);\n_param17 = (*_dist);\nstandardLight((&_param15), (&_param16), (&_param17));\nreturn;\n}","fn modelOverStandard() -> bool {","fn areaLightAdd(_centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _color: ptr<function, vec3<f32>>, _form: ptr<function, f32>, _occl: ptr<function, f32>, _glass: ptr<function, vec3<f32>>, _n: ptr<function, vec3<f32>>, _albedo: ptr<function, vec3<f32>>, _metal: ptr<function, f32>, _specColor: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _modelled: ptr<function, bool>, _lampOpen: ptr<function, vec3<f32>>, _lampShadowed: ptr<function, vec3<f32>>) {\nvar _overStandard: bool;\nvar _areaL: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _areaModel: vec3<f32>;\nvar _under: f32;\nvar _areaDiffuse: vec3<f32>;\nvar _c0: vec3<f32>;\nvar _c1: vec3<f32>;\nvar _c2: vec3<f32>;\nvar _c3: vec3<f32>;","var _toEyeArea: vec3<f32>;\nvar _coverage: f32;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: f32;\nvar _param7: vec3<f32>;","var _param8: vec3<f32>;\nvar _param9: vec3<f32>;\nvar _param10: vec3<f32>;\nvar _areaDfg: vec2<f32>;\nvar _param11: f32;","var _param12: f32;\nvar _areaSpec: vec3<f32>;","var _areaHighlight: vec3<f32>;\nvar _areaOver: vec3<f32>;\nvar _param13: vec3<f32>;\nvar _param14: vec3<f32>;","var _param15: vec3<f32>;\nvar _param16: vec2<f32>;\nvar _param17: f32;\nlet _e = modelOverStandard();\n_overStandard = _e;\nif ((*_modelled) && !(_overStandard)) {","_areaL = normalize(((*_centre) - vWorldPos_1));","_param = _areaL;\n_param1 = 0f;\n_param2 = 0f;\nmodelLight((&_param), (&_param1), (&_param2));","hairUnder();","_areaModel = (((mDiffuse * ((*_form) / max(dot((*_n), _areaL), 0.001f))) + (mSpecular * (*_form))) * (*_color));\n(*_lampOpen) = ((*_lampOpen) + _areaModel);\n(*_lampShadowed) = ((*_lampShadowed) + ((_areaModel * (*_occl)) * (*_glass)));\nreturn;\n}\nlet _e1 = modelUnder();\n_under = _e1;\n_areaDiffuse = (((((*_albedo) * (*_color)) * (*_form)) * (1f - (*_metal))) * _under);","(*_lampOpen) = ((*_lampOpen) + _areaDiffuse);\n(*_lampShadowed) = ((*_lampShadowed) + ((_areaDiffuse * (*_occl)) * (*_glass)));\nif ((surfaceSpecular > 0f) || ((*_metal) > 0f)) {\n_c0 = (((*_centre) - ((*_right) * (*_halfSize)[0u])) + ((*_up) * (*_halfSize)[1u]));\n_c1 = (((*_centre) + ((*_right) * (*_halfSize)[0u])) + ((*_up) * (*_halfSize)[1u]));\n_c2 = (((*_centre) + ((*_right) * (*_halfSize)[0u])) - ((*_up) * (*_halfSize)[1u]));\n_c3 = (((*_centre) - ((*_right) * (*_halfSize)[0u])) - ((*_up) * (*_halfSize)[1u]));\n_toEyeArea = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_param3 = (*_n);\n_param4 = vWorldPos_1;\n_param5 = _toEyeArea;\n_param6 = (*_roughness);\n_param7 = _c0;\n_param8 = _c1;\n_param9 = _c2;\n_param10 = _c3;\nlet _e2 = quadCoverage((&_param3), (&_param4), (&_param5), (&_param6), (&_param7), (&_param8), (&_param9), (&_param10));\n_coverage = _e2;\nif (_coverage > 0f) {\n_param11 = max(dot((*_n), _toEyeArea), 0f);\n_param12 = (*_roughness);\nlet _e3 = envBrdfApprox((&_param11), (&_param12));\n_areaDfg = _e3;\n_areaSpec = (((*_specColor) * _areaDfg[0u]) + vec3(_areaDfg[1u]));\n_areaHighlight = (((_areaSpec * (*_color)) * _coverage) * _under);\n(*_lampOpen) = ((*_lampOpen) + _areaHighlight);\n(*_lampShadowed) = ((*_lampShadowed) + ((_areaHighlight * (*_occl)) * (*_glass)));\n}\n}\nif _overStandard {\n_param13 = (*_centre);\n_param14 = (*_right);\n_param15 = (*_up);\n_param16 = (*_halfSize);\n_param17 = (*_form);\nlet _e4 = modelRectangle((&_param13), (&_param14), (&_param15), (&_param16), (&_param17));\n_areaOver = (_e4 * (*_color));\n(*_lampOpen) = ((*_lampOpen) + _areaOver);\n(*_lampShadowed) = ((*_lampShadowed) + ((_areaOver * (*_occl)) * (*_glass)));","}\nreturn;\n}","fn areaSignedForm(_n: ptr<function, vec3<f32>>, _centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>) -> f32 {\nvar _c0: vec3<f32>;\nvar _c1: vec3<f32>;\nvar _c2: vec3<f32>;\nvar _c3: vec3<f32>;","var _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\n_c0 = (((*_centre) - ((*_right) * (*_halfSize)[0u])) + ((*_up) * (*_halfSize)[1u]));\n_c1 = (((*_centre) + ((*_right) * (*_halfSize)[0u])) + ((*_up) * (*_halfSize)[1u]));\n_c2 = (((*_centre) + ((*_right) * (*_halfSize)[0u])) - ((*_up) * (*_halfSize)[1u]));\n_c3 = (((*_centre) - ((*_right) * (*_halfSize)[0u])) - ((*_up) * (*_halfSize)[1u]));\n_param = (*_n);\n_param1 = vWorldPos_1;\n_param2 = _c0;\n_param3 = _c1;\n_param4 = _c2;\n_param5 = _c3;\nlet _e = quadFormFactor((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\nreturn _e;\n}","fn barnDoorLimit(_p: ptr<function, f32>, _height: ptr<function, f32>, _halfSize: ptr<function, f32>, _tipOut: ptr<function, f32>, _tipUp: ptr<function, f32>) -> f32 {\nvar _tipAt: f32;\nvar _phi: bool;\n_tipAt = ((*_halfSize) + (*_tipOut));\nif ((*_height) > (*_tipUp)) {\nreturn ((((*_height) * _tipAt) - ((*_tipUp) * (*_p))) / ((*_height) - (*_tipUp)));\n}\nlet _e = ((*_p) > (*_halfSize));\n_phi = _e;\nif _e {\n_phi = (((*_height) * (*_tipOut)) < ((*_tipUp) * ((*_p) - (*_halfSize))));","}\nif _phi {\nreturn -1000000000f;\n}\nreturn 1000000000f;\n}","fn areaBarnDoors(_centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _doors: ptr<function, vec2<f32>>) -> bool {\nvar _toFragment: vec3<f32>;\nvar _height: f32;\nvar _tipOut: f32;\nvar _tipUp: f32;\nvar _p: vec2<f32>;\nvar _hi: vec2<f32>;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _lo: vec2<f32>;\nvar _param10: f32;\nvar _param11: f32;","var _param12: f32;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\nvar _param16: f32;\nvar _param17: f32;\nvar _param18: f32;\nvar _param19: f32;\nvar _phi: bool;\nif ((*_doors)[1u] <= 0f) {\nreturn true;\n}\n_toFragment = (vWorldPos_1 - (*_centre));\n_height = dot(_toFragment, cross((*_right), (*_up)));\nif (_height <= 0f) {\nreturn true;\n}\n_tipOut = ((*_doors)[1u] * sqrt(max((1f - ((*_doors)[0u] * (*_doors)[0u])), 0f)));\n_tipUp = ((*_doors)[1u] * (*_doors)[0u]);\n_p = vec2<f32>(dot(_toFragment, (*_right)), dot(_toFragment, (*_up)));\nlet _e = (*_halfSize)[0u];\n_param = _p[0u];\n_param1 = _height;","_param2 = (*_halfSize)[0u];","_param3 = _tipOut;\n_param4 = _tipUp;\nlet _e1 = barnDoorLimit((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\nlet _e2 = (*_halfSize)[1u];\n_param5 = _p[1u];\n_param6 = _height;\n_param7 = (*_halfSize)[1u];\n_param8 = _tipOut;\n_param9 = _tipUp;\nlet _e3 = barnDoorLimit((&_param5), (&_param6), (&_param7), (&_param8), (&_param9));\n_hi = vec2<f32>(min(_e, _e1), min(_e2, _e3));\nlet _e4 = (*_halfSize)[0u];\n_param10 = -(_p[0u]);\n_param11 = _height;\n_param12 = (*_halfSize)[0u];\n_param13 = _tipOut;\n_param14 = _tipUp;\nlet _e5 = barnDoorLimit((&_param10), (&_param11), (&_param12), (&_param13), (&_param14));\nlet _e6 = (*_halfSize)[1u];\n_param15 = -(_p[1u]);\n_param16 = _height;\n_param17 = (*_halfSize)[1u];\n_param18 = _tipOut;\n_param19 = _tipUp;\nlet _e7 = barnDoorLimit((&_param15), (&_param16), (&_param17), (&_param18), (&_param19));\n_lo = vec2<f32>(max(-(_e4), -(_e5)), max(-(_e6), -(_e7)));\nlet _e8 = (_hi[0u] <= _lo[0u]);\n_phi = _e8;\nif !(_e8) {\n_phi = (_hi[1u] <= _lo[1u]);\n}\nif _phi {\nreturn false;\n}\n(*_centre) = ((*_centre) + (((*_right) * (0.5f * (_lo[0u] + _hi[0u]))) + ((*_up) * (0.5f * (_lo[1u] + _hi[1u])))));\n(*_halfSize) = ((_hi - _lo) * 0.5f);\nreturn true;\n}","fn clusterTexel(_texel: ptr<function, i32>) -> vec4<u32> {\nlet _e = textureLoad(uClusterTable_t, vec2<i32>(((*_texel) & 511i), ((*_texel) >> bitcast<u32>(9i))), 0i);\nreturn _e;\n}","fn driftLightShare(_world: ptr<function, vec3<f32>>) -> f32 {\nvar _away: f32;\nif (unnamed_2.uDriftLight[0u] <= 0f) {\nreturn 0f;","}\n_away = distance((*_world), unnamed_2.uCameraPos);\nreturn (smoothstep((unnamed_2.uDriftLight[1u] - unnamed_2.uDriftLight[2u]), unnamed_2.uDriftLight[1u], _away) * unnamed_2.uDriftLight[0u]);\n}","fn reflectionSurfaceOut(_probe: ptr<function, vec3<f32>>, _tint: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _occlusion: ptr<function, f32>, _air: ptr<function, f32>) {\nvar _keep: vec3<f32>;\nvar _param: f32;\nvar _param1: f32;\n_keep = vec3(((*_occlusion) * (1f - (*_air))));\nif (unnamed_1.uFogEnabled != 0i) {\n_param = distance(vWorldPos_1, unnamed_2.uCameraPos);","_param1 = vWorldPos_1[1u];\nlet _e = waterTint((&_param), (&_param1));\n_keep = (_keep * _e);\n}\nlet _e1 = ((*_probe) * _keep);\noutReflectedProbe = vec4<f32>(_e1.x, _e1.y, _e1.z, (*_roughness));\nlet _e2 = ((*_tint) * _keep);\noutReflectedTint = vec4<f32>(_e2.x, _e2.y, _e2.z, 1f);\nreturn;\n}","fn reflectionAir() -> f32 {\nvar _local: f32;\nvar _param: f32;\nvar _param1: f32;\nif (unnamed_1.uFogEnabled != 0i) {\n_param = distance(vWorldPos_1, unnamed_2.uCameraPos);","_param1 = vWorldPos_1[1u];\nlet _e = mediumFog((&_param), (&_param1));\n_local = _e;\n} else {\n_local = 0f;\n}\nreturn _local;\n}","fn modelReflected(_probe: ptr<function, vec3<f32>>, _tint: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>) {","if (fRoomShare > 0f) {","(*_probe) = (fRoom * fRoomShare);\n(*_tint) = vec3(fRoomShare);\n(*_roughness) = fCoatRoughness;\n}","fn mirrored_3() -> bool {","var _phi: bool;\nvar _phi1: bool;","if SURFACE_MIRROR {","let _e = ((unnamed_1.uMirror[1i][2u]) > 0f);\n_phi = _e;\nif _e {\n_phi = (unnamed_1.uSeeThrough[0u] <= 0f);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif _e1 {","_phi1 = (unnamed_1.uSeeThrough[2u] <= 0f);\n}\nreturn _phi1;","fn mirrorSeen(_n: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>) -> vec4<f32> {\nvar _plane: vec3<f32>;\nvar _reach: f32;\nvar _off: f32;\nvar _level: f32;\nvar _share: f32;\nvar _toEye: vec3<f32>;\nvar _dist: f32;\nvar _lens: f32;\nvar _at: vec2<f32>;","var _tilt: vec3<f32>;\nvar _moved: vec3<f32>;\nvar _size: vec2<f32>;\nvar _square: vec2<f32>;\nvar _wide: f32;\nvar _lod: f32;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _along: vec2<f32>;\nvar _local: vec2<f32>;","var _reachOut: vec2<f32>;\nvar _sum: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: f32;\nlet _e = mirrored_3();\nif _e {\n_plane = unnamed_1.uMirror[0i].xyz;\n_reach = (unnamed_1.uMirror[1i][3u]);\n_off = abs((dot(_plane, vWorldPos_1) + (unnamed_1.uMirror[0i][3u])));\n_level = dot((*_n), _plane);\n_share = (((unnamed_1.uMirror[1i][2u]) * (1f - smoothstep((0.5f * _reach), _reach, _off))) * smoothstep(0.55f, 0.9f, _level));\nif (_share <= 0f) {\nreturn vec4<f32>(0f, 0f, 0f, 0f);\n}\n_toEye = (unnamed_2.uCameraPos - vWorldPos_1);\n_dist = length(_toEye);","_toEye = (_toEye / vec3(max(_dist, 0.0001f)));\n_lens = (0.75f / (_dist + 1f));\n_at = ((gl_FragCoord_1.xy * unnamed_1.uMirror[1i].xy) + step(unnamed_1.uMirror[1i].xy, vec2<f32>(0f, 0f)));\n_tilt = ((*_n) - (_plane * _level));\nlet _e1 = unnamed_2.uView;\n_moved = (mat3x3<f32>(_e1[0].xyz, _e1[1].xyz, _e1[2].xyz) * ((_tilt * dot(_toEye, _plane)) - (_plane * dot(_toEye, _tilt))));\n_size = vec2<f32>(vec2<i32>(textureDimensions(uRefractScene_t, 0i)));\n_square = vec2<f32>((_size[1u] / _size[0u]), 1f);\n_at = (_at - ((_moved.xy * _square) * (2f * _lens)));\n_wide = ((((*_roughness) * (*_roughness)) * _lens) * _size[1u]);\n_lod = log2(max((_wide * 1.5f), 1f));\nif (_lod <= 0f) {\n_param = textureSampleLevel(uRefractScene_t, uRefractScene_s, clamp(_at, vec2(0f), vec2(1f)), 0f).xyz;\n_param1 = 65504f;\nlet _e2 = heldLight((&_param), (&_param1));\nreturn vec4<f32>(_e2.x, _e2.y, _e2.z, _share);\n}\nlet _e3 = unnamed_2.uView;\n_along = (mat3x3<f32>(_e3[0].xyz, _e3[1].xyz, _e3[2].xyz) * _plane).xy;\nif (length(_along) > 0.001f) {","_local = normalize(_along);\n} else {\n_local = vec2<f32>(0f, 1f);\n}\n_along = _local;\n_reachOut = ((_along * _square) * ((_wide * min((1f / max(dot(_toEye, _plane), 0.001f)), 4f)) / _size[1u]));\n_sum = (textureSampleLevel(uRefractScene_t, uRefractScene_s, clamp((_at - (_reachOut * 1.2f)), vec2(0f), vec2(1f)), _lod).xyz * 0.18f);\n_sum = (_sum + (textureSampleLevel(uRefractScene_t, uRefractScene_s, clamp((_at - (_reachOut * 0.4f)), vec2(0f), vec2(1f)), _lod).xyz * 0.32f));\n_sum = (_sum + (textureSampleLevel(uRefractScene_t, uRefractScene_s, clamp((_at + (_reachOut * 0.4f)), vec2(0f), vec2(1f)), _lod).xyz * 0.32f));\n_sum = (_sum + (textureSampleLevel(uRefractScene_t, uRefractScene_s, clamp((_at + (_reachOut * 1.2f)), vec2(0f), vec2(1f)), _lod).xyz * 0.18f));\n_param2 = _sum;\n_param3 = 65504f;\nlet _e4 = heldLight((&_param2), (&_param3));\nreturn vec4<f32>(_e4.x, _e4.y, _e4.z, _share);\n}\nreturn vec4<f32>(0f, 0f, 0f, 0f);\n}","fn finishOver(_ambient: ptr<function, vec3<f32>>, _sun: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _mirrored: vec3<f32>;","var _seen: vec4<f32>;","var _param: vec3<f32>;\nvar _param1: f32;\nvar _dfg: vec2<f32>;\nvar _param2: f32;","var _param3: f32;\n_mirrored = reflect(-(mToEye), fCoatNormal);\nfRoom = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));\n_param = fCoatNormal;\n_param1 = fCoatRoughness;\nlet _e = mirrorSeen((&_param), (&_param1));\n_seen = _e;\nfRoom = mix(fRoom, _seen.xyz, vec3(_seen[3u]));\n_param2 = max(dot(fCoatNormal, mToEye), 0f);\n_param3 = fCoatRoughness;\nlet _e1 = envBrdfApprox((&_param2), (&_param3));\n_dfg = _e1;\nfRoomShare = (fCoat * ((0.04f * _dfg[0u]) + _dfg[1u]));\nreturn (((fRoom * fRoomShare) + (fSheenAround * (*_ambient))) + (mOver * (*_sun)));\n}","fn modelOver(_ambient: ptr<function, vec3<f32>>, _sun: ptr<function, vec3<f32>>) -> vec3<f32> {","var _param: vec3<f32>;\nvar _param1: vec3<f32>;","_param = (*_ambient);\n_param1 = (*_sun);\nlet _e = finishOver((&_param), (&_param1));\nreturn _e;","fn modelEnvironment(_environment: ptr<function, vec3<f32>>) -> vec3<f32> {","return ((*_environment) * fUnder);","return (*_environment);\n}","fn eyeReflectance() -> f32 {\nvar _dfg: vec2<f32>;\nvar _param: f32;\nvar _param1: f32;\n_param = max(dot(mNormal, mToEye), 0f);\n_param1 = (unnamed_1.uModelParams[0i][3u]);\nlet _e = envBrdfApprox((&_param), (&_param1));\n_dfg = _e;\nreturn ((0.020688685f * _dfg[0u]) + _dfg[1u]);\n}","fn skinReflectance() -> f32 {","var _dfg: vec2<f32>;\nvar _param: f32;\nvar _param1: f32;\n_param = max(dot(mNormal, mToEye), 0f);\n_param1 = mRoughness;\nlet _e = envBrdfApprox((&_param), (&_param1));\n_dfg = _e;\nreturn ((0.027777778f * _dfg[0u]) + _dfg[1u]);\n}","fn modelReflectance(_standard: ptr<function, f32>) -> f32 {","let _e = skinReflectance();\nreturn _e;","let _e1 = eyeReflectance();\nreturn _e1;","return (*_standard);\n}","fn envSpecularEnergy(_f0_: ptr<function, f32>, _dfg: ptr<function, vec2<f32>>) -> f32 {\nvar _single: f32;\nvar _energy: f32;\nvar _missing: f32;\nvar _average: f32;","var _multi: f32;\n_single = (((*_f0_) * (*_dfg)[0u]) + (*_dfg)[1u]);\n_energy = ((*_dfg)[0u] + (*_dfg)[1u]);\n_missing = (1f - _energy);","_average = ((*_f0_) + ((1f - (*_f0_)) / 21f));\n_multi = ((_single * _average) / (1f - (_missing * _average)));\nreturn (_single + (_multi * _missing));\n}","fn mirrorOver(_environment: ptr<function, vec3<f32>>, _weight: ptr<function, f32>, _n: ptr<function, vec3<f32>>, _ndv: ptr<function, f32>, _roughness: ptr<function, f32>, _metal: ptr<function, f32>) -> f32 {\nvar _seen: vec4<f32>;","var _param: vec3<f32>;\nvar _param1: f32;\nvar _whole: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: vec2<f32>;\n_param = (*_n);\n_param1 = (*_roughness);\nlet _e = mirrorSeen((&_param), (&_param1));\n_seen = _e;\nlet _e1 = (*_metal);","_param2 = (*_ndv);\n_param3 = (*_roughness);\nlet _e2 = envBrdfApprox((&_param2), (&_param3));\n_param4 = mix(0.04f, 1f, _e1);\n_param5 = _e2;\nlet _e3 = envSpecularEnergy((&_param4), (&_param5));\n_whole = clamp(_e3, 0f, 1f);\n(*_environment) = mix((*_environment), _seen.xyz, vec3(_seen[3u]));\n(*_weight) = mix((*_weight), _whole, _seen[3u]);\nreturn _seen[3u];\n}","fn weatherSky(_environment: ptr<function, vec3<f32>>, _mirrored: ptr<function, vec3<f32>>) -> vec3<f32> {","if WEATHER {","return mix((*_environment), mix(unnamed_2.uFogColor, unnamed_2.uAmbient, vec3(smoothstep(0f, 0.7f, (*_mirrored)[1u]))), vec3(wxLevel));","fn anisotropicReflectNormal(_n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _across: vec3<f32>;\nvar _bent: vec3<f32>;\nvar _bend: f32;\n_across = cross(aAcross, mToEye);\n_bent = cross(_across, aAcross);\n_bend = (aStrength * clamp((5f * mRoughness), 0f, 1f));\nreturn normalize(mix((*_n), _bent, vec3(_bend)));\n}","fn modelReflectNormal(_n: ptr<function, vec3<f32>>) -> vec3<f32> {","_param = (*_n);\nlet _e = anisotropicReflectNormal((&_param));\nreturn _e;","return (*_n);\n}","fn modelReflects() -> bool {","return true;\n}","fn weatherWaters() -> bool {","return ((unnamed_2.uWeather[0i][1u]) > 0f);","fn reliefWaters() -> bool {","var _phi: bool;","let _e = relieved();\n_phi = _e;\nif _e {\n_phi = ((unnamed_1.uReliefMap[1i][1u]) < 1.5f);\n}\nreturn _phi;","fn weatherPolish(_polish: ptr<function, f32>) -> f32 {","return max((*_polish), wxLevel);","return (*_polish);\n}","fn reliefPolish(_reflectivity: ptr<function, f32>) -> f32 {\nvar _local: f32;\nlet _e = relieved();\nif _e {\n_local = max((*_reflectivity), ((rWet * rWet) * rWet));\n} else {\n_local = (*_reflectivity);\n}\nreturn _local;\n}","fn weatherGlint(_sun: ptr<function, vec3<f32>>) -> vec3<f32> {","var _v: vec3<f32>;\nvar _grain: vec2<f32>;\nvar _facing: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;","if ((wxSnow <= 0.5f) || (fxDistance > 9f)) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_v = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_grain = floor(((vWorldPos_1.xz * 170f) + vec2((vWorldPos_1[1u] * 90f))));","_param = (_grain + (floor((_v.xz * 7f)) * 31f));","_param1 = 71f;","let _e = fxHash((&_param), (&_param1));\n_facing = _e;\nreturn ((((*_sun) * step(0.9975f, _facing)) * 2.2f) * (1f - smoothstep(3f, 9f, fxDistance)));","fn bakedIrradianceAt(_texel: ptr<function, vec3<i32>>) -> vec3<f32> {","var _bytes: vec4<u32>;\nvar _word: u32;\nvar _scale: f32;\nlet _e = (*_texel);\n_bytes = vec4<u32>(((textureLoad(uModelMap_t, vec2<i32>(_e.x, _e.y), i32(_e.z), 0i) * 255f) + vec4(0.5f)));\n_word = (((_bytes[0u] | (_bytes[1u] << bitcast<u32>(8u))) | (_bytes[2u] << bitcast<u32>(16u))) | (_bytes[3u] << bitcast<u32>(24u)));\n_scale = exp2((f32((_word >> bitcast<u32>(27u))) - 24f));\nreturn (vec3<f32>(f32((_word & 511u)), f32(((_word >> bitcast<u32>(9u)) & 511u)), f32(((_word >> bitcast<u32>(18u)) & 511u))) * _scale);\n}","fn modelBaked(_n: ptr<function, vec3<f32>>, _albedo: ptr<function, vec3<f32>>, _metal: ptr<function, f32>) -> vec3<f32> {","var _at: vec2<f32>;","var _size: vec2<i32>;\nvar _texel: vec2<f32>;\nvar _corner: vec2<f32>;\nvar _f: vec2<f32>;\nvar _last: vec2<i32>;\nvar _lo: vec2<i32>;\nvar _hi: vec2<i32>;\nvar _irradiance: vec3<f32>;","var _param: vec3<i32>;","var _param1: vec3<i32>;\nvar _param2: vec3<i32>;\nvar _param3: vec3<i32>;\nvar _direction: vec4<f32>;\nvar _d: vec4<f32>;","if MODEL_LIGHTMAP {","if ((unnamed_1.uModelParams[1i][3u]) <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_at = (((vec2<f32>(-1f, -1f) - vec2<f32>(vGrain_1, vRelief_1)) * unnamed_1.uModelParams[0i].xy) + unnamed_1.uModelParams[0i].zw);\n_size = vec2<i32>(textureDimensions(uModelMap_t, 0i)).xy;\n_texel = ((_at * vec2<f32>(_size)) - vec2(0.5f));\n_corner = floor(_texel);\n_f = (_texel - _corner);\n_last = (_size - vec2(1i));\n_lo = clamp(vec2<i32>(_corner), vec2<i32>(0i, 0i), _last);\n_hi = clamp((vec2<i32>(_corner) + vec2(1i)), vec2<i32>(0i, 0i), _last);\n_param = vec3<i32>(_lo[0u], _lo[1u], 0i);\nlet _e = bakedIrradianceAt((&_param));\n_param1 = vec3<i32>(_hi[0u], _lo[1u], 0i);\nlet _e1 = bakedIrradianceAt((&_param1));","let _e2 = _f[0u];\n_param2 = vec3<i32>(_lo[0u], _hi[1u], 0i);\nlet _e3 = bakedIrradianceAt((&_param2));\n_param3 = vec3<i32>(_hi[0u], _hi[1u], 0i);\nlet _e4 = bakedIrradianceAt((&_param3));\n_irradiance = mix(mix(_e, _e1, vec3(_e2)), mix(_e3, _e4, vec3(_f[0u])), vec3(_f[1u]));","let _e5 = vec3<i32>(_lo[0u], _lo[1u], 1i);\nlet _e6 = vec3<i32>(_hi[0u], _lo[1u], 1i);\nlet _e7 = vec3<i32>(_lo[0u], _hi[1u], 1i);\nlet _e8 = vec3<i32>(_hi[0u], _hi[1u], 1i);\n_direction = mix(mix(textureLoad(uModelMap_t, vec2<i32>(_e5.x, _e5.y), i32(_e5.z), 0i), textureLoad(uModelMap_t, vec2<i32>(_e6.x, _e6.y), i32(_e6.z), 0i), vec4(_f[0u])), mix(textureLoad(uModelMap_t, vec2<i32>(_e7.x, _e7.y), i32(_e7.z), 0i), textureLoad(uModelMap_t, vec2<i32>(_e8.x, _e8.y), i32(_e8.z), 0i), vec4(_f[0u])), vec4(_f[1u]));\n_d = ((_direction * 2f) - vec4(1f));\nreturn ((((*_albedo) * (1f - (*_metal))) * _irradiance) * max((dot(_d.xyz, (*_n)) + _d[3u]), 0f));","fn modelSunSpecular() -> vec3<f32> {","return (mSpecular - mOver);","return mSpecular;\n}","fn skinShade(_shadow: ptr<function, f32>) -> vec3<f32> {\nvar _penumbra: vec3<f32>;","return (((sFront * max((*_shadow), 0f)) + sThrough) / max(mDiffuse, vec3<f32>(0.000001f, 0.000001f, 0.000001f)));","_penumbra = pow(vec3(max((*_shadow), 0f)), (vec3(1f) / (vec3(1f) + (sDistance / vec3(0.02f)))));\nreturn (((sFront * _penumbra) + sThrough) / max(mDiffuse, vec3<f32>(0.000001f, 0.000001f, 0.000001f)));\n}","fn modelShade(_shadow: ptr<function, f32>) -> vec3<f32> {","var _param: f32;","var _param1: f32;","_param = (*_shadow);\nlet _e = hairShade((&_param));\nreturn _e;","_param1 = (*_shadow);\nlet _e1 = skinShade((&_param1));\nreturn _e1;","return vec3((*_shadow));\n}","fn modelAmbient(_ambient: ptr<function, vec3<f32>>) -> vec3<f32> {","_param = (*_ambient);\nlet _e = hairAround((&_param));\nreturn _e;","return ((mAlbedo * (*_ambient)) * fUnder);","return (mAlbedo * (*_ambient));\n}","fn layeredAmbient() -> f32 {\nreturn lAmbientOcclusion;\n}","fn ambientHarmonics(_n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _c0: vec3<f32>;\nvar _c1: vec3<f32>;\nvar _c2: vec3<f32>;\nvar _c3: vec3<f32>;","var _c4_: vec3<f32>;\nvar _c5_: vec3<f32>;\nvar _c6_: vec3<f32>;\nvar _c7_: vec3<f32>;\nvar _c8_: vec3<f32>;\nvar _band1_: vec3<f32>;\nvar _band2_: vec3<f32>;\n_c0 = unnamed_1.uAmbientSH[0i].xyz;\nlet _e = unnamed_1.uAmbientSH[1i].xy;\n_c1 = vec3<f32>((unnamed_1.uAmbientSH[0i][3u]), _e.x, _e.y);\nlet _e1 = unnamed_1.uAmbientSH[1i].zw;\n_c2 = vec3<f32>(_e1.x, _e1.y, (unnamed_1.uAmbientSH[2i][0u]));\n_c3 = unnamed_1.uAmbientSH[2i].yzw;\n_c4_ = unnamed_1.uAmbientSH[3i].xyz;\nlet _e2 = unnamed_1.uAmbientSH[4i].xy;\n_c5_ = vec3<f32>((unnamed_1.uAmbientSH[3i][3u]), _e2.x, _e2.y);\nlet _e3 = unnamed_1.uAmbientSH[4i].zw;\n_c6_ = vec3<f32>(_e3.x, _e3.y, (unnamed_1.uAmbientSH[5i][0u]));\n_c7_ = unnamed_1.uAmbientSH[5i].yzw;\n_c8_ = unnamed_1.uAmbientSH[6i].xyz;\n_band1_ = ((((_c1 * (*_n)[1u]) + (_c2 * (*_n)[2u])) + (_c3 * (*_n)[0u])) * 0.32573533f);\n_band2_ = ((((((((_c4_ * (*_n)[0u]) * (*_n)[1u]) + ((_c5_ * (*_n)[1u]) * (*_n)[2u])) + ((_c7_ * (*_n)[0u]) * (*_n)[2u])) * 1.092548f) + ((_c6_ * 0.315392f) * (((3f * (*_n)[2u]) * (*_n)[2u]) - 1f))) + ((_c8_ * 0.546274f) * (((*_n)[0u] * (*_n)[0u]) - ((*_n)[1u] * (*_n)[1u])))) * 0.25f);\nreturn max((((_c0 * 0.282095f) + _band1_) + _band2_), vec3<f32>(0f, 0f, 0f));","fn reliefSunShade(_l: ptr<function, vec3<f32>>) -> f32 {\nvar _local: f32;\nvar _param: vec3<f32>;\nvar _phi: bool;\nlet _e = relieved();\n_phi = _e;\nif _e {\n_phi = ((unnamed_1.uReliefMap[0i][3u]) != 0f);\n}\nif _phi {\n_param = (*_l);\nlet _e1 = reliefShade((&_param));\n_local = _e1;\n} else {\n_local = 1f;\n}\nreturn _local;\n}","fn modelAlbedoAlone() -> bool {","if SKIN_ALBEDO {","fn weatherRing(_at: ptr<function, vec2<f32>>, _seed: ptr<function, f32>) -> vec2<f32> {\nvar _cell: vec2<f32>;\nvar _inside: vec2<f32>;\nvar _when: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _round_: f32;\nvar _age: f32;\nvar _asked: f32;\nvar _param2: vec2<f32>;","var _param3: f32;\nvar _middle: vec2<f32>;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _param6: vec2<f32>;\nvar _param7: f32;\nvar _from: vec2<f32>;\nvar _r: f32;\nvar _d: f32;\nvar _wave: f32;\n_cell = floor((*_at));","_inside = ((*_at) - _cell);\nlet _e = unnamed_2.uSurfaceScene[0u];\n_param = _cell;\n_param1 = (*_seed);\nlet _e1 = fxHash((&_param), (&_param1));\n_when = ((_e * 1.35f) + (_e1 * 8f));\n_round_ = floor(_when);\n_age = (_when - _round_);\nlet _e2 = (*_seed);\n_param2 = (_cell + vec2<f32>((_round_ * 3f), _round_));\n_param3 = (_e2 + 1f);\nlet _e3 = fxHash((&_param2), (&_param3));\n_asked = _e3;\nif (_asked > (unnamed_2.uWeather[0i][0u])) {\nreturn vec2<f32>(0f, 0f);\n}\nlet _e4 = (*_seed);\n_param4 = (_cell + vec2(_round_));\n_param5 = (_e4 + 2f);\nlet _e5 = fxHash((&_param4), (&_param5));\nlet _e6 = (*_seed);\n_param6 = (_cell - vec2(_round_));\n_param7 = (_e6 + 3f);\nlet _e7 = fxHash((&_param6), (&_param7));\n_middle = (vec2(0.3f) + (vec2<f32>(_e5, _e7) * 0.4f));\n_from = (_inside - _middle);\n_r = length(_from);","_d = ((_r - (_age * 0.36f)) * 22f);\n_wave = (((_d * exp(((-(_d) * _d) * 0.5f))) * (1f - _age)) * smoothstep(0.5f, 0.42f, max(abs((_inside[0u] - 0.5f)), abs((_inside[1u] - 0.5f)))));\nreturn ((_from / vec2(max(_r, 0.001f))) * _wave);\n}","fn fxNoise(_p: ptr<function, vec2<f32>>) -> f32 {\nvar _i: vec2<f32>;","var _u: vec2<f32>;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: vec2<f32>;","var _param3: f32;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _param6: vec2<f32>;\nvar _param7: f32;\n_i = floor((*_p));\n_u = smoothstep(vec2(0f), vec2(1f), fract((*_p)));\n_param = _i;\n_param1 = 0f;\nlet _e = fxHash((&_param), (&_param1));\n_param2 = (_i + vec2<f32>(1f, 0f));\n_param3 = 0f;\nlet _e1 = fxHash((&_param2), (&_param3));\nlet _e2 = _u[0u];\n_param4 = (_i + vec2<f32>(0f, 1f));\n_param5 = 0f;\nlet _e3 = fxHash((&_param4), (&_param5));\n_param6 = (_i + vec2<f32>(1f, 1f));\n_param7 = 0f;\nlet _e4 = fxHash((&_param6), (&_param7));\nreturn mix(mix(_e, _e1, _e2), mix(_e3, _e4, _u[0u]), _u[1u]);\n}","fn weatherLay(_albedo: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _metal: ptr<function, f32>, _n: ptr<function, vec3<f32>>) {","var _up: f32;\nvar _low: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;","var _level: f32;\nvar _full: f32;\nvar _water: f32;\nvar _local: f32;\nvar _near: f32;\nvar _wet: f32;\nvar _lean: vec2<f32>;\nvar _param3: vec2<f32>;\nvar _param4: f32;\nvar _param5: vec2<f32>;\nvar _param6: f32;\nvar _param7: vec2<f32>;\nvar _param8: f32;\nvar _at: vec2<f32>;","var _drift: f32;","var _param9: vec2<f32>;\nvar _param10: vec2<f32>;\nvar _param11: vec2<f32>;","var _holds: f32;\nvar _much: f32;\nvar _bare: f32;\nvar _lies: f32;\nvar _near1: f32;\nvar _e: vec2<f32>;\nvar _here: f32;\nvar _param12: vec2<f32>;\nvar _slope: vec2<f32>;\nvar _param13: vec2<f32>;\nvar _param14: vec2<f32>;\nvar _param15: vec2<f32>;\nvar _param16: vec2<f32>;\nvar _soft: vec3<f32>;","wxSnow = 0f;\nwxLevel = 0f;\nif (fxOpen <= 0f) {\nreturn;\n}\n_up = fxNormal[1u];\nif ((((unnamed_2.uWeather[0i][1u]) + (unnamed_2.uWeather[0i][0u])) > 0f) && (_up > 0.6f)) {\n_param = (vWorldPos_1.xz * 0.42f);\nlet _e1 = fxNoise((&_param));\n_param1 = ((vWorldPos_1.xz * 1.3f) + vec2(17f));\nlet _e2 = fxNoise((&_param1));\n_param2 = (vWorldPos_1.xz * 5.1f);\nlet _e3 = fxNoise((&_param2));\n_low = (((_e1 * 0.62f) + (_e2 * 0.28f)) + (_e3 * 0.1f));\n_level = smoothstep(0.965f, 0.995f, _up);\n_full = (1f - ((unnamed_2.uWeather[0i][1u]) * fxOpen));\nif ((unnamed_2.uWeather[0i][1u]) > 0f) {\n_local = (smoothstep((_full - 0.02f), (_full + 0.09f), _low) * _level);\n} else {\n_local = 0f;\n}\n_water = _local;\nwxLevel = _water;\n(*_albedo) = ((*_albedo) * (1f - (0.5f * _water)));\n(*_roughness) = mix((*_roughness), 0.045f, _water);\nsurfaceSpecular = max(surfaceSpecular, max(_water, (((unnamed_2.uSurfaceScene[1u] * fxOpen) * 0.55f) * _level)));\n(*_n) = normalize(mix((*_n), fxNormal, vec3((_water * 0.94f))));\n_near = (1f - smoothstep(7f, 20f, fxDistance));\n_wet = (max(_water, ((unnamed_2.uSurfaceScene[1u] * 0.35f) * _level)) * _near);\nif (((unnamed_2.uWeather[0i][0u]) > 0f) && (_wet > 0.01f)) {\n_param3 = (vWorldPos_1.xz * 3.1f);\n_param4 = 11f;\nlet _e4 = weatherRing((&_param3), (&_param4));\n_param5 = ((vWorldPos_1.xz * 4.7f) + vec2(5.3f));\n_param6 = 23f;\nlet _e5 = weatherRing((&_param5), (&_param6));\n_param7 = ((vWorldPos_1.xz * 2.2f) + vec2(9.1f));","_param8 = 37f;\nlet _e6 = weatherRing((&_param7), (&_param8));","_lean = ((_e4 + _e5) + _e6);\n(*_n) = normalize(((*_n) + ((vec3<f32>(_lean[0u], 0f, _lean[1u]) * 0.32f) * _wet)));\n}\n}\nif ((unnamed_2.uWeather[0i][2u]) > 0f) {\n_at = (vWorldPos_1.xz + vec2((vWorldPos_1[1u] * 0.37f)));\n_param9 = (_at * 0.7f);\nlet _e7 = fxNoise((&_param9));\n_param10 = (_at * 2.6f);\nlet _e8 = fxNoise((&_param10));\n_param11 = (_at * 11f);\nlet _e9 = fxNoise((&_param11));\n_drift = (((_e7 * 0.5f) + (_e8 * 0.3f)) + (_e9 * 0.2f));\n_holds = smoothstep(0.28f, 0.86f, mix(_up, (*_n)[1u], 0.4f));","_much = ((unnamed_2.uWeather[0i][2u]) * fxOpen);\n_bare = mix(0.98f, 0.06f, _much);\n_lies = ((smoothstep((_bare - 0.07f), (_bare + 0.07f), (_drift + ((_holds - 1f) * 0.6f))) * smoothstep(0f, 0.05f, _much)) * smoothstep(0.02f, 0.2f, _holds));\nwxSnow = _lies;\nwxLevel = (wxLevel * (1f - _lies));\n_near1 = (1f - smoothstep(6f, 24f, fxDistance));","_e = vec2<f32>(0.09f, 0f);\n_param12 = (_at * 3.2f);","let _e10 = fxNoise((&_param12));\n_here = _e10;\n_param13 = ((_at + _e) * 3.2f);\nlet _e11 = fxNoise((&_param13));","let _e12 = _here;\n_param14 = ((_at + _e.yx) * 3.2f);\nlet _e13 = fxNoise((&_param14));\n_slope = vec2<f32>((_e11 - _e12), (_e13 - _here));\nif (_near1 > 0f) {\n_param15 = ((_at * 26f) + vec2(3f));","let _e14 = fxNoise((&_param15));\n_param16 = ((_at * 26f) + vec2(41f));\nlet _e15 = fxNoise((&_param16));\n_slope = (_slope + (((vec2<f32>(_e14, _e15) - vec2(0.5f)) * 0.35f) * _near1));\n}\n_soft = normalize((mix((*_n), fxNormal, vec3(0.75f)) - (vec3<f32>(_slope[0u], 0f, _slope[1u]) * 0.55f)));\n(*_n) = normalize(mix((*_n), _soft, vec3(_lies)));\n(*_albedo) = mix((*_albedo), (vec3<f32>(0.84f, 0.88f, 0.94f) * (0.94f + (0.08f * _drift))), vec3(_lies));\n(*_roughness) = mix((*_roughness), 0.78f, _lies);\n(*_metal) = ((*_metal) * (1f - _lies));\n}","fn decalLinear(_c: ptr<function, vec3<f32>>) -> vec3<f32> {","return mix(((*_c) / vec3(12.92f)), pow((((*_c) + vec3(0.055f)) / vec3(1.055f)), vec3<f32>(2.4f, 2.4f, 2.4f)), step(vec3(0.04045f), (*_c)));\n}","fn baseDecals(_base: ptr<function, vec3<f32>>, _world: ptr<function, vec3<f32>>, _geometric: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _count: i32;\nvar _atlas: vec2<f32>;","var _span: f32;\nvar _inset: f32;\nvar _i: i32;\nvar _across: vec4<f32>;\nvar _up: vec4<f32>;\nvar _along: vec4<f32>;\nvar _laid: vec4<f32>;\nvar _local: vec3<f32>;\nvar _face: vec2<f32>;\nvar _at: vec2<f32>;","var _texel: vec4<f32>;\nvar _param: vec3<f32>;\nif (unnamed_1.uDecalReceiver[0u] > 0.5f) {\nreturn (*_base);\n}\n_count = i32(((unnamed_1.uBaseDecals[0i][0u]) + 0.5f));\n_atlas = vec2<f32>(vec2<i32>(textureDimensions(uFixtureAtlas_t, 0i)));\n_span = (unnamed_1.uBaseDecals[0i][2u]);\n_inset = (0.5f / _span);\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= _count) {\nbreak;\n}\n_across = (unnamed_1.uBaseDecals[(1i + (_i * 4i))]);\n_up = (unnamed_1.uBaseDecals[(2i + (_i * 4i))]);\n_along = (unnamed_1.uBaseDecals[(3i + (_i * 4i))]);\n_laid = (unnamed_1.uBaseDecals[(4i + (_i * 4i))]);\n_local = vec3<f32>((dot(_across.xyz, (*_world)) + _across[3u]), (dot(_up.xyz, (*_world)) + _up[3u]), (dot(_along.xyz, (*_world)) + _along[3u]));\nif any((abs(_local) > vec3<f32>(1f, 1f, 1f))) {\ncontinue;\n}\nif (dot((*_geometric), -(normalize(_along.xyz))) < _laid[2u]) {\ncontinue;\n}\n_face = ((vec2<f32>(_local[0u], -(_local[1u])) * 0.5f) + vec2(0.5f));\n_at = vec2<f32>((((_laid[0u] + clamp(_face[0u], _inset, (1f - _inset))) * _span) / _atlas[0u]), (((unnamed_1.uBaseDecals[0i][1u]) + (clamp(_face[1u], _inset, (1f - _inset)) * _span)) / _atlas[1u]));\n_texel = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, _at, 0f);\nlet _e = (*_base);\n_param = _texel.xyz;\nlet _e1 = decalLinear((&_param));\n(*_base) = mix(_e, _e1, vec3(clamp((_texel[3u] * _laid[1u]), 0f, 1f)));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (*_base);\n}","fn sheenAlbedo(_ndv: ptr<function, f32>, _roughness: ptr<function, f32>) -> f32 {\nvar _r: f32;\nvar _a: f32;\nvar _b: f32;\nvar _c: f32;\n_r = max((*_roughness), 0.07f);\n_a = ((-0.0845f + (-0.6947f * _r)) + (0.1001f / _r));\n_b = ((0.8042f + (-1.0342f * _r)) + (-1.1043f / _r));\n_c = ((-2.1174f + (2.4674f * _r)) + (-0.1487f / _r));\nreturn min(exp(((_a + (_b * (*_ndv))) + ((_c * (*_ndv)) * (*_ndv)))), 1f);\n}","fn paintedLight(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn ((*_c) * (((*_c) * (((*_c) * 0.30530602f) + vec3(0.6821711f))) + vec3(0.012522878f)));\n}","fn modelRead(_at: ptr<function, vec3<f32>>, _times: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _phi: bool;\n_phi = SURFACE_RELIEF;","return textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (rDx * (*_times)), (rDy * (*_times)));\n}","let _e2 = (*_at);\nreturn textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n}","fn finishSurface(_at: ptr<function, vec3<f32>>) {\nvar _outward: vec3<f32>;\nvar _local: vec3<f32>;\nvar _mapped: i32;\nvar _tilt: vec2<f32>;\nvar _rise: f32;\nvar _sheen: vec4<f32>;\nvar _local1: vec4<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec3<f32>;\nvar _away: f32;\nvar _returned: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nfSheen = unnamed_1.uModelParams[0i].xyz;\nfSheenRoughness = (unnamed_1.uModelParams[0i][3u]);\nfCoat = abs((unnamed_1.uModelParams[1i][0u]));\nfCoatRoughness = (unnamed_1.uModelParams[1i][1u]);\n_outward = normalize(vNormal_1);\nif (dot(_outward, mNormal) < 0f) {\n_local = -(_outward);\n} else {\n_local = _outward;","}\nfCoatNormal = _local;\nif ((unnamed_1.uModelParams[1i][0u]) < 0f) {\nfCoatNormal = mNormal;\n}\n_mapped = i32(((unnamed_1.uModelParams[1i][3u]) + 0.5f));\nif ((_mapped & 1i) != 0i) {\nfCoat = (fCoat * mMap[0u]);\n}\nif ((_mapped & 8i) != 0i) {\nfCoatRoughness = (fCoatRoughness * mMap[1u]);\n}\nif ((_mapped & 4i) != 0i) {\n_tilt = ((mMap.zw * 2f) - vec2(1f));\n_rise = sqrt(max((1f - dot(_tilt, _tilt)), 0f));\nfCoatNormal = normalize((((mTangent * _tilt[0u]) + (mBitangent * _tilt[1u])) + (fCoatNormal * _rise)));\n}\nif ((_mapped & 2i) != 0i) {\nif ((_mapped & 13i) != 0i) {\nlet _e = (*_at).xy;\n_param = vec3<f32>(_e.x, _e.y, ((*_at)[2u] + 1f));\n_param1 = vec2<f32>(1f, 1f);\nlet _e1 = modelRead((&_param), (&_param1));\n_local1 = _e1;\n} else {\n_local1 = mMap;\n}\n_sheen = _local1;","_param2 = _sheen.xyz;\nlet _e2 = paintedLight((&_param2));\nfSheen = (fSheen * _e2);\nfSheenRoughness = (fSheenRoughness * _sheen[3u]);\n}\n_away = min(dot(fCoatNormal, mToEye), 0f);\nfCoatNormal = normalize((fCoatNormal - (mToEye * _away)));\n_param3 = abs(dot(mNormal, mToEye));\n_param4 = fSheenRoughness;\nlet _e3 = sheenAlbedo((&_param3), (&_param4));\n_returned = _e3;\nlet _e4 = fCoat;\n_param5 = max(dot(fCoatNormal, mToEye), 0f);\nlet _e5 = coatFresnel((&_param5));\nfPastCoat = (1f - (_e4 * _e5));\nfUnder = (fPastCoat * (1f - (max(fSheen[0u], max(fSheen[1u], fSheen[2u])) * _returned)));\nfSheenAround = (fSheen * (_returned * fPastCoat));\nreturn;\n}","fn eyeIrisDisc(_uv: ptr<function, vec2<f32>>) -> f32 {\nvar _r: f32;\n_r = length(((*_uv) - vec2(0.5f)));\nreturn (1f - smoothstep(((unnamed_1.uModelParams[0i][0u]) - 0.01f), ((unnamed_1.uModelParams[0i][0u]) + 0.01f), _r));\n}","fn eyeSurface(_at: ptr<function, vec3<f32>>) {\nvar _local: f32;\nvar _param: vec2<f32>;\nif ((unnamed_1.uModelParams[1i][3u]) > 0f) {\n_local = mMap[0u];\n} else {\n_param = (*_at).xy;\nlet _e = eyeIrisDisc((&_param));\n_local = _e;\n}\neIris = _local;\nmRoughness = (unnamed_1.uModelParams[0i][3u]);\nreturn;\n}","fn skinSurface() {\nvar _screen: f32;\nvar _told: f32;\nvar _local: f32;\nvar _curvature: f32;\nvar _local1: f32;\nvar _local2: f32;\nvar _k: vec3<f32>;\nvar _k2_: vec3<f32>;\nvar _soften: vec3<f32>;\nvar _given: vec3<f32>;\nsDistance = max((unnamed_1.uModelParams[0i].xyz * (unnamed_1.uModelParams[0i][3u])), vec3<f32>(0.000001f, 0.000001f, 0.000001f));\n_screen = (length(fwidth(normalize(vNormal_1))) / max(length(fwidth(vWorldPos_1)), 0.000001f));\nif (vThickness_1 < 0f) {\n_local = (-(vThickness_1) * 100f);\n} else {\n_local = _screen;\n}\n_told = _local;\nif ((unnamed_1.uModelParams[1i][3u]) > 0f) {\n_local1 = (mMap[1u] * 100f);\n} else {\n_local1 = _told;\n}\n_curvature = _local1;","if ((unnamed_1.uModelParams[1i][3u]) > 0f) {\n_local2 = (mMap[0u] * 0.02f);\n} else {\n_local2 = (2f / max(_curvature, 0.001f));\n}\nsThickness = _local2;\n_k = min((sDistance * _curvature), vec3<f32>(10f, 10f, 10f));","_k = vec3<f32>(0f, 0f, 0f);","_k2_ = (_k * _k);\nsKappa = pow(((vec3(1f) + (_k2_ * 22.6772f)) + ((_k2_ * 101.349f) * _k)), vec3<f32>(-0.16666667f, -0.16666667f, -0.16666667f));\nsSpread = pow((vec3(1f) + ((_k2_ * 838.87f) * _k)), vec3<f32>(-0.16666667f, -0.16666667f, -0.16666667f));\n_soften = ((_k * 1.3081f) / (vec3(1f) + (_k * 3.65743f)));\nsSoften2_ = (_soften * _soften);\n_given = (vec3(1f) - sSpread);","sFloor = (_given * (vec3(0.508537f) + (_given * 0.129496f)));\nreturn;\n}","fn hairIndirect() -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","let _e = hairAcross();\n_param = _e;\n_param1 = 0.2f;\n_param2 = 0f;\nhairLobes((&_param), (&_param1), (&_param2));\nreturn min(vec3<f32>(1f, 1f, 1f), ((mSpecular + mDiffuse) * 2f));\n}","fn hairSurface(_at: ptr<function, vec3<f32>>) {\nvar _d: vec3<f32>;","var _strand: vec3<f32>;\nvar _length2: f32;\nvar _phi: bool;\nhShift = ((unnamed_1.uModelParams[0i][0u]) * (0.5f + mMap[1u]));\nhSpecular = (2f * mMap[0u]);\nlet _e = ((unnamed_1.uModelParams[0i][3u]) > 0f);\n_phi = _e;\nif _e {\n_phi = ((unnamed_1.uModelParams[1i][3u]) > 0f);\n}\nif _phi {\nlet _e1 = (*_at).xy;\nlet _e2 = vec3<f32>(_e1.x, _e1.y, ((*_at)[2u] + (unnamed_1.uModelParams[0i][3u])));\n_d = ((textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z)).xyz * 2f) - vec3(1f));\n_strand = (((mTangent * _d[0u]) + (mBitangent * _d[1u])) + (mNormal * _d[2u]));\n_length2 = dot(_strand, _strand);\nif (_length2 > 0.0001f) {\nmTangent = (_strand * inverseSqrt(_length2));\n}\n}\nlet _e3 = hairIndirect();\nhAround = _e3;\nreturn;\n}","fn anisotropicSurface() {\nvar _direction: vec2<f32>;\nvar _strength: f32;","var _mapped: vec2<f32>;\nvar _local: vec2<f32>;","var _turned: vec2<f32>;\nvar _along: vec3<f32>;\n_direction = vec2<f32>(1f, 0f);\n_strength = (unnamed_1.uModelParams[0i][0u]);\naLift = (unnamed_1.uModelParams[0i][3u]);\nif ((unnamed_1.uModelParams[1i][3u]) > 0f) {\n_mapped = ((mMap.xy * 2f) - vec2(1f));\nif (dot(_mapped, _mapped) > 0.00000001f) {\n_local = normalize(_mapped);\n} else {\n_local = _direction;\n}\n_direction = _local;\n_strength = (_strength * mMap[2u]);\naLift = (aLift * mMap[3u]);\n}\n_turned = vec2<f32>(((_direction[0u] * (unnamed_1.uModelParams[0i][1u])) - (_direction[1u] * (unnamed_1.uModelParams[0i][2u]))), ((_direction[0u] * (unnamed_1.uModelParams[0i][2u])) + (_direction[1u] * (unnamed_1.uModelParams[0i][1u]))));\n_along = ((mTangent * _turned[0u]) + (mBitangent * _turned[1u]));\nif (dot(_along, _along) < 0.000000000001f) {\n_along = cross(select(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3((abs(mNormal[1u]) < 0.999f))), mNormal);\n}\naAlong = normalize(_along);\naAcross = cross(mNormal, aAlong);\naStrength = _strength;\nreturn;\n}","fn tangentFrame(_n: ptr<function, vec3<f32>>, _worldPos: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>, _tangent: ptr<function, vec4<f32>>, _hasTangents: ptr<function, i32>) -> mat3x3<f32> {\nvar _dp1_: vec3<f32>;\nvar _dp2_: vec3<f32>;\nvar _duv1_: vec2<f32>;","var _duv2_: vec2<f32>;\nvar _dp2perp: vec3<f32>;\nvar _dp1perp: vec3<f32>;\nvar _dt: vec3<f32>;\nvar _db: vec3<f32>;","var _handed: f32;\nvar _invmax: f32;\nvar _derivedT: vec3<f32>;\nvar _derivedB: vec3<f32>;\nvar _along: vec3<f32>;\nvar _alongSq: f32;\nvar _attrT: vec3<f32>;\nvar _attrB: vec3<f32>;\nvar _framed: bool;\nvar _t: vec3<f32>;\nvar _b: vec3<f32>;\n_dp1_ = dpdx((*_worldPos));\n_dp2_ = dpdy((*_worldPos));\n_duv1_ = dpdx((*_uv));\n_duv2_ = dpdy((*_uv));\n_dp2perp = cross(_dp2_, (*_n));\n_dp1perp = cross((*_n), _dp1_);\n_dt = ((_dp2perp * _duv1_[0u]) + (_dp1perp * _duv2_[0u]));\n_db = ((_dp2perp * _duv1_[1u]) + (_dp1perp * _duv2_[1u]));\n_handed = select(1f, -1f, (dot(cross(_dp1_, _dp2_), (*_n)) < 0f));\n_invmax = (inverseSqrt(max(max(dot(_dt, _dt), dot(_db, _db)), 0.000000000001f)) * _handed);\n_derivedT = (_dt * _invmax);\n_derivedB = (_db * _invmax);\n_along = ((*_tangent).xyz - ((*_n) * dot((*_n), (*_tangent).xyz)));\n_alongSq = dot(_along, _along);\n_attrT = (_along * inverseSqrt(max(_alongSq, 0.000000000001f)));\n_attrB = (cross((*_n), _attrT) * (*_tangent)[3u]);\n_framed = (((*_hasTangents) != 0i) && (_alongSq > 0.00000001f));\n_t = select(_derivedT, _attrT, vec3(_framed));\n_b = select(_derivedB, _attrB, vec3(_framed));\nlet _e = _t;\nlet _e1 = _b;\nlet _e2 = (*_n);\nreturn mat3x3<f32>(vec3<f32>(_e.x, _e.y, _e.z), vec3<f32>(_e1.x, _e1.y, _e1.z), vec3<f32>(_e2.x, _e2.y, _e2.z));\n}","fn modelSurface(_n: ptr<function, vec3<f32>>, _albedo: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _metal: ptr<function, f32>, _at: ptr<function, vec3<f32>>) {\nvar _frame: mat3x3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec2<f32>;","var _param3: vec4<f32>;\nvar _param4: i32;\nvar _param5: vec3<f32>;\nvar _param6: vec2<f32>;","var _param7: vec3<f32>;","var _param8: vec3<f32>;","var _param9: vec3<f32>;","mNormal = (*_n);\nmToEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_param = (*_n);\n_param1 = vWorldPos_1;\n_param2 = vUv_1.xy;\n_param3 = vTangent_1;\n_param4 = vHasTangents_1;\nlet _e = tangentFrame((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\n_frame = _e;\nmTangent = _frame[0];\nmBitangent = _frame[1];\nmAlbedo = (*_albedo);","mAlbedo = vec3<f32>(1f, 1f, 1f);","mSpecColor = mix(vec3(surfaceSpecular), (*_albedo), vec3((*_metal)));\nmRoughness = (*_roughness);","mMetal = (*_metal);\nmMap = vec4<f32>(0.5f, 0.5f, 1f, 1f);\nif ((unnamed_1.uModelParams[1i][3u]) > 0f) {\n_param5 = (*_at);\n_param6 = vec2<f32>(1f, 1f);\nlet _e1 = modelRead((&_param5), (&_param6));\nmMap = _e1;\n}","anisotropicSurface();","_param7 = (*_at);\nhairSurface((&_param7));","skinSurface();","_param8 = (*_at);\neyeSurface((&_param8));","_param9 = (*_at);\nfinishSurface((&_param9));","fn modelSeesBehind() -> bool {","fn modelOn() -> bool {","fn customGradAmong(_which: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _ddx: ptr<function, vec2<f32>>, _ddy: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;\nvar _param3: i32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_which) == 0i);\n_phi = _e;\nif _e {\n_param = 0i;\nlet _e1 = customHas((&_param));\n_phi = _e1;\n}\nif _phi {\nlet _e2 = (*_at);\nreturn textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z), (*_ddx), (*_ddy));\n}\nlet _e3 = ((*_which) == 1i);\n_phi1 = _e3;\nif _e3 {\n_param1 = 1i;\nlet _e4 = customHas((&_param1));\n_phi1 = _e4;\n}\nif _phi1 {\nlet _e5 = (*_at);\nreturn textureSampleGrad(uNormalMap_t, uNormalMap_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z), (*_ddx), (*_ddy));\n}\nlet _e6 = ((*_which) == 2i);\n_phi2 = _e6;\nif _e6 {\n_param2 = 2i;\nlet _e7 = customHas((&_param2));\n_phi2 = _e7;\n}\nif _phi2 {\nlet _e8 = (*_at);\nreturn textureSampleGrad(uOrmMap_t, uOrmMap_s, vec2<f32>(_e8.x, _e8.y), i32(_e8.z), (*_ddx), (*_ddy));\n}\nlet _e9 = ((*_which) == 3i);\n_phi3 = _e9;\nif _e9 {\n_param3 = 3i;\nlet _e10 = customHas((&_param3));\n_phi3 = _e10;\n}\nif _phi3 {\nlet _e11 = (*_at);\nreturn textureSampleGrad(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e11.x, _e11.y), i32(_e11.z), (*_ddx), (*_ddy));\n}\nreturn vec4<f32>(1f, 1f, 1f, 1f);\n}","fn customPictureGrad(_which: ptr<function, i32>, _at: ptr<function, vec2<f32>>, _layer: ptr<function, f32>, _ddx: ptr<function, vec2<f32>>, _ddy: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _param: i32;\nvar _param1: vec3<f32>;\nvar _param2: vec2<f32>;","var _param3: vec2<f32>;\nlet _e = (*_at);\nlet _e1 = (*_layer);\n_param = (*_which);","_param1 = vec3<f32>(_e.x, _e.y, _e1);\n_param2 = (*_ddx);\n_param3 = (*_ddy);\nlet _e2 = customGradAmong((&_param), (&_param1), (&_param2), (&_param3));\nreturn _e2;\n}","fn customLevelAmong(_which: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _level: ptr<function, f32>) -> vec4<f32> {\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;\nvar _param3: i32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_which) == 0i);\n_phi = _e;\nif _e {\n_param = 0i;\nlet _e1 = customHas((&_param));\n_phi = _e1;\n}\nif _phi {\nlet _e2 = (*_at);\nreturn textureSampleLevel(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z), (*_level));\n}\nlet _e3 = ((*_which) == 1i);\n_phi1 = _e3;\nif _e3 {\n_param1 = 1i;\nlet _e4 = customHas((&_param1));\n_phi1 = _e4;\n}\nif _phi1 {\nlet _e5 = (*_at);\nreturn textureSampleLevel(uNormalMap_t, uNormalMap_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z), (*_level));\n}\nlet _e6 = ((*_which) == 2i);\n_phi2 = _e6;\nif _e6 {\n_param2 = 2i;\nlet _e7 = customHas((&_param2));\n_phi2 = _e7;\n}\nif _phi2 {\nlet _e8 = (*_at);\nreturn textureSampleLevel(uOrmMap_t, uOrmMap_s, vec2<f32>(_e8.x, _e8.y), i32(_e8.z), (*_level));\n}\nlet _e9 = ((*_which) == 3i);\n_phi3 = _e9;\nif _e9 {\n_param3 = 3i;\nlet _e10 = customHas((&_param3));\n_phi3 = _e10;\n}\nif _phi3 {\nlet _e11 = (*_at);\nreturn textureSampleLevel(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e11.x, _e11.y), i32(_e11.z), (*_level));\n}\nreturn vec4<f32>(1f, 1f, 1f, 1f);\n}","fn customPictureLod(_which: ptr<function, i32>, _at: ptr<function, vec2<f32>>, _layer: ptr<function, f32>, _level: ptr<function, f32>) -> vec4<f32> {\nvar _param: i32;\nvar _param1: vec3<f32>;\nvar _param2: f32;","let _e = (*_at);\nlet _e1 = (*_layer);\n_param = (*_which);","_param1 = vec3<f32>(_e.x, _e.y, _e1);\n_param2 = (*_level);\nlet _e2 = customLevelAmong((&_param), (&_param1), (&_param2));\nreturn _e2;\n}","fn customAmong(_which: ptr<function, i32>, _at: ptr<function, vec3<f32>>) -> vec4<f32> {\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;\nvar _param3: i32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_which) == 0i);\n_phi = _e;\nif _e {\n_param = 0i;\nlet _e1 = customHas((&_param));\n_phi = _e1;\n}\nif _phi {\nlet _e2 = (*_at);\nreturn textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n}\nlet _e3 = ((*_which) == 1i);\n_phi1 = _e3;\nif _e3 {\n_param1 = 1i;\nlet _e4 = customHas((&_param1));\n_phi1 = _e4;\n}\nif _phi1 {\nlet _e5 = (*_at);\nreturn textureSample(uNormalMap_t, uNormalMap_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z));\n}\nlet _e6 = ((*_which) == 2i);\n_phi2 = _e6;\nif _e6 {\n_param2 = 2i;\nlet _e7 = customHas((&_param2));\n_phi2 = _e7;\n}\nif _phi2 {\nlet _e8 = (*_at);\nreturn textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e8.x, _e8.y), i32(_e8.z));\n}\nlet _e9 = ((*_which) == 3i);\n_phi3 = _e9;\nif _e9 {\n_param3 = 3i;\nlet _e10 = customHas((&_param3));\n_phi3 = _e10;\n}\nif _phi3 {\nlet _e11 = (*_at);\nreturn textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e11.x, _e11.y), i32(_e11.z));\n}\nreturn vec4<f32>(1f, 1f, 1f, 1f);\n}","fn customPictureOf(_which: ptr<function, i32>, _at: ptr<function, vec2<f32>>, _layer: ptr<function, f32>) -> vec4<f32> {\nvar _param: i32;\nvar _param1: vec3<f32>;\nlet _e = (*_at);\nlet _e1 = (*_layer);\n_param = (*_which);","_param1 = vec3<f32>(_e.x, _e.y, _e1);\nlet _e2 = customAmong((&_param), (&_param1));\nreturn _e2;\n}","fn customTexel(_at: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _param: i32;\n_param = 0i;\nlet _e = customHas((&_param));\nif _e {\nlet _e1 = (*_at);","let _e2 = vec3<f32>(_e1.x, _e1.y, 0f);","return textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n}\nreturn vec4<f32>(1f, 1f, 1f, 1f);\n}","fn customPicture(_at: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _param: vec2<f32>;\n_param = (*_at);\nlet _e = customTexel((&_param));\nreturn _e;\n}","fn customSurface(_albedo: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _metal: ptr<function, f32>, _normal: ptr<function, vec3<f32>>, _alpha: ptr<function, f32>, _glow: ptr<function, vec3<f32>>, _position: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>, _toEye: ptr<function, vec3<f32>>, _values: ptr<function, vec4<f32>>, _more: ptr<function, vec4<f32>>) {\nvar _texel: vec4<f32>;\nvar _param: vec2<f32>;\nvar _param1: i32;\nvar _param2: vec2<f32>;","var _param3: f32;\nvar _param4: i32;\nvar _param5: vec2<f32>;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: i32;\nvar _param9: vec2<f32>;\nvar _param10: f32;\nvar _param11: vec2<f32>;","var _param12: vec2<f32>;\n_param = (*_uv);\nlet _e = customPicture((&_param));\n_param1 = 1i;\n_param2 = (*_uv);\n_param3 = (*_more)[1u];\nlet _e1 = customPictureOf((&_param1), (&_param2), (&_param3));\n_param4 = 2i;","_param5 = (*_uv);\n_param6 = (*_more)[1u];\n_param7 = (*_more)[0u];\nlet _e2 = customPictureLod((&_param4), (&_param5), (&_param6), (&_param7));\n_param8 = 3i;\n_param9 = (*_uv);\n_param10 = (*_more)[1u];\n_param11 = (*_toEye).xy;\n_param12 = (*_toEye).yz;\nlet _e3 = customPictureGrad((&_param8), (&_param9), (&_param10), (&_param11), (&_param12));\n_texel = (((_e * _e1) * _e2) * _e3);\n(*_albedo) = ((*_albedo) * (_texel.xyz * (*_values)[0u]));","(*_roughness) = ((*_roughness) * (*_values)[1u]);","(*_metal) = ((*_metal) * (*_values)[2u]);\n(*_normal) = normalize(((*_normal) + ((*_toEye) * (*_more)[0u])));\n(*_alpha) = ((*_alpha) * _texel[3u]);\n(*_glow) = ((*_position) * (*_more)[2u]);","fn iridescentMask(_uv: ptr<function, vec2<f32>>) -> f32 {\nvar _source: f32;\nvar _at: vec3<f32>;\nvar _texel: vec4<f32>;\nvar _local: vec4<f32>;\nvar _local1: vec4<f32>;\nvar _local2: vec4<f32>;\n_source = (unnamed_1.uIridescence[2i][0u]);\nif (_source < 0.5f) {\nreturn 1f;\n}\nlet _e = (*_uv);\n_at = vec3<f32>(_e.x, _e.y, (unnamed_1.uIridescence[2i][1u]));\nif (_source < 1.5f) {","let _e1 = _at;\n_local = textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z));\n} else {\nif (_source < 2.5f) {\nlet _e2 = _at;\n_local1 = textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n} else {\nif (_source < 3.5f) {\nlet _e3 = _at;\n_local2 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z));\n} else {\nlet _e4 = _at;\n_local2 = textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z));","}\n_local1 = _local2;\n}\n_local = _local1;\n}\n_texel = _local;","return (_texel[i32(((unnamed_1.uIridescence[2i][2u]) + 0.5f))]);\n}","fn iridescentBase(_base: ptr<function, vec3<f32>>, _n: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _toEye: vec3<f32>;\nvar _halfway: vec3<f32>;\nvar _span: f32;\nvar _nh: f32;\nvar _local: f32;\nvar _sheen: f32;\nvar _local1: f32;\nvar _nv: f32;\nvar _own: vec2<f32>;\nvar _x: f32;\nvar _t: f32;\nvar _at: f32;\nvar _below: i32;\nvar _o: vec3<f32>;\nvar _blended: vec3<f32>;\nvar _param: vec2<f32>;\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_halfway = (_toEye + unnamed_1.uIridescence[0i].xyz);\n_span = length(_halfway);\nif (_span > 0f) {\n_local = dot((*_n), (_halfway / vec3(_span)));\n} else {\n_local = 0f;\n}\n_nh = _local;\nif (_nh > 0f) {\n_local1 = clamp(pow(_nh, (unnamed_1.uIridescence[1i][0u])), 0f, 1f);","} else {\n_local1 = 0f;\n}\n_sheen = _local1;","_nv = dot((*_n), _toEye);\n_own = ((vUv_1.xy * unnamed_1.uIridescence[3i].xy) + unnamed_1.uIridescence[3i].zw);\n_x = ((_nv + _own[0u]) + ((unnamed_1.uIridescence[0i][3u]) * (_sheen - _nv)));\n_t = clamp(fract((_x * (unnamed_1.uIridescence[1i][1u]))), 0f, 1f);","_at = (_t * 31f);\n_below = min(i32(floor(_at)), 30i);","_o = mix((unnamed_1.uIridescence[(4i + _below)]).xyz, (unnamed_1.uIridescence[(5i + _below)]).xyz, vec3((_at - f32(_below))));\n_blended = mix((((*_base) * 2f) * _o), (vec3(1f) - (((vec3(1f) - (*_base)) * 2f) * (vec3(1f) - _o))), step(vec3(0.5f), (*_base)));\nlet _e = (*_base);\nlet _e1 = _blended;\nlet _e2 = (*_base);\nlet _e3 = _x;\n_param = (*_uv);\nlet _e4 = iridescentMask((&_param));","return (_e + ((_e1 - _e2) * ((_e3 * _e4) * (unnamed_1.uIridescence[1i][2u]))));\n}","fn iridescent() -> bool {","return ((unnamed_1.uIridescence[1i][3u]) > 0.5f);\n}","fn overlayRimBase(_base: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>, _n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _weight: f32;\nvar _param: vec2<f32>;\nvar _param1: vec3<f32>;\nvar _phi: bool;\nlet _e = ((unnamed_1.uOverlay[0i][3u]) <= 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((unnamed_1.uOverlay[4i][2u]) < 0.5f);\n}\nif _phi {\nreturn (*_base);\n}\nlet _e1 = unnamed_1.uOverlay[0i][3u];\n_param = (*_uv);\n_param1 = (*_n);\nlet _e2 = overlayRimWeight((&_param), (&_param1));\n_weight = clamp((_e1 * _e2), 0f, 1f);\nreturn mix((*_base), unnamed_1.uOverlay[0i].xyz, vec3(_weight));\n}","fn leantUp(_n: ptr<function, vec3<f32>>, _side: ptr<function, vec3<f32>>) -> vec3<f32> {","if all(((*_side) == vec3<f32>(0f, 0f, 0f))) {\nreturn (*_n);\n}\nreturn normalize(((*_n) + ((*_side) * max((0.25f - dot((*_n), (*_side))), 0f))));\n}","fn surfaceHeight(_rgb: ptr<function, vec3<f32>>) -> f32 {\nreturn dot((*_rgb), vec3<f32>(0.2126f, 0.7152f, 0.0722f));\n}","fn grainHash(_p: ptr<function, vec3<f32>>) -> f32 {\n(*_p) = fract(((*_p) * 0.1031f));","(*_p) = ((*_p) + vec3(dot((*_p), ((*_p).zyx + vec3(31.32f)))));\nreturn fract((((*_p)[0u] + (*_p)[1u]) * (*_p)[2u]));\n}","fn grain_2(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _i: vec3<f32>;\nvar _f: vec3<f32>;\nvar _u: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;","_i = floor((*_p));\n_f = fract((*_p));\n_u = ((_f * _f) * (vec3(3f) - (_f * 2f)));\n_param = (_i + vec3<f32>(0f, 0f, 0f));\nlet _e = grainHash((&_param));\n_param1 = (_i + vec3<f32>(1f, 0f, 0f));\nlet _e1 = grainHash((&_param1));\nlet _e2 = _u[0u];\n_param2 = (_i + vec3<f32>(0f, 1f, 0f));\nlet _e3 = grainHash((&_param2));\n_param3 = (_i + vec3<f32>(1f, 1f, 0f));\nlet _e4 = grainHash((&_param3));\nlet _e5 = _u[0u];","let _e6 = _u[1u];\n_param4 = (_i + vec3<f32>(0f, 0f, 1f));\nlet _e7 = grainHash((&_param4));\n_param5 = (_i + vec3<f32>(1f, 0f, 1f));\nlet _e8 = grainHash((&_param5));\nlet _e9 = _u[0u];","_param6 = (_i + vec3<f32>(0f, 1f, 1f));\nlet _e10 = grainHash((&_param6));\n_param7 = (_i + vec3<f32>(1f, 1f, 1f));\nlet _e11 = grainHash((&_param7));","return mix(mix(mix(_e, _e1, _e2), mix(_e3, _e4, _e5), _e6), mix(mix(_e7, _e8, _e9), mix(_e10, _e11, _u[0u]), _u[1u]), _u[2u]);\n}","fn detailRegion(_uv: ptr<function, vec2<f32>>) -> i32 {\nvar _last: i32;\nvar _size: vec2<i32>;\nvar _texel: vec2<i32>;\nvar _region: i32;\n_last = (i32((unnamed_1.uDetail[0i][0u])) - 1i);\nif ((unnamed_1.uDetail[0i][1u]) < 0f) {\nreturn 0i;\n}\n_size = vec2<i32>(textureDimensions(uOrmMap_t, 0i)).xy;\n_texel = clamp(vec2<i32>(floor((fract((*_uv)) * vec2<f32>(_size)))), vec2<i32>(0i, 0i), (_size - vec2(1i)));\nlet _e = _texel;\nlet _e1 = vec3<i32>(_e.x, _e.y, i32((unnamed_1.uDetail[0i][1u])));\n_region = i32(((textureLoad(uOrmMap_t, vec2<i32>(_e1.x, _e1.y), i32(_e1.z), 0i).x * 255f) + 0.5f));\nreturn clamp(_region, 0i, _last);\n}","fn detailSlopes(_region: ptr<function, i32>, _uv: ptr<function, vec2<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>, _much: ptr<function, f32>, _occlusion: ptr<function, f32>) -> vec2<f32> {\nvar _picks: vec4<f32>;\nvar _place: vec4<f32>;\nvar _at: vec2<f32>;","var _gx: vec2<f32>;\nvar _gy: vec2<f32>;\nvar _d: vec3<f32>;","var _local: f32;\nvar _held: f32;\n_picks = (unnamed_1.uDetail[(1i + ((*_region) * 2i))]);\n_place = (unnamed_1.uDetail[(2i + ((*_region) * 2i))]);\n_at = (((*_uv) * _place.xy) + _place.zw);\n_gx = ((*_dx) * _place.xy);\n_gy = ((*_dy) * _place.xy);\nlet _e = _at;\nlet _e1 = vec3<f32>(_e.x, _e.y, _picks[0u]);\n_d = ((textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), _gx, _gy).xyz * 2f) - vec3(1f));\nif (_d[2u] > 0f) {\n_local = _d[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_d.xy, _d.xy))));\n}\n_d[2u] = _local;\nif (_picks[1u] >= 0f) {\nlet _e2 = _at;\nlet _e3 = vec3<f32>(_e2.x, _e2.y, _picks[1u]);\n_held = textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), _gx, _gy).x;\n(*_occlusion) = ((*_occlusion) * mix(1f, _held, (_picks[3u] * (*_much))));\n}\nreturn (_d.xy * ((_picks[2u] * (*_much)) / max(_d[2u], 0.1f)));\n}","fn surfaceDetail(_n: ptr<function, vec3<f32>>, _occlusion: ptr<function, f32>, _uv: ptr<function, vec2<f32>>) {\nvar _along: vec2<f32>;\nvar _frame: mat3x3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec2<f32>;","var _param3: vec4<f32>;\nvar _param4: i32;\nvar _dx: vec2<f32>;\nvar _dy: vec2<f32>;\nvar _folds: vec2<f32>;\nvar _which: i32;\nvar _from: f32;\nvar _squeezed: f32;\nvar _much: f32;\nvar _fold: i32;\nvar _local: i32;\nvar _param5: i32;\nvar _param6: vec2<f32>;\nvar _param7: vec2<f32>;\nvar _param8: vec2<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _region: i32;\nvar _param11: vec2<f32>;","var _picks: vec4<f32>;\nvar _place: vec4<f32>;\nvar _at: vec2<f32>;","var _local1: f32;\nvar _held: f32;\nlet _e = (*_uv);\nlet _e1 = reliefShift();\n_along = (_e - _e1);","_param = (*_n);\n_param1 = vWorldPos_1;\n_param2 = _along;\n_param3 = vTangent_1;\n_param4 = vHasTangents_1;\nlet _e2 = tangentFrame((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\n_frame = _e2;\n_dx = dpdx(_along);\n_dy = dpdy(_along);\n_folds = vec2<f32>(0f, 0f);\nif ((unnamed_1.uDetail[0i][2u]) > 0f) {\n_which = i32((unnamed_1.uDetail[0i][2u]));\n_from = (floor((unnamed_1.uDetail[0i][3u])) * 0.001f);\n_squeezed = (vLightPos_1[3u] - 1f);\n_much = smoothstep(_from, max(fract((unnamed_1.uDetail[0i][3u])), (_from + 0.001f)), abs(_squeezed));\nif (_squeezed > 0f) {\nlet _e3 = _which;\n_local = (_e3 - (i32(floor((f32(_e3) / f32(32i)))) * 32i));","} else {\n_local = (_which / 32i);\n}\n_fold = (_local - 1i);\nif ((_much > 0f) && (_fold >= 0i)) {\n_param5 = _fold;\n_param6 = (*_uv);","_param7 = _dx;\n_param8 = _dy;\n_param9 = _much;\n_param10 = (*_occlusion);\nlet _e4 = detailSlopes((&_param5), (&_param6), (&_param7), (&_param8), (&_param9), (&_param10));","(*_occlusion) = _param10;\n_folds = _e4;\n}\n}\nif ((unnamed_1.uDetail[0i][0u]) <= 0f) {\nlet _e5 = _folds;\n(*_n) = normalize((_frame * vec3<f32>(_e5.x, _e5.y, 1f)));\nreturn;\n}\n_param11 = (*_uv);\nlet _e6 = detailRegion((&_param11));\n_region = _e6;\n_picks = (unnamed_1.uDetail[(1i + (_region * 2i))]);\n_place = (unnamed_1.uDetail[(2i + (_region * 2i))]);\n_at = (((*_uv) * _place.xy) + _place.zw);\n_gx = (_dx * _place.xy);","_gy = (_dy * _place.xy);\nlet _e7 = _at;\nlet _e8 = vec3<f32>(_e7.x, _e7.y, _picks[0u]);\n_d = ((textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e8.x, _e8.y), i32(_e8.z), _gx, _gy).xyz * 2f) - vec3(1f));\nif (_d[2u] > 0f) {\n_local1 = _d[2u];\n} else {\n_local1 = sqrt(max(0f, (1f - dot(_d.xy, _d.xy))));\n}\n_d[2u] = _local1;\nlet _e9 = ((_d.xy * _picks[2u]) + (_folds * _d[2u]));\n_d = normalize(vec3<f32>(_e9.x, _e9.y, max(_d[2u], 0.0001f)));\n(*_n) = normalize((_frame * _d));\nif (_picks[1u] >= 0f) {\nlet _e10 = _at;\nlet _e11 = vec3<f32>(_e10.x, _e10.y, _picks[1u]);\n_held = textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e11.x, _e11.y), i32(_e11.z), _gx, _gy).x;\n(*_occlusion) = ((*_occlusion) * mix(1f, _held, _picks[3u]));\n}\nreturn;\n}","fn detailed() -> bool {\nvar _phi: bool;\nlet _e = ((unnamed_1.uDetail[0i][0u]) > 0f);","_phi = _e;\nif !(_e) {\n_phi = ((unnamed_1.uDetail[0i][2u]) > 0f);\n}\nreturn _phi;\n}","fn overlayWrinkle(_mapped: ptr<function, vec3<f32>>, _unmapped: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _tbn: mat3x3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec2<f32>;","var _param3: vec4<f32>;\nvar _param4: i32;\nvar _a: vec3<f32>;\nvar _param5: vec4<f32>;\nvar _param6: vec2<f32>;\nvar _b: vec3<f32>;\nvar _param7: vec4<f32>;\nvar _param8: vec2<f32>;\nvar _weight: f32;\nvar _wrinkle: vec3<f32>;\nvar _param9: vec4<f32>;\nvar _param10: vec2<f32>;\nvar _local: f32;\nvar _phi: bool;\nlet _e = ((unnamed_1.uOverlay[10i][0u]) <= 0f);\n_phi = _e;\nif !(_e) {\nlet _e1 = overlayImagesBound();\n_phi = !(_e1);\n}\nif _phi {\nreturn (*_mapped);\n}\n_param = (*_unmapped);\n_param1 = vWorldPos_1;\n_param2 = vUv_1.xy;\n_param3 = vTangent_1;\n_param4 = vHasTangents_1;\nlet _e2 = tangentFrame((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\n_tbn = _e2;\n_param5 = unnamed_1.uOverlay[11i];\n_param6 = (*_uv);","let _e3 = overlayImage((&_param5), (&_param6));","_a = _e3.xyz;\n_param7 = unnamed_1.uOverlay[12i];\n_param8 = (*_uv);\nlet _e4 = overlayImage((&_param7), (&_param8));\n_b = _e4.xyz;\nlet _e5 = unnamed_1.uOverlay[14i].xy;\n_weight = clamp((dot(_a, unnamed_1.uOverlay[13i].xyz) + dot(_b, vec3<f32>((unnamed_1.uOverlay[13i][3u]), _e5.x, _e5.y))), 0f, 1f);\n_param9 = unnamed_1.uOverlay[10i];\n_param10 = (*_uv);\nlet _e6 = overlayImage((&_param9), (&_param10));\n_wrinkle = ((_e6.xyz * 2f) - vec3(1f));\nif (_wrinkle[2u] > 0f) {\n_local = _wrinkle[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_wrinkle.xy, _wrinkle.xy))));\n}\n_wrinkle[2u] = _local;\nreturn normalize(mix((*_mapped), normalize((_tbn * _wrinkle)), vec3(_weight)));\n}","fn reliefNormal(_n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _size: vec2<i32>;\nvar _local: vec2<i32>;\nvar _e: vec2<f32>;\nvar _alongU: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;","var _param3: vec2<f32>;\nvar _param4: vec2<f32>;\nvar _param5: vec2<f32>;\nvar _alongV: f32;\nvar _param6: vec2<f32>;\nvar _param7: vec2<f32>;\nvar _param8: vec2<f32>;\nvar _param9: vec2<f32>;\nvar _param10: vec2<f32>;\nvar _param11: vec2<f32>;","var _slope: vec3<f32>;\nvar _local1: vec3<f32>;\nvar _level: vec3<f32>;\nvar _local2: vec3<f32>;\nlet _e1 = relieved();\nif !(_e1) {\nreturn (*_n);\n}\nif (unnamed_1.uNormalStrength <= 0f) {\nif ((i32((unnamed_1.uReliefMap[0i][1u])) & 1i) != 0i) {\n_local = vec2<i32>(textureDimensions(uNormalMap_t, 0i)).xy;\n} else {\n_local = vec2<i32>(textureDimensions(uModelMap_t, 0i)).xy;\n}\n_size = _local;\n_e = max((vec2(1f) / vec2<f32>(_size)), ((abs(rDx) + abs(rDy)) * 0.5f));\n_param = (rAt + vec2<f32>(_e[0u], 0f));\n_param1 = rDx;","_param2 = rDy;\nlet _e2 = reliefDepth((&_param), (&_param1), (&_param2));\n_param3 = (rAt - vec2<f32>(_e[0u], 0f));\n_param4 = rDx;\n_param5 = rDy;\nlet _e3 = reliefDepth((&_param3), (&_param4), (&_param5));\n_alongU = (_e2 - _e3);\n_param6 = (rAt + vec2<f32>(0f, _e[1u]));\n_param7 = rDx;\n_param8 = rDy;","let _e4 = reliefDepth((&_param6), (&_param7), (&_param8));\n_param9 = (rAt - vec2<f32>(0f, _e[1u]));\n_param10 = rDx;\n_param11 = rDy;","let _e5 = reliefDepth((&_param9), (&_param10), (&_param11));\n_alongV = (_e4 - _e5);","_slope = (((rU * (_alongU / _e[0u])) + (rV * (_alongV / _e[1u]))) * (rMetres * 0.5f));\n_slope = (_slope * min(1f, (3f / max(length(_slope), 0.00001f))));\nlet _e6 = (*_n);\nif (dot((*_n), rOut) < 0f) {\n_local1 = -(_slope);\n} else {\n_local1 = _slope;\n}\n(*_n) = normalize((_e6 + _local1));\n}\nif (dot((*_n), rOut) < 0f) {\n_local2 = -(rOut);\n} else {\n_local2 = rOut;\n}\n_level = _local2;\nreturn normalize(mix((*_n), _level, vec3(rWet)));\n}","fn normalRead(_at: ptr<function, vec3<f32>>, _times: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _phi: bool;\n_phi = SURFACE_RELIEF;","return textureSampleGrad(uNormalMap_t, uNormalMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (rDx * (*_times)), (rDy * (*_times)));\n}","let _e2 = (*_at);\nreturn textureSample(uNormalMap_t, uNormalMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n}","fn layerStrengthen(_i: ptr<function, i32>, _texel: ptr<function, vec3<f32>>) -> vec3<f32> {","let _e = ((*_texel).xy * (unnamed_1.uLayerLooks[(2i + ((*_i) * 2i))][3u]));\nreturn normalize(vec3<f32>(_e.x, _e.y, max((*_texel)[2u], 0.0001f)));","return (*_texel);","fn layerNormalTexel(_at: ptr<function, vec3<f32>>, _times: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _t: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _local: f32;\n_param = (*_at);\n_param1 = (*_times);\nlet _e = normalRead((&_param), (&_param1));\n_t = ((_e.xyz * 2f) - vec3(1f));\nif (_t[2u] > 0f) {\n_local = _t[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_t.xy, _t.xy))));\n}\n_t[2u] = _local;\nreturn _t;\n}","fn layeredTexel() -> vec3<f32> {\nvar _sum: vec3<f32>;\nvar _i: i32;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: i32;\nvar _param5: vec3<f32>;\nvar _param6: i32;\nvar _len: f32;","var _local: vec3<f32>;\n_sum = vec3<f32>(0f, 0f, 0f);\n_i = 0i;\nloop {\nif (_i < 5i) {\nif (f32(_i) >= (unnamed_1.uLayers[1i][1u])) {\nbreak;\n}\n_param = _i;\nlet _e = layerAt((&_param));\n_param1 = _i;","let _e1 = layerTimes((&_param1));\n_param2 = _e;\n_param3 = _e1;\nlet _e2 = layerNormalTexel((&_param2), (&_param3));\n_param4 = _i;\n_param5 = _e2;\nlet _e3 = layerStrengthen((&_param4), (&_param5));\n_param6 = _i;\nlet _e4 = layerShare((&_param6));","_sum = (_sum + (_e3 * _e4));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_len = length(_sum);\nif (_len > 0.00001f) {\n_local = (_sum / vec3(_len));\n} else {\n_local = vec3<f32>(0f, 0f, 1f);\n}\nreturn _local;\n}","fn layerExtras() -> f32 {","return (unnamed_1.uLayerLooks[1i][1u]);","return (unnamed_1.uLayers[1i][1u]);\n}","fn layeredMeshTexel() -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: vec2<f32>;\nlet _e = vUv_1;\nlet _e1 = reliefShift();\nlet _e2 = (_e.xy + _e1);\nlet _e3 = layerExtras();\n_param = vec3<f32>(_e2.x, _e2.y, _e3);\n_param1 = vec2<f32>(1f, 1f);\nlet _e4 = layerNormalTexel((&_param), (&_param1));\nreturn _e4;\n}","fn layeredMeshNormal() -> bool {","return ((unnamed_1.uLayers[2i][1u]) > 0.5f);\n}","fn triplanarTexel(_at: ptr<function, vec2<f32>>, _layer: ptr<function, f32>) -> vec3<f32> {\nvar _t: vec3<f32>;\nvar _local: f32;\nlet _e = (*_at);\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_t = ((textureSample(uNormalMap_t, uNormalMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z)).xyz * 2f) - vec3(1f));\nif (_t[2u] > 0f) {\n_local = _t[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_t.xy, _t.xy))));\n}\n_t[2u] = _local;\nreturn _t;\n}","fn triplanarNormal(_n: ptr<function, vec3<f32>>, _layer: ptr<function, f32>) -> vec3<f32> {\nvar _w: vec3<f32>;\nvar _p: vec3<f32>;\nvar _tx: vec3<f32>;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _ty: vec3<f32>;\nvar _param2: vec2<f32>;","var _param3: f32;\nvar _tz: vec3<f32>;","var _param4: vec2<f32>;\nvar _param5: f32;\nvar _blended: vec3<f32>;\nlet _e = triplanarWeights();\n_w = _e;\n_p = (vWorldPos_1 * unnamed_1.uWorldUv[1u]);\n_param = _p.zy;\n_param1 = (*_layer);\nlet _e1 = triplanarTexel((&_param), (&_param1));\n_tx = _e1;\n_param2 = _p.xz;\n_param3 = (*_layer);\nlet _e2 = triplanarTexel((&_param2), (&_param3));\n_ty = _e2;\n_param4 = _p.xy;\n_param5 = (*_layer);\nlet _e3 = triplanarTexel((&_param4), (&_param5));\n_tz = _e3;\nlet _e4 = (_tx.xy + (*_n).zy);\n_tx = vec3<f32>(_e4.x, _e4.y, (abs(_tx[2u]) * (*_n)[0u]));\nlet _e5 = (_ty.xy + (*_n).xz);\n_ty = vec3<f32>(_e5.x, _e5.y, (abs(_ty[2u]) * (*_n)[1u]));\nlet _e6 = (_tz.xy + (*_n).xy);\n_tz = vec3<f32>(_e6.x, _e6.y, (abs(_tz[2u]) * (*_n)[2u]));\n_blended = normalize((((_tx.zyx * _w[0u]) + (_ty.xzy * _w[1u])) + (_tz * _w[2u])));\nreturn normalize(mix((*_n), _blended, vec3(unnamed_1.uNormalStrength)));\n}","fn normalMapped(_n: ptr<function, vec3<f32>>, _at: ptr<function, vec3<f32>>, _frameAt: ptr<function, vec2<f32>>, _hasTangents: ptr<function, i32>) -> vec3<f32> {","var _param: vec3<f32>;\nvar _param1: f32;","var _under: vec3<f32>;\nvar _meshFrame: mat3x3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec2<f32>;\nvar _param5: vec4<f32>;\nvar _param6: i32;\nvar _layeredFrame: mat3x3<f32>;\nvar _param7: vec3<f32>;","var _param8: vec3<f32>;\nvar _param9: vec2<f32>;\nvar _param10: vec4<f32>;\nvar _param11: i32;","var _mapped: vec3<f32>;\nvar _param12: vec3<f32>;\nvar _param13: vec2<f32>;\nvar _local: f32;\nvar _tbn: mat3x3<f32>;\nvar _param14: vec3<f32>;","var _param15: vec3<f32>;\nvar _param16: vec2<f32>;\nvar _param17: vec4<f32>;\nvar _param18: i32;\nvar _phi: bool;\nvar _phi1: bool;\n_phi = WORLD_UVS;","let _e = triplanar();","_phi = _e;","if _phi {\n_param = (*_n);\n_param1 = (*_at)[2u];\nlet _e1 = triplanarNormal((&_param), (&_param1));\nreturn _e1;\n}","if _phi1 {\n_under = (*_n);\nlet _e3 = layeredMeshNormal();\nif _e3 {\n_param2 = (*_n);\n_param3 = vWorldPos_1;\n_param4 = vUv_1.xy;\n_param5 = vTangent_1;\n_param6 = vHasTangents_1;\nlet _e4 = tangentFrame((&_param2), (&_param3), (&_param4), (&_param5), (&_param6));\n_meshFrame = _e4;\nlet _e5 = _meshFrame;\nlet _e6 = layeredMeshTexel();\n_under = normalize((_e5 * _e6));\n}\n_param7 = _under;\n_param8 = vWorldPos_1;\n_param9 = (*_frameAt);\n_param10 = vTangent_1;\n_param11 = (*_hasTangents);\nlet _e7 = tangentFrame((&_param7), (&_param8), (&_param9), (&_param10), (&_param11));\n_layeredFrame = _e7;\nlet _e8 = (*_n);\nlet _e9 = _layeredFrame;\nlet _e10 = layeredTexel();\nreturn normalize(mix(_e8, normalize((_e9 * _e10)), vec3(unnamed_1.uNormalStrength)));\n}","_param12 = (*_at);\n_param13 = vec2<f32>(1f, 1f);\nlet _e11 = normalRead((&_param12), (&_param13));\n_mapped = ((_e11.xyz * 2f) - vec3(1f));\nif (_mapped[2u] > 0f) {\n_local = _mapped[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_mapped.xy, _mapped.xy))));\n}\n_mapped[2u] = _local;","_param14 = (*_n);","_param15 = vWorldPos_1;\n_param16 = (*_frameAt);","_param17 = vTangent_1;\n_param18 = (*_hasTangents);\nlet _e12 = tangentFrame((&_param14), (&_param15), (&_param16), (&_param17), (&_param18));","_tbn = _e12;\nreturn normalize(mix((*_n), normalize((_tbn * _mapped)), vec3(unnamed_1.uNormalStrength)));\n}","fn seenSide(_eyeward: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _flatSide: vec3<f32>;\nvar _turns: f32;\nvar _far: f32;\nvar _size: f32;","_flatSide = cross(dpdx(vWorldPos_1), dpdy(vWorldPos_1));","_turns = length(fwidth(vNormal_1));\n_far = length(fwidth(vWorldPos_1));\n_size = length(_flatSide);\nif ((_turns < (2f * _far)) || (_size < 0.00000000000000000001f)) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nreturn (_flatSide * (sign(dot(_flatSide, (*_eyeward))) / _size));\n}","fn fxWindows(_at: ptr<function, vec3<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>, _mask: ptr<function, f32>) -> vec4<f32> {\nvar _glass: f32;\nvar _local: f32;\nvar _g: vec2<f32>;\nvar _local1: vec2<f32>;\nvar _share: f32;\nvar _lit: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _local2: f32;\nvar _own: bool;\nvar _glow: vec3<f32>;\nvar _local3: vec3<f32>;\nvar _tangentLength: f32;\nvar _t: vec3<f32>;\nvar _v: vec3<f32>;\nvar _d: vec3<f32>;","var _across: vec2<f32>;","var _travel: f32;\nvar _depth: f32;\nvar _picture: vec2<f32>;\nvar _local4: vec3<f32>;\nif (fx0_[2u] > 0f) {\n_local = (1f - (*_mask));","} else {\n_local = 1f;\n}\n_glass = _local;","_g = ((*_at).xy * fx0_.xy);","_local1 = fract(_g);\n_share = (floor(((max(unnamed_2.uSurfaceScene[2u], unnamed_2.uSurfaceScene[3u]) * 10f) + 0.5f)) / 10f);\n_param = floor(_g);\n_param1 = fx0_[3u];\nlet _e = fxHash((&_param), (&_param1));\nlet _e1 = _share;\nif (fx1_[0u] > 0f) {\n_local2 = fx1_[2u];\n} else {\n_local2 = 1f;\n}\n_lit = select(0f, 1f, (_e < (_e1 * _local2)));\nfxRoom = fx2_.xyz;\n_own = (vEmissiveColor_1[0u] >= 0f);\nif _own {\n_local3 = vEmissiveColor_1;","} else {\n_local3 = fx2_.xyz;\n}\n_glow = _local3;\n_tangentLength = length(vTangent_1.xyz);\nif ((fx1_[0u] > 0f) && (_tangentLength > 0.0001f)) {","_t = (vTangent_1.xyz / vec3(_tangentLength));","_v = normalize((vWorldPos_1 - unnamed_2.uCameraPos));\n_d = vec3<f32>(dot(_v, _t), (dot(_v, cross(fxNormal, _t)) * sign((vTangent_1[3u] + 0.5f))), (min(dot(_v, fxNormal), -0.001f) / max(fx1_[1u], 0.05f)));\n_across = ((step(vec2(0f), _d.xy) - _local1) / (sign((_d.xy + vec2(0.000000001f))) * max(abs(_d.xy), vec2(0.00001f))));\n_travel = min(min(_across[0u], _across[1u]), (-1f / _d[2u]));\n_depth = min((-(_d[2u]) * _travel), 1f);\n_picture = (vec2(0.5f) + (((_local1 + (_d.xy * _travel)) - vec2(0.5f)) / vec2((1f + _depth))));\nlet _e2 = _picture;\nlet _e3 = vec3<f32>(_e2.x, _e2.y, (fx1_[0u] - 1f));\nfxRoom = textureSampleGrad(uAlbedo_t, uAlbedo_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), (((*_dx) * fx0_.xy) * 0.5f), (((*_dy) * fx0_.xy) * 0.5f)).xyz;\nif _own {\n_local4 = (fxRoom * vEmissiveColor_1);\n} else {\n_local4 = fxRoom;\n}\n_glow = _local4;\n}\nlet _e4 = (_glow * ((_lit * fx1_[3u]) * _glass));\nreturn vec4<f32>(_e4.x, _e4.y, _e4.z, _glass);","fn fxWeather(_world: ptr<function, vec3<f32>>, _albedo: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>) -> vec4<f32> {\nvar _fade: f32;\nvar _local: f32;\nvar _blotch: f32;\nvar _param: vec2<f32>;\nvar _dust: f32;\nvar _grime: f32;\nvar _streak: f32;\nvar _param1: vec2<f32>;\nvar _wet: f32;\nif (fx3_[3u] > 0f) {","_local = (1f - smoothstep((fx3_[3u] * 0.5f), fx3_[3u], fxDistance));\n} else {\n_local = 1f;\n}\n_fade = _local;\nif (((fx3_[0u] + fx3_[1u]) + fx3_[2u]) > 0f) {\n_param = (((*_world).xz * 0.35f) + vec2(((*_world)[1u] * 0.2f)));\nlet _e = fxNoise((&_param));\n_blotch = _e;\n_dust = (((fx3_[0u] * smoothstep(0.35f, 0.9f, fxNormal[1u])) * (0.5f + (0.5f * _blotch))) * _fade);\n_grime = ((fx3_[1u] * ((0.55f - (0.55f * smoothstep(0f, 2.5f, (*_world)[1u]))) + (0.45f * _blotch))) * _fade);\nlet _e1 = fx3_[2u];\nlet _e2 = fxNormal[1u];\n_param1 = vec2<f32>((((*_world)[0u] + (*_world)[2u]) * 2.5f), ((*_world)[1u] * 0.15f));\nlet _e3 = fxNoise((&_param1));\n_streak = (((_e1 * (1f - abs(_e2))) * _e3) * _fade);\n(*_albedo) = (mix((*_albedo), vec3<f32>(0.56f, 0.53f, 0.48f), vec3((_dust * 0.6f))) * ((1f - (0.5f * _grime)) - (0.35f * _streak)));\n(*_roughness) = mix((*_roughness), 1f, clamp((0.5f * (_dust + _grime)), 0f, 1f));","}\n_wet = (((unnamed_2.uSurfaceScene[1u] * fxOpen) * (1f - fx2_[3u])) * mix(0.35f, 1f, smoothstep(0.2f, 0.8f, fxNormal[1u])));\nlet _e4 = ((*_albedo) * (1f - (0.45f * _wet)));\nreturn vec4<f32>(_e4.x, _e4.y, _e4.z, mix((*_roughness), 0.08f, _wet));\n}","fn weatherOpen(_at: ptr<function, vec3<f32>>) -> f32 {\nreturn 1f;\n}","fn weatherBegin() {","var _takes: f32;\nvar _param: vec3<f32>;","_takes = clamp((1f - unnamed_1.uEnvironmentDials[3u]), 0f, 1f);\n_param = (vWorldPos_1 + (fxNormal * 0.05f));\nlet _e = weatherOpen((&_param));\nfxOpen = (_e * _takes);","fn reliefSurface(_albedo: ptr<function, vec3<f32>>, _occlusion: ptr<function, f32>, _roughness: ptr<function, f32>, _metal: ptr<function, f32>) {\nvar _around: f32;\nvar _mean: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;","var _damp: f32;\nvar _colour: i32;\nvar _murk: vec3<f32>;\nvar _still: f32;\nlet _e = relieved();\nif !(_e) {\nreturn;\n}\nif (unnamed_1.uMaterialFlags[1u] == 0i) {\n_around = (4f * rMetres);\nlet _e1 = _around;\nlet _e2 = rU;\nlet _e3 = _around;\nlet _e4 = rV;","_param = rAt;","_param1 = vec2<f32>((_e1 * length(_e2)), 0f);\n_param2 = vec2<f32>(0f, (_e3 * length(_e4)));\nlet _e5 = reliefDepth((&_param), (&_param1), (&_param2));\n_mean = _e5;\n(*_occlusion) = ((*_occlusion) * (1f - (0.7f * clamp((rDeep - _mean), 0f, 1f))));\n}\nlet _e6 = reliefWaters();\nif !(_e6) {\nreturn;\n}\n_damp = (1f - smoothstep(0f, 0.2f, ((unnamed_1.uReliefMap[1i][1u]) - rDeep)));\n(*_albedo) = ((*_albedo) * (1f - ((0.3f * _damp) * (1f - (*_metal)))));\n(*_roughness) = ((*_roughness) * (1f - (0.35f * _damp)));\n_colour = i32((unnamed_1.uReliefMap[1i][3u]));\n_murk = (vec3<f32>(f32((_colour >> bitcast<u32>(16i))), f32(((_colour >> bitcast<u32>(8i)) & 255i)), f32((_colour & 255i))) / vec3(255f));","(*_albedo) = mix((*_albedo), mix((_murk * _murk), (*_albedo), vec3(exp((-(rUnder) / (unnamed_1.uReliefMap[1i][2u]))))), vec3(rWet));\n_still = ((rWet * rWet) * rWet);","(*_roughness) = mix((*_roughness), 0.04f, _still);\n(*_metal) = ((*_metal) * (1f - rWet));\n(*_occlusion) = mix((*_occlusion), 1f, rWet);\nlet _e7 = surfaceSpecular;\nlet _e8 = _still;\nlet _e9 = physicalSpecular();\nsurfaceSpecular = max(_e7, (_e8 * select(0.6f, 0.02f, _e9)));\nreturn;\n}","fn ormRead(_at: ptr<function, vec3<f32>>, _times: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _phi: bool;\n_phi = SURFACE_RELIEF;","return textureSampleGrad(uOrmMap_t, uOrmMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (rDx * (*_times)), (rDy * (*_times)));\n}","let _e2 = (*_at);\nreturn textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n}","fn triplanarOrm(_layer: ptr<function, f32>) -> vec3<f32> {\nvar _w: vec3<f32>;\nvar _p: vec3<f32>;\nlet _e = triplanarWeights();\n_w = _e;\n_p = (vWorldPos_1 * unnamed_1.uWorldUv[1u]);\nlet _e1 = _p.zy;\nlet _e2 = vec3<f32>(_e1.x, _e1.y, (*_layer));\nlet _e3 = _p.xz;\nlet _e4 = vec3<f32>(_e3.x, _e3.y, (*_layer));\nlet _e5 = _p.xy;\nlet _e6 = vec3<f32>(_e5.x, _e5.y, (*_layer));\nreturn (((textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z)).xyz * _w[0u]) + (textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z)).xyz * _w[1u])) + (textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z)).xyz * _w[2u]));\n}","fn layerRanges(_i: ptr<function, i32>, _roughMetal: ptr<function, vec2<f32>>) -> vec2<f32> {","var _range: vec4<f32>;","_range = (unnamed_1.uLayerLooks[(3i + ((*_i) * 2i))]);\nreturn vec2<f32>(mix(_range[0u], _range[1u], (*_roughMetal)[0u]), mix(_range[2u], _range[3u], (*_roughMetal)[1u]));","return (*_roughMetal);\n}","fn layeredOrm() -> vec3<f32> {","var _sum: vec3<f32>;\nvar _i: i32;\nvar _t: vec3<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: i32;\nvar _param5: vec2<f32>;\nvar _param6: i32;\n_sum = vec3<f32>(0f, 0f, 0f);\n_i = 0i;\nloop {\nif (_i < 5i) {\nif (f32(_i) >= (unnamed_1.uLayers[1i][1u])) {\nbreak;\n}\n_param = _i;\nlet _e = layerAt((&_param));\n_param1 = _i;","let _e1 = layerTimes((&_param1));\n_param2 = _e;\n_param3 = _e1;\nlet _e2 = ormRead((&_param2), (&_param3));\n_t = _e2.xyz;\n_param4 = _i;\n_param5 = _t.yz;\nlet _e3 = layerRanges((&_param4), (&_param5));","_t = vec3<f32>(_t.x, _e3.x, _e3.y);\nlet _e4 = _t;\n_param6 = _i;\nlet _e5 = layerShare((&_param6));\n_sum = (_sum + (_e4 * _e5));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn _sum;\n}","fn ormTexel(_at: ptr<function, vec3<f32>>) -> vec3<f32> {","var _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\n_phi = MODEL_CUSTOM;","_param = 2i;\nlet _e = customHas((&_param));\n_phi = _e;","let _e1 = layered();\n_phi1 = _e1;","if _phi1 {\nlet _e2 = layeredOrm();\nreturn _e2;\n}","_phi2 = WORLD_UVS;","let _e3 = triplanar();\n_phi2 = _e3;","if _phi2 {\n_param1 = (*_at)[2u];\nlet _e4 = triplanarOrm((&_param1));\nreturn _e4;\n}","_param2 = (*_at);\n_param3 = vec2<f32>(1f, 1f);\nlet _e5 = ormRead((&_param2), (&_param3));\nreturn _e5.xyz;\n}","fn layeredColor(_color: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn select((*_color), vec3<f32>(1f, 1f, 1f), vec3(((unnamed_1.uLayers[1i][3u]) > 1.5f)));\n}","fn coverageAlpha(_share: ptr<function, f32>, _samples: ptr<function, f32>) -> f32 {\nreturn ((floor((((*_share) * (*_samples)) + 0.5f)) + 0.03f) / (*_samples));\n}","fn cutoutKeeps(_share: ptr<function, f32>, _pixel: ptr<function, vec2<f32>>, _frame: ptr<function, f32>) -> bool {\nvar _p: vec2<f32>;\nvar _noise: f32;\n_p = ((*_pixel) + vec2((5.588238f * (*_frame))));\n_noise = fract((52.982918f * fract(dot(_p, vec2<f32>(0.06711056f, 0.00583715f)))));\nreturn ((*_share) > _noise);\n}","fn cutoutShare(_alpha: ptr<function, f32>, _cutoff: ptr<function, f32>) -> f32 {\nvar _band: f32;\n_band = max((2f * min((*_cutoff), (1f - (*_cutoff)))), 0.0001f);\nreturn clamp(((((*_alpha) - (*_cutoff)) / _band) + 0.5f), 0f, 1f);\n}","fn cutoutAlpha(_alpha: ptr<function, f32>, _texels: ptr<function, vec2<f32>>) -> f32 {\nvar _dx: vec2<f32>;\nvar _dy: vec2<f32>;\nvar _level: f32;\n_dx = dpdx((*_texels));\n_dy = dpdy((*_texels));\n_level = max(0f, (0.5f * log2(max(dot(_dx, _dx), dot(_dy, _dy)))));\nreturn ((*_alpha) * (1f + (_level * 0.25f)));\n}","fn albedoRead(_at: ptr<function, vec3<f32>>, _times: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _phi: bool;\n_phi = SURFACE_RELIEF;","return textureSampleGrad(uAlbedo_t, uAlbedo_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (rDx * (*_times)), (rDy * (*_times)));\n}","let _e2 = (*_at);\nreturn textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n}","fn triplanarAlbedo(_layer: ptr<function, f32>) -> vec4<f32> {\nvar _w: vec3<f32>;\nvar _p: vec3<f32>;\nlet _e = triplanarWeights();\n_w = _e;\n_p = (vWorldPos_1 * unnamed_1.uWorldUv[1u]);\nlet _e1 = _p.zy;\nlet _e2 = vec3<f32>(_e1.x, _e1.y, (*_layer));\nlet _e3 = _p.xz;\nlet _e4 = vec3<f32>(_e3.x, _e3.y, (*_layer));\nlet _e5 = _p.xy;\nlet _e6 = vec3<f32>(_e5.x, _e5.y, (*_layer));\nreturn (((textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z)) * _w[0u]) + (textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z)) * _w[1u])) + (textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z)) * _w[2u]));\n}","fn layerTint(_i: ptr<function, i32>) -> vec3<f32> {","return (unnamed_1.uLayerLooks[(2i + ((*_i) * 2i))]).xyz;","return vec3<f32>(1f, 1f, 1f);\n}","fn layeredAlbedo() -> vec4<f32> {\nvar _sum: vec4<f32>;\nvar _i: i32;\nvar _t: vec4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: i32;\nvar _param5: i32;\n_sum = vec4<f32>(0f, 0f, 0f, 0f);\n_i = 0i;\nloop {\nif (_i < 5i) {\nif (f32(_i) >= (unnamed_1.uLayers[1i][1u])) {\nbreak;\n}\n_param = _i;\nlet _e = layerAt((&_param));\n_param1 = _i;","let _e1 = layerTimes((&_param1));\n_param2 = _e;\n_param3 = _e1;\nlet _e2 = albedoRead((&_param2), (&_param3));\n_t = _e2;\nlet _e3 = _t;\n_param4 = _i;\nlet _e4 = layerTint((&_param4));","_param5 = _i;\nlet _e5 = layerShare((&_param5));\nlet _e6 = (_sum.xyz + ((_e3.xyz * _e4) * _e5));\n_sum = vec4<f32>(_e6.x, _e6.y, _e6.z, _sum.w);\nif (_i == 0i) {\n_sum[3u] = _t[3u];\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nlet _e7 = (_sum.xyz * lColorOcclusion);\n_sum = vec4<f32>(_e7.x, _e7.y, _e7.z, _sum.w);\nreturn _sum;\n}","fn albedoTexel(_at: ptr<function, vec3<f32>>) -> vec4<f32> {","var _param1: vec3<f32>;\nvar _param2: vec2<f32>;","var _phi: bool;\nvar _phi1: bool;\n_phi = LAYERED;","let _e = layered();\n_phi = _e;","if _phi {\nlet _e1 = layeredAlbedo();\nreturn _e1;\n}","_phi1 = WORLD_UVS;","let _e2 = triplanar();\n_phi1 = _e2;","if _phi1 {\n_param = (*_at)[2u];\nlet _e3 = triplanarAlbedo((&_param));\nreturn _e3;\n}","_param1 = (*_at);\n_param2 = vec2<f32>(1f, 1f);\nlet _e4 = albedoRead((&_param1), (&_param2));\nreturn _e4;\n}","fn overlayCuts(_uv: ptr<function, vec2<f32>>) -> bool {\nvar _noise: f32;\nvar _param: vec2<f32>;\nvar _phi: bool;\n_param = (*_uv);\nlet _e = overlayDissolveNoise((&_param));\n_noise = _e;\nif (_noise < 0f) {\nreturn false;\n}\nlet _e1 = (_noise < (unnamed_1.uOverlay[7i][2u]));\n_phi = _e1;\nif !(_e1) {\n_phi = ((unnamed_1.uOverlay[7i][2u]) >= 1f);\n}\nreturn _phi;\n}","fn ditherThreshold() -> f32 {\nvar _p: vec2<u32>;\nvar _a: u32;\nvar _b: u32;\nvar _cell: u32;\n_p = (vec2<u32>(gl_FragCoord_1.xy) & vec2(7u));\n_a = (_p[0u] ^ _p[1u]);\n_b = _p[1u];\n_cell = (((((((_a & 1u) << bitcast<u32>(5i)) | ((_b & 1u) << bitcast<u32>(4i))) | ((_a & 2u) << bitcast<u32>(2i))) | ((_b & 2u) << bitcast<u32>(1i))) | ((_a & 4u) >> bitcast<u32>(1i))) | ((_b & 4u) >> bitcast<u32>(2i)));\nreturn ((f32(_cell) + 0.5f) / 64f);","fn ditherKeeps(_amount: ptr<function, f32>) -> bool {\nvar _threshold: f32;\nvar _local: bool;\nlet _e = ditherThreshold();\n_threshold = _e;\nif ((*_amount) > 0f) {\n_local = (_threshold < (*_amount));\n} else {\n_local = (_threshold >= -((*_amount)));\n}\nreturn _local;\n}","fn layerNamedSpecular(_i: ptr<function, i32>) -> f32 {","_param = (48i + (*_i));\nlet _e = layerLook((&_param));\nreturn _e;","return -1f;","fn layeredSpecular(_own: ptr<function, f32>) -> f32 {","var _named: f32;\nvar _unnamed: f32;\nvar _i: i32;\nvar _specular: f32;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;","_named = 0f;\n_unnamed = 0f;\n_i = 0i;\nloop {\nif (_i < 5i) {\nif (f32(_i) >= (unnamed_1.uLayers[1i][1u])) {\nbreak;\n}\n_param = _i;\nlet _e = layerNamedSpecular((&_param));\n_specular = _e;\nif (_specular < 0f) {\n_param1 = _i;","let _e1 = layerShare((&_param1));","_unnamed = (_unnamed + _e1);","} else {\nlet _e2 = _specular;\n_param2 = _i;\nlet _e3 = layerShare((&_param2));\n_named = (_named + (_e2 * _e3));\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (_named + ((*_own) * min(_unnamed, 1f)));","return (*_own);","fn layerPick(_layer: ptr<function, f32>) -> vec4<f32> {","return select(vec4<f32>(0f, 0f, 0f, 0f), vec4<f32>(1f, 1f, 1f, 1f), (vec4((*_layer)) == vec4<f32>(1f, 2f, 3f, 4f)));\n}","fn layerWeights() -> vec4<f32> {\nvar _source: f32;\nvar _param: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\n_source = (unnamed_1.uLayers[1i][3u]);\nif (_source > 1.5f) {\nlet _e = vColor_1;\nreturn vec4<f32>(_e.x, _e.y, _e.z, 0f);\n}\nif (_source > 0.5f) {\nlet _e1 = vUv_1;\nlet _e2 = reliefShift();\nlet _e3 = (_e1.xy + _e2);\nlet _e4 = layerExtras();\n_param = vec3<f32>(_e3.x, _e3.y, _e4);\n_param1 = vec2<f32>(1f, 1f);\nlet _e5 = ormRead((&_param), (&_param1));\nreturn _e5;\n}\nlet _e6 = vUv_1;\nlet _e7 = reliefShift();\nlet _e8 = (_e6.xy + _e7);\n_param2 = vec3<f32>(_e8.x, _e8.y, 0f);\n_param3 = vec2<f32>(1f, 1f);\nlet _e9 = modelRead((&_param2), (&_param3));\nreturn _e9;\n}","fn layerOcclusionRange() -> vec2<f32> {","return unnamed_1.uLayerLooks[14i].zw;","return vec2<f32>(0f, 1f);\n}","fn layerOcclusionStrengths() -> vec2<f32> {","return unnamed_1.uLayerLooks[1i].zw;","fn layeredBegin() {","var _strength: vec2<f32>;\nvar _at: f32;\nvar _range: vec2<f32>;\nvar _bare: f32;\nvar _param: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _m: vec4<f32>;\nvar _at1: f32;\nvar _added: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: f32;\nvar _up: f32;\nvar _facing: f32;\nvar _param5: f32;\nvar _n: f32;\nvar _taken: f32;","var _keep: f32;","var _phi: bool;\nlColorOcclusion = 1f;\nlAmbientOcclusion = 1f;\nlet _e = layerOcclusionStrengths();\n_strength = _e;\nlet _e1 = (_strength[0u] > 0f);\n_phi = _e1;\nif !(_e1) {\n_phi = (_strength[1u] > 0f);\n}\nif _phi {\nlet _e2 = layerExtras();\n_at = ((_e2 + select(0f, 1f, (abs(((unnamed_1.uLayers[1i][3u]) - 1f)) < 0.5f))) + select(0f, 1f, ((unnamed_1.uLayers[2i][2u]) > 0.5f)));\nlet _e3 = layerOcclusionRange();\n_range = _e3;\nlet _e4 = _range[0u];\nlet _e5 = _range[1u];\nlet _e6 = vUv_1;\nlet _e7 = reliefShift();\nlet _e8 = (_e6.xy + _e7);\n_param = vec3<f32>(_e8.x, _e8.y, _at);\n_param1 = vec2<f32>(1f, 1f);\nlet _e9 = ormRead((&_param), (&_param1));\n_bare = (1f - mix(_e4, _e5, _e9.x));\nlColorOcclusion = max(0f, (1f - (_strength[0u] * _bare)));","lAmbientOcclusion = (1f - (_strength[1u] * _bare));\n}\nlet _e10 = layerWeights();\n_m = _e10;\nif ((unnamed_1.uLayers[2i][2u]) > 0.5f) {\nlet _e11 = layerExtras();\n_at1 = (_e11 + select(0f, 1f, (abs(((unnamed_1.uLayers[1i][3u]) - 1f)) < 0.5f)));\nlet _e12 = layerPlace();\nlet _e13 = (_e12 * (unnamed_1.uLayers[2i][3u]));\nlet _e14 = unnamed_1.uLayers[2i][3u];\n_param2 = vec3<f32>(_e13.x, _e13.y, _at1);\n_param3 = vec2(_e14);\nlet _e15 = ormRead((&_param2), (&_param3));","_added = (_e15.x * (unnamed_1.uLayers[3i][0u]));\nlet _e16 = _m;\nlet _e17 = _m;\nlet _e18 = _added;\n_param4 = (unnamed_1.uLayers[2i][2u]);\nlet _e19 = layerPick((&_param4));\n_m = mix(_e16, clamp((_e17 + vec4(_e18)), vec4(0f), vec4(1f)), _e19);\n}\nif ((unnamed_1.uLayers[3i][1u]) > 0.5f) {\n_up = ((normalize(vNormal_1).y * 0.5f) + 0.5f);","_facing = clamp(((unnamed_1.uLayers[3i][2u]) + ((unnamed_1.uLayers[3i][3u]) * _up)), 0f, 1f);\nlet _e20 = _m;\nlet _e21 = _facing;\n_param5 = (unnamed_1.uLayers[3i][1u]);\nlet _e22 = layerPick((&_param5));\n_m = mix(_e20, vec4(_e21), _e22);","}\n_n = (unnamed_1.uLayers[1i][1u]);\n_m = (_m * vec4<f32>(select(0f, 1f, (_n > 1.5f)), select(0f, 1f, (_n > 2.5f)), select(0f, 1f, (_n > 3.5f)), select(0f, 1f, (_n > 4.5f))));\nif ((unnamed_1.uLayers[2i][0u]) > 0.5f) {\n_taken = min((((_m[0u] + _m[1u]) + _m[2u]) + _m[3u]), 1f);\nlShare = (_m * _taken);\nlShareBase = (1f - _taken);\nreturn;\n}\n_keep = 1f;\nlShare[3u] = (_m[3u] * _keep);\n_keep = (_keep * (1f - _m[3u]));\nlShare[2u] = (_m[2u] * _keep);\n_keep = (_keep * (1f - _m[2u]));\nlShare[1u] = (_m[1u] * _keep);\n_keep = (_keep * (1f - _m[1u]));\nlShare[0u] = (_m[0u] * _keep);\n_keep = (_keep * (1f - _m[0u]));\nlShareBase = _keep;\nreturn;\n}","fn reliefBegin(_at: ptr<function, vec3<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>) {\nvar _code: i32;\nvar _local: f32;\nvar _toEye: vec3<f32>;\nvar _px: vec3<f32>;\nvar _py: vec3<f32>;\nvar _acrossV: vec3<f32>;\nvar _acrossU: vec3<f32>;\nvar _area: f32;\nvar _perArea: f32;\nvar _local1: f32;\nvar _depth: f32;\nvar _local2: f32;\nvar _facing: f32;\nvar _sine: f32;\nvar _run: f32;\nvar _slide: vec2<f32>;\nvar _turn: f32;\nvar _pixels: vec2<f32>;","var _local3: vec2<f32>;\nvar _steps: f32;\nvar _low: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;","var _above: f32;\nvar _gapAbove: f32;","var _below: f32;\nvar _gap: f32;\nvar _i: i32;\nvar _param3: vec2<f32>;\nvar _param4: vec2<f32>;\nvar _param5: vec2<f32>;\nvar _i1: i32;","var _middle: f32;","var _found: f32;\nvar _param6: vec2<f32>;\nvar _param7: vec2<f32>;\nvar _param8: vec2<f32>;\nvar _water: f32;\nvar _bentSine: f32;\nvar _bent: f32;\nvar _bed: f32;\nvar _i2: i32;\nvar _param9: vec2<f32>;\nvar _param10: vec2<f32>;\nvar _param11: vec2<f32>;","rShift = vec2<f32>(0f, 0f);\nrDeep = 0f;\nrWet = 0f;\nrUnder = 0f;\nlet _e = relieved();\nif !(_e) {\nreturn;\n}\n_code = i32((unnamed_1.uReliefMap[0i][1u]));\nif (_code >= 8i) {\n_local = f32(((_code >> bitcast<u32>(3i)) - 1i));\n} else {\n_local = (*_at)[2u];\n}\nrLayer = _local;\nrChannel = select(vec4<f32>(0f, 0f, 0f, 0f), vec4<f32>(1f, 1f, 1f, 1f), (vec4(((_code >> bitcast<u32>(1i)) & 3i)) == vec4<i32>(0i, 1i, 2i, 3i)));\nrDx = (*_dx);\nrDy = (*_dy);\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\nrOut = normalize(vNormal_1);\nif (dot(rOut, _toEye) < 0f) {\nrOut = -(rOut);\n}\n_px = dpdx(vWorldPos_1);\n_py = dpdy(vWorldPos_1);\n_acrossV = cross(_py, rOut);\n_acrossU = cross(rOut, _px);\n_area = dot(_px, _acrossV);\nif (abs(_area) > 0.0000000000000001f) {\n_local1 = (1f / _area);\n} else {\n_local1 = 0f;\n}\n_perArea = _local1;\nrU = (((_acrossV * (*_dx)[0u]) + (_acrossU * (*_dy)[0u])) * _perArea);\nrV = (((_acrossV * (*_dx)[1u]) + (_acrossU * (*_dy)[1u])) * _perArea);\n_depth = (unnamed_1.uReliefMap[0i][0u]);\nif (_depth > 0f) {\n_local2 = _depth;\n} else {\n_local2 = (-(_depth) / max(max(length(rU), length(rV)), 0.000001f));\n}\nrMetres = _local2;\n_facing = max(dot(rOut, _toEye), 0.001f);\n_sine = sqrt(max((1f - (_facing * _facing)), 0f));\n_run = (min((1f / _facing), ((unnamed_1.uReliefMap[1i][0u]) / max(_sine, 0.001f))) * rMetres);\n_slide = (-(vec2<f32>(dot(rU, _toEye), dot(rV, _toEye))) * _run);\n_turn = (((*_dx)[0u] * (*_dy)[1u]) - ((*_dx)[1u] * (*_dy)[0u]));\nif (abs(_turn) > 0.00000000000000000001f) {\n_local3 = (vec2<f32>(((_slide[0u] * (*_dy)[1u]) - (_slide[1u] * (*_dy)[0u])), (((*_dx)[0u] * _slide[1u]) - ((*_dx)[1u] * _slide[0u]))) / vec2(_turn));\n} else {\n_local3 = vec2<f32>(0f, 0f);\n}\n_pixels = _local3;\n_steps = min(ceil(length(_pixels)), (unnamed_1.uReliefMap[0i][2u]));\n_param = (*_at).xy;\n_param1 = (*_dx);\n_param2 = (*_dy);\nlet _e1 = reliefDepth((&_param), (&_param1), (&_param2));\n_low = _e1;\nif (_steps > 1f) {\n_above = 0f;\n_gapAbove = _low;\n_below = 0f;\n_gap = _low;\n_i = 0i;\nloop {\nif (_i < 64i) {\nif ((f32(_i) >= _steps) || (_gap <= 0f)) {\nbreak;\n}\n_above = _below;\n_gapAbove = _gap;\n_below = ((f32(_i) + 1f) / _steps);\n_param3 = ((*_at).xy + (_slide * _below));\n_param4 = (*_dx);\n_param5 = (*_dy);\nlet _e2 = reliefDepth((&_param3), (&_param4), (&_param5));\n_gap = (_e2 - _below);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_i1 = 0i;\nloop {\nif (_i1 < 3i) {\n_middle = mix(_above, _below, clamp((_gapAbove / max((_gapAbove - _gap), 0.00001f)), 0.15f, 0.85f));","_param6 = ((*_at).xy + (_slide * _middle));\n_param7 = (*_dx);","_param8 = (*_dy);\nlet _e3 = reliefDepth((&_param6), (&_param7), (&_param8));\n_found = (_e3 - _middle);\nif (_found > 0f) {\n_above = _middle;\n_gapAbove = _found;","} else {\n_below = _middle;\n_gap = _found;\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i1 = (_i1 + 1i);\n}\n}\n_low = mix(_above, _below, clamp((_gapAbove / max((_gapAbove - _gap), 0.00001f)), 0f, 1f));\n} else {\n_slide = vec2<f32>(0f, 0f);\n}\n_water = (unnamed_1.uReliefMap[1i][1u]);\nrShift = (_slide * _low);\nif (_low > _water) {\n_bentSine = (_sine / 1.33f);\n_bent = ((_facing * _bentSine) / (max(_sine, 0.001f) * sqrt((1f - (_bentSine * _bentSine)))));\n_bed = _low;\n_i2 = 0i;\nloop {\nif (_i2 < 2i) {\n_param9 = ((*_at).xy + (_slide * (_water + (_bent * (_bed - _water)))));\n_param10 = (*_dx);\n_param11 = (*_dy);\nlet _e4 = reliefDepth((&_param9), (&_param10), (&_param11));\n_bed = max(_e4, _water);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i2 = (_i2 + 1i);\n}\n}\nrShift = (_slide * (_water + (_bent * (_bed - _water))));\nrUnder = ((_bed - _water) * rMetres);\nrWet = smoothstep(0f, 0.02f, (_bed - _water));\n_low = _bed;\n}\nrDeep = _low;\nlet _e5 = ((*_at).xy + rShift);\n(*_at) = vec3<f32>(_e5.x, _e5.y, (*_at).z);\nrAt = (*_at).xy;\nreturn;\n}","fn eyeRefract(_at: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _n: vec3<f32>;\nvar _axis: vec3<f32>;\nvar _map: vec4<f32>;\nvar _mapped: bool;\nvar _iris: f32;\nvar _local: f32;\nvar _param: vec2<f32>;\nvar _height: f32;\nvar _local1: f32;\nvar _ray: vec3<f32>;\nvar _descent: f32;\nvar _travel: vec3<f32>;\nvar _across: vec3<f32>;\nvar _frame: mat3x3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: vec4<f32>;\nvar _param5: i32;\nvar _perMetre: f32;\nvar _shift: vec2<f32>;\n_n = normalize(vNormal_1);\n_axis = unnamed_1.uModelParams[1i].xyz;\nlet _e = (*_at);\n_map = textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e.x, _e.y), i32(_e.z));\n_mapped = ((unnamed_1.uModelParams[1i][3u]) > 0f);\nif _mapped {\n_local = _map[0u];\n} else {\n_param = (*_at).xy;\nlet _e1 = eyeIrisDisc((&_param));\n_local = _e1;\n}\n_iris = _local;\nlet _e2 = unnamed_1.uModelParams[0i][1u];\nif _mapped {\n_local1 = _map[1u];\n} else {\n_local1 = 1f;\n}\n_height = (_e2 * _local1);\n_ray = refract(-(normalize((unnamed_2.uCameraPos - vWorldPos_1))), _n, (1f / (unnamed_1.uModelParams[0i][2u])));","_descent = max(-(dot(_ray, _axis)), 0.001f);\n_travel = (_ray * (_height / _descent));\n_across = (_travel - (_axis * dot(_travel, _axis)));","_param1 = _n;\n_param2 = vWorldPos_1;\n_param3 = vUv_1.xy;\n_param4 = vTangent_1;\n_param5 = vHasTangents_1;\nlet _e3 = tangentFrame((&_param1), (&_param2), (&_param3), (&_param4), (&_param5));","_frame = _e3;\n_perMetre = (length(fwidth(vUv_1.xy)) / max(length(fwidth(vWorldPos_1)), 0.000000001f));\n_shift = (vec2<f32>(dot(_across, _frame[0]), dot(_across, _frame[1])) * (_perMetre * _iris));\nlet _e4 = ((*_at).xy + _shift);\nreturn vec3<f32>(_e4.x, _e4.y, (*_at)[2u]);\n}","fn modelSurfaceAt(_at: ptr<function, vec3<f32>>) -> vec3<f32> {","_param = (*_at);\nlet _e = eyeRefract((&_param));","return _e;","return (*_at);\n}","fn fxAnimate(_at: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _time: f32;\n_time = unnamed_2.uSurfaceScene[0u];\nlet _e = ((*_at).xy + fract((fx4_.xy * _time)));","(*_at) = vec3<f32>(_e.x, _e.y, (*_at).z);\nif (fx5_[1u] > 0f) {\nlet _e1 = floor((_time * fx5_[2u]));\nlet _e2 = fx5_[1u];\n(*_at)[2u] = ((*_at)[2u] + (_e1 - (floor((_e1 / _e2)) * _e2)));\n}\nreturn (*_at);\n}","fn fxLoad(_layer: ptr<function, i32>) {\nvar _size: vec2<i32>;\nvar _phi: bool;\n_size = vec2<i32>(textureDimensions(uSurfaceEffects_t, 0i));\nlet _e = ((_size[0u] < 6i) || ((*_layer) < 0i));\n_phi = _e;\nif !(_e) {\n_phi = ((*_layer) >= _size[1u]);\n}\nif _phi {\nreturn;\n}\nfx0_ = textureLoad(uSurfaceEffects_t, vec2<i32>(0i, (*_layer)), 0i);\nfx1_ = textureLoad(uSurfaceEffects_t, vec2<i32>(1i, (*_layer)), 0i);\nfx2_ = textureLoad(uSurfaceEffects_t, vec2<i32>(2i, (*_layer)), 0i);\nfx3_ = textureLoad(uSurfaceEffects_t, vec2<i32>(3i, (*_layer)), 0i);\nfx4_ = textureLoad(uSurfaceEffects_t, vec2<i32>(4i, (*_layer)), 0i);\nfx5_ = textureLoad(uSurfaceEffects_t, vec2<i32>(5i, (*_layer)), 0i);\nreturn;\n}","fn fxClear() {","fx0_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx1_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx2_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx3_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx4_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx5_ = vec4<f32>(0f, 0f, 0f, 0f);\nreturn;\n}","fn projectSurface(_at: ptr<function, vec3<f32>>, _frameAt: ptr<function, vec2<f32>>, _frameTangents: ptr<function, i32>) {\nvar _phi: bool;\n_phi = WORLD_UVS;","if _phi {\nlet _e1 = planarAt();\n(*_at) = vec3<f32>(_e1.x, _e1.y, (*_at).z);\n(*_frameAt) = (*_at).xy;\n(*_frameTangents) = 0i;\n}","fn main_1() {\nvar _lampsLit: i32;\nvar _surfaceAt: vec3<f32>;\nvar _frameAt: vec2<f32>;\nvar _frameTangents: i32;\nvar _param: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _param2: i32;","var _param3: i32;\nvar _param4: vec3<f32>;","var _param5: vec3<f32>;\nvar _fxDx: vec2<f32>;\nvar _fxDy: vec2<f32>;","var _param6: vec3<f32>;\nvar _param7: vec2<f32>;\nvar _param8: vec2<f32>;","var _param9: f32;","var _param10: f32;","var _param11: vec2<f32>;","var _albedo: vec3<f32>;\nvar _coverage: f32;\nvar _texel: vec4<f32>;\nvar _param12: vec3<f32>;\nvar _kept: f32;","var _tested: f32;\nvar _param13: f32;\nvar _param14: vec2<f32>;\nvar _share: f32;\nvar _param15: f32;\nvar _param16: f32;\nvar _param17: f32;\nvar _param18: vec2<f32>;\nvar _param19: f32;\nvar _param20: f32;","var _param21: f32;","var _param22: vec3<f32>;","var _ormOcclusion: f32;\nvar _ormRoughness: f32;\nvar _metal: f32;","var _t: vec3<f32>;\nvar _param23: vec3<f32>;","var _param24: vec3<f32>;\nvar _param25: f32;\nvar _param26: f32;\nvar _param27: f32;","var _weathered: vec4<f32>;\nvar _param28: vec3<f32>;\nvar _param29: vec3<f32>;\nvar _param30: f32;\nvar _windowGlow: vec3<f32>;\nvar _window: vec4<f32>;\nvar _param31: vec3<f32>;\nvar _param32: vec2<f32>;\nvar _param33: vec2<f32>;\nvar _param34: f32;\nvar _lit: vec3<f32>;\nvar _reflectedProbe: vec3<f32>;","var _reflectedTint: vec3<f32>;\nvar _reflectedRoughness: f32;\nvar _diffuseAlone: vec3<f32>;\nvar _glassGlow: vec3<f32>;\nvar _glassTransmission: f32;\nvar _glassFrost: f32;\nvar _thin: f32;","var _local: f32;","var _seesBehind: bool;\nvar _shadingNormal: vec3<f32>;\nvar _n: vec3<f32>;\nvar _twoSided: bool;\nvar _eyeward: vec3<f32>;\nvar _backFace: bool;","var _side: vec3<f32>;\nvar _param35: vec3<f32>;\nvar _unmapped: vec3<f32>;\nvar _param36: vec3<f32>;\nvar _param37: vec3<f32>;\nvar _param38: vec2<f32>;\nvar _param39: i32;","var _param40: vec3<f32>;","var _param41: vec3<f32>;\nvar _param42: vec3<f32>;\nvar _param43: vec2<f32>;","var _param44: vec3<f32>;\nvar _param45: f32;\nvar _param46: vec2<f32>;","var _reliefAmount: f32;\nvar _surfaceRoughness: f32;","var _reliefPixel: vec3<f32>;\nvar _reliefFootprint: f32;\nvar _reliefResolved: f32;","var _at: vec3<f32>;\nvar _here: f32;\nvar _param47: vec3<f32>;\nvar _dx: f32;\nvar _param48: vec3<f32>;\nvar _dy: f32;\nvar _param49: vec3<f32>;\nvar _dz: f32;\nvar _param50: vec3<f32>;","var _slope: vec3<f32>;\nvar _duvdx: vec2<f32>;\nvar _duvdy: vec2<f32>;\nvar _reliefPerStep: f32;\nvar _dHdx: f32;\nvar _param51: vec3<f32>;\nvar _param52: vec3<f32>;\nvar _dHdy: f32;\nvar _param53: vec3<f32>;\nvar _param54: vec3<f32>;","var _dpdx_: vec3<f32>;\nvar _dpdy_: vec3<f32>;","var _acrossV: vec3<f32>;\nvar _acrossU: vec3<f32>;\nvar _det: f32;\nvar _slope1: vec3<f32>;\nvar _lean: f32;\nvar _limit: f32;","var _param55: vec3<f32>;\nvar _param56: vec3<f32>;","var _param57: vec3<f32>;\nvar _param58: vec2<f32>;\nvar _param59: vec3<f32>;","var _param60: vec3<f32>;\nvar _param61: vec3<f32>;","var _param62: vec2<f32>;","var _customGlow: vec3<f32>;","var _param63: vec3<f32>;\nvar _param64: f32;","var _param65: f32;\nvar _param66: vec3<f32>;\nvar _param67: f32;\nvar _param68: vec3<f32>;\nvar _param69: vec3<f32>;\nvar _param70: vec2<f32>;\nvar _param71: vec3<f32>;\nvar _param72: vec4<f32>;\nvar _param73: vec4<f32>;","var _modelled: bool;\nvar _modelledBehind: bool;\nvar _param74: vec3<f32>;\nvar _param75: vec3<f32>;\nvar _param76: f32;\nvar _param77: f32;\nvar _param78: vec3<f32>;\nvar _glowBase: vec3<f32>;","var _param79: vec3<f32>;\nvar _param80: vec3<f32>;\nvar _param81: vec3<f32>;","var _param82: vec3<f32>;\nvar _param83: f32;\nvar _param84: f32;\nvar _param85: vec3<f32>;","var _sunDot: f32;","var _ndl: f32;\nvar _surfaceN: vec3<f32>;\nvar _param86: vec3<f32>;\nvar _param87: vec3<f32>;\nvar _surfaceNdl: f32;\nvar _sunShade: f32;\nvar _sunGlass: vec3<f32>;\nvar _sunColor: vec3<f32>;","var _param88: vec3<f32>;","var _sunFacing: f32;\nvar _direct: f32;\nvar _ambient: vec3<f32>;\nvar _param89: vec3<f32>;\nvar _sunModelSpecular: vec3<f32>;\nvar _param90: vec3<f32>;\nvar _param91: f32;\nvar _param92: f32;\nvar _sunModelFacing: f32;\nvar _param93: vec3<f32>;\nvar _param94: f32;\nvar _param95: vec3<f32>;\nvar _param96: vec3<f32>;\nvar _param97: f32;","var _param98: vec3<f32>;","var _halfway: vec3<f32>;\nvar _specColor: vec3<f32>;\nvar _sunVoH: f32;\nvar _sunSpec: vec3<f32>;\nvar _param99: vec3<f32>;\nvar _param100: f32;\nvar _param101: f32;\nvar _sunNdh: f32;\nvar _sunLobe: f32;\nvar _local1: f32;\nvar _param102: f32;\nvar _param103: f32;","var _param104: f32;\nvar _param105: f32;\nvar _param106: f32;\nvar _param107: f32;\nvar _param108: f32;\nvar _param109: f32;\nvar _param110: f32;\nvar _param111: f32;\nvar _sunHighlight: vec3<f32>;","var _grainMix: f32;\nvar _param112: vec3<f32>;\nvar _param113: vec3<f32>;\nvar _polish: f32;","var _param114: f32;","var _param115: f32;","var _toEye: vec3<f32>;\nvar _mirrored: vec3<f32>;","var _local2: vec3<f32>;\nvar _param116: vec3<f32>;\nvar _environment: vec3<f32>;","var _param117: vec3<f32>;\nvar _param118: vec3<f32>;","var _span: f32;\nvar _rough: f32;\nvar _facing: f32;\nvar _f0: f32;\nvar _fresnel: f32;","var _reflectAmount: f32;\nvar _ndv: f32;\nvar _weight: f32;\nvar _mirrorShare: f32;","var _param119: vec3<f32>;\nvar _param120: f32;\nvar _param121: vec3<f32>;\nvar _param122: f32;\nvar _param123: f32;\nvar _param124: f32;","var _param125: f32;\nvar _param126: vec3<f32>;\nvar _param127: vec3<f32>;\nvar _param128: vec3<f32>;\nvar _param129: vec3<f32>;\nvar _param130: vec3<f32>;\nvar _param131: f32;","var _param132: vec3<f32>;\nvar _param133: vec3<f32>;\nvar _param134: f32;\nvar _param135: f32;\nvar _param136: f32;","var _lightShade: f32;\nvar _lampOpen: vec3<f32>;","var _lampShadowed: vec3<f32>;\nvar _driftShare: f32;","var _param137: vec3<f32>;","var _clusterBaseTexel: i32;\nvar _clusterLights: i32;\nvar _clusteredArm: bool;","var _clusterView: vec3<f32>;\nvar _clusterDepth: f32;\nvar _clusterHalfH: f32;","var _clusterHalfW: f32;\nvar _clusterTileX: i32;\nvar _clusterTileY: i32;\nvar _clusterSlice: i32;\nvar _param138: i32;","var _fixtureSize: vec2<f32>;\nvar _fixtureProfiles: bool;\nvar _fixtureShapes: bool;\nvar _packedIndices: vec4<u32>;\nvar _lampLit: vec3<f32>;\nvar _slot: i32;\nvar _lightChannels: f32;\nvar _lightExponent: f32;","var _areaDoors: vec2<f32>;\nvar _clusteredArea: bool;\nvar _areaTwoSided: f32;\nvar _param139: i32;\nvar _component: i32;\nvar _pair: u32;\nvar _local3: u32;\nvar _local4: u32;\nvar _local5: u32;\nvar _i: i32;\nvar _local6: u32;\nvar _record: i32;\nvar _rec0_: vec4<u32>;\nvar _param140: i32;\nvar _lightPos: vec3<f32>;\nvar _lightRadius: f32;\nvar _rec1_: vec4<u32>;\nvar _param141: i32;\nvar _lightColor: vec3<f32>;\nvar _sizeAndWeight: vec2<f32>;\nvar _lightSourceRadius: f32;\nvar _lightWeight: f32;\nvar _shadowSlot: i32;\nvar _lightDir: vec3<f32>;\nvar _lightCone: vec2<f32>;\nvar _iesProfile: f32;\nvar _iesAxis: vec3<f32>;\nvar _cookie: f32;","var _rec2_: vec4<u32>;\nvar _param142: i32;\nvar _rec3_: vec4<u32>;\nvar _param143: i32;\nvar _rec4_: vec4<u32>;\nvar _param144: i32;\nvar _rec5_: vec4<u32>;\nvar _param145: i32;\nvar _local7: i32;","var _litChannels: i32;\nvar _surfaceChannels: i32;","var _seenCentre: vec3<f32>;\nvar _seenHalf: vec2<f32>;\nvar _param146: vec3<f32>;","var _param147: vec3<f32>;\nvar _param148: vec3<f32>;\nvar _param149: vec2<f32>;\nvar _param150: vec2<f32>;","var _areaForm: f32;\nvar _param151: vec3<f32>;","var _param152: vec3<f32>;\nvar _param153: vec3<f32>;\nvar _param154: vec3<f32>;\nvar _param155: vec2<f32>;\nvar _areaWindow: f32;","var _param156: vec3<f32>;\nvar _param157: vec3<f32>;\nvar _param158: vec3<f32>;\nvar _param159: vec2<f32>;\nvar _param160: vec3<f32>;\nvar _param161: f32;\nvar _param162: f32;\nvar _param163: vec3<f32>;\nvar _param164: vec3<f32>;\nvar _param165: vec3<f32>;\nvar _param166: f32;\nvar _param167: vec3<f32>;\nvar _param168: f32;\nvar _param169: bool;\nvar _param170: vec3<f32>;\nvar _param171: vec3<f32>;","var _toLight: vec3<f32>;\nvar _dist: f32;\nvar _coneFalloff: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window1: f32;\nvar _ndl1: f32;\nvar _backNdl: f32;\nvar _local8: f32;\nvar _shadowWeight: f32;\nvar _occl: f32;","var _lampGlass: vec3<f32>;\nvar _shaded: f32;","var _param172: vec3<f32>;","var _iesRow: f32;\nvar _iesRay: vec3<f32>;\nvar _iesU: f32;\nvar _iesAngle: f32;\nvar _iesTurns: f32;","var _cookieTint: vec3<f32>;\nvar _iesRef: vec3<f32>;\nvar _iesRefLen: f32;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local9: f32;\nvar _param173: vec3<f32>;","var _param174: f32;\nvar _param175: f32;\nvar _lampModelLight: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param176: vec3<f32>;\nvar _param177: f32;\nvar _param178: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local10: f32;\nvar _param179: f32;\nvar _param180: f32;\nvar _param181: f32;\nvar _param182: f32;\nvar _param183: f32;","var _param184: f32;\nvar _param185: f32;\nvar _param186: f32;\nvar _param187: f32;\nvar _param188: f32;\nvar _param189: f32;\nvar _param190: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param191: vec3<f32>;\nvar _param192: vec3<f32>;\nvar _param193: vec3<f32>;\nvar _param194: vec2<f32>;\nvar _param195: vec2<f32>;\nvar _signedForm: f32;\nvar _param196: vec3<f32>;\nvar _param197: vec3<f32>;\nvar _param198: vec3<f32>;\nvar _param199: vec3<f32>;\nvar _param200: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local11: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _param201: vec3<f32>;\nvar _param202: vec3<f32>;\nvar _param203: vec3<f32>;\nvar _param204: vec2<f32>;","var _param205: vec3<f32>;\nvar _param206: f32;\nvar _param207: f32;\nvar _param208: vec3<f32>;\nvar _param209: vec3<f32>;\nvar _param210: vec3<f32>;\nvar _param211: f32;\nvar _param212: vec3<f32>;\nvar _param213: f32;\nvar _param214: bool;\nvar _param215: vec3<f32>;\nvar _param216: vec3<f32>;","var _lampOpenFloor: vec3<f32>;","var _lampShade: vec3<f32>;","var _param217: vec3<f32>;\nvar _param218: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param219: vec3<f32>;\nvar _param220: vec3<f32>;\nvar _local12: vec3<f32>;","var _param221: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local13: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param222: vec3<f32>;\nvar _fxGlow: f32;\nvar _local14: f32;\nvar _param223: f32;","var _param224: vec2<f32>;\nvar _param225: vec3<f32>;","var _inside: vec3<f32>;","var _fog: f32;\nvar _away: f32;\nvar _taken: vec3<f32>;\nvar _param226: f32;\nvar _param227: f32;\nvar _param228: f32;\nvar _param229: f32;\nvar _param230: vec3<f32>;","var _param231: f32;","var _param232: vec3<f32>;\nvar _param233: f32;\nvar _glow: vec3<f32>;\nvar _param234: f32;\nvar _param235: f32;","var _param236: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local15: vec3<f32>;\nvar _param237: f32;\nvar _param238: f32;\nvar _param239: f32;\nvar _param240: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param241: vec3<f32>;\nvar _param242: vec3<f32>;\nvar _param243: vec2<f32>;\nvar _param244: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param245: vec3<f32>;\nvar _param246: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param247: vec3<f32>;","var _alpha: f32;","var _z: f32;\nvar _falloff1: f32;","var _w: f32;","var _param248: vec3<f32>;\nvar _param249: vec3<f32>;\nvar _param250: f32;\nvar _param251: f32;\nvar _param252: f32;","var _share1: f32;\nvar _heat: vec3<f32>;","var _phi2: bool;\nvar _phi3: bool;","var _phi4: bool;\nvar _phi5: bool;\nvar _phi6: bool;","var _phi7: bool;","var _phi8: bool;\nvar _phi9: bool;\nvar _phi10: bool;\nvar _phi11: bool;\nvar _phi12: bool;\nvar _phi13: bool;\nvar _phi14: bool;\nvar _phi15: bool;","var _phi16: bool;","var _phi17: bool;\nvar _phi18: bool;\nvar _phi19: bool;","var _phi20: bool;","_lampsLit = 0i;\nlet _e = vUv_1.xy;\n_surfaceAt = vec3<f32>(_e.x, _e.y, floor((vUv_1[2u] + 0.5f)));","_frameAt = vUv_1.xy;\n_frameTangents = vHasTangents_1;\n_param = _surfaceAt;\n_param1 = _frameAt;\n_param2 = _frameTangents;\nprojectSurface((&_param), (&_param1), (&_param2));\n_surfaceAt = _param;","_frameAt = _param1;\n_frameTangents = _param2;","if SURFACE_CUTS {","let _e1 = vWorldPos_1;\nif (dot(vec4<f32>(_e1.x, _e1.y, _e1.z, 1f), unnamed_2.uClipPlane) < 0f) {\ndiscard;\n}","fxClear();","if SURFACE_EFFECTS {","_param3 = i32(_surfaceAt[2u]);\nfxLoad((&_param3));\n_param4 = _surfaceAt;\nlet _e2 = fxAnimate((&_param4));\n_surfaceAt = _e2;","_param5 = _surfaceAt;\nlet _e3 = modelSurfaceAt((&_param5));\n_surfaceAt = _e3;\n_fxDx = dpdx(_surfaceAt.xy);\n_fxDy = dpdy(_surfaceAt.xy);","_param6 = _surfaceAt;\n_param7 = _fxDx;\n_param8 = _fxDy;\nreliefBegin((&_param6), (&_param7), (&_param8));\n_surfaceAt = _param6;","_phi = LAYERED;","let _e4 = layered();\n_phi = _e4;","if _phi {\nlayeredBegin();\n}","surfaceSpecular = vSpecular_1;\n_phi1 = LAYERED;","let _e5 = layered();\n_phi1 = _e5;","if _phi1 {\n_param9 = vSpecular_1;\nlet _e6 = layeredSpecular((&_param9));","surfaceSpecular = _e6;\n}","let _e7 = (unnamed_1.uWriteMode[1u] != 0f);\n_phi2 = _e7;\nif _e7 {\n_param10 = unnamed_1.uWriteMode[1u];\nlet _e8 = ditherKeeps((&_param10));\n_phi2 = !(_e8);\n}\nif _phi2 {\ndiscard;\n}","}\nif SURFACE_CUTS {","let _e9 = (unnamed_1.uWriteMode[2u] != 0f);\n_phi3 = _e9;\nif _e9 {\nlet _e10 = ditherThreshold();\n_phi3 = (_e10 >= vAlpha_1);\n}\nif _phi3 {\ndiscard;\n}","if SURFACE_OVERLAY {","_param11 = _surfaceAt.xy;\nlet _e11 = overlayCuts((&_param11));\nif _e11 {\ndiscard;\n}","_albedo = vColor_1;\n_coverage = 1f;\nif (unnamed_1.uMaterialFlags[0u] != 0i) {\n_param12 = _surfaceAt;\nlet _e12 = albedoTexel((&_param12));\n_texel = _e12;\n_kept = _texel[3u];","if (unnamed_1.uCutout[0u] > 0f) {\nlet _e13 = _frameAt;\nlet _e14 = textureDimensions(uAlbedo_t, 0i);\n_param13 = _texel[3u];\n_param14 = (_e13 * vec2<f32>(vec2<i32>(_e14).xy));\nlet _e15 = cutoutAlpha((&_param13), (&_param14));","_tested = _e15;\nif (unnamed_1.uCutout[1u] == 0f) {\nif (_tested < unnamed_1.uCutout[0u]) {\ndiscard;\n}\n} else {\n_param15 = _tested;\n_param16 = unnamed_1.uCutout[0u];\nlet _e16 = cutoutShare((&_param15), (&_param16));\n_share = _e16;\nif (unnamed_1.uCutout[1u] == 1f) {\n_param17 = _share;\n_param18 = gl_FragCoord_1.xy;\n_param19 = unnamed_2.uHighlightMin[3u];\nlet _e17 = cutoutKeeps((&_param17), (&_param18), (&_param19));\nif !(_e17) {\ndiscard;\n}\n_kept = 1f;\n} else {\nif ((_share * unnamed_1.uCutout[1u]) < 0.5f) {\ndiscard;\n}\n_param20 = _share;\n_param21 = unnamed_1.uCutout[1u];\nlet _e18 = coverageAlpha((&_param20), (&_param21));\n_kept = _e18;\n}\n}\n}","_phi4 = LAYERED;","let _e19 = layered();\n_phi4 = _e19;","if _phi4 {\n_param22 = _albedo;\nlet _e20 = layeredColor((&_param22));\n_albedo = _e20;\n}","_albedo = (_albedo * _texel.xyz);","_coverage = _kept;\n}\n_ormOcclusion = 1f;\n_ormRoughness = vRoughness_1;\n_metal = 0f;\nif (unnamed_1.uMaterialFlags[1u] != 0i) {\n_param23 = _surfaceAt;\nlet _e21 = ormTexel((&_param23));\n_t = _e21;\n_ormOcclusion = mix(1f, _t[0u], unnamed_1.uOrmScale[0u]);\n_ormRoughness = clamp((_t[1u] * unnamed_1.uOrmScale[1u]), 0f, 1f);\n_metal = clamp((_t[2u] * unnamed_1.uOrmScale[2u]), 0f, 1f);\n}","_param24 = _albedo;\n_param25 = _ormOcclusion;\n_param26 = _ormRoughness;\n_param27 = _metal;\nreliefSurface((&_param24), (&_param25), (&_param26), (&_param27));\n_albedo = _param24;\n_ormOcclusion = _param25;\n_ormRoughness = _param26;\n_metal = _param27;","fxNormal = normalize(vNormal_1);\nfxDistance = distance(vWorldPos_1, unnamed_2.uCameraPos);\nfxOpen = 1f;","weatherBegin();","_param28 = vWorldPos_1;\n_param29 = _albedo;\n_param30 = _ormRoughness;\nlet _e22 = fxWeather((&_param28), (&_param29), (&_param30));\n_weathered = _e22;\n_albedo = _weathered.xyz;\n_ormRoughness = _weathered[3u];\n_windowGlow = vec3<f32>(0f, 0f, 0f);\nif (fx0_[0u] > 0f) {\n_param31 = _surfaceAt;\n_param32 = _fxDx;\n_param33 = _fxDy;\n_param34 = _coverage;\nlet _e23 = fxWindows((&_param31), (&_param32), (&_param33), (&_param34));\n_window = _e23;\n_albedo = mix(_albedo, (fxRoom * 0.35f), vec3(_window[3u]));\n_windowGlow = _window.xyz;\n}\n_lit = _albedo;\n_reflectedProbe = vec3<f32>(0f, 0f, 0f);\n_reflectedTint = vec3<f32>(0f, 0f, 0f);\n_reflectedRoughness = 1f;\n_diffuseAlone = vec3<f32>(0f, 0f, 0f);\n_glassGlow = vec3<f32>(0f, 0f, 0f);","_glassTransmission = 0f;\n_glassFrost = 0f;\n_thin = 0f;","if SURFACE_GLASS {","_glassTransmission = unnamed_1.uSeeThrough[2u];\n_glassFrost = unnamed_1.uSeeThrough[3u];\nif (_glassTransmission > 0f) {\n_local = 0f;\n} else {\n_local = unnamed_1.uGlassTint[3u];\n}\n_thin = _local;","_seesBehind = ((_glassTransmission > 0f) || (_thin > 0f));\n_shadingNormal = normalize(vNormal_1);\nif (unnamed_1.uLightingEnabled != 0i) {\n_n = normalize(vNormal_1);\n_twoSided = ((unnamed_1.uMaterialFlags[3u] != 0i) || (_glassTransmission > 0f));\n_eyeward = (unnamed_2.uCameraPos - vWorldPos_1);\nlet _e24 = _twoSided;\n_phi5 = _e24;\nif _e24 {\n_phi5 = (dot(_n, _eyeward) < 0f);\n}\n_backFace = _phi5;\n_side = vec3<f32>(0f, 0f, 0f);\nif (_twoSided || MODEL_FINISH) {\n_param35 = _eyeward;\nlet _e25 = seenSide((&_param35));\n_side = _e25;\nif (_twoSided && any((_side != vec3<f32>(0f, 0f, 0f)))) {\n_backFace = (dot(_n, _side) < 0f);\n}\n}\n_unmapped = _n;\nif (unnamed_1.uNormalStrength > 0f) {\n_param36 = _n;\n_param37 = _surfaceAt;\n_param38 = _frameAt;\n_param39 = _frameTangents;\nlet _e26 = normalMapped((&_param36), (&_param37), (&_param38), (&_param39));\n_n = _e26;\n}","_param40 = _n;\nlet _e27 = reliefNormal((&_param40));\n_n = _e27;","_param41 = _n;\n_param42 = _unmapped;","_param43 = _surfaceAt.xy;\nlet _e28 = overlayWrinkle((&_param41), (&_param42), (&_param43));\n_n = _e28;","_phi6 = SURFACE_DETAIL;","if SURFACE_DETAIL {","let _e29 = detailed();\n_phi6 = _e29;","if _phi6 {\n_param44 = _n;\n_param45 = _ormOcclusion;\n_param46 = _surfaceAt.xy;\nsurfaceDetail((&_param44), (&_param45), (&_param46));\n_n = _param44;","_ormOcclusion = _param45;\n}","_reliefAmount = 0f;","if SURFACE_EXTRAS {","_reliefAmount = (unnamed_1.uRelief[0u] * max(vRelief_1, 0f));","_surfaceRoughness = clamp(((_ormRoughness + (_reliefAmount * 0.35f)) + (unnamed_1.uNormalStrength * 0.35f)), 0f, 1f);","_reliefPixel = (fwidth(vWorldPos_1) * unnamed_1.uRelief[1u]);\n_reliefFootprint = max(max(_reliefPixel[0u], _reliefPixel[1u]), _reliefPixel[2u]);\n_reliefResolved = (_reliefAmount * (1f - smoothstep(0.5f, 1.5f, _reliefFootprint)));\nif (_reliefResolved > 0f) {\n_at = (vWorldPos_1 * unnamed_1.uRelief[1u]);\n_param47 = _at;\nlet _e30 = grain_2((&_param47));","_here = _e30;\n_param48 = (_at + vec3<f32>(0.5f, 0f, 0f));\nlet _e31 = grain_2((&_param48));\n_dx = (_e31 - _here);\n_param49 = (_at + vec3<f32>(0f, 0.5f, 0f));\nlet _e32 = grain_2((&_param49));\n_dy = (_e32 - _here);\n_param50 = (_at + vec3<f32>(0f, 0f, 0.5f));","let _e33 = grain_2((&_param50));\n_dz = (_e33 - _here);\n_slope = vec3<f32>(_dx, _dy, _dz);\n_slope = (_slope - (_n * dot(_slope, _n)));\n_n = normalize((_n - ((_slope * _reliefResolved) * 1.6f)));\n}","}\nif SURFACE_EXTRAS {","let _e34 = (unnamed_1.uMaterialFlags[0u] != 0i);\n_phi7 = _e34;\nif _e34 {","_phi7 = (unnamed_1.uTextureRelief != 0f);","}\nif _phi7 {\n_duvdx = dpdx(vUv_1.xy);\n_duvdy = dpdy(vUv_1.xy);\n_reliefPerStep = (unnamed_1.uTextureRelief * 0.5f);\nlet _e35 = (vUv_1.xy + _duvdx);\nlet _e36 = vec3<f32>(_e35.x, _e35.y, _surfaceAt[2u]);\n_param51 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e36.x, _e36.y), i32(_e36.z)).xyz;","let _e37 = surfaceHeight((&_param51));\nlet _e38 = (vUv_1.xy - _duvdx);\nlet _e39 = vec3<f32>(_e38.x, _e38.y, _surfaceAt[2u]);\n_param52 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e39.x, _e39.y), i32(_e39.z)).xyz;\nlet _e40 = surfaceHeight((&_param52));\n_dHdx = ((_e37 - _e40) * _reliefPerStep);\nlet _e41 = (vUv_1.xy + _duvdy);\nlet _e42 = vec3<f32>(_e41.x, _e41.y, _surfaceAt[2u]);\n_param53 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e42.x, _e42.y), i32(_e42.z)).xyz;\nlet _e43 = surfaceHeight((&_param53));\nlet _e44 = (vUv_1.xy - _duvdy);\nlet _e45 = vec3<f32>(_e44.x, _e44.y, _surfaceAt[2u]);\n_param54 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e45.x, _e45.y), i32(_e45.z)).xyz;\nlet _e46 = surfaceHeight((&_param54));\n_dHdy = ((_e43 - _e46) * _reliefPerStep);\n_dpdx_ = dpdx(vWorldPos_1);","_dpdy_ = dpdy(vWorldPos_1);\n_acrossV = cross(_dpdy_, _n);\n_acrossU = cross(_n, _dpdx_);\n_det = dot(_dpdx_, _acrossV);\n_slope1 = (((_acrossV * _dHdx) + (_acrossU * _dHdy)) * sign(_det));\n_lean = length(_slope1);\n_limit = (abs(_det) * 1f);","if (_lean > _limit) {\n_slope1 = (_slope1 * (_limit / _lean));\n}\n_n = normalize(((_n * abs(_det)) - _slope1));\n_surfaceRoughness = clamp((_surfaceRoughness + (abs(unnamed_1.uTextureRelief) * 0.35f)), 0f, 1f);\n}","_shadingNormal = _n;\nif _backFace {\n_n = -(_n);\n}\n_param55 = _n;","_param56 = _side;\nlet _e47 = leantUp((&_param55), (&_param56));\n_n = _e47;","_param57 = _albedo;\n_param58 = _surfaceAt.xy;\n_param59 = _n;","let _e48 = overlayRimBase((&_param57), (&_param58), (&_param59));","_albedo = _e48;","_phi8 = IRIDESCENT_OVERLAY;","if IRIDESCENT_OVERLAY {","let _e49 = iridescent();\n_phi8 = _e49;","if _phi8 {\n_param60 = _albedo;\n_param61 = _n;\n_param62 = _surfaceAt.xy;\nlet _e50 = iridescentBase((&_param60), (&_param61), (&_param62));\n_albedo = _e50;\n}","_customGlow = vec3<f32>(0f, 0f, 0f);","let _e51 = unnamed_2.uCameraPos;\nlet _e52 = vWorldPos_1;\nlet _e53 = unnamed_1.uModelParams[1i].xy;\nlet _e54 = unnamed_1.uModelParams[1i][2u];\nlet _e55 = unnamed_1.uModelParams[1i][3u];\n_param63 = _albedo;\n_param64 = _surfaceRoughness;\n_param65 = _metal;\n_param66 = _n;\n_param67 = _coverage;\n_param68 = _customGlow;\n_param69 = vWorldPos_1;\n_param70 = _surfaceAt.xy;\n_param71 = normalize((_e51 - _e52));\n_param72 = unnamed_1.uModelParams[0i];\n_param73 = vec4<f32>(_e53.x, _e53.y, (abs(_e54) - 1f), _e55);\ncustomSurface((&_param63), (&_param64), (&_param65), (&_param66), (&_param67), (&_param68), (&_param69), (&_param70), (&_param71), (&_param72), (&_param73));","_albedo = _param63;\n_surfaceRoughness = _param64;\n_metal = _param65;\n_n = _param66;\n_coverage = _param67;\n_customGlow = _param68;\n_surfaceRoughness = clamp(_surfaceRoughness, 0f, 1f);\n_metal = clamp(_metal, 0f, 1f);\n_coverage = clamp(_coverage, 0f, 1f);\n_n = normalize(_n);","let _e56 = modelOn();\n_modelled = _e56;\nlet _e57 = modelSeesBehind();\n_modelledBehind = _e57;\nif _modelled {\n_param74 = _n;\n_param75 = _albedo;\n_param76 = _surfaceRoughness;\n_param77 = _metal;\n_param78 = _surfaceAt;\nmodelSurface((&_param74), (&_param75), (&_param76), (&_param77), (&_param78));\n}\n_glowBase = _albedo;","if BASE_DECALS {","let _e58 = vNormal_1;\n_param79 = _albedo;\n_param80 = vWorldPos_1;\n_param81 = normalize(_e58);\nlet _e59 = baseDecals((&_param79), (&_param80), (&_param81));\n_albedo = _e59;","_param82 = _albedo;\n_param83 = _surfaceRoughness;\n_param84 = _metal;\n_param85 = _n;\nweatherLay((&_param82), (&_param83), (&_param84), (&_param85));\n_albedo = _param82;\n_surfaceRoughness = _param83;\n_metal = _param84;\n_n = _param85;","let _e60 = modelAlbedoAlone();\nif _e60 {\nlet _e61 = _albedo;\noutColor = vec4<f32>(_e61.x, _e61.y, _e61.z, 1f);\nreturn;\n}\n_sunDot = dot(_n, unnamed_2.uDirectionalDir);\n_ndl = max(_sunDot, 0f);\n_surfaceN = normalize(vNormal_1);\nif _backFace {\n_surfaceN = -(_surfaceN);\n}\n_param86 = _surfaceN;\n_param87 = _side;\nlet _e62 = leantUp((&_param86), (&_param87));\n_surfaceN = _e62;\n_surfaceNdl = dot(_surfaceN, unnamed_2.uDirectionalDir);\n_sunShade = 1f;\n_sunGlass = vec3<f32>(1f, 1f, 1f);\n_sunColor = (unnamed_2.uDirectionalColor * _sunGlass);\n_sunShade = (_sunShade * vSkyDirect_1);","_param88 = unnamed_2.uDirectionalDir;\nlet _e63 = reliefSunShade((&_param88));\n_sunShade = (_sunShade * _e63);","_sunFacing = smoothstep(0f, 0.02f, _surfaceNdl);\n_direct = ((_ndl * _sunShade) * _sunFacing);\nif _seesBehind {\n_glassGlow = (_glassGlow + ((_sunColor * max(-(_surfaceNdl), 0f)) * _sunShade));\n}\n_ambient = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_n[1u] * 0.5f) + 0.5f)));\nif ((unnamed_1.uAmbientSH[6i][3u]) > 0.5f) {\n_param89 = _n;\nlet _e64 = ambientHarmonics((&_param89));\n_ambient = _e64;\n}\n_phi9 = LAYERED;","let _e65 = layered();\n_phi9 = _e65;","if _phi9 {\nlet _e66 = layeredAmbient();\n_ambient = (_ambient * _e66);","_sunModelSpecular = vec3<f32>(0f, 0f, 0f);\nif _modelled {\n_param90 = unnamed_2.uDirectionalDir;\n_param91 = 0f;\n_param92 = 0f;","modelLight((&_param90), (&_param91), (&_param92));\n_sunModelFacing = select(_sunFacing, 1f, _modelledBehind);\n_param93 = _ambient;\nlet _e67 = modelAmbient((&_param93));\nlet _e68 = _sunColor;\nlet _e69 = mDiffuse;\n_param94 = _sunShade;\nlet _e70 = modelShade((&_param94));\n_lit = (_e67 + (((_e68 * _e69) * _e70) * _sunModelFacing));\nlet _e71 = modelSunSpecular();\n_sunModelSpecular = (((_e71 * _sunColor) * _sunShade) * _sunModelFacing);\n} else {\n_lit = (_albedo * (_ambient + ((_sunColor * _direct) * (1f - _metal))));\n}\n_param95 = _n;\n_param96 = _albedo;","_param97 = _metal;\nlet _e72 = modelBaked((&_param95), (&_param96), (&_param97));\n_lit = (_lit + _e72);","_param98 = (_sunColor * _sunShade);\nlet _e73 = weatherGlint((&_param98));\n_lit = (_lit + _e73);","_halfway = normalize((unnamed_2.uDirectionalDir + normalize((unnamed_2.uCameraPos - vWorldPos_1))));\n_specColor = mix(vec3(surfaceSpecular), _albedo, vec3(_metal));\n_sunVoH = max(dot(normalize((unnamed_2.uCameraPos - vWorldPos_1)), _halfway), 0f);\n_param99 = _specColor;","_param100 = _sunVoH;\n_param101 = _metal;\nlet _e74 = highlightTint((&_param99), (&_param100), (&_param101));\n_sunSpec = _e74;\n_sunNdh = max(dot(_n, _halfway), 0f);\nlet _e75 = physicalSpecular();\nif _e75 {\nlet _e76 = _n;\nlet _e77 = unnamed_2.uCameraPos;\nlet _e78 = vWorldPos_1;\n_param102 = _sunNdh;\n_param103 = _ndl;\n_param104 = dot(_e76, normalize((_e77 - _e78)));","_param105 = _surfaceRoughness;\n_param106 = 0f;\n_param107 = 1f;\nlet _e79 = physicalLobe((&_param102), (&_param103), (&_param104), (&_param105), (&_param106), (&_param107));\n_local1 = _e79;\n} else {\n_param108 = _sunNdh;\n_param109 = _surfaceRoughness;\nlet _e80 = specularLobe((&_param108), (&_param109));\n_param110 = _ndl;\n_param111 = _surfaceRoughness;\nlet _e81 = lobeShare((&_param110), (&_param111));\n_local1 = (_e80 * _e81);\n}\n_sunLobe = _local1;\n_sunHighlight = ((((_sunColor * _sunLobe) * _sunSpec) * _sunShade) * _sunFacing);\nif _modelled {\n_sunHighlight = _sunModelSpecular;\n}\n_lit = (_lit + (_sunHighlight * (1f - _metal)));\nlet _e82 = (vGrain_1 > 0f);\n_phi10 = _e82;","if _e82 {\n_phi10 = (unnamed_1.uGrain > 0f);\n}\nif _phi10 {\n_param112 = (vWorldPos_1 * 26f);\nlet _e83 = grain_2((&_param112));\n_param113 = (vWorldPos_1 * 4.5f);\nlet _e84 = grain_2((&_param113));\n_grainMix = mix(_e83, _e84, 0.45f);\n_lit = (_lit * mix(1f, mix(0.94f, 1.06f, _grainMix), (unnamed_1.uGrain * vGrain_1)));\n}\n_polish = unnamed_1.uEnvironmentDials[1u];","_param114 = _polish;\nlet _e85 = reliefPolish((&_param114));\n_polish = _e85;","_param115 = _polish;\nlet _e86 = weatherPolish((&_param115));\n_polish = _e86;","let _e87 = (unnamed_1.uEnvironmentDials[1u] > 0f);\n_phi11 = _e87;\nif !(_e87) {\n_phi11 = (unnamed_1.uMaterialFlags[1u] != 0i);","}\nlet _e88 = (_phi11 || _modelled);\n_phi12 = _e88;\nif !(_e88) {\nlet _e89 = mirrored_3();\n_phi12 = _e89;\n}\nlet _e90 = _phi12;\n_phi13 = _e90;\nif !(_e90) {\nlet _e91 = reliefWaters();","_phi13 = _e91;\n}\nlet _e92 = _phi13;\n_phi14 = _e92;\nif !(_e92) {\nlet _e93 = weatherWaters();\n_phi14 = _e93;\n}\nlet _e94 = _phi14;\n_phi15 = _e94;\nif _e94 {\nlet _e95 = modelReflects();","_phi15 = _e95;\n}\nif _phi15 {\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\nlet _e96 = _toEye;\nif _modelled {\n_param116 = _n;\nlet _e97 = modelReflectNormal((&_param116));\n_local2 = _e97;\n} else {\n_local2 = _n;","}\n_mirrored = reflect(-(_e96), _local2);\n_environment = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));","_param117 = _environment;\n_param118 = _mirrored;","let _e98 = weatherSky((&_param117), (&_param118));","_environment = _e98;","_environment = (_environment * mix(1f, unnamed_1.uEnvironmentDials[2u], _metal));\nif (unnamed_1.uEnvironmentMixing[0u] != 0f) {\n_span = max((unnamed_1.uEnvironmentMixing[2u] - unnamed_1.uEnvironmentMixing[1u]), 0.0001f);\n_rough = clamp(((_surfaceRoughness - unnamed_1.uEnvironmentMixing[1u]) / _span), 0f, 1f);\n_environment = (_environment * (1f + (((unnamed_1.uEnvironmentMixing[0u] * _rough) * _rough) * (3f - (2f * _rough)))));\n}\n_facing = (1f - max(dot(_n, _toEye), 0f));\n_f0 = mix(0.04f, 1f, _metal);\n_fresnel = mix(_f0, 1f, ((((_facing * _facing) * _facing) * _facing) * _facing));\n_reflectAmount = max((_polish * (1f - _surfaceRoughness)), _metal);\n_ndv = (1f - _facing);\n_weight = clamp((_fresnel * _reflectAmount), 0f, 1f);\n_mirrorShare = 0f;","_param119 = _environment;","_param120 = _weight;\n_param121 = _n;\n_param122 = _ndv;\n_param123 = _surfaceRoughness;\n_param124 = _metal;\nlet _e99 = mirrorOver((&_param119), (&_param120), (&_param121), (&_param122), (&_param123), (&_param124));\n_environment = _param119;\n_weight = _param120;\n_mirrorShare = _e99;","if _modelled {\n_param125 = _weight;\nlet _e100 = modelReflectance((&_param125));\n_weight = _e100;\n}\nif _modelled {\n_param126 = _environment;\nlet _e101 = modelEnvironment((&_param126));\n_environment = _e101;\n}\n_lit = mix(_lit, (_environment * mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal))), vec3(_weight));\n_reflectedTint = (mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal)) * _weight);\n_reflectedProbe = (_environment * _reflectedTint);\n_reflectedRoughness = _surfaceRoughness;\nif _modelled {\nlet _e102 = _sunColor;\nlet _e103 = _sunShade;\nlet _e104 = _sunFacing;\n_param127 = _ambient;\n_param128 = (_e102 * (_e103 * _e104));","let _e105 = modelOver((&_param127), (&_param128));\n_lit = (_lit + _e105);\n_param129 = _reflectedProbe;\n_param130 = _reflectedTint;\n_param131 = _reflectedRoughness;\nmodelReflected((&_param129), (&_param130), (&_param131));\n_reflectedProbe = _param129;","_reflectedTint = _param130;\n_reflectedRoughness = _param131;\n}","_reflectedProbe = (_reflectedProbe * (1f - _mirrorShare));\n_reflectedTint = (_reflectedTint * (1f - _mirrorShare));","if REFLECTION_SURFACE {","let _e106 = reflectionAir();\n_param132 = _reflectedProbe;","_param133 = _reflectedTint;","_param134 = _reflectedRoughness;\n_param135 = _ormOcclusion;\n_param136 = _e106;\nreflectionSurfaceOut((&_param132), (&_param133), (&_param134), (&_param135), (&_param136));\nreturn;","_lit = (_lit + (_sunHighlight * _metal));\n_lightShade = 1f;\n_lampOpen = vec3<f32>(0f, 0f, 0f);\n_lampShadowed = vec3<f32>(0f, 0f, 0f);\n_driftShare = 0f;","if DRIFT_LIGHT {","_param137 = vWorldPos_1;\nlet _e107 = driftLightShare((&_param137));\n_driftShare = _e107;","if LAMPS {","_clusterBaseTexel = 0i;\n_clusterLights = 0i;\n_clusteredArm = false;","if CLUSTERED_LIGHTS {","if (unnamed_2.uClustered != 0i) {\nlet _e108 = vWorldPos_1;\n_clusterView = (unnamed_2.uView * vec4<f32>(_e108.x, _e108.y, _e108.z, 1f)).xyz;\n_clusterDepth = -(_clusterView[2u]);\n_clusterHalfH = (max(_clusterDepth, 0.0001f) * unnamed_2.uClusterFrustum[2u]);\n_clusterHalfW = (_clusterHalfH * unnamed_2.uClusterFrustum[3u]);\n_clusterTileX = clamp(i32(floor(((((_clusterView[0u] / _clusterHalfW) + 1f) * 0.5f) * 16f))), 0i, 15i);\n_clusterTileY = clamp(i32(floor(((((_clusterView[1u] / _clusterHalfH) + 1f) * 0.5f) * 9f))), 0i, 8i);\n_clusterSlice = 0i;\nif (_clusterDepth > unnamed_2.uClusterFrustum[0u]) {\n_clusterSlice = clamp(i32(floor(((log((_clusterDepth / unnamed_2.uClusterFrustum[0u])) / log((unnamed_2.uClusterFrustum[1u] / unnamed_2.uClusterFrustum[0u]))) * 24f))), 0i, 23i);\n}\n_clusterBaseTexel = (24576i + (((_clusterTileX + (_clusterTileY * 16i)) + ((_clusterSlice * 16i) * 9i)) * 64i));\n_param138 = _clusterBaseTexel;\nlet _e109 = clusterTexel((&_param138));\n_clusterLights = bitcast<i32>(_e109.x);","_clusteredArm = true;\n}","_fixtureSize = vec2<f32>(vec2<i32>(textureDimensions(uFixtureAtlas_t, 0i)));\n_fixtureProfiles = false;\n_fixtureShapes = false;","if LIGHT_FIXTURES {","_fixtureProfiles = (unnamed_2.uFixtureShape[0u] > 1f);\nlet _e110 = (unnamed_2.uFixtureShape[1u] > 1f);\n_phi16 = _e110;\nif !(_e110) {\n_phi16 = (unnamed_2.uFixtureShape[2u] > 0f);\n}\n_fixtureShapes = _phi16;","_packedIndices = vec4<u32>(0u, 0u, 0u, 0u);\n_lampLit = vec3<f32>(0f, 0f, 0f);\n_slot = 0i;\nloop {\nif (_slot < 504i) {\n_lightChannels = 1f;\n_lightExponent = 0f;\n_areaDoors = vec2<f32>(0f, 0f);\n_clusteredArea = false;\n_areaTwoSided = 0f;","if _clusteredArm {\nif (_slot >= _clusterLights) {\nbreak;\n}\nlet _e111 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi17 = _e111;\nif _e111 {\n_phi17 = (f32(_slot) >= unnamed_1.uCutout[2u]);\n}\nif _phi17 {\nbreak;\n}\nif ((_slot & 7i) == 0i) {\n_param139 = ((_clusterBaseTexel + 1i) + (_slot >> bitcast<u32>(3i)));\nlet _e112 = clusterTexel((&_param139));\n_packedIndices = _e112;\n}\n_component = ((_slot & 7i) >> bitcast<u32>(1i));\nif (_component == 0i) {\n_local3 = _packedIndices[0u];\n} else {\nif (_component == 1i) {\n_local4 = _packedIndices[1u];\n} else {\nif (_component == 2i) {\n_local5 = _packedIndices[2u];\n} else {\n_local5 = _packedIndices[3u];\n}\n_local4 = _local5;\n}\n_local3 = _local4;\n}\n_pair = _local3;\nif ((_slot & 1i) == 0i) {\n_local6 = (_pair & 65535u);\n} else {\n_local6 = (_pair >> bitcast<u32>(16u));\n}\n_i = bitcast<i32>(_local6);\n_record = (_i * 6i);\n_param140 = _record;\nlet _e113 = clusterTexel((&_param140));\n_rec0_ = _e113;\n_lightPos = vec3<f32>(bitcast<f32>(_rec0_[0u]), bitcast<f32>(_rec0_[1u]), bitcast<f32>(_rec0_[2u]));\n_lightRadius = bitcast<f32>(_rec0_[3u]);","if LAMP_KINDS {","_clusteredArea = (_lightRadius < 0f);","_lightRadius = abs(_lightRadius);","if (length((_lightPos - vWorldPos_1)) >= _lightRadius) {\ncontinue;\n}\n_param141 = (_record + 1i);\nlet _e114 = clusterTexel((&_param141));\n_rec1_ = _e114;\n_lightColor = vec3<f32>(bitcast<f32>(_rec1_[0u]), bitcast<f32>(_rec1_[1u]), bitcast<f32>(_rec1_[2u]));\n_sizeAndWeight = unpack2x16float(_rec1_[3u]);\n_lightSourceRadius = abs(_sizeAndWeight[0u]);\n_lightWeight = _sizeAndWeight[1u];\n_shadowSlot = -1i;\n_lightDir = vec3<f32>(0f, 0f, 0f);\n_lightCone = vec2<f32>(-1f, -2f);","_iesProfile = -1f;\n_iesAxis = vec3<f32>(0f, 0f, 0f);\n_cookie = -1f;","if (unnamed_2.uClustered == 2i) {\nif ((_rec1_[3u] & 32768u) != 0u) {\n_param142 = (_record + 2i);\nlet _e115 = clusterTexel((&_param142));\n_rec2_ = _e115;\n_param143 = (_record + 3i);\nlet _e116 = clusterTexel((&_param143));\n_rec3_ = _e116;\n_param144 = (_record + 4i);\nlet _e117 = clusterTexel((&_param144));\n_rec4_ = _e117;\n_param145 = (_record + 5i);\nlet _e118 = clusterTexel((&_param145));\n_rec5_ = _e118;\nif _clusteredArea {\n_local7 = -1i;\n} else {\n_local7 = i32(bitcast<f32>(_rec2_[0u]));\n}\n_shadowSlot = _local7;\n_areaTwoSided = bitcast<f32>(_rec2_[0u]);\n_lightDir = vec3<f32>(bitcast<f32>(_rec2_[1u]), bitcast<f32>(_rec2_[2u]), bitcast<f32>(_rec2_[3u]));\n_lightCone = vec2<f32>(bitcast<f32>(_rec3_[0u]), bitcast<f32>(_rec3_[1u]));\n_iesProfile = bitcast<f32>(_rec3_[2u]);\n_cookie = bitcast<f32>(_rec3_[3u]);\n_iesAxis = vec3<f32>(bitcast<f32>(_rec4_[0u]), bitcast<f32>(_rec4_[1u]), bitcast<f32>(_rec4_[2u]));\n_lightChannels = bitcast<f32>(_rec4_[3u]);\n_lightExponent = bitcast<f32>(_rec5_[0u]);\n_areaDoors = vec2<f32>(bitcast<f32>(_rec5_[1u]), bitcast<f32>(_rec5_[2u]));\n}\n}","} else {\n_i = _slot;\nif ((_i >= unnamed_2.uLightCount) || (_i >= 16i)) {\nbreak;\n}\nlet _e119 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi18 = _e119;\nif _e119 {\n_phi18 = (f32(_i) >= unnamed_1.uCutout[2u]);","}\nif _phi18 {\nbreak;\n}\n_lightPos = unnamed_2.uLightPos[_i];\n_lightRadius = (unnamed_2.uLightRadius[_i][0u]);","_lightColor = unnamed_2.uLightColor[_i];\n_lightSourceRadius = (unnamed_2.uLightSourceRadius[_i][0u]);\n_lightWeight = (unnamed_2.uLightWeight[_i][0u]);\n_shadowSlot = -1i;\n_lightDir = vec3<f32>(0f, 0f, 0f);\n_lightCone = vec2<f32>(-1f, -2f);","_shadowSlot = _i;\n_lightDir = unnamed_2.uLightDir[_i];\n_lightCone = unnamed_2.uLightCone[_i].xy;\n_lightExponent = (unnamed_2.uLightCone[_i][2u]);\n_iesProfile = (unnamed_2.uLightIesProfile[_i][0u]);\n_iesAxis = unnamed_2.uLightIesAxis[_i].xyz;\n_lightChannels = (unnamed_2.uLightIesAxis[_i][3u]);\n_cookie = (unnamed_2.uLightCookie[_i][0u]);","}\n_litChannels = i32(_lightChannels);\n_surfaceChannels = i32(unnamed_1.uCutout[3u]);\nif ((select(_litChannels, 1i, (_litChannels == 0i)) & select(_surfaceChannels, 1i, (_surfaceChannels == 0i))) == 0i) {\ncontinue;\n}","if _clusteredArea {\n_seenCentre = _lightPos;\n_seenHalf = _lightCone;\n_param146 = _seenCentre;\n_param147 = _lightDir;\n_param148 = _iesAxis;\n_param149 = _seenHalf;\n_param150 = _areaDoors;\nlet _e120 = areaBarnDoors((&_param146), (&_param147), (&_param148), (&_param149), (&_param150));\n_seenCentre = _param146;\n_seenHalf = _param149;\nif !(_e120) {\ncontinue;\n}\n_param151 = _n;\n_param152 = _seenCentre;\n_param153 = _lightDir;","_param154 = _iesAxis;\n_param155 = _seenHalf;\nlet _e121 = areaSignedForm((&_param151), (&_param152), (&_param153), (&_param154), (&_param155));\n_areaForm = _e121;\n_areaWindow = clamp((1f - pow((length((_lightPos - vWorldPos_1)) / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_areaForm = mix(max(0f, _areaForm), abs(_areaForm), _areaTwoSided);\nif (_areaForm > 0f) {\nlet _e122 = _lightColor;\nlet _e123 = _areaWindow;\nlet _e124 = _areaWindow;\n_param156 = _seenCentre;","_param157 = _lightDir;\n_param158 = _iesAxis;\n_param159 = _seenHalf;\n_param160 = (_e122 * (_e123 * _e124));\n_param161 = _areaForm;\n_param162 = 1f;\n_param163 = vec3<f32>(1f, 1f, 1f);\n_param164 = _n;\n_param165 = _albedo;\n_param166 = _metal;","_param167 = _specColor;\n_param168 = _surfaceRoughness;\n_param169 = _modelled;\n_param170 = _lampOpen;\n_param171 = _lampShadowed;\nareaLightAdd((&_param156), (&_param157), (&_param158), (&_param159), (&_param160), (&_param161), (&_param162), (&_param163), (&_param164), (&_param165), (&_param166), (&_param167), (&_param168), (&_param169), (&_param170), (&_param171));\n_lampOpen = _param170;\n_lampShadowed = _param171;\n}\ncontinue;\n}","if (_lightWeight < 0f) {\n_lightWeight = (-(_lightWeight) * (1f - _driftShare));\n}\n_toLight = (_lightPos - vWorldPos_1);\n_dist = length(_toLight);\n_coneFalloff = 1f;","_coneFalloff = smoothstep(_lightCone[1u], _lightCone[0u], dot((-(_toLight) / vec3(max(_dist, 0.0001f))), _lightDir));","if (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif ((unnamed_2.uLightFalloff & 1i) == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local8 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local8 = 0f;\n}\n_backNdl = _local8;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_lampsLit = (_lampsLit + 1i);\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_occl = 1f;","_lampGlass = vec3<f32>(1f, 1f, 1f);\n_shaded = mix(1f, _occl, _shadowWeight);","_param172 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e125 = reliefLampShade((&_param172));\n_shaded = (_shaded * _e125);","_iesRow = max(_iesProfile, 0f);\n_iesRay = (-(_toLight) / vec3(max(_dist, 0.0001f)));\n_iesU = 0f;","if _fixtureProfiles {\n_iesAngle = acos(clamp(dot(_iesRay, _lightDir), -1f, 1f));","_iesU = (clamp(((_iesAngle / 3.1415927f) * 128f), 0.5f, 127.5f) / _fixtureSize[0u]);\n}\n_iesTurns = 0f;\n_cookieTint = vec3<f32>(1f, 1f, 1f);\nif _fixtureShapes {\n_iesRef = (_iesAxis - (_lightDir * dot(_iesAxis, _lightDir)));\n_iesRefLen = length(_iesRef);\nif (_iesRefLen > 0.00001f) {\n_iesRef = (_iesRef / vec3(_iesRefLen));\n_iesBinormal = cross(_lightDir, _iesRef);\nif (unnamed_2.uFixtureShape[1u] > 1f) {\n_iesTurns = fract((atan2(dot(_iesRay, _iesBinormal), dot(_iesRay, _iesRef)) / 6.2831855f));\n}\nif (unnamed_2.uFixtureShape[2u] > 0f) {\n_cookieAlong = max(dot(_iesRay, _lightDir), 0.0001f);\n_cosOuter = _lightCone[1u];\n_tanOuter = (sqrt(max((1f - (_cosOuter * _cosOuter)), 0f)) / max(_cosOuter, 0.001f));\n_fromAxis = (vec2<f32>(dot(_iesRay, _iesRef), dot(_iesRay, _iesBinormal)) / vec2(_cookieAlong));\n_cookieUv = (((_fromAxis / vec2(max(_tanOuter, 0.001f))) * 0.5f) + vec2(0.5f));\n_cookieTile = max(_cookie, 0f);\n_cookieAt = vec2<f32>((((_cookieTile + clamp(_cookieUv[0u], 0.00390625f, 0.99609375f)) * 128f) / _fixtureSize[0u]), ((clamp(_cookieUv[1u], 0.00390625f, 0.99609375f) * 128f) / _fixtureSize[1u]));\n_cookieSample = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, _cookieAt, 0f).xyz;\n_cookieTint = mix(vec3<f32>(1f, 1f, 1f), _cookieSample, vec3(step(0f, _cookie)));\n}\n}\n}\n_photometric = 1f;\nif _fixtureProfiles {\n_iesBase = (_iesRow * (unnamed_2.uFixtureShape[1u] + 1f));\n_iesTop = (_fixtureSize[1u] - unnamed_2.uFixtureShape[0u]);\n_iesV = ((((_iesTop + _iesBase) + (_iesTurns * unnamed_2.uFixtureShape[1u])) + 0.5f) / _fixtureSize[1u]);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e126 = (_lightExponent > 0f);\n_phi19 = _e126;","if !(_e126) {\n_phi19 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi19 {\n_local9 = _falloff;\n} else {\n_local9 = (_falloff * _falloff);\n}\n_shape = ((_local9 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param173 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param174 = _lightSourceRadius;\n_param175 = _dist;\nmodelLight((&_param173), (&_param174), (&_param175));","_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\ncontinue;\n}\n_lampLit = (_lampLit + (_lightColor * ((_ndl1 * _shape) * _lightWeight)));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e127 = _toEyeLamp;\nlet _e128 = _lampHalfway;\n_param176 = _specColor;\n_param177 = max(dot(_e127, _e128), 0f);\n_param178 = _metal;\nlet _e129 = highlightTint((&_param176), (&_param177), (&_param178));\n_lampSpec = _e129;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e130 = physicalSpecular();\nif _e130 {\nlet _e131 = _n;","let _e132 = _toEyeLamp;\n_param179 = _lampNdh;\n_param180 = _ndl1;\n_param181 = dot(_e131, _e132);","_param182 = _surfaceRoughness;\n_param183 = _lightSourceRadius;\n_param184 = _dist;\nlet _e133 = physicalLobe((&_param179), (&_param180), (&_param181), (&_param182), (&_param183), (&_param184));\n_local10 = _e133;\n} else {\n_param185 = _lampNdh;\n_param186 = _surfaceRoughness;\n_param187 = _lightSourceRadius;\n_param188 = _dist;\nlet _e134 = sphereLobe((&_param185), (&_param186), (&_param187), (&_param188));\n_param189 = _ndl1;\n_param190 = _surfaceRoughness;\nlet _e135 = lobeShare((&_param189), (&_param190));\n_local10 = (_e134 * _e135);\n}\n_lampLobe = _local10;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_slot = (_slot + 1i);\n}\n}\n_lampOpen = (_lampOpen + ((_lampLit * _albedo) * (1f - _metal)));\n_lampShadowed = _lampOpen;","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e136 = _a;\n_param191 = _seenCentre1;\n_param192 = _right;\n_param193 = _up;\n_param194 = _seenHalf1;\n_param195 = unnamed_2.uAreaLightSize[_e136].zw;\nlet _e137 = areaBarnDoors((&_param191), (&_param192), (&_param193), (&_param194), (&_param195));\n_seenCentre1 = _param191;\n_seenHalf1 = _param194;\nif !(_e137) {\ncontinue;\n}\n_param196 = _n;\n_param197 = _seenCentre1;\n_param198 = _right;\n_param199 = _up;\n_param200 = _seenHalf1;\nlet _e138 = areaSignedForm((&_param196), (&_param197), (&_param198), (&_param199), (&_param200));\n_signedForm = _e138;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local11 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local11 = 0f;\n}\n_backForm = _local11;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e139 = _a;\n_param201 = _seenCentre1;\n_param202 = _right;\n_param203 = _up;\n_param204 = _seenHalf1;\n_param205 = unnamed_2.uAreaLightColor[_e139];\n_param206 = _form;\n_param207 = _areaOccl;\n_param208 = _areaGlass;\n_param209 = _n;\n_param210 = _albedo;\n_param211 = _metal;\n_param212 = _specColor;\n_param213 = _surfaceRoughness;\n_param214 = _modelled;\n_param215 = _lampOpen;\n_param216 = _lampShadowed;\nareaLightAdd((&_param201), (&_param202), (&_param203), (&_param204), (&_param205), (&_param206), (&_param207), (&_param208), (&_param209), (&_param210), (&_param211), (&_param212), (&_param213), (&_param214), (&_param215), (&_param216));","_lampOpen = _param215;\n_lampShadowed = _param216;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","_lampOpenFloor = max(_lampOpen, vec3<f32>(0.000001f, 0.000001f, 0.000001f));\n_lampShade = (_lampShadowed / _lampOpenFloor);","_lit = (_lit + (_lampOpenFloor * _lampShade));","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e140 = _n;","_param217 = vWorldPos_1;\n_param218 = -(_e140);\nlet _e141 = driftLightIrradiance((&_param217), (&_param218));\n_glassGlow = (_glassGlow + (_e141 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param219 = vWorldPos_1;\n_param220 = _n;\nlet _e142 = driftLightIrradiance((&_param219), (&_param220));\n_driftField = _e142;\nif _modelled {\n_param221 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e143 = modelIrradiance((&_param221));\n_local12 = _e143;\n} else {\n_local12 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local12);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local13 = _albedo;\n} else {\n_local13 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local13;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param222 = _surfaceAt;\nlet _e144 = emissiveTexel((&_param222));\n_emissiveMapped = (_e144 * unnamed_1.uEmissiveScale);","let _e145 = emissiveMask();","_emissiveMapped = (_emissiveMapped * _e145);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param223 = _surfaceAt[2u];\nlet _e146 = fxEmission((&_param223));\n_local14 = _e146;\n} else {\n_local14 = 1f;\n}\n_fxGlow = _local14;","_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param224 = _surfaceAt.xy;\n_param225 = _n;\nlet _e147 = overlayGlow((&_param224), (&_param225));\n_lit = (_lit + _e147);","_lit = (_lit + _customGlow);","if (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_away = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param226 = _away;\n_param227 = vWorldPos_1[1u];\nlet _e148 = waterTint((&_param226), (&_param227));\n_taken = _e148;\n_lit = (_lit * _taken);\n_diffuseAlone = (_diffuseAlone * _taken);\n_param228 = _away;\n_param229 = vWorldPos_1[1u];\nlet _e149 = mediumFog((&_param228), (&_param229));\n_fog = _e149;\n}\nlet _e150 = modelDiffuseAlone();\nif _e150 {\n_param230 = (_diffuseAlone * _ormOcclusion);\n_param231 = _fog;\nlet _e151 = modelDiffuseOut((&_param230), (&_param231));\n_param232 = _e151;\n_param233 = 65504f;\nlet _e152 = heldLight((&_param232), (&_param233));\nlet _e153 = skinProfileCode();\noutColor = vec4<f32>(_e152.x, _e152.y, _e152.z, _e153);","return;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e154 = vWorldPos_1;\nlet _e155 = unnamed_2.uCameraPos;\n_param234 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param235 = vWorldPos_1[1u];\n_param236 = normalize((_e154 - _e155));\nlet _e156 = mediumGlow((&_param234), (&_param235), (&_param236));\n_glow = _e156;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local15 = (_lit * (1f - _fog));\n} else {\nlet _e157 = _lit;\n_param237 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param238 = vWorldPos_1[1u];\nlet _e158 = upTo((&_param237), (&_param238));","_param239 = _e158;\nlet _e159 = mediumColorAt((&_param239));\n_local15 = (mix(_e157, _e159, vec3(_fog)) + _glow);\n}\n_param240 = _local15;\nlet _e160 = applyOutputTransform((&_param240));\n_shaded1 = _e160;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e161 = (unnamed_1.uLightingEnabled == 0i);\n_phi20 = _e161;\nif _e161 {\n_phi20 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi20 {\n_param241 = _refractN;\n_param242 = _surfaceAt;","_param243 = _frameAt;\n_param244 = _frameTangents;\nlet _e162 = normalMapped((&_param241), (&_param242), (&_param243), (&_param244));\n_refractN = _e162;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e163 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e163[0].xyz, _e163[1].xyz, _e163[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param245 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param246 = 65504f;\nlet _e164 = heldLight((&_param245), (&_param246));\n_behind = _e164;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e165 = _shaded1;\nlet _e166 = _seen;\nlet _e167 = unnamed_1.uGlassTint;\nlet _e168 = _glassTransmission;\nlet _e169 = _fresnel1;\n_param247 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e170 = applyOutputTransform((&_param247));\n_shaded1 = (mix(_e165, (_e166 * _e167.xyz), vec3((_e168 * (1f - _e169)))) + _e170);\n} else {\n_shaded1 = _seen;\n}\n}","_alpha = ((unnamed_1.uOpacity * _coverage) * select(vAlpha_1, 1f, (unnamed_1.uWriteMode[2u] != 0f)));","if (unnamed_1.uWriteMode[0u] != 0f) {\n_z = (distance(vWorldPos_1, unnamed_2.uCameraPos) / 200f);\n_falloff1 = (0.03f / (0.00001f + (((_z * _z) * _z) * _z)));","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e171 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e171.x, _e171.y, _e171.z, (_alpha * _w));\nreturn;\n}","if REFLECTION_MAPS {","_param248 = _reflectedProbe;","_param249 = _reflectedTint;\n_param250 = _reflectedRoughness;\n_param251 = _ormOcclusion;\n_param252 = _fog;\nreflectionSurfaceOut((&_param248), (&_param249), (&_param250), (&_param251), (&_param252));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e172 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e172.x, _e172.y, _e172.z, 1f);","return;\n}\nlet _e173 = _shaded1;\noutColor = vec4<f32>(_e173.x, _e173.y, _e173.z, _alpha);\nreturn;\n}","@fragment \nfn main(@builtin(position) gl_FragCoord: vec4<f32>, @location(2) vWorldPos: vec3<f32>, @location(0) vNormal: vec3<f32>, @location(7) @interpolate(perspective, centroid) vEmissiveColor: vec3<f32>, @location(11) vTangent: vec4<f32>, @location(12) @interpolate(perspective, centroid) vSkyDirect: f32, @location(14) @interpolate(perspective, centroid) vThickness: f32, @location(6) vUv: vec3<f32>, @location(15) @interpolate(flat) vHasTangents: i32, @location(9) vGrain: f32, @location(10) vRelief: f32, @location(1) @interpolate(perspective, centroid) vColor: vec3<f32>, @location(5) vLightPos: vec4<f32>, @location(4) @interpolate(perspective, centroid) vSpecular: f32, @location(13) @interpolate(perspective, centroid) vAlpha: f32, @location(8) @interpolate(perspective, centroid) vRoughness: f32, @location(3) @interpolate(perspective, centroid) vEmissive: f32) -> FragmentOutput {\ngl_FragCoord_1 = gl_FragCoord;\nvWorldPos_1 = vWorldPos;\nvNormal_1 = vNormal;\nvEmissiveColor_1 = vEmissiveColor;\nvTangent_1 = vTangent;\nvSkyDirect_1 = vSkyDirect;\nvThickness_1 = vThickness;\nvUv_1 = vUv;\nvHasTangents_1 = vHasTangents;\nvGrain_1 = vGrain;\nvRelief_1 = vRelief;\nvColor_1 = vColor;\nvLightPos_1 = vLightPos;\nvSpecular_1 = vSpecular;\nvAlpha_1 = vAlpha;\nvRoughness_1 = vRoughness;\nvEmissive_1 = vEmissive;\nmain_1();\nreturn FragmentOutput(outReflectedProbe, outReflectedTint, outColor);\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","@id(0) override GLASS_SHADOWS: bool = true;\n@id(6) override MODEL_ANISOTROPIC: bool = false;\n@id(7) override MODEL_HAIR: bool = false;\n@id(8) override MODEL_SKIN: bool = false;\n@id(9) override MODEL_EYE: bool = false;\n@id(15) override MODEL_FINISH: bool = false;\n@id(11) override SKIN_DIFFUSE: bool = false;\n@id(12) override SKIN_ALBEDO: bool = false;\n@id(14) override PHYSICAL_SPECULAR: bool = true;\n@id(10) override SKIN_SCREEN: bool = false;\n@id(13) override MODEL_LIGHTMAP: bool = false;\n@id(22) override LAYER_LOOKS: bool = true;\n@id(20) override WORLD_UVS: bool = true;\n@id(32) override SURFACE_RELIEF: bool = true;\n@id(33) override SURFACE_MIRROR: bool = true;\n@id(34) override WEATHER: bool = true;\n@id(21) override LAYERED: bool = true;\n@id(16) override MODEL_CUSTOM: bool = false;\n@id(24) override EMISSIVE_FLOW: bool = true;\n@id(27) override SURFACE_CUTS: bool = true;\n@id(3) override SURFACE_EFFECTS: bool = true;\n@id(17) override SURFACE_OVERLAY: bool = true;\n@id(28) override SURFACE_GLASS: bool = true;\n@id(23) override SURFACE_DETAIL: bool = true;\n@id(29) override SURFACE_EXTRAS: bool = true;\n@id(25) override IRIDESCENT_OVERLAY: bool = true;\n@id(26) override BASE_DECALS: bool = true;\n@id(18) override REFLECTION_SURFACE: bool = false;\n@id(4) override DRIFT_LIGHT: bool = true;\n@id(30) override LAMPS: bool = true;\n@id(1) override CLUSTERED_LIGHTS: bool = true;\n@id(2) override LIGHT_FIXTURES: bool = true;\n@id(31) override LAMP_KINDS: bool = true;\n@id(19) override REFLECTION_MAPS: bool = true;\n@id(5) override MOVING_SUN: bool = true;","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(44) \nvar uClusterTable_t: texture_2d<u32>;\n@group(0) @binding(49) \nvar uPointGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(50) \nvar uShared_tint_s: sampler;\n@group(0) @binding(48) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\n@group(0) @binding(52) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(53) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(51) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxOpen: f32;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(54) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(55) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(47) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> wxSnow: f32;\nvar<private> wxLevel: f32;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","fn glassUnmix(_mip: ptr<function, vec4<f32>>, _centreClarity: ptr<function, f32>) -> vec4<f32> {\nvar _share: f32;\nif ((*_centreClarity) >= 1f) {\nlet _e = (*_mip).xyz;\nreturn vec4<f32>(_e.x, _e.y, _e.z, 1f);\n}\n_share = clamp(((1f - (*_mip)[3u]) / (1f - (*_centreClarity))), 0f, 1f);\nif (_share <= 0f) {\nreturn vec4<f32>(1f, 1f, 1f, 0f);\n}\nlet _e1 = clamp((((*_mip).xyz - vec3((1f - _share))) / vec3(_share)), vec3(0f), vec3(1f));","return vec4<f32>(_e1.x, _e1.y, _e1.z, _share);\n}","fn octEncode(_d: ptr<function, vec3<f32>>) -> vec2<f32> {","var _n: vec3<f32>;\nvar _p: vec2<f32>;\nvar _local: vec2<f32>;","_n = ((*_d) / vec3(((abs((*_d)[0u]) + abs((*_d)[1u])) + abs((*_d)[2u]))));\nif (_n[2u] >= 0f) {\n_local = _n.xy;\n} else {\n_local = ((vec2(1f) - abs(vec2<f32>(_n[1u], _n[0u]))) * vec2<f32>(select(-1f, 1f, (_n[0u] >= 0f)), select(-1f, 1f, (_n[1u] >= 0f))));\n}\n_p = _local;\nreturn ((_p * 0.5f) + vec2(0.5f));\n}","fn lampGlassColour(_tintLayer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _tu: ptr<function, vec3<f32>>, _tv: ptr<function, vec3<f32>>, _offset: ptr<function, f32>, _lod: ptr<function, f32>, _clarity: ptr<function, f32>, _ca: ptr<function, f32>, _sa: ptr<function, f32>) -> vec3<f32> {\nvar _colour: vec3<f32>;\nvar _found: f32;\nvar _i: i32;\nvar _disk: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _turned: vec2<f32>;\nvar _spreadDir: vec3<f32>;\nvar _pane: vec4<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec4<f32>;\nvar _param2: f32;","var _local: vec3<f32>;\n_colour = vec3<f32>(0f, 0f, 0f);\n_found = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(0.943f, -0.6f), vec2<f32>(-0.61f, -1.174f), vec2<f32>(-1.1f, 0.454f), vec2<f32>(0.414f, 1.321f), vec2<f32>(0.289f, 0f), vec2<f32>(-0.767f, 0.703f), vec2<f32>(0.766f, 0.999f), vec2<f32>(0.406f, -0.867f), vec2<f32>(0.067f, -0.761f), vec2<f32>(-0.492f, -0.087f), vec2<f32>(-0.225f, 0.836f), vec2<f32>(0.606f, 0.221f));\n_disk = _indexable[_e];\n_turned = vec2<f32>(((_disk[0u] * (*_ca)) - (_disk[1u] * (*_sa))), ((_disk[0u] * (*_sa)) + (_disk[1u] * (*_ca))));","_spreadDir = ((*_toFrag) + ((((*_tu) * _turned[0u]) + ((*_tv) * _turned[1u])) * (*_offset)));\n_param = _spreadDir;\nlet _e1 = octEncode((&_param));\nlet _e2 = vec3<f32>(_e1.x, _e1.y, (*_tintLayer));\n_param1 = textureSampleLevel(uPointGlassTints_t, uShared_tint_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z), (*_lod));\n_param2 = (*_clarity);\nlet _e3 = glassUnmix((&_param1), (&_param2));\n_pane = _e3;\n_colour = (_colour + (_pane.xyz * _pane[3u]));\n_found = (_found + _pane[3u]);","continue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nif (_found > 0f) {\n_local = (_colour / vec3(_found));\n} else {\n_local = vec3<f32>(1f, 1f, 1f);\n}\nreturn _local;\n}","fn lampGlassFrost(_tintLayer: ptr<function, f32>, _centreUv: ptr<function, vec2<f32>>, _dist: ptr<function, f32>, _paneDistance: ptr<function, f32>, _base: ptr<function, f32>) -> vec3<f32> {","var _clarity: f32;\nvar _behind: f32;\nvar _frost: f32;\nvar _offset: f32;\nvar _texels: f32;\nlet _e = (*_centreUv);\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_tintLayer));\n_clarity = textureSampleLevel(uPointGlassTints_t, uShared_tint_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).w;\n_behind = max(((*_dist) - (*_paneDistance)), 0f);","_frost = (((((1f - _clarity) * 0.57735f) * _behind) * (*_dist)) / max((*_paneDistance), 0.05f));\n_offset = clamp(_frost, (*_base), ((*_base) * 64f));\n_texels = (((_offset / (*_dist)) * f32(vec2<i32>(textureDimensions(uPointGlassTints_t, 0i)).x)) * 0.282095f);\nreturn vec3<f32>(_offset, log2(max(_texels, 1f)), _clarity);\n}","fn tapStrength(_receiverDistance: ptr<function, f32>, _occluderDistance: ptr<function, f32>, _sourceRadius: ptr<function, f32>) -> f32 {\nvar _spread: f32;\nvar _penumbra: f32;\n_spread = (max(((*_receiverDistance) - (*_occluderDistance)), 0f) / max((*_occluderDistance), 0.05f));\n_penumbra = clamp((((*_sourceRadius) * _spread) * 1.6f), 0f, 1f);\nreturn (1f - (_penumbra * _penumbra));\n}","fn shadowReach(_distance_: ptr<function, f32>, _maxDistance: ptr<function, f32>) -> f32 {\nreturn (1f - smoothstep(((*_maxDistance) * 0.35f), (*_maxDistance), (*_distance_)));\n}","fn lampGlassTap(_sampleDir: ptr<function, vec3<f32>>, _glassLayer: ptr<function, f32>, _dist: ptr<function, f32>, _bias: ptr<function, f32>, _far: ptr<function, f32>, _size: ptr<function, f32>) -> f32 {","var _stored: f32;\nvar _param: vec3<f32>;\nvar _storedDistance: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\n_param = (*_sampleDir);\nlet _e = octEncode((&_param));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_glassLayer));\n_stored = textureSampleLevel(uPointShadows_t, uShared_shadow_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;","if (_stored >= 0.9999f) {\nreturn 0f;","}\n_storedDistance = (_stored * (*_far));\nif (((*_dist) - (*_bias)) <= _storedDistance) {\nreturn 0f;","}\n_param1 = max(((*_dist) - _storedDistance), 0f);","_param2 = (*_far);\nlet _e2 = shadowReach((&_param1), (&_param2));\n_param3 = (*_dist);\n_param4 = _storedDistance;\n_param5 = (*_size);\nlet _e3 = tapStrength((&_param3), (&_param4), (&_param5));\nreturn (_e2 * _e3);\n}","fn lampGlassNear(_tintLayer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _dist: ptr<function, f32>, _radius: ptr<function, f32>) -> bool {\nvar _texels: f32;\nvar _around: vec4<f32>;\nvar _param: vec3<f32>;\n_texels = ((((*_radius) / (*_dist)) * f32(vec2<i32>(textureDimensions(uPointGlassTints_t, 0i)).x)) * 0.282095f);\n_param = (*_toFrag);\nlet _e = octEncode((&_param));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_tintLayer));\n_around = textureSampleLevel(uPointGlassTints_t, uShared_tint_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (log2(max(_texels, 1f)) + 1f));\nreturn (min(min(_around[0u], _around[1u]), min(_around[2u], _around[3u])) < 0.998f);\n}","fn lampGlassTint(_layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _sourceRadius: ptr<function, f32>) -> vec3<f32> {\nvar _dist: f32;\nvar _glassLayer: f32;\nvar _tintLayer: f32;\nvar _param: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;","var _param3: f32;\nvar _bias: f32;\nvar _centreUv: vec2<f32>;\nvar _param4: vec3<f32>;\nvar _paneStored: f32;\nvar _paneDistance: f32;","var _local: f32;\nvar _spread: f32;\nvar _fwd: vec3<f32>;\nvar _lift: vec3<f32>;\nvar _tu: vec3<f32>;\nvar _tv: vec3<f32>;\nvar _alongX: vec3<f32>;\nvar _alongY: vec3<f32>;\nvar _radius: f32;\nvar _widthX: f32;\nvar _widthY: f32;\nvar _penumbra: f32;\nvar _acrossX: vec3<f32>;\nvar _acrossY: vec3<f32>;","var _seenX: f32;\nvar _seenY: f32;\nvar _local1: vec3<f32>;\nvar _local2: vec3<f32>;\nvar _halfX: f32;","var _halfY: f32;\nvar _angle: f32;\nvar _ca: f32;\nvar _sa: f32;\nvar _cover: f32;\nvar _i: i32;\nvar _disk: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _turned: vec2<f32>;\nvar _sampleDir: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _frost: vec3<f32>;\nvar _param11: f32;","var _param12: vec2<f32>;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\nvar _colour: vec3<f32>;\nvar _param16: f32;\nvar _param17: vec3<f32>;\nvar _param18: vec3<f32>;","var _param19: vec3<f32>;\nvar _param20: f32;","var _param21: f32;\nvar _param22: f32;\nvar _param23: f32;\nvar _param24: f32;\nif (vec2<i32>(textureDimensions(uPointGlassTints_t, 0i)).x <= 1i) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_dist = length((*_toFrag));\nif (_dist <= (*_near)) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_glassLayer = ((*_layer) + 1f);\n_tintLayer = ((*_layer) * 0.5f);\n_param = _tintLayer;\n_param1 = (*_toFrag);\n_param2 = _dist;\n_param3 = 0.262f;","let _e = lampGlassNear((&_param), (&_param1), (&_param2), (&_param3));\nif !(_e) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_bias = (0.04f + (_dist * 0.015f));\n_param4 = (*_toFrag);\nlet _e1 = octEncode((&_param4));\n_centreUv = _e1;\nlet _e2 = _centreUv;\nlet _e3 = vec3<f32>(_e2.x, _e2.y, _glassLayer);\n_paneStored = textureSampleLevel(uPointShadows_t, uShared_shadow_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), 0f).x;","if (_paneStored >= 0.9999f) {\n_local = _dist;\n} else {\n_local = (_paneStored * (*_far));\n}\n_paneDistance = _local;\n_spread = (max((_dist - _paneDistance), 0f) / max(_paneDistance, 0.05f));\n_fwd = ((*_toFrag) / vec3(_dist));\n_lift = select(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3((abs(_fwd[1u]) < 0.9f)));\n_tu = normalize(cross(_lift, _fwd));\n_tv = cross(_fwd, _tu);\n_alongX = _tu;\n_alongY = _tv;\n_radius = (clamp(((*_sourceRadius) * _spread), 0.01f, 0.25f) + 0.012f);\n_widthX = _radius;\n_widthY = _radius;\n_penumbra = (*_sourceRadius);\nif ((*_halfSize)[0u] > 0f) {\n_acrossX = ((*_right) - (_fwd * dot((*_right), _fwd)));\n_acrossY = ((*_up) - (_fwd * dot((*_up), _fwd)));\n_seenX = length(_acrossX);\n_seenY = length(_acrossY);\nif (_seenX > 0.00001f) {\n_local1 = (_acrossX / vec3(_seenX));","} else {\n_local1 = vec3<f32>(0f, 0f, 0f);\n}\n_alongX = _local1;\nif (_seenY > 0.00001f) {\n_local2 = (_acrossY / vec3(_seenY));\n} else {\n_local2 = vec3<f32>(0f, 0f, 0f);\n}\n_alongY = _local2;\n_halfX = ((*_halfSize)[0u] * _seenX);\n_halfY = ((*_halfSize)[1u] * _seenY);","_widthX = (min((_halfX * _spread), 0.25f) + 0.012f);\n_widthY = (min((_halfY * _spread), 0.25f) + 0.012f);","_penumbra = min(_halfX, _halfY);","}\n_angle = (f32((i32(gl_FragCoord_1[0u]) & 1i)) * 1.1999816f);\n_ca = cos(_angle);\n_sa = sin(_angle);\n_cover = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e4 = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(0.943f, -0.6f), vec2<f32>(-0.61f, -1.174f), vec2<f32>(-1.1f, 0.454f), vec2<f32>(0.414f, 1.321f), vec2<f32>(0.289f, 0f), vec2<f32>(-0.767f, 0.703f), vec2<f32>(0.766f, 0.999f), vec2<f32>(0.406f, -0.867f), vec2<f32>(0.067f, -0.761f), vec2<f32>(-0.492f, -0.087f), vec2<f32>(-0.225f, 0.836f), vec2<f32>(0.606f, 0.221f));\n_disk = _indexable[_e4];\n_turned = vec2<f32>(((_disk[0u] * _ca) - (_disk[1u] * _sa)), ((_disk[0u] * _sa) + (_disk[1u] * _ca)));\n_sampleDir = (((*_toFrag) + (_alongX * (_turned[0u] * _widthX))) + (_alongY * (_turned[1u] * _widthY)));\n_param5 = _sampleDir;\n_param6 = _glassLayer;\n_param7 = _dist;\n_param8 = _bias;\n_param9 = (*_far);\n_param10 = _penumbra;\nlet _e5 = lampGlassTap((&_param5), (&_param6), (&_param7), (&_param8), (&_param9), (&_param10));\n_cover = (_cover + _e5);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nif (_cover <= 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e6 = _widthX;\nlet _e7 = _widthY;\n_param11 = _tintLayer;\n_param12 = _centreUv;\n_param13 = _dist;\n_param14 = _paneDistance;\n_param15 = max(_e6, _e7);\nlet _e8 = lampGlassFrost((&_param11), (&_param12), (&_param13), (&_param14), (&_param15));\n_frost = _e8;\n_param16 = _tintLayer;\n_param17 = (*_toFrag);\n_param18 = _tu;","_param19 = _tv;\n_param20 = _frost[0u];\n_param21 = _frost[1u];\n_param22 = _frost[2u];\n_param23 = _ca;\n_param24 = _sa;","let _e9 = lampGlassColour((&_param16), (&_param17), (&_param18), (&_param19), (&_param20), (&_param21), (&_param22), (&_param23), (&_param24));\n_colour = _e9;\nreturn mix(vec3<f32>(1f, 1f, 1f), _colour, vec3((_cover / f32(clamp(unnamed_2.uShadowFilterTaps, 1i, 12i)))));","fn areaGlassTint(_layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>) -> vec3<f32> {","var _param: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;","var _param3: f32;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec2<f32>;\nvar _param7: f32;","if GLASS_SHADOWS {","_param = (*_layer);\n_param1 = (*_toFrag);\n_param2 = (*_far);\n_param3 = (*_near);\n_param4 = (*_right);\n_param5 = (*_up);\n_param6 = (*_halfSize);\n_param7 = 0f;\nlet _e = lampGlassTint((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\nreturn _e;","fn areaShadow(_maps_t: texture_2d_array<f32>, _maps_s: sampler, _layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>) -> f32 {\nvar _dist: f32;\nvar _bias: f32;\nvar _centreStored: f32;\nvar _param: vec3<f32>;\nvar _occluderDistance: f32;\nvar _local: f32;\nvar _spread: f32;\nvar _fwd: vec3<f32>;\nvar _acrossX: vec3<f32>;\nvar _acrossY: vec3<f32>;","var _seenX: f32;\nvar _seenY: f32;\nvar _alongX: vec3<f32>;\nvar _local1: vec3<f32>;\nvar _alongY: vec3<f32>;\nvar _local2: vec3<f32>;\nvar _halfX: f32;","var _halfY: f32;\nvar _widthX: f32;\nvar _widthY: f32;\nvar _angle: f32;\nvar _ca: f32;\nvar _sa: f32;\nvar _lit: f32;\nvar _taken: f32;","var _lowest: f32;\nvar _highest: f32;\nvar _i: i32;\nvar _disk: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _turned: vec2<f32>;\nvar _sampleDir: vec3<f32>;\nvar _stored: f32;\nvar _param1: vec3<f32>;\nvar _tap: f32;\nvar _storedDistance: f32;\nvar _reach: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _phi: bool;\nvar _phi1: bool;\n_dist = length((*_toFrag));\nif (_dist <= (*_near)) {\nreturn 1f;\n}\n_bias = (0.04f + (_dist * 0.015f));\n_param = (*_toFrag);\nlet _e = octEncode((&_param));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_centreStored = textureSampleLevel(_maps_t, _maps_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\nif (_centreStored >= 0.9999f) {\n_local = _dist;\n} else {\n_local = (_centreStored * (*_far));\n}\n_occluderDistance = _local;\n_spread = (max((_dist - _occluderDistance), 0f) / max(_occluderDistance, 0.05f));\n_fwd = ((*_toFrag) / vec3(_dist));\n_acrossX = ((*_right) - (_fwd * dot((*_right), _fwd)));\n_acrossY = ((*_up) - (_fwd * dot((*_up), _fwd)));\n_seenX = length(_acrossX);\n_seenY = length(_acrossY);\nif (_seenX > 0.00001f) {\n_local1 = (_acrossX / vec3(_seenX));","_angle = (f32((i32(gl_FragCoord_1[0u]) & 1i)) * 1.1999816f);\n_ca = cos(_angle);\n_sa = sin(_angle);\n_lit = 0f;\n_taken = 0f;\n_lowest = 1f;\n_highest = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e2 = (_i == 4i);\n_phi = _e2;\nif _e2 {\n_phi = ((_highest - _lowest) < 0.0039f);\n}\nif _phi {\nbreak;\n}\nlet _e3 = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(0.943f, -0.6f), vec2<f32>(-0.61f, -1.174f), vec2<f32>(-1.1f, 0.454f), vec2<f32>(0.414f, 1.321f), vec2<f32>(0.289f, 0f), vec2<f32>(-0.767f, 0.703f), vec2<f32>(0.766f, 0.999f), vec2<f32>(0.406f, -0.867f), vec2<f32>(0.067f, -0.761f), vec2<f32>(-0.492f, -0.087f), vec2<f32>(-0.225f, 0.836f), vec2<f32>(0.606f, 0.221f));\n_disk = _indexable[_e3];\n_turned = vec2<f32>(((_disk[0u] * _ca) - (_disk[1u] * _sa)), ((_disk[0u] * _sa) + (_disk[1u] * _ca)));\n_sampleDir = (((*_toFrag) + (_alongX * (_turned[0u] * _widthX))) + (_alongY * (_turned[1u] * _widthY)));\n_param1 = _sampleDir;\nlet _e4 = octEncode((&_param1));\nlet _e5 = vec3<f32>(_e4.x, _e4.y, (*_layer));\n_stored = textureSampleLevel(_maps_t, _maps_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z), 0f).x;\n_tap = 1f;","_storedDistance = (_stored * (*_far));\nlet _e6 = (_stored < 0.9999f);\n_phi1 = _e6;\nif _e6 {\n_phi1 = ((_dist - _bias) > _storedDistance);\n}\nif _phi1 {\n_param2 = max((_dist - _storedDistance), 0f);\n_param3 = (*_far);\nlet _e7 = shadowReach((&_param2), (&_param3));\n_reach = _e7;","let _e8 = _reach;\nlet _e9 = _halfX;\nlet _e10 = _halfY;","_param4 = _dist;","_param5 = _storedDistance;\n_param6 = min(_e9, _e10);\nlet _e11 = tapStrength((&_param4), (&_param5), (&_param6));\n_tap = (1f - (_e8 * _e11));\n}\n_lit = (_lit + _tap);\n_taken = (_taken + 1f);\n_lowest = min(_lowest, _tap);\n_highest = max(_highest, _tap);","continue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (_lit / max(_taken, 1f));","fn pointShadow(_maps_t: texture_2d_array<f32>, _maps_s: sampler, _layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _sourceRadius: ptr<function, f32>) -> f32 {\nvar _dist: f32;\nvar _bias: f32;\nvar _centreStored: f32;\nvar _param: vec3<f32>;\nvar _occluderDistance: f32;\nvar _local: f32;\nvar _spread: f32;\nvar _radius: f32;\nvar _fwd: vec3<f32>;\nvar _up: vec3<f32>;\nvar _tu: vec3<f32>;\nvar _tv: vec3<f32>;\nvar _angle: f32;\nvar _ca: f32;\nvar _sa: f32;\nvar _lit: f32;\nvar _taken: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _phi: bool;\nvar _phi1: bool;\n_dist = length((*_toFrag));\nif (_dist <= (*_near)) {\nreturn 1f;\n}\n_bias = (0.04f + (_dist * 0.015f));\n_param = (*_toFrag);\nlet _e = octEncode((&_param));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_centreStored = textureSampleLevel(_maps_t, _maps_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\nif (_centreStored >= 0.9999f) {\n_local = _dist;\n} else {\n_local = (_centreStored * (*_far));\n}\n_occluderDistance = _local;\n_spread = (max((_dist - _occluderDistance), 0f) / max(_occluderDistance, 0.05f));\n_radius = (clamp(((*_sourceRadius) * _spread), 0.01f, 0.25f) + 0.012f);\n_fwd = normalize((*_toFrag));\n_up = select(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3((abs(_fwd[1u]) < 0.9f)));\n_tu = normalize(cross(_up, _fwd));\n_tv = cross(_fwd, _tu);\n_angle = (f32((i32(gl_FragCoord_1[0u]) & 1i)) * 1.1999816f);\n_ca = cos(_angle);\n_sa = sin(_angle);\n_lit = 0f;\n_taken = 0f;\n_lowest = 1f;\n_highest = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e2 = (_i == 4i);\n_phi = _e2;\nif _e2 {\n_phi = ((_highest - _lowest) < 0.0039f);\n}\nif _phi {\nbreak;\n}\nlet _e3 = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(0.943f, -0.6f), vec2<f32>(-0.61f, -1.174f), vec2<f32>(-1.1f, 0.454f), vec2<f32>(0.414f, 1.321f), vec2<f32>(0.289f, 0f), vec2<f32>(-0.767f, 0.703f), vec2<f32>(0.766f, 0.999f), vec2<f32>(0.406f, -0.867f), vec2<f32>(0.067f, -0.761f), vec2<f32>(-0.492f, -0.087f), vec2<f32>(-0.225f, 0.836f), vec2<f32>(0.606f, 0.221f));\n_disk = _indexable[_e3];\n_turned = vec2<f32>(((_disk[0u] * _ca) - (_disk[1u] * _sa)), ((_disk[0u] * _sa) + (_disk[1u] * _ca)));\n_sampleDir = ((*_toFrag) + (((_tu * _turned[0u]) + (_tv * _turned[1u])) * _radius));\n_param1 = _sampleDir;\nlet _e4 = octEncode((&_param1));\nlet _e5 = vec3<f32>(_e4.x, _e4.y, (*_layer));\n_stored = textureSampleLevel(_maps_t, _maps_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z), 0f).x;\n_tap = 1f;","let _e8 = _reach;\n_param4 = _dist;","_param5 = _storedDistance;\n_param6 = (*_sourceRadius);\nlet _e9 = tapStrength((&_param4), (&_param5), (&_param6));\n_tap = (1f - (_e8 * _e9));\n}\n_lit = (_lit + _tap);\n_taken = (_taken + 1f);\n_lowest = min(_lowest, _tap);\n_highest = max(_highest, _tap);","fn pointGlassTint(_layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _sourceRadius: ptr<function, f32>) -> vec3<f32> {","_param = (*_layer);\n_param1 = (*_toFrag);\n_param2 = (*_far);\n_param3 = (*_near);\n_param4 = vec3<f32>(0f, 0f, 0f);\n_param5 = vec3<f32>(0f, 0f, 0f);\n_param6 = vec2<f32>(0f, 0f);\n_param7 = (*_sourceRadius);\nlet _e = lampGlassTint((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\nreturn _e;","var _fixtureSize: vec2<f32>;\nvar _fixtureProfiles: bool;\nvar _fixtureShapes: bool;\nvar _packedIndices: vec4<u32>;\nvar _slot: i32;\nvar _lightChannels: f32;\nvar _lightExponent: f32;","var _toLight: vec3<f32>;\nvar _dist: f32;\nvar _coneFalloff: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window1: f32;\nvar _ndl1: f32;\nvar _backNdl: f32;\nvar _local8: f32;\nvar _shadowWeight: f32;\nvar _grazing: f32;\nvar _normalOffset: f32;\nvar _receiverPoint: vec3<f32>;\nvar _local9: vec3<f32>;","var _occl: f32;","var _shadowRead: i32;\nvar _layer: i32;\nvar _local10: i32;\nvar _staticGlass: vec3<f32>;\nvar _liveGlass: vec3<f32>;\nvar _param172: f32;\nvar _param173: vec3<f32>;","var _param174: f32;\nvar _param175: f32;\nvar _param176: f32;\nvar _param177: f32;\nvar _param178: vec3<f32>;\nvar _param179: f32;\nvar _param180: f32;\nvar _param181: f32;\nvar _liveOccl: f32;\nvar _liveWeight: f32;\nvar _liveLayer: i32;\nvar _local11: i32;\nvar _param182: f32;\nvar _param183: vec3<f32>;\nvar _param184: f32;\nvar _param185: f32;\nvar _param186: f32;\nvar _param187: f32;\nvar _param188: vec3<f32>;\nvar _param189: f32;\nvar _param190: f32;\nvar _param191: f32;\nvar _lampGlass: vec3<f32>;\nvar _shaded: f32;","var _param192: vec3<f32>;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local12: f32;\nvar _param193: vec3<f32>;\nvar _param194: f32;","var _param195: f32;\nvar _lampModelLight: vec3<f32>;\nvar _param196: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param197: vec3<f32>;\nvar _param198: f32;\nvar _param199: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local13: f32;","var _param200: f32;\nvar _param201: f32;\nvar _param202: f32;\nvar _param203: f32;\nvar _param204: f32;\nvar _param205: f32;\nvar _param206: f32;\nvar _param207: f32;\nvar _param208: f32;\nvar _param209: f32;\nvar _param210: f32;\nvar _param211: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param212: vec3<f32>;\nvar _param213: vec3<f32>;\nvar _param214: vec3<f32>;\nvar _param215: vec2<f32>;\nvar _param216: vec2<f32>;\nvar _signedForm: f32;\nvar _param217: vec3<f32>;\nvar _param218: vec3<f32>;\nvar _param219: vec3<f32>;\nvar _param220: vec3<f32>;\nvar _param221: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local14: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _areaCentreVec: vec3<f32>;\nvar _areaCentreDist: f32;\nvar _areaCentreNdl: f32;\nvar _local15: f32;\nvar _areaGrazing: f32;\nvar _areaNormalOffset: f32;\nvar _areaShadowFrom: vec3<f32>;\nvar _areaLayer: i32;\nvar _param222: f32;\nvar _param223: vec3<f32>;\nvar _param224: f32;\nvar _param225: f32;\nvar _param226: vec3<f32>;\nvar _param227: vec3<f32>;\nvar _param228: vec2<f32>;\nvar _param229: f32;\nvar _param230: vec3<f32>;","var _param232: f32;\nvar _param233: vec3<f32>;\nvar _param234: vec3<f32>;\nvar _param235: vec2<f32>;","var _areaLiveLayer: i32;\nvar _param236: f32;\nvar _param237: vec3<f32>;\nvar _param238: f32;\nvar _param239: f32;\nvar _param240: vec3<f32>;\nvar _param241: vec3<f32>;\nvar _param242: vec2<f32>;\nvar _param243: f32;\nvar _param244: vec3<f32>;\nvar _param245: f32;\nvar _param246: f32;\nvar _param247: vec3<f32>;\nvar _param248: vec3<f32>;\nvar _param249: vec2<f32>;\nvar _param250: vec3<f32>;\nvar _param251: vec3<f32>;\nvar _param252: vec3<f32>;","var _param253: vec2<f32>;\nvar _param254: vec3<f32>;\nvar _param255: f32;\nvar _param256: f32;\nvar _param257: vec3<f32>;\nvar _param258: vec3<f32>;\nvar _param259: vec3<f32>;\nvar _param260: f32;\nvar _param261: vec3<f32>;\nvar _param262: f32;","var _param263: bool;\nvar _param264: vec3<f32>;\nvar _param265: vec3<f32>;","var _param266: vec3<f32>;\nvar _param267: vec3<f32>;","var _driftField: vec3<f32>;\nvar _param268: vec3<f32>;\nvar _param269: vec3<f32>;\nvar _local16: vec3<f32>;\nvar _param270: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local17: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param271: vec3<f32>;\nvar _fxGlow: f32;\nvar _local18: f32;\nvar _param272: f32;","var _param273: vec2<f32>;\nvar _param274: vec3<f32>;","var _fog: f32;\nvar _away: f32;\nvar _taken: vec3<f32>;\nvar _param275: f32;\nvar _param276: f32;\nvar _param277: f32;\nvar _param278: f32;\nvar _param279: vec3<f32>;\nvar _param280: f32;","var _param281: vec3<f32>;\nvar _param282: f32;\nvar _glow: vec3<f32>;\nvar _param283: f32;\nvar _param284: f32;\nvar _param285: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local19: vec3<f32>;\nvar _param286: f32;\nvar _param287: f32;\nvar _param288: f32;\nvar _param289: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param290: vec3<f32>;\nvar _param291: vec3<f32>;\nvar _param292: vec2<f32>;\nvar _param293: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param294: vec3<f32>;\nvar _param295: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param296: vec3<f32>;","var _param297: vec3<f32>;\nvar _param298: vec3<f32>;\nvar _param299: f32;\nvar _param300: f32;\nvar _param301: f32;","_packedIndices = vec4<u32>(0u, 0u, 0u, 0u);\n_slot = 0i;\nloop {\nif (_slot < 504i) {\n_lightChannels = 1f;\n_lightExponent = 0f;\n_areaDoors = vec2<f32>(0f, 0f);\n_clusteredArea = false;\n_areaTwoSided = 0f;","if (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif ((unnamed_2.uLightFalloff & 1i) == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local8 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local8 = 0f;\n}\n_backNdl = _local8;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_lampsLit = (_lampsLit + 1i);\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_grazing = (1f - _ndl1);\n_normalOffset = ((((0.06f + (_dist * 0.05f)) * _grazing) * _grazing) + 0.02f);\nlet _e125 = vWorldPos_1;\nif ((_thin > 0f) && (_ndl1 <= 0f)) {\n_local9 = -(_n);\n} else {\n_local9 = _n;\n}\n_receiverPoint = (_e125 + (_local9 * _normalOffset));","if (_ndl1 <= 0f) {\n_receiverPoint = (vWorldPos_1 + ((_toLight / vec3(max(_dist, 0.0001f))) * 0.03f));","_occl = 1f;","_shadowRead = clamp(_shadowSlot, 0i, 15i);\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local10 = (unnamed_2.uPointShadowLayer[_shadowRead][0u]);\n} else {\n_local10 = -1i;\n}\n_layer = _local10;\n_staticGlass = vec3<f32>(1f, 1f, 1f);","_liveGlass = vec3<f32>(1f, 1f, 1f);","if ((_layer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e126 = _receiverPoint;\nlet _e127 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e128 = _shadowRead;\nlet _e129 = _shadowRead;\nlet _e130 = _shadowRead;\n_param172 = f32(_layer);\n_param173 = (_e126 - _e127.xyz);","_param174 = (unnamed_2.uPointShadowProjection[_e128][3u]);\n_param175 = (unnamed_2.uPointShadowNear[_e129][0u]);\n_param176 = (unnamed_2.uPointShadowSize[_e130][0u]);\nlet _e131 = pointGlassTint((&_param172), (&_param173), (&_param174), (&_param175), (&_param176));\n_staticGlass = _e131;\nlet _e132 = _receiverPoint;\nlet _e133 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e134 = _shadowRead;\nlet _e135 = _shadowRead;\nlet _e136 = _shadowRead;\n_param177 = f32(_layer);\n_param178 = (_e132 - _e133.xyz);\n_param179 = (unnamed_2.uPointShadowProjection[_e134][3u]);\n_param180 = (unnamed_2.uPointShadowNear[_e135][0u]);\n_param181 = (unnamed_2.uPointShadowSize[_e136][0u]);\nlet _e137 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param177), (&_param178), (&_param179), (&_param180), (&_param181));","_occl = mix(1f, _e137, (unnamed_2.uPointShadowWeight[_shadowRead][0u]));\n}\n_liveOccl = 1f;\n_liveWeight = 0f;\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local11 = (unnamed_2.uLivePointShadowLayer[_shadowRead][0u]);\n} else {\n_local11 = -1i;\n}\n_liveLayer = _local11;\nif ((_liveLayer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e138 = _receiverPoint;\nlet _e139 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e140 = _shadowRead;\nlet _e141 = _shadowRead;\nlet _e142 = _shadowRead;\n_param182 = f32(_liveLayer);\n_param183 = (_e138 - _e139.xyz);\n_param184 = (unnamed_2.uLivePointShadowProjection[_e140][3u]);\n_param185 = (unnamed_2.uLivePointShadowNear[_e141][0u]);\n_param186 = (unnamed_2.uLivePointShadowSize[_e142][0u]);\nlet _e143 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param182), (&_param183), (&_param184), (&_param185), (&_param186));\n_liveOccl = _e143;\n_liveWeight = (unnamed_2.uLivePointShadowWeight[_shadowRead][0u]);\nlet _e144 = _receiverPoint;\nlet _e145 = unnamed_2.uLivePointShadowProjection[_shadowRead];","let _e146 = _shadowRead;\nlet _e147 = _shadowRead;\nlet _e148 = _shadowRead;\n_param187 = f32(_liveLayer);\n_param188 = (_e144 - _e145.xyz);\n_param189 = (unnamed_2.uLivePointShadowProjection[_e146][3u]);","_param190 = (unnamed_2.uLivePointShadowNear[_e147][0u]);\n_param191 = (unnamed_2.uLivePointShadowSize[_e148][0u]);","let _e149 = pointGlassTint((&_param187), (&_param188), (&_param189), (&_param190), (&_param191));\n_liveGlass = _e149;\n}\n_occl = (_occl * mix(1f, _liveOccl, _liveWeight));\n_lampGlass = (mix(vec3<f32>(1f, 1f, 1f), _staticGlass, vec3((unnamed_2.uPointShadowWeight[_shadowRead][0u]))) * mix(vec3<f32>(1f, 1f, 1f), _liveGlass, vec3(_liveWeight)));\n_shaded = mix(1f, _occl, _shadowWeight);","_param192 = (_toLight / vec3(max(_dist, 0.0001f)));","let _e150 = reliefLampShade((&_param192));\n_shaded = (_shaded * _e150);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e151 = (_lightExponent > 0f);\n_phi19 = _e151;\nif !(_e151) {\n_phi19 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi19 {\n_local12 = _falloff;\n} else {\n_local12 = (_falloff * _falloff);\n}\n_shape = ((_local12 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param193 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param194 = _lightSourceRadius;\n_param195 = _dist;\nmodelLight((&_param193), (&_param194), (&_param195));","_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e152 = mDiffuse;\n_param196 = _shaded;\nlet _e153 = modelShade((&_param196));\n_lampShadowed = (_lampShadowed + ((((_e152 * _e153) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e154 = _toEyeLamp;\nlet _e155 = _lampHalfway;\n_param197 = _specColor;\n_param198 = max(dot(_e154, _e155), 0f);\n_param199 = _metal;\nlet _e156 = highlightTint((&_param197), (&_param198), (&_param199));\n_lampSpec = _e156;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e157 = physicalSpecular();\nif _e157 {","let _e158 = _n;\nlet _e159 = _toEyeLamp;\n_param200 = _lampNdh;\n_param201 = _ndl1;\n_param202 = dot(_e158, _e159);","_param203 = _surfaceRoughness;","_param204 = _lightSourceRadius;\n_param205 = _dist;\nlet _e160 = physicalLobe((&_param200), (&_param201), (&_param202), (&_param203), (&_param204), (&_param205));\n_local13 = _e160;\n} else {\n_param206 = _lampNdh;\n_param207 = _surfaceRoughness;","_param208 = _lightSourceRadius;\n_param209 = _dist;\nlet _e161 = sphereLobe((&_param206), (&_param207), (&_param208), (&_param209));\n_param210 = _ndl1;\n_param211 = _surfaceRoughness;\nlet _e162 = lobeShare((&_param210), (&_param211));\n_local13 = (_e161 * _e162);\n}\n_lampLobe = _local13;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_lampShadowed = (_lampShadowed + ((_lampHighlight * _shaded) * _lampGlass));\n}\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_slot = (_slot + 1i);\n}\n}","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e163 = _a;\n_param212 = _seenCentre1;\n_param213 = _right;\n_param214 = _up;\n_param215 = _seenHalf1;\n_param216 = unnamed_2.uAreaLightSize[_e163].zw;\nlet _e164 = areaBarnDoors((&_param212), (&_param213), (&_param214), (&_param215), (&_param216));\n_seenCentre1 = _param212;\n_seenHalf1 = _param215;\nif !(_e164) {\ncontinue;\n}\n_param217 = _n;\n_param218 = _seenCentre1;\n_param219 = _right;\n_param220 = _up;\n_param221 = _seenHalf1;\nlet _e165 = areaSignedForm((&_param217), (&_param218), (&_param219), (&_param220), (&_param221));\n_signedForm = _e165;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local14 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local14 = 0f;\n}\n_backForm = _local14;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_areaCentreVec = (_centre - vWorldPos_1);\n_areaCentreDist = length(_areaCentreVec);","if (_areaCentreDist > 0.0001f) {","_local15 = max(dot(_n, (_areaCentreVec / vec3(_areaCentreDist))), 0f);\n} else {\n_local15 = 0f;\n}\n_areaCentreNdl = _local15;\n_areaGrazing = (1f - _areaCentreNdl);\n_areaNormalOffset = ((((0.06f + (_areaCentreDist * 0.05f)) * _areaGrazing) * _areaGrazing) + 0.02f);\n_areaShadowFrom = ((vWorldPos_1 + (_n * _areaNormalOffset)) - _centre);\n_areaLayer = (unnamed_2.uAreaShadowLayer[_a][0u]);\nif (_areaLayer >= 0i) {\nlet _e166 = _a;\nlet _e167 = _a;\n_param222 = f32(_areaLayer);\n_param223 = _areaShadowFrom;\n_param224 = (unnamed_2.uAreaShadowFar[_e166][0u]);\n_param225 = (unnamed_2.uAreaShadowNear[_e167][0u]);\n_param226 = _right;\n_param227 = _up;\n_param228 = _halfSize;","let _e168 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param222), (&_param223), (&_param224), (&_param225), (&_param226), (&_param227), (&_param228));\n_areaOccl = mix(1f, _e168, (unnamed_2.uAreaShadowWeight[_a][0u]));\nlet _e169 = _a;\nlet _e170 = _a;\n_param229 = f32(_areaLayer);\n_param230 = _areaShadowFrom;\n_param231 = (unnamed_2.uAreaShadowFar[_e169][0u]);\n_param232 = (unnamed_2.uAreaShadowNear[_e170][0u]);\n_param233 = _right;","_param234 = _up;","_param235 = _halfSize;\nlet _e171 = areaGlassTint((&_param229), (&_param230), (&_param231), (&_param232), (&_param233), (&_param234), (&_param235));\n_areaGlass = mix(vec3<f32>(1f, 1f, 1f), _e171, vec3((unnamed_2.uAreaShadowWeight[_a][0u])));\n}\n_areaLiveLayer = (unnamed_2.uLiveAreaShadowLayer[_a][0u]);\nif (_areaLiveLayer >= 0i) {\nlet _e172 = _a;\nlet _e173 = _a;\n_param236 = f32(_areaLiveLayer);\n_param237 = _areaShadowFrom;\n_param238 = (unnamed_2.uLiveAreaShadowFar[_e172][0u]);","_param239 = (unnamed_2.uLiveAreaShadowNear[_e173][0u]);\n_param240 = _right;\n_param241 = _up;\n_param242 = _halfSize;\nlet _e174 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param236), (&_param237), (&_param238), (&_param239), (&_param240), (&_param241), (&_param242));\n_areaOccl = (_areaOccl * mix(1f, _e174, (unnamed_2.uLiveAreaShadowWeight[_a][0u])));\nlet _e175 = _a;\nlet _e176 = _a;\n_param243 = f32(_areaLiveLayer);\n_param244 = _areaShadowFrom;\n_param245 = (unnamed_2.uLiveAreaShadowFar[_e175][0u]);\n_param246 = (unnamed_2.uLiveAreaShadowNear[_e176][0u]);","_param247 = _right;\n_param248 = _up;\n_param249 = _halfSize;\nlet _e177 = areaGlassTint((&_param243), (&_param244), (&_param245), (&_param246), (&_param247), (&_param248), (&_param249));\n_areaGlass = (_areaGlass * mix(vec3<f32>(1f, 1f, 1f), _e177, vec3((unnamed_2.uLiveAreaShadowWeight[_a][0u]))));\n}\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e178 = _a;\n_param250 = _seenCentre1;\n_param251 = _right;\n_param252 = _up;","_param253 = _seenHalf1;\n_param254 = unnamed_2.uAreaLightColor[_e178];\n_param255 = _form;\n_param256 = _areaOccl;\n_param257 = _areaGlass;\n_param258 = _n;\n_param259 = _albedo;\n_param260 = _metal;\n_param261 = _specColor;\n_param262 = _surfaceRoughness;\n_param263 = _modelled;\n_param264 = _lampOpen;\n_param265 = _lampShadowed;\nareaLightAdd((&_param250), (&_param251), (&_param252), (&_param253), (&_param254), (&_param255), (&_param256), (&_param257), (&_param258), (&_param259), (&_param260), (&_param261), (&_param262), (&_param263), (&_param264), (&_param265));\n_lampOpen = _param264;\n_lampShadowed = _param265;","continue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","_lampShade = clamp((_lampShade - (dpdx(_lampShade) * (f32((i32(gl_FragCoord_1[0u]) & 1i)) - 0.5f))), vec3(0f), vec3(1f));\n_lit = (_lit + (_lampOpenFloor * _lampShade));","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e179 = _n;","_param266 = vWorldPos_1;\n_param267 = -(_e179);\nlet _e180 = driftLightIrradiance((&_param266), (&_param267));\n_glassGlow = (_glassGlow + (_e180 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param268 = vWorldPos_1;\n_param269 = _n;\nlet _e181 = driftLightIrradiance((&_param268), (&_param269));\n_driftField = _e181;\nif _modelled {\n_param270 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e182 = modelIrradiance((&_param270));\n_local16 = _e182;\n} else {\n_local16 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local16);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local17 = _albedo;\n} else {\n_local17 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local17;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param271 = _surfaceAt;\nlet _e183 = emissiveTexel((&_param271));\n_emissiveMapped = (_e183 * unnamed_1.uEmissiveScale);","let _e184 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e184);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param272 = _surfaceAt[2u];\nlet _e185 = fxEmission((&_param272));\n_local18 = _e185;","} else {\n_local18 = 1f;\n}\n_fxGlow = _local18;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param273 = _surfaceAt.xy;\n_param274 = _n;\nlet _e186 = overlayGlow((&_param273), (&_param274));\n_lit = (_lit + _e186);","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_away = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param275 = _away;\n_param276 = vWorldPos_1[1u];\nlet _e187 = waterTint((&_param275), (&_param276));","_taken = _e187;\n_lit = (_lit * _taken);\n_diffuseAlone = (_diffuseAlone * _taken);\n_param277 = _away;\n_param278 = vWorldPos_1[1u];\nlet _e188 = mediumFog((&_param277), (&_param278));\n_fog = _e188;\n}\nlet _e189 = modelDiffuseAlone();\nif _e189 {\n_param279 = (_diffuseAlone * _ormOcclusion);\n_param280 = _fog;","let _e190 = modelDiffuseOut((&_param279), (&_param280));\n_param281 = _e190;\n_param282 = 65504f;\nlet _e191 = heldLight((&_param281), (&_param282));\nlet _e192 = skinProfileCode();\noutColor = vec4<f32>(_e191.x, _e191.y, _e191.z, _e192);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e193 = vWorldPos_1;\nlet _e194 = unnamed_2.uCameraPos;\n_param283 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param284 = vWorldPos_1[1u];\n_param285 = normalize((_e193 - _e194));\nlet _e195 = mediumGlow((&_param283), (&_param284), (&_param285));\n_glow = _e195;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local19 = (_lit * (1f - _fog));\n} else {\nlet _e196 = _lit;\n_param286 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param287 = vWorldPos_1[1u];\nlet _e197 = upTo((&_param286), (&_param287));\n_param288 = _e197;\nlet _e198 = mediumColorAt((&_param288));\n_local19 = (mix(_e196, _e198, vec3(_fog)) + _glow);\n}\n_param289 = _local19;","let _e199 = applyOutputTransform((&_param289));\n_shaded1 = _e199;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e200 = (unnamed_1.uLightingEnabled == 0i);","_phi20 = _e200;\nif _e200 {\n_phi20 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi20 {\n_param290 = _refractN;","_param291 = _surfaceAt;","_param292 = _frameAt;\n_param293 = _frameTangents;\nlet _e201 = normalMapped((&_param290), (&_param291), (&_param292), (&_param293));\n_refractN = _e201;","}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e202 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e202[0].xyz, _e202[1].xyz, _e202[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param294 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param295 = 65504f;\nlet _e203 = heldLight((&_param294), (&_param295));\n_behind = _e203;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e204 = _shaded1;\nlet _e205 = _seen;\nlet _e206 = unnamed_1.uGlassTint;\nlet _e207 = _glassTransmission;\nlet _e208 = _fresnel1;\n_param296 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e209 = applyOutputTransform((&_param296));\n_shaded1 = (mix(_e204, (_e205 * _e206.xyz), vec3((_e207 * (1f - _e208)))) + _e209);\n} else {\n_shaded1 = _seen;\n}\n}","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e210 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e210.x, _e210.y, _e210.z, (_alpha * _w));\nreturn;\n}","_param297 = _reflectedProbe;","_param298 = _reflectedTint;\n_param299 = _reflectedRoughness;\n_param300 = _ormOcclusion;\n_param301 = _fog;\nreflectionSurfaceOut((&_param297), (&_param298), (&_param299), (&_param300), (&_param301));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e211 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e211.x, _e211.y, _e211.z, 1f);\nreturn;\n}\nlet _e212 = _shaded1;\noutColor = vec4<f32>(_e212.x, _e212.y, _e212.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowLimits: vec2<f32>,\n    uSunLayers: i32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","@id(5) override MOVING_SUN: bool = true;\n@id(0) override GLASS_SHADOWS: bool = true;\n@id(6) override MODEL_ANISOTROPIC: bool = false;\n@id(7) override MODEL_HAIR: bool = false;\n@id(8) override MODEL_SKIN: bool = false;\n@id(9) override MODEL_EYE: bool = false;\n@id(15) override MODEL_FINISH: bool = false;\n@id(11) override SKIN_DIFFUSE: bool = false;\n@id(12) override SKIN_ALBEDO: bool = false;\n@id(14) override PHYSICAL_SPECULAR: bool = true;\n@id(10) override SKIN_SCREEN: bool = false;\n@id(13) override MODEL_LIGHTMAP: bool = false;\n@id(22) override LAYER_LOOKS: bool = true;\n@id(20) override WORLD_UVS: bool = true;\n@id(32) override SURFACE_RELIEF: bool = true;\n@id(33) override SURFACE_MIRROR: bool = true;\n@id(34) override WEATHER: bool = true;\n@id(21) override LAYERED: bool = true;\n@id(16) override MODEL_CUSTOM: bool = false;\n@id(24) override EMISSIVE_FLOW: bool = true;\n@id(27) override SURFACE_CUTS: bool = true;\n@id(3) override SURFACE_EFFECTS: bool = true;\n@id(17) override SURFACE_OVERLAY: bool = true;\n@id(28) override SURFACE_GLASS: bool = true;\n@id(23) override SURFACE_DETAIL: bool = true;\n@id(29) override SURFACE_EXTRAS: bool = true;\n@id(25) override IRIDESCENT_OVERLAY: bool = true;\n@id(26) override BASE_DECALS: bool = true;\n@id(18) override REFLECTION_SURFACE: bool = false;\n@id(4) override DRIFT_LIGHT: bool = true;\n@id(30) override LAMPS: bool = true;\n@id(1) override CLUSTERED_LIGHTS: bool = true;\n@id(2) override LIGHT_FIXTURES: bool = true;\n@id(31) override LAMP_KINDS: bool = true;\n@id(19) override REFLECTION_MAPS: bool = true;","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(48) \nvar uClusterTable_t: texture_2d<u32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(44) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uSunGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_tint_s: sampler;\nvar<private> vNormal_1: vec3<f32>;\n@group(0) @binding(52) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(53) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(51) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxOpen: f32;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(54) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(55) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(49) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(50) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> wxSnow: f32;\nvar<private> wxLevel: f32;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","fn movingSunSpan() -> f32 {\nreturn unnamed_2.uMovingShadowDepthSpan;\n}","fn sunMapFade(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _fromCentre: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_p)[2u] > 1f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_p)[0u] < 0f);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = ((*_p)[0u] > 1f);\n}\nlet _e2 = _phi1;\n_phi2 = _e2;\nif !(_e2) {\n_phi2 = ((*_p)[1u] < 0f);\n}\nlet _e3 = _phi2;\n_phi3 = _e3;\nif !(_e3) {\n_phi3 = ((*_p)[1u] > 1f);\n}\nif _phi3 {\nreturn 0f;","}\n_fromCentre = (abs(((*_p).xy - vec2(0.5f))) * 2f);","return ((1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u]))) * (1f - smoothstep(0.9f, 1f, (*_p)[2u])));\n}","fn sunGlassLayer(_p: ptr<function, vec3<f32>>, _paneLayer: ptr<function, f32>, _tintLayer: ptr<function, f32>, _bias: ptr<function, f32>, _texel: ptr<function, f32>, _uvPerMetre: ptr<function, f32>, _span: ptr<function, f32>) -> vec3<f32> {\nvar _tintSize: f32;\nvar _clarity: f32;\nvar _behind: f32;\nvar _radius: f32;\nvar _lod: f32;\nvar _cover: f32;\nvar _colour: vec3<f32>;\nvar _found: f32;\nvar _i: i32;\nvar _offset: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _edgeUv: vec2<f32>;\nvar _pane: vec4<f32>;\nvar _param: vec4<f32>;\nvar _param1: f32;\nvar _taps: f32;\nvar _local: vec3<f32>;\n_tintSize = f32(vec2<i32>(textureDimensions(uSunGlassTints_t, 0i)).x);\nlet _e = (*_p).xy;\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_tintLayer));\n_clarity = textureSampleLevel(uSunGlassTints_t, uShared_tint_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).w;\nlet _e2 = (*_p).xy;\nlet _e3 = vec3<f32>(_e2.x, _e2.y, (*_paneLayer));\n_behind = (max(((*_p)[2u] - textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), 0f).x), 0f) * (*_span));\n_radius = clamp(((((1f - _clarity) * 0.57735f) * _behind) * (*_uvPerMetre)), (*_texel), ((*_texel) * 64f));\n_lod = log2(max((_radius * _tintSize), 1f));\n_cover = 0f;\n_colour = vec3<f32>(0f, 0f, 0f);\n_found = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e4 = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(-0.326f, -0.406f), vec2<f32>(0.519f, 0.767f), vec2<f32>(0.962f, -0.195f), vec2<f32>(-0.696f, 0.457f), vec2<f32>(-0.792f, -0.598f), vec2<f32>(0.185f, -0.893f), vec2<f32>(0.896f, 0.412f), vec2<f32>(-0.203f, 0.621f), vec2<f32>(0.473f, -0.48f), vec2<f32>(0.507f, 0.064f), vec2<f32>(-0.322f, -0.933f), vec2<f32>(-0.84f, -0.074f));\n_offset = _indexable[_e4];\n_edgeUv = ((*_p).xy + (_offset * (*_texel)));","let _e5 = _edgeUv;\nlet _e6 = vec3<f32>(_e5.x, _e5.y, (*_paneLayer));\n_cover = (_cover + select(0f, 1f, ((*_p)[2u] > (textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z), 0f).x + (*_bias)))));\nlet _e7 = ((*_p).xy + (_offset * _radius));\nlet _e8 = vec3<f32>(_e7.x, _e7.y, (*_tintLayer));\n_param = textureSampleLevel(uSunGlassTints_t, uShared_tint_s, vec2<f32>(_e8.x, _e8.y), i32(_e8.z), _lod);\n_param1 = _clarity;\nlet _e9 = glassUnmix((&_param), (&_param1));\n_pane = _e9;\n_colour = (_colour + (_pane.xyz * _pane[3u]));\n_found = (_found + _pane[3u]);","continue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_taps = f32(clamp(unnamed_2.uShadowFilterTaps, 1i, 12i));","if (_found > 0f) {\n_local = (_colour / vec3(_found));\n} else {\n_local = vec3<f32>(1f, 1f, 1f);\n}\nreturn mix(vec3<f32>(1f, 1f, 1f), _local, vec3((_cover / _taps)));\n}","fn movingSunAt() -> vec3<f32> {\nvar _l: vec4<f32>;\nlet _e = vWorldPos_1;\n_l = (unnamed_2.uMovingLightViewProj * vec4<f32>(_e.x, _e.y, _e.z, 1f));\nreturn (((_l.xyz / vec3(_l[3u])) * 0.5f) + vec3(0.5f));\n}","fn sunGlassLookup(_directionalNdl: ptr<function, f32>) -> vec3<f32> {\nvar _p: vec3<f32>;\nvar _uvPerMetre: f32;\nvar _pm: vec3<f32>;\nvar _movingPerMetre: f32;\nvar _fromCentre: vec2<f32>;\nvar _edgeFade: f32;\nvar _shadowSlope: f32;\nvar _lowElevationFade: f32;\nvar _strength: f32;","var _bias: f32;\nvar _texel: f32;\nvar _staticTint: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _movingTint: vec3<f32>;","var _local: vec3<f32>;\nvar _local1: f32;\nvar _local2: f32;\nvar _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;","var _param12: f32;\nvar _param13: f32;\nvar _param14: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nvar _phi4: bool;\nvar _phi5: bool;\n_p = vLightPos_1.xyz;\n_p = ((_p * 0.5f) + vec3(0.5f));\n_uvPerMetre = (length(dpdx(_p.xy)) / max(length(dpdx(vWorldPos_1)), 0.000001f));\n_pm = _p;\n_movingPerMetre = _uvPerMetre;","if MOVING_SUN {","let _e = movingSunAt();","_pm = _e;\n_movingPerMetre = (length(dpdx(_pm.xy)) / max(length(dpdx(vWorldPos_1)), 0.000001f));","let _e1 = (unnamed_2.uShadowStrength <= 0f);\n_phi = _e1;\nif !(_e1) {\n_phi = (vec2<i32>(textureDimensions(uSunGlassTints_t, 0i)).x <= 1i);\n}\nif _phi {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nif ((*_directionalNdl) <= 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e2 = (_p[2u] > 1f);\n_phi1 = _e2;\nif !(_e2) {\n_phi1 = (_p[0u] < 0f);\n}\nlet _e3 = _phi1;","if !(_e3) {\n_phi2 = (_p[0u] > 1f);\n}\nlet _e4 = _phi2;\n_phi3 = _e4;\nif !(_e4) {\n_phi3 = (_p[1u] < 0f);\n}\nlet _e5 = _phi3;\n_phi4 = _e5;","if !(_e5) {","_phi4 = (_p[1u] > 1f);\n}\nif _phi4 {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_fromCentre = (abs((_p.xy - vec2(0.5f))) * 2f);\n_edgeFade = (1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u])));\n_edgeFade = (_edgeFade * (1f - smoothstep(0.9f, 1f, _p[2u])));\n_shadowSlope = (length(unnamed_2.uDirectionalDir.xz) / max(unnamed_2.uDirectionalDir[1u], 0.001f));","_lowElevationFade = (1f - smoothstep((unnamed_2.uShadowLimits[1u] * 0.65f), unnamed_2.uShadowLimits[1u], _shadowSlope));\n_strength = ((unnamed_2.uShadowStrength * _edgeFade) * _lowElevationFade);\nif (_strength <= 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_bias = (0.14f / unnamed_2.uShadowDepthSpan);\n_texel = (1.35f / unnamed_2.uShadowMapSize);\n_param = _p;","_param1 = 3f;\n_param2 = 0f;\n_param3 = _bias;\n_param4 = _texel;\n_param5 = _uvPerMetre;\n_param6 = unnamed_2.uShadowDepthSpan;\nlet _e6 = sunGlassLayer((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5), (&_param6));","_staticTint = _e6;\n_phi5 = MOVING_SUN;","_param7 = _pm;\nlet _e7 = sunMapFade((&_param7));\n_phi5 = (_e7 <= 0f);","if _phi5 {\n_local = vec3<f32>(1f, 1f, 1f);\n} else {","let _e8 = movingSunSpan();\n_local1 = (0.14f / _e8);","_local1 = _bias;","}\nif MOVING_SUN {","let _e9 = movingSunSpan();\n_local2 = _e9;","_local2 = unnamed_2.uShadowDepthSpan;","_param8 = _pm;\n_param9 = 4f;\n_param10 = 1f;\n_param11 = _local1;\n_param12 = _texel;\n_param13 = _movingPerMetre;\n_param14 = _local2;\nlet _e10 = sunGlassLayer((&_param8), (&_param9), (&_param10), (&_param11), (&_param12), (&_param13), (&_param14));","_local = _e10;","_movingTint = _local;\nreturn mix(vec3<f32>(1f, 1f, 1f), (_staticTint * _movingTint), vec3(_strength));","fn sunGlassTint(_directionalNdl: ptr<function, f32>) -> vec3<f32> {","_param = (*_directionalNdl);\nlet _e = sunGlassLookup((&_param));","fn sunLeeway(_away: ptr<function, vec2<f32>>, _spread: ptr<function, f32>) -> f32 {\nreturn ((0.15f * length((*_away))) * (*_spread));\n}","fn sunSpreadTexel(_texel: ptr<function, vec2<f32>>, _pixel: ptr<function, vec2<f32>>, _spread: ptr<function, f32>, _i: ptr<function, i32>, _count: ptr<function, i32>) -> vec2<f32> {\nvar _n: f32;\nvar _along: f32;\nif ((*_spread) <= 0f) {\nreturn (*_texel);","}\n_n = f32((*_count));\n_along = ((((f32((*_i)) + 0.5f) / _n) - 0.5f) * min(1f, ((8f * _n) / length((*_pixel)))));\nreturn floor((((*_texel) + (((*_pixel) * _along) * (*_spread))) + vec2(0.5f)));\n}","fn sunTexel(_i: ptr<function, i32>, _aside: ptr<function, i32>, _low: ptr<function, vec2<f32>>) -> vec2<f32> {\nvar _indexable: array<vec2<f32>, 16>;\nvar _indexable1: array<vec2<f32>, 9>;\nvar _indexable2: array<vec2<f32>, 4>;\nif ((*_aside) == 4i) {\nlet _e = (*_low);\nlet _e1 = (*_i);\n_indexable = array<vec2<f32>, 16>(vec2<f32>(0f, 0f), vec2<f32>(3f, 0f), vec2<f32>(0f, 3f), vec2<f32>(3f, 3f), vec2<f32>(1f, 1f), vec2<f32>(2f, 1f), vec2<f32>(1f, 2f), vec2<f32>(2f, 2f), vec2<f32>(1f, 0f), vec2<f32>(2f, 0f), vec2<f32>(0f, 1f), vec2<f32>(3f, 1f), vec2<f32>(0f, 2f), vec2<f32>(3f, 2f), vec2<f32>(1f, 3f), vec2<f32>(2f, 3f));\nreturn (_e + _indexable[_e1]);","}\nif ((*_aside) == 3i) {\nlet _e2 = (*_low);\nlet _e3 = (*_i);\n_indexable1 = array<vec2<f32>, 9>(vec2<f32>(0f, 0f), vec2<f32>(2f, 0f), vec2<f32>(0f, 2f), vec2<f32>(2f, 2f), vec2<f32>(1f, 1f), vec2<f32>(1f, 0f), vec2<f32>(0f, 1f), vec2<f32>(2f, 1f), vec2<f32>(1f, 2f));\nreturn (_e2 + (_indexable1[min(_e3, 8i)]));\n}\nlet _e4 = (*_low);\nlet _e5 = (*_i);\n_indexable2 = array<vec2<f32>, 4>(vec2<f32>(0f, 0f), vec2<f32>(1f, 0f), vec2<f32>(0f, 1f), vec2<f32>(1f, 1f));\nreturn (_e4 + (_indexable2[min(_e5, 3i)]));\n}","fn sunSpread(_pixel: ptr<function, vec2<f32>>, _aside: ptr<function, i32>) -> f32 {\nreturn clamp(((length((*_pixel)) / f32((*_aside))) - 1f), 0f, 1f);\n}","fn sunTapsAside() -> i32 {\nvar _local: i32;\nif (unnamed_2.uShadowFilterTaps >= 16i) {\n_local = 4i;\n} else {\n_local = select(2i, 3i, (unnamed_2.uShadowFilterTaps >= 8i));\n}\nreturn _local;\n}","fn directionalVisibilityAt(_receiverDepth: ptr<function, f32>, _compareDepth: ptr<function, f32>, _storedDepth: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _rayDistance: f32;\nvar _groundDistance: f32;\nvar _param: f32;\nvar _param1: f32;\nif ((*_compareDepth) <= (*_storedDepth)) {\nreturn 1f;\n}\n_rayDistance = (max(((*_receiverDepth) - (*_storedDepth)), 0f) * (*_span));\n_groundDistance = (_rayDistance * length(unnamed_2.uDirectionalDir.xz));\n_param = _groundDistance;\n_param1 = unnamed_2.uShadowLimits[0u];\nlet _e = shadowReach((&_param), (&_param1));\nreturn (1f - _e);\n}","fn movingSunFiltered(_pm: ptr<function, vec3<f32>>, _gradient: ptr<function, vec2<f32>>, _pixel: ptr<function, vec2<f32>>, _span: ptr<function, f32>, _tolerance: ptr<function, f32>) -> f32 {\nvar _param: vec3<f32>;\nvar _aside: i32;","var _spread: f32;\nvar _param1: vec2<f32>;\nvar _param2: i32;\nvar _reach: f32;\nvar _cell: vec2<f32>;\nvar _low: vec2<f32>;\nvar _slopeLimit: f32;\nvar _lit: f32;\nvar _taken: f32;","var _i: i32;\nvar _texel: vec2<f32>;\nvar _param3: i32;\nvar _param4: i32;\nvar _param5: vec2<f32>;\nvar _near: vec2<f32>;\nvar _weight: f32;\nvar _texelCentre: vec2<f32>;\nvar _param6: vec2<f32>;\nvar _param7: vec2<f32>;\nvar _param8: f32;\nvar _param9: i32;\nvar _param10: i32;","var _away: vec2<f32>;\nvar _limit: f32;","var _tapReceiverDepth: f32;\nvar _stored: f32;\nvar _compare: f32;","var _param12: f32;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\nvar _param16: f32;\n_param = (*_pm);\nlet _e = sunMapFade((&_param));\nif (_e <= 0f) {\nreturn 1f;\n}\nlet _e1 = sunTapsAside();\n_aside = _e1;\n_param1 = (*_pixel);\n_param2 = _aside;\nlet _e2 = sunSpread((&_param1), (&_param2));\n_spread = _e2;\n_reach = (f32(_aside) * 0.5f);\n_cell = (((*_pm).xy * unnamed_2.uShadowMapSize) - vec2(0.5f));\n_low = (floor((_cell - vec2(_reach))) + vec2(1f));\n_slopeLimit = (13.9f / unnamed_2.uShadowMapSize);\n_lit = 0f;\n_taken = 0f;\n_i = 0i;\nloop {\nif (_i < 16i) {\nif (_i >= (_aside * _aside)) {\nbreak;\n}\n_param3 = _i;\n_param4 = _aside;\n_param5 = _low;\nlet _e3 = sunTexel((&_param3), (&_param4), (&_param5));\n_texel = _e3;\n_near = (vec2(_reach) - abs((_texel - _cell)));\n_weight = mix((max(_near[0u], 0f) * max(_near[1u], 0f)), ((_reach * _reach) * 0.25f), _spread);\nlet _e4 = _aside;\nlet _e5 = _aside;\n_param6 = _texel;","_param7 = (*_pixel);\n_param8 = _spread;\n_param9 = _i;\n_param10 = (_e4 * _e5);\nlet _e6 = sunSpreadTexel((&_param6), (&_param7), (&_param8), (&_param9), (&_param10));\n_texelCentre = ((_e6 + vec2(0.5f)) / vec2(unnamed_2.uShadowMapSize));\n_away = (_texelCentre - (*_pm).xy);\n_limit = max(_slopeLimit, (4.9f * length(_away)));\n_tapReceiverDepth = ((*_pm)[2u] + clamp(dot((*_gradient), _away), -(_limit), _limit));\nlet _e7 = _texelCentre;\nlet _e8 = vec3<f32>(_e7.x, _e7.y, 1f);\n_stored = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e8.x, _e8.y), i32(_e8.z), 0f).x;\nlet _e9 = _tapReceiverDepth;\nlet _e10 = (*_tolerance);\nlet _e11 = (*_span);","_param11 = _away;\n_param12 = _spread;\nlet _e12 = sunLeeway((&_param11), (&_param12));\n_compare = ((_e9 - (_e10 / _e11)) - _e12);","_param13 = _tapReceiverDepth;\n_param14 = _compare;","_param15 = _stored;\n_param16 = (*_span);","let _e13 = directionalVisibilityAt((&_param13), (&_param14), (&_param15), (&_param16));\n_lit = (_lit + (_e13 * _weight));\n_taken = (_taken + _weight);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (_lit / max(_taken, 0.0001f));\n}","fn movingSunCoarse(_pm: ptr<function, vec3<f32>>, _span: ptr<function, f32>) -> f32 {","var _param: vec3<f32>;\nvar _stored: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\n_param = (*_pm);\nlet _e = sunMapFade((&_param));\nif (_e <= 0f) {\nreturn 1f;\n}\nlet _e1 = (*_pm).xy;\nlet _e2 = vec3<f32>(_e1.x, _e1.y, 1f);\n_stored = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z), 0f).x;\nlet _e3 = (*_pm)[2u];\nlet _e4 = (*_span);\n_param1 = (*_pm)[2u];","_param2 = (_e3 - (1f / _e4));\n_param3 = _stored;\n_param4 = (*_span);\nlet _e5 = directionalVisibilityAt((&_param1), (&_param2), (&_param3), (&_param4));\nreturn _e5;\n}","fn directionalVisibility(_receiverDepth: ptr<function, f32>, _compareDepth: ptr<function, f32>, _storedDepth: ptr<function, f32>) -> f32 {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\n_param = (*_receiverDepth);\n_param1 = (*_compareDepth);\n_param2 = (*_storedDepth);\n_param3 = unnamed_2.uShadowDepthSpan;\nlet _e = directionalVisibilityAt((&_param), (&_param1), (&_param2), (&_param3));\nreturn _e;\n}","fn sunPixel(_at: ptr<function, vec2<f32>>) -> vec2<f32> {\nvar _a: vec2<f32>;\nvar _b: vec2<f32>;\n_a = (dpdx((*_at)) * unnamed_2.uShadowMapSize);\n_b = (dpdy((*_at)) * unnamed_2.uShadowMapSize);\nreturn select(_b, _a, vec2((dot(_a, _a) > dot(_b, _b))));\n}","fn receiverPlaneDepthGradient(_p: ptr<function, vec3<f32>>) -> vec2<f32> {\nvar _dx: vec3<f32>;\nvar _dy: vec3<f32>;\nvar _determinant_: f32;\nvar _conditioning: f32;\n_dx = dpdx((*_p));\n_dy = dpdy((*_p));\n_determinant_ = ((_dx[0u] * _dy[1u]) - (_dx[1u] * _dy[0u]));\n_conditioning = (length(_dx.xy) * length(_dy.xy));\nif (abs(_determinant_) < (0.0001f * _conditioning)) {","return vec2<f32>(0f, 0f);\n}\nreturn vec2<f32>((((_dx[2u] * _dy[1u]) - (_dx[1u] * _dy[2u])) / _determinant_), (((_dx[0u] * _dy[2u]) - (_dx[2u] * _dy[0u])) / _determinant_));\n}","fn shadowFactor(_directionalNdl: ptr<function, f32>, _tolerance: ptr<function, f32>) -> f32 {\nvar _p: vec3<f32>;\nvar _depthGradient: vec2<f32>;\nvar _param: vec3<f32>;\nvar _pm: vec3<f32>;\nvar _movingGradient: vec2<f32>;\nvar _pixel: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _movingPixel: vec2<f32>;","var _param2: vec3<f32>;\nvar _param3: vec2<f32>;","var _receiverFade: f32;\nvar _fromCentre: vec2<f32>;\nvar _edgeFade: f32;\nvar _shadowSlope: f32;\nvar _lowElevationFade: f32;\nvar _peel: bool;\nvar _movers: bool;\nvar _near: f32;\nvar _round_: f32;","var _param4: vec3<f32>;","var _coarseCompare: f32;\nvar _coarse: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: f32;","var _own: f32;\nvar _param11: vec3<f32>;\nvar _param12: f32;\nvar _local: f32;","var _param13: f32;\nvar _param14: f32;\nvar _param15: f32;","var _strength: f32;","var _own1: f32;","var _local1: f32;\nvar _param16: vec3<f32>;\nvar _param17: vec2<f32>;\nvar _param18: vec2<f32>;\nvar _param19: f32;\nvar _param20: f32;","var _aside: i32;","var _reach: f32;\nvar _cell: vec2<f32>;\nvar _low: vec2<f32>;\nvar _slopeLimit: f32;\nvar _spread: f32;\nvar _param21: vec2<f32>;\nvar _param22: i32;\nvar _staticLit: f32;\nvar _peeledLit: f32;\nvar _dynamicLit: f32;\nvar _taken: f32;","var _i: i32;\nvar _texel: vec2<f32>;\nvar _param23: i32;\nvar _param24: i32;\nvar _param25: vec2<f32>;\nvar _nearness: vec2<f32>;","var _weight: f32;\nvar _texelCentre: vec2<f32>;\nvar _param26: vec2<f32>;\nvar _param27: vec2<f32>;\nvar _param28: f32;","var _param29: i32;","var _param30: i32;\nvar _away: vec2<f32>;\nvar _limit: f32;","var _tapReceiverDepth: f32;\nvar _compare: f32;","var _param31: vec2<f32>;\nvar _param32: f32;\nvar _staticDepth: f32;","var _tap: f32;\nvar _param33: f32;\nvar _param34: f32;\nvar _param35: f32;\nvar _peeledDepth: f32;\nvar _peeledTap: f32;\nvar _param36: f32;\nvar _param37: f32;\nvar _param38: f32;","var _dynamicDepth: f32;\nvar _dynamicTap: f32;\nvar _param39: f32;\nvar _param40: f32;\nvar _param41: f32;","var _tapCount: f32;\nvar _still: f32;\nvar _lit: f32;\nvar _local2: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nif (unnamed_2.uShadowStrength <= 0f) {\nreturn 1f;\n}\n_p = vLightPos_1.xyz;\n_p = ((_p * 0.5f) + vec3(0.5f));\n_param = _p;","let _e = receiverPlaneDepthGradient((&_param));\n_depthGradient = _e;\n_pm = _p;\n_movingGradient = _depthGradient;","_param1 = _p.xy;\nlet _e1 = sunPixel((&_param1));\n_pixel = _e1;\n_movingPixel = _pixel;","let _e2 = movingSunAt();\n_pm = _e2;\n_param2 = _pm;\nlet _e3 = receiverPlaneDepthGradient((&_param2));\n_movingGradient = _e3;\n_param3 = _pm.xy;\nlet _e4 = sunPixel((&_param3));\n_movingPixel = _e4;","_receiverFade = smoothstep(0.08f, 0.2f, (*_directionalNdl));\nif ((*_directionalNdl) <= 0f) {\nreturn 1f;\n}\nlet _e5 = (_p[2u] > 1f);\n_phi = _e5;\nif !(_e5) {","_phi = (_p[0u] < 0f);\n}\nlet _e6 = _phi;\n_phi1 = _e6;\nif !(_e6) {\n_phi1 = (_p[0u] > 1f);\n}\nlet _e7 = _phi1;\n_phi2 = _e7;\nif !(_e7) {\n_phi2 = (_p[1u] < 0f);\n}\nlet _e8 = _phi2;","_phi3 = _e8;\nif !(_e8) {\n_phi3 = (_p[1u] > 1f);\n}\nif _phi3 {\nreturn 1f;\n}\n_fromCentre = (abs((_p.xy - vec2(0.5f))) * 2f);\n_edgeFade = (1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u])));\n_edgeFade = (_edgeFade * (1f - smoothstep(0.9f, 1f, _p[2u])));\nif (_edgeFade <= 0f) {\nreturn 1f;\n}\n_shadowSlope = (length(unnamed_2.uDirectionalDir.xz) / max(unnamed_2.uDirectionalDir[1u], 0.001f));","_lowElevationFade = (1f - smoothstep((unnamed_2.uShadowLimits[1u] * 0.65f), unnamed_2.uShadowLimits[1u], _shadowSlope));\nif (_lowElevationFade <= 0f) {\nreturn 1f;\n}\n_peel = ((unnamed_2.uSunLayers & 1i) != 0i);\n_movers = ((unnamed_2.uSunLayers & 2i) != 0i);\n_near = 0f;\n_round_ = 0f;","_param4 = _pm;\nlet _e9 = sunMapFade((&_param4));\n_round_ = _e9;","_near = select(0f, _round_, ((unnamed_2.uSunLayers & 4i) != 0i));","_coarseCompare = (_p[2u] - (1f / unnamed_2.uShadowDepthSpan));\nlet _e10 = _p.xy;\nlet _e11 = vec3<f32>(_e10.x, _e10.y, 0f);\nlet _e12 = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e11.x, _e11.y), i32(_e11.z), 0f);\n_param5 = _p[2u];\n_param6 = _coarseCompare;","_param7 = _e12.x;\nlet _e13 = directionalVisibility((&_param5), (&_param6), (&_param7));\n_coarse = _e13;\nif _peel {\nlet _e14 = _p.xy;\nlet _e15 = vec3<f32>(_e14.x, _e14.y, 2f);\nlet _e16 = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e15.x, _e15.y), i32(_e15.z), 0f);\n_param8 = _p[2u];\n_param9 = _coarseCompare;\n_param10 = _e16.x;\nlet _e17 = directionalVisibility((&_param8), (&_param9), (&_param10));\n_coarse = (_coarse * _e17);\n}","if _movers {\nlet _e18 = movingSunSpan();","_param11 = _pm;\n_param12 = _e18;\nlet _e19 = movingSunCoarse((&_param11), (&_param12));\n_own = _e19;\nif (_near > 0f) {\n_local = mix(_coarse, _own, _near);\n} else {\n_local = (_coarse * mix(1f, _own, _round_));\n}\n_coarse = _local;\n}","if _movers {\nlet _e20 = _p.xy;","let _e21 = vec3<f32>(_e20.x, _e20.y, 1f);\nlet _e22 = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e21.x, _e21.y), i32(_e21.z), 0f);\n_param13 = _p[2u];\n_param14 = _coarseCompare;\n_param15 = _e22.x;\nlet _e23 = directionalVisibility((&_param13), (&_param14), (&_param15));\n_coarse = (_coarse * _e23);\n}","_strength = ((unnamed_2.uShadowStrength * _edgeFade) * _lowElevationFade);\nif (_receiverFade <= 0f) {\nreturn mix(1f, _coarse, _strength);","}\n_own1 = 1f;","if _movers {\nlet _e24 = movingSunSpan();\nif (_near > 0f) {\n_local1 = min((*_tolerance), 0.045f);\n} else {\n_local1 = (*_tolerance);\n}\n_param16 = _pm;\n_param17 = _movingGradient;\n_param18 = _movingPixel;\n_param19 = _e24;\n_param20 = _local1;\nlet _e25 = movingSunFiltered((&_param16), (&_param17), (&_param18), (&_param19), (&_param20));\n_own1 = _e25;\nif (_near <= 0f) {\n_own1 = mix(1f, _own1, _round_);\n}\n}","let _e26 = sunTapsAside();\n_aside = _e26;\n_reach = (f32(_aside) * 0.5f);\n_cell = ((_p.xy * unnamed_2.uShadowMapSize) - vec2(0.5f));\n_low = (floor((_cell - vec2(_reach))) + vec2(1f));\n_slopeLimit = (13.9f / unnamed_2.uShadowMapSize);\n_param21 = _pixel;\n_param22 = _aside;","let _e27 = sunSpread((&_param21), (&_param22));\n_spread = _e27;\n_staticLit = 0f;\n_peeledLit = 0f;\n_dynamicLit = 0f;\n_taken = 0f;\n_i = 0i;\nloop {\nif (_i < 16i) {\nif ((_i >= (_aside * _aside)) || (_near >= 1f)) {\nbreak;\n}\n_param23 = _i;\n_param24 = _aside;\n_param25 = _low;\nlet _e28 = sunTexel((&_param23), (&_param24), (&_param25));\n_texel = _e28;\n_nearness = max((vec2(_reach) - abs((_texel - _cell))), vec2(0f));\n_weight = mix((_nearness[0u] * _nearness[1u]), ((_reach * _reach) * 0.25f), _spread);","let _e29 = _aside;","let _e30 = _aside;\n_param26 = _texel;\n_param27 = _pixel;\n_param28 = _spread;\n_param29 = _i;\n_param30 = (_e29 * _e30);\nlet _e31 = sunSpreadTexel((&_param26), (&_param27), (&_param28), (&_param29), (&_param30));\n_texelCentre = ((_e31 + vec2(0.5f)) / vec2(unnamed_2.uShadowMapSize));\n_away = (_texelCentre - _p.xy);\n_limit = max(_slopeLimit, (4.9f * length(_away)));\n_tapReceiverDepth = (_p[2u] + clamp(dot(_depthGradient, _away), -(_limit), _limit));\nlet _e32 = _tapReceiverDepth;\nlet _e33 = (*_tolerance);\nlet _e34 = unnamed_2.uShadowDepthSpan;\n_param31 = _away;\n_param32 = _spread;","let _e35 = sunLeeway((&_param31), (&_param32));\n_compare = ((_e32 - (_e33 / _e34)) - _e35);\nlet _e36 = _texelCentre;\nlet _e37 = vec3<f32>(_e36.x, _e36.y, 0f);\n_staticDepth = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e37.x, _e37.y), i32(_e37.z), 0f).x;\n_param33 = _tapReceiverDepth;\n_param34 = _compare;\n_param35 = _staticDepth;\nlet _e38 = directionalVisibility((&_param33), (&_param34), (&_param35));\n_tap = _e38;\n_staticLit = (_staticLit + (_tap * _weight));\nif _peel {\nlet _e39 = _texelCentre;\nlet _e40 = vec3<f32>(_e39.x, _e39.y, 2f);\n_peeledDepth = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e40.x, _e40.y), i32(_e40.z), 0f).x;\n_param36 = _tapReceiverDepth;\n_param37 = _compare;\n_param38 = _peeledDepth;\nlet _e41 = directionalVisibility((&_param36), (&_param37), (&_param38));\n_peeledTap = _e41;\n_peeledLit = (_peeledLit + (_peeledTap * _weight));\n_tap = (_tap * _peeledTap);\n} else {\n_peeledLit = (_peeledLit + _weight);\n}","if MOVING_SUN {\n} else {","if _movers {\nlet _e42 = _texelCentre;\nlet _e43 = vec3<f32>(_e42.x, _e42.y, 1f);\n_dynamicDepth = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e43.x, _e43.y), i32(_e43.z), 0f).x;\n_param39 = _tapReceiverDepth;\n_param40 = _compare;\n_param41 = _dynamicDepth;\nlet _e44 = directionalVisibility((&_param39), (&_param40), (&_param41));\n_dynamicTap = _e44;\n_dynamicLit = (_dynamicLit + (_dynamicTap * _weight));\n_tap = (_tap * _dynamicTap);\n} else {\n_dynamicLit = (_dynamicLit + _weight);\n}","_taken = (_taken + _weight);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_tapCount = max(_taken, 0.0001f);\n_staticLit = (_staticLit / _tapCount);\n_peeledLit = (_peeledLit / _tapCount);","_dynamicLit = _own1;","_dynamicLit = (_dynamicLit / _tapCount);","_still = (_staticLit * _peeledLit);\nif (_near > 0f) {\n_local2 = mix(_still, _dynamicLit, _near);\n} else {\n_local2 = (_still * _dynamicLit);\n}\n_lit = _local2;\nreturn mix(1f, mix(_coarse, _lit, _receiverFade), _strength);\n}","fn weatherRing(_at: ptr<function, vec2<f32>>, _seed: ptr<function, f32>) -> vec2<f32> {\nvar _cell: vec2<f32>;\nvar _inside: vec2<f32>;\nvar _when: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _round: f32;\nvar _age: f32;\nvar _asked: f32;\nvar _param2: vec2<f32>;","_inside = ((*_at) - _cell);\nlet _e = unnamed_2.uSurfaceScene[0u];\n_param = _cell;\n_param1 = (*_seed);\nlet _e1 = fxHash((&_param), (&_param1));\n_when = ((_e * 1.35f) + (_e1 * 8f));\n_round = floor(_when);\n_age = (_when - _round);\nlet _e2 = (*_seed);\n_param2 = (_cell + vec2<f32>((_round * 3f), _round));\n_param3 = (_e2 + 1f);\nlet _e3 = fxHash((&_param2), (&_param3));\n_asked = _e3;\nif (_asked > (unnamed_2.uWeather[0i][0u])) {\nreturn vec2<f32>(0f, 0f);\n}\nlet _e4 = (*_seed);\n_param4 = (_cell + vec2(_round));\n_param5 = (_e4 + 2f);\nlet _e5 = fxHash((&_param4), (&_param5));\nlet _e6 = (*_seed);\n_param6 = (_cell - vec2(_round));\n_param7 = (_e6 + 3f);\nlet _e7 = fxHash((&_param6), (&_param7));\n_middle = (vec2(0.3f) + (vec2<f32>(_e5, _e7) * 0.4f));\n_from = (_inside - _middle);\n_r = length(_from);","fn weatherOpen(_at: ptr<function, vec3<f32>>) -> f32 {\nvar _one: vec4<f32>;\nvar _p: vec3<f32>;\nvar _map: vec4<f32>;\nvar _inward: vec2<f32>;\nvar _inside: f32;\nvar _reach: f32;\nvar _from: vec2<f32>;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _first: f32;\nvar _k: i32;\nvar _off: vec2<f32>;\nvar _local: vec2<f32>;","var _local1: f32;\nvar _local2: f32;\nvar _over: f32;\nvar _open: f32;\nvar _k1: i32;\nvar _a: f32;\nvar _off1: vec2<f32>;\nvar _cell: vec2<f32>;\nvar _low: vec2<f32>;\nvar _part: vec2<f32>;\nvar _over1: vec4<f32>;","var _clear: vec4<f32>;","var _phi: bool;\nif ((unnamed_2.uWeather[1i][0u]) < 0f) {\nreturn 1f;\n}\nlet _e = (*_at);\n_one = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_p = ((vec3<f32>(dot(unnamed_2.uWeather[2i], _one), dot(unnamed_2.uWeather[3i], _one), dot(unnamed_2.uWeather[4i], _one)) * 0.5f) + vec3(0.5f));\n_map = unnamed_2.uWeather[1i];\n_inward = (vec2(0.5f) - abs((_p.xy - vec2(0.5f))));\n_inside = smoothstep(0f, 0.03f, min(_inward[0u], _inward[1u]));\nlet _e1 = (_inside <= 0f);\n_phi = _e1;\nif !(_e1) {\n_phi = (_p[2u] > 1f);\n}\nif _phi {\nreturn 1f;\n}\n_reach = (0.24f / _map[3u]);\nlet _e2 = _p;\n_param = ((*_at).xz * 2.1f);\nlet _e3 = fxNoise((&_param));\n_param1 = (((*_at).xz * 2.1f) + vec2(31f));\nlet _e4 = fxNoise((&_param1));\n_from = (_e2.xy + (((vec2<f32>(_e3, _e4) - vec2(0.5f)) * _reach) * 1.6f));\n_first = 0f;\n_k = 0i;\nloop {\nif (_k < 5i) {\nif (_k == 0i) {\n_local = vec2<f32>(0f, 0f);\n} else {\nif (_k < 3i) {\n_local1 = _reach;\n} else {\n_local1 = -(_reach);","}\nlet _e5 = _local1;\nif ((_k & 1i) == 0i) {\n_local2 = _reach;\n} else {\n_local2 = -(_reach);\n}\n_local = (vec2<f32>(_e5, _local2) * 0.8f);\n}\n_off = _local;\nlet _e6 = (_from + _off);\nlet _e7 = vec3<f32>(_e6.x, _e6.y, _map[0u]);\n_over = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e7.x, _e7.y), i32(_e7.z), 0f).x;\n_first = (_first + select(1f, 0f, (((_p[2u] - _over) * _map[2u]) > 0.14f)));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_k = (_k + 1i);\n}\n}\nif (_first < 0.5f) {\nreturn (1f - _inside);\n}\nif (_first > 4.5f) {\nreturn 1f;\n}\n_open = 0f;\n_k1 = 0i;\nloop {\nif (_k1 < 12i) {\n_a = (f32(_k1) * 2.399963f);\n_off1 = ((vec2<f32>(cos(_a), sin(_a)) * _reach) * sqrt(((f32(_k1) + 0.5f) / 12f)));\n_cell = (((_from + _off1) * _map[1u]) - vec2(0.5f));\n_low = floor(_cell);","_part = (_cell - _low);\nlet _e8 = ((_low + vec2<f32>(0.5f, 0.5f)) / vec2(_map[1u]));\nlet _e9 = vec3<f32>(_e8.x, _e8.y, _map[0u]);\nlet _e10 = ((_low + vec2<f32>(1.5f, 0.5f)) / vec2(_map[1u]));\nlet _e11 = vec3<f32>(_e10.x, _e10.y, _map[0u]);\nlet _e12 = ((_low + vec2<f32>(0.5f, 1.5f)) / vec2(_map[1u]));\nlet _e13 = vec3<f32>(_e12.x, _e12.y, _map[0u]);\nlet _e14 = ((_low + vec2<f32>(1.5f, 1.5f)) / vec2(_map[1u]));\nlet _e15 = vec3<f32>(_e14.x, _e14.y, _map[0u]);\n_over1 = vec4<f32>(textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e9.x, _e9.y), i32(_e9.z), 0f).x, textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e11.x, _e11.y), i32(_e11.z), 0f).x, textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e13.x, _e13.y), i32(_e13.z), 0f).x, textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e15.x, _e15.y), i32(_e15.z), 0f).x);\n_clear = (vec4(1f) - step(vec4<f32>(0.14f, 0.14f, 0.14f, 0.14f), ((vec4(_p[2u]) - _over1) * _map[2u])));","_open = (_open + (mix(mix(_clear[0u], _clear[1u], _part[0u]), mix(_clear[2u], _clear[3u], _part[0u]), _part[1u]) / 12f));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_k1 = (_k1 + 1i);\n}\n}\nreturn mix(1f, _open, _inside);\n}","var _ndl: f32;\nvar _surfaceN: vec3<f32>;\nvar _param86: vec3<f32>;\nvar _param87: vec3<f32>;\nvar _surfaceNdl: f32;\nvar _shadeNdl: f32;","var _shadeTolerance: f32;\nvar _sunShade: f32;\nvar _param88: f32;\nvar _param89: f32;\nvar _sunGlass: vec3<f32>;\nvar _param90: f32;\nvar _sunColor: vec3<f32>;","var _param91: vec3<f32>;","var _sunFacing: f32;\nvar _direct: f32;\nvar _ambient: vec3<f32>;\nvar _param92: vec3<f32>;\nvar _sunModelSpecular: vec3<f32>;\nvar _param93: vec3<f32>;\nvar _param94: f32;\nvar _param95: f32;","var _sunModelFacing: f32;\nvar _param96: vec3<f32>;\nvar _param97: f32;\nvar _param98: vec3<f32>;\nvar _param99: vec3<f32>;\nvar _param100: f32;","var _param101: vec3<f32>;","var _halfway: vec3<f32>;\nvar _specColor: vec3<f32>;\nvar _sunVoH: f32;\nvar _sunSpec: vec3<f32>;\nvar _param102: vec3<f32>;\nvar _param103: f32;","var _param104: f32;\nvar _sunNdh: f32;\nvar _sunLobe: f32;\nvar _local1: f32;\nvar _param105: f32;\nvar _param106: f32;\nvar _param107: f32;\nvar _param108: f32;\nvar _param109: f32;\nvar _param110: f32;\nvar _param111: f32;\nvar _param112: f32;\nvar _param113: f32;\nvar _param114: f32;","var _sunHighlight: vec3<f32>;","var _grainMix: f32;\nvar _param115: vec3<f32>;\nvar _param116: vec3<f32>;\nvar _polish: f32;","var _param117: f32;","var _param118: f32;","var _local2: vec3<f32>;\nvar _param119: vec3<f32>;\nvar _environment: vec3<f32>;","var _param120: vec3<f32>;","var _param121: vec3<f32>;","var _param122: vec3<f32>;\nvar _param123: f32;\nvar _param124: vec3<f32>;\nvar _param125: f32;\nvar _param126: f32;\nvar _param127: f32;","var _param128: f32;\nvar _param129: vec3<f32>;\nvar _param130: vec3<f32>;\nvar _param131: vec3<f32>;\nvar _param132: vec3<f32>;\nvar _param133: vec3<f32>;\nvar _param134: f32;","var _param135: vec3<f32>;\nvar _param136: vec3<f32>;\nvar _param137: f32;\nvar _param138: f32;\nvar _param139: f32;","var _param140: vec3<f32>;","var _clusterHalfW: f32;\nvar _clusterTileX: i32;\nvar _clusterTileY: i32;\nvar _clusterSlice: i32;\nvar _param141: i32;","var _areaDoors: vec2<f32>;\nvar _clusteredArea: bool;\nvar _areaTwoSided: f32;\nvar _param142: i32;\nvar _component: i32;\nvar _pair: u32;\nvar _local3: u32;\nvar _local4: u32;\nvar _local5: u32;\nvar _i: i32;\nvar _local6: u32;\nvar _record: i32;\nvar _rec0_: vec4<u32>;\nvar _param143: i32;\nvar _lightPos: vec3<f32>;\nvar _lightRadius: f32;\nvar _rec1_: vec4<u32>;\nvar _param144: i32;\nvar _lightColor: vec3<f32>;\nvar _sizeAndWeight: vec2<f32>;\nvar _lightSourceRadius: f32;\nvar _lightWeight: f32;\nvar _shadowSlot: i32;\nvar _lightDir: vec3<f32>;\nvar _lightCone: vec2<f32>;\nvar _iesProfile: f32;\nvar _iesAxis: vec3<f32>;\nvar _cookie: f32;","var _rec2_: vec4<u32>;\nvar _param145: i32;\nvar _rec3_: vec4<u32>;\nvar _param146: i32;\nvar _rec4_: vec4<u32>;\nvar _param147: i32;\nvar _rec5_: vec4<u32>;\nvar _param148: i32;\nvar _local7: i32;","var _seenCentre: vec3<f32>;\nvar _seenHalf: vec2<f32>;\nvar _param149: vec3<f32>;\nvar _param150: vec3<f32>;\nvar _param151: vec3<f32>;","var _param152: vec2<f32>;\nvar _param153: vec2<f32>;\nvar _areaForm: f32;\nvar _param154: vec3<f32>;\nvar _param155: vec3<f32>;\nvar _param156: vec3<f32>;\nvar _param157: vec3<f32>;\nvar _param158: vec2<f32>;\nvar _areaWindow: f32;","var _param159: vec3<f32>;","var _param160: vec3<f32>;\nvar _param161: vec3<f32>;\nvar _param162: vec2<f32>;\nvar _param163: vec3<f32>;\nvar _param164: f32;\nvar _param165: f32;","var _param166: vec3<f32>;\nvar _param167: vec3<f32>;\nvar _param168: vec3<f32>;\nvar _param169: f32;\nvar _param170: vec3<f32>;\nvar _param171: f32;\nvar _param172: bool;\nvar _param173: vec3<f32>;","var _param174: vec3<f32>;","var _param175: vec3<f32>;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local9: f32;\nvar _param176: vec3<f32>;\nvar _param177: f32;\nvar _param178: f32;\nvar _lampModelLight: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param179: vec3<f32>;\nvar _param180: f32;\nvar _param181: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local10: f32;\nvar _param182: f32;\nvar _param183: f32;","var _param184: f32;\nvar _param185: f32;\nvar _param186: f32;\nvar _param187: f32;\nvar _param188: f32;\nvar _param189: f32;\nvar _param190: f32;\nvar _param191: f32;\nvar _param192: f32;\nvar _param193: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param194: vec3<f32>;\nvar _param195: vec3<f32>;\nvar _param196: vec3<f32>;\nvar _param197: vec2<f32>;\nvar _param198: vec2<f32>;\nvar _signedForm: f32;\nvar _param199: vec3<f32>;\nvar _param200: vec3<f32>;\nvar _param201: vec3<f32>;\nvar _param202: vec3<f32>;\nvar _param203: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local11: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _param204: vec3<f32>;\nvar _param205: vec3<f32>;\nvar _param206: vec3<f32>;\nvar _param207: vec2<f32>;\nvar _param208: vec3<f32>;\nvar _param209: f32;\nvar _param210: f32;\nvar _param211: vec3<f32>;\nvar _param212: vec3<f32>;\nvar _param213: vec3<f32>;\nvar _param214: f32;\nvar _param215: vec3<f32>;\nvar _param216: f32;\nvar _param217: bool;\nvar _param218: vec3<f32>;\nvar _param219: vec3<f32>;","var _param220: vec3<f32>;\nvar _param221: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param222: vec3<f32>;\nvar _param223: vec3<f32>;\nvar _local12: vec3<f32>;","var _param224: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local13: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param225: vec3<f32>;\nvar _fxGlow: f32;\nvar _local14: f32;\nvar _param226: f32;","var _param227: vec2<f32>;\nvar _param228: vec3<f32>;","var _fog: f32;\nvar _away: f32;\nvar _taken: vec3<f32>;\nvar _param229: f32;\nvar _param230: f32;\nvar _param231: f32;","var _param232: f32;\nvar _param233: vec3<f32>;\nvar _param234: f32;\nvar _param235: vec3<f32>;\nvar _param236: f32;\nvar _glow: vec3<f32>;\nvar _param237: f32;\nvar _param238: f32;\nvar _param239: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local15: vec3<f32>;\nvar _param240: f32;","var _param241: f32;\nvar _param242: f32;\nvar _param243: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param244: vec3<f32>;\nvar _param245: vec3<f32>;\nvar _param246: vec2<f32>;\nvar _param247: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param248: vec3<f32>;\nvar _param249: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param250: vec3<f32>;","var _param251: vec3<f32>;\nvar _param252: vec3<f32>;","var _param253: f32;\nvar _param254: f32;\nvar _param255: f32;","let _e60 = modelAlbedoAlone();\nif _e60 {\nlet _e61 = _albedo;\noutColor = vec4<f32>(_e61.x, _e61.y, _e61.z, 1f);\nreturn;\n}\n_sunDot = dot(_n, unnamed_2.uDirectionalDir);\n_ndl = max(_sunDot, 0f);\n_surfaceN = normalize(vNormal_1);\nif _backFace {\n_surfaceN = -(_surfaceN);\n}\n_param86 = _surfaceN;\n_param87 = _side;\nlet _e62 = leantUp((&_param86), (&_param87));\n_surfaceN = _e62;\n_surfaceNdl = dot(_surfaceN, unnamed_2.uDirectionalDir);\n_shadeNdl = max(_surfaceNdl, 0f);\n_shadeTolerance = 0.14f;","_shadeNdl = 1f;\n_shadeTolerance = 0.03f;","_shadeNdl = 1f;","_param88 = _shadeNdl;\n_param89 = _shadeTolerance;\nlet _e63 = shadowFactor((&_param88), (&_param89));\n_sunShade = _e63;\n_param90 = max(_surfaceNdl, 0f);\nlet _e64 = sunGlassTint((&_param90));\n_sunGlass = _e64;","_sunColor = (unnamed_2.uDirectionalColor * _sunGlass);\n_sunShade = (_sunShade * vSkyDirect_1);","_param91 = unnamed_2.uDirectionalDir;\nlet _e65 = reliefSunShade((&_param91));\n_sunShade = (_sunShade * _e65);","_sunFacing = smoothstep(0f, 0.02f, _surfaceNdl);\n_direct = ((_ndl * _sunShade) * _sunFacing);\nif _seesBehind {\n_glassGlow = (_glassGlow + ((_sunColor * max(-(_surfaceNdl), 0f)) * _sunShade));\n}\n_ambient = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_n[1u] * 0.5f) + 0.5f)));\nif ((unnamed_1.uAmbientSH[6i][3u]) > 0.5f) {\n_param92 = _n;\nlet _e66 = ambientHarmonics((&_param92));\n_ambient = _e66;","}\n_phi9 = LAYERED;","let _e67 = layered();\n_phi9 = _e67;","if _phi9 {\nlet _e68 = layeredAmbient();\n_ambient = (_ambient * _e68);\n}","_sunModelSpecular = vec3<f32>(0f, 0f, 0f);\nif _modelled {\n_param93 = unnamed_2.uDirectionalDir;","_param94 = 0f;\n_param95 = 0f;\nmodelLight((&_param93), (&_param94), (&_param95));","_sunModelFacing = select(_sunFacing, 1f, _modelledBehind);\n_param96 = _ambient;\nlet _e69 = modelAmbient((&_param96));\nlet _e70 = _sunColor;\nlet _e71 = mDiffuse;\n_param97 = _sunShade;\nlet _e72 = modelShade((&_param97));\n_lit = (_e69 + (((_e70 * _e71) * _e72) * _sunModelFacing));\nlet _e73 = modelSunSpecular();\n_sunModelSpecular = (((_e73 * _sunColor) * _sunShade) * _sunModelFacing);\n} else {\n_lit = (_albedo * (_ambient + ((_sunColor * _direct) * (1f - _metal))));\n}\n_param98 = _n;\n_param99 = _albedo;\n_param100 = _metal;\nlet _e74 = modelBaked((&_param98), (&_param99), (&_param100));\n_lit = (_lit + _e74);","_param101 = (_sunColor * _sunShade);\nlet _e75 = weatherGlint((&_param101));\n_lit = (_lit + _e75);","_halfway = normalize((unnamed_2.uDirectionalDir + normalize((unnamed_2.uCameraPos - vWorldPos_1))));\n_specColor = mix(vec3(surfaceSpecular), _albedo, vec3(_metal));\n_sunVoH = max(dot(normalize((unnamed_2.uCameraPos - vWorldPos_1)), _halfway), 0f);\n_param102 = _specColor;\n_param103 = _sunVoH;\n_param104 = _metal;","let _e76 = highlightTint((&_param102), (&_param103), (&_param104));","_sunSpec = _e76;\n_sunNdh = max(dot(_n, _halfway), 0f);\nlet _e77 = physicalSpecular();\nif _e77 {\nlet _e78 = _n;\nlet _e79 = unnamed_2.uCameraPos;\nlet _e80 = vWorldPos_1;\n_param105 = _sunNdh;\n_param106 = _ndl;\n_param107 = dot(_e78, normalize((_e79 - _e80)));","_param108 = _surfaceRoughness;\n_param109 = 0f;\n_param110 = 1f;","let _e81 = physicalLobe((&_param105), (&_param106), (&_param107), (&_param108), (&_param109), (&_param110));\n_local1 = _e81;\n} else {\n_param111 = _sunNdh;\n_param112 = _surfaceRoughness;\nlet _e82 = specularLobe((&_param111), (&_param112));\n_param113 = _ndl;\n_param114 = _surfaceRoughness;\nlet _e83 = lobeShare((&_param113), (&_param114));\n_local1 = (_e82 * _e83);\n}\n_sunLobe = _local1;\n_sunHighlight = ((((_sunColor * _sunLobe) * _sunSpec) * _sunShade) * _sunFacing);\nif _modelled {\n_sunHighlight = _sunModelSpecular;\n}\n_lit = (_lit + (_sunHighlight * (1f - _metal)));\nlet _e84 = (vGrain_1 > 0f);\n_phi10 = _e84;\nif _e84 {\n_phi10 = (unnamed_1.uGrain > 0f);\n}\nif _phi10 {\n_param115 = (vWorldPos_1 * 26f);\nlet _e85 = grain_2((&_param115));\n_param116 = (vWorldPos_1 * 4.5f);\nlet _e86 = grain_2((&_param116));\n_grainMix = mix(_e85, _e86, 0.45f);\n_lit = (_lit * mix(1f, mix(0.94f, 1.06f, _grainMix), (unnamed_1.uGrain * vGrain_1)));\n}\n_polish = unnamed_1.uEnvironmentDials[1u];","_param117 = _polish;\nlet _e87 = reliefPolish((&_param117));\n_polish = _e87;","_param118 = _polish;\nlet _e88 = weatherPolish((&_param118));\n_polish = _e88;","let _e89 = (unnamed_1.uEnvironmentDials[1u] > 0f);\n_phi11 = _e89;\nif !(_e89) {\n_phi11 = (unnamed_1.uMaterialFlags[1u] != 0i);","}\nlet _e90 = (_phi11 || _modelled);\n_phi12 = _e90;\nif !(_e90) {\nlet _e91 = mirrored_3();\n_phi12 = _e91;\n}\nlet _e92 = _phi12;\n_phi13 = _e92;\nif !(_e92) {\nlet _e93 = reliefWaters();\n_phi13 = _e93;\n}\nlet _e94 = _phi13;\n_phi14 = _e94;\nif !(_e94) {\nlet _e95 = weatherWaters();\n_phi14 = _e95;\n}\nlet _e96 = _phi14;\n_phi15 = _e96;\nif _e96 {\nlet _e97 = modelReflects();\n_phi15 = _e97;\n}\nif _phi15 {\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\nlet _e98 = _toEye;\nif _modelled {\n_param119 = _n;\nlet _e99 = modelReflectNormal((&_param119));\n_local2 = _e99;\n} else {\n_local2 = _n;","}\n_mirrored = reflect(-(_e98), _local2);\n_environment = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));","_param120 = _environment;\n_param121 = _mirrored;\nlet _e100 = weatherSky((&_param120), (&_param121));\n_environment = _e100;","_param122 = _environment;\n_param123 = _weight;","_param124 = _n;\n_param125 = _ndv;\n_param126 = _surfaceRoughness;\n_param127 = _metal;\nlet _e101 = mirrorOver((&_param122), (&_param123), (&_param124), (&_param125), (&_param126), (&_param127));\n_environment = _param122;\n_weight = _param123;","_mirrorShare = _e101;","if _modelled {\n_param128 = _weight;\nlet _e102 = modelReflectance((&_param128));\n_weight = _e102;\n}\nif _modelled {\n_param129 = _environment;\nlet _e103 = modelEnvironment((&_param129));\n_environment = _e103;\n}\n_lit = mix(_lit, (_environment * mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal))), vec3(_weight));\n_reflectedTint = (mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal)) * _weight);\n_reflectedProbe = (_environment * _reflectedTint);\n_reflectedRoughness = _surfaceRoughness;\nif _modelled {\nlet _e104 = _sunColor;\nlet _e105 = _sunShade;\nlet _e106 = _sunFacing;\n_param130 = _ambient;\n_param131 = (_e104 * (_e105 * _e106));\nlet _e107 = modelOver((&_param130), (&_param131));\n_lit = (_lit + _e107);\n_param132 = _reflectedProbe;","_param134 = _reflectedRoughness;\nmodelReflected((&_param132), (&_param133), (&_param134));\n_reflectedProbe = _param132;\n_reflectedTint = _param133;\n_reflectedRoughness = _param134;\n}","let _e108 = reflectionAir();\n_param135 = _reflectedProbe;\n_param136 = _reflectedTint;\n_param137 = _reflectedRoughness;\n_param138 = _ormOcclusion;\n_param139 = _e108;\nreflectionSurfaceOut((&_param135), (&_param136), (&_param137), (&_param138), (&_param139));\nreturn;","_param140 = vWorldPos_1;\nlet _e109 = driftLightShare((&_param140));\n_driftShare = _e109;","if (unnamed_2.uClustered != 0i) {\nlet _e110 = vWorldPos_1;\n_clusterView = (unnamed_2.uView * vec4<f32>(_e110.x, _e110.y, _e110.z, 1f)).xyz;\n_clusterDepth = -(_clusterView[2u]);\n_clusterHalfH = (max(_clusterDepth, 0.0001f) * unnamed_2.uClusterFrustum[2u]);\n_clusterHalfW = (_clusterHalfH * unnamed_2.uClusterFrustum[3u]);\n_clusterTileX = clamp(i32(floor(((((_clusterView[0u] / _clusterHalfW) + 1f) * 0.5f) * 16f))), 0i, 15i);\n_clusterTileY = clamp(i32(floor(((((_clusterView[1u] / _clusterHalfH) + 1f) * 0.5f) * 9f))), 0i, 8i);\n_clusterSlice = 0i;\nif (_clusterDepth > unnamed_2.uClusterFrustum[0u]) {\n_clusterSlice = clamp(i32(floor(((log((_clusterDepth / unnamed_2.uClusterFrustum[0u])) / log((unnamed_2.uClusterFrustum[1u] / unnamed_2.uClusterFrustum[0u]))) * 24f))), 0i, 23i);\n}\n_clusterBaseTexel = (24576i + (((_clusterTileX + (_clusterTileY * 16i)) + ((_clusterSlice * 16i) * 9i)) * 64i));\n_param141 = _clusterBaseTexel;\nlet _e111 = clusterTexel((&_param141));\n_clusterLights = bitcast<i32>(_e111.x);\n_clusteredArm = true;\n}","_fixtureProfiles = (unnamed_2.uFixtureShape[0u] > 1f);\nlet _e112 = (unnamed_2.uFixtureShape[1u] > 1f);","_phi16 = _e112;\nif !(_e112) {\n_phi16 = (unnamed_2.uFixtureShape[2u] > 0f);\n}\n_fixtureShapes = _phi16;","if _clusteredArm {\nif (_slot >= _clusterLights) {\nbreak;\n}\nlet _e113 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi17 = _e113;\nif _e113 {\n_phi17 = (f32(_slot) >= unnamed_1.uCutout[2u]);\n}\nif _phi17 {\nbreak;\n}\nif ((_slot & 7i) == 0i) {\n_param142 = ((_clusterBaseTexel + 1i) + (_slot >> bitcast<u32>(3i)));\nlet _e114 = clusterTexel((&_param142));\n_packedIndices = _e114;\n}\n_component = ((_slot & 7i) >> bitcast<u32>(1i));\nif (_component == 0i) {\n_local3 = _packedIndices[0u];\n} else {\nif (_component == 1i) {\n_local4 = _packedIndices[1u];\n} else {\nif (_component == 2i) {\n_local5 = _packedIndices[2u];\n} else {\n_local5 = _packedIndices[3u];\n}\n_local4 = _local5;\n}\n_local3 = _local4;\n}\n_pair = _local3;\nif ((_slot & 1i) == 0i) {\n_local6 = (_pair & 65535u);\n} else {\n_local6 = (_pair >> bitcast<u32>(16u));\n}\n_i = bitcast<i32>(_local6);\n_record = (_i * 6i);\n_param143 = _record;\nlet _e115 = clusterTexel((&_param143));\n_rec0_ = _e115;","_lightPos = vec3<f32>(bitcast<f32>(_rec0_[0u]), bitcast<f32>(_rec0_[1u]), bitcast<f32>(_rec0_[2u]));\n_lightRadius = bitcast<f32>(_rec0_[3u]);","if (length((_lightPos - vWorldPos_1)) >= _lightRadius) {\ncontinue;\n}\n_param144 = (_record + 1i);","let _e116 = clusterTexel((&_param144));\n_rec1_ = _e116;\n_lightColor = vec3<f32>(bitcast<f32>(_rec1_[0u]), bitcast<f32>(_rec1_[1u]), bitcast<f32>(_rec1_[2u]));\n_sizeAndWeight = unpack2x16float(_rec1_[3u]);\n_lightSourceRadius = abs(_sizeAndWeight[0u]);\n_lightWeight = _sizeAndWeight[1u];\n_shadowSlot = -1i;\n_lightDir = vec3<f32>(0f, 0f, 0f);\n_lightCone = vec2<f32>(-1f, -2f);","if (unnamed_2.uClustered == 2i) {\nif ((_rec1_[3u] & 32768u) != 0u) {\n_param145 = (_record + 2i);","let _e117 = clusterTexel((&_param145));\n_rec2_ = _e117;","_param146 = (_record + 3i);\nlet _e118 = clusterTexel((&_param146));\n_rec3_ = _e118;","_param147 = (_record + 4i);\nlet _e119 = clusterTexel((&_param147));\n_rec4_ = _e119;\n_param148 = (_record + 5i);\nlet _e120 = clusterTexel((&_param148));\n_rec5_ = _e120;\nif _clusteredArea {\n_local7 = -1i;\n} else {\n_local7 = i32(bitcast<f32>(_rec2_[0u]));\n}\n_shadowSlot = _local7;\n_areaTwoSided = bitcast<f32>(_rec2_[0u]);\n_lightDir = vec3<f32>(bitcast<f32>(_rec2_[1u]), bitcast<f32>(_rec2_[2u]), bitcast<f32>(_rec2_[3u]));\n_lightCone = vec2<f32>(bitcast<f32>(_rec3_[0u]), bitcast<f32>(_rec3_[1u]));\n_iesProfile = bitcast<f32>(_rec3_[2u]);\n_cookie = bitcast<f32>(_rec3_[3u]);\n_iesAxis = vec3<f32>(bitcast<f32>(_rec4_[0u]), bitcast<f32>(_rec4_[1u]), bitcast<f32>(_rec4_[2u]));\n_lightChannels = bitcast<f32>(_rec4_[3u]);\n_lightExponent = bitcast<f32>(_rec5_[0u]);\n_areaDoors = vec2<f32>(bitcast<f32>(_rec5_[1u]), bitcast<f32>(_rec5_[2u]));\n}\n}","} else {\n_i = _slot;\nif ((_i >= unnamed_2.uLightCount) || (_i >= 16i)) {\nbreak;\n}\nlet _e121 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi18 = _e121;\nif _e121 {\n_phi18 = (f32(_i) >= unnamed_1.uCutout[2u]);","if _clusteredArea {\n_seenCentre = _lightPos;\n_seenHalf = _lightCone;\n_param149 = _seenCentre;\n_param150 = _lightDir;\n_param151 = _iesAxis;\n_param152 = _seenHalf;\n_param153 = _areaDoors;\nlet _e122 = areaBarnDoors((&_param149), (&_param150), (&_param151), (&_param152), (&_param153));\n_seenCentre = _param149;\n_seenHalf = _param152;\nif !(_e122) {","continue;\n}\n_param154 = _n;\n_param155 = _seenCentre;\n_param156 = _lightDir;\n_param157 = _iesAxis;\n_param158 = _seenHalf;\nlet _e123 = areaSignedForm((&_param154), (&_param155), (&_param156), (&_param157), (&_param158));\n_areaForm = _e123;\n_areaWindow = clamp((1f - pow((length((_lightPos - vWorldPos_1)) / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_areaForm = mix(max(0f, _areaForm), abs(_areaForm), _areaTwoSided);\nif (_areaForm > 0f) {\nlet _e124 = _lightColor;\nlet _e125 = _areaWindow;","let _e126 = _areaWindow;\n_param159 = _seenCentre;\n_param160 = _lightDir;\n_param161 = _iesAxis;\n_param162 = _seenHalf;\n_param163 = (_e124 * (_e125 * _e126));\n_param164 = _areaForm;\n_param165 = 1f;\n_param166 = vec3<f32>(1f, 1f, 1f);\n_param167 = _n;","_param168 = _albedo;","_param169 = _metal;\n_param170 = _specColor;","_param171 = _surfaceRoughness;\n_param172 = _modelled;\n_param173 = _lampOpen;\n_param174 = _lampShadowed;\nareaLightAdd((&_param159), (&_param160), (&_param161), (&_param162), (&_param163), (&_param164), (&_param165), (&_param166), (&_param167), (&_param168), (&_param169), (&_param170), (&_param171), (&_param172), (&_param173), (&_param174));\n_lampOpen = _param173;\n_lampShadowed = _param174;\n}\ncontinue;\n}","_param175 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e127 = reliefLampShade((&_param175));\n_shaded = (_shaded * _e127);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e128 = (_lightExponent > 0f);\n_phi19 = _e128;\nif !(_e128) {\n_phi19 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi19 {\n_local9 = _falloff;\n} else {\n_local9 = (_falloff * _falloff);\n}\n_shape = ((_local9 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param176 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param177 = _lightSourceRadius;\n_param178 = _dist;\nmodelLight((&_param176), (&_param177), (&_param178));","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e129 = _toEyeLamp;\nlet _e130 = _lampHalfway;\n_param179 = _specColor;\n_param180 = max(dot(_e129, _e130), 0f);\n_param181 = _metal;\nlet _e131 = highlightTint((&_param179), (&_param180), (&_param181));\n_lampSpec = _e131;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e132 = physicalSpecular();\nif _e132 {\nlet _e133 = _n;\nlet _e134 = _toEyeLamp;\n_param182 = _lampNdh;\n_param183 = _ndl1;\n_param184 = dot(_e133, _e134);\n_param185 = _surfaceRoughness;\n_param186 = _lightSourceRadius;\n_param187 = _dist;\nlet _e135 = physicalLobe((&_param182), (&_param183), (&_param184), (&_param185), (&_param186), (&_param187));\n_local10 = _e135;\n} else {\n_param188 = _lampNdh;\n_param189 = _surfaceRoughness;\n_param190 = _lightSourceRadius;\n_param191 = _dist;\nlet _e136 = sphereLobe((&_param188), (&_param189), (&_param190), (&_param191));\n_param192 = _ndl1;\n_param193 = _surfaceRoughness;","let _e137 = lobeShare((&_param192), (&_param193));","_local10 = (_e136 * _e137);\n}\n_lampLobe = _local10;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e138 = _a;","_param194 = _seenCentre1;\n_param195 = _right;\n_param196 = _up;\n_param197 = _seenHalf1;\n_param198 = unnamed_2.uAreaLightSize[_e138].zw;\nlet _e139 = areaBarnDoors((&_param194), (&_param195), (&_param196), (&_param197), (&_param198));","_seenCentre1 = _param194;\n_seenHalf1 = _param197;\nif !(_e139) {","continue;\n}\n_param199 = _n;\n_param200 = _seenCentre1;\n_param201 = _right;\n_param202 = _up;\n_param203 = _seenHalf1;\nlet _e140 = areaSignedForm((&_param199), (&_param200), (&_param201), (&_param202), (&_param203));\n_signedForm = _e140;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local11 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local11 = 0f;\n}\n_backForm = _local11;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e141 = _a;\n_param204 = _seenCentre1;\n_param205 = _right;\n_param206 = _up;\n_param207 = _seenHalf1;\n_param208 = unnamed_2.uAreaLightColor[_e141];\n_param209 = _form;\n_param210 = _areaOccl;\n_param211 = _areaGlass;\n_param212 = _n;\n_param213 = _albedo;\n_param214 = _metal;\n_param215 = _specColor;","_param216 = _surfaceRoughness;\n_param217 = _modelled;","_param218 = _lampOpen;\n_param219 = _lampShadowed;\nareaLightAdd((&_param204), (&_param205), (&_param206), (&_param207), (&_param208), (&_param209), (&_param210), (&_param211), (&_param212), (&_param213), (&_param214), (&_param215), (&_param216), (&_param217), (&_param218), (&_param219));\n_lampOpen = _param218;\n_lampShadowed = _param219;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e142 = _n;\n_param220 = vWorldPos_1;\n_param221 = -(_e142);\nlet _e143 = driftLightIrradiance((&_param220), (&_param221));\n_glassGlow = (_glassGlow + (_e143 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param222 = vWorldPos_1;\n_param223 = _n;\nlet _e144 = driftLightIrradiance((&_param222), (&_param223));\n_driftField = _e144;\nif _modelled {\n_param224 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e145 = modelIrradiance((&_param224));\n_local12 = _e145;\n} else {\n_local12 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local12);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local13 = _albedo;\n} else {\n_local13 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local13;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param225 = _surfaceAt;\nlet _e146 = emissiveTexel((&_param225));\n_emissiveMapped = (_e146 * unnamed_1.uEmissiveScale);","let _e147 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e147);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param226 = _surfaceAt[2u];\nlet _e148 = fxEmission((&_param226));","_local14 = _e148;\n} else {\n_local14 = 1f;\n}\n_fxGlow = _local14;","_param227 = _surfaceAt.xy;\n_param228 = _n;","let _e149 = overlayGlow((&_param227), (&_param228));\n_lit = (_lit + _e149);","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_away = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param229 = _away;\n_param230 = vWorldPos_1[1u];\nlet _e150 = waterTint((&_param229), (&_param230));\n_taken = _e150;\n_lit = (_lit * _taken);\n_diffuseAlone = (_diffuseAlone * _taken);\n_param231 = _away;\n_param232 = vWorldPos_1[1u];\nlet _e151 = mediumFog((&_param231), (&_param232));\n_fog = _e151;\n}\nlet _e152 = modelDiffuseAlone();\nif _e152 {\n_param233 = (_diffuseAlone * _ormOcclusion);\n_param234 = _fog;\nlet _e153 = modelDiffuseOut((&_param233), (&_param234));","_param235 = _e153;\n_param236 = 65504f;\nlet _e154 = heldLight((&_param235), (&_param236));\nlet _e155 = skinProfileCode();\noutColor = vec4<f32>(_e154.x, _e154.y, _e154.z, _e155);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e156 = vWorldPos_1;\nlet _e157 = unnamed_2.uCameraPos;\n_param237 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param238 = vWorldPos_1[1u];\n_param239 = normalize((_e156 - _e157));\nlet _e158 = mediumGlow((&_param237), (&_param238), (&_param239));\n_glow = _e158;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local15 = (_lit * (1f - _fog));\n} else {\nlet _e159 = _lit;\n_param240 = distance(vWorldPos_1, unnamed_2.uCameraPos);","_param241 = vWorldPos_1[1u];\nlet _e160 = upTo((&_param240), (&_param241));\n_param242 = _e160;\nlet _e161 = mediumColorAt((&_param242));\n_local15 = (mix(_e159, _e161, vec3(_fog)) + _glow);\n}\n_param243 = _local15;\nlet _e162 = applyOutputTransform((&_param243));\n_shaded1 = _e162;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e163 = (unnamed_1.uLightingEnabled == 0i);\n_phi20 = _e163;\nif _e163 {\n_phi20 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi20 {\n_param244 = _refractN;\n_param245 = _surfaceAt;\n_param246 = _frameAt;\n_param247 = _frameTangents;","let _e164 = normalMapped((&_param244), (&_param245), (&_param246), (&_param247));","_refractN = _e164;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e165 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e165[0].xyz, _e165[1].xyz, _e165[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param248 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param249 = 65504f;\nlet _e166 = heldLight((&_param248), (&_param249));\n_behind = _e166;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e167 = _shaded1;\nlet _e168 = _seen;\nlet _e169 = unnamed_1.uGlassTint;\nlet _e170 = _glassTransmission;\nlet _e171 = _fresnel1;\n_param250 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e172 = applyOutputTransform((&_param250));","_shaded1 = (mix(_e167, (_e168 * _e169.xyz), vec3((_e170 * (1f - _e171)))) + _e172);\n} else {\n_shaded1 = _seen;\n}\n}","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e173 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e173.x, _e173.y, _e173.z, (_alpha * _w));\nreturn;\n}","_param251 = _reflectedProbe;\n_param252 = _reflectedTint;\n_param253 = _reflectedRoughness;\n_param254 = _ormOcclusion;\n_param255 = _fog;\nreflectionSurfaceOut((&_param251), (&_param252), (&_param253), (&_param254), (&_param255));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e174 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e174.x, _e174.y, _e174.z, 1f);\nreturn;\n}\nlet _e175 = _shaded1;","outColor = vec4<f32>(_e175.x, _e175.y, _e175.z, _alpha);\nreturn;\n}","@fragment \nfn main(@builtin(position) gl_FragCoord: vec4<f32>, @location(2) vWorldPos: vec3<f32>, @location(5) vLightPos: vec4<f32>, @location(0) vNormal: vec3<f32>, @location(7) @interpolate(perspective, centroid) vEmissiveColor: vec3<f32>, @location(11) vTangent: vec4<f32>, @location(12) @interpolate(perspective, centroid) vSkyDirect: f32, @location(14) @interpolate(perspective, centroid) vThickness: f32, @location(6) vUv: vec3<f32>, @location(15) @interpolate(flat) vHasTangents: i32, @location(9) vGrain: f32, @location(10) vRelief: f32, @location(1) @interpolate(perspective, centroid) vColor: vec3<f32>, @location(4) @interpolate(perspective, centroid) vSpecular: f32, @location(13) @interpolate(perspective, centroid) vAlpha: f32, @location(8) @interpolate(perspective, centroid) vRoughness: f32, @location(3) @interpolate(perspective, centroid) vEmissive: f32) -> FragmentOutput {","gl_FragCoord_1 = gl_FragCoord;\nvWorldPos_1 = vWorldPos;\nvLightPos_1 = vLightPos;\nvNormal_1 = vNormal;\nvEmissiveColor_1 = vEmissiveColor;\nvTangent_1 = vTangent;\nvSkyDirect_1 = vSkyDirect;\nvThickness_1 = vThickness;\nvUv_1 = vUv;\nvHasTangents_1 = vHasTangents;\nvGrain_1 = vGrain;\nvRelief_1 = vRelief;\nvColor_1 = vColor;\nvSpecular_1 = vSpecular;\nvAlpha_1 = vAlpha;\nvRoughness_1 = vRoughness;\nvEmissive_1 = vEmissive;\nmain_1();\nreturn FragmentOutput(outReflectedProbe, outReflectedTint, outColor);\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowLimits: vec2<f32>,\n    uSunLayers: i32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","@id(0) override GLASS_SHADOWS: bool = true;\n@id(5) override MOVING_SUN: bool = true;\n@id(6) override MODEL_ANISOTROPIC: bool = false;\n@id(7) override MODEL_HAIR: bool = false;\n@id(8) override MODEL_SKIN: bool = false;\n@id(9) override MODEL_EYE: bool = false;\n@id(15) override MODEL_FINISH: bool = false;\n@id(11) override SKIN_DIFFUSE: bool = false;\n@id(12) override SKIN_ALBEDO: bool = false;\n@id(14) override PHYSICAL_SPECULAR: bool = true;\n@id(10) override SKIN_SCREEN: bool = false;\n@id(13) override MODEL_LIGHTMAP: bool = false;\n@id(22) override LAYER_LOOKS: bool = true;\n@id(20) override WORLD_UVS: bool = true;\n@id(32) override SURFACE_RELIEF: bool = true;\n@id(33) override SURFACE_MIRROR: bool = true;\n@id(34) override WEATHER: bool = true;\n@id(21) override LAYERED: bool = true;\n@id(16) override MODEL_CUSTOM: bool = false;\n@id(24) override EMISSIVE_FLOW: bool = true;\n@id(27) override SURFACE_CUTS: bool = true;\n@id(3) override SURFACE_EFFECTS: bool = true;\n@id(17) override SURFACE_OVERLAY: bool = true;\n@id(28) override SURFACE_GLASS: bool = true;\n@id(23) override SURFACE_DETAIL: bool = true;\n@id(29) override SURFACE_EXTRAS: bool = true;\n@id(25) override IRIDESCENT_OVERLAY: bool = true;\n@id(26) override BASE_DECALS: bool = true;\n@id(18) override REFLECTION_SURFACE: bool = false;\n@id(4) override DRIFT_LIGHT: bool = true;\n@id(30) override LAMPS: bool = true;\n@id(1) override CLUSTERED_LIGHTS: bool = true;\n@id(2) override LIGHT_FIXTURES: bool = true;\n@id(31) override LAMP_KINDS: bool = true;\n@id(19) override REFLECTION_MAPS: bool = true;","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(48) \nvar uClusterTable_t: texture_2d<u32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(52) \nvar uPointGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_tint_s: sampler;\n@group(0) @binding(51) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(44) \nvar uSunShadows_t: texture_2d_array<f32>;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uSunGlassTints_t: texture_2d_array<f32>;\nvar<private> vNormal_1: vec3<f32>;\n@group(0) @binding(54) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(55) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(53) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxOpen: f32;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(56) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(57) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(49) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(50) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> wxSnow: f32;\nvar<private> wxLevel: f32;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","var _shadowRead: i32;\nvar _layer: i32;\nvar _local10: i32;\nvar _staticGlass: vec3<f32>;\nvar _liveGlass: vec3<f32>;\nvar _param175: f32;\nvar _param176: vec3<f32>;\nvar _param177: f32;\nvar _param178: f32;\nvar _param179: f32;\nvar _param180: f32;\nvar _param181: vec3<f32>;\nvar _param182: f32;\nvar _param183: f32;","var _param184: f32;\nvar _liveOccl: f32;\nvar _liveWeight: f32;\nvar _liveLayer: i32;\nvar _local11: i32;\nvar _param185: f32;\nvar _param186: vec3<f32>;","var _param187: f32;\nvar _param188: f32;\nvar _param189: f32;\nvar _param190: f32;\nvar _param191: vec3<f32>;\nvar _param192: f32;\nvar _param193: f32;\nvar _param194: f32;","var _param195: vec3<f32>;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local12: f32;\nvar _param196: vec3<f32>;\nvar _param197: f32;\nvar _param198: f32;\nvar _lampModelLight: vec3<f32>;\nvar _param199: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param200: vec3<f32>;\nvar _param201: f32;\nvar _param202: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local13: f32;","var _param203: f32;\nvar _param204: f32;\nvar _param205: f32;\nvar _param206: f32;\nvar _param207: f32;\nvar _param208: f32;\nvar _param209: f32;\nvar _param210: f32;\nvar _param211: f32;\nvar _param212: f32;\nvar _param213: f32;\nvar _param214: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param215: vec3<f32>;\nvar _param216: vec3<f32>;\nvar _param217: vec3<f32>;\nvar _param218: vec2<f32>;\nvar _param219: vec2<f32>;\nvar _signedForm: f32;\nvar _param220: vec3<f32>;\nvar _param221: vec3<f32>;\nvar _param222: vec3<f32>;\nvar _param223: vec3<f32>;\nvar _param224: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local14: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _areaCentreVec: vec3<f32>;\nvar _areaCentreDist: f32;\nvar _areaCentreNdl: f32;\nvar _local15: f32;\nvar _areaGrazing: f32;\nvar _areaNormalOffset: f32;\nvar _areaShadowFrom: vec3<f32>;\nvar _areaLayer: i32;\nvar _param225: f32;\nvar _param226: vec3<f32>;\nvar _param227: f32;\nvar _param228: f32;\nvar _param229: vec3<f32>;\nvar _param230: vec3<f32>;","var _param231: vec2<f32>;\nvar _param232: f32;\nvar _param233: vec3<f32>;\nvar _param234: f32;\nvar _param235: f32;","var _param236: vec3<f32>;\nvar _param237: vec3<f32>;\nvar _param238: vec2<f32>;\nvar _areaLiveLayer: i32;\nvar _param239: f32;\nvar _param240: vec3<f32>;\nvar _param241: f32;\nvar _param242: f32;\nvar _param243: vec3<f32>;\nvar _param244: vec3<f32>;\nvar _param245: vec2<f32>;\nvar _param246: f32;\nvar _param247: vec3<f32>;\nvar _param248: f32;","var _param249: f32;\nvar _param250: vec3<f32>;\nvar _param251: vec3<f32>;\nvar _param252: vec2<f32>;\nvar _param253: vec3<f32>;\nvar _param254: vec3<f32>;\nvar _param255: vec3<f32>;\nvar _param256: vec2<f32>;\nvar _param257: vec3<f32>;\nvar _param258: f32;\nvar _param259: f32;\nvar _param260: vec3<f32>;\nvar _param261: vec3<f32>;\nvar _param262: vec3<f32>;\nvar _param263: f32;\nvar _param264: vec3<f32>;\nvar _param265: f32;\nvar _param266: bool;\nvar _param267: vec3<f32>;","var _param268: vec3<f32>;","var _param269: vec3<f32>;\nvar _param270: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param271: vec3<f32>;\nvar _param272: vec3<f32>;\nvar _local16: vec3<f32>;\nvar _param273: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local17: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param274: vec3<f32>;","var _fxGlow: f32;\nvar _local18: f32;\nvar _param275: f32;","var _param276: vec2<f32>;\nvar _param277: vec3<f32>;","var _fog: f32;\nvar _away: f32;\nvar _taken: vec3<f32>;\nvar _param278: f32;\nvar _param279: f32;\nvar _param280: f32;","var _param281: f32;\nvar _param282: vec3<f32>;\nvar _param283: f32;\nvar _param284: vec3<f32>;\nvar _param285: f32;\nvar _glow: vec3<f32>;\nvar _param286: f32;\nvar _param287: f32;\nvar _param288: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local19: vec3<f32>;\nvar _param289: f32;\nvar _param290: f32;\nvar _param291: f32;\nvar _param292: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param293: vec3<f32>;\nvar _param294: vec3<f32>;\nvar _param295: vec2<f32>;\nvar _param296: i32;","var _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param297: vec3<f32>;\nvar _param298: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param299: vec3<f32>;","var _param300: vec3<f32>;\nvar _param301: vec3<f32>;\nvar _param302: f32;\nvar _param303: f32;\nvar _param304: f32;","if (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif ((unnamed_2.uLightFalloff & 1i) == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local8 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local8 = 0f;\n}\n_backNdl = _local8;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_lampsLit = (_lampsLit + 1i);\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_grazing = (1f - _ndl1);\n_normalOffset = ((((0.06f + (_dist * 0.05f)) * _grazing) * _grazing) + 0.02f);\nlet _e127 = vWorldPos_1;\nif ((_thin > 0f) && (_ndl1 <= 0f)) {\n_local9 = -(_n);\n} else {\n_local9 = _n;\n}\n_receiverPoint = (_e127 + (_local9 * _normalOffset));","if ((_layer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e128 = _receiverPoint;\nlet _e129 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e130 = _shadowRead;\nlet _e131 = _shadowRead;\nlet _e132 = _shadowRead;\n_param175 = f32(_layer);\n_param176 = (_e128 - _e129.xyz);\n_param177 = (unnamed_2.uPointShadowProjection[_e130][3u]);\n_param178 = (unnamed_2.uPointShadowNear[_e131][0u]);","_param179 = (unnamed_2.uPointShadowSize[_e132][0u]);\nlet _e133 = pointGlassTint((&_param175), (&_param176), (&_param177), (&_param178), (&_param179));\n_staticGlass = _e133;\nlet _e134 = _receiverPoint;\nlet _e135 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e136 = _shadowRead;\nlet _e137 = _shadowRead;\nlet _e138 = _shadowRead;\n_param180 = f32(_layer);","_param181 = (_e134 - _e135.xyz);\n_param182 = (unnamed_2.uPointShadowProjection[_e136][3u]);\n_param183 = (unnamed_2.uPointShadowNear[_e137][0u]);","_param184 = (unnamed_2.uPointShadowSize[_e138][0u]);\nlet _e139 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param180), (&_param181), (&_param182), (&_param183), (&_param184));\n_occl = mix(1f, _e139, (unnamed_2.uPointShadowWeight[_shadowRead][0u]));\n}\n_liveOccl = 1f;\n_liveWeight = 0f;\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local11 = (unnamed_2.uLivePointShadowLayer[_shadowRead][0u]);\n} else {\n_local11 = -1i;\n}\n_liveLayer = _local11;\nif ((_liveLayer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e140 = _receiverPoint;\nlet _e141 = unnamed_2.uLivePointShadowProjection[_shadowRead];","let _e142 = _shadowRead;\nlet _e143 = _shadowRead;\nlet _e144 = _shadowRead;\n_param185 = f32(_liveLayer);\n_param186 = (_e140 - _e141.xyz);\n_param187 = (unnamed_2.uLivePointShadowProjection[_e142][3u]);\n_param188 = (unnamed_2.uLivePointShadowNear[_e143][0u]);\n_param189 = (unnamed_2.uLivePointShadowSize[_e144][0u]);\nlet _e145 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param185), (&_param186), (&_param187), (&_param188), (&_param189));\n_liveOccl = _e145;\n_liveWeight = (unnamed_2.uLivePointShadowWeight[_shadowRead][0u]);\nlet _e146 = _receiverPoint;\nlet _e147 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e148 = _shadowRead;\nlet _e149 = _shadowRead;\nlet _e150 = _shadowRead;\n_param190 = f32(_liveLayer);\n_param191 = (_e146 - _e147.xyz);\n_param192 = (unnamed_2.uLivePointShadowProjection[_e148][3u]);\n_param193 = (unnamed_2.uLivePointShadowNear[_e149][0u]);\n_param194 = (unnamed_2.uLivePointShadowSize[_e150][0u]);\nlet _e151 = pointGlassTint((&_param190), (&_param191), (&_param192), (&_param193), (&_param194));","_liveGlass = _e151;\n}\n_occl = (_occl * mix(1f, _liveOccl, _liveWeight));\n_lampGlass = (mix(vec3<f32>(1f, 1f, 1f), _staticGlass, vec3((unnamed_2.uPointShadowWeight[_shadowRead][0u]))) * mix(vec3<f32>(1f, 1f, 1f), _liveGlass, vec3(_liveWeight)));\n_shaded = mix(1f, _occl, _shadowWeight);","_param195 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e152 = reliefLampShade((&_param195));\n_shaded = (_shaded * _e152);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e153 = (_lightExponent > 0f);\n_phi19 = _e153;\nif !(_e153) {","_phi19 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi19 {\n_local12 = _falloff;\n} else {\n_local12 = (_falloff * _falloff);\n}\n_shape = ((_local12 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param196 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param197 = _lightSourceRadius;\n_param198 = _dist;\nmodelLight((&_param196), (&_param197), (&_param198));","_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e154 = mDiffuse;\n_param199 = _shaded;\nlet _e155 = modelShade((&_param199));\n_lampShadowed = (_lampShadowed + ((((_e154 * _e155) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e156 = _toEyeLamp;\nlet _e157 = _lampHalfway;","_param200 = _specColor;\n_param201 = max(dot(_e156, _e157), 0f);\n_param202 = _metal;\nlet _e158 = highlightTint((&_param200), (&_param201), (&_param202));\n_lampSpec = _e158;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e159 = physicalSpecular();","if _e159 {\nlet _e160 = _n;\nlet _e161 = _toEyeLamp;\n_param203 = _lampNdh;\n_param204 = _ndl1;\n_param205 = dot(_e160, _e161);\n_param206 = _surfaceRoughness;\n_param207 = _lightSourceRadius;\n_param208 = _dist;\nlet _e162 = physicalLobe((&_param203), (&_param204), (&_param205), (&_param206), (&_param207), (&_param208));\n_local13 = _e162;\n} else {\n_param209 = _lampNdh;\n_param210 = _surfaceRoughness;\n_param211 = _lightSourceRadius;\n_param212 = _dist;\nlet _e163 = sphereLobe((&_param209), (&_param210), (&_param211), (&_param212));\n_param213 = _ndl1;\n_param214 = _surfaceRoughness;\nlet _e164 = lobeShare((&_param213), (&_param214));\n_local13 = (_e163 * _e164);\n}\n_lampLobe = _local13;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e165 = _a;\n_param215 = _seenCentre1;\n_param216 = _right;\n_param217 = _up;\n_param218 = _seenHalf1;\n_param219 = unnamed_2.uAreaLightSize[_e165].zw;\nlet _e166 = areaBarnDoors((&_param215), (&_param216), (&_param217), (&_param218), (&_param219));\n_seenCentre1 = _param215;\n_seenHalf1 = _param218;\nif !(_e166) {\ncontinue;\n}\n_param220 = _n;\n_param221 = _seenCentre1;\n_param222 = _right;\n_param223 = _up;\n_param224 = _seenHalf1;\nlet _e167 = areaSignedForm((&_param220), (&_param221), (&_param222), (&_param223), (&_param224));\n_signedForm = _e167;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local14 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local14 = 0f;\n}\n_backForm = _local14;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_areaCentreVec = (_centre - vWorldPos_1);\n_areaCentreDist = length(_areaCentreVec);","_local15 = max(dot(_n, (_areaCentreVec / vec3(_areaCentreDist))), 0f);\n} else {\n_local15 = 0f;\n}\n_areaCentreNdl = _local15;\n_areaGrazing = (1f - _areaCentreNdl);\n_areaNormalOffset = ((((0.06f + (_areaCentreDist * 0.05f)) * _areaGrazing) * _areaGrazing) + 0.02f);\n_areaShadowFrom = ((vWorldPos_1 + (_n * _areaNormalOffset)) - _centre);\n_areaLayer = (unnamed_2.uAreaShadowLayer[_a][0u]);\nif (_areaLayer >= 0i) {\nlet _e168 = _a;\nlet _e169 = _a;\n_param225 = f32(_areaLayer);\n_param226 = _areaShadowFrom;\n_param227 = (unnamed_2.uAreaShadowFar[_e168][0u]);\n_param228 = (unnamed_2.uAreaShadowNear[_e169][0u]);\n_param229 = _right;\n_param230 = _up;\n_param231 = _halfSize;\nlet _e170 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param225), (&_param226), (&_param227), (&_param228), (&_param229), (&_param230), (&_param231));\n_areaOccl = mix(1f, _e170, (unnamed_2.uAreaShadowWeight[_a][0u]));\nlet _e171 = _a;\nlet _e172 = _a;\n_param232 = f32(_areaLayer);\n_param233 = _areaShadowFrom;\n_param234 = (unnamed_2.uAreaShadowFar[_e171][0u]);\n_param235 = (unnamed_2.uAreaShadowNear[_e172][0u]);","_param236 = _right;\n_param237 = _up;\n_param238 = _halfSize;\nlet _e173 = areaGlassTint((&_param232), (&_param233), (&_param234), (&_param235), (&_param236), (&_param237), (&_param238));\n_areaGlass = mix(vec3<f32>(1f, 1f, 1f), _e173, vec3((unnamed_2.uAreaShadowWeight[_a][0u])));","}\n_areaLiveLayer = (unnamed_2.uLiveAreaShadowLayer[_a][0u]);\nif (_areaLiveLayer >= 0i) {\nlet _e174 = _a;\nlet _e175 = _a;\n_param239 = f32(_areaLiveLayer);\n_param240 = _areaShadowFrom;\n_param241 = (unnamed_2.uLiveAreaShadowFar[_e174][0u]);\n_param242 = (unnamed_2.uLiveAreaShadowNear[_e175][0u]);\n_param243 = _right;\n_param244 = _up;\n_param245 = _halfSize;\nlet _e176 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param239), (&_param240), (&_param241), (&_param242), (&_param243), (&_param244), (&_param245));\n_areaOccl = (_areaOccl * mix(1f, _e176, (unnamed_2.uLiveAreaShadowWeight[_a][0u])));\nlet _e177 = _a;\nlet _e178 = _a;\n_param246 = f32(_areaLiveLayer);\n_param247 = _areaShadowFrom;\n_param248 = (unnamed_2.uLiveAreaShadowFar[_e177][0u]);\n_param249 = (unnamed_2.uLiveAreaShadowNear[_e178][0u]);\n_param250 = _right;\n_param251 = _up;\n_param252 = _halfSize;\nlet _e179 = areaGlassTint((&_param246), (&_param247), (&_param248), (&_param249), (&_param250), (&_param251), (&_param252));\n_areaGlass = (_areaGlass * mix(vec3<f32>(1f, 1f, 1f), _e179, vec3((unnamed_2.uLiveAreaShadowWeight[_a][0u]))));\n}\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e180 = _a;\n_param253 = _seenCentre1;\n_param254 = _right;\n_param255 = _up;\n_param256 = _seenHalf1;\n_param257 = unnamed_2.uAreaLightColor[_e180];\n_param258 = _form;\n_param259 = _areaOccl;\n_param260 = _areaGlass;\n_param261 = _n;\n_param262 = _albedo;\n_param263 = _metal;\n_param264 = _specColor;\n_param265 = _surfaceRoughness;\n_param266 = _modelled;\n_param267 = _lampOpen;\n_param268 = _lampShadowed;\nareaLightAdd((&_param253), (&_param254), (&_param255), (&_param256), (&_param257), (&_param258), (&_param259), (&_param260), (&_param261), (&_param262), (&_param263), (&_param264), (&_param265), (&_param266), (&_param267), (&_param268));\n_lampOpen = _param267;\n_lampShadowed = _param268;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e181 = _n;\n_param269 = vWorldPos_1;\n_param270 = -(_e181);\nlet _e182 = driftLightIrradiance((&_param269), (&_param270));\n_glassGlow = (_glassGlow + (_e182 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param271 = vWorldPos_1;\n_param272 = _n;\nlet _e183 = driftLightIrradiance((&_param271), (&_param272));\n_driftField = _e183;\nif _modelled {\n_param273 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e184 = modelIrradiance((&_param273));\n_local16 = _e184;\n} else {\n_local16 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local16);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local17 = _albedo;\n} else {\n_local17 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local17;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param274 = _surfaceAt;\nlet _e185 = emissiveTexel((&_param274));\n_emissiveMapped = (_e185 * unnamed_1.uEmissiveScale);","let _e186 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e186);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param275 = _surfaceAt[2u];\nlet _e187 = fxEmission((&_param275));\n_local18 = _e187;\n} else {\n_local18 = 1f;\n}\n_fxGlow = _local18;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param276 = _surfaceAt.xy;\n_param277 = _n;\nlet _e188 = overlayGlow((&_param276), (&_param277));","_lit = (_lit + _e188);","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_away = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param278 = _away;\n_param279 = vWorldPos_1[1u];\nlet _e189 = waterTint((&_param278), (&_param279));","_taken = _e189;\n_lit = (_lit * _taken);\n_diffuseAlone = (_diffuseAlone * _taken);\n_param280 = _away;","_param281 = vWorldPos_1[1u];\nlet _e190 = mediumFog((&_param280), (&_param281));\n_fog = _e190;\n}\nlet _e191 = modelDiffuseAlone();\nif _e191 {\n_param282 = (_diffuseAlone * _ormOcclusion);\n_param283 = _fog;\nlet _e192 = modelDiffuseOut((&_param282), (&_param283));\n_param284 = _e192;\n_param285 = 65504f;\nlet _e193 = heldLight((&_param284), (&_param285));\nlet _e194 = skinProfileCode();\noutColor = vec4<f32>(_e193.x, _e193.y, _e193.z, _e194);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e195 = vWorldPos_1;\nlet _e196 = unnamed_2.uCameraPos;\n_param286 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param287 = vWorldPos_1[1u];\n_param288 = normalize((_e195 - _e196));\nlet _e197 = mediumGlow((&_param286), (&_param287), (&_param288));\n_glow = _e197;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local19 = (_lit * (1f - _fog));\n} else {\nlet _e198 = _lit;\n_param289 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param290 = vWorldPos_1[1u];\nlet _e199 = upTo((&_param289), (&_param290));\n_param291 = _e199;\nlet _e200 = mediumColorAt((&_param291));\n_local19 = (mix(_e198, _e200, vec3(_fog)) + _glow);\n}\n_param292 = _local19;\nlet _e201 = applyOutputTransform((&_param292));\n_shaded1 = _e201;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e202 = (unnamed_1.uLightingEnabled == 0i);\n_phi20 = _e202;\nif _e202 {\n_phi20 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi20 {\n_param293 = _refractN;\n_param294 = _surfaceAt;\n_param295 = _frameAt;\n_param296 = _frameTangents;\nlet _e203 = normalMapped((&_param293), (&_param294), (&_param295), (&_param296));\n_refractN = _e203;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e204 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e204[0].xyz, _e204[1].xyz, _e204[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param297 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param298 = 65504f;\nlet _e205 = heldLight((&_param297), (&_param298));\n_behind = _e205;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e206 = _shaded1;\nlet _e207 = _seen;\nlet _e208 = unnamed_1.uGlassTint;\nlet _e209 = _glassTransmission;\nlet _e210 = _fresnel1;\n_param299 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e211 = applyOutputTransform((&_param299));\n_shaded1 = (mix(_e206, (_e207 * _e208.xyz), vec3((_e209 * (1f - _e210)))) + _e211);\n} else {\n_shaded1 = _seen;\n}\n}","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e212 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e212.x, _e212.y, _e212.z, (_alpha * _w));\nreturn;\n}","_param300 = _reflectedProbe;\n_param301 = _reflectedTint;\n_param302 = _reflectedRoughness;\n_param303 = _ormOcclusion;\n_param304 = _fog;\nreflectionSurfaceOut((&_param300), (&_param301), (&_param302), (&_param303), (&_param304));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e213 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e213.x, _e213.y, _e213.z, 1f);","return;\n}\nlet _e214 = _shaded1;\noutColor = vec4<f32>(_e214.x, _e214.y, _e214.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(46) \nvar uClusterTable_t: texture_2d<u32>;\n@group(0) @binding(44) \nvar uEnvironment_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uEnvironment_s: sampler;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\n@group(0) @binding(51) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(52) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(50) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxOpen: f32;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(53) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(54) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(48) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(49) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> wxSnow: f32;\nvar<private> wxLevel: f32;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;\n@group(0) @binding(47) \nvar uShared_shadow_s: sampler;","fn octInsetUv(_d: ptr<function, vec3<f32>>, _edge: ptr<function, f32>) -> vec2<f32> {\nvar _param: vec3<f32>;\n_param = (*_d);\nlet _e = octEncode((&_param));\nreturn (((_e * ((*_edge) - 2f)) + vec2(1f)) / vec2((*_edge)));\n}","fn probeCoord(_dir: ptr<function, vec3<f32>>, _level: ptr<function, f32>, _layer: ptr<function, f32>) -> vec3<f32> {\nvar _levelEdge: f32;","var _param: vec3<f32>;\nvar _param1: f32;\n_levelEdge = max((unnamed_2.uEnvironmentEdge / exp2((*_level))), 4f);\n_param = (*_dir);\n_param1 = _levelEdge;","let _e = octInsetUv((&_param), (&_param1));\nreturn vec3<f32>(_e.x, _e.y, (*_layer));\n}","fn probeRadiance(_dir: ptr<function, vec3<f32>>, _lod: ptr<function, f32>, _layerIndex: ptr<function, f32>) -> vec3<f32> {\nvar _layer: f32;\nvar _lo: f32;\nvar _hi: f32;\nvar _coarse: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _fine: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: f32;\nvar _param5: f32;\n_layer = ((*_layerIndex) + unnamed_2.uProbeGridSets[1u]);\n_lo = clamp(floor((*_lod)), 0f, unnamed_2.uEnvironmentMaxLod);\n_hi = min((_lo + 1f), unnamed_2.uEnvironmentMaxLod);\n_param = (*_dir);\n_param1 = _hi;\n_param2 = _layer;\nlet _e = probeCoord((&_param), (&_param1), (&_param2));","_coarse = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e.x, _e.y), i32(_e.z), _hi).xyz;\n_param3 = (*_dir);\n_param4 = _lo;\n_param5 = _layer;\nlet _e1 = probeCoord((&_param3), (&_param4), (&_param5));\n_fine = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), _lo).xyz;\nreturn mix(_fine, _coarse, vec3(clamp(((*_lod) - _lo), 0f, 1f)));\n}","fn probeLayer(_index: ptr<function, vec3<f32>>) -> f32 {\nvar _top: vec3<f32>;\nvar _held: vec3<f32>;\n_top = max((unnamed_2.uProbeGridCounts - vec3(1f)), vec3<f32>(0f, 0f, 0f));\n_held = clamp((*_index), vec3<f32>(0f, 0f, 0f), _top);\nreturn (_held[0u] + (unnamed_2.uProbeGridCounts[0u] * (_held[1u] + (unnamed_2.uProbeGridCounts[1u] * _held[2u]))));\n}","fn probeCell(_worldPos: ptr<function, vec3<f32>>, _base: ptr<function, vec3<f32>>, _frac: ptr<function, vec3<f32>>) {\nvar _top: vec3<f32>;\nvar _local: vec3<f32>;\n_top = max((unnamed_2.uProbeGridCounts - vec3(1f)), vec3<f32>(0f, 0f, 0f));\n_local = clamp((((*_worldPos) - unnamed_2.uProbeGridOrigin) * unnamed_2.uProbeGridInvSpacing), vec3<f32>(0f, 0f, 0f), _top);\n(*_base) = min(floor(_local), max((_top - vec3(1f)), vec3<f32>(0f, 0f, 0f)));\n(*_frac) = (_local - (*_base));\n(*_frac) = ((*_frac) * step(vec3<f32>(1.5f, 1.5f, 1.5f), unnamed_2.uProbeGridCounts));","fn gridRadiance(_dir: ptr<function, vec3<f32>>, _lod: ptr<function, f32>, _worldPos: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _base: vec3<f32>;\nvar _frac: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _between: vec3<f32>;","var _nearest: vec3<f32>;\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\nvar _t: f32;\nvar _near: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: vec3<f32>;","var _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _phi: bool;\n_param = (*_worldPos);\nprobeCell((&_param), (&_param1), (&_param2));\n_base = _param1;\n_frac = _param2;\n_between = min(_frac, (vec3(1f) - _frac));\n_nearest = (_base + step(vec3<f32>(0.5f, 0.5f, 0.5f), _frac));\n_low = _nearest;\n_high = _nearest;\n_t = 0f;\nlet _e = (_between[0u] >= _between[1u]);\n_phi = _e;\nif _e {\n_phi = (_between[0u] >= _between[2u]);\n}\nif _phi {\n_low[0u] = _base[0u];\n_high[0u] = (_base[0u] + 1f);\n_t = _frac[0u];\n} else {\nif (_between[1u] >= _between[2u]) {\n_low[1u] = _base[1u];\n_high[1u] = (_base[1u] + 1f);\n_t = _frac[1u];\n} else {\n_low[2u] = _base[2u];\n_high[2u] = (_base[2u] + 1f);\n_t = _frac[2u];\n}\n}\n_param3 = _low;\nlet _e1 = probeLayer((&_param3));\n_param4 = (*_dir);\n_param5 = (*_lod);\n_param6 = _e1;\nlet _e2 = probeRadiance((&_param4), (&_param5), (&_param6));","_near = _e2;\nif (_t <= 0f) {\nreturn _near;\n}\nlet _e3 = _near;","_param7 = _high;\nlet _e4 = probeLayer((&_param7));","_param8 = (*_dir);","_param9 = (*_lod);\n_param10 = _e4;\nlet _e5 = probeRadiance((&_param8), (&_param9), (&_param10));\nreturn mix(_e3, _e5, vec3(_t));\n}","var _swingRad: f32;\nvar _boxLod: f32;\nvar _lobeRough: f32;\nvar _lod: f32;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _seen: vec4<f32>;","var _param3: vec3<f32>;\nvar _param4: f32;\nvar _dfg: vec2<f32>;\nvar _param5: f32;\nvar _param6: f32;\n_mirrored = reflect(-(mToEye), fCoatNormal);\nfRoom = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));\n_swingRad = max(length(fwidth(_mirrored)), 0.000001f);\n_boxLod = max((fCoatRoughness * unnamed_2.uEnvironmentMaxLod), log2(max(((_swingRad * unnamed_2.uEnvironmentEdge) * 0.6366f), 1f)));\n_lobeRough = min(1f, sqrt(((fCoatRoughness * fCoatRoughness) + (0.25f * min(_swingRad, 1f)))));\n_lod = clamp(mix(_boxLod, (_lobeRough * unnamed_2.uEnvironmentMaxLod), unnamed_1.uEnvironmentDials[0u]), 0f, unnamed_2.uEnvironmentMaxLod);\nlet _e = fRoom;\n_param = _mirrored;\n_param1 = _lod;\n_param2 = vWorldPos_1;\nlet _e1 = gridRadiance((&_param), (&_param1), (&_param2));\nfRoom = mix(_e, _e1, vec3(unnamed_2.uEnvironmentEnabled));\n_param3 = fCoatNormal;\n_param4 = fCoatRoughness;","let _e2 = mirrorSeen((&_param3), (&_param4));","_seen = _e2;\nfRoom = mix(fRoom, _seen.xyz, vec3(_seen[3u]));\n_param5 = max(dot(fCoatNormal, mToEye), 0f);\n_param6 = fCoatRoughness;\nlet _e3 = envBrdfApprox((&_param5), (&_param6));\n_dfg = _e3;\nfRoomShare = (fCoat * ((0.04f * _dfg[0u]) + _dfg[1u]));\nreturn (((fRoom * fRoomShare) + (fSheenAround * (*_ambient))) + (mOver * (*_sun)));\n}","fn probeGridOutside(_n: ptr<function, vec3<f32>>, _worldPos: ptr<function, vec3<f32>>) -> f32 {\nvar _top: vec3<f32>;\nvar _local: vec3<f32>;\nvar _beyond: vec3<f32>;\nvar _distanceM: f32;\n_top = max((unnamed_2.uProbeGridCounts - vec3(1f)), vec3<f32>(0f, 0f, 0f));\n_local = (((*_worldPos) - unnamed_2.uProbeGridOrigin) * unnamed_2.uProbeGridInvSpacing);\n_beyond = ((_local - clamp(_local, vec3<f32>(0f, 0f, 0f), _top)) / max(unnamed_2.uProbeGridInvSpacing, vec3<f32>(0.000001f, 0.000001f, 0.000001f)));\n_beyond = (_beyond * step(vec3<f32>(1.5f, 1.5f, 1.5f), unnamed_2.uProbeGridCounts));\n_distanceM = length(_beyond);\nif (_distanceM <= 0f) {\nreturn 0f;","}\nreturn (smoothstep(1f, 2.5f, _distanceM) * smoothstep(0f, 0.5f, dot((*_n), (_beyond / vec3(_distanceM)))));\n}","fn probeLayerCount() -> f32 {\nreturn ((unnamed_2.uProbeGridCounts[0u] * unnamed_2.uProbeGridCounts[1u]) * unnamed_2.uProbeGridCounts[2u]);\n}","fn probeVisible(_fromProbe: ptr<function, vec3<f32>>, _distanceM: ptr<function, f32>, _layer: ptr<function, f32>) -> f32 {\nvar _moments: vec2<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _variance: f32;\nvar _beyond: f32;\nvar _chebyshev: f32;\n_param = (*_fromProbe);\n_param1 = unnamed_2.uEnvironmentEdge;\nlet _e = octInsetUv((&_param), (&_param1));\nlet _e1 = (*_layer);\nlet _e2 = probeLayerCount();\nlet _e3 = vec3<f32>(_e.x, _e.y, (_e1 + _e2));\n_moments = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), 0f).xy;\nif ((*_distanceM) <= _moments[0u]) {\nreturn 1f;\n}\n_variance = max(abs(((_moments[0u] * _moments[0u]) - _moments[1u])), 0.02f);\n_beyond = ((*_distanceM) - _moments[0u]);\n_chebyshev = (_variance / (_variance + (_beyond * _beyond)));","return pow(_chebyshev, 3f);\n}","fn probeIrradiance(_dir: ptr<function, vec3<f32>>, _layer: ptr<function, f32>) -> vec3<f32> {\nvar _level: f32;\nvar _last: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _newest: vec3<f32>;","var _param3: vec3<f32>;\nvar _param4: f32;\nvar _param5: f32;\n_level = unnamed_2.uEnvironmentIrradianceLevel;\nlet _e = (*_layer);\nlet _e1 = unnamed_2.uProbeGridSets[0u];\n_param = (*_dir);\n_param1 = _level;\n_param2 = (_e + _e1);\nlet _e2 = probeCoord((&_param), (&_param1), (&_param2));\n_last = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z), _level).xyz;\nif (unnamed_2.uProbeGridSets[2u] <= 0f) {\nreturn _last;\n}\nlet _e3 = (*_layer);\nlet _e4 = unnamed_2.uProbeGridSets[1u];\n_param3 = (*_dir);\n_param4 = _level;","_param5 = (_e3 + _e4);\nlet _e5 = probeCoord((&_param3), (&_param4), (&_param5));\n_newest = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z), _level).xyz;\nreturn mix(_last, _newest, vec3(unnamed_2.uProbeGridSets[2u]));\n}","fn gridIrradiance(_dir: ptr<function, vec3<f32>>, _worldPos: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _base: vec3<f32>;\nvar _frac: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _sum: vec3<f32>;\nvar _total: f32;\nvar _nearestDistance: f32;\nvar _nearestColour: vec3<f32>;\nvar _c: i32;\nvar _corner: vec3<f32>;\nvar _axisWeight: vec3<f32>;\nvar _weight: f32;\nvar _layer: f32;\nvar _param3: vec3<f32>;\nvar _colour: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _kept: f32;\nvar _fromProbe: vec3<f32>;\nvar _distanceM: f32;\nvar _seen: f32;\nvar _local: f32;\nvar _param6: vec3<f32>;\nvar _param7: f32;\nvar _param8: f32;\nvar _local1: vec3<f32>;\n_param = (*_worldPos);\nprobeCell((&_param), (&_param1), (&_param2));\n_base = _param1;\n_frac = _param2;\n_sum = vec3<f32>(0f, 0f, 0f);\n_total = 0f;\n_nearestDistance = 1000000000000000000000000000000f;\n_nearestColour = vec3<f32>(0f, 0f, 0f);\n_c = 0i;","loop {\nif (_c < 8i) {\n_corner = vec3<f32>(f32((_c & 1i)), f32(((_c >> bitcast<u32>(1i)) & 1i)), f32(((_c >> bitcast<u32>(2i)) & 1i)));\n_axisWeight = mix((vec3(1f) - _frac), _frac, _corner);\n_weight = ((_axisWeight[0u] * _axisWeight[1u]) * _axisWeight[2u]);\nif (_weight <= 0f) {\ncontinue;\n}\n_param3 = (_base + _corner);\nlet _e = probeLayer((&_param3));","_layer = _e;\n_param4 = (*_dir);\n_param5 = _layer;\nlet _e1 = probeIrradiance((&_param4), (&_param5));\n_colour = _e1;\n_kept = _weight;\nif (unnamed_2.uProbeVisibilityEnabled > 0.5f) {\n_fromProbe = ((*_worldPos) - (unnamed_2.uProbeGridOrigin + ((_base + _corner) / unnamed_2.uProbeGridInvSpacing)));\n_distanceM = length(_fromProbe);\nif (_distanceM > 0f) {\n_param6 = (_fromProbe / vec3(_distanceM));\n_param7 = _distanceM;\n_param8 = _layer;\nlet _e2 = probeVisible((&_param6), (&_param7), (&_param8));\n_local = _e2;\n} else {\n_local = 1f;\n}\n_seen = _local;\n_kept = (_weight * _seen);\n_kept = select(_kept, 0f, (_kept < 0.01f));\nif (_distanceM < _nearestDistance) {\n_nearestDistance = _distanceM;\n_nearestColour = _colour;\n}\n}\n_sum = (_sum + (_colour * _kept));\n_total = (_total + _kept);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_c = (_c + 1i);\n}\n}\nif (unnamed_2.uProbeVisibilityEnabled <= 0.5f) {\nreturn _sum;\n}\nif (_total > 0f) {\n_local1 = (_sum / vec3(_total));\n} else {\n_local1 = _nearestColour;\n}\nreturn _local1;\n}","var _sunFacing: f32;\nvar _direct: f32;\nvar _ambient: vec3<f32>;\nvar _irradiance: vec3<f32>;","var _param89: vec3<f32>;\nvar _param90: vec3<f32>;\nvar _param91: vec3<f32>;\nvar _param92: vec3<f32>;\nvar _param93: vec3<f32>;\nvar _sunModelSpecular: vec3<f32>;\nvar _param94: vec3<f32>;","var _param95: f32;","var _param96: f32;\nvar _sunModelFacing: f32;\nvar _param97: vec3<f32>;\nvar _param98: f32;\nvar _param99: vec3<f32>;\nvar _param100: vec3<f32>;\nvar _param101: f32;","var _param102: vec3<f32>;","var _halfway: vec3<f32>;\nvar _specColor: vec3<f32>;\nvar _sunVoH: f32;\nvar _sunSpec: vec3<f32>;\nvar _param103: vec3<f32>;\nvar _param104: f32;\nvar _param105: f32;\nvar _sunNdh: f32;\nvar _sunLobe: f32;\nvar _local1: f32;\nvar _param106: f32;\nvar _param107: f32;\nvar _param108: f32;\nvar _param109: f32;\nvar _param110: f32;\nvar _param111: f32;\nvar _param112: f32;\nvar _param113: f32;\nvar _param114: f32;","var _param115: f32;\nvar _sunHighlight: vec3<f32>;","var _grainMix: f32;\nvar _param116: vec3<f32>;\nvar _param117: vec3<f32>;\nvar _polish: f32;","var _param119: f32;","var _local2: vec3<f32>;\nvar _param120: vec3<f32>;","var _environment: vec3<f32>;","var _param121: vec3<f32>;\nvar _param122: vec3<f32>;","var _faceTexels: f32;\nvar _swingRad: f32;\nvar _boxLod: f32;\nvar _footprintRough: f32;\nvar _lobeRough: f32;\nvar _envLod: f32;\nvar _room: vec3<f32>;\nvar _param123: vec3<f32>;\nvar _param124: f32;\nvar _param125: vec3<f32>;\nvar _span: f32;\nvar _rough: f32;\nvar _facing: f32;\nvar _f0: f32;\nvar _fresnel: f32;","var _reflectAmount: f32;\nvar _ndv: f32;\nvar _dfg: vec2<f32>;\nvar _param126: f32;\nvar _param127: f32;\nvar _integrated: f32;","var _param128: f32;\nvar _param129: vec2<f32>;\nvar _weight: f32;\nvar _mirrorShare: f32;","var _param130: vec3<f32>;\nvar _param131: f32;\nvar _param132: vec3<f32>;\nvar _param133: f32;\nvar _param134: f32;\nvar _param135: f32;","var _param136: f32;\nvar _param137: vec3<f32>;\nvar _param138: vec3<f32>;\nvar _param139: vec3<f32>;\nvar _param140: vec3<f32>;\nvar _param141: vec3<f32>;\nvar _param142: f32;","var _param143: vec3<f32>;\nvar _param144: vec3<f32>;\nvar _param145: f32;\nvar _param146: f32;\nvar _param147: f32;","var _param148: vec3<f32>;","var _clusterHalfW: f32;\nvar _clusterTileX: i32;\nvar _clusterTileY: i32;\nvar _clusterSlice: i32;\nvar _param149: i32;","var _areaDoors: vec2<f32>;\nvar _clusteredArea: bool;\nvar _areaTwoSided: f32;\nvar _param150: i32;\nvar _component: i32;\nvar _pair: u32;\nvar _local3: u32;\nvar _local4: u32;\nvar _local5: u32;\nvar _i: i32;\nvar _local6: u32;\nvar _record: i32;\nvar _rec0_: vec4<u32>;\nvar _param151: i32;\nvar _lightPos: vec3<f32>;\nvar _lightRadius: f32;\nvar _rec1_: vec4<u32>;\nvar _param152: i32;\nvar _lightColor: vec3<f32>;\nvar _sizeAndWeight: vec2<f32>;\nvar _lightSourceRadius: f32;\nvar _lightWeight: f32;\nvar _shadowSlot: i32;\nvar _lightDir: vec3<f32>;\nvar _lightCone: vec2<f32>;\nvar _iesProfile: f32;\nvar _iesAxis: vec3<f32>;\nvar _cookie: f32;","var _rec2_: vec4<u32>;\nvar _param153: i32;\nvar _rec3_: vec4<u32>;\nvar _param154: i32;\nvar _rec4_: vec4<u32>;\nvar _param155: i32;","var _rec5_: vec4<u32>;\nvar _param156: i32;\nvar _local7: i32;","var _seenCentre: vec3<f32>;\nvar _seenHalf: vec2<f32>;\nvar _param157: vec3<f32>;\nvar _param158: vec3<f32>;\nvar _param159: vec3<f32>;","var _param160: vec2<f32>;\nvar _param161: vec2<f32>;\nvar _areaForm: f32;\nvar _param162: vec3<f32>;\nvar _param163: vec3<f32>;\nvar _param164: vec3<f32>;\nvar _param165: vec3<f32>;\nvar _param166: vec2<f32>;\nvar _areaWindow: f32;","var _param167: vec3<f32>;\nvar _param168: vec3<f32>;\nvar _param169: vec3<f32>;\nvar _param170: vec2<f32>;\nvar _param171: vec3<f32>;\nvar _param172: f32;\nvar _param173: f32;\nvar _param174: vec3<f32>;\nvar _param175: vec3<f32>;\nvar _param176: vec3<f32>;\nvar _param177: f32;\nvar _param178: vec3<f32>;\nvar _param179: f32;\nvar _param180: bool;\nvar _param181: vec3<f32>;\nvar _param182: vec3<f32>;","var _param183: vec3<f32>;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local9: f32;\nvar _param184: vec3<f32>;\nvar _param185: f32;\nvar _param186: f32;\nvar _lampModelLight: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param187: vec3<f32>;\nvar _param188: f32;\nvar _param189: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local10: f32;\nvar _param190: f32;\nvar _param191: f32;\nvar _param192: f32;\nvar _param193: f32;\nvar _param194: f32;","var _param195: f32;\nvar _param196: f32;\nvar _param197: f32;\nvar _param198: f32;\nvar _param199: f32;\nvar _param200: f32;\nvar _param201: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param202: vec3<f32>;\nvar _param203: vec3<f32>;\nvar _param204: vec3<f32>;\nvar _param205: vec2<f32>;\nvar _param206: vec2<f32>;\nvar _signedForm: f32;\nvar _param207: vec3<f32>;\nvar _param208: vec3<f32>;\nvar _param209: vec3<f32>;\nvar _param210: vec3<f32>;\nvar _param211: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local11: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _param212: vec3<f32>;\nvar _param213: vec3<f32>;\nvar _param214: vec3<f32>;\nvar _param215: vec2<f32>;\nvar _param216: vec3<f32>;\nvar _param217: f32;","var _param218: f32;\nvar _param219: vec3<f32>;\nvar _param220: vec3<f32>;\nvar _param221: vec3<f32>;\nvar _param222: f32;\nvar _param223: vec3<f32>;\nvar _param224: f32;\nvar _param225: bool;\nvar _param226: vec3<f32>;\nvar _param227: vec3<f32>;","var _param228: vec3<f32>;\nvar _param229: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param230: vec3<f32>;","var _param231: vec3<f32>;\nvar _local12: vec3<f32>;","var _param232: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local13: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param233: vec3<f32>;\nvar _fxGlow: f32;\nvar _local14: f32;\nvar _param234: f32;","var _param235: vec2<f32>;","var _param236: vec3<f32>;","var _fog: f32;\nvar _away: f32;\nvar _taken: vec3<f32>;\nvar _param237: f32;\nvar _param238: f32;\nvar _param239: f32;\nvar _param240: f32;","var _param241: vec3<f32>;\nvar _param242: f32;\nvar _param243: vec3<f32>;\nvar _param244: f32;\nvar _glow: vec3<f32>;\nvar _param245: f32;\nvar _param246: f32;\nvar _param247: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local15: vec3<f32>;\nvar _param248: f32;","var _param249: f32;\nvar _param250: f32;\nvar _param251: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param252: vec3<f32>;","var _param253: vec3<f32>;\nvar _param254: vec2<f32>;\nvar _param255: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param256: vec3<f32>;","var _param257: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param258: vec3<f32>;","var _param259: vec3<f32>;\nvar _param260: vec3<f32>;\nvar _param261: f32;\nvar _param262: f32;","var _param263: f32;","_sunFacing = smoothstep(0f, 0.02f, _surfaceNdl);\n_direct = ((_ndl * _sunShade) * _sunFacing);\nif _seesBehind {\n_glassGlow = (_glassGlow + ((_sunColor * max(-(_surfaceNdl), 0f)) * _sunShade));\n}\n_ambient = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_n[1u] * 0.5f) + 0.5f)));\n_param89 = _n;\n_param90 = vWorldPos_1;\nlet _e64 = gridIrradiance((&_param89), (&_param90));\n_irradiance = _e64;\nlet _e65 = _irradiance;","let _e66 = _ambient;\n_param91 = _surfaceN;\n_param92 = vWorldPos_1;\nlet _e67 = probeGridOutside((&_param91), (&_param92));","_irradiance = mix(_e65, _e66, vec3(_e67));\n_ambient = mix(_ambient, _irradiance, vec3((unnamed_2.uProbeGridAmbient * unnamed_2.uEnvironmentEnabled)));\nif ((unnamed_1.uAmbientSH[6i][3u]) > 0.5f) {\n_param93 = _n;\nlet _e68 = ambientHarmonics((&_param93));\n_ambient = _e68;\n}\n_phi9 = LAYERED;","let _e69 = layered();\n_phi9 = _e69;","if _phi9 {\nlet _e70 = layeredAmbient();\n_ambient = (_ambient * _e70);\n}","_sunModelSpecular = vec3<f32>(0f, 0f, 0f);\nif _modelled {\n_param94 = unnamed_2.uDirectionalDir;\n_param95 = 0f;\n_param96 = 0f;\nmodelLight((&_param94), (&_param95), (&_param96));\n_sunModelFacing = select(_sunFacing, 1f, _modelledBehind);\n_param97 = _ambient;","let _e71 = modelAmbient((&_param97));\nlet _e72 = _sunColor;\nlet _e73 = mDiffuse;\n_param98 = _sunShade;\nlet _e74 = modelShade((&_param98));\n_lit = (_e71 + (((_e72 * _e73) * _e74) * _sunModelFacing));","let _e75 = modelSunSpecular();\n_sunModelSpecular = (((_e75 * _sunColor) * _sunShade) * _sunModelFacing);\n} else {\n_lit = (_albedo * (_ambient + ((_sunColor * _direct) * (1f - _metal))));\n}\n_param99 = _n;","_param100 = _albedo;\n_param101 = _metal;\nlet _e76 = modelBaked((&_param99), (&_param100), (&_param101));","_lit = (_lit + _e76);","_param102 = (_sunColor * _sunShade);\nlet _e77 = weatherGlint((&_param102));\n_lit = (_lit + _e77);","_halfway = normalize((unnamed_2.uDirectionalDir + normalize((unnamed_2.uCameraPos - vWorldPos_1))));\n_specColor = mix(vec3(surfaceSpecular), _albedo, vec3(_metal));\n_sunVoH = max(dot(normalize((unnamed_2.uCameraPos - vWorldPos_1)), _halfway), 0f);\n_param103 = _specColor;\n_param104 = _sunVoH;\n_param105 = _metal;\nlet _e78 = highlightTint((&_param103), (&_param104), (&_param105));\n_sunSpec = _e78;\n_sunNdh = max(dot(_n, _halfway), 0f);\nlet _e79 = physicalSpecular();\nif _e79 {\nlet _e80 = _n;\nlet _e81 = unnamed_2.uCameraPos;\nlet _e82 = vWorldPos_1;","_param106 = _sunNdh;\n_param107 = _ndl;\n_param108 = dot(_e80, normalize((_e81 - _e82)));\n_param109 = _surfaceRoughness;\n_param110 = 0f;\n_param111 = 1f;\nlet _e83 = physicalLobe((&_param106), (&_param107), (&_param108), (&_param109), (&_param110), (&_param111));\n_local1 = _e83;\n} else {\n_param112 = _sunNdh;\n_param113 = _surfaceRoughness;\nlet _e84 = specularLobe((&_param112), (&_param113));\n_param114 = _ndl;\n_param115 = _surfaceRoughness;\nlet _e85 = lobeShare((&_param114), (&_param115));\n_local1 = (_e84 * _e85);","}\n_sunLobe = _local1;\n_sunHighlight = ((((_sunColor * _sunLobe) * _sunSpec) * _sunShade) * _sunFacing);\nif _modelled {\n_sunHighlight = _sunModelSpecular;\n}\n_lit = (_lit + (_sunHighlight * (1f - _metal)));\nlet _e86 = (vGrain_1 > 0f);\n_phi10 = _e86;\nif _e86 {\n_phi10 = (unnamed_1.uGrain > 0f);\n}\nif _phi10 {\n_param116 = (vWorldPos_1 * 26f);\nlet _e87 = grain_2((&_param116));\n_param117 = (vWorldPos_1 * 4.5f);\nlet _e88 = grain_2((&_param117));\n_grainMix = mix(_e87, _e88, 0.45f);\n_lit = (_lit * mix(1f, mix(0.94f, 1.06f, _grainMix), (unnamed_1.uGrain * vGrain_1)));\n}\n_polish = unnamed_1.uEnvironmentDials[1u];","_param118 = _polish;\nlet _e89 = reliefPolish((&_param118));\n_polish = _e89;","_param119 = _polish;\nlet _e90 = weatherPolish((&_param119));\n_polish = _e90;","let _e91 = (unnamed_1.uEnvironmentDials[1u] > 0f);\n_phi11 = _e91;\nif !(_e91) {\n_phi11 = (unnamed_1.uMaterialFlags[1u] != 0i);","}\nlet _e92 = (_phi11 || _modelled);\n_phi12 = _e92;\nif !(_e92) {\nlet _e93 = mirrored_3();\n_phi12 = _e93;\n}\nlet _e94 = _phi12;\n_phi13 = _e94;\nif !(_e94) {\nlet _e95 = reliefWaters();","_phi13 = _e95;\n}\nlet _e96 = _phi13;\n_phi14 = _e96;\nif !(_e96) {\nlet _e97 = weatherWaters();\n_phi14 = _e97;\n}\nlet _e98 = _phi14;\n_phi15 = _e98;\nif _e98 {\nlet _e99 = modelReflects();\n_phi15 = _e99;\n}\nif _phi15 {\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\nlet _e100 = _toEye;","if _modelled {\n_param120 = _n;\nlet _e101 = modelReflectNormal((&_param120));\n_local2 = _e101;\n} else {\n_local2 = _n;","}\n_mirrored = reflect(-(_e100), _local2);\n_environment = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));","_param121 = _environment;\n_param122 = _mirrored;\nlet _e102 = weatherSky((&_param121), (&_param122));\n_environment = _e102;","_faceTexels = unnamed_2.uEnvironmentEdge;\n_swingRad = max(length(fwidth(_mirrored)), 0.000001f);\n_boxLod = max((_surfaceRoughness * unnamed_2.uEnvironmentMaxLod), log2(max(((_swingRad * _faceTexels) * 0.6366f), 1f)));\n_footprintRough = (0.5f * sqrt(min(_swingRad, 1f)));\n_lobeRough = min(1f, sqrt(((_surfaceRoughness * _surfaceRoughness) + (_footprintRough * _footprintRough))));\n_envLod = clamp(mix(_boxLod, (_lobeRough * unnamed_2.uEnvironmentMaxLod), unnamed_1.uEnvironmentDials[0u]), 0f, unnamed_2.uEnvironmentMaxLod);\n_param123 = _mirrored;\n_param124 = _envLod;\n_param125 = vWorldPos_1;\nlet _e103 = gridRadiance((&_param123), (&_param124), (&_param125));\n_room = _e103;\n_environment = mix(_environment, _room, vec3(unnamed_2.uEnvironmentEnabled));\n_environment = (_environment * mix(1f, unnamed_1.uEnvironmentDials[2u], _metal));\nif (unnamed_1.uEnvironmentMixing[0u] != 0f) {\n_span = max((unnamed_1.uEnvironmentMixing[2u] - unnamed_1.uEnvironmentMixing[1u]), 0.0001f);\n_rough = clamp(((_surfaceRoughness - unnamed_1.uEnvironmentMixing[1u]) / _span), 0f, 1f);\n_environment = (_environment * (1f + (((unnamed_1.uEnvironmentMixing[0u] * _rough) * _rough) * (3f - (2f * _rough)))));\n}\n_facing = (1f - max(dot(_n, _toEye), 0f));\n_f0 = mix(0.04f, 1f, _metal);\n_fresnel = mix(_f0, 1f, ((((_facing * _facing) * _facing) * _facing) * _facing));\n_reflectAmount = max((_polish * (1f - _surfaceRoughness)), _metal);\n_ndv = (1f - _facing);\n_param126 = _ndv;\n_param127 = _surfaceRoughness;\nlet _e104 = envBrdfApprox((&_param126), (&_param127));\n_dfg = _e104;\n_param128 = _f0;\n_param129 = _dfg;\nlet _e105 = envSpecularEnergy((&_param128), (&_param129));\n_integrated = clamp((_e105 * max(_polish, _metal)), 0f, 1f);\n_weight = mix(clamp((_fresnel * _reflectAmount), 0f, 1f), _integrated, (unnamed_2.uEnvironmentEnabled * unnamed_1.uEnvironmentDials[0u]));\n_mirrorShare = 0f;","_param130 = _environment;\n_param131 = _weight;\n_param132 = _n;\n_param133 = _ndv;\n_param134 = _surfaceRoughness;\n_param135 = _metal;\nlet _e106 = mirrorOver((&_param130), (&_param131), (&_param132), (&_param133), (&_param134), (&_param135));\n_environment = _param130;\n_weight = _param131;\n_mirrorShare = _e106;","if _modelled {\n_param136 = _weight;\nlet _e107 = modelReflectance((&_param136));\n_weight = _e107;","}\nif _modelled {\n_param137 = _environment;\nlet _e108 = modelEnvironment((&_param137));\n_environment = _e108;\n}\n_lit = mix(_lit, (_environment * mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal))), vec3(_weight));\n_reflectedTint = (mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal)) * _weight);\n_reflectedProbe = (_environment * _reflectedTint);\n_reflectedRoughness = _surfaceRoughness;\nif _modelled {\nlet _e109 = _sunColor;\nlet _e110 = _sunShade;\nlet _e111 = _sunFacing;\n_param138 = _ambient;\n_param139 = (_e109 * (_e110 * _e111));\nlet _e112 = modelOver((&_param138), (&_param139));\n_lit = (_lit + _e112);\n_param140 = _reflectedProbe;\n_param141 = _reflectedTint;\n_param142 = _reflectedRoughness;\nmodelReflected((&_param140), (&_param141), (&_param142));\n_reflectedProbe = _param140;\n_reflectedTint = _param141;\n_reflectedRoughness = _param142;\n}","let _e113 = reflectionAir();\n_param143 = _reflectedProbe;","_param144 = _reflectedTint;\n_param145 = _reflectedRoughness;\n_param146 = _ormOcclusion;\n_param147 = _e113;\nreflectionSurfaceOut((&_param143), (&_param144), (&_param145), (&_param146), (&_param147));\nreturn;","_param148 = vWorldPos_1;\nlet _e114 = driftLightShare((&_param148));\n_driftShare = _e114;","if (unnamed_2.uClustered != 0i) {\nlet _e115 = vWorldPos_1;\n_clusterView = (unnamed_2.uView * vec4<f32>(_e115.x, _e115.y, _e115.z, 1f)).xyz;\n_clusterDepth = -(_clusterView[2u]);\n_clusterHalfH = (max(_clusterDepth, 0.0001f) * unnamed_2.uClusterFrustum[2u]);\n_clusterHalfW = (_clusterHalfH * unnamed_2.uClusterFrustum[3u]);\n_clusterTileX = clamp(i32(floor(((((_clusterView[0u] / _clusterHalfW) + 1f) * 0.5f) * 16f))), 0i, 15i);\n_clusterTileY = clamp(i32(floor(((((_clusterView[1u] / _clusterHalfH) + 1f) * 0.5f) * 9f))), 0i, 8i);\n_clusterSlice = 0i;\nif (_clusterDepth > unnamed_2.uClusterFrustum[0u]) {\n_clusterSlice = clamp(i32(floor(((log((_clusterDepth / unnamed_2.uClusterFrustum[0u])) / log((unnamed_2.uClusterFrustum[1u] / unnamed_2.uClusterFrustum[0u]))) * 24f))), 0i, 23i);\n}\n_clusterBaseTexel = (24576i + (((_clusterTileX + (_clusterTileY * 16i)) + ((_clusterSlice * 16i) * 9i)) * 64i));\n_param149 = _clusterBaseTexel;\nlet _e116 = clusterTexel((&_param149));\n_clusterLights = bitcast<i32>(_e116.x);\n_clusteredArm = true;\n}","_fixtureProfiles = (unnamed_2.uFixtureShape[0u] > 1f);\nlet _e117 = (unnamed_2.uFixtureShape[1u] > 1f);\n_phi16 = _e117;\nif !(_e117) {\n_phi16 = (unnamed_2.uFixtureShape[2u] > 0f);\n}\n_fixtureShapes = _phi16;","if _clusteredArm {\nif (_slot >= _clusterLights) {\nbreak;\n}\nlet _e118 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi17 = _e118;\nif _e118 {\n_phi17 = (f32(_slot) >= unnamed_1.uCutout[2u]);\n}\nif _phi17 {\nbreak;\n}\nif ((_slot & 7i) == 0i) {\n_param150 = ((_clusterBaseTexel + 1i) + (_slot >> bitcast<u32>(3i)));","let _e119 = clusterTexel((&_param150));\n_packedIndices = _e119;\n}\n_component = ((_slot & 7i) >> bitcast<u32>(1i));\nif (_component == 0i) {\n_local3 = _packedIndices[0u];\n} else {\nif (_component == 1i) {\n_local4 = _packedIndices[1u];\n} else {\nif (_component == 2i) {\n_local5 = _packedIndices[2u];\n} else {\n_local5 = _packedIndices[3u];\n}\n_local4 = _local5;\n}\n_local3 = _local4;\n}\n_pair = _local3;\nif ((_slot & 1i) == 0i) {\n_local6 = (_pair & 65535u);\n} else {\n_local6 = (_pair >> bitcast<u32>(16u));\n}\n_i = bitcast<i32>(_local6);\n_record = (_i * 6i);\n_param151 = _record;\nlet _e120 = clusterTexel((&_param151));\n_rec0_ = _e120;","if (length((_lightPos - vWorldPos_1)) >= _lightRadius) {\ncontinue;\n}\n_param152 = (_record + 1i);\nlet _e121 = clusterTexel((&_param152));\n_rec1_ = _e121;\n_lightColor = vec3<f32>(bitcast<f32>(_rec1_[0u]), bitcast<f32>(_rec1_[1u]), bitcast<f32>(_rec1_[2u]));\n_sizeAndWeight = unpack2x16float(_rec1_[3u]);\n_lightSourceRadius = abs(_sizeAndWeight[0u]);\n_lightWeight = _sizeAndWeight[1u];\n_shadowSlot = -1i;\n_lightDir = vec3<f32>(0f, 0f, 0f);\n_lightCone = vec2<f32>(-1f, -2f);","if (unnamed_2.uClustered == 2i) {\nif ((_rec1_[3u] & 32768u) != 0u) {\n_param153 = (_record + 2i);\nlet _e122 = clusterTexel((&_param153));\n_rec2_ = _e122;\n_param154 = (_record + 3i);\nlet _e123 = clusterTexel((&_param154));\n_rec3_ = _e123;\n_param155 = (_record + 4i);\nlet _e124 = clusterTexel((&_param155));\n_rec4_ = _e124;\n_param156 = (_record + 5i);\nlet _e125 = clusterTexel((&_param156));\n_rec5_ = _e125;\nif _clusteredArea {\n_local7 = -1i;\n} else {\n_local7 = i32(bitcast<f32>(_rec2_[0u]));\n}\n_shadowSlot = _local7;\n_areaTwoSided = bitcast<f32>(_rec2_[0u]);\n_lightDir = vec3<f32>(bitcast<f32>(_rec2_[1u]), bitcast<f32>(_rec2_[2u]), bitcast<f32>(_rec2_[3u]));\n_lightCone = vec2<f32>(bitcast<f32>(_rec3_[0u]), bitcast<f32>(_rec3_[1u]));\n_iesProfile = bitcast<f32>(_rec3_[2u]);\n_cookie = bitcast<f32>(_rec3_[3u]);\n_iesAxis = vec3<f32>(bitcast<f32>(_rec4_[0u]), bitcast<f32>(_rec4_[1u]), bitcast<f32>(_rec4_[2u]));\n_lightChannels = bitcast<f32>(_rec4_[3u]);\n_lightExponent = bitcast<f32>(_rec5_[0u]);\n_areaDoors = vec2<f32>(bitcast<f32>(_rec5_[1u]), bitcast<f32>(_rec5_[2u]));\n}\n}","} else {\n_i = _slot;\nif ((_i >= unnamed_2.uLightCount) || (_i >= 16i)) {\nbreak;\n}\nlet _e126 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi18 = _e126;\nif _e126 {\n_phi18 = (f32(_i) >= unnamed_1.uCutout[2u]);","if _clusteredArea {\n_seenCentre = _lightPos;\n_seenHalf = _lightCone;\n_param157 = _seenCentre;\n_param158 = _lightDir;\n_param159 = _iesAxis;\n_param160 = _seenHalf;\n_param161 = _areaDoors;\nlet _e127 = areaBarnDoors((&_param157), (&_param158), (&_param159), (&_param160), (&_param161));\n_seenCentre = _param157;\n_seenHalf = _param160;\nif !(_e127) {\ncontinue;\n}\n_param162 = _n;\n_param163 = _seenCentre;\n_param164 = _lightDir;\n_param165 = _iesAxis;\n_param166 = _seenHalf;\nlet _e128 = areaSignedForm((&_param162), (&_param163), (&_param164), (&_param165), (&_param166));\n_areaForm = _e128;\n_areaWindow = clamp((1f - pow((length((_lightPos - vWorldPos_1)) / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_areaForm = mix(max(0f, _areaForm), abs(_areaForm), _areaTwoSided);\nif (_areaForm > 0f) {\nlet _e129 = _lightColor;\nlet _e130 = _areaWindow;\nlet _e131 = _areaWindow;\n_param167 = _seenCentre;","_param168 = _lightDir;\n_param169 = _iesAxis;\n_param170 = _seenHalf;\n_param171 = (_e129 * (_e130 * _e131));\n_param172 = _areaForm;\n_param173 = 1f;\n_param174 = vec3<f32>(1f, 1f, 1f);\n_param175 = _n;\n_param176 = _albedo;\n_param177 = _metal;\n_param178 = _specColor;","_param179 = _surfaceRoughness;","_param180 = _modelled;\n_param181 = _lampOpen;\n_param182 = _lampShadowed;\nareaLightAdd((&_param167), (&_param168), (&_param169), (&_param170), (&_param171), (&_param172), (&_param173), (&_param174), (&_param175), (&_param176), (&_param177), (&_param178), (&_param179), (&_param180), (&_param181), (&_param182));\n_lampOpen = _param181;\n_lampShadowed = _param182;\n}\ncontinue;\n}","_param183 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e132 = reliefLampShade((&_param183));\n_shaded = (_shaded * _e132);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e133 = (_lightExponent > 0f);","_phi19 = _e133;\nif !(_e133) {\n_phi19 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi19 {\n_local9 = _falloff;\n} else {\n_local9 = (_falloff * _falloff);\n}\n_shape = ((_local9 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param184 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param185 = _lightSourceRadius;\n_param186 = _dist;\nmodelLight((&_param184), (&_param185), (&_param186));","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e134 = _toEyeLamp;\nlet _e135 = _lampHalfway;\n_param187 = _specColor;\n_param188 = max(dot(_e134, _e135), 0f);\n_param189 = _metal;\nlet _e136 = highlightTint((&_param187), (&_param188), (&_param189));\n_lampSpec = _e136;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e137 = physicalSpecular();\nif _e137 {\nlet _e138 = _n;\nlet _e139 = _toEyeLamp;\n_param190 = _lampNdh;","_param191 = _ndl1;\n_param192 = dot(_e138, _e139);\n_param193 = _surfaceRoughness;","_param194 = _lightSourceRadius;\n_param195 = _dist;\nlet _e140 = physicalLobe((&_param190), (&_param191), (&_param192), (&_param193), (&_param194), (&_param195));","_local10 = _e140;\n} else {\n_param196 = _lampNdh;\n_param197 = _surfaceRoughness;\n_param198 = _lightSourceRadius;\n_param199 = _dist;\nlet _e141 = sphereLobe((&_param196), (&_param197), (&_param198), (&_param199));\n_param200 = _ndl1;\n_param201 = _surfaceRoughness;\nlet _e142 = lobeShare((&_param200), (&_param201));\n_local10 = (_e141 * _e142);\n}\n_lampLobe = _local10;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e143 = _a;\n_param202 = _seenCentre1;\n_param203 = _right;\n_param204 = _up;\n_param205 = _seenHalf1;\n_param206 = unnamed_2.uAreaLightSize[_e143].zw;\nlet _e144 = areaBarnDoors((&_param202), (&_param203), (&_param204), (&_param205), (&_param206));\n_seenCentre1 = _param202;\n_seenHalf1 = _param205;\nif !(_e144) {\ncontinue;\n}\n_param207 = _n;\n_param208 = _seenCentre1;\n_param209 = _right;\n_param210 = _up;\n_param211 = _seenHalf1;\nlet _e145 = areaSignedForm((&_param207), (&_param208), (&_param209), (&_param210), (&_param211));\n_signedForm = _e145;","_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local11 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local11 = 0f;\n}\n_backForm = _local11;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e146 = _a;\n_param212 = _seenCentre1;\n_param213 = _right;\n_param214 = _up;\n_param215 = _seenHalf1;\n_param216 = unnamed_2.uAreaLightColor[_e146];\n_param217 = _form;","_param218 = _areaOccl;\n_param219 = _areaGlass;\n_param220 = _n;\n_param221 = _albedo;\n_param222 = _metal;\n_param223 = _specColor;\n_param224 = _surfaceRoughness;\n_param225 = _modelled;\n_param226 = _lampOpen;","_param227 = _lampShadowed;\nareaLightAdd((&_param212), (&_param213), (&_param214), (&_param215), (&_param216), (&_param217), (&_param218), (&_param219), (&_param220), (&_param221), (&_param222), (&_param223), (&_param224), (&_param225), (&_param226), (&_param227));\n_lampOpen = _param226;","_lampShadowed = _param227;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e147 = _n;\n_param228 = vWorldPos_1;\n_param229 = -(_e147);\nlet _e148 = driftLightIrradiance((&_param228), (&_param229));\n_glassGlow = (_glassGlow + (_e148 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param230 = vWorldPos_1;","_param231 = _n;\nlet _e149 = driftLightIrradiance((&_param230), (&_param231));\n_driftField = _e149;\nif _modelled {\n_param232 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e150 = modelIrradiance((&_param232));\n_local12 = _e150;\n} else {\n_local12 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local12);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local13 = _albedo;\n} else {\n_local13 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local13;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param233 = _surfaceAt;\nlet _e151 = emissiveTexel((&_param233));\n_emissiveMapped = (_e151 * unnamed_1.uEmissiveScale);","let _e152 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e152);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param234 = _surfaceAt[2u];\nlet _e153 = fxEmission((&_param234));\n_local14 = _e153;\n} else {\n_local14 = 1f;\n}\n_fxGlow = _local14;","_param235 = _surfaceAt.xy;\n_param236 = _n;\nlet _e154 = overlayGlow((&_param235), (&_param236));\n_lit = (_lit + _e154);","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_away = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param237 = _away;\n_param238 = vWorldPos_1[1u];\nlet _e155 = waterTint((&_param237), (&_param238));\n_taken = _e155;\n_lit = (_lit * _taken);\n_diffuseAlone = (_diffuseAlone * _taken);\n_param239 = _away;\n_param240 = vWorldPos_1[1u];\nlet _e156 = mediumFog((&_param239), (&_param240));\n_fog = _e156;\n}\nlet _e157 = modelDiffuseAlone();\nif _e157 {","_param241 = (_diffuseAlone * _ormOcclusion);\n_param242 = _fog;\nlet _e158 = modelDiffuseOut((&_param241), (&_param242));\n_param243 = _e158;\n_param244 = 65504f;\nlet _e159 = heldLight((&_param243), (&_param244));\nlet _e160 = skinProfileCode();\noutColor = vec4<f32>(_e159.x, _e159.y, _e159.z, _e160);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e161 = vWorldPos_1;\nlet _e162 = unnamed_2.uCameraPos;\n_param245 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param246 = vWorldPos_1[1u];\n_param247 = normalize((_e161 - _e162));\nlet _e163 = mediumGlow((&_param245), (&_param246), (&_param247));\n_glow = _e163;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local15 = (_lit * (1f - _fog));\n} else {\nlet _e164 = _lit;\n_param248 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param249 = vWorldPos_1[1u];\nlet _e165 = upTo((&_param248), (&_param249));\n_param250 = _e165;\nlet _e166 = mediumColorAt((&_param250));\n_local15 = (mix(_e164, _e166, vec3(_fog)) + _glow);\n}\n_param251 = _local15;\nlet _e167 = applyOutputTransform((&_param251));\n_shaded1 = _e167;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e168 = (unnamed_1.uLightingEnabled == 0i);\n_phi20 = _e168;\nif _e168 {\n_phi20 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi20 {\n_param252 = _refractN;\n_param253 = _surfaceAt;\n_param254 = _frameAt;\n_param255 = _frameTangents;\nlet _e169 = normalMapped((&_param252), (&_param253), (&_param254), (&_param255));\n_refractN = _e169;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e170 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e170[0].xyz, _e170[1].xyz, _e170[2].xyz) * _refractN);","_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param256 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param257 = 65504f;\nlet _e171 = heldLight((&_param256), (&_param257));","_behind = _e171;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e172 = _shaded1;\nlet _e173 = _seen;\nlet _e174 = unnamed_1.uGlassTint;\nlet _e175 = _glassTransmission;\nlet _e176 = _fresnel1;\n_param258 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e177 = applyOutputTransform((&_param258));\n_shaded1 = (mix(_e172, (_e173 * _e174.xyz), vec3((_e175 * (1f - _e176)))) + _e177);\n} else {\n_shaded1 = _seen;\n}\n}","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e178 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e178.x, _e178.y, _e178.z, (_alpha * _w));\nreturn;\n}","_param259 = _reflectedProbe;\n_param260 = _reflectedTint;\n_param261 = _reflectedRoughness;\n_param262 = _ormOcclusion;\n_param263 = _fog;\nreflectionSurfaceOut((&_param259), (&_param260), (&_param261), (&_param262), (&_param263));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e179 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e179.x, _e179.y, _e179.z, 1f);\nreturn;\n}\nlet _e180 = _shaded1;","outColor = vec4<f32>(_e180.x, _e180.y, _e180.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(46) \nvar uClusterTable_t: texture_2d<u32>;\n@group(0) @binding(51) \nvar uPointGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(52) \nvar uShared_tint_s: sampler;\n@group(0) @binding(50) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(44) \nvar uEnvironment_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uEnvironment_s: sampler;\nvar<private> vWorldPos_1: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\n@group(0) @binding(54) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(55) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(53) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxOpen: f32;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(56) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(57) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(48) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(49) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> wxSnow: f32;\nvar<private> wxLevel: f32;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","var _shadowRead: i32;\nvar _layer: i32;\nvar _local10: i32;\nvar _staticGlass: vec3<f32>;\nvar _liveGlass: vec3<f32>;\nvar _param183: f32;","var _param184: vec3<f32>;\nvar _param185: f32;\nvar _param186: f32;\nvar _param187: f32;\nvar _param188: f32;\nvar _param189: vec3<f32>;\nvar _param190: f32;\nvar _param191: f32;\nvar _param192: f32;\nvar _liveOccl: f32;\nvar _liveWeight: f32;\nvar _liveLayer: i32;\nvar _local11: i32;\nvar _param193: f32;\nvar _param194: vec3<f32>;\nvar _param195: f32;\nvar _param196: f32;\nvar _param197: f32;\nvar _param198: f32;\nvar _param199: vec3<f32>;\nvar _param200: f32;\nvar _param201: f32;\nvar _param202: f32;\nvar _lampGlass: vec3<f32>;\nvar _shaded: f32;","var _param203: vec3<f32>;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local12: f32;\nvar _param204: vec3<f32>;\nvar _param205: f32;\nvar _param206: f32;\nvar _lampModelLight: vec3<f32>;\nvar _param207: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param208: vec3<f32>;\nvar _param209: f32;\nvar _param210: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local13: f32;","var _param211: f32;\nvar _param212: f32;\nvar _param213: f32;\nvar _param214: f32;\nvar _param215: f32;\nvar _param216: f32;\nvar _param217: f32;","var _param218: f32;\nvar _param219: f32;\nvar _param220: f32;\nvar _param221: f32;\nvar _param222: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param223: vec3<f32>;\nvar _param224: vec3<f32>;\nvar _param225: vec3<f32>;\nvar _param226: vec2<f32>;\nvar _param227: vec2<f32>;\nvar _signedForm: f32;\nvar _param228: vec3<f32>;\nvar _param229: vec3<f32>;\nvar _param230: vec3<f32>;","var _param231: vec3<f32>;\nvar _param232: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local14: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _areaCentreVec: vec3<f32>;\nvar _areaCentreDist: f32;\nvar _areaCentreNdl: f32;\nvar _local15: f32;\nvar _areaGrazing: f32;\nvar _areaNormalOffset: f32;\nvar _areaShadowFrom: vec3<f32>;\nvar _areaLayer: i32;\nvar _param233: f32;\nvar _param234: vec3<f32>;\nvar _param235: f32;","var _param236: f32;\nvar _param237: vec3<f32>;\nvar _param238: vec3<f32>;\nvar _param239: vec2<f32>;\nvar _param240: f32;","var _param241: vec3<f32>;\nvar _param242: f32;\nvar _param243: f32;\nvar _param244: vec3<f32>;\nvar _param245: vec3<f32>;\nvar _param246: vec2<f32>;\nvar _areaLiveLayer: i32;\nvar _param247: f32;\nvar _param248: vec3<f32>;\nvar _param249: f32;\nvar _param250: f32;\nvar _param251: vec3<f32>;\nvar _param252: vec3<f32>;","var _param253: vec2<f32>;\nvar _param254: f32;\nvar _param255: vec3<f32>;\nvar _param256: f32;\nvar _param257: f32;\nvar _param258: vec3<f32>;\nvar _param259: vec3<f32>;\nvar _param260: vec2<f32>;\nvar _param261: vec3<f32>;\nvar _param262: vec3<f32>;\nvar _param263: vec3<f32>;\nvar _param264: vec2<f32>;\nvar _param265: vec3<f32>;\nvar _param266: f32;\nvar _param267: f32;\nvar _param268: vec3<f32>;\nvar _param269: vec3<f32>;\nvar _param270: vec3<f32>;\nvar _param271: f32;\nvar _param272: vec3<f32>;\nvar _param273: f32;\nvar _param274: bool;\nvar _param275: vec3<f32>;\nvar _param276: vec3<f32>;","var _param277: vec3<f32>;\nvar _param278: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param279: vec3<f32>;\nvar _param280: vec3<f32>;\nvar _local16: vec3<f32>;\nvar _param281: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local17: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param282: vec3<f32>;\nvar _fxGlow: f32;\nvar _local18: f32;\nvar _param283: f32;","var _param284: vec2<f32>;\nvar _param285: vec3<f32>;","var _fog: f32;\nvar _away: f32;\nvar _taken: vec3<f32>;\nvar _param286: f32;\nvar _param287: f32;\nvar _param288: f32;\nvar _param289: f32;\nvar _param290: vec3<f32>;\nvar _param291: f32;\nvar _param292: vec3<f32>;","var _param293: f32;\nvar _glow: vec3<f32>;\nvar _param294: f32;\nvar _param295: f32;\nvar _param296: vec3<f32>;","var _shaded1: vec3<f32>;\nvar _local19: vec3<f32>;\nvar _param297: f32;\nvar _param298: f32;\nvar _param299: f32;\nvar _param300: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param301: vec3<f32>;\nvar _param302: vec3<f32>;\nvar _param303: vec2<f32>;\nvar _param304: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param305: vec3<f32>;\nvar _param306: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param307: vec3<f32>;","var _param308: vec3<f32>;\nvar _param309: vec3<f32>;\nvar _param310: f32;\nvar _param311: f32;\nvar _param312: f32;","if (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif ((unnamed_2.uLightFalloff & 1i) == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local8 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local8 = 0f;\n}\n_backNdl = _local8;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_lampsLit = (_lampsLit + 1i);\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_grazing = (1f - _ndl1);\n_normalOffset = ((((0.06f + (_dist * 0.05f)) * _grazing) * _grazing) + 0.02f);\nlet _e132 = vWorldPos_1;","if ((_thin > 0f) && (_ndl1 <= 0f)) {\n_local9 = -(_n);\n} else {\n_local9 = _n;\n}\n_receiverPoint = (_e132 + (_local9 * _normalOffset));","if ((_layer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e133 = _receiverPoint;\nlet _e134 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e135 = _shadowRead;\nlet _e136 = _shadowRead;\nlet _e137 = _shadowRead;\n_param183 = f32(_layer);\n_param184 = (_e133 - _e134.xyz);\n_param185 = (unnamed_2.uPointShadowProjection[_e135][3u]);","_param186 = (unnamed_2.uPointShadowNear[_e136][0u]);","_param187 = (unnamed_2.uPointShadowSize[_e137][0u]);\nlet _e138 = pointGlassTint((&_param183), (&_param184), (&_param185), (&_param186), (&_param187));\n_staticGlass = _e138;\nlet _e139 = _receiverPoint;\nlet _e140 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e141 = _shadowRead;\nlet _e142 = _shadowRead;\nlet _e143 = _shadowRead;\n_param188 = f32(_layer);","_param189 = (_e139 - _e140.xyz);\n_param190 = (unnamed_2.uPointShadowProjection[_e141][3u]);\n_param191 = (unnamed_2.uPointShadowNear[_e142][0u]);\n_param192 = (unnamed_2.uPointShadowSize[_e143][0u]);\nlet _e144 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param188), (&_param189), (&_param190), (&_param191), (&_param192));\n_occl = mix(1f, _e144, (unnamed_2.uPointShadowWeight[_shadowRead][0u]));\n}\n_liveOccl = 1f;\n_liveWeight = 0f;\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local11 = (unnamed_2.uLivePointShadowLayer[_shadowRead][0u]);\n} else {\n_local11 = -1i;\n}\n_liveLayer = _local11;\nif ((_liveLayer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e145 = _receiverPoint;\nlet _e146 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e147 = _shadowRead;\nlet _e148 = _shadowRead;\nlet _e149 = _shadowRead;\n_param193 = f32(_liveLayer);\n_param194 = (_e145 - _e146.xyz);\n_param195 = (unnamed_2.uLivePointShadowProjection[_e147][3u]);\n_param196 = (unnamed_2.uLivePointShadowNear[_e148][0u]);\n_param197 = (unnamed_2.uLivePointShadowSize[_e149][0u]);\nlet _e150 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param193), (&_param194), (&_param195), (&_param196), (&_param197));\n_liveOccl = _e150;\n_liveWeight = (unnamed_2.uLivePointShadowWeight[_shadowRead][0u]);\nlet _e151 = _receiverPoint;\nlet _e152 = unnamed_2.uLivePointShadowProjection[_shadowRead];","let _e153 = _shadowRead;\nlet _e154 = _shadowRead;\nlet _e155 = _shadowRead;\n_param198 = f32(_liveLayer);\n_param199 = (_e151 - _e152.xyz);\n_param200 = (unnamed_2.uLivePointShadowProjection[_e153][3u]);\n_param201 = (unnamed_2.uLivePointShadowNear[_e154][0u]);\n_param202 = (unnamed_2.uLivePointShadowSize[_e155][0u]);\nlet _e156 = pointGlassTint((&_param198), (&_param199), (&_param200), (&_param201), (&_param202));\n_liveGlass = _e156;\n}\n_occl = (_occl * mix(1f, _liveOccl, _liveWeight));\n_lampGlass = (mix(vec3<f32>(1f, 1f, 1f), _staticGlass, vec3((unnamed_2.uPointShadowWeight[_shadowRead][0u]))) * mix(vec3<f32>(1f, 1f, 1f), _liveGlass, vec3(_liveWeight)));\n_shaded = mix(1f, _occl, _shadowWeight);","_param203 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e157 = reliefLampShade((&_param203));\n_shaded = (_shaded * _e157);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e158 = (_lightExponent > 0f);\n_phi19 = _e158;\nif !(_e158) {\n_phi19 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi19 {\n_local12 = _falloff;\n} else {\n_local12 = (_falloff * _falloff);\n}\n_shape = ((_local12 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param204 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param205 = _lightSourceRadius;\n_param206 = _dist;\nmodelLight((&_param204), (&_param205), (&_param206));","_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e159 = mDiffuse;","_param207 = _shaded;\nlet _e160 = modelShade((&_param207));\n_lampShadowed = (_lampShadowed + ((((_e159 * _e160) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));","_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e161 = _toEyeLamp;\nlet _e162 = _lampHalfway;","_param208 = _specColor;\n_param209 = max(dot(_e161, _e162), 0f);\n_param210 = _metal;","let _e163 = highlightTint((&_param208), (&_param209), (&_param210));\n_lampSpec = _e163;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e164 = physicalSpecular();","if _e164 {\nlet _e165 = _n;\nlet _e166 = _toEyeLamp;\n_param211 = _lampNdh;\n_param212 = _ndl1;\n_param213 = dot(_e165, _e166);\n_param214 = _surfaceRoughness;\n_param215 = _lightSourceRadius;\n_param216 = _dist;\nlet _e167 = physicalLobe((&_param211), (&_param212), (&_param213), (&_param214), (&_param215), (&_param216));\n_local13 = _e167;\n} else {\n_param217 = _lampNdh;\n_param218 = _surfaceRoughness;\n_param219 = _lightSourceRadius;\n_param220 = _dist;","let _e168 = sphereLobe((&_param217), (&_param218), (&_param219), (&_param220));","_param221 = _ndl1;\n_param222 = _surfaceRoughness;\nlet _e169 = lobeShare((&_param221), (&_param222));\n_local13 = (_e168 * _e169);\n}\n_lampLobe = _local13;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e170 = _a;\n_param223 = _seenCentre1;\n_param224 = _right;","_param225 = _up;\n_param226 = _seenHalf1;\n_param227 = unnamed_2.uAreaLightSize[_e170].zw;\nlet _e171 = areaBarnDoors((&_param223), (&_param224), (&_param225), (&_param226), (&_param227));\n_seenCentre1 = _param223;\n_seenHalf1 = _param226;\nif !(_e171) {\ncontinue;\n}\n_param228 = _n;","_param229 = _seenCentre1;\n_param230 = _right;\n_param231 = _up;\n_param232 = _seenHalf1;\nlet _e172 = areaSignedForm((&_param228), (&_param229), (&_param230), (&_param231), (&_param232));","_signedForm = _e172;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local14 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local14 = 0f;\n}\n_backForm = _local14;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_areaCentreVec = (_centre - vWorldPos_1);\n_areaCentreDist = length(_areaCentreVec);","_local15 = max(dot(_n, (_areaCentreVec / vec3(_areaCentreDist))), 0f);\n} else {\n_local15 = 0f;\n}\n_areaCentreNdl = _local15;\n_areaGrazing = (1f - _areaCentreNdl);\n_areaNormalOffset = ((((0.06f + (_areaCentreDist * 0.05f)) * _areaGrazing) * _areaGrazing) + 0.02f);\n_areaShadowFrom = ((vWorldPos_1 + (_n * _areaNormalOffset)) - _centre);\n_areaLayer = (unnamed_2.uAreaShadowLayer[_a][0u]);\nif (_areaLayer >= 0i) {\nlet _e173 = _a;\nlet _e174 = _a;\n_param233 = f32(_areaLayer);\n_param234 = _areaShadowFrom;","_param235 = (unnamed_2.uAreaShadowFar[_e173][0u]);\n_param236 = (unnamed_2.uAreaShadowNear[_e174][0u]);\n_param237 = _right;\n_param238 = _up;","_param239 = _halfSize;\nlet _e175 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param233), (&_param234), (&_param235), (&_param236), (&_param237), (&_param238), (&_param239));\n_areaOccl = mix(1f, _e175, (unnamed_2.uAreaShadowWeight[_a][0u]));","let _e176 = _a;\nlet _e177 = _a;\n_param240 = f32(_areaLayer);\n_param241 = _areaShadowFrom;\n_param242 = (unnamed_2.uAreaShadowFar[_e176][0u]);\n_param243 = (unnamed_2.uAreaShadowNear[_e177][0u]);\n_param244 = _right;\n_param245 = _up;\n_param246 = _halfSize;\nlet _e178 = areaGlassTint((&_param240), (&_param241), (&_param242), (&_param243), (&_param244), (&_param245), (&_param246));\n_areaGlass = mix(vec3<f32>(1f, 1f, 1f), _e178, vec3((unnamed_2.uAreaShadowWeight[_a][0u])));\n}\n_areaLiveLayer = (unnamed_2.uLiveAreaShadowLayer[_a][0u]);\nif (_areaLiveLayer >= 0i) {\nlet _e179 = _a;\nlet _e180 = _a;\n_param247 = f32(_areaLiveLayer);\n_param248 = _areaShadowFrom;\n_param249 = (unnamed_2.uLiveAreaShadowFar[_e179][0u]);\n_param250 = (unnamed_2.uLiveAreaShadowNear[_e180][0u]);","_param251 = _right;\n_param252 = _up;","_param253 = _halfSize;\nlet _e181 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param247), (&_param248), (&_param249), (&_param250), (&_param251), (&_param252), (&_param253));\n_areaOccl = (_areaOccl * mix(1f, _e181, (unnamed_2.uLiveAreaShadowWeight[_a][0u])));\nlet _e182 = _a;\nlet _e183 = _a;\n_param254 = f32(_areaLiveLayer);\n_param255 = _areaShadowFrom;\n_param256 = (unnamed_2.uLiveAreaShadowFar[_e182][0u]);\n_param257 = (unnamed_2.uLiveAreaShadowNear[_e183][0u]);\n_param258 = _right;\n_param259 = _up;\n_param260 = _halfSize;","let _e184 = areaGlassTint((&_param254), (&_param255), (&_param256), (&_param257), (&_param258), (&_param259), (&_param260));\n_areaGlass = (_areaGlass * mix(vec3<f32>(1f, 1f, 1f), _e184, vec3((unnamed_2.uLiveAreaShadowWeight[_a][0u]))));\n}\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e185 = _a;\n_param261 = _seenCentre1;","_param262 = _right;\n_param263 = _up;\n_param264 = _seenHalf1;\n_param265 = unnamed_2.uAreaLightColor[_e185];\n_param266 = _form;\n_param267 = _areaOccl;\n_param268 = _areaGlass;\n_param269 = _n;\n_param270 = _albedo;\n_param271 = _metal;\n_param272 = _specColor;\n_param273 = _surfaceRoughness;\n_param274 = _modelled;\n_param275 = _lampOpen;\n_param276 = _lampShadowed;\nareaLightAdd((&_param261), (&_param262), (&_param263), (&_param264), (&_param265), (&_param266), (&_param267), (&_param268), (&_param269), (&_param270), (&_param271), (&_param272), (&_param273), (&_param274), (&_param275), (&_param276));\n_lampOpen = _param275;\n_lampShadowed = _param276;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e186 = _n;\n_param277 = vWorldPos_1;\n_param278 = -(_e186);\nlet _e187 = driftLightIrradiance((&_param277), (&_param278));\n_glassGlow = (_glassGlow + (_e187 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param279 = vWorldPos_1;\n_param280 = _n;\nlet _e188 = driftLightIrradiance((&_param279), (&_param280));\n_driftField = _e188;","if _modelled {\n_param281 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e189 = modelIrradiance((&_param281));\n_local16 = _e189;\n} else {\n_local16 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local16);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local17 = _albedo;\n} else {\n_local17 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local17;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param282 = _surfaceAt;\nlet _e190 = emissiveTexel((&_param282));\n_emissiveMapped = (_e190 * unnamed_1.uEmissiveScale);","let _e191 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e191);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param283 = _surfaceAt[2u];\nlet _e192 = fxEmission((&_param283));\n_local18 = _e192;\n} else {\n_local18 = 1f;\n}\n_fxGlow = _local18;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param284 = _surfaceAt.xy;\n_param285 = _n;\nlet _e193 = overlayGlow((&_param284), (&_param285));\n_lit = (_lit + _e193);","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_away = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param286 = _away;\n_param287 = vWorldPos_1[1u];\nlet _e194 = waterTint((&_param286), (&_param287));\n_taken = _e194;\n_lit = (_lit * _taken);\n_diffuseAlone = (_diffuseAlone * _taken);\n_param288 = _away;\n_param289 = vWorldPos_1[1u];\nlet _e195 = mediumFog((&_param288), (&_param289));\n_fog = _e195;\n}\nlet _e196 = modelDiffuseAlone();\nif _e196 {\n_param290 = (_diffuseAlone * _ormOcclusion);\n_param291 = _fog;\nlet _e197 = modelDiffuseOut((&_param290), (&_param291));\n_param292 = _e197;\n_param293 = 65504f;\nlet _e198 = heldLight((&_param292), (&_param293));\nlet _e199 = skinProfileCode();\noutColor = vec4<f32>(_e198.x, _e198.y, _e198.z, _e199);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e200 = vWorldPos_1;\nlet _e201 = unnamed_2.uCameraPos;\n_param294 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param295 = vWorldPos_1[1u];\n_param296 = normalize((_e200 - _e201));\nlet _e202 = mediumGlow((&_param294), (&_param295), (&_param296));\n_glow = _e202;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local19 = (_lit * (1f - _fog));\n} else {\nlet _e203 = _lit;\n_param297 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param298 = vWorldPos_1[1u];","let _e204 = upTo((&_param297), (&_param298));\n_param299 = _e204;\nlet _e205 = mediumColorAt((&_param299));\n_local19 = (mix(_e203, _e205, vec3(_fog)) + _glow);\n}\n_param300 = _local19;\nlet _e206 = applyOutputTransform((&_param300));","_shaded1 = _e206;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e207 = (unnamed_1.uLightingEnabled == 0i);\n_phi20 = _e207;\nif _e207 {","_phi20 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi20 {\n_param301 = _refractN;\n_param302 = _surfaceAt;\n_param303 = _frameAt;\n_param304 = _frameTangents;\nlet _e208 = normalMapped((&_param301), (&_param302), (&_param303), (&_param304));\n_refractN = _e208;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e209 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e209[0].xyz, _e209[1].xyz, _e209[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param305 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param306 = 65504f;\nlet _e210 = heldLight((&_param305), (&_param306));\n_behind = _e210;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e211 = _shaded1;\nlet _e212 = _seen;\nlet _e213 = unnamed_1.uGlassTint;","let _e214 = _glassTransmission;\nlet _e215 = _fresnel1;\n_param307 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e216 = applyOutputTransform((&_param307));\n_shaded1 = (mix(_e211, (_e212 * _e213.xyz), vec3((_e214 * (1f - _e215)))) + _e216);\n} else {\n_shaded1 = _seen;\n}\n}","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e217 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e217.x, _e217.y, _e217.z, (_alpha * _w));\nreturn;\n}","_param308 = _reflectedProbe;\n_param309 = _reflectedTint;\n_param310 = _reflectedRoughness;\n_param311 = _ormOcclusion;\n_param312 = _fog;\nreflectionSurfaceOut((&_param308), (&_param309), (&_param310), (&_param311), (&_param312));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e218 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e218.x, _e218.y, _e218.z, 1f);\nreturn;\n}\nlet _e219 = _shaded1;\noutColor = vec4<f32>(_e219.x, _e219.y, _e219.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowLimits: vec2<f32>,\n    uSunLayers: i32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(50) \nvar uClusterTable_t: texture_2d<u32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(44) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uSunGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_tint_s: sampler;\n@group(0) @binding(48) \nvar uEnvironment_t: texture_2d_array<f32>;\n@group(0) @binding(49) \nvar uEnvironment_s: sampler;\nvar<private> vNormal_1: vec3<f32>;\n@group(0) @binding(54) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(55) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(53) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxOpen: f32;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(56) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(57) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(51) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(52) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> wxSnow: f32;\nvar<private> wxLevel: f32;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","var _param92: vec3<f32>;\nvar _param93: vec3<f32>;\nvar _param94: vec3<f32>;","var _param95: vec3<f32>;\nvar _param96: vec3<f32>;\nvar _sunModelSpecular: vec3<f32>;\nvar _param97: vec3<f32>;\nvar _param98: f32;\nvar _param99: f32;\nvar _sunModelFacing: f32;\nvar _param100: vec3<f32>;\nvar _param101: f32;\nvar _param102: vec3<f32>;\nvar _param103: vec3<f32>;\nvar _param104: f32;","var _param105: vec3<f32>;","var _halfway: vec3<f32>;\nvar _specColor: vec3<f32>;\nvar _sunVoH: f32;\nvar _sunSpec: vec3<f32>;\nvar _param106: vec3<f32>;\nvar _param107: f32;\nvar _param108: f32;\nvar _sunNdh: f32;\nvar _sunLobe: f32;\nvar _local1: f32;\nvar _param109: f32;\nvar _param110: f32;\nvar _param111: f32;\nvar _param112: f32;\nvar _param113: f32;\nvar _param114: f32;","var _param115: f32;\nvar _param116: f32;\nvar _param117: f32;\nvar _param118: f32;\nvar _sunHighlight: vec3<f32>;","var _grainMix: f32;\nvar _param119: vec3<f32>;\nvar _param120: vec3<f32>;","var _polish: f32;","var _param121: f32;","var _param122: f32;","var _local2: vec3<f32>;\nvar _param123: vec3<f32>;\nvar _environment: vec3<f32>;","var _param124: vec3<f32>;\nvar _param125: vec3<f32>;","var _faceTexels: f32;\nvar _swingRad: f32;\nvar _boxLod: f32;\nvar _footprintRough: f32;\nvar _lobeRough: f32;\nvar _envLod: f32;\nvar _room: vec3<f32>;\nvar _param126: vec3<f32>;\nvar _param127: f32;\nvar _param128: vec3<f32>;\nvar _span: f32;\nvar _rough: f32;\nvar _facing: f32;\nvar _f0: f32;\nvar _fresnel: f32;","var _reflectAmount: f32;\nvar _ndv: f32;\nvar _dfg: vec2<f32>;\nvar _param129: f32;\nvar _param130: f32;\nvar _integrated: f32;","var _param131: f32;\nvar _param132: vec2<f32>;\nvar _weight: f32;\nvar _mirrorShare: f32;","var _param133: vec3<f32>;\nvar _param134: f32;\nvar _param135: vec3<f32>;\nvar _param136: f32;\nvar _param137: f32;\nvar _param138: f32;","var _param139: f32;\nvar _param140: vec3<f32>;\nvar _param141: vec3<f32>;\nvar _param142: vec3<f32>;\nvar _param143: vec3<f32>;\nvar _param144: vec3<f32>;\nvar _param145: f32;","var _param146: vec3<f32>;","var _param147: vec3<f32>;\nvar _param148: f32;\nvar _param149: f32;\nvar _param150: f32;","var _param151: vec3<f32>;","var _clusterHalfW: f32;\nvar _clusterTileX: i32;\nvar _clusterTileY: i32;\nvar _clusterSlice: i32;\nvar _param152: i32;","var _areaDoors: vec2<f32>;\nvar _clusteredArea: bool;\nvar _areaTwoSided: f32;\nvar _param153: i32;\nvar _component: i32;\nvar _pair: u32;\nvar _local3: u32;\nvar _local4: u32;\nvar _local5: u32;\nvar _i: i32;\nvar _local6: u32;\nvar _record: i32;\nvar _rec0_: vec4<u32>;\nvar _param154: i32;\nvar _lightPos: vec3<f32>;\nvar _lightRadius: f32;\nvar _rec1_: vec4<u32>;\nvar _param155: i32;","var _lightColor: vec3<f32>;\nvar _sizeAndWeight: vec2<f32>;\nvar _lightSourceRadius: f32;\nvar _lightWeight: f32;\nvar _shadowSlot: i32;\nvar _lightDir: vec3<f32>;\nvar _lightCone: vec2<f32>;\nvar _iesProfile: f32;\nvar _iesAxis: vec3<f32>;\nvar _cookie: f32;","var _rec2_: vec4<u32>;\nvar _param156: i32;\nvar _rec3_: vec4<u32>;\nvar _param157: i32;\nvar _rec4_: vec4<u32>;\nvar _param158: i32;\nvar _rec5_: vec4<u32>;\nvar _param159: i32;\nvar _local7: i32;","var _seenCentre: vec3<f32>;\nvar _seenHalf: vec2<f32>;\nvar _param160: vec3<f32>;\nvar _param161: vec3<f32>;\nvar _param162: vec3<f32>;\nvar _param163: vec2<f32>;\nvar _param164: vec2<f32>;\nvar _areaForm: f32;\nvar _param165: vec3<f32>;\nvar _param166: vec3<f32>;\nvar _param167: vec3<f32>;\nvar _param168: vec3<f32>;\nvar _param169: vec2<f32>;\nvar _areaWindow: f32;","var _param170: vec3<f32>;\nvar _param171: vec3<f32>;\nvar _param172: vec3<f32>;\nvar _param173: vec2<f32>;\nvar _param174: vec3<f32>;\nvar _param175: f32;\nvar _param176: f32;\nvar _param177: vec3<f32>;","var _param178: vec3<f32>;\nvar _param179: vec3<f32>;\nvar _param180: f32;\nvar _param181: vec3<f32>;\nvar _param182: f32;\nvar _param183: bool;\nvar _param184: vec3<f32>;\nvar _param185: vec3<f32>;","var _param186: vec3<f32>;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local9: f32;\nvar _param187: vec3<f32>;\nvar _param188: f32;\nvar _param189: f32;\nvar _lampModelLight: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param190: vec3<f32>;\nvar _param191: f32;\nvar _param192: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local10: f32;\nvar _param193: f32;\nvar _param194: f32;","var _param195: f32;\nvar _param196: f32;\nvar _param197: f32;\nvar _param198: f32;\nvar _param199: f32;\nvar _param200: f32;\nvar _param201: f32;\nvar _param202: f32;\nvar _param203: f32;\nvar _param204: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param205: vec3<f32>;\nvar _param206: vec3<f32>;\nvar _param207: vec3<f32>;\nvar _param208: vec2<f32>;\nvar _param209: vec2<f32>;\nvar _signedForm: f32;\nvar _param210: vec3<f32>;\nvar _param211: vec3<f32>;\nvar _param212: vec3<f32>;\nvar _param213: vec3<f32>;\nvar _param214: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local11: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _param215: vec3<f32>;\nvar _param216: vec3<f32>;\nvar _param217: vec3<f32>;\nvar _param218: vec2<f32>;\nvar _param219: vec3<f32>;\nvar _param220: f32;\nvar _param221: f32;\nvar _param222: vec3<f32>;\nvar _param223: vec3<f32>;\nvar _param224: vec3<f32>;\nvar _param225: f32;\nvar _param226: vec3<f32>;\nvar _param227: f32;\nvar _param228: bool;\nvar _param229: vec3<f32>;\nvar _param230: vec3<f32>;","var _param231: vec3<f32>;\nvar _param232: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param233: vec3<f32>;\nvar _param234: vec3<f32>;\nvar _local12: vec3<f32>;","var _param235: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local13: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param236: vec3<f32>;\nvar _fxGlow: f32;\nvar _local14: f32;\nvar _param237: f32;","var _param238: vec2<f32>;\nvar _param239: vec3<f32>;","var _fog: f32;\nvar _away: f32;\nvar _taken: vec3<f32>;\nvar _param240: f32;","var _param241: f32;\nvar _param242: f32;\nvar _param243: f32;\nvar _param244: vec3<f32>;\nvar _param245: f32;\nvar _param246: vec3<f32>;\nvar _param247: f32;\nvar _glow: vec3<f32>;\nvar _param248: f32;","var _param249: f32;\nvar _param250: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local15: vec3<f32>;\nvar _param251: f32;\nvar _param252: f32;\nvar _param253: f32;\nvar _param254: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param255: vec3<f32>;\nvar _param256: vec3<f32>;","var _param257: vec2<f32>;","var _param258: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param259: vec3<f32>;\nvar _param260: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param261: vec3<f32>;","var _param262: vec3<f32>;\nvar _param263: vec3<f32>;\nvar _param264: f32;\nvar _param265: f32;\nvar _param266: f32;","_sunFacing = smoothstep(0f, 0.02f, _surfaceNdl);\n_direct = ((_ndl * _sunShade) * _sunFacing);\nif _seesBehind {\n_glassGlow = (_glassGlow + ((_sunColor * max(-(_surfaceNdl), 0f)) * _sunShade));\n}\n_ambient = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_n[1u] * 0.5f) + 0.5f)));\n_param92 = _n;\n_param93 = vWorldPos_1;\nlet _e66 = gridIrradiance((&_param92), (&_param93));\n_irradiance = _e66;\nlet _e67 = _irradiance;\nlet _e68 = _ambient;\n_param94 = _surfaceN;\n_param95 = vWorldPos_1;\nlet _e69 = probeGridOutside((&_param94), (&_param95));\n_irradiance = mix(_e67, _e68, vec3(_e69));\n_ambient = mix(_ambient, _irradiance, vec3((unnamed_2.uProbeGridAmbient * unnamed_2.uEnvironmentEnabled)));\nif ((unnamed_1.uAmbientSH[6i][3u]) > 0.5f) {\n_param96 = _n;\nlet _e70 = ambientHarmonics((&_param96));","_ambient = _e70;\n}\n_phi9 = LAYERED;","let _e71 = layered();\n_phi9 = _e71;","if _phi9 {\nlet _e72 = layeredAmbient();\n_ambient = (_ambient * _e72);\n}","_sunModelSpecular = vec3<f32>(0f, 0f, 0f);\nif _modelled {\n_param97 = unnamed_2.uDirectionalDir;\n_param98 = 0f;\n_param99 = 0f;\nmodelLight((&_param97), (&_param98), (&_param99));\n_sunModelFacing = select(_sunFacing, 1f, _modelledBehind);\n_param100 = _ambient;\nlet _e73 = modelAmbient((&_param100));","let _e74 = _sunColor;\nlet _e75 = mDiffuse;\n_param101 = _sunShade;\nlet _e76 = modelShade((&_param101));\n_lit = (_e73 + (((_e74 * _e75) * _e76) * _sunModelFacing));\nlet _e77 = modelSunSpecular();\n_sunModelSpecular = (((_e77 * _sunColor) * _sunShade) * _sunModelFacing);\n} else {\n_lit = (_albedo * (_ambient + ((_sunColor * _direct) * (1f - _metal))));\n}\n_param102 = _n;\n_param103 = _albedo;\n_param104 = _metal;","let _e78 = modelBaked((&_param102), (&_param103), (&_param104));\n_lit = (_lit + _e78);","_param105 = (_sunColor * _sunShade);\nlet _e79 = weatherGlint((&_param105));\n_lit = (_lit + _e79);","_halfway = normalize((unnamed_2.uDirectionalDir + normalize((unnamed_2.uCameraPos - vWorldPos_1))));\n_specColor = mix(vec3(surfaceSpecular), _albedo, vec3(_metal));\n_sunVoH = max(dot(normalize((unnamed_2.uCameraPos - vWorldPos_1)), _halfway), 0f);\n_param106 = _specColor;\n_param107 = _sunVoH;\n_param108 = _metal;","let _e80 = highlightTint((&_param106), (&_param107), (&_param108));\n_sunSpec = _e80;\n_sunNdh = max(dot(_n, _halfway), 0f);\nlet _e81 = physicalSpecular();\nif _e81 {\nlet _e82 = _n;\nlet _e83 = unnamed_2.uCameraPos;\nlet _e84 = vWorldPos_1;\n_param109 = _sunNdh;","_param110 = _ndl;\n_param111 = dot(_e82, normalize((_e83 - _e84)));\n_param112 = _surfaceRoughness;\n_param113 = 0f;\n_param114 = 1f;\nlet _e85 = physicalLobe((&_param109), (&_param110), (&_param111), (&_param112), (&_param113), (&_param114));\n_local1 = _e85;\n} else {\n_param115 = _sunNdh;\n_param116 = _surfaceRoughness;\nlet _e86 = specularLobe((&_param115), (&_param116));\n_param117 = _ndl;\n_param118 = _surfaceRoughness;\nlet _e87 = lobeShare((&_param117), (&_param118));\n_local1 = (_e86 * _e87);\n}\n_sunLobe = _local1;\n_sunHighlight = ((((_sunColor * _sunLobe) * _sunSpec) * _sunShade) * _sunFacing);\nif _modelled {\n_sunHighlight = _sunModelSpecular;\n}\n_lit = (_lit + (_sunHighlight * (1f - _metal)));\nlet _e88 = (vGrain_1 > 0f);","_phi10 = _e88;\nif _e88 {\n_phi10 = (unnamed_1.uGrain > 0f);\n}\nif _phi10 {\n_param119 = (vWorldPos_1 * 26f);\nlet _e89 = grain_2((&_param119));","_param120 = (vWorldPos_1 * 4.5f);\nlet _e90 = grain_2((&_param120));\n_grainMix = mix(_e89, _e90, 0.45f);\n_lit = (_lit * mix(1f, mix(0.94f, 1.06f, _grainMix), (unnamed_1.uGrain * vGrain_1)));\n}\n_polish = unnamed_1.uEnvironmentDials[1u];","_param121 = _polish;\nlet _e91 = reliefPolish((&_param121));\n_polish = _e91;","_param122 = _polish;\nlet _e92 = weatherPolish((&_param122));\n_polish = _e92;","let _e93 = (unnamed_1.uEnvironmentDials[1u] > 0f);\n_phi11 = _e93;\nif !(_e93) {\n_phi11 = (unnamed_1.uMaterialFlags[1u] != 0i);","}\nlet _e94 = (_phi11 || _modelled);\n_phi12 = _e94;\nif !(_e94) {\nlet _e95 = mirrored_3();\n_phi12 = _e95;\n}\nlet _e96 = _phi12;\n_phi13 = _e96;\nif !(_e96) {\nlet _e97 = reliefWaters();\n_phi13 = _e97;\n}\nlet _e98 = _phi13;\n_phi14 = _e98;\nif !(_e98) {","let _e99 = weatherWaters();\n_phi14 = _e99;\n}\nlet _e100 = _phi14;\n_phi15 = _e100;","if _e100 {","let _e101 = modelReflects();\n_phi15 = _e101;\n}\nif _phi15 {\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\nlet _e102 = _toEye;\nif _modelled {\n_param123 = _n;\nlet _e103 = modelReflectNormal((&_param123));\n_local2 = _e103;\n} else {\n_local2 = _n;","}\n_mirrored = reflect(-(_e102), _local2);\n_environment = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));","_param124 = _environment;\n_param125 = _mirrored;\nlet _e104 = weatherSky((&_param124), (&_param125));\n_environment = _e104;","_faceTexels = unnamed_2.uEnvironmentEdge;\n_swingRad = max(length(fwidth(_mirrored)), 0.000001f);\n_boxLod = max((_surfaceRoughness * unnamed_2.uEnvironmentMaxLod), log2(max(((_swingRad * _faceTexels) * 0.6366f), 1f)));\n_footprintRough = (0.5f * sqrt(min(_swingRad, 1f)));\n_lobeRough = min(1f, sqrt(((_surfaceRoughness * _surfaceRoughness) + (_footprintRough * _footprintRough))));\n_envLod = clamp(mix(_boxLod, (_lobeRough * unnamed_2.uEnvironmentMaxLod), unnamed_1.uEnvironmentDials[0u]), 0f, unnamed_2.uEnvironmentMaxLod);\n_param126 = _mirrored;\n_param127 = _envLod;\n_param128 = vWorldPos_1;\nlet _e105 = gridRadiance((&_param126), (&_param127), (&_param128));\n_room = _e105;\n_environment = mix(_environment, _room, vec3(unnamed_2.uEnvironmentEnabled));\n_environment = (_environment * mix(1f, unnamed_1.uEnvironmentDials[2u], _metal));\nif (unnamed_1.uEnvironmentMixing[0u] != 0f) {\n_span = max((unnamed_1.uEnvironmentMixing[2u] - unnamed_1.uEnvironmentMixing[1u]), 0.0001f);\n_rough = clamp(((_surfaceRoughness - unnamed_1.uEnvironmentMixing[1u]) / _span), 0f, 1f);\n_environment = (_environment * (1f + (((unnamed_1.uEnvironmentMixing[0u] * _rough) * _rough) * (3f - (2f * _rough)))));\n}\n_facing = (1f - max(dot(_n, _toEye), 0f));\n_f0 = mix(0.04f, 1f, _metal);\n_fresnel = mix(_f0, 1f, ((((_facing * _facing) * _facing) * _facing) * _facing));\n_reflectAmount = max((_polish * (1f - _surfaceRoughness)), _metal);\n_ndv = (1f - _facing);\n_param129 = _ndv;","_param130 = _surfaceRoughness;\nlet _e106 = envBrdfApprox((&_param129), (&_param130));\n_dfg = _e106;","_param131 = _f0;\n_param132 = _dfg;\nlet _e107 = envSpecularEnergy((&_param131), (&_param132));\n_integrated = clamp((_e107 * max(_polish, _metal)), 0f, 1f);","_weight = mix(clamp((_fresnel * _reflectAmount), 0f, 1f), _integrated, (unnamed_2.uEnvironmentEnabled * unnamed_1.uEnvironmentDials[0u]));\n_mirrorShare = 0f;","_param133 = _environment;","_param134 = _weight;\n_param135 = _n;\n_param136 = _ndv;\n_param137 = _surfaceRoughness;\n_param138 = _metal;\nlet _e108 = mirrorOver((&_param133), (&_param134), (&_param135), (&_param136), (&_param137), (&_param138));\n_environment = _param133;\n_weight = _param134;\n_mirrorShare = _e108;","if _modelled {\n_param139 = _weight;\nlet _e109 = modelReflectance((&_param139));","_weight = _e109;\n}\nif _modelled {\n_param140 = _environment;\nlet _e110 = modelEnvironment((&_param140));\n_environment = _e110;\n}\n_lit = mix(_lit, (_environment * mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal))), vec3(_weight));\n_reflectedTint = (mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal)) * _weight);\n_reflectedProbe = (_environment * _reflectedTint);\n_reflectedRoughness = _surfaceRoughness;\nif _modelled {\nlet _e111 = _sunColor;\nlet _e112 = _sunShade;","let _e113 = _sunFacing;\n_param141 = _ambient;\n_param142 = (_e111 * (_e112 * _e113));\nlet _e114 = modelOver((&_param141), (&_param142));\n_lit = (_lit + _e114);\n_param143 = _reflectedProbe;","_param144 = _reflectedTint;\n_param145 = _reflectedRoughness;\nmodelReflected((&_param143), (&_param144), (&_param145));\n_reflectedProbe = _param143;\n_reflectedTint = _param144;\n_reflectedRoughness = _param145;\n}","let _e115 = reflectionAir();\n_param146 = _reflectedProbe;\n_param147 = _reflectedTint;\n_param148 = _reflectedRoughness;\n_param149 = _ormOcclusion;\n_param150 = _e115;\nreflectionSurfaceOut((&_param146), (&_param147), (&_param148), (&_param149), (&_param150));\nreturn;","_param151 = vWorldPos_1;\nlet _e116 = driftLightShare((&_param151));\n_driftShare = _e116;","if (unnamed_2.uClustered != 0i) {\nlet _e117 = vWorldPos_1;\n_clusterView = (unnamed_2.uView * vec4<f32>(_e117.x, _e117.y, _e117.z, 1f)).xyz;\n_clusterDepth = -(_clusterView[2u]);\n_clusterHalfH = (max(_clusterDepth, 0.0001f) * unnamed_2.uClusterFrustum[2u]);\n_clusterHalfW = (_clusterHalfH * unnamed_2.uClusterFrustum[3u]);\n_clusterTileX = clamp(i32(floor(((((_clusterView[0u] / _clusterHalfW) + 1f) * 0.5f) * 16f))), 0i, 15i);\n_clusterTileY = clamp(i32(floor(((((_clusterView[1u] / _clusterHalfH) + 1f) * 0.5f) * 9f))), 0i, 8i);\n_clusterSlice = 0i;\nif (_clusterDepth > unnamed_2.uClusterFrustum[0u]) {\n_clusterSlice = clamp(i32(floor(((log((_clusterDepth / unnamed_2.uClusterFrustum[0u])) / log((unnamed_2.uClusterFrustum[1u] / unnamed_2.uClusterFrustum[0u]))) * 24f))), 0i, 23i);\n}\n_clusterBaseTexel = (24576i + (((_clusterTileX + (_clusterTileY * 16i)) + ((_clusterSlice * 16i) * 9i)) * 64i));\n_param152 = _clusterBaseTexel;\nlet _e118 = clusterTexel((&_param152));\n_clusterLights = bitcast<i32>(_e118.x);\n_clusteredArm = true;\n}","_fixtureProfiles = (unnamed_2.uFixtureShape[0u] > 1f);\nlet _e119 = (unnamed_2.uFixtureShape[1u] > 1f);\n_phi16 = _e119;\nif !(_e119) {\n_phi16 = (unnamed_2.uFixtureShape[2u] > 0f);\n}\n_fixtureShapes = _phi16;","if _clusteredArm {\nif (_slot >= _clusterLights) {\nbreak;\n}\nlet _e120 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi17 = _e120;","if _e120 {\n_phi17 = (f32(_slot) >= unnamed_1.uCutout[2u]);\n}\nif _phi17 {\nbreak;\n}\nif ((_slot & 7i) == 0i) {\n_param153 = ((_clusterBaseTexel + 1i) + (_slot >> bitcast<u32>(3i)));\nlet _e121 = clusterTexel((&_param153));\n_packedIndices = _e121;\n}\n_component = ((_slot & 7i) >> bitcast<u32>(1i));\nif (_component == 0i) {\n_local3 = _packedIndices[0u];\n} else {\nif (_component == 1i) {\n_local4 = _packedIndices[1u];\n} else {\nif (_component == 2i) {\n_local5 = _packedIndices[2u];\n} else {\n_local5 = _packedIndices[3u];\n}\n_local4 = _local5;\n}\n_local3 = _local4;\n}\n_pair = _local3;\nif ((_slot & 1i) == 0i) {\n_local6 = (_pair & 65535u);\n} else {\n_local6 = (_pair >> bitcast<u32>(16u));\n}\n_i = bitcast<i32>(_local6);\n_record = (_i * 6i);\n_param154 = _record;\nlet _e122 = clusterTexel((&_param154));\n_rec0_ = _e122;\n_lightPos = vec3<f32>(bitcast<f32>(_rec0_[0u]), bitcast<f32>(_rec0_[1u]), bitcast<f32>(_rec0_[2u]));\n_lightRadius = bitcast<f32>(_rec0_[3u]);","if (length((_lightPos - vWorldPos_1)) >= _lightRadius) {\ncontinue;\n}\n_param155 = (_record + 1i);\nlet _e123 = clusterTexel((&_param155));\n_rec1_ = _e123;\n_lightColor = vec3<f32>(bitcast<f32>(_rec1_[0u]), bitcast<f32>(_rec1_[1u]), bitcast<f32>(_rec1_[2u]));\n_sizeAndWeight = unpack2x16float(_rec1_[3u]);\n_lightSourceRadius = abs(_sizeAndWeight[0u]);\n_lightWeight = _sizeAndWeight[1u];\n_shadowSlot = -1i;\n_lightDir = vec3<f32>(0f, 0f, 0f);\n_lightCone = vec2<f32>(-1f, -2f);","if (unnamed_2.uClustered == 2i) {\nif ((_rec1_[3u] & 32768u) != 0u) {\n_param156 = (_record + 2i);\nlet _e124 = clusterTexel((&_param156));\n_rec2_ = _e124;\n_param157 = (_record + 3i);\nlet _e125 = clusterTexel((&_param157));\n_rec3_ = _e125;\n_param158 = (_record + 4i);\nlet _e126 = clusterTexel((&_param158));\n_rec4_ = _e126;\n_param159 = (_record + 5i);\nlet _e127 = clusterTexel((&_param159));\n_rec5_ = _e127;\nif _clusteredArea {\n_local7 = -1i;\n} else {\n_local7 = i32(bitcast<f32>(_rec2_[0u]));\n}\n_shadowSlot = _local7;\n_areaTwoSided = bitcast<f32>(_rec2_[0u]);\n_lightDir = vec3<f32>(bitcast<f32>(_rec2_[1u]), bitcast<f32>(_rec2_[2u]), bitcast<f32>(_rec2_[3u]));\n_lightCone = vec2<f32>(bitcast<f32>(_rec3_[0u]), bitcast<f32>(_rec3_[1u]));\n_iesProfile = bitcast<f32>(_rec3_[2u]);\n_cookie = bitcast<f32>(_rec3_[3u]);\n_iesAxis = vec3<f32>(bitcast<f32>(_rec4_[0u]), bitcast<f32>(_rec4_[1u]), bitcast<f32>(_rec4_[2u]));\n_lightChannels = bitcast<f32>(_rec4_[3u]);\n_lightExponent = bitcast<f32>(_rec5_[0u]);\n_areaDoors = vec2<f32>(bitcast<f32>(_rec5_[1u]), bitcast<f32>(_rec5_[2u]));\n}\n}","} else {\n_i = _slot;\nif ((_i >= unnamed_2.uLightCount) || (_i >= 16i)) {\nbreak;\n}\nlet _e128 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi18 = _e128;\nif _e128 {\n_phi18 = (f32(_i) >= unnamed_1.uCutout[2u]);","if _clusteredArea {\n_seenCentre = _lightPos;\n_seenHalf = _lightCone;\n_param160 = _seenCentre;\n_param161 = _lightDir;\n_param162 = _iesAxis;\n_param163 = _seenHalf;\n_param164 = _areaDoors;\nlet _e129 = areaBarnDoors((&_param160), (&_param161), (&_param162), (&_param163), (&_param164));\n_seenCentre = _param160;\n_seenHalf = _param163;\nif !(_e129) {\ncontinue;\n}\n_param165 = _n;\n_param166 = _seenCentre;\n_param167 = _lightDir;\n_param168 = _iesAxis;\n_param169 = _seenHalf;\nlet _e130 = areaSignedForm((&_param165), (&_param166), (&_param167), (&_param168), (&_param169));\n_areaForm = _e130;\n_areaWindow = clamp((1f - pow((length((_lightPos - vWorldPos_1)) / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_areaForm = mix(max(0f, _areaForm), abs(_areaForm), _areaTwoSided);\nif (_areaForm > 0f) {\nlet _e131 = _lightColor;\nlet _e132 = _areaWindow;","let _e133 = _areaWindow;\n_param170 = _seenCentre;\n_param171 = _lightDir;\n_param172 = _iesAxis;\n_param173 = _seenHalf;\n_param174 = (_e131 * (_e132 * _e133));\n_param175 = _areaForm;\n_param176 = 1f;\n_param177 = vec3<f32>(1f, 1f, 1f);\n_param178 = _n;\n_param179 = _albedo;\n_param180 = _metal;\n_param181 = _specColor;\n_param182 = _surfaceRoughness;\n_param183 = _modelled;\n_param184 = _lampOpen;\n_param185 = _lampShadowed;\nareaLightAdd((&_param170), (&_param171), (&_param172), (&_param173), (&_param174), (&_param175), (&_param176), (&_param177), (&_param178), (&_param179), (&_param180), (&_param181), (&_param182), (&_param183), (&_param184), (&_param185));\n_lampOpen = _param184;\n_lampShadowed = _param185;\n}\ncontinue;\n}","_param186 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e134 = reliefLampShade((&_param186));\n_shaded = (_shaded * _e134);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e135 = (_lightExponent > 0f);\n_phi19 = _e135;\nif !(_e135) {","_phi19 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi19 {\n_local9 = _falloff;\n} else {\n_local9 = (_falloff * _falloff);\n}\n_shape = ((_local9 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param187 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param188 = _lightSourceRadius;\n_param189 = _dist;\nmodelLight((&_param187), (&_param188), (&_param189));","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e136 = _toEyeLamp;\nlet _e137 = _lampHalfway;\n_param190 = _specColor;\n_param191 = max(dot(_e136, _e137), 0f);\n_param192 = _metal;\nlet _e138 = highlightTint((&_param190), (&_param191), (&_param192));\n_lampSpec = _e138;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e139 = physicalSpecular();\nif _e139 {\nlet _e140 = _n;","let _e141 = _toEyeLamp;\n_param193 = _lampNdh;\n_param194 = _ndl1;\n_param195 = dot(_e140, _e141);\n_param196 = _surfaceRoughness;\n_param197 = _lightSourceRadius;\n_param198 = _dist;\nlet _e142 = physicalLobe((&_param193), (&_param194), (&_param195), (&_param196), (&_param197), (&_param198));","_local10 = _e142;\n} else {\n_param199 = _lampNdh;\n_param200 = _surfaceRoughness;\n_param201 = _lightSourceRadius;\n_param202 = _dist;\nlet _e143 = sphereLobe((&_param199), (&_param200), (&_param201), (&_param202));\n_param203 = _ndl1;\n_param204 = _surfaceRoughness;\nlet _e144 = lobeShare((&_param203), (&_param204));\n_local10 = (_e143 * _e144);\n}\n_lampLobe = _local10;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e145 = _a;","_param205 = _seenCentre1;\n_param206 = _right;\n_param207 = _up;\n_param208 = _seenHalf1;\n_param209 = unnamed_2.uAreaLightSize[_e145].zw;\nlet _e146 = areaBarnDoors((&_param205), (&_param206), (&_param207), (&_param208), (&_param209));\n_seenCentre1 = _param205;\n_seenHalf1 = _param208;\nif !(_e146) {\ncontinue;\n}\n_param210 = _n;\n_param211 = _seenCentre1;\n_param212 = _right;\n_param213 = _up;\n_param214 = _seenHalf1;\nlet _e147 = areaSignedForm((&_param210), (&_param211), (&_param212), (&_param213), (&_param214));","_signedForm = _e147;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local11 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local11 = 0f;\n}\n_backForm = _local11;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e148 = _a;\n_param215 = _seenCentre1;\n_param216 = _right;\n_param217 = _up;\n_param218 = _seenHalf1;\n_param219 = unnamed_2.uAreaLightColor[_e148];","_param220 = _form;\n_param221 = _areaOccl;\n_param222 = _areaGlass;\n_param223 = _n;\n_param224 = _albedo;\n_param225 = _metal;\n_param226 = _specColor;\n_param227 = _surfaceRoughness;\n_param228 = _modelled;\n_param229 = _lampOpen;\n_param230 = _lampShadowed;\nareaLightAdd((&_param215), (&_param216), (&_param217), (&_param218), (&_param219), (&_param220), (&_param221), (&_param222), (&_param223), (&_param224), (&_param225), (&_param226), (&_param227), (&_param228), (&_param229), (&_param230));\n_lampOpen = _param229;\n_lampShadowed = _param230;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e149 = _n;\n_param231 = vWorldPos_1;\n_param232 = -(_e149);\nlet _e150 = driftLightIrradiance((&_param231), (&_param232));\n_glassGlow = (_glassGlow + (_e150 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param233 = vWorldPos_1;\n_param234 = _n;\nlet _e151 = driftLightIrradiance((&_param233), (&_param234));\n_driftField = _e151;\nif _modelled {\n_param235 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e152 = modelIrradiance((&_param235));\n_local12 = _e152;\n} else {\n_local12 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local12);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local13 = _albedo;\n} else {\n_local13 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local13;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param236 = _surfaceAt;\nlet _e153 = emissiveTexel((&_param236));\n_emissiveMapped = (_e153 * unnamed_1.uEmissiveScale);","let _e154 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e154);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param237 = _surfaceAt[2u];\nlet _e155 = fxEmission((&_param237));\n_local14 = _e155;\n} else {\n_local14 = 1f;\n}\n_fxGlow = _local14;","_param238 = _surfaceAt.xy;\n_param239 = _n;\nlet _e156 = overlayGlow((&_param238), (&_param239));\n_lit = (_lit + _e156);","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_away = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param240 = _away;\n_param241 = vWorldPos_1[1u];\nlet _e157 = waterTint((&_param240), (&_param241));\n_taken = _e157;\n_lit = (_lit * _taken);\n_diffuseAlone = (_diffuseAlone * _taken);\n_param242 = _away;\n_param243 = vWorldPos_1[1u];","let _e158 = mediumFog((&_param242), (&_param243));\n_fog = _e158;\n}\nlet _e159 = modelDiffuseAlone();","if _e159 {\n_param244 = (_diffuseAlone * _ormOcclusion);\n_param245 = _fog;\nlet _e160 = modelDiffuseOut((&_param244), (&_param245));\n_param246 = _e160;\n_param247 = 65504f;\nlet _e161 = heldLight((&_param246), (&_param247));\nlet _e162 = skinProfileCode();\noutColor = vec4<f32>(_e161.x, _e161.y, _e161.z, _e162);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e163 = vWorldPos_1;\nlet _e164 = unnamed_2.uCameraPos;","_param248 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param249 = vWorldPos_1[1u];\n_param250 = normalize((_e163 - _e164));\nlet _e165 = mediumGlow((&_param248), (&_param249), (&_param250));\n_glow = _e165;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local15 = (_lit * (1f - _fog));\n} else {\nlet _e166 = _lit;\n_param251 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param252 = vWorldPos_1[1u];\nlet _e167 = upTo((&_param251), (&_param252));\n_param253 = _e167;\nlet _e168 = mediumColorAt((&_param253));\n_local15 = (mix(_e166, _e168, vec3(_fog)) + _glow);\n}\n_param254 = _local15;\nlet _e169 = applyOutputTransform((&_param254));","_shaded1 = _e169;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e170 = (unnamed_1.uLightingEnabled == 0i);\n_phi20 = _e170;\nif _e170 {\n_phi20 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi20 {\n_param255 = _refractN;\n_param256 = _surfaceAt;\n_param257 = _frameAt;\n_param258 = _frameTangents;\nlet _e171 = normalMapped((&_param255), (&_param256), (&_param257), (&_param258));\n_refractN = _e171;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e172 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e172[0].xyz, _e172[1].xyz, _e172[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param259 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param260 = 65504f;\nlet _e173 = heldLight((&_param259), (&_param260));\n_behind = _e173;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e174 = _shaded1;\nlet _e175 = _seen;\nlet _e176 = unnamed_1.uGlassTint;","let _e177 = _glassTransmission;\nlet _e178 = _fresnel1;\n_param261 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e179 = applyOutputTransform((&_param261));\n_shaded1 = (mix(_e174, (_e175 * _e176.xyz), vec3((_e177 * (1f - _e178)))) + _e179);\n} else {\n_shaded1 = _seen;\n}\n}","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e180 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e180.x, _e180.y, _e180.z, (_alpha * _w));\nreturn;\n}","_param262 = _reflectedProbe;\n_param263 = _reflectedTint;\n_param264 = _reflectedRoughness;\n_param265 = _ormOcclusion;\n_param266 = _fog;","reflectionSurfaceOut((&_param262), (&_param263), (&_param264), (&_param265), (&_param266));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e181 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e181.x, _e181.y, _e181.z, 1f);\nreturn;\n}\nlet _e182 = _shaded1;\noutColor = vec4<f32>(_e182.x, _e182.y, _e182.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowLimits: vec2<f32>,\n    uSunLayers: i32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(50) \nvar uClusterTable_t: texture_2d<u32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(54) \nvar uPointGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_tint_s: sampler;\n@group(0) @binding(53) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(44) \nvar uSunShadows_t: texture_2d_array<f32>;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uSunGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(48) \nvar uEnvironment_t: texture_2d_array<f32>;\n@group(0) @binding(49) \nvar uEnvironment_s: sampler;\nvar<private> vNormal_1: vec3<f32>;\n@group(0) @binding(56) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(57) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(55) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxOpen: f32;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(58) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(59) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(51) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(52) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> wxSnow: f32;\nvar<private> wxLevel: f32;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","var _shadowRead: i32;\nvar _layer: i32;\nvar _local10: i32;\nvar _staticGlass: vec3<f32>;\nvar _liveGlass: vec3<f32>;\nvar _param186: f32;\nvar _param187: vec3<f32>;\nvar _param188: f32;\nvar _param189: f32;\nvar _param190: f32;\nvar _param191: f32;\nvar _param192: vec3<f32>;\nvar _param193: f32;\nvar _param194: f32;","var _param195: f32;\nvar _liveOccl: f32;\nvar _liveWeight: f32;\nvar _liveLayer: i32;\nvar _local11: i32;\nvar _param196: f32;\nvar _param197: vec3<f32>;\nvar _param198: f32;\nvar _param199: f32;\nvar _param200: f32;\nvar _param201: f32;\nvar _param202: vec3<f32>;\nvar _param203: f32;\nvar _param204: f32;\nvar _param205: f32;\nvar _lampGlass: vec3<f32>;\nvar _shaded: f32;","var _param206: vec3<f32>;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local12: f32;\nvar _param207: vec3<f32>;\nvar _param208: f32;\nvar _param209: f32;\nvar _lampModelLight: vec3<f32>;\nvar _param210: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param211: vec3<f32>;\nvar _param212: f32;\nvar _param213: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local13: f32;","var _param214: f32;\nvar _param215: f32;\nvar _param216: f32;\nvar _param217: f32;","var _param218: f32;\nvar _param219: f32;\nvar _param220: f32;\nvar _param221: f32;\nvar _param222: f32;\nvar _param223: f32;\nvar _param224: f32;\nvar _param225: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param226: vec3<f32>;\nvar _param227: vec3<f32>;\nvar _param228: vec3<f32>;\nvar _param229: vec2<f32>;\nvar _param230: vec2<f32>;\nvar _signedForm: f32;\nvar _param231: vec3<f32>;\nvar _param232: vec3<f32>;\nvar _param233: vec3<f32>;\nvar _param234: vec3<f32>;\nvar _param235: vec2<f32>;","var _form: f32;\nvar _backForm: f32;\nvar _local14: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _areaCentreVec: vec3<f32>;\nvar _areaCentreDist: f32;\nvar _areaCentreNdl: f32;\nvar _local15: f32;\nvar _areaGrazing: f32;\nvar _areaNormalOffset: f32;\nvar _areaShadowFrom: vec3<f32>;\nvar _areaLayer: i32;\nvar _param236: f32;\nvar _param237: vec3<f32>;\nvar _param238: f32;\nvar _param239: f32;\nvar _param240: vec3<f32>;\nvar _param241: vec3<f32>;\nvar _param242: vec2<f32>;\nvar _param243: f32;\nvar _param244: vec3<f32>;\nvar _param245: f32;\nvar _param246: f32;\nvar _param247: vec3<f32>;\nvar _param248: vec3<f32>;\nvar _param249: vec2<f32>;\nvar _areaLiveLayer: i32;\nvar _param250: f32;\nvar _param251: vec3<f32>;\nvar _param252: f32;\nvar _param253: f32;\nvar _param254: vec3<f32>;\nvar _param255: vec3<f32>;\nvar _param256: vec2<f32>;\nvar _param257: f32;\nvar _param258: vec3<f32>;\nvar _param259: f32;\nvar _param260: f32;\nvar _param261: vec3<f32>;\nvar _param262: vec3<f32>;\nvar _param263: vec2<f32>;\nvar _param264: vec3<f32>;\nvar _param265: vec3<f32>;\nvar _param266: vec3<f32>;\nvar _param267: vec2<f32>;\nvar _param268: vec3<f32>;\nvar _param269: f32;\nvar _param270: f32;\nvar _param271: vec3<f32>;\nvar _param272: vec3<f32>;\nvar _param273: vec3<f32>;\nvar _param274: f32;\nvar _param275: vec3<f32>;\nvar _param276: f32;\nvar _param277: bool;\nvar _param278: vec3<f32>;\nvar _param279: vec3<f32>;","var _param280: vec3<f32>;\nvar _param281: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param282: vec3<f32>;\nvar _param283: vec3<f32>;\nvar _local16: vec3<f32>;\nvar _param284: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local17: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param285: vec3<f32>;\nvar _fxGlow: f32;\nvar _local18: f32;\nvar _param286: f32;","var _param287: vec2<f32>;\nvar _param288: vec3<f32>;","var _fog: f32;\nvar _away: f32;\nvar _taken: vec3<f32>;\nvar _param289: f32;\nvar _param290: f32;\nvar _param291: f32;\nvar _param292: f32;\nvar _param293: vec3<f32>;\nvar _param294: f32;\nvar _param295: vec3<f32>;\nvar _param296: f32;\nvar _glow: vec3<f32>;\nvar _param297: f32;\nvar _param298: f32;\nvar _param299: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local19: vec3<f32>;\nvar _param300: f32;\nvar _param301: f32;\nvar _param302: f32;\nvar _param303: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param304: vec3<f32>;\nvar _param305: vec3<f32>;\nvar _param306: vec2<f32>;\nvar _param307: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param308: vec3<f32>;\nvar _param309: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param310: vec3<f32>;","var _param311: vec3<f32>;\nvar _param312: vec3<f32>;\nvar _param313: f32;\nvar _param314: f32;\nvar _param315: f32;","if (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif ((unnamed_2.uLightFalloff & 1i) == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local8 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local8 = 0f;\n}\n_backNdl = _local8;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_lampsLit = (_lampsLit + 1i);\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_grazing = (1f - _ndl1);\n_normalOffset = ((((0.06f + (_dist * 0.05f)) * _grazing) * _grazing) + 0.02f);\nlet _e134 = vWorldPos_1;\nif ((_thin > 0f) && (_ndl1 <= 0f)) {\n_local9 = -(_n);\n} else {\n_local9 = _n;\n}\n_receiverPoint = (_e134 + (_local9 * _normalOffset));","if ((_layer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e135 = _receiverPoint;\nlet _e136 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e137 = _shadowRead;\nlet _e138 = _shadowRead;\nlet _e139 = _shadowRead;\n_param186 = f32(_layer);\n_param187 = (_e135 - _e136.xyz);\n_param188 = (unnamed_2.uPointShadowProjection[_e137][3u]);\n_param189 = (unnamed_2.uPointShadowNear[_e138][0u]);\n_param190 = (unnamed_2.uPointShadowSize[_e139][0u]);\nlet _e140 = pointGlassTint((&_param186), (&_param187), (&_param188), (&_param189), (&_param190));\n_staticGlass = _e140;\nlet _e141 = _receiverPoint;\nlet _e142 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e143 = _shadowRead;\nlet _e144 = _shadowRead;\nlet _e145 = _shadowRead;\n_param191 = f32(_layer);\n_param192 = (_e141 - _e142.xyz);\n_param193 = (unnamed_2.uPointShadowProjection[_e143][3u]);\n_param194 = (unnamed_2.uPointShadowNear[_e144][0u]);\n_param195 = (unnamed_2.uPointShadowSize[_e145][0u]);\nlet _e146 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param191), (&_param192), (&_param193), (&_param194), (&_param195));\n_occl = mix(1f, _e146, (unnamed_2.uPointShadowWeight[_shadowRead][0u]));\n}\n_liveOccl = 1f;\n_liveWeight = 0f;\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local11 = (unnamed_2.uLivePointShadowLayer[_shadowRead][0u]);\n} else {\n_local11 = -1i;\n}\n_liveLayer = _local11;\nif ((_liveLayer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e147 = _receiverPoint;","let _e148 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e149 = _shadowRead;\nlet _e150 = _shadowRead;\nlet _e151 = _shadowRead;\n_param196 = f32(_liveLayer);\n_param197 = (_e147 - _e148.xyz);\n_param198 = (unnamed_2.uLivePointShadowProjection[_e149][3u]);\n_param199 = (unnamed_2.uLivePointShadowNear[_e150][0u]);\n_param200 = (unnamed_2.uLivePointShadowSize[_e151][0u]);\nlet _e152 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param196), (&_param197), (&_param198), (&_param199), (&_param200));","_liveOccl = _e152;\n_liveWeight = (unnamed_2.uLivePointShadowWeight[_shadowRead][0u]);\nlet _e153 = _receiverPoint;\nlet _e154 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e155 = _shadowRead;\nlet _e156 = _shadowRead;\nlet _e157 = _shadowRead;\n_param201 = f32(_liveLayer);\n_param202 = (_e153 - _e154.xyz);\n_param203 = (unnamed_2.uLivePointShadowProjection[_e155][3u]);\n_param204 = (unnamed_2.uLivePointShadowNear[_e156][0u]);\n_param205 = (unnamed_2.uLivePointShadowSize[_e157][0u]);","let _e158 = pointGlassTint((&_param201), (&_param202), (&_param203), (&_param204), (&_param205));\n_liveGlass = _e158;\n}\n_occl = (_occl * mix(1f, _liveOccl, _liveWeight));\n_lampGlass = (mix(vec3<f32>(1f, 1f, 1f), _staticGlass, vec3((unnamed_2.uPointShadowWeight[_shadowRead][0u]))) * mix(vec3<f32>(1f, 1f, 1f), _liveGlass, vec3(_liveWeight)));\n_shaded = mix(1f, _occl, _shadowWeight);","_param206 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e159 = reliefLampShade((&_param206));\n_shaded = (_shaded * _e159);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e160 = (_lightExponent > 0f);","_phi19 = _e160;\nif !(_e160) {\n_phi19 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi19 {\n_local12 = _falloff;\n} else {\n_local12 = (_falloff * _falloff);\n}\n_shape = ((_local12 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param207 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param208 = _lightSourceRadius;\n_param209 = _dist;\nmodelLight((&_param207), (&_param208), (&_param209));","_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e161 = mDiffuse;\n_param210 = _shaded;\nlet _e162 = modelShade((&_param210));\n_lampShadowed = (_lampShadowed + ((((_e161 * _e162) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e163 = _toEyeLamp;\nlet _e164 = _lampHalfway;\n_param211 = _specColor;\n_param212 = max(dot(_e163, _e164), 0f);","_param213 = _metal;\nlet _e165 = highlightTint((&_param211), (&_param212), (&_param213));\n_lampSpec = _e165;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e166 = physicalSpecular();\nif _e166 {\nlet _e167 = _n;\nlet _e168 = _toEyeLamp;\n_param214 = _lampNdh;\n_param215 = _ndl1;\n_param216 = dot(_e167, _e168);\n_param217 = _surfaceRoughness;\n_param218 = _lightSourceRadius;","_param219 = _dist;","let _e169 = physicalLobe((&_param214), (&_param215), (&_param216), (&_param217), (&_param218), (&_param219));\n_local13 = _e169;\n} else {\n_param220 = _lampNdh;\n_param221 = _surfaceRoughness;","_param222 = _lightSourceRadius;\n_param223 = _dist;\nlet _e170 = sphereLobe((&_param220), (&_param221), (&_param222), (&_param223));\n_param224 = _ndl1;\n_param225 = _surfaceRoughness;\nlet _e171 = lobeShare((&_param224), (&_param225));\n_local13 = (_e170 * _e171);\n}\n_lampLobe = _local13;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e172 = _a;\n_param226 = _seenCentre1;\n_param227 = _right;\n_param228 = _up;\n_param229 = _seenHalf1;\n_param230 = unnamed_2.uAreaLightSize[_e172].zw;\nlet _e173 = areaBarnDoors((&_param226), (&_param227), (&_param228), (&_param229), (&_param230));\n_seenCentre1 = _param226;\n_seenHalf1 = _param229;\nif !(_e173) {\ncontinue;\n}\n_param231 = _n;\n_param232 = _seenCentre1;\n_param233 = _right;","_param235 = _seenHalf1;\nlet _e174 = areaSignedForm((&_param231), (&_param232), (&_param233), (&_param234), (&_param235));\n_signedForm = _e174;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local14 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local14 = 0f;\n}\n_backForm = _local14;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_areaCentreVec = (_centre - vWorldPos_1);\n_areaCentreDist = length(_areaCentreVec);","_local15 = max(dot(_n, (_areaCentreVec / vec3(_areaCentreDist))), 0f);\n} else {\n_local15 = 0f;\n}\n_areaCentreNdl = _local15;\n_areaGrazing = (1f - _areaCentreNdl);\n_areaNormalOffset = ((((0.06f + (_areaCentreDist * 0.05f)) * _areaGrazing) * _areaGrazing) + 0.02f);\n_areaShadowFrom = ((vWorldPos_1 + (_n * _areaNormalOffset)) - _centre);\n_areaLayer = (unnamed_2.uAreaShadowLayer[_a][0u]);\nif (_areaLayer >= 0i) {\nlet _e175 = _a;\nlet _e176 = _a;\n_param236 = f32(_areaLayer);\n_param237 = _areaShadowFrom;\n_param238 = (unnamed_2.uAreaShadowFar[_e175][0u]);\n_param239 = (unnamed_2.uAreaShadowNear[_e176][0u]);\n_param240 = _right;\n_param241 = _up;\n_param242 = _halfSize;\nlet _e177 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param236), (&_param237), (&_param238), (&_param239), (&_param240), (&_param241), (&_param242));\n_areaOccl = mix(1f, _e177, (unnamed_2.uAreaShadowWeight[_a][0u]));\nlet _e178 = _a;\nlet _e179 = _a;\n_param243 = f32(_areaLayer);\n_param244 = _areaShadowFrom;\n_param245 = (unnamed_2.uAreaShadowFar[_e178][0u]);\n_param246 = (unnamed_2.uAreaShadowNear[_e179][0u]);\n_param247 = _right;\n_param248 = _up;\n_param249 = _halfSize;\nlet _e180 = areaGlassTint((&_param243), (&_param244), (&_param245), (&_param246), (&_param247), (&_param248), (&_param249));\n_areaGlass = mix(vec3<f32>(1f, 1f, 1f), _e180, vec3((unnamed_2.uAreaShadowWeight[_a][0u])));\n}\n_areaLiveLayer = (unnamed_2.uLiveAreaShadowLayer[_a][0u]);\nif (_areaLiveLayer >= 0i) {\nlet _e181 = _a;\nlet _e182 = _a;\n_param250 = f32(_areaLiveLayer);\n_param251 = _areaShadowFrom;\n_param252 = (unnamed_2.uLiveAreaShadowFar[_e181][0u]);\n_param253 = (unnamed_2.uLiveAreaShadowNear[_e182][0u]);\n_param254 = _right;\n_param255 = _up;\n_param256 = _halfSize;\nlet _e183 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param250), (&_param251), (&_param252), (&_param253), (&_param254), (&_param255), (&_param256));\n_areaOccl = (_areaOccl * mix(1f, _e183, (unnamed_2.uLiveAreaShadowWeight[_a][0u])));\nlet _e184 = _a;\nlet _e185 = _a;\n_param257 = f32(_areaLiveLayer);\n_param258 = _areaShadowFrom;\n_param259 = (unnamed_2.uLiveAreaShadowFar[_e184][0u]);\n_param260 = (unnamed_2.uLiveAreaShadowNear[_e185][0u]);\n_param261 = _right;\n_param262 = _up;\n_param263 = _halfSize;\nlet _e186 = areaGlassTint((&_param257), (&_param258), (&_param259), (&_param260), (&_param261), (&_param262), (&_param263));\n_areaGlass = (_areaGlass * mix(vec3<f32>(1f, 1f, 1f), _e186, vec3((unnamed_2.uLiveAreaShadowWeight[_a][0u]))));\n}\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e187 = _a;\n_param264 = _seenCentre1;\n_param265 = _right;\n_param266 = _up;\n_param267 = _seenHalf1;\n_param268 = unnamed_2.uAreaLightColor[_e187];\n_param269 = _form;\n_param270 = _areaOccl;\n_param271 = _areaGlass;\n_param272 = _n;\n_param273 = _albedo;\n_param274 = _metal;\n_param275 = _specColor;\n_param276 = _surfaceRoughness;\n_param277 = _modelled;\n_param278 = _lampOpen;\n_param279 = _lampShadowed;\nareaLightAdd((&_param264), (&_param265), (&_param266), (&_param267), (&_param268), (&_param269), (&_param270), (&_param271), (&_param272), (&_param273), (&_param274), (&_param275), (&_param276), (&_param277), (&_param278), (&_param279));\n_lampOpen = _param278;\n_lampShadowed = _param279;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e188 = _n;\n_param280 = vWorldPos_1;\n_param281 = -(_e188);\nlet _e189 = driftLightIrradiance((&_param280), (&_param281));\n_glassGlow = (_glassGlow + (_e189 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param282 = vWorldPos_1;\n_param283 = _n;\nlet _e190 = driftLightIrradiance((&_param282), (&_param283));\n_driftField = _e190;\nif _modelled {\n_param284 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e191 = modelIrradiance((&_param284));\n_local16 = _e191;\n} else {\n_local16 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local16);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local17 = _albedo;\n} else {\n_local17 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local17;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param285 = _surfaceAt;\nlet _e192 = emissiveTexel((&_param285));","_emissiveMapped = (_e192 * unnamed_1.uEmissiveScale);","let _e193 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e193);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param286 = _surfaceAt[2u];\nlet _e194 = fxEmission((&_param286));\n_local18 = _e194;\n} else {\n_local18 = 1f;\n}\n_fxGlow = _local18;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param287 = _surfaceAt.xy;\n_param288 = _n;\nlet _e195 = overlayGlow((&_param287), (&_param288));","_lit = (_lit + _e195);","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_away = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param289 = _away;\n_param290 = vWorldPos_1[1u];\nlet _e196 = waterTint((&_param289), (&_param290));\n_taken = _e196;\n_lit = (_lit * _taken);\n_diffuseAlone = (_diffuseAlone * _taken);\n_param291 = _away;\n_param292 = vWorldPos_1[1u];\nlet _e197 = mediumFog((&_param291), (&_param292));\n_fog = _e197;\n}\nlet _e198 = modelDiffuseAlone();\nif _e198 {\n_param293 = (_diffuseAlone * _ormOcclusion);\n_param294 = _fog;\nlet _e199 = modelDiffuseOut((&_param293), (&_param294));\n_param295 = _e199;\n_param296 = 65504f;\nlet _e200 = heldLight((&_param295), (&_param296));\nlet _e201 = skinProfileCode();\noutColor = vec4<f32>(_e200.x, _e200.y, _e200.z, _e201);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e202 = vWorldPos_1;\nlet _e203 = unnamed_2.uCameraPos;\n_param297 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param298 = vWorldPos_1[1u];","_param299 = normalize((_e202 - _e203));\nlet _e204 = mediumGlow((&_param297), (&_param298), (&_param299));\n_glow = _e204;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local19 = (_lit * (1f - _fog));\n} else {\nlet _e205 = _lit;\n_param300 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param301 = vWorldPos_1[1u];\nlet _e206 = upTo((&_param300), (&_param301));\n_param302 = _e206;\nlet _e207 = mediumColorAt((&_param302));\n_local19 = (mix(_e205, _e207, vec3(_fog)) + _glow);\n}\n_param303 = _local19;\nlet _e208 = applyOutputTransform((&_param303));\n_shaded1 = _e208;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e209 = (unnamed_1.uLightingEnabled == 0i);\n_phi20 = _e209;\nif _e209 {\n_phi20 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi20 {\n_param304 = _refractN;\n_param305 = _surfaceAt;\n_param306 = _frameAt;\n_param307 = _frameTangents;\nlet _e210 = normalMapped((&_param304), (&_param305), (&_param306), (&_param307));\n_refractN = _e210;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e211 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e211[0].xyz, _e211[1].xyz, _e211[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param308 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param309 = 65504f;\nlet _e212 = heldLight((&_param308), (&_param309));\n_behind = _e212;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e213 = _shaded1;\nlet _e214 = _seen;\nlet _e215 = unnamed_1.uGlassTint;\nlet _e216 = _glassTransmission;","let _e217 = _fresnel1;\n_param310 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));","let _e218 = applyOutputTransform((&_param310));\n_shaded1 = (mix(_e213, (_e214 * _e215.xyz), vec3((_e216 * (1f - _e217)))) + _e218);\n} else {\n_shaded1 = _seen;\n}\n}","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e219 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e219.x, _e219.y, _e219.z, (_alpha * _w));\nreturn;\n}","_param311 = _reflectedProbe;\n_param312 = _reflectedTint;\n_param313 = _reflectedRoughness;\n_param314 = _ormOcclusion;\n_param315 = _fog;\nreflectionSurfaceOut((&_param311), (&_param312), (&_param313), (&_param314), (&_param315));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e220 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e220.x, _e220.y, _e220.z, 1f);\nreturn;\n}\nlet _e221 = _shaded1;\noutColor = vec4<f32>(_e221.x, _e221.y, _e221.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","if (unnamed_2.uNightEmissive > 0f) {\n_lit = (_lit + (((((_emissiveTint * _emissiveMapped) * unnamed_2.uNightEmissive) * unnamed_1.uEmission[2u]) * vEmissive_1) * max(-(_sunDot), 0f)));","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowLimits: vec2<f32>,\n    uSunLayers: i32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowLimits: vec2<f32>,\n    uSunLayers: i32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowLimits: vec2<f32>,\n    uSunLayers: i32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowLimits: vec2<f32>,\n    uSunLayers: i32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwater: vec4<f32>,\n    uUnderwaterRise: vec4<f32>,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n    uWeather: array<vec4<f32>, 5>,\n}","struct ViewUniforms {\n    uViewProj: mat4x4<f32>,\n    uLightViewProj: mat4x4<f32>,\n    uSceneTime: f32,\n    uWindDirection: vec2<f32>,\n    uWindSpeed: f32,\n    uWindGust: f32,\n    uWindTime: f32,\n    uWindSpatialPhase: vec2<f32>,\n}","struct Uniforms {\n    uHasTangents: i32,\n    uUvScale: vec2<f32>,\n    uUvOffset: vec2<f32>,\n    uShared: vec4<f32>,\n    uModel: mat4x4<f32>,\n    uTint: vec3<f32>,\n}","struct gl_PerVertex {\n    @builtin(position) gl_Position: vec4<f32>,\n    gl_PointSize: f32,\n}","struct VertexOutput {\n    @location(2) member: vec3<f32>,\n    @location(0) member_1: vec3<f32>,\n    @location(5) member_2: vec4<f32>,\n    @location(1) @interpolate(perspective, centroid) member_3: vec3<f32>,\n    @location(3) @interpolate(perspective, centroid) member_4: f32,\n    @location(4) @interpolate(perspective, centroid) member_5: f32,\n    @location(6) member_6: vec3<f32>,\n    @location(7) @interpolate(perspective, centroid) member_7: vec3<f32>,\n    @location(8) @interpolate(perspective, centroid) member_8: f32,\n    @location(9) member_9: f32,\n    @location(10) member_10: f32,\n    @location(11) member_11: vec4<f32>,\n    @location(12) @interpolate(perspective, centroid) member_12: f32,\n    @location(13) @interpolate(perspective, centroid) member_13: f32,\n    @location(14) @interpolate(perspective, centroid) member_14: f32,\n    @location(15) @interpolate(flat) member_15: i32,\n    @builtin(position) gl_Position: vec4<f32>,\n}","@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);","fn channelBend(_worldPos: ptr<function, vec3<f32>>, _sway: ptr<function, f32>) -> vec3<f32> {\nvar _phase: f32;\nvar _bend: f32;\nif ((*_sway) <= 0f) {\nreturn (*_worldPos);\n}\n_phase = (dot((*_worldPos).xz, unnamed.uWindSpatialPhase) + unnamed.uWindTime);\n_bend = (((unnamed.uWindSpeed + unnamed.uWindGust) * sin(_phase)) * (*_sway));\nreturn vec3<f32>(((*_worldPos)[0u] + (unnamed.uWindDirection[0u] * _bend)), (*_worldPos)[1u], ((*_worldPos)[2u] + (unnamed.uWindDirection[1u] * _bend)));\n}","fn main_1() {\nvar _baseNormal: vec3<f32>;","var _basePosition: vec3<f32>;","var _local: vec4<f32>;\nvar _localNormal: vec3<f32>;","var _localTangent: vec3<f32>;\nvar _model: mat4x4<f32>;","var _tint: vec3<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _worldNormal: vec3<f32>;\nvar _worldTangent: vec3<f32>;\nvar _folds: f32;\nvar _lightPos: vec4<f32>;\n_baseNormal = aNormal_1;\n_basePosition = aPosition_1;","let _e = _basePosition;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_localNormal = _baseNormal;\n_localTangent = aTangent_1.xyz;\n_model = unnamed_1.uModel;\n_tint = unnamed_1.uTint;\n_world = (_model * _local);\n_param = _world.xyz;\n_param1 = aChannel_1[0u];\nlet _e1 = channelBend((&_param), (&_param1));\n_bent = _e1;\nlet _e2 = _bent;\n_world = vec4<f32>(_e2.x, _e2.y, _e2.z, _world[3u]);\nlet _e3 = _model;\n_worldNormal = (mat3x3<f32>(_e3[0].xyz, _e3[1].xyz, _e3[2].xyz) * _localNormal);\nlet _e4 = _model;\n_worldTangent = (mat3x3<f32>(_e4[0].xyz, _e4[1].xyz, _e4[2].xyz) * _localTangent);\n_folds = 0f;\nvWorldPos = _world.xyz;\nvNormal = _worldNormal;\n_lightPos = (unnamed.uLightViewProj * _world);\nlet _e5 = (_lightPos.xyz / vec3(max(_lightPos[3u], 0.000001f)));\nvLightPos = vec4<f32>(_e5.x, _e5.y, _e5.z, (1f + _folds));\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e6 = ((aUv_1.xy * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e6.x, _e6.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e7 = _worldTangent;\nvTangent = vec4<f32>(_e7.x, _e7.y, _e7.z, aTangent_1[3u]);\nvSkyDirect = aChannel_1[1u];\nvAlpha = aChannel_1[2u];\nvThickness = aChannel_1[3u];\nvHasTangents = unnamed_1.uHasTangents;","unnamed_2.gl_Position = (unnamed.uViewProj * _world);\nreturn;\n}","@vertex \nfn main(@location(1) aNormal: vec3<f32>, @location(0) aPosition: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(13) aChannel: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32, @location(8) aGrain: f32, @location(9) aRelief: f32) -> VertexOutput {\naNormal_1 = aNormal;\naPosition_1 = aPosition;\naTangent_1 = aTangent;\naChannel_1 = aChannel;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\naGrain_1 = aGrain;\naRelief_1 = aRelief;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}","@id(0) override SKIN_EIGHT: bool = false;\n@id(1) override CLOTH_BOUND: bool = false;","var<private> clothFolds: f32;\n@group(0) @binding(16) \nvar uJointPalette_t: texture_2d<f32>;\nvar<private> aJoints_1: vec4<f32>;\nvar<private> aWeights_1: vec4<f32>;\nvar<private> aJoints2_1: vec4<f32>;\nvar<private> aWeights2_1: vec4<f32>;\n@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\n@group(0) @binding(20) \nvar uClothParticles_t: texture_2d<f32>;\n@group(0) @binding(22) \nvar uClothRest_t: texture_2d<f32>;\n@group(0) @binding(18) \nvar uClothBinding_t: texture_2d<f32>;\nvar<private> gl_VertexIndex_1: i32;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uJointPalette_s: sampler;\n@group(0) @binding(19) \nvar uClothBinding_s: sampler;\n@group(0) @binding(21) \nvar uClothParticles_s: sampler;\n@group(0) @binding(23) \nvar uClothRest_s: sampler;","fn clothTexel(_i: ptr<function, i32>, _width: ptr<function, i32>) -> vec2<i32> {\nlet _e = (*_i);\nlet _e1 = (*_width);\nreturn vec2<i32>((_e - (i32(floor((f32(_e) / f32(_e1)))) * _e1)), ((*_i) / (*_width)));\n}","fn clothParticle(_i: ptr<function, i32>) -> vec3<f32> {\nvar _param: i32;\nvar _param1: i32;\nlet _e = textureDimensions(uClothParticles_t, 0i);\n_param = (*_i);\n_param1 = vec2<i32>(_e).x;\nlet _e1 = clothTexel((&_param), (&_param1));\nreturn textureLoad(uClothParticles_t, _e1, 0i).xyz;\n}","fn clothLean(_i: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _p: ptr<function, vec3<f32>>, _share: ptr<function, f32>, _turn: ptr<function, mat3x3<f32>>, _drawn: ptr<function, vec3<f32>>) -> f32 {\nvar _width: i32;\nvar _four: vec4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _was: vec4<f32>;\nvar _param2: i32;\nvar _param3: i32;\nvar _faced: vec3<f32>;\nvar _param4: i32;\nvar _param5: i32;\nvar _edge: vec3<f32>;\nvar _param6: i32;\nvar _param7: i32;\nvar _n: vec3<f32>;\nvar _param8: i32;\nvar _param9: i32;\nvar _size: f32;","var _say: f32;\nvar _t: vec3<f32>;\n_width = vec2<i32>(textureDimensions(uClothRest_t, 0i)).x;\n_param = ((*_i) * 3i);\n_param1 = _width;\nlet _e = clothTexel((&_param), (&_param1));\n_four = textureLoad(uClothRest_t, _e, 0i);\n_param2 = (((*_i) * 3i) + 1i);\n_param3 = _width;\nlet _e1 = clothTexel((&_param2), (&_param3));\n_was = textureLoad(uClothRest_t, _e1, 0i);\n_param4 = (((*_i) * 3i) + 2i);\n_param5 = _width;\nlet _e2 = clothTexel((&_param4), (&_param5));\n_faced = textureLoad(uClothRest_t, _e2, 0i).xyz;\n_param6 = i32(_four[2u]);","let _e3 = clothParticle((&_param6));\n_param7 = i32(_four[0u]);\nlet _e4 = clothParticle((&_param7));\n_edge = (_e3 - _e4);\nlet _e5 = _edge;\n_param8 = i32(_four[3u]);\nlet _e6 = clothParticle((&_param8));\n_param9 = i32(_four[1u]);\nlet _e7 = clothParticle((&_param9));\n_n = cross(_e5, (_e6 - _e7));\n_size = length(_n);\n_say = ((*_share) * min(1f, (_size * _was[3u])));\n_n = (_n / vec3(max(_size, 0.000000000001f)));\n_t = (_edge / vec3(max(length(_edge), 0.000000000001f)));\nlet _e8 = _t;\nlet _e9 = cross(_n, _t);\nlet _e10 = _n;\nlet _e11 = _was.xyz;\nlet _e12 = cross(_faced, _was.xyz);\nlet _e13 = _faced;\nlet _e14 = ((mat3x3<f32>(vec3<f32>(_e8.x, _e8.y, _e8.z), vec3<f32>(_e9.x, _e9.y, _e9.z), vec3<f32>(_e10.x, _e10.y, _e10.z)) * transpose(mat3x3<f32>(vec3<f32>(_e11.x, _e11.y, _e11.z), vec3<f32>(_e12.x, _e12.y, _e12.z), vec3<f32>(_e13.x, _e13.y, _e13.z)))) * _say);\nlet _e15 = (*_turn);\n(*_turn) = mat3x3<f32>((_e15[0] + _e14[0]), (_e15[1] + _e14[1]), (_e15[2] + _e14[2]));\n(*_drawn) = ((*_drawn) + (_n * (dot(((*_at) - (*_p)), _n) * _say)));\nreturn _say;\n}","fn clothSqueezed(_i: ptr<function, i32>) -> f32 {\nvar _param: i32;\nvar _param1: i32;\nlet _e = textureDimensions(uClothParticles_t, 0i);\n_param = (*_i);\n_param1 = vec2<i32>(_e).x;\nlet _e1 = clothTexel((&_param), (&_param1));\nreturn textureLoad(uClothParticles_t, _e1, 0i).w;\n}","fn clothPlace(_position: ptr<function, vec3<f32>>, _turn: ptr<function, mat3x3<f32>>) -> f32 {\nvar _bindingWidth: i32;\nvar _indices: vec4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _at: vec2<f32>;","var _param2: i32;\nvar _param3: i32;\nvar _off: vec3<f32>;\nvar _param4: i32;\nvar _param5: i32;\nvar _a: i32;\nvar _b: i32;\nvar _c: i32;\nvar _pa: vec3<f32>;\nvar _param6: i32;\nvar _pb: vec3<f32>;\nvar _param7: i32;\nvar _pc: vec3<f32>;\nvar _param8: i32;\nvar _by: vec3<f32>;\nvar _p: vec3<f32>;\nvar _share: vec3<f32>;\nvar _param9: i32;\nvar _param10: i32;","var _param11: i32;\nvar _leaned: mat3x3<f32>;\nvar _drawn: vec3<f32>;\nvar _say: f32;\nvar _param12: i32;\nvar _param13: vec3<f32>;\nvar _param14: vec3<f32>;","var _param15: f32;\nvar _param16: mat3x3<f32>;\nvar _param17: vec3<f32>;\nvar _param18: i32;\nvar _param19: vec3<f32>;\nvar _param20: vec3<f32>;\nvar _param21: f32;\nvar _param22: mat3x3<f32>;\nvar _param23: vec3<f32>;\nvar _param24: i32;\nvar _param25: vec3<f32>;","var _param26: vec3<f32>;\nvar _param27: f32;\nvar _param28: mat3x3<f32>;\nvar _param29: vec3<f32>;\nvar _whole: f32;","_bindingWidth = vec2<i32>(textureDimensions(uClothBinding_t, 0i)).x;\n_param = (gl_VertexIndex_1 * 3i);","_param1 = _bindingWidth;\nlet _e = clothTexel((&_param), (&_param1));\n_indices = textureLoad(uClothBinding_t, _e, 0i);\n_param2 = ((gl_VertexIndex_1 * 3i) + 1i);\n_param3 = _bindingWidth;\nlet _e1 = clothTexel((&_param2), (&_param3));\n_at = textureLoad(uClothBinding_t, _e1, 0i).xy;\n_param4 = ((gl_VertexIndex_1 * 3i) + 2i);\n_param5 = _bindingWidth;\nlet _e2 = clothTexel((&_param4), (&_param5));\n_off = textureLoad(uClothBinding_t, _e2, 0i).xyz;\n_a = i32(_indices[0u]);\n_b = i32(_indices[1u]);\n_c = i32(_indices[2u]);\n_param6 = _a;\nlet _e3 = clothParticle((&_param6));\n_pa = _e3;\nif ((_a == _b) && (_b == _c)) {\n(*_position) = _pa;\n(*_turn) = mat3x3<f32>(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3<f32>(0f, 0f, 1f));\nreturn _indices[3u];\n}\n_param7 = _b;\nlet _e4 = clothParticle((&_param7));\n_pb = _e4;","_param8 = _c;\nlet _e5 = clothParticle((&_param8));\n_pc = _e5;\n_by = vec3<f32>(((1f - _at[0u]) - _at[1u]), _at[0u], _at[1u]);\n_p = (((_pa * _by[0u]) + (_pb * _by[1u])) + (_pc * _by[2u]));\n_share = max(_by, vec3<f32>(0f, 0f, 0f));\n_share = (_share / vec3(((_share[0u] + _share[1u]) + _share[2u])));\nlet _e6 = _share;\n_param9 = _a;","let _e7 = clothSqueezed((&_param9));\n_param10 = _b;\nlet _e8 = clothSqueezed((&_param10));\n_param11 = _c;\nlet _e9 = clothSqueezed((&_param11));\nclothFolds = dot(_e6, vec3<f32>(_e7, _e8, _e9));\n_leaned = mat3x3<f32>(vec3<f32>(0f, 0f, 0f), vec3<f32>(0f, 0f, 0f), vec3<f32>(0f, 0f, 0f));\n_drawn = vec3<f32>(0f, 0f, 0f);\n_param12 = _a;\n_param13 = _pa;\n_param14 = _p;\n_param15 = _share[0u];","_param16 = _leaned;\n_param17 = _drawn;\nlet _e10 = clothLean((&_param12), (&_param13), (&_param14), (&_param15), (&_param16), (&_param17));\n_leaned = _param16;\n_drawn = _param17;\n_say = _e10;\n_param18 = _b;\n_param19 = _pb;\n_param20 = _p;\n_param21 = _share[1u];\n_param22 = _leaned;\n_param23 = _drawn;\nlet _e11 = clothLean((&_param18), (&_param19), (&_param20), (&_param21), (&_param22), (&_param23));\n_leaned = _param22;\n_drawn = _param23;\n_say = (_say + _e11);\n_param24 = _c;\n_param25 = _pc;\n_param26 = _p;","_param27 = _share[2u];\n_param28 = _leaned;\n_param29 = _drawn;\nlet _e12 = clothLean((&_param24), (&_param25), (&_param26), (&_param27), (&_param28), (&_param29));\n_leaned = _param28;\n_drawn = _param29;\n_say = (_say + _e12);\n_whole = (1f / max(_say, 0.000001f));\n(*_turn) = (_leaned * _whole);\n(*_position) = ((_p + (_drawn * (_whole * 0.5f))) + ((*_turn) * _off));\nreturn _indices[3u];\n}","fn jointMatrix(_index: ptr<function, i32>) -> mat4x4<f32> {\nvar _x: i32;\n_x = ((*_index) * 4i);\nlet _e = textureLoad(uJointPalette_t, vec2<i32>(_x, 0i), 0i);\nlet _e1 = textureLoad(uJointPalette_t, vec2<i32>((_x + 1i), 0i), 0i);\nlet _e2 = textureLoad(uJointPalette_t, vec2<i32>((_x + 2i), 0i), 0i);\nlet _e3 = textureLoad(uJointPalette_t, vec2<i32>((_x + 3i), 0i), 0i);\nreturn mat4x4<f32>(vec4<f32>(_e.x, _e.y, _e.z, _e.w), vec4<f32>(_e1.x, _e1.y, _e1.z, _e1.w), vec4<f32>(_e2.x, _e2.y, _e2.z, _e2.w), vec4<f32>(_e3.x, _e3.y, _e3.z, _e3.w));\n}","fn quatMul(_a: ptr<function, vec4<f32>>, _b: ptr<function, vec4<f32>>) -> vec4<f32> {\nlet _e = ((((*_b).xyz * (*_a)[3u]) + ((*_a).xyz * (*_b)[3u])) + cross((*_a).xyz, (*_b).xyz));","return vec4<f32>(_e.x, _e.y, _e.z, (((*_a)[3u] * (*_b)[3u]) - dot((*_a).xyz, (*_b).xyz)));\n}","fn jointRotation(_m: ptr<function, mat4x4<f32>>) -> vec4<f32> {\nvar _x: vec3<f32>;\nvar _y: vec3<f32>;\nvar _z: vec3<f32>;\nvar _trace: f32;\nvar _s: f32;\nvar _s1: f32;\nvar _s2: f32;\nvar _s3: f32;\nvar _phi: bool;\n_x = normalize((*_m)[0].xyz);\n_y = normalize((*_m)[1].xyz);\n_z = normalize((*_m)[2].xyz);\n_trace = ((_x[0u] + _y[1u]) + _z[2u]);\nif (_trace > 0f) {\n_s = (sqrt((_trace + 1f)) * 2f);","return vec4<f32>(((_y[2u] - _z[1u]) / _s), ((_z[0u] - _x[2u]) / _s), ((_x[1u] - _y[0u]) / _s), (0.25f * _s));\n}\nlet _e = (_x[0u] > _y[1u]);\n_phi = _e;\nif _e {\n_phi = (_x[0u] > _z[2u]);","}\nif _phi {\n_s1 = (sqrt((((1f + _x[0u]) - _y[1u]) - _z[2u])) * 2f);\nreturn vec4<f32>((0.25f * _s1), ((_y[0u] + _x[1u]) / _s1), ((_z[0u] + _x[2u]) / _s1), ((_y[2u] - _z[1u]) / _s1));\n}\nif (_y[1u] > _z[2u]) {\n_s2 = (sqrt((((1f + _y[1u]) - _x[0u]) - _z[2u])) * 2f);\nreturn vec4<f32>(((_y[0u] + _x[1u]) / _s2), (0.25f * _s2), ((_z[1u] + _y[2u]) / _s2), ((_z[0u] - _x[2u]) / _s2));\n}\n_s3 = (sqrt((((1f + _z[2u]) - _x[0u]) - _y[1u])) * 2f);\nreturn vec4<f32>(((_z[0u] + _x[2u]) / _s3), ((_z[1u] + _y[2u]) / _s3), (0.25f * _s3), ((_x[1u] - _y[0u]) / _s3));\n}","fn blendDual(_index: ptr<function, i32>, _weight: ptr<function, f32>, _pivot: ptr<function, vec4<f32>>, _real: ptr<function, vec4<f32>>, _dual: ptr<function, vec4<f32>>, _scale: ptr<function, f32>) {\nvar _m: mat4x4<f32>;\nvar _param: i32;\nvar _q: vec4<f32>;\nvar _param1: mat4x4<f32>;\nvar _param2: vec4<f32>;\nvar _param3: vec4<f32>;\n_param = (*_index);\nlet _e = jointMatrix((&_param));\n_m = _e;\n_param1 = _m;","let _e1 = jointRotation((&_param1));\n_q = _e1;\nif (dot(_q, (*_pivot)) < 0f) {","_q = -(_q);\n}\n(*_real) = ((*_real) + (_q * (*_weight)));\nlet _e2 = _m[3].xyz;\n_param2 = vec4<f32>(_e2.x, _e2.y, _e2.z, 0f);\n_param3 = _q;\nlet _e3 = quatMul((&_param2), (&_param3));","(*_dual) = ((*_dual) + (_e3 * (0.5f * (*_weight))));\n(*_scale) = ((*_scale) + (length(_m[0].xyz) * (*_weight)));\nreturn;\n}","fn skinDualMatrix() -> mat4x4<f32> {\nvar _pivot: vec4<f32>;\nvar _param: i32;\nvar _param1: mat4x4<f32>;\nvar _real: vec4<f32>;\nvar _dual: vec4<f32>;\nvar _scale: f32;\nvar _param2: i32;\nvar _param3: f32;\nvar _param4: vec4<f32>;\nvar _param5: vec4<f32>;\nvar _param6: vec4<f32>;\nvar _param7: f32;\nvar _param8: i32;\nvar _param9: f32;\nvar _param10: vec4<f32>;\nvar _param11: vec4<f32>;\nvar _param12: vec4<f32>;\nvar _param13: f32;\nvar _param14: i32;","var _param15: f32;\nvar _param16: vec4<f32>;\nvar _param17: vec4<f32>;\nvar _param18: vec4<f32>;\nvar _param19: f32;\nvar _param20: i32;\nvar _param21: f32;\nvar _param22: vec4<f32>;\nvar _param23: vec4<f32>;\nvar _param24: vec4<f32>;\nvar _param25: f32;","var _param26: i32;\nvar _param27: f32;\nvar _param28: vec4<f32>;\nvar _param29: vec4<f32>;\nvar _param30: vec4<f32>;\nvar _param31: f32;\nvar _param32: i32;\nvar _param33: f32;\nvar _param34: vec4<f32>;\nvar _param35: vec4<f32>;","var _param36: vec4<f32>;\nvar _param37: f32;\nvar _param38: i32;\nvar _param39: f32;\nvar _param40: vec4<f32>;\nvar _param41: vec4<f32>;\nvar _param42: vec4<f32>;\nvar _param43: f32;\nvar _param44: i32;\nvar _param45: f32;\nvar _param46: vec4<f32>;\nvar _param47: vec4<f32>;\nvar _param48: vec4<f32>;\nvar _param49: f32;","var _size: f32;","var _q: vec4<f32>;\nvar _d: vec4<f32>;\nvar _t: vec3<f32>;\nvar _param50: vec4<f32>;\nvar _param51: vec4<f32>;\nvar _xx: f32;\nvar _yy: f32;\nvar _zz: f32;\nvar _xy: f32;\nvar _xz: f32;\nvar _yz: f32;\nvar _wx: f32;\nvar _wy: f32;\nvar _wz: f32;\n_param = i32(aJoints_1[0u]);\nlet _e = jointMatrix((&_param));\n_param1 = _e;\nlet _e1 = jointRotation((&_param1));\n_pivot = _e1;\n_real = vec4<f32>(0f, 0f, 0f, 0f);\n_dual = vec4<f32>(0f, 0f, 0f, 0f);\n_scale = 0f;","_param2 = i32(aJoints_1[0u]);\n_param3 = aWeights_1[0u];\n_param4 = _pivot;\n_param5 = _real;\n_param6 = _dual;","_param7 = _scale;\nblendDual((&_param2), (&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\n_real = _param5;\n_dual = _param6;\n_scale = _param7;\n_param8 = i32(aJoints_1[1u]);\n_param9 = aWeights_1[1u];\n_param10 = _pivot;\n_param11 = _real;\n_param12 = _dual;\n_param13 = _scale;\nblendDual((&_param8), (&_param9), (&_param10), (&_param11), (&_param12), (&_param13));\n_real = _param11;\n_dual = _param12;\n_scale = _param13;\n_param14 = i32(aJoints_1[2u]);\n_param15 = aWeights_1[2u];\n_param16 = _pivot;\n_param17 = _real;\n_param18 = _dual;\n_param19 = _scale;\nblendDual((&_param14), (&_param15), (&_param16), (&_param17), (&_param18), (&_param19));\n_real = _param17;\n_dual = _param18;\n_scale = _param19;\n_param20 = i32(aJoints_1[3u]);\n_param21 = aWeights_1[3u];","_param22 = _pivot;\n_param23 = _real;\n_param24 = _dual;\n_param25 = _scale;\nblendDual((&_param20), (&_param21), (&_param22), (&_param23), (&_param24), (&_param25));\n_real = _param23;\n_dual = _param24;\n_scale = _param25;","if SKIN_EIGHT {","_param26 = i32(aJoints2_1[0u]);\n_param27 = aWeights2_1[0u];\n_param28 = _pivot;\n_param29 = _real;\n_param30 = _dual;\n_param31 = _scale;\nblendDual((&_param26), (&_param27), (&_param28), (&_param29), (&_param30), (&_param31));\n_real = _param29;\n_dual = _param30;\n_scale = _param31;\n_param32 = i32(aJoints2_1[1u]);\n_param33 = aWeights2_1[1u];\n_param34 = _pivot;\n_param35 = _real;\n_param36 = _dual;\n_param37 = _scale;\nblendDual((&_param32), (&_param33), (&_param34), (&_param35), (&_param36), (&_param37));\n_real = _param35;\n_dual = _param36;\n_scale = _param37;\n_param38 = i32(aJoints2_1[2u]);","_param39 = aWeights2_1[2u];\n_param40 = _pivot;\n_param41 = _real;\n_param42 = _dual;\n_param43 = _scale;\nblendDual((&_param38), (&_param39), (&_param40), (&_param41), (&_param42), (&_param43));\n_real = _param41;\n_dual = _param42;\n_scale = _param43;\n_param44 = i32(aJoints2_1[3u]);\n_param45 = aWeights2_1[3u];\n_param46 = _pivot;\n_param47 = _real;\n_param48 = _dual;","_param49 = _scale;\nblendDual((&_param44), (&_param45), (&_param46), (&_param47), (&_param48), (&_param49));\n_real = _param47;\n_dual = _param48;\n_scale = _param49;","_size = max(length(_real), 0.00000001f);\n_q = (_real / vec4(_size));\n_d = (_dual / vec4(_size));","let _e2 = -(_q.xyz);\nlet _e3 = _q[3u];\n_param50 = _d;\n_param51 = vec4<f32>(_e2.x, _e2.y, _e2.z, _e3);\nlet _e4 = quatMul((&_param50), (&_param51));\n_t = (_e4.xyz * 2f);\n_xx = (_q[0u] * _q[0u]);\n_yy = (_q[1u] * _q[1u]);\n_zz = (_q[2u] * _q[2u]);\n_xy = (_q[0u] * _q[1u]);\n_xz = (_q[0u] * _q[2u]);\n_yz = (_q[1u] * _q[2u]);\n_wx = (_q[3u] * _q[0u]);\n_wy = (_q[3u] * _q[1u]);\n_wz = (_q[3u] * _q[2u]);\nlet _e5 = (vec4<f32>((1f - (2f * (_yy + _zz))), (2f * (_xy + _wz)), (2f * (_xz - _wy)), 0f) * _scale);\nlet _e6 = (vec4<f32>((2f * (_xy - _wz)), (1f - (2f * (_xx + _zz))), (2f * (_yz + _wx)), 0f) * _scale);\nlet _e7 = (vec4<f32>((2f * (_xz + _wy)), (2f * (_yz - _wx)), (1f - (2f * (_xx + _yy))), 0f) * _scale);\nlet _e8 = _t;\nlet _e9 = vec4<f32>(_e8.x, _e8.y, _e8.z, 1f);\nreturn mat4x4<f32>(vec4<f32>(_e5.x, _e5.y, _e5.z, _e5.w), vec4<f32>(_e6.x, _e6.y, _e6.z, _e6.w), vec4<f32>(_e7.x, _e7.y, _e7.z, _e7.w), vec4<f32>(_e9.x, _e9.y, _e9.z, _e9.w));\n}","fn skinDual() -> bool {\nreturn (textureLoad(uJointPalette_t, vec2<i32>(0i, 1i), 0i).x > 0.5f);\n}","fn skinMatrix() -> mat4x4<f32> {\nvar _m: mat4x4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;\nvar _param3: i32;","var _param4: i32;\nvar _param5: i32;\nvar _param6: i32;\nvar _param7: i32;","let _e = skinDual();\nif _e {\nlet _e1 = skinDualMatrix();","return _e1;\n}\n_param = i32(aJoints_1[0u]);\nlet _e2 = jointMatrix((&_param));\nlet _e3 = (_e2 * aWeights_1[0u]);\n_param1 = i32(aJoints_1[1u]);\nlet _e4 = jointMatrix((&_param1));\nlet _e5 = (_e4 * aWeights_1[1u]);\nlet _e6 = mat4x4<f32>((_e3[0] + _e5[0]), (_e3[1] + _e5[1]), (_e3[2] + _e5[2]), (_e3[3] + _e5[3]));\n_param2 = i32(aJoints_1[2u]);\nlet _e7 = jointMatrix((&_param2));\nlet _e8 = (_e7 * aWeights_1[2u]);\nlet _e9 = mat4x4<f32>((_e6[0] + _e8[0]), (_e6[1] + _e8[1]), (_e6[2] + _e8[2]), (_e6[3] + _e8[3]));\n_param3 = i32(aJoints_1[3u]);\nlet _e10 = jointMatrix((&_param3));\nlet _e11 = (_e10 * aWeights_1[3u]);","_m = mat4x4<f32>((_e9[0] + _e11[0]), (_e9[1] + _e11[1]), (_e9[2] + _e11[2]), (_e9[3] + _e11[3]));","_param4 = i32(aJoints2_1[0u]);\nlet _e12 = jointMatrix((&_param4));\nlet _e13 = (_e12 * aWeights2_1[0u]);\n_param5 = i32(aJoints2_1[1u]);\nlet _e14 = jointMatrix((&_param5));\nlet _e15 = (_e14 * aWeights2_1[1u]);","let _e16 = mat4x4<f32>((_e13[0] + _e15[0]), (_e13[1] + _e15[1]), (_e13[2] + _e15[2]), (_e13[3] + _e15[3]));\n_param6 = i32(aJoints2_1[2u]);\nlet _e17 = jointMatrix((&_param6));\nlet _e18 = (_e17 * aWeights2_1[2u]);\nlet _e19 = mat4x4<f32>((_e16[0] + _e18[0]), (_e16[1] + _e18[1]), (_e16[2] + _e18[2]), (_e16[3] + _e18[3]));\n_param7 = i32(aJoints2_1[3u]);\nlet _e20 = jointMatrix((&_param7));\nlet _e21 = (_e20 * aWeights2_1[3u]);\nlet _e22 = mat4x4<f32>((_e19[0] + _e21[0]), (_e19[1] + _e21[1]), (_e19[2] + _e21[2]), (_e19[3] + _e21[3]));\nlet _e23 = _m;\n_m = mat4x4<f32>((_e23[0] + _e22[0]), (_e23[1] + _e22[1]), (_e23[2] + _e22[2]), (_e23[3] + _e22[3]));","return _m;\n}","var _skin: mat4x4<f32>;\nvar _local: vec4<f32>;\nvar _localNormal: vec3<f32>;","var _tint: vec3<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _worldNormal: vec3<f32>;\nvar _worldTangent: vec3<f32>;\nvar _folds: f32;","var _follow: f32;\nvar _clothPosition: vec3<f32>;\nvar _turn: mat3x3<f32>;","var _param2: vec3<f32>;\nvar _param3: mat3x3<f32>;","var _lightPos: vec4<f32>;\nclothFolds = 0f;\n_baseNormal = aNormal_1;\n_basePosition = aPosition_1;","let _e = skinMatrix();\n_skin = _e;\nlet _e1 = _basePosition;\n_local = (_skin * vec4<f32>(_e1.x, _e1.y, _e1.z, 1f));\nlet _e2 = _skin;","_localNormal = (mat3x3<f32>(_e2[0].xyz, _e2[1].xyz, _e2[2].xyz) * _baseNormal);\nlet _e3 = _skin;\n_localTangent = (mat3x3<f32>(_e3[0].xyz, _e3[1].xyz, _e3[2].xyz) * aTangent_1.xyz);\n_model = unnamed_1.uModel;\n_tint = unnamed_1.uTint;\n_world = (_model * _local);\n_param = _world.xyz;\n_param1 = aChannel_1[0u];\nlet _e4 = channelBend((&_param), (&_param1));\n_bent = _e4;\nlet _e5 = _bent;\n_world = vec4<f32>(_e5.x, _e5.y, _e5.z, _world[3u]);\nlet _e6 = _model;","_worldNormal = (mat3x3<f32>(_e6[0].xyz, _e6[1].xyz, _e6[2].xyz) * _localNormal);\nlet _e7 = _model;\n_worldTangent = (mat3x3<f32>(_e7[0].xyz, _e7[1].xyz, _e7[2].xyz) * _localTangent);\n_folds = 0f;","if CLOTH_BOUND {","let _e8 = clothPlace((&_param2), (&_param3));\n_clothPosition = _param2;\n_turn = _param3;\n_follow = _e8;\nlet _e9 = mix(_world.xyz, _clothPosition, vec3(_follow));","_world = vec4<f32>(_e9.x, _e9.y, _e9.z, _world[3u]);\n_worldNormal = normalize(mix(_worldNormal, (_turn * _baseNormal), vec3(_follow)));\n_worldTangent = mix(_worldTangent, (_turn * aTangent_1.xyz), vec3(_follow));\n_folds = (clothFolds * _follow);","vWorldPos = _world.xyz;\nvNormal = _worldNormal;\n_lightPos = (unnamed.uLightViewProj * _world);\nlet _e10 = (_lightPos.xyz / vec3(max(_lightPos[3u], 0.000001f)));\nvLightPos = vec4<f32>(_e10.x, _e10.y, _e10.z, (1f + _folds));\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e11 = ((aUv_1.xy * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e11.x, _e11.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e12 = _worldTangent;\nvTangent = vec4<f32>(_e12.x, _e12.y, _e12.z, aTangent_1[3u]);","vSkyDirect = aChannel_1[1u];\nvAlpha = aChannel_1[2u];\nvThickness = aChannel_1[3u];\nvHasTangents = unnamed_1.uHasTangents;","@vertex \nfn main(@location(11) aJoints: vec4<f32>, @location(12) aWeights: vec4<f32>, @location(14) aJoints2_: vec4<f32>, @location(15) aWeights2_: vec4<f32>, @builtin(vertex_index) gl_VertexIndex: u32, @location(1) aNormal: vec3<f32>, @location(0) aPosition: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(13) aChannel: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32, @location(8) aGrain: f32, @location(9) aRelief: f32) -> VertexOutput {\naJoints_1 = aJoints;\naWeights_1 = aWeights;\naJoints2_1 = aJoints2_;","aWeights2_1 = aWeights2_;\ngl_VertexIndex_1 = i32(gl_VertexIndex);\naNormal_1 = aNormal;\naPosition_1 = aPosition;\naTangent_1 = aTangent;\naChannel_1 = aChannel;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\naGrain_1 = aGrain;\naRelief_1 = aRelief;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}","struct Uniforms {\n    uHasTangents: i32,\n    uUvScale: vec2<f32>,\n    uUvOffset: vec2<f32>,\n    uShared: vec4<f32>,\n    uModel: mat4x4<f32>,\n    uTint: vec3<f32>,\n    uMorphActive: array<vec4<f32>, 8>,\n    uMorphTargetCount: i32,\n    uMorphTextureWidth: i32,\n    uMorphTurnStep: f32,\n}","@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\nvar<private> gl_VertexIndex_1: i32;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\n@group(0) @binding(16) \nvar uMorphDeltas_t: texture_2d<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uMorphDeltas_s: sampler;","fn morphTurn(_word: ptr<function, f32>) -> vec3<f32> {\nvar _bits: u32;\n_bits = (bitcast<u32>((*_word)) - 8388608u);\nreturn vec3<f32>(f32((bitcast<i32>((_bits & 1023u)) - 511i)), f32((bitcast<i32>(((_bits >> bitcast<u32>(10i)) & 1023u)) - 511i)), f32((bitcast<i32>(((_bits >> bitcast<u32>(20i)) & 1023u)) - 511i)));\n}","fn morphOffset(_normal: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _offset: vec3<f32>;\nvar _turn: vec3<f32>;\nvar _first: i32;\nvar _k: i32;\nvar _pair: vec4<f32>;\nvar _leaning: vec2<f32>;\nvar _local: vec2<f32>;","var _texel: i32;\nvar _at: vec2<i32>;\nvar _delta: vec4<f32>;\nvar _param: f32;\nvar _turned: vec3<f32>;","_offset = vec3<f32>(0f, 0f, 0f);\n_turn = vec3<f32>(0f, 0f, 0f);\n_first = (gl_VertexIndex_1 * unnamed_1.uMorphTargetCount);\n_k = 0i;\nloop {\nif (_k < 16i) {","_pair = (unnamed_1.uMorphActive[(_k >> bitcast<u32>(1i))]);","if ((_k & 1i) == 0i) {\n_local = _pair.xy;\n} else {\n_local = _pair.zw;\n}\n_leaning = _local;\nif (_leaning[0u] == 0f) {\nbreak;\n}\n_texel = (_first + i32(_leaning[1u]));\nlet _e = _texel;\nlet _e1 = unnamed_1.uMorphTextureWidth;\n_at = vec2<i32>((_e - (i32(floor((f32(_e) / f32(_e1)))) * _e1)), (_texel / unnamed_1.uMorphTextureWidth));\n_delta = textureLoad(uMorphDeltas_t, _at, 0i);\n_offset = (_offset + (_delta.xyz * _leaning[0u]));\nif (unnamed_1.uMorphTurnStep > 0f) {","_param = _delta[3u];\nlet _e2 = morphTurn((&_param));\n_turn = (_turn + (_e2 * _leaning[0u]));\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_k = (_k + 1i);\n}\n}\nif (unnamed_1.uMorphTurnStep > 0f) {","_turned = ((*_normal) + (_turn * unnamed_1.uMorphTurnStep));","_size = dot(_turned, _turned);\nif (_size > 0.00000001f) {\n(*_normal) = (_turned * inverseSqrt(_size));\n}\n}\nreturn _offset;\n}","var _param: vec3<f32>;\nvar _local: vec4<f32>;\nvar _localNormal: vec3<f32>;","var _tint: vec3<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: f32;","var _worldNormal: vec3<f32>;\nvar _worldTangent: vec3<f32>;\nvar _folds: f32;\nvar _lightPos: vec4<f32>;\n_baseNormal = aNormal_1;\nlet _e = aPosition_1;\n_param = _baseNormal;\nlet _e1 = morphOffset((&_param));\n_baseNormal = _param;\n_basePosition = (_e + _e1);\nlet _e2 = _basePosition;\n_local = vec4<f32>(_e2.x, _e2.y, _e2.z, 1f);\n_localNormal = _baseNormal;\n_localTangent = aTangent_1.xyz;\n_model = unnamed_1.uModel;\n_tint = unnamed_1.uTint;\n_world = (_model * _local);\n_param1 = _world.xyz;\n_param2 = aChannel_1[0u];\nlet _e3 = channelBend((&_param1), (&_param2));\n_bent = _e3;\nlet _e4 = _bent;\n_world = vec4<f32>(_e4.x, _e4.y, _e4.z, _world[3u]);\nlet _e5 = _model;\n_worldNormal = (mat3x3<f32>(_e5[0].xyz, _e5[1].xyz, _e5[2].xyz) * _localNormal);","let _e6 = _model;","_worldTangent = (mat3x3<f32>(_e6[0].xyz, _e6[1].xyz, _e6[2].xyz) * _localTangent);\n_folds = 0f;\nvWorldPos = _world.xyz;\nvNormal = _worldNormal;\n_lightPos = (unnamed.uLightViewProj * _world);\nlet _e7 = (_lightPos.xyz / vec3(max(_lightPos[3u], 0.000001f)));\nvLightPos = vec4<f32>(_e7.x, _e7.y, _e7.z, (1f + _folds));\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e8 = ((aUv_1.xy * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e8.x, _e8.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e9 = _worldTangent;\nvTangent = vec4<f32>(_e9.x, _e9.y, _e9.z, aTangent_1[3u]);","@vertex \nfn main(@builtin(vertex_index) gl_VertexIndex: u32, @location(1) aNormal: vec3<f32>, @location(0) aPosition: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(13) aChannel: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32, @location(8) aGrain: f32, @location(9) aRelief: f32) -> VertexOutput {\ngl_VertexIndex_1 = i32(gl_VertexIndex);\naNormal_1 = aNormal;\naPosition_1 = aPosition;\naTangent_1 = aTangent;\naChannel_1 = aChannel;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\naGrain_1 = aGrain;\naRelief_1 = aRelief;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}","var<private> clothFolds: f32;\n@group(0) @binding(16) \nvar uJointPalette_t: texture_2d<f32>;\nvar<private> aJoints_1: vec4<f32>;\nvar<private> aWeights_1: vec4<f32>;\nvar<private> aJoints2_1: vec4<f32>;\nvar<private> aWeights2_1: vec4<f32>;\n@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\nvar<private> gl_VertexIndex_1: i32;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\n@group(0) @binding(18) \nvar uMorphDeltas_t: texture_2d<f32>;\n@group(0) @binding(22) \nvar uClothParticles_t: texture_2d<f32>;\n@group(0) @binding(24) \nvar uClothRest_t: texture_2d<f32>;\n@group(0) @binding(20) \nvar uClothBinding_t: texture_2d<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uJointPalette_s: sampler;\n@group(0) @binding(19) \nvar uMorphDeltas_s: sampler;\n@group(0) @binding(21) \nvar uClothBinding_s: sampler;\n@group(0) @binding(23) \nvar uClothParticles_s: sampler;\n@group(0) @binding(25) \nvar uClothRest_s: sampler;","var _param: vec3<f32>;\nvar _skin: mat4x4<f32>;\nvar _local: vec4<f32>;\nvar _localNormal: vec3<f32>;","var _worldNormal: vec3<f32>;\nvar _worldTangent: vec3<f32>;\nvar _folds: f32;","var _param3: vec3<f32>;\nvar _param4: mat3x3<f32>;","var _lightPos: vec4<f32>;\nclothFolds = 0f;\n_baseNormal = aNormal_1;\nlet _e = aPosition_1;\n_param = _baseNormal;\nlet _e1 = morphOffset((&_param));\n_baseNormal = _param;\n_basePosition = (_e + _e1);\nlet _e2 = skinMatrix();\n_skin = _e2;\nlet _e3 = _basePosition;\n_local = (_skin * vec4<f32>(_e3.x, _e3.y, _e3.z, 1f));\nlet _e4 = _skin;\n_localNormal = (mat3x3<f32>(_e4[0].xyz, _e4[1].xyz, _e4[2].xyz) * _baseNormal);\nlet _e5 = _skin;\n_localTangent = (mat3x3<f32>(_e5[0].xyz, _e5[1].xyz, _e5[2].xyz) * aTangent_1.xyz);\n_model = unnamed_1.uModel;\n_tint = unnamed_1.uTint;\n_world = (_model * _local);\n_param1 = _world.xyz;\n_param2 = aChannel_1[0u];\nlet _e6 = channelBend((&_param1), (&_param2));\n_bent = _e6;\nlet _e7 = _bent;\n_world = vec4<f32>(_e7.x, _e7.y, _e7.z, _world[3u]);\nlet _e8 = _model;\n_worldNormal = (mat3x3<f32>(_e8[0].xyz, _e8[1].xyz, _e8[2].xyz) * _localNormal);\nlet _e9 = _model;\n_worldTangent = (mat3x3<f32>(_e9[0].xyz, _e9[1].xyz, _e9[2].xyz) * _localTangent);\n_folds = 0f;","let _e10 = clothPlace((&_param3), (&_param4));\n_clothPosition = _param3;\n_turn = _param4;\n_follow = _e10;\nlet _e11 = mix(_world.xyz, _clothPosition, vec3(_follow));\n_world = vec4<f32>(_e11.x, _e11.y, _e11.z, _world[3u]);\n_worldNormal = normalize(mix(_worldNormal, (_turn * _baseNormal), vec3(_follow)));\n_worldTangent = mix(_worldTangent, (_turn * aTangent_1.xyz), vec3(_follow));\n_folds = (clothFolds * _follow);","vWorldPos = _world.xyz;\nvNormal = _worldNormal;\n_lightPos = (unnamed.uLightViewProj * _world);\nlet _e12 = (_lightPos.xyz / vec3(max(_lightPos[3u], 0.000001f)));\nvLightPos = vec4<f32>(_e12.x, _e12.y, _e12.z, (1f + _folds));\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e13 = ((aUv_1.xy * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e13.x, _e13.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e14 = _worldTangent;\nvTangent = vec4<f32>(_e14.x, _e14.y, _e14.z, aTangent_1[3u]);\nvSkyDirect = aChannel_1[1u];\nvAlpha = aChannel_1[2u];\nvThickness = aChannel_1[3u];\nvHasTangents = unnamed_1.uHasTangents;","struct ViewUniforms {\n    uViewProj: mat4x4<f32>,\n    uLightViewProj: mat4x4<f32>,\n    uSceneTime: f32,\n}","struct Uniforms {\n    uHasTangents: i32,\n    uUvScale: vec2<f32>,\n    uUvOffset: vec2<f32>,\n    uShared: vec4<f32>,\n}","@id(0) override LIGHTMAP_REGIONS: bool = false;","var<private> aNormal_1: vec3<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\nvar<private> aInstanceRow0_1: vec4<f32>;\nvar<private> aInstanceRow1_1: vec4<f32>;\nvar<private> aInstanceRow2_1: vec4<f32>;\nvar<private> aInstanceTint_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\n@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> aInstanceCell_1: vec4<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);","var _tint: vec3<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _worldNormal: vec3<f32>;\nvar _worldTangent: vec3<f32>;\nvar _folds: f32;\nvar _lightPos: vec4<f32>;","var _steps: f32;\nvar _offsetU: f32;","_baseNormal = aNormal_1;\n_basePosition = aPosition_1;","let _e = _basePosition;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_localNormal = _baseNormal;\n_localTangent = aTangent_1.xyz;\n_model = mat4x4<f32>(vec4<f32>(aInstanceRow0_1[0u], aInstanceRow1_1[0u], aInstanceRow2_1[0u], 0f), vec4<f32>(aInstanceRow0_1[1u], aInstanceRow1_1[1u], aInstanceRow2_1[1u], 0f), vec4<f32>(aInstanceRow0_1[2u], aInstanceRow1_1[2u], aInstanceRow2_1[2u], 0f), vec4<f32>(aInstanceRow0_1[3u], aInstanceRow1_1[3u], aInstanceRow2_1[3u], 1f));\n_tint = aInstanceTint_1.xyz;","if LIGHTMAP_REGIONS {","_tint = vec3<f32>(1f, 1f, 1f);","_world = (_model * _local);\n_bent = _world.xyz;\nlet _e1 = _bent;\n_world = vec4<f32>(_e1.x, _e1.y, _e1.z, _world[3u]);\nlet _e2 = _model;\n_worldNormal = (mat3x3<f32>(_e2[0].xyz, _e2[1].xyz, _e2[2].xyz) * _localNormal);\nlet _e3 = _model;\n_worldTangent = (mat3x3<f32>(_e3[0].xyz, _e3[1].xyz, _e3[2].xyz) * _localTangent);\n_folds = 0f;\nvWorldPos = _world.xyz;\nvNormal = _worldNormal;\n_lightPos = (unnamed.uLightViewProj * _world);\nlet _e4 = (_lightPos.xyz / vec3(max(_lightPos[3u], 0.000001f)));\nvLightPos = vec4<f32>(_e4.x, _e4.y, _e4.z, (1f + _folds));","vColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e5 = ((((aUv_1.xy * aInstanceCell_1.xy) + aInstanceCell_1.zw) * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e5.x, _e5.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e6 = _worldTangent;\nvTangent = vec4<f32>(_e6.x, _e6.y, _e6.z, aTangent_1[3u]);\nvSkyDirect = 1f;","vAlpha = aInstanceTint_1[3u];\nvThickness = 1f;","_steps = floor((aInstanceTint_1[2u] * 0.5f));","_offsetU = (aInstanceTint_1[2u] - (2f * _steps));\nvGrain = (-1f - (((-1f - aGrain_1) * aInstanceTint_1[0u]) + _offsetU));","vRelief = (-1f - (((-1f - aRelief_1) * aInstanceTint_1[1u]) + aInstanceTint_1[3u]));\nvAlpha = (1f - (_steps / 64f));","vHasTangents = unnamed_1.uHasTangents;","@vertex \nfn main(@location(1) aNormal: vec3<f32>, @location(0) aPosition: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(11) aInstanceRow0_: vec4<f32>, @location(12) aInstanceRow1_: vec4<f32>, @location(13) aInstanceRow2_: vec4<f32>, @location(15) aInstanceTint: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(14) aInstanceCell: vec4<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32, @location(8) aGrain: f32, @location(9) aRelief: f32) -> VertexOutput {\naNormal_1 = aNormal;\naPosition_1 = aPosition;\naTangent_1 = aTangent;\naInstanceRow0_1 = aInstanceRow0_;\naInstanceRow1_1 = aInstanceRow1_;\naInstanceRow2_1 = aInstanceRow2_;\naInstanceTint_1 = aInstanceTint;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naInstanceCell_1 = aInstanceCell;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\naGrain_1 = aGrain;\naRelief_1 = aRelief;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}","struct Uniforms {\n    uHasTangents: i32,\n    uUvScale: vec2<f32>,\n    uUvOffset: vec2<f32>,\n    uShared: vec4<f32>,\n    uBoneClip: vec2<f32>,\n}","@group(0) @binding(16) \nvar uBonePlaces_t: texture_2d<f32>;\n@group(0) @binding(20) \nvar uInstanceClocks_t: texture_2d<f32>;\nvar<private> gl_InstanceIndex_1: i32;\n@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nvar<private> aGrain_1: f32;\n@group(0) @binding(18) \nvar uBoneTurns_t: texture_2d<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\nvar<private> aInstanceRow0_1: vec4<f32>;\nvar<private> aInstanceRow1_1: vec4<f32>;\nvar<private> aInstanceRow2_1: vec4<f32>;\nvar<private> aInstanceTint_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> aInstanceCell_1: vec4<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> vRelief: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uBonePlaces_s: sampler;\n@group(0) @binding(19) \nvar uBoneTurns_s: sampler;\n@group(0) @binding(21) \nvar uInstanceClocks_s: sampler;","fn boneTurn(_q: ptr<function, vec4<f32>>, _v: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn ((*_v) + (cross((*_q).xyz, (cross((*_q).xyz, (*_v)) + ((*_v) * (*_q)[3u]))) * 2f));\n}","fn boneAnimate(_position: ptr<function, vec3<f32>>, _normal: ptr<function, vec3<f32>>, _tangent: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _size: vec2<i32>;\nvar _clocksWidth: i32;\nvar _clock: vec2<f32>;\nvar _moment: f32;\nvar _frames: f32;\nvar _wrapped: f32;\nvar _first: i32;\nvar _second: i32;\nvar _local: i32;\nvar _blend: f32;","var _bone: i32;\nvar _q0_: vec4<f32>;\nvar _q1_: vec4<f32>;\nvar _q: vec4<f32>;\nvar _place: vec3<f32>;\nvar _param: vec4<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec4<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec4<f32>;\nvar _param5: vec3<f32>;\n_size = vec2<i32>(textureDimensions(uBonePlaces_t, 0i));\n_clocksWidth = vec2<i32>(textureDimensions(uInstanceClocks_t, 0i)).x;\nlet _e = gl_InstanceIndex_1;\nlet _e1 = _clocksWidth;\n_clock = textureLoad(uInstanceClocks_t, vec2<i32>((_e - (i32(floor((f32(_e) / f32(_e1)))) * _e1)), (gl_InstanceIndex_1 / _clocksWidth)), 0i).xy;\n_moment = (((unnamed.uSceneTime * _clock[1u]) + _clock[0u]) * unnamed_1.uBoneClip[0u]);\n_frames = f32(_size[1u]);\n_wrapped = (_moment - (_frames * floor((_moment / _frames))));\n_first = min(i32(floor(_wrapped)), (_size[1u] - 1i));\nif ((_first + 1i) == _size[1u]) {\n_local = 0i;\n} else {\n_local = (_first + 1i);\n}\n_second = _local;\n_blend = clamp((_wrapped - f32(_first)), 0f, 1f);\n_bone = clamp(i32(floor((((-1f - aGrain_1) * unnamed_1.uBoneClip[1u]) + 0.5f))), 0i, (_size[0u] - 1i));\n_q0_ = textureLoad(uBoneTurns_t, vec2<i32>(_bone, _first), 0i);\n_q1_ = textureLoad(uBoneTurns_t, vec2<i32>(_bone, _second), 0i);\nif (dot(_q0_, _q1_) < 0f) {\n_q1_ = -(_q1_);\n}\n_q = normalize(mix(_q0_, _q1_, vec4(_blend)));","_place = mix(textureLoad(uBonePlaces_t, vec2<i32>(_bone, _first), 0i).xyz, textureLoad(uBonePlaces_t, vec2<i32>(_bone, _second), 0i).xyz, vec3(_blend));\n_param = _q;\n_param1 = (*_normal);\nlet _e2 = boneTurn((&_param), (&_param1));\n(*_normal) = _e2;","_param2 = _q;\n_param3 = (*_tangent);\nlet _e3 = boneTurn((&_param2), (&_param3));\n(*_tangent) = _e3;\n_param4 = _q;\n_param5 = (*_position);\nlet _e4 = boneTurn((&_param4), (&_param5));\nreturn (_e4 + _place);\n}","var _localTangent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _model: mat4x4<f32>;","let _e = _basePosition;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_localNormal = _baseNormal;\n_localTangent = aTangent_1.xyz;\n_param = _local.xyz;\n_param1 = _localNormal;\n_param2 = _localTangent;\nlet _e1 = boneAnimate((&_param), (&_param1), (&_param2));\n_localNormal = _param1;\n_localTangent = _param2;\n_local = vec4<f32>(_e1.x, _e1.y, _e1.z, 1f);\n_model = mat4x4<f32>(vec4<f32>(aInstanceRow0_1[0u], aInstanceRow1_1[0u], aInstanceRow2_1[0u], 0f), vec4<f32>(aInstanceRow0_1[1u], aInstanceRow1_1[1u], aInstanceRow2_1[1u], 0f), vec4<f32>(aInstanceRow0_1[2u], aInstanceRow1_1[2u], aInstanceRow2_1[2u], 0f), vec4<f32>(aInstanceRow0_1[3u], aInstanceRow1_1[3u], aInstanceRow2_1[3u], 1f));\n_tint = aInstanceTint_1.xyz;","_world = (_model * _local);\n_bent = _world.xyz;\nlet _e2 = _bent;\n_world = vec4<f32>(_e2.x, _e2.y, _e2.z, _world[3u]);\nlet _e3 = _model;\n_worldNormal = (mat3x3<f32>(_e3[0].xyz, _e3[1].xyz, _e3[2].xyz) * _localNormal);\nlet _e4 = _model;\n_worldTangent = (mat3x3<f32>(_e4[0].xyz, _e4[1].xyz, _e4[2].xyz) * _localTangent);\n_folds = 0f;\nvWorldPos = _world.xyz;\nvNormal = _worldNormal;\n_lightPos = (unnamed.uLightViewProj * _world);\nlet _e5 = (_lightPos.xyz / vec3(max(_lightPos[3u], 0.000001f)));\nvLightPos = vec4<f32>(_e5.x, _e5.y, _e5.z, (1f + _folds));\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e6 = ((((aUv_1.xy * aInstanceCell_1.xy) + aInstanceCell_1.zw) * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e6.x, _e6.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = -1f;\nlet _e7 = _worldTangent;\nvTangent = vec4<f32>(_e7.x, _e7.y, _e7.z, aTangent_1[3u]);\nvSkyDirect = 1f;","vRelief = (-1f - ((0f * aInstanceTint_1[1u]) + aInstanceTint_1[3u]));\nvAlpha = (1f - (_steps / 64f));","@vertex \nfn main(@builtin(instance_index) gl_InstanceIndex: u32, @location(8) aGrain: f32, @location(1) aNormal: vec3<f32>, @location(0) aPosition: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(11) aInstanceRow0_: vec4<f32>, @location(12) aInstanceRow1_: vec4<f32>, @location(13) aInstanceRow2_: vec4<f32>, @location(15) aInstanceTint: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(14) aInstanceCell: vec4<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32) -> VertexOutput {\ngl_InstanceIndex_1 = i32(gl_InstanceIndex);\naGrain_1 = aGrain;\naNormal_1 = aNormal;\naPosition_1 = aPosition;\naTangent_1 = aTangent;\naInstanceRow0_1 = aInstanceRow0_;\naInstanceRow1_1 = aInstanceRow1_;\naInstanceRow2_1 = aInstanceRow2_;\naInstanceTint_1 = aInstanceTint;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naInstanceCell_1 = aInstanceCell;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}"],"needs":["","-MODEL_SKIN +MODEL_SKIN","+MODEL_SKIN -SKIN_DIFFUSE +SKIN_DIFFUSE","+MODEL_SKIN +SKIN_DIFFUSE","-SURFACE_RELIEF +SURFACE_RELIEF","+SURFACE_RELIEF","+LAYER_LOOKS","-LAYER_LOOKS +LAYER_LOOKS","-WORLD_UVS +WORLD_UVS","+WORLD_UVS","+MODEL_CUSTOM","-MODEL_CUSTOM +MODEL_CUSTOM","-EMISSIVE_FLOW +EMISSIVE_FLOW","+EMISSIVE_FLOW","-EMISSIVE_FLOW","-LAYERED +LAYERED","+LAYERED","+MODEL_HAIR","-MODEL_HAIR +MODEL_HAIR","+MODEL_SKIN -SKIN_SCREEN +SKIN_SCREEN","+MODEL_SKIN +SKIN_SCREEN","-MODEL_FINISH +MODEL_FINISH","+MODEL_FINISH","-PHYSICAL_SPECULAR +PHYSICAL_SPECULAR","-MODEL_HAIR +MODEL_HAIR +PHYSICAL_SPECULAR","+MODEL_HAIR +PHYSICAL_SPECULAR","-MODEL_SKIN +MODEL_SKIN +PHYSICAL_SPECULAR","+MODEL_SKIN +PHYSICAL_SPECULAR","-MODEL_EYE +MODEL_EYE +PHYSICAL_SPECULAR","+MODEL_EYE +PHYSICAL_SPECULAR","+PHYSICAL_SPECULAR","-SKIN_SCREEN +SKIN_SCREEN","+SKIN_SCREEN","-SKIN_DIFFUSE +SKIN_DIFFUSE","+SKIN_DIFFUSE","+MODEL_ANISOTROPIC","+MODEL_SKIN","+MODEL_EYE","-MODEL_ANISOTROPIC +MODEL_ANISOTROPIC","-MODEL_EYE +MODEL_EYE","+SURFACE_MIRROR","-SURFACE_MIRROR +SURFACE_MIRROR","-WEATHER +WEATHER","+WEATHER","+MODEL_LIGHTMAP","-MODEL_LIGHTMAP +MODEL_LIGHTMAP","+MODEL_SKIN -SKIN_ALBEDO +SKIN_ALBEDO","+MODEL_SKIN +SKIN_ALBEDO","+SURFACE_EFFECTS","+SURFACE_CUTS","+SURFACE_OVERLAY","+SURFACE_GLASS","+SURFACE_DETAIL","+SURFACE_EXTRAS","+IRIDESCENT_OVERLAY","+BASE_DECALS","+REFLECTION_SURFACE","+DRIFT_LIGHT","+LAMPS","+LAMPS +CLUSTERED_LIGHTS","+LAMPS +LAMP_KINDS","+SURFACE_RELIEF +LAMPS","+REFLECTION_MAPS","+LAMPS +LIGHT_FIXTURES","-SURFACE_CUTS +SURFACE_CUTS","-SURFACE_EFFECTS +SURFACE_EFFECTS","-SURFACE_OVERLAY +SURFACE_OVERLAY","-SURFACE_GLASS +SURFACE_GLASS","-SURFACE_DETAIL +SURFACE_DETAIL","-SURFACE_EXTRAS +SURFACE_EXTRAS","-IRIDESCENT_OVERLAY +IRIDESCENT_OVERLAY","-BASE_DECALS +BASE_DECALS","-REFLECTION_SURFACE +REFLECTION_SURFACE","-DRIFT_LIGHT +DRIFT_LIGHT","-LAMPS +LAMPS","+LAMPS -CLUSTERED_LIGHTS +CLUSTERED_LIGHTS","+LAMPS -LIGHT_FIXTURES +LIGHT_FIXTURES","+LAMPS -LAMP_KINDS +LAMP_KINDS","-SURFACE_RELIEF +SURFACE_RELIEF +LAMPS","-MODEL_HAIR +MODEL_HAIR +LAMPS","+MODEL_HAIR +LAMPS","-REFLECTION_MAPS +REFLECTION_MAPS","+GLASS_SHADOWS","-GLASS_SHADOWS +GLASS_SHADOWS","+MOVING_SUN","-MOVING_SUN +MOVING_SUN","-MOVING_SUN","+SKIN_EIGHT","-SKIN_EIGHT +SKIN_EIGHT","+CLOTH_BOUND","-CLOTH_BOUND +CLOTH_BOUND","+LIGHTMAP_REGIONS","-LIGHTMAP_REGIONS +LIGHTMAP_REGIONS"],"items":[{"name":"","body":[-1,0,0],"calls":[]},{"name":"","body":[-1,0,1],"calls":[]},{"name":"","body":[-1,0,2],"calls":[]},{"name":"","body":[-1,0,3],"calls":[]},{"name":"","body":[-1,0,4],"calls":[]},{"name":"linearToSrgb","body":[-1,0,5],"calls":[]},{"name":"neutralCurve","body":[-1,0,6],"calls":[]},{"name":"agxCurve","body":[-1,0,7],"calls":[]},{"name":"highlightShoulder","body":[-1,0,8,9],"calls":[]},{"name":"rrtAndOdtFit","body":[-1,0,10],"calls":[]},{"name":"acesFilmic","body":[-1,0,11],"calls":[0,"rrtAndOdtFit"]},{"name":"heldLight","body":[-1,0,12],"calls":[]},{"name":"applyOutputTransform","body":[-1,0,13,14,15],"calls":[0,"heldLight",0,"acesFilmic",0,"highlightShoulder",0,"agxCurve",0,"neutralCurve",0,"linearToSrgb"]},{"name":"inWater","body":[-1,0,16],"calls":[]},{"name":"mediumColorAt","body":[-1,0,17],"calls":[0,"inWater"]},{"name":"upTo","body":[-1,0,18,19],"calls":[]},{"name":"hazeDepth","body":[-1,0,20,21,22],"calls":[]},{"name":"wetWay","body":[-1,0,23,24,25],"calls":[]},{"name":"waterFog","body":[-1,0,26,27],"calls":[0,"wetWay"]},{"name":"mediumGlow","body":[-1,0,28,29,30],"calls":[0,"waterFog",0,"inWater",0,"hazeDepth"]},{"name":"skinProfileCode","body":[-1,0,31],"calls":[]},{"name":"modelDiffuseOut","body":[-1,0,32,25],"calls":[]},{"name":"modelDiffuseAlone","body":[-1,0,33,-1,1,34,-1,2,35,-1,3,36,-1,2,25,-1,1,25,-1,0,37],"calls":[]},{"name":"mediumFog","body":[-1,0,38,39,40,41,42,43],"calls":[0,"upTo",0,"inWater",0,"waterFog",0,"hazeDepth"]},{"name":"waterTakes","body":[-1,0,44,45,46],"calls":[0,"wetWay",0,"upTo",0,"inWater"]},{"name":"waterTint","body":[-1,0,47,48,49],"calls":[0,"waterTakes",0,"upTo",0,"inWater"]},{"name":"overlayImage","body":[-1,0,50],"calls":[]},{"name":"overlayScreen","body":[-1,0,51,52],"calls":[]},{"name":"overlayImagesBound","body":[-1,0,53],"calls":[]},{"name":"overlayRimWeight","body":[-1,0,54,55],"calls":[0,"overlayImagesBound",0,"overlayScreen",0,"overlayImage"]},{"name":"overlayDissolveNoise","body":[-1,0,56,57,58,59],"calls":[0,"overlayImagesBound",0,"overlayImage"]},{"name":"overlayGlow","body":[-1,0,60,61,62,63,64],"calls":[0,"overlayDissolveNoise",0,"overlayRimWeight"]},{"name":"fxHash","body":[-1,0,65,66],"calls":[]},{"name":"fxEmission","body":[-1,0,67],"calls":[0,"fxHash"]},{"name":"emissiveMask","body":[-1,0,68,69,70],"calls":[]},{"name":"relieved","body":[-1,0,71,25],"calls":[]},{"name":"emissiveRead","body":[-1,0,72,-1,4,73,-1,5,74,-1,4,25,-1,5,75,76,-1,0,77],"calls":[5,"relieved"]},{"name":"triplanarWeights","body":[-1,0,78,25],"calls":[]},{"name":"triplanarEmissive","body":[-1,0,79],"calls":[0,"triplanarWeights"]},{"name":"triplanar","body":[-1,0,80,25],"calls":[]},{"name":"layerShare","body":[-1,0,81,82],"calls":[]},{"name":"layerLook","body":[-1,0,83],"calls":[]},{"name":"layerRepeatDown","body":[-1,0,84,-1,6,85,-1,7,86,-1,6,87,-1,7,25,-1,0,88],"calls":[6,"layerLook"]},{"name":"layerRepeat","body":[-1,0,89,90],"calls":[]},{"name":"layerTimes","body":[-1,0,91,92,93,94],"calls":[0,"layerRepeat",0,"layerRepeatDown"]},{"name":"layerArray","body":[-1,0,95,-1,6,85,-1,7,86,-1,6,96,-1,7,25,-1,0,97],"calls":[6,"layerLook"]},{"name":"reliefShift","body":[-1,0,98,-1,4,73,-1,5,74,-1,4,25,-1,5,99,-1,0,100],"calls":[5,"relieved"]},{"name":"planarAt","body":[-1,0,101],"calls":[]},{"name":"projected","body":[-1,0,102],"calls":[]},{"name":"layerPlace","body":[-1,0,103,-1,8,104,-1,9,105,-1,8,25,-1,9,106,-1,0,107],"calls":[9,"projected",9,"planarAt",9,"reliefShift",0,"reliefShift"]},{"name":"layerAt","body":[-1,0,108],"calls":[0,"layerPlace",0,"layerTimes",0,"layerArray"]},{"name":"layeredEmissive","body":[-1,0,109],"calls":[0,"layerAt",0,"layerTimes",0,"emissiveRead",0,"layerShare"]},{"name":"layeredGlows","body":[-1,0,110],"calls":[]},{"name":"layered","body":[-1,0,111],"calls":[]},{"name":"emissiveShift","body":[-1,0,112,25],"calls":[]},{"name":"customHas","body":[-1,0,113,25],"calls":[]},{"name":"emissiveTexel","body":[-1,0,114,-1,10,85,-1,0,115,116,-1,9,117,118,-1,0,119,-1,11,120,-1,10,121,-1,11,25,-1,10,122,-1,12,123,-1,13,124,-1,12,125,-1,14,126,-1,12,25,-1,0,127,128,-1,15,129,-1,16,130,-1,15,25,-1,0,131,132,133,-1,8,104,-1,9,134,-1,8,25,-1,9,135,-1,0,136],"calls":[10,"customHas",13,"emissiveShift",16,"layered",0,"layeredGlows",0,"layeredEmissive",9,"triplanar",9,"triplanarEmissive",0,"emissiveRead"]},{"name":"hairShade","body":[-1,0,137,138],"calls":[]},{"name":"hairAround","body":[-1,0,139,140],"calls":[0,"hairShade"]},{"name":"modelIrradiance","body":[-1,0,141,-1,17,142,-1,18,143,-1,17,144,-1,18,25,-1,1,34,-1,19,145,-1,20,146,-1,19,25,-1,1,25,-1,21,147,-1,22,148,-1,21,25,-1,0,149],"calls":[17,"hairAround"]},{"name":"driftLightFacing","body":[-1,0,150],"calls":[]},{"name":"driftLightDense","body":[-1,0,151],"calls":[0,"driftLightFacing"]},{"name":"driftLightIrradiance","body":[-1,0,152,153,154,155,156],"calls":[0,"driftLightDense",0,"driftLightFacing"]},{"name":"sphereLobe","body":[-1,0,157],"calls":[]},{"name":"hairUnder","body":[-1,0,158],"calls":[0,"hairShade"]},{"name":"reliefDepth","body":[-1,0,159],"calls":[]},{"name":"reliefShade","body":[-1,0,160,161,162,163,164,25],"calls":[0,"reliefDepth"]},{"name":"reliefLampShade","body":[-1,0,165],"calls":[0,"relieved",0,"reliefShade"]},{"name":"clothLobe","body":[-1,0,166,167],"calls":[]},{"name":"finishSheen","body":[-1,0,168,169,170],"calls":[0,"clothLobe"]},{"name":"envBrdfApprox","body":[-1,0,171],"calls":[]},{"name":"quadFormFactor","body":[-1,0,172,173,174,175,176],"calls":[]},{"name":"quadCoverage","body":[-1,0,177,178],"calls":[0,"quadFormFactor"]},{"name":"finishRectangle","body":[-1,0,179,180,181,182,183,184],"calls":[0,"quadCoverage",0,"envBrdfApprox",0,"finishSheen"]},{"name":"modelRectangle","body":[-1,0,185,-1,22,186,-1,21,147,-1,22,187,188,-1,21,25,-1,0,189],"calls":[22,"finishRectangle"]},{"name":"modelUnder","body":[-1,0,190,-1,21,147,-1,22,191,-1,21,25,-1,0,192],"calls":[]},{"name":"physicalSpecular","body":[-1,0,193,-1,23,194,-1,24,143,-1,25,195,-1,24,25,-1,26,34,-1,27,195,-1,26,25,-1,28,196,-1,29,195,-1,28,25,-1,30,197,-1,23,25,-1,0,37],"calls":[]},{"name":"highlightTint","body":[-1,0,198,199],"calls":[0,"physicalSpecular"]},{"name":"specularLobe","body":[-1,0,200],"calls":[]},{"name":"lobeShare","body":[-1,0,201],"calls":[]},{"name":"smithMasking","body":[-1,0,202],"calls":[]},{"name":"ggxLobe","body":[-1,0,203,204],"calls":[]},{"name":"physicalLobe","body":[-1,0,205,206],"calls":[0,"ggxLobe",0,"smithMasking"]},{"name":"standardLight","body":[-1,0,207,208,209,210,211,212,213,214,215],"calls":[0,"physicalSpecular",0,"physicalLobe",0,"lobeShare",0,"sphereLobe",0,"specularLobe",0,"highlightTint"]},{"name":"coatFresnel","body":[-1,0,216],"calls":[]},{"name":"finishLight","body":[-1,0,217,218,219,220,221,222],"calls":[0,"standardLight",0,"coatFresnel",0,"physicalLobe",0,"finishSheen"]},{"name":"eyeLight","body":[-1,0,223,224,225],"calls":[0,"smithMasking",0,"ggxLobe"]},{"name":"skinLight","body":[-1,0,226,227,228,229,230,-1,31,145,-1,32,231,-1,31,25,-1,33,35,-1,34,232,-1,33,25,-1,0,233],"calls":[0,"smithMasking",0,"ggxLobe"]},{"name":"hairAcross","body":[-1,0,234],"calls":[]},{"name":"hairFresnel","body":[-1,0,235],"calls":[]},{"name":"hairLongitudinal","body":[-1,0,236],"calls":[]},{"name":"hairLobes","body":[-1,0,237,238,239,240,241,242,243,244,245,233],"calls":[0,"hairLongitudinal",0,"hairFresnel",0,"hairAcross"]},{"name":"hairLight","body":[-1,0,246,247],"calls":[0,"hairLobes"]},{"name":"anisotropicLift","body":[-1,0,248],"calls":[]},{"name":"anisotropicLobe","body":[-1,0,249,250,251,25],"calls":[0,"anisotropicLift"]},{"name":"anisotropicPhysical","body":[-1,0,252,253,254,255],"calls":[0,"anisotropicLift"]},{"name":"anisotropicLight","body":[-1,0,256,257,258,259,260,261],"calls":[0,"highlightTint",0,"physicalSpecular",0,"anisotropicPhysical",0,"anisotropicLobe",0,"lobeShare"]},{"name":"modelLight","body":[-1,0,262,-1,35,263,-1,17,264,-1,36,265,-1,37,266,-1,22,267,-1,0,268,-1,38,269,-1,35,270,-1,38,25,-1,18,143,-1,17,271,-1,18,25,-1,1,34,-1,36,272,-1,1,25,-1,39,196,-1,37,273,-1,39,25,-1,21,147,-1,22,274,275,-1,21,25,-1,0,276],"calls":[35,"anisotropicLight",17,"hairLight",36,"skinLight",37,"eyeLight",22,"finishLight",0,"standardLight"]},{"name":"modelOverStandard","body":[-1,0,277,-1,21,147,-1,22,36,-1,21,25,-1,0,37],"calls":[]},{"name":"areaLightAdd","body":[-1,0,278,279,280,281,282,283,284,285,286,-1,18,143,-1,17,287,-1,18,25,-1,0,288,289,290],"calls":[0,"modelOverStandard",0,"modelLight",17,"hairUnder",0,"modelUnder",0,"quadCoverage",0,"envBrdfApprox",0,"modelRectangle"]},{"name":"areaSignedForm","body":[-1,0,291,292],"calls":[0,"quadFormFactor"]},{"name":"barnDoorLimit","body":[-1,0,293,294],"calls":[]},{"name":"areaBarnDoors","body":[-1,0,295,296,297,298,299],"calls":[0,"barnDoorLimit"]},{"name":"clusterTexel","body":[-1,0,300],"calls":[]},{"name":"driftLightShare","body":[-1,0,301,302],"calls":[]},{"name":"reflectionSurfaceOut","body":[-1,0,303,304],"calls":[0,"waterTint"]},{"name":"reflectionAir","body":[-1,0,305,306],"calls":[0,"mediumFog"]},{"name":"modelReflected","body":[-1,0,307,-1,21,147,-1,22,308,309,-1,21,25,-1,0,233],"calls":[]},{"name":"mirrored_3","body":[-1,0,310,-1,40,311,-1,41,312,-1,40,313,314,-1,41,25,-1,0,37],"calls":[]},{"name":"mirrorSeen","body":[-1,0,315,316,317,318,319],"calls":[0,"mirrored_3",0,"heldLight"]},{"name":"finishOver","body":[-1,0,320,321,322,323],"calls":[0,"mirrorSeen",0,"envBrdfApprox"]},{"name":"modelOver","body":[-1,0,324,-1,22,325,-1,21,147,-1,22,326,-1,21,25,-1,0,189],"calls":[22,"finishOver"]},{"name":"modelEnvironment","body":[-1,0,327,-1,1,34,-1,2,35,-1,3,146,-1,2,25,-1,1,25,-1,21,147,-1,22,328,-1,21,25,-1,0,329],"calls":[]},{"name":"eyeReflectance","body":[-1,0,330],"calls":[0,"envBrdfApprox"]},{"name":"skinReflectance","body":[-1,0,331,332],"calls":[0,"envBrdfApprox"]},{"name":"modelReflectance","body":[-1,0,333,-1,1,34,-1,36,334,-1,1,25,-1,39,196,-1,37,335,-1,39,25,-1,0,336],"calls":[36,"skinReflectance",37,"eyeReflectance"]},{"name":"envSpecularEnergy","body":[-1,0,337,338,339],"calls":[]},{"name":"mirrorOver","body":[-1,0,340,341,117,342,343],"calls":[0,"mirrorSeen",0,"envBrdfApprox",0,"envSpecularEnergy"]},{"name":"weatherSky","body":[-1,0,344,-1,42,345,-1,43,346,-1,42,25,-1,0,329],"calls":[]},{"name":"anisotropicReflectNormal","body":[-1,0,347],"calls":[]},{"name":"modelReflectNormal","body":[-1,0,348,-1,35,142,-1,38,269,-1,35,349,-1,38,25,-1,0,350],"calls":[35,"anisotropicReflectNormal"]},{"name":"modelReflects","body":[-1,0,351,-1,18,143,-1,17,195,-1,18,25,-1,0,352],"calls":[]},{"name":"weatherWaters","body":[-1,0,353,-1,42,345,-1,43,354,-1,42,25,-1,0,37],"calls":[]},{"name":"reliefWaters","body":[-1,0,355,-1,5,356,-1,4,73,-1,5,357,-1,4,25,-1,0,37],"calls":[5,"relieved"]},{"name":"weatherPolish","body":[-1,0,358,-1,42,345,-1,43,359,-1,42,25,-1,0,360],"calls":[]},{"name":"reliefPolish","body":[-1,0,361],"calls":[0,"relieved"]},{"name":"weatherGlint","body":[-1,0,362,-1,43,363,-1,42,345,-1,43,364,365,366,367,-1,42,25,-1,0,189],"calls":[43,"fxHash"]},{"name":"bakedIrradianceAt","body":[-1,0,368,369],"calls":[]},{"name":"modelBaked","body":[-1,0,370,-1,44,371,372,373,374,-1,45,375,-1,44,376,377,378,-1,45,25,-1,0,189],"calls":[44,"bakedIrradianceAt"]},{"name":"modelSunSpecular","body":[-1,0,379,-1,21,147,-1,22,380,-1,21,25,-1,0,381],"calls":[]},{"name":"skinShade","body":[-1,0,382,-1,33,35,-1,34,383,-1,33,25,-1,0,384],"calls":[]},{"name":"modelShade","body":[-1,0,385,-1,17,386,-1,36,387,-1,18,143,-1,17,388,-1,18,25,-1,1,34,-1,36,389,-1,1,25,-1,0,390],"calls":[17,"hairShade",36,"skinShade"]},{"name":"modelAmbient","body":[-1,0,391,-1,17,142,-1,18,143,-1,17,392,-1,18,25,-1,1,34,-1,19,145,-1,20,146,-1,19,25,-1,1,25,-1,21,147,-1,22,393,-1,21,25,-1,0,394],"calls":[17,"hairAround"]},{"name":"layeredAmbient","body":[-1,0,395],"calls":[]},{"name":"ambientHarmonics","body":[-1,0,396,397,25],"calls":[]},{"name":"reliefSunShade","body":[-1,0,398],"calls":[0,"relieved",0,"reliefShade"]},{"name":"modelAlbedoAlone","body":[-1,0,399,-1,1,34,-1,46,400,-1,47,36,-1,46,25,-1,1,25,-1,0,37],"calls":[]},{"name":"weatherRing","body":[-1,0,401,402,403,404],"calls":[0,"fxHash"]},{"name":"fxNoise","body":[-1,0,405,406,407],"calls":[0,"fxHash"]},{"name":"weatherLay","body":[-1,0,408,-1,43,409,410,411,412,413,-1,42,345,-1,43,414,415,416,417,418,419,420,421,-1,42,25,-1,0,233],"calls":[43,"fxNoise",43,"weatherRing"]},{"name":"decalLinear","body":[-1,0,422,423],"calls":[]},{"name":"baseDecals","body":[-1,0,424,425,426],"calls":[0,"decalLinear"]},{"name":"sheenAlbedo","body":[-1,0,427],"calls":[]},{"name":"paintedLight","body":[-1,0,428],"calls":[]},{"name":"modelRead","body":[-1,0,429,-1,4,73,-1,5,74,-1,4,25,-1,5,75,430,-1,0,431],"calls":[5,"relieved"]},{"name":"finishSurface","body":[-1,0,432,433,434],"calls":[0,"modelRead",0,"paintedLight",0,"sheenAlbedo",0,"coatFresnel"]},{"name":"eyeIrisDisc","body":[-1,0,435],"calls":[]},{"name":"eyeSurface","body":[-1,0,436],"calls":[0,"eyeIrisDisc"]},{"name":"skinSurface","body":[-1,0,437,438,-1,33,35,-1,34,439,-1,33,25,-1,0,440,441],"calls":[]},{"name":"hairIndirect","body":[-1,0,442,443],"calls":[0,"hairAcross",0,"hairLobes"]},{"name":"hairSurface","body":[-1,0,444,445],"calls":[0,"hairIndirect"]},{"name":"anisotropicSurface","body":[-1,0,446,447,448],"calls":[]},{"name":"tangentFrame","body":[-1,0,449,450,451],"calls":[]},{"name":"modelSurface","body":[-1,0,452,453,-1,17,454,-1,37,455,-1,22,456,-1,0,457,-1,1,34,-1,2,35,-1,3,458,-1,2,25,-1,1,25,-1,0,459,460,-1,38,269,-1,35,461,-1,38,25,-1,18,143,-1,17,462,-1,18,25,-1,1,34,-1,36,463,-1,1,25,-1,39,196,-1,37,464,-1,39,25,-1,21,147,-1,22,465,-1,21,25,-1,0,233],"calls":[0,"tangentFrame",0,"modelRead",35,"anisotropicSurface",17,"hairSurface",36,"skinSurface",37,"eyeSurface",22,"finishSurface"]},{"name":"modelSeesBehind","body":[-1,0,466,-1,18,143,-1,17,36,-1,18,25,-1,1,34,-1,36,36,-1,1,25,-1,0,37],"calls":[]},{"name":"modelOn","body":[-1,0,467,-1,38,269,-1,35,36,-1,38,25,-1,18,143,-1,17,36,-1,18,25,-1,1,34,-1,36,36,-1,1,25,-1,39,196,-1,37,36,-1,39,25,-1,21,147,-1,22,36,-1,21,25,-1,0,37],"calls":[]},{"name":"customGradAmong","body":[-1,0,468],"calls":[0,"customHas"]},{"name":"customPictureGrad","body":[-1,0,469,470,471],"calls":[0,"customGradAmong"]},{"name":"customLevelAmong","body":[-1,0,472],"calls":[0,"customHas"]},{"name":"customPictureLod","body":[-1,0,473,474,475],"calls":[0,"customLevelAmong"]},{"name":"customAmong","body":[-1,0,476],"calls":[0,"customHas"]},{"name":"customPictureOf","body":[-1,0,477,478],"calls":[0,"customAmong"]},{"name":"customTexel","body":[-1,0,479,480,481],"calls":[0,"customHas"]},{"name":"customPicture","body":[-1,0,482],"calls":[0,"customTexel"]},{"name":"customSurface","body":[-1,0,483,484,485,486,487,488,233],"calls":[0,"customPicture",0,"customPictureOf",0,"customPictureLod",0,"customPictureGrad"]},{"name":"iridescentMask","body":[-1,0,489,490,491,492],"calls":[]},{"name":"iridescentBase","body":[-1,0,493,494,495,496,497,498],"calls":[0,"iridescentMask"]},{"name":"iridescent","body":[-1,0,499,500],"calls":[]},{"name":"overlayRimBase","body":[-1,0,501],"calls":[0,"overlayRimWeight"]},{"name":"leantUp","body":[-1,0,502,503],"calls":[]},{"name":"surfaceHeight","body":[-1,0,504],"calls":[]},{"name":"grainHash","body":[-1,0,505,506],"calls":[]},{"name":"grain_2","body":[-1,0,507,508,509,510,511],"calls":[0,"grainHash"]},{"name":"detailRegion","body":[-1,0,512],"calls":[]},{"name":"detailSlopes","body":[-1,0,513,514,515],"calls":[]},{"name":"surfaceDetail","body":[-1,0,516,517,518,514,519,520,521,522,523,524],"calls":[0,"reliefShift",0,"tangentFrame",0,"detailSlopes",0,"detailRegion"]},{"name":"detailed","body":[-1,0,525,526],"calls":[]},{"name":"overlayWrinkle","body":[-1,0,527,528,529,530],"calls":[0,"overlayImagesBound",0,"tangentFrame",0,"overlayImage"]},{"name":"reliefNormal","body":[-1,0,531,532,533,534,535,536,537],"calls":[0,"relieved",0,"reliefDepth"]},{"name":"normalRead","body":[-1,0,538,-1,4,73,-1,5,74,-1,4,25,-1,5,75,539,-1,0,540],"calls":[5,"relieved"]},{"name":"layerStrengthen","body":[-1,0,541,-1,7,86,-1,6,542,-1,7,25,-1,0,543,25],"calls":[]},{"name":"layerNormalTexel","body":[-1,0,544],"calls":[0,"normalRead"]},{"name":"layeredTexel","body":[-1,0,545,546,547,548],"calls":[0,"layerAt",0,"layerTimes",0,"layerNormalTexel",0,"layerStrengthen",0,"layerShare"]},{"name":"layerExtras","body":[-1,0,549,-1,7,86,-1,6,550,-1,7,25,-1,0,551],"calls":[]},{"name":"layeredMeshTexel","body":[-1,0,552],"calls":[0,"reliefShift",0,"layerExtras",0,"layerNormalTexel"]},{"name":"layeredMeshNormal","body":[-1,0,553,554],"calls":[]},{"name":"triplanarTexel","body":[-1,0,555],"calls":[]},{"name":"triplanarNormal","body":[-1,0,556,557,558],"calls":[0,"triplanarWeights",0,"triplanarTexel"]},{"name":"normalMapped","body":[-1,0,559,-1,9,560,-1,16,561,562,-1,0,563,564,-1,8,104,-1,9,565,566,-1,8,25,-1,9,567,-1,0,128,-1,15,129,-1,16,130,-1,15,25,-1,16,568,-1,0,569,570,571,572,573],"calls":[9,"triplanar",9,"triplanarNormal",16,"layered",16,"layeredMeshNormal",16,"tangentFrame",16,"layeredMeshTexel",16,"layeredTexel",0,"normalRead",0,"tangentFrame"]},{"name":"seenSide","body":[-1,0,574,575,576],"calls":[]},{"name":"fxWindows","body":[-1,0,577,578,579,580,581,582,583,584,585,25],"calls":[0,"fxHash"]},{"name":"fxWeather","body":[-1,0,586,587,588],"calls":[0,"fxNoise"]},{"name":"weatherOpen","body":[-1,0,589],"calls":[]},{"name":"weatherBegin","body":[-1,0,590,-1,43,591,-1,42,345,-1,43,592,-1,42,25,-1,0,233],"calls":[43,"weatherOpen"]},{"name":"reliefSurface","body":[-1,0,593,594,595,596,597,598],"calls":[0,"relieved",0,"reliefDepth",0,"reliefWaters",0,"physicalSpecular"]},{"name":"ormRead","body":[-1,0,599,-1,4,73,-1,5,74,-1,4,25,-1,5,75,600,-1,0,601],"calls":[5,"relieved"]},{"name":"triplanarOrm","body":[-1,0,602],"calls":[0,"triplanarWeights"]},{"name":"layerRanges","body":[-1,0,603,-1,6,604,-1,7,86,-1,6,605,-1,7,25,-1,0,606],"calls":[]},{"name":"layeredOrm","body":[-1,0,607,608,609,610],"calls":[0,"layerAt",0,"layerTimes",0,"ormRead",0,"layerRanges",0,"layerShare"]},{"name":"ormTexel","body":[-1,0,611,-1,10,85,-1,9,387,-1,0,612,-1,11,120,-1,10,613,-1,11,25,-1,10,122,-1,0,128,-1,15,129,-1,16,614,-1,15,25,-1,16,615,-1,0,616,-1,8,104,-1,9,617,-1,8,25,-1,9,618,-1,0,619],"calls":[10,"customHas",16,"layered",16,"layeredOrm",9,"triplanar",9,"triplanarOrm",0,"ormRead"]},{"name":"layeredColor","body":[-1,0,620],"calls":[]},{"name":"coverageAlpha","body":[-1,0,621],"calls":[]},{"name":"cutoutKeeps","body":[-1,0,622],"calls":[]},{"name":"cutoutShare","body":[-1,0,623],"calls":[]},{"name":"cutoutAlpha","body":[-1,0,624],"calls":[]},{"name":"albedoRead","body":[-1,0,625,-1,4,73,-1,5,74,-1,4,25,-1,5,75,626,-1,0,627],"calls":[5,"relieved"]},{"name":"triplanarAlbedo","body":[-1,0,628],"calls":[0,"triplanarWeights"]},{"name":"layerTint","body":[-1,0,629,-1,7,86,-1,6,630,-1,7,25,-1,0,631],"calls":[]},{"name":"layeredAlbedo","body":[-1,0,632,633,634],"calls":[0,"layerAt",0,"layerTimes",0,"albedoRead",0,"layerTint",0,"layerShare"]},{"name":"albedoTexel","body":[-1,0,635,-1,9,386,-1,0,636,637,-1,15,129,-1,16,638,-1,15,25,-1,16,639,-1,0,640,-1,8,104,-1,9,641,-1,8,25,-1,9,642,-1,0,643],"calls":[16,"layered",16,"layeredAlbedo",9,"triplanar",9,"triplanarAlbedo",0,"albedoRead"]},{"name":"overlayCuts","body":[-1,0,644],"calls":[0,"overlayDissolveNoise"]},{"name":"ditherThreshold","body":[-1,0,645,25],"calls":[]},{"name":"ditherKeeps","body":[-1,0,646],"calls":[0,"ditherThreshold"]},{"name":"layerNamedSpecular","body":[-1,0,647,-1,6,85,-1,7,86,-1,6,648,-1,7,25,-1,0,649,25],"calls":[6,"layerLook"]},{"name":"layeredSpecular","body":[-1,0,650,-1,6,651,-1,7,86,-1,6,652,653,654,655,-1,7,25,-1,0,656,25],"calls":[6,"layerNamedSpecular",6,"layerShare"]},{"name":"layerPick","body":[-1,0,657,658],"calls":[]},{"name":"layerWeights","body":[-1,0,659],"calls":[0,"reliefShift",0,"layerExtras",0,"ormRead",0,"modelRead"]},{"name":"layerOcclusionRange","body":[-1,0,660,-1,7,86,-1,6,661,-1,7,25,-1,0,662],"calls":[]},{"name":"layerOcclusionStrengths","body":[-1,0,663,-1,7,86,-1,6,664,-1,7,25,-1,0,100],"calls":[]},{"name":"layeredBegin","body":[-1,0,665,666,667,668,669,670,671,672],"calls":[0,"layerOcclusionStrengths",0,"layerExtras",0,"layerOcclusionRange",0,"reliefShift",0,"ormRead",0,"layerWeights",0,"layerPlace",0,"layerPick"]},{"name":"reliefBegin","body":[-1,0,673,674,675,676,677,678,679,680,681,682],"calls":[0,"relieved",0,"reliefDepth"]},{"name":"eyeRefract","body":[-1,0,683,684,685,686],"calls":[0,"eyeIrisDisc",0,"tangentFrame"]},{"name":"modelSurfaceAt","body":[-1,0,687,-1,37,142,-1,39,196,-1,37,688,689,-1,39,25,-1,0,690],"calls":[37,"eyeRefract"]},{"name":"fxAnimate","body":[-1,0,691,692],"calls":[]},{"name":"fxLoad","body":[-1,0,693],"calls":[]},{"name":"fxClear","body":[-1,0,694,695],"calls":[]},{"name":"projectSurface","body":[-1,0,696,-1,8,104,-1,9,105,-1,8,25,-1,9,697,-1,0,233],"calls":[9,"projected",9,"planarAt"]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,737,-1,5,738,-1,0,739,-1,43,740,-1,0,741,742,743,-1,5,744,-1,43,745,-1,0,746,747,-1,43,748,-1,0,749,750,-1,40,751,-1,0,752,-1,56,753,-1,0,754,755,-1,57,756,-1,58,757,-1,59,758,759,-1,58,760,761,-1,60,762,-1,58,763,-1,60,764,765,766,767,768,-1,58,769,770,-1,61,771,-1,58,772,773,774,775,776,777,-1,60,778,779,-1,58,780,781,-1,0,782,783,-1,50,784,-1,53,785,-1,0,786,787,788,789,-1,51,790,-1,0,791,-1,53,792,793,-1,62,794,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,879,-1,4,73,-1,5,880,-1,4,25,-1,0,881,-1,15,129,-1,16,882,-1,15,25,-1,16,883,25,-1,0,884,885,886,-1,42,345,-1,43,887,-1,42,25,-1,0,888,889,890,891,-1,4,73,-1,5,892,-1,4,25,-1,42,345,-1,43,893,-1,42,25,-1,0,894,895,896,897,898,-1,42,345,-1,43,899,900,901,-1,42,25,-1,0,902,-1,41,312,-1,40,903,904,-1,41,25,-1,0,905,906,907,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,910,911,912,-1,72,25,-1,0,913,-1,73,914,-1,57,915,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,919,920,-1,75,25,-1,58,921,-1,76,922,-1,63,923,-1,76,25,-1,58,924,925,-1,77,926,-1,60,927,-1,77,25,-1,58,928,929,930,-1,77,926,-1,60,931,-1,77,25,-1,58,932,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,937,938,939,940,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,943,944,-1,78,73,-1,61,945,-1,78,25,-1,58,946,947,948,949,950,-1,79,143,-1,80,287,-1,79,25,-1,58,951,952,953,954,955,-1,77,926,-1,60,956,957,-1,77,25,-1,58,958,959,-1,74,25,-1,0,960,961,-1,12,123,-1,13,962,963,-1,12,25,-1,0,964,965,-1,66,823,-1,50,966,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,69,850,-1,53,968,-1,69,25,-1,0,969,970,971,972,-1,67,838,-1,51,973,974,-1,67,25,-1,0,975,-1,69,850,-1,53,976,977,-1,69,25,-1,81,978,-1,62,979,980,-1,81,25,-1,0,981,982],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"main","body":[-1,0,983],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,984],"calls":[]},{"name":"","body":[-1,0,985],"calls":[]},{"name":"","body":[-1,0,986],"calls":[]},{"name":"glassUnmix","body":[-1,0,987,988],"calls":[]},{"name":"octEncode","body":[-1,0,989,990,991],"calls":[]},{"name":"lampGlassColour","body":[-1,0,992,993,994,995],"calls":[0,"octEncode",0,"glassUnmix"]},{"name":"lampGlassFrost","body":[-1,0,996,997,998],"calls":[]},{"name":"tapStrength","body":[-1,0,999],"calls":[]},{"name":"shadowReach","body":[-1,0,1000],"calls":[]},{"name":"lampGlassTap","body":[-1,0,1001,1002,1003,1004,1005,1006,1007],"calls":[0,"octEncode",0,"shadowReach",0,"tapStrength"]},{"name":"lampGlassNear","body":[-1,0,1008],"calls":[0,"octEncode"]},{"name":"lampGlassTint","body":[-1,0,1009,1010,1011,1012,1013,1014,1015,1016,1017,1018,1019,1020,1021,1022,1023,1024,25],"calls":[0,"lampGlassNear",0,"octEncode",0,"lampGlassTap",0,"lampGlassFrost",0,"lampGlassColour"]},{"name":"areaGlassTint","body":[-1,0,1025,-1,82,1026,1027,-1,83,1028,-1,82,1029,-1,83,25,-1,0,631],"calls":[82,"lampGlassTint"]},{"name":"areaShadow","body":[-1,0,1030,1031,1032,1033,1034,1019,1020,1035,1036,1037,1038,1039,1040,25],"calls":[0,"octEncode",0,"shadowReach",0,"tapStrength"]},{"name":"pointShadow","body":[-1,0,1041,1033,1042,1036,1043,1044,1040,25],"calls":[0,"octEncode",0,"shadowReach",0,"tapStrength"]},{"name":"pointGlassTint","body":[-1,0,1045,-1,82,1026,1027,-1,83,1028,-1,82,1046,-1,83,25,-1,0,631],"calls":[82,"lampGlassTint"]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,737,-1,5,738,-1,0,739,-1,43,740,-1,0,741,742,743,-1,5,744,-1,43,745,-1,0,746,747,-1,43,748,-1,0,749,750,-1,40,751,-1,0,752,-1,56,753,-1,0,754,755,-1,57,756,-1,58,757,-1,59,758,759,-1,58,1047,761,-1,60,762,-1,58,763,-1,60,764,765,766,767,768,-1,58,1048,1049,1050,1051,-1,61,1052,-1,58,772,773,1053,1054,1055,1056,-1,60,1057,787,1058,1059,1060,1061,-1,58,780,781,-1,0,1062,1063,-1,50,1064,-1,53,785,-1,0,1065,1066,-1,51,1067,-1,0,791,-1,53,792,793,-1,62,1068,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,879,-1,4,73,-1,5,880,-1,4,25,-1,0,881,-1,15,129,-1,16,882,-1,15,25,-1,16,883,25,-1,0,884,885,886,-1,42,345,-1,43,887,-1,42,25,-1,0,888,889,890,891,-1,4,73,-1,5,892,-1,4,25,-1,42,345,-1,43,893,-1,42,25,-1,0,894,895,896,897,898,-1,42,345,-1,43,899,900,901,-1,42,25,-1,0,902,-1,41,312,-1,40,903,904,-1,41,25,-1,0,905,906,907,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,910,911,912,-1,72,25,-1,0,913,-1,73,914,-1,57,915,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,919,920,-1,75,25,-1,58,921,-1,76,922,-1,63,923,-1,76,25,-1,58,1069,925,-1,77,926,-1,60,927,-1,77,25,-1,58,928,929,930,-1,77,926,-1,60,931,-1,77,25,-1,58,932,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,937,938,939,940,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,1070,-1,79,143,-1,80,1071,25,-1,79,25,-1,58,1072,1073,1074,1075,1076,1077,1078,1079,1080,-1,78,73,-1,61,1081,1082,-1,78,25,-1,58,946,947,948,1083,-1,79,143,-1,80,287,-1,79,25,-1,58,1084,1085,1086,1087,1088,1089,1090,-1,77,926,-1,60,1091,1092,1093,1094,1095,1096,1097,1098,1099,1100,-1,77,25,-1,58,958,1101,-1,74,25,-1,0,1102,1103,-1,12,123,-1,13,1104,-1,12,25,-1,0,1105,1106,-1,66,823,-1,50,1107,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,69,850,-1,53,968,-1,69,25,-1,0,1108,1109,1110,1111,1112,-1,67,838,-1,51,1113,1114,1115,1116,1117,-1,67,25,-1,0,975,-1,69,850,-1,53,976,1118,-1,69,25,-1,81,978,-1,62,1119,1120,-1,81,25,-1,0,1121],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",58,"pointGlassTint",58,"pointShadow",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"modelShade",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",60,"areaShadow",60,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1122],"calls":[]},{"name":"","body":[-1,0,1123],"calls":[]},{"name":"","body":[-1,0,1124],"calls":[]},{"name":"movingSunSpan","body":[-1,0,1125],"calls":[]},{"name":"sunMapFade","body":[-1,0,1126,1127,1128],"calls":[]},{"name":"sunGlassLayer","body":[-1,0,1129,1130,1131,1132],"calls":[0,"glassUnmix"]},{"name":"movingSunAt","body":[-1,0,1133],"calls":[]},{"name":"sunGlassLookup","body":[-1,0,1134,1135,1136,-1,84,454,-1,0,1137,1138,-1,85,1139,-1,84,1140,1141,-1,85,25,-1,0,1142,132,1143,1144,1145,1146,1147,1148,-1,85,1139,-1,84,1149,-1,85,25,-1,84,1150,-1,85,1139,-1,84,1151,-1,85,125,-1,86,1152,-1,85,1153,-1,84,1154,-1,85,125,-1,86,1155,-1,85,25,-1,0,1156,1157,-1,84,25,-1,0,1158,25],"calls":[84,"movingSunAt",0,"sunGlassLayer",84,"sunMapFade",84,"movingSunSpan"]},{"name":"sunGlassTint","body":[-1,0,1159,-1,82,386,-1,83,1028,-1,82,1160,689,-1,83,25,-1,0,631],"calls":[82,"sunGlassLookup"]},{"name":"sunLeeway","body":[-1,0,1161],"calls":[]},{"name":"sunSpreadTexel","body":[-1,0,1162,1163],"calls":[]},{"name":"sunTexel","body":[-1,0,1164,1165],"calls":[]},{"name":"sunSpread","body":[-1,0,1166],"calls":[]},{"name":"sunTapsAside","body":[-1,0,1167],"calls":[]},{"name":"directionalVisibilityAt","body":[-1,0,1168],"calls":[0,"shadowReach"]},{"name":"movingSunFiltered","body":[-1,0,1169,1170,1171,1172,1173,704,1174,1175,1176,1177,1178,1179],"calls":[0,"sunMapFade",0,"sunTapsAside",0,"sunSpread",0,"sunTexel",0,"sunSpreadTexel",0,"sunLeeway",0,"directionalVisibilityAt"]},{"name":"movingSunCoarse","body":[-1,0,1180,1181,1182,1183],"calls":[0,"sunMapFade",0,"directionalVisibilityAt"]},{"name":"directionalVisibility","body":[-1,0,1184,1185],"calls":[0,"directionalVisibilityAt"]},{"name":"sunPixel","body":[-1,0,1186],"calls":[]},{"name":"receiverPlaneDepthGradient","body":[-1,0,1187,1188],"calls":[]},{"name":"shadowFactor","body":[-1,0,1189,-1,84,1190,-1,0,1191,-1,84,1192,-1,0,1193,-1,84,1194,-1,86,1195,-1,0,1196,1197,-1,84,1198,-1,0,1199,1200,1201,1202,1203,1204,1205,1206,1207,-1,86,1208,-1,0,1209,1210,1211,-1,85,1139,-1,84,1212,-1,85,25,-1,0,1213,1214,1215,1216,-1,85,1139,-1,84,1217,1218,-1,85,25,-1,0,1219,1220,-1,85,1139,-1,84,1221,1222,-1,85,125,-1,86,1223,1224,-1,85,25,-1,0,1225,1226,-1,85,1139,-1,84,1227,-1,85,25,-1,0,1228,1229,1230,1231,1232,-1,85,1233,-1,86,1234,-1,85,25,-1,0,1235,-1,85,1139,-1,84,1236,-1,85,125,-1,86,1237,-1,85,25,-1,0,1238],"calls":[0,"receiverPlaneDepthGradient",0,"sunPixel",84,"movingSunAt",84,"receiverPlaneDepthGradient",84,"sunPixel",84,"sunMapFade",0,"directionalVisibility",84,"movingSunSpan",84,"movingSunCoarse",86,"directionalVisibility",84,"movingSunFiltered",0,"sunTapsAside",0,"sunSpread",0,"sunTexel",0,"sunSpreadTexel",0,"sunLeeway"]},{"name":"weatherRing","body":[-1,0,1239,402,1240,404],"calls":[0,"fxHash"]},{"name":"weatherOpen","body":[-1,0,1241,1242,1243,1244,1245,1246,1247],"calls":[0,"fxNoise"]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,1248,1249,-1,5,1250,-1,0,1251,1252,-1,43,1253,-1,0,1254,1255,1256,1257,-1,5,1258,-1,43,1259,-1,0,746,1260,-1,43,1261,1262,-1,0,749,750,-1,40,1263,-1,0,1264,-1,56,1265,-1,0,754,755,-1,57,1266,-1,58,757,-1,59,758,1267,-1,58,760,1268,-1,60,1269,-1,58,763,-1,60,1270,1271,1272,1273,1274,1275,-1,58,769,770,-1,61,1276,-1,58,772,773,1277,1278,1279,-1,60,1280,-1,58,780,781,-1,0,1281,1282,-1,50,1283,-1,53,785,-1,0,1284,1285,1286,-1,51,1287,-1,0,791,-1,53,792,793,-1,62,1288,1289,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,1290,-1,18,143,-1,17,1291,-1,18,25,-1,1,34,-1,36,1292,-1,1,25,-1,0,1293,1294,-1,4,73,-1,5,1295,-1,4,25,-1,0,1296,1297,-1,15,129,-1,16,1298,-1,15,25,-1,16,1299,-1,0,1300,1301,1302,-1,42,345,-1,43,1303,-1,42,25,-1,0,1304,1305,1306,1307,1308,-1,4,73,-1,5,1309,-1,4,25,-1,42,345,-1,43,1310,-1,42,25,-1,0,1311,1312,1313,-1,42,345,-1,43,1314,-1,42,25,-1,0,902,-1,41,312,-1,40,1315,1316,1317,-1,41,25,-1,0,1318,911,1319,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,1320,-1,72,25,-1,0,913,-1,73,914,-1,57,1321,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,1322,-1,75,25,-1,58,921,-1,76,922,-1,63,1323,1324,-1,76,25,-1,58,924,1325,1326,-1,77,926,-1,60,927,-1,77,25,-1,58,928,1327,1328,930,-1,77,926,-1,60,1329,1330,1331,1332,-1,77,25,-1,58,1333,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,1334,1335,1336,1337,1338,1339,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,943,944,-1,78,73,-1,61,1340,-1,78,25,-1,58,946,947,948,1341,-1,79,143,-1,80,287,-1,79,25,-1,58,951,1342,1343,1344,955,-1,77,926,-1,60,1345,1346,1347,1348,1349,1350,-1,77,25,-1,58,958,959,-1,74,25,-1,0,1351,-1,12,123,-1,13,1352,-1,12,25,-1,0,1353,1354,965,-1,66,823,-1,50,1355,1356,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,69,850,-1,53,968,-1,69,25,-1,0,1357,1358,1359,1360,-1,67,838,-1,51,1361,1362,1363,1364,-1,67,25,-1,0,975,-1,69,850,-1,53,976,1365,-1,69,25,-1,81,978,-1,62,1366,-1,81,25,-1,0,1367,1368],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"main","body":[-1,0,1369,1370],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,1371],"calls":[]},{"name":"","body":[-1,0,1372],"calls":[]},{"name":"","body":[-1,0,1373],"calls":[]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,1248,1249,-1,5,1250,-1,0,1251,1252,-1,43,1253,-1,0,1254,1255,1256,1257,-1,5,1258,-1,43,1259,-1,0,746,1260,-1,43,1261,1262,-1,0,749,750,-1,40,1263,-1,0,1264,-1,56,1265,-1,0,754,755,-1,57,1266,-1,58,757,-1,59,758,1267,-1,58,1047,1268,-1,60,1269,-1,58,763,-1,60,1270,1271,1272,1273,1274,1275,-1,58,1048,1049,1374,1375,1376,770,-1,61,1377,-1,58,772,773,1378,1379,1380,-1,60,1381,1382,1383,1384,1385,-1,58,780,781,-1,0,1386,1387,-1,50,1388,-1,53,785,-1,0,1389,1390,-1,51,1391,1392,-1,0,791,-1,53,792,793,-1,62,1393,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,1290,-1,18,143,-1,17,1291,-1,18,25,-1,1,34,-1,36,1292,-1,1,25,-1,0,1293,1294,-1,4,73,-1,5,1295,-1,4,25,-1,0,1296,1297,-1,15,129,-1,16,1298,-1,15,25,-1,16,1299,-1,0,1300,1301,1302,-1,42,345,-1,43,1303,-1,42,25,-1,0,1304,1305,1306,1307,1308,-1,4,73,-1,5,1309,-1,4,25,-1,42,345,-1,43,1310,-1,42,25,-1,0,1311,1312,1313,-1,42,345,-1,43,1314,-1,42,25,-1,0,902,-1,41,312,-1,40,1315,1316,1317,-1,41,25,-1,0,1318,911,1319,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,1320,-1,72,25,-1,0,913,-1,73,914,-1,57,1321,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,1322,-1,75,25,-1,58,921,-1,76,922,-1,63,1323,1324,-1,76,25,-1,58,1069,1325,1326,-1,77,926,-1,60,927,-1,77,25,-1,58,928,1327,1328,930,-1,77,926,-1,60,1329,1330,1331,1332,-1,77,25,-1,58,1333,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,1334,1335,1336,1337,1338,1339,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,1394,-1,79,143,-1,80,1071,25,-1,79,25,-1,58,1072,1073,1074,1395,1396,1397,1398,1399,1400,-1,78,73,-1,61,1401,-1,78,25,-1,58,946,947,948,1402,1403,-1,79,143,-1,80,287,-1,79,25,-1,58,1404,1405,1406,1407,1090,-1,77,926,-1,60,1408,1092,1409,1410,1411,-1,77,25,-1,58,958,1101,-1,74,25,-1,0,1412,-1,12,123,-1,13,1413,-1,12,25,-1,0,1414,-1,66,823,-1,50,1415,1416,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,69,850,-1,53,968,-1,69,25,-1,0,1417,1418,1419,1420,-1,67,838,-1,51,1421,-1,67,25,-1,0,975,-1,69,850,-1,53,976,1422,-1,69,25,-1,81,978,-1,62,1423,-1,81,25,-1,0,1424,1425],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",58,"pointGlassTint",58,"pointShadow",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"modelShade",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",60,"areaShadow",60,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1426],"calls":[]},{"name":"","body":[-1,0,1427],"calls":[]},{"name":"octInsetUv","body":[-1,0,1428],"calls":[0,"octEncode"]},{"name":"probeCoord","body":[-1,0,1429,1430,1431],"calls":[0,"octInsetUv"]},{"name":"probeRadiance","body":[-1,0,1432,1433,1434],"calls":[0,"probeCoord"]},{"name":"probeLayer","body":[-1,0,1435],"calls":[]},{"name":"probeCell","body":[-1,0,1436,233],"calls":[]},{"name":"gridRadiance","body":[-1,0,1437,1438,1439,1440,1441,1442,1443],"calls":[0,"probeCell",0,"probeLayer",0,"probeRadiance"]},{"name":"finishOver","body":[-1,0,320,1444,1445,1446,1447],"calls":[0,"gridRadiance",0,"mirrorSeen",0,"envBrdfApprox"]},{"name":"probeGridOutside","body":[-1,0,1448,1449],"calls":[]},{"name":"probeLayerCount","body":[-1,0,1450],"calls":[]},{"name":"probeVisible","body":[-1,0,1451,1452],"calls":[0,"octInsetUv",0,"probeLayerCount"]},{"name":"probeIrradiance","body":[-1,0,1453,1454,1455,1456],"calls":[0,"probeCoord"]},{"name":"gridIrradiance","body":[-1,0,1457,1458,1459],"calls":[0,"probeCell",0,"probeLayer",0,"probeIrradiance",0,"probeVisible"]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,737,-1,5,738,-1,0,1460,1461,1462,1463,-1,43,1464,-1,0,1465,1466,1467,-1,5,1259,-1,43,1468,-1,0,746,1469,1470,-1,43,1471,-1,0,1472,1473,1474,-1,40,1475,-1,0,1476,-1,56,1477,-1,0,754,755,-1,57,1478,-1,58,757,-1,59,758,1479,-1,58,760,1480,-1,60,1481,1482,-1,58,763,-1,60,1483,1484,1485,-1,58,769,770,-1,61,1486,-1,58,772,773,1487,1488,1489,-1,60,1490,1491,-1,58,780,781,-1,0,1492,1493,1494,-1,50,1495,1496,-1,53,785,-1,0,1497,1498,1499,-1,51,1500,1501,1502,-1,0,791,-1,53,792,793,-1,62,1503,1504,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,879,-1,4,73,-1,5,880,-1,4,25,-1,0,1505,1506,1507,-1,15,129,-1,16,1508,-1,15,25,-1,16,1509,-1,0,1510,1511,1512,1513,1514,-1,42,345,-1,43,1515,-1,42,25,-1,0,1516,1517,1518,-1,4,73,-1,5,1519,-1,4,25,-1,42,345,-1,43,1520,-1,42,25,-1,0,1521,1522,1523,1524,1525,-1,42,345,-1,43,1526,-1,42,25,-1,0,1527,-1,41,312,-1,40,1528,-1,41,25,-1,0,1529,1530,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,1531,1532,-1,72,25,-1,0,913,-1,73,914,-1,57,1533,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,1534,-1,75,25,-1,58,921,-1,76,922,-1,63,1535,-1,76,25,-1,58,924,1536,1537,1326,-1,77,926,-1,60,927,-1,77,25,-1,58,928,1538,930,-1,77,926,-1,60,1539,-1,77,25,-1,58,1540,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,1541,1542,1543,1544,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,943,944,-1,78,73,-1,61,1545,-1,78,25,-1,58,946,947,948,1546,1547,-1,79,143,-1,80,287,-1,79,25,-1,58,951,1548,1549,1550,1551,955,-1,77,926,-1,60,1552,1553,1554,1555,1556,-1,77,25,-1,58,958,959,-1,74,25,-1,0,1557,1558,-1,12,123,-1,13,1559,-1,12,25,-1,0,1560,965,-1,66,823,-1,50,1561,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,69,850,-1,53,968,-1,69,25,-1,0,1562,1563,1564,-1,67,838,-1,51,1565,1566,1567,-1,67,25,-1,0,975,-1,69,850,-1,53,976,1568,-1,69,25,-1,81,978,-1,62,1569,-1,81,25,-1,0,1570,1571],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1572],"calls":[]},{"name":"","body":[-1,0,1573],"calls":[]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,737,-1,5,738,-1,0,1460,1461,1462,1463,-1,43,1464,-1,0,1465,1466,1467,-1,5,1259,-1,43,1468,-1,0,746,1469,1470,-1,43,1471,-1,0,1472,1473,1474,-1,40,1475,-1,0,1476,-1,56,1477,-1,0,754,755,-1,57,1478,-1,58,757,-1,59,758,1479,-1,58,1047,1480,-1,60,1481,1482,-1,58,763,-1,60,1483,1484,1485,-1,58,1048,1049,1574,1575,-1,61,1576,-1,58,772,773,1577,1578,1579,1580,-1,60,1581,1582,1583,1584,1585,-1,58,780,781,-1,0,1586,-1,50,1587,-1,53,785,-1,0,1588,1589,1590,-1,51,1591,-1,0,791,-1,53,792,793,-1,62,1592,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,879,-1,4,73,-1,5,880,-1,4,25,-1,0,1505,1506,1507,-1,15,129,-1,16,1508,-1,15,25,-1,16,1509,-1,0,1510,1511,1512,1513,1514,-1,42,345,-1,43,1515,-1,42,25,-1,0,1516,1517,1518,-1,4,73,-1,5,1519,-1,4,25,-1,42,345,-1,43,1520,-1,42,25,-1,0,1521,1522,1523,1524,1525,-1,42,345,-1,43,1526,-1,42,25,-1,0,1527,-1,41,312,-1,40,1528,-1,41,25,-1,0,1529,1530,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,1531,1532,-1,72,25,-1,0,913,-1,73,914,-1,57,1533,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,1534,-1,75,25,-1,58,921,-1,76,922,-1,63,1535,-1,76,25,-1,58,1069,1536,1537,1326,-1,77,926,-1,60,927,-1,77,25,-1,58,928,1538,930,-1,77,926,-1,60,1539,-1,77,25,-1,58,1540,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,1541,1542,1543,1544,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,1593,1594,-1,79,143,-1,80,1071,25,-1,79,25,-1,58,1072,1073,1074,1595,1596,1597,1598,1599,-1,78,73,-1,61,1600,-1,78,25,-1,58,946,947,948,1601,-1,79,143,-1,80,287,-1,79,25,-1,58,1602,1603,1604,1605,1606,1607,1608,1609,1610,1090,-1,77,926,-1,60,1611,1612,1613,1614,1092,1615,1616,1617,1618,1619,1620,1621,1622,-1,77,25,-1,58,958,1101,-1,74,25,-1,0,1623,1624,-1,12,123,-1,13,1625,-1,12,25,-1,0,1626,-1,66,823,-1,50,1627,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,69,850,-1,53,968,-1,69,25,-1,0,1628,1629,1630,1631,-1,67,838,-1,51,1632,1633,1634,-1,67,25,-1,0,975,-1,69,850,-1,53,976,1635,-1,69,25,-1,81,978,-1,62,1636,-1,81,25,-1,0,1637],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",58,"pointGlassTint",58,"pointShadow",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"modelShade",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",60,"areaShadow",60,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1638],"calls":[]},{"name":"","body":[-1,0,1639],"calls":[]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,1248,1249,-1,5,1250,-1,0,1460,1640,1641,-1,43,1642,-1,0,1643,1644,1645,1646,-1,5,1647,-1,43,1648,-1,0,746,1649,-1,43,1650,-1,0,1651,1652,1653,-1,40,1654,-1,0,1655,-1,56,1656,1657,-1,0,754,755,-1,57,1658,-1,58,757,-1,59,758,1659,-1,58,760,1660,1661,-1,60,1662,-1,58,763,-1,60,1663,1664,1665,-1,58,769,770,-1,61,1666,-1,58,772,773,1667,1668,1669,-1,60,1670,-1,58,780,781,-1,0,1671,1672,-1,50,1673,-1,53,785,-1,0,1674,1675,1676,-1,51,1677,1678,1679,-1,0,791,-1,53,792,793,-1,62,1680,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,1290,-1,18,143,-1,17,1291,-1,18,25,-1,1,34,-1,36,1292,-1,1,25,-1,0,1293,1294,-1,4,73,-1,5,1295,-1,4,25,-1,0,1681,1682,-1,15,129,-1,16,1683,-1,15,25,-1,16,1684,-1,0,1685,1686,1687,-1,42,345,-1,43,1688,-1,42,25,-1,0,1689,1690,1691,1692,1693,-1,4,73,-1,5,1694,-1,4,25,-1,42,345,-1,43,1695,-1,42,25,-1,0,1696,1697,1698,1699,1700,1701,-1,42,345,-1,43,1702,-1,42,25,-1,0,1703,1704,1705,1706,-1,41,312,-1,40,1707,1708,-1,41,25,-1,0,1709,1710,1711,1712,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,1713,-1,72,25,-1,0,913,-1,73,914,-1,57,1714,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,1715,-1,75,25,-1,58,921,-1,76,922,-1,63,1716,-1,76,25,-1,58,924,1717,1718,-1,77,926,-1,60,927,-1,77,25,-1,58,928,1719,930,-1,77,926,-1,60,1720,-1,77,25,-1,58,1721,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,1722,1723,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,943,944,-1,78,73,-1,61,1724,-1,78,25,-1,58,946,947,948,1725,1726,-1,79,143,-1,80,287,-1,79,25,-1,58,951,1727,1728,1729,955,-1,77,926,-1,60,1730,1731,1732,1733,-1,77,25,-1,58,958,959,-1,74,25,-1,0,1734,-1,12,123,-1,13,1735,-1,12,25,-1,0,1736,965,-1,66,823,-1,50,1737,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,69,850,-1,53,968,-1,69,25,-1,0,1738,1739,1740,1741,1742,1743,-1,67,838,-1,51,1744,1745,-1,67,25,-1,0,975,-1,69,850,-1,53,976,1746,-1,69,25,-1,81,978,-1,62,1747,1748,-1,81,25,-1,0,1749],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1750],"calls":[]},{"name":"","body":[-1,0,1751],"calls":[]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,1248,1249,-1,5,1250,-1,0,1460,1640,1641,-1,43,1642,-1,0,1643,1644,1645,1646,-1,5,1647,-1,43,1648,-1,0,746,1649,-1,43,1650,-1,0,1651,1652,1653,-1,40,1654,-1,0,1655,-1,56,1656,1657,-1,0,754,755,-1,57,1658,-1,58,757,-1,59,758,1659,-1,58,1047,1660,1661,-1,60,1662,-1,58,763,-1,60,1663,1664,1665,-1,58,1048,1049,1752,1753,-1,61,1754,-1,58,772,773,1755,1756,1757,1758,-1,60,1759,1760,-1,58,780,781,-1,0,1761,-1,50,1762,-1,53,785,-1,0,1763,-1,51,1764,-1,0,791,-1,53,792,793,-1,62,1765,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,1290,-1,18,143,-1,17,1291,-1,18,25,-1,1,34,-1,36,1292,-1,1,25,-1,0,1293,1294,-1,4,73,-1,5,1295,-1,4,25,-1,0,1681,1682,-1,15,129,-1,16,1683,-1,15,25,-1,16,1684,-1,0,1685,1686,1687,-1,42,345,-1,43,1688,-1,42,25,-1,0,1689,1690,1691,1692,1693,-1,4,73,-1,5,1694,-1,4,25,-1,42,345,-1,43,1695,-1,42,25,-1,0,1696,1697,1698,1699,1700,1701,-1,42,345,-1,43,1702,-1,42,25,-1,0,1703,1704,1705,1706,-1,41,312,-1,40,1707,1708,-1,41,25,-1,0,1709,1710,1711,1712,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,1713,-1,72,25,-1,0,913,-1,73,914,-1,57,1714,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,1715,-1,75,25,-1,58,921,-1,76,922,-1,63,1716,-1,76,25,-1,58,1069,1717,1718,-1,77,926,-1,60,927,-1,77,25,-1,58,928,1719,930,-1,77,926,-1,60,1720,-1,77,25,-1,58,1721,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,1722,1723,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,1766,-1,79,143,-1,80,1071,25,-1,79,25,-1,58,1072,1073,1074,1767,1768,1769,1770,-1,78,73,-1,61,1771,-1,78,25,-1,58,946,947,948,1772,1773,-1,79,143,-1,80,287,-1,79,25,-1,58,1774,1775,1776,1777,1778,1779,1090,-1,77,926,-1,60,1780,1095,1781,1092,1782,-1,77,25,-1,58,958,1101,-1,74,25,-1,0,1783,1784,-1,12,123,-1,13,1785,-1,12,25,-1,0,1786,-1,66,823,-1,50,1787,1788,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,69,850,-1,53,968,-1,69,25,-1,0,1789,1790,1791,-1,67,838,-1,51,1792,1793,1794,-1,67,25,-1,0,975,-1,69,850,-1,53,976,1795,-1,69,25,-1,81,978,-1,62,1796,-1,81,25,-1,0,1797],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",58,"pointGlassTint",58,"pointShadow",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"modelShade",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",60,"areaShadow",60,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1798],"calls":[]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,737,-1,5,738,-1,0,739,-1,43,740,-1,0,741,742,743,-1,5,744,-1,43,745,-1,0,746,747,-1,43,748,-1,0,749,750,-1,40,751,-1,0,752,-1,56,753,-1,0,754,755,-1,57,756,-1,58,757,-1,59,758,759,-1,58,760,761,-1,60,762,-1,58,763,-1,60,764,765,766,767,768,-1,58,769,770,-1,61,771,-1,58,772,773,774,775,776,777,-1,60,778,779,-1,58,780,781,-1,0,782,783,-1,50,784,-1,53,785,-1,0,786,787,788,789,-1,51,790,-1,0,791,-1,53,792,793,-1,62,794,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,879,-1,4,73,-1,5,880,-1,4,25,-1,0,881,-1,15,129,-1,16,882,-1,15,25,-1,16,883,25,-1,0,884,885,886,-1,42,345,-1,43,887,-1,42,25,-1,0,888,889,890,891,-1,4,73,-1,5,892,-1,4,25,-1,42,345,-1,43,893,-1,42,25,-1,0,894,895,896,897,898,-1,42,345,-1,43,899,900,901,-1,42,25,-1,0,902,-1,41,312,-1,40,903,904,-1,41,25,-1,0,905,906,907,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,910,911,912,-1,72,25,-1,0,913,-1,73,914,-1,57,915,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,919,920,-1,75,25,-1,58,921,-1,76,922,-1,63,923,-1,76,25,-1,58,924,925,-1,77,926,-1,60,927,-1,77,25,-1,58,928,929,930,-1,77,926,-1,60,931,-1,77,25,-1,58,932,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,937,938,939,940,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,943,944,-1,78,73,-1,61,945,-1,78,25,-1,58,946,947,948,949,950,-1,79,143,-1,80,287,-1,79,25,-1,58,951,952,953,954,955,-1,77,926,-1,60,956,957,-1,77,25,-1,58,958,959,-1,74,25,-1,0,960,961,-1,12,123,-1,13,962,963,-1,12,25,-1,0,964,965,-1,66,823,-1,50,966,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,0,1799,25,-1,69,850,-1,53,968,-1,69,25,-1,0,969,970,971,972,-1,67,838,-1,51,973,974,-1,67,25,-1,0,975,-1,69,850,-1,53,976,977,-1,69,25,-1,81,978,-1,62,979,980,-1,81,25,-1,0,981,982],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1800],"calls":[]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,737,-1,5,738,-1,0,739,-1,43,740,-1,0,741,742,743,-1,5,744,-1,43,745,-1,0,746,747,-1,43,748,-1,0,749,750,-1,40,751,-1,0,752,-1,56,753,-1,0,754,755,-1,57,756,-1,58,757,-1,59,758,759,-1,58,1047,761,-1,60,762,-1,58,763,-1,60,764,765,766,767,768,-1,58,1048,1049,1050,1051,-1,61,1052,-1,58,772,773,1053,1054,1055,1056,-1,60,1057,787,1058,1059,1060,1061,-1,58,780,781,-1,0,1062,1063,-1,50,1064,-1,53,785,-1,0,1065,1066,-1,51,1067,-1,0,791,-1,53,792,793,-1,62,1068,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,879,-1,4,73,-1,5,880,-1,4,25,-1,0,881,-1,15,129,-1,16,882,-1,15,25,-1,16,883,25,-1,0,884,885,886,-1,42,345,-1,43,887,-1,42,25,-1,0,888,889,890,891,-1,4,73,-1,5,892,-1,4,25,-1,42,345,-1,43,893,-1,42,25,-1,0,894,895,896,897,898,-1,42,345,-1,43,899,900,901,-1,42,25,-1,0,902,-1,41,312,-1,40,903,904,-1,41,25,-1,0,905,906,907,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,910,911,912,-1,72,25,-1,0,913,-1,73,914,-1,57,915,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,919,920,-1,75,25,-1,58,921,-1,76,922,-1,63,923,-1,76,25,-1,58,1069,925,-1,77,926,-1,60,927,-1,77,25,-1,58,928,929,930,-1,77,926,-1,60,931,-1,77,25,-1,58,932,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,937,938,939,940,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,1070,-1,79,143,-1,80,1071,25,-1,79,25,-1,58,1072,1073,1074,1075,1076,1077,1078,1079,1080,-1,78,73,-1,61,1081,1082,-1,78,25,-1,58,946,947,948,1083,-1,79,143,-1,80,287,-1,79,25,-1,58,1084,1085,1086,1087,1088,1089,1090,-1,77,926,-1,60,1091,1092,1093,1094,1095,1096,1097,1098,1099,1100,-1,77,25,-1,58,958,1101,-1,74,25,-1,0,1102,1103,-1,12,123,-1,13,1104,-1,12,25,-1,0,1105,1106,-1,66,823,-1,50,1107,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,0,1799,25,-1,69,850,-1,53,968,-1,69,25,-1,0,1108,1109,1110,1111,1112,-1,67,838,-1,51,1113,1114,1115,1116,1117,-1,67,25,-1,0,975,-1,69,850,-1,53,976,1118,-1,69,25,-1,81,978,-1,62,1119,1120,-1,81,25,-1,0,1121],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",58,"pointGlassTint",58,"pointShadow",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"modelShade",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",60,"areaShadow",60,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1801],"calls":[]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,1248,1249,-1,5,1250,-1,0,1251,1252,-1,43,1253,-1,0,1254,1255,1256,1257,-1,5,1258,-1,43,1259,-1,0,746,1260,-1,43,1261,1262,-1,0,749,750,-1,40,1263,-1,0,1264,-1,56,1265,-1,0,754,755,-1,57,1266,-1,58,757,-1,59,758,1267,-1,58,760,1268,-1,60,1269,-1,58,763,-1,60,1270,1271,1272,1273,1274,1275,-1,58,769,770,-1,61,1276,-1,58,772,773,1277,1278,1279,-1,60,1280,-1,58,780,781,-1,0,1281,1282,-1,50,1283,-1,53,785,-1,0,1284,1285,1286,-1,51,1287,-1,0,791,-1,53,792,793,-1,62,1288,1289,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,1290,-1,18,143,-1,17,1291,-1,18,25,-1,1,34,-1,36,1292,-1,1,25,-1,0,1293,1294,-1,4,73,-1,5,1295,-1,4,25,-1,0,1296,1297,-1,15,129,-1,16,1298,-1,15,25,-1,16,1299,-1,0,1300,1301,1302,-1,42,345,-1,43,1303,-1,42,25,-1,0,1304,1305,1306,1307,1308,-1,4,73,-1,5,1309,-1,4,25,-1,42,345,-1,43,1310,-1,42,25,-1,0,1311,1312,1313,-1,42,345,-1,43,1314,-1,42,25,-1,0,902,-1,41,312,-1,40,1315,1316,1317,-1,41,25,-1,0,1318,911,1319,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,1320,-1,72,25,-1,0,913,-1,73,914,-1,57,1321,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,1322,-1,75,25,-1,58,921,-1,76,922,-1,63,1323,1324,-1,76,25,-1,58,924,1325,1326,-1,77,926,-1,60,927,-1,77,25,-1,58,928,1327,1328,930,-1,77,926,-1,60,1329,1330,1331,1332,-1,77,25,-1,58,1333,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,1334,1335,1336,1337,1338,1339,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,943,944,-1,78,73,-1,61,1340,-1,78,25,-1,58,946,947,948,1341,-1,79,143,-1,80,287,-1,79,25,-1,58,951,1342,1343,1344,955,-1,77,926,-1,60,1345,1346,1347,1348,1349,1350,-1,77,25,-1,58,958,959,-1,74,25,-1,0,1351,-1,12,123,-1,13,1352,-1,12,25,-1,0,1353,1354,965,-1,66,823,-1,50,1355,1356,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,0,1799,25,-1,69,850,-1,53,968,-1,69,25,-1,0,1357,1358,1359,1360,-1,67,838,-1,51,1361,1362,1363,1364,-1,67,25,-1,0,975,-1,69,850,-1,53,976,1365,-1,69,25,-1,81,978,-1,62,1366,-1,81,25,-1,0,1367,1368],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1802],"calls":[]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,1248,1249,-1,5,1250,-1,0,1251,1252,-1,43,1253,-1,0,1254,1255,1256,1257,-1,5,1258,-1,43,1259,-1,0,746,1260,-1,43,1261,1262,-1,0,749,750,-1,40,1263,-1,0,1264,-1,56,1265,-1,0,754,755,-1,57,1266,-1,58,757,-1,59,758,1267,-1,58,1047,1268,-1,60,1269,-1,58,763,-1,60,1270,1271,1272,1273,1274,1275,-1,58,1048,1049,1374,1375,1376,770,-1,61,1377,-1,58,772,773,1378,1379,1380,-1,60,1381,1382,1383,1384,1385,-1,58,780,781,-1,0,1386,1387,-1,50,1388,-1,53,785,-1,0,1389,1390,-1,51,1391,1392,-1,0,791,-1,53,792,793,-1,62,1393,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,1290,-1,18,143,-1,17,1291,-1,18,25,-1,1,34,-1,36,1292,-1,1,25,-1,0,1293,1294,-1,4,73,-1,5,1295,-1,4,25,-1,0,1296,1297,-1,15,129,-1,16,1298,-1,15,25,-1,16,1299,-1,0,1300,1301,1302,-1,42,345,-1,43,1303,-1,42,25,-1,0,1304,1305,1306,1307,1308,-1,4,73,-1,5,1309,-1,4,25,-1,42,345,-1,43,1310,-1,42,25,-1,0,1311,1312,1313,-1,42,345,-1,43,1314,-1,42,25,-1,0,902,-1,41,312,-1,40,1315,1316,1317,-1,41,25,-1,0,1318,911,1319,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,1320,-1,72,25,-1,0,913,-1,73,914,-1,57,1321,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,1322,-1,75,25,-1,58,921,-1,76,922,-1,63,1323,1324,-1,76,25,-1,58,1069,1325,1326,-1,77,926,-1,60,927,-1,77,25,-1,58,928,1327,1328,930,-1,77,926,-1,60,1329,1330,1331,1332,-1,77,25,-1,58,1333,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,1334,1335,1336,1337,1338,1339,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,1394,-1,79,143,-1,80,1071,25,-1,79,25,-1,58,1072,1073,1074,1395,1396,1397,1398,1399,1400,-1,78,73,-1,61,1401,-1,78,25,-1,58,946,947,948,1402,1403,-1,79,143,-1,80,287,-1,79,25,-1,58,1404,1405,1406,1407,1090,-1,77,926,-1,60,1408,1092,1409,1410,1411,-1,77,25,-1,58,958,1101,-1,74,25,-1,0,1412,-1,12,123,-1,13,1413,-1,12,25,-1,0,1414,-1,66,823,-1,50,1415,1416,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,0,1799,25,-1,69,850,-1,53,968,-1,69,25,-1,0,1417,1418,1419,1420,-1,67,838,-1,51,1421,-1,67,25,-1,0,975,-1,69,850,-1,53,976,1422,-1,69,25,-1,81,978,-1,62,1423,-1,81,25,-1,0,1424,1425],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",58,"pointGlassTint",58,"pointShadow",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"modelShade",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",60,"areaShadow",60,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1803],"calls":[]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,737,-1,5,738,-1,0,1460,1461,1462,1463,-1,43,1464,-1,0,1465,1466,1467,-1,5,1259,-1,43,1468,-1,0,746,1469,1470,-1,43,1471,-1,0,1472,1473,1474,-1,40,1475,-1,0,1476,-1,56,1477,-1,0,754,755,-1,57,1478,-1,58,757,-1,59,758,1479,-1,58,760,1480,-1,60,1481,1482,-1,58,763,-1,60,1483,1484,1485,-1,58,769,770,-1,61,1486,-1,58,772,773,1487,1488,1489,-1,60,1490,1491,-1,58,780,781,-1,0,1492,1493,1494,-1,50,1495,1496,-1,53,785,-1,0,1497,1498,1499,-1,51,1500,1501,1502,-1,0,791,-1,53,792,793,-1,62,1503,1504,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,879,-1,4,73,-1,5,880,-1,4,25,-1,0,1505,1506,1507,-1,15,129,-1,16,1508,-1,15,25,-1,16,1509,-1,0,1510,1511,1512,1513,1514,-1,42,345,-1,43,1515,-1,42,25,-1,0,1516,1517,1518,-1,4,73,-1,5,1519,-1,4,25,-1,42,345,-1,43,1520,-1,42,25,-1,0,1521,1522,1523,1524,1525,-1,42,345,-1,43,1526,-1,42,25,-1,0,1527,-1,41,312,-1,40,1528,-1,41,25,-1,0,1529,1530,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,1531,1532,-1,72,25,-1,0,913,-1,73,914,-1,57,1533,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,1534,-1,75,25,-1,58,921,-1,76,922,-1,63,1535,-1,76,25,-1,58,924,1536,1537,1326,-1,77,926,-1,60,927,-1,77,25,-1,58,928,1538,930,-1,77,926,-1,60,1539,-1,77,25,-1,58,1540,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,1541,1542,1543,1544,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,943,944,-1,78,73,-1,61,1545,-1,78,25,-1,58,946,947,948,1546,1547,-1,79,143,-1,80,287,-1,79,25,-1,58,951,1548,1549,1550,1551,955,-1,77,926,-1,60,1552,1553,1554,1555,1556,-1,77,25,-1,58,958,959,-1,74,25,-1,0,1557,1558,-1,12,123,-1,13,1559,-1,12,25,-1,0,1560,965,-1,66,823,-1,50,1561,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,0,1799,25,-1,69,850,-1,53,968,-1,69,25,-1,0,1562,1563,1564,-1,67,838,-1,51,1565,1566,1567,-1,67,25,-1,0,975,-1,69,850,-1,53,976,1568,-1,69,25,-1,81,978,-1,62,1569,-1,81,25,-1,0,1570,1571],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1804],"calls":[]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,737,-1,5,738,-1,0,1460,1461,1462,1463,-1,43,1464,-1,0,1465,1466,1467,-1,5,1259,-1,43,1468,-1,0,746,1469,1470,-1,43,1471,-1,0,1472,1473,1474,-1,40,1475,-1,0,1476,-1,56,1477,-1,0,754,755,-1,57,1478,-1,58,757,-1,59,758,1479,-1,58,1047,1480,-1,60,1481,1482,-1,58,763,-1,60,1483,1484,1485,-1,58,1048,1049,1574,1575,-1,61,1576,-1,58,772,773,1577,1578,1579,1580,-1,60,1581,1582,1583,1584,1585,-1,58,780,781,-1,0,1586,-1,50,1587,-1,53,785,-1,0,1588,1589,1590,-1,51,1591,-1,0,791,-1,53,792,793,-1,62,1592,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,879,-1,4,73,-1,5,880,-1,4,25,-1,0,1505,1506,1507,-1,15,129,-1,16,1508,-1,15,25,-1,16,1509,-1,0,1510,1511,1512,1513,1514,-1,42,345,-1,43,1515,-1,42,25,-1,0,1516,1517,1518,-1,4,73,-1,5,1519,-1,4,25,-1,42,345,-1,43,1520,-1,42,25,-1,0,1521,1522,1523,1524,1525,-1,42,345,-1,43,1526,-1,42,25,-1,0,1527,-1,41,312,-1,40,1528,-1,41,25,-1,0,1529,1530,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,1531,1532,-1,72,25,-1,0,913,-1,73,914,-1,57,1533,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,1534,-1,75,25,-1,58,921,-1,76,922,-1,63,1535,-1,76,25,-1,58,1069,1536,1537,1326,-1,77,926,-1,60,927,-1,77,25,-1,58,928,1538,930,-1,77,926,-1,60,1539,-1,77,25,-1,58,1540,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,1541,1542,1543,1544,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,1593,1594,-1,79,143,-1,80,1071,25,-1,79,25,-1,58,1072,1073,1074,1595,1596,1597,1598,1599,-1,78,73,-1,61,1600,-1,78,25,-1,58,946,947,948,1601,-1,79,143,-1,80,287,-1,79,25,-1,58,1602,1603,1604,1605,1606,1607,1608,1609,1610,1090,-1,77,926,-1,60,1611,1612,1613,1614,1092,1615,1616,1617,1618,1619,1620,1621,1622,-1,77,25,-1,58,958,1101,-1,74,25,-1,0,1623,1624,-1,12,123,-1,13,1625,-1,12,25,-1,0,1626,-1,66,823,-1,50,1627,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,0,1799,25,-1,69,850,-1,53,968,-1,69,25,-1,0,1628,1629,1630,1631,-1,67,838,-1,51,1632,1633,1634,-1,67,25,-1,0,975,-1,69,850,-1,53,976,1635,-1,69,25,-1,81,978,-1,62,1636,-1,81,25,-1,0,1637],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",58,"pointGlassTint",58,"pointShadow",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"modelShade",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",60,"areaShadow",60,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1805],"calls":[]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,1248,1249,-1,5,1250,-1,0,1460,1640,1641,-1,43,1642,-1,0,1643,1644,1645,1646,-1,5,1647,-1,43,1648,-1,0,746,1649,-1,43,1650,-1,0,1651,1652,1653,-1,40,1654,-1,0,1655,-1,56,1656,1657,-1,0,754,755,-1,57,1658,-1,58,757,-1,59,758,1659,-1,58,760,1660,1661,-1,60,1662,-1,58,763,-1,60,1663,1664,1665,-1,58,769,770,-1,61,1666,-1,58,772,773,1667,1668,1669,-1,60,1670,-1,58,780,781,-1,0,1671,1672,-1,50,1673,-1,53,785,-1,0,1674,1675,1676,-1,51,1677,1678,1679,-1,0,791,-1,53,792,793,-1,62,1680,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,1290,-1,18,143,-1,17,1291,-1,18,25,-1,1,34,-1,36,1292,-1,1,25,-1,0,1293,1294,-1,4,73,-1,5,1295,-1,4,25,-1,0,1681,1682,-1,15,129,-1,16,1683,-1,15,25,-1,16,1684,-1,0,1685,1686,1687,-1,42,345,-1,43,1688,-1,42,25,-1,0,1689,1690,1691,1692,1693,-1,4,73,-1,5,1694,-1,4,25,-1,42,345,-1,43,1695,-1,42,25,-1,0,1696,1697,1698,1699,1700,1701,-1,42,345,-1,43,1702,-1,42,25,-1,0,1703,1704,1705,1706,-1,41,312,-1,40,1707,1708,-1,41,25,-1,0,1709,1710,1711,1712,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,1713,-1,72,25,-1,0,913,-1,73,914,-1,57,1714,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,1715,-1,75,25,-1,58,921,-1,76,922,-1,63,1716,-1,76,25,-1,58,924,1717,1718,-1,77,926,-1,60,927,-1,77,25,-1,58,928,1719,930,-1,77,926,-1,60,1720,-1,77,25,-1,58,1721,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,1722,1723,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,943,944,-1,78,73,-1,61,1724,-1,78,25,-1,58,946,947,948,1725,1726,-1,79,143,-1,80,287,-1,79,25,-1,58,951,1727,1728,1729,955,-1,77,926,-1,60,1730,1731,1732,1733,-1,77,25,-1,58,958,959,-1,74,25,-1,0,1734,-1,12,123,-1,13,1735,-1,12,25,-1,0,1736,965,-1,66,823,-1,50,1737,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,0,1799,25,-1,69,850,-1,53,968,-1,69,25,-1,0,1738,1739,1740,1741,1742,1743,-1,67,838,-1,51,1744,1745,-1,67,25,-1,0,975,-1,69,850,-1,53,976,1746,-1,69,25,-1,81,978,-1,62,1747,1748,-1,81,25,-1,0,1749],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1806],"calls":[]},{"name":"main_1","body":[-1,0,698,-1,48,699,-1,0,700,-1,5,701,-1,16,702,-1,49,703,-1,50,704,-1,0,705,-1,49,706,707,-1,16,708,-1,0,709,710,-1,5,711,-1,0,712,713,-1,51,714,-1,0,715,716,-1,5,717,-1,50,718,-1,52,719,-1,0,720,-1,53,721,722,723,724,725,-1,0,726,-1,50,727,-1,54,728,729,-1,0,730,-1,10,731,732,-1,0,733,-1,55,734,-1,43,735,-1,0,736,1248,1249,-1,5,1250,-1,0,1460,1640,1641,-1,43,1642,-1,0,1643,1644,1645,1646,-1,5,1647,-1,43,1648,-1,0,746,1649,-1,43,1650,-1,0,1651,1652,1653,-1,40,1654,-1,0,1655,-1,56,1656,1657,-1,0,754,755,-1,57,1658,-1,58,757,-1,59,758,1659,-1,58,1047,1660,1661,-1,60,1662,-1,58,763,-1,60,1663,1664,1665,-1,58,1048,1049,1752,1753,-1,61,1754,-1,58,772,773,1755,1756,1757,1758,-1,60,1759,1760,-1,58,780,781,-1,0,1761,-1,50,1762,-1,53,785,-1,0,1763,-1,51,1764,-1,0,791,-1,53,792,793,-1,62,1765,-1,0,795,311,-1,49,796,-1,0,797,-1,53,798,-1,0,799,-1,63,800,-1,58,801,-1,51,802,-1,0,803,804,805,-1,64,806,-1,49,807,-1,64,25,-1,0,808,-1,65,809,-1,48,810,-1,65,25,-1,0,811,-1,4,73,-1,5,812,-1,4,25,-1,0,813,-1,15,129,-1,16,814,-1,15,25,-1,16,815,-1,0,816,-1,15,129,-1,16,817,-1,15,25,-1,16,818,819,-1,64,806,-1,49,820,-1,64,821,-1,49,822,-1,64,25,-1,66,823,-1,50,824,-1,66,25,-1,0,825,-1,64,806,-1,49,826,827,-1,64,25,-1,0,828,-1,15,129,-1,16,829,-1,15,25,-1,16,830,-1,0,831,832,-1,4,73,-1,5,833,-1,4,25,-1,0,834,-1,42,345,-1,43,835,-1,42,25,-1,0,836,837,-1,67,838,-1,51,839,-1,67,25,-1,0,840,-1,4,73,-1,5,841,-1,4,25,-1,66,823,-1,50,842,843,-1,66,25,-1,0,844,-1,68,845,-1,52,846,-1,68,25,-1,52,847,848,-1,0,849,-1,69,850,-1,53,851,-1,69,25,-1,0,852,-1,69,850,-1,53,853,854,855,-1,69,856,-1,53,857,858,859,860,861,862,-1,69,25,-1,0,863,864,-1,66,823,-1,50,865,866,867,-1,66,25,-1,0,868,-1,70,869,-1,54,870,-1,70,25,-1,54,871,-1,0,872,-1,11,120,-1,10,873,874,-1,11,25,-1,0,875,-1,71,876,-1,55,877,-1,71,25,-1,42,345,-1,43,878,-1,42,25,-1,0,1290,-1,18,143,-1,17,1291,-1,18,25,-1,1,34,-1,36,1292,-1,1,25,-1,0,1293,1294,-1,4,73,-1,5,1295,-1,4,25,-1,0,1681,1682,-1,15,129,-1,16,1683,-1,15,25,-1,16,1684,-1,0,1685,1686,1687,-1,42,345,-1,43,1688,-1,42,25,-1,0,1689,1690,1691,1692,1693,-1,4,73,-1,5,1694,-1,4,25,-1,42,345,-1,43,1695,-1,42,25,-1,0,1696,1697,1698,1699,1700,1701,-1,42,345,-1,43,1702,-1,42,25,-1,0,1703,1704,1705,1706,-1,41,312,-1,40,1707,1708,-1,41,25,-1,0,1709,1710,1711,1712,-1,41,312,-1,40,908,-1,41,25,-1,0,25,-1,72,909,-1,56,1713,-1,72,25,-1,0,913,-1,73,914,-1,57,1714,-1,73,25,-1,74,916,-1,58,917,-1,75,918,-1,59,1715,-1,75,25,-1,58,921,-1,76,922,-1,63,1716,-1,76,25,-1,58,1069,1717,1718,-1,77,926,-1,60,927,-1,77,25,-1,58,928,1719,930,-1,77,926,-1,60,1720,-1,77,25,-1,58,1721,933,934,930,-1,77,926,-1,60,935,-1,77,25,-1,58,936,-1,77,926,-1,60,1722,1723,-1,77,25,-1,58,941,-1,77,926,-1,60,942,-1,77,25,-1,58,1766,-1,79,143,-1,80,1071,25,-1,79,25,-1,58,1072,1073,1074,1767,1768,1769,1770,-1,78,73,-1,61,1771,-1,78,25,-1,58,946,947,948,1772,1773,-1,79,143,-1,80,287,-1,79,25,-1,58,1774,1775,1776,1777,1778,1779,1090,-1,77,926,-1,60,1780,1095,1781,1092,1782,-1,77,25,-1,58,958,1101,-1,74,25,-1,0,1783,1784,-1,12,123,-1,13,1785,-1,12,25,-1,0,1786,-1,66,823,-1,50,1787,1788,-1,66,25,-1,11,120,-1,10,967,-1,11,25,-1,0,1799,25,-1,69,850,-1,53,968,-1,69,25,-1,0,1789,1790,1791,-1,67,838,-1,51,1792,1793,1794,-1,67,25,-1,0,975,-1,69,850,-1,53,976,1795,-1,69,25,-1,81,978,-1,62,1796,-1,81,25,-1,0,1797],"calls":[0,"projectSurface",0,"fxClear",48,"fxLoad",48,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",49,"ditherKeeps",49,"ditherThreshold",50,"overlayCuts",0,"albedoTexel",49,"cutoutAlpha",49,"cutoutShare",49,"cutoutKeeps",49,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",43,"weatherBegin",0,"fxWeather",0,"fxWindows",0,"seenSide",0,"normalMapped",5,"reliefNormal",50,"overlayWrinkle",52,"detailed",52,"surfaceDetail",53,"grain_2",53,"surfaceHeight",0,"leantUp",50,"overlayRimBase",54,"iridescent",54,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",55,"baseDecals",43,"weatherLay",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",43,"weatherGlint",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"lobeShare",0,"grain_2",5,"reliefPolish",43,"weatherPolish",0,"mirrored_3",0,"reliefWaters",0,"weatherWaters",0,"modelReflects",0,"modelReflectNormal",43,"weatherSky",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",56,"reflectionAir",56,"reflectionSurfaceOut",57,"driftLightShare",59,"clusterTexel",58,"clusterTexel",60,"clusterTexel",60,"areaBarnDoors",60,"areaSignedForm",60,"areaLightAdd",58,"pointGlassTint",58,"pointShadow",61,"reliefLampShade",58,"modelLight",80,"hairUnder",58,"modelShade",58,"highlightTint",58,"physicalSpecular",58,"physicalLobe",58,"sphereLobe",58,"lobeShare",60,"areaShadow",60,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",50,"overlayGlow",0,"waterTint",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"upTo",0,"mediumColorAt",0,"applyOutputTransform",51,"normalMapped",51,"heldLight",51,"applyOutputTransform",62,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1807],"calls":[]},{"name":"","body":[-1,0,1808],"calls":[]},{"name":"","body":[-1,0,1809],"calls":[]},{"name":"","body":[-1,0,1810],"calls":[]},{"name":"","body":[-1,0,1811],"calls":[]},{"name":"channelBend","body":[-1,0,1812],"calls":[]},{"name":"main_1","body":[-1,0,1813,1814,1815,1816,1817,1818,1819,1820],"calls":[0,"channelBend"]},{"name":"main","body":[-1,0,1821],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,1822],"calls":[]},{"name":"","body":[-1,0,1823],"calls":[]},{"name":"clothTexel","body":[-1,0,1824],"calls":[]},{"name":"clothParticle","body":[-1,0,1825],"calls":[0,"clothTexel"]},{"name":"clothLean","body":[-1,0,1826,1827,1828],"calls":[0,"clothTexel",0,"clothParticle"]},{"name":"clothSqueezed","body":[-1,0,1829],"calls":[0,"clothTexel"]},{"name":"clothPlace","body":[-1,0,1830,1831,1832,1833,1834,1835,1836,1837,1838,1839,1840],"calls":[0,"clothTexel",0,"clothParticle",0,"clothSqueezed",0,"clothLean"]},{"name":"jointMatrix","body":[-1,0,1841],"calls":[]},{"name":"quatMul","body":[-1,0,1842,1843],"calls":[]},{"name":"jointRotation","body":[-1,0,1844,1845,1846],"calls":[]},{"name":"blendDual","body":[-1,0,1847,1848,1849,1850],"calls":[0,"jointMatrix",0,"jointRotation",0,"quatMul"]},{"name":"skinDualMatrix","body":[-1,0,1851,1852,-1,87,1853,1854,-1,0,1855,1856,1857,1858,1859,-1,88,1860,-1,87,1861,1862,1863,-1,88,25,-1,0,1864,1865],"calls":[0,"jointMatrix",0,"jointRotation",0,"blendDual",87,"blendDual",0,"quatMul"]},{"name":"skinDual","body":[-1,0,1866],"calls":[]},{"name":"skinMatrix","body":[-1,0,1867,-1,87,1868,-1,0,1869,1870,1871,-1,88,1860,-1,87,1872,1873,-1,88,25,-1,0,1874],"calls":[0,"skinDual",0,"skinDualMatrix",0,"jointMatrix",87,"jointMatrix"]},{"name":"main_1","body":[-1,0,1813,1814,1875,1816,1876,-1,89,1877,1878,-1,0,1879,1880,1881,1882,-1,90,1883,-1,89,1884,1885,-1,90,25,-1,0,1886,1887,1888,1820],"calls":[0,"skinMatrix",0,"channelBend",89,"clothPlace"]},{"name":"main","body":[-1,0,1889,1890],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,1891],"calls":[]},{"name":"","body":[-1,0,1892],"calls":[]},{"name":"morphTurn","body":[-1,0,1893],"calls":[]},{"name":"morphOffset","body":[-1,0,1894,1895,1855,1896,1897,1898,1899,1900,1901],"calls":[0,"morphTurn"]},{"name":"main_1","body":[-1,0,1813,1814,1902,1816,1903,1904,1905,1906,1907,1888,1820],"calls":[0,"morphOffset",0,"channelBend"]},{"name":"main","body":[-1,0,1908],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,1909],"calls":[]},{"name":"main_1","body":[-1,0,1813,1814,1910,1816,1903,1911,-1,89,1877,1912,-1,0,1913,-1,90,1883,-1,89,1914,-1,90,25,-1,0,1915,1916,1820],"calls":[0,"morphOffset",0,"skinMatrix",0,"channelBend",89,"clothPlace"]},{"name":"","body":[-1,0,1917],"calls":[]},{"name":"","body":[-1,0,1918],"calls":[]},{"name":"","body":[-1,0,1919],"calls":[]},{"name":"","body":[-1,0,1920],"calls":[]},{"name":"main_1","body":[-1,0,1813,1814,1815,1816,1921,-1,91,1922,-1,0,1923,1924,-1,92,1925,-1,91,1926,-1,92,25,-1,0,1927,1928,1929,1930,-1,92,1925,-1,91,1931,1932,1933,-1,92,25,-1,0,1934,1820],"calls":[]},{"name":"main","body":[-1,0,1935],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,1936],"calls":[]},{"name":"","body":[-1,0,1937],"calls":[]},{"name":"boneTurn","body":[-1,0,1938],"calls":[]},{"name":"boneAnimate","body":[-1,0,1939,1940,1941,1942],"calls":[0,"boneTurn"]},{"name":"main_1","body":[-1,0,1813,1814,1815,1943,1921,-1,91,1922,-1,0,1923,1944,-1,92,1925,-1,91,1926,-1,92,25,-1,0,1945,1946,1930,-1,92,1925,-1,91,1931,1932,1947,-1,92,25,-1,0,1934,1820],"calls":[0,"boneAnimate"]},{"name":"main","body":[-1,0,1948],"calls":[0,"main",0,"main_1"]}]};

/** One entry per permutation, keyed by the flags that are on. See `variantKey`. */
export const FLAT_FRAG: ReturnType<typeof storedShader> = storedShader(STORE, {
  "none": [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,227,228],
  "pointShadows": [0,229,2,230,231,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,232,233,234,235,236,237,238,239,240,241,242,63,64,65,66,67,243,244,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,245,228],
  "directionalShadows": [0,246,2,247,248,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,249,250,232,251,252,253,254,255,256,257,258,259,237,260,261,262,263,264,265,266,136,267,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,268,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,269,270],
  "directionalShadows+pointShadows": [0,271,2,272,273,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,232,233,234,235,236,237,238,239,240,241,242,63,64,65,66,67,243,244,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,249,250,251,252,253,254,255,256,257,258,259,260,261,262,263,264,265,266,136,267,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,268,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,274,270],
  "environmentProbe": [0,275,2,3,276,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,233,277,278,279,280,281,282,283,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,284,285,286,287,288,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,289,228],
  "environmentProbe+pointShadows": [0,290,2,230,291,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,232,233,234,235,236,237,238,239,240,241,242,63,64,65,66,67,243,244,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,277,278,279,280,281,282,283,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,284,285,286,287,288,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,292,228],
  "directionalShadows+environmentProbe": [0,293,2,247,294,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,233,277,278,279,280,281,282,283,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,284,285,286,287,288,135,249,250,232,251,252,253,254,255,256,257,258,259,237,260,261,262,263,264,265,266,136,267,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,268,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,295,270],
  "directionalShadows+environmentProbe+pointShadows": [0,296,2,272,297,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,232,233,234,235,236,237,238,239,240,241,242,63,64,65,66,67,243,244,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,277,278,279,280,281,282,283,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,284,285,286,287,288,135,249,250,251,252,253,254,255,256,257,258,259,260,261,262,263,264,265,266,136,267,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,268,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,298,270],
  "nightEmissive": [0,299,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,300,228],
  "nightEmissive+pointShadows": [0,301,2,230,231,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,232,233,234,235,236,237,238,239,240,241,242,63,64,65,66,67,243,244,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,302,228],
  "directionalShadows+nightEmissive": [0,303,2,247,248,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,249,250,232,251,252,253,254,255,256,257,258,259,237,260,261,262,263,264,265,266,136,267,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,268,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,304,270],
  "directionalShadows+nightEmissive+pointShadows": [0,305,2,272,273,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,232,233,234,235,236,237,238,239,240,241,242,63,64,65,66,67,243,244,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,249,250,251,252,253,254,255,256,257,258,259,260,261,262,263,264,265,266,136,267,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,268,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,306,270],
  "environmentProbe+nightEmissive": [0,307,2,3,276,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,233,277,278,279,280,281,282,283,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,284,285,286,287,288,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,308,228],
  "environmentProbe+nightEmissive+pointShadows": [0,309,2,230,291,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,232,233,234,235,236,237,238,239,240,241,242,63,64,65,66,67,243,244,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,277,278,279,280,281,282,283,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,284,285,286,287,288,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,310,228],
  "directionalShadows+environmentProbe+nightEmissive": [0,311,2,247,294,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,233,277,278,279,280,281,282,283,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,284,285,286,287,288,135,249,250,232,251,252,253,254,255,256,257,258,259,237,260,261,262,263,264,265,266,136,267,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,268,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,312,270],
  "directionalShadows+environmentProbe+nightEmissive+pointShadows": [0,313,2,272,297,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,232,233,234,235,236,237,238,239,240,241,242,63,64,65,66,67,243,244,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,277,278,279,280,281,282,283,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,284,285,286,287,288,135,249,250,251,252,253,254,255,256,257,258,259,260,261,262,263,264,265,266,136,267,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,268,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,314,270],
});
/** Each permutation whole, with every switch's code in it. */
export const FLAT_FRAG_WGSL: Readonly<Record<string, string>> = FLAT_FRAG.whole;

/** One entry per permutation, keyed by the flags that are on. See `variantKey`. */
export const FLAT_VERT: ReturnType<typeof storedShader> = storedShader(STORE, {
  "none": [315,316,317,318,319,320,321,322],
  "skinned": [315,316,317,318,323,324,325,326,327,328,329,320,330,331,332,333,334,335,336,337,338],
  "morphed": [315,339,317,318,340,320,341,342,343,344],
  "morphed+skinned": [315,339,317,318,323,345,325,326,327,328,329,320,330,331,332,333,334,335,336,341,342,346,338],
  "instanced": [347,348,317,318,349,350,351,352],
  "animated+instanced": [347,353,317,318,349,354,355,356,357,358],
});
/** Each permutation whole, with every switch's code in it. */
export const FLAT_VERT_WGSL: Readonly<Record<string, string>> = FLAT_VERT.whole;

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const FLAT_BINDINGS = {
  "flatFrag": {
    "none": {
      "uniforms": 1,
      "uniformSize": 3552,
      "fields": {
        "uShadowFilterTaps": {
          "offset": 0,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 16,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 96,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 128,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 224,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMin": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 288,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 304,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 368,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 384,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 388,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 392,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 400,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 656,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 912,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1168,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1424,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1680,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 1936,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2192,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2448,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2704,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 2960,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 2972,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 2976,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3040,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3104,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3168,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3232,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3296,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3360,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3424,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3440,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3456,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 3472,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uClusterTable": {
          "texture": 44,
          "sampler": 45,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 46,
          "sampler": 47,
          "type": "sampler2D"
        },
        "uDriftLightIndex": {
          "texture": 48,
          "sampler": 45,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 49,
          "sampler": 50,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 51,
          "sampler": 52,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "pointShadows": {
      "uniforms": 1,
      "uniformSize": 6624,
      "fields": {
        "uShadowFilterTaps": {
          "offset": 0,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 16,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 96,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 128,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 224,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMin": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 288,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 304,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 368,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 384,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 388,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 392,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 400,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 656,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 912,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1168,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1424,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1680,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 1936,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2192,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2448,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2704,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 2960,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 2972,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 2976,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3040,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3104,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3168,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3232,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3296,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3360,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3616,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3872,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4128,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4384,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4640,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 4896,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5152,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5408,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5664,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 5920,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 5984,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6048,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6112,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6176,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6240,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6304,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6368,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6432,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6496,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6512,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6528,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 6544,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uClusterTable": {
          "texture": 44,
          "sampler": 45,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 46,
          "sampler": 47,
          "type": "sampler2D"
        },
        "uPointShadows": {
          "texture": 48,
          "sampler": 45,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uPointGlassTints": {
          "texture": 49,
          "sampler": 50,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uDriftLightIndex": {
          "texture": 51,
          "sampler": 45,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 52,
          "sampler": 53,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 54,
          "sampler": 55,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "directionalShadows": {
      "uniforms": 1,
      "uniformSize": 3568,
      "fields": {
        "uShadowStrength": {
          "offset": 0,
          "size": 4,
          "type": "float"
        },
        "uShadowMapSize": {
          "offset": 4,
          "size": 4,
          "type": "float"
        },
        "uShadowDepthSpan": {
          "offset": 8,
          "size": 4,
          "type": "float"
        },
        "uShadowLimits": {
          "offset": 16,
          "size": 8,
          "type": "vec2"
        },
        "uSunLayers": {
          "offset": 24,
          "size": 4,
          "type": "int"
        },
        "uShadowFilterTaps": {
          "offset": 28,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 96,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 128,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 144,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 240,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMin": {
          "offset": 288,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 304,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 320,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 384,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 400,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 404,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 408,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 416,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 672,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 928,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1184,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1440,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1696,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 1952,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2208,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2464,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2720,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 2976,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 2988,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 2992,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3056,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3120,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3184,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3248,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3312,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3376,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3440,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3456,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3472,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 3488,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uSunShadows": {
          "texture": 44,
          "sampler": 45,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uSunGlassTints": {
          "texture": 46,
          "sampler": 47,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uClusterTable": {
          "texture": 48,
          "sampler": 45,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 49,
          "sampler": 50,
          "type": "sampler2D"
        },
        "uDriftLightIndex": {
          "texture": 51,
          "sampler": 45,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 52,
          "sampler": 53,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 54,
          "sampler": 55,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "directionalShadows+pointShadows": {
      "uniforms": 1,
      "uniformSize": 6640,
      "fields": {
        "uShadowStrength": {
          "offset": 0,
          "size": 4,
          "type": "float"
        },
        "uShadowMapSize": {
          "offset": 4,
          "size": 4,
          "type": "float"
        },
        "uShadowDepthSpan": {
          "offset": 8,
          "size": 4,
          "type": "float"
        },
        "uShadowLimits": {
          "offset": 16,
          "size": 8,
          "type": "vec2"
        },
        "uSunLayers": {
          "offset": 24,
          "size": 4,
          "type": "int"
        },
        "uShadowFilterTaps": {
          "offset": 28,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 96,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 128,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 144,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 240,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMin": {
          "offset": 288,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 304,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 320,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 384,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 400,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 404,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 408,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 416,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 672,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 928,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1184,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1440,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1696,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 1952,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2208,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2464,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2720,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 2976,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 2988,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 2992,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3056,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3120,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3184,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3248,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3312,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3376,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3632,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3888,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4144,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4400,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4656,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 4912,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5168,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5424,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5680,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 5936,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 6000,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6064,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6128,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6192,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6256,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6320,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6384,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6448,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6512,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6528,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6544,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 6560,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uSunShadows": {
          "texture": 44,
          "sampler": 45,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uSunGlassTints": {
          "texture": 46,
          "sampler": 47,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uClusterTable": {
          "texture": 48,
          "sampler": 45,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 49,
          "sampler": 50,
          "type": "sampler2D"
        },
        "uPointShadows": {
          "texture": 51,
          "sampler": 45,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uPointGlassTints": {
          "texture": 52,
          "sampler": 47,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uDriftLightIndex": {
          "texture": 53,
          "sampler": 45,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 54,
          "sampler": 55,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 56,
          "sampler": 57,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "environmentProbe": {
      "uniforms": 1,
      "uniformSize": 3648,
      "fields": {
        "uShadowFilterTaps": {
          "offset": 0,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 16,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 96,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 128,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 224,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentEnabled": {
          "offset": 272,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 276,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 280,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 288,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 304,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 336,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 348,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 352,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 368,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 384,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 400,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 464,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 480,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 484,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 488,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 496,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 752,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 1008,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1264,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1520,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1776,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2032,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2288,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2544,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2800,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3056,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3068,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3072,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3136,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3200,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3264,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3328,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3392,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3456,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3520,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3536,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3552,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 3568,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uEnvironment": {
          "texture": 44,
          "sampler": 45,
          "type": "sampler2DArray"
        },
        "uClusterTable": {
          "texture": 46,
          "sampler": 47,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 48,
          "sampler": 49,
          "type": "sampler2D"
        },
        "uDriftLightIndex": {
          "texture": 50,
          "sampler": 47,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 51,
          "sampler": 52,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 53,
          "sampler": 54,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "environmentProbe+pointShadows": {
      "uniforms": 1,
      "uniformSize": 6720,
      "fields": {
        "uShadowFilterTaps": {
          "offset": 0,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 16,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 96,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 128,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 224,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentEnabled": {
          "offset": 272,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 276,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 280,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 288,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 304,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 336,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 348,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 352,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 368,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 384,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 400,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 464,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 480,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 484,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 488,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 496,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 752,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 1008,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1264,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1520,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1776,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2032,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2288,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2544,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2800,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3056,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3068,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3072,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3136,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3200,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3264,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3328,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3392,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3456,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3712,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3968,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4224,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4480,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4736,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 4992,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5248,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5504,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5760,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 6016,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 6080,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6144,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6208,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6272,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6336,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6400,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6464,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6528,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6592,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6608,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6624,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 6640,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uEnvironment": {
          "texture": 44,
          "sampler": 45,
          "type": "sampler2DArray"
        },
        "uClusterTable": {
          "texture": 46,
          "sampler": 47,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 48,
          "sampler": 49,
          "type": "sampler2D"
        },
        "uPointShadows": {
          "texture": 50,
          "sampler": 47,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uPointGlassTints": {
          "texture": 51,
          "sampler": 52,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uDriftLightIndex": {
          "texture": 53,
          "sampler": 47,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 54,
          "sampler": 55,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 56,
          "sampler": 57,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "directionalShadows+environmentProbe": {
      "uniforms": 1,
      "uniformSize": 3664,
      "fields": {
        "uShadowStrength": {
          "offset": 0,
          "size": 4,
          "type": "float"
        },
        "uShadowMapSize": {
          "offset": 4,
          "size": 4,
          "type": "float"
        },
        "uShadowDepthSpan": {
          "offset": 8,
          "size": 4,
          "type": "float"
        },
        "uShadowLimits": {
          "offset": 16,
          "size": 8,
          "type": "vec2"
        },
        "uSunLayers": {
          "offset": 24,
          "size": 4,
          "type": "int"
        },
        "uShadowFilterTaps": {
          "offset": 28,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 96,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 128,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 144,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 240,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentEnabled": {
          "offset": 288,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 292,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 296,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 300,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 304,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 336,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 352,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 364,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 368,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 384,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 400,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 416,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 480,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 496,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 500,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 504,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 512,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 768,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 1024,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1280,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1536,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1792,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2048,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2304,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2560,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2816,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3072,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3084,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3088,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3152,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3216,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3280,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3344,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3408,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3472,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3536,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3552,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3568,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 3584,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uSunShadows": {
          "texture": 44,
          "sampler": 45,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uSunGlassTints": {
          "texture": 46,
          "sampler": 47,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uEnvironment": {
          "texture": 48,
          "sampler": 49,
          "type": "sampler2DArray"
        },
        "uClusterTable": {
          "texture": 50,
          "sampler": 45,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 51,
          "sampler": 52,
          "type": "sampler2D"
        },
        "uDriftLightIndex": {
          "texture": 53,
          "sampler": 45,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 54,
          "sampler": 55,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 56,
          "sampler": 57,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "directionalShadows+environmentProbe+pointShadows": {
      "uniforms": 1,
      "uniformSize": 6736,
      "fields": {
        "uShadowStrength": {
          "offset": 0,
          "size": 4,
          "type": "float"
        },
        "uShadowMapSize": {
          "offset": 4,
          "size": 4,
          "type": "float"
        },
        "uShadowDepthSpan": {
          "offset": 8,
          "size": 4,
          "type": "float"
        },
        "uShadowLimits": {
          "offset": 16,
          "size": 8,
          "type": "vec2"
        },
        "uSunLayers": {
          "offset": 24,
          "size": 4,
          "type": "int"
        },
        "uShadowFilterTaps": {
          "offset": 28,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 96,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 128,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 144,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 240,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentEnabled": {
          "offset": 288,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 292,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 296,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 300,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 304,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 336,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 352,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 364,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 368,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 384,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 400,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 416,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 480,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 496,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 500,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 504,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 512,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 768,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 1024,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1280,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1536,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1792,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2048,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2304,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2560,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2816,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3072,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3084,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3088,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3152,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3216,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3280,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3344,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3408,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3472,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3728,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3984,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4240,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4496,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4752,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 5008,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5264,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5520,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5776,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 6032,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 6096,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6160,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6224,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6288,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6352,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6416,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6480,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6544,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6608,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6624,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6640,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 6656,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uSunShadows": {
          "texture": 44,
          "sampler": 45,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uSunGlassTints": {
          "texture": 46,
          "sampler": 47,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uEnvironment": {
          "texture": 48,
          "sampler": 49,
          "type": "sampler2DArray"
        },
        "uClusterTable": {
          "texture": 50,
          "sampler": 45,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 51,
          "sampler": 52,
          "type": "sampler2D"
        },
        "uPointShadows": {
          "texture": 53,
          "sampler": 45,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uPointGlassTints": {
          "texture": 54,
          "sampler": 47,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uDriftLightIndex": {
          "texture": 55,
          "sampler": 45,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 56,
          "sampler": 57,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 58,
          "sampler": 59,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "nightEmissive": {
      "uniforms": 1,
      "uniformSize": 3568,
      "fields": {
        "uShadowFilterTaps": {
          "offset": 0,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 16,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 96,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 128,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 224,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 272,
          "size": 4,
          "type": "float"
        },
        "uHighlightMin": {
          "offset": 288,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 304,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 320,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 384,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 400,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 404,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 408,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 416,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 672,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 928,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1184,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1440,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1696,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 1952,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2208,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2464,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2720,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 2976,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 2988,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 2992,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3056,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3120,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3184,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3248,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3312,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3376,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3440,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3456,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3472,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 3488,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uClusterTable": {
          "texture": 44,
          "sampler": 45,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 46,
          "sampler": 47,
          "type": "sampler2D"
        },
        "uDriftLightIndex": {
          "texture": 48,
          "sampler": 45,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 49,
          "sampler": 50,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 51,
          "sampler": 52,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "nightEmissive+pointShadows": {
      "uniforms": 1,
      "uniformSize": 6640,
      "fields": {
        "uShadowFilterTaps": {
          "offset": 0,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 16,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 96,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 128,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 224,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 272,
          "size": 4,
          "type": "float"
        },
        "uHighlightMin": {
          "offset": 288,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 304,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 320,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 384,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 400,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 404,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 408,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 416,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 672,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 928,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1184,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1440,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1696,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 1952,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2208,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2464,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2720,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 2976,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 2988,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 2992,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3056,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3120,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3184,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3248,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3312,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3376,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3632,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3888,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4144,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4400,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4656,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 4912,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5168,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5424,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5680,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 5936,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 6000,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6064,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6128,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6192,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6256,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6320,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6384,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6448,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6512,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6528,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6544,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 6560,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uClusterTable": {
          "texture": 44,
          "sampler": 45,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 46,
          "sampler": 47,
          "type": "sampler2D"
        },
        "uPointShadows": {
          "texture": 48,
          "sampler": 45,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uPointGlassTints": {
          "texture": 49,
          "sampler": 50,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uDriftLightIndex": {
          "texture": 51,
          "sampler": 45,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 52,
          "sampler": 53,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 54,
          "sampler": 55,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "directionalShadows+nightEmissive": {
      "uniforms": 1,
      "uniformSize": 3584,
      "fields": {
        "uShadowStrength": {
          "offset": 0,
          "size": 4,
          "type": "float"
        },
        "uShadowMapSize": {
          "offset": 4,
          "size": 4,
          "type": "float"
        },
        "uShadowDepthSpan": {
          "offset": 8,
          "size": 4,
          "type": "float"
        },
        "uShadowLimits": {
          "offset": 16,
          "size": 8,
          "type": "vec2"
        },
        "uSunLayers": {
          "offset": 24,
          "size": 4,
          "type": "int"
        },
        "uShadowFilterTaps": {
          "offset": 28,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 96,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 128,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 144,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 240,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 288,
          "size": 4,
          "type": "float"
        },
        "uHighlightMin": {
          "offset": 304,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 320,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 336,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 400,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 416,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 420,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 424,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 432,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 688,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 944,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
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
        "uLightDir": {
          "offset": 1712,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 1968,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2224,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2480,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2736,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 2992,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3004,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3008,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3072,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3136,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3200,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3264,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3328,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3392,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3456,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3472,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3488,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 3504,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uSunShadows": {
          "texture": 44,
          "sampler": 45,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uSunGlassTints": {
          "texture": 46,
          "sampler": 47,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uClusterTable": {
          "texture": 48,
          "sampler": 45,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 49,
          "sampler": 50,
          "type": "sampler2D"
        },
        "uDriftLightIndex": {
          "texture": 51,
          "sampler": 45,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 52,
          "sampler": 53,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 54,
          "sampler": 55,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "directionalShadows+nightEmissive+pointShadows": {
      "uniforms": 1,
      "uniformSize": 6656,
      "fields": {
        "uShadowStrength": {
          "offset": 0,
          "size": 4,
          "type": "float"
        },
        "uShadowMapSize": {
          "offset": 4,
          "size": 4,
          "type": "float"
        },
        "uShadowDepthSpan": {
          "offset": 8,
          "size": 4,
          "type": "float"
        },
        "uShadowLimits": {
          "offset": 16,
          "size": 8,
          "type": "vec2"
        },
        "uSunLayers": {
          "offset": 24,
          "size": 4,
          "type": "int"
        },
        "uShadowFilterTaps": {
          "offset": 28,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 96,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 128,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 144,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 240,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 288,
          "size": 4,
          "type": "float"
        },
        "uHighlightMin": {
          "offset": 304,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 320,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 336,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 400,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 416,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 420,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 424,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 432,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 688,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 944,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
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
        "uLightDir": {
          "offset": 1712,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 1968,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2224,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2480,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2736,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 2992,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3004,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3008,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3072,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3136,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3200,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3264,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3328,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3392,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3648,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3904,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4160,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4416,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4672,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 4928,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5184,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5440,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5696,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 5952,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 6016,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6080,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6144,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6208,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6272,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6336,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6400,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6464,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6528,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6544,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6560,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 6576,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uSunShadows": {
          "texture": 44,
          "sampler": 45,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uSunGlassTints": {
          "texture": 46,
          "sampler": 47,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uClusterTable": {
          "texture": 48,
          "sampler": 45,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 49,
          "sampler": 50,
          "type": "sampler2D"
        },
        "uPointShadows": {
          "texture": 51,
          "sampler": 45,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uPointGlassTints": {
          "texture": 52,
          "sampler": 47,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uDriftLightIndex": {
          "texture": 53,
          "sampler": 45,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 54,
          "sampler": 55,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 56,
          "sampler": 57,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "environmentProbe+nightEmissive": {
      "uniforms": 1,
      "uniformSize": 3648,
      "fields": {
        "uShadowFilterTaps": {
          "offset": 0,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 16,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 96,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 128,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 224,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 272,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEnabled": {
          "offset": 276,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 280,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 288,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 292,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 304,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 336,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 348,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 352,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 368,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 384,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 400,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 464,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 480,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 484,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 488,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 496,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 752,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 1008,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1264,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1520,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1776,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2032,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2288,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2544,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2800,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3056,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3068,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3072,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3136,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3200,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3264,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3328,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3392,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3456,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3520,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3536,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3552,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 3568,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uEnvironment": {
          "texture": 44,
          "sampler": 45,
          "type": "sampler2DArray"
        },
        "uClusterTable": {
          "texture": 46,
          "sampler": 47,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 48,
          "sampler": 49,
          "type": "sampler2D"
        },
        "uDriftLightIndex": {
          "texture": 50,
          "sampler": 47,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 51,
          "sampler": 52,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 53,
          "sampler": 54,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "environmentProbe+nightEmissive+pointShadows": {
      "uniforms": 1,
      "uniformSize": 6720,
      "fields": {
        "uShadowFilterTaps": {
          "offset": 0,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 16,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 96,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 128,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 224,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 272,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEnabled": {
          "offset": 276,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 280,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 288,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 292,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 304,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 336,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 348,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 352,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 368,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 384,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 400,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 464,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 480,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 484,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 488,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 496,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 752,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 1008,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1264,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1520,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1776,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2032,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2288,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2544,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2800,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3056,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3068,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3072,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3136,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3200,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3264,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3328,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3392,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3456,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3712,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3968,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4224,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4480,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4736,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 4992,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5248,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5504,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5760,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 6016,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 6080,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6144,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6208,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6272,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6336,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6400,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6464,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6528,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6592,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6608,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6624,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 6640,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uEnvironment": {
          "texture": 44,
          "sampler": 45,
          "type": "sampler2DArray"
        },
        "uClusterTable": {
          "texture": 46,
          "sampler": 47,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 48,
          "sampler": 49,
          "type": "sampler2D"
        },
        "uPointShadows": {
          "texture": 50,
          "sampler": 47,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uPointGlassTints": {
          "texture": 51,
          "sampler": 52,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uDriftLightIndex": {
          "texture": 53,
          "sampler": 47,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 54,
          "sampler": 55,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 56,
          "sampler": 57,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "directionalShadows+environmentProbe+nightEmissive": {
      "uniforms": 1,
      "uniformSize": 3664,
      "fields": {
        "uShadowStrength": {
          "offset": 0,
          "size": 4,
          "type": "float"
        },
        "uShadowMapSize": {
          "offset": 4,
          "size": 4,
          "type": "float"
        },
        "uShadowDepthSpan": {
          "offset": 8,
          "size": 4,
          "type": "float"
        },
        "uShadowLimits": {
          "offset": 16,
          "size": 8,
          "type": "vec2"
        },
        "uSunLayers": {
          "offset": 24,
          "size": 4,
          "type": "int"
        },
        "uShadowFilterTaps": {
          "offset": 28,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 96,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 128,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 144,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 240,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 288,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEnabled": {
          "offset": 292,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 296,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 300,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 304,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 336,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 352,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 364,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 368,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 384,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 400,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 416,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 480,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 496,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 500,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 504,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 512,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 768,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 1024,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1280,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1536,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1792,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2048,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2304,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2560,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2816,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3072,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3084,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3088,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3152,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3216,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3280,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3344,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3408,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3472,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3536,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3552,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3568,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 3584,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uSunShadows": {
          "texture": 44,
          "sampler": 45,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uSunGlassTints": {
          "texture": 46,
          "sampler": 47,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uEnvironment": {
          "texture": 48,
          "sampler": 49,
          "type": "sampler2DArray"
        },
        "uClusterTable": {
          "texture": 50,
          "sampler": 45,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 51,
          "sampler": 52,
          "type": "sampler2D"
        },
        "uDriftLightIndex": {
          "texture": 53,
          "sampler": 45,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 54,
          "sampler": 55,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 56,
          "sampler": 57,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    },
    "directionalShadows+environmentProbe+nightEmissive+pointShadows": {
      "uniforms": 1,
      "uniformSize": 6736,
      "fields": {
        "uShadowStrength": {
          "offset": 0,
          "size": 4,
          "type": "float"
        },
        "uShadowMapSize": {
          "offset": 4,
          "size": 4,
          "type": "float"
        },
        "uShadowDepthSpan": {
          "offset": 8,
          "size": 4,
          "type": "float"
        },
        "uShadowLimits": {
          "offset": 16,
          "size": 8,
          "type": "vec2"
        },
        "uSunLayers": {
          "offset": 24,
          "size": 4,
          "type": "int"
        },
        "uShadowFilterTaps": {
          "offset": 28,
          "size": 4,
          "type": "int"
        },
        "uDirectionalDir": {
          "offset": 32,
          "size": 12,
          "type": "vec3"
        },
        "uDirectionalColor": {
          "offset": 48,
          "size": 12,
          "type": "vec3"
        },
        "uAmbient": {
          "offset": 64,
          "size": 12,
          "type": "vec3"
        },
        "uAmbientGround": {
          "offset": 80,
          "size": 12,
          "type": "vec3"
        },
        "uFogColor": {
          "offset": 96,
          "size": 12,
          "type": "vec3"
        },
        "uFogMedium": {
          "offset": 112,
          "size": 16,
          "type": "vec4"
        },
        "uFogRange": {
          "offset": 128,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterColor": {
          "offset": 144,
          "size": 12,
          "type": "vec3"
        },
        "uUnderwater": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uUnderwaterRise": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogLayer2": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 240,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 288,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEnabled": {
          "offset": 292,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 296,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 300,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 304,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 336,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 352,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 364,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 368,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 384,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 400,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 416,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 480,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 496,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 500,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 504,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 512,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 768,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 1024,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1280,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1536,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1792,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2048,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2304,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2560,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2816,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3072,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3084,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3088,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3152,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3216,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3280,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3344,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3408,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3472,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3728,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3984,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4240,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4496,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4752,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 5008,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5264,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5520,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5776,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 6032,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 6096,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6160,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6224,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6288,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6352,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6416,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6480,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6544,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6608,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6624,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6640,
          "size": 16,
          "type": "vec4"
        },
        "uWeather": {
          "offset": 6656,
          "size": 80,
          "type": "vec4",
          "length": 5,
          "stride": 16
        }
      },
      "materialUniforms": 2,
      "materialSize": 2672,
      "materialFields": {
        "uSeeThrough": {
          "offset": 0,
          "size": 16,
          "type": "vec4"
        },
        "uRefractTint": {
          "offset": 16,
          "size": 16,
          "type": "vec4"
        },
        "uGlassTint": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uMaterialFlags": {
          "offset": 48,
          "size": 16,
          "type": "ivec4"
        },
        "uCutout": {
          "offset": 64,
          "size": 16,
          "type": "vec4"
        },
        "uAmbientSH": {
          "offset": 80,
          "size": 112,
          "type": "vec4",
          "length": 7,
          "stride": 16
        },
        "uNormalStrength": {
          "offset": 192,
          "size": 4,
          "type": "float"
        },
        "uOrmScale": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uEnvironmentDials": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentMixing": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEmissiveScale": {
          "offset": 256,
          "size": 12,
          "type": "vec3"
        },
        "uEmission": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uOpacity": {
          "offset": 284,
          "size": 4,
          "type": "float"
        },
        "uWriteMode": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uLightingEnabled": {
          "offset": 300,
          "size": 4,
          "type": "int"
        },
        "uFogEnabled": {
          "offset": 304,
          "size": 4,
          "type": "int"
        },
        "uGrain": {
          "offset": 308,
          "size": 4,
          "type": "float"
        },
        "uRelief": {
          "offset": 312,
          "size": 8,
          "type": "vec2"
        },
        "uTextureRelief": {
          "offset": 320,
          "size": 4,
          "type": "float"
        },
        "uOutputTransform": {
          "offset": 324,
          "size": 4,
          "type": "int"
        },
        "uOutputExposure": {
          "offset": 328,
          "size": 4,
          "type": "float"
        },
        "uModelParams": {
          "offset": 336,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uOverlay": {
          "offset": 368,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uWorldUv": {
          "offset": 608,
          "size": 16,
          "type": "vec4"
        },
        "uLayers": {
          "offset": 624,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLayerLooks": {
          "offset": 688,
          "size": 240,
          "type": "vec4",
          "length": 15,
          "stride": 16
        },
        "uDetail": {
          "offset": 928,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uEmissiveFlow": {
          "offset": 1456,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uIridescence": {
          "offset": 1488,
          "size": 576,
          "type": "vec4",
          "length": 36,
          "stride": 16
        },
        "uBaseDecals": {
          "offset": 2064,
          "size": 528,
          "type": "vec4",
          "length": 33,
          "stride": 16
        },
        "uDecalReceiver": {
          "offset": 2592,
          "size": 16,
          "type": "vec4"
        },
        "uReliefMap": {
          "offset": 2608,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        },
        "uMirror": {
          "offset": 2640,
          "size": 32,
          "type": "vec4",
          "length": 2,
          "stride": 16
        }
      },
      "textures": {
        "uRefractScene": {
          "texture": 32,
          "sampler": 33,
          "type": "sampler2D"
        },
        "uAlbedo": {
          "texture": 34,
          "sampler": 35,
          "type": "sampler2DArray"
        },
        "uSurfaceEffects": {
          "texture": 36,
          "sampler": 37,
          "type": "sampler2D"
        },
        "uNormalMap": {
          "texture": 38,
          "sampler": 39,
          "type": "sampler2DArray"
        },
        "uOrmMap": {
          "texture": 40,
          "sampler": 41,
          "type": "sampler2DArray"
        },
        "uEmissiveMap": {
          "texture": 42,
          "sampler": 43,
          "type": "sampler2DArray"
        },
        "uSunShadows": {
          "texture": 44,
          "sampler": 45,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uSunGlassTints": {
          "texture": 46,
          "sampler": 47,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uEnvironment": {
          "texture": 48,
          "sampler": 49,
          "type": "sampler2DArray"
        },
        "uClusterTable": {
          "texture": 50,
          "sampler": 45,
          "type": "usampler2D",
          "share": "shadow"
        },
        "uFixtureAtlas": {
          "texture": 51,
          "sampler": 52,
          "type": "sampler2D"
        },
        "uPointShadows": {
          "texture": 53,
          "sampler": 45,
          "type": "sampler2DArray",
          "share": "shadow"
        },
        "uPointGlassTints": {
          "texture": 54,
          "sampler": 47,
          "type": "sampler2DArray",
          "share": "tint"
        },
        "uDriftLightIndex": {
          "texture": 55,
          "sampler": 45,
          "type": "usampler3D",
          "share": "shadow"
        },
        "uDriftLightAtlas": {
          "texture": 56,
          "sampler": 57,
          "type": "sampler3D"
        },
        "uModelMap": {
          "texture": 58,
          "sampler": 59,
          "type": "sampler2DArray"
        }
      },
      "overrides": {
        "GLASS_SHADOWS": 0,
        "CLUSTERED_LIGHTS": 1,
        "LIGHT_FIXTURES": 2,
        "SURFACE_EFFECTS": 3,
        "DRIFT_LIGHT": 4,
        "MOVING_SUN": 5,
        "MODEL_ANISOTROPIC": 6,
        "MODEL_HAIR": 7,
        "MODEL_SKIN": 8,
        "MODEL_EYE": 9,
        "SKIN_SCREEN": 10,
        "SKIN_DIFFUSE": 11,
        "SKIN_ALBEDO": 12,
        "MODEL_LIGHTMAP": 13,
        "PHYSICAL_SPECULAR": 14,
        "MODEL_FINISH": 15,
        "MODEL_CUSTOM": 16,
        "SURFACE_OVERLAY": 17,
        "REFLECTION_SURFACE": 18,
        "REFLECTION_MAPS": 19,
        "WORLD_UVS": 20,
        "LAYERED": 21,
        "LAYER_LOOKS": 22,
        "SURFACE_DETAIL": 23,
        "EMISSIVE_FLOW": 24,
        "IRIDESCENT_OVERLAY": 25,
        "BASE_DECALS": 26,
        "SURFACE_CUTS": 27,
        "SURFACE_GLASS": 28,
        "SURFACE_EXTRAS": 29,
        "LAMPS": 30,
        "LAMP_KINDS": 31,
        "SURFACE_RELIEF": 32,
        "SURFACE_MIRROR": 33,
        "WEATHER": 34
      }
    }
  },
  "flatVert": {
    "none": {
      "uniforms": 0,
      "uniformSize": 128,
      "fields": {
        "uHasTangents": {
          "offset": 0,
          "size": 4,
          "type": "int"
        },
        "uUvScale": {
          "offset": 8,
          "size": 8,
          "type": "vec2"
        },
        "uUvOffset": {
          "offset": 16,
          "size": 8,
          "type": "vec2"
        },
        "uShared": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uModel": {
          "offset": 48,
          "size": 64,
          "type": "mat4"
        },
        "uTint": {
          "offset": 112,
          "size": 12,
          "type": "vec3"
        }
      },
      "viewUniforms": 3,
      "viewSize": 176,
      "viewFields": {
        "uViewProj": {
          "offset": 0,
          "size": 64,
          "type": "mat4"
        },
        "uLightViewProj": {
          "offset": 64,
          "size": 64,
          "type": "mat4"
        },
        "uSceneTime": {
          "offset": 128,
          "size": 4,
          "type": "float"
        },
        "uWindDirection": {
          "offset": 136,
          "size": 8,
          "type": "vec2"
        },
        "uWindSpeed": {
          "offset": 144,
          "size": 4,
          "type": "float"
        },
        "uWindGust": {
          "offset": 148,
          "size": 4,
          "type": "float"
        },
        "uWindTime": {
          "offset": 152,
          "size": 4,
          "type": "float"
        },
        "uWindSpatialPhase": {
          "offset": 160,
          "size": 8,
          "type": "vec2"
        }
      },
      "textures": {}
    },
    "skinned": {
      "uniforms": 0,
      "uniformSize": 128,
      "fields": {
        "uHasTangents": {
          "offset": 0,
          "size": 4,
          "type": "int"
        },
        "uUvScale": {
          "offset": 8,
          "size": 8,
          "type": "vec2"
        },
        "uUvOffset": {
          "offset": 16,
          "size": 8,
          "type": "vec2"
        },
        "uShared": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uModel": {
          "offset": 48,
          "size": 64,
          "type": "mat4"
        },
        "uTint": {
          "offset": 112,
          "size": 12,
          "type": "vec3"
        }
      },
      "viewUniforms": 3,
      "viewSize": 176,
      "viewFields": {
        "uViewProj": {
          "offset": 0,
          "size": 64,
          "type": "mat4"
        },
        "uLightViewProj": {
          "offset": 64,
          "size": 64,
          "type": "mat4"
        },
        "uSceneTime": {
          "offset": 128,
          "size": 4,
          "type": "float"
        },
        "uWindDirection": {
          "offset": 136,
          "size": 8,
          "type": "vec2"
        },
        "uWindSpeed": {
          "offset": 144,
          "size": 4,
          "type": "float"
        },
        "uWindGust": {
          "offset": 148,
          "size": 4,
          "type": "float"
        },
        "uWindTime": {
          "offset": 152,
          "size": 4,
          "type": "float"
        },
        "uWindSpatialPhase": {
          "offset": 160,
          "size": 8,
          "type": "vec2"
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
    "morphed": {
      "uniforms": 0,
      "uniformSize": 272,
      "fields": {
        "uHasTangents": {
          "offset": 0,
          "size": 4,
          "type": "int"
        },
        "uUvScale": {
          "offset": 8,
          "size": 8,
          "type": "vec2"
        },
        "uUvOffset": {
          "offset": 16,
          "size": 8,
          "type": "vec2"
        },
        "uShared": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uModel": {
          "offset": 48,
          "size": 64,
          "type": "mat4"
        },
        "uTint": {
          "offset": 112,
          "size": 12,
          "type": "vec3"
        },
        "uMorphActive": {
          "offset": 128,
          "size": 128,
          "type": "vec4",
          "length": 8,
          "stride": 16
        },
        "uMorphTargetCount": {
          "offset": 256,
          "size": 4,
          "type": "int"
        },
        "uMorphTextureWidth": {
          "offset": 260,
          "size": 4,
          "type": "int"
        },
        "uMorphTurnStep": {
          "offset": 264,
          "size": 4,
          "type": "float"
        }
      },
      "viewUniforms": 3,
      "viewSize": 176,
      "viewFields": {
        "uViewProj": {
          "offset": 0,
          "size": 64,
          "type": "mat4"
        },
        "uLightViewProj": {
          "offset": 64,
          "size": 64,
          "type": "mat4"
        },
        "uSceneTime": {
          "offset": 128,
          "size": 4,
          "type": "float"
        },
        "uWindDirection": {
          "offset": 136,
          "size": 8,
          "type": "vec2"
        },
        "uWindSpeed": {
          "offset": 144,
          "size": 4,
          "type": "float"
        },
        "uWindGust": {
          "offset": 148,
          "size": 4,
          "type": "float"
        },
        "uWindTime": {
          "offset": 152,
          "size": 4,
          "type": "float"
        },
        "uWindSpatialPhase": {
          "offset": 160,
          "size": 8,
          "type": "vec2"
        }
      },
      "textures": {
        "uMorphDeltas": {
          "texture": 16,
          "sampler": 17,
          "type": "sampler2D"
        }
      }
    },
    "morphed+skinned": {
      "uniforms": 0,
      "uniformSize": 272,
      "fields": {
        "uHasTangents": {
          "offset": 0,
          "size": 4,
          "type": "int"
        },
        "uUvScale": {
          "offset": 8,
          "size": 8,
          "type": "vec2"
        },
        "uUvOffset": {
          "offset": 16,
          "size": 8,
          "type": "vec2"
        },
        "uShared": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uModel": {
          "offset": 48,
          "size": 64,
          "type": "mat4"
        },
        "uTint": {
          "offset": 112,
          "size": 12,
          "type": "vec3"
        },
        "uMorphActive": {
          "offset": 128,
          "size": 128,
          "type": "vec4",
          "length": 8,
          "stride": 16
        },
        "uMorphTargetCount": {
          "offset": 256,
          "size": 4,
          "type": "int"
        },
        "uMorphTextureWidth": {
          "offset": 260,
          "size": 4,
          "type": "int"
        },
        "uMorphTurnStep": {
          "offset": 264,
          "size": 4,
          "type": "float"
        }
      },
      "viewUniforms": 3,
      "viewSize": 176,
      "viewFields": {
        "uViewProj": {
          "offset": 0,
          "size": 64,
          "type": "mat4"
        },
        "uLightViewProj": {
          "offset": 64,
          "size": 64,
          "type": "mat4"
        },
        "uSceneTime": {
          "offset": 128,
          "size": 4,
          "type": "float"
        },
        "uWindDirection": {
          "offset": 136,
          "size": 8,
          "type": "vec2"
        },
        "uWindSpeed": {
          "offset": 144,
          "size": 4,
          "type": "float"
        },
        "uWindGust": {
          "offset": 148,
          "size": 4,
          "type": "float"
        },
        "uWindTime": {
          "offset": 152,
          "size": 4,
          "type": "float"
        },
        "uWindSpatialPhase": {
          "offset": 160,
          "size": 8,
          "type": "vec2"
        }
      },
      "textures": {
        "uJointPalette": {
          "texture": 16,
          "sampler": 17,
          "type": "sampler2D"
        },
        "uMorphDeltas": {
          "texture": 18,
          "sampler": 19,
          "type": "sampler2D"
        },
        "uClothBinding": {
          "texture": 20,
          "sampler": 21,
          "type": "sampler2D"
        },
        "uClothParticles": {
          "texture": 22,
          "sampler": 23,
          "type": "sampler2D"
        },
        "uClothRest": {
          "texture": 24,
          "sampler": 25,
          "type": "sampler2D"
        }
      },
      "overrides": {
        "SKIN_EIGHT": 0,
        "CLOTH_BOUND": 1
      }
    },
    "instanced": {
      "uniforms": 0,
      "uniformSize": 48,
      "fields": {
        "uHasTangents": {
          "offset": 0,
          "size": 4,
          "type": "int"
        },
        "uUvScale": {
          "offset": 8,
          "size": 8,
          "type": "vec2"
        },
        "uUvOffset": {
          "offset": 16,
          "size": 8,
          "type": "vec2"
        },
        "uShared": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        }
      },
      "viewUniforms": 3,
      "viewSize": 144,
      "viewFields": {
        "uViewProj": {
          "offset": 0,
          "size": 64,
          "type": "mat4"
        },
        "uLightViewProj": {
          "offset": 64,
          "size": 64,
          "type": "mat4"
        },
        "uSceneTime": {
          "offset": 128,
          "size": 4,
          "type": "float"
        }
      },
      "textures": {},
      "overrides": {
        "LIGHTMAP_REGIONS": 0
      }
    },
    "animated+instanced": {
      "uniforms": 0,
      "uniformSize": 64,
      "fields": {
        "uHasTangents": {
          "offset": 0,
          "size": 4,
          "type": "int"
        },
        "uUvScale": {
          "offset": 8,
          "size": 8,
          "type": "vec2"
        },
        "uUvOffset": {
          "offset": 16,
          "size": 8,
          "type": "vec2"
        },
        "uShared": {
          "offset": 32,
          "size": 16,
          "type": "vec4"
        },
        "uBoneClip": {
          "offset": 48,
          "size": 8,
          "type": "vec2"
        }
      },
      "viewUniforms": 3,
      "viewSize": 144,
      "viewFields": {
        "uViewProj": {
          "offset": 0,
          "size": 64,
          "type": "mat4"
        },
        "uLightViewProj": {
          "offset": 64,
          "size": 64,
          "type": "mat4"
        },
        "uSceneTime": {
          "offset": 128,
          "size": 4,
          "type": "float"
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
      },
      "overrides": {
        "LIGHTMAP_REGIONS": 0
      }
    }
  }
} as const;
