/**
 * This backend's lean lit programs: compiled off the main thread, handed over once they have landed, and
 * told what they have missed since they last drew. See `shaders/flat/lean.ts` for what is lean about them.
 *
 * **Told when a draw takes one and only what is out of date**, as every lit program but the plain one is: see
 * `litTarget.ts`.
 *
 * **Never waited for.** A context says when a program is ready with `KHR_parallel_shader_compile`; one
 * without that query is given `compileFrames` to finish on its own, because asking any other way is the
 * wait itself, in the middle of a frame.
 */
import { finishProgram, startProgram, type StartedProgram } from '../../shader.ts';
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

export class LeanPrograms {
  private readonly landed = new Map<string, LitTarget>();
  private readonly refused = new Set<string>();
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
  ) {}

  countFrame(): void {
    this.frame += 1;
  }

  /** The program `key` names, or null until it has landed: its compile is started by the first ask. */
  take(key: string, sources: () => { vertex: string; fragment: string }): LitTarget | null {
    const held = this.landed.get(key);
    if (held !== undefined) return held;
    if (this.frame < LEAN_AFTER_FRAMES || this.refused.has(key)) return null;
    if (this.started === null) {
      const { vertex, fragment } = sources();
      const compiling = startProgram(this.gl, vertex, fragment, `flat.lean.${key}`);
      this.started = { key, compiling, frame: this.frame };
      return null;
    }
    const { compiling } = this.started;
    const done =
      this.completion === null
        ? this.frame - this.started.frame > this.compileFrames
        : this.gl.getProgramParameter(compiling.program, this.completion.COMPLETION_STATUS_KHR);
    if (done !== true) return null;
    const ready = this.started.key;
    this.started = null;
    try {
      const program = finishProgram(this.gl, compiling);
      const uniforms = this.locate(program, `flat.lean.${ready}`);
      this.landed.set(ready, litTarget(program, uniforms));
    } catch (error) {
      /* The whole program draws the same picture, so a driver that refuses this one costs nothing. */
      this.refused.add(ready);
      console.warn(`[driftengine] a lean program was refused, and the whole one draws: ${error}`);
    }
    return this.landed.get(key) ?? null;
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
