import { COVER_SIDE, type CoverGrid } from './coverGrid.ts';
import { compileProgram, uniformLocations } from './shader.ts';
import { FALLING_FRAG, FALLING_VERT, SPLASH_FRAG, SPLASH_VERT } from './shaders/falling.ts';

/**
 * What falls, on WebGL2: two programs and no buffer, since the card places every drop itself. See `falling.ts`.
 */
export interface FallingProgram {
  readonly program: WebGLProgram;
  readonly uniforms: Record<string, WebGLUniformLocation>;
}

export class FallingRenderer {
  readonly falls: FallingProgram;
  readonly lands: FallingProgram;
  /** Nothing in it: a drop is made of its number. */
  private readonly vao: WebGLVertexArrayObject | null;
  /** The heights of a game's own ground, and whose they are. */
  private readonly cover: WebGLTexture | null;
  private held: CoverGrid | null = null;
  private revision = -1;

  constructor(gl: WebGL2RenderingContext) {
    const made = (vertex: string, fragment: string, label: string): FallingProgram => {
      const program = compileProgram(gl, vertex, fragment, label);
      return { program, uniforms: uniformLocations(gl, program, label) };
    };
    this.falls = made(FALLING_VERT, FALLING_FRAG, 'falling');
    this.lands = made(SPLASH_VERT, SPLASH_FRAG, 'splash');
    this.vao = gl.createVertexArray();
    this.cover = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.cover);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32F, COVER_SIDE, COVER_SIDE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }

  /** The numbers of one program's own and of both, and the heights on `unit`. The program is in use. */
  bind(
    gl: WebGL2RenderingContext,
    of: FallingProgram,
    own: Readonly<Record<string, Float32Array>>,
    both: Readonly<Record<string, Float32Array>>,
    cover: CoverGrid | null,
    unit: number,
  ): void {
    upload(gl, of.uniforms, own);
    upload(gl, of.uniforms, both);
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, this.cover);
    if (cover !== null && (cover !== this.held || cover.revision !== this.revision)) {
      this.held = cover;
      this.revision = cover.revision;
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        COVER_SIDE,
        COVER_SIDE,
        gl.RED,
        gl.FLOAT,
        cover.heights,
      );
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(of.uniforms['uCover'] ?? null, unit);
  }

  draw(gl: WebGL2RenderingContext, count: number): void {
    gl.bindVertexArray(this.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    gl.bindVertexArray(null);
  }

  dispose(gl: WebGL2RenderingContext): void {
    gl.deleteProgram(this.falls.program);
    gl.deleteProgram(this.lands.program);
    gl.deleteVertexArray(this.vao);
    gl.deleteTexture(this.cover);
  }
}

function upload(
  gl: WebGL2RenderingContext,
  u: Record<string, WebGLUniformLocation>,
  numbers: Readonly<Record<string, Float32Array>>,
): void {
  for (const name in numbers) {
    const value = numbers[name] as Float32Array;
    const at = u[name] ?? null;
    if (name === 'uShelterMatrix') gl.uniformMatrix4fv(at, false, value);
    else if (value.length === 1) gl.uniform1fv(at, value);
    else if (value.length === 3) gl.uniform3fv(at, value);
    else gl.uniform4fv(at, value);
  }
}
