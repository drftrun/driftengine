/**
 * Faces that belong to nobody, out of the one head a game brings.
 *
 * Whoever is made has the head's own points, triangles, texture coordinates, joints and shapes, so one picture, one set of teeth and every smile and word serves
 * all of them. A seed is all there is to keep of a person: the same head, the same ways and the same seed are the same face again, on another browser but for
 * the last digits of where a point is.
 *
 * **Nobody comes out as the middle of everybody.** Added up over thirty ways, chance gives a few people who are hardly anyone, and they are the ones a crowd is
 * remembered by. So each is taken as far from the head as people mostly are, along the way they differ from it already.
 *
 * What it costs is some sixty milliseconds a face, for seven thousand points and four shapes, once, as people are made and never in a frame, and a mesh of its own on the card for each. What it gives up is
 * hair, brows and lashes that are meshes of their own, which have to be told where the skin went, and everything a skin's picture says of age and colour. What
 * would make it wrong is a head whose neck, ears or eyes are meshes that meet the skin along a seam above the mark at the neck: they do not come along.
 */
import { mulberry32 } from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';

import { atRest } from './atRest.ts';
import { Carried, matrixOf } from './carried.ts';
import { farthest } from './cast.ts';
import type { EyeLids } from './eyeLids.ts';
import { TEAR, onBall } from './eyeLids.ts';
import { faceWays } from './faceWays.ts';
import type { FaceEye, FaceHead, Place } from './head.ts';
import { FaceFrame, dot, less, placeAt } from './head.ts';
import { blinksOf, lidsOf, shapeAt } from './lidsOnEyes.ts';
import { LooksApart } from './seen.ts';
import { shutLids, withShut } from './shutLids.ts';
import { turnedAs } from './turnedAs.ts';
import type { FaceWay } from './ways.ts';
import { onHead, together } from './ways.ts';

/** Nobody has more than so many spreads of anything: past that it is a mask of somebody. */
const FAR = 2.2;

/** Where an eye of somebody is. It is as large as the head's: people's eyes hardly differ, and one that grew with its face would be a doll's. */
export interface MadeEye {
  readonly middle: Place;
  readonly radius: number;
  /** For the mesh the head's own eye is drawn with: takes it to its place, at its real size. Column by column. */
  readonly matrix: Float32Array;
}

/** Somebody. */
export interface MadeFace {
  /** The head's skin with other points, normals and shapes. All else is the head's own array and not a copy. */
  readonly skin: MeshData;
  /** Their left one and their right one, or none where the head says nothing of its eyes. */
  readonly eyes: readonly MadeEye[];
  /** For the mesh the head's own teeth are drawn with. Column by column. */
  readonly teeth: Float32Array;
  /** How much of each way they have, in spreads, in the order of the ways. */
  readonly weights: Float64Array;
}

/** How `FaceMaker.cast` looks for people who are unlike each other: from which seed, and among how many. */
export interface CastOptions {
  /** Which cast: another number is other people. */
  readonly seed?: number;
  /** How many are drawn to choose from: twelve for each that is wanted, and no fewer than 96. */
  readonly among?: number;
}

/** An eye with what is true of its lids on the head as it was brought. */
interface KeptLids {
  readonly lids: EyeLids;
  readonly across: number;
  readonly open: Kept;
  readonly shut?: Kept & { readonly target: number };
}
/** How far from the ball's middle the edge is, and how near to it each triangle over the ball comes. */
interface Kept {
  readonly radii: Float64Array;
  readonly clear: Float64Array;
}

/** Makes people from one head: `from` one of a seed, `cast` those who look least alike. Made once, as a game loads. */
export class FaceMaker {
  /** How many ways people differ here, which is how many weights somebody has. */
  readonly count: number;
  private readonly ways: readonly Float32Array[];
  private readonly looks: LooksApart;
  private readonly carried: Carried;
  private readonly eyes: readonly KeptLids[];

  /** `ways` are the head's own where nothing is said: `faceWays(head)`. */
  constructor(
    private readonly head: FaceHead,
    ways: readonly FaceWay[] = faceWays(head),
  ) {
    const frame = new FaceFrame(head);
    const { skin } = head;
    this.ways = onHead(skin, frame, ways);
    atRest(head, frame, this.ways);
    this.count = ways.length;
    this.looks = new LooksApart(skin, frame, this.ways);
    this.carried = new Carried(skin, frame, head.teeth);
    const blinks = blinksOf(head);
    this.eyes = lidsOf(head, frame).map((lids, i): KeptLids => {
      const { middle } = lids.eye;
      const kept = (at: ArrayLike<number>): Kept => ({
        radii: lids.radii(at, middle),
        clear: lids.off.clear(at, middle),
      });
      const { inner, long, ways: to } = lids.line(skin.positions);
      const target = blinks[i];
      return {
        lids,
        across: dot(less(middle, inner), to[0]) / long,
        open: kept(skin.positions),
        ...(target === undefined
          ? {}
          : { shut: { ...kept(shapeAt(skin, skin.positions, target)), target } }),
      };
    });
  }

