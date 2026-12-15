/**
 * Everything in the scene, as a tree: pick, rename, hang one from another, group, and put in order. A run of things
 * alike side by side folds into one row with their number (`treeRuns.ts`), so twenty pines are a line, not a page.
 */
import {
  branchOf,
  duplicateEntities,
  makePrefab,
  removeEntities,
  reparent,
  setEntity,
  touches,
} from '@driftengine/game';
import type { EntityData } from '@driftengine/game';
import type { Session } from '../session.ts';
import { keysSaid } from '../commands.ts';
import { giveMenu } from '../ui/context.ts';
import { fill, h, soon } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { tell } from '../ui/popover.ts';
import type { MenuEntry, MenuItem } from '../ui/popover.ts';
import { faceOf } from './kinds.ts';
import { runsIn } from './treeRuns.ts';

export interface TreeCalls {
  readonly add: (from: Element) => void;
  readonly focus: (ids: readonly string[]) => void;
  readonly scenes: (from: Element) => void;
  readonly sceneEntries: () => MenuEntry[];
  /** Cut, copy and paste, which are the workbench's since they go from one scene to another. */
  readonly clipboard: () => MenuItem[];
  /** Put what is picked in a group, or take the picked groups apart: the workbench's, as Ctrl+G is. */
  readonly group: () => void;
  readonly ungroup: () => void;
}

export interface SceneTree {
  readonly element: HTMLElement;
  rename(id: string): void;
  /** Go to the field that finds things by name. */
  find(): void;
  menuFor(ids: readonly string[]): MenuEntry[];
  /** Fold these, as a group just made is: what it holds is one line until somebody opens it. */
  fold(ids: readonly string[]): void;
}

const DRAG = 'application/x-drift-entities';

