/** What a step takes, as controls: made from what the step says of itself, so one that is added has its form already. */
import type { Field, Step, Told } from '@driftengine/cli/model';
import {
  choiceField,
  colorField,
  numberField,
  row,
  textField,
  toggleField,
  vectorField,
} from '../ui/controls.ts';
import { h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';

/** A field's name as words: `both-sides` is "Both sides". */
export const worded = (name: string): string =>
  name.replace(/-/g, ' ').replace(/^./, (one) => one.toUpperCase());

const numbersOf = (text: string): number[] | null => {
  const found = text
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map(Number);
  return found.length > 0 && found.every(Number.isFinite) ? found : null;
};

export interface FormHands {
  /** The names of the model's parts, to choose from. */
  readonly parts: () => readonly string[];
  /** Bring a file into the project and answer what it is called there. */
  readonly file: (kind: string) => Promise<string | null>;
}

/**
 * One control for each field, over what is already said. What nobody touched is left out of what is told, so the step does there what it
 * does by itself; the way it looks when it is empty says what that is.
 */
export function formOf(
  step: Step,
  said: Record<string, unknown>,
  hands: FormHands,
  changed: () => void,
  /** What the chosen part is like now, for what changes only what is said. */
  now: Readonly<Record<string, unknown>> = {},
  leaves: readonly string[] = [],
): HTMLElement[] {
  const set = (name: string, value: unknown): void => {
    if (value === undefined) delete said[name];
    else said[name] = value;
    changed();
  };
  return Object.entries(step.fields)
    .filter(([name]) => !leaves.includes(name))
    .map(([name, field]) => {
      const about = {
        label: worded(name),
        help: field.about,
        ...('unit' in field && field.unit !== undefined ? { unit: field.unit } : {}),
      };
      const isSet = said[name] !== undefined;
      /* What is shown is what is done: what was said, or what the step has by itself. Where that hangs on something else, it says so. */
      const shown =
        said[name] ??
        now[name] ??
        field.otherwise ??
        (field.needed === true ? step.example[name] : undefined);
      const isWide =
        field.kind === 'triple' ||
        field.kind === 'points' ||
        field.kind === 'parts' ||
        field.kind === 'any';
      const made = row(
        about,
        controlOf(name, field, shown, isSet, hands, (value) => set(name, value)),
        isWide,
        isSet && field.needed !== true,
        () => set(name, undefined),
      );
      made.title = field.about;
      return made;
    });
}

function controlOf(
  name: string,
  field: Field,
  value: unknown,
  isSet: boolean,
  hands: FormHands,
  set: (value: unknown) => void,
): HTMLElement {
  const label = worded(name);
  if (value === undefined && ['number', 'triple', 'colour'].includes(field.kind))
    return h(
      'button',
      {
        class: 'pick is-empty',
        attrs: { type: 'button', 'aria-label': `${label}: as it comes` },
        title: 'Say it',
        on: {
          click: () =>
            set(
              field.kind === 'number'
                ? Math.max(('least' in field ? field.least : undefined) ?? 0, 0)
                : field.kind === 'triple'
                  ? [0, 0, 0]
                  : '#8a8a8a',
            ),
        },
      },
      h('span', null, 'As it comes'),
      icon('add', 12),
    );
  switch (field.kind) {
    case 'number':
      return numberField(
        typeof value === 'number' ? value : 0,
        {
          label,
          ...(field.least === undefined ? {} : { min: field.least }),
          ...(field.most === undefined ? {} : { max: field.most }),
          ...(field.unit === undefined ? {} : { unit: field.unit }),
          step: stepFor(field),
        },
        (next, live) => !live && set(next),
      );
    case 'triple':
      return vectorField(
        Array.isArray(value) ? (value as number[]) : [0, 0, 0],
        {
          label,
          step: field.unit === '°' ? 5 : 0.05,
          ...(field.unit === undefined ? {} : { unit: field.unit }),
        },
        (next, live) => !live && set([...next]),
      );
    case 'colour':
      return colorField(
        typeof value === 'string' ? value : '#8a8a8a',
        label,
        (next, live) => !live && set(next),
      );
    case 'flag':
      return toggleField(value === true, label, (next) => set(next));
    case 'choice':
      return choiceField(
        typeof value === 'string' ? value : '',
        [
          ...(field.needed === true || field.otherwise !== undefined
            ? []
            : [{ value: '', label: 'As it comes' }]),
          ...field.of.map((one) => ({ value: one, label: worded(one) })),
        ],
        label,
        (next) => set(next === '' ? undefined : next),
      );
    case 'parts':
      return textField(
        isSet ? [value].flat().join(', ') : '',
        label,
        (next, live) => !live && set(next.trim() === '' ? undefined : next.trim()),
        false,
        'What is chosen',
      );
    case 'points': {
      const input = textField(
        Array.isArray(value) ? value.join(', ') : '',
        label,
        (next, live) => !live && set(numbersOf(next) ?? undefined),
        true,
        Array.isArray(value) ? value.join(', ') : '0, 0, 1, 0',
      );
      return input;
    }
    case 'any':
      return textField(
        isSet ? JSON.stringify(value) : '',
        label,
        (next, live) => {
          if (live) return;
          try {
            set(next.trim() === '' ? undefined : JSON.parse(next));
          } catch {
            set(next);
          }
        },
        true,
        '{ "sky": { "above": [0.6, 0.7, 0.9], "below": [0.2, 0.2, 0.2] } }',
      );
    case 'file': {
      const pick = h(
        'button',
        {
          class: `pick${isSet ? '' : ' is-empty'}`,
          attrs: { type: 'button' },
          on: { click: () => void hands.file(name).then((path) => path !== null && set(path)) },
        },
        h('span', null, isSet ? String(value).replace('assets/', '') : 'Choose a file'),
        icon('upload', 13),
      );
      return pick;
    }
    default:
      return textField(
        isSet ? String(value) : '',
        label,
        (next, live) => !live && set(next.trim() === '' ? undefined : next),
        false,
        typeof value === 'string' ? value : '',
      );
  }
}

const stepFor = (field: Field & { readonly kind: 'number' }): number => {
  if (field.unit === '°') return 5;
  if (field.most !== undefined && field.most <= 1) return 0.05;
  if (field.unit === 'm') return 0.05;
  return field.least !== undefined && Number.isInteger(field.least) && field.least >= 1 ? 1 : 0.1;
};

/** A step in a few words, for the list of what was done. */
const LISTED: Readonly<Record<string, readonly [one: string, more: string]>> = {
  strokes: ['stroke', 'strokes'],
  acts: ['change', 'changes'],
};
export function saidShortly(told: Told): string {
  const { do: name, what, ...rest } = told;
  const parts = what === undefined ? '' : ` ${[what].flat().join(', ')}`;
  /* What a hand did is a long list, and how long is what there is to say of it here. */
  const lists = Object.entries(rest).filter(
    ([, value]) => Array.isArray(value) && typeof value[0] === 'object',
  );
  if (lists.length > 0)
    return `${worded(name)}${parts}: ${lists.map(([key, value]) => `${(value as unknown[]).length} ${(value as unknown[]).length === 1 ? (LISTED[key]?.[0] ?? key) : (LISTED[key]?.[1] ?? key)}`).join(', ')}`;
  const more = Object.entries(rest)
    .filter(([, value]) => typeof value !== 'object' || (Array.isArray(value) && value.length <= 4))
    .slice(0, 3)
    .map(([key, value]) =>
      value === true
        ? worded(key).toLowerCase()
        : `${worded(key).toLowerCase()} ${Array.isArray(value) ? value.map((one) => (typeof one === 'number' ? Math.round(one * 100) / 100 : one)).join(' ') : String(value)}`,
    );
  return `${worded(name)}${parts}${more.length === 0 ? '' : `: ${more.join(', ')}`}`;
}
