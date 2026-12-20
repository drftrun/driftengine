/**
 * Which screens are up, and what a press on one does: the half of an interface that belongs to the run.
 *
 * **A press is a word somebody says, and the run looks up what it means.** Whoever draws a screen knows where its button is
 * and no more: it says `screen:shop:0.2::`, which crosses a network and a recording as a button's message does, and here it
 * is found in the file, asked whether it can be pressed, and done. So a game played again from its inputs presses the same
 * buttons, and another computer cannot press one that is pale.
 *
 * **A screen that holds the game stops time and not the run.** Steps go on and are about nothing but what is pressed, so
 * a purchase is made while the shop is open and nobody is hurt meanwhile. Where several play nothing is held, as nothing
 * is paused.
 */
import type { FieldValue, RuleStep, ScreenNode, VariableValue } from '../project/types.ts';
import { nodeAt, nodeKind } from '../project/screenTable.ts';
import { healthOf } from './harm.ts';
import type { Play } from './play.ts';
import { filledWords } from './rules.ts';
import type { Seat } from './seats.ts';
import type { Thing } from './thing.ts';

const PRESS = 'screen:';

/** The word for a press on a part of a screen, or for setting one to a value, on the screen itself or on a thing. */
export const pressWord = (
  screen: string,
  at: readonly number[],
  value: number | null = null,
  thing: string | null = null,
): string => `${PRESS}${screen}:${at.join('.')}:${value ?? ''}:${thing ?? ''}`;

interface Press {
  readonly screen: string;
  readonly at: readonly number[];
  readonly value: number | null;
  readonly thing: string | null;
}

function readPress(word: string): Press | null {
  if (!word.startsWith(PRESS)) return null;
  const [screen = '', at = '', value = '', ...thing] = word.slice(PRESS.length).split(':');
  const places = at === '' ? [] : at.split('.').map(Number);
  const number = value === '' ? null : Number(value);
  if (!places.every(Number.isInteger) || (number !== null && !Number.isFinite(number))) return null;
  return { screen, at: places, value: number, thing: thing.join(':') || null };
}

/**
 * What a thing has that a screen on it may show: a field of a component of its own, or of whoever it hangs from.
 * `health.left` is what is left of it, under the name scripts have for it.
 */
export function valueOn(thing: Thing, type: string, field: string): FieldValue | undefined {
  for (let one: Thing | undefined = thing; one !== undefined; one = one.parent) {
    if (!one.components.has(type)) continue;
    return type === 'health' && field === 'left'
      ? healthOf(one).amount
      : one.components.get(type)?.[field];
  }
  return undefined;
}

/** Whether somebody is near enough to press what is on a thing: whoever plays it, or where nobody is seen to, anybody. */
export function inReach(play: Play, thing: Thing, seat: Seat | null): boolean {
  const who = seat?.thing ?? play.hero;
  const reach = thing.number('display', 'reach');
  return (
    who === undefined ||
    who === null ||
    (who.x - thing.x) ** 2 + (who.y - thing.y) ** 2 + (who.z - thing.z) ** 2 <= reach * reach
  );
}

/** How close to a step a slider stops, so that a tenth is a tenth and not 0.30000000000000004. */
const settled = (value: number): number => Math.round(value * 1e6) / 1e6;

/** A slider's value as its file allows it. */
export function slid(node: ScreenNode, value: number): number {
  const said = (name: string, usual: number): number =>
    typeof node[name] === 'number' ? (node[name] as number) : usual;
  const from = said('from', 0);
  const to = said('to', 1);
  const step = said('step', 0.05);
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  const near = step > 0 ? from + Math.round((value - from) / step) * step : value;
  return settled(Math.max(low, Math.min(high, near)));
}

export class Screens {
  /** What is shown otherwise than its file has it, by whom it is shown to and its name: a screen, or an item of the scene's. */
  private readonly said = new Map<string, boolean>();
  /** Goes up when something was shown or hidden. */
  census = 0;
  private top: string | null = null;

  constructor(private readonly play: Play) {
    this.look();
  }

  /** The screen that holds the game now, or null where nothing does. Nothing does where several play. */
  get held(): string | null {
    const { role, seats } = this.play;
    return role === 'alone' && seats.length < 2 ? this.top : null;
  }

  private key(id: string, seat: Seat | null): string {
    return `${seat?.id ?? ''}|${id}`;
  }

  /** Whether one is up for somebody: what was last said of it, or how the scene begins. */
  isUp(id: string, seat: Seat | null = this.play.me): boolean {
    const said = this.said.get(this.key(id, seat)) ?? this.said.get(this.key(id, null));
    if (said !== undefined) return said;
    const item = this.play.scene.hud[id];
    if (item !== undefined) return item['shown'] !== false;
    const screen = this.play.project.screens[id];
    if (screen?.shown !== true) return false;
    const only = screen.scene ?? null;
    return only === null || only === '' || only === this.play.sceneId;
  }

  /** Show or hide a screen, or an item of the scene's, for one player or, where nobody is said, for all of them. */
  show(id: string, shown: boolean, seat: Seat | null = null): void {
    if (id === '') return;
    const one = this.play.seats.length < 2 ? null : seat;
    this.told(id, shown, one);
    this.play.cue({ kind: 'screen', item: id, shown, ...(one === null ? {} : { to: one.id }) });
  }

