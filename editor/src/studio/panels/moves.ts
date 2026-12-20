/**
 * What fighters can do: a set of moves at a time, each a row with its frames drawn to scale, and its motion shown on the
 * fighter in the view.
 *
 * **The bar is the move.** Yellow is what it takes to come out, red is while it can hit and blue is what it costs after, and
 * the three to the same scale beside one another are what tells a jab from a hammer before anybody has read a number. With
 * one chosen, whoever has the set in the scene is held at the moment under the pointer, and how far it reaches is drawn.
 */
import { BASIC_MOVES, MOVE, NEXT, checkMoves, filled, idFrom, touches } from '@driftengine/game';
import type { ComponentData, FieldValue, MoveData, MovesData } from '@driftengine/game';
import type { Session } from '../session.ts';
import type { ControlContext } from './fieldControl.ts';
import { rowsFor } from './inspector.ts';
import { fill, h, soon } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { askName, openMenu, under } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';

/** A move held at one of its frames, for the view to show on whoever has the set. */
export interface MoveShown {
  readonly set: string;
  readonly move: string;
  readonly frame: number;
}

export interface MovesCalls {
  readonly show: (shown: MoveShown | null) => void;
}

const HEIGHTS: Readonly<Record<string, string>> = {
  high: 'High',
  mid: 'Mid',
  low: 'Low',
  throw: 'Throw',
  none: 'None',
};

