/**
 * What somebody does to a drawing, done to the words.
 *
 * Each of these takes the script as it is and hands back the script as it is then, or says in words why not. A step that is cut off its line is not thrown away: it lies loose until it is joined again or
 * deleted, since nobody who pulls a wire off means to lose what hung on it.
 */
import { changed, tidied } from './tidy.ts';
import type { TidyOptions } from './tidy.ts';
import { emptyOf, joins } from './pins.ts';
import { readFlows } from './read.ts';
import type { ReadOptions } from './read.ts';
import type { Drawing, Flow, FlowNode, Loose, PinType, Room, Words, Wire } from './types.ts';

/** A script, and what lies loose beside it. */
export interface Drawn {
  readonly source: string;
  readonly loose: readonly Loose[];
}
export interface ChangeOptions extends ReadOptions, TidyOptions {
  /** Another language than DriftScript, which is what it is where left out: see `FlowLanguage`. */
  readonly language?: FlowLanguage;
}

/** What a drawing needs to know of the language its words are in. Everything else here is about places in a text. */
export interface FlowLanguage {
  read(source: string, loose: readonly Loose[]): Drawing;
  /** What a pin holds before anybody writes in it. */
  empty(type: PinType): string;
  /** Words somebody wrote in a pin, as the language has them: `1` for a number that has to be `1.0`. */
  said(text: string, type: PinType): string;
  /** Begins another thing: a system of a script, a setting of a shader. */
  begin(drawn: Drawn, source: string): Drawn;
  /** Pins that cannot be without what they are joined to, and why. */
  readonly needs: Readonly<Partial<Record<PinType, string>>>;
}

type Any = ReadOptions & { readonly language?: FlowLanguage };
const NEEDS: FlowLanguage['needs'] = {
  thing: 'It has to be told which thing. Join it to another one instead.',
};
const empty = (type: PinType, { language }: Any): string => (language?.empty ?? emptyOf)(type);
const needed = (type: PinType, { language }: Any): string | undefined =>
  (language?.needs ?? NEEDS)[type];
/** Without the brackets round all of it, where it has some: `(a) * (b)` has none. */
function bared(text: string): string {
  if (!text.startsWith('(') || !text.endsWith(')')) return text;
  let deep = 0;
  for (let k = 0; k < text.length - 1; k += 1) {
    deep += text[k] === '(' ? 1 : text[k] === ')' ? -1 : 0;
    if (deep === 0) return text;
  }
  return text.slice(1, -1);
}

/** A place a step can go: after one, or first in what an output leads to. */
export interface Place {
  readonly node: string;
  readonly pin: number;
}

/** Why something was not done, for whoever asked. */
export class NotDrawn extends Error {}

const nodeOf = (drawing: Drawing, id: string): FlowNode => {
  for (const flow of drawing.flows) for (const node of flow.nodes) if (node.id === id) return node;
  throw new NotDrawn('That is no longer there.');
};
/** What is joined to one of the pins of a node. */
export const wireInto = (drawing: Drawing, id: string, pin: number): Wire | undefined =>
  drawing.flows.flatMap((flow) => flow.wires).find((one) => one.to === id && one.toPin === pin);
/** The line of steps a node hangs in. */
export const flowOf = (drawing: Drawing, id: string): Flow | undefined =>
  drawing.flows.find((flow) => flow.nodes.some((node) => node.id === id));

/** A text and what lies loose beside it as nodes, in whichever language it is. */
export const readDrawn = (drawn: Drawn, options: Any): Drawing =>
  options.language?.read(drawn.source, drawn.loose) ??
  readFlows(drawn.source, drawn.loose, options);
const read = readDrawn;
const textOf = (drawn: Drawn, loose: number | undefined): string =>
  loose === undefined ? drawn.source : (drawn.loose.find((one) => one.id === loose)?.source ?? '');

interface Edit extends Words {
  readonly text: string;
}
/** Edits of one text, the script's or a loose one's, which is gone when nothing is left of it. */
function edited(drawn: Drawn, loose: number | undefined, edits: readonly Edit[]): Drawn {
  if (loose === undefined) return { ...drawn, source: changed(drawn.source, edits) };
  return {
    ...drawn,
    loose: drawn.loose
      .map((one) => (one.id === loose ? { ...one, source: changed(one.source, edits) } : one))
      .filter((one) => one.source.trim() !== ''),
  };
}

