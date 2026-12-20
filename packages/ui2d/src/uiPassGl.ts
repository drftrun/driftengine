/** The WebGL2 half of an interface pass: one program and one buffer of instances, with the state it found put back. */
import { blendCovering } from '@driftengine/core';
import { GLYPH_REACH } from './glyphAtlas.ts';
import { UI_FRAG, UI_VERT } from './shaders/ui.ts';
import { COLORED_LETTERS, UI_FLOATS } from './uiBatch.ts';
import type { UiBatch } from './uiBatch.ts';
import { LETTERS_UNIT, PICTURE_UNIT } from './uiStore.ts';
import type { UiStore } from './uiStore.ts';

const STRIDE = UI_FLOATS * 4;

export interface UiDrawn {
  draw(batch: UiBatch, toClip: Float32Array, gain: number, transform: number): void;
  dispose(): void;
}

export function createUiGl(
  gl: WebGL2RenderingContext,
  store: UiStore,
  inWorld: boolean,
  label: string,
): UiDrawn {
  const compiled = (kind: number, source: string): WebGLShader => {
    const made = gl.createShader(kind);
    if (made === null) throw new Error(`${label}: createShader failed`);
    gl.shaderSource(made, source);
    gl.compileShader(made);
    if (gl.getShaderParameter(made, gl.COMPILE_STATUS) !== true)
      throw new Error(`${label}: ${gl.getShaderInfoLog(made) ?? ''}`);
    return made;
  };
  const program = gl.createProgram();
  const parts = [compiled(gl.VERTEX_SHADER, UI_VERT), compiled(gl.FRAGMENT_SHADER, UI_FRAG)];
  for (const one of parts) gl.attachShader(program, one);
  gl.linkProgram(program);
  for (const one of parts) gl.deleteShader(one);
  if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true)
    throw new Error(`${label}: ${gl.getProgramInfoLog(program) ?? ''}`);
  const at = (name: string): WebGLUniformLocation | null => gl.getUniformLocation(program, name);
  const places = {
    toClip: at('uToClip'),
    gain: at('uGain'),
    reach: at('uReach'),
    letters: at('uLetters'),
    picture: at('uPicture'),
    transform: at('uOutputTransform'),
    exposure: at('uOutputExposure'),
  };
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  let room = 0;
  /** The attributes from an instance on: WebGL2 has no first instance to draw from. */
  const point = (first: number): void => {
    for (let i = 0; i < 8; i += 1) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE, first * STRIDE + i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
  };

  return {
    draw(batch, toClip, gain, transform) {
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      if (room < batch.instances.length) {
        room = batch.instances.length;
        gl.bufferData(gl.ARRAY_BUFFER, room * 4, gl.DYNAMIC_DRAW);
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.instances, 0, batch.count * UI_FLOATS);
      gl.uniformMatrix4fv(places.toClip, false, toClip);
      gl.uniform1f(places.gain, gain);
      gl.uniform1f(places.reach, GLYPH_REACH);
      gl.uniform1i(places.transform, transform);
      gl.uniform1f(places.exposure, 1);
      gl.uniform1i(places.letters, LETTERS_UNIT);
      gl.uniform1i(places.picture, PICTURE_UNIT);

      const blendWas = gl.getParameter(gl.BLEND) as boolean;
      const depthTestWas = gl.getParameter(gl.DEPTH_TEST) as boolean;
      const depthMaskWas = gl.getParameter(gl.DEPTH_WRITEMASK) as boolean;
      const cullWas = gl.getParameter(gl.CULL_FACE) as boolean;
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      blendCovering(gl, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      /* In the world it is tested by the compare the frame has set, reversed or not, and never written. */
      if (inWorld) gl.enable(gl.DEPTH_TEST);
      else gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.activeTexture(gl.TEXTURE0 + LETTERS_UNIT);
      gl.bindTexture(gl.TEXTURE_2D, store.letters.gl);
      gl.activeTexture(gl.TEXTURE0 + PICTURE_UNIT);

      let first = 0;
      for (let run = 0; run < batch.runCount; run += 1) {
        const slot = batch.runs[run * 2] as number;
        const count = batch.runs[run * 2 + 1] as number;
        const picture = slot < 0 ? store.colored : store.pictures[slot];
        if (slot === COLORED_LETTERS || slot < 0 || (picture?.gl ?? null) !== null) {
          gl.bindTexture(gl.TEXTURE_2D, picture?.gl ?? null);
          point(first);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
        }
        first += count;
      }

      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0 + LETTERS_UNIT);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
      gl.depthMask(depthMaskWas);
      if (cullWas) gl.enable(gl.CULL_FACE);
      if (depthTestWas) gl.enable(gl.DEPTH_TEST);
      else gl.disable(gl.DEPTH_TEST);
      if (!blendWas) gl.disable(gl.BLEND);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      gl.bindVertexArray(null);
    },
    dispose() {
      gl.deleteProgram(program);
      gl.deleteVertexArray(vao);
      gl.deleteBuffer(buffer);
    },
  };
}
