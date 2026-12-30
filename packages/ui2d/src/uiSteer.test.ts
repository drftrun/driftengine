import { expect, test } from 'vitest';
import { createUiInput, setUiFocus } from './uiInput.ts';
import { addUiChild, createUiNode } from './uiNode.ts';
import type { UiNode } from './uiNode.ts';
import { UiSteering, routeUiDirection, uiFocusToward } from './uiSteer.ts';
import type { UiDirection } from './uiSteer.ts';

/** A tree out of boxes that are where they are said to be, in an order that says nothing of that. */
function screen(
  boxes: Readonly<Record<string, readonly [x: number, y: number, w: number, h: number]>>,
): { readonly root: UiNode; readonly at: (name: string) => UiNode } {
  const root = createUiNode();
  const made = new Map<string, UiNode>();
  for (const [name, [x, y, w, h]] of Object.entries(boxes)) {
    const node = createUiNode({ focusable: true, name });
    Object.assign(node.rect, { x, y, w, h });
    addUiChild(root, node);
    made.set(name, node);
  }
  return { root, at: (name) => made.get(name)! };
}
/** A menu on the left, a row of three under it, and a picture's buttons to the right. */
const MENU = screen({
  yes: [20, 300, 80, 30],
  start: [20, 100, 200, 30],
  zoom: [400, 150, 60, 60],
  options: [20, 140, 200, 30],
  later: [200, 300, 80, 30],
  quit: [20, 180, 200, 30],
  no: [110, 300, 80, 30],
});
const goes = (from: string, ...ways: UiDirection[]): string => {
  const input = createUiInput();
  setUiFocus(input, MENU.at(from));
  for (const way of ways) routeUiDirection(input, MENU.root, way);
  return input.focused!.name;
};

test('THE CHOICE GOES WHERE IT IS SENT, by what stands there and not by the order it was built in', () => {
  expect(goes('start', 'down')).toBe('options');
  expect(goes('options', 'up')).toBe('start');
  expect(goes('options', 'right')).toBe('zoom');
  /* Its middle is level with the last of the three. */
  expect(goes('zoom', 'left')).toBe('quit');
  /* Nothing is level with it that way, and there is something that way. */
  expect(goes('later', 'right')).toBe('zoom');
  expect(goes('quit', 'down')).toBe('no');
  expect(goes('no', 'right')).toBe('later');
  expect(goes('no', 'left')).toBe('yes');
});

test('IT KEEPS TO THE LINE IT BEGAN ON, past a row that has nothing just there', () => {
  /* From the leftmost of the row up over the wide ones and down again: back to where it was. */
  expect(goes('yes', 'up', 'up', 'down', 'down')).toBe('yes');
  expect(goes('later', 'up', 'down')).toBe('later');
  /* Going aside begins another line. */
  expect(goes('yes', 'right', 'up', 'down')).toBe('no');
});

test('past the last one it is the first again in the same line, unless it is told to stay', () => {
  expect(goes('start', 'up')).toBe('no');
  expect(goes('zoom', 'right')).toBe('quit');
  expect(uiFocusToward(MENU.root, MENU.at('start'), 'up', { wraps: false })).toBeNull();
});

test('from nothing it is the first there is, and one that is hidden is not gone to', () => {
  const { root, at } = screen({ a: [0, 0, 50, 20], b: [0, 30, 50, 20], c: [0, 60, 50, 20] });
  expect(uiFocusToward(root, null, 'down')).toBe(at('a'));
  at('b').hidden = true;
  expect(uiFocusToward(root, at('a'), 'down')).toBe(at('c'));
});

test('A HELD STICK IS ONE STEP, and after a while one after another', () => {
  const steering = new UiSteering();
  const steps = (seconds: number, x: number, y: number): (UiDirection | null)[] =>
    Array.from({ length: Math.round(seconds * 60) }, () => steering.step(1 / 60, x, y)).filter(
      (one) => one !== null,
    );
  expect(steps(0.3, 0, 1)).toEqual(['down']);
  expect(steps(0.1, 0, 0)).toEqual([]);
  expect(steps(1, 0.1, -0.9)).toHaveLength(1 + Math.floor((1 - 0.42) / 0.11) + 1);
  expect(steps(0.1, 0.9, -0.2)).toEqual(['right']);
  /* On the edge it holds on, and does not tap. */
  expect(steps(0.05, 0.4, 0)).toEqual([]);
  expect(steps(0.05, 0.52, 0)).toEqual([]);
});
