/*
 * Generated from ../octahedralResolve.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const OCTAHEDRAL_RESOLVE_FRAG_WGSL = "struct Uniforms {\nuFaceRotation: mat3x3<f32>,\nuFaceIndex: i32,\nuFar: f32,\nuNear: f32,\nuEdge: f32,\n}\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\n@group(0) @binding(32) \nvar uFace_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uFace_s: sampler;\nvar<private> gl_FragDepth: f32 = 0f;\nfn octDecode(_uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _f: vec2<f32>;\nvar _n: vec3<f32>;\nvar _t: f32;\nvar _local: f32;\nvar _local1: f32;\n_f = (((*_uv) * 2f) - vec2(1f));\n_n = vec3<f32>(_f[0u], _f[1u], ((1f - abs(_f[0u])) - abs(_f[1u])));\n_t = max(-(_n[2u]), 0f);\nif (_n[0u] >= 0f) {\n_local = -(_t);\n} else {\n_local = _t;\n}\n_n[0u] = (_n[0u] + _local);\nif (_n[1u] >= 0f) {\n_local1 = -(_t);\n} else {\n_local1 = _t;\n}\n_n[1u] = (_n[1u] + _local1);\nreturn normalize(_n);\n}\nfn main_1() {\nvar _d: vec3<f32>;\nvar _param: vec2<f32>;\nvar _a: vec3<f32>;\nvar _face: i32;\nvar _v: vec3<f32>;\nvar _forward: f32;\nvar _faceUv: vec2<f32>;\nvar _stored: f32;\nvar _ndc: f32;\nvar _faceLocalZ: f32;\nvar _phi: bool;\n_param = (gl_FragCoord_1.xy / vec2(unnamed.uEdge));\nlet _e = octDecode((&_param));\n_d = _e;\n_a = abs(_d);\nlet _e1 = (_a[0u] >= _a[1u]);\n_phi = _e1;\nif _e1 {\n_phi = (_a[0u] >= _a[2u]);\n}\nif _phi {\n_face = select(1i, 0i, (_d[0u] >= 0f));\n} else {\nif (_a[1u] >= _a[2u]) {\n_face = select(3i, 2i, (_d[1u] >= 0f));\n} else {\n_face = select(5i, 4i, (_d[2u] >= 0f));\n}\n}\nif (_face != unnamed.uFaceIndex) {\ndiscard;\n}\n_v = (unnamed.uFaceRotation * _d);\n_forward = -(_v[2u]);\n_faceUv = (((_v.xy / vec2(_forward)) * 0.5f) + vec2(0.5f));\n_stored = textureSampleLevel(uFace_t, uFace_s, _faceUv, 0f).x;\nif (_stored >= 0.9999f) {\ngl_FragDepth = 1f;\nreturn;\n}\n_ndc = ((_stored * 2f) - 1f);\n_faceLocalZ = (((2f * unnamed.uFar) * unnamed.uNear) / ((unnamed.uFar + unnamed.uNear) - (_ndc * (unnamed.uFar - unnamed.uNear))));\ngl_FragDepth = clamp(((_faceLocalZ / _forward) / unnamed.uFar), 0f, 1f);\nreturn;\n}\n@fragment \nfn main(@builtin(position) gl_FragCoord: vec4<f32>) -> @builtin(frag_depth) f32 {\ngl_FragCoord_1 = gl_FragCoord;\nmain_1();\nreturn gl_FragDepth;\n}\n";

export const OCTAHEDRAL_RESOLVE_TINT_FRAG_WGSL = "struct Uniforms {\nuFaceRotation: mat3x3<f32>,\nuFaceIndex: i32,\nuEdge: f32,\n}\nvar<private> gl_FragCoord_1: vec4<f32>;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> outTint: vec4<f32>;\n@group(0) @binding(32) \nvar uFace_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uFace_s: sampler;\nfn octDecode(_uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _f: vec2<f32>;\nvar _n: vec3<f32>;\nvar _t: f32;\nvar _local: f32;\nvar _local1: f32;\n_f = (((*_uv) * 2f) - vec2(1f));\n_n = vec3<f32>(_f[0u], _f[1u], ((1f - abs(_f[0u])) - abs(_f[1u])));\n_t = max(-(_n[2u]), 0f);\nif (_n[0u] >= 0f) {\n_local = -(_t);\n} else {\n_local = _t;\n}\n_n[0u] = (_n[0u] + _local);\nif (_n[1u] >= 0f) {\n_local1 = -(_t);\n} else {\n_local1 = _t;\n}\n_n[1u] = (_n[1u] + _local1);\nreturn normalize(_n);\n}\nfn main_1() {\nvar _d: vec3<f32>;\nvar _param: vec2<f32>;\nvar _a: vec3<f32>;\nvar _face: i32;\nvar _v: vec3<f32>;\nvar _forward: f32;\nvar _faceUv: vec2<f32>;\nvar _phi: bool;\n_param = (gl_FragCoord_1.xy / vec2(unnamed.uEdge));\nlet _e = octDecode((&_param));\n_d = _e;\n_a = abs(_d);\nlet _e1 = (_a[0u] >= _a[1u]);\n_phi = _e1;\nif _e1 {\n_phi = (_a[0u] >= _a[2u]);\n}\nif _phi {\n_face = select(1i, 0i, (_d[0u] >= 0f));\n} else {\nif (_a[1u] >= _a[2u]) {\n_face = select(3i, 2i, (_d[1u] >= 0f));\n} else {\n_face = select(5i, 4i, (_d[2u] >= 0f));\n}\n}\nif (_face != unnamed.uFaceIndex) {\ndiscard;\n}\n_v = (unnamed.uFaceRotation * _d);\n_forward = -(_v[2u]);\n_faceUv = (((_v.xy / vec2(_forward)) * 0.5f) + vec2(0.5f));\noutTint = textureSampleLevel(uFace_t, uFace_s, _faceUv, 0f);\nreturn;\n}\n@fragment \nfn main(@builtin(position) gl_FragCoord: vec4<f32>) -> @location(0) vec4<f32> {\ngl_FragCoord_1 = gl_FragCoord;\nmain_1();\nreturn outTint;\n}\n";

export const OCTAHEDRAL_RESOLVE_VERT_WGSL = "struct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nvar<private> gl_VertexIndex_1: i32;\nvar<private> unnamed: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nfn main_1() {\nvar _p: vec2<f32>;\n_p = vec2<f32>(f32(((gl_VertexIndex_1 << bitcast<u32>(1i)) & 2i)), f32((gl_VertexIndex_1 & 2i)));\nlet _e = ((_p * 2f) - vec2(1f));\nunnamed.gl_Position = vec4<f32>(_e.x, _e.y, 0f, 1f);\nreturn;\n}\n@vertex \nfn main(@builtin(vertex_index) gl_VertexIndex: u32) -> @builtin(position) vec4<f32> {\ngl_VertexIndex_1 = i32(gl_VertexIndex);\nmain_1();\nunnamed.gl_Position.y = -(unnamed.gl_Position.y);\nreturn unnamed.gl_Position;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const OCTAHEDRALRESOLVE_BINDINGS = {
  "OCTAHEDRAL_RESOLVE_FRAG": {
    "uniforms": 1,
    "uniformSize": 64,
    "fields": {
      "uFaceRotation": {
        "offset": 0,
        "size": 48,
        "type": "mat3"
      },
      "uFaceIndex": {
        "offset": 48,
        "size": 4,
        "type": "int"
      },
      "uFar": {
        "offset": 52,
        "size": 4,
        "type": "float"
      },
      "uNear": {
        "offset": 56,
        "size": 4,
        "type": "float"
      },
      "uEdge": {
        "offset": 60,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uFace": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      }
    }
  },
  "OCTAHEDRAL_RESOLVE_TINT_FRAG": {
    "uniforms": 1,
    "uniformSize": 64,
    "fields": {
      "uFaceRotation": {
        "offset": 0,
        "size": 48,
        "type": "mat3"
      },
      "uFaceIndex": {
        "offset": 48,
        "size": 4,
        "type": "int"
      },
      "uEdge": {
        "offset": 52,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uFace": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      }
    }
  },
  "OCTAHEDRAL_RESOLVE_VERT": {
    "uniforms": null,
    "textures": {}
  }
} as const;
