/**
 * Buttons as a person says them, and whether they were pressed.
 *
 * `down, down-forward, forward + right punch` is three moments: each has to come after the last within a fifth of a
 * second or so, and the buttons of the last together. Ways are always towards the opponent and never left and right, so
 * a command is the same from either side. A press is kept for a moment, so one that comes a little before a fighter can
 * move is not lost.
 */
import { BUTTONS } from '../project/movesTable.ts';
import type { FightButton } from '../project/movesTable.ts';

const WAYS: Readonly<Record<string, readonly [forward: number, up: number]>> = {
  forward: [1, 0],
  back: [-1, 0],
  up: [0, 1],
  down: [0, -1],
  'down-forward': [1, -1],
  'down-back': [-1, -1],
  'up-forward': [1, 1],
  'up-back': [-1, 1],
};
const SHORT: Readonly<Record<string, string>> = {
  f: 'forward',
  b: 'back',
  u: 'up',
  d: 'down',
  df: 'down-forward',
  db: 'down-back',
  uf: 'up-forward',
  ub: 'up-back',
  lp: 'left punch',
  rp: 'right punch',
  lk: 'left kick',
  rk: 'right kick',
  'left-punch': 'left punch',
  'right-punch': 'right punch',
  'left-kick': 'left kick',
  'right-kick': 'right kick',
};

export interface Moment {
  readonly forward: number;
  readonly up: number;
  /** Whether a way was said at all: a move that says none is done whichever way is held. */
  readonly way: boolean;
  readonly buttons: readonly FightButton[];
}
export interface Command {
  readonly moments: readonly Moment[];
}

/** What was typed as moments, or the words that are not understood. */
export function readCommand(typed: string): Command | { readonly why: string } {
  const moments: Moment[] = [];
  for (const part of typed.toLowerCase().split(',')) {
    let way: readonly [number, number] | undefined;
    const buttons: FightButton[] = [];
    for (const raw of part.split('+')) {
      const said = raw
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/ ?(down|up) ?- ?(forward|back)/, '$1-$2');
      if (said === '')
        return {
          why:
            typed.trim() === '' ? 'It says nothing.' : 'There is nothing between two of its signs.',
        };
      const word = SHORT[said] ?? said;
      if (Object.hasOwn(WAYS, word)) way = WAYS[word];
      else if ((BUTTONS as readonly string[]).includes(word)) buttons.push(word as FightButton);
      else return { why: `“${said}” is neither a way nor one of the four buttons.` };
    }
    moments.push({ forward: way?.[0] ?? 0, up: way?.[1] ?? 0, way: way !== undefined, buttons });
  }
  if ((moments.at(-1)?.buttons.length ?? 0) === 0)
    return { why: 'It ends with no button, so nothing sets it off.' };
  return { moments };
}

/** What one player did in one step, already turned towards the opponent. */
export interface Pressed {
  readonly forward: number;
  readonly up: number;
  readonly down: ReadonlySet<FightButton>;
  readonly fresh: ReadonlySet<FightButton>;
}

const LONGEST = 64;

/** The last second of what a player did, the newest last. */
export class Presses {
  private readonly all: Pressed[] = [];
  /** How long a press waits for a fighter who cannot move yet, in steps. A fighter's own, set each step. */
  kept = 9;
  /** How far apart two moments of a command may be. */
  apart = 14;
  /** How far apart two buttons of one moment may be. */
  buttonsApart = 4;
  /** A way held for no longer than this was tapped. */
  tap = 7;

  push(one: Pressed): void {
    this.all.push(one);
    if (this.all.length > LONGEST) this.all.shift();
  }

  clear(): void {
    this.all.length = 0;
  }

  /**
   * Whether a command was just given: how long ago its last button went down, or -1. One that was answered is not answered
   * again, which is what `since` is for.
   */
  match({ moments }: Command, since = LONGEST, kept = this.kept): number {
    const { all } = this;
    const last = moments.at(-1) as Moment;
    const newest = all.length - 1;
    for (let i = newest; i >= Math.max(0, newest - Math.min(kept, since - 1)); i -= 1) {
      const now = all[i] as Pressed;
      if (!last.buttons.some((button) => now.fresh.has(button))) continue;
      if (!this.together(last, i)) continue;
      let at = i;
      let whole = true;
      for (let m = moments.length - 2; m >= 0 && whole; m -= 1) {
        const wanted = moments[m] as Moment;
        let found = -1;
        for (let k = at - 1; k >= Math.max(0, at - this.apart) && found < 0; k -= 1)
          if (this.together(wanted, k) && this.began(wanted, k)) found = k;
        whole = found >= 0;
        at = found;
      }
      if (whole) return newest - i;
    }
    return -1;
  }

  /** The buttons of one moment within a few steps of each other, and the way held. */
  private together(wanted: Moment, at: number): boolean {
    const now = this.all[at] as Pressed;
    if (wanted.way && (now.forward !== wanted.forward || now.up !== wanted.up)) return false;
    return wanted.buttons.every((button) => {
      for (let k = at; k >= Math.max(0, at - this.buttonsApart); k -= 1)
        if ((this.all[k] as Pressed).fresh.has(button)) return true;
      return false;
    });
  }

  /** A way has to have been gone to and not held since long before: forward, forward is two of them. */
  private began(wanted: Moment, at: number): boolean {
    if (!wanted.way || wanted.buttons.length > 0) return true;
    const before = this.all[at - 1];
    return before === undefined || before.forward !== wanted.forward || before.up !== wanted.up;
  }

  /** Steps a way up or down has been held, up to now. */
  heldFor(up: number): number {
    let n = 0;
    while (n < this.all.length && (this.all[this.all.length - 1 - n] as Pressed).up === up) n += 1;
    return n;
  }

  /** Let go of a way that was held for no longer than a tap. */
  tapped(up: number): boolean {
    const { all } = this;
    const newest = all.length - 1;
    if (newest < 1 || all[newest]?.up === up) return false;
    let n = 0;
    while (n <= this.tap && all[newest - 1 - n]?.up === up) n += 1;
    return n > 0 && n <= this.tap;
  }

  /** The same way twice, let go of in between: a dash, or a step aside. */
  twice(forward: number, up: number): boolean {
    const { all } = this;
    const is = (k: number): boolean =>
      (all[k] as Pressed | undefined)?.forward === forward &&
      (all[k] as Pressed | undefined)?.up === up;
    const newest = all.length - 1;
    if (newest < 2 || !is(newest) || is(newest - 1)) return false;
    let loose = false;
    for (let k = newest - 1; k >= Math.max(0, newest - this.apart); k -= 1) {
      if (!is(k)) loose = (all[k]?.forward === 0 && all[k]?.up === 0) || loose;
      else return loose;
    }
    return false;
  }
}
