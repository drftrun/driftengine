/** Steps that give a model parts that move and places with names, said in the file as `Thing` of `@driftengine/assets` reads them. */
import { jointProps } from '@driftengine/assets';
import type { DrftNode } from '@driftengine/drft';
import { Refusal } from '../task.ts';
import { apart, back, matrixOf, moving, times, turning } from './matrix.ts';
import { meant, namesOf, withParts } from './parts.ts';
import { boxOf } from './place.ts';
import { type Model, type Step, type Triple, defineStep } from './step.ts';

/** Every object in the model's own space, as a matrix. */
function standsAt(nodes: readonly DrftNode[]): number[][] {
  const known: (number[] | undefined)[] = [];
  const at = (n: number): number[] => {
    const own = nodes[n]!;
    return (known[n] ??= own.parent < 0 ? matrixOf(own) : times(at(own.parent), matrixOf(own)));
  };
  return nodes.map((_, n) => at(n));
}
/** The model with one object for each of its parts at least, and those of `parts`. */
function objects(
  model: Model,
  parts: readonly number[],
): { readonly nodes: readonly DrftNode[]; readonly own: readonly number[] } {
  const names = namesOf(model);
  const plain = (mesh: number): DrftNode => ({
    parent: -1,
    translation: [0, 0, 0],
    rotation: [0, 0, 0, 1],
    scale: [1, 1, 1],
    mesh,
    name: names[mesh]!,
  });
  const nodes = [...(withParts(model, []).nodes ?? model.meshes.map((_, mesh) => plain(mesh)))];
  const own = parts.map((part) => {
    const at = nodes.findIndex((node) => node.mesh === part);
    if (at >= 0) return at;
    nodes.push(plain(part));
    return nodes.length - 1;
  });
  return { nodes, own };
}
/** Objects put elsewhere, or under another, while whatever is under them stays where it is. */
function stood(
  nodes: readonly DrftNode[],
  change: ReadonlyMap<number, { readonly at?: readonly number[]; readonly parent?: number }>,
): DrftNode[] {
  const was = standsAt(nodes);
  const is = was.map((m, n) => change.get(n)?.at ?? m);
  return nodes.map((node, n) => {
    const parent = change.get(n)?.parent ?? node.parent;
    if (!change.has(n) && !change.has(node.parent)) return node;
    return { ...node, parent, ...apart(parent < 0 ? is[n]! : times(back(is[parent]!), is[n]!)) };
  });
}
const WAYS: Readonly<Record<string, Triple>> = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };

