/** A game's own shader read as nodes: a step for each line of it, and what each is worked out from. */
import { said } from '../pins.ts';
import type {
  Drawing,
  Flow,
  FlowNode,
  Loose,
  NodeLook,
  Pin,
  PinType,
  Room,
  Wire,
} from '../types.ts';
import { FUNCTIONS, GIVEN, MADE, POINT, shaderPin } from './known.ts';
import { NotRead, parseShader, parseSteps, parseValue } from './parse.ts';
import { colorOf } from './color.ts';
import type { GBody, GExpr, GFunction, GStep, GTree } from './parse.ts';

const FLOW: Pin = { name: '', type: 'flow' };
const SIGNS: Readonly<Record<string, readonly [title: string, gives: PinType | null]>> = {
  '+': ['+', null],
  '-': ['−', null],
  '*': ['×', null],
  '/': ['÷', null],
  '%': ['remainder', null],
  '<': ['<', 'flag'],
  '>': ['>', 'flag'],
  '<=': ['≤', 'flag'],
  '>=': ['≥', 'flag'],
  '==': ['is', 'flag'],
  '!=': ['is not', 'flag'],
  '&&': ['and', 'flag'],
  '||': ['or', 'flag'],
  '^^': ['one of', 'flag'],
};
/** What a shader's one function is, as whoever draws it knows it. */
export const MAIN: Readonly<Record<string, string>> = {
  surface: 'Surface',
  picture: 'Screen',
  sky: 'Sky',
};

interface Known {
  readonly node: string;
  readonly pin: number;
  readonly type: PinType;
}
type Scope = ReadonlyMap<string, Known>;

/** A setting as its line says it: what it is for stands after the colon. */
function helpOf(source: string): ReadonlyMap<string, string> {
  const found = new Map<string, string>();
  for (const [, name, note = ''] of source.matchAll(
    /^\s*uniform\s+\w+\s+(\w+)\s*;[ \t]*(?:\/\/[ \t]*(.*))?$/gm,
  ))
    found.set(name as string, note.slice(note.indexOf(':') + 1).trim());
  return found;
}

class Reader {
  readonly nodes: FlowNode[] = [];
  readonly wires: Wire[] = [];

  constructor(
    private readonly source: string,
    private readonly tree: GTree,
    /** What the point goes by, in a surface: `s`. */
    private readonly point: string | null,
    private readonly help: ReadonlyMap<string, string>,
    private readonly loose?: number,
  ) {}

  private words = ({ start, end }: { readonly start: number; readonly end: number }): string =>
    this.source.slice(start, end);

  node(node: Omit<FlowNode, 'loose' | 'gives'> & { readonly gives?: readonly string[] }): FlowNode {
    const whole: FlowNode = {
      ...node,
      gives: node.gives ?? node.outputs.map(() => ''),
      ...(this.loose === undefined ? {} : { loose: this.loose }),
      ...(node.isStep ? { isDown: true } : {}),
    };
    this.nodes.push(whole);
    return whole;
  }

  /** What is asked of the point: `s.position`, or a part of it, `s.position.y`. */
  private ofPoint(
    expr: GExpr,
  ): { readonly title: string; readonly type: PinType; readonly help: string } | null {
    if (expr.kind !== 'member') return null;
    if (expr.of.kind === 'name' && expr.of.name === this.point) return POINT[expr.name] ?? null;
    const whole = this.ofPoint(expr.of);
    return whole === null
      ? null
      : { ...whole, title: `${whole.title} ${expr.name}`, type: partType(expr.name) };
  }

  private typeOf(expr: GExpr, scope: Scope): PinType {
    switch (expr.kind) {
      case 'number':
        return 'number';
      case 'flag':
        return 'flag';
      case 'name': {
        const own =
          this.tree.settings.find(({ name }) => name === expr.name) ??
          this.tree.constants.find(({ name }) => name === expr.name);
        return (
          scope.get(expr.name)?.type ??
          (own === undefined ? undefined : shaderPin(own.type)) ??
          GIVEN[expr.name]?.type ??
          (expr.name === 'PI' ? 'number' : 'any')
        );
      }
      case 'member':
        return this.ofPoint(expr)?.type ?? partType(expr.name);
      case 'index':
        return 'any';
      case 'unary':
        return expr.op === '!' ? 'flag' : this.typeOf(expr.on, scope);
      case 'binary':
        return (
          SIGNS[expr.op]?.[1] ??
          larger([expr.left, expr.right].map((one) => this.typeOf(one, scope)))
        );
      case 'choose':
        return this.typeOf(expr.yes, scope);
      case 'call': {
        const own = this.tree.functions.find(({ name }) => name === expr.name);
        if (own !== undefined) return shaderPin(own.gives);
        const gives = MADE[expr.name]?.type ?? FUNCTIONS[expr.name]?.gives ?? 'any';
        return gives === 'same' ? larger(expr.args.map((one) => this.typeOf(one, scope))) : gives;
      }
    }
  }

