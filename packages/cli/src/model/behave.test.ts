import { expect, it } from 'vitest';

import { readDrft, writeDrft } from '@driftengine/drft';
import { behaviourFrom } from '@driftengine/game';
import { done } from './steps.ts';

const DOOR =
  'component Door {\n    speed: f32 = 1\n}\n\nsystem Doors {\n    writes Door\n    update {\n        for e in query<Door>() {\n            e.Door.speed = 2\n        }\n    }\n}\n';
const EMPTY = { meshes: [] };

it('A MODEL IS GIVEN WHAT IT DOES IN WORDS THAT COMPILE, which are read out of its file again', async () => {
  const box = await done(EMPTY, { do: 'box', size: [1, 2, 0.1], at: [0, 1, 0], name: 'door' });
  const made = await done(box, {
    do: 'behave',
    scripts: { 'scripts/door.drs': DOOR },
    wears: { Door: { speed: 3 } },
  });
  const read = readDrft(writeDrft(made));
  expect(behaviourFrom(read.data[0]?.values)).toEqual({
    scripts: { 'scripts/door.drs': DOOR },
    wears: { Door: { speed: 3 } },
  });
  expect(read.meshes).toHaveLength(1);
  /* From a file beside it, with everything it declares; and out again. */
  const told = await done(box, { do: 'behave', scripts: ['parts/door.drs'] }, {
    read: async () => new TextEncoder().encode(DOOR),
  } as never);
  expect(behaviourFrom(told.data?.[0]?.values)?.wears).toEqual({ Door: {} });
  expect((await done(made, { do: 'behave', none: true })).data).toBeUndefined();
});

it('AND ONE THAT DOES NOT COMPILE, OR IS NOT DECLARED, IS REFUSED WHERE IT STANDS', async () => {
  const say = async (step: Record<string, unknown>): Promise<string> =>
    done(EMPTY, { do: 'behave', ...step } as never).then(() => 'taken', String);
  expect(
    await say({ scripts: { 'scripts/a.drs': 'component Door {\n    speed: f32 =\n}\n' } }),
  ).toMatch(/scripts\/a\.drs:3|expression/);
  expect(await say({ scripts: { 'scripts/a.drs': DOOR }, wears: { Hatch: {} } })).toMatch(
    /component called Hatch/,
  );
  expect(await say({})).toMatch(/no script to put/);
});
