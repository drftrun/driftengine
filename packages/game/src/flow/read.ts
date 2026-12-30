/** A script read as nodes: one row of steps for each thing it does, and what every step is given. */
import type { Expr, Module, Span, Stmt } from 'driftscript/compiler';
import { namesOf, pinType, said, throughOf } from './pins.ts';
import { elseRoom, roomFrom, updateRoom, whole } from './rooms.ts';
import type {
  Callable,
  Drawing,
  Flow,
  FlowComponent,
  FlowNode,
  Loose,
  NodeLook,
  Pin,
  PinType,
  Room,
  Wire,
  Words,
} from './types.ts';

type FieldDecl = Extract<Module['decls'][number], { readonly kind: 'component' }>['fields'][number];

/** The language's own parser, handed in: a page that shows no script loads none. */
export type Parse = (source: string) => {
  readonly module: Module;
  readonly diagnostics: readonly {
    readonly message: string;
    readonly severity: string;
    readonly start: number;
  }[];
};

export interface ReadOptions {
  readonly parse: Parse;
  readonly calls: readonly Callable[];
  /** Components other scripts of the game declare. */
  readonly known?: readonly FlowComponent[];
}

const OPERATORS: Readonly<
  Record<string, readonly [title: string, gives: PinType, takes: PinType]>
> = {
  '+': ['+', 'number', 'number'],
  '-': ['−', 'number', 'number'],
  '*': ['×', 'number', 'number'],
  '/': ['÷', 'number', 'number'],
  '%': ['remainder', 'number', 'number'],
  '<': ['<', 'flag', 'number'],
  '>': ['>', 'flag', 'number'],
  '<=': ['≤', 'flag', 'number'],
  '>=': ['≥', 'flag', 'number'],
  '==': ['is', 'flag', 'any'],
  '!=': ['is not', 'flag', 'any'],
  '&&': ['and', 'flag', 'flag'],
  '||': ['or', 'flag', 'flag'],
};

/** What is asked of a game in every step, and reads best as something that happens: `if game.pressed("use") { … }` is "When pressed". */
const WHENS: Readonly<Record<string, string>> = {
  'game.pressed': 'When pressed',
  'game.held': 'While held',
  'game.heard': 'When told',
  'game.touching': 'While touching',
};

/** Where what is known is known from: a name in the words, and the wire it stands for. */
interface Known {
  readonly node: string;
  readonly pin: number;
  readonly type: PinType;
}

class Reader {
  readonly nodes: FlowNode[] = [];
  readonly wires: Wire[] = [];
  private readonly calls: ReadonlyMap<string, Callable>;

  constructor(
    private readonly source: string,
    options: ReadOptions,
    private readonly components: ReadonlyMap<string, FlowComponent>,
    private readonly loose: number | undefined,
    /** How far on in the text it was parsed from the source begins: a loose one is read inside a function. */
    private readonly shift = 0,
  ) {
    this.calls = new Map(options.calls.map((one) => [`${throughOf(one.module)}.${one.name}`, one]));
  }

  private at(span: Span): Words {
    return whole(this.source, { start: span.start - this.shift, end: span.end - this.shift });
  }
  /** The braces after a place in the tree, by the output they belong to. */
  private room(after: Span, pin = 0): Record<number, Room> {
    const room = roomFrom(this.source, after.end - this.shift);
    return room === null ? {} : { [pin]: room };
  }
  /** Both sides of an `if`. */
  private sides(asked: Span): Record<number, Room> {
    const yes = roomFrom(this.source, asked.end - this.shift);
    return yes === null ? {} : { 0: yes, 1: elseRoom(this.source, yes.end + 1) };
  }
  private words(span: Span): string {
    const { start, end } = this.at(span);
    return this.source.slice(start, end);
  }

