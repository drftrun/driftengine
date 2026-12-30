import { afterEach, describe, expect, it } from 'vitest';

import { createProject } from '../project/create.ts';
import type { SceneData } from '../project/types.ts';
import { compileScripts, linkScripts } from '../runtime/compile.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import { DriftScripts } from '../runtime/scriptHost.ts';
import { readFlows } from './read.ts';
import { READ } from '../../test/flow.ts';
import { watch, watchedScript } from './watch.ts';

const LIFT = `import { number, pressed, setNumber } from "drift/game"

component Place from host {
    x: f32
    y: f32
    z: f32
    turn: f32
}

component Lift {
    speed: f32 = 1
}

system Lifts {
    reads Lift
    writes Place
    update {
        for e in query<Lift, Place>() {
            e.Place.y = e.Place.y + e.Lift.speed / 60
            if game.pressed("use") {
                game.setNumber("rides", game.number("rides") * 2 + 3)
            } else if e.Place.y > 100 && true {
                game.setNumber("high", 1)
            }
        }
    }
}
`;
afterEach(() => watch.clear());

/** The same three seconds with a script, one of which it is told of: a press in the first step. */
async function played(source: string): Promise<{ y: number; rides: number }> {
  const compiled = await compileScripts({ 'scripts/lift.drs': source });
  expect(compiled.diagnostics.map((one) => `${one.line}: ${one.message}`)).toEqual([]);
  const project = createProject('Watched');
  const scene = project.scenes['main'] as SceneData;
  scene.entities = {
    ...scene.entities,
    lift: { name: 'Lift', position: [3, 1, 0], components: { shape: {}, Lift: { speed: 2 } } },
  };
  const play = new Play({
    project,
    scene: 'main',
    scripts: new DriftScripts(await linkScripts(compiled.scripts)),
  });
  for (let k = 0; k < 180; k += 1) {
    watch.now = k;
    play.step(k === 0 ? { ...NO_INPUT, pressed: new Set(['use']) } : NO_INPUT);
  }
  return { y: play.find('lift')?.y ?? 0, rides: play.number('rides') };
}

describe('a script that is watched', () => {
  it('RUNS AS THE ONE THAT IS NOT, and says which steps were come to and what everything was', async () => {
    const { source, numbers, next } = watchedScript(LIFT, READ, 40);
    const [plain, seen] = [await played(LIFT), await played(source)];
    expect(seen).toEqual(plain);
    expect(plain.rides).toBe(3);
    const nodes = readFlows(LIFT, [], READ).flows.flatMap((flow) => flow.nodes);
    expect(Math.min(...numbers.values())).toBe(40);
    expect(next).toBe(40 + numbers.size);
    const of = (title: string, says?: string) => {
      const node = nodes.find(
        (one) =>
          one.title === title &&
          (says === undefined || one.inputs.some((pin) => pin.text === `"${says}"`)),
      );
      return watch.of(numbers.get(node?.id ?? '') ?? -1);
    };
    expect(of('Set Place y')?.at, 'in every step').toBe(179);
    expect(of('Set number', 'rides')?.at, 'in the first alone').toBe(0);
    expect(of('Set number', 'high'), 'never').toBeUndefined();
    expect(of('+')?.value).toBeCloseTo(plain.y, 6);
    expect(of('÷')?.value).toBeCloseTo(2 / 60, 7);
    expect(of('and')?.value).toBe(false);
  });
});
