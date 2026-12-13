/*
 * Generated from ../oitResolve.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const OIT_RESOLVE_FRAG_WGSL = "@group(0) @binding(32) \nvar uOitAccum_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uOitAccum_s: sampler;\nvar<private> vUv_1: vec2<f32>;\n@group(0) @binding(34) \nvar uOitReveal_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uOitReveal_s: sampler;\nvar<private> fragColor: vec4<f32>;\nfn main_1() {\nvar _accum: vec4<f32>;\nvar _reveal: f32;\nvar _average: vec3<f32>;\n_accum = textureSampleLevel(uOitAccum_t, uOitAccum_s, vUv_1, 0f);\n_reveal = textureSampleLevel(uOitReveal_t, uOitReveal_s, vUv_1, 0f).x;\n_average = (_accum.xyz / vec3(max(_accum[3u], 0.00001f)));\nlet _e = _average;\nfragColor = vec4<f32>(_e.x, _e.y, _e.z, _reveal);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> @location(0) vec4<f32> {\nvUv_1 = vUv;\nmain_1();\nreturn fragColor;\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const OITRESOLVE_BINDINGS = {
  "OIT_RESOLVE_FRAG": {
    "uniforms": null,
    "textures": {
      "uOitAccum": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      },
      "uOitReveal": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      }
    }
  }
} as const;
