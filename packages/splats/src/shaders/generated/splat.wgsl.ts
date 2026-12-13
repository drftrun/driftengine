/*
 * Generated from ../splat.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const SPLAT_FRAG_WGSL = "struct Uniforms {\nuOutputTransform: i32,\nuOutputExposure: f32,\n}\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vCorner_1: vec2<f32>;\nvar<private> vColor_1: vec4<f32>;\nvar<private> fragColor: vec4<f32>;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn neutralCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: f32;\nvar _local: f32;\nvar _peak: f32;\nvar _held: f32;\n_low = min((*_c)[0u], min((*_c)[1u], (*_c)[2u]));\nif (_low < 0.08f) {\n_local = (_low - ((6.25f * _low) * _low));\n} else {\n_local = 0.04f;\n}\n(*_c) = ((*_c) - vec3(_local));\n_peak = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_peak < 0.76f) {\nreturn (*_c);\n}\n_held = (1f - (0.0576f / (_peak - 0.52f)));\nreturn mix(vec3(_held), ((*_c) * (_held / _peak)), vec3((1f / ((0.15f * (_peak - _held)) + 1f))));\n}\nfn agxCurve(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _x: vec3<f32>;\nvar _x2_: vec3<f32>;\nvar _x4_: vec3<f32>;\n_x = clamp(((log2(max((mat3x3<f32>(vec3<f32>(0.5448121f, 0.1404193f, 0.0888171f), vec3<f32>(0.3737974f, 0.7541078f, 0.1788598f), vec3<f32>(0.081381f, 0.1053967f, 0.7323154f)) * (*_c)), vec3<f32>(0.0000000001f, 0.0000000001f, 0.0000000001f))) + vec3(12.47393f)) / vec3(16.499998f)), vec3(0f), vec3(1f));\n_x2_ = (_x * _x);\n_x4_ = (_x2_ * _x2_);\n_x = ((((((((_x4_ * 15.5f) * _x2_) - ((_x4_ * 40.14f) * _x)) + (_x4_ * 31.96f)) - ((_x2_ * 6.868f) * _x)) + (_x2_ * 0.4298f)) + (_x * 0.1191f)) - vec3(0.00232f));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.6605f, -0.1246f, -0.0182f), vec3<f32>(-0.5876f, 1.1329f, -0.1006f), vec3<f32>(-0.0728f, -0.0083f, 1.1187f)) * pow(max((mat3x3<f32>(vec3<f32>(1.1271006f, -0.1413298f, -0.1413298f), vec3<f32>(-0.1106066f, 1.1578237f, -0.1106066f), vec3<f32>(-0.0164939f, -0.0164939f, 1.2519364f)) * _x), vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f))), vec3(0f), vec3(1f));\n}\nfn highlightShoulder(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _m: f32;\nvar _e: f32;\n_m = max((*_c)[0u], max((*_c)[1u], (*_c)[2u]));\nif (_m <= 0.8f) {\nreturn (*_c);\n}\n_e = (_m - 0.8f);\nreturn ((*_c) * ((0.8f + ((0.2f * _e) / (_e + 0.2f))) / _m));\n}\nfn rrtAndOdtFit(_v: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _a: vec3<f32>;\nvar _b: vec3<f32>;\n_a = (((*_v) * ((*_v) + vec3(0.0245786f))) - vec3(0.000090537f));\n_b = (((*_v) * (((*_v) * 0.983729f) + vec3(0.432951f))) + vec3(0.238081f));\nreturn (_a / _b);\n}\nfn acesFilmic(_x: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\n(*_x) = ((*_x) * unnamed.uOutputExposure);\n_param = (mat3x3<f32>(vec3<f32>(0.59719f, 0.076f, 0.0284f), vec3<f32>(0.35458f, 0.90834f, 0.13383f), vec3<f32>(0.04823f, 0.01566f, 0.83777f)) * (*_x));\nlet _e = rrtAndOdtFit((&_param));\nreturn clamp((mat3x3<f32>(vec3<f32>(1.60475f, -0.10208f, -0.00327f), vec3<f32>(-0.53108f, 1.10813f, -0.07276f), vec3<f32>(-0.07367f, -0.00605f, 1.07602f)) * _e), vec3(0f), vec3(1f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn applyOutputTransform(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _param2: vec3<f32>;\nvar _param3: vec3<f32>;\nvar _param4: vec3<f32>;\nvar _param5: vec3<f32>;\nvar _param6: vec3<f32>;\n_param = (*_c);\n_param1 = 65504f;\nlet _e = heldLight((&_param), (&_param1));\n(*_c) = _e;\nif (unnamed.uOutputTransform == 0i) {\nreturn (*_c);\n}\nif (unnamed.uOutputTransform == 2i) {\n_param2 = (*_c);\nlet _e1 = acesFilmic((&_param2));\n(*_c) = _e1;\n}\nif (unnamed.uOutputTransform == 3i) {\n_param3 = ((*_c) * unnamed.uOutputExposure);\nlet _e2 = highlightShoulder((&_param3));\n(*_c) = _e2;\n}\nif (unnamed.uOutputTransform == 5i) {\n_param4 = ((*_c) * unnamed.uOutputExposure);\nlet _e3 = agxCurve((&_param4));\n(*_c) = _e3;\n}\nif (unnamed.uOutputTransform == 6i) {\n_param5 = ((*_c) * unnamed.uOutputExposure);\nlet _e4 = neutralCurve((&_param5));\n(*_c) = _e4;\n}\n_param6 = (*_c);\nlet _e5 = linearToSrgb((&_param6));\nreturn _e5;\n}\nfn main_1() {\nvar _power: f32;\nvar _alpha: f32;\nvar _colour: vec3<f32>;\nvar _param: vec3<f32>;\n_power = dot(vCorner_1, vCorner_1);\n_alpha = (vColor_1[3u] * exp((-0.5f * _power)));\nif (_alpha < 0.003921569f) {\ndiscard;\n}\n_param = vColor_1.xyz;\nlet _e = applyOutputTransform((&_param));\n_colour = _e;\nlet _e1 = (_colour * _alpha);\nfragColor = vec4<f32>(_e1.x, _e1.y, _e1.z, _alpha);\nreturn;\n}\n@fragment \nfn main(@location(0) vCorner: vec2<f32>, @location(1) vColor: vec4<f32>) -> @location(0) vec4<f32> {\nvCorner_1 = vCorner;\nvColor_1 = vColor;\nmain_1();\nreturn fragColor;\n}\n";

export const SPLAT_VERT_WGSL = "struct Uniforms {\nuSplatCount: i32,\nuSplatStride: i32,\nuSplatTexels: i32,\nuView: mat4x4<f32>,\nuProjection: mat4x4<f32>,\nuViewport: vec2<f32>,\nuModel: mat4x4<f32>,\nuSplatCameraLocal: vec3<f32>,\nuSplatShDegree: i32,\n}\nstruct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@builtin(position) gl_Position: vec4<f32>,\n@location(0) member: vec2<f32>,\n@location(1) member_1: vec4<f32>,\n}\n@group(0) @binding(0) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(16) \nvar uSplatData_t: texture_2d<u32>;\nvar<private> gl_VertexIndex_1: i32;\nvar<private> unnamed_1: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nvar<private> vCorner: vec2<f32>;\nvar<private> vColor: vec4<f32>;\n@group(0) @binding(18) \nvar uSplatOrder_t: texture_2d<u32>;\n@group(0) @binding(17) \nvar uSplatData_s: sampler;\n@group(0) @binding(19) \nvar uSplatOrder_s: sampler;\nfn decodeSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) / vec3(12.92f));\n_high = pow((((*_c) + vec3(0.055f)) / vec3(1.055f)), vec3<f32>(2.4f, 2.4f, 2.4f));\nreturn mix(_high, _low, select(vec3<f32>(0f, 0f, 0f), vec3<f32>(1f, 1f, 1f), ((*_c) <= vec3<f32>(0.04045f, 0.04045f, 0.04045f))));\n}\nfn unpackRgba8(_bits: ptr<function, u32>) -> vec4<f32> {\nreturn (vec4<f32>(f32(((*_bits) & 255u)), f32((((*_bits) >> bitcast<u32>(8i)) & 255u)), f32((((*_bits) >> bitcast<u32>(16i)) & 255u)), f32((((*_bits) >> bitcast<u32>(24i)) & 255u))) / vec4(255f));\n}\nfn viewDependentColour(_sh: ptr<function, vec4<u32>>, _direction: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _scale: f32;\nvar _a: vec4<f32>;\nvar _param: u32;\nvar _b: vec4<f32>;\nvar _param1: u32;\nvar _c: vec4<f32>;\nvar _param2: u32;\nvar _c0_: vec3<f32>;\nvar _c1_: vec3<f32>;\nvar _c2_: vec3<f32>;\n_scale = bitcast<f32>((*_sh)[3u]);\nif (_scale == 0f) {\nreturn vec3<f32>(0f, 0f, 0f);\n}\n_param = (*_sh)[0u];\nlet _e = unpackRgba8((&_param));\n_a = _e;\n_param1 = (*_sh)[1u];\nlet _e1 = unpackRgba8((&_param1));\n_b = _e1;\n_param2 = (*_sh)[2u];\nlet _e2 = unpackRgba8((&_param2));\n_c = _e2;\n_c0_ = ((((vec3<f32>(_a[0u], _a[1u], _a[2u]) * 255f) - vec3(128f)) / vec3(127f)) * _scale);\n_c1_ = ((((vec3<f32>(_a[3u], _b[0u], _b[1u]) * 255f) - vec3(128f)) / vec3(127f)) * _scale);\n_c2_ = ((((vec3<f32>(_b[2u], _b[3u], _c[0u]) * 255f) - vec3(128f)) / vec3(127f)) * _scale);\nreturn ((((_c0_ * -((*_direction)[1u])) + (_c1_ * (*_direction)[2u])) - (_c2_ * (*_direction)[0u])) * 0.48860252f);\n}\nfn fetchTexel(_splat: ptr<function, i32>, _which: ptr<function, i32>) -> vec4<u32> {\nvar _at: i32;\nvar _width: i32;\n_at = (((*_splat) * unnamed.uSplatTexels) + (*_which));\n_width = (unnamed.uSplatStride * unnamed.uSplatTexels);\nlet _e = _at;\nlet _e1 = _width;\nreturn textureLoad(uSplatData_t, vec2<i32>((_e - (i32(floor((f32(_e) / f32(_e1)))) * _e1)), (_at / _width)), 0i);\n}\nfn main_1() {\nvar _vertex: i32;\nvar _slot: i32;\nvar _corner: i32;\nvar _splat: i32;\nvar _texel0_: vec4<u32>;\nvar _param: i32;\nvar _param1: i32;\nvar _texel1_: vec4<u32>;\nvar _param2: i32;\nvar _param3: i32;\nvar _centre: vec3<f32>;\nvar _param4: u32;\nvar _direction: vec3<f32>;\nvar _param5: i32;\nvar _param6: i32;\nvar _param7: vec4<u32>;\nvar _param8: vec3<f32>;\nvar _param9: vec3<f32>;\nvar _c01_: vec2<f32>;\nvar _c23_: vec2<f32>;\nvar _c45_: vec2<f32>;\nvar _sigma: mat3x3<f32>;\nvar _world: vec4<f32>;\nvar _view: vec4<f32>;\nvar _clip: vec4<f32>;\nvar _focalX: f32;\nvar _focalY: f32;\nvar _invZ: f32;\nvar _invZ2_: f32;\nvar _jacobian: mat3x2<f32>;\nvar _rotation: mat3x3<f32>;\nvar _world3_: mat3x3<f32>;\nvar _screen: mat2x2<f32>;\nvar _a: f32;\nvar _b: f32;\nvar _d: f32;\nvar _mid: f32;\nvar _discriminant: f32;\nvar _lambda1_: f32;\nvar _lambda2_: f32;\nvar _major: vec2<f32>;\nvar _minor: vec2<f32>;\nvar _radius1_: f32;\nvar _radius2_: f32;\nvar _offsets: array<vec2<f32>, 6>;\nvar _unit: vec2<f32>;\nvar _offsetPx: vec2<f32>;\nvar _phi: bool;\nvar _phi1: bool;\n_vertex = gl_VertexIndex_1;\n_slot = (_vertex / 6i);\nlet _e = _vertex;\n_corner = (_e - (i32(floor((f32(_e) / f32(6i)))) * 6i));\nif (_slot >= unnamed.uSplatCount) {\nunnamed_1.gl_Position = vec4<f32>(2f, 2f, 2f, 1f);\nvCorner = vec2<f32>(0f, 0f);\nvColor = vec4<f32>(0f, 0f, 0f, 0f);\nreturn;\n}\nlet _e1 = _slot;\nlet _e2 = unnamed.uSplatStride;\n_splat = bitcast<i32>(textureLoad(uSplatOrder_t, vec2<i32>((_e1 - (i32(floor((f32(_e1) / f32(_e2)))) * _e2)), (_slot / unnamed.uSplatStride)), 0i).x);\n_param = _splat;\n_param1 = 0i;\nlet _e3 = fetchTexel((&_param), (&_param1));\n_texel0_ = _e3;\n_param2 = _splat;\n_param3 = 1i;\nlet _e4 = fetchTexel((&_param2), (&_param3));\n_texel1_ = _e4;\n_centre = bitcast<vec3<f32>>(_texel0_.xyz);\n_param4 = _texel0_[3u];\nlet _e5 = unpackRgba8((&_param4));\nvColor = _e5;\nif (unnamed.uSplatShDegree > 0i) {\n_direction = normalize((_centre - unnamed.uSplatCameraLocal));\nlet _e6 = vColor;\n_param5 = _splat;\n_param6 = 2i;\nlet _e7 = fetchTexel((&_param5), (&_param6));\n_param7 = _e7;\n_param8 = _direction;\nlet _e8 = viewDependentColour((&_param7), (&_param8));\nlet _e9 = max((_e6.xyz + _e8), vec3<f32>(0f, 0f, 0f));\nvColor = vec4<f32>(_e9.x, _e9.y, _e9.z, vColor.w);\n}\n_param9 = vColor.xyz;\nlet _e10 = decodeSrgb((&_param9));\nvColor = vec4<f32>(_e10.x, _e10.y, _e10.z, vColor.w);\n_c01_ = unpack2x16float(_texel1_[0u]);\n_c23_ = unpack2x16float(_texel1_[1u]);\n_c45_ = unpack2x16float(_texel1_[2u]);\n_sigma = mat3x3<f32>(vec3<f32>(_c01_[0u], _c01_[1u], _c23_[0u]), vec3<f32>(_c01_[1u], _c23_[1u], _c45_[0u]), vec3<f32>(_c23_[0u], _c45_[0u], _c45_[1u]));\nlet _e11 = _centre;\n_world = (unnamed.uModel * vec4<f32>(_e11.x, _e11.y, _e11.z, 1f));\n_view = (unnamed.uView * _world);\n_clip = (unnamed.uProjection * _view);\nlet _e12 = (_view[2u] > -0.01f);\n_phi = _e12;\nif !(_e12) {\n_phi = (abs(_clip[0u]) > (_clip[3u] * 1.3f));\n}\nlet _e13 = _phi;\n_phi1 = _e13;\nif !(_e13) {\n_phi1 = (abs(_clip[1u]) > (_clip[3u] * 1.3f));\n}\nif _phi1 {\nunnamed_1.gl_Position = vec4<f32>(2f, 2f, 2f, 1f);\nvCorner = vec2<f32>(0f, 0f);\nreturn;\n}\n_focalX = (((unnamed.uProjection[0][0u]) * unnamed.uViewport[0u]) * 0.5f);\n_focalY = (((unnamed.uProjection[1][1u]) * unnamed.uViewport[1u]) * 0.5f);\n_invZ = (1f / _view[2u]);\n_invZ2_ = (_invZ * _invZ);\n_jacobian = mat3x2<f32>(vec2<f32>((_focalX * _invZ), 0f), vec2<f32>(0f, (_focalY * _invZ)), vec2<f32>(((-(_focalX) * _view[0u]) * _invZ2_), ((-(_focalY) * _view[1u]) * _invZ2_)));\nlet _e14 = (unnamed.uView * unnamed.uModel);\n_rotation = mat3x3<f32>(_e14[0].xyz, _e14[1].xyz, _e14[2].xyz);\n_world3_ = ((_rotation * _sigma) * transpose(_rotation));\n_screen = ((_jacobian * _world3_) * transpose(_jacobian));\n_screen[0][0u] = ((_screen[0][0u]) + 0.3f);\n_screen[1][1u] = ((_screen[1][1u]) + 0.3f);\n_a = (_screen[0][0u]);\n_b = (_screen[0][1u]);\n_d = (_screen[1][1u]);\n_mid = (0.5f * (_a + _d));\n_discriminant = sqrt(max(0.1f, ((_mid * _mid) - ((_a * _d) - (_b * _b)))));\n_lambda1_ = (_mid + _discriminant);\n_lambda2_ = (_mid - _discriminant);\nif (_lambda2_ <= 0f) {\nunnamed_1.gl_Position = vec4<f32>(2f, 2f, 2f, 1f);\nvCorner = vec2<f32>(0f, 0f);\nreturn;\n}\n_major = normalize(vec2<f32>(_b, (_lambda1_ - _a)));\n_minor = vec2<f32>(-(_major[1u]), _major[0u]);\n_radius1_ = min((2f * sqrt(_lambda1_)), 512f);\n_radius2_ = min((2f * sqrt(_lambda2_)), 512f);\n_offsets = array<vec2<f32>, 6>(vec2<f32>(-1f, -1f), vec2<f32>(1f, -1f), vec2<f32>(-1f, 1f), vec2<f32>(-1f, 1f), vec2<f32>(1f, -1f), vec2<f32>(1f, 1f));\n_unit = _offsets[_corner];\nvCorner = (_unit * 2f);\n_offsetPx = (((_major * _unit[0u]) * _radius1_) + ((_minor * _unit[1u]) * _radius2_));\nlet _e15 = (_clip.xy + (((_offsetPx / unnamed.uViewport) * 2f) * _clip[3u]));\nunnamed_1.gl_Position = vec4<f32>(_e15.x, _e15.y, _clip[2u], _clip[3u]);\nreturn;\n}\n@vertex \nfn main(@builtin(vertex_index) gl_VertexIndex: u32) -> VertexOutput {\ngl_VertexIndex_1 = i32(gl_VertexIndex);\nmain_1();\nunnamed_1.gl_Position.y = -(unnamed_1.gl_Position.y);\nreturn VertexOutput(unnamed_1.gl_Position, vCorner, vColor);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const SPLAT_BINDINGS = {
  "SPLAT_FRAG": {
    "uniforms": 1,
    "uniformSize": 16,
    "fields": {
      "uOutputTransform": {
        "offset": 0,
        "size": 4,
        "type": "int"
      },
      "uOutputExposure": {
        "offset": 4,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {}
  },
  "SPLAT_VERT": {
    "uniforms": 0,
    "uniformSize": 240,
    "fields": {
      "uSplatCount": {
        "offset": 0,
        "size": 4,
        "type": "int"
      },
      "uSplatStride": {
        "offset": 4,
        "size": 4,
        "type": "int"
      },
      "uSplatTexels": {
        "offset": 8,
        "size": 4,
        "type": "int"
      },
      "uView": {
        "offset": 16,
        "size": 64,
        "type": "mat4"
      },
      "uProjection": {
        "offset": 80,
        "size": 64,
        "type": "mat4"
      },
      "uViewport": {
        "offset": 144,
        "size": 8,
        "type": "vec2"
      },
      "uModel": {
        "offset": 160,
        "size": 64,
        "type": "mat4"
      },
      "uSplatCameraLocal": {
        "offset": 224,
        "size": 12,
        "type": "vec3"
      },
      "uSplatShDegree": {
        "offset": 236,
        "size": 4,
        "type": "int"
      }
    },
    "textures": {
      "uSplatData": {
        "texture": 16,
        "sampler": 17,
        "type": "usampler2D"
      },
      "uSplatOrder": {
        "texture": 18,
        "sampler": 19,
        "type": "usampler2D"
      }
    }
  }
} as const;