/** With what is loose beside it, under a number no other has. */
function dropped(drawn: Drawn, kind: Loose['kind'], source: string): Drawn {
  const plain = outdented(source).trim();
  if (plain === '') return drawn;
  return {
    ...drawn,
    loose: [
      ...drawn.loose,
      { id: Math.max(0, ...drawn.loose.map((one) => one.id)) + 1, kind, source: plain },
    ],
  };
}
/** Lines as they are at the margin. */
function outdented(source: string): string {
  const lines = source.replace(/^\n+|\s+$/g, '').split('\n');
  const least = Math.min(
    ...lines.filter((one) => one.trim() !== '').map((one) => /^ */.exec(one)?.[0].length ?? 0),
  );
  return lines.map((one) => one.slice(Number.isFinite(least) ? least : 0)).join('\n');
}

/** Its heads as it needs them. The rest of it is not touched, and no line of it set in otherwise than it was: whoever wrote it did so. */
function settled(drawn: Drawn, before: string, options: ChangeOptions): Drawn {
  if (options.language !== undefined) return drawn;
  return { ...drawn, source: tidied(drawn.source, before, options) };
}

/** How far the line of a place is set in. */
const inOf = (text: string, at: number): string =>
  /^[ \t]*/.exec(text.slice(text.lastIndexOf('\n', at - 1) + 1))?.[0] ?? '';
/** What one step in is in this script: four blanks, unless it is written with other ones. */
const stepOf = (text: string): string => /\n([ \t]+)\S/.exec(text)?.[1] ?? '    ';
const setIn = (lines: string, by: string): string =>
  outdented(lines)
    .split('\n')
    .map((line) => (line === '' ? '' : by + line))
    .join('\n');

/**
 * All of the lines of a step: what is said of it over it, and after it on its last line. One that shares a line with others is only its words.
 */