export function movesPanel(
  session: Session,
  context: ControlContext,
  calls: MovesCalls,
): { readonly element: HTMLElement; readonly tools: HTMLElement; leave(): void } {
  const body = h('div', { class: 'moves' });
  const tools = h('div', { class: 'tools' });
  let set: string | null = Object.keys(session.project.moves)[0] ?? null;
  let chosen: string | null = null;
  let frame = 0;
  let running = 0;

  const data = (): MovesData | undefined => (set === null ? undefined : session.project.moves[set]);
  const change = (
    label: string,
    edits: Parameters<Session['change']>[0]['edits'],
    merge?: string,
  ): void => void session.change({ label, edits, merge });
  const rowOf = (move: MoveData): Record<string, FieldValue> => filled(MOVE, move.data);
  const frames = (move: MoveData): readonly [number, number, number] => {
    const row = rowOf(move);
    return [Number(row['startup']), Number(row['active']), Number(row['recovery'])];
  };
  const show = (): void =>
    calls.show(set === null || chosen === null ? null : { set, move: chosen, frame });

  const stop = (): void => {
    if (running !== 0) cancelAnimationFrame(running);
    running = 0;
  };
  /** Play the chosen move over and over, as slowly as it has to be to be seen. */
  const run = (): void => {
    if (running !== 0) {
      stop();
      draw();
      return;
    }
    let last = performance.now();
    const tick = (now: number): void => {
      const move = chosen === null ? undefined : data()?.moves[chosen];
      if (move === undefined) return;
      const total = frames(move).reduce((sum, one) => sum + one, 0);
      frame = (frame + ((now - last) / 1000) * 30) % (total + 12);
      last = now;
      show();
      mark();
      running = requestAnimationFrame(tick);
    };
    running = requestAnimationFrame(tick);
    draw();
  };

  const mark = (): void => {
    const head = body.querySelector<HTMLElement>('.move-scrub i');
    const move = chosen === null ? undefined : data()?.moves[chosen];
    if (head === null || move === undefined) return;
    const total = frames(move).reduce((sum, one) => sum + one, 0) || 1;
    head.style.left = `${Math.min(100, (frame / total) * 100)}%`;
    const said = body.querySelector('.move-frame');
    if (said !== null) said.textContent = String(Math.min(total, Math.round(frame)));
  };

  const make = async (from: MovesData | null): Promise<void> => {
    const name = await askName(
      'New moves',
      'Whose they are',
      from === null ? 'Boxer' : `${from.name} 2`,
    );
    if (name === null) return;
    const id = idFrom(name, session.project.moves);
    change('Add moves', [
      {
        set: ['moves', id],
        to: { name, moves: structuredClone((from ?? BASIC_MOVES).moves) } satisfies MovesData,
      },
    ]);
    set = id;
    chosen = Object.keys((from ?? BASIC_MOVES).moves)[0] ?? null;
    frame = 0;
    draw();
  };

  const addMove = async (): Promise<void> => {
    const held = data();
    if (set === null || held === undefined) return;
    const name = await askName('New move', 'What it is called', 'Palm');
    if (name === null) return;
    const id = idFrom(name, held.moves);
    const like = chosen === null ? undefined : held.moves[chosen];
    /* A new one starts as the one that was being looked at: most moves are another one changed. */
    change('Add a move', [
      {
        set: ['moves', set, 'moves', id],
        to: { name, data: structuredClone(like?.data ?? {}) } satisfies MoveData,
      },
    ]);
    chosen = id;
    draw();
  };

  const drawTools = (): void => {
    const all = Object.entries(session.project.moves);
    const one = data();
    const choose: HTMLButtonElement = h(
      'button',
      {
        class: 'button is-small',
        on: {
          click: () =>
            openMenu(under(choose), [
              ...all.map(([id, each]): MenuEntry => ({
                label: each.name,
                checked: id === set,
                act: () => ((set = id), (chosen = null), draw()),
              })),
              ...(all.length > 0 ? (['line'] as const) : []),
              {
                label: 'New moves…',
                icon: 'add',
                hint: 'Starts as an all-round set of twenty',
                act: () => void make(null),
              },
              ...(one === undefined || set === null
                ? []
                : ([
                    { label: 'Copy these…', icon: 'copy', act: () => void make(one) },
                    {
                      label: 'Rename…',
                      icon: 'text',
                      act: () =>
                        void askName('Rename', 'Name', one.name, 'Rename').then(
                          (name) =>
                            name !== null &&
                            set !== null &&
                            change('Rename moves', [{ set: ['moves', set, 'name'], to: name }]),
                        ),
                    },
                    {
                      label: 'Delete',
                      icon: 'delete',
                      danger: true,
                      act: () => (
                        leave(),
                        change(`Delete ${one.name}`, [{ remove: ['moves', set as string] }])
                      ),
                    },
                  ] satisfies MenuEntry[])),
            ]),
        },
      },
      one?.name ?? 'Moves',
      icon('down', 13),
    );
    fill(
      tools,
      choose,
      one === undefined
        ? null
        : h(
            'button',
            { class: 'button is-small', on: { click: () => void addMove() } },
            icon('add', 13),
            'Move',
          ),
    );
  };

  const bar = (move: MoveData, scale: number): HTMLElement => {
    const [startup, active, recovery] = frames(move);
    const part = (kind: string, length: number): HTMLElement =>
      h('i', { class: kind, style: `width:${length * scale}px` });
    return h(
      'span',
      {
        class: 'move-bar',
        title: `Comes out in ${startup}, hits for ${active}, ends in ${recovery}`,
      },
      part('is-startup', startup),
      part('is-active', active),
      part('is-recovery', recovery),
    );
  };

  const list = (held: MovesData): HTMLElement =>
    h(
      'table',
      { class: 'move-list' },
      h(
        'thead',
        null,
        h(
          'tr',
          null,
          ['Move', 'Buttons', 'Frames', 'Height', 'Damage', 'After a guard'].map((one) =>
            h('th', null, one),
          ),
        ),
      ),
      h(
        'tbody',
        null,
        Object.entries(held.moves).map(([id, move]) => {
          const row = rowOf(move);
          const ahead = Number(row['onGuard']);
          return h(
            'tr',
            {
              class: id === chosen ? 'is-on' : '',
              tabindex: 0,
              on: {
                click: () => ((chosen = id), (frame = frames(move)[0]), show(), draw()),
                keydown: (event) => {
                  if (event.key === 'Enter') (event.currentTarget as HTMLElement).click();
                },
              },
            },
            h('td', null, move.name),
            h('td', { class: 'move-input' }, String(row['input']) || 'From another move'),
            h('td', null, bar(move, 2)),
            h('td', null, HEIGHTS[String(row['height'])] ?? ''),
            h('td', { class: 'is-number' }, String(row['damage'])),
            h(
              'td',
              { class: `is-number${ahead <= -10 ? ' is-bad' : ahead > 0 ? ' is-good' : ''}` },
              ahead > 0 ? `+${ahead}` : String(ahead),
            ),
          );
        }),
      ),
    );

  const details = (held: MovesData, id: string, move: MoveData): HTMLElement => {
    const path = ['moves', set as string, 'moves', id] as const;
    const [startup, active, recovery] = frames(move);
    const total = startup + active + recovery;
    const scrub = h(
      'div',
      { class: 'move-scrub', title: 'Drag to see it' },
      h('span', { class: 'is-startup', style: `flex:${startup}` }),
      h('span', { class: 'is-active', style: `flex:${active}` }),
      h('span', { class: 'is-recovery', style: `flex:${Math.max(1, recovery)}` }),
      h('i', null),
    );
    const seek = (event: PointerEvent): void => {
      const box = scrub.getBoundingClientRect();
      frame = Math.max(0, Math.min(total, ((event.clientX - box.left) / box.width) * total));
      stop();
      show();
      mark();
    };
    scrub.addEventListener('pointerdown', (event) => {
      scrub.setPointerCapture(event.pointerId);
      seek(event);
      scrub.addEventListener('pointermove', seek);
      scrub.addEventListener('pointerup', () => scrub.removeEventListener('pointermove', seek), {
        once: true,
      });
    });
    const write = (name: string, value: FieldValue | undefined, live: boolean): void =>
      change(
        `Change ${move.name}`,
        [
          value === undefined
            ? { remove: [...path, 'data', name] }
            : { set: [...path, 'data'], to: { ...move.data, [name]: value } },
        ],
        live ? `${path.join('/')}/${name}` : undefined,
      );
    const next = move.next ?? [];
    const others = Object.entries(held.moves).filter(([key]) => key !== id);
    const problems = checkMoves(held, ['moves', set as string], session.project.animations).filter(
      (one) => one.path[3] === id,
    );
    return h(
      'div',
      { class: 'move-details' },
      h(
        'header',
        null,
        h('strong', null, move.name),
        h(
          'button',
          {
            class: 'tool',
            title: running === 0 ? 'Show it on the fighter, at half speed' : 'Stop',
            on: { click: run },
          },
          icon(running === 0 ? 'play' : 'pause', 15),
        ),
        h(
          'output',
          { class: 'clock' },
          h('b', { class: 'move-frame' }, String(Math.round(frame))),
          ` / ${total}`,
        ),
        h('span', { class: 'grow' }),
        h(
          'button',
          {
            class: 'tool',
            title: 'Rename',
            on: {
              click: () =>
                void askName('Rename', 'Name', move.name, 'Rename').then(
                  (name) =>
                    name !== null &&
                    change('Rename a move', [{ set: [...path, 'name'], to: name }]),
                ),
            },
          },
          icon('text', 14),
        ),
        h(
          'button',
          {
            class: 'tool',
            title: 'Delete this move',
            on: {
              click: () => (
                (chosen = null),
                stop(),
                calls.show(null),
                change(`Delete ${move.name}`, [{ remove: [...path] }])
              ),
            },
          },
          icon('delete', 14),
        ),
      ),
      scrub,
      problems.map((one) =>
        h('p', { class: `move-problem is-${one.severity}` }, icon('warning', 13), one.message),
      ),
      h('div', { class: 'move-fields' }, rowsFor(MOVE.fields, move.data ?? {}, context, write)),
      h('h4', null, 'Goes on into'),
      next.map((one, i) =>
        h(
          'div',
          { class: 'move-next' },
          rowsFor(
            NEXT.fields.filter((field) => field.name !== 'move'),
            one,
            context,
            (name, value, live) => {
              const changed: ComponentData = { ...one };
              if (value === undefined) delete changed[name];
              else changed[name] = value;
              change(
                `Change ${move.name}`,
                [{ set: [...path, 'next', i], to: changed }],
                live ? `${path.join('/')}/next/${i}/${name}` : undefined,
              );
            },
          ),
          h(
            'header',
            null,
            h('strong', null, held.moves[String(one['move'])]?.name ?? String(one['move'])),
            h(
              'button',
              {
                class: 'tool',
                title: 'It no longer goes on into this',
                on: {
                  click: () => change(`Change ${move.name}`, [{ remove: [...path, 'next', i] }]),
                },
              },
              icon('close', 13),
            ),
          ),
        ),
      ),
      h(
        'button',
        {
          class: 'button is-small',
          disabled: others.length === 0,
          on: {
            click: (event) =>
              openMenu(
                under(event.currentTarget as HTMLElement),
                others.map(([key, each]): MenuEntry => ({
                  label: each.name,
                  act: () =>
                    change(`Change ${move.name}`, [
                      { set: [...path, 'next'], to: [...next, { move: key }] },
                    ]),
                })),
              ),
          },
        },
        icon('add', 13),
        'Another move',
      ),
    );
  };

  const draw = (): void => {
    if (set !== null && session.project.moves[set] === undefined)
      [set, chosen] = [Object.keys(session.project.moves)[0] ?? null, null];
    drawTools();
    const held = data();
    if (held === undefined || set === null) {
      fill(
        body,
        h(
          'div',
          { class: 'blank' },
          h(
            'p',
            null,
            'What fighters can do, by the buttons that do it. Without a set of their own, fighters have an all-round one of twenty moves.',
          ),
          h(
            'button',
            { class: 'button', on: { click: () => void make(null) } },
            icon('add', 14),
            'New moves',
          ),
        ),
      );
      return;
    }
    const move = chosen === null ? undefined : held.moves[chosen];
    const at = [
      body.querySelector('.move-table')?.scrollTop ?? 0,
      body.querySelector('.move-details')?.scrollTop ?? 0,
    ] as const;
    fill(
      body,
      h('div', { class: 'move-table' }, list(held)),
      move === undefined || chosen === null
        ? h(
            'div',
            { class: 'move-details blank' },
            h('p', null, 'Choose a move to see it on the fighter and to change it.'),
          )
        : details(held, chosen, move),
    );
    const [table, right] = [body.querySelector('.move-table'), body.querySelector('.move-details')];
    if (table !== null) table.scrollTop = at[0];
    if (right !== null) right.scrollTop = at[1];
    mark();
  };

  const leave = (): void => {
    stop();
    calls.show(null);
  };

  const redraw = soon(draw, body);
  session.on('change', (paths) => {
    if (!touches(paths, 'moves')) return;
    redraw();
    if (chosen !== null && running === 0) show();
  });
  draw();
  return { element: body, tools, leave };
}
