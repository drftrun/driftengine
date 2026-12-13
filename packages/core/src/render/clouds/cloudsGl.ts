/** The clouds on WebGL2: four programs, the noise they read, and the pictures they keep between them. */
import { setViewport } from '../glViewport.ts';
import { blendCovering, blendKeeping, endBlend } from '../sceneCoverage.ts';
import { compileProgram, uniformLocations } from '../shader.ts';
import {
  CLOUD_DRAW_FRAG,
  CLOUD_SHADE_FRAG,
  CLOUD_SHADOW_FRAG,
  CLOUD_WALK_FRAG,
} from '../shaders/clouds.ts';
import { FULLSCREEN_VERT } from '../shaders/fullscreen.ts';
import { DETAIL_SIZE, GROUND_SIZE, SHAPE_SIZE, type CloudNoise } from './cloudNoise.ts';
import { MASS_SIZE, type MassMap } from './cloudMasses.ts';
import type { CloudValue, CloudValues } from './cloudState.ts';
import { SHADOW_SIZE } from '../shaders/clouds/field.ts';
import type { CloudBackend, CloudGrade } from './cloudBackend.ts';

/** Out of the way of the units the renderer's own draws hold their textures on. */
const FIRST_UNIT = 24;

interface Program {
  readonly program: WebGLProgram;
  readonly uniforms: Record<string, WebGLUniformLocation>;
}