  /** Whether it is only written: a number, a flag, or one number for all of a colour. Three of them are a node, with a pin for each. */
  private isPlain(expr: GExpr): boolean {
    if (expr.kind === 'number' || expr.kind === 'flag') return true;
    if (expr.kind === 'unary') return expr.op === '-' && this.isPlain(expr.on);
    return (
      expr.kind === 'call' &&
      /^vec[234]$/.test(expr.name) &&
      expr.args.length === 1 &&
      this.isPlain(expr.args[0]!)
    );
  }

  private feed(
    expr: GExpr,
    name: string,
    type: PinType,
    to: string,
    index: number,
    scope: Scope,
    more?: 'color',
  ): Pin {
    const pin: Pin = { name, type, at: { start: expr.start, end: expr.end } };
    const color = more === 'color' ? colorOf(this.words(expr)) : null;
    if (color !== null) return { ...pin, text: this.words(expr), color };
    if (this.isPlain(expr)) return { ...pin, text: this.words(expr) };
    if (expr.kind === 'name') {
      const known = scope.get(expr.name);
      if (known !== undefined) {
        this.wires.push({ from: known.node, fromPin: known.pin, to, toPin: index });
        return { ...pin, named: expr.name };
      }
      if (!this.isNamed(expr.name)) return { ...pin, text: expr.name };
    }
    const made = this.value(expr, `${to}~${index}`, scope);
    this.wires.push({ from: made.id, fromPin: 0, to, toPin: index });
    return pin;
  }
  /** Whether a name is one that has a node of its own: a setting, or what a shader is given. */
  private isNamed(name: string): boolean {
    return GIVEN[name] !== undefined || this.tree.settings.some((one) => one.name === name);
  }

  /** A node that works something out. */
  value(expr: GExpr, id: string, scope: Scope): FlowNode {
    const own = this.words(expr);
    const gives = this.typeOf(expr, scope);
    const made = (
      look: NodeLook,
      title: string,
      inputs: readonly Pin[],
      help?: string,
      sub?: string,
    ): FlowNode =>
      this.node({
        id,
        look,
        title,
        inputs,
        outputs: [{ name: '', type: gives }],
        at: { start: expr.start, end: expr.end },
        isStep: false,
        gives: [own],
        ...(help === undefined || help === '' ? {} : { help }),
        ...(sub === undefined ? {} : { sub }),
      });
    const feed = (one: GExpr, name: string, type: PinType, k: number): Pin =>
      this.feed(one, name, type, id, k, scope);
    const point = this.ofPoint(expr);
    if (point !== null) return made('know', point.title, [], point.help);
    switch (expr.kind) {
      case 'name': {
        const given = GIVEN[expr.name];
        return given === undefined
          ? made('know', said(expr.name), [], this.help.get(expr.name))
          : made('know', given.title, [], given.help);
      }
      case 'binary': {
        const [title, answers] = SIGNS[expr.op] ?? [expr.op, null];
        const takes: PinType = answers === 'flag' && /[&|^]/.test(expr.op) ? 'flag' : 'any';
        return made('work', title, [feed(expr.left, '', takes, 0), feed(expr.right, '', takes, 1)]);
      }
      case 'unary':
        return made('work', expr.op === '!' ? 'not' : 'minus', [
          feed(expr.on, '', expr.op === '!' ? 'flag' : 'any', 0),
        ]);
      case 'member':
        return made('know', expr.name, [feed(expr.of, '', 'any', 0)]);
      case 'choose':
        return made('know', 'Choose', [
          feed(expr.asked, 'if', 'flag', 0),
          feed(expr.yes, 'then', 'any', 1),
          feed(expr.no, 'else', 'any', 2),
        ]);
      case 'call': {
        const written = this.tree.functions.find(({ name }) => name === expr.name);
        const whole = MADE[expr.name];
        const known = FUNCTIONS[expr.name];
        const pins = (names: readonly (readonly [string, PinType])[]): Pin[] =>
          expr.args.map((arg, k) => feed(arg, names[k]?.[0] ?? '', names[k]?.[1] ?? 'any', k));
        if (written !== undefined)
          return made(
            'know',
            said(written.name),
            pins(
              written.takes.map(({ name, type }) => [said(name).toLowerCase(), shaderPin(type)]),
            ),
          );
        if (whole !== undefined)
          /* `vec3(colour, 1.0)` puts a larger one in front, and then the letters are not one each. */
          return made(
            'know',
            whole.title,
            pins(
              expr.args.length === whole.names.length
                ? whole.names.map((name) => [name, whole.names.length > 1 ? 'number' : 'any'])
                : [],
            ),
          );
        return made('know', known?.title ?? said(expr.name), pins(known?.takes ?? []), known?.help);
      }
      default:
        return made('words', 'Code', [], undefined, own);
    }
  }

