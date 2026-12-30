/**
 * One script as it is worked on in nodes: what it reads as now, where everything stands, and each change made to it as an entry of the project's own undo.
 *
 * The words are what is kept. A change here and one typed beside it are the same kind of thing to the project, so either can be taken back with the other, and nothing has to be brought into step.
 */
import {
  GAME_MODULES,
  HOST_COMPONENTS,
  NotDrawn,
  SHADER_FLOWS,
  carriedSpots,
  flowOffers,
  isShader,
  matchedNodes,
  readDrawn,
  shaderOffers,
  spotsOf,
} from '@driftengine/game';
import type {
  Callable,
  Drawn,
  FlowChange,
  FlowDrawing,
  FlowNode,
  FlowOffer,
} from '@driftengine/game';
import type { Session } from '../session.ts';
import { tell } from '../ui/popover.ts';

type Spots = Readonly<Record<string, readonly [number, number]>>;

/** The language and what a game can be asked, once somebody opens a script as nodes. */
let tools: Promise<FlowChange> | undefined;
function flowTools(): Promise<FlowChange> {
  tools ??= Promise.all([import('driftscript/compiler'), import('@driftengine/script')]).then(
    ([{ parse }, { engineRegistry }]) => ({
      parse: (source) => parse(source, 'script.drs'),
      calls: engineRegistry().all() as readonly Callable[],
      host: HOST_COMPONENTS,
    }),
  );
  return tools;
}

/** A shader is GLSL and asks nothing of a game, so the script's compiler is not fetched for one. */
const SHADER: FlowChange = {
  parse: () => {
    throw new Error('A shader is no script.');
  },
  calls: [],
  host: {},
  language: SHADER_FLOWS,
};

const EMPTY: FlowDrawing = { flows: [], components: [], problem: null };

export class Sheet {
  drawing: FlowDrawing = EMPTY;
  spots: ReadonlyMap<string, readonly [number, number]> = new Map();
  private put: Spots = {};
  private readonly ears = new Set<() => void>();
  private readonly drops: (() => void)[] = [];

  private constructor(
    readonly session: Session,
    readonly path: string,
    private readonly tools: FlowChange,
  ) {
    this.put = session.project.drawings?.[path]?.at ?? {};
    this.read();
    this.drops.push(
      session.on('change', () => this.look()),
      session.on('scripts', () => this.look()),
    );
  }

  static async open(session: Session, path: string): Promise<Sheet> {
    return new Sheet(session, path, isShader(path) ? SHADER : await flowTools());
  }

  /** Which of the project's files it is among. */
  private get part(): 'shaders' | 'scripts' {
    return isShader(this.path) ? 'shaders' : 'scripts';
  }

  /** The script and its notes as they were read last, and of those where the nodes were put. */
  private words = '';
  private kept = '';
  private get drawn(): Drawn {
    return {
      source: this.session.project[this.part][this.path] ?? '',
      loose: this.session.project.drawings?.[this.path]?.loose ?? [],
    };
  }

  /** What the other scripts of the game declare, which this one may import. */
  private get options(): FlowChange {
    const known = this.session.scripts.components
      .filter((one) => one.path !== this.path)
      .map((one) => ({
        name: one.name,
        fromHost: false,
        fields: one.fields.map((field) => ({ name: field.name, type: typeOf(field.type) })),
      }));
    return { ...this.tools, known };
  }

  private read(): void {
    const { drawn } = this;
    this.kept = JSON.stringify(this.session.project.drawings?.[this.path]?.at ?? {});
    this.words = JSON.stringify([drawn, this.kept]);
    this.drawing = readDrawn(drawn, this.options);
    this.spots = spotsOf(this.drawing, this.put);
  }

  /** The project has changed: read again if this script did, with everything where it was put. */
  private look(): void {
    const { drawn } = this;
    const kept = JSON.stringify(this.session.project.drawings?.[this.path]?.at ?? {});
    const words = JSON.stringify([drawn, kept]);
    if (words === this.words) return;
    const before = this.drawing;
    const isTyped = kept === this.kept;
    if (!isTyped) this.put = JSON.parse(kept) as Spots;
    this.read();
    if (this.drawing.problem !== null) this.drawing = { ...before, problem: this.drawing.problem };
    else if (isTyped) {
      /* Typed beside it, the names of the nodes after it are others now. */
      this.put = carriedSpots(this.put, before, this.drawing);
      this.spots = spotsOf(this.drawing, this.put);
    }
    this.say();
  }

