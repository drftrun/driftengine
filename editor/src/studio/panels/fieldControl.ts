/** The control for any field of any table, with the project's own names to choose from. */
import type { AssetKind, Field, FieldValue, Triple } from '@driftengine/game';
import { COMPONENTS, MOTIONS, WORLD, hudKind, inputsOf, motionNamed } from '@driftengine/game';
import type { Session } from '../session.ts';
import { h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import {
  choiceField,
  colorField,
  numberField,
  pickField,
  sliderField,
  textField,
  toggleField,
  vectorField,
} from '../ui/controls.ts';
import type { Setter } from '../ui/controls.ts';
import { askName } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';

/** Every tag somebody uses, and the ones every game has. */
/** `frontKick` as somebody would say it. */
const spaced = (name: string): string =>
  name
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (one) => one.toUpperCase())
    .replace(/ ([A-Z])/g, (one) => one.toLowerCase());

export function tagsIn(session: Session): string[] {
  const tags = new Set(['player', 'enemy', 'danger', 'coin', 'shot']);
  for (const scene of Object.values(session.project.scenes))
    for (const one of Object.values(scene.entities))
      for (const tag of one.tags ?? []) tags.add(tag);
  for (const prefab of Object.values(session.project.prefabs))
    for (const one of Object.values(prefab.entities))
      for (const tag of one.tags ?? []) tags.add(tag);
  return [...tags].sort();
}

/** A field whose value is a word out of a list, or one typed that is not in it yet. */
function wordField(
  value: string,
  label: string,
  words: readonly string[],
  placeholder: string,
  set: Setter,
): HTMLElement {
  const id = `words-${Math.random().toString(36).slice(2)}`;
  const input = textField(
    value,
    label,
    (next, live) => !live && set(next, false),
    false,
    placeholder,
  ) as HTMLInputElement;
  input.setAttribute('list', id);
  return h(
    'span',
    { class: 'word' },
    input,
    h(
      'datalist',
      { id },
      words.map((one) => h('option', { attrs: { value: one } })),
    ),
  );
}

const ASSET_NAMES = {
  model: 'a model',
  image: 'a picture',
  sound: 'a sound',
  font: 'a font',
  light: 'a light profile',
} as const;

export interface ControlContext {
  readonly session: Session;
  /** Choose a file from this computer for a field that wants one. */
  readonly importFile: (kind: AssetKind) => Promise<string | null>;
  /** Whether `this` and `the one that touched it` can be said here. */
  readonly inRule?: boolean;
}

