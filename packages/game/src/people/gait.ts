/**
 * Walking and running by how steep the ground is: the flat gait on a floor, the one for stairs on stairs, and something of both between.
 *
 * All of them have a foot ahead at the same part of their round, so they are mixed as they are. **A round of them goes different ways**, a walk's 1.42 metres and a walk's down a stair 0.96, and that is what a clock has to know: one that goes on by seconds has the feet slide by a third as soon as the stair begins. So a gait is told by how many rounds are over, and says how far the next one goes.
 *
 * What it gives up is a stair of one step: the ground is read over a stride, and a kerb is walked over with the flat walk. What would make it wrong is ground steeper than a stair, which nobody walks up.
 */
import { MOTIONS, sampleMotion } from './motions.ts';
import type { Motion } from './motions.ts';
import { CHANNELS, applyRow, mix } from './posture.ts';
import type { Placed, Row } from './posture.ts';
import type { Rig } from './rig.ts';
import { DOWN_RUN, DOWN_WALK, UP_RUN, UP_WALK } from './stairGaits.ts';

/** The gaits there are for a floor. */
export type Gait = 'walk' | 'run';

/** A flat gait, with what is walked instead of it down and up a stair, and how far a round of each goes, for somebody of 1.75 metres. */
interface OnSlopes {
  readonly flat: Motion;
  readonly goes: number;
  readonly down: Motion;
  readonly goesDown: number;
  readonly up: Motion;
  readonly goesUp: number;
}

const GAITS: Readonly<Record<Gait, OnSlopes>> = {
  walk: {
    flat: MOTIONS.walk,
    goes: 1.42 * MOTIONS.walk.seconds,
    down: MOTIONS.walkDown,
    goesDown: DOWN_WALK.step * 2,
    up: MOTIONS.walkUp,
    goesUp: UP_WALK.step * 2,
  },
  run: {
    flat: MOTIONS.run,
    goes: 4.3 * MOTIONS.run.seconds,
    down: MOTIONS.runDown,
    goesDown: DOWN_RUN.step * 2,
    up: MOTIONS.runUp,
    goesUp: UP_RUN.step * 2,
  },
};

/** How far a round of a flat gait goes, in metres, for somebody of 1.75. */
export const roundOf = (gait: Gait): number => GAITS[gait].goes;

/** Which gait a motion is, or undefined where it is neither. */
export const gaitOf = (motion: Motion): Gait | undefined =>
  motion === MOTIONS.walk ? 'walk' : motion === MOTIONS.run ? 'run' : undefined;

/** A ramp up to this steep is a floor, and from so much more it is a stair: height for each metre. */
const [RAMP, STAIR] = [0.14, 0.24];

const other: Row = new Float32Array(CHANNELS);
const own: Row = new Float32Array(CHANNELS);

/** How much of a gait for stairs there is on ground that steep, up or down: from none at a seventh to all of it at three eighths. */
export function steepnessOf(slope: number): number {
  const x = Math.max(0, Math.min(1, (Math.abs(slope) - RAMP) / STAIR));
  return x * x * (3 - 2 * x);
}

/**
 * A row of the flat gait brought to what it is on ground that steep, at the same part of its round. Answers how far a round goes then, in metres, for somebody of 1.75 metres.
 */
export function ontoSlope(gait: Gait, round: number, slope: number, row: Row): number {
  const one = GAITS[gait];
  const much = steepnessOf(slope);
  if (much <= 0) return one.goes;
  const stairs = slope < 0 ? one.down : one.up;
  sampleMotion(stairs, round * stairs.seconds, other);
  mix(row, other, much, row);
  return one.goes + ((slope < 0 ? one.goesDown : one.goesUp) - one.goes) * much;
}

/**
 * Pose a person as they walk or run over ground that steep, `slope` in height for each metre along their way, as `PersonBody.slope` has it: into `out`, which `createPlaced` makes. `round` is how many rounds of both feet are over. Answers how far a round goes in metres, for a body of 1.75: go on by `speed * dt / that` before the next picture, and no foot slides.
 */
export function playGait(rig: Rig, gait: Gait, round: number, slope: number, out: Placed): number {
  const { flat } = GAITS[gait];
  sampleMotion(flat, round * flat.seconds, own);
  const goes = ontoSlope(gait, round, slope, own);
  applyRow(rig, own, out);
  return goes;
}