  private node(
    node: Omit<FlowNode, 'loose' | 'gives'> & { readonly gives?: readonly string[] },
  ): FlowNode {
    const whole: FlowNode = {
      ...node,
      gives: node.gives ?? node.outputs.map(() => ''),
      ...(this.loose === undefined ? {} : { loose: this.loose }),
    };
    this.nodes.push(whole);
    return whole;
  }

  /** What an expression gives, as far as can be said without the compiler. */
  private typeOf(expr: Expr, scope: ReadonlyMap<string, Known>): PinType {
    switch (expr.kind) {
      case 'number':
        return 'number';
      case 'string':
        return 'text';
      case 'bool':
        return 'flag';
      case 'ident':
        return scope.get(expr.name)?.type ?? 'any';
      case 'member':
        return this.fieldOf(expr)?.type ?? 'any';
      case 'binary':
        return OPERATORS[expr.op]?.[1] ?? 'any';
      case 'unary':
        return expr.op === '!' ? 'flag' : 'number';
      case 'call': {
        const call = this.calls.get(calleeOf(expr) ?? '');
        return call === undefined ? 'any' : pinType(call.returns);
      }
      default:
        return 'any';
    }
  }

  /** `e.Place.y`, taken apart. */
  private fieldOf(expr: Expr): {
    readonly thing: Expr;
    readonly component: string;
    readonly field: string;
    readonly type: PinType;
  } | null {
    if (expr.kind !== 'member' || expr.target.kind !== 'member') return null;
    const component = this.components.get(expr.target.name);
    if (component === undefined) return null;
    const field = component.fields.find((one) => one.name === expr.name);
    return {
      thing: expr.target.target,
      component: component.name,
      field: expr.name,
      type: field?.type ?? 'any',
    };
  }

  /**
   * What an expression is to the pin that takes it: words that are written in it, a wire from what is known by that name, or a node of its own that works it out.
   * `to` is the node that will have the pin, which is made after what it needs.
   */
  private feed(
    expr: Expr,
    name: string,
    type: PinType,
    to: string,
    index: number,
    scope: ReadonlyMap<string, Known>,
    more: Partial<Pin> = {},
  ): Pin {
    const pin: Pin = { name, type, at: this.at(expr.span), ...more };
    const isPlain =
      expr.kind === 'number' ||
      expr.kind === 'string' ||
      expr.kind === 'bool' ||
      (expr.kind === 'unary' && expr.op === '-' && expr.operand.kind === 'number');
    if (isPlain) return { ...pin, text: this.words(expr.span) };
    if (expr.kind === 'ident') {
      const known = scope.get(expr.name);
      if (known === undefined) return { ...pin, text: expr.name };
      this.wires.push({ from: known.node, fromPin: known.pin, to, toPin: index });
      return pin;
    }
    const made = this.value(expr, `${to}~${index}`, scope);
    this.wires.push({ from: made.id, fromPin: 0, to, toPin: index });
    return pin;
  }

  /** A node that works something out. */
  private value(expr: Expr, id: string, scope: ReadonlyMap<string, Known>): FlowNode {
    const at = this.at(expr.span);
    const own = this.words(expr.span);
    const known = (
      look: NodeLook,
      title: string,
      inputs: Pin[],
      gives: PinType,
      more: Partial<FlowNode> = {},
    ): FlowNode =>
      this.node({
        id,
        look,
        title,
        inputs,
        outputs: [{ name: '', type: gives }],
        at,
        isStep: false,
        gives: [own],
        ...more,
      });
    const field = this.fieldOf(expr);
    if (field !== null)
      return known(
        'know',
        `${field.component} ${field.field}`,
        [this.feed(field.thing, 'of', 'thing', id, 0, scope)],
        field.type,
      );
    if (expr.kind === 'binary') {
      const [title, gives, takes] = OPERATORS[expr.op] ?? [expr.op, 'any', 'any'];
      const like = takes === 'any' ? this.typeOf(expr.left, scope) : takes;
      return known(
        'work',
        title,
        [
          this.feed(expr.left, '', like, id, 0, scope),
          this.feed(expr.right, '', like, id, 1, scope),
        ],
        gives,
      );
    }
    if (expr.kind === 'unary')
      return known(
        'work',
        expr.op === '!' ? 'not' : 'minus',
        [this.feed(expr.operand, '', expr.op === '!' ? 'flag' : 'number', id, 0, scope)],
        expr.op === '!' ? 'flag' : 'number',
      );
    if (expr.kind === 'call') {
      const call = this.calls.get(calleeOf(expr) ?? '');
      const title =
        call === undefined ? said(calleeOf(expr)?.split('.').at(-1) ?? 'call') : said(call.name);
      return known(
        'know',
        title,
        this.args(expr, call, id, 0, scope),
        call === undefined ? 'any' : pinType(call.returns),
        about(call),
      );
    }
    return known('words', 'Worked out', [], 'any', { sub: own });
  }

