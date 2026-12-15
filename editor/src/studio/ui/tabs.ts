/** A row of tabs over one body at a time, and the sashes between the parts of the window. */
import { fill, h, letGo, holdOn } from './dom.ts';
import type { Child } from './dom.ts';
import { giveMenu } from './context.ts';
import { icon } from './icons.ts';
import type { IconName } from './icons.ts';
import type { MenuEntry } from './popover.ts';

export interface Tab {
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
  readonly body: HTMLElement;
  /** Shown at the end of the row while this tab is the one in front. */
  readonly tools?: HTMLElement;
  readonly close?: () => void;
  readonly opened?: () => void;
  /** More for its menu under the right button, over what every tab of its row has. */
  readonly menu?: () => MenuEntry[];
}

export interface Tabs {
  readonly element: HTMLElement;
  readonly body: HTMLElement;
  readonly tabs: readonly Tab[];
  readonly current: string;
  show(id: string): void;
  set(tabs: readonly Tab[]): void;
  /** A small number beside a tab's name, or nothing. */
  count(id: string, n: number, bad?: boolean): void;
}

export function makeTabs(
  label: string,
  first: readonly Tab[],
  more: Child = null,
  changed?: (id: string) => void,
): Tabs {
  const row = h('div', { class: 'tabs', role: 'tablist', attrs: { 'aria-label': label } });
  const body = h('div', { class: 'panel-body', role: 'tabpanel' });
  let tabs = first;
  let current = first[0]?.id ?? '';
  const counts = new Map<string, { readonly n: number; readonly bad: boolean }>();
  /** What the right button offers on a tab: to close it and the others where they close, or to go to another. */
  const menuFor = (tab: Tab): MenuEntry[] => {
    const own = tab.menu?.() ?? [];
    const closing = tabs.filter((one) => one.close !== undefined);
    const others = closing.filter((one) => one.id !== tab.id);
    if (closing.length === 0)
      return [
        ...own,
        ...(own.length > 0 ? (['line'] as const) : []),
        ...tabs.map((one): MenuEntry => ({
          label: one.label,
          checked: one.id === current,
          act: () => show(one.id),
        })),
      ];
    return [
      ...own,
      ...(own.length > 0 && tab.close !== undefined ? (['line'] as const) : []),
      ...(tab.close === undefined
        ? []
        : [{ label: 'Close', icon: 'close', act: tab.close } satisfies MenuEntry]),
      ...(others.length === 0
        ? []
        : [
            {
              label: tab.close === undefined ? 'Close the open files' : 'Close the others',
              act: () => {
                for (const one of others) one.close?.();
              },
            } satisfies MenuEntry,
          ]),
    ];
  };
  const draw = (): void => {
    fill(
      row,
      tabs.map((tab) => {
        const count = counts.get(tab.id);
        const button = h(
          'button',
          {
            class: 'tab',
            role: 'tab',
            tabindex: tab.id === current ? 0 : -1,
            data: { tab: tab.id },
            attrs: { 'aria-selected': String(tab.id === current) },
            on: {
              click: () => show(tab.id),
              auxclick: (event) => event.button === 1 && tab.close?.(),
            },
          },
          tab.icon === undefined ? null : icon(tab.icon, 14),
          h('span', null, tab.label),
          count === undefined || count.n === 0
            ? null
            : h(
                'span',
                { class: `count${count.bad ? ' is-bad' : ''}` },
                count.n > 99 ? '99+' : count.n,
              ),
          tab.close === undefined
            ? null
            : h(
                'span',
                {
                  class: 'tool',
                  role: 'button',
                  title: 'Close',
                  on: { click: (event) => (event.stopPropagation(), tab.close?.()) },
                },
                icon('close', 12),
              ),
        );
        return giveMenu(button, () => menuFor(tab));
      }),
      tabs.find((tab) => tab.id === current)?.tools ?? null,
      more,
    );
  };
  const show = (id: string): void => {
    const tab = tabs.find((one) => one.id === id);
    if (tab === undefined) return;
    const same = current === id && body.firstElementChild === tab.body;
    current = id;
    if (!same) fill(body, tab.body);
    draw();
    if (!same) tab.opened?.();
    changed?.(id);
  };
  row.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const at = tabs.findIndex((tab) => tab.id === current);
    const next = tabs[(at + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    if (next === undefined) return;
    show(next.id);
    row.querySelector<HTMLElement>('[aria-selected=true]')?.focus();
  });
  fill(body, tabs.find((tab) => tab.id === current)?.body ?? null);
  draw();
  return {
    element: row,
    body,
    get tabs() {
      return tabs;
    },
    get current() {
      return current;
    },
    show,
    set: (next) => {
      const was = tabs.findIndex((tab) => tab.id === current);
      tabs = next;
      /* One that was closed leaves the one before it in front. */
      if (!tabs.some((tab) => tab.id === current))
        show(tabs[Math.max(0, Math.min(was - 1, tabs.length - 1))]?.id ?? '');
      else draw();
    },
    count: (id, n, bad = false) => {
      counts.set(id, { n, bad });
      draw();
    },
  };
}

/** The edge between two parts of the window, dragged to share the room out differently. */
export function sash(
  side: 'left' | 'right' | 'bottom',
  root: HTMLElement,
  least: number,
  most: number,
  start: number,
  kept: (size: number) => void,
): HTMLElement {
  let size = Math.max(least, Math.min(most, start));
  const name = `--${side}`;
  const put = (): void => root.style.setProperty(name, `${size}px`);
  const element = h('div', {
    class: `sash is-${side}`,
    role: 'separator',
    tabindex: -1,
    attrs: {
      'aria-orientation': side === 'bottom' ? 'horizontal' : 'vertical',
      'aria-label': 'Change the size',
    },
  });
  element.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    element.setPointerCapture(event.pointerId);
    element.classList.add('is-held');
    holdOn(element);
    const [from, x, y] = [size, event.clientX, event.clientY];
    const move = (now: PointerEvent): void => {
      const by =
        side === 'left' ? now.clientX - x : side === 'right' ? x - now.clientX : y - now.clientY;
      size = Math.max(least, Math.min(most, from + by));
      put();
    };
    element.addEventListener('pointermove', move);
    element.addEventListener(
      'pointerup',
      () => {
        element.removeEventListener('pointermove', move);
        element.classList.remove('is-held');
        letGo(element);
        kept(size);
      },
      { once: true },
    );
  });
  put();
  return element;
}