export function sceneTree(session: Session, calls: TreeCalls): SceneTree {
  const list = h('div', {
    class: 'tree',
    role: 'tree',
    tabindex: 0,
    attrs: { 'aria-label': 'Things in the scene', 'aria-multiselectable': 'true' },
  });
  const title = h('button', {
    class: 'scene-pick',
    title: 'Choose, make and rename scenes',
    on: { click: () => calls.scenes(title) },
  });
  const find = h('input', {
    class: 'find',
    attrs: { type: 'search', placeholder: 'Find', 'aria-label': 'Find a thing' },
    on: { input: () => draw() },
  });
  const closed = new Set<string>();
  /** Runs somebody opened, by their first thing; every other run is one folded row. */
  const opened = new Set<string>();
  /** This drawing's runs by their first thing, which of them are folded, and the run each thing is in. */
  const runs = new Map<string, string[]>();
  const folded = new Map<string, string[]>();
  const runOf = new Map<string, string>();
  /** A folded run is one entry here, under its first thing, and stands for all of it. */
  let shown: string[] = [];
  let anchor: string | null = null;
  let renaming: string | null = null;

  const menuFor = (ids: readonly string[]): MenuEntry[] => {
    const one = ids.length === 1 ? session.entities[ids[0] as string] : undefined;
    const [id] = ids;
    return [
      { label: 'Look at it', icon: 'search', keys: 'F', act: () => calls.focus(ids) },
      ...(one === undefined || id === undefined
        ? []
        : [
            {
              label: 'Rename',
              icon: 'text',
              keys: 'F2',
              act: () => rename(id),
            } satisfies MenuEntry,
          ]),
      {
        label: 'Duplicate',
        icon: 'copy',
        keys: keysSaid('Mod D'),
        act: () => {
          const made = duplicateEntities(session.project, session.place, ids);
          session.change(made);
          session.select(made.ids);
        },
      },
      {
        label: ids.length === 1 ? 'Put it in a group' : 'Group them',
        icon: 'folder',
        keys: keysSaid('Mod G'),
        act: () => calls.group(),
      },
      ...(ids.some(
        (one) =>
          Object.keys(session.entities[one]?.components ?? {}).length === 0 &&
          Object.values(session.entities).some((other) => other.parent === one),
      )
        ? [
            {
              label: 'Take the group apart',
              icon: 'boxes',
              keys: keysSaid('Mod Shift G'),
              act: () => calls.ungroup(),
            } satisfies MenuEntry,
          ]
        : []),
      ...calls.clipboard(),
      ...(one === undefined ||
      id === undefined ||
      session.place[0] !== 'scenes' ||
      one.components?.['prefab'] !== undefined
        ? []
        : [
            {
              label: 'Make a prefab of it',
              icon: 'boxes',
              hint: 'To make copies of, by hand or in play',
              act: () => {
                const made = makePrefab(session.project, session.place[1], id);
                if (typeof made === 'string') tell(made, 'bad');
                else {
                  session.change(made);
                  tell(`${one.name} is a prefab now. Find it under Assets.`, 'good');
                }
              },
            } satisfies MenuEntry,
          ]),
      ...(one?.components?.['prefab'] === undefined
        ? []
        : [
            {
              label: 'Open the prefab',
              icon: 'boxes',
              act: () => session.open(['prefabs', String(one.components?.['prefab']?.['prefab'])]),
            } satisfies MenuEntry,
          ]),
      ...(one?.parent === undefined || id === undefined
        ? []
        : [
            {
              label: 'Take it out of its group',
              icon: 'up',
              act: () => move([id], null),
            } satisfies MenuEntry,
          ]),
      'line',
      ...(one === undefined || id === undefined
        ? []
        : [
            {
              label: one.hidden === true ? 'Show from the start' : 'Hide until a rule shows it',
              icon: one.hidden === true ? 'eye' : 'eyeOff',
              act: () =>
                session.change(
                  setEntity(
                    session.place,
                    id,
                    'hidden',
                    one.hidden === true ? undefined : true,
                    one.hidden === true ? `Show ${one.name}` : `Hide ${one.name}`,
                  ),
                ),
            } satisfies MenuEntry,
            {
              label: one.locked === true ? 'Unlock' : 'Lock',
              icon: one.locked === true ? 'unlock' : 'lock',
              hint: 'A locked thing is not picked in the view',
              act: () =>
                session.change(
                  setEntity(
                    session.place,
                    id,
                    'locked',
                    one.locked === true ? undefined : true,
                    one.locked === true ? `Unlock ${one.name}` : `Lock ${one.name}`,
                  ),
                ),
            } satisfies MenuEntry,
          ]),
      {
        label: 'Delete',
        icon: 'delete',
        keys: 'Del',
        danger: true,
        act: () => session.change(removeEntities(session.project, session.place, ids)),
      },
    ];
  };

  const move = (ids: readonly string[], parent: string | null, before?: string): void => {
    for (const id of ids) {
      const change = reparent(session.project, session.place, id, parent, before);
      if (typeof change === 'string') tell(change, 'bad');
      else session.change(change);
    }
  };

  const rename = (id: string): void => {
    renaming = id;
    draw();
    const input = list.querySelector<HTMLInputElement>('input.rename');
    input?.focus();
    input?.select();
  };

  /** What a shown entry stands for: a folded run is all of it. */
  const expand = (ids: readonly string[]): string[] => ids.flatMap((id) => folded.get(id) ?? [id]);
  /** The entry a thing is shown under: its folded run's, or its own. */
  const entryOf = (id: string): string => {
    const run = runOf.get(id);
    return run !== undefined && folded.has(run) ? run : id;
  };

  const choose = (id: string, event: MouseEvent | KeyboardEvent): void => {
    if (event.shiftKey && anchor !== null) {
      const [a, b] = [shown.indexOf(anchor), shown.indexOf(id)].sort((x, y) => x - y) as [
        number,
        number,
      ];
      session.select(expand(shown.slice(Math.max(0, a), b + 1)));
      return;
    }
    anchor = id;
    session.select(expand([id]), event.ctrlKey || event.metaKey);
  };

  /** Drop what is dragged before a thing, under what that thing hangs from. */
  const dropBefore = (event: DragEvent, row: HTMLElement, id: string): void => {
    const said = event.dataTransfer?.getData(DRAG);
    row.classList.remove('drop-before', 'drop-in');
    if (said === undefined || said === '') return;
    event.preventDefault();
    event.stopPropagation();
    const ids = JSON.parse(said) as string[];
    move(
      ids.filter((other) => other !== id),
      session.entities[id]?.parent ?? null,
      id,
    );
  };

  /** One row for a run: its twist, the face and name they share, and how many. Picking it picks them all. */
  const runRow = (key: string, members: readonly string[], depth: number): HTMLElement => {
    const first = session.entities[key] as EntityData;
    const open = opened.has(key);
    const picked = members.filter((id) => session.selection.includes(id)).length;
    const all = (): boolean => members.every((id) => session.selection.includes(id));
    const row: HTMLElement = h(
      'div',
      {
        class: `tree-row tree-run${picked === members.length ? ' is-on' : picked > 0 ? ' is-part' : ''}`,
        role: 'treeitem',
        style: `--depth:${depth}`,
        data: { run: key },
        attrs: {
          draggable: 'true',
          'aria-selected': String(picked === members.length),
          'aria-level': depth + 1,
          'aria-expanded': String(open),
        },
        on: {
          click: (event) => {
            anchor = open ? (members[0] as string) : key;
            session.select(members, event.ctrlKey || event.metaKey);
          },
          dblclick: () => calls.focus(members),
          dragstart: (event) => {
            if (!all()) session.select(members);
            event.dataTransfer?.setData(DRAG, JSON.stringify(session.selection));
          },
          dragover: (event) => {
            if (event.dataTransfer?.types.includes(DRAG) !== true) return;
            event.preventDefault();
            row.classList.add('drop-before');
          },
          dragleave: () => row.classList.remove('drop-before'),
          drop: (event) => dropBefore(event, row, key),
        },
      },
      h(
        'button',
        {
          class: `twist${open ? ' is-open' : ''}`,
          tabindex: -1,
          attrs: { 'aria-hidden': 'true' },
          on: {
            click: (event) => {
              event.stopPropagation();
              if (open) opened.delete(key);
              else opened.add(key);
              draw();
            },
          },
        },
        icon('right', 13),
      ),
      icon(faceOf(first), 15),
      h('span', { class: 'tree-name' }, first.name),
      h(
        'span',
        { class: 'count', title: `${members.length} alike in a row` },
        String(members.length),
      ),
    );
    return giveMenu(row, () => {
      if (!all()) session.select(members);
      return menuFor(session.selection);
    });
  };

  const rowOf = (id: string, one: EntityData, depth: number, children: number): HTMLElement => {
    const on = session.selection.includes(id);
    const open = !closed.has(id);
    const row: HTMLElement = h(
      'div',
      {
        class: `tree-row${on ? ' is-on' : ''}${one.hidden === true ? ' is-hidden' : ''}`,
        role: 'treeitem',
        style: `--depth:${depth}`,
        data: { id },
        attrs: {
          draggable: 'true',
          'aria-selected': String(on),
          'aria-level': depth + 1,
          'aria-expanded': children > 0 ? String(open) : undefined,
        },
        on: {
          click: (event) => choose(id, event),
          dblclick: () => calls.focus([id]),
          dragstart: (event) => {
            if (!session.selection.includes(id)) session.select([id]);
            event.dataTransfer?.setData(DRAG, JSON.stringify(session.selection));
          },
          dragover: (event) => {
            if (event.dataTransfer?.types.includes(DRAG) !== true) return;
            event.preventDefault();
            const box = row.getBoundingClientRect();
            const top = event.clientY < box.top + box.height * 0.3;
            row.classList.toggle('drop-before', top);
            row.classList.toggle('drop-in', !top);
          },
          dragleave: () => row.classList.remove('drop-before', 'drop-in'),
          drop: (event) => {
            const said = event.dataTransfer?.getData(DRAG);
            const before = row.classList.contains('drop-before');
            row.classList.remove('drop-before', 'drop-in');
            if (said === undefined || said === '') return;
            event.preventDefault();
            event.stopPropagation();
            const ids = JSON.parse(said) as string[];
            move(
              ids.filter((other) => other !== id),
              before ? (one.parent ?? null) : id,
              before ? id : undefined,
            );
          },
        },
      },
      h(
        'button',
        {
          class: `twist${children === 0 ? ' is-none' : ''}${open ? ' is-open' : ''}`,
          tabindex: -1,
          attrs: { 'aria-hidden': 'true' },
          on: {
            click: (event) => {
              event.stopPropagation();
              if (open) closed.add(id);
              else closed.delete(id);
              draw();
            },
          },
        },
        children === 0 ? null : icon('right', 13),
      ),
      icon(faceOf(one), 15),
      renaming === id ? renameField(id, one) : h('span', { class: 'tree-name' }, one.name),
      (one.rules?.length ?? 0) > 0
        ? h('span', { class: 'tree-mark', title: `${one.rules?.length} rules` }, icon('rules', 12))
        : null,
      one.locked === true
        ? h('span', { class: 'tree-mark', title: 'Locked' }, icon('lock', 12))
        : null,
      one.hidden === true
        ? h(
            'span',
            { class: 'tree-mark', title: 'Hidden until a rule shows it' },
            icon('eyeOff', 12),
          )
        : null,
    );
    return giveMenu(row, () => {
      if (!session.selection.includes(id)) session.select([id]);
      return menuFor(session.selection);
    });
  };

  const renameField = (id: string, one: EntityData): HTMLElement => {
    const input = h('input', {
      class: 'rename',
      attrs: { value: one.name, 'aria-label': 'Name', maxlength: 60 },
    });
    const done = (keep: boolean): void => {
      if (renaming !== id) return;
      renaming = null;
      const name = input.value.trim();
      if (keep && name !== '' && name !== one.name)
        session.change(setEntity(session.place, id, 'name', name, `Rename ${one.name}`));
      draw();
      list.focus();
    };
    input.addEventListener('blur', () => done(true));
    input.addEventListener('keydown', (event) => {
      event.stopPropagation();
      if (event.key === 'Enter') {
        event.preventDefault();
        done(true);
      }
      if (event.key === 'Escape') done(false);
    });
    input.addEventListener('click', (event) => event.stopPropagation());
    return input;
  };

  const draw = (): void => {
    const { entities, place, project } = session;
    const prefab = place[0] === 'prefabs';
    fill(
      title,
      icon(prefab ? 'boxes' : 'layers', 15),
      h('span', null, project[place[0]][place[1]]?.name ?? 'Gone'),
      prefab ? h('small', null, 'prefab') : null,
      icon('down', 14),
    );
    const asked = find.value.trim().toLowerCase();
    const below = new Map<string, string[]>();
    for (const [id, one] of Object.entries(entities)) {
      const up = one.parent !== undefined && entities[one.parent] !== undefined ? one.parent : '';
      below.set(up, [...(below.get(up) ?? []), id]);
    }
    const rows: HTMLElement[] = [];
    shown = [];
    runs.clear();
    folded.clear();
    runOf.clear();
    const alike = (a: string, b: string): boolean => {
      const [x, y] = [entities[a] as EntityData, entities[b] as EntityData];
      return x.name === y.name && faceOf(x) === faceOf(y);
    };
    const single = (id: string, depth: number): void => {
      const one = entities[id] as EntityData;
      const found =
        asked === '' ||
        one.name.toLowerCase().includes(asked) ||
        (one.tags ?? []).some((tag) => tag.includes(asked)) ||
        Object.keys(one.components ?? {}).some((type) => type.includes(asked));
      if (found) {
        rows.push(rowOf(id, one, asked === '' ? depth : 0, below.get(id)?.length ?? 0));
        shown.push(id);
      }
      if (asked !== '' || !closed.has(id)) walk(id, depth + 1);
    };
    /* Finding lists what matches flat, so runs are gathered only when nothing is asked. */
    const walk = (up: string, depth: number): void => {
      const siblings = below.get(up) ?? [];
      for (const entry of asked === '' ? runsIn(siblings, alike) : siblings) {
        if (typeof entry === 'string') {
          single(entry, depth);
          continue;
        }
        const key = entry[0] as string;
        runs.set(key, entry);
        for (const id of entry) runOf.set(id, key);
        rows.push(runRow(key, entry, depth));
        if (opened.has(key)) for (const id of entry) single(id, depth + 1);
        else {
          folded.set(key, entry);
          shown.push(key);
        }
      }
    };
    walk('', 0);
    const at = list.scrollTop;
    fill(
      list,
      rows.length > 0
        ? rows
        : h(
            'div',
            { class: 'blank' },
            asked === ''
              ? [
                  h('p', null, 'This scene is empty.'),
                  h(
                    'button',
                    {
                      class: 'button',
                      on: { click: (event) => calls.add(event.currentTarget as Element) },
                    },
                    icon('add', 14),
                    'Add something',
                  ),
                ]
              : h('p', null, `Nothing is called “${find.value.trim()}”.`),
          ),
    );
    list.scrollTop = at;
  };
  const redraw = soon(draw, list);

  list.addEventListener('keydown', (event) => {
    const [now] = session.selection.slice(-1);
    const at = now === undefined ? -1 : shown.indexOf(entryOf(now));
    const run = now === undefined ? undefined : runOf.get(now);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next =
        shown[Math.max(0, Math.min(shown.length - 1, at + (event.key === 'ArrowDown' ? 1 : -1)))];
      if (next !== undefined) choose(next, event);
    } else if (event.key === 'ArrowLeft' && now !== undefined) {
      if (
        run !== undefined &&
        opened.has(run) &&
        (closed.has(now) || branchOf(session.entities, now).length === 1)
      ) {
        opened.delete(run);
        session.select(runs.get(run) ?? [now]);
      } else if (!closed.has(now) && branchOf(session.entities, now).length > 1) closed.add(now);
      else if (session.entities[now]?.parent !== undefined)
        session.select([session.entities[now]?.parent as string]);
      draw();
    } else if (event.key === 'ArrowRight' && now !== undefined) {
      if (run !== undefined && folded.has(run)) opened.add(run);
      else closed.delete(now);
      draw();
    } else if (event.key === 'F2' && now !== undefined) rename(now);
    else if (event.key === 'Enter' && now !== undefined) calls.focus([now]);
  });
  list.addEventListener(
    'dragover',
    (event) => event.dataTransfer?.types.includes(DRAG) === true && event.preventDefault(),
  );
  list.addEventListener('drop', (event) => {
    const said = event.dataTransfer?.getData(DRAG);
    if (said !== undefined && said !== '') move(JSON.parse(said) as string[], null);
  });

  session.on(
    'change',
    (paths) =>
      (touches(paths, ...session.place) || touches(paths, 'scenes') || touches(paths, 'prefabs')) &&
      redraw(),
  );
  session.on('select', redraw);
  session.on('place', redraw);
  draw();

  const add = h(
    'button',
    { class: 'tool', title: 'Add something to the scene', on: { click: () => calls.add(add) } },
    icon('add'),
  );
  giveMenu(list, () => [
    { label: 'Add something…', icon: 'add', keys: keysSaid('Shift A'), act: () => calls.add(add) },
    ...calls.clipboard().filter((one) => one.label === 'Paste'),
    'line',
    {
      label: 'Select everything',
      icon: 'select',
      keys: keysSaid('Mod A'),
      disabled: shown.length === 0,
      act: () => session.select(Object.keys(session.entities)),
    },
    {
      label: 'Fold everything',
      icon: 'up',
      act: () => {
        for (const { parent } of Object.values(session.entities))
          if (parent !== undefined) closed.add(parent);
        opened.clear();
        draw();
      },
    },
    {
      label: 'Unfold everything',
      icon: 'down',
      act: () => {
        closed.clear();
        for (const key of runs.keys()) opened.add(key);
        draw();
      },
    },
  ]);
  giveMenu(title, () => calls.sceneEntries());
  return {
    element: h(
      'section',
      { class: 'panel scene-panel', attrs: { 'aria-label': 'Scene' } },
      h('header', { class: 'panel-head' }, title, add),
      find,
      list,
    ),
    rename,
    find: () => (find.focus(), find.select()),
    menuFor,
    fold: (ids) => {
      for (const id of ids) closed.add(id);
      draw();
    },
  };
}