  /** Something worked out that nobody asks for yet. Words alone are a node here, where in a pin they are written in it. */
  loneValue(expr: Expr, id: string): void {
    const plain =
      expr.kind === 'number' ||
      expr.kind === 'string' ||
      expr.kind === 'bool' ||
      expr.kind === 'ident';
    if (!plain) {
      this.value(expr, id, new Map());
      return;
    }
    const own = this.words(expr.span);
    this.node({
      id,
      look: 'know',
      title: own,
      inputs: [],
      outputs: [{ name: '', type: this.typeOf(expr, new Map()) }],
      at: this.at(expr.span),
      isStep: false,
      gives: [own],
    });
  }

  private args(
    expr: Extract<Expr, { kind: 'call' }>,
    call: Callable | undefined,
    id: string,
    from: number,
    scope: ReadonlyMap<string, Known>,
  ): Pin[] {
    return expr.args.map((arg, k) => {
      const param = call?.params[k];
      const names =
        call === undefined || param === undefined ? undefined : namesOf(call, param.name);
      return this.feed(
        arg,
        param === undefined ? `${k + 1}` : said(param.name),
        param === undefined ? this.typeOf(arg, scope) : pinType(param.type),
        id,
        from + k,
        scope,
        names === undefined ? {} : { names },
      );
    });
  }

  /** One step after another, from a pin on. The names a step gives are known to those after it. */
  steps(
    body: readonly Stmt[],
    id: string,
    before: { readonly node: string; readonly pin: number } | null,
    outer: ReadonlyMap<string, Known>,
  ): void {
    const scope = new Map(outer);
    let last = before;
    body.forEach((stmt, k) => {
      const node = this.step(stmt, `${id}${id === '' || id.endsWith('/') ? '' : '.'}${k}`, scope);
      if (last !== null)
        this.wires.push({ from: last.node, fromPin: last.pin, to: node.id, toPin: 0 });
      const after = node.outputs.findIndex(
        (pin) => pin.type === 'flow' && (pin.name === 'then' || pin.name === ''),
      );
      last = after < 0 ? null : { node: node.id, pin: after };
    });
  }

