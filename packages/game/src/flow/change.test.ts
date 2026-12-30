import { describe, expect, it } from 'vitest';

import { compileScripts } from '../runtime/compile.ts';
import { NotDrawn, begin, join, lay, part, put, remove, wireInto, write } from './change.ts';
import type { Drawn } from './change.ts';
import { readFlows } from './read.ts';
import { CHANGE } from '../../test/flow.ts';
import type { FlowNode } from './types.ts';

const LAMP = `import { pressed, send } from "drift/game"

// Put it on a lamp.
component Lamp {
    glow: f32 = 1
}

system Lamps {
    reads Lamp
    update {
        for e in query<Lamp>() {
            // when somebody asks for it
            if game.pressed("use") {
                game.send("on") // and says so
                game.send("bright")
            }
            game.send("tick")
        }
    }
}
`;
const start: Drawn = { source: LAMP, loose: [] };
const nodes = (drawn: Drawn): FlowNode[] =>
  readFlows(drawn.source, drawn.loose, CHANGE).flows.flatMap((flow) => flow.nodes);
/** By its title, and by what is written in its first pin where there are several. */
const id = (drawn: Drawn, title: string, says?: string): string => {
  const node = nodes(drawn).find(
    (one) =>
      one.title === title &&
      (says === undefined || one.inputs.some((pin) => pin.text === `"${says}"`)),
  );
  if (node === undefined) throw new Error(`no ${title} ${says ?? ''} in:\n${drawn.source}`);
  return node.id;
};
const compiles = async (drawn: Drawn): Promise<void> => {
  const { diagnostics } = await compileScripts({ 'scripts/lamp.drs': drawn.source });
  expect(diagnostics.map((one) => `${one.line}: ${one.message}`)).toEqual([]);
};
const body = (drawn: Drawn): string =>
  drawn.source.slice(drawn.source.indexOf('for e in'), drawn.source.lastIndexOf('}\n    }\n}'));

