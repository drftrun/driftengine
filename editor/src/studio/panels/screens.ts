/**
 * The game's own screens: a tree of parts at a time, the fields of the one that is picked, and the screen itself drawn by the
 * engine in the view for as long as this is open.
 *
 * What is picked is picked in both: a press on a button in the view finds it in the tree. With nothing picked in it, the
 * fields are the screen's, how it is shown, and the theme of all of them.
 */
import {
  NODES,
  SCREEN,
  THEME,
  addPart,
  applies,
  canHold,
  checkScreen,
  createScreen,
  dataOfNode,
  dataOfScreen,
  duplicatePart,
  fieldsOfNode,
  idFrom,
  movePart,
  nodeAt,
  nodeKind,
  nodePath,
  referencesIn,
  removePart,
  renamePart,
  themeOf,
  touches,
} from '@driftengine/game';
import type {
  Change,
  FieldValue,
  PartChange,
  PartPlace,
  ScreenData,
  ScreenNode,
} from '@driftengine/game';
import { keysSaid } from '../commands.ts';
import type { Session } from '../session.ts';
import { giveMenu } from '../ui/context.ts';
import { fill, h, soon } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import type { IconName } from '../ui/icons.ts';
import { askName, confirmFirst, openMenu, under } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';
import type { ControlContext } from './fieldControl.ts';
import type { SeenAt } from '../viewport/frames.ts';
import { focusIn, rowsFor } from './inspector.ts';
import { stepsOf } from './rules.ts';

const FACES: Readonly<Record<string, IconName>> = {
  column: 'rows',
  row: 'columns',
  panel: 'window',
  text: 'text',
  picture: 'image',
  button: 'button',
  bar: 'level',
  toggle: 'toggle',
  slider: 'sliders',
  list: 'list',
  spacer: 'space',
};

/** What a part starts as: what it would be nothing without. */
const fresh = (type: string): ScreenNode => {
  switch (type) {
    case 'text':
      return { type, text: 'Words' };
    case 'button':
      return { type, text: 'Button', do: [] };
    case 'list':
    case 'column':
    case 'row':
    case 'panel':
      return { type, children: [] };
    default:
      return { type };
  }
};

const DRAG = 'application/x-drift-screen-part';

export interface ScreensCalls {
  /** Draw this screen in the view with this part picked, or go back to the scene. */
  readonly show: (id: string | null, picked: PartPlace | null) => void;
  /** See the view at the size of a desk's screen or of a phone's, or of its room for null. */
  readonly seeAt: (size: SeenAt | null) => void;
  readonly seenAt: () => SeenAt | null;
}

export interface ScreensPanel {
  readonly element: HTMLElement;
  readonly tools: HTMLElement;
  choose(id: string): void;
  /** Ask what a new one is called, and make it. */
  create(): void;
  /** A part was pressed on in the view. */
  pick(at: PartPlace): void;
  enter(): void;
  leave(): void;
}

/** What was copied here, for any screen of the game. */
let copied: ScreenNode | null = null;

