/**
 * Skin's screen-space scattering on WebGL2: the target skin's diffuse half is drawn into, and the
 * two passes that spread it. `skinBlur.ts` is what the blur computes and why; the WebGPU backend's
 * `skinScatterPass.ts` is the same thing in that backend's terms.
 *
 * **Drawn as it goes, not kept**: this backend issues a draw when it is asked for, and the state a
 * skin draw reads — its joint palette, its uniforms — is rewritten by the draw after it. So the
 * renderer draws each skin three times in place: the frame's half, then at once the diffuse's light
 * alone into this target and its colour alone into the other, both sharing the frame's depth and
 * testing for equality against it. The blur spreads the light and multiplies it by the colour.
 *
 * **Which tests them against the depth as it was then, and not as it ends.** A shirt drawn over a chest
 * afterwards covers the chest in the frame and leaves its light in these targets, and the light would
 * be added back over the shirt. WebGPU keeps the draws and tests them against the finished depth. Here
 * the frame's depth carries a stencil, and every draw says what its samples are: a skin writes
 * `SKIN_SEEN`, and any draw after it that wins the depth test takes the low bit away, so a sample reading
 * `SKIN_COVERED` at the end is skin behind something, and its light is dropped before it is spread.
 * Per sample under multisampling, at any gap, whoever makes the draw — a registered pass included —
 * with no tolerance to choose. **What it costs** is a depth format of eight bytes a sample rather than
 * four, in this profile alone, and two full-screen passes the stencil test refuses almost everywhere.
 * `scripts/skin-cover-check.mjs` holds it on both of this backend's desktop stacks.
 *
 * **The units it reads are its own** — `SKIN_BLUR_TEXTURE_UNIT` and the one after — past every
 * unit a lit program binds, because it runs in the middle of a frame and the draws after it must
 * find their textures where they left them.
 */
import { setViewport } from '../../glViewport.ts';
import {
  SKIN_BLUR_ALBEDO_UNIT,
  SKIN_BLUR_DEPTH_UNIT,
  SKIN_BLUR_TEXTURE_UNIT,
} from '../../lightBudget.ts';
import { blendKeeping, endBlend } from '../../sceneCoverage.ts';
import type { SceneTarget } from '../../sceneTarget.ts';
import { compileProgram, uniformLocations } from '../../shader.ts';
import { FULLSCREEN_VERT } from '../../shaders/fullscreen.ts';
import { SKIN_BLUR_FRAG } from '../../shaders/skinBlur.ts';
import { SKIN_PROFILES } from '../../skinBlur.ts';

const CLEAR = new Float32Array(4);

/** A sample whose surface is skin: both bits, so a draw over it can take one and leave the other. */
const SKIN_SEEN = 0b11;
/** The bit a draw that is not skin clears, and so a sample holding the other alone is covered skin. */
const SEEN_BIT = 0b01;
const SKIN_COVERED = SKIN_SEEN & ~SEEN_BIT;

/**
 * Nothing, over the samples the stencil test lets through. A draw and not a clear, because a clear is
 * the one write that test does not govern. Here and not with the other shaders, because the other
 * backend has no use for it: see `heldMip.ts`.
 */
const COVERED_FRAG = `#version 300 es
precision highp float;
out vec4 fragColor;
void main() {
  fragColor = vec4(0.0);
}
`;

type SharedDepth = ReturnType<SceneTarget['sharedDepth']>;

