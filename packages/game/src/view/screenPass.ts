/**
 * A shader of a game's that covers the screen, as a pass of the renderer's: a picture laid over what was drawn, or the sky
 * behind it. One program on either backend, with a block of numbers and up to four pictures of the game's own.
 */
import { OUTPUT_TRANSFORM_GLSL, REVERSED_DEPTH } from '@driftengine/core';
import type { PassDefinition, PassDevice, PassHandle, RendererApi } from '@driftengine/core';
import type { CompiledShader } from '../shading/compile.ts';
import { HELD } from '../shading/write.ts';

const PICTURES = 4;
const VERTEX = `#version 300 es
out vec2 vAt;
void main() {
  vec2 at = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vAt = at * 0.5 + 0.5;
  gl_Position = vec4(at, 0.0, 1.0);
}`;
/* `far` is put in as the depth a sky is drawn at. */
const VERTEX_WGSL = `
struct Out { @builtin(position) place: vec4<f32>, @location(0) at: vec2<f32> };
@vertex fn main(@builtin(vertex_index) i: u32) -> Out {
  let at = vec2<f32>(select(-1.0, 3.0, i == 1u), select(-1.0, 3.0, i == 2u));
  return Out(vec4<f32>(at, ${REVERSED_DEPTH ? '0.0' : '1.0'}, 1.0), at * 0.5 + 0.5);
}`;

type Gl = Extract<PassDevice, { backend: 'webgl2' }>;
type Gpu = Extract<PassDevice, { backend: 'webgpu' }>;

/** What it is drawn with this frame. The four pictures are null until they have been read. */
export interface ScreenHeld {
  readonly numbers: Float32Array<ArrayBuffer>;
  readonly pictures: (ImageBitmap | null)[];
}

export class ScreenPass {
  readonly held: ScreenHeld = {
    numbers: new Float32Array(HELD * 4),
    pictures: Array.from({ length: PICTURES }, () => null),
  };
  private readonly handle: PassHandle;
  private draws: {
    prepare?(ctx: Parameters<NonNullable<PassDefinition['prepare']>>[0]): void;
    draw(ctx: Parameters<PassDefinition['draw']>[0]): void;
    dispose(): void;
  } | null = null;

