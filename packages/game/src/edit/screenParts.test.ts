import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import { nodeAt } from '../project/screenTable.ts';
import type { ProjectData, ScreenNode } from '../project/types.ts';
import { applyEdits } from './edits.ts';
import { addPart, duplicatePart, movePart, removePart } from './screenParts.ts';
import type { PartChange } from './screenParts.ts';

const text = (said: string): ScreenNode => ({ type: 'text', text: said });
/** a, [b, c], d */
function project(): ProjectData {
  const made = createProject('Test');
  made.screens['menu'] = {
    name: 'Menu',
    root: {
      type: 'column',
      children: [text('a'), { type: 'row', children: [text('b'), text('c')] }, text('d')],
    },
  };
  return made;
}
/** The tree as letters after a change, and the letter that is where the change says its part is. */
function after(change: PartChange | null): readonly [string, string] | null {
  if (change === null) return null;
  const root = applyEdits(project(), change.edits).project.screens['menu']?.root as ScreenNode;
  const said = (node: ScreenNode): string =>
    node.children === undefined
      ? String(node['text'] ?? node.type)
      : `(${node.children.map(said).join('')})`;
  return [said(root), said(nodeAt(root, change.at) as ScreenNode)];
}

describe('parts of a screen, edited', () => {
  it('MOVES ONE WHERE IT WAS DROPPED, and says where it is now that others have moved up', () => {
    const p = project();
    expect(after(movePart(p, 'menu', [0], [], 3))).toEqual(['((bc)da)', 'a']);
    expect(after(movePart(p, 'menu', [2], [], 0))).toEqual(['(da(bc))', 'd']);
    /* Into a row that comes after it, which is one place sooner once it is out. */
    expect(after(movePart(p, 'menu', [0], [1], 1))).toEqual(['((bac)d)', 'a']);
    expect(after(movePart(p, 'menu', [1, 0], [], 1))).toEqual(['(ab(c)d)', 'b']);
    expect(after(movePart(p, 'menu', [1, 0], [1], 2))).toEqual(['(a(cb)d)', 'b']);
  });

  it('refuses a move into itself, into what holds nothing, and one that is none', () => {
    const p = project();
    expect(movePart(p, 'menu', [1], [1])).toBeNull();
    expect(movePart(p, 'menu', [1], [0])).toBeNull();
    expect(movePart(p, 'menu', [], [1])).toBeNull();
    expect(movePart(p, 'menu', [0], [], 1)).toBeNull();
  });

  it('adds, doubles and takes away, with the part that is picked after it', () => {
    const p = project();
    expect(after(addPart(p, 'menu', [1], text('x'), 0))).toEqual(['(a(xbc)d)', 'x']);
    expect(after(addPart(p, 'menu', [], text('x')))).toEqual(['(a(bc)dx)', 'x']);
    expect(addPart(p, 'menu', [0], text('x'))).toBeNull();
    expect(after(duplicatePart(p, 'menu', [0]))).toEqual(['(aa(bc)d)', 'a']);
    expect(after(removePart(p, 'menu', [2]))).toEqual(['(a(bc))', '(bc)']);
    expect(removePart(p, 'menu', [])).toBeNull();
    const inverse = applyEdits(p, removePart(p, 'menu', [1])?.edits ?? []);
    expect(applyEdits(inverse.project, inverse.inverse).project).toEqual(p);
  });
});
