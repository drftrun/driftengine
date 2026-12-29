/**
 * A pass of your own, drawn into the frame, and a compute definition dispatched before it.
 *
 * A snippet, typechecked with the examples and quoted by the manual's custom passes chapter.
 */
import {
  badPixelsPass,
  emptySceneDepth,
  SCENE_ALPHA_COVERS,
  SCENE_DISTANCE_GLSL,
  SCENE_DISTANCE_WGSL,
  sceneDistanceTerms,
} from '@driftengine/core';
import type {
  Camera,
  ComputeDefinition,
  PassDefinition,
  PassDevice,
  RendererApi,
} from '@driftengine/core';

// #region pass
/** A full-screen wash of colour over the frame, on WebGPU, as the smallest pass that draws. */
const WASH_WGSL = /* wgsl */ `
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let corner = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return vec4f(corner * 2.0 - 1.0, 0.0, 1.0);
}
@fragment fn fs() -> @location(0) vec4f { return vec4f(0.1, 0.0, 0.2, 0.15); }
`;

export function washPass(): PassDefinition {
  let pipeline: GPURenderPipeline | null = null;
  return {
    label: 'wash',
    init(device) {
      if (device.backend !== 'webgpu') return;
      const module = device.device.createShaderModule({ code: WASH_WGSL });
      pipeline = device.device.createRenderPipeline({
        layout: 'auto',
        vertex: { module, entryPoint: 'vs' },
        fragment: {
          module,
          entryPoint: 'fs',
          targets: [
            {
              format: device.format,
              blend: {
                color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
                alpha: SCENE_ALPHA_COVERS,
              },
            },
          ],
        },
        depthStencil: {
          format: device.depthFormat,
          depthWriteEnabled: false,
          depthCompare: 'always',
        },
        multisample: { count: device.samples },
      });
    },
    draw(ctx) {
      if (ctx.backend !== 'webgpu' || pipeline === null) return;
      ctx.pass.setPipeline(pipeline);
      ctx.pass.draw(3);
    },
  };
}
// #endregion

// #region register
/** Registered once; drawn wherever the frame calls `drawPass`; let go when done. */
export function useWash(renderer: RendererApi): { draw(): void; release(): void } {
  const handle = renderer.registerPass(washPass());
  return {
    draw: () => renderer.drawPass(handle),
    release: () => renderer.unregisterPass(handle),
  };
}
// #endregion

// #region bad
/** Paint every pixel magenta that holds no colour. Call what comes back right before `endFrame`. */
export function showBadPixels(renderer: RendererApi): () => void {
  const pass = renderer.registerPass(badPixelsPass());
  return () => renderer.drawPass(pass);
}
// #endregion

// #region distance
const DISTANCE_GLSL = /* glsl */ `#version 300 es
precision highp float;
uniform highp sampler2D uDepth;
uniform highp vec4 uTerms;
uniform vec3 uView; // the picture's width and height, and how many metres are white
out vec4 colour;
${SCENE_DISTANCE_GLSL}
void main() {
  float metres = sceneDistance(uDepth, uTerms, gl_FragCoord.xy / uView.xy);
  colour = vec4(vec3(metres / uView.z), 1.0);
}`;

const DISTANCE_WGSL = /* wgsl */ `
struct View { terms: vec4f, size: vec2f, white: f32 }
@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(1) var depth: texture_2d<f32>;
${SCENE_DISTANCE_WGSL}
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0);
}
@fragment fn fs(@builtin(position) at: vec4f) -> @location(0) vec4f {
  let metres = sceneDistance(depth, view.terms, at.xy / view.size);
  return vec4f(vec3f(metres / view.white), 1.0);
}`;

