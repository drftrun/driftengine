/*
 * Generated from ../flat/index.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

import { storedShader, type ShaderStore } from '../storedShaders.ts';

/** The permutations below, every line of them once. See `scripts/wgsl/compact.mjs`. */
const STORE: ShaderStore = {"texts":["struct MaterialUniforms {\n    uSeeThrough: vec4<f32>,\n    uRefractTint: vec4<f32>,\n    uGlassTint: vec4<f32>,\n    uMaterialFlags: vec4<i32>,\n    uCutout: vec4<f32>,\n    uAmbientSH: array<vec4<f32>, 7>,\n    uNormalStrength: f32,\n    uOrmScale: vec3<f32>,\n    uEnvironmentDials: vec3<f32>,\n    uEnvironmentMixing: vec4<f32>,\n    uEmissiveScale: vec3<f32>,\n    uEmission: vec2<f32>,\n    uOpacity: f32,\n    uWriteMode: vec3<f32>,\n    uLightingEnabled: i32,\n    uFogEnabled: i32,\n    uGrain: f32,\n    uRelief: vec2<f32>,\n    uTextureRelief: f32,\n    uOutputTransform: i32,\n    uOutputExposure: f32,\n    uModelParams: array<vec4<f32>, 2>,\n    uOverlay: array<vec4<f32>, 15>,\n    uWorldUv: vec4<f32>,\n    uLayers: array<vec4<f32>, 4>,\n    uLayerLooks: array<vec4<f32>, 15>,\n    uDetail: array<vec4<f32>, 33>,\n    uEmissiveFlow: array<vec4<f32>, 2>,\n    uIridescence: array<vec4<f32>, 36>,\n    uBaseDecals: array<vec4<f32>, 33>,\n    uDecalReceiver: vec4<f32>,\n    uReliefMap: array<vec4<f32>, 2>,\n    uMirror: array<vec4<f32>, 2>,\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","struct FragmentOutput {\n    @location(1) member: vec4<f32>,\n    @location(2) member_1: vec4<f32>,\n    @location(0) member_2: vec4<f32>,\n}","@id(6) override MODEL_ANISOTROPIC: bool = false;\n@id(7) override MODEL_HAIR: bool = false;\n@id(8) override MODEL_SKIN: bool = false;\n@id(9) override MODEL_EYE: bool = false;\n@id(15) override MODEL_FINISH: bool = false;\n@id(11) override SKIN_DIFFUSE: bool = false;\n@id(12) override SKIN_ALBEDO: bool = false;\n@id(14) override PHYSICAL_SPECULAR: bool = true;\n@id(10) override SKIN_SCREEN: bool = false;\n@id(13) override MODEL_LIGHTMAP: bool = false;\n@id(22) override LAYER_LOOKS: bool = true;\n@id(20) override WORLD_UVS: bool = true;\n@id(30) override SURFACE_RELIEF: bool = true;\n@id(31) override SURFACE_MIRROR: bool = true;\n@id(21) override LAYERED: bool = true;\n@id(16) override MODEL_CUSTOM: bool = false;\n@id(24) override EMISSIVE_FLOW: bool = true;\n@id(27) override SURFACE_EXTRAS: bool = true;\n@id(3) override SURFACE_EFFECTS: bool = true;\n@id(17) override SURFACE_OVERLAY: bool = true;\n@id(23) override SURFACE_DETAIL: bool = true;\n@id(25) override IRIDESCENT_OVERLAY: bool = true;\n@id(26) override BASE_DECALS: bool = true;\n@id(18) override REFLECTION_SURFACE: bool = false;\n@id(4) override DRIFT_LIGHT: bool = true;\n@id(28) override LAMPS: bool = true;\n@id(1) override CLUSTERED_LIGHTS: bool = true;\n@id(2) override LIGHT_FIXTURES: bool = true;\n@id(29) override LAMP_KINDS: bool = true;\n@id(19) override REFLECTION_MAPS: bool = true;\n@id(0) override GLASS_SHADOWS: bool = true;\n@id(5) override MOVING_SUN: bool = true;","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(44) \nvar uClusterTable_t: texture_2d<u32>;\n@group(0) @binding(49) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(50) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(48) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(51) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(52) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(47) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;","fn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}","fn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}","fn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}","fn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {","var _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}","fn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}","fn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed_1.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}","fn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}","fn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);","_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed_1.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed_1.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed_1.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed_1.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed_1.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed_1.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed_1.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed_1.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);","let _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}","fn mediumColor() -> vec3<f32> {\nreturn mix(unnamed_2.uFogColor, unnamed_2.uUnderwaterColor, vec3(unnamed_2.uUnderwaterFactor));\n}","fn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;","var _depth: f32;\nvar _t2_: f32;","var _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed_2.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed_2.uFogMedium[2u]) * unnamed_2.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed_2.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed_2.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed_2.uFogMedium[2u]) * unnamed_2.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed_2.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}","fn mediumGlow(_dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _span: f32;\nvar _perMetre: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _hidden: f32;\nvar _lobe: f32;\nvar _phi: bool;\nvar _phi1: bool;\nlet _e = (unnamed_2.uFogRange[2u] == 1f);\n_phi = _e;\nif !(_e) {\n_phi = (max(max(unnamed_2.uFogGlow[0u], unnamed_2.uFogGlow[1u]), unnamed_2.uFogGlow[2u]) <= 0f);\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nlet _e1 = (unnamed_2.uFogLayer2_[3u] > 0f);\n_phi1 = _e1;\nif _e1 {","_phi1 = ((*_dist) > unnamed_2.uFogLayer2_[3u]);\n}\nif _phi1 {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_span = ((*_dist) - min(unnamed_2.uFogRange[0u], (*_dist)));\nif (_span <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e2 = hazeDepth((&_param), (&_param1));\n_perMetre = (_e2 / _span);\n_hidden = (1f - exp((-(_perMetre) * max((_span - unnamed_2.uFogGlowDir[3u]), 0f))));\n_lobe = pow(clamp(dot((*_toPoint), unnamed_2.uFogGlowDir.xyz), 0f, 1f), unnamed_2.uFogGlow[3u]);\nreturn (unnamed_2.uFogGlow.xyz * ((_lobe * _hidden) * (1f - unnamed_2.uUnderwaterFactor)));","}","fn skinProfileCode() -> f32 {\nreturn (((unnamed_1.uModelParams[1i][1u]) + 1f) / 8f);\n}","fn modelDiffuseOut(_diffuse: ptr<function, vec3<f32>>, _fog: ptr<function, f32>) -> vec3<f32> {\nreturn ((*_diffuse) * (1f - (*_fog)));","fn modelDiffuseAlone() -> bool {","if MODEL_SKIN {","if SKIN_DIFFUSE {","return true;","return false;\n}","fn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _cut: bool;","var _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _wetLinear: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _wet: f32;\nvar _phi: bool;\nlet _e = (unnamed_2.uFogLayer2_[3u] > 0f);\n_phi = _e;\nif _e {\n_phi = ((*_dist) > unnamed_2.uFogLayer2_[3u]);","}\n_cut = _phi;\nif (unnamed_2.uFogRange[2u] == 1f) {\n_span = max((unnamed_2.uFogRange[1u] - unnamed_2.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed_2.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed_2.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (unnamed_2.uUnderwaterFactor <= 0f) {\nreturn _ramp;\n}\n_wetLinear = (unnamed_2.uFogMedium[3u] * (*_dist));\nreturn mix(_ramp, (1f - exp2(((-(_wetLinear) * _wetLinear) * 1.442695f))), unnamed_2.uUnderwaterFactor);","}\nif _cut {\n_local1 = 0f;\n} else {\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = hazeDepth((&_param), (&_param1));","_local1 = (1f - max(exp(-(_e1)), unnamed_2.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (unnamed_2.uUnderwaterFactor <= 0f) {\nreturn _air;\n}\n_wet = (unnamed_2.uFogMedium[3u] * (*_dist));\nreturn mix(_air, (1f - exp2(((-(_wet) * _wet) * 1.442695f))), unnamed_2.uUnderwaterFactor);","fn overlayImage(_region: ptr<function, vec4<f32>>, _uv: ptr<function, vec2<f32>>) -> vec4<f32> {\nif ((*_region)[0u] <= 0f) {\nreturn vec4<f32>(0f, 0f, 0f, 0f);\n}\nreturn textureSampleLevel(uRefractScene_t, uRefractScene_s, ((*_region).zw + (fract((*_uv)) * (*_region).xy)), 0f);\n}","fn overlayScreen() -> vec2<f32> {\nvar _eye: vec4<f32>;","var _depth: f32;\nlet _e = vWorldPos_1;\n_eye = (unnamed_2.uView * vec4<f32>(_e.x, _e.y, _e.z, 1f));\n_depth = (max(-(_eye[2u]), 0.0001f) * unnamed_2.uClusterFrustum[2u]);\nreturn (vec2<f32>(((_eye[0u] / _depth) + unnamed_2.uClusterFrustum[3u]), ((_eye[1u] / _depth) + 1f)) * 0.5f);\n}","fn overlayImagesBound() -> bool {\nvar _phi: bool;\nlet _e = (unnamed_1.uSeeThrough[0u] <= 0f);\n_phi = _e;\nif _e {\n_phi = (unnamed_1.uSeeThrough[2u] <= 0f);\n}\nreturn _phi;\n}","fn overlayRimWeight(_uv: ptr<function, vec2<f32>>, _n: ptr<function, vec3<f32>>) -> f32 {\nvar _toEye: vec3<f32>;\nvar _edge: f32;\nvar _up: f32;\nvar _rim: f32;\nvar _time: f32;\nvar _at: vec2<f32>;","var _param: vec4<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec4<f32>;\nvar _param3: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_edge = pow((1f - clamp(dot((*_n), _toEye), 0f, 1f)), max((unnamed_1.uOverlay[1i][0u]), 0.0001f));\n_up = pow(clamp((((*_n)[1u] * 0.5f) + 0.5f), 0f, 1f), max((unnamed_1.uOverlay[1i][1u]), 0.0001f));\n_rim = pow((_edge * _up), max((unnamed_1.uOverlay[1i][2u]), 0.0001f));\n_time = unnamed_2.uSurfaceScene[0u];\nlet _e = ((unnamed_1.uOverlay[2i][0u]) > 0f);\n_phi = _e;\nif _e {\nlet _e1 = overlayImagesBound();\n_phi = _e1;\n}\nif _phi {\nlet _e2 = overlayScreen();\n_at = ((_e2 * (unnamed_1.uOverlay[3i][2u])) + (unnamed_1.uOverlay[3i].xy * _time));\n_param = unnamed_1.uOverlay[2i];\n_param1 = _at;\nlet _e3 = overlayImage((&_param), (&_param1));\n_rim = (_rim * _e3.x);\n}\n_rim = min(_rim, 1f);\n_rim = (_rim * mix((unnamed_1.uOverlay[4i][0u]), (unnamed_1.uOverlay[4i][1u]), (0.5f + (0.5f * sin(((unnamed_1.uOverlay[3i][3u]) * _time))))));\nlet _e4 = ((unnamed_1.uOverlay[5i][0u]) > 0f);\n_phi1 = _e4;\nif _e4 {\nlet _e5 = overlayImagesBound();\n_phi1 = _e5;\n}\nif _phi1 {\nlet _e6 = unnamed_1.uOverlay[1i][3u];\n_param2 = unnamed_1.uOverlay[5i];\n_param3 = (*_uv);\nlet _e7 = overlayImage((&_param2), (&_param3));\n_rim = (_rim * (1f - (_e6 * _e7.x)));\n}\nreturn _rim;\n}","fn overlayDissolveNoise(_uv: ptr<function, vec2<f32>>) -> f32 {\nvar _param: vec4<f32>;\nvar _param1: vec2<f32>;\nvar _phi: bool;\nlet _e = ((unnamed_1.uOverlay[6i][0u]) <= 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((unnamed_1.uOverlay[7i][2u]) <= 0f);\n}\nif _phi {\nreturn -1f;","}\nlet _e1 = overlayImagesBound();\nif !(_e1) {\nreturn -1f;","}\nlet _e2 = (*_uv);\nlet _e3 = unnamed_1.uOverlay[7i];","_param = unnamed_1.uOverlay[6i];\n_param1 = (_e2 * _e3.xy);\nlet _e4 = overlayImage((&_param), (&_param1));\nreturn _e4.x;\n}","fn overlayGlow(_uv: ptr<function, vec2<f32>>, _n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _glow: vec3<f32>;\nvar _noise: f32;\nvar _param: vec2<f32>;\nvar _band: f32;\nvar _strength: f32;","var _param1: vec2<f32>;\nvar _param2: vec3<f32>;\nvar _phi: bool;\n_glow = vec3<f32>(0f, 0f, 0f);\n_param = (*_uv);\nlet _e = overlayDissolveNoise((&_param));\n_noise = _e;\nif (_noise >= 0f) {","_band = (1f - clamp(((_noise - (unnamed_1.uOverlay[7i][2u])) / (unnamed_1.uOverlay[7i][3u])), 0f, 1f));\n_glow = (_glow + (((unnamed_1.uOverlay[8i].xyz * (unnamed_1.uOverlay[8i][3u])) * _band) + ((unnamed_1.uOverlay[9i].xyz * (unnamed_1.uOverlay[9i][3u])) * _noise)));\n}\n_strength = (unnamed_1.uOverlay[0i][3u]);\nlet _e1 = (_strength > 0f);\n_phi = _e1;\nif _e1 {","_phi = ((unnamed_1.uOverlay[4i][2u]) < 0.5f);\n}\nif _phi {\nlet _e2 = unnamed_1.uOverlay[0i];","let _e3 = _strength;\n_param1 = (*_uv);\n_param2 = (*_n);\nlet _e4 = overlayRimWeight((&_param1), (&_param2));\n_glow = (_glow + ((_e2.xyz * _e3) * _e4));\n}\nreturn _glow;\n}","fn fxHash(_cell: ptr<function, vec2<f32>>, _seed: ptr<function, f32>) -> f32 {\nvar _q: vec2<u32>;\nvar _h: u32;","_q = (bitcast<vec2<u32>>(vec2<i32>((*_cell))) + vec2<u32>((u32((*_seed)) * 7919u), (u32((*_seed)) * 104729u)));\n_h = ((_q[0u] * 1597334677u) ^ (_q[1u] * 3812015801u));\n_h = ((_h ^ (_h >> bitcast<u32>(16i))) * 2246822519u);\n_h = (_h ^ (_h >> bitcast<u32>(13i)));\nreturn (f32((_h & 16777215u)) / 16777216f);\n}","fn fxEmission(_layer: ptr<function, f32>) -> f32 {\nvar _time: f32;\nvar _e: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\n_time = unnamed_2.uSurfaceScene[0u];\n_e = (1f - (fx4_[3u] * (0.5f + (0.5f * sin((6.2831855f * fract((fx4_[2u] * _time))))))));\nlet _e1 = fx5_[0u];\n_param = vec2<f32>(floor((_time * 14f)), (*_layer));\n_param1 = 3f;\nlet _e2 = fxHash((&_param), (&_param1));\n_e = (_e * (1f - (_e1 * step(0.7f, _e2))));\nif (fx5_[3u] > 0f) {\n_e = (_e * (1f - smoothstep((fx5_[3u] * 0.7f), fx5_[3u], fxDistance)));\n}\nreturn _e;\n}","fn emissiveMask() -> f32 {","var _own: vec2<f32>;\nif ((unnamed_1.uEmissiveFlow[0i][2u]) < 0.5f) {","return 1f;\n}\n_own = ((vUv_1.xy * unnamed_1.uEmissiveFlow[1i].xy) + unnamed_1.uEmissiveFlow[1i].zw);\nlet _e = _own;\nlet _e1 = vec3<f32>(_e.x, _e.y, ((unnamed_1.uEmissiveFlow[0i][2u]) - 1f));\nreturn textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z)).w;\n}","fn relieved() -> bool {\nreturn ((unnamed_1.uReliefMap[0i][2u]) > 0f);","fn emissiveRead(_at: ptr<function, vec3<f32>>, _times: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _phi: bool;\n_phi = SURFACE_RELIEF;","if SURFACE_RELIEF {","let _e = relieved();\n_phi = _e;","if _phi {\nlet _e1 = (*_at);","return textureSampleGrad(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (rDx * (*_times)), (rDy * (*_times)));\n}","let _e2 = (*_at);\nreturn textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n}","fn triplanarWeights() -> vec3<f32> {\nvar _w: vec3<f32>;\n_w = pow(abs(normalize(vNormal_1)), vec3(unnamed_1.uWorldUv[2u]));\nreturn (_w / vec3(max(((_w[0u] + _w[1u]) + _w[2u]), 0.00001f)));","fn triplanarEmissive(_layer: ptr<function, f32>, _shift: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _w: vec3<f32>;\nvar _p: vec3<f32>;\nlet _e = triplanarWeights();\n_w = _e;\n_p = (vWorldPos_1 * unnamed_1.uWorldUv[1u]);\nlet _e1 = (_p.zy + (*_shift));\nlet _e2 = vec3<f32>(_e1.x, _e1.y, (*_layer));\nlet _e3 = (_p.xz + (*_shift));\nlet _e4 = vec3<f32>(_e3.x, _e3.y, (*_layer));\nlet _e5 = (_p.xy + (*_shift));\nlet _e6 = vec3<f32>(_e5.x, _e5.y, (*_layer));\nreturn (((textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z)).xyz * _w[0u]) + (textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z)).xyz * _w[1u])) + (textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z)).xyz * _w[2u]));\n}","fn triplanar() -> bool {\nreturn (unnamed_1.uWorldUv[0u] > 1.5f);","fn layerShare(_i: ptr<function, i32>) -> f32 {\nif ((*_i) == 0i) {","return lShareBase;\n}\nreturn (lShare[((*_i) - 1i)]);\n}","fn layerLook(_k: ptr<function, i32>) -> f32 {\nlet _e = (*_k);\nreturn (unnamed_1.uLayerLooks[((*_k) / 4i)][(_e - (i32(floor((f32(_e) / f32(4i)))) * 4i))]);\n}","fn layerRepeatDown(_i: ptr<function, i32>, _across: ptr<function, f32>) -> f32 {","var _param: i32;","if LAYER_LOOKS {","_param = (53i + (*_i));\nlet _e = layerLook((&_param));\nreturn _e;","return (*_across);\n}","fn layerRepeat(_i: ptr<function, i32>) -> f32 {\nvar _local: f32;\nif ((*_i) < 4i) {","_local = (unnamed_1.uLayers[0i][(*_i)]);\n} else {\n_local = (unnamed_1.uLayers[1i][0u]);\n}\nreturn _local;\n}","fn layerTimes(_i: ptr<function, i32>) -> vec2<f32> {\nvar _across: f32;","var _param: i32;\nvar _param1: i32;\nvar _param2: f32;","_param = (*_i);\nlet _e = layerRepeat((&_param));","_across = _e;\nlet _e1 = _across;\n_param1 = (*_i);\n_param2 = _across;\nlet _e2 = layerRepeatDown((&_param1), (&_param2));\nreturn vec2<f32>(_e1, _e2);\n}","fn layerArray(_i: ptr<function, i32>) -> f32 {","_param = (*_i);\nlet _e = layerLook((&_param));\nreturn _e;","return f32((*_i));\n}","fn reliefShift() -> vec2<f32> {\nvar _phi: bool;\n_phi = SURFACE_RELIEF;","if _phi {\nreturn rShift;\n}","return vec2<f32>(0f, 0f);\n}","fn planarAt() -> vec2<f32> {\nreturn (vWorldPos_1.xz * unnamed_1.uWorldUv[1u]);\n}","fn projected() -> bool {\nreturn (unnamed_1.uWorldUv[0u] > 0.5f);\n}","fn layerPlace() -> vec2<f32> {\nvar _phi: bool;\n_phi = WORLD_UVS;","if WORLD_UVS {","let _e = projected();\n_phi = _e;","if _phi {\nlet _e1 = planarAt();\nlet _e2 = reliefShift();\nreturn (_e1 + _e2);\n}","let _e3 = vUv_1;\nlet _e4 = reliefShift();\nreturn (_e3.xy + _e4);\n}","fn layerAt(_i: ptr<function, i32>) -> vec3<f32> {\nvar _param: i32;\nvar _param1: i32;\nlet _e = layerPlace();\n_param = (*_i);\nlet _e1 = layerTimes((&_param));\nlet _e2 = (_e * _e1);\n_param1 = (*_i);\nlet _e3 = layerArray((&_param1));\nreturn vec3<f32>(_e2.x, _e2.y, _e3);\n}","fn layeredEmissive(_shift: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _glow: i32;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: i32;\n_glow = i32(((unnamed_1.uLayers[1i][2u]) + 0.5f));\n_param = _glow;\nlet _e = layerAt((&_param));\nlet _e1 = (*_shift);\n_param1 = _glow;\nlet _e2 = layerTimes((&_param1));\n_param2 = (_e + vec3<f32>(_e1.x, _e1.y, 0f));\n_param3 = _e2;\nlet _e3 = emissiveRead((&_param2), (&_param3));\n_param4 = _glow;\nlet _e4 = layerShare((&_param4));\nreturn (_e3.xyz * _e4);\n}","fn layeredGlows() -> bool {\nreturn ((unnamed_1.uLayers[1i][2u]) > -0.5f);\n}","fn layered() -> bool {\nreturn ((unnamed_1.uLayers[1i][1u]) > 0.5f);\n}","fn emissiveShift() -> vec2<f32> {\nreturn fract((unnamed_1.uEmissiveFlow[0i].xy * unnamed_2.uSurfaceScene[0u]));","fn customHas(_which: ptr<function, i32>) -> bool {\nreturn (((i32((unnamed_1.uModelParams[1i][3u])) >> bitcast<u32>((*_which))) & 1i) != 0i);","fn emissiveTexel(_at: ptr<function, vec3<f32>>) -> vec3<f32> {","var _shift: vec2<f32>;\nvar _local: vec2<f32>;","var _param1: vec2<f32>;","var _param2: f32;","var _param3: vec2<f32>;","var _param4: vec3<f32>;\nvar _param5: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\n_phi = MODEL_CUSTOM;","if MODEL_CUSTOM {","_param = 3i;\nlet _e = customHas((&_param));\n_phi = _e;","if _phi {\nreturn vec3<f32>(1f, 1f, 1f);\n}","if EMISSIVE_FLOW {","let _e1 = emissiveShift();\n_local = _e1;","} else {","_local = vec2<f32>(0f, 0f);","_shift = _local;","_phi1 = LAYERED;","if LAYERED {","let _e2 = layered();\n_phi1 = _e2;","let _e3 = _phi1;","_phi2 = _e3;","if _e3 {\nlet _e4 = layeredGlows();\n_phi2 = _e4;\n}\nif _phi2 {\n_param1 = _shift;\nlet _e5 = layeredEmissive((&_param1));\nreturn _e5;\n}\n_phi3 = WORLD_UVS;","let _e6 = triplanar();\n_phi3 = _e6;","if _phi3 {\n_param2 = (*_at)[2u];\n_param3 = _shift;\nlet _e7 = triplanarEmissive((&_param2), (&_param3));\nreturn _e7;\n}","let _e8 = ((*_at).xy + _shift);\n_param4 = vec3<f32>(_e8.x, _e8.y, (*_at)[2u]);\n_param5 = vec2<f32>(1f, 1f);\nlet _e9 = emissiveRead((&_param4), (&_param5));\nreturn _e9.xyz;\n}","fn hairShade(_shadow: ptr<function, f32>) -> vec3<f32> {\nvar _hue: vec3<f32>;\n_hue = (mAlbedo / vec3(max(dot(mAlbedo, vec3<f32>(0.2126f, 0.7152f, 0.0722f)), 0.0001f)));","return (pow(max(_hue, vec3<f32>(0.0001f, 0.0001f, 0.0001f)), vec3((1f - (*_shadow)))) * (*_shadow));\n}","fn hairAround(_light: ptr<function, vec3<f32>>) -> vec3<f32> {","var _param: f32;\nlet _e = hAround;\n_param = (mMap[2u] * vSkyDirect_1);\nlet _e1 = hairShade((&_param));\nreturn ((_e * _e1) * (*_light));\n}","fn modelIrradiance(_irradiance: ptr<function, vec3<f32>>) -> vec3<f32> {","var _param: vec3<f32>;","if MODEL_HAIR {","_param = (*_irradiance);\nlet _e = hairAround((&_param));\nreturn _e;","if SKIN_SCREEN {","return vec3<f32>(0f, 0f, 0f);","if MODEL_FINISH {","return (((mAlbedo * ((1f - mMetal) * fUnder)) + fSheenAround) * (*_irradiance));","return ((mAlbedo * (*_irradiance)) * (1f - mMetal));\n}","fn driftLightFacing(_light: ptr<function, vec4<f32>>, _toward: ptr<function, vec4<f32>>, _n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _arriving: vec3<f32>;\nvar _from_: vec3<f32>;\nvar _facing: f32;\n_arriving = ((*_light).xyz / vec3((*_light)[3u]));\n_from_ = ((*_toward).xyz / vec3((*_light)[3u]));\n_facing = (max(dot((*_n), _from_), 0f) + ((1f - min(length(_from_), 1f)) * 0.25f));\nreturn (_arriving * _facing);\n}","fn driftLightDense(_world: ptr<function, vec3<f32>>, _n: ptr<function, vec3<f32>>, _spacing: ptr<function, f32>) -> vec3<f32> {\nvar _size: vec3<i32>;\nvar _dims: vec3<f32>;\nvar _at: vec3<f32>;\nvar _uvw: vec3<f32>;\nvar _light: vec4<f32>;\nvar _toward: vec4<f32>;\nvar _param: vec4<f32>;\nvar _param1: vec4<f32>;\nvar _param2: vec3<f32>;\nvar _phi: bool;\n_size = vec3<i32>(textureDimensions(uDriftLightAtlas_t, 0i));\n_dims = vec3<f32>(f32(_size[0u]), f32((_size[1u] / 2i)), f32(_size[2u]));\n_at = ((((*_world) + ((*_n) * (0.5f * (*_spacing)))) - unnamed_2.uDriftLightOrigin.xyz) / vec3((*_spacing)));\nlet _e = any((_at < vec3<f32>(0f, 0f, 0f)));\n_phi = _e;\nif !(_e) {\n_phi = any((_at > (_dims - vec3(1f))));\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_uvw = ((_at + vec3(0.5f)) / vec3<f32>(_dims[0u], (_dims[1u] * 2f), _dims[2u]));\n_light = textureSampleLevel(uDriftLightAtlas_t, uDriftLightAtlas_s, _uvw, 0f);\nif (_light[3u] < 0.001f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_toward = textureSampleLevel(uDriftLightAtlas_t, uDriftLightAtlas_s, (_uvw + vec3<f32>(0f, 0.5f, 0f)), 0f);\n_param = _light;\n_param1 = _toward;\n_param2 = (*_n);\nlet _e1 = driftLightFacing((&_param), (&_param1), (&_param2));\nreturn _e1;\n}","fn driftLightIrradiance(_world: ptr<function, vec3<f32>>, _n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _spacing: f32;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: f32;","var _at: vec3<f32>;\nvar _cell: vec3<i32>;\nvar _id: u32;\nvar _size: vec3<i32>;\nvar _brick: i32;\nvar _across: i32;\nvar _down: i32;\nvar _corner: vec3<f32>;\nvar _texel: vec3<f32>;","var _inside: vec3<f32>;\nvar _light: vec4<f32>;\nvar _toward: vec4<f32>;\nvar _param3: vec4<f32>;\nvar _param4: vec4<f32>;\nvar _param5: vec3<f32>;\nvar _phi: bool;\n_spacing = unnamed_2.uDriftLightOrigin[3u];\nif (_spacing < 0f) {","let _e = _spacing;\n_param = (*_world);\n_param1 = (*_n);\n_param2 = -(_e);\nlet _e1 = driftLightDense((&_param), (&_param1), (&_param2));\nreturn _e1;\n}\n_at = ((((*_world) + ((*_n) * (0.5f * _spacing))) - unnamed_2.uDriftLightOrigin.xyz) / vec3((3f * _spacing)));\n_cell = vec3<i32>(floor(_at));\nlet _e2 = any((_cell < vec3<i32>(0i, 0i, 0i)));\n_phi = _e2;\nif !(_e2) {\n_phi = any((_cell >= vec3<i32>(textureDimensions(uDriftLightIndex_t, 0i))));\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_id = textureLoad(uDriftLightIndex_t, _cell, 0i).x;\nif (_id == 0u) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_size = vec3<i32>(textureDimensions(uDriftLightAtlas_t, 0i));\n_brick = (bitcast<i32>(_id) - 1i);\n_across = (_size[0u] / 8i);\n_down = (_size[1u] / 4i);\nlet _e3 = _brick;\nlet _e4 = _across;\nlet _e5 = (_brick / _across);\nlet _e6 = _down;\n_corner = vec3<f32>(f32(((_e3 - (i32(floor((f32(_e3) / f32(_e4)))) * _e4)) * 8i)), f32(((_e5 - (i32(floor((f32(_e5) / f32(_e6)))) * _e6)) * 4i)), f32(((_brick / (_across * _down)) * 4i)));\n_texel = (vec3(1f) / vec3<f32>(_size));\n_inside = (((_at - vec3<f32>(_cell)) * 3f) + vec3(0.5f));\n_light = textureSampleLevel(uDriftLightAtlas_t, uDriftLightAtlas_s, ((_corner + _inside) * _texel), 0f);\nif (_light[3u] < 0.001f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_toward = textureSampleLevel(uDriftLightAtlas_t, uDriftLightAtlas_s, (((_corner + vec3<f32>(4f, 0f, 0f)) + _inside) * _texel), 0f);\n_param3 = _light;\n_param4 = _toward;\n_param5 = (*_n);\nlet _e7 = driftLightFacing((&_param3), (&_param4), (&_param5));","return _e7;\n}","fn sphereLobe(_ndh: ptr<function, f32>, _roughness: ptr<function, f32>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) -> f32 {\nvar _a: f32;\nvar _widened: f32;\nvar _energy: f32;\nvar _w2_: f32;\nvar _d: f32;\n_a = max(((*_roughness) * (*_roughness)), 0.01f);\n_widened = clamp((_a + ((*_sourceRadius) / max((2f * (*_dist)), 0.001f))), _a, 1f);\n_energy = ((_a / _widened) * (_a / _widened));\n_w2_ = (_widened * _widened);\n_d = ((((*_ndh) * (*_ndh)) * (_w2_ - 1f)) + 1f);\nreturn ((_energy * (_w2_ * _w2_)) / max((_d * _d), 0.00000001f));\n}","fn hairUnder() {\nvar _param: f32;\nmSpecular = (mSpecular * vSkyDirect_1);\n_param = vSkyDirect_1;\nlet _e = hairShade((&_param));\nmDiffuse = (mDiffuse * _e);\nreturn;\n}","fn reliefDepth(_at: ptr<function, vec2<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>) -> f32 {\nvar _texel: vec4<f32>;\nif ((i32((unnamed_1.uReliefMap[0i][1u])) & 1i) != 0i) {\nlet _e = (*_at);\nlet _e1 = vec3<f32>(_e.x, _e.y, rLayer);\n_texel = textureSampleGrad(uNormalMap_t, uNormalMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (*_dx), (*_dy));\n} else {\nlet _e2 = (*_at);\nlet _e3 = vec3<f32>(_e2.x, _e2.y, rLayer);\n_texel = textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), (*_dx), (*_dy));\n}\nreturn (1f - dot(_texel, rChannel));\n}","fn reliefShade(_l: ptr<function, vec3<f32>>) -> f32 {\nvar _rise: f32;\nvar _steps: f32;\nvar _flatness: f32;\nvar _run: f32;\nvar _way: vec2<f32>;\nvar _soft: f32;\nvar _over: f32;\nvar _i: i32;\nvar _gone: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;","_rise = dot(rOut, (*_l));\nif ((rDeep <= 0.02f) || (_rise <= 0f)) {\nreturn 1f;\n}\n_steps = abs((unnamed_1.uReliefMap[0i][3u]));","_flatness = sqrt(max((1f - (_rise * _rise)), 0f));\n_run = (min((1f / max(_rise, 0.001f)), ((unnamed_1.uReliefMap[1i][0u]) / max(_flatness, 0.001f))) * rMetres);\n_way = (vec2<f32>(dot(rU, (*_l)), dot(rV, (*_l))) * (_run * rDeep));\n_soft = ((1.2f * rDeep) / (_steps + 1f));\n_over = 0f;\n_i = 0i;\nloop {\nif (_i < 21i) {","if (f32(_i) >= _steps) {\nbreak;\n}\n_gone = ((f32(_i) + 1f) / (_steps + 1f));\nlet _e = _over;\nlet _e1 = rDeep;\nlet _e2 = _gone;\n_param = (rAt + (_way * _gone));\n_param1 = rDx;","_param2 = rDy;\nlet _e3 = reliefDepth((&_param), (&_param1), (&_param2));\n_over = max(_e, ((_e1 * (1f - _e2)) - _e3));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (1f - smoothstep(0f, _soft, _over));","fn reliefLampShade(_l: ptr<function, vec3<f32>>) -> f32 {\nvar _local: f32;\nvar _param: vec3<f32>;\nvar _phi: bool;\nlet _e = relieved();\n_phi = _e;\nif _e {\n_phi = ((unnamed_1.uReliefMap[0i][3u]) < 0f);\n}\nif _phi {\n_param = (*_l);\nlet _e1 = reliefShade((&_param));\n_local = _e1;\n} else {\n_local = 1f;\n}\nreturn _local;\n}","fn clothLobe(_ndh: ptr<function, f32>, _ndl: ptr<function, f32>, _ndv: ptr<function, f32>, _roughness: ptr<function, f32>) -> f32 {\nvar _r: f32;\nvar _inverse: f32;\nvar _sine: f32;\n_r = max((*_roughness), 0.07f);\n_inverse = (1f / (_r * _r));","_sine = sqrt(max((1f - ((*_ndh) * (*_ndh))), 0f));\nreturn (((0.5f * (2f + _inverse)) * pow(_sine, _inverse)) * min((0.25f / max((((*_ndl) + (*_ndv)) - ((*_ndl) * (*_ndv))), 0.0001f)), 1f));\n}","fn finishSheen(_l: ptr<function, vec3<f32>>, _share: ptr<function, f32>) -> vec3<f32> {\nvar _ndl: f32;\nvar _ndh: f32;\nvar _ndv: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\n_ndl = max(dot(mNormal, (*_l)), (*_share));\n_ndh = max(dot(mNormal, normalize(((*_l) + mToEye))), 0f);\n_ndv = max(dot(mNormal, mToEye), 0f);","let _e = fSheen;\n_param = _ndh;\n_param1 = _ndl;\n_param2 = _ndv;","_param3 = fSheenRoughness;\nlet _e1 = clothLobe((&_param), (&_param1), (&_param2), (&_param3));\nreturn (_e * ((_e1 * (*_share)) * fPastCoat));\n}","fn envBrdfApprox(_ndv: ptr<function, f32>, _roughness: ptr<function, f32>) -> vec2<f32> {\nvar _r: vec4<f32>;\nvar _a004_: f32;\n_r = ((vec4<f32>(-1f, -0.0275f, -0.572f, 0.022f) * (*_roughness)) + vec4<f32>(1f, 0.0425f, 1.04f, -0.04f));\n_a004_ = ((min((_r[0u] * _r[0u]), exp2((-9.28f * (*_ndv)))) * _r[0u]) + _r[1u]);\nreturn ((vec2<f32>(-1.04f, 1.04f) * _a004_) + _r.zw);\n}","fn quadFormFactor(_n: ptr<function, vec3<f32>>, _p: ptr<function, vec3<f32>>, _c0_: ptr<function, vec3<f32>>, _c1_: ptr<function, vec3<f32>>, _c2_: ptr<function, vec3<f32>>, _c3_: ptr<function, vec3<f32>>) -> f32 {\nvar _v0_: vec3<f32>;\nvar _v1_: vec3<f32>;\nvar _v2_: vec3<f32>;\nvar _v3_: vec3<f32>;","var _d0_: f32;\nvar _d1_: f32;\nvar _d2_: f32;","var _d3_: f32;\nvar _u0_: vec3<f32>;\nvar _u1_: vec3<f32>;\nvar _u2_: vec3<f32>;\nvar _u3_: vec3<f32>;\nvar _sum: f32;\n_v0_ = ((*_c0_) - (*_p));\n_v1_ = ((*_c1_) - (*_p));\n_v2_ = ((*_c2_) - (*_p));\n_v3_ = ((*_c3_) - (*_p));\n_d0_ = dot(_v0_, (*_n));\n_d1_ = dot(_v1_, (*_n));\n_d2_ = dot(_v2_, (*_n));\n_d3_ = dot(_v3_, (*_n));\nif ((((_d0_ < 0f) && (_d1_ < 0f)) && (_d2_ < 0f)) && (_d3_ < 0f)) {\nreturn 0f;","}\n_v0_ = (_v0_ - ((*_n) * min(_d0_, 0f)));\n_v1_ = (_v1_ - ((*_n) * min(_d1_, 0f)));\n_v2_ = (_v2_ - ((*_n) * min(_d2_, 0f)));\n_v3_ = (_v3_ - ((*_n) * min(_d3_, 0f)));\n_u0_ = normalize(_v0_);\n_u1_ = normalize(_v1_);\n_u2_ = normalize(_v2_);","_u3_ = normalize(_v3_);\n_sum = 0f;\n_sum = (_sum + (acos(clamp(dot(_u0_, _u1_), -1f, 1f)) * dot(normalize(cross(_u0_, _u1_)), (*_n))));\n_sum = (_sum + (acos(clamp(dot(_u1_, _u2_), -1f, 1f)) * dot(normalize(cross(_u1_, _u2_)), (*_n))));\n_sum = (_sum + (acos(clamp(dot(_u2_, _u3_), -1f, 1f)) * dot(normalize(cross(_u2_, _u3_)), (*_n))));\n_sum = (_sum + (acos(clamp(dot(_u3_, _u0_), -1f, 1f)) * dot(normalize(cross(_u3_, _u0_)), (*_n))));\nreturn (_sum / 6.2831855f);\n}","fn quadCoverage(_n: ptr<function, vec3<f32>>, _p: ptr<function, vec3<f32>>, _toEye: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _c0: ptr<function, vec3<f32>>, _c1: ptr<function, vec3<f32>>, _c2: ptr<function, vec3<f32>>, _c3: ptr<function, vec3<f32>>) -> f32 {\nvar _alpha: f32;\nvar _lean: f32;\nvar _axis: vec3<f32>;\nvar _across: vec3<f32>;\nvar _helper: vec3<f32>;\nvar _tangent: vec3<f32>;\nvar _bitangent: vec3<f32>;\nvar _inverseScale: f32;\nvar _d0: vec3<f32>;\nvar _d1: vec3<f32>;\nvar _d2: vec3<f32>;","var _d3: vec3<f32>;\nvar _l0_: vec3<f32>;\nvar _l1_: vec3<f32>;\nvar _l2_: vec3<f32>;\nvar _l3_: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\n_alpha = clamp(((*_roughness) * (*_roughness)), 0.001f, 1f);\n_lean = ((1f - _alpha) * (sqrt((1f - _alpha)) + _alpha));\n_axis = normalize(mix((*_n), reflect(-((*_toEye)), (*_n)), vec3(_lean)));\n_across = cross((*_n), _axis);\n_helper = mix(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3(step(0.9f, abs(_axis[0u]))));\n_tangent = normalize(mix(cross(_helper, _axis), _across, vec3(step(0.0001f, length(_across)))));\n_bitangent = cross(_axis, _tangent);\n_inverseScale = (1f / max((_alpha * (1.15f + (0.85f * (1f - _alpha)))), 0.0001f));\n_d0 = ((*_c0) - (*_p));\n_d1 = ((*_c1) - (*_p));\n_d2 = ((*_c2) - (*_p));\n_d3 = ((*_c3) - (*_p));\n_l0_ = vec3<f32>((dot(_d0, _tangent) * _inverseScale), (dot(_d0, _bitangent) * _inverseScale), dot(_d0, _axis));\n_l1_ = vec3<f32>((dot(_d1, _tangent) * _inverseScale), (dot(_d1, _bitangent) * _inverseScale), dot(_d1, _axis));\n_l2_ = vec3<f32>((dot(_d2, _tangent) * _inverseScale), (dot(_d2, _bitangent) * _inverseScale), dot(_d2, _axis));\n_l3_ = vec3<f32>((dot(_d3, _tangent) * _inverseScale), (dot(_d3, _bitangent) * _inverseScale), dot(_d3, _axis));\n_param = vec3<f32>(0f, 0f, 1f);\n_param1 = vec3<f32>(0f, 0f, 0f);\n_param2 = _l0_;\n_param3 = _l1_;\n_param4 = _l2_;\n_param5 = _l3_;\nlet _e = quadFormFactor((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\nreturn abs(_e);\n}","fn finishRectangle(_centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _form: ptr<function, f32>) -> vec3<f32> {\nvar _l: vec3<f32>;\nvar _x: vec3<f32>;\nvar _y: vec3<f32>;\nvar _seen: f32;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: f32;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;","var _dfg: vec2<f32>;\nvar _param8: f32;\nvar _param9: f32;\nvar _coat: f32;\nvar _param10: vec3<f32>;\nvar _param11: f32;","_l = normalize(((*_centre) - vWorldPos_1));\n_x = ((*_right) * (*_halfSize)[0u]);\n_y = ((*_up) * (*_halfSize)[1u]);\nlet _e = (*_centre);\nlet _e1 = _x;\nlet _e2 = _y;\nlet _e3 = (*_centre);\nlet _e4 = _x;\nlet _e5 = _y;\nlet _e6 = (*_centre);\nlet _e7 = _x;\nlet _e8 = _y;","let _e9 = (*_centre);\nlet _e10 = _x;","let _e11 = _y;\n_param = fCoatNormal;\n_param1 = vWorldPos_1;\n_param2 = mToEye;","_param3 = fCoatRoughness;\n_param4 = ((_e - _e1) + _e2);\n_param5 = ((_e3 + _e4) + _e5);\n_param6 = ((_e6 + _e7) - _e8);\n_param7 = ((_e9 - _e10) - _e11);\nlet _e12 = quadCoverage((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\n_seen = _e12;\n_param8 = max(dot(fCoatNormal, mToEye), 0f);\n_param9 = fCoatRoughness;\nlet _e13 = envBrdfApprox((&_param8), (&_param9));\n_dfg = _e13;\n_coat = ((fCoat * ((0.04f * _dfg[0u]) + _dfg[1u])) * _seen);\nlet _e14 = _coat;\n_param10 = _l;\n_param11 = (*_form);\nlet _e15 = finishSheen((&_param10), (&_param11));\nreturn (vec3(_e14) + _e15);\n}","fn modelRectangle(_centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _form: ptr<function, f32>) -> vec3<f32> {","var _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: f32;","_param = (*_centre);\n_param1 = (*_right);","_param2 = (*_up);\n_param3 = (*_halfSize);\n_param4 = (*_form);\nlet _e = finishRectangle((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\nreturn _e;","return vec3<f32>(0f, 0f, 0f);\n}","fn modelUnder() -> f32 {","return fUnder;","return 1f;\n}","fn physicalSpecular() -> bool {","if PHYSICAL_SPECULAR {","return false;","if MODEL_EYE {","return ((unnamed_1.uModelParams[1i][2u]) > 0.5f);","fn highlightTint(_specColor: ptr<function, vec3<f32>>, _voh: ptr<function, f32>, _metal: ptr<function, f32>) -> vec3<f32> {\nvar _edge: f32;\nvar _reflects: bool;","var _local: f32;\n_edge = pow((1f - (*_voh)), 5f);\n_reflects = (max(max((*_specColor)[0u], (*_specColor)[1u]), (*_specColor)[2u]) > 0f);\nlet _e = (*_specColor);\nlet _e1 = physicalSpecular();\nif (_e1 && _reflects) {\n_local = _edge;\n} else {\n_local = (_edge * (*_metal));\n}\nreturn mix(_e, vec3<f32>(1f, 1f, 1f), vec3(_local));\n}","fn specularLobe(_ndh: ptr<function, f32>, _roughness: ptr<function, f32>) -> f32 {\nvar _a: f32;\nvar _a2_: f32;\nvar _d: f32;\n_a = max(((*_roughness) * (*_roughness)), 0.01f);\n_a2_ = (_a * _a);\n_d = ((((*_ndh) * (*_ndh)) * (_a2_ - 1f)) + 1f);\nreturn ((_a2_ * _a2_) / max((_d * _d), 0.00000001f));\n}","fn smithMasking(_ndl: ptr<function, f32>, _ndv: ptr<function, f32>, _alpha: ptr<function, f32>) -> f32 {\nvar _a2: f32;\n_a2 = ((*_alpha) * (*_alpha));\nreturn (0.5f / max((((*_ndl) * sqrt(((((*_ndv) * (*_ndv)) * (1f - _a2)) + _a2))) + ((*_ndv) * sqrt(((((*_ndl) * (*_ndl)) * (1f - _a2)) + _a2)))), 0.00001f));\n}","fn ggxLobe(_ndh: ptr<function, f32>, _alpha: ptr<function, f32>) -> f32 {\nvar _a2: f32;\nvar _d: f32;\n_a2 = ((*_alpha) * (*_alpha));\n_d = ((((*_ndh) * (*_ndh)) * (_a2 - 1f)) + 1f);","return (_a2 / ((3.1415927f * _d) * _d));\n}","fn physicalLobe(_ndh: ptr<function, f32>, _ndl: ptr<function, f32>, _ndv: ptr<function, f32>, _roughness: ptr<function, f32>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) -> f32 {\nvar _grow: f32;\nvar _alpha: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_alpha = min((max(((*_roughness) * (*_roughness)), 0.01f) + _grow), 1f);\n_param = (*_ndh);\n_param1 = _alpha;\nlet _e = ggxLobe((&_param), (&_param1));\nlet _e1 = (*_ndv);\n_param2 = (*_ndl);\n_param3 = max(_e1, 0.0001f);\n_param4 = _alpha;\nlet _e2 = smithMasking((&_param2), (&_param3), (&_param4));\nreturn (((3.1415927f * _e) * _e2) * (*_ndl));\n}","fn standardLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _ndl: f32;\nvar _h: vec3<f32>;\nvar _ndh: f32;\nvar _lobe: f32;\nvar _local: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _local1: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;","var _tint: vec3<f32>;\nvar _param12: vec3<f32>;\nvar _param13: f32;\nvar _param14: f32;\nvar _local2: vec3<f32>;\n_ndl = max(dot(mNormal, (*_l)), 0f);\n_h = normalize(((*_l) + mToEye));\n_ndh = max(dot(mNormal, _h), 0f);\nlet _e = physicalSpecular();\nif _e {\nlet _e1 = mNormal;\nlet _e2 = mToEye;\n_param = _ndh;\n_param1 = _ndl;\n_param2 = dot(_e1, _e2);\n_param3 = mRoughness;\n_param4 = (*_sourceRadius);\n_param5 = (*_dist);\nlet _e3 = physicalLobe((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5));","_local = _e3;\n} else {\nif ((*_sourceRadius) > 0f) {\n_param6 = _ndh;\n_param7 = mRoughness;\n_param8 = (*_sourceRadius);\n_param9 = (*_dist);\nlet _e4 = sphereLobe((&_param6), (&_param7), (&_param8), (&_param9));\n_local1 = _e4;\n} else {\n_param10 = _ndh;\n_param11 = mRoughness;\nlet _e5 = specularLobe((&_param10), (&_param11));","_local1 = _e5;\n}\n_local = _local1;\n}\n_lobe = _local;","let _e6 = mToEye;\nlet _e7 = _h;","_param12 = mSpecColor;\n_param13 = max(dot(_e6, _e7), 0f);\n_param14 = mMetal;\nlet _e8 = highlightTint((&_param12), (&_param13), (&_param14));\n_tint = _e8;\nmDiffuse = ((mAlbedo * _ndl) * (1f - mMetal));\nif (_ndl > 0f) {\n_local2 = (_tint * _lobe);\n} else {\n_local2 = vec3<f32>(0f, 0f, 0f);\n}\nmSpecular = _local2;\nreturn;\n}","fn coatFresnel(_cosine: ptr<function, f32>) -> f32 {\nreturn (0.04f + (0.96f * pow((1f - (*_cosine)), 5f)));\n}","fn finishLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _h: vec3<f32>;\nvar _coat: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: vec3<f32>;\nvar _param11: f32;","_param = (*_l);\n_param1 = (*_sourceRadius);\n_param2 = (*_dist);\nstandardLight((&_param), (&_param1), (&_param2));","_h = normalize(((*_l) + mToEye));\nlet _e = fCoat;\n_param3 = max(dot(mToEye, _h), 0f);\nlet _e1 = coatFresnel((&_param3));","let _e2 = fCoatNormal;\nlet _e3 = (*_l);\nlet _e4 = fCoatNormal;\nlet _e5 = mToEye;\n_param4 = max(dot(fCoatNormal, _h), 0f);\n_param5 = max(dot(_e2, _e3), 0f);","_param6 = dot(_e4, _e5);\n_param7 = fCoatRoughness;\n_param8 = (*_sourceRadius);\n_param9 = (*_dist);\nlet _e6 = physicalLobe((&_param4), (&_param5), (&_param6), (&_param7), (&_param8), (&_param9));\n_coat = ((_e * _e1) * _e6);\nlet _e7 = _coat;\nlet _e8 = mNormal;\nlet _e9 = (*_l);\n_param10 = (*_l);\n_param11 = max(dot(_e8, _e9), 0f);\nlet _e10 = finishSheen((&_param10), (&_param11));\nmOver = (vec3(_e7) + _e10);\nmDiffuse = (mDiffuse * fUnder);\nmSpecular = ((mSpecular * fUnder) + mOver);\nreturn;\n}","fn eyeLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _axis: vec3<f32>;\nvar _irisNormal: vec3<f32>;\nvar _lit: vec3<f32>;\nvar _ndl: f32;\nvar _h: vec3<f32>;\nvar _ndh: f32;\nvar _ndv: f32;\nvar _grow: f32;\nvar _alpha: f32;\nvar _f: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\n_axis = unnamed_1.uModelParams[1i].xyz;\n_irisNormal = normalize(((_axis * (2f * dot(mNormal, _axis))) - mNormal));\n_lit = normalize(mix(mNormal, _irisNormal, vec3(eIris)));\nmDiffuse = ((mAlbedo * max(dot(_lit, (*_l)), 0f)) * (1f - mMetal));\n_ndl = max(dot(mNormal, (*_l)), 0f);\n_h = normalize(((*_l) + mToEye));\n_ndh = max(dot(mNormal, _h), 0f);\n_ndv = max(dot(mNormal, mToEye), 0.0001f);\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_alpha = min((max((mRoughness * mRoughness), 0.01f) + _grow), 1f);\n_f = (0.020688685f + (0.9793113f * pow((1f - max(dot(mToEye, _h), 0f)), 5f)));\nlet _e = _f;\n_param = _ndl;\n_param1 = _ndv;\n_param2 = _alpha;\nlet _e1 = smithMasking((&_param), (&_param1), (&_param2));\n_param3 = _ndh;\n_param4 = _alpha;\nlet _e2 = ggxLobe((&_param3), (&_param4));","mSpecular = vec3(((((3.1415927f * _e) * _e1) * _e2) * _ndl));\nreturn;\n}","fn skinLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _c: f32;\nvar _ring: vec3<f32>;\nvar _through: vec3<f32>;\nvar _ndl: f32;\nvar _h: vec3<f32>;\nvar _ndh: f32;\nvar _ndv: f32;\nvar _grow: f32;\nvar _alpha: f32;\nvar _oil: f32;\nvar _f: f32;\nvar _masking: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _lobe: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\n_c = dot(mNormal, (*_l));\n_ring = ((((sKappa * _c) + (sSpread * sqrt((vec3((_c * _c)) + sSoften2_)))) + sFloor) * 0.5f);\n_through = ((exp((vec3(-(sThickness)) / sDistance)) * (unnamed_1.uModelParams[1i][0u])) * max(-(_c), 0f));\nsFront = ((mAlbedo * _ring) * (1f - mMetal));\nsThrough = ((mAlbedo * _through) * (1f - mMetal));\nmDiffuse = (sFront + sThrough);\n_ndl = max(_c, 0f);\n_h = normalize(((*_l) + mToEye));\n_ndh = max(dot(mNormal, _h), 0f);\n_ndv = max(dot(mNormal, mToEye), 0.0001f);\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_alpha = min((max((mRoughness * mRoughness), 0.01f) + _grow), 1f);\n_oil = min((max(((0.36f * mRoughness) * mRoughness), 0.01f) + _grow), 1f);\n_f = (0.027777778f + (0.9722222f * pow((1f - max(dot(mToEye, _h), 0f)), 5f)));\n_param = _ndl;\n_param1 = _ndv;\n_param2 = _alpha;\nlet _e = smithMasking((&_param), (&_param1), (&_param2));\n_masking = _e;","_param3 = _ndh;\n_param4 = _alpha;\nlet _e1 = ggxLobe((&_param3), (&_param4));\n_param5 = _ndh;\n_param6 = _oil;","let _e2 = ggxLobe((&_param5), (&_param6));","_lobe = ((0.85f * _e1) + (0.15f * _e2));\nmSpecular = vec3(((((3.1415927f * _f) * _masking) * _lobe) * _ndl));","mDiffuse = vec3<f32>(0f, 0f, 0f);","mSpecular = vec3<f32>(0f, 0f, 0f);","return;\n}","fn hairAcross() -> vec3<f32> {\nvar _across: vec3<f32>;\nvar _length2_: f32;\nvar _local: vec3<f32>;\n_across = (mToEye - (mTangent * dot(mTangent, mToEye)));\n_length2_ = dot(_across, _across);\nif (_length2_ > 0.00000001f) {\n_local = (_across * inverseSqrt(_length2_));\n} else {\n_local = mNormal;\n}\nreturn _local;\n}","fn hairFresnel(_cosine: ptr<function, f32>) -> f32 {\nvar _c: f32;\n_c = (1f - clamp((*_cosine), 0f, 1f));\nreturn (0.04652057f + (((((0.9534794f * _c) * _c) * _c) * _c) * _c));\n}","fn hairLongitudinal(_beta: ptr<function, f32>, _x: ptr<function, f32>) -> f32 {\nreturn (exp((((-0.5f * (*_x)) * (*_x)) / ((*_beta) * (*_beta)))) / (2.5066283f * (*_beta)));\n}","fn hairLobes(_l: ptr<function, vec3<f32>>, _grow: ptr<function, f32>, _backlit: ptr<function, f32>) {\nvar _t: vec3<f32>;\nvar _sinI: f32;\nvar _sinO: f32;\nvar _cosD: f32;\nvar _lp: vec3<f32>;\nvar _vp: vec3<f32>;\nvar _cosPhi: f32;\nvar _cosHalfPhi: f32;\nvar _beta: f32;\nvar _x: f32;\nvar _r: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _a: f32;\nvar _h: f32;\nvar _fTT: f32;\nvar _param3: f32;\nvar _tt: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _ttPower: f32;\nvar _fTRT: f32;\nvar _param6: f32;\nvar _trt: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _fibre: vec3<f32>;","var _wrapped: f32;\n_t = mTangent;","_sinI = clamp(dot(_t, (*_l)), -1f, 1f);\n_sinO = clamp(dot(_t, mToEye), -1f, 1f);","_cosD = max(cos((0.5f * abs((asin(_sinO) - asin(_sinI))))), 0.001f);\n_lp = ((*_l) - (_t * _sinI));","_vp = (mToEye - (_t * _sinO));\n_cosPhi = (dot(_lp, _vp) * inverseSqrt(((dot(_lp, _lp) * dot(_vp, _vp)) + 0.0001f)));","_cosHalfPhi = sqrt(clamp((0.5f + (0.5f * _cosPhi)), 0f, 1f));\n_beta = max((mRoughness * mRoughness), 0.05f);\n_x = (_sinI + _sinO);\nlet _e = _x;\nlet _e1 = hShift;\n_param = (_beta + (*_grow));\n_param1 = (_e + (2f * _e1));\nlet _e2 = hairLongitudinal((&_param), (&_param1));\nlet _e3 = _cosHalfPhi;\n_param2 = sqrt(clamp((0.5f + (0.5f * dot((*_l), mToEye))), 0f, 1f));\nlet _e4 = hairFresnel((&_param2));\n_r = ((((_e2 * 0.25f) * _e3) * _e4) * hSpecular);\n_a = (1f / ((1.19f / _cosD) + (0.36f * _cosD)));\n_h = (_cosHalfPhi * (1f + (_a * (0.6f - (0.8f * _cosPhi)))));\n_param3 = (_cosD * sqrt(clamp((1f - (_h * _h)), 0f, 1f)));\nlet _e5 = hairFresnel((&_param3));\n_fTT = _e5;\nlet _e6 = _x;\nlet _e7 = hShift;\n_param4 = ((0.5f * _beta) + (*_grow));\n_param5 = (_e6 - _e7);\nlet _e8 = hairLongitudinal((&_param4), (&_param5));","_tt = ((((_e8 * exp(((-3.65f * _cosPhi) - 3.98f))) * (1f - _fTT)) * (1f - _fTT)) * (*_backlit));\n_ttPower = ((0.5f * sqrt(clamp((1f - (((_h * _h) * _a) * _a)), 0f, 1f))) / _cosD);\n_param6 = (0.5f * _cosD);\nlet _e9 = hairFresnel((&_param6));\n_fTRT = _e9;\nlet _e10 = _x;","let _e11 = hShift;\n_param7 = ((2f * _beta) + (*_grow));\n_param8 = (_e10 - (3f * _e11));\nlet _e12 = hairLongitudinal((&_param7), (&_param8));\n_trt = ((((_e12 * exp(((17f * _cosPhi) - 16.78f))) * (1f - _fTRT)) * (1f - _fTRT)) * _fTRT);\n_fibre = max(mAlbedo, vec3<f32>(0.0001f, 0.0001f, 0.0001f));\nmSpecular = (((vec3(_r) + (pow(_fibre, vec3(_ttPower)) * _tt)) + (pow(_fibre, vec3((0.8f / _cosD))) * _trt)) * 3.1415927f);\nlet _e13 = hairAcross();\n_wrapped = clamp(((dot(_e13, (*_l)) + 1f) * 0.25f), 0f, 1f);\nmDiffuse = ((sqrt(mAlbedo) * (unnamed_1.uModelParams[0i][1u])) * mix(_wrapped, (1f - abs(_sinI)), 0.33f));","fn hairLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","let _e = (*_sourceRadius);\nlet _e1 = (*_dist);\n_param = (*_l);\n_param1 = (_e / max((2f * _e1), 0.001f));\n_param2 = (unnamed_1.uModelParams[0i][2u]);\nhairLobes((&_param), (&_param1), (&_param2));\nreturn;\n}","fn anisotropicLift(_along: ptr<function, f32>, _across: ptr<function, f32>, _d: ptr<function, f32>) -> f32 {\nvar _distribution: f32;\nif (aLift <= 0f) {\nreturn 1f;\n}\n_distribution = (1f / max(((((3.1415927f * (*_along)) * (*_across)) * (*_d)) * (*_d)), 0.00000001f));\nreturn (1f + (aLift * min((3f / _distribution), sqrt(_distribution))));\n}","fn anisotropicLobe(_h: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) -> f32 {\nvar _alpha: f32;\nvar _alongWidth: f32;\nvar _grow: f32;\nvar _alongWide: f32;\nvar _acrossWide: f32;\nvar _energy: f32;\nvar _x: f32;\nvar _y: f32;\nvar _z: f32;\nvar _d: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","_alpha = max((mRoughness * mRoughness), 0.01f);\n_alongWidth = (_alpha + (((1f - _alpha) * aStrength) * aStrength));\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_alongWide = clamp((_alongWidth + _grow), _alongWidth, 1f);\n_acrossWide = clamp((_alpha + _grow), _alpha, 1f);\n_energy = ((_alongWidth / _alongWide) * (_alpha / _acrossWide));\n_x = (dot(aAlong, (*_h)) / _alongWide);\n_y = (dot(aAcross, (*_h)) / _acrossWide);\n_z = dot(mNormal, (*_h));\n_d = (((_x * _x) + (_y * _y)) + (_z * _z));\nlet _e = _energy;\nlet _e1 = _d;\nlet _e2 = _d;\n_param = _alongWide;\n_param1 = _acrossWide;\n_param2 = _d;\nlet _e3 = anisotropicLift((&_param), (&_param1), (&_param2));","return ((_e / max((_e1 * _e2), 0.00000001f)) * _e3);","fn anisotropicPhysical(_l: ptr<function, vec3<f32>>, _h: ptr<function, vec3<f32>>, _ndl: ptr<function, f32>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) -> f32 {\nvar _alpha: f32;\nvar _alongWidth: f32;\nvar _grow: f32;\nvar _along: f32;\nvar _across: f32;","var _x: f32;\nvar _y: f32;\nvar _z: f32;\nvar _d: f32;\nvar _distribution: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _ndv: f32;\nvar _viewed: f32;\nvar _lit: f32;\n_alpha = max((mRoughness * mRoughness), 0.01f);\n_alongWidth = (_alpha + (((1f - _alpha) * aStrength) * aStrength));\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_along = clamp((_alongWidth + _grow), _alongWidth, 1f);\n_across = clamp((_alpha + _grow), _alpha, 1f);\n_x = (dot(aAlong, (*_h)) / _along);","_y = (dot(aAcross, (*_h)) / _across);\n_z = dot(mNormal, (*_h));\n_d = (((_x * _x) + (_y * _y)) + (_z * _z));\nlet _e = _along;\nlet _e1 = _across;\nlet _e2 = _d;\nlet _e3 = _d;\n_param = _along;\n_param1 = _across;\n_param2 = _d;\nlet _e4 = anisotropicLift((&_param), (&_param1), (&_param2));\n_distribution = ((1f / max(((((3.1415927f * _e) * _e1) * _e2) * _e3), 0.00000001f)) * _e4);\n_ndv = max(dot(mNormal, mToEye), 0.0001f);\n_viewed = ((*_ndl) * length(vec3<f32>((_along * dot(aAlong, mToEye)), (_across * dot(aAcross, mToEye)), _ndv)));\n_lit = (_ndv * length(vec3<f32>((_along * dot(aAlong, (*_l))), (_across * dot(aAcross, (*_l))), (*_ndl))));\nreturn (((3.1415927f * _distribution) * (0.5f / max((_viewed + _lit), 0.00001f))) * (*_ndl));\n}","fn anisotropicLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _ndl: f32;\nvar _h: vec3<f32>;\nvar _tint: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _lobe: f32;\nvar _local: f32;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _local1: vec3<f32>;\n_ndl = max(dot(mNormal, (*_l)), 0f);\n_h = normalize(((*_l) + mToEye));\nlet _e = mToEye;\nlet _e1 = _h;\n_param = mSpecColor;","_param1 = max(dot(_e, _e1), 0f);","_param2 = mMetal;\nlet _e2 = highlightTint((&_param), (&_param1), (&_param2));\n_tint = _e2;\nmDiffuse = ((mAlbedo * _ndl) * (1f - mMetal));\nlet _e3 = physicalSpecular();\nif _e3 {\n_param3 = (*_l);\n_param4 = _h;\n_param5 = _ndl;\n_param6 = (*_sourceRadius);\n_param7 = (*_dist);\nlet _e4 = anisotropicPhysical((&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\n_local = _e4;\n} else {\n_param8 = _h;\n_param9 = (*_sourceRadius);\n_param10 = (*_dist);\nlet _e5 = anisotropicLobe((&_param8), (&_param9), (&_param10));\n_local = _e5;\n}\n_lobe = _local;","if (_ndl > 0f) {\n_local1 = (_tint * _lobe);\n} else {\n_local1 = vec3<f32>(0f, 0f, 0f);\n}\nmSpecular = _local1;\nreturn;\n}","fn modelLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {","var _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _param3: vec3<f32>;\nvar _param4: f32;\nvar _param5: f32;","var _param6: vec3<f32>;\nvar _param7: f32;\nvar _param8: f32;","var _param9: vec3<f32>;\nvar _param10: f32;\nvar _param11: f32;","var _param12: vec3<f32>;\nvar _param13: f32;\nvar _param14: f32;","var _param15: vec3<f32>;\nvar _param16: f32;\nvar _param17: f32;","if MODEL_ANISOTROPIC {","_param = (*_l);\n_param1 = (*_sourceRadius);\n_param2 = (*_dist);\nanisotropicLight((&_param), (&_param1), (&_param2));\nreturn;","_param3 = (*_l);\n_param4 = (*_sourceRadius);\n_param5 = (*_dist);\nhairLight((&_param3), (&_param4), (&_param5));\nreturn;","_param6 = (*_l);\n_param7 = (*_sourceRadius);\n_param8 = (*_dist);\nskinLight((&_param6), (&_param7), (&_param8));\nreturn;","_param9 = (*_l);\n_param10 = (*_sourceRadius);\n_param11 = (*_dist);\neyeLight((&_param9), (&_param10), (&_param11));\nreturn;","_param12 = (*_l);","_param13 = (*_sourceRadius);\n_param14 = (*_dist);\nfinishLight((&_param12), (&_param13), (&_param14));\nreturn;","_param15 = (*_l);\n_param16 = (*_sourceRadius);\n_param17 = (*_dist);\nstandardLight((&_param15), (&_param16), (&_param17));\nreturn;\n}","fn modelOverStandard() -> bool {","fn areaLightAdd(_centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _color: ptr<function, vec3<f32>>, _form: ptr<function, f32>, _occl: ptr<function, f32>, _glass: ptr<function, vec3<f32>>, _n: ptr<function, vec3<f32>>, _albedo: ptr<function, vec3<f32>>, _metal: ptr<function, f32>, _specColor: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _modelled: ptr<function, bool>, _lampOpen: ptr<function, vec3<f32>>, _lampShadowed: ptr<function, vec3<f32>>) {\nvar _overStandard: bool;\nvar _areaL: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _areaModel: vec3<f32>;\nvar _under: f32;\nvar _areaDiffuse: vec3<f32>;\nvar _c0: vec3<f32>;\nvar _c1: vec3<f32>;\nvar _c2: vec3<f32>;\nvar _c3: vec3<f32>;","var _toEyeArea: vec3<f32>;\nvar _coverage: f32;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: f32;\nvar _param7: vec3<f32>;","var _param8: vec3<f32>;\nvar _param9: vec3<f32>;\nvar _param10: vec3<f32>;\nvar _areaDfg: vec2<f32>;\nvar _param11: f32;","var _param12: f32;\nvar _areaSpec: vec3<f32>;","var _areaHighlight: vec3<f32>;\nvar _areaOver: vec3<f32>;\nvar _param13: vec3<f32>;\nvar _param14: vec3<f32>;","var _param15: vec3<f32>;\nvar _param16: vec2<f32>;\nvar _param17: f32;\nlet _e = modelOverStandard();\n_overStandard = _e;\nif ((*_modelled) && !(_overStandard)) {","_areaL = normalize(((*_centre) - vWorldPos_1));","_param = _areaL;\n_param1 = 0f;\n_param2 = 0f;\nmodelLight((&_param), (&_param1), (&_param2));","hairUnder();","_areaModel = (((mDiffuse * ((*_form) / max(dot((*_n), _areaL), 0.001f))) + (mSpecular * (*_form))) * (*_color));\n(*_lampOpen) = ((*_lampOpen) + _areaModel);\n(*_lampShadowed) = ((*_lampShadowed) + ((_areaModel * (*_occl)) * (*_glass)));\nreturn;\n}\nlet _e1 = modelUnder();\n_under = _e1;\n_areaDiffuse = (((((*_albedo) * (*_color)) * (*_form)) * (1f - (*_metal))) * _under);","(*_lampOpen) = ((*_lampOpen) + _areaDiffuse);\n(*_lampShadowed) = ((*_lampShadowed) + ((_areaDiffuse * (*_occl)) * (*_glass)));\nif ((surfaceSpecular > 0f) || ((*_metal) > 0f)) {\n_c0 = (((*_centre) - ((*_right) * (*_halfSize)[0u])) + ((*_up) * (*_halfSize)[1u]));\n_c1 = (((*_centre) + ((*_right) * (*_halfSize)[0u])) + ((*_up) * (*_halfSize)[1u]));\n_c2 = (((*_centre) + ((*_right) * (*_halfSize)[0u])) - ((*_up) * (*_halfSize)[1u]));\n_c3 = (((*_centre) - ((*_right) * (*_halfSize)[0u])) - ((*_up) * (*_halfSize)[1u]));\n_toEyeArea = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_param3 = (*_n);\n_param4 = vWorldPos_1;\n_param5 = _toEyeArea;\n_param6 = (*_roughness);\n_param7 = _c0;\n_param8 = _c1;\n_param9 = _c2;\n_param10 = _c3;\nlet _e2 = quadCoverage((&_param3), (&_param4), (&_param5), (&_param6), (&_param7), (&_param8), (&_param9), (&_param10));\n_coverage = _e2;\nif (_coverage > 0f) {\n_param11 = max(dot((*_n), _toEyeArea), 0f);\n_param12 = (*_roughness);\nlet _e3 = envBrdfApprox((&_param11), (&_param12));\n_areaDfg = _e3;\n_areaSpec = (((*_specColor) * _areaDfg[0u]) + vec3(_areaDfg[1u]));\n_areaHighlight = (((_areaSpec * (*_color)) * _coverage) * _under);\n(*_lampOpen) = ((*_lampOpen) + _areaHighlight);\n(*_lampShadowed) = ((*_lampShadowed) + ((_areaHighlight * (*_occl)) * (*_glass)));\n}\n}\nif _overStandard {\n_param13 = (*_centre);\n_param14 = (*_right);\n_param15 = (*_up);\n_param16 = (*_halfSize);\n_param17 = (*_form);\nlet _e4 = modelRectangle((&_param13), (&_param14), (&_param15), (&_param16), (&_param17));\n_areaOver = (_e4 * (*_color));\n(*_lampOpen) = ((*_lampOpen) + _areaOver);\n(*_lampShadowed) = ((*_lampShadowed) + ((_areaOver * (*_occl)) * (*_glass)));","}\nreturn;\n}","fn areaSignedForm(_n: ptr<function, vec3<f32>>, _centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>) -> f32 {\nvar _c0: vec3<f32>;\nvar _c1: vec3<f32>;\nvar _c2: vec3<f32>;\nvar _c3: vec3<f32>;","var _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\n_c0 = (((*_centre) - ((*_right) * (*_halfSize)[0u])) + ((*_up) * (*_halfSize)[1u]));\n_c1 = (((*_centre) + ((*_right) * (*_halfSize)[0u])) + ((*_up) * (*_halfSize)[1u]));\n_c2 = (((*_centre) + ((*_right) * (*_halfSize)[0u])) - ((*_up) * (*_halfSize)[1u]));\n_c3 = (((*_centre) - ((*_right) * (*_halfSize)[0u])) - ((*_up) * (*_halfSize)[1u]));\n_param = (*_n);\n_param1 = vWorldPos_1;\n_param2 = _c0;\n_param3 = _c1;\n_param4 = _c2;\n_param5 = _c3;\nlet _e = quadFormFactor((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\nreturn _e;\n}","fn barnDoorLimit(_p: ptr<function, f32>, _height: ptr<function, f32>, _halfSize: ptr<function, f32>, _tipOut: ptr<function, f32>, _tipUp: ptr<function, f32>) -> f32 {\nvar _tipAt: f32;\nvar _phi: bool;\n_tipAt = ((*_halfSize) + (*_tipOut));\nif ((*_height) > (*_tipUp)) {\nreturn ((((*_height) * _tipAt) - ((*_tipUp) * (*_p))) / ((*_height) - (*_tipUp)));\n}\nlet _e = ((*_p) > (*_halfSize));\n_phi = _e;\nif _e {\n_phi = (((*_height) * (*_tipOut)) < ((*_tipUp) * ((*_p) - (*_halfSize))));","}\nif _phi {\nreturn -1000000000f;\n}\nreturn 1000000000f;\n}","fn areaBarnDoors(_centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _doors: ptr<function, vec2<f32>>) -> bool {\nvar _toFragment: vec3<f32>;\nvar _height: f32;\nvar _tipOut: f32;\nvar _tipUp: f32;\nvar _p: vec2<f32>;\nvar _hi: vec2<f32>;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _lo: vec2<f32>;\nvar _param10: f32;\nvar _param11: f32;","var _param12: f32;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\nvar _param16: f32;\nvar _param17: f32;\nvar _param18: f32;\nvar _param19: f32;\nvar _phi: bool;\nif ((*_doors)[1u] <= 0f) {\nreturn true;\n}\n_toFragment = (vWorldPos_1 - (*_centre));\n_height = dot(_toFragment, cross((*_right), (*_up)));\nif (_height <= 0f) {\nreturn true;\n}\n_tipOut = ((*_doors)[1u] * sqrt(max((1f - ((*_doors)[0u] * (*_doors)[0u])), 0f)));\n_tipUp = ((*_doors)[1u] * (*_doors)[0u]);\n_p = vec2<f32>(dot(_toFragment, (*_right)), dot(_toFragment, (*_up)));\nlet _e = (*_halfSize)[0u];\n_param = _p[0u];\n_param1 = _height;","_param2 = (*_halfSize)[0u];","_param3 = _tipOut;\n_param4 = _tipUp;\nlet _e1 = barnDoorLimit((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\nlet _e2 = (*_halfSize)[1u];\n_param5 = _p[1u];\n_param6 = _height;\n_param7 = (*_halfSize)[1u];\n_param8 = _tipOut;\n_param9 = _tipUp;\nlet _e3 = barnDoorLimit((&_param5), (&_param6), (&_param7), (&_param8), (&_param9));\n_hi = vec2<f32>(min(_e, _e1), min(_e2, _e3));\nlet _e4 = (*_halfSize)[0u];\n_param10 = -(_p[0u]);\n_param11 = _height;\n_param12 = (*_halfSize)[0u];\n_param13 = _tipOut;\n_param14 = _tipUp;\nlet _e5 = barnDoorLimit((&_param10), (&_param11), (&_param12), (&_param13), (&_param14));\nlet _e6 = (*_halfSize)[1u];\n_param15 = -(_p[1u]);\n_param16 = _height;\n_param17 = (*_halfSize)[1u];\n_param18 = _tipOut;\n_param19 = _tipUp;\nlet _e7 = barnDoorLimit((&_param15), (&_param16), (&_param17), (&_param18), (&_param19));\n_lo = vec2<f32>(max(-(_e4), -(_e5)), max(-(_e6), -(_e7)));\nlet _e8 = (_hi[0u] <= _lo[0u]);\n_phi = _e8;\nif !(_e8) {\n_phi = (_hi[1u] <= _lo[1u]);\n}\nif _phi {\nreturn false;\n}\n(*_centre) = ((*_centre) + (((*_right) * (0.5f * (_lo[0u] + _hi[0u]))) + ((*_up) * (0.5f * (_lo[1u] + _hi[1u])))));\n(*_halfSize) = ((_hi - _lo) * 0.5f);\nreturn true;\n}","fn clusterTexel(_texel: ptr<function, i32>) -> vec4<u32> {\nlet _e = textureLoad(uClusterTable_t, vec2<i32>(((*_texel) & 511i), ((*_texel) >> bitcast<u32>(9i))), 0i);\nreturn _e;\n}","fn driftLightShare(_world: ptr<function, vec3<f32>>) -> f32 {\nvar _away: f32;\nif (unnamed_2.uDriftLight[0u] <= 0f) {\nreturn 0f;","}\n_away = distance((*_world), unnamed_2.uCameraPos);\nreturn (smoothstep((unnamed_2.uDriftLight[1u] - unnamed_2.uDriftLight[2u]), unnamed_2.uDriftLight[1u], _away) * unnamed_2.uDriftLight[0u]);\n}","fn reflectionSurfaceOut(_probe: ptr<function, vec3<f32>>, _tint: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _occlusion: ptr<function, f32>, _air: ptr<function, f32>) {\nvar _keep: vec3<f32>;\nvar _waterTransmission: vec3<f32>;\n_keep = vec3(((*_occlusion) * (1f - (*_air))));\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_keep = (_keep * mix(vec3<f32>(1f, 1f, 1f), _waterTransmission, vec3((unnamed_2.uUnderwaterFactor * 0.55f))));\n}\nlet _e = ((*_probe) * _keep);\noutReflectedProbe = vec4<f32>(_e.x, _e.y, _e.z, (*_roughness));","let _e1 = ((*_tint) * _keep);\noutReflectedTint = vec4<f32>(_e1.x, _e1.y, _e1.z, 1f);\nreturn;\n}","fn reflectionAir() -> f32 {\nvar _local: f32;\nvar _param: f32;\nvar _param1: f32;\nif (unnamed_1.uFogEnabled != 0i) {\n_param = distance(vWorldPos_1, unnamed_2.uCameraPos);","_param1 = vWorldPos_1[1u];\nlet _e = mediumFog((&_param), (&_param1));\n_local = _e;\n} else {\n_local = 0f;\n}\nreturn _local;\n}","fn modelReflected(_probe: ptr<function, vec3<f32>>, _tint: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>) {","if (fRoomShare > 0f) {","(*_probe) = (fRoom * fRoomShare);\n(*_tint) = vec3(fRoomShare);\n(*_roughness) = fCoatRoughness;\n}","fn mirrored_2() -> bool {","var _phi: bool;\nvar _phi1: bool;","if SURFACE_MIRROR {","let _e = ((unnamed_1.uMirror[1i][2u]) > 0f);\n_phi = _e;\nif _e {\n_phi = (unnamed_1.uSeeThrough[0u] <= 0f);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif _e1 {","_phi1 = (unnamed_1.uSeeThrough[2u] <= 0f);\n}\nreturn _phi1;","fn mirrorSeen(_n: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>) -> vec4<f32> {\nvar _plane: vec3<f32>;\nvar _reach: f32;\nvar _off: f32;\nvar _level: f32;\nvar _share: f32;\nvar _toEye: vec3<f32>;\nvar _dist: f32;\nvar _lens: f32;\nvar _at: vec2<f32>;","var _tilt: vec3<f32>;\nvar _moved: vec3<f32>;\nvar _size: vec2<f32>;\nvar _square: vec2<f32>;\nvar _wide: f32;\nvar _lod: f32;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _along: vec2<f32>;\nvar _local: vec2<f32>;","var _reachOut: vec2<f32>;\nvar _sum: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: f32;\nlet _e = mirrored_2();\nif _e {\n_plane = unnamed_1.uMirror[0i].xyz;\n_reach = (unnamed_1.uMirror[1i][3u]);\n_off = abs((dot(_plane, vWorldPos_1) + (unnamed_1.uMirror[0i][3u])));\n_level = dot((*_n), _plane);\n_share = (((unnamed_1.uMirror[1i][2u]) * (1f - smoothstep((0.5f * _reach), _reach, _off))) * smoothstep(0.55f, 0.9f, _level));\nif (_share <= 0f) {\nreturn vec4<f32>(0f, 0f, 0f, 0f);\n}\n_toEye = (unnamed_2.uCameraPos - vWorldPos_1);\n_dist = length(_toEye);","_toEye = (_toEye / vec3(max(_dist, 0.0001f)));\n_lens = (0.75f / (_dist + 1f));\n_at = ((gl_FragCoord_1.xy * unnamed_1.uMirror[1i].xy) + step(unnamed_1.uMirror[1i].xy, vec2<f32>(0f, 0f)));\n_tilt = ((*_n) - (_plane * _level));\nlet _e1 = unnamed_2.uView;\n_moved = (mat3x3<f32>(_e1[0].xyz, _e1[1].xyz, _e1[2].xyz) * ((_tilt * dot(_toEye, _plane)) - (_plane * dot(_toEye, _tilt))));\n_size = vec2<f32>(vec2<i32>(textureDimensions(uRefractScene_t, 0i)));\n_square = vec2<f32>((_size[1u] / _size[0u]), 1f);\n_at = (_at - ((_moved.xy * _square) * (2f * _lens)));\n_wide = ((((*_roughness) * (*_roughness)) * _lens) * _size[1u]);\n_lod = log2(max((_wide * 1.5f), 1f));\nif (_lod <= 0f) {\n_param = textureSampleLevel(uRefractScene_t, uRefractScene_s, clamp(_at, vec2(0f), vec2(1f)), 0f).xyz;\n_param1 = 65504f;\nlet _e2 = heldLight((&_param), (&_param1));\nreturn vec4<f32>(_e2.x, _e2.y, _e2.z, _share);\n}\nlet _e3 = unnamed_2.uView;\n_along = (mat3x3<f32>(_e3[0].xyz, _e3[1].xyz, _e3[2].xyz) * _plane).xy;\nif (length(_along) > 0.001f) {","_local = normalize(_along);\n} else {\n_local = vec2<f32>(0f, 1f);\n}\n_along = _local;\n_reachOut = ((_along * _square) * ((_wide * min((1f / max(dot(_toEye, _plane), 0.001f)), 4f)) / _size[1u]));\n_sum = (textureSampleLevel(uRefractScene_t, uRefractScene_s, clamp((_at - (_reachOut * 1.2f)), vec2(0f), vec2(1f)), _lod).xyz * 0.18f);\n_sum = (_sum + (textureSampleLevel(uRefractScene_t, uRefractScene_s, clamp((_at - (_reachOut * 0.4f)), vec2(0f), vec2(1f)), _lod).xyz * 0.32f));\n_sum = (_sum + (textureSampleLevel(uRefractScene_t, uRefractScene_s, clamp((_at + (_reachOut * 0.4f)), vec2(0f), vec2(1f)), _lod).xyz * 0.32f));\n_sum = (_sum + (textureSampleLevel(uRefractScene_t, uRefractScene_s, clamp((_at + (_reachOut * 1.2f)), vec2(0f), vec2(1f)), _lod).xyz * 0.18f));\n_param2 = _sum;\n_param3 = 65504f;\nlet _e4 = heldLight((&_param2), (&_param3));\nreturn vec4<f32>(_e4.x, _e4.y, _e4.z, _share);\n}\nreturn vec4<f32>(0f, 0f, 0f, 0f);\n}","fn finishOver(_ambient: ptr<function, vec3<f32>>, _sun: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _mirrored: vec3<f32>;","var _seen: vec4<f32>;","var _param: vec3<f32>;\nvar _param1: f32;\nvar _dfg: vec2<f32>;\nvar _param2: f32;","var _param3: f32;\n_mirrored = reflect(-(mToEye), fCoatNormal);\nfRoom = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));\n_param = fCoatNormal;\n_param1 = fCoatRoughness;\nlet _e = mirrorSeen((&_param), (&_param1));\n_seen = _e;\nfRoom = mix(fRoom, _seen.xyz, vec3(_seen[3u]));\n_param2 = max(dot(fCoatNormal, mToEye), 0f);\n_param3 = fCoatRoughness;\nlet _e1 = envBrdfApprox((&_param2), (&_param3));\n_dfg = _e1;\nfRoomShare = (fCoat * ((0.04f * _dfg[0u]) + _dfg[1u]));\nreturn (((fRoom * fRoomShare) + (fSheenAround * (*_ambient))) + (mOver * (*_sun)));\n}","fn modelOver(_ambient: ptr<function, vec3<f32>>, _sun: ptr<function, vec3<f32>>) -> vec3<f32> {","var _param: vec3<f32>;\nvar _param1: vec3<f32>;","_param = (*_ambient);\n_param1 = (*_sun);\nlet _e = finishOver((&_param), (&_param1));\nreturn _e;","fn modelEnvironment(_environment: ptr<function, vec3<f32>>) -> vec3<f32> {","return ((*_environment) * fUnder);","return (*_environment);\n}","fn eyeReflectance() -> f32 {\nvar _dfg: vec2<f32>;\nvar _param: f32;\nvar _param1: f32;\n_param = max(dot(mNormal, mToEye), 0f);\n_param1 = (unnamed_1.uModelParams[0i][3u]);\nlet _e = envBrdfApprox((&_param), (&_param1));\n_dfg = _e;\nreturn ((0.020688685f * _dfg[0u]) + _dfg[1u]);\n}","fn skinReflectance() -> f32 {","var _dfg: vec2<f32>;\nvar _param: f32;\nvar _param1: f32;\n_param = max(dot(mNormal, mToEye), 0f);\n_param1 = mRoughness;\nlet _e = envBrdfApprox((&_param), (&_param1));\n_dfg = _e;\nreturn ((0.027777778f * _dfg[0u]) + _dfg[1u]);\n}","fn modelReflectance(_standard: ptr<function, f32>) -> f32 {","let _e = skinReflectance();\nreturn _e;","let _e1 = eyeReflectance();\nreturn _e1;","return (*_standard);\n}","fn envSpecularEnergy(_f0_: ptr<function, f32>, _dfg: ptr<function, vec2<f32>>) -> f32 {\nvar _single: f32;\nvar _energy: f32;\nvar _missing: f32;\nvar _average: f32;","var _multi: f32;\n_single = (((*_f0_) * (*_dfg)[0u]) + (*_dfg)[1u]);\n_energy = ((*_dfg)[0u] + (*_dfg)[1u]);\n_missing = (1f - _energy);","_average = ((*_f0_) + ((1f - (*_f0_)) / 21f));\n_multi = ((_single * _average) / (1f - (_missing * _average)));\nreturn (_single + (_multi * _missing));\n}","fn mirrorOver(_environment: ptr<function, vec3<f32>>, _weight: ptr<function, f32>, _n: ptr<function, vec3<f32>>, _ndv: ptr<function, f32>, _roughness: ptr<function, f32>, _metal: ptr<function, f32>) -> f32 {\nvar _seen: vec4<f32>;","var _param: vec3<f32>;\nvar _param1: f32;\nvar _whole: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: vec2<f32>;\n_param = (*_n);\n_param1 = (*_roughness);\nlet _e = mirrorSeen((&_param), (&_param1));\n_seen = _e;\nlet _e1 = (*_metal);","_param2 = (*_ndv);\n_param3 = (*_roughness);\nlet _e2 = envBrdfApprox((&_param2), (&_param3));\n_param4 = mix(0.04f, 1f, _e1);\n_param5 = _e2;\nlet _e3 = envSpecularEnergy((&_param4), (&_param5));\n_whole = clamp(_e3, 0f, 1f);\n(*_environment) = mix((*_environment), _seen.xyz, vec3(_seen[3u]));\n(*_weight) = mix((*_weight), _whole, _seen[3u]);\nreturn _seen[3u];\n}","fn anisotropicReflectNormal(_n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _across: vec3<f32>;\nvar _bent: vec3<f32>;\nvar _bend: f32;\n_across = cross(aAcross, mToEye);\n_bent = cross(_across, aAcross);\n_bend = (aStrength * clamp((5f * mRoughness), 0f, 1f));\nreturn normalize(mix((*_n), _bent, vec3(_bend)));\n}","fn modelReflectNormal(_n: ptr<function, vec3<f32>>) -> vec3<f32> {","_param = (*_n);\nlet _e = anisotropicReflectNormal((&_param));\nreturn _e;","return (*_n);\n}","fn modelReflects() -> bool {","return true;\n}","fn reliefWaters() -> bool {","var _phi: bool;","let _e = relieved();\n_phi = _e;\nif _e {\n_phi = ((unnamed_1.uReliefMap[1i][1u]) < 1.5f);\n}\nreturn _phi;","fn reliefPolish(_reflectivity: ptr<function, f32>) -> f32 {\nvar _local: f32;\nlet _e = relieved();\nif _e {\n_local = max((*_reflectivity), ((rWet * rWet) * rWet));\n} else {\n_local = (*_reflectivity);\n}\nreturn _local;\n}","fn bakedIrradianceAt(_texel: ptr<function, vec3<i32>>) -> vec3<f32> {","var _bytes: vec4<u32>;\nvar _word: u32;\nvar _scale: f32;\nlet _e = (*_texel);\n_bytes = vec4<u32>(((textureLoad(uModelMap_t, vec2<i32>(_e.x, _e.y), i32(_e.z), 0i) * 255f) + vec4(0.5f)));\n_word = (((_bytes[0u] | (_bytes[1u] << bitcast<u32>(8u))) | (_bytes[2u] << bitcast<u32>(16u))) | (_bytes[3u] << bitcast<u32>(24u)));\n_scale = exp2((f32((_word >> bitcast<u32>(27u))) - 24f));\nreturn (vec3<f32>(f32((_word & 511u)), f32(((_word >> bitcast<u32>(9u)) & 511u)), f32(((_word >> bitcast<u32>(18u)) & 511u))) * _scale);\n}","fn modelBaked(_n: ptr<function, vec3<f32>>, _albedo: ptr<function, vec3<f32>>, _metal: ptr<function, f32>) -> vec3<f32> {","var _at: vec2<f32>;","var _size: vec2<i32>;\nvar _texel: vec2<f32>;\nvar _corner: vec2<f32>;\nvar _f: vec2<f32>;\nvar _last: vec2<i32>;\nvar _lo: vec2<i32>;\nvar _hi: vec2<i32>;\nvar _irradiance: vec3<f32>;","var _param: vec3<i32>;","var _param1: vec3<i32>;\nvar _param2: vec3<i32>;\nvar _param3: vec3<i32>;\nvar _direction: vec4<f32>;\nvar _d: vec4<f32>;","if MODEL_LIGHTMAP {","if ((unnamed_1.uModelParams[1i][3u]) <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_at = (((vec2<f32>(-1f, -1f) - vec2<f32>(vGrain_1, vRelief_1)) * unnamed_1.uModelParams[0i].xy) + unnamed_1.uModelParams[0i].zw);\n_size = vec2<i32>(textureDimensions(uModelMap_t, 0i)).xy;\n_texel = ((_at * vec2<f32>(_size)) - vec2(0.5f));\n_corner = floor(_texel);\n_f = (_texel - _corner);\n_last = (_size - vec2(1i));\n_lo = clamp(vec2<i32>(_corner), vec2<i32>(0i, 0i), _last);\n_hi = clamp((vec2<i32>(_corner) + vec2(1i)), vec2<i32>(0i, 0i), _last);\n_param = vec3<i32>(_lo[0u], _lo[1u], 0i);\nlet _e = bakedIrradianceAt((&_param));\n_param1 = vec3<i32>(_hi[0u], _lo[1u], 0i);\nlet _e1 = bakedIrradianceAt((&_param1));","let _e2 = _f[0u];\n_param2 = vec3<i32>(_lo[0u], _hi[1u], 0i);\nlet _e3 = bakedIrradianceAt((&_param2));\n_param3 = vec3<i32>(_hi[0u], _hi[1u], 0i);\nlet _e4 = bakedIrradianceAt((&_param3));\n_irradiance = mix(mix(_e, _e1, vec3(_e2)), mix(_e3, _e4, vec3(_f[0u])), vec3(_f[1u]));","let _e5 = vec3<i32>(_lo[0u], _lo[1u], 1i);\nlet _e6 = vec3<i32>(_hi[0u], _lo[1u], 1i);\nlet _e7 = vec3<i32>(_lo[0u], _hi[1u], 1i);\nlet _e8 = vec3<i32>(_hi[0u], _hi[1u], 1i);\n_direction = mix(mix(textureLoad(uModelMap_t, vec2<i32>(_e5.x, _e5.y), i32(_e5.z), 0i), textureLoad(uModelMap_t, vec2<i32>(_e6.x, _e6.y), i32(_e6.z), 0i), vec4(_f[0u])), mix(textureLoad(uModelMap_t, vec2<i32>(_e7.x, _e7.y), i32(_e7.z), 0i), textureLoad(uModelMap_t, vec2<i32>(_e8.x, _e8.y), i32(_e8.z), 0i), vec4(_f[0u])), vec4(_f[1u]));\n_d = ((_direction * 2f) - vec4(1f));\nreturn ((((*_albedo) * (1f - (*_metal))) * _irradiance) * max((dot(_d.xyz, (*_n)) + _d[3u]), 0f));","fn modelSunSpecular() -> vec3<f32> {","return (mSpecular - mOver);","return mSpecular;\n}","fn skinShade(_shadow: ptr<function, f32>) -> vec3<f32> {\nvar _penumbra: vec3<f32>;","return (((sFront * max((*_shadow), 0f)) + sThrough) / max(mDiffuse, vec3<f32>(0.000001f, 0.000001f, 0.000001f)));","_penumbra = pow(vec3(max((*_shadow), 0f)), (vec3(1f) / (vec3(1f) + (sDistance / vec3(0.02f)))));\nreturn (((sFront * _penumbra) + sThrough) / max(mDiffuse, vec3<f32>(0.000001f, 0.000001f, 0.000001f)));\n}","fn modelShade(_shadow: ptr<function, f32>) -> vec3<f32> {","var _param: f32;","var _param1: f32;","_param = (*_shadow);\nlet _e = hairShade((&_param));\nreturn _e;","_param1 = (*_shadow);\nlet _e1 = skinShade((&_param1));\nreturn _e1;","return vec3((*_shadow));\n}","fn modelAmbient(_ambient: ptr<function, vec3<f32>>) -> vec3<f32> {","_param = (*_ambient);\nlet _e = hairAround((&_param));\nreturn _e;","return ((mAlbedo * (*_ambient)) * fUnder);","return (mAlbedo * (*_ambient));\n}","fn layeredAmbient() -> f32 {\nreturn lAmbientOcclusion;\n}","fn ambientHarmonics(_n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _c0: vec3<f32>;\nvar _c1: vec3<f32>;\nvar _c2: vec3<f32>;\nvar _c3: vec3<f32>;","var _c4_: vec3<f32>;\nvar _c5_: vec3<f32>;\nvar _c6_: vec3<f32>;\nvar _c7_: vec3<f32>;\nvar _c8_: vec3<f32>;\nvar _band1_: vec3<f32>;\nvar _band2_: vec3<f32>;\n_c0 = unnamed_1.uAmbientSH[0i].xyz;\nlet _e = unnamed_1.uAmbientSH[1i].xy;\n_c1 = vec3<f32>((unnamed_1.uAmbientSH[0i][3u]), _e.x, _e.y);\nlet _e1 = unnamed_1.uAmbientSH[1i].zw;\n_c2 = vec3<f32>(_e1.x, _e1.y, (unnamed_1.uAmbientSH[2i][0u]));\n_c3 = unnamed_1.uAmbientSH[2i].yzw;\n_c4_ = unnamed_1.uAmbientSH[3i].xyz;\nlet _e2 = unnamed_1.uAmbientSH[4i].xy;\n_c5_ = vec3<f32>((unnamed_1.uAmbientSH[3i][3u]), _e2.x, _e2.y);\nlet _e3 = unnamed_1.uAmbientSH[4i].zw;\n_c6_ = vec3<f32>(_e3.x, _e3.y, (unnamed_1.uAmbientSH[5i][0u]));\n_c7_ = unnamed_1.uAmbientSH[5i].yzw;\n_c8_ = unnamed_1.uAmbientSH[6i].xyz;\n_band1_ = ((((_c1 * (*_n)[1u]) + (_c2 * (*_n)[2u])) + (_c3 * (*_n)[0u])) * 0.32573533f);\n_band2_ = ((((((((_c4_ * (*_n)[0u]) * (*_n)[1u]) + ((_c5_ * (*_n)[1u]) * (*_n)[2u])) + ((_c7_ * (*_n)[0u]) * (*_n)[2u])) * 1.092548f) + ((_c6_ * 0.315392f) * (((3f * (*_n)[2u]) * (*_n)[2u]) - 1f))) + ((_c8_ * 0.546274f) * (((*_n)[0u] * (*_n)[0u]) - ((*_n)[1u] * (*_n)[1u])))) * 0.25f);\nreturn max((((_c0 * 0.282095f) + _band1_) + _band2_), vec3<f32>(0f, 0f, 0f));","fn reliefSunShade(_l: ptr<function, vec3<f32>>) -> f32 {\nvar _local: f32;\nvar _param: vec3<f32>;\nvar _phi: bool;\nlet _e = relieved();\n_phi = _e;\nif _e {\n_phi = ((unnamed_1.uReliefMap[0i][3u]) != 0f);\n}\nif _phi {\n_param = (*_l);\nlet _e1 = reliefShade((&_param));\n_local = _e1;\n} else {\n_local = 1f;\n}\nreturn _local;\n}","fn modelAlbedoAlone() -> bool {","if SKIN_ALBEDO {","fn decalLinear(_c: ptr<function, vec3<f32>>) -> vec3<f32> {","return mix(((*_c) / vec3(12.92f)), pow((((*_c) + vec3(0.055f)) / vec3(1.055f)), vec3<f32>(2.4f, 2.4f, 2.4f)), step(vec3(0.04045f), (*_c)));\n}","fn baseDecals(_base: ptr<function, vec3<f32>>, _world: ptr<function, vec3<f32>>, _geometric: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _count: i32;\nvar _atlas: vec2<f32>;","var _span: f32;\nvar _inset: f32;\nvar _i: i32;\nvar _across: vec4<f32>;\nvar _up: vec4<f32>;\nvar _along: vec4<f32>;\nvar _laid: vec4<f32>;\nvar _local: vec3<f32>;\nvar _face: vec2<f32>;\nvar _at: vec2<f32>;","var _texel: vec4<f32>;\nvar _param: vec3<f32>;\nif (unnamed_1.uDecalReceiver[0u] > 0.5f) {\nreturn (*_base);\n}\n_count = i32(((unnamed_1.uBaseDecals[0i][0u]) + 0.5f));\n_atlas = vec2<f32>(vec2<i32>(textureDimensions(uFixtureAtlas_t, 0i)));\n_span = (unnamed_1.uBaseDecals[0i][2u]);\n_inset = (0.5f / _span);\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= _count) {\nbreak;\n}\n_across = (unnamed_1.uBaseDecals[(1i + (_i * 4i))]);\n_up = (unnamed_1.uBaseDecals[(2i + (_i * 4i))]);\n_along = (unnamed_1.uBaseDecals[(3i + (_i * 4i))]);\n_laid = (unnamed_1.uBaseDecals[(4i + (_i * 4i))]);\n_local = vec3<f32>((dot(_across.xyz, (*_world)) + _across[3u]), (dot(_up.xyz, (*_world)) + _up[3u]), (dot(_along.xyz, (*_world)) + _along[3u]));\nif any((abs(_local) > vec3<f32>(1f, 1f, 1f))) {\ncontinue;\n}\nif (dot((*_geometric), -(normalize(_along.xyz))) < _laid[2u]) {\ncontinue;\n}\n_face = ((vec2<f32>(_local[0u], -(_local[1u])) * 0.5f) + vec2(0.5f));\n_at = vec2<f32>((((_laid[0u] + clamp(_face[0u], _inset, (1f - _inset))) * _span) / _atlas[0u]), (((unnamed_1.uBaseDecals[0i][1u]) + (clamp(_face[1u], _inset, (1f - _inset)) * _span)) / _atlas[1u]));\n_texel = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, _at, 0f);\nlet _e = (*_base);\n_param = _texel.xyz;\nlet _e1 = decalLinear((&_param));\n(*_base) = mix(_e, _e1, vec3(clamp((_texel[3u] * _laid[1u]), 0f, 1f)));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (*_base);\n}","fn sheenAlbedo(_ndv: ptr<function, f32>, _roughness: ptr<function, f32>) -> f32 {\nvar _r: f32;\nvar _a: f32;\nvar _b: f32;\nvar _c: f32;\n_r = max((*_roughness), 0.07f);\n_a = ((-0.0845f + (-0.6947f * _r)) + (0.1001f / _r));\n_b = ((0.8042f + (-1.0342f * _r)) + (-1.1043f / _r));\n_c = ((-2.1174f + (2.4674f * _r)) + (-0.1487f / _r));\nreturn min(exp(((_a + (_b * (*_ndv))) + ((_c * (*_ndv)) * (*_ndv)))), 1f);\n}","fn paintedLight(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn ((*_c) * (((*_c) * (((*_c) * 0.30530602f) + vec3(0.6821711f))) + vec3(0.012522878f)));\n}","fn modelRead(_at: ptr<function, vec3<f32>>, _times: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _phi: bool;\n_phi = SURFACE_RELIEF;","return textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (rDx * (*_times)), (rDy * (*_times)));\n}","let _e2 = (*_at);\nreturn textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n}","fn finishSurface(_at: ptr<function, vec3<f32>>) {\nvar _outward: vec3<f32>;\nvar _local: vec3<f32>;\nvar _mapped: i32;\nvar _tilt: vec2<f32>;\nvar _rise: f32;\nvar _sheen: vec4<f32>;\nvar _local1: vec4<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec3<f32>;\nvar _away: f32;\nvar _returned: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nfSheen = unnamed_1.uModelParams[0i].xyz;\nfSheenRoughness = (unnamed_1.uModelParams[0i][3u]);\nfCoat = abs((unnamed_1.uModelParams[1i][0u]));\nfCoatRoughness = (unnamed_1.uModelParams[1i][1u]);\n_outward = normalize(vNormal_1);\nif (dot(_outward, mNormal) < 0f) {\n_local = -(_outward);\n} else {\n_local = _outward;","}\nfCoatNormal = _local;\nif ((unnamed_1.uModelParams[1i][0u]) < 0f) {\nfCoatNormal = mNormal;\n}\n_mapped = i32(((unnamed_1.uModelParams[1i][3u]) + 0.5f));\nif ((_mapped & 1i) != 0i) {\nfCoat = (fCoat * mMap[0u]);\n}\nif ((_mapped & 8i) != 0i) {\nfCoatRoughness = (fCoatRoughness * mMap[1u]);\n}\nif ((_mapped & 4i) != 0i) {\n_tilt = ((mMap.zw * 2f) - vec2(1f));\n_rise = sqrt(max((1f - dot(_tilt, _tilt)), 0f));\nfCoatNormal = normalize((((mTangent * _tilt[0u]) + (mBitangent * _tilt[1u])) + (fCoatNormal * _rise)));\n}\nif ((_mapped & 2i) != 0i) {\nif ((_mapped & 13i) != 0i) {\nlet _e = (*_at).xy;\n_param = vec3<f32>(_e.x, _e.y, ((*_at)[2u] + 1f));\n_param1 = vec2<f32>(1f, 1f);\nlet _e1 = modelRead((&_param), (&_param1));\n_local1 = _e1;\n} else {\n_local1 = mMap;\n}\n_sheen = _local1;","_param2 = _sheen.xyz;\nlet _e2 = paintedLight((&_param2));\nfSheen = (fSheen * _e2);\nfSheenRoughness = (fSheenRoughness * _sheen[3u]);\n}\n_away = min(dot(fCoatNormal, mToEye), 0f);\nfCoatNormal = normalize((fCoatNormal - (mToEye * _away)));\n_param3 = max(dot(mNormal, mToEye), 0f);\n_param4 = fSheenRoughness;\nlet _e3 = sheenAlbedo((&_param3), (&_param4));\n_returned = _e3;\nlet _e4 = fCoat;\n_param5 = max(dot(fCoatNormal, mToEye), 0f);\nlet _e5 = coatFresnel((&_param5));\nfPastCoat = (1f - (_e4 * _e5));\nfUnder = (fPastCoat * (1f - (max(fSheen[0u], max(fSheen[1u], fSheen[2u])) * _returned)));\nfSheenAround = (fSheen * (_returned * fPastCoat));\nreturn;\n}","fn eyeIrisDisc(_uv: ptr<function, vec2<f32>>) -> f32 {\nvar _r: f32;\n_r = length(((*_uv) - vec2(0.5f)));\nreturn (1f - smoothstep(((unnamed_1.uModelParams[0i][0u]) - 0.01f), ((unnamed_1.uModelParams[0i][0u]) + 0.01f), _r));\n}","fn eyeSurface(_at: ptr<function, vec3<f32>>) {\nvar _local: f32;\nvar _param: vec2<f32>;\nif ((unnamed_1.uModelParams[1i][3u]) > 0f) {\n_local = mMap[0u];\n} else {\n_param = (*_at).xy;\nlet _e = eyeIrisDisc((&_param));\n_local = _e;\n}\neIris = _local;\nmRoughness = (unnamed_1.uModelParams[0i][3u]);\nreturn;\n}","fn skinSurface() {\nvar _screen: f32;\nvar _told: f32;\nvar _local: f32;\nvar _curvature: f32;\nvar _local1: f32;\nvar _local2: f32;\nvar _k: vec3<f32>;\nvar _k2_: vec3<f32>;\nvar _soften: vec3<f32>;\nvar _given: vec3<f32>;\nsDistance = max((unnamed_1.uModelParams[0i].xyz * (unnamed_1.uModelParams[0i][3u])), vec3<f32>(0.000001f, 0.000001f, 0.000001f));\n_screen = (length(fwidth(normalize(vNormal_1))) / max(length(fwidth(vWorldPos_1)), 0.000001f));\nif (vThickness_1 < 0f) {\n_local = (-(vThickness_1) * 100f);\n} else {\n_local = _screen;\n}\n_told = _local;\nif ((unnamed_1.uModelParams[1i][3u]) > 0f) {\n_local1 = (mMap[1u] * 100f);\n} else {\n_local1 = _told;\n}\n_curvature = _local1;","if ((unnamed_1.uModelParams[1i][3u]) > 0f) {\n_local2 = (mMap[0u] * 0.02f);\n} else {\n_local2 = (2f / max(_curvature, 0.001f));\n}\nsThickness = _local2;\n_k = min((sDistance * _curvature), vec3<f32>(10f, 10f, 10f));","_k = vec3<f32>(0f, 0f, 0f);","_k2_ = (_k * _k);\nsKappa = pow(((vec3(1f) + (_k2_ * 22.6772f)) + ((_k2_ * 101.349f) * _k)), vec3<f32>(-0.16666667f, -0.16666667f, -0.16666667f));\nsSpread = pow((vec3(1f) + ((_k2_ * 838.87f) * _k)), vec3<f32>(-0.16666667f, -0.16666667f, -0.16666667f));\n_soften = ((_k * 1.3081f) / (vec3(1f) + (_k * 3.65743f)));\nsSoften2_ = (_soften * _soften);\n_given = (vec3(1f) - sSpread);","sFloor = (_given * (vec3(0.508537f) + (_given * 0.129496f)));\nreturn;\n}","fn hairIndirect() -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","let _e = hairAcross();\n_param = _e;\n_param1 = 0.2f;\n_param2 = 0f;\nhairLobes((&_param), (&_param1), (&_param2));\nreturn min(vec3<f32>(1f, 1f, 1f), ((mSpecular + mDiffuse) * 2f));\n}","fn hairSurface(_at: ptr<function, vec3<f32>>) {\nvar _d: vec3<f32>;","var _strand: vec3<f32>;\nvar _length2: f32;\nvar _phi: bool;\nhShift = ((unnamed_1.uModelParams[0i][0u]) * (0.5f + mMap[1u]));\nhSpecular = (2f * mMap[0u]);\nlet _e = ((unnamed_1.uModelParams[0i][3u]) > 0f);\n_phi = _e;\nif _e {\n_phi = ((unnamed_1.uModelParams[1i][3u]) > 0f);\n}\nif _phi {\nlet _e1 = (*_at).xy;\nlet _e2 = vec3<f32>(_e1.x, _e1.y, ((*_at)[2u] + (unnamed_1.uModelParams[0i][3u])));\n_d = ((textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z)).xyz * 2f) - vec3(1f));\n_strand = (((mTangent * _d[0u]) + (mBitangent * _d[1u])) + (mNormal * _d[2u]));\n_length2 = dot(_strand, _strand);\nif (_length2 > 0.0001f) {\nmTangent = (_strand * inverseSqrt(_length2));\n}\n}\nlet _e3 = hairIndirect();\nhAround = _e3;\nreturn;\n}","fn anisotropicSurface() {\nvar _direction: vec2<f32>;\nvar _strength: f32;","var _mapped: vec2<f32>;\nvar _local: vec2<f32>;","var _turned: vec2<f32>;\nvar _along: vec3<f32>;\n_direction = vec2<f32>(1f, 0f);\n_strength = (unnamed_1.uModelParams[0i][0u]);\naLift = (unnamed_1.uModelParams[0i][3u]);\nif ((unnamed_1.uModelParams[1i][3u]) > 0f) {\n_mapped = ((mMap.xy * 2f) - vec2(1f));\nif (dot(_mapped, _mapped) > 0.00000001f) {\n_local = normalize(_mapped);\n} else {\n_local = _direction;\n}\n_direction = _local;\n_strength = (_strength * mMap[2u]);\naLift = (aLift * mMap[3u]);\n}\n_turned = vec2<f32>(((_direction[0u] * (unnamed_1.uModelParams[0i][1u])) - (_direction[1u] * (unnamed_1.uModelParams[0i][2u]))), ((_direction[0u] * (unnamed_1.uModelParams[0i][2u])) + (_direction[1u] * (unnamed_1.uModelParams[0i][1u]))));\n_along = ((mTangent * _turned[0u]) + (mBitangent * _turned[1u]));\nif (dot(_along, _along) < 0.000000000001f) {\n_along = cross(select(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3((abs(mNormal[1u]) < 0.999f))), mNormal);\n}\naAlong = normalize(_along);\naAcross = cross(mNormal, aAlong);\naStrength = _strength;\nreturn;\n}","fn tangentFrame(_n: ptr<function, vec3<f32>>, _worldPos: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>, _tangent: ptr<function, vec4<f32>>, _hasTangents: ptr<function, i32>) -> mat3x3<f32> {\nvar _dp1_: vec3<f32>;\nvar _dp2_: vec3<f32>;\nvar _duv1_: vec2<f32>;","var _duv2_: vec2<f32>;\nvar _dp2perp: vec3<f32>;\nvar _dp1perp: vec3<f32>;\nvar _dt: vec3<f32>;\nvar _db: vec3<f32>;","var _handed: f32;\nvar _invmax: f32;\nvar _derivedT: vec3<f32>;\nvar _derivedB: vec3<f32>;\nvar _along: vec3<f32>;\nvar _alongSq: f32;\nvar _attrT: vec3<f32>;\nvar _attrB: vec3<f32>;\nvar _framed: bool;\nvar _t: vec3<f32>;\nvar _b: vec3<f32>;\n_dp1_ = dpdx((*_worldPos));\n_dp2_ = dpdy((*_worldPos));\n_duv1_ = dpdx((*_uv));\n_duv2_ = dpdy((*_uv));\n_dp2perp = cross(_dp2_, (*_n));\n_dp1perp = cross((*_n), _dp1_);\n_dt = ((_dp2perp * _duv1_[0u]) + (_dp1perp * _duv2_[0u]));\n_db = ((_dp2perp * _duv1_[1u]) + (_dp1perp * _duv2_[1u]));\n_handed = select(1f, -1f, (dot(cross(_dp1_, _dp2_), (*_n)) < 0f));\n_invmax = (inverseSqrt(max(max(dot(_dt, _dt), dot(_db, _db)), 0.000000000001f)) * _handed);\n_derivedT = (_dt * _invmax);\n_derivedB = (_db * _invmax);\n_along = ((*_tangent).xyz - ((*_n) * dot((*_n), (*_tangent).xyz)));\n_alongSq = dot(_along, _along);\n_attrT = (_along * inverseSqrt(max(_alongSq, 0.000000000001f)));\n_attrB = (cross((*_n), _attrT) * (*_tangent)[3u]);\n_framed = (((*_hasTangents) != 0i) && (_alongSq > 0.00000001f));\n_t = select(_derivedT, _attrT, vec3(_framed));\n_b = select(_derivedB, _attrB, vec3(_framed));\nlet _e = _t;\nlet _e1 = _b;\nlet _e2 = (*_n);\nreturn mat3x3<f32>(vec3<f32>(_e.x, _e.y, _e.z), vec3<f32>(_e1.x, _e1.y, _e1.z), vec3<f32>(_e2.x, _e2.y, _e2.z));\n}","fn modelSurface(_n: ptr<function, vec3<f32>>, _albedo: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _metal: ptr<function, f32>, _at: ptr<function, vec3<f32>>) {\nvar _frame: mat3x3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec2<f32>;","var _param3: vec4<f32>;\nvar _param4: i32;\nvar _param5: vec3<f32>;\nvar _param6: vec2<f32>;","var _param7: vec3<f32>;","var _param8: vec3<f32>;","var _param9: vec3<f32>;","mNormal = (*_n);\nmToEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_param = (*_n);\n_param1 = vWorldPos_1;\n_param2 = vUv_1.xy;\n_param3 = vTangent_1;\n_param4 = vHasTangents_1;\nlet _e = tangentFrame((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\n_frame = _e;\nmTangent = _frame[0];\nmBitangent = _frame[1];\nmAlbedo = (*_albedo);","mAlbedo = vec3<f32>(1f, 1f, 1f);","mSpecColor = mix(vec3(surfaceSpecular), (*_albedo), vec3((*_metal)));\nmRoughness = (*_roughness);","mMetal = (*_metal);\nmMap = vec4<f32>(0.5f, 0.5f, 1f, 1f);\nif ((unnamed_1.uModelParams[1i][3u]) > 0f) {\n_param5 = (*_at);\n_param6 = vec2<f32>(1f, 1f);\nlet _e1 = modelRead((&_param5), (&_param6));\nmMap = _e1;\n}","anisotropicSurface();","_param7 = (*_at);\nhairSurface((&_param7));","skinSurface();","_param8 = (*_at);\neyeSurface((&_param8));","_param9 = (*_at);\nfinishSurface((&_param9));","fn modelSeesBehind() -> bool {","fn modelOn() -> bool {","fn customGradAmong(_which: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _ddx: ptr<function, vec2<f32>>, _ddy: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;\nvar _param3: i32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_which) == 0i);\n_phi = _e;\nif _e {\n_param = 0i;\nlet _e1 = customHas((&_param));\n_phi = _e1;\n}\nif _phi {\nlet _e2 = (*_at);\nreturn textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z), (*_ddx), (*_ddy));\n}\nlet _e3 = ((*_which) == 1i);\n_phi1 = _e3;\nif _e3 {\n_param1 = 1i;\nlet _e4 = customHas((&_param1));\n_phi1 = _e4;\n}\nif _phi1 {\nlet _e5 = (*_at);\nreturn textureSampleGrad(uNormalMap_t, uNormalMap_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z), (*_ddx), (*_ddy));\n}\nlet _e6 = ((*_which) == 2i);\n_phi2 = _e6;\nif _e6 {\n_param2 = 2i;\nlet _e7 = customHas((&_param2));\n_phi2 = _e7;\n}\nif _phi2 {\nlet _e8 = (*_at);\nreturn textureSampleGrad(uOrmMap_t, uOrmMap_s, vec2<f32>(_e8.x, _e8.y), i32(_e8.z), (*_ddx), (*_ddy));\n}\nlet _e9 = ((*_which) == 3i);\n_phi3 = _e9;\nif _e9 {\n_param3 = 3i;\nlet _e10 = customHas((&_param3));\n_phi3 = _e10;\n}\nif _phi3 {\nlet _e11 = (*_at);\nreturn textureSampleGrad(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e11.x, _e11.y), i32(_e11.z), (*_ddx), (*_ddy));\n}\nreturn vec4<f32>(1f, 1f, 1f, 1f);\n}","fn customPictureGrad(_which: ptr<function, i32>, _at: ptr<function, vec2<f32>>, _layer: ptr<function, f32>, _ddx: ptr<function, vec2<f32>>, _ddy: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _param: i32;\nvar _param1: vec3<f32>;\nvar _param2: vec2<f32>;","var _param3: vec2<f32>;\nlet _e = (*_at);\nlet _e1 = (*_layer);\n_param = (*_which);","_param1 = vec3<f32>(_e.x, _e.y, _e1);\n_param2 = (*_ddx);\n_param3 = (*_ddy);\nlet _e2 = customGradAmong((&_param), (&_param1), (&_param2), (&_param3));\nreturn _e2;\n}","fn customLevelAmong(_which: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _level: ptr<function, f32>) -> vec4<f32> {\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;\nvar _param3: i32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_which) == 0i);\n_phi = _e;\nif _e {\n_param = 0i;\nlet _e1 = customHas((&_param));\n_phi = _e1;\n}\nif _phi {\nlet _e2 = (*_at);\nreturn textureSampleLevel(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z), (*_level));\n}\nlet _e3 = ((*_which) == 1i);\n_phi1 = _e3;\nif _e3 {\n_param1 = 1i;\nlet _e4 = customHas((&_param1));\n_phi1 = _e4;\n}\nif _phi1 {\nlet _e5 = (*_at);\nreturn textureSampleLevel(uNormalMap_t, uNormalMap_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z), (*_level));\n}\nlet _e6 = ((*_which) == 2i);\n_phi2 = _e6;\nif _e6 {\n_param2 = 2i;\nlet _e7 = customHas((&_param2));\n_phi2 = _e7;\n}\nif _phi2 {\nlet _e8 = (*_at);\nreturn textureSampleLevel(uOrmMap_t, uOrmMap_s, vec2<f32>(_e8.x, _e8.y), i32(_e8.z), (*_level));\n}\nlet _e9 = ((*_which) == 3i);\n_phi3 = _e9;\nif _e9 {\n_param3 = 3i;\nlet _e10 = customHas((&_param3));\n_phi3 = _e10;\n}\nif _phi3 {\nlet _e11 = (*_at);\nreturn textureSampleLevel(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e11.x, _e11.y), i32(_e11.z), (*_level));\n}\nreturn vec4<f32>(1f, 1f, 1f, 1f);\n}","fn customPictureLod(_which: ptr<function, i32>, _at: ptr<function, vec2<f32>>, _layer: ptr<function, f32>, _level: ptr<function, f32>) -> vec4<f32> {\nvar _param: i32;\nvar _param1: vec3<f32>;\nvar _param2: f32;","let _e = (*_at);\nlet _e1 = (*_layer);\n_param = (*_which);","_param1 = vec3<f32>(_e.x, _e.y, _e1);\n_param2 = (*_level);\nlet _e2 = customLevelAmong((&_param), (&_param1), (&_param2));\nreturn _e2;\n}","fn customAmong(_which: ptr<function, i32>, _at: ptr<function, vec3<f32>>) -> vec4<f32> {\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;\nvar _param3: i32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_which) == 0i);\n_phi = _e;\nif _e {\n_param = 0i;\nlet _e1 = customHas((&_param));\n_phi = _e1;\n}\nif _phi {\nlet _e2 = (*_at);\nreturn textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n}\nlet _e3 = ((*_which) == 1i);\n_phi1 = _e3;\nif _e3 {\n_param1 = 1i;\nlet _e4 = customHas((&_param1));\n_phi1 = _e4;\n}\nif _phi1 {\nlet _e5 = (*_at);\nreturn textureSample(uNormalMap_t, uNormalMap_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z));\n}\nlet _e6 = ((*_which) == 2i);\n_phi2 = _e6;\nif _e6 {\n_param2 = 2i;\nlet _e7 = customHas((&_param2));\n_phi2 = _e7;\n}\nif _phi2 {\nlet _e8 = (*_at);\nreturn textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e8.x, _e8.y), i32(_e8.z));\n}\nlet _e9 = ((*_which) == 3i);\n_phi3 = _e9;\nif _e9 {\n_param3 = 3i;\nlet _e10 = customHas((&_param3));\n_phi3 = _e10;\n}\nif _phi3 {\nlet _e11 = (*_at);\nreturn textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e11.x, _e11.y), i32(_e11.z));\n}\nreturn vec4<f32>(1f, 1f, 1f, 1f);\n}","fn customPictureOf(_which: ptr<function, i32>, _at: ptr<function, vec2<f32>>, _layer: ptr<function, f32>) -> vec4<f32> {\nvar _param: i32;\nvar _param1: vec3<f32>;\nlet _e = (*_at);\nlet _e1 = (*_layer);\n_param = (*_which);","_param1 = vec3<f32>(_e.x, _e.y, _e1);\nlet _e2 = customAmong((&_param), (&_param1));\nreturn _e2;\n}","fn customTexel(_at: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _param: i32;\n_param = 0i;\nlet _e = customHas((&_param));\nif _e {\nlet _e1 = (*_at);","let _e2 = vec3<f32>(_e1.x, _e1.y, 0f);","return textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n}\nreturn vec4<f32>(1f, 1f, 1f, 1f);\n}","fn customPicture(_at: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _param: vec2<f32>;\n_param = (*_at);\nlet _e = customTexel((&_param));\nreturn _e;\n}","fn customSurface(_albedo: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _metal: ptr<function, f32>, _normal: ptr<function, vec3<f32>>, _alpha: ptr<function, f32>, _glow: ptr<function, vec3<f32>>, _position: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>, _toEye: ptr<function, vec3<f32>>, _values: ptr<function, vec4<f32>>, _more: ptr<function, vec4<f32>>) {\nvar _texel: vec4<f32>;\nvar _param: vec2<f32>;\nvar _param1: i32;\nvar _param2: vec2<f32>;","var _param3: f32;\nvar _param4: i32;\nvar _param5: vec2<f32>;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: i32;\nvar _param9: vec2<f32>;\nvar _param10: f32;\nvar _param11: vec2<f32>;","var _param12: vec2<f32>;\n_param = (*_uv);\nlet _e = customPicture((&_param));\n_param1 = 1i;\n_param2 = (*_uv);\n_param3 = (*_more)[1u];\nlet _e1 = customPictureOf((&_param1), (&_param2), (&_param3));\n_param4 = 2i;","_param5 = (*_uv);\n_param6 = (*_more)[1u];\n_param7 = (*_more)[0u];\nlet _e2 = customPictureLod((&_param4), (&_param5), (&_param6), (&_param7));\n_param8 = 3i;\n_param9 = (*_uv);\n_param10 = (*_more)[1u];\n_param11 = (*_toEye).xy;\n_param12 = (*_toEye).yz;\nlet _e3 = customPictureGrad((&_param8), (&_param9), (&_param10), (&_param11), (&_param12));\n_texel = (((_e * _e1) * _e2) * _e3);\n(*_albedo) = ((*_albedo) * (_texel.xyz * (*_values)[0u]));","(*_roughness) = ((*_roughness) * (*_values)[1u]);","(*_metal) = ((*_metal) * (*_values)[2u]);\n(*_normal) = normalize(((*_normal) + ((*_toEye) * (*_more)[0u])));\n(*_alpha) = ((*_alpha) * _texel[3u]);\n(*_glow) = ((*_position) * (*_more)[2u]);","fn iridescentMask(_uv: ptr<function, vec2<f32>>) -> f32 {\nvar _source: f32;\nvar _at: vec3<f32>;\nvar _texel: vec4<f32>;\nvar _local: vec4<f32>;\nvar _local1: vec4<f32>;\nvar _local2: vec4<f32>;\n_source = (unnamed_1.uIridescence[2i][0u]);\nif (_source < 0.5f) {\nreturn 1f;\n}\nlet _e = (*_uv);\n_at = vec3<f32>(_e.x, _e.y, (unnamed_1.uIridescence[2i][1u]));\nif (_source < 1.5f) {","let _e1 = _at;\n_local = textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z));\n} else {\nif (_source < 2.5f) {\nlet _e2 = _at;\n_local1 = textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n} else {\nif (_source < 3.5f) {\nlet _e3 = _at;\n_local2 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z));\n} else {\nlet _e4 = _at;\n_local2 = textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z));","}\n_local1 = _local2;\n}\n_local = _local1;\n}\n_texel = _local;","return (_texel[i32(((unnamed_1.uIridescence[2i][2u]) + 0.5f))]);\n}","fn iridescentBase(_base: ptr<function, vec3<f32>>, _n: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _toEye: vec3<f32>;\nvar _halfway: vec3<f32>;\nvar _span: f32;\nvar _nh: f32;\nvar _local: f32;\nvar _sheen: f32;\nvar _local1: f32;\nvar _nv: f32;\nvar _own: vec2<f32>;\nvar _x: f32;\nvar _t: f32;\nvar _at: f32;\nvar _below: i32;\nvar _o: vec3<f32>;\nvar _blended: vec3<f32>;\nvar _param: vec2<f32>;\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_halfway = (_toEye + unnamed_1.uIridescence[0i].xyz);\n_span = length(_halfway);\nif (_span > 0f) {\n_local = dot((*_n), (_halfway / vec3(_span)));\n} else {\n_local = 0f;\n}\n_nh = _local;\nif (_nh > 0f) {\n_local1 = clamp(pow(_nh, (unnamed_1.uIridescence[1i][0u])), 0f, 1f);","} else {\n_local1 = 0f;\n}\n_sheen = _local1;","_nv = dot((*_n), _toEye);\n_own = ((vUv_1.xy * unnamed_1.uIridescence[3i].xy) + unnamed_1.uIridescence[3i].zw);\n_x = ((_nv + _own[0u]) + ((unnamed_1.uIridescence[0i][3u]) * (_sheen - _nv)));\n_t = clamp(fract((_x * (unnamed_1.uIridescence[1i][1u]))), 0f, 1f);","_at = (_t * 31f);\n_below = min(i32(floor(_at)), 30i);","_o = mix((unnamed_1.uIridescence[(4i + _below)]).xyz, (unnamed_1.uIridescence[(5i + _below)]).xyz, vec3((_at - f32(_below))));\n_blended = mix((((*_base) * 2f) * _o), (vec3(1f) - (((vec3(1f) - (*_base)) * 2f) * (vec3(1f) - _o))), step(vec3(0.5f), (*_base)));\nlet _e = (*_base);\nlet _e1 = _blended;\nlet _e2 = (*_base);\nlet _e3 = _x;\n_param = (*_uv);\nlet _e4 = iridescentMask((&_param));","return (_e + ((_e1 - _e2) * ((_e3 * _e4) * (unnamed_1.uIridescence[1i][2u]))));\n}","fn iridescent() -> bool {","return ((unnamed_1.uIridescence[1i][3u]) > 0.5f);\n}","fn overlayRimBase(_base: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>, _n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _weight: f32;\nvar _param: vec2<f32>;\nvar _param1: vec3<f32>;\nvar _phi: bool;\nlet _e = ((unnamed_1.uOverlay[0i][3u]) <= 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((unnamed_1.uOverlay[4i][2u]) < 0.5f);\n}\nif _phi {\nreturn (*_base);\n}\nlet _e1 = unnamed_1.uOverlay[0i][3u];\n_param = (*_uv);\n_param1 = (*_n);\nlet _e2 = overlayRimWeight((&_param), (&_param1));\n_weight = clamp((_e1 * _e2), 0f, 1f);\nreturn mix((*_base), unnamed_1.uOverlay[0i].xyz, vec3(_weight));\n}","fn surfaceHeight(_rgb: ptr<function, vec3<f32>>) -> f32 {\nreturn dot((*_rgb), vec3<f32>(0.2126f, 0.7152f, 0.0722f));\n}","fn grainHash(_p: ptr<function, vec3<f32>>) -> f32 {\n(*_p) = fract(((*_p) * 0.1031f));","(*_p) = ((*_p) + vec3(dot((*_p), ((*_p).zyx + vec3(31.32f)))));\nreturn fract((((*_p)[0u] + (*_p)[1u]) * (*_p)[2u]));\n}","fn grain(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _i: vec3<f32>;\nvar _f: vec3<f32>;\nvar _u: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;","_i = floor((*_p));\n_f = fract((*_p));\n_u = ((_f * _f) * (vec3(3f) - (_f * 2f)));\n_param = (_i + vec3<f32>(0f, 0f, 0f));\nlet _e = grainHash((&_param));\n_param1 = (_i + vec3<f32>(1f, 0f, 0f));\nlet _e1 = grainHash((&_param1));\nlet _e2 = _u[0u];\n_param2 = (_i + vec3<f32>(0f, 1f, 0f));\nlet _e3 = grainHash((&_param2));\n_param3 = (_i + vec3<f32>(1f, 1f, 0f));\nlet _e4 = grainHash((&_param3));\nlet _e5 = _u[0u];","let _e6 = _u[1u];\n_param4 = (_i + vec3<f32>(0f, 0f, 1f));\nlet _e7 = grainHash((&_param4));\n_param5 = (_i + vec3<f32>(1f, 0f, 1f));\nlet _e8 = grainHash((&_param5));\nlet _e9 = _u[0u];","_param6 = (_i + vec3<f32>(0f, 1f, 1f));\nlet _e10 = grainHash((&_param6));\n_param7 = (_i + vec3<f32>(1f, 1f, 1f));\nlet _e11 = grainHash((&_param7));","return mix(mix(mix(_e, _e1, _e2), mix(_e3, _e4, _e5), _e6), mix(mix(_e7, _e8, _e9), mix(_e10, _e11, _u[0u]), _u[1u]), _u[2u]);\n}","fn detailRegion(_uv: ptr<function, vec2<f32>>) -> i32 {\nvar _last: i32;\nvar _size: vec2<i32>;\nvar _texel: vec2<i32>;\nvar _region: i32;\n_last = (i32((unnamed_1.uDetail[0i][0u])) - 1i);\nif ((unnamed_1.uDetail[0i][1u]) < 0f) {\nreturn 0i;\n}\n_size = vec2<i32>(textureDimensions(uOrmMap_t, 0i)).xy;\n_texel = clamp(vec2<i32>(floor((fract((*_uv)) * vec2<f32>(_size)))), vec2<i32>(0i, 0i), (_size - vec2(1i)));\nlet _e = _texel;\nlet _e1 = vec3<i32>(_e.x, _e.y, i32((unnamed_1.uDetail[0i][1u])));\n_region = i32(((textureLoad(uOrmMap_t, vec2<i32>(_e1.x, _e1.y), i32(_e1.z), 0i).x * 255f) + 0.5f));\nreturn clamp(_region, 0i, _last);\n}","fn detailSlopes(_region: ptr<function, i32>, _uv: ptr<function, vec2<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>, _much: ptr<function, f32>, _occlusion: ptr<function, f32>) -> vec2<f32> {\nvar _picks: vec4<f32>;\nvar _place: vec4<f32>;\nvar _at: vec2<f32>;","var _gx: vec2<f32>;\nvar _gy: vec2<f32>;\nvar _d: vec3<f32>;","var _local: f32;\nvar _held: f32;\n_picks = (unnamed_1.uDetail[(1i + ((*_region) * 2i))]);\n_place = (unnamed_1.uDetail[(2i + ((*_region) * 2i))]);\n_at = (((*_uv) * _place.xy) + _place.zw);\n_gx = ((*_dx) * _place.xy);\n_gy = ((*_dy) * _place.xy);\nlet _e = _at;\nlet _e1 = vec3<f32>(_e.x, _e.y, _picks[0u]);\n_d = ((textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), _gx, _gy).xyz * 2f) - vec3(1f));\nif (_d[2u] > 0f) {\n_local = _d[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_d.xy, _d.xy))));\n}\n_d[2u] = _local;\nif (_picks[1u] >= 0f) {\nlet _e2 = _at;\nlet _e3 = vec3<f32>(_e2.x, _e2.y, _picks[1u]);\n_held = textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), _gx, _gy).x;\n(*_occlusion) = ((*_occlusion) * mix(1f, _held, (_picks[3u] * (*_much))));\n}\nreturn (_d.xy * ((_picks[2u] * (*_much)) / max(_d[2u], 0.1f)));\n}","fn surfaceDetail(_n: ptr<function, vec3<f32>>, _occlusion: ptr<function, f32>, _uv: ptr<function, vec2<f32>>) {\nvar _along: vec2<f32>;\nvar _frame: mat3x3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec2<f32>;","var _param3: vec4<f32>;\nvar _param4: i32;\nvar _dx: vec2<f32>;\nvar _dy: vec2<f32>;\nvar _folds: vec2<f32>;\nvar _which: i32;\nvar _from: f32;\nvar _squeezed: f32;\nvar _much: f32;\nvar _fold: i32;\nvar _local: i32;\nvar _param5: i32;\nvar _param6: vec2<f32>;\nvar _param7: vec2<f32>;\nvar _param8: vec2<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _region: i32;\nvar _param11: vec2<f32>;","var _picks: vec4<f32>;\nvar _place: vec4<f32>;\nvar _at: vec2<f32>;","var _local1: f32;\nvar _held: f32;\nlet _e = (*_uv);\nlet _e1 = reliefShift();\n_along = (_e - _e1);","_param = (*_n);\n_param1 = vWorldPos_1;\n_param2 = _along;\n_param3 = vTangent_1;\n_param4 = vHasTangents_1;\nlet _e2 = tangentFrame((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\n_frame = _e2;\n_dx = dpdx(_along);\n_dy = dpdy(_along);\n_folds = vec2<f32>(0f, 0f);\nif ((unnamed_1.uDetail[0i][2u]) > 0f) {\n_which = i32((unnamed_1.uDetail[0i][2u]));\n_from = (floor((unnamed_1.uDetail[0i][3u])) * 0.001f);\n_squeezed = (vLightPos_1[3u] - 1f);\n_much = smoothstep(_from, max(fract((unnamed_1.uDetail[0i][3u])), (_from + 0.001f)), abs(_squeezed));\nif (_squeezed > 0f) {\nlet _e3 = _which;\n_local = (_e3 - (i32(floor((f32(_e3) / f32(32i)))) * 32i));","} else {\n_local = (_which / 32i);\n}\n_fold = (_local - 1i);\nif ((_much > 0f) && (_fold >= 0i)) {\n_param5 = _fold;\n_param6 = (*_uv);","_param7 = _dx;\n_param8 = _dy;\n_param9 = _much;\n_param10 = (*_occlusion);\nlet _e4 = detailSlopes((&_param5), (&_param6), (&_param7), (&_param8), (&_param9), (&_param10));","(*_occlusion) = _param10;\n_folds = _e4;\n}\n}\nif ((unnamed_1.uDetail[0i][0u]) <= 0f) {\nlet _e5 = _folds;\n(*_n) = normalize((_frame * vec3<f32>(_e5.x, _e5.y, 1f)));\nreturn;\n}\n_param11 = (*_uv);\nlet _e6 = detailRegion((&_param11));\n_region = _e6;\n_picks = (unnamed_1.uDetail[(1i + (_region * 2i))]);\n_place = (unnamed_1.uDetail[(2i + (_region * 2i))]);\n_at = (((*_uv) * _place.xy) + _place.zw);\n_gx = (_dx * _place.xy);","_gy = (_dy * _place.xy);\nlet _e7 = _at;\nlet _e8 = vec3<f32>(_e7.x, _e7.y, _picks[0u]);\n_d = ((textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e8.x, _e8.y), i32(_e8.z), _gx, _gy).xyz * 2f) - vec3(1f));\nif (_d[2u] > 0f) {\n_local1 = _d[2u];\n} else {\n_local1 = sqrt(max(0f, (1f - dot(_d.xy, _d.xy))));\n}\n_d[2u] = _local1;\nlet _e9 = ((_d.xy * _picks[2u]) + (_folds * _d[2u]));\n_d = normalize(vec3<f32>(_e9.x, _e9.y, max(_d[2u], 0.0001f)));\n(*_n) = normalize((_frame * _d));\nif (_picks[1u] >= 0f) {\nlet _e10 = _at;\nlet _e11 = vec3<f32>(_e10.x, _e10.y, _picks[1u]);\n_held = textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e11.x, _e11.y), i32(_e11.z), _gx, _gy).x;\n(*_occlusion) = ((*_occlusion) * mix(1f, _held, _picks[3u]));\n}\nreturn;\n}","fn detailed() -> bool {\nvar _phi: bool;\nlet _e = ((unnamed_1.uDetail[0i][0u]) > 0f);","_phi = _e;\nif !(_e) {\n_phi = ((unnamed_1.uDetail[0i][2u]) > 0f);\n}\nreturn _phi;\n}","fn overlayWrinkle(_mapped: ptr<function, vec3<f32>>, _unmapped: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _tbn: mat3x3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec2<f32>;","var _param3: vec4<f32>;\nvar _param4: i32;\nvar _a: vec3<f32>;\nvar _param5: vec4<f32>;\nvar _param6: vec2<f32>;\nvar _b: vec3<f32>;\nvar _param7: vec4<f32>;\nvar _param8: vec2<f32>;\nvar _weight: f32;\nvar _wrinkle: vec3<f32>;\nvar _param9: vec4<f32>;\nvar _param10: vec2<f32>;\nvar _local: f32;\nvar _phi: bool;\nlet _e = ((unnamed_1.uOverlay[10i][0u]) <= 0f);\n_phi = _e;\nif !(_e) {\nlet _e1 = overlayImagesBound();\n_phi = !(_e1);\n}\nif _phi {\nreturn (*_mapped);\n}\n_param = (*_unmapped);\n_param1 = vWorldPos_1;\n_param2 = vUv_1.xy;\n_param3 = vTangent_1;\n_param4 = vHasTangents_1;\nlet _e2 = tangentFrame((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\n_tbn = _e2;\n_param5 = unnamed_1.uOverlay[11i];\n_param6 = (*_uv);","let _e3 = overlayImage((&_param5), (&_param6));","_a = _e3.xyz;\n_param7 = unnamed_1.uOverlay[12i];\n_param8 = (*_uv);\nlet _e4 = overlayImage((&_param7), (&_param8));\n_b = _e4.xyz;\nlet _e5 = unnamed_1.uOverlay[14i].xy;\n_weight = clamp((dot(_a, unnamed_1.uOverlay[13i].xyz) + dot(_b, vec3<f32>((unnamed_1.uOverlay[13i][3u]), _e5.x, _e5.y))), 0f, 1f);\n_param9 = unnamed_1.uOverlay[10i];\n_param10 = (*_uv);\nlet _e6 = overlayImage((&_param9), (&_param10));\n_wrinkle = ((_e6.xyz * 2f) - vec3(1f));\nif (_wrinkle[2u] > 0f) {\n_local = _wrinkle[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_wrinkle.xy, _wrinkle.xy))));\n}\n_wrinkle[2u] = _local;\nreturn normalize(mix((*_mapped), normalize((_tbn * _wrinkle)), vec3(_weight)));\n}","fn reliefNormal(_n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _size: vec2<i32>;\nvar _local: vec2<i32>;\nvar _e: vec2<f32>;\nvar _alongU: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;","var _param3: vec2<f32>;\nvar _param4: vec2<f32>;\nvar _param5: vec2<f32>;\nvar _alongV: f32;\nvar _param6: vec2<f32>;\nvar _param7: vec2<f32>;\nvar _param8: vec2<f32>;\nvar _param9: vec2<f32>;\nvar _param10: vec2<f32>;\nvar _param11: vec2<f32>;","var _slope: vec3<f32>;\nvar _local1: vec3<f32>;\nvar _level: vec3<f32>;\nvar _local2: vec3<f32>;\nlet _e1 = relieved();\nif !(_e1) {\nreturn (*_n);\n}\nif (unnamed_1.uNormalStrength <= 0f) {\nif ((i32((unnamed_1.uReliefMap[0i][1u])) & 1i) != 0i) {\n_local = vec2<i32>(textureDimensions(uNormalMap_t, 0i)).xy;\n} else {\n_local = vec2<i32>(textureDimensions(uModelMap_t, 0i)).xy;\n}\n_size = _local;\n_e = max((vec2(1f) / vec2<f32>(_size)), ((abs(rDx) + abs(rDy)) * 0.5f));\n_param = (rAt + vec2<f32>(_e[0u], 0f));\n_param1 = rDx;","_param2 = rDy;\nlet _e2 = reliefDepth((&_param), (&_param1), (&_param2));\n_param3 = (rAt - vec2<f32>(_e[0u], 0f));\n_param4 = rDx;\n_param5 = rDy;\nlet _e3 = reliefDepth((&_param3), (&_param4), (&_param5));\n_alongU = (_e2 - _e3);\n_param6 = (rAt + vec2<f32>(0f, _e[1u]));\n_param7 = rDx;\n_param8 = rDy;","let _e4 = reliefDepth((&_param6), (&_param7), (&_param8));\n_param9 = (rAt - vec2<f32>(0f, _e[1u]));\n_param10 = rDx;\n_param11 = rDy;","let _e5 = reliefDepth((&_param9), (&_param10), (&_param11));\n_alongV = (_e4 - _e5);","_slope = (((rU * (_alongU / _e[0u])) + (rV * (_alongV / _e[1u]))) * (rMetres * 0.5f));\n_slope = (_slope * min(1f, (3f / max(length(_slope), 0.00001f))));\nlet _e6 = (*_n);\nif (dot((*_n), rOut) < 0f) {\n_local1 = -(_slope);\n} else {\n_local1 = _slope;\n}\n(*_n) = normalize((_e6 + _local1));\n}\nif (dot((*_n), rOut) < 0f) {\n_local2 = -(rOut);\n} else {\n_local2 = rOut;\n}\n_level = _local2;\nreturn normalize(mix((*_n), _level, vec3(rWet)));\n}","fn normalRead(_at: ptr<function, vec3<f32>>, _times: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _phi: bool;\n_phi = SURFACE_RELIEF;","return textureSampleGrad(uNormalMap_t, uNormalMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (rDx * (*_times)), (rDy * (*_times)));\n}","let _e2 = (*_at);\nreturn textureSample(uNormalMap_t, uNormalMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n}","fn layerStrengthen(_i: ptr<function, i32>, _texel: ptr<function, vec3<f32>>) -> vec3<f32> {","let _e = ((*_texel).xy * (unnamed_1.uLayerLooks[(2i + ((*_i) * 2i))][3u]));\nreturn normalize(vec3<f32>(_e.x, _e.y, max((*_texel)[2u], 0.0001f)));","return (*_texel);","fn layerNormalTexel(_at: ptr<function, vec3<f32>>, _times: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _t: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _local: f32;\n_param = (*_at);\n_param1 = (*_times);\nlet _e = normalRead((&_param), (&_param1));\n_t = ((_e.xyz * 2f) - vec3(1f));\nif (_t[2u] > 0f) {\n_local = _t[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_t.xy, _t.xy))));\n}\n_t[2u] = _local;\nreturn _t;\n}","fn layeredTexel() -> vec3<f32> {\nvar _sum: vec3<f32>;\nvar _i: i32;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: i32;\nvar _param5: vec3<f32>;\nvar _param6: i32;\nvar _len: f32;","var _local: vec3<f32>;\n_sum = vec3<f32>(0f, 0f, 0f);\n_i = 0i;\nloop {\nif (_i < 5i) {\nif (f32(_i) >= (unnamed_1.uLayers[1i][1u])) {\nbreak;\n}\n_param = _i;\nlet _e = layerAt((&_param));\n_param1 = _i;","let _e1 = layerTimes((&_param1));\n_param2 = _e;\n_param3 = _e1;\nlet _e2 = layerNormalTexel((&_param2), (&_param3));\n_param4 = _i;\n_param5 = _e2;\nlet _e3 = layerStrengthen((&_param4), (&_param5));\n_param6 = _i;\nlet _e4 = layerShare((&_param6));","_sum = (_sum + (_e3 * _e4));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_len = length(_sum);\nif (_len > 0.00001f) {\n_local = (_sum / vec3(_len));\n} else {\n_local = vec3<f32>(0f, 0f, 1f);\n}\nreturn _local;\n}","fn layerExtras() -> f32 {","return (unnamed_1.uLayerLooks[1i][1u]);","return (unnamed_1.uLayers[1i][1u]);\n}","fn layeredMeshTexel() -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: vec2<f32>;\nlet _e = vUv_1;\nlet _e1 = reliefShift();\nlet _e2 = (_e.xy + _e1);\nlet _e3 = layerExtras();\n_param = vec3<f32>(_e2.x, _e2.y, _e3);\n_param1 = vec2<f32>(1f, 1f);\nlet _e4 = layerNormalTexel((&_param), (&_param1));\nreturn _e4;\n}","fn layeredMeshNormal() -> bool {","return ((unnamed_1.uLayers[2i][1u]) > 0.5f);\n}","fn triplanarTexel(_at: ptr<function, vec2<f32>>, _layer: ptr<function, f32>) -> vec3<f32> {\nvar _t: vec3<f32>;\nvar _local: f32;\nlet _e = (*_at);\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_t = ((textureSample(uNormalMap_t, uNormalMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z)).xyz * 2f) - vec3(1f));\nif (_t[2u] > 0f) {\n_local = _t[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_t.xy, _t.xy))));\n}\n_t[2u] = _local;\nreturn _t;\n}","fn triplanarNormal(_n: ptr<function, vec3<f32>>, _layer: ptr<function, f32>) -> vec3<f32> {\nvar _w: vec3<f32>;\nvar _p: vec3<f32>;\nvar _tx: vec3<f32>;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _ty: vec3<f32>;\nvar _param2: vec2<f32>;","var _param3: f32;\nvar _tz: vec3<f32>;","var _param4: vec2<f32>;\nvar _param5: f32;\nvar _blended: vec3<f32>;\nlet _e = triplanarWeights();\n_w = _e;\n_p = (vWorldPos_1 * unnamed_1.uWorldUv[1u]);\n_param = _p.zy;\n_param1 = (*_layer);\nlet _e1 = triplanarTexel((&_param), (&_param1));\n_tx = _e1;\n_param2 = _p.xz;\n_param3 = (*_layer);\nlet _e2 = triplanarTexel((&_param2), (&_param3));\n_ty = _e2;\n_param4 = _p.xy;\n_param5 = (*_layer);\nlet _e3 = triplanarTexel((&_param4), (&_param5));\n_tz = _e3;\nlet _e4 = (_tx.xy + (*_n).zy);\n_tx = vec3<f32>(_e4.x, _e4.y, (abs(_tx[2u]) * (*_n)[0u]));\nlet _e5 = (_ty.xy + (*_n).xz);\n_ty = vec3<f32>(_e5.x, _e5.y, (abs(_ty[2u]) * (*_n)[1u]));\nlet _e6 = (_tz.xy + (*_n).xy);\n_tz = vec3<f32>(_e6.x, _e6.y, (abs(_tz[2u]) * (*_n)[2u]));\n_blended = normalize((((_tx.zyx * _w[0u]) + (_ty.xzy * _w[1u])) + (_tz * _w[2u])));\nreturn normalize(mix((*_n), _blended, vec3(unnamed_1.uNormalStrength)));\n}","fn normalMapped(_n: ptr<function, vec3<f32>>, _at: ptr<function, vec3<f32>>, _frameAt: ptr<function, vec2<f32>>, _hasTangents: ptr<function, i32>) -> vec3<f32> {","var _param: vec3<f32>;\nvar _param1: f32;","var _under: vec3<f32>;\nvar _meshFrame: mat3x3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec2<f32>;\nvar _param5: vec4<f32>;\nvar _param6: i32;\nvar _layeredFrame: mat3x3<f32>;\nvar _param7: vec3<f32>;","var _param8: vec3<f32>;\nvar _param9: vec2<f32>;\nvar _param10: vec4<f32>;\nvar _param11: i32;","var _mapped: vec3<f32>;\nvar _param12: vec3<f32>;\nvar _param13: vec2<f32>;\nvar _local: f32;\nvar _tbn: mat3x3<f32>;\nvar _param14: vec3<f32>;","var _param15: vec3<f32>;\nvar _param16: vec2<f32>;\nvar _param17: vec4<f32>;\nvar _param18: i32;\nvar _phi: bool;\nvar _phi1: bool;\n_phi = WORLD_UVS;","let _e = triplanar();","_phi = _e;","if _phi {\n_param = (*_n);\n_param1 = (*_at)[2u];\nlet _e1 = triplanarNormal((&_param), (&_param1));\nreturn _e1;\n}","if _phi1 {\n_under = (*_n);\nlet _e3 = layeredMeshNormal();\nif _e3 {\n_param2 = (*_n);\n_param3 = vWorldPos_1;\n_param4 = vUv_1.xy;\n_param5 = vTangent_1;\n_param6 = vHasTangents_1;\nlet _e4 = tangentFrame((&_param2), (&_param3), (&_param4), (&_param5), (&_param6));\n_meshFrame = _e4;\nlet _e5 = _meshFrame;\nlet _e6 = layeredMeshTexel();\n_under = normalize((_e5 * _e6));\n}\n_param7 = _under;\n_param8 = vWorldPos_1;\n_param9 = (*_frameAt);\n_param10 = vTangent_1;\n_param11 = (*_hasTangents);\nlet _e7 = tangentFrame((&_param7), (&_param8), (&_param9), (&_param10), (&_param11));\n_layeredFrame = _e7;\nlet _e8 = (*_n);\nlet _e9 = _layeredFrame;\nlet _e10 = layeredTexel();\nreturn normalize(mix(_e8, normalize((_e9 * _e10)), vec3(unnamed_1.uNormalStrength)));\n}","_param12 = (*_at);\n_param13 = vec2<f32>(1f, 1f);\nlet _e11 = normalRead((&_param12), (&_param13));\n_mapped = ((_e11.xyz * 2f) - vec3(1f));\nif (_mapped[2u] > 0f) {\n_local = _mapped[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_mapped.xy, _mapped.xy))));\n}\n_mapped[2u] = _local;","_param14 = (*_n);","_param15 = vWorldPos_1;\n_param16 = (*_frameAt);","_param17 = vTangent_1;\n_param18 = (*_hasTangents);\nlet _e12 = tangentFrame((&_param14), (&_param15), (&_param16), (&_param17), (&_param18));","_tbn = _e12;\nreturn normalize(mix((*_n), normalize((_tbn * _mapped)), vec3(unnamed_1.uNormalStrength)));\n}","fn fxWindows(_at: ptr<function, vec3<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>, _mask: ptr<function, f32>) -> vec4<f32> {\nvar _glass: f32;\nvar _local: f32;\nvar _g: vec2<f32>;\nvar _local1: vec2<f32>;\nvar _share: f32;\nvar _lit: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _local2: f32;\nvar _own: bool;\nvar _glow: vec3<f32>;\nvar _local3: vec3<f32>;\nvar _tangentLength: f32;\nvar _t: vec3<f32>;\nvar _v: vec3<f32>;\nvar _d: vec3<f32>;","var _across: vec2<f32>;","var _travel: f32;\nvar _depth: f32;\nvar _picture: vec2<f32>;\nvar _local4: vec3<f32>;\nif (fx0_[2u] > 0f) {\n_local = (1f - (*_mask));","} else {\n_local = 1f;\n}\n_glass = _local;","_g = ((*_at).xy * fx0_.xy);","_local1 = fract(_g);\n_share = (floor(((max(unnamed_2.uSurfaceScene[2u], unnamed_2.uSurfaceScene[3u]) * 10f) + 0.5f)) / 10f);\n_param = floor(_g);\n_param1 = fx0_[3u];\nlet _e = fxHash((&_param), (&_param1));\nlet _e1 = _share;\nif (fx1_[0u] > 0f) {\n_local2 = fx1_[2u];\n} else {\n_local2 = 1f;\n}\n_lit = select(0f, 1f, (_e < (_e1 * _local2)));\nfxRoom = fx2_.xyz;\n_own = (vEmissiveColor_1[0u] >= 0f);\nif _own {\n_local3 = vEmissiveColor_1;","} else {\n_local3 = fx2_.xyz;\n}\n_glow = _local3;\n_tangentLength = length(vTangent_1.xyz);\nif ((fx1_[0u] > 0f) && (_tangentLength > 0.0001f)) {","_t = (vTangent_1.xyz / vec3(_tangentLength));","_v = normalize((vWorldPos_1 - unnamed_2.uCameraPos));\n_d = vec3<f32>(dot(_v, _t), (dot(_v, cross(fxNormal, _t)) * sign((vTangent_1[3u] + 0.5f))), (min(dot(_v, fxNormal), -0.001f) / max(fx1_[1u], 0.05f)));\n_across = ((step(vec2(0f), _d.xy) - _local1) / (sign((_d.xy + vec2(0.000000001f))) * max(abs(_d.xy), vec2(0.00001f))));\n_travel = min(min(_across[0u], _across[1u]), (-1f / _d[2u]));\n_depth = min((-(_d[2u]) * _travel), 1f);\n_picture = (vec2(0.5f) + (((_local1 + (_d.xy * _travel)) - vec2(0.5f)) / vec2((1f + _depth))));\nlet _e2 = _picture;\nlet _e3 = vec3<f32>(_e2.x, _e2.y, (fx1_[0u] - 1f));\nfxRoom = textureSampleGrad(uAlbedo_t, uAlbedo_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), (((*_dx) * fx0_.xy) * 0.5f), (((*_dy) * fx0_.xy) * 0.5f)).xyz;\nif _own {\n_local4 = (fxRoom * vEmissiveColor_1);\n} else {\n_local4 = fxRoom;\n}\n_glow = _local4;\n}\nlet _e4 = (_glow * ((_lit * fx1_[3u]) * _glass));\nreturn vec4<f32>(_e4.x, _e4.y, _e4.z, _glass);","fn fxNoise(_p: ptr<function, vec2<f32>>) -> f32 {\nvar _i: vec2<f32>;","var _u: vec2<f32>;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: vec2<f32>;","var _param3: f32;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _param6: vec2<f32>;\nvar _param7: f32;\n_i = floor((*_p));\n_u = smoothstep(vec2(0f), vec2(1f), fract((*_p)));\n_param = _i;\n_param1 = 0f;\nlet _e = fxHash((&_param), (&_param1));\n_param2 = (_i + vec2<f32>(1f, 0f));\n_param3 = 0f;\nlet _e1 = fxHash((&_param2), (&_param3));\nlet _e2 = _u[0u];\n_param4 = (_i + vec2<f32>(0f, 1f));\n_param5 = 0f;\nlet _e3 = fxHash((&_param4), (&_param5));\n_param6 = (_i + vec2<f32>(1f, 1f));\n_param7 = 0f;\nlet _e4 = fxHash((&_param6), (&_param7));\nreturn mix(mix(_e, _e1, _e2), mix(_e3, _e4, _u[0u]), _u[1u]);\n}","fn fxWeather(_world: ptr<function, vec3<f32>>, _albedo: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>) -> vec4<f32> {\nvar _fade: f32;\nvar _local: f32;\nvar _blotch: f32;\nvar _param: vec2<f32>;\nvar _dust: f32;\nvar _grime: f32;\nvar _streak: f32;\nvar _param1: vec2<f32>;\nvar _wet: f32;\nif (fx3_[3u] > 0f) {","_local = (1f - smoothstep((fx3_[3u] * 0.5f), fx3_[3u], fxDistance));\n} else {\n_local = 1f;\n}\n_fade = _local;\nif (((fx3_[0u] + fx3_[1u]) + fx3_[2u]) > 0f) {\n_param = (((*_world).xz * 0.35f) + vec2(((*_world)[1u] * 0.2f)));\nlet _e = fxNoise((&_param));\n_blotch = _e;\n_dust = (((fx3_[0u] * smoothstep(0.35f, 0.9f, fxNormal[1u])) * (0.5f + (0.5f * _blotch))) * _fade);\n_grime = ((fx3_[1u] * ((0.55f - (0.55f * smoothstep(0f, 2.5f, (*_world)[1u]))) + (0.45f * _blotch))) * _fade);\nlet _e1 = fx3_[2u];\nlet _e2 = fxNormal[1u];\n_param1 = vec2<f32>((((*_world)[0u] + (*_world)[2u]) * 2.5f), ((*_world)[1u] * 0.15f));\nlet _e3 = fxNoise((&_param1));\n_streak = (((_e1 * (1f - abs(_e2))) * _e3) * _fade);\n(*_albedo) = (mix((*_albedo), vec3<f32>(0.56f, 0.53f, 0.48f), vec3((_dust * 0.6f))) * ((1f - (0.5f * _grime)) - (0.35f * _streak)));\n(*_roughness) = mix((*_roughness), 1f, clamp((0.5f * (_dust + _grime)), 0f, 1f));","}\n_wet = ((unnamed_2.uSurfaceScene[1u] * (1f - fx2_[3u])) * mix(0.35f, 1f, smoothstep(0.2f, 0.8f, fxNormal[1u])));\nlet _e4 = ((*_albedo) * (1f - (0.45f * _wet)));\nreturn vec4<f32>(_e4.x, _e4.y, _e4.z, mix((*_roughness), 0.08f, _wet));\n}","fn reliefSurface(_albedo: ptr<function, vec3<f32>>, _occlusion: ptr<function, f32>, _roughness: ptr<function, f32>, _metal: ptr<function, f32>) {\nvar _around: f32;\nvar _mean: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;","var _damp: f32;\nvar _colour: i32;\nvar _murk: vec3<f32>;\nvar _still: f32;\nlet _e = relieved();\nif !(_e) {\nreturn;\n}\nif (unnamed_1.uMaterialFlags[1u] == 0i) {\n_around = (4f * rMetres);\nlet _e1 = _around;\nlet _e2 = rU;\nlet _e3 = _around;\nlet _e4 = rV;","_param = rAt;","_param1 = vec2<f32>((_e1 * length(_e2)), 0f);\n_param2 = vec2<f32>(0f, (_e3 * length(_e4)));\nlet _e5 = reliefDepth((&_param), (&_param1), (&_param2));\n_mean = _e5;\n(*_occlusion) = ((*_occlusion) * (1f - (0.7f * clamp((rDeep - _mean), 0f, 1f))));\n}\nlet _e6 = reliefWaters();\nif !(_e6) {\nreturn;\n}\n_damp = (1f - smoothstep(0f, 0.2f, ((unnamed_1.uReliefMap[1i][1u]) - rDeep)));\n(*_albedo) = ((*_albedo) * (1f - ((0.3f * _damp) * (1f - (*_metal)))));\n(*_roughness) = ((*_roughness) * (1f - (0.35f * _damp)));\n_colour = i32((unnamed_1.uReliefMap[1i][3u]));\n_murk = (vec3<f32>(f32((_colour >> bitcast<u32>(16i))), f32(((_colour >> bitcast<u32>(8i)) & 255i)), f32((_colour & 255i))) / vec3(255f));","(*_albedo) = mix((*_albedo), mix((_murk * _murk), (*_albedo), vec3(exp((-(rUnder) / (unnamed_1.uReliefMap[1i][2u]))))), vec3(rWet));\n_still = ((rWet * rWet) * rWet);","(*_roughness) = mix((*_roughness), 0.04f, _still);\n(*_metal) = ((*_metal) * (1f - rWet));\n(*_occlusion) = mix((*_occlusion), 1f, rWet);\nlet _e7 = surfaceSpecular;\nlet _e8 = _still;\nlet _e9 = physicalSpecular();\nsurfaceSpecular = max(_e7, (_e8 * select(0.6f, 0.02f, _e9)));\nreturn;\n}","fn ormRead(_at: ptr<function, vec3<f32>>, _times: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _phi: bool;\n_phi = SURFACE_RELIEF;","return textureSampleGrad(uOrmMap_t, uOrmMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (rDx * (*_times)), (rDy * (*_times)));\n}","let _e2 = (*_at);\nreturn textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n}","fn triplanarOrm(_layer: ptr<function, f32>) -> vec3<f32> {\nvar _w: vec3<f32>;\nvar _p: vec3<f32>;\nlet _e = triplanarWeights();\n_w = _e;\n_p = (vWorldPos_1 * unnamed_1.uWorldUv[1u]);\nlet _e1 = _p.zy;\nlet _e2 = vec3<f32>(_e1.x, _e1.y, (*_layer));\nlet _e3 = _p.xz;\nlet _e4 = vec3<f32>(_e3.x, _e3.y, (*_layer));\nlet _e5 = _p.xy;\nlet _e6 = vec3<f32>(_e5.x, _e5.y, (*_layer));\nreturn (((textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z)).xyz * _w[0u]) + (textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z)).xyz * _w[1u])) + (textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z)).xyz * _w[2u]));\n}","fn layerRanges(_i: ptr<function, i32>, _roughMetal: ptr<function, vec2<f32>>) -> vec2<f32> {","var _range: vec4<f32>;","_range = (unnamed_1.uLayerLooks[(3i + ((*_i) * 2i))]);\nreturn vec2<f32>(mix(_range[0u], _range[1u], (*_roughMetal)[0u]), mix(_range[2u], _range[3u], (*_roughMetal)[1u]));","return (*_roughMetal);\n}","fn layeredOrm() -> vec3<f32> {","var _sum: vec3<f32>;\nvar _i: i32;\nvar _t: vec3<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: i32;\nvar _param5: vec2<f32>;\nvar _param6: i32;\n_sum = vec3<f32>(0f, 0f, 0f);\n_i = 0i;\nloop {\nif (_i < 5i) {\nif (f32(_i) >= (unnamed_1.uLayers[1i][1u])) {\nbreak;\n}\n_param = _i;\nlet _e = layerAt((&_param));\n_param1 = _i;","let _e1 = layerTimes((&_param1));\n_param2 = _e;\n_param3 = _e1;\nlet _e2 = ormRead((&_param2), (&_param3));\n_t = _e2.xyz;\n_param4 = _i;\n_param5 = _t.yz;\nlet _e3 = layerRanges((&_param4), (&_param5));","_t = vec3<f32>(_t.x, _e3.x, _e3.y);\nlet _e4 = _t;\n_param6 = _i;\nlet _e5 = layerShare((&_param6));\n_sum = (_sum + (_e4 * _e5));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn _sum;\n}","fn ormTexel(_at: ptr<function, vec3<f32>>) -> vec3<f32> {","var _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\n_phi = MODEL_CUSTOM;","_param = 2i;\nlet _e = customHas((&_param));\n_phi = _e;","let _e1 = layered();\n_phi1 = _e1;","if _phi1 {\nlet _e2 = layeredOrm();\nreturn _e2;\n}","_phi2 = WORLD_UVS;","let _e3 = triplanar();\n_phi2 = _e3;","if _phi2 {\n_param1 = (*_at)[2u];\nlet _e4 = triplanarOrm((&_param1));\nreturn _e4;\n}","_param2 = (*_at);\n_param3 = vec2<f32>(1f, 1f);\nlet _e5 = ormRead((&_param2), (&_param3));\nreturn _e5.xyz;\n}","fn layeredColor(_color: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn select((*_color), vec3<f32>(1f, 1f, 1f), vec3(((unnamed_1.uLayers[1i][3u]) > 1.5f)));\n}","fn coverageAlpha(_share: ptr<function, f32>, _samples: ptr<function, f32>) -> f32 {\nreturn ((floor((((*_share) * (*_samples)) + 0.5f)) + 0.03f) / (*_samples));\n}","fn cutoutKeeps(_share: ptr<function, f32>, _pixel: ptr<function, vec2<f32>>, _frame: ptr<function, f32>) -> bool {\nvar _p: vec2<f32>;\nvar _noise: f32;\n_p = ((*_pixel) + vec2((5.588238f * (*_frame))));\n_noise = fract((52.982918f * fract(dot(_p, vec2<f32>(0.06711056f, 0.00583715f)))));\nreturn ((*_share) > _noise);\n}","fn cutoutShare(_alpha: ptr<function, f32>, _cutoff: ptr<function, f32>) -> f32 {\nvar _band: f32;\n_band = max((2f * min((*_cutoff), (1f - (*_cutoff)))), 0.0001f);\nreturn clamp(((((*_alpha) - (*_cutoff)) / _band) + 0.5f), 0f, 1f);\n}","fn cutoutAlpha(_alpha: ptr<function, f32>, _texels: ptr<function, vec2<f32>>) -> f32 {\nvar _dx: vec2<f32>;\nvar _dy: vec2<f32>;\nvar _level: f32;\n_dx = dpdx((*_texels));\n_dy = dpdy((*_texels));\n_level = max(0f, (0.5f * log2(max(dot(_dx, _dx), dot(_dy, _dy)))));\nreturn ((*_alpha) * (1f + (_level * 0.25f)));\n}","fn albedoRead(_at: ptr<function, vec3<f32>>, _times: ptr<function, vec2<f32>>) -> vec4<f32> {\nvar _phi: bool;\n_phi = SURFACE_RELIEF;","return textureSampleGrad(uAlbedo_t, uAlbedo_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (rDx * (*_times)), (rDy * (*_times)));\n}","let _e2 = (*_at);\nreturn textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n}","fn triplanarAlbedo(_layer: ptr<function, f32>) -> vec4<f32> {\nvar _w: vec3<f32>;\nvar _p: vec3<f32>;\nlet _e = triplanarWeights();\n_w = _e;\n_p = (vWorldPos_1 * unnamed_1.uWorldUv[1u]);\nlet _e1 = _p.zy;\nlet _e2 = vec3<f32>(_e1.x, _e1.y, (*_layer));\nlet _e3 = _p.xz;\nlet _e4 = vec3<f32>(_e3.x, _e3.y, (*_layer));\nlet _e5 = _p.xy;\nlet _e6 = vec3<f32>(_e5.x, _e5.y, (*_layer));\nreturn (((textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z)) * _w[0u]) + (textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z)) * _w[1u])) + (textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z)) * _w[2u]));\n}","fn layerTint(_i: ptr<function, i32>) -> vec3<f32> {","return (unnamed_1.uLayerLooks[(2i + ((*_i) * 2i))]).xyz;","return vec3<f32>(1f, 1f, 1f);\n}","fn layeredAlbedo() -> vec4<f32> {\nvar _sum: vec4<f32>;\nvar _i: i32;\nvar _t: vec4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: i32;\nvar _param5: i32;\n_sum = vec4<f32>(0f, 0f, 0f, 0f);\n_i = 0i;\nloop {\nif (_i < 5i) {\nif (f32(_i) >= (unnamed_1.uLayers[1i][1u])) {\nbreak;\n}\n_param = _i;\nlet _e = layerAt((&_param));\n_param1 = _i;","let _e1 = layerTimes((&_param1));\n_param2 = _e;\n_param3 = _e1;\nlet _e2 = albedoRead((&_param2), (&_param3));\n_t = _e2;\nlet _e3 = _t;\n_param4 = _i;\nlet _e4 = layerTint((&_param4));","_param5 = _i;\nlet _e5 = layerShare((&_param5));\nlet _e6 = (_sum.xyz + ((_e3.xyz * _e4) * _e5));\n_sum = vec4<f32>(_e6.x, _e6.y, _e6.z, _sum.w);\nif (_i == 0i) {\n_sum[3u] = _t[3u];\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nlet _e7 = (_sum.xyz * lColorOcclusion);\n_sum = vec4<f32>(_e7.x, _e7.y, _e7.z, _sum.w);\nreturn _sum;\n}","fn albedoTexel(_at: ptr<function, vec3<f32>>) -> vec4<f32> {","var _param1: vec3<f32>;\nvar _param2: vec2<f32>;","var _phi: bool;\nvar _phi1: bool;\n_phi = LAYERED;","let _e = layered();\n_phi = _e;","if _phi {\nlet _e1 = layeredAlbedo();\nreturn _e1;\n}","_phi1 = WORLD_UVS;","let _e2 = triplanar();\n_phi1 = _e2;","if _phi1 {\n_param = (*_at)[2u];\nlet _e3 = triplanarAlbedo((&_param));\nreturn _e3;\n}","_param1 = (*_at);\n_param2 = vec2<f32>(1f, 1f);\nlet _e4 = albedoRead((&_param1), (&_param2));\nreturn _e4;\n}","fn overlayCuts(_uv: ptr<function, vec2<f32>>) -> bool {\nvar _noise: f32;\nvar _param: vec2<f32>;\nvar _phi: bool;\n_param = (*_uv);\nlet _e = overlayDissolveNoise((&_param));\n_noise = _e;\nif (_noise < 0f) {\nreturn false;\n}\nlet _e1 = (_noise < (unnamed_1.uOverlay[7i][2u]));\n_phi = _e1;\nif !(_e1) {\n_phi = ((unnamed_1.uOverlay[7i][2u]) >= 1f);\n}\nreturn _phi;\n}","fn ditherThreshold() -> f32 {\nvar _p: vec2<u32>;\nvar _a: u32;\nvar _b: u32;\nvar _cell: u32;\n_p = (vec2<u32>(gl_FragCoord_1.xy) & vec2(7u));\n_a = (_p[0u] ^ _p[1u]);\n_b = _p[1u];\n_cell = (((((((_a & 1u) << bitcast<u32>(5i)) | ((_b & 1u) << bitcast<u32>(4i))) | ((_a & 2u) << bitcast<u32>(2i))) | ((_b & 2u) << bitcast<u32>(1i))) | ((_a & 4u) >> bitcast<u32>(1i))) | ((_b & 4u) >> bitcast<u32>(2i)));\nreturn ((f32(_cell) + 0.5f) / 64f);","fn ditherKeeps(_amount: ptr<function, f32>) -> bool {\nvar _threshold: f32;\nvar _local: bool;\nlet _e = ditherThreshold();\n_threshold = _e;\nif ((*_amount) > 0f) {\n_local = (_threshold < (*_amount));\n} else {\n_local = (_threshold >= -((*_amount)));\n}\nreturn _local;\n}","fn layerNamedSpecular(_i: ptr<function, i32>) -> f32 {","_param = (48i + (*_i));\nlet _e = layerLook((&_param));\nreturn _e;","return -1f;","fn layeredSpecular(_own: ptr<function, f32>) -> f32 {","var _named: f32;\nvar _unnamed: f32;\nvar _i: i32;\nvar _specular: f32;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;","_named = 0f;\n_unnamed = 0f;\n_i = 0i;\nloop {\nif (_i < 5i) {\nif (f32(_i) >= (unnamed_1.uLayers[1i][1u])) {\nbreak;\n}\n_param = _i;\nlet _e = layerNamedSpecular((&_param));\n_specular = _e;\nif (_specular < 0f) {\n_param1 = _i;","let _e1 = layerShare((&_param1));","_unnamed = (_unnamed + _e1);","} else {\nlet _e2 = _specular;\n_param2 = _i;\nlet _e3 = layerShare((&_param2));\n_named = (_named + (_e2 * _e3));\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (_named + ((*_own) * min(_unnamed, 1f)));","return (*_own);","fn layerPick(_layer: ptr<function, f32>) -> vec4<f32> {","return select(vec4<f32>(0f, 0f, 0f, 0f), vec4<f32>(1f, 1f, 1f, 1f), (vec4((*_layer)) == vec4<f32>(1f, 2f, 3f, 4f)));\n}","fn layerWeights() -> vec4<f32> {\nvar _source: f32;\nvar _param: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\n_source = (unnamed_1.uLayers[1i][3u]);\nif (_source > 1.5f) {\nlet _e = vColor_1;\nreturn vec4<f32>(_e.x, _e.y, _e.z, 0f);\n}\nif (_source > 0.5f) {\nlet _e1 = vUv_1;\nlet _e2 = reliefShift();\nlet _e3 = (_e1.xy + _e2);\nlet _e4 = layerExtras();\n_param = vec3<f32>(_e3.x, _e3.y, _e4);\n_param1 = vec2<f32>(1f, 1f);\nlet _e5 = ormRead((&_param), (&_param1));\nreturn _e5;\n}\nlet _e6 = vUv_1;\nlet _e7 = reliefShift();\nlet _e8 = (_e6.xy + _e7);\n_param2 = vec3<f32>(_e8.x, _e8.y, 0f);\n_param3 = vec2<f32>(1f, 1f);\nlet _e9 = modelRead((&_param2), (&_param3));\nreturn _e9;\n}","fn layerOcclusionRange() -> vec2<f32> {","return unnamed_1.uLayerLooks[14i].zw;","return vec2<f32>(0f, 1f);\n}","fn layerOcclusionStrengths() -> vec2<f32> {","return unnamed_1.uLayerLooks[1i].zw;","fn layeredBegin() {","var _strength: vec2<f32>;\nvar _at: f32;\nvar _range: vec2<f32>;\nvar _bare: f32;\nvar _param: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _m: vec4<f32>;\nvar _at1: f32;\nvar _added: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: f32;\nvar _up: f32;\nvar _facing: f32;\nvar _param5: f32;\nvar _n: f32;\nvar _taken: f32;","var _keep: f32;","var _phi: bool;\nlColorOcclusion = 1f;\nlAmbientOcclusion = 1f;\nlet _e = layerOcclusionStrengths();\n_strength = _e;\nlet _e1 = (_strength[0u] > 0f);\n_phi = _e1;\nif !(_e1) {\n_phi = (_strength[1u] > 0f);\n}\nif _phi {\nlet _e2 = layerExtras();\n_at = ((_e2 + select(0f, 1f, (abs(((unnamed_1.uLayers[1i][3u]) - 1f)) < 0.5f))) + select(0f, 1f, ((unnamed_1.uLayers[2i][2u]) > 0.5f)));\nlet _e3 = layerOcclusionRange();\n_range = _e3;\nlet _e4 = _range[0u];\nlet _e5 = _range[1u];\nlet _e6 = vUv_1;\nlet _e7 = reliefShift();\nlet _e8 = (_e6.xy + _e7);\n_param = vec3<f32>(_e8.x, _e8.y, _at);\n_param1 = vec2<f32>(1f, 1f);\nlet _e9 = ormRead((&_param), (&_param1));\n_bare = (1f - mix(_e4, _e5, _e9.x));\nlColorOcclusion = max(0f, (1f - (_strength[0u] * _bare)));","lAmbientOcclusion = (1f - (_strength[1u] * _bare));\n}\nlet _e10 = layerWeights();\n_m = _e10;\nif ((unnamed_1.uLayers[2i][2u]) > 0.5f) {\nlet _e11 = layerExtras();\n_at1 = (_e11 + select(0f, 1f, (abs(((unnamed_1.uLayers[1i][3u]) - 1f)) < 0.5f)));\nlet _e12 = layerPlace();\nlet _e13 = (_e12 * (unnamed_1.uLayers[2i][3u]));\nlet _e14 = unnamed_1.uLayers[2i][3u];\n_param2 = vec3<f32>(_e13.x, _e13.y, _at1);\n_param3 = vec2(_e14);\nlet _e15 = ormRead((&_param2), (&_param3));","_added = (_e15.x * (unnamed_1.uLayers[3i][0u]));\nlet _e16 = _m;\nlet _e17 = _m;\nlet _e18 = _added;\n_param4 = (unnamed_1.uLayers[2i][2u]);\nlet _e19 = layerPick((&_param4));\n_m = mix(_e16, clamp((_e17 + vec4(_e18)), vec4(0f), vec4(1f)), _e19);\n}\nif ((unnamed_1.uLayers[3i][1u]) > 0.5f) {\n_up = ((normalize(vNormal_1).y * 0.5f) + 0.5f);","_facing = clamp(((unnamed_1.uLayers[3i][2u]) + ((unnamed_1.uLayers[3i][3u]) * _up)), 0f, 1f);\nlet _e20 = _m;\nlet _e21 = _facing;\n_param5 = (unnamed_1.uLayers[3i][1u]);\nlet _e22 = layerPick((&_param5));\n_m = mix(_e20, vec4(_e21), _e22);","}\n_n = (unnamed_1.uLayers[1i][1u]);\n_m = (_m * vec4<f32>(select(0f, 1f, (_n > 1.5f)), select(0f, 1f, (_n > 2.5f)), select(0f, 1f, (_n > 3.5f)), select(0f, 1f, (_n > 4.5f))));\nif ((unnamed_1.uLayers[2i][0u]) > 0.5f) {\n_taken = min((((_m[0u] + _m[1u]) + _m[2u]) + _m[3u]), 1f);\nlShare = (_m * _taken);\nlShareBase = (1f - _taken);\nreturn;\n}\n_keep = 1f;\nlShare[3u] = (_m[3u] * _keep);\n_keep = (_keep * (1f - _m[3u]));\nlShare[2u] = (_m[2u] * _keep);\n_keep = (_keep * (1f - _m[2u]));\nlShare[1u] = (_m[1u] * _keep);\n_keep = (_keep * (1f - _m[1u]));\nlShare[0u] = (_m[0u] * _keep);\n_keep = (_keep * (1f - _m[0u]));\nlShareBase = _keep;\nreturn;\n}","fn reliefBegin(_at: ptr<function, vec3<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>) {\nvar _code: i32;\nvar _local: f32;\nvar _toEye: vec3<f32>;\nvar _px: vec3<f32>;\nvar _py: vec3<f32>;\nvar _acrossV: vec3<f32>;\nvar _acrossU: vec3<f32>;\nvar _area: f32;\nvar _perArea: f32;\nvar _local1: f32;\nvar _depth: f32;\nvar _local2: f32;\nvar _facing: f32;\nvar _sine: f32;\nvar _run: f32;\nvar _slide: vec2<f32>;\nvar _turn: f32;\nvar _pixels: vec2<f32>;","var _local3: vec2<f32>;\nvar _steps: f32;\nvar _low: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec2<f32>;","var _above: f32;\nvar _gapAbove: f32;","var _below: f32;\nvar _gap: f32;\nvar _i: i32;\nvar _param3: vec2<f32>;\nvar _param4: vec2<f32>;\nvar _param5: vec2<f32>;\nvar _i1: i32;","var _middle: f32;","var _found: f32;\nvar _param6: vec2<f32>;\nvar _param7: vec2<f32>;\nvar _param8: vec2<f32>;\nvar _water: f32;\nvar _bentSine: f32;\nvar _bent: f32;\nvar _bed: f32;\nvar _i2: i32;\nvar _param9: vec2<f32>;\nvar _param10: vec2<f32>;\nvar _param11: vec2<f32>;","rShift = vec2<f32>(0f, 0f);\nrDeep = 0f;\nrWet = 0f;\nrUnder = 0f;\nlet _e = relieved();\nif !(_e) {\nreturn;\n}\n_code = i32((unnamed_1.uReliefMap[0i][1u]));\nif (_code >= 8i) {\n_local = f32(((_code >> bitcast<u32>(3i)) - 1i));\n} else {\n_local = (*_at)[2u];\n}\nrLayer = _local;\nrChannel = select(vec4<f32>(0f, 0f, 0f, 0f), vec4<f32>(1f, 1f, 1f, 1f), (vec4(((_code >> bitcast<u32>(1i)) & 3i)) == vec4<i32>(0i, 1i, 2i, 3i)));\nrDx = (*_dx);\nrDy = (*_dy);\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\nrOut = normalize(vNormal_1);\nif (dot(rOut, _toEye) < 0f) {\nrOut = -(rOut);\n}\n_px = dpdx(vWorldPos_1);\n_py = dpdy(vWorldPos_1);\n_acrossV = cross(_py, rOut);\n_acrossU = cross(rOut, _px);\n_area = dot(_px, _acrossV);\nif (abs(_area) > 0.0000000000000001f) {\n_local1 = (1f / _area);\n} else {\n_local1 = 0f;\n}\n_perArea = _local1;\nrU = (((_acrossV * (*_dx)[0u]) + (_acrossU * (*_dy)[0u])) * _perArea);\nrV = (((_acrossV * (*_dx)[1u]) + (_acrossU * (*_dy)[1u])) * _perArea);\n_depth = (unnamed_1.uReliefMap[0i][0u]);\nif (_depth > 0f) {\n_local2 = _depth;\n} else {\n_local2 = (-(_depth) / max(max(length(rU), length(rV)), 0.000001f));\n}\nrMetres = _local2;\n_facing = max(dot(rOut, _toEye), 0.001f);\n_sine = sqrt(max((1f - (_facing * _facing)), 0f));\n_run = (min((1f / _facing), ((unnamed_1.uReliefMap[1i][0u]) / max(_sine, 0.001f))) * rMetres);\n_slide = (-(vec2<f32>(dot(rU, _toEye), dot(rV, _toEye))) * _run);\n_turn = (((*_dx)[0u] * (*_dy)[1u]) - ((*_dx)[1u] * (*_dy)[0u]));\nif (abs(_turn) > 0.00000000000000000001f) {\n_local3 = (vec2<f32>(((_slide[0u] * (*_dy)[1u]) - (_slide[1u] * (*_dy)[0u])), (((*_dx)[0u] * _slide[1u]) - ((*_dx)[1u] * _slide[0u]))) / vec2(_turn));\n} else {\n_local3 = vec2<f32>(0f, 0f);\n}\n_pixels = _local3;\n_steps = min(ceil(length(_pixels)), (unnamed_1.uReliefMap[0i][2u]));\n_param = (*_at).xy;\n_param1 = (*_dx);\n_param2 = (*_dy);\nlet _e1 = reliefDepth((&_param), (&_param1), (&_param2));\n_low = _e1;\nif (_steps > 1f) {\n_above = 0f;\n_gapAbove = _low;\n_below = 0f;\n_gap = _low;\n_i = 0i;\nloop {\nif (_i < 64i) {\nif ((f32(_i) >= _steps) || (_gap <= 0f)) {\nbreak;\n}\n_above = _below;\n_gapAbove = _gap;\n_below = ((f32(_i) + 1f) / _steps);\n_param3 = ((*_at).xy + (_slide * _below));\n_param4 = (*_dx);\n_param5 = (*_dy);\nlet _e2 = reliefDepth((&_param3), (&_param4), (&_param5));\n_gap = (_e2 - _below);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_i1 = 0i;\nloop {\nif (_i1 < 3i) {\n_middle = mix(_above, _below, clamp((_gapAbove / max((_gapAbove - _gap), 0.00001f)), 0.15f, 0.85f));","_param6 = ((*_at).xy + (_slide * _middle));\n_param7 = (*_dx);","_param8 = (*_dy);\nlet _e3 = reliefDepth((&_param6), (&_param7), (&_param8));\n_found = (_e3 - _middle);\nif (_found > 0f) {\n_above = _middle;\n_gapAbove = _found;","} else {\n_below = _middle;\n_gap = _found;\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i1 = (_i1 + 1i);\n}\n}\n_low = mix(_above, _below, clamp((_gapAbove / max((_gapAbove - _gap), 0.00001f)), 0f, 1f));\n} else {\n_slide = vec2<f32>(0f, 0f);\n}\n_water = (unnamed_1.uReliefMap[1i][1u]);\nrShift = (_slide * _low);\nif (_low > _water) {\n_bentSine = (_sine / 1.33f);\n_bent = ((_facing * _bentSine) / (max(_sine, 0.001f) * sqrt((1f - (_bentSine * _bentSine)))));\n_bed = _low;\n_i2 = 0i;\nloop {\nif (_i2 < 2i) {\n_param9 = ((*_at).xy + (_slide * (_water + (_bent * (_bed - _water)))));\n_param10 = (*_dx);\n_param11 = (*_dy);\nlet _e4 = reliefDepth((&_param9), (&_param10), (&_param11));\n_bed = max(_e4, _water);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i2 = (_i2 + 1i);\n}\n}\nrShift = (_slide * (_water + (_bent * (_bed - _water))));\nrUnder = ((_bed - _water) * rMetres);\nrWet = smoothstep(0f, 0.02f, (_bed - _water));\n_low = _bed;\n}\nrDeep = _low;\nlet _e5 = ((*_at).xy + rShift);\n(*_at) = vec3<f32>(_e5.x, _e5.y, (*_at).z);\nrAt = (*_at).xy;\nreturn;\n}","fn eyeRefract(_at: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _n: vec3<f32>;\nvar _axis: vec3<f32>;\nvar _map: vec4<f32>;\nvar _mapped: bool;\nvar _iris: f32;\nvar _local: f32;\nvar _param: vec2<f32>;\nvar _height: f32;\nvar _local1: f32;\nvar _ray: vec3<f32>;\nvar _descent: f32;\nvar _travel: vec3<f32>;\nvar _across: vec3<f32>;\nvar _frame: mat3x3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: vec4<f32>;\nvar _param5: i32;\nvar _perMetre: f32;\nvar _shift: vec2<f32>;\n_n = normalize(vNormal_1);\n_axis = unnamed_1.uModelParams[1i].xyz;\nlet _e = (*_at);\n_map = textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e.x, _e.y), i32(_e.z));\n_mapped = ((unnamed_1.uModelParams[1i][3u]) > 0f);\nif _mapped {\n_local = _map[0u];\n} else {\n_param = (*_at).xy;\nlet _e1 = eyeIrisDisc((&_param));\n_local = _e1;\n}\n_iris = _local;\nlet _e2 = unnamed_1.uModelParams[0i][1u];\nif _mapped {\n_local1 = _map[1u];\n} else {\n_local1 = 1f;\n}\n_height = (_e2 * _local1);\n_ray = refract(-(normalize((unnamed_2.uCameraPos - vWorldPos_1))), _n, (1f / (unnamed_1.uModelParams[0i][2u])));","_descent = max(-(dot(_ray, _axis)), 0.001f);\n_travel = (_ray * (_height / _descent));\n_across = (_travel - (_axis * dot(_travel, _axis)));","_param1 = _n;\n_param2 = vWorldPos_1;\n_param3 = vUv_1.xy;\n_param4 = vTangent_1;\n_param5 = vHasTangents_1;\nlet _e3 = tangentFrame((&_param1), (&_param2), (&_param3), (&_param4), (&_param5));","_frame = _e3;\n_perMetre = (length(fwidth(vUv_1.xy)) / max(length(fwidth(vWorldPos_1)), 0.000000001f));\n_shift = (vec2<f32>(dot(_across, _frame[0]), dot(_across, _frame[1])) * (_perMetre * _iris));\nlet _e4 = ((*_at).xy + _shift);\nreturn vec3<f32>(_e4.x, _e4.y, (*_at)[2u]);\n}","fn modelSurfaceAt(_at: ptr<function, vec3<f32>>) -> vec3<f32> {","_param = (*_at);\nlet _e = eyeRefract((&_param));","return _e;","return (*_at);\n}","fn fxAnimate(_at: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _time: f32;\n_time = unnamed_2.uSurfaceScene[0u];\nlet _e = ((*_at).xy + fract((fx4_.xy * _time)));","(*_at) = vec3<f32>(_e.x, _e.y, (*_at).z);\nif (fx5_[1u] > 0f) {\nlet _e1 = floor((_time * fx5_[2u]));\nlet _e2 = fx5_[1u];\n(*_at)[2u] = ((*_at)[2u] + (_e1 - (floor((_e1 / _e2)) * _e2)));\n}\nreturn (*_at);\n}","fn fxLoad(_layer: ptr<function, i32>) {\nvar _size: vec2<i32>;\nvar _phi: bool;\n_size = vec2<i32>(textureDimensions(uSurfaceEffects_t, 0i));\nlet _e = ((_size[0u] < 6i) || ((*_layer) < 0i));\n_phi = _e;\nif !(_e) {\n_phi = ((*_layer) >= _size[1u]);\n}\nif _phi {\nreturn;\n}\nfx0_ = textureLoad(uSurfaceEffects_t, vec2<i32>(0i, (*_layer)), 0i);\nfx1_ = textureLoad(uSurfaceEffects_t, vec2<i32>(1i, (*_layer)), 0i);\nfx2_ = textureLoad(uSurfaceEffects_t, vec2<i32>(2i, (*_layer)), 0i);\nfx3_ = textureLoad(uSurfaceEffects_t, vec2<i32>(3i, (*_layer)), 0i);\nfx4_ = textureLoad(uSurfaceEffects_t, vec2<i32>(4i, (*_layer)), 0i);\nfx5_ = textureLoad(uSurfaceEffects_t, vec2<i32>(5i, (*_layer)), 0i);\nreturn;\n}","fn fxClear() {","fx0_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx1_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx2_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx3_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx4_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx5_ = vec4<f32>(0f, 0f, 0f, 0f);\nreturn;\n}","fn projectSurface(_at: ptr<function, vec3<f32>>, _frameAt: ptr<function, vec2<f32>>, _frameTangents: ptr<function, i32>) {\nvar _phi: bool;\n_phi = WORLD_UVS;","if _phi {\nlet _e1 = planarAt();\n(*_at) = vec3<f32>(_e1.x, _e1.y, (*_at).z);\n(*_frameAt) = (*_at).xy;\n(*_frameTangents) = 0i;\n}","fn main_1() {\nvar _lampsLit: i32;\nvar _surfaceAt: vec3<f32>;\nvar _frameAt: vec2<f32>;\nvar _frameTangents: i32;\nvar _param: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _param2: i32;","var _param3: i32;\nvar _param4: vec3<f32>;","var _param5: vec3<f32>;\nvar _fxDx: vec2<f32>;\nvar _fxDy: vec2<f32>;","var _param6: vec3<f32>;\nvar _param7: vec2<f32>;\nvar _param8: vec2<f32>;","var _param9: f32;","var _param10: f32;","var _param11: vec2<f32>;","var _albedo: vec3<f32>;\nvar _coverage: f32;\nvar _texel: vec4<f32>;\nvar _param12: vec3<f32>;\nvar _kept: f32;","var _tested: f32;\nvar _param13: f32;\nvar _param14: vec2<f32>;\nvar _share: f32;\nvar _param15: f32;\nvar _param16: f32;\nvar _param17: f32;\nvar _param18: vec2<f32>;\nvar _param19: f32;\nvar _param20: f32;","var _param21: f32;","var _param22: vec3<f32>;","var _ormOcclusion: f32;\nvar _ormRoughness: f32;\nvar _metal: f32;","var _t: vec3<f32>;\nvar _param23: vec3<f32>;","var _param24: vec3<f32>;\nvar _param25: f32;\nvar _param26: f32;\nvar _param27: f32;","var _weathered: vec4<f32>;\nvar _param28: vec3<f32>;\nvar _param29: vec3<f32>;\nvar _param30: f32;\nvar _windowGlow: vec3<f32>;\nvar _window: vec4<f32>;\nvar _param31: vec3<f32>;\nvar _param32: vec2<f32>;\nvar _param33: vec2<f32>;\nvar _param34: f32;\nvar _lit: vec3<f32>;\nvar _reflectedProbe: vec3<f32>;","var _reflectedTint: vec3<f32>;\nvar _reflectedRoughness: f32;\nvar _diffuseAlone: vec3<f32>;\nvar _glassGlow: vec3<f32>;\nvar _glassTransmission: f32;\nvar _glassFrost: f32;\nvar _thin: f32;","var _local: f32;","var _seesBehind: bool;\nvar _shadingNormal: vec3<f32>;\nvar _n: vec3<f32>;\nvar _backFace: bool;","var _unmapped: vec3<f32>;\nvar _param35: vec3<f32>;\nvar _param36: vec3<f32>;\nvar _param37: vec2<f32>;\nvar _param38: i32;","var _param39: vec3<f32>;","var _param40: vec3<f32>;\nvar _param41: vec3<f32>;\nvar _param42: vec2<f32>;","var _param43: vec3<f32>;\nvar _param44: f32;\nvar _param45: vec2<f32>;","var _reliefAmount: f32;\nvar _surfaceRoughness: f32;","var _reliefPixel: vec3<f32>;\nvar _reliefFootprint: f32;\nvar _reliefResolved: f32;","var _at: vec3<f32>;\nvar _here: f32;\nvar _param46: vec3<f32>;\nvar _dx: f32;\nvar _param47: vec3<f32>;\nvar _dy: f32;\nvar _param48: vec3<f32>;\nvar _dz: f32;\nvar _param49: vec3<f32>;\nvar _slope: vec3<f32>;\nvar _duvdx: vec2<f32>;\nvar _duvdy: vec2<f32>;\nvar _reliefPerStep: f32;\nvar _dHdx: f32;\nvar _param50: vec3<f32>;","var _param51: vec3<f32>;\nvar _dHdy: f32;\nvar _param52: vec3<f32>;\nvar _param53: vec3<f32>;\nvar _dpdx_: vec3<f32>;\nvar _dpdy_: vec3<f32>;","var _acrossV: vec3<f32>;\nvar _acrossU: vec3<f32>;\nvar _det: f32;\nvar _slope1: vec3<f32>;\nvar _lean: f32;\nvar _limit: f32;","var _param54: vec3<f32>;","var _param55: vec2<f32>;\nvar _param56: vec3<f32>;","var _param57: vec3<f32>;\nvar _param58: vec3<f32>;\nvar _param59: vec2<f32>;","var _customGlow: vec3<f32>;","var _param60: vec3<f32>;\nvar _param61: f32;\nvar _param62: f32;\nvar _param63: vec3<f32>;\nvar _param64: f32;","var _param65: vec3<f32>;\nvar _param66: vec3<f32>;\nvar _param67: vec2<f32>;\nvar _param68: vec3<f32>;\nvar _param69: vec4<f32>;\nvar _param70: vec4<f32>;","var _modelled: bool;\nvar _modelledBehind: bool;\nvar _param71: vec3<f32>;\nvar _param72: vec3<f32>;\nvar _param73: f32;","var _param74: f32;\nvar _param75: vec3<f32>;\nvar _glowBase: vec3<f32>;","var _param76: vec3<f32>;\nvar _param77: vec3<f32>;\nvar _param78: vec3<f32>;","var _sunDot: f32;","var _ndl: f32;\nvar _surfaceN: vec3<f32>;\nvar _surfaceNdl: f32;\nvar _sunShade: f32;\nvar _sunGlass: vec3<f32>;\nvar _sunColor: vec3<f32>;","var _param79: vec3<f32>;","var _sunFacing: f32;\nvar _direct: f32;\nvar _ambient: vec3<f32>;\nvar _param80: vec3<f32>;\nvar _sunModelSpecular: vec3<f32>;\nvar _param81: vec3<f32>;\nvar _param82: f32;\nvar _param83: f32;\nvar _sunModelFacing: f32;\nvar _param84: vec3<f32>;\nvar _param85: f32;\nvar _param86: vec3<f32>;\nvar _param87: vec3<f32>;\nvar _param88: f32;\nvar _halfway: vec3<f32>;\nvar _specColor: vec3<f32>;\nvar _sunVoH: f32;\nvar _sunSpec: vec3<f32>;\nvar _param89: vec3<f32>;\nvar _param90: f32;\nvar _param91: f32;\nvar _sunNdh: f32;\nvar _sunLobe: f32;\nvar _local1: f32;\nvar _param92: f32;\nvar _param93: f32;\nvar _param94: f32;\nvar _param95: f32;","var _param96: f32;\nvar _param97: f32;\nvar _param98: f32;\nvar _param99: f32;\nvar _sunHighlight: vec3<f32>;","var _grainMix: f32;\nvar _param100: vec3<f32>;\nvar _param101: vec3<f32>;\nvar _polish: f32;","var _param102: f32;","var _toEye: vec3<f32>;\nvar _mirrored: vec3<f32>;","var _local2: vec3<f32>;\nvar _param103: vec3<f32>;\nvar _environment: vec3<f32>;\nvar _span: f32;\nvar _rough: f32;\nvar _facing: f32;\nvar _f0: f32;\nvar _fresnel: f32;","var _reflectAmount: f32;\nvar _ndv: f32;\nvar _weight: f32;\nvar _mirrorShare: f32;","var _param104: vec3<f32>;\nvar _param105: f32;\nvar _param106: vec3<f32>;\nvar _param107: f32;\nvar _param108: f32;\nvar _param109: f32;","var _param110: f32;\nvar _param111: vec3<f32>;\nvar _param112: vec3<f32>;\nvar _param113: vec3<f32>;\nvar _param114: vec3<f32>;\nvar _param115: vec3<f32>;\nvar _param116: f32;","var _param117: vec3<f32>;\nvar _param118: vec3<f32>;\nvar _param119: f32;\nvar _param120: f32;\nvar _param121: f32;","var _lightShade: f32;\nvar _lampOpen: vec3<f32>;","var _lampShadowed: vec3<f32>;\nvar _driftShare: f32;","var _param122: vec3<f32>;","var _clusterBaseTexel: i32;\nvar _clusterLights: i32;\nvar _clusteredArm: bool;","var _clusterView: vec3<f32>;\nvar _clusterDepth: f32;\nvar _clusterHalfH: f32;","var _clusterHalfW: f32;\nvar _clusterTileX: i32;\nvar _clusterTileY: i32;\nvar _clusterSlice: i32;\nvar _param123: i32;","var _fixtureSize: vec2<f32>;\nvar _fixtureProfiles: bool;\nvar _fixtureShapes: bool;\nvar _packedIndices: vec4<u32>;\nvar _lampLit: vec3<f32>;\nvar _slot: i32;\nvar _lightChannels: f32;\nvar _lightExponent: f32;","var _areaDoors: vec2<f32>;\nvar _clusteredArea: bool;\nvar _areaTwoSided: f32;\nvar _param124: i32;","var _component: i32;\nvar _pair: u32;\nvar _local3: u32;\nvar _local4: u32;\nvar _local5: u32;\nvar _i: i32;\nvar _local6: u32;\nvar _record: i32;\nvar _rec0_: vec4<u32>;\nvar _param125: i32;\nvar _lightPos: vec3<f32>;\nvar _lightRadius: f32;\nvar _rec1_: vec4<u32>;\nvar _param126: i32;\nvar _lightColor: vec3<f32>;\nvar _sizeAndWeight: vec2<f32>;\nvar _lightSourceRadius: f32;\nvar _lightWeight: f32;\nvar _shadowSlot: i32;\nvar _lightDir: vec3<f32>;\nvar _lightCone: vec2<f32>;\nvar _iesProfile: f32;\nvar _iesAxis: vec3<f32>;\nvar _cookie: f32;","var _rec2_: vec4<u32>;\nvar _param127: i32;\nvar _rec3_: vec4<u32>;\nvar _param128: i32;\nvar _rec4_: vec4<u32>;\nvar _param129: i32;\nvar _rec5_: vec4<u32>;\nvar _param130: i32;\nvar _local7: i32;","var _litChannels: i32;\nvar _surfaceChannels: i32;","var _seenCentre: vec3<f32>;\nvar _seenHalf: vec2<f32>;\nvar _param131: vec3<f32>;\nvar _param132: vec3<f32>;\nvar _param133: vec3<f32>;\nvar _param134: vec2<f32>;\nvar _param135: vec2<f32>;\nvar _areaForm: f32;\nvar _param136: vec3<f32>;\nvar _param137: vec3<f32>;\nvar _param138: vec3<f32>;\nvar _param139: vec3<f32>;\nvar _param140: vec2<f32>;\nvar _areaWindow: f32;","var _param141: vec3<f32>;\nvar _param142: vec3<f32>;\nvar _param143: vec3<f32>;\nvar _param144: vec2<f32>;\nvar _param145: vec3<f32>;\nvar _param146: f32;\nvar _param147: f32;","var _param148: vec3<f32>;\nvar _param149: vec3<f32>;\nvar _param150: vec3<f32>;\nvar _param151: f32;\nvar _param152: vec3<f32>;\nvar _param153: f32;\nvar _param154: bool;\nvar _param155: vec3<f32>;\nvar _param156: vec3<f32>;","var _toLight: vec3<f32>;\nvar _dist: f32;\nvar _coneFalloff: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window1: f32;\nvar _ndl1: f32;\nvar _backNdl: f32;\nvar _local8: f32;\nvar _shadowWeight: f32;\nvar _occl: f32;","var _lampGlass: vec3<f32>;\nvar _shaded: f32;","var _param157: vec3<f32>;","var _iesRow: f32;\nvar _iesRay: vec3<f32>;\nvar _iesU: f32;\nvar _iesAngle: f32;\nvar _iesTurns: f32;","var _cookieTint: vec3<f32>;\nvar _iesRef: vec3<f32>;\nvar _iesRefLen: f32;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local9: f32;\nvar _param158: vec3<f32>;\nvar _param159: f32;\nvar _param160: f32;\nvar _lampModelLight: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param161: vec3<f32>;\nvar _param162: f32;\nvar _param163: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local10: f32;\nvar _param164: f32;\nvar _param165: f32;","var _param166: f32;\nvar _param167: f32;\nvar _param168: f32;\nvar _param169: f32;\nvar _param170: f32;\nvar _param171: f32;\nvar _param172: f32;\nvar _param173: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param174: vec3<f32>;\nvar _param175: vec3<f32>;\nvar _param176: vec3<f32>;\nvar _param177: vec2<f32>;\nvar _param178: vec2<f32>;\nvar _signedForm: f32;\nvar _param179: vec3<f32>;\nvar _param180: vec3<f32>;\nvar _param181: vec3<f32>;\nvar _param182: vec3<f32>;\nvar _param183: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local11: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _param184: vec3<f32>;\nvar _param185: vec3<f32>;\nvar _param186: vec3<f32>;","var _param187: vec2<f32>;","var _param188: vec3<f32>;\nvar _param189: f32;\nvar _param190: f32;\nvar _param191: vec3<f32>;\nvar _param192: vec3<f32>;\nvar _param193: vec3<f32>;\nvar _param194: f32;","var _param195: vec3<f32>;\nvar _param196: f32;\nvar _param197: bool;\nvar _param198: vec3<f32>;\nvar _param199: vec3<f32>;","var _lampOpenFloor: vec3<f32>;","var _lampShade: vec3<f32>;","var _param200: vec3<f32>;\nvar _param201: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param202: vec3<f32>;\nvar _param203: vec3<f32>;\nvar _local12: vec3<f32>;","var _param204: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local13: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param205: vec3<f32>;\nvar _fxGlow: f32;\nvar _local14: f32;\nvar _param206: f32;","var _param207: vec2<f32>;\nvar _param208: vec3<f32>;","var _inside: vec3<f32>;","var _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param209: f32;\nvar _param210: f32;\nvar _param211: vec3<f32>;\nvar _param212: f32;\nvar _param213: vec3<f32>;\nvar _param214: f32;\nvar _glow: vec3<f32>;\nvar _param215: f32;\nvar _param216: f32;\nvar _param217: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local15: vec3<f32>;\nvar _param218: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param219: vec3<f32>;\nvar _param220: vec3<f32>;\nvar _param221: vec2<f32>;\nvar _param222: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param223: vec3<f32>;\nvar _param224: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param225: vec3<f32>;","var _alpha: f32;","var _z: f32;\nvar _falloff1: f32;","var _w: f32;","var _param226: vec3<f32>;\nvar _param227: vec3<f32>;\nvar _param228: f32;\nvar _param229: f32;\nvar _param230: f32;","var _share1: f32;\nvar _heat: vec3<f32>;","var _phi2: bool;\nvar _phi3: bool;","var _phi4: bool;\nvar _phi5: bool;\nvar _phi6: bool;","var _phi7: bool;","var _phi8: bool;\nvar _phi9: bool;\nvar _phi10: bool;\nvar _phi11: bool;\nvar _phi12: bool;\nvar _phi13: bool;\nvar _phi14: bool;","var _phi15: bool;","var _phi16: bool;\nvar _phi17: bool;\nvar _phi18: bool;","var _phi19: bool;","_lampsLit = 0i;\nlet _e = vUv_1.xy;\n_surfaceAt = vec3<f32>(_e.x, _e.y, floor((vUv_1[2u] + 0.5f)));","_frameAt = vUv_1.xy;\n_frameTangents = vHasTangents_1;\n_param = _surfaceAt;\n_param1 = _frameAt;\n_param2 = _frameTangents;\nprojectSurface((&_param), (&_param1), (&_param2));\n_surfaceAt = _param;","_frameAt = _param1;\n_frameTangents = _param2;","if SURFACE_EXTRAS {","let _e1 = vWorldPos_1;\nif (dot(vec4<f32>(_e1.x, _e1.y, _e1.z, 1f), unnamed_2.uClipPlane) < 0f) {\ndiscard;\n}","fxClear();","if SURFACE_EFFECTS {","_param3 = i32(_surfaceAt[2u]);\nfxLoad((&_param3));\n_param4 = _surfaceAt;\nlet _e2 = fxAnimate((&_param4));\n_surfaceAt = _e2;","_param5 = _surfaceAt;\nlet _e3 = modelSurfaceAt((&_param5));\n_surfaceAt = _e3;\n_fxDx = dpdx(_surfaceAt.xy);\n_fxDy = dpdy(_surfaceAt.xy);","_param6 = _surfaceAt;\n_param7 = _fxDx;\n_param8 = _fxDy;\nreliefBegin((&_param6), (&_param7), (&_param8));\n_surfaceAt = _param6;","_phi = LAYERED;","let _e4 = layered();\n_phi = _e4;","if _phi {\nlayeredBegin();\n}","surfaceSpecular = vSpecular_1;\n_phi1 = LAYERED;","let _e5 = layered();\n_phi1 = _e5;","if _phi1 {\n_param9 = vSpecular_1;\nlet _e6 = layeredSpecular((&_param9));","surfaceSpecular = _e6;\n}","let _e7 = (unnamed_1.uWriteMode[1u] != 0f);\n_phi2 = _e7;\nif _e7 {\n_param10 = unnamed_1.uWriteMode[1u];\nlet _e8 = ditherKeeps((&_param10));\n_phi2 = !(_e8);\n}\nif _phi2 {\ndiscard;\n}","}\nif SURFACE_EXTRAS {","let _e9 = (unnamed_1.uWriteMode[2u] != 0f);\n_phi3 = _e9;\nif _e9 {\nlet _e10 = ditherThreshold();\n_phi3 = (_e10 >= vAlpha_1);\n}\nif _phi3 {\ndiscard;\n}","if SURFACE_OVERLAY {","_param11 = _surfaceAt.xy;\nlet _e11 = overlayCuts((&_param11));\nif _e11 {\ndiscard;\n}","_albedo = vColor_1;\n_coverage = 1f;\nif (unnamed_1.uMaterialFlags[0u] != 0i) {\n_param12 = _surfaceAt;\nlet _e12 = albedoTexel((&_param12));\n_texel = _e12;\n_kept = _texel[3u];","if (unnamed_1.uCutout[0u] > 0f) {\nlet _e13 = _frameAt;\nlet _e14 = textureDimensions(uAlbedo_t, 0i);\n_param13 = _texel[3u];\n_param14 = (_e13 * vec2<f32>(vec2<i32>(_e14).xy));\nlet _e15 = cutoutAlpha((&_param13), (&_param14));","_tested = _e15;\nif (unnamed_1.uCutout[1u] == 0f) {\nif (_tested < unnamed_1.uCutout[0u]) {\ndiscard;\n}\n} else {\n_param15 = _tested;\n_param16 = unnamed_1.uCutout[0u];\nlet _e16 = cutoutShare((&_param15), (&_param16));\n_share = _e16;\nif (unnamed_1.uCutout[1u] == 1f) {\n_param17 = _share;\n_param18 = gl_FragCoord_1.xy;\n_param19 = unnamed_2.uHighlightMin[3u];\nlet _e17 = cutoutKeeps((&_param17), (&_param18), (&_param19));\nif !(_e17) {\ndiscard;\n}\n_kept = 1f;\n} else {\nif ((_share * unnamed_1.uCutout[1u]) < 0.5f) {\ndiscard;\n}\n_param20 = _share;\n_param21 = unnamed_1.uCutout[1u];\nlet _e18 = coverageAlpha((&_param20), (&_param21));\n_kept = _e18;\n}\n}\n}","_phi4 = LAYERED;","let _e19 = layered();\n_phi4 = _e19;","if _phi4 {\n_param22 = _albedo;\nlet _e20 = layeredColor((&_param22));\n_albedo = _e20;\n}","_albedo = (_albedo * _texel.xyz);","_coverage = _kept;\n}\n_ormOcclusion = 1f;\n_ormRoughness = vRoughness_1;\n_metal = 0f;\nif (unnamed_1.uMaterialFlags[1u] != 0i) {\n_param23 = _surfaceAt;\nlet _e21 = ormTexel((&_param23));\n_t = _e21;\n_ormOcclusion = mix(1f, _t[0u], unnamed_1.uOrmScale[0u]);\n_ormRoughness = clamp((_t[1u] * unnamed_1.uOrmScale[1u]), 0f, 1f);\n_metal = clamp((_t[2u] * unnamed_1.uOrmScale[2u]), 0f, 1f);\n}","_param24 = _albedo;\n_param25 = _ormOcclusion;\n_param26 = _ormRoughness;\n_param27 = _metal;\nreliefSurface((&_param24), (&_param25), (&_param26), (&_param27));\n_albedo = _param24;\n_ormOcclusion = _param25;\n_ormRoughness = _param26;\n_metal = _param27;","fxNormal = normalize(vNormal_1);\nfxDistance = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param28 = vWorldPos_1;\n_param29 = _albedo;\n_param30 = _ormRoughness;\nlet _e22 = fxWeather((&_param28), (&_param29), (&_param30));\n_weathered = _e22;\n_albedo = _weathered.xyz;\n_ormRoughness = _weathered[3u];\n_windowGlow = vec3<f32>(0f, 0f, 0f);\nif (fx0_[0u] > 0f) {\n_param31 = _surfaceAt;\n_param32 = _fxDx;\n_param33 = _fxDy;\n_param34 = _coverage;\nlet _e23 = fxWindows((&_param31), (&_param32), (&_param33), (&_param34));\n_window = _e23;\n_albedo = mix(_albedo, (fxRoom * 0.35f), vec3(_window[3u]));\n_windowGlow = _window.xyz;\n}\n_lit = _albedo;\n_reflectedProbe = vec3<f32>(0f, 0f, 0f);\n_reflectedTint = vec3<f32>(0f, 0f, 0f);\n_reflectedRoughness = 1f;\n_diffuseAlone = vec3<f32>(0f, 0f, 0f);\n_glassGlow = vec3<f32>(0f, 0f, 0f);","_glassTransmission = 0f;\n_glassFrost = 0f;\n_thin = 0f;","_glassTransmission = unnamed_1.uSeeThrough[2u];\n_glassFrost = unnamed_1.uSeeThrough[3u];\nif (_glassTransmission > 0f) {\n_local = 0f;\n} else {\n_local = unnamed_1.uGlassTint[3u];\n}\n_thin = _local;","_seesBehind = ((_glassTransmission > 0f) || (_thin > 0f));\n_shadingNormal = normalize(vNormal_1);\nif (unnamed_1.uLightingEnabled != 0i) {\n_n = normalize(vNormal_1);\nlet _e24 = ((unnamed_1.uMaterialFlags[3u] != 0i) || (_glassTransmission > 0f));\n_phi5 = _e24;\nif _e24 {\n_phi5 = (dot(_n, (unnamed_2.uCameraPos - vWorldPos_1)) < 0f);\n}\n_backFace = _phi5;\n_unmapped = _n;\nif (unnamed_1.uNormalStrength > 0f) {\n_param35 = _n;\n_param36 = _surfaceAt;\n_param37 = _frameAt;\n_param38 = _frameTangents;\nlet _e25 = normalMapped((&_param35), (&_param36), (&_param37), (&_param38));\n_n = _e25;\n}","_param39 = _n;\nlet _e26 = reliefNormal((&_param39));\n_n = _e26;","_param40 = _n;\n_param41 = _unmapped;\n_param42 = _surfaceAt.xy;\nlet _e27 = overlayWrinkle((&_param40), (&_param41), (&_param42));\n_n = _e27;","_phi6 = SURFACE_DETAIL;","if SURFACE_DETAIL {","let _e28 = detailed();\n_phi6 = _e28;","if _phi6 {\n_param43 = _n;\n_param44 = _ormOcclusion;\n_param45 = _surfaceAt.xy;\nsurfaceDetail((&_param43), (&_param44), (&_param45));\n_n = _param43;\n_ormOcclusion = _param44;\n}","_reliefAmount = 0f;","_reliefAmount = (unnamed_1.uRelief[0u] * max(vRelief_1, 0f));","_surfaceRoughness = clamp(((_ormRoughness + (_reliefAmount * 0.35f)) + (unnamed_1.uNormalStrength * 0.35f)), 0f, 1f);","_reliefPixel = (fwidth(vWorldPos_1) * unnamed_1.uRelief[1u]);\n_reliefFootprint = max(max(_reliefPixel[0u], _reliefPixel[1u]), _reliefPixel[2u]);\n_reliefResolved = (_reliefAmount * (1f - smoothstep(0.5f, 1.5f, _reliefFootprint)));\nif (_reliefResolved > 0f) {\n_at = (vWorldPos_1 * unnamed_1.uRelief[1u]);\n_param46 = _at;\nlet _e29 = grain((&_param46));\n_here = _e29;\n_param47 = (_at + vec3<f32>(0.5f, 0f, 0f));\nlet _e30 = grain((&_param47));\n_dx = (_e30 - _here);\n_param48 = (_at + vec3<f32>(0f, 0.5f, 0f));\nlet _e31 = grain((&_param48));\n_dy = (_e31 - _here);\n_param49 = (_at + vec3<f32>(0f, 0f, 0.5f));\nlet _e32 = grain((&_param49));\n_dz = (_e32 - _here);\n_slope = vec3<f32>(_dx, _dy, _dz);\n_slope = (_slope - (_n * dot(_slope, _n)));\n_n = normalize((_n - ((_slope * _reliefResolved) * 1.6f)));\n}","let _e33 = (unnamed_1.uMaterialFlags[0u] != 0i);\n_phi7 = _e33;\nif _e33 {\n_phi7 = (unnamed_1.uTextureRelief != 0f);","}\nif _phi7 {\n_duvdx = dpdx(vUv_1.xy);\n_duvdy = dpdy(vUv_1.xy);\n_reliefPerStep = (unnamed_1.uTextureRelief * 0.5f);\nlet _e34 = (vUv_1.xy + _duvdx);\nlet _e35 = vec3<f32>(_e34.x, _e34.y, _surfaceAt[2u]);\n_param50 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e35.x, _e35.y), i32(_e35.z)).xyz;\nlet _e36 = surfaceHeight((&_param50));\nlet _e37 = (vUv_1.xy - _duvdx);\nlet _e38 = vec3<f32>(_e37.x, _e37.y, _surfaceAt[2u]);\n_param51 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e38.x, _e38.y), i32(_e38.z)).xyz;\nlet _e39 = surfaceHeight((&_param51));","_dHdx = ((_e36 - _e39) * _reliefPerStep);\nlet _e40 = (vUv_1.xy + _duvdy);\nlet _e41 = vec3<f32>(_e40.x, _e40.y, _surfaceAt[2u]);\n_param52 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e41.x, _e41.y), i32(_e41.z)).xyz;\nlet _e42 = surfaceHeight((&_param52));\nlet _e43 = (vUv_1.xy - _duvdy);","let _e44 = vec3<f32>(_e43.x, _e43.y, _surfaceAt[2u]);\n_param53 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e44.x, _e44.y), i32(_e44.z)).xyz;\nlet _e45 = surfaceHeight((&_param53));\n_dHdy = ((_e42 - _e45) * _reliefPerStep);","_dpdx_ = dpdx(vWorldPos_1);","_dpdy_ = dpdy(vWorldPos_1);\n_acrossV = cross(_dpdy_, _n);\n_acrossU = cross(_n, _dpdx_);\n_det = dot(_dpdx_, _acrossV);\n_slope1 = (((_acrossV * _dHdx) + (_acrossU * _dHdy)) * sign(_det));\n_lean = length(_slope1);\n_limit = (abs(_det) * 1f);","if (_lean > _limit) {\n_slope1 = (_slope1 * (_limit / _lean));\n}\n_n = normalize(((_n * abs(_det)) - _slope1));\n_surfaceRoughness = clamp((_surfaceRoughness + (abs(unnamed_1.uTextureRelief) * 0.35f)), 0f, 1f);\n}","_shadingNormal = _n;\nif _backFace {\n_n = -(_n);\n}","_param54 = _albedo;\n_param55 = _surfaceAt.xy;\n_param56 = _n;\nlet _e46 = overlayRimBase((&_param54), (&_param55), (&_param56));\n_albedo = _e46;","_phi8 = IRIDESCENT_OVERLAY;","if IRIDESCENT_OVERLAY {","let _e47 = iridescent();\n_phi8 = _e47;","if _phi8 {\n_param57 = _albedo;\n_param58 = _n;\n_param59 = _surfaceAt.xy;\nlet _e48 = iridescentBase((&_param57), (&_param58), (&_param59));\n_albedo = _e48;\n}","_customGlow = vec3<f32>(0f, 0f, 0f);","let _e49 = unnamed_2.uCameraPos;\nlet _e50 = vWorldPos_1;\nlet _e51 = unnamed_1.uModelParams[1i].xy;\nlet _e52 = unnamed_1.uModelParams[1i][2u];","let _e53 = unnamed_1.uModelParams[1i][3u];\n_param60 = _albedo;\n_param61 = _surfaceRoughness;\n_param62 = _metal;\n_param63 = _n;\n_param64 = _coverage;\n_param65 = _customGlow;\n_param66 = vWorldPos_1;\n_param67 = _surfaceAt.xy;\n_param68 = normalize((_e49 - _e50));\n_param69 = unnamed_1.uModelParams[0i];\n_param70 = vec4<f32>(_e51.x, _e51.y, (abs(_e52) - 1f), _e53);\ncustomSurface((&_param60), (&_param61), (&_param62), (&_param63), (&_param64), (&_param65), (&_param66), (&_param67), (&_param68), (&_param69), (&_param70));\n_albedo = _param60;\n_surfaceRoughness = _param61;\n_metal = _param62;\n_n = _param63;\n_coverage = _param64;\n_customGlow = _param65;\n_surfaceRoughness = clamp(_surfaceRoughness, 0f, 1f);\n_metal = clamp(_metal, 0f, 1f);\n_coverage = clamp(_coverage, 0f, 1f);\n_n = normalize(_n);","let _e54 = modelOn();\n_modelled = _e54;\nlet _e55 = modelSeesBehind();\n_modelledBehind = _e55;\nif _modelled {\n_param71 = _n;\n_param72 = _albedo;\n_param73 = _surfaceRoughness;\n_param74 = _metal;\n_param75 = _surfaceAt;\nmodelSurface((&_param71), (&_param72), (&_param73), (&_param74), (&_param75));\n}\n_glowBase = _albedo;","if BASE_DECALS {","let _e56 = vNormal_1;\n_param76 = _albedo;\n_param77 = vWorldPos_1;\n_param78 = normalize(_e56);\nlet _e57 = baseDecals((&_param76), (&_param77), (&_param78));\n_albedo = _e57;","let _e58 = modelAlbedoAlone();\nif _e58 {\nlet _e59 = _albedo;\noutColor = vec4<f32>(_e59.x, _e59.y, _e59.z, 1f);\nreturn;\n}\n_sunDot = dot(_n, unnamed_2.uDirectionalDir);\n_ndl = max(_sunDot, 0f);\n_surfaceN = normalize(vNormal_1);\nif _backFace {\n_surfaceN = -(_surfaceN);\n}\n_surfaceNdl = dot(_surfaceN, unnamed_2.uDirectionalDir);\n_sunShade = 1f;\n_sunGlass = vec3<f32>(1f, 1f, 1f);\n_sunColor = (unnamed_2.uDirectionalColor * _sunGlass);\n_sunShade = (_sunShade * vSkyDirect_1);","_param79 = unnamed_2.uDirectionalDir;\nlet _e60 = reliefSunShade((&_param79));\n_sunShade = (_sunShade * _e60);","_sunFacing = smoothstep(0f, 0.02f, _surfaceNdl);\n_direct = ((_ndl * _sunShade) * _sunFacing);\nif _seesBehind {\n_glassGlow = (_glassGlow + ((_sunColor * max(-(_surfaceNdl), 0f)) * _sunShade));\n}\n_ambient = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_n[1u] * 0.5f) + 0.5f)));\nif ((unnamed_1.uAmbientSH[6i][3u]) > 0.5f) {\n_param80 = _n;\nlet _e61 = ambientHarmonics((&_param80));\n_ambient = _e61;\n}\n_phi9 = LAYERED;","let _e62 = layered();\n_phi9 = _e62;","if _phi9 {\nlet _e63 = layeredAmbient();\n_ambient = (_ambient * _e63);\n}","_sunModelSpecular = vec3<f32>(0f, 0f, 0f);\nif _modelled {\n_param81 = unnamed_2.uDirectionalDir;\n_param82 = 0f;\n_param83 = 0f;\nmodelLight((&_param81), (&_param82), (&_param83));\n_sunModelFacing = select(_sunFacing, 1f, _modelledBehind);\n_param84 = _ambient;","let _e64 = modelAmbient((&_param84));\nlet _e65 = _sunColor;\nlet _e66 = mDiffuse;\n_param85 = _sunShade;\nlet _e67 = modelShade((&_param85));\n_lit = (_e64 + (((_e65 * _e66) * _e67) * _sunModelFacing));\nlet _e68 = modelSunSpecular();\n_sunModelSpecular = (((_e68 * _sunColor) * _sunShade) * _sunModelFacing);\n} else {\n_lit = (_albedo * (_ambient + ((_sunColor * _direct) * (1f - _metal))));\n}\n_param86 = _n;","_param87 = _albedo;\n_param88 = _metal;\nlet _e69 = modelBaked((&_param86), (&_param87), (&_param88));\n_lit = (_lit + _e69);\n_halfway = normalize((unnamed_2.uDirectionalDir + normalize((unnamed_2.uCameraPos - vWorldPos_1))));\n_specColor = mix(vec3(surfaceSpecular), _albedo, vec3(_metal));\n_sunVoH = max(dot(normalize((unnamed_2.uCameraPos - vWorldPos_1)), _halfway), 0f);\n_param89 = _specColor;\n_param90 = _sunVoH;\n_param91 = _metal;\nlet _e70 = highlightTint((&_param89), (&_param90), (&_param91));\n_sunSpec = _e70;","_sunNdh = max(dot(_n, _halfway), 0f);\nlet _e71 = physicalSpecular();\nif _e71 {\nlet _e72 = _n;\nlet _e73 = unnamed_2.uCameraPos;\nlet _e74 = vWorldPos_1;\n_param92 = _sunNdh;\n_param93 = _ndl;\n_param94 = dot(_e72, normalize((_e73 - _e74)));\n_param95 = _surfaceRoughness;\n_param96 = 0f;\n_param97 = 1f;\nlet _e75 = physicalLobe((&_param92), (&_param93), (&_param94), (&_param95), (&_param96), (&_param97));\n_local1 = _e75;\n} else {\n_param98 = _sunNdh;\n_param99 = _surfaceRoughness;\nlet _e76 = specularLobe((&_param98), (&_param99));\n_local1 = _e76;\n}\n_sunLobe = _local1;\n_sunHighlight = ((((_sunColor * _sunLobe) * _sunSpec) * _sunShade) * _sunFacing);\nif _modelled {\n_sunHighlight = _sunModelSpecular;\n}\n_lit = (_lit + (_sunHighlight * (1f - _metal)));\nlet _e77 = (vGrain_1 > 0f);\n_phi10 = _e77;","if _e77 {\n_phi10 = (unnamed_1.uGrain > 0f);\n}\nif _phi10 {\n_param100 = (vWorldPos_1 * 26f);\nlet _e78 = grain((&_param100));\n_param101 = (vWorldPos_1 * 4.5f);\nlet _e79 = grain((&_param101));\n_grainMix = mix(_e78, _e79, 0.45f);\n_lit = (_lit * mix(1f, mix(0.94f, 1.06f, _grainMix), (unnamed_1.uGrain * vGrain_1)));\n}\n_polish = unnamed_1.uEnvironmentDials[1u];","_param102 = _polish;\nlet _e80 = reliefPolish((&_param102));\n_polish = _e80;","let _e81 = (unnamed_1.uEnvironmentDials[1u] > 0f);\n_phi11 = _e81;","if !(_e81) {\n_phi11 = (unnamed_1.uMaterialFlags[1u] != 0i);","}\nlet _e82 = (_phi11 || _modelled);\n_phi12 = _e82;\nif !(_e82) {\nlet _e83 = mirrored_2();\n_phi12 = _e83;\n}\nlet _e84 = _phi12;\n_phi13 = _e84;\nif !(_e84) {\nlet _e85 = reliefWaters();\n_phi13 = _e85;\n}\nlet _e86 = _phi13;\n_phi14 = _e86;\nif _e86 {\nlet _e87 = modelReflects();\n_phi14 = _e87;\n}\nif _phi14 {\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\nlet _e88 = _toEye;\nif _modelled {\n_param103 = _n;\nlet _e89 = modelReflectNormal((&_param103));\n_local2 = _e89;\n} else {\n_local2 = _n;","}\n_mirrored = reflect(-(_e88), _local2);\n_environment = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));\n_environment = (_environment * mix(1f, unnamed_1.uEnvironmentDials[2u], _metal));\nif (unnamed_1.uEnvironmentMixing[0u] != 0f) {\n_span = max((unnamed_1.uEnvironmentMixing[2u] - unnamed_1.uEnvironmentMixing[1u]), 0.0001f);\n_rough = clamp(((_surfaceRoughness - unnamed_1.uEnvironmentMixing[1u]) / _span), 0f, 1f);\n_environment = (_environment * (1f + (((unnamed_1.uEnvironmentMixing[0u] * _rough) * _rough) * (3f - (2f * _rough)))));\n}\n_facing = (1f - max(dot(_n, _toEye), 0f));\n_f0 = mix(0.04f, 1f, _metal);\n_fresnel = mix(_f0, 1f, ((((_facing * _facing) * _facing) * _facing) * _facing));\n_reflectAmount = max((_polish * (1f - _surfaceRoughness)), _metal);\n_ndv = (1f - _facing);\n_weight = clamp((_fresnel * _reflectAmount), 0f, 1f);\n_mirrorShare = 0f;","_param104 = _environment;\n_param105 = _weight;","_param106 = _n;\n_param107 = _ndv;","_param108 = _surfaceRoughness;\n_param109 = _metal;\nlet _e90 = mirrorOver((&_param104), (&_param105), (&_param106), (&_param107), (&_param108), (&_param109));\n_environment = _param104;\n_weight = _param105;\n_mirrorShare = _e90;","if _modelled {\n_param110 = _weight;\nlet _e91 = modelReflectance((&_param110));\n_weight = _e91;\n}\nif _modelled {\n_param111 = _environment;\nlet _e92 = modelEnvironment((&_param111));","_environment = _e92;\n}\n_lit = mix(_lit, (_environment * mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal))), vec3(_weight));\n_reflectedTint = (mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal)) * _weight);\n_reflectedProbe = (_environment * _reflectedTint);\n_reflectedRoughness = _surfaceRoughness;\nif _modelled {\nlet _e93 = _sunColor;\nlet _e94 = _sunShade;\nlet _e95 = _sunFacing;\n_param112 = _ambient;\n_param113 = (_e93 * (_e94 * _e95));\nlet _e96 = modelOver((&_param112), (&_param113));\n_lit = (_lit + _e96);\n_param114 = _reflectedProbe;\n_param115 = _reflectedTint;\n_param116 = _reflectedRoughness;\nmodelReflected((&_param114), (&_param115), (&_param116));","_reflectedProbe = _param114;\n_reflectedTint = _param115;\n_reflectedRoughness = _param116;\n}","_reflectedProbe = (_reflectedProbe * (1f - _mirrorShare));\n_reflectedTint = (_reflectedTint * (1f - _mirrorShare));","if REFLECTION_SURFACE {","let _e97 = reflectionAir();\n_param117 = _reflectedProbe;\n_param118 = _reflectedTint;\n_param119 = _reflectedRoughness;\n_param120 = _ormOcclusion;\n_param121 = _e97;\nreflectionSurfaceOut((&_param117), (&_param118), (&_param119), (&_param120), (&_param121));\nreturn;","_lit = (_lit + (_sunHighlight * _metal));\n_lightShade = 1f;\n_lampOpen = vec3<f32>(0f, 0f, 0f);\n_lampShadowed = vec3<f32>(0f, 0f, 0f);\n_driftShare = 0f;","if DRIFT_LIGHT {","_param122 = vWorldPos_1;\nlet _e98 = driftLightShare((&_param122));\n_driftShare = _e98;","if LAMPS {","_clusterBaseTexel = 0i;\n_clusterLights = 0i;\n_clusteredArm = false;","if CLUSTERED_LIGHTS {","if (unnamed_2.uClustered != 0i) {\nlet _e99 = vWorldPos_1;\n_clusterView = (unnamed_2.uView * vec4<f32>(_e99.x, _e99.y, _e99.z, 1f)).xyz;\n_clusterDepth = -(_clusterView[2u]);\n_clusterHalfH = (max(_clusterDepth, 0.0001f) * unnamed_2.uClusterFrustum[2u]);\n_clusterHalfW = (_clusterHalfH * unnamed_2.uClusterFrustum[3u]);\n_clusterTileX = clamp(i32(floor(((((_clusterView[0u] / _clusterHalfW) + 1f) * 0.5f) * 16f))), 0i, 15i);\n_clusterTileY = clamp(i32(floor(((((_clusterView[1u] / _clusterHalfH) + 1f) * 0.5f) * 9f))), 0i, 8i);\n_clusterSlice = 0i;\nif (_clusterDepth > unnamed_2.uClusterFrustum[0u]) {\n_clusterSlice = clamp(i32(floor(((log((_clusterDepth / unnamed_2.uClusterFrustum[0u])) / log((unnamed_2.uClusterFrustum[1u] / unnamed_2.uClusterFrustum[0u]))) * 24f))), 0i, 23i);\n}\n_clusterBaseTexel = (24576i + (((_clusterTileX + (_clusterTileY * 16i)) + ((_clusterSlice * 16i) * 9i)) * 64i));\n_param123 = _clusterBaseTexel;\nlet _e100 = clusterTexel((&_param123));\n_clusterLights = bitcast<i32>(_e100.x);\n_clusteredArm = true;\n}","_fixtureSize = vec2<f32>(vec2<i32>(textureDimensions(uFixtureAtlas_t, 0i)));\n_fixtureProfiles = false;\n_fixtureShapes = false;","if LIGHT_FIXTURES {","_fixtureProfiles = (unnamed_2.uFixtureShape[0u] > 1f);\nlet _e101 = (unnamed_2.uFixtureShape[1u] > 1f);\n_phi15 = _e101;\nif !(_e101) {\n_phi15 = (unnamed_2.uFixtureShape[2u] > 0f);\n}\n_fixtureShapes = _phi15;","_packedIndices = vec4<u32>(0u, 0u, 0u, 0u);\n_lampLit = vec3<f32>(0f, 0f, 0f);\n_slot = 0i;\nloop {\nif (_slot < 504i) {\n_lightChannels = 1f;\n_lightExponent = 0f;\n_areaDoors = vec2<f32>(0f, 0f);\n_clusteredArea = false;\n_areaTwoSided = 0f;","if _clusteredArm {\nif (_slot >= _clusterLights) {\nbreak;\n}\nlet _e102 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi16 = _e102;\nif _e102 {\n_phi16 = (f32(_slot) >= unnamed_1.uCutout[2u]);\n}\nif _phi16 {\nbreak;\n}\nif ((_slot & 7i) == 0i) {\n_param124 = ((_clusterBaseTexel + 1i) + (_slot >> bitcast<u32>(3i)));\nlet _e103 = clusterTexel((&_param124));\n_packedIndices = _e103;\n}\n_component = ((_slot & 7i) >> bitcast<u32>(1i));\nif (_component == 0i) {\n_local3 = _packedIndices[0u];\n} else {\nif (_component == 1i) {\n_local4 = _packedIndices[1u];\n} else {\nif (_component == 2i) {\n_local5 = _packedIndices[2u];\n} else {\n_local5 = _packedIndices[3u];\n}\n_local4 = _local5;\n}\n_local3 = _local4;\n}\n_pair = _local3;\nif ((_slot & 1i) == 0i) {\n_local6 = (_pair & 65535u);\n} else {\n_local6 = (_pair >> bitcast<u32>(16u));\n}\n_i = bitcast<i32>(_local6);\n_record = (_i * 6i);\n_param125 = _record;\nlet _e104 = clusterTexel((&_param125));\n_rec0_ = _e104;\n_lightPos = vec3<f32>(bitcast<f32>(_rec0_[0u]), bitcast<f32>(_rec0_[1u]), bitcast<f32>(_rec0_[2u]));\n_lightRadius = bitcast<f32>(_rec0_[3u]);","if LAMP_KINDS {","_clusteredArea = (_lightRadius < 0f);","_lightRadius = abs(_lightRadius);","if (length((_lightPos - vWorldPos_1)) >= _lightRadius) {\ncontinue;\n}\n_param126 = (_record + 1i);\nlet _e105 = clusterTexel((&_param126));\n_rec1_ = _e105;","_lightColor = vec3<f32>(bitcast<f32>(_rec1_[0u]), bitcast<f32>(_rec1_[1u]), bitcast<f32>(_rec1_[2u]));\n_sizeAndWeight = unpack2x16float(_rec1_[3u]);\n_lightSourceRadius = abs(_sizeAndWeight[0u]);\n_lightWeight = _sizeAndWeight[1u];\n_shadowSlot = -1i;\n_lightDir = vec3<f32>(0f, 0f, 0f);\n_lightCone = vec2<f32>(-1f, -2f);","_iesProfile = -1f;\n_iesAxis = vec3<f32>(0f, 0f, 0f);\n_cookie = -1f;","if (unnamed_2.uClustered == 2i) {\nif ((_rec1_[3u] & 32768u) != 0u) {\n_param127 = (_record + 2i);\nlet _e106 = clusterTexel((&_param127));\n_rec2_ = _e106;\n_param128 = (_record + 3i);\nlet _e107 = clusterTexel((&_param128));\n_rec3_ = _e107;","_param129 = (_record + 4i);\nlet _e108 = clusterTexel((&_param129));\n_rec4_ = _e108;\n_param130 = (_record + 5i);\nlet _e109 = clusterTexel((&_param130));\n_rec5_ = _e109;\nif _clusteredArea {\n_local7 = -1i;\n} else {\n_local7 = i32(bitcast<f32>(_rec2_[0u]));\n}\n_shadowSlot = _local7;\n_areaTwoSided = bitcast<f32>(_rec2_[0u]);\n_lightDir = vec3<f32>(bitcast<f32>(_rec2_[1u]), bitcast<f32>(_rec2_[2u]), bitcast<f32>(_rec2_[3u]));\n_lightCone = vec2<f32>(bitcast<f32>(_rec3_[0u]), bitcast<f32>(_rec3_[1u]));\n_iesProfile = bitcast<f32>(_rec3_[2u]);\n_cookie = bitcast<f32>(_rec3_[3u]);\n_iesAxis = vec3<f32>(bitcast<f32>(_rec4_[0u]), bitcast<f32>(_rec4_[1u]), bitcast<f32>(_rec4_[2u]));\n_lightChannels = bitcast<f32>(_rec4_[3u]);\n_lightExponent = bitcast<f32>(_rec5_[0u]);\n_areaDoors = vec2<f32>(bitcast<f32>(_rec5_[1u]), bitcast<f32>(_rec5_[2u]));\n}\n}","} else {\n_i = _slot;\nif ((_i >= unnamed_2.uLightCount) || (_i >= 16i)) {\nbreak;\n}\nlet _e110 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi17 = _e110;\nif _e110 {\n_phi17 = (f32(_i) >= unnamed_1.uCutout[2u]);\n}\nif _phi17 {\nbreak;\n}\n_lightPos = unnamed_2.uLightPos[_i];\n_lightRadius = (unnamed_2.uLightRadius[_i][0u]);","_lightColor = unnamed_2.uLightColor[_i];\n_lightSourceRadius = (unnamed_2.uLightSourceRadius[_i][0u]);\n_lightWeight = (unnamed_2.uLightWeight[_i][0u]);\n_shadowSlot = -1i;\n_lightDir = vec3<f32>(0f, 0f, 0f);\n_lightCone = vec2<f32>(-1f, -2f);","_shadowSlot = _i;\n_lightDir = unnamed_2.uLightDir[_i];\n_lightCone = unnamed_2.uLightCone[_i].xy;\n_lightExponent = (unnamed_2.uLightCone[_i][2u]);\n_iesProfile = (unnamed_2.uLightIesProfile[_i][0u]);\n_iesAxis = unnamed_2.uLightIesAxis[_i].xyz;\n_lightChannels = (unnamed_2.uLightIesAxis[_i][3u]);\n_cookie = (unnamed_2.uLightCookie[_i][0u]);","}\n_litChannels = i32(_lightChannels);\n_surfaceChannels = i32(unnamed_1.uCutout[3u]);\nif ((select(_litChannels, 1i, (_litChannels == 0i)) & select(_surfaceChannels, 1i, (_surfaceChannels == 0i))) == 0i) {\ncontinue;\n}","if _clusteredArea {\n_seenCentre = _lightPos;\n_seenHalf = _lightCone;\n_param131 = _seenCentre;\n_param132 = _lightDir;\n_param133 = _iesAxis;\n_param134 = _seenHalf;\n_param135 = _areaDoors;\nlet _e111 = areaBarnDoors((&_param131), (&_param132), (&_param133), (&_param134), (&_param135));\n_seenCentre = _param131;\n_seenHalf = _param134;\nif !(_e111) {\ncontinue;\n}\n_param136 = _n;\n_param137 = _seenCentre;\n_param138 = _lightDir;\n_param139 = _iesAxis;\n_param140 = _seenHalf;\nlet _e112 = areaSignedForm((&_param136), (&_param137), (&_param138), (&_param139), (&_param140));\n_areaForm = _e112;\n_areaWindow = clamp((1f - pow((length((_lightPos - vWorldPos_1)) / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_areaForm = mix(max(0f, _areaForm), abs(_areaForm), _areaTwoSided);\nif (_areaForm > 0f) {\nlet _e113 = _lightColor;\nlet _e114 = _areaWindow;\nlet _e115 = _areaWindow;\n_param141 = _seenCentre;\n_param142 = _lightDir;\n_param143 = _iesAxis;\n_param144 = _seenHalf;\n_param145 = (_e113 * (_e114 * _e115));\n_param146 = _areaForm;\n_param147 = 1f;","_param148 = vec3<f32>(1f, 1f, 1f);\n_param149 = _n;","_param150 = _albedo;\n_param151 = _metal;\n_param152 = _specColor;\n_param153 = _surfaceRoughness;","_param154 = _modelled;\n_param155 = _lampOpen;\n_param156 = _lampShadowed;\nareaLightAdd((&_param141), (&_param142), (&_param143), (&_param144), (&_param145), (&_param146), (&_param147), (&_param148), (&_param149), (&_param150), (&_param151), (&_param152), (&_param153), (&_param154), (&_param155), (&_param156));\n_lampOpen = _param155;\n_lampShadowed = _param156;\n}\ncontinue;\n}","if (_lightWeight < 0f) {\n_lightWeight = (-(_lightWeight) * (1f - _driftShare));\n}\n_toLight = (_lightPos - vWorldPos_1);\n_dist = length(_toLight);\n_coneFalloff = 1f;","_coneFalloff = smoothstep(_lightCone[1u], _lightCone[0u], dot((-(_toLight) / vec3(max(_dist, 0.0001f))), _lightDir));","if (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif ((unnamed_2.uLightFalloff & 1i) == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local8 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local8 = 0f;\n}\n_backNdl = _local8;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_lampsLit = (_lampsLit + 1i);\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_occl = 1f;","_lampGlass = vec3<f32>(1f, 1f, 1f);\n_shaded = mix(1f, _occl, _shadowWeight);","_param157 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e116 = reliefLampShade((&_param157));\n_shaded = (_shaded * _e116);","_iesRow = max(_iesProfile, 0f);\n_iesRay = (-(_toLight) / vec3(max(_dist, 0.0001f)));\n_iesU = 0f;","if _fixtureProfiles {\n_iesAngle = acos(clamp(dot(_iesRay, _lightDir), -1f, 1f));","_iesU = (clamp(((_iesAngle / 3.1415927f) * 128f), 0.5f, 127.5f) / _fixtureSize[0u]);\n}\n_iesTurns = 0f;\n_cookieTint = vec3<f32>(1f, 1f, 1f);\nif _fixtureShapes {\n_iesRef = (_iesAxis - (_lightDir * dot(_iesAxis, _lightDir)));\n_iesRefLen = length(_iesRef);\nif (_iesRefLen > 0.00001f) {\n_iesRef = (_iesRef / vec3(_iesRefLen));\n_iesBinormal = cross(_lightDir, _iesRef);\nif (unnamed_2.uFixtureShape[1u] > 1f) {\n_iesTurns = fract((atan2(dot(_iesRay, _iesBinormal), dot(_iesRay, _iesRef)) / 6.2831855f));\n}\nif (unnamed_2.uFixtureShape[2u] > 0f) {\n_cookieAlong = max(dot(_iesRay, _lightDir), 0.0001f);\n_cosOuter = _lightCone[1u];\n_tanOuter = (sqrt(max((1f - (_cosOuter * _cosOuter)), 0f)) / max(_cosOuter, 0.001f));\n_fromAxis = (vec2<f32>(dot(_iesRay, _iesRef), dot(_iesRay, _iesBinormal)) / vec2(_cookieAlong));\n_cookieUv = (((_fromAxis / vec2(max(_tanOuter, 0.001f))) * 0.5f) + vec2(0.5f));\n_cookieTile = max(_cookie, 0f);\n_cookieAt = vec2<f32>((((_cookieTile + clamp(_cookieUv[0u], 0.00390625f, 0.99609375f)) * 128f) / _fixtureSize[0u]), ((clamp(_cookieUv[1u], 0.00390625f, 0.99609375f) * 128f) / _fixtureSize[1u]));\n_cookieSample = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, _cookieAt, 0f).xyz;\n_cookieTint = mix(vec3<f32>(1f, 1f, 1f), _cookieSample, vec3(step(0f, _cookie)));\n}\n}\n}\n_photometric = 1f;\nif _fixtureProfiles {\n_iesBase = (_iesRow * (unnamed_2.uFixtureShape[1u] + 1f));\n_iesTop = (_fixtureSize[1u] - unnamed_2.uFixtureShape[0u]);\n_iesV = ((((_iesTop + _iesBase) + (_iesTurns * unnamed_2.uFixtureShape[1u])) + 0.5f) / _fixtureSize[1u]);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e117 = (_lightExponent > 0f);\n_phi18 = _e117;\nif !(_e117) {\n_phi18 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi18 {\n_local9 = _falloff;\n} else {\n_local9 = (_falloff * _falloff);\n}\n_shape = ((_local9 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param158 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param159 = _lightSourceRadius;\n_param160 = _dist;\nmodelLight((&_param158), (&_param159), (&_param160));","_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\ncontinue;\n}\n_lampLit = (_lampLit + (_lightColor * ((_ndl1 * _shape) * _lightWeight)));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e118 = _toEyeLamp;\nlet _e119 = _lampHalfway;\n_param161 = _specColor;\n_param162 = max(dot(_e118, _e119), 0f);","_param163 = _metal;\nlet _e120 = highlightTint((&_param161), (&_param162), (&_param163));\n_lampSpec = _e120;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e121 = physicalSpecular();\nif _e121 {\nlet _e122 = _n;\nlet _e123 = _toEyeLamp;\n_param164 = _lampNdh;\n_param165 = _ndl1;\n_param166 = dot(_e122, _e123);\n_param167 = _surfaceRoughness;\n_param168 = _lightSourceRadius;\n_param169 = _dist;\nlet _e124 = physicalLobe((&_param164), (&_param165), (&_param166), (&_param167), (&_param168), (&_param169));\n_local10 = _e124;\n} else {\n_param170 = _lampNdh;\n_param171 = _surfaceRoughness;\n_param172 = _lightSourceRadius;\n_param173 = _dist;\nlet _e125 = sphereLobe((&_param170), (&_param171), (&_param172), (&_param173));\n_local10 = _e125;\n}\n_lampLobe = _local10;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_slot = (_slot + 1i);\n}\n}\n_lampOpen = (_lampOpen + ((_lampLit * _albedo) * (1f - _metal)));\n_lampShadowed = _lampOpen;","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e126 = _a;\n_param174 = _seenCentre1;\n_param175 = _right;\n_param176 = _up;\n_param177 = _seenHalf1;\n_param178 = unnamed_2.uAreaLightSize[_e126].zw;\nlet _e127 = areaBarnDoors((&_param174), (&_param175), (&_param176), (&_param177), (&_param178));\n_seenCentre1 = _param174;\n_seenHalf1 = _param177;\nif !(_e127) {\ncontinue;\n}\n_param179 = _n;\n_param180 = _seenCentre1;\n_param181 = _right;\n_param182 = _up;\n_param183 = _seenHalf1;\nlet _e128 = areaSignedForm((&_param179), (&_param180), (&_param181), (&_param182), (&_param183));\n_signedForm = _e128;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local11 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local11 = 0f;\n}\n_backForm = _local11;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e129 = _a;\n_param184 = _seenCentre1;","_param185 = _right;","_param186 = _up;\n_param187 = _seenHalf1;\n_param188 = unnamed_2.uAreaLightColor[_e129];\n_param189 = _form;\n_param190 = _areaOccl;\n_param191 = _areaGlass;\n_param192 = _n;","_param193 = _albedo;\n_param194 = _metal;\n_param195 = _specColor;\n_param196 = _surfaceRoughness;\n_param197 = _modelled;\n_param198 = _lampOpen;\n_param199 = _lampShadowed;\nareaLightAdd((&_param184), (&_param185), (&_param186), (&_param187), (&_param188), (&_param189), (&_param190), (&_param191), (&_param192), (&_param193), (&_param194), (&_param195), (&_param196), (&_param197), (&_param198), (&_param199));\n_lampOpen = _param198;","_lampShadowed = _param199;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","_lampOpenFloor = max(_lampOpen, vec3<f32>(0.000001f, 0.000001f, 0.000001f));\n_lampShade = (_lampShadowed / _lampOpenFloor);","_lit = (_lit + (_lampOpenFloor * _lampShade));","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e130 = _n;\n_param200 = vWorldPos_1;\n_param201 = -(_e130);\nlet _e131 = driftLightIrradiance((&_param200), (&_param201));\n_glassGlow = (_glassGlow + (_e131 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param202 = vWorldPos_1;\n_param203 = _n;\nlet _e132 = driftLightIrradiance((&_param202), (&_param203));\n_driftField = _e132;\nif _modelled {\n_param204 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e133 = modelIrradiance((&_param204));\n_local12 = _e133;\n} else {\n_local12 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local12);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local13 = _albedo;\n} else {\n_local13 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local13;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param205 = _surfaceAt;\nlet _e134 = emissiveTexel((&_param205));\n_emissiveMapped = (_e134 * unnamed_1.uEmissiveScale);","let _e135 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e135);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param206 = _surfaceAt[2u];\nlet _e136 = fxEmission((&_param206));\n_local14 = _e136;\n} else {\n_local14 = 1f;\n}\n_fxGlow = _local14;","_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param207 = _surfaceAt.xy;","_param208 = _n;\nlet _e137 = overlayGlow((&_param207), (&_param208));\n_lit = (_lit + _e137);","_lit = (_lit + _customGlow);","if (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param209 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param210 = vWorldPos_1[1u];\nlet _e138 = mediumFog((&_param209), (&_param210));\n_fog = _e138;\n}\nlet _e139 = modelDiffuseAlone();\nif _e139 {\n_param211 = (_diffuseAlone * _ormOcclusion);\n_param212 = _fog;\nlet _e140 = modelDiffuseOut((&_param211), (&_param212));\n_param213 = _e140;","_param214 = 65504f;\nlet _e141 = heldLight((&_param213), (&_param214));\nlet _e142 = skinProfileCode();\noutColor = vec4<f32>(_e141.x, _e141.y, _e141.z, _e142);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e143 = vWorldPos_1;","let _e144 = unnamed_2.uCameraPos;\n_param215 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param216 = vWorldPos_1[1u];\n_param217 = normalize((_e143 - _e144));\nlet _e145 = mediumGlow((&_param215), (&_param216), (&_param217));\n_glow = _e145;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local15 = (_lit * (1f - _fog));\n} else {\nlet _e146 = _lit;\nlet _e147 = mediumColor();\n_local15 = (mix(_e146, _e147, vec3(_fog)) + _glow);\n}\n_param218 = _local15;\nlet _e148 = applyOutputTransform((&_param218));\n_shaded1 = _e148;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e149 = (unnamed_1.uLightingEnabled == 0i);\n_phi19 = _e149;\nif _e149 {\n_phi19 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi19 {\n_param219 = _refractN;\n_param220 = _surfaceAt;\n_param221 = _frameAt;\n_param222 = _frameTangents;\nlet _e150 = normalMapped((&_param219), (&_param220), (&_param221), (&_param222));\n_refractN = _e150;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e151 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e151[0].xyz, _e151[1].xyz, _e151[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param223 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param224 = 65504f;\nlet _e152 = heldLight((&_param223), (&_param224));\n_behind = _e152;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e153 = _shaded1;\nlet _e154 = _seen;\nlet _e155 = unnamed_1.uGlassTint;\nlet _e156 = _glassTransmission;\nlet _e157 = _fresnel1;\n_param225 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e158 = applyOutputTransform((&_param225));\n_shaded1 = (mix(_e153, (_e154 * _e155.xyz), vec3((_e156 * (1f - _e157)))) + _e158);\n} else {\n_shaded1 = _seen;\n}\n}","_alpha = ((unnamed_1.uOpacity * _coverage) * select(vAlpha_1, 1f, (unnamed_1.uWriteMode[2u] != 0f)));","if (unnamed_1.uWriteMode[0u] != 0f) {\n_z = (distance(vWorldPos_1, unnamed_2.uCameraPos) / 200f);\n_falloff1 = (0.03f / (0.00001f + (((_z * _z) * _z) * _z)));","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e159 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e159.x, _e159.y, _e159.z, (_alpha * _w));\nreturn;\n}","if REFLECTION_MAPS {","_param226 = _reflectedProbe;\n_param227 = _reflectedTint;\n_param228 = _reflectedRoughness;\n_param229 = _ormOcclusion;\n_param230 = _fog;\nreflectionSurfaceOut((&_param226), (&_param227), (&_param228), (&_param229), (&_param230));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e160 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e160.x, _e160.y, _e160.z, 1f);\nreturn;\n}\nlet _e161 = _shaded1;\noutColor = vec4<f32>(_e161.x, _e161.y, _e161.z, _alpha);","@fragment \nfn main(@builtin(position) gl_FragCoord: vec4<f32>, @location(7) vEmissiveColor: vec3<f32>, @location(11) vTangent: vec4<f32>, @location(2) vWorldPos: vec3<f32>, @location(12) vSkyDirect: f32, @location(0) vNormal: vec3<f32>, @location(14) vThickness: f32, @location(6) vUv: vec3<f32>, @location(15) @interpolate(flat) vHasTangents: i32, @location(9) vGrain: f32, @location(10) vRelief: f32, @location(1) @interpolate(perspective, centroid) vColor: vec3<f32>, @location(5) vLightPos: vec4<f32>, @location(4) @interpolate(perspective, centroid) vSpecular: f32, @location(13) vAlpha: f32, @location(8) @interpolate(perspective, centroid) vRoughness: f32, @location(3) vEmissive: f32) -> FragmentOutput {","gl_FragCoord_1 = gl_FragCoord;\nvEmissiveColor_1 = vEmissiveColor;\nvTangent_1 = vTangent;\nvWorldPos_1 = vWorldPos;\nvSkyDirect_1 = vSkyDirect;\nvNormal_1 = vNormal;\nvThickness_1 = vThickness;\nvUv_1 = vUv;\nvHasTangents_1 = vHasTangents;\nvGrain_1 = vGrain;\nvRelief_1 = vRelief;\nvColor_1 = vColor;\nvLightPos_1 = vLightPos;\nvSpecular_1 = vSpecular;\nvAlpha_1 = vAlpha;\nvRoughness_1 = vRoughness;\nvEmissive_1 = vEmissive;\nmain_1();\nreturn FragmentOutput(outReflectedProbe, outReflectedTint, outColor);\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","@id(0) override GLASS_SHADOWS: bool = true;\n@id(6) override MODEL_ANISOTROPIC: bool = false;\n@id(7) override MODEL_HAIR: bool = false;\n@id(8) override MODEL_SKIN: bool = false;\n@id(9) override MODEL_EYE: bool = false;\n@id(15) override MODEL_FINISH: bool = false;\n@id(11) override SKIN_DIFFUSE: bool = false;\n@id(12) override SKIN_ALBEDO: bool = false;\n@id(14) override PHYSICAL_SPECULAR: bool = true;\n@id(10) override SKIN_SCREEN: bool = false;\n@id(13) override MODEL_LIGHTMAP: bool = false;\n@id(22) override LAYER_LOOKS: bool = true;\n@id(20) override WORLD_UVS: bool = true;\n@id(30) override SURFACE_RELIEF: bool = true;\n@id(31) override SURFACE_MIRROR: bool = true;\n@id(21) override LAYERED: bool = true;\n@id(16) override MODEL_CUSTOM: bool = false;\n@id(24) override EMISSIVE_FLOW: bool = true;\n@id(27) override SURFACE_EXTRAS: bool = true;\n@id(3) override SURFACE_EFFECTS: bool = true;\n@id(17) override SURFACE_OVERLAY: bool = true;\n@id(23) override SURFACE_DETAIL: bool = true;\n@id(25) override IRIDESCENT_OVERLAY: bool = true;\n@id(26) override BASE_DECALS: bool = true;\n@id(18) override REFLECTION_SURFACE: bool = false;\n@id(4) override DRIFT_LIGHT: bool = true;\n@id(28) override LAMPS: bool = true;\n@id(1) override CLUSTERED_LIGHTS: bool = true;\n@id(2) override LIGHT_FIXTURES: bool = true;\n@id(29) override LAMP_KINDS: bool = true;\n@id(19) override REFLECTION_MAPS: bool = true;\n@id(5) override MOVING_SUN: bool = true;","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(44) \nvar uClusterTable_t: texture_2d<u32>;\n@group(0) @binding(49) \nvar uPointGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(50) \nvar uShared_tint_s: sampler;\n@group(0) @binding(48) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(52) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(53) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(51) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(54) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(55) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(47) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","fn glassUnmix(_mip: ptr<function, vec4<f32>>, _centreClarity: ptr<function, f32>) -> vec4<f32> {\nvar _share: f32;\nif ((*_centreClarity) >= 1f) {\nlet _e = (*_mip).xyz;\nreturn vec4<f32>(_e.x, _e.y, _e.z, 1f);\n}\n_share = clamp(((1f - (*_mip)[3u]) / (1f - (*_centreClarity))), 0f, 1f);\nif (_share <= 0f) {\nreturn vec4<f32>(1f, 1f, 1f, 0f);\n}\nlet _e1 = clamp((((*_mip).xyz - vec3((1f - _share))) / vec3(_share)), vec3(0f), vec3(1f));","return vec4<f32>(_e1.x, _e1.y, _e1.z, _share);\n}","fn octEncode(_d: ptr<function, vec3<f32>>) -> vec2<f32> {","var _n: vec3<f32>;\nvar _p: vec2<f32>;\nvar _local: vec2<f32>;","_n = ((*_d) / vec3(((abs((*_d)[0u]) + abs((*_d)[1u])) + abs((*_d)[2u]))));\nif (_n[2u] >= 0f) {\n_local = _n.xy;\n} else {\n_local = ((vec2(1f) - abs(vec2<f32>(_n[1u], _n[0u]))) * vec2<f32>(select(-1f, 1f, (_n[0u] >= 0f)), select(-1f, 1f, (_n[1u] >= 0f))));\n}\n_p = _local;\nreturn ((_p * 0.5f) + vec2(0.5f));\n}","fn lampGlassColour(_tintLayer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _tu: ptr<function, vec3<f32>>, _tv: ptr<function, vec3<f32>>, _offset: ptr<function, f32>, _lod: ptr<function, f32>, _clarity: ptr<function, f32>, _ca: ptr<function, f32>, _sa: ptr<function, f32>) -> vec3<f32> {\nvar _colour: vec3<f32>;\nvar _found: f32;\nvar _i: i32;\nvar _disk: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _turned: vec2<f32>;\nvar _spreadDir: vec3<f32>;\nvar _pane: vec4<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec4<f32>;\nvar _param2: f32;","var _local: vec3<f32>;\n_colour = vec3<f32>(0f, 0f, 0f);\n_found = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(0.943f, -0.6f), vec2<f32>(-0.61f, -1.174f), vec2<f32>(-1.1f, 0.454f), vec2<f32>(0.414f, 1.321f), vec2<f32>(0.289f, 0f), vec2<f32>(-0.767f, 0.703f), vec2<f32>(0.766f, 0.999f), vec2<f32>(0.406f, -0.867f), vec2<f32>(0.067f, -0.761f), vec2<f32>(-0.492f, -0.087f), vec2<f32>(-0.225f, 0.836f), vec2<f32>(0.606f, 0.221f));\n_disk = _indexable[_e];\n_turned = vec2<f32>(((_disk[0u] * (*_ca)) - (_disk[1u] * (*_sa))), ((_disk[0u] * (*_sa)) + (_disk[1u] * (*_ca))));","_spreadDir = ((*_toFrag) + ((((*_tu) * _turned[0u]) + ((*_tv) * _turned[1u])) * (*_offset)));\n_param = _spreadDir;\nlet _e1 = octEncode((&_param));\nlet _e2 = vec3<f32>(_e1.x, _e1.y, (*_tintLayer));\n_param1 = textureSampleLevel(uPointGlassTints_t, uShared_tint_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z), (*_lod));\n_param2 = (*_clarity);\nlet _e3 = glassUnmix((&_param1), (&_param2));\n_pane = _e3;\n_colour = (_colour + (_pane.xyz * _pane[3u]));\n_found = (_found + _pane[3u]);","continue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nif (_found > 0f) {\n_local = (_colour / vec3(_found));\n} else {\n_local = vec3<f32>(1f, 1f, 1f);\n}\nreturn _local;\n}","fn lampGlassFrost(_tintLayer: ptr<function, f32>, _centreUv: ptr<function, vec2<f32>>, _dist: ptr<function, f32>, _paneDistance: ptr<function, f32>, _base: ptr<function, f32>) -> vec3<f32> {","var _clarity: f32;\nvar _behind: f32;\nvar _frost: f32;\nvar _offset: f32;\nvar _texels: f32;\nlet _e = (*_centreUv);\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_tintLayer));\n_clarity = textureSampleLevel(uPointGlassTints_t, uShared_tint_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).w;\n_behind = max(((*_dist) - (*_paneDistance)), 0f);","_frost = (((((1f - _clarity) * 0.57735f) * _behind) * (*_dist)) / max((*_paneDistance), 0.05f));\n_offset = clamp(_frost, (*_base), ((*_base) * 64f));\n_texels = (((_offset / (*_dist)) * f32(vec2<i32>(textureDimensions(uPointGlassTints_t, 0i)).x)) * 0.282095f);\nreturn vec3<f32>(_offset, log2(max(_texels, 1f)), _clarity);\n}","fn tapStrength(_receiverDistance: ptr<function, f32>, _occluderDistance: ptr<function, f32>, _sourceRadius: ptr<function, f32>) -> f32 {\nvar _spread: f32;\nvar _penumbra: f32;\n_spread = (max(((*_receiverDistance) - (*_occluderDistance)), 0f) / max((*_occluderDistance), 0.05f));\n_penumbra = clamp((((*_sourceRadius) * _spread) * 1.6f), 0f, 1f);\nreturn (1f - (_penumbra * _penumbra));\n}","fn shadowReach(_distance_: ptr<function, f32>, _maxDistance: ptr<function, f32>) -> f32 {\nreturn (1f - smoothstep(((*_maxDistance) * 0.35f), (*_maxDistance), (*_distance_)));\n}","fn lampGlassTap(_sampleDir: ptr<function, vec3<f32>>, _glassLayer: ptr<function, f32>, _dist: ptr<function, f32>, _bias: ptr<function, f32>, _far: ptr<function, f32>, _size: ptr<function, f32>) -> f32 {","var _stored: f32;\nvar _param: vec3<f32>;\nvar _storedDistance: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\n_param = (*_sampleDir);\nlet _e = octEncode((&_param));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_glassLayer));\n_stored = textureSampleLevel(uPointShadows_t, uShared_shadow_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;","if (_stored >= 0.9999f) {\nreturn 0f;","}\n_storedDistance = (_stored * (*_far));\nif (((*_dist) - (*_bias)) <= _storedDistance) {\nreturn 0f;","}\n_param1 = max(((*_dist) - _storedDistance), 0f);","_param2 = (*_far);\nlet _e2 = shadowReach((&_param1), (&_param2));\n_param3 = (*_dist);\n_param4 = _storedDistance;\n_param5 = (*_size);\nlet _e3 = tapStrength((&_param3), (&_param4), (&_param5));\nreturn (_e2 * _e3);\n}","fn lampGlassNear(_tintLayer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _dist: ptr<function, f32>, _radius: ptr<function, f32>) -> bool {\nvar _texels: f32;\nvar _around: vec4<f32>;\nvar _param: vec3<f32>;\n_texels = ((((*_radius) / (*_dist)) * f32(vec2<i32>(textureDimensions(uPointGlassTints_t, 0i)).x)) * 0.282095f);\n_param = (*_toFrag);\nlet _e = octEncode((&_param));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_tintLayer));\n_around = textureSampleLevel(uPointGlassTints_t, uShared_tint_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (log2(max(_texels, 1f)) + 1f));\nreturn (min(min(_around[0u], _around[1u]), min(_around[2u], _around[3u])) < 0.998f);\n}","fn lampGlassTint(_layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _sourceRadius: ptr<function, f32>) -> vec3<f32> {\nvar _dist: f32;\nvar _glassLayer: f32;\nvar _tintLayer: f32;\nvar _param: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;","var _param3: f32;\nvar _bias: f32;\nvar _centreUv: vec2<f32>;\nvar _param4: vec3<f32>;\nvar _paneStored: f32;\nvar _paneDistance: f32;","var _local: f32;\nvar _spread: f32;\nvar _fwd: vec3<f32>;\nvar _lift: vec3<f32>;\nvar _tu: vec3<f32>;\nvar _tv: vec3<f32>;\nvar _alongX: vec3<f32>;\nvar _alongY: vec3<f32>;\nvar _radius: f32;\nvar _widthX: f32;\nvar _widthY: f32;\nvar _penumbra: f32;\nvar _acrossX: vec3<f32>;\nvar _acrossY: vec3<f32>;","var _seenX: f32;\nvar _seenY: f32;\nvar _local1: vec3<f32>;\nvar _local2: vec3<f32>;\nvar _halfX: f32;","var _halfY: f32;\nvar _angle: f32;\nvar _ca: f32;\nvar _sa: f32;\nvar _cover: f32;\nvar _i: i32;\nvar _disk: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _turned: vec2<f32>;\nvar _sampleDir: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _frost: vec3<f32>;\nvar _param11: f32;","var _param12: vec2<f32>;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\nvar _colour: vec3<f32>;\nvar _param16: f32;\nvar _param17: vec3<f32>;\nvar _param18: vec3<f32>;","var _param19: vec3<f32>;\nvar _param20: f32;","var _param21: f32;\nvar _param22: f32;\nvar _param23: f32;\nvar _param24: f32;\nif (vec2<i32>(textureDimensions(uPointGlassTints_t, 0i)).x <= 1i) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_dist = length((*_toFrag));\nif (_dist <= (*_near)) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_glassLayer = ((*_layer) + 1f);\n_tintLayer = ((*_layer) * 0.5f);\n_param = _tintLayer;\n_param1 = (*_toFrag);\n_param2 = _dist;\n_param3 = 0.262f;","let _e = lampGlassNear((&_param), (&_param1), (&_param2), (&_param3));\nif !(_e) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_bias = (0.04f + (_dist * 0.015f));\n_param4 = (*_toFrag);\nlet _e1 = octEncode((&_param4));\n_centreUv = _e1;\nlet _e2 = _centreUv;\nlet _e3 = vec3<f32>(_e2.x, _e2.y, _glassLayer);\n_paneStored = textureSampleLevel(uPointShadows_t, uShared_shadow_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), 0f).x;","if (_paneStored >= 0.9999f) {\n_local = _dist;\n} else {\n_local = (_paneStored * (*_far));\n}\n_paneDistance = _local;\n_spread = (max((_dist - _paneDistance), 0f) / max(_paneDistance, 0.05f));\n_fwd = ((*_toFrag) / vec3(_dist));\n_lift = select(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3((abs(_fwd[1u]) < 0.9f)));\n_tu = normalize(cross(_lift, _fwd));\n_tv = cross(_fwd, _tu);\n_alongX = _tu;\n_alongY = _tv;\n_radius = (clamp(((*_sourceRadius) * _spread), 0.01f, 0.25f) + 0.012f);\n_widthX = _radius;\n_widthY = _radius;\n_penumbra = (*_sourceRadius);\nif ((*_halfSize)[0u] > 0f) {\n_acrossX = ((*_right) - (_fwd * dot((*_right), _fwd)));\n_acrossY = ((*_up) - (_fwd * dot((*_up), _fwd)));\n_seenX = length(_acrossX);\n_seenY = length(_acrossY);\nif (_seenX > 0.00001f) {\n_local1 = (_acrossX / vec3(_seenX));","} else {\n_local1 = vec3<f32>(0f, 0f, 0f);\n}\n_alongX = _local1;\nif (_seenY > 0.00001f) {\n_local2 = (_acrossY / vec3(_seenY));\n} else {\n_local2 = vec3<f32>(0f, 0f, 0f);\n}\n_alongY = _local2;\n_halfX = ((*_halfSize)[0u] * _seenX);\n_halfY = ((*_halfSize)[1u] * _seenY);","_widthX = (min((_halfX * _spread), 0.25f) + 0.012f);\n_widthY = (min((_halfY * _spread), 0.25f) + 0.012f);","_penumbra = min(_halfX, _halfY);","}\n_angle = (f32((i32(gl_FragCoord_1[0u]) & 1i)) * 1.1999816f);\n_ca = cos(_angle);\n_sa = sin(_angle);\n_cover = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e4 = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(0.943f, -0.6f), vec2<f32>(-0.61f, -1.174f), vec2<f32>(-1.1f, 0.454f), vec2<f32>(0.414f, 1.321f), vec2<f32>(0.289f, 0f), vec2<f32>(-0.767f, 0.703f), vec2<f32>(0.766f, 0.999f), vec2<f32>(0.406f, -0.867f), vec2<f32>(0.067f, -0.761f), vec2<f32>(-0.492f, -0.087f), vec2<f32>(-0.225f, 0.836f), vec2<f32>(0.606f, 0.221f));\n_disk = _indexable[_e4];\n_turned = vec2<f32>(((_disk[0u] * _ca) - (_disk[1u] * _sa)), ((_disk[0u] * _sa) + (_disk[1u] * _ca)));\n_sampleDir = (((*_toFrag) + (_alongX * (_turned[0u] * _widthX))) + (_alongY * (_turned[1u] * _widthY)));\n_param5 = _sampleDir;\n_param6 = _glassLayer;\n_param7 = _dist;\n_param8 = _bias;\n_param9 = (*_far);\n_param10 = _penumbra;\nlet _e5 = lampGlassTap((&_param5), (&_param6), (&_param7), (&_param8), (&_param9), (&_param10));\n_cover = (_cover + _e5);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nif (_cover <= 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e6 = _widthX;\nlet _e7 = _widthY;\n_param11 = _tintLayer;\n_param12 = _centreUv;\n_param13 = _dist;\n_param14 = _paneDistance;\n_param15 = max(_e6, _e7);\nlet _e8 = lampGlassFrost((&_param11), (&_param12), (&_param13), (&_param14), (&_param15));\n_frost = _e8;\n_param16 = _tintLayer;\n_param17 = (*_toFrag);\n_param18 = _tu;","_param19 = _tv;\n_param20 = _frost[0u];\n_param21 = _frost[1u];\n_param22 = _frost[2u];\n_param23 = _ca;\n_param24 = _sa;","let _e9 = lampGlassColour((&_param16), (&_param17), (&_param18), (&_param19), (&_param20), (&_param21), (&_param22), (&_param23), (&_param24));\n_colour = _e9;\nreturn mix(vec3<f32>(1f, 1f, 1f), _colour, vec3((_cover / f32(clamp(unnamed_2.uShadowFilterTaps, 1i, 12i)))));","fn areaGlassTint(_layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>) -> vec3<f32> {","var _param: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;","var _param3: f32;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec2<f32>;\nvar _param7: f32;","if GLASS_SHADOWS {","_param = (*_layer);\n_param1 = (*_toFrag);\n_param2 = (*_far);\n_param3 = (*_near);\n_param4 = (*_right);\n_param5 = (*_up);\n_param6 = (*_halfSize);\n_param7 = 0f;\nlet _e = lampGlassTint((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\nreturn _e;","fn areaShadow(_maps_t: texture_2d_array<f32>, _maps_s: sampler, _layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>) -> f32 {\nvar _dist: f32;\nvar _bias: f32;\nvar _centreStored: f32;\nvar _param: vec3<f32>;\nvar _occluderDistance: f32;\nvar _local: f32;\nvar _spread: f32;\nvar _fwd: vec3<f32>;\nvar _acrossX: vec3<f32>;\nvar _acrossY: vec3<f32>;","var _seenX: f32;\nvar _seenY: f32;\nvar _alongX: vec3<f32>;\nvar _local1: vec3<f32>;\nvar _alongY: vec3<f32>;\nvar _local2: vec3<f32>;\nvar _halfX: f32;","var _halfY: f32;\nvar _widthX: f32;\nvar _widthY: f32;\nvar _angle: f32;\nvar _ca: f32;\nvar _sa: f32;\nvar _lit: f32;\nvar _taken: f32;","var _lowest: f32;\nvar _highest: f32;\nvar _i: i32;\nvar _disk: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _turned: vec2<f32>;\nvar _sampleDir: vec3<f32>;\nvar _stored: f32;\nvar _param1: vec3<f32>;\nvar _tap: f32;\nvar _storedDistance: f32;\nvar _reach: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _phi: bool;\nvar _phi1: bool;\n_dist = length((*_toFrag));\nif (_dist <= (*_near)) {\nreturn 1f;\n}\n_bias = (0.04f + (_dist * 0.015f));\n_param = (*_toFrag);\nlet _e = octEncode((&_param));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_centreStored = textureSampleLevel(_maps_t, _maps_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\nif (_centreStored >= 0.9999f) {\n_local = _dist;\n} else {\n_local = (_centreStored * (*_far));\n}\n_occluderDistance = _local;\n_spread = (max((_dist - _occluderDistance), 0f) / max(_occluderDistance, 0.05f));\n_fwd = ((*_toFrag) / vec3(_dist));\n_acrossX = ((*_right) - (_fwd * dot((*_right), _fwd)));\n_acrossY = ((*_up) - (_fwd * dot((*_up), _fwd)));\n_seenX = length(_acrossX);\n_seenY = length(_acrossY);\nif (_seenX > 0.00001f) {\n_local1 = (_acrossX / vec3(_seenX));","_angle = (f32((i32(gl_FragCoord_1[0u]) & 1i)) * 1.1999816f);\n_ca = cos(_angle);\n_sa = sin(_angle);\n_lit = 0f;\n_taken = 0f;\n_lowest = 1f;\n_highest = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e2 = (_i == 4i);\n_phi = _e2;\nif _e2 {\n_phi = ((_highest - _lowest) < 0.0039f);\n}\nif _phi {\nbreak;\n}\nlet _e3 = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(0.943f, -0.6f), vec2<f32>(-0.61f, -1.174f), vec2<f32>(-1.1f, 0.454f), vec2<f32>(0.414f, 1.321f), vec2<f32>(0.289f, 0f), vec2<f32>(-0.767f, 0.703f), vec2<f32>(0.766f, 0.999f), vec2<f32>(0.406f, -0.867f), vec2<f32>(0.067f, -0.761f), vec2<f32>(-0.492f, -0.087f), vec2<f32>(-0.225f, 0.836f), vec2<f32>(0.606f, 0.221f));\n_disk = _indexable[_e3];\n_turned = vec2<f32>(((_disk[0u] * _ca) - (_disk[1u] * _sa)), ((_disk[0u] * _sa) + (_disk[1u] * _ca)));\n_sampleDir = (((*_toFrag) + (_alongX * (_turned[0u] * _widthX))) + (_alongY * (_turned[1u] * _widthY)));\n_param1 = _sampleDir;\nlet _e4 = octEncode((&_param1));\nlet _e5 = vec3<f32>(_e4.x, _e4.y, (*_layer));\n_stored = textureSampleLevel(_maps_t, _maps_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z), 0f).x;\n_tap = 1f;","_storedDistance = (_stored * (*_far));\nlet _e6 = (_stored < 0.9999f);\n_phi1 = _e6;\nif _e6 {\n_phi1 = ((_dist - _bias) > _storedDistance);\n}\nif _phi1 {\n_param2 = max((_dist - _storedDistance), 0f);\n_param3 = (*_far);\nlet _e7 = shadowReach((&_param2), (&_param3));\n_reach = _e7;","let _e8 = _reach;\nlet _e9 = _halfX;\nlet _e10 = _halfY;","_param4 = _dist;","_param5 = _storedDistance;\n_param6 = min(_e9, _e10);\nlet _e11 = tapStrength((&_param4), (&_param5), (&_param6));\n_tap = (1f - (_e8 * _e11));\n}\n_lit = (_lit + _tap);\n_taken = (_taken + 1f);\n_lowest = min(_lowest, _tap);\n_highest = max(_highest, _tap);","continue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (_lit / max(_taken, 1f));","fn pointShadow(_maps_t: texture_2d_array<f32>, _maps_s: sampler, _layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _sourceRadius: ptr<function, f32>) -> f32 {\nvar _dist: f32;\nvar _bias: f32;\nvar _centreStored: f32;\nvar _param: vec3<f32>;\nvar _occluderDistance: f32;\nvar _local: f32;\nvar _spread: f32;\nvar _radius: f32;\nvar _fwd: vec3<f32>;\nvar _up: vec3<f32>;\nvar _tu: vec3<f32>;\nvar _tv: vec3<f32>;\nvar _angle: f32;\nvar _ca: f32;\nvar _sa: f32;\nvar _lit: f32;\nvar _taken: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _phi: bool;\nvar _phi1: bool;\n_dist = length((*_toFrag));\nif (_dist <= (*_near)) {\nreturn 1f;\n}\n_bias = (0.04f + (_dist * 0.015f));\n_param = (*_toFrag);\nlet _e = octEncode((&_param));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_centreStored = textureSampleLevel(_maps_t, _maps_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\nif (_centreStored >= 0.9999f) {\n_local = _dist;\n} else {\n_local = (_centreStored * (*_far));\n}\n_occluderDistance = _local;\n_spread = (max((_dist - _occluderDistance), 0f) / max(_occluderDistance, 0.05f));\n_radius = (clamp(((*_sourceRadius) * _spread), 0.01f, 0.25f) + 0.012f);\n_fwd = normalize((*_toFrag));\n_up = select(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3((abs(_fwd[1u]) < 0.9f)));\n_tu = normalize(cross(_up, _fwd));\n_tv = cross(_fwd, _tu);\n_angle = (f32((i32(gl_FragCoord_1[0u]) & 1i)) * 1.1999816f);\n_ca = cos(_angle);\n_sa = sin(_angle);\n_lit = 0f;\n_taken = 0f;\n_lowest = 1f;\n_highest = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e2 = (_i == 4i);\n_phi = _e2;\nif _e2 {\n_phi = ((_highest - _lowest) < 0.0039f);\n}\nif _phi {\nbreak;\n}\nlet _e3 = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(0.943f, -0.6f), vec2<f32>(-0.61f, -1.174f), vec2<f32>(-1.1f, 0.454f), vec2<f32>(0.414f, 1.321f), vec2<f32>(0.289f, 0f), vec2<f32>(-0.767f, 0.703f), vec2<f32>(0.766f, 0.999f), vec2<f32>(0.406f, -0.867f), vec2<f32>(0.067f, -0.761f), vec2<f32>(-0.492f, -0.087f), vec2<f32>(-0.225f, 0.836f), vec2<f32>(0.606f, 0.221f));\n_disk = _indexable[_e3];\n_turned = vec2<f32>(((_disk[0u] * _ca) - (_disk[1u] * _sa)), ((_disk[0u] * _sa) + (_disk[1u] * _ca)));\n_sampleDir = ((*_toFrag) + (((_tu * _turned[0u]) + (_tv * _turned[1u])) * _radius));\n_param1 = _sampleDir;\nlet _e4 = octEncode((&_param1));\nlet _e5 = vec3<f32>(_e4.x, _e4.y, (*_layer));\n_stored = textureSampleLevel(_maps_t, _maps_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z), 0f).x;\n_tap = 1f;","let _e8 = _reach;\n_param4 = _dist;","_param5 = _storedDistance;\n_param6 = (*_sourceRadius);\nlet _e9 = tapStrength((&_param4), (&_param5), (&_param6));\n_tap = (1f - (_e8 * _e9));\n}\n_lit = (_lit + _tap);\n_taken = (_taken + 1f);\n_lowest = min(_lowest, _tap);\n_highest = max(_highest, _tap);","fn pointGlassTint(_layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _sourceRadius: ptr<function, f32>) -> vec3<f32> {","_param = (*_layer);\n_param1 = (*_toFrag);\n_param2 = (*_far);\n_param3 = (*_near);\n_param4 = vec3<f32>(0f, 0f, 0f);\n_param5 = vec3<f32>(0f, 0f, 0f);\n_param6 = vec2<f32>(0f, 0f);\n_param7 = (*_sourceRadius);\nlet _e = lampGlassTint((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\nreturn _e;","var _fixtureSize: vec2<f32>;\nvar _fixtureProfiles: bool;\nvar _fixtureShapes: bool;\nvar _packedIndices: vec4<u32>;\nvar _slot: i32;\nvar _lightChannels: f32;\nvar _lightExponent: f32;","var _toLight: vec3<f32>;\nvar _dist: f32;\nvar _coneFalloff: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window1: f32;\nvar _ndl1: f32;\nvar _backNdl: f32;\nvar _local8: f32;\nvar _shadowWeight: f32;\nvar _grazing: f32;\nvar _normalOffset: f32;\nvar _receiverPoint: vec3<f32>;\nvar _local9: vec3<f32>;","var _occl: f32;","var _shadowRead: i32;\nvar _layer: i32;\nvar _local10: i32;\nvar _staticGlass: vec3<f32>;\nvar _liveGlass: vec3<f32>;\nvar _param157: f32;\nvar _param158: vec3<f32>;\nvar _param159: f32;\nvar _param160: f32;\nvar _param161: f32;\nvar _param162: f32;\nvar _param163: vec3<f32>;\nvar _param164: f32;\nvar _param165: f32;","var _param166: f32;\nvar _liveOccl: f32;\nvar _liveWeight: f32;\nvar _liveLayer: i32;\nvar _local11: i32;\nvar _param167: f32;\nvar _param168: vec3<f32>;\nvar _param169: f32;\nvar _param170: f32;\nvar _param171: f32;\nvar _param172: f32;\nvar _param173: vec3<f32>;","var _param174: f32;\nvar _param175: f32;\nvar _param176: f32;\nvar _lampGlass: vec3<f32>;\nvar _shaded: f32;","var _param177: vec3<f32>;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local12: f32;\nvar _param178: vec3<f32>;\nvar _param179: f32;\nvar _param180: f32;\nvar _lampModelLight: vec3<f32>;\nvar _param181: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param182: vec3<f32>;\nvar _param183: f32;","var _param184: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local13: f32;","var _param185: f32;\nvar _param186: f32;\nvar _param187: f32;\nvar _param188: f32;\nvar _param189: f32;\nvar _param190: f32;\nvar _param191: f32;\nvar _param192: f32;\nvar _param193: f32;\nvar _param194: f32;","var _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param195: vec3<f32>;\nvar _param196: vec3<f32>;\nvar _param197: vec3<f32>;\nvar _param198: vec2<f32>;\nvar _param199: vec2<f32>;\nvar _signedForm: f32;\nvar _param200: vec3<f32>;\nvar _param201: vec3<f32>;\nvar _param202: vec3<f32>;\nvar _param203: vec3<f32>;\nvar _param204: vec2<f32>;","var _form: f32;\nvar _backForm: f32;\nvar _local14: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _areaCentreVec: vec3<f32>;\nvar _areaCentreDist: f32;\nvar _areaCentreNdl: f32;\nvar _local15: f32;\nvar _areaGrazing: f32;\nvar _areaNormalOffset: f32;\nvar _areaShadowFrom: vec3<f32>;\nvar _areaLayer: i32;\nvar _param205: f32;\nvar _param206: vec3<f32>;\nvar _param207: f32;\nvar _param208: f32;\nvar _param209: vec3<f32>;\nvar _param210: vec3<f32>;\nvar _param211: vec2<f32>;\nvar _param212: f32;\nvar _param213: vec3<f32>;\nvar _param214: f32;\nvar _param215: f32;\nvar _param216: vec3<f32>;\nvar _param217: vec3<f32>;\nvar _param218: vec2<f32>;\nvar _areaLiveLayer: i32;\nvar _param219: f32;\nvar _param220: vec3<f32>;\nvar _param221: f32;\nvar _param222: f32;\nvar _param223: vec3<f32>;\nvar _param224: vec3<f32>;\nvar _param225: vec2<f32>;\nvar _param226: f32;\nvar _param227: vec3<f32>;\nvar _param228: f32;\nvar _param229: f32;\nvar _param230: vec3<f32>;","var _param231: vec3<f32>;\nvar _param232: vec2<f32>;\nvar _param233: vec3<f32>;\nvar _param234: vec3<f32>;\nvar _param235: vec3<f32>;\nvar _param236: vec2<f32>;\nvar _param237: vec3<f32>;\nvar _param238: f32;\nvar _param239: f32;\nvar _param240: vec3<f32>;\nvar _param241: vec3<f32>;\nvar _param242: vec3<f32>;\nvar _param243: f32;\nvar _param244: vec3<f32>;\nvar _param245: f32;\nvar _param246: bool;\nvar _param247: vec3<f32>;\nvar _param248: vec3<f32>;","var _param249: vec3<f32>;\nvar _param250: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param251: vec3<f32>;\nvar _param252: vec3<f32>;","var _local16: vec3<f32>;\nvar _param253: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local17: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param254: vec3<f32>;\nvar _fxGlow: f32;\nvar _local18: f32;\nvar _param255: f32;","var _param256: vec2<f32>;\nvar _param257: vec3<f32>;","var _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param258: f32;\nvar _param259: f32;\nvar _param260: vec3<f32>;\nvar _param261: f32;\nvar _param262: vec3<f32>;\nvar _param263: f32;\nvar _glow: vec3<f32>;\nvar _param264: f32;\nvar _param265: f32;\nvar _param266: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local19: vec3<f32>;\nvar _param267: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param268: vec3<f32>;\nvar _param269: vec3<f32>;\nvar _param270: vec2<f32>;\nvar _param271: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param272: vec3<f32>;\nvar _param273: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param274: vec3<f32>;","var _param275: vec3<f32>;\nvar _param276: vec3<f32>;\nvar _param277: f32;\nvar _param278: f32;\nvar _param279: f32;","_packedIndices = vec4<u32>(0u, 0u, 0u, 0u);\n_slot = 0i;\nloop {\nif (_slot < 504i) {\n_lightChannels = 1f;\n_lightExponent = 0f;\n_areaDoors = vec2<f32>(0f, 0f);\n_clusteredArea = false;\n_areaTwoSided = 0f;","if (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif ((unnamed_2.uLightFalloff & 1i) == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local8 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local8 = 0f;\n}\n_backNdl = _local8;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_lampsLit = (_lampsLit + 1i);\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_grazing = (1f - _ndl1);\n_normalOffset = ((((0.06f + (_dist * 0.05f)) * _grazing) * _grazing) + 0.02f);\nlet _e116 = vWorldPos_1;\nif ((_thin > 0f) && (_ndl1 <= 0f)) {\n_local9 = -(_n);\n} else {\n_local9 = _n;\n}\n_receiverPoint = (_e116 + (_local9 * _normalOffset));","if (_ndl1 <= 0f) {\n_receiverPoint = (vWorldPos_1 + ((_toLight / vec3(max(_dist, 0.0001f))) * 0.03f));","_occl = 1f;","_shadowRead = clamp(_shadowSlot, 0i, 15i);\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local10 = (unnamed_2.uPointShadowLayer[_shadowRead][0u]);\n} else {\n_local10 = -1i;\n}\n_layer = _local10;\n_staticGlass = vec3<f32>(1f, 1f, 1f);","_liveGlass = vec3<f32>(1f, 1f, 1f);","if ((_layer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e117 = _receiverPoint;\nlet _e118 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e119 = _shadowRead;\nlet _e120 = _shadowRead;\nlet _e121 = _shadowRead;\n_param157 = f32(_layer);","_param158 = (_e117 - _e118.xyz);\n_param159 = (unnamed_2.uPointShadowProjection[_e119][3u]);\n_param160 = (unnamed_2.uPointShadowNear[_e120][0u]);\n_param161 = (unnamed_2.uPointShadowSize[_e121][0u]);\nlet _e122 = pointGlassTint((&_param157), (&_param158), (&_param159), (&_param160), (&_param161));\n_staticGlass = _e122;\nlet _e123 = _receiverPoint;\nlet _e124 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e125 = _shadowRead;\nlet _e126 = _shadowRead;","let _e127 = _shadowRead;\n_param162 = f32(_layer);\n_param163 = (_e123 - _e124.xyz);\n_param164 = (unnamed_2.uPointShadowProjection[_e125][3u]);\n_param165 = (unnamed_2.uPointShadowNear[_e126][0u]);\n_param166 = (unnamed_2.uPointShadowSize[_e127][0u]);\nlet _e128 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param162), (&_param163), (&_param164), (&_param165), (&_param166));\n_occl = mix(1f, _e128, (unnamed_2.uPointShadowWeight[_shadowRead][0u]));\n}\n_liveOccl = 1f;\n_liveWeight = 0f;\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local11 = (unnamed_2.uLivePointShadowLayer[_shadowRead][0u]);\n} else {\n_local11 = -1i;\n}\n_liveLayer = _local11;\nif ((_liveLayer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e129 = _receiverPoint;\nlet _e130 = unnamed_2.uLivePointShadowProjection[_shadowRead];","let _e131 = _shadowRead;\nlet _e132 = _shadowRead;\nlet _e133 = _shadowRead;\n_param167 = f32(_liveLayer);\n_param168 = (_e129 - _e130.xyz);\n_param169 = (unnamed_2.uLivePointShadowProjection[_e131][3u]);\n_param170 = (unnamed_2.uLivePointShadowNear[_e132][0u]);\n_param171 = (unnamed_2.uLivePointShadowSize[_e133][0u]);\nlet _e134 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param167), (&_param168), (&_param169), (&_param170), (&_param171));\n_liveOccl = _e134;\n_liveWeight = (unnamed_2.uLivePointShadowWeight[_shadowRead][0u]);\nlet _e135 = _receiverPoint;\nlet _e136 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e137 = _shadowRead;\nlet _e138 = _shadowRead;\nlet _e139 = _shadowRead;\n_param172 = f32(_liveLayer);\n_param173 = (_e135 - _e136.xyz);\n_param174 = (unnamed_2.uLivePointShadowProjection[_e137][3u]);","_param175 = (unnamed_2.uLivePointShadowNear[_e138][0u]);\n_param176 = (unnamed_2.uLivePointShadowSize[_e139][0u]);\nlet _e140 = pointGlassTint((&_param172), (&_param173), (&_param174), (&_param175), (&_param176));\n_liveGlass = _e140;\n}\n_occl = (_occl * mix(1f, _liveOccl, _liveWeight));\n_lampGlass = (mix(vec3<f32>(1f, 1f, 1f), _staticGlass, vec3((unnamed_2.uPointShadowWeight[_shadowRead][0u]))) * mix(vec3<f32>(1f, 1f, 1f), _liveGlass, vec3(_liveWeight)));\n_shaded = mix(1f, _occl, _shadowWeight);","_param177 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e141 = reliefLampShade((&_param177));\n_shaded = (_shaded * _e141);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e142 = (_lightExponent > 0f);\n_phi18 = _e142;\nif !(_e142) {\n_phi18 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi18 {\n_local12 = _falloff;\n} else {\n_local12 = (_falloff * _falloff);\n}\n_shape = ((_local12 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param178 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param179 = _lightSourceRadius;\n_param180 = _dist;\nmodelLight((&_param178), (&_param179), (&_param180));","_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e143 = mDiffuse;\n_param181 = _shaded;\nlet _e144 = modelShade((&_param181));\n_lampShadowed = (_lampShadowed + ((((_e143 * _e144) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e145 = _toEyeLamp;\nlet _e146 = _lampHalfway;\n_param182 = _specColor;\n_param183 = max(dot(_e145, _e146), 0f);\n_param184 = _metal;","let _e147 = highlightTint((&_param182), (&_param183), (&_param184));\n_lampSpec = _e147;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e148 = physicalSpecular();\nif _e148 {\nlet _e149 = _n;\nlet _e150 = _toEyeLamp;\n_param185 = _lampNdh;\n_param186 = _ndl1;","_param187 = dot(_e149, _e150);\n_param188 = _surfaceRoughness;\n_param189 = _lightSourceRadius;\n_param190 = _dist;\nlet _e151 = physicalLobe((&_param185), (&_param186), (&_param187), (&_param188), (&_param189), (&_param190));\n_local13 = _e151;\n} else {\n_param191 = _lampNdh;\n_param192 = _surfaceRoughness;\n_param193 = _lightSourceRadius;\n_param194 = _dist;\nlet _e152 = sphereLobe((&_param191), (&_param192), (&_param193), (&_param194));\n_local13 = _e152;\n}\n_lampLobe = _local13;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_lampShadowed = (_lampShadowed + ((_lampHighlight * _shaded) * _lampGlass));\n}\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_slot = (_slot + 1i);\n}\n}","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e153 = _a;\n_param195 = _seenCentre1;\n_param196 = _right;\n_param197 = _up;\n_param198 = _seenHalf1;\n_param199 = unnamed_2.uAreaLightSize[_e153].zw;\nlet _e154 = areaBarnDoors((&_param195), (&_param196), (&_param197), (&_param198), (&_param199));\n_seenCentre1 = _param195;\n_seenHalf1 = _param198;\nif !(_e154) {\ncontinue;\n}\n_param200 = _n;\n_param201 = _seenCentre1;\n_param202 = _right;\n_param203 = _up;\n_param204 = _seenHalf1;\nlet _e155 = areaSignedForm((&_param200), (&_param201), (&_param202), (&_param203), (&_param204));","_signedForm = _e155;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local14 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local14 = 0f;\n}\n_backForm = _local14;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_areaCentreVec = (_centre - vWorldPos_1);\n_areaCentreDist = length(_areaCentreVec);","if (_areaCentreDist > 0.0001f) {","_local15 = max(dot(_n, (_areaCentreVec / vec3(_areaCentreDist))), 0f);\n} else {\n_local15 = 0f;\n}\n_areaCentreNdl = _local15;\n_areaGrazing = (1f - _areaCentreNdl);\n_areaNormalOffset = ((((0.06f + (_areaCentreDist * 0.05f)) * _areaGrazing) * _areaGrazing) + 0.02f);\n_areaShadowFrom = ((vWorldPos_1 + (_n * _areaNormalOffset)) - _centre);\n_areaLayer = (unnamed_2.uAreaShadowLayer[_a][0u]);\nif (_areaLayer >= 0i) {\nlet _e156 = _a;","let _e157 = _a;\n_param205 = f32(_areaLayer);\n_param206 = _areaShadowFrom;\n_param207 = (unnamed_2.uAreaShadowFar[_e156][0u]);\n_param208 = (unnamed_2.uAreaShadowNear[_e157][0u]);\n_param209 = _right;\n_param210 = _up;\n_param211 = _halfSize;\nlet _e158 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param205), (&_param206), (&_param207), (&_param208), (&_param209), (&_param210), (&_param211));\n_areaOccl = mix(1f, _e158, (unnamed_2.uAreaShadowWeight[_a][0u]));\nlet _e159 = _a;\nlet _e160 = _a;\n_param212 = f32(_areaLayer);\n_param213 = _areaShadowFrom;\n_param214 = (unnamed_2.uAreaShadowFar[_e159][0u]);\n_param215 = (unnamed_2.uAreaShadowNear[_e160][0u]);\n_param216 = _right;\n_param217 = _up;\n_param218 = _halfSize;\nlet _e161 = areaGlassTint((&_param212), (&_param213), (&_param214), (&_param215), (&_param216), (&_param217), (&_param218));\n_areaGlass = mix(vec3<f32>(1f, 1f, 1f), _e161, vec3((unnamed_2.uAreaShadowWeight[_a][0u])));\n}\n_areaLiveLayer = (unnamed_2.uLiveAreaShadowLayer[_a][0u]);\nif (_areaLiveLayer >= 0i) {\nlet _e162 = _a;\nlet _e163 = _a;\n_param219 = f32(_areaLiveLayer);","_param220 = _areaShadowFrom;\n_param221 = (unnamed_2.uLiveAreaShadowFar[_e162][0u]);\n_param222 = (unnamed_2.uLiveAreaShadowNear[_e163][0u]);\n_param223 = _right;\n_param224 = _up;\n_param225 = _halfSize;\nlet _e164 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param219), (&_param220), (&_param221), (&_param222), (&_param223), (&_param224), (&_param225));\n_areaOccl = (_areaOccl * mix(1f, _e164, (unnamed_2.uLiveAreaShadowWeight[_a][0u])));\nlet _e165 = _a;\nlet _e166 = _a;\n_param226 = f32(_areaLiveLayer);\n_param227 = _areaShadowFrom;\n_param228 = (unnamed_2.uLiveAreaShadowFar[_e165][0u]);\n_param229 = (unnamed_2.uLiveAreaShadowNear[_e166][0u]);","_param230 = _right;\n_param231 = _up;\n_param232 = _halfSize;\nlet _e167 = areaGlassTint((&_param226), (&_param227), (&_param228), (&_param229), (&_param230), (&_param231), (&_param232));\n_areaGlass = (_areaGlass * mix(vec3<f32>(1f, 1f, 1f), _e167, vec3((unnamed_2.uLiveAreaShadowWeight[_a][0u]))));\n}\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e168 = _a;\n_param233 = _seenCentre1;\n_param234 = _right;\n_param235 = _up;\n_param236 = _seenHalf1;\n_param237 = unnamed_2.uAreaLightColor[_e168];\n_param238 = _form;\n_param239 = _areaOccl;\n_param240 = _areaGlass;\n_param241 = _n;\n_param242 = _albedo;\n_param243 = _metal;\n_param244 = _specColor;\n_param245 = _surfaceRoughness;\n_param246 = _modelled;\n_param247 = _lampOpen;\n_param248 = _lampShadowed;\nareaLightAdd((&_param233), (&_param234), (&_param235), (&_param236), (&_param237), (&_param238), (&_param239), (&_param240), (&_param241), (&_param242), (&_param243), (&_param244), (&_param245), (&_param246), (&_param247), (&_param248));\n_lampOpen = _param247;\n_lampShadowed = _param248;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","_lampShade = clamp((_lampShade - (dpdx(_lampShade) * (f32((i32(gl_FragCoord_1[0u]) & 1i)) - 0.5f))), vec3(0f), vec3(1f));\n_lit = (_lit + (_lampOpenFloor * _lampShade));","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e169 = _n;\n_param249 = vWorldPos_1;","_param250 = -(_e169);\nlet _e170 = driftLightIrradiance((&_param249), (&_param250));\n_glassGlow = (_glassGlow + (_e170 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param251 = vWorldPos_1;\n_param252 = _n;\nlet _e171 = driftLightIrradiance((&_param251), (&_param252));\n_driftField = _e171;","if _modelled {\n_param253 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e172 = modelIrradiance((&_param253));\n_local16 = _e172;\n} else {\n_local16 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local16);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local17 = _albedo;\n} else {\n_local17 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local17;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param254 = _surfaceAt;\nlet _e173 = emissiveTexel((&_param254));\n_emissiveMapped = (_e173 * unnamed_1.uEmissiveScale);","let _e174 = emissiveMask();","_emissiveMapped = (_emissiveMapped * _e174);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param255 = _surfaceAt[2u];\nlet _e175 = fxEmission((&_param255));\n_local18 = _e175;\n} else {\n_local18 = 1f;\n}\n_fxGlow = _local18;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param256 = _surfaceAt.xy;\n_param257 = _n;\nlet _e176 = overlayGlow((&_param256), (&_param257));\n_lit = (_lit + _e176);","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param258 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param259 = vWorldPos_1[1u];\nlet _e177 = mediumFog((&_param258), (&_param259));\n_fog = _e177;\n}\nlet _e178 = modelDiffuseAlone();\nif _e178 {\n_param260 = (_diffuseAlone * _ormOcclusion);\n_param261 = _fog;\nlet _e179 = modelDiffuseOut((&_param260), (&_param261));\n_param262 = _e179;\n_param263 = 65504f;\nlet _e180 = heldLight((&_param262), (&_param263));\nlet _e181 = skinProfileCode();\noutColor = vec4<f32>(_e180.x, _e180.y, _e180.z, _e181);","return;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e182 = vWorldPos_1;\nlet _e183 = unnamed_2.uCameraPos;\n_param264 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param265 = vWorldPos_1[1u];","_param266 = normalize((_e182 - _e183));\nlet _e184 = mediumGlow((&_param264), (&_param265), (&_param266));","_glow = _e184;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local19 = (_lit * (1f - _fog));\n} else {\nlet _e185 = _lit;\nlet _e186 = mediumColor();\n_local19 = (mix(_e185, _e186, vec3(_fog)) + _glow);\n}\n_param267 = _local19;\nlet _e187 = applyOutputTransform((&_param267));\n_shaded1 = _e187;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e188 = (unnamed_1.uLightingEnabled == 0i);\n_phi19 = _e188;\nif _e188 {\n_phi19 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi19 {\n_param268 = _refractN;\n_param269 = _surfaceAt;\n_param270 = _frameAt;\n_param271 = _frameTangents;\nlet _e189 = normalMapped((&_param268), (&_param269), (&_param270), (&_param271));\n_refractN = _e189;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e190 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e190[0].xyz, _e190[1].xyz, _e190[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param272 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param273 = 65504f;\nlet _e191 = heldLight((&_param272), (&_param273));\n_behind = _e191;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e192 = _shaded1;\nlet _e193 = _seen;\nlet _e194 = unnamed_1.uGlassTint;","let _e195 = _glassTransmission;\nlet _e196 = _fresnel1;\n_param274 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e197 = applyOutputTransform((&_param274));\n_shaded1 = (mix(_e192, (_e193 * _e194.xyz), vec3((_e195 * (1f - _e196)))) + _e197);\n} else {\n_shaded1 = _seen;\n}\n}","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e198 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e198.x, _e198.y, _e198.z, (_alpha * _w));\nreturn;\n}","_param275 = _reflectedProbe;","_param276 = _reflectedTint;\n_param277 = _reflectedRoughness;\n_param278 = _ormOcclusion;","_param279 = _fog;\nreflectionSurfaceOut((&_param275), (&_param276), (&_param277), (&_param278), (&_param279));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e199 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e199.x, _e199.y, _e199.z, 1f);\nreturn;\n}\nlet _e200 = _shaded1;\noutColor = vec4<f32>(_e200.x, _e200.y, _e200.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uSunLayers: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","@id(5) override MOVING_SUN: bool = true;\n@id(0) override GLASS_SHADOWS: bool = true;\n@id(6) override MODEL_ANISOTROPIC: bool = false;\n@id(7) override MODEL_HAIR: bool = false;\n@id(8) override MODEL_SKIN: bool = false;\n@id(9) override MODEL_EYE: bool = false;\n@id(15) override MODEL_FINISH: bool = false;\n@id(11) override SKIN_DIFFUSE: bool = false;\n@id(12) override SKIN_ALBEDO: bool = false;\n@id(14) override PHYSICAL_SPECULAR: bool = true;\n@id(10) override SKIN_SCREEN: bool = false;\n@id(13) override MODEL_LIGHTMAP: bool = false;\n@id(22) override LAYER_LOOKS: bool = true;\n@id(20) override WORLD_UVS: bool = true;\n@id(30) override SURFACE_RELIEF: bool = true;\n@id(31) override SURFACE_MIRROR: bool = true;\n@id(21) override LAYERED: bool = true;\n@id(16) override MODEL_CUSTOM: bool = false;\n@id(24) override EMISSIVE_FLOW: bool = true;\n@id(27) override SURFACE_EXTRAS: bool = true;\n@id(3) override SURFACE_EFFECTS: bool = true;\n@id(17) override SURFACE_OVERLAY: bool = true;\n@id(23) override SURFACE_DETAIL: bool = true;\n@id(25) override IRIDESCENT_OVERLAY: bool = true;\n@id(26) override BASE_DECALS: bool = true;\n@id(18) override REFLECTION_SURFACE: bool = false;\n@id(4) override DRIFT_LIGHT: bool = true;\n@id(28) override LAMPS: bool = true;\n@id(1) override CLUSTERED_LIGHTS: bool = true;\n@id(2) override LIGHT_FIXTURES: bool = true;\n@id(29) override LAMP_KINDS: bool = true;\n@id(19) override REFLECTION_MAPS: bool = true;","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(48) \nvar uClusterTable_t: texture_2d<u32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(44) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uSunGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_tint_s: sampler;\n@group(0) @binding(52) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(53) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(51) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(54) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(55) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(49) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(50) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","fn movingSunSpan() -> f32 {\nreturn unnamed_2.uMovingShadowDepthSpan;\n}","fn sunMapFade(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _fromCentre: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_p)[2u] > 1f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_p)[0u] < 0f);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = ((*_p)[0u] > 1f);\n}\nlet _e2 = _phi1;\n_phi2 = _e2;\nif !(_e2) {\n_phi2 = ((*_p)[1u] < 0f);\n}\nlet _e3 = _phi2;\n_phi3 = _e3;\nif !(_e3) {\n_phi3 = ((*_p)[1u] > 1f);\n}\nif _phi3 {\nreturn 0f;","}\n_fromCentre = (abs(((*_p).xy - vec2(0.5f))) * 2f);","return ((1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u]))) * (1f - smoothstep(0.9f, 1f, (*_p)[2u])));\n}","fn sunGlassLayer(_p: ptr<function, vec3<f32>>, _paneLayer: ptr<function, f32>, _tintLayer: ptr<function, f32>, _bias: ptr<function, f32>, _texel: ptr<function, f32>, _uvPerMetre: ptr<function, f32>, _span: ptr<function, f32>) -> vec3<f32> {\nvar _tintSize: f32;\nvar _clarity: f32;\nvar _behind: f32;\nvar _radius: f32;\nvar _lod: f32;\nvar _cover: f32;\nvar _colour: vec3<f32>;\nvar _found: f32;\nvar _i: i32;\nvar _offset: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _edgeUv: vec2<f32>;\nvar _pane: vec4<f32>;\nvar _param: vec4<f32>;\nvar _param1: f32;\nvar _taps: f32;\nvar _local: vec3<f32>;\n_tintSize = f32(vec2<i32>(textureDimensions(uSunGlassTints_t, 0i)).x);\nlet _e = (*_p).xy;\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_tintLayer));\n_clarity = textureSampleLevel(uSunGlassTints_t, uShared_tint_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).w;\nlet _e2 = (*_p).xy;\nlet _e3 = vec3<f32>(_e2.x, _e2.y, (*_paneLayer));\n_behind = (max(((*_p)[2u] - textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), 0f).x), 0f) * (*_span));\n_radius = clamp(((((1f - _clarity) * 0.57735f) * _behind) * (*_uvPerMetre)), (*_texel), ((*_texel) * 64f));\n_lod = log2(max((_radius * _tintSize), 1f));\n_cover = 0f;\n_colour = vec3<f32>(0f, 0f, 0f);\n_found = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e4 = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(-0.326f, -0.406f), vec2<f32>(0.519f, 0.767f), vec2<f32>(0.962f, -0.195f), vec2<f32>(-0.696f, 0.457f), vec2<f32>(-0.792f, -0.598f), vec2<f32>(0.185f, -0.893f), vec2<f32>(0.896f, 0.412f), vec2<f32>(-0.203f, 0.621f), vec2<f32>(0.473f, -0.48f), vec2<f32>(0.507f, 0.064f), vec2<f32>(-0.322f, -0.933f), vec2<f32>(-0.84f, -0.074f));\n_offset = _indexable[_e4];\n_edgeUv = ((*_p).xy + (_offset * (*_texel)));","let _e5 = _edgeUv;\nlet _e6 = vec3<f32>(_e5.x, _e5.y, (*_paneLayer));\n_cover = (_cover + select(0f, 1f, ((*_p)[2u] > (textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z), 0f).x + (*_bias)))));\nlet _e7 = ((*_p).xy + (_offset * _radius));\nlet _e8 = vec3<f32>(_e7.x, _e7.y, (*_tintLayer));\n_param = textureSampleLevel(uSunGlassTints_t, uShared_tint_s, vec2<f32>(_e8.x, _e8.y), i32(_e8.z), _lod);\n_param1 = _clarity;\nlet _e9 = glassUnmix((&_param), (&_param1));\n_pane = _e9;\n_colour = (_colour + (_pane.xyz * _pane[3u]));\n_found = (_found + _pane[3u]);","continue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_taps = f32(clamp(unnamed_2.uShadowFilterTaps, 1i, 12i));","if (_found > 0f) {\n_local = (_colour / vec3(_found));\n} else {\n_local = vec3<f32>(1f, 1f, 1f);\n}\nreturn mix(vec3<f32>(1f, 1f, 1f), _local, vec3((_cover / _taps)));\n}","fn movingSunAt() -> vec3<f32> {\nvar _l: vec4<f32>;\nlet _e = vWorldPos_1;\n_l = (unnamed_2.uMovingLightViewProj * vec4<f32>(_e.x, _e.y, _e.z, 1f));\nreturn (((_l.xyz / vec3(_l[3u])) * 0.5f) + vec3(0.5f));\n}","fn sunGlassLookup(_directionalNdl: ptr<function, f32>) -> vec3<f32> {\nvar _p: vec3<f32>;\nvar _uvPerMetre: f32;\nvar _pm: vec3<f32>;\nvar _movingPerMetre: f32;\nvar _fromCentre: vec2<f32>;\nvar _edgeFade: f32;\nvar _shadowSlope: f32;\nvar _lowElevationFade: f32;\nvar _strength: f32;","var _bias: f32;\nvar _texel: f32;\nvar _staticTint: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _movingTint: vec3<f32>;","var _local: vec3<f32>;\nvar _local1: f32;\nvar _local2: f32;\nvar _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;","var _param12: f32;\nvar _param13: f32;\nvar _param14: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nvar _phi4: bool;\nvar _phi5: bool;\n_p = vLightPos_1.xyz;\n_p = ((_p * 0.5f) + vec3(0.5f));\n_uvPerMetre = (length(dpdx(_p.xy)) / max(length(dpdx(vWorldPos_1)), 0.000001f));\n_pm = _p;\n_movingPerMetre = _uvPerMetre;","if MOVING_SUN {","let _e = movingSunAt();","_pm = _e;\n_movingPerMetre = (length(dpdx(_pm.xy)) / max(length(dpdx(vWorldPos_1)), 0.000001f));","let _e1 = (unnamed_2.uShadowStrength <= 0f);\n_phi = _e1;\nif !(_e1) {\n_phi = (vec2<i32>(textureDimensions(uSunGlassTints_t, 0i)).x <= 1i);\n}\nif _phi {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nif ((*_directionalNdl) <= 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e2 = (_p[2u] > 1f);\n_phi1 = _e2;\nif !(_e2) {\n_phi1 = (_p[0u] < 0f);\n}\nlet _e3 = _phi1;","if !(_e3) {\n_phi2 = (_p[0u] > 1f);\n}\nlet _e4 = _phi2;\n_phi3 = _e4;\nif !(_e4) {\n_phi3 = (_p[1u] < 0f);\n}\nlet _e5 = _phi3;\n_phi4 = _e5;","if !(_e5) {","_phi4 = (_p[1u] > 1f);\n}\nif _phi4 {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_fromCentre = (abs((_p.xy - vec2(0.5f))) * 2f);\n_edgeFade = (1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u])));\n_edgeFade = (_edgeFade * (1f - smoothstep(0.9f, 1f, _p[2u])));\n_shadowSlope = (length(unnamed_2.uDirectionalDir.xz) / max(unnamed_2.uDirectionalDir[1u], 0.001f));","_lowElevationFade = (1f - smoothstep((unnamed_2.uShadowMaxSlope * 0.65f), unnamed_2.uShadowMaxSlope, _shadowSlope));\n_strength = ((unnamed_2.uShadowStrength * _edgeFade) * _lowElevationFade);\nif (_strength <= 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_bias = (0.14f / unnamed_2.uShadowDepthSpan);\n_texel = (1.35f / unnamed_2.uShadowMapSize);\n_param = _p;","_param1 = 3f;\n_param2 = 0f;\n_param3 = _bias;\n_param4 = _texel;\n_param5 = _uvPerMetre;\n_param6 = unnamed_2.uShadowDepthSpan;\nlet _e6 = sunGlassLayer((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5), (&_param6));","_staticTint = _e6;\n_phi5 = MOVING_SUN;","_param7 = _pm;\nlet _e7 = sunMapFade((&_param7));\n_phi5 = (_e7 <= 0f);","if _phi5 {\n_local = vec3<f32>(1f, 1f, 1f);\n} else {","let _e8 = movingSunSpan();\n_local1 = (0.14f / _e8);","_local1 = _bias;","}\nif MOVING_SUN {","let _e9 = movingSunSpan();\n_local2 = _e9;","_local2 = unnamed_2.uShadowDepthSpan;","_param8 = _pm;\n_param9 = 4f;\n_param10 = 1f;\n_param11 = _local1;\n_param12 = _texel;\n_param13 = _movingPerMetre;\n_param14 = _local2;\nlet _e10 = sunGlassLayer((&_param8), (&_param9), (&_param10), (&_param11), (&_param12), (&_param13), (&_param14));","_local = _e10;","_movingTint = _local;\nreturn mix(vec3<f32>(1f, 1f, 1f), (_staticTint * _movingTint), vec3(_strength));","fn sunGlassTint(_directionalNdl: ptr<function, f32>) -> vec3<f32> {","_param = (*_directionalNdl);\nlet _e = sunGlassLookup((&_param));","fn directionalVisibilityAt(_receiverDepth: ptr<function, f32>, _compareDepth: ptr<function, f32>, _storedDepth: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _rayDistance: f32;\nvar _groundDistance: f32;\nvar _param: f32;\nvar _param1: f32;\nif ((*_compareDepth) <= (*_storedDepth)) {\nreturn 1f;\n}\n_rayDistance = (max(((*_receiverDepth) - (*_storedDepth)), 0f) * (*_span));\n_groundDistance = (_rayDistance * length(unnamed_2.uDirectionalDir.xz));\n_param = _groundDistance;\n_param1 = unnamed_2.uShadowMaxDistance;\nlet _e = shadowReach((&_param), (&_param1));\nreturn (1f - _e);\n}","fn sunTexel(_i: ptr<function, i32>, _aside: ptr<function, i32>, _low: ptr<function, vec2<f32>>) -> vec2<f32> {\nvar _indexable: array<vec2<f32>, 16>;\nvar _indexable1: array<vec2<f32>, 9>;\nvar _indexable2: array<vec2<f32>, 4>;\nif ((*_aside) == 4i) {\nlet _e = (*_low);\nlet _e1 = (*_i);\n_indexable = array<vec2<f32>, 16>(vec2<f32>(0f, 0f), vec2<f32>(3f, 0f), vec2<f32>(0f, 3f), vec2<f32>(3f, 3f), vec2<f32>(1f, 1f), vec2<f32>(2f, 1f), vec2<f32>(1f, 2f), vec2<f32>(2f, 2f), vec2<f32>(1f, 0f), vec2<f32>(2f, 0f), vec2<f32>(0f, 1f), vec2<f32>(3f, 1f), vec2<f32>(0f, 2f), vec2<f32>(3f, 2f), vec2<f32>(1f, 3f), vec2<f32>(2f, 3f));\nreturn (_e + _indexable[_e1]);","}\nif ((*_aside) == 3i) {\nlet _e2 = (*_low);\nlet _e3 = (*_i);\n_indexable1 = array<vec2<f32>, 9>(vec2<f32>(0f, 0f), vec2<f32>(2f, 0f), vec2<f32>(0f, 2f), vec2<f32>(2f, 2f), vec2<f32>(1f, 1f), vec2<f32>(1f, 0f), vec2<f32>(0f, 1f), vec2<f32>(2f, 1f), vec2<f32>(1f, 2f));\nreturn (_e2 + (_indexable1[min(_e3, 8i)]));\n}\nlet _e4 = (*_low);\nlet _e5 = (*_i);\n_indexable2 = array<vec2<f32>, 4>(vec2<f32>(0f, 0f), vec2<f32>(1f, 0f), vec2<f32>(0f, 1f), vec2<f32>(1f, 1f));\nreturn (_e4 + (_indexable2[min(_e5, 3i)]));\n}","fn sunTapsAside() -> i32 {\nvar _local: i32;\nif (unnamed_2.uShadowFilterTaps >= 16i) {\n_local = 4i;\n} else {\n_local = select(2i, 3i, (unnamed_2.uShadowFilterTaps >= 8i));\n}\nreturn _local;\n}","fn movingSunFiltered(_pm: ptr<function, vec3<f32>>, _gradient: ptr<function, vec2<f32>>, _span: ptr<function, f32>, _tolerance: ptr<function, f32>) -> f32 {\nvar _inside: f32;\nvar _param: vec3<f32>;\nvar _aside: i32;","var _reach: f32;\nvar _cell: vec2<f32>;\nvar _low: vec2<f32>;\nvar _slopeLimit: f32;\nvar _lit: f32;\nvar _taken: f32;","var _i: i32;\nvar _texel: vec2<f32>;\nvar _param1: i32;\nvar _param2: i32;\nvar _param3: vec2<f32>;\nvar _near: vec2<f32>;\nvar _texelCentre: vec2<f32>;\nvar _slopeOffset: f32;\nvar _tapReceiverDepth: f32;\nvar _stored: f32;\nvar _tap: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _weight: f32;\n_param = (*_pm);\nlet _e = sunMapFade((&_param));\n_inside = _e;","if (_inside <= 0f) {\nreturn 1f;\n}\nlet _e1 = sunTapsAside();\n_aside = _e1;\n_reach = (f32(_aside) * 0.5f);\n_cell = (((*_pm).xy * unnamed_2.uShadowMapSize) - vec2(0.5f));\n_low = (floor((_cell - vec2(_reach))) + vec2(1f));\n_slopeLimit = (13.9f / unnamed_2.uShadowMapSize);\n_lit = 0f;\n_taken = 0f;\n_i = 0i;\nloop {\nif (_i < 16i) {\nif (_i >= (_aside * _aside)) {\nbreak;\n}\n_param1 = _i;","_param2 = _aside;\n_param3 = _low;\nlet _e2 = sunTexel((&_param1), (&_param2), (&_param3));\n_texel = _e2;","_near = (vec2(_reach) - abs((_texel - _cell)));\n_texelCentre = ((_texel + vec2(0.5f)) / vec2(unnamed_2.uShadowMapSize));\n_slopeOffset = clamp(dot((*_gradient), (_texelCentre - (*_pm).xy)), -(_slopeLimit), _slopeLimit);\n_tapReceiverDepth = ((*_pm)[2u] + _slopeOffset);\nlet _e3 = _texelCentre;\nlet _e4 = vec3<f32>(_e3.x, _e3.y, 1f);\n_stored = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z), 0f).x;\nlet _e5 = _tapReceiverDepth;\nlet _e6 = (*_tolerance);\nlet _e7 = (*_span);\n_param4 = _tapReceiverDepth;\n_param5 = (_e5 - (_e6 / _e7));\n_param6 = _stored;\n_param7 = (*_span);","let _e8 = directionalVisibilityAt((&_param4), (&_param5), (&_param6), (&_param7));","_tap = _e8;\n_weight = (max(_near[0u], 0f) * max(_near[1u], 0f));\n_lit = (_lit + (_tap * _weight));\n_taken = (_taken + _weight);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn mix(1f, (_lit / max(_taken, 0.0001f)), _inside);\n}","fn movingSunCoarse(_pm: ptr<function, vec3<f32>>, _span: ptr<function, f32>) -> f32 {","var _inside: f32;\nvar _param: vec3<f32>;\nvar _stored: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\n_param = (*_pm);\nlet _e = sunMapFade((&_param));\n_inside = _e;","if (_inside <= 0f) {\nreturn 1f;\n}\nlet _e1 = (*_pm).xy;\nlet _e2 = vec3<f32>(_e1.x, _e1.y, 1f);\n_stored = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z), 0f).x;\nlet _e3 = (*_pm)[2u];\nlet _e4 = (*_span);\n_param1 = (*_pm)[2u];","_param2 = (_e3 - (1f / _e4));\n_param3 = _stored;\n_param4 = (*_span);\nlet _e5 = directionalVisibilityAt((&_param1), (&_param2), (&_param3), (&_param4));\nreturn mix(1f, _e5, _inside);\n}","fn directionalVisibility(_receiverDepth: ptr<function, f32>, _compareDepth: ptr<function, f32>, _storedDepth: ptr<function, f32>) -> f32 {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\n_param = (*_receiverDepth);\n_param1 = (*_compareDepth);\n_param2 = (*_storedDepth);\n_param3 = unnamed_2.uShadowDepthSpan;\nlet _e = directionalVisibilityAt((&_param), (&_param1), (&_param2), (&_param3));\nreturn _e;\n}","fn receiverPlaneDepthGradient(_p: ptr<function, vec3<f32>>) -> vec2<f32> {\nvar _dx: vec3<f32>;\nvar _dy: vec3<f32>;\nvar _determinant_: f32;\nvar _conditioning: f32;\n_dx = dpdx((*_p));\n_dy = dpdy((*_p));\n_determinant_ = ((_dx[0u] * _dy[1u]) - (_dx[1u] * _dy[0u]));\n_conditioning = (length(_dx.xy) * length(_dy.xy));\nif (abs(_determinant_) < (0.0001f * _conditioning)) {","return vec2<f32>(0f, 0f);\n}\nreturn vec2<f32>((((_dx[2u] * _dy[1u]) - (_dx[1u] * _dy[2u])) / _determinant_), (((_dx[0u] * _dy[2u]) - (_dx[2u] * _dy[0u])) / _determinant_));\n}","fn shadowFactor(_directionalNdl: ptr<function, f32>, _tolerance: ptr<function, f32>) -> f32 {\nvar _p: vec3<f32>;\nvar _depthGradient: vec2<f32>;\nvar _param: vec3<f32>;\nvar _pm: vec3<f32>;\nvar _movingGradient: vec2<f32>;","var _param1: vec3<f32>;","var _receiverFade: f32;\nvar _fromCentre: vec2<f32>;\nvar _edgeFade: f32;\nvar _shadowSlope: f32;\nvar _lowElevationFade: f32;\nvar _peel: bool;\nvar _movers: bool;\nvar _near: f32;","var _local: f32;\nvar _param2: vec3<f32>;","var _coarseCompare: f32;\nvar _coarse: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;","var _param9: vec3<f32>;\nvar _param10: f32;","var _param11: f32;","var _param12: f32;\nvar _param13: f32;","var _strength: f32;","var _aside: i32;","var _reach: f32;\nvar _cell: vec2<f32>;\nvar _low: vec2<f32>;\nvar _slopeLimit: f32;\nvar _staticLit: f32;\nvar _peeledLit: f32;\nvar _dynamicLit: f32;\nvar _taken: f32;","var _i: i32;\nvar _texel: vec2<f32>;\nvar _param14: i32;","var _param15: i32;\nvar _param16: vec2<f32>;\nvar _nearness: vec2<f32>;","var _weight: f32;\nvar _texelCentre: vec2<f32>;\nvar _slopeOffset: f32;\nvar _tapReceiverDepth: f32;\nvar _compare: f32;","var _staticDepth: f32;","var _tap: f32;\nvar _param17: f32;\nvar _param18: f32;\nvar _param19: f32;\nvar _peeledDepth: f32;\nvar _peeledTap: f32;\nvar _param20: f32;","var _param21: f32;\nvar _param22: f32;","var _dynamicDepth: f32;\nvar _dynamicTap: f32;\nvar _param23: f32;\nvar _param24: f32;\nvar _param25: f32;","var _tapCount: f32;","var _local1: f32;\nvar _param26: vec3<f32>;\nvar _param27: vec2<f32>;\nvar _param28: f32;","var _param29: f32;","var _lit: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nif (unnamed_2.uShadowStrength <= 0f) {\nreturn 1f;\n}\n_p = vLightPos_1.xyz;\n_p = ((_p * 0.5f) + vec3(0.5f));\n_param = _p;","let _e = receiverPlaneDepthGradient((&_param));\n_depthGradient = _e;\n_pm = _p;\n_movingGradient = _depthGradient;","let _e1 = movingSunAt();\n_pm = _e1;\n_param1 = _pm;","let _e2 = receiverPlaneDepthGradient((&_param1));\n_movingGradient = _e2;","_receiverFade = smoothstep(0.08f, 0.2f, (*_directionalNdl));\nif ((*_directionalNdl) <= 0f) {\nreturn 1f;\n}\nlet _e3 = (_p[2u] > 1f);\n_phi = _e3;\nif !(_e3) {\n_phi = (_p[0u] < 0f);\n}\nlet _e4 = _phi;\n_phi1 = _e4;\nif !(_e4) {\n_phi1 = (_p[0u] > 1f);\n}\nlet _e5 = _phi1;\n_phi2 = _e5;\nif !(_e5) {","_phi2 = (_p[1u] < 0f);\n}\nlet _e6 = _phi2;\n_phi3 = _e6;\nif !(_e6) {\n_phi3 = (_p[1u] > 1f);\n}\nif _phi3 {\nreturn 1f;\n}\n_fromCentre = (abs((_p.xy - vec2(0.5f))) * 2f);\n_edgeFade = (1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u])));\n_edgeFade = (_edgeFade * (1f - smoothstep(0.9f, 1f, _p[2u])));\nif (_edgeFade <= 0f) {\nreturn 1f;\n}\n_shadowSlope = (length(unnamed_2.uDirectionalDir.xz) / max(unnamed_2.uDirectionalDir[1u], 0.001f));","_lowElevationFade = (1f - smoothstep((unnamed_2.uShadowMaxSlope * 0.65f), unnamed_2.uShadowMaxSlope, _shadowSlope));\nif (_lowElevationFade <= 0f) {\nreturn 1f;\n}\n_peel = ((unnamed_2.uSunLayers & 1i) != 0i);\n_movers = ((unnamed_2.uSunLayers & 2i) != 0i);\n_near = 0f;","if ((unnamed_2.uSunLayers & 4i) != 0i) {\n_param2 = _pm;\nlet _e7 = sunMapFade((&_param2));\n_local = _e7;\n} else {\n_local = 0f;\n}\n_near = _local;","_coarseCompare = (_p[2u] - (1f / unnamed_2.uShadowDepthSpan));\nlet _e8 = _p.xy;\nlet _e9 = vec3<f32>(_e8.x, _e8.y, 0f);\nlet _e10 = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e9.x, _e9.y), i32(_e9.z), 0f);\n_param3 = _p[2u];\n_param4 = _coarseCompare;\n_param5 = _e10.x;\nlet _e11 = directionalVisibility((&_param3), (&_param4), (&_param5));","_coarse = _e11;\nif _peel {\nlet _e12 = _p.xy;\nlet _e13 = vec3<f32>(_e12.x, _e12.y, 2f);\nlet _e14 = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e13.x, _e13.y), i32(_e13.z), 0f);\n_param6 = _p[2u];\n_param7 = _coarseCompare;\n_param8 = _e14.x;\nlet _e15 = directionalVisibility((&_param6), (&_param7), (&_param8));\n_coarse = (_coarse * _e15);","if _movers {\nlet _e16 = _coarse;\nlet _e17 = _near;\nlet _e18 = movingSunSpan();","_param9 = _pm;","_param10 = _e18;\nlet _e19 = movingSunCoarse((&_param9), (&_param10));\n_coarse = (mix(_e16, 1f, _e17) * _e19);\n}","if _movers {\nlet _e20 = _p.xy;","let _e21 = vec3<f32>(_e20.x, _e20.y, 1f);\nlet _e22 = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e21.x, _e21.y), i32(_e21.z), 0f);\n_param11 = _p[2u];\n_param12 = _coarseCompare;\n_param13 = _e22.x;\nlet _e23 = directionalVisibility((&_param11), (&_param12), (&_param13));\n_coarse = (_coarse * _e23);\n}","_strength = ((unnamed_2.uShadowStrength * _edgeFade) * _lowElevationFade);\nif (_receiverFade <= 0f) {\nreturn mix(1f, _coarse, _strength);","}\nlet _e24 = sunTapsAside();\n_aside = _e24;\n_reach = (f32(_aside) * 0.5f);\n_cell = ((_p.xy * unnamed_2.uShadowMapSize) - vec2(0.5f));\n_low = (floor((_cell - vec2(_reach))) + vec2(1f));\n_slopeLimit = (13.9f / unnamed_2.uShadowMapSize);\n_staticLit = 0f;\n_peeledLit = 0f;\n_dynamicLit = 0f;\n_taken = 0f;\n_i = 0i;\nloop {\nif (_i < 16i) {\nif ((_i >= (_aside * _aside)) || (_near >= 1f)) {\nbreak;\n}\n_param14 = _i;\n_param15 = _aside;\n_param16 = _low;\nlet _e25 = sunTexel((&_param14), (&_param15), (&_param16));\n_texel = _e25;\n_nearness = max((vec2(_reach) - abs((_texel - _cell))), vec2(0f));\n_weight = (_nearness[0u] * _nearness[1u]);\n_texelCentre = ((_texel + vec2(0.5f)) / vec2(unnamed_2.uShadowMapSize));\n_slopeOffset = clamp(dot(_depthGradient, (_texelCentre - _p.xy)), -(_slopeLimit), _slopeLimit);\n_tapReceiverDepth = (_p[2u] + _slopeOffset);\n_compare = (_tapReceiverDepth - ((*_tolerance) / unnamed_2.uShadowDepthSpan));\nlet _e26 = _texelCentre;\nlet _e27 = vec3<f32>(_e26.x, _e26.y, 0f);\n_staticDepth = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e27.x, _e27.y), i32(_e27.z), 0f).x;\n_param17 = _tapReceiverDepth;\n_param18 = _compare;\n_param19 = _staticDepth;\nlet _e28 = directionalVisibility((&_param17), (&_param18), (&_param19));\n_tap = _e28;\n_staticLit = (_staticLit + (_tap * _weight));\nif _peel {\nlet _e29 = _texelCentre;\nlet _e30 = vec3<f32>(_e29.x, _e29.y, 2f);\n_peeledDepth = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e30.x, _e30.y), i32(_e30.z), 0f).x;\n_param20 = _tapReceiverDepth;\n_param21 = _compare;","_param22 = _peeledDepth;","let _e31 = directionalVisibility((&_param20), (&_param21), (&_param22));\n_peeledTap = _e31;\n_peeledLit = (_peeledLit + (_peeledTap * _weight));\n_tap = (_tap * _peeledTap);\n} else {\n_peeledLit = (_peeledLit + _weight);\n}","if MOVING_SUN {\n} else {","if _movers {\nlet _e32 = _texelCentre;\nlet _e33 = vec3<f32>(_e32.x, _e32.y, 1f);\n_dynamicDepth = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e33.x, _e33.y), i32(_e33.z), 0f).x;\n_param23 = _tapReceiverDepth;\n_param24 = _compare;\n_param25 = _dynamicDepth;\nlet _e34 = directionalVisibility((&_param23), (&_param24), (&_param25));\n_dynamicTap = _e34;\n_dynamicLit = (_dynamicLit + (_dynamicTap * _weight));\n_tap = (_tap * _dynamicTap);\n} else {\n_dynamicLit = (_dynamicLit + _weight);\n}","_taken = (_taken + _weight);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_tapCount = max(_taken, 0.0001f);\n_staticLit = (_staticLit / _tapCount);\n_peeledLit = (_peeledLit / _tapCount);","_dynamicLit = 1f;\nif _movers {\nlet _e35 = movingSunSpan();\nif (_near > 0f) {\n_local1 = min((*_tolerance), 0.045f);\n} else {\n_local1 = (*_tolerance);\n}\n_param26 = _pm;\n_param27 = _movingGradient;\n_param28 = _e35;\n_param29 = _local1;\nlet _e36 = movingSunFiltered((&_param26), (&_param27), (&_param28), (&_param29));\n_dynamicLit = _e36;\n}","_dynamicLit = (_dynamicLit / _tapCount);","_lit = (mix((_staticLit * _peeledLit), 1f, _near) * _dynamicLit);\nreturn mix(1f, mix(_coarse, _lit, _receiverFade), _strength);\n}","var _ndl: f32;\nvar _surfaceN: vec3<f32>;\nvar _surfaceNdl: f32;\nvar _shadeNdl: f32;","var _shadeTolerance: f32;\nvar _sunShade: f32;\nvar _param79: f32;\nvar _param80: f32;\nvar _sunGlass: vec3<f32>;\nvar _param81: f32;\nvar _sunColor: vec3<f32>;","var _param82: vec3<f32>;","var _sunFacing: f32;\nvar _direct: f32;\nvar _ambient: vec3<f32>;\nvar _param83: vec3<f32>;\nvar _sunModelSpecular: vec3<f32>;\nvar _param84: vec3<f32>;\nvar _param85: f32;\nvar _param86: f32;","var _sunModelFacing: f32;\nvar _param87: vec3<f32>;\nvar _param88: f32;\nvar _param89: vec3<f32>;\nvar _param90: vec3<f32>;\nvar _param91: f32;\nvar _halfway: vec3<f32>;\nvar _specColor: vec3<f32>;\nvar _sunVoH: f32;\nvar _sunSpec: vec3<f32>;\nvar _param92: vec3<f32>;\nvar _param93: f32;\nvar _param94: f32;\nvar _sunNdh: f32;\nvar _sunLobe: f32;\nvar _local1: f32;\nvar _param95: f32;","var _param96: f32;\nvar _param97: f32;\nvar _param98: f32;\nvar _param99: f32;\nvar _param100: f32;\nvar _param101: f32;\nvar _param102: f32;\nvar _sunHighlight: vec3<f32>;","var _grainMix: f32;\nvar _param103: vec3<f32>;\nvar _param104: vec3<f32>;\nvar _polish: f32;","var _param105: f32;","var _local2: vec3<f32>;\nvar _param106: vec3<f32>;\nvar _environment: vec3<f32>;\nvar _span: f32;\nvar _rough: f32;\nvar _facing: f32;\nvar _f0: f32;\nvar _fresnel: f32;","var _param107: vec3<f32>;\nvar _param108: f32;\nvar _param109: vec3<f32>;\nvar _param110: f32;\nvar _param111: f32;\nvar _param112: f32;","var _param113: f32;\nvar _param114: vec3<f32>;\nvar _param115: vec3<f32>;\nvar _param116: vec3<f32>;\nvar _param117: vec3<f32>;\nvar _param118: vec3<f32>;\nvar _param119: f32;","var _param120: vec3<f32>;","var _param121: vec3<f32>;\nvar _param122: f32;\nvar _param123: f32;\nvar _param124: f32;","var _param125: vec3<f32>;","var _clusterHalfW: f32;\nvar _clusterTileX: i32;\nvar _clusterTileY: i32;\nvar _clusterSlice: i32;\nvar _param126: i32;","var _areaDoors: vec2<f32>;\nvar _clusteredArea: bool;\nvar _areaTwoSided: f32;\nvar _param127: i32;\nvar _component: i32;\nvar _pair: u32;\nvar _local3: u32;\nvar _local4: u32;\nvar _local5: u32;\nvar _i: i32;\nvar _local6: u32;\nvar _record: i32;\nvar _rec0_: vec4<u32>;\nvar _param128: i32;\nvar _lightPos: vec3<f32>;\nvar _lightRadius: f32;\nvar _rec1_: vec4<u32>;\nvar _param129: i32;\nvar _lightColor: vec3<f32>;\nvar _sizeAndWeight: vec2<f32>;\nvar _lightSourceRadius: f32;\nvar _lightWeight: f32;\nvar _shadowSlot: i32;\nvar _lightDir: vec3<f32>;\nvar _lightCone: vec2<f32>;\nvar _iesProfile: f32;\nvar _iesAxis: vec3<f32>;\nvar _cookie: f32;","var _rec2_: vec4<u32>;\nvar _param130: i32;\nvar _rec3_: vec4<u32>;\nvar _param131: i32;\nvar _rec4_: vec4<u32>;\nvar _param132: i32;\nvar _rec5_: vec4<u32>;\nvar _param133: i32;\nvar _local7: i32;","var _seenCentre: vec3<f32>;\nvar _seenHalf: vec2<f32>;\nvar _param134: vec3<f32>;\nvar _param135: vec3<f32>;\nvar _param136: vec3<f32>;\nvar _param137: vec2<f32>;\nvar _param138: vec2<f32>;\nvar _areaForm: f32;\nvar _param139: vec3<f32>;\nvar _param140: vec3<f32>;\nvar _param141: vec3<f32>;\nvar _param142: vec3<f32>;\nvar _param143: vec2<f32>;","var _areaWindow: f32;","var _param144: vec3<f32>;\nvar _param145: vec3<f32>;\nvar _param146: vec3<f32>;","var _param147: vec2<f32>;\nvar _param148: vec3<f32>;\nvar _param149: f32;\nvar _param150: f32;","var _param151: vec3<f32>;","var _param152: vec3<f32>;\nvar _param153: vec3<f32>;\nvar _param154: f32;\nvar _param155: vec3<f32>;\nvar _param156: f32;\nvar _param157: bool;\nvar _param158: vec3<f32>;\nvar _param159: vec3<f32>;","var _param160: vec3<f32>;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local9: f32;\nvar _param161: vec3<f32>;\nvar _param162: f32;\nvar _param163: f32;\nvar _lampModelLight: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param164: vec3<f32>;\nvar _param165: f32;","var _param166: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local10: f32;\nvar _param167: f32;\nvar _param168: f32;\nvar _param169: f32;\nvar _param170: f32;\nvar _param171: f32;\nvar _param172: f32;\nvar _param173: f32;\nvar _param174: f32;\nvar _param175: f32;\nvar _param176: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param177: vec3<f32>;","var _param178: vec3<f32>;\nvar _param179: vec3<f32>;\nvar _param180: vec2<f32>;\nvar _param181: vec2<f32>;\nvar _signedForm: f32;\nvar _param182: vec3<f32>;\nvar _param183: vec3<f32>;\nvar _param184: vec3<f32>;\nvar _param185: vec3<f32>;\nvar _param186: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local11: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _param187: vec3<f32>;\nvar _param188: vec3<f32>;\nvar _param189: vec3<f32>;\nvar _param190: vec2<f32>;","var _param191: vec3<f32>;\nvar _param192: f32;\nvar _param193: f32;\nvar _param194: vec3<f32>;\nvar _param195: vec3<f32>;\nvar _param196: vec3<f32>;\nvar _param197: f32;\nvar _param198: vec3<f32>;\nvar _param199: f32;\nvar _param200: bool;\nvar _param201: vec3<f32>;\nvar _param202: vec3<f32>;","var _param203: vec3<f32>;\nvar _param204: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param205: vec3<f32>;\nvar _param206: vec3<f32>;\nvar _local12: vec3<f32>;","var _param207: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local13: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param208: vec3<f32>;\nvar _fxGlow: f32;\nvar _local14: f32;\nvar _param209: f32;","var _param210: vec2<f32>;\nvar _param211: vec3<f32>;","var _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param212: f32;\nvar _param213: f32;\nvar _param214: vec3<f32>;\nvar _param215: f32;\nvar _param216: vec3<f32>;\nvar _param217: f32;","var _glow: vec3<f32>;\nvar _param218: f32;\nvar _param219: f32;\nvar _param220: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local15: vec3<f32>;\nvar _param221: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param222: vec3<f32>;\nvar _param223: vec3<f32>;\nvar _param224: vec2<f32>;\nvar _param225: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param226: vec3<f32>;\nvar _param227: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param228: vec3<f32>;","var _param229: vec3<f32>;\nvar _param230: vec3<f32>;","var _param231: f32;","var _param232: f32;\nvar _param233: f32;","let _e58 = modelAlbedoAlone();\nif _e58 {\nlet _e59 = _albedo;\noutColor = vec4<f32>(_e59.x, _e59.y, _e59.z, 1f);\nreturn;\n}\n_sunDot = dot(_n, unnamed_2.uDirectionalDir);\n_ndl = max(_sunDot, 0f);\n_surfaceN = normalize(vNormal_1);\nif _backFace {\n_surfaceN = -(_surfaceN);\n}\n_surfaceNdl = dot(_surfaceN, unnamed_2.uDirectionalDir);\n_shadeNdl = max(_surfaceNdl, 0f);\n_shadeTolerance = 0.14f;","_shadeNdl = 1f;\n_shadeTolerance = 0.03f;","_param79 = _shadeNdl;\n_param80 = _shadeTolerance;\nlet _e60 = shadowFactor((&_param79), (&_param80));\n_sunShade = _e60;\n_param81 = max(_surfaceNdl, 0f);\nlet _e61 = sunGlassTint((&_param81));\n_sunGlass = _e61;\n_sunColor = (unnamed_2.uDirectionalColor * _sunGlass);\n_sunShade = (_sunShade * vSkyDirect_1);","_param82 = unnamed_2.uDirectionalDir;\nlet _e62 = reliefSunShade((&_param82));\n_sunShade = (_sunShade * _e62);","_sunFacing = smoothstep(0f, 0.02f, _surfaceNdl);\n_direct = ((_ndl * _sunShade) * _sunFacing);\nif _seesBehind {\n_glassGlow = (_glassGlow + ((_sunColor * max(-(_surfaceNdl), 0f)) * _sunShade));\n}\n_ambient = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_n[1u] * 0.5f) + 0.5f)));\nif ((unnamed_1.uAmbientSH[6i][3u]) > 0.5f) {\n_param83 = _n;\nlet _e63 = ambientHarmonics((&_param83));\n_ambient = _e63;\n}\n_phi9 = LAYERED;","let _e64 = layered();\n_phi9 = _e64;","if _phi9 {\nlet _e65 = layeredAmbient();","_ambient = (_ambient * _e65);\n}","_sunModelSpecular = vec3<f32>(0f, 0f, 0f);\nif _modelled {\n_param84 = unnamed_2.uDirectionalDir;","_param85 = 0f;\n_param86 = 0f;\nmodelLight((&_param84), (&_param85), (&_param86));\n_sunModelFacing = select(_sunFacing, 1f, _modelledBehind);\n_param87 = _ambient;\nlet _e66 = modelAmbient((&_param87));\nlet _e67 = _sunColor;\nlet _e68 = mDiffuse;\n_param88 = _sunShade;\nlet _e69 = modelShade((&_param88));\n_lit = (_e66 + (((_e67 * _e68) * _e69) * _sunModelFacing));","let _e70 = modelSunSpecular();\n_sunModelSpecular = (((_e70 * _sunColor) * _sunShade) * _sunModelFacing);\n} else {\n_lit = (_albedo * (_ambient + ((_sunColor * _direct) * (1f - _metal))));\n}\n_param89 = _n;\n_param90 = _albedo;\n_param91 = _metal;\nlet _e71 = modelBaked((&_param89), (&_param90), (&_param91));\n_lit = (_lit + _e71);\n_halfway = normalize((unnamed_2.uDirectionalDir + normalize((unnamed_2.uCameraPos - vWorldPos_1))));\n_specColor = mix(vec3(surfaceSpecular), _albedo, vec3(_metal));\n_sunVoH = max(dot(normalize((unnamed_2.uCameraPos - vWorldPos_1)), _halfway), 0f);\n_param92 = _specColor;\n_param93 = _sunVoH;\n_param94 = _metal;\nlet _e72 = highlightTint((&_param92), (&_param93), (&_param94));\n_sunSpec = _e72;\n_sunNdh = max(dot(_n, _halfway), 0f);\nlet _e73 = physicalSpecular();\nif _e73 {\nlet _e74 = _n;\nlet _e75 = unnamed_2.uCameraPos;\nlet _e76 = vWorldPos_1;\n_param95 = _sunNdh;\n_param96 = _ndl;\n_param97 = dot(_e74, normalize((_e75 - _e76)));\n_param98 = _surfaceRoughness;","_param99 = 0f;\n_param100 = 1f;\nlet _e77 = physicalLobe((&_param95), (&_param96), (&_param97), (&_param98), (&_param99), (&_param100));\n_local1 = _e77;","} else {\n_param101 = _sunNdh;","_param102 = _surfaceRoughness;\nlet _e78 = specularLobe((&_param101), (&_param102));\n_local1 = _e78;\n}\n_sunLobe = _local1;\n_sunHighlight = ((((_sunColor * _sunLobe) * _sunSpec) * _sunShade) * _sunFacing);\nif _modelled {\n_sunHighlight = _sunModelSpecular;\n}\n_lit = (_lit + (_sunHighlight * (1f - _metal)));\nlet _e79 = (vGrain_1 > 0f);","_phi10 = _e79;\nif _e79 {\n_phi10 = (unnamed_1.uGrain > 0f);\n}\nif _phi10 {\n_param103 = (vWorldPos_1 * 26f);\nlet _e80 = grain((&_param103));\n_param104 = (vWorldPos_1 * 4.5f);\nlet _e81 = grain((&_param104));\n_grainMix = mix(_e80, _e81, 0.45f);\n_lit = (_lit * mix(1f, mix(0.94f, 1.06f, _grainMix), (unnamed_1.uGrain * vGrain_1)));\n}\n_polish = unnamed_1.uEnvironmentDials[1u];","_param105 = _polish;\nlet _e82 = reliefPolish((&_param105));","_polish = _e82;","let _e83 = (unnamed_1.uEnvironmentDials[1u] > 0f);\n_phi11 = _e83;\nif !(_e83) {\n_phi11 = (unnamed_1.uMaterialFlags[1u] != 0i);","}\nlet _e84 = (_phi11 || _modelled);\n_phi12 = _e84;\nif !(_e84) {\nlet _e85 = mirrored_2();\n_phi12 = _e85;\n}\nlet _e86 = _phi12;\n_phi13 = _e86;\nif !(_e86) {\nlet _e87 = reliefWaters();\n_phi13 = _e87;\n}\nlet _e88 = _phi13;","_phi14 = _e88;\nif _e88 {\nlet _e89 = modelReflects();\n_phi14 = _e89;\n}\nif _phi14 {\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\nlet _e90 = _toEye;\nif _modelled {\n_param106 = _n;\nlet _e91 = modelReflectNormal((&_param106));\n_local2 = _e91;\n} else {\n_local2 = _n;","}\n_mirrored = reflect(-(_e90), _local2);\n_environment = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));\n_environment = (_environment * mix(1f, unnamed_1.uEnvironmentDials[2u], _metal));\nif (unnamed_1.uEnvironmentMixing[0u] != 0f) {\n_span = max((unnamed_1.uEnvironmentMixing[2u] - unnamed_1.uEnvironmentMixing[1u]), 0.0001f);\n_rough = clamp(((_surfaceRoughness - unnamed_1.uEnvironmentMixing[1u]) / _span), 0f, 1f);\n_environment = (_environment * (1f + (((unnamed_1.uEnvironmentMixing[0u] * _rough) * _rough) * (3f - (2f * _rough)))));\n}\n_facing = (1f - max(dot(_n, _toEye), 0f));\n_f0 = mix(0.04f, 1f, _metal);\n_fresnel = mix(_f0, 1f, ((((_facing * _facing) * _facing) * _facing) * _facing));\n_reflectAmount = max((_polish * (1f - _surfaceRoughness)), _metal);\n_ndv = (1f - _facing);\n_weight = clamp((_fresnel * _reflectAmount), 0f, 1f);\n_mirrorShare = 0f;","_param107 = _environment;\n_param108 = _weight;\n_param109 = _n;","_param110 = _ndv;\n_param111 = _surfaceRoughness;\n_param112 = _metal;\nlet _e92 = mirrorOver((&_param107), (&_param108), (&_param109), (&_param110), (&_param111), (&_param112));\n_environment = _param107;\n_weight = _param108;\n_mirrorShare = _e92;","if _modelled {\n_param113 = _weight;\nlet _e93 = modelReflectance((&_param113));\n_weight = _e93;","}\nif _modelled {\n_param114 = _environment;\nlet _e94 = modelEnvironment((&_param114));\n_environment = _e94;\n}\n_lit = mix(_lit, (_environment * mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal))), vec3(_weight));\n_reflectedTint = (mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal)) * _weight);\n_reflectedProbe = (_environment * _reflectedTint);\n_reflectedRoughness = _surfaceRoughness;\nif _modelled {\nlet _e95 = _sunColor;\nlet _e96 = _sunShade;\nlet _e97 = _sunFacing;\n_param115 = _ambient;\n_param116 = (_e95 * (_e96 * _e97));\nlet _e98 = modelOver((&_param115), (&_param116));\n_lit = (_lit + _e98);","_param117 = _reflectedProbe;\n_param118 = _reflectedTint;\n_param119 = _reflectedRoughness;\nmodelReflected((&_param117), (&_param118), (&_param119));\n_reflectedProbe = _param117;\n_reflectedTint = _param118;\n_reflectedRoughness = _param119;\n}","let _e99 = reflectionAir();","_param120 = _reflectedProbe;\n_param121 = _reflectedTint;\n_param122 = _reflectedRoughness;\n_param123 = _ormOcclusion;\n_param124 = _e99;","reflectionSurfaceOut((&_param120), (&_param121), (&_param122), (&_param123), (&_param124));\nreturn;","_param125 = vWorldPos_1;\nlet _e100 = driftLightShare((&_param125));\n_driftShare = _e100;","if (unnamed_2.uClustered != 0i) {\nlet _e101 = vWorldPos_1;\n_clusterView = (unnamed_2.uView * vec4<f32>(_e101.x, _e101.y, _e101.z, 1f)).xyz;\n_clusterDepth = -(_clusterView[2u]);\n_clusterHalfH = (max(_clusterDepth, 0.0001f) * unnamed_2.uClusterFrustum[2u]);\n_clusterHalfW = (_clusterHalfH * unnamed_2.uClusterFrustum[3u]);\n_clusterTileX = clamp(i32(floor(((((_clusterView[0u] / _clusterHalfW) + 1f) * 0.5f) * 16f))), 0i, 15i);\n_clusterTileY = clamp(i32(floor(((((_clusterView[1u] / _clusterHalfH) + 1f) * 0.5f) * 9f))), 0i, 8i);\n_clusterSlice = 0i;\nif (_clusterDepth > unnamed_2.uClusterFrustum[0u]) {\n_clusterSlice = clamp(i32(floor(((log((_clusterDepth / unnamed_2.uClusterFrustum[0u])) / log((unnamed_2.uClusterFrustum[1u] / unnamed_2.uClusterFrustum[0u]))) * 24f))), 0i, 23i);\n}\n_clusterBaseTexel = (24576i + (((_clusterTileX + (_clusterTileY * 16i)) + ((_clusterSlice * 16i) * 9i)) * 64i));\n_param126 = _clusterBaseTexel;\nlet _e102 = clusterTexel((&_param126));\n_clusterLights = bitcast<i32>(_e102.x);\n_clusteredArm = true;\n}","_fixtureProfiles = (unnamed_2.uFixtureShape[0u] > 1f);\nlet _e103 = (unnamed_2.uFixtureShape[1u] > 1f);\n_phi15 = _e103;\nif !(_e103) {\n_phi15 = (unnamed_2.uFixtureShape[2u] > 0f);\n}\n_fixtureShapes = _phi15;","if _clusteredArm {\nif (_slot >= _clusterLights) {\nbreak;\n}\nlet _e104 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi16 = _e104;\nif _e104 {","_phi16 = (f32(_slot) >= unnamed_1.uCutout[2u]);\n}\nif _phi16 {\nbreak;\n}\nif ((_slot & 7i) == 0i) {\n_param127 = ((_clusterBaseTexel + 1i) + (_slot >> bitcast<u32>(3i)));\nlet _e105 = clusterTexel((&_param127));","_packedIndices = _e105;\n}\n_component = ((_slot & 7i) >> bitcast<u32>(1i));\nif (_component == 0i) {\n_local3 = _packedIndices[0u];\n} else {\nif (_component == 1i) {\n_local4 = _packedIndices[1u];\n} else {\nif (_component == 2i) {\n_local5 = _packedIndices[2u];\n} else {\n_local5 = _packedIndices[3u];\n}\n_local4 = _local5;\n}\n_local3 = _local4;\n}\n_pair = _local3;\nif ((_slot & 1i) == 0i) {\n_local6 = (_pair & 65535u);\n} else {\n_local6 = (_pair >> bitcast<u32>(16u));\n}\n_i = bitcast<i32>(_local6);\n_record = (_i * 6i);\n_param128 = _record;\nlet _e106 = clusterTexel((&_param128));\n_rec0_ = _e106;\n_lightPos = vec3<f32>(bitcast<f32>(_rec0_[0u]), bitcast<f32>(_rec0_[1u]), bitcast<f32>(_rec0_[2u]));\n_lightRadius = bitcast<f32>(_rec0_[3u]);","if (length((_lightPos - vWorldPos_1)) >= _lightRadius) {\ncontinue;\n}\n_param129 = (_record + 1i);\nlet _e107 = clusterTexel((&_param129));\n_rec1_ = _e107;\n_lightColor = vec3<f32>(bitcast<f32>(_rec1_[0u]), bitcast<f32>(_rec1_[1u]), bitcast<f32>(_rec1_[2u]));\n_sizeAndWeight = unpack2x16float(_rec1_[3u]);\n_lightSourceRadius = abs(_sizeAndWeight[0u]);\n_lightWeight = _sizeAndWeight[1u];\n_shadowSlot = -1i;\n_lightDir = vec3<f32>(0f, 0f, 0f);\n_lightCone = vec2<f32>(-1f, -2f);","if (unnamed_2.uClustered == 2i) {\nif ((_rec1_[3u] & 32768u) != 0u) {\n_param130 = (_record + 2i);","let _e108 = clusterTexel((&_param130));\n_rec2_ = _e108;\n_param131 = (_record + 3i);\nlet _e109 = clusterTexel((&_param131));\n_rec3_ = _e109;\n_param132 = (_record + 4i);\nlet _e110 = clusterTexel((&_param132));\n_rec4_ = _e110;\n_param133 = (_record + 5i);\nlet _e111 = clusterTexel((&_param133));\n_rec5_ = _e111;\nif _clusteredArea {\n_local7 = -1i;\n} else {\n_local7 = i32(bitcast<f32>(_rec2_[0u]));\n}\n_shadowSlot = _local7;\n_areaTwoSided = bitcast<f32>(_rec2_[0u]);\n_lightDir = vec3<f32>(bitcast<f32>(_rec2_[1u]), bitcast<f32>(_rec2_[2u]), bitcast<f32>(_rec2_[3u]));\n_lightCone = vec2<f32>(bitcast<f32>(_rec3_[0u]), bitcast<f32>(_rec3_[1u]));\n_iesProfile = bitcast<f32>(_rec3_[2u]);\n_cookie = bitcast<f32>(_rec3_[3u]);\n_iesAxis = vec3<f32>(bitcast<f32>(_rec4_[0u]), bitcast<f32>(_rec4_[1u]), bitcast<f32>(_rec4_[2u]));\n_lightChannels = bitcast<f32>(_rec4_[3u]);\n_lightExponent = bitcast<f32>(_rec5_[0u]);\n_areaDoors = vec2<f32>(bitcast<f32>(_rec5_[1u]), bitcast<f32>(_rec5_[2u]));\n}\n}","} else {\n_i = _slot;\nif ((_i >= unnamed_2.uLightCount) || (_i >= 16i)) {\nbreak;\n}\nlet _e112 = (unnamed_1.uCutout[2u] > 0.5f);","_phi17 = _e112;\nif _e112 {\n_phi17 = (f32(_i) >= unnamed_1.uCutout[2u]);\n}\nif _phi17 {\nbreak;\n}\n_lightPos = unnamed_2.uLightPos[_i];\n_lightRadius = (unnamed_2.uLightRadius[_i][0u]);","if _clusteredArea {\n_seenCentre = _lightPos;\n_seenHalf = _lightCone;\n_param134 = _seenCentre;\n_param135 = _lightDir;","_param136 = _iesAxis;\n_param137 = _seenHalf;\n_param138 = _areaDoors;\nlet _e113 = areaBarnDoors((&_param134), (&_param135), (&_param136), (&_param137), (&_param138));\n_seenCentre = _param134;\n_seenHalf = _param137;\nif !(_e113) {","continue;\n}\n_param139 = _n;\n_param140 = _seenCentre;\n_param141 = _lightDir;\n_param142 = _iesAxis;\n_param143 = _seenHalf;\nlet _e114 = areaSignedForm((&_param139), (&_param140), (&_param141), (&_param142), (&_param143));","_areaForm = _e114;\n_areaWindow = clamp((1f - pow((length((_lightPos - vWorldPos_1)) / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_areaForm = mix(max(0f, _areaForm), abs(_areaForm), _areaTwoSided);\nif (_areaForm > 0f) {\nlet _e115 = _lightColor;\nlet _e116 = _areaWindow;\nlet _e117 = _areaWindow;\n_param144 = _seenCentre;\n_param145 = _lightDir;\n_param146 = _iesAxis;\n_param147 = _seenHalf;\n_param148 = (_e115 * (_e116 * _e117));\n_param149 = _areaForm;\n_param150 = 1f;\n_param151 = vec3<f32>(1f, 1f, 1f);","_param152 = _n;\n_param153 = _albedo;\n_param154 = _metal;\n_param155 = _specColor;\n_param156 = _surfaceRoughness;\n_param157 = _modelled;\n_param158 = _lampOpen;\n_param159 = _lampShadowed;\nareaLightAdd((&_param144), (&_param145), (&_param146), (&_param147), (&_param148), (&_param149), (&_param150), (&_param151), (&_param152), (&_param153), (&_param154), (&_param155), (&_param156), (&_param157), (&_param158), (&_param159));\n_lampOpen = _param158;\n_lampShadowed = _param159;\n}\ncontinue;\n}","_param160 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e118 = reliefLampShade((&_param160));\n_shaded = (_shaded * _e118);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e119 = (_lightExponent > 0f);\n_phi18 = _e119;\nif !(_e119) {\n_phi18 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi18 {\n_local9 = _falloff;\n} else {\n_local9 = (_falloff * _falloff);\n}\n_shape = ((_local9 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param161 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param162 = _lightSourceRadius;\n_param163 = _dist;\nmodelLight((&_param161), (&_param162), (&_param163));","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e120 = _toEyeLamp;","let _e121 = _lampHalfway;\n_param164 = _specColor;\n_param165 = max(dot(_e120, _e121), 0f);\n_param166 = _metal;","let _e122 = highlightTint((&_param164), (&_param165), (&_param166));\n_lampSpec = _e122;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e123 = physicalSpecular();\nif _e123 {\nlet _e124 = _n;\nlet _e125 = _toEyeLamp;\n_param167 = _lampNdh;\n_param168 = _ndl1;\n_param169 = dot(_e124, _e125);\n_param170 = _surfaceRoughness;\n_param171 = _lightSourceRadius;\n_param172 = _dist;\nlet _e126 = physicalLobe((&_param167), (&_param168), (&_param169), (&_param170), (&_param171), (&_param172));\n_local10 = _e126;\n} else {\n_param173 = _lampNdh;\n_param174 = _surfaceRoughness;\n_param175 = _lightSourceRadius;\n_param176 = _dist;\nlet _e127 = sphereLobe((&_param173), (&_param174), (&_param175), (&_param176));\n_local10 = _e127;\n}\n_lampLobe = _local10;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e128 = _a;\n_param177 = _seenCentre1;\n_param178 = _right;\n_param179 = _up;\n_param180 = _seenHalf1;\n_param181 = unnamed_2.uAreaLightSize[_e128].zw;\nlet _e129 = areaBarnDoors((&_param177), (&_param178), (&_param179), (&_param180), (&_param181));\n_seenCentre1 = _param177;\n_seenHalf1 = _param180;\nif !(_e129) {\ncontinue;\n}\n_param182 = _n;\n_param183 = _seenCentre1;\n_param184 = _right;\n_param185 = _up;\n_param186 = _seenHalf1;\nlet _e130 = areaSignedForm((&_param182), (&_param183), (&_param184), (&_param185), (&_param186));\n_signedForm = _e130;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local11 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local11 = 0f;\n}\n_backForm = _local11;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e131 = _a;\n_param187 = _seenCentre1;\n_param188 = _right;\n_param189 = _up;\n_param190 = _seenHalf1;\n_param191 = unnamed_2.uAreaLightColor[_e131];\n_param192 = _form;\n_param193 = _areaOccl;\n_param194 = _areaGlass;\n_param195 = _n;\n_param196 = _albedo;\n_param197 = _metal;\n_param198 = _specColor;\n_param199 = _surfaceRoughness;\n_param200 = _modelled;\n_param201 = _lampOpen;\n_param202 = _lampShadowed;\nareaLightAdd((&_param187), (&_param188), (&_param189), (&_param190), (&_param191), (&_param192), (&_param193), (&_param194), (&_param195), (&_param196), (&_param197), (&_param198), (&_param199), (&_param200), (&_param201), (&_param202));\n_lampOpen = _param201;\n_lampShadowed = _param202;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e132 = _n;\n_param203 = vWorldPos_1;\n_param204 = -(_e132);\nlet _e133 = driftLightIrradiance((&_param203), (&_param204));\n_glassGlow = (_glassGlow + (_e133 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param205 = vWorldPos_1;\n_param206 = _n;\nlet _e134 = driftLightIrradiance((&_param205), (&_param206));\n_driftField = _e134;\nif _modelled {\n_param207 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e135 = modelIrradiance((&_param207));\n_local12 = _e135;\n} else {\n_local12 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local12);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local13 = _albedo;\n} else {\n_local13 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local13;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param208 = _surfaceAt;\nlet _e136 = emissiveTexel((&_param208));\n_emissiveMapped = (_e136 * unnamed_1.uEmissiveScale);","let _e137 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e137);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param209 = _surfaceAt[2u];","let _e138 = fxEmission((&_param209));\n_local14 = _e138;","} else {\n_local14 = 1f;\n}\n_fxGlow = _local14;","_param210 = _surfaceAt.xy;\n_param211 = _n;\nlet _e139 = overlayGlow((&_param210), (&_param211));\n_lit = (_lit + _e139);","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param212 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param213 = vWorldPos_1[1u];\nlet _e140 = mediumFog((&_param212), (&_param213));\n_fog = _e140;\n}\nlet _e141 = modelDiffuseAlone();\nif _e141 {\n_param214 = (_diffuseAlone * _ormOcclusion);\n_param215 = _fog;\nlet _e142 = modelDiffuseOut((&_param214), (&_param215));\n_param216 = _e142;\n_param217 = 65504f;\nlet _e143 = heldLight((&_param216), (&_param217));\nlet _e144 = skinProfileCode();\noutColor = vec4<f32>(_e143.x, _e143.y, _e143.z, _e144);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e145 = vWorldPos_1;\nlet _e146 = unnamed_2.uCameraPos;","_param218 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param219 = vWorldPos_1[1u];\n_param220 = normalize((_e145 - _e146));\nlet _e147 = mediumGlow((&_param218), (&_param219), (&_param220));\n_glow = _e147;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local15 = (_lit * (1f - _fog));\n} else {\nlet _e148 = _lit;\nlet _e149 = mediumColor();\n_local15 = (mix(_e148, _e149, vec3(_fog)) + _glow);\n}\n_param221 = _local15;\nlet _e150 = applyOutputTransform((&_param221));\n_shaded1 = _e150;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e151 = (unnamed_1.uLightingEnabled == 0i);\n_phi19 = _e151;\nif _e151 {\n_phi19 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi19 {\n_param222 = _refractN;\n_param223 = _surfaceAt;\n_param224 = _frameAt;\n_param225 = _frameTangents;","let _e152 = normalMapped((&_param222), (&_param223), (&_param224), (&_param225));\n_refractN = _e152;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e153 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e153[0].xyz, _e153[1].xyz, _e153[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param226 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param227 = 65504f;\nlet _e154 = heldLight((&_param226), (&_param227));\n_behind = _e154;","_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e155 = _shaded1;\nlet _e156 = _seen;\nlet _e157 = unnamed_1.uGlassTint;\nlet _e158 = _glassTransmission;\nlet _e159 = _fresnel1;\n_param228 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e160 = applyOutputTransform((&_param228));\n_shaded1 = (mix(_e155, (_e156 * _e157.xyz), vec3((_e158 * (1f - _e159)))) + _e160);\n} else {\n_shaded1 = _seen;\n}\n}","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e161 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e161.x, _e161.y, _e161.z, (_alpha * _w));\nreturn;\n}","_param229 = _reflectedProbe;\n_param230 = _reflectedTint;\n_param231 = _reflectedRoughness;\n_param232 = _ormOcclusion;\n_param233 = _fog;\nreflectionSurfaceOut((&_param229), (&_param230), (&_param231), (&_param232), (&_param233));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e162 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e162.x, _e162.y, _e162.z, 1f);\nreturn;\n}\nlet _e163 = _shaded1;\noutColor = vec4<f32>(_e163.x, _e163.y, _e163.z, _alpha);\nreturn;\n}","@fragment \nfn main(@builtin(position) gl_FragCoord: vec4<f32>, @location(2) vWorldPos: vec3<f32>, @location(5) vLightPos: vec4<f32>, @location(7) vEmissiveColor: vec3<f32>, @location(11) vTangent: vec4<f32>, @location(12) vSkyDirect: f32, @location(0) vNormal: vec3<f32>, @location(14) vThickness: f32, @location(6) vUv: vec3<f32>, @location(15) @interpolate(flat) vHasTangents: i32, @location(9) vGrain: f32, @location(10) vRelief: f32, @location(1) @interpolate(perspective, centroid) vColor: vec3<f32>, @location(4) @interpolate(perspective, centroid) vSpecular: f32, @location(13) vAlpha: f32, @location(8) @interpolate(perspective, centroid) vRoughness: f32, @location(3) vEmissive: f32) -> FragmentOutput {\ngl_FragCoord_1 = gl_FragCoord;\nvWorldPos_1 = vWorldPos;\nvLightPos_1 = vLightPos;\nvEmissiveColor_1 = vEmissiveColor;\nvTangent_1 = vTangent;\nvSkyDirect_1 = vSkyDirect;\nvNormal_1 = vNormal;\nvThickness_1 = vThickness;\nvUv_1 = vUv;\nvHasTangents_1 = vHasTangents;\nvGrain_1 = vGrain;\nvRelief_1 = vRelief;\nvColor_1 = vColor;\nvSpecular_1 = vSpecular;\nvAlpha_1 = vAlpha;\nvRoughness_1 = vRoughness;\nvEmissive_1 = vEmissive;\nmain_1();\nreturn FragmentOutput(outReflectedProbe, outReflectedTint, outColor);\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uSunLayers: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","@id(0) override GLASS_SHADOWS: bool = true;\n@id(5) override MOVING_SUN: bool = true;\n@id(6) override MODEL_ANISOTROPIC: bool = false;\n@id(7) override MODEL_HAIR: bool = false;\n@id(8) override MODEL_SKIN: bool = false;\n@id(9) override MODEL_EYE: bool = false;\n@id(15) override MODEL_FINISH: bool = false;\n@id(11) override SKIN_DIFFUSE: bool = false;\n@id(12) override SKIN_ALBEDO: bool = false;\n@id(14) override PHYSICAL_SPECULAR: bool = true;\n@id(10) override SKIN_SCREEN: bool = false;\n@id(13) override MODEL_LIGHTMAP: bool = false;\n@id(22) override LAYER_LOOKS: bool = true;\n@id(20) override WORLD_UVS: bool = true;\n@id(30) override SURFACE_RELIEF: bool = true;\n@id(31) override SURFACE_MIRROR: bool = true;\n@id(21) override LAYERED: bool = true;\n@id(16) override MODEL_CUSTOM: bool = false;\n@id(24) override EMISSIVE_FLOW: bool = true;\n@id(27) override SURFACE_EXTRAS: bool = true;\n@id(3) override SURFACE_EFFECTS: bool = true;\n@id(17) override SURFACE_OVERLAY: bool = true;\n@id(23) override SURFACE_DETAIL: bool = true;\n@id(25) override IRIDESCENT_OVERLAY: bool = true;\n@id(26) override BASE_DECALS: bool = true;\n@id(18) override REFLECTION_SURFACE: bool = false;\n@id(4) override DRIFT_LIGHT: bool = true;\n@id(28) override LAMPS: bool = true;\n@id(1) override CLUSTERED_LIGHTS: bool = true;\n@id(2) override LIGHT_FIXTURES: bool = true;\n@id(29) override LAMP_KINDS: bool = true;\n@id(19) override REFLECTION_MAPS: bool = true;","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(48) \nvar uClusterTable_t: texture_2d<u32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(52) \nvar uPointGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_tint_s: sampler;\n@group(0) @binding(51) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(44) \nvar uSunShadows_t: texture_2d_array<f32>;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uSunGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(54) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(55) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(53) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(56) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(57) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(49) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(50) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","var _shadowRead: i32;\nvar _layer: i32;\nvar _local10: i32;\nvar _staticGlass: vec3<f32>;\nvar _liveGlass: vec3<f32>;\nvar _param160: f32;\nvar _param161: vec3<f32>;\nvar _param162: f32;\nvar _param163: f32;\nvar _param164: f32;\nvar _param165: f32;","var _param166: vec3<f32>;\nvar _param167: f32;\nvar _param168: f32;\nvar _param169: f32;\nvar _liveOccl: f32;\nvar _liveWeight: f32;\nvar _liveLayer: i32;\nvar _local11: i32;\nvar _param170: f32;\nvar _param171: vec3<f32>;\nvar _param172: f32;\nvar _param173: f32;\nvar _param174: f32;\nvar _param175: f32;\nvar _param176: vec3<f32>;\nvar _param177: f32;\nvar _param178: f32;\nvar _param179: f32;\nvar _lampGlass: vec3<f32>;\nvar _shaded: f32;","var _param180: vec3<f32>;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local12: f32;\nvar _param181: vec3<f32>;\nvar _param182: f32;\nvar _param183: f32;","var _lampModelLight: vec3<f32>;\nvar _param184: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param185: vec3<f32>;\nvar _param186: f32;\nvar _param187: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local13: f32;","var _param188: f32;\nvar _param189: f32;\nvar _param190: f32;\nvar _param191: f32;\nvar _param192: f32;\nvar _param193: f32;\nvar _param194: f32;","var _param195: f32;\nvar _param196: f32;\nvar _param197: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param198: vec3<f32>;\nvar _param199: vec3<f32>;\nvar _param200: vec3<f32>;\nvar _param201: vec2<f32>;\nvar _param202: vec2<f32>;\nvar _signedForm: f32;\nvar _param203: vec3<f32>;\nvar _param204: vec3<f32>;\nvar _param205: vec3<f32>;\nvar _param206: vec3<f32>;\nvar _param207: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local14: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _areaCentreVec: vec3<f32>;\nvar _areaCentreDist: f32;\nvar _areaCentreNdl: f32;\nvar _local15: f32;\nvar _areaGrazing: f32;\nvar _areaNormalOffset: f32;\nvar _areaShadowFrom: vec3<f32>;\nvar _areaLayer: i32;\nvar _param208: f32;\nvar _param209: vec3<f32>;\nvar _param210: f32;\nvar _param211: f32;\nvar _param212: vec3<f32>;\nvar _param213: vec3<f32>;\nvar _param214: vec2<f32>;\nvar _param215: f32;\nvar _param216: vec3<f32>;\nvar _param217: f32;","var _param218: f32;\nvar _param219: vec3<f32>;\nvar _param220: vec3<f32>;\nvar _param221: vec2<f32>;\nvar _areaLiveLayer: i32;\nvar _param222: f32;\nvar _param223: vec3<f32>;\nvar _param224: f32;\nvar _param225: f32;\nvar _param226: vec3<f32>;\nvar _param227: vec3<f32>;\nvar _param228: vec2<f32>;\nvar _param229: f32;\nvar _param230: vec3<f32>;","var _param232: f32;\nvar _param233: vec3<f32>;\nvar _param234: vec3<f32>;\nvar _param235: vec2<f32>;","var _param236: vec3<f32>;\nvar _param237: vec3<f32>;\nvar _param238: vec3<f32>;\nvar _param239: vec2<f32>;\nvar _param240: vec3<f32>;\nvar _param241: f32;\nvar _param242: f32;\nvar _param243: vec3<f32>;\nvar _param244: vec3<f32>;\nvar _param245: vec3<f32>;\nvar _param246: f32;\nvar _param247: vec3<f32>;\nvar _param248: f32;","var _param249: bool;\nvar _param250: vec3<f32>;\nvar _param251: vec3<f32>;","var _param252: vec3<f32>;","var _param253: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param254: vec3<f32>;\nvar _param255: vec3<f32>;\nvar _local16: vec3<f32>;\nvar _param256: vec3<f32>;","var _through: vec3<f32>;\nvar _local17: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param257: vec3<f32>;\nvar _fxGlow: f32;\nvar _local18: f32;\nvar _param258: f32;","var _param259: vec2<f32>;\nvar _param260: vec3<f32>;","var _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param261: f32;\nvar _param262: f32;","var _param263: vec3<f32>;\nvar _param264: f32;\nvar _param265: vec3<f32>;\nvar _param266: f32;\nvar _glow: vec3<f32>;\nvar _param267: f32;\nvar _param268: f32;\nvar _param269: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local19: vec3<f32>;\nvar _param270: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param271: vec3<f32>;\nvar _param272: vec3<f32>;\nvar _param273: vec2<f32>;\nvar _param274: i32;","var _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param275: vec3<f32>;\nvar _param276: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param277: vec3<f32>;","var _param278: vec3<f32>;\nvar _param279: vec3<f32>;\nvar _param280: f32;","var _param281: f32;\nvar _param282: f32;","if (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif ((unnamed_2.uLightFalloff & 1i) == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local8 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local8 = 0f;\n}\n_backNdl = _local8;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_lampsLit = (_lampsLit + 1i);\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_grazing = (1f - _ndl1);\n_normalOffset = ((((0.06f + (_dist * 0.05f)) * _grazing) * _grazing) + 0.02f);\nlet _e118 = vWorldPos_1;\nif ((_thin > 0f) && (_ndl1 <= 0f)) {\n_local9 = -(_n);\n} else {\n_local9 = _n;\n}\n_receiverPoint = (_e118 + (_local9 * _normalOffset));","if ((_layer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e119 = _receiverPoint;\nlet _e120 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e121 = _shadowRead;\nlet _e122 = _shadowRead;\nlet _e123 = _shadowRead;\n_param160 = f32(_layer);\n_param161 = (_e119 - _e120.xyz);\n_param162 = (unnamed_2.uPointShadowProjection[_e121][3u]);\n_param163 = (unnamed_2.uPointShadowNear[_e122][0u]);","_param164 = (unnamed_2.uPointShadowSize[_e123][0u]);\nlet _e124 = pointGlassTint((&_param160), (&_param161), (&_param162), (&_param163), (&_param164));\n_staticGlass = _e124;\nlet _e125 = _receiverPoint;","let _e126 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e127 = _shadowRead;\nlet _e128 = _shadowRead;\nlet _e129 = _shadowRead;\n_param165 = f32(_layer);\n_param166 = (_e125 - _e126.xyz);\n_param167 = (unnamed_2.uPointShadowProjection[_e127][3u]);\n_param168 = (unnamed_2.uPointShadowNear[_e128][0u]);\n_param169 = (unnamed_2.uPointShadowSize[_e129][0u]);\nlet _e130 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param165), (&_param166), (&_param167), (&_param168), (&_param169));","_occl = mix(1f, _e130, (unnamed_2.uPointShadowWeight[_shadowRead][0u]));","}\n_liveOccl = 1f;\n_liveWeight = 0f;\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local11 = (unnamed_2.uLivePointShadowLayer[_shadowRead][0u]);\n} else {\n_local11 = -1i;\n}\n_liveLayer = _local11;\nif ((_liveLayer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e131 = _receiverPoint;\nlet _e132 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e133 = _shadowRead;\nlet _e134 = _shadowRead;\nlet _e135 = _shadowRead;\n_param170 = f32(_liveLayer);\n_param171 = (_e131 - _e132.xyz);","_param172 = (unnamed_2.uLivePointShadowProjection[_e133][3u]);\n_param173 = (unnamed_2.uLivePointShadowNear[_e134][0u]);\n_param174 = (unnamed_2.uLivePointShadowSize[_e135][0u]);\nlet _e136 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param170), (&_param171), (&_param172), (&_param173), (&_param174));\n_liveOccl = _e136;\n_liveWeight = (unnamed_2.uLivePointShadowWeight[_shadowRead][0u]);\nlet _e137 = _receiverPoint;\nlet _e138 = unnamed_2.uLivePointShadowProjection[_shadowRead];","let _e139 = _shadowRead;\nlet _e140 = _shadowRead;\nlet _e141 = _shadowRead;\n_param175 = f32(_liveLayer);\n_param176 = (_e137 - _e138.xyz);\n_param177 = (unnamed_2.uLivePointShadowProjection[_e139][3u]);\n_param178 = (unnamed_2.uLivePointShadowNear[_e140][0u]);\n_param179 = (unnamed_2.uLivePointShadowSize[_e141][0u]);\nlet _e142 = pointGlassTint((&_param175), (&_param176), (&_param177), (&_param178), (&_param179));\n_liveGlass = _e142;\n}\n_occl = (_occl * mix(1f, _liveOccl, _liveWeight));\n_lampGlass = (mix(vec3<f32>(1f, 1f, 1f), _staticGlass, vec3((unnamed_2.uPointShadowWeight[_shadowRead][0u]))) * mix(vec3<f32>(1f, 1f, 1f), _liveGlass, vec3(_liveWeight)));\n_shaded = mix(1f, _occl, _shadowWeight);","_param180 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e143 = reliefLampShade((&_param180));\n_shaded = (_shaded * _e143);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e144 = (_lightExponent > 0f);\n_phi18 = _e144;\nif !(_e144) {\n_phi18 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi18 {\n_local12 = _falloff;\n} else {\n_local12 = (_falloff * _falloff);\n}\n_shape = ((_local12 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param181 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param182 = _lightSourceRadius;\n_param183 = _dist;\nmodelLight((&_param181), (&_param182), (&_param183));","_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e145 = mDiffuse;\n_param184 = _shaded;","let _e146 = modelShade((&_param184));\n_lampShadowed = (_lampShadowed + ((((_e145 * _e146) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e147 = _toEyeLamp;\nlet _e148 = _lampHalfway;\n_param185 = _specColor;\n_param186 = max(dot(_e147, _e148), 0f);","_param187 = _metal;\nlet _e149 = highlightTint((&_param185), (&_param186), (&_param187));\n_lampSpec = _e149;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e150 = physicalSpecular();\nif _e150 {\nlet _e151 = _n;\nlet _e152 = _toEyeLamp;\n_param188 = _lampNdh;\n_param189 = _ndl1;\n_param190 = dot(_e151, _e152);\n_param191 = _surfaceRoughness;\n_param192 = _lightSourceRadius;\n_param193 = _dist;\nlet _e153 = physicalLobe((&_param188), (&_param189), (&_param190), (&_param191), (&_param192), (&_param193));","_local13 = _e153;\n} else {\n_param194 = _lampNdh;\n_param195 = _surfaceRoughness;\n_param196 = _lightSourceRadius;\n_param197 = _dist;\nlet _e154 = sphereLobe((&_param194), (&_param195), (&_param196), (&_param197));\n_local13 = _e154;\n}\n_lampLobe = _local13;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e155 = _a;\n_param198 = _seenCentre1;\n_param199 = _right;\n_param200 = _up;\n_param201 = _seenHalf1;","_param202 = unnamed_2.uAreaLightSize[_e155].zw;\nlet _e156 = areaBarnDoors((&_param198), (&_param199), (&_param200), (&_param201), (&_param202));\n_seenCentre1 = _param198;\n_seenHalf1 = _param201;\nif !(_e156) {\ncontinue;\n}\n_param203 = _n;\n_param204 = _seenCentre1;\n_param205 = _right;\n_param206 = _up;\n_param207 = _seenHalf1;\nlet _e157 = areaSignedForm((&_param203), (&_param204), (&_param205), (&_param206), (&_param207));\n_signedForm = _e157;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local14 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local14 = 0f;\n}\n_backForm = _local14;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_areaCentreVec = (_centre - vWorldPos_1);\n_areaCentreDist = length(_areaCentreVec);","_local15 = max(dot(_n, (_areaCentreVec / vec3(_areaCentreDist))), 0f);\n} else {\n_local15 = 0f;\n}\n_areaCentreNdl = _local15;\n_areaGrazing = (1f - _areaCentreNdl);\n_areaNormalOffset = ((((0.06f + (_areaCentreDist * 0.05f)) * _areaGrazing) * _areaGrazing) + 0.02f);\n_areaShadowFrom = ((vWorldPos_1 + (_n * _areaNormalOffset)) - _centre);\n_areaLayer = (unnamed_2.uAreaShadowLayer[_a][0u]);\nif (_areaLayer >= 0i) {\nlet _e158 = _a;\nlet _e159 = _a;\n_param208 = f32(_areaLayer);","_param209 = _areaShadowFrom;\n_param210 = (unnamed_2.uAreaShadowFar[_e158][0u]);","_param211 = (unnamed_2.uAreaShadowNear[_e159][0u]);\n_param212 = _right;\n_param213 = _up;\n_param214 = _halfSize;\nlet _e160 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param208), (&_param209), (&_param210), (&_param211), (&_param212), (&_param213), (&_param214));","_areaOccl = mix(1f, _e160, (unnamed_2.uAreaShadowWeight[_a][0u]));\nlet _e161 = _a;\nlet _e162 = _a;\n_param215 = f32(_areaLayer);\n_param216 = _areaShadowFrom;\n_param217 = (unnamed_2.uAreaShadowFar[_e161][0u]);\n_param218 = (unnamed_2.uAreaShadowNear[_e162][0u]);\n_param219 = _right;\n_param220 = _up;\n_param221 = _halfSize;\nlet _e163 = areaGlassTint((&_param215), (&_param216), (&_param217), (&_param218), (&_param219), (&_param220), (&_param221));\n_areaGlass = mix(vec3<f32>(1f, 1f, 1f), _e163, vec3((unnamed_2.uAreaShadowWeight[_a][0u])));\n}\n_areaLiveLayer = (unnamed_2.uLiveAreaShadowLayer[_a][0u]);\nif (_areaLiveLayer >= 0i) {\nlet _e164 = _a;\nlet _e165 = _a;\n_param222 = f32(_areaLiveLayer);\n_param223 = _areaShadowFrom;\n_param224 = (unnamed_2.uLiveAreaShadowFar[_e164][0u]);\n_param225 = (unnamed_2.uLiveAreaShadowNear[_e165][0u]);\n_param226 = _right;\n_param227 = _up;\n_param228 = _halfSize;","let _e166 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param222), (&_param223), (&_param224), (&_param225), (&_param226), (&_param227), (&_param228));\n_areaOccl = (_areaOccl * mix(1f, _e166, (unnamed_2.uLiveAreaShadowWeight[_a][0u])));","let _e167 = _a;\nlet _e168 = _a;\n_param229 = f32(_areaLiveLayer);\n_param230 = _areaShadowFrom;\n_param231 = (unnamed_2.uLiveAreaShadowFar[_e167][0u]);\n_param232 = (unnamed_2.uLiveAreaShadowNear[_e168][0u]);\n_param233 = _right;","_param234 = _up;","_param235 = _halfSize;\nlet _e169 = areaGlassTint((&_param229), (&_param230), (&_param231), (&_param232), (&_param233), (&_param234), (&_param235));\n_areaGlass = (_areaGlass * mix(vec3<f32>(1f, 1f, 1f), _e169, vec3((unnamed_2.uLiveAreaShadowWeight[_a][0u]))));\n}\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e170 = _a;\n_param236 = _seenCentre1;\n_param237 = _right;\n_param238 = _up;","_param239 = _seenHalf1;\n_param240 = unnamed_2.uAreaLightColor[_e170];\n_param241 = _form;\n_param242 = _areaOccl;","_param243 = _areaGlass;\n_param244 = _n;\n_param245 = _albedo;\n_param246 = _metal;\n_param247 = _specColor;\n_param248 = _surfaceRoughness;\n_param249 = _modelled;\n_param250 = _lampOpen;\n_param251 = _lampShadowed;\nareaLightAdd((&_param236), (&_param237), (&_param238), (&_param239), (&_param240), (&_param241), (&_param242), (&_param243), (&_param244), (&_param245), (&_param246), (&_param247), (&_param248), (&_param249), (&_param250), (&_param251));\n_lampOpen = _param250;\n_lampShadowed = _param251;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e171 = _n;","_param252 = vWorldPos_1;","_param253 = -(_e171);\nlet _e172 = driftLightIrradiance((&_param252), (&_param253));\n_glassGlow = (_glassGlow + (_e172 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param254 = vWorldPos_1;\n_param255 = _n;\nlet _e173 = driftLightIrradiance((&_param254), (&_param255));\n_driftField = _e173;\nif _modelled {\n_param256 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e174 = modelIrradiance((&_param256));\n_local16 = _e174;\n} else {\n_local16 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local16);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local17 = _albedo;\n} else {\n_local17 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local17;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param257 = _surfaceAt;\nlet _e175 = emissiveTexel((&_param257));","_emissiveMapped = (_e175 * unnamed_1.uEmissiveScale);","let _e176 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e176);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param258 = _surfaceAt[2u];\nlet _e177 = fxEmission((&_param258));\n_local18 = _e177;\n} else {\n_local18 = 1f;\n}\n_fxGlow = _local18;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param259 = _surfaceAt.xy;\n_param260 = _n;","let _e178 = overlayGlow((&_param259), (&_param260));\n_lit = (_lit + _e178);","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param261 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param262 = vWorldPos_1[1u];\nlet _e179 = mediumFog((&_param261), (&_param262));\n_fog = _e179;\n}\nlet _e180 = modelDiffuseAlone();\nif _e180 {\n_param263 = (_diffuseAlone * _ormOcclusion);\n_param264 = _fog;\nlet _e181 = modelDiffuseOut((&_param263), (&_param264));\n_param265 = _e181;\n_param266 = 65504f;\nlet _e182 = heldLight((&_param265), (&_param266));","let _e183 = skinProfileCode();\noutColor = vec4<f32>(_e182.x, _e182.y, _e182.z, _e183);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e184 = vWorldPos_1;\nlet _e185 = unnamed_2.uCameraPos;\n_param267 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param268 = vWorldPos_1[1u];\n_param269 = normalize((_e184 - _e185));\nlet _e186 = mediumGlow((&_param267), (&_param268), (&_param269));\n_glow = _e186;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local19 = (_lit * (1f - _fog));\n} else {\nlet _e187 = _lit;","let _e188 = mediumColor();\n_local19 = (mix(_e187, _e188, vec3(_fog)) + _glow);\n}\n_param270 = _local19;","let _e189 = applyOutputTransform((&_param270));\n_shaded1 = _e189;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e190 = (unnamed_1.uLightingEnabled == 0i);","_phi19 = _e190;\nif _e190 {\n_phi19 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi19 {\n_param271 = _refractN;\n_param272 = _surfaceAt;\n_param273 = _frameAt;\n_param274 = _frameTangents;\nlet _e191 = normalMapped((&_param271), (&_param272), (&_param273), (&_param274));\n_refractN = _e191;","}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e192 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e192[0].xyz, _e192[1].xyz, _e192[2].xyz) * _refractN);","_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param275 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param276 = 65504f;\nlet _e193 = heldLight((&_param275), (&_param276));\n_behind = _e193;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e194 = _shaded1;\nlet _e195 = _seen;\nlet _e196 = unnamed_1.uGlassTint;\nlet _e197 = _glassTransmission;\nlet _e198 = _fresnel1;\n_param277 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e199 = applyOutputTransform((&_param277));\n_shaded1 = (mix(_e194, (_e195 * _e196.xyz), vec3((_e197 * (1f - _e198)))) + _e199);\n} else {\n_shaded1 = _seen;\n}\n}","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e200 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e200.x, _e200.y, _e200.z, (_alpha * _w));\nreturn;\n}","_param278 = _reflectedProbe;\n_param279 = _reflectedTint;\n_param280 = _reflectedRoughness;","_param281 = _ormOcclusion;\n_param282 = _fog;\nreflectionSurfaceOut((&_param278), (&_param279), (&_param280), (&_param281), (&_param282));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e201 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e201.x, _e201.y, _e201.z, 1f);\nreturn;\n}\nlet _e202 = _shaded1;\noutColor = vec4<f32>(_e202.x, _e202.y, _e202.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(46) \nvar uClusterTable_t: texture_2d<u32>;\n@group(0) @binding(44) \nvar uEnvironment_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uEnvironment_s: sampler;\n@group(0) @binding(51) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(52) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(50) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(53) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(54) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(48) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(49) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;\n@group(0) @binding(47) \nvar uShared_shadow_s: sampler;","fn octInsetUv(_d: ptr<function, vec3<f32>>, _edge: ptr<function, f32>) -> vec2<f32> {\nvar _param: vec3<f32>;\n_param = (*_d);\nlet _e = octEncode((&_param));\nreturn (((_e * ((*_edge) - 2f)) + vec2(1f)) / vec2((*_edge)));\n}","fn probeCoord(_dir: ptr<function, vec3<f32>>, _level: ptr<function, f32>, _layer: ptr<function, f32>) -> vec3<f32> {\nvar _levelEdge: f32;","var _param: vec3<f32>;\nvar _param1: f32;\n_levelEdge = max((unnamed_2.uEnvironmentEdge / exp2((*_level))), 4f);\n_param = (*_dir);\n_param1 = _levelEdge;","let _e = octInsetUv((&_param), (&_param1));\nreturn vec3<f32>(_e.x, _e.y, (*_layer));\n}","fn probeRadiance(_dir: ptr<function, vec3<f32>>, _lod: ptr<function, f32>, _layerIndex: ptr<function, f32>) -> vec3<f32> {\nvar _layer: f32;\nvar _lo: f32;\nvar _hi: f32;\nvar _coarse: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _fine: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: f32;\nvar _param5: f32;\n_layer = ((*_layerIndex) + unnamed_2.uProbeGridSets[1u]);\n_lo = clamp(floor((*_lod)), 0f, unnamed_2.uEnvironmentMaxLod);\n_hi = min((_lo + 1f), unnamed_2.uEnvironmentMaxLod);\n_param = (*_dir);\n_param1 = _hi;\n_param2 = _layer;\nlet _e = probeCoord((&_param), (&_param1), (&_param2));","_coarse = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e.x, _e.y), i32(_e.z), _hi).xyz;\n_param3 = (*_dir);\n_param4 = _lo;\n_param5 = _layer;\nlet _e1 = probeCoord((&_param3), (&_param4), (&_param5));\n_fine = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), _lo).xyz;\nreturn mix(_fine, _coarse, vec3(clamp(((*_lod) - _lo), 0f, 1f)));\n}","fn probeLayer(_index: ptr<function, vec3<f32>>) -> f32 {\nvar _top: vec3<f32>;\nvar _held: vec3<f32>;\n_top = max((unnamed_2.uProbeGridCounts - vec3(1f)), vec3<f32>(0f, 0f, 0f));\n_held = clamp((*_index), vec3<f32>(0f, 0f, 0f), _top);\nreturn (_held[0u] + (unnamed_2.uProbeGridCounts[0u] * (_held[1u] + (unnamed_2.uProbeGridCounts[1u] * _held[2u]))));\n}","fn probeCell(_worldPos: ptr<function, vec3<f32>>, _base: ptr<function, vec3<f32>>, _frac: ptr<function, vec3<f32>>) {\nvar _top: vec3<f32>;\nvar _local: vec3<f32>;\n_top = max((unnamed_2.uProbeGridCounts - vec3(1f)), vec3<f32>(0f, 0f, 0f));\n_local = clamp((((*_worldPos) - unnamed_2.uProbeGridOrigin) * unnamed_2.uProbeGridInvSpacing), vec3<f32>(0f, 0f, 0f), _top);\n(*_base) = min(floor(_local), max((_top - vec3(1f)), vec3<f32>(0f, 0f, 0f)));\n(*_frac) = (_local - (*_base));\n(*_frac) = ((*_frac) * step(vec3<f32>(1.5f, 1.5f, 1.5f), unnamed_2.uProbeGridCounts));","fn gridRadiance(_dir: ptr<function, vec3<f32>>, _lod: ptr<function, f32>, _worldPos: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _base: vec3<f32>;\nvar _frac: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _between: vec3<f32>;","var _nearest: vec3<f32>;\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\nvar _t: f32;\nvar _near: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: vec3<f32>;","var _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _phi: bool;\n_param = (*_worldPos);\nprobeCell((&_param), (&_param1), (&_param2));\n_base = _param1;\n_frac = _param2;\n_between = min(_frac, (vec3(1f) - _frac));\n_nearest = (_base + step(vec3<f32>(0.5f, 0.5f, 0.5f), _frac));\n_low = _nearest;\n_high = _nearest;\n_t = 0f;\nlet _e = (_between[0u] >= _between[1u]);\n_phi = _e;\nif _e {\n_phi = (_between[0u] >= _between[2u]);\n}\nif _phi {\n_low[0u] = _base[0u];\n_high[0u] = (_base[0u] + 1f);\n_t = _frac[0u];\n} else {\nif (_between[1u] >= _between[2u]) {\n_low[1u] = _base[1u];\n_high[1u] = (_base[1u] + 1f);\n_t = _frac[1u];\n} else {\n_low[2u] = _base[2u];\n_high[2u] = (_base[2u] + 1f);\n_t = _frac[2u];\n}\n}\n_param3 = _low;\nlet _e1 = probeLayer((&_param3));\n_param4 = (*_dir);\n_param5 = (*_lod);\n_param6 = _e1;\nlet _e2 = probeRadiance((&_param4), (&_param5), (&_param6));","_near = _e2;\nif (_t <= 0f) {\nreturn _near;\n}\nlet _e3 = _near;","_param7 = _high;\nlet _e4 = probeLayer((&_param7));","_param8 = (*_dir);","_param9 = (*_lod);\n_param10 = _e4;\nlet _e5 = probeRadiance((&_param8), (&_param9), (&_param10));\nreturn mix(_e3, _e5, vec3(_t));\n}","var _swingRad: f32;\nvar _boxLod: f32;\nvar _lobeRough: f32;\nvar _lod: f32;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _seen: vec4<f32>;","var _param3: vec3<f32>;\nvar _param4: f32;\nvar _dfg: vec2<f32>;\nvar _param5: f32;\nvar _param6: f32;\n_mirrored = reflect(-(mToEye), fCoatNormal);\nfRoom = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));\n_swingRad = max(length(fwidth(_mirrored)), 0.000001f);\n_boxLod = max((fCoatRoughness * unnamed_2.uEnvironmentMaxLod), log2(max(((_swingRad * unnamed_2.uEnvironmentEdge) * 0.6366f), 1f)));\n_lobeRough = min(1f, sqrt(((fCoatRoughness * fCoatRoughness) + (0.25f * min(_swingRad, 1f)))));\n_lod = clamp(mix(_boxLod, (_lobeRough * unnamed_2.uEnvironmentMaxLod), unnamed_1.uEnvironmentDials[0u]), 0f, unnamed_2.uEnvironmentMaxLod);\nlet _e = fRoom;\n_param = _mirrored;\n_param1 = _lod;\n_param2 = vWorldPos_1;\nlet _e1 = gridRadiance((&_param), (&_param1), (&_param2));\nfRoom = mix(_e, _e1, vec3(unnamed_2.uEnvironmentEnabled));\n_param3 = fCoatNormal;\n_param4 = fCoatRoughness;","let _e2 = mirrorSeen((&_param3), (&_param4));","_seen = _e2;\nfRoom = mix(fRoom, _seen.xyz, vec3(_seen[3u]));\n_param5 = max(dot(fCoatNormal, mToEye), 0f);\n_param6 = fCoatRoughness;\nlet _e3 = envBrdfApprox((&_param5), (&_param6));\n_dfg = _e3;\nfRoomShare = (fCoat * ((0.04f * _dfg[0u]) + _dfg[1u]));\nreturn (((fRoom * fRoomShare) + (fSheenAround * (*_ambient))) + (mOver * (*_sun)));\n}","fn probeGridOutside(_n: ptr<function, vec3<f32>>, _worldPos: ptr<function, vec3<f32>>) -> f32 {\nvar _top: vec3<f32>;\nvar _local: vec3<f32>;\nvar _beyond: vec3<f32>;\nvar _distanceM: f32;\n_top = max((unnamed_2.uProbeGridCounts - vec3(1f)), vec3<f32>(0f, 0f, 0f));\n_local = (((*_worldPos) - unnamed_2.uProbeGridOrigin) * unnamed_2.uProbeGridInvSpacing);\n_beyond = ((_local - clamp(_local, vec3<f32>(0f, 0f, 0f), _top)) / max(unnamed_2.uProbeGridInvSpacing, vec3<f32>(0.000001f, 0.000001f, 0.000001f)));\n_beyond = (_beyond * step(vec3<f32>(1.5f, 1.5f, 1.5f), unnamed_2.uProbeGridCounts));\n_distanceM = length(_beyond);\nif (_distanceM <= 0f) {\nreturn 0f;","}\nreturn (smoothstep(1f, 2.5f, _distanceM) * smoothstep(0f, 0.5f, dot((*_n), (_beyond / vec3(_distanceM)))));\n}","fn probeLayerCount() -> f32 {\nreturn ((unnamed_2.uProbeGridCounts[0u] * unnamed_2.uProbeGridCounts[1u]) * unnamed_2.uProbeGridCounts[2u]);\n}","fn probeVisible(_fromProbe: ptr<function, vec3<f32>>, _distanceM: ptr<function, f32>, _layer: ptr<function, f32>) -> f32 {\nvar _moments: vec2<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _variance: f32;\nvar _beyond: f32;\nvar _chebyshev: f32;\n_param = (*_fromProbe);\n_param1 = unnamed_2.uEnvironmentEdge;\nlet _e = octInsetUv((&_param), (&_param1));\nlet _e1 = (*_layer);\nlet _e2 = probeLayerCount();\nlet _e3 = vec3<f32>(_e.x, _e.y, (_e1 + _e2));\n_moments = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), 0f).xy;\nif ((*_distanceM) <= _moments[0u]) {\nreturn 1f;\n}\n_variance = max(abs(((_moments[0u] * _moments[0u]) - _moments[1u])), 0.02f);\n_beyond = ((*_distanceM) - _moments[0u]);\n_chebyshev = (_variance / (_variance + (_beyond * _beyond)));","return pow(_chebyshev, 3f);\n}","fn probeIrradiance(_dir: ptr<function, vec3<f32>>, _layer: ptr<function, f32>) -> vec3<f32> {\nvar _level: f32;\nvar _last: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _newest: vec3<f32>;","var _param3: vec3<f32>;\nvar _param4: f32;\nvar _param5: f32;\n_level = unnamed_2.uEnvironmentIrradianceLevel;\nlet _e = (*_layer);\nlet _e1 = unnamed_2.uProbeGridSets[0u];\n_param = (*_dir);\n_param1 = _level;\n_param2 = (_e + _e1);\nlet _e2 = probeCoord((&_param), (&_param1), (&_param2));\n_last = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z), _level).xyz;\nif (unnamed_2.uProbeGridSets[2u] <= 0f) {\nreturn _last;\n}\nlet _e3 = (*_layer);\nlet _e4 = unnamed_2.uProbeGridSets[1u];\n_param3 = (*_dir);\n_param4 = _level;","_param5 = (_e3 + _e4);\nlet _e5 = probeCoord((&_param3), (&_param4), (&_param5));\n_newest = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z), _level).xyz;\nreturn mix(_last, _newest, vec3(unnamed_2.uProbeGridSets[2u]));\n}","fn gridIrradiance(_dir: ptr<function, vec3<f32>>, _worldPos: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _base: vec3<f32>;\nvar _frac: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _sum: vec3<f32>;\nvar _total: f32;\nvar _nearestDistance: f32;\nvar _nearestColour: vec3<f32>;\nvar _c: i32;\nvar _corner: vec3<f32>;\nvar _axisWeight: vec3<f32>;\nvar _weight: f32;\nvar _layer: f32;\nvar _param3: vec3<f32>;\nvar _colour: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _kept: f32;\nvar _fromProbe: vec3<f32>;\nvar _distanceM: f32;\nvar _seen: f32;\nvar _local: f32;\nvar _param6: vec3<f32>;\nvar _param7: f32;\nvar _param8: f32;\nvar _local1: vec3<f32>;\n_param = (*_worldPos);\nprobeCell((&_param), (&_param1), (&_param2));\n_base = _param1;\n_frac = _param2;\n_sum = vec3<f32>(0f, 0f, 0f);\n_total = 0f;\n_nearestDistance = 1000000000000000000000000000000f;\n_nearestColour = vec3<f32>(0f, 0f, 0f);\n_c = 0i;","loop {\nif (_c < 8i) {\n_corner = vec3<f32>(f32((_c & 1i)), f32(((_c >> bitcast<u32>(1i)) & 1i)), f32(((_c >> bitcast<u32>(2i)) & 1i)));\n_axisWeight = mix((vec3(1f) - _frac), _frac, _corner);\n_weight = ((_axisWeight[0u] * _axisWeight[1u]) * _axisWeight[2u]);\nif (_weight <= 0f) {\ncontinue;\n}\n_param3 = (_base + _corner);\nlet _e = probeLayer((&_param3));","_layer = _e;\n_param4 = (*_dir);\n_param5 = _layer;\nlet _e1 = probeIrradiance((&_param4), (&_param5));\n_colour = _e1;\n_kept = _weight;\nif (unnamed_2.uProbeVisibilityEnabled > 0.5f) {\n_fromProbe = ((*_worldPos) - (unnamed_2.uProbeGridOrigin + ((_base + _corner) / unnamed_2.uProbeGridInvSpacing)));\n_distanceM = length(_fromProbe);\nif (_distanceM > 0f) {\n_param6 = (_fromProbe / vec3(_distanceM));\n_param7 = _distanceM;\n_param8 = _layer;\nlet _e2 = probeVisible((&_param6), (&_param7), (&_param8));\n_local = _e2;\n} else {\n_local = 1f;\n}\n_seen = _local;\n_kept = (_weight * _seen);\n_kept = select(_kept, 0f, (_kept < 0.01f));\nif (_distanceM < _nearestDistance) {\n_nearestDistance = _distanceM;\n_nearestColour = _colour;\n}\n}\n_sum = (_sum + (_colour * _kept));\n_total = (_total + _kept);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_c = (_c + 1i);\n}\n}\nif (unnamed_2.uProbeVisibilityEnabled <= 0.5f) {\nreturn _sum;\n}\nif (_total > 0f) {\n_local1 = (_sum / vec3(_total));\n} else {\n_local1 = _nearestColour;\n}\nreturn _local1;\n}","var _sunFacing: f32;\nvar _direct: f32;\nvar _ambient: vec3<f32>;\nvar _irradiance: vec3<f32>;","var _param80: vec3<f32>;\nvar _param81: vec3<f32>;\nvar _param82: vec3<f32>;\nvar _param83: vec3<f32>;\nvar _param84: vec3<f32>;\nvar _sunModelSpecular: vec3<f32>;\nvar _param85: vec3<f32>;\nvar _param86: f32;","var _param87: f32;\nvar _sunModelFacing: f32;\nvar _param88: vec3<f32>;\nvar _param89: f32;\nvar _param90: vec3<f32>;\nvar _param91: vec3<f32>;\nvar _param92: f32;\nvar _halfway: vec3<f32>;\nvar _specColor: vec3<f32>;\nvar _sunVoH: f32;\nvar _sunSpec: vec3<f32>;\nvar _param93: vec3<f32>;\nvar _param94: f32;\nvar _param95: f32;","var _sunNdh: f32;\nvar _sunLobe: f32;\nvar _local1: f32;\nvar _param96: f32;\nvar _param97: f32;\nvar _param98: f32;\nvar _param99: f32;\nvar _param100: f32;\nvar _param101: f32;\nvar _param102: f32;\nvar _param103: f32;","var _sunHighlight: vec3<f32>;","var _grainMix: f32;\nvar _param104: vec3<f32>;\nvar _param105: vec3<f32>;\nvar _polish: f32;","var _param106: f32;","var _local2: vec3<f32>;\nvar _param107: vec3<f32>;\nvar _environment: vec3<f32>;\nvar _faceTexels: f32;\nvar _swingRad: f32;\nvar _boxLod: f32;\nvar _footprintRough: f32;\nvar _lobeRough: f32;\nvar _envLod: f32;\nvar _room: vec3<f32>;\nvar _param108: vec3<f32>;\nvar _param109: f32;\nvar _param110: vec3<f32>;\nvar _span: f32;\nvar _rough: f32;\nvar _facing: f32;\nvar _f0: f32;\nvar _fresnel: f32;","var _reflectAmount: f32;\nvar _ndv: f32;\nvar _dfg: vec2<f32>;\nvar _param111: f32;\nvar _param112: f32;\nvar _integrated: f32;","var _param113: f32;\nvar _param114: vec2<f32>;","var _weight: f32;\nvar _mirrorShare: f32;","var _param115: vec3<f32>;\nvar _param116: f32;\nvar _param117: vec3<f32>;\nvar _param118: f32;\nvar _param119: f32;\nvar _param120: f32;","var _param121: f32;","var _param122: vec3<f32>;\nvar _param123: vec3<f32>;\nvar _param124: vec3<f32>;\nvar _param125: vec3<f32>;\nvar _param126: vec3<f32>;\nvar _param127: f32;","var _param128: vec3<f32>;\nvar _param129: vec3<f32>;\nvar _param130: f32;\nvar _param131: f32;\nvar _param132: f32;","var _param133: vec3<f32>;","var _clusterHalfW: f32;\nvar _clusterTileX: i32;\nvar _clusterTileY: i32;\nvar _clusterSlice: i32;\nvar _param134: i32;","var _areaDoors: vec2<f32>;\nvar _clusteredArea: bool;\nvar _areaTwoSided: f32;\nvar _param135: i32;\nvar _component: i32;\nvar _pair: u32;\nvar _local3: u32;\nvar _local4: u32;\nvar _local5: u32;\nvar _i: i32;\nvar _local6: u32;\nvar _record: i32;\nvar _rec0_: vec4<u32>;\nvar _param136: i32;\nvar _lightPos: vec3<f32>;\nvar _lightRadius: f32;\nvar _rec1_: vec4<u32>;\nvar _param137: i32;\nvar _lightColor: vec3<f32>;\nvar _sizeAndWeight: vec2<f32>;\nvar _lightSourceRadius: f32;\nvar _lightWeight: f32;\nvar _shadowSlot: i32;\nvar _lightDir: vec3<f32>;\nvar _lightCone: vec2<f32>;\nvar _iesProfile: f32;\nvar _iesAxis: vec3<f32>;\nvar _cookie: f32;","var _rec2_: vec4<u32>;\nvar _param138: i32;\nvar _rec3_: vec4<u32>;\nvar _param139: i32;\nvar _rec4_: vec4<u32>;\nvar _param140: i32;\nvar _rec5_: vec4<u32>;\nvar _param141: i32;\nvar _local7: i32;","var _seenCentre: vec3<f32>;\nvar _seenHalf: vec2<f32>;\nvar _param142: vec3<f32>;\nvar _param143: vec3<f32>;\nvar _param144: vec3<f32>;\nvar _param145: vec2<f32>;\nvar _param146: vec2<f32>;\nvar _areaForm: f32;\nvar _param147: vec3<f32>;\nvar _param148: vec3<f32>;\nvar _param149: vec3<f32>;\nvar _param150: vec3<f32>;\nvar _param151: vec2<f32>;\nvar _areaWindow: f32;","var _param152: vec3<f32>;\nvar _param153: vec3<f32>;\nvar _param154: vec3<f32>;\nvar _param155: vec2<f32>;\nvar _param156: vec3<f32>;\nvar _param157: f32;\nvar _param158: f32;\nvar _param159: vec3<f32>;","var _param160: vec3<f32>;\nvar _param161: vec3<f32>;\nvar _param162: f32;\nvar _param163: vec3<f32>;\nvar _param164: f32;\nvar _param165: bool;\nvar _param166: vec3<f32>;\nvar _param167: vec3<f32>;","var _param168: vec3<f32>;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local9: f32;\nvar _param169: vec3<f32>;\nvar _param170: f32;\nvar _param171: f32;\nvar _lampModelLight: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param172: vec3<f32>;\nvar _param173: f32;\nvar _param174: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local10: f32;\nvar _param175: f32;\nvar _param176: f32;\nvar _param177: f32;\nvar _param178: f32;\nvar _param179: f32;\nvar _param180: f32;\nvar _param181: f32;\nvar _param182: f32;\nvar _param183: f32;","var _param184: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param185: vec3<f32>;\nvar _param186: vec3<f32>;","var _param187: vec3<f32>;\nvar _param188: vec2<f32>;\nvar _param189: vec2<f32>;\nvar _signedForm: f32;\nvar _param190: vec3<f32>;\nvar _param191: vec3<f32>;\nvar _param192: vec3<f32>;\nvar _param193: vec3<f32>;\nvar _param194: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local11: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _param195: vec3<f32>;\nvar _param196: vec3<f32>;\nvar _param197: vec3<f32>;\nvar _param198: vec2<f32>;\nvar _param199: vec3<f32>;\nvar _param200: f32;\nvar _param201: f32;\nvar _param202: vec3<f32>;\nvar _param203: vec3<f32>;\nvar _param204: vec3<f32>;\nvar _param205: f32;\nvar _param206: vec3<f32>;\nvar _param207: f32;\nvar _param208: bool;\nvar _param209: vec3<f32>;\nvar _param210: vec3<f32>;","var _param211: vec3<f32>;\nvar _param212: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param213: vec3<f32>;\nvar _param214: vec3<f32>;\nvar _local12: vec3<f32>;","var _param215: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local13: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param216: vec3<f32>;\nvar _fxGlow: f32;\nvar _local14: f32;\nvar _param217: f32;","var _param218: vec2<f32>;\nvar _param219: vec3<f32>;","var _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param220: f32;\nvar _param221: f32;\nvar _param222: vec3<f32>;\nvar _param223: f32;\nvar _param224: vec3<f32>;\nvar _param225: f32;\nvar _glow: vec3<f32>;\nvar _param226: f32;\nvar _param227: f32;\nvar _param228: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local15: vec3<f32>;\nvar _param229: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param230: vec3<f32>;","var _param231: vec3<f32>;\nvar _param232: vec2<f32>;\nvar _param233: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param234: vec3<f32>;\nvar _param235: f32;","var _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param236: vec3<f32>;","var _param237: vec3<f32>;\nvar _param238: vec3<f32>;\nvar _param239: f32;\nvar _param240: f32;","var _param241: f32;","_sunFacing = smoothstep(0f, 0.02f, _surfaceNdl);\n_direct = ((_ndl * _sunShade) * _sunFacing);\nif _seesBehind {\n_glassGlow = (_glassGlow + ((_sunColor * max(-(_surfaceNdl), 0f)) * _sunShade));\n}\n_ambient = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_n[1u] * 0.5f) + 0.5f)));\n_param80 = _n;\n_param81 = vWorldPos_1;\nlet _e61 = gridIrradiance((&_param80), (&_param81));\n_irradiance = _e61;\nlet _e62 = _irradiance;\nlet _e63 = _ambient;\n_param82 = _surfaceN;\n_param83 = vWorldPos_1;\nlet _e64 = probeGridOutside((&_param82), (&_param83));\n_irradiance = mix(_e62, _e63, vec3(_e64));\n_ambient = mix(_ambient, _irradiance, vec3((unnamed_2.uProbeGridAmbient * unnamed_2.uEnvironmentEnabled)));\nif ((unnamed_1.uAmbientSH[6i][3u]) > 0.5f) {\n_param84 = _n;\nlet _e65 = ambientHarmonics((&_param84));\n_ambient = _e65;\n}\n_phi9 = LAYERED;","let _e66 = layered();\n_phi9 = _e66;","if _phi9 {\nlet _e67 = layeredAmbient();\n_ambient = (_ambient * _e67);\n}","_sunModelSpecular = vec3<f32>(0f, 0f, 0f);\nif _modelled {\n_param85 = unnamed_2.uDirectionalDir;\n_param86 = 0f;\n_param87 = 0f;\nmodelLight((&_param85), (&_param86), (&_param87));\n_sunModelFacing = select(_sunFacing, 1f, _modelledBehind);\n_param88 = _ambient;\nlet _e68 = modelAmbient((&_param88));\nlet _e69 = _sunColor;\nlet _e70 = mDiffuse;\n_param89 = _sunShade;\nlet _e71 = modelShade((&_param89));\n_lit = (_e68 + (((_e69 * _e70) * _e71) * _sunModelFacing));\nlet _e72 = modelSunSpecular();\n_sunModelSpecular = (((_e72 * _sunColor) * _sunShade) * _sunModelFacing);","} else {\n_lit = (_albedo * (_ambient + ((_sunColor * _direct) * (1f - _metal))));\n}\n_param90 = _n;\n_param91 = _albedo;\n_param92 = _metal;\nlet _e73 = modelBaked((&_param90), (&_param91), (&_param92));","_lit = (_lit + _e73);\n_halfway = normalize((unnamed_2.uDirectionalDir + normalize((unnamed_2.uCameraPos - vWorldPos_1))));\n_specColor = mix(vec3(surfaceSpecular), _albedo, vec3(_metal));\n_sunVoH = max(dot(normalize((unnamed_2.uCameraPos - vWorldPos_1)), _halfway), 0f);\n_param93 = _specColor;\n_param94 = _sunVoH;","_param95 = _metal;\nlet _e74 = highlightTint((&_param93), (&_param94), (&_param95));\n_sunSpec = _e74;\n_sunNdh = max(dot(_n, _halfway), 0f);\nlet _e75 = physicalSpecular();\nif _e75 {\nlet _e76 = _n;\nlet _e77 = unnamed_2.uCameraPos;\nlet _e78 = vWorldPos_1;\n_param96 = _sunNdh;\n_param97 = _ndl;\n_param98 = dot(_e76, normalize((_e77 - _e78)));","_param99 = _surfaceRoughness;\n_param100 = 0f;\n_param101 = 1f;\nlet _e79 = physicalLobe((&_param96), (&_param97), (&_param98), (&_param99), (&_param100), (&_param101));\n_local1 = _e79;\n} else {\n_param102 = _sunNdh;\n_param103 = _surfaceRoughness;\nlet _e80 = specularLobe((&_param102), (&_param103));\n_local1 = _e80;\n}\n_sunLobe = _local1;\n_sunHighlight = ((((_sunColor * _sunLobe) * _sunSpec) * _sunShade) * _sunFacing);\nif _modelled {\n_sunHighlight = _sunModelSpecular;\n}\n_lit = (_lit + (_sunHighlight * (1f - _metal)));\nlet _e81 = (vGrain_1 > 0f);\n_phi10 = _e81;\nif _e81 {\n_phi10 = (unnamed_1.uGrain > 0f);\n}\nif _phi10 {\n_param104 = (vWorldPos_1 * 26f);\nlet _e82 = grain((&_param104));\n_param105 = (vWorldPos_1 * 4.5f);\nlet _e83 = grain((&_param105));\n_grainMix = mix(_e82, _e83, 0.45f);\n_lit = (_lit * mix(1f, mix(0.94f, 1.06f, _grainMix), (unnamed_1.uGrain * vGrain_1)));\n}\n_polish = unnamed_1.uEnvironmentDials[1u];","_param106 = _polish;\nlet _e84 = reliefPolish((&_param106));\n_polish = _e84;","let _e85 = (unnamed_1.uEnvironmentDials[1u] > 0f);\n_phi11 = _e85;\nif !(_e85) {\n_phi11 = (unnamed_1.uMaterialFlags[1u] != 0i);","}\nlet _e86 = (_phi11 || _modelled);","_phi12 = _e86;\nif !(_e86) {\nlet _e87 = mirrored_2();\n_phi12 = _e87;\n}\nlet _e88 = _phi12;\n_phi13 = _e88;\nif !(_e88) {\nlet _e89 = reliefWaters();\n_phi13 = _e89;\n}\nlet _e90 = _phi13;\n_phi14 = _e90;\nif _e90 {\nlet _e91 = modelReflects();\n_phi14 = _e91;\n}\nif _phi14 {\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\nlet _e92 = _toEye;\nif _modelled {\n_param107 = _n;\nlet _e93 = modelReflectNormal((&_param107));\n_local2 = _e93;\n} else {\n_local2 = _n;","}\n_mirrored = reflect(-(_e92), _local2);\n_environment = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));\n_faceTexels = unnamed_2.uEnvironmentEdge;\n_swingRad = max(length(fwidth(_mirrored)), 0.000001f);\n_boxLod = max((_surfaceRoughness * unnamed_2.uEnvironmentMaxLod), log2(max(((_swingRad * _faceTexels) * 0.6366f), 1f)));\n_footprintRough = (0.5f * sqrt(min(_swingRad, 1f)));\n_lobeRough = min(1f, sqrt(((_surfaceRoughness * _surfaceRoughness) + (_footprintRough * _footprintRough))));\n_envLod = clamp(mix(_boxLod, (_lobeRough * unnamed_2.uEnvironmentMaxLod), unnamed_1.uEnvironmentDials[0u]), 0f, unnamed_2.uEnvironmentMaxLod);\n_param108 = _mirrored;\n_param109 = _envLod;\n_param110 = vWorldPos_1;\nlet _e94 = gridRadiance((&_param108), (&_param109), (&_param110));\n_room = _e94;","_environment = mix(_environment, _room, vec3(unnamed_2.uEnvironmentEnabled));\n_environment = (_environment * mix(1f, unnamed_1.uEnvironmentDials[2u], _metal));\nif (unnamed_1.uEnvironmentMixing[0u] != 0f) {\n_span = max((unnamed_1.uEnvironmentMixing[2u] - unnamed_1.uEnvironmentMixing[1u]), 0.0001f);\n_rough = clamp(((_surfaceRoughness - unnamed_1.uEnvironmentMixing[1u]) / _span), 0f, 1f);\n_environment = (_environment * (1f + (((unnamed_1.uEnvironmentMixing[0u] * _rough) * _rough) * (3f - (2f * _rough)))));\n}\n_facing = (1f - max(dot(_n, _toEye), 0f));\n_f0 = mix(0.04f, 1f, _metal);\n_fresnel = mix(_f0, 1f, ((((_facing * _facing) * _facing) * _facing) * _facing));\n_reflectAmount = max((_polish * (1f - _surfaceRoughness)), _metal);\n_ndv = (1f - _facing);\n_param111 = _ndv;\n_param112 = _surfaceRoughness;\nlet _e95 = envBrdfApprox((&_param111), (&_param112));\n_dfg = _e95;\n_param113 = _f0;\n_param114 = _dfg;\nlet _e96 = envSpecularEnergy((&_param113), (&_param114));\n_integrated = clamp((_e96 * max(_polish, _metal)), 0f, 1f);\n_weight = mix(clamp((_fresnel * _reflectAmount), 0f, 1f), _integrated, (unnamed_2.uEnvironmentEnabled * unnamed_1.uEnvironmentDials[0u]));\n_mirrorShare = 0f;","_param115 = _environment;\n_param116 = _weight;\n_param117 = _n;\n_param118 = _ndv;","_param119 = _surfaceRoughness;\n_param120 = _metal;\nlet _e97 = mirrorOver((&_param115), (&_param116), (&_param117), (&_param118), (&_param119), (&_param120));\n_environment = _param115;","_weight = _param116;\n_mirrorShare = _e97;","if _modelled {\n_param121 = _weight;\nlet _e98 = modelReflectance((&_param121));\n_weight = _e98;\n}\nif _modelled {\n_param122 = _environment;\nlet _e99 = modelEnvironment((&_param122));\n_environment = _e99;\n}\n_lit = mix(_lit, (_environment * mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal))), vec3(_weight));\n_reflectedTint = (mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal)) * _weight);\n_reflectedProbe = (_environment * _reflectedTint);\n_reflectedRoughness = _surfaceRoughness;\nif _modelled {\nlet _e100 = _sunColor;\nlet _e101 = _sunShade;\nlet _e102 = _sunFacing;\n_param123 = _ambient;\n_param124 = (_e100 * (_e101 * _e102));\nlet _e103 = modelOver((&_param123), (&_param124));\n_lit = (_lit + _e103);\n_param125 = _reflectedProbe;\n_param126 = _reflectedTint;\n_param127 = _reflectedRoughness;\nmodelReflected((&_param125), (&_param126), (&_param127));\n_reflectedProbe = _param125;","_reflectedTint = _param126;\n_reflectedRoughness = _param127;\n}","let _e104 = reflectionAir();\n_param128 = _reflectedProbe;\n_param129 = _reflectedTint;\n_param130 = _reflectedRoughness;\n_param131 = _ormOcclusion;\n_param132 = _e104;","reflectionSurfaceOut((&_param128), (&_param129), (&_param130), (&_param131), (&_param132));\nreturn;","_param133 = vWorldPos_1;","let _e105 = driftLightShare((&_param133));\n_driftShare = _e105;","if (unnamed_2.uClustered != 0i) {\nlet _e106 = vWorldPos_1;\n_clusterView = (unnamed_2.uView * vec4<f32>(_e106.x, _e106.y, _e106.z, 1f)).xyz;\n_clusterDepth = -(_clusterView[2u]);\n_clusterHalfH = (max(_clusterDepth, 0.0001f) * unnamed_2.uClusterFrustum[2u]);\n_clusterHalfW = (_clusterHalfH * unnamed_2.uClusterFrustum[3u]);\n_clusterTileX = clamp(i32(floor(((((_clusterView[0u] / _clusterHalfW) + 1f) * 0.5f) * 16f))), 0i, 15i);\n_clusterTileY = clamp(i32(floor(((((_clusterView[1u] / _clusterHalfH) + 1f) * 0.5f) * 9f))), 0i, 8i);\n_clusterSlice = 0i;\nif (_clusterDepth > unnamed_2.uClusterFrustum[0u]) {\n_clusterSlice = clamp(i32(floor(((log((_clusterDepth / unnamed_2.uClusterFrustum[0u])) / log((unnamed_2.uClusterFrustum[1u] / unnamed_2.uClusterFrustum[0u]))) * 24f))), 0i, 23i);\n}\n_clusterBaseTexel = (24576i + (((_clusterTileX + (_clusterTileY * 16i)) + ((_clusterSlice * 16i) * 9i)) * 64i));\n_param134 = _clusterBaseTexel;\nlet _e107 = clusterTexel((&_param134));\n_clusterLights = bitcast<i32>(_e107.x);\n_clusteredArm = true;\n}","_fixtureProfiles = (unnamed_2.uFixtureShape[0u] > 1f);\nlet _e108 = (unnamed_2.uFixtureShape[1u] > 1f);\n_phi15 = _e108;\nif !(_e108) {\n_phi15 = (unnamed_2.uFixtureShape[2u] > 0f);\n}\n_fixtureShapes = _phi15;","if _clusteredArm {\nif (_slot >= _clusterLights) {\nbreak;\n}\nlet _e109 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi16 = _e109;\nif _e109 {\n_phi16 = (f32(_slot) >= unnamed_1.uCutout[2u]);\n}\nif _phi16 {\nbreak;\n}\nif ((_slot & 7i) == 0i) {\n_param135 = ((_clusterBaseTexel + 1i) + (_slot >> bitcast<u32>(3i)));\nlet _e110 = clusterTexel((&_param135));\n_packedIndices = _e110;\n}\n_component = ((_slot & 7i) >> bitcast<u32>(1i));\nif (_component == 0i) {\n_local3 = _packedIndices[0u];\n} else {\nif (_component == 1i) {\n_local4 = _packedIndices[1u];\n} else {\nif (_component == 2i) {\n_local5 = _packedIndices[2u];\n} else {\n_local5 = _packedIndices[3u];\n}\n_local4 = _local5;\n}\n_local3 = _local4;\n}\n_pair = _local3;\nif ((_slot & 1i) == 0i) {\n_local6 = (_pair & 65535u);\n} else {\n_local6 = (_pair >> bitcast<u32>(16u));\n}\n_i = bitcast<i32>(_local6);\n_record = (_i * 6i);\n_param136 = _record;\nlet _e111 = clusterTexel((&_param136));\n_rec0_ = _e111;","_lightPos = vec3<f32>(bitcast<f32>(_rec0_[0u]), bitcast<f32>(_rec0_[1u]), bitcast<f32>(_rec0_[2u]));\n_lightRadius = bitcast<f32>(_rec0_[3u]);","if (length((_lightPos - vWorldPos_1)) >= _lightRadius) {\ncontinue;\n}\n_param137 = (_record + 1i);\nlet _e112 = clusterTexel((&_param137));\n_rec1_ = _e112;\n_lightColor = vec3<f32>(bitcast<f32>(_rec1_[0u]), bitcast<f32>(_rec1_[1u]), bitcast<f32>(_rec1_[2u]));\n_sizeAndWeight = unpack2x16float(_rec1_[3u]);\n_lightSourceRadius = abs(_sizeAndWeight[0u]);\n_lightWeight = _sizeAndWeight[1u];\n_shadowSlot = -1i;\n_lightDir = vec3<f32>(0f, 0f, 0f);\n_lightCone = vec2<f32>(-1f, -2f);","if (unnamed_2.uClustered == 2i) {\nif ((_rec1_[3u] & 32768u) != 0u) {\n_param138 = (_record + 2i);","let _e113 = clusterTexel((&_param138));\n_rec2_ = _e113;\n_param139 = (_record + 3i);\nlet _e114 = clusterTexel((&_param139));\n_rec3_ = _e114;","_param140 = (_record + 4i);\nlet _e115 = clusterTexel((&_param140));","_rec4_ = _e115;\n_param141 = (_record + 5i);\nlet _e116 = clusterTexel((&_param141));\n_rec5_ = _e116;\nif _clusteredArea {\n_local7 = -1i;\n} else {\n_local7 = i32(bitcast<f32>(_rec2_[0u]));\n}\n_shadowSlot = _local7;\n_areaTwoSided = bitcast<f32>(_rec2_[0u]);\n_lightDir = vec3<f32>(bitcast<f32>(_rec2_[1u]), bitcast<f32>(_rec2_[2u]), bitcast<f32>(_rec2_[3u]));\n_lightCone = vec2<f32>(bitcast<f32>(_rec3_[0u]), bitcast<f32>(_rec3_[1u]));\n_iesProfile = bitcast<f32>(_rec3_[2u]);\n_cookie = bitcast<f32>(_rec3_[3u]);\n_iesAxis = vec3<f32>(bitcast<f32>(_rec4_[0u]), bitcast<f32>(_rec4_[1u]), bitcast<f32>(_rec4_[2u]));\n_lightChannels = bitcast<f32>(_rec4_[3u]);\n_lightExponent = bitcast<f32>(_rec5_[0u]);\n_areaDoors = vec2<f32>(bitcast<f32>(_rec5_[1u]), bitcast<f32>(_rec5_[2u]));\n}\n}","} else {\n_i = _slot;\nif ((_i >= unnamed_2.uLightCount) || (_i >= 16i)) {\nbreak;\n}\nlet _e117 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi17 = _e117;\nif _e117 {\n_phi17 = (f32(_i) >= unnamed_1.uCutout[2u]);\n}\nif _phi17 {\nbreak;\n}\n_lightPos = unnamed_2.uLightPos[_i];\n_lightRadius = (unnamed_2.uLightRadius[_i][0u]);","if _clusteredArea {\n_seenCentre = _lightPos;\n_seenHalf = _lightCone;\n_param142 = _seenCentre;\n_param143 = _lightDir;\n_param144 = _iesAxis;\n_param145 = _seenHalf;\n_param146 = _areaDoors;\nlet _e118 = areaBarnDoors((&_param142), (&_param143), (&_param144), (&_param145), (&_param146));\n_seenCentre = _param142;\n_seenHalf = _param145;\nif !(_e118) {\ncontinue;\n}\n_param147 = _n;\n_param148 = _seenCentre;\n_param149 = _lightDir;\n_param150 = _iesAxis;\n_param151 = _seenHalf;\nlet _e119 = areaSignedForm((&_param147), (&_param148), (&_param149), (&_param150), (&_param151));\n_areaForm = _e119;\n_areaWindow = clamp((1f - pow((length((_lightPos - vWorldPos_1)) / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_areaForm = mix(max(0f, _areaForm), abs(_areaForm), _areaTwoSided);\nif (_areaForm > 0f) {\nlet _e120 = _lightColor;\nlet _e121 = _areaWindow;\nlet _e122 = _areaWindow;\n_param152 = _seenCentre;\n_param153 = _lightDir;","_param154 = _iesAxis;\n_param155 = _seenHalf;\n_param156 = (_e120 * (_e121 * _e122));\n_param157 = _areaForm;","_param158 = 1f;\n_param159 = vec3<f32>(1f, 1f, 1f);\n_param160 = _n;\n_param161 = _albedo;\n_param162 = _metal;\n_param163 = _specColor;\n_param164 = _surfaceRoughness;\n_param165 = _modelled;\n_param166 = _lampOpen;\n_param167 = _lampShadowed;\nareaLightAdd((&_param152), (&_param153), (&_param154), (&_param155), (&_param156), (&_param157), (&_param158), (&_param159), (&_param160), (&_param161), (&_param162), (&_param163), (&_param164), (&_param165), (&_param166), (&_param167));\n_lampOpen = _param166;\n_lampShadowed = _param167;\n}\ncontinue;\n}","_param168 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e123 = reliefLampShade((&_param168));\n_shaded = (_shaded * _e123);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e124 = (_lightExponent > 0f);\n_phi18 = _e124;\nif !(_e124) {\n_phi18 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi18 {\n_local9 = _falloff;\n} else {\n_local9 = (_falloff * _falloff);\n}\n_shape = ((_local9 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param169 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param170 = _lightSourceRadius;\n_param171 = _dist;\nmodelLight((&_param169), (&_param170), (&_param171));","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e125 = _toEyeLamp;\nlet _e126 = _lampHalfway;","_param172 = _specColor;\n_param173 = max(dot(_e125, _e126), 0f);\n_param174 = _metal;\nlet _e127 = highlightTint((&_param172), (&_param173), (&_param174));\n_lampSpec = _e127;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e128 = physicalSpecular();\nif _e128 {\nlet _e129 = _n;\nlet _e130 = _toEyeLamp;\n_param175 = _lampNdh;\n_param176 = _ndl1;\n_param177 = dot(_e129, _e130);\n_param178 = _surfaceRoughness;\n_param179 = _lightSourceRadius;\n_param180 = _dist;\nlet _e131 = physicalLobe((&_param175), (&_param176), (&_param177), (&_param178), (&_param179), (&_param180));\n_local10 = _e131;\n} else {\n_param181 = _lampNdh;\n_param182 = _surfaceRoughness;\n_param183 = _lightSourceRadius;\n_param184 = _dist;\nlet _e132 = sphereLobe((&_param181), (&_param182), (&_param183), (&_param184));","_local10 = _e132;\n}\n_lampLobe = _local10;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e133 = _a;\n_param185 = _seenCentre1;\n_param186 = _right;\n_param187 = _up;\n_param188 = _seenHalf1;\n_param189 = unnamed_2.uAreaLightSize[_e133].zw;\nlet _e134 = areaBarnDoors((&_param185), (&_param186), (&_param187), (&_param188), (&_param189));\n_seenCentre1 = _param185;\n_seenHalf1 = _param188;\nif !(_e134) {\ncontinue;\n}\n_param190 = _n;\n_param191 = _seenCentre1;\n_param192 = _right;\n_param193 = _up;\n_param194 = _seenHalf1;\nlet _e135 = areaSignedForm((&_param190), (&_param191), (&_param192), (&_param193), (&_param194));\n_signedForm = _e135;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local11 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local11 = 0f;\n}\n_backForm = _local11;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e136 = _a;\n_param195 = _seenCentre1;\n_param196 = _right;\n_param197 = _up;\n_param198 = _seenHalf1;\n_param199 = unnamed_2.uAreaLightColor[_e136];\n_param200 = _form;\n_param201 = _areaOccl;\n_param202 = _areaGlass;\n_param203 = _n;\n_param204 = _albedo;\n_param205 = _metal;\n_param206 = _specColor;","_param207 = _surfaceRoughness;","_param208 = _modelled;\n_param209 = _lampOpen;\n_param210 = _lampShadowed;","areaLightAdd((&_param195), (&_param196), (&_param197), (&_param198), (&_param199), (&_param200), (&_param201), (&_param202), (&_param203), (&_param204), (&_param205), (&_param206), (&_param207), (&_param208), (&_param209), (&_param210));\n_lampOpen = _param209;\n_lampShadowed = _param210;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e137 = _n;\n_param211 = vWorldPos_1;\n_param212 = -(_e137);\nlet _e138 = driftLightIrradiance((&_param211), (&_param212));\n_glassGlow = (_glassGlow + (_e138 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param213 = vWorldPos_1;\n_param214 = _n;\nlet _e139 = driftLightIrradiance((&_param213), (&_param214));","_driftField = _e139;\nif _modelled {\n_param215 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e140 = modelIrradiance((&_param215));\n_local12 = _e140;\n} else {\n_local12 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local12);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local13 = _albedo;\n} else {\n_local13 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local13;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param216 = _surfaceAt;\nlet _e141 = emissiveTexel((&_param216));\n_emissiveMapped = (_e141 * unnamed_1.uEmissiveScale);","let _e142 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e142);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param217 = _surfaceAt[2u];\nlet _e143 = fxEmission((&_param217));\n_local14 = _e143;\n} else {\n_local14 = 1f;\n}\n_fxGlow = _local14;","_param218 = _surfaceAt.xy;","_param219 = _n;\nlet _e144 = overlayGlow((&_param218), (&_param219));\n_lit = (_lit + _e144);","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param220 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param221 = vWorldPos_1[1u];\nlet _e145 = mediumFog((&_param220), (&_param221));\n_fog = _e145;\n}\nlet _e146 = modelDiffuseAlone();","if _e146 {\n_param222 = (_diffuseAlone * _ormOcclusion);\n_param223 = _fog;\nlet _e147 = modelDiffuseOut((&_param222), (&_param223));\n_param224 = _e147;\n_param225 = 65504f;\nlet _e148 = heldLight((&_param224), (&_param225));\nlet _e149 = skinProfileCode();\noutColor = vec4<f32>(_e148.x, _e148.y, _e148.z, _e149);","let _e150 = vWorldPos_1;","let _e151 = unnamed_2.uCameraPos;","_param226 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param227 = vWorldPos_1[1u];\n_param228 = normalize((_e150 - _e151));\nlet _e152 = mediumGlow((&_param226), (&_param227), (&_param228));\n_glow = _e152;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local15 = (_lit * (1f - _fog));\n} else {\nlet _e153 = _lit;\nlet _e154 = mediumColor();\n_local15 = (mix(_e153, _e154, vec3(_fog)) + _glow);\n}\n_param229 = _local15;\nlet _e155 = applyOutputTransform((&_param229));\n_shaded1 = _e155;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e156 = (unnamed_1.uLightingEnabled == 0i);\n_phi19 = _e156;\nif _e156 {\n_phi19 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi19 {\n_param230 = _refractN;\n_param231 = _surfaceAt;\n_param232 = _frameAt;\n_param233 = _frameTangents;\nlet _e157 = normalMapped((&_param230), (&_param231), (&_param232), (&_param233));\n_refractN = _e157;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e158 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e158[0].xyz, _e158[1].xyz, _e158[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param234 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;","_param235 = 65504f;\nlet _e159 = heldLight((&_param234), (&_param235));\n_behind = _e159;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e160 = _shaded1;\nlet _e161 = _seen;\nlet _e162 = unnamed_1.uGlassTint;\nlet _e163 = _glassTransmission;\nlet _e164 = _fresnel1;","_param236 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e165 = applyOutputTransform((&_param236));\n_shaded1 = (mix(_e160, (_e161 * _e162.xyz), vec3((_e163 * (1f - _e164)))) + _e165);","} else {\n_shaded1 = _seen;\n}\n}","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e166 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e166.x, _e166.y, _e166.z, (_alpha * _w));","_param237 = _reflectedProbe;\n_param238 = _reflectedTint;","_param239 = _reflectedRoughness;\n_param240 = _ormOcclusion;\n_param241 = _fog;\nreflectionSurfaceOut((&_param237), (&_param238), (&_param239), (&_param240), (&_param241));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e167 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e167.x, _e167.y, _e167.z, 1f);\nreturn;\n}\nlet _e168 = _shaded1;\noutColor = vec4<f32>(_e168.x, _e168.y, _e168.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(46) \nvar uClusterTable_t: texture_2d<u32>;\n@group(0) @binding(51) \nvar uPointGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(52) \nvar uShared_tint_s: sampler;\n@group(0) @binding(50) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(44) \nvar uEnvironment_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uEnvironment_s: sampler;\n@group(0) @binding(54) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(55) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(53) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(56) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(57) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(48) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(49) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","var _shadowRead: i32;\nvar _layer: i32;\nvar _local10: i32;\nvar _staticGlass: vec3<f32>;\nvar _liveGlass: vec3<f32>;\nvar _param168: f32;\nvar _param169: vec3<f32>;\nvar _param170: f32;\nvar _param171: f32;\nvar _param172: f32;\nvar _param173: f32;\nvar _param174: vec3<f32>;\nvar _param175: f32;\nvar _param176: f32;\nvar _param177: f32;\nvar _liveOccl: f32;\nvar _liveWeight: f32;\nvar _liveLayer: i32;\nvar _local11: i32;\nvar _param178: f32;\nvar _param179: vec3<f32>;\nvar _param180: f32;\nvar _param181: f32;\nvar _param182: f32;\nvar _param183: f32;","var _param184: vec3<f32>;\nvar _param185: f32;\nvar _param186: f32;\nvar _param187: f32;\nvar _lampGlass: vec3<f32>;\nvar _shaded: f32;","var _param188: vec3<f32>;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local12: f32;\nvar _param189: vec3<f32>;\nvar _param190: f32;\nvar _param191: f32;\nvar _lampModelLight: vec3<f32>;\nvar _param192: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param193: vec3<f32>;\nvar _param194: f32;","var _param195: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local13: f32;","var _param196: f32;\nvar _param197: f32;\nvar _param198: f32;\nvar _param199: f32;\nvar _param200: f32;\nvar _param201: f32;\nvar _param202: f32;\nvar _param203: f32;\nvar _param204: f32;\nvar _param205: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param206: vec3<f32>;\nvar _param207: vec3<f32>;\nvar _param208: vec3<f32>;\nvar _param209: vec2<f32>;\nvar _param210: vec2<f32>;\nvar _signedForm: f32;\nvar _param211: vec3<f32>;\nvar _param212: vec3<f32>;\nvar _param213: vec3<f32>;\nvar _param214: vec3<f32>;\nvar _param215: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local14: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _areaCentreVec: vec3<f32>;\nvar _areaCentreDist: f32;\nvar _areaCentreNdl: f32;\nvar _local15: f32;\nvar _areaGrazing: f32;\nvar _areaNormalOffset: f32;\nvar _areaShadowFrom: vec3<f32>;\nvar _areaLayer: i32;\nvar _param216: f32;\nvar _param217: vec3<f32>;\nvar _param218: f32;\nvar _param219: f32;\nvar _param220: vec3<f32>;\nvar _param221: vec3<f32>;\nvar _param222: vec2<f32>;\nvar _param223: f32;\nvar _param224: vec3<f32>;\nvar _param225: f32;\nvar _param226: f32;\nvar _param227: vec3<f32>;\nvar _param228: vec3<f32>;\nvar _param229: vec2<f32>;\nvar _areaLiveLayer: i32;\nvar _param230: f32;\nvar _param231: vec3<f32>;\nvar _param232: f32;\nvar _param233: f32;\nvar _param234: vec3<f32>;\nvar _param235: vec3<f32>;\nvar _param236: vec2<f32>;\nvar _param237: f32;\nvar _param238: vec3<f32>;\nvar _param239: f32;\nvar _param240: f32;","var _param241: vec3<f32>;\nvar _param242: vec3<f32>;\nvar _param243: vec2<f32>;\nvar _param244: vec3<f32>;\nvar _param245: vec3<f32>;\nvar _param246: vec3<f32>;\nvar _param247: vec2<f32>;\nvar _param248: vec3<f32>;\nvar _param249: f32;\nvar _param250: f32;\nvar _param251: vec3<f32>;\nvar _param252: vec3<f32>;","var _param253: vec3<f32>;\nvar _param254: f32;\nvar _param255: vec3<f32>;\nvar _param256: f32;\nvar _param257: bool;\nvar _param258: vec3<f32>;\nvar _param259: vec3<f32>;","var _param260: vec3<f32>;\nvar _param261: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param262: vec3<f32>;\nvar _param263: vec3<f32>;\nvar _local16: vec3<f32>;\nvar _param264: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local17: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param265: vec3<f32>;\nvar _fxGlow: f32;\nvar _local18: f32;\nvar _param266: f32;","var _param267: vec2<f32>;\nvar _param268: vec3<f32>;","var _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param269: f32;\nvar _param270: f32;\nvar _param271: vec3<f32>;\nvar _param272: f32;\nvar _param273: vec3<f32>;\nvar _param274: f32;\nvar _glow: vec3<f32>;\nvar _param275: f32;\nvar _param276: f32;\nvar _param277: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local19: vec3<f32>;\nvar _param278: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param279: vec3<f32>;\nvar _param280: vec3<f32>;\nvar _param281: vec2<f32>;\nvar _param282: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param283: vec3<f32>;\nvar _param284: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param285: vec3<f32>;","var _param286: vec3<f32>;\nvar _param287: vec3<f32>;\nvar _param288: f32;\nvar _param289: f32;\nvar _param290: f32;","if (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif ((unnamed_2.uLightFalloff & 1i) == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local8 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local8 = 0f;\n}\n_backNdl = _local8;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_lampsLit = (_lampsLit + 1i);\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_grazing = (1f - _ndl1);\n_normalOffset = ((((0.06f + (_dist * 0.05f)) * _grazing) * _grazing) + 0.02f);\nlet _e123 = vWorldPos_1;\nif ((_thin > 0f) && (_ndl1 <= 0f)) {\n_local9 = -(_n);\n} else {\n_local9 = _n;\n}\n_receiverPoint = (_e123 + (_local9 * _normalOffset));","if ((_layer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e124 = _receiverPoint;\nlet _e125 = unnamed_2.uPointShadowProjection[_shadowRead];","let _e126 = _shadowRead;","let _e127 = _shadowRead;\nlet _e128 = _shadowRead;\n_param168 = f32(_layer);\n_param169 = (_e124 - _e125.xyz);\n_param170 = (unnamed_2.uPointShadowProjection[_e126][3u]);","_param171 = (unnamed_2.uPointShadowNear[_e127][0u]);","_param172 = (unnamed_2.uPointShadowSize[_e128][0u]);\nlet _e129 = pointGlassTint((&_param168), (&_param169), (&_param170), (&_param171), (&_param172));\n_staticGlass = _e129;\nlet _e130 = _receiverPoint;\nlet _e131 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e132 = _shadowRead;\nlet _e133 = _shadowRead;\nlet _e134 = _shadowRead;\n_param173 = f32(_layer);\n_param174 = (_e130 - _e131.xyz);\n_param175 = (unnamed_2.uPointShadowProjection[_e132][3u]);\n_param176 = (unnamed_2.uPointShadowNear[_e133][0u]);\n_param177 = (unnamed_2.uPointShadowSize[_e134][0u]);\nlet _e135 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param173), (&_param174), (&_param175), (&_param176), (&_param177));\n_occl = mix(1f, _e135, (unnamed_2.uPointShadowWeight[_shadowRead][0u]));\n}\n_liveOccl = 1f;\n_liveWeight = 0f;\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local11 = (unnamed_2.uLivePointShadowLayer[_shadowRead][0u]);\n} else {\n_local11 = -1i;\n}\n_liveLayer = _local11;\nif ((_liveLayer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e136 = _receiverPoint;\nlet _e137 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e138 = _shadowRead;\nlet _e139 = _shadowRead;\nlet _e140 = _shadowRead;\n_param178 = f32(_liveLayer);\n_param179 = (_e136 - _e137.xyz);\n_param180 = (unnamed_2.uLivePointShadowProjection[_e138][3u]);\n_param181 = (unnamed_2.uLivePointShadowNear[_e139][0u]);\n_param182 = (unnamed_2.uLivePointShadowSize[_e140][0u]);\nlet _e141 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param178), (&_param179), (&_param180), (&_param181), (&_param182));\n_liveOccl = _e141;\n_liveWeight = (unnamed_2.uLivePointShadowWeight[_shadowRead][0u]);\nlet _e142 = _receiverPoint;\nlet _e143 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e144 = _shadowRead;\nlet _e145 = _shadowRead;\nlet _e146 = _shadowRead;\n_param183 = f32(_liveLayer);\n_param184 = (_e142 - _e143.xyz);\n_param185 = (unnamed_2.uLivePointShadowProjection[_e144][3u]);\n_param186 = (unnamed_2.uLivePointShadowNear[_e145][0u]);","_param187 = (unnamed_2.uLivePointShadowSize[_e146][0u]);\nlet _e147 = pointGlassTint((&_param183), (&_param184), (&_param185), (&_param186), (&_param187));\n_liveGlass = _e147;\n}\n_occl = (_occl * mix(1f, _liveOccl, _liveWeight));\n_lampGlass = (mix(vec3<f32>(1f, 1f, 1f), _staticGlass, vec3((unnamed_2.uPointShadowWeight[_shadowRead][0u]))) * mix(vec3<f32>(1f, 1f, 1f), _liveGlass, vec3(_liveWeight)));\n_shaded = mix(1f, _occl, _shadowWeight);","_param188 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e148 = reliefLampShade((&_param188));","_shaded = (_shaded * _e148);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e149 = (_lightExponent > 0f);\n_phi18 = _e149;\nif !(_e149) {\n_phi18 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi18 {\n_local12 = _falloff;\n} else {\n_local12 = (_falloff * _falloff);\n}\n_shape = ((_local12 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param189 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param190 = _lightSourceRadius;\n_param191 = _dist;\nmodelLight((&_param189), (&_param190), (&_param191));","_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e150 = mDiffuse;\n_param192 = _shaded;\nlet _e151 = modelShade((&_param192));\n_lampShadowed = (_lampShadowed + ((((_e150 * _e151) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e152 = _toEyeLamp;\nlet _e153 = _lampHalfway;\n_param193 = _specColor;\n_param194 = max(dot(_e152, _e153), 0f);\n_param195 = _metal;\nlet _e154 = highlightTint((&_param193), (&_param194), (&_param195));\n_lampSpec = _e154;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e155 = physicalSpecular();\nif _e155 {\nlet _e156 = _n;\nlet _e157 = _toEyeLamp;\n_param196 = _lampNdh;\n_param197 = _ndl1;\n_param198 = dot(_e156, _e157);\n_param199 = _surfaceRoughness;\n_param200 = _lightSourceRadius;\n_param201 = _dist;\nlet _e158 = physicalLobe((&_param196), (&_param197), (&_param198), (&_param199), (&_param200), (&_param201));\n_local13 = _e158;\n} else {\n_param202 = _lampNdh;\n_param203 = _surfaceRoughness;","_param204 = _lightSourceRadius;\n_param205 = _dist;\nlet _e159 = sphereLobe((&_param202), (&_param203), (&_param204), (&_param205));\n_local13 = _e159;\n}\n_lampLobe = _local13;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e160 = _a;\n_param206 = _seenCentre1;\n_param207 = _right;\n_param208 = _up;\n_param209 = _seenHalf1;\n_param210 = unnamed_2.uAreaLightSize[_e160].zw;","let _e161 = areaBarnDoors((&_param206), (&_param207), (&_param208), (&_param209), (&_param210));","_seenCentre1 = _param206;\n_seenHalf1 = _param209;","if !(_e161) {\ncontinue;\n}\n_param211 = _n;\n_param212 = _seenCentre1;\n_param213 = _right;\n_param214 = _up;\n_param215 = _seenHalf1;\nlet _e162 = areaSignedForm((&_param211), (&_param212), (&_param213), (&_param214), (&_param215));","_signedForm = _e162;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local14 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local14 = 0f;\n}\n_backForm = _local14;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_areaCentreVec = (_centre - vWorldPos_1);\n_areaCentreDist = length(_areaCentreVec);","_local15 = max(dot(_n, (_areaCentreVec / vec3(_areaCentreDist))), 0f);\n} else {\n_local15 = 0f;\n}\n_areaCentreNdl = _local15;\n_areaGrazing = (1f - _areaCentreNdl);\n_areaNormalOffset = ((((0.06f + (_areaCentreDist * 0.05f)) * _areaGrazing) * _areaGrazing) + 0.02f);\n_areaShadowFrom = ((vWorldPos_1 + (_n * _areaNormalOffset)) - _centre);\n_areaLayer = (unnamed_2.uAreaShadowLayer[_a][0u]);\nif (_areaLayer >= 0i) {\nlet _e163 = _a;\nlet _e164 = _a;\n_param216 = f32(_areaLayer);\n_param217 = _areaShadowFrom;\n_param218 = (unnamed_2.uAreaShadowFar[_e163][0u]);\n_param219 = (unnamed_2.uAreaShadowNear[_e164][0u]);\n_param220 = _right;","_param221 = _up;\n_param222 = _halfSize;\nlet _e165 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param216), (&_param217), (&_param218), (&_param219), (&_param220), (&_param221), (&_param222));\n_areaOccl = mix(1f, _e165, (unnamed_2.uAreaShadowWeight[_a][0u]));\nlet _e166 = _a;\nlet _e167 = _a;\n_param223 = f32(_areaLayer);\n_param224 = _areaShadowFrom;\n_param225 = (unnamed_2.uAreaShadowFar[_e166][0u]);\n_param226 = (unnamed_2.uAreaShadowNear[_e167][0u]);\n_param227 = _right;\n_param228 = _up;\n_param229 = _halfSize;\nlet _e168 = areaGlassTint((&_param223), (&_param224), (&_param225), (&_param226), (&_param227), (&_param228), (&_param229));\n_areaGlass = mix(vec3<f32>(1f, 1f, 1f), _e168, vec3((unnamed_2.uAreaShadowWeight[_a][0u])));\n}\n_areaLiveLayer = (unnamed_2.uLiveAreaShadowLayer[_a][0u]);\nif (_areaLiveLayer >= 0i) {\nlet _e169 = _a;\nlet _e170 = _a;\n_param230 = f32(_areaLiveLayer);\n_param231 = _areaShadowFrom;\n_param232 = (unnamed_2.uLiveAreaShadowFar[_e169][0u]);\n_param233 = (unnamed_2.uLiveAreaShadowNear[_e170][0u]);\n_param234 = _right;\n_param235 = _up;\n_param236 = _halfSize;\nlet _e171 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param230), (&_param231), (&_param232), (&_param233), (&_param234), (&_param235), (&_param236));\n_areaOccl = (_areaOccl * mix(1f, _e171, (unnamed_2.uLiveAreaShadowWeight[_a][0u])));\nlet _e172 = _a;\nlet _e173 = _a;\n_param237 = f32(_areaLiveLayer);","_param238 = _areaShadowFrom;\n_param239 = (unnamed_2.uLiveAreaShadowFar[_e172][0u]);\n_param240 = (unnamed_2.uLiveAreaShadowNear[_e173][0u]);\n_param241 = _right;\n_param242 = _up;\n_param243 = _halfSize;\nlet _e174 = areaGlassTint((&_param237), (&_param238), (&_param239), (&_param240), (&_param241), (&_param242), (&_param243));\n_areaGlass = (_areaGlass * mix(vec3<f32>(1f, 1f, 1f), _e174, vec3((unnamed_2.uLiveAreaShadowWeight[_a][0u]))));\n}\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e175 = _a;\n_param244 = _seenCentre1;\n_param245 = _right;\n_param246 = _up;\n_param247 = _seenHalf1;\n_param248 = unnamed_2.uAreaLightColor[_e175];\n_param249 = _form;\n_param250 = _areaOccl;\n_param251 = _areaGlass;\n_param252 = _n;\n_param253 = _albedo;\n_param254 = _metal;\n_param255 = _specColor;\n_param256 = _surfaceRoughness;\n_param257 = _modelled;\n_param258 = _lampOpen;\n_param259 = _lampShadowed;\nareaLightAdd((&_param244), (&_param245), (&_param246), (&_param247), (&_param248), (&_param249), (&_param250), (&_param251), (&_param252), (&_param253), (&_param254), (&_param255), (&_param256), (&_param257), (&_param258), (&_param259));\n_lampOpen = _param258;\n_lampShadowed = _param259;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e176 = _n;\n_param260 = vWorldPos_1;\n_param261 = -(_e176);","let _e177 = driftLightIrradiance((&_param260), (&_param261));","_glassGlow = (_glassGlow + (_e177 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param262 = vWorldPos_1;\n_param263 = _n;\nlet _e178 = driftLightIrradiance((&_param262), (&_param263));\n_driftField = _e178;\nif _modelled {\n_param264 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e179 = modelIrradiance((&_param264));\n_local16 = _e179;\n} else {\n_local16 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local16);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local17 = _albedo;\n} else {\n_local17 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local17;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param265 = _surfaceAt;\nlet _e180 = emissiveTexel((&_param265));\n_emissiveMapped = (_e180 * unnamed_1.uEmissiveScale);","let _e181 = emissiveMask();","_emissiveMapped = (_emissiveMapped * _e181);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param266 = _surfaceAt[2u];\nlet _e182 = fxEmission((&_param266));\n_local18 = _e182;\n} else {\n_local18 = 1f;\n}\n_fxGlow = _local18;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param267 = _surfaceAt.xy;\n_param268 = _n;\nlet _e183 = overlayGlow((&_param267), (&_param268));\n_lit = (_lit + _e183);","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param269 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param270 = vWorldPos_1[1u];\nlet _e184 = mediumFog((&_param269), (&_param270));\n_fog = _e184;\n}\nlet _e185 = modelDiffuseAlone();\nif _e185 {\n_param271 = (_diffuseAlone * _ormOcclusion);\n_param272 = _fog;\nlet _e186 = modelDiffuseOut((&_param271), (&_param272));\n_param273 = _e186;\n_param274 = 65504f;\nlet _e187 = heldLight((&_param273), (&_param274));\nlet _e188 = skinProfileCode();\noutColor = vec4<f32>(_e187.x, _e187.y, _e187.z, _e188);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e189 = vWorldPos_1;\nlet _e190 = unnamed_2.uCameraPos;\n_param275 = distance(vWorldPos_1, unnamed_2.uCameraPos);","_param276 = vWorldPos_1[1u];\n_param277 = normalize((_e189 - _e190));\nlet _e191 = mediumGlow((&_param275), (&_param276), (&_param277));\n_glow = _e191;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local19 = (_lit * (1f - _fog));\n} else {\nlet _e192 = _lit;\nlet _e193 = mediumColor();\n_local19 = (mix(_e192, _e193, vec3(_fog)) + _glow);\n}\n_param278 = _local19;\nlet _e194 = applyOutputTransform((&_param278));\n_shaded1 = _e194;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e195 = (unnamed_1.uLightingEnabled == 0i);\n_phi19 = _e195;\nif _e195 {\n_phi19 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi19 {\n_param279 = _refractN;\n_param280 = _surfaceAt;\n_param281 = _frameAt;\n_param282 = _frameTangents;\nlet _e196 = normalMapped((&_param279), (&_param280), (&_param281), (&_param282));\n_refractN = _e196;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e197 = unnamed_2.uView;","_seenN = (mat3x3<f32>(_e197[0].xyz, _e197[1].xyz, _e197[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param283 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param284 = 65504f;\nlet _e198 = heldLight((&_param283), (&_param284));\n_behind = _e198;","_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e199 = _shaded1;\nlet _e200 = _seen;\nlet _e201 = unnamed_1.uGlassTint;\nlet _e202 = _glassTransmission;\nlet _e203 = _fresnel1;\n_param285 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e204 = applyOutputTransform((&_param285));\n_shaded1 = (mix(_e199, (_e200 * _e201.xyz), vec3((_e202 * (1f - _e203)))) + _e204);\n} else {\n_shaded1 = _seen;\n}\n}","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e205 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e205.x, _e205.y, _e205.z, (_alpha * _w));\nreturn;\n}","_param286 = _reflectedProbe;\n_param287 = _reflectedTint;\n_param288 = _reflectedRoughness;\n_param289 = _ormOcclusion;\n_param290 = _fog;\nreflectionSurfaceOut((&_param286), (&_param287), (&_param288), (&_param289), (&_param290));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e206 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e206.x, _e206.y, _e206.z, 1f);\nreturn;\n}\nlet _e207 = _shaded1;","outColor = vec4<f32>(_e207.x, _e207.y, _e207.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uSunLayers: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(50) \nvar uClusterTable_t: texture_2d<u32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(44) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uSunGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_tint_s: sampler;\n@group(0) @binding(48) \nvar uEnvironment_t: texture_2d_array<f32>;\n@group(0) @binding(49) \nvar uEnvironment_s: sampler;\n@group(0) @binding(54) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(55) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(53) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(56) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(57) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(51) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(52) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","var _param83: vec3<f32>;\nvar _param84: vec3<f32>;\nvar _param85: vec3<f32>;\nvar _param86: vec3<f32>;\nvar _param87: vec3<f32>;\nvar _sunModelSpecular: vec3<f32>;\nvar _param88: vec3<f32>;\nvar _param89: f32;\nvar _param90: f32;\nvar _sunModelFacing: f32;\nvar _param91: vec3<f32>;\nvar _param92: f32;\nvar _param93: vec3<f32>;\nvar _param94: vec3<f32>;","var _param95: f32;","var _halfway: vec3<f32>;\nvar _specColor: vec3<f32>;\nvar _sunVoH: f32;\nvar _sunSpec: vec3<f32>;\nvar _param96: vec3<f32>;\nvar _param97: f32;\nvar _param98: f32;\nvar _sunNdh: f32;\nvar _sunLobe: f32;\nvar _local1: f32;\nvar _param99: f32;\nvar _param100: f32;\nvar _param101: f32;\nvar _param102: f32;\nvar _param103: f32;","var _param104: f32;\nvar _param105: f32;\nvar _param106: f32;\nvar _sunHighlight: vec3<f32>;","var _grainMix: f32;\nvar _param107: vec3<f32>;\nvar _param108: vec3<f32>;\nvar _polish: f32;","var _param109: f32;","var _local2: vec3<f32>;\nvar _param110: vec3<f32>;\nvar _environment: vec3<f32>;\nvar _faceTexels: f32;\nvar _swingRad: f32;\nvar _boxLod: f32;\nvar _footprintRough: f32;\nvar _lobeRough: f32;\nvar _envLod: f32;\nvar _room: vec3<f32>;\nvar _param111: vec3<f32>;\nvar _param112: f32;\nvar _param113: vec3<f32>;\nvar _span: f32;\nvar _rough: f32;\nvar _facing: f32;\nvar _f0: f32;\nvar _fresnel: f32;","var _reflectAmount: f32;\nvar _ndv: f32;\nvar _dfg: vec2<f32>;\nvar _param114: f32;","var _param115: f32;\nvar _integrated: f32;","var _param116: f32;\nvar _param117: vec2<f32>;\nvar _weight: f32;\nvar _mirrorShare: f32;","var _param118: vec3<f32>;\nvar _param119: f32;\nvar _param120: vec3<f32>;","var _param122: f32;\nvar _param123: f32;","var _param124: f32;\nvar _param125: vec3<f32>;\nvar _param126: vec3<f32>;\nvar _param127: vec3<f32>;\nvar _param128: vec3<f32>;\nvar _param129: vec3<f32>;\nvar _param130: f32;","var _param131: vec3<f32>;\nvar _param132: vec3<f32>;\nvar _param133: f32;\nvar _param134: f32;\nvar _param135: f32;","var _param136: vec3<f32>;","var _clusterHalfW: f32;\nvar _clusterTileX: i32;\nvar _clusterTileY: i32;\nvar _clusterSlice: i32;\nvar _param137: i32;","var _areaDoors: vec2<f32>;\nvar _clusteredArea: bool;\nvar _areaTwoSided: f32;\nvar _param138: i32;\nvar _component: i32;\nvar _pair: u32;\nvar _local3: u32;\nvar _local4: u32;\nvar _local5: u32;\nvar _i: i32;\nvar _local6: u32;\nvar _record: i32;\nvar _rec0_: vec4<u32>;\nvar _param139: i32;\nvar _lightPos: vec3<f32>;\nvar _lightRadius: f32;\nvar _rec1_: vec4<u32>;\nvar _param140: i32;\nvar _lightColor: vec3<f32>;\nvar _sizeAndWeight: vec2<f32>;\nvar _lightSourceRadius: f32;\nvar _lightWeight: f32;\nvar _shadowSlot: i32;\nvar _lightDir: vec3<f32>;\nvar _lightCone: vec2<f32>;\nvar _iesProfile: f32;\nvar _iesAxis: vec3<f32>;\nvar _cookie: f32;","var _rec2_: vec4<u32>;\nvar _param141: i32;\nvar _rec3_: vec4<u32>;\nvar _param142: i32;\nvar _rec4_: vec4<u32>;\nvar _param143: i32;\nvar _rec5_: vec4<u32>;\nvar _param144: i32;\nvar _local7: i32;","var _seenCentre: vec3<f32>;\nvar _seenHalf: vec2<f32>;\nvar _param145: vec3<f32>;\nvar _param146: vec3<f32>;","var _param147: vec3<f32>;\nvar _param148: vec2<f32>;\nvar _param149: vec2<f32>;\nvar _areaForm: f32;\nvar _param150: vec3<f32>;\nvar _param151: vec3<f32>;","var _param152: vec3<f32>;\nvar _param153: vec3<f32>;\nvar _param154: vec2<f32>;","var _param155: vec3<f32>;\nvar _param156: vec3<f32>;\nvar _param157: vec3<f32>;\nvar _param158: vec2<f32>;\nvar _param159: vec3<f32>;","var _param160: f32;\nvar _param161: f32;\nvar _param162: vec3<f32>;\nvar _param163: vec3<f32>;\nvar _param164: vec3<f32>;\nvar _param165: f32;","var _param166: vec3<f32>;\nvar _param167: f32;\nvar _param168: bool;\nvar _param169: vec3<f32>;\nvar _param170: vec3<f32>;","var _param171: vec3<f32>;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local9: f32;\nvar _param172: vec3<f32>;\nvar _param173: f32;\nvar _param174: f32;\nvar _lampModelLight: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param175: vec3<f32>;\nvar _param176: f32;\nvar _param177: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local10: f32;\nvar _param178: f32;\nvar _param179: f32;\nvar _param180: f32;\nvar _param181: f32;\nvar _param182: f32;\nvar _param183: f32;","var _param184: f32;\nvar _param185: f32;\nvar _param186: f32;\nvar _param187: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param188: vec3<f32>;\nvar _param189: vec3<f32>;\nvar _param190: vec3<f32>;\nvar _param191: vec2<f32>;\nvar _param192: vec2<f32>;\nvar _signedForm: f32;\nvar _param193: vec3<f32>;\nvar _param194: vec3<f32>;\nvar _param195: vec3<f32>;\nvar _param196: vec3<f32>;\nvar _param197: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local11: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _param198: vec3<f32>;\nvar _param199: vec3<f32>;\nvar _param200: vec3<f32>;\nvar _param201: vec2<f32>;\nvar _param202: vec3<f32>;\nvar _param203: f32;\nvar _param204: f32;\nvar _param205: vec3<f32>;\nvar _param206: vec3<f32>;\nvar _param207: vec3<f32>;\nvar _param208: f32;\nvar _param209: vec3<f32>;\nvar _param210: f32;\nvar _param211: bool;\nvar _param212: vec3<f32>;\nvar _param213: vec3<f32>;","var _param214: vec3<f32>;\nvar _param215: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param216: vec3<f32>;\nvar _param217: vec3<f32>;\nvar _local12: vec3<f32>;","var _param218: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local13: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param219: vec3<f32>;\nvar _fxGlow: f32;\nvar _local14: f32;\nvar _param220: f32;","var _param221: vec2<f32>;\nvar _param222: vec3<f32>;","var _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param223: f32;\nvar _param224: f32;\nvar _param225: vec3<f32>;\nvar _param226: f32;\nvar _param227: vec3<f32>;\nvar _param228: f32;\nvar _glow: vec3<f32>;\nvar _param229: f32;\nvar _param230: f32;\nvar _param231: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local15: vec3<f32>;\nvar _param232: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param233: vec3<f32>;\nvar _param234: vec3<f32>;\nvar _param235: vec2<f32>;","var _param236: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param237: vec3<f32>;\nvar _param238: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param239: vec3<f32>;","var _param240: vec3<f32>;\nvar _param241: vec3<f32>;\nvar _param242: f32;\nvar _param243: f32;\nvar _param244: f32;","_sunFacing = smoothstep(0f, 0.02f, _surfaceNdl);\n_direct = ((_ndl * _sunShade) * _sunFacing);\nif _seesBehind {\n_glassGlow = (_glassGlow + ((_sunColor * max(-(_surfaceNdl), 0f)) * _sunShade));\n}\n_ambient = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_n[1u] * 0.5f) + 0.5f)));\n_param83 = _n;\n_param84 = vWorldPos_1;\nlet _e63 = gridIrradiance((&_param83), (&_param84));\n_irradiance = _e63;\nlet _e64 = _irradiance;\nlet _e65 = _ambient;","_param85 = _surfaceN;\n_param86 = vWorldPos_1;\nlet _e66 = probeGridOutside((&_param85), (&_param86));\n_irradiance = mix(_e64, _e65, vec3(_e66));","_ambient = mix(_ambient, _irradiance, vec3((unnamed_2.uProbeGridAmbient * unnamed_2.uEnvironmentEnabled)));\nif ((unnamed_1.uAmbientSH[6i][3u]) > 0.5f) {\n_param87 = _n;\nlet _e67 = ambientHarmonics((&_param87));\n_ambient = _e67;\n}\n_phi9 = LAYERED;","let _e68 = layered();\n_phi9 = _e68;","if _phi9 {\nlet _e69 = layeredAmbient();\n_ambient = (_ambient * _e69);\n}","_sunModelSpecular = vec3<f32>(0f, 0f, 0f);\nif _modelled {\n_param88 = unnamed_2.uDirectionalDir;\n_param89 = 0f;\n_param90 = 0f;\nmodelLight((&_param88), (&_param89), (&_param90));\n_sunModelFacing = select(_sunFacing, 1f, _modelledBehind);\n_param91 = _ambient;\nlet _e70 = modelAmbient((&_param91));\nlet _e71 = _sunColor;\nlet _e72 = mDiffuse;\n_param92 = _sunShade;\nlet _e73 = modelShade((&_param92));\n_lit = (_e70 + (((_e71 * _e72) * _e73) * _sunModelFacing));","let _e74 = modelSunSpecular();\n_sunModelSpecular = (((_e74 * _sunColor) * _sunShade) * _sunModelFacing);\n} else {\n_lit = (_albedo * (_ambient + ((_sunColor * _direct) * (1f - _metal))));\n}\n_param93 = _n;\n_param94 = _albedo;\n_param95 = _metal;\nlet _e75 = modelBaked((&_param93), (&_param94), (&_param95));\n_lit = (_lit + _e75);\n_halfway = normalize((unnamed_2.uDirectionalDir + normalize((unnamed_2.uCameraPos - vWorldPos_1))));\n_specColor = mix(vec3(surfaceSpecular), _albedo, vec3(_metal));\n_sunVoH = max(dot(normalize((unnamed_2.uCameraPos - vWorldPos_1)), _halfway), 0f);\n_param96 = _specColor;\n_param97 = _sunVoH;\n_param98 = _metal;\nlet _e76 = highlightTint((&_param96), (&_param97), (&_param98));\n_sunSpec = _e76;\n_sunNdh = max(dot(_n, _halfway), 0f);\nlet _e77 = physicalSpecular();\nif _e77 {\nlet _e78 = _n;\nlet _e79 = unnamed_2.uCameraPos;\nlet _e80 = vWorldPos_1;\n_param99 = _sunNdh;\n_param100 = _ndl;\n_param101 = dot(_e78, normalize((_e79 - _e80)));\n_param102 = _surfaceRoughness;\n_param103 = 0f;\n_param104 = 1f;\nlet _e81 = physicalLobe((&_param99), (&_param100), (&_param101), (&_param102), (&_param103), (&_param104));\n_local1 = _e81;\n} else {\n_param105 = _sunNdh;\n_param106 = _surfaceRoughness;\nlet _e82 = specularLobe((&_param105), (&_param106));\n_local1 = _e82;\n}\n_sunLobe = _local1;\n_sunHighlight = ((((_sunColor * _sunLobe) * _sunSpec) * _sunShade) * _sunFacing);\nif _modelled {\n_sunHighlight = _sunModelSpecular;\n}\n_lit = (_lit + (_sunHighlight * (1f - _metal)));\nlet _e83 = (vGrain_1 > 0f);\n_phi10 = _e83;\nif _e83 {\n_phi10 = (unnamed_1.uGrain > 0f);\n}\nif _phi10 {\n_param107 = (vWorldPos_1 * 26f);\nlet _e84 = grain((&_param107));\n_param108 = (vWorldPos_1 * 4.5f);\nlet _e85 = grain((&_param108));\n_grainMix = mix(_e84, _e85, 0.45f);\n_lit = (_lit * mix(1f, mix(0.94f, 1.06f, _grainMix), (unnamed_1.uGrain * vGrain_1)));\n}\n_polish = unnamed_1.uEnvironmentDials[1u];","_param109 = _polish;\nlet _e86 = reliefPolish((&_param109));","_polish = _e86;","let _e87 = (unnamed_1.uEnvironmentDials[1u] > 0f);\n_phi11 = _e87;\nif !(_e87) {\n_phi11 = (unnamed_1.uMaterialFlags[1u] != 0i);","}\nlet _e88 = (_phi11 || _modelled);\n_phi12 = _e88;\nif !(_e88) {\nlet _e89 = mirrored_2();\n_phi12 = _e89;\n}\nlet _e90 = _phi12;\n_phi13 = _e90;\nif !(_e90) {\nlet _e91 = reliefWaters();","_phi13 = _e91;\n}\nlet _e92 = _phi13;\n_phi14 = _e92;\nif _e92 {","let _e93 = modelReflects();\n_phi14 = _e93;\n}\nif _phi14 {\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\nlet _e94 = _toEye;\nif _modelled {\n_param110 = _n;\nlet _e95 = modelReflectNormal((&_param110));\n_local2 = _e95;\n} else {\n_local2 = _n;","}\n_mirrored = reflect(-(_e94), _local2);\n_environment = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));\n_faceTexels = unnamed_2.uEnvironmentEdge;\n_swingRad = max(length(fwidth(_mirrored)), 0.000001f);\n_boxLod = max((_surfaceRoughness * unnamed_2.uEnvironmentMaxLod), log2(max(((_swingRad * _faceTexels) * 0.6366f), 1f)));\n_footprintRough = (0.5f * sqrt(min(_swingRad, 1f)));\n_lobeRough = min(1f, sqrt(((_surfaceRoughness * _surfaceRoughness) + (_footprintRough * _footprintRough))));\n_envLod = clamp(mix(_boxLod, (_lobeRough * unnamed_2.uEnvironmentMaxLod), unnamed_1.uEnvironmentDials[0u]), 0f, unnamed_2.uEnvironmentMaxLod);\n_param111 = _mirrored;\n_param112 = _envLod;\n_param113 = vWorldPos_1;\nlet _e96 = gridRadiance((&_param111), (&_param112), (&_param113));","_room = _e96;\n_environment = mix(_environment, _room, vec3(unnamed_2.uEnvironmentEnabled));\n_environment = (_environment * mix(1f, unnamed_1.uEnvironmentDials[2u], _metal));\nif (unnamed_1.uEnvironmentMixing[0u] != 0f) {\n_span = max((unnamed_1.uEnvironmentMixing[2u] - unnamed_1.uEnvironmentMixing[1u]), 0.0001f);\n_rough = clamp(((_surfaceRoughness - unnamed_1.uEnvironmentMixing[1u]) / _span), 0f, 1f);\n_environment = (_environment * (1f + (((unnamed_1.uEnvironmentMixing[0u] * _rough) * _rough) * (3f - (2f * _rough)))));\n}\n_facing = (1f - max(dot(_n, _toEye), 0f));\n_f0 = mix(0.04f, 1f, _metal);\n_fresnel = mix(_f0, 1f, ((((_facing * _facing) * _facing) * _facing) * _facing));\n_reflectAmount = max((_polish * (1f - _surfaceRoughness)), _metal);\n_ndv = (1f - _facing);\n_param114 = _ndv;","_param115 = _surfaceRoughness;\nlet _e97 = envBrdfApprox((&_param114), (&_param115));\n_dfg = _e97;\n_param116 = _f0;\n_param117 = _dfg;","let _e98 = envSpecularEnergy((&_param116), (&_param117));\n_integrated = clamp((_e98 * max(_polish, _metal)), 0f, 1f);\n_weight = mix(clamp((_fresnel * _reflectAmount), 0f, 1f), _integrated, (unnamed_2.uEnvironmentEnabled * unnamed_1.uEnvironmentDials[0u]));\n_mirrorShare = 0f;","_param118 = _environment;\n_param119 = _weight;\n_param120 = _n;\n_param121 = _ndv;\n_param122 = _surfaceRoughness;\n_param123 = _metal;\nlet _e99 = mirrorOver((&_param118), (&_param119), (&_param120), (&_param121), (&_param122), (&_param123));\n_environment = _param118;\n_weight = _param119;\n_mirrorShare = _e99;","if _modelled {\n_param124 = _weight;\nlet _e100 = modelReflectance((&_param124));\n_weight = _e100;\n}\nif _modelled {\n_param125 = _environment;\nlet _e101 = modelEnvironment((&_param125));\n_environment = _e101;\n}\n_lit = mix(_lit, (_environment * mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal))), vec3(_weight));\n_reflectedTint = (mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal)) * _weight);\n_reflectedProbe = (_environment * _reflectedTint);\n_reflectedRoughness = _surfaceRoughness;\nif _modelled {\nlet _e102 = _sunColor;\nlet _e103 = _sunShade;\nlet _e104 = _sunFacing;\n_param126 = _ambient;\n_param127 = (_e102 * (_e103 * _e104));\nlet _e105 = modelOver((&_param126), (&_param127));\n_lit = (_lit + _e105);\n_param128 = _reflectedProbe;\n_param129 = _reflectedTint;\n_param130 = _reflectedRoughness;\nmodelReflected((&_param128), (&_param129), (&_param130));","_reflectedProbe = _param128;\n_reflectedTint = _param129;\n_reflectedRoughness = _param130;\n}","let _e106 = reflectionAir();\n_param131 = _reflectedProbe;\n_param132 = _reflectedTint;\n_param133 = _reflectedRoughness;\n_param134 = _ormOcclusion;\n_param135 = _e106;\nreflectionSurfaceOut((&_param131), (&_param132), (&_param133), (&_param134), (&_param135));\nreturn;","_param136 = vWorldPos_1;\nlet _e107 = driftLightShare((&_param136));\n_driftShare = _e107;","if (unnamed_2.uClustered != 0i) {\nlet _e108 = vWorldPos_1;\n_clusterView = (unnamed_2.uView * vec4<f32>(_e108.x, _e108.y, _e108.z, 1f)).xyz;\n_clusterDepth = -(_clusterView[2u]);\n_clusterHalfH = (max(_clusterDepth, 0.0001f) * unnamed_2.uClusterFrustum[2u]);\n_clusterHalfW = (_clusterHalfH * unnamed_2.uClusterFrustum[3u]);\n_clusterTileX = clamp(i32(floor(((((_clusterView[0u] / _clusterHalfW) + 1f) * 0.5f) * 16f))), 0i, 15i);\n_clusterTileY = clamp(i32(floor(((((_clusterView[1u] / _clusterHalfH) + 1f) * 0.5f) * 9f))), 0i, 8i);\n_clusterSlice = 0i;\nif (_clusterDepth > unnamed_2.uClusterFrustum[0u]) {\n_clusterSlice = clamp(i32(floor(((log((_clusterDepth / unnamed_2.uClusterFrustum[0u])) / log((unnamed_2.uClusterFrustum[1u] / unnamed_2.uClusterFrustum[0u]))) * 24f))), 0i, 23i);\n}\n_clusterBaseTexel = (24576i + (((_clusterTileX + (_clusterTileY * 16i)) + ((_clusterSlice * 16i) * 9i)) * 64i));\n_param137 = _clusterBaseTexel;","let _e109 = clusterTexel((&_param137));\n_clusterLights = bitcast<i32>(_e109.x);","_clusteredArm = true;\n}","_fixtureProfiles = (unnamed_2.uFixtureShape[0u] > 1f);\nlet _e110 = (unnamed_2.uFixtureShape[1u] > 1f);\n_phi15 = _e110;\nif !(_e110) {\n_phi15 = (unnamed_2.uFixtureShape[2u] > 0f);\n}\n_fixtureShapes = _phi15;","if _clusteredArm {\nif (_slot >= _clusterLights) {\nbreak;\n}\nlet _e111 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi16 = _e111;\nif _e111 {\n_phi16 = (f32(_slot) >= unnamed_1.uCutout[2u]);\n}\nif _phi16 {\nbreak;\n}\nif ((_slot & 7i) == 0i) {\n_param138 = ((_clusterBaseTexel + 1i) + (_slot >> bitcast<u32>(3i)));\nlet _e112 = clusterTexel((&_param138));\n_packedIndices = _e112;\n}\n_component = ((_slot & 7i) >> bitcast<u32>(1i));\nif (_component == 0i) {\n_local3 = _packedIndices[0u];\n} else {\nif (_component == 1i) {\n_local4 = _packedIndices[1u];\n} else {\nif (_component == 2i) {\n_local5 = _packedIndices[2u];\n} else {\n_local5 = _packedIndices[3u];\n}\n_local4 = _local5;\n}\n_local3 = _local4;\n}\n_pair = _local3;\nif ((_slot & 1i) == 0i) {\n_local6 = (_pair & 65535u);\n} else {\n_local6 = (_pair >> bitcast<u32>(16u));\n}\n_i = bitcast<i32>(_local6);\n_record = (_i * 6i);\n_param139 = _record;\nlet _e113 = clusterTexel((&_param139));\n_rec0_ = _e113;\n_lightPos = vec3<f32>(bitcast<f32>(_rec0_[0u]), bitcast<f32>(_rec0_[1u]), bitcast<f32>(_rec0_[2u]));\n_lightRadius = bitcast<f32>(_rec0_[3u]);","if (length((_lightPos - vWorldPos_1)) >= _lightRadius) {\ncontinue;\n}\n_param140 = (_record + 1i);\nlet _e114 = clusterTexel((&_param140));\n_rec1_ = _e114;\n_lightColor = vec3<f32>(bitcast<f32>(_rec1_[0u]), bitcast<f32>(_rec1_[1u]), bitcast<f32>(_rec1_[2u]));\n_sizeAndWeight = unpack2x16float(_rec1_[3u]);\n_lightSourceRadius = abs(_sizeAndWeight[0u]);\n_lightWeight = _sizeAndWeight[1u];\n_shadowSlot = -1i;\n_lightDir = vec3<f32>(0f, 0f, 0f);\n_lightCone = vec2<f32>(-1f, -2f);","if (unnamed_2.uClustered == 2i) {\nif ((_rec1_[3u] & 32768u) != 0u) {\n_param141 = (_record + 2i);\nlet _e115 = clusterTexel((&_param141));\n_rec2_ = _e115;\n_param142 = (_record + 3i);\nlet _e116 = clusterTexel((&_param142));\n_rec3_ = _e116;\n_param143 = (_record + 4i);\nlet _e117 = clusterTexel((&_param143));\n_rec4_ = _e117;\n_param144 = (_record + 5i);\nlet _e118 = clusterTexel((&_param144));\n_rec5_ = _e118;\nif _clusteredArea {\n_local7 = -1i;\n} else {\n_local7 = i32(bitcast<f32>(_rec2_[0u]));\n}\n_shadowSlot = _local7;\n_areaTwoSided = bitcast<f32>(_rec2_[0u]);\n_lightDir = vec3<f32>(bitcast<f32>(_rec2_[1u]), bitcast<f32>(_rec2_[2u]), bitcast<f32>(_rec2_[3u]));\n_lightCone = vec2<f32>(bitcast<f32>(_rec3_[0u]), bitcast<f32>(_rec3_[1u]));\n_iesProfile = bitcast<f32>(_rec3_[2u]);\n_cookie = bitcast<f32>(_rec3_[3u]);\n_iesAxis = vec3<f32>(bitcast<f32>(_rec4_[0u]), bitcast<f32>(_rec4_[1u]), bitcast<f32>(_rec4_[2u]));\n_lightChannels = bitcast<f32>(_rec4_[3u]);\n_lightExponent = bitcast<f32>(_rec5_[0u]);\n_areaDoors = vec2<f32>(bitcast<f32>(_rec5_[1u]), bitcast<f32>(_rec5_[2u]));\n}\n}","} else {\n_i = _slot;\nif ((_i >= unnamed_2.uLightCount) || (_i >= 16i)) {\nbreak;\n}\nlet _e119 = (unnamed_1.uCutout[2u] > 0.5f);\n_phi17 = _e119;","if _e119 {\n_phi17 = (f32(_i) >= unnamed_1.uCutout[2u]);\n}\nif _phi17 {\nbreak;\n}\n_lightPos = unnamed_2.uLightPos[_i];\n_lightRadius = (unnamed_2.uLightRadius[_i][0u]);","if _clusteredArea {\n_seenCentre = _lightPos;\n_seenHalf = _lightCone;\n_param145 = _seenCentre;","_param146 = _lightDir;\n_param147 = _iesAxis;\n_param148 = _seenHalf;\n_param149 = _areaDoors;\nlet _e120 = areaBarnDoors((&_param145), (&_param146), (&_param147), (&_param148), (&_param149));","_seenCentre = _param145;\n_seenHalf = _param148;\nif !(_e120) {\ncontinue;\n}\n_param150 = _n;\n_param151 = _seenCentre;\n_param152 = _lightDir;\n_param153 = _iesAxis;\n_param154 = _seenHalf;\nlet _e121 = areaSignedForm((&_param150), (&_param151), (&_param152), (&_param153), (&_param154));\n_areaForm = _e121;\n_areaWindow = clamp((1f - pow((length((_lightPos - vWorldPos_1)) / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_areaForm = mix(max(0f, _areaForm), abs(_areaForm), _areaTwoSided);\nif (_areaForm > 0f) {\nlet _e122 = _lightColor;\nlet _e123 = _areaWindow;\nlet _e124 = _areaWindow;\n_param155 = _seenCentre;\n_param156 = _lightDir;\n_param157 = _iesAxis;\n_param158 = _seenHalf;\n_param159 = (_e122 * (_e123 * _e124));\n_param160 = _areaForm;\n_param161 = 1f;\n_param162 = vec3<f32>(1f, 1f, 1f);\n_param163 = _n;","_param164 = _albedo;\n_param165 = _metal;\n_param166 = _specColor;\n_param167 = _surfaceRoughness;\n_param168 = _modelled;\n_param169 = _lampOpen;\n_param170 = _lampShadowed;\nareaLightAdd((&_param155), (&_param156), (&_param157), (&_param158), (&_param159), (&_param160), (&_param161), (&_param162), (&_param163), (&_param164), (&_param165), (&_param166), (&_param167), (&_param168), (&_param169), (&_param170));\n_lampOpen = _param169;\n_lampShadowed = _param170;\n}\ncontinue;\n}","_param171 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e125 = reliefLampShade((&_param171));\n_shaded = (_shaded * _e125);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e126 = (_lightExponent > 0f);\n_phi18 = _e126;\nif !(_e126) {\n_phi18 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi18 {\n_local9 = _falloff;\n} else {\n_local9 = (_falloff * _falloff);\n}\n_shape = ((_local9 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param172 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param173 = _lightSourceRadius;\n_param174 = _dist;\nmodelLight((&_param172), (&_param173), (&_param174));","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e127 = _toEyeLamp;\nlet _e128 = _lampHalfway;\n_param175 = _specColor;\n_param176 = max(dot(_e127, _e128), 0f);\n_param177 = _metal;\nlet _e129 = highlightTint((&_param175), (&_param176), (&_param177));\n_lampSpec = _e129;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e130 = physicalSpecular();\nif _e130 {\nlet _e131 = _n;","let _e132 = _toEyeLamp;\n_param178 = _lampNdh;\n_param179 = _ndl1;\n_param180 = dot(_e131, _e132);\n_param181 = _surfaceRoughness;\n_param182 = _lightSourceRadius;\n_param183 = _dist;\nlet _e133 = physicalLobe((&_param178), (&_param179), (&_param180), (&_param181), (&_param182), (&_param183));\n_local10 = _e133;\n} else {\n_param184 = _lampNdh;\n_param185 = _surfaceRoughness;\n_param186 = _lightSourceRadius;\n_param187 = _dist;\nlet _e134 = sphereLobe((&_param184), (&_param185), (&_param186), (&_param187));\n_local10 = _e134;\n}\n_lampLobe = _local10;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e135 = _a;\n_param188 = _seenCentre1;\n_param189 = _right;\n_param190 = _up;\n_param191 = _seenHalf1;","_param192 = unnamed_2.uAreaLightSize[_e135].zw;\nlet _e136 = areaBarnDoors((&_param188), (&_param189), (&_param190), (&_param191), (&_param192));\n_seenCentre1 = _param188;\n_seenHalf1 = _param191;\nif !(_e136) {\ncontinue;\n}\n_param193 = _n;\n_param194 = _seenCentre1;\n_param195 = _right;\n_param196 = _up;\n_param197 = _seenHalf1;\nlet _e137 = areaSignedForm((&_param193), (&_param194), (&_param195), (&_param196), (&_param197));\n_signedForm = _e137;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local11 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local11 = 0f;\n}\n_backForm = _local11;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e138 = _a;","_param198 = _seenCentre1;\n_param199 = _right;\n_param200 = _up;\n_param201 = _seenHalf1;","_param202 = unnamed_2.uAreaLightColor[_e138];\n_param203 = _form;\n_param204 = _areaOccl;\n_param205 = _areaGlass;\n_param206 = _n;\n_param207 = _albedo;\n_param208 = _metal;\n_param209 = _specColor;\n_param210 = _surfaceRoughness;\n_param211 = _modelled;\n_param212 = _lampOpen;\n_param213 = _lampShadowed;\nareaLightAdd((&_param198), (&_param199), (&_param200), (&_param201), (&_param202), (&_param203), (&_param204), (&_param205), (&_param206), (&_param207), (&_param208), (&_param209), (&_param210), (&_param211), (&_param212), (&_param213));\n_lampOpen = _param212;\n_lampShadowed = _param213;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e139 = _n;","_param214 = vWorldPos_1;\n_param215 = -(_e139);\nlet _e140 = driftLightIrradiance((&_param214), (&_param215));\n_glassGlow = (_glassGlow + (_e140 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param216 = vWorldPos_1;\n_param217 = _n;\nlet _e141 = driftLightIrradiance((&_param216), (&_param217));\n_driftField = _e141;\nif _modelled {\n_param218 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e142 = modelIrradiance((&_param218));\n_local12 = _e142;\n} else {\n_local12 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local12);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local13 = _albedo;\n} else {\n_local13 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local13;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param219 = _surfaceAt;","let _e143 = emissiveTexel((&_param219));\n_emissiveMapped = (_e143 * unnamed_1.uEmissiveScale);","let _e144 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e144);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param220 = _surfaceAt[2u];\nlet _e145 = fxEmission((&_param220));\n_local14 = _e145;","_param221 = _surfaceAt.xy;\n_param222 = _n;\nlet _e146 = overlayGlow((&_param221), (&_param222));\n_lit = (_lit + _e146);","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param223 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param224 = vWorldPos_1[1u];\nlet _e147 = mediumFog((&_param223), (&_param224));\n_fog = _e147;\n}\nlet _e148 = modelDiffuseAlone();\nif _e148 {\n_param225 = (_diffuseAlone * _ormOcclusion);\n_param226 = _fog;","let _e149 = modelDiffuseOut((&_param225), (&_param226));\n_param227 = _e149;\n_param228 = 65504f;\nlet _e150 = heldLight((&_param227), (&_param228));\nlet _e151 = skinProfileCode();\noutColor = vec4<f32>(_e150.x, _e150.y, _e150.z, _e151);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e152 = vWorldPos_1;\nlet _e153 = unnamed_2.uCameraPos;\n_param229 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param230 = vWorldPos_1[1u];\n_param231 = normalize((_e152 - _e153));","let _e154 = mediumGlow((&_param229), (&_param230), (&_param231));\n_glow = _e154;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local15 = (_lit * (1f - _fog));\n} else {\nlet _e155 = _lit;\nlet _e156 = mediumColor();\n_local15 = (mix(_e155, _e156, vec3(_fog)) + _glow);\n}\n_param232 = _local15;\nlet _e157 = applyOutputTransform((&_param232));\n_shaded1 = _e157;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e158 = (unnamed_1.uLightingEnabled == 0i);","_phi19 = _e158;\nif _e158 {\n_phi19 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi19 {\n_param233 = _refractN;\n_param234 = _surfaceAt;\n_param235 = _frameAt;\n_param236 = _frameTangents;\nlet _e159 = normalMapped((&_param233), (&_param234), (&_param235), (&_param236));\n_refractN = _e159;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e160 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e160[0].xyz, _e160[1].xyz, _e160[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param237 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param238 = 65504f;\nlet _e161 = heldLight((&_param237), (&_param238));\n_behind = _e161;","_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e162 = _shaded1;","let _e163 = _seen;\nlet _e164 = unnamed_1.uGlassTint;\nlet _e165 = _glassTransmission;\nlet _e166 = _fresnel1;\n_param239 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e167 = applyOutputTransform((&_param239));\n_shaded1 = (mix(_e162, (_e163 * _e164.xyz), vec3((_e165 * (1f - _e166)))) + _e167);\n} else {\n_shaded1 = _seen;\n}\n}","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e168 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e168.x, _e168.y, _e168.z, (_alpha * _w));\nreturn;\n}","_param240 = _reflectedProbe;\n_param241 = _reflectedTint;\n_param242 = _reflectedRoughness;\n_param243 = _ormOcclusion;\n_param244 = _fog;\nreflectionSurfaceOut((&_param240), (&_param241), (&_param242), (&_param243), (&_param244));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e169 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e169.x, _e169.y, _e169.z, 1f);\nreturn;\n}\nlet _e170 = _shaded1;\noutColor = vec4<f32>(_e170.x, _e170.y, _e170.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uSunLayers: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(50) \nvar uClusterTable_t: texture_2d<u32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(54) \nvar uPointGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_tint_s: sampler;\n@group(0) @binding(53) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(44) \nvar uSunShadows_t: texture_2d_array<f32>;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uSunGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(48) \nvar uEnvironment_t: texture_2d_array<f32>;\n@group(0) @binding(49) \nvar uEnvironment_s: sampler;\n@group(0) @binding(56) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(57) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(55) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(58) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(59) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> vThickness_1: f32;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(51) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(52) \nvar uFixtureAtlas_s: sampler;\nvar<private> rShift: vec2<f32>;\nvar<private> rLayer: f32;\nvar<private> rChannel: vec4<f32>;\nvar<private> rDeep: f32;\nvar<private> rWet: f32;\nvar<private> rUnder: f32;\nvar<private> rDx: vec2<f32>;\nvar<private> rDy: vec2<f32>;\nvar<private> rOut: vec3<f32>;\nvar<private> rU: vec3<f32>;\nvar<private> rV: vec3<f32>;\nvar<private> rMetres: f32;\nvar<private> rAt: vec2<f32>;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vEmissive_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","var _shadowRead: i32;\nvar _layer: i32;\nvar _local10: i32;\nvar _staticGlass: vec3<f32>;\nvar _liveGlass: vec3<f32>;\nvar _param171: f32;\nvar _param172: vec3<f32>;\nvar _param173: f32;\nvar _param174: f32;\nvar _param175: f32;\nvar _param176: f32;\nvar _param177: vec3<f32>;","var _param178: f32;\nvar _param179: f32;\nvar _param180: f32;\nvar _liveOccl: f32;\nvar _liveWeight: f32;\nvar _liveLayer: i32;\nvar _local11: i32;\nvar _param181: f32;\nvar _param182: vec3<f32>;\nvar _param183: f32;","var _param184: f32;\nvar _param185: f32;\nvar _param186: f32;\nvar _param187: vec3<f32>;\nvar _param188: f32;\nvar _param189: f32;\nvar _param190: f32;\nvar _lampGlass: vec3<f32>;\nvar _shaded: f32;","var _param191: vec3<f32>;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local12: f32;\nvar _param192: vec3<f32>;\nvar _param193: f32;\nvar _param194: f32;","var _lampModelLight: vec3<f32>;\nvar _param195: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param196: vec3<f32>;\nvar _param197: f32;\nvar _param198: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local13: f32;","var _param199: f32;\nvar _param200: f32;\nvar _param201: f32;\nvar _param202: f32;\nvar _param203: f32;\nvar _param204: f32;\nvar _param205: f32;\nvar _param206: f32;\nvar _param207: f32;\nvar _param208: f32;\nvar _lampHighlight: vec3<f32>;","var _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param209: vec3<f32>;\nvar _param210: vec3<f32>;\nvar _param211: vec3<f32>;\nvar _param212: vec2<f32>;\nvar _param213: vec2<f32>;\nvar _signedForm: f32;\nvar _param214: vec3<f32>;\nvar _param215: vec3<f32>;\nvar _param216: vec3<f32>;\nvar _param217: vec3<f32>;\nvar _param218: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local14: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _areaCentreVec: vec3<f32>;\nvar _areaCentreDist: f32;\nvar _areaCentreNdl: f32;\nvar _local15: f32;\nvar _areaGrazing: f32;\nvar _areaNormalOffset: f32;\nvar _areaShadowFrom: vec3<f32>;\nvar _areaLayer: i32;\nvar _param219: f32;\nvar _param220: vec3<f32>;\nvar _param221: f32;\nvar _param222: f32;\nvar _param223: vec3<f32>;\nvar _param224: vec3<f32>;\nvar _param225: vec2<f32>;\nvar _param226: f32;\nvar _param227: vec3<f32>;\nvar _param228: f32;\nvar _param229: f32;\nvar _param230: vec3<f32>;","var _param231: vec3<f32>;\nvar _param232: vec2<f32>;\nvar _areaLiveLayer: i32;\nvar _param233: f32;\nvar _param234: vec3<f32>;\nvar _param235: f32;","var _param236: f32;\nvar _param237: vec3<f32>;\nvar _param238: vec3<f32>;\nvar _param239: vec2<f32>;\nvar _param240: f32;","var _param241: vec3<f32>;\nvar _param242: f32;\nvar _param243: f32;\nvar _param244: vec3<f32>;\nvar _param245: vec3<f32>;\nvar _param246: vec2<f32>;\nvar _param247: vec3<f32>;\nvar _param248: vec3<f32>;\nvar _param249: vec3<f32>;\nvar _param250: vec2<f32>;\nvar _param251: vec3<f32>;\nvar _param252: f32;\nvar _param253: f32;\nvar _param254: vec3<f32>;\nvar _param255: vec3<f32>;\nvar _param256: vec3<f32>;","var _param257: f32;\nvar _param258: vec3<f32>;\nvar _param259: f32;\nvar _param260: bool;\nvar _param261: vec3<f32>;\nvar _param262: vec3<f32>;","var _param263: vec3<f32>;\nvar _param264: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param265: vec3<f32>;\nvar _param266: vec3<f32>;\nvar _local16: vec3<f32>;\nvar _param267: vec3<f32>;","var _through: vec3<f32>;\nvar _local17: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param268: vec3<f32>;\nvar _fxGlow: f32;\nvar _local18: f32;\nvar _param269: f32;","var _param270: vec2<f32>;\nvar _param271: vec3<f32>;","var _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param272: f32;\nvar _param273: f32;\nvar _param274: vec3<f32>;","var _param275: f32;\nvar _param276: vec3<f32>;\nvar _param277: f32;\nvar _glow: vec3<f32>;\nvar _param278: f32;\nvar _param279: f32;\nvar _param280: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local19: vec3<f32>;\nvar _param281: vec3<f32>;","var _refractN: vec3<f32>;\nvar _param282: vec3<f32>;\nvar _param283: vec3<f32>;\nvar _param284: vec2<f32>;\nvar _param285: i32;","var _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param286: vec3<f32>;\nvar _param287: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param288: vec3<f32>;","var _param289: vec3<f32>;","var _param290: vec3<f32>;\nvar _param291: f32;\nvar _param292: f32;\nvar _param293: f32;","if (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif ((unnamed_2.uLightFalloff & 1i) == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local8 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local8 = 0f;\n}\n_backNdl = _local8;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_lampsLit = (_lampsLit + 1i);\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_grazing = (1f - _ndl1);\n_normalOffset = ((((0.06f + (_dist * 0.05f)) * _grazing) * _grazing) + 0.02f);\nlet _e125 = vWorldPos_1;\nif ((_thin > 0f) && (_ndl1 <= 0f)) {\n_local9 = -(_n);\n} else {\n_local9 = _n;\n}\n_receiverPoint = (_e125 + (_local9 * _normalOffset));","if ((_layer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e126 = _receiverPoint;\nlet _e127 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e128 = _shadowRead;\nlet _e129 = _shadowRead;\nlet _e130 = _shadowRead;\n_param171 = f32(_layer);\n_param172 = (_e126 - _e127.xyz);\n_param173 = (unnamed_2.uPointShadowProjection[_e128][3u]);\n_param174 = (unnamed_2.uPointShadowNear[_e129][0u]);\n_param175 = (unnamed_2.uPointShadowSize[_e130][0u]);\nlet _e131 = pointGlassTint((&_param171), (&_param172), (&_param173), (&_param174), (&_param175));\n_staticGlass = _e131;\nlet _e132 = _receiverPoint;\nlet _e133 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e134 = _shadowRead;\nlet _e135 = _shadowRead;\nlet _e136 = _shadowRead;\n_param176 = f32(_layer);\n_param177 = (_e132 - _e133.xyz);\n_param178 = (unnamed_2.uPointShadowProjection[_e134][3u]);\n_param179 = (unnamed_2.uPointShadowNear[_e135][0u]);\n_param180 = (unnamed_2.uPointShadowSize[_e136][0u]);\nlet _e137 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param176), (&_param177), (&_param178), (&_param179), (&_param180));\n_occl = mix(1f, _e137, (unnamed_2.uPointShadowWeight[_shadowRead][0u]));\n}\n_liveOccl = 1f;\n_liveWeight = 0f;\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local11 = (unnamed_2.uLivePointShadowLayer[_shadowRead][0u]);\n} else {\n_local11 = -1i;\n}\n_liveLayer = _local11;\nif ((_liveLayer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e138 = _receiverPoint;\nlet _e139 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e140 = _shadowRead;\nlet _e141 = _shadowRead;\nlet _e142 = _shadowRead;\n_param181 = f32(_liveLayer);\n_param182 = (_e138 - _e139.xyz);\n_param183 = (unnamed_2.uLivePointShadowProjection[_e140][3u]);","_param184 = (unnamed_2.uLivePointShadowNear[_e141][0u]);\n_param185 = (unnamed_2.uLivePointShadowSize[_e142][0u]);\nlet _e143 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param181), (&_param182), (&_param183), (&_param184), (&_param185));\n_liveOccl = _e143;\n_liveWeight = (unnamed_2.uLivePointShadowWeight[_shadowRead][0u]);\nlet _e144 = _receiverPoint;\nlet _e145 = unnamed_2.uLivePointShadowProjection[_shadowRead];","let _e146 = _shadowRead;\nlet _e147 = _shadowRead;\nlet _e148 = _shadowRead;\n_param186 = f32(_liveLayer);","_param187 = (_e144 - _e145.xyz);\n_param188 = (unnamed_2.uLivePointShadowProjection[_e146][3u]);\n_param189 = (unnamed_2.uLivePointShadowNear[_e147][0u]);\n_param190 = (unnamed_2.uLivePointShadowSize[_e148][0u]);\nlet _e149 = pointGlassTint((&_param186), (&_param187), (&_param188), (&_param189), (&_param190));\n_liveGlass = _e149;\n}\n_occl = (_occl * mix(1f, _liveOccl, _liveWeight));\n_lampGlass = (mix(vec3<f32>(1f, 1f, 1f), _staticGlass, vec3((unnamed_2.uPointShadowWeight[_shadowRead][0u]))) * mix(vec3<f32>(1f, 1f, 1f), _liveGlass, vec3(_liveWeight)));\n_shaded = mix(1f, _occl, _shadowWeight);","_param191 = (_toLight / vec3(max(_dist, 0.0001f)));\nlet _e150 = reliefLampShade((&_param191));\n_shaded = (_shaded * _e150);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e151 = (_lightExponent > 0f);\n_phi18 = _e151;\nif !(_e151) {\n_phi18 = ((unnamed_2.uLightFalloff & 1i) == 1i);\n}\nif _phi18 {\n_local12 = _falloff;\n} else {\n_local12 = (_falloff * _falloff);\n}\n_shape = ((_local12 * _coneFalloff) * _photometric);\nif _seesBehind {\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\n}\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param192 = (_toLight / vec3(max(_dist, 0.0001f)));","_param193 = _lightSourceRadius;\n_param194 = _dist;\nmodelLight((&_param192), (&_param193), (&_param194));","_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e152 = mDiffuse;\n_param195 = _shaded;\nlet _e153 = modelShade((&_param195));\n_lampShadowed = (_lampShadowed + ((((_e152 * _e153) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e154 = _toEyeLamp;\nlet _e155 = _lampHalfway;\n_param196 = _specColor;\n_param197 = max(dot(_e154, _e155), 0f);\n_param198 = _metal;\nlet _e156 = highlightTint((&_param196), (&_param197), (&_param198));","_lampSpec = _e156;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e157 = physicalSpecular();\nif _e157 {","let _e158 = _n;\nlet _e159 = _toEyeLamp;\n_param199 = _lampNdh;\n_param200 = _ndl1;\n_param201 = dot(_e158, _e159);\n_param202 = _surfaceRoughness;\n_param203 = _lightSourceRadius;","_param204 = _dist;\nlet _e160 = physicalLobe((&_param199), (&_param200), (&_param201), (&_param202), (&_param203), (&_param204));\n_local13 = _e160;\n} else {\n_param205 = _lampNdh;\n_param206 = _surfaceRoughness;\n_param207 = _lightSourceRadius;\n_param208 = _dist;\nlet _e161 = sphereLobe((&_param205), (&_param206), (&_param207), (&_param208));\n_local13 = _e161;\n}\n_lampLobe = _local13;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e162 = _a;\n_param209 = _seenCentre1;\n_param210 = _right;\n_param211 = _up;\n_param212 = _seenHalf1;","_param213 = unnamed_2.uAreaLightSize[_e162].zw;\nlet _e163 = areaBarnDoors((&_param209), (&_param210), (&_param211), (&_param212), (&_param213));","_seenCentre1 = _param209;\n_seenHalf1 = _param212;","if !(_e163) {\ncontinue;\n}\n_param214 = _n;\n_param215 = _seenCentre1;\n_param216 = _right;\n_param217 = _up;\n_param218 = _seenHalf1;\nlet _e164 = areaSignedForm((&_param214), (&_param215), (&_param216), (&_param217), (&_param218));\n_signedForm = _e164;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local14 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local14 = 0f;\n}\n_backForm = _local14;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_areaCentreVec = (_centre - vWorldPos_1);\n_areaCentreDist = length(_areaCentreVec);","_local15 = max(dot(_n, (_areaCentreVec / vec3(_areaCentreDist))), 0f);\n} else {\n_local15 = 0f;\n}\n_areaCentreNdl = _local15;\n_areaGrazing = (1f - _areaCentreNdl);\n_areaNormalOffset = ((((0.06f + (_areaCentreDist * 0.05f)) * _areaGrazing) * _areaGrazing) + 0.02f);\n_areaShadowFrom = ((vWorldPos_1 + (_n * _areaNormalOffset)) - _centre);\n_areaLayer = (unnamed_2.uAreaShadowLayer[_a][0u]);\nif (_areaLayer >= 0i) {\nlet _e165 = _a;\nlet _e166 = _a;\n_param219 = f32(_areaLayer);\n_param220 = _areaShadowFrom;\n_param221 = (unnamed_2.uAreaShadowFar[_e165][0u]);","_param222 = (unnamed_2.uAreaShadowNear[_e166][0u]);\n_param223 = _right;\n_param224 = _up;\n_param225 = _halfSize;\nlet _e167 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param219), (&_param220), (&_param221), (&_param222), (&_param223), (&_param224), (&_param225));\n_areaOccl = mix(1f, _e167, (unnamed_2.uAreaShadowWeight[_a][0u]));\nlet _e168 = _a;\nlet _e169 = _a;\n_param226 = f32(_areaLayer);\n_param227 = _areaShadowFrom;\n_param228 = (unnamed_2.uAreaShadowFar[_e168][0u]);","_param229 = (unnamed_2.uAreaShadowNear[_e169][0u]);\n_param230 = _right;\n_param231 = _up;\n_param232 = _halfSize;\nlet _e170 = areaGlassTint((&_param226), (&_param227), (&_param228), (&_param229), (&_param230), (&_param231), (&_param232));\n_areaGlass = mix(vec3<f32>(1f, 1f, 1f), _e170, vec3((unnamed_2.uAreaShadowWeight[_a][0u])));\n}\n_areaLiveLayer = (unnamed_2.uLiveAreaShadowLayer[_a][0u]);\nif (_areaLiveLayer >= 0i) {\nlet _e171 = _a;\nlet _e172 = _a;\n_param233 = f32(_areaLiveLayer);\n_param234 = _areaShadowFrom;","_param235 = (unnamed_2.uLiveAreaShadowFar[_e171][0u]);\n_param236 = (unnamed_2.uLiveAreaShadowNear[_e172][0u]);\n_param237 = _right;\n_param238 = _up;","_param239 = _halfSize;\nlet _e173 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param233), (&_param234), (&_param235), (&_param236), (&_param237), (&_param238), (&_param239));\n_areaOccl = (_areaOccl * mix(1f, _e173, (unnamed_2.uLiveAreaShadowWeight[_a][0u])));\nlet _e174 = _a;\nlet _e175 = _a;\n_param240 = f32(_areaLiveLayer);\n_param241 = _areaShadowFrom;\n_param242 = (unnamed_2.uLiveAreaShadowFar[_e174][0u]);\n_param243 = (unnamed_2.uLiveAreaShadowNear[_e175][0u]);\n_param244 = _right;\n_param245 = _up;\n_param246 = _halfSize;\nlet _e176 = areaGlassTint((&_param240), (&_param241), (&_param242), (&_param243), (&_param244), (&_param245), (&_param246));\n_areaGlass = (_areaGlass * mix(vec3<f32>(1f, 1f, 1f), _e176, vec3((unnamed_2.uLiveAreaShadowWeight[_a][0u]))));\n}\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e177 = _a;\n_param247 = _seenCentre1;\n_param248 = _right;\n_param249 = _up;\n_param250 = _seenHalf1;\n_param251 = unnamed_2.uAreaLightColor[_e177];\n_param252 = _form;\n_param253 = _areaOccl;\n_param254 = _areaGlass;","_param255 = _n;\n_param256 = _albedo;\n_param257 = _metal;\n_param258 = _specColor;\n_param259 = _surfaceRoughness;\n_param260 = _modelled;\n_param261 = _lampOpen;\n_param262 = _lampShadowed;\nareaLightAdd((&_param247), (&_param248), (&_param249), (&_param250), (&_param251), (&_param252), (&_param253), (&_param254), (&_param255), (&_param256), (&_param257), (&_param258), (&_param259), (&_param260), (&_param261), (&_param262));\n_lampOpen = _param261;\n_lampShadowed = _param262;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}","if (_driftShare > 0f) {\nif _seesBehind {\nlet _e178 = _n;\n_param263 = vWorldPos_1;\n_param264 = -(_e178);\nlet _e179 = driftLightIrradiance((&_param263), (&_param264));\n_glassGlow = (_glassGlow + (_e179 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param265 = vWorldPos_1;\n_param266 = _n;\nlet _e180 = driftLightIrradiance((&_param265), (&_param266));\n_driftField = _e180;\nif _modelled {\n_param267 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));","let _e181 = modelIrradiance((&_param267));\n_local16 = _e181;\n} else {\n_local16 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local16);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local17 = _albedo;\n} else {\n_local17 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local17;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param268 = _surfaceAt;","let _e182 = emissiveTexel((&_param268));\n_emissiveMapped = (_e182 * unnamed_1.uEmissiveScale);","let _e183 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e183);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param269 = _surfaceAt[2u];\nlet _e184 = fxEmission((&_param269));\n_local18 = _e184;\n} else {\n_local18 = 1f;\n}\n_fxGlow = _local18;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param270 = _surfaceAt.xy;\n_param271 = _n;\nlet _e185 = overlayGlow((&_param270), (&_param271));\n_lit = (_lit + _e185);","}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param272 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param273 = vWorldPos_1[1u];\nlet _e186 = mediumFog((&_param272), (&_param273));\n_fog = _e186;\n}\nlet _e187 = modelDiffuseAlone();\nif _e187 {\n_param274 = (_diffuseAlone * _ormOcclusion);\n_param275 = _fog;\nlet _e188 = modelDiffuseOut((&_param274), (&_param275));\n_param276 = _e188;\n_param277 = 65504f;\nlet _e189 = heldLight((&_param276), (&_param277));\nlet _e190 = skinProfileCode();\noutColor = vec4<f32>(_e189.x, _e189.y, _e189.z, _e190);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e191 = vWorldPos_1;\nlet _e192 = unnamed_2.uCameraPos;\n_param278 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param279 = vWorldPos_1[1u];\n_param280 = normalize((_e191 - _e192));\nlet _e193 = mediumGlow((&_param278), (&_param279), (&_param280));\n_glow = _e193;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local19 = (_lit * (1f - _fog));\n} else {\nlet _e194 = _lit;\nlet _e195 = mediumColor();\n_local19 = (mix(_e194, _e195, vec3(_fog)) + _glow);\n}\n_param281 = _local19;","let _e196 = applyOutputTransform((&_param281));\n_shaded1 = _e196;","if ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e197 = (unnamed_1.uLightingEnabled == 0i);\n_phi19 = _e197;","if _e197 {\n_phi19 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi19 {\n_param282 = _refractN;\n_param283 = _surfaceAt;\n_param284 = _frameAt;\n_param285 = _frameTangents;\nlet _e198 = normalMapped((&_param282), (&_param283), (&_param284), (&_param285));\n_refractN = _e198;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e199 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e199[0].xyz, _e199[1].xyz, _e199[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param286 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param287 = 65504f;\nlet _e200 = heldLight((&_param286), (&_param287));\n_behind = _e200;","_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e201 = _shaded1;\nlet _e202 = _seen;\nlet _e203 = unnamed_1.uGlassTint;\nlet _e204 = _glassTransmission;\nlet _e205 = _fresnel1;","_param288 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e206 = applyOutputTransform((&_param288));\n_shaded1 = (mix(_e201, (_e202 * _e203.xyz), vec3((_e204 * (1f - _e205)))) + _e206);\n} else {\n_shaded1 = _seen;\n}\n}","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e207 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e207.x, _e207.y, _e207.z, (_alpha * _w));\nreturn;\n}","_param289 = _reflectedProbe;\n_param290 = _reflectedTint;\n_param291 = _reflectedRoughness;\n_param292 = _ormOcclusion;\n_param293 = _fog;","reflectionSurfaceOut((&_param289), (&_param290), (&_param291), (&_param292), (&_param293));","if ((unnamed_2.uLightFalloff & 2i) != 0i) {\n_share1 = clamp((f32(_lampsLit) / 16f), 0f, 1f);\n_heat = vec3<f32>(_share1, (1f - abs(((_share1 * 2f) - 1f))), (1f - _share1));\nlet _e208 = select(_heat, vec3<f32>(0.02f, 0.02f, 0.02f), vec3((_lampsLit == 0i)));\noutColor = vec4<f32>(_e208.x, _e208.y, _e208.z, 1f);\nreturn;\n}\nlet _e209 = _shaded1;\noutColor = vec4<f32>(_e209.x, _e209.y, _e209.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","if (unnamed_2.uNightEmissive > 0f) {\n_lit = (_lit + ((((_emissiveTint * _emissiveMapped) * unnamed_2.uNightEmissive) * vEmissive_1) * max(-(_sunDot), 0f)));","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uSunLayers: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uSunLayers: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uSunLayers: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uSunLayers: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","struct ViewUniforms {\n    uViewProj: mat4x4<f32>,\n    uLightViewProj: mat4x4<f32>,\n    uSceneTime: f32,\n    uWindDirection: vec2<f32>,\n    uWindSpeed: f32,\n    uWindGust: f32,\n    uWindTime: f32,\n    uWindSpatialPhase: vec2<f32>,\n}","struct Uniforms {\n    uHasTangents: i32,\n    uUvScale: vec2<f32>,\n    uUvOffset: vec2<f32>,\n    uShared: vec4<f32>,\n    uModel: mat4x4<f32>,\n    uTint: vec3<f32>,\n}","struct gl_PerVertex {\n    @builtin(position) gl_Position: vec4<f32>,\n    gl_PointSize: f32,\n}","struct VertexOutput {\n    @location(2) member: vec3<f32>,\n    @location(0) member_1: vec3<f32>,\n    @location(5) member_2: vec4<f32>,\n    @location(1) @interpolate(perspective, centroid) member_3: vec3<f32>,\n    @location(3) member_4: f32,\n    @location(4) @interpolate(perspective, centroid) member_5: f32,\n    @location(6) member_6: vec3<f32>,\n    @location(7) member_7: vec3<f32>,\n    @location(8) @interpolate(perspective, centroid) member_8: f32,\n    @location(9) member_9: f32,\n    @location(10) member_10: f32,\n    @location(11) member_11: vec4<f32>,\n    @location(12) member_12: f32,\n    @location(13) member_13: f32,\n    @location(14) member_14: f32,\n    @location(15) @interpolate(flat) member_15: i32,\n    @builtin(position) gl_Position: vec4<f32>,\n}","@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);","fn channelBend(_worldPos: ptr<function, vec3<f32>>, _sway: ptr<function, f32>) -> vec3<f32> {\nvar _phase: f32;\nvar _bend: f32;\nif ((*_sway) <= 0f) {\nreturn (*_worldPos);\n}\n_phase = (dot((*_worldPos).xz, unnamed.uWindSpatialPhase) + unnamed.uWindTime);\n_bend = (((unnamed.uWindSpeed + unnamed.uWindGust) * sin(_phase)) * (*_sway));\nreturn vec3<f32>(((*_worldPos)[0u] + (unnamed.uWindDirection[0u] * _bend)), (*_worldPos)[1u], ((*_worldPos)[2u] + (unnamed.uWindDirection[1u] * _bend)));\n}","fn main_1() {\nvar _baseNormal: vec3<f32>;","var _basePosition: vec3<f32>;","var _local: vec4<f32>;\nvar _localNormal: vec3<f32>;","var _localTangent: vec3<f32>;\nvar _model: mat4x4<f32>;","var _tint: vec3<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _worldNormal: vec3<f32>;\nvar _worldTangent: vec3<f32>;\nvar _folds: f32;\nvar _lightPos: vec4<f32>;\n_baseNormal = aNormal_1;\n_basePosition = aPosition_1;","let _e = _basePosition;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_localNormal = _baseNormal;\n_localTangent = aTangent_1.xyz;\n_model = unnamed_1.uModel;\n_tint = unnamed_1.uTint;\n_world = (_model * _local);\n_param = _world.xyz;\n_param1 = aChannel_1[0u];\nlet _e1 = channelBend((&_param), (&_param1));\n_bent = _e1;\nlet _e2 = _bent;\n_world = vec4<f32>(_e2.x, _e2.y, _e2.z, _world[3u]);\nlet _e3 = _model;\n_worldNormal = (mat3x3<f32>(_e3[0].xyz, _e3[1].xyz, _e3[2].xyz) * _localNormal);\nlet _e4 = _model;\n_worldTangent = (mat3x3<f32>(_e4[0].xyz, _e4[1].xyz, _e4[2].xyz) * _localTangent);\n_folds = 0f;\nvWorldPos = _world.xyz;\nvNormal = _worldNormal;\n_lightPos = (unnamed.uLightViewProj * _world);\nlet _e5 = (_lightPos.xyz / vec3(max(_lightPos[3u], 0.000001f)));\nvLightPos = vec4<f32>(_e5.x, _e5.y, _e5.z, (1f + _folds));\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e6 = ((aUv_1.xy * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e6.x, _e6.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e7 = _worldTangent;\nvTangent = vec4<f32>(_e7.x, _e7.y, _e7.z, aTangent_1[3u]);\nvSkyDirect = aChannel_1[1u];\nvAlpha = aChannel_1[2u];\nvThickness = aChannel_1[3u];\nvHasTangents = unnamed_1.uHasTangents;","unnamed_2.gl_Position = (unnamed.uViewProj * _world);\nreturn;\n}","@vertex \nfn main(@location(1) aNormal: vec3<f32>, @location(0) aPosition: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(13) aChannel: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32, @location(8) aGrain: f32, @location(9) aRelief: f32) -> VertexOutput {\naNormal_1 = aNormal;\naPosition_1 = aPosition;\naTangent_1 = aTangent;\naChannel_1 = aChannel;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\naGrain_1 = aGrain;\naRelief_1 = aRelief;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}","@id(0) override SKIN_EIGHT: bool = false;\n@id(1) override CLOTH_BOUND: bool = false;","var<private> clothFolds: f32;\n@group(0) @binding(16) \nvar uJointPalette_t: texture_2d<f32>;\nvar<private> aJoints_1: vec4<f32>;\nvar<private> aWeights_1: vec4<f32>;\nvar<private> aJoints2_1: vec4<f32>;\nvar<private> aWeights2_1: vec4<f32>;\n@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\n@group(0) @binding(20) \nvar uClothParticles_t: texture_2d<f32>;\n@group(0) @binding(22) \nvar uClothRest_t: texture_2d<f32>;\n@group(0) @binding(18) \nvar uClothBinding_t: texture_2d<f32>;\nvar<private> gl_VertexIndex_1: i32;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uJointPalette_s: sampler;\n@group(0) @binding(19) \nvar uClothBinding_s: sampler;\n@group(0) @binding(21) \nvar uClothParticles_s: sampler;\n@group(0) @binding(23) \nvar uClothRest_s: sampler;","fn clothTexel(_i: ptr<function, i32>, _width: ptr<function, i32>) -> vec2<i32> {\nlet _e = (*_i);\nlet _e1 = (*_width);\nreturn vec2<i32>((_e - (i32(floor((f32(_e) / f32(_e1)))) * _e1)), ((*_i) / (*_width)));\n}","fn clothParticle(_i: ptr<function, i32>) -> vec3<f32> {\nvar _param: i32;\nvar _param1: i32;\nlet _e = textureDimensions(uClothParticles_t, 0i);\n_param = (*_i);\n_param1 = vec2<i32>(_e).x;\nlet _e1 = clothTexel((&_param), (&_param1));\nreturn textureLoad(uClothParticles_t, _e1, 0i).xyz;\n}","fn clothLean(_i: ptr<function, i32>, _at: ptr<function, vec3<f32>>, _p: ptr<function, vec3<f32>>, _share: ptr<function, f32>, _turn: ptr<function, mat3x3<f32>>, _drawn: ptr<function, vec3<f32>>) -> f32 {\nvar _width: i32;\nvar _four: vec4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _was: vec4<f32>;\nvar _param2: i32;\nvar _param3: i32;\nvar _faced: vec3<f32>;\nvar _param4: i32;\nvar _param5: i32;\nvar _edge: vec3<f32>;\nvar _param6: i32;\nvar _param7: i32;\nvar _n: vec3<f32>;\nvar _param8: i32;\nvar _param9: i32;\nvar _size: f32;","var _say: f32;\nvar _t: vec3<f32>;\n_width = vec2<i32>(textureDimensions(uClothRest_t, 0i)).x;\n_param = ((*_i) * 3i);\n_param1 = _width;\nlet _e = clothTexel((&_param), (&_param1));\n_four = textureLoad(uClothRest_t, _e, 0i);\n_param2 = (((*_i) * 3i) + 1i);\n_param3 = _width;\nlet _e1 = clothTexel((&_param2), (&_param3));\n_was = textureLoad(uClothRest_t, _e1, 0i);\n_param4 = (((*_i) * 3i) + 2i);\n_param5 = _width;\nlet _e2 = clothTexel((&_param4), (&_param5));\n_faced = textureLoad(uClothRest_t, _e2, 0i).xyz;\n_param6 = i32(_four[2u]);","let _e3 = clothParticle((&_param6));\n_param7 = i32(_four[0u]);\nlet _e4 = clothParticle((&_param7));\n_edge = (_e3 - _e4);\nlet _e5 = _edge;\n_param8 = i32(_four[3u]);\nlet _e6 = clothParticle((&_param8));\n_param9 = i32(_four[1u]);\nlet _e7 = clothParticle((&_param9));\n_n = cross(_e5, (_e6 - _e7));\n_size = length(_n);\n_say = ((*_share) * min(1f, (_size * _was[3u])));\n_n = (_n / vec3(max(_size, 0.000000000001f)));\n_t = (_edge / vec3(max(length(_edge), 0.000000000001f)));\nlet _e8 = _t;\nlet _e9 = cross(_n, _t);\nlet _e10 = _n;\nlet _e11 = _was.xyz;\nlet _e12 = cross(_faced, _was.xyz);\nlet _e13 = _faced;\nlet _e14 = ((mat3x3<f32>(vec3<f32>(_e8.x, _e8.y, _e8.z), vec3<f32>(_e9.x, _e9.y, _e9.z), vec3<f32>(_e10.x, _e10.y, _e10.z)) * transpose(mat3x3<f32>(vec3<f32>(_e11.x, _e11.y, _e11.z), vec3<f32>(_e12.x, _e12.y, _e12.z), vec3<f32>(_e13.x, _e13.y, _e13.z)))) * _say);\nlet _e15 = (*_turn);\n(*_turn) = mat3x3<f32>((_e15[0] + _e14[0]), (_e15[1] + _e14[1]), (_e15[2] + _e14[2]));\n(*_drawn) = ((*_drawn) + (_n * (dot(((*_at) - (*_p)), _n) * _say)));\nreturn _say;\n}","fn clothSqueezed(_i: ptr<function, i32>) -> f32 {\nvar _param: i32;\nvar _param1: i32;\nlet _e = textureDimensions(uClothParticles_t, 0i);\n_param = (*_i);\n_param1 = vec2<i32>(_e).x;\nlet _e1 = clothTexel((&_param), (&_param1));\nreturn textureLoad(uClothParticles_t, _e1, 0i).w;\n}","fn clothPlace(_position: ptr<function, vec3<f32>>, _turn: ptr<function, mat3x3<f32>>) -> f32 {\nvar _bindingWidth: i32;\nvar _indices: vec4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _at: vec2<f32>;","var _param2: i32;\nvar _param3: i32;\nvar _off: vec3<f32>;\nvar _param4: i32;\nvar _param5: i32;\nvar _a: i32;\nvar _b: i32;\nvar _c: i32;\nvar _pa: vec3<f32>;\nvar _param6: i32;\nvar _pb: vec3<f32>;\nvar _param7: i32;\nvar _pc: vec3<f32>;\nvar _param8: i32;\nvar _by: vec3<f32>;\nvar _p: vec3<f32>;\nvar _share: vec3<f32>;\nvar _param9: i32;\nvar _param10: i32;","var _param11: i32;\nvar _leaned: mat3x3<f32>;\nvar _drawn: vec3<f32>;\nvar _say: f32;\nvar _param12: i32;\nvar _param13: vec3<f32>;\nvar _param14: vec3<f32>;","var _param15: f32;\nvar _param16: mat3x3<f32>;\nvar _param17: vec3<f32>;\nvar _param18: i32;\nvar _param19: vec3<f32>;\nvar _param20: vec3<f32>;\nvar _param21: f32;\nvar _param22: mat3x3<f32>;\nvar _param23: vec3<f32>;\nvar _param24: i32;\nvar _param25: vec3<f32>;","var _param26: vec3<f32>;\nvar _param27: f32;\nvar _param28: mat3x3<f32>;\nvar _param29: vec3<f32>;\nvar _whole: f32;","_bindingWidth = vec2<i32>(textureDimensions(uClothBinding_t, 0i)).x;\n_param = (gl_VertexIndex_1 * 3i);","_param1 = _bindingWidth;\nlet _e = clothTexel((&_param), (&_param1));\n_indices = textureLoad(uClothBinding_t, _e, 0i);\n_param2 = ((gl_VertexIndex_1 * 3i) + 1i);\n_param3 = _bindingWidth;\nlet _e1 = clothTexel((&_param2), (&_param3));\n_at = textureLoad(uClothBinding_t, _e1, 0i).xy;\n_param4 = ((gl_VertexIndex_1 * 3i) + 2i);\n_param5 = _bindingWidth;\nlet _e2 = clothTexel((&_param4), (&_param5));\n_off = textureLoad(uClothBinding_t, _e2, 0i).xyz;\n_a = i32(_indices[0u]);\n_b = i32(_indices[1u]);\n_c = i32(_indices[2u]);\n_param6 = _a;\nlet _e3 = clothParticle((&_param6));\n_pa = _e3;\nif ((_a == _b) && (_b == _c)) {\n(*_position) = _pa;\n(*_turn) = mat3x3<f32>(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3<f32>(0f, 0f, 1f));\nreturn _indices[3u];\n}\n_param7 = _b;\nlet _e4 = clothParticle((&_param7));\n_pb = _e4;","_param8 = _c;\nlet _e5 = clothParticle((&_param8));\n_pc = _e5;\n_by = vec3<f32>(((1f - _at[0u]) - _at[1u]), _at[0u], _at[1u]);\n_p = (((_pa * _by[0u]) + (_pb * _by[1u])) + (_pc * _by[2u]));\n_share = max(_by, vec3<f32>(0f, 0f, 0f));\n_share = (_share / vec3(((_share[0u] + _share[1u]) + _share[2u])));\nlet _e6 = _share;\n_param9 = _a;","let _e7 = clothSqueezed((&_param9));\n_param10 = _b;\nlet _e8 = clothSqueezed((&_param10));\n_param11 = _c;\nlet _e9 = clothSqueezed((&_param11));\nclothFolds = dot(_e6, vec3<f32>(_e7, _e8, _e9));\n_leaned = mat3x3<f32>(vec3<f32>(0f, 0f, 0f), vec3<f32>(0f, 0f, 0f), vec3<f32>(0f, 0f, 0f));\n_drawn = vec3<f32>(0f, 0f, 0f);\n_param12 = _a;\n_param13 = _pa;\n_param14 = _p;\n_param15 = _share[0u];","_param16 = _leaned;\n_param17 = _drawn;\nlet _e10 = clothLean((&_param12), (&_param13), (&_param14), (&_param15), (&_param16), (&_param17));\n_leaned = _param16;\n_drawn = _param17;\n_say = _e10;\n_param18 = _b;\n_param19 = _pb;\n_param20 = _p;\n_param21 = _share[1u];\n_param22 = _leaned;\n_param23 = _drawn;\nlet _e11 = clothLean((&_param18), (&_param19), (&_param20), (&_param21), (&_param22), (&_param23));\n_leaned = _param22;\n_drawn = _param23;\n_say = (_say + _e11);\n_param24 = _c;\n_param25 = _pc;\n_param26 = _p;","_param27 = _share[2u];\n_param28 = _leaned;\n_param29 = _drawn;\nlet _e12 = clothLean((&_param24), (&_param25), (&_param26), (&_param27), (&_param28), (&_param29));\n_leaned = _param28;\n_drawn = _param29;\n_say = (_say + _e12);\n_whole = (1f / max(_say, 0.000001f));\n(*_turn) = (_leaned * _whole);\n(*_position) = ((_p + (_drawn * (_whole * 0.5f))) + ((*_turn) * _off));\nreturn _indices[3u];\n}","fn jointMatrix(_index: ptr<function, i32>) -> mat4x4<f32> {\nvar _x: i32;\n_x = ((*_index) * 4i);\nlet _e = textureLoad(uJointPalette_t, vec2<i32>(_x, 0i), 0i);\nlet _e1 = textureLoad(uJointPalette_t, vec2<i32>((_x + 1i), 0i), 0i);\nlet _e2 = textureLoad(uJointPalette_t, vec2<i32>((_x + 2i), 0i), 0i);\nlet _e3 = textureLoad(uJointPalette_t, vec2<i32>((_x + 3i), 0i), 0i);\nreturn mat4x4<f32>(vec4<f32>(_e.x, _e.y, _e.z, _e.w), vec4<f32>(_e1.x, _e1.y, _e1.z, _e1.w), vec4<f32>(_e2.x, _e2.y, _e2.z, _e2.w), vec4<f32>(_e3.x, _e3.y, _e3.z, _e3.w));\n}","fn quatMul(_a: ptr<function, vec4<f32>>, _b: ptr<function, vec4<f32>>) -> vec4<f32> {\nlet _e = ((((*_b).xyz * (*_a)[3u]) + ((*_a).xyz * (*_b)[3u])) + cross((*_a).xyz, (*_b).xyz));","return vec4<f32>(_e.x, _e.y, _e.z, (((*_a)[3u] * (*_b)[3u]) - dot((*_a).xyz, (*_b).xyz)));\n}","fn jointRotation(_m: ptr<function, mat4x4<f32>>) -> vec4<f32> {\nvar _x: vec3<f32>;\nvar _y: vec3<f32>;\nvar _z: vec3<f32>;\nvar _trace: f32;\nvar _s: f32;\nvar _s1: f32;\nvar _s2: f32;\nvar _s3: f32;\nvar _phi: bool;\n_x = normalize((*_m)[0].xyz);\n_y = normalize((*_m)[1].xyz);\n_z = normalize((*_m)[2].xyz);\n_trace = ((_x[0u] + _y[1u]) + _z[2u]);\nif (_trace > 0f) {\n_s = (sqrt((_trace + 1f)) * 2f);","return vec4<f32>(((_y[2u] - _z[1u]) / _s), ((_z[0u] - _x[2u]) / _s), ((_x[1u] - _y[0u]) / _s), (0.25f * _s));\n}\nlet _e = (_x[0u] > _y[1u]);\n_phi = _e;\nif _e {\n_phi = (_x[0u] > _z[2u]);","}\nif _phi {\n_s1 = (sqrt((((1f + _x[0u]) - _y[1u]) - _z[2u])) * 2f);\nreturn vec4<f32>((0.25f * _s1), ((_y[0u] + _x[1u]) / _s1), ((_z[0u] + _x[2u]) / _s1), ((_y[2u] - _z[1u]) / _s1));\n}\nif (_y[1u] > _z[2u]) {\n_s2 = (sqrt((((1f + _y[1u]) - _x[0u]) - _z[2u])) * 2f);\nreturn vec4<f32>(((_y[0u] + _x[1u]) / _s2), (0.25f * _s2), ((_z[1u] + _y[2u]) / _s2), ((_z[0u] - _x[2u]) / _s2));\n}\n_s3 = (sqrt((((1f + _z[2u]) - _x[0u]) - _y[1u])) * 2f);\nreturn vec4<f32>(((_z[0u] + _x[2u]) / _s3), ((_z[1u] + _y[2u]) / _s3), (0.25f * _s3), ((_x[1u] - _y[0u]) / _s3));\n}","fn blendDual(_index: ptr<function, i32>, _weight: ptr<function, f32>, _pivot: ptr<function, vec4<f32>>, _real: ptr<function, vec4<f32>>, _dual: ptr<function, vec4<f32>>, _scale: ptr<function, f32>) {\nvar _m: mat4x4<f32>;\nvar _param: i32;\nvar _q: vec4<f32>;\nvar _param1: mat4x4<f32>;\nvar _param2: vec4<f32>;\nvar _param3: vec4<f32>;\n_param = (*_index);\nlet _e = jointMatrix((&_param));\n_m = _e;\n_param1 = _m;","let _e1 = jointRotation((&_param1));\n_q = _e1;\nif (dot(_q, (*_pivot)) < 0f) {","_q = -(_q);\n}\n(*_real) = ((*_real) + (_q * (*_weight)));\nlet _e2 = _m[3].xyz;\n_param2 = vec4<f32>(_e2.x, _e2.y, _e2.z, 0f);\n_param3 = _q;\nlet _e3 = quatMul((&_param2), (&_param3));","(*_dual) = ((*_dual) + (_e3 * (0.5f * (*_weight))));\n(*_scale) = ((*_scale) + (length(_m[0].xyz) * (*_weight)));\nreturn;\n}","fn skinDualMatrix() -> mat4x4<f32> {\nvar _pivot: vec4<f32>;\nvar _param: i32;\nvar _param1: mat4x4<f32>;\nvar _real: vec4<f32>;\nvar _dual: vec4<f32>;\nvar _scale: f32;\nvar _param2: i32;\nvar _param3: f32;\nvar _param4: vec4<f32>;\nvar _param5: vec4<f32>;\nvar _param6: vec4<f32>;\nvar _param7: f32;\nvar _param8: i32;\nvar _param9: f32;\nvar _param10: vec4<f32>;\nvar _param11: vec4<f32>;\nvar _param12: vec4<f32>;\nvar _param13: f32;\nvar _param14: i32;","var _param15: f32;\nvar _param16: vec4<f32>;\nvar _param17: vec4<f32>;\nvar _param18: vec4<f32>;\nvar _param19: f32;\nvar _param20: i32;\nvar _param21: f32;\nvar _param22: vec4<f32>;\nvar _param23: vec4<f32>;\nvar _param24: vec4<f32>;\nvar _param25: f32;","var _param26: i32;\nvar _param27: f32;\nvar _param28: vec4<f32>;\nvar _param29: vec4<f32>;\nvar _param30: vec4<f32>;\nvar _param31: f32;\nvar _param32: i32;\nvar _param33: f32;\nvar _param34: vec4<f32>;\nvar _param35: vec4<f32>;","var _param36: vec4<f32>;\nvar _param37: f32;\nvar _param38: i32;\nvar _param39: f32;\nvar _param40: vec4<f32>;\nvar _param41: vec4<f32>;\nvar _param42: vec4<f32>;\nvar _param43: f32;\nvar _param44: i32;\nvar _param45: f32;\nvar _param46: vec4<f32>;\nvar _param47: vec4<f32>;\nvar _param48: vec4<f32>;\nvar _param49: f32;","var _size: f32;","var _q: vec4<f32>;\nvar _d: vec4<f32>;\nvar _t: vec3<f32>;\nvar _param50: vec4<f32>;\nvar _param51: vec4<f32>;\nvar _xx: f32;\nvar _yy: f32;\nvar _zz: f32;\nvar _xy: f32;\nvar _xz: f32;\nvar _yz: f32;\nvar _wx: f32;\nvar _wy: f32;\nvar _wz: f32;\n_param = i32(aJoints_1[0u]);\nlet _e = jointMatrix((&_param));\n_param1 = _e;\nlet _e1 = jointRotation((&_param1));\n_pivot = _e1;\n_real = vec4<f32>(0f, 0f, 0f, 0f);\n_dual = vec4<f32>(0f, 0f, 0f, 0f);\n_scale = 0f;","_param2 = i32(aJoints_1[0u]);\n_param3 = aWeights_1[0u];\n_param4 = _pivot;\n_param5 = _real;\n_param6 = _dual;","_param7 = _scale;\nblendDual((&_param2), (&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\n_real = _param5;\n_dual = _param6;\n_scale = _param7;\n_param8 = i32(aJoints_1[1u]);\n_param9 = aWeights_1[1u];\n_param10 = _pivot;\n_param11 = _real;\n_param12 = _dual;\n_param13 = _scale;\nblendDual((&_param8), (&_param9), (&_param10), (&_param11), (&_param12), (&_param13));\n_real = _param11;\n_dual = _param12;\n_scale = _param13;\n_param14 = i32(aJoints_1[2u]);\n_param15 = aWeights_1[2u];\n_param16 = _pivot;\n_param17 = _real;\n_param18 = _dual;\n_param19 = _scale;\nblendDual((&_param14), (&_param15), (&_param16), (&_param17), (&_param18), (&_param19));\n_real = _param17;\n_dual = _param18;\n_scale = _param19;\n_param20 = i32(aJoints_1[3u]);\n_param21 = aWeights_1[3u];","_param22 = _pivot;\n_param23 = _real;\n_param24 = _dual;\n_param25 = _scale;\nblendDual((&_param20), (&_param21), (&_param22), (&_param23), (&_param24), (&_param25));\n_real = _param23;\n_dual = _param24;\n_scale = _param25;","if SKIN_EIGHT {","_param26 = i32(aJoints2_1[0u]);\n_param27 = aWeights2_1[0u];\n_param28 = _pivot;\n_param29 = _real;\n_param30 = _dual;\n_param31 = _scale;\nblendDual((&_param26), (&_param27), (&_param28), (&_param29), (&_param30), (&_param31));\n_real = _param29;\n_dual = _param30;\n_scale = _param31;\n_param32 = i32(aJoints2_1[1u]);\n_param33 = aWeights2_1[1u];\n_param34 = _pivot;\n_param35 = _real;\n_param36 = _dual;\n_param37 = _scale;\nblendDual((&_param32), (&_param33), (&_param34), (&_param35), (&_param36), (&_param37));\n_real = _param35;\n_dual = _param36;\n_scale = _param37;\n_param38 = i32(aJoints2_1[2u]);","_param39 = aWeights2_1[2u];\n_param40 = _pivot;\n_param41 = _real;\n_param42 = _dual;\n_param43 = _scale;\nblendDual((&_param38), (&_param39), (&_param40), (&_param41), (&_param42), (&_param43));\n_real = _param41;\n_dual = _param42;\n_scale = _param43;\n_param44 = i32(aJoints2_1[3u]);\n_param45 = aWeights2_1[3u];\n_param46 = _pivot;\n_param47 = _real;\n_param48 = _dual;","_param49 = _scale;\nblendDual((&_param44), (&_param45), (&_param46), (&_param47), (&_param48), (&_param49));\n_real = _param47;\n_dual = _param48;\n_scale = _param49;","_size = max(length(_real), 0.00000001f);\n_q = (_real / vec4(_size));\n_d = (_dual / vec4(_size));","let _e2 = -(_q.xyz);\nlet _e3 = _q[3u];\n_param50 = _d;\n_param51 = vec4<f32>(_e2.x, _e2.y, _e2.z, _e3);\nlet _e4 = quatMul((&_param50), (&_param51));\n_t = (_e4.xyz * 2f);\n_xx = (_q[0u] * _q[0u]);\n_yy = (_q[1u] * _q[1u]);\n_zz = (_q[2u] * _q[2u]);\n_xy = (_q[0u] * _q[1u]);\n_xz = (_q[0u] * _q[2u]);\n_yz = (_q[1u] * _q[2u]);\n_wx = (_q[3u] * _q[0u]);\n_wy = (_q[3u] * _q[1u]);\n_wz = (_q[3u] * _q[2u]);\nlet _e5 = (vec4<f32>((1f - (2f * (_yy + _zz))), (2f * (_xy + _wz)), (2f * (_xz - _wy)), 0f) * _scale);\nlet _e6 = (vec4<f32>((2f * (_xy - _wz)), (1f - (2f * (_xx + _zz))), (2f * (_yz + _wx)), 0f) * _scale);\nlet _e7 = (vec4<f32>((2f * (_xz + _wy)), (2f * (_yz - _wx)), (1f - (2f * (_xx + _yy))), 0f) * _scale);\nlet _e8 = _t;\nlet _e9 = vec4<f32>(_e8.x, _e8.y, _e8.z, 1f);\nreturn mat4x4<f32>(vec4<f32>(_e5.x, _e5.y, _e5.z, _e5.w), vec4<f32>(_e6.x, _e6.y, _e6.z, _e6.w), vec4<f32>(_e7.x, _e7.y, _e7.z, _e7.w), vec4<f32>(_e9.x, _e9.y, _e9.z, _e9.w));\n}","fn skinDual() -> bool {\nreturn (textureLoad(uJointPalette_t, vec2<i32>(0i, 1i), 0i).x > 0.5f);\n}","fn skinMatrix() -> mat4x4<f32> {\nvar _m: mat4x4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;\nvar _param3: i32;","var _param4: i32;\nvar _param5: i32;\nvar _param6: i32;\nvar _param7: i32;","let _e = skinDual();\nif _e {\nlet _e1 = skinDualMatrix();","return _e1;\n}\n_param = i32(aJoints_1[0u]);\nlet _e2 = jointMatrix((&_param));\nlet _e3 = (_e2 * aWeights_1[0u]);\n_param1 = i32(aJoints_1[1u]);\nlet _e4 = jointMatrix((&_param1));\nlet _e5 = (_e4 * aWeights_1[1u]);\nlet _e6 = mat4x4<f32>((_e3[0] + _e5[0]), (_e3[1] + _e5[1]), (_e3[2] + _e5[2]), (_e3[3] + _e5[3]));\n_param2 = i32(aJoints_1[2u]);\nlet _e7 = jointMatrix((&_param2));\nlet _e8 = (_e7 * aWeights_1[2u]);\nlet _e9 = mat4x4<f32>((_e6[0] + _e8[0]), (_e6[1] + _e8[1]), (_e6[2] + _e8[2]), (_e6[3] + _e8[3]));\n_param3 = i32(aJoints_1[3u]);\nlet _e10 = jointMatrix((&_param3));\nlet _e11 = (_e10 * aWeights_1[3u]);","_m = mat4x4<f32>((_e9[0] + _e11[0]), (_e9[1] + _e11[1]), (_e9[2] + _e11[2]), (_e9[3] + _e11[3]));","_param4 = i32(aJoints2_1[0u]);\nlet _e12 = jointMatrix((&_param4));\nlet _e13 = (_e12 * aWeights2_1[0u]);\n_param5 = i32(aJoints2_1[1u]);\nlet _e14 = jointMatrix((&_param5));\nlet _e15 = (_e14 * aWeights2_1[1u]);","let _e16 = mat4x4<f32>((_e13[0] + _e15[0]), (_e13[1] + _e15[1]), (_e13[2] + _e15[2]), (_e13[3] + _e15[3]));\n_param6 = i32(aJoints2_1[2u]);\nlet _e17 = jointMatrix((&_param6));\nlet _e18 = (_e17 * aWeights2_1[2u]);\nlet _e19 = mat4x4<f32>((_e16[0] + _e18[0]), (_e16[1] + _e18[1]), (_e16[2] + _e18[2]), (_e16[3] + _e18[3]));\n_param7 = i32(aJoints2_1[3u]);\nlet _e20 = jointMatrix((&_param7));\nlet _e21 = (_e20 * aWeights2_1[3u]);\nlet _e22 = mat4x4<f32>((_e19[0] + _e21[0]), (_e19[1] + _e21[1]), (_e19[2] + _e21[2]), (_e19[3] + _e21[3]));\nlet _e23 = _m;\n_m = mat4x4<f32>((_e23[0] + _e22[0]), (_e23[1] + _e22[1]), (_e23[2] + _e22[2]), (_e23[3] + _e22[3]));","return _m;\n}","var _skin: mat4x4<f32>;\nvar _local: vec4<f32>;\nvar _localNormal: vec3<f32>;","var _tint: vec3<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _worldNormal: vec3<f32>;\nvar _worldTangent: vec3<f32>;\nvar _folds: f32;","var _follow: f32;\nvar _clothPosition: vec3<f32>;\nvar _turn: mat3x3<f32>;","var _param2: vec3<f32>;\nvar _param3: mat3x3<f32>;","var _lightPos: vec4<f32>;\nclothFolds = 0f;\n_baseNormal = aNormal_1;\n_basePosition = aPosition_1;","let _e = skinMatrix();\n_skin = _e;\nlet _e1 = _basePosition;\n_local = (_skin * vec4<f32>(_e1.x, _e1.y, _e1.z, 1f));\nlet _e2 = _skin;","_localNormal = (mat3x3<f32>(_e2[0].xyz, _e2[1].xyz, _e2[2].xyz) * _baseNormal);\nlet _e3 = _skin;\n_localTangent = (mat3x3<f32>(_e3[0].xyz, _e3[1].xyz, _e3[2].xyz) * aTangent_1.xyz);\n_model = unnamed_1.uModel;\n_tint = unnamed_1.uTint;\n_world = (_model * _local);\n_param = _world.xyz;\n_param1 = aChannel_1[0u];\nlet _e4 = channelBend((&_param), (&_param1));\n_bent = _e4;\nlet _e5 = _bent;\n_world = vec4<f32>(_e5.x, _e5.y, _e5.z, _world[3u]);\nlet _e6 = _model;","_worldNormal = (mat3x3<f32>(_e6[0].xyz, _e6[1].xyz, _e6[2].xyz) * _localNormal);\nlet _e7 = _model;\n_worldTangent = (mat3x3<f32>(_e7[0].xyz, _e7[1].xyz, _e7[2].xyz) * _localTangent);\n_folds = 0f;","if CLOTH_BOUND {","let _e8 = clothPlace((&_param2), (&_param3));\n_clothPosition = _param2;\n_turn = _param3;\n_follow = _e8;\nlet _e9 = mix(_world.xyz, _clothPosition, vec3(_follow));","_world = vec4<f32>(_e9.x, _e9.y, _e9.z, _world[3u]);\n_worldNormal = normalize(mix(_worldNormal, (_turn * _baseNormal), vec3(_follow)));\n_worldTangent = mix(_worldTangent, (_turn * aTangent_1.xyz), vec3(_follow));\n_folds = (clothFolds * _follow);","vWorldPos = _world.xyz;\nvNormal = _worldNormal;\n_lightPos = (unnamed.uLightViewProj * _world);\nlet _e10 = (_lightPos.xyz / vec3(max(_lightPos[3u], 0.000001f)));\nvLightPos = vec4<f32>(_e10.x, _e10.y, _e10.z, (1f + _folds));\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e11 = ((aUv_1.xy * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e11.x, _e11.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e12 = _worldTangent;\nvTangent = vec4<f32>(_e12.x, _e12.y, _e12.z, aTangent_1[3u]);","vSkyDirect = aChannel_1[1u];\nvAlpha = aChannel_1[2u];\nvThickness = aChannel_1[3u];\nvHasTangents = unnamed_1.uHasTangents;","@vertex \nfn main(@location(11) aJoints: vec4<f32>, @location(12) aWeights: vec4<f32>, @location(14) aJoints2_: vec4<f32>, @location(15) aWeights2_: vec4<f32>, @builtin(vertex_index) gl_VertexIndex: u32, @location(1) aNormal: vec3<f32>, @location(0) aPosition: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(13) aChannel: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32, @location(8) aGrain: f32, @location(9) aRelief: f32) -> VertexOutput {\naJoints_1 = aJoints;\naWeights_1 = aWeights;\naJoints2_1 = aJoints2_;","aWeights2_1 = aWeights2_;\ngl_VertexIndex_1 = i32(gl_VertexIndex);\naNormal_1 = aNormal;\naPosition_1 = aPosition;\naTangent_1 = aTangent;\naChannel_1 = aChannel;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\naGrain_1 = aGrain;\naRelief_1 = aRelief;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}","struct Uniforms {\n    uHasTangents: i32,\n    uUvScale: vec2<f32>,\n    uUvOffset: vec2<f32>,\n    uShared: vec4<f32>,\n    uModel: mat4x4<f32>,\n    uTint: vec3<f32>,\n    uMorphActive: array<vec4<f32>, 8>,\n    uMorphTargetCount: i32,\n    uMorphTextureWidth: i32,\n    uMorphTurnStep: f32,\n}","@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\nvar<private> gl_VertexIndex_1: i32;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\n@group(0) @binding(16) \nvar uMorphDeltas_t: texture_2d<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uMorphDeltas_s: sampler;","fn morphTurn(_word: ptr<function, f32>) -> vec3<f32> {\nvar _bits: u32;\n_bits = (bitcast<u32>((*_word)) - 8388608u);\nreturn vec3<f32>(f32((bitcast<i32>((_bits & 1023u)) - 511i)), f32((bitcast<i32>(((_bits >> bitcast<u32>(10i)) & 1023u)) - 511i)), f32((bitcast<i32>(((_bits >> bitcast<u32>(20i)) & 1023u)) - 511i)));\n}","fn morphOffset(_normal: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _offset: vec3<f32>;\nvar _turn: vec3<f32>;\nvar _first: i32;\nvar _k: i32;\nvar _pair: vec4<f32>;\nvar _leaning: vec2<f32>;\nvar _local: vec2<f32>;","var _texel: i32;\nvar _at: vec2<i32>;\nvar _delta: vec4<f32>;\nvar _param: f32;\nvar _turned: vec3<f32>;","_offset = vec3<f32>(0f, 0f, 0f);\n_turn = vec3<f32>(0f, 0f, 0f);\n_first = (gl_VertexIndex_1 * unnamed_1.uMorphTargetCount);\n_k = 0i;\nloop {\nif (_k < 16i) {","_pair = (unnamed_1.uMorphActive[(_k >> bitcast<u32>(1i))]);","if ((_k & 1i) == 0i) {\n_local = _pair.xy;\n} else {\n_local = _pair.zw;\n}\n_leaning = _local;\nif (_leaning[0u] == 0f) {\nbreak;\n}\n_texel = (_first + i32(_leaning[1u]));\nlet _e = _texel;\nlet _e1 = unnamed_1.uMorphTextureWidth;\n_at = vec2<i32>((_e - (i32(floor((f32(_e) / f32(_e1)))) * _e1)), (_texel / unnamed_1.uMorphTextureWidth));\n_delta = textureLoad(uMorphDeltas_t, _at, 0i);\n_offset = (_offset + (_delta.xyz * _leaning[0u]));\nif (unnamed_1.uMorphTurnStep > 0f) {","_param = _delta[3u];\nlet _e2 = morphTurn((&_param));\n_turn = (_turn + (_e2 * _leaning[0u]));\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_k = (_k + 1i);\n}\n}\nif (unnamed_1.uMorphTurnStep > 0f) {","_turned = ((*_normal) + (_turn * unnamed_1.uMorphTurnStep));","_size = dot(_turned, _turned);\nif (_size > 0.00000001f) {\n(*_normal) = (_turned * inverseSqrt(_size));\n}\n}\nreturn _offset;\n}","var _param: vec3<f32>;\nvar _local: vec4<f32>;\nvar _localNormal: vec3<f32>;","var _tint: vec3<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: f32;","var _worldNormal: vec3<f32>;\nvar _worldTangent: vec3<f32>;\nvar _folds: f32;\nvar _lightPos: vec4<f32>;\n_baseNormal = aNormal_1;\nlet _e = aPosition_1;\n_param = _baseNormal;\nlet _e1 = morphOffset((&_param));\n_baseNormal = _param;\n_basePosition = (_e + _e1);\nlet _e2 = _basePosition;\n_local = vec4<f32>(_e2.x, _e2.y, _e2.z, 1f);\n_localNormal = _baseNormal;\n_localTangent = aTangent_1.xyz;\n_model = unnamed_1.uModel;\n_tint = unnamed_1.uTint;\n_world = (_model * _local);\n_param1 = _world.xyz;\n_param2 = aChannel_1[0u];\nlet _e3 = channelBend((&_param1), (&_param2));\n_bent = _e3;\nlet _e4 = _bent;\n_world = vec4<f32>(_e4.x, _e4.y, _e4.z, _world[3u]);\nlet _e5 = _model;\n_worldNormal = (mat3x3<f32>(_e5[0].xyz, _e5[1].xyz, _e5[2].xyz) * _localNormal);","let _e6 = _model;","_worldTangent = (mat3x3<f32>(_e6[0].xyz, _e6[1].xyz, _e6[2].xyz) * _localTangent);\n_folds = 0f;\nvWorldPos = _world.xyz;\nvNormal = _worldNormal;\n_lightPos = (unnamed.uLightViewProj * _world);\nlet _e7 = (_lightPos.xyz / vec3(max(_lightPos[3u], 0.000001f)));\nvLightPos = vec4<f32>(_e7.x, _e7.y, _e7.z, (1f + _folds));\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e8 = ((aUv_1.xy * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e8.x, _e8.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e9 = _worldTangent;\nvTangent = vec4<f32>(_e9.x, _e9.y, _e9.z, aTangent_1[3u]);","@vertex \nfn main(@builtin(vertex_index) gl_VertexIndex: u32, @location(1) aNormal: vec3<f32>, @location(0) aPosition: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(13) aChannel: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32, @location(8) aGrain: f32, @location(9) aRelief: f32) -> VertexOutput {\ngl_VertexIndex_1 = i32(gl_VertexIndex);\naNormal_1 = aNormal;\naPosition_1 = aPosition;\naTangent_1 = aTangent;\naChannel_1 = aChannel;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\naGrain_1 = aGrain;\naRelief_1 = aRelief;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}","var<private> clothFolds: f32;\n@group(0) @binding(16) \nvar uJointPalette_t: texture_2d<f32>;\nvar<private> aJoints_1: vec4<f32>;\nvar<private> aWeights_1: vec4<f32>;\nvar<private> aJoints2_1: vec4<f32>;\nvar<private> aWeights2_1: vec4<f32>;\n@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\nvar<private> gl_VertexIndex_1: i32;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\n@group(0) @binding(18) \nvar uMorphDeltas_t: texture_2d<f32>;\n@group(0) @binding(22) \nvar uClothParticles_t: texture_2d<f32>;\n@group(0) @binding(24) \nvar uClothRest_t: texture_2d<f32>;\n@group(0) @binding(20) \nvar uClothBinding_t: texture_2d<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uJointPalette_s: sampler;\n@group(0) @binding(19) \nvar uMorphDeltas_s: sampler;\n@group(0) @binding(21) \nvar uClothBinding_s: sampler;\n@group(0) @binding(23) \nvar uClothParticles_s: sampler;\n@group(0) @binding(25) \nvar uClothRest_s: sampler;","var _param: vec3<f32>;\nvar _skin: mat4x4<f32>;\nvar _local: vec4<f32>;\nvar _localNormal: vec3<f32>;","var _worldNormal: vec3<f32>;\nvar _worldTangent: vec3<f32>;\nvar _folds: f32;","var _param3: vec3<f32>;\nvar _param4: mat3x3<f32>;","var _lightPos: vec4<f32>;\nclothFolds = 0f;\n_baseNormal = aNormal_1;\nlet _e = aPosition_1;\n_param = _baseNormal;\nlet _e1 = morphOffset((&_param));\n_baseNormal = _param;\n_basePosition = (_e + _e1);\nlet _e2 = skinMatrix();\n_skin = _e2;\nlet _e3 = _basePosition;\n_local = (_skin * vec4<f32>(_e3.x, _e3.y, _e3.z, 1f));\nlet _e4 = _skin;\n_localNormal = (mat3x3<f32>(_e4[0].xyz, _e4[1].xyz, _e4[2].xyz) * _baseNormal);\nlet _e5 = _skin;\n_localTangent = (mat3x3<f32>(_e5[0].xyz, _e5[1].xyz, _e5[2].xyz) * aTangent_1.xyz);\n_model = unnamed_1.uModel;\n_tint = unnamed_1.uTint;\n_world = (_model * _local);\n_param1 = _world.xyz;\n_param2 = aChannel_1[0u];\nlet _e6 = channelBend((&_param1), (&_param2));\n_bent = _e6;\nlet _e7 = _bent;\n_world = vec4<f32>(_e7.x, _e7.y, _e7.z, _world[3u]);\nlet _e8 = _model;\n_worldNormal = (mat3x3<f32>(_e8[0].xyz, _e8[1].xyz, _e8[2].xyz) * _localNormal);\nlet _e9 = _model;\n_worldTangent = (mat3x3<f32>(_e9[0].xyz, _e9[1].xyz, _e9[2].xyz) * _localTangent);\n_folds = 0f;","let _e10 = clothPlace((&_param3), (&_param4));\n_clothPosition = _param3;\n_turn = _param4;\n_follow = _e10;\nlet _e11 = mix(_world.xyz, _clothPosition, vec3(_follow));\n_world = vec4<f32>(_e11.x, _e11.y, _e11.z, _world[3u]);\n_worldNormal = normalize(mix(_worldNormal, (_turn * _baseNormal), vec3(_follow)));\n_worldTangent = mix(_worldTangent, (_turn * aTangent_1.xyz), vec3(_follow));\n_folds = (clothFolds * _follow);","vWorldPos = _world.xyz;\nvNormal = _worldNormal;\n_lightPos = (unnamed.uLightViewProj * _world);\nlet _e12 = (_lightPos.xyz / vec3(max(_lightPos[3u], 0.000001f)));\nvLightPos = vec4<f32>(_e12.x, _e12.y, _e12.z, (1f + _folds));\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e13 = ((aUv_1.xy * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e13.x, _e13.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e14 = _worldTangent;\nvTangent = vec4<f32>(_e14.x, _e14.y, _e14.z, aTangent_1[3u]);\nvSkyDirect = aChannel_1[1u];\nvAlpha = aChannel_1[2u];\nvThickness = aChannel_1[3u];\nvHasTangents = unnamed_1.uHasTangents;","struct ViewUniforms {\n    uViewProj: mat4x4<f32>,\n    uLightViewProj: mat4x4<f32>,\n    uSceneTime: f32,\n}","struct Uniforms {\n    uHasTangents: i32,\n    uUvScale: vec2<f32>,\n    uUvOffset: vec2<f32>,\n    uShared: vec4<f32>,\n}","@id(0) override LIGHTMAP_REGIONS: bool = false;","var<private> aNormal_1: vec3<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\nvar<private> aInstanceRow0_1: vec4<f32>;\nvar<private> aInstanceRow1_1: vec4<f32>;\nvar<private> aInstanceRow2_1: vec4<f32>;\nvar<private> aInstanceTint_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\n@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> aInstanceCell_1: vec4<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);","var _tint: vec3<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _worldNormal: vec3<f32>;\nvar _worldTangent: vec3<f32>;\nvar _folds: f32;\nvar _lightPos: vec4<f32>;","var _steps: f32;\nvar _offsetU: f32;","_baseNormal = aNormal_1;\n_basePosition = aPosition_1;","let _e = _basePosition;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_localNormal = _baseNormal;\n_localTangent = aTangent_1.xyz;\n_model = mat4x4<f32>(vec4<f32>(aInstanceRow0_1[0u], aInstanceRow1_1[0u], aInstanceRow2_1[0u], 0f), vec4<f32>(aInstanceRow0_1[1u], aInstanceRow1_1[1u], aInstanceRow2_1[1u], 0f), vec4<f32>(aInstanceRow0_1[2u], aInstanceRow1_1[2u], aInstanceRow2_1[2u], 0f), vec4<f32>(aInstanceRow0_1[3u], aInstanceRow1_1[3u], aInstanceRow2_1[3u], 1f));\n_tint = aInstanceTint_1.xyz;","if LIGHTMAP_REGIONS {","_tint = vec3<f32>(1f, 1f, 1f);","_world = (_model * _local);\n_bent = _world.xyz;\nlet _e1 = _bent;\n_world = vec4<f32>(_e1.x, _e1.y, _e1.z, _world[3u]);\nlet _e2 = _model;\n_worldNormal = (mat3x3<f32>(_e2[0].xyz, _e2[1].xyz, _e2[2].xyz) * _localNormal);\nlet _e3 = _model;\n_worldTangent = (mat3x3<f32>(_e3[0].xyz, _e3[1].xyz, _e3[2].xyz) * _localTangent);\n_folds = 0f;\nvWorldPos = _world.xyz;\nvNormal = _worldNormal;\n_lightPos = (unnamed.uLightViewProj * _world);\nlet _e4 = (_lightPos.xyz / vec3(max(_lightPos[3u], 0.000001f)));\nvLightPos = vec4<f32>(_e4.x, _e4.y, _e4.z, (1f + _folds));","vColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e5 = ((((aUv_1.xy * aInstanceCell_1.xy) + aInstanceCell_1.zw) * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e5.x, _e5.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e6 = _worldTangent;\nvTangent = vec4<f32>(_e6.x, _e6.y, _e6.z, aTangent_1[3u]);\nvSkyDirect = 1f;","vAlpha = aInstanceTint_1[3u];\nvThickness = 1f;","_steps = floor((aInstanceTint_1[2u] * 0.5f));","_offsetU = (aInstanceTint_1[2u] - (2f * _steps));\nvGrain = (-1f - (((-1f - aGrain_1) * aInstanceTint_1[0u]) + _offsetU));","vRelief = (-1f - (((-1f - aRelief_1) * aInstanceTint_1[1u]) + aInstanceTint_1[3u]));\nvAlpha = (1f - (_steps / 64f));","vHasTangents = unnamed_1.uHasTangents;","@vertex \nfn main(@location(1) aNormal: vec3<f32>, @location(0) aPosition: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(11) aInstanceRow0_: vec4<f32>, @location(12) aInstanceRow1_: vec4<f32>, @location(13) aInstanceRow2_: vec4<f32>, @location(15) aInstanceTint: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(14) aInstanceCell: vec4<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32, @location(8) aGrain: f32, @location(9) aRelief: f32) -> VertexOutput {\naNormal_1 = aNormal;\naPosition_1 = aPosition;\naTangent_1 = aTangent;\naInstanceRow0_1 = aInstanceRow0_;\naInstanceRow1_1 = aInstanceRow1_;\naInstanceRow2_1 = aInstanceRow2_;\naInstanceTint_1 = aInstanceTint;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naInstanceCell_1 = aInstanceCell;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\naGrain_1 = aGrain;\naRelief_1 = aRelief;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}","struct Uniforms {\n    uHasTangents: i32,\n    uUvScale: vec2<f32>,\n    uUvOffset: vec2<f32>,\n    uShared: vec4<f32>,\n    uBoneClip: vec2<f32>,\n}","@group(0) @binding(16) \nvar uBonePlaces_t: texture_2d<f32>;\n@group(0) @binding(20) \nvar uInstanceClocks_t: texture_2d<f32>;\nvar<private> gl_InstanceIndex_1: i32;\n@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nvar<private> aGrain_1: f32;\n@group(0) @binding(18) \nvar uBoneTurns_t: texture_2d<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\nvar<private> aInstanceRow0_1: vec4<f32>;\nvar<private> aInstanceRow1_1: vec4<f32>;\nvar<private> aInstanceRow2_1: vec4<f32>;\nvar<private> aInstanceTint_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> aInstanceCell_1: vec4<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uBonePlaces_s: sampler;\n@group(0) @binding(19) \nvar uBoneTurns_s: sampler;\n@group(0) @binding(21) \nvar uInstanceClocks_s: sampler;","fn boneTurn(_q: ptr<function, vec4<f32>>, _v: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn ((*_v) + (cross((*_q).xyz, (cross((*_q).xyz, (*_v)) + ((*_v) * (*_q)[3u]))) * 2f));\n}","fn boneAnimate(_position: ptr<function, vec3<f32>>, _normal: ptr<function, vec3<f32>>, _tangent: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _size: vec2<i32>;\nvar _clocksWidth: i32;\nvar _clock: vec2<f32>;\nvar _moment: f32;\nvar _frames: f32;\nvar _wrapped: f32;\nvar _first: i32;\nvar _second: i32;\nvar _local: i32;\nvar _blend: f32;","var _bone: i32;\nvar _q0_: vec4<f32>;\nvar _q1_: vec4<f32>;\nvar _q: vec4<f32>;\nvar _place: vec3<f32>;\nvar _param: vec4<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec4<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec4<f32>;\nvar _param5: vec3<f32>;\n_size = vec2<i32>(textureDimensions(uBonePlaces_t, 0i));\n_clocksWidth = vec2<i32>(textureDimensions(uInstanceClocks_t, 0i)).x;\nlet _e = gl_InstanceIndex_1;\nlet _e1 = _clocksWidth;\n_clock = textureLoad(uInstanceClocks_t, vec2<i32>((_e - (i32(floor((f32(_e) / f32(_e1)))) * _e1)), (gl_InstanceIndex_1 / _clocksWidth)), 0i).xy;\n_moment = (((unnamed.uSceneTime * _clock[1u]) + _clock[0u]) * unnamed_1.uBoneClip[0u]);\n_frames = f32(_size[1u]);\n_wrapped = (_moment - (_frames * floor((_moment / _frames))));\n_first = min(i32(floor(_wrapped)), (_size[1u] - 1i));\nif ((_first + 1i) == _size[1u]) {\n_local = 0i;\n} else {\n_local = (_first + 1i);\n}\n_second = _local;\n_blend = clamp((_wrapped - f32(_first)), 0f, 1f);\n_bone = clamp(i32(floor((((-1f - aGrain_1) * unnamed_1.uBoneClip[1u]) + 0.5f))), 0i, (_size[0u] - 1i));\n_q0_ = textureLoad(uBoneTurns_t, vec2<i32>(_bone, _first), 0i);\n_q1_ = textureLoad(uBoneTurns_t, vec2<i32>(_bone, _second), 0i);\nif (dot(_q0_, _q1_) < 0f) {\n_q1_ = -(_q1_);\n}\n_q = normalize(mix(_q0_, _q1_, vec4(_blend)));","_place = mix(textureLoad(uBonePlaces_t, vec2<i32>(_bone, _first), 0i).xyz, textureLoad(uBonePlaces_t, vec2<i32>(_bone, _second), 0i).xyz, vec3(_blend));\n_param = _q;\n_param1 = (*_normal);\nlet _e2 = boneTurn((&_param), (&_param1));\n(*_normal) = _e2;","_param2 = _q;\n_param3 = (*_tangent);\nlet _e3 = boneTurn((&_param2), (&_param3));\n(*_tangent) = _e3;\n_param4 = _q;\n_param5 = (*_position);\nlet _e4 = boneTurn((&_param4), (&_param5));\nreturn (_e4 + _place);\n}","var _localTangent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _model: mat4x4<f32>;","let _e = _basePosition;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_localNormal = _baseNormal;\n_localTangent = aTangent_1.xyz;\n_param = _local.xyz;\n_param1 = _localNormal;\n_param2 = _localTangent;\nlet _e1 = boneAnimate((&_param), (&_param1), (&_param2));\n_localNormal = _param1;\n_localTangent = _param2;\n_local = vec4<f32>(_e1.x, _e1.y, _e1.z, 1f);\n_model = mat4x4<f32>(vec4<f32>(aInstanceRow0_1[0u], aInstanceRow1_1[0u], aInstanceRow2_1[0u], 0f), vec4<f32>(aInstanceRow0_1[1u], aInstanceRow1_1[1u], aInstanceRow2_1[1u], 0f), vec4<f32>(aInstanceRow0_1[2u], aInstanceRow1_1[2u], aInstanceRow2_1[2u], 0f), vec4<f32>(aInstanceRow0_1[3u], aInstanceRow1_1[3u], aInstanceRow2_1[3u], 1f));\n_tint = aInstanceTint_1.xyz;","_world = (_model * _local);\n_bent = _world.xyz;\nlet _e2 = _bent;\n_world = vec4<f32>(_e2.x, _e2.y, _e2.z, _world[3u]);\nlet _e3 = _model;\n_worldNormal = (mat3x3<f32>(_e3[0].xyz, _e3[1].xyz, _e3[2].xyz) * _localNormal);\nlet _e4 = _model;\n_worldTangent = (mat3x3<f32>(_e4[0].xyz, _e4[1].xyz, _e4[2].xyz) * _localTangent);\n_folds = 0f;\nvWorldPos = _world.xyz;\nvNormal = _worldNormal;\n_lightPos = (unnamed.uLightViewProj * _world);\nlet _e5 = (_lightPos.xyz / vec3(max(_lightPos[3u], 0.000001f)));\nvLightPos = vec4<f32>(_e5.x, _e5.y, _e5.z, (1f + _folds));\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e6 = ((((aUv_1.xy * aInstanceCell_1.xy) + aInstanceCell_1.zw) * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e6.x, _e6.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e7 = _worldTangent;\nvTangent = vec4<f32>(_e7.x, _e7.y, _e7.z, aTangent_1[3u]);\nvSkyDirect = 1f;","@vertex \nfn main(@builtin(instance_index) gl_InstanceIndex: u32, @location(8) aGrain: f32, @location(1) aNormal: vec3<f32>, @location(0) aPosition: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(11) aInstanceRow0_: vec4<f32>, @location(12) aInstanceRow1_: vec4<f32>, @location(13) aInstanceRow2_: vec4<f32>, @location(15) aInstanceTint: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(14) aInstanceCell: vec4<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32, @location(9) aRelief: f32) -> VertexOutput {\ngl_InstanceIndex_1 = i32(gl_InstanceIndex);\naGrain_1 = aGrain;\naNormal_1 = aNormal;\naPosition_1 = aPosition;\naTangent_1 = aTangent;\naInstanceRow0_1 = aInstanceRow0_;\naInstanceRow1_1 = aInstanceRow1_;\naInstanceRow2_1 = aInstanceRow2_;\naInstanceTint_1 = aInstanceTint;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naInstanceCell_1 = aInstanceCell;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\naRelief_1 = aRelief;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}"],"needs":["","-MODEL_SKIN +MODEL_SKIN","+MODEL_SKIN -SKIN_DIFFUSE +SKIN_DIFFUSE","+MODEL_SKIN +SKIN_DIFFUSE","-SURFACE_RELIEF +SURFACE_RELIEF","+SURFACE_RELIEF","+LAYER_LOOKS","-LAYER_LOOKS +LAYER_LOOKS","-WORLD_UVS +WORLD_UVS","+WORLD_UVS","+MODEL_CUSTOM","-MODEL_CUSTOM +MODEL_CUSTOM","-EMISSIVE_FLOW +EMISSIVE_FLOW","+EMISSIVE_FLOW","-EMISSIVE_FLOW","-LAYERED +LAYERED","+LAYERED","+MODEL_HAIR","-MODEL_HAIR +MODEL_HAIR","+MODEL_SKIN -SKIN_SCREEN +SKIN_SCREEN","+MODEL_SKIN +SKIN_SCREEN","-MODEL_FINISH +MODEL_FINISH","+MODEL_FINISH","-PHYSICAL_SPECULAR +PHYSICAL_SPECULAR","-MODEL_HAIR +MODEL_HAIR +PHYSICAL_SPECULAR","+MODEL_HAIR +PHYSICAL_SPECULAR","-MODEL_SKIN +MODEL_SKIN +PHYSICAL_SPECULAR","+MODEL_SKIN +PHYSICAL_SPECULAR","-MODEL_EYE +MODEL_EYE +PHYSICAL_SPECULAR","+MODEL_EYE +PHYSICAL_SPECULAR","+PHYSICAL_SPECULAR","-SKIN_SCREEN +SKIN_SCREEN","+SKIN_SCREEN","-SKIN_DIFFUSE +SKIN_DIFFUSE","+SKIN_DIFFUSE","+MODEL_ANISOTROPIC","+MODEL_SKIN","+MODEL_EYE","-MODEL_ANISOTROPIC +MODEL_ANISOTROPIC","-MODEL_EYE +MODEL_EYE","+SURFACE_MIRROR","-SURFACE_MIRROR +SURFACE_MIRROR","+MODEL_LIGHTMAP","-MODEL_LIGHTMAP +MODEL_LIGHTMAP","+MODEL_SKIN -SKIN_ALBEDO +SKIN_ALBEDO","+MODEL_SKIN +SKIN_ALBEDO","+SURFACE_EFFECTS","+SURFACE_EXTRAS","+SURFACE_OVERLAY","+SURFACE_DETAIL","+IRIDESCENT_OVERLAY","+BASE_DECALS","+REFLECTION_SURFACE","+DRIFT_LIGHT","+LAMPS","+LAMPS +CLUSTERED_LIGHTS","+LAMPS +LAMP_KINDS","+SURFACE_RELIEF +LAMPS","+REFLECTION_MAPS","+LAMPS +LIGHT_FIXTURES","-SURFACE_EXTRAS +SURFACE_EXTRAS","-SURFACE_EFFECTS +SURFACE_EFFECTS","-SURFACE_OVERLAY +SURFACE_OVERLAY","-SURFACE_DETAIL +SURFACE_DETAIL","-IRIDESCENT_OVERLAY +IRIDESCENT_OVERLAY","-BASE_DECALS +BASE_DECALS","-REFLECTION_SURFACE +REFLECTION_SURFACE","-DRIFT_LIGHT +DRIFT_LIGHT","-LAMPS +LAMPS","+LAMPS -CLUSTERED_LIGHTS +CLUSTERED_LIGHTS","+LAMPS -LIGHT_FIXTURES +LIGHT_FIXTURES","+LAMPS -LAMP_KINDS +LAMP_KINDS","-SURFACE_RELIEF +SURFACE_RELIEF +LAMPS","-MODEL_HAIR +MODEL_HAIR +LAMPS","+MODEL_HAIR +LAMPS","-REFLECTION_MAPS +REFLECTION_MAPS","+GLASS_SHADOWS","-GLASS_SHADOWS +GLASS_SHADOWS","+MOVING_SUN","-MOVING_SUN +MOVING_SUN","-MOVING_SUN","+SKIN_EIGHT","-SKIN_EIGHT +SKIN_EIGHT","+CLOTH_BOUND","-CLOTH_BOUND +CLOTH_BOUND","+LIGHTMAP_REGIONS","-LIGHTMAP_REGIONS +LIGHTMAP_REGIONS"],"items":[{"name":"","body":[-1,0,0],"calls":[]},{"name":"","body":[-1,0,1],"calls":[]},{"name":"","body":[-1,0,2],"calls":[]},{"name":"","body":[-1,0,3],"calls":[]},{"name":"","body":[-1,0,4],"calls":[]},{"name":"linearToSrgb","body":[-1,0,5],"calls":[]},{"name":"neutralCurve","body":[-1,0,6],"calls":[]},{"name":"agxCurve","body":[-1,0,7],"calls":[]},{"name":"highlightShoulder","body":[-1,0,8,9],"calls":[]},{"name":"rrtAndOdtFit","body":[-1,0,10],"calls":[]},{"name":"acesFilmic","body":[-1,0,11],"calls":[0,"rrtAndOdtFit"]},{"name":"heldLight","body":[-1,0,12],"calls":[]},{"name":"applyOutputTransform","body":[-1,0,13,14,15],"calls":[0,"heldLight",0,"acesFilmic",0,"highlightShoulder",0,"agxCurve",0,"neutralCurve",0,"linearToSrgb"]},{"name":"mediumColor","body":[-1,0,16],"calls":[]},{"name":"hazeDepth","body":[-1,0,17,18,19],"calls":[]},{"name":"mediumGlow","body":[-1,0,20,21,22],"calls":[0,"hazeDepth"]},{"name":"skinProfileCode","body":[-1,0,23],"calls":[]},{"name":"modelDiffuseOut","body":[-1,0,24,22],"calls":[]},{"name":"modelDiffuseAlone","body":[-1,0,25,-1,1,26,-1,2,27,-1,3,28,-1,2,22,-1,1,22,-1,0,29],"calls":[]},{"name":"mediumFog","body":[-1,0,30,31,32,33,34,22],"calls":[0,"hazeDepth"]},{"name":"overlayImage","body":[-1,0,35],"calls":[]},{"name":"overlayScreen","body":[-1,0,36,37],"calls":[]},{"name":"overlayImagesBound","body":[-1,0,38],"calls":[]},{"name":"overlayRimWeight","body":[-1,0,39,40],"calls":[0,"overlayImagesBound",0,"overlayScreen",0,"overlayImage"]},{"name":"overlayDissolveNoise","body":[-1,0,41,42,43,44],"calls":[0,"overlayImagesBound",0,"overlayImage"]},{"name":"overlayGlow","body":[-1,0,45,46,47,48,49],"calls":[0,"overlayDissolveNoise",0,"overlayRimWeight"]},{"name":"fxHash","body":[-1,0,50,51],"calls":[]},{"name":"fxEmission","body":[-1,0,52],"calls":[0,"fxHash"]},{"name":"emissiveMask","body":[-1,0,53,54,55],"calls":[]},{"name":"relieved","body":[-1,0,56,22],"calls":[]},{"name":"emissiveRead","body":[-1,0,57,-1,4,58,-1,5,59,-1,4,22,-1,5,60,61,-1,0,62],"calls":[5,"relieved"]},{"name":"triplanarWeights","body":[-1,0,63,22],"calls":[]},{"name":"triplanarEmissive","body":[-1,0,64],"calls":[0,"triplanarWeights"]},{"name":"triplanar","body":[-1,0,65,22],"calls":[]},{"name":"layerShare","body":[-1,0,66,67],"calls":[]},{"name":"layerLook","body":[-1,0,68],"calls":[]},{"name":"layerRepeatDown","body":[-1,0,69,-1,6,70,-1,7,71,-1,6,72,-1,7,22,-1,0,73],"calls":[6,"layerLook"]},{"name":"layerRepeat","body":[-1,0,74,75],"calls":[]},{"name":"layerTimes","body":[-1,0,76,77,78,79],"calls":[0,"layerRepeat",0,"layerRepeatDown"]},{"name":"layerArray","body":[-1,0,80,-1,6,70,-1,7,71,-1,6,81,-1,7,22,-1,0,82],"calls":[6,"layerLook"]},{"name":"reliefShift","body":[-1,0,83,-1,4,58,-1,5,59,-1,4,22,-1,5,84,-1,0,85],"calls":[5,"relieved"]},{"name":"planarAt","body":[-1,0,86],"calls":[]},{"name":"projected","body":[-1,0,87],"calls":[]},{"name":"layerPlace","body":[-1,0,88,-1,8,89,-1,9,90,-1,8,22,-1,9,91,-1,0,92],"calls":[9,"projected",9,"planarAt",9,"reliefShift",0,"reliefShift"]},{"name":"layerAt","body":[-1,0,93],"calls":[0,"layerPlace",0,"layerTimes",0,"layerArray"]},{"name":"layeredEmissive","body":[-1,0,94],"calls":[0,"layerAt",0,"layerTimes",0,"emissiveRead",0,"layerShare"]},{"name":"layeredGlows","body":[-1,0,95],"calls":[]},{"name":"layered","body":[-1,0,96],"calls":[]},{"name":"emissiveShift","body":[-1,0,97,22],"calls":[]},{"name":"customHas","body":[-1,0,98,22],"calls":[]},{"name":"emissiveTexel","body":[-1,0,99,-1,10,70,-1,0,100,101,-1,9,102,103,-1,0,104,-1,11,105,-1,10,106,-1,11,22,-1,10,107,-1,12,108,-1,13,109,-1,12,110,-1,14,111,-1,12,22,-1,0,112,113,-1,15,114,-1,16,115,-1,15,22,-1,0,116,117,118,-1,8,89,-1,9,119,-1,8,22,-1,9,120,-1,0,121],"calls":[10,"customHas",13,"emissiveShift",16,"layered",0,"layeredGlows",0,"layeredEmissive",9,"triplanar",9,"triplanarEmissive",0,"emissiveRead"]},{"name":"hairShade","body":[-1,0,122,123],"calls":[]},{"name":"hairAround","body":[-1,0,124,125],"calls":[0,"hairShade"]},{"name":"modelIrradiance","body":[-1,0,126,-1,17,127,-1,18,128,-1,17,129,-1,18,22,-1,1,26,-1,19,130,-1,20,131,-1,19,22,-1,1,22,-1,21,132,-1,22,133,-1,21,22,-1,0,134],"calls":[17,"hairAround"]},{"name":"driftLightFacing","body":[-1,0,135],"calls":[]},{"name":"driftLightDense","body":[-1,0,136],"calls":[0,"driftLightFacing"]},{"name":"driftLightIrradiance","body":[-1,0,137,138,139,140,141],"calls":[0,"driftLightDense",0,"driftLightFacing"]},{"name":"sphereLobe","body":[-1,0,142],"calls":[]},{"name":"hairUnder","body":[-1,0,143],"calls":[0,"hairShade"]},{"name":"reliefDepth","body":[-1,0,144],"calls":[]},{"name":"reliefShade","body":[-1,0,145,146,147,148,149,22],"calls":[0,"reliefDepth"]},{"name":"reliefLampShade","body":[-1,0,150],"calls":[0,"relieved",0,"reliefShade"]},{"name":"clothLobe","body":[-1,0,151,152],"calls":[]},{"name":"finishSheen","body":[-1,0,153,154,155,156],"calls":[0,"clothLobe"]},{"name":"envBrdfApprox","body":[-1,0,157],"calls":[]},{"name":"quadFormFactor","body":[-1,0,158,159,160,161,162],"calls":[]},{"name":"quadCoverage","body":[-1,0,163,164],"calls":[0,"quadFormFactor"]},{"name":"finishRectangle","body":[-1,0,165,166,167,168,169,170],"calls":[0,"quadCoverage",0,"envBrdfApprox",0,"finishSheen"]},{"name":"modelRectangle","body":[-1,0,171,-1,22,172,-1,21,132,-1,22,173,174,-1,21,22,-1,0,175],"calls":[22,"finishRectangle"]},{"name":"modelUnder","body":[-1,0,176,-1,21,132,-1,22,177,-1,21,22,-1,0,178],"calls":[]},{"name":"physicalSpecular","body":[-1,0,179,-1,23,180,-1,24,128,-1,25,181,-1,24,22,-1,26,26,-1,27,181,-1,26,22,-1,28,182,-1,29,181,-1,28,22,-1,30,183,-1,23,22,-1,0,29],"calls":[]},{"name":"highlightTint","body":[-1,0,184,185],"calls":[0,"physicalSpecular"]},{"name":"specularLobe","body":[-1,0,186],"calls":[]},{"name":"smithMasking","body":[-1,0,187],"calls":[]},{"name":"ggxLobe","body":[-1,0,188,189],"calls":[]},{"name":"physicalLobe","body":[-1,0,190,191],"calls":[0,"ggxLobe",0,"smithMasking"]},{"name":"standardLight","body":[-1,0,192,193,194,195,196,197,198],"calls":[0,"physicalSpecular",0,"physicalLobe",0,"sphereLobe",0,"specularLobe",0,"highlightTint"]},{"name":"coatFresnel","body":[-1,0,199],"calls":[]},{"name":"finishLight","body":[-1,0,200,201,202,203,204,205],"calls":[0,"standardLight",0,"coatFresnel",0,"physicalLobe",0,"finishSheen"]},{"name":"eyeLight","body":[-1,0,206,207,208],"calls":[0,"smithMasking",0,"ggxLobe"]},{"name":"skinLight","body":[-1,0,209,210,211,212,213,-1,31,130,-1,32,214,-1,31,22,-1,33,27,-1,34,215,-1,33,22,-1,0,216],"calls":[0,"smithMasking",0,"ggxLobe"]},{"name":"hairAcross","body":[-1,0,217],"calls":[]},{"name":"hairFresnel","body":[-1,0,218],"calls":[]},{"name":"hairLongitudinal","body":[-1,0,219],"calls":[]},{"name":"hairLobes","body":[-1,0,220,221,222,223,224,225,226,227,228,216],"calls":[0,"hairLongitudinal",0,"hairFresnel",0,"hairAcross"]},{"name":"hairLight","body":[-1,0,229,230],"calls":[0,"hairLobes"]},{"name":"anisotropicLift","body":[-1,0,231],"calls":[]},{"name":"anisotropicLobe","body":[-1,0,232,233,234,22],"calls":[0,"anisotropicLift"]},{"name":"anisotropicPhysical","body":[-1,0,235,236,237,238],"calls":[0,"anisotropicLift"]},{"name":"anisotropicLight","body":[-1,0,239,240,241,242,243],"calls":[0,"highlightTint",0,"physicalSpecular",0,"anisotropicPhysical",0,"anisotropicLobe"]},{"name":"modelLight","body":[-1,0,244,-1,35,245,-1,17,246,-1,36,247,-1,37,248,-1,22,249,-1,0,250,-1,38,251,-1,35,252,-1,38,22,-1,18,128,-1,17,253,-1,18,22,-1,1,26,-1,36,254,-1,1,22,-1,39,182,-1,37,255,-1,39,22,-1,21,132,-1,22,256,257,-1,21,22,-1,0,258],"calls":[35,"anisotropicLight",17,"hairLight",36,"skinLight",37,"eyeLight",22,"finishLight",0,"standardLight"]},{"name":"modelOverStandard","body":[-1,0,259,-1,21,132,-1,22,28,-1,21,22,-1,0,29],"calls":[]},{"name":"areaLightAdd","body":[-1,0,260,261,262,263,264,265,266,267,268,-1,18,128,-1,17,269,-1,18,22,-1,0,270,271,272],"calls":[0,"modelOverStandard",0,"modelLight",17,"hairUnder",0,"modelUnder",0,"quadCoverage",0,"envBrdfApprox",0,"modelRectangle"]},{"name":"areaSignedForm","body":[-1,0,273,274],"calls":[0,"quadFormFactor"]},{"name":"barnDoorLimit","body":[-1,0,275,276],"calls":[]},{"name":"areaBarnDoors","body":[-1,0,277,278,279,280,281],"calls":[0,"barnDoorLimit"]},{"name":"clusterTexel","body":[-1,0,282],"calls":[]},{"name":"driftLightShare","body":[-1,0,283,284],"calls":[]},{"name":"reflectionSurfaceOut","body":[-1,0,285,286],"calls":[]},{"name":"reflectionAir","body":[-1,0,287,288],"calls":[0,"mediumFog"]},{"name":"modelReflected","body":[-1,0,289,-1,21,132,-1,22,290,291,-1,21,22,-1,0,216],"calls":[]},{"name":"mirrored_2","body":[-1,0,292,-1,40,293,-1,41,294,-1,40,295,296,-1,41,22,-1,0,29],"calls":[]},{"name":"mirrorSeen","body":[-1,0,297,298,299,300,301],"calls":[0,"mirrored_2",0,"heldLight"]},{"name":"finishOver","body":[-1,0,302,303,304,305],"calls":[0,"mirrorSeen",0,"envBrdfApprox"]},{"name":"modelOver","body":[-1,0,306,-1,22,307,-1,21,132,-1,22,308,-1,21,22,-1,0,175],"calls":[22,"finishOver"]},{"name":"modelEnvironment","body":[-1,0,309,-1,1,26,-1,2,27,-1,3,131,-1,2,22,-1,1,22,-1,21,132,-1,22,310,-1,21,22,-1,0,311],"calls":[]},{"name":"eyeReflectance","body":[-1,0,312],"calls":[0,"envBrdfApprox"]},{"name":"skinReflectance","body":[-1,0,313,314],"calls":[0,"envBrdfApprox"]},{"name":"modelReflectance","body":[-1,0,315,-1,1,26,-1,36,316,-1,1,22,-1,39,182,-1,37,317,-1,39,22,-1,0,318],"calls":[36,"skinReflectance",37,"eyeReflectance"]},{"name":"envSpecularEnergy","body":[-1,0,319,320,321],"calls":[]},{"name":"mirrorOver","body":[-1,0,322,323,102,324,325],"calls":[0,"mirrorSeen",0,"envBrdfApprox",0,"envSpecularEnergy"]},{"name":"anisotropicReflectNormal","body":[-1,0,326],"calls":[]},{"name":"modelReflectNormal","body":[-1,0,327,-1,35,127,-1,38,251,-1,35,328,-1,38,22,-1,0,329],"calls":[35,"anisotropicReflectNormal"]},{"name":"modelReflects","body":[-1,0,330,-1,18,128,-1,17,181,-1,18,22,-1,0,331],"calls":[]},{"name":"reliefWaters","body":[-1,0,332,-1,5,333,-1,4,58,-1,5,334,-1,4,22,-1,0,29],"calls":[5,"relieved"]},{"name":"reliefPolish","body":[-1,0,335],"calls":[0,"relieved"]},{"name":"bakedIrradianceAt","body":[-1,0,336,337],"calls":[]},{"name":"modelBaked","body":[-1,0,338,-1,42,339,340,341,342,-1,43,343,-1,42,344,345,346,-1,43,22,-1,0,175],"calls":[42,"bakedIrradianceAt"]},{"name":"modelSunSpecular","body":[-1,0,347,-1,21,132,-1,22,348,-1,21,22,-1,0,349],"calls":[]},{"name":"skinShade","body":[-1,0,350,-1,33,27,-1,34,351,-1,33,22,-1,0,352],"calls":[]},{"name":"modelShade","body":[-1,0,353,-1,17,354,-1,36,355,-1,18,128,-1,17,356,-1,18,22,-1,1,26,-1,36,357,-1,1,22,-1,0,358],"calls":[17,"hairShade",36,"skinShade"]},{"name":"modelAmbient","body":[-1,0,359,-1,17,127,-1,18,128,-1,17,360,-1,18,22,-1,1,26,-1,19,130,-1,20,131,-1,19,22,-1,1,22,-1,21,132,-1,22,361,-1,21,22,-1,0,362],"calls":[17,"hairAround"]},{"name":"layeredAmbient","body":[-1,0,363],"calls":[]},{"name":"ambientHarmonics","body":[-1,0,364,365,22],"calls":[]},{"name":"reliefSunShade","body":[-1,0,366],"calls":[0,"relieved",0,"reliefShade"]},{"name":"modelAlbedoAlone","body":[-1,0,367,-1,1,26,-1,44,368,-1,45,28,-1,44,22,-1,1,22,-1,0,29],"calls":[]},{"name":"decalLinear","body":[-1,0,369,370],"calls":[]},{"name":"baseDecals","body":[-1,0,371,372,373],"calls":[0,"decalLinear"]},{"name":"sheenAlbedo","body":[-1,0,374],"calls":[]},{"name":"paintedLight","body":[-1,0,375],"calls":[]},{"name":"modelRead","body":[-1,0,376,-1,4,58,-1,5,59,-1,4,22,-1,5,60,377,-1,0,378],"calls":[5,"relieved"]},{"name":"finishSurface","body":[-1,0,379,380,381],"calls":[0,"modelRead",0,"paintedLight",0,"sheenAlbedo",0,"coatFresnel"]},{"name":"eyeIrisDisc","body":[-1,0,382],"calls":[]},{"name":"eyeSurface","body":[-1,0,383],"calls":[0,"eyeIrisDisc"]},{"name":"skinSurface","body":[-1,0,384,385,-1,33,27,-1,34,386,-1,33,22,-1,0,387,388],"calls":[]},{"name":"hairIndirect","body":[-1,0,389,390],"calls":[0,"hairAcross",0,"hairLobes"]},{"name":"hairSurface","body":[-1,0,391,392],"calls":[0,"hairIndirect"]},{"name":"anisotropicSurface","body":[-1,0,393,394,395],"calls":[]},{"name":"tangentFrame","body":[-1,0,396,397,398],"calls":[]},{"name":"modelSurface","body":[-1,0,399,400,-1,17,401,-1,37,402,-1,22,403,-1,0,404,-1,1,26,-1,2,27,-1,3,405,-1,2,22,-1,1,22,-1,0,406,407,-1,38,251,-1,35,408,-1,38,22,-1,18,128,-1,17,409,-1,18,22,-1,1,26,-1,36,410,-1,1,22,-1,39,182,-1,37,411,-1,39,22,-1,21,132,-1,22,412,-1,21,22,-1,0,216],"calls":[0,"tangentFrame",0,"modelRead",35,"anisotropicSurface",17,"hairSurface",36,"skinSurface",37,"eyeSurface",22,"finishSurface"]},{"name":"modelSeesBehind","body":[-1,0,413,-1,18,128,-1,17,28,-1,18,22,-1,1,26,-1,36,28,-1,1,22,-1,0,29],"calls":[]},{"name":"modelOn","body":[-1,0,414,-1,38,251,-1,35,28,-1,38,22,-1,18,128,-1,17,28,-1,18,22,-1,1,26,-1,36,28,-1,1,22,-1,39,182,-1,37,28,-1,39,22,-1,21,132,-1,22,28,-1,21,22,-1,0,29],"calls":[]},{"name":"customGradAmong","body":[-1,0,415],"calls":[0,"customHas"]},{"name":"customPictureGrad","body":[-1,0,416,417,418],"calls":[0,"customGradAmong"]},{"name":"customLevelAmong","body":[-1,0,419],"calls":[0,"customHas"]},{"name":"customPictureLod","body":[-1,0,420,421,422],"calls":[0,"customLevelAmong"]},{"name":"customAmong","body":[-1,0,423],"calls":[0,"customHas"]},{"name":"customPictureOf","body":[-1,0,424,425],"calls":[0,"customAmong"]},{"name":"customTexel","body":[-1,0,426,427,428],"calls":[0,"customHas"]},{"name":"customPicture","body":[-1,0,429],"calls":[0,"customTexel"]},{"name":"customSurface","body":[-1,0,430,431,432,433,434,435,216],"calls":[0,"customPicture",0,"customPictureOf",0,"customPictureLod",0,"customPictureGrad"]},{"name":"iridescentMask","body":[-1,0,436,437,438,439],"calls":[]},{"name":"iridescentBase","body":[-1,0,440,441,442,443,444,445],"calls":[0,"iridescentMask"]},{"name":"iridescent","body":[-1,0,446,447],"calls":[]},{"name":"overlayRimBase","body":[-1,0,448],"calls":[0,"overlayRimWeight"]},{"name":"surfaceHeight","body":[-1,0,449],"calls":[]},{"name":"grainHash","body":[-1,0,450,451],"calls":[]},{"name":"grain","body":[-1,0,452,453,454,455,456],"calls":[0,"grainHash"]},{"name":"detailRegion","body":[-1,0,457],"calls":[]},{"name":"detailSlopes","body":[-1,0,458,459,460],"calls":[]},{"name":"surfaceDetail","body":[-1,0,461,462,463,459,464,465,466,467,468,469],"calls":[0,"reliefShift",0,"tangentFrame",0,"detailSlopes",0,"detailRegion"]},{"name":"detailed","body":[-1,0,470,471],"calls":[]},{"name":"overlayWrinkle","body":[-1,0,472,473,474,475],"calls":[0,"overlayImagesBound",0,"tangentFrame",0,"overlayImage"]},{"name":"reliefNormal","body":[-1,0,476,477,478,479,480,481,482],"calls":[0,"relieved",0,"reliefDepth"]},{"name":"normalRead","body":[-1,0,483,-1,4,58,-1,5,59,-1,4,22,-1,5,60,484,-1,0,485],"calls":[5,"relieved"]},{"name":"layerStrengthen","body":[-1,0,486,-1,7,71,-1,6,487,-1,7,22,-1,0,488,22],"calls":[]},{"name":"layerNormalTexel","body":[-1,0,489],"calls":[0,"normalRead"]},{"name":"layeredTexel","body":[-1,0,490,491,492,493],"calls":[0,"layerAt",0,"layerTimes",0,"layerNormalTexel",0,"layerStrengthen",0,"layerShare"]},{"name":"layerExtras","body":[-1,0,494,-1,7,71,-1,6,495,-1,7,22,-1,0,496],"calls":[]},{"name":"layeredMeshTexel","body":[-1,0,497],"calls":[0,"reliefShift",0,"layerExtras",0,"layerNormalTexel"]},{"name":"layeredMeshNormal","body":[-1,0,498,499],"calls":[]},{"name":"triplanarTexel","body":[-1,0,500],"calls":[]},{"name":"triplanarNormal","body":[-1,0,501,502,503],"calls":[0,"triplanarWeights",0,"triplanarTexel"]},{"name":"normalMapped","body":[-1,0,504,-1,9,505,-1,16,506,507,-1,0,508,509,-1,8,89,-1,9,510,511,-1,8,22,-1,9,512,-1,0,113,-1,15,114,-1,16,115,-1,15,22,-1,16,513,-1,0,514,515,516,517,518],"calls":[9,"triplanar",9,"triplanarNormal",16,"layered",16,"layeredMeshNormal",16,"tangentFrame",16,"layeredMeshTexel",16,"layeredTexel",0,"normalRead",0,"tangentFrame"]},{"name":"fxWindows","body":[-1,0,519,520,521,522,523,524,525,526,527,22],"calls":[0,"fxHash"]},{"name":"fxNoise","body":[-1,0,528,529,530],"calls":[0,"fxHash"]},{"name":"fxWeather","body":[-1,0,531,532,533],"calls":[0,"fxNoise"]},{"name":"reliefSurface","body":[-1,0,534,535,536,537,538,539],"calls":[0,"relieved",0,"reliefDepth",0,"reliefWaters",0,"physicalSpecular"]},{"name":"ormRead","body":[-1,0,540,-1,4,58,-1,5,59,-1,4,22,-1,5,60,541,-1,0,542],"calls":[5,"relieved"]},{"name":"triplanarOrm","body":[-1,0,543],"calls":[0,"triplanarWeights"]},{"name":"layerRanges","body":[-1,0,544,-1,6,545,-1,7,71,-1,6,546,-1,7,22,-1,0,547],"calls":[]},{"name":"layeredOrm","body":[-1,0,548,549,550,551],"calls":[0,"layerAt",0,"layerTimes",0,"ormRead",0,"layerRanges",0,"layerShare"]},{"name":"ormTexel","body":[-1,0,552,-1,10,70,-1,9,355,-1,0,553,-1,11,105,-1,10,554,-1,11,22,-1,10,107,-1,0,113,-1,15,114,-1,16,555,-1,15,22,-1,16,556,-1,0,557,-1,8,89,-1,9,558,-1,8,22,-1,9,559,-1,0,560],"calls":[10,"customHas",16,"layered",16,"layeredOrm",9,"triplanar",9,"triplanarOrm",0,"ormRead"]},{"name":"layeredColor","body":[-1,0,561],"calls":[]},{"name":"coverageAlpha","body":[-1,0,562],"calls":[]},{"name":"cutoutKeeps","body":[-1,0,563],"calls":[]},{"name":"cutoutShare","body":[-1,0,564],"calls":[]},{"name":"cutoutAlpha","body":[-1,0,565],"calls":[]},{"name":"albedoRead","body":[-1,0,566,-1,4,58,-1,5,59,-1,4,22,-1,5,60,567,-1,0,568],"calls":[5,"relieved"]},{"name":"triplanarAlbedo","body":[-1,0,569],"calls":[0,"triplanarWeights"]},{"name":"layerTint","body":[-1,0,570,-1,7,71,-1,6,571,-1,7,22,-1,0,572],"calls":[]},{"name":"layeredAlbedo","body":[-1,0,573,574,575],"calls":[0,"layerAt",0,"layerTimes",0,"albedoRead",0,"layerTint",0,"layerShare"]},{"name":"albedoTexel","body":[-1,0,576,-1,9,354,-1,0,577,578,-1,15,114,-1,16,579,-1,15,22,-1,16,580,-1,0,581,-1,8,89,-1,9,582,-1,8,22,-1,9,583,-1,0,584],"calls":[16,"layered",16,"layeredAlbedo",9,"triplanar",9,"triplanarAlbedo",0,"albedoRead"]},{"name":"overlayCuts","body":[-1,0,585],"calls":[0,"overlayDissolveNoise"]},{"name":"ditherThreshold","body":[-1,0,586,22],"calls":[]},{"name":"ditherKeeps","body":[-1,0,587],"calls":[0,"ditherThreshold"]},{"name":"layerNamedSpecular","body":[-1,0,588,-1,6,70,-1,7,71,-1,6,589,-1,7,22,-1,0,590,22],"calls":[6,"layerLook"]},{"name":"layeredSpecular","body":[-1,0,591,-1,6,592,-1,7,71,-1,6,593,594,595,596,-1,7,22,-1,0,597,22],"calls":[6,"layerNamedSpecular",6,"layerShare"]},{"name":"layerPick","body":[-1,0,598,599],"calls":[]},{"name":"layerWeights","body":[-1,0,600],"calls":[0,"reliefShift",0,"layerExtras",0,"ormRead",0,"modelRead"]},{"name":"layerOcclusionRange","body":[-1,0,601,-1,7,71,-1,6,602,-1,7,22,-1,0,603],"calls":[]},{"name":"layerOcclusionStrengths","body":[-1,0,604,-1,7,71,-1,6,605,-1,7,22,-1,0,85],"calls":[]},{"name":"layeredBegin","body":[-1,0,606,607,608,609,610,611,612,613],"calls":[0,"layerOcclusionStrengths",0,"layerExtras",0,"layerOcclusionRange",0,"reliefShift",0,"ormRead",0,"layerWeights",0,"layerPlace",0,"layerPick"]},{"name":"reliefBegin","body":[-1,0,614,615,616,617,618,619,620,621,622,623],"calls":[0,"relieved",0,"reliefDepth"]},{"name":"eyeRefract","body":[-1,0,624,625,626,627],"calls":[0,"eyeIrisDisc",0,"tangentFrame"]},{"name":"modelSurfaceAt","body":[-1,0,628,-1,37,127,-1,39,182,-1,37,629,630,-1,39,22,-1,0,631],"calls":[37,"eyeRefract"]},{"name":"fxAnimate","body":[-1,0,632,633],"calls":[]},{"name":"fxLoad","body":[-1,0,634],"calls":[]},{"name":"fxClear","body":[-1,0,635,636],"calls":[]},{"name":"projectSurface","body":[-1,0,637,-1,8,89,-1,9,90,-1,8,22,-1,9,638,-1,0,216],"calls":[9,"projected",9,"planarAt"]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,676,-1,5,677,-1,0,678,679,680,-1,5,681,-1,0,682,683,684,-1,40,685,-1,0,686,-1,52,687,-1,0,688,689,-1,53,690,-1,54,691,-1,55,692,693,-1,54,694,695,696,-1,56,697,-1,54,698,-1,56,699,700,701,-1,54,702,703,-1,57,704,-1,54,705,706,707,708,709,-1,56,710,711,712,713,-1,54,714,715,-1,0,716,717,-1,48,718,-1,47,719,-1,0,720,-1,47,721,-1,0,722,-1,47,723,724,-1,58,725,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,798,-1,4,58,-1,5,799,-1,4,22,-1,0,800,-1,15,114,-1,16,801,-1,15,22,-1,16,802,-1,0,803,804,805,806,807,-1,4,58,-1,5,808,-1,4,22,-1,0,809,810,811,812,-1,41,294,-1,40,813,814,815,-1,41,22,-1,0,816,817,818,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,821,-1,66,22,-1,0,822,-1,67,823,-1,53,824,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,828,-1,69,22,-1,54,829,-1,70,830,-1,59,831,-1,70,22,-1,54,832,833,-1,71,834,-1,56,835,-1,71,22,-1,54,836,837,838,839,-1,71,834,-1,56,840,841,-1,71,22,-1,54,842,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,846,847,848,849,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,852,853,-1,72,58,-1,57,854,-1,72,22,-1,54,855,856,857,858,-1,73,128,-1,74,269,-1,73,22,-1,54,859,860,861,862,-1,71,834,-1,56,863,864,865,866,867,-1,71,22,-1,54,868,869,-1,68,22,-1,0,870,-1,12,108,-1,13,871,-1,12,22,-1,0,872,873,-1,62,754,-1,48,874,875,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,60,737,-1,47,877,-1,60,22,-1,0,878,879,880,881,-1,60,737,-1,47,882,-1,60,22,-1,0,883,-1,60,737,-1,47,884,885,-1,60,22,-1,75,886,-1,58,887,-1,75,22,-1,0,888,216],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"main","body":[-1,0,889,890],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,891],"calls":[]},{"name":"","body":[-1,0,892],"calls":[]},{"name":"","body":[-1,0,893],"calls":[]},{"name":"glassUnmix","body":[-1,0,894,895],"calls":[]},{"name":"octEncode","body":[-1,0,896,897,898],"calls":[]},{"name":"lampGlassColour","body":[-1,0,899,900,901,902],"calls":[0,"octEncode",0,"glassUnmix"]},{"name":"lampGlassFrost","body":[-1,0,903,904,905],"calls":[]},{"name":"tapStrength","body":[-1,0,906],"calls":[]},{"name":"shadowReach","body":[-1,0,907],"calls":[]},{"name":"lampGlassTap","body":[-1,0,908,909,910,911,912,913,914],"calls":[0,"octEncode",0,"shadowReach",0,"tapStrength"]},{"name":"lampGlassNear","body":[-1,0,915],"calls":[0,"octEncode"]},{"name":"lampGlassTint","body":[-1,0,916,917,918,919,920,921,922,923,924,925,926,927,928,929,930,931,22],"calls":[0,"lampGlassNear",0,"octEncode",0,"lampGlassTap",0,"lampGlassFrost",0,"lampGlassColour"]},{"name":"areaGlassTint","body":[-1,0,932,-1,76,933,934,-1,77,935,-1,76,936,-1,77,22,-1,0,572],"calls":[76,"lampGlassTint"]},{"name":"areaShadow","body":[-1,0,937,938,939,940,941,926,927,942,943,944,945,946,947,22],"calls":[0,"octEncode",0,"shadowReach",0,"tapStrength"]},{"name":"pointShadow","body":[-1,0,948,940,949,943,950,951,947,22],"calls":[0,"octEncode",0,"shadowReach",0,"tapStrength"]},{"name":"pointGlassTint","body":[-1,0,952,-1,76,933,934,-1,77,935,-1,76,953,-1,77,22,-1,0,572],"calls":[76,"lampGlassTint"]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,676,-1,5,677,-1,0,678,679,680,-1,5,681,-1,0,682,683,684,-1,40,685,-1,0,686,-1,52,687,-1,0,688,689,-1,53,690,-1,54,691,-1,55,692,693,-1,54,954,695,696,-1,56,697,-1,54,698,-1,56,699,700,701,-1,54,955,956,957,958,959,-1,57,960,-1,54,705,706,961,962,963,964,965,-1,56,966,967,968,-1,54,714,715,-1,0,969,970,-1,48,971,-1,47,719,-1,0,972,-1,47,973,-1,0,722,-1,47,723,724,-1,58,974,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,798,-1,4,58,-1,5,799,-1,4,22,-1,0,800,-1,15,114,-1,16,801,-1,15,22,-1,16,802,-1,0,803,804,805,806,807,-1,4,58,-1,5,808,-1,4,22,-1,0,809,810,811,812,-1,41,294,-1,40,813,814,815,-1,41,22,-1,0,816,817,818,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,821,-1,66,22,-1,0,822,-1,67,823,-1,53,824,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,828,-1,69,22,-1,54,829,-1,70,830,-1,59,831,-1,70,22,-1,54,975,833,-1,71,834,-1,56,835,-1,71,22,-1,54,836,837,838,839,-1,71,834,-1,56,840,841,-1,71,22,-1,54,842,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,846,847,848,849,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,976,-1,73,128,-1,74,977,22,-1,73,22,-1,54,978,979,980,981,982,983,984,985,-1,72,58,-1,57,986,-1,72,22,-1,54,855,856,857,987,-1,73,128,-1,74,269,-1,73,22,-1,54,988,989,990,991,992,-1,71,834,-1,56,993,994,995,996,997,998,999,-1,71,22,-1,54,868,1000,-1,68,22,-1,0,1001,1002,1003,-1,12,108,-1,13,1004,1005,-1,12,22,-1,0,1006,-1,62,754,-1,48,1007,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,60,737,-1,47,877,-1,60,22,-1,0,1008,1009,1010,1011,1012,-1,60,737,-1,47,1013,1014,-1,60,22,-1,0,883,-1,60,737,-1,47,884,1015,-1,60,22,-1,75,886,-1,58,1016,1017,1018,-1,75,22,-1,0,1019],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",54,"pointGlassTint",54,"pointShadow",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"modelShade",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",56,"areaShadow",56,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1020],"calls":[]},{"name":"","body":[-1,0,1021],"calls":[]},{"name":"","body":[-1,0,1022],"calls":[]},{"name":"movingSunSpan","body":[-1,0,1023],"calls":[]},{"name":"sunMapFade","body":[-1,0,1024,1025,1026],"calls":[]},{"name":"sunGlassLayer","body":[-1,0,1027,1028,1029,1030],"calls":[0,"glassUnmix"]},{"name":"movingSunAt","body":[-1,0,1031],"calls":[]},{"name":"sunGlassLookup","body":[-1,0,1032,1033,1034,-1,78,401,-1,0,1035,1036,-1,79,1037,-1,78,1038,1039,-1,79,22,-1,0,1040,117,1041,1042,1043,1044,1045,1046,-1,79,1037,-1,78,1047,-1,79,22,-1,78,1048,-1,79,1037,-1,78,1049,-1,79,110,-1,80,1050,-1,79,1051,-1,78,1052,-1,79,110,-1,80,1053,-1,79,22,-1,0,1054,1055,-1,78,22,-1,0,1056,22],"calls":[78,"movingSunAt",0,"sunGlassLayer",78,"sunMapFade",78,"movingSunSpan"]},{"name":"sunGlassTint","body":[-1,0,1057,-1,76,354,-1,77,935,-1,76,1058,630,-1,77,22,-1,0,572],"calls":[76,"sunGlassLookup"]},{"name":"directionalVisibilityAt","body":[-1,0,1059],"calls":[0,"shadowReach"]},{"name":"sunTexel","body":[-1,0,1060,1061],"calls":[]},{"name":"sunTapsAside","body":[-1,0,1062],"calls":[]},{"name":"movingSunFiltered","body":[-1,0,1063,1064,1065,1066,1067,1068,1069,1070],"calls":[0,"sunMapFade",0,"sunTapsAside",0,"sunTexel",0,"directionalVisibilityAt"]},{"name":"movingSunCoarse","body":[-1,0,1071,1072,1073,1074,1075],"calls":[0,"sunMapFade",0,"directionalVisibilityAt"]},{"name":"directionalVisibility","body":[-1,0,1076,1077],"calls":[0,"directionalVisibilityAt"]},{"name":"receiverPlaneDepthGradient","body":[-1,0,1078,1079],"calls":[]},{"name":"shadowFactor","body":[-1,0,1080,-1,78,1081,-1,0,1082,-1,78,1083,-1,0,1084,-1,78,1085,-1,80,1086,1087,-1,0,1088,1089,1090,1091,1092,1093,1094,1095,1096,-1,80,1097,-1,0,1098,-1,78,1099,1100,-1,0,1101,1102,-1,79,1037,-1,78,1103,1104,-1,79,22,-1,0,1105,1106,1107,-1,79,1037,-1,78,1108,-1,79,22,-1,0,1109,1110,22,-1,79,1037,-1,78,1111,1112,1113,-1,79,110,-1,80,1114,1115,-1,79,22,-1,0,1116,1117,1118,1119,-1,79,1120,-1,80,1121,-1,79,22,-1,0,1122,-1,79,1037,-1,78,1123,-1,79,110,-1,80,1124,-1,79,22,-1,0,1125],"calls":[0,"receiverPlaneDepthGradient",78,"movingSunAt",78,"receiverPlaneDepthGradient",78,"sunMapFade",0,"directionalVisibility",78,"movingSunSpan",78,"movingSunCoarse",80,"directionalVisibility",0,"sunTapsAside",0,"sunTexel",78,"movingSunFiltered"]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,1126,1127,-1,5,1128,-1,0,1129,1130,1131,1132,-1,5,1133,-1,0,682,1134,684,-1,40,1135,-1,0,1136,-1,52,1137,1138,-1,0,688,689,-1,53,1139,-1,54,691,-1,55,692,1140,-1,54,694,1141,-1,56,1142,-1,54,698,-1,56,1143,1144,1145,1146,1147,1148,-1,54,702,703,-1,57,1149,-1,54,705,706,1150,1151,1152,-1,56,1153,1154,1155,-1,54,714,715,-1,0,1156,1157,-1,48,1158,-1,47,719,-1,0,1159,1160,-1,47,1161,-1,0,722,-1,47,723,724,-1,58,1162,1163,1164,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,1165,-1,18,128,-1,17,1166,-1,18,22,-1,0,1167,-1,4,58,-1,5,1168,-1,4,22,-1,0,1169,-1,15,114,-1,16,1170,-1,15,22,-1,16,1171,1172,-1,0,1173,1174,1175,1176,1177,1178,1179,-1,4,58,-1,5,1180,1181,-1,4,22,-1,0,1182,1183,1184,1185,-1,41,294,-1,40,1186,1187,-1,41,22,-1,0,1188,1189,1190,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,1191,1192,1193,-1,66,22,-1,0,822,-1,67,823,-1,53,1194,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,1195,-1,69,22,-1,54,829,-1,70,830,-1,59,1196,-1,70,22,-1,54,832,1197,1198,1199,-1,71,834,-1,56,835,-1,71,22,-1,54,836,1200,839,-1,71,834,-1,56,1201,1202,-1,71,22,-1,54,1203,1204,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,1205,1206,1207,1208,1209,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,852,853,-1,72,58,-1,57,1210,-1,72,22,-1,54,855,856,857,1211,-1,73,128,-1,74,269,-1,73,22,-1,54,859,1212,1213,1214,862,-1,71,834,-1,56,1215,-1,71,22,-1,54,868,869,-1,68,22,-1,0,1216,-1,12,108,-1,13,1217,-1,12,22,-1,0,1218,1219,1220,873,-1,62,754,-1,48,1221,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,60,737,-1,47,877,-1,60,22,-1,0,1222,1223,1224,-1,60,737,-1,47,1225,1226,1227,-1,60,22,-1,0,883,-1,60,737,-1,47,884,1228,-1,60,22,-1,75,886,-1,58,1229,-1,75,22,-1,0,1230],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"main","body":[-1,0,1231],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,1232],"calls":[]},{"name":"","body":[-1,0,1233],"calls":[]},{"name":"","body":[-1,0,1234],"calls":[]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,1126,1127,-1,5,1128,-1,0,1129,1130,1131,1132,-1,5,1133,-1,0,682,1134,684,-1,40,1135,-1,0,1136,-1,52,1137,1138,-1,0,688,689,-1,53,1139,-1,54,691,-1,55,692,1140,-1,54,954,1141,-1,56,1142,-1,54,698,-1,56,1143,1144,1145,1146,1147,1148,-1,54,955,956,1235,1236,-1,57,1237,-1,54,705,706,1238,1239,1240,1241,1242,-1,56,1243,1244,1163,1245,1246,1247,-1,54,714,715,-1,0,1248,1249,1250,-1,48,1251,-1,47,719,-1,0,1252,1253,-1,47,1254,1255,-1,0,722,-1,47,723,724,-1,58,1256,1257,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,1165,-1,18,128,-1,17,1166,-1,18,22,-1,0,1167,-1,4,58,-1,5,1168,-1,4,22,-1,0,1169,-1,15,114,-1,16,1170,-1,15,22,-1,16,1171,1172,-1,0,1173,1174,1175,1176,1177,1178,1179,-1,4,58,-1,5,1180,1181,-1,4,22,-1,0,1182,1183,1184,1185,-1,41,294,-1,40,1186,1187,-1,41,22,-1,0,1188,1189,1190,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,1191,1192,1193,-1,66,22,-1,0,822,-1,67,823,-1,53,1194,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,1195,-1,69,22,-1,54,829,-1,70,830,-1,59,1196,-1,70,22,-1,54,975,1197,1198,1199,-1,71,834,-1,56,835,-1,71,22,-1,54,836,1200,839,-1,71,834,-1,56,1201,1202,-1,71,22,-1,54,1203,1204,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,1205,1206,1207,1208,1209,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,1258,-1,73,128,-1,74,977,22,-1,73,22,-1,54,978,979,980,1259,1260,1261,1262,1263,1264,1265,-1,72,58,-1,57,1266,-1,72,22,-1,54,855,856,857,1267,-1,73,128,-1,74,269,-1,73,22,-1,54,1268,1269,1270,1271,1272,992,-1,71,834,-1,56,1273,1274,995,1275,1276,1277,1278,1279,1280,1281,1282,1283,1284,-1,71,22,-1,54,868,1000,-1,68,22,-1,0,1285,1286,1287,1288,-1,12,108,-1,13,1289,-1,12,22,-1,0,1290,-1,62,754,-1,48,1291,1292,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,60,737,-1,47,877,-1,60,22,-1,0,1293,1294,1295,1296,1297,-1,60,737,-1,47,1298,1299,1300,1301,-1,60,22,-1,0,883,-1,60,737,-1,47,884,1302,-1,60,22,-1,75,886,-1,58,1303,1304,-1,75,22,-1,0,1305],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",54,"pointGlassTint",54,"pointShadow",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"modelShade",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",56,"areaShadow",56,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1306],"calls":[]},{"name":"","body":[-1,0,1307],"calls":[]},{"name":"octInsetUv","body":[-1,0,1308],"calls":[0,"octEncode"]},{"name":"probeCoord","body":[-1,0,1309,1310,1311],"calls":[0,"octInsetUv"]},{"name":"probeRadiance","body":[-1,0,1312,1313,1314],"calls":[0,"probeCoord"]},{"name":"probeLayer","body":[-1,0,1315],"calls":[]},{"name":"probeCell","body":[-1,0,1316,216],"calls":[]},{"name":"gridRadiance","body":[-1,0,1317,1318,1319,1320,1321,1322,1323],"calls":[0,"probeCell",0,"probeLayer",0,"probeRadiance"]},{"name":"finishOver","body":[-1,0,302,1324,1325,1326,1327],"calls":[0,"gridRadiance",0,"mirrorSeen",0,"envBrdfApprox"]},{"name":"probeGridOutside","body":[-1,0,1328,1329],"calls":[]},{"name":"probeLayerCount","body":[-1,0,1330],"calls":[]},{"name":"probeVisible","body":[-1,0,1331,1332],"calls":[0,"octInsetUv",0,"probeLayerCount"]},{"name":"probeIrradiance","body":[-1,0,1333,1334,1335,1336],"calls":[0,"probeCoord"]},{"name":"gridIrradiance","body":[-1,0,1337,1338,1339],"calls":[0,"probeCell",0,"probeLayer",0,"probeIrradiance",0,"probeVisible"]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,676,-1,5,677,-1,0,1340,1341,1342,1343,1344,1345,-1,5,1346,-1,0,682,1347,1348,1349,1350,-1,40,1351,-1,0,1352,1353,-1,52,1354,-1,0,688,689,-1,53,1355,-1,54,691,-1,55,692,1356,-1,54,694,1357,-1,56,1358,-1,54,698,-1,56,1359,1360,1361,-1,54,702,703,-1,57,1362,-1,54,705,706,1363,1364,1365,-1,56,1366,1367,-1,54,714,715,-1,0,1368,1369,-1,48,1370,-1,47,719,-1,0,1371,-1,47,1372,1373,1374,-1,0,722,-1,47,723,724,-1,58,1375,1376,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,798,-1,4,58,-1,5,799,-1,4,22,-1,0,1377,-1,15,114,-1,16,1378,-1,15,22,-1,16,1379,-1,0,1380,1381,1382,1383,1384,-1,4,58,-1,5,1385,-1,4,22,-1,0,1386,1387,1388,1389,1390,-1,41,294,-1,40,1391,1392,1393,-1,41,22,-1,0,1394,1395,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,1396,1397,-1,66,22,-1,0,822,-1,67,823,-1,53,1398,1399,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,1400,-1,69,22,-1,54,829,-1,70,830,-1,59,1401,-1,70,22,-1,54,832,1402,1403,-1,71,834,-1,56,835,-1,71,22,-1,54,836,1404,839,-1,71,834,-1,56,1405,1406,1407,1408,-1,71,22,-1,54,1409,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,1410,1411,1412,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,852,853,-1,72,58,-1,57,1413,-1,72,22,-1,54,855,856,857,1414,-1,73,128,-1,74,269,-1,73,22,-1,54,859,1415,1416,1417,862,-1,71,834,-1,56,1418,1419,1420,1421,-1,71,22,-1,54,868,869,-1,68,22,-1,0,1422,1423,-1,12,108,-1,13,1424,-1,12,22,-1,0,1425,873,-1,62,754,-1,48,1426,1427,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,60,737,-1,47,877,-1,60,22,-1,0,1428,1429,1009,1430,1431,1432,-1,60,737,-1,47,1433,1434,1435,1436,-1,60,22,-1,0,883,-1,60,737,-1,47,884,1437,216,-1,60,22,-1,75,886,-1,58,1438,1439,-1,75,22,-1,0,1440],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1441],"calls":[]},{"name":"","body":[-1,0,1442],"calls":[]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,676,-1,5,677,-1,0,1340,1341,1342,1343,1344,1345,-1,5,1346,-1,0,682,1347,1348,1349,1350,-1,40,1351,-1,0,1352,1353,-1,52,1354,-1,0,688,689,-1,53,1355,-1,54,691,-1,55,692,1356,-1,54,954,1357,-1,56,1358,-1,54,698,-1,56,1359,1360,1361,-1,54,955,956,1443,1444,-1,57,1445,-1,54,705,706,1446,1447,1448,1449,-1,56,1450,1451,1452,-1,54,714,715,-1,0,1453,-1,48,1454,-1,47,719,-1,0,1455,-1,47,1456,-1,0,722,-1,47,723,724,-1,58,1457,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,798,-1,4,58,-1,5,799,-1,4,22,-1,0,1377,-1,15,114,-1,16,1378,-1,15,22,-1,16,1379,-1,0,1380,1381,1382,1383,1384,-1,4,58,-1,5,1385,-1,4,22,-1,0,1386,1387,1388,1389,1390,-1,41,294,-1,40,1391,1392,1393,-1,41,22,-1,0,1394,1395,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,1396,1397,-1,66,22,-1,0,822,-1,67,823,-1,53,1398,1399,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,1400,-1,69,22,-1,54,829,-1,70,830,-1,59,1401,-1,70,22,-1,54,975,1402,1403,-1,71,834,-1,56,835,-1,71,22,-1,54,836,1404,839,-1,71,834,-1,56,1405,1406,1407,1408,-1,71,22,-1,54,1409,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,1410,1411,1412,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,1458,-1,73,128,-1,74,977,22,-1,73,22,-1,54,978,979,980,1459,1460,1461,1462,1463,1464,-1,72,58,-1,57,1465,1466,-1,72,22,-1,54,855,856,857,1467,-1,73,128,-1,74,269,-1,73,22,-1,54,1468,1469,1470,992,-1,71,834,-1,56,1471,1472,1473,1474,1475,995,1476,1477,1478,-1,71,22,-1,54,868,1000,-1,68,22,-1,0,1479,1480,1481,-1,12,108,-1,13,1482,1483,-1,12,22,-1,0,1484,-1,62,754,-1,48,1485,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,60,737,-1,47,877,-1,60,22,-1,0,1486,1487,1488,-1,60,737,-1,47,1489,1490,1491,-1,60,22,-1,0,883,-1,60,737,-1,47,884,1492,-1,60,22,-1,75,886,-1,58,1493,-1,75,22,-1,0,1494,1495],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",54,"pointGlassTint",54,"pointShadow",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"modelShade",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",56,"areaShadow",56,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1496],"calls":[]},{"name":"","body":[-1,0,1497],"calls":[]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,1126,1127,-1,5,1128,-1,0,1340,1498,1499,1500,1501,1502,-1,5,1503,-1,0,682,1504,1505,1506,1507,-1,40,1508,1352,1509,-1,0,1510,-1,52,1511,-1,0,688,689,-1,53,1512,-1,54,691,-1,55,692,1513,-1,54,694,1514,-1,56,1515,-1,54,698,-1,56,1516,1517,1518,1144,1519,1520,1521,-1,54,702,703,-1,57,1522,-1,54,705,706,1523,1524,1525,-1,56,1526,-1,54,714,715,-1,0,1527,1528,-1,48,1529,-1,47,719,-1,0,1530,-1,47,1531,1532,-1,0,722,-1,47,723,724,-1,58,1533,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,1165,-1,18,128,-1,17,1166,-1,18,22,-1,0,1167,-1,4,58,-1,5,1168,-1,4,22,-1,0,1534,1535,1536,-1,15,114,-1,16,1537,-1,15,22,-1,16,1538,-1,0,1539,1540,-1,4,58,-1,5,1541,1542,-1,4,22,-1,0,1543,1544,1545,1546,1547,1548,1549,1550,-1,41,294,-1,40,1551,-1,41,22,-1,0,1552,1553,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,1554,-1,66,22,-1,0,822,-1,67,823,-1,53,1555,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,1556,1557,1558,-1,69,22,-1,54,829,-1,70,830,-1,59,1559,-1,70,22,-1,54,832,1560,-1,71,834,-1,56,835,-1,71,22,-1,54,836,1561,839,-1,71,834,-1,56,1562,-1,71,22,-1,54,1563,1564,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,1565,1566,1567,1568,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,852,853,-1,72,58,-1,57,1569,-1,72,22,-1,54,855,856,857,1570,-1,73,128,-1,74,269,-1,73,22,-1,54,859,1571,1572,862,-1,71,834,-1,56,1573,1574,1575,1576,-1,71,22,-1,54,868,869,-1,68,22,-1,0,1577,1578,1579,-1,12,108,-1,13,1580,-1,12,22,-1,0,1581,1220,873,-1,62,754,-1,48,1582,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,60,737,-1,47,877,-1,60,22,-1,0,1583,1584,1585,1586,-1,60,737,-1,47,1587,1588,1589,1590,-1,60,22,-1,0,883,-1,60,737,-1,47,884,1591,-1,60,22,-1,75,886,-1,58,1592,-1,75,22,-1,0,1593],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1594],"calls":[]},{"name":"","body":[-1,0,1595],"calls":[]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,1126,1127,-1,5,1128,-1,0,1340,1498,1499,1500,1501,1502,-1,5,1503,-1,0,682,1504,1505,1506,1507,-1,40,1508,1352,1509,-1,0,1510,-1,52,1511,-1,0,688,689,-1,53,1512,-1,54,691,-1,55,692,1513,-1,54,954,1514,-1,56,1515,-1,54,698,-1,56,1516,1517,1518,1144,1519,1520,1521,-1,54,955,956,1596,1597,1598,-1,57,1599,-1,54,705,706,1600,1601,1602,1603,-1,56,1604,1605,1606,1607,1608,-1,54,714,715,-1,0,1609,1610,-1,48,1611,-1,47,719,-1,0,1612,1613,-1,47,1614,1615,-1,0,722,-1,47,723,724,-1,58,1616,1617,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,1165,-1,18,128,-1,17,1166,-1,18,22,-1,0,1167,-1,4,58,-1,5,1168,-1,4,22,-1,0,1534,1535,1536,-1,15,114,-1,16,1537,-1,15,22,-1,16,1538,-1,0,1539,1540,-1,4,58,-1,5,1541,1542,-1,4,22,-1,0,1543,1544,1545,1546,1547,1548,1549,1550,-1,41,294,-1,40,1551,-1,41,22,-1,0,1552,1553,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,1554,-1,66,22,-1,0,822,-1,67,823,-1,53,1555,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,1556,1557,1558,-1,69,22,-1,54,829,-1,70,830,-1,59,1559,-1,70,22,-1,54,975,1560,-1,71,834,-1,56,835,-1,71,22,-1,54,836,1561,839,-1,71,834,-1,56,1562,-1,71,22,-1,54,1563,1564,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,1565,1566,1567,1568,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,1618,-1,73,128,-1,74,977,22,-1,73,22,-1,54,978,979,980,1619,1620,1621,1622,-1,72,58,-1,57,1623,-1,72,22,-1,54,855,856,857,1624,1625,-1,73,128,-1,74,269,-1,73,22,-1,54,1626,1627,1628,1629,1630,992,-1,71,834,-1,56,1631,1632,1633,1634,995,1635,1636,1637,1638,1639,1640,-1,71,22,-1,54,868,1000,-1,68,22,-1,0,1641,1642,1643,-1,12,108,-1,13,1644,-1,12,22,-1,0,1645,-1,62,754,-1,48,1646,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,60,737,-1,47,877,-1,60,22,-1,0,1647,1648,1649,-1,60,737,-1,47,1650,1651,1652,1653,-1,60,22,-1,0,883,-1,60,737,-1,47,884,1654,-1,60,22,-1,75,886,-1,58,1655,1656,-1,75,22,-1,0,1657],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",54,"pointGlassTint",54,"pointShadow",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"modelShade",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",56,"areaShadow",56,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1658],"calls":[]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,676,-1,5,677,-1,0,678,679,680,-1,5,681,-1,0,682,683,684,-1,40,685,-1,0,686,-1,52,687,-1,0,688,689,-1,53,690,-1,54,691,-1,55,692,693,-1,54,694,695,696,-1,56,697,-1,54,698,-1,56,699,700,701,-1,54,702,703,-1,57,704,-1,54,705,706,707,708,709,-1,56,710,711,712,713,-1,54,714,715,-1,0,716,717,-1,48,718,-1,47,719,-1,0,720,-1,47,721,-1,0,722,-1,47,723,724,-1,58,725,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,798,-1,4,58,-1,5,799,-1,4,22,-1,0,800,-1,15,114,-1,16,801,-1,15,22,-1,16,802,-1,0,803,804,805,806,807,-1,4,58,-1,5,808,-1,4,22,-1,0,809,810,811,812,-1,41,294,-1,40,813,814,815,-1,41,22,-1,0,816,817,818,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,821,-1,66,22,-1,0,822,-1,67,823,-1,53,824,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,828,-1,69,22,-1,54,829,-1,70,830,-1,59,831,-1,70,22,-1,54,832,833,-1,71,834,-1,56,835,-1,71,22,-1,54,836,837,838,839,-1,71,834,-1,56,840,841,-1,71,22,-1,54,842,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,846,847,848,849,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,852,853,-1,72,58,-1,57,854,-1,72,22,-1,54,855,856,857,858,-1,73,128,-1,74,269,-1,73,22,-1,54,859,860,861,862,-1,71,834,-1,56,863,864,865,866,867,-1,71,22,-1,54,868,869,-1,68,22,-1,0,870,-1,12,108,-1,13,871,-1,12,22,-1,0,872,873,-1,62,754,-1,48,874,875,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,0,1659,22,-1,60,737,-1,47,877,-1,60,22,-1,0,878,879,880,881,-1,60,737,-1,47,882,-1,60,22,-1,0,883,-1,60,737,-1,47,884,885,-1,60,22,-1,75,886,-1,58,887,-1,75,22,-1,0,888,216],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1660],"calls":[]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,676,-1,5,677,-1,0,678,679,680,-1,5,681,-1,0,682,683,684,-1,40,685,-1,0,686,-1,52,687,-1,0,688,689,-1,53,690,-1,54,691,-1,55,692,693,-1,54,954,695,696,-1,56,697,-1,54,698,-1,56,699,700,701,-1,54,955,956,957,958,959,-1,57,960,-1,54,705,706,961,962,963,964,965,-1,56,966,967,968,-1,54,714,715,-1,0,969,970,-1,48,971,-1,47,719,-1,0,972,-1,47,973,-1,0,722,-1,47,723,724,-1,58,974,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,798,-1,4,58,-1,5,799,-1,4,22,-1,0,800,-1,15,114,-1,16,801,-1,15,22,-1,16,802,-1,0,803,804,805,806,807,-1,4,58,-1,5,808,-1,4,22,-1,0,809,810,811,812,-1,41,294,-1,40,813,814,815,-1,41,22,-1,0,816,817,818,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,821,-1,66,22,-1,0,822,-1,67,823,-1,53,824,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,828,-1,69,22,-1,54,829,-1,70,830,-1,59,831,-1,70,22,-1,54,975,833,-1,71,834,-1,56,835,-1,71,22,-1,54,836,837,838,839,-1,71,834,-1,56,840,841,-1,71,22,-1,54,842,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,846,847,848,849,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,976,-1,73,128,-1,74,977,22,-1,73,22,-1,54,978,979,980,981,982,983,984,985,-1,72,58,-1,57,986,-1,72,22,-1,54,855,856,857,987,-1,73,128,-1,74,269,-1,73,22,-1,54,988,989,990,991,992,-1,71,834,-1,56,993,994,995,996,997,998,999,-1,71,22,-1,54,868,1000,-1,68,22,-1,0,1001,1002,1003,-1,12,108,-1,13,1004,1005,-1,12,22,-1,0,1006,-1,62,754,-1,48,1007,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,0,1659,22,-1,60,737,-1,47,877,-1,60,22,-1,0,1008,1009,1010,1011,1012,-1,60,737,-1,47,1013,1014,-1,60,22,-1,0,883,-1,60,737,-1,47,884,1015,-1,60,22,-1,75,886,-1,58,1016,1017,1018,-1,75,22,-1,0,1019],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",54,"pointGlassTint",54,"pointShadow",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"modelShade",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",56,"areaShadow",56,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1661],"calls":[]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,1126,1127,-1,5,1128,-1,0,1129,1130,1131,1132,-1,5,1133,-1,0,682,1134,684,-1,40,1135,-1,0,1136,-1,52,1137,1138,-1,0,688,689,-1,53,1139,-1,54,691,-1,55,692,1140,-1,54,694,1141,-1,56,1142,-1,54,698,-1,56,1143,1144,1145,1146,1147,1148,-1,54,702,703,-1,57,1149,-1,54,705,706,1150,1151,1152,-1,56,1153,1154,1155,-1,54,714,715,-1,0,1156,1157,-1,48,1158,-1,47,719,-1,0,1159,1160,-1,47,1161,-1,0,722,-1,47,723,724,-1,58,1162,1163,1164,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,1165,-1,18,128,-1,17,1166,-1,18,22,-1,0,1167,-1,4,58,-1,5,1168,-1,4,22,-1,0,1169,-1,15,114,-1,16,1170,-1,15,22,-1,16,1171,1172,-1,0,1173,1174,1175,1176,1177,1178,1179,-1,4,58,-1,5,1180,1181,-1,4,22,-1,0,1182,1183,1184,1185,-1,41,294,-1,40,1186,1187,-1,41,22,-1,0,1188,1189,1190,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,1191,1192,1193,-1,66,22,-1,0,822,-1,67,823,-1,53,1194,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,1195,-1,69,22,-1,54,829,-1,70,830,-1,59,1196,-1,70,22,-1,54,832,1197,1198,1199,-1,71,834,-1,56,835,-1,71,22,-1,54,836,1200,839,-1,71,834,-1,56,1201,1202,-1,71,22,-1,54,1203,1204,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,1205,1206,1207,1208,1209,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,852,853,-1,72,58,-1,57,1210,-1,72,22,-1,54,855,856,857,1211,-1,73,128,-1,74,269,-1,73,22,-1,54,859,1212,1213,1214,862,-1,71,834,-1,56,1215,-1,71,22,-1,54,868,869,-1,68,22,-1,0,1216,-1,12,108,-1,13,1217,-1,12,22,-1,0,1218,1219,1220,873,-1,62,754,-1,48,1221,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,0,1659,22,-1,60,737,-1,47,877,-1,60,22,-1,0,1222,1223,1224,-1,60,737,-1,47,1225,1226,1227,-1,60,22,-1,0,883,-1,60,737,-1,47,884,1228,-1,60,22,-1,75,886,-1,58,1229,-1,75,22,-1,0,1230],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1662],"calls":[]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,1126,1127,-1,5,1128,-1,0,1129,1130,1131,1132,-1,5,1133,-1,0,682,1134,684,-1,40,1135,-1,0,1136,-1,52,1137,1138,-1,0,688,689,-1,53,1139,-1,54,691,-1,55,692,1140,-1,54,954,1141,-1,56,1142,-1,54,698,-1,56,1143,1144,1145,1146,1147,1148,-1,54,955,956,1235,1236,-1,57,1237,-1,54,705,706,1238,1239,1240,1241,1242,-1,56,1243,1244,1163,1245,1246,1247,-1,54,714,715,-1,0,1248,1249,1250,-1,48,1251,-1,47,719,-1,0,1252,1253,-1,47,1254,1255,-1,0,722,-1,47,723,724,-1,58,1256,1257,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,1165,-1,18,128,-1,17,1166,-1,18,22,-1,0,1167,-1,4,58,-1,5,1168,-1,4,22,-1,0,1169,-1,15,114,-1,16,1170,-1,15,22,-1,16,1171,1172,-1,0,1173,1174,1175,1176,1177,1178,1179,-1,4,58,-1,5,1180,1181,-1,4,22,-1,0,1182,1183,1184,1185,-1,41,294,-1,40,1186,1187,-1,41,22,-1,0,1188,1189,1190,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,1191,1192,1193,-1,66,22,-1,0,822,-1,67,823,-1,53,1194,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,1195,-1,69,22,-1,54,829,-1,70,830,-1,59,1196,-1,70,22,-1,54,975,1197,1198,1199,-1,71,834,-1,56,835,-1,71,22,-1,54,836,1200,839,-1,71,834,-1,56,1201,1202,-1,71,22,-1,54,1203,1204,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,1205,1206,1207,1208,1209,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,1258,-1,73,128,-1,74,977,22,-1,73,22,-1,54,978,979,980,1259,1260,1261,1262,1263,1264,1265,-1,72,58,-1,57,1266,-1,72,22,-1,54,855,856,857,1267,-1,73,128,-1,74,269,-1,73,22,-1,54,1268,1269,1270,1271,1272,992,-1,71,834,-1,56,1273,1274,995,1275,1276,1277,1278,1279,1280,1281,1282,1283,1284,-1,71,22,-1,54,868,1000,-1,68,22,-1,0,1285,1286,1287,1288,-1,12,108,-1,13,1289,-1,12,22,-1,0,1290,-1,62,754,-1,48,1291,1292,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,0,1659,22,-1,60,737,-1,47,877,-1,60,22,-1,0,1293,1294,1295,1296,1297,-1,60,737,-1,47,1298,1299,1300,1301,-1,60,22,-1,0,883,-1,60,737,-1,47,884,1302,-1,60,22,-1,75,886,-1,58,1303,1304,-1,75,22,-1,0,1305],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",54,"pointGlassTint",54,"pointShadow",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"modelShade",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",56,"areaShadow",56,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1663],"calls":[]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,676,-1,5,677,-1,0,1340,1341,1342,1343,1344,1345,-1,5,1346,-1,0,682,1347,1348,1349,1350,-1,40,1351,-1,0,1352,1353,-1,52,1354,-1,0,688,689,-1,53,1355,-1,54,691,-1,55,692,1356,-1,54,694,1357,-1,56,1358,-1,54,698,-1,56,1359,1360,1361,-1,54,702,703,-1,57,1362,-1,54,705,706,1363,1364,1365,-1,56,1366,1367,-1,54,714,715,-1,0,1368,1369,-1,48,1370,-1,47,719,-1,0,1371,-1,47,1372,1373,1374,-1,0,722,-1,47,723,724,-1,58,1375,1376,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,798,-1,4,58,-1,5,799,-1,4,22,-1,0,1377,-1,15,114,-1,16,1378,-1,15,22,-1,16,1379,-1,0,1380,1381,1382,1383,1384,-1,4,58,-1,5,1385,-1,4,22,-1,0,1386,1387,1388,1389,1390,-1,41,294,-1,40,1391,1392,1393,-1,41,22,-1,0,1394,1395,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,1396,1397,-1,66,22,-1,0,822,-1,67,823,-1,53,1398,1399,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,1400,-1,69,22,-1,54,829,-1,70,830,-1,59,1401,-1,70,22,-1,54,832,1402,1403,-1,71,834,-1,56,835,-1,71,22,-1,54,836,1404,839,-1,71,834,-1,56,1405,1406,1407,1408,-1,71,22,-1,54,1409,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,1410,1411,1412,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,852,853,-1,72,58,-1,57,1413,-1,72,22,-1,54,855,856,857,1414,-1,73,128,-1,74,269,-1,73,22,-1,54,859,1415,1416,1417,862,-1,71,834,-1,56,1418,1419,1420,1421,-1,71,22,-1,54,868,869,-1,68,22,-1,0,1422,1423,-1,12,108,-1,13,1424,-1,12,22,-1,0,1425,873,-1,62,754,-1,48,1426,1427,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,0,1659,22,-1,60,737,-1,47,877,-1,60,22,-1,0,1428,1429,1009,1430,1431,1432,-1,60,737,-1,47,1433,1434,1435,1436,-1,60,22,-1,0,883,-1,60,737,-1,47,884,1437,216,-1,60,22,-1,75,886,-1,58,1438,1439,-1,75,22,-1,0,1440],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1664],"calls":[]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,676,-1,5,677,-1,0,1340,1341,1342,1343,1344,1345,-1,5,1346,-1,0,682,1347,1348,1349,1350,-1,40,1351,-1,0,1352,1353,-1,52,1354,-1,0,688,689,-1,53,1355,-1,54,691,-1,55,692,1356,-1,54,954,1357,-1,56,1358,-1,54,698,-1,56,1359,1360,1361,-1,54,955,956,1443,1444,-1,57,1445,-1,54,705,706,1446,1447,1448,1449,-1,56,1450,1451,1452,-1,54,714,715,-1,0,1453,-1,48,1454,-1,47,719,-1,0,1455,-1,47,1456,-1,0,722,-1,47,723,724,-1,58,1457,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,798,-1,4,58,-1,5,799,-1,4,22,-1,0,1377,-1,15,114,-1,16,1378,-1,15,22,-1,16,1379,-1,0,1380,1381,1382,1383,1384,-1,4,58,-1,5,1385,-1,4,22,-1,0,1386,1387,1388,1389,1390,-1,41,294,-1,40,1391,1392,1393,-1,41,22,-1,0,1394,1395,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,1396,1397,-1,66,22,-1,0,822,-1,67,823,-1,53,1398,1399,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,1400,-1,69,22,-1,54,829,-1,70,830,-1,59,1401,-1,70,22,-1,54,975,1402,1403,-1,71,834,-1,56,835,-1,71,22,-1,54,836,1404,839,-1,71,834,-1,56,1405,1406,1407,1408,-1,71,22,-1,54,1409,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,1410,1411,1412,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,1458,-1,73,128,-1,74,977,22,-1,73,22,-1,54,978,979,980,1459,1460,1461,1462,1463,1464,-1,72,58,-1,57,1465,1466,-1,72,22,-1,54,855,856,857,1467,-1,73,128,-1,74,269,-1,73,22,-1,54,1468,1469,1470,992,-1,71,834,-1,56,1471,1472,1473,1474,1475,995,1476,1477,1478,-1,71,22,-1,54,868,1000,-1,68,22,-1,0,1479,1480,1481,-1,12,108,-1,13,1482,1483,-1,12,22,-1,0,1484,-1,62,754,-1,48,1485,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,0,1659,22,-1,60,737,-1,47,877,-1,60,22,-1,0,1486,1487,1488,-1,60,737,-1,47,1489,1490,1491,-1,60,22,-1,0,883,-1,60,737,-1,47,884,1492,-1,60,22,-1,75,886,-1,58,1493,-1,75,22,-1,0,1494,1495],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",54,"pointGlassTint",54,"pointShadow",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"modelShade",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",56,"areaShadow",56,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1665],"calls":[]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,1126,1127,-1,5,1128,-1,0,1340,1498,1499,1500,1501,1502,-1,5,1503,-1,0,682,1504,1505,1506,1507,-1,40,1508,1352,1509,-1,0,1510,-1,52,1511,-1,0,688,689,-1,53,1512,-1,54,691,-1,55,692,1513,-1,54,694,1514,-1,56,1515,-1,54,698,-1,56,1516,1517,1518,1144,1519,1520,1521,-1,54,702,703,-1,57,1522,-1,54,705,706,1523,1524,1525,-1,56,1526,-1,54,714,715,-1,0,1527,1528,-1,48,1529,-1,47,719,-1,0,1530,-1,47,1531,1532,-1,0,722,-1,47,723,724,-1,58,1533,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,1165,-1,18,128,-1,17,1166,-1,18,22,-1,0,1167,-1,4,58,-1,5,1168,-1,4,22,-1,0,1534,1535,1536,-1,15,114,-1,16,1537,-1,15,22,-1,16,1538,-1,0,1539,1540,-1,4,58,-1,5,1541,1542,-1,4,22,-1,0,1543,1544,1545,1546,1547,1548,1549,1550,-1,41,294,-1,40,1551,-1,41,22,-1,0,1552,1553,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,1554,-1,66,22,-1,0,822,-1,67,823,-1,53,1555,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,1556,1557,1558,-1,69,22,-1,54,829,-1,70,830,-1,59,1559,-1,70,22,-1,54,832,1560,-1,71,834,-1,56,835,-1,71,22,-1,54,836,1561,839,-1,71,834,-1,56,1562,-1,71,22,-1,54,1563,1564,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,1565,1566,1567,1568,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,852,853,-1,72,58,-1,57,1569,-1,72,22,-1,54,855,856,857,1570,-1,73,128,-1,74,269,-1,73,22,-1,54,859,1571,1572,862,-1,71,834,-1,56,1573,1574,1575,1576,-1,71,22,-1,54,868,869,-1,68,22,-1,0,1577,1578,1579,-1,12,108,-1,13,1580,-1,12,22,-1,0,1581,1220,873,-1,62,754,-1,48,1582,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,0,1659,22,-1,60,737,-1,47,877,-1,60,22,-1,0,1583,1584,1585,1586,-1,60,737,-1,47,1587,1588,1589,1590,-1,60,22,-1,0,883,-1,60,737,-1,47,884,1591,-1,60,22,-1,75,886,-1,58,1592,-1,75,22,-1,0,1593],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1666],"calls":[]},{"name":"main_1","body":[-1,0,639,-1,46,640,-1,0,641,-1,5,642,-1,16,643,-1,47,644,-1,48,645,-1,0,646,-1,47,647,648,-1,16,649,-1,0,650,651,-1,5,652,-1,0,653,654,-1,47,655,-1,0,656,657,-1,5,658,-1,48,659,-1,49,660,-1,0,661,-1,47,662,663,664,665,-1,48,666,667,-1,50,668,-1,0,669,-1,10,670,671,-1,0,672,673,-1,51,674,-1,0,675,1126,1127,-1,5,1128,-1,0,1340,1498,1499,1500,1501,1502,-1,5,1503,-1,0,682,1504,1505,1506,1507,-1,40,1508,1352,1509,-1,0,1510,-1,52,1511,-1,0,688,689,-1,53,1512,-1,54,691,-1,55,692,1513,-1,54,954,1514,-1,56,1515,-1,54,698,-1,56,1516,1517,1518,1144,1519,1520,1521,-1,54,955,956,1596,1597,1598,-1,57,1599,-1,54,705,706,1600,1601,1602,1603,-1,56,1604,1605,1606,1607,1608,-1,54,714,715,-1,0,1609,1610,-1,48,1611,-1,47,719,-1,0,1612,1613,-1,47,1614,1615,-1,0,722,-1,47,723,724,-1,58,1616,1617,-1,0,726,293,-1,47,727,-1,0,728,-1,47,729,-1,0,730,-1,59,731,-1,54,732,-1,47,733,-1,0,734,735,736,-1,60,737,-1,47,738,-1,60,22,-1,0,739,-1,61,740,-1,46,741,-1,61,22,-1,0,742,-1,4,58,-1,5,743,-1,4,22,-1,0,744,-1,15,114,-1,16,745,-1,15,22,-1,16,746,-1,0,747,-1,15,114,-1,16,748,-1,15,22,-1,16,749,750,-1,60,737,-1,47,751,-1,60,752,-1,47,753,-1,60,22,-1,62,754,-1,48,755,-1,62,22,-1,0,756,-1,60,737,-1,47,757,758,-1,60,22,-1,0,759,-1,15,114,-1,16,760,-1,15,22,-1,16,761,-1,0,762,763,-1,4,58,-1,5,764,-1,4,22,-1,0,765,766,-1,60,737,-1,47,767,-1,60,22,-1,0,768,-1,4,58,-1,5,769,-1,4,22,-1,62,754,-1,48,770,-1,62,22,-1,0,771,-1,63,772,-1,49,773,-1,63,22,-1,49,774,-1,0,775,-1,60,737,-1,47,776,-1,60,22,-1,0,777,-1,60,737,-1,47,778,-1,60,752,-1,47,779,780,781,782,783,784,785,-1,60,22,-1,0,786,-1,62,754,-1,48,787,-1,62,22,-1,0,788,-1,64,789,-1,50,790,-1,64,22,-1,50,791,-1,0,792,-1,11,105,-1,10,793,794,-1,11,22,-1,0,795,-1,65,796,-1,51,797,-1,65,22,-1,0,1165,-1,18,128,-1,17,1166,-1,18,22,-1,0,1167,-1,4,58,-1,5,1168,-1,4,22,-1,0,1534,1535,1536,-1,15,114,-1,16,1537,-1,15,22,-1,16,1538,-1,0,1539,1540,-1,4,58,-1,5,1541,1542,-1,4,22,-1,0,1543,1544,1545,1546,1547,1548,1549,1550,-1,41,294,-1,40,1551,-1,41,22,-1,0,1552,1553,-1,41,294,-1,40,819,-1,41,22,-1,0,22,-1,66,820,-1,52,1554,-1,66,22,-1,0,822,-1,67,823,-1,53,1555,-1,67,22,-1,68,825,-1,54,826,-1,69,827,-1,55,1556,1557,1558,-1,69,22,-1,54,829,-1,70,830,-1,59,1559,-1,70,22,-1,54,975,1560,-1,71,834,-1,56,835,-1,71,22,-1,54,836,1561,839,-1,71,834,-1,56,1562,-1,71,22,-1,54,1563,1564,843,839,-1,71,834,-1,56,844,-1,71,22,-1,54,845,-1,71,834,-1,56,1565,1566,1567,1568,-1,71,22,-1,54,850,-1,71,834,-1,56,851,-1,71,22,-1,54,1618,-1,73,128,-1,74,977,22,-1,73,22,-1,54,978,979,980,1619,1620,1621,1622,-1,72,58,-1,57,1623,-1,72,22,-1,54,855,856,857,1624,1625,-1,73,128,-1,74,269,-1,73,22,-1,54,1626,1627,1628,1629,1630,992,-1,71,834,-1,56,1631,1632,1633,1634,995,1635,1636,1637,1638,1639,1640,-1,71,22,-1,54,868,1000,-1,68,22,-1,0,1641,1642,1643,-1,12,108,-1,13,1644,-1,12,22,-1,0,1645,-1,62,754,-1,48,1646,-1,62,22,-1,11,105,-1,10,876,-1,11,22,-1,0,1659,22,-1,60,737,-1,47,877,-1,60,22,-1,0,1647,1648,1649,-1,60,737,-1,47,1650,1651,1652,1653,-1,60,22,-1,0,883,-1,60,737,-1,47,884,1654,-1,60,22,-1,75,886,-1,58,1655,1656,-1,75,22,-1,0,1657],"calls":[0,"projectSurface",0,"fxClear",46,"fxLoad",46,"fxAnimate",0,"modelSurfaceAt",5,"reliefBegin",16,"layered",16,"layeredBegin",16,"layeredSpecular",47,"ditherKeeps",47,"ditherThreshold",48,"overlayCuts",0,"albedoTexel",47,"cutoutAlpha",47,"cutoutShare",47,"cutoutKeeps",47,"coverageAlpha",16,"layeredColor",0,"ormTexel",5,"reliefSurface",0,"fxWeather",0,"fxWindows",0,"normalMapped",5,"reliefNormal",48,"overlayWrinkle",49,"detailed",49,"surfaceDetail",47,"grain",47,"surfaceHeight",48,"overlayRimBase",50,"iridescent",50,"iridescentBase",10,"customSurface",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",51,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",5,"reliefSunShade",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",16,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"grain",5,"reliefPolish",0,"mirrored_2",0,"reliefWaters",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",40,"mirrorOver",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",52,"reflectionAir",52,"reflectionSurfaceOut",53,"driftLightShare",55,"clusterTexel",54,"clusterTexel",56,"clusterTexel",56,"areaBarnDoors",56,"areaSignedForm",56,"areaLightAdd",54,"pointGlassTint",54,"pointShadow",57,"reliefLampShade",54,"modelLight",74,"hairUnder",54,"modelShade",54,"highlightTint",54,"physicalSpecular",54,"physicalLobe",54,"sphereLobe",56,"areaShadow",56,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",13,"emissiveMask",0,"fxEmission",48,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",47,"normalMapped",47,"heldLight",47,"applyOutputTransform",58,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1667],"calls":[]},{"name":"","body":[-1,0,1668],"calls":[]},{"name":"","body":[-1,0,1669],"calls":[]},{"name":"","body":[-1,0,1670],"calls":[]},{"name":"","body":[-1,0,1671],"calls":[]},{"name":"channelBend","body":[-1,0,1672],"calls":[]},{"name":"main_1","body":[-1,0,1673,1674,1675,1676,1677,1678,1679,1680],"calls":[0,"channelBend"]},{"name":"main","body":[-1,0,1681],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,1682],"calls":[]},{"name":"","body":[-1,0,1683],"calls":[]},{"name":"clothTexel","body":[-1,0,1684],"calls":[]},{"name":"clothParticle","body":[-1,0,1685],"calls":[0,"clothTexel"]},{"name":"clothLean","body":[-1,0,1686,1687,1688],"calls":[0,"clothTexel",0,"clothParticle"]},{"name":"clothSqueezed","body":[-1,0,1689],"calls":[0,"clothTexel"]},{"name":"clothPlace","body":[-1,0,1690,1691,1692,1693,1694,1695,1696,1697,1698,1699,1700],"calls":[0,"clothTexel",0,"clothParticle",0,"clothSqueezed",0,"clothLean"]},{"name":"jointMatrix","body":[-1,0,1701],"calls":[]},{"name":"quatMul","body":[-1,0,1702,1703],"calls":[]},{"name":"jointRotation","body":[-1,0,1704,1705,1706],"calls":[]},{"name":"blendDual","body":[-1,0,1707,1708,1709,1710],"calls":[0,"jointMatrix",0,"jointRotation",0,"quatMul"]},{"name":"skinDualMatrix","body":[-1,0,1711,1712,-1,81,1713,1714,-1,0,1715,1716,1717,1718,1719,-1,82,1720,-1,81,1721,1722,1723,-1,82,22,-1,0,1724,1725],"calls":[0,"jointMatrix",0,"jointRotation",0,"blendDual",81,"blendDual",0,"quatMul"]},{"name":"skinDual","body":[-1,0,1726],"calls":[]},{"name":"skinMatrix","body":[-1,0,1727,-1,81,1728,-1,0,1729,1730,1731,-1,82,1720,-1,81,1732,1733,-1,82,22,-1,0,1734],"calls":[0,"skinDual",0,"skinDualMatrix",0,"jointMatrix",81,"jointMatrix"]},{"name":"main_1","body":[-1,0,1673,1674,1735,1676,1736,-1,83,1737,1738,-1,0,1739,1740,1741,1742,-1,84,1743,-1,83,1744,1745,-1,84,22,-1,0,1746,1747,1748,1680],"calls":[0,"skinMatrix",0,"channelBend",83,"clothPlace"]},{"name":"main","body":[-1,0,1749,1750],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,1751],"calls":[]},{"name":"","body":[-1,0,1752],"calls":[]},{"name":"morphTurn","body":[-1,0,1753],"calls":[]},{"name":"morphOffset","body":[-1,0,1754,1755,1715,1756,1757,1758,1759,1760,1761],"calls":[0,"morphTurn"]},{"name":"main_1","body":[-1,0,1673,1674,1762,1676,1763,1764,1765,1766,1767,1748,1680],"calls":[0,"morphOffset",0,"channelBend"]},{"name":"main","body":[-1,0,1768],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,1769],"calls":[]},{"name":"main_1","body":[-1,0,1673,1674,1770,1676,1763,1771,-1,83,1737,1772,-1,0,1773,-1,84,1743,-1,83,1774,-1,84,22,-1,0,1775,1776,1680],"calls":[0,"morphOffset",0,"skinMatrix",0,"channelBend",83,"clothPlace"]},{"name":"","body":[-1,0,1777],"calls":[]},{"name":"","body":[-1,0,1778],"calls":[]},{"name":"","body":[-1,0,1779],"calls":[]},{"name":"","body":[-1,0,1780],"calls":[]},{"name":"main_1","body":[-1,0,1673,1674,1675,1676,1781,-1,85,1782,-1,0,1783,1784,-1,86,1785,-1,85,1786,-1,86,22,-1,0,1787,1788,1789,1790,-1,86,1785,-1,85,1791,1792,1793,-1,86,22,-1,0,1794,1680],"calls":[]},{"name":"main","body":[-1,0,1795],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,1796],"calls":[]},{"name":"","body":[-1,0,1797],"calls":[]},{"name":"boneTurn","body":[-1,0,1798],"calls":[]},{"name":"boneAnimate","body":[-1,0,1799,1800,1801,1802],"calls":[0,"boneTurn"]},{"name":"main_1","body":[-1,0,1673,1674,1675,1803,1781,-1,85,1782,-1,0,1783,1804,-1,86,1785,-1,85,1786,-1,86,22,-1,0,1805,1806,1790,-1,86,1785,-1,85,1791,1792,1793,-1,86,22,-1,0,1794,1680],"calls":[0,"boneAnimate"]},{"name":"main","body":[-1,0,1807],"calls":[0,"main",0,"main_1"]}]};

/** One entry per permutation, keyed by the flags that are on. See `variantKey`. */
export const FLAT_FRAG: ReturnType<typeof storedShader> = storedShader(STORE, {
  "none": [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211],
  "pointShadows": [0,212,2,213,214,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,215,216,217,218,219,220,221,222,223,224,225,57,58,59,60,61,226,227,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,228,211],
  "directionalShadows": [0,229,2,230,231,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,232,233,215,234,235,236,237,220,238,239,240,241,242,243,244,245,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,246,247],
  "directionalShadows+pointShadows": [0,248,2,249,250,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,215,216,217,218,219,220,221,222,223,224,225,57,58,59,60,61,226,227,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,232,233,234,235,236,237,238,239,240,241,242,243,244,245,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,251,247],
  "environmentProbe": [0,252,2,3,253,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,216,254,255,256,257,258,259,260,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,261,262,263,264,265,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,266,211],
  "environmentProbe+pointShadows": [0,267,2,213,268,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,215,216,217,218,219,220,221,222,223,224,225,57,58,59,60,61,226,227,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,254,255,256,257,258,259,260,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,261,262,263,264,265,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,269,211],
  "directionalShadows+environmentProbe": [0,270,2,230,271,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,216,254,255,256,257,258,259,260,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,261,262,263,264,265,124,232,233,215,234,235,236,237,220,238,239,240,241,242,243,244,245,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,272,247],
  "directionalShadows+environmentProbe+pointShadows": [0,273,2,249,274,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,215,216,217,218,219,220,221,222,223,224,225,57,58,59,60,61,226,227,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,254,255,256,257,258,259,260,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,261,262,263,264,265,124,232,233,234,235,236,237,238,239,240,241,242,243,244,245,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,275,247],
  "nightEmissive": [0,276,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,277,211],
  "nightEmissive+pointShadows": [0,278,2,213,214,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,215,216,217,218,219,220,221,222,223,224,225,57,58,59,60,61,226,227,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,279,211],
  "directionalShadows+nightEmissive": [0,280,2,230,231,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,232,233,215,234,235,236,237,220,238,239,240,241,242,243,244,245,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,281,247],
  "directionalShadows+nightEmissive+pointShadows": [0,282,2,249,250,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,215,216,217,218,219,220,221,222,223,224,225,57,58,59,60,61,226,227,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,232,233,234,235,236,237,238,239,240,241,242,243,244,245,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,283,247],
  "environmentProbe+nightEmissive": [0,284,2,3,253,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,216,254,255,256,257,258,259,260,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,261,262,263,264,265,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,285,211],
  "environmentProbe+nightEmissive+pointShadows": [0,286,2,213,268,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,215,216,217,218,219,220,221,222,223,224,225,57,58,59,60,61,226,227,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,254,255,256,257,258,259,260,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,261,262,263,264,265,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,287,211],
  "directionalShadows+environmentProbe+nightEmissive": [0,288,2,230,271,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,216,254,255,256,257,258,259,260,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,261,262,263,264,265,124,232,233,215,234,235,236,237,220,238,239,240,241,242,243,244,245,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,289,247],
  "directionalShadows+environmentProbe+nightEmissive+pointShadows": [0,290,2,249,274,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,215,216,217,218,219,220,221,222,223,224,225,57,58,59,60,61,226,227,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,254,255,256,257,258,259,260,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,261,262,263,264,265,124,232,233,234,235,236,237,238,239,240,241,242,243,244,245,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,291,247],
});
/** Each permutation whole, with every switch's code in it. */
export const FLAT_FRAG_WGSL: Readonly<Record<string, string>> = FLAT_FRAG.whole;

/** One entry per permutation, keyed by the flags that are on. See `variantKey`. */
export const FLAT_VERT: ReturnType<typeof storedShader> = storedShader(STORE, {
  "none": [292,293,294,295,296,297,298,299],
  "skinned": [292,293,294,295,300,301,302,303,304,305,306,297,307,308,309,310,311,312,313,314,315],
  "morphed": [292,316,294,295,317,297,318,319,320,321],
  "morphed+skinned": [292,316,294,295,300,322,302,303,304,305,306,297,307,308,309,310,311,312,313,318,319,323,315],
  "instanced": [324,325,294,295,326,327,328,329],
  "animated+instanced": [324,330,294,295,326,331,332,333,334,335],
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
      "uniformSize": 3440,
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
        "uUnderwaterFactor": {
          "offset": 140,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 192,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMin": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 272,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 336,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 352,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 356,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 360,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 368,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 624,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 880,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1136,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1392,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1648,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 1904,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2160,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2416,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2672,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 2928,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 2940,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 2944,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3008,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3072,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3136,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3200,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3264,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3328,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3392,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3408,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3424,
          "size": 16,
          "type": "vec4"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "pointShadows": {
      "uniforms": 1,
      "uniformSize": 6512,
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
        "uUnderwaterFactor": {
          "offset": 140,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 192,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMin": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 272,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 336,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 352,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 356,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 360,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 368,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 624,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 880,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1136,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1392,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1648,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 1904,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2160,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2416,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2672,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 2928,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 2940,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 2944,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3008,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3072,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3136,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3200,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3264,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3328,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3584,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3840,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4096,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4352,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4608,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 4864,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5120,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5376,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5632,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 5888,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 5952,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6016,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6080,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6144,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6208,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6272,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6336,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6400,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6464,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6480,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6496,
          "size": 16,
          "type": "vec4"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "directionalShadows": {
      "uniforms": 1,
      "uniformSize": 3456,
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
        "uShadowMaxDistance": {
          "offset": 12,
          "size": 4,
          "type": "float"
        },
        "uSunLayers": {
          "offset": 16,
          "size": 4,
          "type": "int"
        },
        "uShadowMaxSlope": {
          "offset": 20,
          "size": 4,
          "type": "float"
        },
        "uShadowFilterTaps": {
          "offset": 24,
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
        "uUnderwaterFactor": {
          "offset": 156,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMin": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 288,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 352,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 368,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 372,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 376,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 384,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 640,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 896,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1152,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1408,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1664,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 1920,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2176,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2432,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2688,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 2944,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 2956,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 2960,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3024,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3088,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3152,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3216,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3280,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3344,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3408,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3424,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3440,
          "size": 16,
          "type": "vec4"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "directionalShadows+pointShadows": {
      "uniforms": 1,
      "uniformSize": 6528,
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
        "uShadowMaxDistance": {
          "offset": 12,
          "size": 4,
          "type": "float"
        },
        "uSunLayers": {
          "offset": 16,
          "size": 4,
          "type": "int"
        },
        "uShadowMaxSlope": {
          "offset": 20,
          "size": 4,
          "type": "float"
        },
        "uShadowFilterTaps": {
          "offset": 24,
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
        "uUnderwaterFactor": {
          "offset": 156,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMin": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 288,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 352,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 368,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 372,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 376,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 384,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 640,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 896,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1152,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1408,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1664,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 1920,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2176,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2432,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2688,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 2944,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 2956,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 2960,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3024,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3088,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3152,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3216,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3280,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3344,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3600,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3856,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4112,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4368,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4624,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 4880,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5136,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5392,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5648,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 5904,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 5968,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6032,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6096,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6160,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6224,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6288,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6352,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6416,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6480,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6496,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6512,
          "size": 16,
          "type": "vec4"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "environmentProbe": {
      "uniforms": 1,
      "uniformSize": 3536,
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
        "uUnderwaterFactor": {
          "offset": 140,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 192,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentEnabled": {
          "offset": 240,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 244,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 248,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 252,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 256,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 304,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 316,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 336,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 352,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 368,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 432,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 448,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 452,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 456,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 464,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 720,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 976,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1232,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1488,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1744,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2000,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2256,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2512,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2768,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3024,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3036,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3040,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3104,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3168,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3232,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3296,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3360,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3424,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3488,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3504,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3520,
          "size": 16,
          "type": "vec4"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "environmentProbe+pointShadows": {
      "uniforms": 1,
      "uniformSize": 6608,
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
        "uUnderwaterFactor": {
          "offset": 140,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 192,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentEnabled": {
          "offset": 240,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 244,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 248,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 252,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 256,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 304,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 316,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 336,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 352,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 368,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 432,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 448,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 452,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 456,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 464,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 720,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 976,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1232,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1488,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1744,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2000,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2256,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2512,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2768,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3024,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3036,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3040,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3104,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3168,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3232,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3296,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3360,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3424,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3680,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3936,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4192,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4448,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4704,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 4960,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5216,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5472,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5728,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 5984,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 6048,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6112,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6176,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6240,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6304,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6368,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6432,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6496,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6560,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6576,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6592,
          "size": 16,
          "type": "vec4"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "directionalShadows+environmentProbe": {
      "uniforms": 1,
      "uniformSize": 3552,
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
        "uShadowMaxDistance": {
          "offset": 12,
          "size": 4,
          "type": "float"
        },
        "uSunLayers": {
          "offset": 16,
          "size": 4,
          "type": "int"
        },
        "uShadowMaxSlope": {
          "offset": 20,
          "size": 4,
          "type": "float"
        },
        "uShadowFilterTaps": {
          "offset": 24,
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
        "uUnderwaterFactor": {
          "offset": 156,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentEnabled": {
          "offset": 256,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 260,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 264,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 268,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 272,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 304,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 332,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 336,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 352,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 368,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 384,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 448,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 464,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 468,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 472,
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
        "uLightSourceRadius": {
          "offset": 1248,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1504,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1760,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2016,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2272,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2528,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2784,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3040,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3052,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3056,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3120,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3184,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3248,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3312,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3376,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3440,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3504,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3520,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3536,
          "size": 16,
          "type": "vec4"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "directionalShadows+environmentProbe+pointShadows": {
      "uniforms": 1,
      "uniformSize": 6624,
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
        "uShadowMaxDistance": {
          "offset": 12,
          "size": 4,
          "type": "float"
        },
        "uSunLayers": {
          "offset": 16,
          "size": 4,
          "type": "int"
        },
        "uShadowMaxSlope": {
          "offset": 20,
          "size": 4,
          "type": "float"
        },
        "uShadowFilterTaps": {
          "offset": 24,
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
        "uUnderwaterFactor": {
          "offset": 156,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uEnvironmentEnabled": {
          "offset": 256,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 260,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 264,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 268,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 272,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 304,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 332,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 336,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 352,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 368,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 384,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 448,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 464,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 468,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 472,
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
        "uLightSourceRadius": {
          "offset": 1248,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1504,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1760,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2016,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2272,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2528,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2784,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3040,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3052,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3056,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3120,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3184,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3248,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3312,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3376,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3440,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3696,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3952,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4208,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4464,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4720,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 4976,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5232,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5488,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5744,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 6000,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 6064,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6128,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6192,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6256,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6320,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6384,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6448,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6512,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6576,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6592,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6608,
          "size": 16,
          "type": "vec4"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "nightEmissive": {
      "uniforms": 1,
      "uniformSize": 3456,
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
        "uUnderwaterFactor": {
          "offset": 140,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 192,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 240,
          "size": 4,
          "type": "float"
        },
        "uHighlightMin": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 288,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 352,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 368,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 372,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 376,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 384,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 640,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 896,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1152,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1408,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1664,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 1920,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2176,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2432,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2688,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 2944,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 2956,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 2960,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3024,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3088,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3152,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3216,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3280,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3344,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3408,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3424,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3440,
          "size": 16,
          "type": "vec4"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "nightEmissive+pointShadows": {
      "uniforms": 1,
      "uniformSize": 6528,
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
        "uUnderwaterFactor": {
          "offset": 140,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 192,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 240,
          "size": 4,
          "type": "float"
        },
        "uHighlightMin": {
          "offset": 256,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 272,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 288,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 352,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 368,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 372,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 376,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 384,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 640,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 896,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1152,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1408,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1664,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 1920,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2176,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2432,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2688,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 2944,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 2956,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 2960,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3024,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3088,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3152,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3216,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3280,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3344,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3600,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3856,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4112,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4368,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4624,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 4880,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5136,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5392,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5648,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 5904,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 5968,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6032,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6096,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6160,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6224,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6288,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6352,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6416,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6480,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6496,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6512,
          "size": 16,
          "type": "vec4"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "directionalShadows+nightEmissive": {
      "uniforms": 1,
      "uniformSize": 3472,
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
        "uShadowMaxDistance": {
          "offset": 12,
          "size": 4,
          "type": "float"
        },
        "uSunLayers": {
          "offset": 16,
          "size": 4,
          "type": "int"
        },
        "uShadowMaxSlope": {
          "offset": 20,
          "size": 4,
          "type": "float"
        },
        "uShadowFilterTaps": {
          "offset": 24,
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
        "uUnderwaterFactor": {
          "offset": 156,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 256,
          "size": 4,
          "type": "float"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "directionalShadows+nightEmissive+pointShadows": {
      "uniforms": 1,
      "uniformSize": 6544,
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
        "uShadowMaxDistance": {
          "offset": 12,
          "size": 4,
          "type": "float"
        },
        "uSunLayers": {
          "offset": 16,
          "size": 4,
          "type": "int"
        },
        "uShadowMaxSlope": {
          "offset": 20,
          "size": 4,
          "type": "float"
        },
        "uShadowFilterTaps": {
          "offset": 24,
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
        "uUnderwaterFactor": {
          "offset": 156,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 256,
          "size": 4,
          "type": "float"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "environmentProbe+nightEmissive": {
      "uniforms": 1,
      "uniformSize": 3536,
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
        "uUnderwaterFactor": {
          "offset": 140,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 192,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 240,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEnabled": {
          "offset": 244,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 248,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 252,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 256,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 260,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 304,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 316,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 336,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 352,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 368,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 432,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 448,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 452,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 456,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 464,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 720,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 976,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1232,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1488,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1744,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2000,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2256,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2512,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2768,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3024,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3036,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3040,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3104,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3168,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3232,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3296,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3360,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3424,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3488,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3504,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3520,
          "size": 16,
          "type": "vec4"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "environmentProbe+nightEmissive+pointShadows": {
      "uniforms": 1,
      "uniformSize": 6608,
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
        "uUnderwaterFactor": {
          "offset": 140,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 144,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 192,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 208,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 240,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEnabled": {
          "offset": 244,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 248,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 252,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 256,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 260,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 272,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 304,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 316,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 336,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 352,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 368,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 432,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 448,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 452,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 456,
          "size": 4,
          "type": "int"
        },
        "uLightPos": {
          "offset": 464,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightColor": {
          "offset": 720,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightRadius": {
          "offset": 976,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightSourceRadius": {
          "offset": 1232,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1488,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1744,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2000,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2256,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2512,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2768,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3024,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3036,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3040,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3104,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3168,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3232,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3296,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3360,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3424,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3680,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3936,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4192,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4448,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4704,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 4960,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5216,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5472,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5728,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 5984,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 6048,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6112,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6176,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6240,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6304,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6368,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6432,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6496,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6560,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6576,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6592,
          "size": 16,
          "type": "vec4"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "directionalShadows+environmentProbe+nightEmissive": {
      "uniforms": 1,
      "uniformSize": 3552,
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
        "uShadowMaxDistance": {
          "offset": 12,
          "size": 4,
          "type": "float"
        },
        "uSunLayers": {
          "offset": 16,
          "size": 4,
          "type": "int"
        },
        "uShadowMaxSlope": {
          "offset": 20,
          "size": 4,
          "type": "float"
        },
        "uShadowFilterTaps": {
          "offset": 24,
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
        "uUnderwaterFactor": {
          "offset": 156,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 256,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEnabled": {
          "offset": 260,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 264,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 268,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 272,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 276,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 304,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 332,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 336,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 352,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 368,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 384,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 448,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 464,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 468,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 472,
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
        "uLightSourceRadius": {
          "offset": 1248,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1504,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1760,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2016,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2272,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2528,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2784,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3040,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3052,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3056,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3120,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3184,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3248,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3312,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3376,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 3440,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 3504,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 3520,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 3536,
          "size": 16,
          "type": "vec4"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
      }
    },
    "directionalShadows+environmentProbe+nightEmissive+pointShadows": {
      "uniforms": 1,
      "uniformSize": 6624,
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
        "uShadowMaxDistance": {
          "offset": 12,
          "size": 4,
          "type": "float"
        },
        "uSunLayers": {
          "offset": 16,
          "size": 4,
          "type": "int"
        },
        "uShadowMaxSlope": {
          "offset": 20,
          "size": 4,
          "type": "float"
        },
        "uShadowFilterTaps": {
          "offset": 24,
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
        "uUnderwaterFactor": {
          "offset": 156,
          "size": 4,
          "type": "float"
        },
        "uFogLayer2": {
          "offset": 160,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlow": {
          "offset": 176,
          "size": 16,
          "type": "vec4"
        },
        "uFogGlowDir": {
          "offset": 192,
          "size": 16,
          "type": "vec4"
        },
        "uCameraPos": {
          "offset": 208,
          "size": 12,
          "type": "vec3"
        },
        "uClipPlane": {
          "offset": 224,
          "size": 16,
          "type": "vec4"
        },
        "uSurfaceScene": {
          "offset": 240,
          "size": 16,
          "type": "vec4"
        },
        "uNightEmissive": {
          "offset": 256,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEnabled": {
          "offset": 260,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentMaxLod": {
          "offset": 264,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentEdge": {
          "offset": 268,
          "size": 4,
          "type": "float"
        },
        "uProbeVisibilityEnabled": {
          "offset": 272,
          "size": 4,
          "type": "float"
        },
        "uEnvironmentIrradianceLevel": {
          "offset": 276,
          "size": 4,
          "type": "float"
        },
        "uProbeGridOrigin": {
          "offset": 288,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridInvSpacing": {
          "offset": 304,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridCounts": {
          "offset": 320,
          "size": 12,
          "type": "vec3"
        },
        "uProbeGridAmbient": {
          "offset": 332,
          "size": 4,
          "type": "float"
        },
        "uProbeGridSets": {
          "offset": 336,
          "size": 12,
          "type": "vec3"
        },
        "uHighlightMin": {
          "offset": 352,
          "size": 16,
          "type": "vec4"
        },
        "uHighlightMax": {
          "offset": 368,
          "size": 16,
          "type": "vec4"
        },
        "uView": {
          "offset": 384,
          "size": 64,
          "type": "mat4"
        },
        "uClusterFrustum": {
          "offset": 448,
          "size": 16,
          "type": "vec4"
        },
        "uClustered": {
          "offset": 464,
          "size": 4,
          "type": "int"
        },
        "uLightCount": {
          "offset": 468,
          "size": 4,
          "type": "int"
        },
        "uLightFalloff": {
          "offset": 472,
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
        "uLightSourceRadius": {
          "offset": 1248,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightWeight": {
          "offset": 1504,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightDir": {
          "offset": 1760,
          "size": 256,
          "type": "vec3",
          "length": 16,
          "stride": 16
        },
        "uLightCone": {
          "offset": 2016,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesProfile": {
          "offset": 2272,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightIesAxis": {
          "offset": 2528,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLightCookie": {
          "offset": 2784,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uFixtureShape": {
          "offset": 3040,
          "size": 12,
          "type": "vec3"
        },
        "uAreaLightCount": {
          "offset": 3052,
          "size": 4,
          "type": "int"
        },
        "uAreaLightPos": {
          "offset": 3056,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightColor": {
          "offset": 3120,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightRight": {
          "offset": 3184,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightUp": {
          "offset": 3248,
          "size": 64,
          "type": "vec3",
          "length": 4,
          "stride": 16
        },
        "uAreaLightSize": {
          "offset": 3312,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaLightTwoSided": {
          "offset": 3376,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uPointShadowLayer": {
          "offset": 3440,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowProjection": {
          "offset": 3696,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowNear": {
          "offset": 3952,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowSize": {
          "offset": 4208,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uPointShadowWeight": {
          "offset": 4464,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowLayer": {
          "offset": 4720,
          "size": 256,
          "type": "ivec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowProjection": {
          "offset": 4976,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowNear": {
          "offset": 5232,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowSize": {
          "offset": 5488,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uLivePointShadowWeight": {
          "offset": 5744,
          "size": 256,
          "type": "vec4",
          "length": 16,
          "stride": 16
        },
        "uAreaShadowLayer": {
          "offset": 6000,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowFar": {
          "offset": 6064,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowNear": {
          "offset": 6128,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uAreaShadowWeight": {
          "offset": 6192,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowLayer": {
          "offset": 6256,
          "size": 64,
          "type": "ivec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowFar": {
          "offset": 6320,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowNear": {
          "offset": 6384,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uLiveAreaShadowWeight": {
          "offset": 6448,
          "size": 64,
          "type": "vec4",
          "length": 4,
          "stride": 16
        },
        "uMovingLightViewProj": {
          "offset": 6512,
          "size": 64,
          "type": "mat4"
        },
        "uMovingShadowDepthSpan": {
          "offset": 6576,
          "size": 4,
          "type": "float"
        },
        "uDriftLight": {
          "offset": 6592,
          "size": 16,
          "type": "vec4"
        },
        "uDriftLightOrigin": {
          "offset": 6608,
          "size": 16,
          "type": "vec4"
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
          "size": 12,
          "type": "vec3"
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
          "size": 8,
          "type": "vec2"
        },
        "uOpacity": {
          "offset": 280,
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
        "SURFACE_EXTRAS": 27,
        "LAMPS": 28,
        "LAMP_KINDS": 29,
        "SURFACE_RELIEF": 30,
        "SURFACE_MIRROR": 31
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
