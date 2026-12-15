import { describe, expect, it } from 'vitest';
import { commandFor, entryOf, menuOf } from './commands.ts';
import type { Command, Landed, Press } from './commands.ts';

const act = (): void => undefined;
const ALL: readonly Command[] = [
  { name: 'Play or stop', keys: 'Mod P', also: 'F5', inGame: true, act },
  { name: 'Save now', keys: 'Mod S', anywhere: true, act },
  { name: 'Undo', keys: 'Mod Z', anywhere: true, menu: 'edit', act },
  { name: 'Redo', keys: 'Mod Shift Z', also: 'Mod Y', anywhere: true, menu: 'edit', act },
  { name: 'Copy', keys: 'Mod C', plain: true, menu: 'edit', line: true, act },
  { name: 'Duplicate', keys: 'Mod D', plain: true, act },
  { name: 'Move tool', keys: 'W', plain: true, menu: 'view', can: () => false, act },
  { name: 'Delete', keys: 'Delete', also: 'Backspace', plain: true, act },
  { name: 'Keys', keys: '?', plain: true, act },
];
const NOWHERE: Landed = {
  writing: false,
  unsaid: false,
  list: false,
  playing: false,
  game: false,
  covered: false,
};

/** `ctrl+shift+z`, the way a keyboard says it. */
function press(said: string): Press {
  const parts = said.split('+');
  const key = parts.at(-1) as string;
  const shift = parts.includes('shift');
  return {
    key: key.length === 1 && shift ? key.toUpperCase() : key,
    code: /^[a-z]$/.test(key) ? `Key${key.toUpperCase()}` : key,
    ctrlKey: parts.includes('ctrl'),
    metaKey: parts.includes('cmd'),
    shiftKey: shift,
    altKey: parts.includes('alt'),
  };
}

const of = (said: string, at: Partial<Landed> = {}, mac = false): string | null => {
  const one = commandFor(ALL, press(said), { ...NOWHERE, ...at }, mac);
  return one === null || one === 'kept' ? one : one.name;
};

describe('keys', () => {
  it('SAVING AND UNDOING WORK WHEREVER SOMEBODY IS, a window over the page and a field among them', () => {
    expect(of('ctrl+s')).toBe('Save now');
    expect(of('ctrl+s', { covered: true })).toBe('Save now');
    expect(of('ctrl+s', { writing: true, unsaid: true })).toBe('Save now');
    expect(of('ctrl+z', { covered: true })).toBe('Undo');
    expect(of('ctrl+shift+z')).toBe('Redo');
    expect(of('ctrl+y')).toBe('Redo');
    expect(of('cmd+z', {}, true)).toBe('Undo');
    expect(of('ctrl+z', {}, true)).toBeNull();
  });

  it('A FIELD UNDOES WHAT IS BEING TYPED IN IT, and once that was taken the change is what is undone', () => {
    expect(of('ctrl+z', { writing: true, unsaid: true })).toBeNull();
    expect(of('ctrl+z', { writing: true, unsaid: false })).toBe('Undo');
  });

  it('cut, copy, paste and select all are of words where words are', () => {
    expect(of('ctrl+c', { writing: true })).toBeNull();
    expect(of('ctrl+c')).toBe('Copy');
  });

  it('THE BROWSER NEVER ANSWERS WITH A WINDOW OF ITS OWN: its keys for the page are kept from it', () => {
    expect(of('ctrl+d', { writing: true })).toBe('kept');
    expect(of('ctrl+d', { covered: true })).toBe('kept');
    expect(of('ctrl+o')).toBe('kept');
    expect(of('ctrl+u')).toBe('kept');
    const home = commandFor([], press('ctrl+s'), NOWHERE, false);
    expect(home).toBe('kept');
    /* The rest of its keys are its own: another tab, reload, the address. */
    for (const key of ['ctrl+t', 'ctrl+r', 'ctrl+l', 'F12']) expect(of(key)).toBeNull();
  });

  it('a letter is a letter in words, in a window, in a list and in the game', () => {
    expect(of('w')).toBe('Move tool');
    for (const at of ['writing', 'covered', 'list', 'game', 'playing'] as const)
      expect(of('w', { [at]: true }), at).toBeNull();
    expect(of('Backspace', { writing: true })).toBeNull();
    expect(of('Backspace')).toBe('Delete');
  });

  it('A GAME BEING PLAYED HAS EVERY KEY BUT THE ONE THAT ENDS IT, and crouching while going back saves nothing', () => {
    expect(of('ctrl+p', { playing: true, game: true })).toBe('Play or stop');
    expect(of('F5', { playing: true, game: true })).toBe('Play or stop');
    expect(of('ctrl+s', { playing: true, game: true })).toBe('kept');
    expect(of('ctrl+z', { playing: true, game: true })).toBe('kept');
    expect(of('ctrl+s', { playing: true })).toBe('Save now');
  });

  it('a question mark is one whatever else is held to write it', () => {
    expect(commandFor(ALL, { ...press('?'), shiftKey: true }, NOWHERE, false)).toMatchObject({
      name: 'Keys',
    });
  });

  it('a menu has the commands that say they are in it, in order, with their keys', () => {
    expect(
      menuOf(ALL, 'edit').map((one) => (one === 'line' ? one : 'label' in one && one.label)),
    ).toEqual(['Undo', 'Redo', 'line', 'Copy']);
    expect(entryOf(ALL[0] as Command).keys).toBe('Ctrl P');
    expect(menuOf(ALL, 'view')).toMatchObject([{ label: 'Move tool', disabled: true }]);
  });
});
