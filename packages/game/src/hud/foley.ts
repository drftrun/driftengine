/**
 * What is heard and seen of things because of how they move: steps, landings, bumps, and falling into water.
 *
 * It is read from where everything is and never asked of the game. So somebody at another computer is heard to walk as
 * much as whoever sits here, a run that goes back and over the same steps is heard once, and a game with no speakers is the
 * same game. Called once for each step that is shown.
 */
import { burst, noise } from '../runtime/noises.ts';
import type { Walker } from '../runtime/character.ts';
import type { Cue } from '../runtime/cues.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { surfaceAt } from '../runtime/water.ts';

interface Moving {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** How far they have walked since a foot last came down, and the fastest they have fallen since they left the ground. */
  walked: number;
  fall: number;
  grounded: boolean;
  wet: boolean;
  /** Steps until it may be heard to bump again. */
  quiet: number;
  fresh: boolean;
}

/** Faster than this between one step and the next is somebody who was put somewhere, and not somebody who moved. */
const PUT = 120;

export class Foley {
  private readonly known = new Map<Thing, Moving>();
  /** Straight to whoever shows it, and not into the run: what a run asks for is sent to everybody who plays it. */
  private readonly to: Pick<Play, 'cue' | 'place'>;

  constructor(show: (cue: Cue) => void) {
    this.to = { cue: show, place: (thing) => [thing.x, thing.y, thing.z] };
  }

  step(play: Play, dt: number): void {
    for (const thing of this.known.keys()) if (thing.gone || !thing.shown) this.known.delete(thing);
    for (const thing of play.having('character')) this.walks(play, thing, 'character', dt);
    for (const thing of play.having('mind'))
      if (!thing.components.has('character')) this.walks(play, thing, 'mind', dt);
    for (const thing of play.having('body'))
      if (thing.text('body', 'kind') === 'loose' && !thing.components.has('vehicle'))
        this.bumps(play, thing, 'body', 2.2, 11, dt);
    for (const thing of play.having('vehicle')) this.bumps(play, thing, 'vehicle', 3.2, 16, dt);
  }

  /** Where it is now against a step ago. Null where there is nothing to compare, as when it has just been put there. */
  private moved(thing: Thing, dt: number): { readonly now: Moving; readonly jolt: number } | null {
    const { x, y, z } = thing;
    const now = this.known.get(thing);
    if (now === undefined) {
      this.known.set(thing, {
        ...{ x, y, z, vx: 0, vy: 0, vz: 0, walked: 0, fall: 0 },
        ...{ grounded: true, wet: false, quiet: 0, fresh: true },
      });
      return null;
    }
    const [vx, vy, vz] = [(x - now.x) / dt, (y - now.y) / dt, (z - now.z) / dt];
    const put = vx * vx + vy * vy + vz * vz > PUT * PUT;
    const jolt = now.fresh || put ? 0 : Math.hypot(vx - now.vx, vy - now.vy, vz - now.vz);
    Object.assign(now, { x, y, z, fresh: put });
    if (put) Object.assign(now, { vx: 0, vy: 0, vz: 0, walked: 0, fall: 0 });
    else Object.assign(now, { vx, vy, vz });
    now.quiet = Math.max(0, now.quiet - 1);
    return { now, jolt };
  }

  private walks(play: Play, thing: Thing, type: 'character' | 'mind', dt: number): void {
    const walker = thing.memory.get('walker') as Walker | undefined;
    if (!thing.shown || walker === undefined) return;
    const moved = this.moved(thing, dt);
    if (moved === null) return;
    const { now } = moved;
    const speed = Math.hypot(now.vx, now.vz);
    const feet: [number, number, number] = [now.x, now.y - walker.feet, now.z];
    if (walker.grounded) {
      if (!now.grounded && now.fall > 3 && type === 'character') {
        noise(this.to, thing, type, 'landSound', Math.min(0.8, now.fall / 18), feet);
        burst(this.to, thing, type, 'landEffect', Math.min(2, now.fall / 9), feet);
      }
      now.fall = 0;
      now.walked += walker.speed > 0.2 ? speed * dt : 0;
      const tall = (walker.controller.halfHeight + walker.controller.radius) / 0.9;
      const runs = speed > 2.6 * tall;
      /* As long as their legs make it, and the same the picture of them takes: a stride is two of these. */
      if (now.walked > (runs ? 1.3 : 0.71) * tall) {
        now.walked = 0;
        noise(this.to, thing, type, 'stepSound', runs ? 0.3 : 0.16, feet);
        if (runs && type === 'character') burst(this.to, thing, type, 'stepEffect', 0.25, feet);
      }
    } else now.fall = Math.max(now.fall, -now.vy);
    now.grounded = walker.grounded;
    this.swims(play, now, feet[1]);
  }

  private bumps(
    play: Play,
    thing: Thing,
    type: 'body' | 'vehicle',
    least: number,
    most: number,
    dt: number,
  ): void {
    if (!thing.shown) return;
    const moved = this.moved(thing, dt);
    if (moved === null) return;
    const { now, jolt } = moved;
    if (jolt > least && now.quiet === 0) {
      now.quiet = 9;
      noise(this.to, thing, type, 'bumpSound', Math.min(1, jolt / most));
      if (type === 'body') burst(this.to, thing, type, 'bumpEffect', Math.min(1.6, jolt / 6));
    }
    const half = play.solids.outline(thing)?.half[1] ?? 0.5;
    this.swims(play, now, now.y - half);
  }

  /** Into the water from above, and fast enough to be heard. What bobs in it has not left it: `low` is its lowest point. */
  private swims(play: Play, now: Moving, low: number): void {
    const under = surfaceAt(play, now.x, now.z);
    const wet = under !== null && low < under.y + (now.wet ? 0.05 : -0.1);
    if (wet && !now.wet && now.vy < -1.4 && under !== null) {
      const at = [now.x, under.y, now.z] as const;
      const hard = Math.min(1, -now.vy / 9);
      noise(this.to, under.lake, 'water', 'splashSound', 0.25 + hard * 0.6, at);
      burst(this.to, under.lake, 'water', 'splashEffect', 0.5 + hard * 1.5, at);
    }
    now.wet = wet;
  }

  clear(): void {
    this.known.clear();
  }
}
