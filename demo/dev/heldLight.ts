/**
 * A frame with a few texels in it that are not light, and the passes that average a frame.
 *
 *     /heldLight.html?bad=none      the control: a grey wall, a frosted pane over its right half, bloom
 *     /heldLight.html?bad=nan       four texels of the wall hold a NaN
 *     /heldLight.html?bad=inf       an infinity
 *     /heldLight.html?bad=huge      the half float's largest, 65504
 *     /heldLight.html?bad=negative  -4
 *
 * The texels are written by a registered pass, after the wall and before the pane, which is how a
 * consumer's own pass reaches the frame. **Right is a picture that differs from the control by those
 * texels and a faint halo**; wrong is a block a frosted pane shows across its width, or a saturated
 * square the bloom draws, which is what a NaN did to both until it was held at the reads
 * (`shaders/heldLight.ts`). `&taa=1`, `&dof=0.02`, `&expose=1` and `&recon=1.5` add the other passes
 * that average, and `&frames=64` draws so many and stops, since an average is another picture a frame later.
 * `scripts/held-light-check.mjs` drives it. Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  createEnvironment,
  createRenderer,
} from '../../packages/core/src/index';
import type {
  GlassOptions,
  PassContext,
  PassDefinition,
  PassDevice,
} from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
/** The bits of the half that reaches the target: a quiet NaN, infinity, 65504 and -4, as floats. */
const BITS: Record<string, number> = {
  nan: 0x7fc00000,
  inf: 0x7f800000,
  huge: 0x477fe000,
  negative: 0xc0800000,
};
const bad = ASKED.get('bad') ?? 'none';
const last = Number(ASKED.get('frames') ?? Infinity);
const bits = BITS[bad];

/*
 * Where the texels are, in clip space: two behind the pane, two beside it. Drawn as points, which are
 * one texel of whatever target the pass is handed, so a reconstruction's smaller one needs no size.
 */
const AT = '(0.4, 0.2), (0.6, -0.24), (-0.6, 0.2), (-0.4, -0.24)';

