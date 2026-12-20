/** Whether a move meets somebody, what they were doing about it, and what becomes of both. */
import { burst, noise, sounds } from '../runtime/noises.ts';
import type { Play } from '../runtime/play.ts';
import { exactCos, exactSin } from '@driftengine/core';
import { BODY, enter, gapOf, show, stand } from './fighter.ts';
import type { Fighter, Move } from './fighter.ts';

/** How far to a side of where it is aimed a move still meets a body. */
const WIDE = 0.34;

const guards = (foe: Fighter): boolean =>
  ((foe.state === 'free' || foe.state === 'crouch') && foe.forward < 0 && foe.y === 0) ||
  foe.state === 'guarding';

/** Where a blow of a height meets a body of a height: for the sparks, and for whoever draws the reach. */
export const heightAt = (move: Move, tall: number): number =>
  tall *
  (move.height === 'high' || move.height === 'throw' ? 0.86 : move.height === 'low' ? 0.2 : 0.62);

function meets(fighter: Fighter, foe: Fighter, move: Move): boolean {
  if (
    foe.state === 'down' ||
    foe.state === 'rising' ||
    foe.state === 'held' ||
    foe.state === 'still' ||
    foe.health <= 0
  )
    return false;
  const gap = gapOf(fighter, foe);
  if (gap > move.reach + BODY) return false;
  const [s, c] = [exactSin(fighter.heading), exactCos(fighter.heading)];
  const [dx, dz] = [foe.thing.x - fighter.thing.x, foe.thing.z - fighter.thing.z];
  const ahead = s * dx + c * dz;
  const aside = Math.abs(c * dx - s * dz);
  if (gap > BODY * 1.4 && (ahead < 0 || aside > WIDE + BODY * 0.5)) return false;
  const up = foe.state === 'up';
  if (move.height === 'high' && foe.crouched && !up) return false;
  if (move.height === 'low' && (foe.y > 0.25 || up)) return false;
  if (move.height === 'throw')
    return (
      foe.y === 0 &&
      !up &&
      !foe.crouched &&
      foe.state !== 'stunned' &&
      foe.state !== 'guarding' &&
      gap < move.reach + BODY
    );
  return foe.y - fighter.y < 1.3;
}

/** A move that has met somebody, and how many steps of it were left: found for everybody before any of it is dealt. */
export interface Blow {
  readonly fighter: Fighter;
  readonly foe: Fighter;
  readonly move: Move;
  readonly left: number;
}

export function lands(fighter: Fighter): Blow | null {
  const { move, foe } = fighter;
  if (
    move === null ||
    foe === null ||
    fighter.state !== 'move' ||
    fighter.met !== 'nothing' ||
    move.height === 'none'
  )
    return null;
  if (
    fighter.stop > 0 ||
    fighter.since < move.startup ||
    fighter.since >= move.startup + move.active
  )
    return null;
  return meets(fighter, foe, move)
    ? { fighter, foe, move, left: move.total - fighter.since }
    : null;
}

/** The picture feels a blow as hard as whoever threw it makes it. */
function jolt(play: Play, by: Fighter, strength: number, seconds: number): void {
  const hard = by.thing.number('fighter', 'shake');
  if (hard <= 0) return;
  play.camera.shake = strength * hard;
  play.camera.shakeLeft = seconds;
}

