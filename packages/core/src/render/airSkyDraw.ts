/** The WebGL2 half of a sky of real air: its program and the blocks it reads, made when one is first drawn. */
import type { AirTable } from '../environment/airTable.ts';
import type { SkyAir } from '../environment/skylight.ts';
import { AIR_BLOCK, airTexels, createAirSkyState, resolveAirSky } from './airSky.ts';
import { compileProgram, uniformLocations } from './shader.ts';
import { AIR_SKY_FRAG } from './shaders/airSky.ts';
import { skyVertFor } from './shaders/sky.ts';

/** How many airs are kept on the device: a scene has one, and one that changes its haze makes another now and then. */
const MOST_BLOCKS = 4;

export class AirSkyDraw {
  readonly uniforms: Record<string, WebGLUniformLocation>;
  private readonly program: WebGLProgram;
  private readonly state = createAirSkyState();
  /** By the table each came from, the one longest without being made first. */
  private readonly blocks = new Map<AirTable, WebGLTexture>();

  constructor(
    private readonly gl: WebGL2RenderingContext,
    reversedDepth: boolean,
  ) {
    this.program = compileProgram(gl, skyVertFor(reversedDepth), AIR_SKY_FRAG, 'airSky');
    this.uniforms = uniformLocations(gl, this.program, 'airSky');
  }

  /** The program in use, with everything of the air's bound. What every sky has is the caller's to bind. */
  use(air: SkyAir, sky: Parameters<typeof resolveAirSky>[1]): void {
    const { gl, uniforms: u } = this;
    const state = resolveAirSky(air, sky, this.state);
    gl.useProgram(this.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_3D, this.blockOf(air.table));
    gl.uniform1i(u['uAirTable'] ?? null, 0);
    gl.uniform4fv(u['uAirSun'] ?? null, state.airSun);
    gl.uniform4fv(u['uAirMoon'] ?? null, state.airMoon);
    gl.uniform4fv(u['uDiscLow'] ?? null, state.discLow);
    gl.uniform3fv(u['uDiscHigh'] ?? null, state.discHigh);
    gl.uniform2fv(u['uAirShape'] ?? null, state.airShape);
    gl.uniform3fv(u['uCloudColor'] ?? null, state.cloudColor);
    gl.uniform3fv(u['uStarlight'] ?? null, state.starlight);
    gl.uniform3fv(u['uStarlitGround'] ?? null, state.starlitGround);
  }

  private blockOf(table: AirTable): WebGLTexture | null {
    const held = this.blocks.get(table);
    if (held !== undefined) return held;
    const { gl } = this;
    const texture = gl.createTexture();
    if (texture === null) return null;
    const [width, height, depth] = AIR_BLOCK;
    gl.bindTexture(gl.TEXTURE_3D, texture);
    gl.texImage3D(
      gl.TEXTURE_3D,
      0,
      gl.RGBA16F,
      width,
      height,
      depth,
      0,
      gl.RGBA,
      gl.HALF_FLOAT,
      airTexels(table),
    );
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    this.blocks.set(table, texture);
    if (this.blocks.size > MOST_BLOCKS) this.letGo(this.blocks.keys().next().value as AirTable);
    return texture;
  }

  private letGo(table: AirTable): void {
    this.gl.deleteTexture(this.blocks.get(table) ?? null);
    this.blocks.delete(table);
  }

  dispose(): void {
    for (const table of [...this.blocks.keys()]) this.letGo(table);
    this.gl.deleteProgram(this.program);
  }
}