  /** Something worked out that nobody asks for yet. */
  lone(expr: GExpr, id: string, scope: Scope): void {
    if (!this.isPlain(expr)) {
      this.value(expr, id, scope);
      return;
    }
    const own = this.words(expr);
    this.node({
      id,
      look: 'know',
      title: own,
      inputs: [],
      outputs: [{ name: '', type: this.typeOf(expr, scope) }],
      at: { start: expr.start, end: expr.end },
      isStep: false,
      gives: [own],
    });
  }

  steps(
    all: readonly GStep[],
    id: string,
    before: { readonly node: string; readonly pin: number } | null,
    outer: Scope,
    gives: PinType,
  ): void {
    const scope = new Map(outer);
    let last = before;
    all.forEach((step, k) => {
      const node = this.step(
        step,
        `${id}${id === '' || id.endsWith('/') ? '' : '.'}${k}`,
        scope,
        gives,
      );
      if (last !== null)
        this.wires.push({ from: last.node, fromPin: last.pin, to: node.id, toPin: 0 });
      const next = node.outputs.findIndex(
        (pin) => pin.type === 'flow' && (pin.name === 'then' || pin.name === ''),
      );
      last = next < 0 ? null : { node: node.id, pin: next };
    });
  }

  private step(stmt: GStep, id: string, scope: Map<string, Known>, gives: PinType): FlowNode {
    const at = { start: stmt.start, end: stmt.end };
    const step = (
      look: NodeLook,
      title: string,
      inputs: readonly Pin[],
      outputs: readonly Pin[],
      more: Partial<FlowNode> = {},
    ): FlowNode =>
      this.node({ id, look, title, inputs: [FLOW, ...inputs], outputs, at, isStep: true, ...more });
    const branches: Pin[] = [
      { name: 'yes', type: 'flow' },
      { name: 'no', type: 'flow' },
      { name: 'then', type: 'flow' },
    ];
    switch (stmt.kind) {
      case 'let': {
        const type = shaderPin(stmt.type);
        const value = this.feed(stmt.value, 'value', type, id, 1, scope);
        scope.set(stmt.name, { node: id, pin: 1, type });
        return step('keep', `Set ${stmt.name}`, [value], [FLOW, { name: stmt.name, type }], {
          gives: ['', stmt.name],
        });
      }
      case 'set': {
        const verb =
          { '=': 'Set', '+=': 'Add to', '-=': 'Take from', '*=': 'Multiply', '/=': 'Divide' }[
            stmt.op
          ] ?? 'Change';
        const point = this.ofPoint(stmt.to);
        const type = this.typeOf(stmt.to, scope);
        const isColor = point !== null && /^(Color|Glow)$/.test(point.title);
        return step(
          'keep',
          `${verb} ${point === null ? this.words(stmt.to) : point.title.toLowerCase()}`,
          [
            this.feed(
              stmt.value,
              stmt.op === '=' ? 'value' : 'by',
              stmt.op === '*=' || stmt.op === '/=' ? 'any' : type,
              id,
              1,
              scope,
              isColor ? 'color' : undefined,
            ),
          ],
          [FLOW],
          point === null ? {} : { help: point.help },
        );
      }
      case 'if': {
        const rooms: Record<number, Room> = {
          0: roomOf(stmt.yes),
          1:
            stmt.no === null
              ? { start: past(stmt.yes), end: past(stmt.yes), isNew: true }
              : roomOf(stmt.no),
        };
        const node = step(
          'choose',
          'If',
          [this.feed(stmt.asked, 'condition', 'flag', id, 1, scope)],
          branches,
          { rooms },
        );
        this.steps(stmt.yes.steps, `${id}t`, { node: id, pin: 0 }, scope, gives);
        if (stmt.no !== null)
          this.steps(stmt.no.steps, `${id}e`, { node: id, pin: 1 }, scope, gives);
        return node;
      }
      case 'again': {
        const { name } = stmt;
        const type = shaderPin(stmt.type);
        const node = step(
          'again',
          'Repeat',
          [],
          [
            { name: 'each', type: 'flow' },
            { name: 'then', type: 'flow' },
            ...(name === null ? [] : [{ name, type }]),
          ],
          {
            sub: stmt.head,
            gives: ['', '', ...(name === null ? [] : [name])],
            rooms: { 0: roomOf(stmt.body) },
            help: `for (${stmt.head})`,
          },
        );
        const inner = name === null ? scope : new Map(scope).set(name, { node: id, pin: 2, type });
        this.steps(stmt.body.steps, `${id}t`, { node: id, pin: 0 }, inner, gives);
        return node;
      }
      case 'give':
        return step(
          'choose',
          'Result',
          stmt.value === null ? [] : [this.feed(stmt.value, 'value', gives, id, 1, scope)],
          [],
        );
      case 'jump':
        return step(
          'choose',
          { discard: 'Discard', break: 'Leave the loop' }[stmt.word] ?? 'Go to the next',
          [],
          [],
        );
      case 'words':
        return step('words', 'Code', [], [FLOW], { sub: this.words(stmt) });
    }
  }