export class GlSkinScatter {
  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly coveredProgram: WebGLProgram;
  private readonly uniforms: Record<string, WebGLUniformLocation | null>;
  private readonly vao: WebGLVertexArrayObject;
  /** Each profile's scatter distance per channel, in metres: four floats a profile. */
  private readonly profiles = new Float32Array(SKIN_PROFILES * 4);
  private readonly step = new Float32Array(2);
  private readonly depthToViewZ = new Float32Array(4);
  private diffuse: WebGLTexture | null = null;
  private across: WebGLTexture | null = null;
  private albedo: WebGLTexture | null = null;
  private multisampled: WebGLRenderbuffer | null = null;
  private albedoMultisampled: WebGLRenderbuffer | null = null;
  private drawFramebuffer: WebGLFramebuffer | null = null;
  private resolveFramebuffer: WebGLFramebuffer | null = null;
  private albedoFramebuffer: WebGLFramebuffer | null = null;
  private albedoResolveFramebuffer: WebGLFramebuffer | null = null;
  private acrossFramebuffer: WebGLFramebuffer | null = null;
  private width = 0;
  private height = 0;
  private samples = 1;
  private sharedDepth: WebGLTexture | WebGLRenderbuffer | null = null;
  /** Refused once and for good: a driver that will not render to half floats. */
  private unavailable = false;
  private cleared = false;
  private albedoCleared = false;
  private drawn = false;
  /** Whether the frame's draws are saying what their samples are: from its first skin to its spread. */
  private marking = false;

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.program = compileProgram(gl, FULLSCREEN_VERT, SKIN_BLUR_FRAG, 'skinBlur');
    this.uniforms = uniformLocations(gl, this.program, 'skinBlur');
    this.coveredProgram = compileProgram(gl, FULLSCREEN_VERT, COVERED_FRAG, 'skinCovered');
    const vao = gl.createVertexArray();
    if (vao === null) throw new Error('GlSkinScatter: createVertexArray failed');
    this.vao = vao;
    /*
     * Rendering to half floats is the extension's, not WebGL2's — the scene target asks for it
     * only when it keeps range, so this asks for itself. Without it, skin is drawn whole.
     */
    if (gl.getExtension('EXT_color_buffer_float') === null) this.refuse();
  }

  /** Whether any skin's diffuse was drawn this frame. */
  get pending(): boolean {
    return this.drawn;
  }

  /** What one profile scatters, per channel, in metres: the last material to name it says. */
  setProfile(index: number, r: number, g: number, b: number): void {
    const at = Math.min(Math.max(Math.round(index), 0), SKIN_PROFILES - 1) * 4;
    this.profiles[at] = r;
    this.profiles[at + 1] = g;
    this.profiles[at + 2] = b;
  }

  /**
   * Whether a skin can be drawn in two halves now: the target fits the frame and shares its depth.
   * False where this driver will not render to half floats, and then skin is drawn whole.
   */
  ready(scene: SceneTarget): boolean {
    if (this.unavailable) return false;
    const depth = scene.sharedDepth();
    const attached = depth.renderbuffer ?? depth.texture;
    if (attached === null) return false;
    if (
      this.drawFramebuffer !== null &&
      this.width === depth.width &&
      this.height === depth.height &&
      this.samples === depth.samples &&
      this.sharedDepth === attached
    ) {
      return true;
    }
    const made = this.allocate(depth);
    /* Asked in the middle of a frame: the frame's own framebuffer goes back as it was. */
    scene.bind();
    return made;
  }

  /**
   * Before a skin's draws: the samples they win are skin. The stencil starts at the frame's first
   * skin, so a frame with none never turns it on.
   */
  mark(): void {
    const { gl } = this;
    if (!this.marking) {
      this.marking = true;
      gl.enable(gl.STENCIL_TEST);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    }
    gl.stencilMask(SKIN_SEEN);
    gl.stencilFunc(gl.ALWAYS, SKIN_SEEN, SKIN_SEEN);
  }

  /** After them: whatever is drawn over a skin's sample from here covers it. */
  cover(): void {
    const { gl } = this;
    gl.stencilMask(SEEN_BIT);
    gl.stencilFunc(gl.ALWAYS, 0, SKIN_SEEN);
  }

  /** The frame's draws say no more: its skin is being spread, or the frame is over. */
  unmark(): void {
    if (!this.marking) return;
    this.marking = false;
    const { gl } = this;
    gl.disable(gl.STENCIL_TEST);
    /* A clear is held by the mask, and the next frame's has to reach every bit. */
    gl.stencilMask(0xff);
  }

  /** Bind the target for one skin's diffuse half, cleared the first time a frame does. */
  begin(): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.drawFramebuffer);
    setViewport(gl, 0, 0, this.width, this.height);
    if (!this.cleared) {
      gl.clearBufferfv(gl.COLOR, 0, CLEAR);
      this.cleared = true;
    }
    this.drawn = true;
  }

  /** Bind the target for the same skin's colour half, cleared the first time a frame does. */
  beginAlbedo(): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.albedoFramebuffer);
    setViewport(gl, 0, 0, this.width, this.height);
    if (!this.albedoCleared) {
      gl.clearBufferfv(gl.COLOR, 0, CLEAR);
      this.albedoCleared = true;
    }
  }

  /**
   * Across into the second target, then down and added into the frame, which `scene` binds. `depth`
   * is the frame's depth as a single-sampled texture, or null where none could be had — and then
   * the diffuse goes back unspread rather than not at all, so the skin keeps its light.
   */
  spread(
    scene: SceneTarget,
    depth: WebGLTexture | null,
    empty: WebGLTexture,
    projection: ArrayLike<number>,
    inverse: ArrayLike<number>,
    /** The frame's grade, which the second axis applies to the light it adds. */
    outputTransform = 0,
    outputExposure = 1,
  ): void {
    const { gl } = this;
    this.dropCovered();
    if (this.multisampled !== null) {
      this.resolve(this.drawFramebuffer, this.resolveFramebuffer);
      this.resolve(this.albedoFramebuffer, this.albedoResolveFramebuffer);
    }
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.depthMask(false);
    gl.bindVertexArray(this.vao);
    gl.useProgram(this.program);
    const u = this.uniforms;
    gl.uniform1i(u['uSkin'] ?? null, SKIN_BLUR_TEXTURE_UNIT);
    gl.uniform1i(u['uDepth'] ?? null, SKIN_BLUR_DEPTH_UNIT);
    gl.uniform1i(u['uAlbedo'] ?? null, SKIN_BLUR_ALBEDO_UNIT);
    gl.uniform1i(u['uOutputTransform'] ?? null, outputTransform);
    gl.uniform1f(u['uOutputExposure'] ?? null, outputExposure);
    gl.activeTexture(gl.TEXTURE0 + SKIN_BLUR_ALBEDO_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.albedo ?? empty);
    /* The four terms that carry a depth back to view-space metres: the occlusion blur's own. */
    this.depthToViewZ[0] = (inverse[10] as number) ?? 0;
    this.depthToViewZ[1] = (inverse[14] as number) ?? 0;
    this.depthToViewZ[2] = (inverse[11] as number) ?? 0;
    this.depthToViewZ[3] = (inverse[15] as number) ?? 1;
    gl.uniform4fv(u['uDepthToViewZ'] ?? null, this.depthToViewZ);
    /* Pixels a metre spans at a metre; nothing to measure against without a depth, so nothing spreads. */
    gl.uniform1f(
      u['uFocal'] ?? null,
      depth === null ? 0 : ((projection[5] as number) * this.height) / 2,
    );
    gl.uniform4fv(u['uProfiles'] ?? null, this.profiles);
    gl.activeTexture(gl.TEXTURE0 + SKIN_BLUR_DEPTH_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, depth ?? empty);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.acrossFramebuffer);
    setViewport(gl, 0, 0, this.width, this.height);
    gl.activeTexture(gl.TEXTURE0 + SKIN_BLUR_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.diffuse);
    this.step[0] = 1 / this.width;
    this.step[1] = 0;
    gl.uniform2fv(u['uStep'] ?? null, this.step);
    /* The light spreads on both axes; the colour is applied once, on the one adding into the frame. */
    gl.uniform1f(u['uApplyAlbedo'] ?? null, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    scene.bind();
    gl.bindTexture(gl.TEXTURE_2D, this.across);
    this.step[0] = 0;
    this.step[1] = 1 / this.height;
    gl.uniform2fv(u['uStep'] ?? null, this.step);
    gl.uniform1f(u['uApplyAlbedo'] ?? null, 1);
    /* Added: its colour onto the frame's, the frame's alpha kept. */
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    blendKeeping(gl, gl.ONE, gl.ONE);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    /* The world pass's own state, as the next draw expects to find it. */
    endBlend(gl);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.bindVertexArray(null);
  }

  /** Skin something was drawn over since has no light to give: both halves emptied there. */
  private dropCovered(): void {
    const { gl } = this;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.depthMask(false);
    gl.enable(gl.STENCIL_TEST);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
    gl.stencilFunc(gl.EQUAL, SKIN_COVERED, SKIN_SEEN);
    gl.bindVertexArray(this.vao);
    gl.useProgram(this.coveredProgram);
    setViewport(gl, 0, 0, this.width, this.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.drawFramebuffer);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.albedoFramebuffer);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.STENCIL_TEST);
  }

  /** Spent at the frame's start: what was drawn into the target was last frame's. */
  reset(): void {
    this.unmark();
    this.cleared = false;
    this.albedoCleared = false;
    this.drawn = false;
  }

  /** A multisampled target into its single-sampled texture. */
  private resolve(from: WebGLFramebuffer | null, to: WebGLFramebuffer | null): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
    gl.blitFramebuffer(
      0,
      0,
      this.width,
      this.height,
      0,
      0,
      this.width,
      this.height,
      gl.COLOR_BUFFER_BIT,
      gl.NEAREST,
    );
  }

  dispose(): void {
    const { gl } = this;
    this.release();
    gl.deleteProgram(this.program);
    gl.deleteProgram(this.coveredProgram);
    gl.deleteVertexArray(this.vao);
  }

  private allocate(depth: SharedDepth): boolean {
    const { gl } = this;
    const { width, height, samples } = depth;
    this.release();
    this.width = width;
    this.height = height;
    this.samples = samples;
    /* Its own unit, so making its textures unbinds nothing a lit program reads. */
    gl.activeTexture(gl.TEXTURE0 + SKIN_BLUR_TEXTURE_UNIT);
    this.sharedDepth = depth.renderbuffer ?? depth.texture;
    this.diffuse = this.halfFloatTexture(width, height);
    this.across = this.halfFloatTexture(width, height);
    this.albedo = this.halfFloatTexture(width, height);

    const diffuse = this.drawTarget(this.diffuse, depth);
    this.drawFramebuffer = diffuse.framebuffer;
    this.multisampled = diffuse.multisampled;
    this.resolveFramebuffer = diffuse.resolve;
    const albedo = this.drawTarget(this.albedo, depth);
    this.albedoFramebuffer = albedo.framebuffer;
    this.albedoMultisampled = albedo.multisampled;
    this.albedoResolveFramebuffer = albedo.resolve;

    this.acrossFramebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.acrossFramebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.across, 0);
    const acrossReady = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    if (diffuse.ready && albedo.ready && acrossReady) return true;
    this.release();
    this.refuse();
    return false;
  }

  /**
   * A framebuffer a skin half draws into against the frame's depth: the texture itself, or a
   * multisampled renderbuffer and the framebuffer that resolves it into the texture.
   */
  private drawTarget(
    texture: WebGLTexture | null,
    depth: SharedDepth,
  ): {
    framebuffer: WebGLFramebuffer | null;
    multisampled: WebGLRenderbuffer | null;
    resolve: WebGLFramebuffer | null;
    ready: boolean;
  } {
    const { gl } = this;
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    let samples: WebGLRenderbuffer | null = null;
    if (depth.samples > 1 && depth.renderbuffer !== null) {
      samples = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, samples);
      gl.renderbufferStorageMultisample(
        gl.RENDERBUFFER,
        this.samples,
        gl.RGBA16F,
        this.width,
        this.height,
      );
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, samples);
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        depth.attachment,
        gl.RENDERBUFFER,
        depth.renderbuffer,
      );
    } else {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, depth.attachment, gl.TEXTURE_2D, depth.texture, 0);
    }
    const ready = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    let resolve: WebGLFramebuffer | null = null;
    if (samples !== null) {
      resolve = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, resolve);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    }
    return { framebuffer, multisampled: samples, resolve, ready };
  }

  private refuse(): void {
    if (this.unavailable) return;
    this.unavailable = true;
    console.warn(
      "WebGL2: this driver will not render skin's diffuse to half floats, so skinScattering " +
        "'screen-space' draws skin pre-integrated. The frame is otherwise unaffected.",
    );
  }

  private halfFloatTexture(width: number, height: number): WebGLTexture | null {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
    /* Linear: the blur takes taps between texels, and reads a part-covered one for the part it is. */
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null);
    return texture;
  }

  private release(): void {
    const { gl } = this;
    if (this.drawFramebuffer !== null) gl.deleteFramebuffer(this.drawFramebuffer);
    if (this.resolveFramebuffer !== null) gl.deleteFramebuffer(this.resolveFramebuffer);
    if (this.albedoFramebuffer !== null) gl.deleteFramebuffer(this.albedoFramebuffer);
    if (this.albedoResolveFramebuffer !== null) {
      gl.deleteFramebuffer(this.albedoResolveFramebuffer);
    }
    if (this.acrossFramebuffer !== null) gl.deleteFramebuffer(this.acrossFramebuffer);
    if (this.multisampled !== null) gl.deleteRenderbuffer(this.multisampled);
    if (this.albedoMultisampled !== null) gl.deleteRenderbuffer(this.albedoMultisampled);
    if (this.diffuse !== null) gl.deleteTexture(this.diffuse);
    if (this.across !== null) gl.deleteTexture(this.across);
    if (this.albedo !== null) gl.deleteTexture(this.albedo);
    this.drawFramebuffer = null;
    this.resolveFramebuffer = null;
    this.albedoFramebuffer = null;
    this.albedoResolveFramebuffer = null;
    this.acrossFramebuffer = null;
    this.multisampled = null;
    this.albedoMultisampled = null;
    this.diffuse = null;
    this.across = null;
    this.albedo = null;
    this.sharedDepth = null;
  }
}