const WGSL = `
@group(0) @binding(0) var<uniform> texel: vec4<f32>;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  var at = array<vec2f, 4>(${AT.replaceAll('(', 'vec2f(')});
  return vec4f(at[i], 0.0, 1.0);
}
@fragment fn fs(@builtin(position) at: vec4f) -> @location(0) vec4f {
  /* Out of a uniform, because a constant that is not a number does not compile. */
  return vec4f(vec3f(texel.x), 1.0);
}`;
const VERTEX = `#version 300 es
void main() {
  vec2 at[4] = vec2[4](${AT.replaceAll('(', 'vec2(')});
  gl_Position = vec4(at[gl_VertexID], 0.0, 1.0);
  gl_PointSize = 1.0;
}`;
const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform uint uBits;
out vec4 fragColour;
void main() { fragColour = vec4(vec3(uintBitsToFloat(uBits)), 1.0); }`;

class BadTexels implements PassDefinition {
  readonly label = 'probe.badTexels';
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private device: GPUDevice | null = null;
  private pipeline: GPURenderPipeline | null = null;
  private group: GPUBindGroup | null = null;

  init(device: PassDevice): void {
    if (device.backend === 'webgl2') {
      const { gl } = device;
      const program = gl.createProgram();
      for (const [type, source] of [
        [gl.VERTEX_SHADER, VERTEX],
        [gl.FRAGMENT_SHADER, FRAGMENT],
      ] as const) {
        const shader = gl.createShader(type) as WebGLShader;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) {
        throw new Error(gl.getProgramInfoLog(program) ?? 'did not link');
      }
      this.gl = gl;
      this.program = program;
      this.vao = gl.createVertexArray();
      return;
    }
    const gpu = device.device;
    this.device = gpu;
    const buffer = gpu.createBuffer({ label: this.label, size: 16, usage: 0x40 | 0x8 });
    gpu.queue.writeBuffer(buffer, 0, new Uint32Array([bits ?? 0, 0, 0, 0]));
    const module = gpu.createShaderModule({ label: this.label, code: WGSL });
    this.pipeline = gpu.createRenderPipeline({
      label: this.label,
      layout: 'auto',
      vertex: { module, entryPoint: 'vs' },
      fragment: { module, entryPoint: 'fs', targets: [{ format: device.format }] },
      primitive: { topology: 'point-list' },
      multisample: { count: device.samples },
      depthStencil: {
        format: device.depthFormat,
        depthWriteEnabled: false,
        depthCompare: 'always',
      },
    });
    this.group = gpu.createBindGroup({
      layout: this.pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer } }],
    });
  }

  draw(context: PassContext): void {
    if (context.backend === 'webgl2') {
      const gl = this.gl as WebGL2RenderingContext;
      gl.useProgram(this.program);
      gl.uniform1ui(gl.getUniformLocation(this.program as WebGLProgram, 'uBits'), bits ?? 0);
      gl.bindVertexArray(this.vao);
      gl.disable(gl.DEPTH_TEST);
      gl.drawArrays(gl.POINTS, 0, 4);
      gl.enable(gl.DEPTH_TEST);
      gl.bindVertexArray(null);
      return;
    }
    const { pass } = context;
    pass.setPipeline(this.pipeline as GPURenderPipeline);
    pass.setBindGroup(0, this.group as GPUBindGroup);
    pass.draw(4);
  }

  dispose(): void {
    this.device = null;
  }
}

const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const stats = document.getElementById('stats') as HTMLElement;
const on = (name: string): boolean => ASKED.get(name) === '1';

async function main(): Promise<void> {
  const { renderer, backend } = await createRenderer(
    canvas,
    { hdrScene: true, bloom: 0.5, bloomThreshold: 1, screenEffects: true, ...askedQuality() },
    DEV_RENDERER,
  );
  renderer.resize();
  const camera = new Camera();
  camera.fovYDeg = 50;
  camera.position[2] = 3;
  camera.lookAt(0, 0, 0);
  const env = createEnvironment({
    directionalColor: [0.9, 0.9, 0.9],
    directionalDir: [0, 0.2, 1],
    ambient: [0.2, 0.2, 0.2],
    ambientGround: [0.2, 0.2, 0.2],
    fogDensity: 0,
  });
  const wall = new MeshBuilder();
  wall.addBox([0, 0, -1], [6, 4, 0.1], [0.45, 0.45, 0.5]);
  const pane = new MeshBuilder();
  pane.addBox([1.1, 0, 0.5], [0.9, 1.1, 0.02], [1, 1, 1]);
  const wallMesh = renderer.createMesh(wall.build());
  const paneMesh = renderer.createMesh(pane.build());
  const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const frosted: GlassOptions = { transmission: 0.95, frost: 0.6, tint: [1, 1, 1] };
  const badTexels = renderer.registerPass(new BadTexels());

  let frames = 0;
  const frame = (): void => {
    camera.updateMatrices(canvas.width / Math.max(canvas.height, 1));
    if (on('expose')) renderer.setAutoExposure(1, 1 / 60);
    /* Focused in front of the wall, so what the lens gathers there is a disc and not a point. */
    renderer.setDepthOfField(2, 0.2);
    renderer.beginFrame([0.02, 0.02, 0.03]);
    renderer.bindMeshPass(camera, env);
    renderer.setMaterial(null);
    renderer.drawMesh(wallMesh, identity);
    if (bits !== undefined) renderer.drawPass(badTexels);
    renderer.bindMeshPass(camera, env);
    renderer.drawTranslucentMesh(paneMesh, identity, 1, { depthWrite: false, glass: frosted });
    renderer.endFrame();
    frames += 1;
    stats.textContent = `${backend} · ${bad} · frame ${frames}`;
    if (frames < last) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

main().catch((error: unknown) => {
  stats.textContent = `failed: ${String(error)}`;
  throw error;
});
