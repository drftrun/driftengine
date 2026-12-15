/**
 * The ropes of a game, drawn: a cord from what holds a thing to the point of it a rope holds, hanging as slack as it is.
 *
 * A rope joint is a length the world keeps, and the world draws nothing, so a crate on a rope hung from nobody could see
 * what and a boat in tow followed by nothing at all. Each rope is a stroke with real width, thinning with distance, lit and
 * fogged like what is round it.
 *
 * The hang is a parabola through both ends, as deep as a rope of its length would hang between them: close to a catenary
 * for any rope not near to folding, and no solve. What it gives up: a rope passes through what lies between its ends rather
 * than wrapping round it, and does not swing by itself, only as its ends move. A rope that has to do either is a chain of
 * things jointed one to the next.
 */
import { createLineSegments } from '@driftengine/core';
import type { Camera, Environment, LineHandle, LineSegments, RendererApi } from '@driftengine/core';
import { madeJoint } from '../runtime/joints.ts';
import { linearColor } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { between } from './placing.ts';

/** Points along a rope: enough that its hang reads as a curve from near, few enough to cost nothing. */
export const ROPE_POINTS = 17;

/**
 * Lay a rope of `length` between two ends into `out`, `points` points of three floats. Taut, it is the straight line
 * between them. Slack, a parabola's arc is about `d + 8s²/3d` long for a sag `s` over a span `d`, so it hangs that deep;
 * near to folded, where that runs short, half of what is left over.
 */
export function ropeCurve(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  length: number,
  out: Float32Array,
  points: number,
): void {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const d = Math.hypot(dx, dy, dz);
  const slack = Math.max(0, length - d);
  const sag = slack === 0 ? 0 : Math.max(Math.sqrt((3 * d * slack) / 8), slack / 2);
  for (let i = 0; i < points; i += 1) {
    const t = i / (points - 1);
    const o = i * 3;
    out[o] = ax + dx * t;
    out[o + 1] = ay + dy * t - 4 * sag * t * (1 - t);
    out[o + 2] = az + dz * t;
  }
}

/** One rope's stroke, kept while its thing is. */
interface Cord {
  readonly handle: LineHandle;
  readonly segments: LineSegments;
  readonly color: [number, number, number];
  hex: string;
  drawn: number;
}

const path = new Float32Array(ROPE_POINTS * 3);
const near = new Float32Array(16);
const far = new Float32Array(16);

export class Ropes {
  private readonly cords = new Map<Thing, Cord>();
  private play: Play | null = null;
  private census = -1;
  private pass = 0;

  constructor(private readonly renderer: RendererApi) {}

  /** Every rope that holds, as its ends are drawn this frame. After the surfaces, as a stroke is blended. */
  draw(play: Play, camera: Camera, env: Environment, alpha: number): void {
    if (play !== this.play) this.dispose();
    this.play = play;
    this.pass += 1;
    const { joints, bodies } = play.solids.world;
    for (const thing of play.having('joint')) {
      const index = madeJoint(thing);
      const width = thing.number('joint', 'thickness');
      if (index < 0 || width <= 0 || !thing.shown || joints.broken[index] === 1) continue;
      if (thing.text('joint', 'kind') !== 'rope') continue;
      /* This end is the point of the thing the rope holds, where the thing is drawn between two steps. */
      between(thing, alpha, near, 0);
      const [px, py, pz] = (thing.components.get('joint')?.['at'] as unknown as
        readonly [number, number, number] | undefined) ?? [0, 0, 0];
      const bx =
        (near[0] as number) * px +
        (near[4] as number) * py +
        (near[8] as number) * pz +
        (near[12] as number);
      const by =
        (near[1] as number) * px +
        (near[5] as number) * py +
        (near[9] as number) * pz +
        (near[13] as number);
      const bz =
        (near[2] as number) * px +
        (near[6] as number) * py +
        (near[10] as number) * pz +
        (near[14] as number);
      /* The other is the middle of what holds it, as that is drawn; or the still point over it, held to nothing. */
      const holder = bodyThing(play, thing, joints.bodyA[index] as number);
      let ax: number;
      let ay: number;
      let az: number;
      if (holder !== undefined) {
        between(holder, alpha, far, 0);
        [ax, ay, az] = [far[12] as number, far[13] as number, far[14] as number];
      } else {
        const a = joints.bodyA[index] as number;
        ax = (bodies.posX[a] as number) + (joints.localA[index * 3] as number);
        ay = (bodies.posY[a] as number) + (joints.localA[index * 3 + 1] as number);
        az = (bodies.posZ[a] as number) + (joints.localA[index * 3 + 2] as number);
      }
      ropeCurve(ax, ay, az, bx, by, bz, joints.upper[index] as number, path, ROPE_POINTS);
      const cord = this.cord(thing);
      cord.drawn = this.pass;
      const hex = thing.text('joint', 'color');
      if (hex !== cord.hex) {
        cord.hex = hex;
        linearColor(hex as Parameters<typeof linearColor>[0], cord.color);
      }
      for (let s = 0; s < ROPE_POINTS - 1; s += 1) {
        for (let k = 0; k < 3; k += 1) {
          cord.segments.from[s * 3 + k] = path[s * 3 + k] as number;
          cord.segments.to[s * 3 + k] = path[s * 3 + 3 + k] as number;
        }
      }
      cord.segments.count = ROPE_POINTS - 1;
      /* A floor of about a pixel at a distance, so a far rope thins without flickering out. */
      this.renderer.drawLines(
        cord.handle,
        cord.segments,
        IDENTITY,
        camera,
        env,
        cord.color,
        width,
        1,
        0.3,
        0.002,
      );
    }
    /* A rope whose thing is gone, or let go, gives its buffer back when the things of the world change. */
    if (play.census !== this.census) {
      this.census = play.census;
      for (const [thing, cord] of this.cords) {
        if (cord.drawn === this.pass) continue;
        this.renderer.disposeLines(cord.handle);
        this.cords.delete(thing);
      }
    }
  }

  dispose(): void {
    for (const cord of this.cords.values()) this.renderer.disposeLines(cord.handle);
    this.cords.clear();
    this.play = null;
  }

  private cord(thing: Thing): Cord {
    let cord = this.cords.get(thing);
    if (cord === undefined) {
      cord = {
        handle: this.renderer.createLines(ROPE_POINTS - 1, 'rope'),
        segments: createLineSegments(ROPE_POINTS - 1),
        color: [0, 0, 0],
        hex: '',
        drawn: 0,
      };
      this.cords.set(thing, cord);
    }
    return cord;
  }
}

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/** The thing a rope is held to, when it is held to one: the thing it names, while that thing's body is the one it holds. */
function bodyThing(play: Play, thing: Thing, body: number): Thing | undefined {
  const named = thing.text('joint', 'to');
  const target = named === '' ? undefined : play.find(named, thing);
  return target !== undefined && target.body === body ? target : undefined;
}
