/**
 * How far away what is already drawn is, for a pass of a game's own: the soft edge of smoke where it meets a wall, a glow that ends at the ground.
 *
 * A pass is handed the frame's depth as the buffer has it, and between that and a distance there are three ways it can run. It is reversed on WebGPU and in most WebGL2 contexts, and not in one without `EXT_clip_control`; and there may be
 * none at all, where the frame keeps no copy to read. Each pass with a soft edge wrote all of that by hand, and one that took the wrong way for granted found everything far on some phones. Here it is four numbers a frame and a function in the shader.
 *
 * **It says whether it is known.** Where there is no depth the numbers are nought and the distance is `SCENE_FAR`, so that a soft edge is a hard one and nothing vanishes: read as it is, a sampler with nothing bound gives 0, which is the far plane in one context and
 * the lens in another.
 *
 * What it gives up is what is seen through, which writes no depth: glass is not there for it. What would make it wrong is a projection that is skewed in depth, an oblique mirror's, for which how far a place is goes by where it is in the picture as well.
 */

/** What is taken for a distance where nobody knows it, in metres, and the farthest there is where a picture has nothing in it. */
export const SCENE_FAR = 1e9;

/** What a pass's `init` is handed, as far as this goes. */
interface DepthDevice {
  readonly backend: 'webgl2' | 'webgpu';
  readonly depthCorrection: ArrayLike<number>;
}

/**
 * The four numbers `sceneDistance` goes by in a shader, into `out`: once a frame, from the camera's own projection as it is (`camera.projection`), and whether there is a depth to read (`ctx.sceneDepth !== null`).
 */
export function sceneDistanceTerms(
  { backend, depthCorrection }: DepthDevice,
  projection: ArrayLike<number>,
  isKnown: boolean,
  out: Float32Array,
): Float32Array {
  if (!isKnown) return out.fill(0);
  const c = depthCorrection[10] as number;
  const d = depthCorrection[14] as number;
  const a = projection[10] as number;
  const b = projection[14] as number;
  /* What is in the buffer is what the projection gives, but in a context that keeps OpenGL's own range, which halves it and puts it in the middle. */
  const isHalved = backend === 'webgl2' && c === 1;
  const scale = isHalved ? 0.5 : 1;
  const shift = isHalved ? 0.5 : 0;
  if (projection[11] === 0) {
    /* Seen from the side a depth is a distance. */
    out[0] = (c * b + d + shift / scale) / (c * a);
    out[1] = -1 / (scale * c * a);
    out[2] = 1;
    out[3] = 0;
  } else {
    out[0] = scale * c * b;
    out[1] = 0;
    out[2] = -shift - scale * (d - c * a);
    out[3] = 1;
  }
  return out;
}

/** What the shaders below do, for a depth that was read back. */
export function sceneDistanceAt(depth: number, terms: ArrayLike<number>): number {
  const [x, y, z, w] = terms as unknown as [number, number, number, number];
  if (z === 0 && w === 0) return SCENE_FAR;
  const over = z + w * depth;
  const far = (x + y * depth) / over;
  return over === 0 || !(far >= 0) || far > SCENE_FAR ? SCENE_FAR : far;
}

/**
 * `sceneDistance(depth, terms, at)`: how far what is drawn at `at` is from the camera's plane, in metres. `at` goes from 0 to 1 across the picture, `gl_FragCoord.xy` over the size of what is drawn into.
 * `softAgainst(scene, own, over)`: how much is left of something `own` metres away that ends at what is drawn, over so many metres.
 *
 * **`highp`, and said again where the sampler is declared**: in a fragment shader a `sampler2D` is `lowp` unless told otherwise, whatever `precision highp float` says, and a depth in eight bits is a staircase.
 */
export const SCENE_DISTANCE_GLSL = /* glsl */ `
highp float sceneDistance(highp sampler2D depth, highp vec4 terms, highp vec2 at) {
  if (terms.z == 0.0 && terms.w == 0.0) return 1.0e9;
  highp vec2 size = vec2(textureSize(depth, 0));
  highp float d = texelFetch(depth, ivec2(clamp(at * size, vec2(0.0), size - 1.0)), 0).r;
  highp float over = terms.z + terms.w * d;
  highp float far = (terms.x + terms.y * d) / (over == 0.0 ? 1.0e-30 : over);
  return over == 0.0 || far < 0.0 ? 1.0e9 : min(far, 1.0e9);
}
highp float softAgainst(highp float scene, highp float own, highp float over) {
  return clamp((scene - own) / over, 0.0, 1.0);
}
`;

/** The same for a pass written in WGSL. Bind `emptySceneDepth` where the frame has none: a binding cannot be left out. */
export const SCENE_DISTANCE_WGSL = /* wgsl */ `
fn sceneDistance(depth: texture_2d<f32>, terms: vec4f, at: vec2f) -> f32 {
  if (terms.z == 0.0 && terms.w == 0.0) { return 1.0e9; }
  let size = vec2f(textureDimensions(depth));
  let d = textureLoad(depth, vec2i(clamp(at * size, vec2f(0.0), size - 1.0)), 0).r;
  let over = terms.z + terms.w * d;
  let far = (terms.x + terms.y * d) / select(over, 1.0e-30, over == 0.0);
  return select(min(far, 1.0e9), 1.0e9, over == 0.0 || far < 0.0);
}
fn softAgainst(scene: f32, own: f32, over: f32) -> f32 {
  return clamp((scene - own) / over, 0.0, 1.0);
}
`;

const EMPTY = new WeakMap<object, GPUTextureView>();
/** A depth with nothing in it, to bind on WebGPU where `PrepareContext.sceneDepth` is null. One a device. */
export function emptySceneDepth(device: GPUDevice): GPUTextureView {
  let view = EMPTY.get(device);
  if (view === undefined) {
    view = device
      .createTexture({
        label: 'scene depth: none',
        size: [1, 1],
        format: 'r32float',
        /* `GPUTextureUsage.TEXTURE_BINDING`, by its value: the name is only there in a browser. */
        usage: 0x04,
      })
      .createView();
    EMPTY.set(device, view);
  }
  return view;
}
