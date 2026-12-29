import { mat4, vec4 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';

import {
  SCENE_DISTANCE_GLSL,
  SCENE_DISTANCE_WGSL,
  SCENE_FAR,
  sceneDistanceAt,
  sceneDistanceTerms,
} from './sceneDistance.ts';

/* What each kind of context pre-multiplies a projection by, column-major, and what its buffer makes of what comes out: WebGPU and a WebGL2 context with clip control reverse it into 0 to 1, and one without keeps -1 to 1 and halves that. */
const REVERSED = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -0.5, 0, 0, 0, 0.5, 1];
const AS_IT_IS = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const CONTEXTS = [
  ['WebGPU', 'webgpu', REVERSED, (z: number) => z],
  ['WebGL2 that reverses', 'webgl2', REVERSED, (z: number) => z],
  ['WebGL2 without clip control', 'webgl2', AS_IT_IS, (z: number) => z * 0.5 + 0.5],
] as const;
const CAMERAS = [
  ['a lens', mat4.perspective(mat4.create(), 1, 1.6, 0.05, 400)],
  ['a lens with no far end', mat4.perspective(mat4.create(), 0.8, 1.6, 0.1, Infinity)],
  ['one seen from the side', mat4.ortho(mat4.create(), -4, 4, -3, 3, 0.5, 60)],
] as const;

describe('how far what is drawn is, for a pass of its own', () => {
  for (const [name, backend, correction, kept] of CONTEXTS)
    for (const [camera, projection] of CAMERAS)
      it(`COMES BACK FROM THE BUFFER AS THE DISTANCE IT WENT IN WITH: ${name}, ${camera}`, () => {
        const terms = sceneDistanceTerms(
          { backend, depthCorrection: correction },
          projection,
          true,
          new Float32Array(4),
        );
        const whole = mat4.multiply(mat4.create(), correction as unknown as mat4, projection);
        for (const far of [0.6, 1, 2.5, 9, 45]) {
          const [, , z, w] = vec4.transformMat4(
            vec4.create(),
            [0.3, -0.2, -far, 1],
            whole,
          ) as unknown as [number, number, number, number];
          /* As a float buffer holds it. */
          const depth = Math.fround(kept(z / w));
          expect(Math.abs(sceneDistanceAt(depth, terms) / far - 1)).toBeLessThan(0.004);
        }
      });

  it('SAYS THAT IT IS NOT KNOWN WHERE THERE IS NO DEPTH, whatever a sampler with nothing bound gives', () => {
    const terms = new Float32Array(4).fill(7);
    sceneDistanceTerms(
      { backend: 'webgl2', depthCorrection: REVERSED },
      CAMERAS[0][1],
      false,
      terms,
    );
    for (const read of [0, 1]) expect(sceneDistanceAt(read, terms)).toBe(SCENE_FAR);
  });

  it('AND THAT NOTHING IS THERE WHERE NOTHING WAS DRAWN', () => {
    for (const [, backend, correction] of CONTEXTS) {
      const cleared = correction === REVERSED ? 0 : 1;
      const terms = sceneDistanceTerms(
        { backend, depthCorrection: correction },
        CAMERAS[1][1],
        true,
        new Float32Array(4),
      );
      expect(sceneDistanceAt(cleared, terms)).toBeGreaterThan(1e5);
    }
  });

  it('asks for a depth in full in both languages, which a sampler is not given unless told', () => {
    expect(SCENE_DISTANCE_GLSL).toMatch(/highp sampler2D depth/);
    expect(SCENE_DISTANCE_WGSL).toMatch(/texture_2d<f32>/);
  });
});
