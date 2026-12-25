import { describe, expect, it } from 'vitest';

import { MeshBuilder } from '../geometry/meshBuilder.ts';
import { skinCurvature, withSkinCurvature } from './skinCurvature.ts';

const ball = (radius: number) =>
  new MeshBuilder().addSphere([0, 0, 0], radius, [1, 1, 1], 0, 48, 32).build();

describe('how curved skin is', () => {
  it('IS ONE OVER THE RADIUS IN CENTIMETRES, of a ball the size of a fingertip and one the size of a head', () => {
    for (const radius of [0.005, 0.01, 0.02, 0.09]) {
      const curved = skinCurvature(ball(radius));
      const want = 0.01 / radius;
      for (const one of curved) expect(Math.abs(one / want - 1), `${radius} m`).toBeLessThan(0.05);
    }
  });

  it('is nothing on the flat, and the same on both sides of a seam', () => {
    const sheet = {
      positions: new Float32Array(27),
      normals: new Float32Array(27),
      indices: new Uint32Array(0),
    };
    for (let v = 0; v < 9; v += 1) {
      sheet.positions.set([(v % 3) * 0.002, 0, Math.floor(v / 3) * 0.002], v * 3);
      sheet.normals.set([0, 1, 0], v * 3);
    }
    expect([...skinCurvature(sheet)]).toEqual(new Array(9).fill(0));
    const mesh = ball(0.01);
    const curved = skinCurvature(mesh);
    const at = (v: number): string =>
      [0, 1, 2].map((c) => (mesh.positions[v * 3 + c] as number).toFixed(6)).join();
    const said = new Map<string, number>();
    curved.forEach((one, v) => {
      expect(said.get(at(v)) ?? one).toBe(one);
      said.set(at(v), one);
    });
    expect(said.size, 'and there are such').toBeLessThan(curved.length);
  });

  it('goes into the lane skin reads, below nothing, and leaves what the others say', () => {
    const mesh = ball(0.01);
    const n = mesh.positions.length / 3;
    const channel = new Float32Array(n * 4).map((_, i) => [0.5, 0.25, 1, 0][i % 4] as number);
    const told = withSkinCurvature({ ...mesh, channel }).channel as Float32Array;
    expect([...told.subarray(0, 3)]).toEqual([0.5, 0.25, 1]);
    expect(told[3]).toBeCloseTo(-1, 1);
    expect([...(withSkinCurvature(mesh).channel as Float32Array).subarray(0, 3)]).toEqual([
      0, 1, 1,
    ]);
    expect(channel[3], 'and what was given is as it was').toBe(0);
  });
});