export function controlFor(
  field: Field,
  value: FieldValue,
  context: ControlContext,
  set: Setter,
): HTMLElement {
  const { session } = context;
  const { label } = field;
  const options = { min: field.min, max: field.max, step: field.step, unit: field.unit, label };
  const word = typeof value === 'string' ? value : '';
  const choose = (
    entries: readonly (readonly [string, string])[],
    placeholder: string,
  ): HTMLElement =>
    pickField(
      word === '' ? null : (entries.find(([id]) => id === word)?.[1] ?? `${word} (gone)`),
      label,
      placeholder,
      () =>
        entries.length === 0
          ? [{ heading: 'There is none yet' }]
          : entries.map(([id, name]): MenuEntry => ({
              label: name,
              checked: id === word,
              act: () => set(id, false),
            })),
      () => set(null, false),
    );

  switch (field.kind) {
    case 'number':
    case 'integer': {
      const number = typeof value === 'number' ? value : 0;
      const small =
        field.min !== undefined &&
        field.max !== undefined &&
        field.max - field.min <= 10 &&
        field.kind === 'number' &&
        field.unit === undefined;
      return small
        ? sliderField(number, options, set)
        : numberField(number, { ...options, whole: field.kind === 'integer' }, set);
    }
    case 'toggle':
      return toggleField(value === true, label, (next) => set(next, false));
    case 'choice':
      return choiceField(word, field.options ?? [], label, (next) => set(next, false));
    case 'color':
      return colorField(word || '#ffffff', label, set);
    case 'vector':
      return vectorField((value as Triple | null) ?? [0, 0, 0], options, set);
    case 'points':
      return pointsField((value as readonly Triple[] | null) ?? [], label, set);
    case 'text':
      return textField(word, label, set);
    case 'longtext':
      return textField(word, label, set, true);
    case 'asset': {
      const kind = field.asset ?? 'image';
      const files = Object.entries(session.project.assets).filter(([, one]) => one.kind === kind);
      const placeholder = `Choose ${ASSET_NAMES[kind]}`;
      return pickField(
        word === '' ? null : word.replace('assets/', ''),
        label,
        placeholder,
        () => [
          {
            label: 'From this computer…',
            icon: 'upload',
            act: () =>
              void context.importFile(kind).then((path) => path !== null && set(path, false)),
          },
          ...(files.length > 0 ? (['line'] as const) : []),
          ...files.map(([path]): MenuEntry => ({
            label: path.replace('assets/', ''),
            checked: path === word,
            act: () => set(path, false),
          })),
        ],
        () => set(null, false),
      );
    }
    case 'entity': {
      const entries: (readonly [string, string])[] = [];
      if (context.inRule === true)
        entries.push(['self', 'This one'], ['other', 'The one that touched it']);
      for (const [id, one] of Object.entries(session.entities)) entries.push([id, one.name]);
      const tags =
        field.many === true || context.inRule !== true
          ? tagsIn(session).map((tag) => [`#${tag}`, `Everything tagged ${tag}`] as const)
          : [];
      return choose([...entries, ...tags], 'Choose a thing');
    }
    case 'prefab':
      return choose(
        Object.entries(session.project.prefabs).map(([id, one]) => [id, one.name] as const),
        'Choose a prefab',
      );
    case 'scene':
      return choose(
        Object.entries(session.project.scenes).map(([id, one]) => [id, one.name] as const),
        'This one again',
      );
    case 'motion':
      return pickField(
        word === '' ? null : motionNamed(word) === undefined ? `${word}, a clip` : spaced(word),
        label,
        'By itself',
        () => [
          ...Object.keys(MOTIONS).map((name): MenuEntry => ({
            label: spaced(name),
            checked: name === word,
            act: () => set(name, false),
          })),
          'line',
          {
            label: 'A clip by its name…',
            icon: 'text',
            act: () =>
              void askName('A clip', 'Its name in the model’s file', word, 'Use it').then(
                (name) => name !== null && set(name, false),
              ),
          },
        ],
        () => set(null, false),
      );
    case 'moves':
      return choose(
        Object.entries(session.project.moves).map(([id, one]) => [id, one.name] as const),
        'All-round, twenty moves',
      );
    case 'timeline':
      return choose(
        Object.entries(session.project.timelines).map(([id, one]) => [id, one.name] as const),
        'Choose a timeline',
      );
    case 'action':
      return choose(
        Object.entries(inputsOf(session.project)).map(
          ([id, one]) => [id, one.label ?? id] as const,
        ),
        'Choose an input',
      );
    case 'hud': {
      const items =
        session.place[0] === 'scenes' ? (session.project.scenes[session.place[1]]?.hud ?? {}) : {};
      return choose(
        Object.entries(items).map(
          ([id, one]) => [id, `${hudKind(one.type)?.label ?? one.type}: ${id}`] as const,
        ),
        'Choose something on the screen',
      );
    }
    case 'variable':
      return wordField(
        word,
        label,
        Object.keys(session.project.game.variables),
        'No variable',
        set,
      );
    case 'tag':
      return wordField(word, label, tagsIn(session), 'Anything', set);
    case 'property':
      return wordField(
        word,
        label,
        [
          ...COMPONENTS.flatMap((kind) => kind.fields.map((one) => `${kind.type}.${one.name}`)),
          ...WORLD.fields.map((one) => `world.${one.name}`),
        ],
        'light.strength',
        set,
      );
    case 'any':
      return anyField(value, label, set);
    default:
      return h('span', { class: 'empty' }, field.kind);
  }
}

/** A number, a word or a switch, read from what is typed: 3 is a number, yes and no are switches, the rest is a word. */
function anyField(value: FieldValue, label: string, set: Setter): HTMLElement {
  const shown = value === true ? 'yes' : value === false ? 'no' : String(value ?? '');
  return textField(
    shown,
    label,
    (typed, live) => {
      if (live) return;
      const text = typed.trim();
      if (text === 'yes' || text === 'true') set(true, false);
      else if (text === 'no' || text === 'false') set(false, false);
      else if (text !== '' && Number.isFinite(Number(text))) set(Number(text), false);
      else set(typed, false);
    },
    false,
    'A number, a word, yes or no',
  );
}

function pointsField(points: readonly Triple[], label: string, set: Setter): HTMLElement {
  const now = points.map((one) => [...one] as Triple);
  return h(
    'div',
    { class: 'points' },
    now.map((point, i) =>
      h(
        'div',
        { class: 'point' },
        vectorField(point, { label: `${label} ${i + 1}`, step: 0.5 }, (next, live) => {
          now[i] = next;
          set([...now], live);
        }),
        h(
          'button',
          {
            class: 'tool',
            title: 'Remove this point',
            disabled: now.length <= 2,
            on: {
              click: () =>
                set(
                  now.filter((_, k) => k !== i),
                  false,
                ),
            },
          },
          icon('close', 13),
        ),
      ),
    ),
    h(
      'button',
      {
        class: 'button is-small',
        on: {
          click: () => {
            const [a, b] = [now.at(-2) ?? [0, 0, 0], now.at(-1) ?? [0, 0, 0]];
            const step = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
            set(
              [
                ...now,
                (Math.hypot(...step) < 0.1
                  ? [b[0] + 3, b[1], b[2]]
                  : [b[0] + step[0], b[1] + step[1], b[2] + step[2]]) as Triple,
              ],
              false,
            );
          },
        },
      },
      icon('add', 13),
      'Add a point',
    ),
  );
}
