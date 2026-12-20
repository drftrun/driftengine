/**
 * A game played without a picture, with inputs somebody wrote, and told in words.
 *
 * For whoever makes a game and cannot sit down to it: an agent, a test, a check before something is published. The same
 * project and the same inputs are the same run, step for step, so "it can be won" is something to prove and keep.
 */
import type { ProjectData, VariableValue } from '../project/types.ts';
import { onlineOf } from '../project/onlineTable.ts';
import { viewYaw } from './aim.ts';
import { NO_INPUT } from './input.ts';
import type { InputFrame } from './input.ts';
import { angleTo, headingFrom, headingOf } from './math.ts';
import type { ModelFacts } from './outline.ts';
import { Play, STEP } from './play.ts';
import { pressCalled, sayScreen } from './screens.ts';
import type { ScriptHost } from './scripts.ts';
import { seatFor } from './seats.ts';
import type { Thing } from './thing.ts';

/** Something the player does, from a moment and for a while. */
export interface TryInput {
  readonly at: number;
  /** Seconds. A press where it is left out. */
  readonly for?: number;
  /** Buttons held down, by name. */
  readonly hold?: readonly string[];
  /** Sticks by name, right and up from -1 to 1. */
  readonly stick?: Readonly<Record<string, readonly number[]>>;
  /** Walk or drive towards a thing, or a place, by the shortest line. */
  readonly go_to?: string | readonly number[];
  readonly click?: string;
  /** Press something on a screen that is up, by what is written on it: "Buy". */
  readonly press?: string;
  /** Which player does it, where several are tried: 1 is the first. */
  readonly who?: number;
}

/** What to play, for how long, and what the player does meanwhile. */
export interface TryOptions {
  readonly scene?: string;
  readonly seconds: number;
  readonly inputs?: readonly TryInput[];
  /** Ids of things whose place is told every second. */
  readonly watch?: readonly string[];
  readonly scripts?: ScriptHost | null;
  readonly model?: (path: string) => ModelFacts | undefined;
  /** How many play, in a game for several. One, where it is left out. */
  readonly players?: number;
}

/** What came of it, as words to read and as values to test. */
export interface TryResult {
  readonly text: string;
  readonly said: string;
  readonly won: boolean | null;
  readonly seconds: number;
  readonly variables: Readonly<Record<string, VariableValue>>;
}

const MOST_EVENTS = 90;
const round = (n: number): number => Math.round(n * 10) / 10 + 0;
const placeSaid = (thing: Thing): string =>
  `[${round(thing.x)}, ${round(thing.y)}, ${round(thing.z)}]`;

/** The stick that takes the player straight towards a place. */
export function towards(
  play: Play,
  player: Thing,
  x: number,
  z: number,
): { readonly name: string; readonly stick: [number, number] } | null {
  const [dx, dz] = [x - player.x, z - player.z];
  const far = Math.hypot(dx, dz);
  if (far < 0.25) return null;
  const [wx, wz] = [dx / far, dz / far];
  if (player.components.has('vehicle')) {
    const off = angleTo(headingFrom(player.node.rotation), headingOf(dx, dz));
    return {
      name: player.text('vehicle', 'stick'),
      stick: [Math.max(-1, Math.min(1, -off * 1.8)), Math.abs(off) > 1.2 ? 0.45 : 1],
    };
  }
  const name = player.text('character', 'stick');
  switch (player.text('character', 'moves')) {
    case 'world':
      return { name, stick: [wx, -wz] };
    case 'side':
      return { name, stick: [Math.sign(dx), 0] };
    case 'turn': {
      const off = angleTo(headingFrom(player.node.rotation), headingOf(dx, dz));
      return { name, stick: [Math.max(-1, Math.min(1, -off * 2)), Math.abs(off) > 0.8 ? 0 : 1] };
    }
    default: {
      const yaw = viewYaw(play);
      const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
      return { name, stick: [wx * c - wz * s, -wx * s - wz * c] };
    }
  }
}