/** What becomes of both: a hit, a guard or a hold, with all that follows from it. */
export function deal(play: Play, { fighter, foe, move, left }: Blow): void {
  const tall = foe.thing.number('person', 'height') || 1.75;
  const [s, c] = [exactSin(fighter.heading), exactCos(fighter.heading)];
  const at = [
    foe.thing.x - s * BODY * 0.8,
    foe.floor + foe.y + (foe.state === 'up' ? tall * 0.4 : heightAt(move, tall)),
    foe.thing.z - c * BODY * 0.8,
  ] as const;
  const tell = (what: string, who: Fighter, other: Fighter): void =>
    play.rules.emit({ type: 'fight', what, who: who.thing, by: other.thing });

  if (move.height === 'throw') {
    /* Two who take hold of each other at once, or one who was hit in the same step, hold nobody. */
    if (fighter.state !== 'move' || foe.state === 'held') return;
    hold(play, fighter, foe);
    tell('throws', fighter, foe);
    return;
  }

  const held = guards(foe) && foe.state !== 'up';
  const stopped =
    held && (move.height === 'low' ? foe.crouched : move.height === 'mid' ? !foe.crouched : true);
  if (stopped) {
    fighter.met = 'guard';
    const lasts = Math.max(4, left + move.onGuard);
    enter(foe, 'guarding', lasts);
    show(foe, foe.crouched ? 'lowShield' : 'shield', 0.03);
    shovedBy(foe, s, c, move.push * 0.55);
    fighter.stop = foe.stop = 4;
    noise(play, foe.thing, 'fighter', 'guardSound', 0.45, at);
    burst(play, foe.thing, 'fighter', 'guardEffect', 0.35, at);
    tell('guards', foe, fighter);
    return;
  }

  fighter.met = 'hit';
  /* Caught in the middle of their own move: it costs more, and they are longer about it. */
  const counter =
    foe.state === 'move' && foe.move !== null && foe.since <= foe.move.startup + foe.move.active;
  foe.combo += 1;
  /* Each hit of one string is worth less than the last, or the first would be the only one that mattered. */
  const worth =
    foe.state === 'up' || foe.combo > 1
      ? Math.max(0.2, [1, 0.8, 0.65, 0.5, 0.4, 0.3][foe.combo - 1] ?? 0.2)
      : 1;
  const damage =
    move.damage * worth * (counter ? 1.2 : 1) * fighter.thing.number('fighter', 'power');
  foe.health = Math.max(0, foe.health - damage);
  foe.taken += damage;
  const heavy = move.damage >= 18 || counter;
  fighter.stop = foe.stop = heavy ? 9 : 6;
  /* A move may have a sound of its own, and otherwise it is that of whoever hits. */
  const loud = fighter.thing.number('fighter', 'loud') * (heavy ? 0.5 : 0.6);
  if (move.sound !== '') sounds(play, move.sound, loud, at);
  else
    noise(play, fighter.thing, 'fighter', heavy ? 'heavySound' : 'hitSound', heavy ? 0.5 : 0.6, at);
  if (move.effect === '') burst(play, fighter.thing, 'fighter', 'hitEffect', heavy ? 1.4 : 0.8, at);
  else if (move.effect !== 'none')
    play.cue({ kind: 'burst', look: move.effect, amount: heavy ? 1.4 : 0.8, at });
  jolt(play, fighter, heavy ? 0.45 : 0.22, heavy ? 0.22 : 0.12);
  tell('hit', foe, fighter);
  tell('hits', fighter, foe);
  if (counter) tell('counter', fighter, foe);

  const was = foe.state;
  foe.crouched = false;
  const ends = foe.health <= 0;
  if (was === 'up' || move.does === 'launch' || foe.y > 0.2) {
    const first = was !== 'up';
    foe.vy = first ? (move.does === 'launch' ? 4.8 : 3) : Math.max(1.3, 3.7 - foe.combo * 0.36);
    enter(foe, 'up');
    show(foe, first ? 'launched' : 'juggled', 0.04);
    if (first) tell('launches', fighter, foe);
    shovedBy(foe, s, c, 0);
    foe.vx = s * (first ? 0.7 : 1.3 + move.push * 0.5);
    foe.vz = c * (first ? 0.7 : 1.3 + move.push * 0.5);
  } else if (move.does === 'down' || ends) {
    enter(foe, 'down', 62 + (counter ? 8 : 0));
    /* The first that is seen of a fall is somebody falling, and not somebody about to. */
    show(foe, 'fallen', 0.04, false, '', 0.05);
    shovedBy(foe, s, c, Math.max(0.5, move.push));
    play.cue({ kind: 'sound', file: null, built: 'thud', volume: 0.5, at });
  } else {
    const stagger = move.does === 'stagger' || (counter && heavy);
    enter(foe, 'stunned', Math.max(8, left + move.onHit + (counter ? 6 : 0) + (stagger ? 14 : 0)));
    show(
      foe,
      stagger
        ? 'stagger'
        : move.height === 'low'
          ? 'hurtLow'
          : move.height === 'mid'
            ? 'hurtMid'
            : 'hurtHigh',
      0.03,
    );
    shovedBy(foe, s, c, move.push);
  }
  foe.heading = fighter.heading + Math.PI;
}

