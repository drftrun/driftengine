/**
 * Everything the studio can do, once: a name, a key and an act.
 *
 * The shortcuts, the palette and the list of shortcuts are all read from here, so a key that is written down is one
 * that works.
 */
import { openAt } from './ui/popover.ts';
import type { MenuEntry, MenuItem } from './ui/popover.ts';
import { fill, h } from './ui/dom.ts';
import { icon } from './ui/icons.ts';
import type { IconName } from './ui/icons.ts';

/** The menus along the top that a command can be found in. */
export type MenuName = 'edit' | 'view' | 'help';

export interface Command {
  readonly name: string;
  readonly icon?: IconName;
  /** `Mod` is Ctrl, or Command on a Mac. `Mod Shift Z`, `F`, `Delete`. */
  readonly keys?: string;
  /** Another key for the same thing, which works and is not written down. */
  readonly also?: string;
  /** A key that works only when no words are being typed and the game is not being played. */
  readonly plain?: boolean;
  /** A key that works with a window open over the page too. */
  readonly anywhere?: boolean;
  /** A key that is the studio's while the game has all the others: the one that ends it. */
  readonly inGame?: boolean;
  /** Which menu it is in, and whether a line goes over it there. */
  readonly menu?: MenuName;
  readonly line?: boolean;
  /** Whether there is anything for it to do now, where that can be no. */
  readonly can?: () => boolean;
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

/** What of a key press is read here. */
export type Press = Pick<
  KeyboardEvent,
  'key' | 'code' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'
>;

function matches(keys: string, event: Press, mac: boolean): boolean {
  const parts = keys.split(' ');
  const key = parts.at(-1) as string;
  const mod = mac ? event.metaKey : event.ctrlKey;
  /* A question mark is Shift and another key on most keyboards, and it is the mark that was meant. */
  const shift = /^[^A-Za-z0-9 ]$/.test(key) ? event.shiftKey : parts.includes('Shift');
  if (
    mod !== parts.includes('Mod') ||
    event.shiftKey !== shift ||
    event.altKey !== parts.includes('Alt')
  )
    return false;
  return key.length === 1
    ? event.key.toLowerCase() === key.toLowerCase() ||
        (/[A-Z]/.test(key) && event.code === `Key${key}`)
    : event.key === key || event.code === key;
}

/** Where a press landed, which decides whose it is. */
export interface Landed {
  /** In words: a text field, or the code. */
  readonly writing: boolean;
  /** In words that were typed and not taken yet, whose undoing is the field's own. */
  readonly unsaid: boolean;
  /** In a list to choose from, which jumps to letters and to nothing else. */
  readonly list: boolean;
  readonly playing: boolean;
  /** In the game itself while it is played. */
  readonly game: boolean;
  /** With a window or a menu open over the page. */
  readonly covered: boolean;
}

/** Cut, copy, paste and select all: of words, wherever words are. */
const WORDS = /^Mod [XCVA]$/;
const UNDOING = /^Mod (Shift )?[ZY]$/;
/** What a browser would do with the page: keep it as a file, print it, open another, mark it, show its source. */
const BROWSERS = ['Mod S', 'Mod Shift S', 'Mod O', 'Mod P', 'Mod G', 'Mod D', 'Mod U'];

/**
 * What a press is for: a command, nothing at all, or somebody else's.
 *
 * `kept` is the one that matters most: a press that has no meaning where it landed and that the browser would answer
 * with a window of its own. Saving the page as a file is never what anybody here meant.
 */
export function commandFor(
  commands: readonly Command[],
  press: Press,
  at: Landed,
  mac = MAC,
): Command | 'kept' | null {
  const hits = (keys: string | undefined): keys is string =>
    keys !== undefined && matches(keys, press, mac);
  const one = commands.find((each) => hits(each.keys) || hits(each.also));
  const browsers = BROWSERS.some((keys) => matches(keys, press, mac));
  const nothing = browsers || (one !== undefined && (mac ? press.metaKey : press.ctrlKey));
  if (one === undefined) return browsers ? 'kept' : null;
  const keys = hits(one.keys) ? one.keys : (one.also as string);
  if (at.writing && WORDS.test(keys)) return null;
  if (at.writing && UNDOING.test(keys) && at.unsaid) return null;
  if (at.game && one.inGame !== true) return nothing ? 'kept' : null;
  if (at.covered && one.anywhere !== true) return nothing ? 'kept' : null;
  if (one.plain === true && (at.writing || at.playing)) return nothing ? 'kept' : null;
  /* A list keeps its letters and its arrows, and no more than those. */
  if (one.plain === true && at.list && !nothing) return null;
  return one;
}

const WRITTEN = 'input:not([type=checkbox],[type=radio],[type=range],[type=color],[type=button])';

/** Whether somebody is writing words, which no shortcut may take from them. */
export function writing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.matches(`textarea, ${WRITTEN}`))
  );
}

