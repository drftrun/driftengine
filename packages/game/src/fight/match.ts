/**
 * Rounds: the count before one, its clock, the fall that ends it, and who has enough of them.
 *
 * Everything anybody would want to show is written to variables with fixed names, `health1`, `wins2`, `clock`,
 * `announce`, so the screen over a fight is made of the same bars and words as any other. What is said is the maker's:
 * each word is a setting of the match.
 */
import { noise } from '../runtime/noises.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { headingOf } from '../runtime/math.ts';
import { enter, fighterOf, show, showChosen, stand } from './fighter.ts';
import type { Fighter } from './fighter.ts';
import { pairOf } from './pair.ts';

export interface Match {
  stage: 'opening' | 'fight' | 'fallen' | 'result' | 'over';
  /** Steps in this stage. */
  since: number;
  round: number;
  readonly wins: [number, number];
  /** Steps left on the clock. */
  left: number;
  winner: 0 | 1 | null;
  readonly combo: [number, number];
  readonly shown: [number, number];
}

const RATE = 60;

export const matchOf = (thing: Thing): Match =>
  thing.remember<Match>('match', () => ({
    stage: 'opening',
    since: -1,
    round: 1,
    wins: [0, 0],
    left: 0,
    winner: null,
    combo: [0, 0],
    shown: [0, 0],
  }));

function reset(play: Play, match: Match, thing: Thing, both: readonly Fighter[]): void {
  match.stage = 'opening';
  match.since = 0;
  match.winner = null;
  match.left = Math.round(thing.number('match', 'time') * RATE);
  for (const [i, one] of both.entries()) {
    const { home } = one.thing;
    const other = both[1 - i] as Fighter;
    one.heading = headingOf(
      (other.thing.home[0] as number) - (home[0] as number),
      (other.thing.home[2] as number) - (home[2] as number),
    );
    one.health = one.thing.number('fighter', 'health');
    one.y = one.vy = one.vx = one.vz = 0;
    one.stop = one.combo = one.taken = 0;
    one.fell = false;
    one.crouched = false;
    one.presses.clear();
    enter(one, 'still');
    showChosen(play, one, 'opens', 'ready', 0.01);
    stand(one, home[0] as number, home[1] as number, home[2] as number);
    one.floor = home[1] as number;
    one.thing.jump();
  }
  play.camera.cut += 1;
}

