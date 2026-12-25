/**
 * What somebody stands on: where their two feet are, how much of their weight is over each, and whether they stand on both at all.
 *
 * Of the pose that `standIn` read last, and kept until the next one is taken, so that a body can be turned and moved and its feet put back.
 */
import type { Joint } from '@driftengine/drft';

import type { LegJoints } from './legBend.ts';
import { legOf } from './legBend.ts';
import type { PersonJoints } from './standing.ts';
import { jointOf, places, turns, within } from './standing.ts';

/** What each part weighs of the whole, and how far along itself its middle is. */
const [TRUNK, SKULL, UPPER, FORE] = [0.497, 0.081, 0.028, 0.022];
const [THIGH, SHIN, FOOT] = [0.1, 0.0465, 0.0145];
/** How far apart feet are for somebody to be on one of them, in legs: where it begins, and from where it is all there. */
const [NEAR, APART] = [0.09, 0.15];
/** How much one foot may be over the other, and how far the hips are over both for somebody who stands. */
const [LEVEL, STEP] = [0.06, 0.14];
const [LOW, HIGH] = [0.86, 0.93];
/** How fast a foot goes that is on its way somewhere, in legs a second, and how soon that is forgotten. */
const [STILL, WALKS] = [0.12, 0.35];
const FORGETS = 5;

export const smooth = (x: number): number => {
  const t = within(x, 0, 1);
  return t * t * (3 - 2 * t);
};

export class Footing {
  readonly legs: readonly [LegJoints, LegJoints];
  /** The ball and then the ankle of each foot, three numbers each, and how its foot and its toes are turned, four each. */
  readonly feet = new Float64Array(12);
  readonly soles = new Float64Array(16);
  /** How straight each leg is, 1 being all of it. */
  readonly straight = new Float64Array(2);
  /** How far apart the feet are, and which way over the ground the left one is from the right one. */
  apart = 0;
  x = 1;
  z = 0;
  /** How far along that way the right one is. */
  right = 0;
  /** How long a leg is. */
  long = 1;
  private readonly hips: number;
  private readonly neck: number;
  private readonly head: number;
  private readonly arms: readonly (readonly [upper: number, fore: number])[];
  private readonly was = new Float64Array(6);
  private known = false;
  private fast = 0;

  constructor(joints: readonly Joint[], person: PersonJoints, hips: number) {
    this.hips = hips;
    this.legs = [legOf(joints, person.left), legOf(joints, person.right)];
    this.neck = jointOf(joints, person.neck);
    this.head = jointOf(joints, person.head);
    this.arms = [person.left, person.right].map(
      ({ upperArm, forearm }) => [jointOf(joints, upperArm), jointOf(joints, forearm)] as const,
    );
  }

  /** It was not seen for a while, so where its feet were says nothing of how fast they go. */
  forget(): void {
    this.known = false;
    this.fast = 0;
  }

  /** Take the feet of the pose that was read. Answers how much of its weight is on the left one. */
  take(): number {
    const { feet, soles } = this;
    for (let i = 0; i < 2; i += 1) {
      const leg = this.legs[i] as LegJoints;
      for (let c = 0; c < 3; c += 1) {
        feet[i * 6 + c] = places[leg.toe * 3 + c] as number;
        feet[i * 6 + 3 + c] = places[leg.foot * 3 + c] as number;
      }
      for (let c = 0; c < 4; c += 1) {
        soles[i * 8 + c] = turns[leg.foot * 4 + c] as number;
        soles[i * 8 + 4 + c] = turns[leg.toe * 4 + c] as number;
      }
      const long = apartOf(leg.thigh, leg.shin) + apartOf(leg.shin, leg.foot);
      this.straight[i] = apartOf(leg.thigh, leg.foot) / long;
      if (i === 0) this.long = long;
    }
    const rx = this.bears(1, 0);
    const rz = this.bears(1, 2);
    const x = this.bears(0, 0) - rx;
    const z = this.bears(0, 2) - rz;
    this.apart = Math.sqrt(x * x + z * z);
    this.x = this.apart < 1e-6 ? 1 : x / this.apart;
    this.z = this.apart < 1e-6 ? 0 : z / this.apart;
    this.right = rx * this.x + rz * this.z;
    return (this.weighs() - this.right) / Math.max(this.apart, 1e-3);
  }
  /** Where a foot bears on the ground, between its ball and its ankle. */
  private bears(foot: number, c: number): number {
    return (
      0.45 * (this.feet[foot * 6 + c] as number) + 0.55 * (this.feet[foot * 6 + 3 + c] as number)
    );
  }

  /** Where the middle of the body that was read is, along the way from the right foot to the left one. */
  weighs(): number {
    const { neck, head } = this;
    let sum = TRUNK * 0.5 * (this.along(this.hips) + this.along(neck)) + SKULL * this.along(head);
    for (let i = 0; i < 2; i += 1) {
      const arm = this.arms[i] as readonly [number, number];
      const upper = arm[0];
      const fore = arm[1];
      const { thigh, shin, foot, toe } = this.legs[i] as LegJoints;
      sum += UPPER * 0.56 * this.along(upper) + (UPPER * 0.44 + FORE) * this.along(fore);
      sum += THIGH * (0.57 * this.along(thigh) + 0.43 * this.along(shin));
      sum += SHIN * (0.57 * this.along(shin) + 0.43 * this.along(foot));
      sum += FOOT * 0.5 * (this.along(foot) + this.along(toe));
    }
    return sum;
  }
  private along(joint: number): number {
    return (places[joint * 3] as number) * this.x + (places[joint * 3 + 2] as number) * this.z;
  }

  /** How much whoever was taken stands on both feet: 0 for who walks, sits, kneels, has one up or has them together. */
  stands(dtSec: number): number {
    const { long, feet, was } = this;
    /* A foot that has just been somewhere is on its way for a moment longer: at either end of a step it stands still, and nobody stands. */
    let fast = this.fast * Math.exp(-dtSec * FORGETS);
    for (let i = 0; i < 2; i += 1) {
      let went = 0;
      for (let c = 0; c < 3; c += 1) {
        const now = feet[i * 6 + c] as number;
        went += (now - (was[i * 3 + c] as number)) ** 2;
        was[i * 3 + c] = now;
      }
      if (this.known && dtSec > 1e-5) fast = Math.max(fast, Math.sqrt(went) / dtSec / long);
    }
    this.known = true;
    this.fast = Math.min(fast, WALKS * 3);
    const over = Math.abs((feet[1] as number) - (feet[7] as number)) / long;
    const hips =
      (places[this.legs[0].thigh * 3 + 1] as number) +
      (places[this.legs[1].thigh * 3 + 1] as number);
    const high = (hips - (feet[4] as number) - (feet[10] as number)) / 2 / long;
    return (
      smooth((this.apart / long - NEAR) / (APART - NEAR)) *
      (1 - smooth((over - LEVEL) / (STEP - LEVEL))) *
      smooth((high - LOW) / (HIGH - LOW)) *
      (1 - smooth((fast - STILL) / (WALKS - STILL)))
    );
  }
}

/** How far apart two joints are in the pose that was read. */
export function apartOf(a: number, b: number): number {
  const x = (places[a * 3] as number) - (places[b * 3] as number);
  const y = (places[a * 3 + 1] as number) - (places[b * 3 + 1] as number);
  const z = (places[a * 3 + 2] as number) - (places[b * 3 + 2] as number);
  return Math.sqrt(x * x + y * y + z * z);
}
