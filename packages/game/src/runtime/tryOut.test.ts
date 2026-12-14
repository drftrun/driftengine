import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import type { ProjectData, SceneData } from '../project/types.ts';
import { tryOut } from './tryOut.ts';

function race(moves = 'camera'): ProjectData {
  const project = createProject('Race');
  const scene = project.scenes['main'] as SceneData;
  Object.assign(scene.entities, {
    coin: { name: 'Coin', position: [6, 0.6, -6], components: { shape: {}, pickup: {} } },
    end: {
      name: 'End',
      position: [-6, 1, -8],
      components: { shape: { size: [2, 2, 2] }, body: { kind: 'zone' } },
      rules: [
        {
          when: { type: 'touch' },
          if: [{ type: 'variable', variable: 'score', is: '>=', value: 1 }],
          do: [{ type: 'win', text: 'Done' }],
        },
      ],
    },
  });
  (scene.entities['player'] as { components: Record<string, unknown> }).components['character'] = {
    moves,
  };
  return project;
}

describe('trying a game out', () => {
  it.each(['camera', 'world', 'turn'])(
    'WALKS TO A THING AND THEN TO A PLACE, whatever way %s moves it, and says it was won',
    (moves) => {
      const run = tryOut(race(moves), {
        seconds: 14,
        inputs: [
          { at: 0, for: 4, go_to: 'coin' },
          { at: 4, for: 10, go_to: [-6, 0, -8] },
        ],
      });
      expect(run.won).toBe(true);
      expect(run.text).toContain('WON');
      expect(run.text).toContain('score 0 → 1');
      expect(run.text).toContain('coin “Coin” went');
      expect(run.variables['score']).toBe(1);
    },
  );

  it('is the same run every time, and says when nothing came of it', () => {
    const options = {
      seconds: 3,
      inputs: [{ at: 0, for: 3, stick: { move: [0.3, 1] } }],
      watch: ['coin', 'nobody'],
    };
    const first = tryOut(race(), options);
    expect(tryOut(race(), options)).toEqual(first);
    expect(first.won).toBeNull();
    expect(first.text).toContain('Neither won nor lost after 3 s');
    expect(first.text).toContain('There is nothing called nobody');
  });
});
