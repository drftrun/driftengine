/*
 * Generated from ../ui.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const UI_FRAG_WGSL = "struct Uniforms {\nuGain: f32,\nuReach: f32,\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vPlace_1: vec4<f32>;\n@group(0) @binding(32) \nvar uLetters_t: texture_2d<f32>;\n@group(0) @binding(34) \nvar uPicture_t: texture_2d<f32>;\nvar<private> vUv_1: vec2<f32>;\n@group(0) @binding(33) \nvar uLetters_s: sampler;\nvar<private> vKind_1: vec4<f32>;\n@group(0) @binding(35) \nvar uPicture_s: sampler;\nvar<private> vClip_1: vec4<f32>;\nvar<private> vColor_1: vec4<f32>;\nvar<private> vLine_1: vec4<f32>;\nvar<private> fragColor: vec4<f32>;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn roundBox(_p: ptr<function, vec2<f32>>, _halfSize: ptr<function, vec2<f32>>, _radius: ptr<function, f32>) -> f32 {\nvar _q: vec2<f32>;\n_q = ((abs((*_p)) - (*_halfSize)) + vec2((*_radius)));\nreturn ((min(max(_q[0u], _q[1u]), 0f) + length(max(_q, vec2(0f)))) - (*_radius));\n}\nfn main_1() {\nvar _at: vec2<f32>;\nvar _size: vec2<f32>;\nvar _pixel: f32;\nvar _page: vec2<f32>;\nvar _coloured: vec2<f32>;\nvar _texel: f32;\nvar _far: f32;\nvar _kind: f32;\nvar _picture: vec4<f32>;\nvar _local: vec2<f32>;\nvar _soft: f32;\nvar _away: f32;\nvar _cover: f32;\nvar _local1: f32;\nvar _colour: vec4<f32>;\nvar _halfSize: vec2<f32>;\nvar _d: f32;\nvar _param: vec2<f32>;\nvar _param1: vec2<f32>;\nvar _param2: f32;\nvar _cover1: f32;\nvar _local2: f32;\nvar _inner: f32;\nvar _local3: f32;\nvar _whole: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\n_at = vPlace_1.xy;\n_size = vPlace_1.zw;\n_pixel = max((0.5f * (fwidth(_at[0u]) + fwidth(_at[1u]))), 0.000001f);\n_page = vec2<f32>(vec2<i32>(textureDimensions(uLetters_t, 0i)));\n_coloured = vec2<f32>(vec2<i32>(textureDimensions(uPicture_t, 0i)));\n_texel = max((0.5f * (fwidth(vUv_1[0u]) + fwidth(vUv_1[1u]))), 0.000001f);\n_far = textureSample(uLetters_t, uLetters_s, (vUv_1 / _page)).x;\n_kind = floor((vKind_1[0u] + 0.5f));\nif (_kind == 2f) {\n_local = (vUv_1 / _coloured);\n} else {\n_local = vUv_1;\n}\n_picture = textureSample(uPicture_t, uPicture_s, _local);\nlet _e = (_at[0u] < vClip_1[0u]);\n_phi = _e;\nif !(_e) {\n_phi = (_at[1u] < vClip_1[1u]);\n}\nlet _e1 = _phi;\n_phi1 = _e1;\nif !(_e1) {\n_phi1 = (_at[0u] > vClip_1[2u]);\n}\nlet _e2 = _phi1;\n_phi2 = _e2;\nif !(_e2) {\n_phi2 = (_at[1u] > vClip_1[3u]);\n}\nif _phi2 {\ndiscard;\n}\n_soft = vKind_1[2u];\nif (_kind == 1f) {\n_away = ((((_far - 0.50196f) * 2f) * unnamed.uReach) / _texel);\nif (_soft > 0f) {\n_local1 = smoothstep((0.5f - (0.5f * _soft)), (0.5f + (0.5f * _soft)), _far);\n} else {\n_local1 = clamp(((_away + (vKind_1[1u] / _pixel)) + 0.5f), 0f, 1f);\n}\n_cover = _local1;\nif (vKind_1[1u] > 0f) {\n_cover = (_cover * smoothstep(0f, 0.06f, _far));\n}\nlet _e3 = vColor_1.xyz;\n_colour = ((vec4<f32>(_e3.x, _e3.y, _e3.z, 1f) * vColor_1[3u]) * _cover);\n} else {\nif (_kind == 2f) {\n_colour = (_picture * vColor_1[3u]);\n} else {\n_halfSize = ((_size * 0.5f) - vec2(_soft));\n_param = (_at - (_size * 0.5f));\n_param1 = _halfSize;\n_param2 = vKind_1[3u];\nlet _e4 = roundBox((&_param), (&_param1), (&_param2));\n_d = _e4;\nif (_soft > 0f) {\n_local2 = (1f - smoothstep(-(_soft), _soft, _d));\n} else {\n_local2 = clamp((0.5f - (_d / _pixel)), 0f, 1f);\n}\n_cover1 = _local2;\nif (_kind == 3f) {\nlet _e5 = (_picture.xyz * vColor_1.xyz);\n_colour = (((vec4<f32>(_e5.x, _e5.y, _e5.z, 1f) * _picture[3u]) * vColor_1[3u]) * _cover1);\n} else {\nif (vKind_1[1u] > 0f) {\n_local3 = clamp((0.5f - ((_d + vKind_1[1u]) / _pixel)), 0f, 1f);\n} else {\n_local3 = 1f;\n}\n_inner = _local3;\nlet _e6 = vLine_1.xyz;\nlet _e7 = vColor_1.xyz;\n_colour = (mix((vec4<f32>(_e6.x, _e6.y, _e6.z, 1f) * vLine_1[3u]), (vec4<f32>(_e7.x, _e7.y, _e7.z, 1f) * vColor_1[3u]), vec4(_inner)) * _cover1);\n}\n}\n}\nif (_colour[3u] < 0.00392157f) {\ndiscard;\n}\n_param3 = ((_colour.xyz / vec3(_colour[3u])) * unnamed.uGain);\nlet _e8 = applyOutputTransform((&_param3));\n_whole = _e8;\nlet _e9 = (_whole * _colour[3u]);\nfragColor = vec4<f32>(_e9.x, _e9.y, _e9.z, _colour[3u]);\nreturn;\n}\n@fragment \nfn main(@location(1) vPlace: vec4<f32>, @location(0) vUv: vec2<f32>, @location(5) vKind: vec4<f32>, @location(4) vClip: vec4<f32>, @location(2) vColor: vec4<f32>, @location(3) vLine: vec4<f32>) -> @location(0) vec4<f32> {\nvPlace_1 = vPlace;\nvUv_1 = vUv;\nvKind_1 = vKind;\nvClip_1 = vClip;\nvColor_1 = vColor;\nvLine_1 = vLine;\nmain_1();\nreturn fragColor;\n}\n";

export const UI_VERT_WGSL = "struct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct Uniforms {\nuToClip: mat4x4<f32>,\n}\nstruct VertexOutput {\n@location(0) member: vec2<f32>,\n@location(1) member_1: vec4<f32>,\n@location(2) member_2: vec4<f32>,\n@location(3) member_3: vec4<f32>,\n@location(4) member_4: vec4<f32>,\n@location(5) member_5: vec4<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\nvar<private> gl_VertexIndex_1: i32;\nvar<private> vUv: vec2<f32>;\nvar<private> aUv_1: vec4<f32>;\nvar<private> aEdgeX_1: vec4<f32>;\nvar<private> aEdgeY_1: vec4<f32>;\nvar<private> vPlace: vec4<f32>;\nvar<private> vColor: vec4<f32>;\nvar<private> aColor_1: vec4<f32>;\nvar<private> vLine: vec4<f32>;\nvar<private> aLine_1: vec4<f32>;\nvar<private> vClip: vec4<f32>;\nvar<private> aClip_1: vec4<f32>;\nvar<private> vKind: vec4<f32>;\nvar<private> aKind_1: vec4<f32>;\nvar<private> aCorner_1: vec4<f32>;\nvar<private> unnamed: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\n@group(0) @binding(0) \nvar<uniform> unnamed_1: Uniforms;\nfn main_1() {\nvar _corner: vec2<f32>;\nvar _indexable: array<vec2<f32>, 6>;\nvar _size: vec2<f32>;\nlet _e = gl_VertexIndex_1;\n_indexable = array<vec2<f32>, 6>(vec2<f32>(0f, 0f), vec2<f32>(1f, 0f), vec2<f32>(0f, 1f), vec2<f32>(0f, 1f), vec2<f32>(1f, 0f), vec2<f32>(1f, 1f));\n_corner = _indexable[_e];\nvUv = mix(aUv_1.xy, aUv_1.zw, _corner);\n_size = vec2<f32>(aEdgeX_1[3u], aEdgeY_1[3u]);\nlet _e1 = (_corner * _size);\nlet _e2 = _size;\nvPlace = vec4<f32>(_e1.x, _e1.y, _e2.x, _e2.y);\nvColor = aColor_1;\nvLine = aLine_1;\nvClip = aClip_1;\nlet _e3 = aKind_1.xyz;\nvKind = vec4<f32>(_e3.x, _e3.y, _e3.z, aCorner_1[3u]);\nlet _e4 = ((aCorner_1.xyz + (aEdgeX_1.xyz * _corner[0u])) + (aEdgeY_1.xyz * _corner[1u]));\nunnamed.gl_Position = (unnamed_1.uToClip * vec4<f32>(_e4.x, _e4.y, _e4.z, 1f));\nreturn;\n}\n@vertex \nfn main(@builtin(vertex_index) gl_VertexIndex: u32, @location(3) aUv: vec4<f32>, @location(1) aEdgeX: vec4<f32>, @location(2) aEdgeY: vec4<f32>, @location(4) aColor: vec4<f32>, @location(5) aLine: vec4<f32>, @location(6) aClip: vec4<f32>, @location(7) aKind: vec4<f32>, @location(0) aCorner: vec4<f32>) -> VertexOutput {\ngl_VertexIndex_1 = i32(gl_VertexIndex);\naUv_1 = aUv;\naEdgeX_1 = aEdgeX;\naEdgeY_1 = aEdgeY;\naColor_1 = aColor;\naLine_1 = aLine;\naClip_1 = aClip;\naKind_1 = aKind;\naCorner_1 = aCorner;\nmain_1();\nunnamed.gl_Position.y = -(unnamed.gl_Position.y);\nreturn VertexOutput(vUv, vPlace, vColor, vLine, vClip, vKind, unnamed.gl_Position);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const UI_BINDINGS = {
  "UI_FRAG": {
    "uniforms": 1,
    "uniformSize": 16,
    "fields": {
      "uGain": {
        "offset": 0,
        "size": 4,
        "type": "float"
      },
      "uReach": {
        "offset": 4,
        "size": 4,
        "type": "float"
      },
      "uOutputTransform": {
        "offset": 8,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 12,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uLetters": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      },
      "uPicture": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      }
    }
  },
  "UI_VERT": {
    "uniforms": 0,
    "uniformSize": 64,
    "fields": {
      "uToClip": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      }
    },
    "textures": {}
  }
} as const;
