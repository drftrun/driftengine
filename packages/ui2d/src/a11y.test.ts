import { expect, test } from 'vitest';
import { a11yTree, createNullA11yHost } from './a11y.ts';
import type { A11yNode } from './a11y.ts';
import { layoutUiTree } from './uiLayout.ts';
import { createUiInput, routeUiKey, setUiFocus } from './uiInput.ts';
import { addUiChild, createUiNode } from './uiNode.ts';

test('an interactive node with text appears as a labelled entry', () => {
  const root = createUiNode({ width: 100, height: 100 });
  addUiChild(
    root,
    createUiNode({ width: 50, height: 20, interactive: true, focusable: true, text: 'Save' }),
  );
  layoutUiTree(root, 0, 0, 100, 100);
  const out: A11yNode[] = [];
  const count = a11yTree(root, out);
  expect(out.slice(0, count).some((e) => e.label === 'Save' && e.role === 'button')).toBe(true);
});

test('a purely decorative node contributes nothing', () => {
  const root = createUiNode({ width: 100, height: 100 });
  addUiChild(root, createUiNode({ width: 50, height: 20 }));
  layoutUiTree(root, 0, 0, 100, 100);
  expect(a11yTree(root, [])).toBe(0);
});

test('a hidden subtree contributes nothing', () => {
  const root = createUiNode({ width: 100, height: 100 });
  const hidden = addUiChild(root, createUiNode({ hidden: true }));
  addUiChild(hidden, createUiNode({ interactive: true, text: 'Hidden' }));
  layoutUiTree(root, 0, 0, 100, 100);
  expect(a11yTree(root, [])).toBe(0);
});

test('an entry carries where it is, so a reader can point at it', () => {
  const root = createUiNode({ width: 100, height: 100 });
  addUiChild(root, createUiNode({ width: 40, height: 20, interactive: true, text: 'Go' }));
  layoutUiTree(root, 0, 0, 100, 100);
  const out: A11yNode[] = [];
  a11yTree(root, out);
  expect(out[0]?.w).toBe(40);
});

test('SAYS WHICH ENTRY HAS THE FOCUS, AND STOPS SAYING IT WHEN IT MOVES', () => {
  const root = createUiNode({ width: 100, height: 100 });
  const button = (text: string) =>
    addUiChild(root, createUiNode({ width: 40, height: 20, focusable: true, text }));
  const save = button('Save');
  button('Quit');
  layoutUiTree(root, 0, 0, 100, 100);
  const input = createUiInput();
  const out: A11yNode[] = [];
  const focused = (): string[] => {
    a11yTree(root, out, input.focused);
    return out.filter((one) => one.focused).map((one) => one.label);
  };
  expect(focused(), 'nothing yet').toEqual([]);
  setUiFocus(input, save);
  expect(focused()).toEqual(['Save']);
  routeUiKey(input, root, 'Tab', false);
  expect(focused()).toEqual(['Quit']);
  a11yTree(root, out);
  expect(
    out.some((one) => one.focused),
    'a caller that does not say has none',
  ).toBe(false);
});

test('the null host accepts a tree and does nothing, so a headless build runs', () => {
  expect(() => createNullA11yHost().publish([], 0)).not.toThrow();
});
