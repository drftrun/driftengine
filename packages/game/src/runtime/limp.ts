/**
 * Somebody who falls as a body falls: a ragdoll built from their joints as they stand, going as they were going
 * and given the push that felled them, and left to the world. What their health says at nothing, where it says they fall.
 *
 * Built from the rig standing, not from the motion they were in, because the motion is the view's and the ragdoll is the
 * world's: the run makes it, the same for every computer and for a game played again, and the picture only reads it. What
 * that gives up is the first frame, where somebody mid-stride stands for an instant before they fall.
 */
import { ragdollFromBones } from '@driftengine/physics';
import type { Ragdoll } from '@driftengine/physics';
import { rigOfLook } from '../people/figure.ts';
import { shapeOfDoll } from '../people/doll.ts';
import { jointsGo, limitsOfRig } from '../people/limits.ts';
import { lookFrom } from '../people/look.ts';
import { PARENT } from '../people/rig.ts';
import { walkerOf } from './character.ts';
import type { Play } from './play.ts';
import type { Thing } from './thing.ts';

/** A ragdoll, once a thing has gone limp: the view draws it, the run follows it. */
export interface Limp {
  readonly doll: Ragdoll;
}

export const limpOf = (thing: Thing): Limp | undefined =>
  thing.memory.get('limp') as Limp | undefined;

/** Let somebody fall: their own body taken away, and a ragdoll put where they stand and pushed. */
export function goLimp(play: Play, thing: Thing, push: readonly [number, number, number]): void {
  if (!thing.components.has('person') || limpOf(thing) !== undefined) return;
  const rig = rigOfLook(lookFrom(thing.components.get('person') ?? {}));
  const m = thing.node.worldMatrix;
  const matrices = new Float32Array(rig.at.length * 16);
  rig.at.forEach(([x, y, z], j) => {
    /* Each joint turned as the thing is, where the thing's matrix carries its place in the rig. */
    matrices.set(
      [
        m[0] as number,
        m[1] as number,
        m[2] as number,
        0,
        m[4] as number,
        m[5] as number,
        m[6] as number,
        0,
        m[8] as number,
        m[9] as number,
        m[10] as number,
        0,
        (m[0] as number) * x + (m[4] as number) * y + (m[8] as number) * z + (m[12] as number),
        (m[1] as number) * x + (m[5] as number) * y + (m[9] as number) * z + (m[13] as number),
        (m[2] as number) * x + (m[6] as number) * y + (m[10] as number) * z + (m[14] as number),
        1,
      ],
      j * 16,
    );
  });
  /* On as fast as they were going, which is what has somebody shot in a run go down along it. */
  const going = thing.memory.has('walker') ? walkerOf(play, thing).controller : null;
  const [vx, vy, vz] = [going?.velX ?? 0, going?.velY ?? 0, going?.velZ ?? 0];
  play.solids.remove(thing);
  const { world } = play.solids;
  const doll = ragdollFromBones(world, PARENT, matrices, {
    density: 985,
    ...shapeOfDoll(rig),
    /* What other bodies meet, and not each other: a body crumpling into itself is what shakes. */
    layer: 1,
    mask: 1,
    /* Whoever's joints are kept to how far they go falls as a body does, with knees that are hinges. */
    ...(jointsGo(thing.text('person', 'joints')) === null ? {} : { limits: limitsOfRig(rig) }),
  });
  for (const [j, body] of doll.bodyOf.entries()) {
    if (body < 0) continue;
    world.setVelocity(body, vx + push[0], vy + push[1], vz + push[2]);
    play.solids.track(body, (moved) => {
      doll.bodyOf[j] = moved;
    });
  }
  thing.memory.set('limp', { doll });
  /* Taken away with the thing, as its own body would be. */
  thing.memory.set('release', () => {
    /* One at a time, each as it is numbered now: taking one away can move another of them into its place. */
    for (let j = 0; j < doll.bodyOf.length; j += 1) {
      const body = doll.bodyOf[j] as number;
      if (body < 0) continue;
      doll.bodyOf[j] = -1;
      play.solids.removeBody(body);
    }
  });
}

/** Keep a limp thing where its body lies, for whatever follows it: a camera, a sound, a rule about where it is. */
export function stepLimp(play: Play): void {
  for (const thing of play.having('person')) {
    const limp = limpOf(thing);
    if (limp === undefined) continue;
    thing.node.setPosition(limp.doll.rootX(), limp.doll.rootY(), limp.doll.rootZ());
  }
}
