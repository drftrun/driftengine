import { describe, expect, it } from 'vitest';

import { GAME_MODULES, compileScripts } from '../runtime/compile.ts';
import { NotDrawn, join, lay, part, put, remove } from './change.ts';
import type { Drawn } from './change.ts';
import { fits, offers, sought } from './palette.ts';
import { carried, matched, sizeOf, spotsOf } from './place.ts';
import { readFlows } from './read.ts';
import { CALLS, CHANGE } from '../../test/flow.ts';
import type { Drawing, FlowNode } from './types.ts';

const GAME = `import { chance, find, heard, held, pressed, seconds, send, setNumber, touching } from "drift/game"
import { sin } from "std/math"

component Place from host {
    x: f32
    y: f32
    z: f32
    turn: f32
}

component Lift {
    height: f32 = 3
    up: bool = false
}

system Lifts {
    reads Lift
    writes Place
    update {
        for e in query<Lift, Place>() {
            e.Place.turn += 1
            if game.pressed("use") {
                game.send("lift")
                game.setNumber("rides", game.chance() * 10 + e.Lift.height)
            }
            if e.Place.y < e.Lift.height && !game.held("stop") {
                e.Place.y += 0.02
            } else if game.touching(e, "player") {
                game.send("top")
            } else {
                e.Place.y = 1 + math.sin(game.seconds() * 2) * 0.1
            }
            if let door = game.find("door") {
                if game.touching(door, "player") {
                    game.send("door")
                }
            }
            game.send("tick")
        }
    }
}

system Others {
    update {
        if game.heard("lift") {
            game.setNumber("lifts", 1)
        }
    }
}
`;
const read = (drawn: Drawn): Drawing => readFlows(drawn.source, drawn.loose, CHANGE);
const nodes = (drawing: Drawing): FlowNode[] => drawing.flows.flatMap((flow) => flow.nodes);

describe('where the nodes of a drawing stand', () => {
  it('NO TWO LIE ON ONE ANOTHER, steps go to the right, and what comes after a branch is under it', () => {
    const drawing = read({
      source: GAME,
      loose: [{ id: 1, kind: 'value', source: 'game.chance() + 1' }],
    });
    const at = spotsOf(drawing, {});
    const boxes = nodes(drawing).map((node) => ({
      node,
      x: at.get(node.id)?.[0] as number,
      y: at.get(node.id)?.[1] as number,
      w: sizeOf(node)[0],
      h: sizeOf(node)[1],
    }));
    for (const a of boxes)
      for (const b of boxes)
        if (a.node.id < b.node.id)
          expect(
            a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h,
            `${a.node.title} (${a.node.id}) on ${b.node.title} (${b.node.id})`,
          ).toBe(false);
    const box = (title: string) =>
      boxes.find(({ node }) => node.title === title) as (typeof boxes)[number];
    expect(box('Set number').x).toBeGreaterThan(box('Send').x);
    expect(box('If').y).toBeGreaterThan(box('Set number').y);
  });

  it('WHAT WAS PUT SOMEWHERE STAYS THERE when the script changes under it, by drawing or by hand', () => {
    const before = read({ source: GAME, loose: [] });
    const set = nodes(before).find((node) => node.title === 'Set number') as FlowNode;
    const spots = { [set.id]: [900, 40] as const };
    const after = read({
      source: GAME.replace(
        '            e.Place.turn += 1\n',
        '            game.send("one")\n            game.send("two")\n            e.Place.turn += 1\n',
      ).replace('game.chance() * 10', 'game.chance() * 12'),
      loose: [],
    });
    const now = carried(spots, before, after);
    const same = nodes(after).find((node) => node.title === 'Set number') as FlowNode;
    expect(same.id).not.toBe(set.id);
    expect(now).toEqual({ [same.id]: [900, 40] });
    expect(spotsOf(after, now).get(same.id)).toEqual([900, 40]);
    /* Only the two that are new are nobody's. */
    const known = new Set(matched(before, after).values());
    expect(
      nodes(after)
        .filter((node) => !known.has(node.id))
        .map((node) => node.title),
    ).toEqual(['Send', 'Send']);
  });
});

