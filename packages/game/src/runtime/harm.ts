/** Health, pickups and lifetimes: the three small things nearly every game counts. */
import { goLimp } from './limp.ts';
import { burst, noise } from './noises.ts';
import type { Play } from './play.ts';
import type { Thing } from './thing.ts';
import { stepTouches, touching, watch } from './touch.ts';

interface Hurt {
  amount: number;
  safe: number;
}

export function healthOf(thing: Thing): Hurt {
  return thing.remember('hurt', () => ({ amount: thing.number('health', 'amount'), safe: 0 }));
}

function show(play: Play, thing: Thing, hurt: Hurt): void {
  const shown = thing.text('health', 'shown');
  if (shown !== '') play.setVariable(shown, hurt.amount, play.seatOf(thing));
}

/** Who a blow came from: whoever threw what hit, or the thing itself. */
const author = (by: Thing | null): Thing | undefined =>
  ((by?.memory.get('thrower') as Thing | undefined) ?? by) || undefined;

/** Take health away, or give it back below zero. Answers whether it was felt. `by` is what did it, for whoever counts. */
export function damage(
  play: Play,
  thing: Thing,
  amount: number,
  ignoreSafe = false,
  by: Thing | null = null,
): boolean {
  if (!thing.components.has('health') || thing.gone) return false;
  const hurt = healthOf(thing);
  if (amount > 0 && hurt.safe > 0 && !ignoreSafe) return false;
  const most = thing.number('health', 'amount');
  hurt.amount = Math.min(most, hurt.amount - amount);
  show(play, thing, hurt);
  if (amount <= 0) {
    if (amount < 0) noise(play, thing, 'health', 'healSound', 0.5);
    return true;
  }
  hurt.safe = thing.number('health', 'safe');
  play.rules.emit({ type: 'hurt', who: thing, by: author(by) });
  noise(play, thing, 'health', 'hurtSound', 0.5);
  burst(play, thing, 'health', 'hurtEffect', 0.7);
  const shake = thing.number('health', 'shake');
  const seat = play.seatOf(thing);
  if (shake > 0 && (seat !== null || thing.tags.has('player')))
    play.cue({
      kind: 'shake',
      strength: shake,
      seconds: 0.25,
      ...(seat === null ? {} : { to: seat.id }),
    });
  if (hurt.amount > 0) return true;
  play.rules.emit({ type: 'beaten', who: thing, by: author(by) });
  noise(play, thing, 'health', 'goneSound', 0.6);
  burst(play, thing, 'health', 'goneEffect', 1);
  switch (thing.text('health', 'atZero')) {
    case 'destroy':
      play.destroy(thing);
      break;
    case 'respawn':
      hurt.amount = most;
      show(play, thing, hurt);
      if (play.mould !== null && play.seatOf(thing) !== null) play.start(thing);
      else play.sendHome(thing);
      break;
    case 'lose':
      play.end(false, 'Game over', null, play.seatOf(thing));
      break;
    case 'falls':
      goLimp(play, thing, pushOf(thing, by));
      break;
    default:
  }
  return true;
}

export function stepHealth(play: Play, dt: number): void {
  for (const thing of play.having('health')) {
    if (thing.gone) continue;
    const fresh = !thing.memory.has('hurt');
    const hurt = healthOf(thing);
    if (fresh) {
      show(play, thing, hurt);
      watch(play, thing);
    }
    hurt.safe = Math.max(0, hurt.safe - dt);
    const by = thing.text('health', 'hurtBy');
    if (by === '' || !thing.shown) continue;
    for (const other of touching(thing).now) {
      if (
        !other.gone &&
        other.tags.has(by) &&
        damage(play, thing, thing.number('health', 'damage'), false, other)
      )
        break;
    }
  }
}

