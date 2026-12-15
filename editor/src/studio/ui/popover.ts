/**
 * What opens over the page and closes by itself: menus, pickers, notes and questions.
 *
 * In the browser's own top layer, so nothing that scrolls can cut one off, and closed by Escape or a press anywhere
 * else without a line of code here saying so.
 */
import { fill, h } from './dom.ts';
import type { Child } from './dom.ts';
import { icon } from './icons.ts';
import type { IconName } from './icons.ts';

export interface MenuItem {
  readonly label: string;
  readonly icon?: IconName;
  /** What a person would press instead. Shown, not bound. */
  readonly keys?: string;
  readonly hint?: string;
  readonly danger?: boolean;
  readonly disabled?: boolean;
  readonly checked?: boolean;
  readonly act: () => void;
}

/** A menu's list: items, a name over the ones that follow, or a line between. */
export type MenuEntry = MenuItem | { readonly heading: string } | 'line';

export interface PlaceAt {
  readonly x: number;
  readonly y: number;
  /** Open upward from here instead of down. */
  readonly above?: boolean;
  readonly width?: number;
}

export interface Popover {
  readonly element: HTMLElement;
  close(): void;
}

function place(element: HTMLElement, at: PlaceAt): void {
  const box = element.getBoundingClientRect();
  const x = Math.max(6, Math.min(at.x, innerWidth - box.width - 6));
  const below = at.y + box.height <= innerHeight - 6;
  const y =
    at.above === true
      ? Math.max(6, at.y - box.height)
      : below
        ? at.y
        : Math.max(6, innerHeight - box.height - 6);
  element.style.left = `${x}px`;
  element.style.top = `${y}px`;
}

/** Open anything at a place. `closed` is told once, however it closes. */
export function openAt(at: PlaceAt, name: string, children: Child, closed?: () => void): Popover {
  const element = h('div', { class: `pop ${name}`, attrs: { popover: 'auto' } }, children);
  if (at.width !== undefined) element.style.minWidth = `${at.width}px`;
  document.body.append(element);
  element.addEventListener('toggle', (event) => {
    if ((event as ToggleEvent).newState !== 'closed') return;
    element.remove();
    closed?.();
  });
  element.showPopover();
  place(element, at);
  return { element, close: () => element.isConnected && element.hidePopover() };
}

export const under = (element: Element): PlaceAt => {
  const box = element.getBoundingClientRect();
  return { x: box.left, y: box.bottom + 4, width: box.width };
};

export function openMenu(
  at: PlaceAt,
  entries: readonly MenuEntry[],
  search = entries.length > 14,
): Popover {
  const list = h('div', { class: 'menu-list', role: 'menu' });
  const items = (): HTMLElement[] => [
    ...list.querySelectorAll<HTMLElement>('[role^=menuitem]:not([disabled])'),
  ];
  const draw = (asked: string): void => {
    const words = asked.trim().toLowerCase();
    const shown = entries.filter(
      (one) =>
        words === '' ||
        (one !== 'line' &&
          'label' in one &&
          `${one.label} ${one.hint ?? ''}`.toLowerCase().includes(words)),
    );
    fill(
      list,
      shown.length === 0
        ? h('p', { class: 'empty' }, `Nothing is called “${asked.trim()}”.`)
        : null,
      shown.map((one) => {
        if (one === 'line') return h('hr', null);
        if ('heading' in one) return h('div', { class: 'menu-heading' }, one.heading);
        return h(
          'button',
          {
            class: `menu-item${one.danger === true ? ' is-danger' : ''}`,
            role: one.checked === undefined ? 'menuitem' : 'menuitemcheckbox',
            tabindex: -1,
            disabled: one.disabled === true,
            attrs: { 'aria-checked': one.checked === undefined ? undefined : String(one.checked) },
            on: {
              click: () => {
                open.close();
                one.act();
              },
            },
          },
          one.icon === undefined
            ? one.checked === undefined
              ? null
              : h('span', { class: 'menu-mark' }, one.checked ? icon('check', 14) : null)
            : icon(one.icon, 15),
          h(
            'span',
            { class: 'menu-label' },
            one.label,
            one.hint === undefined ? null : h('small', null, one.hint),
          ),
          one.keys === undefined ? null : h('kbd', null, one.keys),
        );
      }),
    );
  };
  const field = search
    ? h('input', {
        class: 'menu-search',
        attrs: { type: 'search', placeholder: 'Find', 'aria-label': 'Find in this menu' },
        on: { input: (event) => draw((event.target as HTMLInputElement).value) },
      })
    : null;
  const open = openAt(at, 'menu', [field, list]);
  draw('');
  place(open.element, at);
  (field ?? items()[0])?.focus();
  open.element.addEventListener('keydown', (event) => {
    const all = items();
    const now = all.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown') all[(now + 1) % all.length]?.focus();
    else if (event.key === 'ArrowUp') all[(now - 1 + all.length) % all.length]?.focus();
    else if (event.key === 'Enter' && document.activeElement === field) all[0]?.click();
    else return;
    event.preventDefault();
  });
  return open;
}

