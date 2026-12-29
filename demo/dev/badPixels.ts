/**
 * Pixels that hold no colour, and the pass that shows them: five bands across the middle of an HDR frame, each with one value in every pixel.
 *
 *     /badPixels.html?transform=none&hdr=1&show=1    left to right: not a number, without end, 3 below nought, and then two that are colours: 0.0001 below nought, which rounding makes, and 50. The first three are magenta
 *     /badPixels.html?transform=none&hdr=1&show=0    the frame as it is, which says nothing of what is wrong
 *
 * With `&bloom=1&bloomthreshold=0.5` the frame without the pass is what a game sees: squares of black or white far wider than the pixels they come from. `scripts/pass-reads-check.mjs` reads the first on both backends. Nothing under `src/` may import this.
 */
import {
  badPixelsPass,
  Camera,
  createEnvironment,
  createRenderer,
} from '../../packages/core/src/index';
import type { PassContext, PassDefinition } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

/* As bits, since a language that sees one as a constant says no to it. */
const BANDS = ['0x7fc00000u', '0x7f800000u', '0xc0400000u', '0xb8d1b717u', '0x42480000u'];

const BANDS_GLSL = `#version 300 es
precision highp float;
uniform vec2 uSize;
out vec4 colour;
void main() {
  vec2 at = gl_FragCoord.xy / uSize;
  if (abs(at.y - 0.5) > 0.2) discard;
  uint bits[5] = uint[5](${BANDS.join(', ')});
  colour = vec4(vec3(uintBitsToFloat(bits[int(at.x * 5.0)])), 1.0);
}`;
const VERTEX_GLSL = `#version 300 es
void main() {
  gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0, 0.0, 1.0);
}`;
const bandsWgsl = (width: number, height: number): string => `
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0);
}
@fragment fn fs(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let at = pixel.xy / vec2f(${width}.0, ${height}.0);
  if (abs(at.y - 0.5) > 0.2) { discard; }
  var bits = array<u32, 5>(${BANDS.join(', ')});
  return vec4f(vec3f(bitcast<f32>(bits[i32(at.x * 5.0)])), 1.0);
}`;

function bands(width: number, height: number): PassDefinition {
  let program: WebGLProgram | null = null;
  let pipeline: GPURenderPipeline | null = null;
  return {
    label: 'probe.bands',
    init(given) {
      if (given.backend === 'webgl2') {
        const { gl } = given;
        program = gl.createProgram();
        for (const [kind, source] of [
          [gl.VERTEX_SHADER, VERTEX_GLSL],
          [gl.FRAGMENT_SHADER, BANDS_GLSL],
        ] as const) {
          const shader = gl.createShader(kind);
          if (shader === null) throw new Error('no shader');
          gl.shaderSource(shader, source);
          gl.compileShader(shader);
          if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) !== true)
            throw new Error(gl.getShaderInfoLog(shader) ?? 'not compiled');
          gl.attachShader(program, shader);
        }
        gl.linkProgram(program);
        return;
      }
      const module = given.device.createShaderModule({ code: bandsWgsl(width, height) });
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
    draw(ctx: PassContext) {
      if (ctx.backend === 'webgpu') {
        if (pipeline === null) return;
        ctx.pass.setPipeline(pipeline);
        ctx.pass.draw(3);
        return;
      }
      const { gl } = ctx;
      gl.useProgram(program);
      if (program !== null) gl.uniform2f(gl.getUniformLocation(program, 'uSize'), width, height);
      gl.disable(gl.DEPTH_TEST);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST);
    },
  };
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const { renderer, backend } = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  renderer.resize();
  const camera = new Camera();
  camera.updateMatrices(canvas.width / canvas.height);
  const env = createEnvironment({ fogDensity: 0 });
  const made = renderer.registerPass(bands(renderer.sceneWidth, renderer.sceneHeight));
  const isShown = new URLSearchParams(location.search).get('show') !== '0';
  const shown = isShown ? renderer.registerPass(badPixelsPass()) : null;
  let drawn = 0;
  const frame = (): void => {
    renderer.beginFrame([0.2, 0.2, 0.2]);
    renderer.bindMeshPass(camera, env);
    renderer.drawPass(made);
    if (shown !== null) renderer.drawPass(shown);
    renderer.endFrame();
    if (++drawn === 30) Object.assign(globalThis, { drawnFor: backend });
    requestAnimationFrame(frame);
  };
  frame();
  stats.textContent = `${backend} · bad pixels · ${location.search}`;
}

void main();
