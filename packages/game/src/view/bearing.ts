/**
 * What somebody's state in a game says about their body: whether they are on their feet, how far they have let go of themselves,
 * which limb strikes and what their head is for. Numbers for `@driftengine/animation`, which knows of none of it.
 */
import { LIMBS, createPose } from '@driftengine/animation';
import type { Fighter } from '../fight/fighter.ts';
import { noTurns, turnsAt } from '../people/handMade.ts';
import { MOTIONS, sampleMotion } from '../people/motions.ts';
import type { Motion } from '../people/motions.ts';
import { CHANNELS, airOf, applyRow, applyTurns, createPlaced } from '../people/posture.ts';
import type { Row } from '../people/posture.ts';
import { JOINTS, indexOf, ordinaryRig } from '../people/rig.ts';
import type { AnimationData } from '../project/types.ts';
import type { Walker } from '../runtime/character.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Posed } from './alive.ts';

const FEET = [indexOf('leftFoot'), indexOf('rightFoot')] as const;
const HANDS = [indexOf('leftHand'), indexOf('rightHand')] as const;
export const ARMS = LIMBS.leftArm | LIMBS.rightArm;
const ALL = ARMS | LIMBS.leftLeg | LIMBS.rightLeg;
/** How near somebody is before a head turns to them where nothing says whom it looks at, in metres. */
const NEAR = 5;
/** How many steps after it lands a blow has its limb do just as it is told. */
const LANDED = 5;

/** Whom somebody looks at: who they were told to, who they fight, or whoever is near. */
export function whoOf(play: Play, thing: Thing, fighter: Fighter | undefined): Thing | null {
  const said = thing.text('person', 'watches');
  if (said !== '') return play.find(said, thing) ?? null;
  if (fighter?.foe) return fighter.foe.thing;
  return nearer(play.tagged('player'), thing, nearer(play.having('person'), thing, null));
}
/** Whoever of these is nearest to somebody, where that is nearer than who was found already. */
function nearer(all: Iterable<Thing>, thing: Thing, best: Thing | null): Thing | null {
  let least = best === null ? NEAR * NEAR : away(best, thing);
  for (const one of all) {
    if (one === thing || !one.shown) continue;
    const gone = away(one, thing);
    if (gone >= least) continue;
    best = one;
    least = gone;
  }
  return best;
}
const away = (a: Thing, b: Thing): number => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
/** Whether somebody stands on their own feet, so that the ground is what their feet go by. */
export function onFeet(
  thing: Thing,
  fighter: Fighter | undefined,
  walker: Walker | undefined,
  posed: Posed,
): boolean {
  /* What floats or drives carries its own floor along, and whoever is it sits in it. */
  if (thing.carried !== null || thing.components.has('boat') || thing.components.has('car'))
    return false;
  if (posed.row !== null && airOf(posed.row) > 0.5) return false;
  if (fighter !== undefined)
    return (
      fighter.y === 0 &&
      fighter.state !== 'up' &&
      fighter.state !== 'down' &&
      fighter.state !== 'held' &&
      fighter.state !== 'rising'
    );
  return walker === undefined || !walker.stepped || walker.grounded;
}

/** How far somebody has let go of themselves: not at all on their feet, a little as they are hit, mostly in the air and as they land. */
export function looseness(fighter: Fighter | undefined, walker: Walker | undefined): number {
  if (fighter === undefined) return walker?.stepped === true && !walker.grounded ? 0.25 : 0;
  switch (fighter.state) {
    case 'up':
      return 0.75;
    case 'down':
      /* Going down they are still somebody; as they land, nobody. At rest there is hardly anything left to swing. */
      if (fighter.health <= 0) return 0.9;
      return fighter.since < 8 ? 0.2 : fighter.since < 40 ? 0.72 : 0.45;
    case 'held':
      /* Held, they are somebody's to move. Let go of, they are nobody's. */
      return fighter.since * 2 > fighter.lasts ? 0.6 : 0.1;
    case 'stunned':
      return 0.16;
    case 'jump':
      return 0.15;
    default:
      return 0;
  }
}

const reaching = new WeakMap<object, number>();
const spare = createPlaced(createPose(JOINTS.length));
const spareRow: Row = new Float32Array(CHANNELS);
const spareTurns = noTurns(JOINTS.length);
const ORDINARY = ordinaryRig();

