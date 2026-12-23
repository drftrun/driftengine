import { JOINT_REVOLUTE } from '@driftengine/physics';
import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import type { EntityData, ProjectData, SceneData } from '../project/types.ts';
import { damage } from './harm.ts';
import { NO_INPUT } from './input.ts';
import { walkerOf } from './character.ts';
import { limpOf } from './limp.ts';
import { Play } from './play.ts';

function game(add: Record<string, EntityData>, scene: Partial<SceneData> = {}): ProjectData {
  const project = createProject('Test');
  const main = project.scenes['main'] as SceneData;
  Object.assign(main, scene);
  main.entities = { ...main.entities, ...add };
  return project;
}

const run = (play: Play, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds * 60); i += 1) play.step(NO_INPUT);
};

describe('a joint', () => {
  /* A rope tied to another thing runs from that thing to this one, and keeps them no further apart than its length. */
  const tied = (z: number): ProjectData =>
    game({
      post: {
        name: 'Post',
        position: [0, 0.5, 0],
        components: { shape: { size: [0.4, 1, 0.4] }, body: {} },
      },
      crate: {
        name: 'Crate',
        position: [0, 0.3, z],
        components: {
          shape: { size: [0.6, 0.6, 0.6] },
          body: { kind: 'loose', mass: 50 },
          joint: { kind: 'rope', to: 'post', length: 3.5 },
        },
      },
    });
  const apart = (play: Play): number => {
    const [post, crate] = [play.find('post'), play.find('crate')];
    return Math.hypot((crate?.x ?? 0) - (post?.x ?? 0), (crate?.z ?? 0) - (post?.z ?? 0));
  };

  it('LETS A CRATE ON A ROPE TO A POST LIE SLACK WHERE IT IS, on the ground', () => {
    const play = new Play({ project: tied(-3), scene: 'main' });
    run(play, 2);
    /* Lying 3 m from the post on a 3.5 m rope: nothing pulls, so it stays on the ground where it was. */
    expect(play.find('crate')?.y).toBeGreaterThan(0.2);
    expect(apart(play)).toBeCloseTo(3, 1);
  });

  it('HOLDS A CRATE NO FURTHER FROM THE POST THAN THE ROPE IS LONG', () => {
    const play = new Play({ project: tied(-5), scene: 'main' });
    run(play, 3);
    /* Laid 5 m out on a 3.5 m rope: drawn in to the rope's length and held there, on the ground. */
    expect(apart(play)).toBeLessThan(3.6);
    expect(play.find('crate')?.y).toBeGreaterThan(0.2);
  });

  it('HOLDS A CRATE ON A ROPE FROM NOTHING, where it would have fallen to the ground', () => {
    const crate = (joint: boolean): EntityData => ({
      name: 'Crate',
      position: [0, 4, -3],
      components: {
        shape: { size: [0.6, 0.6, 0.6] },
        body: { kind: 'loose', mass: 5 },
        ...(joint ? { joint: { kind: 'rope', length: 1.5, at: [0, 0.3, 0] } } : {}),
      },
    });
    const hung = new Play({ project: game({ crate: crate(true) }), scene: 'main' });
    const fell = new Play({ project: game({ crate: crate(false) }), scene: 'main' });
    run(hung, 3);
    run(fell, 3);
    /* The rope's top is 1.5 m over the crate's lid at 4.3 m: the lid hangs at 4.3 and the crate's middle at 4. */
    expect(hung.find('crate')?.y).toBeGreaterThan(3.7);
    expect(fell.find('crate')?.y).toBeLessThan(0.5);
  });

  it('says what it says when a pull breaks it', () => {
    const play = new Play({
      project: game(
        {
          crate: {
            name: 'Crate',
            position: [0, 4, -3],
            components: {
              shape: {},
              body: { kind: 'loose', mass: 400 },
              joint: { kind: 'weld', breaks: 5, says: 'snapped' },
            },
          },
        },
        {
          rules: [
            {
              when: { type: 'message', message: 'snapped' },
              do: [{ type: 'add', variable: 'snaps' }],
            },
          ],
        },
      ),
      scene: 'main',
    });
    run(play, 2);
    expect(play.number('snaps')).toBe(1);
    expect(play.find('crate')?.y, 'and once broken it falls').toBeLessThan(1);
  });
});

describe('somebody who falls limp', () => {
  it.each([
    ['as they always have', {}, 0],
    ['with joints that go only as far as they do', { joints: 'hard' }, 2],
  ] as const)(
    'LIES ON THE GROUND WHERE THEY FELL, and takes every bone of it away with them, %s',
    (_, person, hinges) => {
      const play = new Play({
        project: game({
          who: {
            name: 'Who',
            position: [0, 0, -4],
            components: { person, character: { control: 'none' }, health: { atZero: 'falls' } },
          },
        }),
        scene: 'main',
      });
      run(play, 0.5);
      const before = play.solids.world.bodies.count;
      const who = play.find('who');
      if (who === undefined) throw new Error('nobody');
      damage(play, who, 1000);
      run(play, 0.05);
      const doll = limpOf(who)?.doll;
      if (doll === undefined) throw new Error('not limp');
      /* Two knees are hinges, or none of them is. */
      const { joints } = play.solids.world;
      const types = [...joints.type.subarray(0, joints.count)];
      expect(types.filter((type) => type === JOINT_REVOLUTE).length >= hinges).toBe(true);
      expect(types.includes(JOINT_REVOLUTE)).toBe(hinges > 0);
      /* Their hips start where standing put them, most of a metre up, and end a hand or two off the ground. */
      expect(doll.rootY()).toBeGreaterThan(0.7);
      run(play, 3);
      expect(doll.rootY()).toBeLessThan(0.4);
      expect(doll.rootY()).toBeGreaterThan(0);
      expect(Math.hypot(doll.rootX(), doll.rootZ() + 4)).toBeLessThan(1.5);
      expect(who.y, 'and the thing is where they lie').toBeCloseTo(doll.rootY(), 3);
      expect(play.solids.world.bodies.count).toBeGreaterThan(before + 8);
      play.destroy(who);
      run(play, 0.1);
      expect(play.solids.world.bodies.count).toBeLessThan(before);
    },
  );

  it('FALLS THE WAY THEY RAN, with the push on top of it', () => {
    const play = new Play({
      project: game({
        who: {
          name: 'Who',
          position: [0, 0, -4],
          components: { person: {}, character: { control: 'none' }, health: { atZero: 'falls' } },
        },
      }),
      scene: 'main',
    });
    run(play, 0.5);
    const who = play.find('who');
    if (who === undefined) throw new Error('nobody');
    walkerOf(play, who).controller.velX = 6;
    damage(play, who, 1000);
    const doll = limpOf(who)?.doll;
    const { velX, velY } = play.solids.world.bodies;
    for (const body of doll?.bodyOf ?? []) {
      if (body < 0) continue;
      expect(velX[body]).toBeCloseTo(6, 5);
      expect(velY[body]).toBeCloseTo(0.5, 1);
    }
  });
});