function frameAt(
  play: Play,
  at: number,
  before: ReadonlySet<string>,
  inputs: readonly TryInput[],
  player: Thing | undefined = play.tagged('player')[0],
  missed: (words: string) => void = () => undefined,
): InputFrame {
  const said: string[] = [];
  const held = new Set<string>();
  const clicked: string[] = [];
  const sticks: Record<string, readonly [number, number]> = {};
  for (const one of inputs) {
    const end = one.at + Math.max(one.for ?? STEP, STEP) - 1e-6;
    if (at < one.at - 1e-6 || at >= end) continue;
    for (const name of one.hold ?? []) held.add(name);
    for (const [name, value] of Object.entries(one.stick ?? {}))
      sticks[name] = [Number(value[0] ?? 0), Number(value[1] ?? 0)];
    if (one.click !== undefined && at < one.at + STEP) clicked.push(one.click);
    if (one.press !== undefined && at < one.at + STEP - 1e-6) {
      const word = pressCalled(play, one.press);
      if (word === null) missed(one.press);
      else said.push(word);
    }
    if (one.go_to === undefined) continue;
    const target = typeof one.go_to === 'string' ? play.find(one.go_to) : undefined;
    const to =
      typeof one.go_to === 'string'
        ? target === undefined
          ? null
          : [target.x, target.z]
        : [Number(one.go_to[0]), Number(one.go_to[2])];
    if (player === undefined || to === null) continue;
    const way = towards(play, player, to[0] as number, to[1] as number);
    if (way !== null) sticks[way.name] = way.stick;
  }
  return {
    ...NO_INPUT,
    sticks,
    held,
    pressed: new Set([...held].filter((name) => !before.has(name))),
    clicked,
    said,
  };
}

