/**
 * A game's own code in a scene: called where it asked to be, and stopped the first time it fails.
 *
 * A part that throws is said once, with where, and not called again in that scene. The rest goes on: a broken door does not
 * take the game with it, and somebody who is writing the code reads what was wrong instead of a picture that stopped.
 */
import type { ScriptHost } from '../runtime/scripts.ts';
import type { GameEvent } from '../runtime/rules.ts';
import { STEP } from '../runtime/play.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { GameCode, SceneCode, Stage, ViewCode } from './contract.ts';

/** Told what failed: the part of the code by its name, and what was thrown. */
export type CodeReport = (part: string, error: unknown) => void;

/** Calls parts by name and leaves out the ones that failed. */
class Guarded<T extends object> {
  private readonly failed = new Set<keyof T>();

  constructor(
    private readonly code: T,
    private readonly name: string,
    private readonly report: CodeReport,
  ) {}

  has(part: keyof T): boolean {
    return typeof this.code[part] === 'function' && !this.failed.has(part);
  }

  /** Call a part, and answer what it did. One that fails answers nothing, now and from then on. */
  call(part: keyof T, ...given: unknown[]): unknown {
    const act = this.code[part];
    if (typeof act !== 'function' || this.failed.has(part)) return undefined;
    try {
      return (act as (...given: unknown[]) => unknown).apply(this.code, given);
    } catch (error) {
      this.failed.add(part);
      this.report(`${this.name}.${String(part)}`, error);
      return undefined;
    }
  }
}

/** The run's side of it: what `scene` answered, called at each step. */
export class OwnCode implements ScriptHost {
  private scene: Guarded<SceneCode> | null = null;

  constructor(
    private readonly code: GameCode,
    private readonly report: CodeReport,
  ) {}

  begin(play: Play): void {
    try {
      const made = this.code.scene?.(play);
      if (made !== undefined && made !== null)
        this.scene = new Guarded(made as SceneCode, 'scene', this.report);
    } catch (error) {
      this.report('scene', error);
    }
  }

  enter(thing: Thing): void {
    this.scene?.call('enter', thing);
  }
  leave(thing: Thing): void {
    this.scene?.call('leave', thing);
  }
  hear(event: GameEvent): void {
    this.scene?.call('hear', event);
  }
  before(): void {
    this.scene?.call('before', STEP);
  }
  step(): void {
    this.scene?.call('step', STEP);
  }
  own(play: Play): void {
    if (this.scene?.has('own') !== true) return;
    if (play.me === null && play.hero !== undefined) this.scene.call('own', play.hero, STEP);
    for (const thing of play.me === null ? [] : play.things)
      if (thing.seat === play.me?.id && !thing.gone && !thing.memory.has('thrower'))
        this.scene.call('own', thing, STEP);
  }
  after(): void {
    this.scene?.call('after', STEP);
  }
  end(): void {
    this.scene?.call('end');
    this.scene = null;
  }
  keep(): { readonly of: unknown } | null {
    if (this.scene === null) return { of: null };
    if (!this.scene.has('save') || !this.scene.has('load')) return null;
    /* A copy, so that what goes on changing is not what was kept. */
    return { of: structuredClone(this.scene.call('save')) };
  }
  restore(kept: unknown): void {
    this.scene?.call('load', structuredClone(kept));
  }
}

/** Several of them in one run, in this order: a game may have scripts, code and somebody to play it with over a network. */
export function together(...hosts: readonly (ScriptHost | null)[]): ScriptHost | null {
  const all = hosts.filter((one) => one !== null);
  if (all.length < 2) return all[0] ?? null;
  return {
    begin: (play) => all.forEach((one) => one.begin(play)),
    enter: (thing) => all.forEach((one) => one.enter(thing)),
    leave: (thing) => all.forEach((one) => one.leave(thing)),
    hear: (event) => all.forEach((one) => one.hear(event)),
    before: (play) => all.forEach((one) => one.before?.(play)),
    step: (play) => all.forEach((one) => one.step(play)),
    own: (play) => all.forEach((one) => one.own?.(play)),
    after: (play) => all.forEach((one) => one.after?.(play)),
    end: () => all.forEach((one) => one.end()),
    keep() {
      const kept = all.map((one) => (one.keep === undefined ? { of: null } : one.keep()));
      return kept.includes(null) ? null : { of: kept.map((one) => one?.of) };
    },
    restore: (kept) => all.forEach((one, i) => one.restore?.((kept as readonly unknown[])[i])),
  };
}

/** The picture's side of it, for `GameView`: nothing where the code draws nothing. */
export class OwnView {
  private readonly view: Guarded<ViewCode> | null = null;

  constructor(code: GameCode, stage: Stage, report: CodeReport) {
    try {
      const made = code.view?.(stage);
      if (made !== undefined && made !== null)
        this.view = new Guarded(made as ViewCode, 'view', report);
    } catch (error) {
      report('view', error);
    }
  }

  has(part: keyof ViewCode): boolean {
    return this.view?.has(part) === true;
  }

  call(part: keyof ViewCode, ...given: unknown[]): void {
    this.view?.call(part, ...given);
  }
}
