/*
 * Generated from ../decalProject.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const DECAL_PROJECT_FRAG_WGSL = "struct Uniforms {\nuDecalDepthToWorld: mat4x4<f32>,\nuWorldToDecal: mat4x4<f32>,\nuDecalEye: vec3<f32>,\nuDecalAxis: vec3<f32>,\nuDecalColor: vec3<f32>,\nuDecalOpacity: f32,\nuDecalFacingCos: f32,\nuDecalSoftness: f32,\nuOutputTransform: i32,\n}\n@group(0) @binding(32) \nvar uDecalDepth_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uDecalDepth_s: sampler;\nvar<private> vUv_1: vec2<f32>;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> fragColor: vec4<f32>;\nfn linearToSrgb(_c: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _low: vec3<f32>;\nvar _high: vec3<f32>;\n_low = ((*_c) * 12.92f);\n_high = ((pow(max((*_c), vec3<f32>(0f, 0f, 0f)), vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));\nreturn mix(_high, _low, step((*_c), vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f)));\n}\nfn main_1() {\nvar _stored: f32;\nvar _world: vec4<f32>;\nvar _point: vec3<f32>;\nvar _plane: vec3<f32>;\nvar _span: f32;\nvar _normal: vec3<f32>;\nvar _local: vec3<f32>;\nvar _box: vec3<f32>;\nvar _inside: vec3<f32>;\nvar _mark: f32;\nvar _radius: f32;\nvar _facing: f32;\nvar _multiply: vec3<f32>;\nvar _param: vec3<f32>;\n_stored = textureSampleLevel(uDecalDepth_t, uDecalDepth_s, vUv_1, 0f).x;\nlet _e = ((vUv_1 * 2f) - vec2(1f));\n_world = (unnamed.uDecalDepthToWorld * vec4<f32>(_e.x, _e.y, _stored, 1f));\n_point = (_world.xyz / vec3(_world[3u]));\n_plane = cross(dpdx(_point), dpdy(_point));\n_span = length(_plane);\nif (_span > 0f) {\n_local = (_plane / vec3(_span));\n} else {\n_local = unnamed.uDecalAxis;\n}\n_normal = _local;\n_normal = (_normal * sign(dot((unnamed.uDecalEye - _point), _normal)));\nlet _e1 = _point;\n_box = (unnamed.uWorldToDecal * vec4<f32>(_e1.x, _e1.y, _e1.z, 1f)).xyz;\n_inside = step(abs(_box), vec3<f32>(1f, 1f, 1f));\n_mark = ((_inside[0u] * _inside[1u]) * _inside[2u]);\n_radius = length(_box.xy);\n_mark = (_mark * (1f - smoothstep((1f - unnamed.uDecalSoftness), 1f, _radius)));\n_facing = dot(_normal, -(unnamed.uDecalAxis));\n_mark = (_mark * smoothstep(unnamed.uDecalFacingCos, min(1f, (unnamed.uDecalFacingCos + 0.25f)), _facing));\n_mark = (_mark * select(1f, 0f, (_stored <= 0f)));\n_multiply = mix(vec3<f32>(1f, 1f, 1f), unnamed.uDecalColor, vec3((_mark * unnamed.uDecalOpacity)));\nlet _e2 = _multiply;\n_param = _multiply;\nlet _e3 = linearToSrgb((&_param));\nlet _e4 = mix(_e2, _e3, vec3(select(0f, 1f, (unnamed.uOutputTransform != 0i))));\nfragColor = vec4<f32>(_e4.x, _e4.y, _e4.z, 1f);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const DECALPROJECT_BINDINGS = {
  "DECAL_PROJECT_FRAG": {
    "uniforms": 1,
    "uniformSize": 192,
    "fields": {
      "uDecalDepthToWorld": {
        "offset": 0,
        "size": 64,
        "type": "mat4"
      },
      "uWorldToDecal": {
        "offset": 64,
        "size": 64,
        "type": "mat4"
      },
      "uDecalEye": {
        "offset": 128,
        "size": 12,
        "type": "vec3"
      },
      "uDecalAxis": {
        "offset": 144,
        "size": 12,
        "type": "vec3"
      },
      "uDecalColor": {
        "offset": 160,
        "size": 12,
        "type": "vec3"
      },
      "uDecalOpacity": {
        "offset": 172,
        "size": 4,
        "type": "float"
      },
      "uDecalFacingCos": {
        "offset": 176,
        "size": 4,
        "type": "float"
      },
      "uDecalSoftness": {
        "offset": 180,
        "size": 4,
        "type": "float"
      },
      "uOutputTransform": {
        "offset": 184,
        "size": 4,
        "type": "int"
      }
    },
    "textures": {
      "uDecalDepth": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      }
    }
  }
} as const;
