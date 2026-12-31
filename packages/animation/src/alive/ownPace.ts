/**
 * Somebody drawn turning as fast as a person does, whatever the game does with them. One responsibility: how far behind the way they face in the game they are drawn.
 *
 * Rules turn somebody round in a fifth of a second, since whoever plays wants to go the other way now. No body does that: its feet are picked up both at once and whirl under it for four pictures, and there is nothing a
 * leg could do about it. So **they are drawn on their way round while the game has them there already**: they set out at once, go no faster than they are told anybody does, and come to rest where they are to face.
 *
 * What it gives up is that they are seen facing where they face, for a third of a second. What would make it wrong is somebody whose facing is what one plays by, a barrel that is aimed: for them it is left out, or their
 * upper body is brought round by itself.
 */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import { wrapped } from './standing.ts';

/** How long until they turn as fast as they do, in seconds, and how soon before the end they slow down, a second. */
const SETS_OUT = 0.07;
const SLOWS = 13;
/** Nearer than this they face where they are to, in radians. */
const THERE = 1e-4;

/** How far somebody is drawn behind the way the game has them face, one for each of them. `turns` of `PersonBody` keeps one. */
export class OwnPace {
  /** How far they are drawn turned from where the game has them, to their left, in radians. */
  behind = 0;
  private readonly root: number;
  private readonly most: number;
  private speed = 0;
  private facing = NaN;

  /** `turns` is how fast they turn at most, in degrees a second. */
  constructor(joints: readonly Joint[], turns: number) {
    if (!(turns > 0)) throw new Error(`OwnPace: nobody turns ${turns} degrees a second`);
    this.root = joints.findIndex(({ parent }) => parent < 0);
    this.most = (turns * Math.PI) / 180;
  }

  /** They were put somewhere: they face where they face. */
  forget(): void {
    this.behind = this.speed = 0;
    this.facing = NaN;
  }

  /**
   * On by `dtSec`, and `model`, which has them where the game does, as they are drawn turned: for everything that is done to them, so that their feet step under the body that is seen. `apply` puts them back into the
   * game's own once that is done.
   */
  step(model: ArrayLike<number>, dtSec: number, out: Float32Array): void {
    const facing = Math.atan2(model[8] as number, model[10] as number);
    if (Number.isNaN(this.facing)) this.facing = facing;
    this.goes(wrapped(facing - this.facing), dtSec);
    this.facing = facing;
    out.set(model);
    if (this.behind === 0) return;
    const [s, c] = [Math.sin(this.behind), Math.cos(this.behind)];
    for (let r = 0; r < 3; r += 1) {
      const [x, z] = [model[r] as number, model[8 + r] as number];
      out[r] = c * x - s * z;
      out[8 + r] = s * x + c * z;
    }
  }

  private goes(by: number, dtSec: number): void {
    const { most } = this;
    /* Slower than they could the game turns them, and they are with it. */
    if (this.behind === 0 && Math.abs(by) <= most * dtSec) {
      this.speed = dtSec > 0 ? by / dtSec : 0;
      return;
    }
    this.behind = wrapped(this.behind - by);
    const wants = Math.max(-most, Math.min(most, -this.behind * SLOWS));
    const change = (most / SETS_OUT) * dtSec;
    this.speed += Math.max(-change, Math.min(change, wants - this.speed));
    const on = this.speed * dtSec;
    /* There, and not past it. */
    const isThere = on * this.behind < 0 && Math.abs(on) >= Math.abs(this.behind);
    this.behind = isThere || Math.abs(this.behind) < THERE ? 0 : wrapped(this.behind + on);
  }

  /** All of `pose` turned by what they are behind: the last thing that is done to it. */
  apply({ rotation: q, translation: t }: Pose): void {
    if (this.behind === 0) return;
    const [s, c] = [Math.sin(this.behind / 2), Math.cos(this.behind / 2)];
    const [o, p] = [this.root * 4, this.root * 3];
    const [x, y, z, w] = [q[o], q[o + 1], q[o + 2], q[o + 3]] as [number, number, number, number];
    q[o] = c * x + s * z;
    q[o + 1] = c * y + s * w;
    q[o + 2] = c * z - s * x;
    q[o + 3] = c * w - s * y;
    const [sin, cos] = [2 * s * c, 1 - 2 * s * s];
    const [a, b] = [t[p] as number, t[p + 2] as number];
    t[p] = cos * a + sin * b;
    t[p + 2] = cos * b - sin * a;
  }
}
