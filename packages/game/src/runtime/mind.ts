/** Minds: where somebody who is not the player wants to go, said as a wish their character carries out. */
import { wayTo } from './paths.ts';
import { planOf } from './plan.ts';
import { exactCos, exactSin } from '@driftengine/core';
import { walkerOf } from './character.ts';
import { noise } from './noises.ts';
import type { Play } from './play.ts';
import { SOLID } from './solids.ts';
import type { Thing } from './thing.ts';

interface Thought {
  /** Where it is going, over the ground. */
  x: number;
  z: number;
  next: number;
  wait: number;
  stuck: number;
  /** Who it has noticed, kept a moment after they are out of sight. */
  noticed: number;
}

/** The nearest with a tag that it can see. */
function notice(play: Play, thing: Thing, sight: number): Thing | undefined {
  let best: Thing | undefined;
  let near = sight * sight;
  for (const one of play.tagged(thing.text('mind', 'target'))) {
    if (one === thing || !one.shown) continue;
    const d = (one.x - thing.x) ** 2 + (one.y - thing.y) ** 2 + (one.z - thing.z) ** 2;
    if (d > near) continue;
    if (thing.on('mind', 'walls')) {
      const hit = play.solids.along(
        [thing.x, thing.y + 0.6, thing.z],
        [one.x, one.y + 0.6, one.z],
        SOLID,
        thing.body,
      );
      if (hit !== null && hit.thing !== one) continue;
    }
    near = d;
    best = one;
  }
  return best;
}

function wander(play: Play, thing: Thing, thought: Thought): void {
  const area = thing.number('mind', 'area');
  const angle = play.chance() * Math.PI * 2;
  const far = Math.sqrt(play.chance()) * area;
  thought.x = (thing.home[0] as number) + exactCos(angle) * far;
  thought.z = (thing.home[2] as number) + exactSin(angle) * far;
  thought.wait = 0.4 + play.chance() * 1.8;
}

/** Where a mind walks to this step, written in place. */
const WAY: [number, number] = [0, 0];

export function stepMinds(play: Play, dt: number): void {
  for (const thing of play.having('mind')) {
    if (!thing.shown) continue;
    const walker = walkerOf(play, thing);
    const { wish } = walker;
    wish.x = 0;
    wish.z = 0;
    wish.jump = false;
    if (!thing.on('mind', 'running')) continue;
    const thought = thing.remember<Thought>('thought', () => ({
      x: thing.x,
      z: thing.z,
      next: 0,
      wait: 0,
      stuck: 0,
      noticed: 0,
    }));
    let kind = thing.text('mind', 'kind');
    let keep = 0.3;
    let slow = 1;
    /* Whom it sees, where its plan needed to know before the step did. */
    let looked: Thing | undefined | null = null;

    if (kind === 'plan') {
      looked = notice(play, thing, thing.number('mind', 'sight'));
      const doing = planOf(play, thing, looked);
      if (doing === null || doing === 'stand') continue;
      if (doing === 'home') {
        thought.x = thing.home[0] as number;
        thought.z = thing.home[2] as number;
        slow = 0.5;
      }
      kind = doing;
    }

    if (kind === 'chase' || kind === 'flee') {
      const seen = looked === null ? notice(play, thing, thing.number('mind', 'sight')) : looked;
      if (seen !== undefined) {
        if (thought.noticed <= 0) noise(play, thing, 'mind', 'seesSound', 0.5);
        thought.noticed = 1.5;
        if (kind === 'chase') {
          thought.x = seen.x;
          thought.z = seen.z;
          keep = thing.number('mind', 'keep');
        } else {
          thought.x = thing.x * 2 - seen.x;
          thought.z = thing.z * 2 - seen.z;
        }
      } else if (thought.noticed > 0) thought.noticed -= dt;
      else if (kind === 'chase') {
        /* It lost them: home again, at a walk. */
        thought.x = thing.home[0] as number;
        thought.z = thing.home[2] as number;
        slow = 0.5;
      } else continue;
    } else if (kind === 'patrol') {
      const points = thing.components.get('mind')?.['points'] as readonly (readonly [
        number,
        number,
        number,
      ])[];
      const at = points[thought.next % Math.max(1, points.length)] ?? [0, 0, 0];
      thought.x = (thing.home[0] as number) + at[0];
      thought.z = (thing.home[2] as number) + at[2];
    }

    const dx = thought.x - thing.x;
    const dz = thought.z - thing.z;
    const far = Math.sqrt(dx * dx + dz * dz);
    if (far <= keep) {
      thought.stuck = 0;
      if (kind === 'patrol') thought.next += 1;
      if (kind === 'wander') {
        thought.wait -= dt;
        if (thought.wait <= 0) wander(play, thing, thought);
      }
      continue;
    }
    /* Towards the next corner of the way round what is in the way, where it finds its way; straight at it where not. */
    let wx = dx;
    let wz = dz;
    if (thing.on('mind', 'findsWay')) {
      wayTo(play, thing, thought.x, thought.z, dt, WAY);
      wx = WAY[0] - thing.x;
      wz = WAY[1] - thing.z;
    }
    const along = Math.hypot(wx, wz) || 1;
    wish.x = (wx / along) * slow;
    wish.z = (wz / along) * slow;
    /* Walking and getting nowhere: something is in the way. Hop it, and if that fails, want something else. */
    thought.stuck =
      walker.speed < 0.25 * walker.controller.maxSpeed * slow ? thought.stuck + dt : 0;
    if (thought.stuck > 0.35 && thought.stuck < 1) wish.jump = true;
    if (thought.stuck > 1.4) {
      thought.stuck = 0;
      if (kind === 'wander') wander(play, thing, thought);
      if (kind === 'patrol') thought.next += 1;
    }
  }
}