describe('what can be added', () => {
  const all = offers({
    calls: CALLS,
    components: read({ source: GAME, loose: [] }).components,
    modules: GAME_MODULES,
    thing: 'e',
  });

  it('IS EVERYTHING A SCRIPT OF A GAME CAN SAY, each of which compiles where it is put', async () => {
    expect(all.length).toBeGreaterThan(80);
    expect(new Set(all.map((one) => one.id)).size).toBe(all.length);
    const begin = nodes(read({ source: GAME, loose: [] }))[0] as FlowNode;
    const wrong: string[] = [];
    for (const offer of all) {
      if (offer.kind === 'flow') continue;
      const steps = offer.kind === 'step' ? offer.source : `let made = ${offer.source}`;
      let source = '';
      try {
        ({ source } = put({ source: GAME, loose: [] }, steps, { node: begin.id, pin: 0 }, CHANGE));
      } catch (error) {
        wrong.push(`${offer.id}: ${offer.source}: ${String(error)}`);
        continue;
      }
      const { diagnostics } = await compileScripts({ 'scripts/a.drs': source });
      for (const one of diagnostics)
        if (one.severity === 'error') wrong.push(`${offer.id}: ${offer.source}: ${one.message}`);
    }
    expect(wrong).toEqual([]);
  });

  it('AND FROM A WIRE THAT WAS PULLED, only what it can go to', () => {
    const [thing] = [{ name: 'e', type: 'thing' as const }];
    expect(all.filter((one) => fits(one, thing, 'out')).map((one) => one.title)).toContain('Hurt');
    expect(all.filter((one) => fits(one, thing, 'out')).map((one) => one.title)).not.toContain(
      'Win',
    );
    expect(
      all.filter((one) => fits(one, { name: '', type: 'flag' }, 'in')).map((one) => one.title),
    ).toEqual(expect.arrayContaining(['Lift up', 'And', 'Has']));
    expect(
      all
        .filter((one) => fits(one, { name: '', type: 'flow' }, 'out'))
        .every((one) => one.kind === 'step'),
    ).toBe(true);
    expect(sought(all, 'set num')[0]?.title).toBe('Set number');
    expect(
      sought(all, 'place y')
        .slice(0, 1)
        .map((one) => one.title),
    ).toEqual(['Place y']);
    expect(sought(all, 'xyzzy')).toEqual([]);
  });
});

describe('whatever is done to a drawing', () => {
  /* Eight hundred things done at random, one after another, each of which is refused in words or leaves a script that the language still takes for one. */
  it('LEAVES A SCRIPT THAT COMPILES AS WELL AS IT DID, or says why not', async () => {
    let seed = 5;
    const next = (n: number): number =>
      Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * n);
    const steps = [
      'game.send("x")',
      'var n = 2',
      'if game.chance() > 0.5 {\n    game.send("y")\n}',
      'e.Lift.up = true',
      'game.hurt(e, 1)',
    ];
    let [done, refused] = [0, 0];
    for (let round = 0; round < 16; round += 1) {
      let drawn: Drawn = { source: GAME, loose: [] };
      for (let k = 0; k < 25; k += 1) {
        const drawing = read(drawn);
        const [every, wires] = [nodes(drawing), drawing.flows.flatMap((flow) => flow.wires)];
        const any = (): FlowNode => every[next(every.length)] as FlowNode;
        try {
          const what = next(6);
          if (what === 0) drawn = part(drawn, wires[next(wires.length)] as never, CHANGE);
          else if (what === 1)
            drawn = remove(
              drawn,
              [any().id, ...(next(3) === 0 ? [any().id] : [])].filter(
                (id, i, list) =>
                  list.indexOf(id) === i &&
                  !every.some((node) => node.id === id && node.look === 'event'),
              ),
              CHANGE,
            );
          else if (what === 2)
            drawn = lay(drawn, 'value', ['game.chance()', '3 + 4', 'true'][next(3)] as string);
          else if (what === 3) {
            const at = any();
            drawn = put(
              drawn,
              steps[next(steps.length)] as string,
              {
                node: at.id,
                pin: Math.max(
                  0,
                  at.outputs.findIndex((pin) => pin.type === 'flow'),
                ),
              },
              CHANGE,
            );
          } else {
            const [a, b] = [any(), any()];
            drawn = join(
              drawn,
              {
                from: a.id,
                fromPin: next(Math.max(1, a.outputs.length)),
                to: b.id,
                toPin: next(Math.max(1, b.inputs.length)),
              },
              CHANGE,
            );
          }
          done += 1;
        } catch (error) {
          if (!(error instanceof NotDrawn)) throw error;
          refused += 1;
        }
      }
      const { diagnostics } = await compileScripts({ 'scripts/a.drs': drawn.source });
      /* What is moved out of where a name is known is said by the compiler, as it is of what is written; that it can be read, and its head is right, is this one's. */
      const own = diagnostics.filter(
        (one) =>
          one.severity === 'error' &&
          !/is not defined|not declared|unknown name|known/i.test(one.message),
      );
      expect(own.map((one) => `${one.line}: ${one.message}\n${drawn.source}`)).toEqual([]);
    }
    expect(done, `${refused} refused`).toBeGreaterThan(150);
  });
});
