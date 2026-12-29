/**
 * Shows the pixels of a frame that hold no colour: below nought, not a number, or without end.
 *
 * One of those is a black dot where it is drawn, and a black or a white square as wide as the bloom's widest level once bloom has been over it; a temporal resolve keeps it for as long as nothing moves. By the time it is seen, where it came from is gone.
 * So this is drawn last of all, over the frame as the draws have left it, and paints every one of them magenta before bloom and the tone curve come to it.
 *
 * **It is a pass like any of a game's own, so it costs nothing until it is registered**, and it works on both backends: `renderer.registerPass(badPixelsPass())`, and `drawPass` with it right before `endFrame`.
 *
 * What it gives up: a frame of eight bits holds no such value, so without `hdrScene` there is nothing to show, and nothing to be read without `screenEffects`. With several samples a pixel it sees what they come to, in which a small negative sample
 * is lost among bright ones. What would make it wrong is a driver that takes it for granted there is no such number and answers a comparison with that, which is why it looks at the bits.
 */
import type { PassContext, PassDefinition, PassDevice, PrepareContext } from './pass.ts';
import { finishProgram, startProgram } from './shader.ts';

/** How `badPixelsPass` shows a pixel that is no number, and what it takes for one. */
export interface BadPixelsOptions {
  /** How far round each one is painted as well, in pixels, so that a single one is seen from a chair: 2 where nothing is said, at most 8. */
  readonly reach?: number;
  /** How far below nought a colour may be before it counts: 0.001 where nothing is said, which rounding never reaches. */
  readonly below?: number;
}

const VERTEX_GLSL = /* glsl */ `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragmentGlsl = (reach: number, below: number): string => /* glsl */ `#version 300 es
precision highp float;
uniform highp sampler2D uColor;
out vec4 fragColour;
bool isBad(vec3 c) {
  uvec3 bits = floatBitsToUint(c) & 0x7f800000u;
  return any(equal(bits, uvec3(0x7f800000u))) || any(lessThan(c, vec3(-${below.toFixed(6)})));
}
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  ivec2 last = textureSize(uColor, 0) - 1;
  for (int y = -${reach}; y <= ${reach}; y++)
    for (int x = -${reach}; x <= ${reach}; x++)
      if (isBad(texelFetch(uColor, clamp(at + ivec2(x, y), ivec2(0), last), 0).rgb)) {
        fragColour = vec4(1.0, 0.0, 1.0, 1.0);
        return;
      }
  discard;
}`;

const wgsl = (reach: number, below: number): string => /* wgsl */ `
@group(0) @binding(0) var colour: texture_2d<f32>;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0);
}
fn isBad(c: vec3f) -> bool {
  let bits = bitcast<vec3u>(c) & vec3u(0x7f800000u);
  return any(bits == vec3u(0x7f800000u)) || any(c < vec3f(-${below.toFixed(6)}));
}
@fragment fn fs(@builtin(position) at: vec4f) -> @location(0) vec4f {
  let last = vec2i(textureDimensions(colour)) - 1;
  for (var y = -${reach}; y <= ${reach}; y++) {
    for (var x = -${reach}; x <= ${reach}; x++) {
      if (isBad(textureLoad(colour, clamp(vec2i(at.xy) + vec2i(x, y), vec2i(0), last), 0).rgb)) {
        return vec4f(1.0, 0.0, 1.0, 1.0);
      }
    }
  }
  discard;
  return vec4f(0.0);
}`;

/** The pass itself. See above for where it is drawn. */
export function badPixelsPass({ reach = 2, below = 0.001 }: BadPixelsOptions = {}): PassDefinition {
  return new BadPixels(Math.max(0, Math.min(8, Math.round(reach))), Math.max(0, below));
}

class BadPixels implements PassDefinition {
  readonly label = 'bad pixels';
  readonly reads = ['colorSnapshot'] as const;
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private device: GPUDevice | null = null;
  private module: GPUShaderModule | null = null;
  private layout: GPUBindGroupLayout | null = null;
  /** One a target: a reconstructed frame's is another than the scene's. */
  private readonly pipelines = new Map<string, GPURenderPipeline>();
  private group: GPUBindGroup | null = null;
  private grouped: GPUTextureView | null = null;

  constructor(
    private readonly reach: number,
    private readonly below: number,
  ) {}

  init(given: PassDevice): void {
    const { reach, below, label } = this;
    if (given.backend === 'webgl2') {
      this.gl = given.gl;
      const compiling = startProgram(given.gl, VERTEX_GLSL, fragmentGlsl(reach, below), label);
      this.program = finishProgram(given.gl, compiling);
      this.vao = given.gl.createVertexArray();
      return;
    }
    this.device = given.device;
    this.module = given.device.createShaderModule({ label, code: wgsl(reach, below) });
    this.layout = given.device.createBindGroupLayout({
      label,
      entries: [{ binding: 0, visibility: 0x2, texture: { sampleType: 'unfilterable-float' } }],
    });
  }

  prepare(ctx: PrepareContext): void {
    if (ctx.backend !== 'webgpu' || this.device === null || this.layout === null) return;
    const { sceneColor } = ctx;
    if (sceneColor === this.grouped) return;
    this.grouped = sceneColor;
    this.group =
      sceneColor === null
        ? null
        : this.device.createBindGroup({
            label: this.label,
            layout: this.layout,
            entries: [{ binding: 0, resource: sceneColor }],
          });
  }

  draw(ctx: PassContext): void {
    if (ctx.backend === 'webgpu') {
      const pipeline = this.group === null ? null : this.pipelineFor(ctx);
      if (pipeline === null) return;
      ctx.pass.setPipeline(pipeline);
      ctx.pass.setBindGroup(0, this.group);
      ctx.pass.draw(3);
      return;
    }
    const { gl, sceneColor } = ctx;
    if (sceneColor === null || this.program === null) return;
    const isTested = gl.isEnabled(gl.DEPTH_TEST);
    const isBlended = gl.isEnabled(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sceneColor);
    gl.uniform1i(gl.getUniformLocation(this.program, 'uColor'), 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    if (isTested) gl.enable(gl.DEPTH_TEST);
    if (isBlended) gl.enable(gl.BLEND);
  }

  private pipelineFor({
    format,
    depthFormat,
    samples,
  }: PassContext & { backend: 'webgpu' }): GPURenderPipeline | null {
    const { device, module, layout, label } = this;
    if (device === null || module === null || layout === null) return null;
    const key = `${format}/${depthFormat}/${samples}`;
    let pipeline = this.pipelines.get(key);
    if (pipeline === undefined) {
      pipeline = device.createRenderPipeline({
        label,
        layout: device.createPipelineLayout({ label, bindGroupLayouts: [layout] }),
        vertex: { module, entryPoint: 'vs' },
        fragment: { module, entryPoint: 'fs', targets: [{ format }] },
        depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'always' },
        multisample: { count: samples },
      });
      this.pipelines.set(key, pipeline);
    }
    return pipeline;
  }

  dispose(): void {
    this.gl?.deleteProgram(this.program);
    this.gl?.deleteVertexArray(this.vao);
    this.pipelines.clear();
  }
}
