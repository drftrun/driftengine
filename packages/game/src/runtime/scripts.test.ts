import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import type { EntityData, SceneData } from '../project/types.ts';
import { compileScripts, linkScripts, resolveScript } from './compile.ts';
import type { Cue } from './cues.ts';
import { NO_INPUT } from './input.ts';
import { Play } from './play.ts';
import { DriftScripts } from './scriptHost.ts';

const PLACE = `component Place from host {
    x: f32
    y: f32
    z: f32
    turn: f32
}
`;

async function playing(
  scripts: Record<string, string>,
  entities: Record<string, EntityData>,
): Promise<{ play: Play; said: string[] }> {
  const compiled = await compileScripts(scripts);
  expect(compiled.diagnostics).toEqual([]);
  const project = createProject('Scripts');
  project.scripts = scripts;
  const scene = project.scenes['main'] as SceneData;
  scene.entities = { ...scene.entities, ...entities };
  const said: string[] = [];
  const host = new DriftScripts(await linkScripts(compiled.scripts), (path, message) =>
    said.push(`${path}: ${message}`),
  );
  return { play: new Play({ project, scene: 'main', scripts: host }), said };
}

const run = (play: Play, steps: number, input = NO_INPUT): Cue[] => {
  const cues: Cue[] = [];
  for (let i = 0; i < steps; i += 1) {
    play.step(i === 0 ? input : { ...input, pressed: new Set() });
    cues.push(...play.takeCues());
  }
  return cues;
};

describe('a script', () => {
  it('SAYS WHAT ITS COMPONENTS ARE, which is all the inspector needs to show them', async () => {
    const { components, diagnostics } = await compileScripts({
      'scripts/door.drs':
        'component Door {\n    width: f32 = 2\n    name: String = "gate"\n    open: bool = false\n    key: Entity?\n}\n',
    });
    expect(diagnostics).toEqual([]);
    expect(components).toEqual([
      {
        name: 'Door',
        path: 'scripts/door.drs',
        fields: [
          { name: 'width', type: 'f32', default: 2 },
          { name: 'name', type: 'string', default: 'gate' },
          { name: 'open', type: 'bool', default: false },
          { name: 'key', type: 'option:Entity', default: null },
        ],
      },
    ]);
  });

  it('moves the thing its component is on, with the numbers the scene gave it, and no other', async () => {
    const { play } = await playing(
      {
        'scripts/rise.drs': `${PLACE}
component Rise {
    speed: f32 = 1
}

system Rising {
    reads Rise
    writes Place
    update {
        for e in query<Rise, Place>() {
            e.Place.y = e.Place.y + e.Rise.speed / 60
            e.Place.turn = e.Place.turn + 1
        }
    }
}
`,
      },
      {
        a: { name: 'A', position: [3, 1, 0], components: { shape: {}, Rise: { speed: 2 } } },
        b: { name: 'B', position: [5, 1, 0], components: { shape: {}, Rise: {} } },
        c: { name: 'C', position: [7, 1, 0], components: { shape: {} } },
      },
    );
    run(play, 60);
    expect(play.find('a')?.y).toBeCloseTo(3, 2);
    expect(play.find('b')?.y).toBeCloseTo(2, 2);
    expect(play.find('c')?.y).toBe(1);
    const m = play.find('a')?.node.worldMatrix as Float32Array;
    expect((Math.atan2(m[8] as number, m[10] as number) * 180) / Math.PI).toBeCloseTo(60, 1);
  });

  it('reaches the game: variables, messages, inputs, things by name, and an end', async () => {
    const { play, said } = await playing(
      {
        'scripts/words.drs': 'fn doubled(x: f32) -> f32 {\n    return x * 2\n}\n',
        'scripts/keeper.drs': `import { doubled } from "./words"
import { find, heard, pressed, remove, send, setNumber, win } from "drift/game"

component Keeper {
    prize: f32 = 5
}

system Keep {
    reads Keeper
    update {
        for e in query<Keeper>() {
            if game.pressed("use") {
                game.setNumber("score", doubled(e.Keeper.prize))
                game.send("paid")
            }
            if game.heard("paid") {
                if let crate = game.find("crate") {
                    game.remove(crate)
                }
                game.win("Done")
            }
        }
    }
}
`,
      },
      {
        keeper: { name: 'Keeper', components: { Keeper: {} } },
        crate: { name: 'Crate', position: [4, 1, 4], components: { shape: {} } },
      },
    );
    expect(said).toEqual([]);
    run(play, 5);
    expect(play.number('score')).toBe(0);
    const cues = run(play, 4, { ...NO_INPUT, pressed: new Set(['use']) });
    expect(play.number('score')).toBe(10);
    expect(play.find('crate')).toBeUndefined();
    expect(cues.find((one) => one.kind === 'over')).toMatchObject({ won: true, text: 'Done' });
  });

  it('walks a character nobody plays', async () => {
    const { play } = await playing(
      {
        'scripts/march.drs': `component Walk from host {
    x: f32
    z: f32
    jump: bool
}

component March {
    speed: f32 = 1
}

system Marching {
    reads March
    writes Walk
    update {
        for e in query<March, Walk>() {
            e.Walk.x = e.March.speed
        }
    }
}
`,
      },
      {
        guard: {
          name: 'Guard',
          position: [0, 0.9, 6],
          components: { character: { control: 'none', speed: 3 }, March: {} },
        },
      },
    );
    run(play, 120);
    expect(play.find('guard')?.x).toBeGreaterThan(4.5);
  });

  it('with a mistake in it is said where the mistake is, and the others still compile', async () => {
    const result = await compileScripts({
      'scripts/bad.drs': 'component Door {\n    width: f32 =\n}\n',
      'scripts/good.drs': 'component Lamp {\n    on: bool = true\n}\n',
    });
    expect(result.diagnostics.length).toBeGreaterThan(0);
    expect(result.diagnostics[0]).toMatchObject({ path: 'scripts/bad.drs', severity: 'error' });
    expect(result.diagnostics[0]?.line).toBeGreaterThanOrEqual(2);
    expect(result.scripts.map((one) => one.path)).toEqual(['scripts/good.drs']);
  });

  it('imports by path and never from outside the project', () => {
    expect(resolveScript('./door', 'scripts/house/a.drs')).toBe('scripts/house/door.drs');
    expect(resolveScript('../door.drs', 'scripts/house/a.drs')).toBe('scripts/door.drs');
    expect(resolveScript('https://example.com/a', 'scripts/a.drs')).toBeNull();
    expect(resolveScript('../../../x', 'scripts/a.drs')).toBeNull();
  });

  it('REFUSES A MODULE NO GAME CAN GIVE IT WHILE IT IS TYPED, and runs the plain ones', async () => {
    const wrong = await compileScripts({
      'scripts/a.drs': 'import { play } from "drift/audio"\n\nfn f() -> f32 {\n    return 1\n}\n',
    });
    expect(wrong.diagnostics.some((one) => one.severity === 'error')).toBe(true);
    const { play, said } = await playing(
      {
        'scripts/b.drs': `import { setNumber } from "drift/game"
import { clamp } from "std/math"

component Dice {
    sides: f32 = 6
}

system Roll {
    reads Dice
    update {
        for e in query<Dice>() {
            game.setNumber("rolled", math.clamp(e.Dice.sides, 1, 6))
        }
    }
}
`,
      },
      { dice: { name: 'Dice', components: { Dice: {} } } },
    );
    run(play, 2);
    expect(said).toEqual([]);
    expect(play.number('rolled')).toBe(6);
  });
});
