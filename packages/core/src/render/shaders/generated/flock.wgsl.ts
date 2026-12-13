/*
 * Generated from ../flock.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const FLOCK_FRAG_WGSL = "struct Uniforms {\nuTint: vec3<f32>,\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> outColor: vec4<f32>;\nvar<private> vShade_1: f32;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn main_1() {\nvar _param: vec3<f32>;\n_param = (unnamed.uTint * vShade_1);\nlet _e = applyOutputTransform((&_param));\noutColor = vec4<f32>(_e.x, _e.y, _e.z, 1f);\nreturn;\n}\n@fragment \nfn main(@location(0) vShade: f32) -> @location(0) vec4<f32> {\nvShade_1 = vShade;\nmain_1();\nreturn outColor;\n}\n";

export const FLOCK_VERT_WGSL = "struct Uniforms {\nuViewProj: mat4x4<f32>,\nuCenter: vec3<f32>,\nuRadius: f32,\nuHeight: f32,\nuSpeed: f32,\nuTime: f32,\nuCount: f32,\nuScale: f32,\nuWind: vec2<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: f32,\n@builtin(position) gl_Position: vec4<f32>,\n}\nvar<private> aIndex_1: f32;\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> aWing_1: f32;\nvar<private> aCorner_1: vec2<f32>;\nvar<private> vShade: f32;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nfn main_1() {\nvar _id: f32;\nvar _seed: f32;\nvar _spin: f32;\nvar _lift: f32;\nvar _radius: f32;\nvar _rate: f32;\nvar _angle: f32;\nvar _heading: vec3<f32>;\nvar _into: f32;\nvar _driftAngle: f32;\nvar _centre: vec3<f32>;\nvar _forward: vec3<f32>;\nvar _side: vec3<f32>;\nvar _effort: f32;\nvar _beat: f32;\nvar _fold: f32;\nvar _offset: vec3<f32>;\nvar _world: vec3<f32>;\n_id = aIndex_1;\n_seed = (_id + 1f);\n_spin = fract((sin((_seed * 12.9898f)) * 43758.547f));\n_lift = fract((sin((_seed * 78.233f)) * 24634.635f));\n_radius = (unnamed.uRadius * (0.55f + (_spin * 0.5f)));\n_rate = ((unnamed.uSpeed * (0.8f + (_lift * 0.45f))) / max(_radius, 0.001f));\n_angle = ((unnamed.uTime * _rate) + ((_id * 6.2831f) / max(unnamed.uCount, 1f)));\n_heading = vec3<f32>(-(sin(_angle)), 0f, cos(_angle));\n_into = (-(dot(normalize((_heading.xz + vec2<f32>(0.00001f, 0.00001f))), unnamed.uWind)) * 0.06f);\n_driftAngle = (_angle + _into);\n_centre = (unnamed.uCenter + vec3<f32>(((cos(_driftAngle) * _radius) + (unnamed.uWind[0u] * 1.1f)), ((unnamed.uHeight * (0.7f + (_lift * 0.6f))) + (sin(((unnamed.uTime * 0.6f) + _id)) * 1.4f)), ((sin(_driftAngle) * _radius) + (unnamed.uWind[1u] * 1.1f))));\n_forward = vec3<f32>(-(sin(_driftAngle)), 0f, cos(_driftAngle));\n_side = normalize(cross(_forward, vec3<f32>(0f, 1f, 0f)));\n_effort = (1f + (max(_into, 0f) * 22f));\n_beat = ((sin((((unnamed.uTime * (9f + (_spin * 4f))) * _effort) + _id)) * 0.5f) + 0.5f);\n_fold = ((aWing_1 * _beat) * 0.55f);\n_offset = (((_side * (aCorner_1[0u] * unnamed.uScale)) + (_forward * ((aCorner_1[1u] * unnamed.uScale) * 0.6f))) + vec3<f32>(0f, (_fold * unnamed.uScale), 0f));\n_world = (_centre + _offset);\nvShade = (0.55f + (_beat * 0.25f));\nlet _e = _world;\nunnamed_1.gl_Position = (unnamed.uViewProj * vec4<f32>(_e.x, _e.y, _e.z, 1f));\nreturn;\n}\n@vertex \nfn main(@location(2) aIndex: f32, @location(1) aWing: f32, @location(0) aCorner: vec2<f32>) -> VertexOutput {\naIndex_1 = aIndex;\naWing_1 = aWing;\naCorner_1 = aCorner;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(vShade, unnamed_1.gl_Position);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const FLOCK_BINDINGS = {
  "FLOCK_FRAG": {
    "uniforms": 1,
    "uniformSize": 32,
    "fields": {
      "uTint": {
        "offset": 0,
        "size": 12,
        "type": "vec3"
      },
      "uOutputTransform": {
        "offset": 12,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 16,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {}
  },
  "FLOCK_VERT": {
    "uniforms": 0,
    "uniformSize": 112,
    "fields": {
      "uViewProj": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uCenter": {
        "offset": 64,
        "size": 12,
        "type": "vec3"
      },
      "uRadius": {
        "offset": 76,
        "size": 4,
        "type": "float"
      },
      "uHeight": {
        "offset": 80,
        "size": 4,
        "type": "float"
      },
      "uSpeed": {
        "offset": 84,
        "size": 4,
        "type": "float"
      },
      "uTime": {
        "offset": 88,
        "size": 4,
        "type": "float"
      },
      "uCount": {
        "offset": 92,
        "size": 4,
        "type": "float"
      },
      "uScale": {
        "offset": 96,
        "size": 4,
        "type": "float"
      },
      "uWind": {
        "offset": 104,
        "size": 8,
        "type": "vec2"
      }
    },
    "textures": {}
  }
} as const;