/** Pushed so far back, most of it at once: the speed dies by a sixth each step, so the first is a sixth of the way. */
function shovedBy(foe: Fighter, s: number, c: number, metres: number): void {
  const speed = metres * 60 * 0.16;
  foe.vx = s * speed;
  foe.vz = c * speed;
}

const HOLD = 90;
/** When somebody held lands, out of how long it takes: what the two motions have in common. */
const DOWN_AT = 0.85 / 1.5;

/** One has the other: both play their half of one thing, and it ends with the other on the ground. */
function hold(play: Play, fighter: Fighter, foe: Fighter): void {
  fighter.met = 'hit';
  fighter.state = 'holding';
  fighter.since = 0;
  fighter.lasts = HOLD;
  const [s, c] = [exactSin(fighter.heading), exactCos(fighter.heading)];
  foe.heading = fighter.heading + Math.PI;
  stand(foe, fighter.thing.x + s * 0.62, foe.floor, fighter.thing.z + c * 0.62);
  enter(foe, 'held', HOLD);
  show(fighter, 'fling', 0.08);
  show(foe, 'flung', 0.08);
  foe.breaks = false;
  foe.presses.clear();
  noise(play, fighter.thing, 'fighter', 'swingSound', 0.4, play.place(foe.thing));
}

/** A hold as it goes on: broken by whoever is held if they answer at once, and otherwise to its end. */
export function stepHold(play: Play, fighter: Fighter): void {
  const { foe, move } = fighter;
  if (foe === null || move === null || foe.state !== 'held') {
    enter(fighter, 'free');
    return;
  }
  fighter.since += 1;
  foe.since += 1;
  const t = fighter.since / HOLD;
  for (const one of [fighter, foe]) {
    const acting = one.thing.memory.get('acting') as
      { seconds: number; before: number; motion: { seconds: number } } | undefined;
    if (acting === undefined) continue;
    acting.before = acting.seconds;
    acting.seconds = t * acting.motion.seconds;
  }
  if (fighter.since < 16 && foe.breaks) {
    for (const one of [fighter, foe]) {
      enter(one, 'stunned', 16);
      show(one, 'stagger', 0.05);
      shovedBy(one, -exactSin(one.heading), -exactCos(one.heading), 0.5);
    }
    noise(play, foe.thing, 'fighter', 'guardSound', 0.6);
    play.rules.emit({ type: 'fight', what: 'escapes', who: foe.thing, by: fighter.thing });
    return;
  }
  const down = Math.round(HOLD * DOWN_AT);
  if (fighter.since === down) {
    const damage = move.damage * fighter.thing.number('fighter', 'power');
    foe.health = Math.max(0, foe.health - damage);
    foe.taken += damage;
    noise(play, fighter.thing, 'fighter', 'heavySound', 0.7, play.place(foe.thing));
    const under = [foe.thing.x, foe.floor + 0.1, foe.thing.z] as const;
    burst(play, foe.thing, 'fighter', 'fallEffect', 1.2, under);
    jolt(play, fighter, 0.5, 0.25);
    play.rules.emit({ type: 'fight', what: 'hit', who: foe.thing, by: fighter.thing });
  }
  if (fighter.since >= HOLD) {
    enter(fighter, 'free');
    show(fighter, 'guard', 0.15);
    enter(foe, 'down', 24);
    show(foe, 'lie', 0.1);
  }
}
