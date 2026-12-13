/*
 * Generated from ../fullscreen.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const FULLSCREEN_VERT_WGSL = "struct gl_PerVertex {\n@builtin(position) gl_Position: vec4<f32>,\ngl_PointSize: f32,\n}\nstruct VertexOutput {\n@location(0) member: vec2<f32>,\n@builtin(position) gl_Position: vec4<f32>,\n}\nvar<private> gl_VertexIndex_1: i32;\nvar<private> vUv: vec2<f32>;\nvar<private> unnamed: gl_PerVertex = gl_PerVertex(vec4<f32>(0f, 0f, 0f, 1f), 1f);\nfn main_1() {\nvar _corner: vec2<f32>;\n_corner = ((vec2<f32>(f32(((gl_VertexIndex_1 << bitcast<u32>(1i)) & 2i)), f32((gl_VertexIndex_1 & 2i))) * 2f) - vec2(1f));\nvUv = ((_corner * 0.5f) + vec2(0.5f));\nlet _e = _corner;\nunnamed.gl_Position = vec4<f32>(_e.x, _e.y, 0f, 1f);\nreturn;\n}\n@vertex \nfn main(@builtin(vertex_index) gl_VertexIndex: u32) -> VertexOutput {\ngl_VertexIndex_1 = i32(gl_VertexIndex);\nmain_1();\nunnamed.gl_Position.y = -(unnamed.gl_Position.y);\nreturn VertexOutput(vUv, unnamed.gl_Position);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const FULLSCREEN_BINDINGS = {
  "FULLSCREEN_VERT": {
    "uniforms": null,
    "textures": {}
  }
} as const;
