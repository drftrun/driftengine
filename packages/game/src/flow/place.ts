/** Where the nodes of a drawing stand: by themselves in an order that reads, and where somebody put them where they did. */
import type { Drawing, Flow, FlowNode, Pin } from './types.ts';

/** Where nodes were put by hand, by their names. */
export type Spots = Readonly<Record<string, readonly [number, number]>>;

export const HEAD = 30;
export const ROW = 28;
/** Room under the last row. */
const FOOT = 8;
const [ACROSS, DOWN] = [56, 40];
/** Between two things worked out for one: what each was is said under it while a script is watched. */
const BETWEEN = 26;
/** Between a step and the one under it. */
const UNDER = 30;

/** Whether a pin is at the top or at the bottom of its node: the way down, of one whose next stands under it. */
export const isEnd = (node: FlowNode, pin: Pin | undefined): boolean =>
  node.isDown === true && pin?.type === 'flow' && (pin.name === '' || pin.name === 'then');
/** In which row of a side a pin is. */
const rowOf = (node: FlowNode, pins: readonly Pin[], k: number): number =>
  pins.slice(0, k).filter((pin) => !isEnd(node, pin)).length;
const rowsOf = (node: FlowNode): number =>
  Math.max(
    rowOf(node, node.inputs, node.inputs.length),
    rowOf(node, node.outputs, node.outputs.length),
  );
/** Steps under one another are all as wide as this, so that the way down is one straight line through the middle of them. */
const STEP = 224;
/** What is written in a pin of a sign takes this much. */
const FIELD = 86;
const isWritten = (pin: Pin): boolean => pin.text !== undefined || pin.named !== undefined;

/** How a node is drawn: one with a head and rows, one that is a sign between its pins, or one name in one row. */
export function shapeOf(node: FlowNode): 'card' | 'sign' | 'pill' {
  if (node.look === 'work') return 'sign';
  const isBare =
    node.look === 'know' &&
    node.inputs.every((pin) => pin.text === undefined) &&
    node.inputs.length <= 1;
  return isBare ? 'pill' : 'card';
}
const longest = (words: readonly string[]): number =>
  Math.max(0, ...words.map((one) => one.length));

export function sizeOf(node: FlowNode): readonly [number, number] {
  const shape = shapeOf(node);
  if (shape === 'pill')
    return [
      Math.min(280, 74 + (node.title.length + (node.inputs[0]?.named?.length ?? 0)) * 7.2),
      HEAD,
    ];
  const rows =
    node.isDown === true ? rowsOf(node) : Math.max(node.inputs.length, node.outputs.length, 1);
  if (shape === 'sign')
    return [
      (node.inputs.some(isWritten) ? FIELD : 0) + Math.max(64, 36 + node.title.length * 9),
      rows * ROW + FOOT,
    ];
  if (node.look === 'words') {
    const lines = (node.sub ?? '').split('\n');
    return [
      node.isDown === true ? STEP : Math.min(420, Math.max(200, 32 + longest(lines) * 7)),
      HEAD + (node.isDown === true ? FOOT : ROW) + Math.min(9, lines.length) * 17 + FOOT,
    ];
  }
  /* As wide as its head, and as what stands in its rows from one side to the other. */
  const across = (pins: readonly Pin[]): number =>
    longest(pins.filter((pin) => !isEnd(node, pin)).map((pin) => pin.name + (pin.named ?? ''))) *
    6.8;
  const wide = Math.max(
    54 + node.title.length * 7.4,
    40 + across(node.inputs) + across(node.outputs) + (node.inputs.some(isWritten) ? 128 : 0),
  );
  return [
    node.isDown === true
      ? STEP
      : Math.round(Math.min(300, Math.max(node.isStep ? 168 : 112, wide))),
    HEAD +
      (node.look === 'event' && node.sub !== undefined ? 18 : 0) +
      rows * ROW +
      (rows > 0 ? FOOT : 0),
  ];
}

/** How high a node's head is: whom a script is for is said in a line of its own. */
const headOf = (node: FlowNode): number =>
  HEAD + (node.look === 'event' && node.sub !== undefined ? 18 : 0);

