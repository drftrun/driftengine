/*
 * Generated from ../prefilter.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const PREFILTER_FRAG_WGSL = "struct Uniforms {\nuPrefilterEdge: f32,\nuPrefilterIrradiance: f32,\nuPrefilterBox: f32,\nuPrefilterLevel: f32,\nuPrefilterRoughness: f32,\nuPrefilterSamples: f32,\nuPrefilterSourceTexels: f32,\nuPrefilterSourceMaxLod: f32,\n}\nvar<private> vUv_1: vec2<f32>;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> fragColor: vec4<f32>;\n@group(0) @binding(32) \nvar uPrefilterSource_t: texture_cube<f32>;\n@group(0) @binding(33) \nvar uPrefilterSource_s: sampler;\nfn ggxDistribution(_ndh: ptr<function, f32>, _roughness: ptr<function, f32>) -> f32 {\nvar _a: f32;\nvar _a2_: f32;\nvar _d: f32;\n_a = ((*_roughness) * (*_roughness));\n_a2_ = (_a * _a);\n_d = ((((*_ndh) * (*_ndh)) * (_a2_ - 1f)) + 1f);\nreturn (_a2_ / max(((3.1415927f * _d) * _d), 0.00000001f));\n}\nfn importanceSampleGgx(_xi: ptr<function, vec2<f32>>, _n: ptr<function, vec3<f32>>, _roughness: ptr<function, f32>) -> vec3<f32> {\nvar _a: f32;\nvar _phi: f32;\nvar _cosTheta: f32;\nvar _sinTheta: f32;\nvar _h: vec3<f32>;\nvar _up: vec3<f32>;\nvar _tangentX: vec3<f32>;\nvar _tangentY: vec3<f32>;\n_a = ((*_roughness) * (*_roughness));\n_phi = (6.2831855f * (*_xi)[0u]);\n_cosTheta = sqrt(((1f - (*_xi)[1u]) / (1f + (((_a * _a) - 1f) * (*_xi)[1u]))));\n_sinTheta = sqrt((1f - (_cosTheta * _cosTheta)));\n_h = vec3<f32>((_sinTheta * cos(_phi)), (_sinTheta * sin(_phi)), _cosTheta);\n_up = select(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 0f, 1f), vec3((abs((*_n)[2u]) < 0.999f)));\n_tangentX = normalize(cross(_up, (*_n)));\n_tangentY = cross((*_n), _tangentX);\nreturn normalize((((_tangentX * _h[0u]) + (_tangentY * _h[1u])) + ((*_n) * _h[2u])));\n}\nfn importanceSampleCosine(_xi: ptr<function, vec2<f32>>, _n: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _phi: f32;\nvar _cosTheta: f32;\nvar _sinTheta: f32;\nvar _h: vec3<f32>;\nvar _up: vec3<f32>;\nvar _tangentX: vec3<f32>;\nvar _tangentY: vec3<f32>;\n_phi = (6.2831855f * (*_xi)[0u]);\n_cosTheta = sqrt(max((1f - (*_xi)[1u]), 0f));\n_sinTheta = sqrt((*_xi)[1u]);\n_h = vec3<f32>((_sinTheta * cos(_phi)), (_sinTheta * sin(_phi)), _cosTheta);\n_up = select(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 0f, 1f), vec3((abs((*_n)[2u]) < 0.999f)));\n_tangentX = normalize(cross(_up, (*_n)));\n_tangentY = cross((*_n), _tangentX);\nreturn normalize((((_tangentX * _h[0u]) + (_tangentY * _h[1u])) + ((*_n) * _h[2u])));\n}\nfn radicalInverse(_bits: ptr<function, u32>) -> f32 {\n(*_bits) = (((*_bits) << bitcast<u32>(16u)) | ((*_bits) >> bitcast<u32>(16u)));\n(*_bits) = ((((*_bits) & 1431655765u) << bitcast<u32>(1u)) | (((*_bits) & 2863311530u) >> bitcast<u32>(1u)));\n(*_bits) = ((((*_bits) & 858993459u) << bitcast<u32>(2u)) | (((*_bits) & 3435973836u) >> bitcast<u32>(2u)));\n(*_bits) = ((((*_bits) & 252645135u) << bitcast<u32>(4u)) | (((*_bits) & 4042322160u) >> bitcast<u32>(4u)));\n(*_bits) = ((((*_bits) & 16711935u) << bitcast<u32>(8u)) | (((*_bits) & 4278255360u) >> bitcast<u32>(8u)));\nreturn (f32((*_bits)) * 0.00000000023283064f);\n}\nfn octDecode(_uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _f: vec2<f32>;\nvar _n: vec3<f32>;\nvar _t: f32;\nvar _local: f32;\nvar _local1: f32;\n_f = (((*_uv) * 2f) - vec2(1f));\n_n = vec3<f32>(_f[0u], _f[1u], ((1f - abs(_f[0u])) - abs(_f[1u])));\n_t = max(-(_n[2u]), 0f);\nif (_n[0u] >= 0f) {\n_local = -(_t);\n} else {\n_local = _t;\n}\n_n[0u] = (_n[0u] + _local);\nif (_n[1u] >= 0f) {\n_local1 = -(_t);\n} else {\n_local1 = _t;\n}\n_n[1u] = (_n[1u] + _local1);\nreturn normalize(_n);\n}\nfn octWrapUv(_uv: ptr<function, vec2<f32>>) -> vec2<f32> {\nvar _f: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\n_f = (((*_uv) * 2f) - vec2(1f));\nlet _e = (_f[0u] < -1f);\n_phi = _e;\nif !(_e) {\n_phi = (_f[0u] > 1f);\n}\nif _phi {\n_f[0u] = (select(-2f, 2f, (_f[0u] > 0f)) - _f[0u]);\n_f[1u] = -(_f[1u]);\n}\nlet _e1 = (_f[1u] < -1f);\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = (_f[1u] > 1f);\n}\nif _phi1 {\n_f[1u] = (select(-2f, 2f, (_f[1u] > 0f)) - _f[1u]);\n_f[0u] = -(_f[0u]);\n}\nreturn ((_f * 0.5f) + vec2(0.5f));\n}\nfn octInsetDir(_uv: ptr<function, vec2<f32>>, _edge: ptr<function, f32>) -> vec3<f32> {\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\n_param = ((((*_uv) * (*_edge)) - vec2(1f)) / vec2(((*_edge) - 2f)));\nlet _e = octWrapUv((&_param));\n_param1 = _e;\nlet _e1 = octDecode((&_param1));\nreturn _e1;\n}\nfn main_1() {\nvar _n: vec3<f32>;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _texelSolidAngle: f32;\nvar _diffuse: vec3<f32>;\nvar _cosineSamples: i32;\nvar _i: i32;\nvar _xi: vec2<f32>;\nvar _param2: u32;\nvar _l: vec3<f32>;\nvar _param3: vec2<f32>;\nvar _param4: vec3<f32>;\nvar _pdf: f32;\nvar _sampleSolidAngle: f32;\nvar _lod: f32;\nvar _sum: vec3<f32>;\nvar _weight: f32;\nvar _samples: i32;\nvar _i1: i32;\nvar _xi1: vec2<f32>;\nvar _param5: u32;\nvar _h: vec3<f32>;\nvar _param6: vec2<f32>;\nvar _param7: vec3<f32>;\nvar _param8: f32;\nvar _l1: vec3<f32>;\nvar _ndl: f32;\nvar _ndh: f32;\nvar _pdf1: f32;\nvar _param9: f32;\nvar _param10: f32;\nvar _sampleSolidAngle1: f32;\nvar _lod1: f32;\nvar _phi: bool;\n_param = vUv_1;\n_param1 = unnamed.uPrefilterEdge;\nlet _e = octInsetDir((&_param), (&_param1));\n_n = _e;\n_texelSolidAngle = (12.566371f / ((6f * unnamed.uPrefilterSourceTexels) * unnamed.uPrefilterSourceTexels));\nlet _e1 = (unnamed.uPrefilterBox > 0.5f);\n_phi = _e1;\nif _e1 {\n_phi = (unnamed.uPrefilterIrradiance <= 0.5f);\n}\nif _phi {\nlet _e2 = textureSampleLevel(uPrefilterSource_t, uPrefilterSource_s, _n, min(unnamed.uPrefilterLevel, unnamed.uPrefilterSourceMaxLod)).xyz;\nfragColor = vec4<f32>(_e2.x, _e2.y, _e2.z, 1f);\nreturn;\n}\nif (unnamed.uPrefilterIrradiance > 0.5f) {\n_diffuse = vec3<f32>(0f, 0f, 0f);\n_cosineSamples = i32(unnamed.uPrefilterSamples);\n_i = 0i;\nloop {\nif (_i < _cosineSamples) {\nlet _e3 = _i;\nlet _e4 = unnamed.uPrefilterSamples;\n_param2 = bitcast<u32>(_i);\nlet _e5 = radicalInverse((&_param2));\n_xi = vec2<f32>((f32(_e3) / _e4), _e5);\n_param3 = _xi;\n_param4 = _n;\nlet _e6 = importanceSampleCosine((&_param3), (&_param4));\n_l = _e6;\n_pdf = max((dot(_n, _l) / 3.1415927f), 0.0001f);\n_sampleSolidAngle = (1f / (unnamed.uPrefilterSamples * _pdf));\n_lod = clamp((0.5f * log2((_sampleSolidAngle / _texelSolidAngle))), 0f, unnamed.uPrefilterSourceMaxLod);\n_diffuse = (_diffuse + textureSampleLevel(uPrefilterSource_t, uPrefilterSource_s, _l, _lod).xyz);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nlet _e7 = (_diffuse / vec3(max(unnamed.uPrefilterSamples, 1f)));\nfragColor = vec4<f32>(_e7.x, _e7.y, _e7.z, 1f);\nreturn;\n}\nif (unnamed.uPrefilterRoughness <= 0f) {\nlet _e8 = textureSampleLevel(uPrefilterSource_t, uPrefilterSource_s, _n, 0f).xyz;\nfragColor = vec4<f32>(_e8.x, _e8.y, _e8.z, 1f);\nreturn;\n}\n_sum = vec3<f32>(0f, 0f, 0f);\n_weight = 0f;\n_samples = i32(unnamed.uPrefilterSamples);\n_i1 = 0i;\nloop {\nif (_i1 < _samples) {\nlet _e9 = _i1;\nlet _e10 = unnamed.uPrefilterSamples;\n_param5 = bitcast<u32>(_i1);\nlet _e11 = radicalInverse((&_param5));\n_xi1 = vec2<f32>((f32(_e9) / _e10), _e11);\n_param6 = _xi1;\n_param7 = _n;\n_param8 = unnamed.uPrefilterRoughness;\nlet _e12 = importanceSampleGgx((&_param6), (&_param7), (&_param8));\n_h = _e12;\n_l1 = normalize(((_h * (2f * dot(_n, _h))) - _n));\n_ndl = dot(_n, _l1);\nif (_ndl <= 0f) {\ncontinue;\n}\n_ndh = max(dot(_n, _h), 0f);\n_param9 = _ndh;\n_param10 = unnamed.uPrefilterRoughness;\nlet _e13 = ggxDistribution((&_param9), (&_param10));\n_pdf1 = max((_e13 * 0.25f), 0.00000001f);\n_sampleSolidAngle1 = (1f / (unnamed.uPrefilterSamples * _pdf1));\n_lod1 = clamp((0.5f * log2((_sampleSolidAngle1 / _texelSolidAngle))), 0f, unnamed.uPrefilterSourceMaxLod);\n_sum = (_sum + (textureSampleLevel(uPrefilterSource_t, uPrefilterSource_s, _l1, _lod1).xyz * _ndl));\n_weight = (_weight + _ndl);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i1 = (_i1 + 1i);\n}\n}\nlet _e14 = (_sum / vec3(max(_weight, 0.0001f)));\nfragColor = vec4<f32>(_e14.x, _e14.y, _e14.z, 1f);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const PREFILTER_BINDINGS = {
  "PREFILTER_FRAG": {
    "uniforms": 1,
    "uniformSize": 32,
    "fields": {
      "uPrefilterEdge": {
        "offset": 0,
        "size": 4,
        "type": "float"
      },
      "uPrefilterIrradiance": {
        "offset": 4,
        "size": 4,
        "type": "float"
      },
      "uPrefilterBox": {
        "offset": 8,
        "size": 4,
        "type": "float"
      },
      "uPrefilterLevel": {
        "offset": 12,
        "size": 4,
        "type": "float"
      },
      "uPrefilterRoughness": {
        "offset": 16,
        "size": 4,
        "type": "float"
      },
      "uPrefilterSamples": {
        "offset": 20,
        "size": 4,
        "type": "float"
      },
      "uPrefilterSourceTexels": {
        "offset": 24,
        "size": 4,
        "type": "float"
      },
      "uPrefilterSourceMaxLod": {
        "offset": 28,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uPrefilterSource": {
        "texture": 32,
        "sampler": 33,
        "type": "samplerCube"
      }
    }
  }
} as const;
