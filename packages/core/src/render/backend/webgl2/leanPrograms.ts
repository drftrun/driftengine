/**
 * This backend's lean lit programs: compiled off the main thread, handed over once they have landed, and
 * told what they have missed since they last drew. See `shaders/flat/lean.ts` for what is lean about them.
 *
 * **Told when a draw takes one and only what is out of date**, as every lit program but the plain one is: see
 * `litTarget.ts`.
 *
 * **Never waited for in a frame.** A context says when a program is ready with `KHR_parallel_shader_compile`; one
 * without that query is given `compileFrames` to finish on its own, because asking any other way is the
 * wait itself, in the middle of a frame. Behind a loading screen a game can wait for one of each surface, which draws it
 * under every lamp the game has shown and stands in for the shorter ones until those are there: `makeFirsts`.
 */
import { finishProgram, startProgram, type StartedProgram } from '../../shader.ts';
import { lampsFor, leanDraw, type FrameLamps, type LeanDraw } from '../../shaders/flat/switches.ts';
import { firstOfEach, LandedLeans } from '../../shaders/flat/standIns.ts';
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
const tintedOf = ({ tinted }: Asked): string => tinted;
const inColour = (one: Asked, lean: LeanDraw): Asked => ({
  ...one,
  lean,
  lacks: one.lacksTinted,
  surface: one.tinted,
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
  /** Every one a draw has asked for. Of these `makeFirsts` makes one a surface. */
  private readonly asked = new Map<string, Asked>();
  /** Those, and what they were last worked out from, so that asking again costs nothing. */
  private firstsFound = new Map<string, Asked>();
  /** What each that was started for a draw of another is made from. */
  private readonly wide = new Map<string, Asked>();
  private firstsOf = 0;
  /** One at a time: each is most of a second of a phone's compiler. */
  private started: {
    readonly key: string;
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
    /** The lamps the renderer's frames have had, or will have: it keeps this set. */
    private readonly lamps: ReadonlySet<FrameLamps> = new Set(),
  ) {}

  countFrame(): void {
    this.frame += 1;
  }

  /**
   * The program `key` names, or null until it has landed: its compile is started by the first ask, and only then is `asks` asked what
   * it is made from.
   */
  take(key: string, asks: () => LeanAsk): LitTarget | null {
    const held = this.landed.get(key);
    if (held !== undefined) return held;
    if (this.refused.has(key)) return null;
    let ask = this.asked.get(key);
    if (ask === undefined) {
      ask = asked(asks());
      this.asked.set(key, ask);
    }
    if (this.frame < LEAN_AFTER_FRAMES) return this.standIn(ask);
    if (this.started === null) {
      /* The first of a surface is the one that stands in for all of its others, and only then the one this draw names. */
      const stands = this.standIn(ask);
      if (stands === null) {
        const lean = leanDraw(ask.lean.parts, lampsFor(this.lamps, ask.lean.lamps));
        const wide = leanProgramKey(ask.shape, ask.lacksTinted, lean);
        if (!this.refused.has(wide)) {
          const first = inColour(ask, lean);
          this.wide.set(wide, first);
          this.start(wide, first);
          return null;
        }
      }
      this.start(key, ask);
      return stands;
    }
    const isDone =
      this.completion === null
        ? this.frame - this.started.frame > this.compileFrames
        : this.saysDone(this.started.compiling, this.completion);
    if (!isDone) return this.standIn(ask);
    this.finish();
    return this.landed.get(key) ?? this.standIn(ask);
  }

  /** One that has landed and draws what this one would, and more: of a mesh that lacks as much, or of the same in a colour. */
  private standIn({ surface, tinted, lean }: Asked): LitTarget | null {
    return this.landed.standIn(surface, lean) ?? this.landed.standIn(tinted, lean) ?? null;
  }

  /**
   * One for each surface asked for so far, made one after another without holding the page: a driver that says when it is done is asked now
   * and then, and one that does not is given a moment and then waited for, which behind a loading screen nobody sees.
   */
  async makeFirsts(onLanded: () => void = () => {}): Promise<void> {
    for (;;) {
      const firsts = this.firsts();
      if (this.started === null) {
        const next = [...firsts].find(([key]) => this.isMissing(key));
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
        !this.saysDone(this.started.compiling, this.completion)
      );
      if (this.started !== null) this.finish();
      onLanded();
    }
  }

  /** How many `makeFirsts` would make now. */
  get left(): number {
    let left = 0;
    for (const key of this.firsts().keys()) if (this.isMissing(key)) left += 1;
    return left;
  }

  /** As the other backend's `PipelineCache.firsts`, which says why: one for each surface, for every lamp the game has shown and in a colour. */
  private firsts(): ReadonlyMap<string, LeanAsk> {
    const of = this.asked.size * 4 + this.lamps.size;
    if (of === this.firstsOf) return this.firstsFound;
    this.firstsOf = of;
    this.firstsFound = new Map();
    for (const { one, lean } of firstOfEach(this.asked.values(), tintedOf, this.lamps))
      this.firstsFound.set(leanProgramKey(one.shape, one.lacksTinted, lean), inColour(one, lean));
    return this.firstsFound;
  }

  private isMissing(key: string): boolean {
    return !this.landed.has(key) && !this.refused.has(key);
  }

  private start(key: string, { sources, lean, lacks }: LeanAsk): void {
    const { vertex, fragment } = sources(lean, lacks);
    const compiling = startProgram(this.gl, vertex, fragment, `flat.lean.${key}`);
    this.started = { key, compiling, frame: this.frame };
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
    const { key: ready, compiling } = this.started;
    this.started = null;
    try {
      const program = finishProgram(this.gl, compiling);
      const uniforms = this.locate(program, `flat.lean.${ready}`);
      const ask = this.asked.get(ready) ?? this.wide.get(ready) ?? this.firstsFound.get(ready);
      if (ask === undefined) this.gl.deleteProgram(program);
      else {
        const made = litTarget(program, uniforms, ask.isLong(ask.lean));
        this.landed.set(ready, ask.surface, ask.lean, made);
      }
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