/** The limb a blow lands with: the hand or the foot that is farthest ahead as it does. Worked out once for each motion. */
function strikesWith(motion: Motion, handMade: AnimationData | null): number {
  const key = handMade ?? motion;
  const known = reaching.get(key);
  if (known !== undefined) return known;
  if (handMade === null) {
    sampleMotion(motion, motion.hit, spareRow);
    applyRow(ORDINARY, spareRow, spare);
  } else {
    for (const turn of spareTurns) turn.splice(0, 4, 0, 0, 0, 1);
    turnsAt(handMade, handMade.lands ?? motion.hit, JOINTS, spareTurns, [0, 0, 0]);
    applyTurns(ORDINARY, spareTurns, [0, 0, 0], spare);
  }
  const ahead = (j: number): number => spare.at[j * 3 + 2] as number;
  const limbs = [
    [ahead(HANDS[0]), LIMBS.leftArm],
    [ahead(HANDS[1]), LIMBS.rightArm],
    [ahead(FEET[0]), LIMBS.leftLeg],
    [ahead(FEET[1]), LIMBS.rightLeg],
  ] as const;
  const [, limb] = limbs.reduce((a, b) => (b[0] > a[0] ? b : a));
  reaching.set(key, limb);
  return limb;
}

/** The limbs that do just as they are told: the one that strikes until it is on its way home, and the hands that hold somebody. */
export function firmOf(fighter: Fighter | undefined, posed: Posed): number {
  if (fighter === undefined || fighter.move === null) return 0;
  if (fighter.state === 'holding') return ARMS;
  if (fighter.state !== 'move' || fighter.since >= fighter.move.startup + LANDED) return 0;
  return posed.clip ? ALL : strikerOf(fighter, posed.motion, posed.handMade);
}

/** The limb that the move strikes with that somebody is in, or none. */
export function strikerOf(
  fighter: Fighter,
  motion: Motion,
  handMade: AnimationData | null,
): number {
  if (fighter.state !== 'move' || fighter.move === null) return 0;
  const limb = strikesWith(motion, handMade);
  if (!fighter.move.mirrored) return limb;
  return limb === LIMBS.leftArm
    ? LIMBS.rightArm
    : limb === LIMBS.rightArm
      ? LIMBS.leftArm
      : limb === LIMBS.leftLeg
        ? LIMBS.rightLeg
        : LIMBS.leftLeg;
}

/** How soon whoever has won goes over to the other leg, beside somebody who waits. */
const PROUD = 4;
/**
 * How soon somebody who has nothing to do goes over from one leg to the other, or 0 for who has: whoever aims or has their hands full, and
 * whoever is in a fight, until it is theirs.
 */
export function atEase(fighter: Fighter | undefined, posed: Posed): number {
  if (posed.aims || posed.holds) return 0;
  if (fighter === undefined) return 1;
  const isShown = posed.motion === MOTIONS.win || posed.handMade !== null;
  return fighter.state === 'still' && isShown ? PROUD : 0;
}

/** How awake a head is and how much of it goes after somebody: what they are in the middle of has the rest of it. */
export interface Heed {
  awake: number;
  follows: number;
}
export function attend(fighter: Fighter | undefined, posed: Posed, out: Heed): void {
  const { motion } = posed;
  if (fighter === undefined) {
    /* A movement somebody asked for by name has a head of its own, and it is mostly that. */
    const own = posed.asked && (posed.handMade !== null || posed.clip || !motion.loop);
    if (posed.aims) heeds(out, 0.3, 0);
    else if (own) heeds(out, 0.35, 0);
    else heeds(out, 1, motion === MOTIONS.run ? 0.5 : 1);
    return;
  }
  switch (fighter.state) {
    case 'move':
      heeds(out, 0.25, 0.45);
      return;
    case 'rising':
      heeds(out, 0, 0.6);
      return;
    case 'stunned':
    case 'up':
    case 'down':
    case 'held':
    case 'holding':
      heeds(out, 0, 0);
      return;
    default:
      /* Whoever has won or lost has a movement for it, down to their head. */
      if (motion === MOTIONS.win || motion === MOTIONS.lose) heeds(out, 0, 0);
      else heeds(out, 1, 1);
  }
}
function heeds(out: Heed, awake: number, follows: number): void {
  out.awake = awake;
  out.follows = follows;
}
