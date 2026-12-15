/** What two computers that play one game say to each other, and how a player's hands are packed. */
import type { EntityData, InputAction, VariableValue } from '../project/types.ts';
import type { Cue } from '../runtime/cues.ts';
import type { InputFrame } from '../runtime/input.ts';
import { NO_INPUT } from '../runtime/input.ts';
import type { Shot } from '../runtime/makers.ts';
import type { Reader, Writer } from './bytes.ts';
import type { News, Whole } from './told.ts';

/** Goes up when one computer could no longer follow what another says. */
export const TALK = 1;

/** Steps from one message of places to the next: thirty a second. */
export const EVERY = 2;

/** From the one who runs the game. */
export type FromHost =
  | {
      readonly k: 'open';
      readonly scene: string;
      readonly seed: number;
      readonly you: number;
      readonly whole: Whole;
      /** Which time a scene was opened this is, so that what is still on its way from the last one is known. */
      readonly time: number;
    }
  | { readonly k: 'news'; readonly time: number; readonly news: News }
  | {
      readonly k: 'order';
      readonly time: number;
      readonly n: number;
      readonly what: 'put' | 'shove' | 'face';
      readonly at: readonly [number, number, number];
      readonly turn: readonly number[];
      /** How many times this player was put somewhere: places from before that are not heard. */
      readonly put: number;
    }
  | { readonly k: 'start'; readonly seed: number; readonly scene: string };

/** From somebody who plays along. What is left out did not happen. */
export interface FromGuest {
  readonly k: 'did';
  readonly time: number;
  readonly pressed?: readonly string[];
  readonly clicked?: readonly number[];
  readonly said?: readonly string[];
  readonly shots?: readonly { readonly by: number; readonly shot: Shot }[];
  /** A shot by its name, what it hit, and where it was. */
  readonly hits?: readonly (readonly [string, number, number, number, number])[];
  readonly cues?: readonly Cue[];
}

/** The kinds of fast message, by their first byte. */
export const PLACES = 1;
export const HANDS = 2;
export const INPUTS = 3;
export const BUNDLE = 4;

/** The names of what can be pressed, in an order both sides have from the same file. */
export function handsOf(inputs: Readonly<Record<string, InputAction>>): {
  readonly sticks: readonly string[];
  readonly buttons: readonly string[];
} {
  const names = Object.keys(inputs).sort();
  return {
    sticks: names.filter((name) => inputs[name]?.kind === 'stick'),
    buttons: names.filter((name) => inputs[name]?.kind === 'button'),
  };
}
export type Hands = ReturnType<typeof handsOf>;

const bits = (to: Writer, names: readonly string[], on: ReadonlySet<string>): void => {
  for (let i = 0; i < names.length; i += 8) {
    let byte = 0;
    for (let k = 0; k < 8; k += 1) if (on.has(names[i + k] ?? '')) byte |= 1 << k;
    to.u8(byte);
  }
};
const readBits = (from: Reader, names: readonly string[]): Set<string> => {
  const on = new Set<string>();
  for (let i = 0; i < names.length; i += 8) {
    const byte = from.u8();
    for (let k = 0; k < 8; k += 1) {
      const name = names[i + k];
      if (name !== undefined && (byte & (1 << k)) !== 0) on.add(name);
    }
  }
  return on;
};

const TURN = 10_000;
const wrapped = (radians: number): number => Math.atan2(Math.sin(radians), Math.cos(radians));

/** Sticks, what is held, and which way they look. */
export function writeHands(
  to: Writer,
  hands: Hands,
  input: InputFrame,
  yaw: number,
  pitch: number,
): void {
  for (const name of hands.sticks) {
    const [x, y] = input.sticks[name] ?? [0, 0];
    to.i8(Math.round(Math.max(-1, Math.min(1, x)) * 127));
    to.i8(Math.round(Math.max(-1, Math.min(1, y)) * 127));
  }
  bits(to, hands.buttons, input.held);
  to.i16(Math.round(wrapped(yaw) * TURN));
  to.i16(Math.round(wrapped(pitch) * TURN));
}

export interface Read {
  readonly input: InputFrame;
  readonly yaw: number;
  readonly pitch: number;
}

export function readHands(from: Reader, hands: Hands): Read {
  const sticks: Record<string, readonly [number, number]> = {};
  for (const name of hands.sticks) sticks[name] = [from.i8() / 127, from.i8() / 127];
  const held = readBits(from, hands.buttons);
  return {
    input: { ...NO_INPUT, sticks, held },
    yaw: from.i16() / TURN,
    pitch: from.i16() / TURN,
  };
}

export const writePressed = (to: Writer, hands: Hands, pressed: ReadonlySet<string>): void =>
  bits(to, hands.buttons, pressed);
export const readPressed = (from: Reader, hands: Hands): Set<string> =>
  readBits(from, hands.buttons);

export type { EntityData, VariableValue };
