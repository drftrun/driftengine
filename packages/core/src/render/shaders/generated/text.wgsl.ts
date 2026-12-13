/*
 * Generated from ../text.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const TEXT_FRAG_WGSL = "struct Uniforms {\nuColor: vec3<f32>,\nuGlow: f32,\nuAlpha: f32,\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vNormal_1: vec3<f32>;\nvar<private> vChar_1: f32;\nvar<private> fragColor: vec4<f32>;\nvar<private> vDepth_1: f32;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn main_1() {\nvar _key: vec3<f32>;\nvar _lambert: f32;\nvar _lit: vec3<f32>;\nvar _emissive: vec3<f32>;\nvar _param: vec3<f32>;\n_key = vec3<f32>(-0.3549141f, 0.7098282f, 0.6084241f);\n_lambert = (0.55f + (0.45f * max(dot(normalize(vNormal_1), _key), 0f)));\n_lit = (unnamed.uColor * _lambert);\n_emissive = ((unnamed.uColor * unnamed.uGlow) * (0.45f + (0.55f * vChar_1)));\n_param = (_lit + _emissive);\nlet _e = applyOutputTransform((&_param));\nfragColor = vec4<f32>(_e.x, _e.y, _e.z, unnamed.uAlpha);\nreturn;\n}\n@fragment \nfn main(@location(0) vNormal: vec3<f32>, @location(2) vChar: f32, @location(1) vDepth: f32) -> @location(0) vec4<f32> {\nvNormal_1 = vNormal;\nvChar_1 = vChar;\nvDepth_1 = vDepth;\nmain_1();\nreturn fragColor;\n}\n";

export const TEXT_VERT_WGSL = "struct Uniforms {\nuViewport: vec2<f32>,\nuOrigin: vec2<f32>,\nuCellSize: f32,\nuDepth: f32,\nuReveal: f32,\nuCharCount: f32,\nuCharOffset: f32,\nuSpin: f32,\nuPunch: f32,\nuBob: f32,\nuTime: f32,\nuClipCorrection: mat4x4<f32>,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@builtin(position) gl_Position: vec4<f32>,\n@location(0) member: vec3<f32>,\n@location(1) member_1: f32,\n@location(2) member_2: f32,\n}\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\nvar<private> aCharIndex_1: f32;\nvar<private> aCorner_1: vec3<f32>;\nvar<private> aCell_1: vec2<f32>;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nvar<private> aNormal_1: vec3<f32>;\nvar<private> vNormal: vec3<f32>;\nvar<private> vDepth: f32;\nvar<private> vChar: f32;\nfn rot(_a: ptr<function, f32>) -> mat2x2<f32> {\nvar _s: f32;\nvar _c: f32;\n_s = sin((*_a));\n_c = cos((*_a));\nreturn mat2x2<f32>(vec2<f32>(_c, -(_s)), vec2<f32>(_s, _c));\n}\nfn settle(_t: ptr<function, f32>) -> f32 {\nvar _d: f32;\nif ((*_t) <= 0f) {\nreturn 0f;\n}\nif ((*_t) >= 1f) {\nreturn 1f;\n}\n_d = (1f - (*_t));\nreturn (1f - ((_d * _d) * cos(((*_t) * 12f))));\n}\nfn main_1() {\nvar _span: f32;\nvar _start: f32;\nvar _local: f32;\nvar _eased: f32;\nvar _param: f32;\nvar _spin: f32;\nvar _rise: f32;\nvar _punch: f32;\nvar _local3_: vec3<f32>;\nvar _param1: f32;\nvar _cell: vec2<f32>;\nvar _bob: f32;\nvar _centre: vec2<f32>;\nvar _invDepth: f32;\nvar _screen: vec2<f32>;\nvar _ndc: vec2<f32>;\nvar _depth: f32;\nvar _n: vec3<f32>;\nvar _param2: f32;\n_span = max(unnamed.uCharCount, 1f);\n_start = (((aCharIndex_1 + unnamed.uCharOffset) / _span) * 0.55f);\n_local = clamp(((unnamed.uReveal - _start) / max(0.45f, (1f - _start))), 0f, 1f);\n_param = _local;\nlet _e = settle((&_param));\n_eased = _e;\n_spin = (unnamed.uSpin * (1f - _eased));\n_rise = (((1f - _eased) * unnamed.uCellSize) * 6f);\n_punch = (1f + (unnamed.uPunch * (1f - abs(((_eased * 2f) - 1f)))));\n_local3_ = (((aCorner_1 * unnamed.uCellSize) * 0.5f) * _punch);\n_param1 = _spin;\nlet _e1 = rot((&_param1));\nlet _e2 = (_e1 * _local3_.yz);\n_local3_ = vec3<f32>(_local3_.x, _e2.x, _e2.y);\n_cell = (aCell_1 * unnamed.uCellSize);\n_bob = (sin(((unnamed.uTime * 3.1f) + (aCharIndex_1 * 0.7f))) * unnamed.uBob);\n_centre = ((unnamed.uOrigin + vec2<f32>(_cell[0u], -(_cell[1u]))) + vec2<f32>(0f, (_rise - _bob)));\n_invDepth = (unnamed.uDepth / max(0.001f, (unnamed.uDepth - _local3_[2u])));\n_screen = (_centre + (_local3_.xy * _invDepth));\n_ndc = (((_screen / unnamed.uViewport) * 2f) - vec2(1f));\n_depth = (clamp((-(_local3_[2u]) / max(1f, (unnamed.uCellSize * 2f))), -1f, 1f) * 0.4f);\nunnamed_1.gl_Position = (unnamed.uClipCorrection * vec4<f32>(_ndc[0u], -(_ndc[1u]), _depth, 1f));\n_n = aNormal_1;\n_param2 = _spin;\nlet _e3 = rot((&_param2));\nlet _e4 = (_e3 * _n.yz);\n_n = vec3<f32>(_n.x, _e4.x, _e4.y);\nvNormal = _n;\nvDepth = _local3_[2u];\nvChar = _eased;\nreturn;\n}\n@vertex \nfn main(@location(3) aCharIndex: f32, @location(0) aCorner: vec3<f32>, @location(2) aCell: vec2<f32>, @location(1) aNormal: vec3<f32>) -> VertexOutput {\naCharIndex_1 = aCharIndex;\naCorner_1 = aCorner;\naCell_1 = aCell;\naNormal_1 = aNormal;\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(unnamed_1.gl_Position, vNormal, vDepth, vChar);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const TEXT_BINDINGS = {
  "TEXT_FRAG": {
    "uniforms": 1,
    "uniformSize": 32,
    "fields": {
      "uColor": {
        "offset": 0,
        "size": 12,
        "type": "vec3"
      },
      "uGlow": {
        "offset": 12,
        "size": 4,
        "type": "float"
      },
      "uAlpha": {
        "offset": 16,
        "size": 4,
        "type": "float"
      },
      "uOutputTransform": {
        "offset": 20,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 24,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {}
  },
  "TEXT_VERT": {
    "uniforms": 0,
    "uniformSize": 128,
    "fields": {
      "uViewport": {
        "offset": 0,
        "size": 8,
        "type": "vec2"
      },
      "uOrigin": {
        "offset": 8,
        "size": 8,
        "type": "vec2"
      },
      "uCellSize": {
        "offset": 16,
        "size": 4,
        "type": "float"
      },
      "uDepth": {
        "offset": 20,
        "size": 4,
        "type": "float"
      },
      "uReveal": {
        "offset": 24,
        "size": 4,
        "type": "float"
      },
      "uCharCount": {
        "offset": 28,
        "size": 4,
        "type": "float"
      },
      "uCharOffset": {
        "offset": 32,
        "size": 4,
        "type": "float"
      },
      "uSpin": {
        "offset": 36,
        "size": 4,
        "type": "float"
      },
      "uPunch": {
        "offset": 40,
        "size": 4,
        "type": "float"
      },
      "uBob": {
        "offset": 44,
        "size": 4,
        "type": "float"
      },
      "uTime": {
        "offset": 48,
        "size": 4,
        "type": "float"
      },
      "uClipCorrection": {
        "offset": 64,
        "size": 64,
        "type": "mat4"
      }
    },
    "textures": {}
  }
} as const;
