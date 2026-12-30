import { expect, test } from 'vitest';
import { ActionMap } from './actionMap';
import type { GamepadFamily } from './gamepadIdentity';
import type { InputSource } from './input';
import { keyName } from './keyNames';
import { PromptFinder } from './prompts';

const ACTIONS = {
  jump: { keys: ['Space'], buttons: ['faceDown'] },
  fire: { mouseButtons: ['left'], buttons: ['r2'] },
  map: { keys: ['KeyM'] },
  move: { stick: 'left', up: ['KeyW', 'ArrowUp'], down: 'KeyS', left: 'KeyA', right: 'KeyD' },
  nothing: {},
} as const;
function hands(options: ConstructorParameters<typeof PromptFinder>[2] = {}) {
  const held = {
    lastDevice: 'keyboard' as InputSource['lastDevice'],
    lastPad: null as { identity: { family: GamepadFamily } } | null,
  };
  const actions = new ActionMap({ pad: () => null } as unknown as InputSource, ACTIONS as never);
  return { held, actions, finder: new PromptFinder(actions, held as never, options) };
}

test('IT IS THE KEY UNTIL A PAD IS IN SOMEBODY’S HANDS, and then its button by the name that pad has for it', () => {
  const { held, finder } = hands();
  expect(finder.of('jump')).toEqual({ kind: 'key', code: 'Space', label: 'Space' });
  expect(finder.of('fire')).toEqual({ kind: 'mouse', button: 'left' });
  expect(finder.of('move')).toEqual({ kind: 'keys', labels: ['W', 'A', 'S', 'D'] });
  held.lastDevice = 'gamepad';
  held.lastPad = { identity: { family: 'playstation' } };
  expect(finder.of('jump')).toMatchObject({
    kind: 'pad',
    label: 'Cross',
    glyph: 'playstation.cross',
  });
  expect(finder.of('move')).toEqual({ kind: 'stick', family: 'playstation', stick: 'left' });
  held.lastPad = { identity: { family: 'nintendo' } };
  expect(finder.of('jump')).toMatchObject({ label: 'B' });
  /* What the pad has nothing for is what the other hand has. */
  expect(finder.of('map')).toMatchObject({ kind: 'key', label: 'M' });
  expect(finder.of('nothing')).toBeNull();
  held.lastDevice = 'touch';
  expect(finder.of('jump')).toEqual({ kind: 'touch', label: '' });
});

test('IT IS THE KEY THE PLAYER CHOSE, from the moment they chose it', () => {
  const { actions, finder } = hands();
  const before = finder.of('jump');
  expect(finder.of('jump')).toBe(before);
  actions.rebind('map', { device: 'keyboard', code: 'Space' });
  actions.rebind('jump', { device: 'keyboard', code: 'KeyJ' });
  /* The key it lost went first, and its button is what is left until it had another. */
  expect(finder.of('jump')).toEqual({ kind: 'key', code: 'KeyJ', label: 'J' });
  actions.resetToDefaults();
  expect(finder.of('jump')).toEqual(before);
});

test('it is what is printed on this keyboard', () => {
  const french = new Map([
    ['KeyW', 'z'],
    ['KeyA', 'q'],
    ['Digit1', '&'],
  ]);
  const { finder } = hands({ layout: french });
  expect(finder.of('move')).toMatchObject({ labels: ['Z', 'Q', 'S', 'D'] });
  finder.relabel(null);
  expect(finder.of('move')).toMatchObject({ labels: ['W', 'A', 'S', 'D'] });
  expect([
    keyName('Digit1', french),
    keyName('ArrowUp'),
    keyName('Numpad4'),
    keyName('ShiftLeft'),
    keyName('F5'),
  ]).toEqual(['&', '↑', 'Num 4', 'Shift', 'F5']);
});
