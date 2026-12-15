/** What is true of the whole game: its name, its variables, its inputs, how it looks for work. */
import {
  ONLINE,
  PICTURE_FIELDS,
  PICTURE_GROUPS,
  SETTINGS,
  applies,
  onlineOf,
} from '@driftengine/game';
import { keyName } from '@driftengine/game/player';
import type { Field, GameData, InputAction, VariableValue } from '@driftengine/game';
import type { Session } from '../session.ts';
import { fill, h, soon } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { openDialog, openMenu, tell, under } from '../ui/popover.ts';
import { choiceField, pickField, row, textField, toggleField } from '../ui/controls.ts';
import type { ControlContext } from './fieldControl.ts';
import { focusIn, rowsFor } from './inspector.ts';

const NAME = /^[\p{L}][\p{L}\p{N}_-]{0,31}$/u;

export type SettingsPart = 'game' | 'variables' | 'inputs' | 'playing' | 'online' | 'picture';

const BUTTONS: readonly (readonly [string, string])[] = [
  ['faceDown', 'A or Cross'],
  ['faceRight', 'B or Circle'],
  ['faceLeft', 'X or Square'],
  ['faceUp', 'Y or Triangle'],
  ['l1', 'Left shoulder'],
  ['r1', 'Right shoulder'],
  ['l2', 'Left trigger'],
  ['r2', 'Right trigger'],
  ['start', 'Start'],
  ['select', 'Select'],
];

