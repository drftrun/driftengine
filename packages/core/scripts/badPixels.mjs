/**
 * How many pixels of a frame hold no colour, and where: not a number, without end, or below nought.
 *
 * One of them is a black dot where it is drawn, and a square of black or white as wide as the bloom's widest level once bloom has been over it, so what is seen says neither how many there were nor where. `badPixelsPass` of
 * `@driftengine/core` paints them for somebody who looks. This counts them for whoever cannot: `look` and `driftengine shoot` put it into the page themselves, and a build that failed on none of its tests is stopped by it.
 *
 *     import { watchBadPixels } from '@driftengine/core/scripts/badPixels.mjs';
 *
 *     const bad = watchBadPixels(renderer);
 *     const { count, at } = await bad.look();
 *
 * **It draws nothing**: it reads the frame as the draws have left it, before bloom and the tone curve come to it, and the picture is the one it was. A frame is only read while somebody asks, since WebGL2 has to wait for the
 * card to do it.
 *
 * What it gives up is a frame of eight bits, which holds no such value: `isHdr` says so, and a count of nought there is no news. And with several samples a pixel it sees what they come to.
 *
 * Plain JavaScript with no imports, because it is injected into pages as it stands.
 */

/** As far below nought as rounding never reaches. */
const BELOW = 0.001;
/** How many places are told of. */
const PLACES = 8;

const COUNT_WGSL = `
struct Found { count: atomic<u32>, at: array<vec2<u32>, ${PLACES}> }
@group(0) @binding(0) var colour: texture_2d<f32>;
@group(0) @binding(1) var<storage, read_write> found: Found;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3<u32>) {
  if (any(id.xy >= textureDimensions(colour))) { return; }
  let c = textureLoad(colour, vec2<i32>(id.xy), 0).rgb;
  let bits = bitcast<vec3<u32>>(c) & vec3<u32>(0x7f800000u);
  if (!(any(bits == vec3<u32>(0x7f800000u)) || any(c < vec3<f32>(-${BELOW})))) { return; }
  let i = atomicAdd(&found.count, 1u);
  if (i < ${PLACES}u) { found.at[i] = id.xy; }
}`;

/**
 * Watch `renderer`. `look()` answers with what the next frame that ends holds; between `start()` and `stop()` every frame is read, and `stop()` answers with the worst of them.
 *
 * An answer is `{ count, at, width, height, isHdr }`, `at` some of the places in pixels from the top left, or null where a frame keeps no colour to read: the renderer was made without `screenEffects`.
 */
export function watchBadPixels(renderer) {
  let asked = [];
  let isWatching = false;
  let worst = null;
  let waiting = [];
  let seen = null;
  /* WebGPU's copy of the frame, which a pass is handed as the frame begins and before it draws. */
  let view = null;
  let device = null;
  let gl = null;
  let pipeline = null;
  let handle = null;

  const pass = {
    label: 'bad pixels counted',
    reads: ['colorSnapshot'],
    init(given) {
      if (given.backend === 'webgl2') {
        gl = given.gl;
        return;
      }
      device = given.device;
      pipeline = device.createComputePipeline({
        label: pass.label,
        layout: 'auto',
        compute: {
          module: device.createShaderModule({ label: pass.label, code: COUNT_WGSL }),
          entryPoint: 'main',
        },
      });
    },
    prepare(ctx) {
      if (ctx.backend === 'webgpu') view = ctx.sceneColor;
    },
    draw(ctx) {
      if (ctx.backend === 'webgpu')
        seen = view === null ? null : { view, isHdr: /float/.test(ctx.format) };
      else seen = ctx.sceneColor === null ? null : readHere(ctx.sceneColor);
    },
  };

  /** WebGL2's, read where it is drawn. */
  const readHere = (texture) => {
    const before = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    const packed = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
    const own = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, own);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const { sceneWidth: width, sceneHeight: height } = renderer;
    const isHdr =
      gl.getFramebufferAttachmentParameter(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE,
      ) === gl.FLOAT;
    const answer = { count: 0, at: [], width, height, isHdr };
    if (isHdr) {
      const values = new Float32Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, values);
      for (let i = 0; i < values.length; i += 4) {
        /* What is no number is less than nothing and more than nothing at once, so it is asked for what a colour is. */
        const isColour = [0, 1, 2].every(
          (c) => values[i + c] >= -BELOW && values[i + c] < Infinity,
        );
        if (isColour) continue;
        answer.count += 1;
        const pixel = i / 4;
        if (answer.at.length < PLACES)
          answer.at.push([pixel % width, height - 1 - Math.floor(pixel / width)]);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, before);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, packed);
    gl.deleteFramebuffer(own);
    return answer;
  };

  /** WebGPU's, from the copy the frame made for whoever reads it. */
  const counted = async ({ view: read, isHdr }) => {
    const { sceneWidth: width, sceneHeight: height } = renderer;
    if (!isHdr) return { count: 0, at: [], width, height, isHdr };
    const size = 8 + PLACES * 8;
    const [found, out] = [0x80 | 0x4, 0x8 | 0x1].map((usage) =>
      device.createBuffer({ label: pass.label, size, usage }),
    );
    const encoder = device.createCommandEncoder({ label: pass.label });
    const run = encoder.beginComputePass({ label: pass.label });
    run.setPipeline(pipeline);
    run.setBindGroup(
      0,
      device.createBindGroup({
        label: pass.label,
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: read },
          { binding: 1, resource: { buffer: found } },
        ],
      }),
    );
    run.dispatchWorkgroups(Math.ceil(width / 8), Math.ceil(height / 8));
    run.end();
    encoder.copyBufferToBuffer(found, 0, out, 0, size);
    device.queue.submit([encoder.finish()]);
    await out.mapAsync(1);
    const words = new Uint32Array(out.getMappedRange().slice(0));
    out.destroy();
    found.destroy();
    const count = words[0];
    const at = Array.from({ length: Math.min(count, PLACES) }, (_, i) => [
      words[2 + i * 2],
      words[3 + i * 2],
    ]);
    return { count, at, width, height, isHdr };
  };

  const wants = () => isWatching || asked.length > 0;
  const ends = renderer.endFrame.bind(renderer);
  renderer.endFrame = (...args) => {
    if (!wants()) return ends(...args);
    if (handle === null) {
      /* A pass that reads the frame has to be there as the frame begins, so it is the next one that is looked at. */
      handle = renderer.registerPass(pass);
      return ends(...args);
    }
    seen = null;
    renderer.drawPass(handle);
    const answer = ends(...args);
    const told = asked;
    asked = [];
    const held = seen === null || 'count' in seen ? Promise.resolve(seen) : counted(seen);
    waiting.push(
      held.then((one) => {
        if (one !== null && (worst === null || one.count > worst.count)) worst = one;
        for (const tell of told) tell(one);
      }),
    );
    if (!wants()) {
      renderer.unregisterPass(handle);
      handle = null;
    }
    return answer;
  };

  return {
    look: () => new Promise((resolve) => asked.push(resolve)),
    start() {
      worst = null;
      waiting = [];
      isWatching = true;
    },
    async stop() {
      isWatching = false;
      await Promise.all(waiting);
      waiting = [];
      return worst;
    },
  };
}