  /** The same where somebody else said it: another computer, which runs the game. */
  told(id: string, shown: boolean, seat: Seat | null = null): void {
    const key = this.key(id, seat);
    /* For everybody is for each of them, whatever one of them was told before. */
    if (seat === null)
      for (const one of [...this.said.keys()]) if (one.endsWith(`|${id}`)) this.said.delete(one);
    this.said.delete(key);
    this.said.set(key, shown);
    this.census += 1;
    this.look();
  }

  /** Those that are up for whoever sits here, the one opened last at the end, and those that hold the game over the rest. */
  up(out: string[] = []): string[] {
    out.length = 0;
    const { screens } = this.play.project;
    for (const id of Object.keys(screens)) if (this.isUp(id)) out.push(id);
    const when = [...this.said.keys()].map((key) => key.slice(key.indexOf('|') + 1));
    const place = (id: string): number =>
      (screens[id]?.holds === true ? 1e6 : 0) + when.lastIndexOf(id);
    return out.sort((a, b) => place(a) - place(b));
  }

  private look(): void {
    const { screens } = this.play.project;
    this.top =
      this.up()
        .reverse()
        .find((id) => screens[id]?.holds === true) ?? null;
  }

  /** Do what a word that is a press asks, where it can be pressed. Answers whether it was one. */
  press(word: string, seat: Seat | null): boolean {
    const said = readPress(word);
    if (said === null) return false;
    const { play } = this;
    const screen = play.project.screens[said.screen];
    const node = screen === undefined ? undefined : nodeAt(screen.root, said.at);
    const on = said.thing === null ? null : (play.find(said.thing) ?? null);
    if (node === undefined || nodeKind(node.type)?.pressed !== true) return true;
    if (
      said.thing === null
        ? !this.isUp(said.screen, seat)
        : on?.shown !== true ||
          on.text('display', 'screen') !== said.screen ||
          !inReach(play, on, seat)
    )
      return true;
    const context = { self: on, other: seat?.thing ?? play.firstTagged('player') ?? null };
    for (const check of node.if ?? []) if (!play.rules.holds(check, context)) return true;
    const name = typeof node['variable'] === 'string' ? node['variable'] : '';
    if (name !== '') {
      const was = play.value(name, seat);
      let next: VariableValue;
      if (node.type === 'toggle') next = !(was === true || (typeof was === 'number' && was !== 0));
      else {
        if (said.value === null) return true;
        next = slid(node, said.value);
      }
      if (next === was) return true;
      play.setVariable(name, next, seat);
    }
    play.rules.perform((node.do ?? []) as readonly RuleStep[], context);
    return true;
  }
}

/** Whether what a part asks for holds, for a run that nobody in particular looks at. */
const holdsNow = (play: Play, node: ScreenNode): boolean =>
  (node.if ?? []).every((check) => play.rules.holds(check, { self: null, other: null }));

/** Every part that is there, with where it is: one that is hidden takes what is in it along. */
function* thereOf(
  play: Play,
  node: ScreenNode,
  at: readonly number[] = [],
): Generator<readonly [ScreenNode, readonly number[]]> {
  const pale = nodeKind(node.type)?.pressed === true && node['otherwise'] !== 'hide';
  if (!pale && !holdsNow(play, node)) return;
  yield [node, at];
  for (const [i, child] of (node.children ?? []).entries()) yield* thereOf(play, child, [...at, i]);
}

const wordsOn = (play: Play, node: ScreenNode): string =>
  [...thereOf(play, node)]
    .map(([one]) => (typeof one['text'] === 'string' ? filledWords(play, one['text']) : ''))
    .filter((one) => one !== '')
    .join(' ');

/**
 * The word for pressing whatever has these words on it, on a screen that is up or on a thing there is, or null where nothing
 * does: for a run without a picture, whose player reads and cannot point. Where nothing says exactly that, what begins with
 * it will do: a button with a price and a line about it is called by its name.
 */
export function pressCalled(play: Play, words: string): string | null {
  const asked = words.trim().toLowerCase();
  const places: (readonly [string, string | null])[] = [
    ...play.screens
      .up()
      .reverse()
      .map((id) => [id, null] as const),
    ...play
      .having('display')
      .filter((one) => one.shown)
      .map((one) => [one.text('display', 'screen'), one.id] as const),
  ];
  let begins: string | null = null;
  for (const [id, thing] of places) {
    const screen = play.project.screens[id];
    if (screen === undefined) continue;
    for (const [node, at] of thereOf(play, screen.root)) {
      if (nodeKind(node.type)?.pressed !== true) continue;
      const said = wordsOn(play, node).toLowerCase();
      if (said === asked) return pressWord(id, at, null, thing);
      if (asked !== '' && said.startsWith(`${asked} `)) begins ??= pressWord(id, at, null, thing);
    }
  }
  return begins;
}

/** What a screen says, for whoever cannot see it: its words, and what can be pressed in brackets. */
export function sayScreen(play: Play, id: string): string {
  const screen = play.project.screens[id];
  if (screen === undefined) return id;
  const parts: string[] = [];
  const walk = (node: ScreenNode): void => {
    const kind = nodeKind(node.type);
    const pale = !holdsNow(play, node);
    if (pale && (kind?.pressed !== true || node['otherwise'] === 'hide')) return;
    if (kind?.pressed === true) {
      parts.push(`[${wordsOn(play, node) || kind.label}${pale ? ', pale' : ''}]`);
      return;
    }
    if (typeof node['text'] === 'string') parts.push(filledWords(play, node['text']));
    for (const child of node.children ?? []) walk(child);
  };
  walk(screen.root);
  return parts.join(' ');
}
