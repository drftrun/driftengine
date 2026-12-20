/**
 * The edits a person means on a part of a screen: put one here, move it there, take it away, do it twice.
 *
 * A place in a screen is the numbers from its root down, and taking one part out moves every one after it up by one. So a
 * move says where it ends in the tree as it is **before** it, which is the only one whoever drags can see, and where the
 * part is afterwards is answered.
 */
import { nodeAt, nodeKind, nodePath } from '../project/screenTable.ts';
import type { ProjectData, ScreenNode } from '../project/types.ts';
import type { Change } from './document.ts';

/** Where a part is in a screen: the places from its root down. The root itself is an empty list. */
export type PartPlace = readonly number[];

/** A change to a screen, and where the part it was about is after it. */
export interface PartChange extends Change {
  readonly at: PartPlace;
}

const labelOf = (node: ScreenNode): string =>
  (nodeKind(node.type)?.label ?? node.type).toLowerCase();
const same = (a: PartPlace, b: PartPlace): boolean =>
  a.length === b.length && a.every((one, i) => one === b[i]);
/** Whether a place is another one or in it. */
const within = (place: PartPlace, of: PartPlace): boolean =>
  place.length >= of.length && of.every((one, i) => place[i] === one);

const rootOf = (project: ProjectData, id: string): ScreenNode | undefined =>
  project.screens[id]?.root;

/** Whether others can be in it. */
export const canHold = (node: ScreenNode | undefined): boolean =>
  node !== undefined && nodeKind(node.type)?.holds === true;

/** Put a part in another, before the one that is at `index` there, or last. Null where that one holds nothing. */
export function addPart(
  project: ProjectData,
  id: string,
  into: PartPlace,
  node: ScreenNode,
  index?: number,
): PartChange | null {
  const root = rootOf(project, id);
  const holder = root === undefined ? undefined : nodeAt(root, into);
  if (!canHold(holder)) return null;
  const path = nodePath(id, into);
  const held = holder?.children;
  const at = Math.max(0, Math.min(index ?? Infinity, held?.length ?? 0));
  return {
    label: `Add ${labelOf(node)}`,
    edits: [
      held === undefined
        ? { set: [...path, 'children'], to: [node] }
        : { insert: [...path, 'children', at], to: node },
    ],
    at: [...into, at],
  };
}

/** Take a part away, with what is in it. Null for the root, which a screen always has. What is picked next is answered. */
export function removePart(project: ProjectData, id: string, at: PartPlace): PartChange | null {
  const root = rootOf(project, id);
  const node = root === undefined ? undefined : nodeAt(root, at);
  if (node === undefined || at.length === 0) return null;
  const up = at.slice(0, -1);
  const left = (nodeAt(root as ScreenNode, up)?.children?.length ?? 1) - 1;
  return {
    label: `Delete ${labelOf(node)}`,
    edits: [{ remove: nodePath(id, at) }],
    at: left === 0 ? up : [...up, Math.min(at.at(-1) as number, left - 1)],
  };
}

/** The same part once more, right after it. */
export function duplicatePart(project: ProjectData, id: string, at: PartPlace): PartChange | null {
  const root = rootOf(project, id);
  const node = root === undefined ? undefined : nodeAt(root, at);
  if (node === undefined || at.length === 0) return null;
  const next = [...at.slice(0, -1), (at.at(-1) as number) + 1];
  return {
    label: `Duplicate ${labelOf(node)}`,
    edits: [{ insert: nodePath(id, next), to: structuredClone(node) }],
    at: next,
  };
}

/** Move a part into another, before the one at `index` as the tree is now. Null into itself, or into what holds nothing. */
export function movePart(
  project: ProjectData,
  id: string,
  from: PartPlace,
  into: PartPlace,
  index?: number,
): PartChange | null {
  const root = rootOf(project, id);
  const node = root === undefined ? undefined : nodeAt(root, from);
  const holder = root === undefined ? undefined : nodeAt(root, into);
  if (node === undefined || from.length === 0 || within(into, from) || !canHold(holder))
    return null;
  const up = from.slice(0, -1);
  const was = from.at(-1) as number;
  const length = holder?.children?.length ?? 0;
  let to = Math.max(0, Math.min(index ?? length, length));
  if (same(into, up) && (to === was || to === was + 1)) return null;
  /* Once it is taken out, whatever came after it in what held it is one place sooner. */
  if (same(into, up) && to > was) to -= 1;
  const place = [...into];
  const k = up.length;
  if (within(into, up) && into.length > k && (into[k] as number) > was)
    place[k] = (into[k] as number) - 1;
  const path = [...nodePath(id, place), 'children'];
  return {
    label: `Move ${labelOf(node)}`,
    edits: [
      { remove: nodePath(id, from) },
      holder?.children === undefined
        ? { set: path, to: [node] }
        : { insert: [...path, to], to: node },
    ],
    at: [...place, to],
  };
}