/** A window of its own, for a task that needs the whole of somebody's attention. */
export function openDialog(
  title: string,
  body: Child,
  options: { readonly wide?: boolean; readonly actions?: Child; readonly closed?: () => void } = {},
): Popover {
  const dialog = h(
    'dialog',
    { class: `dialog${options.wide === true ? ' is-wide' : ''}`, attrs: { 'aria-label': title } },
    h(
      'header',
      null,
      h('h2', null, title),
      h(
        'button',
        { class: 'tool', title: 'Close', on: { click: () => dialog.close() } },
        icon('close'),
      ),
    ),
    h('div', { class: 'dialog-body' }, body),
    options.actions === undefined ? null : h('footer', null, options.actions),
  );
  dialog.addEventListener('close', () => {
    dialog.remove();
    /*
     * The press of Enter that closed it is not over: what had the focus before it opened has it back, and a button there
     * would take the rest of that press as a press of its own and open the same window again.
     */
    window.addEventListener('keypress', swallowEnter, true);
    setTimeout(() => window.removeEventListener('keypress', swallowEnter, true), 0);
    options.closed?.();
  });
  dialog.addEventListener('pointerdown', (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.body.append(dialog);
  dialog.showModal();
  return { element: dialog, close: () => dialog.close() };
}

/** Ask before something that cannot be taken back, or that costs somebody money. */
export function confirmFirst(
  title: string,
  text: string,
  action: string,
  tone = 'is-danger',
): Promise<boolean> {
  return new Promise((resolve) => {
    let answer = false;
    const open = openDialog(title, h('p', null, text), {
      closed: () => resolve(answer),
      actions: [
        h('button', { class: 'button', on: { click: () => open.close() } }, 'Cancel'),
        h(
          'button',
          { class: `button ${tone}`, on: { click: () => ((answer = true), open.close()) } },
          action,
        ),
      ],
    });
  });
}

/** Ask which of some ways to go. Null where none was chosen. */
export function chooseOne<T extends string>(
  title: string,
  text: string,
  ways: readonly { readonly id: T; readonly label: string; readonly danger?: boolean }[],
): Promise<T | null> {
  return new Promise((resolve) => {
    let answer: T | null = null;
    const open = openDialog(title, h('p', null, text), {
      closed: () => resolve(answer),
      actions: [
        h('button', { class: 'button', on: { click: () => open.close() } }, 'Cancel'),
        ...ways.map((one) =>
          h(
            'button',
            {
              class: `button${one.danger === true ? ' is-danger' : ''}`,
              on: { click: () => ((answer = one.id), open.close()) },
            },
            one.label,
          ),
        ),
      ],
    });
  });
}

/** Ask for a name. Null where nothing was given. */
/** The rest of a press of Enter, kept from whatever has the focus now. */
const swallowEnter = (event: KeyboardEvent): void => {
  if (event.key === 'Enter') event.preventDefault();
};

export function askName(
  title: string,
  label: string,
  value: string,
  action = 'Create',
): Promise<string | null> {
  return new Promise((resolve) => {
    let answer: string | null = null;
    const field = h('input', {
      class: 'field',
      attrs: { value, 'aria-label': label, maxlength: 80 },
    });
    const done = (): void => {
      answer = field.value.trim() === '' ? null : field.value.trim();
      open.close();
    };
    field.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      done();
    });
    const open = openDialog(title, h('label', { class: 'stack' }, h('span', null, label), field), {
      closed: () => resolve(answer),
      actions: [
        h('button', { class: 'button', on: { click: () => open.close() } }, 'Cancel'),
        h('button', { class: 'button is-main', on: { click: done } }, action),
      ],
    });
    field.focus();
    field.select();
  });
}

let shelf: HTMLElement | null = null;

/** A short note in the corner, for what was done where nobody was looking. */
export function tell(
  text: string,
  kind: 'plain' | 'good' | 'bad' = 'plain',
  action?: { readonly label: string; readonly act: () => void },
): void {
  shelf ??= h('div', { class: 'notes', role: 'status' });
  if (!shelf.isConnected) document.body.append(shelf);
  const note = h(
    'div',
    { class: `note is-${kind}` },
    kind === 'plain' ? null : icon(kind === 'good' ? 'done' : 'warning'),
    h('span', null, text),
    action === undefined
      ? null
      : h(
          'button',
          { class: 'link', on: { click: () => (note.remove(), action.act()) } },
          action.label,
        ),
  );
  shelf.append(note);
  setTimeout(() => note.remove(), kind === 'bad' ? 9000 : 4500);
}
