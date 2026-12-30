import { expect, test } from 'vitest';
import { isBvh, readBvh } from './bvh.ts';
import { readModel } from './readModel.ts';

/** Two joints and two pictures: the arm is turned a quarter about up, and then about ahead as well. */
const SMALL = `HIERARCHY
ROOT The Hips
{
  OFFSET 0 0 0
  CHANNELS 6 Xposition Yposition Zposition Zrotation Yrotation Xrotation
  JOINT Leg
  {
    OFFSET 0 -80 0
    CHANNELS 3 Zrotation Yrotation Xrotation
    End Site
    {
      OFFSET 0 -10 0
    }
  }
  JOINT Head
  {
    OFFSET 0 70 0
    CHANNELS 3 Zrotation Yrotation Xrotation
    End Site
    {
      OFFSET 0 10 0
    }
  }
}
MOTION
Frames: 2
Frame Time: 0.5
0 80 0 0 0 0  0 90 0  0 0 0
0 80 100 0 0 0  90 90 0  0 0 0
`;

test('A RECORDING IS A SKELETON THAT STANDS ON THE FLOOR AND ONE MOVEMENT, in metres whatever it was counted in', () => {
  expect(isBvh(SMALL)).toBe(true);
  const { skin, clip, scale, framesPerSec } = readBvh(SMALL, 'step');
  expect(skin.joints).toEqual([
    { name: 'The Hips', parent: -1 },
    { name: 'Leg', parent: 0 },
    { name: 'Head', parent: 0 },
  ]);
  /* 150 tall without its ends is somebody of 1.7 m. */
  expect(scale).toBeCloseTo(1.7 / 165, 6);
  expect(framesPerSec).toBe(2);
  expect(clip).toMatchObject({ name: 'step', durationSec: 0.5 });
  /* The lowest joint is on the floor, so the hips are eighty over it. */
  expect(skin.inverseBind[13]).toBeCloseTo(-80 * scale, 5);
  expect(skin.inverseBind[16 + 13]).toBeCloseTo(0, 5);
  const moved = clip.tracks.find(({ joint, path }) => joint === 0 && path === 'translation');
  expect(moved?.values[5]).toBeCloseTo(100 * scale, 5);
});

test('TURNS GO IN THE ORDER THE FILE SAYS, and the short way from one picture to the next', () => {
  const leg = readBvh(SMALL).clip.tracks.find(
    ({ joint, path }) => joint === 1 && path === 'rotation',
  );
  const h = Math.SQRT1_2;
  [0, h, 0, h].forEach((x, i) => expect(leg?.values[i]).toBeCloseTo(x, 5));
  /* About z first and then about the y that has turned with it: z(90) times y(90). */
  [-0.5, 0.5, 0.5, 0.5].forEach((x, i) => expect(leg?.values[4 + i]).toBeCloseTo(x, 5));
});

test('what is short of a picture, or no recording at all, is said', async () => {
  expect(() => readBvh('solid cube')).toThrow(/does not begin with HIERARCHY/);
  expect(() => readBvh(SMALL.replace('Frames: 2', 'Frames: 3'))).toThrow(
    /says 3 frames of 12 numbers, and has 24/,
  );
  const read = await readModel({ name: 'step.BVH', bytes: new TextEncoder().encode(SMALL) });
  expect(read.meshes).toHaveLength(0);
  expect(read.clips?.[0]?.name).toBe('step');
  expect(read.notes.join(' ')).toMatch(/3 joints, 0\.50 s at 2 pictures/);
});