  private step(stmt: Stmt, id: string, scope: Map<string, Known>): FlowNode {
    const at = this.at(stmt.span);
    const FLOW: Pin = { name: '', type: 'flow' };
    const step = (
      look: NodeLook,
      title: string,
      inputs: readonly Pin[],
      outputs: readonly Pin[],
      more: Partial<FlowNode> = {},
    ): FlowNode =>
      this.node({ id, look, title, inputs: [FLOW, ...inputs], outputs, at, isStep: true, ...more });
    switch (stmt.kind) {
      case 'expr': {
        if (stmt.expr.kind !== 'call') break;
        const call = this.calls.get(calleeOf(stmt.expr) ?? '');
        const title = said(call?.name ?? calleeOf(stmt.expr)?.split('.').at(-1) ?? 'call');
        return step('do', title, this.args(stmt.expr, call, id, 1, scope), [FLOW], about(call));
      }
      case 'let': {
        const type = this.typeOf(stmt.value, scope);
        const value = this.feed(stmt.value, 'value', type, id, 1, scope);
        scope.set(stmt.name, { node: id, pin: 1, type });
        return step('keep', `Set ${stmt.name}`, [value], [FLOW, { name: stmt.name, type }], {
          gives: ['', stmt.name],
        });
      }
      case 'assign':
      case 'compoundAssign': {
        const field = this.fieldOf(stmt.target);
        const [verb, sign] =
          stmt.kind === 'assign'
            ? ['Set', '']
            : [
                stmt.op === '+='
                  ? 'Add to'
                  : stmt.op === '-='
                    ? 'Take from'
                    : stmt.op === '*='
                      ? 'Multiply'
                      : 'Divide',
                '',
              ];
        if (field !== null)
          return step(
            'keep',
            `${verb} ${field.component} ${field.field}${sign}`,
            [
              this.feed(field.thing, 'of', 'thing', id, 1, scope),
              this.feed(
                stmt.value,
                stmt.kind === 'assign' ? 'value' : 'by',
                field.type,
                id,
                2,
                scope,
              ),
            ],
            [FLOW],
          );
        const type = this.typeOf(stmt.target, scope);
        return step(
          'keep',
          `${verb} ${this.words(stmt.target.span)}`,
          [
            this.feed(
              stmt.value,
              stmt.kind === 'assign' ? 'value' : 'by',
              type === 'any' ? this.typeOf(stmt.value, scope) : type,
              id,
              1,
              scope,
            ),
          ],
          [FLOW],
        );
      }
      case 'if': {
        const asked = stmt.condition.kind === 'call' ? calleeOf(stmt.condition) : null;
        const when = asked === null || stmt.otherwise !== undefined ? undefined : WHENS[asked];
        if (when !== undefined && stmt.condition.kind === 'call') {
          const call = this.calls.get(asked as string);
          const node = step(
            'when',
            when,
            this.args(stmt.condition, call, id, 1, scope),
            [
              { name: 'do', type: 'flow' },
              { name: 'then', type: 'flow' },
            ],
            { ...about(call), rooms: this.room(stmt.condition.span) },
          );
          this.steps(stmt.then, `${id}t`, { node: id, pin: 0 }, scope);
          return node;
        }
        const node = step(
          'choose',
          'If',
          [this.feed(stmt.condition, 'condition', 'flag', id, 1, scope)],
          [
            { name: 'yes', type: 'flow' },
            { name: 'no', type: 'flow' },
            { name: 'then', type: 'flow' },
          ],
          { rooms: this.sides(stmt.condition.span) },
        );
        this.steps(stmt.then, `${id}t`, { node: id, pin: 0 }, scope);
        if (stmt.otherwise !== undefined)
          this.steps(stmt.otherwise, `${id}e`, { node: id, pin: 1 }, scope);
        return node;
      }
      case 'ifLet': {
        const type = this.typeOf(stmt.subject, scope);
        const node = step(
          'choose',
          'If there is',
          [this.feed(stmt.subject, 'one', type, id, 1, scope)],
          [
            { name: 'yes', type: 'flow' },
            { name: 'no', type: 'flow' },
            { name: 'then', type: 'flow' },
            { name: stmt.name, type },
          ],
          { gives: ['', '', '', stmt.name], rooms: this.sides(stmt.subject.span) },
        );
        this.steps(
          stmt.then,
          `${id}t`,
          { node: id, pin: 0 },
          new Map(scope).set(stmt.name, { node: id, pin: 3, type }),
        );
        if (stmt.otherwise !== undefined)
          this.steps(stmt.otherwise, `${id}e`, { node: id, pin: 1 }, scope);
        return node;
      }
      case 'forQuery': {
        const node = step(
          'again',
          'For each',
          [],
          [
            { name: 'each', type: 'flow' },
            { name: 'then', type: 'flow' },
            { name: stmt.binding, type: 'thing' },
          ],
          { sub: whoOf(stmt), gives: ['', '', stmt.binding], rooms: this.room(stmt.query.span) },
        );
        this.steps(
          stmt.body,
          `${id}t`,
          { node: id, pin: 0 },
          new Map(scope).set(stmt.binding, { node: id, pin: 2, type: 'thing' }),
        );
        return node;
      }
      case 'forList': {
        const node = step(
          'again',
          'For each of',
          [this.feed(stmt.subject, 'these', 'any', id, 1, scope)],
          [
            { name: 'each', type: 'flow' },
            { name: 'then', type: 'flow' },
            { name: stmt.binding, type: 'any' },
          ],
          { gives: ['', '', stmt.binding], rooms: this.room(stmt.subject.span) },
        );
        this.steps(
          stmt.body,
          `${id}t`,
          { node: id, pin: 0 },
          new Map(scope).set(stmt.binding, { node: id, pin: 2, type: 'any' }),
        );
        return node;
      }
      case 'while': {
        const node = step(
          'again',
          'As long as',
          [this.feed(stmt.condition, 'this', 'flag', id, 1, scope)],
          [
            { name: 'each', type: 'flow' },
            { name: 'then', type: 'flow' },
          ],
          { rooms: this.room(stmt.condition.span) },
        );
        this.steps(stmt.body, `${id}t`, { node: id, pin: 0 }, scope);
        return node;
      }
      case 'return':
        return step(
          'choose',
          'Stop here',
          stmt.value === undefined
            ? []
            : [this.feed(stmt.value, 'with', this.typeOf(stmt.value, scope), id, 1, scope)],
          [],
        );
      case 'loopJump':
        return step('choose', stmt.word === 'break' ? 'Leave the loop' : 'Go to the next', [], []);
      case 'emit':
        return step(
          'do',
          `Tell ${stmt.event}`,
          stmt.fields.map((field, k) =>
            this.feed(field.value, field.name, this.typeOf(field.value, scope), id, k + 1, scope),
          ),
          [FLOW],
        );
      default:
        break;
    }
    /* What there is no picture for is its own words, and goes on as they do. */
    return step('words', 'Code', [], [FLOW], { sub: this.words(stmt.span) });
  }
}

