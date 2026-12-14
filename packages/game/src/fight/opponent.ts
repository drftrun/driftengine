/**
 * Whoever the computer plays: it sees what a person would see, a little later, and answers as often as its level says.
 *
 * It presses nothing and cheats at nothing. It asks for a move by name where a player would have pressed it, under the
 * same rules about when one can begin, and it knows what the other is doing only after the steps its level needs to
 * notice. Its chances are the run's own, so the same inputs meet the same opponent.
 */
import type { Play } from '../runtime/play.ts';
import { BODY, gapOf, isFree } from './fighter.ts';
import type { Fighter, Move } from './fighter.ts';

/** By level, the first the weakest: steps until it notices, and how often it does the right thing about what it saw. */
const NOTICES = [26, 20, 15, 11, 8] as const;
const GUARDS = [0.25, 0.45, 0.65, 0.8, 0.92] as const;
const DUCKS = [0.1, 0.25, 0.45, 0.65, 0.85] as const;
const PUNISHES = [0.1, 0.3, 0.55, 0.8, 0.96] as const;
const GOES_ON = [0.15, 0.35, 0.55, 0.75, 0.9] as const;
const JUGGLES = [0.1, 0.35, 0.6, 0.85, 1] as const;
const BREAKS = [0.05, 0.15, 0.3, 0.5, 0.7] as const;
/** Steps it takes its time between two things it does. */
const RESTS = [58, 40, 27, 17, 10] as const;

type Idea = 'wait' | 'near' | 'away' | 'guard' | 'low';

interface Mind {
  /** What it made up its mind about already: a move of the other, a move of its own, a hold, a fall. */
  saw: number;
  mine: number;
  answer: 'guard' | 'duck' | 'aside' | 'none';
  idea: Idea;
  left: number;
  /** How often the other guards, of late: what somebody who guards all day is thrown for. */
  guarded: number;
  juggled: number;
  held: boolean;
}

const pick = (table: readonly number[], level: number): number =>
  table[Math.max(0, Math.min(4, Math.round(level) - 1))] as number;

/** The moves that would reach from here in so many steps, where that matters. */
function within(fighter: Fighter, gap: number, steps: number): Move[] {
  const all: Move[] = [];
  for (const move of fighter.moves.values()) {
    if (move.command === null || move.height === 'none' || move.startup > steps) continue;
    if (move.from !== 'standing' && move.from !== 'crouching') continue;
    if (move.reach + BODY + Math.max(0, move.step) * 0.85 >= gap) all.push(move);
  }
  return all;
}

function weighed(play: Play, all: readonly Move[], weight: (move: Move) => number): Move | null {
  let sum = 0;
  for (const move of all) sum += Math.max(0, weight(move));
  let at = play.chance() * sum;
  for (const move of all) {
    at -= Math.max(0, weight(move));
    if (at <= 0) return move;
  }
  return all.at(-1) ?? null;
}

