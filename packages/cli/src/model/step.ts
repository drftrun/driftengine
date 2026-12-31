/**
 * A change to a model, as data: `{ "do": "turn", "what": "door", "by": [0, 90, 0] }`.
 *
 * The workshop's buttons, `driftengine model` and an agent's tool all send these and nothing else, so what one of them can do the others
 * can, undoing is leaving the last one out, and a list of them can be gone through again when a model was exported anew. Every step says
 * what it takes, and from that come its form in the workshop, its schema for an agent and what is said of a mistake.
 *
 * Nothing in this folder knows a disk or a page: what only a host can do is handed in as `ModelHands`.
 */
import type { DrftSource, DrftTextureSource, MeshData } from '@driftengine/drft';
import { Refusal } from '../task.ts';

export type Triple = readonly [number, number, number];

/** A model that is worked on: everything a `.drft` is written from. */
export type Model = DrftSource;

interface About {
  readonly about: string;
  /** What it has to be, where a step makes no sense without it. */
  readonly needed?: true;
  /** What it is where nobody says: what a form shows, what a schema says and what the step then has, in one place. */
  readonly otherwise?: unknown;
}
export type Field = About &
  (
    | { readonly kind: 'text' | 'colour' | 'flag' | 'file' }
    /** Which parts, by name: `door`, `door*`, `material:oak`, `#3`, or several of them. */
    | { readonly kind: 'parts' }
    | {
        readonly kind: 'number';
        readonly least?: number;
        readonly most?: number;
        readonly unit?: string;
      }
    | { readonly kind: 'triple'; readonly unit?: string }
    | { readonly kind: 'choice'; readonly of: readonly string[] }
    /** Numbers in a row, so many to a point. */
    | { readonly kind: 'points'; readonly each: 1 | 2 | 3 }
    /** Anything a step reads by itself: a record, a plan. */
    | { readonly kind: 'any' }
  );

export type Fields = Readonly<Record<string, Field>>;

type Of<F extends Field> = F extends { readonly kind: 'number' }
  ? number
  : F extends { readonly kind: 'triple' | 'colour' }
    ? Triple
    : F extends { readonly kind: 'flag' }
      ? boolean
      : F extends { readonly kind: 'choice'; readonly of: readonly (infer One)[] }
        ? One
        : F extends { readonly kind: 'points' }
          ? readonly number[]
          : F extends { readonly kind: 'parts' }
            ? string | readonly string[]
            : F extends { readonly kind: 'any' }
              ? unknown
              : string;
type Sure = { readonly needed: true } | { readonly otherwise: {} };
export type Given<F extends Fields> = {
  readonly [K in keyof F as F[K] extends Sure ? K : never]: Of<F[K]>;
} & {
  readonly [K in keyof F as F[K] extends Sure ? never : K]?: Of<F[K]>;
};

/** What only whoever hosts this can do. A step that needs one that is not there says so. */
export interface ModelHands {
  /** The bytes of a file that a step names. */
  readonly read?: (file: string) => Promise<Uint8Array>;
  /** The same picture with neither side longer than `most`, or null where it is no longer already. */
  readonly shrink?: (picture: DrftTextureSource, most: number) => Promise<DrftTextureSource | null>;
  /** Texels as the bytes of a PNG. */
  readonly png?: (
    width: number,
    height: number,
    rgba: Uint8Array,
  ) => Promise<Uint8Array> | Uint8Array;
  /** Another model, of any format, opened. */
  readonly open?: (file: string) => Promise<Model>;
  /** A picture as four bytes for each of its texels. */
  readonly texels?: (picture: DrftTextureSource) => Promise<{
    readonly rgba: Uint8Array;
    readonly width: number;
    readonly height: number;
  }>;
  /** The model with light baked into it. */
  readonly light?: (model: Model, plan: unknown) => Promise<Model>;
  /** Somebody should know, and nothing is wrong. */
  readonly note?: (line: string) => void;
}

export interface Step<F extends Fields = Fields> {
  readonly name: string;
  readonly group: 'whole' | 'parts' | 'shape' | 'add' | 'surface' | 'people' | 'movement' | 'use';
  /** One line, as it stands on its button. */
  readonly title: string;
  readonly about: string;
  /** It takes long and changes how a model looks from near by, and nothing of its shape: left out where somebody only wants to see the cut. */
  readonly isSlow?: true;
  readonly fields: F;
  readonly example: Readonly<Record<string, unknown>>;
  run(model: Model, given: Given<F>, hands: ModelHands): Model | Promise<Model>;
}

