/**
 * What a screen shows of the game: values by their names, words with values in them, and whether a condition holds.
 *
 * Asked at every picture, so each is taken apart once, when the screen is made, and asking again compares and makes
 * nothing. Words are put together only when a value in them is another one.
 */
import type { FieldValue, RuleStep } from '../project/types.ts';
import { defaultsOf } from '../project/fields.ts';
import { ifKind } from '../project/rulesTable.ts';
import type { Play } from '../runtime/play.ts';
import { compare, filledWords } from '../runtime/rules.ts';
import { valueOn } from '../runtime/screens.ts';
import type { Thing } from '../runtime/thing.ts';

/** A name on a screen: a variable of the game, or a component and its field on the thing the screen stands on. */
export interface Named {
  readonly name: string;
  readonly type: string;
  readonly field: string;
}

export function named(name: string): Named {
  const dot = name.indexOf('.');
  return dot < 0
    ? { name, type: '', field: '' }
    : { name, type: name.slice(0, dot), field: name.slice(dot + 1) };
}

export function valueNow(play: Play, one: Named, thing: Thing | null): FieldValue | undefined {
  if (thing !== null && one.type !== '') {
    const held = valueOn(thing, one.type, one.field);
    if (held !== undefined) return held;
  }
  return play.value(one.name, play.me);
}

export const numberNow = (play: Play, one: Named, thing: Thing | null): number => {
  const value = valueNow(play, one, thing);
  return typeof value === 'number' ? value : value === true ? 1 : 0;
};

const said = (value: FieldValue): string =>
  typeof value === 'number' && !Number.isInteger(value) ? value.toFixed(1) : String(value);

/** Words with values in braces, put together again when one of them changes. */
export class Words {
  private readonly parts: (string | Named)[] = [];
  private readonly was: (FieldValue | undefined)[] = [];
  /** What stands for a name that is no variable: the key of an input, as whoever plays has it. */
  private readonly keys: string[] = [];
  private play: Play | null = null;
  text = '';

  constructor(words: string) {
    let from = 0;
    for (const found of words.matchAll(/\{([\w-]+(?:\.\w+)?)\}/g)) {
      if (found.index > from) this.parts.push(words.slice(from, found.index));
      this.parts.push(named(found[1] as string));
      from = found.index + found[0].length;
    }
    if (from < words.length) this.parts.push(words.slice(from));
  }

  /** Read the values again. Answers whether the words are others. */
  update(play: Play, thing: Thing | null): boolean {
    let other = this.play !== play;
    if (other) this.read(play);
    for (let i = 0; i < this.parts.length; i += 1) {
      const one = this.parts[i] as string | Named;
      if (typeof one === 'string') continue;
      const value = valueNow(play, one, thing);
      if (Object.is(value, this.was[i])) continue;
      this.was[i] = value;
      other = true;
    }
    return other && this.join();
  }

  /* Apart from what is asked at every picture: a function with another in it makes room for what they share when it is called. */
  private read(play: Play): void {
    this.play = play;
    this.parts.forEach((one, i) => {
      this.keys[i] = typeof one === 'string' ? one : filledWords(play, `{${one.name}}`);
    });
  }

  private join(): boolean {
    const text = this.parts
      .map((one, i) => {
        const value = this.was[i];
        return typeof one === 'string' || value === undefined || value === null
          ? (this.keys[i] as string)
          : said(value);
      })
      .join('');
    if (text === this.text) return false;
    this.text = text;
    return true;
  }
}

/** Conditions of a rule, asked of the game as it is drawn. They change nothing, which is why none of them may be chance. */
export class Checks {
  private readonly steps: readonly {
    readonly step: RuleStep;
    readonly name: Named | null;
    readonly is: string;
  }[];
  private readonly context: { self: Thing | null; other: Thing | null } = {
    self: null,
    other: null,
  };

  constructor(steps: readonly RuleStep[]) {
    this.steps = steps.flatMap((one) => {
      const kind = ifKind(one.type);
      if (kind === undefined || one.type === 'chance') return [];
      const step = { ...defaultsOf(kind), ...one } as RuleStep;
      const name = one.type === 'variable' ? named(String(step['variable'])) : null;
      return [{ step, name, is: String(step['is'] ?? '') }];
    });
  }

  /** Whether all of them hold. A variable, which is nearly every one, is a comparison; the rest ask the rules. */
  hold(play: Play, thing: Thing | null): boolean {
    for (let i = 0; i < this.steps.length; i += 1) {
      const { step, name, is } = this.steps[i] as (typeof this.steps)[number];
      if (name !== null) {
        const value = valueNow(play, name, thing);
        if (Array.isArray(value) || !compare(value as number, is, step['value'])) return false;
        continue;
      }
      this.context.self = thing;
      this.context.other = play.hero ?? null;
      if (!play.rules.holds(step, this.context)) return false;
    }
    return true;
  }
}
