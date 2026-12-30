/**
 * This backend's lean lit programs: compiled off the main thread, handed over once they have landed, and
 * told what they have missed since they last drew. See `shaders/flat/lean.ts` for what is lean about them.
 *
 * **Told when a draw takes one and only what is out of date**, as every lit program but the plain one is: see
 * `litTarget.ts`.
 *
 * **Never waited for in a frame.** A context says when a program is ready with `KHR_parallel_shader_compile`; one
 * without that query is given `compileFrames` to finish on its own, because asking any other way is the
 * wait itself, in the middle of a frame. **By itself it makes what most surfaces share and no more**, since each compile
 * may hold a picture; the rest are made where a game asks for them, and both can be waited for: `make`. Which is which
 * is `shaders/flat/standIns.ts`.
 */
import { askedOn, onBehalfOf } from '../../compiledSince.ts';
import { finishProgram, startProgram, type StartedProgram } from '../../shader.ts';
import type { FrameLamps, LeanDraw } from '../../shaders/flat/switches.ts';
import { isPlain, LandedLeans, underEach, underShown } from '../../shaders/flat/standIns.ts';
import { litTarget, type LitTarget } from './litTarget.ts';

/** How many frames are drawn before the first is compiled, so a first frame pays for none. */
export const LEAN_AFTER_FRAMES = 8;
/**
 * The frames one is given where a context cannot say it is ready: half a second. An Adreno 740, whose
 * browser is one that cannot, compiles one in a tenth of that or two, and a game is drawn by the whole
 * program until it has, so waiting longer is the game's first second spent slower than it need be. What
 * would make it wrong is a device five times slower again, which would wait out the rest in one frame.
 */
export const LEAN_COMPILE_FRAMES = 30;

/** What a draw is made by, and what it is made by where the same thing is drawn another way. */
export interface LeanAsk {
  /** The vertex stage and the model, by name. */
  readonly shape: string;
  readonly lean: LeanDraw;
  /** What its mesh has nothing to say in, drawn as it is now, and drawn in a colour of its own: see `Mesh.lacks`. */
  readonly lacks: number;
  readonly lacksTinted: number;
  /** What a program of this shape is made from, written out when it is started. */
  readonly sources: (lean: LeanDraw, lacks: number) => { vertex: string; fragment: string };
  /** Whether a program of this shape is a long one: `shaders/flat/registers.ts`. */
  readonly isLong: (lean: LeanDraw) => boolean;
}

/** One that was asked for, with the surface it is of: as it is drawn now, and as it is in a colour. */
interface Asked extends LeanAsk {
  readonly surface: string;
  readonly tinted: string;
}
const asked = (ask: LeanAsk): Asked => ({
  ...ask,
  surface: `${ask.shape}|${ask.lacks}`,
  tinted: `${ask.shape}|${ask.lacksTinted}`,
});

/** Between two asks whether the driver is done, in milliseconds, while a loading screen waits. */
const ASK_EVERY_MS = 4;

/** What each is kept under. */
export function leanProgramKey(shape: string, lacks: number, lean: LeanDraw): string {
  return `${shape}|${lacks}${lean.key}`;
}