/* Its fields are known where it is written, and forgotten in a list of steps that are each another. */
export const defineStep = <const F extends Fields>(step: Step<F>): Step => step as unknown as Step;

/** A step as somebody wrote it. */
export type Told = { readonly do: string } & Readonly<Record<string, unknown>>;

/** `#8a5a33` as light, which is what a picture is worked out in. Three numbers are taken for light already. */
export function colourOf(said: unknown): Triple | null {
  if (typeof said === 'string') {
    const hex = /^#([0-9a-f]{6})$/i.exec(said.trim())?.[1];
    if (hex === undefined) return null;
    return [0, 2, 4].map((at) => {
      const c = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as unknown as Triple;
  }
  return tripleOf(said);
}
const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const tripleOf = (said: unknown): Triple | null =>
  Array.isArray(said) && said.length === 3 && said.every(isNumber)
    ? (said as unknown as Triple)
    : null;

/** One value as its field wants it, or a refusal that says what it should have been. */
function taken(field: Field, name: string, said: unknown): unknown {
  const refuse = (wants: string): never => {
    throw new Refusal(`"${name}" is ${JSON.stringify(said)?.slice(0, 60)}`, {
      fix: `It is ${wants}: ${field.about}`,
    });
  };
  switch (field.kind) {
    case 'number': {
      const { least = -Infinity, most = Infinity } = field;
      if (!isNumber(said) || said < least || said > most)
        return refuse(
          `a number${least > -Infinity ? ` from ${least}` : ''}${most < Infinity ? ` to ${most}` : ''}`,
        );
      return said;
    }
    case 'triple':
      return tripleOf(said) ?? refuse('three numbers, as [0, 1.5, 0]');
    case 'colour':
      return colourOf(said) ?? refuse('a colour, as "#8a5a33", or three numbers of light');
    case 'flag':
      return typeof said === 'boolean' ? said : refuse('true or false');
    case 'choice':
      return typeof said === 'string' && field.of.includes(said)
        ? said
        : refuse(`one of ${field.of.join(', ')}`);
    case 'points':
      return Array.isArray(said) &&
        said.length > 0 &&
        said.length % field.each === 0 &&
        said.every(isNumber)
        ? said
        : refuse(`numbers in a row, ${field.each} to a point`);
    case 'parts':
      return typeof said === 'string' ||
        (Array.isArray(said) && said.every((one) => typeof one === 'string'))
        ? said
        : refuse('the name of a part, or several');
    case 'any':
      return said;
    default:
      return typeof said === 'string' && said !== '' ? said : refuse('words');
  }
}

/** What a step was told, checked: a name it does not know is a mistake and never passed over. */
export function checked(step: Step, told: Told): Readonly<Record<string, unknown>> {
  const { do: _, ...rest } = told;
  const out: Record<string, unknown> = {};
  for (const [name, said] of Object.entries(rest)) {
    const field = step.fields[name];
    if (field === undefined)
      throw new Refusal(`"${step.name}" takes no "${name}"`, {
        fix: `It takes ${Object.keys(step.fields).join(', ')}`,
      });
    out[name] = taken(field, name, said);
  }
  for (const [name, field] of Object.entries(step.fields)) {
    if (out[name] === undefined && field.otherwise !== undefined)
      out[name] = taken(field, name, field.otherwise);
    if (field.needed === true && out[name] === undefined)
      throw new Refusal(`"${step.name}" needs "${name}"`, {
        fix: `${field.about}, as in ${JSON.stringify({ do: step.name, ...step.example })}`,
      });
  }
  return out;
}

/** A mesh of a model that is worked on. Copies out of a kit are no mesh of their own. */
export function meshOf(model: Model, at: number): MeshData {
  const mesh = model.meshes[at];
  if (mesh === undefined) throw new Refusal(`There is no part ${at}`);
  if (!('positions' in mesh))
    throw new Refusal('This part is copied together out of a kit of pieces', {
      fix: 'Change its pieces, or the model it was made from',
    });
  return mesh;
}
