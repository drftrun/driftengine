import { expect, it } from 'vitest';
import { Camera } from './camera.ts';
import { equirectToCubeFaces } from './equirectToCube.ts';
import { PROBE_FACES } from './probeFaces.ts';

/**
 * Which way a texel of a side faces, from the specification's own table of `sc`, `tc` and `ma`, written out as it is
 * printed there. `s` and `t` run from -1 to 1, right and down the side.
 */
const SPECIFICATION: readonly ((s: number, t: number) => [number, number, number])[] = [
  (s, t) => [1, -t, -s],
  (s, t) => [-1, -t, s],
  (s, t) => [s, 1, t],
  (s, t) => [s, -1, -t],
  (s, t) => [s, -t, 1],
  (s, t) => [-s, -t, -1],
];

const unit = (v: readonly number[]): number[] => {
  const length = Math.hypot(...v);
  return v.map((one) => one / length);
};

const CORNERS = [
  [-0.5, -0.5],
  [0.5, -0.5],
  [-0.5, 0.5],
  [0.5, 0.5],
] as const;

it('EVERY CORNER OF EVERY SIDE OF A PHOTOGRAPH IS THE MIRRORED WORLD, AS A CUBE IS READ, so one sign puts it right', () => {
  const camera = new Camera();
  camera.position[0] = camera.position[1] = camera.position[2] = 0;
  camera.fovYDeg = 90;
  PROBE_FACES.forEach((aim, side) => {
    camera.yaw = aim.yaw;
    camera.pitch = aim.pitch;
    camera.updateMatrices(1);
    const m = camera.invViewProjection;
    for (const [s, t] of CORNERS) {
      /* The picture's own right and down: the first row of a side is the top of what the camera sees. */
      const [x, y] = [s, -t];
      const far = [0, 1, 2, 3].map(
        (row) =>
          (m[row] as number) * x +
          (m[4 + row] as number) * y +
          (m[8 + row] as number) +
          (m[12 + row] as number),
      );
      const seen = unit([0, 1, 2].map((row) => (far[row] as number) / (far[3] as number)));
      const [dx, dy, dz] = unit((SPECIFICATION[side] as (typeof SPECIFICATION)[0])(s, t));
      const wanted = [-(dx as number), dy as number, dz as number];
      seen.forEach((one, i) =>
        expect([side, s, t, i, one]).toEqual([
          side,
          s,
          t,
          i,
          expect.closeTo(wanted[i] as number, 4),
        ]),
      );
    }
  });
});

it('a sky that is loaded is kept the same way round as one that is photographed', () => {
  /* Red, green and blue are the direction itself, so a texel says which way it was read from. */
  const [width, height] = [512, 256];
  const data = new Float32Array(width * height * 3);
  for (let row = 0; row < height; row++)
    for (let column = 0; column < width; column++) {
      const from = ((row + 0.5) / height) * Math.PI;
      const yaw = ((column + 0.5) / width - 0.5) * 2 * Math.PI;
      data.set(
        [Math.sin(from) * Math.sin(yaw), Math.cos(from), -Math.sin(from) * Math.cos(yaw)],
        (row * width + column) * 3,
      );
    }
  const size = 8;
  const faces = equirectToCubeFaces({ width, height, data }, size, true);
  faces.forEach((texels, side) => {
    for (const [column, row] of [
      [1, 1],
      [6, 1],
      [1, 6],
      [6, 6],
    ] as const) {
      const at = (i: number): number => ((i + 0.5) / size) * 2 - 1;
      const [dx, dy, dz] = unit(
        (SPECIFICATION[side] as (typeof SPECIFICATION)[0])(at(column), at(row)),
      );
      const read = texels.subarray((row * size + column) * 4, (row * size + column) * 4 + 3);
      [-(dx as number), dy as number, dz as number].forEach((one, i) =>
        expect(read[i]).toBeCloseTo(one, 1),
      );
    }
  });
});