const about = (call: Callable | undefined): Partial<FlowNode> =>
  call === undefined ? {} : { sub: call.module, help: call.doc };

/** `game.pressed` of `game.pressed("use")`, or a function of its own by its name. */
function calleeOf(expr: Expr): string | null {
  if (expr.kind !== 'call') return null;
  const { callee } = expr;
  if (callee.kind === 'ident') return callee.name;
  return callee.kind === 'member' && callee.target.kind === 'ident'
    ? `${callee.target.name}.${callee.name}`
    : null;
}

/** The room of the one loop a system is. */
function forRoom(
  source: string,
  { query }: Extract<Stmt, { kind: 'forQuery' }>,
): Partial<FlowNode> {
  const room = roomFrom(source, query.span.end);
  return room === null ? {} : { rooms: { 0: room } };
}

/** Who a query is of: `Keeper, Place without Hidden`. */
function whoOf({ query }: Extract<Stmt, { kind: 'forQuery' }>): string {
  const names = (list: readonly { readonly kind: string }[]): string =>
    list.map((one) => (one as { name?: string }).name ?? '?').join(', ');
  return [
    names(query.required),
    query.with.length > 0 ? `with ${names(query.with)}` : '',
    query.without.length > 0 ? `without ${names(query.without)}` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

const typeName = (field: FieldDecl): string =>
  field.type.kind === 'option' ? 'any' : field.type.name;

/** A script, and what lies loose beside it, as nodes. Of one that cannot be read there is what is wrong with it and nothing else. */
export function readFlows(source: string, loose: readonly Loose[], options: ReadOptions): Drawing {
  const { module, diagnostics } = options.parse(source);
  const wrong = diagnostics.find((one) => one.severity === 'error');
  if (wrong !== undefined) {
    const line = source.slice(0, wrong.start).split('\n').length;
    return { flows: [], components: [], problem: `Line ${line}: ${wrong.message}` };
  }
  const components: FlowComponent[] = [];
  for (const decl of module.decls)
    if (decl.kind === 'component')
      components.push({
        name: decl.name,
        fromHost: decl.fromHost,
        fields: decl.fields.map((field) => ({ name: field.name, type: pinType(typeName(field)) })),
      });
  const byName = new Map([...(options.known ?? []), ...components].map((one) => [one.name, one]));

  const flows: Flow[] = [];
  const FLOW: Pin = { name: '', type: 'flow' };
  for (const [k, decl] of module.decls.entries()) {
    if (decl.kind !== 'system' && decl.kind !== 'on' && decl.kind !== 'fn') continue;
    const reader = new Reader(source, options, byName, undefined);
    const root = `${k}/`;
    const at = decl.span;
    const scope = new Map<string, Known>();
    const begin = (
      title: string,
      outputs: Pin[],
      gives: string[],
      more: Partial<FlowNode> = {},
    ): void => {
      reader.nodes.push({
        id: root,
        look: 'event',
        title,
        inputs: [],
        outputs: [FLOW, ...outputs],
        at,
        isStep: true,
        gives: ['', ...gives],
        ...(inside === null ? {} : { rooms: { 0: inside } }),
        ...more,
      });
      gives.forEach((name, i) =>
        scope.set(name, { node: root, pin: i + 1, type: (outputs[i] as Pin).type }),
      );
    };
    let { body } = decl;
    const inside =
      decl.kind === 'system' ? updateRoom(source, at.start) : roomFrom(source, at.start);
    let from = root;
    const only = body[0];
    if (decl.kind === 'system' && body.length === 1 && only?.kind === 'forQuery') {
      /* What nearly every system is, for each of those in every step, is one node and not two. */
      begin('In every step, each', [{ name: only.binding, type: 'thing' }], [only.binding], {
        sub: whoOf(only),
        ...forRoom(source, only),
      });
      ({ body } = only);
      from = `${root}0t`;
    } else if (decl.kind === 'system') begin('In every step', [], []);
    else if (decl.kind === 'on')
      begin(`When ${decl.event}`, [{ name: decl.binding, type: 'any' }], [decl.binding]);
    else
      begin(
        `To ${said(decl.name).toLowerCase()}`,
        decl.params.map((one) => ({
          name: one.name,
          type: one.type.kind === 'option' ? 'any' : pinType(one.type.name),
        })),
        decl.params.map((one) => one.name),
      );
    reader.steps(body, from, { node: root, pin: 0 }, scope);
    flows.push({
      name: decl.kind === 'on' ? decl.event : decl.name,
      kind: decl.kind,
      nodes: reader.nodes,
      wires: reader.wires,
      at,
    });
  }

  for (const one of loose) {
    const before = one.kind === 'steps' ? 'fn loose() {\n' : 'fn loose() {\nlet it = ';
    const read = options.parse(`${before}${one.source}\n}`);
    if (read.diagnostics.some(({ severity }) => severity === 'error')) continue;
    const decl = read.module.decls[0];
    if (decl?.kind !== 'fn') continue;
    const reader = new Reader(one.source, options, byName, one.id, before.length);
    if (one.kind === 'steps') reader.steps(decl.body, `~${one.id}/`, null, new Map());
    else if (decl.body[0]?.kind === 'let') reader.loneValue(decl.body[0].value, `~${one.id}/0`);
    flows.push({
      name: `loose ${one.id}`,
      kind: 'loose',
      nodes: reader.nodes,
      wires: reader.wires,
      at: { start: 0, end: one.source.length },
    });
  }
  return { flows, components, problem: null };
}
