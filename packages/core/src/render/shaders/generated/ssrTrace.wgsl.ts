/*
 * Generated from ../ssrTrace.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const SSR_TRACE_FRAG_WGSL = "struct Uniforms {\nuSsrDepthToWorld: mat4x4<f32>,\nuSsrViewProj: mat4x4<f32>,\nuWorldToSurface: mat4x4<f32>,\nuSsrEye: vec3<f32>,\nuSsrAxis: vec3<f32>,\nuSsrTint: vec3<f32>,\nuSsrStrength: f32,\nuSsrFresnel: vec2<f32>,\nuSsrFacingCos: f32,\nuSsrReach: f32,\nuSsrThickness: f32,\nuSsrSteps: f32,\nuSsrEdgeFade: f32,\nuSsrMaterial: f32,\nuSsrMaxRoughness: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(32) \nvar uSsrDepth_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uSsrDepth_s: sampler;\nvar<private> vUv_1: vec2<f32>;\n@group(0) @binding(38) \nvar uSsrTintMap_t: texture_2d<f32>;\n@group(0) @binding(39) \nvar uSsrTintMap_s: sampler;\n@group(0) @binding(36) \nvar uSsrProbeMap_t: texture_2d<f32>;\n@group(0) @binding(37) \nvar uSsrProbeMap_s: sampler;\n@group(0) @binding(34) \nvar uSsrScene_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uSsrScene_s: sampler;\nvar<private> fragColor: vec4<f32>;\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn worldAt(_uv: ptr<function, vec2<f32>>, _stored: ptr<function, f32>) -> vec3<f32> {\nvar _world: vec4<f32>;\nlet _e = (((*_uv) * 2f) - vec2(1f));\n_world = (unnamed.uSsrDepthToWorld * vec4<f32>(_e.x, _e.y, (*_stored), 1f));\nreturn (_world.xyz / vec3(_world[3u]));\n}\nfn sceneDistanceAt(_uv: ptr<function, vec2<f32>>) -> f32 {\nvar _stored: f32;\nvar _param: vec2<f32>;\nvar _param1: f32;\n_stored = textureSampleLevel(uSsrDepth_t, uSsrDepth_s, (*_uv), 0f).x;\nif (_stored <= 0f) {\nreturn 1000000000f;\n}\n_param = (*_uv);\n_param1 = _stored;\nlet _e = worldAt((&_param), (&_param1));\nreturn length((_e - unnamed.uSsrEye));\n}\nfn projectPoint(_point: ptr<function, vec3<f32>>, _uv: ptr<function, vec2<f32>>) -> bool {\nvar _clip: vec4<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nlet _e = (*_point);\n_clip = (unnamed.uSsrViewProj * vec4<f32>(_e.x, _e.y, _e.z, 1f));\nif (_clip[3u] <= 0f) {\nreturn false;\n}\n(*_uv) = (((_clip.xy / vec2(_clip[3u])) * 0.5f) + vec2(0.5f));\nlet _e1 = ((*_uv)[0u] >= 0f);\n_phi = _e1;\nif _e1 {\n_phi = ((*_uv)[0u] <= 1f);\n}\nlet _e2 = _phi;\n_phi1 = _e2;\nif _e2 {\n_phi1 = ((*_uv)[1u] >= 0f);\n}\nlet _e3 = _phi1;\n_phi2 = _e3;\nif _e3 {\n_phi2 = ((*_uv)[1u] <= 1f);\n}\nreturn _phi2;\n}\nfn envBrdfApprox(_ndv: ptr<function, f32>, _roughness: ptr<function, f32>) -> vec2<f32> {\nvar _r: vec4<f32>;\nvar _a004_: f32;\n_r = ((vec4<f32>(-1f, -0.0275f, -0.572f, 0.022f) * (*_roughness)) + vec4<f32>(1f, 0.0425f, 1.04f, -0.04f));\n_a004_ = ((min((_r[0u] * _r[0u]), exp2((-9.28f * (*_ndv)))) * _r[0u]) + _r[1u]);\nreturn ((vec2<f32>(-1.04f, 1.04f) * _a004_) + _r.zw);\n}\nfn main_1() {\nvar _stored: f32;\nvar _point: vec3<f32>;\nvar _param: vec2<f32>;\nvar _param1: f32;\nvar _plane: vec3<f32>;\nvar _span: f32;\nvar _normal: vec3<f32>;\nvar _local: vec3<f32>;\nvar _toEye: vec3<f32>;\nvar _box: vec3<f32>;\nvar _inside: vec3<f32>;\nvar _mask: f32;\nvar _facing: f32;\nvar _returned: f32;\nvar _dfg: vec2<f32>;\nvar _param2: f32;\nvar _param3: f32;\nvar _tint: vec3<f32>;\nvar _roughness: f32;\nvar _reflective: f32;\nvar _ceiling: f32;\nvar _found: vec3<f32>;\nvar _weight: f32;\nvar _view: vec3<f32>;\nvar _ray: vec3<f32>;\nvar _steps: f32;\nvar _behind: f32;\nvar _previous: f32;\nvar _hitUv: vec2<f32>;\nvar _hitDistance: f32;\nvar _found_hit: bool;\nvar _i: i32;\nvar _at: f32;\nvar _t: f32;\nvar _sample_point: vec3<f32>;\nvar _uv: vec2<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec2<f32>;\nvar _scene: f32;\nvar _param6: vec2<f32>;\nvar _gap: f32;\nvar _near: f32;\nvar _far: f32;\nvar _refinedUv: vec2<f32>;\nvar _refinedGap: f32;\nvar _refine: i32;\nvar _mid: f32;\nvar _midPoint: vec3<f32>;\nvar _midUv: vec2<f32>;\nvar _param7: vec3<f32>;\nvar _param8: vec2<f32>;\nvar _midScene: f32;\nvar _param9: vec2<f32>;\nvar _midGap: f32;\nvar _edge: f32;\nvar _away: f32;\nvar _reach: f32;\nvar _param10: vec3<f32>;\nvar _param11: f32;\n_stored = textureSampleLevel(uSsrDepth_t, uSsrDepth_s, vUv_1, 0f).x;\n_param = vUv_1;\n_param1 = _stored;\nlet _e = worldAt((&_param), (&_param1));\n_point = _e;\n_plane = cross(dpdx(_point), dpdy(_point));\n_span = length(_plane);\nif (_span > 0f) {\n_local = (_plane / vec3(_span));\n} else {\n_local = -(unnamed.uSsrAxis);\n}\n_normal = _local;\n_toEye = (unnamed.uSsrEye - _point);\n_normal = (_normal * sign(dot(_toEye, _normal)));\nlet _e1 = _point;\n_box = (unnamed.uWorldToSurface * vec4<f32>(_e1.x, _e1.y, _e1.z, 1f)).xyz;\n_inside = step(abs(_box), vec3<f32>(1f, 1f, 1f));\n_mask = ((_inside[0u] * _inside[1u]) * _inside[2u]);\n_facing = dot(_normal, -(unnamed.uSsrAxis));\n_mask = (_mask * smoothstep(unnamed.uSsrFacingCos, min(1f, (unnamed.uSsrFacingCos + 0.25f)), _facing));\n_mask = (_mask * select(1f, 0f, (_stored <= 0f)));\n_returned = unnamed.uSsrStrength;\nif (unnamed.uSsrFresnel[0u] > 0.5f) {\n_param2 = clamp(dot(_normal, normalize(_toEye)), 0f, 1f);\n_param3 = unnamed.uSsrFresnel[1u];\nlet _e2 = envBrdfApprox((&_param2), (&_param3));\n_dfg = _e2;\n_returned = clamp(((unnamed.uSsrStrength * _dfg[0u]) + _dfg[1u]), 0f, 1f);\n}\n_mask = (_mask * _returned);\nif (unnamed.uSsrMaterial > 0.5f) {\n_tint = textureSampleLevel(uSsrTintMap_t, uSsrTintMap_s, vUv_1, 0f).xyz;\n_roughness = textureSampleLevel(uSsrProbeMap_t, uSsrProbeMap_s, vUv_1, 0f).w;\n_reflective = select(0f, 1f, (max(max(_tint[0u], _tint[1u]), _tint[2u]) > 0f));\n_ceiling = max(unnamed.uSsrMaxRoughness, 0.0001f);\n_mask = (_reflective * (1f - smoothstep((_ceiling * 0.75f), _ceiling, _roughness)));\n_mask = (_mask * select(1f, 0f, (_stored <= 0f)));\n}\n_found = vec3<f32>(0f, 0f, 0f);\n_weight = 0f;\nif (_mask > 0f) {\n_view = normalize((_point - unnamed.uSsrEye));\n_ray = reflect(_view, _normal);\n_steps = max(1f, unnamed.uSsrSteps);\n_behind = 0f;\n_previous = 0f;\n_hitUv = vec2<f32>(0f, 0f);\n_hitDistance = 0f;\n_found_hit = false;\n_i = 1i;\nloop {\nif (_i <= 32i) {\nif (f32(_i) > _steps) {\nbreak;\n}\n_at = (f32(_i) / _steps);\n_t = ((unnamed.uSsrReach * _at) * _at);\n_sample_point = (_point + (_ray * _t));\n_param4 = _sample_point;\nlet _e3 = projectPoint((&_param4), (&_param5));\n_uv = _param5;\nif !(_e3) {\nbreak;\n}\n_param6 = _uv;\nlet _e4 = sceneDistanceAt((&_param6));\n_scene = _e4;\n_gap = (length((_sample_point - unnamed.uSsrEye)) - _scene);\nif ((_behind < 0f) && (_gap >= 0f)) {\n_near = _previous;\n_far = _t;\n_refinedUv = _uv;\n_refinedGap = _gap;\n_refine = 0i;\nloop {\nif (_refine < 6i) {\n_mid = ((_near + _far) * 0.5f);\n_midPoint = (_point + (_ray * _mid));\n_param7 = _midPoint;\nlet _e5 = projectPoint((&_param7), (&_param8));\n_midUv = _param8;\nif !(_e5) {\nbreak;\n}\n_param9 = _midUv;\nlet _e6 = sceneDistanceAt((&_param9));\n_midScene = _e6;\n_midGap = (length((_midPoint - unnamed.uSsrEye)) - _midScene);\nif (_midGap >= 0f) {\n_far = _mid;\n_refinedUv = _midUv;\n_refinedGap = _midGap;\n} else {\n_near = _mid;\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_refine = (_refine + 1i);\n}\n}\nif (_refinedGap <= unnamed.uSsrThickness) {\n_found_hit = true;\n_hitUv = _refinedUv;\n_hitDistance = _far;\n}\nbreak;\n}\n_behind = _gap;\n_previous = _t;\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\nif _found_hit {\n_edge = clamp((min(min(_hitUv[0u], (1f - _hitUv[0u])), min(_hitUv[1u], (1f - _hitUv[1u]))) / max(unnamed.uSsrEdgeFade, 0.0001f)), 0f, 1f);\n_away = clamp(((dot(normalize(_ray), _view) + 1f) * 0.5f), 0f, 1f);\n_reach = (1f - clamp((_hitDistance / max(unnamed.uSsrReach, 0.0001f)), 0f, 1f));\n_weight = (((_mask * _edge) * _away) * _reach);\n_param10 = textureSampleLevel(uSsrScene_t, uSsrScene_s, _hitUv, 0f).xyz;\n_param11 = 256f;\nlet _e7 = heldLight((&_param10), (&_param11));\n_found = (_e7 * unnamed.uSsrTint);\n}\n}\nlet _e8 = (_found * _weight);\nfragColor = vec4<f32>(_e8.x, _e8.y, _e8.z, _weight);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const SSRTRACE_BINDINGS = {
  "SSR_TRACE_FRAG": {
    "uniforms": 1,
    "uniformSize": 288,
    "fields": {
      "uSsrDepthToWorld": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uSsrViewProj": {
        "offset": 64,
        "size": 64,
        "type": "mat4"
      },
      "uWorldToSurface": {
        "offset": 128,
        "size": 64,
        "type": "mat4"
      },
      "uSsrEye": {
        "offset": 192,
        "size": 12,
        "type": "vec3"
      },
      "uSsrAxis": {
        "offset": 208,
        "size": 12,
        "type": "vec3"
      },
      "uSsrTint": {
        "offset": 224,
        "size": 12,
        "type": "vec3"
      },
      "uSsrStrength": {
        "offset": 236,
        "size": 4,
        "type": "float"
      },
      "uSsrFresnel": {
        "offset": 240,
        "size": 8,
        "type": "vec2"
      },
      "uSsrFacingCos": {
        "offset": 248,
        "size": 4,
        "type": "float"
      },
      "uSsrReach": {
        "offset": 252,
        "size": 4,
        "type": "float"
      },
      "uSsrThickness": {
        "offset": 256,
        "size": 4,
        "type": "float"
      },
      "uSsrSteps": {
        "offset": 260,
        "size": 4,
        "type": "float"
      },
      "uSsrEdgeFade": {
        "offset": 264,
        "size": 4,
        "type": "float"
      },
      "uSsrMaterial": {
        "offset": 268,
        "size": 4,
        "type": "float"
      },
      "uSsrMaxRoughness": {
        "offset": 272,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uSsrDepth": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      },
      "uSsrScene": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      },
      "uSsrProbeMap": {
        "texture": 36,
        "sampler": 37,
        "type": "sampler2D"
      },
      "uSsrTintMap": {
        "texture": 38,
        "sampler": 39,
        "type": "sampler2D"
      }
    }
  }
} as const;
