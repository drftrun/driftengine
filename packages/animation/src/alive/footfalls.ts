/**
 * Feet that come down, told as they do: where, which way, how hard, on what. For the sound of a step, the dust of it and its print.
 *
 * It is read off the body as it is drawn and not off a clip, since a walk that is mixed with another, played slower or laid on a stair has its feet down at other moments than
 * the clip was made with. A step is told once, when the ball or the heel comes to the ground, whichever is first; a foot has to have left it by a finger's breadth before it comes down again, or one
 * that stands and stirs drums.
 *
 * What it gives up is a foot that never leaves the ground: somebody who shuffles is told as `scuffs`, how fast each foot goes along the ground it is on. What would make it wrong is a body that is not watched
 * for a second and then is: `forget`.
 */
import type { Joint } from '@driftengine/drft';
import type { Pose } from '../pose.ts';
import { centre, inWorld, spot, standAt } from './bodyPlace.ts';
import type { PersonJoints } from './standing.ts';
import { jointOf, places, standIn } from './standing.ts';
import type { GroundAt } from './unevenGround.ts';

/** One foot that came down. The same object each time, written to again. */
export interface Step<Surface = unknown> {
  side: 'left' | 'right';
  /** On its heel, or on its ball, as whoever runs or goes down a stair does. */
  on: 'heel' | 'ball';
  /** Where in the world, on the ground, and which way it points over it. */
  readonly place: Float64Array;
  readonly ahead: Float64Array;
  /** How fast it came down, and how fast the body goes, in metres a second. A walk comes down at about 0.7, a run at 1.5 and a jump off a wall at 4. */
  hard: number;
  goes: number;
  surface: Surface | undefined;
}
/** What the ground is asked, and who is told of a step. */
export interface FootfallOptions<Surface> {
  readonly ground?: GroundAt;
  /** What is there, however a game says that: asked once for each step. */
  readonly surfaceAt?: (x: number, y: number, z: number) => Surface;
  readonly onStep: (step: Step<Surface>) => void;
}

/** Nearer to the ground than this a foot is on it, and farther than that it has left it, in metres. */
const [ON, OFF] = [0.018, 0.045];

/** Hears a body's feet come down as it is drawn: for the sound of a step, its dust and its print. */
export class Footfalls<Surface = unknown> {
  /** How fast each foot goes along the ground it is on, in metres a second: nought for one that stands, or is in the air. */
  readonly scuffs: [left: number, right: number] = [0, 0];
  private readonly ends: readonly (readonly [toe: number, heel: number])[];
  private readonly built: readonly (readonly [number, number])[];
  private readonly isDown = [false, false];
  private readonly was = new Float64Array(12);
  private readonly at = new Float64Array(3);
  private isNew = true;
  private readonly step: Step<Surface> = {
    side: 'left',
    on: 'heel',
    place: new Float64Array(3),
    ahead: new Float64Array(3),
    hard: 0,
    goes: 0,
    surface: undefined,
  };

  /** `rest` is them standing as they were built, their soles on the ground at nought. */
  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
    rest: Pose,
    private readonly options: FootfallOptions<Surface>,
  ) {
    this.ends = [person.left, person.right].map(
      ({ toe, foot }) => [jointOf(joints, toe), jointOf(joints, foot)] as const,
    );
    standIn(joints, rest);
    this.built = this.ends.map(
      ([toe, heel]) => [places[toe * 3 + 1] as number, places[heel * 3 + 1] as number] as const,
    );
  }

  /** They were put somewhere else, or are seen for the first time in a while. */
  forget(): void {
    this.isNew = true;
  }

  /** One picture more of them, as they are drawn. `at` is where they stand, as a matrix. */
  see(pose: Pose, at: ArrayLike<number>, dtSec: number): void {
    if (!(dtSec > 0)) return;
    const { ends, built, was, isDown, step, options, scuffs } = this;
    standAt(at);
    const goes = this.isNew
      ? 0
      : Math.hypot(
          (centre[0] as number) - (this.at[0] as number),
          (centre[2] as number) - (this.at[2] as number),
        ) / dtSec;
    this.at.set(centre);
    standIn(this.joints, pose);
    for (let i = 0; i < 2; i += 1) {
      const pair = ends[i] as readonly [number, number];
      let near = Infinity;
      let first = 0;
      let fast = 0;
      let along = 0;
      let [gx, gy, gz] = [0, 0, 0];
      for (let e = 0; e < 2; e += 1) {
        const j = pair[e] as number;
        inWorld(places[j * 3] as number, places[j * 3 + 1] as number, places[j * 3 + 2] as number);
        const [x, y, z] = [spot[0] as number, spot[1] as number, spot[2] as number];
        const o = i * 6 + e * 3;
        const under = options.ground?.(x, z, y + 0.5) ?? (centre[1] as number);
        const high = y - under - ((built[i] as readonly [number, number])[e] as number);
        if (high < near) {
          near = high;
          first = e;
          fast = this.isNew ? 0 : ((was[o + 1] as number) - y) / dtSec;
          along = this.isNew
            ? 0
            : Math.hypot(x - (was[o] as number), z - (was[o + 2] as number)) / dtSec;
          [gx, gy, gz] = [x, under, z];
        }
        was[o] = x;
        was[o + 1] = y;
        was[o + 2] = z;
      }
      const wasDown = isDown[i] as boolean;
      isDown[i] = wasDown ? near < OFF : near < ON;
      scuffs[i as 0 | 1] = isDown[i] === true && wasDown ? along : 0;
      if (wasDown || isDown[i] !== true || this.isNew) continue;
      step.side = i === 0 ? 'left' : 'right';
      step.on = first === 1 ? 'heel' : 'ball';
      step.place[0] = gx;
      step.place[1] = gy;
      step.place[2] = gz;
      const [ax, az] = [
        (was[i * 6] as number) - (was[i * 6 + 3] as number),
        (was[i * 6 + 2] as number) - (was[i * 6 + 5] as number),
      ];
      const long = Math.hypot(ax, az) || 1;
      step.ahead[0] = ax / long;
      step.ahead[2] = az / long;
      step.hard = Math.max(0, fast);
      step.goes = goes;
      step.surface = options.surfaceAt?.(gx, gy, gz);
      options.onStep(step);
    }
    this.isNew = false;
  }
}
