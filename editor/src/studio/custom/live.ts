/**
 * What a running game is drawn with, as fields somebody can turn: its light and air, its picture, what is drawn, and the
 * values it named itself.
 *
 * A field shows what the game uses now. One that was changed stays changed over whatever the game says, until it is given
 * back, and what was changed can be taken along as code: nothing here is written to the project by itself.
 */
import type { LiveDraw, LiveEye, LiveGroup, LiveValue } from '@driftengine/mcp';
import { numberField, row, textField, toggleField, vectorField } from '../ui/controls.ts';
import { fill, h, soon } from '../ui/dom.ts';
import type { Child } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { openMenu, tell, under } from '../ui/popover.ts';
import { COMMAND } from './running.ts';
import type { Running } from './running.ts';

/** Fields whose own name says little to somebody who did not write the engine. */
const NAMES: Readonly<Record<string, string>> = {
  directionalDir: 'Sun from',
  directionalColor: 'Sun',
  ambient: 'Sky light',
  ambientGround: 'Ground light',
  emissiveGain: 'Glow',
  nightFactor: 'Night',
  shadowDepthSpan: 'Shadow depth',
};

/** `fogDensity` as somebody would read it. */
export const saidName = (name: string): string =>
  NAMES[name] ??
  name
    .replace(/^set/, '')
    .replace(/([a-z0-9])([A-Z])/g, (_, a: string, b: string) => `${a} ${b.toLowerCase()}`)
    .replace(/^./, (one) => one.toUpperCase());

/** What each dial of a picture takes, in its order. */
const DIALS: Readonly<Record<string, readonly string[]>> = {
  setOutputExposure: ['Exposure'],
  setBloom: ['Bloom', 'From brightness'],
  setSpeedRush: ['Speed rush'],
  setCameraMotionBlur: ['Motion blur'],
  setDepthOfField: ['Focus at', 'Sharp for', 'Blur'],
  setEnvironmentGain: ['Reflections'],
  setEmissiveGain: ['Glow'],
};

const isRow = (value: LiveValue): value is readonly number[] => Array.isArray(value);
const isColour = (name: string, value: LiveValue): boolean =>
  isRow(value) &&
  value.length === 3 &&
  /colou?r|ambient|ground|sky|horizon/i.test(name) &&
  value.every((n) => n >= 0);

const encoded = (n: number): number => {
  const held = Math.max(0, Math.min(1, n));
  return Math.round(255 * (held <= 0.0031308 ? held * 12.92 : 1.055 * held ** (1 / 2.4) - 0.055));
};
const decoded = (n: number): number => {
  const part = n / 255;
  return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
};

/** A light's colour and how strong it is, which the engine holds as one: `[2, 1, 1]` is a red-white twice as bright as white. */
export function apart(rgb: readonly number[]): {
  readonly colour: string;
  readonly strength: number;
} {
  const strength = Math.max(...rgb.map(Number));
  const part = strength > 0 ? rgb.map((n) => n / strength) : [0, 0, 0];
  return {
    colour: `#${part.map((n) => encoded(n).toString(16).padStart(2, '0')).join('')}`,
    strength,
  };
}

export const joined = (colour: string, strength: number): [number, number, number] =>
  [1, 3, 5].map((at) => decoded(Number.parseInt(colour.slice(at, at + 2), 16)) * strength) as [
    number,
    number,
    number,
  ];

/** A step that suits a value: a hundredth of what it is, as a round number. */
const stepFor = (value: number): number => {
  const size = Math.abs(value);
  return size === 0 ? 0.01 : 10 ** Math.floor(Math.log10(size) - 1);
};

const rounded = (value: number): number => Number(value.toPrecision(5));
const asCode = (value: LiveValue): string =>
  Array.isArray(value)
    ? `[${value.map((n: number) => rounded(n)).join(', ')}]`
    : typeof value === 'number'
      ? String(rounded(value))
      : JSON.stringify(value);

export interface LivePanel {
  readonly element: HTMLElement;
  /** Show a thing that was pointed at among what is drawn. */
  choose(key: string | null): void;
  readonly eye: LiveEye | null;
}

