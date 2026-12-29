/**
 * How rare a pose is, measured by the clips a game has: a finder of places to look at.
 *
 * `FigureWatch` finds what no body does: a leap, a slide, a joint past where it goes. A pose can be free of all of that and still be one nobody has ever stood in, an arm out behind a back that is bent the other way, and no rule is broken by it. What says so is
 * the movement there is already. So this gathers poses from a game's own clips, and tells of any other how far it is from the nearest of them: all of the body, and each arm, each leg and the trunk with the head by itself, since a pose of which only an arm is
 * strange is near enough to something as a whole.
 *
 * How far is far depends on the clips, so it is told by them: **`inAHundred` is how many of a hundred gathered poses are as far from the rest as this one is**. 100 is a pose like many, 1 is one as rare as their rarest hundredth, and 0 is farther from all of them
 * than any of them is. For that each of them was asked how far it is from the others, with those left out that are within two seconds of it in its own clip: beside the picture before it nothing is rare. What the left does is known of the right.
 *
 * What it gives up: **rare is not wrong**. A hard blow, a fall and a cartwheel are rare, and a habit that is wrong in every clip is not. So look at what it finds, and never refuse by it. Nor does it know of fingers, of how high anybody is, or of how a pose came
 * about. What would make it wrong is few clips, a walk and nothing else, by which everybody who sits is a marvel; and clips of another skeleton, which are brought over to this one first.
 */
import type { AnimationClip, Joint } from '@driftengine/drft';

import type { PersonJoints } from './alive/standing.ts';
import { sampleHeld } from './clip.ts';
import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';
import { NearestTurns, firstOver } from './poseRarityNearest.ts';
import { ToldTurns } from './poseRarityTurns.ts';
import type { RarityKind } from './poseRarityTurns.ts';

/** All of a body, or a part that is told by itself. */
export type RarityPart = 'whole' | 'trunk' | 'leftArm' | 'rightArm' | 'leftLeg' | 'rightLeg';
/** How rare one part of a pose is. */
export interface PartRarity {
  /** How many of a hundred gathered poses are as far from the others as this one is, or farther: 1 is rare, and at 0 none of them is. */
  readonly inAHundred: number;
  /** How far it is from the nearest, in degrees: what each joint is off by times what that joint counts, a wrist about a third of a shoulder, all of them together. */
  readonly far: number;
}
/** How rare a pose is, as a whole and part by part. */
export type Rarity = Readonly<Record<RarityPart, PartRarity>>;
/** Where in a clip one part is rarest. */
export interface RareMoment extends PartRarity {
  readonly part: RarityPart;
  readonly seconds: number;
  /** The same in a sentence. */
  readonly says: string;
}

/** How many poses `PoseRarity` takes of the clips it is given, and how far apart in time. */
export interface RarityOptions {
  /** How many poses are taken of each second of a clip. 10 unless said. */
  readonly rate?: number;
  /** How many poses there are at most: with more of them than that, fewer are taken of each second. 4000 unless said. */
  readonly most?: number;
  /** How near in time two poses of one clip are for one to say nothing of the other, in seconds. 2 unless said. */
  readonly apart?: number;
}

/** Each part by the kind it is looked for among, and whether it is the right one of that. */
const PARTS: readonly {
  readonly part: RarityPart;
  readonly kind: RarityKind;
  readonly isRight: boolean;
  readonly called: string;
}[] = [
  { part: 'whole', kind: 'whole', isRight: false, called: 'all of their body' },
  { part: 'trunk', kind: 'trunk', isRight: false, called: 'their trunk' },
  { part: 'leftArm', kind: 'arm', isRight: false, called: 'their left arm' },
  { part: 'rightArm', kind: 'arm', isRight: true, called: 'their right arm' },
  { part: 'leftLeg', kind: 'leg', isRight: false, called: 'their left leg' },
  { part: 'rightLeg', kind: 'leg', isRight: true, called: 'their right leg' },
];
const KINDS: readonly RarityKind[] = ['whole', 'trunk', 'arm', 'leg'];
/** From the chord between two turns to the angle, in degrees: twice as much, and a turn is four numbers of half its angle. */
const DEGREES = 360 / Math.PI;
/** Less than this, in degrees, is what numbers round off. */
const SAME = 0.05;

interface Known {
  readonly nearest: NearestTurns;
  /** What is looked for, written again each time. */
  readonly asked: Float32Array;
  /** How far each gathered one is from the rest, in degrees, the nearest first. */
  spread: Float32Array;
}

/** How rare a pose is beside those of a set of clips on one skeleton. Made once, in a test or while a game is made, which takes a second or so; after that `of` a pose is some tenths of a millisecond and makes nothing. */
export class PoseRarity {
  /** How many poses were gathered, their mirror images not counted. */
  readonly count: number;
  private readonly told: ToldTurns;
  private readonly known: Readonly<Record<RarityKind, Known>>;
  private readonly found: Record<RarityPart, { inAHundred: number; far: number }>;
  private readonly apart: number;