export function screensPanel(
  session: Session,
  context: ControlContext,
  calls: ScreensCalls,
): ScreensPanel {
  const body = h('div', { class: 'moves screens' });
  const tools = h('div', { class: 'tools' });
  let id: string | null = Object.keys(session.project.screens)[0] ?? null;
  /** The part that is picked, or null for the screen itself. */
  let picked: PartPlace | null = null;
  let open = false;
  const folded = new Set<string>();

  const screen = (): ScreenData | undefined =>
    id === null ? undefined : session.project.screens[id];
  const change = (made: Change): void => void session.change(made);
  const show = (): void => calls.show(open && screen() !== undefined ? id : null, picked);
  const select = (at: PartPlace | null): void => {
    picked = at;
    show();
    draw();
  };
  const follow = (made: PartChange | null): void => {
    if (made === null) return;
    picked = made.at;
    change(made);
    show();
  };

  // ---------------------------------------------------------------- screens

  const make = async (from: ScreenData | null): Promise<void> => {
    const name = await askName(
      'New screen',
      'What it is',
      from === null ? 'Menu' : `${from.name} 2`,
      'Make it',
    );
    if (name === null) return;
    const next = idFrom(name, session.project.screens);
    change({
      label: `Add the screen ${name}`,
      edits: [
        {
          set: ['screens', next],
          to: from === null ? createScreen(name, next) : { ...structuredClone(from), name },
        },
      ],
    });
    id = next;
    select(null);
  };

  const remove = async (was: string, one: ScreenData): Promise<void> => {
    const many = referencesIn(session.project).filter(
      (each) =>
        each.kind === 'screen' &&
        each.value === was &&
        !(each.path[0] === 'screens' && each.path[1] === was),
    ).length;
    const yes =
      many === 0 ||
      (await confirmFirst(
        `Delete ${one.name}?`,
        `${many === 1 ? 'One place names' : `${many} places name`} it, and will find nothing there.`,
        'Delete',
      ));
    if (yes) change({ label: `Delete ${one.name}`, edits: [{ remove: ['screens', was] }] });
  };

  const drawTools = (): void => {
    const all = Object.entries(session.project.screens);
    const one = screen();
    const choose: HTMLButtonElement = h(
      'button',
      {
        class: 'button is-small',
        on: {
          click: () =>
            openMenu(under(choose), [
              ...all.map(([key, each]): MenuEntry => ({
                label: each.name,
                icon: 'monitor',
                checked: key === id,
                act: () => ((id = key), select(null)),
              })),
              ...(all.length > 0 ? (['line'] as const) : []),
              {
                label: 'New screen…',
                icon: 'add',
                hint: 'Starts as a panel with a title and a button',
                act: () => void make(null),
              },
              ...(one === undefined || id === null
                ? []
                : ([
                    { label: 'Copy this one…', icon: 'copy', act: () => void make(one) },
                    {
                      label: 'Rename…',
                      icon: 'text',
                      hint: 'Everything that names it follows',
                      act: () =>
                        void askName('Rename', 'Name', one.name, 'Rename').then((name) => {
                          if (name === null || id === null) return;
                          const made = renamePart(session.project, 'screens', id, name);
                          if (made === null) return;
                          change(made);
                          id = made.id;
                          select(picked);
                        }),
                    },
                    {
                      label: 'Delete…',
                      icon: 'delete',
                      danger: true,
                      act: () => void remove(id as string, one),
                    },
                  ] satisfies MenuEntry[])),
            ]),
        },
      },
      one?.name ?? 'Screens',
      icon('down', 13),
    );
    const add: HTMLButtonElement = h(
      'button',
      { class: 'button is-small', on: { click: () => openMenu(under(add), addEntries(), true) } },
      icon('add', 13),
      'Part',
    );
    const size = (at: SeenAt, face: IconName, title: string): HTMLElement =>
      h(
        'button',
        {
          class: 'tool',
          title,
          attrs: { 'aria-pressed': String(calls.seenAt() === at) },
          on: { click: () => (calls.seeAt(calls.seenAt() === at ? null : at), drawTools()) },
        },
        icon(face, 15),
      );
    fill(
      tools,
      choose,
      one === undefined
        ? null
        : [
            add,
            size('desk', 'monitor', 'As on a desk, 1920 × 1080'),
            size('phone', 'screens', 'As on a phone on its side'),
            size('upright', 'phone', 'As on a phone held upright'),
          ],
    );
  };

  // ---------------------------------------------------------------- parts

  /** Whether somebody means a part to go in this one: a button with nothing in it has its words, and is put beside. */
  const takes = (holder: ScreenNode | undefined, node: ScreenNode): boolean =>
    canHold(holder) &&
    (holder?.type !== 'button' ||
      ((holder.children?.length ?? 0) > 0 && nodeKind(node.type)?.pressed !== true));

  /** Put a part where somebody would mean it: in what is picked, where that holds others, and after it where it does not. */
  const put = (node: ScreenNode, at: PartPlace | null = picked): void => {
    const one = screen();
    if (id === null || one === undefined) return;
    const place = at ?? [];
    if (takes(nodeAt(one.root, place), node))
      return follow(addPart(session.project, id, place, node));
    follow(addPart(session.project, id, place.slice(0, -1), node, (place.at(-1) ?? 0) + 1));
  };

  const addEntries = (at: PartPlace | null = picked): MenuEntry[] =>
    NODES.map((kind) => ({
      label: kind.label,
      icon: FACES[kind.type] ?? 'plain',
      hint: kind.help,
      act: () => put(fresh(kind.type), at),
    }));

  const partEntries = (at: PartPlace): MenuEntry[] => {
    const node = screen() === undefined ? undefined : nodeAt((screen() as ScreenData).root, at);
    if (id === null || node === undefined) return [];
    const now = id;
    const top = at.length === 0;
    return [
      {
        label: canHold(node) && node.type !== 'button' ? 'Add in it…' : 'Add beside it…',
        icon: 'add',
        act: () => {
          const row = body.querySelector('.tree-row.is-on');
          if (row !== null) openMenu(under(row), addEntries(at), true);
        },
      },
      'line',
      {
        label: 'Duplicate',
        icon: 'copy',
        keys: keysSaid('Mod D'),
        disabled: top,
        act: () => follow(duplicatePart(session.project, now, at)),
      },
      {
        label: 'Cut',
        icon: 'cut',
        keys: keysSaid('Mod X'),
        disabled: top,
        act: () => cut(at),
      },
      {
        label: 'Copy',
        icon: 'copy',
        keys: keysSaid('Mod C'),
        act: () => (copied = structuredClone(node)),
      },
      {
        label: 'Paste',
        icon: 'paste',
        keys: keysSaid('Mod V'),
        disabled: copied === null,
        act: () => paste(at),
      },
      'line',
      {
        label: 'Delete',
        icon: 'delete',
        keys: 'Del',
        danger: true,
        disabled: top,
        act: () => follow(removePart(session.project, now, at)),
      },
    ];
  };

  const cut = (at: PartPlace): void => {
    const one = screen();
    const node = one === undefined ? undefined : nodeAt(one.root, at);
    if (id === null || node === undefined || at.length === 0) return;
    copied = structuredClone(node);
    follow(removePart(session.project, id, at));
  };
  const paste = (at: PartPlace | null): void => {
    if (copied !== null) put(structuredClone(copied), at);
  };

  /** What a part says of itself in a row of the tree: its words, the variable it shows, its file. */
  const about = (node: ScreenNode): string => {
    for (const name of ['text', 'variable', 'value', 'file'])
      if (typeof node[name] === 'string' && node[name] !== '')
        return (node[name] as string).replace('assets/', '').replace(/\s+/g, ' ');
    return '';
  };

  /** Every part that is shown in the tree, from the top down, for the keys. */
  let shown: PartPlace[] = [];
  const keyOf = (at: PartPlace | null): string => (at === null ? 'screen' : `.${at.join('.')}`);

  const treeOf = (one: ScreenData): HTMLElement => {
    shown = [];
    const rows: HTMLElement[] = [];
    const drop = (event: DragEvent, row: HTMLElement, at: PartPlace): void => {
      const said = event.dataTransfer?.getData(DRAG);
      const before = row.classList.contains('drop-before');
      row.classList.remove('drop-before', 'drop-in');
      if (said === undefined || said === '' || id === null) return;
      event.preventDefault();
      event.stopPropagation();
      const from = JSON.parse(said) as number[];
      const dragged = nodeAt(one.root, from);
      const inside = dragged !== undefined && takes(nodeAt(one.root, at), dragged);
      const into = before || !inside ? at.slice(0, -1) : at;
      const last = at.at(-1) ?? 0;
      follow(
        movePart(
          session.project,
          id,
          from,
          into,
          into === at ? undefined : before ? last : last + 1,
        ),
      );
    };
    const walk = (node: ScreenNode, at: PartPlace): void => {
      shown.push(at);
      const on = picked !== null && keyOf(picked) === keyOf(at);
      const many = node.children?.length ?? 0;
      const key = keyOf(at);
      const row: HTMLElement = h(
        'div',
        {
          class: `tree-row${on ? ' is-on' : ''}`,
          role: 'treeitem',
          style: `--depth:${at.length + 1}`,
          data: { at: key },
          attrs: {
            draggable: at.length > 0 ? 'true' : undefined,
            'aria-selected': String(on),
            'aria-level': at.length + 2,
            'aria-expanded': many > 0 ? String(!folded.has(key)) : undefined,
          },
          on: {
            click: () => select(at),
            dragstart: (event) => event.dataTransfer?.setData(DRAG, JSON.stringify(at)),
            dragover: (event) => {
              if (event.dataTransfer?.types.includes(DRAG) !== true) return;
              event.preventDefault();
              const box = row.getBoundingClientRect();
              const top = at.length > 0 && event.clientY < box.top + box.height * 0.35;
              row.classList.toggle('drop-before', top);
              row.classList.toggle('drop-in', !top);
            },
            dragleave: () => row.classList.remove('drop-before', 'drop-in'),
            drop: (event) => drop(event, row, at),
          },
        },
        h(
          'button',
          {
            class: `twist${many === 0 ? ' is-none' : ''}${folded.has(key) ? '' : ' is-open'}`,
            tabindex: -1,
            attrs: { 'aria-hidden': 'true' },
            on: {
              click: (event) => {
                event.stopPropagation();
                if (folded.has(key)) folded.delete(key);
                else folded.add(key);
                draw();
              },
            },
          },
          many === 0 ? null : icon('right', 13),
        ),
        icon(FACES[node.type] ?? 'plain', 15),
        h(
          'span',
          { class: 'tree-name' },
          nodeKind(node.type)?.label ?? node.type,
          h('small', null, about(node)),
        ),
        (node.do?.length ?? 0) > 0
          ? h('span', { class: 'tree-mark', title: 'Does something' }, icon('rules', 12))
          : null,
        (node.if?.length ?? 0) > 0
          ? h('span', { class: 'tree-mark', title: 'Only while something holds' }, icon('eye', 12))
          : null,
      );
      rows.push(
        giveMenu(row, () => {
          select(at);
          return partEntries(at);
        }),
      );
      if (!folded.has(key)) node.children?.forEach((child, i) => walk(child, [...at, i]));
    };
    const head = h(
      'div',
      {
        class: `tree-row${picked === null ? ' is-on' : ''}`,
        role: 'treeitem',
        style: '--depth:0',
        attrs: { 'aria-selected': String(picked === null), 'aria-level': 1 },
        on: { click: () => select(null) },
      },
      h('span', { class: 'twist is-none' }),
      icon('monitor', 15),
      h(
        'span',
        { class: 'tree-name' },
        one.name,
        h('small', null, 'how it is shown, and its theme'),
      ),
    );
    walk(one.root, []);
    const list = h(
      'div',
      {
        class: 'tree',
        role: 'tree',
        tabindex: 0,
        attrs: { 'aria-label': 'Parts of the screen' },
        on: { keydown: keys },
      },
      head,
      rows,
    );
    return list;
  };

  const keys = (event: KeyboardEvent): void => {
    if (id === null) return;
    const at = picked;
    const now = at === null ? -1 : shown.findIndex((one) => keyOf(one) === keyOf(at));
    const mod = event.ctrlKey || event.metaKey;
    const act = (): (() => void) | null => {
      if (mod)
        return (
          {
            c: () => {
              const node = nodeAt((screen() as ScreenData).root, at ?? []);
              if (node !== undefined) copied = structuredClone(node);
            },
            x: () => at !== null && cut(at),
            v: () => paste(at),
            d: () => at !== null && follow(duplicatePart(session.project, id as string, at)),
          }[event.key.toLowerCase()] ?? null
        );
      switch (event.key) {
        case 'ArrowDown':
          return () => select(shown[Math.min(shown.length - 1, now + 1)] ?? null);
        case 'ArrowUp':
          return () => select(now <= 0 ? null : (shown[now - 1] ?? null));
        case 'ArrowLeft':
          return () => {
            if (at === null) return;
            if (
              !folded.has(keyOf(at)) &&
              (nodeAt((screen() as ScreenData).root, at)?.children?.length ?? 0) > 0
            ) {
              folded.add(keyOf(at));
              draw();
            } else select(at.length === 0 ? null : at.slice(0, -1));
          };
        case 'ArrowRight':
          return () => (at === null ? undefined : (folded.delete(keyOf(at)), draw()));
        case 'Delete':
        case 'Backspace':
          return () => at !== null && follow(removePart(session.project, id as string, at));
        default:
          return null;
      }
    };
    const found = act();
    if (found === null) return;
    /* What is picked in the scene has the same keys, and is not what these are about. */
    event.preventDefault();
    event.stopPropagation();
    found();
    queueMicrotask(() => body.querySelector<HTMLElement>('.tree')?.focus());
  };

  // ---------------------------------------------------------------- fields

  const write = (
    label: string,
    path: readonly (string | number)[],
    value: FieldValue | undefined,
    live: boolean,
  ): void => {
    change({
      label,
      edits: [value === undefined ? { remove: path } : { set: path, to: value }],
      merge: path.join('/'),
    });
    if (!live) session.doc.seal();
  };

  const partDetails = (one: ScreenData, at: PartPlace, node: ScreenNode): HTMLElement => {
    const kind = nodeKind(node.type);
    const path = nodePath(id as string, at);
    if (kind === undefined)
      return h('p', { class: 'empty is-bad' }, `This version does not know “${node.type}”.`);
    const data = dataOfNode(node);
    const fields = fieldsOfNode(kind, themeOf(session.project, one), node).filter(
      (field) =>
        applies(field, kind, data) && (field.name !== 'otherwise' || (node.if?.length ?? 0) > 0),
    );
    return h(
      'div',
      { class: 'move-details' },
      h(
        'header',
        null,
        icon(FACES[node.type] ?? 'plain', 15),
        h('strong', null, kind.label),
        h('span', { class: 'grow' }),
        h(
          'button',
          {
            class: 'tool',
            title: 'Delete this part',
            disabled: at.length === 0,
            on: { click: () => follow(removePart(session.project, id as string, at)) },
          },
          icon('delete', 14),
        ),
      ),
      wrongWith(path),
      h(
        'div',
        { class: 'move-fields' },
        rowsFor(fields, data, context, (name, value, live) =>
          write(`${kind.label}: ${name}`, [...path, name], value, live),
        ),
      ),
      kind.pressed
        ? [
            h('h4', null, node.type === 'button' ? 'When it is pressed' : 'When it is changed'),
            stepsOf(session, context, {
              part: 'do',
              steps: node.do ?? [],
              path: [...path, 'do'],
              label: 'Change what it does',
              add: 'Do',
            }),
          ]
        : null,
      h('h4', null, kind.pressed ? 'It can be pressed only if' : 'It is shown only if'),
      stepsOf(session, context, {
        part: 'if',
        steps: node.if ?? [],
        path: [...path, 'if'],
        but: ['chance'],
        label: 'Change when it is there',
        add: 'Only if',
      }),
    );
  };

  /** What the check finds in this part, and for the screen itself what belongs to none of its parts. */
  const wrongWith = (path: readonly (string | number)[]): HTMLElement[] => {
    const one = screen();
    if (id === null || one === undefined) return [];
    const here = path.join('/');
    return checkScreen(one, id)
      .filter((problem) => {
        const said = problem.path.join('/');
        return (
          said === here ||
          (said.startsWith(`${here}/`) && !said.slice(here.length).includes('/children/'))
        );
      })
      .map((problem) =>
        h(
          'p',
          { class: `move-problem is-${problem.severity}` },
          icon('warning', 13),
          problem.message,
        ),
      );
  };

  const screenDetails = (one: ScreenData): HTMLElement => {
    const shows = dataOfScreen(one);
    const at = ['screens', id as string] as const;
    const own = themeOf(session.project);
    /* One that is another way on this screen is shown as what the game's is, until it is changed here. */
    const here = THEME.fields.map((field) => ({ ...field, default: own[field.name] ?? null }));
    const { project } = session;
    const usual = themeOf({ ...project, game: { ...project.game, theme: {} } });
    const game = THEME.fields.map((field) => ({ ...field, default: usual[field.name] ?? null }));
    const foldOf = (
      title: string,
      help: string,
      open: boolean,
      rows: readonly HTMLElement[],
    ): HTMLElement => {
      const fold = h(
        'details',
        { class: 'more-fields' },
        h('summary', { title: help }, title),
        h('div', { class: 'rows' }, rows),
      );
      fold.open = open;
      fold.addEventListener('toggle', () => opened.set(title, fold.open));
      return fold;
    };
    return h(
      'div',
      { class: 'move-details' },
      h('header', null, icon('monitor', 15), h('strong', null, one.name)),
      wrongWith(at).filter((_, i) => i < 3),
      h(
        'div',
        { class: 'move-fields' },
        rowsFor(
          SCREEN.fields.filter((field) => applies(field, SCREEN, shows)),
          shows,
          context,
          (name, value, live) => write(`${one.name}: ${name}`, [...at, name], value, live),
        ),
      ),
      foldOf(
        'Theme of every screen',
        'Colours, corners, spacing and letters, for all the screens of the game',
        opened.get('Theme of every screen') ?? true,
        rowsFor(
          game.filter((field) => applies(field, THEME, project.game.theme)),
          project.game.theme ?? {},
          context,
          (name, value, live) => write(`Theme: ${name}`, ['game', 'theme', name], value, live),
        ),
      ),
      foldOf(
        'On this screen alone',
        'What is another way here than on the rest',
        opened.get('On this screen alone') ?? Object.keys(one.theme ?? {}).length > 0,
        rowsFor(
          here.filter((field) => applies(field, THEME, { ...own, ...one.theme })),
          one.theme ?? {},
          context,
          (name, value, live) =>
            write(`Theme of ${one.name}: ${name}`, [...at, 'theme', name], value, live),
        ),
      ),
    );
  };
  const opened = new Map<string, boolean>();

  // ---------------------------------------------------------------- all of it

  function draw(): void {
    if (id !== null && session.project.screens[id] === undefined) {
      id = Object.keys(session.project.screens)[0] ?? null;
      picked = null;
      show();
    }
    drawTools();
    const one = screen();
    if (one === undefined) {
      fill(
        body,
        h(
          'div',
          { class: 'blank' },
          h(
            'p',
            null,
            'Menus, shops, what lies over the game and signs in it, drawn by the engine. A screen is a tree of columns, rows, words and buttons, and a press does what a rule does.',
          ),
          h(
            'button',
            { class: 'button', on: { click: () => void make(null) } },
            icon('add', 14),
            'New screen',
          ),
        ),
      );
      return;
    }
    /* What was picked may have been taken away by an undo. */
    if (picked !== null && nodeAt(one.root, picked) === undefined) {
      picked = null;
      show();
    }
    const at = [
      body.querySelector('.tree')?.scrollTop ?? 0,
      body.querySelector('.move-details')?.scrollTop ?? 0,
    ] as const;
    const was = body.dataset['shows'];
    const now = `${id}/${keyOf(picked)}`;
    body.dataset['shows'] = now;
    const keep = focusIn(body);
    const node = picked === null ? undefined : nodeAt(one.root, picked);
    fill(
      body,
      treeOf(one),
      picked === null || node === undefined ? screenDetails(one) : partDetails(one, picked, node),
    );
    const [tree, right] = [body.querySelector('.tree'), body.querySelector('.move-details')];
    if (tree !== null) tree.scrollTop = at[0];
    if (right !== null && was === now) right.scrollTop = at[1];
    keep();
  }

  const redraw = soon(draw, body);
  session.on('change', (paths) => {
    if (touches(paths, 'screens') || touches(paths, 'game') || touches(paths, 'assets')) redraw();
  });
  session.on('place', redraw);
  draw();
  return {
    element: body,
    tools,
    choose: (next) => {
      id = next;
      select(null);
    },
    create: () => void make(null),
    pick: (at) => {
      for (let i = 0; i < at.length; i += 1) folded.delete(keyOf(at.slice(0, i)));
      select(at);
      body.querySelector('.tree-row.is-on')?.scrollIntoView({ block: 'nearest' });
    },
    enter: () => {
      open = true;
      show();
      drawTools();
    },
    leave: () => {
      open = false;
      show();
    },
  };
}
