/**
 * The first level of the frame copy's mip chain, each texel held to light before it is averaged.
 *
 * `generateMipmap` averages whatever it finds, so one texel that is not a number filled every coarser
 * texel above it, and a frosted pane, which reads a coarse level, showed those as blocks. This draws
 * level 1 from level 0 with `heldLight.ts` on every fetch and leaves the driver the levels above, which
 * it makes from that one: a texture whose base level is 1 is mipmapped from 1.
 *
 * Called in the middle of the frame's pass, at the first pane that asks, so it puts back everything it
 * touches, the colour mask aside, which is open wherever a pane is drawn. **What it costs** is one quarter-size draw and those reads, on a frame that draws glass.
 */
import { setViewport, viewportOf } from './glViewport.ts';
import { compileProgram, uniformLocations } from './shader.ts';
import { FULLSCREEN_VERT } from './shaders/fullscreen.ts';
import { HELD_LIGHT_GLSL, LIGHT_SPREAD_MOST } from './shaders/heldLight.ts';

export const HELD_MIP_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;

uniform sampler2D uSource;

out vec4 fragColor;
${HELD_LIGHT_GLSL}
vec4 lightAt(ivec2 at, ivec2 last) {
  vec4 texel = texelFetch(uSource, clamp(at, ivec2(0), last), 0);
  return vec4(heldLight(texel.rgb, ${LIGHT_SPREAD_MOST.toFixed(1)}), texel.a);
}

/* Four fetches weighted by hand: a filtered read has already averaged the bad texel in. */
void main() {
  ivec2 last = textureSize(uSource, 0) - 1;
  vec2 at = vUv * vec2(last + 1) - 0.5;
  ivec2 corner = ivec2(floor(at));
  vec2 share = fract(at);
  vec4 low = mix(lightAt(corner, last), lightAt(corner + ivec2(1, 0), last), share.x);
  vec4 high = mix(lightAt(corner + ivec2(0, 1), last), lightAt(corner + ivec2(1, 1), last), share.x);
  fragColor = mix(low, high, share.y);
}
`;

/** Capabilities a copy must not be drawn under, whatever the frame had on. */
const OFF = ['BLEND', 'DEPTH_TEST', 'CULL_FACE', 'SCISSOR_TEST', 'STENCIL_TEST'] as const;

export class HeldMip {
  private readonly program: WebGLProgram;
  private readonly uniforms: Record<string, WebGLUniformLocation | null>;
  private readonly framebuffer: WebGLFramebuffer | null;
  private readonly vao: WebGLVertexArrayObject | null;
  private readonly was: boolean[] = OFF.map(() => false);
  private readonly viewport = new Int32Array(4);

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.program = compileProgram(gl, FULLSCREEN_VERT, HELD_MIP_FRAG, 'heldMip');
    this.uniforms = uniformLocations(gl, this.program, 'heldMip');
    this.framebuffer = gl.createFramebuffer();
    this.vao = gl.createVertexArray();
  }

  /**
   * Fill `texture`'s chain from its level 0, `width` by `height`. The texture must be bound on the
   * active unit, as `generateMipmap` wants it, and is left bound there.
   */
  fill(texture: WebGLTexture, width: number, height: number, levels: number): void {
    const { gl } = this;
    if (levels < 2 || this.framebuffer === null || this.vao === null) return;
    const drawing = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    const program = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram | null;
    const vao = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null;
    this.viewport.set(viewportOf(gl));
    const unit = (gl.getParameter(gl.ACTIVE_TEXTURE) as number) - gl.TEXTURE0;
    for (let i = 0; i < OFF.length; i++) {
      const capability = gl[OFF[i] as (typeof OFF)[number]];
      this.was[i] = gl.isEnabled(capability);
      if (this.was[i]) gl.disable(capability);
    }

    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.framebuffer);
    gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 1);
    /* Read as a texture of one level while the next is drawn into, or the two are a feedback loop. */
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 0);
    setViewport(gl, 0, 0, Math.max(1, width >> 1), Math.max(1, height >> 1));
    gl.colorMask(true, true, true, true);
    gl.useProgram(this.program);
    gl.uniform1i(this.uniforms['uSource'] ?? null, unit);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, levels - 1);
    if (levels > 2) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 1);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 0);
    }

    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, drawing);
    gl.useProgram(program);
    gl.bindVertexArray(vao);
    const { viewport } = this;
    setViewport(gl, viewport[0] ?? 0, viewport[1] ?? 0, viewport[2] ?? 1, viewport[3] ?? 1);
    for (let i = 0; i < OFF.length; i++) {
      if (this.was[i]) gl.enable(gl[OFF[i] as (typeof OFF)[number]]);
    }
  }

  dispose(): void {
    const { gl } = this;
    gl.deleteProgram(this.program);
    gl.deleteFramebuffer(this.framebuffer);
    gl.deleteVertexArray(this.vao);
  }
}