  /** The numbers somebody is told by. `strength` is how much they are themselves: 0 is the head, 1 as people are, and past that a caricature. */
  weights(seed: number, strength = 1): Float64Array {
    const roll = mulberry32(seed);
    /* Three dice are mostly in the middle and never farther out than three spreads. */
    const drawn = Float64Array.from(this.ways, () => (roll() + roll() + roll() - 1.5) * 2);
    const far = this.looks.apart(drawn);
    const much = far > 0 ? this.looks.usual / far : 0;
    return drawn.map((x) => Math.max(-FAR, Math.min(FAR, x * much)) * strength);
  }

  /** How far apart two people look, in the measure of the mesh: how far the skin one sees is from the other's, all of it together. */
  apart(one: ArrayLike<number>, other: ArrayLike<number>): number {
    return this.looks.apart(one, other);
  }

  /** The seeds of people who are as unlike each other as can be found, the most unlike first. */
  cast(count: number, { seed = 1, among = Math.max(96, count * 12) }: CastOptions = {}): number[] {
    const roll = mulberry32(seed);
    const seeds = Array.from({ length: among }, () => Math.floor(roll() * 2 ** 31));
    const drawn = seeds.map((one) => this.weights(one));
    return farthest(count, among, (a, b) =>
      this.looks.apart(drawn[a] as Float64Array, drawn[b] as Float64Array),
    ).map((i) => seeds[i] as number);
  }

  /** Whoever has that seed. */
  from(seed: number, strength = 1): MadeFace {
    return this.with(this.weights(seed, strength));
  }

  /** Whoever has so much of each way, in spreads: for a face that is set by hand, or kept as its numbers. */
  with(weights: ArrayLike<number>): MadeFace {
    if (weights.length !== this.count)
      throw new Error(`Faces: ${weights.length} weights for ${this.count} ways`);
    const { head } = this;
    const own = Float64Array.from(weights);
    if (own.every((x) => x === 0))
      return {
        skin: head.skin,
        eyes: this.eyes.map(({ lids }) => madeEye(lids.eye, lids.eye.middle)),
        teeth: matrixOf(1, [0, 0, 0], [0, 0, 0]),
        weights: own,
      };
    const moved = together(this.ways, own);
    const at = moved.map((by, k) => (head.skin.positions[k] as number) + by);
    const middles = this.eyes.map((eye) => seated(eye, at, moved));
    const morphTargets = this.carried.shapes(at);
    const skin = {
      ...turnedAs(head.skin, Float32Array.from(at)),
      ...(morphTargets === undefined ? {} : { morphTargets }),
    };
    const ends = new Map<number, Float64Array>();
    this.eyes.forEach(({ lids, shut }, i) => {
      if (shut === undefined) return;
      const end = ends.get(shut.target) ?? shapeAt(skin, at, shut.target);
      ends.set(shut.target, end);
      shutLids(lids, at, end, middles[i] as Place, shut.radii, least(lids, shut));
    });
    return {
      skin: withShut(skin, ends, middles),
      eyes: this.eyes.map(({ lids }, i) => madeEye(lids.eye, middles[i] as Place)),
      teeth: this.carried.teethTo(at),
      weights: own,
    };
  }
}

/** Put the ball of an eye where its lids went, and the lids on it as they were on the head's. Answers where, and moves the skin. */
function seated({ lids, open, across }: KeptLids, at: Float64Array, moved: Float64Array): Place {
  const along = lids.along(at);
  const by = [0, 0, 0];
  let all = 0;
  lids.rim.forEach((v, i) => {
    const much = 0.01 + onBall(along[i] as number);
    all += much;
    placeAt(moved, v).forEach((x, k) => (by[k] = (by[k] as number) + much * x));
  });
  const { middle } = lids.eye;
  const from = middle.map((x, k) => x + (by[k] as number) / all) as unknown as Place;
  const seat = lids.seat(at, from, open.radii, across);
  lids.lay(at, seat, open.radii, true);
  lids.off.lift(at, seat, least(lids, open));
  return seat;
}

/** Nothing comes nearer to a ball than a tear's depth, or than it did on the head. */
const least =
  ({ eye }: EyeLids, { clear }: Kept) =>
  (t: number): number =>
    Math.min(eye.radius * (1 + TEAR), clear[t] as number);

function madeEye({ middle, radius, drawn = { middle, radius } }: FaceEye, to: Place): MadeEye {
  return { middle: to, radius, matrix: matrixOf(radius / drawn.radius, drawn.middle, to) };
}
