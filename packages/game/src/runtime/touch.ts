/**
 * Who touches whom, found once a step.
 *
 * **Only for things somebody asked about**: a thing with a rule about touching, with health, or gone at a touch. A
 * probe a little larger than the thing is laid over the world, because two things at rest against each other are
 * apart by a hair. What gives up: a thing faster than its own size in a step may pass through a thin one unseen.
 */
import { boxShape, capsuleShape, sphereShape } from '@driftengine/physics';
import type { ConvexShape } from '@driftengine/physics';
import type { Play } from './play.ts';
import { CHARACTER, SOLID, ZONE } from './solids.ts';
import type { Thing } from './thing.ts';

export interface Touching {
  now: Set<Thing>;
  was: Set<Thing>;
}

const MARGIN = 0.045;

interface Probe {
  readonly shape: ConvexShape;
  readonly middle: readonly [number, number, number];
}

function probeOf(play: Play, thing: Thing): Probe | null {
  const outline = play.solids.outline(thing);
  if (outline === undefined) return null;
  const known = thing.memory.get('probe') as
    { readonly outline: unknown; readonly probe: Probe } | undefined;
  if (known?.outline === outline) return known.probe;
  const [hx, hy, hz] = outline.half;
  const round = thing.memory.has('walker') || thing.text('shape', 'kind') === 'capsule';
  const ball = thing.text('shape', 'kind') === 'sphere' && !thing.components.has('body');
  const radius = Math.max(hx, hz) + MARGIN;
  const shape = round
    ? capsuleShape(radius, Math.max(0.01, hy + MARGIN - radius))
    : ball
      ? sphereShape(Math.max(hx, hy, hz) + MARGIN)
      : boxShape(hx + MARGIN, hy + MARGIN, hz + MARGIN);
  const probe: Probe = { shape, middle: outline.offset };
  thing.memory.set('probe', { outline, probe });
  return probe;
}

/** What a thing touches now and touched a step ago. */
export function touching(thing: Thing): Touching {
  return thing.remember('touching', () => ({ now: new Set<Thing>(), was: new Set<Thing>() }));
}

/** Ask for a thing's touches from now on. */
export function watch(play: Play, thing: Thing): void {
  if (thing.memory.has('touching')) return;
  touching(thing);
  play.watched.add(thing);
}

const NOBODY: ReadonlySet<Thing> = new Set();

export function stepTouches(play: Play): void {
  for (const thing of play.watched) {
    const held = touching(thing);
    const spare = held.was;
    held.was = held.now;
    held.now = spare;
    spare.clear();
    if (!thing.shown) continue;
    const probe = probeOf(play, thing);
    if (probe === null) continue;
    play.solids.overlapping(thing, probe.shape, probe.middle, SOLID | CHARACTER | ZONE, held.now);
    const thrower = thing.memory.get('thrower') as Thing | undefined;
    if (thrower !== undefined) held.now.delete(thrower);
    /* What somebody threw at another computer hits what it hit there: that is heard from them, and not looked for here. */
    if (thrower !== undefined && !play.moves(thing)) held.now.clear();
    for (const other of play.claimed.get(thing) ?? NOBODY) held.now.add(other);
    for (const other of held.now) {
      if (other.gone || other.memory.get('thrower') === thing) held.now.delete(other);
      else if (
        other.memory.has('thrower') &&
        !play.moves(other) &&
        play.claimed.get(thing)?.has(other) !== true
      )
        held.now.delete(other);
      else if (!held.was.has(other)) play.rules.emit({ type: 'touch', who: thing, by: other });
    }
    for (const other of held.was)
      if (!held.now.has(other)) play.rules.emit({ type: 'leave', who: thing, by: other });
  }
  play.claimed.clear();
}