export function openSettings(
  session: Session,
  context: ControlContext,
  first: SettingsPart = 'game',
): void {
  let part = first;
  const nav = h('nav', { class: 'settings-nav' });
  const body = h('div', { class: 'settings-body' });
  const change = (
    label: string,
    edits: Parameters<Session['change']>[0]['edits'],
    merge?: string,
  ): void => void session.change({ label, edits, merge });
  const setGame = (name: keyof GameData, value: string, live: boolean): void => {
    change(
      `Change the ${String(name)}`,
      [{ set: ['game', name], to: value }],
      `game/${String(name)}`,
    );
    if (!live) session.doc.seal();
  };

  const gamePart = (game: GameData): Node[] => [
    h(
      'div',
      { class: 'rows' },
      row(
        { label: 'Name', help: 'What a player sees' },
        textField(
          game.name,
          'Name',
          (value, live) => value.trim() !== '' && setGame('name', value, live),
        ),
      ),
      row(
        { label: 'Made by', help: 'A name, or nothing' },
        textField(game.author, 'Made by', (value, live) => setGame('author', value, live)),
      ),
      row(
        { label: 'Version', help: 'Three numbers, and a store wants it higher each time' },
        textField(game.version, 'Version', (value, live) => {
          if (/^\d+\.\d+\.\d+$/.test(value.trim())) setGame('version', value.trim(), live);
          else if (!live) tell('A version is three numbers, like 1.2.0.', 'bad');
        }),
      ),
      row(
        { label: 'About it', help: 'Shown on its first screen, and on its page' },
        textField(
          game.description,
          'About it',
          (value, live) => setGame('description', value, live),
          true,
        ),
        true,
      ),
      row(
        { label: 'Starts in', help: 'The first scene' },
        choiceField(
          game.start,
          Object.entries(session.project.scenes).map(([value, one]) => ({
            value,
            label: one.name,
          })),
          'Starts in',
          (value) => setGame('start', value, false),
        ),
      ),
    ),
  ];

  const settingsRows = (game: GameData, fields: readonly Field[]): Node =>
    h(
      'div',
      { class: 'rows' },
      rowsFor(
        fields.filter((field) => applies(field, SETTINGS, game.settings)),
        game.settings,
        context,
        (name, value, live) => {
          change(
            `Change ${name}`,
            [
              value === undefined
                ? { remove: ['game', 'settings', name] }
                : { set: ['game', 'settings', name], to: value },
            ],
            `settings/${name}`,
          );
          if (!live) session.doc.seal();
        },
      ),
    );

  const pictured = new Set(PICTURE_FIELDS.map((field) => field.name));
  const playingPart = (game: GameData): Node[] => [
    settingsRows(
      game,
      SETTINGS.fields.filter((field) => !pictured.has(field.name) && field.name !== 'quality'),
    ),
  ];

  /** Each of these is written into an object that a game for one does not have. */
  const setOnline = (name: string, value: unknown, live: boolean): void => {
    const { online } = session.project.game;
    const label = `Online: ${name}`;
    if (online === undefined)
      change(label, [{ set: ['game', 'online'], to: { [name]: value } as never }]);
    else
      change(
        label,
        [
          value === undefined
            ? { remove: ['game', 'online', name] }
            : { set: ['game', 'online', name], to: value as never },
        ],
        `online/${name}`,
      );
    if (!live) session.doc.seal();
  };
  const onlinePart = (game: GameData): Node[] => {
    const { each: _, ...data } = game.online ?? {};
    const several = onlineOf(game) !== null;
    return [
      h(
        'p',
        { class: 'empty' },
        several
          ? 'Whoever has the tag player in a scene is who plays, and each person who comes gets one of their own. They come by a link or a code, and their computers talk straight to each other.'
          : 'Let more than one play, and the game can be played in a room: by a link or a code, with nothing else to build.',
      ),
      h(
        'div',
        { class: 'rows' },
        rowsFor(
          ONLINE.fields.filter((field) => several || field.name === 'players'),
          data,
          context,
          (name, value, live) => setOnline(name, value, live),
        ),
      ),
      ...(several
        ? [
            h(
              'p',
              { class: 'empty' },
              'A score that each of them has is chosen under Variables. Play as two, beside Play, tries it on this computer.',
            ),
          ]
        : []),
    ];
  };

  let expert = false;
  const picturePart = (game: GameData): Node[] => [
    h(
      'p',
      { class: 'empty' },
      'How the whole game is drawn, shown here as you change it. How one scene looks, its light, its haze and its colours, is under World, and what one camera does is on the camera.',
    ),
    settingsRows(
      game,
      SETTINGS.fields.filter((field) => field.name === 'quality'),
    ),
    ...PICTURE_GROUPS.map((group) => {
      const rows = settingsRows(game, group.fields);
      if (group.expert !== true)
        return h('section', { class: 'setting-group' }, h('h3', null, group.label), rows);
      const fold = h('details', { class: 'setting-group' }, h('summary', null, group.label), rows);
      fold.open = expert;
      fold.addEventListener('toggle', () => (expert = fold.open));
      return fold;
    }),
  ];

  const variablesPart = (game: GameData): Node[] => {
    const several = onlineOf(game) !== null;
    const each = game.online?.each ?? [];
    const type = (value: VariableValue): string =>
      typeof value === 'number' ? 'number' : typeof value === 'boolean' ? 'switch' : 'words';
    const add = h('input', {
      class: 'field',
      attrs: { placeholder: 'Name, then Enter', 'aria-label': 'New variable' },
    });
    const put = (): void => {
      const name = add.value.trim();
      if (name === '') return;
      if (!NAME.test(name))
        return tell('A name starts with a letter, and holds letters, numbers, - and _.', 'bad');
      if (game.variables[name] !== undefined)
        return tell(`There is a variable called ${name} already.`, 'bad');
      change(`Add ${name}`, [{ set: ['game', 'variables', name], to: 0 }]);
    };
    add.addEventListener('keydown', (event) => event.key === 'Enter' && put());
    return [
      h(
        'p',
        { class: 'empty' },
        'Values every scene shares: a score, a name, whether the door is open. Rules, scripts and words on the screen use them by name.',
      ),
      h(
        'table',
        { class: 'table' },
        h(
          'thead',
          null,
          h(
            'tr',
            null,
            ['Name', 'Kind', 'Starts as', 'Saved', ...(several ? ['Each player’s'] : []), ''].map(
              (one) => h('th', null, one),
            ),
          ),
        ),
        h(
          'tbody',
          null,
          Object.entries(game.variables).map(([name, value]) =>
            h(
              'tr',
              null,
              h('td', null, h('code', null, name)),
              h(
                'td',
                null,
                choiceField(
                  type(value),
                  [
                    { value: 'number', label: 'Number' },
                    { value: 'words', label: 'Words' },
                    { value: 'switch', label: 'Yes or no' },
                  ],
                  `Kind of ${name}`,
                  (next) =>
                    change(`Change ${name}`, [
                      {
                        set: ['game', 'variables', name],
                        to:
                          next === 'number'
                            ? Number(value) || 0
                            : next === 'switch'
                              ? value === true
                              : String(value),
                      },
                    ]),
                ),
              ),
              h(
                'td',
                null,
                typeof value === 'boolean'
                  ? toggleField(value, name, (next) =>
                      change(`Change ${name}`, [{ set: ['game', 'variables', name], to: next }]),
                    )
                  : textField(String(value), name, (next, live) => {
                      if (live) return;
                      if (typeof value === 'number' && !Number.isFinite(Number(next)))
                        return tell(`${name} is a number.`, 'bad');
                      change(`Change ${name}`, [
                        {
                          set: ['game', 'variables', name],
                          to: typeof value === 'number' ? Number(next) : next,
                        },
                      ]);
                    }),
              ),
              h(
                'td',
                null,
                toggleField(game.saved.includes(name), `Save ${name}`, (on) =>
                  change(on ? `Save ${name}` : `Do not save ${name}`, [
                    {
                      set: ['game', 'saved'],
                      to: on ? [...game.saved, name] : game.saved.filter((one) => one !== name),
                    },
                  ]),
                ),
              ),
              several
                ? h(
                    'td',
                    null,
                    toggleField(each.includes(name), `Each player has a ${name}`, (on) =>
                      setOnline(
                        'each',
                        on ? [...each, name] : each.filter((one) => one !== name),
                        false,
                      ),
                    ),
                  )
                : null,
              h(
                'td',
                null,
                h(
                  'button',
                  {
                    class: 'tool',
                    title: `Delete ${name}`,
                    on: {
                      click: () =>
                        change(`Delete ${name}`, [
                          { remove: ['game', 'variables', name] },
                          { set: ['game', 'saved'], to: game.saved.filter((one) => one !== name) },
                        ]),
                    },
                  },
                  icon('close', 14),
                ),
              ),
            ),
          ),
        ),
      ),
      h(
        'div',
        { class: 'inline-form' },
        add,
        h('button', { class: 'button', on: { click: put } }, icon('add', 14), 'Add'),
      ),
    ];
  };

  /** Wait for a key or a mouse button, and answer its name. */
  const listen = (button: HTMLElement, got: (code: string) => void): void => {
    button.textContent = 'Press a key';
    button.classList.add('is-listening');
    const stop = (): void => {
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('pointerdown', mouse, true);
      draw();
    };
    const key = (event: KeyboardEvent): void => {
      event.preventDefault();
      event.stopPropagation();
      stop();
      if (event.code !== 'Escape') got(event.code);
    };
    const mouse = (event: PointerEvent): void => {
      if (event.target !== button) return stop();
      event.preventDefault();
      event.stopPropagation();
      stop();
      got(`Mouse${event.button}`);
    };
    window.addEventListener('keydown', key, true);
    setTimeout(() => window.addEventListener('pointerdown', mouse, true));
  };

  const keysRow = (
    id: string,
    action: InputAction,
    name: 'keys' | 'up' | 'down' | 'left' | 'right',
    label: string,
  ): Node => {
    const keys = action[name] ?? [];
    const set = (next: readonly string[]): void =>
      change(`Change ${action.label ?? id}`, [{ set: ['game', 'input', id, name], to: next }]);
    const add: HTMLButtonElement = h(
      'button',
      {
        class: 'button is-small',
        on: { click: () => listen(add, (code) => set([...new Set([...keys, code])])) },
      },
      icon('add', 12),
      'Key',
    );
    return row(
      { label, help: 'Any of these' },
      h(
        'div',
        { class: 'tags' },
        keys.map((code) =>
          h(
            'span',
            { class: 'tag' },
            keyName(code),
            h(
              'button',
              {
                class: 'tool',
                title: `Remove ${keyName(code)}`,
                on: { click: () => set(keys.filter((one) => one !== code)) },
              },
              icon('close', 11),
            ),
          ),
        ),
        add,
      ),
    );
  };

  const inputsPart = (game: GameData): Node[] => {
    const add: HTMLButtonElement = h(
      'button',
      {
        class: 'button',
        on: {
          click: () =>
            openMenu(under(add), [
              {
                label: 'A button',
                hint: 'Pressed or not: jump, open, fire',
                act: () => make('button'),
              },
              { label: 'A stick', hint: 'A direction: walk, steer, aim', act: () => make('stick') },
            ]),
        },
      },
      icon('add', 14),
      'Add an input',
    );
    const make = (kind: InputAction['kind']): void => {
      let id: string = kind;
      for (let n = 2; game.input[id] !== undefined; n += 1) id = `${kind}-${n}`;
      change('Add an input', [
        {
          set: ['game', 'input', id],
          to: {
            kind,
            label: kind === 'button' ? 'New button' : 'New stick',
            touch: kind === 'button' ? 'button' : 'none',
          } satisfies InputAction,
        },
      ]);
    };
    return [
      h(
        'p',
        { class: 'empty' },
        'What a player can do, by name. Rules and components ask for the name, so changing a key never breaks the game.',
      ),
      ...Object.entries(game.input).map(([id, action]) =>
        h(
          'section',
          { class: 'card', data: { component: `input-${id}` } },
          h(
            'header',
            null,
            h(
              'div',
              { class: 'card-fold' },
              icon(action.kind === 'stick' ? 'game' : 'point', 15),
              h('h3', null, action.label ?? id),
              h('small', null, id),
            ),
            h(
              'button',
              {
                class: 'tool',
                title: 'Delete',
                on: { click: () => change(`Delete ${id}`, [{ remove: ['game', 'input', id] }]) },
              },
              icon('close', 14),
            ),
          ),
          h(
            'div',
            { class: 'rows' },
            row(
              { label: 'Name', help: 'What hints and touch buttons call it' },
              textField(
                action.label ?? '',
                'Name',
                (value, live) => (
                  change(
                    `Rename ${id}`,
                    [{ set: ['game', 'input', id, 'label'], to: value }],
                    `input/${id}/label`,
                  ),
                  live || session.doc.seal()
                ),
              ),
            ),
            action.kind === 'stick'
              ? [
                  keysRow(id, action, 'up', 'Up'),
                  keysRow(id, action, 'down', 'Down'),
                  keysRow(id, action, 'left', 'Left'),
                  keysRow(id, action, 'right', 'Right'),
                  row(
                    { label: 'On a pad', help: 'Which stick' },
                    choiceField(
                      action.stick ?? '',
                      [
                        { value: '', label: 'None' },
                        { value: 'left', label: 'Left stick' },
                        { value: 'right', label: 'Right stick' },
                      ],
                      'On a pad',
                      (value) =>
                        change(`Change ${id}`, [
                          value === ''
                            ? { remove: ['game', 'input', id, 'stick'] }
                            : { set: ['game', 'input', id, 'stick'], to: value },
                        ]),
                    ),
                  ),
                ]
              : [
                  keysRow(id, action, 'keys', 'Keys'),
                  row(
                    { label: 'On a pad', help: 'Which button' },
                    pickField(
                      (action.buttons ?? [])
                        .map((one) => BUTTONS.find(([value]) => value === one)?.[1] ?? one)
                        .join(', ') || null,
                      'On a pad',
                      'None',
                      () =>
                        BUTTONS.map(([value, label]) => ({
                          label,
                          checked: action.buttons?.includes(value) === true,
                          act: () =>
                            change(`Change ${id}`, [
                              {
                                set: ['game', 'input', id, 'buttons'],
                                to:
                                  action.buttons?.includes(value) === true
                                    ? action.buttons.filter((one) => one !== value)
                                    : [...(action.buttons ?? []), value],
                              },
                            ]),
                        })),
                    ),
                  ),
                ],
            row(
              { label: 'On a phone', help: 'What a touch screen shows for it' },
              choiceField(
                action.touch ?? 'none',
                [
                  { value: 'none', label: 'Nothing' },
                  ...(action.kind === 'stick'
                    ? [{ value: 'stick', label: 'A stick' }]
                    : [{ value: 'button', label: 'A button' }]),
                ],
                'On a phone',
                (value) =>
                  change(`Change ${id}`, [{ set: ['game', 'input', id, 'touch'], to: value }]),
              ),
            ),
          ),
        ),
      ),
      h('div', { class: 'add-row' }, add),
    ];
  };

  const PARTS: readonly (readonly [
    SettingsPart,
    string,
    Parameters<typeof icon>[0],
    (game: GameData) => Node[],
  ])[] = [
    ['game', 'The game', 'game', gamePart],
    ['variables', 'Variables', 'braces', variablesPart],
    ['inputs', 'Inputs', 'keyboard', inputsPart],
    ['playing', 'Playing', 'gauge', playingPart],
    ['online', 'Online', 'people', onlinePart],
    ['picture', 'Picture', 'palette', picturePart],
  ];
  const draw = (): void => {
    const keep = focusIn(body);
    const at = body.scrollTop;
    fill(
      nav,
      PARTS.map(([id, label, face]) =>
        h(
          'button',
          {
            class: 'nav-item',
            attrs: { 'aria-current': id === part ? 'page' : undefined },
            on: { click: () => ((part = id), draw(), (body.scrollTop = 0)) },
          },
          icon(face, 15),
          label,
        ),
      ),
    );
    fill(body, PARTS.find(([id]) => id === part)?.[3](session.project.game));
    body.scrollTop = at;
    keep();
    nav.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  const drop = session.on('change', soon(draw, body));
  /* The scene around it keeps its light, since some of what is changed here is how that looks. */
  openDialog('Game settings', h('div', { class: 'settings' }, nav, body), {
    wide: true,
    closed: drop,
  }).element.classList.add('is-clear');
  draw();
}
