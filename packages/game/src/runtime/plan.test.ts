import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import { readPlan } from '../project/plans.ts';
import type { ProjectData, SceneData } from '../project/types.ts';
import { validate } from '../project/validate.ts';
import { damage } from './harm.ts';
import { NO_INPUT } from './input.ts';
import { Play } from './play.ts';

function scene(): ProjectData {
  const project = createProject('Test');
  const main = project.scenes['main'] as SceneData;
  main.entities = {
    ...main.entities,
    guard: {
      name: 'Guard',
      position: [0, 0.9, -6],
      components: {
        shape: { kind: 'capsule', size: [0.6, 1.8, 0.6] },
        character: { control: 'none' },
        health: { amount: 10, atZero: 'nothing' },
        mind: { kind: 'plan', plan: 'flee when hurt\nchase when sees\npatrol', walls: false },
      },
    },
  };
  return project;
}

const apart = (play: Play): number => {
  const [a, b] = [play.find('guard'), play.find('player')];
  return Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.z ?? 0) - (b?.z ?? 0));
};

describe('a mind that follows a plan', () => {
  it('CHASES WHOM IT SEES WHILE IT IS WHOLE, AND FLEES ONCE IT IS HURT, the first line that holds being what it does', () => {
    const play = new Play({ project: scene(), scene: 'main' });
    const start = apart(play);
    for (let i = 0; i < 90; i += 1) play.step(NO_INPUT);
    const chased = apart(play);
    expect(chased).toBeLessThan(start - 1);
    const guard = play.find('guard');
    if (guard === undefined) throw new Error('no guard');
    damage(play, guard, 6);
    for (let i = 0; i < 120; i += 1) play.step(NO_INPUT);
    expect(apart(play)).toBeGreaterThan(chased + 1.5);
  });

  it('says what a line cannot mean', () => {
    expect(readPlan('chase when sees\npatrol')).toHaveLength(2);
    expect(readPlan('dance')).toMatch(/Line 1 does "dance"/);
    expect(readPlan('chase when blue')).toMatch(/waits for "blue"/);
    const project = scene();
    const guard = project.scenes['main']?.entities['guard'];
    if (guard?.components?.['mind'] === undefined) throw new Error('no mind');
    guard.components['mind']['plan'] = 'chase when sees and dances';
    expect(
      validate(project)
        .map((one) => one.message)
        .join(' '),
    ).toMatch(/Guard's plan cannot be followed\. Line 1 waits for "dances"/);
  });
});
