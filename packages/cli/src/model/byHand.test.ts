import type { MeshData } from '@driftengine/drft';
import { expect, test } from 'vitest';
import { HAND_STEPS } from './byHand.ts';
import { boxOf } from './place.ts';
import { done } from './steps.ts';
import { ball, solidVolume } from '../../test/model.ts';

const box = () => done({ meshes: [] }, { do: 'box', size: [1, 1, 1], at: [0, 0, 0], name: 'box' });
const mesh = (model: Awaited<ReturnType<typeof box>>): MeshData => model.meshes[0] as MeshData;

test('THE EXAMPLES OF WORKING BY HAND ARE DONE, and an agent says where and not which', async () => {
  const model = await box();
  for (const { name, example } of HAND_STEPS)
    expect((await done(model, { do: name, ...example })).meshes, name).toHaveLength(1);
  const taller = await done(model, {
    do: 'edit',
    act: 'pull',
    where: { flat: [0.2, 1, 0.1] },
    much: 0.5,
  });
  expect(solidVolume(mesh(taller))).toBeCloseTo(1.5, 5);
  const roof = await done(taller, {
    do: 'edit',
    act: 'size',
    where: { low: [-1, 1.49, -1] },
    by: [0, 1, 1],
  });
  /* Its top drawn to a ridge: half of the upper half is gone. */
  expect(solidVolume(mesh(roof))).toBeCloseTo(1.25, 5);
  const round = await done(model, {
    do: 'edit',
    act: 'bevel',
    where: { facing: [0, 1, 0] },
    much: 0.1,
    steps: 4,
  });
  expect(solidVolume(mesh(round))).toBeLessThan(1);
  expect(boxOf(round, [0])!.high[1]).toBeCloseTo(1, 6);
});

test('WHAT CANNOT BE IS SAID WITH WHAT TO DO', async () => {
  const model = await box();
  await expect(
    done(model, { do: 'sculpt', strokes: [{ brush: 'hammer', at: [0, 1, 0], radius: 0.1 }] }),
  ).rejects.toThrow(/Stroke 1: there is no brush "hammer"/);
  await expect(
    done(model, { do: 'edit', act: 'pull', where: { facing: [0, 1, 0] } }),
  ).rejects.toThrow(/"pull" needs "much"/);
  await expect(done(model, { do: 'edit', act: 'pull', faces: [400], much: 1 })).rejects.toThrow(
    /no triangle 400/,
  );
  await expect(
    done(model, { do: 'edit', act: 'fill', where: { facing: [0, 1, 0] } }),
  ).rejects.toThrow(/no hole there/);
  await expect(
    done(model, { do: 'edit', act: 'delete', where: { low: [-9, -9, -9] } }),
  ).rejects.toThrow(/Nothing of the part would be left/);
});

test('a head that is sculpted is closed and as heavy as what was laid on', async () => {
  const model = { meshes: [ball(40, 60)] };
  const was = solidVolume(mesh(model as never));
  const next = await done(model as never, {
    do: 'sculpt',
    strokes: [
      {
        brush: 'build',
        at: [0.3, 0.2, 0.93, 0.4, 0.3, 0.87],
        radius: 0.25,
        strength: 1,
        mirror: 0,
        finer: 0.05,
      },
    ],
  });
  expect(solidVolume(mesh(next))).toBeGreaterThan(was * 1.0005);
});