  /**
   * Does something to the script, and says why where it cannot be. `spot` is where what is new by it is to stand, and the new ones are handed back.
   */
  act(
    label: string,
    change: (drawn: Drawn, options: FlowChange) => Drawn,
    spot?: readonly [number, number],
  ): readonly FlowNode[] {
    if (this.session.locked) return [];
    const { drawn, options, drawing: before } = this;
    let next: Drawn;
    try {
      next = change(drawn, options);
    } catch (error) {
      if (!(error instanceof NotDrawn)) throw error;
      tell(error.message, 'bad');
      return [];
    }
    const after = readDrawn(next, options);
    /* What nobody moved stays where it is seen all the same: a step put in the middle does not send everything after it elsewhere while a hand is on it. */
    const seen = Object.fromEntries(
      Object.keys(this.put).map((id) => [id, this.put[id] as readonly [number, number]]),
    );
    const known = matchedNodes(before, after);
    const old = new Set(known.values());
    const fresh = after.flows.flatMap((flow) => flow.nodes).filter((node) => !old.has(node.id));
    const at: Record<string, readonly [number, number]> = { ...carriedSpots(seen, before, after) };
    const [first] = fresh.filter(
      (node) => !fresh.some((one) => one !== node && node.id.startsWith(`${one.id}~`)),
    );
    if (spot !== undefined && first !== undefined)
      at[first.id] = [Math.round(spot[0]), Math.round(spot[1])];
    this.keep(label, next, at);
    return fresh;
  }

  /** Puts nodes somewhere. `isLive` while a hand still holds them, so that all of one drag is one thing to take back. */
  move(moved: Spots, isLive: boolean): void {
    if (this.session.locked) return;
    this.keep(
      'Move nodes',
      this.drawn,
      { ...this.put, ...moved },
      isLive ? `move/${this.path}` : undefined,
    );
  }

  /** Everything back in the order it is laid in by itself. */
  tidy(): void {
    this.keep('Lay the nodes out', this.drawn, {});
  }

  private keep(label: string, { source, loose }: Drawn, at: Spots, merge?: string): void {
    const { session, path } = this;
    const edits = [];
    if (source !== session.project[this.part][path])
      edits.push({ set: [this.part, path], to: source });
    const notes = { at, loose };
    if (
      JSON.stringify(notes) !==
      JSON.stringify(session.project.drawings?.[path] ?? { at: {}, loose: [] })
    )
      edits.push(
        session.project.drawings === undefined
          ? { set: ['drawings'], to: { [path]: notes } }
          : { set: ['drawings', path], to: notes },
      );
    if (edits.length === 0) return;
    session.change({ label, edits, ...(merge === undefined ? {} : { merge }) });
  }

  /** What can be added, with the name the thing at hand goes by there. */
  offers(near: string | null): readonly FlowOffer[] {
    if (this.part === 'shaders') return shaderOffers(this.drawn.source);
    const flow =
      this.drawing.flows.find((one) => one.nodes.some((node) => node.id === near)) ??
      this.drawing.flows[0];
    const begin = flow?.nodes.find((node) => node.look === 'event');
    const thing = begin?.outputs.findIndex((pin) => pin.type === 'thing') ?? -1;
    const host = Object.entries(HOST_COMPONENTS).map(([name, fields]) => ({
      name,
      fromHost: true,
      fields: Object.entries(fields).map(([field, type]) => ({ name: field, type: typeOf(type) })),
    }));
    const own = this.drawing.components.filter((one) => !one.fromHost);
    return flowOffers({
      calls: this.tools.calls,
      components: [...own, ...host],
      modules: GAME_MODULES,
      thing: thing < 0 ? null : (begin?.gives[thing] ?? null),
    });
  }

  node(id: string): FlowNode | undefined {
    for (const flow of this.drawing.flows)
      for (const node of flow.nodes) if (node.id === id) return node;
    return undefined;
  }

  /** The words of a node, as they are in the script or beside it. */
  wordsOf(node: FlowNode): string {
    const { source, loose } = this.drawn;
    return (
      node.loose === undefined ? source : (loose.find((one) => one.id === node.loose)?.source ?? '')
    ).slice(node.at.start, node.at.end);
  }

  on(ear: () => void): () => void {
    this.ears.add(ear);
    return () => this.ears.delete(ear);
  }
  private say(): void {
    for (const ear of this.ears) ear();
  }
  dispose(): void {
    for (const drop of this.drops) drop();
    this.ears.clear();
  }
}

/** A field's type as the scripts of a game tell it, as a pin's. */
function typeOf(type: string): 'number' | 'flag' | 'text' | 'thing' | 'any' {
  if (/^(f|i|u)\d+$/.test(type)) return 'number';
  if (type === 'bool') return 'flag';
  if (/^string$/i.test(type)) return 'text';
  return type.endsWith('Entity') ? 'thing' : 'any';
}