const hinge = defineStep({
  name: 'hinge',
  group: 'movement',
  title: 'It turns or slides',
  about:
    'A part that moves: a door about its hinge, a drawer along its rails, a lever. A game turns it by its name, and it goes as far as it goes',
  fields: {
    what: {
      kind: 'parts',
      needed: true,
      about: 'The part that moves. Its first is what it is called, and the others go with it',
    },
    at: {
      kind: 'triple',
      unit: 'm',
      about: 'A place its hinge goes through: the middle of its foot where left out',
    },
    about: {
      kind: 'choice',
      of: ['x', 'y', 'z'],
      otherwise: 'y',
      about: 'The way it turns about, or slides along: y is upright',
    },
    slides: { kind: 'flag', about: 'It goes along that way, and does not turn about it' },
    from: { kind: 'number', about: 'How far it goes back: degrees, or metres for one that slides' },
    to: { kind: 'number', about: 'How far it goes: neither of the two is a wheel' },
    rests: {
      kind: 'number',
      otherwise: 0,
      about: 'Where it is as it was drawn: 30 for a lid that was drawn a little open',
    },
    with: {
      kind: 'parts',
      about: 'Parts that go with it and move on their own as well: a bolt in a door',
    },
    none: { kind: 'flag', about: 'It does not move any more' },
  },
  example: { what: 'door', at: [-0.45, 0, 0], from: 0, to: 110 },
  run(
    model,
    { what, at, about, slides = false, from, to, rests, with: along, none = false },
    { note },
  ) {
    const parts = meant(model, what);
    if (parts.length === 0) throw new Refusal('There is no such part');
    if ((from === undefined) !== (to === undefined))
      throw new Refusal('It has one end and not the other', {
        fix: 'Say both "from" and "to", or neither for a wheel',
      });
    if (
      from !== undefined &&
      to !== undefined &&
      (rests < Math.min(from, to) || rests > Math.max(from, to))
    )
      throw new Refusal(`It rests at ${rests}, where it cannot be`, {
        fix: 'Give "rests" a value between "from" and "to"',
      });
    const others =
      along === undefined ? [] : meant(model, along).filter((part) => !parts.includes(part));
    const { nodes, own } = objects(model, [...parts, ...others]);
    const first = own[0]!;
    const clean = nodes.map((node, n) => {
      if (n !== first || node.props === undefined) return node;
      const { hinge: _, slide: __, limits: ___, rests: ____, ...props } = node.props;
      return { ...node, props };
    });
    if (none) return { ...model, nodes: clean };
    const box = boxOf(model, [parts[0]!]);
    const foot: Triple =
      at ?? (box === null ? [0, 0, 0] : [box.middle[0], box.low[1], box.middle[2]]);
    const change = new Map<number, { at?: readonly number[]; parent?: number }>([
      [first, { at: moving(foot) }],
    ]);
    for (const n of own.slice(1)) if (n !== first) change.set(n, { parent: first });
    const stand = stood(clean, change);
    note?.(
      slides
        ? `it slides along ${about}`
        : `it turns about ${about} through ${foot.map((x) => Math.round(x * 1000) / 1000).join(', ')}`,
    );
    const props = jointProps({
      kind: slides ? 'slide' : 'hinge',
      axis: WAYS[about]!,
      rests,
      ...(from === undefined || to === undefined ? {} : { from, to }),
    });
    return {
      ...model,
      nodes: stand.map((node, n) =>
        n === first ? { ...node, props: { ...node.props, ...props } } : node,
      ),
    };
  },
});

const spot = defineStep({
  name: 'spot',
  group: 'movement',
  title: 'A place with a name',
  about:
    'A place on a model that a game asks for by its name: a handle a hand takes, the end of a tool, a seat. It goes along with the part it is on',
  fields: {
    name: { kind: 'text', needed: true, about: 'What it is called' },
    at: { kind: 'triple', needed: true, unit: 'm', about: 'Where it is' },
    turn: {
      kind: 'triple',
      unit: '°',
      otherwise: [0, 0, 0],
      about: 'Which way it looks: degrees about x, then y, then z, from looking along z',
    },
    on: { kind: 'parts', about: 'The part it is on, and moves with' },
    none: { kind: 'flag', about: 'Take the one of this name away' },
  },
  example: { name: 'handle', at: [0.38, 1.02, 0.05], on: 'door' },
  run(model, { name, at, turn, on, none = false }) {
    const parts = on === undefined ? [] : meant(model, on);
    if (parts.length > 1) throw new Refusal(`That is ${parts.length} parts, and a place is on one`);
    const { nodes, own } = objects(model, parts);
    const old = nodes.findIndex((node) => node.props?.['spot'] === name);
    if (none && old < 0) throw new Refusal(`There is no place "${name}"`);
    const kept =
      old < 0
        ? nodes
        : nodes.map((node, n) => {
            if (n !== old || node.props === undefined) return node;
            const { spot: _, ...props } = node.props;
            return { ...node, props };
          });
    if (none) return { ...model, nodes: kept };
    const parent = own[0] ?? -1;
    const m = times(moving(at), turning(turn));
    const local = apart(parent < 0 ? m : times(back(standsAt(kept)[parent]!), m));
    return {
      ...model,
      nodes: [...kept, { parent, mesh: -1, name, props: { spot: name }, ...local }],
    };
  },
});

export const MOVE_STEPS: readonly Step[] = [hinge, spot];
