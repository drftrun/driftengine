import { createEnvironment } from '@driftengine/core';
import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import type { ComponentData } from '../project/types.ts';
import { Play } from '../runtime/play.ts';
import { Underwater } from './underwater.ts';

/** A game with one water in it, its surface two metres up. */
function under(water: ComponentData, eye: readonly [number, number, number], night = false) {
  const project = createProject('Deep');
  const scene = project.scenes[project.game.start];
  if (scene === undefined) throw new Error('a project has a scene');
  scene.world = { wind: 0 };
  scene.entities = {
    lake: { name: 'Lake', position: [0, 2, 0], tags: [], components: { water } },
  };
  const play = new Play({ project, scene: project.game.start, scripts: null });
  const env = createEnvironment({
    directionalDir: [0, 1, 0],
    directionalColor: night ? [0, 0, 0] : [2, 2, 2],
    ambient: night ? [0.02, 0.02, 0.03] : [0.5, 0.5, 0.5],
  });
  new Underwater().tell(play, eye, env, 0, [0, 0]);
  return env.underwater;
}

describe('a head under the water of a game', () => {
  it('SEES THE WATER IT IS IN, in the colours it was given, and nothing of it in the air or beside it', () => {
    const lake = { size: 20, deep: '#0f3b44', shallow: '#3f8f88' };
    const seen = under(lake, [0, 0, 0]);
    /* Its still level: the renderer adds the waves, off the very sheet it draws. */
    expect(seen?.surfaceY).toBe(2);
    expect(seen?.window).toBe(true);
    expect(seen?.fogMode).toBe('exponential');
    /* Its own colour is between the two, and up is the shallow's side of it. */
    const [r, g, b] = seen?.color ?? [1, 0, 0];
    expect(g).toBeGreaterThan(r * 2);
    expect(b).toBeGreaterThan(r * 2);
    expect((seen?.surfaceColor ?? [0, 0, 0])[1]).toBeGreaterThan(g);
    /* Over it by more than the lens is wide, beside it, and with none in the scene that is shown. */
    expect(under(lake, [0, 3, 0])).toBeNull();
    expect(under(lake, [30, 0, 0])).toBeNull();
    expect(under({ ...lake, size: 0 }, [300, 0, 0])).not.toBeNull();
    expect(under({ ...lake, murk: 0 }, [0, 0, 0])).toBeNull();
  });

  it('is as thick as its murk says, and dry under where it ends', () => {
    expect(under({ murk: 0.2 }, [0, 0, 0])?.fogDensity).toBeCloseTo(0.2, 6);
    expect(under({ reach: 1.5 }, [0, 1, 0])).not.toBeNull();
    expect(under({ reach: 1.5 }, [0, 0, 0])).toBeNull();
  });

  it('IS DARK AT NIGHT, being lit by what lights the world', () => {
    const day = under({}, [0, 0, 0])?.color[1] ?? 0;
    const night = under({}, [0, 0, 0], true)?.color[1] ?? 1;
    expect(night).toBeLessThan(day / 10);
  });
});