  begin(fn: GFunction, k: number): Flow {
    const root = `${k}/`;
    const takes = fn.takes.filter(({ type }) => type !== 'Surface');
    this.node({
      id: root,
      look: 'event',
      title: MAIN[fn.name] ?? `To ${said(fn.name).toLowerCase()}`,
      inputs: [],
      outputs: [FLOW, ...takes.map(({ name, type }) => ({ name, type: shaderPin(type) }))],
      at: { start: fn.start, end: fn.end },
      isStep: true,
      gives: ['', ...takes.map(({ name }) => name)],
      rooms: { 0: roomOf(fn.body) },
    });
    const scope = new Map(
      takes.map(({ name, type }, i) => [name, { node: root, pin: i + 1, type: shaderPin(type) }]),
    );
    this.steps(fn.body.steps, root, { node: root, pin: 0 }, scope, shaderPin(fn.gives));
    return {
      name: fn.name,
      kind: 'fn',
      nodes: this.nodes,
      wires: this.wires,
      at: { start: fn.start, end: fn.end },
    };
  }
}

const roomOf = ({ room, isBare }: GBody): Room => (isBare ? { ...room, isBare } : room);
/** Where a body ends, its brace with it. */
const past = ({ room, isBare }: GBody): number => (isBare ? room.end : room.end + 1);
/** How much `xy` of something is. */
const partType = (letters: string): PinType =>
  /^[xyzwrgbastpq]{1,4}$/.test(letters)
    ? (['number', 'pair', 'three', 'four'] as const)[letters.length - 1]!
    : 'any';
/** Of a number and something of several, what comes out of the two. */
const larger = (types: readonly PinType[]): PinType =>
  types.find((one) => one !== 'number' && one !== 'any') ??
  (types.every((one) => one === 'number') ? 'number' : 'any');

/** Where a shader is wrong, as somebody reads it: by its line. */
function problemIn(source: string, error: unknown): string {
  if (!(error instanceof NotRead)) throw error;
  return `Line ${source.slice(0, error.at).split('\n').length}: ${error.message}`;
}

/** What its point goes by, in a surface. */
export const pointIn = (tree: GTree): string | null =>
  tree.functions
    .find(({ name }) => name === 'surface')
    ?.takes.find(({ type }) => type === 'Surface')?.name ?? null;

/** A shader, and what lies loose beside it, as nodes. */
export function readShaderFlows(source: string, loose: readonly Loose[]): Drawing {
  let tree: GTree;
  try {
    tree = parseShader(source);
  } catch (error) {
    return { flows: [], components: [], problem: problemIn(source, error) };
  }
  if (!tree.functions.some(({ name }) => MAIN[name] !== undefined))
    return {
      flows: [],
      components: [],
      problem: 'A shader is its one function: surface, picture or sky. Without it there is none.',
    };
  const [point, help] = [pointIn(tree), helpOf(source)];
  const flows = tree.functions.map((fn, k) => new Reader(source, tree, point, help).begin(fn, k));
  for (const one of loose) {
    const reader = new Reader(one.source, tree, point, help, one.id);
    try {
      if (one.kind === 'steps')
        reader.steps(parseSteps(one.source), `~${one.id}/`, null, new Map(), 'any');
      else reader.lone(parseValue(one.source), `~${one.id}/0`, new Map());
    } catch (error) {
      if (error instanceof NotRead) continue;
      throw error;
    }
    flows.push({
      name: `loose ${one.id}`,
      kind: 'loose',
      nodes: reader.nodes,
      wires: reader.wires,
      at: { start: 0, end: one.source.length },
    });
  }
  return { flows, components: [], problem: null };
}