  /** `rest` is the skeleton standing as it was built, looking along +z, and is what a clip says nothing of. */
  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
    private readonly rest: Pose,
    private readonly clips: readonly AnimationClip[],
    { rate = 10, most = 4000, apart = 2 }: RarityOptions = {},
  ) {
    this.apart = apart;
    this.told = new ToldTurns(joints, person, rest);
    const { told } = this;
    const long = clips.reduce((sum, { durationSec }) => sum + durationSec, 0);
    const even = Math.min(rate, most / Math.max(long, 1e-9));
    const at = clips.flatMap(({ durationSec }, clip) =>
      Array.from({ length: Math.floor(durationSec * even + 1e-6) + 1 }, (_, k) => ({
        clip,
        second: k / even,
      })),
    );
    this.count = at.length;

    /* Every pose as it is, and after all of those its mirror image. */
    const all = Object.fromEntries(
      KINDS.map((kind) => [kind, new Float32Array(2 * at.length * told.kinds[kind].length * 4)]),
    ) as Record<RarityKind, Float32Array>;
    const pose = createPose(joints.length);
    at.forEach(({ clip, second }, i) => {
      this.sample(clips[clip] as AnimationClip, second, pose);
      told.read(pose);
      for (const kind of KINDS) {
        const wide = told.kinds[kind].length * 4;
        told.write(kind, false, all[kind], i * wide);
        told.write(kind, true, all[kind], (at.length + i) * wide);
      }
    });
    const twice = [...at, ...at];
    const from = Int32Array.from(twice, ({ clip }) => clip);
    const when = Float32Array.from(twice, ({ second }) => second);
    this.known = Object.fromEntries(
      KINDS.map((kind): [RarityKind, Known] => {
        const list = told.kinds[kind];
        const counts = Float64Array.from(list, ({ counts: one }) => one * one);
        return [
          kind,
          {
            nearest: new NearestTurns(counts, all[kind], from, when),
            asked: new Float32Array(list.length * 4),
            spread: new Float32Array(0),
          },
        ];
      }),
    ) as typeof this.known;
    this.found = Object.fromEntries(
      PARTS.map(({ part }) => [part, { inAHundred: 0.5, far: 0.5 }]),
    ) as typeof this.found;

    /* And each of them against the others, arms of both sides together. */
    const spreads: Record<RarityKind, number[]> = { whole: [], trunk: [], arm: [], leg: [] };
    for (const { clip, second } of at) {
      this.sample(clips[clip] as AnimationClip, second, pose);
      told.read(pose);
      for (const { kind, isRight } of PARTS) {
        this.look(kind, isRight, clip, second);
        const far = (this.known[kind].nearest.found[0] as number) * DEGREES;
        if (far < Infinity) spreads[kind].push(far);
      }
    }
    for (const kind of KINDS) {
      if (spreads[kind].length === 0)
        throw new Error(
          `PoseRarity: ${at.length} poses, and none that another could be laid beside: it takes a second clip, or one that is longer than ${apart} seconds`,
        );
      this.known[kind].spread = Float32Array.from(spreads[kind]).sort();
    }
  }

  /** How rare a pose is, all of it and each part. The object is the same one every time, and good until the next pose is asked after. */
  of(pose: Pose): Rarity {
    return this.measured(pose, -1, 0);
  }

  /**
   * Where in a clip each part is rarest, the rarest part first: a movement that was made or mixed, looked over before anybody plays it. One of the clips this was made of is told by the others and by itself farther off than `apart`.
   */
  rarestIn(clip: AnimationClip, rate = 30): readonly RareMoment[] {
    const own = this.clips.indexOf(clip);
    const pose = createPose(this.joints.length);
    const worst = PARTS.map(() => ({ inAHundred: 100, far: -1, seconds: 0 }));
    const last = Math.max(0, Math.round(clip.durationSec * rate));
    for (let f = 0; f <= last; f += 1) {
      const seconds = Math.min(f / rate, clip.durationSec);
      this.sample(clip, seconds, pose);
      const found = this.measured(pose, own, seconds);
      PARTS.forEach(({ part }, i) => {
        const { far, inAHundred } = found[part];
        if (far > (worst[i] as { far: number }).far) worst[i] = { far, inAHundred, seconds };
      });
    }
    return PARTS.map(({ part, called }, i): RareMoment => {
      const one = worst[i] as (typeof worst)[number];
      const rare =
        one.inAHundred > 0
          ? one.inAHundred < 0.1
            ? 'is rarer than 0.1 in a hundred'
            : `is as rare as ${one.inAHundred.toFixed(1)} in a hundred`
          : 'is where none of them is';
      const says = `${clip.name}: ${called} ${rare} at ${one.seconds.toFixed(2)} s, ${one.far.toFixed(0)} degrees from the nearest`;
      return { part, ...one, says };
    }).sort(
      /* All of them is as rare as the rarest part at least, and it is the part that says where to look. */
      (a, b) =>
        a.inAHundred - b.inAHundred ||
        Number(a.part === 'whole') - Number(b.part === 'whole') ||
        b.far - a.far,
    );
  }

  private measured(pose: Pose, clip: number, second: number): Rarity {
    this.told.read(pose);
    for (let i = 0; i < PARTS.length; i += 1) {
      const one = PARTS[i] as (typeof PARTS)[number];
      const { spread, nearest } = this.known[one.kind];
      this.look(one.kind, one.isRight, clip, second);
      const found = this.found[one.part];
      found.far = (nearest.found[0] as number) * DEGREES;
      found.inAHundred =
        (100 * (spread.length - firstOver(spread, found.far - SAME))) / spread.length;
    }
    return this.found;
  }

  /** Finds how far one part of what was read is from the nearest, with what is near it in its own clip left out. */
  private look(kind: RarityKind, isRight: boolean, clip: number, second: number): void {
    const { nearest, asked } = this.known[kind];
    this.told.write(kind, isRight, asked);
    nearest.look(asked, clip, second, this.apart);
  }

  /** A clip at a second of it, over how they were built. */
  private sample(clip: AnimationClip, second: number, into: Pose): void {
    into.translation.set(this.rest.translation);
    into.rotation.set(this.rest.rotation);
    into.scale.set(this.rest.scale);
    sampleHeld(clip, second, into);
  }
}