describe('a drawing changed is a script changed', () => {
  it('WRITES IN A PIN, and leaves every other letter as it was, comments too', async () => {
    const next = write(start, id(start, 'When pressed'), 1, '"open"', CHANGE);
    expect(next.source).toBe(LAMP.replace('"use"', '"open"'));
    await compiles(next);
    expect(() => write(start, id(start, 'When pressed'), 1, '"open', CHANGE)).toThrow(NotDrawn);
  });

  it('PUTS A STEP WHERE IT IS DROPPED, with what it needs said at the head', async () => {
    const next = put(start, 'e.Place.y = 2', { node: id(start, 'When pressed'), pin: 0 }, CHANGE);
    await compiles(next);
    expect(next.source).toContain('writes Place');
    expect(next.source).toContain('query<Lamp, Place>()');
    expect(next.source).toContain('component Place from host {');
    expect(body(next)).toMatch(
      /if game\.pressed\("use"\) \{\n {16}e\.Place\.y = 2\n {16}game\.send\("on"\) \/\/ and says so/,
    );
    /* After one, before the next. */
    const more = put(next, 'game.hurt(e, 3)', { node: id(next, 'Send', 'on'), pin: 0 }, CHANGE);
    await compiles(more);
    expect(more.source).toContain('import { hurt, pressed, send } from "drift/game"');
    expect(body(more)).toMatch(
      /"on"\) \/\/ and says so\n {16}game\.hurt\(e, 3\)\n {16}game\.send\("bright"\)/,
    );
    /* And last of all. */
    const last = put(more, 'game.send("end")', { node: id(more, 'Send', 'tick'), pin: 0 }, CHANGE);
    await compiles(last);
    expect(body(last).trimEnd()).toMatch(/"tick"\)\n {12}game\.send\("end"\)$/);
  });

  it('A STEP THAT GOES TAKES ITS COMMENT AND WHAT ONLY IT NEEDED, and the next one moves up', async () => {
    const two = put(start, 'game.hurt(e, 3)', { node: id(start, 'Send', 'on'), pin: 0 }, CHANGE);
    const next = remove(two, [id(two, 'Send', 'on'), id(two, 'Hurt')], CHANGE);
    await compiles(next);
    expect(next.source).toBe(LAMP.replace('                game.send("on") // and says so\n', ''));
    expect(next.loose).toEqual([]);
  });

  it('A BRANCH THAT GOES LEAVES WHAT WAS IN IT LYING BESIDE', async () => {
    const next = remove(start, [id(start, 'When pressed')], CHANGE);
    await compiles(next);
    expect(next.source).not.toContain('when somebody asks');
    expect(next.source).toContain('import { send } from "drift/game"');
    expect(next.loose).toEqual([
      { id: 1, kind: 'steps', source: 'game.send("on") // and says so\ngame.send("bright")' },
    ]);
  });

  it('A WIRE PULLED OFF CUTS THE LINE THERE, AND JOINED AGAIN IT IS THE SCRIPT IT WAS', async () => {
    const wire = wireInto(readFlows(LAMP, [], CHANGE), id(start, 'Send', 'bright'), 0);
    if (wire === undefined) throw new Error('no wire');
    const cut = part(start, wire, CHANGE);
    await compiles(cut);
    expect(cut.loose.map((one) => one.source)).toEqual(['game.send("bright")']);
    expect(cut.source).not.toContain('bright');
    const again = join(
      cut,
      { from: id(cut, 'Send', 'on'), fromPin: 0, to: id(cut, 'Send', 'bright'), toPin: 0 },
      CHANGE,
    );
    expect(again).toEqual(start);
  });

  it('JOINED ELSEWHERE A LINE IS CUT THERE, and what it had after it before lies loose', async () => {
    const next = join(
      start,
      { from: id(start, 'When pressed'), fromPin: 0, to: id(start, 'Send', 'tick'), toPin: 0 },
      CHANGE,
    );
    await compiles(next);
    expect(body(next)).toMatch(/if game\.pressed\("use"\) \{\n {16}game\.send\("tick"\)\n {12}\}/);
    expect(next.loose.map((one) => one.source)).toEqual([
      'game.send("on") // and says so\ngame.send("bright")',
    ]);
    expect(() =>
      join(
        start,
        { from: id(start, 'Send', 'on'), fromPin: 0, to: id(start, 'When pressed'), toPin: 0 },
        CHANGE,
      ),
    ).toThrow(/circle/);
  });

  it('THE OTHER SIDE OF AN `if` IS MADE BY THE FIRST STEP THAT IS PUT THERE, and `else if` gets braces of its own', async () => {
    const asked = put(
      start,
      'if e.Lamp.glow > 1 {\n}',
      { node: id(start, 'Send', 'tick'), pin: 0 },
      CHANGE,
    );
    const no = put(asked, 'game.send("dim")', { node: id(asked, 'If'), pin: 1 }, CHANGE);
    await compiles(no);
    expect(body(no)).toMatch(
      /if e\.Lamp\.glow > 1 \{\n {12}\} else \{\n {16}game\.send\("dim"\)\n {12}\}/,
    );
    const yes = put(no, 'game.send("bright")', { node: id(no, 'If'), pin: 0 }, CHANGE);
    await compiles(yes);
    const chain: Drawn = {
      source: LAMP.replace(
        'game.send("tick")',
        'if e.Lamp.glow > 2 {\n                game.send("a")\n            } else if e.Lamp.glow > 1 {\n                game.send("b")\n            }',
      ),
      loose: [],
    };
    await compiles(chain);
    const first = put(chain, 'game.send("c")', { node: id(chain, 'If'), pin: 1 }, CHANGE);
    await compiles(first);
    expect(first.source).toMatch(/\} else \{\n\s+game\.send\("c"\)\n\s+if e\.Lamp\.glow > 1 \{/);
  });

  it('WHAT IS WORKED OUT GOES WHERE ITS WIRE GOES, in brackets where it has to stay together, and what was there lies loose', async () => {
    let at = put(
      start,
      'e.Place.y = e.Lamp.glow * 2',
      { node: id(start, 'Send', 'tick'), pin: 0 },
      CHANGE,
    );
    at = lay(at, 'value', 'e.Lamp.glow + 1');
    const sum = nodes(at).find((one) => one.title === '+') as FlowNode;
    const next = join(at, { from: sum.id, fromPin: 0, to: id(at, '×'), toPin: 1 }, CHANGE);
    await compiles(next);
    expect(next.source).toContain('e.Place.y = e.Lamp.glow * (e.Lamp.glow + 1)');
    expect(next.loose).toEqual([]);
    const other = join(
      lay(next, 'value', 'game.seconds()'),
      {
        from: id(lay(next, 'value', 'game.seconds()'), 'Seconds'),
        fromPin: 0,
        to: id(next, 'Set Place y'),
        toPin: 2,
      },
      CHANGE,
    );
    await compiles(other);
    expect(other.source).toContain('e.Place.y = game.seconds()');
    expect(other.source).toContain('import { pressed, seconds, send } from "drift/game"');
    expect(other.loose.map((one) => one.source)).toEqual(['e.Lamp.glow * (e.Lamp.glow + 1)']);
    /* And pulled off it is nought until somebody says. */
    const drawing = readFlows(other.source, other.loose, CHANGE);
    const off = part(other, wireInto(drawing, id(other, 'Set Place y'), 2) as never, CHANGE);
    expect(off.source).toContain('e.Place.y = 0');
    expect(off.loose.map((one) => one.source)).toEqual([
      'e.Lamp.glow * (e.Lamp.glow + 1)',
      'game.seconds()',
    ]);
  });

  it('A NAME IS JOINED BY ITS NAME, and only where it is known', async () => {
    let at = put(
      start,
      'var count = 3\ngame.hurt(e, 1)',
      { node: id(start, 'When pressed'), pin: 0 },
      CHANGE,
    );
    at = join(at, { from: id(at, 'Set count'), fromPin: 1, to: id(at, 'Hurt'), toPin: 2 }, CHANGE);
    await compiles(at);
    expect(at.source).toContain('game.hurt(e, count)');
    const out = put(at, 'game.hurt(e, 1)', { node: id(at, 'Send', 'tick'), pin: 0 }, CHANGE);
    const outer = nodes(out)
      .filter((one) => one.title === 'Hurt')
      .at(-1) as FlowNode;
    expect(() =>
      join(out, { from: id(out, 'Set count'), fromPin: 1, to: outer.id, toPin: 2 }, CHANGE),
    ).toThrow(/`count` is known only/);
    expect(() =>
      join(out, { from: id(out, 'When pressed'), fromPin: 0, to: outer.id, toPin: 2 }, CHANGE),
    ).toThrow(/do not go together/);
  });

  it('ANOTHER THING IT DOES IS BEGUN AFTER THE OTHERS, under a name of its own, in an empty script too', async () => {
    const steps =
      'system Lamps {\n    update {\n        for e in query<Place>() {\n        }\n    }\n}';
    const next = begin(start, steps, CHANGE);
    await compiles(next);
    expect(next.source).toContain('system Lamps2 {\n    reads Place\n');
    const first = begin({ source: '', loose: [] }, steps, CHANGE);
    await compiles(first);
    expect(first.source.startsWith('component Place from host {')).toBe(true);
  });

  it('A SCRIPT ON ONE LINE IS OPENED WHERE SOMETHING IS PUT IN IT', async () => {
    const tight: Drawn = {
      source:
        'import { send } from "drift/game"\n\ncomponent A {\n    x: f32 = 1\n}\n\nsystem As {\n    reads A\n    update { for e in query<A>() { if e.A.x > 1 { game.send("a") } } }\n}\n',
      loose: [],
    };
    await compiles(tight);
    const next = put(tight, 'game.send("b")', { node: id(tight, 'If'), pin: 0 }, CHANGE);
    await compiles(next);
    expect(
      nodes(next)
        .filter((one) => one.title === 'Send')
        .map((one) => one.inputs[1]?.text),
    ).toEqual(['"b"', '"a"']);
    const gone = remove(next, [id(next, 'Send', 'a')], CHANGE);
    await compiles(gone);
    expect(gone.source).not.toContain('"a"');
  });
});