/** The middle of a pin, from its node's corner. */
export function pinAt(node: FlowNode, side: 'in' | 'out', k: number): readonly [number, number] {
  const [wide] = sizeOf(node);
  const x = side === 'in' ? 0 : wide;
  const shape = shapeOf(node);
  const pins = side === 'in' ? node.inputs : node.outputs;
  if (isEnd(node, pins[k])) return [wide / 2, side === 'in' ? 0 : sizeOf(node)[1]];
  const row = rowOf(node, pins, k);
  if (shape === 'pill') return [x, HEAD / 2];
  if (shape === 'sign')
    return [x, side === 'out' ? sizeOf(node)[1] / 2 : FOOT / 2 + ROW * (row + 0.5)];
  return [x, HEAD + (node.look === 'event' && node.sub !== undefined ? 18 : 0) + ROW * (row + 0.5)];
}

/**
 * A flow laid out: steps go to the right, what is worked out for one stands to its left and under the line that comes to it, and what comes after a branch stands under all of the branch, as it does
 * in the script. No two overlap.
 */
export function laidOut(flow: Flow, left = 0, top = 0): Map<string, [number, number]> {
  const at = new Map<string, [number, number]>();
  const byId = new Map(flow.nodes.map((node) => [node.id, node]));
  const into = (id: string): FlowNode[] =>
    flow.wires
      .filter((one) => one.to === id)
      .sort((a, b) => a.toPin - b.toPin)
      .flatMap((one) => {
        const giver = byId.get(one.from);
        return giver === undefined || giver.isStep ? [] : [giver];
      });
  const wide = (node: FlowNode): number =>
    Math.max(0, ...into(node.id).map((one) => sizeOf(one)[0] + ACROSS + wide(one)));
  /** What is worked out for a node, from a height down. Says how far down it came. */
  const givers = (node: FlowNode, x: number, y: number): number => {
    let down = y;
    for (const one of into(node.id)) {
      const [w, h] = sizeOf(one);
      const own = x - ACROSS - w;
      at.set(one.id, [own, down]);
      down = Math.max(down + h, givers(one, own, down)) + BETWEEN;
    }
    return into(node.id).length === 0 ? y : down - BETWEEN;
  };
  /** What comes after a step, by which way. */
  const goesOf = (step: FlowNode): { readonly pin: string; readonly next: FlowNode }[] =>
    step.outputs.flatMap((pin, k) => {
      const wire =
        pin.type === 'flow'
          ? flow.wires.find((one) => one.from === step.id && one.fromPin === k)
          : undefined;
      const next = wire === undefined ? undefined : byId.get(wire.to);
      return next === undefined ? [] : [{ pin: pin.name, next }];
    });
  /** Steps under one another, all at one place across, with what each is worked out from to its left and what a branch does to its right. */
  const column = (first: FlowNode, from: number, y: number): number => {
    const steps: FlowNode[] = [];
    for (
      let node: FlowNode | undefined = first;
      node !== undefined;
      node = goesOf(node).find(({ pin }) => pin === '' || pin === 'then')?.next
    )
      steps.push(node);
    const own = from + Math.max(...steps.map(wide));
    let down = y;
    for (const step of steps) {
      at.set(step.id, [own, down]);
      const [w, h] = sizeOf(step);
      let bottom = Math.max(down + h, givers(step, own, down));
      let below = down;
      for (const { pin, next } of goesOf(step)) {
        if (pin === '' || pin === 'then') continue;
        bottom = Math.max(bottom, column(next, own + w + ACROSS, below));
        below = bottom + DOWN;
      }
      down = bottom + UNDER;
    }
    return down - UNDER;
  };
  const line = (first: FlowNode, from: number, y: number): number => {
    if (first.isDown === true) return column(first, from, y);
    let [node, x, bottom]: [FlowNode | undefined, number, number] = [first, from, y];
    while (node !== undefined) {
      const step: FlowNode = node;
      const own = x + wide(step);
      /* One with a second line in its head stands that much higher, so that the wire to the next step is a straight one. */
      at.set(step.id, [own, y - headOf(step) + HEAD]);
      const [w, h] = sizeOf(step);
      bottom = Math.max(bottom, y + h, givers(step, own, y + HEAD + ROW));
      const goes = goesOf(step);
      node = undefined;
      let below = y;
      for (const { pin, next } of goes) {
        if (pin === '') node = next;
        else if (pin === 'then') return line(next, x, Math.max(bottom, below) + DOWN);
        else {
          below = line(next, own + w + ACROSS, below) + DOWN;
          bottom = Math.max(bottom, below - DOWN);
        }
      }
      x = own + w + ACROSS;
    }
    return bottom;
  };
  let y = top;
  /* A loose value has nobody it is worked out for, and stands by itself. */
  const begins = flow.nodes.filter((node) =>
    node.isStep
      ? !flow.wires.some(
          (one) => one.to === node.id && one.toPin === 0 && byId.get(one.from)?.isStep === true,
        )
      : !flow.wires.some((one) => one.from === node.id),
  );
  for (const node of begins) {
    if (node.isStep) y = line(node, left, y) + DOWN;
    else {
      at.set(node.id, [left + wide(node), y]);
      y = Math.max(y + sizeOf(node)[1], givers(node, left + wide(node), y)) + DOWN;
    }
  }
  return at;
}

