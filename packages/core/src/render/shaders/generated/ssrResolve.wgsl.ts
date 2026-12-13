/*
 * Generated from ../ssrResolve.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const SSR_MATERIAL_RESOLVE_FRAG_WGSL = "struct Uniforms {\nuSsrBlur: vec3<f32>,\n}\n@group(0) @binding(34) \nvar uSsrProbeMap_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uSsrProbeMap_s: sampler;\nvar<private> vUv_1: vec2<f32>;\n@group(0) @binding(36) \nvar uSsrTintMap_t: texture_2d<f32>;\n@group(0) @binding(37) \nvar uSsrTintMap_s: sampler;\n@group(0) @binding(32) \nvar uSsrReflection_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uSsrReflection_s: sampler;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> fragColor: vec4<f32>;\nfn main_1() {\nvar _probe: vec4<f32>;\nvar _tint: vec3<f32>;\nvar _traced: vec4<f32>;\nvar _radius: f32;\nvar _sum: vec4<f32>;\nvar _i: i32;\nvar _angle: f32;\nvar _reach: f32;\nvar _local: f32;\nvar _offset: vec2<f32>;\n_probe = textureSampleLevel(uSsrProbeMap_t, uSsrProbeMap_s, vUv_1, 0f);\n_tint = textureSampleLevel(uSsrTintMap_t, uSsrTintMap_s, vUv_1, 0f).xyz;\n_traced = textureSampleLevel(uSsrReflection_t, uSsrReflection_s, vUv_1, 0f);\n_radius = (_probe[3u] * unnamed.uSsrBlur[2u]);\nif (_radius >= 1f) {\n_sum = _traced;\n_i = 0i;\nloop {\nif (_i < 12i) {\nlet _e = _i;\n_angle = ((f32((_e - (i32(floor((f32(_e) / f32(6i)))) * 6i))) * 1.0471976f) + select(0.5235988f, 0f, (_i < 6i)));\nif (_i < 6i) {\n_local = _radius;\n} else {\n_local = (_radius * 0.5f);\n}\n_reach = _local;\n_offset = ((vec2<f32>(cos(_angle), sin(_angle)) * _reach) * unnamed.uSsrBlur.xy);\n_sum = (_sum + textureSampleLevel(uSsrReflection_t, uSsrReflection_s, (vUv_1 + _offset), 0f));\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_i = (_i + 1i);\n}\n}\n_traced = (_sum / vec4(13f));\n}\nlet _e1 = ((_traced.xyz * _tint) - (_probe.xyz * _traced[3u]));\nfragColor = vec4<f32>(_e1.x, _e1.y, _e1.z, 0f);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

export const SSR_RESOLVE_FRAG_WGSL = "var<private> fragColor: vec4<f32>;\n@group(0) @binding(32) \nvar uSsrReflection_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uSsrReflection_s: sampler;\nvar<private> vUv_1: vec2<f32>;\nfn main_1() {\nfragColor = textureSampleLevel(uSsrReflection_t, uSsrReflection_s, vUv_1, 0f);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const SSRRESOLVE_BINDINGS = {
  "SSR_MATERIAL_RESOLVE_FRAG": {
    "uniforms": 1,
    "uniformSize": 16,
    "fields": {
      "uSsrBlur": {
        "offset": 0,
        "size": 12,
        "type": "vec3"
      }
    },
    "textures": {
      "uSsrReflection": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      },
      "uSsrProbeMap": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      },
      "uSsrTintMap": {
        "texture": 36,
        "sampler": 37,
        "type": "sampler2D"
      }
    }
  },
  "SSR_RESOLVE_FRAG": {
    "uniforms": null,
    "textures": {
      "uSsrReflection": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      }
    }
  }
} as const;
