import { expect, it } from 'vitest';
import { NO_INPUT, Play, validate } from '@driftengine/game';
import { EMPTIES } from './empties.ts';

it.each(EMPTIES)(
  '$id HAS NOTHING WRONG IN IT, and whoever is played moves when asked',
  ({ id, make }) => {
    const project = make();
    expect(validate(project, new Set())).toEqual([]);
    const play = new Play({ project, scene: project.game.start, scripts: null });
    const step = (steps: number, x = 0, y = 0): void => {
      for (let i = 0; i < steps; i += 1) play.step({ ...NO_INPUT, sticks: { move: [x, y] } });
    };
    step(90);
    const [player] = play.tagged('player');
    if (id === 'nothing') return expect(player).toBeUndefined();
    const before = [player?.x ?? 0, player?.z ?? 0];
    expect(player?.y).toBeGreaterThan(-0.5);
    step(90, id === 'side' ? 1 : 0, id === 'side' ? 0 : 1);
    expect(Math.hypot((player?.x ?? 0) - before[0], (player?.z ?? 0) - before[1])).toBeGreaterThan(
      1,
    );
    expect(player?.y).toBeGreaterThan(-0.5);
  },
);
