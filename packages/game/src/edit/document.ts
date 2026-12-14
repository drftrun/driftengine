/** A project being worked on: what it is now, how it got there, and who wants to know. */
import type { ProjectData } from '../project/types.ts';
import { applyEdits, pathOf } from './edits.ts';
import type { Edit, EditPath } from './edits.ts';

/** Edits that belong together: one name in the history, one step to undo. */
export interface Change {
  /** What a person sees beside Undo: "Move Player". */
  readonly label: string;
  readonly edits: readonly Edit[];
  /** Changes with the same word, one after another, are one step of undo: a drag is sixty of them a second. */
  readonly merge?: string;
}

interface Step {
  readonly label: string;
  readonly merge: string | undefined;
  readonly forward: readonly Edit[];
  readonly back: readonly Edit[];
}

/** Told after a change, with each place that is different and the project as it is now. */
export type ChangeListener = (paths: readonly EditPath[], project: ProjectData) => void;

const MOST_STEPS = 500;

/** A project being edited: every change goes through it, can be undone, and is told to whoever listens. */
export class GameDocument {
  project: ProjectData;
  /** Goes up with every change, undo included, so a saver knows whether it is behind. */
  revision = 0;
  private done: Step[] = [];
  private undone: Step[] = [];
  private readonly listeners = new Set<ChangeListener>();
  private sealed = false;

  constructor(project: ProjectData) {
    this.project = project;
  }

  get undoLabel(): string | null {
    return this.done.at(-1)?.label ?? null;
  }

  get redoLabel(): string | null {
    return this.undone.at(-1)?.label ?? null;
  }

  /** Make a change. Answers false where it changed nothing, and then there is nothing to undo. */
  apply(change: Change): boolean {
    const { project, inverse } = applyEdits(this.project, change.edits);
    if (inverse.length === 0) return false;
    const last = this.done.at(-1);
    this.undone = [];
    if (change.merge !== undefined && !this.sealed && last?.merge === change.merge) {
      this.done[this.done.length - 1] = {
        ...last,
        forward: [...last.forward, ...change.edits],
        back: [...inverse, ...last.back],
      };
    } else {
      this.done.push({
        label: change.label,
        merge: change.merge,
        forward: change.edits,
        back: inverse,
      });
      if (this.done.length > MOST_STEPS) this.done.shift();
    }
    this.sealed = false;
    this.settle(project, change.edits);
    return true;
  }

  /** End a run of merging, such as when a drag lets go, so the next one is a step of its own. */
  seal(): void {
    this.sealed = true;
  }

  undo(): string | null {
    const step = this.done.pop();
    if (step === undefined) return null;
    this.undone.push(step);
    this.settle(applyEdits(this.project, step.back).project, step.back);
    return step.label;
  }

  redo(): string | null {
    const step = this.undone.pop();
    if (step === undefined) return null;
    this.done.push(step);
    this.settle(applyEdits(this.project, step.forward).project, step.forward);
    return step.label;
  }

  /** Another project altogether: what was done to the last one is forgotten. */
  replace(project: ProjectData): void {
    this.done = [];
    this.undone = [];
    this.settle(project, [{ set: [], to: project }]);
  }

  /** Hear every change. Answers how to stop. */
  listen(listener: ChangeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private settle(project: ProjectData, edits: readonly Edit[]): void {
    this.project = project;
    this.revision += 1;
    const paths = edits.map(pathOf);
    for (const listener of [...this.listeners]) listener(paths, project);
  }
}

/** Whether a change reached anything under `prefix`. The empty path is everything. */
export function touches(paths: readonly EditPath[], ...prefix: EditPath): boolean {
  return paths.some((path) => {
    const shared = Math.min(path.length, prefix.length);
    for (let i = 0; i < shared; i += 1) if (path[i] !== prefix[i]) return false;
    return true;
  });
}