export function listenForKeys(
  commands: () => readonly Command[],
  playing: () => boolean,
): () => void {
  /* A field whose words were typed and not taken yet undoes its own typing. One that was taken has nothing left to
     undo in it, and somebody who presses the keys there means the change they just made. */
  let unsaid: EventTarget | null = null;
  const typed = (event: Event): void => void (unsaid = event.target);
  const taken = (event: Event): void => void (unsaid === event.target && (unsaid = null));
  const pressed = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing) return;
    const { target } = event;
    const element = target instanceof HTMLElement ? target : null;
    const one = commandFor(commands(), event, {
      writing: writing(target),
      unsaid: element?.isContentEditable === true || (unsaid !== null && unsaid === target),
      list: element?.tagName === 'SELECT',
      playing: playing(),
      game: playing() && (element === document.body || element?.tagName === 'CANVAS'),
      /* A menu or a picker as well: Escape closes it, and what is selected stays selected. */
      covered: document.querySelector('dialog[open], :popover-open') !== null,
    });
    if (one === null) return;
    event.preventDefault();
    if (one === 'kept' || one.can?.() === false) return;
    document.querySelector<HTMLElement>('.menu:popover-open')?.hidePopover();
    one.act();
  };
  const all = [
    ['keydown', pressed],
    ['input', typed],
    ['change', taken],
    ['focusout', taken],
  ] as const;
  for (const [name, act] of all) window.addEventListener(name, act as EventListener);
  return () => {
    for (const [name, act] of all) window.removeEventListener(name, act as EventListener);
  };
}

/** What a menu says of a command. */
export const entryOf = (one: Command): MenuItem => ({
  label: one.name,
  ...(one.icon === undefined ? {} : { icon: one.icon }),
  ...(one.keys === undefined ? {} : { keys: keysSaid(one.keys) }),
  ...(one.can?.() === false ? { disabled: true } : {}),
  act: one.act,
});

/** One of the menus along the top, out of the commands that say they are in it. */
export const menuOf = (commands: readonly Command[], menu: MenuName): MenuEntry[] =>
  commands
    .filter((one) => one.menu === menu)
    .flatMap((one, i): MenuEntry[] =>
      one.line === true && i > 0 ? ['line', entryOf(one)] : [entryOf(one)],
    );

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
      shown.length === 0
        ? h('p', { class: 'empty is-lead' }, `Nothing is called “${field.value.trim()}”.`)
        : null,
    );
    list.querySelector('.is-at')?.scrollIntoView({ block: 'nearest' });
  };
  field.addEventListener('input', () => ((at = 0), draw()));
  field.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') at = Math.min(shown.length - 1, at + 1);
    else if (event.key === 'ArrowUp') at = Math.max(0, at - 1);
    else if (event.key === 'Enter') {
      const one = shown[at];
      /* Kept from the button that has the focus once this is gone, which would take it as its own press. */
      event.preventDefault();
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
