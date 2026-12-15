/**
 * The menu under the right button, everywhere on the page.
 *
 * An element is given its menu where it is made. A press asks the nearest one that has any, walking outward, so a row
 * answers for itself and the empty space below it for the panel. Words and text fields have the menu of words. What it
 * gives up is the browser's own, with its spelling: that one still opens with Shift held.
 */
import { openMenu, tell } from './popover.ts';
import type { MenuEntry, MenuItem, PlaceAt } from './popover.ts';
import { keysSaid } from '../commands.ts';

interface Given {
  readonly entries: (event: MouseEvent) => readonly MenuEntry[];
  /** What is round it has its say too, below a line. */
  readonly joins: boolean;
}

const given = new WeakMap<Element, Given>();

/** Give an element its menu. Nothing in it means the press was for what is round it. */
export function giveMenu<T extends Element>(
  element: T,
  entries: Given['entries'],
  joins = false,
): T {
  given.set(element, { entries, joins });
  return element;
}

/** Everything the elements from here outward have to say: the nearest, and the ones it joins. */
export function menuFrom(from: Element | null, event: MouseEvent): MenuEntry[] {
  const all: MenuEntry[] = [];
  for (let at = from; at !== null; at = at.parentElement) {
    const one = given.get(at);
    const entries = one?.entries(event) ?? [];
    if (one === undefined || entries.length === 0) continue;
    if (all.length > 0) all.push('line');
    all.push(...entries);
    if (!one.joins) break;
  }
  return all;
}

type Field = HTMLInputElement | HTMLTextAreaElement;

export const fieldOf = (target: EventTarget | null): Field | null =>
  target instanceof HTMLTextAreaElement ||
  (target instanceof HTMLInputElement &&
    !['checkbox', 'radio', 'range', 'color', 'button', 'file'].includes(target.type))
    ? target
    : null;

const copyWords = (words: string): void =>
  void navigator.clipboard
    .writeText(words)
    .catch(() => tell(`This browser did not let it be copied. Press ${keysSaid('Mod C')}.`, 'bad'));

/** Copy some words, from a menu. */
export const copyEntry = (label: string, words: () => string): MenuItem => ({
  label,
  icon: 'copy',
  act: () => copyWords(words()),
});

/** What can be done with the words in a field. */
function fieldMenu(field: Field): MenuEntry[] {
  /* A field for numbers does not say what is selected in it, and it is all of it or nothing there. */
  const from = field.selectionStart;
  const to = field.selectionEnd;
  const chosen = from === null || to === null ? field.value : field.value.slice(from, to);
  const still = field.readOnly || field.disabled;
  const again = (): void => {
    field.focus();
    if (from !== null && to !== null) field.setSelectionRange(from, to);
    else field.select();
  };
  /* Through the browser's own hands, so that its undo in the field knows of it. */
  const write = (words: string): void => {
    again();
    const done =
      words === ''
        ? document.execCommand('delete')
        : document.execCommand('insertText', false, words);
    if (done) return;
    field.value =
      from === null || to === null
        ? words
        : field.value.slice(0, from) + words + field.value.slice(to);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  };
  return [
    {
      label: 'Cut',
      icon: 'cut',
      keys: keysSaid('Mod X'),
      disabled: still || chosen === '',
      act: () => (copyWords(chosen), write('')),
    },
    {
      label: 'Copy',
      icon: 'copy',
      keys: keysSaid('Mod C'),
      disabled: chosen === '',
      act: () => copyWords(chosen),
    },
    {
      label: 'Paste',
      icon: 'paste',
      keys: keysSaid('Mod V'),
      disabled: still,
      act: () => void pasteWords(write),
    },
    'line',
    {
      label: 'Select all',
      icon: 'select',
      keys: keysSaid('Mod A'),
      disabled: field.value === '',
      act: () => (field.focus(), field.select()),
    },
  ];
}

/** Read what was copied. Where the browser keeps it to itself, the keys still work and that is said. */
export async function pasteWords(write: (words: string) => void): Promise<void> {
  try {
    write(await navigator.clipboard.readText());
  } catch {
    tell(`This browser keeps what was copied to itself. Press ${keysSaid('Mod V')}.`);
  }
}

function selectedWords(target: Element): string {
  const chosen = getSelection();
  if (chosen === null || chosen.isCollapsed || !chosen.containsNode(target, true)) return '';
  return chosen.toString();
}

const linkMenu = (link: HTMLAnchorElement): MenuEntry[] => [
  {
    label: 'Open in a new tab',
    icon: 'external',
    act: () => void open(link.href, '_blank', 'noopener'),
  },
  copyEntry('Copy the address', () => link.href),
];

/** Where the menu goes: under the pointer, or under what has the focus where a key asked for it. */
function placeOf(event: MouseEvent, target: Element): PlaceAt {
  const box = target.getBoundingClientRect();
  const inside =
    event.clientX >= box.left - 1 &&
    event.clientX <= box.right + 1 &&
    event.clientY >= box.top - 1 &&
    event.clientY <= box.bottom + 1;
  return event.button === 2 || inside
    ? { x: event.clientX, y: event.clientY }
    : { x: box.left, y: box.bottom + 4 };
}

/** Answer every right press on the page. `rest` is for where nothing nearer has a menu. */
export function listenForMenus(rest: () => readonly MenuEntry[]): () => void {
  const pressed = (event: MouseEvent): void => {
    if (event.defaultPrevented || event.shiftKey) return;
    event.preventDefault();
    const target = event.target instanceof Element ? event.target : null;
    if (target === null || target.closest('.menu') !== null) return;
    const field = fieldOf(target);
    const words = field === null ? selectedWords(target) : '';
    const link = target.closest<HTMLAnchorElement>('a[href]');
    const nearest =
      field !== null ? fieldMenu(field) : link !== null ? linkMenu(link) : menuFrom(target, event);
    /* A window over the page is about one thing, and what the page can do is not it. */
    const entries =
      nearest.length > 0 ? nearest : target.closest('dialog, .pop') === null ? [...rest()] : [];
    if (words !== '') {
      if (entries.length > 0) entries.unshift('line');
      entries.unshift(copyEntry('Copy these words', () => words));
    }
    if (entries.length > 0) openMenu(placeOf(event, target), entries);
  };
  document.addEventListener('contextmenu', pressed);
  return () => document.removeEventListener('contextmenu', pressed);
}
