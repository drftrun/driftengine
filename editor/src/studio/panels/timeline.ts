/**
 * Timelines: things that change over seconds, drawn as rows of keys.
 *
 * Moving the playhead shows the scene at that moment. While Record is on, whatever is moved, turned or set in the
 * scene becomes a key at the playhead, so an animation is made by posing and not by typing.
 */
import {
  COMPONENTS,
  WORLD,
  componentKind,
  idFrom,
  ownKinds,
  touches,
  valueAt,
} from '@driftengine/game';
import type {
  Ease,
  FieldValue,
  TimelineData,
  TimelineKey,
  TimelineTrack,
  Triple,
} from '@driftengine/game';
import type { Session } from '../session.ts';
import { giveMenu } from '../ui/context.ts';
import { fill, h, soon } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { askName, openAt, openMenu, under } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';
import { choiceField, numberField, row, toggleField } from '../ui/controls.ts';
import { controlFor } from './fieldControl.ts';
import type { ControlContext } from './fieldControl.ts';

const EVENTS: Readonly<Record<string, string>> = {
  sound: 'Play a sound',
  message: 'Send a message',
  say: 'Say something',
};
const EASES: readonly { readonly value: Ease; readonly label: string }[] = [
  { value: 'linear', label: 'At one speed' },
  { value: 'in', label: 'Starting slowly' },
  { value: 'out', label: 'Ending slowly' },
  { value: 'both', label: 'Slow at both ends' },
  { value: 'hold', label: 'Not at all, then at once' },
];

const round = (value: number): number => Math.round(value * 100) / 100;

/** What a property is called, and how its values are set. */
function propertySaid(property: string): string {
  const plain: Readonly<Record<string, string>> = {
    position: 'Place',
    rotation: 'Turn',
    scale: 'Scale',
    hidden: 'Hidden',
    ...EVENTS,
  };
  if (plain[property] !== undefined) return plain[property] as string;
  const [type, name] = property.split('.') as [string, string | undefined];
  const kind = type === 'world' ? WORLD : componentKind(type);
  const field = kind?.fields.find((one) => one.name === name);
  return kind === undefined || field === undefined
    ? property
    : `${type === 'world' ? 'World' : kind.label}: ${field.label}`;
}

export interface TimelineCalls {
  /** Show the scene as it is at a moment of a timeline, or as it is in the file. */
  readonly show: (id: string | null, at: number) => void;
}