export class LeanPrograms {
  private readonly landed = new LandedLeans<LitTarget>();
  private readonly refused = new Set<string>();
  /** Every one a draw has asked for. */
  private readonly asked = new Map<string, Asked>();
  /** The label of the mesh that asked first, for `compiledSince.ts`. */
  private readonly askedBy = new Map<string, string | null>();
  /** What was prepared, and may be drawn for the first time in the middle of the game. */
  private readonly prepared = new Map<string, Asked>();
  /** Those of them that are made by themselves: what is plain and was drawn opaque. */
  private readonly own = new Set<string>();
  /** What is made by itself of all of them, and what that was last worked out from, so that asking again costs nothing. */
  private firstsFound = new Map<string, Asked>();
  private firstsOf = -1;
  /** One at a time: each is most of a second of a phone's compiler. */
  private started: {
    readonly key: string;
    readonly ask: Asked;
    readonly compiling: StartedProgram;
    readonly frame: number;
  } | null = null;
  private frame = 0;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly completion: { readonly COMPLETION_STATUS_KHR: number } | null,
    private readonly compileFrames: number,
    private readonly locate: (
      program: WebGLProgram,
      label: string,
    ) => Record<string, WebGLUniformLocation>,
    /** The lamps a game has said will come, which what is made by itself is made for as well: the renderer keeps this set. */
    private readonly lampsNamed: ReadonlySet<FrameLamps> = new Set(),
    /** The lamps its frames have had, which what was prepared and never drawn is made for: the renderer keeps this one too. */
    private readonly lampsShown: ReadonlySet<FrameLamps> = new Set(),
  ) {}

  countFrame(): void {
    this.frame += 1;
  }

  /**
   * The program `key` names, one that stands in for it, or null for the whole one. Its compile is started here where it is one that is
   * made by itself, and only the first time is `asks` asked what it is made from. One program draws a thing opaque and blended, so
   * `isBlended` is this draw's to say.
   */
  take(key: string, isBlended: boolean, asks: () => LeanAsk): LitTarget | null {
    const held = this.landed.get(key);
    if (held !== undefined) return held;
    if (this.refused.has(key)) return null;
    let ask = this.asked.get(key);
    if (ask === undefined) {
      ask = asked(asks());
      this.asked.set(key, ask);
      this.askedBy.set(key, askedOn(this.gl));
    }
    if (!isBlended && isPlain(ask.lean.parts)) this.own.add(key);
    if (this.frame < LEAN_AFTER_FRAMES) return this.standIn(ask);
    if (this.started === null) {
      if (this.own.has(key)) this.start(key, ask);
      return this.standIn(ask);
    }
    const isDone =
      this.completion === null
        ? this.frame - this.started.frame > this.compileFrames
        : this.saysDone(this.started.compiling, this.completion);
    if (!isDone) return this.standIn(ask);
    this.finish();
    return this.landed.get(key) ?? this.standIn(ask);
  }

  /** One that will be drawn, by a draw that is not made now. See `PipelineCache.prepareLean`, whose rules these are. */
  prepare(key: string, asks: () => LeanAsk): void {
    if (!this.prepared.has(key)) this.prepared.set(key, asked(asks()));
    this.askedBy.set(key, this.askedBy.get(key) ?? askedOn(this.gl));
  }

  /** Make what these take, where frames are drawn already. Before that `make` does, once it is known under which lamps. */
  async makePrepared(keys: readonly string[]): Promise<void> {
    if (this.frame < LEAN_AFTER_FRAMES) return;
    const own = this.ofPrepared(keys.flatMap((key) => this.prepared.get(key) ?? []));
    await this.makeEach(() => [...own].find(([key]) => this.isMissing(key)));
  }

  private ofPrepared(prepared: Iterable<Asked>): Map<string, Asked> {
    const own = new Map<string, Asked>();
    const nameOf = ({ shape, lacks, lean }: Asked): string => `${shape}|${lacks}|${lean.parts}`;
    const drawn = new Set([...this.asked.values()].map(nameOf));
    for (const one of prepared) {
      if (!isPlain(one.lean.parts) || drawn.has(nameOf(one))) continue;
      for (const lean of underShown(one.lean, this.lampsShown, this.lampsNamed))
        own.set(leanProgramKey(one.shape, one.lacks, lean), { ...one, lean });
    }
    return own;
  }

  /** One that has landed and draws what this one would, and more: of a mesh that lacks as much, or of the same in a colour. */
  private standIn({ surface, tinted, lean }: Asked): LitTarget | null {
    return this.landed.standIn(surface, lean) ?? this.landed.standIn(tinted, lean) ?? null;
  }

  /**
   * Those that are made by themselves of all that was asked for so far, or the exact one of `'all'`, made one after another without holding the
   * page: a driver that says when it is done is asked now and then, and one that does not is given a moment and then waited for, which behind a
   * loading screen nobody sees. Once `signal` is aborted no other is begun, and the one under way is taken by a later draw.
   */
  async make(
    which: true | 'all',
    onLanded: () => void = () => {},
    signal?: AbortSignal,
    everyMs = 0,
  ): Promise<void> {
    const next = () => [...this.askedFor(which)].find(([key]) => this.isMissing(key));
    await this.makeEach(next, onLanded, signal, everyMs);
  }

  /** One after another, for as long as `nextOne` has one. */
  private async makeEach(
    nextOne: () => [string, Asked] | undefined,
    onLanded: () => void = () => {},
    signal?: AbortSignal,
    /** So long between one landing and the next one begun. */
    everyMs = 0,
  ): Promise<void> {
    const isStopped = (): boolean => signal?.aborted === true;
    while (!isStopped()) {
      if (this.started === null) {
        const next = nextOne();
        if (next === undefined) return;
        this.start(...next);
      }
      do {
        // platform: browser default — a yield between two asks of the driver, in a browser module
        await new Promise<void>((resolve) => setTimeout(resolve, ASK_EVERY_MS));
        /* A frame drawn meanwhile may have taken it, or a lost context all of them. */
      } while (
        this.started !== null &&
        this.completion !== null &&
        !isStopped() &&
        !this.saysDone(this.started.compiling, this.completion)
      );
      if (isStopped()) return;
      if (this.started !== null) this.finish();
      onLanded();
      // platform: browser default — a pause between two compiles, in a browser module
      if (everyMs > 0) await new Promise<void>((resolve) => setTimeout(resolve, everyMs));
    }
  }

  /** How many `make` would make now. */
  left(which: true | 'all'): number {
    let left = 0;
    for (const key of this.askedFor(which).keys()) if (this.isMissing(key)) left += 1;
    return left;
  }

  /** As the other backend's `PipelineCache.askedFor`. */
  private askedFor(which: true | 'all'): ReadonlyMap<string, Asked> {
    if (which === 'all') {
      if (this.prepared.size === 0) return this.asked;
      const all = new Map(this.asked);
      for (const one of this.prepared.values())
        for (const lean of underShown(one.lean, this.lampsShown, this.lampsNamed))
          all.set(leanProgramKey(one.shape, one.lacks, lean), { ...one, lean });
      return all;
    }
    const seen = this.asked.size * 4096 + this.prepared.size;
    const of = (seen * 4096 + this.own.size) * 16 + this.lampsShown.size * 4 + this.lampsNamed.size;
    if (of === this.firstsOf) return this.firstsFound;
    this.firstsOf = of;
    this.firstsFound = new Map();
    for (const key of this.own) {
      const one = this.asked.get(key);
      if (one === undefined) continue;
      for (const lean of underEach(one.lean, this.lampsNamed))
        this.firstsFound.set(leanProgramKey(one.shape, one.lacks, lean), { ...one, lean });
    }
    for (const [key, one] of this.ofPrepared(this.prepared.values()))
      this.firstsFound.set(key, one);
    return this.firstsFound;
  }

  private isMissing(key: string): boolean {
    return !this.landed.has(key) && !this.refused.has(key);
  }

  private start(key: string, ask: Asked): void {
    const { vertex, fragment } = ask.sources(ask.lean, ask.lacks);
    const compiling = onBehalfOf(this.gl, this.askedBy.get(key) ?? null, () =>
      startProgram(this.gl, vertex, fragment, `flat.lean.${key}`),
    );
    this.started = { key, ask, compiling, frame: this.frame };
  }

  private saysDone(
    { program }: StartedProgram,
    { COMPLETION_STATUS_KHR }: { readonly COMPLETION_STATUS_KHR: number },
  ): boolean {
    return this.gl.getProgramParameter(program, COMPLETION_STATUS_KHR) === true;
  }

  /** Take over the one that was started, which waits for the driver where it is not done. */
  private finish(): void {
    if (this.started === null) return;
    const { key: ready, ask, compiling } = this.started;
    this.started = null;
    try {
      const program = finishProgram(this.gl, compiling);
      const uniforms = this.locate(program, `flat.lean.${ready}`);
      const made = litTarget(program, uniforms, ask.isLong(ask.lean));
      this.landed.set(ready, ask.surface, ask.lean, made);
    } catch (error) {
      /* The whole program draws the same picture, so a driver that refuses this one costs nothing. */
      this.refused.add(ready);
      console.warn(`[driftengine] a lean program was refused, and the whole one draws: ${error}`);
    }
  }

  /** Every program that has landed, for a pass to be written into. */
  all(): IterableIterator<LitTarget> {
    return this.landed.values();
  }

  /** Forget them all: what they were cut from has changed, or their context has gone. */
  drop(): void {
    for (const { program } of this.landed.values()) this.gl.deleteProgram(program);
    this.landed.clear();
    this.refused.clear();
    if (this.started !== null) this.gl.deleteProgram(this.started.compiling.program);
    this.started = null;
  }
}