/** Everything a drawing has, each flow under the one before, and what somebody put elsewhere where they put it. */
export function spotsOf(drawing: Drawing, put: Spots): Map<string, readonly [number, number]> {
  const all = new Map<string, readonly [number, number]>();
  let y = 0;
  for (const flow of drawing.flows) {
    const at = laidOut(flow, 0, y);
    const own = flow.nodes[0] === undefined ? undefined : put[flow.nodes[0].id];
    /* One that was moved by its beginning takes along what was not moved by itself. */
    const from = at.get(flow.nodes[0]?.id ?? '') ?? [0, y];
    const [dx, dy] = own === undefined ? [0, 0] : [own[0] - from[0], own[1] - from[1]];
    let bottom = y;
    for (const node of flow.nodes) {
      const [x0, y0] = at.get(node.id) ?? [0, y];
      all.set(node.id, put[node.id] ?? [x0 + dx, y0 + dy]);
      bottom = Math.max(bottom, y0 + sizeOf(node)[1]);
    }
    if (flow.nodes.length > 0) y = bottom + DOWN * 2;
  }
  return all;
}

const wordsOf = (node: FlowNode): string =>
  `${node.loose ?? ''}|${node.title}|${node.inputs.map((pin) => pin.text ?? '').join()}`;
const kindOf = (node: FlowNode): string => `${node.isStep}|${node.title}`;

/** Which node of a drawing is which of another, when a script has changed under it: the longest row of them that is in both, by what they say, and then by what they are. */
export function matched(before: Drawing, after: Drawing): Map<string, string> {
  const [was, is] = [before, after].map((one) => one.flows.flatMap((flow) => flow.nodes)) as [
    FlowNode[],
    FlowNode[],
  ];
  const found = new Map<string, string>();
  const pair = (
    a: readonly FlowNode[],
    b: readonly FlowNode[],
    say: (node: FlowNode) => string,
  ): void => {
    const [n, m] = [a.length, b.length];
    const best = new Uint16Array((n + 1) * (m + 1));
    for (let i = n - 1; i >= 0; i -= 1)
      for (let j = m - 1; j >= 0; j -= 1)
        best[i * (m + 1) + j] =
          say(a[i] as FlowNode) === say(b[j] as FlowNode)
            ? (best[(i + 1) * (m + 1) + j + 1] as number) + 1
            : Math.max(best[(i + 1) * (m + 1) + j] as number, best[i * (m + 1) + j + 1] as number);
    let [i, j] = [0, 0];
    while (i < n && j < m) {
      if (say(a[i] as FlowNode) === say(b[j] as FlowNode)) {
        found.set((a[i] as FlowNode).id, (b[j] as FlowNode).id);
        i += 1;
        j += 1;
      } else if ((best[(i + 1) * (m + 1) + j] as number) >= (best[i * (m + 1) + j + 1] as number))
        i += 1;
      else j += 1;
    }
  };
  pair(was, is, wordsOf);
  const taken = new Set(found.values());
  pair(
    was.filter((node) => !found.has(node.id)),
    is.filter((node) => !taken.has(node.id)),
    kindOf,
  );
  return found;
}

/** Where nodes were put, by the names they have now. */
export function carried(put: Spots, before: Drawing, after: Drawing): Spots {
  const now = matched(before, after);
  const spots: Record<string, readonly [number, number]> = {};
  for (const [id, at] of Object.entries(put)) {
    const name = now.get(id);
    if (name !== undefined) spots[name] = at;
  }
  return spots;
}
