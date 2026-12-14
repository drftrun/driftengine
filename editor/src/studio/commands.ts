/**
 * Everything the studio can do, once: a name, a key and an act.
 *
 * The shortcuts, the palette and the list of shortcuts are all read from here, so a key that is written down is one
 * that works.
 */
import { openAt } from './ui/popover.ts';
import { fill, h } from './ui/dom.ts';
import { icon } from './ui/icons.ts';
import type { IconName } from './ui/icons.ts';

export interface Command {
  readonly name: string;
  readonly icon?: IconName;
  /** `Mod` is Ctrl, or Command on a Mac. `Mod Shift Z`, `F`, `Delete`. */
  readonly keys?: string;
  /** Another key for the same thing, which works and is not written down. */
  readonly also?: string;
  /** A key that works only when no words are being typed and the game is not being played. */
  readonly plain?: boolean;
  readonly act: () => void;
}

const MAC = typeof navigator !== 'undefined' && /Mac|iP/.test(navigator.platform);

export const keysSaid = (keys: string): string =>
  keys
    .split(' ')
    .map((key) =>
      key === 'Mod'
        ? MAC
          ? '⌘'
          : 'Ctrl'
        : key === 'Shift' && MAC
          ? '⇧'
          : key === 'Delete'
            ? 'Del'
            : key,
    )
    .join(MAC ? '' : ' ');

function matches(keys: string, event: KeyboardEvent): boolean {
  const parts = keys.split(' ');
  const key = parts.at(-1) as string;
  const mod = MAC ? event.metaKey : event.ctrlKey;
  if (
    mod !== parts.includes('Mod') ||
    event.shiftKey !== parts.includes('Shift') ||
    event.altKey !== parts.includes('Alt')
  )
    return false;
  return key.length === 1
    ? event.key.toLowerCase() === key.toLowerCase() ||
        (/[A-Z]/.test(key) && event.code === `Key${key}`)
    : event.key === key || event.code === key;
}

/** Whether somebody is writing words, which no shortcut may take from them. */
export function writing(target: EventTarget | null): boolean {
  const element = target instanceof HTMLElement ? target : null;
  if (element === null) return false;
  if (element.isContentEditable || element.tagName === 'TEXTAREA' || element.tagName === 'SELECT')
    return true;
  return (
    element instanceof HTMLInputElement &&
    !['checkbox', 'range', 'color', 'button'].includes(element.type)
  );
}

export function listenForKeys(
  commands: () => readonly Command[],
  playing: () => boolean,
): () => void {
  const pressed = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || document.querySelector('dialog[open]') !== null) return;
    const busy = writing(event.target) || playing();
    for (const one of commands()) {
      const fits = [one.keys, one.also].some((keys) => keys !== undefined && matches(keys, event));
      if (!fits || (busy && one.plain === true)) continue;
      /* A field undoes its own typing, and so does the code editor. */
      if (writing(event.target) && /^Mod (Shift )?[ZYACVXD]$/.test(one.keys ?? '')) return;
      event.preventDefault();
      one.act();
      return;
    }
  };
  window.addEventListener('keydown', pressed);
  return () => window.removeEventListener('keydown', pressed);
}

/** Type a few letters of anything. */
export function openPalette(commands: readonly Command[]): void {
  const list = h('div', { class: 'menu-list', role: 'listbox' });
  const field = h('input', {
    class: 'palette-field',
    attrs: {
      type: 'text',
      placeholder: 'Do something, or go to something',
      'aria-label': 'Find a command',
    },
  });
  const pop = openAt(
    {
      x: Math.max(8, innerWidth / 2 - 270),
      y: Math.min(120, innerHeight * 0.14),
      width: Math.min(540, innerWidth - 16),
    },
    'palette',
    [field, list],
  );
  let at = 0;
  let shown: readonly Command[] = [];
  const draw = (): void => {
    const words = field.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    shown = commands
      .filter((one) => words.every((word) => one.name.toLowerCase().includes(word)))
      .slice(0, 60);
    at = Math.max(0, Math.min(shown.length - 1, at));
    fill(
      list,
      shown.map((one, i) =>
        h(
          'button',
          {
            class: `menu-item${i === at ? ' is-at' : ''}`,
            role: 'option',
            tabindex: -1,
            attrs: { 'aria-selected': String(i === at) },
            on: { click: () => (pop.close(), one.act()) },
          },
          icon(one.icon ?? 'right', 15),
          h('span', { class: 'menu-label' }, one.name),
          one.keys === undefined ? null : h('kbd', null, keysSaid(one.keys)),
        ),
      ),
      shown.length === 0 ? h('p', { class: 'empty is-lead' }, 'Nothing is called that.') : null,
    );
    list.querySelector('.is-at')?.scrollIntoView({ block: 'nearest' });
  };
  field.addEventListener('input', () => ((at = 0), draw()));
  field.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') at = Math.min(shown.length - 1, at + 1);
    else if (event.key === 'ArrowUp') at = Math.max(0, at - 1);
    else if (event.key === 'Enter') {
      const one = shown[at];
      pop.close();
      one?.act();
      return;
    } else return;
    event.preventDefault();
    draw();
  });
  draw();
  field.focus();
}
