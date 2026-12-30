import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import type { ProjectData, SceneData } from '../project/types.ts';
import { burningOf, prepareBurning } from './burning.ts';
import { NO_INPUT } from './input.ts';
import { Play } from './play.ts';

function scene(apart: number): ProjectData {
  const project = createProject('Test');
  const main = project.scenes['main'] as SceneData;
  main.entities = {
    ...main.entities,
    fire: { name: 'Fire', position: [0, 0.2, -4], components: { particles: { kind: 'fire' } } },
    heap: {
      name: 'Heap',
      position: [apart, 0.3, -4],
      components: { matter: { substance: 'straw', mass: 1, size: 0.4, burnt: 'stays' } },
      rules: [
        {
          when: { type: 'message', message: 'caught fire' },
          do: [{ type: 'add', variable: 'caught' }],
        },
      ],
    },
  };
  return project;
}

describe('what burns', () => {
  it('A FIRE SETS ALIGHT WHAT BURNS BESIDE IT, which says so, and not what is far off', async () => {
    const near = scene(0.15);
    await prepareBurning(near);
    const close = new Play({ project: near, scene: 'main' });
    const far = new Play({ project: scene(40), scene: 'main' });
    for (let i = 0; i < 60 * 30; i += 1) {
      close.step(NO_INPUT);
      far.step(NO_INPUT);
    }
    expect(burningOf(close.find('heap') as never)).toBeDefined();
    /* Laid in the fire's edge the heap catches and says so; forty metres off it never warms. */
    expect(close.number('caught')).toBeGreaterThanOrEqual(1);
    expect(far.number('caught')).toBe(0);
  }, 240_000);
});
