/**
 * What somebody holds: things that hang from a hand, a head, a back or a belt go where that is drawn.
 *
 * **It is the picture that has a hand, and the run does not.** Where a fist is depends on the motion, and a run goes the
 * same with nothing drawn, so to the rules a held thing is where its holder stands. What that gives up is a blade that
 * cuts where it is seen to be: give the holder a zone or a launcher for that, as a fighter's moves have their reach.
 */
import type { Grip } from '../people/grips.ts';
import type { Posture } from '../people/posture.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';

/** Where a body was drawn this frame: its own place, each joint's matrix from how it was built, and what holds. */
export interface Holder {
  readonly at: Float32Array;
  readonly palette: Float32Array;
  readonly grip: Grip;
}

const turned = new Float32Array(16);

function product(a: Float32Array, b: ArrayLike<number>, out: Float32Array, from = 0): void {
  for (let c = 0; c < 4; c += 1) {
    const [x, y, z, w] = [
      b[from + c * 4] as number,
      b[from + c * 4 + 1] as number,
      b[from + c * 4 + 2] as number,
      b[from + c * 4 + 3] as number,
    ];
    for (let r = 0; r < 4; r += 1)
      out[c * 4 + r] =
        (a[r] as number) * x +
        (a[4 + r] as number) * y +
        (a[8 + r] as number) * z +
        (a[12 + r] as number) * w;
  }
}

const joint = new Float32Array(16);
/** The place a grip is at, its ways a metre long whatever size the body is: what is held is as large as it says it is. */
export function gripAt({ at, palette, grip }: Holder, out: Float32Array): Float32Array {
  product(at, palette, joint, grip.joint * 16);
  product(joint, grip.built, turned);
  for (let c = 0; c < 3; c += 1) {
    const i = c * 4;
    const long = Math.hypot(turned[i] as number, turned[i + 1] as number, turned[i + 2] as number);
    for (let r = 0; r < 3; r += 1) turned[i + r] = (turned[i + r] as number) / (long || 1);
  }
  out.set(turned);
  return out;
}

/**
 * Turn a grip about the hand so that its up comes from a place of the holder's: the oar that goes through a rowlock. Its
 * ahead stays as near to the holder's as that leaves it, so what is at the far end does not roll with the wrist.
 */
export function leanOn(frame: Float32Array, at: Float32Array, on: readonly number[]): void {
  const [ox, oy, oz] = on as readonly [number, number, number];
  const way = (r: number): number =>
    (frame[12 + r] as number) -
    ((at[r] as number) * ox +
      (at[4 + r] as number) * oy +
      (at[8 + r] as number) * oz +
      (at[12 + r] as number));
  const [x, y, z] = [way(0), way(1), way(2)];
  const long = Math.hypot(x, y, z);
  if (long < 1e-4) return;
  const up = [x / long, y / long, z / long] as const;
  const [ax, ay, az] = [at[8] as number, at[9] as number, at[10] as number];
  const across = [
    up[1] * az - up[2] * ay,
    up[2] * ax - up[0] * az,
    up[0] * ay - up[1] * ax,
  ] as const;
  const wide = Math.hypot(...across);
  if (wide < 1e-4) return;
  for (let r = 0; r < 3; r += 1) {
    const [a, b] = [(r + 1) % 3, (r + 2) % 3];
    frame[r] = (across[r] as number) / wide;
    frame[4 + r] = up[r] as number;
    frame[8 + r] =
      ((across[a] as number) * (up[b] as number) - (across[b] as number) * (up[a] as number)) /
      wide;
  }
}

export class Held {
  private carried: Thing[] = [];
  private before: Thing[] = [];

  /** Put everything that is held where it is drawn this frame. After the bodies are posed, and before anything else. */
  update(play: Play, holderOf: (thing: Thing, held: Thing) => Holder | null): void {
    [this.carried, this.before] = [this.before, this.carried];
    this.carried.length = 0;
    for (const thing of play.having('held')) {
      const by = thing.parent === undefined ? null : holderOf(thing.parent, thing);
      if (by === null) continue;
      const own = (thing.carried ??= { in: new Float32Array(16), at: new Float32Array(16) });
      gripAt(by, own.in);
      if (thing.on('held', 'leans')) {
        const on = thing.components.get('held')?.['on'];
        if (Array.isArray(on)) leanOn(own.in, by.at, on as readonly number[]);
      }
      this.hang(thing, own.in);
    }
    for (const thing of this.before) if (!this.carried.includes(thing)) thing.carried = null;
  }

  private hang(thing: Thing, frame: Float32Array): void {
    const own = (thing.carried ??= { in: new Float32Array(16), at: new Float32Array(16) });
    if (own.in !== frame) own.in.set(frame);
    product(own.in, thing.node.localMatrix, own.at);
    this.carried.push(thing);
    for (const child of thing.children) this.hang(child, own.at);
  }
}

/**
 * The far end of what somebody holds out, where it was last drawn: the end of a barrel, the tip of a wand. Null for who holds
 * nothing that can be seen.
 */
export function endOfHeld(thing: Thing): [number, number, number] | null {
  for (const child of thing.children) {
    const at = child.carried?.at;
    if (at === undefined || !child.shown || !child.components.has('held')) continue;
    /* Things face their own +z, and a shape is as long as it says it is. */
    const long = child.components.has('shape')
      ? (child.triple('shape', 'size')[2] as number) / 2
      : 0;
    return [0, 1, 2].map((r) => (at[12 + r] as number) + (at[8 + r] as number) * long) as [
      number,
      number,
      number,
    ];
  }
  return null;
}

const NONE: readonly Posture[] = [];

type How = 'ready' | 'aim';
/** An arm that holds something out: bent with it upright in front, or straight ahead at the height of the shoulder. */
const ARMS: Readonly<Record<How, Posture>> = {
  ready: {
    rArm: 26,
    rArmOut: 6,
    rArmRoll: 4,
    rElbow: 74,
    rWrist: 0,
    rHand: 0,
    rFist: 1,
    rReach: 4,
  },
  aim: { rArm: 82, rArmOut: 2, rArmRoll: 0, rElbow: 8, rWrist: 0, rHand: 0, rFist: 1, rReach: 10 },
};

/** How somebody's arms are, for what is in their hands: rows to lay over whatever else they do. */
export function armsOf(thing: Thing): readonly Posture[] {
  let arms: Posture[] | null = null;
  for (const child of thing.children) {
    if (!child.shown || !child.components.has('held')) continue;
    const where = child.text('held', 'at');
    if (where !== 'right-hand' && where !== 'left-hand') continue;
    const how = child.text('held', 'arm');
    const row: Posture = how === 'ready' || how === 'aim' ? ARMS[how] : { rFist: 1 };
    (arms ??= []).push(
      where === 'right-hand'
        ? row
        : Object.fromEntries(
            Object.entries(row).map(([name, value]) => [`l${name.slice(1)}`, value]),
          ),
    );
  }
  return arms ?? NONE;
}
