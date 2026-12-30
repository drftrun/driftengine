/** A round of a game played by a script: see `play.mjs`. */
export interface KeyTold {
  readonly code: string;
  readonly key: string;
  readonly windowsVirtualKeyCode: number;
}
export function keyOf(code: string): KeyTold;
export function touchesBetween(
  before: ReadonlyMap<number, { x: number; y: number }>,
  after: ReadonlyMap<number, { x: number; y: number }>,
): { type: string; touchPoints: { id: number; x: number; y: number }[] }[];
/** What a pad is told to be: sticks from -1 to 1, triggers and buttons from 0 to 1 by the names of `PAD_BUTTONS`. */
export interface PadTold {
  readonly left?: readonly [number, number];
  readonly right?: readonly [number, number];
  readonly buttons?: Readonly<Record<string, number | boolean>>;
}
export const PAD_BUTTONS: readonly string[];
/** To be given to a page before its own scripts: a gamepad that is there and is told what to be. */
export function padScript(): string;
/** What tells it. */
export function padTold(pad: PadTold | null): string;
export interface Player {
  readonly page: unknown;
  readonly backend: string;
  readonly isPhone: boolean;
  ok: boolean;
  keys(...codes: string[]): Promise<void>;
  tap(code: string, frames?: number): Promise<void>;
  click(x: number, y: number): Promise<void>;
  touch(...points: ({ readonly x: number; readonly y: number } | null)[]): Promise<void>;
  pad(pad: PadTold | null): Promise<void>;
  wheel(x: number, y: number, across: number, down: number): Promise<void>;
  tilt(alpha: number, beta: number, gamma: number): Promise<void>;
  turn(): Promise<void>;
  read(expression: string): Promise<unknown>;
  until(expression: string, seconds?: number): Promise<boolean>;
  wait(seconds: number): Promise<void>;
  shoot(name: string): Promise<string>;
  check(what: string, ok: boolean, said?: string): void;
}
export function play(
  options: { readonly url: string } & Readonly<Record<string, unknown>>,
  round: (player: Player) => Promise<void>,
): Promise<boolean>;
