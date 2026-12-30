/**
 * The choice moved by direction: up goes to what is over it, and not to what was built before it.
 *
 * The order a tree was built in is right for a list and wrong for everything beside it: a row of three buttons under a list of ten is ten steps away. So what is next is found on the screen, by where things are drawn: what lies the
 * way that is asked for, the nearest first, and what stands in line with where somebody is before what stands beside it.
 *
 * **The line is kept.** Going down a menu past one short row and on brings one back under where one began, since what is remembered is the column and not the last thing in it.
 *
 * What it gives up is an order of its own for a screen where the picture and the meaning part ways. What would make it wrong is a tree that was not laid out: it reads where things ended up.
 */
import { uiFocusOrder } from './uiFocus.ts';
import { setUiFocus } from './uiInput.ts';
import type { UiInput } from './uiInput.ts';
import type { UiNode } from './uiNode.ts';

/** A way the focus is moved. */
export type UiDirection = 'up' | 'down' | 'left' | 'right';

/** Whether it goes round at the end, and which line it keeps to. */
export interface UiSteerOptions {
  /** Past the last one it begins again at the other end. True where absent. */
  readonly wraps?: boolean;
  /** The line to keep to, across the way one goes: a column's middle, going down. Where the current one is, where absent. */
  readonly line?: number;
}
/** What stands beside the way costs so many times what lies along it. */
const BESIDE = 2.4;
const ORDER: UiNode[] = [];

/** What is next from `current` that way, or null where there is nothing. From nothing it is the first in the tree. */
export function uiFocusToward(
  root: UiNode,
  current: UiNode | null,
  way: UiDirection,
  options: UiSteerOptions = {},
): UiNode | null {
  uiFocusOrder(root, ORDER);
  if (current === null || !ORDER.includes(current)) return ORDER[0] ?? null;
  const upright = way === 'up' || way === 'down';
  const sign = way === 'down' || way === 'right' ? 1 : -1;
  const from = current.rect;
  const [near, far] = upright ? [from.y, from.y + from.h] : [from.x, from.x + from.w];
  const middle = options.line ?? (upright ? from.x + from.w / 2 : from.y + from.h / 2);
  const [low, high] = upright ? [from.x, from.x + from.w] : [from.y, from.y + from.h];
  let best: UiNode | null = null;
  let least = Infinity;
  let other: UiNode | null = null;
  let farthest = Infinity;
  for (const node of ORDER) {
    if (node === current) continue;
    const r = node.rect;
    const [a, b] = upright ? [r.y, r.y + r.h] : [r.x, r.x + r.w];
    const [c, d] = upright ? [r.x, r.x + r.w] : [r.y, r.y + r.h];
    /* How far along, edge to edge, and by the middles where two overlap a little. */
    const along = sign > 0 ? a - far : near - b;
    const goes = ((a + b) / 2 - (near + far) / 2) * sign;
    /* Beside by as much as there is between the two of them, or between it and the line that is kept. */
    const apart = Math.max(0, c - high, low - d);
    const off = Math.max(0, c - middle, middle - d);
    const beside = apart * BESIDE * 2 + off * BESIDE + Math.abs((c + d) / 2 - middle) * 0.02;
    if (goes > Math.min(b - a, far - near) * 0.45) {
      const costs = Math.max(0, along) + beside;
      if (costs < least) [least, best] = [costs, node];
    } else if (goes < 0) {
      /* The one that is farthest the other way, in the same line: where one comes out going round. */
      const costs = goes + beside * 4;
      if (costs < farthest) [farthest, other] = [costs, node];
    }
  }
  return best ?? (options.wraps === false ? null : other);
}

/** Move the choice of an input that way, along the line it began on. Answers what has it then. */
export function routeUiDirection(
  input: UiInput,
  root: UiNode,
  way: UiDirection,
  wraps = true,
): UiNode | null {
  const upright = way === 'up' || way === 'down';
  const { focused } = input;
  const kept = LINES.get(input);
  const isKept = kept !== undefined && kept.node === focused && kept.upright === upright;
  const line = isKept
    ? kept.line
    : focused === null
      ? 0
      : upright
        ? focused.rect.x + focused.rect.w / 2
        : focused.rect.y + focused.rect.h / 2;
  const next = uiFocusToward(root, focused, way, focused === null ? { wraps } : { wraps, line });
  if (next === null) return focused;
  setUiFocus(input, next);
  if (kept === undefined) LINES.set(input, { node: next, upright, line });
  else {
    kept.node = next;
    kept.upright = upright;
    kept.line = line;
  }
  return next;
}
/** Which line an input keeps to, for as long as nothing else moved its choice. */
const LINES = new WeakMap<UiInput, { node: UiNode | null; upright: boolean; line: number }>();

/** How long a direction is held before it goes on by itself, how fast it goes then, and how far a stick is pushed for one. */
const [HELD, AGAIN, PUSHED] = [0.42, 0.11, 0.5];

/**
 * A stick or four keys as steps of a menu: one when it is pushed, and after a while one after another for as long as it is held. The same for both, so a menu is as fast with either.
 */
export class UiSteering {
  private way: UiDirection | null = null;
  private left = 0;

  /** `x` to the right and `y` down, each from -1 to 1, as `ActionMap.vector` has them. Which way to go now, or null. */
  step(dtSec: number, x: number, y: number): UiDirection | null {
    const flat = Math.abs(x) > Math.abs(y);
    const much = flat ? Math.abs(x) : Math.abs(y);
    /* Let go of a little later than it is taken up, or a stick on the edge of it taps. */
    const way =
      much < (this.way === null ? PUSHED : PUSHED * 0.7)
        ? null
        : flat
          ? x > 0
            ? 'right'
            : 'left'
          : y > 0
            ? 'down'
            : 'up';
    if (way !== this.way) {
      this.way = way;
      this.left = HELD;
      return way;
    }
    if (way === null) return null;
    this.left -= dtSec;
    if (this.left > 0) return null;
    this.left += AGAIN;
    return way;
  }
}