export function stepPickups(play: Play, dt: number): void {
  const all = play.having('pickup');
  if (all.length === 0) return;
  const takers = new Map<string, Thing[]>();
  for (const thing of all) {
    const state = thing.remember('picked', () => ({ back: 0 }));
    if (state.back > 0) {
      state.back -= dt;
      if (state.back <= 0) {
        play.setHidden(thing, false);
        noise(play, thing, 'pickup', 'backSound', 0.4);
      }
      continue;
    }
    if (!thing.shown) continue;
    const tag = thing.text('pickup', 'by');
    let who = takers.get(tag);
    if (who === undefined) {
      who = play.tagged(tag);
      takers.set(tag, who);
    }
    const reach = thing.number('pickup', 'reach');
    for (const taker of who) {
      if (!taker.shown || taker === thing) continue;
      const half = play.solids.outline(taker)?.half ?? [0.3, 0.3, 0.3];
      const middle = play.solids.outline(taker)?.offset ?? [0, 0, 0];
      /* From the nearest point of whoever takes it, so a tall player reaches a coin at their feet. */
      const dx = Math.max(0, Math.abs(taker.x - thing.x) - half[0]);
      const dy = Math.max(0, Math.abs(taker.y + middle[1] - thing.y) - half[1]);
      const dz = Math.max(0, Math.abs(taker.z - thing.z) - half[2]);
      if (dx * dx + dy * dy + dz * dz > reach * reach) continue;
      const adds = thing.text('pickup', 'adds');
      const seat = play.seatOf(taker);
      if (adds !== '')
        play.setVariable(adds, play.number(adds, seat) + thing.number('pickup', 'amount'), seat);
      noise(play, thing, 'pickup', 'sound', 0.5);
      burst(play, thing, 'pickup', 'effect', 0.6);
      play.rules.emit({ type: 'touch', who: thing, by: taker });
      const back = thing.number('pickup', 'back');
      if (back > 0) {
        state.back = back;
        play.setHidden(thing, true);
      } else play.destroy(thing);
      break;
    }
  }
}

export function stepLife(play: Play, dt: number): void {
  for (const thing of [...play.having('life')]) {
    if (thing.gone) continue;
    const lived = thing.remember('lived', () => ({ seconds: 0 }));
    if (thing.on('life', 'touch')) watch(play, thing);
    lived.seconds += dt;
    const most = thing.number('life', 'seconds');
    if (most > 0 && lived.seconds >= most) {
      play.destroy(thing);
      continue;
    }
    if (!thing.on('life', 'touch')) continue;
    for (const other of touching(thing).now) {
      if (other.gone || !(play.solids.isSolid(other) || other.memory.has('walker'))) continue;
      noise(play, thing, 'life', 'sound', 0.5);
      burst(play, thing, 'life', 'effect', 0.4);
      play.destroy(thing);
      break;
    }
  }
}

/**
 * What was thrown at this computer, while somebody else's runs the game: what it hits is found here, where who threw it
 * sees it, and said. What that does to anybody is for the other to say.
 */
export function stepShots(play: Play, dt: number): void {
  const shots = play
    .having('life')
    .filter((one) => !one.gone && one.memory.has('thrower') && play.moves(one));
  for (const shot of shots) watch(play, shot);
  stepTouches(play);
  for (const shot of shots) {
    const lived = shot.remember('lived', () => ({ seconds: 0 }));
    lived.seconds += dt;
    const { now, was } = touching(shot);
    for (const other of now) if (!was.has(other)) play.hits?.(shot, other);
    const most = shot.number('life', 'seconds');
    const struck =
      shot.on('life', 'touch') &&
      [...now].some((one) => play.solids.isSolid(one) || one.memory.has('walker'));
    if (struck) {
      noise(play, shot, 'life', 'sound', 0.5);
      burst(play, shot, 'life', 'effect', 0.4);
    }
    if (struck || (most > 0 && lived.seconds >= most)) play.destroy(shot);
  }
}

/** Which way somebody felled is pushed: away from whoever felled them and a little up, or only up where nobody did. */
function pushOf(thing: Thing, by: Thing | null): [number, number, number] {
  if (by === null) return [0, 0.5, 0];
  const dx = thing.x - by.x;
  const dz = thing.z - by.z;
  const long = Math.hypot(dx, dz) || 1;
  return [(dx / long) * 3, 1, (dz / long) * 3];
}