  constructor(
    private readonly renderer: RendererApi,
    private readonly shader: CompiledShader,
    report: (message: string) => void,
  ) {
    const sky = shader.kind === 'sky';
    this.handle = renderer.registerPass({
      label: `shader ${shader.type}`,
      ...(sky ? {} : { reads: ['colorSnapshot', 'depthSnapshot'] as const }),
      init: (device) => {
        try {
          this.draws =
            device.backend === 'webgl2'
              ? onGl(device, shader, this.held)
              : onGpu(device, shader, this.held);
        } catch (error) {
          /* One that cannot be drawn is left out, and the game goes on without it. */
          report(
            `${shader.path} cannot be drawn: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      },
      prepare: (ctx) => this.draws?.prepare?.(ctx),
      draw: (ctx) => this.draws?.draw(ctx),
      dispose: () => this.draws?.dispose(),
    });
  }

  get drawable(): boolean {
    return this.draws !== null;
  }

  draw(): void {
    if (this.draws !== null) this.renderer.drawPass(this.handle);
  }

  dispose(): void {
    this.renderer.unregisterPass(this.handle);
    this.draws = null;
  }
}

/** A sky is the last to touch what it covers where no composite comes after it, so it grades itself then. */
const gradedGlsl = (glsl: string): string =>
  glsl
    .replace('out vec4 outColor;', `out vec4 outColor;\n${OUTPUT_TRANSFORM_GLSL}`)
    .replace(
      /outColor = vec4\(max\(sky\(normalize\(way\)\), vec3\(0\.0\)\), 1\.0\);/,
      'outColor = vec4(applyOutputTransform(max(sky(normalize(way)), vec3(0.0))), 1.0);',
    );

function onGl({ gl }: Gl, shader: CompiledShader, held: ScreenHeld) {
  const sky = shader.kind === 'sky';
  const compiled = (type: number, text: string): WebGLShader => {
    const made = gl.createShader(type);
    if (made === null) throw new Error('the browser has no room for another shader');
    gl.shaderSource(made, text);
    gl.compileShader(made);
    if (gl.getShaderParameter(made, gl.COMPILE_STATUS) !== true)
      throw new Error(gl.getShaderInfoLog(made) ?? 'it does not compile');
    return made;
  };
  const program = gl.createProgram();
  const far = `gl_Position = vec4(at, ${REVERSED_DEPTH && gl.getExtension('EXT_clip_control') !== null ? '0.0' : '1.0'}, 1.0);`;
  const parts = [
    compiled(gl.VERTEX_SHADER, sky ? VERTEX.replace(/gl_Position = .*;/, far) : VERTEX),
    compiled(gl.FRAGMENT_SHADER, sky ? gradedGlsl(shader.glsl) : shader.glsl),
  ];
  for (const one of parts) gl.attachShader(program, one);
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true)
    throw new Error(gl.getProgramInfoLog(program) ?? 'it does not link');
  for (const one of parts) gl.deleteShader(one);
  const at = (name: string): WebGLUniformLocation | null => gl.getUniformLocation(program, name);
  const places = {
    held: at('uHeld'),
    grade: at('uOutputTransform'),
    exposure: at('uOutputExposure'),
    scene: at('uScene'),
    depth: at('uDepth'),
    pictures: held.pictures.map((_, i) => at(`uPicture${i}`)),
  };
  const vao = gl.createVertexArray();
  const reversed = REVERSED_DEPTH && gl.getExtension('EXT_clip_control') !== null;
  const textures = held.pictures.map(() => gl.createTexture());
  const loaded: (ImageBitmap | null | undefined)[] = held.pictures.map(() => undefined);
  /** Past those the renderer keeps bound from draw to draw. */
  const UNIT = 4;
  const bind = (
    unit: number,
    texture: WebGLTexture | null,
    place: WebGLUniformLocation | null,
  ): void => {
    gl.activeTexture(gl.TEXTURE0 + UNIT + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(place, UNIT + unit);
  };
  const upload = (i: number, picture: ImageBitmap | null): void => {
    gl.bindTexture(gl.TEXTURE_2D, textures[i] as WebGLTexture);
    if (picture === null)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.SRGB8_ALPHA8,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array(4).fill(255),
      );
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  };
  return {
    draw: (ctx: Parameters<PassDefinition['draw']>[0]): void => {
      if (ctx.backend !== 'webgl2' || (!sky && ctx.sceneColor === null)) return;
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      held.numbers[(8 + 1) * 4 + 2] = sky
        ? (held.numbers[(8 + 1) * 4 + 2] as number)
        : reversed
          ? 1
          : 0;
      gl.uniform4fv(places.held, held.numbers);
      gl.uniform1i(places.grade, ctx.outputTransform);
      gl.uniform1f(places.exposure, ctx.outputExposure);
      held.pictures.forEach((picture, i) => {
        if (places.pictures[i] === null) return;
        bind(2 + i, textures[i] as WebGLTexture, places.pictures[i] ?? null);
        if (loaded[i] === picture) return;
        loaded[i] = picture;
        upload(i, picture);
      });
      if (!sky) {
        bind(0, ctx.sceneColor, places.scene);
        bind(1, ctx.sceneDepth, places.depth);
      }
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
      gl.depthMask(false);
      if (sky) gl.depthFunc(reversed ? gl.GEQUAL : gl.LEQUAL);
      else gl.disable(gl.DEPTH_TEST);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(reversed ? gl.GREATER : gl.LESS);
      gl.depthMask(true);
      for (let i = 0; i < 2 + PICTURES; i += 1) {
        gl.activeTexture(gl.TEXTURE0 + UNIT + i);
        gl.bindTexture(gl.TEXTURE_2D, null);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindVertexArray(null);
    },
    dispose: (): void => {
      gl.deleteProgram(program);
      gl.deleteVertexArray(vao);
      for (const one of textures) gl.deleteTexture(one);
    },
  };
}

const FRAGMENT = 0x2;
/* What a buffer and a texture are for, as the specification numbers them: a page without WebGPU has no names for these. */
const [UNIFORM, WRITTEN] = [0x40, 0x08];
const [BOUND, FILLED, TARGET] = [0x04, 0x02, 0x10];

function onGpu({ device }: Gpu, shader: CompiledShader, held: ScreenHeld) {
  if (shader.wgsl === null) throw new Error('nobody made WebGPU’s half of it');
  const sky = shader.kind === 'sky';
  const label = `shader ${shader.type}`;
  /* A sky is drawn for the mirror, for each side of a photograph and for the eye, all of them in one frame: each has numbers
     of its own, since what is written to one place is what every draw of the frame reads there. */
  const [SLOTS, WIDE] = [32, 256];
  const block = device.createBuffer({ label, size: SLOTS * WIDE, usage: UNIFORM | WRITTEN });
  let slot = 0;
  const texture = (binding: number, sampleType: GPUTextureSampleType): GPUBindGroupLayoutEntry => ({
    binding,
    visibility: FRAGMENT,
    texture: { sampleType },
  });
  const layout = device.createBindGroupLayout({
    label,
    entries: [
      {
        binding: 0,
        visibility: FRAGMENT,
        buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: HELD * 16 },
      },
      { binding: 1, visibility: FRAGMENT, sampler: { type: 'filtering' } },
      texture(2, 'float'),
      texture(3, 'unfilterable-float'),
      ...held.pictures.map((_, i) => texture(4 + i, 'float')),
    ],
  });
  const sampler = device.createSampler({
    magFilter: 'linear',
    minFilter: 'linear',
    addressModeU: 'repeat',
    addressModeV: 'repeat',
  });
  const single = (format: GPUTextureFormat): GPUTexture =>
    device.createTexture({ label, size: [1, 1], format, usage: BOUND | FILLED });
  const blank = single('rgba8unorm');
  device.queue.writeTexture({ texture: blank }, new Uint8Array(4).fill(255), {}, [1, 1]);
  const flat = single('r32float');
  const fragment = device.createShaderModule({
    label,
    /* A texel asked for on one side of an `if` is somebody's choice, and here no level hangs on it. */
    code: `diagnostic(off, derivative_uniformity);\n${shader.wgsl}`,
  });
  const vertex = device.createShaderModule({ label: `${label} vertex`, code: VERTEX_WGSL });
  const pipelines = new Map<string, GPURenderPipeline>();
  const pipelineFor = (
    format: GPUTextureFormat,
    depth: GPUTextureFormat,
    samples: number,
  ): GPURenderPipeline => {
    const key = `${format} ${depth} ${samples}`;
    let made = pipelines.get(key);
    if (made === undefined) {
      made = device.createRenderPipeline({
        label,
        layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
        vertex: { module: vertex, entryPoint: 'main' },
        fragment: { module: fragment, entryPoint: 'main', targets: [{ format }] },
        primitive: { topology: 'triangle-list' },
        depthStencil: {
          format: depth,
          depthWriteEnabled: false,
          depthCompare: sky ? (REVERSED_DEPTH ? 'greater-equal' : 'less-equal') : 'always',
        },
        multisample: { count: samples },
      });
      pipelines.set(key, made);
    }
    return made;
  };
  const pictures: { bitmap: ImageBitmap | null; texture: GPUTexture }[] = held.pictures.map(() => ({
    bitmap: null,
    texture: blank,
  }));
  let group: GPUBindGroup | null = null;
  let [color, depth] = [null, null] as [GPUTextureView | null, GPUTextureView | null];
  const flatView = flat.createView();
  const blankView = blank.createView();
  return {
    prepare: (ctx: Parameters<NonNullable<PassDefinition['prepare']>>[0]): void => {
      if (ctx.backend !== 'webgpu') return;
      let changed = group === null || ctx.sceneColor !== color || ctx.sceneDepth !== depth;
      held.pictures.forEach((bitmap, i) => {
        const one = pictures[i] as (typeof pictures)[number];
        if (one.bitmap === bitmap) return;
        if (one.texture !== blank) one.texture.destroy();
        one.bitmap = bitmap;
        one.texture = blank;
        if (bitmap !== null) {
          const size = [bitmap.width, bitmap.height];
          one.texture = device.createTexture({
            label,
            size,
            format: 'rgba8unorm-srgb',
            usage: BOUND | FILLED | TARGET,
          });
          device.queue.copyExternalImageToTexture(
            { source: bitmap },
            { texture: one.texture },
            size,
          );
        }
        changed = true;
      });
      if (!changed) return;
      [color, depth] = [ctx.sceneColor, ctx.sceneDepth];
      group = device.createBindGroup({
        label,
        layout,
        entries: [
          { binding: 0, resource: { buffer: block, size: HELD * 16 } },
          { binding: 1, resource: sampler },
          { binding: 2, resource: color ?? blankView },
          { binding: 3, resource: depth ?? flatView },
          ...pictures.map((one, i) => ({ binding: 4 + i, resource: one.texture.createView() })),
        ],
      });
    },
    draw: (ctx: Parameters<PassDefinition['draw']>[0]): void => {
      if (ctx.backend !== 'webgpu' || group === null || (!sky && color === null)) return;
      if (!sky) held.numbers[(8 + 1) * 4 + 2] = REVERSED_DEPTH ? 1 : 0;
      device.queue.writeBuffer(block, slot * WIDE, held.numbers);
      ctx.pass.setPipeline(pipelineFor(ctx.format, ctx.depthFormat, ctx.samples));
      ctx.pass.setBindGroup(0, group, [slot * WIDE]);
      slot = (slot + 1) % SLOTS;
      ctx.pass.draw(3);
    },
    dispose: (): void => {
      for (const one of pictures) if (one.texture !== blank) one.texture.destroy();
      for (const one of [blank, flat, block]) one.destroy();
    },
  };
}