export function timelinePanel(
  session: Session,
  context: ControlContext,
  calls: TimelineCalls,
): { readonly element: HTMLElement; readonly tools: HTMLElement; leave(): void } {
  const body = h('div', { class: 'timeline' });
  const tools = h('div', { class: 'tools' });
  let id: string | null = Object.keys(session.project.timelines)[0] ?? null;
  let at = 0;
  let running = 0;
  let scale = 90;
  let picked: { readonly track: number; readonly key: number } | null = null;

  const data = (): TimelineData | undefined =>
    id === null ? undefined : session.project.timelines[id];
  const change = (
    label: string,
    edits: Parameters<Session['change']>[0]['edits'],
    merge?: string,
  ): void => void session.change({ label, edits, merge });

  const move = (to: number): void => {
    at = Math.max(0, Math.min(data()?.length ?? 0, to));
    if (session.recording !== null) session.recording = { timeline: id as string, at: round(at) };
    const head = body.querySelector<HTMLElement>('.playhead');
    if (head !== null) head.style.left = `${at * scale}px`;
    const clock = tools.querySelector('.clock');
    if (clock !== null) clock.textContent = `${at.toFixed(2)} s`;
    if (session.playing === 'stopped') calls.show(id, at);
  };

  const run = (): void => {
    if (running !== 0) {
      cancelAnimationFrame(running);
      running = 0;
      draw();
      return;
    }
    let last = performance.now();
    if (at >= (data()?.length ?? 0) - 0.01) at = 0;
    const tick = (now: number): void => {
      const one = data();
      if (one === undefined) return;
      let next = at + (now - last) / 1000;
      last = now;
      if (next >= one.length) {
        if (one.loop !== true) {
          move(one.length);
          running = 0;
          draw();
          return;
        }
        next -= one.length;
      }
      move(next);
      running = requestAnimationFrame(tick);
    };
    running = requestAnimationFrame(tick);
    draw();
  };

  const leave = (): void => {
    if (running !== 0) cancelAnimationFrame(running);
    running = 0;
    session.recording = null;
    calls.show(null, 0);
    draw();
  };

  const make = async (): Promise<void> => {
    const name = await askName('New timeline', 'What happens in it', 'Door opens');
    if (name === null) return;
    const made = idFrom(name, session.project.timelines);
    change(`Add ${name}`, [
      { set: ['timelines', made], to: { name, length: 2, tracks: [] } satisfies TimelineData },
    ]);
    id = made;
    at = 0;
    draw();
  };

  /** What a thing has now, which is what a new key starts as. */
  const valueNow = (track: TimelineTrack): FieldValue => {
    const before = valueAt(
      [...track.keys].sort((a, b) => a.at - b.at),
      at,
    );
    if (before !== undefined) return before;
    const { property, target } = track;
    if (EVENTS[property] !== undefined)
      return property === 'sound' ? 'coin' : property === 'message' ? 'open' : 'Hello!';
    const one = session.entities[target];
    if (property === 'position') return (one?.position ?? [0, 0, 0]) as Triple;
    if (property === 'rotation') return (one?.rotation ?? [0, 0, 0]) as Triple;
    if (property === 'scale') return (one?.scale ?? [1, 1, 1]) as Triple;
    if (property === 'hidden') return one?.hidden === true;
    const [type, name] = property.split('.') as [string, string];
    const kind = type === 'world' ? WORLD : componentKind(type);
    const held =
      type === 'world'
        ? session.place[0] === 'scenes'
          ? session.project.scenes[session.place[1]]?.world[name]
          : undefined
        : one?.components?.[type]?.[name];
    return held ?? kind?.fields.find((field) => field.name === name)?.default ?? 0;
  };

  const putKey = (track: number, when: number): void => {
    const one = data()?.tracks[track];
    if (one === undefined || id === null) return;
    const keys = one.keys.filter((key) => Math.abs(key.at - when) > 0.004);
    const made: TimelineKey = {
      at: round(when),
      value: structuredClone(valueNow(one)),
      ease: 'both',
    };
    const next = [...keys, made].sort((a, b) => a.at - b.at);
    picked = { track, key: next.indexOf(made) };
    change('Add a key', [{ set: ['timelines', id, 'tracks', track, 'keys'], to: next }]);
  };

  const addTrack = (target: string, property: string): void => {
    const one = data();
    if (one === undefined || id === null) return;
    const track: TimelineTrack = { target, property, keys: [] };
    change('Add a track', [
      {
        insert: ['timelines', id, 'tracks', one.tracks.length],
        to: { ...track, keys: [{ at: round(at), value: valueNow(track), ease: 'both' }] },
      },
    ]);
  };

  const trackMenu = (target: string): MenuEntry[] => {
    if (target === '')
      return [
        ...Object.entries(EVENTS).map(([property, label]): MenuEntry => ({
          label,
          act: () => addTrack('', property),
        })),
        { heading: 'World' },
        ...WORLD.fields
          .filter((field) => ['number', 'integer', 'color', 'toggle'].includes(field.kind))
          .map((field): MenuEntry => ({
            label: field.label,
            hint: field.help,
            act: () => addTrack('', `world.${field.name}`),
          })),
      ];
    const one = session.entities[target];
    return [
      ...(['position', 'rotation', 'scale', 'hidden'] as const).map((property): MenuEntry => ({
        label: propertySaid(property),
        act: () => addTrack(target, property),
      })),
      {
        label: EVENTS['sound'] as string,
        hint: 'Heard from where it is',
        act: () => addTrack(target, 'sound'),
      },
      ...[...COMPONENTS, ...ownKinds()]
        .filter((kind) => one?.components?.[kind.type] !== undefined)
        .flatMap((kind): MenuEntry[] => [
          { heading: kind.label },
          ...kind.fields
            .filter((field) =>
              ['number', 'integer', 'color', 'toggle', 'vector'].includes(field.kind),
            )
            .map((field): MenuEntry => ({
              label: field.label,
              act: () => addTrack(target, `${kind.type}.${field.name}`),
            })),
        ]),
    ];
  };

  const keyMenu = (track: number, index: number, from: Element): void => {
    const one = data()?.tracks[track];
    const key = one?.keys[index];
    if (one === undefined || key === undefined || id === null) return;
    const path = ['timelines', id, 'tracks', track, 'keys', index] as const;
    const [type, name] = one.property.split('.') as [string, string | undefined];
    const field = (type === 'world' ? WORLD : componentKind(type))?.fields.find(
      (each) => each.name === name,
    );
    const shape =
      field ??
      (one.property === 'hidden'
        ? ({ name: 'hidden', label: 'Hidden', kind: 'toggle', default: false, help: '' } as const)
        : Array.isArray(key.value)
          ? ({
              name: 'value',
              label: propertySaid(one.property),
              kind: 'vector',
              default: [0, 0, 0] as Triple,
              help: '',
            } as const)
          : ({ name: 'value', label: 'What', kind: 'text', default: '', help: '' } as const));
    openAt(
      under(from),
      'key-pop',
      h(
        'div',
        { class: 'rows' },
        row(
          shape,
          controlFor(shape, key.value, context, (value) =>
            change('Change a key', [{ set: [...path, 'value'], to: value }], path.join('/')),
          ),
          shape.kind === 'vector',
        ),
        row(
          { label: 'At', help: 'Seconds from the start' },
          numberField(
            key.at,
            { label: 'At', min: 0, max: data()?.length, step: 0.05, unit: 's' },
            (value) =>
              change(
                'Move a key',
                [{ set: [...path, 'at'], to: round(value) }],
                `${path.join('/')}/at`,
              ),
          ),
        ),
        EVENTS[one.property] === undefined
          ? row(
              { label: 'To the next', help: 'How it travels from this key to the next' },
              choiceField(key.ease ?? 'linear', EASES, 'To the next', (value) =>
                change('Change a key', [{ set: [...path, 'ease'], to: value }]),
              ),
            )
          : null,
        h(
          'div',
          { class: 'add-row' },
          h(
            'button',
            {
              class: 'button is-small',
              on: {
                click: (event) => (
                  (event.currentTarget as Element).closest<HTMLElement>('[popover]')?.hidePopover(),
                  change('Delete a key', [{ remove: path }])
                ),
              },
            },
            icon('delete', 13),
            'Delete the key',
          ),
        ),
      ),
    );
  };

  const drawTools = (): void => {
    const one = data();
    const names = Object.entries(session.project.timelines);
    const choose: HTMLButtonElement = h(
      'button',
      {
        class: 'button is-small',
        on: {
          click: () =>
            openMenu(under(choose), [
              ...names.map(([key, each]): MenuEntry => ({
                label: each.name,
                checked: key === id,
                act: () => ((id = key), (at = 0), draw()),
              })),
              ...(names.length > 0 ? (['line'] as const) : []),
              { label: 'New timeline…', icon: 'add', act: () => void make() },
              ...(one === undefined || id === null
                ? []
                : ([
                    {
                      label: 'Rename…',
                      icon: 'text',
                      act: () =>
                        void askName('Rename', 'Name', one.name, 'Rename').then(
                          (name) =>
                            name !== null &&
                            id !== null &&
                            change('Rename a timeline', [
                              { set: ['timelines', id, 'name'], to: name },
                            ]),
                        ),
                    },
                    {
                      label: 'Delete',
                      icon: 'delete',
                      danger: true,
                      act: () => (
                        leave(),
                        change(`Delete ${one.name}`, [{ remove: ['timelines', id as string] }])
                      ),
                    },
                  ] satisfies MenuEntry[])),
            ]),
        },
      },
      one?.name ?? 'Timelines',
      icon('down', 13),
    );
    fill(
      tools,
      choose,
      one === undefined || id === null
        ? null
        : [
            h(
              'button',
              { class: 'tool', title: running === 0 ? 'Play it here' : 'Stop', on: { click: run } },
              icon(running === 0 ? 'play' : 'pause', 15),
            ),
            h(
              'button',
              {
                class: `tool record${session.recording === null ? '' : ' is-on'}`,
                title: 'Record: what you change in the scene becomes a key here',
                attrs: { 'aria-pressed': String(session.recording !== null) },
                on: {
                  click: () => (
                    (session.recording =
                      session.recording === null
                        ? { timeline: id as string, at: round(at) }
                        : null),
                    move(at),
                    draw()
                  ),
                },
              },
              icon('plain', 14),
            ),
            h('output', { class: 'clock' }, `${at.toFixed(2)} s`),
            h('span', { class: 'empty' }, 'lasts'),
            numberField(
              one.length,
              { label: 'Length', min: 0.1, max: 600, step: 0.1, unit: 's' },
              (value) =>
                change(
                  'Change the length',
                  [{ set: ['timelines', id as string, 'length'], to: round(value) }],
                  `timeline/${id}/length`,
                ),
            ),
            h(
              'label',
              { class: 'inline' },
              toggleField(one.loop === true, 'Again and again', (value) =>
                change('Change a timeline', [
                  { set: ['timelines', id as string, 'loop'], to: value },
                ]),
              ),
              'Loop',
            ),
          ],
    );
  };

  const draw = (): void => {
    /* The one shown, or the first there is where it is gone or there was none when this was made. */
    if (id === null || session.project.timelines[id] === undefined) {
      id = Object.keys(session.project.timelines)[0] ?? null;
      at = 0;
    }
    drawTools();
    const one = data();
    if (one === undefined || id === null) {
      fill(
        body,
        h(
          'div',
          { class: 'blank' },
          h(
            'p',
            null,
            'A timeline moves and changes things over seconds: a door that opens, a camera that flies, a light that dies.',
          ),
          h(
            'button',
            { class: 'button', on: { click: () => void make() } },
            icon('add', 14),
            'New timeline',
          ),
        ),
      );
      return;
    }
    const scroll = body.querySelector('.tracks')?.scrollLeft ?? 0;
    const width = one.length * scale + 40;
    const every = scale > 60 ? 0.5 : 1;
    const ruler = h(
      'div',
      { class: 'ruler', style: `width:${width}px` },
      Array.from({ length: Math.floor(one.length / every) + 1 }, (_, i) =>
        h('span', { style: `left:${i * every * scale}px` }, i * every),
      ),
    );
    const scrub = (event: PointerEvent): void => {
      const box = ruler.getBoundingClientRect();
      move(round((event.clientX - box.left) / scale));
    };
    ruler.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      ruler.setPointerCapture(event.pointerId);
      scrub(event);
      ruler.addEventListener('pointermove', scrub);
      ruler.addEventListener('pointerup', () => ruler.removeEventListener('pointermove', scrub), {
        once: true,
      });
    });
    const removeTrack = (t: number): MenuEntry[] => [
      {
        label: 'Remove this track',
        icon: 'delete',
        danger: true,
        act: () => change('Remove a track', [{ remove: ['timelines', id as string, 'tracks', t] }]),
      },
    ];
    const lanes = one.tracks.map((track, t) => {
      const lane = h('div', {
        class: 'lane',
        style: `width:${width}px`,
        title: 'Double click to put a key here',
        on: {
          dblclick: (event) =>
            putKey(
              t,
              Math.min(
                one.length,
                Math.max(0, (event.clientX - lane.getBoundingClientRect().left) / scale),
              ),
            ),
        },
      });
      giveMenu(lane, (event) => {
        const when = Math.min(
          one.length,
          Math.max(0, (event.clientX - lane.getBoundingClientRect().left) / scale),
        );
        return [
          { label: 'Put a key here', icon: 'add', act: () => putKey(t, when) },
          { label: 'Put a key at the playhead', icon: 'flag', act: () => putKey(t, at) },
          'line',
          ...removeTrack(t),
        ];
      });
      track.keys.forEach((key, k) => {
        const mark: HTMLButtonElement = h('button', {
          class: `key${picked?.track === t && picked.key === k ? ' is-on' : ''}`,
          style: `left:${key.at * scale}px`,
          title: `${propertySaid(track.property)} at ${key.at} s`,
          attrs: { 'aria-label': `Key at ${key.at} seconds` },
        });
        giveMenu(mark, () => [
          {
            label: 'Change it…',
            icon: 'settings',
            act: () => ((picked = { track: t, key: k }), move(key.at), keyMenu(t, k, mark)),
          },
          { label: 'Go to it', icon: 'right', act: () => move(key.at) },
          'line',
          {
            label: 'Delete the key',
            icon: 'delete',
            danger: true,
            act: () =>
              change('Delete a key', [
                { remove: ['timelines', id as string, 'tracks', t, 'keys', k] },
              ]),
          },
        ]);
        mark.addEventListener('pointerdown', (event) => {
          if (event.button !== 0) return;
          event.stopPropagation();
          mark.setPointerCapture(event.pointerId);
          const from = event.clientX;
          let to = key.at;
          const drag = (now: PointerEvent): void => {
            to = round(Math.max(0, Math.min(one.length, key.at + (now.clientX - from) / scale)));
            mark.style.left = `${to * scale}px`;
          };
          mark.addEventListener('pointermove', drag);
          mark.addEventListener(
            'pointerup',
            () => {
              mark.removeEventListener('pointermove', drag);
              if (Math.abs(to - key.at) < 0.005) {
                picked = { track: t, key: k };
                move(key.at);
                keyMenu(t, k, mark);
                return;
              }
              const keys = track.keys
                .map((each, i) => (i === k ? { ...each, at: to } : each))
                .sort((a, b) => a.at - b.at);
              change('Move a key', [
                { set: ['timelines', id as string, 'tracks', t, 'keys'], to: keys },
              ]);
            },
            { once: true },
          );
        });
        lane.append(mark);
      });
      return lane;
    });
    const addFor: HTMLButtonElement = h(
      'button',
      {
        class: 'button is-small',
        on: {
          click: () => {
            const [chosen] = session.selection;
            const box = under(addFor);
            if (chosen !== undefined) openMenu(box, trackMenu(chosen), true);
            else
              openMenu(box, [
                {
                  label: 'The whole scene',
                  icon: 'globe',
                  act: () => openMenu(box, trackMenu(''), true),
                },
                ...Object.entries(session.entities).map(([key, each]): MenuEntry => ({
                  label: each.name,
                  act: () => openMenu(box, trackMenu(key), true),
                })),
              ]);
          },
        },
      },
      icon('add', 13),
      session.selection.length > 0
        ? `Change ${session.entities[session.selection[0] as string]?.name ?? 'it'}`
        : 'Change something',
    );
    fill(
      body,
      h(
        'div',
        { class: 'track-names' },
        h('div', { class: 'track-top' }, addFor),
        one.tracks.map((track, t) =>
          giveMenu(
            h(
              'div',
              { class: 'track-name' },
              h(
                'span',
                null,
                h(
                  'b',
                  null,
                  track.target === ''
                    ? 'Scene'
                    : (session.entities[track.target]?.name ?? `${track.target} (gone)`),
                ),
                ` ${propertySaid(track.property)}`,
              ),
              h(
                'button',
                {
                  class: 'tool',
                  title: 'Put a key at the playhead',
                  on: { click: () => putKey(t, at) },
                },
                icon('add', 13),
              ),
              h(
                'button',
                {
                  class: 'tool',
                  title: 'Remove this track',
                  on: {
                    click: () =>
                      change('Remove a track', [
                        { remove: ['timelines', id as string, 'tracks', t] },
                      ]),
                  },
                },
                icon('close', 13),
              ),
            ),
            () => [
              { label: 'Put a key at the playhead', icon: 'add', act: () => putKey(t, at) },
              'line',
              ...removeTrack(t),
            ],
          ),
        ),
        one.tracks.length === 0
          ? h(
              'p',
              { class: 'empty' },
              'Select something in the scene, then choose what of it changes.',
            )
          : null,
      ),
      h(
        'div',
        {
          class: 'tracks',
          on: {
            wheel: (event) => {
              if (!event.ctrlKey) return;
              event.preventDefault();
              scale = Math.max(20, Math.min(400, scale * Math.exp(-event.deltaY * 0.002)));
              draw();
            },
          },
        },
        ruler,
        lanes,
        h('div', { class: 'playhead', style: `left:${at * scale}px` }),
      ),
    );
    const tracks = body.querySelector('.tracks');
    if (tracks !== null) tracks.scrollLeft = scroll;
  };

  const redraw = soon(draw, body);
  session.on('change', (paths) => {
    if (touches(paths, 'timelines')) redraw();
  });
  session.on('select', redraw);
  session.on('place', redraw);
  draw();
  return { element: body, tools, leave };
}
