/**
 * What a page of a menu has on it, as data: a title, a pause, a settings page and the credits are each a list of rows, and which look they have is somebody else's.
 *
 * A setting is a name, a way to read it and a way to write it, so a page of them is made from a list and shows what is so now, whoever changed it. What is ready here is what every game has: how the picture is, how loud each bus is
 * and which key does what.
 *
 * What it gives up is a page that is laid out any other way than one row under another: that is the tree's (`createUiNode`), which this is built on.
 */
import type { ActionMap } from '@driftengine/core';

/** A text, or what says it: for a game whose language may be another in a moment. */
export type MenuText = string | (() => string);
export const textOf = (text: MenuText): string => (typeof text === 'string' ? text : text());
interface Named {
  readonly label: MenuText;
  /** Not there while this says so. */
  readonly hidden?: () => boolean;
}
/** A row of a menu: to another page, something done, a choice, a slider, a switch, a key to set or a text. */
export type MenuRow =
  /** To another page, and back to the one before. */
  | (Named & { readonly kind: 'go'; readonly to: string })
  | (Named & { readonly kind: 'do'; readonly does: () => void })
  | (Named & { readonly kind: 'back' })
  | (Named & {
      readonly kind: 'switch';
      readonly get: () => boolean;
      readonly set: (on: boolean) => void;
    })
  | (Named & {
      readonly kind: 'choice';
      readonly of: readonly { readonly value: string | number; readonly label: MenuText }[];
      readonly get: () => string | number;
      readonly set: (value: string | number) => void;
    })
  | (Named & {
      readonly kind: 'slide';
      readonly from: number;
      readonly to: number;
      readonly step: number;
      readonly get: () => number;
      readonly set: (value: number) => void;
      /** What is written beside it: the share of the way in hundredths where absent. */
      readonly show?: (value: number) => string;
    })
  /** What an action is bound to, and the next key or button that is pressed once it is chosen. */
  | (Named & { readonly kind: 'bind'; readonly action: string })
  | (Named & { readonly kind: 'head' })
  | (Named & { readonly kind: 'words' });

/** A page of a menu: its title and its rows. */
export interface MenuPage {
  readonly title?: MenuText;
  readonly rows: readonly MenuRow[];
  /** It goes up by itself, as credits do: so many rows a second. */
  readonly rolls?: number;
}

/** What `MixConsole` of `@driftengine/audio` answers to, and anything else with buses by name. */
export interface BusLevels {
  bus(name: string): { readonly level: number; fadeLevel(level: number, seconds: number): void };
}

/** One slider for each bus, by the name it has for a player. `onSet` is where to keep it. */
export const soundRows = (
  mix: BusLevels,
  buses: Readonly<Record<string, MenuText>>,
  onSet?: (bus: string, level: number) => void,
): MenuRow[] =>
  Object.entries(buses).map(([name, label]) => ({
    kind: 'slide',
    label,
    from: 0,
    to: 1,
    step: 0.05,
    get: () => mix.bus(name).level,
    set: (level) => {
      mix.bus(name).fadeLevel(level, 0.06);
      onSet?.(name, level);
    },
  }));

/** One row for each action a player may bind anew, and one that puts them all back. */
export const keyRows = (
  actions: ActionMap,
  labels: Readonly<Record<string, MenuText>>,
  reset: MenuText,
  onSet?: () => void,
): MenuRow[] => [
  ...Object.entries(labels).map(([action, label]): MenuRow => ({ kind: 'bind', label, action })),
  {
    kind: 'do',
    label: reset,
    does: () => {
      actions.resetToDefaults();
      onSet?.();
    },
  },
];

/** How good the picture is, by the names a game has for its levels, with one that leaves it to the device where there is a governor. */
export const pictureRows = (
  label: MenuText,
  levels: readonly MenuText[],
  {
    get,
    set,
    auto,
  }: {
    readonly get: () => number;
    readonly set: (level: number) => void;
    readonly auto?: {
      readonly label: MenuText;
      readonly get: () => boolean;
      readonly set: (on: boolean) => void;
    };
  },
): MenuRow[] => [
  ...(auto === undefined
    ? []
    : [{ kind: 'switch', label: auto.label, get: auto.get, set: auto.set } as const]),
  {
    kind: 'choice',
    label,
    of: levels.map((one, value) => ({ value, label: one })),
    get,
    set: (value) => set(Number(value)),
    ...(auto === undefined ? {} : { hidden: auto.get }),
  },
];

/** The credits: a heading and who is under it, going up. */
export const creditsPage = (
  parts: Readonly<Record<string, readonly string[]>>,
  back: MenuText,
  title?: MenuText,
): MenuPage => ({
  ...(title === undefined ? {} : { title }),
  rolls: 1.1,
  rows: [
    ...Object.entries(parts).flatMap(([head, names]): MenuRow[] => [
      { kind: 'head', label: head },
      ...names.map((label): MenuRow => ({ kind: 'words', label })),
    ]),
    { kind: 'back', label: back },
  ],
});
