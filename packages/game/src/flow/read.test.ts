import { describe, expect, it } from 'vitest';

import { readFlows } from './read.ts';
import { READ } from '../../test/flow.ts';
import type { Flow, FlowNode } from './types.ts';

const KEEPER = `import { find, pressed, remove, send, setNumber } from "drift/game"

component Place from host {
    x: f32
    y: f32
}

component Keeper {
    prize: f32 = 5 // how much
}

system Keep {
    reads Keeper
    writes Place
    update {
        for e in query<Keeper, Place>() {
            // paid out once
            if game.pressed("use") {
                game.setNumber("score", e.Keeper.prize * 2 + 1)
                game.send("paid")
            }
            if e.Keeper.prize > 2.5 && e.Place.y < 1 {
                e.Place.y = 1
            } else {
                var count = 3
                count += 1
                e.Place.x += count
            }
            if let crate = game.find("crate") {
                game.remove(crate)
            }
        }
    }
}
`;

const flowOf = (source: string, k = 0): Flow => {
  const { flows, problem } = readFlows(source, [], READ);
  expect(problem).toBeNull();
  return flows[k] as Flow;
};
const titled = (flow: Flow, title: string): FlowNode => {
  const node = flow.nodes.find((one) => one.title === title);
  if (node === undefined)
    throw new Error(`no "${title}" among ${flow.nodes.map((one) => one.title).join(', ')}`);
  return node;
};
/** Who a wire into a pin is from, and by which of its pins. */
const from = (flow: Flow, node: FlowNode, pin: number): string => {
  const wire = flow.wires.find((one) => one.to === node.id && one.toPin === pin);
  if (wire === undefined) return 'nobody';
  const giver = flow.nodes.find((one) => one.id === wire.from) as FlowNode;
  return `${giver.title}.${giver.outputs[wire.fromPin]?.name ?? '?'}`;
};

describe('a script read as nodes', () => {
  const flow = flowOf(KEEPER);

  it('BEGINS WITH WHO IT IS FOR IN EVERY STEP, and goes on from step to step as it is written', () => {
    const begin = titled(flow, 'In every step, each');
    expect(begin).toMatchObject({ look: 'event', sub: 'Keeper, Place' });
    expect(begin.outputs.map((pin) => [pin.name, pin.type])).toEqual([
      ['', 'flow'],
      ['e', 'thing'],
    ]);
    expect(from(flow, titled(flow, 'When pressed'), 0)).toBe('In every step, each.');
    expect(from(flow, titled(flow, 'Set number'), 0)).toBe('When pressed.do');
    expect(from(flow, titled(flow, 'Send'), 0)).toBe('Set number.');
    expect(from(flow, titled(flow, 'If'), 0)).toBe('When pressed.then');
    expect(from(flow, titled(flow, 'Set Place y'), 0)).toBe('If.yes');
    expect(from(flow, titled(flow, 'Set count'), 0)).toBe('If.no');
    expect(from(flow, titled(flow, 'If there is'), 0)).toBe('If.then');
  });

  it('WRITES WHAT IS PLAIN IN ITS PIN, with where the words are, and what a game has a list of', () => {
    const [, action] = titled(flow, 'When pressed').inputs;
    expect(action).toMatchObject({ name: 'Action', type: 'text', text: '"use"', names: 'action' });
    expect(KEEPER.slice(action?.at?.start, action?.at?.end)).toBe('"use"');
    expect(titled(flow, 'Set number').inputs[1]).toMatchObject({
      text: '"score"',
      names: 'variable',
    });
    expect(titled(flow, 'Set number').inputs[2]?.text).toBeUndefined();
  });

  it('AND WORKS OUT THE REST IN NODES OF THEIR OWN, a wire for each name', () => {
    const set = titled(flow, 'Set number');
    expect(from(flow, set, 2)).toBe('+.');
    expect(from(flow, titled(flow, '+'), 0)).toBe('×.');
    expect(titled(flow, '+').inputs[1]?.text).toBe('1');
    expect(from(flow, titled(flow, '×'), 0)).toBe('Keeper prize.');
    expect(from(flow, titled(flow, 'Keeper prize'), 0)).toBe('In every step, each.e');
    expect(titled(flow, 'Keeper prize').outputs[0]?.type).toBe('number');
    expect(from(flow, titled(flow, 'Add to Place x'), 2)).toBe('Set count.count');
    expect(from(flow, titled(flow, 'Remove'), 1)).toBe('If there is.crate');
  });

  it('EVERY NODE HAS ITS OWN WORDS, and no two have one name', () => {
    expect(new Set(flow.nodes.map((one) => one.id)).size).toBe(flow.nodes.length);
    const add = titled(flow, 'Add to count');
    expect(KEEPER.slice(add.at.start, add.at.end)).toBe('count += 1');
    const and = titled(flow, 'and');
    expect(KEEPER.slice(and.at.start, and.at.end)).toBe('e.Keeper.prize > 2.5 && e.Place.y < 1');
  });

  it('WHAT IT HAS NO PICTURE FOR STAYS WORDS, in its place among the others', () => {
    const odd = flowOf('fn f(a: f32) -> f32 {\n    let b = match a { _ => 1 }\n    return b\n}\n');
    expect(titled(odd, 'To f').outputs[1]).toMatchObject({ name: 'a', type: 'number' });
    expect(titled(odd, 'Worked out').sub).toContain('match a');
    expect(from(odd, titled(odd, 'Stop here'), 1)).toBe('Set b.b');
  });

  it('SAYS WHERE A SCRIPT THAT CANNOT BE READ GOES WRONG, and shows nothing of it', () => {
    const { flows, problem } = readFlows(
      'system A {\n    update {\n        if {\n    }\n}\n',
      [],
      READ,
    );
    expect(flows).toEqual([]);
    expect(problem).toMatch(/^Line [3-5]: /);
  });

  it('AND WHAT LIES LOOSE IS READ TOO, a line of steps or something worked out, joined to nothing', () => {
    const { flows } = readFlows(
      KEEPER,
      [
        { id: 4, kind: 'steps', source: 'game.send("a")\ngame.send("b")' },
        { id: 5, kind: 'value', source: 'game.chance() * 3' },
        { id: 6, kind: 'value', source: '12' },
      ],
      READ,
    );
    const [steps, value, plain] = flows.slice(1) as [Flow, Flow, Flow];
    expect(steps.nodes.map((one) => [one.title, one.loose])).toEqual([
      ['Send', 4],
      ['Send', 4],
    ]);
    expect(steps.nodes[1]?.inputs[1]?.at).toEqual({ start: 25, end: 28 });
    expect(value.nodes.map((one) => one.title).sort()).toEqual(['Chance', '×']);
    expect(plain.nodes[0]).toMatchObject({ title: '12', gives: ['12'] });
  });
});