/** Play a scene as fast as it goes with inputs somebody wrote, and say what came of it. */
export function tryOut(project: ProjectData, options: TryOptions): TryResult {
  const scene = options.scene ?? project.game.start;
  const people = Math.max(1, Math.min(16, Math.trunc(options.players ?? 1)));
  const play = new Play({
    project,
    scene,
    scripts: options.scripts ?? null,
    model: options.model,
    ...(people > 1 && onlineOf(project.game) !== null
      ? {
          seats: Array.from({ length: people }, (_, n) => seatFor(n + 1, `Player ${n + 1}`)),
          role: 'together' as const,
        }
      : {}),
  });
  const heldBy = new Map<number, ReadonlySet<string>>();
  const events: string[] = [];
  let dropped = 0;
  const tell = (text: string): void => {
    if (events.length < MOST_EVENTS)
      events.push(`${(Math.round(clock * 10) / 10).toFixed(1)} s: ${text}`);
    else dropped += 1;
  };
  let clock = 0;
  const missed = (words: string): void =>
    tell(`nothing that is up says “${words}”, so nothing was pressed`);
  for (const id of play.screens.up())
    tell(`the screen ${id} is up from the start: ${sayScreen(play, id)}`);
  const names = new Map(play.things.map((thing) => [thing.id, thing.name]));
  const was = new Map(play.variables);
  const ownWas = new Map(play.seats.map((seat) => [seat.id, new Map(seat.own)]));
  const unknown = new Set<string>();
  const known = (one: string): void => {
    if (play.find(one) === undefined) unknown.add(one);
  };
  for (const one of options.inputs ?? []) if (typeof one.go_to === 'string') known(one.go_to);
  for (const one of options.watch ?? []) known(one);

  let held: ReadonlySet<string> = new Set();
  let end: { readonly won: boolean; readonly text: string } | null = null;
  let left: string | null = null;
  const steps = Math.round(options.seconds / STEP);
  const path: string[] = [];
  let i = 0;
  try {
    for (; i < steps && end === null && left === null; i += 1) {
      clock = i * STEP;
      if (i % 60 === 0) {
        const [player] = play.tagged('player');
        const watched = (options.watch ?? []).flatMap((id) => {
          const thing = play.find(id);
          return thing === undefined ? [`${id} gone`] : [`${id} ${placeSaid(thing)}`];
        });
        path.push(
          `${Math.round(clock)} s ${player === undefined ? 'no player' : placeSaid(player)}${watched.length > 0 ? `, ${watched.join(', ')}` : ''}`,
        );
      }
      const all = options.inputs ?? [];
      for (const seat of play.seats.slice(1)) {
        const theirs = all.filter((one) => one.who === seat.id);
        const own = seat.thing ?? undefined;
        seat.input = frameAt(play, clock, heldBy.get(seat.id) ?? new Set(), theirs, own, missed);
        seat.yaw = viewYaw(play);
        heldBy.set(seat.id, seat.input.held);
      }
      const [seat] = play.seats;
      if (seat !== undefined) seat.yaw = viewYaw(play);
      const first = all.filter((one) => (one.who ?? 1) === 1);
      const frame = frameAt(play, clock, held, first, seat?.thing ?? undefined, missed);
      held = frame.held;
      play.step(frame);
      for (const cue of play.takeCues()) {
        if (cue.kind === 'say') tell(`said “${cue.text}”${cue.who === '' ? '' : ` by ${cue.who}`}`);
        else if (cue.kind === 'screen' && project.screens[cue.item] !== undefined)
          tell(
            cue.shown
              ? `the screen ${cue.item} came up: ${sayScreen(play, cue.item)}`
              : `the screen ${cue.item} went`,
          );
        else if (cue.kind === 'over') end = { won: cue.won, text: cue.text };
        else if (cue.kind === 'scene') left = cue.scene ?? scene;
        else if (cue.kind === 'log' && cue.level !== 'info') tell(`${cue.level}: ${cue.text}`);
      }
      for (const [name, value] of play.variables) {
        const before = was.get(name);
        if (before === value || name === 'clock') continue;
        tell(`${name} ${String(before ?? 'nothing')} → ${String(value)}`);
        was.set(name, value);
      }
      if (play.seats.length > 1)
        for (const seat of play.seats)
          for (const [name, value] of seat.own) {
            const before = ownWas.get(seat.id)?.get(name);
            if (before === value) continue;
            tell(`${seat.name}: ${name} ${String(before ?? 'nothing')} → ${String(value)}`);
            ownWas.get(seat.id)?.set(name, value);
          }
      const now = new Set(play.things.map((thing) => thing.id));
      for (const [id, name] of names) {
        if (now.has(id)) continue;
        names.delete(id);
        tell(`${id.includes('~') ? name : `${id} “${name}”`} went`);
      }
      for (const thing of play.things)
        if (!names.has(thing.id)) {
          names.set(thing.id, thing.name);
          if (thing.parent === undefined && !thing.tags.has('shot'))
            tell(`${thing.name} was made at ${placeSaid(thing)}`);
        }
    }
  } catch (error) {
    tell(`THE GAME STOPPED: ${error instanceof Error ? error.message : String(error)}`);
  }
  const seconds = Math.round(i * STEP * 10) / 10;
  const result =
    end === null
      ? left === null
        ? `Neither won nor lost after ${seconds} s.`
        : `Went on to scene ${left} after ${seconds} s.`
      : `${end.won ? 'WON' : 'LOST'} after ${seconds} s: “${end.text}”`;
  const variables = Object.fromEntries(play.variables);
  const ownSaid =
    play.seats.length < 2
      ? ''
      : play.seats
          .map((seat) => `${seat.name} ${JSON.stringify(Object.fromEntries(seat.own))}`)
          .join(', ');
  play.dispose();
  return {
    won: end === null ? null : end.won,
    seconds,
    variables,
    said: `Played ${seconds} s: ${end === null ? 'no end yet' : end.won ? 'won' : 'lost'}`,
    text: [
      result,
      `Variables at the end: ${JSON.stringify(variables)}.`,
      ownSaid === '' ? '' : `Each player's own at the end: ${ownSaid}.`,
      unknown.size > 0 ? `There is nothing called ${[...unknown].join(', ')} in the scene.` : '',
      `The player, every second: ${path.join('; ')}.`,
      events.length > 0
        ? `What happened:\n${events.map((one) => `- ${one}`).join('\n')}${dropped > 0 ? `\n- and ${dropped} more` : ''}`
        : 'Nothing happened: no variable changed, nothing was made or went, and nobody spoke.',
    ]
      .filter((line) => line !== '')
      .join('\n'),
  };
}
