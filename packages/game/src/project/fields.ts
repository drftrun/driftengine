/**
 * How a field is described, once: what the inspector draws, what a file may hold, and what an agent is told.
 *
 * **Data and no functions**, so a table of these crosses a worker, a server and an agent's tool list as it
 * is. A rule that needs code to check belongs in `validate.ts`, said in words a person can act on.
 */
import { EFFECTS } from './soundNames.ts';
import type { AssetKind, ComponentData, FieldValue } from './types.ts';

/** What sort of value a field holds, which decides how it is shown, checked and written about. */
export type FieldKind =
  | 'number'
  | 'integer'
  | 'toggle'
  | 'text'
  | 'longtext'
  | 'choice'
  | 'color'
  | 'vector'
  /** A list of points, for a path. */
  | 'points'
  /** A path under `assets/`. `asset` says of which kind. */
  | 'asset'
  /** A sound: the name of one the engine makes, `none`, or a path under `assets/`. */
  | 'sound'
  /** Music: the name of a tune the engine makes, `none`, or a path under `assets/`. */
  | 'music'
  /** An entity's id, or `self`, `other`, or `#tag` for everything with a tag where `many` says so. */
  | 'entity'
  | 'prefab'
  | 'scene'
  | 'timeline'
  | 'moves'
  /** One of the project's materials, by its id. */
  | 'material'
  /** Which material each part of a model wears: see `partsOf`. */
  | 'parts'
  | 'motion'
  | 'action'
  /** Something of the scene's `hud`, or one of the game's screens. */
  | 'hud'
  /** One of the game's screens, by its id. */
  | 'screen'
  /** How large a part of a screen is along one way: a number, `fit` or `grow`. */
  | 'size'
  | 'variable'
  | 'tag'
  /** A name of a component's field, `light.strength`. */
  | 'property'
  /** A number, a word or a switch, whichever the thing it is put in takes. */
  | 'any';

/** One of the answers a field can have. */
export interface FieldOption {
  readonly value: string;
  readonly label: string;
}

/** One value somebody can set: what it is called, what it starts as, and what it may be. */
export interface Field {
  readonly name: string;
  readonly label: string;
  readonly kind: FieldKind;
  readonly default: FieldValue;
  /** One sentence saying what it changes. Shown on hover, and to an agent. */
  readonly help: string;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly unit?: string;
  readonly options?: readonly FieldOption[];
  readonly asset?: AssetKind;
  /** Whether `#tag` may stand for everything with that tag. */
  readonly many?: boolean;
  /** Kept with others under one heading that opens: `Sounds`, `Effects`. */
  readonly fold?: string;
  /** Shown only while another field holds one of these values. */
  readonly when?: { readonly field: string; readonly is: readonly FieldValue[] };
  /** Has no effect once this other field names something: what it would say is said there. */
  readonly without?: string;
  /** What its parts are called, where that is the same for all of them and no file has to be asked. */
  readonly names?: readonly string[];
  /** Where nothing is said, it is what this field of the theme is. Its default is then null. */
  readonly theme?: string;
}

/** A named kind of thing with fields: a component, a rule's step, a thing on the screen. */
export interface Kind {
  readonly type: string;
  readonly label: string;
  readonly help: string;
  readonly fields: readonly Field[];
}

type Extra = Partial<Omit<Field, 'name' | 'label' | 'kind' | 'default' | 'help'>>;

const field =
  (kind: FieldKind) =>
  (name: string, label: string, value: FieldValue, help: string, extra: Extra = {}): Field => ({
    name,
    label,
    kind,
    default: value,
    help,
    ...extra,
  });

export const number = field('number');
export const integer = field('integer');
export const toggle = field('toggle');
export const text = field('text');
export const longtext = field('longtext');
export const color = field('color');
export const vector = field('vector');
export const points = field('points');
export const asset = field('asset');
export const entity = field('entity');

/** What something is heard to do. Every component that makes a noise says which, so every one can be another. */
export const noise = (
  name: string,
  label: string,
  value: string,
  help: string,
  extra: Extra = {},
): Field => field('sound')(name, label, value, help, { fold: 'Sounds', ...extra });
/** Music, which goes round for as long as what it belongs to lasts. */
export const music = field('music');
/** How loud all of them are, for a component with several. */
export const loudness = (): Field =>
  number('loud', 'Loudness', 1, 'Of its sounds. 0 is silent.', {
    min: 0,
    max: 3,
    step: 0.05,
    fold: 'Sounds',
  });
/** What something is seen to throw off as it happens. */
export const effect = (
  name: string,
  label: string,
  value: keyof typeof EFFECTS,
  help: string,
  extra: Extra = {},
): Field => choice(name, label, EFFECTS, value, help, { fold: 'Effects', ...extra });
export const effectColor = (): Field =>
  color(
    'effectColor',
    'Their colour',
    '#ffffff',
    'Of its effects. White leaves them as they are.',
    {
      fold: 'Effects',
    },
  );
export const prefab = field('prefab');
export const scene = field('scene');
export const timeline = field('timeline');
export const moves = field('moves');
export const material = field('material');
export const parts = field('parts');
export const motion = field('motion');
export const action = field('action');
export const variable = field('variable');
export const tag = field('tag');
export const property = field('property');
export const any = field('any');
export const hudItem = field('hud');
export const screen = field('screen');
export const size = field('size');

/** A choice, written `{ value: 'Label' }` in the order it is offered. */
export function choice(
  name: string,
  label: string,
  options: Readonly<Record<string, string>>,
  value: string,
  help: string,
  extra: Extra = {},
): Field {
  return {
    name,
    label,
    kind: 'choice',
    default: value,
    help,
    options: Object.entries(options).map(([key, word]) => ({ value: key, label: word })),
    ...extra,
  };
}

/** Only while `field` holds one of `is`. */
export const when = (name: string, ...is: FieldValue[]): Extra => ({ when: { field: name, is } });

const tables = new WeakMap<Kind, ComponentData>();

/** What a kind holds when a file says nothing: every field at its default. Shared, so never written to. */
export function defaultsOf(kind: Kind): Readonly<ComponentData> {
  const known = tables.get(kind);
  if (known !== undefined) return known;
  const made: ComponentData = {};
  for (const one of kind.fields) made[one.name] = one.default;
  tables.set(kind, made);
  return made;
}

/** A kind's data with the file's own over its defaults. A new object, for the runtime to keep. */
export function filled(kind: Kind, data: Readonly<ComponentData> | undefined): ComponentData {
  return { ...defaultsOf(kind), ...data };
}

/** Whether a field has any effect with the data as it is. */
export function applies(
  one: Field,
  kind: Kind,
  data: Readonly<ComponentData> | undefined,
): boolean {
  if (one.without !== undefined && (data?.[one.without] ?? null) !== null) return false;
  if (one.when === undefined) return true;
  const value = data?.[one.when.field] ?? defaultsOf(kind)[one.when.field] ?? null;
  return one.when.is.includes(value);
}
