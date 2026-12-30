/**
 * A model being worked on: what it was, the steps taken since, and the way back and forward through them.
 *
 * Every state is kept, since a model shares with the one before it whatever a step did not touch. A step in the middle can be changed or
 * taken out, and those after it are gone through again on what is left; where one of them has nothing to work on any more, nothing is
 * changed and it says which.
 */
import { Refusal } from '../task.ts';
import type { Model, ModelHands, Told } from './step.ts';
import { done } from './steps.ts';

/** A model with every step that was taken on it, forward and back. */
export class ModelWork {
  private states: Model[];
  private taken: Told[] = [];
  private undone: { readonly told: Told; readonly model: Model }[] = [];
  /** One after another, or two at once would each begin from the same model and the second would take the first one's away. */
  private last: Promise<unknown> = Promise.resolve();

  constructor(
    first: Model,
    private readonly hands: ModelHands = {},
    private readonly changed: () => void = () => {},
  ) {
    this.states = [first];
  }

  get model(): Model {
    return this.states.at(-1)!;
  }
  get steps(): readonly Told[] {
    return this.taken;
  }
  get canUndo(): boolean {
    return this.taken.length > 0;
  }
  get canRedo(): boolean {
    return this.undone.length > 0;
  }

  private inTurn<T>(work: () => Promise<T>): Promise<T> {
    const next = this.last.then(work, work);
    this.last = next.catch(() => {});
    return next;
  }

  /** Do one, or several as one goes. Where one is refused, those before it stay. */
  do(...steps: readonly Told[]): Promise<Model> {
    return this.inTurn(async () => {
      for (const told of steps) {
        const next = await done(this.model, told, this.hands);
        this.states.push(next);
        this.taken = [...this.taken, told];
        this.undone = [];
        this.changed();
      }
      return this.model;
    });
  }

  /**
   * A step that was done already, by a hand, with what came of it: gone through again it would take as long as the hand did. It is done anew only when a step before it is said otherwise.
   */
  did(told: Told, model: Model): void {
    this.states.push(model);
    this.taken = [...this.taken, told];
    this.undone = [];
    this.changed();
  }

  /** Another model to begin from, as when the file was exported anew: everything that was done is done to that one, or nothing changes. */
  begin(first: Model): Promise<Model> {
    return this.inTurn(async () => {
      const states = [first];
      for (const [i, one] of this.taken.entries()) {
        try {
          states.push(await done(states.at(-1)!, one, this.hands));
        } catch (error) {
          if (!(error instanceof Refusal)) throw error;
          throw new Refusal(
            `Step ${i + 1}, "${one.do}", does not fit the new file: ${error.sentence}`,
          );
        }
      }
      this.states = states;
      this.undone = [];
      this.changed();
      return this.model;
    });
  }

  undo(): void {
    const told = this.taken.at(-1);
    if (told === undefined) return;
    this.undone.push({ told, model: this.states.pop()! });
    this.taken = this.taken.slice(0, -1);
    this.changed();
  }

  redo(): void {
    const next = this.undone.pop();
    if (next === undefined) return;
    this.states.push(next.model);
    this.taken = [...this.taken, next.told];
    this.changed();
  }

  /** The step at a place said otherwise, or taken out with `null`, and all after it done again. */
  change(at: number, told: Told | null): Promise<Model> {
    return this.inTurn(async () => {
      if (at < 0 || at >= this.taken.length) throw new Refusal(`There is no step ${at + 1}`);
      const steps = [
        ...this.taken.slice(0, at),
        ...(told === null ? [] : [told]),
        ...this.taken.slice(at + 1),
      ];
      const states = this.states.slice(0, at + 1);
      for (const [i, one] of steps.slice(at).entries()) {
        try {
          states.push(await done(states.at(-1)!, one, this.hands));
        } catch (error) {
          if (!(error instanceof Refusal)) throw error;
          throw new Refusal(
            `Step ${at + i + 1}, "${one.do}", has nothing to work on then: ${error.sentence}`,
          );
        }
      }
      this.states = states;
      this.taken = steps;
      this.undone = [];
      this.changed();
      return this.model;
    });
  }
}
