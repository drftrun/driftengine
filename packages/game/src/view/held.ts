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
