/** Components of a game's own, written in its code and shown by the editor like ours. */
import type { ComponentKind } from '../project/componentTable.ts';
import type { Field, FieldKind } from '../project/fields.ts';
import type { FieldValue } from '../project/types.ts';

/** A field with no name yet: the key it is written under is its name. */
export type OwnField = Omit<Field, 'name' | 'label'> & { readonly label?: string };

type Extra = Partial<Omit<OwnField, 'kind' | 'default' | 'help'>>;

const of =
  <T extends FieldValue>(kind: FieldKind) =>
  (value: T, help = '', extra: Extra = {}): OwnField => ({ kind, default: value, help, ...extra });

type Vec3 = readonly [number, number, number];

/** What a setting can be. `field.number(2, 'Metres a second.', { min: 0, max: 20 })`. */
export const field = {
  number: of<number>('number'),
  integer: of<number>('integer'),
  toggle: of<boolean>('toggle'),
  text: of<string>('text'),
  longtext: of<string>('longtext'),
  /** `#rrggbb`. */
  color: of<string>('color'),
  vector: (value: Vec3, help = '', extra: Extra = {}): OwnField =>
    of<FieldValue>('vector')([...value], help, extra),
  /** A file of the game. `{ asset: 'model' }` says which kind. */
  asset: of<string | null>('asset'),
  /** A sound the engine makes, `none`, or a file. `sounds(play, thing.text('mine', 'sound'), 0.5, play.place(thing))` plays it. */
  sound: of<string>('sound'),
  /** Another thing in the scene, by its id: `play.find(id, thing)`. */
  entity: of<string | null>('entity'),
  prefab: of<string | null>('prefab'),
  scene: of<string | null>('scene'),
  timeline: of<string | null>('timeline'),
  motion: of<string | null>('motion'),
  /** Something a player can press, by its name. */
  action: of<string | null>('action'),
  variable: of<string | null>('variable'),
  tag: of<string | null>('tag'),
  /** One of a few, written `{ value: 'Label' }`. */
  choice: (
    options: Readonly<Record<string, string>>,
    value: string,
    help = '',
    extra: Extra = {},
  ): OwnField => ({
    kind: 'choice',
    default: value,
    help,
    options: Object.entries(options).map(([key, label]) => ({ value: key, label })),
    ...extra,
  }),
} as const;

const spaced = (name: string): string =>
  name
    .replace(/([a-z0-9])([A-Z])/g, (_, a: string, b: string) => `${a} ${b.toLowerCase()}`)
    .replace(/^./, (one) => one.toUpperCase());

/**
 * A component of the game's own. Its name starts with a small letter and is one that none of ours has. The inspector draws
 * its fields, rules and timelines can change them, and `play.having(name)` is everything that has it.
 */
export function component(
  type: string,
  about: {
    readonly label?: string;
    readonly help?: string;
    readonly fields?: Readonly<Record<string, OwnField>>;
  } = {},
): ComponentKind {
  return {
    type,
    label: about.label ?? spaced(type),
    group: 'Yours',
    help: about.help ?? 'Made by this game’s own code.',
    fields: Object.entries(about.fields ?? {}).map(([name, one]) => ({
      ...one,
      name,
      label: one.label ?? spaced(name),
    })),
  };
}
