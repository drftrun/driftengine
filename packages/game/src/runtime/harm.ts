/** Health, pickups and lifetimes: the three small things nearly every game counts. */
import type { Play } from './play.ts';
import type { Thing } from './thing.ts';
import { touching, watch } from './touch.ts';

interface Hurt {
  amount: number;
  safe: number;
}

export function healthOf(thing: Thing): Hurt {
  return thing.remember('hurt', () => ({ amount: thing.number('health', 'amount'), safe: 0 }));
}

function show(play: Play, thing: Thing, hurt: Hurt): void {
  const shown = thing.text('health', 'shown');
  if (shown !== '') play.setVariable(shown, hurt.amount);
}

/** Take health away, or give it back below zero. Answers whether it was felt. */
export function damage(play: Play, thing: Thing, amount: number, ignoreSafe = false): boolean {
  if (!thing.components.has('health') || thing.gone) return false;
  const hurt = healthOf(thing);
  if (amount > 0 && hurt.safe > 0 && !ignoreSafe) return false;
  const most = thing.number('health', 'amount');
  hurt.amount = Math.min(most, hurt.amount - amount);
  show(play, thing, hurt);
  if (amount <= 0) return true;
  hurt.safe = thing.number('health', 'safe');
  play.rules.emit({ type: 'hurt', who: thing });
  play.cue({ kind: 'sound', file: null, built: 'hit', volume: 0.5, at: play.place(thing) });
  if (hurt.amount > 0) return true;
  switch (thing.text('health', 'atZero')) {
    case 'destroy':
      play.cue({ kind: 'burst', look: 'smoke', amount: 1, at: play.place(thing) });
      play.destroy(thing);
      break;
    case 'respawn':
      hurt.amount = most;
      show(play, thing, hurt);
      play.sendHome(thing);
      break;
    case 'lose':
      play.end(false, 'Game over', null);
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
        damage(play, thing, thing.number('health', 'damage'))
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
      if (state.back <= 0) play.setHidden(thing, false);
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
      if (adds !== '') play.setVariable(adds, play.number(adds) + thing.number('pickup', 'amount'));
      const sound = thing.text('pickup', 'sound');
      if (sound !== 'none')
        play.cue({ kind: 'sound', file: null, built: sound, volume: 0.5, at: play.place(thing) });
      play.cue({ kind: 'burst', look: 'stars', amount: 0.6, at: play.place(thing) });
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
      play.cue({ kind: 'burst', look: 'sparks', amount: 0.4, at: play.place(thing) });
      play.destroy(thing);
      break;
    }
  }
}
