/*
 * Generated from ../flat/index.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

import { storedShader, type ShaderStore } from '../storedShaders.ts';

/** The permutations below, every line of them once. See `scripts/wgsl/compact.mjs`. */
const STORE: ShaderStore = {"texts":["struct MaterialUniforms {\n    uSeeThrough: vec4<f32>,\n    uRefractTint: vec4<f32>,\n    uGlassTint: vec4<f32>,\n    uMaterialFlags: vec4<i32>,\n    uCutout: vec4<f32>,\n    uAmbientSH: array<vec4<f32>, 7>,\n    uNormalStrength: f32,\n    uOrmScale: vec3<f32>,\n    uEnvironmentDials: vec3<f32>,\n    uEnvironmentMixing: vec4<f32>,\n    uEmissiveScale: vec3<f32>,\n    uEmission: vec2<f32>,\n    uOpacity: f32,\n    uWriteMode: vec3<f32>,\n    uLightingEnabled: i32,\n    uFogEnabled: i32,\n    uGrain: f32,\n    uRelief: vec2<f32>,\n    uTextureRelief: f32,\n    uOutputTransform: i32,\n    uOutputExposure: f32,\n    uModelParams: array<vec4<f32>, 2>,\n    uOverlay: array<vec4<f32>, 15>,\n    uWorldUv: vec4<f32>,\n    uLayers: array<vec4<f32>, 4>,\n    uLayerLooks: array<vec4<f32>, 15>,\n    uDetail: array<vec4<f32>, 33>,\n    uEmissiveFlow: array<vec4<f32>, 2>,\n    uIridescence: array<vec4<f32>, 36>,\n    uBaseDecals: array<vec4<f32>, 33>,\n    uDecalReceiver: vec4<f32>,\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","struct FragmentOutput {\n    @location(1) member: vec4<f32>,\n    @location(2) member_1: vec4<f32>,\n    @location(0) member_2: vec4<f32>,\n}","@id(6) override MODEL_ANISOTROPIC: bool = false;\n@id(7) override MODEL_HAIR: bool = false;\n@id(8) override MODEL_SKIN: bool = false;\n@id(9) override MODEL_EYE: bool = false;\n@id(15) override MODEL_FINISH: bool = false;\n@id(11) override SKIN_DIFFUSE: bool = false;\n@id(12) override SKIN_ALBEDO: bool = false;\n@id(14) override PHYSICAL_SPECULAR: bool = true;\n@id(10) override SKIN_SCREEN: bool = false;\n@id(13) override MODEL_LIGHTMAP: bool = false;\n@id(21) override LAYER_LOOKS: bool = true;\n@id(19) override WORLD_UVS: bool = true;\n@id(20) override LAYERED: bool = true;\n@id(23) override EMISSIVE_FLOW: bool = true;\n@id(3) override SURFACE_EFFECTS: bool = true;\n@id(16) override SURFACE_OVERLAY: bool = true;\n@id(22) override SURFACE_DETAIL: bool = true;\n@id(24) override IRIDESCENT_OVERLAY: bool = true;\n@id(25) override BASE_DECALS: bool = true;\n@id(17) override REFLECTION_SURFACE: bool = false;\n@id(4) override DRIFT_LIGHT: bool = true;\n@id(1) override CLUSTERED_LIGHTS: bool = true;\n@id(2) override LIGHT_FIXTURES: bool = true;\n@id(18) override REFLECTION_MAPS: bool = true;\n@id(0) override GLASS_SHADOWS: bool = true;\n@id(5) override MOVING_SUN: bool = true;","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(44) \nvar uClusterTable_t: texture_2d<u32>;\n@group(0) @binding(49) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(50) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(48) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(51) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(52) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(46) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(47) \nvar uFixtureAtlas_s: sampler;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> vEmissive_1: f32;\nvar<private> vThickness_1: f32;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;","fn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}","fn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}","fn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}","fn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {","var _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}","fn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}","fn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed_1.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}","fn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}","fn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);","_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed_1.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed_1.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed_1.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed_1.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed_1.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed_1.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed_1.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed_1.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);","let _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}","fn mediumColor() -> vec3<f32> {\nreturn mix(unnamed_2.uFogColor, unnamed_2.uUnderwaterColor, vec3(unnamed_2.uUnderwaterFactor));\n}","fn hazeDepth(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _start: f32;\nvar _before: f32;\nvar _local: f32;\nvar _t: f32;\nvar _rest: f32;\nvar _denom: f32;","var _depth: f32;\nvar _t2_: f32;","var _rest2_: f32;\nvar _denom2_: f32;\n_start = min(unnamed_2.uFogRange[0u], (*_dist));\nif ((*_dist) > 0f) {\n_local = (_start / (*_dist));\n} else {\n_local = 0f;\n}\n_before = _local;\n_t = (((*_pointY) - unnamed_2.uFogMedium[2u]) * unnamed_2.uFogMedium[1u]);\n_rest = (_t * (1f - _before));\n_denom = select(_rest, 0.0001f, (abs(_rest) < 0.0001f));\n_depth = ((((unnamed_2.uFogMedium[0u] * exp((-(_t) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom)))) / _denom);\nif (unnamed_2.uFogLayer2_[0u] > 0f) {\n_t2_ = (((*_pointY) - unnamed_2.uFogMedium[2u]) * unnamed_2.uFogLayer2_[1u]);\n_rest2_ = (_t2_ * (1f - _before));\n_denom2_ = select(_rest2_, 0.0001f, (abs(_rest2_) < 0.0001f));\n_depth = (_depth + ((((unnamed_2.uFogLayer2_[0u] * exp((-(_t2_) * _before))) * ((*_dist) - _start)) * (1f - exp(-(_denom2_)))) / _denom2_));\n}\nreturn _depth;\n}","fn mediumGlow(_dist: ptr<function, f32>, _pointY: ptr<function, f32>, _toPoint: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _span: f32;\nvar _perMetre: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _hidden: f32;\nvar _lobe: f32;\nvar _phi: bool;\nvar _phi1: bool;\nlet _e = (unnamed_2.uFogRange[2u] == 1f);\n_phi = _e;\nif !(_e) {\n_phi = (max(max(unnamed_2.uFogGlow[0u], unnamed_2.uFogGlow[1u]), unnamed_2.uFogGlow[2u]) <= 0f);\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\nlet _e1 = (unnamed_2.uFogLayer2_[3u] > 0f);\n_phi1 = _e1;\nif _e1 {","_phi1 = ((*_dist) > unnamed_2.uFogLayer2_[3u]);\n}\nif _phi1 {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_span = ((*_dist) - min(unnamed_2.uFogRange[0u], (*_dist)));\nif (_span <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e2 = hazeDepth((&_param), (&_param1));\n_perMetre = (_e2 / _span);\n_hidden = (1f - exp((-(_perMetre) * max((_span - unnamed_2.uFogGlowDir[3u]), 0f))));\n_lobe = pow(clamp(dot((*_toPoint), unnamed_2.uFogGlowDir.xyz), 0f, 1f), unnamed_2.uFogGlow[3u]);\nreturn (unnamed_2.uFogGlow.xyz * ((_lobe * _hidden) * (1f - unnamed_2.uUnderwaterFactor)));","}","fn skinProfileCode() -> f32 {\nreturn (((unnamed_1.uModelParams[1i][1u]) + 1f) / 8f);\n}","fn modelDiffuseOut(_diffuse: ptr<function, vec3<f32>>, _fog: ptr<function, f32>) -> vec3<f32> {\nreturn ((*_diffuse) * (1f - (*_fog)));","fn modelDiffuseAlone() -> bool {","if MODEL_SKIN {","if SKIN_DIFFUSE {","return true;","return false;\n}","fn mediumFog(_dist: ptr<function, f32>, _pointY: ptr<function, f32>) -> f32 {\nvar _cut: bool;","var _span: f32;\nvar _ramp: f32;\nvar _local: f32;\nvar _wetLinear: f32;\nvar _air: f32;\nvar _local1: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _wet: f32;\nvar _phi: bool;\nlet _e = (unnamed_2.uFogLayer2_[3u] > 0f);\n_phi = _e;\nif _e {\n_phi = ((*_dist) > unnamed_2.uFogLayer2_[3u]);","}\n_cut = _phi;\nif (unnamed_2.uFogRange[2u] == 1f) {\n_span = max((unnamed_2.uFogRange[1u] - unnamed_2.uFogRange[0u]), 0.0001f);\nif _cut {\n_local = 0f;\n} else {\n_local = min(clamp((((*_dist) - unnamed_2.uFogRange[0u]) / _span), 0f, 1f), (1f - unnamed_2.uFogLayer2_[2u]));\n}\n_ramp = _local;\nif (unnamed_2.uUnderwaterFactor <= 0f) {\nreturn _ramp;\n}\n_wetLinear = (unnamed_2.uFogMedium[3u] * (*_dist));\nreturn mix(_ramp, (1f - exp2(((-(_wetLinear) * _wetLinear) * 1.442695f))), unnamed_2.uUnderwaterFactor);","}\nif _cut {\n_local1 = 0f;\n} else {\n_param = (*_dist);\n_param1 = (*_pointY);\nlet _e1 = hazeDepth((&_param), (&_param1));","_local1 = (1f - max(exp(-(_e1)), unnamed_2.uFogLayer2_[2u]));\n}\n_air = _local1;\nif (unnamed_2.uUnderwaterFactor <= 0f) {\nreturn _air;\n}\n_wet = (unnamed_2.uFogMedium[3u] * (*_dist));\nreturn mix(_air, (1f - exp2(((-(_wet) * _wet) * 1.442695f))), unnamed_2.uUnderwaterFactor);","fn overlayImage(_region: ptr<function, vec4<f32>>, _uv: ptr<function, vec2<f32>>) -> vec4<f32> {\nif ((*_region)[0u] <= 0f) {\nreturn vec4<f32>(0f, 0f, 0f, 0f);\n}\nreturn textureSampleLevel(uRefractScene_t, uRefractScene_s, ((*_region).zw + (fract((*_uv)) * (*_region).xy)), 0f);\n}","fn overlayScreen() -> vec2<f32> {\nvar _eye: vec4<f32>;","var _depth: f32;\nlet _e = vWorldPos_1;\n_eye = (unnamed_2.uView * vec4<f32>(_e.x, _e.y, _e.z, 1f));\n_depth = (max(-(_eye[2u]), 0.0001f) * unnamed_2.uClusterFrustum[2u]);\nreturn (vec2<f32>(((_eye[0u] / _depth) + unnamed_2.uClusterFrustum[3u]), ((_eye[1u] / _depth) + 1f)) * 0.5f);\n}","fn overlayImagesBound() -> bool {\nvar _phi: bool;\nlet _e = (unnamed_1.uSeeThrough[0u] <= 0f);\n_phi = _e;\nif _e {\n_phi = (unnamed_1.uSeeThrough[2u] <= 0f);\n}\nreturn _phi;\n}","fn overlayRimWeight(_uv: ptr<function, vec2<f32>>, _n: ptr<function, vec3<f32>>) -> f32 {\nvar _toEye: vec3<f32>;\nvar _edge: f32;\nvar _up: f32;\nvar _rim: f32;\nvar _time: f32;\nvar _at: vec2<f32>;","var _param: vec4<f32>;\nvar _param1: vec2<f32>;\nvar _param2: vec4<f32>;\nvar _param3: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_edge = pow((1f - clamp(dot((*_n), _toEye), 0f, 1f)), max((unnamed_1.uOverlay[1i][0u]), 0.0001f));\n_up = pow(clamp((((*_n)[1u] * 0.5f) + 0.5f), 0f, 1f), max((unnamed_1.uOverlay[1i][1u]), 0.0001f));\n_rim = pow((_edge * _up), max((unnamed_1.uOverlay[1i][2u]), 0.0001f));\n_time = unnamed_2.uSurfaceScene[0u];\nlet _e = ((unnamed_1.uOverlay[2i][0u]) > 0f);\n_phi = _e;\nif _e {\nlet _e1 = overlayImagesBound();\n_phi = _e1;\n}\nif _phi {\nlet _e2 = overlayScreen();\n_at = ((_e2 * (unnamed_1.uOverlay[3i][2u])) + (unnamed_1.uOverlay[3i].xy * _time));\n_param = unnamed_1.uOverlay[2i];\n_param1 = _at;\nlet _e3 = overlayImage((&_param), (&_param1));\n_rim = (_rim * _e3.x);\n}\n_rim = min(_rim, 1f);\n_rim = (_rim * mix((unnamed_1.uOverlay[4i][0u]), (unnamed_1.uOverlay[4i][1u]), (0.5f + (0.5f * sin(((unnamed_1.uOverlay[3i][3u]) * _time))))));\nlet _e4 = ((unnamed_1.uOverlay[5i][0u]) > 0f);\n_phi1 = _e4;\nif _e4 {\nlet _e5 = overlayImagesBound();\n_phi1 = _e5;\n}\nif _phi1 {\nlet _e6 = unnamed_1.uOverlay[1i][3u];\n_param2 = unnamed_1.uOverlay[5i];\n_param3 = (*_uv);\nlet _e7 = overlayImage((&_param2), (&_param3));\n_rim = (_rim * (1f - (_e6 * _e7.x)));\n}\nreturn _rim;\n}","fn overlayDissolveNoise(_uv: ptr<function, vec2<f32>>) -> f32 {\nvar _param: vec4<f32>;\nvar _param1: vec2<f32>;\nvar _phi: bool;\nlet _e = ((unnamed_1.uOverlay[6i][0u]) <= 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((unnamed_1.uOverlay[7i][2u]) <= 0f);\n}\nif _phi {\nreturn -1f;","}\nlet _e1 = overlayImagesBound();\nif !(_e1) {\nreturn -1f;","}\nlet _e2 = (*_uv);\nlet _e3 = unnamed_1.uOverlay[7i];","_param = unnamed_1.uOverlay[6i];\n_param1 = (_e2 * _e3.xy);\nlet _e4 = overlayImage((&_param), (&_param1));\nreturn _e4.x;\n}","fn overlayGlow(_uv: ptr<function, vec2<f32>>, _n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _glow: vec3<f32>;\nvar _noise: f32;\nvar _param: vec2<f32>;\nvar _band: f32;\nvar _strength: f32;","var _param1: vec2<f32>;\nvar _param2: vec3<f32>;\nvar _phi: bool;\n_glow = vec3<f32>(0f, 0f, 0f);\n_param = (*_uv);\nlet _e = overlayDissolveNoise((&_param));\n_noise = _e;\nif (_noise >= 0f) {","_band = (1f - clamp(((_noise - (unnamed_1.uOverlay[7i][2u])) / (unnamed_1.uOverlay[7i][3u])), 0f, 1f));\n_glow = (_glow + (((unnamed_1.uOverlay[8i].xyz * (unnamed_1.uOverlay[8i][3u])) * _band) + ((unnamed_1.uOverlay[9i].xyz * (unnamed_1.uOverlay[9i][3u])) * _noise)));\n}\n_strength = (unnamed_1.uOverlay[0i][3u]);\nlet _e1 = (_strength > 0f);\n_phi = _e1;\nif _e1 {","_phi = ((unnamed_1.uOverlay[4i][2u]) < 0.5f);\n}\nif _phi {\nlet _e2 = unnamed_1.uOverlay[0i];","let _e3 = _strength;\n_param1 = (*_uv);\n_param2 = (*_n);\nlet _e4 = overlayRimWeight((&_param1), (&_param2));\n_glow = (_glow + ((_e2.xyz * _e3) * _e4));\n}\nreturn _glow;\n}","fn fxHash(_cell: ptr<function, vec2<f32>>, _seed: ptr<function, f32>) -> f32 {\nvar _q: vec2<u32>;\nvar _h: u32;","_q = (bitcast<vec2<u32>>(vec2<i32>((*_cell))) + vec2<u32>((u32((*_seed)) * 7919u), (u32((*_seed)) * 104729u)));\n_h = ((_q[0u] * 1597334677u) ^ (_q[1u] * 3812015801u));\n_h = ((_h ^ (_h >> bitcast<u32>(16i))) * 2246822519u);\n_h = (_h ^ (_h >> bitcast<u32>(13i)));\nreturn (f32((_h & 16777215u)) / 16777216f);\n}","fn fxEmission(_layer: ptr<function, f32>) -> f32 {\nvar _time: f32;\nvar _e: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\n_time = unnamed_2.uSurfaceScene[0u];\n_e = (1f - (fx4_[3u] * (0.5f + (0.5f * sin((6.2831855f * fract((fx4_[2u] * _time))))))));\nlet _e1 = fx5_[0u];\n_param = vec2<f32>(floor((_time * 14f)), (*_layer));\n_param1 = 3f;\nlet _e2 = fxHash((&_param), (&_param1));\n_e = (_e * (1f - (_e1 * step(0.7f, _e2))));\nif (fx5_[3u] > 0f) {\n_e = (_e * (1f - smoothstep((fx5_[3u] * 0.7f), fx5_[3u], fxDistance)));\n}\nreturn _e;\n}","fn emissiveMask() -> f32 {","var _own: vec2<f32>;\nif ((unnamed_1.uEmissiveFlow[0i][2u]) < 0.5f) {","return 1f;\n}\n_own = ((vUv_1.xy * unnamed_1.uEmissiveFlow[1i].xy) + unnamed_1.uEmissiveFlow[1i].zw);\nlet _e = _own;\nlet _e1 = vec3<f32>(_e.x, _e.y, ((unnamed_1.uEmissiveFlow[0i][2u]) - 1f));\nreturn textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z)).w;\n}","fn triplanarWeights() -> vec3<f32> {\nvar _w: vec3<f32>;\n_w = pow(abs(normalize(vNormal_1)), vec3(unnamed_1.uWorldUv[2u]));\nreturn (_w / vec3(max(((_w[0u] + _w[1u]) + _w[2u]), 0.00001f)));","fn triplanarEmissive(_layer: ptr<function, f32>, _shift: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _w: vec3<f32>;\nvar _p: vec3<f32>;\nlet _e = triplanarWeights();\n_w = _e;\n_p = (vWorldPos_1 * unnamed_1.uWorldUv[1u]);\nlet _e1 = (_p.zy + (*_shift));\nlet _e2 = vec3<f32>(_e1.x, _e1.y, (*_layer));\nlet _e3 = (_p.xz + (*_shift));\nlet _e4 = vec3<f32>(_e3.x, _e3.y, (*_layer));\nlet _e5 = (_p.xy + (*_shift));\nlet _e6 = vec3<f32>(_e5.x, _e5.y, (*_layer));\nreturn (((textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z)).xyz * _w[0u]) + (textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z)).xyz * _w[1u])) + (textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z)).xyz * _w[2u]));\n}","fn triplanar() -> bool {\nreturn (unnamed_1.uWorldUv[0u] > 1.5f);","fn layerShare(_i: ptr<function, i32>) -> f32 {\nif ((*_i) == 0i) {","return lShareBase;\n}\nreturn (lShare[((*_i) - 1i)]);\n}","fn layerLook(_k: ptr<function, i32>) -> f32 {\nlet _e = (*_k);\nreturn (unnamed_1.uLayerLooks[((*_k) / 4i)][(_e - (i32(floor((f32(_e) / f32(4i)))) * 4i))]);\n}","fn layerArray(_i: ptr<function, i32>) -> f32 {","var _param: i32;","if LAYER_LOOKS {","_param = (*_i);\nlet _e = layerLook((&_param));\nreturn _e;","return f32((*_i));\n}","fn layerRepeatDown(_i: ptr<function, i32>, _across: ptr<function, f32>) -> f32 {","_param = (53i + (*_i));\nlet _e = layerLook((&_param));\nreturn _e;","return (*_across);\n}","fn planarAt() -> vec2<f32> {\nreturn (vWorldPos_1.xz * unnamed_1.uWorldUv[1u]);\n}","fn projected() -> bool {\nreturn (unnamed_1.uWorldUv[0u] > 0.5f);\n}","fn layerPlace() -> vec2<f32> {\nvar _phi: bool;\n_phi = WORLD_UVS;","if WORLD_UVS {","let _e = projected();\n_phi = _e;","if _phi {\nlet _e1 = planarAt();\nreturn _e1;\n}","return vUv_1.xy;","fn layerRepeat(_i: ptr<function, i32>) -> f32 {\nvar _local: f32;\nif ((*_i) < 4i) {","_local = (unnamed_1.uLayers[0i][(*_i)]);\n} else {\n_local = (unnamed_1.uLayers[1i][0u]);\n}\nreturn _local;\n}","fn layerAt(_i: ptr<function, i32>) -> vec3<f32> {\nvar _across: f32;","var _param: i32;\nvar _param1: i32;\nvar _param2: f32;","var _param3: i32;\n_param = (*_i);\nlet _e = layerRepeat((&_param));","_across = _e;\nlet _e1 = layerPlace();\nlet _e2 = _across;\n_param1 = (*_i);\n_param2 = _across;\nlet _e3 = layerRepeatDown((&_param1), (&_param2));\nlet _e4 = (_e1 * vec2<f32>(_e2, _e3));\n_param3 = (*_i);\nlet _e5 = layerArray((&_param3));\nreturn vec3<f32>(_e4.x, _e4.y, _e5);\n}","fn layeredEmissive(_shift: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _glow: i32;\nvar _param: i32;\nvar _param1: i32;\n_glow = i32(((unnamed_1.uLayers[1i][2u]) + 0.5f));\n_param = _glow;\nlet _e = layerAt((&_param));\nlet _e1 = (*_shift);\nlet _e2 = (_e + vec3<f32>(_e1.x, _e1.y, 0f));\nlet _e3 = textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));","_param1 = _glow;\nlet _e4 = layerShare((&_param1));\nreturn (_e3.xyz * _e4);\n}","fn layeredGlows() -> bool {\nreturn ((unnamed_1.uLayers[1i][2u]) > -0.5f);\n}","fn layered() -> bool {\nreturn ((unnamed_1.uLayers[1i][1u]) > 0.5f);\n}","fn emissiveShift() -> vec2<f32> {\nreturn fract((unnamed_1.uEmissiveFlow[0i].xy * unnamed_2.uSurfaceScene[0u]));","fn emissiveTexel(_at: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _shift: vec2<f32>;\nvar _local: vec2<f32>;","var _param: vec2<f32>;","var _param1: f32;\nvar _param2: vec2<f32>;","var _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;","if EMISSIVE_FLOW {","let _e = emissiveShift();\n_local = _e;","} else {","_local = vec2<f32>(0f, 0f);","_shift = _local;","_phi = LAYERED;","if LAYERED {","let _e1 = layered();\n_phi = _e1;","let _e2 = _phi;\n_phi1 = _e2;\nif _e2 {\nlet _e3 = layeredGlows();\n_phi1 = _e3;\n}\nif _phi1 {\n_param = _shift;\nlet _e4 = layeredEmissive((&_param));\nreturn _e4;\n}\n_phi2 = WORLD_UVS;","let _e5 = triplanar();\n_phi2 = _e5;","if _phi2 {\n_param1 = (*_at)[2u];\n_param2 = _shift;\nlet _e6 = triplanarEmissive((&_param1), (&_param2));\nreturn _e6;\n}","let _e7 = ((*_at).xy + _shift);\nlet _e8 = vec3<f32>(_e7.x, _e7.y, (*_at)[2u]);\nreturn textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e8.x, _e8.y), i32(_e8.z)).xyz;\n}","fn hairAround(_light: ptr<function, vec3<f32>>) -> vec3<f32> {","return (hAround * ((*_light) * mMap[2u]));\n}","fn modelIrradiance(_irradiance: ptr<function, vec3<f32>>) -> vec3<f32> {","var _param: vec3<f32>;","if MODEL_HAIR {","_param = (*_irradiance);\nlet _e = hairAround((&_param));\nreturn _e;","if SKIN_SCREEN {","return vec3<f32>(0f, 0f, 0f);","if MODEL_FINISH {","return (((mAlbedo * ((1f - mMetal) * fUnder)) + fSheenAround) * (*_irradiance));","return ((mAlbedo * (*_irradiance)) * (1f - mMetal));\n}","fn driftLightFacing(_light: ptr<function, vec4<f32>>, _toward: ptr<function, vec4<f32>>, _n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _arriving: vec3<f32>;\nvar _from_: vec3<f32>;\nvar _facing: f32;\n_arriving = ((*_light).xyz / vec3((*_light)[3u]));\n_from_ = ((*_toward).xyz / vec3((*_light)[3u]));\n_facing = (max(dot((*_n), _from_), 0f) + ((1f - min(length(_from_), 1f)) * 0.25f));\nreturn (_arriving * _facing);\n}","fn driftLightDense(_world: ptr<function, vec3<f32>>, _n: ptr<function, vec3<f32>>, _spacing: ptr<function, f32>) -> vec3<f32> {\nvar _size: vec3<i32>;\nvar _dims: vec3<f32>;\nvar _at: vec3<f32>;\nvar _uvw: vec3<f32>;\nvar _light: vec4<f32>;\nvar _toward: vec4<f32>;\nvar _param: vec4<f32>;\nvar _param1: vec4<f32>;\nvar _param2: vec3<f32>;\nvar _phi: bool;\n_size = vec3<i32>(textureDimensions(uDriftLightAtlas_t, 0i));\n_dims = vec3<f32>(f32(_size[0u]), f32((_size[1u] / 2i)), f32(_size[2u]));\n_at = ((((*_world) + ((*_n) * (0.5f * (*_spacing)))) - unnamed_2.uDriftLightOrigin.xyz) / vec3((*_spacing)));\nlet _e = any((_at < vec3<f32>(0f, 0f, 0f)));\n_phi = _e;\nif !(_e) {\n_phi = any((_at > (_dims - vec3(1f))));\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_uvw = ((_at + vec3(0.5f)) / vec3<f32>(_dims[0u], (_dims[1u] * 2f), _dims[2u]));\n_light = textureSampleLevel(uDriftLightAtlas_t, uDriftLightAtlas_s, _uvw, 0f);\nif (_light[3u] < 0.001f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_toward = textureSampleLevel(uDriftLightAtlas_t, uDriftLightAtlas_s, (_uvw + vec3<f32>(0f, 0.5f, 0f)), 0f);\n_param = _light;\n_param1 = _toward;\n_param2 = (*_n);\nlet _e1 = driftLightFacing((&_param), (&_param1), (&_param2));\nreturn _e1;\n}","fn driftLightIrradiance(_world: ptr<function, vec3<f32>>, _n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _spacing: f32;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: f32;","var _at: vec3<f32>;\nvar _cell: vec3<i32>;\nvar _id: u32;\nvar _size: vec3<i32>;\nvar _brick: i32;\nvar _across: i32;\nvar _down: i32;\nvar _corner: vec3<f32>;\nvar _texel: vec3<f32>;","var _inside: vec3<f32>;\nvar _light: vec4<f32>;\nvar _toward: vec4<f32>;\nvar _param3: vec4<f32>;\nvar _param4: vec4<f32>;\nvar _param5: vec3<f32>;\nvar _phi: bool;\n_spacing = unnamed_2.uDriftLightOrigin[3u];\nif (_spacing < 0f) {","let _e = _spacing;\n_param = (*_world);\n_param1 = (*_n);\n_param2 = -(_e);\nlet _e1 = driftLightDense((&_param), (&_param1), (&_param2));\nreturn _e1;\n}\n_at = ((((*_world) + ((*_n) * (0.5f * _spacing))) - unnamed_2.uDriftLightOrigin.xyz) / vec3((3f * _spacing)));\n_cell = vec3<i32>(floor(_at));\nlet _e2 = any((_cell < vec3<i32>(0i, 0i, 0i)));\n_phi = _e2;\nif !(_e2) {\n_phi = any((_cell >= vec3<i32>(textureDimensions(uDriftLightIndex_t, 0i))));\n}\nif _phi {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_id = textureLoad(uDriftLightIndex_t, _cell, 0i).x;\nif (_id == 0u) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_size = vec3<i32>(textureDimensions(uDriftLightAtlas_t, 0i));\n_brick = (bitcast<i32>(_id) - 1i);\n_across = (_size[0u] / 8i);\n_down = (_size[1u] / 4i);\nlet _e3 = _brick;\nlet _e4 = _across;\nlet _e5 = (_brick / _across);\nlet _e6 = _down;\n_corner = vec3<f32>(f32(((_e3 - (i32(floor((f32(_e3) / f32(_e4)))) * _e4)) * 8i)), f32(((_e5 - (i32(floor((f32(_e5) / f32(_e6)))) * _e6)) * 4i)), f32(((_brick / (_across * _down)) * 4i)));\n_texel = (vec3(1f) / vec3<f32>(_size));\n_inside = (((_at - vec3<f32>(_cell)) * 3f) + vec3(0.5f));\n_light = textureSampleLevel(uDriftLightAtlas_t, uDriftLightAtlas_s, ((_corner + _inside) * _texel), 0f);\nif (_light[3u] < 0.001f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_toward = textureSampleLevel(uDriftLightAtlas_t, uDriftLightAtlas_s, (((_corner + vec3<f32>(4f, 0f, 0f)) + _inside) * _texel), 0f);\n_param3 = _light;\n_param4 = _toward;\n_param5 = (*_n);\nlet _e7 = driftLightFacing((&_param3), (&_param4), (&_param5));","return _e7;\n}","fn sphereLobe(_ndh: ptr<function, f32>, _roughness: ptr<function, f32>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) -> f32 {\nvar _a: f32;\nvar _widened: f32;\nvar _energy: f32;\nvar _w2_: f32;\nvar _d: f32;\n_a = max(((*_roughness) * (*_roughness)), 0.01f);\n_widened = clamp((_a + ((*_sourceRadius) / max((2f * (*_dist)), 0.001f))), _a, 1f);\n_energy = ((_a / _widened) * (_a / _widened));\n_w2_ = (_widened * _widened);\n_d = ((((*_ndh) * (*_ndh)) * (_w2_ - 1f)) + 1f);\nreturn ((_energy * (_w2_ * _w2_)) / max((_d * _d), 0.00000001f));\n}","fn clothLobe(_ndh: ptr<function, f32>, _ndl: ptr<function, f32>, _ndv: ptr<function, f32>, _roughness: ptr<function, f32>) -> f32 {\nvar _r: f32;\nvar _inverse: f32;\nvar _sine: f32;\n_r = max((*_roughness), 0.07f);\n_inverse = (1f / (_r * _r));","_sine = sqrt(max((1f - ((*_ndh) * (*_ndh))), 0f));\nreturn (((0.5f * (2f + _inverse)) * pow(_sine, _inverse)) * min((0.25f / max((((*_ndl) + (*_ndv)) - ((*_ndl) * (*_ndv))), 0.0001f)), 1f));\n}","fn finishSheen(_l: ptr<function, vec3<f32>>, _share: ptr<function, f32>) -> vec3<f32> {\nvar _ndl: f32;\nvar _ndh: f32;\nvar _ndv: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\n_ndl = max(dot(mNormal, (*_l)), (*_share));\n_ndh = max(dot(mNormal, normalize(((*_l) + mToEye))), 0f);\n_ndv = max(dot(mNormal, mToEye), 0f);","let _e = fSheen;\n_param = _ndh;\n_param1 = _ndl;\n_param2 = _ndv;","_param3 = fSheenRoughness;\nlet _e1 = clothLobe((&_param), (&_param1), (&_param2), (&_param3));\nreturn (_e * ((_e1 * (*_share)) * fPastCoat));\n}","fn envBrdfApprox(_ndv: ptr<function, f32>, _roughness: ptr<function, f32>) -> vec2<f32> {\nvar _r: vec4<f32>;\nvar _a004_: f32;\n_r = ((vec4<f32>(-1f, -0.0275f, -0.572f, 0.022f) * (*_roughness)) + vec4<f32>(1f, 0.0425f, 1.04f, -0.04f));\n_a004_ = ((min((_r[0u] * _r[0u]), exp2((-9.28f * (*_ndv)))) * _r[0u]) + _r[1u]);\nreturn ((vec2<f32>(-1.04f, 1.04f) * _a004_) + _r.zw);\n}","fn quadFormFactor(_n: ptr<function, vec3<f32>>, _p: ptr<function, vec3<f32>>, _c0_: ptr<function, vec3<f32>>, _c1_: ptr<function, vec3<f32>>, _c2_: ptr<function, vec3<f32>>, _c3_: ptr<function, vec3<f32>>) -> f32 {\nvar _v0_: vec3<f32>;\nvar _v1_: vec3<f32>;\nvar _v2_: vec3<f32>;\nvar _v3_: vec3<f32>;","var _d0_: f32;\nvar _d1_: f32;\nvar _d2_: f32;","var _d3_: f32;\nvar _u0_: vec3<f32>;\nvar _u1_: vec3<f32>;\nvar _u2_: vec3<f32>;\nvar _u3_: vec3<f32>;\nvar _sum: f32;\n_v0_ = ((*_c0_) - (*_p));\n_v1_ = ((*_c1_) - (*_p));\n_v2_ = ((*_c2_) - (*_p));\n_v3_ = ((*_c3_) - (*_p));\n_d0_ = dot(_v0_, (*_n));\n_d1_ = dot(_v1_, (*_n));\n_d2_ = dot(_v2_, (*_n));\n_d3_ = dot(_v3_, (*_n));\nif ((((_d0_ < 0f) && (_d1_ < 0f)) && (_d2_ < 0f)) && (_d3_ < 0f)) {\nreturn 0f;","}\n_v0_ = (_v0_ - ((*_n) * min(_d0_, 0f)));\n_v1_ = (_v1_ - ((*_n) * min(_d1_, 0f)));\n_v2_ = (_v2_ - ((*_n) * min(_d2_, 0f)));\n_v3_ = (_v3_ - ((*_n) * min(_d3_, 0f)));\n_u0_ = normalize(_v0_);\n_u1_ = normalize(_v1_);\n_u2_ = normalize(_v2_);","_u3_ = normalize(_v3_);\n_sum = 0f;\n_sum = (_sum + (acos(clamp(dot(_u0_, _u1_), -1f, 1f)) * dot(normalize(cross(_u0_, _u1_)), (*_n))));\n_sum = (_sum + (acos(clamp(dot(_u1_, _u2_), -1f, 1f)) * dot(normalize(cross(_u1_, _u2_)), (*_n))));\n_sum = (_sum + (acos(clamp(dot(_u2_, _u3_), -1f, 1f)) * dot(normalize(cross(_u2_, _u3_)), (*_n))));\n_sum = (_sum + (acos(clamp(dot(_u3_, _u0_), -1f, 1f)) * dot(normalize(cross(_u3_, _u0_)), (*_n))));\nreturn (_sum / 6.2831855f);\n}","fn quadCoverage(_n: ptr<function, vec3<f32>>, _p: ptr<function, vec3<f32>>, _toEye: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _c0: ptr<function, vec3<f32>>, _c1: ptr<function, vec3<f32>>, _c2: ptr<function, vec3<f32>>, _c3: ptr<function, vec3<f32>>) -> f32 {\nvar _alpha: f32;\nvar _lean: f32;\nvar _axis: vec3<f32>;\nvar _across: vec3<f32>;\nvar _helper: vec3<f32>;\nvar _tangent: vec3<f32>;\nvar _bitangent: vec3<f32>;\nvar _inverseScale: f32;\nvar _d0: vec3<f32>;\nvar _d1: vec3<f32>;\nvar _d2: vec3<f32>;","var _d3: vec3<f32>;\nvar _l0_: vec3<f32>;\nvar _l1_: vec3<f32>;\nvar _l2_: vec3<f32>;\nvar _l3_: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\n_alpha = clamp(((*_roughness) * (*_roughness)), 0.001f, 1f);\n_lean = ((1f - _alpha) * (sqrt((1f - _alpha)) + _alpha));\n_axis = normalize(mix((*_n), reflect(-((*_toEye)), (*_n)), vec3(_lean)));\n_across = cross((*_n), _axis);\n_helper = mix(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3(step(0.9f, abs(_axis[0u]))));\n_tangent = normalize(mix(cross(_helper, _axis), _across, vec3(step(0.0001f, length(_across)))));\n_bitangent = cross(_axis, _tangent);\n_inverseScale = (1f / max((_alpha * (1.15f + (0.85f * (1f - _alpha)))), 0.0001f));\n_d0 = ((*_c0) - (*_p));\n_d1 = ((*_c1) - (*_p));\n_d2 = ((*_c2) - (*_p));\n_d3 = ((*_c3) - (*_p));\n_l0_ = vec3<f32>((dot(_d0, _tangent) * _inverseScale), (dot(_d0, _bitangent) * _inverseScale), dot(_d0, _axis));\n_l1_ = vec3<f32>((dot(_d1, _tangent) * _inverseScale), (dot(_d1, _bitangent) * _inverseScale), dot(_d1, _axis));\n_l2_ = vec3<f32>((dot(_d2, _tangent) * _inverseScale), (dot(_d2, _bitangent) * _inverseScale), dot(_d2, _axis));\n_l3_ = vec3<f32>((dot(_d3, _tangent) * _inverseScale), (dot(_d3, _bitangent) * _inverseScale), dot(_d3, _axis));\n_param = vec3<f32>(0f, 0f, 1f);\n_param1 = vec3<f32>(0f, 0f, 0f);\n_param2 = _l0_;\n_param3 = _l1_;\n_param4 = _l2_;\n_param5 = _l3_;\nlet _e = quadFormFactor((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\nreturn abs(_e);\n}","fn finishRectangle(_centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _form: ptr<function, f32>) -> vec3<f32> {\nvar _l: vec3<f32>;\nvar _x: vec3<f32>;\nvar _y: vec3<f32>;\nvar _seen: f32;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: f32;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;","var _dfg: vec2<f32>;\nvar _param8: f32;\nvar _param9: f32;\nvar _coat: f32;\nvar _param10: vec3<f32>;\nvar _param11: f32;","_l = normalize(((*_centre) - vWorldPos_1));\n_x = ((*_right) * (*_halfSize)[0u]);\n_y = ((*_up) * (*_halfSize)[1u]);\nlet _e = (*_centre);\nlet _e1 = _x;\nlet _e2 = _y;\nlet _e3 = (*_centre);\nlet _e4 = _x;\nlet _e5 = _y;\nlet _e6 = (*_centre);\nlet _e7 = _x;\nlet _e8 = _y;","let _e9 = (*_centre);\nlet _e10 = _x;","let _e11 = _y;\n_param = fCoatNormal;\n_param1 = vWorldPos_1;\n_param2 = mToEye;","_param3 = fCoatRoughness;\n_param4 = ((_e - _e1) + _e2);\n_param5 = ((_e3 + _e4) + _e5);\n_param6 = ((_e6 + _e7) - _e8);\n_param7 = ((_e9 - _e10) - _e11);\nlet _e12 = quadCoverage((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\n_seen = _e12;\n_param8 = max(dot(fCoatNormal, mToEye), 0f);\n_param9 = fCoatRoughness;\nlet _e13 = envBrdfApprox((&_param8), (&_param9));\n_dfg = _e13;\n_coat = ((fCoat * ((0.04f * _dfg[0u]) + _dfg[1u])) * _seen);\nlet _e14 = _coat;\n_param10 = _l;\n_param11 = (*_form);\nlet _e15 = finishSheen((&_param10), (&_param11));\nreturn (vec3(_e14) + _e15);\n}","fn modelRectangle(_centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _form: ptr<function, f32>) -> vec3<f32> {","var _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: f32;","_param = (*_centre);\n_param1 = (*_right);","_param2 = (*_up);\n_param3 = (*_halfSize);\n_param4 = (*_form);\nlet _e = finishRectangle((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\nreturn _e;","return vec3<f32>(0f, 0f, 0f);\n}","fn modelUnder() -> f32 {","return fUnder;","return 1f;\n}","fn physicalSpecular() -> bool {","if PHYSICAL_SPECULAR {","return false;","if MODEL_EYE {","return ((unnamed_1.uModelParams[1i][2u]) > 0.5f);","fn highlightTint(_specColor: ptr<function, vec3<f32>>, _voh: ptr<function, f32>, _metal: ptr<function, f32>) -> vec3<f32> {\nvar _edge: f32;\nvar _reflects: bool;","var _local: f32;\n_edge = pow((1f - (*_voh)), 5f);\n_reflects = (max(max((*_specColor)[0u], (*_specColor)[1u]), (*_specColor)[2u]) > 0f);\nlet _e = (*_specColor);\nlet _e1 = physicalSpecular();\nif (_e1 && _reflects) {\n_local = _edge;\n} else {\n_local = (_edge * (*_metal));\n}\nreturn mix(_e, vec3<f32>(1f, 1f, 1f), vec3(_local));\n}","fn specularLobe(_ndh: ptr<function, f32>, _roughness: ptr<function, f32>) -> f32 {\nvar _a: f32;\nvar _a2_: f32;\nvar _d: f32;\n_a = max(((*_roughness) * (*_roughness)), 0.01f);\n_a2_ = (_a * _a);\n_d = ((((*_ndh) * (*_ndh)) * (_a2_ - 1f)) + 1f);\nreturn ((_a2_ * _a2_) / max((_d * _d), 0.00000001f));\n}","fn smithMasking(_ndl: ptr<function, f32>, _ndv: ptr<function, f32>, _alpha: ptr<function, f32>) -> f32 {\nvar _a2: f32;\n_a2 = ((*_alpha) * (*_alpha));\nreturn (0.5f / max((((*_ndl) * sqrt(((((*_ndv) * (*_ndv)) * (1f - _a2)) + _a2))) + ((*_ndv) * sqrt(((((*_ndl) * (*_ndl)) * (1f - _a2)) + _a2)))), 0.00001f));\n}","fn ggxLobe(_ndh: ptr<function, f32>, _alpha: ptr<function, f32>) -> f32 {\nvar _a2: f32;\nvar _d: f32;\n_a2 = ((*_alpha) * (*_alpha));\n_d = ((((*_ndh) * (*_ndh)) * (_a2 - 1f)) + 1f);","return (_a2 / ((3.1415927f * _d) * _d));\n}","fn physicalLobe(_ndh: ptr<function, f32>, _ndl: ptr<function, f32>, _ndv: ptr<function, f32>, _roughness: ptr<function, f32>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) -> f32 {\nvar _grow: f32;\nvar _alpha: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_alpha = min((max(((*_roughness) * (*_roughness)), 0.01f) + _grow), 1f);\n_param = (*_ndh);\n_param1 = _alpha;\nlet _e = ggxLobe((&_param), (&_param1));\nlet _e1 = (*_ndv);\n_param2 = (*_ndl);\n_param3 = max(_e1, 0.0001f);\n_param4 = _alpha;\nlet _e2 = smithMasking((&_param2), (&_param3), (&_param4));\nreturn (((3.1415927f * _e) * _e2) * (*_ndl));\n}","fn standardLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _ndl: f32;\nvar _h: vec3<f32>;\nvar _ndh: f32;\nvar _lobe: f32;\nvar _local: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _local1: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;","var _tint: vec3<f32>;\nvar _param12: vec3<f32>;\nvar _param13: f32;\nvar _param14: f32;\nvar _local2: vec3<f32>;\n_ndl = max(dot(mNormal, (*_l)), 0f);\n_h = normalize(((*_l) + mToEye));\n_ndh = max(dot(mNormal, _h), 0f);\nlet _e = physicalSpecular();\nif _e {\nlet _e1 = mNormal;\nlet _e2 = mToEye;\n_param = _ndh;\n_param1 = _ndl;\n_param2 = dot(_e1, _e2);\n_param3 = mRoughness;\n_param4 = (*_sourceRadius);\n_param5 = (*_dist);\nlet _e3 = physicalLobe((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5));","_local = _e3;\n} else {\nif ((*_sourceRadius) > 0f) {\n_param6 = _ndh;\n_param7 = mRoughness;\n_param8 = (*_sourceRadius);\n_param9 = (*_dist);\nlet _e4 = sphereLobe((&_param6), (&_param7), (&_param8), (&_param9));\n_local1 = _e4;\n} else {\n_param10 = _ndh;\n_param11 = mRoughness;\nlet _e5 = specularLobe((&_param10), (&_param11));","_local1 = _e5;\n}\n_local = _local1;\n}\n_lobe = _local;","let _e6 = mToEye;\nlet _e7 = _h;","_param12 = mSpecColor;\n_param13 = max(dot(_e6, _e7), 0f);\n_param14 = mMetal;\nlet _e8 = highlightTint((&_param12), (&_param13), (&_param14));\n_tint = _e8;\nmDiffuse = ((mAlbedo * _ndl) * (1f - mMetal));\nif (_ndl > 0f) {\n_local2 = (_tint * _lobe);\n} else {\n_local2 = vec3<f32>(0f, 0f, 0f);\n}\nmSpecular = _local2;\nreturn;\n}","fn coatFresnel(_cosine: ptr<function, f32>) -> f32 {\nreturn (0.04f + (0.96f * pow((1f - (*_cosine)), 5f)));\n}","fn finishLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _h: vec3<f32>;\nvar _coat: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: vec3<f32>;\nvar _param11: f32;","_param = (*_l);\n_param1 = (*_sourceRadius);\n_param2 = (*_dist);\nstandardLight((&_param), (&_param1), (&_param2));","_h = normalize(((*_l) + mToEye));\nlet _e = fCoat;\n_param3 = max(dot(mToEye, _h), 0f);\nlet _e1 = coatFresnel((&_param3));","let _e2 = fCoatNormal;\nlet _e3 = (*_l);\nlet _e4 = fCoatNormal;\nlet _e5 = mToEye;\n_param4 = max(dot(fCoatNormal, _h), 0f);\n_param5 = max(dot(_e2, _e3), 0f);","_param6 = dot(_e4, _e5);\n_param7 = fCoatRoughness;\n_param8 = (*_sourceRadius);\n_param9 = (*_dist);\nlet _e6 = physicalLobe((&_param4), (&_param5), (&_param6), (&_param7), (&_param8), (&_param9));\n_coat = ((_e * _e1) * _e6);\nlet _e7 = _coat;\nlet _e8 = mNormal;\nlet _e9 = (*_l);\n_param10 = (*_l);\n_param11 = max(dot(_e8, _e9), 0f);\nlet _e10 = finishSheen((&_param10), (&_param11));\nmOver = (vec3(_e7) + _e10);\nmDiffuse = (mDiffuse * fUnder);\nmSpecular = ((mSpecular * fUnder) + mOver);\nreturn;\n}","fn eyeLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _axis: vec3<f32>;\nvar _irisNormal: vec3<f32>;\nvar _lit: vec3<f32>;\nvar _ndl: f32;\nvar _h: vec3<f32>;\nvar _ndh: f32;\nvar _ndv: f32;\nvar _grow: f32;\nvar _alpha: f32;\nvar _f: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\n_axis = unnamed_1.uModelParams[1i].xyz;\n_irisNormal = normalize(((_axis * (2f * dot(mNormal, _axis))) - mNormal));\n_lit = normalize(mix(mNormal, _irisNormal, vec3(eIris)));\nmDiffuse = ((mAlbedo * max(dot(_lit, (*_l)), 0f)) * (1f - mMetal));\n_ndl = max(dot(mNormal, (*_l)), 0f);\n_h = normalize(((*_l) + mToEye));\n_ndh = max(dot(mNormal, _h), 0f);\n_ndv = max(dot(mNormal, mToEye), 0.0001f);\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_alpha = min((max((mRoughness * mRoughness), 0.01f) + _grow), 1f);\n_f = (0.020688685f + (0.9793113f * pow((1f - max(dot(mToEye, _h), 0f)), 5f)));\nlet _e = _f;\n_param = _ndl;\n_param1 = _ndv;\n_param2 = _alpha;\nlet _e1 = smithMasking((&_param), (&_param1), (&_param2));\n_param3 = _ndh;\n_param4 = _alpha;\nlet _e2 = ggxLobe((&_param3), (&_param4));","mSpecular = vec3(((((3.1415927f * _e) * _e1) * _e2) * _ndl));\nreturn;\n}","fn skinLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _c: f32;\nvar _ring: vec3<f32>;\nvar _through: vec3<f32>;\nvar _ndl: f32;\nvar _h: vec3<f32>;\nvar _ndh: f32;\nvar _ndv: f32;\nvar _grow: f32;\nvar _alpha: f32;\nvar _oil: f32;\nvar _f: f32;\nvar _masking: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _lobe: f32;\nvar _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\n_c = dot(mNormal, (*_l));\n_ring = ((((sKappa * _c) + (sSpread * sqrt((vec3((_c * _c)) + sSoften2_)))) + sFloor) * 0.5f);\n_through = ((exp((vec3(-(sThickness)) / sDistance)) * (unnamed_1.uModelParams[1i][0u])) * max(-(_c), 0f));\nsFront = ((mAlbedo * _ring) * (1f - mMetal));\nsThrough = ((mAlbedo * _through) * (1f - mMetal));\nmDiffuse = (sFront + sThrough);\n_ndl = max(_c, 0f);\n_h = normalize(((*_l) + mToEye));\n_ndh = max(dot(mNormal, _h), 0f);\n_ndv = max(dot(mNormal, mToEye), 0.0001f);\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_alpha = min((max((mRoughness * mRoughness), 0.01f) + _grow), 1f);\n_oil = min((max(((0.36f * mRoughness) * mRoughness), 0.01f) + _grow), 1f);\n_f = (0.027777778f + (0.9722222f * pow((1f - max(dot(mToEye, _h), 0f)), 5f)));\n_param = _ndl;\n_param1 = _ndv;\n_param2 = _alpha;\nlet _e = smithMasking((&_param), (&_param1), (&_param2));\n_masking = _e;","_param3 = _ndh;\n_param4 = _alpha;\nlet _e1 = ggxLobe((&_param3), (&_param4));\n_param5 = _ndh;\n_param6 = _oil;","let _e2 = ggxLobe((&_param5), (&_param6));","_lobe = ((0.85f * _e1) + (0.15f * _e2));\nmSpecular = vec3(((((3.1415927f * _f) * _masking) * _lobe) * _ndl));","mDiffuse = vec3<f32>(0f, 0f, 0f);","mSpecular = vec3<f32>(0f, 0f, 0f);","return;\n}","fn hairAcross() -> vec3<f32> {\nvar _across: vec3<f32>;\nvar _length2_: f32;\nvar _local: vec3<f32>;\n_across = (mToEye - (mTangent * dot(mTangent, mToEye)));\n_length2_ = dot(_across, _across);\nif (_length2_ > 0.00000001f) {\n_local = (_across * inverseSqrt(_length2_));\n} else {\n_local = mNormal;\n}\nreturn _local;\n}","fn hairFresnel(_cosine: ptr<function, f32>) -> f32 {\nvar _c: f32;\n_c = (1f - clamp((*_cosine), 0f, 1f));\nreturn (0.04652057f + (((((0.9534794f * _c) * _c) * _c) * _c) * _c));\n}","fn hairLongitudinal(_beta: ptr<function, f32>, _x: ptr<function, f32>) -> f32 {\nreturn (exp((((-0.5f * (*_x)) * (*_x)) / ((*_beta) * (*_beta)))) / (2.5066283f * (*_beta)));\n}","fn hairLobes(_l: ptr<function, vec3<f32>>, _grow: ptr<function, f32>, _backlit: ptr<function, f32>) {\nvar _t: vec3<f32>;\nvar _sinI: f32;\nvar _sinO: f32;\nvar _cosD: f32;\nvar _lp: vec3<f32>;\nvar _vp: vec3<f32>;\nvar _cosPhi: f32;\nvar _cosHalfPhi: f32;\nvar _beta: f32;\nvar _x: f32;\nvar _r: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _a: f32;\nvar _h: f32;\nvar _fTT: f32;\nvar _param3: f32;\nvar _tt: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _ttPower: f32;\nvar _fTRT: f32;\nvar _param6: f32;\nvar _trt: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _fibre: vec3<f32>;","var _wrapped: f32;\n_t = mTangent;","_sinI = clamp(dot(_t, (*_l)), -1f, 1f);\n_sinO = clamp(dot(_t, mToEye), -1f, 1f);","_cosD = max(cos((0.5f * abs((asin(_sinO) - asin(_sinI))))), 0.001f);\n_lp = ((*_l) - (_t * _sinI));","_vp = (mToEye - (_t * _sinO));\n_cosPhi = (dot(_lp, _vp) * inverseSqrt(((dot(_lp, _lp) * dot(_vp, _vp)) + 0.0001f)));","_cosHalfPhi = sqrt(clamp((0.5f + (0.5f * _cosPhi)), 0f, 1f));\n_beta = max((mRoughness * mRoughness), 0.05f);\n_x = (_sinI + _sinO);\nlet _e = _x;\nlet _e1 = hShift;\n_param = (_beta + (*_grow));\n_param1 = (_e + (2f * _e1));\nlet _e2 = hairLongitudinal((&_param), (&_param1));\nlet _e3 = _cosHalfPhi;\n_param2 = sqrt(clamp((0.5f + (0.5f * dot((*_l), mToEye))), 0f, 1f));\nlet _e4 = hairFresnel((&_param2));\n_r = ((((_e2 * 0.25f) * _e3) * _e4) * hSpecular);\n_a = (1f / ((1.19f / _cosD) + (0.36f * _cosD)));\n_h = (_cosHalfPhi * (1f + (_a * (0.6f - (0.8f * _cosPhi)))));\n_param3 = (_cosD * sqrt(clamp((1f - (_h * _h)), 0f, 1f)));\nlet _e5 = hairFresnel((&_param3));\n_fTT = _e5;\nlet _e6 = _x;\nlet _e7 = hShift;\n_param4 = ((0.5f * _beta) + (*_grow));\n_param5 = (_e6 - _e7);\nlet _e8 = hairLongitudinal((&_param4), (&_param5));","_tt = ((((_e8 * exp(((-3.65f * _cosPhi) - 3.98f))) * (1f - _fTT)) * (1f - _fTT)) * (*_backlit));\n_ttPower = ((0.5f * sqrt(clamp((1f - (((_h * _h) * _a) * _a)), 0f, 1f))) / _cosD);\n_param6 = (0.5f * _cosD);\nlet _e9 = hairFresnel((&_param6));\n_fTRT = _e9;\nlet _e10 = _x;","let _e11 = hShift;\n_param7 = ((2f * _beta) + (*_grow));\n_param8 = (_e10 - (3f * _e11));\nlet _e12 = hairLongitudinal((&_param7), (&_param8));\n_trt = ((((_e12 * exp(((17f * _cosPhi) - 16.78f))) * (1f - _fTRT)) * (1f - _fTRT)) * _fTRT);\n_fibre = max(mAlbedo, vec3<f32>(0.0001f, 0.0001f, 0.0001f));\nmSpecular = (((vec3(_r) + (pow(_fibre, vec3(_ttPower)) * _tt)) + (pow(_fibre, vec3((0.8f / _cosD))) * _trt)) * 3.1415927f);\nlet _e13 = hairAcross();\n_wrapped = clamp(((dot(_e13, (*_l)) + 1f) * 0.25f), 0f, 1f);\nmDiffuse = ((sqrt(mAlbedo) * (unnamed_1.uModelParams[0i][1u])) * mix(_wrapped, (1f - abs(_sinI)), 0.33f));","fn hairLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","let _e = (*_sourceRadius);\nlet _e1 = (*_dist);\n_param = (*_l);\n_param1 = (_e / max((2f * _e1), 0.001f));\n_param2 = (unnamed_1.uModelParams[0i][2u]);\nhairLobes((&_param), (&_param1), (&_param2));\nreturn;\n}","fn anisotropicLift(_along: ptr<function, f32>, _across: ptr<function, f32>, _d: ptr<function, f32>) -> f32 {\nvar _distribution: f32;\nif (aLift <= 0f) {\nreturn 1f;\n}\n_distribution = (1f / max(((((3.1415927f * (*_along)) * (*_across)) * (*_d)) * (*_d)), 0.00000001f));\nreturn (1f + (aLift * min((3f / _distribution), sqrt(_distribution))));\n}","fn anisotropicLobe(_h: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) -> f32 {\nvar _alpha: f32;\nvar _alongWidth: f32;\nvar _grow: f32;\nvar _alongWide: f32;\nvar _acrossWide: f32;\nvar _energy: f32;\nvar _x: f32;\nvar _y: f32;\nvar _z: f32;\nvar _d: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","_alpha = max((mRoughness * mRoughness), 0.01f);\n_alongWidth = (_alpha + (((1f - _alpha) * aStrength) * aStrength));\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_alongWide = clamp((_alongWidth + _grow), _alongWidth, 1f);\n_acrossWide = clamp((_alpha + _grow), _alpha, 1f);\n_energy = ((_alongWidth / _alongWide) * (_alpha / _acrossWide));\n_x = (dot(aAlong, (*_h)) / _alongWide);\n_y = (dot(aAcross, (*_h)) / _acrossWide);\n_z = dot(mNormal, (*_h));\n_d = (((_x * _x) + (_y * _y)) + (_z * _z));\nlet _e = _energy;\nlet _e1 = _d;\nlet _e2 = _d;\n_param = _alongWide;\n_param1 = _acrossWide;\n_param2 = _d;\nlet _e3 = anisotropicLift((&_param), (&_param1), (&_param2));","return ((_e / max((_e1 * _e2), 0.00000001f)) * _e3);","fn anisotropicPhysical(_l: ptr<function, vec3<f32>>, _h: ptr<function, vec3<f32>>, _ndl: ptr<function, f32>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) -> f32 {\nvar _alpha: f32;\nvar _alongWidth: f32;\nvar _grow: f32;\nvar _along: f32;\nvar _across: f32;","var _x: f32;\nvar _y: f32;\nvar _z: f32;\nvar _d: f32;\nvar _distribution: f32;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _ndv: f32;\nvar _viewed: f32;\nvar _lit: f32;\n_alpha = max((mRoughness * mRoughness), 0.01f);\n_alongWidth = (_alpha + (((1f - _alpha) * aStrength) * aStrength));\n_grow = ((*_sourceRadius) / max((2f * (*_dist)), 0.001f));\n_along = clamp((_alongWidth + _grow), _alongWidth, 1f);\n_across = clamp((_alpha + _grow), _alpha, 1f);\n_x = (dot(aAlong, (*_h)) / _along);","_y = (dot(aAcross, (*_h)) / _across);\n_z = dot(mNormal, (*_h));\n_d = (((_x * _x) + (_y * _y)) + (_z * _z));\nlet _e = _along;\nlet _e1 = _across;\nlet _e2 = _d;\nlet _e3 = _d;\n_param = _along;\n_param1 = _across;\n_param2 = _d;\nlet _e4 = anisotropicLift((&_param), (&_param1), (&_param2));\n_distribution = ((1f / max(((((3.1415927f * _e) * _e1) * _e2) * _e3), 0.00000001f)) * _e4);\n_ndv = max(dot(mNormal, mToEye), 0.0001f);\n_viewed = ((*_ndl) * length(vec3<f32>((_along * dot(aAlong, mToEye)), (_across * dot(aAcross, mToEye)), _ndv)));\n_lit = (_ndv * length(vec3<f32>((_along * dot(aAlong, (*_l))), (_across * dot(aAcross, (*_l))), (*_ndl))));\nreturn (((3.1415927f * _distribution) * (0.5f / max((_viewed + _lit), 0.00001f))) * (*_ndl));\n}","fn anisotropicLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {\nvar _ndl: f32;\nvar _h: vec3<f32>;\nvar _tint: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _lobe: f32;\nvar _local: f32;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _local1: vec3<f32>;\n_ndl = max(dot(mNormal, (*_l)), 0f);\n_h = normalize(((*_l) + mToEye));\nlet _e = mToEye;\nlet _e1 = _h;\n_param = mSpecColor;","_param1 = max(dot(_e, _e1), 0f);","_param2 = mMetal;\nlet _e2 = highlightTint((&_param), (&_param1), (&_param2));\n_tint = _e2;\nmDiffuse = ((mAlbedo * _ndl) * (1f - mMetal));\nlet _e3 = physicalSpecular();\nif _e3 {\n_param3 = (*_l);\n_param4 = _h;\n_param5 = _ndl;\n_param6 = (*_sourceRadius);\n_param7 = (*_dist);\nlet _e4 = anisotropicPhysical((&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\n_local = _e4;\n} else {\n_param8 = _h;\n_param9 = (*_sourceRadius);\n_param10 = (*_dist);\nlet _e5 = anisotropicLobe((&_param8), (&_param9), (&_param10));\n_local = _e5;\n}\n_lobe = _local;","if (_ndl > 0f) {\n_local1 = (_tint * _lobe);\n} else {\n_local1 = vec3<f32>(0f, 0f, 0f);\n}\nmSpecular = _local1;\nreturn;\n}","fn modelLight(_l: ptr<function, vec3<f32>>, _sourceRadius: ptr<function, f32>, _dist: ptr<function, f32>) {","var _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _param3: vec3<f32>;\nvar _param4: f32;\nvar _param5: f32;","var _param6: vec3<f32>;\nvar _param7: f32;\nvar _param8: f32;","var _param9: vec3<f32>;\nvar _param10: f32;\nvar _param11: f32;","var _param12: vec3<f32>;\nvar _param13: f32;\nvar _param14: f32;","var _param15: vec3<f32>;\nvar _param16: f32;\nvar _param17: f32;","if MODEL_ANISOTROPIC {","_param = (*_l);\n_param1 = (*_sourceRadius);\n_param2 = (*_dist);\nanisotropicLight((&_param), (&_param1), (&_param2));\nreturn;","_param3 = (*_l);\n_param4 = (*_sourceRadius);\n_param5 = (*_dist);\nhairLight((&_param3), (&_param4), (&_param5));\nreturn;","_param6 = (*_l);\n_param7 = (*_sourceRadius);\n_param8 = (*_dist);\nskinLight((&_param6), (&_param7), (&_param8));\nreturn;","_param9 = (*_l);\n_param10 = (*_sourceRadius);\n_param11 = (*_dist);\neyeLight((&_param9), (&_param10), (&_param11));\nreturn;","_param12 = (*_l);","_param13 = (*_sourceRadius);\n_param14 = (*_dist);\nfinishLight((&_param12), (&_param13), (&_param14));\nreturn;","_param15 = (*_l);\n_param16 = (*_sourceRadius);\n_param17 = (*_dist);\nstandardLight((&_param15), (&_param16), (&_param17));\nreturn;\n}","fn modelOverStandard() -> bool {","fn areaLightAdd(_centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _color: ptr<function, vec3<f32>>, _form: ptr<function, f32>, _occl: ptr<function, f32>, _glass: ptr<function, vec3<f32>>, _n: ptr<function, vec3<f32>>, _albedo: ptr<function, vec3<f32>>, _metal: ptr<function, f32>, _specColor: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _modelled: ptr<function, bool>, _lampOpen: ptr<function, vec3<f32>>, _lampShadowed: ptr<function, vec3<f32>>) {\nvar _overStandard: bool;\nvar _areaL: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _areaModel: vec3<f32>;\nvar _under: f32;\nvar _areaDiffuse: vec3<f32>;\nvar _c0: vec3<f32>;\nvar _c1: vec3<f32>;\nvar _c2: vec3<f32>;\nvar _c3: vec3<f32>;","var _toEyeArea: vec3<f32>;\nvar _coverage: f32;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: f32;\nvar _param7: vec3<f32>;","var _param8: vec3<f32>;\nvar _param9: vec3<f32>;\nvar _param10: vec3<f32>;\nvar _areaDfg: vec2<f32>;\nvar _param11: f32;","var _param12: f32;\nvar _areaSpec: vec3<f32>;","var _areaHighlight: vec3<f32>;\nvar _areaOver: vec3<f32>;\nvar _param13: vec3<f32>;\nvar _param14: vec3<f32>;","var _param15: vec3<f32>;\nvar _param16: vec2<f32>;\nvar _param17: f32;\nlet _e = modelOverStandard();\n_overStandard = _e;\nif ((*_modelled) && !(_overStandard)) {","_areaL = normalize(((*_centre) - vWorldPos_1));","_param = _areaL;\n_param1 = 0f;\n_param2 = 0f;\nmodelLight((&_param), (&_param1), (&_param2));\n_areaModel = (((mDiffuse * ((*_form) / max(dot((*_n), _areaL), 0.001f))) + (mSpecular * (*_form))) * (*_color));\n(*_lampOpen) = ((*_lampOpen) + _areaModel);\n(*_lampShadowed) = ((*_lampShadowed) + ((_areaModel * (*_occl)) * (*_glass)));\nreturn;\n}\nlet _e1 = modelUnder();\n_under = _e1;\n_areaDiffuse = (((((*_albedo) * (*_color)) * (*_form)) * (1f - (*_metal))) * _under);","(*_lampOpen) = ((*_lampOpen) + _areaDiffuse);\n(*_lampShadowed) = ((*_lampShadowed) + ((_areaDiffuse * (*_occl)) * (*_glass)));\nif ((surfaceSpecular > 0f) || ((*_metal) > 0f)) {\n_c0 = (((*_centre) - ((*_right) * (*_halfSize)[0u])) + ((*_up) * (*_halfSize)[1u]));\n_c1 = (((*_centre) + ((*_right) * (*_halfSize)[0u])) + ((*_up) * (*_halfSize)[1u]));\n_c2 = (((*_centre) + ((*_right) * (*_halfSize)[0u])) - ((*_up) * (*_halfSize)[1u]));\n_c3 = (((*_centre) - ((*_right) * (*_halfSize)[0u])) - ((*_up) * (*_halfSize)[1u]));\n_toEyeArea = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_param3 = (*_n);\n_param4 = vWorldPos_1;\n_param5 = _toEyeArea;\n_param6 = (*_roughness);\n_param7 = _c0;\n_param8 = _c1;\n_param9 = _c2;\n_param10 = _c3;\nlet _e2 = quadCoverage((&_param3), (&_param4), (&_param5), (&_param6), (&_param7), (&_param8), (&_param9), (&_param10));\n_coverage = _e2;\nif (_coverage > 0f) {\n_param11 = max(dot((*_n), _toEyeArea), 0f);\n_param12 = (*_roughness);\nlet _e3 = envBrdfApprox((&_param11), (&_param12));\n_areaDfg = _e3;\n_areaSpec = (((*_specColor) * _areaDfg[0u]) + vec3(_areaDfg[1u]));\n_areaHighlight = (((_areaSpec * (*_color)) * _coverage) * _under);\n(*_lampOpen) = ((*_lampOpen) + _areaHighlight);\n(*_lampShadowed) = ((*_lampShadowed) + ((_areaHighlight * (*_occl)) * (*_glass)));\n}\n}\nif _overStandard {\n_param13 = (*_centre);\n_param14 = (*_right);\n_param15 = (*_up);\n_param16 = (*_halfSize);\n_param17 = (*_form);\nlet _e4 = modelRectangle((&_param13), (&_param14), (&_param15), (&_param16), (&_param17));\n_areaOver = (_e4 * (*_color));\n(*_lampOpen) = ((*_lampOpen) + _areaOver);\n(*_lampShadowed) = ((*_lampShadowed) + ((_areaOver * (*_occl)) * (*_glass)));","}\nreturn;\n}","fn areaSignedForm(_n: ptr<function, vec3<f32>>, _centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>) -> f32 {\nvar _c0: vec3<f32>;\nvar _c1: vec3<f32>;\nvar _c2: vec3<f32>;\nvar _c3: vec3<f32>;","var _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\n_c0 = (((*_centre) - ((*_right) * (*_halfSize)[0u])) + ((*_up) * (*_halfSize)[1u]));\n_c1 = (((*_centre) + ((*_right) * (*_halfSize)[0u])) + ((*_up) * (*_halfSize)[1u]));\n_c2 = (((*_centre) + ((*_right) * (*_halfSize)[0u])) - ((*_up) * (*_halfSize)[1u]));\n_c3 = (((*_centre) - ((*_right) * (*_halfSize)[0u])) - ((*_up) * (*_halfSize)[1u]));\n_param = (*_n);\n_param1 = vWorldPos_1;\n_param2 = _c0;\n_param3 = _c1;\n_param4 = _c2;\n_param5 = _c3;\nlet _e = quadFormFactor((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5));\nreturn _e;\n}","fn barnDoorLimit(_p: ptr<function, f32>, _height: ptr<function, f32>, _halfSize: ptr<function, f32>, _tipOut: ptr<function, f32>, _tipUp: ptr<function, f32>) -> f32 {\nvar _tipAt: f32;\nvar _phi: bool;\n_tipAt = ((*_halfSize) + (*_tipOut));\nif ((*_height) > (*_tipUp)) {\nreturn ((((*_height) * _tipAt) - ((*_tipUp) * (*_p))) / ((*_height) - (*_tipUp)));\n}\nlet _e = ((*_p) > (*_halfSize));\n_phi = _e;\nif _e {\n_phi = (((*_height) * (*_tipOut)) < ((*_tipUp) * ((*_p) - (*_halfSize))));","}\nif _phi {\nreturn -1000000000f;\n}\nreturn 1000000000f;\n}","fn areaBarnDoors(_centre: ptr<function, vec3<f32>>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _doors: ptr<function, vec2<f32>>) -> bool {\nvar _toFragment: vec3<f32>;\nvar _height: f32;\nvar _tipOut: f32;\nvar _tipUp: f32;\nvar _p: vec2<f32>;\nvar _hi: vec2<f32>;\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _lo: vec2<f32>;\nvar _param10: f32;\nvar _param11: f32;","var _param12: f32;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\nvar _param16: f32;\nvar _param17: f32;\nvar _param18: f32;\nvar _param19: f32;\nvar _phi: bool;\nif ((*_doors)[1u] <= 0f) {\nreturn true;\n}\n_toFragment = (vWorldPos_1 - (*_centre));\n_height = dot(_toFragment, cross((*_right), (*_up)));\nif (_height <= 0f) {\nreturn true;\n}\n_tipOut = ((*_doors)[1u] * sqrt(max((1f - ((*_doors)[0u] * (*_doors)[0u])), 0f)));\n_tipUp = ((*_doors)[1u] * (*_doors)[0u]);\n_p = vec2<f32>(dot(_toFragment, (*_right)), dot(_toFragment, (*_up)));\nlet _e = (*_halfSize)[0u];\n_param = _p[0u];\n_param1 = _height;","_param2 = (*_halfSize)[0u];","_param3 = _tipOut;\n_param4 = _tipUp;\nlet _e1 = barnDoorLimit((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\nlet _e2 = (*_halfSize)[1u];\n_param5 = _p[1u];\n_param6 = _height;\n_param7 = (*_halfSize)[1u];\n_param8 = _tipOut;\n_param9 = _tipUp;\nlet _e3 = barnDoorLimit((&_param5), (&_param6), (&_param7), (&_param8), (&_param9));\n_hi = vec2<f32>(min(_e, _e1), min(_e2, _e3));\nlet _e4 = (*_halfSize)[0u];\n_param10 = -(_p[0u]);\n_param11 = _height;\n_param12 = (*_halfSize)[0u];\n_param13 = _tipOut;\n_param14 = _tipUp;\nlet _e5 = barnDoorLimit((&_param10), (&_param11), (&_param12), (&_param13), (&_param14));\nlet _e6 = (*_halfSize)[1u];\n_param15 = -(_p[1u]);\n_param16 = _height;\n_param17 = (*_halfSize)[1u];\n_param18 = _tipOut;\n_param19 = _tipUp;\nlet _e7 = barnDoorLimit((&_param15), (&_param16), (&_param17), (&_param18), (&_param19));\n_lo = vec2<f32>(max(-(_e4), -(_e5)), max(-(_e6), -(_e7)));\nlet _e8 = (_hi[0u] <= _lo[0u]);\n_phi = _e8;\nif !(_e8) {\n_phi = (_hi[1u] <= _lo[1u]);\n}\nif _phi {\nreturn false;\n}\n(*_centre) = ((*_centre) + (((*_right) * (0.5f * (_lo[0u] + _hi[0u]))) + ((*_up) * (0.5f * (_lo[1u] + _hi[1u])))));\n(*_halfSize) = ((_hi - _lo) * 0.5f);\nreturn true;\n}","fn clusterTexel(_texel: ptr<function, i32>) -> vec4<u32> {\nlet _e = (*_texel);\nreturn textureLoad(uClusterTable_t, vec2<i32>((_e - (i32(floor((f32(_e) / f32(320i)))) * 320i)), ((*_texel) / 320i)), 0i);\n}","fn driftLightShare(_world: ptr<function, vec3<f32>>) -> f32 {\nvar _away: f32;\nif (unnamed_2.uDriftLight[0u] <= 0f) {\nreturn 0f;","}\n_away = distance((*_world), unnamed_2.uCameraPos);\nreturn (smoothstep((unnamed_2.uDriftLight[1u] - unnamed_2.uDriftLight[2u]), unnamed_2.uDriftLight[1u], _away) * unnamed_2.uDriftLight[0u]);\n}","fn reflectionSurfaceOut(_probe: ptr<function, vec3<f32>>, _tint: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _occlusion: ptr<function, f32>, _air: ptr<function, f32>) {\nvar _keep: vec3<f32>;\nvar _waterTransmission: vec3<f32>;\n_keep = vec3(((*_occlusion) * (1f - (*_air))));\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_keep = (_keep * mix(vec3<f32>(1f, 1f, 1f), _waterTransmission, vec3((unnamed_2.uUnderwaterFactor * 0.55f))));\n}\nlet _e = ((*_probe) * _keep);\noutReflectedProbe = vec4<f32>(_e.x, _e.y, _e.z, (*_roughness));","let _e1 = ((*_tint) * _keep);\noutReflectedTint = vec4<f32>(_e1.x, _e1.y, _e1.z, 1f);\nreturn;\n}","fn reflectionAir() -> f32 {\nvar _local: f32;\nvar _param: f32;\nvar _param1: f32;\nif (unnamed_1.uFogEnabled != 0i) {\n_param = distance(vWorldPos_1, unnamed_2.uCameraPos);","_param1 = vWorldPos_1[1u];\nlet _e = mediumFog((&_param), (&_param1));\n_local = _e;\n} else {\n_local = 0f;\n}\nreturn _local;\n}","fn modelReflected(_probe: ptr<function, vec3<f32>>, _tint: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>) {","if (fRoomShare > 0f) {","(*_probe) = (fRoom * fRoomShare);\n(*_tint) = vec3(fRoomShare);\n(*_roughness) = fCoatRoughness;\n}","fn finishOver(_ambient: ptr<function, vec3<f32>>, _sun: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _mirrored: vec3<f32>;","var _dfg: vec2<f32>;\nvar _param: f32;\nvar _param1: f32;\n_mirrored = reflect(-(mToEye), fCoatNormal);\nfRoom = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));\n_param = max(dot(fCoatNormal, mToEye), 0f);\n_param1 = fCoatRoughness;\nlet _e = envBrdfApprox((&_param), (&_param1));\n_dfg = _e;\nfRoomShare = (fCoat * ((0.04f * _dfg[0u]) + _dfg[1u]));\nreturn (((fRoom * fRoomShare) + (fSheenAround * (*_ambient))) + (mOver * (*_sun)));\n}","fn modelOver(_ambient: ptr<function, vec3<f32>>, _sun: ptr<function, vec3<f32>>) -> vec3<f32> {","var _param: vec3<f32>;\nvar _param1: vec3<f32>;","_param = (*_ambient);\n_param1 = (*_sun);\nlet _e = finishOver((&_param), (&_param1));\nreturn _e;","fn modelEnvironment(_environment: ptr<function, vec3<f32>>) -> vec3<f32> {","return ((*_environment) * fUnder);","return (*_environment);\n}","fn eyeReflectance() -> f32 {\nvar _dfg: vec2<f32>;\nvar _param: f32;\nvar _param1: f32;\n_param = max(dot(mNormal, mToEye), 0f);\n_param1 = (unnamed_1.uModelParams[0i][3u]);\nlet _e = envBrdfApprox((&_param), (&_param1));\n_dfg = _e;\nreturn ((0.020688685f * _dfg[0u]) + _dfg[1u]);\n}","fn skinReflectance() -> f32 {","var _dfg: vec2<f32>;\nvar _param: f32;\nvar _param1: f32;\n_param = max(dot(mNormal, mToEye), 0f);\n_param1 = mRoughness;\nlet _e = envBrdfApprox((&_param), (&_param1));\n_dfg = _e;\nreturn ((0.027777778f * _dfg[0u]) + _dfg[1u]);\n}","fn modelReflectance(_standard: ptr<function, f32>) -> f32 {","let _e = skinReflectance();\nreturn _e;","let _e1 = eyeReflectance();\nreturn _e1;","return (*_standard);\n}","fn anisotropicReflectNormal(_n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _across: vec3<f32>;\nvar _bent: vec3<f32>;\nvar _bend: f32;\n_across = cross(aAcross, mToEye);\n_bent = cross(_across, aAcross);\n_bend = (aStrength * clamp((5f * mRoughness), 0f, 1f));\nreturn normalize(mix((*_n), _bent, vec3(_bend)));\n}","fn modelReflectNormal(_n: ptr<function, vec3<f32>>) -> vec3<f32> {","_param = (*_n);\nlet _e = anisotropicReflectNormal((&_param));\nreturn _e;","return (*_n);\n}","fn modelReflects() -> bool {","return true;\n}","fn bakedIrradianceAt(_texel: ptr<function, vec3<i32>>) -> vec3<f32> {","var _bytes: vec4<u32>;\nvar _word: u32;\nvar _scale: f32;\nlet _e = (*_texel);\n_bytes = vec4<u32>(((textureLoad(uModelMap_t, vec2<i32>(_e.x, _e.y), i32(_e.z), 0i) * 255f) + vec4(0.5f)));\n_word = (((_bytes[0u] | (_bytes[1u] << bitcast<u32>(8u))) | (_bytes[2u] << bitcast<u32>(16u))) | (_bytes[3u] << bitcast<u32>(24u)));\n_scale = exp2((f32((_word >> bitcast<u32>(27u))) - 24f));\nreturn (vec3<f32>(f32((_word & 511u)), f32(((_word >> bitcast<u32>(9u)) & 511u)), f32(((_word >> bitcast<u32>(18u)) & 511u))) * _scale);\n}","fn modelBaked(_n: ptr<function, vec3<f32>>, _albedo: ptr<function, vec3<f32>>, _metal: ptr<function, f32>) -> vec3<f32> {","var _at: vec2<f32>;","var _size: vec2<i32>;\nvar _texel: vec2<f32>;\nvar _corner: vec2<f32>;\nvar _f: vec2<f32>;\nvar _last: vec2<i32>;\nvar _lo: vec2<i32>;\nvar _hi: vec2<i32>;\nvar _irradiance: vec3<f32>;","var _param: vec3<i32>;","var _param1: vec3<i32>;\nvar _param2: vec3<i32>;\nvar _param3: vec3<i32>;\nvar _direction: vec4<f32>;\nvar _d: vec4<f32>;","if MODEL_LIGHTMAP {","if ((unnamed_1.uModelParams[1i][3u]) <= 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_at = (((vec2<f32>(-1f, -1f) - vec2<f32>(vGrain_1, vRelief_1)) * unnamed_1.uModelParams[0i].xy) + unnamed_1.uModelParams[0i].zw);\n_size = vec2<i32>(textureDimensions(uModelMap_t, 0i)).xy;\n_texel = ((_at * vec2<f32>(_size)) - vec2(0.5f));\n_corner = floor(_texel);\n_f = (_texel - _corner);\n_last = (_size - vec2(1i));\n_lo = clamp(vec2<i32>(_corner), vec2<i32>(0i, 0i), _last);\n_hi = clamp((vec2<i32>(_corner) + vec2(1i)), vec2<i32>(0i, 0i), _last);\n_param = vec3<i32>(_lo[0u], _lo[1u], 0i);\nlet _e = bakedIrradianceAt((&_param));\n_param1 = vec3<i32>(_hi[0u], _lo[1u], 0i);\nlet _e1 = bakedIrradianceAt((&_param1));","let _e2 = _f[0u];\n_param2 = vec3<i32>(_lo[0u], _hi[1u], 0i);\nlet _e3 = bakedIrradianceAt((&_param2));\n_param3 = vec3<i32>(_hi[0u], _hi[1u], 0i);\nlet _e4 = bakedIrradianceAt((&_param3));\n_irradiance = mix(mix(_e, _e1, vec3(_e2)), mix(_e3, _e4, vec3(_f[0u])), vec3(_f[1u]));","let _e5 = vec3<i32>(_lo[0u], _lo[1u], 1i);\nlet _e6 = vec3<i32>(_hi[0u], _lo[1u], 1i);\nlet _e7 = vec3<i32>(_lo[0u], _hi[1u], 1i);\nlet _e8 = vec3<i32>(_hi[0u], _hi[1u], 1i);\n_direction = mix(mix(textureLoad(uModelMap_t, vec2<i32>(_e5.x, _e5.y), i32(_e5.z), 0i), textureLoad(uModelMap_t, vec2<i32>(_e6.x, _e6.y), i32(_e6.z), 0i), vec4(_f[0u])), mix(textureLoad(uModelMap_t, vec2<i32>(_e7.x, _e7.y), i32(_e7.z), 0i), textureLoad(uModelMap_t, vec2<i32>(_e8.x, _e8.y), i32(_e8.z), 0i), vec4(_f[0u])), vec4(_f[1u]));\n_d = ((_direction * 2f) - vec4(1f));\nreturn ((((*_albedo) * (1f - (*_metal))) * _irradiance) * max((dot(_d.xyz, (*_n)) + _d[3u]), 0f));","fn modelSunSpecular() -> vec3<f32> {","return (mSpecular - mOver);","return mSpecular;\n}","fn skinShade(_shadow: ptr<function, f32>) -> vec3<f32> {\nvar _penumbra: vec3<f32>;","return (((sFront * max((*_shadow), 0f)) + sThrough) / max(mDiffuse, vec3<f32>(0.000001f, 0.000001f, 0.000001f)));","_penumbra = pow(vec3(max((*_shadow), 0f)), (vec3(1f) / (vec3(1f) + (sDistance / vec3(0.02f)))));\nreturn (((sFront * _penumbra) + sThrough) / max(mDiffuse, vec3<f32>(0.000001f, 0.000001f, 0.000001f)));\n}","fn hairShade(_shadow: ptr<function, f32>) -> vec3<f32> {\nvar _hue: vec3<f32>;\n_hue = (mAlbedo / vec3(max(dot(mAlbedo, vec3<f32>(0.2126f, 0.7152f, 0.0722f)), 0.0001f)));","return (pow(max(_hue, vec3<f32>(0.0001f, 0.0001f, 0.0001f)), vec3((1f - (*_shadow)))) * (*_shadow));\n}","fn modelShade(_shadow: ptr<function, f32>) -> vec3<f32> {","var _param: f32;","var _param1: f32;","_param = (*_shadow);\nlet _e = hairShade((&_param));\nreturn _e;","_param1 = (*_shadow);\nlet _e1 = skinShade((&_param1));\nreturn _e1;","return vec3((*_shadow));\n}","fn modelAmbient(_ambient: ptr<function, vec3<f32>>) -> vec3<f32> {","_param = (*_ambient);\nlet _e = hairAround((&_param));\nreturn _e;","return ((mAlbedo * (*_ambient)) * fUnder);","return (mAlbedo * (*_ambient));\n}","fn layeredAmbient() -> f32 {\nreturn lAmbientOcclusion;\n}","fn ambientHarmonics(_n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _c0: vec3<f32>;\nvar _c1: vec3<f32>;\nvar _c2: vec3<f32>;\nvar _c3: vec3<f32>;","var _c4_: vec3<f32>;\nvar _c5_: vec3<f32>;\nvar _c6_: vec3<f32>;\nvar _c7_: vec3<f32>;\nvar _c8_: vec3<f32>;\nvar _band1_: vec3<f32>;\nvar _band2_: vec3<f32>;\n_c0 = unnamed_1.uAmbientSH[0i].xyz;\nlet _e = unnamed_1.uAmbientSH[1i].xy;\n_c1 = vec3<f32>((unnamed_1.uAmbientSH[0i][3u]), _e.x, _e.y);\nlet _e1 = unnamed_1.uAmbientSH[1i].zw;\n_c2 = vec3<f32>(_e1.x, _e1.y, (unnamed_1.uAmbientSH[2i][0u]));\n_c3 = unnamed_1.uAmbientSH[2i].yzw;\n_c4_ = unnamed_1.uAmbientSH[3i].xyz;\nlet _e2 = unnamed_1.uAmbientSH[4i].xy;\n_c5_ = vec3<f32>((unnamed_1.uAmbientSH[3i][3u]), _e2.x, _e2.y);\nlet _e3 = unnamed_1.uAmbientSH[4i].zw;\n_c6_ = vec3<f32>(_e3.x, _e3.y, (unnamed_1.uAmbientSH[5i][0u]));\n_c7_ = unnamed_1.uAmbientSH[5i].yzw;\n_c8_ = unnamed_1.uAmbientSH[6i].xyz;\n_band1_ = ((((_c1 * (*_n)[1u]) + (_c2 * (*_n)[2u])) + (_c3 * (*_n)[0u])) * 0.32573533f);\n_band2_ = ((((((((_c4_ * (*_n)[0u]) * (*_n)[1u]) + ((_c5_ * (*_n)[1u]) * (*_n)[2u])) + ((_c7_ * (*_n)[0u]) * (*_n)[2u])) * 1.092548f) + ((_c6_ * 0.315392f) * (((3f * (*_n)[2u]) * (*_n)[2u]) - 1f))) + ((_c8_ * 0.546274f) * (((*_n)[0u] * (*_n)[0u]) - ((*_n)[1u] * (*_n)[1u])))) * 0.25f);\nreturn max((((_c0 * 0.282095f) + _band1_) + _band2_), vec3<f32>(0f, 0f, 0f));","fn modelAlbedoAlone() -> bool {","if SKIN_ALBEDO {","fn decalLinear(_c: ptr<function, vec3<f32>>) -> vec3<f32> {","return mix(((*_c) / vec3(12.92f)), pow((((*_c) + vec3(0.055f)) / vec3(1.055f)), vec3<f32>(2.4f, 2.4f, 2.4f)), step(vec3(0.04045f), (*_c)));\n}","fn baseDecals(_base: ptr<function, vec3<f32>>, _world: ptr<function, vec3<f32>>, _geometric: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _count: i32;\nvar _atlas: vec2<f32>;","var _span: f32;\nvar _inset: f32;\nvar _i: i32;\nvar _across: vec4<f32>;\nvar _up: vec4<f32>;\nvar _along: vec4<f32>;\nvar _laid: vec4<f32>;\nvar _local: vec3<f32>;\nvar _face: vec2<f32>;\nvar _at: vec2<f32>;","var _texel: vec4<f32>;\nvar _param: vec3<f32>;\nif (unnamed_1.uDecalReceiver[0u] > 0.5f) {\nreturn (*_base);\n}\n_count = i32(((unnamed_1.uBaseDecals[0i][0u]) + 0.5f));\n_atlas = vec2<f32>(vec2<i32>(textureDimensions(uFixtureAtlas_t, 0i)));\n_span = (unnamed_1.uBaseDecals[0i][2u]);\n_inset = (0.5f / _span);\n_i = 0i;\nloop {\nif (_i < 8i) {\nif (_i >= _count) {\nbreak;\n}\n_across = (unnamed_1.uBaseDecals[(1i + (_i * 4i))]);\n_up = (unnamed_1.uBaseDecals[(2i + (_i * 4i))]);\n_along = (unnamed_1.uBaseDecals[(3i + (_i * 4i))]);\n_laid = (unnamed_1.uBaseDecals[(4i + (_i * 4i))]);\n_local = vec3<f32>((dot(_across.xyz, (*_world)) + _across[3u]), (dot(_up.xyz, (*_world)) + _up[3u]), (dot(_along.xyz, (*_world)) + _along[3u]));\nif any((abs(_local) > vec3<f32>(1f, 1f, 1f))) {\ncontinue;\n}\nif (dot((*_geometric), -(normalize(_along.xyz))) < _laid[2u]) {\ncontinue;\n}\n_face = ((vec2<f32>(_local[0u], -(_local[1u])) * 0.5f) + vec2(0.5f));\n_at = vec2<f32>((((_laid[0u] + clamp(_face[0u], _inset, (1f - _inset))) * _span) / _atlas[0u]), (((unnamed_1.uBaseDecals[0i][1u]) + (clamp(_face[1u], _inset, (1f - _inset)) * _span)) / _atlas[1u]));\n_texel = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, _at, 0f);\nlet _e = (*_base);\n_param = _texel.xyz;\nlet _e1 = decalLinear((&_param));\n(*_base) = mix(_e, _e1, vec3(clamp((_texel[3u] * _laid[1u]), 0f, 1f)));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (*_base);\n}","fn sheenAlbedo(_ndv: ptr<function, f32>, _roughness: ptr<function, f32>) -> f32 {\nvar _r: f32;\nvar _a: f32;\nvar _b: f32;\nvar _c: f32;\n_r = max((*_roughness), 0.07f);\n_a = ((-0.0845f + (-0.6947f * _r)) + (0.1001f / _r));\n_b = ((0.8042f + (-1.0342f * _r)) + (-1.1043f / _r));\n_c = ((-2.1174f + (2.4674f * _r)) + (-0.1487f / _r));\nreturn min(exp(((_a + (_b * (*_ndv))) + ((_c * (*_ndv)) * (*_ndv)))), 1f);\n}","fn paintedLight(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn ((*_c) * (((*_c) * (((*_c) * 0.30530602f) + vec3(0.6821711f))) + vec3(0.012522878f)));\n}","fn finishSurface(_at: ptr<function, vec3<f32>>) {\nvar _outward: vec3<f32>;\nvar _local: vec3<f32>;\nvar _mapped: i32;\nvar _tilt: vec2<f32>;\nvar _rise: f32;\nvar _sheen: vec4<f32>;\nvar _local1: vec4<f32>;\nvar _param: vec3<f32>;\nvar _returned: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nfSheen = unnamed_1.uModelParams[0i].xyz;\nfSheenRoughness = (unnamed_1.uModelParams[0i][3u]);\nfCoat = abs((unnamed_1.uModelParams[1i][0u]));\nfCoatRoughness = (unnamed_1.uModelParams[1i][1u]);\n_outward = normalize(vNormal_1);\nif (dot(_outward, mNormal) < 0f) {\n_local = -(_outward);\n} else {\n_local = _outward;","}\nfCoatNormal = _local;\nif ((unnamed_1.uModelParams[1i][0u]) < 0f) {\nfCoatNormal = mNormal;\n}\n_mapped = i32(((unnamed_1.uModelParams[1i][3u]) + 0.5f));\nif ((_mapped & 1i) != 0i) {\nfCoat = (fCoat * mMap[0u]);\n}\nif ((_mapped & 8i) != 0i) {\nfCoatRoughness = (fCoatRoughness * mMap[1u]);\n}\nif ((_mapped & 4i) != 0i) {\n_tilt = ((mMap.zw * 2f) - vec2(1f));\n_rise = sqrt(max((1f - dot(_tilt, _tilt)), 0f));\nfCoatNormal = normalize((((mTangent * _tilt[0u]) + (mBitangent * _tilt[1u])) + (fCoatNormal * _rise)));\n}\nif ((_mapped & 2i) != 0i) {\nif ((_mapped & 13i) != 0i) {\nlet _e = (*_at).xy;\nlet _e1 = vec3<f32>(_e.x, _e.y, ((*_at)[2u] + 1f));\n_local1 = textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z));\n} else {\n_local1 = mMap;\n}\n_sheen = _local1;","_param = _sheen.xyz;\nlet _e2 = paintedLight((&_param));\nfSheen = (fSheen * _e2);\nfSheenRoughness = (fSheenRoughness * _sheen[3u]);\n}\n_param1 = max(dot(mNormal, mToEye), 0f);","_param2 = fSheenRoughness;","let _e3 = sheenAlbedo((&_param1), (&_param2));\n_returned = _e3;\nlet _e4 = fCoat;\n_param3 = max(dot(fCoatNormal, mToEye), 0f);\nlet _e5 = coatFresnel((&_param3));\nfPastCoat = (1f - (_e4 * _e5));\nfUnder = (fPastCoat * (1f - (max(fSheen[0u], max(fSheen[1u], fSheen[2u])) * _returned)));\nfSheenAround = (fSheen * (_returned * fPastCoat));\nreturn;\n}","fn eyeIrisDisc(_uv: ptr<function, vec2<f32>>) -> f32 {\nvar _r: f32;\n_r = length(((*_uv) - vec2(0.5f)));\nreturn (1f - smoothstep(((unnamed_1.uModelParams[0i][0u]) - 0.01f), ((unnamed_1.uModelParams[0i][0u]) + 0.01f), _r));\n}","fn eyeSurface(_at: ptr<function, vec3<f32>>) {\nvar _local: f32;\nvar _param: vec2<f32>;\nif ((unnamed_1.uModelParams[1i][3u]) > 0f) {\n_local = mMap[0u];\n} else {\n_param = (*_at).xy;\nlet _e = eyeIrisDisc((&_param));\n_local = _e;\n}\neIris = _local;\nmRoughness = (unnamed_1.uModelParams[0i][3u]);\nreturn;\n}","fn skinSurface() {\nvar _screen: f32;\nvar _curvature: f32;\nvar _local: f32;\nvar _local1: f32;\nvar _k: vec3<f32>;\nvar _k2_: vec3<f32>;\nvar _soften: vec3<f32>;\nvar _given: vec3<f32>;\nsDistance = max((unnamed_1.uModelParams[0i].xyz * (unnamed_1.uModelParams[0i][3u])), vec3<f32>(0.000001f, 0.000001f, 0.000001f));\n_screen = (length(fwidth(normalize(vNormal_1))) / max(length(fwidth(vWorldPos_1)), 0.000001f));\nif ((unnamed_1.uModelParams[1i][3u]) > 0f) {\n_local = (mMap[1u] * 100f);\n} else {\n_local = _screen;\n}\n_curvature = _local;\nif ((unnamed_1.uModelParams[1i][3u]) > 0f) {\n_local1 = (mMap[0u] * 0.02f);\n} else {\n_local1 = (2f / max(_curvature, 0.001f));\n}\nsThickness = _local1;\n_k = min((sDistance * _curvature), vec3<f32>(10f, 10f, 10f));","_k = vec3<f32>(0f, 0f, 0f);","_k2_ = (_k * _k);\nsKappa = pow(((vec3(1f) + (_k2_ * 22.6772f)) + ((_k2_ * 101.349f) * _k)), vec3<f32>(-0.16666667f, -0.16666667f, -0.16666667f));\nsSpread = pow((vec3(1f) + ((_k2_ * 838.87f) * _k)), vec3<f32>(-0.16666667f, -0.16666667f, -0.16666667f));\n_soften = ((_k * 1.3081f) / (vec3(1f) + (_k * 3.65743f)));\nsSoften2_ = (_soften * _soften);\n_given = (vec3(1f) - sSpread);","sFloor = (_given * (vec3(0.508537f) + (_given * 0.129496f)));\nreturn;\n}","fn hairIndirect() -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","let _e = hairAcross();\n_param = _e;\n_param1 = 0.2f;\n_param2 = 0f;\nhairLobes((&_param), (&_param1), (&_param2));\nreturn min(vec3<f32>(1f, 1f, 1f), ((mSpecular + mDiffuse) * 2f));\n}","fn hairSurface(_at: ptr<function, vec3<f32>>) {\nvar _d: vec3<f32>;","var _strand: vec3<f32>;\nvar _length2: f32;\nvar _phi: bool;\nhShift = ((unnamed_1.uModelParams[0i][0u]) * (0.5f + mMap[1u]));\nhSpecular = (2f * mMap[0u]);\nlet _e = ((unnamed_1.uModelParams[0i][3u]) > 0f);\n_phi = _e;\nif _e {\n_phi = ((unnamed_1.uModelParams[1i][3u]) > 0f);\n}\nif _phi {\nlet _e1 = (*_at).xy;\nlet _e2 = vec3<f32>(_e1.x, _e1.y, ((*_at)[2u] + (unnamed_1.uModelParams[0i][3u])));\n_d = ((textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z)).xyz * 2f) - vec3(1f));\n_strand = (((mTangent * _d[0u]) + (mBitangent * _d[1u])) + (mNormal * _d[2u]));\n_length2 = dot(_strand, _strand);\nif (_length2 > 0.0001f) {\nmTangent = (_strand * inverseSqrt(_length2));\n}\n}\nlet _e3 = hairIndirect();\nhAround = _e3;\nreturn;\n}","fn anisotropicSurface() {\nvar _direction: vec2<f32>;\nvar _strength: f32;","var _mapped: vec2<f32>;\nvar _local: vec2<f32>;","var _turned: vec2<f32>;\nvar _along: vec3<f32>;\n_direction = vec2<f32>(1f, 0f);\n_strength = (unnamed_1.uModelParams[0i][0u]);\naLift = (unnamed_1.uModelParams[0i][3u]);\nif ((unnamed_1.uModelParams[1i][3u]) > 0f) {\n_mapped = ((mMap.xy * 2f) - vec2(1f));\nif (dot(_mapped, _mapped) > 0.00000001f) {\n_local = normalize(_mapped);\n} else {\n_local = _direction;\n}\n_direction = _local;\n_strength = (_strength * mMap[2u]);\naLift = (aLift * mMap[3u]);\n}\n_turned = vec2<f32>(((_direction[0u] * (unnamed_1.uModelParams[0i][1u])) - (_direction[1u] * (unnamed_1.uModelParams[0i][2u]))), ((_direction[0u] * (unnamed_1.uModelParams[0i][2u])) + (_direction[1u] * (unnamed_1.uModelParams[0i][1u]))));\n_along = ((mTangent * _turned[0u]) + (mBitangent * _turned[1u]));\nif (dot(_along, _along) < 0.000000000001f) {\n_along = cross(select(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3((abs(mNormal[1u]) < 0.999f))), mNormal);\n}\naAlong = normalize(_along);\naAcross = cross(mNormal, aAlong);\naStrength = _strength;\nreturn;\n}","fn tangentFrame(_n: ptr<function, vec3<f32>>, _worldPos: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>, _tangent: ptr<function, vec4<f32>>, _hasTangents: ptr<function, i32>) -> mat3x3<f32> {\nvar _dp1_: vec3<f32>;\nvar _dp2_: vec3<f32>;\nvar _duv1_: vec2<f32>;","var _duv2_: vec2<f32>;\nvar _dp2perp: vec3<f32>;\nvar _dp1perp: vec3<f32>;\nvar _dt: vec3<f32>;\nvar _db: vec3<f32>;","var _handed: f32;\nvar _invmax: f32;\nvar _derivedT: vec3<f32>;\nvar _derivedB: vec3<f32>;\nvar _along: vec3<f32>;\nvar _alongSq: f32;\nvar _attrT: vec3<f32>;\nvar _attrB: vec3<f32>;\nvar _framed: bool;\nvar _t: vec3<f32>;\nvar _b: vec3<f32>;\n_dp1_ = dpdx((*_worldPos));\n_dp2_ = dpdy((*_worldPos));\n_duv1_ = dpdx((*_uv));\n_duv2_ = dpdy((*_uv));\n_dp2perp = cross(_dp2_, (*_n));\n_dp1perp = cross((*_n), _dp1_);\n_dt = ((_dp2perp * _duv1_[0u]) + (_dp1perp * _duv2_[0u]));\n_db = ((_dp2perp * _duv1_[1u]) + (_dp1perp * _duv2_[1u]));\n_handed = select(1f, -1f, (dot(cross(_dp1_, _dp2_), (*_n)) < 0f));\n_invmax = (inverseSqrt(max(max(dot(_dt, _dt), dot(_db, _db)), 0.000000000001f)) * _handed);\n_derivedT = (_dt * _invmax);\n_derivedB = (_db * _invmax);\n_along = ((*_tangent).xyz - ((*_n) * dot((*_n), (*_tangent).xyz)));\n_alongSq = dot(_along, _along);\n_attrT = (_along * inverseSqrt(max(_alongSq, 0.000000000001f)));\n_attrB = (cross((*_n), _attrT) * (*_tangent)[3u]);\n_framed = (((*_hasTangents) != 0i) && (_alongSq > 0.00000001f));\n_t = select(_derivedT, _attrT, vec3(_framed));\n_b = select(_derivedB, _attrB, vec3(_framed));\nlet _e = _t;\nlet _e1 = _b;\nlet _e2 = (*_n);\nreturn mat3x3<f32>(vec3<f32>(_e.x, _e.y, _e.z), vec3<f32>(_e1.x, _e1.y, _e1.z), vec3<f32>(_e2.x, _e2.y, _e2.z));\n}","fn modelSurface(_n: ptr<function, vec3<f32>>, _albedo: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>, _metal: ptr<function, f32>, _at: ptr<function, vec3<f32>>) {\nvar _frame: mat3x3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec2<f32>;","var _param3: vec4<f32>;\nvar _param4: i32;","var _param5: vec3<f32>;","var _param6: vec3<f32>;","var _param7: vec3<f32>;","mNormal = (*_n);\nmToEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_param = (*_n);\n_param1 = vWorldPos_1;\n_param2 = vUv_1.xy;\n_param3 = vTangent_1;\n_param4 = vHasTangents_1;\nlet _e = tangentFrame((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\n_frame = _e;\nmTangent = _frame[0];\nmBitangent = _frame[1];\nmAlbedo = (*_albedo);","mAlbedo = vec3<f32>(1f, 1f, 1f);","mSpecColor = mix(vec3(surfaceSpecular), (*_albedo), vec3((*_metal)));\nmRoughness = (*_roughness);","mMetal = (*_metal);\nmMap = vec4<f32>(0.5f, 0.5f, 1f, 1f);\nif ((unnamed_1.uModelParams[1i][3u]) > 0f) {\nlet _e1 = (*_at);","mMap = textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z));\n}","anisotropicSurface();","_param5 = (*_at);\nhairSurface((&_param5));","skinSurface();","_param6 = (*_at);\neyeSurface((&_param6));","_param7 = (*_at);\nfinishSurface((&_param7));","fn modelSeesBehind() -> bool {","fn modelOn() -> bool {","fn iridescentMask(_uv: ptr<function, vec2<f32>>) -> f32 {\nvar _source: f32;\nvar _at: vec3<f32>;\nvar _texel: vec4<f32>;\nvar _local: vec4<f32>;\nvar _local1: vec4<f32>;\nvar _local2: vec4<f32>;\n_source = (unnamed_1.uIridescence[2i][0u]);\nif (_source < 0.5f) {\nreturn 1f;\n}\nlet _e = (*_uv);\n_at = vec3<f32>(_e.x, _e.y, (unnamed_1.uIridescence[2i][1u]));\nif (_source < 1.5f) {","let _e1 = _at;\n_local = textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z));\n} else {\nif (_source < 2.5f) {\nlet _e2 = _at;\n_local1 = textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z));\n} else {\nif (_source < 3.5f) {\nlet _e3 = _at;\n_local2 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z));\n} else {\nlet _e4 = _at;\n_local2 = textureSample(uEmissiveMap_t, uEmissiveMap_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z));","}\n_local1 = _local2;\n}\n_local = _local1;\n}\n_texel = _local;","return (_texel[i32(((unnamed_1.uIridescence[2i][2u]) + 0.5f))]);\n}","fn iridescentBase(_base: ptr<function, vec3<f32>>, _n: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _toEye: vec3<f32>;\nvar _halfway: vec3<f32>;\nvar _span: f32;\nvar _nh: f32;\nvar _local: f32;\nvar _sheen: f32;\nvar _local1: f32;\nvar _nv: f32;\nvar _own: vec2<f32>;\nvar _x: f32;\nvar _t: f32;\nvar _at: f32;\nvar _below: i32;\nvar _o: vec3<f32>;\nvar _blended: vec3<f32>;\nvar _param: vec2<f32>;\n_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_halfway = (_toEye + unnamed_1.uIridescence[0i].xyz);\n_span = length(_halfway);\nif (_span > 0f) {\n_local = dot((*_n), (_halfway / vec3(_span)));\n} else {\n_local = 0f;\n}\n_nh = _local;\nif (_nh > 0f) {\n_local1 = clamp(pow(_nh, (unnamed_1.uIridescence[1i][0u])), 0f, 1f);","} else {\n_local1 = 0f;\n}\n_sheen = _local1;","_nv = dot((*_n), _toEye);\n_own = ((vUv_1.xy * unnamed_1.uIridescence[3i].xy) + unnamed_1.uIridescence[3i].zw);\n_x = ((_nv + _own[0u]) + ((unnamed_1.uIridescence[0i][3u]) * (_sheen - _nv)));\n_t = clamp(fract((_x * (unnamed_1.uIridescence[1i][1u]))), 0f, 1f);","_at = (_t * 31f);\n_below = min(i32(floor(_at)), 30i);","_o = mix((unnamed_1.uIridescence[(4i + _below)]).xyz, (unnamed_1.uIridescence[(5i + _below)]).xyz, vec3((_at - f32(_below))));\n_blended = mix((((*_base) * 2f) * _o), (vec3(1f) - (((vec3(1f) - (*_base)) * 2f) * (vec3(1f) - _o))), step(vec3(0.5f), (*_base)));\nlet _e = (*_base);\nlet _e1 = _blended;\nlet _e2 = (*_base);\nlet _e3 = _x;\n_param = (*_uv);\nlet _e4 = iridescentMask((&_param));","return (_e + ((_e1 - _e2) * ((_e3 * _e4) * (unnamed_1.uIridescence[1i][2u]))));\n}","fn iridescent() -> bool {","return ((unnamed_1.uIridescence[1i][3u]) > 0.5f);\n}","fn overlayRimBase(_base: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>, _n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _weight: f32;\nvar _param: vec2<f32>;\nvar _param1: vec3<f32>;\nvar _phi: bool;\nlet _e = ((unnamed_1.uOverlay[0i][3u]) <= 0f);\n_phi = _e;\nif !(_e) {\n_phi = ((unnamed_1.uOverlay[4i][2u]) < 0.5f);\n}\nif _phi {\nreturn (*_base);\n}\nlet _e1 = unnamed_1.uOverlay[0i][3u];\n_param = (*_uv);\n_param1 = (*_n);\nlet _e2 = overlayRimWeight((&_param), (&_param1));\n_weight = clamp((_e1 * _e2), 0f, 1f);\nreturn mix((*_base), unnamed_1.uOverlay[0i].xyz, vec3(_weight));\n}","fn surfaceHeight(_rgb: ptr<function, vec3<f32>>) -> f32 {\nreturn dot((*_rgb), vec3<f32>(0.2126f, 0.7152f, 0.0722f));\n}","fn grainHash(_p: ptr<function, vec3<f32>>) -> f32 {\n(*_p) = fract(((*_p) * 0.1031f));","(*_p) = ((*_p) + vec3(dot((*_p), ((*_p).zyx + vec3(31.32f)))));\nreturn fract((((*_p)[0u] + (*_p)[1u]) * (*_p)[2u]));\n}","fn grain(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _i: vec3<f32>;\nvar _f: vec3<f32>;\nvar _u: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\nvar _param7: vec3<f32>;","_i = floor((*_p));\n_f = fract((*_p));\n_u = ((_f * _f) * (vec3(3f) - (_f * 2f)));\n_param = (_i + vec3<f32>(0f, 0f, 0f));\nlet _e = grainHash((&_param));\n_param1 = (_i + vec3<f32>(1f, 0f, 0f));\nlet _e1 = grainHash((&_param1));\nlet _e2 = _u[0u];\n_param2 = (_i + vec3<f32>(0f, 1f, 0f));\nlet _e3 = grainHash((&_param2));\n_param3 = (_i + vec3<f32>(1f, 1f, 0f));\nlet _e4 = grainHash((&_param3));\nlet _e5 = _u[0u];","let _e6 = _u[1u];\n_param4 = (_i + vec3<f32>(0f, 0f, 1f));\nlet _e7 = grainHash((&_param4));\n_param5 = (_i + vec3<f32>(1f, 0f, 1f));\nlet _e8 = grainHash((&_param5));\nlet _e9 = _u[0u];","_param6 = (_i + vec3<f32>(0f, 1f, 1f));\nlet _e10 = grainHash((&_param6));\n_param7 = (_i + vec3<f32>(1f, 1f, 1f));\nlet _e11 = grainHash((&_param7));","return mix(mix(mix(_e, _e1, _e2), mix(_e3, _e4, _e5), _e6), mix(mix(_e7, _e8, _e9), mix(_e10, _e11, _u[0u]), _u[1u]), _u[2u]);\n}","fn detailRegion(_uv: ptr<function, vec2<f32>>) -> i32 {\nvar _last: i32;\nvar _size: vec2<i32>;\nvar _texel: vec2<i32>;\nvar _region: i32;\n_last = (i32((unnamed_1.uDetail[0i][0u])) - 1i);\nif ((unnamed_1.uDetail[0i][1u]) < 0f) {\nreturn 0i;\n}\n_size = vec2<i32>(textureDimensions(uOrmMap_t, 0i)).xy;\n_texel = clamp(vec2<i32>(floor((fract((*_uv)) * vec2<f32>(_size)))), vec2<i32>(0i, 0i), (_size - vec2(1i)));\nlet _e = _texel;\nlet _e1 = vec3<i32>(_e.x, _e.y, i32((unnamed_1.uDetail[0i][1u])));\n_region = i32(((textureLoad(uOrmMap_t, vec2<i32>(_e1.x, _e1.y), i32(_e1.z), 0i).x * 255f) + 0.5f));\nreturn clamp(_region, 0i, _last);\n}","fn surfaceDetail(_n: ptr<function, vec3<f32>>, _occlusion: ptr<function, f32>, _uv: ptr<function, vec2<f32>>) {\nvar _frame: mat3x3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec2<f32>;","var _param3: vec4<f32>;\nvar _param4: i32;\nvar _dx: vec2<f32>;\nvar _dy: vec2<f32>;\nvar _region: i32;\nvar _param5: vec2<f32>;\nvar _picks: vec4<f32>;\nvar _place: vec4<f32>;\nvar _at: vec2<f32>;","var _gx: vec2<f32>;\nvar _gy: vec2<f32>;\nvar _d: vec3<f32>;","var _local: f32;\nvar _held: f32;\n_param = (*_n);\n_param1 = vWorldPos_1;\n_param2 = (*_uv);\n_param3 = vTangent_1;\n_param4 = vHasTangents_1;\nlet _e = tangentFrame((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\n_frame = _e;\n_dx = dpdx((*_uv));\n_dy = dpdy((*_uv));\n_param5 = (*_uv);\nlet _e1 = detailRegion((&_param5));\n_region = _e1;\n_picks = (unnamed_1.uDetail[(1i + (_region * 2i))]);\n_place = (unnamed_1.uDetail[(2i + (_region * 2i))]);\n_at = (((*_uv) * _place.xy) + _place.zw);\n_gx = (_dx * _place.xy);","_gy = (_dy * _place.xy);\nlet _e2 = _at;\nlet _e3 = vec3<f32>(_e2.x, _e2.y, _picks[0u]);\n_d = ((textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), _gx, _gy).xyz * 2f) - vec3(1f));\nif (_d[2u] > 0f) {\n_local = _d[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_d.xy, _d.xy))));\n}\n_d[2u] = _local;\nlet _e4 = (_d.xy * _picks[2u]);\n_d = normalize(vec3<f32>(_e4.x, _e4.y, max(_d[2u], 0.0001f)));\n(*_n) = normalize((_frame * _d));\nif (_picks[1u] >= 0f) {\nlet _e5 = _at;\nlet _e6 = vec3<f32>(_e5.x, _e5.y, _picks[1u]);\n_held = textureSampleGrad(uModelMap_t, uModelMap_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z), _gx, _gy).x;\n(*_occlusion) = ((*_occlusion) * mix(1f, _held, _picks[3u]));\n}\nreturn;\n}","fn detailed() -> bool {\nreturn ((unnamed_1.uDetail[0i][0u]) > 0f);\n}","fn overlayWrinkle(_mapped: ptr<function, vec3<f32>>, _unmapped: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _tbn: mat3x3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec2<f32>;","var _param3: vec4<f32>;\nvar _param4: i32;\nvar _a: vec3<f32>;\nvar _param5: vec4<f32>;\nvar _param6: vec2<f32>;\nvar _b: vec3<f32>;\nvar _param7: vec4<f32>;\nvar _param8: vec2<f32>;\nvar _weight: f32;\nvar _wrinkle: vec3<f32>;\nvar _param9: vec4<f32>;\nvar _param10: vec2<f32>;\nvar _local: f32;\nvar _phi: bool;\nlet _e = ((unnamed_1.uOverlay[10i][0u]) <= 0f);\n_phi = _e;\nif !(_e) {\nlet _e1 = overlayImagesBound();\n_phi = !(_e1);\n}\nif _phi {\nreturn (*_mapped);\n}\n_param = (*_unmapped);\n_param1 = vWorldPos_1;\n_param2 = vUv_1.xy;\n_param3 = vTangent_1;\n_param4 = vHasTangents_1;\nlet _e2 = tangentFrame((&_param), (&_param1), (&_param2), (&_param3), (&_param4));\n_tbn = _e2;\n_param5 = unnamed_1.uOverlay[11i];\n_param6 = (*_uv);","let _e3 = overlayImage((&_param5), (&_param6));","_a = _e3.xyz;\n_param7 = unnamed_1.uOverlay[12i];\n_param8 = (*_uv);\nlet _e4 = overlayImage((&_param7), (&_param8));\n_b = _e4.xyz;\nlet _e5 = unnamed_1.uOverlay[14i].xy;\n_weight = clamp((dot(_a, unnamed_1.uOverlay[13i].xyz) + dot(_b, vec3<f32>((unnamed_1.uOverlay[13i][3u]), _e5.x, _e5.y))), 0f, 1f);\n_param9 = unnamed_1.uOverlay[10i];\n_param10 = (*_uv);\nlet _e6 = overlayImage((&_param9), (&_param10));\n_wrinkle = ((_e6.xyz * 2f) - vec3(1f));\nif (_wrinkle[2u] > 0f) {\n_local = _wrinkle[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_wrinkle.xy, _wrinkle.xy))));\n}\n_wrinkle[2u] = _local;\nreturn normalize(mix((*_mapped), normalize((_tbn * _wrinkle)), vec3(_weight)));\n}","fn layerStrengthen(_i: ptr<function, i32>, _texel: ptr<function, vec3<f32>>) -> vec3<f32> {","let _e = ((*_texel).xy * (unnamed_1.uLayerLooks[(2i + ((*_i) * 2i))][3u]));\nreturn normalize(vec3<f32>(_e.x, _e.y, max((*_texel)[2u], 0.0001f)));","return (*_texel);","fn layerNormalTexel(_at: ptr<function, vec3<f32>>) -> vec3<f32> {","var _t: vec3<f32>;\nvar _local: f32;\nlet _e = (*_at);\n_t = ((textureSample(uNormalMap_t, uNormalMap_s, vec2<f32>(_e.x, _e.y), i32(_e.z)).xyz * 2f) - vec3(1f));\nif (_t[2u] > 0f) {\n_local = _t[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_t.xy, _t.xy))));\n}\n_t[2u] = _local;\nreturn _t;\n}","fn layeredTexel() -> vec3<f32> {\nvar _sum: vec3<f32>;\nvar _i: i32;\nvar _param: i32;\nvar _param1: vec3<f32>;\nvar _param2: i32;\nvar _param3: vec3<f32>;\nvar _param4: i32;\nvar _len: f32;","var _local: vec3<f32>;\n_sum = vec3<f32>(0f, 0f, 0f);\n_i = 0i;\nloop {\nif (_i < 5i) {\nif (f32(_i) >= (unnamed_1.uLayers[1i][1u])) {\nbreak;\n}\n_param = _i;\nlet _e = layerAt((&_param));\n_param1 = _e;\nlet _e1 = layerNormalTexel((&_param1));\n_param2 = _i;\n_param3 = _e1;\nlet _e2 = layerStrengthen((&_param2), (&_param3));\n_param4 = _i;\nlet _e3 = layerShare((&_param4));\n_sum = (_sum + (_e2 * _e3));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_len = length(_sum);\nif (_len > 0.00001f) {\n_local = (_sum / vec3(_len));\n} else {\n_local = vec3<f32>(0f, 0f, 1f);\n}\nreturn _local;\n}","fn layerExtras() -> f32 {","return (unnamed_1.uLayerLooks[1i][1u]);","return (unnamed_1.uLayers[1i][1u]);\n}","fn layeredMeshTexel() -> vec3<f32> {\nvar _param: vec3<f32>;\nlet _e = vUv_1.xy;\nlet _e1 = layerExtras();\n_param = vec3<f32>(_e.x, _e.y, _e1);","let _e2 = layerNormalTexel((&_param));\nreturn _e2;\n}","fn layeredMeshNormal() -> bool {","return ((unnamed_1.uLayers[2i][1u]) > 0.5f);\n}","fn triplanarTexel(_at: ptr<function, vec2<f32>>, _layer: ptr<function, f32>) -> vec3<f32> {\nvar _t: vec3<f32>;\nvar _local: f32;\nlet _e = (*_at);\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_t = ((textureSample(uNormalMap_t, uNormalMap_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z)).xyz * 2f) - vec3(1f));\nif (_t[2u] > 0f) {\n_local = _t[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_t.xy, _t.xy))));\n}\n_t[2u] = _local;\nreturn _t;\n}","fn triplanarNormal(_n: ptr<function, vec3<f32>>, _layer: ptr<function, f32>) -> vec3<f32> {\nvar _w: vec3<f32>;\nvar _p: vec3<f32>;\nvar _tx: vec3<f32>;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _ty: vec3<f32>;\nvar _param2: vec2<f32>;","var _param3: f32;\nvar _tz: vec3<f32>;","var _param4: vec2<f32>;\nvar _param5: f32;\nvar _blended: vec3<f32>;\nlet _e = triplanarWeights();\n_w = _e;\n_p = (vWorldPos_1 * unnamed_1.uWorldUv[1u]);\n_param = _p.zy;\n_param1 = (*_layer);\nlet _e1 = triplanarTexel((&_param), (&_param1));\n_tx = _e1;\n_param2 = _p.xz;\n_param3 = (*_layer);\nlet _e2 = triplanarTexel((&_param2), (&_param3));\n_ty = _e2;\n_param4 = _p.xy;\n_param5 = (*_layer);\nlet _e3 = triplanarTexel((&_param4), (&_param5));\n_tz = _e3;\nlet _e4 = (_tx.xy + (*_n).zy);\n_tx = vec3<f32>(_e4.x, _e4.y, (abs(_tx[2u]) * (*_n)[0u]));\nlet _e5 = (_ty.xy + (*_n).xz);\n_ty = vec3<f32>(_e5.x, _e5.y, (abs(_ty[2u]) * (*_n)[1u]));\nlet _e6 = (_tz.xy + (*_n).xy);\n_tz = vec3<f32>(_e6.x, _e6.y, (abs(_tz[2u]) * (*_n)[2u]));\n_blended = normalize((((_tx.zyx * _w[0u]) + (_ty.xzy * _w[1u])) + (_tz * _w[2u])));\nreturn normalize(mix((*_n), _blended, vec3(unnamed_1.uNormalStrength)));\n}","fn normalMapped(_n: ptr<function, vec3<f32>>, _at: ptr<function, vec3<f32>>, _frameAt: ptr<function, vec2<f32>>, _hasTangents: ptr<function, i32>) -> vec3<f32> {","var _param: vec3<f32>;\nvar _param1: f32;","var _under: vec3<f32>;\nvar _meshFrame: mat3x3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec2<f32>;\nvar _param5: vec4<f32>;\nvar _param6: i32;\nvar _layeredFrame: mat3x3<f32>;\nvar _param7: vec3<f32>;","var _param8: vec3<f32>;\nvar _param9: vec2<f32>;\nvar _param10: vec4<f32>;\nvar _param11: i32;","var _mapped: vec3<f32>;\nvar _local: f32;\nvar _tbn: mat3x3<f32>;\nvar _param12: vec3<f32>;\nvar _param13: vec3<f32>;\nvar _param14: vec2<f32>;\nvar _param15: vec4<f32>;\nvar _param16: i32;\nvar _phi: bool;\nvar _phi1: bool;\n_phi = WORLD_UVS;","let _e = triplanar();","_phi = _e;","if _phi {\n_param = (*_n);\n_param1 = (*_at)[2u];\nlet _e1 = triplanarNormal((&_param), (&_param1));\nreturn _e1;\n}","_phi1 = LAYERED;","let _e2 = layered();\n_phi1 = _e2;","if _phi1 {\n_under = (*_n);\nlet _e3 = layeredMeshNormal();\nif _e3 {\n_param2 = (*_n);\n_param3 = vWorldPos_1;\n_param4 = vUv_1.xy;\n_param5 = vTangent_1;\n_param6 = vHasTangents_1;\nlet _e4 = tangentFrame((&_param2), (&_param3), (&_param4), (&_param5), (&_param6));\n_meshFrame = _e4;\nlet _e5 = _meshFrame;\nlet _e6 = layeredMeshTexel();\n_under = normalize((_e5 * _e6));\n}\n_param7 = _under;\n_param8 = vWorldPos_1;\n_param9 = (*_frameAt);\n_param10 = vTangent_1;\n_param11 = (*_hasTangents);\nlet _e7 = tangentFrame((&_param7), (&_param8), (&_param9), (&_param10), (&_param11));\n_layeredFrame = _e7;\nlet _e8 = (*_n);\nlet _e9 = _layeredFrame;\nlet _e10 = layeredTexel();\nreturn normalize(mix(_e8, normalize((_e9 * _e10)), vec3(unnamed_1.uNormalStrength)));\n}","let _e11 = (*_at);\n_mapped = ((textureSample(uNormalMap_t, uNormalMap_s, vec2<f32>(_e11.x, _e11.y), i32(_e11.z)).xyz * 2f) - vec3(1f));\nif (_mapped[2u] > 0f) {\n_local = _mapped[2u];\n} else {\n_local = sqrt(max(0f, (1f - dot(_mapped.xy, _mapped.xy))));\n}\n_mapped[2u] = _local;","_param12 = (*_n);\n_param13 = vWorldPos_1;\n_param14 = (*_frameAt);\n_param15 = vTangent_1;\n_param16 = (*_hasTangents);\nlet _e12 = tangentFrame((&_param12), (&_param13), (&_param14), (&_param15), (&_param16));\n_tbn = _e12;\nreturn normalize(mix((*_n), normalize((_tbn * _mapped)), vec3(unnamed_1.uNormalStrength)));\n}","fn fxWindows(_at: ptr<function, vec3<f32>>, _dx: ptr<function, vec2<f32>>, _dy: ptr<function, vec2<f32>>, _mask: ptr<function, f32>) -> vec4<f32> {\nvar _glass: f32;\nvar _local: f32;\nvar _g: vec2<f32>;\nvar _local1: vec2<f32>;\nvar _share: f32;\nvar _lit: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _local2: f32;\nvar _own: bool;\nvar _glow: vec3<f32>;\nvar _local3: vec3<f32>;\nvar _tangentLength: f32;\nvar _t: vec3<f32>;\nvar _v: vec3<f32>;\nvar _d: vec3<f32>;","var _across: vec2<f32>;","var _travel: f32;\nvar _depth: f32;\nvar _picture: vec2<f32>;\nvar _local4: vec3<f32>;\nif (fx0_[2u] > 0f) {\n_local = (1f - (*_mask));","} else {\n_local = 1f;\n}\n_glass = _local;","_g = ((*_at).xy * fx0_.xy);","_local1 = fract(_g);\n_share = (floor(((max(unnamed_2.uSurfaceScene[2u], unnamed_2.uSurfaceScene[3u]) * 10f) + 0.5f)) / 10f);\n_param = floor(_g);\n_param1 = fx0_[3u];\nlet _e = fxHash((&_param), (&_param1));\nlet _e1 = _share;\nif (fx1_[0u] > 0f) {\n_local2 = fx1_[2u];\n} else {\n_local2 = 1f;\n}\n_lit = select(0f, 1f, (_e < (_e1 * _local2)));\nfxRoom = fx2_.xyz;\n_own = (vEmissiveColor_1[0u] >= 0f);\nif _own {\n_local3 = vEmissiveColor_1;","} else {\n_local3 = fx2_.xyz;\n}\n_glow = _local3;\n_tangentLength = length(vTangent_1.xyz);\nif ((fx1_[0u] > 0f) && (_tangentLength > 0.0001f)) {","_t = (vTangent_1.xyz / vec3(_tangentLength));","_v = normalize((vWorldPos_1 - unnamed_2.uCameraPos));\n_d = vec3<f32>(dot(_v, _t), (dot(_v, cross(fxNormal, _t)) * sign((vTangent_1[3u] + 0.5f))), (min(dot(_v, fxNormal), -0.001f) / max(fx1_[1u], 0.05f)));\n_across = ((step(vec2(0f), _d.xy) - _local1) / (sign((_d.xy + vec2(0.000000001f))) * max(abs(_d.xy), vec2(0.00001f))));\n_travel = min(min(_across[0u], _across[1u]), (-1f / _d[2u]));\n_depth = min((-(_d[2u]) * _travel), 1f);\n_picture = (vec2(0.5f) + (((_local1 + (_d.xy * _travel)) - vec2(0.5f)) / vec2((1f + _depth))));\nlet _e2 = _picture;\nlet _e3 = vec3<f32>(_e2.x, _e2.y, (fx1_[0u] - 1f));\nfxRoom = textureSampleGrad(uAlbedo_t, uAlbedo_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), (((*_dx) * fx0_.xy) * 0.5f), (((*_dy) * fx0_.xy) * 0.5f)).xyz;\nif _own {\n_local4 = (fxRoom * vEmissiveColor_1);\n} else {\n_local4 = fxRoom;\n}\n_glow = _local4;\n}\nlet _e4 = (_glow * ((_lit * fx1_[3u]) * _glass));\nreturn vec4<f32>(_e4.x, _e4.y, _e4.z, _glass);","fn fxNoise(_p: ptr<function, vec2<f32>>) -> f32 {\nvar _i: vec2<f32>;","var _u: vec2<f32>;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _param2: vec2<f32>;","var _param3: f32;\nvar _param4: vec2<f32>;\nvar _param5: f32;\nvar _param6: vec2<f32>;\nvar _param7: f32;\n_i = floor((*_p));\n_u = smoothstep(vec2(0f), vec2(1f), fract((*_p)));\n_param = _i;\n_param1 = 0f;\nlet _e = fxHash((&_param), (&_param1));\n_param2 = (_i + vec2<f32>(1f, 0f));\n_param3 = 0f;\nlet _e1 = fxHash((&_param2), (&_param3));\nlet _e2 = _u[0u];\n_param4 = (_i + vec2<f32>(0f, 1f));\n_param5 = 0f;\nlet _e3 = fxHash((&_param4), (&_param5));\n_param6 = (_i + vec2<f32>(1f, 1f));\n_param7 = 0f;\nlet _e4 = fxHash((&_param6), (&_param7));\nreturn mix(mix(_e, _e1, _e2), mix(_e3, _e4, _u[0u]), _u[1u]);\n}","fn fxWeather(_world: ptr<function, vec3<f32>>, _albedo: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>) -> vec4<f32> {\nvar _fade: f32;\nvar _local: f32;\nvar _blotch: f32;\nvar _param: vec2<f32>;\nvar _dust: f32;\nvar _grime: f32;\nvar _streak: f32;\nvar _param1: vec2<f32>;\nvar _wet: f32;\nif (fx3_[3u] > 0f) {","_local = (1f - smoothstep((fx3_[3u] * 0.5f), fx3_[3u], fxDistance));\n} else {\n_local = 1f;\n}\n_fade = _local;\nif (((fx3_[0u] + fx3_[1u]) + fx3_[2u]) > 0f) {\n_param = (((*_world).xz * 0.35f) + vec2(((*_world)[1u] * 0.2f)));\nlet _e = fxNoise((&_param));\n_blotch = _e;\n_dust = (((fx3_[0u] * smoothstep(0.35f, 0.9f, fxNormal[1u])) * (0.5f + (0.5f * _blotch))) * _fade);\n_grime = ((fx3_[1u] * ((0.55f - (0.55f * smoothstep(0f, 2.5f, (*_world)[1u]))) + (0.45f * _blotch))) * _fade);\nlet _e1 = fx3_[2u];\nlet _e2 = fxNormal[1u];\n_param1 = vec2<f32>((((*_world)[0u] + (*_world)[2u]) * 2.5f), ((*_world)[1u] * 0.15f));\nlet _e3 = fxNoise((&_param1));\n_streak = (((_e1 * (1f - abs(_e2))) * _e3) * _fade);\n(*_albedo) = (mix((*_albedo), vec3<f32>(0.56f, 0.53f, 0.48f), vec3((_dust * 0.6f))) * ((1f - (0.5f * _grime)) - (0.35f * _streak)));\n(*_roughness) = mix((*_roughness), 1f, clamp((0.5f * (_dust + _grime)), 0f, 1f));","}\n_wet = ((unnamed_2.uSurfaceScene[1u] * (1f - fx2_[3u])) * mix(0.35f, 1f, smoothstep(0.2f, 0.8f, fxNormal[1u])));\nlet _e4 = ((*_albedo) * (1f - (0.45f * _wet)));\nreturn vec4<f32>(_e4.x, _e4.y, _e4.z, mix((*_roughness), 0.08f, _wet));\n}","fn triplanarOrm(_layer: ptr<function, f32>) -> vec3<f32> {\nvar _w: vec3<f32>;\nvar _p: vec3<f32>;\nlet _e = triplanarWeights();\n_w = _e;\n_p = (vWorldPos_1 * unnamed_1.uWorldUv[1u]);\nlet _e1 = _p.zy;\nlet _e2 = vec3<f32>(_e1.x, _e1.y, (*_layer));\nlet _e3 = _p.xz;\nlet _e4 = vec3<f32>(_e3.x, _e3.y, (*_layer));\nlet _e5 = _p.xy;\nlet _e6 = vec3<f32>(_e5.x, _e5.y, (*_layer));\nreturn (((textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z)).xyz * _w[0u]) + (textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z)).xyz * _w[1u])) + (textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z)).xyz * _w[2u]));\n}","fn layerRanges(_i: ptr<function, i32>, _roughMetal: ptr<function, vec2<f32>>) -> vec2<f32> {","var _range: vec4<f32>;","_range = (unnamed_1.uLayerLooks[(3i + ((*_i) * 2i))]);\nreturn vec2<f32>(mix(_range[0u], _range[1u], (*_roughMetal)[0u]), mix(_range[2u], _range[3u], (*_roughMetal)[1u]));","return (*_roughMetal);\n}","fn layeredOrm() -> vec3<f32> {","var _sum: vec3<f32>;\nvar _i: i32;\nvar _t: vec3<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: vec2<f32>;","var _param3: i32;\n_sum = vec3<f32>(0f, 0f, 0f);\n_i = 0i;\nloop {\nif (_i < 5i) {\nif (f32(_i) >= (unnamed_1.uLayers[1i][1u])) {\nbreak;\n}\n_param = _i;\nlet _e = layerAt((&_param));\n_t = textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e.x, _e.y), i32(_e.z)).xyz;","_param1 = _i;","_param2 = _t.yz;\nlet _e1 = layerRanges((&_param1), (&_param2));","_t = vec3<f32>(_t.x, _e1.x, _e1.y);\nlet _e2 = _t;\n_param3 = _i;\nlet _e3 = layerShare((&_param3));\n_sum = (_sum + (_e2 * _e3));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn _sum;\n}","fn ormTexel(_at: ptr<function, vec3<f32>>) -> vec3<f32> {","var _phi: bool;\nvar _phi1: bool;\n_phi = LAYERED;","let _e = layered();\n_phi = _e;","if _phi {\nlet _e1 = layeredOrm();\nreturn _e1;\n}","_phi1 = WORLD_UVS;","let _e2 = triplanar();\n_phi1 = _e2;","if _phi1 {\n_param = (*_at)[2u];\nlet _e3 = triplanarOrm((&_param));\nreturn _e3;\n}","let _e4 = (*_at);\nreturn textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z)).xyz;\n}","fn layeredColor(_color: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn select((*_color), vec3<f32>(1f, 1f, 1f), vec3(((unnamed_1.uLayers[1i][3u]) > 1.5f)));\n}","fn cutoutKeeps(_share: ptr<function, f32>, _pixel: ptr<function, vec2<f32>>, _frame: ptr<function, f32>) -> bool {\nvar _p: vec2<f32>;\nvar _noise: f32;\n_p = ((*_pixel) + vec2((5.588238f * (*_frame))));\n_noise = fract((52.982918f * fract(dot(_p, vec2<f32>(0.06711056f, 0.00583715f)))));\nreturn ((*_share) > _noise);\n}","fn cutoutShare(_alpha: ptr<function, f32>, _cutoff: ptr<function, f32>) -> f32 {\nvar _band: f32;\n_band = max((2f * min((*_cutoff), (1f - (*_cutoff)))), 0.0001f);\nreturn clamp(((((*_alpha) - (*_cutoff)) / _band) + 0.5f), 0f, 1f);\n}","fn cutoutAlpha(_alpha: ptr<function, f32>, _texels: ptr<function, vec2<f32>>) -> f32 {\nvar _dx: vec2<f32>;\nvar _dy: vec2<f32>;\nvar _level: f32;\n_dx = dpdx((*_texels));\n_dy = dpdy((*_texels));\n_level = max(0f, (0.5f * log2(max(dot(_dx, _dx), dot(_dy, _dy)))));\nreturn ((*_alpha) * (1f + (_level * 0.25f)));\n}","fn triplanarAlbedo(_layer: ptr<function, f32>) -> vec4<f32> {\nvar _w: vec3<f32>;\nvar _p: vec3<f32>;\nlet _e = triplanarWeights();\n_w = _e;\n_p = (vWorldPos_1 * unnamed_1.uWorldUv[1u]);\nlet _e1 = _p.zy;\nlet _e2 = vec3<f32>(_e1.x, _e1.y, (*_layer));\nlet _e3 = _p.xz;\nlet _e4 = vec3<f32>(_e3.x, _e3.y, (*_layer));\nlet _e5 = _p.xy;\nlet _e6 = vec3<f32>(_e5.x, _e5.y, (*_layer));\nreturn (((textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z)) * _w[0u]) + (textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z)) * _w[1u])) + (textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z)) * _w[2u]));\n}","fn layerTint(_i: ptr<function, i32>) -> vec3<f32> {","return (unnamed_1.uLayerLooks[(2i + ((*_i) * 2i))]).xyz;","return vec3<f32>(1f, 1f, 1f);\n}","fn layeredAlbedo() -> vec4<f32> {\nvar _sum: vec4<f32>;\nvar _i: i32;\nvar _t: vec4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;\n_sum = vec4<f32>(0f, 0f, 0f, 0f);\n_i = 0i;\nloop {\nif (_i < 5i) {\nif (f32(_i) >= (unnamed_1.uLayers[1i][1u])) {\nbreak;\n}\n_param = _i;\nlet _e = layerAt((&_param));\n_t = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e.x, _e.y), i32(_e.z));\nlet _e1 = _t;\n_param1 = _i;","let _e2 = layerTint((&_param1));\n_param2 = _i;\nlet _e3 = layerShare((&_param2));\nlet _e4 = (_sum.xyz + ((_e1.xyz * _e2) * _e3));","_sum = vec4<f32>(_e4.x, _e4.y, _e4.z, _sum.w);\nif (_i == 0i) {\n_sum[3u] = _t[3u];\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nlet _e5 = (_sum.xyz * lColorOcclusion);\n_sum = vec4<f32>(_e5.x, _e5.y, _e5.z, _sum.w);","return _sum;\n}","fn albedoTexel(_at: ptr<function, vec3<f32>>) -> vec4<f32> {","if _phi {\nlet _e1 = layeredAlbedo();\nreturn _e1;\n}","if _phi1 {\n_param = (*_at)[2u];\nlet _e3 = triplanarAlbedo((&_param));\nreturn _e3;\n}","let _e4 = (*_at);\nreturn textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z));\n}","fn overlayCuts(_uv: ptr<function, vec2<f32>>) -> bool {\nvar _noise: f32;\nvar _param: vec2<f32>;\nvar _phi: bool;\n_param = (*_uv);\nlet _e = overlayDissolveNoise((&_param));\n_noise = _e;\nif (_noise < 0f) {\nreturn false;\n}\nlet _e1 = (_noise < (unnamed_1.uOverlay[7i][2u]));\n_phi = _e1;\nif !(_e1) {\n_phi = ((unnamed_1.uOverlay[7i][2u]) >= 1f);\n}\nreturn _phi;\n}","fn ditherThreshold() -> f32 {\nvar _p: vec2<u32>;\nvar _a: u32;\nvar _b: u32;\nvar _cell: u32;\n_p = (vec2<u32>(gl_FragCoord_1.xy) & vec2(7u));\n_a = (_p[0u] ^ _p[1u]);\n_b = _p[1u];\n_cell = (((((((_a & 1u) << bitcast<u32>(5i)) | ((_b & 1u) << bitcast<u32>(4i))) | ((_a & 2u) << bitcast<u32>(2i))) | ((_b & 2u) << bitcast<u32>(1i))) | ((_a & 4u) >> bitcast<u32>(1i))) | ((_b & 4u) >> bitcast<u32>(2i)));\nreturn ((f32(_cell) + 0.5f) / 64f);","fn ditherKeeps(_amount: ptr<function, f32>) -> bool {\nvar _threshold: f32;\nvar _local: bool;\nlet _e = ditherThreshold();\n_threshold = _e;\nif ((*_amount) > 0f) {\n_local = (_threshold < (*_amount));\n} else {\n_local = (_threshold >= -((*_amount)));\n}\nreturn _local;\n}","fn eyeRefract(_at: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _n: vec3<f32>;\nvar _axis: vec3<f32>;\nvar _map: vec4<f32>;\nvar _mapped: bool;\nvar _iris: f32;\nvar _local: f32;\nvar _param: vec2<f32>;\nvar _height: f32;\nvar _local1: f32;\nvar _ray: vec3<f32>;\nvar _descent: f32;\nvar _travel: vec3<f32>;\nvar _across: vec3<f32>;\nvar _frame: mat3x3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: vec4<f32>;\nvar _param5: i32;\nvar _perMetre: f32;\nvar _shift: vec2<f32>;\n_n = normalize(vNormal_1);\n_axis = unnamed_1.uModelParams[1i].xyz;\nlet _e = (*_at);\n_map = textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e.x, _e.y), i32(_e.z));\n_mapped = ((unnamed_1.uModelParams[1i][3u]) > 0f);\nif _mapped {\n_local = _map[0u];\n} else {\n_param = (*_at).xy;\nlet _e1 = eyeIrisDisc((&_param));\n_local = _e1;\n}\n_iris = _local;\nlet _e2 = unnamed_1.uModelParams[0i][1u];\nif _mapped {\n_local1 = _map[1u];\n} else {\n_local1 = 1f;\n}\n_height = (_e2 * _local1);\n_ray = refract(-(normalize((unnamed_2.uCameraPos - vWorldPos_1))), _n, (1f / (unnamed_1.uModelParams[0i][2u])));","_descent = max(-(dot(_ray, _axis)), 0.001f);\n_travel = (_ray * (_height / _descent));\n_across = (_travel - (_axis * dot(_travel, _axis)));","_param1 = _n;\n_param2 = vWorldPos_1;\n_param3 = vUv_1.xy;\n_param4 = vTangent_1;\n_param5 = vHasTangents_1;\nlet _e3 = tangentFrame((&_param1), (&_param2), (&_param3), (&_param4), (&_param5));","_frame = _e3;\n_perMetre = (length(fwidth(vUv_1.xy)) / max(length(fwidth(vWorldPos_1)), 0.000000001f));\n_shift = (vec2<f32>(dot(_across, _frame[0]), dot(_across, _frame[1])) * (_perMetre * _iris));\nlet _e4 = ((*_at).xy + _shift);\nreturn vec3<f32>(_e4.x, _e4.y, (*_at)[2u]);\n}","fn modelSurfaceAt(_at: ptr<function, vec3<f32>>) -> vec3<f32> {","_param = (*_at);\nlet _e = eyeRefract((&_param));","return _e;","return (*_at);\n}","fn fxAnimate(_at: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _time: f32;\n_time = unnamed_2.uSurfaceScene[0u];\nlet _e = ((*_at).xy + fract((fx4_.xy * _time)));","(*_at) = vec3<f32>(_e.x, _e.y, (*_at).z);\nif (fx5_[1u] > 0f) {\nlet _e1 = floor((_time * fx5_[2u]));\nlet _e2 = fx5_[1u];\n(*_at)[2u] = ((*_at)[2u] + (_e1 - (floor((_e1 / _e2)) * _e2)));\n}\nreturn (*_at);\n}","fn fxLoad(_layer: ptr<function, i32>) {\nvar _size: vec2<i32>;\nvar _phi: bool;\n_size = vec2<i32>(textureDimensions(uSurfaceEffects_t, 0i));\nlet _e = ((_size[0u] < 6i) || ((*_layer) < 0i));\n_phi = _e;\nif !(_e) {\n_phi = ((*_layer) >= _size[1u]);\n}\nif _phi {\nreturn;\n}\nfx0_ = textureLoad(uSurfaceEffects_t, vec2<i32>(0i, (*_layer)), 0i);\nfx1_ = textureLoad(uSurfaceEffects_t, vec2<i32>(1i, (*_layer)), 0i);\nfx2_ = textureLoad(uSurfaceEffects_t, vec2<i32>(2i, (*_layer)), 0i);\nfx3_ = textureLoad(uSurfaceEffects_t, vec2<i32>(3i, (*_layer)), 0i);\nfx4_ = textureLoad(uSurfaceEffects_t, vec2<i32>(4i, (*_layer)), 0i);\nfx5_ = textureLoad(uSurfaceEffects_t, vec2<i32>(5i, (*_layer)), 0i);\nreturn;\n}","fn fxClear() {","fx0_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx1_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx2_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx3_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx4_ = vec4<f32>(0f, 0f, 0f, 0f);\nfx5_ = vec4<f32>(0f, 0f, 0f, 0f);\nreturn;\n}","fn layerNamedSpecular(_i: ptr<function, i32>) -> f32 {","_param = (48i + (*_i));\nlet _e = layerLook((&_param));\nreturn _e;","return -1f;","fn layeredSpecular(_own: ptr<function, f32>) -> f32 {","var _named: f32;\nvar _unnamed: f32;\nvar _i: i32;\nvar _specular: f32;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;","_named = 0f;\n_unnamed = 0f;\n_i = 0i;\nloop {\nif (_i < 5i) {\nif (f32(_i) >= (unnamed_1.uLayers[1i][1u])) {\nbreak;\n}\n_param = _i;\nlet _e = layerNamedSpecular((&_param));\n_specular = _e;\nif (_specular < 0f) {\n_param1 = _i;","let _e1 = layerShare((&_param1));","_unnamed = (_unnamed + _e1);","} else {\nlet _e2 = _specular;\n_param2 = _i;\nlet _e3 = layerShare((&_param2));\n_named = (_named + (_e2 * _e3));\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (_named + ((*_own) * min(_unnamed, 1f)));","return (*_own);","fn layerPick(_layer: ptr<function, f32>) -> vec4<f32> {","return select(vec4<f32>(0f, 0f, 0f, 0f), vec4<f32>(1f, 1f, 1f, 1f), (vec4((*_layer)) == vec4<f32>(1f, 2f, 3f, 4f)));\n}","fn layerWeights() -> vec4<f32> {\nvar _source: f32;\n_source = (unnamed_1.uLayers[1i][3u]);\nif (_source > 1.5f) {\nlet _e = vColor_1;\nreturn vec4<f32>(_e.x, _e.y, _e.z, 0f);\n}\nif (_source > 0.5f) {\nlet _e1 = vUv_1.xy;\nlet _e2 = layerExtras();\nlet _e3 = vec3<f32>(_e1.x, _e1.y, _e2);\nreturn textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z));\n}\nlet _e4 = vUv_1.xy;\nlet _e5 = vec3<f32>(_e4.x, _e4.y, 0f);\nreturn textureSample(uModelMap_t, uModelMap_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z));\n}","fn layerOcclusionRange() -> vec2<f32> {","return unnamed_1.uLayerLooks[14i].zw;","return vec2<f32>(0f, 1f);\n}","fn layerOcclusionStrengths() -> vec2<f32> {","return unnamed_1.uLayerLooks[1i].zw;","return vec2<f32>(0f, 0f);\n}","fn layeredBegin() {","var _strength: vec2<f32>;\nvar _at: f32;\nvar _range: vec2<f32>;\nvar _bare: f32;\nvar _m: vec4<f32>;\nvar _at1: f32;\nvar _added: f32;\nvar _param: f32;\nvar _up: f32;\nvar _facing: f32;\nvar _param1: f32;\nvar _n: f32;\nvar _taken: f32;","var _keep: f32;","var _phi: bool;\nlColorOcclusion = 1f;\nlAmbientOcclusion = 1f;\nlet _e = layerOcclusionStrengths();\n_strength = _e;\nlet _e1 = (_strength[0u] > 0f);\n_phi = _e1;\nif !(_e1) {\n_phi = (_strength[1u] > 0f);\n}\nif _phi {\nlet _e2 = layerExtras();\n_at = ((_e2 + select(0f, 1f, (abs(((unnamed_1.uLayers[1i][3u]) - 1f)) < 0.5f))) + select(0f, 1f, ((unnamed_1.uLayers[2i][2u]) > 0.5f)));\nlet _e3 = layerOcclusionRange();\n_range = _e3;\nlet _e4 = vUv_1.xy;\nlet _e5 = vec3<f32>(_e4.x, _e4.y, _at);\n_bare = (1f - mix(_range[0u], _range[1u], textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z)).x));\nlColorOcclusion = max(0f, (1f - (_strength[0u] * _bare)));","lAmbientOcclusion = (1f - (_strength[1u] * _bare));\n}\nlet _e6 = layerWeights();\n_m = _e6;\nif ((unnamed_1.uLayers[2i][2u]) > 0.5f) {\nlet _e7 = layerExtras();\n_at1 = (_e7 + select(0f, 1f, (abs(((unnamed_1.uLayers[1i][3u]) - 1f)) < 0.5f)));\nlet _e8 = layerPlace();\nlet _e9 = (_e8 * (unnamed_1.uLayers[2i][3u]));\nlet _e10 = vec3<f32>(_e9.x, _e9.y, _at1);\n_added = (textureSample(uOrmMap_t, uOrmMap_s, vec2<f32>(_e10.x, _e10.y), i32(_e10.z)).x * (unnamed_1.uLayers[3i][0u]));\nlet _e11 = _m;\nlet _e12 = _m;\nlet _e13 = _added;\n_param = (unnamed_1.uLayers[2i][2u]);\nlet _e14 = layerPick((&_param));\n_m = mix(_e11, clamp((_e12 + vec4(_e13)), vec4(0f), vec4(1f)), _e14);\n}\nif ((unnamed_1.uLayers[3i][1u]) > 0.5f) {\n_up = ((normalize(vNormal_1).y * 0.5f) + 0.5f);","_facing = clamp(((unnamed_1.uLayers[3i][2u]) + ((unnamed_1.uLayers[3i][3u]) * _up)), 0f, 1f);\nlet _e15 = _m;\nlet _e16 = _facing;\n_param1 = (unnamed_1.uLayers[3i][1u]);\nlet _e17 = layerPick((&_param1));\n_m = mix(_e15, vec4(_e16), _e17);\n}\n_n = (unnamed_1.uLayers[1i][1u]);\n_m = (_m * vec4<f32>(select(0f, 1f, (_n > 1.5f)), select(0f, 1f, (_n > 2.5f)), select(0f, 1f, (_n > 3.5f)), select(0f, 1f, (_n > 4.5f))));\nif ((unnamed_1.uLayers[2i][0u]) > 0.5f) {\n_taken = min((((_m[0u] + _m[1u]) + _m[2u]) + _m[3u]), 1f);\nlShare = (_m * _taken);\nlShareBase = (1f - _taken);\nreturn;\n}\n_keep = 1f;\nlShare[3u] = (_m[3u] * _keep);\n_keep = (_keep * (1f - _m[3u]));\nlShare[2u] = (_m[2u] * _keep);\n_keep = (_keep * (1f - _m[2u]));\nlShare[1u] = (_m[1u] * _keep);\n_keep = (_keep * (1f - _m[1u]));\nlShare[0u] = (_m[0u] * _keep);\n_keep = (_keep * (1f - _m[0u]));\nlShareBase = _keep;\nreturn;\n}","fn projectSurface(_at: ptr<function, vec3<f32>>, _frameAt: ptr<function, vec2<f32>>, _frameTangents: ptr<function, i32>) {\nvar _phi: bool;\n_phi = WORLD_UVS;","if _phi {\nlet _e1 = planarAt();\n(*_at) = vec3<f32>(_e1.x, _e1.y, (*_at).z);\n(*_frameAt) = (*_at).xy;\n(*_frameTangents) = 0i;\n}","fn main_1() {\nvar _surfaceAt: vec3<f32>;\nvar _frameAt: vec2<f32>;\nvar _frameTangents: i32;\nvar _param: vec3<f32>;\nvar _param1: vec2<f32>;\nvar _param2: i32;","var _param3: f32;","var _param4: i32;\nvar _param5: vec3<f32>;","var _param6: vec3<f32>;\nvar _fxDx: vec2<f32>;\nvar _fxDy: vec2<f32>;\nvar _param7: f32;","var _param8: vec2<f32>;","var _albedo: vec3<f32>;\nvar _coverage: f32;\nvar _texel: vec4<f32>;\nvar _param9: vec3<f32>;\nvar _kept: f32;\nvar _tested: f32;\nvar _param10: f32;\nvar _param11: vec2<f32>;","var _share: f32;\nvar _param12: f32;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: vec2<f32>;\nvar _param16: f32;","var _param17: vec3<f32>;","var _ormOcclusion: f32;\nvar _ormRoughness: f32;\nvar _metal: f32;","var _t: vec3<f32>;\nvar _param18: vec3<f32>;","var _weathered: vec4<f32>;\nvar _param19: vec3<f32>;\nvar _param20: vec3<f32>;\nvar _param21: f32;\nvar _windowGlow: vec3<f32>;\nvar _window: vec4<f32>;\nvar _param22: vec3<f32>;\nvar _param23: vec2<f32>;\nvar _param24: vec2<f32>;","var _param25: f32;\nvar _lit: vec3<f32>;\nvar _reflectedProbe: vec3<f32>;","var _reflectedTint: vec3<f32>;\nvar _reflectedRoughness: f32;\nvar _diffuseAlone: vec3<f32>;\nvar _glassGlow: vec3<f32>;\nvar _glassTransmission: f32;\nvar _glassFrost: f32;\nvar _thin: f32;\nvar _local: f32;\nvar _seesBehind: bool;\nvar _shadingNormal: vec3<f32>;\nvar _n: vec3<f32>;\nvar _backFace: bool;","var _unmapped: vec3<f32>;\nvar _param26: vec3<f32>;\nvar _param27: vec3<f32>;\nvar _param28: vec2<f32>;","var _param29: i32;","var _param30: vec3<f32>;\nvar _param31: vec3<f32>;\nvar _param32: vec2<f32>;","var _param33: vec3<f32>;\nvar _param34: f32;\nvar _param35: vec2<f32>;","var _reliefAmount: f32;\nvar _surfaceRoughness: f32;\nvar _reliefPixel: vec3<f32>;\nvar _reliefFootprint: f32;\nvar _reliefResolved: f32;","var _at: vec3<f32>;\nvar _here: f32;\nvar _param36: vec3<f32>;\nvar _dx: f32;\nvar _param37: vec3<f32>;\nvar _dy: f32;\nvar _param38: vec3<f32>;\nvar _dz: f32;\nvar _param39: vec3<f32>;\nvar _slope: vec3<f32>;\nvar _duvdx: vec2<f32>;\nvar _duvdy: vec2<f32>;\nvar _reliefPerStep: f32;\nvar _dHdx: f32;\nvar _param40: vec3<f32>;\nvar _param41: vec3<f32>;\nvar _dHdy: f32;\nvar _param42: vec3<f32>;\nvar _param43: vec3<f32>;\nvar _dpdx_: vec3<f32>;\nvar _dpdy_: vec3<f32>;","var _acrossV: vec3<f32>;\nvar _acrossU: vec3<f32>;\nvar _det: f32;\nvar _slope1: vec3<f32>;\nvar _lean: f32;\nvar _limit: f32;","var _param44: vec3<f32>;\nvar _param45: vec2<f32>;\nvar _param46: vec3<f32>;","var _param47: vec3<f32>;\nvar _param48: vec3<f32>;\nvar _param49: vec2<f32>;","var _modelled: bool;\nvar _modelledBehind: bool;\nvar _param50: vec3<f32>;","var _param51: vec3<f32>;\nvar _param52: f32;\nvar _param53: f32;\nvar _param54: vec3<f32>;","var _glowBase: vec3<f32>;","var _param55: vec3<f32>;\nvar _param56: vec3<f32>;\nvar _param57: vec3<f32>;","var _sunDot: f32;","var _ndl: f32;\nvar _surfaceN: vec3<f32>;\nvar _surfaceNdl: f32;\nvar _sunShade: f32;\nvar _sunGlass: vec3<f32>;\nvar _sunColor: vec3<f32>;\nvar _sunFacing: f32;\nvar _direct: f32;\nvar _ambient: vec3<f32>;\nvar _param58: vec3<f32>;\nvar _sunModelSpecular: vec3<f32>;\nvar _param59: vec3<f32>;\nvar _param60: f32;\nvar _param61: f32;\nvar _sunModelFacing: f32;\nvar _param62: vec3<f32>;\nvar _param63: f32;\nvar _param64: vec3<f32>;\nvar _param65: vec3<f32>;\nvar _param66: f32;\nvar _halfway: vec3<f32>;\nvar _specColor: vec3<f32>;\nvar _sunVoH: f32;\nvar _sunSpec: vec3<f32>;\nvar _param67: vec3<f32>;\nvar _param68: f32;\nvar _param69: f32;\nvar _sunNdh: f32;\nvar _sunLobe: f32;\nvar _local1: f32;\nvar _param70: f32;\nvar _param71: f32;\nvar _param72: f32;\nvar _param73: f32;","var _param74: f32;\nvar _param75: f32;\nvar _param76: f32;\nvar _param77: f32;\nvar _sunHighlight: vec3<f32>;","var _grainMix: f32;\nvar _param78: vec3<f32>;\nvar _param79: vec3<f32>;\nvar _toEye: vec3<f32>;\nvar _mirrored: vec3<f32>;","var _local2: vec3<f32>;\nvar _param80: vec3<f32>;\nvar _environment: vec3<f32>;\nvar _span: f32;\nvar _rough: f32;\nvar _facing: f32;\nvar _f0_: f32;\nvar _fresnel: f32;","var _reflectAmount: f32;\nvar _ndv: f32;\nvar _weight: f32;\nvar _param81: f32;\nvar _param82: vec3<f32>;\nvar _param83: vec3<f32>;\nvar _param84: vec3<f32>;\nvar _param85: vec3<f32>;\nvar _param86: vec3<f32>;\nvar _param87: f32;","var _param88: vec3<f32>;\nvar _param89: vec3<f32>;\nvar _param90: f32;\nvar _param91: f32;\nvar _param92: f32;","var _lightShade: f32;\nvar _lampOpen: vec3<f32>;","var _lampShadowed: vec3<f32>;\nvar _driftShare: f32;","var _param93: vec3<f32>;","var _clusterBaseTexel: i32;\nvar _clusterLights: i32;\nvar _clusteredArm: bool;","var _clusterView: vec3<f32>;\nvar _clusterDepth: f32;\nvar _clusterHalfH: f32;","var _clusterHalfW: f32;\nvar _clusterTileX: i32;\nvar _clusterTileY: i32;\nvar _clusterSlice: i32;\nvar _param94: i32;","var _fixtureSize: vec2<f32>;\nvar _fixtureProfiles: bool;\nvar _fixtureShapes: bool;\nvar _slot: i32;\nvar _lightChannels: f32;\nvar _lightExponent: f32;","var _areaDoors: vec2<f32>;\nvar _clusteredArea: bool;\nvar _areaTwoSided: f32;\nvar _packedIndices: vec4<u32>;\nvar _param95: i32;\nvar _component: i32;\nvar _packedIndex: u32;\nvar _local3: u32;\nvar _local4: u32;\nvar _local5: u32;\nvar _i: i32;\nvar _record: i32;\nvar _rec0_: vec4<u32>;\nvar _param96: i32;\nvar _lightPos: vec3<f32>;\nvar _lightRadius: f32;\nvar _rec1_: vec4<u32>;\nvar _param97: i32;\nvar _lightColor: vec3<f32>;\nvar _sizeAndWeight: vec2<f32>;\nvar _lightSourceRadius: f32;\nvar _lightWeight: f32;\nvar _shadowSlot: i32;\nvar _lightDir: vec3<f32>;\nvar _lightCone: vec2<f32>;\nvar _iesProfile: f32;\nvar _iesAxis: vec3<f32>;\nvar _cookie: f32;\nvar _rec2_: vec4<u32>;\nvar _param98: i32;","var _rec3_: vec4<u32>;\nvar _param99: i32;\nvar _rec4_: vec4<u32>;\nvar _param100: i32;\nvar _rec5_: vec4<u32>;\nvar _param101: i32;\nvar _local6: i32;\nvar _litChannels: i32;\nvar _surfaceChannels: i32;\nvar _seenCentre: vec3<f32>;\nvar _seenHalf: vec2<f32>;\nvar _param102: vec3<f32>;\nvar _param103: vec3<f32>;\nvar _param104: vec3<f32>;\nvar _param105: vec2<f32>;\nvar _param106: vec2<f32>;\nvar _areaForm: f32;\nvar _param107: vec3<f32>;\nvar _param108: vec3<f32>;\nvar _param109: vec3<f32>;\nvar _param110: vec3<f32>;\nvar _param111: vec2<f32>;\nvar _areaWindow: f32;","var _param112: vec3<f32>;\nvar _param113: vec3<f32>;\nvar _param114: vec3<f32>;\nvar _param115: vec2<f32>;\nvar _param116: vec3<f32>;\nvar _param117: f32;\nvar _param118: f32;\nvar _param119: vec3<f32>;\nvar _param120: vec3<f32>;","var _param121: vec3<f32>;\nvar _param122: f32;\nvar _param123: vec3<f32>;\nvar _param124: f32;\nvar _param125: bool;\nvar _param126: vec3<f32>;\nvar _param127: vec3<f32>;\nvar _toLight: vec3<f32>;\nvar _dist: f32;\nvar _coneFalloff: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window1: f32;\nvar _ndl1: f32;\nvar _backNdl: f32;\nvar _local7: f32;\nvar _shadowWeight: f32;\nvar _occl: f32;","var _lampGlass: vec3<f32>;\nvar _shaded: f32;\nvar _iesRow: f32;\nvar _iesRay: vec3<f32>;\nvar _iesU: f32;\nvar _iesAngle: f32;\nvar _iesTurns: f32;","var _cookieTint: vec3<f32>;\nvar _iesRef: vec3<f32>;\nvar _iesRefLen: f32;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local8: f32;\nvar _param128: vec3<f32>;\nvar _param129: f32;\nvar _param130: f32;\nvar _lampModelLight: vec3<f32>;\nvar _param131: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param132: vec3<f32>;\nvar _param133: f32;\nvar _param134: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local9: f32;\nvar _param135: f32;\nvar _param136: f32;\nvar _param137: f32;\nvar _param138: f32;\nvar _param139: f32;\nvar _param140: f32;\nvar _param141: f32;\nvar _param142: f32;\nvar _param143: f32;","var _param144: f32;\nvar _lampHighlight: vec3<f32>;\nvar _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param145: vec3<f32>;\nvar _param146: vec3<f32>;","var _param147: vec3<f32>;\nvar _param148: vec2<f32>;\nvar _param149: vec2<f32>;\nvar _signedForm: f32;\nvar _param150: vec3<f32>;\nvar _param151: vec3<f32>;","var _param152: vec3<f32>;\nvar _param153: vec3<f32>;\nvar _param154: vec2<f32>;","var _form: f32;\nvar _backForm: f32;\nvar _local10: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _param155: vec3<f32>;\nvar _param156: vec3<f32>;\nvar _param157: vec3<f32>;\nvar _param158: vec2<f32>;\nvar _param159: vec3<f32>;","var _param160: f32;\nvar _param161: f32;\nvar _param162: vec3<f32>;\nvar _param163: vec3<f32>;\nvar _param164: vec3<f32>;\nvar _param165: f32;","var _param166: vec3<f32>;\nvar _param167: f32;\nvar _param168: bool;\nvar _param169: vec3<f32>;\nvar _param170: vec3<f32>;\nvar _lampOpenFloor: vec3<f32>;","var _lampShade: vec3<f32>;\nvar _param171: vec3<f32>;\nvar _param172: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param173: vec3<f32>;","var _param174: vec3<f32>;\nvar _local11: vec3<f32>;\nvar _param175: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local12: vec3<f32>;","var _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param176: vec3<f32>;\nvar _fxGlow: f32;\nvar _local13: f32;","var _param177: f32;","var _param178: vec2<f32>;\nvar _param179: vec3<f32>;","var _inside: vec3<f32>;\nvar _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param180: f32;\nvar _param181: f32;\nvar _param182: vec3<f32>;\nvar _param183: f32;","var _param184: vec3<f32>;\nvar _param185: f32;\nvar _glow: vec3<f32>;\nvar _param186: f32;\nvar _param187: f32;\nvar _param188: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local14: vec3<f32>;\nvar _param189: vec3<f32>;\nvar _refractN: vec3<f32>;\nvar _param190: vec3<f32>;\nvar _param191: vec3<f32>;\nvar _param192: vec2<f32>;\nvar _param193: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param194: vec3<f32>;\nvar _param195: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param196: vec3<f32>;\nvar _alpha: f32;\nvar _z: f32;\nvar _falloff1: f32;","var _w: f32;","var _param197: vec3<f32>;\nvar _param198: vec3<f32>;\nvar _param199: f32;\nvar _param200: f32;\nvar _param201: f32;","var _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nvar _phi4: bool;\nvar _phi5: bool;\nvar _phi6: bool;\nvar _phi7: bool;\nvar _phi8: bool;\nvar _phi9: bool;\nvar _phi10: bool;\nvar _phi11: bool;\nvar _phi12: bool;","var _phi13: bool;","var _phi14: bool;\nvar _phi15: bool;\nlet _e = vUv_1.xy;\n_surfaceAt = vec3<f32>(_e.x, _e.y, floor((vUv_1[2u] + 0.5f)));","_frameAt = vUv_1.xy;\n_frameTangents = vHasTangents_1;\n_param = _surfaceAt;\n_param1 = _frameAt;\n_param2 = _frameTangents;\nprojectSurface((&_param), (&_param1), (&_param2));\n_surfaceAt = _param;","_frameAt = _param1;\n_frameTangents = _param2;\n_phi = LAYERED;","if _phi {\nlayeredBegin();\n}","surfaceSpecular = vSpecular_1;\n_phi1 = LAYERED;","if _phi1 {\n_param3 = vSpecular_1;\nlet _e3 = layeredSpecular((&_param3));\nsurfaceSpecular = _e3;\n}","let _e4 = vWorldPos_1;\nif (dot(vec4<f32>(_e4.x, _e4.y, _e4.z, 1f), unnamed_2.uClipPlane) < 0f) {","discard;\n}\nfxClear();","if SURFACE_EFFECTS {","_param4 = i32(_surfaceAt[2u]);\nfxLoad((&_param4));\n_param5 = _surfaceAt;\nlet _e5 = fxAnimate((&_param5));\n_surfaceAt = _e5;","_param6 = _surfaceAt;\nlet _e6 = modelSurfaceAt((&_param6));\n_surfaceAt = _e6;\n_fxDx = dpdx(_surfaceAt.xy);\n_fxDy = dpdy(_surfaceAt.xy);\nlet _e7 = (unnamed_1.uWriteMode[1u] != 0f);\n_phi2 = _e7;\nif _e7 {\n_param7 = unnamed_1.uWriteMode[1u];\nlet _e8 = ditherKeeps((&_param7));\n_phi2 = !(_e8);\n}\nif _phi2 {\ndiscard;\n}\nlet _e9 = (unnamed_1.uWriteMode[2u] != 0f);\n_phi3 = _e9;\nif _e9 {\nlet _e10 = ditherThreshold();\n_phi3 = (_e10 >= vAlpha_1);\n}\nif _phi3 {\ndiscard;\n}","if SURFACE_OVERLAY {","_param8 = _surfaceAt.xy;\nlet _e11 = overlayCuts((&_param8));\nif _e11 {\ndiscard;\n}","_albedo = vColor_1;\n_coverage = 1f;\nif (unnamed_1.uMaterialFlags[0u] != 0i) {\n_param9 = _surfaceAt;\nlet _e12 = albedoTexel((&_param9));\n_texel = _e12;\n_kept = _texel[3u];\nif (unnamed_1.uCutout[0u] > 0f) {\nlet _e13 = _frameAt;\nlet _e14 = textureDimensions(uAlbedo_t, 0i);\n_param10 = _texel[3u];\n_param11 = (_e13 * vec2<f32>(vec2<i32>(_e14).xy));\nlet _e15 = cutoutAlpha((&_param10), (&_param11));\n_tested = _e15;\nif (unnamed_1.uCutout[1u] == 0f) {\nif (_tested < unnamed_1.uCutout[0u]) {\ndiscard;\n}\n} else {\n_param12 = _tested;\n_param13 = unnamed_1.uCutout[0u];\nlet _e16 = cutoutShare((&_param12), (&_param13));\n_share = _e16;\nif (unnamed_1.uCutout[1u] == 1f) {\n_param14 = _share;\n_param15 = gl_FragCoord_1.xy;\n_param16 = unnamed_2.uHighlightMin[3u];","let _e17 = cutoutKeeps((&_param14), (&_param15), (&_param16));\nif !(_e17) {\ndiscard;\n}\n_kept = 1f;\n} else {\n_kept = _share;\n}\n}\n}\n_phi4 = LAYERED;","let _e18 = layered();","_phi4 = _e18;","if _phi4 {\n_param17 = _albedo;\nlet _e19 = layeredColor((&_param17));\n_albedo = _e19;\n}","_albedo = (_albedo * _texel.xyz);","_coverage = _kept;\n}\n_ormOcclusion = 1f;\n_ormRoughness = vRoughness_1;\n_metal = 0f;\nif (unnamed_1.uMaterialFlags[1u] != 0i) {\n_param18 = _surfaceAt;\nlet _e20 = ormTexel((&_param18));\n_t = _e20;\n_ormOcclusion = mix(1f, _t[0u], unnamed_1.uOrmScale[0u]);\n_ormRoughness = clamp((_t[1u] * unnamed_1.uOrmScale[1u]), 0f, 1f);\n_metal = clamp((_t[2u] * unnamed_1.uOrmScale[2u]), 0f, 1f);\n}\nfxNormal = normalize(vNormal_1);\nfxDistance = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param19 = vWorldPos_1;\n_param20 = _albedo;\n_param21 = _ormRoughness;\nlet _e21 = fxWeather((&_param19), (&_param20), (&_param21));\n_weathered = _e21;\n_albedo = _weathered.xyz;\n_ormRoughness = _weathered[3u];\n_windowGlow = vec3<f32>(0f, 0f, 0f);\nif (fx0_[0u] > 0f) {\n_param22 = _surfaceAt;\n_param23 = _fxDx;\n_param24 = _fxDy;\n_param25 = _coverage;\nlet _e22 = fxWindows((&_param22), (&_param23), (&_param24), (&_param25));\n_window = _e22;\n_albedo = mix(_albedo, (fxRoom * 0.35f), vec3(_window[3u]));\n_windowGlow = _window.xyz;\n}\n_lit = _albedo;\n_reflectedProbe = vec3<f32>(0f, 0f, 0f);\n_reflectedTint = vec3<f32>(0f, 0f, 0f);\n_reflectedRoughness = 1f;\n_diffuseAlone = vec3<f32>(0f, 0f, 0f);\n_glassGlow = vec3<f32>(0f, 0f, 0f);","_glassTransmission = unnamed_1.uSeeThrough[2u];\n_glassFrost = unnamed_1.uSeeThrough[3u];\nif (_glassTransmission > 0f) {\n_local = 0f;\n} else {\n_local = unnamed_1.uGlassTint[3u];\n}\n_thin = _local;\n_seesBehind = ((_glassTransmission > 0f) || (_thin > 0f));\n_shadingNormal = normalize(vNormal_1);\nif (unnamed_1.uLightingEnabled != 0i) {\n_n = normalize(vNormal_1);\nlet _e23 = ((unnamed_1.uMaterialFlags[3u] != 0i) || (_glassTransmission > 0f));\n_phi5 = _e23;\nif _e23 {","_phi5 = (dot(_n, (unnamed_2.uCameraPos - vWorldPos_1)) < 0f);\n}\n_backFace = _phi5;\n_unmapped = _n;\nif (unnamed_1.uNormalStrength > 0f) {\n_param26 = _n;\n_param27 = _surfaceAt;\n_param28 = _frameAt;\n_param29 = _frameTangents;\nlet _e24 = normalMapped((&_param26), (&_param27), (&_param28), (&_param29));\n_n = _e24;\n}","_param30 = _n;\n_param31 = _unmapped;\n_param32 = _surfaceAt.xy;\nlet _e25 = overlayWrinkle((&_param30), (&_param31), (&_param32));\n_n = _e25;","_phi6 = SURFACE_DETAIL;","if SURFACE_DETAIL {","let _e26 = detailed();\n_phi6 = _e26;","if _phi6 {\n_param33 = _n;\n_param34 = _ormOcclusion;\n_param35 = _surfaceAt.xy;\nsurfaceDetail((&_param33), (&_param34), (&_param35));\n_n = _param33;\n_ormOcclusion = _param34;\n}","_reliefAmount = (unnamed_1.uRelief[0u] * max(vRelief_1, 0f));\n_surfaceRoughness = clamp(((_ormRoughness + (_reliefAmount * 0.35f)) + (unnamed_1.uNormalStrength * 0.35f)), 0f, 1f);\n_reliefPixel = (fwidth(vWorldPos_1) * unnamed_1.uRelief[1u]);\n_reliefFootprint = max(max(_reliefPixel[0u], _reliefPixel[1u]), _reliefPixel[2u]);\n_reliefResolved = (_reliefAmount * (1f - smoothstep(0.5f, 1.5f, _reliefFootprint)));\nif (_reliefResolved > 0f) {\n_at = (vWorldPos_1 * unnamed_1.uRelief[1u]);\n_param36 = _at;\nlet _e27 = grain((&_param36));\n_here = _e27;\n_param37 = (_at + vec3<f32>(0.5f, 0f, 0f));\nlet _e28 = grain((&_param37));\n_dx = (_e28 - _here);\n_param38 = (_at + vec3<f32>(0f, 0.5f, 0f));\nlet _e29 = grain((&_param38));\n_dy = (_e29 - _here);\n_param39 = (_at + vec3<f32>(0f, 0f, 0.5f));\nlet _e30 = grain((&_param39));\n_dz = (_e30 - _here);\n_slope = vec3<f32>(_dx, _dy, _dz);\n_slope = (_slope - (_n * dot(_slope, _n)));\n_n = normalize((_n - ((_slope * _reliefResolved) * 1.6f)));\n}\nlet _e31 = (unnamed_1.uMaterialFlags[0u] != 0i);\n_phi7 = _e31;\nif _e31 {\n_phi7 = (unnamed_1.uTextureRelief != 0f);","}\nif _phi7 {\n_duvdx = dpdx(vUv_1.xy);\n_duvdy = dpdy(vUv_1.xy);\n_reliefPerStep = (unnamed_1.uTextureRelief * 0.5f);\nlet _e32 = (vUv_1.xy + _duvdx);\nlet _e33 = vec3<f32>(_e32.x, _e32.y, _surfaceAt[2u]);\n_param40 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e33.x, _e33.y), i32(_e33.z)).xyz;\nlet _e34 = surfaceHeight((&_param40));\nlet _e35 = (vUv_1.xy - _duvdx);\nlet _e36 = vec3<f32>(_e35.x, _e35.y, _surfaceAt[2u]);\n_param41 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e36.x, _e36.y), i32(_e36.z)).xyz;\nlet _e37 = surfaceHeight((&_param41));\n_dHdx = ((_e34 - _e37) * _reliefPerStep);\nlet _e38 = (vUv_1.xy + _duvdy);","let _e39 = vec3<f32>(_e38.x, _e38.y, _surfaceAt[2u]);\n_param42 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e39.x, _e39.y), i32(_e39.z)).xyz;\nlet _e40 = surfaceHeight((&_param42));\nlet _e41 = (vUv_1.xy - _duvdy);\nlet _e42 = vec3<f32>(_e41.x, _e41.y, _surfaceAt[2u]);\n_param43 = textureSample(uAlbedo_t, uAlbedo_s, vec2<f32>(_e42.x, _e42.y), i32(_e42.z)).xyz;\nlet _e43 = surfaceHeight((&_param43));\n_dHdy = ((_e40 - _e43) * _reliefPerStep);\n_dpdx_ = dpdx(vWorldPos_1);","_dpdy_ = dpdy(vWorldPos_1);\n_acrossV = cross(_dpdy_, _n);\n_acrossU = cross(_n, _dpdx_);\n_det = dot(_dpdx_, _acrossV);\n_slope1 = (((_acrossV * _dHdx) + (_acrossU * _dHdy)) * sign(_det));\n_lean = length(_slope1);\n_limit = (abs(_det) * 1f);","if (_lean > _limit) {\n_slope1 = (_slope1 * (_limit / _lean));\n}\n_n = normalize(((_n * abs(_det)) - _slope1));\n_surfaceRoughness = clamp((_surfaceRoughness + (abs(unnamed_1.uTextureRelief) * 0.35f)), 0f, 1f);\n}\n_shadingNormal = _n;\nif _backFace {\n_n = -(_n);\n}","_param44 = _albedo;\n_param45 = _surfaceAt.xy;\n_param46 = _n;\nlet _e44 = overlayRimBase((&_param44), (&_param45), (&_param46));\n_albedo = _e44;","_phi8 = IRIDESCENT_OVERLAY;","if IRIDESCENT_OVERLAY {","let _e45 = iridescent();\n_phi8 = _e45;","if _phi8 {\n_param47 = _albedo;\n_param48 = _n;\n_param49 = _surfaceAt.xy;\nlet _e46 = iridescentBase((&_param47), (&_param48), (&_param49));\n_albedo = _e46;\n}","let _e47 = modelOn();\n_modelled = _e47;\nlet _e48 = modelSeesBehind();\n_modelledBehind = _e48;\nif _modelled {\n_param50 = _n;\n_param51 = _albedo;\n_param52 = _surfaceRoughness;\n_param53 = _metal;\n_param54 = _surfaceAt;\nmodelSurface((&_param50), (&_param51), (&_param52), (&_param53), (&_param54));\n}\n_glowBase = _albedo;","if BASE_DECALS {","let _e49 = vNormal_1;\n_param55 = _albedo;\n_param56 = vWorldPos_1;\n_param57 = normalize(_e49);\nlet _e50 = baseDecals((&_param55), (&_param56), (&_param57));\n_albedo = _e50;","let _e51 = modelAlbedoAlone();\nif _e51 {\nlet _e52 = _albedo;\noutColor = vec4<f32>(_e52.x, _e52.y, _e52.z, 1f);\nreturn;\n}\n_sunDot = dot(_n, unnamed_2.uDirectionalDir);\n_ndl = max(_sunDot, 0f);\n_surfaceN = normalize(vNormal_1);\nif _backFace {\n_surfaceN = -(_surfaceN);\n}\n_surfaceNdl = dot(_surfaceN, unnamed_2.uDirectionalDir);\n_sunShade = 1f;\n_sunGlass = vec3<f32>(1f, 1f, 1f);\n_sunColor = (unnamed_2.uDirectionalColor * _sunGlass);\n_sunShade = (_sunShade * vSkyDirect_1);\n_sunFacing = smoothstep(0f, 0.02f, _surfaceNdl);\n_direct = ((_ndl * _sunShade) * _sunFacing);\nif _seesBehind {\n_glassGlow = (_glassGlow + ((_sunColor * max(-(_surfaceNdl), 0f)) * _sunShade));\n}\n_ambient = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_n[1u] * 0.5f) + 0.5f)));\nif ((unnamed_1.uAmbientSH[6i][3u]) > 0.5f) {\n_param58 = _n;\nlet _e53 = ambientHarmonics((&_param58));\n_ambient = _e53;\n}\n_phi9 = LAYERED;","let _e54 = layered();\n_phi9 = _e54;","if _phi9 {\nlet _e55 = layeredAmbient();\n_ambient = (_ambient * _e55);\n}","_sunModelSpecular = vec3<f32>(0f, 0f, 0f);\nif _modelled {\n_param59 = unnamed_2.uDirectionalDir;\n_param60 = 0f;\n_param61 = 0f;\nmodelLight((&_param59), (&_param60), (&_param61));\n_sunModelFacing = select(_sunFacing, 1f, _modelledBehind);\n_param62 = _ambient;\nlet _e56 = modelAmbient((&_param62));\nlet _e57 = _sunColor;\nlet _e58 = mDiffuse;","_param63 = _sunShade;\nlet _e59 = modelShade((&_param63));\n_lit = (_e56 + (((_e57 * _e58) * _e59) * _sunModelFacing));","let _e60 = modelSunSpecular();\n_sunModelSpecular = (((_e60 * _sunColor) * _sunShade) * _sunModelFacing);\n} else {\n_lit = (_albedo * (_ambient + ((_sunColor * _direct) * (1f - _metal))));\n}\n_param64 = _n;\n_param65 = _albedo;\n_param66 = _metal;\nlet _e61 = modelBaked((&_param64), (&_param65), (&_param66));\n_lit = (_lit + _e61);\n_halfway = normalize((unnamed_2.uDirectionalDir + normalize((unnamed_2.uCameraPos - vWorldPos_1))));\n_specColor = mix(vec3(surfaceSpecular), _albedo, vec3(_metal));\n_sunVoH = max(dot(normalize((unnamed_2.uCameraPos - vWorldPos_1)), _halfway), 0f);\n_param67 = _specColor;\n_param68 = _sunVoH;\n_param69 = _metal;\nlet _e62 = highlightTint((&_param67), (&_param68), (&_param69));\n_sunSpec = _e62;\n_sunNdh = max(dot(_n, _halfway), 0f);\nlet _e63 = physicalSpecular();\nif _e63 {\nlet _e64 = _n;\nlet _e65 = unnamed_2.uCameraPos;","let _e66 = vWorldPos_1;\n_param70 = _sunNdh;\n_param71 = _ndl;\n_param72 = dot(_e64, normalize((_e65 - _e66)));\n_param73 = _surfaceRoughness;\n_param74 = 0f;\n_param75 = 1f;","let _e67 = physicalLobe((&_param70), (&_param71), (&_param72), (&_param73), (&_param74), (&_param75));\n_local1 = _e67;\n} else {\n_param76 = _sunNdh;\n_param77 = _surfaceRoughness;\nlet _e68 = specularLobe((&_param76), (&_param77));\n_local1 = _e68;","}\n_sunLobe = _local1;\n_sunHighlight = ((((_sunColor * _sunLobe) * _sunSpec) * _sunShade) * _sunFacing);\nif _modelled {\n_sunHighlight = _sunModelSpecular;\n}\n_lit = (_lit + (_sunHighlight * (1f - _metal)));\nlet _e69 = (vGrain_1 > 0f);\n_phi10 = _e69;\nif _e69 {\n_phi10 = (unnamed_1.uGrain > 0f);\n}\nif _phi10 {\n_param78 = (vWorldPos_1 * 26f);\nlet _e70 = grain((&_param78));\n_param79 = (vWorldPos_1 * 4.5f);\nlet _e71 = grain((&_param79));\n_grainMix = mix(_e70, _e71, 0.45f);\n_lit = (_lit * mix(1f, mix(0.94f, 1.06f, _grainMix), (unnamed_1.uGrain * vGrain_1)));\n}\nlet _e72 = (unnamed_1.uEnvironmentDials[1u] > 0f);\n_phi11 = _e72;\nif !(_e72) {\n_phi11 = (unnamed_1.uMaterialFlags[1u] != 0i);","}\nlet _e73 = (_phi11 || _modelled);\n_phi12 = _e73;\nif _e73 {\nlet _e74 = modelReflects();\n_phi12 = _e74;\n}\nif _phi12 {","_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\nlet _e75 = _toEye;\nif _modelled {\n_param80 = _n;\nlet _e76 = modelReflectNormal((&_param80));\n_local2 = _e76;\n} else {\n_local2 = _n;","}\n_mirrored = reflect(-(_e75), _local2);\n_environment = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));\n_environment = (_environment * mix(1f, unnamed_1.uEnvironmentDials[2u], _metal));\nif (unnamed_1.uEnvironmentMixing[0u] != 0f) {\n_span = max((unnamed_1.uEnvironmentMixing[2u] - unnamed_1.uEnvironmentMixing[1u]), 0.0001f);\n_rough = clamp(((_surfaceRoughness - unnamed_1.uEnvironmentMixing[1u]) / _span), 0f, 1f);\n_environment = (_environment * (1f + (((unnamed_1.uEnvironmentMixing[0u] * _rough) * _rough) * (3f - (2f * _rough)))));\n}\n_facing = (1f - max(dot(_n, _toEye), 0f));\n_f0_ = mix(0.04f, 1f, _metal);\n_fresnel = mix(_f0_, 1f, ((((_facing * _facing) * _facing) * _facing) * _facing));\n_reflectAmount = max((unnamed_1.uEnvironmentDials[1u] * (1f - _surfaceRoughness)), _metal);\n_ndv = (1f - _facing);\n_weight = clamp((_fresnel * _reflectAmount), 0f, 1f);\nif _modelled {\n_param81 = _weight;\nlet _e77 = modelReflectance((&_param81));\n_weight = _e77;\n}\nif _modelled {\n_param82 = _environment;\nlet _e78 = modelEnvironment((&_param82));\n_environment = _e78;\n}\n_lit = mix(_lit, (_environment * mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal))), vec3(_weight));\n_reflectedTint = (mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal)) * _weight);\n_reflectedProbe = (_environment * _reflectedTint);\n_reflectedRoughness = _surfaceRoughness;\nif _modelled {\nlet _e79 = _sunColor;\nlet _e80 = _sunShade;","let _e81 = _sunFacing;\n_param83 = _ambient;\n_param84 = (_e79 * (_e80 * _e81));\nlet _e82 = modelOver((&_param83), (&_param84));\n_lit = (_lit + _e82);\n_param85 = _reflectedProbe;\n_param86 = _reflectedTint;\n_param87 = _reflectedRoughness;\nmodelReflected((&_param85), (&_param86), (&_param87));\n_reflectedProbe = _param85;\n_reflectedTint = _param86;\n_reflectedRoughness = _param87;\n}\n}","if REFLECTION_SURFACE {","let _e83 = reflectionAir();\n_param88 = _reflectedProbe;\n_param89 = _reflectedTint;","_param90 = _reflectedRoughness;\n_param91 = _ormOcclusion;\n_param92 = _e83;\nreflectionSurfaceOut((&_param88), (&_param89), (&_param90), (&_param91), (&_param92));\nreturn;","_lit = (_lit + (_sunHighlight * _metal));\n_lightShade = 1f;\n_lampOpen = vec3<f32>(0f, 0f, 0f);\n_lampShadowed = vec3<f32>(0f, 0f, 0f);\n_driftShare = 0f;","if DRIFT_LIGHT {","_param93 = vWorldPos_1;\nlet _e84 = driftLightShare((&_param93));\n_driftShare = _e84;","_clusterBaseTexel = 0i;\n_clusterLights = 0i;\n_clusteredArm = false;","if CLUSTERED_LIGHTS {","if (unnamed_2.uClustered != 0i) {\nlet _e85 = vWorldPos_1;\n_clusterView = (unnamed_2.uView * vec4<f32>(_e85.x, _e85.y, _e85.z, 1f)).xyz;\n_clusterDepth = -(_clusterView[2u]);\n_clusterHalfH = (max(_clusterDepth, 0.0001f) * unnamed_2.uClusterFrustum[2u]);\n_clusterHalfW = (_clusterHalfH * unnamed_2.uClusterFrustum[3u]);\n_clusterTileX = clamp(i32(floor(((((_clusterView[0u] / _clusterHalfW) + 1f) * 0.5f) * 16f))), 0i, 15i);\n_clusterTileY = clamp(i32(floor(((((_clusterView[1u] / _clusterHalfH) + 1f) * 0.5f) * 9f))), 0i, 8i);\n_clusterSlice = 0i;\nif (_clusterDepth > unnamed_2.uClusterFrustum[0u]) {\n_clusterSlice = clamp(i32(floor(((log((_clusterDepth / unnamed_2.uClusterFrustum[0u])) / log((unnamed_2.uClusterFrustum[1u] / unnamed_2.uClusterFrustum[0u]))) * 24f))), 0i, 23i);\n}\n_clusterBaseTexel = (1920i + (((_clusterTileX + (_clusterTileY * 16i)) + ((_clusterSlice * 16i) * 9i)) * 20i));\n_param94 = _clusterBaseTexel;\nlet _e86 = clusterTexel((&_param94));\n_clusterLights = bitcast<i32>(_e86.x);\n_clusteredArm = true;\n}","_fixtureSize = vec2<f32>(vec2<i32>(textureDimensions(uFixtureAtlas_t, 0i)));\n_fixtureProfiles = false;\n_fixtureShapes = false;","if LIGHT_FIXTURES {","_fixtureProfiles = (unnamed_2.uFixtureShape[0u] > 1f);\nlet _e87 = (unnamed_2.uFixtureShape[1u] > 1f);\n_phi13 = _e87;\nif !(_e87) {\n_phi13 = (unnamed_2.uFixtureShape[2u] > 0f);\n}\n_fixtureShapes = _phi13;","_slot = 0i;\nloop {\nif (_slot < 76i) {\n_lightChannels = 1f;\n_lightExponent = 0f;\n_areaDoors = vec2<f32>(0f, 0f);\n_clusteredArea = false;\n_areaTwoSided = 0f;","if _clusteredArm {\nif (_slot >= _clusterLights) {\nbreak;\n}\n_param95 = ((_clusterBaseTexel + 1i) + (_slot >> bitcast<u32>(2i)));\nlet _e88 = clusterTexel((&_param95));\n_packedIndices = _e88;\n_component = (_slot & 3i);\nif (_component == 0i) {\n_local3 = _packedIndices[0u];\n} else {\nif (_component == 1i) {\n_local4 = _packedIndices[1u];\n} else {\nif (_component == 2i) {\n_local5 = _packedIndices[2u];\n} else {\n_local5 = _packedIndices[3u];\n}\n_local4 = _local5;\n}\n_local3 = _local4;\n}\n_packedIndex = _local3;\n_i = bitcast<i32>(_packedIndex);\n_record = (_i * 6i);\n_param96 = _record;\nlet _e89 = clusterTexel((&_param96));\n_rec0_ = _e89;\n_lightPos = vec3<f32>(bitcast<f32>(_rec0_[0u]), bitcast<f32>(_rec0_[1u]), bitcast<f32>(_rec0_[2u]));\n_lightRadius = bitcast<f32>(_rec0_[3u]);\n_clusteredArea = (_lightRadius < 0f);\n_lightRadius = abs(_lightRadius);","if (length((_lightPos - vWorldPos_1)) >= _lightRadius) {\ncontinue;\n}\n_param97 = (_record + 1i);\nlet _e90 = clusterTexel((&_param97));\n_rec1_ = _e90;\n_lightColor = vec3<f32>(bitcast<f32>(_rec1_[0u]), bitcast<f32>(_rec1_[1u]), bitcast<f32>(_rec1_[2u]));\n_sizeAndWeight = unpack2x16float(_rec1_[3u]);\n_lightSourceRadius = abs(_sizeAndWeight[0u]);\n_lightWeight = _sizeAndWeight[1u];\n_shadowSlot = -1i;\n_lightDir = vec3<f32>(0f, 0f, 0f);\n_lightCone = vec2<f32>(-1f, -2f);","_iesProfile = -1f;\n_iesAxis = vec3<f32>(0f, 0f, 0f);\n_cookie = -1f;\nif (unnamed_2.uClustered == 2i) {\nif ((_rec1_[3u] & 32768u) != 0u) {\n_param98 = (_record + 2i);\nlet _e91 = clusterTexel((&_param98));\n_rec2_ = _e91;\n_param99 = (_record + 3i);\nlet _e92 = clusterTexel((&_param99));\n_rec3_ = _e92;\n_param100 = (_record + 4i);\nlet _e93 = clusterTexel((&_param100));\n_rec4_ = _e93;\n_param101 = (_record + 5i);\nlet _e94 = clusterTexel((&_param101));\n_rec5_ = _e94;\nif _clusteredArea {\n_local6 = -1i;\n} else {\n_local6 = i32(bitcast<f32>(_rec2_[0u]));\n}\n_shadowSlot = _local6;","_areaTwoSided = bitcast<f32>(_rec2_[0u]);\n_lightDir = vec3<f32>(bitcast<f32>(_rec2_[1u]), bitcast<f32>(_rec2_[2u]), bitcast<f32>(_rec2_[3u]));\n_lightCone = vec2<f32>(bitcast<f32>(_rec3_[0u]), bitcast<f32>(_rec3_[1u]));\n_iesProfile = bitcast<f32>(_rec3_[2u]);\n_cookie = bitcast<f32>(_rec3_[3u]);\n_iesAxis = vec3<f32>(bitcast<f32>(_rec4_[0u]), bitcast<f32>(_rec4_[1u]), bitcast<f32>(_rec4_[2u]));\n_lightChannels = bitcast<f32>(_rec4_[3u]);\n_lightExponent = bitcast<f32>(_rec5_[0u]);\n_areaDoors = vec2<f32>(bitcast<f32>(_rec5_[1u]), bitcast<f32>(_rec5_[2u]));\n}\n}\n} else {\n_i = _slot;\nif ((_i >= unnamed_2.uLightCount) || (_i >= 16i)) {\nbreak;\n}\n_lightPos = unnamed_2.uLightPos[_i];\n_lightRadius = (unnamed_2.uLightRadius[_i][0u]);","_lightColor = unnamed_2.uLightColor[_i];\n_lightSourceRadius = (unnamed_2.uLightSourceRadius[_i][0u]);\n_lightWeight = (unnamed_2.uLightWeight[_i][0u]);\n_shadowSlot = _i;\n_lightDir = unnamed_2.uLightDir[_i];\n_lightCone = unnamed_2.uLightCone[_i].xy;\n_lightExponent = (unnamed_2.uLightCone[_i][2u]);\n_iesProfile = (unnamed_2.uLightIesProfile[_i][0u]);\n_iesAxis = unnamed_2.uLightIesAxis[_i].xyz;\n_lightChannels = (unnamed_2.uLightIesAxis[_i][3u]);\n_cookie = (unnamed_2.uLightCookie[_i][0u]);\n}\n_litChannels = i32(_lightChannels);\n_surfaceChannels = i32(unnamed_1.uCutout[3u]);\nif ((select(_litChannels, 1i, (_litChannels == 0i)) & select(_surfaceChannels, 1i, (_surfaceChannels == 0i))) == 0i) {\ncontinue;\n}\nif _clusteredArea {\n_seenCentre = _lightPos;\n_seenHalf = _lightCone;\n_param102 = _seenCentre;\n_param103 = _lightDir;\n_param104 = _iesAxis;\n_param105 = _seenHalf;\n_param106 = _areaDoors;\nlet _e95 = areaBarnDoors((&_param102), (&_param103), (&_param104), (&_param105), (&_param106));\n_seenCentre = _param102;\n_seenHalf = _param105;\nif !(_e95) {\ncontinue;\n}\n_param107 = _n;\n_param108 = _seenCentre;\n_param109 = _lightDir;\n_param110 = _iesAxis;\n_param111 = _seenHalf;\nlet _e96 = areaSignedForm((&_param107), (&_param108), (&_param109), (&_param110), (&_param111));\n_areaForm = _e96;\n_areaWindow = clamp((1f - pow((length((_lightPos - vWorldPos_1)) / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_areaForm = mix(max(0f, _areaForm), abs(_areaForm), _areaTwoSided);\nif (_areaForm > 0f) {\nlet _e97 = _lightColor;","let _e98 = _areaWindow;\nlet _e99 = _areaWindow;\n_param112 = _seenCentre;\n_param113 = _lightDir;\n_param114 = _iesAxis;\n_param115 = _seenHalf;\n_param116 = (_e97 * (_e98 * _e99));\n_param117 = _areaForm;\n_param118 = 1f;\n_param119 = vec3<f32>(1f, 1f, 1f);","_param120 = _n;\n_param121 = _albedo;\n_param122 = _metal;\n_param123 = _specColor;\n_param124 = _surfaceRoughness;\n_param125 = _modelled;","_param126 = _lampOpen;\n_param127 = _lampShadowed;\nareaLightAdd((&_param112), (&_param113), (&_param114), (&_param115), (&_param116), (&_param117), (&_param118), (&_param119), (&_param120), (&_param121), (&_param122), (&_param123), (&_param124), (&_param125), (&_param126), (&_param127));\n_lampOpen = _param126;\n_lampShadowed = _param127;\n}\ncontinue;\n}\nif (_lightWeight < 0f) {\n_lightWeight = (-(_lightWeight) * (1f - _driftShare));\n}\n_toLight = (_lightPos - vWorldPos_1);\n_dist = length(_toLight);\n_coneFalloff = smoothstep(_lightCone[1u], _lightCone[0u], dot((-(_toLight) / vec3(max(_dist, 0.0001f))), _lightDir));\nif (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif (unnamed_2.uLightFalloff == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local7 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local7 = 0f;\n}\n_backNdl = _local7;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_occl = 1f;","_lampGlass = vec3<f32>(1f, 1f, 1f);\n_shaded = mix(1f, _occl, _shadowWeight);\n_iesRow = max(_iesProfile, 0f);\n_iesRay = (-(_toLight) / vec3(max(_dist, 0.0001f)));\n_iesU = 0f;","if _fixtureProfiles {\n_iesAngle = acos(clamp(dot(_iesRay, _lightDir), -1f, 1f));","_iesU = (clamp(((_iesAngle / 3.1415927f) * 128f), 0.5f, 127.5f) / _fixtureSize[0u]);\n}\n_iesTurns = 0f;\n_cookieTint = vec3<f32>(1f, 1f, 1f);\nif _fixtureShapes {\n_iesRef = (_iesAxis - (_lightDir * dot(_iesAxis, _lightDir)));\n_iesRefLen = length(_iesRef);\nif (_iesRefLen > 0.00001f) {\n_iesRef = (_iesRef / vec3(_iesRefLen));\n_iesBinormal = cross(_lightDir, _iesRef);\nif (unnamed_2.uFixtureShape[1u] > 1f) {\n_iesTurns = fract((atan2(dot(_iesRay, _iesBinormal), dot(_iesRay, _iesRef)) / 6.2831855f));\n}\nif (unnamed_2.uFixtureShape[2u] > 0f) {\n_cookieAlong = max(dot(_iesRay, _lightDir), 0.0001f);\n_cosOuter = _lightCone[1u];\n_tanOuter = (sqrt(max((1f - (_cosOuter * _cosOuter)), 0f)) / max(_cosOuter, 0.001f));\n_fromAxis = (vec2<f32>(dot(_iesRay, _iesRef), dot(_iesRay, _iesBinormal)) / vec2(_cookieAlong));\n_cookieUv = (((_fromAxis / vec2(max(_tanOuter, 0.001f))) * 0.5f) + vec2(0.5f));\n_cookieTile = max(_cookie, 0f);\n_cookieAt = vec2<f32>((((_cookieTile + clamp(_cookieUv[0u], 0.00390625f, 0.99609375f)) * 128f) / _fixtureSize[0u]), ((clamp(_cookieUv[1u], 0.00390625f, 0.99609375f) * 128f) / _fixtureSize[1u]));\n_cookieSample = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, _cookieAt, 0f).xyz;\n_cookieTint = mix(vec3<f32>(1f, 1f, 1f), _cookieSample, vec3(step(0f, _cookie)));\n}\n}\n}\n_photometric = 1f;\nif _fixtureProfiles {\n_iesBase = (_iesRow * (unnamed_2.uFixtureShape[1u] + 1f));\n_iesTop = (_fixtureSize[1u] - unnamed_2.uFixtureShape[0u]);\n_iesV = ((((_iesTop + _iesBase) + (_iesTurns * unnamed_2.uFixtureShape[1u])) + 0.5f) / _fixtureSize[1u]);","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e100 = (_lightExponent > 0f);\n_phi14 = _e100;\nif !(_e100) {\n_phi14 = (unnamed_2.uLightFalloff == 1i);\n}\nif _phi14 {\n_local8 = _falloff;\n} else {\n_local8 = (_falloff * _falloff);\n}\n_shape = ((_local8 * _coneFalloff) * _photometric);\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param128 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param129 = _lightSourceRadius;\n_param130 = _dist;\nmodelLight((&_param128), (&_param129), (&_param130));\n_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e101 = mDiffuse;\n_param131 = _shaded;\nlet _e102 = modelShade((&_param131));\n_lampShadowed = (_lampShadowed + ((((_e101 * _e102) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e103 = _toEyeLamp;\nlet _e104 = _lampHalfway;\n_param132 = _specColor;\n_param133 = max(dot(_e103, _e104), 0f);","_param134 = _metal;\nlet _e105 = highlightTint((&_param132), (&_param133), (&_param134));\n_lampSpec = _e105;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e106 = physicalSpecular();\nif _e106 {\nlet _e107 = _n;\nlet _e108 = _toEyeLamp;\n_param135 = _lampNdh;\n_param136 = _ndl1;\n_param137 = dot(_e107, _e108);\n_param138 = _surfaceRoughness;\n_param139 = _lightSourceRadius;\n_param140 = _dist;\nlet _e109 = physicalLobe((&_param135), (&_param136), (&_param137), (&_param138), (&_param139), (&_param140));\n_local9 = _e109;","} else {\n_param141 = _lampNdh;\n_param142 = _surfaceRoughness;\n_param143 = _lightSourceRadius;\n_param144 = _dist;\nlet _e110 = sphereLobe((&_param141), (&_param142), (&_param143), (&_param144));\n_local9 = _e110;\n}\n_lampLobe = _local9;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_lampShadowed = (_lampShadowed + ((_lampHighlight * _shaded) * _lampGlass));\n}\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_slot = (_slot + 1i);\n}\n}\n_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e111 = _a;\n_param145 = _seenCentre1;\n_param146 = _right;\n_param147 = _up;\n_param148 = _seenHalf1;\n_param149 = unnamed_2.uAreaLightSize[_e111].zw;\nlet _e112 = areaBarnDoors((&_param145), (&_param146), (&_param147), (&_param148), (&_param149));\n_seenCentre1 = _param145;\n_seenHalf1 = _param148;\nif !(_e112) {\ncontinue;\n}\n_param150 = _n;\n_param151 = _seenCentre1;\n_param152 = _right;\n_param153 = _up;\n_param154 = _seenHalf1;\nlet _e113 = areaSignedForm((&_param150), (&_param151), (&_param152), (&_param153), (&_param154));\n_signedForm = _e113;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local10 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local10 = 0f;\n}\n_backForm = _local10;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e114 = _a;\n_param155 = _seenCentre1;\n_param156 = _right;\n_param157 = _up;\n_param158 = _seenHalf1;\n_param159 = unnamed_2.uAreaLightColor[_e114];\n_param160 = _form;\n_param161 = _areaOccl;\n_param162 = _areaGlass;\n_param163 = _n;","_param164 = _albedo;\n_param165 = _metal;\n_param166 = _specColor;\n_param167 = _surfaceRoughness;\n_param168 = _modelled;\n_param169 = _lampOpen;\n_param170 = _lampShadowed;\nareaLightAdd((&_param155), (&_param156), (&_param157), (&_param158), (&_param159), (&_param160), (&_param161), (&_param162), (&_param163), (&_param164), (&_param165), (&_param166), (&_param167), (&_param168), (&_param169), (&_param170));\n_lampOpen = _param169;\n_lampShadowed = _param170;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}\n_lampOpenFloor = max(_lampOpen, vec3<f32>(0.000001f, 0.000001f, 0.000001f));\n_lampShade = (_lampShadowed / _lampOpenFloor);","_lit = (_lit + (_lampOpenFloor * _lampShade));\nif (_driftShare > 0f) {\nif _seesBehind {\nlet _e115 = _n;\n_param171 = vWorldPos_1;\n_param172 = -(_e115);\nlet _e116 = driftLightIrradiance((&_param171), (&_param172));\n_glassGlow = (_glassGlow + (_e116 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param173 = vWorldPos_1;","_param174 = _n;\nlet _e117 = driftLightIrradiance((&_param173), (&_param174));\n_driftField = _e117;\nif _modelled {\n_param175 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e118 = modelIrradiance((&_param175));\n_local11 = _e118;\n} else {\n_local11 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local11);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local12 = _albedo;\n} else {\n_local12 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local12;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param176 = _surfaceAt;\nlet _e119 = emissiveTexel((&_param176));\n_emissiveMapped = (_e119 * unnamed_1.uEmissiveScale);","let _e120 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e120);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param177 = _surfaceAt[2u];\nlet _e121 = fxEmission((&_param177));\n_local13 = _e121;\n} else {\n_local13 = 1f;\n}\n_fxGlow = _local13;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param178 = _surfaceAt.xy;\n_param179 = _n;\nlet _e122 = overlayGlow((&_param178), (&_param179));","_lit = (_lit + _e122);","if (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param180 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param181 = vWorldPos_1[1u];\nlet _e123 = mediumFog((&_param180), (&_param181));\n_fog = _e123;\n}\nlet _e124 = modelDiffuseAlone();\nif _e124 {\n_param182 = (_diffuseAlone * _ormOcclusion);\n_param183 = _fog;","let _e125 = modelDiffuseOut((&_param182), (&_param183));\n_param184 = _e125;\n_param185 = 65504f;\nlet _e126 = heldLight((&_param184), (&_param185));\nlet _e127 = skinProfileCode();\noutColor = vec4<f32>(_e126.x, _e126.y, _e126.z, _e127);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e128 = vWorldPos_1;\nlet _e129 = unnamed_2.uCameraPos;\n_param186 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param187 = vWorldPos_1[1u];\n_param188 = normalize((_e128 - _e129));\nlet _e130 = mediumGlow((&_param186), (&_param187), (&_param188));\n_glow = _e130;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local14 = (_lit * (1f - _fog));\n} else {\nlet _e131 = _lit;\nlet _e132 = mediumColor();\n_local14 = (mix(_e131, _e132, vec3(_fog)) + _glow);\n}\n_param189 = _local14;\nlet _e133 = applyOutputTransform((&_param189));\n_shaded1 = _e133;\nif ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e134 = (unnamed_1.uLightingEnabled == 0i);\n_phi15 = _e134;\nif _e134 {\n_phi15 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi15 {\n_param190 = _refractN;\n_param191 = _surfaceAt;\n_param192 = _frameAt;\n_param193 = _frameTangents;\nlet _e135 = normalMapped((&_param190), (&_param191), (&_param192), (&_param193));\n_refractN = _e135;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e136 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e136[0].xyz, _e136[1].xyz, _e136[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param194 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param195 = 65504f;","let _e137 = heldLight((&_param194), (&_param195));\n_behind = _e137;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e138 = _shaded1;\nlet _e139 = _seen;\nlet _e140 = unnamed_1.uGlassTint;\nlet _e141 = _glassTransmission;\nlet _e142 = _fresnel1;\n_param196 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));","let _e143 = applyOutputTransform((&_param196));\n_shaded1 = (mix(_e138, (_e139 * _e140.xyz), vec3((_e141 * (1f - _e142)))) + _e143);","} else {\n_shaded1 = _seen;\n}\n}\n_alpha = ((unnamed_1.uOpacity * _coverage) * select(vAlpha_1, 1f, (unnamed_1.uWriteMode[2u] != 0f)));\nif (unnamed_1.uWriteMode[0u] != 0f) {\n_z = (distance(vWorldPos_1, unnamed_2.uCameraPos) / 200f);\n_falloff1 = (0.03f / (0.00001f + (((_z * _z) * _z) * _z)));","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e144 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e144.x, _e144.y, _e144.z, (_alpha * _w));\nreturn;\n}","if REFLECTION_MAPS {","_param197 = _reflectedProbe;\n_param198 = _reflectedTint;\n_param199 = _reflectedRoughness;\n_param200 = _ormOcclusion;\n_param201 = _fog;\nreflectionSurfaceOut((&_param197), (&_param198), (&_param199), (&_param200), (&_param201));","let _e145 = _shaded1;\noutColor = vec4<f32>(_e145.x, _e145.y, _e145.z, _alpha);\nreturn;\n}","@fragment \nfn main(@builtin(position) gl_FragCoord: vec4<f32>, @location(7) vEmissiveColor: vec3<f32>, @location(11) vTangent: vec4<f32>, @location(2) vWorldPos: vec3<f32>, @location(0) vNormal: vec3<f32>, @location(6) vUv: vec3<f32>, @location(15) @interpolate(flat) vHasTangents: i32, @location(9) vGrain: f32, @location(10) vRelief: f32, @location(1) vColor: vec3<f32>, @location(4) vSpecular: f32, @location(13) vAlpha: f32, @location(8) vRoughness: f32, @location(12) vSkyDirect: f32, @location(3) vEmissive: f32, @location(14) vThickness: f32, @location(5) vLightPos: vec4<f32>) -> FragmentOutput {\ngl_FragCoord_1 = gl_FragCoord;\nvEmissiveColor_1 = vEmissiveColor;\nvTangent_1 = vTangent;\nvWorldPos_1 = vWorldPos;\nvNormal_1 = vNormal;\nvUv_1 = vUv;\nvHasTangents_1 = vHasTangents;\nvGrain_1 = vGrain;\nvRelief_1 = vRelief;\nvColor_1 = vColor;\nvSpecular_1 = vSpecular;\nvAlpha_1 = vAlpha;\nvRoughness_1 = vRoughness;\nvSkyDirect_1 = vSkyDirect;\nvEmissive_1 = vEmissive;\nvThickness_1 = vThickness;\nvLightPos_1 = vLightPos;\nmain_1();\nreturn FragmentOutput(outReflectedProbe, outReflectedTint, outColor);\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","@id(0) override GLASS_SHADOWS: bool = true;\n@id(6) override MODEL_ANISOTROPIC: bool = false;\n@id(7) override MODEL_HAIR: bool = false;\n@id(8) override MODEL_SKIN: bool = false;\n@id(9) override MODEL_EYE: bool = false;\n@id(15) override MODEL_FINISH: bool = false;\n@id(11) override SKIN_DIFFUSE: bool = false;\n@id(12) override SKIN_ALBEDO: bool = false;\n@id(14) override PHYSICAL_SPECULAR: bool = true;\n@id(10) override SKIN_SCREEN: bool = false;\n@id(13) override MODEL_LIGHTMAP: bool = false;\n@id(21) override LAYER_LOOKS: bool = true;\n@id(19) override WORLD_UVS: bool = true;\n@id(20) override LAYERED: bool = true;\n@id(23) override EMISSIVE_FLOW: bool = true;\n@id(3) override SURFACE_EFFECTS: bool = true;\n@id(16) override SURFACE_OVERLAY: bool = true;\n@id(22) override SURFACE_DETAIL: bool = true;\n@id(24) override IRIDESCENT_OVERLAY: bool = true;\n@id(25) override BASE_DECALS: bool = true;\n@id(17) override REFLECTION_SURFACE: bool = false;\n@id(4) override DRIFT_LIGHT: bool = true;\n@id(1) override CLUSTERED_LIGHTS: bool = true;\n@id(2) override LIGHT_FIXTURES: bool = true;\n@id(18) override REFLECTION_MAPS: bool = true;\n@id(5) override MOVING_SUN: bool = true;","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(44) \nvar uClusterTable_t: texture_2d<u32>;\n@group(0) @binding(49) \nvar uPointGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(50) \nvar uShared_tint_s: sampler;\n@group(0) @binding(48) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(52) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(53) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(51) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(54) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(55) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(46) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(47) \nvar uFixtureAtlas_s: sampler;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> vEmissive_1: f32;\nvar<private> vThickness_1: f32;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","fn glassUnmix(_mip: ptr<function, vec4<f32>>, _centreClarity: ptr<function, f32>) -> vec4<f32> {\nvar _share: f32;\nif ((*_centreClarity) >= 1f) {\nlet _e = (*_mip).xyz;\nreturn vec4<f32>(_e.x, _e.y, _e.z, 1f);\n}\n_share = clamp(((1f - (*_mip)[3u]) / (1f - (*_centreClarity))), 0f, 1f);\nif (_share <= 0f) {\nreturn vec4<f32>(1f, 1f, 1f, 0f);\n}\nlet _e1 = clamp((((*_mip).xyz - vec3((1f - _share))) / vec3(_share)), vec3(0f), vec3(1f));","return vec4<f32>(_e1.x, _e1.y, _e1.z, _share);\n}","fn octEncode(_d: ptr<function, vec3<f32>>) -> vec2<f32> {","var _n: vec3<f32>;\nvar _p: vec2<f32>;\nvar _local: vec2<f32>;","_n = ((*_d) / vec3(((abs((*_d)[0u]) + abs((*_d)[1u])) + abs((*_d)[2u]))));\nif (_n[2u] >= 0f) {\n_local = _n.xy;\n} else {\n_local = ((vec2(1f) - abs(vec2<f32>(_n[1u], _n[0u]))) * vec2<f32>(select(-1f, 1f, (_n[0u] >= 0f)), select(-1f, 1f, (_n[1u] >= 0f))));\n}\n_p = _local;\nreturn ((_p * 0.5f) + vec2(0.5f));\n}","fn lampGlassColour(_tintLayer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _tu: ptr<function, vec3<f32>>, _tv: ptr<function, vec3<f32>>, _offset: ptr<function, f32>, _lod: ptr<function, f32>, _clarity: ptr<function, f32>, _ca: ptr<function, f32>, _sa: ptr<function, f32>) -> vec3<f32> {\nvar _colour: vec3<f32>;\nvar _found: f32;\nvar _i: i32;\nvar _disk: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _turned: vec2<f32>;\nvar _spreadDir: vec3<f32>;\nvar _pane: vec4<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec4<f32>;\nvar _param2: f32;","var _local: vec3<f32>;\n_colour = vec3<f32>(0f, 0f, 0f);\n_found = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(0.289f, 0f), vec2<f32>(-0.767f, 0.703f), vec2<f32>(0.067f, -0.761f), vec2<f32>(0.766f, 0.999f), vec2<f32>(-0.492f, -0.087f), vec2<f32>(0.943f, -0.6f), vec2<f32>(-0.225f, 0.836f), vec2<f32>(-0.61f, -1.174f), vec2<f32>(0.606f, 0.221f), vec2<f32>(-1.1f, 0.454f), vec2<f32>(0.406f, -0.867f), vec2<f32>(0.414f, 1.321f));\n_disk = _indexable[_e];\n_turned = vec2<f32>(((_disk[0u] * (*_ca)) - (_disk[1u] * (*_sa))), ((_disk[0u] * (*_sa)) + (_disk[1u] * (*_ca))));","_spreadDir = ((*_toFrag) + ((((*_tu) * _turned[0u]) + ((*_tv) * _turned[1u])) * (*_offset)));\n_param = _spreadDir;\nlet _e1 = octEncode((&_param));\nlet _e2 = vec3<f32>(_e1.x, _e1.y, (*_tintLayer));\n_param1 = textureSampleLevel(uPointGlassTints_t, uShared_tint_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z), (*_lod));\n_param2 = (*_clarity);\nlet _e3 = glassUnmix((&_param1), (&_param2));\n_pane = _e3;\n_colour = (_colour + (_pane.xyz * _pane[3u]));\n_found = (_found + _pane[3u]);","continue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nif (_found > 0f) {\n_local = (_colour / vec3(_found));\n} else {\n_local = vec3<f32>(1f, 1f, 1f);\n}\nreturn _local;\n}","fn lampGlassFrost(_tintLayer: ptr<function, f32>, _centreUv: ptr<function, vec2<f32>>, _dist: ptr<function, f32>, _paneDistance: ptr<function, f32>, _base: ptr<function, f32>) -> vec3<f32> {","var _clarity: f32;\nvar _behind: f32;\nvar _frost: f32;\nvar _offset: f32;\nvar _texels: f32;\nlet _e = (*_centreUv);\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_tintLayer));\n_clarity = textureSampleLevel(uPointGlassTints_t, uShared_tint_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).w;\n_behind = max(((*_dist) - (*_paneDistance)), 0f);","_frost = (((((1f - _clarity) * 0.57735f) * _behind) * (*_dist)) / max((*_paneDistance), 0.05f));\n_offset = clamp(_frost, (*_base), ((*_base) * 64f));\n_texels = (((_offset / (*_dist)) * f32(vec2<i32>(textureDimensions(uPointGlassTints_t, 0i)).x)) * 0.282095f);\nreturn vec3<f32>(_offset, log2(max(_texels, 1f)), _clarity);\n}","fn tapStrength(_receiverDistance: ptr<function, f32>, _occluderDistance: ptr<function, f32>, _sourceRadius: ptr<function, f32>) -> f32 {\nvar _spread: f32;\nvar _penumbra: f32;\n_spread = (max(((*_receiverDistance) - (*_occluderDistance)), 0f) / max((*_occluderDistance), 0.05f));\n_penumbra = clamp((((*_sourceRadius) * _spread) * 1.6f), 0f, 1f);\nreturn (1f - (_penumbra * _penumbra));\n}","fn shadowReach(_distance_: ptr<function, f32>, _maxDistance: ptr<function, f32>) -> f32 {\nreturn (1f - smoothstep(((*_maxDistance) * 0.35f), (*_maxDistance), (*_distance_)));\n}","fn lampGlassTap(_sampleDir: ptr<function, vec3<f32>>, _glassLayer: ptr<function, f32>, _dist: ptr<function, f32>, _bias: ptr<function, f32>, _far: ptr<function, f32>, _size: ptr<function, f32>) -> f32 {","var _stored: f32;\nvar _param: vec3<f32>;\nvar _storedDistance: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\n_param = (*_sampleDir);\nlet _e = octEncode((&_param));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_glassLayer));\n_stored = textureSampleLevel(uPointShadows_t, uShared_shadow_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;","if (_stored >= 0.9999f) {\nreturn 0f;","}\n_storedDistance = (_stored * (*_far));\nif (((*_dist) - (*_bias)) <= _storedDistance) {\nreturn 0f;","}\n_param1 = max(((*_dist) - _storedDistance), 0f);","_param2 = (*_far);\nlet _e2 = shadowReach((&_param1), (&_param2));\n_param3 = (*_dist);\n_param4 = _storedDistance;\n_param5 = (*_size);\nlet _e3 = tapStrength((&_param3), (&_param4), (&_param5));\nreturn (_e2 * _e3);\n}","fn lampGlassNear(_tintLayer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _dist: ptr<function, f32>, _radius: ptr<function, f32>) -> bool {\nvar _texels: f32;\nvar _around: vec4<f32>;\nvar _param: vec3<f32>;\n_texels = ((((*_radius) / (*_dist)) * f32(vec2<i32>(textureDimensions(uPointGlassTints_t, 0i)).x)) * 0.282095f);\n_param = (*_toFrag);\nlet _e = octEncode((&_param));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_tintLayer));\n_around = textureSampleLevel(uPointGlassTints_t, uShared_tint_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), (log2(max(_texels, 1f)) + 1f));\nreturn (min(min(_around[0u], _around[1u]), min(_around[2u], _around[3u])) < 0.998f);\n}","fn lampGlassTint(_layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>, _sourceRadius: ptr<function, f32>) -> vec3<f32> {\nvar _dist: f32;\nvar _glassLayer: f32;\nvar _tintLayer: f32;\nvar _param: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;","var _param3: f32;\nvar _bias: f32;\nvar _centreUv: vec2<f32>;\nvar _param4: vec3<f32>;\nvar _paneStored: f32;\nvar _paneDistance: f32;","var _local: f32;\nvar _spread: f32;\nvar _fwd: vec3<f32>;\nvar _lift: vec3<f32>;\nvar _tu: vec3<f32>;\nvar _tv: vec3<f32>;\nvar _alongX: vec3<f32>;\nvar _alongY: vec3<f32>;\nvar _radius: f32;\nvar _widthX: f32;\nvar _widthY: f32;\nvar _penumbra: f32;\nvar _acrossX: vec3<f32>;\nvar _acrossY: vec3<f32>;","var _seenX: f32;\nvar _seenY: f32;\nvar _local1: vec3<f32>;\nvar _local2: vec3<f32>;\nvar _halfX: f32;","var _halfY: f32;\nvar _angle: f32;\nvar _ca: f32;\nvar _sa: f32;\nvar _cover: f32;\nvar _i: i32;\nvar _disk: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _turned: vec2<f32>;\nvar _sampleDir: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: f32;\nvar _param7: f32;\nvar _param8: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _frost: vec3<f32>;\nvar _param11: f32;","var _param12: vec2<f32>;\nvar _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\nvar _colour: vec3<f32>;\nvar _param16: f32;\nvar _param17: vec3<f32>;\nvar _param18: vec3<f32>;","var _param19: vec3<f32>;\nvar _param20: f32;","var _param21: f32;\nvar _param22: f32;\nvar _param23: f32;\nvar _param24: f32;\nif (vec2<i32>(textureDimensions(uPointGlassTints_t, 0i)).x <= 1i) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_dist = length((*_toFrag));\nif (_dist <= (*_near)) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_glassLayer = ((*_layer) + 1f);\n_tintLayer = ((*_layer) * 0.5f);\n_param = _tintLayer;\n_param1 = (*_toFrag);\n_param2 = _dist;\n_param3 = 0.262f;","let _e = lampGlassNear((&_param), (&_param1), (&_param2), (&_param3));\nif !(_e) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_bias = (0.04f + (_dist * 0.015f));\n_param4 = (*_toFrag);\nlet _e1 = octEncode((&_param4));\n_centreUv = _e1;\nlet _e2 = _centreUv;\nlet _e3 = vec3<f32>(_e2.x, _e2.y, _glassLayer);\n_paneStored = textureSampleLevel(uPointShadows_t, uShared_shadow_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), 0f).x;","if (_paneStored >= 0.9999f) {\n_local = _dist;\n} else {\n_local = (_paneStored * (*_far));\n}\n_paneDistance = _local;\n_spread = (max((_dist - _paneDistance), 0f) / max(_paneDistance, 0.05f));\n_fwd = ((*_toFrag) / vec3(_dist));\n_lift = select(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3((abs(_fwd[1u]) < 0.9f)));\n_tu = normalize(cross(_lift, _fwd));\n_tv = cross(_fwd, _tu);\n_alongX = _tu;\n_alongY = _tv;\n_radius = (clamp(((*_sourceRadius) * _spread), 0.01f, 0.25f) + 0.012f);\n_widthX = _radius;\n_widthY = _radius;\n_penumbra = (*_sourceRadius);\nif ((*_halfSize)[0u] > 0f) {\n_acrossX = ((*_right) - (_fwd * dot((*_right), _fwd)));\n_acrossY = ((*_up) - (_fwd * dot((*_up), _fwd)));\n_seenX = length(_acrossX);\n_seenY = length(_acrossY);\nif (_seenX > 0.00001f) {\n_local1 = (_acrossX / vec3(_seenX));","} else {\n_local1 = vec3<f32>(0f, 0f, 0f);\n}\n_alongX = _local1;\nif (_seenY > 0.00001f) {\n_local2 = (_acrossY / vec3(_seenY));\n} else {\n_local2 = vec3<f32>(0f, 0f, 0f);\n}\n_alongY = _local2;\n_halfX = ((*_halfSize)[0u] * _seenX);\n_halfY = ((*_halfSize)[1u] * _seenY);","_widthX = (min((_halfX * _spread), 0.25f) + 0.012f);\n_widthY = (min((_halfY * _spread), 0.25f) + 0.012f);","_penumbra = min(_halfX, _halfY);","}\n_angle = (f32((i32(gl_FragCoord_1[0u]) & 1i)) * 1.1999816f);\n_ca = cos(_angle);\n_sa = sin(_angle);\n_cover = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e4 = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(0.289f, 0f), vec2<f32>(-0.767f, 0.703f), vec2<f32>(0.067f, -0.761f), vec2<f32>(0.766f, 0.999f), vec2<f32>(-0.492f, -0.087f), vec2<f32>(0.943f, -0.6f), vec2<f32>(-0.225f, 0.836f), vec2<f32>(-0.61f, -1.174f), vec2<f32>(0.606f, 0.221f), vec2<f32>(-1.1f, 0.454f), vec2<f32>(0.406f, -0.867f), vec2<f32>(0.414f, 1.321f));\n_disk = _indexable[_e4];\n_turned = vec2<f32>(((_disk[0u] * _ca) - (_disk[1u] * _sa)), ((_disk[0u] * _sa) + (_disk[1u] * _ca)));\n_sampleDir = (((*_toFrag) + (_alongX * (_turned[0u] * _widthX))) + (_alongY * (_turned[1u] * _widthY)));\n_param5 = _sampleDir;\n_param6 = _glassLayer;\n_param7 = _dist;\n_param8 = _bias;\n_param9 = (*_far);\n_param10 = _penumbra;\nlet _e5 = lampGlassTap((&_param5), (&_param6), (&_param7), (&_param8), (&_param9), (&_param10));\n_cover = (_cover + _e5);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nif (_cover <= 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e6 = _widthX;\nlet _e7 = _widthY;\n_param11 = _tintLayer;\n_param12 = _centreUv;\n_param13 = _dist;\n_param14 = _paneDistance;\n_param15 = max(_e6, _e7);\nlet _e8 = lampGlassFrost((&_param11), (&_param12), (&_param13), (&_param14), (&_param15));\n_frost = _e8;\n_param16 = _tintLayer;\n_param17 = (*_toFrag);\n_param18 = _tu;","_param19 = _tv;\n_param20 = _frost[0u];\n_param21 = _frost[1u];\n_param22 = _frost[2u];\n_param23 = _ca;\n_param24 = _sa;","let _e9 = lampGlassColour((&_param16), (&_param17), (&_param18), (&_param19), (&_param20), (&_param21), (&_param22), (&_param23), (&_param24));\n_colour = _e9;\nreturn mix(vec3<f32>(1f, 1f, 1f), _colour, vec3((_cover / f32(max(unnamed_2.uShadowFilterTaps, 1i)))));\n}","fn areaGlassTint(_layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>) -> vec3<f32> {","var _param: f32;\nvar _param1: vec3<f32>;\nvar _param2: f32;","var _param3: f32;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec2<f32>;\nvar _param7: f32;","if GLASS_SHADOWS {","_param = (*_layer);\n_param1 = (*_toFrag);\n_param2 = (*_far);\n_param3 = (*_near);\n_param4 = (*_right);\n_param5 = (*_up);\n_param6 = (*_halfSize);\n_param7 = 0f;\nlet _e = lampGlassTint((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\nreturn _e;","fn areaShadow(_maps_t: texture_2d_array<f32>, _maps_s: sampler, _layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _right: ptr<function, vec3<f32>>, _up: ptr<function, vec3<f32>>, _halfSize: ptr<function, vec2<f32>>) -> f32 {\nvar _dist: f32;\nvar _bias: f32;\nvar _centreStored: f32;\nvar _param: vec3<f32>;\nvar _occluderDistance: f32;\nvar _local: f32;\nvar _spread: f32;\nvar _fwd: vec3<f32>;\nvar _acrossX: vec3<f32>;\nvar _acrossY: vec3<f32>;","var _seenX: f32;\nvar _seenY: f32;\nvar _alongX: vec3<f32>;\nvar _local1: vec3<f32>;\nvar _alongY: vec3<f32>;\nvar _local2: vec3<f32>;\nvar _halfX: f32;","var _halfY: f32;\nvar _widthX: f32;\nvar _widthY: f32;\nvar _angle: f32;\nvar _ca: f32;\nvar _sa: f32;\nvar _lit: f32;\nvar _i: i32;\nvar _disk: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _turned: vec2<f32>;\nvar _sampleDir: vec3<f32>;\nvar _stored: f32;\nvar _param1: vec3<f32>;\nvar _storedDistance: f32;\nvar _reach: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\n_dist = length((*_toFrag));\nif (_dist <= (*_near)) {\nreturn 1f;\n}\n_bias = (0.04f + (_dist * 0.015f));\n_param = (*_toFrag);\nlet _e = octEncode((&_param));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_centreStored = textureSampleLevel(_maps_t, _maps_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\nif (_centreStored >= 0.9999f) {\n_local = _dist;\n} else {\n_local = (_centreStored * (*_far));\n}\n_occluderDistance = _local;\n_spread = (max((_dist - _occluderDistance), 0f) / max(_occluderDistance, 0.05f));\n_fwd = ((*_toFrag) / vec3(_dist));\n_acrossX = ((*_right) - (_fwd * dot((*_right), _fwd)));\n_acrossY = ((*_up) - (_fwd * dot((*_up), _fwd)));\n_seenX = length(_acrossX);\n_seenY = length(_acrossY);\nif (_seenX > 0.00001f) {\n_local1 = (_acrossX / vec3(_seenX));","_angle = (f32((i32(gl_FragCoord_1[0u]) & 1i)) * 1.1999816f);\n_ca = cos(_angle);\n_sa = sin(_angle);\n_lit = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e2 = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(0.289f, 0f), vec2<f32>(-0.767f, 0.703f), vec2<f32>(0.067f, -0.761f), vec2<f32>(0.766f, 0.999f), vec2<f32>(-0.492f, -0.087f), vec2<f32>(0.943f, -0.6f), vec2<f32>(-0.225f, 0.836f), vec2<f32>(-0.61f, -1.174f), vec2<f32>(0.606f, 0.221f), vec2<f32>(-1.1f, 0.454f), vec2<f32>(0.406f, -0.867f), vec2<f32>(0.414f, 1.321f));\n_disk = _indexable[_e2];\n_turned = vec2<f32>(((_disk[0u] * _ca) - (_disk[1u] * _sa)), ((_disk[0u] * _sa) + (_disk[1u] * _ca)));\n_sampleDir = (((*_toFrag) + (_alongX * (_turned[0u] * _widthX))) + (_alongY * (_turned[1u] * _widthY)));\n_param1 = _sampleDir;\nlet _e3 = octEncode((&_param1));\nlet _e4 = vec3<f32>(_e3.x, _e3.y, (*_layer));\n_stored = textureSampleLevel(_maps_t, _maps_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z), 0f).x;\nif (_stored >= 0.9999f) {\n_lit = (_lit + 1f);\ncontinue;\n}\n_storedDistance = (_stored * (*_far));\nif ((_dist - _bias) > _storedDistance) {\n_param2 = max((_dist - _storedDistance), 0f);\n_param3 = (*_far);\nlet _e5 = shadowReach((&_param2), (&_param3));\n_reach = _e5;\nlet _e6 = _reach;\nlet _e7 = _halfX;\nlet _e8 = _halfY;\n_param4 = _dist;","_param5 = _storedDistance;\n_param6 = min(_e7, _e8);\nlet _e9 = tapStrength((&_param4), (&_param5), (&_param6));\n_lit = (_lit + (1f - (_e6 * _e9)));\n} else {\n_lit = (_lit + 1f);\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (_lit / f32(max(unnamed_2.uShadowFilterTaps, 1i)));\n}","fn pointShadow(_maps_t: texture_2d_array<f32>, _maps_s: sampler, _layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _sourceRadius: ptr<function, f32>) -> f32 {\nvar _dist: f32;\nvar _bias: f32;\nvar _centreStored: f32;\nvar _param: vec3<f32>;\nvar _occluderDistance: f32;\nvar _local: f32;\nvar _spread: f32;\nvar _radius: f32;\nvar _fwd: vec3<f32>;\nvar _up: vec3<f32>;\nvar _tu: vec3<f32>;\nvar _tv: vec3<f32>;\nvar _angle: f32;\nvar _ca: f32;\nvar _sa: f32;\nvar _lit: f32;\nvar _i: i32;\nvar _disk: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _turned: vec2<f32>;\nvar _sampleDir: vec3<f32>;\nvar _stored: f32;\nvar _param1: vec3<f32>;\nvar _storedDistance: f32;\nvar _reach: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\n_dist = length((*_toFrag));\nif (_dist <= (*_near)) {\nreturn 1f;\n}\n_bias = (0.04f + (_dist * 0.015f));\n_param = (*_toFrag);\nlet _e = octEncode((&_param));\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_layer));\n_centreStored = textureSampleLevel(_maps_t, _maps_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).x;\nif (_centreStored >= 0.9999f) {\n_local = _dist;\n} else {\n_local = (_centreStored * (*_far));\n}\n_occluderDistance = _local;\n_spread = (max((_dist - _occluderDistance), 0f) / max(_occluderDistance, 0.05f));\n_radius = (clamp(((*_sourceRadius) * _spread), 0.01f, 0.25f) + 0.012f);\n_fwd = normalize((*_toFrag));\n_up = select(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3((abs(_fwd[1u]) < 0.9f)));\n_tu = normalize(cross(_up, _fwd));\n_tv = cross(_fwd, _tu);\n_angle = (f32((i32(gl_FragCoord_1[0u]) & 1i)) * 1.1999816f);\n_ca = cos(_angle);\n_sa = sin(_angle);\n_lit = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e2 = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(0.289f, 0f), vec2<f32>(-0.767f, 0.703f), vec2<f32>(0.067f, -0.761f), vec2<f32>(0.766f, 0.999f), vec2<f32>(-0.492f, -0.087f), vec2<f32>(0.943f, -0.6f), vec2<f32>(-0.225f, 0.836f), vec2<f32>(-0.61f, -1.174f), vec2<f32>(0.606f, 0.221f), vec2<f32>(-1.1f, 0.454f), vec2<f32>(0.406f, -0.867f), vec2<f32>(0.414f, 1.321f));\n_disk = _indexable[_e2];\n_turned = vec2<f32>(((_disk[0u] * _ca) - (_disk[1u] * _sa)), ((_disk[0u] * _sa) + (_disk[1u] * _ca)));\n_sampleDir = ((*_toFrag) + (((_tu * _turned[0u]) + (_tv * _turned[1u])) * _radius));\n_param1 = _sampleDir;\nlet _e3 = octEncode((&_param1));\nlet _e4 = vec3<f32>(_e3.x, _e3.y, (*_layer));\n_stored = textureSampleLevel(_maps_t, _maps_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z), 0f).x;\nif (_stored >= 0.9999f) {\n_lit = (_lit + 1f);\ncontinue;\n}\n_storedDistance = (_stored * (*_far));\nif ((_dist - _bias) > _storedDistance) {\n_param2 = max((_dist - _storedDistance), 0f);\n_param3 = (*_far);\nlet _e5 = shadowReach((&_param2), (&_param3));\n_reach = _e5;\nlet _e6 = _reach;\n_param4 = _dist;","_param5 = _storedDistance;\n_param6 = (*_sourceRadius);\nlet _e7 = tapStrength((&_param4), (&_param5), (&_param6));\n_lit = (_lit + (1f - (_e6 * _e7)));\n} else {\n_lit = (_lit + 1f);\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn (_lit / f32(max(unnamed_2.uShadowFilterTaps, 1i)));\n}","fn pointGlassTint(_layer: ptr<function, f32>, _toFrag: ptr<function, vec3<f32>>, _far: ptr<function, f32>, _near: ptr<function, f32>, _sourceRadius: ptr<function, f32>) -> vec3<f32> {","_param = (*_layer);\n_param1 = (*_toFrag);\n_param2 = (*_far);\n_param3 = (*_near);\n_param4 = vec3<f32>(0f, 0f, 0f);\n_param5 = vec3<f32>(0f, 0f, 0f);\n_param6 = vec2<f32>(0f, 0f);\n_param7 = (*_sourceRadius);\nlet _e = lampGlassTint((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5), (&_param6), (&_param7));\nreturn _e;","var _param121: vec3<f32>;\nvar _param122: f32;\nvar _param123: vec3<f32>;\nvar _param124: f32;\nvar _param125: bool;\nvar _param126: vec3<f32>;\nvar _param127: vec3<f32>;\nvar _toLight: vec3<f32>;\nvar _dist: f32;\nvar _coneFalloff: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window1: f32;\nvar _ndl1: f32;\nvar _backNdl: f32;\nvar _local7: f32;\nvar _shadowWeight: f32;\nvar _grazing: f32;\nvar _normalOffset: f32;\nvar _receiverPoint: vec3<f32>;\nvar _local8: vec3<f32>;\nvar _occl: f32;","var _shadowRead: i32;\nvar _layer: i32;\nvar _local9: i32;\nvar _staticGlass: vec3<f32>;\nvar _liveGlass: vec3<f32>;\nvar _param128: f32;\nvar _param129: vec3<f32>;\nvar _param130: f32;\nvar _param131: f32;\nvar _param132: f32;\nvar _param133: f32;\nvar _param134: vec3<f32>;\nvar _param135: f32;\nvar _param136: f32;\nvar _param137: f32;\nvar _liveOccl: f32;\nvar _liveWeight: f32;\nvar _liveLayer: i32;\nvar _local10: i32;\nvar _param138: f32;\nvar _param139: vec3<f32>;\nvar _param140: f32;\nvar _param141: f32;\nvar _param142: f32;\nvar _param143: f32;","var _param144: vec3<f32>;\nvar _param145: f32;\nvar _param146: f32;\nvar _param147: f32;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local11: f32;\nvar _param148: vec3<f32>;\nvar _param149: f32;\nvar _param150: f32;","var _lampModelLight: vec3<f32>;\nvar _param151: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param152: vec3<f32>;\nvar _param153: f32;\nvar _param154: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local12: f32;\nvar _param155: f32;\nvar _param156: f32;\nvar _param157: f32;\nvar _param158: f32;\nvar _param159: f32;\nvar _param160: f32;\nvar _param161: f32;\nvar _param162: f32;\nvar _param163: f32;\nvar _param164: f32;\nvar _lampHighlight: vec3<f32>;\nvar _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param165: vec3<f32>;\nvar _param166: vec3<f32>;\nvar _param167: vec3<f32>;\nvar _param168: vec2<f32>;\nvar _param169: vec2<f32>;\nvar _signedForm: f32;\nvar _param170: vec3<f32>;\nvar _param171: vec3<f32>;\nvar _param172: vec3<f32>;\nvar _param173: vec3<f32>;","var _param174: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local13: f32;","var _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _areaCentreVec: vec3<f32>;\nvar _areaCentreDist: f32;\nvar _areaCentreNdl: f32;\nvar _local14: f32;\nvar _areaGrazing: f32;\nvar _areaNormalOffset: f32;\nvar _areaShadowFrom: vec3<f32>;\nvar _areaLayer: i32;\nvar _param175: f32;\nvar _param176: vec3<f32>;\nvar _param177: f32;\nvar _param178: f32;\nvar _param179: vec3<f32>;\nvar _param180: vec3<f32>;\nvar _param181: vec2<f32>;\nvar _param182: f32;\nvar _param183: vec3<f32>;\nvar _param184: f32;\nvar _param185: f32;\nvar _param186: vec3<f32>;","var _param187: vec3<f32>;\nvar _param188: vec2<f32>;\nvar _areaLiveLayer: i32;\nvar _param189: f32;\nvar _param190: vec3<f32>;\nvar _param191: f32;\nvar _param192: f32;\nvar _param193: vec3<f32>;\nvar _param194: vec3<f32>;\nvar _param195: vec2<f32>;\nvar _param196: f32;\nvar _param197: vec3<f32>;\nvar _param198: f32;\nvar _param199: f32;\nvar _param200: vec3<f32>;\nvar _param201: vec3<f32>;\nvar _param202: vec2<f32>;\nvar _param203: vec3<f32>;\nvar _param204: vec3<f32>;\nvar _param205: vec3<f32>;\nvar _param206: vec2<f32>;\nvar _param207: vec3<f32>;\nvar _param208: f32;\nvar _param209: f32;\nvar _param210: vec3<f32>;\nvar _param211: vec3<f32>;\nvar _param212: vec3<f32>;\nvar _param213: f32;\nvar _param214: vec3<f32>;\nvar _param215: f32;\nvar _param216: bool;","var _param217: vec3<f32>;\nvar _param218: vec3<f32>;\nvar _lampOpenFloor: vec3<f32>;","var _lampShade: vec3<f32>;\nvar _param219: vec3<f32>;\nvar _param220: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param221: vec3<f32>;\nvar _param222: vec3<f32>;\nvar _local15: vec3<f32>;\nvar _param223: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local16: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param224: vec3<f32>;\nvar _fxGlow: f32;\nvar _local17: f32;","var _param225: f32;","var _param226: vec2<f32>;\nvar _param227: vec3<f32>;","var _inside: vec3<f32>;\nvar _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param228: f32;\nvar _param229: f32;\nvar _param230: vec3<f32>;","var _param231: f32;","var _param232: vec3<f32>;\nvar _param233: f32;\nvar _glow: vec3<f32>;\nvar _param234: f32;\nvar _param235: f32;","var _param236: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local18: vec3<f32>;\nvar _param237: vec3<f32>;\nvar _refractN: vec3<f32>;\nvar _param238: vec3<f32>;\nvar _param239: vec3<f32>;\nvar _param240: vec2<f32>;\nvar _param241: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param242: vec3<f32>;\nvar _param243: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param244: vec3<f32>;\nvar _alpha: f32;\nvar _z: f32;\nvar _falloff1: f32;","var _param245: vec3<f32>;\nvar _param246: vec3<f32>;\nvar _param247: f32;\nvar _param248: f32;","var _param249: f32;","_param126 = _lampOpen;\n_param127 = _lampShadowed;\nareaLightAdd((&_param112), (&_param113), (&_param114), (&_param115), (&_param116), (&_param117), (&_param118), (&_param119), (&_param120), (&_param121), (&_param122), (&_param123), (&_param124), (&_param125), (&_param126), (&_param127));\n_lampOpen = _param126;\n_lampShadowed = _param127;\n}\ncontinue;\n}\nif (_lightWeight < 0f) {\n_lightWeight = (-(_lightWeight) * (1f - _driftShare));\n}\n_toLight = (_lightPos - vWorldPos_1);\n_dist = length(_toLight);\n_coneFalloff = smoothstep(_lightCone[1u], _lightCone[0u], dot((-(_toLight) / vec3(max(_dist, 0.0001f))), _lightDir));\nif (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif (unnamed_2.uLightFalloff == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local7 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local7 = 0f;\n}\n_backNdl = _local7;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_grazing = (1f - _ndl1);\n_normalOffset = ((((0.06f + (_dist * 0.05f)) * _grazing) * _grazing) + 0.02f);\nlet _e100 = vWorldPos_1;\nif ((_thin > 0f) && (_ndl1 <= 0f)) {\n_local8 = -(_n);","} else {\n_local8 = _n;\n}\n_receiverPoint = (_e100 + (_local8 * _normalOffset));\n_occl = 1f;","_shadowRead = clamp(_shadowSlot, 0i, 15i);\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local9 = (unnamed_2.uPointShadowLayer[_shadowRead][0u]);\n} else {\n_local9 = -1i;\n}\n_layer = _local9;\n_staticGlass = vec3<f32>(1f, 1f, 1f);","_liveGlass = vec3<f32>(1f, 1f, 1f);","if ((_layer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e101 = _receiverPoint;\nlet _e102 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e103 = _shadowRead;\nlet _e104 = _shadowRead;\nlet _e105 = _shadowRead;\n_param128 = f32(_layer);\n_param129 = (_e101 - _e102.xyz);\n_param130 = (unnamed_2.uPointShadowProjection[_e103][3u]);\n_param131 = (unnamed_2.uPointShadowNear[_e104][0u]);\n_param132 = (unnamed_2.uPointShadowSize[_e105][0u]);\nlet _e106 = pointGlassTint((&_param128), (&_param129), (&_param130), (&_param131), (&_param132));\n_staticGlass = _e106;\nlet _e107 = _receiverPoint;\nlet _e108 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e109 = _shadowRead;\nlet _e110 = _shadowRead;\nlet _e111 = _shadowRead;\n_param133 = f32(_layer);\n_param134 = (_e107 - _e108.xyz);\n_param135 = (unnamed_2.uPointShadowProjection[_e109][3u]);\n_param136 = (unnamed_2.uPointShadowNear[_e110][0u]);\n_param137 = (unnamed_2.uPointShadowSize[_e111][0u]);","let _e112 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param133), (&_param134), (&_param135), (&_param136), (&_param137));\n_occl = mix(1f, _e112, (unnamed_2.uPointShadowWeight[_shadowRead][0u]));\n}\n_liveOccl = 1f;\n_liveWeight = 0f;\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local10 = (unnamed_2.uLivePointShadowLayer[_shadowRead][0u]);","} else {\n_local10 = -1i;\n}\n_liveLayer = _local10;","if ((_liveLayer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e113 = _receiverPoint;\nlet _e114 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e115 = _shadowRead;\nlet _e116 = _shadowRead;\nlet _e117 = _shadowRead;\n_param138 = f32(_liveLayer);\n_param139 = (_e113 - _e114.xyz);","_param140 = (unnamed_2.uLivePointShadowProjection[_e115][3u]);\n_param141 = (unnamed_2.uLivePointShadowNear[_e116][0u]);\n_param142 = (unnamed_2.uLivePointShadowSize[_e117][0u]);\nlet _e118 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param138), (&_param139), (&_param140), (&_param141), (&_param142));\n_liveOccl = _e118;\n_liveWeight = (unnamed_2.uLivePointShadowWeight[_shadowRead][0u]);\nlet _e119 = _receiverPoint;\nlet _e120 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e121 = _shadowRead;\nlet _e122 = _shadowRead;\nlet _e123 = _shadowRead;\n_param143 = f32(_liveLayer);\n_param144 = (_e119 - _e120.xyz);\n_param145 = (unnamed_2.uLivePointShadowProjection[_e121][3u]);\n_param146 = (unnamed_2.uLivePointShadowNear[_e122][0u]);\n_param147 = (unnamed_2.uLivePointShadowSize[_e123][0u]);","let _e124 = pointGlassTint((&_param143), (&_param144), (&_param145), (&_param146), (&_param147));\n_liveGlass = _e124;\n}\n_occl = (_occl * mix(1f, _liveOccl, _liveWeight));\n_lampGlass = (mix(vec3<f32>(1f, 1f, 1f), _staticGlass, vec3((unnamed_2.uPointShadowWeight[_shadowRead][0u]))) * mix(vec3<f32>(1f, 1f, 1f), _liveGlass, vec3(_liveWeight)));\n_shaded = mix(1f, _occl, _shadowWeight);\n_iesRow = max(_iesProfile, 0f);\n_iesRay = (-(_toLight) / vec3(max(_dist, 0.0001f)));\n_iesU = 0f;","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e125 = (_lightExponent > 0f);\n_phi14 = _e125;\nif !(_e125) {\n_phi14 = (unnamed_2.uLightFalloff == 1i);\n}\nif _phi14 {\n_local11 = _falloff;\n} else {\n_local11 = (_falloff * _falloff);","}\n_shape = ((_local11 * _coneFalloff) * _photometric);","_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param148 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param149 = _lightSourceRadius;\n_param150 = _dist;\nmodelLight((&_param148), (&_param149), (&_param150));\n_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e126 = mDiffuse;\n_param151 = _shaded;\nlet _e127 = modelShade((&_param151));\n_lampShadowed = (_lampShadowed + ((((_e126 * _e127) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e128 = _toEyeLamp;","let _e129 = _lampHalfway;\n_param152 = _specColor;\n_param153 = max(dot(_e128, _e129), 0f);\n_param154 = _metal;\nlet _e130 = highlightTint((&_param152), (&_param153), (&_param154));\n_lampSpec = _e130;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e131 = physicalSpecular();\nif _e131 {\nlet _e132 = _n;\nlet _e133 = _toEyeLamp;\n_param155 = _lampNdh;\n_param156 = _ndl1;\n_param157 = dot(_e132, _e133);\n_param158 = _surfaceRoughness;\n_param159 = _lightSourceRadius;\n_param160 = _dist;\nlet _e134 = physicalLobe((&_param155), (&_param156), (&_param157), (&_param158), (&_param159), (&_param160));\n_local12 = _e134;\n} else {\n_param161 = _lampNdh;\n_param162 = _surfaceRoughness;","_param163 = _lightSourceRadius;\n_param164 = _dist;\nlet _e135 = sphereLobe((&_param161), (&_param162), (&_param163), (&_param164));\n_local12 = _e135;\n}\n_lampLobe = _local12;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_lampShadowed = (_lampShadowed + ((_lampHighlight * _shaded) * _lampGlass));\n}\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_slot = (_slot + 1i);\n}\n}\n_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e136 = _a;\n_param165 = _seenCentre1;\n_param166 = _right;\n_param167 = _up;\n_param168 = _seenHalf1;\n_param169 = unnamed_2.uAreaLightSize[_e136].zw;","let _e137 = areaBarnDoors((&_param165), (&_param166), (&_param167), (&_param168), (&_param169));\n_seenCentre1 = _param165;\n_seenHalf1 = _param168;\nif !(_e137) {\ncontinue;\n}\n_param170 = _n;\n_param171 = _seenCentre1;\n_param172 = _right;\n_param173 = _up;\n_param174 = _seenHalf1;\nlet _e138 = areaSignedForm((&_param170), (&_param171), (&_param172), (&_param173), (&_param174));\n_signedForm = _e138;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local13 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local13 = 0f;\n}\n_backForm = _local13;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_areaCentreVec = (_centre - vWorldPos_1);\n_areaCentreDist = length(_areaCentreVec);","if (_areaCentreDist > 0.0001f) {","_local14 = max(dot(_n, (_areaCentreVec / vec3(_areaCentreDist))), 0f);\n} else {\n_local14 = 0f;\n}\n_areaCentreNdl = _local14;\n_areaGrazing = (1f - _areaCentreNdl);\n_areaNormalOffset = ((((0.06f + (_areaCentreDist * 0.05f)) * _areaGrazing) * _areaGrazing) + 0.02f);\n_areaShadowFrom = ((vWorldPos_1 + (_n * _areaNormalOffset)) - _centre);\n_areaLayer = (unnamed_2.uAreaShadowLayer[_a][0u]);\nif (_areaLayer >= 0i) {\nlet _e139 = _a;\nlet _e140 = _a;\n_param175 = f32(_areaLayer);\n_param176 = _areaShadowFrom;\n_param177 = (unnamed_2.uAreaShadowFar[_e139][0u]);\n_param178 = (unnamed_2.uAreaShadowNear[_e140][0u]);\n_param179 = _right;\n_param180 = _up;\n_param181 = _halfSize;\nlet _e141 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param175), (&_param176), (&_param177), (&_param178), (&_param179), (&_param180), (&_param181));\n_areaOccl = mix(1f, _e141, (unnamed_2.uAreaShadowWeight[_a][0u]));\nlet _e142 = _a;\nlet _e143 = _a;\n_param182 = f32(_areaLayer);\n_param183 = _areaShadowFrom;\n_param184 = (unnamed_2.uAreaShadowFar[_e142][0u]);\n_param185 = (unnamed_2.uAreaShadowNear[_e143][0u]);\n_param186 = _right;\n_param187 = _up;\n_param188 = _halfSize;\nlet _e144 = areaGlassTint((&_param182), (&_param183), (&_param184), (&_param185), (&_param186), (&_param187), (&_param188));\n_areaGlass = mix(vec3<f32>(1f, 1f, 1f), _e144, vec3((unnamed_2.uAreaShadowWeight[_a][0u])));\n}\n_areaLiveLayer = (unnamed_2.uLiveAreaShadowLayer[_a][0u]);\nif (_areaLiveLayer >= 0i) {\nlet _e145 = _a;","let _e146 = _a;\n_param189 = f32(_areaLiveLayer);","_param190 = _areaShadowFrom;\n_param191 = (unnamed_2.uLiveAreaShadowFar[_e145][0u]);\n_param192 = (unnamed_2.uLiveAreaShadowNear[_e146][0u]);\n_param193 = _right;\n_param194 = _up;\n_param195 = _halfSize;\nlet _e147 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param189), (&_param190), (&_param191), (&_param192), (&_param193), (&_param194), (&_param195));\n_areaOccl = (_areaOccl * mix(1f, _e147, (unnamed_2.uLiveAreaShadowWeight[_a][0u])));\nlet _e148 = _a;\nlet _e149 = _a;\n_param196 = f32(_areaLiveLayer);","_param197 = _areaShadowFrom;\n_param198 = (unnamed_2.uLiveAreaShadowFar[_e148][0u]);\n_param199 = (unnamed_2.uLiveAreaShadowNear[_e149][0u]);\n_param200 = _right;\n_param201 = _up;\n_param202 = _halfSize;","let _e150 = areaGlassTint((&_param196), (&_param197), (&_param198), (&_param199), (&_param200), (&_param201), (&_param202));\n_areaGlass = (_areaGlass * mix(vec3<f32>(1f, 1f, 1f), _e150, vec3((unnamed_2.uLiveAreaShadowWeight[_a][0u]))));","}\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e151 = _a;\n_param203 = _seenCentre1;\n_param204 = _right;\n_param205 = _up;","_param206 = _seenHalf1;\n_param207 = unnamed_2.uAreaLightColor[_e151];\n_param208 = _form;\n_param209 = _areaOccl;\n_param210 = _areaGlass;","_param211 = _n;\n_param212 = _albedo;\n_param213 = _metal;\n_param214 = _specColor;\n_param215 = _surfaceRoughness;\n_param216 = _modelled;\n_param217 = _lampOpen;\n_param218 = _lampShadowed;\nareaLightAdd((&_param203), (&_param204), (&_param205), (&_param206), (&_param207), (&_param208), (&_param209), (&_param210), (&_param211), (&_param212), (&_param213), (&_param214), (&_param215), (&_param216), (&_param217), (&_param218));","_lampOpen = _param217;\n_lampShadowed = _param218;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}\n_lampOpenFloor = max(_lampOpen, vec3<f32>(0.000001f, 0.000001f, 0.000001f));\n_lampShade = (_lampShadowed / _lampOpenFloor);","_lampShade = clamp((_lampShade - (dpdx(_lampShade) * (f32((i32(gl_FragCoord_1[0u]) & 1i)) - 0.5f))), vec3(0f), vec3(1f));\n_lit = (_lit + (_lampOpenFloor * _lampShade));\nif (_driftShare > 0f) {\nif _seesBehind {\nlet _e152 = _n;\n_param219 = vWorldPos_1;\n_param220 = -(_e152);\nlet _e153 = driftLightIrradiance((&_param219), (&_param220));\n_glassGlow = (_glassGlow + (_e153 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param221 = vWorldPos_1;\n_param222 = _n;\nlet _e154 = driftLightIrradiance((&_param221), (&_param222));\n_driftField = _e154;\nif _modelled {\n_param223 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));","let _e155 = modelIrradiance((&_param223));\n_local15 = _e155;\n} else {\n_local15 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local15);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local16 = _albedo;\n} else {\n_local16 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local16;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param224 = _surfaceAt;\nlet _e156 = emissiveTexel((&_param224));\n_emissiveMapped = (_e156 * unnamed_1.uEmissiveScale);","let _e157 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e157);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param225 = _surfaceAt[2u];\nlet _e158 = fxEmission((&_param225));\n_local17 = _e158;\n} else {\n_local17 = 1f;\n}\n_fxGlow = _local17;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param226 = _surfaceAt.xy;\n_param227 = _n;\nlet _e159 = overlayGlow((&_param226), (&_param227));\n_lit = (_lit + _e159);","if (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param228 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param229 = vWorldPos_1[1u];\nlet _e160 = mediumFog((&_param228), (&_param229));\n_fog = _e160;\n}\nlet _e161 = modelDiffuseAlone();\nif _e161 {\n_param230 = (_diffuseAlone * _ormOcclusion);\n_param231 = _fog;\nlet _e162 = modelDiffuseOut((&_param230), (&_param231));\n_param232 = _e162;\n_param233 = 65504f;\nlet _e163 = heldLight((&_param232), (&_param233));\nlet _e164 = skinProfileCode();\noutColor = vec4<f32>(_e163.x, _e163.y, _e163.z, _e164);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e165 = vWorldPos_1;","let _e166 = unnamed_2.uCameraPos;\n_param234 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param235 = vWorldPos_1[1u];\n_param236 = normalize((_e165 - _e166));\nlet _e167 = mediumGlow((&_param234), (&_param235), (&_param236));\n_glow = _e167;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local18 = (_lit * (1f - _fog));\n} else {\nlet _e168 = _lit;\nlet _e169 = mediumColor();\n_local18 = (mix(_e168, _e169, vec3(_fog)) + _glow);\n}\n_param237 = _local18;\nlet _e170 = applyOutputTransform((&_param237));\n_shaded1 = _e170;\nif ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e171 = (unnamed_1.uLightingEnabled == 0i);\n_phi15 = _e171;","if _e171 {\n_phi15 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi15 {\n_param238 = _refractN;\n_param239 = _surfaceAt;\n_param240 = _frameAt;","_param241 = _frameTangents;\nlet _e172 = normalMapped((&_param238), (&_param239), (&_param240), (&_param241));\n_refractN = _e172;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e173 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e173[0].xyz, _e173[1].xyz, _e173[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param242 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param243 = 65504f;\nlet _e174 = heldLight((&_param242), (&_param243));\n_behind = _e174;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e175 = _shaded1;","let _e176 = _seen;\nlet _e177 = unnamed_1.uGlassTint;\nlet _e178 = _glassTransmission;\nlet _e179 = _fresnel1;\n_param244 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e180 = applyOutputTransform((&_param244));\n_shaded1 = (mix(_e175, (_e176 * _e177.xyz), vec3((_e178 * (1f - _e179)))) + _e180);\n} else {\n_shaded1 = _seen;\n}\n}\n_alpha = ((unnamed_1.uOpacity * _coverage) * select(vAlpha_1, 1f, (unnamed_1.uWriteMode[2u] != 0f)));\nif (unnamed_1.uWriteMode[0u] != 0f) {\n_z = (distance(vWorldPos_1, unnamed_2.uCameraPos) / 200f);\n_falloff1 = (0.03f / (0.00001f + (((_z * _z) * _z) * _z)));","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e181 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e181.x, _e181.y, _e181.z, (_alpha * _w));\nreturn;\n}","_param245 = _reflectedProbe;\n_param246 = _reflectedTint;\n_param247 = _reflectedRoughness;\n_param248 = _ormOcclusion;\n_param249 = _fog;\nreflectionSurfaceOut((&_param245), (&_param246), (&_param247), (&_param248), (&_param249));","let _e182 = _shaded1;\noutColor = vec4<f32>(_e182.x, _e182.y, _e182.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uPeeledShadowEnabled: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","@id(5) override MOVING_SUN: bool = true;\n@id(0) override GLASS_SHADOWS: bool = true;\n@id(6) override MODEL_ANISOTROPIC: bool = false;\n@id(7) override MODEL_HAIR: bool = false;\n@id(8) override MODEL_SKIN: bool = false;\n@id(9) override MODEL_EYE: bool = false;\n@id(15) override MODEL_FINISH: bool = false;\n@id(11) override SKIN_DIFFUSE: bool = false;\n@id(12) override SKIN_ALBEDO: bool = false;\n@id(14) override PHYSICAL_SPECULAR: bool = true;\n@id(10) override SKIN_SCREEN: bool = false;\n@id(13) override MODEL_LIGHTMAP: bool = false;\n@id(21) override LAYER_LOOKS: bool = true;\n@id(19) override WORLD_UVS: bool = true;\n@id(20) override LAYERED: bool = true;\n@id(23) override EMISSIVE_FLOW: bool = true;\n@id(3) override SURFACE_EFFECTS: bool = true;\n@id(16) override SURFACE_OVERLAY: bool = true;\n@id(22) override SURFACE_DETAIL: bool = true;\n@id(24) override IRIDESCENT_OVERLAY: bool = true;\n@id(25) override BASE_DECALS: bool = true;\n@id(17) override REFLECTION_SURFACE: bool = false;\n@id(4) override DRIFT_LIGHT: bool = true;\n@id(1) override CLUSTERED_LIGHTS: bool = true;\n@id(2) override LIGHT_FIXTURES: bool = true;\n@id(18) override REFLECTION_MAPS: bool = true;","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(48) \nvar uClusterTable_t: texture_2d<u32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(44) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uSunGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_tint_s: sampler;\n@group(0) @binding(52) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(53) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(51) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(54) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(55) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(49) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(50) \nvar uFixtureAtlas_s: sampler;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> vEmissive_1: f32;\nvar<private> vThickness_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","fn movingSunSpan() -> f32 {\nreturn unnamed_2.uMovingShadowDepthSpan;\n}","fn sunMapFade(_p: ptr<function, vec3<f32>>) -> f32 {\nvar _fromCentre: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nlet _e = ((*_p)[2u] > 1f);\n_phi = _e;\nif !(_e) {\n_phi = ((*_p)[0u] < 0f);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = ((*_p)[0u] > 1f);\n}\nlet _e2 = _phi1;\n_phi2 = _e2;\nif !(_e2) {\n_phi2 = ((*_p)[1u] < 0f);\n}\nlet _e3 = _phi2;\n_phi3 = _e3;\nif !(_e3) {\n_phi3 = ((*_p)[1u] > 1f);\n}\nif _phi3 {\nreturn 0f;","}\n_fromCentre = (abs(((*_p).xy - vec2(0.5f))) * 2f);","return ((1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u]))) * (1f - smoothstep(0.9f, 1f, (*_p)[2u])));\n}","fn sunGlassLayer(_p: ptr<function, vec3<f32>>, _paneLayer: ptr<function, f32>, _tintLayer: ptr<function, f32>, _bias: ptr<function, f32>, _texel: ptr<function, f32>, _uvPerMetre: ptr<function, f32>, _span: ptr<function, f32>) -> vec3<f32> {\nvar _tintSize: f32;\nvar _clarity: f32;\nvar _behind: f32;\nvar _radius: f32;\nvar _lod: f32;\nvar _cover: f32;\nvar _colour: vec3<f32>;\nvar _found: f32;\nvar _i: i32;\nvar _offset: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _edgeUv: vec2<f32>;\nvar _pane: vec4<f32>;\nvar _param: vec4<f32>;\nvar _param1: f32;\nvar _taps: f32;\nvar _local: vec3<f32>;\n_tintSize = f32(vec2<i32>(textureDimensions(uSunGlassTints_t, 0i)).x);\nlet _e = (*_p).xy;\nlet _e1 = vec3<f32>(_e.x, _e.y, (*_tintLayer));\n_clarity = textureSampleLevel(uSunGlassTints_t, uShared_tint_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), 0f).w;\nlet _e2 = (*_p).xy;\nlet _e3 = vec3<f32>(_e2.x, _e2.y, (*_paneLayer));\n_behind = (max(((*_p)[2u] - textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), 0f).x), 0f) * (*_span));\n_radius = clamp(((((1f - _clarity) * 0.57735f) * _behind) * (*_uvPerMetre)), (*_texel), ((*_texel) * 64f));\n_lod = log2(max((_radius * _tintSize), 1f));\n_cover = 0f;\n_colour = vec3<f32>(0f, 0f, 0f);\n_found = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e4 = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(-0.326f, -0.406f), vec2<f32>(0.519f, 0.767f), vec2<f32>(0.962f, -0.195f), vec2<f32>(-0.696f, 0.457f), vec2<f32>(-0.84f, -0.074f), vec2<f32>(0.185f, -0.893f), vec2<f32>(0.896f, 0.412f), vec2<f32>(-0.203f, 0.621f), vec2<f32>(0.473f, -0.48f), vec2<f32>(0.507f, 0.064f), vec2<f32>(-0.322f, -0.933f), vec2<f32>(-0.792f, -0.598f));\n_offset = _indexable[_e4];\n_edgeUv = ((*_p).xy + (_offset * (*_texel)));","let _e5 = _edgeUv;\nlet _e6 = vec3<f32>(_e5.x, _e5.y, (*_paneLayer));\n_cover = (_cover + select(0f, 1f, ((*_p)[2u] > (textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e6.x, _e6.y), i32(_e6.z), 0f).x + (*_bias)))));\nlet _e7 = ((*_p).xy + (_offset * _radius));\nlet _e8 = vec3<f32>(_e7.x, _e7.y, (*_tintLayer));\n_param = textureSampleLevel(uSunGlassTints_t, uShared_tint_s, vec2<f32>(_e8.x, _e8.y), i32(_e8.z), _lod);\n_param1 = _clarity;\nlet _e9 = glassUnmix((&_param), (&_param1));\n_pane = _e9;\n_colour = (_colour + (_pane.xyz * _pane[3u]));\n_found = (_found + _pane[3u]);","continue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_taps = f32(max(unnamed_2.uShadowFilterTaps, 1i));\nif (_found > 0f) {\n_local = (_colour / vec3(_found));\n} else {\n_local = vec3<f32>(1f, 1f, 1f);\n}\nreturn mix(vec3<f32>(1f, 1f, 1f), _local, vec3((_cover / _taps)));\n}","fn movingSunAt() -> vec3<f32> {\nvar _l: vec4<f32>;\nlet _e = vWorldPos_1;\n_l = (unnamed_2.uMovingLightViewProj * vec4<f32>(_e.x, _e.y, _e.z, 1f));\nreturn (((_l.xyz / vec3(_l[3u])) * 0.5f) + vec3(0.5f));\n}","fn sunGlassLookup(_directionalNdl: ptr<function, f32>) -> vec3<f32> {\nvar _p: vec3<f32>;\nvar _uvPerMetre: f32;\nvar _pm: vec3<f32>;\nvar _movingPerMetre: f32;\nvar _fromCentre: vec2<f32>;\nvar _edgeFade: f32;\nvar _shadowSlope: f32;\nvar _lowElevationFade: f32;\nvar _strength: f32;","var _bias: f32;\nvar _texel: f32;\nvar _staticTint: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _param5: f32;\nvar _param6: f32;\nvar _movingTint: vec3<f32>;","var _local: vec3<f32>;\nvar _local1: f32;\nvar _local2: f32;\nvar _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _param11: f32;","var _param12: f32;\nvar _param13: f32;\nvar _param14: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nvar _phi4: bool;\nvar _phi5: bool;\n_p = (vLightPos_1.xyz / vec3(vLightPos_1[3u]));\n_p = ((_p * 0.5f) + vec3(0.5f));\n_uvPerMetre = (length(dpdx(_p.xy)) / max(length(dpdx(vWorldPos_1)), 0.000001f));\n_pm = _p;\n_movingPerMetre = _uvPerMetre;","if MOVING_SUN {","let _e = movingSunAt();","_pm = _e;\n_movingPerMetre = (length(dpdx(_pm.xy)) / max(length(dpdx(vWorldPos_1)), 0.000001f));","let _e1 = (unnamed_2.uShadowStrength <= 0f);\n_phi = _e1;\nif !(_e1) {\n_phi = (vec2<i32>(textureDimensions(uSunGlassTints_t, 0i)).x <= 1i);\n}\nif _phi {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nif ((*_directionalNdl) <= 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\nlet _e2 = (_p[2u] > 1f);\n_phi1 = _e2;\nif !(_e2) {\n_phi1 = (_p[0u] < 0f);\n}\nlet _e3 = _phi1;","_phi2 = _e3;","if !(_e3) {\n_phi2 = (_p[0u] > 1f);\n}\nlet _e4 = _phi2;\n_phi3 = _e4;\nif !(_e4) {\n_phi3 = (_p[1u] < 0f);\n}\nlet _e5 = _phi3;\n_phi4 = _e5;","if !(_e5) {","_phi4 = (_p[1u] > 1f);\n}\nif _phi4 {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_fromCentre = (abs((_p.xy - vec2(0.5f))) * 2f);\n_edgeFade = (1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u])));\n_edgeFade = (_edgeFade * (1f - smoothstep(0.9f, 1f, _p[2u])));\n_shadowSlope = (length(unnamed_2.uDirectionalDir.xz) / max(unnamed_2.uDirectionalDir[1u], 0.001f));","_lowElevationFade = (1f - smoothstep((unnamed_2.uShadowMaxSlope * 0.65f), unnamed_2.uShadowMaxSlope, _shadowSlope));\n_strength = ((unnamed_2.uShadowStrength * _edgeFade) * _lowElevationFade);\nif (_strength <= 0f) {\nreturn vec3<f32>(1f, 1f, 1f);\n}\n_bias = (0.14f / unnamed_2.uShadowDepthSpan);\n_texel = (1.35f / unnamed_2.uShadowMapSize);\n_param = _p;","_param1 = 3f;\n_param2 = 0f;\n_param3 = _bias;\n_param4 = _texel;\n_param5 = _uvPerMetre;\n_param6 = unnamed_2.uShadowDepthSpan;\nlet _e6 = sunGlassLayer((&_param), (&_param1), (&_param2), (&_param3), (&_param4), (&_param5), (&_param6));","_staticTint = _e6;\n_phi5 = MOVING_SUN;","_param7 = _pm;\nlet _e7 = sunMapFade((&_param7));\n_phi5 = (_e7 <= 0f);","if _phi5 {\n_local = vec3<f32>(1f, 1f, 1f);\n} else {","let _e8 = movingSunSpan();\n_local1 = (0.14f / _e8);","_local1 = _bias;","}\nif MOVING_SUN {","let _e9 = movingSunSpan();\n_local2 = _e9;","_local2 = unnamed_2.uShadowDepthSpan;","_param8 = _pm;\n_param9 = 4f;\n_param10 = 1f;\n_param11 = _local1;\n_param12 = _texel;\n_param13 = _movingPerMetre;\n_param14 = _local2;\nlet _e10 = sunGlassLayer((&_param8), (&_param9), (&_param10), (&_param11), (&_param12), (&_param13), (&_param14));","_local = _e10;","_movingTint = _local;\nreturn mix(vec3<f32>(1f, 1f, 1f), (_staticTint * _movingTint), vec3(_strength));","fn sunGlassTint(_directionalNdl: ptr<function, f32>) -> vec3<f32> {","_param = (*_directionalNdl);\nlet _e = sunGlassLookup((&_param));","fn directionalVisibilityAt(_receiverDepth: ptr<function, f32>, _compareDepth: ptr<function, f32>, _storedDepth: ptr<function, f32>, _span: ptr<function, f32>) -> f32 {\nvar _rayDistance: f32;\nvar _groundDistance: f32;\nvar _param: f32;\nvar _param1: f32;\nif ((*_compareDepth) <= (*_storedDepth)) {\nreturn 1f;\n}\n_rayDistance = (max(((*_receiverDepth) - (*_storedDepth)), 0f) * (*_span));\n_groundDistance = (_rayDistance * length(unnamed_2.uDirectionalDir.xz));\n_param = _groundDistance;\n_param1 = unnamed_2.uShadowMaxDistance;\nlet _e = shadowReach((&_param), (&_param1));\nreturn (1f - _e);\n}","fn movingSunFiltered(_pm: ptr<function, vec3<f32>>, _gradient: ptr<function, vec2<f32>>, _span: ptr<function, f32>) -> f32 {\nvar _inside: f32;\nvar _param: vec3<f32>;\nvar _texel: f32;\nvar _slopeLimit: f32;\nvar _lit: f32;\nvar _i: i32;\nvar _sampleUv: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _texelCentre: vec2<f32>;\nvar _slopeOffset: f32;\nvar _tapReceiverDepth: f32;\nvar _stored: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\n_param = (*_pm);\nlet _e = sunMapFade((&_param));\n_inside = _e;","if (_inside <= 0f) {\nreturn 1f;\n}\n_texel = (1.35f / unnamed_2.uShadowMapSize);\n_slopeLimit = (9.1f / unnamed_2.uShadowMapSize);\n_lit = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e1 = (*_pm);\nlet _e2 = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(-0.326f, -0.406f), vec2<f32>(0.519f, 0.767f), vec2<f32>(0.962f, -0.195f), vec2<f32>(-0.696f, 0.457f), vec2<f32>(-0.84f, -0.074f), vec2<f32>(0.185f, -0.893f), vec2<f32>(0.896f, 0.412f), vec2<f32>(-0.203f, 0.621f), vec2<f32>(0.473f, -0.48f), vec2<f32>(0.507f, 0.064f), vec2<f32>(-0.322f, -0.933f), vec2<f32>(-0.792f, -0.598f));\n_sampleUv = (_e1.xy + (_indexable[_e2] * _texel));\n_texelCentre = ((floor((_sampleUv * unnamed_2.uShadowMapSize)) + vec2(0.5f)) / vec2(unnamed_2.uShadowMapSize));\n_slopeOffset = clamp(dot((*_gradient), (_texelCentre - (*_pm).xy)), -(_slopeLimit), _slopeLimit);\n_tapReceiverDepth = ((*_pm)[2u] + _slopeOffset);\nlet _e3 = _sampleUv;\nlet _e4 = vec3<f32>(_e3.x, _e3.y, 1f);\n_stored = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e4.x, _e4.y), i32(_e4.z), 0f).x;\nlet _e5 = _tapReceiverDepth;\nlet _e6 = (*_span);","_param1 = _tapReceiverDepth;\n_param2 = (_e5 - (0.14f / _e6));\n_param3 = _stored;\n_param4 = (*_span);\nlet _e7 = directionalVisibilityAt((&_param1), (&_param2), (&_param3), (&_param4));\n_lit = (_lit + _e7);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nreturn mix(1f, (_lit / f32(max(unnamed_2.uShadowFilterTaps, 1i))), _inside);\n}","fn movingSunCoarse(_pm: ptr<function, vec3<f32>>, _span: ptr<function, f32>) -> f32 {","var _inside: f32;\nvar _param: vec3<f32>;\nvar _stored: f32;\nvar _param1: f32;\nvar _param2: f32;","if (_inside <= 0f) {\nreturn 1f;\n}\nlet _e1 = (*_pm).xy;\nlet _e2 = vec3<f32>(_e1.x, _e1.y, 1f);\n_stored = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z), 0f).x;\nlet _e3 = (*_pm)[2u];\nlet _e4 = (*_span);\n_param1 = (*_pm)[2u];","_param2 = (_e3 - (1f / _e4));\n_param3 = _stored;\n_param4 = (*_span);\nlet _e5 = directionalVisibilityAt((&_param1), (&_param2), (&_param3), (&_param4));\nreturn mix(1f, _e5, _inside);\n}","fn directionalVisibility(_receiverDepth: ptr<function, f32>, _compareDepth: ptr<function, f32>, _storedDepth: ptr<function, f32>) -> f32 {\nvar _param: f32;\nvar _param1: f32;\nvar _param2: f32;","var _param3: f32;\n_param = (*_receiverDepth);\n_param1 = (*_compareDepth);\n_param2 = (*_storedDepth);\n_param3 = unnamed_2.uShadowDepthSpan;\nlet _e = directionalVisibilityAt((&_param), (&_param1), (&_param2), (&_param3));\nreturn _e;\n}","fn receiverPlaneDepthGradient(_p: ptr<function, vec3<f32>>) -> vec2<f32> {\nvar _dx: vec3<f32>;\nvar _dy: vec3<f32>;\nvar _determinant_: f32;\nvar _conditioning: f32;\n_dx = dpdx((*_p));\n_dy = dpdy((*_p));\n_determinant_ = ((_dx[0u] * _dy[1u]) - (_dx[1u] * _dy[0u]));\n_conditioning = (length(_dx.xy) * length(_dy.xy));\nif (abs(_determinant_) < (0.0001f * _conditioning)) {","return vec2<f32>(0f, 0f);\n}\nreturn vec2<f32>((((_dx[2u] * _dy[1u]) - (_dx[1u] * _dy[2u])) / _determinant_), (((_dx[0u] * _dy[2u]) - (_dx[2u] * _dy[0u])) / _determinant_));\n}","fn shadowFactor(_directionalNdl: ptr<function, f32>) -> f32 {\nvar _p: vec3<f32>;\nvar _depthGradient: vec2<f32>;\nvar _param: vec3<f32>;\nvar _pm: vec3<f32>;\nvar _movingGradient: vec2<f32>;","var _param1: vec3<f32>;","var _receiverFade: f32;\nvar _fromCentre: vec2<f32>;\nvar _edgeFade: f32;\nvar _shadowSlope: f32;\nvar _lowElevationFade: f32;\nvar _coarseCompare: f32;\nvar _coarse: f32;\nvar _param2: f32;","var _param3: f32;\nvar _param4: f32;\nvar _local: f32;","var _param5: vec3<f32>;\nvar _param6: f32;","var _param7: f32;\nvar _param8: f32;\nvar _param9: f32;","var _param10: f32;\nvar _param11: f32;","var _param12: f32;\nvar _strength: f32;","var _texel: f32;\nvar _slopeLimit: f32;\nvar _staticLit: f32;\nvar _peeledLit: f32;\nvar _dynamicLit: f32;\nvar _i: i32;\nvar _offset: vec2<f32>;\nvar _indexable: array<vec2<f32>, 12>;\nvar _sampleUv: vec2<f32>;\nvar _texelCentre: vec2<f32>;\nvar _slopeOffset: f32;\nvar _tapReceiverDepth: f32;\nvar _compare: f32;","var _staticDepth: f32;","var _param13: f32;\nvar _param14: f32;\nvar _param15: f32;\nvar _peeledDepth: f32;\nvar _param16: f32;\nvar _param17: f32;\nvar _param18: f32;","var _dynamicDepth: f32;\nvar _param19: f32;\nvar _param20: f32;","var _param21: f32;","var _tapCount: f32;\nvar _local1: f32;","var _param22: vec3<f32>;\nvar _param23: vec2<f32>;\nvar _param24: f32;","var _lit: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\nif (unnamed_2.uShadowStrength <= 0f) {\nreturn 1f;\n}\n_p = (vLightPos_1.xyz / vec3(vLightPos_1[3u]));\n_p = ((_p * 0.5f) + vec3(0.5f));\n_param = _p;","let _e = receiverPlaneDepthGradient((&_param));\n_depthGradient = _e;\n_pm = _p;\n_movingGradient = _depthGradient;","let _e1 = movingSunAt();\n_pm = _e1;\n_param1 = _pm;","let _e2 = receiverPlaneDepthGradient((&_param1));\n_movingGradient = _e2;","_receiverFade = smoothstep(0.08f, 0.2f, (*_directionalNdl));\nif ((*_directionalNdl) <= 0f) {\nreturn 1f;\n}\nlet _e3 = (_p[2u] > 1f);\n_phi = _e3;\nif !(_e3) {\n_phi = (_p[0u] < 0f);\n}\nlet _e4 = _phi;\n_phi1 = _e4;\nif !(_e4) {\n_phi1 = (_p[0u] > 1f);\n}\nlet _e5 = _phi1;\n_phi2 = _e5;\nif !(_e5) {","_phi2 = (_p[1u] < 0f);\n}\nlet _e6 = _phi2;\n_phi3 = _e6;\nif !(_e6) {\n_phi3 = (_p[1u] > 1f);\n}\nif _phi3 {\nreturn 1f;\n}\n_fromCentre = (abs((_p.xy - vec2(0.5f))) * 2f);\n_edgeFade = (1f - smoothstep(0.72f, 0.98f, max(_fromCentre[0u], _fromCentre[1u])));\n_edgeFade = (_edgeFade * (1f - smoothstep(0.9f, 1f, _p[2u])));\nif (_edgeFade <= 0f) {\nreturn 1f;\n}\n_shadowSlope = (length(unnamed_2.uDirectionalDir.xz) / max(unnamed_2.uDirectionalDir[1u], 0.001f));","_lowElevationFade = (1f - smoothstep((unnamed_2.uShadowMaxSlope * 0.65f), unnamed_2.uShadowMaxSlope, _shadowSlope));\nif (_lowElevationFade <= 0f) {\nreturn 1f;\n}\n_coarseCompare = (_p[2u] - (1f / unnamed_2.uShadowDepthSpan));\nlet _e7 = _p.xy;\nlet _e8 = vec3<f32>(_e7.x, _e7.y, 0f);\nlet _e9 = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e8.x, _e8.y), i32(_e8.z), 0f);\n_param2 = _p[2u];\n_param3 = _coarseCompare;\n_param4 = _e9.x;","let _e10 = directionalVisibility((&_param2), (&_param3), (&_param4));","let _e11 = movingSunSpan();\n_param5 = _pm;\n_param6 = _e11;\nlet _e12 = movingSunCoarse((&_param5), (&_param6));\n_local = _e12;","let _e13 = _p.xy;\nlet _e14 = vec3<f32>(_e13.x, _e13.y, 1f);\nlet _e15 = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e14.x, _e14.y), i32(_e14.z), 0f);\n_param7 = _p[2u];\n_param8 = _coarseCompare;\n_param9 = _e15.x;\nlet _e16 = directionalVisibility((&_param7), (&_param8), (&_param9));\n_local = _e16;","_coarse = (_e10 * _local);\nif (unnamed_2.uPeeledShadowEnabled != 0i) {\nlet _e17 = _p.xy;\nlet _e18 = vec3<f32>(_e17.x, _e17.y, 2f);\nlet _e19 = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e18.x, _e18.y), i32(_e18.z), 0f);\n_param10 = _p[2u];\n_param11 = _coarseCompare;\n_param12 = _e19.x;\nlet _e20 = directionalVisibility((&_param10), (&_param11), (&_param12));\n_coarse = (_coarse * _e20);\n}\n_strength = ((unnamed_2.uShadowStrength * _edgeFade) * _lowElevationFade);\nif (_receiverFade <= 0f) {\nreturn mix(1f, _coarse, _strength);","}\n_texel = (1.35f / unnamed_2.uShadowMapSize);\n_slopeLimit = (9.1f / unnamed_2.uShadowMapSize);\n_staticLit = 0f;\n_peeledLit = 0f;\n_dynamicLit = 0f;\n_i = 0i;\nloop {\nif (_i < 12i) {\nif (_i >= unnamed_2.uShadowFilterTaps) {\nbreak;\n}\nlet _e21 = _i;\n_indexable = array<vec2<f32>, 12>(vec2<f32>(-0.326f, -0.406f), vec2<f32>(0.519f, 0.767f), vec2<f32>(0.962f, -0.195f), vec2<f32>(-0.696f, 0.457f), vec2<f32>(-0.84f, -0.074f), vec2<f32>(0.185f, -0.893f), vec2<f32>(0.896f, 0.412f), vec2<f32>(-0.203f, 0.621f), vec2<f32>(0.473f, -0.48f), vec2<f32>(0.507f, 0.064f), vec2<f32>(-0.322f, -0.933f), vec2<f32>(-0.792f, -0.598f));\n_offset = (_indexable[_e21] * _texel);\n_sampleUv = (_p.xy + _offset);\n_texelCentre = ((floor((_sampleUv * unnamed_2.uShadowMapSize)) + vec2(0.5f)) / vec2(unnamed_2.uShadowMapSize));\n_slopeOffset = clamp(dot(_depthGradient, (_texelCentre - _p.xy)), -(_slopeLimit), _slopeLimit);\n_tapReceiverDepth = (_p[2u] + _slopeOffset);\n_compare = (_tapReceiverDepth - (0.14f / unnamed_2.uShadowDepthSpan));\nlet _e22 = _sampleUv;\nlet _e23 = vec3<f32>(_e22.x, _e22.y, 0f);\n_staticDepth = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e23.x, _e23.y), i32(_e23.z), 0f).x;\n_param13 = _tapReceiverDepth;\n_param14 = _compare;","_param15 = _staticDepth;\nlet _e24 = directionalVisibility((&_param13), (&_param14), (&_param15));\n_staticLit = (_staticLit + _e24);\nif (unnamed_2.uPeeledShadowEnabled != 0i) {\nlet _e25 = _sampleUv;\nlet _e26 = vec3<f32>(_e25.x, _e25.y, 2f);\n_peeledDepth = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e26.x, _e26.y), i32(_e26.z), 0f).x;\n_param16 = _tapReceiverDepth;\n_param17 = _compare;\n_param18 = _peeledDepth;\nlet _e27 = directionalVisibility((&_param16), (&_param17), (&_param18));\n_peeledLit = (_peeledLit + _e27);\n} else {\n_peeledLit = (_peeledLit + 1f);\n}","if MOVING_SUN {\n} else {","let _e28 = _sampleUv;\nlet _e29 = vec3<f32>(_e28.x, _e28.y, 1f);\n_dynamicDepth = textureSampleLevel(uSunShadows_t, uShared_shadow_s, vec2<f32>(_e29.x, _e29.y), i32(_e29.z), 0f).x;\n_param19 = _tapReceiverDepth;\n_param20 = _compare;\n_param21 = _dynamicDepth;\nlet _e30 = directionalVisibility((&_param19), (&_param20), (&_param21));\n_dynamicLit = (_dynamicLit + _e30);","continue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_tapCount = f32(max(unnamed_2.uShadowFilterTaps, 1i));\n_staticLit = (_staticLit / _tapCount);\n_peeledLit = (_peeledLit / _tapCount);","let _e31 = movingSunSpan();\n_param22 = _pm;\n_param23 = _movingGradient;\n_param24 = _e31;\nlet _e32 = movingSunFiltered((&_param22), (&_param23), (&_param24));\n_local1 = _e32;","_local1 = (_dynamicLit / _tapCount);","_dynamicLit = _local1;\n_lit = ((_staticLit * _peeledLit) * _dynamicLit);\nreturn mix(1f, mix(_coarse, _lit, _receiverFade), _strength);\n}","var _ndl: f32;\nvar _surfaceN: vec3<f32>;\nvar _surfaceNdl: f32;\nvar _sunShade: f32;\nvar _param58: f32;\nvar _sunGlass: vec3<f32>;\nvar _param59: f32;\nvar _sunColor: vec3<f32>;\nvar _sunFacing: f32;\nvar _direct: f32;\nvar _ambient: vec3<f32>;\nvar _param60: vec3<f32>;\nvar _sunModelSpecular: vec3<f32>;\nvar _param61: vec3<f32>;","var _param62: f32;\nvar _param63: f32;\nvar _sunModelFacing: f32;\nvar _param64: vec3<f32>;\nvar _param65: f32;\nvar _param66: vec3<f32>;\nvar _param67: vec3<f32>;\nvar _param68: f32;\nvar _halfway: vec3<f32>;\nvar _specColor: vec3<f32>;\nvar _sunVoH: f32;\nvar _sunSpec: vec3<f32>;\nvar _param69: vec3<f32>;\nvar _param70: f32;\nvar _param71: f32;\nvar _sunNdh: f32;\nvar _sunLobe: f32;\nvar _local1: f32;\nvar _param72: f32;\nvar _param73: f32;","var _param74: f32;\nvar _param75: f32;\nvar _param76: f32;\nvar _param77: f32;\nvar _param78: f32;\nvar _param79: f32;\nvar _sunHighlight: vec3<f32>;","var _grainMix: f32;\nvar _param80: vec3<f32>;\nvar _param81: vec3<f32>;\nvar _toEye: vec3<f32>;\nvar _mirrored: vec3<f32>;","var _local2: vec3<f32>;\nvar _param82: vec3<f32>;\nvar _environment: vec3<f32>;\nvar _span: f32;\nvar _rough: f32;\nvar _facing: f32;\nvar _f0_: f32;\nvar _fresnel: f32;","var _reflectAmount: f32;\nvar _ndv: f32;\nvar _weight: f32;\nvar _param83: f32;\nvar _param84: vec3<f32>;\nvar _param85: vec3<f32>;\nvar _param86: vec3<f32>;\nvar _param87: vec3<f32>;\nvar _param88: vec3<f32>;\nvar _param89: f32;","var _param90: vec3<f32>;\nvar _param91: vec3<f32>;\nvar _param92: f32;\nvar _param93: f32;\nvar _param94: f32;","var _param95: vec3<f32>;","var _clusterHalfW: f32;\nvar _clusterTileX: i32;\nvar _clusterTileY: i32;\nvar _clusterSlice: i32;\nvar _param96: i32;","var _areaDoors: vec2<f32>;\nvar _clusteredArea: bool;\nvar _areaTwoSided: f32;\nvar _packedIndices: vec4<u32>;\nvar _param97: i32;\nvar _component: i32;\nvar _packedIndex: u32;\nvar _local3: u32;\nvar _local4: u32;\nvar _local5: u32;\nvar _i: i32;\nvar _record: i32;\nvar _rec0_: vec4<u32>;\nvar _param98: i32;","var _lightPos: vec3<f32>;\nvar _lightRadius: f32;\nvar _rec1_: vec4<u32>;\nvar _param99: i32;\nvar _lightColor: vec3<f32>;\nvar _sizeAndWeight: vec2<f32>;\nvar _lightSourceRadius: f32;\nvar _lightWeight: f32;\nvar _shadowSlot: i32;\nvar _lightDir: vec3<f32>;\nvar _lightCone: vec2<f32>;\nvar _iesProfile: f32;\nvar _iesAxis: vec3<f32>;\nvar _cookie: f32;\nvar _rec2_: vec4<u32>;\nvar _param100: i32;\nvar _rec3_: vec4<u32>;\nvar _param101: i32;\nvar _rec4_: vec4<u32>;\nvar _param102: i32;","var _rec5_: vec4<u32>;\nvar _param103: i32;\nvar _local6: i32;\nvar _litChannels: i32;\nvar _surfaceChannels: i32;\nvar _seenCentre: vec3<f32>;\nvar _seenHalf: vec2<f32>;\nvar _param104: vec3<f32>;\nvar _param105: vec3<f32>;\nvar _param106: vec3<f32>;\nvar _param107: vec2<f32>;","var _param108: vec2<f32>;\nvar _areaForm: f32;\nvar _param109: vec3<f32>;\nvar _param110: vec3<f32>;\nvar _param111: vec3<f32>;\nvar _param112: vec3<f32>;\nvar _param113: vec2<f32>;\nvar _areaWindow: f32;","var _param114: vec3<f32>;\nvar _param115: vec3<f32>;\nvar _param116: vec3<f32>;\nvar _param117: vec2<f32>;\nvar _param118: vec3<f32>;\nvar _param119: f32;\nvar _param120: f32;\nvar _param121: vec3<f32>;\nvar _param122: vec3<f32>;\nvar _param123: vec3<f32>;\nvar _param124: f32;\nvar _param125: vec3<f32>;\nvar _param126: f32;\nvar _param127: bool;\nvar _param128: vec3<f32>;\nvar _param129: vec3<f32>;\nvar _toLight: vec3<f32>;\nvar _dist: f32;\nvar _coneFalloff: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window1: f32;\nvar _ndl1: f32;\nvar _backNdl: f32;\nvar _local7: f32;\nvar _shadowWeight: f32;\nvar _occl: f32;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local8: f32;\nvar _param130: vec3<f32>;\nvar _param131: f32;\nvar _param132: f32;\nvar _lampModelLight: vec3<f32>;\nvar _param133: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param134: vec3<f32>;\nvar _param135: f32;\nvar _param136: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local9: f32;\nvar _param137: f32;\nvar _param138: f32;\nvar _param139: f32;\nvar _param140: f32;\nvar _param141: f32;\nvar _param142: f32;\nvar _param143: f32;","var _param144: f32;\nvar _param145: f32;\nvar _param146: f32;\nvar _lampHighlight: vec3<f32>;\nvar _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param147: vec3<f32>;\nvar _param148: vec3<f32>;\nvar _param149: vec3<f32>;\nvar _param150: vec2<f32>;","var _param151: vec2<f32>;\nvar _signedForm: f32;\nvar _param152: vec3<f32>;\nvar _param153: vec3<f32>;\nvar _param154: vec3<f32>;\nvar _param155: vec3<f32>;\nvar _param156: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local10: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _param157: vec3<f32>;\nvar _param158: vec3<f32>;\nvar _param159: vec3<f32>;","var _param160: vec2<f32>;\nvar _param161: vec3<f32>;\nvar _param162: f32;\nvar _param163: f32;\nvar _param164: vec3<f32>;\nvar _param165: vec3<f32>;\nvar _param166: vec3<f32>;\nvar _param167: f32;\nvar _param168: vec3<f32>;\nvar _param169: f32;\nvar _param170: bool;\nvar _param171: vec3<f32>;\nvar _param172: vec3<f32>;\nvar _lampOpenFloor: vec3<f32>;","var _lampShade: vec3<f32>;\nvar _param173: vec3<f32>;","var _param174: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param175: vec3<f32>;\nvar _param176: vec3<f32>;\nvar _local11: vec3<f32>;\nvar _param177: vec3<f32>;","var _through: vec3<f32>;\nvar _local12: vec3<f32>;","var _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param178: vec3<f32>;\nvar _fxGlow: f32;\nvar _local13: f32;","var _param179: f32;","var _param180: vec2<f32>;\nvar _param181: vec3<f32>;","var _inside: vec3<f32>;\nvar _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param182: f32;\nvar _param183: f32;","var _param184: vec3<f32>;\nvar _param185: f32;\nvar _param186: vec3<f32>;","var _param187: f32;\nvar _glow: vec3<f32>;\nvar _param188: f32;\nvar _param189: f32;\nvar _param190: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local14: vec3<f32>;\nvar _param191: vec3<f32>;\nvar _refractN: vec3<f32>;\nvar _param192: vec3<f32>;\nvar _param193: vec3<f32>;\nvar _param194: vec2<f32>;\nvar _param195: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param196: vec3<f32>;\nvar _param197: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param198: vec3<f32>;\nvar _alpha: f32;\nvar _z: f32;\nvar _falloff1: f32;","var _param199: vec3<f32>;\nvar _param200: vec3<f32>;\nvar _param201: f32;\nvar _param202: f32;\nvar _param203: f32;","let _e51 = modelAlbedoAlone();\nif _e51 {\nlet _e52 = _albedo;\noutColor = vec4<f32>(_e52.x, _e52.y, _e52.z, 1f);\nreturn;\n}\n_sunDot = dot(_n, unnamed_2.uDirectionalDir);\n_ndl = max(_sunDot, 0f);\n_surfaceN = normalize(vNormal_1);\nif _backFace {\n_surfaceN = -(_surfaceN);\n}\n_surfaceNdl = dot(_surfaceN, unnamed_2.uDirectionalDir);\n_param58 = max(_surfaceNdl, 0f);\nlet _e53 = shadowFactor((&_param58));\n_sunShade = _e53;\n_param59 = max(_surfaceNdl, 0f);\nlet _e54 = sunGlassTint((&_param59));\n_sunGlass = _e54;\n_sunColor = (unnamed_2.uDirectionalColor * _sunGlass);\n_sunShade = (_sunShade * vSkyDirect_1);\n_sunFacing = smoothstep(0f, 0.02f, _surfaceNdl);\n_direct = ((_ndl * _sunShade) * _sunFacing);\nif _seesBehind {\n_glassGlow = (_glassGlow + ((_sunColor * max(-(_surfaceNdl), 0f)) * _sunShade));\n}\n_ambient = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_n[1u] * 0.5f) + 0.5f)));\nif ((unnamed_1.uAmbientSH[6i][3u]) > 0.5f) {\n_param60 = _n;\nlet _e55 = ambientHarmonics((&_param60));\n_ambient = _e55;\n}\n_phi9 = LAYERED;","let _e56 = layered();\n_phi9 = _e56;","if _phi9 {\nlet _e57 = layeredAmbient();\n_ambient = (_ambient * _e57);\n}","_sunModelSpecular = vec3<f32>(0f, 0f, 0f);\nif _modelled {\n_param61 = unnamed_2.uDirectionalDir;\n_param62 = 0f;\n_param63 = 0f;\nmodelLight((&_param61), (&_param62), (&_param63));\n_sunModelFacing = select(_sunFacing, 1f, _modelledBehind);\n_param64 = _ambient;\nlet _e58 = modelAmbient((&_param64));\nlet _e59 = _sunColor;\nlet _e60 = mDiffuse;\n_param65 = _sunShade;\nlet _e61 = modelShade((&_param65));\n_lit = (_e58 + (((_e59 * _e60) * _e61) * _sunModelFacing));","let _e62 = modelSunSpecular();\n_sunModelSpecular = (((_e62 * _sunColor) * _sunShade) * _sunModelFacing);\n} else {\n_lit = (_albedo * (_ambient + ((_sunColor * _direct) * (1f - _metal))));\n}\n_param66 = _n;\n_param67 = _albedo;\n_param68 = _metal;\nlet _e63 = modelBaked((&_param66), (&_param67), (&_param68));\n_lit = (_lit + _e63);\n_halfway = normalize((unnamed_2.uDirectionalDir + normalize((unnamed_2.uCameraPos - vWorldPos_1))));\n_specColor = mix(vec3(surfaceSpecular), _albedo, vec3(_metal));\n_sunVoH = max(dot(normalize((unnamed_2.uCameraPos - vWorldPos_1)), _halfway), 0f);\n_param69 = _specColor;\n_param70 = _sunVoH;\n_param71 = _metal;\nlet _e64 = highlightTint((&_param69), (&_param70), (&_param71));\n_sunSpec = _e64;\n_sunNdh = max(dot(_n, _halfway), 0f);\nlet _e65 = physicalSpecular();\nif _e65 {\nlet _e66 = _n;\nlet _e67 = unnamed_2.uCameraPos;\nlet _e68 = vWorldPos_1;\n_param72 = _sunNdh;\n_param73 = _ndl;","_param74 = dot(_e66, normalize((_e67 - _e68)));\n_param75 = _surfaceRoughness;\n_param76 = 0f;\n_param77 = 1f;\nlet _e69 = physicalLobe((&_param72), (&_param73), (&_param74), (&_param75), (&_param76), (&_param77));\n_local1 = _e69;\n} else {\n_param78 = _sunNdh;\n_param79 = _surfaceRoughness;\nlet _e70 = specularLobe((&_param78), (&_param79));","_local1 = _e70;\n}\n_sunLobe = _local1;\n_sunHighlight = ((((_sunColor * _sunLobe) * _sunSpec) * _sunShade) * _sunFacing);\nif _modelled {\n_sunHighlight = _sunModelSpecular;\n}\n_lit = (_lit + (_sunHighlight * (1f - _metal)));\nlet _e71 = (vGrain_1 > 0f);\n_phi10 = _e71;\nif _e71 {\n_phi10 = (unnamed_1.uGrain > 0f);\n}\nif _phi10 {\n_param80 = (vWorldPos_1 * 26f);\nlet _e72 = grain((&_param80));\n_param81 = (vWorldPos_1 * 4.5f);\nlet _e73 = grain((&_param81));\n_grainMix = mix(_e72, _e73, 0.45f);","_lit = (_lit * mix(1f, mix(0.94f, 1.06f, _grainMix), (unnamed_1.uGrain * vGrain_1)));\n}\nlet _e74 = (unnamed_1.uEnvironmentDials[1u] > 0f);\n_phi11 = _e74;","if !(_e74) {\n_phi11 = (unnamed_1.uMaterialFlags[1u] != 0i);","}\nlet _e75 = (_phi11 || _modelled);\n_phi12 = _e75;","if _e75 {\nlet _e76 = modelReflects();\n_phi12 = _e76;\n}\nif _phi12 {","_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\nlet _e77 = _toEye;\nif _modelled {\n_param82 = _n;","let _e78 = modelReflectNormal((&_param82));\n_local2 = _e78;\n} else {\n_local2 = _n;","}\n_mirrored = reflect(-(_e77), _local2);\n_environment = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));\n_environment = (_environment * mix(1f, unnamed_1.uEnvironmentDials[2u], _metal));\nif (unnamed_1.uEnvironmentMixing[0u] != 0f) {\n_span = max((unnamed_1.uEnvironmentMixing[2u] - unnamed_1.uEnvironmentMixing[1u]), 0.0001f);\n_rough = clamp(((_surfaceRoughness - unnamed_1.uEnvironmentMixing[1u]) / _span), 0f, 1f);\n_environment = (_environment * (1f + (((unnamed_1.uEnvironmentMixing[0u] * _rough) * _rough) * (3f - (2f * _rough)))));\n}\n_facing = (1f - max(dot(_n, _toEye), 0f));\n_f0_ = mix(0.04f, 1f, _metal);\n_fresnel = mix(_f0_, 1f, ((((_facing * _facing) * _facing) * _facing) * _facing));\n_reflectAmount = max((unnamed_1.uEnvironmentDials[1u] * (1f - _surfaceRoughness)), _metal);\n_ndv = (1f - _facing);\n_weight = clamp((_fresnel * _reflectAmount), 0f, 1f);\nif _modelled {\n_param83 = _weight;\nlet _e79 = modelReflectance((&_param83));\n_weight = _e79;\n}\nif _modelled {\n_param84 = _environment;\nlet _e80 = modelEnvironment((&_param84));\n_environment = _e80;\n}\n_lit = mix(_lit, (_environment * mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal))), vec3(_weight));\n_reflectedTint = (mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal)) * _weight);\n_reflectedProbe = (_environment * _reflectedTint);\n_reflectedRoughness = _surfaceRoughness;\nif _modelled {\nlet _e81 = _sunColor;\nlet _e82 = _sunShade;\nlet _e83 = _sunFacing;\n_param85 = _ambient;\n_param86 = (_e81 * (_e82 * _e83));\nlet _e84 = modelOver((&_param85), (&_param86));\n_lit = (_lit + _e84);\n_param87 = _reflectedProbe;\n_param88 = _reflectedTint;\n_param89 = _reflectedRoughness;\nmodelReflected((&_param87), (&_param88), (&_param89));\n_reflectedProbe = _param87;\n_reflectedTint = _param88;\n_reflectedRoughness = _param89;\n}\n}","let _e85 = reflectionAir();\n_param90 = _reflectedProbe;\n_param91 = _reflectedTint;\n_param92 = _reflectedRoughness;\n_param93 = _ormOcclusion;\n_param94 = _e85;\nreflectionSurfaceOut((&_param90), (&_param91), (&_param92), (&_param93), (&_param94));\nreturn;","_param95 = vWorldPos_1;\nlet _e86 = driftLightShare((&_param95));\n_driftShare = _e86;","if (unnamed_2.uClustered != 0i) {\nlet _e87 = vWorldPos_1;\n_clusterView = (unnamed_2.uView * vec4<f32>(_e87.x, _e87.y, _e87.z, 1f)).xyz;\n_clusterDepth = -(_clusterView[2u]);\n_clusterHalfH = (max(_clusterDepth, 0.0001f) * unnamed_2.uClusterFrustum[2u]);\n_clusterHalfW = (_clusterHalfH * unnamed_2.uClusterFrustum[3u]);\n_clusterTileX = clamp(i32(floor(((((_clusterView[0u] / _clusterHalfW) + 1f) * 0.5f) * 16f))), 0i, 15i);\n_clusterTileY = clamp(i32(floor(((((_clusterView[1u] / _clusterHalfH) + 1f) * 0.5f) * 9f))), 0i, 8i);\n_clusterSlice = 0i;\nif (_clusterDepth > unnamed_2.uClusterFrustum[0u]) {\n_clusterSlice = clamp(i32(floor(((log((_clusterDepth / unnamed_2.uClusterFrustum[0u])) / log((unnamed_2.uClusterFrustum[1u] / unnamed_2.uClusterFrustum[0u]))) * 24f))), 0i, 23i);\n}\n_clusterBaseTexel = (1920i + (((_clusterTileX + (_clusterTileY * 16i)) + ((_clusterSlice * 16i) * 9i)) * 20i));\n_param96 = _clusterBaseTexel;\nlet _e88 = clusterTexel((&_param96));\n_clusterLights = bitcast<i32>(_e88.x);","_clusteredArm = true;\n}","_fixtureProfiles = (unnamed_2.uFixtureShape[0u] > 1f);\nlet _e89 = (unnamed_2.uFixtureShape[1u] > 1f);\n_phi13 = _e89;\nif !(_e89) {\n_phi13 = (unnamed_2.uFixtureShape[2u] > 0f);\n}\n_fixtureShapes = _phi13;","if _clusteredArm {\nif (_slot >= _clusterLights) {\nbreak;\n}\n_param97 = ((_clusterBaseTexel + 1i) + (_slot >> bitcast<u32>(2i)));\nlet _e90 = clusterTexel((&_param97));\n_packedIndices = _e90;\n_component = (_slot & 3i);\nif (_component == 0i) {\n_local3 = _packedIndices[0u];\n} else {\nif (_component == 1i) {\n_local4 = _packedIndices[1u];\n} else {\nif (_component == 2i) {\n_local5 = _packedIndices[2u];\n} else {\n_local5 = _packedIndices[3u];\n}\n_local4 = _local5;\n}\n_local3 = _local4;\n}\n_packedIndex = _local3;\n_i = bitcast<i32>(_packedIndex);\n_record = (_i * 6i);\n_param98 = _record;\nlet _e91 = clusterTexel((&_param98));\n_rec0_ = _e91;\n_lightPos = vec3<f32>(bitcast<f32>(_rec0_[0u]), bitcast<f32>(_rec0_[1u]), bitcast<f32>(_rec0_[2u]));\n_lightRadius = bitcast<f32>(_rec0_[3u]);\n_clusteredArea = (_lightRadius < 0f);\n_lightRadius = abs(_lightRadius);","if (length((_lightPos - vWorldPos_1)) >= _lightRadius) {\ncontinue;\n}\n_param99 = (_record + 1i);\nlet _e92 = clusterTexel((&_param99));\n_rec1_ = _e92;\n_lightColor = vec3<f32>(bitcast<f32>(_rec1_[0u]), bitcast<f32>(_rec1_[1u]), bitcast<f32>(_rec1_[2u]));\n_sizeAndWeight = unpack2x16float(_rec1_[3u]);\n_lightSourceRadius = abs(_sizeAndWeight[0u]);\n_lightWeight = _sizeAndWeight[1u];\n_shadowSlot = -1i;\n_lightDir = vec3<f32>(0f, 0f, 0f);\n_lightCone = vec2<f32>(-1f, -2f);","_iesProfile = -1f;\n_iesAxis = vec3<f32>(0f, 0f, 0f);\n_cookie = -1f;\nif (unnamed_2.uClustered == 2i) {\nif ((_rec1_[3u] & 32768u) != 0u) {\n_param100 = (_record + 2i);\nlet _e93 = clusterTexel((&_param100));\n_rec2_ = _e93;\n_param101 = (_record + 3i);\nlet _e94 = clusterTexel((&_param101));\n_rec3_ = _e94;\n_param102 = (_record + 4i);\nlet _e95 = clusterTexel((&_param102));\n_rec4_ = _e95;\n_param103 = (_record + 5i);\nlet _e96 = clusterTexel((&_param103));\n_rec5_ = _e96;\nif _clusteredArea {\n_local6 = -1i;\n} else {\n_local6 = i32(bitcast<f32>(_rec2_[0u]));\n}\n_shadowSlot = _local6;","_lightColor = unnamed_2.uLightColor[_i];\n_lightSourceRadius = (unnamed_2.uLightSourceRadius[_i][0u]);\n_lightWeight = (unnamed_2.uLightWeight[_i][0u]);\n_shadowSlot = _i;\n_lightDir = unnamed_2.uLightDir[_i];\n_lightCone = unnamed_2.uLightCone[_i].xy;\n_lightExponent = (unnamed_2.uLightCone[_i][2u]);\n_iesProfile = (unnamed_2.uLightIesProfile[_i][0u]);\n_iesAxis = unnamed_2.uLightIesAxis[_i].xyz;\n_lightChannels = (unnamed_2.uLightIesAxis[_i][3u]);\n_cookie = (unnamed_2.uLightCookie[_i][0u]);\n}\n_litChannels = i32(_lightChannels);\n_surfaceChannels = i32(unnamed_1.uCutout[3u]);\nif ((select(_litChannels, 1i, (_litChannels == 0i)) & select(_surfaceChannels, 1i, (_surfaceChannels == 0i))) == 0i) {\ncontinue;\n}\nif _clusteredArea {\n_seenCentre = _lightPos;\n_seenHalf = _lightCone;\n_param104 = _seenCentre;\n_param105 = _lightDir;\n_param106 = _iesAxis;\n_param107 = _seenHalf;\n_param108 = _areaDoors;\nlet _e97 = areaBarnDoors((&_param104), (&_param105), (&_param106), (&_param107), (&_param108));\n_seenCentre = _param104;\n_seenHalf = _param107;\nif !(_e97) {\ncontinue;\n}\n_param109 = _n;","_param110 = _seenCentre;\n_param111 = _lightDir;\n_param112 = _iesAxis;\n_param113 = _seenHalf;\nlet _e98 = areaSignedForm((&_param109), (&_param110), (&_param111), (&_param112), (&_param113));\n_areaForm = _e98;","_areaWindow = clamp((1f - pow((length((_lightPos - vWorldPos_1)) / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_areaForm = mix(max(0f, _areaForm), abs(_areaForm), _areaTwoSided);\nif (_areaForm > 0f) {\nlet _e99 = _lightColor;\nlet _e100 = _areaWindow;\nlet _e101 = _areaWindow;\n_param114 = _seenCentre;\n_param115 = _lightDir;\n_param116 = _iesAxis;\n_param117 = _seenHalf;\n_param118 = (_e99 * (_e100 * _e101));\n_param119 = _areaForm;\n_param120 = 1f;\n_param121 = vec3<f32>(1f, 1f, 1f);\n_param122 = _n;\n_param123 = _albedo;\n_param124 = _metal;\n_param125 = _specColor;\n_param126 = _surfaceRoughness;\n_param127 = _modelled;\n_param128 = _lampOpen;\n_param129 = _lampShadowed;\nareaLightAdd((&_param114), (&_param115), (&_param116), (&_param117), (&_param118), (&_param119), (&_param120), (&_param121), (&_param122), (&_param123), (&_param124), (&_param125), (&_param126), (&_param127), (&_param128), (&_param129));\n_lampOpen = _param128;\n_lampShadowed = _param129;\n}\ncontinue;\n}\nif (_lightWeight < 0f) {\n_lightWeight = (-(_lightWeight) * (1f - _driftShare));\n}\n_toLight = (_lightPos - vWorldPos_1);\n_dist = length(_toLight);\n_coneFalloff = smoothstep(_lightCone[1u], _lightCone[0u], dot((-(_toLight) / vec3(max(_dist, 0.0001f))), _lightDir));\nif (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif (unnamed_2.uLightFalloff == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local7 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local7 = 0f;\n}\n_backNdl = _local7;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_occl = 1f;","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e102 = (_lightExponent > 0f);\n_phi14 = _e102;\nif !(_e102) {\n_phi14 = (unnamed_2.uLightFalloff == 1i);\n}\nif _phi14 {\n_local8 = _falloff;\n} else {\n_local8 = (_falloff * _falloff);\n}\n_shape = ((_local8 * _coneFalloff) * _photometric);\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param130 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param131 = _lightSourceRadius;\n_param132 = _dist;\nmodelLight((&_param130), (&_param131), (&_param132));\n_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e103 = mDiffuse;\n_param133 = _shaded;\nlet _e104 = modelShade((&_param133));","_lampShadowed = (_lampShadowed + ((((_e103 * _e104) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e105 = _toEyeLamp;\nlet _e106 = _lampHalfway;\n_param134 = _specColor;\n_param135 = max(dot(_e105, _e106), 0f);\n_param136 = _metal;\nlet _e107 = highlightTint((&_param134), (&_param135), (&_param136));\n_lampSpec = _e107;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e108 = physicalSpecular();\nif _e108 {","let _e109 = _n;\nlet _e110 = _toEyeLamp;\n_param137 = _lampNdh;\n_param138 = _ndl1;\n_param139 = dot(_e109, _e110);\n_param140 = _surfaceRoughness;","_param141 = _lightSourceRadius;\n_param142 = _dist;\nlet _e111 = physicalLobe((&_param137), (&_param138), (&_param139), (&_param140), (&_param141), (&_param142));\n_local9 = _e111;\n} else {\n_param143 = _lampNdh;\n_param144 = _surfaceRoughness;\n_param145 = _lightSourceRadius;\n_param146 = _dist;\nlet _e112 = sphereLobe((&_param143), (&_param144), (&_param145), (&_param146));\n_local9 = _e112;\n}\n_lampLobe = _local9;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_lampShadowed = (_lampShadowed + ((_lampHighlight * _shaded) * _lampGlass));\n}\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_slot = (_slot + 1i);\n}\n}\n_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e113 = _a;\n_param147 = _seenCentre1;\n_param148 = _right;\n_param149 = _up;\n_param150 = _seenHalf1;\n_param151 = unnamed_2.uAreaLightSize[_e113].zw;\nlet _e114 = areaBarnDoors((&_param147), (&_param148), (&_param149), (&_param150), (&_param151));\n_seenCentre1 = _param147;\n_seenHalf1 = _param150;\nif !(_e114) {\ncontinue;\n}\n_param152 = _n;\n_param153 = _seenCentre1;\n_param154 = _right;\n_param155 = _up;","_param156 = _seenHalf1;\nlet _e115 = areaSignedForm((&_param152), (&_param153), (&_param154), (&_param155), (&_param156));\n_signedForm = _e115;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local10 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local10 = 0f;\n}\n_backForm = _local10;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e116 = _a;\n_param157 = _seenCentre1;","_param158 = _right;\n_param159 = _up;","_param160 = _seenHalf1;","_param161 = unnamed_2.uAreaLightColor[_e116];\n_param162 = _form;\n_param163 = _areaOccl;","_param164 = _areaGlass;\n_param165 = _n;\n_param166 = _albedo;\n_param167 = _metal;\n_param168 = _specColor;\n_param169 = _surfaceRoughness;\n_param170 = _modelled;\n_param171 = _lampOpen;\n_param172 = _lampShadowed;\nareaLightAdd((&_param157), (&_param158), (&_param159), (&_param160), (&_param161), (&_param162), (&_param163), (&_param164), (&_param165), (&_param166), (&_param167), (&_param168), (&_param169), (&_param170), (&_param171), (&_param172));\n_lampOpen = _param171;\n_lampShadowed = _param172;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}\n_lampOpenFloor = max(_lampOpen, vec3<f32>(0.000001f, 0.000001f, 0.000001f));\n_lampShade = (_lampShadowed / _lampOpenFloor);","_lit = (_lit + (_lampOpenFloor * _lampShade));\nif (_driftShare > 0f) {\nif _seesBehind {\nlet _e117 = _n;\n_param173 = vWorldPos_1;","_param174 = -(_e117);\nlet _e118 = driftLightIrradiance((&_param173), (&_param174));\n_glassGlow = (_glassGlow + (_e118 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param175 = vWorldPos_1;\n_param176 = _n;\nlet _e119 = driftLightIrradiance((&_param175), (&_param176));\n_driftField = _e119;\nif _modelled {\n_param177 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));","let _e120 = modelIrradiance((&_param177));\n_local11 = _e120;\n} else {\n_local11 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local11);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local12 = _albedo;\n} else {\n_local12 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local12;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param178 = _surfaceAt;\nlet _e121 = emissiveTexel((&_param178));\n_emissiveMapped = (_e121 * unnamed_1.uEmissiveScale);","let _e122 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e122);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param179 = _surfaceAt[2u];\nlet _e123 = fxEmission((&_param179));","_local13 = _e123;\n} else {\n_local13 = 1f;\n}\n_fxGlow = _local13;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param180 = _surfaceAt.xy;\n_param181 = _n;\nlet _e124 = overlayGlow((&_param180), (&_param181));\n_lit = (_lit + _e124);","if (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param182 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param183 = vWorldPos_1[1u];\nlet _e125 = mediumFog((&_param182), (&_param183));\n_fog = _e125;","}\nlet _e126 = modelDiffuseAlone();\nif _e126 {\n_param184 = (_diffuseAlone * _ormOcclusion);\n_param185 = _fog;\nlet _e127 = modelDiffuseOut((&_param184), (&_param185));\n_param186 = _e127;\n_param187 = 65504f;\nlet _e128 = heldLight((&_param186), (&_param187));\nlet _e129 = skinProfileCode();","outColor = vec4<f32>(_e128.x, _e128.y, _e128.z, _e129);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e130 = vWorldPos_1;\nlet _e131 = unnamed_2.uCameraPos;\n_param188 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param189 = vWorldPos_1[1u];\n_param190 = normalize((_e130 - _e131));\nlet _e132 = mediumGlow((&_param188), (&_param189), (&_param190));\n_glow = _e132;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local14 = (_lit * (1f - _fog));\n} else {\nlet _e133 = _lit;\nlet _e134 = mediumColor();\n_local14 = (mix(_e133, _e134, vec3(_fog)) + _glow);\n}\n_param191 = _local14;\nlet _e135 = applyOutputTransform((&_param191));\n_shaded1 = _e135;\nif ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e136 = (unnamed_1.uLightingEnabled == 0i);\n_phi15 = _e136;\nif _e136 {\n_phi15 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi15 {\n_param192 = _refractN;\n_param193 = _surfaceAt;\n_param194 = _frameAt;","_param195 = _frameTangents;\nlet _e137 = normalMapped((&_param192), (&_param193), (&_param194), (&_param195));\n_refractN = _e137;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e138 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e138[0].xyz, _e138[1].xyz, _e138[2].xyz) * _refractN);","_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param196 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param197 = 65504f;\nlet _e139 = heldLight((&_param196), (&_param197));\n_behind = _e139;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e140 = _shaded1;\nlet _e141 = _seen;\nlet _e142 = unnamed_1.uGlassTint;\nlet _e143 = _glassTransmission;\nlet _e144 = _fresnel1;\n_param198 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e145 = applyOutputTransform((&_param198));\n_shaded1 = (mix(_e140, (_e141 * _e142.xyz), vec3((_e143 * (1f - _e144)))) + _e145);","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e146 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e146.x, _e146.y, _e146.z, (_alpha * _w));\nreturn;\n}","_param199 = _reflectedProbe;\n_param200 = _reflectedTint;\n_param201 = _reflectedRoughness;\n_param202 = _ormOcclusion;\n_param203 = _fog;\nreflectionSurfaceOut((&_param199), (&_param200), (&_param201), (&_param202), (&_param203));","let _e147 = _shaded1;\noutColor = vec4<f32>(_e147.x, _e147.y, _e147.z, _alpha);\nreturn;\n}","@fragment \nfn main(@builtin(position) gl_FragCoord: vec4<f32>, @location(2) vWorldPos: vec3<f32>, @location(5) vLightPos: vec4<f32>, @location(7) vEmissiveColor: vec3<f32>, @location(11) vTangent: vec4<f32>, @location(0) vNormal: vec3<f32>, @location(6) vUv: vec3<f32>, @location(15) @interpolate(flat) vHasTangents: i32, @location(9) vGrain: f32, @location(10) vRelief: f32, @location(1) vColor: vec3<f32>, @location(4) vSpecular: f32, @location(13) vAlpha: f32, @location(8) vRoughness: f32, @location(12) vSkyDirect: f32, @location(3) vEmissive: f32, @location(14) vThickness: f32) -> FragmentOutput {\ngl_FragCoord_1 = gl_FragCoord;\nvWorldPos_1 = vWorldPos;\nvLightPos_1 = vLightPos;\nvEmissiveColor_1 = vEmissiveColor;\nvTangent_1 = vTangent;\nvNormal_1 = vNormal;\nvUv_1 = vUv;\nvHasTangents_1 = vHasTangents;\nvGrain_1 = vGrain;\nvRelief_1 = vRelief;\nvColor_1 = vColor;\nvSpecular_1 = vSpecular;\nvAlpha_1 = vAlpha;\nvRoughness_1 = vRoughness;\nvSkyDirect_1 = vSkyDirect;\nvEmissive_1 = vEmissive;\nvThickness_1 = vThickness;\nmain_1();\nreturn FragmentOutput(outReflectedProbe, outReflectedTint, outColor);\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uPeeledShadowEnabled: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","@id(0) override GLASS_SHADOWS: bool = true;\n@id(5) override MOVING_SUN: bool = true;\n@id(6) override MODEL_ANISOTROPIC: bool = false;\n@id(7) override MODEL_HAIR: bool = false;\n@id(8) override MODEL_SKIN: bool = false;\n@id(9) override MODEL_EYE: bool = false;\n@id(15) override MODEL_FINISH: bool = false;\n@id(11) override SKIN_DIFFUSE: bool = false;\n@id(12) override SKIN_ALBEDO: bool = false;\n@id(14) override PHYSICAL_SPECULAR: bool = true;\n@id(10) override SKIN_SCREEN: bool = false;\n@id(13) override MODEL_LIGHTMAP: bool = false;\n@id(21) override LAYER_LOOKS: bool = true;\n@id(19) override WORLD_UVS: bool = true;\n@id(20) override LAYERED: bool = true;\n@id(23) override EMISSIVE_FLOW: bool = true;\n@id(3) override SURFACE_EFFECTS: bool = true;\n@id(16) override SURFACE_OVERLAY: bool = true;\n@id(22) override SURFACE_DETAIL: bool = true;\n@id(24) override IRIDESCENT_OVERLAY: bool = true;\n@id(25) override BASE_DECALS: bool = true;\n@id(17) override REFLECTION_SURFACE: bool = false;\n@id(4) override DRIFT_LIGHT: bool = true;\n@id(1) override CLUSTERED_LIGHTS: bool = true;\n@id(2) override LIGHT_FIXTURES: bool = true;\n@id(18) override REFLECTION_MAPS: bool = true;","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(48) \nvar uClusterTable_t: texture_2d<u32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(52) \nvar uPointGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_tint_s: sampler;\n@group(0) @binding(51) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(44) \nvar uSunShadows_t: texture_2d_array<f32>;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uSunGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(54) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(55) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(53) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(56) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(57) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(49) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(50) \nvar uFixtureAtlas_s: sampler;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> vEmissive_1: f32;\nvar<private> vThickness_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","var _param114: vec3<f32>;\nvar _param115: vec3<f32>;\nvar _param116: vec3<f32>;\nvar _param117: vec2<f32>;\nvar _param118: vec3<f32>;\nvar _param119: f32;\nvar _param120: f32;\nvar _param121: vec3<f32>;\nvar _param122: vec3<f32>;\nvar _param123: vec3<f32>;\nvar _param124: f32;\nvar _param125: vec3<f32>;\nvar _param126: f32;\nvar _param127: bool;\nvar _param128: vec3<f32>;\nvar _param129: vec3<f32>;\nvar _toLight: vec3<f32>;\nvar _dist: f32;\nvar _coneFalloff: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window1: f32;\nvar _ndl1: f32;\nvar _backNdl: f32;\nvar _local7: f32;\nvar _shadowWeight: f32;\nvar _grazing: f32;\nvar _normalOffset: f32;\nvar _receiverPoint: vec3<f32>;\nvar _local8: vec3<f32>;\nvar _occl: f32;","var _shadowRead: i32;\nvar _layer: i32;\nvar _local9: i32;\nvar _staticGlass: vec3<f32>;\nvar _liveGlass: vec3<f32>;\nvar _param130: f32;\nvar _param131: vec3<f32>;\nvar _param132: f32;\nvar _param133: f32;\nvar _param134: f32;\nvar _param135: f32;\nvar _param136: vec3<f32>;\nvar _param137: f32;\nvar _param138: f32;\nvar _param139: f32;\nvar _liveOccl: f32;\nvar _liveWeight: f32;\nvar _liveLayer: i32;\nvar _local10: i32;\nvar _param140: f32;\nvar _param141: vec3<f32>;\nvar _param142: f32;\nvar _param143: f32;","var _param144: f32;\nvar _param145: f32;\nvar _param146: vec3<f32>;","var _param147: f32;","var _param148: f32;\nvar _param149: f32;\nvar _lampGlass: vec3<f32>;\nvar _shaded: f32;\nvar _iesRow: f32;\nvar _iesRay: vec3<f32>;\nvar _iesU: f32;\nvar _iesAngle: f32;\nvar _iesTurns: f32;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local11: f32;\nvar _param150: vec3<f32>;\nvar _param151: f32;\nvar _param152: f32;\nvar _lampModelLight: vec3<f32>;\nvar _param153: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param154: vec3<f32>;\nvar _param155: f32;\nvar _param156: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local12: f32;\nvar _param157: f32;\nvar _param158: f32;\nvar _param159: f32;\nvar _param160: f32;\nvar _param161: f32;\nvar _param162: f32;\nvar _param163: f32;\nvar _param164: f32;\nvar _param165: f32;","var _param166: f32;\nvar _lampHighlight: vec3<f32>;\nvar _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param167: vec3<f32>;\nvar _param168: vec3<f32>;\nvar _param169: vec3<f32>;\nvar _param170: vec2<f32>;\nvar _param171: vec2<f32>;\nvar _signedForm: f32;\nvar _param172: vec3<f32>;\nvar _param173: vec3<f32>;","var _param174: vec3<f32>;\nvar _param175: vec3<f32>;\nvar _param176: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local13: f32;","var _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _areaCentreVec: vec3<f32>;\nvar _areaCentreDist: f32;\nvar _areaCentreNdl: f32;\nvar _local14: f32;\nvar _areaGrazing: f32;\nvar _areaNormalOffset: f32;\nvar _areaShadowFrom: vec3<f32>;\nvar _areaLayer: i32;\nvar _param177: f32;\nvar _param178: vec3<f32>;\nvar _param179: f32;\nvar _param180: f32;\nvar _param181: vec3<f32>;\nvar _param182: vec3<f32>;\nvar _param183: vec2<f32>;\nvar _param184: f32;\nvar _param185: vec3<f32>;\nvar _param186: f32;\nvar _param187: f32;\nvar _param188: vec3<f32>;\nvar _param189: vec3<f32>;\nvar _param190: vec2<f32>;","var _areaLiveLayer: i32;\nvar _param191: f32;\nvar _param192: vec3<f32>;\nvar _param193: f32;\nvar _param194: f32;","var _param195: vec3<f32>;\nvar _param196: vec3<f32>;\nvar _param197: vec2<f32>;\nvar _param198: f32;\nvar _param199: vec3<f32>;\nvar _param200: f32;\nvar _param201: f32;\nvar _param202: vec3<f32>;\nvar _param203: vec3<f32>;\nvar _param204: vec2<f32>;","var _param205: vec3<f32>;\nvar _param206: vec3<f32>;\nvar _param207: vec3<f32>;\nvar _param208: vec2<f32>;\nvar _param209: vec3<f32>;\nvar _param210: f32;\nvar _param211: f32;\nvar _param212: vec3<f32>;\nvar _param213: vec3<f32>;\nvar _param214: vec3<f32>;\nvar _param215: f32;\nvar _param216: vec3<f32>;\nvar _param217: f32;","var _param218: bool;\nvar _param219: vec3<f32>;\nvar _param220: vec3<f32>;\nvar _lampOpenFloor: vec3<f32>;","var _lampShade: vec3<f32>;\nvar _param221: vec3<f32>;\nvar _param222: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param223: vec3<f32>;\nvar _param224: vec3<f32>;\nvar _local15: vec3<f32>;\nvar _param225: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local16: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param226: vec3<f32>;\nvar _fxGlow: f32;\nvar _local17: f32;","var _param227: f32;","var _param228: vec2<f32>;\nvar _param229: vec3<f32>;","var _inside: vec3<f32>;\nvar _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param230: f32;\nvar _param231: f32;","var _param232: vec3<f32>;\nvar _param233: f32;\nvar _param234: vec3<f32>;\nvar _param235: f32;","var _glow: vec3<f32>;\nvar _param236: f32;\nvar _param237: f32;\nvar _param238: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local18: vec3<f32>;\nvar _param239: vec3<f32>;\nvar _refractN: vec3<f32>;\nvar _param240: vec3<f32>;\nvar _param241: vec3<f32>;\nvar _param242: vec2<f32>;\nvar _param243: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param244: vec3<f32>;\nvar _param245: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param246: vec3<f32>;\nvar _alpha: f32;\nvar _z: f32;\nvar _falloff1: f32;","var _param247: vec3<f32>;\nvar _param248: vec3<f32>;\nvar _param249: f32;\nvar _param250: f32;\nvar _param251: f32;","_areaWindow = clamp((1f - pow((length((_lightPos - vWorldPos_1)) / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_areaForm = mix(max(0f, _areaForm), abs(_areaForm), _areaTwoSided);\nif (_areaForm > 0f) {\nlet _e99 = _lightColor;\nlet _e100 = _areaWindow;\nlet _e101 = _areaWindow;\n_param114 = _seenCentre;\n_param115 = _lightDir;\n_param116 = _iesAxis;\n_param117 = _seenHalf;\n_param118 = (_e99 * (_e100 * _e101));\n_param119 = _areaForm;\n_param120 = 1f;\n_param121 = vec3<f32>(1f, 1f, 1f);\n_param122 = _n;\n_param123 = _albedo;\n_param124 = _metal;\n_param125 = _specColor;\n_param126 = _surfaceRoughness;\n_param127 = _modelled;\n_param128 = _lampOpen;\n_param129 = _lampShadowed;\nareaLightAdd((&_param114), (&_param115), (&_param116), (&_param117), (&_param118), (&_param119), (&_param120), (&_param121), (&_param122), (&_param123), (&_param124), (&_param125), (&_param126), (&_param127), (&_param128), (&_param129));\n_lampOpen = _param128;\n_lampShadowed = _param129;\n}\ncontinue;\n}\nif (_lightWeight < 0f) {\n_lightWeight = (-(_lightWeight) * (1f - _driftShare));\n}\n_toLight = (_lightPos - vWorldPos_1);\n_dist = length(_toLight);\n_coneFalloff = smoothstep(_lightCone[1u], _lightCone[0u], dot((-(_toLight) / vec3(max(_dist, 0.0001f))), _lightDir));\nif (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif (unnamed_2.uLightFalloff == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local7 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local7 = 0f;\n}\n_backNdl = _local7;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_grazing = (1f - _ndl1);\n_normalOffset = ((((0.06f + (_dist * 0.05f)) * _grazing) * _grazing) + 0.02f);\nlet _e102 = vWorldPos_1;\nif ((_thin > 0f) && (_ndl1 <= 0f)) {\n_local8 = -(_n);","} else {\n_local8 = _n;\n}\n_receiverPoint = (_e102 + (_local8 * _normalOffset));\n_occl = 1f;","if ((_layer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e103 = _receiverPoint;\nlet _e104 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e105 = _shadowRead;\nlet _e106 = _shadowRead;\nlet _e107 = _shadowRead;\n_param130 = f32(_layer);\n_param131 = (_e103 - _e104.xyz);\n_param132 = (unnamed_2.uPointShadowProjection[_e105][3u]);\n_param133 = (unnamed_2.uPointShadowNear[_e106][0u]);\n_param134 = (unnamed_2.uPointShadowSize[_e107][0u]);\nlet _e108 = pointGlassTint((&_param130), (&_param131), (&_param132), (&_param133), (&_param134));\n_staticGlass = _e108;\nlet _e109 = _receiverPoint;\nlet _e110 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e111 = _shadowRead;\nlet _e112 = _shadowRead;\nlet _e113 = _shadowRead;","_param135 = f32(_layer);\n_param136 = (_e109 - _e110.xyz);","_param137 = (unnamed_2.uPointShadowProjection[_e111][3u]);\n_param138 = (unnamed_2.uPointShadowNear[_e112][0u]);\n_param139 = (unnamed_2.uPointShadowSize[_e113][0u]);\nlet _e114 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param135), (&_param136), (&_param137), (&_param138), (&_param139));\n_occl = mix(1f, _e114, (unnamed_2.uPointShadowWeight[_shadowRead][0u]));\n}\n_liveOccl = 1f;\n_liveWeight = 0f;\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local10 = (unnamed_2.uLivePointShadowLayer[_shadowRead][0u]);","if ((_liveLayer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e115 = _receiverPoint;\nlet _e116 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e117 = _shadowRead;\nlet _e118 = _shadowRead;\nlet _e119 = _shadowRead;\n_param140 = f32(_liveLayer);\n_param141 = (_e115 - _e116.xyz);\n_param142 = (unnamed_2.uLivePointShadowProjection[_e117][3u]);\n_param143 = (unnamed_2.uLivePointShadowNear[_e118][0u]);\n_param144 = (unnamed_2.uLivePointShadowSize[_e119][0u]);","let _e120 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param140), (&_param141), (&_param142), (&_param143), (&_param144));\n_liveOccl = _e120;\n_liveWeight = (unnamed_2.uLivePointShadowWeight[_shadowRead][0u]);\nlet _e121 = _receiverPoint;\nlet _e122 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e123 = _shadowRead;\nlet _e124 = _shadowRead;\nlet _e125 = _shadowRead;\n_param145 = f32(_liveLayer);\n_param146 = (_e121 - _e122.xyz);\n_param147 = (unnamed_2.uLivePointShadowProjection[_e123][3u]);\n_param148 = (unnamed_2.uLivePointShadowNear[_e124][0u]);\n_param149 = (unnamed_2.uLivePointShadowSize[_e125][0u]);","let _e126 = pointGlassTint((&_param145), (&_param146), (&_param147), (&_param148), (&_param149));\n_liveGlass = _e126;\n}\n_occl = (_occl * mix(1f, _liveOccl, _liveWeight));\n_lampGlass = (mix(vec3<f32>(1f, 1f, 1f), _staticGlass, vec3((unnamed_2.uPointShadowWeight[_shadowRead][0u]))) * mix(vec3<f32>(1f, 1f, 1f), _liveGlass, vec3(_liveWeight)));\n_shaded = mix(1f, _occl, _shadowWeight);\n_iesRow = max(_iesProfile, 0f);\n_iesRay = (-(_toLight) / vec3(max(_dist, 0.0001f)));\n_iesU = 0f;","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e127 = (_lightExponent > 0f);\n_phi14 = _e127;\nif !(_e127) {\n_phi14 = (unnamed_2.uLightFalloff == 1i);\n}\nif _phi14 {\n_local11 = _falloff;\n} else {\n_local11 = (_falloff * _falloff);","_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param150 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param151 = _lightSourceRadius;\n_param152 = _dist;","modelLight((&_param150), (&_param151), (&_param152));\n_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e128 = mDiffuse;\n_param153 = _shaded;\nlet _e129 = modelShade((&_param153));\n_lampShadowed = (_lampShadowed + ((((_e128 * _e129) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e130 = _toEyeLamp;\nlet _e131 = _lampHalfway;","_param154 = _specColor;\n_param155 = max(dot(_e130, _e131), 0f);\n_param156 = _metal;\nlet _e132 = highlightTint((&_param154), (&_param155), (&_param156));","_lampSpec = _e132;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e133 = physicalSpecular();","if _e133 {\nlet _e134 = _n;\nlet _e135 = _toEyeLamp;\n_param157 = _lampNdh;\n_param158 = _ndl1;\n_param159 = dot(_e134, _e135);\n_param160 = _surfaceRoughness;\n_param161 = _lightSourceRadius;\n_param162 = _dist;\nlet _e136 = physicalLobe((&_param157), (&_param158), (&_param159), (&_param160), (&_param161), (&_param162));\n_local12 = _e136;","} else {\n_param163 = _lampNdh;\n_param164 = _surfaceRoughness;\n_param165 = _lightSourceRadius;\n_param166 = _dist;\nlet _e137 = sphereLobe((&_param163), (&_param164), (&_param165), (&_param166));\n_local12 = _e137;\n}\n_lampLobe = _local12;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_lampShadowed = (_lampShadowed + ((_lampHighlight * _shaded) * _lampGlass));\n}\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_slot = (_slot + 1i);\n}\n}\n_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e138 = _a;","_param167 = _seenCentre1;\n_param168 = _right;\n_param169 = _up;\n_param170 = _seenHalf1;\n_param171 = unnamed_2.uAreaLightSize[_e138].zw;\nlet _e139 = areaBarnDoors((&_param167), (&_param168), (&_param169), (&_param170), (&_param171));\n_seenCentre1 = _param167;\n_seenHalf1 = _param170;\nif !(_e139) {","continue;\n}\n_param172 = _n;\n_param173 = _seenCentre1;\n_param174 = _right;\n_param175 = _up;\n_param176 = _seenHalf1;\nlet _e140 = areaSignedForm((&_param172), (&_param173), (&_param174), (&_param175), (&_param176));\n_signedForm = _e140;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local13 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local13 = 0f;\n}\n_backForm = _local13;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_areaCentreVec = (_centre - vWorldPos_1);\n_areaCentreDist = length(_areaCentreVec);","_local14 = max(dot(_n, (_areaCentreVec / vec3(_areaCentreDist))), 0f);\n} else {\n_local14 = 0f;\n}\n_areaCentreNdl = _local14;\n_areaGrazing = (1f - _areaCentreNdl);\n_areaNormalOffset = ((((0.06f + (_areaCentreDist * 0.05f)) * _areaGrazing) * _areaGrazing) + 0.02f);\n_areaShadowFrom = ((vWorldPos_1 + (_n * _areaNormalOffset)) - _centre);\n_areaLayer = (unnamed_2.uAreaShadowLayer[_a][0u]);\nif (_areaLayer >= 0i) {\nlet _e141 = _a;\nlet _e142 = _a;\n_param177 = f32(_areaLayer);\n_param178 = _areaShadowFrom;\n_param179 = (unnamed_2.uAreaShadowFar[_e141][0u]);\n_param180 = (unnamed_2.uAreaShadowNear[_e142][0u]);","_param181 = _right;\n_param182 = _up;\n_param183 = _halfSize;\nlet _e143 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param177), (&_param178), (&_param179), (&_param180), (&_param181), (&_param182), (&_param183));\n_areaOccl = mix(1f, _e143, (unnamed_2.uAreaShadowWeight[_a][0u]));\nlet _e144 = _a;\nlet _e145 = _a;","_param184 = f32(_areaLayer);\n_param185 = _areaShadowFrom;\n_param186 = (unnamed_2.uAreaShadowFar[_e144][0u]);\n_param187 = (unnamed_2.uAreaShadowNear[_e145][0u]);\n_param188 = _right;\n_param189 = _up;\n_param190 = _halfSize;\nlet _e146 = areaGlassTint((&_param184), (&_param185), (&_param186), (&_param187), (&_param188), (&_param189), (&_param190));\n_areaGlass = mix(vec3<f32>(1f, 1f, 1f), _e146, vec3((unnamed_2.uAreaShadowWeight[_a][0u])));\n}\n_areaLiveLayer = (unnamed_2.uLiveAreaShadowLayer[_a][0u]);\nif (_areaLiveLayer >= 0i) {\nlet _e147 = _a;\nlet _e148 = _a;\n_param191 = f32(_areaLiveLayer);\n_param192 = _areaShadowFrom;\n_param193 = (unnamed_2.uLiveAreaShadowFar[_e147][0u]);\n_param194 = (unnamed_2.uLiveAreaShadowNear[_e148][0u]);\n_param195 = _right;\n_param196 = _up;\n_param197 = _halfSize;\nlet _e149 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param191), (&_param192), (&_param193), (&_param194), (&_param195), (&_param196), (&_param197));\n_areaOccl = (_areaOccl * mix(1f, _e149, (unnamed_2.uLiveAreaShadowWeight[_a][0u])));\nlet _e150 = _a;\nlet _e151 = _a;\n_param198 = f32(_areaLiveLayer);\n_param199 = _areaShadowFrom;\n_param200 = (unnamed_2.uLiveAreaShadowFar[_e150][0u]);\n_param201 = (unnamed_2.uLiveAreaShadowNear[_e151][0u]);\n_param202 = _right;\n_param203 = _up;\n_param204 = _halfSize;\nlet _e152 = areaGlassTint((&_param198), (&_param199), (&_param200), (&_param201), (&_param202), (&_param203), (&_param204));\n_areaGlass = (_areaGlass * mix(vec3<f32>(1f, 1f, 1f), _e152, vec3((unnamed_2.uLiveAreaShadowWeight[_a][0u]))));\n}\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e153 = _a;\n_param205 = _seenCentre1;\n_param206 = _right;\n_param207 = _up;\n_param208 = _seenHalf1;\n_param209 = unnamed_2.uAreaLightColor[_e153];\n_param210 = _form;\n_param211 = _areaOccl;\n_param212 = _areaGlass;\n_param213 = _n;\n_param214 = _albedo;\n_param215 = _metal;\n_param216 = _specColor;\n_param217 = _surfaceRoughness;\n_param218 = _modelled;\n_param219 = _lampOpen;\n_param220 = _lampShadowed;\nareaLightAdd((&_param205), (&_param206), (&_param207), (&_param208), (&_param209), (&_param210), (&_param211), (&_param212), (&_param213), (&_param214), (&_param215), (&_param216), (&_param217), (&_param218), (&_param219), (&_param220));\n_lampOpen = _param219;\n_lampShadowed = _param220;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}\n_lampOpenFloor = max(_lampOpen, vec3<f32>(0.000001f, 0.000001f, 0.000001f));\n_lampShade = (_lampShadowed / _lampOpenFloor);","_lampShade = clamp((_lampShade - (dpdx(_lampShade) * (f32((i32(gl_FragCoord_1[0u]) & 1i)) - 0.5f))), vec3(0f), vec3(1f));\n_lit = (_lit + (_lampOpenFloor * _lampShade));\nif (_driftShare > 0f) {\nif _seesBehind {\nlet _e154 = _n;\n_param221 = vWorldPos_1;\n_param222 = -(_e154);\nlet _e155 = driftLightIrradiance((&_param221), (&_param222));\n_glassGlow = (_glassGlow + (_e155 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param223 = vWorldPos_1;","_param224 = _n;","let _e156 = driftLightIrradiance((&_param223), (&_param224));\n_driftField = _e156;\nif _modelled {\n_param225 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e157 = modelIrradiance((&_param225));\n_local15 = _e157;\n} else {\n_local15 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local15);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local16 = _albedo;\n} else {\n_local16 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local16;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param226 = _surfaceAt;\nlet _e158 = emissiveTexel((&_param226));\n_emissiveMapped = (_e158 * unnamed_1.uEmissiveScale);","let _e159 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e159);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param227 = _surfaceAt[2u];","let _e160 = fxEmission((&_param227));\n_local17 = _e160;\n} else {\n_local17 = 1f;\n}\n_fxGlow = _local17;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param228 = _surfaceAt.xy;\n_param229 = _n;\nlet _e161 = overlayGlow((&_param228), (&_param229));\n_lit = (_lit + _e161);","if (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param230 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param231 = vWorldPos_1[1u];\nlet _e162 = mediumFog((&_param230), (&_param231));","_fog = _e162;\n}\nlet _e163 = modelDiffuseAlone();\nif _e163 {\n_param232 = (_diffuseAlone * _ormOcclusion);\n_param233 = _fog;\nlet _e164 = modelDiffuseOut((&_param232), (&_param233));\n_param234 = _e164;\n_param235 = 65504f;\nlet _e165 = heldLight((&_param234), (&_param235));\nlet _e166 = skinProfileCode();\noutColor = vec4<f32>(_e165.x, _e165.y, _e165.z, _e166);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e167 = vWorldPos_1;\nlet _e168 = unnamed_2.uCameraPos;\n_param236 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param237 = vWorldPos_1[1u];\n_param238 = normalize((_e167 - _e168));\nlet _e169 = mediumGlow((&_param236), (&_param237), (&_param238));\n_glow = _e169;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local18 = (_lit * (1f - _fog));\n} else {\nlet _e170 = _lit;\nlet _e171 = mediumColor();\n_local18 = (mix(_e170, _e171, vec3(_fog)) + _glow);\n}\n_param239 = _local18;\nlet _e172 = applyOutputTransform((&_param239));\n_shaded1 = _e172;\nif ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e173 = (unnamed_1.uLightingEnabled == 0i);\n_phi15 = _e173;\nif _e173 {\n_phi15 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi15 {\n_param240 = _refractN;\n_param241 = _surfaceAt;\n_param242 = _frameAt;\n_param243 = _frameTangents;\nlet _e174 = normalMapped((&_param240), (&_param241), (&_param242), (&_param243));\n_refractN = _e174;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e175 = unnamed_2.uView;","_seenN = (mat3x3<f32>(_e175[0].xyz, _e175[1].xyz, _e175[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param244 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param245 = 65504f;","let _e176 = heldLight((&_param244), (&_param245));\n_behind = _e176;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e177 = _shaded1;\nlet _e178 = _seen;\nlet _e179 = unnamed_1.uGlassTint;\nlet _e180 = _glassTransmission;\nlet _e181 = _fresnel1;\n_param246 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e182 = applyOutputTransform((&_param246));\n_shaded1 = (mix(_e177, (_e178 * _e179.xyz), vec3((_e180 * (1f - _e181)))) + _e182);\n} else {\n_shaded1 = _seen;\n}\n}\n_alpha = ((unnamed_1.uOpacity * _coverage) * select(vAlpha_1, 1f, (unnamed_1.uWriteMode[2u] != 0f)));\nif (unnamed_1.uWriteMode[0u] != 0f) {\n_z = (distance(vWorldPos_1, unnamed_2.uCameraPos) / 200f);\n_falloff1 = (0.03f / (0.00001f + (((_z * _z) * _z) * _z)));","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e183 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e183.x, _e183.y, _e183.z, (_alpha * _w));\nreturn;\n}","_param247 = _reflectedProbe;\n_param248 = _reflectedTint;\n_param249 = _reflectedRoughness;\n_param250 = _ormOcclusion;\n_param251 = _fog;\nreflectionSurfaceOut((&_param247), (&_param248), (&_param249), (&_param250), (&_param251));","let _e184 = _shaded1;\noutColor = vec4<f32>(_e184.x, _e184.y, _e184.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(46) \nvar uClusterTable_t: texture_2d<u32>;\n@group(0) @binding(44) \nvar uEnvironment_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uEnvironment_s: sampler;\n@group(0) @binding(51) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(52) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(50) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(53) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(54) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(48) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(49) \nvar uFixtureAtlas_s: sampler;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> vEmissive_1: f32;\nvar<private> vThickness_1: f32;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;\n@group(0) @binding(47) \nvar uShared_shadow_s: sampler;","fn octInsetUv(_d: ptr<function, vec3<f32>>, _edge: ptr<function, f32>) -> vec2<f32> {\nvar _param: vec3<f32>;\n_param = (*_d);\nlet _e = octEncode((&_param));\nreturn (((_e * ((*_edge) - 2f)) + vec2(1f)) / vec2((*_edge)));\n}","fn probeCoord(_dir: ptr<function, vec3<f32>>, _level: ptr<function, f32>, _layer: ptr<function, f32>) -> vec3<f32> {\nvar _levelEdge: f32;","var _param: vec3<f32>;\nvar _param1: f32;\n_levelEdge = max((unnamed_2.uEnvironmentEdge / exp2((*_level))), 4f);\n_param = (*_dir);\n_param1 = _levelEdge;","let _e = octInsetUv((&_param), (&_param1));\nreturn vec3<f32>(_e.x, _e.y, (*_layer));\n}","fn probeRadiance(_dir: ptr<function, vec3<f32>>, _lod: ptr<function, f32>, _layerIndex: ptr<function, f32>) -> vec3<f32> {\nvar _layer: f32;\nvar _lo: f32;\nvar _hi: f32;\nvar _coarse: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _fine: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: f32;\nvar _param5: f32;\n_layer = ((*_layerIndex) + unnamed_2.uProbeGridSets[1u]);\n_lo = clamp(floor((*_lod)), 0f, unnamed_2.uEnvironmentMaxLod);\n_hi = min((_lo + 1f), unnamed_2.uEnvironmentMaxLod);\n_param = (*_dir);\n_param1 = _hi;\n_param2 = _layer;\nlet _e = probeCoord((&_param), (&_param1), (&_param2));","_coarse = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e.x, _e.y), i32(_e.z), _hi).xyz;\n_param3 = (*_dir);\n_param4 = _lo;\n_param5 = _layer;\nlet _e1 = probeCoord((&_param3), (&_param4), (&_param5));\n_fine = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e1.x, _e1.y), i32(_e1.z), _lo).xyz;\nreturn mix(_fine, _coarse, vec3(clamp(((*_lod) - _lo), 0f, 1f)));\n}","fn probeLayer(_index: ptr<function, vec3<f32>>) -> f32 {\nvar _top: vec3<f32>;\nvar _held: vec3<f32>;\n_top = max((unnamed_2.uProbeGridCounts - vec3(1f)), vec3<f32>(0f, 0f, 0f));\n_held = clamp((*_index), vec3<f32>(0f, 0f, 0f), _top);\nreturn (_held[0u] + (unnamed_2.uProbeGridCounts[0u] * (_held[1u] + (unnamed_2.uProbeGridCounts[1u] * _held[2u]))));\n}","fn probeCell(_worldPos: ptr<function, vec3<f32>>, _base: ptr<function, vec3<f32>>, _frac: ptr<function, vec3<f32>>) {\nvar _top: vec3<f32>;\nvar _local: vec3<f32>;\n_top = max((unnamed_2.uProbeGridCounts - vec3(1f)), vec3<f32>(0f, 0f, 0f));\n_local = clamp((((*_worldPos) - unnamed_2.uProbeGridOrigin) * unnamed_2.uProbeGridInvSpacing), vec3<f32>(0f, 0f, 0f), _top);\n(*_base) = min(floor(_local), max((_top - vec3(1f)), vec3<f32>(0f, 0f, 0f)));\n(*_frac) = (_local - (*_base));\n(*_frac) = ((*_frac) * step(vec3<f32>(1.5f, 1.5f, 1.5f), unnamed_2.uProbeGridCounts));","fn gridRadiance(_dir: ptr<function, vec3<f32>>, _lod: ptr<function, f32>, _worldPos: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _base: vec3<f32>;\nvar _frac: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _between: vec3<f32>;","var _nearest: vec3<f32>;\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\nvar _t: f32;\nvar _near: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _param6: f32;\nvar _param7: vec3<f32>;","var _param8: vec3<f32>;\nvar _param9: f32;\nvar _param10: f32;\nvar _phi: bool;\n_param = (*_worldPos);\nprobeCell((&_param), (&_param1), (&_param2));\n_base = _param1;\n_frac = _param2;\n_between = min(_frac, (vec3(1f) - _frac));\n_nearest = (_base + step(vec3<f32>(0.5f, 0.5f, 0.5f), _frac));\n_low = _nearest;\n_high = _nearest;\n_t = 0f;\nlet _e = (_between[0u] >= _between[1u]);\n_phi = _e;\nif _e {\n_phi = (_between[0u] >= _between[2u]);\n}\nif _phi {\n_low[0u] = _base[0u];\n_high[0u] = (_base[0u] + 1f);\n_t = _frac[0u];\n} else {\nif (_between[1u] >= _between[2u]) {\n_low[1u] = _base[1u];\n_high[1u] = (_base[1u] + 1f);\n_t = _frac[1u];\n} else {\n_low[2u] = _base[2u];\n_high[2u] = (_base[2u] + 1f);\n_t = _frac[2u];\n}\n}\n_param3 = _low;\nlet _e1 = probeLayer((&_param3));\n_param4 = (*_dir);\n_param5 = (*_lod);\n_param6 = _e1;\nlet _e2 = probeRadiance((&_param4), (&_param5), (&_param6));","_near = _e2;\nif (_t <= 0f) {\nreturn _near;\n}\nlet _e3 = _near;","_param7 = _high;\nlet _e4 = probeLayer((&_param7));","_param8 = (*_dir);","_param9 = (*_lod);\n_param10 = _e4;\nlet _e5 = probeRadiance((&_param8), (&_param9), (&_param10));\nreturn mix(_e3, _e5, vec3(_t));\n}","var _swingRad: f32;\nvar _boxLod: f32;\nvar _lobeRough: f32;\nvar _lod: f32;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _dfg: vec2<f32>;\nvar _param3: f32;\nvar _param4: f32;\n_mirrored = reflect(-(mToEye), fCoatNormal);\nfRoom = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));\n_swingRad = max(length(fwidth(_mirrored)), 0.000001f);\n_boxLod = max((fCoatRoughness * unnamed_2.uEnvironmentMaxLod), log2(max(((_swingRad * unnamed_2.uEnvironmentEdge) * 0.6366f), 1f)));\n_lobeRough = min(1f, sqrt(((fCoatRoughness * fCoatRoughness) + (0.25f * min(_swingRad, 1f)))));\n_lod = clamp(mix(_boxLod, (_lobeRough * unnamed_2.uEnvironmentMaxLod), unnamed_1.uEnvironmentDials[0u]), 0f, unnamed_2.uEnvironmentMaxLod);\nlet _e = fRoom;\n_param = _mirrored;\n_param1 = _lod;\n_param2 = vWorldPos_1;\nlet _e1 = gridRadiance((&_param), (&_param1), (&_param2));\nfRoom = mix(_e, _e1, vec3(unnamed_2.uEnvironmentEnabled));\n_param3 = max(dot(fCoatNormal, mToEye), 0f);\n_param4 = fCoatRoughness;","let _e2 = envBrdfApprox((&_param3), (&_param4));\n_dfg = _e2;\nfRoomShare = (fCoat * ((0.04f * _dfg[0u]) + _dfg[1u]));\nreturn (((fRoom * fRoomShare) + (fSheenAround * (*_ambient))) + (mOver * (*_sun)));\n}","fn envSpecularEnergy(_f0_: ptr<function, f32>, _dfg: ptr<function, vec2<f32>>) -> f32 {\nvar _single: f32;\nvar _energy: f32;\nvar _missing: f32;\nvar _average: f32;","var _multi: f32;\n_single = (((*_f0_) * (*_dfg)[0u]) + (*_dfg)[1u]);\n_energy = ((*_dfg)[0u] + (*_dfg)[1u]);\n_missing = (1f - _energy);","_average = ((*_f0_) + ((1f - (*_f0_)) / 21f));\n_multi = ((_single * _average) / (1f - (_missing * _average)));\nreturn (_single + (_multi * _missing));\n}","fn probeGridOutside(_n: ptr<function, vec3<f32>>, _worldPos: ptr<function, vec3<f32>>) -> f32 {\nvar _top: vec3<f32>;\nvar _local: vec3<f32>;\nvar _beyond: vec3<f32>;\nvar _distanceM: f32;\n_top = max((unnamed_2.uProbeGridCounts - vec3(1f)), vec3<f32>(0f, 0f, 0f));\n_local = (((*_worldPos) - unnamed_2.uProbeGridOrigin) * unnamed_2.uProbeGridInvSpacing);\n_beyond = ((_local - clamp(_local, vec3<f32>(0f, 0f, 0f), _top)) / max(unnamed_2.uProbeGridInvSpacing, vec3<f32>(0.000001f, 0.000001f, 0.000001f)));\n_beyond = (_beyond * step(vec3<f32>(1.5f, 1.5f, 1.5f), unnamed_2.uProbeGridCounts));\n_distanceM = length(_beyond);\nif (_distanceM <= 0f) {\nreturn 0f;","}\nreturn (smoothstep(1f, 2.5f, _distanceM) * smoothstep(0f, 0.5f, dot((*_n), (_beyond / vec3(_distanceM)))));\n}","fn probeLayerCount() -> f32 {\nreturn ((unnamed_2.uProbeGridCounts[0u] * unnamed_2.uProbeGridCounts[1u]) * unnamed_2.uProbeGridCounts[2u]);\n}","fn probeVisible(_fromProbe: ptr<function, vec3<f32>>, _distanceM: ptr<function, f32>, _layer: ptr<function, f32>) -> f32 {\nvar _moments: vec2<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _variance: f32;\nvar _beyond: f32;\nvar _chebyshev: f32;\n_param = (*_fromProbe);\n_param1 = unnamed_2.uEnvironmentEdge;\nlet _e = octInsetUv((&_param), (&_param1));\nlet _e1 = (*_layer);\nlet _e2 = probeLayerCount();\nlet _e3 = vec3<f32>(_e.x, _e.y, (_e1 + _e2));\n_moments = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e3.x, _e3.y), i32(_e3.z), 0f).xy;\nif ((*_distanceM) <= _moments[0u]) {\nreturn 1f;\n}\n_variance = max(abs(((_moments[0u] * _moments[0u]) - _moments[1u])), 0.02f);\n_beyond = ((*_distanceM) - _moments[0u]);\n_chebyshev = (_variance / (_variance + (_beyond * _beyond)));","return pow(_chebyshev, 3f);\n}","fn probeIrradiance(_dir: ptr<function, vec3<f32>>, _layer: ptr<function, f32>) -> vec3<f32> {\nvar _level: f32;\nvar _last: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: f32;","var _newest: vec3<f32>;","var _param3: vec3<f32>;\nvar _param4: f32;\nvar _param5: f32;\n_level = unnamed_2.uEnvironmentIrradianceLevel;\nlet _e = (*_layer);\nlet _e1 = unnamed_2.uProbeGridSets[0u];\n_param = (*_dir);\n_param1 = _level;\n_param2 = (_e + _e1);\nlet _e2 = probeCoord((&_param), (&_param1), (&_param2));\n_last = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e2.x, _e2.y), i32(_e2.z), _level).xyz;\nif (unnamed_2.uProbeGridSets[2u] <= 0f) {\nreturn _last;\n}\nlet _e3 = (*_layer);\nlet _e4 = unnamed_2.uProbeGridSets[1u];\n_param3 = (*_dir);\n_param4 = _level;","_param5 = (_e3 + _e4);\nlet _e5 = probeCoord((&_param3), (&_param4), (&_param5));\n_newest = textureSampleLevel(uEnvironment_t, uEnvironment_s, vec2<f32>(_e5.x, _e5.y), i32(_e5.z), _level).xyz;\nreturn mix(_last, _newest, vec3(unnamed_2.uProbeGridSets[2u]));\n}","fn gridIrradiance(_dir: ptr<function, vec3<f32>>, _worldPos: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _base: vec3<f32>;\nvar _frac: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _sum: vec3<f32>;\nvar _total: f32;\nvar _nearestDistance: f32;\nvar _nearestColour: vec3<f32>;\nvar _c: i32;\nvar _corner: vec3<f32>;\nvar _axisWeight: vec3<f32>;\nvar _weight: f32;\nvar _layer: f32;\nvar _param3: vec3<f32>;\nvar _colour: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: f32;\nvar _kept: f32;\nvar _fromProbe: vec3<f32>;\nvar _distanceM: f32;\nvar _seen: f32;\nvar _local: f32;\nvar _param6: vec3<f32>;\nvar _param7: f32;\nvar _param8: f32;\nvar _local1: vec3<f32>;\n_param = (*_worldPos);\nprobeCell((&_param), (&_param1), (&_param2));\n_base = _param1;\n_frac = _param2;\n_sum = vec3<f32>(0f, 0f, 0f);\n_total = 0f;\n_nearestDistance = 1000000000000000000000000000000f;\n_nearestColour = vec3<f32>(0f, 0f, 0f);\n_c = 0i;","loop {\nif (_c < 8i) {\n_corner = vec3<f32>(f32((_c & 1i)), f32(((_c >> bitcast<u32>(1i)) & 1i)), f32(((_c >> bitcast<u32>(2i)) & 1i)));\n_axisWeight = mix((vec3(1f) - _frac), _frac, _corner);\n_weight = ((_axisWeight[0u] * _axisWeight[1u]) * _axisWeight[2u]);\nif (_weight <= 0f) {\ncontinue;\n}\n_param3 = (_base + _corner);\nlet _e = probeLayer((&_param3));","_layer = _e;\n_param4 = (*_dir);\n_param5 = _layer;\nlet _e1 = probeIrradiance((&_param4), (&_param5));\n_colour = _e1;\n_kept = _weight;\nif (unnamed_2.uProbeVisibilityEnabled > 0.5f) {\n_fromProbe = ((*_worldPos) - (unnamed_2.uProbeGridOrigin + ((_base + _corner) / unnamed_2.uProbeGridInvSpacing)));\n_distanceM = length(_fromProbe);\nif (_distanceM > 0f) {\n_param6 = (_fromProbe / vec3(_distanceM));\n_param7 = _distanceM;\n_param8 = _layer;\nlet _e2 = probeVisible((&_param6), (&_param7), (&_param8));\n_local = _e2;\n} else {\n_local = 1f;\n}\n_seen = _local;\n_kept = (_weight * _seen);\n_kept = select(_kept, 0f, (_kept < 0.01f));\nif (_distanceM < _nearestDistance) {\n_nearestDistance = _distanceM;\n_nearestColour = _colour;\n}\n}\n_sum = (_sum + (_colour * _kept));\n_total = (_total + _kept);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_c = (_c + 1i);\n}\n}\nif (unnamed_2.uProbeVisibilityEnabled <= 0.5f) {\nreturn _sum;\n}\nif (_total > 0f) {\n_local1 = (_sum / vec3(_total));\n} else {\n_local1 = _nearestColour;\n}\nreturn _local1;\n}","var _ndl: f32;\nvar _surfaceN: vec3<f32>;\nvar _surfaceNdl: f32;\nvar _sunShade: f32;\nvar _sunGlass: vec3<f32>;\nvar _sunColor: vec3<f32>;\nvar _sunFacing: f32;\nvar _direct: f32;\nvar _ambient: vec3<f32>;\nvar _irradiance: vec3<f32>;","var _param58: vec3<f32>;\nvar _param59: vec3<f32>;\nvar _param60: vec3<f32>;\nvar _param61: vec3<f32>;","var _param62: vec3<f32>;\nvar _sunModelSpecular: vec3<f32>;\nvar _param63: vec3<f32>;\nvar _param64: f32;","var _param65: f32;\nvar _sunModelFacing: f32;\nvar _param66: vec3<f32>;\nvar _param67: f32;\nvar _param68: vec3<f32>;\nvar _param69: vec3<f32>;\nvar _param70: f32;\nvar _halfway: vec3<f32>;\nvar _specColor: vec3<f32>;\nvar _sunVoH: f32;\nvar _sunSpec: vec3<f32>;\nvar _param71: vec3<f32>;\nvar _param72: f32;\nvar _param73: f32;","var _sunNdh: f32;\nvar _sunLobe: f32;\nvar _local1: f32;\nvar _param74: f32;\nvar _param75: f32;\nvar _param76: f32;\nvar _param77: f32;\nvar _param78: f32;\nvar _param79: f32;\nvar _param80: f32;\nvar _param81: f32;\nvar _sunHighlight: vec3<f32>;","var _grainMix: f32;\nvar _param82: vec3<f32>;\nvar _param83: vec3<f32>;\nvar _toEye: vec3<f32>;\nvar _mirrored: vec3<f32>;","var _local2: vec3<f32>;\nvar _param84: vec3<f32>;\nvar _environment: vec3<f32>;\nvar _faceTexels: f32;\nvar _swingRad: f32;\nvar _boxLod: f32;\nvar _footprintRough: f32;\nvar _lobeRough: f32;\nvar _envLod: f32;\nvar _room: vec3<f32>;\nvar _param85: vec3<f32>;\nvar _param86: f32;","var _param87: vec3<f32>;\nvar _span: f32;\nvar _rough: f32;\nvar _facing: f32;\nvar _f0: f32;\nvar _fresnel: f32;","var _reflectAmount: f32;\nvar _ndv: f32;\nvar _dfg: vec2<f32>;\nvar _param88: f32;\nvar _param89: f32;\nvar _integrated: f32;","var _param90: f32;\nvar _param91: vec2<f32>;\nvar _weight: f32;\nvar _param92: f32;\nvar _param93: vec3<f32>;\nvar _param94: vec3<f32>;","var _param95: vec3<f32>;\nvar _param96: vec3<f32>;\nvar _param97: vec3<f32>;\nvar _param98: f32;","var _param99: vec3<f32>;\nvar _param100: vec3<f32>;\nvar _param101: f32;\nvar _param102: f32;\nvar _param103: f32;","var _param104: vec3<f32>;","var _clusterHalfW: f32;\nvar _clusterTileX: i32;\nvar _clusterTileY: i32;\nvar _clusterSlice: i32;\nvar _param105: i32;","var _areaDoors: vec2<f32>;\nvar _clusteredArea: bool;\nvar _areaTwoSided: f32;\nvar _packedIndices: vec4<u32>;\nvar _param106: i32;","var _component: i32;\nvar _packedIndex: u32;\nvar _local3: u32;\nvar _local4: u32;\nvar _local5: u32;\nvar _i: i32;\nvar _record: i32;\nvar _rec0_: vec4<u32>;\nvar _param107: i32;\nvar _lightPos: vec3<f32>;\nvar _lightRadius: f32;\nvar _rec1_: vec4<u32>;\nvar _param108: i32;\nvar _lightColor: vec3<f32>;\nvar _sizeAndWeight: vec2<f32>;\nvar _lightSourceRadius: f32;\nvar _lightWeight: f32;\nvar _shadowSlot: i32;\nvar _lightDir: vec3<f32>;\nvar _lightCone: vec2<f32>;\nvar _iesProfile: f32;\nvar _iesAxis: vec3<f32>;\nvar _cookie: f32;\nvar _rec2_: vec4<u32>;\nvar _param109: i32;\nvar _rec3_: vec4<u32>;\nvar _param110: i32;\nvar _rec4_: vec4<u32>;\nvar _param111: i32;","var _rec5_: vec4<u32>;\nvar _param112: i32;\nvar _local6: i32;\nvar _litChannels: i32;\nvar _surfaceChannels: i32;\nvar _seenCentre: vec3<f32>;\nvar _seenHalf: vec2<f32>;\nvar _param113: vec3<f32>;\nvar _param114: vec3<f32>;\nvar _param115: vec3<f32>;\nvar _param116: vec2<f32>;\nvar _param117: vec2<f32>;\nvar _areaForm: f32;\nvar _param118: vec3<f32>;\nvar _param119: vec3<f32>;\nvar _param120: vec3<f32>;","var _param121: vec3<f32>;\nvar _param122: vec2<f32>;\nvar _areaWindow: f32;","var _param123: vec3<f32>;\nvar _param124: vec3<f32>;\nvar _param125: vec3<f32>;\nvar _param126: vec2<f32>;\nvar _param127: vec3<f32>;\nvar _param128: f32;\nvar _param129: f32;\nvar _param130: vec3<f32>;\nvar _param131: vec3<f32>;\nvar _param132: vec3<f32>;\nvar _param133: f32;\nvar _param134: vec3<f32>;\nvar _param135: f32;\nvar _param136: bool;\nvar _param137: vec3<f32>;\nvar _param138: vec3<f32>;\nvar _toLight: vec3<f32>;\nvar _dist: f32;\nvar _coneFalloff: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window1: f32;\nvar _ndl1: f32;\nvar _backNdl: f32;\nvar _local7: f32;\nvar _shadowWeight: f32;\nvar _occl: f32;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local8: f32;\nvar _param139: vec3<f32>;\nvar _param140: f32;\nvar _param141: f32;\nvar _lampModelLight: vec3<f32>;\nvar _param142: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param143: vec3<f32>;\nvar _param144: f32;\nvar _param145: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local9: f32;\nvar _param146: f32;\nvar _param147: f32;","var _param148: f32;\nvar _param149: f32;\nvar _param150: f32;","var _param151: f32;\nvar _param152: f32;\nvar _param153: f32;\nvar _param154: f32;\nvar _param155: f32;\nvar _lampHighlight: vec3<f32>;\nvar _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param156: vec3<f32>;\nvar _param157: vec3<f32>;\nvar _param158: vec3<f32>;\nvar _param159: vec2<f32>;\nvar _param160: vec2<f32>;\nvar _signedForm: f32;\nvar _param161: vec3<f32>;\nvar _param162: vec3<f32>;\nvar _param163: vec3<f32>;\nvar _param164: vec3<f32>;\nvar _param165: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local10: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _param166: vec3<f32>;\nvar _param167: vec3<f32>;\nvar _param168: vec3<f32>;\nvar _param169: vec2<f32>;\nvar _param170: vec3<f32>;\nvar _param171: f32;\nvar _param172: f32;\nvar _param173: vec3<f32>;","var _param174: vec3<f32>;\nvar _param175: vec3<f32>;\nvar _param176: f32;\nvar _param177: vec3<f32>;","var _param178: f32;\nvar _param179: bool;\nvar _param180: vec3<f32>;\nvar _param181: vec3<f32>;\nvar _lampOpenFloor: vec3<f32>;","var _lampShade: vec3<f32>;\nvar _param182: vec3<f32>;\nvar _param183: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param184: vec3<f32>;\nvar _param185: vec3<f32>;\nvar _local11: vec3<f32>;\nvar _param186: vec3<f32>;","var _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param187: vec3<f32>;\nvar _fxGlow: f32;\nvar _local13: f32;","var _param188: f32;","var _param189: vec2<f32>;\nvar _param190: vec3<f32>;","var _inside: vec3<f32>;\nvar _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param191: f32;\nvar _param192: f32;\nvar _param193: vec3<f32>;\nvar _param194: f32;","var _param195: vec3<f32>;\nvar _param196: f32;\nvar _glow: vec3<f32>;\nvar _param197: f32;\nvar _param198: f32;\nvar _param199: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local14: vec3<f32>;\nvar _param200: vec3<f32>;\nvar _refractN: vec3<f32>;\nvar _param201: vec3<f32>;\nvar _param202: vec3<f32>;\nvar _param203: vec2<f32>;\nvar _param204: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param205: vec3<f32>;\nvar _param206: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param207: vec3<f32>;\nvar _alpha: f32;\nvar _z: f32;\nvar _falloff1: f32;","var _param208: vec3<f32>;\nvar _param209: vec3<f32>;\nvar _param210: f32;\nvar _param211: f32;\nvar _param212: f32;","let _e51 = modelAlbedoAlone();\nif _e51 {\nlet _e52 = _albedo;\noutColor = vec4<f32>(_e52.x, _e52.y, _e52.z, 1f);\nreturn;\n}\n_sunDot = dot(_n, unnamed_2.uDirectionalDir);\n_ndl = max(_sunDot, 0f);\n_surfaceN = normalize(vNormal_1);\nif _backFace {\n_surfaceN = -(_surfaceN);\n}\n_surfaceNdl = dot(_surfaceN, unnamed_2.uDirectionalDir);\n_sunShade = 1f;\n_sunGlass = vec3<f32>(1f, 1f, 1f);\n_sunColor = (unnamed_2.uDirectionalColor * _sunGlass);\n_sunShade = (_sunShade * vSkyDirect_1);\n_sunFacing = smoothstep(0f, 0.02f, _surfaceNdl);\n_direct = ((_ndl * _sunShade) * _sunFacing);\nif _seesBehind {\n_glassGlow = (_glassGlow + ((_sunColor * max(-(_surfaceNdl), 0f)) * _sunShade));\n}\n_ambient = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_n[1u] * 0.5f) + 0.5f)));\n_param58 = _n;\n_param59 = vWorldPos_1;\nlet _e53 = gridIrradiance((&_param58), (&_param59));\n_irradiance = _e53;\nlet _e54 = _irradiance;","let _e55 = _ambient;\n_param60 = _surfaceN;\n_param61 = vWorldPos_1;\nlet _e56 = probeGridOutside((&_param60), (&_param61));\n_irradiance = mix(_e54, _e55, vec3(_e56));\n_ambient = mix(_ambient, _irradiance, vec3((unnamed_2.uProbeGridAmbient * unnamed_2.uEnvironmentEnabled)));\nif ((unnamed_1.uAmbientSH[6i][3u]) > 0.5f) {\n_param62 = _n;\nlet _e57 = ambientHarmonics((&_param62));","_ambient = _e57;\n}\n_phi9 = LAYERED;","let _e58 = layered();","_phi9 = _e58;","if _phi9 {\nlet _e59 = layeredAmbient();\n_ambient = (_ambient * _e59);\n}","_sunModelSpecular = vec3<f32>(0f, 0f, 0f);\nif _modelled {\n_param63 = unnamed_2.uDirectionalDir;\n_param64 = 0f;\n_param65 = 0f;\nmodelLight((&_param63), (&_param64), (&_param65));\n_sunModelFacing = select(_sunFacing, 1f, _modelledBehind);\n_param66 = _ambient;","let _e60 = modelAmbient((&_param66));\nlet _e61 = _sunColor;\nlet _e62 = mDiffuse;\n_param67 = _sunShade;\nlet _e63 = modelShade((&_param67));\n_lit = (_e60 + (((_e61 * _e62) * _e63) * _sunModelFacing));","let _e64 = modelSunSpecular();\n_sunModelSpecular = (((_e64 * _sunColor) * _sunShade) * _sunModelFacing);\n} else {\n_lit = (_albedo * (_ambient + ((_sunColor * _direct) * (1f - _metal))));\n}\n_param68 = _n;","_param69 = _albedo;\n_param70 = _metal;\nlet _e65 = modelBaked((&_param68), (&_param69), (&_param70));\n_lit = (_lit + _e65);\n_halfway = normalize((unnamed_2.uDirectionalDir + normalize((unnamed_2.uCameraPos - vWorldPos_1))));\n_specColor = mix(vec3(surfaceSpecular), _albedo, vec3(_metal));\n_sunVoH = max(dot(normalize((unnamed_2.uCameraPos - vWorldPos_1)), _halfway), 0f);\n_param71 = _specColor;\n_param72 = _sunVoH;","_param73 = _metal;\nlet _e66 = highlightTint((&_param71), (&_param72), (&_param73));\n_sunSpec = _e66;\n_sunNdh = max(dot(_n, _halfway), 0f);\nlet _e67 = physicalSpecular();\nif _e67 {","let _e68 = _n;\nlet _e69 = unnamed_2.uCameraPos;","let _e70 = vWorldPos_1;\n_param74 = _sunNdh;\n_param75 = _ndl;\n_param76 = dot(_e68, normalize((_e69 - _e70)));\n_param77 = _surfaceRoughness;\n_param78 = 0f;","_param79 = 1f;\nlet _e71 = physicalLobe((&_param74), (&_param75), (&_param76), (&_param77), (&_param78), (&_param79));\n_local1 = _e71;\n} else {\n_param80 = _sunNdh;\n_param81 = _surfaceRoughness;\nlet _e72 = specularLobe((&_param80), (&_param81));","_local1 = _e72;\n}\n_sunLobe = _local1;\n_sunHighlight = ((((_sunColor * _sunLobe) * _sunSpec) * _sunShade) * _sunFacing);\nif _modelled {\n_sunHighlight = _sunModelSpecular;\n}\n_lit = (_lit + (_sunHighlight * (1f - _metal)));\nlet _e73 = (vGrain_1 > 0f);\n_phi10 = _e73;\nif _e73 {\n_phi10 = (unnamed_1.uGrain > 0f);\n}\nif _phi10 {\n_param82 = (vWorldPos_1 * 26f);\nlet _e74 = grain((&_param82));\n_param83 = (vWorldPos_1 * 4.5f);\nlet _e75 = grain((&_param83));\n_grainMix = mix(_e74, _e75, 0.45f);\n_lit = (_lit * mix(1f, mix(0.94f, 1.06f, _grainMix), (unnamed_1.uGrain * vGrain_1)));\n}\nlet _e76 = (unnamed_1.uEnvironmentDials[1u] > 0f);\n_phi11 = _e76;\nif !(_e76) {","_phi11 = (unnamed_1.uMaterialFlags[1u] != 0i);","}\nlet _e77 = (_phi11 || _modelled);","_phi12 = _e77;\nif _e77 {\nlet _e78 = modelReflects();\n_phi12 = _e78;\n}\nif _phi12 {","_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\nlet _e79 = _toEye;\nif _modelled {\n_param84 = _n;\nlet _e80 = modelReflectNormal((&_param84));\n_local2 = _e80;\n} else {\n_local2 = _n;","}\n_mirrored = reflect(-(_e79), _local2);\n_environment = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));\n_faceTexels = unnamed_2.uEnvironmentEdge;\n_swingRad = max(length(fwidth(_mirrored)), 0.000001f);\n_boxLod = max((_surfaceRoughness * unnamed_2.uEnvironmentMaxLod), log2(max(((_swingRad * _faceTexels) * 0.6366f), 1f)));\n_footprintRough = (0.5f * sqrt(min(_swingRad, 1f)));\n_lobeRough = min(1f, sqrt(((_surfaceRoughness * _surfaceRoughness) + (_footprintRough * _footprintRough))));\n_envLod = clamp(mix(_boxLod, (_lobeRough * unnamed_2.uEnvironmentMaxLod), unnamed_1.uEnvironmentDials[0u]), 0f, unnamed_2.uEnvironmentMaxLod);\n_param85 = _mirrored;\n_param86 = _envLod;\n_param87 = vWorldPos_1;\nlet _e81 = gridRadiance((&_param85), (&_param86), (&_param87));\n_room = _e81;\n_environment = mix(_environment, _room, vec3(unnamed_2.uEnvironmentEnabled));\n_environment = (_environment * mix(1f, unnamed_1.uEnvironmentDials[2u], _metal));\nif (unnamed_1.uEnvironmentMixing[0u] != 0f) {\n_span = max((unnamed_1.uEnvironmentMixing[2u] - unnamed_1.uEnvironmentMixing[1u]), 0.0001f);\n_rough = clamp(((_surfaceRoughness - unnamed_1.uEnvironmentMixing[1u]) / _span), 0f, 1f);\n_environment = (_environment * (1f + (((unnamed_1.uEnvironmentMixing[0u] * _rough) * _rough) * (3f - (2f * _rough)))));\n}\n_facing = (1f - max(dot(_n, _toEye), 0f));\n_f0 = mix(0.04f, 1f, _metal);\n_fresnel = mix(_f0, 1f, ((((_facing * _facing) * _facing) * _facing) * _facing));\n_reflectAmount = max((unnamed_1.uEnvironmentDials[1u] * (1f - _surfaceRoughness)), _metal);\n_ndv = (1f - _facing);\n_param88 = _ndv;\n_param89 = _surfaceRoughness;\nlet _e82 = envBrdfApprox((&_param88), (&_param89));\n_dfg = _e82;\n_param90 = _f0;\n_param91 = _dfg;\nlet _e83 = envSpecularEnergy((&_param90), (&_param91));\n_integrated = clamp((_e83 * max(unnamed_1.uEnvironmentDials[1u], _metal)), 0f, 1f);\n_weight = mix(clamp((_fresnel * _reflectAmount), 0f, 1f), _integrated, (unnamed_2.uEnvironmentEnabled * unnamed_1.uEnvironmentDials[0u]));\nif _modelled {\n_param92 = _weight;\nlet _e84 = modelReflectance((&_param92));\n_weight = _e84;","}\nif _modelled {\n_param93 = _environment;\nlet _e85 = modelEnvironment((&_param93));\n_environment = _e85;\n}\n_lit = mix(_lit, (_environment * mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal))), vec3(_weight));\n_reflectedTint = (mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal)) * _weight);\n_reflectedProbe = (_environment * _reflectedTint);\n_reflectedRoughness = _surfaceRoughness;\nif _modelled {\nlet _e86 = _sunColor;","let _e87 = _sunShade;\nlet _e88 = _sunFacing;\n_param94 = _ambient;\n_param95 = (_e86 * (_e87 * _e88));\nlet _e89 = modelOver((&_param94), (&_param95));\n_lit = (_lit + _e89);\n_param96 = _reflectedProbe;\n_param97 = _reflectedTint;\n_param98 = _reflectedRoughness;\nmodelReflected((&_param96), (&_param97), (&_param98));\n_reflectedProbe = _param96;\n_reflectedTint = _param97;\n_reflectedRoughness = _param98;\n}\n}","let _e90 = reflectionAir();\n_param99 = _reflectedProbe;\n_param100 = _reflectedTint;\n_param101 = _reflectedRoughness;\n_param102 = _ormOcclusion;","_param103 = _e90;\nreflectionSurfaceOut((&_param99), (&_param100), (&_param101), (&_param102), (&_param103));\nreturn;","_param104 = vWorldPos_1;\nlet _e91 = driftLightShare((&_param104));\n_driftShare = _e91;","if (unnamed_2.uClustered != 0i) {\nlet _e92 = vWorldPos_1;\n_clusterView = (unnamed_2.uView * vec4<f32>(_e92.x, _e92.y, _e92.z, 1f)).xyz;\n_clusterDepth = -(_clusterView[2u]);\n_clusterHalfH = (max(_clusterDepth, 0.0001f) * unnamed_2.uClusterFrustum[2u]);\n_clusterHalfW = (_clusterHalfH * unnamed_2.uClusterFrustum[3u]);\n_clusterTileX = clamp(i32(floor(((((_clusterView[0u] / _clusterHalfW) + 1f) * 0.5f) * 16f))), 0i, 15i);\n_clusterTileY = clamp(i32(floor(((((_clusterView[1u] / _clusterHalfH) + 1f) * 0.5f) * 9f))), 0i, 8i);\n_clusterSlice = 0i;\nif (_clusterDepth > unnamed_2.uClusterFrustum[0u]) {\n_clusterSlice = clamp(i32(floor(((log((_clusterDepth / unnamed_2.uClusterFrustum[0u])) / log((unnamed_2.uClusterFrustum[1u] / unnamed_2.uClusterFrustum[0u]))) * 24f))), 0i, 23i);\n}\n_clusterBaseTexel = (1920i + (((_clusterTileX + (_clusterTileY * 16i)) + ((_clusterSlice * 16i) * 9i)) * 20i));\n_param105 = _clusterBaseTexel;\nlet _e93 = clusterTexel((&_param105));\n_clusterLights = bitcast<i32>(_e93.x);\n_clusteredArm = true;\n}","_fixtureProfiles = (unnamed_2.uFixtureShape[0u] > 1f);\nlet _e94 = (unnamed_2.uFixtureShape[1u] > 1f);\n_phi13 = _e94;\nif !(_e94) {\n_phi13 = (unnamed_2.uFixtureShape[2u] > 0f);\n}\n_fixtureShapes = _phi13;","if _clusteredArm {\nif (_slot >= _clusterLights) {\nbreak;\n}\n_param106 = ((_clusterBaseTexel + 1i) + (_slot >> bitcast<u32>(2i)));\nlet _e95 = clusterTexel((&_param106));\n_packedIndices = _e95;\n_component = (_slot & 3i);\nif (_component == 0i) {\n_local3 = _packedIndices[0u];\n} else {\nif (_component == 1i) {\n_local4 = _packedIndices[1u];\n} else {\nif (_component == 2i) {\n_local5 = _packedIndices[2u];\n} else {\n_local5 = _packedIndices[3u];\n}\n_local4 = _local5;\n}\n_local3 = _local4;\n}\n_packedIndex = _local3;\n_i = bitcast<i32>(_packedIndex);\n_record = (_i * 6i);\n_param107 = _record;\nlet _e96 = clusterTexel((&_param107));\n_rec0_ = _e96;\n_lightPos = vec3<f32>(bitcast<f32>(_rec0_[0u]), bitcast<f32>(_rec0_[1u]), bitcast<f32>(_rec0_[2u]));\n_lightRadius = bitcast<f32>(_rec0_[3u]);\n_clusteredArea = (_lightRadius < 0f);\n_lightRadius = abs(_lightRadius);","if (length((_lightPos - vWorldPos_1)) >= _lightRadius) {\ncontinue;\n}\n_param108 = (_record + 1i);\nlet _e97 = clusterTexel((&_param108));\n_rec1_ = _e97;\n_lightColor = vec3<f32>(bitcast<f32>(_rec1_[0u]), bitcast<f32>(_rec1_[1u]), bitcast<f32>(_rec1_[2u]));\n_sizeAndWeight = unpack2x16float(_rec1_[3u]);\n_lightSourceRadius = abs(_sizeAndWeight[0u]);\n_lightWeight = _sizeAndWeight[1u];\n_shadowSlot = -1i;\n_lightDir = vec3<f32>(0f, 0f, 0f);\n_lightCone = vec2<f32>(-1f, -2f);","_iesProfile = -1f;\n_iesAxis = vec3<f32>(0f, 0f, 0f);\n_cookie = -1f;\nif (unnamed_2.uClustered == 2i) {\nif ((_rec1_[3u] & 32768u) != 0u) {\n_param109 = (_record + 2i);\nlet _e98 = clusterTexel((&_param109));\n_rec2_ = _e98;\n_param110 = (_record + 3i);\nlet _e99 = clusterTexel((&_param110));\n_rec3_ = _e99;\n_param111 = (_record + 4i);\nlet _e100 = clusterTexel((&_param111));","_rec4_ = _e100;\n_param112 = (_record + 5i);\nlet _e101 = clusterTexel((&_param112));\n_rec5_ = _e101;","if _clusteredArea {\n_local6 = -1i;\n} else {\n_local6 = i32(bitcast<f32>(_rec2_[0u]));\n}\n_shadowSlot = _local6;","_lightColor = unnamed_2.uLightColor[_i];\n_lightSourceRadius = (unnamed_2.uLightSourceRadius[_i][0u]);\n_lightWeight = (unnamed_2.uLightWeight[_i][0u]);\n_shadowSlot = _i;\n_lightDir = unnamed_2.uLightDir[_i];\n_lightCone = unnamed_2.uLightCone[_i].xy;\n_lightExponent = (unnamed_2.uLightCone[_i][2u]);\n_iesProfile = (unnamed_2.uLightIesProfile[_i][0u]);\n_iesAxis = unnamed_2.uLightIesAxis[_i].xyz;\n_lightChannels = (unnamed_2.uLightIesAxis[_i][3u]);\n_cookie = (unnamed_2.uLightCookie[_i][0u]);\n}\n_litChannels = i32(_lightChannels);\n_surfaceChannels = i32(unnamed_1.uCutout[3u]);\nif ((select(_litChannels, 1i, (_litChannels == 0i)) & select(_surfaceChannels, 1i, (_surfaceChannels == 0i))) == 0i) {\ncontinue;\n}\nif _clusteredArea {\n_seenCentre = _lightPos;\n_seenHalf = _lightCone;\n_param113 = _seenCentre;\n_param114 = _lightDir;\n_param115 = _iesAxis;\n_param116 = _seenHalf;\n_param117 = _areaDoors;\nlet _e102 = areaBarnDoors((&_param113), (&_param114), (&_param115), (&_param116), (&_param117));\n_seenCentre = _param113;\n_seenHalf = _param116;\nif !(_e102) {\ncontinue;\n}\n_param118 = _n;\n_param119 = _seenCentre;\n_param120 = _lightDir;\n_param121 = _iesAxis;\n_param122 = _seenHalf;\nlet _e103 = areaSignedForm((&_param118), (&_param119), (&_param120), (&_param121), (&_param122));\n_areaForm = _e103;\n_areaWindow = clamp((1f - pow((length((_lightPos - vWorldPos_1)) / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_areaForm = mix(max(0f, _areaForm), abs(_areaForm), _areaTwoSided);\nif (_areaForm > 0f) {\nlet _e104 = _lightColor;\nlet _e105 = _areaWindow;\nlet _e106 = _areaWindow;\n_param123 = _seenCentre;\n_param124 = _lightDir;\n_param125 = _iesAxis;\n_param126 = _seenHalf;\n_param127 = (_e104 * (_e105 * _e106));\n_param128 = _areaForm;\n_param129 = 1f;\n_param130 = vec3<f32>(1f, 1f, 1f);\n_param131 = _n;\n_param132 = _albedo;\n_param133 = _metal;\n_param134 = _specColor;\n_param135 = _surfaceRoughness;\n_param136 = _modelled;\n_param137 = _lampOpen;\n_param138 = _lampShadowed;\nareaLightAdd((&_param123), (&_param124), (&_param125), (&_param126), (&_param127), (&_param128), (&_param129), (&_param130), (&_param131), (&_param132), (&_param133), (&_param134), (&_param135), (&_param136), (&_param137), (&_param138));\n_lampOpen = _param137;\n_lampShadowed = _param138;\n}\ncontinue;\n}\nif (_lightWeight < 0f) {\n_lightWeight = (-(_lightWeight) * (1f - _driftShare));\n}\n_toLight = (_lightPos - vWorldPos_1);\n_dist = length(_toLight);\n_coneFalloff = smoothstep(_lightCone[1u], _lightCone[0u], dot((-(_toLight) / vec3(max(_dist, 0.0001f))), _lightDir));\nif (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif (unnamed_2.uLightFalloff == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local7 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local7 = 0f;\n}\n_backNdl = _local7;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_occl = 1f;","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e107 = (_lightExponent > 0f);\n_phi14 = _e107;\nif !(_e107) {\n_phi14 = (unnamed_2.uLightFalloff == 1i);\n}\nif _phi14 {\n_local8 = _falloff;\n} else {\n_local8 = (_falloff * _falloff);\n}\n_shape = ((_local8 * _coneFalloff) * _photometric);\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param139 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param140 = _lightSourceRadius;\n_param141 = _dist;\nmodelLight((&_param139), (&_param140), (&_param141));\n_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e108 = mDiffuse;\n_param142 = _shaded;\nlet _e109 = modelShade((&_param142));\n_lampShadowed = (_lampShadowed + ((((_e108 * _e109) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e110 = _toEyeLamp;\nlet _e111 = _lampHalfway;\n_param143 = _specColor;\n_param144 = max(dot(_e110, _e111), 0f);","_param145 = _metal;\nlet _e112 = highlightTint((&_param143), (&_param144), (&_param145));","_lampSpec = _e112;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e113 = physicalSpecular();\nif _e113 {\nlet _e114 = _n;\nlet _e115 = _toEyeLamp;","_param146 = _lampNdh;\n_param147 = _ndl1;\n_param148 = dot(_e114, _e115);\n_param149 = _surfaceRoughness;\n_param150 = _lightSourceRadius;\n_param151 = _dist;\nlet _e116 = physicalLobe((&_param146), (&_param147), (&_param148), (&_param149), (&_param150), (&_param151));\n_local9 = _e116;\n} else {\n_param152 = _lampNdh;\n_param153 = _surfaceRoughness;","_param154 = _lightSourceRadius;\n_param155 = _dist;\nlet _e117 = sphereLobe((&_param152), (&_param153), (&_param154), (&_param155));\n_local9 = _e117;\n}\n_lampLobe = _local9;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_lampShadowed = (_lampShadowed + ((_lampHighlight * _shaded) * _lampGlass));\n}\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_slot = (_slot + 1i);\n}\n}\n_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e118 = _a;\n_param156 = _seenCentre1;\n_param157 = _right;\n_param158 = _up;\n_param159 = _seenHalf1;\n_param160 = unnamed_2.uAreaLightSize[_e118].zw;\nlet _e119 = areaBarnDoors((&_param156), (&_param157), (&_param158), (&_param159), (&_param160));\n_seenCentre1 = _param156;\n_seenHalf1 = _param159;\nif !(_e119) {\ncontinue;\n}\n_param161 = _n;\n_param162 = _seenCentre1;\n_param163 = _right;\n_param164 = _up;","_param165 = _seenHalf1;\nlet _e120 = areaSignedForm((&_param161), (&_param162), (&_param163), (&_param164), (&_param165));\n_signedForm = _e120;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local10 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local10 = 0f;\n}\n_backForm = _local10;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e121 = _a;\n_param166 = _seenCentre1;\n_param167 = _right;\n_param168 = _up;","_param169 = _seenHalf1;\n_param170 = unnamed_2.uAreaLightColor[_e121];\n_param171 = _form;\n_param172 = _areaOccl;\n_param173 = _areaGlass;\n_param174 = _n;\n_param175 = _albedo;\n_param176 = _metal;\n_param177 = _specColor;\n_param178 = _surfaceRoughness;\n_param179 = _modelled;\n_param180 = _lampOpen;\n_param181 = _lampShadowed;\nareaLightAdd((&_param166), (&_param167), (&_param168), (&_param169), (&_param170), (&_param171), (&_param172), (&_param173), (&_param174), (&_param175), (&_param176), (&_param177), (&_param178), (&_param179), (&_param180), (&_param181));\n_lampOpen = _param180;\n_lampShadowed = _param181;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}\n_lampOpenFloor = max(_lampOpen, vec3<f32>(0.000001f, 0.000001f, 0.000001f));\n_lampShade = (_lampShadowed / _lampOpenFloor);","_lit = (_lit + (_lampOpenFloor * _lampShade));\nif (_driftShare > 0f) {\nif _seesBehind {\nlet _e122 = _n;\n_param182 = vWorldPos_1;\n_param183 = -(_e122);\nlet _e123 = driftLightIrradiance((&_param182), (&_param183));\n_glassGlow = (_glassGlow + (_e123 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param184 = vWorldPos_1;\n_param185 = _n;\nlet _e124 = driftLightIrradiance((&_param184), (&_param185));\n_driftField = _e124;\nif _modelled {\n_param186 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));","let _e125 = modelIrradiance((&_param186));","_local11 = _e125;\n} else {\n_local11 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local11);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local12 = _albedo;\n} else {\n_local12 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local12;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param187 = _surfaceAt;\nlet _e126 = emissiveTexel((&_param187));\n_emissiveMapped = (_e126 * unnamed_1.uEmissiveScale);","let _e127 = emissiveMask();","_emissiveMapped = (_emissiveMapped * _e127);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param188 = _surfaceAt[2u];\nlet _e128 = fxEmission((&_param188));\n_local13 = _e128;\n} else {\n_local13 = 1f;\n}\n_fxGlow = _local13;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param189 = _surfaceAt.xy;\n_param190 = _n;\nlet _e129 = overlayGlow((&_param189), (&_param190));\n_lit = (_lit + _e129);","if (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param191 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param192 = vWorldPos_1[1u];\nlet _e130 = mediumFog((&_param191), (&_param192));\n_fog = _e130;\n}\nlet _e131 = modelDiffuseAlone();\nif _e131 {\n_param193 = (_diffuseAlone * _ormOcclusion);\n_param194 = _fog;\nlet _e132 = modelDiffuseOut((&_param193), (&_param194));\n_param195 = _e132;\n_param196 = 65504f;\nlet _e133 = heldLight((&_param195), (&_param196));\nlet _e134 = skinProfileCode();\noutColor = vec4<f32>(_e133.x, _e133.y, _e133.z, _e134);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e135 = vWorldPos_1;\nlet _e136 = unnamed_2.uCameraPos;\n_param197 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param198 = vWorldPos_1[1u];\n_param199 = normalize((_e135 - _e136));\nlet _e137 = mediumGlow((&_param197), (&_param198), (&_param199));\n_glow = _e137;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local14 = (_lit * (1f - _fog));\n} else {\nlet _e138 = _lit;\nlet _e139 = mediumColor();\n_local14 = (mix(_e138, _e139, vec3(_fog)) + _glow);\n}\n_param200 = _local14;\nlet _e140 = applyOutputTransform((&_param200));\n_shaded1 = _e140;\nif ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e141 = (unnamed_1.uLightingEnabled == 0i);\n_phi15 = _e141;\nif _e141 {\n_phi15 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi15 {\n_param201 = _refractN;\n_param202 = _surfaceAt;","_param203 = _frameAt;\n_param204 = _frameTangents;\nlet _e142 = normalMapped((&_param201), (&_param202), (&_param203), (&_param204));\n_refractN = _e142;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e143 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e143[0].xyz, _e143[1].xyz, _e143[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param205 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param206 = 65504f;\nlet _e144 = heldLight((&_param205), (&_param206));\n_behind = _e144;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e145 = _shaded1;\nlet _e146 = _seen;\nlet _e147 = unnamed_1.uGlassTint;\nlet _e148 = _glassTransmission;\nlet _e149 = _fresnel1;\n_param207 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e150 = applyOutputTransform((&_param207));\n_shaded1 = (mix(_e145, (_e146 * _e147.xyz), vec3((_e148 * (1f - _e149)))) + _e150);\n} else {\n_shaded1 = _seen;\n}\n}\n_alpha = ((unnamed_1.uOpacity * _coverage) * select(vAlpha_1, 1f, (unnamed_1.uWriteMode[2u] != 0f)));\nif (unnamed_1.uWriteMode[0u] != 0f) {\n_z = (distance(vWorldPos_1, unnamed_2.uCameraPos) / 200f);\n_falloff1 = (0.03f / (0.00001f + (((_z * _z) * _z) * _z)));","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e151 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e151.x, _e151.y, _e151.z, (_alpha * _w));\nreturn;\n}","_param208 = _reflectedProbe;\n_param209 = _reflectedTint;\n_param210 = _reflectedRoughness;\n_param211 = _ormOcclusion;\n_param212 = _fog;\nreflectionSurfaceOut((&_param208), (&_param209), (&_param210), (&_param211), (&_param212));","let _e152 = _shaded1;\noutColor = vec4<f32>(_e152.x, _e152.y, _e152.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(46) \nvar uClusterTable_t: texture_2d<u32>;\n@group(0) @binding(51) \nvar uPointGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(52) \nvar uShared_tint_s: sampler;\n@group(0) @binding(50) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(44) \nvar uEnvironment_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uEnvironment_s: sampler;\n@group(0) @binding(54) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(55) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(53) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(56) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(57) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(48) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(49) \nvar uFixtureAtlas_s: sampler;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> vEmissive_1: f32;\nvar<private> vThickness_1: f32;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","var _param123: vec3<f32>;\nvar _param124: vec3<f32>;\nvar _param125: vec3<f32>;\nvar _param126: vec2<f32>;\nvar _param127: vec3<f32>;\nvar _param128: f32;\nvar _param129: f32;\nvar _param130: vec3<f32>;\nvar _param131: vec3<f32>;\nvar _param132: vec3<f32>;\nvar _param133: f32;\nvar _param134: vec3<f32>;\nvar _param135: f32;\nvar _param136: bool;\nvar _param137: vec3<f32>;\nvar _param138: vec3<f32>;\nvar _toLight: vec3<f32>;\nvar _dist: f32;\nvar _coneFalloff: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window1: f32;\nvar _ndl1: f32;\nvar _backNdl: f32;\nvar _local7: f32;\nvar _shadowWeight: f32;\nvar _grazing: f32;\nvar _normalOffset: f32;\nvar _receiverPoint: vec3<f32>;\nvar _local8: vec3<f32>;\nvar _occl: f32;","var _shadowRead: i32;\nvar _layer: i32;\nvar _local9: i32;\nvar _staticGlass: vec3<f32>;\nvar _liveGlass: vec3<f32>;\nvar _param139: f32;\nvar _param140: vec3<f32>;\nvar _param141: f32;\nvar _param142: f32;\nvar _param143: f32;","var _param144: f32;\nvar _param145: vec3<f32>;\nvar _param146: f32;\nvar _param147: f32;","var _param148: f32;\nvar _liveOccl: f32;\nvar _liveWeight: f32;\nvar _liveLayer: i32;\nvar _local10: i32;\nvar _param149: f32;\nvar _param150: vec3<f32>;\nvar _param151: f32;\nvar _param152: f32;\nvar _param153: f32;\nvar _param154: f32;\nvar _param155: vec3<f32>;\nvar _param156: f32;\nvar _param157: f32;\nvar _param158: f32;\nvar _lampGlass: vec3<f32>;\nvar _shaded: f32;\nvar _iesRow: f32;\nvar _iesRay: vec3<f32>;\nvar _iesU: f32;\nvar _iesAngle: f32;\nvar _iesTurns: f32;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local11: f32;\nvar _param159: vec3<f32>;","var _param160: f32;\nvar _param161: f32;\nvar _lampModelLight: vec3<f32>;\nvar _param162: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param163: vec3<f32>;\nvar _param164: f32;\nvar _param165: f32;","var _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local12: f32;\nvar _param166: f32;\nvar _param167: f32;\nvar _param168: f32;\nvar _param169: f32;\nvar _param170: f32;\nvar _param171: f32;\nvar _param172: f32;\nvar _param173: f32;\nvar _param174: f32;\nvar _param175: f32;\nvar _lampHighlight: vec3<f32>;\nvar _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param176: vec3<f32>;\nvar _param177: vec3<f32>;","var _param178: vec3<f32>;\nvar _param179: vec2<f32>;\nvar _param180: vec2<f32>;\nvar _signedForm: f32;\nvar _param181: vec3<f32>;\nvar _param182: vec3<f32>;\nvar _param183: vec3<f32>;\nvar _param184: vec3<f32>;\nvar _param185: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local13: f32;","var _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _areaCentreVec: vec3<f32>;\nvar _areaCentreDist: f32;\nvar _areaCentreNdl: f32;\nvar _local14: f32;\nvar _areaGrazing: f32;\nvar _areaNormalOffset: f32;\nvar _areaShadowFrom: vec3<f32>;\nvar _areaLayer: i32;\nvar _param186: f32;\nvar _param187: vec3<f32>;\nvar _param188: f32;\nvar _param189: f32;\nvar _param190: vec3<f32>;\nvar _param191: vec3<f32>;\nvar _param192: vec2<f32>;\nvar _param193: f32;\nvar _param194: vec3<f32>;\nvar _param195: f32;\nvar _param196: f32;\nvar _param197: vec3<f32>;\nvar _param198: vec3<f32>;\nvar _param199: vec2<f32>;\nvar _areaLiveLayer: i32;\nvar _param200: f32;\nvar _param201: vec3<f32>;\nvar _param202: f32;\nvar _param203: f32;\nvar _param204: vec3<f32>;\nvar _param205: vec3<f32>;\nvar _param206: vec2<f32>;\nvar _param207: f32;\nvar _param208: vec3<f32>;\nvar _param209: f32;\nvar _param210: f32;\nvar _param211: vec3<f32>;\nvar _param212: vec3<f32>;\nvar _param213: vec2<f32>;\nvar _param214: vec3<f32>;\nvar _param215: vec3<f32>;\nvar _param216: vec3<f32>;\nvar _param217: vec2<f32>;\nvar _param218: vec3<f32>;\nvar _param219: f32;\nvar _param220: f32;\nvar _param221: vec3<f32>;\nvar _param222: vec3<f32>;\nvar _param223: vec3<f32>;\nvar _param224: f32;\nvar _param225: vec3<f32>;\nvar _param226: f32;\nvar _param227: bool;\nvar _param228: vec3<f32>;\nvar _param229: vec3<f32>;\nvar _lampOpenFloor: vec3<f32>;","var _lampShade: vec3<f32>;\nvar _param230: vec3<f32>;","var _param231: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param232: vec3<f32>;\nvar _param233: vec3<f32>;\nvar _local15: vec3<f32>;\nvar _param234: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local16: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param235: vec3<f32>;\nvar _fxGlow: f32;\nvar _local17: f32;","var _param236: f32;","var _param237: vec2<f32>;\nvar _param238: vec3<f32>;","var _inside: vec3<f32>;\nvar _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param239: f32;\nvar _param240: f32;","var _param241: vec3<f32>;\nvar _param242: f32;\nvar _param243: vec3<f32>;\nvar _param244: f32;\nvar _glow: vec3<f32>;\nvar _param245: f32;\nvar _param246: f32;\nvar _param247: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local18: vec3<f32>;\nvar _param248: vec3<f32>;\nvar _refractN: vec3<f32>;\nvar _param249: vec3<f32>;\nvar _param250: vec3<f32>;\nvar _param251: vec2<f32>;\nvar _param252: i32;","var _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param253: vec3<f32>;\nvar _param254: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param255: vec3<f32>;\nvar _alpha: f32;\nvar _z: f32;\nvar _falloff1: f32;","var _param256: vec3<f32>;","var _param257: vec3<f32>;\nvar _param258: f32;\nvar _param259: f32;\nvar _param260: f32;","_lightColor = unnamed_2.uLightColor[_i];\n_lightSourceRadius = (unnamed_2.uLightSourceRadius[_i][0u]);\n_lightWeight = (unnamed_2.uLightWeight[_i][0u]);\n_shadowSlot = _i;\n_lightDir = unnamed_2.uLightDir[_i];\n_lightCone = unnamed_2.uLightCone[_i].xy;\n_lightExponent = (unnamed_2.uLightCone[_i][2u]);\n_iesProfile = (unnamed_2.uLightIesProfile[_i][0u]);\n_iesAxis = unnamed_2.uLightIesAxis[_i].xyz;\n_lightChannels = (unnamed_2.uLightIesAxis[_i][3u]);\n_cookie = (unnamed_2.uLightCookie[_i][0u]);\n}\n_litChannels = i32(_lightChannels);\n_surfaceChannels = i32(unnamed_1.uCutout[3u]);\nif ((select(_litChannels, 1i, (_litChannels == 0i)) & select(_surfaceChannels, 1i, (_surfaceChannels == 0i))) == 0i) {\ncontinue;\n}\nif _clusteredArea {\n_seenCentre = _lightPos;\n_seenHalf = _lightCone;\n_param113 = _seenCentre;\n_param114 = _lightDir;\n_param115 = _iesAxis;\n_param116 = _seenHalf;\n_param117 = _areaDoors;\nlet _e102 = areaBarnDoors((&_param113), (&_param114), (&_param115), (&_param116), (&_param117));\n_seenCentre = _param113;\n_seenHalf = _param116;\nif !(_e102) {\ncontinue;\n}\n_param118 = _n;\n_param119 = _seenCentre;\n_param120 = _lightDir;\n_param121 = _iesAxis;\n_param122 = _seenHalf;\nlet _e103 = areaSignedForm((&_param118), (&_param119), (&_param120), (&_param121), (&_param122));\n_areaForm = _e103;\n_areaWindow = clamp((1f - pow((length((_lightPos - vWorldPos_1)) / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_areaForm = mix(max(0f, _areaForm), abs(_areaForm), _areaTwoSided);\nif (_areaForm > 0f) {\nlet _e104 = _lightColor;\nlet _e105 = _areaWindow;\nlet _e106 = _areaWindow;\n_param123 = _seenCentre;\n_param124 = _lightDir;\n_param125 = _iesAxis;\n_param126 = _seenHalf;\n_param127 = (_e104 * (_e105 * _e106));\n_param128 = _areaForm;\n_param129 = 1f;\n_param130 = vec3<f32>(1f, 1f, 1f);\n_param131 = _n;\n_param132 = _albedo;\n_param133 = _metal;\n_param134 = _specColor;\n_param135 = _surfaceRoughness;\n_param136 = _modelled;\n_param137 = _lampOpen;\n_param138 = _lampShadowed;\nareaLightAdd((&_param123), (&_param124), (&_param125), (&_param126), (&_param127), (&_param128), (&_param129), (&_param130), (&_param131), (&_param132), (&_param133), (&_param134), (&_param135), (&_param136), (&_param137), (&_param138));\n_lampOpen = _param137;\n_lampShadowed = _param138;\n}\ncontinue;\n}\nif (_lightWeight < 0f) {\n_lightWeight = (-(_lightWeight) * (1f - _driftShare));\n}\n_toLight = (_lightPos - vWorldPos_1);\n_dist = length(_toLight);\n_coneFalloff = smoothstep(_lightCone[1u], _lightCone[0u], dot((-(_toLight) / vec3(max(_dist, 0.0001f))), _lightDir));\nif (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif (unnamed_2.uLightFalloff == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local7 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local7 = 0f;\n}\n_backNdl = _local7;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_grazing = (1f - _ndl1);\n_normalOffset = ((((0.06f + (_dist * 0.05f)) * _grazing) * _grazing) + 0.02f);\nlet _e107 = vWorldPos_1;\nif ((_thin > 0f) && (_ndl1 <= 0f)) {\n_local8 = -(_n);","} else {\n_local8 = _n;\n}\n_receiverPoint = (_e107 + (_local8 * _normalOffset));\n_occl = 1f;","if ((_layer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e108 = _receiverPoint;\nlet _e109 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e110 = _shadowRead;\nlet _e111 = _shadowRead;\nlet _e112 = _shadowRead;\n_param139 = f32(_layer);","_param140 = (_e108 - _e109.xyz);\n_param141 = (unnamed_2.uPointShadowProjection[_e110][3u]);\n_param142 = (unnamed_2.uPointShadowNear[_e111][0u]);\n_param143 = (unnamed_2.uPointShadowSize[_e112][0u]);\nlet _e113 = pointGlassTint((&_param139), (&_param140), (&_param141), (&_param142), (&_param143));\n_staticGlass = _e113;\nlet _e114 = _receiverPoint;\nlet _e115 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e116 = _shadowRead;\nlet _e117 = _shadowRead;\nlet _e118 = _shadowRead;\n_param144 = f32(_layer);\n_param145 = (_e114 - _e115.xyz);\n_param146 = (unnamed_2.uPointShadowProjection[_e116][3u]);\n_param147 = (unnamed_2.uPointShadowNear[_e117][0u]);\n_param148 = (unnamed_2.uPointShadowSize[_e118][0u]);\nlet _e119 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param144), (&_param145), (&_param146), (&_param147), (&_param148));\n_occl = mix(1f, _e119, (unnamed_2.uPointShadowWeight[_shadowRead][0u]));\n}\n_liveOccl = 1f;\n_liveWeight = 0f;\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local10 = (unnamed_2.uLivePointShadowLayer[_shadowRead][0u]);","if ((_liveLayer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e120 = _receiverPoint;\nlet _e121 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e122 = _shadowRead;\nlet _e123 = _shadowRead;\nlet _e124 = _shadowRead;\n_param149 = f32(_liveLayer);\n_param150 = (_e120 - _e121.xyz);\n_param151 = (unnamed_2.uLivePointShadowProjection[_e122][3u]);\n_param152 = (unnamed_2.uLivePointShadowNear[_e123][0u]);\n_param153 = (unnamed_2.uLivePointShadowSize[_e124][0u]);\nlet _e125 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param149), (&_param150), (&_param151), (&_param152), (&_param153));\n_liveOccl = _e125;\n_liveWeight = (unnamed_2.uLivePointShadowWeight[_shadowRead][0u]);\nlet _e126 = _receiverPoint;\nlet _e127 = unnamed_2.uLivePointShadowProjection[_shadowRead];","let _e128 = _shadowRead;\nlet _e129 = _shadowRead;\nlet _e130 = _shadowRead;\n_param154 = f32(_liveLayer);\n_param155 = (_e126 - _e127.xyz);","_param156 = (unnamed_2.uLivePointShadowProjection[_e128][3u]);\n_param157 = (unnamed_2.uLivePointShadowNear[_e129][0u]);\n_param158 = (unnamed_2.uLivePointShadowSize[_e130][0u]);\nlet _e131 = pointGlassTint((&_param154), (&_param155), (&_param156), (&_param157), (&_param158));\n_liveGlass = _e131;\n}\n_occl = (_occl * mix(1f, _liveOccl, _liveWeight));\n_lampGlass = (mix(vec3<f32>(1f, 1f, 1f), _staticGlass, vec3((unnamed_2.uPointShadowWeight[_shadowRead][0u]))) * mix(vec3<f32>(1f, 1f, 1f), _liveGlass, vec3(_liveWeight)));\n_shaded = mix(1f, _occl, _shadowWeight);\n_iesRow = max(_iesProfile, 0f);\n_iesRay = (-(_toLight) / vec3(max(_dist, 0.0001f)));\n_iesU = 0f;","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e132 = (_lightExponent > 0f);\n_phi14 = _e132;\nif !(_e132) {\n_phi14 = (unnamed_2.uLightFalloff == 1i);\n}\nif _phi14 {\n_local11 = _falloff;\n} else {\n_local11 = (_falloff * _falloff);","_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param159 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param160 = _lightSourceRadius;\n_param161 = _dist;\nmodelLight((&_param159), (&_param160), (&_param161));\n_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e133 = mDiffuse;\n_param162 = _shaded;","let _e134 = modelShade((&_param162));\n_lampShadowed = (_lampShadowed + ((((_e133 * _e134) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e135 = _toEyeLamp;\nlet _e136 = _lampHalfway;\n_param163 = _specColor;\n_param164 = max(dot(_e135, _e136), 0f);\n_param165 = _metal;\nlet _e137 = highlightTint((&_param163), (&_param164), (&_param165));\n_lampSpec = _e137;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e138 = physicalSpecular();\nif _e138 {\nlet _e139 = _n;","let _e140 = _toEyeLamp;\n_param166 = _lampNdh;\n_param167 = _ndl1;\n_param168 = dot(_e139, _e140);\n_param169 = _surfaceRoughness;\n_param170 = _lightSourceRadius;\n_param171 = _dist;\nlet _e141 = physicalLobe((&_param166), (&_param167), (&_param168), (&_param169), (&_param170), (&_param171));\n_local12 = _e141;\n} else {\n_param172 = _lampNdh;","_param173 = _surfaceRoughness;\n_param174 = _lightSourceRadius;\n_param175 = _dist;\nlet _e142 = sphereLobe((&_param172), (&_param173), (&_param174), (&_param175));\n_local12 = _e142;\n}\n_lampLobe = _local12;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_lampShadowed = (_lampShadowed + ((_lampHighlight * _shaded) * _lampGlass));\n}\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_slot = (_slot + 1i);\n}\n}\n_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e143 = _a;\n_param176 = _seenCentre1;\n_param177 = _right;\n_param178 = _up;\n_param179 = _seenHalf1;\n_param180 = unnamed_2.uAreaLightSize[_e143].zw;\nlet _e144 = areaBarnDoors((&_param176), (&_param177), (&_param178), (&_param179), (&_param180));\n_seenCentre1 = _param176;\n_seenHalf1 = _param179;\nif !(_e144) {\ncontinue;\n}\n_param181 = _n;\n_param182 = _seenCentre1;\n_param183 = _right;\n_param184 = _up;\n_param185 = _seenHalf1;\nlet _e145 = areaSignedForm((&_param181), (&_param182), (&_param183), (&_param184), (&_param185));\n_signedForm = _e145;","_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local13 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local13 = 0f;\n}\n_backForm = _local13;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_areaCentreVec = (_centre - vWorldPos_1);\n_areaCentreDist = length(_areaCentreVec);","_local14 = max(dot(_n, (_areaCentreVec / vec3(_areaCentreDist))), 0f);\n} else {\n_local14 = 0f;\n}\n_areaCentreNdl = _local14;\n_areaGrazing = (1f - _areaCentreNdl);\n_areaNormalOffset = ((((0.06f + (_areaCentreDist * 0.05f)) * _areaGrazing) * _areaGrazing) + 0.02f);\n_areaShadowFrom = ((vWorldPos_1 + (_n * _areaNormalOffset)) - _centre);\n_areaLayer = (unnamed_2.uAreaShadowLayer[_a][0u]);\nif (_areaLayer >= 0i) {\nlet _e146 = _a;\nlet _e147 = _a;\n_param186 = f32(_areaLayer);\n_param187 = _areaShadowFrom;\n_param188 = (unnamed_2.uAreaShadowFar[_e146][0u]);\n_param189 = (unnamed_2.uAreaShadowNear[_e147][0u]);\n_param190 = _right;\n_param191 = _up;","_param192 = _halfSize;\nlet _e148 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param186), (&_param187), (&_param188), (&_param189), (&_param190), (&_param191), (&_param192));\n_areaOccl = mix(1f, _e148, (unnamed_2.uAreaShadowWeight[_a][0u]));\nlet _e149 = _a;\nlet _e150 = _a;\n_param193 = f32(_areaLayer);\n_param194 = _areaShadowFrom;\n_param195 = (unnamed_2.uAreaShadowFar[_e149][0u]);\n_param196 = (unnamed_2.uAreaShadowNear[_e150][0u]);\n_param197 = _right;\n_param198 = _up;\n_param199 = _halfSize;\nlet _e151 = areaGlassTint((&_param193), (&_param194), (&_param195), (&_param196), (&_param197), (&_param198), (&_param199));\n_areaGlass = mix(vec3<f32>(1f, 1f, 1f), _e151, vec3((unnamed_2.uAreaShadowWeight[_a][0u])));\n}\n_areaLiveLayer = (unnamed_2.uLiveAreaShadowLayer[_a][0u]);\nif (_areaLiveLayer >= 0i) {\nlet _e152 = _a;\nlet _e153 = _a;\n_param200 = f32(_areaLiveLayer);\n_param201 = _areaShadowFrom;","_param202 = (unnamed_2.uLiveAreaShadowFar[_e152][0u]);\n_param203 = (unnamed_2.uLiveAreaShadowNear[_e153][0u]);\n_param204 = _right;\n_param205 = _up;","_param206 = _halfSize;\nlet _e154 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param200), (&_param201), (&_param202), (&_param203), (&_param204), (&_param205), (&_param206));\n_areaOccl = (_areaOccl * mix(1f, _e154, (unnamed_2.uLiveAreaShadowWeight[_a][0u])));\nlet _e155 = _a;\nlet _e156 = _a;","_param207 = f32(_areaLiveLayer);\n_param208 = _areaShadowFrom;\n_param209 = (unnamed_2.uLiveAreaShadowFar[_e155][0u]);\n_param210 = (unnamed_2.uLiveAreaShadowNear[_e156][0u]);\n_param211 = _right;","_param212 = _up;\n_param213 = _halfSize;\nlet _e157 = areaGlassTint((&_param207), (&_param208), (&_param209), (&_param210), (&_param211), (&_param212), (&_param213));\n_areaGlass = (_areaGlass * mix(vec3<f32>(1f, 1f, 1f), _e157, vec3((unnamed_2.uLiveAreaShadowWeight[_a][0u]))));\n}\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e158 = _a;\n_param214 = _seenCentre1;\n_param215 = _right;\n_param216 = _up;","_param217 = _seenHalf1;\n_param218 = unnamed_2.uAreaLightColor[_e158];\n_param219 = _form;\n_param220 = _areaOccl;","_param221 = _areaGlass;","_param222 = _n;\n_param223 = _albedo;\n_param224 = _metal;\n_param225 = _specColor;\n_param226 = _surfaceRoughness;\n_param227 = _modelled;\n_param228 = _lampOpen;\n_param229 = _lampShadowed;\nareaLightAdd((&_param214), (&_param215), (&_param216), (&_param217), (&_param218), (&_param219), (&_param220), (&_param221), (&_param222), (&_param223), (&_param224), (&_param225), (&_param226), (&_param227), (&_param228), (&_param229));\n_lampOpen = _param228;\n_lampShadowed = _param229;","continue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}\n_lampOpenFloor = max(_lampOpen, vec3<f32>(0.000001f, 0.000001f, 0.000001f));\n_lampShade = (_lampShadowed / _lampOpenFloor);","_lampShade = clamp((_lampShade - (dpdx(_lampShade) * (f32((i32(gl_FragCoord_1[0u]) & 1i)) - 0.5f))), vec3(0f), vec3(1f));\n_lit = (_lit + (_lampOpenFloor * _lampShade));\nif (_driftShare > 0f) {\nif _seesBehind {\nlet _e159 = _n;\n_param230 = vWorldPos_1;","_param231 = -(_e159);\nlet _e160 = driftLightIrradiance((&_param230), (&_param231));\n_glassGlow = (_glassGlow + (_e160 * (_driftShare * unnamed_2.uDriftLight[3u])));","}\n_param232 = vWorldPos_1;\n_param233 = _n;\nlet _e161 = driftLightIrradiance((&_param232), (&_param233));\n_driftField = _e161;\nif _modelled {\n_param234 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e162 = modelIrradiance((&_param234));\n_local15 = _e162;\n} else {\n_local15 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local15);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local16 = _albedo;\n} else {\n_local16 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local16;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param235 = _surfaceAt;\nlet _e163 = emissiveTexel((&_param235));\n_emissiveMapped = (_e163 * unnamed_1.uEmissiveScale);","let _e164 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e164);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param236 = _surfaceAt[2u];\nlet _e165 = fxEmission((&_param236));\n_local17 = _e165;\n} else {\n_local17 = 1f;\n}\n_fxGlow = _local17;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param237 = _surfaceAt.xy;\n_param238 = _n;\nlet _e166 = overlayGlow((&_param237), (&_param238));\n_lit = (_lit + _e166);","if (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param239 = distance(vWorldPos_1, unnamed_2.uCameraPos);","_param240 = vWorldPos_1[1u];\nlet _e167 = mediumFog((&_param239), (&_param240));\n_fog = _e167;\n}\nlet _e168 = modelDiffuseAlone();","if _e168 {\n_param241 = (_diffuseAlone * _ormOcclusion);\n_param242 = _fog;\nlet _e169 = modelDiffuseOut((&_param241), (&_param242));\n_param243 = _e169;","_param244 = 65504f;\nlet _e170 = heldLight((&_param243), (&_param244));\nlet _e171 = skinProfileCode();\noutColor = vec4<f32>(_e170.x, _e170.y, _e170.z, _e171);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e172 = vWorldPos_1;\nlet _e173 = unnamed_2.uCameraPos;\n_param245 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param246 = vWorldPos_1[1u];\n_param247 = normalize((_e172 - _e173));\nlet _e174 = mediumGlow((&_param245), (&_param246), (&_param247));\n_glow = _e174;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local18 = (_lit * (1f - _fog));\n} else {\nlet _e175 = _lit;\nlet _e176 = mediumColor();\n_local18 = (mix(_e175, _e176, vec3(_fog)) + _glow);\n}\n_param248 = _local18;\nlet _e177 = applyOutputTransform((&_param248));\n_shaded1 = _e177;\nif ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e178 = (unnamed_1.uLightingEnabled == 0i);\n_phi15 = _e178;\nif _e178 {\n_phi15 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi15 {\n_param249 = _refractN;\n_param250 = _surfaceAt;\n_param251 = _frameAt;\n_param252 = _frameTangents;\nlet _e179 = normalMapped((&_param249), (&_param250), (&_param251), (&_param252));\n_refractN = _e179;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e180 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e180[0].xyz, _e180[1].xyz, _e180[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param253 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param254 = 65504f;\nlet _e181 = heldLight((&_param253), (&_param254));\n_behind = _e181;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e182 = _shaded1;\nlet _e183 = _seen;\nlet _e184 = unnamed_1.uGlassTint;\nlet _e185 = _glassTransmission;\nlet _e186 = _fresnel1;\n_param255 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e187 = applyOutputTransform((&_param255));\n_shaded1 = (mix(_e182, (_e183 * _e184.xyz), vec3((_e185 * (1f - _e186)))) + _e187);","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e188 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e188.x, _e188.y, _e188.z, (_alpha * _w));\nreturn;\n}","_param256 = _reflectedProbe;\n_param257 = _reflectedTint;\n_param258 = _reflectedRoughness;\n_param259 = _ormOcclusion;\n_param260 = _fog;\nreflectionSurfaceOut((&_param256), (&_param257), (&_param258), (&_param259), (&_param260));","let _e189 = _shaded1;\noutColor = vec4<f32>(_e189.x, _e189.y, _e189.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uPeeledShadowEnabled: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(50) \nvar uClusterTable_t: texture_2d<u32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(44) \nvar uSunShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uSunGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_tint_s: sampler;\n@group(0) @binding(48) \nvar uEnvironment_t: texture_2d_array<f32>;\n@group(0) @binding(49) \nvar uEnvironment_s: sampler;\n@group(0) @binding(54) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(55) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(53) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(56) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(57) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(51) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(52) \nvar uFixtureAtlas_s: sampler;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> vEmissive_1: f32;\nvar<private> vThickness_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","var _ndl: f32;\nvar _surfaceN: vec3<f32>;\nvar _surfaceNdl: f32;\nvar _sunShade: f32;\nvar _param58: f32;\nvar _sunGlass: vec3<f32>;\nvar _param59: f32;\nvar _sunColor: vec3<f32>;\nvar _sunFacing: f32;\nvar _direct: f32;\nvar _ambient: vec3<f32>;\nvar _irradiance: vec3<f32>;","var _param60: vec3<f32>;\nvar _param61: vec3<f32>;","var _param62: vec3<f32>;\nvar _param63: vec3<f32>;\nvar _param64: vec3<f32>;\nvar _sunModelSpecular: vec3<f32>;\nvar _param65: vec3<f32>;\nvar _param66: f32;\nvar _param67: f32;\nvar _sunModelFacing: f32;\nvar _param68: vec3<f32>;\nvar _param69: f32;\nvar _param70: vec3<f32>;\nvar _param71: vec3<f32>;\nvar _param72: f32;\nvar _halfway: vec3<f32>;\nvar _specColor: vec3<f32>;\nvar _sunVoH: f32;\nvar _sunSpec: vec3<f32>;\nvar _param73: vec3<f32>;\nvar _param74: f32;\nvar _param75: f32;\nvar _sunNdh: f32;\nvar _sunLobe: f32;\nvar _local1: f32;\nvar _param76: f32;\nvar _param77: f32;\nvar _param78: f32;\nvar _param79: f32;\nvar _param80: f32;\nvar _param81: f32;\nvar _param82: f32;\nvar _param83: f32;\nvar _sunHighlight: vec3<f32>;","var _grainMix: f32;\nvar _param84: vec3<f32>;\nvar _param85: vec3<f32>;\nvar _toEye: vec3<f32>;\nvar _mirrored: vec3<f32>;","var _local2: vec3<f32>;\nvar _param86: vec3<f32>;\nvar _environment: vec3<f32>;\nvar _faceTexels: f32;\nvar _swingRad: f32;\nvar _boxLod: f32;\nvar _footprintRough: f32;\nvar _lobeRough: f32;\nvar _envLod: f32;\nvar _room: vec3<f32>;\nvar _param87: vec3<f32>;\nvar _param88: f32;\nvar _param89: vec3<f32>;\nvar _span: f32;\nvar _rough: f32;\nvar _facing: f32;\nvar _f0: f32;\nvar _fresnel: f32;","var _reflectAmount: f32;\nvar _ndv: f32;\nvar _dfg: vec2<f32>;\nvar _param90: f32;\nvar _param91: f32;\nvar _integrated: f32;","var _param92: f32;\nvar _param93: vec2<f32>;\nvar _weight: f32;\nvar _param94: f32;\nvar _param95: vec3<f32>;\nvar _param96: vec3<f32>;\nvar _param97: vec3<f32>;\nvar _param98: vec3<f32>;\nvar _param99: vec3<f32>;\nvar _param100: f32;","var _param101: vec3<f32>;\nvar _param102: vec3<f32>;\nvar _param103: f32;","var _param104: f32;\nvar _param105: f32;","var _param106: vec3<f32>;","var _clusterHalfW: f32;\nvar _clusterTileX: i32;\nvar _clusterTileY: i32;\nvar _clusterSlice: i32;\nvar _param107: i32;","var _areaDoors: vec2<f32>;\nvar _clusteredArea: bool;\nvar _areaTwoSided: f32;\nvar _packedIndices: vec4<u32>;\nvar _param108: i32;\nvar _component: i32;\nvar _packedIndex: u32;\nvar _local3: u32;\nvar _local4: u32;\nvar _local5: u32;\nvar _i: i32;\nvar _record: i32;\nvar _rec0_: vec4<u32>;\nvar _param109: i32;\nvar _lightPos: vec3<f32>;\nvar _lightRadius: f32;\nvar _rec1_: vec4<u32>;\nvar _param110: i32;\nvar _lightColor: vec3<f32>;\nvar _sizeAndWeight: vec2<f32>;\nvar _lightSourceRadius: f32;\nvar _lightWeight: f32;\nvar _shadowSlot: i32;\nvar _lightDir: vec3<f32>;\nvar _lightCone: vec2<f32>;\nvar _iesProfile: f32;\nvar _iesAxis: vec3<f32>;\nvar _cookie: f32;\nvar _rec2_: vec4<u32>;\nvar _param111: i32;","var _rec3_: vec4<u32>;\nvar _param112: i32;\nvar _rec4_: vec4<u32>;\nvar _param113: i32;\nvar _rec5_: vec4<u32>;\nvar _param114: i32;\nvar _local6: i32;\nvar _litChannels: i32;\nvar _surfaceChannels: i32;\nvar _seenCentre: vec3<f32>;\nvar _seenHalf: vec2<f32>;\nvar _param115: vec3<f32>;\nvar _param116: vec3<f32>;\nvar _param117: vec3<f32>;\nvar _param118: vec2<f32>;\nvar _param119: vec2<f32>;\nvar _areaForm: f32;\nvar _param120: vec3<f32>;","var _param121: vec3<f32>;\nvar _param122: vec3<f32>;\nvar _param123: vec3<f32>;\nvar _param124: vec2<f32>;\nvar _areaWindow: f32;","var _param125: vec3<f32>;\nvar _param126: vec3<f32>;\nvar _param127: vec3<f32>;\nvar _param128: vec2<f32>;\nvar _param129: vec3<f32>;\nvar _param130: f32;\nvar _param131: f32;\nvar _param132: vec3<f32>;\nvar _param133: vec3<f32>;\nvar _param134: vec3<f32>;\nvar _param135: f32;\nvar _param136: vec3<f32>;\nvar _param137: f32;\nvar _param138: bool;\nvar _param139: vec3<f32>;\nvar _param140: vec3<f32>;\nvar _toLight: vec3<f32>;\nvar _dist: f32;\nvar _coneFalloff: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window1: f32;\nvar _ndl1: f32;\nvar _backNdl: f32;\nvar _local7: f32;\nvar _shadowWeight: f32;\nvar _occl: f32;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local8: f32;\nvar _param141: vec3<f32>;\nvar _param142: f32;\nvar _param143: f32;","var _lampModelLight: vec3<f32>;\nvar _param144: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param145: vec3<f32>;\nvar _param146: f32;\nvar _param147: f32;","var _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local9: f32;\nvar _param148: f32;\nvar _param149: f32;\nvar _param150: f32;","var _param151: f32;\nvar _param152: f32;\nvar _param153: f32;\nvar _param154: f32;\nvar _param155: f32;\nvar _param156: f32;\nvar _param157: f32;\nvar _lampHighlight: vec3<f32>;\nvar _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param158: vec3<f32>;\nvar _param159: vec3<f32>;","var _param160: vec3<f32>;\nvar _param161: vec2<f32>;\nvar _param162: vec2<f32>;\nvar _signedForm: f32;\nvar _param163: vec3<f32>;\nvar _param164: vec3<f32>;\nvar _param165: vec3<f32>;\nvar _param166: vec3<f32>;\nvar _param167: vec2<f32>;\nvar _form: f32;\nvar _backForm: f32;\nvar _local10: f32;\nvar _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _param168: vec3<f32>;\nvar _param169: vec3<f32>;\nvar _param170: vec3<f32>;\nvar _param171: vec2<f32>;\nvar _param172: vec3<f32>;\nvar _param173: f32;\nvar _param174: f32;\nvar _param175: vec3<f32>;\nvar _param176: vec3<f32>;\nvar _param177: vec3<f32>;","var _param178: f32;\nvar _param179: vec3<f32>;\nvar _param180: f32;\nvar _param181: bool;\nvar _param182: vec3<f32>;\nvar _param183: vec3<f32>;\nvar _lampOpenFloor: vec3<f32>;","var _lampShade: vec3<f32>;\nvar _param184: vec3<f32>;\nvar _param185: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param186: vec3<f32>;","var _param187: vec3<f32>;\nvar _local11: vec3<f32>;\nvar _param188: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local12: vec3<f32>;","var _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param189: vec3<f32>;\nvar _fxGlow: f32;\nvar _local13: f32;","var _param190: f32;","var _param191: vec2<f32>;\nvar _param192: vec3<f32>;","var _inside: vec3<f32>;\nvar _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param193: f32;\nvar _param194: f32;","var _param195: vec3<f32>;\nvar _param196: f32;\nvar _param197: vec3<f32>;\nvar _param198: f32;\nvar _glow: vec3<f32>;\nvar _param199: f32;\nvar _param200: f32;\nvar _param201: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local14: vec3<f32>;\nvar _param202: vec3<f32>;\nvar _refractN: vec3<f32>;\nvar _param203: vec3<f32>;\nvar _param204: vec3<f32>;\nvar _param205: vec2<f32>;\nvar _param206: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param207: vec3<f32>;\nvar _param208: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param209: vec3<f32>;\nvar _alpha: f32;\nvar _z: f32;\nvar _falloff1: f32;","var _param210: vec3<f32>;\nvar _param211: vec3<f32>;\nvar _param212: f32;\nvar _param213: f32;\nvar _param214: f32;","let _e51 = modelAlbedoAlone();\nif _e51 {\nlet _e52 = _albedo;\noutColor = vec4<f32>(_e52.x, _e52.y, _e52.z, 1f);\nreturn;\n}\n_sunDot = dot(_n, unnamed_2.uDirectionalDir);\n_ndl = max(_sunDot, 0f);\n_surfaceN = normalize(vNormal_1);\nif _backFace {\n_surfaceN = -(_surfaceN);\n}\n_surfaceNdl = dot(_surfaceN, unnamed_2.uDirectionalDir);\n_param58 = max(_surfaceNdl, 0f);\nlet _e53 = shadowFactor((&_param58));\n_sunShade = _e53;\n_param59 = max(_surfaceNdl, 0f);\nlet _e54 = sunGlassTint((&_param59));\n_sunGlass = _e54;\n_sunColor = (unnamed_2.uDirectionalColor * _sunGlass);\n_sunShade = (_sunShade * vSkyDirect_1);\n_sunFacing = smoothstep(0f, 0.02f, _surfaceNdl);\n_direct = ((_ndl * _sunShade) * _sunFacing);\nif _seesBehind {\n_glassGlow = (_glassGlow + ((_sunColor * max(-(_surfaceNdl), 0f)) * _sunShade));\n}\n_ambient = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_n[1u] * 0.5f) + 0.5f)));\n_param60 = _n;\n_param61 = vWorldPos_1;\nlet _e55 = gridIrradiance((&_param60), (&_param61));\n_irradiance = _e55;","let _e56 = _irradiance;\nlet _e57 = _ambient;\n_param62 = _surfaceN;\n_param63 = vWorldPos_1;\nlet _e58 = probeGridOutside((&_param62), (&_param63));","_irradiance = mix(_e56, _e57, vec3(_e58));\n_ambient = mix(_ambient, _irradiance, vec3((unnamed_2.uProbeGridAmbient * unnamed_2.uEnvironmentEnabled)));\nif ((unnamed_1.uAmbientSH[6i][3u]) > 0.5f) {\n_param64 = _n;\nlet _e59 = ambientHarmonics((&_param64));\n_ambient = _e59;\n}\n_phi9 = LAYERED;","let _e60 = layered();\n_phi9 = _e60;","if _phi9 {\nlet _e61 = layeredAmbient();","_ambient = (_ambient * _e61);\n}","_sunModelSpecular = vec3<f32>(0f, 0f, 0f);\nif _modelled {\n_param65 = unnamed_2.uDirectionalDir;\n_param66 = 0f;\n_param67 = 0f;\nmodelLight((&_param65), (&_param66), (&_param67));\n_sunModelFacing = select(_sunFacing, 1f, _modelledBehind);\n_param68 = _ambient;\nlet _e62 = modelAmbient((&_param68));\nlet _e63 = _sunColor;\nlet _e64 = mDiffuse;\n_param69 = _sunShade;","let _e65 = modelShade((&_param69));\n_lit = (_e62 + (((_e63 * _e64) * _e65) * _sunModelFacing));\nlet _e66 = modelSunSpecular();\n_sunModelSpecular = (((_e66 * _sunColor) * _sunShade) * _sunModelFacing);\n} else {\n_lit = (_albedo * (_ambient + ((_sunColor * _direct) * (1f - _metal))));\n}\n_param70 = _n;\n_param71 = _albedo;\n_param72 = _metal;\nlet _e67 = modelBaked((&_param70), (&_param71), (&_param72));\n_lit = (_lit + _e67);\n_halfway = normalize((unnamed_2.uDirectionalDir + normalize((unnamed_2.uCameraPos - vWorldPos_1))));\n_specColor = mix(vec3(surfaceSpecular), _albedo, vec3(_metal));\n_sunVoH = max(dot(normalize((unnamed_2.uCameraPos - vWorldPos_1)), _halfway), 0f);\n_param73 = _specColor;\n_param74 = _sunVoH;\n_param75 = _metal;\nlet _e68 = highlightTint((&_param73), (&_param74), (&_param75));\n_sunSpec = _e68;\n_sunNdh = max(dot(_n, _halfway), 0f);\nlet _e69 = physicalSpecular();\nif _e69 {\nlet _e70 = _n;","let _e71 = unnamed_2.uCameraPos;\nlet _e72 = vWorldPos_1;\n_param76 = _sunNdh;\n_param77 = _ndl;\n_param78 = dot(_e70, normalize((_e71 - _e72)));","_param79 = _surfaceRoughness;\n_param80 = 0f;\n_param81 = 1f;\nlet _e73 = physicalLobe((&_param76), (&_param77), (&_param78), (&_param79), (&_param80), (&_param81));\n_local1 = _e73;\n} else {\n_param82 = _sunNdh;","_param83 = _surfaceRoughness;\nlet _e74 = specularLobe((&_param82), (&_param83));\n_local1 = _e74;\n}\n_sunLobe = _local1;\n_sunHighlight = ((((_sunColor * _sunLobe) * _sunSpec) * _sunShade) * _sunFacing);\nif _modelled {\n_sunHighlight = _sunModelSpecular;\n}\n_lit = (_lit + (_sunHighlight * (1f - _metal)));\nlet _e75 = (vGrain_1 > 0f);\n_phi10 = _e75;\nif _e75 {\n_phi10 = (unnamed_1.uGrain > 0f);\n}\nif _phi10 {\n_param84 = (vWorldPos_1 * 26f);\nlet _e76 = grain((&_param84));\n_param85 = (vWorldPos_1 * 4.5f);\nlet _e77 = grain((&_param85));\n_grainMix = mix(_e76, _e77, 0.45f);\n_lit = (_lit * mix(1f, mix(0.94f, 1.06f, _grainMix), (unnamed_1.uGrain * vGrain_1)));\n}\nlet _e78 = (unnamed_1.uEnvironmentDials[1u] > 0f);\n_phi11 = _e78;\nif !(_e78) {\n_phi11 = (unnamed_1.uMaterialFlags[1u] != 0i);","}\nlet _e79 = (_phi11 || _modelled);\n_phi12 = _e79;\nif _e79 {\nlet _e80 = modelReflects();\n_phi12 = _e80;\n}\nif _phi12 {","_toEye = normalize((unnamed_2.uCameraPos - vWorldPos_1));\nlet _e81 = _toEye;\nif _modelled {\n_param86 = _n;","let _e82 = modelReflectNormal((&_param86));\n_local2 = _e82;\n} else {\n_local2 = _n;","}\n_mirrored = reflect(-(_e81), _local2);\n_environment = mix(unnamed_2.uAmbientGround, unnamed_2.uAmbient, vec3(((_mirrored[1u] * 0.5f) + 0.5f)));\n_faceTexels = unnamed_2.uEnvironmentEdge;\n_swingRad = max(length(fwidth(_mirrored)), 0.000001f);\n_boxLod = max((_surfaceRoughness * unnamed_2.uEnvironmentMaxLod), log2(max(((_swingRad * _faceTexels) * 0.6366f), 1f)));\n_footprintRough = (0.5f * sqrt(min(_swingRad, 1f)));\n_lobeRough = min(1f, sqrt(((_surfaceRoughness * _surfaceRoughness) + (_footprintRough * _footprintRough))));\n_envLod = clamp(mix(_boxLod, (_lobeRough * unnamed_2.uEnvironmentMaxLod), unnamed_1.uEnvironmentDials[0u]), 0f, unnamed_2.uEnvironmentMaxLod);\n_param87 = _mirrored;\n_param88 = _envLod;\n_param89 = vWorldPos_1;\nlet _e83 = gridRadiance((&_param87), (&_param88), (&_param89));\n_room = _e83;\n_environment = mix(_environment, _room, vec3(unnamed_2.uEnvironmentEnabled));\n_environment = (_environment * mix(1f, unnamed_1.uEnvironmentDials[2u], _metal));\nif (unnamed_1.uEnvironmentMixing[0u] != 0f) {\n_span = max((unnamed_1.uEnvironmentMixing[2u] - unnamed_1.uEnvironmentMixing[1u]), 0.0001f);\n_rough = clamp(((_surfaceRoughness - unnamed_1.uEnvironmentMixing[1u]) / _span), 0f, 1f);\n_environment = (_environment * (1f + (((unnamed_1.uEnvironmentMixing[0u] * _rough) * _rough) * (3f - (2f * _rough)))));\n}\n_facing = (1f - max(dot(_n, _toEye), 0f));\n_f0 = mix(0.04f, 1f, _metal);\n_fresnel = mix(_f0, 1f, ((((_facing * _facing) * _facing) * _facing) * _facing));\n_reflectAmount = max((unnamed_1.uEnvironmentDials[1u] * (1f - _surfaceRoughness)), _metal);\n_ndv = (1f - _facing);\n_param90 = _ndv;\n_param91 = _surfaceRoughness;\nlet _e84 = envBrdfApprox((&_param90), (&_param91));\n_dfg = _e84;\n_param92 = _f0;\n_param93 = _dfg;\nlet _e85 = envSpecularEnergy((&_param92), (&_param93));\n_integrated = clamp((_e85 * max(unnamed_1.uEnvironmentDials[1u], _metal)), 0f, 1f);\n_weight = mix(clamp((_fresnel * _reflectAmount), 0f, 1f), _integrated, (unnamed_2.uEnvironmentEnabled * unnamed_1.uEnvironmentDials[0u]));\nif _modelled {\n_param94 = _weight;\nlet _e86 = modelReflectance((&_param94));\n_weight = _e86;\n}\nif _modelled {\n_param95 = _environment;\nlet _e87 = modelEnvironment((&_param95));\n_environment = _e87;\n}\n_lit = mix(_lit, (_environment * mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal))), vec3(_weight));\n_reflectedTint = (mix(vec3<f32>(1f, 1f, 1f), _albedo, vec3(_metal)) * _weight);\n_reflectedProbe = (_environment * _reflectedTint);\n_reflectedRoughness = _surfaceRoughness;\nif _modelled {\nlet _e88 = _sunColor;\nlet _e89 = _sunShade;\nlet _e90 = _sunFacing;\n_param96 = _ambient;\n_param97 = (_e88 * (_e89 * _e90));\nlet _e91 = modelOver((&_param96), (&_param97));\n_lit = (_lit + _e91);\n_param98 = _reflectedProbe;\n_param99 = _reflectedTint;\n_param100 = _reflectedRoughness;\nmodelReflected((&_param98), (&_param99), (&_param100));\n_reflectedProbe = _param98;\n_reflectedTint = _param99;\n_reflectedRoughness = _param100;\n}\n}","let _e92 = reflectionAir();\n_param101 = _reflectedProbe;\n_param102 = _reflectedTint;\n_param103 = _reflectedRoughness;","_param104 = _ormOcclusion;\n_param105 = _e92;\nreflectionSurfaceOut((&_param101), (&_param102), (&_param103), (&_param104), (&_param105));\nreturn;","_param106 = vWorldPos_1;\nlet _e93 = driftLightShare((&_param106));\n_driftShare = _e93;","if (unnamed_2.uClustered != 0i) {\nlet _e94 = vWorldPos_1;\n_clusterView = (unnamed_2.uView * vec4<f32>(_e94.x, _e94.y, _e94.z, 1f)).xyz;\n_clusterDepth = -(_clusterView[2u]);\n_clusterHalfH = (max(_clusterDepth, 0.0001f) * unnamed_2.uClusterFrustum[2u]);\n_clusterHalfW = (_clusterHalfH * unnamed_2.uClusterFrustum[3u]);\n_clusterTileX = clamp(i32(floor(((((_clusterView[0u] / _clusterHalfW) + 1f) * 0.5f) * 16f))), 0i, 15i);\n_clusterTileY = clamp(i32(floor(((((_clusterView[1u] / _clusterHalfH) + 1f) * 0.5f) * 9f))), 0i, 8i);\n_clusterSlice = 0i;\nif (_clusterDepth > unnamed_2.uClusterFrustum[0u]) {\n_clusterSlice = clamp(i32(floor(((log((_clusterDepth / unnamed_2.uClusterFrustum[0u])) / log((unnamed_2.uClusterFrustum[1u] / unnamed_2.uClusterFrustum[0u]))) * 24f))), 0i, 23i);\n}\n_clusterBaseTexel = (1920i + (((_clusterTileX + (_clusterTileY * 16i)) + ((_clusterSlice * 16i) * 9i)) * 20i));\n_param107 = _clusterBaseTexel;\nlet _e95 = clusterTexel((&_param107));\n_clusterLights = bitcast<i32>(_e95.x);\n_clusteredArm = true;\n}","_fixtureProfiles = (unnamed_2.uFixtureShape[0u] > 1f);\nlet _e96 = (unnamed_2.uFixtureShape[1u] > 1f);\n_phi13 = _e96;\nif !(_e96) {\n_phi13 = (unnamed_2.uFixtureShape[2u] > 0f);\n}\n_fixtureShapes = _phi13;","if _clusteredArm {\nif (_slot >= _clusterLights) {\nbreak;\n}\n_param108 = ((_clusterBaseTexel + 1i) + (_slot >> bitcast<u32>(2i)));\nlet _e97 = clusterTexel((&_param108));\n_packedIndices = _e97;\n_component = (_slot & 3i);\nif (_component == 0i) {\n_local3 = _packedIndices[0u];\n} else {\nif (_component == 1i) {\n_local4 = _packedIndices[1u];\n} else {\nif (_component == 2i) {\n_local5 = _packedIndices[2u];\n} else {\n_local5 = _packedIndices[3u];\n}\n_local4 = _local5;\n}\n_local3 = _local4;\n}\n_packedIndex = _local3;\n_i = bitcast<i32>(_packedIndex);\n_record = (_i * 6i);\n_param109 = _record;\nlet _e98 = clusterTexel((&_param109));\n_rec0_ = _e98;\n_lightPos = vec3<f32>(bitcast<f32>(_rec0_[0u]), bitcast<f32>(_rec0_[1u]), bitcast<f32>(_rec0_[2u]));\n_lightRadius = bitcast<f32>(_rec0_[3u]);\n_clusteredArea = (_lightRadius < 0f);\n_lightRadius = abs(_lightRadius);","if (length((_lightPos - vWorldPos_1)) >= _lightRadius) {\ncontinue;\n}\n_param110 = (_record + 1i);\nlet _e99 = clusterTexel((&_param110));\n_rec1_ = _e99;\n_lightColor = vec3<f32>(bitcast<f32>(_rec1_[0u]), bitcast<f32>(_rec1_[1u]), bitcast<f32>(_rec1_[2u]));\n_sizeAndWeight = unpack2x16float(_rec1_[3u]);\n_lightSourceRadius = abs(_sizeAndWeight[0u]);\n_lightWeight = _sizeAndWeight[1u];\n_shadowSlot = -1i;\n_lightDir = vec3<f32>(0f, 0f, 0f);\n_lightCone = vec2<f32>(-1f, -2f);","_iesProfile = -1f;\n_iesAxis = vec3<f32>(0f, 0f, 0f);\n_cookie = -1f;\nif (unnamed_2.uClustered == 2i) {\nif ((_rec1_[3u] & 32768u) != 0u) {\n_param111 = (_record + 2i);\nlet _e100 = clusterTexel((&_param111));","_rec2_ = _e100;\n_param112 = (_record + 3i);\nlet _e101 = clusterTexel((&_param112));\n_rec3_ = _e101;\n_param113 = (_record + 4i);\nlet _e102 = clusterTexel((&_param113));","_rec4_ = _e102;","_param114 = (_record + 5i);\nlet _e103 = clusterTexel((&_param114));\n_rec5_ = _e103;\nif _clusteredArea {\n_local6 = -1i;\n} else {\n_local6 = i32(bitcast<f32>(_rec2_[0u]));\n}\n_shadowSlot = _local6;","_lightColor = unnamed_2.uLightColor[_i];\n_lightSourceRadius = (unnamed_2.uLightSourceRadius[_i][0u]);\n_lightWeight = (unnamed_2.uLightWeight[_i][0u]);\n_shadowSlot = _i;\n_lightDir = unnamed_2.uLightDir[_i];\n_lightCone = unnamed_2.uLightCone[_i].xy;\n_lightExponent = (unnamed_2.uLightCone[_i][2u]);\n_iesProfile = (unnamed_2.uLightIesProfile[_i][0u]);\n_iesAxis = unnamed_2.uLightIesAxis[_i].xyz;\n_lightChannels = (unnamed_2.uLightIesAxis[_i][3u]);\n_cookie = (unnamed_2.uLightCookie[_i][0u]);\n}\n_litChannels = i32(_lightChannels);\n_surfaceChannels = i32(unnamed_1.uCutout[3u]);\nif ((select(_litChannels, 1i, (_litChannels == 0i)) & select(_surfaceChannels, 1i, (_surfaceChannels == 0i))) == 0i) {\ncontinue;\n}\nif _clusteredArea {\n_seenCentre = _lightPos;\n_seenHalf = _lightCone;\n_param115 = _seenCentre;\n_param116 = _lightDir;\n_param117 = _iesAxis;\n_param118 = _seenHalf;\n_param119 = _areaDoors;\nlet _e104 = areaBarnDoors((&_param115), (&_param116), (&_param117), (&_param118), (&_param119));\n_seenCentre = _param115;\n_seenHalf = _param118;\nif !(_e104) {\ncontinue;\n}\n_param120 = _n;\n_param121 = _seenCentre;\n_param122 = _lightDir;","_param123 = _iesAxis;\n_param124 = _seenHalf;\nlet _e105 = areaSignedForm((&_param120), (&_param121), (&_param122), (&_param123), (&_param124));","_areaForm = _e105;\n_areaWindow = clamp((1f - pow((length((_lightPos - vWorldPos_1)) / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_areaForm = mix(max(0f, _areaForm), abs(_areaForm), _areaTwoSided);\nif (_areaForm > 0f) {\nlet _e106 = _lightColor;\nlet _e107 = _areaWindow;","let _e108 = _areaWindow;\n_param125 = _seenCentre;\n_param126 = _lightDir;\n_param127 = _iesAxis;","_param128 = _seenHalf;\n_param129 = (_e106 * (_e107 * _e108));\n_param130 = _areaForm;\n_param131 = 1f;\n_param132 = vec3<f32>(1f, 1f, 1f);\n_param133 = _n;\n_param134 = _albedo;\n_param135 = _metal;\n_param136 = _specColor;\n_param137 = _surfaceRoughness;\n_param138 = _modelled;\n_param139 = _lampOpen;\n_param140 = _lampShadowed;\nareaLightAdd((&_param125), (&_param126), (&_param127), (&_param128), (&_param129), (&_param130), (&_param131), (&_param132), (&_param133), (&_param134), (&_param135), (&_param136), (&_param137), (&_param138), (&_param139), (&_param140));\n_lampOpen = _param139;\n_lampShadowed = _param140;","}\ncontinue;\n}\nif (_lightWeight < 0f) {\n_lightWeight = (-(_lightWeight) * (1f - _driftShare));\n}\n_toLight = (_lightPos - vWorldPos_1);\n_dist = length(_toLight);\n_coneFalloff = smoothstep(_lightCone[1u], _lightCone[0u], dot((-(_toLight) / vec3(max(_dist, 0.0001f))), _lightDir));\nif (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif (unnamed_2.uLightFalloff == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local7 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local7 = 0f;\n}\n_backNdl = _local7;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_occl = 1f;","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e109 = (_lightExponent > 0f);\n_phi14 = _e109;\nif !(_e109) {\n_phi14 = (unnamed_2.uLightFalloff == 1i);\n}\nif _phi14 {\n_local8 = _falloff;\n} else {\n_local8 = (_falloff * _falloff);\n}\n_shape = ((_local8 * _coneFalloff) * _photometric);\n_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param141 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param142 = _lightSourceRadius;\n_param143 = _dist;\nmodelLight((&_param141), (&_param142), (&_param143));\n_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e110 = mDiffuse;\n_param144 = _shaded;\nlet _e111 = modelShade((&_param144));\n_lampShadowed = (_lampShadowed + ((((_e110 * _e111) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e112 = _toEyeLamp;\nlet _e113 = _lampHalfway;","_param145 = _specColor;","_param146 = max(dot(_e112, _e113), 0f);\n_param147 = _metal;\nlet _e114 = highlightTint((&_param145), (&_param146), (&_param147));\n_lampSpec = _e114;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e115 = physicalSpecular();\nif _e115 {\nlet _e116 = _n;\nlet _e117 = _toEyeLamp;\n_param148 = _lampNdh;\n_param149 = _ndl1;\n_param150 = dot(_e116, _e117);\n_param151 = _surfaceRoughness;\n_param152 = _lightSourceRadius;\n_param153 = _dist;\nlet _e118 = physicalLobe((&_param148), (&_param149), (&_param150), (&_param151), (&_param152), (&_param153));\n_local9 = _e118;\n} else {\n_param154 = _lampNdh;","_param155 = _surfaceRoughness;\n_param156 = _lightSourceRadius;\n_param157 = _dist;\nlet _e119 = sphereLobe((&_param154), (&_param155), (&_param156), (&_param157));\n_local9 = _e119;\n}\n_lampLobe = _local9;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_lampShadowed = (_lampShadowed + ((_lampHighlight * _shaded) * _lampGlass));\n}\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_slot = (_slot + 1i);\n}\n}\n_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e120 = _a;\n_param158 = _seenCentre1;\n_param159 = _right;\n_param160 = _up;\n_param161 = _seenHalf1;\n_param162 = unnamed_2.uAreaLightSize[_e120].zw;\nlet _e121 = areaBarnDoors((&_param158), (&_param159), (&_param160), (&_param161), (&_param162));","_seenCentre1 = _param158;\n_seenHalf1 = _param161;\nif !(_e121) {\ncontinue;\n}\n_param163 = _n;","_param164 = _seenCentre1;\n_param165 = _right;\n_param166 = _up;\n_param167 = _seenHalf1;\nlet _e122 = areaSignedForm((&_param163), (&_param164), (&_param165), (&_param166), (&_param167));\n_signedForm = _e122;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local10 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local10 = 0f;\n}\n_backForm = _local10;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e123 = _a;\n_param168 = _seenCentre1;\n_param169 = _right;\n_param170 = _up;\n_param171 = _seenHalf1;\n_param172 = unnamed_2.uAreaLightColor[_e123];\n_param173 = _form;\n_param174 = _areaOccl;","_param175 = _areaGlass;\n_param176 = _n;\n_param177 = _albedo;","_param178 = _metal;\n_param179 = _specColor;\n_param180 = _surfaceRoughness;","_param181 = _modelled;\n_param182 = _lampOpen;\n_param183 = _lampShadowed;\nareaLightAdd((&_param168), (&_param169), (&_param170), (&_param171), (&_param172), (&_param173), (&_param174), (&_param175), (&_param176), (&_param177), (&_param178), (&_param179), (&_param180), (&_param181), (&_param182), (&_param183));\n_lampOpen = _param182;\n_lampShadowed = _param183;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}\n_lampOpenFloor = max(_lampOpen, vec3<f32>(0.000001f, 0.000001f, 0.000001f));\n_lampShade = (_lampShadowed / _lampOpenFloor);","_lit = (_lit + (_lampOpenFloor * _lampShade));\nif (_driftShare > 0f) {\nif _seesBehind {\nlet _e124 = _n;\n_param184 = vWorldPos_1;\n_param185 = -(_e124);","let _e125 = driftLightIrradiance((&_param184), (&_param185));\n_glassGlow = (_glassGlow + (_e125 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param186 = vWorldPos_1;\n_param187 = _n;\nlet _e126 = driftLightIrradiance((&_param186), (&_param187));\n_driftField = _e126;\nif _modelled {\n_param188 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e127 = modelIrradiance((&_param188));\n_local11 = _e127;\n} else {\n_local11 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local11);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local12 = _albedo;\n} else {\n_local12 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local12;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param189 = _surfaceAt;\nlet _e128 = emissiveTexel((&_param189));\n_emissiveMapped = (_e128 * unnamed_1.uEmissiveScale);","let _e129 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e129);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param190 = _surfaceAt[2u];\nlet _e130 = fxEmission((&_param190));\n_local13 = _e130;\n} else {\n_local13 = 1f;\n}\n_fxGlow = _local13;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param191 = _surfaceAt.xy;\n_param192 = _n;","let _e131 = overlayGlow((&_param191), (&_param192));\n_lit = (_lit + _e131);","if (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param193 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param194 = vWorldPos_1[1u];\nlet _e132 = mediumFog((&_param193), (&_param194));\n_fog = _e132;\n}\nlet _e133 = modelDiffuseAlone();\nif _e133 {\n_param195 = (_diffuseAlone * _ormOcclusion);\n_param196 = _fog;\nlet _e134 = modelDiffuseOut((&_param195), (&_param196));\n_param197 = _e134;\n_param198 = 65504f;\nlet _e135 = heldLight((&_param197), (&_param198));\nlet _e136 = skinProfileCode();","outColor = vec4<f32>(_e135.x, _e135.y, _e135.z, _e136);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e137 = vWorldPos_1;\nlet _e138 = unnamed_2.uCameraPos;\n_param199 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param200 = vWorldPos_1[1u];\n_param201 = normalize((_e137 - _e138));\nlet _e139 = mediumGlow((&_param199), (&_param200), (&_param201));\n_glow = _e139;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local14 = (_lit * (1f - _fog));\n} else {\nlet _e140 = _lit;\nlet _e141 = mediumColor();\n_local14 = (mix(_e140, _e141, vec3(_fog)) + _glow);\n}\n_param202 = _local14;\nlet _e142 = applyOutputTransform((&_param202));\n_shaded1 = _e142;\nif ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e143 = (unnamed_1.uLightingEnabled == 0i);\n_phi15 = _e143;\nif _e143 {\n_phi15 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi15 {\n_param203 = _refractN;","_param204 = _surfaceAt;\n_param205 = _frameAt;\n_param206 = _frameTangents;\nlet _e144 = normalMapped((&_param203), (&_param204), (&_param205), (&_param206));\n_refractN = _e144;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e145 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e145[0].xyz, _e145[1].xyz, _e145[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param207 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param208 = 65504f;\nlet _e146 = heldLight((&_param207), (&_param208));\n_behind = _e146;\n_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e147 = _shaded1;\nlet _e148 = _seen;\nlet _e149 = unnamed_1.uGlassTint;\nlet _e150 = _glassTransmission;\nlet _e151 = _fresnel1;\n_param209 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e152 = applyOutputTransform((&_param209));\n_shaded1 = (mix(_e147, (_e148 * _e149.xyz), vec3((_e150 * (1f - _e151)))) + _e152);\n} else {\n_shaded1 = _seen;\n}\n}\n_alpha = ((unnamed_1.uOpacity * _coverage) * select(vAlpha_1, 1f, (unnamed_1.uWriteMode[2u] != 0f)));\nif (unnamed_1.uWriteMode[0u] != 0f) {\n_z = (distance(vWorldPos_1, unnamed_2.uCameraPos) / 200f);\n_falloff1 = (0.03f / (0.00001f + (((_z * _z) * _z) * _z)));","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e153 = ((_shaded1 * _alpha) * _w);\noutColor = vec4<f32>(_e153.x, _e153.y, _e153.z, (_alpha * _w));\nreturn;\n}","_param210 = _reflectedProbe;\n_param211 = _reflectedTint;\n_param212 = _reflectedRoughness;\n_param213 = _ormOcclusion;\n_param214 = _fog;\nreflectionSurfaceOut((&_param210), (&_param211), (&_param212), (&_param213), (&_param214));","let _e154 = _shaded1;\noutColor = vec4<f32>(_e154.x, _e154.y, _e154.z, _alpha);","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uPeeledShadowEnabled: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","@group(0) @binding(2) \nvar<uniform> unnamed_1: MaterialUniforms;\n@group(0) @binding(1) \nvar<uniform> unnamed_2: Uniforms;\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(50) \nvar uClusterTable_t: texture_2d<u32>;\nvar<private> vWorldPos_1: vec3<f32>;\n@group(0) @binding(54) \nvar uPointGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(47) \nvar uShared_tint_s: sampler;\n@group(0) @binding(53) \nvar uPointShadows_t: texture_2d_array<f32>;\n@group(0) @binding(45) \nvar uShared_shadow_s: sampler;\n@group(0) @binding(44) \nvar uSunShadows_t: texture_2d_array<f32>;\nvar<private> vLightPos_1: vec4<f32>;\n@group(0) @binding(46) \nvar uSunGlassTints_t: texture_2d_array<f32>;\n@group(0) @binding(48) \nvar uEnvironment_t: texture_2d_array<f32>;\n@group(0) @binding(49) \nvar uEnvironment_s: sampler;\n@group(0) @binding(56) \nvar uDriftLightAtlas_t: texture_3d<f32>;\n@group(0) @binding(57) \nvar uDriftLightAtlas_s: sampler;\n@group(0) @binding(55) \nvar uDriftLightIndex_t: texture_3d<u32>;\nvar<private> fx0_: vec4<f32>;\nvar<private> fx1_: vec4<f32>;\nvar<private> fx2_: vec4<f32>;\nvar<private> fx3_: vec4<f32>;\nvar<private> fx4_: vec4<f32>;\nvar<private> fx5_: vec4<f32>;\n@group(0) @binding(36) \nvar uSurfaceEffects_t: texture_2d<f32>;\nvar<private> fxDistance: f32;\nvar<private> fxNormal: vec3<f32>;\nvar<private> fxRoom: vec3<f32>;\nvar<private> vEmissiveColor_1: vec3<f32>;\nvar<private> vTangent_1: vec4<f32>;\n@group(0) @binding(34) \nvar uAlbedo_t: texture_2d_array<f32>;\n@group(0) @binding(35) \nvar uAlbedo_s: sampler;\nvar<private> mNormal: vec3<f32>;\nvar<private> mToEye: vec3<f32>;\nvar<private> mRoughness: f32;\nvar<private> mSpecColor: vec3<f32>;\nvar<private> mMetal: f32;\nvar<private> mDiffuse: vec3<f32>;\nvar<private> mAlbedo: vec3<f32>;\nvar<private> mSpecular: vec3<f32>;\nvar<private> aLift: f32;\nvar<private> mMap: vec4<f32>;\nvar<private> mTangent: vec3<f32>;\nvar<private> mBitangent: vec3<f32>;\nvar<private> aAlong: vec3<f32>;\nvar<private> aAcross: vec3<f32>;\nvar<private> aStrength: f32;\nvar<private> hShift: f32;\nvar<private> hSpecular: f32;\n@group(0) @binding(58) \nvar uModelMap_t: texture_2d_array<f32>;\n@group(0) @binding(59) \nvar uModelMap_s: sampler;\nvar<private> hAround: vec3<f32>;\nvar<private> sDistance: vec3<f32>;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> sThickness: f32;\nvar<private> sKappa: vec3<f32>;\nvar<private> sSpread: vec3<f32>;\nvar<private> sSoften2_: vec3<f32>;\nvar<private> sFloor: vec3<f32>;\nvar<private> sFront: vec3<f32>;\nvar<private> sThrough: vec3<f32>;\nvar<private> vUv_1: vec3<f32>;\nvar<private> vHasTangents_1: i32;\nvar<private> eIris: f32;\nvar<private> fSheen: vec3<f32>;\nvar<private> fSheenRoughness: f32;\nvar<private> fCoat: f32;\nvar<private> fCoatRoughness: f32;\nvar<private> fCoatNormal: vec3<f32>;\nvar<private> fPastCoat: f32;\nvar<private> fUnder: f32;\nvar<private> fSheenAround: vec3<f32>;\nvar<private> mOver: vec3<f32>;\nvar<private> fRoom: vec3<f32>;\nvar<private> fRoomShare: f32;\nvar<private> surfaceSpecular: f32;\nvar<private> vGrain_1: f32;\nvar<private> vRelief_1: f32;\n@group(0) @binding(32) \nvar uRefractScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uRefractScene_s: sampler;\nvar<private> outReflectedProbe: vec4<f32>;\nvar<private> outReflectedTint: vec4<f32>;\n@group(0) @binding(40) \nvar uOrmMap_t: texture_2d_array<f32>;\n@group(0) @binding(41) \nvar uOrmMap_s: sampler;\n@group(0) @binding(42) \nvar uEmissiveMap_t: texture_2d_array<f32>;\n@group(0) @binding(43) \nvar uEmissiveMap_s: sampler;\n@group(0) @binding(38) \nvar uNormalMap_t: texture_2d_array<f32>;\n@group(0) @binding(39) \nvar uNormalMap_s: sampler;\nvar<private> vColor_1: vec3<f32>;\nvar<private> lColorOcclusion: f32;\nvar<private> lAmbientOcclusion: f32;\nvar<private> lShare: vec4<f32>;\nvar<private> lShareBase: f32;\n@group(0) @binding(51) \nvar uFixtureAtlas_t: texture_2d<f32>;\n@group(0) @binding(52) \nvar uFixtureAtlas_s: sampler;\nvar<private> vSpecular_1: f32;\nvar<private> vAlpha_1: f32;\nvar<private> vRoughness_1: f32;\nvar<private> outColor: vec4<f32>;\nvar<private> vSkyDirect_1: f32;\nvar<private> vEmissive_1: f32;\nvar<private> vThickness_1: f32;\n@group(0) @binding(37) \nvar uSurfaceEffects_s: sampler;","var _param125: vec3<f32>;\nvar _param126: vec3<f32>;\nvar _param127: vec3<f32>;\nvar _param128: vec2<f32>;\nvar _param129: vec3<f32>;\nvar _param130: f32;\nvar _param131: f32;\nvar _param132: vec3<f32>;\nvar _param133: vec3<f32>;\nvar _param134: vec3<f32>;\nvar _param135: f32;\nvar _param136: vec3<f32>;\nvar _param137: f32;\nvar _param138: bool;\nvar _param139: vec3<f32>;\nvar _param140: vec3<f32>;\nvar _toLight: vec3<f32>;\nvar _dist: f32;\nvar _coneFalloff: f32;\nvar _reach: f32;\nvar _falloff: f32;\nvar _window1: f32;\nvar _ndl1: f32;\nvar _backNdl: f32;\nvar _local7: f32;\nvar _shadowWeight: f32;\nvar _grazing: f32;\nvar _normalOffset: f32;\nvar _receiverPoint: vec3<f32>;\nvar _local8: vec3<f32>;\nvar _occl: f32;","var _shadowRead: i32;\nvar _layer: i32;\nvar _local9: i32;\nvar _staticGlass: vec3<f32>;\nvar _liveGlass: vec3<f32>;\nvar _param141: f32;\nvar _param142: vec3<f32>;\nvar _param143: f32;","var _param144: f32;\nvar _param145: f32;\nvar _param146: f32;\nvar _param147: vec3<f32>;\nvar _param148: f32;\nvar _param149: f32;\nvar _param150: f32;","var _liveOccl: f32;\nvar _liveWeight: f32;\nvar _liveLayer: i32;\nvar _local10: i32;\nvar _param151: f32;\nvar _param152: vec3<f32>;\nvar _param153: f32;\nvar _param154: f32;\nvar _param155: f32;\nvar _param156: f32;\nvar _param157: vec3<f32>;\nvar _param158: f32;\nvar _param159: f32;\nvar _param160: f32;\nvar _lampGlass: vec3<f32>;\nvar _shaded: f32;\nvar _iesRow: f32;\nvar _iesRay: vec3<f32>;\nvar _iesU: f32;\nvar _iesAngle: f32;\nvar _iesTurns: f32;","var _iesBinormal: vec3<f32>;\nvar _cookieAlong: f32;\nvar _cosOuter: f32;\nvar _tanOuter: f32;\nvar _fromAxis: vec2<f32>;\nvar _cookieUv: vec2<f32>;\nvar _cookieTile: f32;\nvar _cookieAt: vec2<f32>;\nvar _cookieSample: vec3<f32>;\nvar _photometric: f32;\nvar _iesBase: f32;\nvar _iesTop: f32;\nvar _iesV: f32;\nvar _iesGain: f32;\nvar _shape: f32;\nvar _local11: f32;\nvar _param161: vec3<f32>;\nvar _param162: f32;\nvar _param163: f32;\nvar _lampModelLight: vec3<f32>;\nvar _param164: f32;\nvar _lampDiffuse: vec3<f32>;\nvar _toEyeLamp: vec3<f32>;","var _lampHalfway: vec3<f32>;\nvar _lampSpec: vec3<f32>;\nvar _param165: vec3<f32>;\nvar _param166: f32;\nvar _param167: f32;\nvar _lampNdh: f32;\nvar _lampLobe: f32;\nvar _local12: f32;\nvar _param168: f32;\nvar _param169: f32;\nvar _param170: f32;\nvar _param171: f32;\nvar _param172: f32;\nvar _param173: f32;\nvar _param174: f32;\nvar _param175: f32;\nvar _param176: f32;\nvar _param177: f32;\nvar _lampHighlight: vec3<f32>;\nvar _a: i32;\nvar _centre: vec3<f32>;\nvar _right: vec3<f32>;\nvar _up: vec3<f32>;\nvar _halfSize: vec2<f32>;\nvar _seenCentre1: vec3<f32>;\nvar _seenHalf1: vec2<f32>;\nvar _param178: vec3<f32>;\nvar _param179: vec3<f32>;\nvar _param180: vec3<f32>;\nvar _param181: vec2<f32>;\nvar _param182: vec2<f32>;\nvar _signedForm: f32;\nvar _param183: vec3<f32>;\nvar _param184: vec3<f32>;\nvar _param185: vec3<f32>;\nvar _param186: vec3<f32>;","var _param187: vec2<f32>;","var _form: f32;\nvar _backForm: f32;\nvar _local13: f32;","var _areaOccl: f32;\nvar _areaGlass: vec3<f32>;\nvar _areaCentreVec: vec3<f32>;\nvar _areaCentreDist: f32;\nvar _areaCentreNdl: f32;\nvar _local14: f32;\nvar _areaGrazing: f32;\nvar _areaNormalOffset: f32;\nvar _areaShadowFrom: vec3<f32>;\nvar _areaLayer: i32;\nvar _param188: f32;\nvar _param189: vec3<f32>;\nvar _param190: f32;\nvar _param191: f32;\nvar _param192: vec3<f32>;\nvar _param193: vec3<f32>;\nvar _param194: vec2<f32>;\nvar _param195: f32;\nvar _param196: vec3<f32>;\nvar _param197: f32;\nvar _param198: f32;\nvar _param199: vec3<f32>;\nvar _param200: vec3<f32>;\nvar _param201: vec2<f32>;\nvar _areaLiveLayer: i32;\nvar _param202: f32;\nvar _param203: vec3<f32>;\nvar _param204: f32;\nvar _param205: f32;\nvar _param206: vec3<f32>;\nvar _param207: vec3<f32>;\nvar _param208: vec2<f32>;\nvar _param209: f32;\nvar _param210: vec3<f32>;\nvar _param211: f32;\nvar _param212: f32;\nvar _param213: vec3<f32>;\nvar _param214: vec3<f32>;\nvar _param215: vec2<f32>;\nvar _param216: vec3<f32>;\nvar _param217: vec3<f32>;\nvar _param218: vec3<f32>;\nvar _param219: vec2<f32>;\nvar _param220: vec3<f32>;\nvar _param221: f32;\nvar _param222: f32;\nvar _param223: vec3<f32>;\nvar _param224: vec3<f32>;\nvar _param225: vec3<f32>;\nvar _param226: f32;\nvar _param227: vec3<f32>;\nvar _param228: f32;\nvar _param229: bool;\nvar _param230: vec3<f32>;","var _param231: vec3<f32>;\nvar _lampOpenFloor: vec3<f32>;","var _lampShade: vec3<f32>;\nvar _param232: vec3<f32>;\nvar _param233: vec3<f32>;\nvar _driftField: vec3<f32>;\nvar _param234: vec3<f32>;\nvar _param235: vec3<f32>;\nvar _local15: vec3<f32>;\nvar _param236: vec3<f32>;\nvar _through: vec3<f32>;\nvar _local16: vec3<f32>;\nvar _emissiveTint: vec3<f32>;\nvar _emissiveMapped: vec3<f32>;\nvar _param237: vec3<f32>;\nvar _fxGlow: f32;\nvar _local17: f32;","var _param238: f32;","var _param239: vec2<f32>;\nvar _param240: vec3<f32>;","var _inside: vec3<f32>;\nvar _fog: f32;\nvar _waterTransmission: vec3<f32>;\nvar _param241: f32;\nvar _param242: f32;\nvar _param243: vec3<f32>;\nvar _param244: f32;\nvar _param245: vec3<f32>;\nvar _param246: f32;\nvar _glow: vec3<f32>;\nvar _param247: f32;\nvar _param248: f32;","var _param249: vec3<f32>;\nvar _shaded1: vec3<f32>;\nvar _local18: vec3<f32>;\nvar _param250: vec3<f32>;\nvar _refractN: vec3<f32>;\nvar _param251: vec3<f32>;\nvar _param252: vec3<f32>;","var _param253: vec2<f32>;\nvar _param254: i32;\nvar _refractV: vec3<f32>;\nvar _snapSize: vec2<i32>;\nvar _screenUv: vec2<f32>;\nvar _seenN: vec3<f32>;\nvar _bend: vec2<f32>;\nvar _bent: vec2<f32>;\nvar _levels: f32;\nvar _behind: vec3<f32>;\nvar _param255: vec3<f32>;\nvar _param256: f32;\nvar _cosView: f32;\nvar _pathLength: f32;\nvar _seen: vec3<f32>;\nvar _fresnel1: f32;\nvar _param257: vec3<f32>;\nvar _alpha: f32;\nvar _z: f32;\nvar _falloff1: f32;","var _param258: vec3<f32>;\nvar _param259: vec3<f32>;\nvar _param260: f32;\nvar _param261: f32;\nvar _param262: f32;","}\ncontinue;\n}\nif (_lightWeight < 0f) {\n_lightWeight = (-(_lightWeight) * (1f - _driftShare));\n}\n_toLight = (_lightPos - vWorldPos_1);\n_dist = length(_toLight);\n_coneFalloff = smoothstep(_lightCone[1u], _lightCone[0u], dot((-(_toLight) / vec3(max(_dist, 0.0001f))), _lightDir));\nif (_lightExponent > 0f) {\n_reach = (_dist / max(_lightRadius, 0.0001f));\n_falloff = pow(clamp((1f - (_reach * _reach)), 0f, 1f), _lightExponent);\n} else {\nif (unnamed_2.uLightFalloff == 1i) {\n_window1 = clamp((1f - pow((_dist / max(_lightRadius, 0.0001f)), 4f)), 0f, 1f);\n_falloff = ((_window1 * _window1) / max((_dist * _dist), 0.01f));\n} else {\n_falloff = clamp((1f - (_dist / _lightRadius)), 0f, 1f);\n}\n}\nif (_falloff <= 0f) {\ncontinue;\n}\n_ndl1 = max(dot(_n, (_toLight / vec3(max(_dist, 0.0001f)))), 0f);\nif _seesBehind {\n_local7 = max(-(dot(_n, (_toLight / vec3(max(_dist, 0.0001f))))), 0f);\n} else {\n_local7 = 0f;\n}\n_backNdl = _local7;\nif (((_ndl1 <= 0f) && (_backNdl <= 0f)) && !(_modelledBehind)) {\ncontinue;\n}\n_shadowWeight = clamp((_falloff * 2f), 0f, 1f);\n_grazing = (1f - _ndl1);\n_normalOffset = ((((0.06f + (_dist * 0.05f)) * _grazing) * _grazing) + 0.02f);\nlet _e109 = vWorldPos_1;\nif ((_thin > 0f) && (_ndl1 <= 0f)) {\n_local8 = -(_n);","} else {\n_local8 = _n;\n}\n_receiverPoint = (_e109 + (_local8 * _normalOffset));\n_occl = 1f;","if ((_layer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e110 = _receiverPoint;","let _e111 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e112 = _shadowRead;\nlet _e113 = _shadowRead;","let _e114 = _shadowRead;\n_param141 = f32(_layer);\n_param142 = (_e110 - _e111.xyz);\n_param143 = (unnamed_2.uPointShadowProjection[_e112][3u]);\n_param144 = (unnamed_2.uPointShadowNear[_e113][0u]);\n_param145 = (unnamed_2.uPointShadowSize[_e114][0u]);\nlet _e115 = pointGlassTint((&_param141), (&_param142), (&_param143), (&_param144), (&_param145));\n_staticGlass = _e115;\nlet _e116 = _receiverPoint;\nlet _e117 = unnamed_2.uPointShadowProjection[_shadowRead];\nlet _e118 = _shadowRead;\nlet _e119 = _shadowRead;\nlet _e120 = _shadowRead;\n_param146 = f32(_layer);\n_param147 = (_e116 - _e117.xyz);\n_param148 = (unnamed_2.uPointShadowProjection[_e118][3u]);\n_param149 = (unnamed_2.uPointShadowNear[_e119][0u]);\n_param150 = (unnamed_2.uPointShadowSize[_e120][0u]);\nlet _e121 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param146), (&_param147), (&_param148), (&_param149), (&_param150));\n_occl = mix(1f, _e121, (unnamed_2.uPointShadowWeight[_shadowRead][0u]));\n}\n_liveOccl = 1f;\n_liveWeight = 0f;\nif ((_shadowSlot >= 0i) && (_shadowSlot < 16i)) {\n_local10 = (unnamed_2.uLivePointShadowLayer[_shadowRead][0u]);","if ((_liveLayer >= 0i) && (_shadowWeight > 0.03f)) {\nlet _e122 = _receiverPoint;\nlet _e123 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e124 = _shadowRead;\nlet _e125 = _shadowRead;\nlet _e126 = _shadowRead;","_param151 = f32(_liveLayer);\n_param152 = (_e122 - _e123.xyz);\n_param153 = (unnamed_2.uLivePointShadowProjection[_e124][3u]);\n_param154 = (unnamed_2.uLivePointShadowNear[_e125][0u]);\n_param155 = (unnamed_2.uLivePointShadowSize[_e126][0u]);\nlet _e127 = pointShadow(uPointShadows_t, uShared_shadow_s, (&_param151), (&_param152), (&_param153), (&_param154), (&_param155));\n_liveOccl = _e127;\n_liveWeight = (unnamed_2.uLivePointShadowWeight[_shadowRead][0u]);\nlet _e128 = _receiverPoint;\nlet _e129 = unnamed_2.uLivePointShadowProjection[_shadowRead];\nlet _e130 = _shadowRead;\nlet _e131 = _shadowRead;\nlet _e132 = _shadowRead;\n_param156 = f32(_liveLayer);\n_param157 = (_e128 - _e129.xyz);\n_param158 = (unnamed_2.uLivePointShadowProjection[_e130][3u]);\n_param159 = (unnamed_2.uLivePointShadowNear[_e131][0u]);\n_param160 = (unnamed_2.uLivePointShadowSize[_e132][0u]);\nlet _e133 = pointGlassTint((&_param156), (&_param157), (&_param158), (&_param159), (&_param160));\n_liveGlass = _e133;\n}\n_occl = (_occl * mix(1f, _liveOccl, _liveWeight));\n_lampGlass = (mix(vec3<f32>(1f, 1f, 1f), _staticGlass, vec3((unnamed_2.uPointShadowWeight[_shadowRead][0u]))) * mix(vec3<f32>(1f, 1f, 1f), _liveGlass, vec3(_liveWeight)));\n_shaded = mix(1f, _occl, _shadowWeight);\n_iesRow = max(_iesProfile, 0f);\n_iesRay = (-(_toLight) / vec3(max(_dist, 0.0001f)));\n_iesU = 0f;","_iesGain = textureSampleLevel(uFixtureAtlas_t, uFixtureAtlas_s, vec2<f32>(_iesU, _iesV), 0f).x;\n_photometric = mix(1f, _iesGain, step(0f, _iesProfile));\n}\nlet _e134 = (_lightExponent > 0f);\n_phi14 = _e134;\nif !(_e134) {\n_phi14 = (unnamed_2.uLightFalloff == 1i);\n}\nif _phi14 {\n_local11 = _falloff;\n} else {\n_local11 = (_falloff * _falloff);","_glassGlow = (_glassGlow + (((((_lightColor * _backNdl) * _shape) * _lightWeight) * _shaded) * _lampGlass));\nif ((_ndl1 <= 0f) && !(_modelledBehind)) {\ncontinue;\n}\n_lightColor = (_lightColor * _cookieTint);\nif _modelled {\n_param161 = (_toLight / vec3(max(_dist, 0.0001f)));\n_param162 = _lightSourceRadius;\n_param163 = _dist;\nmodelLight((&_param161), (&_param162), (&_param163));\n_lampModelLight = ((_lightColor * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + ((mDiffuse + mSpecular) * _lampModelLight));\nlet _e135 = mDiffuse;\n_param164 = _shaded;\nlet _e136 = modelShade((&_param164));\n_lampShadowed = (_lampShadowed + ((((_e135 * _e136) + (mSpecular * _shaded)) * _lampModelLight) * _lampGlass));\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n}\n_lampDiffuse = (((((_albedo * _lightColor) * _ndl1) * _shape) * _lightWeight) * (1f - _metal));\n_lampOpen = (_lampOpen + _lampDiffuse);\n_lampShadowed = (_lampShadowed + ((_lampDiffuse * _shaded) * _lampGlass));\nif ((surfaceSpecular > 0f) || (_metal > 0f)) {","_toEyeLamp = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_lampHalfway = normalize(((_toLight / vec3(max(_dist, 0.0001f))) + _toEyeLamp));\nlet _e137 = _toEyeLamp;\nlet _e138 = _lampHalfway;\n_param165 = _specColor;\n_param166 = max(dot(_e137, _e138), 0f);\n_param167 = _metal;\nlet _e139 = highlightTint((&_param165), (&_param166), (&_param167));\n_lampSpec = _e139;\n_lampNdh = max(dot(_n, _lampHalfway), 0f);\nlet _e140 = physicalSpecular();\nif _e140 {\nlet _e141 = _n;\nlet _e142 = _toEyeLamp;\n_param168 = _lampNdh;\n_param169 = _ndl1;\n_param170 = dot(_e141, _e142);\n_param171 = _surfaceRoughness;\n_param172 = _lightSourceRadius;\n_param173 = _dist;\nlet _e143 = physicalLobe((&_param168), (&_param169), (&_param170), (&_param171), (&_param172), (&_param173));\n_local12 = _e143;\n} else {\n_param174 = _lampNdh;\n_param175 = _surfaceRoughness;\n_param176 = _lightSourceRadius;\n_param177 = _dist;\nlet _e144 = sphereLobe((&_param174), (&_param175), (&_param176), (&_param177));\n_local12 = _e144;\n}\n_lampLobe = _local12;\n_lampHighlight = ((((_lightColor * _lampLobe) * _lampSpec) * _shape) * _lightWeight);\n_lampOpen = (_lampOpen + _lampHighlight);","_lampShadowed = (_lampShadowed + ((_lampHighlight * _shaded) * _lampGlass));\n}\n_lightShade = min(_lightShade, mix(1f, _shaded, _lightWeight));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_slot = (_slot + 1i);\n}\n}\n_a = 0i;\nloop {\nif (_a < 4i) {\nif (_a >= unnamed_2.uAreaLightCount) {\nbreak;\n}\n_centre = unnamed_2.uAreaLightPos[_a];\n_right = unnamed_2.uAreaLightRight[_a];\n_up = unnamed_2.uAreaLightUp[_a];\n_halfSize = unnamed_2.uAreaLightSize[_a].xy;\n_seenCentre1 = _centre;\n_seenHalf1 = _halfSize;\nlet _e145 = _a;","_param178 = _seenCentre1;\n_param179 = _right;\n_param180 = _up;\n_param181 = _seenHalf1;\n_param182 = unnamed_2.uAreaLightSize[_e145].zw;\nlet _e146 = areaBarnDoors((&_param178), (&_param179), (&_param180), (&_param181), (&_param182));\n_seenCentre1 = _param178;\n_seenHalf1 = _param181;\nif !(_e146) {\ncontinue;\n}\n_param183 = _n;\n_param184 = _seenCentre1;","_param185 = _right;","_param186 = _up;\n_param187 = _seenHalf1;\nlet _e147 = areaSignedForm((&_param183), (&_param184), (&_param185), (&_param186), (&_param187));\n_signedForm = _e147;\n_form = mix(max(0f, _signedForm), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\nif _seesBehind {\n_local13 = mix(max(0f, -(_signedForm)), abs(_signedForm), (unnamed_2.uAreaLightTwoSided[_a][0u]));\n} else {\n_local13 = 0f;\n}\n_backForm = _local13;\nif ((_form <= 0f) && (_backForm <= 0f)) {\ncontinue;\n}\n_areaOccl = 1f;\n_areaGlass = vec3<f32>(1f, 1f, 1f);\n_areaCentreVec = (_centre - vWorldPos_1);\n_areaCentreDist = length(_areaCentreVec);","_local14 = max(dot(_n, (_areaCentreVec / vec3(_areaCentreDist))), 0f);\n} else {\n_local14 = 0f;\n}\n_areaCentreNdl = _local14;\n_areaGrazing = (1f - _areaCentreNdl);\n_areaNormalOffset = ((((0.06f + (_areaCentreDist * 0.05f)) * _areaGrazing) * _areaGrazing) + 0.02f);\n_areaShadowFrom = ((vWorldPos_1 + (_n * _areaNormalOffset)) - _centre);\n_areaLayer = (unnamed_2.uAreaShadowLayer[_a][0u]);\nif (_areaLayer >= 0i) {\nlet _e148 = _a;\nlet _e149 = _a;\n_param188 = f32(_areaLayer);\n_param189 = _areaShadowFrom;\n_param190 = (unnamed_2.uAreaShadowFar[_e148][0u]);\n_param191 = (unnamed_2.uAreaShadowNear[_e149][0u]);\n_param192 = _right;\n_param193 = _up;\n_param194 = _halfSize;\nlet _e150 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param188), (&_param189), (&_param190), (&_param191), (&_param192), (&_param193), (&_param194));\n_areaOccl = mix(1f, _e150, (unnamed_2.uAreaShadowWeight[_a][0u]));\nlet _e151 = _a;\nlet _e152 = _a;\n_param195 = f32(_areaLayer);\n_param196 = _areaShadowFrom;\n_param197 = (unnamed_2.uAreaShadowFar[_e151][0u]);\n_param198 = (unnamed_2.uAreaShadowNear[_e152][0u]);\n_param199 = _right;\n_param200 = _up;\n_param201 = _halfSize;\nlet _e153 = areaGlassTint((&_param195), (&_param196), (&_param197), (&_param198), (&_param199), (&_param200), (&_param201));\n_areaGlass = mix(vec3<f32>(1f, 1f, 1f), _e153, vec3((unnamed_2.uAreaShadowWeight[_a][0u])));\n}\n_areaLiveLayer = (unnamed_2.uLiveAreaShadowLayer[_a][0u]);\nif (_areaLiveLayer >= 0i) {\nlet _e154 = _a;\nlet _e155 = _a;\n_param202 = f32(_areaLiveLayer);","_param203 = _areaShadowFrom;\n_param204 = (unnamed_2.uLiveAreaShadowFar[_e154][0u]);\n_param205 = (unnamed_2.uLiveAreaShadowNear[_e155][0u]);","_param206 = _right;\n_param207 = _up;\n_param208 = _halfSize;\nlet _e156 = areaShadow(uPointShadows_t, uShared_shadow_s, (&_param202), (&_param203), (&_param204), (&_param205), (&_param206), (&_param207), (&_param208));\n_areaOccl = (_areaOccl * mix(1f, _e156, (unnamed_2.uLiveAreaShadowWeight[_a][0u])));\nlet _e157 = _a;\nlet _e158 = _a;\n_param209 = f32(_areaLiveLayer);\n_param210 = _areaShadowFrom;\n_param211 = (unnamed_2.uLiveAreaShadowFar[_e157][0u]);","_param212 = (unnamed_2.uLiveAreaShadowNear[_e158][0u]);\n_param213 = _right;\n_param214 = _up;\n_param215 = _halfSize;\nlet _e159 = areaGlassTint((&_param209), (&_param210), (&_param211), (&_param212), (&_param213), (&_param214), (&_param215));\n_areaGlass = (_areaGlass * mix(vec3<f32>(1f, 1f, 1f), _e159, vec3((unnamed_2.uLiveAreaShadowWeight[_a][0u]))));\n}\n_glassGlow = (_glassGlow + (((unnamed_2.uAreaLightColor[_a] * _backForm) * _areaOccl) * _areaGlass));\nif (_form <= 0f) {\ncontinue;\n}\nlet _e160 = _a;\n_param216 = _seenCentre1;\n_param217 = _right;\n_param218 = _up;\n_param219 = _seenHalf1;\n_param220 = unnamed_2.uAreaLightColor[_e160];\n_param221 = _form;\n_param222 = _areaOccl;\n_param223 = _areaGlass;\n_param224 = _n;","_param225 = _albedo;\n_param226 = _metal;\n_param227 = _specColor;\n_param228 = _surfaceRoughness;\n_param229 = _modelled;\n_param230 = _lampOpen;\n_param231 = _lampShadowed;\nareaLightAdd((&_param216), (&_param217), (&_param218), (&_param219), (&_param220), (&_param221), (&_param222), (&_param223), (&_param224), (&_param225), (&_param226), (&_param227), (&_param228), (&_param229), (&_param230), (&_param231));\n_lampOpen = _param230;\n_lampShadowed = _param231;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_a = (_a + 1i);\n}\n}\n_lampOpenFloor = max(_lampOpen, vec3<f32>(0.000001f, 0.000001f, 0.000001f));\n_lampShade = (_lampShadowed / _lampOpenFloor);","_lampShade = clamp((_lampShade - (dpdx(_lampShade) * (f32((i32(gl_FragCoord_1[0u]) & 1i)) - 0.5f))), vec3(0f), vec3(1f));\n_lit = (_lit + (_lampOpenFloor * _lampShade));\nif (_driftShare > 0f) {\nif _seesBehind {\nlet _e161 = _n;\n_param232 = vWorldPos_1;\n_param233 = -(_e161);\nlet _e162 = driftLightIrradiance((&_param232), (&_param233));\n_glassGlow = (_glassGlow + (_e162 * (_driftShare * unnamed_2.uDriftLight[3u])));\n}\n_param234 = vWorldPos_1;","_param235 = _n;\nlet _e163 = driftLightIrradiance((&_param234), (&_param235));\n_driftField = _e163;\nif _modelled {\n_param236 = (_driftField * (_driftShare * unnamed_2.uDriftLight[3u]));\nlet _e164 = modelIrradiance((&_param236));\n_local15 = _e164;\n} else {\n_local15 = (((_albedo * _driftField) * (_driftShare * unnamed_2.uDriftLight[3u])) * (1f - _metal));\n}\n_lit = (_lit + _local15);\n}\nif (_thin > 0f) {\nif (unnamed_1.uGlassTint[0u] < 0f) {\n_local16 = _albedo;\n} else {\n_local16 = unnamed_1.uGlassTint.xyz;\n}\n_through = _local16;\n_lit = (_lit + ((_through * _glassGlow) * (_thin * (1f - _metal))));\n}\n_diffuseAlone = _lit;\n_emissiveTint = select(vEmissiveColor_1, _glowBase, vec3((vEmissiveColor_1[0u] < 0f)));\n_emissiveMapped = vec3<f32>(1f, 1f, 1f);\nif (unnamed_1.uMaterialFlags[2u] != 0i) {\n_param237 = _surfaceAt;","let _e165 = emissiveTexel((&_param237));\n_emissiveMapped = (_e165 * unnamed_1.uEmissiveScale);","let _e166 = emissiveMask();\n_emissiveMapped = (_emissiveMapped * _e166);","}\nif (((fx4_[2u] + fx5_[0u]) + fx5_[3u]) > 0f) {\n_param238 = _surfaceAt[2u];\nlet _e167 = fxEmission((&_param238));\n_local17 = _e167;\n} else {\n_local17 = 1f;\n}\n_fxGlow = _local17;\n_lit = (_lit + ((((((_emissiveTint * _emissiveMapped) * unnamed_1.uEmission[0u]) * vEmissive_1) * unnamed_1.uEmission[1u]) * mix(1f, min(_lightShade, _sunShade), 0.55f)) * _fxGlow));\n_lit = (_lit + (_windowGlow * unnamed_1.uEmission[0u]));","_param239 = _surfaceAt.xy;\n_param240 = _n;\nlet _e168 = overlayGlow((&_param239), (&_param240));\n_lit = (_lit + _e168);","if (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param241 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param242 = vWorldPos_1[1u];\nlet _e169 = mediumFog((&_param241), (&_param242));\n_fog = _e169;","}\nlet _e170 = modelDiffuseAlone();\nif _e170 {\n_param243 = (_diffuseAlone * _ormOcclusion);\n_param244 = _fog;\nlet _e171 = modelDiffuseOut((&_param243), (&_param244));","_param245 = _e171;\n_param246 = 65504f;\nlet _e172 = heldLight((&_param245), (&_param246));\nlet _e173 = skinProfileCode();\noutColor = vec4<f32>(_e172.x, _e172.y, _e172.z, _e173);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","let _e174 = vWorldPos_1;\nlet _e175 = unnamed_2.uCameraPos;\n_param247 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param248 = vWorldPos_1[1u];\n_param249 = normalize((_e174 - _e175));\nlet _e176 = mediumGlow((&_param247), (&_param248), (&_param249));\n_glow = _e176;\n}\nif (unnamed_1.uFogEnabled == 2i) {\n_local18 = (_lit * (1f - _fog));\n} else {\nlet _e177 = _lit;\nlet _e178 = mediumColor();\n_local18 = (mix(_e177, _e178, vec3(_fog)) + _glow);\n}\n_param250 = _local18;\nlet _e179 = applyOutputTransform((&_param250));\n_shaded1 = _e179;\nif ((unnamed_1.uSeeThrough[0u] > 0f) || (_glassTransmission > 0f)) {\n_refractN = _shadingNormal;\nlet _e180 = (unnamed_1.uLightingEnabled == 0i);\n_phi15 = _e180;\nif _e180 {\n_phi15 = (unnamed_1.uNormalStrength > 0f);\n}\nif _phi15 {\n_param251 = _refractN;\n_param252 = _surfaceAt;\n_param253 = _frameAt;\n_param254 = _frameTangents;\nlet _e181 = normalMapped((&_param251), (&_param252), (&_param253), (&_param254));\n_refractN = _e181;\n}\n_refractV = normalize((unnamed_2.uCameraPos - vWorldPos_1));\n_snapSize = vec2<i32>(textureDimensions(uRefractScene_t, 0i));\n_screenUv = (gl_FragCoord_1.xy / vec2<f32>(_snapSize));\nlet _e182 = unnamed_2.uView;\n_seenN = (mat3x3<f32>(_e182[0].xyz, _e182[1].xyz, _e182[2].xyz) * _refractN);\n_bend = vec2<f32>(_seenN[0u], (_seenN[1u] * unnamed_1.uRefractTint[3u]));\n_bent = clamp((_screenUv + (_bend * unnamed_1.uSeeThrough[0u])), vec2<f32>(0f, 0f), vec2<f32>(1f, 1f));\n_levels = max((floor(log2(f32(max(_snapSize[0u], _snapSize[1u])))) - 2f), 0f);\n_param255 = textureSampleLevel(uRefractScene_t, uRefractScene_s, _bent, (_glassFrost * _levels)).xyz;\n_param256 = 65504f;\nlet _e183 = heldLight((&_param255), (&_param256));\n_behind = _e183;","_cosView = max(abs(dot(_refractN, _refractV)), 0.05f);\n_pathLength = ((unnamed_1.uSeeThrough[1u] * vThickness_1) / _cosView);\n_seen = (_behind * pow(unnamed_1.uRefractTint.xyz, vec3(_pathLength)));\nif (_glassTransmission > 0f) {\n_fresnel1 = (0.04f + (0.96f * pow((1f - _cosView), 5f)));\nlet _e184 = _shaded1;\nlet _e185 = _seen;\nlet _e186 = unnamed_1.uGlassTint;\nlet _e187 = _glassTransmission;\nlet _e188 = _fresnel1;\n_param257 = (((_glassGlow * unnamed_1.uGlassTint.xyz) * (_glassFrost * _glassTransmission)) * (1f - _fog));\nlet _e189 = applyOutputTransform((&_param257));\n_shaded1 = (mix(_e184, (_e185 * _e186.xyz), vec3((_e187 * (1f - _e188)))) + _e189);\n} else {\n_shaded1 = _seen;\n}\n}\n_alpha = ((unnamed_1.uOpacity * _coverage) * select(vAlpha_1, 1f, (unnamed_1.uWriteMode[2u] != 0f)));\nif (unnamed_1.uWriteMode[0u] != 0f) {\n_z = (distance(vWorldPos_1, unnamed_2.uCameraPos) / 200f);\n_falloff1 = (0.03f / (0.00001f + (((_z * _z) * _z) * _z)));","_w = (_alpha * clamp(_falloff1, 0.01f, 3000f));\nlet _e190 = ((_shaded1 * _alpha) * _w);","outColor = vec4<f32>(_e190.x, _e190.y, _e190.z, (_alpha * _w));\nreturn;\n}","_param258 = _reflectedProbe;\n_param259 = _reflectedTint;\n_param260 = _reflectedRoughness;\n_param261 = _ormOcclusion;\n_param262 = _fog;\nreflectionSurfaceOut((&_param258), (&_param259), (&_param260), (&_param261), (&_param262));","let _e191 = _shaded1;\noutColor = vec4<f32>(_e191.x, _e191.y, _e191.z, _alpha);\nreturn;\n}","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","if (unnamed_2.uNightEmissive > 0f) {\n_lit = (_lit + ((((_emissiveTint * _emissiveMapped) * unnamed_2.uNightEmissive) * vEmissive_1) * max(-(_sunDot), 0f)));","}\nif (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param180 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param181 = vWorldPos_1[1u];\nlet _e123 = mediumFog((&_param180), (&_param181));\n_fog = _e123;\n}\nlet _e124 = modelDiffuseAlone();\nif _e124 {\n_param182 = (_diffuseAlone * _ormOcclusion);\n_param183 = _fog;","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","}\nif (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param228 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param229 = vWorldPos_1[1u];\nlet _e160 = mediumFog((&_param228), (&_param229));\n_fog = _e160;\n}\nlet _e161 = modelDiffuseAlone();\nif _e161 {\n_param230 = (_diffuseAlone * _ormOcclusion);\n_param231 = _fog;\nlet _e162 = modelDiffuseOut((&_param230), (&_param231));\n_param232 = _e162;\n_param233 = 65504f;\nlet _e163 = heldLight((&_param232), (&_param233));\nlet _e164 = skinProfileCode();\noutColor = vec4<f32>(_e163.x, _e163.y, _e163.z, _e164);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uPeeledShadowEnabled: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","}\nif (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param182 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param183 = vWorldPos_1[1u];\nlet _e125 = mediumFog((&_param182), (&_param183));\n_fog = _e125;","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uPeeledShadowEnabled: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","}\nif (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param230 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param231 = vWorldPos_1[1u];\nlet _e162 = mediumFog((&_param230), (&_param231));","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","}\nif (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param191 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param192 = vWorldPos_1[1u];\nlet _e130 = mediumFog((&_param191), (&_param192));\n_fog = _e130;\n}\nlet _e131 = modelDiffuseAlone();\nif _e131 {\n_param193 = (_diffuseAlone * _ormOcclusion);\n_param194 = _fog;\nlet _e132 = modelDiffuseOut((&_param193), (&_param194));\n_param195 = _e132;\n_param196 = 65504f;\nlet _e133 = heldLight((&_param195), (&_param196));\nlet _e134 = skinProfileCode();\noutColor = vec4<f32>(_e133.x, _e133.y, _e133.z, _e134);\nreturn;\n}\n_glow = vec3<f32>(0f, 0f, 0f);\nif (unnamed_1.uFogEnabled == 1i) {","struct Uniforms {\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","}\nif (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param239 = distance(vWorldPos_1, unnamed_2.uCameraPos);","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uPeeledShadowEnabled: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","}\nif (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param193 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param194 = vWorldPos_1[1u];\nlet _e132 = mediumFog((&_param193), (&_param194));\n_fog = _e132;\n}\nlet _e133 = modelDiffuseAlone();\nif _e133 {\n_param195 = (_diffuseAlone * _ormOcclusion);\n_param196 = _fog;\nlet _e134 = modelDiffuseOut((&_param195), (&_param196));\n_param197 = _e134;\n_param198 = 65504f;\nlet _e135 = heldLight((&_param197), (&_param198));\nlet _e136 = skinProfileCode();","struct Uniforms {\n    uShadowStrength: f32,\n    uShadowMapSize: f32,\n    uShadowDepthSpan: f32,\n    uShadowMaxDistance: f32,\n    uPeeledShadowEnabled: i32,\n    uShadowMaxSlope: f32,\n    uShadowFilterTaps: i32,\n    uDirectionalDir: vec3<f32>,\n    uDirectionalColor: vec3<f32>,\n    uAmbient: vec3<f32>,\n    uAmbientGround: vec3<f32>,\n    uFogColor: vec3<f32>,\n    uFogMedium: vec4<f32>,\n    uFogRange: vec4<f32>,\n    uUnderwaterColor: vec3<f32>,\n    uUnderwaterFactor: f32,\n    uFogLayer2_: vec4<f32>,\n    uFogGlow: vec4<f32>,\n    uFogGlowDir: vec4<f32>,\n    uCameraPos: vec3<f32>,\n    uClipPlane: vec4<f32>,\n    uSurfaceScene: vec4<f32>,\n    uNightEmissive: f32,\n    uEnvironmentEnabled: f32,\n    uEnvironmentMaxLod: f32,\n    uEnvironmentEdge: f32,\n    uProbeVisibilityEnabled: f32,\n    uEnvironmentIrradianceLevel: f32,\n    uProbeGridOrigin: vec3<f32>,\n    uProbeGridInvSpacing: vec3<f32>,\n    uProbeGridCounts: vec3<f32>,\n    uProbeGridAmbient: f32,\n    uProbeGridSets: vec3<f32>,\n    uHighlightMin: vec4<f32>,\n    uHighlightMax: vec4<f32>,\n    uView: mat4x4<f32>,\n    uClusterFrustum: vec4<f32>,\n    uClustered: i32,\n    uLightCount: i32,\n    uLightFalloff: i32,\n    uLightPos: array<vec3<f32>, 16>,\n    uLightColor: array<vec3<f32>, 16>,\n    uLightRadius: array<vec4<f32>, 16>,\n    uLightSourceRadius: array<vec4<f32>, 16>,\n    uLightWeight: array<vec4<f32>, 16>,\n    uLightDir: array<vec3<f32>, 16>,\n    uLightCone: array<vec4<f32>, 16>,\n    uLightIesProfile: array<vec4<f32>, 16>,\n    uLightIesAxis: array<vec4<f32>, 16>,\n    uLightCookie: array<vec4<f32>, 16>,\n    uFixtureShape: vec3<f32>,\n    uAreaLightCount: i32,\n    uAreaLightPos: array<vec3<f32>, 4>,\n    uAreaLightColor: array<vec3<f32>, 4>,\n    uAreaLightRight: array<vec3<f32>, 4>,\n    uAreaLightUp: array<vec3<f32>, 4>,\n    uAreaLightSize: array<vec4<f32>, 4>,\n    uAreaLightTwoSided: array<vec4<f32>, 4>,\n    uPointShadowLayer: array<vec4<i32>, 16>,\n    uPointShadowProjection: array<vec4<f32>, 16>,\n    uPointShadowNear: array<vec4<f32>, 16>,\n    uPointShadowSize: array<vec4<f32>, 16>,\n    uPointShadowWeight: array<vec4<f32>, 16>,\n    uLivePointShadowLayer: array<vec4<i32>, 16>,\n    uLivePointShadowProjection: array<vec4<f32>, 16>,\n    uLivePointShadowNear: array<vec4<f32>, 16>,\n    uLivePointShadowSize: array<vec4<f32>, 16>,\n    uLivePointShadowWeight: array<vec4<f32>, 16>,\n    uAreaShadowLayer: array<vec4<i32>, 4>,\n    uAreaShadowFar: array<vec4<f32>, 4>,\n    uAreaShadowNear: array<vec4<f32>, 4>,\n    uAreaShadowWeight: array<vec4<f32>, 4>,\n    uLiveAreaShadowLayer: array<vec4<i32>, 4>,\n    uLiveAreaShadowFar: array<vec4<f32>, 4>,\n    uLiveAreaShadowNear: array<vec4<f32>, 4>,\n    uLiveAreaShadowWeight: array<vec4<f32>, 4>,\n    uMovingLightViewProj: mat4x4<f32>,\n    uMovingShadowDepthSpan: f32,\n    uDriftLight: vec4<f32>,\n    uDriftLightOrigin: vec4<f32>,\n}","}\nif (unnamed_2.uHighlightMax[3u] > 0f) {\n_inside = (step(unnamed_2.uHighlightMin.xyz, vWorldPos_1) * step(vWorldPos_1, unnamed_2.uHighlightMax.xyz));\n_lit = (_lit + ((((_albedo * unnamed_2.uHighlightMax[3u]) * _inside[0u]) * _inside[1u]) * _inside[2u]));\n}\n}\n_lit = (_lit * _ormOcclusion);\n_fog = 0f;\nif (unnamed_1.uFogEnabled != 0i) {\n_waterTransmission = (vec3<f32>(0.42f, 0.42f, 0.42f) + (unnamed_2.uUnderwaterColor * 2f));\n_lit = mix(_lit, (_lit * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_diffuseAlone = mix(_diffuseAlone, (_diffuseAlone * _waterTransmission), vec3((unnamed_2.uUnderwaterFactor * 0.55f)));\n_param241 = distance(vWorldPos_1, unnamed_2.uCameraPos);\n_param242 = vWorldPos_1[1u];\nlet _e169 = mediumFog((&_param241), (&_param242));\n_fog = _e169;","struct ViewUniforms {\n    uViewProj: mat4x4<f32>,\n    uLightViewProj: mat4x4<f32>,\n    uSceneTime: f32,\n    uWindDirection: vec2<f32>,\n    uWindSpeed: f32,\n    uWindGust: f32,\n    uWindTime: f32,\n    uWindSpatialPhase: vec2<f32>,\n}","struct Uniforms {\n    uHasTangents: i32,\n    uUvScale: vec2<f32>,\n    uUvOffset: vec2<f32>,\n    uModel: mat4x4<f32>,\n    uTint: vec3<f32>,\n}","struct gl_PerVertex {\n    @builtin(position) gl_Position: vec4<f32>,\n    gl_PointSize: f32,\n}","struct VertexOutput {\n    @location(2) member: vec3<f32>,\n    @location(0) member_1: vec3<f32>,\n    @location(5) member_2: vec4<f32>,\n    @location(1) member_3: vec3<f32>,\n    @location(3) member_4: f32,\n    @location(4) member_5: f32,\n    @location(6) member_6: vec3<f32>,\n    @location(7) member_7: vec3<f32>,\n    @location(8) member_8: f32,\n    @location(9) member_9: f32,\n    @location(10) member_10: f32,\n    @location(11) member_11: vec4<f32>,\n    @location(12) member_12: f32,\n    @location(13) member_13: f32,\n    @location(14) member_14: f32,\n    @location(15) @interpolate(flat) member_15: i32,\n    @builtin(position) gl_Position: vec4<f32>,\n}","@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);","fn channelBend(_worldPos: ptr<function, vec3<f32>>, _sway: ptr<function, f32>) -> vec3<f32> {\nvar _phase: f32;\nvar _bend: f32;\nif ((*_sway) <= 0f) {\nreturn (*_worldPos);\n}\n_phase = (dot((*_worldPos).xz, unnamed.uWindSpatialPhase) + unnamed.uWindTime);\n_bend = (((unnamed.uWindSpeed + unnamed.uWindGust) * sin(_phase)) * (*_sway));\nreturn vec3<f32>(((*_worldPos)[0u] + (unnamed.uWindDirection[0u] * _bend)), (*_worldPos)[1u], ((*_worldPos)[2u] + (unnamed.uWindDirection[1u] * _bend)));\n}","fn main_1() {\nvar _basePosition: vec3<f32>;","var _local: vec4<f32>;\nvar _localNormal: vec3<f32>;","var _localTangent: vec3<f32>;\nvar _model: mat4x4<f32>;","var _tint: vec3<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _worldNormal: vec3<f32>;\nvar _worldTangent: vec3<f32>;\n_basePosition = aPosition_1;","let _e = _basePosition;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_localNormal = aNormal_1;\n_localTangent = aTangent_1.xyz;\n_model = unnamed_1.uModel;\n_tint = unnamed_1.uTint;\n_world = (_model * _local);\n_param = _world.xyz;\n_param1 = aChannel_1[0u];\nlet _e1 = channelBend((&_param), (&_param1));\n_bent = _e1;\nlet _e2 = _bent;\n_world = vec4<f32>(_e2.x, _e2.y, _e2.z, _world[3u]);\nlet _e3 = _model;\n_worldNormal = (mat3x3<f32>(_e3[0].xyz, _e3[1].xyz, _e3[2].xyz) * _localNormal);\nlet _e4 = _model;\n_worldTangent = (mat3x3<f32>(_e4[0].xyz, _e4[1].xyz, _e4[2].xyz) * _localTangent);\nvWorldPos = _world.xyz;\nvNormal = _worldNormal;\nvLightPos = (unnamed.uLightViewProj * _world);\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e5 = ((aUv_1.xy * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e5.x, _e5.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e6 = _worldTangent;\nvTangent = vec4<f32>(_e6.x, _e6.y, _e6.z, aTangent_1[3u]);\nvSkyDirect = aChannel_1[1u];\nvAlpha = aChannel_1[2u];\nvThickness = aChannel_1[3u];\nvHasTangents = unnamed_1.uHasTangents;","unnamed_2.gl_Position = (unnamed.uViewProj * _world);\nreturn;\n}","@vertex \nfn main(@location(0) aPosition: vec3<f32>, @location(1) aNormal: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(13) aChannel: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32, @location(8) aGrain: f32, @location(9) aRelief: f32) -> VertexOutput {\naPosition_1 = aPosition;\naNormal_1 = aNormal;\naTangent_1 = aTangent;\naChannel_1 = aChannel;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\naGrain_1 = aGrain;\naRelief_1 = aRelief;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}","@id(0) override SKIN_EIGHT: bool = false;\n@id(1) override CLOTH_BOUND: bool = false;","@group(0) @binding(16) \nvar uJointPalette_t: texture_2d<f32>;\nvar<private> aJoints_1: vec4<f32>;\nvar<private> aWeights_1: vec4<f32>;\nvar<private> aJoints2_1: vec4<f32>;\nvar<private> aWeights2_1: vec4<f32>;\n@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\n@group(0) @binding(18) \nvar uClothBinding_t: texture_2d<f32>;\n@group(0) @binding(20) \nvar uClothParticles_t: texture_2d<f32>;\n@group(0) @binding(22) \nvar uClothRest_t: texture_2d<f32>;\nvar<private> gl_VertexIndex_1: i32;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uJointPalette_s: sampler;\n@group(0) @binding(19) \nvar uClothBinding_s: sampler;\n@group(0) @binding(21) \nvar uClothParticles_s: sampler;\n@group(0) @binding(23) \nvar uClothRest_s: sampler;","fn clothFrame(_a: ptr<function, vec3<f32>>, _b: ptr<function, vec3<f32>>, _c: ptr<function, vec3<f32>>) -> mat3x3<f32> {\nvar _edge: vec3<f32>;\nvar _n: vec3<f32>;\nvar _t: vec3<f32>;\n_edge = ((*_b) - (*_a));","_n = normalize(cross(_edge, ((*_c) - (*_a))));\n_t = normalize(_edge);\nlet _e = _t;\nlet _e1 = cross(_n, _t);\nlet _e2 = _n;\nreturn mat3x3<f32>(vec3<f32>(_e.x, _e.y, _e.z), vec3<f32>(_e1.x, _e1.y, _e1.z), vec3<f32>(_e2.x, _e2.y, _e2.z));\n}","fn clothTexel(_i: ptr<function, i32>, _width: ptr<function, i32>) -> vec2<i32> {\nlet _e = (*_i);\nlet _e1 = (*_width);\nreturn vec2<i32>((_e - (i32(floor((f32(_e) / f32(_e1)))) * _e1)), ((*_i) / (*_width)));\n}","fn clothPlace(_position: ptr<function, vec3<f32>>, _turn: ptr<function, mat3x3<f32>>) -> f32 {\nvar _bindingWidth: i32;\nvar _particleWidth: i32;\nvar _restWidth: i32;\nvar _indices: vec4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _at: vec4<f32>;\nvar _param2: i32;\nvar _param3: i32;\nvar _a: i32;\nvar _b: i32;\nvar _c: i32;\nvar _pa: vec3<f32>;\nvar _param4: i32;\nvar _param5: i32;\nvar _pb: vec3<f32>;\nvar _param6: i32;\nvar _param7: i32;\nvar _pc: vec3<f32>;\nvar _param8: i32;\nvar _param9: i32;\nvar _now: mat3x3<f32>;\nvar _param10: vec3<f32>;\nvar _param11: vec3<f32>;\nvar _param12: vec3<f32>;\nvar _rest: mat3x3<f32>;\nvar _param13: i32;\nvar _param14: i32;","var _param15: i32;\nvar _param16: i32;\nvar _param17: i32;\nvar _param18: i32;\nvar _param19: vec3<f32>;\nvar _param20: vec3<f32>;\nvar _param21: vec3<f32>;","_bindingWidth = vec2<i32>(textureDimensions(uClothBinding_t, 0i)).x;\n_particleWidth = vec2<i32>(textureDimensions(uClothParticles_t, 0i)).x;\n_restWidth = vec2<i32>(textureDimensions(uClothRest_t, 0i)).x;\n_param = (gl_VertexIndex_1 * 2i);\n_param1 = _bindingWidth;\nlet _e = clothTexel((&_param), (&_param1));\n_indices = textureLoad(uClothBinding_t, _e, 0i);\n_param2 = ((gl_VertexIndex_1 * 2i) + 1i);\n_param3 = _bindingWidth;\nlet _e1 = clothTexel((&_param2), (&_param3));\n_at = textureLoad(uClothBinding_t, _e1, 0i);\n_a = i32(_indices[0u]);\n_b = i32(_indices[1u]);\n_c = i32(_indices[2u]);\n_param4 = _a;\n_param5 = _particleWidth;\nlet _e2 = clothTexel((&_param4), (&_param5));\n_pa = textureLoad(uClothParticles_t, _e2, 0i).xyz;\nif ((_a == _b) && (_b == _c)) {\n(*_position) = _pa;\n(*_turn) = mat3x3<f32>(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3<f32>(0f, 0f, 1f));\nreturn _indices[3u];\n}\n_param6 = _b;\n_param7 = _particleWidth;\nlet _e3 = clothTexel((&_param6), (&_param7));\n_pb = textureLoad(uClothParticles_t, _e3, 0i).xyz;\n_param8 = _c;\n_param9 = _particleWidth;\nlet _e4 = clothTexel((&_param8), (&_param9));","_pc = textureLoad(uClothParticles_t, _e4, 0i).xyz;\n_param10 = _pa;","_param11 = _pb;\n_param12 = _pc;","let _e5 = clothFrame((&_param10), (&_param11), (&_param12));\n_now = _e5;\n_param13 = _a;\n_param14 = _restWidth;\nlet _e6 = clothTexel((&_param13), (&_param14));\nlet _e7 = textureLoad(uClothRest_t, _e6, 0i);\n_param15 = _b;\n_param16 = _restWidth;\nlet _e8 = clothTexel((&_param15), (&_param16));\nlet _e9 = textureLoad(uClothRest_t, _e8, 0i);\n_param17 = _c;\n_param18 = _restWidth;\nlet _e10 = clothTexel((&_param17), (&_param18));\nlet _e11 = textureLoad(uClothRest_t, _e10, 0i);\n_param19 = _e7.xyz;\n_param20 = _e9.xyz;\n_param21 = _e11.xyz;\nlet _e12 = clothFrame((&_param19), (&_param20), (&_param21));\n_rest = _e12;\n(*_position) = ((((_pa * ((1f - _at[0u]) - _at[1u])) + (_pb * _at[0u])) + (_pc * _at[1u])) + (_now[2] * _at[2u]));\n(*_turn) = (_now * transpose(_rest));\nreturn _indices[3u];\n}","fn jointMatrix(_index: ptr<function, i32>) -> mat4x4<f32> {\nvar _x: i32;\n_x = ((*_index) * 4i);\nlet _e = textureLoad(uJointPalette_t, vec2<i32>(_x, 0i), 0i);\nlet _e1 = textureLoad(uJointPalette_t, vec2<i32>((_x + 1i), 0i), 0i);\nlet _e2 = textureLoad(uJointPalette_t, vec2<i32>((_x + 2i), 0i), 0i);\nlet _e3 = textureLoad(uJointPalette_t, vec2<i32>((_x + 3i), 0i), 0i);\nreturn mat4x4<f32>(vec4<f32>(_e.x, _e.y, _e.z, _e.w), vec4<f32>(_e1.x, _e1.y, _e1.z, _e1.w), vec4<f32>(_e2.x, _e2.y, _e2.z, _e2.w), vec4<f32>(_e3.x, _e3.y, _e3.z, _e3.w));\n}","fn skinMatrix() -> mat4x4<f32> {\nvar _m: mat4x4<f32>;\nvar _param: i32;\nvar _param1: i32;\nvar _param2: i32;\nvar _param3: i32;","var _param4: i32;\nvar _param5: i32;\nvar _param6: i32;\nvar _param7: i32;","_param = i32(aJoints_1[0u]);\nlet _e = jointMatrix((&_param));\nlet _e1 = (_e * aWeights_1[0u]);\n_param1 = i32(aJoints_1[1u]);\nlet _e2 = jointMatrix((&_param1));\nlet _e3 = (_e2 * aWeights_1[1u]);\nlet _e4 = mat4x4<f32>((_e1[0] + _e3[0]), (_e1[1] + _e3[1]), (_e1[2] + _e3[2]), (_e1[3] + _e3[3]));","_param2 = i32(aJoints_1[2u]);\nlet _e5 = jointMatrix((&_param2));\nlet _e6 = (_e5 * aWeights_1[2u]);\nlet _e7 = mat4x4<f32>((_e4[0] + _e6[0]), (_e4[1] + _e6[1]), (_e4[2] + _e6[2]), (_e4[3] + _e6[3]));\n_param3 = i32(aJoints_1[3u]);\nlet _e8 = jointMatrix((&_param3));\nlet _e9 = (_e8 * aWeights_1[3u]);\n_m = mat4x4<f32>((_e7[0] + _e9[0]), (_e7[1] + _e9[1]), (_e7[2] + _e9[2]), (_e7[3] + _e9[3]));","if SKIN_EIGHT {","_param4 = i32(aJoints2_1[0u]);\nlet _e10 = jointMatrix((&_param4));","let _e11 = (_e10 * aWeights2_1[0u]);\n_param5 = i32(aJoints2_1[1u]);\nlet _e12 = jointMatrix((&_param5));\nlet _e13 = (_e12 * aWeights2_1[1u]);\nlet _e14 = mat4x4<f32>((_e11[0] + _e13[0]), (_e11[1] + _e13[1]), (_e11[2] + _e13[2]), (_e11[3] + _e13[3]));\n_param6 = i32(aJoints2_1[2u]);\nlet _e15 = jointMatrix((&_param6));\nlet _e16 = (_e15 * aWeights2_1[2u]);\nlet _e17 = mat4x4<f32>((_e14[0] + _e16[0]), (_e14[1] + _e16[1]), (_e14[2] + _e16[2]), (_e14[3] + _e16[3]));\n_param7 = i32(aJoints2_1[3u]);\nlet _e18 = jointMatrix((&_param7));\nlet _e19 = (_e18 * aWeights2_1[3u]);\nlet _e20 = mat4x4<f32>((_e17[0] + _e19[0]), (_e17[1] + _e19[1]), (_e17[2] + _e19[2]), (_e17[3] + _e19[3]));\nlet _e21 = _m;\n_m = mat4x4<f32>((_e21[0] + _e20[0]), (_e21[1] + _e20[1]), (_e21[2] + _e20[2]), (_e21[3] + _e20[3]));","return _m;\n}","var _skin: mat4x4<f32>;\nvar _local: vec4<f32>;\nvar _localNormal: vec3<f32>;","var _tint: vec3<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _worldNormal: vec3<f32>;\nvar _worldTangent: vec3<f32>;","var _follow: f32;\nvar _clothPosition: vec3<f32>;\nvar _turn: mat3x3<f32>;","var _param2: vec3<f32>;\nvar _param3: mat3x3<f32>;","_basePosition = aPosition_1;","let _e = skinMatrix();\n_skin = _e;\nlet _e1 = _basePosition;\n_local = (_skin * vec4<f32>(_e1.x, _e1.y, _e1.z, 1f));\nlet _e2 = _skin;","_localNormal = (mat3x3<f32>(_e2[0].xyz, _e2[1].xyz, _e2[2].xyz) * aNormal_1);\nlet _e3 = _skin;\n_localTangent = (mat3x3<f32>(_e3[0].xyz, _e3[1].xyz, _e3[2].xyz) * aTangent_1.xyz);\n_model = unnamed_1.uModel;\n_tint = unnamed_1.uTint;\n_world = (_model * _local);\n_param = _world.xyz;\n_param1 = aChannel_1[0u];\nlet _e4 = channelBend((&_param), (&_param1));\n_bent = _e4;\nlet _e5 = _bent;\n_world = vec4<f32>(_e5.x, _e5.y, _e5.z, _world[3u]);\nlet _e6 = _model;","_worldNormal = (mat3x3<f32>(_e6[0].xyz, _e6[1].xyz, _e6[2].xyz) * _localNormal);\nlet _e7 = _model;\n_worldTangent = (mat3x3<f32>(_e7[0].xyz, _e7[1].xyz, _e7[2].xyz) * _localTangent);","if CLOTH_BOUND {","let _e8 = clothPlace((&_param2), (&_param3));\n_clothPosition = _param2;\n_turn = _param3;\n_follow = _e8;\nlet _e9 = mix(_world.xyz, _clothPosition, vec3(_follow));","_world = vec4<f32>(_e9.x, _e9.y, _e9.z, _world[3u]);\n_worldNormal = normalize(mix(_worldNormal, (_turn * aNormal_1), vec3(_follow)));\n_worldTangent = mix(_worldTangent, (_turn * aTangent_1.xyz), vec3(_follow));","vWorldPos = _world.xyz;\nvNormal = _worldNormal;\nvLightPos = (unnamed.uLightViewProj * _world);\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e10 = ((aUv_1.xy * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e10.x, _e10.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e11 = _worldTangent;\nvTangent = vec4<f32>(_e11.x, _e11.y, _e11.z, aTangent_1[3u]);\nvSkyDirect = aChannel_1[1u];\nvAlpha = aChannel_1[2u];\nvThickness = aChannel_1[3u];\nvHasTangents = unnamed_1.uHasTangents;","@vertex \nfn main(@location(11) aJoints: vec4<f32>, @location(12) aWeights: vec4<f32>, @location(14) aJoints2_: vec4<f32>, @location(15) aWeights2_: vec4<f32>, @builtin(vertex_index) gl_VertexIndex: u32, @location(0) aPosition: vec3<f32>, @location(1) aNormal: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(13) aChannel: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32, @location(8) aGrain: f32, @location(9) aRelief: f32) -> VertexOutput {","aJoints_1 = aJoints;\naWeights_1 = aWeights;\naJoints2_1 = aJoints2_;","aWeights2_1 = aWeights2_;\ngl_VertexIndex_1 = i32(gl_VertexIndex);\naPosition_1 = aPosition;\naNormal_1 = aNormal;\naTangent_1 = aTangent;\naChannel_1 = aChannel;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\naGrain_1 = aGrain;\naRelief_1 = aRelief;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}","struct Uniforms {\n    uHasTangents: i32,\n    uUvScale: vec2<f32>,\n    uUvOffset: vec2<f32>,\n    uModel: mat4x4<f32>,\n    uTint: vec3<f32>,\n    uMorphWeights: array<vec4<f32>, 8>,\n    uMorphTargetCount: i32,\n    uMorphTextureWidth: i32,\n}","@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nvar<private> gl_VertexIndex_1: i32;\n@group(0) @binding(16) \nvar uMorphDeltas_t: texture_2d<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uMorphDeltas_s: sampler;","fn morphOffset() -> vec3<f32> {\nvar _offset: vec3<f32>;\nvar _t: i32;\nvar _texel: i32;\nvar _at: vec2<i32>;\n_offset = vec3<f32>(0f, 0f, 0f);\n_t = 0i;\nloop {\nif (_t < 8i) {\nif (_t >= unnamed_1.uMorphTargetCount) {\nbreak;\n}\n_texel = ((gl_VertexIndex_1 * unnamed_1.uMorphTargetCount) + _t);\nlet _e = _texel;\nlet _e1 = unnamed_1.uMorphTextureWidth;\n_at = vec2<i32>((_e - (i32(floor((f32(_e) / f32(_e1)))) * _e1)), (_texel / unnamed_1.uMorphTextureWidth));\n_offset = (_offset + (textureLoad(uMorphDeltas_t, _at, 0i).xyz * (unnamed_1.uMorphWeights[_t][0u])));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_t = (_t + 1i);\n}\n}\nreturn _offset;\n}","var _tint: vec3<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _worldNormal: vec3<f32>;\nvar _worldTangent: vec3<f32>;\nlet _e = aPosition_1;\nlet _e1 = morphOffset();\n_basePosition = (_e + _e1);\nlet _e2 = _basePosition;\n_local = vec4<f32>(_e2.x, _e2.y, _e2.z, 1f);\n_localNormal = aNormal_1;\n_localTangent = aTangent_1.xyz;\n_model = unnamed_1.uModel;\n_tint = unnamed_1.uTint;\n_world = (_model * _local);\n_param = _world.xyz;\n_param1 = aChannel_1[0u];\nlet _e3 = channelBend((&_param), (&_param1));\n_bent = _e3;\nlet _e4 = _bent;\n_world = vec4<f32>(_e4.x, _e4.y, _e4.z, _world[3u]);\nlet _e5 = _model;\n_worldNormal = (mat3x3<f32>(_e5[0].xyz, _e5[1].xyz, _e5[2].xyz) * _localNormal);","let _e6 = _model;","_worldTangent = (mat3x3<f32>(_e6[0].xyz, _e6[1].xyz, _e6[2].xyz) * _localTangent);\nvWorldPos = _world.xyz;\nvNormal = _worldNormal;\nvLightPos = (unnamed.uLightViewProj * _world);\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e7 = ((aUv_1.xy * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e7.x, _e7.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e8 = _worldTangent;\nvTangent = vec4<f32>(_e8.x, _e8.y, _e8.z, aTangent_1[3u]);\nvSkyDirect = aChannel_1[1u];\nvAlpha = aChannel_1[2u];\nvThickness = aChannel_1[3u];\nvHasTangents = unnamed_1.uHasTangents;","@vertex \nfn main(@builtin(vertex_index) gl_VertexIndex: u32, @location(0) aPosition: vec3<f32>, @location(1) aNormal: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(13) aChannel: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32, @location(8) aGrain: f32, @location(9) aRelief: f32) -> VertexOutput {\ngl_VertexIndex_1 = i32(gl_VertexIndex);\naPosition_1 = aPosition;\naNormal_1 = aNormal;\naTangent_1 = aTangent;\naChannel_1 = aChannel;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\naGrain_1 = aGrain;\naRelief_1 = aRelief;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}","@group(0) @binding(16) \nvar uJointPalette_t: texture_2d<f32>;\nvar<private> aJoints_1: vec4<f32>;\nvar<private> aWeights_1: vec4<f32>;\nvar<private> aJoints2_1: vec4<f32>;\nvar<private> aWeights2_1: vec4<f32>;\n@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nvar<private> gl_VertexIndex_1: i32;\n@group(0) @binding(18) \nvar uMorphDeltas_t: texture_2d<f32>;\n@group(0) @binding(20) \nvar uClothBinding_t: texture_2d<f32>;\n@group(0) @binding(22) \nvar uClothParticles_t: texture_2d<f32>;\n@group(0) @binding(24) \nvar uClothRest_t: texture_2d<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\nvar<private> aChannel_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uJointPalette_s: sampler;\n@group(0) @binding(19) \nvar uMorphDeltas_s: sampler;\n@group(0) @binding(21) \nvar uClothBinding_s: sampler;\n@group(0) @binding(23) \nvar uClothParticles_s: sampler;\n@group(0) @binding(25) \nvar uClothRest_s: sampler;","let _e = aPosition_1;\nlet _e1 = morphOffset();\n_basePosition = (_e + _e1);\nlet _e2 = skinMatrix();\n_skin = _e2;\nlet _e3 = _basePosition;\n_local = (_skin * vec4<f32>(_e3.x, _e3.y, _e3.z, 1f));\nlet _e4 = _skin;\n_localNormal = (mat3x3<f32>(_e4[0].xyz, _e4[1].xyz, _e4[2].xyz) * aNormal_1);\nlet _e5 = _skin;\n_localTangent = (mat3x3<f32>(_e5[0].xyz, _e5[1].xyz, _e5[2].xyz) * aTangent_1.xyz);\n_model = unnamed_1.uModel;\n_tint = unnamed_1.uTint;\n_world = (_model * _local);\n_param = _world.xyz;\n_param1 = aChannel_1[0u];\nlet _e6 = channelBend((&_param), (&_param1));\n_bent = _e6;\nlet _e7 = _bent;\n_world = vec4<f32>(_e7.x, _e7.y, _e7.z, _world[3u]);\nlet _e8 = _model;\n_worldNormal = (mat3x3<f32>(_e8[0].xyz, _e8[1].xyz, _e8[2].xyz) * _localNormal);\nlet _e9 = _model;\n_worldTangent = (mat3x3<f32>(_e9[0].xyz, _e9[1].xyz, _e9[2].xyz) * _localTangent);","let _e10 = clothPlace((&_param2), (&_param3));\n_clothPosition = _param2;\n_turn = _param3;\n_follow = _e10;\nlet _e11 = mix(_world.xyz, _clothPosition, vec3(_follow));\n_world = vec4<f32>(_e11.x, _e11.y, _e11.z, _world[3u]);\n_worldNormal = normalize(mix(_worldNormal, (_turn * aNormal_1), vec3(_follow)));\n_worldTangent = mix(_worldTangent, (_turn * aTangent_1.xyz), vec3(_follow));","vWorldPos = _world.xyz;\nvNormal = _worldNormal;\nvLightPos = (unnamed.uLightViewProj * _world);\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e12 = ((aUv_1.xy * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e12.x, _e12.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e13 = _worldTangent;\nvTangent = vec4<f32>(_e13.x, _e13.y, _e13.z, aTangent_1[3u]);\nvSkyDirect = aChannel_1[1u];\nvAlpha = aChannel_1[2u];\nvThickness = aChannel_1[3u];\nvHasTangents = unnamed_1.uHasTangents;","struct ViewUniforms {\n    uViewProj: mat4x4<f32>,\n    uLightViewProj: mat4x4<f32>,\n    uSceneTime: f32,\n}","struct Uniforms {\n    uHasTangents: i32,\n    uUvScale: vec2<f32>,\n    uUvOffset: vec2<f32>,\n}","@id(0) override LIGHTMAP_REGIONS: bool = false;","var<private> aPosition_1: vec3<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\nvar<private> aInstanceModel0_1: vec4<f32>;\nvar<private> aInstanceModel1_1: vec4<f32>;\nvar<private> aInstanceModel2_1: vec4<f32>;\nvar<private> aInstanceModel3_1: vec4<f32>;\nvar<private> aInstanceTint_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\n@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> aGrain_1: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);","var _instanceCell: vec4<f32>;\nvar _tint: vec3<f32>;\nvar _world: vec4<f32>;\nvar _bent: vec3<f32>;\nvar _worldNormal: vec3<f32>;\nvar _worldTangent: vec3<f32>;","var _steps: f32;\nvar _offsetU: f32;","let _e = _basePosition;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_localNormal = aNormal_1;\n_localTangent = aTangent_1.xyz;\nlet _e1 = aInstanceModel0_1;\nlet _e2 = aInstanceModel1_1;","let _e3 = aInstanceModel2_1;\nlet _e4 = aInstanceModel3_1;","_model = mat4x4<f32>(vec4<f32>(_e1.x, _e1.y, _e1.z, _e1.w), vec4<f32>(_e2.x, _e2.y, _e2.z, _e2.w), vec4<f32>(_e3.x, _e3.y, _e3.z, _e3.w), vec4<f32>(_e4.x, _e4.y, _e4.z, _e4.w));\n_instanceCell = vec4<f32>((_model[0][3u]), (_model[1][3u]), (_model[2][3u]), (_model[3][3u]));\n_model[0][3u] = 0f;\n_model[1][3u] = 0f;\n_model[2][3u] = 0f;\n_model[3][3u] = 1f;\n_tint = aInstanceTint_1.xyz;","if LIGHTMAP_REGIONS {","_tint = vec3<f32>(1f, 1f, 1f);","_world = (_model * _local);\n_bent = _world.xyz;\nlet _e5 = _bent;\n_world = vec4<f32>(_e5.x, _e5.y, _e5.z, _world[3u]);\nlet _e6 = _model;","_worldNormal = (mat3x3<f32>(_e6[0].xyz, _e6[1].xyz, _e6[2].xyz) * _localNormal);\nlet _e7 = _model;\n_worldTangent = (mat3x3<f32>(_e7[0].xyz, _e7[1].xyz, _e7[2].xyz) * _localTangent);\nvWorldPos = _world.xyz;\nvNormal = _worldNormal;\nvLightPos = (unnamed.uLightViewProj * _world);\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e8 = ((((aUv_1.xy * _instanceCell.xy) + _instanceCell.zw) * unnamed_1.uUvScale) + unnamed_1.uUvOffset);","vUv = vec3<f32>(_e8.x, _e8.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e9 = _worldTangent;\nvTangent = vec4<f32>(_e9.x, _e9.y, _e9.z, aTangent_1[3u]);","vSkyDirect = 1f;","vAlpha = aInstanceTint_1[3u];\nvThickness = 1f;","_steps = floor((aInstanceTint_1[2u] * 0.5f));","_offsetU = (aInstanceTint_1[2u] - (2f * _steps));\nvGrain = (-1f - (((-1f - aGrain_1) * aInstanceTint_1[0u]) + _offsetU));","vRelief = (-1f - (((-1f - aRelief_1) * aInstanceTint_1[1u]) + aInstanceTint_1[3u]));\nvAlpha = (1f - (_steps / 64f));","vHasTangents = unnamed_1.uHasTangents;","@vertex \nfn main(@location(0) aPosition: vec3<f32>, @location(1) aNormal: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(11) aInstanceModel0_: vec4<f32>, @location(12) aInstanceModel1_: vec4<f32>, @location(13) aInstanceModel2_: vec4<f32>, @location(14) aInstanceModel3_: vec4<f32>, @location(15) aInstanceTint: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32, @location(8) aGrain: f32, @location(9) aRelief: f32) -> VertexOutput {\naPosition_1 = aPosition;\naNormal_1 = aNormal;\naTangent_1 = aTangent;\naInstanceModel0_1 = aInstanceModel0_;\naInstanceModel1_1 = aInstanceModel1_;\naInstanceModel2_1 = aInstanceModel2_;\naInstanceModel3_1 = aInstanceModel3_;\naInstanceTint_1 = aInstanceTint;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\naGrain_1 = aGrain;\naRelief_1 = aRelief;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}","struct Uniforms {\n    uHasTangents: i32,\n    uUvScale: vec2<f32>,\n    uUvOffset: vec2<f32>,\n    uBoneClip: vec2<f32>,\n}","@group(0) @binding(16) \nvar uBonePlaces_t: texture_2d<f32>;\n@group(0) @binding(20) \nvar uInstanceClocks_t: texture_2d<f32>;\nvar<private> gl_InstanceIndex_1: i32;\n@group(0) @binding(3) \nvar<uniform> unnamed: ViewUniforms;\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nvar<private> aGrain_1: f32;\n@group(0) @binding(18) \nvar uBoneTurns_t: texture_2d<f32>;\nvar<private> aPosition_1: vec3<f32>;\nvar<private> aNormal_1: vec3<f32>;\nvar<private> aTangent_1: vec4<f32>;\nvar<private> aInstanceModel0_1: vec4<f32>;\nvar<private> aInstanceModel1_1: vec4<f32>;\nvar<private> aInstanceModel2_1: vec4<f32>;\nvar<private> aInstanceModel3_1: vec4<f32>;\nvar<private> aInstanceTint_1: vec4<f32>;\nvar<private> vWorldPos: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vLightPos: vec4<f32>;\nvar<private> vColor: vec3<f32>;\nvar<private> aColor_1: vec3<f32>;\nvar<private> vEmissive: f32;\nvar<private> aEmissive_1: f32;\nvar<private> vSpecular: f32;\nvar<private> aSpecular_1: f32;\nvar<private> vUv: vec3<f32>;\nvar<private> aUv_1: vec3<f32>;\nvar<private> vEmissiveColor: vec3<f32>;\nvar<private> aEmissiveColor_1: vec3<f32>;\nvar<private> vRoughness: f32;\nvar<private> aRoughness_1: f32;\nvar<private> vGrain: f32;\nvar<private> vRelief: f32;\nvar<private> aRelief_1: f32;\nvar<private> vTangent: vec4<f32>;\nvar<private> vSkyDirect: f32;\nvar<private> vAlpha: f32;\nvar<private> vThickness: f32;\nvar<private> vHasTangents: i32;\nvar<private> unnamed_2: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(17) \nvar uBonePlaces_s: sampler;\n@group(0) @binding(19) \nvar uBoneTurns_s: sampler;\n@group(0) @binding(21) \nvar uInstanceClocks_s: sampler;","fn boneTurn(_q: ptr<function, vec4<f32>>, _v: ptr<function, vec3<f32>>) -> vec3<f32> {\nreturn ((*_v) + (cross((*_q).xyz, (cross((*_q).xyz, (*_v)) + ((*_v) * (*_q)[3u]))) * 2f));\n}","fn boneAnimate(_position: ptr<function, vec3<f32>>, _normal: ptr<function, vec3<f32>>, _tangent: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _size: vec2<i32>;\nvar _clocksWidth: i32;\nvar _clock: vec2<f32>;\nvar _moment: f32;\nvar _frames: f32;\nvar _wrapped: f32;\nvar _first: i32;\nvar _second: i32;\nvar _local: i32;\nvar _blend: f32;","var _bone: i32;\nvar _q0_: vec4<f32>;\nvar _q1_: vec4<f32>;\nvar _q: vec4<f32>;\nvar _place: vec3<f32>;\nvar _param: vec4<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec4<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec4<f32>;\nvar _param5: vec3<f32>;\n_size = vec2<i32>(textureDimensions(uBonePlaces_t, 0i));\n_clocksWidth = vec2<i32>(textureDimensions(uInstanceClocks_t, 0i)).x;\nlet _e = gl_InstanceIndex_1;\nlet _e1 = _clocksWidth;\n_clock = textureLoad(uInstanceClocks_t, vec2<i32>((_e - (i32(floor((f32(_e) / f32(_e1)))) * _e1)), (gl_InstanceIndex_1 / _clocksWidth)), 0i).xy;\n_moment = (((unnamed.uSceneTime * _clock[1u]) + _clock[0u]) * unnamed_1.uBoneClip[0u]);\n_frames = f32(_size[1u]);\n_wrapped = (_moment - (_frames * floor((_moment / _frames))));\n_first = min(i32(floor(_wrapped)), (_size[1u] - 1i));\nif ((_first + 1i) == _size[1u]) {\n_local = 0i;\n} else {\n_local = (_first + 1i);\n}\n_second = _local;\n_blend = clamp((_wrapped - f32(_first)), 0f, 1f);\n_bone = clamp(i32(floor((((-1f - aGrain_1) * unnamed_1.uBoneClip[1u]) + 0.5f))), 0i, (_size[0u] - 1i));\n_q0_ = textureLoad(uBoneTurns_t, vec2<i32>(_bone, _first), 0i);\n_q1_ = textureLoad(uBoneTurns_t, vec2<i32>(_bone, _second), 0i);\nif (dot(_q0_, _q1_) < 0f) {\n_q1_ = -(_q1_);\n}\n_q = normalize(mix(_q0_, _q1_, vec4(_blend)));","_place = mix(textureLoad(uBonePlaces_t, vec2<i32>(_bone, _first), 0i).xyz, textureLoad(uBonePlaces_t, vec2<i32>(_bone, _second), 0i).xyz, vec3(_blend));\n_param = _q;\n_param1 = (*_normal);\nlet _e2 = boneTurn((&_param), (&_param1));\n(*_normal) = _e2;","_param2 = _q;\n_param3 = (*_tangent);\nlet _e3 = boneTurn((&_param2), (&_param3));\n(*_tangent) = _e3;\n_param4 = _q;\n_param5 = (*_position);\nlet _e4 = boneTurn((&_param4), (&_param5));\nreturn (_e4 + _place);\n}","var _localTangent: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: vec3<f32>;\nvar _param2: vec3<f32>;\nvar _model: mat4x4<f32>;","let _e = _basePosition;\n_local = vec4<f32>(_e.x, _e.y, _e.z, 1f);\n_localNormal = aNormal_1;\n_localTangent = aTangent_1.xyz;\n_param = _local.xyz;\n_param1 = _localNormal;\n_param2 = _localTangent;\nlet _e1 = boneAnimate((&_param), (&_param1), (&_param2));\n_localNormal = _param1;\n_localTangent = _param2;\n_local = vec4<f32>(_e1.x, _e1.y, _e1.z, 1f);\nlet _e2 = aInstanceModel0_1;\nlet _e3 = aInstanceModel1_1;\nlet _e4 = aInstanceModel2_1;\nlet _e5 = aInstanceModel3_1;\n_model = mat4x4<f32>(vec4<f32>(_e2.x, _e2.y, _e2.z, _e2.w), vec4<f32>(_e3.x, _e3.y, _e3.z, _e3.w), vec4<f32>(_e4.x, _e4.y, _e4.z, _e4.w), vec4<f32>(_e5.x, _e5.y, _e5.z, _e5.w));\n_instanceCell = vec4<f32>((_model[0][3u]), (_model[1][3u]), (_model[2][3u]), (_model[3][3u]));\n_model[0][3u] = 0f;\n_model[1][3u] = 0f;\n_model[2][3u] = 0f;\n_model[3][3u] = 1f;\n_tint = aInstanceTint_1.xyz;","_world = (_model * _local);\n_bent = _world.xyz;\nlet _e6 = _bent;\n_world = vec4<f32>(_e6.x, _e6.y, _e6.z, _world[3u]);","let _e7 = _model;\n_worldNormal = (mat3x3<f32>(_e7[0].xyz, _e7[1].xyz, _e7[2].xyz) * _localNormal);\nlet _e8 = _model;\n_worldTangent = (mat3x3<f32>(_e8[0].xyz, _e8[1].xyz, _e8[2].xyz) * _localTangent);\nvWorldPos = _world.xyz;\nvNormal = _worldNormal;\nvLightPos = (unnamed.uLightViewProj * _world);\nvColor = (aColor_1 * _tint);\nvEmissive = aEmissive_1;\nvSpecular = aSpecular_1;\nlet _e9 = ((((aUv_1.xy * _instanceCell.xy) + _instanceCell.zw) * unnamed_1.uUvScale) + unnamed_1.uUvOffset);\nvUv = vec3<f32>(_e9.x, _e9.y, aUv_1[2u]);\nvEmissiveColor = aEmissiveColor_1;\nvRoughness = aRoughness_1;\nvGrain = aGrain_1;","vRelief = aRelief_1;\nlet _e10 = _worldTangent;\nvTangent = vec4<f32>(_e10.x, _e10.y, _e10.z, aTangent_1[3u]);\nvSkyDirect = 1f;","@vertex \nfn main(@builtin(instance_index) gl_InstanceIndex: u32, @location(8) aGrain: f32, @location(0) aPosition: vec3<f32>, @location(1) aNormal: vec3<f32>, @location(10) aTangent: vec4<f32>, @location(11) aInstanceModel0_: vec4<f32>, @location(12) aInstanceModel1_: vec4<f32>, @location(13) aInstanceModel2_: vec4<f32>, @location(14) aInstanceModel3_: vec4<f32>, @location(15) aInstanceTint: vec4<f32>, @location(2) aColor: vec3<f32>, @location(3) aEmissive: f32, @location(4) aSpecular: f32, @location(5) aUv: vec3<f32>, @location(6) aEmissiveColor: vec3<f32>, @location(7) aRoughness: f32, @location(9) aRelief: f32) -> VertexOutput {\ngl_InstanceIndex_1 = i32(gl_InstanceIndex);\naGrain_1 = aGrain;\naPosition_1 = aPosition;\naNormal_1 = aNormal;\naTangent_1 = aTangent;\naInstanceModel0_1 = aInstanceModel0_;\naInstanceModel1_1 = aInstanceModel1_;\naInstanceModel2_1 = aInstanceModel2_;\naInstanceModel3_1 = aInstanceModel3_;\naInstanceTint_1 = aInstanceTint;\naColor_1 = aColor;\naEmissive_1 = aEmissive;\naSpecular_1 = aSpecular;\naUv_1 = aUv;\naEmissiveColor_1 = aEmissiveColor;\naRoughness_1 = aRoughness;\naRelief_1 = aRelief;\nmain_1();\nunnamed_2.gl_Position.y = -(unnamed_2.gl_Position.y);\nreturn VertexOutput(vWorldPos, vNormal, vLightPos, vColor, vEmissive, vSpecular, vUv, vEmissiveColor, vRoughness, vGrain, vRelief, vTangent, vSkyDirect, vAlpha, vThickness, vHasTangents, unnamed_2.gl_Position);\n}"],"needs":["","-MODEL_SKIN +MODEL_SKIN","+MODEL_SKIN -SKIN_DIFFUSE +SKIN_DIFFUSE","+MODEL_SKIN +SKIN_DIFFUSE","+LAYER_LOOKS","-LAYER_LOOKS +LAYER_LOOKS","-WORLD_UVS +WORLD_UVS","+WORLD_UVS","-EMISSIVE_FLOW +EMISSIVE_FLOW","+EMISSIVE_FLOW","-EMISSIVE_FLOW","-LAYERED +LAYERED","+LAYERED","+MODEL_HAIR","-MODEL_HAIR +MODEL_HAIR","+MODEL_SKIN -SKIN_SCREEN +SKIN_SCREEN","+MODEL_SKIN +SKIN_SCREEN","-MODEL_FINISH +MODEL_FINISH","+MODEL_FINISH","-PHYSICAL_SPECULAR +PHYSICAL_SPECULAR","-MODEL_HAIR +MODEL_HAIR +PHYSICAL_SPECULAR","+MODEL_HAIR +PHYSICAL_SPECULAR","-MODEL_SKIN +MODEL_SKIN +PHYSICAL_SPECULAR","+MODEL_SKIN +PHYSICAL_SPECULAR","-MODEL_EYE +MODEL_EYE +PHYSICAL_SPECULAR","+MODEL_EYE +PHYSICAL_SPECULAR","+PHYSICAL_SPECULAR","-SKIN_SCREEN +SKIN_SCREEN","+SKIN_SCREEN","-SKIN_DIFFUSE +SKIN_DIFFUSE","+SKIN_DIFFUSE","+MODEL_ANISOTROPIC","+MODEL_SKIN","+MODEL_EYE","-MODEL_ANISOTROPIC +MODEL_ANISOTROPIC","-MODEL_EYE +MODEL_EYE","+MODEL_LIGHTMAP","-MODEL_LIGHTMAP +MODEL_LIGHTMAP","+MODEL_SKIN -SKIN_ALBEDO +SKIN_ALBEDO","+MODEL_SKIN +SKIN_ALBEDO","+SURFACE_EFFECTS","+SURFACE_OVERLAY","+SURFACE_DETAIL","+IRIDESCENT_OVERLAY","+BASE_DECALS","+REFLECTION_SURFACE","+DRIFT_LIGHT","+CLUSTERED_LIGHTS","+REFLECTION_MAPS","+LIGHT_FIXTURES","-SURFACE_EFFECTS +SURFACE_EFFECTS","-SURFACE_OVERLAY +SURFACE_OVERLAY","-SURFACE_DETAIL +SURFACE_DETAIL","-IRIDESCENT_OVERLAY +IRIDESCENT_OVERLAY","-BASE_DECALS +BASE_DECALS","-REFLECTION_SURFACE +REFLECTION_SURFACE","-DRIFT_LIGHT +DRIFT_LIGHT","-CLUSTERED_LIGHTS +CLUSTERED_LIGHTS","-LIGHT_FIXTURES +LIGHT_FIXTURES","-REFLECTION_MAPS +REFLECTION_MAPS","+GLASS_SHADOWS","-GLASS_SHADOWS +GLASS_SHADOWS","+MOVING_SUN","-MOVING_SUN +MOVING_SUN","-MOVING_SUN","+SKIN_EIGHT","-SKIN_EIGHT +SKIN_EIGHT","+CLOTH_BOUND","-CLOTH_BOUND +CLOTH_BOUND","+LIGHTMAP_REGIONS","-LIGHTMAP_REGIONS +LIGHTMAP_REGIONS"],"items":[{"name":"","body":[-1,0,0],"calls":[]},{"name":"","body":[-1,0,1],"calls":[]},{"name":"","body":[-1,0,2],"calls":[]},{"name":"","body":[-1,0,3],"calls":[]},{"name":"","body":[-1,0,4],"calls":[]},{"name":"linearToSrgb","body":[-1,0,5],"calls":[]},{"name":"neutralCurve","body":[-1,0,6],"calls":[]},{"name":"agxCurve","body":[-1,0,7],"calls":[]},{"name":"highlightShoulder","body":[-1,0,8,9],"calls":[]},{"name":"rrtAndOdtFit","body":[-1,0,10],"calls":[]},{"name":"acesFilmic","body":[-1,0,11],"calls":[0,"rrtAndOdtFit"]},{"name":"heldLight","body":[-1,0,12],"calls":[]},{"name":"applyOutputTransform","body":[-1,0,13,14,15],"calls":[0,"heldLight",0,"acesFilmic",0,"highlightShoulder",0,"agxCurve",0,"neutralCurve",0,"linearToSrgb"]},{"name":"mediumColor","body":[-1,0,16],"calls":[]},{"name":"hazeDepth","body":[-1,0,17,18,19],"calls":[]},{"name":"mediumGlow","body":[-1,0,20,21,22],"calls":[0,"hazeDepth"]},{"name":"skinProfileCode","body":[-1,0,23],"calls":[]},{"name":"modelDiffuseOut","body":[-1,0,24,22],"calls":[]},{"name":"modelDiffuseAlone","body":[-1,0,25,-1,1,26,-1,2,27,-1,3,28,-1,2,22,-1,1,22,-1,0,29],"calls":[]},{"name":"mediumFog","body":[-1,0,30,31,32,33,34,22],"calls":[0,"hazeDepth"]},{"name":"overlayImage","body":[-1,0,35],"calls":[]},{"name":"overlayScreen","body":[-1,0,36,37],"calls":[]},{"name":"overlayImagesBound","body":[-1,0,38],"calls":[]},{"name":"overlayRimWeight","body":[-1,0,39,40],"calls":[0,"overlayImagesBound",0,"overlayScreen",0,"overlayImage"]},{"name":"overlayDissolveNoise","body":[-1,0,41,42,43,44],"calls":[0,"overlayImagesBound",0,"overlayImage"]},{"name":"overlayGlow","body":[-1,0,45,46,47,48,49],"calls":[0,"overlayDissolveNoise",0,"overlayRimWeight"]},{"name":"fxHash","body":[-1,0,50,51],"calls":[]},{"name":"fxEmission","body":[-1,0,52],"calls":[0,"fxHash"]},{"name":"emissiveMask","body":[-1,0,53,54,55],"calls":[]},{"name":"triplanarWeights","body":[-1,0,56,22],"calls":[]},{"name":"triplanarEmissive","body":[-1,0,57],"calls":[0,"triplanarWeights"]},{"name":"triplanar","body":[-1,0,58,22],"calls":[]},{"name":"layerShare","body":[-1,0,59,60],"calls":[]},{"name":"layerLook","body":[-1,0,61],"calls":[]},{"name":"layerArray","body":[-1,0,62,-1,4,63,-1,5,64,-1,4,65,-1,5,22,-1,0,66],"calls":[4,"layerLook"]},{"name":"layerRepeatDown","body":[-1,0,67,-1,4,63,-1,5,64,-1,4,68,-1,5,22,-1,0,69],"calls":[4,"layerLook"]},{"name":"planarAt","body":[-1,0,70],"calls":[]},{"name":"projected","body":[-1,0,71],"calls":[]},{"name":"layerPlace","body":[-1,0,72,-1,6,73,-1,7,74,-1,6,22,-1,7,75,-1,0,76,22],"calls":[7,"projected",7,"planarAt"]},{"name":"layerRepeat","body":[-1,0,77,78],"calls":[]},{"name":"layerAt","body":[-1,0,79,80,81,82],"calls":[0,"layerRepeat",0,"layerPlace",0,"layerRepeatDown",0,"layerArray"]},{"name":"layeredEmissive","body":[-1,0,83,84],"calls":[0,"layerAt",0,"layerShare"]},{"name":"layeredGlows","body":[-1,0,85],"calls":[]},{"name":"layered","body":[-1,0,86],"calls":[]},{"name":"emissiveShift","body":[-1,0,87,22],"calls":[]},{"name":"emissiveTexel","body":[-1,0,88,89,-1,7,90,-1,0,91,-1,8,92,-1,9,93,-1,8,94,-1,10,95,-1,8,22,-1,0,96,97,-1,11,98,-1,12,99,-1,11,22,-1,0,100,-1,6,73,-1,7,101,-1,6,22,-1,7,102,-1,0,103],"calls":[9,"emissiveShift",12,"layered",0,"layeredGlows",0,"layeredEmissive",7,"triplanar",7,"triplanarEmissive"]},{"name":"hairAround","body":[-1,0,104,105],"calls":[]},{"name":"modelIrradiance","body":[-1,0,106,-1,13,107,-1,14,108,-1,13,109,-1,14,22,-1,1,26,-1,15,110,-1,16,111,-1,15,22,-1,1,22,-1,17,112,-1,18,113,-1,17,22,-1,0,114],"calls":[13,"hairAround"]},{"name":"driftLightFacing","body":[-1,0,115],"calls":[]},{"name":"driftLightDense","body":[-1,0,116],"calls":[0,"driftLightFacing"]},{"name":"driftLightIrradiance","body":[-1,0,117,118,119,120,121],"calls":[0,"driftLightDense",0,"driftLightFacing"]},{"name":"sphereLobe","body":[-1,0,122],"calls":[]},{"name":"clothLobe","body":[-1,0,123,124],"calls":[]},{"name":"finishSheen","body":[-1,0,125,126,127,128],"calls":[0,"clothLobe"]},{"name":"envBrdfApprox","body":[-1,0,129],"calls":[]},{"name":"quadFormFactor","body":[-1,0,130,131,132,133,134],"calls":[]},{"name":"quadCoverage","body":[-1,0,135,136],"calls":[0,"quadFormFactor"]},{"name":"finishRectangle","body":[-1,0,137,138,139,140,141,142],"calls":[0,"quadCoverage",0,"envBrdfApprox",0,"finishSheen"]},{"name":"modelRectangle","body":[-1,0,143,-1,18,144,-1,17,112,-1,18,145,146,-1,17,22,-1,0,147],"calls":[18,"finishRectangle"]},{"name":"modelUnder","body":[-1,0,148,-1,17,112,-1,18,149,-1,17,22,-1,0,150],"calls":[]},{"name":"physicalSpecular","body":[-1,0,151,-1,19,152,-1,20,108,-1,21,153,-1,20,22,-1,22,26,-1,23,153,-1,22,22,-1,24,154,-1,25,153,-1,24,22,-1,26,155,-1,19,22,-1,0,29],"calls":[]},{"name":"highlightTint","body":[-1,0,156,157],"calls":[0,"physicalSpecular"]},{"name":"specularLobe","body":[-1,0,158],"calls":[]},{"name":"smithMasking","body":[-1,0,159],"calls":[]},{"name":"ggxLobe","body":[-1,0,160,161],"calls":[]},{"name":"physicalLobe","body":[-1,0,162,163],"calls":[0,"ggxLobe",0,"smithMasking"]},{"name":"standardLight","body":[-1,0,164,165,166,167,168,169,170],"calls":[0,"physicalSpecular",0,"physicalLobe",0,"sphereLobe",0,"specularLobe",0,"highlightTint"]},{"name":"coatFresnel","body":[-1,0,171],"calls":[]},{"name":"finishLight","body":[-1,0,172,173,174,175,176,177],"calls":[0,"standardLight",0,"coatFresnel",0,"physicalLobe",0,"finishSheen"]},{"name":"eyeLight","body":[-1,0,178,179,180],"calls":[0,"smithMasking",0,"ggxLobe"]},{"name":"skinLight","body":[-1,0,181,182,183,184,185,-1,27,110,-1,28,186,-1,27,22,-1,29,27,-1,30,187,-1,29,22,-1,0,188],"calls":[0,"smithMasking",0,"ggxLobe"]},{"name":"hairAcross","body":[-1,0,189],"calls":[]},{"name":"hairFresnel","body":[-1,0,190],"calls":[]},{"name":"hairLongitudinal","body":[-1,0,191],"calls":[]},{"name":"hairLobes","body":[-1,0,192,193,194,195,196,197,198,199,200,188],"calls":[0,"hairLongitudinal",0,"hairFresnel",0,"hairAcross"]},{"name":"hairLight","body":[-1,0,201,202],"calls":[0,"hairLobes"]},{"name":"anisotropicLift","body":[-1,0,203],"calls":[]},{"name":"anisotropicLobe","body":[-1,0,204,205,206,22],"calls":[0,"anisotropicLift"]},{"name":"anisotropicPhysical","body":[-1,0,207,208,209,210],"calls":[0,"anisotropicLift"]},{"name":"anisotropicLight","body":[-1,0,211,212,213,214,215],"calls":[0,"highlightTint",0,"physicalSpecular",0,"anisotropicPhysical",0,"anisotropicLobe"]},{"name":"modelLight","body":[-1,0,216,-1,31,217,-1,13,218,-1,32,219,-1,33,220,-1,18,221,-1,0,222,-1,34,223,-1,31,224,-1,34,22,-1,14,108,-1,13,225,-1,14,22,-1,1,26,-1,32,226,-1,1,22,-1,35,154,-1,33,227,-1,35,22,-1,17,112,-1,18,228,229,-1,17,22,-1,0,230],"calls":[31,"anisotropicLight",13,"hairLight",32,"skinLight",33,"eyeLight",18,"finishLight",0,"standardLight"]},{"name":"modelOverStandard","body":[-1,0,231,-1,17,112,-1,18,28,-1,17,22,-1,0,29],"calls":[]},{"name":"areaLightAdd","body":[-1,0,232,233,234,235,236,237,238,239,240,241,242],"calls":[0,"modelOverStandard",0,"modelLight",0,"modelUnder",0,"quadCoverage",0,"envBrdfApprox",0,"modelRectangle"]},{"name":"areaSignedForm","body":[-1,0,243,244],"calls":[0,"quadFormFactor"]},{"name":"barnDoorLimit","body":[-1,0,245,246],"calls":[]},{"name":"areaBarnDoors","body":[-1,0,247,248,249,250,251],"calls":[0,"barnDoorLimit"]},{"name":"clusterTexel","body":[-1,0,252],"calls":[]},{"name":"driftLightShare","body":[-1,0,253,254],"calls":[]},{"name":"reflectionSurfaceOut","body":[-1,0,255,256],"calls":[]},{"name":"reflectionAir","body":[-1,0,257,258],"calls":[0,"mediumFog"]},{"name":"modelReflected","body":[-1,0,259,-1,17,112,-1,18,260,261,-1,17,22,-1,0,188],"calls":[]},{"name":"finishOver","body":[-1,0,262,263],"calls":[0,"envBrdfApprox"]},{"name":"modelOver","body":[-1,0,264,-1,18,265,-1,17,112,-1,18,266,-1,17,22,-1,0,147],"calls":[18,"finishOver"]},{"name":"modelEnvironment","body":[-1,0,267,-1,1,26,-1,2,27,-1,3,111,-1,2,22,-1,1,22,-1,17,112,-1,18,268,-1,17,22,-1,0,269],"calls":[]},{"name":"eyeReflectance","body":[-1,0,270],"calls":[0,"envBrdfApprox"]},{"name":"skinReflectance","body":[-1,0,271,272],"calls":[0,"envBrdfApprox"]},{"name":"modelReflectance","body":[-1,0,273,-1,1,26,-1,32,274,-1,1,22,-1,35,154,-1,33,275,-1,35,22,-1,0,276],"calls":[32,"skinReflectance",33,"eyeReflectance"]},{"name":"anisotropicReflectNormal","body":[-1,0,277],"calls":[]},{"name":"modelReflectNormal","body":[-1,0,278,-1,31,107,-1,34,223,-1,31,279,-1,34,22,-1,0,280],"calls":[31,"anisotropicReflectNormal"]},{"name":"modelReflects","body":[-1,0,281,-1,14,108,-1,13,153,-1,14,22,-1,0,282],"calls":[]},{"name":"bakedIrradianceAt","body":[-1,0,283,284],"calls":[]},{"name":"modelBaked","body":[-1,0,285,-1,36,286,287,288,289,-1,37,290,-1,36,291,292,293,-1,37,22,-1,0,147],"calls":[36,"bakedIrradianceAt"]},{"name":"modelSunSpecular","body":[-1,0,294,-1,17,112,-1,18,295,-1,17,22,-1,0,296],"calls":[]},{"name":"skinShade","body":[-1,0,297,-1,29,27,-1,30,298,-1,29,22,-1,0,299],"calls":[]},{"name":"hairShade","body":[-1,0,300,301],"calls":[]},{"name":"modelShade","body":[-1,0,302,-1,13,303,-1,32,304,-1,14,108,-1,13,305,-1,14,22,-1,1,26,-1,32,306,-1,1,22,-1,0,307],"calls":[13,"hairShade",32,"skinShade"]},{"name":"modelAmbient","body":[-1,0,308,-1,13,107,-1,14,108,-1,13,309,-1,14,22,-1,1,26,-1,15,110,-1,16,111,-1,15,22,-1,1,22,-1,17,112,-1,18,310,-1,17,22,-1,0,311],"calls":[13,"hairAround"]},{"name":"layeredAmbient","body":[-1,0,312],"calls":[]},{"name":"ambientHarmonics","body":[-1,0,313,314,22],"calls":[]},{"name":"modelAlbedoAlone","body":[-1,0,315,-1,1,26,-1,38,316,-1,39,28,-1,38,22,-1,1,22,-1,0,29],"calls":[]},{"name":"decalLinear","body":[-1,0,317,318],"calls":[]},{"name":"baseDecals","body":[-1,0,319,320,321],"calls":[0,"decalLinear"]},{"name":"sheenAlbedo","body":[-1,0,322],"calls":[]},{"name":"paintedLight","body":[-1,0,323],"calls":[]},{"name":"finishSurface","body":[-1,0,324,325,326,327,328,329],"calls":[0,"paintedLight",0,"sheenAlbedo",0,"coatFresnel"]},{"name":"eyeIrisDisc","body":[-1,0,330],"calls":[]},{"name":"eyeSurface","body":[-1,0,331],"calls":[0,"eyeIrisDisc"]},{"name":"skinSurface","body":[-1,0,332,-1,29,27,-1,30,333,-1,29,22,-1,0,334,335],"calls":[]},{"name":"hairIndirect","body":[-1,0,336,337],"calls":[0,"hairAcross",0,"hairLobes"]},{"name":"hairSurface","body":[-1,0,338,339],"calls":[0,"hairIndirect"]},{"name":"anisotropicSurface","body":[-1,0,340,341,342],"calls":[]},{"name":"tangentFrame","body":[-1,0,343,344,345],"calls":[]},{"name":"modelSurface","body":[-1,0,346,347,-1,13,348,-1,33,349,-1,18,350,-1,0,351,-1,1,26,-1,2,27,-1,3,352,-1,2,22,-1,1,22,-1,0,353,354,355,-1,34,223,-1,31,356,-1,34,22,-1,14,108,-1,13,357,-1,14,22,-1,1,26,-1,32,358,-1,1,22,-1,35,154,-1,33,359,-1,35,22,-1,17,112,-1,18,360,-1,17,22,-1,0,188],"calls":[0,"tangentFrame",31,"anisotropicSurface",13,"hairSurface",32,"skinSurface",33,"eyeSurface",18,"finishSurface"]},{"name":"modelSeesBehind","body":[-1,0,361,-1,14,108,-1,13,28,-1,14,22,-1,1,26,-1,32,28,-1,1,22,-1,0,29],"calls":[]},{"name":"modelOn","body":[-1,0,362,-1,34,223,-1,31,28,-1,34,22,-1,14,108,-1,13,28,-1,14,22,-1,1,26,-1,32,28,-1,1,22,-1,35,154,-1,33,28,-1,35,22,-1,17,112,-1,18,28,-1,17,22,-1,0,29],"calls":[]},{"name":"iridescentMask","body":[-1,0,363,364,365,366],"calls":[]},{"name":"iridescentBase","body":[-1,0,367,368,369,370,371,372],"calls":[0,"iridescentMask"]},{"name":"iridescent","body":[-1,0,373,374],"calls":[]},{"name":"overlayRimBase","body":[-1,0,375],"calls":[0,"overlayRimWeight"]},{"name":"surfaceHeight","body":[-1,0,376],"calls":[]},{"name":"grainHash","body":[-1,0,377,378],"calls":[]},{"name":"grain","body":[-1,0,379,380,381,382,383],"calls":[0,"grainHash"]},{"name":"detailRegion","body":[-1,0,384],"calls":[]},{"name":"surfaceDetail","body":[-1,0,385,386,387,388,389],"calls":[0,"tangentFrame",0,"detailRegion"]},{"name":"detailed","body":[-1,0,390],"calls":[]},{"name":"overlayWrinkle","body":[-1,0,391,392,393,394],"calls":[0,"overlayImagesBound",0,"tangentFrame",0,"overlayImage"]},{"name":"layerStrengthen","body":[-1,0,395,-1,5,64,-1,4,396,-1,5,22,-1,0,397,22],"calls":[]},{"name":"layerNormalTexel","body":[-1,0,398,399],"calls":[]},{"name":"layeredTexel","body":[-1,0,400,401],"calls":[0,"layerAt",0,"layerNormalTexel",0,"layerStrengthen",0,"layerShare"]},{"name":"layerExtras","body":[-1,0,402,-1,5,64,-1,4,403,-1,5,22,-1,0,404],"calls":[]},{"name":"layeredMeshTexel","body":[-1,0,405,406],"calls":[0,"layerExtras",0,"layerNormalTexel"]},{"name":"layeredMeshNormal","body":[-1,0,407,408],"calls":[]},{"name":"triplanarTexel","body":[-1,0,409],"calls":[]},{"name":"triplanarNormal","body":[-1,0,410,411,412],"calls":[0,"triplanarWeights",0,"triplanarTexel"]},{"name":"normalMapped","body":[-1,0,413,-1,7,414,-1,12,415,416,-1,0,417,-1,6,73,-1,7,418,419,-1,6,22,-1,7,420,-1,0,421,-1,11,98,-1,12,422,-1,11,22,-1,12,423,-1,0,424,425],"calls":[7,"triplanar",7,"triplanarNormal",12,"layered",12,"layeredMeshNormal",12,"tangentFrame",12,"layeredMeshTexel",12,"layeredTexel",0,"tangentFrame"]},{"name":"fxWindows","body":[-1,0,426,427,428,429,430,431,432,433,434,22],"calls":[0,"fxHash"]},{"name":"fxNoise","body":[-1,0,435,436,437],"calls":[0,"fxHash"]},{"name":"fxWeather","body":[-1,0,438,439,440],"calls":[0,"fxNoise"]},{"name":"triplanarOrm","body":[-1,0,441],"calls":[0,"triplanarWeights"]},{"name":"layerRanges","body":[-1,0,442,-1,4,443,-1,5,64,-1,4,444,-1,5,22,-1,0,445],"calls":[]},{"name":"layeredOrm","body":[-1,0,446,447,448,449,450,451],"calls":[0,"layerAt",0,"layerRanges",0,"layerShare"]},{"name":"ormTexel","body":[-1,0,452,-1,7,303,-1,0,453,-1,11,98,-1,12,454,-1,11,22,-1,12,455,-1,0,456,-1,6,73,-1,7,457,-1,6,22,-1,7,458,-1,0,459],"calls":[12,"layered",12,"layeredOrm",7,"triplanar",7,"triplanarOrm"]},{"name":"layeredColor","body":[-1,0,460],"calls":[]},{"name":"cutoutKeeps","body":[-1,0,461],"calls":[]},{"name":"cutoutShare","body":[-1,0,462],"calls":[]},{"name":"cutoutAlpha","body":[-1,0,463],"calls":[]},{"name":"triplanarAlbedo","body":[-1,0,464],"calls":[0,"triplanarWeights"]},{"name":"layerTint","body":[-1,0,465,-1,5,64,-1,4,466,-1,5,22,-1,0,467],"calls":[]},{"name":"layeredAlbedo","body":[-1,0,468,469,470,471],"calls":[0,"layerAt",0,"layerTint",0,"layerShare"]},{"name":"albedoTexel","body":[-1,0,472,-1,7,303,-1,0,453,-1,11,98,-1,12,454,-1,11,22,-1,12,473,-1,0,456,-1,6,73,-1,7,457,-1,6,22,-1,7,474,-1,0,475],"calls":[12,"layered",12,"layeredAlbedo",7,"triplanar",7,"triplanarAlbedo"]},{"name":"overlayCuts","body":[-1,0,476],"calls":[0,"overlayDissolveNoise"]},{"name":"ditherThreshold","body":[-1,0,477,22],"calls":[]},{"name":"ditherKeeps","body":[-1,0,478],"calls":[0,"ditherThreshold"]},{"name":"eyeRefract","body":[-1,0,479,480,481,482],"calls":[0,"eyeIrisDisc",0,"tangentFrame"]},{"name":"modelSurfaceAt","body":[-1,0,483,-1,33,107,-1,35,154,-1,33,484,485,-1,35,22,-1,0,486],"calls":[33,"eyeRefract"]},{"name":"fxAnimate","body":[-1,0,487,488],"calls":[]},{"name":"fxLoad","body":[-1,0,489],"calls":[]},{"name":"fxClear","body":[-1,0,490,491],"calls":[]},{"name":"layerNamedSpecular","body":[-1,0,492,-1,4,63,-1,5,64,-1,4,493,-1,5,22,-1,0,494,22],"calls":[4,"layerLook"]},{"name":"layeredSpecular","body":[-1,0,495,-1,4,496,-1,5,64,-1,4,497,498,499,500,-1,5,22,-1,0,501,22],"calls":[4,"layerNamedSpecular",4,"layerShare"]},{"name":"layerPick","body":[-1,0,502,503],"calls":[]},{"name":"layerWeights","body":[-1,0,504],"calls":[0,"layerExtras"]},{"name":"layerOcclusionRange","body":[-1,0,505,-1,5,64,-1,4,506,-1,5,22,-1,0,507],"calls":[]},{"name":"layerOcclusionStrengths","body":[-1,0,508,-1,5,64,-1,4,509,-1,5,22,-1,0,510],"calls":[]},{"name":"layeredBegin","body":[-1,0,511,512,513,514,515,516],"calls":[0,"layerOcclusionStrengths",0,"layerExtras",0,"layerOcclusionRange",0,"layerWeights",0,"layerPlace",0,"layerPick"]},{"name":"projectSurface","body":[-1,0,517,-1,6,73,-1,7,74,-1,6,22,-1,7,518,-1,0,188],"calls":[7,"projected",7,"planarAt"]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,546,547,548,549,550,-1,45,551,-1,0,552,553,-1,46,554,-1,0,555,-1,47,556,557,-1,0,558,559,560,561,562,563,564,565,566,567,568,569,570,571,572,573,574,575,576,-1,41,577,-1,0,578,579,580,-1,48,581,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,624,-1,11,98,-1,12,625,-1,11,22,-1,12,626,-1,0,627,628,629,630,631,632,633,634,635,636,-1,55,637,-1,45,638,639,-1,55,22,-1,0,640,-1,56,641,-1,46,642,-1,56,22,-1,0,643,-1,57,644,-1,47,645,-1,57,22,-1,0,646,-1,58,647,-1,49,648,-1,58,22,-1,0,649,650,651,652,653,654,655,656,657,658,659,660,661,662,663,664,665,666,667,668,-1,8,92,-1,9,669,-1,8,22,-1,0,670,-1,51,595,-1,41,671,672,-1,51,22,-1,0,673,674,675,676,677,678,679,-1,59,680,-1,48,681,-1,59,22,-1,0,682],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"main","body":[-1,0,683],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,684],"calls":[]},{"name":"","body":[-1,0,685],"calls":[]},{"name":"","body":[-1,0,686],"calls":[]},{"name":"glassUnmix","body":[-1,0,687,688],"calls":[]},{"name":"octEncode","body":[-1,0,689,690,691],"calls":[]},{"name":"lampGlassColour","body":[-1,0,692,693,694,695],"calls":[0,"octEncode",0,"glassUnmix"]},{"name":"lampGlassFrost","body":[-1,0,696,697,698],"calls":[]},{"name":"tapStrength","body":[-1,0,699],"calls":[]},{"name":"shadowReach","body":[-1,0,700],"calls":[]},{"name":"lampGlassTap","body":[-1,0,701,702,703,704,705,706,707],"calls":[0,"octEncode",0,"shadowReach",0,"tapStrength"]},{"name":"lampGlassNear","body":[-1,0,708],"calls":[0,"octEncode"]},{"name":"lampGlassTint","body":[-1,0,709,710,711,712,713,714,715,716,717,718,719,720,721,722,723,724],"calls":[0,"lampGlassNear",0,"octEncode",0,"lampGlassTap",0,"lampGlassFrost",0,"lampGlassColour"]},{"name":"areaGlassTint","body":[-1,0,725,-1,60,726,727,-1,61,728,-1,60,729,-1,61,22,-1,0,467],"calls":[60,"lampGlassTint"]},{"name":"areaShadow","body":[-1,0,730,731,732,733,719,720,734,735],"calls":[0,"octEncode",0,"shadowReach",0,"tapStrength"]},{"name":"pointShadow","body":[-1,0,736,737,738],"calls":[0,"octEncode",0,"shadowReach",0,"tapStrength"]},{"name":"pointGlassTint","body":[-1,0,739,-1,60,726,727,-1,61,728,-1,60,740,-1,61,22,-1,0,467],"calls":[60,"lampGlassTint"]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,546,547,548,549,550,-1,45,551,-1,0,552,553,-1,46,554,-1,0,555,-1,47,556,557,-1,0,558,559,560,561,741,742,743,563,564,744,745,746,747,748,749,750,751,752,-1,41,753,-1,0,754,755,756,757,580,-1,48,758,759,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,624,-1,11,98,-1,12,625,-1,11,22,-1,12,626,-1,0,627,628,629,630,631,632,633,634,635,636,-1,55,637,-1,45,638,639,-1,55,22,-1,0,640,-1,56,641,-1,46,642,-1,56,22,-1,0,643,-1,57,644,-1,47,645,-1,57,22,-1,0,646,-1,58,647,-1,49,648,-1,58,22,-1,0,649,650,651,652,653,654,655,656,760,761,762,763,764,765,766,767,768,769,659,660,770,771,772,773,774,775,776,777,778,779,780,781,782,783,784,785,786,787,788,789,-1,8,92,-1,9,790,-1,8,22,-1,0,791,-1,51,595,-1,41,792,-1,51,22,-1,0,793,794,795,796,797,798,799,-1,59,680,-1,48,800,-1,59,22,-1,0,801],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"pointGlassTint",0,"pointShadow",0,"sphereLobe",0,"areaShadow",0,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,802],"calls":[]},{"name":"","body":[-1,0,803],"calls":[]},{"name":"","body":[-1,0,804],"calls":[]},{"name":"movingSunSpan","body":[-1,0,805],"calls":[]},{"name":"sunMapFade","body":[-1,0,806,807,808],"calls":[]},{"name":"sunGlassLayer","body":[-1,0,809,810,811],"calls":[0,"glassUnmix"]},{"name":"movingSunAt","body":[-1,0,812],"calls":[]},{"name":"sunGlassLookup","body":[-1,0,813,814,815,-1,62,350,-1,0,816,817,-1,63,818,-1,62,819,820,-1,63,22,-1,0,821,822,823,824,825,826,827,828,-1,63,818,-1,62,829,-1,63,22,-1,62,830,-1,63,818,-1,62,831,-1,63,94,-1,64,832,-1,63,833,-1,62,834,-1,63,94,-1,64,835,-1,63,22,-1,0,836,837,-1,62,22,-1,0,838,22],"calls":[62,"movingSunAt",0,"sunGlassLayer",62,"sunMapFade",62,"movingSunSpan"]},{"name":"sunGlassTint","body":[-1,0,839,-1,60,303,-1,61,728,-1,60,840,485,-1,61,22,-1,0,467],"calls":[60,"sunGlassLookup"]},{"name":"directionalVisibilityAt","body":[-1,0,841],"calls":[0,"shadowReach"]},{"name":"movingSunFiltered","body":[-1,0,842,843,844,845],"calls":[0,"sunMapFade",0,"directionalVisibilityAt"]},{"name":"movingSunCoarse","body":[-1,0,846,847,843,848,849],"calls":[0,"sunMapFade",0,"directionalVisibilityAt"]},{"name":"directionalVisibility","body":[-1,0,850,851],"calls":[0,"directionalVisibilityAt"]},{"name":"receiverPlaneDepthGradient","body":[-1,0,852,853],"calls":[]},{"name":"shadowFactor","body":[-1,0,854,-1,62,855,-1,0,856,857,-1,62,858,-1,64,859,-1,0,860,861,862,863,864,-1,64,865,866,-1,0,867,-1,62,868,-1,0,869,870,-1,63,818,-1,62,871,872,-1,63,22,-1,0,873,874,875,876,-1,63,818,-1,62,877,-1,63,94,-1,64,878,-1,63,22,-1,0,879,880,881,-1,63,882,-1,64,883,-1,63,22,-1,0,884,-1,63,818,-1,62,885,-1,63,94,-1,64,886,-1,63,22,-1,0,887],"calls":[0,"receiverPlaneDepthGradient",62,"movingSunAt",62,"receiverPlaneDepthGradient",0,"directionalVisibility",62,"movingSunSpan",62,"movingSunCoarse",64,"directionalVisibility",62,"movingSunFiltered"]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,888,889,890,891,892,893,-1,45,894,-1,0,552,553,-1,46,895,-1,0,555,-1,47,556,896,-1,0,558,897,898,899,900,901,563,564,902,903,904,905,906,907,908,909,910,911,-1,41,912,-1,0,913,914,915,580,-1,48,916,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,917,-1,11,98,-1,12,918,-1,11,22,-1,12,919,-1,0,920,921,922,923,924,925,926,927,928,929,930,-1,55,637,-1,45,931,-1,55,22,-1,0,640,-1,56,641,-1,46,932,-1,56,22,-1,0,643,-1,57,644,-1,47,933,934,-1,57,22,-1,0,646,-1,58,647,-1,49,935,-1,58,22,-1,0,649,936,937,938,653,939,940,941,658,659,660,942,943,944,945,946,947,948,949,950,951,952,953,954,955,-1,8,92,-1,9,956,-1,8,22,-1,0,957,958,-1,51,595,-1,41,959,-1,51,22,-1,0,960,961,962,963,964,965,678,966,-1,59,680,-1,48,967,-1,59,22,-1,0,968],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"main","body":[-1,0,969],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,970],"calls":[]},{"name":"","body":[-1,0,971],"calls":[]},{"name":"","body":[-1,0,972],"calls":[]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,888,889,890,891,892,893,-1,45,894,-1,0,552,553,-1,46,895,-1,0,555,-1,47,556,896,-1,0,558,897,898,899,900,973,974,975,976,977,564,978,979,980,981,982,983,984,985,986,987,988,-1,41,989,-1,0,990,991,992,580,-1,48,993,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,917,-1,11,98,-1,12,918,-1,11,22,-1,12,919,-1,0,920,921,922,923,924,925,926,927,928,929,930,-1,55,637,-1,45,931,-1,55,22,-1,0,640,-1,56,641,-1,46,932,-1,56,22,-1,0,643,-1,57,644,-1,47,933,934,-1,57,22,-1,0,646,-1,58,647,-1,49,935,-1,58,22,-1,0,649,936,937,938,653,939,940,994,995,762,763,996,997,998,766,999,1000,1001,659,660,1002,771,1003,1004,1005,1006,1007,1008,1009,1010,1011,1012,778,1013,1014,1015,1016,1017,1018,-1,8,92,-1,9,1019,-1,8,22,-1,0,1020,1021,-1,51,595,-1,41,1022,-1,51,22,-1,0,1023,1024,1025,1026,1027,1028,-1,59,680,-1,48,1029,-1,59,22,-1,0,1030],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"pointGlassTint",0,"pointShadow",0,"sphereLobe",0,"areaShadow",0,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1031],"calls":[]},{"name":"","body":[-1,0,1032],"calls":[]},{"name":"octInsetUv","body":[-1,0,1033],"calls":[0,"octEncode"]},{"name":"probeCoord","body":[-1,0,1034,1035,1036],"calls":[0,"octInsetUv"]},{"name":"probeRadiance","body":[-1,0,1037,1038,1039],"calls":[0,"probeCoord"]},{"name":"probeLayer","body":[-1,0,1040],"calls":[]},{"name":"probeCell","body":[-1,0,1041,188],"calls":[]},{"name":"gridRadiance","body":[-1,0,1042,1043,1044,1045,1046,1047,1048],"calls":[0,"probeCell",0,"probeLayer",0,"probeRadiance"]},{"name":"finishOver","body":[-1,0,262,1049,1050],"calls":[0,"gridRadiance",0,"envBrdfApprox"]},{"name":"envSpecularEnergy","body":[-1,0,1051,1052,1053],"calls":[]},{"name":"probeGridOutside","body":[-1,0,1054,1055],"calls":[]},{"name":"probeLayerCount","body":[-1,0,1056],"calls":[]},{"name":"probeVisible","body":[-1,0,1057,1058],"calls":[0,"octInsetUv",0,"probeLayerCount"]},{"name":"probeIrradiance","body":[-1,0,1059,1060,1061,1062],"calls":[0,"probeCoord"]},{"name":"gridIrradiance","body":[-1,0,1063,1064,1065],"calls":[0,"probeCell",0,"probeLayer",0,"probeIrradiance",0,"probeVisible"]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,1066,1067,1068,1069,1070,1071,1072,1073,1074,1075,1076,-1,45,1077,-1,0,552,553,-1,46,1078,-1,0,555,-1,47,556,1079,-1,0,558,1080,1081,1082,1083,1084,563,564,1085,1086,1087,1088,1089,1090,1091,909,1092,1093,-1,41,1094,-1,0,1095,1096,580,-1,48,1097,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,1098,1099,1100,-1,11,98,-1,12,1101,1102,-1,11,22,-1,12,1103,-1,0,1104,1105,1106,1107,1108,1109,1110,1111,1112,1113,1114,1115,1116,1117,1118,1119,-1,55,637,-1,45,1120,1121,-1,55,22,-1,0,640,-1,56,641,-1,46,1122,-1,56,22,-1,0,643,-1,57,644,-1,47,1123,-1,57,22,-1,0,646,-1,58,647,-1,49,1124,-1,58,22,-1,0,649,1125,1126,1127,1128,1129,653,1130,658,659,660,1131,1132,1133,1134,1135,1136,1137,1138,1139,1140,1141,1142,-1,8,92,-1,9,1143,1144,-1,8,22,-1,0,1145,-1,51,595,-1,41,1146,-1,51,22,-1,0,1147,1148,1149,1150,-1,59,680,-1,48,1151,-1,59,22,-1,0,1152],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1153],"calls":[]},{"name":"","body":[-1,0,1154],"calls":[]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,1066,1067,1068,1069,1070,1071,1072,1073,1074,1075,1076,-1,45,1077,-1,0,552,553,-1,46,1078,-1,0,555,-1,47,556,1079,-1,0,558,1080,1081,1082,1083,1155,1156,1157,1158,564,1159,1160,1161,1162,1163,1164,1165,1166,1167,-1,41,1168,-1,0,1169,1170,1171,580,-1,48,1172,1173,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,1098,1099,1100,-1,11,98,-1,12,1101,1102,-1,11,22,-1,12,1103,-1,0,1104,1105,1106,1107,1108,1109,1110,1111,1112,1113,1114,1115,1116,1117,1118,1119,-1,55,637,-1,45,1120,1121,-1,55,22,-1,0,640,-1,56,641,-1,46,1122,-1,56,22,-1,0,643,-1,57,644,-1,47,1123,-1,57,22,-1,0,646,-1,58,647,-1,49,1124,-1,58,22,-1,0,649,1125,1126,1127,1128,1129,653,1174,1175,762,763,1176,1177,766,1178,1179,1180,659,660,1181,771,1182,1183,1184,1185,1186,1187,1188,778,1189,1190,1191,1192,1193,1194,1195,1196,1197,1198,1199,1200,1201,-1,8,92,-1,9,1202,-1,8,22,-1,0,1203,-1,51,595,-1,41,1204,-1,51,22,-1,0,1205,1206,1207,1208,1209,678,1210,-1,59,680,-1,48,1211,-1,59,22,-1,0,1212],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"pointGlassTint",0,"pointShadow",0,"sphereLobe",0,"areaShadow",0,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1213],"calls":[]},{"name":"","body":[-1,0,1214],"calls":[]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,1215,1216,1217,1218,1219,1220,1221,-1,45,1222,1223,-1,0,552,553,-1,46,1224,-1,0,555,-1,47,556,1225,-1,0,558,1226,1227,1228,1229,563,564,1230,1231,1232,1233,1234,1235,1236,1237,1238,1239,1240,-1,41,1241,-1,0,1242,1243,580,-1,48,1244,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,1245,1246,1247,-1,11,98,-1,12,1248,-1,11,22,-1,12,1249,1250,-1,0,1251,1252,1253,1254,1255,1256,1257,1258,1259,-1,55,637,-1,45,1260,1261,-1,55,22,-1,0,640,-1,56,641,-1,46,1262,-1,56,22,-1,0,643,-1,57,644,-1,47,1263,-1,57,22,-1,0,646,-1,58,647,-1,49,1264,-1,58,22,-1,0,649,1265,1266,1267,1268,1269,1270,653,1271,1272,1273,1274,1275,1276,658,659,660,1277,1278,1279,1280,1281,1282,1283,1284,1285,1286,1287,1288,1289,-1,8,92,-1,9,1290,-1,8,22,-1,0,1291,-1,51,595,-1,41,1292,1293,-1,51,22,-1,0,1294,1295,1296,1297,1298,-1,59,680,-1,48,1299,-1,59,22,-1,0,1300,188],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1301],"calls":[]},{"name":"","body":[-1,0,1302],"calls":[]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,1215,1216,1217,1218,1219,1220,1221,-1,45,1222,1223,-1,0,552,553,-1,46,1224,-1,0,555,-1,47,556,1225,-1,0,558,1226,1227,1228,1303,1304,1305,1306,564,1307,1308,1309,1310,1311,1312,1313,1314,-1,41,1315,-1,0,1316,1317,1318,580,-1,48,1319,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,1245,1246,1247,-1,11,98,-1,12,1248,-1,11,22,-1,12,1249,1250,-1,0,1251,1252,1253,1254,1255,1256,1257,1258,1259,-1,55,637,-1,45,1260,1261,-1,55,22,-1,0,640,-1,56,641,-1,46,1262,-1,56,22,-1,0,643,-1,57,644,-1,47,1263,-1,57,22,-1,0,646,-1,58,647,-1,49,1264,-1,58,22,-1,0,649,1265,1266,1267,1268,1269,1270,653,1271,1272,1273,1274,1275,1320,1321,762,763,1322,1323,1324,766,1325,1326,659,660,1327,771,1328,1329,1330,1331,1332,1333,778,1334,1335,1336,1337,1338,1339,1340,1341,-1,8,92,-1,9,1342,-1,8,22,-1,0,1343,-1,51,595,-1,41,1344,-1,51,22,-1,0,1345,1346,1347,1348,1349,1350,1351,-1,59,680,-1,48,1352,-1,59,22,-1,0,1353],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"pointGlassTint",0,"pointShadow",0,"sphereLobe",0,"areaShadow",0,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1354],"calls":[]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,546,547,548,549,550,-1,45,551,-1,0,552,553,-1,46,554,-1,0,555,-1,47,556,557,-1,0,558,559,560,561,562,563,564,565,566,567,568,569,570,571,572,573,574,575,576,-1,41,577,-1,0,578,579,580,-1,48,581,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,624,-1,11,98,-1,12,625,-1,11,22,-1,12,626,-1,0,627,628,629,630,631,632,633,634,635,636,-1,55,637,-1,45,638,639,-1,55,22,-1,0,640,-1,56,641,-1,46,642,-1,56,22,-1,0,643,-1,57,644,-1,47,645,-1,57,22,-1,0,646,-1,58,647,-1,49,648,-1,58,22,-1,0,649,650,651,652,653,654,655,656,657,658,659,660,661,662,663,664,665,666,667,668,-1,8,92,-1,9,669,-1,8,22,-1,0,670,-1,51,595,-1,41,671,672,-1,51,22,-1,0,1355,1356,674,675,676,677,678,679,-1,59,680,-1,48,681,-1,59,22,-1,0,682],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1357],"calls":[]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,546,547,548,549,550,-1,45,551,-1,0,552,553,-1,46,554,-1,0,555,-1,47,556,557,-1,0,558,559,560,561,741,742,743,563,564,744,745,746,747,748,749,750,751,752,-1,41,753,-1,0,754,755,756,757,580,-1,48,758,759,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,624,-1,11,98,-1,12,625,-1,11,22,-1,12,626,-1,0,627,628,629,630,631,632,633,634,635,636,-1,55,637,-1,45,638,639,-1,55,22,-1,0,640,-1,56,641,-1,46,642,-1,56,22,-1,0,643,-1,57,644,-1,47,645,-1,57,22,-1,0,646,-1,58,647,-1,49,648,-1,58,22,-1,0,649,650,651,652,653,654,655,656,760,761,762,763,764,765,766,767,768,769,659,660,770,771,772,773,774,775,776,777,778,779,780,781,782,783,784,785,786,787,788,789,-1,8,92,-1,9,790,-1,8,22,-1,0,791,-1,51,595,-1,41,792,-1,51,22,-1,0,1355,1358,794,795,796,797,798,799,-1,59,680,-1,48,800,-1,59,22,-1,0,801],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"pointGlassTint",0,"pointShadow",0,"sphereLobe",0,"areaShadow",0,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1359],"calls":[]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,888,889,890,891,892,893,-1,45,894,-1,0,552,553,-1,46,895,-1,0,555,-1,47,556,896,-1,0,558,897,898,899,900,901,563,564,902,903,904,905,906,907,908,909,910,911,-1,41,912,-1,0,913,914,915,580,-1,48,916,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,917,-1,11,98,-1,12,918,-1,11,22,-1,12,919,-1,0,920,921,922,923,924,925,926,927,928,929,930,-1,55,637,-1,45,931,-1,55,22,-1,0,640,-1,56,641,-1,46,932,-1,56,22,-1,0,643,-1,57,644,-1,47,933,934,-1,57,22,-1,0,646,-1,58,647,-1,49,935,-1,58,22,-1,0,649,936,937,938,653,939,940,941,658,659,660,942,943,944,945,946,947,948,949,950,951,952,953,954,955,-1,8,92,-1,9,956,-1,8,22,-1,0,957,958,-1,51,595,-1,41,959,-1,51,22,-1,0,1355,1360,961,962,963,964,965,678,966,-1,59,680,-1,48,967,-1,59,22,-1,0,968],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1361],"calls":[]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,888,889,890,891,892,893,-1,45,894,-1,0,552,553,-1,46,895,-1,0,555,-1,47,556,896,-1,0,558,897,898,899,900,973,974,975,976,977,564,978,979,980,981,982,983,984,985,986,987,988,-1,41,989,-1,0,990,991,992,580,-1,48,993,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,917,-1,11,98,-1,12,918,-1,11,22,-1,12,919,-1,0,920,921,922,923,924,925,926,927,928,929,930,-1,55,637,-1,45,931,-1,55,22,-1,0,640,-1,56,641,-1,46,932,-1,56,22,-1,0,643,-1,57,644,-1,47,933,934,-1,57,22,-1,0,646,-1,58,647,-1,49,935,-1,58,22,-1,0,649,936,937,938,653,939,940,994,995,762,763,996,997,998,766,999,1000,1001,659,660,1002,771,1003,1004,1005,1006,1007,1008,1009,1010,1011,1012,778,1013,1014,1015,1016,1017,1018,-1,8,92,-1,9,1019,-1,8,22,-1,0,1020,1021,-1,51,595,-1,41,1022,-1,51,22,-1,0,1355,1362,1024,1025,1026,1027,1028,-1,59,680,-1,48,1029,-1,59,22,-1,0,1030],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"pointGlassTint",0,"pointShadow",0,"sphereLobe",0,"areaShadow",0,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1363],"calls":[]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,1066,1067,1068,1069,1070,1071,1072,1073,1074,1075,1076,-1,45,1077,-1,0,552,553,-1,46,1078,-1,0,555,-1,47,556,1079,-1,0,558,1080,1081,1082,1083,1084,563,564,1085,1086,1087,1088,1089,1090,1091,909,1092,1093,-1,41,1094,-1,0,1095,1096,580,-1,48,1097,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,1098,1099,1100,-1,11,98,-1,12,1101,1102,-1,11,22,-1,12,1103,-1,0,1104,1105,1106,1107,1108,1109,1110,1111,1112,1113,1114,1115,1116,1117,1118,1119,-1,55,637,-1,45,1120,1121,-1,55,22,-1,0,640,-1,56,641,-1,46,1122,-1,56,22,-1,0,643,-1,57,644,-1,47,1123,-1,57,22,-1,0,646,-1,58,647,-1,49,1124,-1,58,22,-1,0,649,1125,1126,1127,1128,1129,653,1130,658,659,660,1131,1132,1133,1134,1135,1136,1137,1138,1139,1140,1141,1142,-1,8,92,-1,9,1143,1144,-1,8,22,-1,0,1145,-1,51,595,-1,41,1146,-1,51,22,-1,0,1355,1364,1148,1149,1150,-1,59,680,-1,48,1151,-1,59,22,-1,0,1152],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1365],"calls":[]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,1066,1067,1068,1069,1070,1071,1072,1073,1074,1075,1076,-1,45,1077,-1,0,552,553,-1,46,1078,-1,0,555,-1,47,556,1079,-1,0,558,1080,1081,1082,1083,1155,1156,1157,1158,564,1159,1160,1161,1162,1163,1164,1165,1166,1167,-1,41,1168,-1,0,1169,1170,1171,580,-1,48,1172,1173,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,1098,1099,1100,-1,11,98,-1,12,1101,1102,-1,11,22,-1,12,1103,-1,0,1104,1105,1106,1107,1108,1109,1110,1111,1112,1113,1114,1115,1116,1117,1118,1119,-1,55,637,-1,45,1120,1121,-1,55,22,-1,0,640,-1,56,641,-1,46,1122,-1,56,22,-1,0,643,-1,57,644,-1,47,1123,-1,57,22,-1,0,646,-1,58,647,-1,49,1124,-1,58,22,-1,0,649,1125,1126,1127,1128,1129,653,1174,1175,762,763,1176,1177,766,1178,1179,1180,659,660,1181,771,1182,1183,1184,1185,1186,1187,1188,778,1189,1190,1191,1192,1193,1194,1195,1196,1197,1198,1199,1200,1201,-1,8,92,-1,9,1202,-1,8,22,-1,0,1203,-1,51,595,-1,41,1204,-1,51,22,-1,0,1355,1366,1206,1207,1208,1209,678,1210,-1,59,680,-1,48,1211,-1,59,22,-1,0,1212],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"pointGlassTint",0,"pointShadow",0,"sphereLobe",0,"areaShadow",0,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1367],"calls":[]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,1215,1216,1217,1218,1219,1220,1221,-1,45,1222,1223,-1,0,552,553,-1,46,1224,-1,0,555,-1,47,556,1225,-1,0,558,1226,1227,1228,1229,563,564,1230,1231,1232,1233,1234,1235,1236,1237,1238,1239,1240,-1,41,1241,-1,0,1242,1243,580,-1,48,1244,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,1245,1246,1247,-1,11,98,-1,12,1248,-1,11,22,-1,12,1249,1250,-1,0,1251,1252,1253,1254,1255,1256,1257,1258,1259,-1,55,637,-1,45,1260,1261,-1,55,22,-1,0,640,-1,56,641,-1,46,1262,-1,56,22,-1,0,643,-1,57,644,-1,47,1263,-1,57,22,-1,0,646,-1,58,647,-1,49,1264,-1,58,22,-1,0,649,1265,1266,1267,1268,1269,1270,653,1271,1272,1273,1274,1275,1276,658,659,660,1277,1278,1279,1280,1281,1282,1283,1284,1285,1286,1287,1288,1289,-1,8,92,-1,9,1290,-1,8,22,-1,0,1291,-1,51,595,-1,41,1292,1293,-1,51,22,-1,0,1355,1368,1295,1296,1297,1298,-1,59,680,-1,48,1299,-1,59,22,-1,0,1300,188],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"sphereLobe",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1369],"calls":[]},{"name":"main_1","body":[-1,0,519,-1,12,520,-1,40,521,-1,0,522,-1,41,523,-1,0,524,525,-1,12,526,-1,0,527,528,529,530,531,532,533,-1,41,534,-1,42,535,-1,0,536,537,538,-1,41,539,-1,43,540,-1,0,541,542,543,-1,44,544,-1,0,545,1215,1216,1217,1218,1219,1220,1221,-1,45,1222,1223,-1,0,552,553,-1,46,1224,-1,0,555,-1,47,556,1225,-1,0,558,1226,1227,1228,1303,1304,1305,1306,564,1307,1308,1309,1310,1311,1312,1313,1314,-1,41,1315,-1,0,1316,1317,1318,580,-1,48,1319,-1,0,582,-1,49,583,-1,0,584,585,586,-1,11,98,-1,12,99,-1,11,22,-1,12,587,-1,0,588,-1,11,98,-1,12,422,-1,11,22,-1,12,589,-1,0,590,591,-1,50,592,-1,40,593,-1,50,22,-1,0,594,-1,51,595,-1,41,596,-1,51,22,-1,0,597,598,-1,11,98,-1,12,599,600,-1,11,22,-1,12,601,-1,0,602,603,604,605,-1,51,595,-1,41,606,-1,51,22,-1,0,607,-1,52,608,-1,42,609,-1,52,22,-1,42,610,-1,0,611,612,613,614,615,-1,51,595,-1,41,616,-1,51,22,-1,0,617,-1,53,618,-1,43,619,-1,53,22,-1,43,620,-1,0,621,-1,54,622,-1,44,623,-1,54,22,-1,0,1245,1246,1247,-1,11,98,-1,12,1248,-1,11,22,-1,12,1249,1250,-1,0,1251,1252,1253,1254,1255,1256,1257,1258,1259,-1,55,637,-1,45,1260,1261,-1,55,22,-1,0,640,-1,56,641,-1,46,1262,-1,56,22,-1,0,643,-1,57,644,-1,47,1263,-1,57,22,-1,0,646,-1,58,647,-1,49,1264,-1,58,22,-1,0,649,1265,1266,1267,1268,1269,1270,653,1271,1272,1273,1274,1275,1320,1321,762,763,1322,1323,1324,766,1325,1326,659,660,1327,771,1328,1329,1330,1331,1332,1333,778,1334,1335,1336,1337,1338,1339,1340,1341,-1,8,92,-1,9,1342,-1,8,22,-1,0,1343,-1,51,595,-1,41,1344,-1,51,22,-1,0,1355,1370,1346,1347,1348,1349,1350,1351,-1,59,680,-1,48,1352,-1,59,22,-1,0,1353],"calls":[0,"projectSurface",12,"layered",12,"layeredBegin",12,"layeredSpecular",0,"fxClear",40,"fxLoad",40,"fxAnimate",0,"modelSurfaceAt",0,"ditherKeeps",0,"ditherThreshold",41,"overlayCuts",0,"albedoTexel",0,"cutoutAlpha",0,"cutoutShare",0,"cutoutKeeps",12,"layeredColor",0,"ormTexel",0,"fxWeather",0,"fxWindows",0,"normalMapped",41,"overlayWrinkle",42,"detailed",42,"surfaceDetail",0,"grain",0,"surfaceHeight",41,"overlayRimBase",43,"iridescent",43,"iridescentBase",0,"modelOn",0,"modelSeesBehind",0,"modelSurface",44,"baseDecals",0,"modelAlbedoAlone",0,"shadowFactor",0,"sunGlassTint",0,"gridIrradiance",0,"probeGridOutside",0,"ambientHarmonics",12,"layeredAmbient",0,"modelLight",0,"modelAmbient",0,"modelShade",0,"modelSunSpecular",0,"modelBaked",0,"highlightTint",0,"physicalSpecular",0,"physicalLobe",0,"specularLobe",0,"modelReflects",0,"modelReflectNormal",0,"gridRadiance",0,"envBrdfApprox",0,"envSpecularEnergy",0,"modelReflectance",0,"modelEnvironment",0,"modelOver",0,"modelReflected",45,"reflectionAir",45,"reflectionSurfaceOut",46,"driftLightShare",47,"clusterTexel",0,"clusterTexel",0,"areaBarnDoors",0,"areaSignedForm",0,"areaLightAdd",0,"pointGlassTint",0,"pointShadow",0,"sphereLobe",0,"areaShadow",0,"areaGlassTint",0,"driftLightIrradiance",0,"modelIrradiance",0,"emissiveTexel",9,"emissiveMask",0,"fxEmission",41,"overlayGlow",0,"mediumFog",0,"modelDiffuseAlone",0,"modelDiffuseOut",0,"heldLight",0,"skinProfileCode",0,"mediumGlow",0,"mediumColor",0,"applyOutputTransform",48,"reflectionSurfaceOut"]},{"name":"","body":[-1,0,1371],"calls":[]},{"name":"","body":[-1,0,1372],"calls":[]},{"name":"","body":[-1,0,1373],"calls":[]},{"name":"","body":[-1,0,1374],"calls":[]},{"name":"","body":[-1,0,1375],"calls":[]},{"name":"channelBend","body":[-1,0,1376],"calls":[]},{"name":"main_1","body":[-1,0,1377,1378,1379,1380,1381,1382,1383],"calls":[0,"channelBend"]},{"name":"main","body":[-1,0,1384],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,1385],"calls":[]},{"name":"","body":[-1,0,1386],"calls":[]},{"name":"clothFrame","body":[-1,0,1387,1388],"calls":[]},{"name":"clothTexel","body":[-1,0,1389],"calls":[]},{"name":"clothPlace","body":[-1,0,1390,1391,1392,1393,1394,1395],"calls":[0,"clothTexel",0,"clothFrame"]},{"name":"jointMatrix","body":[-1,0,1396],"calls":[]},{"name":"skinMatrix","body":[-1,0,1397,-1,65,1398,-1,0,1399,1400,-1,66,1401,-1,65,1402,1403,-1,66,22,-1,0,1404],"calls":[0,"jointMatrix",65,"jointMatrix"]},{"name":"main_1","body":[-1,0,1377,1405,1379,1406,-1,67,1407,1408,-1,0,1409,1410,1411,1412,-1,68,1413,-1,67,1414,1415,-1,68,22,-1,0,1416,1417,1383],"calls":[0,"skinMatrix",0,"channelBend",67,"clothPlace"]},{"name":"main","body":[-1,0,1418,1419,1420],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,1421],"calls":[]},{"name":"","body":[-1,0,1422],"calls":[]},{"name":"morphOffset","body":[-1,0,1423],"calls":[]},{"name":"main_1","body":[-1,0,1377,1378,1379,1424,1425,1426,1427,1383],"calls":[0,"morphOffset",0,"channelBend"]},{"name":"main","body":[-1,0,1428],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,1429],"calls":[]},{"name":"main_1","body":[-1,0,1377,1405,1379,1406,-1,67,1407,1408,-1,0,1430,-1,68,1413,-1,67,1431,-1,68,22,-1,0,1432,1433,1383],"calls":[0,"morphOffset",0,"skinMatrix",0,"channelBend",67,"clothPlace"]},{"name":"","body":[-1,0,1434],"calls":[]},{"name":"","body":[-1,0,1435],"calls":[]},{"name":"","body":[-1,0,1436],"calls":[]},{"name":"","body":[-1,0,1437],"calls":[]},{"name":"main_1","body":[-1,0,1377,1378,1379,1438,-1,69,1439,-1,0,1409,1440,1441,1442,-1,70,1443,-1,69,1444,-1,70,22,-1,0,1445,1446,1447,1448,1449,1450,-1,70,1443,-1,69,1451,1452,1453,-1,70,22,-1,0,1454,1383],"calls":[]},{"name":"main","body":[-1,0,1455],"calls":[0,"main",0,"main_1"]},{"name":"","body":[-1,0,1456],"calls":[]},{"name":"","body":[-1,0,1457],"calls":[]},{"name":"boneTurn","body":[-1,0,1458],"calls":[]},{"name":"boneAnimate","body":[-1,0,1459,1460,1461,1462],"calls":[0,"boneTurn"]},{"name":"main_1","body":[-1,0,1377,1378,1463,1438,-1,69,1439,-1,0,1409,1464,-1,70,1443,-1,69,1444,-1,70,22,-1,0,1465,1466,1467,1450,-1,70,1443,-1,69,1451,1452,1453,-1,70,22,-1,0,1454,1383],"calls":[0,"boneAnimate"]},{"name":"main","body":[-1,0,1468],"calls":[0,"main",0,"main_1"]}]};

/** One entry per permutation, keyed by the flags that are on. See `variantKey`. */
export const FLAT_FRAG: ReturnType<typeof storedShader> = storedShader(STORE, {
  "none": [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177],
  "pointShadows": [0,178,2,179,180,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,181,182,183,184,185,186,187,188,189,190,191,51,192,193,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,194,177],
  "directionalShadows": [0,195,2,196,197,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,198,199,181,200,201,202,203,186,204,205,206,207,208,209,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,210,211],
  "directionalShadows+pointShadows": [0,212,2,213,214,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,181,182,183,184,185,186,187,188,189,190,191,51,192,193,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,198,199,200,201,202,203,204,205,206,207,208,209,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,215,211],
  "environmentProbe": [0,216,2,3,217,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,182,218,219,220,221,222,223,224,92,93,94,95,96,225,97,98,99,100,101,102,103,104,105,106,107,108,226,227,228,229,230,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,231,177],
  "environmentProbe+pointShadows": [0,232,2,179,233,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,181,182,183,184,185,186,187,188,189,190,191,51,192,193,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,218,219,220,221,222,223,224,92,93,94,95,96,225,97,98,99,100,101,102,103,104,105,106,107,108,226,227,228,229,230,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,234,177],
  "directionalShadows+environmentProbe": [0,235,2,196,236,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,182,218,219,220,221,222,223,224,92,93,94,95,96,225,97,98,99,100,101,102,103,104,105,106,107,108,226,227,228,229,230,198,199,181,200,201,202,203,186,204,205,206,207,208,209,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,237,211],
  "directionalShadows+environmentProbe+pointShadows": [0,238,2,213,239,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,181,182,183,184,185,186,187,188,189,190,191,51,192,193,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,218,219,220,221,222,223,224,92,93,94,95,96,225,97,98,99,100,101,102,103,104,105,106,107,108,226,227,228,229,230,198,199,200,201,202,203,204,205,206,207,208,209,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,240,211],
  "nightEmissive": [0,241,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,242,177],
  "nightEmissive+pointShadows": [0,243,2,179,180,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,181,182,183,184,185,186,187,188,189,190,191,51,192,193,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,244,177],
  "directionalShadows+nightEmissive": [0,245,2,196,197,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,198,199,181,200,201,202,203,186,204,205,206,207,208,209,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,246,211],
  "directionalShadows+nightEmissive+pointShadows": [0,247,2,213,214,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,181,182,183,184,185,186,187,188,189,190,191,51,192,193,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,198,199,200,201,202,203,204,205,206,207,208,209,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,248,211],
  "environmentProbe+nightEmissive": [0,249,2,3,217,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,182,218,219,220,221,222,223,224,92,93,94,95,96,225,97,98,99,100,101,102,103,104,105,106,107,108,226,227,228,229,230,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,250,177],
  "environmentProbe+nightEmissive+pointShadows": [0,251,2,179,233,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,181,182,183,184,185,186,187,188,189,190,191,51,192,193,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,218,219,220,221,222,223,224,92,93,94,95,96,225,97,98,99,100,101,102,103,104,105,106,107,108,226,227,228,229,230,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,252,177],
  "directionalShadows+environmentProbe+nightEmissive": [0,253,2,196,236,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,182,218,219,220,221,222,223,224,92,93,94,95,96,225,97,98,99,100,101,102,103,104,105,106,107,108,226,227,228,229,230,198,199,181,200,201,202,203,186,204,205,206,207,208,209,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,254,211],
  "directionalShadows+environmentProbe+nightEmissive+pointShadows": [0,255,2,213,239,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,181,182,183,184,185,186,187,188,189,190,191,51,192,193,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,218,219,220,221,222,223,224,92,93,94,95,96,225,97,98,99,100,101,102,103,104,105,106,107,108,226,227,228,229,230,198,199,200,201,202,203,204,205,206,207,208,209,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,256,211],
});
/** Each permutation whole, with every switch's code in it. */
export const FLAT_FRAG_WGSL: Readonly<Record<string, string>> = FLAT_FRAG.whole;

/** One entry per permutation, keyed by the flags that are on. See `variantKey`. */
export const FLAT_VERT: ReturnType<typeof storedShader> = storedShader(STORE, {
  "none": [257,258,259,260,261,262,263,264],
  "skinned": [257,258,259,260,265,266,267,268,269,262,270,271,272,273],
  "morphed": [257,274,259,260,275,262,276,277,278],
  "morphed+skinned": [257,274,259,260,265,279,267,268,269,262,270,271,276,280,273],
  "instanced": [281,282,259,260,283,284,285,286],
  "animated+instanced": [281,287,259,260,283,288,289,290,291,292],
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
        "uPeeledShadowEnabled": {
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
        "uPeeledShadowEnabled": {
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
        "uPeeledShadowEnabled": {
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
        "uPeeledShadowEnabled": {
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
        "uPeeledShadowEnabled": {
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
        "uPeeledShadowEnabled": {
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
        "uPeeledShadowEnabled": {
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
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
        "uPeeledShadowEnabled": {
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
      "materialSize": 2608,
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
        "SURFACE_OVERLAY": 16,
        "REFLECTION_SURFACE": 17,
        "REFLECTION_MAPS": 18,
        "WORLD_UVS": 19,
        "LAYERED": 20,
        "LAYER_LOOKS": 21,
        "SURFACE_DETAIL": 22,
        "EMISSIVE_FLOW": 23,
        "IRIDESCENT_OVERLAY": 24,
        "BASE_DECALS": 25
      }
    }
  },
  "flatVert": {
    "none": {
      "uniforms": 0,
      "uniformSize": 112,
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
        "uModel": {
          "offset": 32,
          "size": 64,
          "type": "mat4"
        },
        "uTint": {
          "offset": 96,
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
      "uniformSize": 112,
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
        "uModel": {
          "offset": 32,
          "size": 64,
          "type": "mat4"
        },
        "uTint": {
          "offset": 96,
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
      "uniformSize": 256,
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
        "uModel": {
          "offset": 32,
          "size": 64,
          "type": "mat4"
        },
        "uTint": {
          "offset": 96,
          "size": 12,
          "type": "vec3"
        },
        "uMorphWeights": {
          "offset": 112,
          "size": 128,
          "type": "vec4",
          "length": 8,
          "stride": 16
        },
        "uMorphTargetCount": {
          "offset": 240,
          "size": 4,
          "type": "int"
        },
        "uMorphTextureWidth": {
          "offset": 244,
          "size": 4,
          "type": "int"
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
      "uniformSize": 256,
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
        "uModel": {
          "offset": 32,
          "size": 64,
          "type": "mat4"
        },
        "uTint": {
          "offset": 96,
          "size": 12,
          "type": "vec3"
        },
        "uMorphWeights": {
          "offset": 112,
          "size": 128,
          "type": "vec4",
          "length": 8,
          "stride": 16
        },
        "uMorphTargetCount": {
          "offset": 240,
          "size": 4,
          "type": "int"
        },
        "uMorphTextureWidth": {
          "offset": 244,
          "size": 4,
          "type": "int"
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
      "uniformSize": 32,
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
      "uniformSize": 32,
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
        "uBoneClip": {
          "offset": 24,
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