function linesOf(source: string, at: Words): Words {
  let start = source.lastIndexOf('\n', at.start - 1) + 1;
  if (source.slice(start, at.start).trim() !== '') return at;
  const after = /^[ \t]*(\/\/[^\n]*)?(\n|$)/.exec(source.slice(at.end));
  if (after === null) return at;
  while (start > 0) {
    const over = source.lastIndexOf('\n', start - 2) + 1;
    if (!/^\s*\/\//.test(source.slice(over, start))) break;
    start = over;
  }
  return { start, end: at.end + after[0].length };
}

/**
 * What is left where steps are cut out: nothing, or braces with nothing in them where they were all there was of a side that had none. Without those the next line would be that side, and nobody would have said so.
 */
const left = (drawing: Drawing, loose: number | undefined, { start, end }: Words): string =>
  drawing.flows.some(({ nodes }) =>
    nodes.some(
      (node) =>
        node.loose === loose &&
        Object.values(node.rooms ?? {}).some(
          (room) =>
            room.isBare === true && room.start >= start && room.end <= end && node.at.start < start,
        ),
    ),
  )
    ? '{}'
    : '';

/** The steps from one on to the end of its line, in the order they come. */
function lineFrom(drawing: Drawing, node: FlowNode): FlowNode[] {
  const [, block, number] = /^(.*?)(\d+)$/.exec(node.id) ?? [];
  if (number === undefined) return [node];
  const nodes = flowOf(drawing, node.id)?.nodes ?? [];
  return nodes
    .filter(
      (one) =>
        one.isStep &&
        one.id.startsWith(block as string) &&
        /^\d+$/.test(one.id.slice((block as string).length)),
    )
    .filter((one) => Number(one.id.slice((block as string).length)) >= Number(number))
    .sort((a, b) => a.at.start - b.at.start);
}

/** The step that comes after an output, if any does. */
const after = (drawing: Drawing, { node, pin }: Place): FlowNode | null => {
  const wire = drawing.flows
    .flatMap((flow) => flow.wires)
    .find((one) => one.from === node && one.fromPin === pin);
  return wire === undefined ? null : nodeOf(drawing, wire.to);
};

/** The edit that puts steps after an output of a node, before what comes there now. */
function putting(text: string, node: FlowNode, pin: number, steps: string): Edit[] {
  const room: Room | undefined = node.rooms?.[pin];
  const own = inOf(text, node.at.start);
  if (room === undefined) {
    const { end } = linesOf(text, node.at);
    const isLine = end === text.length || text[end - 1] === '\n';
    const isOpen = end === text.length && end > 0 && text[end - 1] !== '\n';
    return [
      {
        start: end,
        end,
        text: isLine
          ? `${isOpen ? '\n' : ''}${setIn(steps, own)}\n`
          : `\n${setIn(steps, own)}\n${own}`,
      },
    ];
  }
  const deeper = inOf(text, room.start) + stepOf(text);
  const outer = inOf(text, room.start);
  if (room.isNew === true)
    return [
      { start: room.start, end: room.start, text: ` else {\n${setIn(steps, deeper)}\n${outer}}` },
    ];
  /* An `if` that stood there without braces gets them, and goes in with what is put before it. */
  if (room.isBare === true)
    return [
      {
        start: room.start,
        end: room.end,
        text: `{\n${setIn(steps, deeper)}\n${deeper}${text.slice(room.start, room.end).replace(/\n/g, `\n${stepOf(text)}`)}\n${outer}}`,
      },
    ];
  const rest = text.slice(room.start, room.end);
  const isOpen = /^[ \t]*(\/\/[^\n]*)?\n/.exec(rest);
  if (isOpen !== null) {
    const at = room.start + isOpen[0].length;
    return [{ start: at, end: at, text: `${setIn(steps, deeper)}\n` }];
  }
  /* What is in it on the brace's own line goes to one of its own. */
  if (rest.trim() === '')
    return [{ start: room.start, end: room.end, text: `\n${setIn(steps, deeper)}\n${outer}` }];
  const blank = /^\s*/.exec(rest)?.[0].length ?? 0;
  const tail = /\s*$/.exec(rest)?.[0].length ?? 0;
  return [
    { start: room.start, end: room.start + blank, text: `\n${setIn(steps, deeper)}\n${deeper}` },
    { start: room.end - tail, end: room.end, text: `\n${outer}` },
  ];
}

/** New words in a pin: a number, a text in its quotes, or anything that can be worked out. */
export function write(
  drawn: Drawn,
  id: string,
  pin: number,
  text: string,
  options: ChangeOptions,
): Drawn {
  const drawing = read(drawn, options);
  const node = nodeOf(drawing, id);
  const { at } = node.inputs[pin] ?? {};
  if (at === undefined) throw new NotDrawn('Nothing can be written there.');
  const type = node.inputs[pin]?.type ?? 'any';
  const worked =
    text.trim() === ''
      ? empty(type, options)
      : (options.language?.said(text.trim(), type) ?? text.trim());
  const alone = { ...drawn, loose: [{ id: 0, kind: 'value' as const, source: worked }] };
  if (!read(alone, options).flows.some(({ nodes }) => nodes[0]?.loose === 0))
    throw new NotDrawn(`\`${worked}\` cannot be read.`);
  return checked(
    settled(edited(drawn, node.loose, [{ ...at, text: worked }]), drawn.source, options),
    options,
  );
}

/** Whether one works something out of two, and has to stay together inside another that does. */
const isSum = (node: FlowNode): boolean => node.look === 'work';

/** Joins an output to an input: what one gives to what another takes, or one step to the one after it. */
export function join(drawn: Drawn, wire: Wire, options: ChangeOptions): Drawn {
  const drawing = read(drawn, options);
  const [from, to] = [nodeOf(drawing, wire.from), nodeOf(drawing, wire.to)];
  const [out, into] = [from.outputs[wire.fromPin], to.inputs[wire.toPin]];
  if (out === undefined || into === undefined || !joins(out.type, into.type))
    throw new NotDrawn('Those two do not go together.');
  if (out.type === 'flow') return joinSteps(drawn, drawing, from, wire.fromPin, to, options);
  if (into.at === undefined) throw new NotDrawn('Nothing can be written there.');
  if (from.id === to.id || from.id.startsWith(`${to.id}~`))
    throw new NotDrawn('It would go round in a circle.');

  const gives = from.gives[wire.fromPin] ?? '';
  /* Where it stands in brackets already, those are enough. */
  const beside = textOf(drawn, to.loose);
  const isHeld = beside[into.at.start - 1] === '(' && beside[into.at.end] === ')';
  /* `a + b` before a point is only `b` that has a part taken of it. */
  const isParted = /[.[]/.test(beside[into.at.end] ?? '');
  const isOpen = isSum(from) || / \? /.test(gives);
  const words = isOpen && (isSum(to) || isParted) && !isHeld ? `(${gives})` : gives;
  /* What stood there lies loose if it was worked out, and is gone if it was only written. */
  const was = wireInto(drawing, to.id, wire.toPin);
  const old = was === undefined ? undefined : nodeOf(drawing, was.from);
  let next = drawn;
  if (old !== undefined && !old.isStep)
    next = dropped(next, 'value', bared(textOf(drawn, to.loose).slice(into.at.start, into.at.end)));
  next = edited(next, to.loose, [{ ...into.at, text: words }]);
  /* A loose one is in the script now, and no longer beside it. */
  if (
    from.loose !== undefined &&
    from.loose !== to.loose &&
    !from.isStep &&
    from.id === `~${from.loose}/0`
  )
    next = { ...next, loose: next.loose.filter((one) => one.id !== from.loose) };
  const done = checked(settled(next, drawn.source, options), options);
  if (from.isStep) {
    const now = read(done, options);
    const there = now.flows.flatMap((flow) => flow.nodes).find((one) => one.id === to.id);
    if (there !== undefined && wireInto(now, to.id, wire.toPin) === undefined)
      throw new NotDrawn(
        `${out.name === '' ? 'That' : `\`${gives}\``} is known only to the steps that come after it.`,
      );
  }
  return done;
}

function joinSteps(
  drawn: Drawn,
  drawing: Drawing,
  from: FlowNode,
  pin: number,
  to: FlowNode,
  options: ChangeOptions,
): Drawn {
  if (!to.isStep || to.look === 'event') throw new NotDrawn('That is where one begins.');
  if (after(drawing, { node: from.id, pin })?.id === to.id) return drawn;
  const line = lineFrom(drawing, to);
  if (
    line.some(
      (one) =>
        one.id === from.id || from.id.startsWith(`${one.id}t`) || from.id.startsWith(`${one.id}e`),
    )
  )
    throw new NotDrawn('It would go round in a circle.');
  const text = textOf(drawn, to.loose);
  const [first, last] = [
    linesOf(text, (line[0] as FlowNode).at),
    linesOf(text, (line.at(-1) as FlowNode).at),
  ];
  const steps = text.slice(first.start, last.end);
  /* What came there before is cut off, and lies loose; unless it is what is moved. */
  const displaced = after(drawing, { node: from.id, pin });
  const cut: Edit[] = [];
  const target = textOf(drawn, from.loose);
  let next = drawn;
  if (displaced !== null) {
    const rest = lineFrom(drawing, displaced).filter(
      (one) =>
        !(
          one.loose === to.loose &&
          one.at.start >= to.at.start &&
          line.some((moved) => moved.id === one.id)
        ),
    );
    if (rest.length > 0) {
      const [a, b] = [
        linesOf(target, (rest[0] as FlowNode).at),
        linesOf(target, (rest.at(-1) as FlowNode).at),
      ];
      next = dropped(next, 'steps', target.slice(a.start, b.end));
      cut.push({
        start: a.start,
        end: b.end,
        text: left(drawing, from.loose, { start: a.start, end: b.end }),
      });
    }
  }
  const put = putting(target, from, pin, steps);
  if (from.loose === to.loose)
    next = edited(next, from.loose, [
      ...put,
      ...cut,
      {
        start: first.start,
        end: last.end,
        text: left(drawing, to.loose, { start: first.start, end: last.end }),
      },
    ]);
  else {
    next = edited(next, from.loose, [...put, ...cut]);
    next = edited(next, to.loose, [
      {
        start: first.start,
        end: last.end,
        text: left(drawing, to.loose, { start: first.start, end: last.end }),
      },
    ]);
  }
  return checked(settled(next, drawn.source, options), options);
}

/** Takes a wire away. What hung on it lies loose, and a pin that was worked out holds nothing much until somebody says. */
export function part(drawn: Drawn, wire: Wire, options: ChangeOptions): Drawn {
  const drawing = read(drawn, options);
  const [from, to] = [nodeOf(drawing, wire.from), nodeOf(drawing, wire.to)];
  const text = textOf(drawn, to.loose);
  if (from.outputs[wire.fromPin]?.type === 'flow') {
    const line = lineFrom(drawing, to);
    const [a, b] = [
      linesOf(text, (line[0] as FlowNode).at),
      linesOf(text, (line.at(-1) as FlowNode).at),
    ];
    const cut = edited(dropped(drawn, 'steps', text.slice(a.start, b.end)), to.loose, [
      { start: a.start, end: b.end, text: left(drawing, to.loose, { start: a.start, end: b.end }) },
    ]);
    return checked(settled(cut, drawn.source, options), options);
  }
  const pin = to.inputs[wire.toPin];
  if (pin?.at === undefined) throw new NotDrawn('Nothing can be written there.');
  const need = needed(pin.type, options);
  if (need !== undefined) throw new NotDrawn(need);
  const kept = from.isStep
    ? drawn
    : dropped(drawn, 'value', bared(text.slice(pin.at.start, pin.at.end)));
  return checked(
    settled(
      edited(kept, to.loose, [{ ...pin.at, text: empty(pin.type, options) }]),
      drawn.source,
      options,
    ),
    options,
  );
}

/** Puts new steps after an output, before what comes there now. */
export function put(drawn: Drawn, steps: string, place: Place, options: ChangeOptions): Drawn {
  const drawing = read(drawn, options);
  const node = nodeOf(drawing, place.node);
  if (node.outputs[place.pin]?.type !== 'flow') throw new NotDrawn('No step can come after that.');
  return checked(
    settled(
      edited(drawn, node.loose, putting(textOf(drawn, node.loose), node, place.pin, steps)),
      drawn.source,
      options,
    ),
    options,
  );
}

/** Begins another thing the script does, after the ones it does already, under a name none of them has. */
export function begin(drawn: Drawn, source: string, options: ChangeOptions): Drawn {
  if (options.language !== undefined)
    return checked(options.language.begin(drawn, source), options);
  const taken = new Set(
    [...drawn.source.matchAll(/\b(?:system|fn|on|component)\s+(\w+)/g)].map((one) => one[1]),
  );
  const [, name = 'Steps'] = /^system (\w+)/.exec(source) ?? [];
  let own = name;
  for (let k = 2; taken.has(own); k += 1) own = `${name}${k}`;
  const text = `${drawn.source.trimEnd()}${drawn.source.trim() === '' ? '' : '\n\n'}${source.replace(name, own)}\n`;
  return checked(settled({ ...drawn, source: text }, drawn.source, options), options);
}

/** Puts something beside the script that is joined to nothing yet. */
export const lay = (drawn: Drawn, kind: Loose['kind'], source: string): Drawn =>
  dropped(drawn, kind, source);

/** Deletes nodes. The steps after one move up to the one before it, and what was in a branch that goes lies loose. */
export function remove(drawn: Drawn, ids: readonly string[], options: ChangeOptions): Drawn {
  let next = drawn;
  /* From the last on, so that the ones before keep their names; and of one inside another, the outer one only. */
  const inside = (id: string): boolean =>
    ids.some(
      (one) =>
        one !== id &&
        (id.startsWith(`${one}t`) || id.startsWith(`${one}e`) || id.startsWith(`${one}~`)),
    );
  const drawing = read(drawn, options);
  const nodes = ids
    .filter((id) => !inside(id))
    .map((id) => nodeOf(drawing, id))
    .sort((a, b) => b.at.start - a.at.start);
  for (const node of nodes) {
    const text = textOf(next, node.loose);
    if (node.look === 'event') {
      const { start, end } = linesOf(text, node.at);
      next = edited(next, node.loose, [{ start, end, text: '' }]);
      continue;
    }
    if (!node.isStep) {
      const wire = drawing.flows.flatMap((flow) => flow.wires).find((one) => one.from === node.id);
      if (wire === undefined) {
        next = { ...next, loose: next.loose.filter((one) => one.id !== node.loose) };
        continue;
      }
      const pin = nodeOf(drawing, wire.to).inputs[wire.toPin];
      const need = pin === undefined ? undefined : needed(pin.type, options);
      if (need !== undefined) throw new NotDrawn(need);
      if (pin?.at !== undefined)
        next = edited(next, node.loose, [{ ...pin.at, text: empty(pin.type, options) }]);
      continue;
    }
    for (const room of Object.values(node.rooms ?? {}))
      if (room.isNew !== true) next = dropped(next, 'steps', text.slice(room.start, room.end));
    const { start, end } = linesOf(text, node.at);
    next = edited(next, node.loose, [
      { start, end, text: left(drawing, node.loose, { start, end }) },
    ]);
  }
  return checked(settled(next, drawn.source, options), options);
}

/** A script that could be read before a change and cannot after it is the change's fault, and is not made. */
function checked(drawn: Drawn, options: Any): Drawn {
  const { problem } = read(drawn, options);
  if (problem !== null) throw new NotDrawn(problem);
  return drawn;
}