export function stepMatch(play: Play, thing: Thing): void {
  const pair = pairOf(play);
  if (pair === null || !thing.shown) return;
  const both = pair.map((one) => fighterOf(play, one)) as [Fighter, Fighter];
  const match = matchOf(thing);
  if (match.since < 0) reset(play, match, thing, both);
  match.since += 1;
  const word = (field: string, holes: Readonly<Record<string, string | number>> = {}): string =>
    thing
      .text('match', field)
      .replace(/\{(\w+)\}/g, (whole, name: string) => String(holes[name] ?? whole));
  let announce = '';
  const opening = Math.round(thing.number('match', 'opening') * RATE);

  switch (match.stage) {
    case 'opening': {
      const last = match.since > opening - 12;
      announce = last ? word('wordFight') : word('wordRound', { n: match.round });
      if (match.since >= opening) {
        match.stage = 'fight';
        match.since = 0;
        noise(play, thing, 'match', 'bellSound', 0.6, null);
        for (const one of both) {
          enter(one, 'free');
          show(one, 'guard', 0.16);
        }
      }
      break;
    }
    case 'fight': {
      if (match.since < 40) announce = word('wordFight');
      const fallen = both.map((one) => one.health <= 0);
      const timed = thing.number('match', 'time') > 0;
      if (timed) match.left = Math.max(0, match.left - 1);
      if (!fallen[0] && !fallen[1] && !(timed && match.left === 0)) break;
      const share = both.map(
        (one) => one.health / Math.max(1, one.thing.number('fighter', 'health')),
      );
      const [a, b] = share as [number, number];
      match.winner = Math.abs(a - b) < 1e-6 ? null : a > b ? 0 : 1;
      match.stage = 'fallen';
      match.since = 0;
      noise(play, thing, 'match', 'endSound', 0.6, null);
      if (fallen[0] || fallen[1]) play.slow(0.3, 0.9);
      break;
    }
    case 'fallen': {
      const time = both.every((one) => one.health > 0);
      const { winner } = match;
      const whole =
        winner !== null &&
        (both[winner] as Fighter).health >=
          (both[winner] as Fighter).thing.number('fighter', 'health');
      announce = time
        ? word('wordTime')
        : whole && match.since > 60
          ? word('wordPerfect')
          : word('wordFall');
      /* Whoever is still up finishes what they were doing and then stands. */
      for (const one of both)
        if (one.health > 0 && (one.state === 'free' || one.state === 'crouch' || time)) {
          enter(one, 'still');
          show(one, 'guard', 0.2);
        }
      if (match.since < thing.number('match', 'fallen')) break;
      if (winner === null) {
        match.wins[0] += 1;
        match.wins[1] += 1;
      } else {
        match.wins[winner] += 1;
        play.rules.emit({
          type: 'fight',
          what: 'round',
          who: (both[winner] as Fighter).thing,
          by: (both[1 - winner] as Fighter).thing,
        });
      }
      for (const [i, one] of both.entries())
        if (one.health > 0) {
          enter(one, 'still');
          if (winner === i) showChosen(play, one, 'wins', 'win', 0.25);
          else show(one, 'lose', 0.25);
        }
      match.stage = 'result';
      match.since = 0;
      break;
    }
    case 'result': {
      const { winner } = match;
      announce =
        winner === null
          ? word('wordDraw')
          : word('wordWins', { name: (both[winner] as Fighter).thing.name });
      if (match.since < thing.number('match', 'result')) break;
      const enough = Math.max(1, thing.number('match', 'rounds'));
      const [a, b] = match.wins;
      if (a < enough && b < enough) {
        match.round += 1;
        reset(play, match, thing, both);
        break;
      }
      match.stage = 'over';
      match.since = 0;
      const best = a === b ? null : a > b ? 0 : 1;
      if (best !== null)
        play.rules.emit({
          type: 'fight',
          what: 'match',
          who: (both[best] as Fighter).thing,
          by: (both[1 - best] as Fighter).thing,
        });
      const then = thing.text('match', 'atEnd');
      if (then === 'again') {
        match.wins[0] = match.wins[1] = 0;
        match.round = 1;
        reset(play, match, thing, both);
      } else if (then === 'over') {
        const people = both.filter((one) =>
          ['player', 'second'].includes(one.thing.text('fighter', 'control')),
        );
        const won = best !== null && (people.length !== 1 || both[best] === people[0]);
        play.end(
          won,
          best === null
            ? word('wordDraw')
            : word('wordWins', { name: (both[best] as Fighter).thing.name }),
          null,
        );
      }
      break;
    }
    case 'over':
      break;
  }

  for (const [i, one] of both.entries()) {
    const n = i + 1;
    play.setVariable(`health${n}`, Math.ceil(one.health));
    play.setVariable(`wins${n}`, match.wins[i] as number);
    play.setVariable(`name${n}`, one.thing.name);
    /* What one has done to the other, told while it goes on and for a moment after. */
    const hits = (both[1 - i] as Fighter).combo;
    if (hits >= 2) {
      match.combo[i] = hits;
      match.shown[i] = thing.number('match', 'told');
    } else if ((match.shown[i] as number) > 0) match.shown[i] = (match.shown[i] as number) - 1;
    play.setVariable(
      `combo${n}`,
      (match.shown[i] as number) > 0 ? word('wordHits', { n: match.combo[i] as number }) : '',
    );
  }
  play.setVariable('round', match.round);
  play.setVariable('clock', Math.ceil(match.left / RATE));
  play.setVariable('announce', announce);
}