/** Decide for this step: which way to hold, and what to ask for. */
export function think(play: Play, fighter: Fighter): void {
  const { foe, thing } = fighter;
  fighter.forward = 0;
  fighter.rise = 0;
  if (foe === null) return;
  const level = thing.number('fighter', 'level');
  const chance = (table: readonly number[]): boolean => play.chance() < pick(table, level);
  const mind = thing.remember<Mind>('opponent', () => ({
    saw: -1,
    mine: -1,
    answer: 'none',
    idea: 'wait',
    left: 30,
    guarded: 0,
    juggled: -1,
    held: false,
  }));
  const gap = gapOf(fighter, foe);

  if (fighter.state === 'held') {
    if (!mind.held) fighter.breaks = chance(BREAKS);
    mind.held = true;
    return;
  }
  mind.held = false;

  /* In the middle of something of its own: whether to go on into what comes after it. */
  if (fighter.state === 'move') {
    if (fighter.met !== 'nothing' && mind.mine !== fighter.serial) {
      mind.mine = fighter.serial;
      mind.guarded += ((fighter.met === 'guard' ? 1 : 0) - mind.guarded) * 0.3;
      const next = (fighter.move?.next ?? []).filter(
        (one) =>
          one.when === 'always' ||
          one.when === 'touch' ||
          (one.when === 'hit') === (fighter.met === 'hit'),
      );
      if (next.length > 0 && chance(GOES_ON))
        fighter.wants = next[Math.floor(play.chance() * next.length)]?.move ?? null;
    }
    return;
  }

  /* The other swings: seen after a while, and answered by what it was seen to be. */
  const noticed = pick(NOTICES, level);
  if (
    foe.state === 'move' &&
    foe.move !== null &&
    mind.saw !== foe.serial &&
    foe.since >= Math.min(noticed, foe.move.startup - 2)
  ) {
    mind.saw = foe.serial;
    const late = noticed > foe.move.startup - 2 ? 0.55 : 1;
    const low = foe.move.height === 'low';
    const right = play.chance() < pick(low ? DUCKS : GUARDS, level) * late;
    mind.answer = !right
      ? 'none'
      : low
        ? 'duck'
        : level >= 3 && play.chance() < 0.12
          ? 'aside'
          : 'guard';
  }
  const danger =
    foe.state === 'move' &&
    foe.move !== null &&
    foe.since < foe.move.startup + foe.move.active &&
    gap < foe.move.reach + BODY + 0.7;
  if (danger && mind.saw === foe.serial && mind.answer !== 'none') {
    if (mind.answer === 'aside' && isFree(fighter)) {
      fighter.steps = play.chance() < 0.5 ? 1 : -1;
      mind.answer = 'guard';
      return;
    }
    fighter.forward = -1;
    fighter.rise = mind.answer === 'duck' ? -1 : 0;
    return;
  }
  if (fighter.state === 'guarding') {
    /* A string goes on: so does the guard. */
    fighter.forward = -1;
    fighter.rise = fighter.crouched ? -1 : 0;
    return;
  }
  if (!isFree(fighter) || fighter.state === 'aside') return;

  /* Thrown up: again, as often as it is quick enough. */
  if (foe.state === 'up') {
    if (mind.juggled !== foe.combo) {
      mind.juggled = foe.combo;
      if (chance(JUGGLES)) {
        const late = foe.combo >= 3;
        const move = weighed(play, within(fighter, gap, late ? 22 : 14), (one) =>
          one.height === 'throw' || one.height === 'low' || (one.does === 'launch' && foe.combo > 1)
            ? 0
            : late
              ? one.damage ** 2
              : 20 / one.startup,
        );
        if (move !== null) {
          fighter.wants = move.id;
          return;
        }
      }
    }
    fighter.forward = gap > 1 ? 1 : 0;
    return;
  }
  mind.juggled = -1;

  /* It missed, or was guarded and is slow to come back: take what is there. */
  if (
    foe.state === 'move' &&
    foe.move !== null &&
    foe.since >= foe.move.startup + foe.move.active
  ) {
    const left = foe.move.total - foe.since;
    if (mind.mine !== -2 - foe.serial && left >= 10) {
      mind.mine = -2 - foe.serial;
      if (chance(PUNISHES)) {
        const move = weighed(play, within(fighter, gap, left), (one) =>
          one.height === 'throw' ? 0 : one.damage ** 2,
        );
        if (move !== null) {
          fighter.wants = move.id;
          return;
        }
      }
    }
  }

  mind.left -= 1;
  if (mind.left <= 0) {
    const rest = pick(RESTS, level);
    mind.left = Math.round(rest * (0.5 + play.chance()));
    const down = foe.state === 'down' || foe.state === 'rising';
    const able = down ? [] : within(fighter, gap, 60);
    if (able.length > 0 && play.chance() < 0.55 + level * 0.07) {
      const move = weighed(play, able, (one) => {
        if (one.height === 'throw') return gap < 1 ? 4 + mind.guarded * 40 * (level / 5) : 0;
        const quick = 14 / one.startup;
        const safe = one.onGuard > -10 ? 1.5 : level >= 4 ? 0.35 : 0.9;
        return 10 * quick * safe * (one.height === 'low' ? 0.6 + mind.guarded * 1.6 : 1);
      });
      if (move !== null) {
        fighter.wants = move.id;
        return;
      }
    }
    const roll = play.chance();
    mind.idea = down
      ? gap < 1.6
        ? 'away'
        : 'wait'
      : gap > 1.5
        ? roll < 0.8
          ? 'near'
          : 'wait'
        : roll < 0.3
          ? 'near'
          : roll < 0.5
            ? 'away'
            : roll < 0.5 + level * 0.06
              ? 'guard'
              : roll < 0.86
                ? 'wait'
                : 'low';
    if (mind.idea === 'near' && gap > 2.6 && play.chance() < 0.35 + level * 0.08)
      fighter.dashes = true;
  }
  switch (mind.idea) {
    case 'near':
      fighter.forward = gap > 0.85 ? 1 : 0;
      break;
    case 'away':
    case 'guard':
      fighter.forward = -1;
      break;
    case 'low':
      fighter.rise = -1;
      break;
    default:
      break;
  }
}
