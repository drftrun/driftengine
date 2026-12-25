/*! DriftEngine | Copyright 2026 Drift Technologies | Apache-2.0 | https://github.com/drftrun/driftengine */
/**
 * DriftAnimator: a person's movement from a few poses, done the way real people do it, with every joint looked after.
 *
 * Three parts, each of use without the other two. `makeMovement` goes through poses that say where the hips, the hands and the
 * feet are. With a `Crowd`, recorded people, what is between the poses is somebody's own movement. `checkMovement` says what a
 * body cannot do, of any movement at all. Nothing here reads a clock, a page or a device, so it runs in a worker and in Node.
 */
export type { Part, PersonJoint, PersonMade, PersonRig, Side } from './person.ts';
export { PARTS, personRig } from './person.ts';
export type { Girth } from './shape.ts';
export type { Movement } from './movement.ts';
export { RATE, fromOwn, ownTurns, placesOf, still } from './movement.ts';
export type { FootPose, HandPose, PersonPose } from './pose.ts';
export type { Livelier, MovementAsked, MovementMade } from './make.ts';
export { livelier, makeMovement } from './make.ts';
export type { SparseKeys } from './sparse.ts';
export { sparseKeys } from './sparse.ts';
export type { Landing } from './embody.ts';
export { embodied } from './embody.ts';
export type { Meant } from './purpose.ts';
export type { Recordings } from './recordings.ts';
export { openRecordings, readRecordings } from './recordings.ts';
export { Crowd } from './crowd.ts';
export type { MovementClip, MovementTrack } from './clip.ts';
export { movementClip } from './clip.ts';
export type { Checking, Finding, Wrong } from './check.ts';
export { checkMovement, snapIn } from './check.ts';
export type { EvenTime, EveningTime } from './evenTime.ts';
export { evenTime } from './evenTime.ts';
export type { Limits } from './held.ts';
export { heldTo } from './held.ts';