export function livePanel(
  running: Running,
  calls: {
    /** Write the values of a group back to the file they came from. */
    readonly keep: (group: LiveGroup) => Promise<void>;
  },
): LivePanel {
  const air = h('div', { class: 'rows' });
  const picture = h('div', { class: 'rows' });
  const drawn = h('div', { class: 'live-draws' });
  const groups = h('div');
  const body = h('div', { class: 'live' });
  const airChanged = new Map<string, LiveValue>();
  const dialChanged = new Map<string, readonly number[]>();
  let airNow: Readonly<Record<string, LiveValue>> = {};
  let dialsNow: Readonly<Record<string, readonly number[]>> = {};
  let drawsNow: readonly LiveDraw[] = [];
  let groupsNow: readonly LiveGroup[] = [];
  let eye: LiveEye | null = null;
  let only: string | null = null;
  let chosen: string | null = null;
  const offsets = new Map<string, readonly [number, number, number]>();

  const control = (
    name: string,
    value: LiveValue,
    about: { readonly min?: number; readonly max?: number; readonly step?: number },
    set: (value: LiveValue) => void,
  ): Node => {
    if (typeof value === 'number')
      return numberField(value, { label: name, step: stepFor(value), ...about }, (next) =>
        set(next),
      );
    if (typeof value === 'boolean') return toggleField(value, name, set);
    if (typeof value === 'string')
      return textField(value, name, (next, live) => !live && set(next));
    if (!isRow(value)) return h('span');
    if (isColour(name, value)) {
      let { colour, strength } = apart(value);
      const well = h('input', {
        class: 'color-well',
        attrs: { type: 'color', value: colour, 'aria-label': `${name}, its colour` },
      });
      well.addEventListener('input', () => ((colour = well.value), set(joined(colour, strength))));
      return h(
        'div',
        { class: 'live-colour' },
        well,
        numberField(
          strength,
          { label: `${name}, how strong`, min: 0, step: stepFor(strength) },
          (next) => ((strength = next), set(joined(colour, strength))),
        ),
      );
    }
    if (value.length === 3)
      return vectorField(value, { label: name, step: stepFor(Math.max(...value)) }, (next) =>
        set(next),
      );
    const all = [...value];
    return h(
      'div',
      { class: 'vector' },
      all.map((one, i) =>
        numberField(one, { label: `${name} ${i + 1}`, step: stepFor(one), ...about }, (next) => {
          all[i] = next;
          set([...all]);
        }),
      ),
    );
  };

  const drawAir = soon(() => {
    fill(
      air,
      Object.entries(airNow).map(([field, value]) =>
        row(
          { label: saidName(field), help: field },
          control(field, value, {}, (next) => {
            airChanged.set(field, next);
            running.ask({ ask: 'air', field, value: next });
          }),
          Array.isArray(value) && !isColour(field, value),
          airChanged.has(field),
          () => {
            airChanged.delete(field);
            running.ask({ ask: 'air', field, value: null });
            shownAir = '';
          },
        ),
      ),
      Object.keys(airNow).length === 0
        ? h('p', { class: 'empty' }, 'Nothing was drawn yet.')
        : null,
    );
  }, air);

  const drawPicture = soon(() => {
    fill(
      picture,
      Object.entries(dialsNow).map(([name, values]) =>
        values.map((value, i) =>
          row(
            {
              label: DIALS[name]?.[i] ?? `${saidName(name)} ${i + 1}`,
              help: `${name}, value ${i + 1}`,
            },
            control(name, value, { min: 0 }, (next) => {
              const all = [...(dialChanged.get(name) ?? values)];
              all[i] = Number(next);
              dialChanged.set(name, all);
              running.ask({ ask: 'dial', name, values: all });
            }),
            false,
            dialChanged.has(name) && i === 0,
            () => {
              dialChanged.delete(name);
              running.ask({ ask: 'dial', name, values: null });
              shownDials = '';
            },
          ),
        ),
      ),
      Object.keys(dialsNow).length === 0
        ? h('p', { class: 'empty' }, 'The game turns none of these while it runs.')
        : null,
    );
  }, picture);

  const drawDraws = soon(() => {
    const find = search.value.trim().toLowerCase();
    const shown = drawsNow.filter((one) => one.label.toLowerCase().includes(find));
    fill(
      drawn,
      shown.slice(0, 400).map((one) => {
        const line = h(
          'div',
          {
            class: `live-draw${one.key === chosen ? ' is-on' : ''}${one.hidden ? ' is-hidden' : ''}`,
          },
          h(
            'button',
            {
              class: 'live-name',
              title: one.call,
              on: { click: () => ((chosen = one.key === chosen ? null : one.key), drawDraws()) },
            },
            h('span', null, one.label),
            h(
              'small',
              null,
              `${one.count > 1 ? `${one.count} × ` : ''}${one.triangles === null ? '' : one.triangles.toLocaleString('en')}`,
            ),
          ),
          h(
            'button',
            {
              class: 'tool',
              title: only === one.key ? 'Everything again' : 'This and nothing else',
              attrs: { 'aria-pressed': String(only === one.key) },
              on: {
                click: () => {
                  only = only === one.key ? null : one.key;
                  running.ask({ ask: 'only', key: only });
                },
              },
            },
            icon('select', 13),
          ),
          h(
            'button',
            {
              class: 'tool',
              title: one.hidden ? 'Show it' : 'Hide it',
              on: {
                click: () => running.ask({ ask: 'hide', key: one.key, hidden: !one.hidden }),
              },
            },
            icon(one.hidden ? 'eyeOff' : 'eye', 13),
          ),
        );
        if (one.key !== chosen) return line;
        const at = offsets.get(one.key) ?? [0, 0, 0];
        return h(
          'div',
          null,
          line,
          h(
            'div',
            { class: 'rows' },
            row(
              {
                label: 'Move by',
                help: 'Metres, to try a place. The game has it where it has it.',
              },
              vectorField(at, { label: 'Move by', step: 0.05 }, (next) => {
                offsets.set(one.key, next);
                running.ask({ ask: 'move', key: one.key, by: next });
              }),
              true,
              offsets.has(one.key),
              () => {
                offsets.delete(one.key);
                running.ask({ ask: 'move', key: one.key, by: null });
                drawDraws();
              },
            ),
          ),
        );
      }),
      shown.length > 400 ? h('p', { class: 'empty' }, `And ${shown.length - 400} more.`) : null,
    );
    total.textContent = `${drawsNow.reduce((sum, one) => sum + one.count, 0)} draws of ${drawsNow.length} things`;
  }, drawn);

  const drawGroups = soon(() => {
    fill(
      groups,
      groupsNow.map((group) =>
        section(group.name, 'settings', [
          h(
            'div',
            { class: 'rows' },
            Object.entries(group.values).map(([name, value]) =>
              row(
                { label: saidName(name), help: group.about[name]?.help ?? name },
                control(name, value, group.about[name] ?? {}, (next) =>
                  running.ask({ ask: 'value', group: group.name, name, value: next }),
                ),
                Array.isArray(value) && !isColour(name, value),
              ),
            ),
          ),
          h(
            'div',
            { class: 'live-do' },
            h(
              'button',
              {
                class: 'button is-small',
                on: {
                  click: () =>
                    void calls
                      .keep(group)
                      .then(() => tell(`${group.file ?? 'The code'} has these values now.`, 'good'))
                      .catch((error: unknown) =>
                        tell(error instanceof Error ? error.message : String(error), 'bad'),
                      ),
                },
              },
              group.file === null
                ? 'Keep in the code'
                : `Keep in ${group.file.slice(group.file.lastIndexOf('/') + 1)}`,
            ),
            group.file === null ? copyButton(() => codeOf(Object.entries(group.values))) : null,
          ),
        ]),
      ),
    );
  }, groups);

  const codeOf = (entries: Iterable<readonly [string, LiveValue]>): string =>
    `{\n${[...entries].map(([name, value]) => `  ${name}: ${asCode(value)},`).join('\n')}\n}`;
  const copyButton = (code: () => string | null): HTMLElement =>
    h(
      'button',
      {
        class: 'button is-small',
        on: {
          click: () => {
            const text = code();
            if (text === null) tell('Nothing was changed here.');
            else
              void navigator.clipboard
                .writeText(text)
                .then(() => tell('Copied, to paste into the code.', 'good'))
                .catch(() => tell('This browser does not let a page copy.', 'bad'));
          },
        },
      },
      icon('copy', 13),
      'Copy as code',
    );

  const section = (
    title: string,
    face: Parameters<typeof icon>[0],
    inside: Child,
    open = true,
  ): HTMLElement =>
    h(
      'details',
      { class: 'live-part', attrs: { open } },
      h('summary', null, icon('right', 13), icon(face, 15), h('h3', null, title)),
      inside,
    );

  const search = h('input', {
    class: 'field',
    attrs: {
      type: 'search',
      placeholder: 'Find what is drawn',
      'aria-label': 'Find what is drawn',
    },
    on: { input: () => drawDraws() },
  });
  const total = h('small', { class: 'empty' });
  const none = h(
    'div',
    { class: 'live-none' },
    h('p', null, h('b', null, 'The game is not being listened to.')),
    ...(COMMAND === null
      ? [
          h(
            'p',
            { class: 'empty' },
            'Its light, its picture and everything it draws can be turned here once it runs for the studio, which the next release of the engine has a command for. Its files, its code and the agent need nothing.',
          ),
        ]
      : [
          h(
            'p',
            { class: 'empty' },
            'Run this in the project’s folder, in place of its own command, and its light, its picture and everything it draws are here to turn. Nothing is written to the project.',
          ),
          h('pre', { class: 'live-command' }, COMMAND),
        ]),
  );
  const parts = h(
    'div',
    { hidden: true },
    groups,
    section('Light and air', 'sun', [
      air,
      h(
        'div',
        { class: 'live-do' },
        copyButton(() => (airChanged.size === 0 ? null : codeOf(airChanged))),
      ),
    ]),
    section('Picture', 'palette', [
      picture,
      h(
        'div',
        { class: 'live-do' },
        copyButton(() =>
          dialChanged.size === 0
            ? null
            : [...dialChanged]
                .map(([name, values]) => `renderer.${name}(${values.map(rounded).join(', ')});`)
                .join('\n'),
        ),
      ),
    ]),
    section('What is drawn', 'layers', [h('div', { class: 'live-find' }, search, total), drawn]),
  );
  fill(body, none, parts);

  let shownAir = '';
  let shownDials = '';
  let shownDraws = '';
  let shownGroups = '';
  const differs = (was: string, now: unknown): string | null => {
    const said = JSON.stringify(now, (_, one: unknown) =>
      typeof one === 'number' ? Number(one.toPrecision(4)) : one,
    );
    return said === was ? null : said;
  };
  running.on('hello', () => {
    none.hidden = true;
    parts.hidden = false;
    /* The page was loaded again, and knows nothing of what was changed. */
    for (const [field, value] of airChanged) running.ask({ ask: 'air', field, value });
    for (const [name, values] of dialChanged) running.ask({ ask: 'dial', name, values });
    offsets.clear();
    only = null;
  });
  running.on('frame', (said) => {
    eye = said.eye;
    airNow = said.air;
    dialsNow = said.dials;
    drawsNow = said.draws;
    groupsNow = said.groups;
    const [a, d, w, g] = [
      differs(shownAir, airNow),
      differs(shownDials, dialsNow),
      differs(shownDraws, [drawsNow, only]),
      differs(shownGroups, groupsNow),
    ];
    if (a !== null) {
      shownAir = a;
      drawAir();
    }
    if (d !== null) {
      shownDials = d;
      drawPicture();
    }
    if (w !== null) {
      shownDraws = w;
      drawDraws();
    }
    if (g !== null) {
      shownGroups = g;
      drawGroups();
    }
  });

  return {
    element: body,
    get eye() {
      return eye;
    },
    choose: (key) => {
      chosen = key;
      if (key === null) tell('Nothing the engine drew as a mesh is there.');
      search.value = '';
      drawDraws();
      requestAnimationFrame(() =>
        requestAnimationFrame(() =>
          drawn.querySelector('.is-on')?.scrollIntoView({ block: 'center' }),
        ),
      );
    },
  };
}

/** How fast time goes, to choose from. */
export const ratesMenu = (button: Element, now: number, set: (rate: number) => void): void =>
  void openMenu(
    under(button),
    (
      [
        [0.1, 'A tenth'],
        [0.25, 'A quarter'],
        [0.5, 'Half'],
        [1, 'As it is'],
        [2, 'Twice'],
      ] as const
    ).map(([rate, label]) => ({ label, checked: rate === now, act: () => set(rate) })),
  );