/** How far away everything is, as grey: black at the lens and white from `white` metres on. */
export function distancePass(renderer: RendererApi, camera: Camera, white: number): PassDefinition {
  const terms = new Float32Array(4);
  const view = new Float32Array(8);
  let device: PassDevice | null = null;
  let program: WebGLProgram | null = null;
  let pipeline: GPURenderPipeline | null = null;
  let uniforms: GPUBuffer | null = null;
  let group: GPUBindGroup | null = null;
  let grouped: GPUTextureView | null = null;
  return {
    label: 'distance',
    reads: ['depthSnapshot'],
    init(given) {
      device = given;
      if (given.backend === 'webgl2') {
        program = linkProgram(given.gl, FULL_SCREEN_GLSL, DISTANCE_GLSL);
        return;
      }
      const module = given.device.createShaderModule({ code: DISTANCE_WGSL });
      uniforms = given.device.createBuffer({ size: 32, usage: 0x40 | 0x08 }); // UNIFORM, COPY_DST
      pipeline = given.device.createRenderPipeline({
        layout: 'auto',
        vertex: { module, entryPoint: 'vs' },
        fragment: { module, entryPoint: 'fs', targets: [{ format: given.format }] },
        depthStencil: {
          format: given.depthFormat,
          depthWriteEnabled: false,
          depthCompare: 'always',
        },
        multisample: { count: given.samples },
      });
    },
    prepare(ctx) {
      if (ctx.backend !== 'webgpu' || device?.backend !== 'webgpu') return;
      if (pipeline === null || uniforms === null) return;
      view.set(sceneDistanceTerms(device, camera.projection, ctx.sceneDepth !== null, terms));
      view[4] = renderer.sceneWidth;
      view[5] = renderer.sceneHeight;
      view[6] = white;
      device.device.queue.writeBuffer(uniforms, 0, view);
      /* A binding cannot be left out, so where there is no depth it is one with nothing in it. */
      const depth = ctx.sceneDepth ?? emptySceneDepth(device.device);
      if (depth === grouped) return;
      grouped = depth;
      group = device.device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uniforms } },
          { binding: 1, resource: depth },
        ],
      });
    },
    draw(ctx) {
      if (ctx.backend === 'webgpu') {
        if (pipeline === null || group === null) return;
        ctx.pass.setPipeline(pipeline);
        ctx.pass.setBindGroup(0, group);
        ctx.pass.draw(3);
        return;
      }
      if (device === null || program === null) return;
      const { gl, sceneDepth } = ctx;
      sceneDistanceTerms(device, camera.projection, sceneDepth !== null, terms);
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sceneDepth);
      gl.uniform1i(gl.getUniformLocation(program, 'uDepth'), 0);
      gl.uniform4fv(gl.getUniformLocation(program, 'uTerms'), terms);
      gl.uniform3f(
        gl.getUniformLocation(program, 'uView'),
        renderer.sceneWidth,
        renderer.sceneHeight,
        white,
      );
      gl.disable(gl.DEPTH_TEST);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST);
    },
  };
}
// #endregion

const FULL_SCREEN_GLSL = /* glsl */ `#version 300 es
void main() {
  gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0, 0.0, 1.0);
}`;

function linkProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram {
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind);
    if (shader === null) throw new Error('no shader could be made: the context is gone');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) !== true)
      throw new Error(gl.getShaderInfoLog(shader) ?? 'a shader did not compile');
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true)
    throw new Error(gl.getProgramInfoLog(program) ?? 'a program did not link');
  return program;
}

// #region compute
/** A buffer of counters cleared on the device every frame, as the smallest compute definition. */
const CLEAR_WGSL = /* wgsl */ `
@group(0) @binding(0) var<storage, read_write> counts: array<u32>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x < arrayLength(&counts)) { counts[id.x] = 0u; }
}
`;

/** `GPUBufferUsage.STORAGE`, spelled as its value: the global exists only in a browser. */
const STORAGE = 0x0080;

export function clearCounters(size: number): ComputeDefinition {
  let pipeline: GPUComputePipeline | null = null;
  let group: GPUBindGroup | null = null;
  return {
    label: 'clear counters',
    init({ device }) {
      const buffer = device.createBuffer({ size: size * 4, usage: STORAGE });
      pipeline = device.createComputePipeline({
        layout: 'auto',
        compute: { module: device.createShaderModule({ code: CLEAR_WGSL }), entryPoint: 'main' },
      });
      group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer } }],
      });
    },
    dispatch({ pass }) {
      if (pipeline === null || group === null) return;
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, group);
      pass.dispatchWorkgroups(Math.ceil(size / 64));
    },
  };
}

/** Only where the backend has compute at all; WebGL2 does not. */
export function startCounters(renderer: RendererApi): (() => void) | null {
  if (!renderer.computeSupported) return null;
  const handle = renderer.registerCompute(clearCounters(4096));
  return () => renderer.dispatchCompute(handle);
}
// #endregion
