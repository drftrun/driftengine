/**
 * A change to a project as data, and the change that takes it back.
 *
 * **Two verbs and no third.** Everything the editor, an agent or a second window does to a project is a list of
 * `set` and `remove` at a path, applied to a document that is never written in place. Undo is then the inverse
 * list, worked out here and by nobody else; what changed is the paths; and a change can be sent, saved or read
 * aloud. What it gives up is a smaller message for moving one thing in a long list, which is sent whole.
 */
import type { ProjectData } from '../project/types.ts';

/** Where in a project: the keys from the top down. */
export type EditPath = readonly (string | number)[];
/** Put a value at a path, or take away what is there. On a list, `remove` closes the gap and `insert` opens one. */
export type Edit =
  | { readonly set: EditPath; readonly to: unknown }
  | { readonly insert: EditPath; readonly to: unknown }
  | { readonly remove: EditPath };

/** The place an edit is about. */
export const pathOf = (edit: Edit): EditPath =>
  'set' in edit ? edit.set : 'insert' in edit ? edit.insert : edit.remove;

type Holder = Record<string | number, unknown>;

/** A path no document should be given, whoever sends it. */
const REFUSED = new Set(['__proto__', 'constructor', 'prototype']);

function at(holder: unknown, key: string | number): unknown {
  if (typeof holder !== 'object' || holder === null || !Object.hasOwn(holder, key))
    return undefined;
  return (holder as Holder)[key];
}

function copied(holder: unknown, next: string | number): Holder {
  if (Array.isArray(holder)) return [...(holder as unknown[])] as unknown as Holder;
  if (typeof holder === 'object' && holder !== null) return { ...(holder as Holder) };
  return (typeof next === 'number' ? [] : {}) as Holder;
}

/** Apply one edit to a tree, answering the new tree and the edit that undoes it. */
function applyOne(tree: unknown, edit: Edit): { tree: unknown; inverse: Edit | null } {
  const path = pathOf(edit);
  const last = path.at(-1);
  if (last === undefined) throw new Error('an edit has to name a place in the project');
  for (const key of path)
    if (REFUSED.has(String(key))) throw new Error(`"${key}" is not a place in a project`);

  const root = copied(tree, path[0] as string);
  let holder = root;
  for (let i = 0; i < path.length - 1; i += 1) {
    const key = path[i] as string | number;
    const below = at(holder, key);
    if (below === undefined && 'remove' in edit) return { tree, inverse: null };
    const next = copied(below, path[i + 1] as string | number);
    holder[key] = next;
    holder = next;
  }

  const before = at(holder, last);
  if ('insert' in edit) {
    if (!Array.isArray(holder)) throw new Error(`${path.slice(0, -1).join('.')} is not a list`);
    const index = Math.max(0, Math.min(Number(last), holder.length));
    holder.splice(index, 0, edit.to);
    return { tree: root, inverse: { remove: [...path.slice(0, -1), index] } };
  }
  if ('remove' in edit) {
    if (Array.isArray(holder)) {
      if (Number(last) >= holder.length) return { tree, inverse: null };
      const [gone] = holder.splice(Number(last), 1) as unknown[];
      return { tree: root, inverse: { insert: path, to: gone } };
    }
    if (before === undefined) return { tree, inverse: null };
    delete holder[last];
    return { tree: root, inverse: { set: path, to: before } };
  }
  if (Object.is(before, edit.to)) return { tree, inverse: null };
  holder[last] = edit.to;
  return {
    tree: root,
    inverse: before === undefined ? { remove: path } : { set: path, to: before },
  };
}

/** A project after some edits, and the edits that take it back. */
export interface Applied {
  readonly project: ProjectData;
  /** What undoes it, in the order to apply it. Empty where nothing changed. */
  readonly inverse: readonly Edit[];
}

/** Apply a list of edits. The project given is not touched. */
export function applyEdits(project: ProjectData, edits: readonly Edit[]): Applied {
  let tree: unknown = project;
  const inverse: Edit[] = [];
  for (const edit of edits) {
    const done = applyOne(tree, edit);
    tree = done.tree;
    if (done.inverse !== null) inverse.unshift(done.inverse);
  }
  return { project: tree as ProjectData, inverse };
}