export class CloudsGl implements CloudBackend {
  private readonly shadow: Program;
  private readonly walk: Program;
  private readonly shade: Program;
  private readonly over: Program;
  private readonly vao: WebGLVertexArrayObject | null;
  private readonly noise: (WebGLTexture | null)[];
  private masses: WebGLTexture | null = null;
  private readonly shadowMap: WebGLTexture | null;
  private readonly shadowInto: WebGLFramebuffer | null;
  private picture: WebGLTexture | null = null;
  private marks: WebGLTexture | null = null;
  private into: WebGLFramebuffer | null = null;
  private width = 0;
  private height = 0;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    noise: CloudNoise,
  ) {
    const program = (fragment: string, label: string): Program => {
      const built = compileProgram(gl, FULLSCREEN_VERT, fragment, label);
      return { program: built, uniforms: uniformLocations(gl, built, label) };
    };
    this.shadow = program(CLOUD_SHADOW_FRAG, 'clouds.shadow');
    this.walk = program(CLOUD_WALK_FRAG, 'clouds.walk');
    this.shade = program(CLOUD_SHADE_FRAG, 'clouds.shade');
    this.over = program(CLOUD_DRAW_FRAG, 'clouds.over');
    this.vao = gl.createVertexArray();
    this.noise = [
      this.levels(noise.shape, SHAPE_SIZE, true, true),
      this.levels(noise.detail, DETAIL_SIZE, true, true),
      this.levels(noise.ground, GROUND_SIZE, false, true),
    ];
    this.setMasses(null);
    this.shadowMap = this.target(SHADOW_SIZE, SHADOW_SIZE, gl.LINEAR);
    this.shadowInto = this.framebuffer([this.shadowMap]);
  }

  setMasses(map: MassMap | null): void {
    if (this.masses !== null) this.gl.deleteTexture(this.masses);
    this.masses =
      map === null
        ? this.levels([new Uint8Array(4)], 1, false, false)
        : this.levels(map.levels, MASS_SIZE, false, false);
  }

  resize(width: number, height: number): void {
    if (width === this.width && height === this.height) return;
    const { gl } = this;
    this.letGo();
    this.width = width;
    this.height = height;
    this.picture = this.target(width, height, gl.LINEAR);
    this.marks = this.target(width, height, gl.NEAREST);
    this.into = this.framebuffer([this.picture, this.marks]);
  }

  prepare(values: CloudValues, shadow: boolean): void {
    const { gl } = this;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(this.vao);
    if (shadow) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowInto);
      setViewport(gl, 0, 0, SHADOW_SIZE, SHADOW_SIZE);
      this.begin(this.shadow, values);
      this.field(this.shadow);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.into);
    setViewport(gl, 0, 0, this.width, this.height);
    this.begin(this.walk, values);
    this.field(this.walk);
    this.texture(this.walk, 'uShadow', gl.TEXTURE_2D, this.shadowMap, 4);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    setViewport(gl, 0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    this.end();
  }

  draw(values: CloudValues, shades: boolean, grade: CloudGrade, depth: WebGLTexture | null): void {
    const { gl } = this;
    gl.bindVertexArray(this.vao);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    if (shades && depth !== null) {
      gl.disable(gl.DEPTH_TEST);
      blendKeeping(gl, gl.ZERO, gl.SRC_COLOR);
      this.begin(this.shade, values);
      gl.uniform1i(this.shade.uniforms['uOutputTransform'] ?? null, grade.outputTransform);
      this.texture(this.shade, 'uSceneDepth', gl.TEXTURE_2D, depth, 0);
      this.texture(this.shade, 'uShadow', gl.TEXTURE_2D, this.shadowMap, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.enable(gl.DEPTH_TEST);
    blendCovering(gl, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.begin(this.over, values);
    gl.uniform1i(this.over.uniforms['uOutputTransform'] ?? null, grade.outputTransform);
    gl.uniform1f(this.over.uniforms['uOutputExposure'] ?? null, grade.outputExposure);
    this.texture(this.over, 'uSceneDepth', gl.TEXTURE_2D, depth, 0);
    this.texture(this.over, 'uPicture', gl.TEXTURE_2D, this.picture, 1);
    this.texture(this.over, 'uMarks', gl.TEXTURE_2D, this.marks, 2);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    blendCovering(gl, gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    endBlend(gl);
    gl.depthMask(true);
    this.end();
  }

  dispose(): void {
    const { gl } = this;
    this.letGo();
    for (const { program } of [this.shadow, this.walk, this.shade, this.over]) {
      gl.deleteProgram(program);
    }
    for (const texture of [...this.noise, this.masses, this.shadowMap]) gl.deleteTexture(texture);
    gl.deleteFramebuffer(this.shadowInto);
    gl.deleteVertexArray(this.vao);
  }

  /** Back to what the renderer's own draws assume: no texture of these left on a unit, and the first one active. */
  private end(): void {
    const { gl } = this;
    for (let unit = 0; unit < 5; unit++) {
      gl.activeTexture(gl.TEXTURE0 + FIRST_UNIT + unit);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindTexture(gl.TEXTURE_3D, null);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST);
  }

  private begin({ program, uniforms }: Program, values: CloudValues): void {
    const { gl } = this;
    gl.useProgram(program);
    for (const name in uniforms) {
      const value = values[name as CloudValue] as Float32Array | undefined;
      if (value === undefined) continue;
      const at = uniforms[name] ?? null;
      if (value.length === 1) gl.uniform1fv(at, value);
      else if (value.length === 2) gl.uniform2fv(at, value);
      else if (value.length === 3) gl.uniform3fv(at, value);
      else gl.uniform4fv(at, value);
    }
  }

  private field(of: Program): void {
    const { gl } = this;
    this.texture(of, 'uShape', gl.TEXTURE_3D, this.noise[0] ?? null, 0);
    this.texture(of, 'uDetail', gl.TEXTURE_3D, this.noise[1] ?? null, 1);
    this.texture(of, 'uGround', gl.TEXTURE_2D, this.noise[2] ?? null, 2);
    this.texture(of, 'uMasses', gl.TEXTURE_2D, this.masses, 3);
  }

  private texture(
    { uniforms }: Program,
    name: string,
    target: GLenum,
    texture: WebGLTexture | null,
    slot: number,
  ): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + FIRST_UNIT + slot);
    gl.bindTexture(target, texture);
    gl.uniform1i(uniforms[name] ?? null, FIRST_UNIT + slot);
  }

  private levels(
    levels: readonly Uint8Array[],
    size: number,
    volume: boolean,
    repeats: boolean,
  ): WebGLTexture | null {
    const { gl } = this;
    const texture = gl.createTexture();
    const target = volume ? gl.TEXTURE_3D : gl.TEXTURE_2D;
    gl.bindTexture(target, texture);
    const { RGBA8, RGBA, UNSIGNED_BYTE: bytes } = gl;
    if (volume) gl.texStorage3D(target, levels.length, RGBA8, size, size, size);
    else gl.texStorage2D(target, levels.length, RGBA8, size, size);
    for (const [level, data] of levels.entries()) {
      const n = Math.max(size >> level, 1);
      if (volume) gl.texSubImage3D(target, level, 0, 0, 0, n, n, n, RGBA, bytes, data);
      else gl.texSubImage2D(target, level, 0, 0, n, n, RGBA, bytes, data);
    }
    const wrap = repeats ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) {
      gl.texParameteri(target, axis, wrap);
    }
    gl.bindTexture(target, null);
    return texture;
  }

  private target(width: number, height: number, filter: GLenum): WebGLTexture | null {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null);
    return texture;
  }

  private framebuffer(colours: readonly (WebGLTexture | null)[]): WebGLFramebuffer | null {
    const { gl } = this;
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    const buffers = colours.map((texture, i) => {
      const at = gl.COLOR_ATTACHMENT0 + i;
      gl.framebufferTexture2D(gl.FRAMEBUFFER, at, gl.TEXTURE_2D, texture, 0);
      return at;
    });
    gl.drawBuffers(buffers);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (status !== gl.FRAMEBUFFER_COMPLETE) throw new Error(`clouds: framebuffer status ${status}`);
    return framebuffer;
  }

  private letGo(): void {
    const { gl } = this;
    if (this.into !== null) gl.deleteFramebuffer(this.into);
    if (this.picture !== null) gl.deleteTexture(this.picture);
    if (this.marks !== null) gl.deleteTexture(this.marks);
    this.into = null;
    this.picture = null;
    this.marks = null;
  }
}
