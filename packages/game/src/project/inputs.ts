/**
 * The inputs a project has, and the ones its parts ask for that nobody wrote down.
 *
 * Somebody who puts two fighters in a scene has asked for four buttons without saying so. Those have usual keys, the same
 * in every game, and a game that names them itself has its own. A second player's are the first one's with `-2` after
 * them, on the other half of the keyboard and on the second pad, and a key one of those takes is taken from the first.
 */
import { defaultInput } from './create.ts';
import { actionsUsed } from './references.ts';
import type { InputAction, ProjectData } from './types.ts';

const button = (label: string, keys: string[], buttons: string[], pad?: number): InputAction => ({
  kind: 'button',
  keys,
  buttons,
  touch: 'button',
  label,
  ...(pad === undefined ? {} : { pad }),
});

/** What an input is where the game says nothing of it. */
export const USUAL_INPUTS: Readonly<Record<string, InputAction>> = {
  ...defaultInput(),
  'left-punch': button('Left punch', ['KeyU'], ['faceLeft']),
  'right-punch': button('Right punch', ['KeyI'], ['faceUp']),
  'left-kick': button('Left kick', ['KeyJ'], ['faceDown']),
  'right-kick': button('Right kick', ['KeyK'], ['faceRight']),
  'move-2': {
    kind: 'stick',
    stick: 'left',
    pad: 1,
    up: ['ArrowUp'],
    down: ['ArrowDown'],
    left: ['ArrowLeft'],
    right: ['ArrowRight'],
    touch: 'none',
    label: 'Second player moves',
  },
  'left-punch-2': { ...button('Second left punch', ['Numpad4'], ['faceLeft'], 1), touch: 'none' },
  'right-punch-2': { ...button('Second right punch', ['Numpad5'], ['faceUp'], 1), touch: 'none' },
  'left-kick-2': { ...button('Second left kick', ['Numpad1'], ['faceDown'], 1), touch: 'none' },
  'right-kick-2': { ...button('Second right kick', ['Numpad2'], ['faceRight'], 1), touch: 'none' },
};

const PARTS = ['keys', 'up', 'down', 'left', 'right'] as const;

/** Every input a project has, with the usual ones for whatever its parts ask for and it does not name. */
export function inputsOf(project: ProjectData): Record<string, InputAction> {
  const all: Record<string, InputAction> = { ...project.game.input };
  for (const name of actionsUsed(project)) {
    const usual = USUAL_INPUTS[name];
    if (all[name] === undefined && usual !== undefined) all[name] = usual;
  }
  const taken = new Set<string>();
  for (const [name, one] of Object.entries(all))
    if (name.endsWith('-2'))
      for (const part of PARTS) for (const key of one[part] ?? []) taken.add(key);
  if (taken.size === 0) return all;
  for (const [name, one] of Object.entries(all)) {
    if (name.endsWith('-2')) continue;
    const left = { ...one };
    for (const part of PARTS)
      if (left[part] !== undefined) left[part] = left[part].filter((key) => !taken.has(key));
    all[name] = left;
  }
  return all;
}

/** A key as it is written on a keyboard, and a button of the mouse as somebody would say it. */
export function keyName(code: string | undefined): string {
  if (code === undefined) return '';
  const known: Record<string, string> = {
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Space: 'Space',
    ShiftLeft: 'Shift',
    Mouse0: 'Click',
    Mouse1: 'Wheel',
    Mouse2: 'Right click',
    Enter: 'Enter',
    Escape: 'Esc',
  };
  return known[code] ?? code.replace(/^(Key|Digit)/, '');
}
